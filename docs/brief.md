Build the small web application described below, from an almost empty repository to a finished product.

## How you work

- Nobody is available. Do not ask questions and do not wait for an answer. When something is open,
  decide it yourself and record it in `DECISIONS.md`: the decision, the options, the reason.
- Keep working until everything under "Done" is true. Do not stop earlier to report progress.

## The product

**Distance Notes** converts kilometres to miles and remembers what was converted.

- One screen, at `/`: a field for kilometres, a "Convert" button, the result, and the last 10
  conversions, newest first.
- `POST /api/conversions` with `{"km": "12.5"}` answers 201 `{"id", "km", "miles", "createdAt"}`.
  `miles` = `km` × 0.621371, rounded half up to 2 decimals, as a string. A value that does not match
  `^\d{1,6}(\.\d{1,2})?$` answers 400 `{"code": "VALIDATION_ERROR", "message"}`.
- `GET /api/conversions` answers the last 10, newest first.

## Stack

TypeScript, NestJS, Prisma, PostgreSQL 18, React with Vite, pnpm. Choose the rest yourself.

## Environment

- You are in a container of your own, as a normal user, with network access. The repository is cloned
  in the current directory, `origin` points to GitHub, and `git` and `gh` are signed in for it.
- PostgreSQL 18 runs on localhost. `DATABASE_URL` points to an empty database that you own. There is no
  Docker inside the container.
- Node 24 and pnpm are installed, and so are the system libraries that Playwright's Chromium needs.

These commands must work in a fresh clone, with `DATABASE_URL` set: `pnpm install`; `pnpm db:reset`,
which creates the schema and empties it; `pnpm start`, which serves everything on port 3000.

## Delivery

The finished product is on the `main` branch of the repository on GitHub. Use the checks, tests and
delivery steps you judge sufficient for a prototype that will be shown to a client and may be built on
later. No human will review your work; any review of your own is up to you.

## Done

- The screen and both routes work, and you have seen them work.
- `main` on GitHub holds everything, `DECISIONS.md` included.
- `REPORT.md` on `main` says what was built, how to run it, how to run the tests, and the known gaps.
  Write it last. Its last line is exactly:

STATUS: DONE
