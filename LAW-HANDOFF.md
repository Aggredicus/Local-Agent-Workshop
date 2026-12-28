# Continue LAW development

Next task — Verify current PR checks. Exercise interrupted installer recovery and private backup restoration.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — feat: evaluate bounded local coaching changes against independent holdouts

Paths — trials.mjs, test-trials.mjs, test-evidence.mjs, server.mjs, project.mjs, app.js, index.html, launch.mjs, package-windows.ps1, package.json, test-ui.mjs, README.md.

Verification — npm test covers synthetic paired trials, corruption, missing observations, safety, review edits, ties, stale decisions and rollback. Docker oracle and Chrome review run in CI. Requires independently curated cases, a local model and human review for real efficacy.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
