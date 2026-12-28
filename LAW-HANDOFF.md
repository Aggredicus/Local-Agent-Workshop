# Continue LAW development

Next task — Verify the PR checks and harden restart receipts and queue controls.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — feat: import committed local Git history without disturbing the checkout

Paths — operator.mjs, continuity.mjs, project.mjs, repository.mjs, server.mjs, index.html, app.js, test-continuity.mjs, test-ui.mjs, README.md.

Verification — npm test on Linux. Dirty index, worktree, untracked files, private commits, publication refusal and synthetic token omission passed. Desktop dialog requires live Windows review. Replace fixed UI test delay with server readiness.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
