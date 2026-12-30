import { databaseUrl, resetSchema } from './database.ts';

await resetSchema(databaseUrl());
console.log('The database is empty and has the current schema.');
