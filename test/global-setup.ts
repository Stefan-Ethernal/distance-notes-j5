import type { TestProject } from 'vitest/node';
import { prepareDatabase } from '../scripts/database.ts';

declare module 'vitest' {
  export interface ProvidedContext {
    /** The database the tests use. */
    testDatabaseUrl: string;
    /** The database of `DATABASE_URL` in the shell, which the tests must leave alone. */
    originalDatabaseUrl: string;
  }
}

export default async function setup(project: TestProject): Promise<void> {
  const originalDatabaseUrl = process.env['DATABASE_URL'] ?? '';
  const testDatabaseUrl = await prepareDatabase('test');
  project.provide('originalDatabaseUrl', originalDatabaseUrl);
  project.provide('testDatabaseUrl', testDatabaseUrl);
  process.env['DATABASE_URL'] = testDatabaseUrl;
}
