import { Inject, Module } from '@nestjs/common';
import type { OnApplicationShutdown } from '@nestjs/common';
import { createDatabase } from '../prisma/db.js';
import type { Database } from '../prisma/db.js';

export const DATABASE = Symbol('DATABASE');

function databaseFromEnvironment(): Database {
  const url = process.env['DATABASE_URL'];
  if (!url) {
    throw new Error('DATABASE_URL is not set: export the URL of a PostgreSQL database.');
  }
  return createDatabase(url);
}

@Module({
  providers: [{ provide: DATABASE, useFactory: databaseFromEnvironment }],
  exports: [DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  /** Runs after the HTTP server has closed, so requests in flight still have their database. */
  async onApplicationShutdown(): Promise<void> {
    await this.database.close();
  }
}
