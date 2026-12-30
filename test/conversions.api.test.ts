import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, inject, test, vi } from 'vitest';
import { AppModule } from '../src/server/app.module.js';
import { configureApp } from '../src/server/app.js';
import { DATABASE } from '../src/server/database.module.js';
import { createDatabase } from '../src/prisma/db.js';
import { CONVERSIONS_PATH } from '../src/shared/api.js';
import type { Conversion } from '../src/shared/api.js';

const INVALID = {
  code: 'VALIDATION_ERROR',
  message: 'km must be a string with 1 to 6 digits and at most 2 decimals, for example "12.5".',
};
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

let app: NestExpressApplication;
let sql: Client;

beforeAll(async () => {
  sql = new Client({ connectionString: inject('testDatabaseUrl') });
  await sql.connect();
  const testing = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = testing.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(app);
  await app.init();
});

beforeEach(async () => {
  await sql.query('TRUNCATE TABLE conversion RESTART IDENTITY');
});

afterAll(async () => {
  await app?.close();
  await sql?.end();
});

function postKm(km: unknown) {
  return request(app.getHttpServer()).post(CONVERSIONS_PATH).send({ km });
}

function list() {
  return request(app.getHttpServer()).get(CONVERSIONS_PATH);
}

async function storedRows(): Promise<unknown[]> {
  const { rows } = await sql.query('SELECT id, km, miles FROM conversion ORDER BY id');
  return rows;
}

test('stores and answers a conversion', async () => {
  const response = await postKm('12.5');

  expect(response.status).toBe(201);
  expect(response.body).toEqual({
    id: expect.any(Number),
    km: '12.5',
    miles: '7.77',
    createdAt: expect.stringMatching(ISO_UTC),
  });
  expect(await storedRows()).toEqual([{ id: response.body.id, km: '12.5', miles: '7.77' }]);
});

test('keeps km as sent and rounds half up', async () => {
  const half = await postKm('5000');
  const trailingZero = await postKm('12.50');

  expect(half.body).toMatchObject({ km: '5000', miles: '3106.86' });
  expect(trailingZero.body).toMatchObject({ km: '12.50', miles: '7.77' });
});

test('lists the last ten newest first', async () => {
  const empty = await list();
  expect(empty.status).toBe(200);
  expect(empty.body).toEqual([]);

  const created: Conversion[] = [];
  for (let km = 1; km <= 12; km += 1) {
    // One after the other: the order of the ids is what the test is about.
    const response = await postKm(String(km));
    created.push(response.body);
  }

  const response = await list();
  expect(response.status).toBe(200);
  expect(response.body).toEqual(created.reverse().slice(0, 10));
  expect(response.body[0]).toEqual({
    id: expect.any(Number),
    km: '12',
    miles: '7.46',
    createdAt: expect.stringMatching(ISO_UTC),
  });
});

test('refuses an invalid km', async () => {
  const values: unknown[] = [
    '',
    ' 12',
    '12.',
    '.5',
    '1.234',
    '1234567',
    '-1',
    '1e3',
    '12,5',
    '12\n',
    '\u0661\u0662',
    12.5,
    null,
    ['12.5'],
    undefined,
  ];

  for (const value of values) {
    const response = await postKm(value);
    expect(response.status, JSON.stringify(value)).toBe(400);
    expect(response.body).toEqual(INVALID);
  }
  expect(await storedRows()).toEqual([]);
});

test('refuses an unreadable body', async () => {
  const post = () => request(app.getHttpServer()).post(CONVERSIONS_PATH);
  const responses = {
    'broken JSON': await post().type('application/json').send('{"km": "12.5"'),
    'no body': await post(),
    'a JSON array': await post().send([{ km: '12.5' }]),
    'text/plain': await post().type('text/plain').send('{"km": "12.5"}'),
    'a form': await post().type('application/x-www-form-urlencoded').send('km=12.5'),
  };

  for (const [name, response] of Object.entries(responses)) {
    expect(response.status, name).toBe(400);
    expect(response.body, name).toEqual(INVALID);
  }
  expect(await storedRows()).toEqual([]);
});

test('treats hostile text as invalid', async () => {
  const response = await postKm("1'); DROP TABLE conversion;--");

  expect(response.status).toBe(400);
  expect(response.body).toEqual(INVALID);
  const after = await list();
  expect(after.status).toBe(200);
  expect(after.body).toEqual([]);
});

test('stores the smallest and largest values', async () => {
  const expected = [
    { km: '999999.99', miles: '621370.99' },
    { km: '0', miles: '0.00' },
    { km: '007', miles: '4.35' },
  ];

  for (const conversion of expected) {
    const response = await postKm(conversion.km);
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject(conversion);
  }
  const listed = await list();
  expect(listed.body).toMatchObject(expected.toReversed());
});

test('refuses an oversized body', async () => {
  const response = await postKm('1'.repeat(101 * 1024));

  expect(response.status).toBe(413);
  expect(response.body).toEqual({ code: 'PAYLOAD_TOO_LARGE', message: expect.any(String) });
  expect(await storedRows()).toEqual([]);
});

test('answers an unknown path as not found', async () => {
  const response = await request(app.getHttpServer()).get('/api/nothing');

  expect(response.status).toBe(404);
  expect(response.body).toEqual({ code: 'NOT_FOUND', message: 'Not found.' });
});

test('sends security headers', async () => {
  for (const path of ['/', '/api/conversions']) {
    const { headers } = await request(app.getHttpServer()).get(path);

    expect(headers['content-security-policy'], path).toContain("default-src 'self'");
    expect(headers['content-security-policy'], path).not.toContain('upgrade-insecure-requests');
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['x-powered-by'], path).toBeUndefined();
  }
});

test('survives a lost database connection', async () => {
  const uncaught = vi.fn();
  process.on('uncaughtException', uncaught);
  try {
    expect((await list()).status).toBe(200);

    const { rowCount } = await sql.query(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
       WHERE datname = current_database() AND pid <> pg_backend_pid()
         AND backend_type = 'client backend'`,
    );
    expect(rowCount).toBeGreaterThan(0);

    await vi.waitFor(async () => {
      expect((await list()).status).toBe(200);
    });
    expect(uncaught).not.toHaveBeenCalled();
  } finally {
    process.off('uncaughtException', uncaught);
  }
});

test('hides internals when the database fails', async () => {
  const logger = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
  // Nothing listens on port 1, so every query of this client is rejected.
  const failing = createDatabase('postgresql://someone@127.0.0.1:1/unreachable');
  const testing = await Test.createTestingModule({ imports: [AppModule] })
    .setLogger(logger)
    .overrideProvider(DATABASE)
    .useValue(failing)
    .compile();
  const broken = testing.createNestApplication<NestExpressApplication>({ bodyParser: false });
  configureApp(broken);
  await broken.init();

  try {
    const server = broken.getHttpServer();
    const responses = [
      await request(server).post(CONVERSIONS_PATH).send({ km: '12.5' }),
      await request(server).get(CONVERSIONS_PATH),
    ];
    for (const response of responses) {
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        code: 'INTERNAL_ERROR',
        message: 'Something went wrong. Try again.',
      });
    }
    expect(logger.error).toHaveBeenCalledTimes(2);
  } finally {
    await broken.close();
  }
});
