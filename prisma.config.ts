import { defineConfig as ormConfig } from '@prisma/orm-postgres/config';
import { definePrismaConfig } from 'prisma/config';

const connection = process.env['DATABASE_URL'];

export default definePrismaConfig({
  orm: ormConfig({
    contract: './src/prisma/contract.prisma',
    // `db:emit` and `migration plan` work offline, so the variable may be missing here.
    ...(connection ? { db: { connection } } : {}),
  }),
});
