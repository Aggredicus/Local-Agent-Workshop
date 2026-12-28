# Continue LAW development

Next task — Finish opt-in status and cancellation supervision. Keep it separate from the loopback worker and verify revocation.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — feat: back up private history and restore into a fresh paused profile

Paths — maintenance.mjs, test-maintenance.mjs, project.mjs, package-windows.ps1, package.json, README.md, START-HERE.txt.

Verification — npm test passed with synthetic WAL data, Git refs, unchanged original, tamper rejection, paused restore and temporary Ed25519 test pair. Preview ZIP is unsigned. No operator data or publisher key used.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
