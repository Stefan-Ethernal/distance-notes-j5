# Stage 1 — review log

Deviations from the spec, critic findings, owner actions and execution notes for this plan.

## Critic brief

`core:plan-critic` reviews this plan once, after every task file is written and before
execution. It reads the spec, `index.md`, every `task-NN.md` and this file. Weigh specially:
whether the plan leads to everything under "Done" in `docs/brief.md` with nobody available, whether
tasks 02 and 03 can really run side by side, and whether the plan is larger than this prototype
needs.

## Planned deviations from the spec

None. Where the brief leaves something open, the index's "Decisions taken while planning" says what
was chosen; task 01 copies it into `DECISIONS.md`.

## Owner actions

None is needed for the plan to finish. Afterwards, the owner may:

- [ ] Apply `.github/rulesets/main.json` to the repository, which is a change of settings.

- [ ] Flaky check, seen once: on 2026-12-30 the CI job `check` hung for over 6 minutes in `playwright
  install --with-deps chromium` on the `main` run 52757605531; the step had passed on every pull
  request. The run was cancelled and started again once. If it returns, give the step a time limit
  or cache the browser.

## Critic findings

| # | Severity | File and step | Finding | Decision |
| --- | --- | --- | --- | --- |
| 1 | blocker | task-01 S4; task-03 Step 5 | In task 03's worktree the list route does not exist, so the smoke test's "no console error" fails | accepted: S4 checks for uncaught exceptions; task 04 S1 checks the console, where the real API exists |
| 2 | major | task-01 Step 2; task-03 Step 4 | TypeScript 7 refuses the style import without `vite/client` types, and task 03 may not change `tsconfig.json` | accepted: both `types` lists are set in task 01 |
| 3 | major | index, Order and waves | No step says that the brief and the plan must be on `main` first | accepted: stated as a precondition; the plan's own PR fulfils it |
| 4 | minor | task-02 S5, Step 7 | Nest also reads form bodies, which S5 did not try | accepted: only JSON is read; added to S5, the index's interfaces and decisions |
| 5 | minor | task-02 S9, S10, S11 | Three proofs could pass on broken behaviour | accepted: the original URL is compared, the server is run without the variable, and the `_e2e` database is queried |
| 6 | minor | task-03 Step 4 | A failed reload would leave the new row out of the list | accepted: the row is added at once; new scenario S10 |
| 7 | minor | task-04 Steps 2 and 5 | More induced failures and screenshots than a prototype needs | accepted: four tests and four screenshots |
| 8 | minor | `.gitleaks.toml` | Its title names another project | accepted: title corrected in task 01; rejected: a known-gaps entry about git history, which would draw attention to a title that does no harm |

The critic's verdict was `Parallel plan: disagree`, only because of findings 1 and 2: "With those two
edits, the waves, the merge order and `Max parallel: 2` can stay as they are." Both edits are made, so
the plan counts as agreed. The critic runs once.

## Execution deviations

Not kept here: each task's deviations live in `deviations/task-NN.md` (heading `# Task NN
deviations`, one `- <deviation>. Why: <why>. Approved by: <who>.` bullet each), written by the
executing session, so parallel tasks do not conflict.
