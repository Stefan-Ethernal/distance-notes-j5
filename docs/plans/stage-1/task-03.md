# Task 03 — Conversion screen

**Goal:** The one screen of the product at `/`: a field for kilometres, a "Convert" button, the
result, and the last 10 conversions, newest first. It is usable by keyboard and screen reader, on a
phone and in a dark theme, and it says what happened when something fails. It is built against the
API contract below; the real API arrives in task 02, and task 04 tests both together.

**Estimate:** 0.4 h. **Branch:** `stage-1/03-screen`.
**PR title:** `feat(web): add the conversion screen`.

**Touches:**

- Create: `src/web/ConversionForm.tsx`, `src/web/ConversionList.tsx`, `src/web/api.ts`,
  `src/web/api.test.ts`, `src/web/styles.css`
- Modify: `src/web/App.tsx`, `src/web/App.test.tsx`, `src/web/main.tsx`, `src/web/index.html`
  (language, title, viewport), `DECISIONS.md` (new decisions only)

**Interfaces:**

- Consumes from 01: `isValidKm`, `Conversion`, `ApiError`, `CONVERSIONS_PATH`. The API:
  `POST /api/conversions` with `{"km": "<text>"}` answers 201 `Conversion` or an `ApiError` with
  status 400 or 500; `GET /api/conversions` answers 200 `Conversion[]`, at most 10, newest first.
- Produces: the texts and roles of the index's row "Screen texts", which task 04 relies on, and:

```ts
// src/web/api.ts: both throw an Error whose message can be shown to the user
export function convert(km: string): Promise<Conversion>;
export function listConversions(): Promise<Conversion[]>;
```

## Scenarios

All tests are in `src/web/App.test.tsx` with `fetch` faked, unless named otherwise.

| Id | Kind | Given / When / Then | Proof |
| --- | --- | --- | --- |
| S1 | happy | Given the screen, when `12.5` is typed and Convert is clicked, or Enter is pressed, then the status says `12.5 km = 7.77 miles` and the conversion is first in the list | test `converts and shows the result` (red at Step 2) |
| S2 | happy | Given stored conversions, when the screen opens, then they show in the order received, each with km, miles and time; given none, then `No conversions yet.` | test `shows the last conversions` (red at Step 2) |
| S3 | negative | Given an empty field, `abc`, `1.234` or `12,5`, when Convert is clicked, then an alert tied to the field says what is accepted, with a point for decimals, no request is sent, the value stays and the field has focus | test `explains an invalid value` (red at Step 2) |
| S4 | negative | Given a server that answers 500, a 400, HTML instead of JSON, or no answer, when converting, then an alert says it did not work and what to do, and the typed value stays | tests `reports a failed conversion`, and `turns every failure into a message` in `src/web/api.test.ts` (red at Step 2) |
| S5 | negative | Given a list that fails to load, when the screen opens, then the list area says so and offers `Try again`, which loads it; converting still works | test `recovers from a failed list` (red at Step 2) |
| S6 | negative | Given a request in progress, when Convert is clicked again, then no second request is sent and the button shows that it is busy | test `does not convert twice` (red at Step 2) |
| S7 | negative | Given a first list load that answers after a conversion, when it arrives, then the new conversion stays in the list | test `ignores a late list` (red at Step 2) |
| S8 | negative | Given an error or a result on screen, when the next conversion succeeds or fails, then the old message or result is gone | test `clears the previous outcome` (red at Step 2) |
| S9 | interaction | Given a value with spaces around it, when converted, then the shared rule accepts the trimmed value and the request carries it trimmed | test `trims spaces` (red at Step 2) |
| S10 | negative | Given a conversion that succeeds and a list reload that fails, when both have answered, then the result shows and the new conversion is first in the list | test `keeps the new row when the reload fails` (red at Step 2) |
| S11 (round 0) | negative | Given a request the server never answers, when 10 seconds pass, then `convert` and `listConversions` reject with a message for the user | test `gives up on a request without an answer` in `src/web/api.test.ts`, with time controlled by the test (red at Step 2) |
| S12 (round 0) | negative | Given a conversion in progress, when Enter is pressed in the field, then no second request is sent | test `does not convert twice with Enter` (red at Step 2) |
| S13 (round 0) | negative | Given a first list load that failed, when a conversion succeeds and its reload fails too, then the new row shows and the load error with `Try again` stays; when a reload succeeds, the error goes | test `keeps the list error until a load succeeds` (red at Step 2) |
| S14 (round 0) | negative | Given 10 rows, when a conversion succeeds and the reload fails, then the list has 10 rows, the new one first and the oldest gone | test `keeps at most ten rows` (red at Step 2) |

## Steps

- [x] **Step 1: Write the failing tests of S1–S10.** Task 01 installed every package this task needs; the
  package file belongs to task 02 in this wave. The tests find elements by role and
  label, use user-event, and wait for what the user sees, never for a fixed time.

- [x] **Step 2: Run them and see them fail.** `pnpm test`. Expected: every new test fails; those of
  task 01 pass.

- [x] **Step 3: Implement the requests.** `src/web/api.ts` maps every failure to one short message:
  the API's own message for a 400, otherwise a fixed text that says the conversion or the list could
  not be loaded and to try again.

- [x] **Step 4: Implement the screen.** `App` holds the state; the form and the list are separate
  components. The field is `type="text"` with `inputmode="decimal"` (a number field drops invalid
  text and accepts `1e3`), a visible label, a hint with the accepted range, and `aria-invalid` and
  `aria-describedby` for its error. The result is an element with `role="status"` that is always in
  the page, so a screen reader announces it. After a success, put the returned conversion
  at the top of the list at once (at most 10 rows), then load the list again and ignore the answer of
  any older request; if that load fails, keep the list as it is. The list is an ordered list
  under the heading `Last 10 conversions` with a `<time>` in the user's own format, and shows a
  loading text until the first answer. Command: `pnpm test`. Expected: S1–S10 pass.

- [x] **Step 5: Style it.** One centred column, system fonts, light and dark through
  `prefers-color-scheme`, visible focus, text contrast of at least 4.5:1, targets of at least 44 px,
  no sideways scrolling at 320 px. No styling package. Command: `E2E_PORT=3103 pnpm check:full`.
  Expected: exit 0.

- [x] **Step 6: Commit.** Stage the files of Touches by path.

  ```bash
  git commit -m "feat(web): add the conversion screen"
  ```

## Verify

```bash
pnpm test
E2E_PORT=3103 pnpm check:full
```

Expected: the tests of S1 to S10 are listed as passed (S1, S2, S3, S4, S5, S6, S7, S8, S9, S10) and the
gate exits 0. The screen against the real API is shown by task 04, not claimed here. The branch
merges `origin/main` with task 02 before its own merge; the smoke test then runs on the real server.

## Done when

- A user can convert, read the result and see the last conversions. (S1, S2, S9)
- Every failure is explained on the screen and nothing typed is lost. (S3, S4, S5, S8, S10)
- Slow answers and double clicks cause neither a wrong list nor a second row. (S6, S7)
