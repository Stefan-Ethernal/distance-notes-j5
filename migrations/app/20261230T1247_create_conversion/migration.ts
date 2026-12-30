#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/a17d294f51780b57f2f3c1838d510d4be0dac1381d21d04f0f9436ac6676fce9/contract';
import endContract from '../../snapshots/a17d294f51780b57f2f3c1838d510d4be0dac1381d21d04f0f9436ac6676fce9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'conversion',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('km', 'character varying(9)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 9 } },
          }),
          col('miles', 'numeric(8,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 8, scale: 2 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
