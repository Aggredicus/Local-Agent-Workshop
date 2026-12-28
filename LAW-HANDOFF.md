# Continue LAW development

Next task — Verify the exact Windows archive, Linux checks and test merge. Use a disposable Windows account for the real-model and restore acceptance drill before integration.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — chore: assemble the RC3 desktop preview and record release gates

Paths — Development-checklist.md, ENGINEERING-PLAN.md, README.md, START-HERE.txt, package.json, package-lock.json, package-windows.ps1, test-package.mjs, test-delivery.mjs, update.mjs.

Verification — npm test passed. The earlier integrated fixture passed Chrome and offline Docker. RC3 includes browser setup assets, a synchronized lockfile, operator recovery instructions and package restart checks. No signing, live adoption or publication.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
