# Continue LAW development

Next task — Add local-only Git intake and guard against sensitive files entering model prompts. Verify Windows and Linux CI on the new profile list.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — fix: omit npm test for projects without a root manifest

Paths — project.mjs, test-project.mjs, test-ui.mjs.

Verification — Run 19 exposed the unavailable default test profile on a cached source. Node tests pass. Browser test now checks the chosen command and the plan response before waiting for the board.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
