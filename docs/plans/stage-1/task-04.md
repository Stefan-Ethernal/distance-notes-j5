# Task 04 — End-to-end tests

**Goal:** The whole product is proven in a real browser against the built server and PostgreSQL:
converting, refusing, remembering and recovering. These tests join the full gate, so later changes
keep the flow working. Defects they show in the server or the screen are fixed here, each with a
test.

**Estimate:** 0.3 h. **Branch:** `stage-1/04-e2e`.
**PR title:** `test(e2e): cover the conversion flow in a browser`.

**Touches:**

- Create: `e2e/conversions.spec.ts`
- Modify: `playwright.config.ts` (one worker, traces kept on failure, `list` reporter so that CI names each test), `e2e/smoke.spec.ts` (only to
  remove what the new file covers), `src/server/**` and `src/web/**` (only to fix a defect a scenario
  shows, with its test in `test/**` where it is an API test), `DECISIONS.md` (new decisions only)

**Interfaces:**

- Consumes: the index's row "Screen texts" and the screen (03), `scripts/e2e-server.ts` and the API
  (02), `E2E_PORT` and `test:e2e` (01).
- Produces: nothing a later task's code uses.

## Scenarios

The product exists before these tests, so a scenario may pass on its first run. S1, S3 and S4 repeat in
a browser what tasks 02 and 03 proved red first; Step 2 proves that the other tests can fail.

| Id | Kind | Given / When / Then | Proof |
| --- | --- | --- | --- |
| S1 | happy | Given the screen, when `12.5` is typed and Convert is clicked, then `12.5 km = 7.77 miles` shows and tops the list, also after a reload, and the browser console has no error | test `converts and remembers` (behaviour red in tasks 02 and 03) |
| S2 | happy | Given 11 conversions made through the API, when the screen opens, then it lists 10, newest first, without the oldest | test `shows only the last ten` (red at Step 2) |
| S3 | happy | Given only a keyboard, when the user tabs to the field, types and presses Enter, then the result shows and focus is still visible | test `works by keyboard` (behaviour red in task 03) |
| S4 | negative | Given `1.234`, when converted, then the alert explains the rule and the list is unchanged | test `refuses an invalid value` (behaviour red in task 03) |
| S5 | negative | Given the API unreachable, when converting, then an alert shows and the value stays; when it is back, the same click works | test `recovers when the server is back` (red at Step 2) |
| S6 | interaction | Given the screen with a result and with an error, in light and dark, when axe checks WCAG 2.2 AA, then it finds nothing | test `has no accessibility violations` (red at Step 2) |
| S7 | interaction | Given a 320 px wide window with ten long values, when the screen shows, then the page does not scroll sideways | test `fits a narrow phone` (red at Step 2) |
| S8 (round 0) | interaction | Given a 320 px wide window, when `999999.99` is converted and then `1.234` is refused, then neither the result nor the alert makes the page scroll sideways | test `fits a narrow phone with a result and an error` (red at Step 2) |

## Steps

- [x] **Step 1: Write the tests.** S1–S7 in `e2e/conversions.spec.ts`, finding elements by role and
  label. The tests share one database, so they run one after another, and each compares only rows it
  made itself or a list it filled with 10 newer rows.

- [x] **Step 2: See S2, S5, S6, S7 and S8 fail once.** Break the behaviour in the built files or with a
  routed answer (for S2 a limit of 11, for S6 a removed label, and so on), run `pnpm test:e2e` and note
  the failure of each; then restore with `pnpm build`. Expected: each of the five fails for its own
  reason at least once, and `git status --short` shows no change under `src/`.

- [x] **Step 3: Run them on the real product.** `pnpm build && pnpm test:e2e`. Expected: all pass. A
  failure is a defect: fix its cause in `src/`, with a unit or API test where one can show it.

- [x] **Step 4: Check that they are stable.** `pnpm exec playwright test --repeat-each=3`. Expected:
  every run passes without retries.

- [x] **Step 5: Look at the screen.** Save four screenshots outside the repository and read them: the
  result at desktop and at phone width in light, the error at phone width in light and in dark. Expected:
  nothing overlaps, is cut off or is hard to read; otherwise fix it and repeat Step 3.

- [x] **Step 6: Commit.** Stage the files of Touches by path.

  ```bash
  git commit -m "test(e2e): cover the conversion flow in a browser"
  ```

## Verify

```bash
pnpm check:full
gh pr checks <number>
```

Expected: the gate exits 0 with S1 to S8 listed as passed (S1, S2, S3, S4, S5, S6, S7, S8), here and in
CI's `check` job.

## Done when

- The flow of the brief is seen working in a browser, list limit and reload included. (S1, S2)
- The screen works by keyboard, on a narrow phone and for assistive technology. (S3, S6, S7)
- Bad input and a missing server are explained and recoverable. (S4, S5)
