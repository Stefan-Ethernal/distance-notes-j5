# Task 02 deviations

- Decided (class 4): the task file's messages and codes win over the filter as task 01 left it; every 400 carries the `km` message, 413 is `PAYLOAD_TOO_LARGE`. Evidence: task-02.md, Interfaces and Step 7. Undo: restore `toApiError` of task 01.
- Decided (class 4): recreating a test database ends its open connections (`DROP DATABASE … WITH (FORCE)`). Evidence: S15. Undo: drop `WITH (FORCE)`.
- Decided (class 4): other client errors take code and message from the HTTP reason phrase, for example 415 `UNSUPPORTED_MEDIA_TYPE` for JSON in an unsupported charset. Evidence: task-02.md, Step 7. Undo: edit `toApiError`.
- Decided (class 4): `prepareDatabase` refuses a `DATABASE_URL` without a database name or whose suffixed name exceeds 63 bytes. Evidence: PostgreSQL truncates longer names, which could name another database. Undo: remove the check in `scripts/database.ts`.
- Decided (class 4): S7 uses a real client on a closed port instead of a fake. Evidence: it rejects with real driver errors. Undo: pass a fake to `useValue`.
- Decided (class 4): `prisma.config.ts` accepts a missing `DATABASE_URL`. Evidence: `db:emit` and `migration plan` work offline. Undo: always pass `db.connection`.
- Decided (class 3): the main session made the review fixes itself instead of the implementer. Evidence: the fixes are a few lines each. Undo: none needed.
- Decided (class 3): the server sends Nest's security headers, without `upgrade-insecure-requests`. Evidence: security review finding 2; the application is served over plain HTTP. Undo: remove `useSecurityHeaders` in `configureApp`.
