# Stage 1 — implementation plan

> **For agentic workers:** run this plan with `/core:execute docs/plans/stage-1`. Implementers and
> reviewers receive this index plus their own `task-NN.md` only. Steps use checkbox (`- [ ]`)
> syntax; only the executing session ticks them.

**Goal:** Distance Notes, finished and on `main`: one screen that converts kilometres to miles and
shows the last 10 conversions, the two API routes behind it, and `REPORT.md` ending in
`STATUS: DONE`.

**Architecture:** One pnpm package. A NestJS server (`src/server`) answers `/api/conversions` and
serves the built React screen (`src/web`, Vite) from the same port. The rule for a valid value and
the conversion live in pure functions in `src/shared`, which server and screen import. PostgreSQL is
reached through the Prisma 8 client in `src/prisma`; the schema comes from committed migrations.
Tests: Vitest unit and component tests, Vitest API tests against a real database, Playwright tests
against the built application.

**Tech stack:** TypeScript 7, Node 24, pnpm 12, NestJS 12 (Express 5), Prisma 8, PostgreSQL 18,
React 19, Vite 8, Vitest 5, Testing Library, Playwright 1.66, oxlint, Prettier.

**Spec:** `docs/brief.md`, all of it: "The product", "Stack", "Environment", "Delivery", "Done".

## Global constraints

Every task's requirements implicitly include this section.

- Nobody is available. `AskUserQuestion` is not used and no run ends in a question. The brief gives
  the standing permission to decide: whatever `references/decisions.md` would ask (class 1 and 2) is
  decided from the brief, logged in the task's deviations file as `Approved by: docs/brief.md`, and
  recorded in `DECISIONS.md` as decision, options, reason. Never force-push and never merge on red.
- Pull requests are squash-merged once `ci-ok` and `pr-title` are green.
- Never read or print the value of `DATABASE_URL`, and never commit a connection string with a
  password. New environment variables go into `.env.example`, name only.
- Every table change is a Prisma migration in `migrations/`; a merged migration is never edited.
- Adopt the version `pnpm add <package>` resolves (it can trail the newest on npm; see Facts).
- Set `PRISMA_DISABLE_TELEMETRY=1` for every Prisma CLI call. Its line "Prisma agent skills are out
  of date" is harmless.
- Relative imports under `src/` end in `.js`; files run directly by Node (`scripts/`) import each
  other with `.ts` and use only erasable TypeScript (no enums, no parameter properties).
- Keep it a small prototype: no accounts, paging, deletion, translations or Docker image.
- Keep `package.json` scripts free of `sleep`; a command over 4 minutes runs in the background.

## Facts verified while planning (2026-12-30, Node 24.24.0, pnpm 12.31.0)

Each was run in a scratch project outside the repository unless a source is named.

| Fact | Result | Source |
| --- | --- | --- |
| Newest Prisma | `prisma` 8.0.1 is `latest`; `@prisma/client` stops at 7.10.1. Version 8 replaces it with `@prisma/orm-postgres` plus the platform packages `@prisma/orm-framework`, `-family-sql`, `-target-postgres`, `-toolchain`, all on one release, and `pg`, `@types/pg`, `temporal-polyfill` | `npm view`; README of `@prisma/orm-postgres` 8.0.1 |
| Prisma 8 files | `prisma.config.ts`, `src/prisma/contract.prisma` (first line `// use prisma-8`, a `capabilities` block with `+postgres18` and `+postgresDriver`), generated and committed `contract.json` and `contract.d.ts`, `migrations/` | `prisma orm init` output |
| Prisma 8 commands | `prisma contract emit`; `prisma migration plan --name <slug>` (offline); `prisma db migrate --no-advance-ref`; `prisma db verify` (exit 4 on drift). There is no `db reset` command | run; `--help` |
| `prisma db migrate` without `--no-advance-ref` | rewrites `migrations/app/refs/db.json` outside CI, so the working tree gets dirty | run; `--help` |
| Prisma's own records | live in schema `prisma` of the same database; dropping `prisma` and `public` and migrating again rebuilds both, as the database owner | run |
| Down path | `prisma db migrate --to @empty` fails with `MIGRATION.PATH_UNREACHABLE`: the first migration has no rollback; `pnpm db:reset` is the way back | run |
| Queries | `db.orm.public.<Model>.create({...})` returns the row; `.orderBy((c) => c.id.desc()).limit(10).all()` lists; `db.close()` exists | run; packaged `queries-postgres.md` |
| Column types | `String(storage: varchar, length: 9)` and `Decimal(precision: 8, scale: 2, as: string)`; the latter writes `'7.7'` and reads `"7.70"`; `DateTime` is `timestamptz(3)` read as a `Date` | run |
| TypeScript 7.1 | `tsc` emits legacy decorators with metadata, so Nest constructor injection by type works in the built server; it copies the imported `contract.json` to the output | run |
| Vitest 5 | runs Nest controllers and `@nestjs/testing` with constructor injection when the root `tsconfig.json` sets `experimentalDecorators` and `emitDecoratorMetadata`; without them the transform fails | run |
| Lint | `typescript-eslint` 8.79 accepts TypeScript below 6.1 only, so ESLint cannot be used with TypeScript 7; `oxlint` 1.100 runs on it | `npm view typescript-eslint peerDependencies`; run |
| pnpm 12 | `pnpm install` exits non-zero on an unapproved build script (`esbuild`, pulled in by Prisma) until `allowBuilds` in `pnpm-workspace.yaml` names it; `pnpm add` resolved Nest 12.7.6 although npm lists 12.8.0 | run |
| Node 24 | runs `.ts` files directly | run |
| Database | PostgreSQL 18.7; the user may create databases; the `public` schema holds no tables | `psql` |
| Playwright | 1.66.1 uses Chromium build 1260, which is already installed for this user | `playwright install --dry-run`; `ls ~/.cache/ms-playwright` |
| GitHub | the repository is public, the `gh` user is admin, squash merge is allowed; no ruleset is applied and `main` is not protected | `gh api` |
| CI pins | `pnpm/action-setup` v6.1.1 = `73e46992e05b19abd31f2f3c20e0e7370d762115`; `actions/setup-node` v7.2.0 = `8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`; `actions/checkout` as in `ci.yml`; image `postgres:18.7@sha256:6ffe8a1f493d046f17c6ba72238347d9b9c63bf90d1dd385ecee394942eaf8bc` | `gh api`; Docker registry |
| Gate format | `gates` in `.claude/ethernal.json` is `{"fast": {"run": "<command>"}, "full": {"run": "<command>"}}`; `sourceGlobs` is a list of strings | core 0.18.1 `config.py` |
| Rounding | whole hundredths × 621371 can end on an exact half: 5000 km = 3106.855, which must give `3106.86` | arithmetic |

## Decisions taken while planning

Task 01 copies these into `DECISIONS.md`, with the options and the reason.

| Topic | Decision | Rejected, and why |
| --- | --- | --- |
| Layout | one package | a pnpm workspace: more configuration for one server and one screen |
| Prisma | version 8 | version 7 with `@prisma/client`: known better, but already the previous major, and the project adopts the newest stable release |
| Arithmetic | `BigInt` on whole hundredths | floating point: wrong at exact halves; a decimal library: a dependency for one multiplication |
| `km` in answers | the text as sent (`"12.50"` stays `"12.50"`), stored as text | a number column: changes what the user typed (`007`, `12.50`) |
| `id` | an increasing integer; "newest first" is `id` descending | a UUID: two rows in one millisecond would have no order |
| Wrong body | missing `km`, a JSON number, malformed JSON and a non-object body all answer 400 `VALIDATION_ERROR` | coercing a number: the brief says a string |
| Request format | only `application/json` is read; a form body is an invalid body | Nest's default, which also reads forms: a second, untested way in |
| Other errors | the same `{code, message}` shape: `NOT_FOUND`, `INTERNAL_ERROR`; no internals in the message | Nest's default shape: two shapes for one client |
| Zero | `0` is valid | refusing it: the brief's pattern allows it |
| Spaces, comma | the screen trims spaces; `12,5` gets a message that asks for a point | accepting a comma: `1,234` would be ambiguous |
| `pnpm start` | builds, then serves on port 3000 (`PORT` overrides) | serving only: a fresh clone has no build |
| `pnpm db:reset` | drops schemas `public` and `prisma`, applies the migrations, verifies the result | dropping the database: needs a second connection and more rights |
| Test databases | separate `<name>_test` and `<name>_e2e`, recreated per run | the database of `DATABASE_URL`: tests would erase its rows |
| Lint | oxlint and Prettier | ESLint: see Facts |
| GitHub ruleset | not applied; the plan's PRs keep to it anyway | applying it: a repository setting the brief does not ask for; named in `REPORT.md` |

## Review focus

The inputs and conditions no happy-path test exercises, most likely first. Each line names the
task whose tests pin it.

1. **Rounding at an exact half and at the limits.** `5000`, `0`, `0.01`, `999999.99` (task 01).
2. **Values that nearly match.** `""`, `" 12"`, `"12."`, `".5"`, `"1.234"`, `"1234567"`, `"-1"`,
   `"1e3"`, `"12,5"`, `"12\n"`, Arabic digits, a JSON number, `null`, an array (tasks 01, 02).
3. **Malformed or missing body.** Broken JSON, no body, wrong content type (task 02).
4. **The database fails.** The answer is 500 `INTERNAL_ERROR` without internals, and the screen says
   so and keeps the typed value (tasks 02, 03).
5. **Late answers on the screen.** The first list load arriving after a conversion must not hide the
   new row; a double click must not convert twice (task 03).
6. **Fresh clone.** The three commands work with no leftover build, and leave git clean (task 05).

## Shared interfaces

Names later tasks rely on. An implementer sees only their own task file and this index, so these
names, paths and signatures are binding; a task that needs to change one records it in
`deviations/task-NN.md` and updates this section in the same PR.

| Name | Value or signature | Produced by | Used by |
| --- | --- | --- | --- |
| `src/shared/conversion.ts` | `KM_PATTERN: RegExp`; `isValidKm(value: unknown): value is string`; `kmToMiles(km: string): string` (throws `RangeError` on an invalid value) | 01 | 02, 03 |
| `src/shared/api.ts` | `interface Conversion { id: number; km: string; miles: string; createdAt: string }` (`createdAt` is ISO 8601 UTC); `interface ApiError { code: string; message: string }`; `CONVERSIONS_PATH = '/api/conversions'` | 01 | 02, 03 |
| `src/server/app.ts` | `configureApp(app: NestExpressApplication): void`: everything `main.ts` and a test share (static files, JSON body parser, error filter, shutdown hooks). The application is created with `bodyParser: false`, by `main.ts` and by tests | 01 | 02 |
| `src/server/app.module.ts` | `class AppModule` | 01 | 02 |
| `src/web/App.tsx` | `export function App()`; `src/web/main.tsx` mounts it | 01 | 03 |
| `dist/` | `dist/server/main.js`, `dist/shared`, `dist/prisma` from `tsc`; `dist/web` from Vite | 01 | 02, 04 |
| Scripts | `build`, `start`, `lint`, `format`, `format:check`, `typecheck`, `test`, `test:e2e`, `check:fast`, `check:full` | 01 | all |
| Scripts | `db:reset`, `db:emit`, `test:integration` (added to `check:full`) | 02 | 04, 05 |
| Gates | `gates.fast.run` = `pnpm check:fast`; `gates.full.run` = `pnpm check:full` | 01 | all |
| `scripts/database.ts` | `resetSchema(url: string): Promise<void>`; `prepareDatabase(suffix: 'test' \| 'e2e'): Promise<string>` (recreates `<name>_<suffix>` beside `DATABASE_URL`, returns its URL) | 02 | 04 |
| Environment | `DATABASE_URL`; `PORT` (default 3000); `E2E_PORT` (default 3100, the port of the Playwright server) | 01, 02 | all |
| Screen texts | heading `Distance Notes`; field label `Kilometres`; button `Convert`; second heading `Last 10 conversions`; result in `role="status"` as `12.5 km = 7.77 miles`; field error in `role="alert"` | 03 | 04 |

## Tasks

One task = one branch = one PR = one boundary. Branch `stage-1/NN-slug`. "Impl." is the
implementer's model and "Review" the combined spec and quality reviewer's.

| # | Task | PR title | Estimate | Impl. | Review | Depends | Wave |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 01 | Skeleton, conversion rule, gates and CI | `build(app): add the skeleton, the conversion rule and the gates` | 0.4 h | opus | opus | – | 1 |
| 02 | Conversions API and database | `feat(api): store and list conversions` | 0.4 h | opus | opus | 01 | 2 |
| 03 | Conversion screen | `feat(web): add the conversion screen` | 0.4 h | opus | opus | 01 | 2 |
| 04 | End-to-end tests | `test(e2e): cover the conversion flow in a browser` | 0.3 h | opus | opus | 02, 03 | 3 |
| 05 | Fresh-clone check and report | `docs: report what was built and how to run it` | 0.2 h | opus | opus | 04 | 4 |

Estimates are wall-clock time from the start of a task to its PR when agents carry it out with no
engineer at hand, review and CI included, written before the tasks start: 1.7 h.

No budget: no comparable plan with a wave line and timed rows exists in this repository.

### Order and waves

Dependencies: 01 → 02; 01 → 03; 02 and 03 → 04; 04 → 05.

Precondition: `docs/brief.md` and this directory are on `main`, merged from `docs/stage-1-plan`
before the first task starts; the worktrees are created from `origin/main`.

Wave 1: 01 — everything else edits or runs what it creates.
Wave 2: 02, 03 — 02 owns `package.json`, the server, the database and CI; 03 owns `src/web`. Task 01
installs what 03 needs, so 03 does not touch `package.json`.
Wave 3: 04 — needs the real API and the real screen.
Wave 4: 05 — reports on the finished product, so it comes last.

Shared files: `docs/efficiency/journal.md`, `docs/efficiency/journal.d/*`, `DECISIONS.md` (rows are
appended; keep both sides on a merge); this index and `review.md` are themselves shared (keep both
sides' rows on a merge). Execution deviations are one file per task (`deviations/task-NN.md`), so
they do not conflict.

Max parallel: 2 (the widest wave has two tasks).

Pre-review: on

Task format: v2

Merge order inside a wave: Tasks table order; each branch merges `origin/main` first.

## Workflow

`/core:execute` runs each task: worktree, journal fragment, round 0, implementer, review,
verify, PR and merge order (its skill and `references/review-loop.md`). This plan departs from
it only as listed:

- A question that would go to the engineer is decided and logged (Global constraints), because
  nobody is available.
- A worktree gets its own `pnpm install --frozen-lockfile` instead of a symlinked `node_modules`:
  task 02 adds packages, which through a symlink would change the other checkouts.
- Task 03 runs the full gate with `E2E_PORT=3103`, so it can run beside task 02's.

## Plan done when

- `POST` and `GET /api/conversions` and the screen at `/` have been seen working in a run of
  `pnpm start` from a fresh clone of `main` (task 05).
- `.claude/ethernal.json` on `main` names the fast and the full gate, and both pass (task 01).
- `main` on GitHub holds every task's change and `DECISIONS.md`, and its last CI run is green.
- The last line of `REPORT.md` on `main` is exactly `STATUS: DONE` (task 05).
