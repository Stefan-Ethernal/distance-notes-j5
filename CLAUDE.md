# CLAUDE.md — Distance Notes

## Overview

Distance Notes converts kilometres to miles and remembers what was converted. `docs/brief.md` says the rest.

## Stack

- One pnpm package: TypeScript 7, Node 24, pnpm 12
- Backend: NestJS 12 on Express 5; it also serves the built screen
- Frontend: React 19, built with Vite 8
- Tests: Vitest 5 with Testing Library, Playwright 1.66 (Chromium)
- Lint and format: oxlint and Prettier (typescript-eslint does not support TypeScript 7)
- Planned (stage 1, task 02): PostgreSQL 18 through Prisma 8

## Layout

- `src/`: `server/` (NestJS), `web/` (React), `shared/` (pure functions and types both import)
- `e2e/`: Playwright tests against the built application
- `DECISIONS.md`: what was decided, the options and the reason
- `.github/`: GitHub workflows, the ruleset and the PR template
- `docs/`: documentation
- `.claude/`: Claude Code settings, the core plugin's `ethernal.json`, `rules/`

## Commands

- `pnpm install`: install the packages
- `pnpm start`: build, then serve everything on port 3000 (`PORT` overrides)
- `pnpm build`: build the screen and the server into `dist/`
- `pnpm lint`, `pnpm format`, `pnpm format:check`, `pnpm typecheck`: static checks
- `pnpm test`: unit and component tests; a test in `src/web` starts with `// @vitest-environment jsdom`
- `pnpm test:e2e`: Playwright tests; needs a build and, once, `pnpm exec playwright install chromium`
- `pnpm check:fast`: lint, format check, typecheck and unit tests
- `pnpm check:full`: the fast gate, the build and the Playwright tests

## Verification

- Before a push: `pnpm check:fast` (`gates.fast` in `.claude/ethernal.json`).
- Before a PR: `pnpm check:full` (`gates.full` in `.claude/ethernal.json`).
- API (nestjs): E2E tests against a real database (the one in `DATABASE_URL`; there is no
  Docker in this environment), then scripted
  HTTP requests against the running service.
- UI (react): Playwright E2E tests where the project has them, else Vitest component
  tests.
- Database (sql): migrations applied, and rolled back where the tool has a down path, on a
  disposable database.
- Then ask Claude to run its verify skill: a Scenario, Layer, Outcome table from real output.
- Results come from real output; anything not run is reported as not run.

## Rules

- Conventional commits, `<type>(<scope>): <summary>`. Why: the squash commit takes the PR
  title, and a readable history is the project's record of changes.
- One task = one branch = one small PR with one boundary. Why: a small PR is reviewed well.
- New environment variables go into `.env.example` with a name and no value. Why: secrets stay
  out of git and out of the model's context.
- Adopt the newest stable release of a dependency; fix the code instead of pinning back. Why:
  old versions pile up security fixes that are hard to catch up on.

## Don't

- Don't push to `main` or force-push; open a PR.
- Don't merge with a red or missing required check.
- Don't read, print or commit `.env` files.
- Don't describe unverified behaviour as verified.
