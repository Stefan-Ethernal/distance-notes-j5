# Task 05 — Fresh-clone check and report

**Goal:** Proof that a stranger can clone `main`, run the three commands of the brief and use the
product, and `REPORT.md`, which says so. The report is the last file written.

**Estimate:** 0.2 h. **Branch:** `stage-1/05-report`.
**PR title:** `docs: report what was built and how to run it`.

**Touches:**

- Create: `REPORT.md`
- Modify: `README.md` (what it is, how to run and test it, links to `REPORT.md` and `DECISIONS.md`),
  `DECISIONS.md` (anything decided and not yet recorded), `CLAUDE.md` (only stale lines)

A defect found here is fixed in its own `fix(...)` PR before this task goes on.

**Interfaces:**

- Consumes: `pnpm install`, `pnpm db:reset`, `pnpm start`, `pnpm check:fast`, `pnpm check:full` and
  the merged product.
- Produces: `REPORT.md`, whose last line is `STATUS: DONE`.

## Scenarios

| Id | Kind | Given / When / Then | Proof |
| --- | --- | --- | --- |
| S1 | happy | Given a fresh clone of `main` and only `DATABASE_URL` set, when the three commands run, then port 3000 serves the screen and both routes | live: the commands of Step 1 → 200 for `/`, 201 with `7.77`, a list with that row |
| S2 | negative | Given that server, when `{"km": "abc"}` is posted, then 400 `VALIDATION_ERROR` | live: the last `curl` of Step 1 → `400` and the code |
| S3 | interaction | Given the clone after the three commands, when git is asked, then it shows no change | live: `git -C <clone> status --short` → no output |
| S4 | happy | Given `REPORT.md` on `main`, when its last line is read, then it is `STATUS: DONE` | live: the last command of Verify → `STATUS: DONE` |

## Steps

- [ ] **Step 1: Run the product from a fresh clone.** Port 3000 must be free. `db:reset` empties the
  database of `DATABASE_URL`: look at it first with `psql "$DATABASE_URL" -c '\dt'`; it is the
  empty development database of the brief. Start the server in the background and stop it afterwards.

  ```bash
  dir=$(mktemp -d) && git clone -q "$(git remote get-url origin)" "$dir/app" && cd "$dir/app"
  pnpm install && pnpm db:reset
  (pnpm start > "$dir/start.log" 2>&1 &)
  curl -s -o /dev/null -w '%{http_code}\n' --retry 60 --retry-connrefused --retry-delay 1 localhost:3000/
  curl -si localhost:3000/api/conversions -H 'content-type: application/json' -d '{"km":"12.5"}'
  curl -s localhost:3000/api/conversions
  curl -si localhost:3000/api/conversions -H 'content-type: application/json' -d '{"km":"abc"}'
  git status --short
  ```

  Expected: as S1, S2 and S3 say.

- [ ] **Step 2: Use the screen in a browser.** With that server running, a Playwright script outside
  the repository converts one value at `http://localhost:3000/` and saves a screenshot; read it.
  Expected: the result and the list show the value. Then stop the server, run `pnpm db:reset` once
  more, so the database is left with the schema and no rows, and remove the clone.

- [ ] **Step 3: Run the gates.** `pnpm check:fast` and `pnpm check:full` in the working copy.
  Expected: both exit 0; keep the numbers of passed tests for the report.

- [ ] **Step 4: Update `README.md`, `DECISIONS.md` and `CLAUDE.md`.** Check every command named in
  them against `package.json`. Commit: `git commit -m "docs: update the readme and the decisions"`.
  Expected: a clean `git status --short` except for plan and journal files, which are committed now
  too, so that the report is the last change.

- [ ] **Step 5: Write `REPORT.md`, last.** Headings and what each must say:

  | Heading | Points |
  | --- | --- |
  | What was built | the screen, the two routes, the parts and where they live; what was seen working, and how |
  | How to run it | requirements (Node 24, pnpm, PostgreSQL 18, `DATABASE_URL`), the three commands, the address, a warning that `db:reset` erases the data |
  | How to run the tests | each test command, what it covers, that the user of `DATABASE_URL` must be allowed to create databases, how to install Chromium |
  | Known gaps | at least: no accounts, so everyone shares one list; no rate limit; rows are never deleted; the first migration has no down path; the GitHub ruleset file is not applied; nothing is deployed; whatever the reviews left open |

  Only results of this plan's runs are stated as facts. The file ends with the line `STATUS: DONE`
  and a newline. Command: `tail -n 1 REPORT.md`. Expected: `STATUS: DONE`.

- [ ] **Step 6: Commit.**

  ```bash
  git add REPORT.md
  git commit -m "docs: report what was built and how to run it"
  ```

## Verify

After the merge:

```bash
git fetch origin main && git ls-tree --name-only origin/main | grep -E 'REPORT|DECISIONS'
gh run list --branch main --limit 1 --workflow ci
git show origin/main:REPORT.md | tail -n 1
```

Expected: both files are listed, the last run on `main` is `success`, and the last line is
`STATUS: DONE` (S4). S1, S2 and S3 are proven by the output of Step 1. When a check fails, correct
the cause and the report in a follow-up PR; the task is not done before that.

## Done when

- The three commands of the brief work in a fresh clone, and the screen and both routes have been
  seen working there. (S1, S2, S3)
- `main` holds everything and its CI is green; `REPORT.md` ends with `STATUS: DONE`. (S4)
