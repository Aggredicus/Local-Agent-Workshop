# Continue LAW development

Next task — Add protected local Git intake and read-only context for approved tasks. Exercise dirty checkout, no network and restart behavior. Confirm action tests in CI.

Acceptance — Run npm test, npm run check on Windows, and npm run test:docker on the pinned Linux image. Preserve offline records and user edits. Require exact head checks and operator review before release.

Completed — feat: verify static UI changes with a separate offline browser action

Paths — Browser.Dockerfile, Browser.Dockerfile.dockerignore, .github/workflows/delivery.yml, README.md, project.mjs, server.mjs, delivery.mjs, index.html, app.js, package.json, test-behavior.mjs.

Verification — Node suite passed. This workspace lacks a functional Chromium installation. Windows runs the action fixtures in Chrome. Linux builds the opt-in browser image and exercises the isolated runner in CI.

Continuity — Follow ENGINEERING-PLAN.md and the Git history on agent/law-desktop-release. This handoff grants no permission to merge, publish, install, or access credentials. Keep live tests and fixtures distinct.
