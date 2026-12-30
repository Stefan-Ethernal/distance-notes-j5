import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client, escapeIdentifier } from 'pg';

const PROJECT_ROOT = fileURLToPath(new URL('..', import.meta.url));
const PRISMA_CLI = join(
  dirname(createRequire(import.meta.url).resolve('prisma/package.json')),
  'dist/prisma.js',
);
/** PostgreSQL cuts a longer name off without an error, which could name another database. */
const MAX_IDENTIFIER_BYTES = 63;

/** The value of `DATABASE_URL`, checked here because Node prints a URL it cannot parse. */
export function databaseUrl(): string {
  const url = process.env['DATABASE_URL'];
  if (!url) {
    throw new Error('DATABASE_URL is not set: export the URL of a PostgreSQL database.');
  }
  if (!URL.canParse(url)) {
    throw new Error('DATABASE_URL is not a valid URL.');
  }
  return url;
}

/** Empties the database and applies the migrations. Everything in it is lost. */
export async function resetSchema(url: string): Promise<void> {
  // One query with both statements: PostgreSQL runs it as one transaction.
  await runSql(url, 'DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS prisma CASCADE');
  await runPrisma(url, ['db', 'migrate', '--no-advance-ref']);
  await runPrisma(url, ['db', 'verify']);
}

/**
 * Recreates the database `<name>_<suffix>` beside the one of `DATABASE_URL`, with an empty schema,
 * and returns its URL. Ends the connections of whoever still uses it.
 */
export async function prepareDatabase(suffix: 'test' | 'e2e'): Promise<string> {
  // Checked at run time too, because this function drops a database.
  if (suffix !== 'test' && suffix !== 'e2e') {
    throw new Error('The suffix of a prepared database is "test" or "e2e".');
  }
  const baseUrl = databaseUrl();
  const url = new URL(baseUrl);
  const baseName = decodeURIComponent(url.pathname.slice(1));
  const name = `${baseName}_${suffix}`;
  if (baseName === '' || Buffer.byteLength(name) > MAX_IDENTIFIER_BYTES) {
    throw new Error('DATABASE_URL must name a database, with a name of at most 58 bytes.');
  }
  url.pathname = `/${encodeURIComponent(name)}`;

  // Two calls: neither statement may run inside a transaction.
  await runSql(baseUrl, `DROP DATABASE IF EXISTS ${escapeIdentifier(name)} WITH (FORCE)`);
  await runSql(baseUrl, `CREATE DATABASE ${escapeIdentifier(name)}`);
  await resetSchema(url.href);
  return url.href;
}

async function runSql(url: string, sql: string): Promise<void> {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(sql);
  } finally {
    await client.end();
  }
}

/** Passes the URL in the environment, because a command line is visible to other users. */
async function runPrisma(url: string, args: readonly string[]): Promise<void> {
  const child = spawn(process.execPath, [PRISMA_CLI, ...args], {
    cwd: PROJECT_ROOT,
    env: { ...process.env, DATABASE_URL: url, PRISMA_DISABLE_TELEMETRY: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  const collect = (chunk: Buffer): void => {
    output += chunk.toString();
  };
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  const [exitCode] = await once(child, 'close');
  if (exitCode !== 0) {
    throw new Error(`prisma ${args.join(' ')} failed (exit ${exitCode}):\n${output}`);
  }
}
