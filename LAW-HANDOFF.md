# Desktop integration in progress

Objective - combine reviewed local edits, isolated preview, compact chat and the Freefall design on law-next. Preserve original task history and separate publication approval. Freefall remains a proposal in docs/recursive-improvement/FREEFALL.md.

Paths - README.md, app.js, index.html, workshop.css, server.mjs, continuity.mjs, preview.mjs, LAW Preview.cmd and related review, preview, continuity and UI tests.

Checks - compare to the compact-chat source tree and run syntax checks and the continuity fixture. Installed dependencies are reused because registry DNS failed. Local Docker Desktop is unavailable. Windows Chrome and the pinned container must pass CI before promotion.

Next - integrate Docker readiness, bounded sessions and the evidence harness. Require independent drafts, cancellation, review and working compact chat. Reconcile the recovery and release candidates before deployment. Do not run live publication or overwrite local history.

Docker readiness - integrated docker-readiness.mjs, test-docker-readiness.mjs, project.mjs and package.json. All 10 simulated checks passed. Real engine unavailable locally. Next verify the pinned image in CI and combine the offline evidence fixtures.

Evidence - evidence/PROTOCOL.md and isolated fixture.mjs and run.mjs passed syntax checks. No measurements collected. Next verify independent sessions using the mock agent tests.

Bounded sessions - merged app.js, index.html, workshop.css and server.mjs. Check test-agents.mjs, test-agent-ui.mjs and compact preview together. Next verify session isolation with independent drafts and preserve existing work during shutdown.

Agent worker and composer fixtures passed, including a new compact reply ownership regression. Chrome and container checks pending. Next reconcile release and recovery scope and rerun desktop tests.
