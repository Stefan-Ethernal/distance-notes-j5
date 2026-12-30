# Decisions

What was decided for Distance Notes, the options that were open, and the reason. New rows go at the
end of the table.

| Topic | Decision | Options | Reason |
| --- | --- | --- | --- |
| Layout | One package | One package; a pnpm workspace | A workspace is more configuration for one server and one screen |
| Prisma | Version 8 | Version 8; version 7 with `@prisma/client` | Version 7 is better known but already the previous major, and the project adopts the newest stable release |
| Arithmetic | `BigInt` on whole hundredths | `BigInt`; floating point; a decimal library | Floating point is wrong at exact halves (5000 km is exactly 3106.855); a library is a dependency for one multiplication |
| `km` in answers | The text as sent (`"12.50"` stays `"12.50"`), stored as text | Text; a number column | A number column changes what the user typed (`007`, `12.50`) |
| `id` | An increasing integer; "newest first" is `id` descending | Integer; UUID | With UUIDs, two rows in one millisecond would have no order |
| Wrong body | Missing `km`, a JSON number, malformed JSON and a non-object body all answer 400 `VALIDATION_ERROR` | Refuse; turn a number into text | The brief says `km` is a string |
| Request format | Only `application/json` is read; a form body is an invalid body | JSON only; Nest's default, which also reads forms | Forms would be a second, untested way in |
| Other errors | The same `{code, message}` shape: `NOT_FOUND`, `INTERNAL_ERROR`; no internals in the message | One shape; Nest's default shape | Nest's default would give one client two shapes |
| Zero | `0` is valid | Accept; refuse | The brief's pattern allows it |
| Spaces, comma | The screen trims spaces; `12,5` gets a message that asks for a point | Ask for a point; accept a comma | With a comma accepted, `1,234` would be ambiguous |
| `pnpm start` | Builds, then serves on port 3000 (`PORT` overrides) | Build and serve; serve only | A fresh clone has no build |
| `pnpm db:reset` | Drops the schemas `public` and `prisma`, applies the migrations, verifies the result | Drop the schemas; drop the database | Dropping the database needs a second connection and more rights |
| Test databases | Separate `<name>_test` and `<name>_e2e`, recreated per run | Separate databases; the database of `DATABASE_URL` | Tests would erase the rows of `DATABASE_URL` |
| Lint | oxlint and Prettier | oxlint; ESLint with `typescript-eslint` | `typescript-eslint` accepts TypeScript below 6.1 only, and the project uses TypeScript 7 |
| GitHub ruleset | Not applied; the pull requests keep to it anyway | Leave it; apply it | It is a repository setting the brief does not ask for; `REPORT.md` names it |
| Silent server | The screen gives up on a request after 10 seconds and says so | 10 seconds; wait as long as the browser does | Without a limit the button would stay on "Converting…" for minutes |
| Failed list reload | After a conversion the new row stays and no error shows, unless the list never loaded | Keep quiet; show an error | The conversion worked and its row is on screen, so an error would only confuse |
| Test database in use | Recreating `<name>_test` or `<name>_e2e` ends the connections to it | End them; fail | A forgotten client would block every later test run, and these databases hold nothing worth keeping |
| Other client errors | They keep their status, with a code made from its name (413 is `PAYLOAD_TOO_LARGE`) | Keep the status; answer them all as 400 | The client can tell a body that is too large from an invalid `km` |
| Answer lost on the way | After a failed conversion the list is loaded again | Load again; only say that it failed | The conversion may be stored although the answer never arrived |
| Security headers | Nest's defaults, without `upgrade-insecure-requests` | Defaults; none; all of them | The application is served over plain HTTP, where that directive makes browsers look for its files over HTTPS |
| Shared list | One list for everybody, named as a gap in `REPORT.md` | One list; a list per browser | The brief asks for "the last 10 conversions" and names no users |
