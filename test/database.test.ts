import { inspect } from 'node:util';
import { Client } from 'pg';
import { afterEach, expect, inject, test, vi } from 'vitest';
import { prepareDatabase, resetSchema } from '../scripts/database.ts';

const INSERT = `INSERT INTO conversion (km, miles) VALUES ('12.5', 7.77)`;

afterEach(() => {
  vi.unstubAllEnvs();
});

async function withClient<T>(url: string, work: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

async function countConversions(client: Client): Promise<number> {
  const { rows } = await client.query('SELECT count(*)::int AS count FROM conversion');
  return rows[0].count;
}

/** Every table of the database with its number of rows. */
async function contents(client: Client): Promise<Record<string, number>> {
  const { rows } = await client.query(
    `SELECT format('%I.%I', schemaname, tablename) AS name FROM pg_tables
     WHERE schemaname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1`,
  );
  const counts: Record<string, number> = {};
  for (const { name } of rows) {
    const result = await client.query(`SELECT count(*)::int AS count FROM ${name}`);
    counts[name] = result.rows[0].count;
  }
  return counts;
}

test('resets a used database', async () => {
  const url = inject('testDatabaseUrl');

  for (let run = 1; run <= 2; run += 1) {
    await withClient(url, (client) => client.query(INSERT));
    await resetSchema(url);
    expect(await withClient(url, countConversions), `run ${run}`).toBe(0);
  }
});

test('uses a database of its own', async () => {
  const original = inject('originalDatabaseUrl');
  const testUrl = inject('testDatabaseUrl');
  const databaseName = async (client: Client): Promise<string> => {
    const { rows } = await client.query('SELECT current_database() AS name');
    return rows[0].name;
  };
  expect(process.env['DATABASE_URL'] === testUrl).toBe(true);
  expect(await withClient(testUrl, databaseName)).toBe(
    `${await withClient(original, databaseName)}_test`,
  );

  const before = await withClient(original, contents);
  await resetSchema(testUrl);
  await withClient(testUrl, (client) => client.query(INSERT));

  expect(await withClient(testUrl, countConversions)).toBe(1);
  expect(await withClient(original, contents)).toEqual(before);
});

test('recreates a database that is in use', async () => {
  vi.stubEnv('DATABASE_URL', inject('originalDatabaseUrl'));
  const connected = new Client({ connectionString: inject('testDatabaseUrl') });
  const lost = vi.fn();
  connected.on('error', lost);
  await connected.connect();
  await connected.query(INSERT);

  const url = await prepareDatabase('test');

  // Compared as a boolean, so that a failure does not print a URL.
  expect(url === inject('testDatabaseUrl')).toBe(true);
  expect(lost).toHaveBeenCalled();
  expect(await withClient(url, countConversions)).toBe(0);
});

// Port 1 answers nothing, so a missing check cannot drop a database.
test.each([
  ['no database name', 'postgresql://user:dummy-secret@127.0.0.1:1/', 'must name a database'],
  [
    'a name that PostgreSQL would cut back to itself',
    `postgresql://user:dummy-secret@127.0.0.1:1/${'n'.repeat(63)}`,
    'must name a database',
  ],
  ['an unreadable URL', 'postgresql://user:dummy-secret@127.0.0.1:port/app', 'not a valid URL'],
])('refuses to prepare a database: %s', async (_case, url, message) => {
  vi.stubEnv('DATABASE_URL', url);

  const error: unknown = await prepareDatabase('test').catch((reason: unknown) => reason);

  expect(error).toBeInstanceOf(Error);
  expect(String(error)).toContain(message);
  expect(inspect(error)).not.toContain('dummy-secret');
});

test('refuses to prepare a database with another suffix', async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://user@127.0.0.1:1/app');

  // @ts-expect-error: the type allows only 'test' and 'e2e'.
  await expect(prepareDatabase('live')).rejects.toThrow('"test" or "e2e"');
});
