# Task 01 — Skeleton, conversion rule, gates and CI

**Goal:** An application that installs, builds, starts on port 3000 and shows a page titled
"Distance Notes", with the conversion rule as tested pure functions. The fast and the full gate exist
and `.claude/ethernal.json` names them, so every later push and PR is checked. No API route and no
database access yet.

**Estimate:** 0.4 h. **Branch:** `stage-1/01-skeleton`.
**PR title:** `build(app): add the skeleton, the conversion rule and the gates`.

**Touches:**

- Create: `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `tsconfig.json`,
  `tsconfig.server.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`,
  `.oxlintrc.json`, `.prettierrc.json`, `.prettierignore`
- Create: `src/shared/conversion.ts`, `src/shared/conversion.test.ts`, `src/shared/api.ts`
- Create: `src/server/api-error.filter.ts`, `src/server/main.ts`, `src/server/app.ts`, `src/server/app.module.ts`
- Create: `src/web/index.html`, `src/web/main.tsx`, `src/web/App.tsx`, `src/web/App.test.tsx`,
  `src/web/test-setup.ts`
- Create: `e2e/smoke.spec.ts`, `DECISIONS.md`
- Modify: `.claude/ethernal.json` (`gates`, `sourceGlobs`), `.github/workflows/ci.yml` (job `check`,
  added to `ci-ok`'s `needs`), `.env.example` (`PORT`, `E2E_PORT`), `.gitleaks.toml` (title), `CLAUDE.md` (Stack, Layout,
  Commands, the two gate lines of Verification), `.gitignore` only if a new output is not covered

**Interfaces:**

- Consumes: nothing.
- Produces: the rows of the index's Shared interfaces marked 01.

```ts
// src/shared/conversion.ts
export const KM_PATTERN: RegExp; // ^\d{1,6}(\.\d{1,2})?$
export function isValidKm(value: unknown): value is string;
export function kmToMiles(km: string): string; // two decimals, half up; RangeError if invalid
```

## Scenarios

| Id | Kind | Given / When / Then | Proof |
| --- | --- | --- | --- |
| S1 | happy | Given `12.5`, `1`, `0`, `0.01`, `999999.99`, when converted, then `7.77`, `0.62`, `0.00`, `0.01`, `621370.99` | test `converts kilometres to miles` (red at Step 3) |
| S2 | happy | Given `5000`, whose product is exactly 3106.855, when converted, then `3106.86` | test `rounds an exact half up` (red at Step 3) |
| S3 | negative | Given each value of the index's Review focus 2, when checked, then `isValidKm` is false and `kmToMiles` throws `RangeError` | test `refuses values outside the pattern` (red at Step 3) |
| S4 | happy | Given a build, when a browser opens `/`, then the heading `Distance Notes` shows and no uncaught exception (`pageerror`) occurs | test `the page loads` in `e2e/smoke.spec.ts` (red at Step 3) |
| S5 | negative | Given the running server, when `/api/nothing` is requested, then 404 and JSON, never the page | test `an unknown API path is not the page` in `e2e/smoke.spec.ts` (red at Step 3) |
| S6 | interaction | Given the core push gate, when it reads `.claude/ethernal.json`, then it finds both gates | live: `python3 -c "import json;print(json.load(open('.claude/ethernal.json'))['gates'])"` → `{'fast': {'run': 'pnpm check:fast'}, 'full': {'run': 'pnpm check:full'}}` |
| S7 | interaction | Given a fresh checkout on a CI runner, when `ci.yml` runs, then `check` passes and `ci-ok` depends on it | live: `gh pr checks <number>` → `check`, `ci-ok` and `pr-title` pass |
| S8 (round 0) | negative | Given the JSON number `12.5` and the array `["12.5"]`, when checked, then `isValidKm` is false for both and `kmToMiles` throws `RangeError` | test `refuses non-strings that read as a valid value` in `src/shared/conversion.test.ts` (red at Step 3) |
| S9 (round 0) | negative | Given the running server, when `/api/nothing` is requested, then the 404 body is exactly `{code, message}` with `code` `NOT_FOUND` | test `an unknown API path is not the page` in `e2e/smoke.spec.ts` (red at Step 3) |
| S10 (round 0) | negative | Given `PORT` set to an empty string, when the server starts, then it listens on 3000 | live, after a build and with port 3000 free: `PORT= node dist/server/main.js`, then `curl -i http://localhost:3000/` → 200 |

## Steps

- [x] **Step 1: Set up the package.** Private ESM package, `packageManager` `pnpm@12.31.0`,
  `engines.node` `>=24`. Runtime packages: `@nestjs/core`, `@nestjs/common`,
  `@nestjs/platform-express`, `reflect-metadata`, `rxjs`, `react`, `react-dom`. Development:
  `typescript`, `vite`, `@vitejs/plugin-react`, `vitest`, `jsdom`, `@testing-library/react`,
  `@testing-library/dom`, `@testing-library/user-event`, `@testing-library/jest-dom`,
  `@nestjs/testing`, `supertest`, `@playwright/test`, `@axe-core/playwright`, `oxlint`, `prettier`
  and the `@types/*` they need (`@types/node` on major 24). Command: `pnpm install`. Expected: exit
  0; when pnpm reports ignored build scripts, name exactly those under `allowBuilds` in
  `pnpm-workspace.yaml` and run it again.

- [x] **Step 2: Configure the tools.** `tsconfig.json` checks everything without output: `strict`,
  `noUncheckedIndexedAccess`, `module` `preserve`, `moduleResolution` `bundler`, `jsx` `react-jsx`,
  both decorator options, `allowImportingTsExtensions`, `noEmit`, and `types` `["node", "vite/client"]`
  (without the latter TypeScript 7 refuses the style import of task 03). `tsconfig.server.json` emits
  `src/server`, `src/shared` and later `src/prisma` with `module` `nodenext`, `rootDir` `src`,
  `outDir` `dist`, `types` `["node"]`, without test files. Vite has root `src/web` and output `dist/web`; its
  development server proxies `/api` to port 3000. Scripts:

  | Script | Command |
  | --- | --- |
  | `build` | empty `dist`, `vite build`, `tsc -p tsconfig.server.json` |
  | `start` | `pnpm build && node dist/server/main.js` |
  | `lint` / `format` / `format:check` | `oxlint` with warnings denied / `prettier --write .` / `prettier --check .` |
  | `typecheck` | `tsc -p tsconfig.json` |
  | `test` | `vitest run --project unit` (files `src/**/*.test.{ts,tsx}`; `jsdom` for `src/web`) |
  | `test:e2e` | `playwright test` (needs a build) |
  | `check:fast` | `lint`, `format:check`, `typecheck`, `test` |
  | `check:full` | `check:fast`, `build`, `test:e2e` |

  `.prettierignore` leaves out `docs/`, `.claude/`, `.github/`, `*.md`, `pnpm-lock.yaml`, `dist/`,
  `migrations/`, `src/prisma/contract.json` and `src/prisma/contract.d.ts`. Playwright runs Chromium
  only and starts `node dist/server/main.js` itself with `PORT` = `E2E_PORT` or 3100 and
  `reuseExistingServer: false`. Command: `pnpm exec playwright test --list`. Expected: the
  configuration loads; "no tests found" is fine here.

- [x] **Step 3: Write the failing tests and see them fail.** S1–S3 in
  `src/shared/conversion.test.ts`, the heading in `src/web/App.test.tsx`, S4 and S5 in
  `e2e/smoke.spec.ts`. Commands: `pnpm test`, then `pnpm build; pnpm test:e2e`. Expected: both fail
  because the modules and the server do not exist.

- [x] **Step 4: Implement the shared modules, the server and the page.** `kmToMiles` works on whole
  hundredths as `BigInt`: hundredths × 621371, rounded half up to hundredths of a mile, with no
  `number` arithmetic. `main.ts` creates the application, calls `configureApp` and listens on `PORT`
  or 3000. `configureApp` serves `dist/web`, found relative to the module and not to the current
  directory, registers the JSON body parser (the application is created with `bodyParser: false`), registers
  the error filter (`src/server/api-error.filter.ts`: 404 is `NOT_FOUND`, every body is `{code, message}`;
  task 02 completes it), and enables shutdown hooks. `App` renders the heading only. Commands: `pnpm test`,
  `pnpm build && pnpm test:e2e`. Expected: S1–S5 pass.

- [x] **Step 5: Name the gates.** In `.claude/ethernal.json` add
  `"gates": {"fast": {"run": "pnpm check:fast"}, "full": {"run": "pnpm check:full"}}` and
  `"sourceGlobs": ["src/**", "scripts/**", "test/**", "e2e/**"]`, leaving the other keys. Command:
  S6's. Expected: S6's output. Then `pnpm check:full`. Expected: exit 0.

- [x] **Step 6: Add the CI job.** Job `check` in `ci.yml`, following `.claude/rules/workflows.md`:
  `permissions: contents: read`, `timeout-minutes: 15`, `actions/checkout` as pinned in the file with
  `persist-credentials: false`, `pnpm/action-setup` and `actions/setup-node` (Node 24) pinned as in
  the index's Facts, `pnpm install --frozen-lockfile`, `pnpm exec playwright install --with-deps
  chromium`, `pnpm check:full`. Add `check` to `needs` of `ci-ok` and change nothing else in the
  file. Command: `git diff .github/workflows/ci.yml`. Expected: one new job and the longer `needs`
  list. `actionlint` and `zizmor` need Docker here, so CI's `workflow-lint` job runs them.

- [x] **Step 7: Write the records.** `DECISIONS.md`: one short section or table row per row of the
  index's "Decisions taken while planning", each with decision, options and reason. `CLAUDE.md`: the
  real Stack, one Layout line per top-level directory, the Commands, and the gate lines of
  Verification naming `pnpm check:fast` and `pnpm check:full`. `.env.example`: `PORT=` and
  `E2E_PORT=`. `.gitleaks.toml`: `title = "distance-notes"`, since it names another project.
  Command: `git status --short`. Expected: only files listed under Touches, the
  journal fragment and plan files.

- [x] **Step 8: Commit.** Stage the files of Touches by path.

  ```bash
  git commit -m "build(app): add the skeleton, the conversion rule and the gates"
  ```

## Verify

```bash
pnpm install --frozen-lockfile
pnpm check:full
python3 -c "import json;print(json.load(open('.claude/ethernal.json'))['gates'])"
gh pr checks <number>
```

Expected: the gate exits 0 with the unit and smoke tests listed as passed (S1, S2, S3, S4, S5); the
two gates print (S6); every check passes (S7).

## Done when

- The conversion rule holds at the exact half and refuses every listed value. (S1, S2, S3)
- `pnpm start` serves the page, and an unknown API path is a JSON 404. (S4, S5)
- `.claude/ethernal.json` names both gates and CI runs the full one. (S6, S7)
- `DECISIONS.md` holds the planning decisions.
