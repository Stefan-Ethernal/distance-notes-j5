import postgres from '@prisma/orm-postgres/runtime';
import type { PostgresClient } from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';
import type { Contract } from './contract.d.js';
import contractJson from './contract.json' with { type: 'json' };

export type Database = PostgresClient<Contract>;

/** Connects on the first query, not here. */
export function createDatabase(url: string): Database {
  return postgres({ contract: contractFromJson<Contract>(contractJson), url });
}
