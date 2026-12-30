# Task 01 deviations

- Task 01 creates `src/server/api-error.filter.ts`, which the plan gave to task 02. Why: the index makes the error filter part of `configureApp`, produced by task 01, and an unknown path must already answer `{code, message}`. Approved by: docs/brief.md.
- For task 02: `src/server/api-error.filter.ts` exists already with the 404 mapping; extend it instead of creating it. Why: round 0 of task 01. Approved by: main session.
- Decided (class 4): the journal fragment and plan files are expected in `git status` and are committed by the main session. Evidence: index.md, Shared files. Undo: restore the line in Step 7.
- Decided (class 4): actionlint and zizmor run in CI's `workflow-lint` job, not before the PR. Evidence: `.github/workflows/ci.yml` runs both through Docker, which this container lacks. Undo: install the standalone tools and run them locally.
- Decided (class 4): no `pnpm-workspace.yaml` yet. Evidence: `pnpm install` reports no ignored build script. Undo: add the file.
- For task 02: `pnpm-workspace.yaml` does not exist; create it when Prisma brings in `esbuild`. Tests that import from `src/server` serve the raw `src/web`, not the build. Why: outcome of task 01. Approved by: main session.
- Decided (class 4): tests in `src/web` start with `// @vitest-environment jsdom`. Evidence: one `unit` project, and server tests need Node. Undo: split into two Vitest projects.
- For task 03: every test file in `src/web` that renders starts with `// @vitest-environment jsdom`. Why: outcome of task 01. Approved by: main session.
- Decided (class 4): client errors other than 404 are `VALIDATION_ERROR` with their own status, everything else is 500 `INTERNAL_ERROR` and is logged. Evidence: index.md, "Wrong body" and "Other errors". Undo: edit `toApiError`.
- Decided (class 4): lint has no type-aware rules. Evidence: the package list of Step 1. Undo: add `oxlint-tsgolint` and set `options.typeAware`.
- Decided (class 4): stricter compiler flags than listed. Evidence: `typescript:ts-conventions`. Undo: remove them from `tsconfig.json`.
- The security review that the code review asked for runs with task 02, over the parser, the filter and the route together. Why: no route takes input before task 02. Approved by: docs/brief.md.
