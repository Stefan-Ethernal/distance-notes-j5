import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prepareDatabase } from './database.ts';

/** Starts the built server on a fresh `<name>_e2e` database, for the Playwright tests. */
const SERVER = fileURLToPath(new URL('../dist/server/main.js', import.meta.url));

const url = await prepareDatabase('e2e');
const server = spawn(process.execPath, [SERVER], {
  env: { ...process.env, DATABASE_URL: url },
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.kill(signal));
}
server.on('exit', (code) => {
  process.exitCode = code ?? 1;
});
