# Continue LAW development

Next task — Run the integrated offline repair regression and complete the Windows preview release audit.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — perf: reuse unchanged context scores and avoid duplicate Git reads

Paths — project.mjs, continuity.mjs, test-continuity.mjs, test-project.mjs, package.json, benchmark.mjs, README.md.

Verification — npm test checks fresh and cached excerpts after edits and query changes, retained local commits after rescan. npm run benchmark compares 11 synthetic pairs with equal output. Measures preparation only, not inference.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
