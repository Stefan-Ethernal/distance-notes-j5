# Task 04 deviations

- Decided (class 4): Playwright uses the `list` reporter. Evidence: `playwright.config.ts` sets none, and CI's default prints no test names, which Verify asks for. Undo: remove the line.
- An API test for a defect found here may go into `test/**`, which Touches did not list. Why: round 0. Approved by: docs/brief.md.
- Decided (class 4): S6 checks the invalid-value error, not the server failure. Evidence: both use the same alert element. Undo: add a routed failure to that test.
