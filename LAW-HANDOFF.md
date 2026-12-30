# Desktop UX and security

Objective - reconcile local review, compact chat, bounded workers, Docker readiness, evidence, the recovered desktop and RC3. Preserve local Git and existing data. Freefall now has a separate local test workspace. See README and the milestones below.
Also retain the worker, phone, and per-agent draft integrity changes; local commits and release permission stay separate.

Worker - server.mjs parses each write once, checks the envelope and returns safe errors. download-models.mjs refuses redirects. test-worker.mjs covers malformed, oversized and cross-origin requests and checks that pause state stays unchanged.

Checks - reviewed the worker and model request paths and checked syntax. Run Windows Chrome and pinned Docker checks on the complete branch. Next verify phone isolation, draft recovery, handoff validation and Studio recovery. Accept only if rejected requests preserve state, a changed code clears prior access and invalid imports leave active work intact.

Keep the desktop preview designation. No installation, migration or promotion. Require exact CI results before release.
Limits - live model, physical phone, existing user data migration and interrupted power tests remain separate. The local Windows checkout and offline snapshot require refresh when connected. Keep the preview designation.

Phone - phone.js binds cancellation to the last confirmed code and ignores outdated responses and timers. test-phone.mjs covers edits, silent autofill and page exit. Reviewed handlers and syntax. Next check imports and storage in Chrome.

Evidence correction - evidence/run.mjs and evidence/PROTOCOL.md now cover proposal and approval with the same fixture. Checked both pinned signatures. Re-run all eight slots before interpreting results. Next verify that verdicts survive local approval.

Verdicts - evidence.mjs and test-evidence.mjs preserve the original task and evidence across rechecks and commits. Checked the changed fields against server.mjs. Verify failed retry, committed review and stale-base rejection in CI before promotion.

Freefall prerequisite - project.mjs sends the exact project base, scope, selected check, platform and limits with edit requests. node test-project.mjs passed. No desktop tools exposed. Next verify fixture-only authorization and revocation in isolation.
F01 - freefall.mjs is a test-only registry and in-memory form. node test-freefall.mjs passed invalid scope, denied requests, fresh single-use tickets, budgets, deadlines, revocation and receipt serialization. No desktop endpoint. Next add explicit UX feedback with zero implicit permissions.
Freefall simulations - opt into touch, mouse and keyboard checks for one static action. See project.mjs, server.mjs, app.js and index.html. node test-behavior.mjs and test-agent-ui.mjs passed with scripted repairs. Next verify Docker replay and separate human scores.
Quality - evidence.mjs stores checked-patch ratings separately from technical decisions. Project board shows customer and operator means without targets and separate simulation totals. node test-evidence.mjs passed. Chrome recorded feedback and drafted a follow-up. Docker simulation, journey and test-review.mjs --preview --live passed with local Qwen. Next verify draft-only dictation.
Text-only release. Dictation deferred by request. No microphone or speech pack required.
Sandbox - node sandbox.mjs up stages committed LAW, builds locally and runs an isolated 64 GB service and tests. See compose.sandbox.yaml and Sandbox.Dockerfile. Node syntax and Compose validation passed. Next verify cgroup, HTTP and npm suite inside Docker. No daemon socket or remote access.
Profiles - 64 GB startup, HTTP, isolation and npm test passed in Docker. Added decimal 2, 4, 8, 16 and 32 GB via node sandbox.mjs up <GB>. Compose validation passed for six sizes and 3 GB was refused. Next verify the live matrix.
Profile matrix - all six sizes passed npm test, cgroup and isolation at c46d282. Linux rounds down to whole pages. Freefall host via LAW_FREEFALL=1 and node preview.mjs start on 17463. Repository uses sandbox-manager.mjs to reuse a healthy test worker or start 2 GB. Desktop controls and an inbox are isolated from normal preview. Auto detected the live 64 GB sandbox. Next verify Chrome and DM filtering.
Discord - discord.mjs is a separate foreground bot for one DM author. node test-discord.mjs passed owner, DM, stale, duplicate, summary and draft tests. No live Discord connection. Next verify Freefall UI against the local worker.
Runtime - LAW Freefall.cmd and LAW Discord.cmd launch separately. Logs rotate. Smaller profiles have reduced CPU ceilings. MCP discovery via mcp-probe.mjs verified cached sequentialthinking on 2024-11-05 with no network or tool calls. Verified the tuned matrix and Chrome Auto at 54a9817, local inbox, MCP and 13 models. Repeat for the text-only build.

Evidence binding - sandbox tests now require a clean checkout and matching full Git revision. The launcher pins the container ID, validates the image and revision, rechecks after testing and emits a structured local receipt. Repository distinguishes health from current-build verification. A detached Git worktree CI fixture exercises stale and dirty rejection without modifying the operator's branch. No new host input, network permission or automated approval. Verify the hosted Windows, pinned container and 2 GB sandbox jobs on this candidate before integration.

Composer - app.js validates restored pins and draft fields, keeps unsaved changes per tab on write failures and isolates successful replies from storage errors. test-ui.mjs exercises switching agent drafts with malformed state and blocked writes. Checked syntax. Next verify project imports preserve the selected scope on failure.

Freefall desktop candidate - original topmost adjustable Windows command bar, operator-selected target, local Ollama one-step planning, explicit action review, bounded UI Automation invoke/value/select/toggle and separate demo/installer. Native live acceptance remains pending; do not report general desktop control. Reuse the local sandbox/provenance checks unchanged. No MCP host tools or cloud model calls; no change to installed LAW or auto-update. Browser demo is a simulation. See FREEFALL-DESKTOP.md; rebuild/check ZIP with scripts/build-freefall-installer.py.

F02 pilot - `freefall-observe.ps1` explicitly launches and observes only its private, short-lived Windows synthetic form via UI Automation. A private handle handshake and process/nonce checks precede bounded accessibility metadata; no text values, screenshots, arbitrary window targeting, or native input. `node test-freefall-observer.mjs` checks the contract without launching a GUI; `npm run test:freefall-observe` is the explicit native Windows acceptance check. The fixture closes before evidence is returned. Native observation sessions/tickets and host actions remain unimplemented. Require passing native Windows CI plus standard Windows and Docker checks before considering integration.

