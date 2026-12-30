# Report

Distance Notes is finished as the brief describes it. The screen and both routes work, and all three
were seen working in a fresh clone of `main` on 2026-12-30.

## What was built

| Part | What it does | Where |
| --- | --- | --- |
| Screen at `/` | A field for kilometres, a Convert button, the result and the last 10 conversions, newest first. It explains invalid values and failures and keeps what was typed | `src/web` (React, Vite) |
| `POST /api/conversions` | Stores a conversion and answers 201 with `id`, `km`, `miles`, `createdAt`; an invalid `km` gets 400 `VALIDATION_ERROR` | `src/server` (NestJS) |
| `GET /api/conversions` | Answers the last 10, newest first | `src/server` |
| Conversion rule | Validates `km` and rounds half up to 2 decimals, without floating point | `src/shared`, used by the server; the screen uses its validation |
| Database | One table, created by a migration | `src/prisma`, `migrations` (Prisma 8, PostgreSQL 18) |

What was seen in the fresh clone, after `pnpm install`, `pnpm db:reset` and `pnpm start`:

- `POST` with `{"km": "12.5"}` answered 201 with `"miles": "7.77"`, and `GET` listed that row.
- `POST` with `{"km": "abc"}` answered 400 `VALIDATION_ERROR`.
- In Chromium, converting 42.2 showed `42.2 km = 26.22 miles` and put it above the earlier row, with
  no error in the browser console.
- git showed no changed file afterwards.

`DECISIONS.md` lists what the brief left open and how it was decided.

## How to run it

You need Node 24, pnpm 12 and PostgreSQL 18. `DATABASE_URL` must be set in the environment and name a
database that you own.

```bash
pnpm install
pnpm db:reset
pnpm start
```

Then open <http://localhost:3000>. `pnpm db:reset` deletes everything in that database: leave it out
when you start again and want to keep the conversions.

## How to run the tests

| Command | What it covers | Last result |
| --- | --- | --- |
| `pnpm check:fast` | Lint, format, types, then the unit and component tests (`pnpm test`) | 58 tests passed |
| `pnpm test:integration` | The API and the database scripts against PostgreSQL | 19 tests passed |
| `pnpm test:e2e` | The whole flow in Chromium, including keyboard use, a 320 px wide phone and an automated accessibility check; needs `pnpm build` first | 9 tests passed |
| `pnpm check:full` | All of the above, with the build | passed |

- The API and browser tests need `DATABASE_URL`, and its user must be allowed to create databases. They
  use two databases of their own, `<name>_test` and `<name>_e2e`, and do not touch your data.
- The browser tests need Chromium once: `pnpm exec playwright install chromium`.
- GitHub Actions runs `pnpm check:full` on every pull request and on `main`.

## Known gaps

For users:

- There are no accounts. Everyone who opens the application sees and adds to the same list.
- If the answer to a conversion is lost, the screen reports a failure although the row may be stored.
  It reloads the list so that the row shows, but converting again stores a second one.
- The screen is in English only. It was tested in Chromium only, and accessibility only with an
  automated check, not with a screen reader.

Before it goes public:

- It is not deployed anywhere, and it serves plain HTTP. With HTTPS in front, put
  `upgrade-insecure-requests` back into the security headers (`src/server/app.ts`).
- There is no rate limit, and rows are never deleted, so the table only grows.
- The server connects as the owner of the database. It should get a role that cannot change the schema.

For developers:

- The first migration cannot be rolled back; `pnpm db:reset` is the way back, and it deletes the data.
- Prisma 8 and TypeScript 7 are new major versions. `typescript-eslint` does not support TypeScript 7
  yet, so oxlint checks the code, without rules that need type information.
- `main` is not protected on GitHub. `.github/rulesets/main.json` holds suitable rules, but applying
  them is a repository setting and was left to the owner.

STATUS: DONE
