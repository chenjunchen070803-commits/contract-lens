# Contributing

Use Node 22+. No dependency installation is required. Run `npm test` and `npm run build` before proposing a change. Keep the engine in `core.mjs` independent of the DOM; add regression tests for semantic changes. Render user-supplied text with `textContent` or the shared escaping function. Do not add network calls, analytics or automatic persistence without an explicit architectural discussion.

Bug reports should contain a minimal **synthetic** input, expected output, actual output and browser version. Never attach real secrets or personal data. Changes to exported formats need a schema version change or backward-compatible reader.
