# Task 03 deviations

- Decided (class 4): the message of a 400 is shown as the API sends it; task 02 makes it say what is accepted (`km must be a string with 1 to 6 digits and at most 2 decimals, for example "12.5".`). Evidence: the screen checks the same rule first, so a 400 is rare. Undo: replace it with a fixed text in `src/web/api.ts`.
- Decided (class 4): `vite.config.ts`, outside Touches, proxies `/api/` instead of `/api`. Evidence: the old prefix also caught the module `/api.ts`, so the development server showed a blank page. Undo: restore the key and rename `src/web/api.ts`.
- Decided (class 4): a failed reload shows the list error only while no list has ever loaded. Evidence: S5, S10 and S13. Undo: change the condition in `loadList`.
- Decided (class 4): only the screen's own check marks the field invalid; server errors use the same alert. Evidence: S3 and S4. Undo: the `invalid` flag in `ConversionForm.tsx`.
- Decided (class 4): the typed value stays after a success. Evidence: the task asks to clear nothing. Undo: clear it in `ConversionForm.tsx`.
- Decided (class 4): after a successful `Try again`, focus moves to the list heading. Evidence: the button disappears, and the goal asks for keyboard use. Undo: remove `retryButton` in `ConversionList.tsx`.
- Decided (class 3): the main session made the review fixes itself instead of the implementer. Evidence: the fixes are a few lines each. Undo: none needed.
- Decided (class 4): the list is loaded again after a failed conversion too. Evidence: review finding 2; an answer can be lost after the row was stored. Undo: call `loadList` only after a success.
