# Task 02 — Conversions API and database

**Goal:** `POST /api/conversions` stores a conversion and answers it; `GET /api/conversions` answers
the last 10, newest first. `pnpm db:reset` creates the schema in the database of `DATABASE_URL` and
empties it. API tests run against a real, separate database and are part of the full gate.

**Estimate:** 0.4 h. **Branch:** `stage-1/02-api`.
**PR title:** `feat(api): store and list conversions`.

**Touches:**

- Create: `prisma.config.ts`, `src/prisma/contract.prisma`, `src/prisma/contract.json` and
  `src/prisma/contract.d.ts` (generated), `src/prisma/db.ts`, `migrations/**` (generated)
- Create: `src/server/conversions/conversions.controller.ts`, `conversions.service.ts` and
  `conversions.module.ts` in the same directory, `src/server/database.module.ts`,
  `src/server/api-error.filter.ts`
- Create: `scripts/database.ts`, `scripts/db-reset.ts`, `scripts/e2e-server.ts`,
  `test/conversions.api.test.ts`, `test/database.test.ts`, `test/global-setup.ts`
- Modify: `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` (Prisma packages, scripts),
  `vitest.config.ts` (project `integration`), `playwright.config.ts` (server command),
  `src/server/app.module.ts`, `src/server/app.ts`, `src/server/main.ts`,
  `.github/workflows/ci.yml` (PostgreSQL service and `DATABASE_URL` in job `check`), `.env.example`
  (`DATABASE_URL`), `CLAUDE.md` (Layout, Commands), `DECISIONS.md` (new decisions only)

**Interfaces:**

- Consumes from 01: `isValidKm`, `kmToMiles`, `Conversion`, `ApiError`, `CONVERSIONS_PATH`,
  `configureApp`, `AppModule`, the scripts.
- Produces: `resetSchema`, `prepareDatabase`, `db:reset`, `db:emit`, `test:integration`, and the API:

```json
{
  "201": { "id": 1, "km": "12.5", "miles": "7.77", "createdAt": "2026-12-30T12:29:39.796Z" },
  "400": { "code": "VALIDATION_ERROR", "message": "km must be a string with 1 to 6 digits and at most 2 decimals, for example \"12.5\"." },
  "404": { "code": "NOT_FOUND", "message": "Not found." },
  "500": { "code": "INTERNAL_ERROR", "message": "Something went wrong. Try again." }
}
```

## Scenarios

| Id | Kind | Given / When / Then | Proof |
| --- | --- | --- | --- |
| S1 | happy | Given an empty table, when `{"km": "12.5"}` is posted, then 201 with exactly `id`, `km` `"12.5"`, `miles` `"7.77"` and an ISO `createdAt`, and the row is stored | test `stores and answers a conversion` (red at Step 5) |
| S2 | happy | Given `"5000"` and `"12.50"`, when posted, then `miles` is `"3106.86"` and `"7.77"`, and `km` comes back as sent | test `keeps km as sent and rounds half up` (red at Step 5) |
| S3 | happy | Given 12 conversions, when listed, then 200 and the 10 newest, newest first, each in the shape of S1; given none, then `[]` | test `lists the last ten newest first` (red at Step 5) |
| S4 | negative | Given each value of the index's Review focus 2, a JSON number, `null`, an array and a missing `km`, when posted, then 400 `VALIDATION_ERROR` with a message, and nothing is stored | test `refuses an invalid km` (red at Step 5) |
| S5 | negative | Given broken JSON, no body, a JSON array as body, `text/plain`, and `km=12.5` as `application/x-www-form-urlencoded`, when posted, then 400 `VALIDATION_ERROR` | test `refuses an unreadable body` (red at Step 5) |
| S6 | negative | Given `"1'); DROP TABLE conversion;--"` as `km`, when posted, then 400 and the table still answers | test `treats hostile text as invalid` (red at Step 5) |
| S7 | negative | Given a database that fails, when either route is called, then 500 `INTERNAL_ERROR` with the fixed message and no host, SQL or stack in the body, and the error is logged | test `hides internals when the database fails` (red at Step 5) |
| S8 | interaction | Given a database with rows, when `resetSchema` runs twice, then both runs succeed, the table exists and is empty | test `resets a used database` in `test/database.test.ts` (red at Step 5) |
| S9 | interaction | Given `DATABASE_URL`, when the tests run, then that database has the same tables and row counts before and after a reset and an insert | test `uses a database of its own` in `test/database.test.ts` (red at Step 5) |
| S10 | negative | Given no `DATABASE_URL`, when the server or `pnpm db:reset` starts, then it exits non-zero and names the variable | live: `env -u DATABASE_URL node scripts/db-reset.ts; echo $?` and the same for `node dist/server/main.js` → each a message with `DATABASE_URL`, then `1` |
| S11 | interaction | Given the smoke tests of task 01, when the full gate runs, then they pass against `<name>_e2e` | live: `pnpm check:full`, then the `psql` line of Verify → exit 0, then `conversion` |
| S12 (round 0) | happy | Given `"999999.99"`, `"0"` and `"007"`, when posted and then listed, then `km` is as sent and `miles` is `"621370.99"`, `"0.00"` and `"4.35"` in both answers | test `stores the smallest and largest values` (red at Step 5) |
| S13 (round 0) | negative | Given a JSON body over the parser's 100 kB limit, when posted, then 413 `PAYLOAD_TOO_LARGE` in the `ApiError` shape, and nothing is stored | test `refuses an oversized body` (red at Step 5) |
| S14 (round 0) | negative | Given a running application with an idle pooled connection, when PostgreSQL ends that connection, then the process stays up and a later `GET` answers 200 | test `survives a lost database connection` (red at Step 5) |
| S15 (round 0) | interaction | Given a client still connected to `<name>_test`, when `prepareDatabase('test')` runs, then it succeeds and the table is empty; the test runs last or reconnects | test `recreates a database that is in use` in `test/database.test.ts` (red at Step 5) |

## Steps

- [x] **Step 1: Add Prisma.** `pnpm add` the seven packages of the index's Facts row "Newest Prisma"
  that run in production (`prisma` itself and `@types/pg` as development packages; `pg` and
  `temporal-polyfill` at runtime), the `@prisma/orm-*` ones pinned to one exact release. Expected:
  exit 0; `allowBuilds` names any script pnpm reports.

- [x] **Step 2: Write the contract and the configuration.** Model `Conversion`, table `conversion`:
  `id` `Int @id @default(autoincrement())`; `km` `String(storage: varchar, length: 9)`; `miles`
  `Decimal(precision: 8, scale: 2, as: string)`; `createdAt` `DateTime @default(now())`.
  `prisma.config.ts` has the shape `prisma orm init` writes, without `dotenv`. Script `db:emit` =
  `prisma contract emit`. Command: `pnpm db:emit`. Expected: `Emitted contract.json and
  contract.d.ts`.

- [x] **Step 3: Plan the migration.** Command: `pnpm exec prisma migration plan --name
  create-conversion`. Expected: a DDL preview with one `CREATE TABLE "public"."conversion"` and new
  files under `migrations/`. Commit them as generated.

- [x] **Step 4: Write the failing tests.** S1–S7 in `test/conversions.api.test.ts` with
  `@nestjs/testing` and `supertest` through `configureApp`; S7 replaces the database provider with
  one that rejects. S8 and S9 in `test/database.test.ts`. `test/global-setup.ts` calls
  `prepareDatabase('test')` and gives the tests that URL as `DATABASE_URL`; it passes the original URL on through Vitest's `provide`, so
  S9 can compare the right database. The files of the project
  do not run in parallel, because they share it. Scripts: `test:integration` =
  `vitest run --project integration`, and `check:full` runs it after `build`.

- [x] **Step 5: Run them and see them fail.** `pnpm test:integration`. Expected: failures because
  `scripts/database.ts` and the routes do not exist.

- [x] **Step 6: Implement the database scripts.** `resetSchema(url)` drops the schemas `public` and
  `prisma` if they exist, runs `prisma db migrate --no-advance-ref` and `prisma db verify` as child
  processes without a shell, with the URL in their environment and never on the command line, and
  fails when either fails. `prepareDatabase(suffix)` derives the name from `DATABASE_URL`, refuses a
  suffix other than `test` or `e2e`, quotes the identifier, drops and creates that database, then
  calls `resetSchema`. `scripts/db-reset.ts` calls `resetSchema` for `DATABASE_URL`; script
  `db:reset` = `node scripts/db-reset.ts`. `scripts/e2e-server.ts` calls `prepareDatabase('e2e')` and
  starts `dist/server/main.js` with that URL, passing on signals; Playwright uses it as its server
  command. No script prints a URL. Command: `pnpm test:integration`. Expected: S8 and S9 pass.

- [x] **Step 7: Implement the routes.** The database client is a provider behind an injection token
  and is closed on shutdown; without `DATABASE_URL` the server exits with 1 and names the variable. The service validates nothing; the controller checks `isValidKm` on the
  untyped body. `ApiErrorFilter`, registered in `configureApp`, turns every error into `ApiError`:
  400 is `VALIDATION_ERROR` (body-parser errors included), 404 `NOT_FOUND`, any other client error
  keeps its status with a code derived from it, everything else is 500, logged. A missing body or
  any content type other than `application/json` counts as invalid. Command: `pnpm test:integration`. Expected: S1–S9 pass.

- [x] **Step 8: Extend CI and the documents.** Job `check` gets a `postgres` service: the image of
  the index's Facts, `POSTGRES_HOST_AUTH_METHOD: trust` (so no password is committed), a health
  check, port 5432, and `DATABASE_URL: postgresql://postgres@localhost:5432/app` with
  `POSTGRES_DB: app`. After the gate, one step runs `pnpm db:emit` and `git diff --exit-code`, so a
  stale generated contract fails. Update `CLAUDE.md` and `.env.example`. Command: `pnpm check:full`.
  Expected: exit 0.

- [x] **Step 9: Commit.** Stage the files of Touches by path.

  ```bash
  git commit -m "feat(api): store and list conversions"
  ```

## Verify

```bash
pnpm db:reset && git status --short
pnpm check:full
psql "$(node -e 'const u=new URL(process.env.DATABASE_URL);u.pathname+="_e2e";console.log(u.href)')" -Atc "select tablename from pg_tables where schemaname='public'"
env -u DATABASE_URL node scripts/db-reset.ts; echo $?
env -u DATABASE_URL node dist/server/main.js; echo $?
(PORT=3200 node dist/server/main.js > /tmp/api.log 2>&1 & echo $! > /tmp/api.pid)
curl -s --retry 20 --retry-connrefused --retry-delay 1 localhost:3200/api/conversions
curl -si localhost:3200/api/conversions -H 'content-type: application/json' -d '{"km":"12.5"}'
curl -si localhost:3200/api/conversions -H 'content-type: application/json' -d '{"km":"1.234"}'
curl -s localhost:3200/api/conversions; kill "$(cat /tmp/api.pid)"
```

Expected: `db:reset` exits 0 and leaves git clean; the gate exits 0 (S1, S2, S3, S4, S5, S6, S7, S8,
S9); the `psql` line prints `conversion` (S11); both runs without the variable print its name and `1`
(S10); then `[]`, a 201 with `7.77`, a
400 `VALIDATION_ERROR`, and a list with the one row (S1, S3, S4).

## Done when

- Both routes answer as the brief says, against PostgreSQL. (S1, S2, S3)
- No bad input or failing database gives anything but `{code, message}`. (S4, S5, S6, S7)
- `pnpm db:reset` works on an empty and on a used database, and tests never touch the database of
  `DATABASE_URL`. (S8, S9, S10)
- CI runs the API tests and the smoke tests against PostgreSQL 18. (S11)
