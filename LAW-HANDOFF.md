# Continue LAW development

Next task — Inspect integrated CI, polish setup and morning review, and finalize RC3 release qualification.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — test: replay a two-file save and reopen repair after two interruptions

Paths — .github/workflows/delivery.yml, test-journey.mjs, package.json.

Verification — npm test and node --check test-journey.mjs passed. Windows Chrome and Linux isolated browser execution pending. This uses a disposable hex fixture and fixed edits, not a live model or the operator checkout.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
