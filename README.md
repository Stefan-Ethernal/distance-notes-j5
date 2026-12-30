# Distance Notes

Converts kilometres to miles and remembers the last 10 conversions. One screen, two API routes, one
PostgreSQL table.

## Run it

You need Node 24, pnpm 12 and PostgreSQL 18, and a database that you own. Its URL goes into the
environment; nothing reads it from a file.

```bash
export DATABASE_URL=...   # postgresql://<user>:<password>@localhost:5432/<database>
pnpm install
pnpm db:reset             # creates the schema and DELETES every row in that database
pnpm start                # builds, then serves http://localhost:3000
```

`pnpm db:reset` is for the first start or a fresh one. To start again and keep the conversions, run
only `pnpm start`. `PORT` changes the port.

## Check it

```bash
pnpm check:fast   # lint, format, types, unit and component tests
pnpm check:full   # the same, plus the build, the API tests and the browser tests
```

The full check needs `DATABASE_URL` and, once, `pnpm exec playwright install chromium`.

## Read on

- [REPORT.md](REPORT.md): what was built, how it was tested and what is missing
- [DECISIONS.md](DECISIONS.md): what was decided and why
- [docs/brief.md](docs/brief.md): the brief
- [CLAUDE.md](CLAUDE.md): layout, commands and rules for whoever works on it
