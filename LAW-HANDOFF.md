# Resume local review work

Goal — Follow conversations and improve LAW offline with visible evidence and per-patch approval. Local branch `feat/local-review-flow` starts at `law-next` (31e6855). Inspect with `git status -sb`, `git log -6 --oneline` and `git diff law-next...HEAD --stat`. No push, publish, installs or desktop update.

Worker milestone — server.mjs and continuity.mjs keep ordinary managed proposals pending in SQLite. Approval checks the candidate and local base, reruns the profile and uses the existing atomic Git receipt. Decline keeps the evidence. Dependent tasks wait for review. Snapshot, lesson and separately authorized overnight paths remain distinct.

Passed on Windows with existing dependencies — `npm.cmd test`, `npm.cmd run test:docker`, `node test-review.mjs` (fixture model, temporary Git, isolated worker restart, real offline Docker, mismatch, decline, dependency wait, approval and replay). No CI or release run. Test evidence covers indexed files only. Local worker assumes a trusted account.

Chrome milestone — app.js, index.html and workshop.css show bounded thread context, resume links, selected checks, scope and review controls. README.md covers use and verification. Passed `node test-ui.mjs` with Playwright Chrome and the existing Studio bundle (draft reload, context, accessibility and mobile), plus `node test-review.mjs --live` with installed qwen2.5-coder:7b, real Docker, restart, mobile Chrome, dismissed confirmation, fresh checks and a temporary local commit.

Iteration milestone — server.mjs adds the original test profile and check outcomes to project reply context without raw logs. Prepare next iteration in app.js/index.html asks before replacing a draft, restores eligible scope offline and clears scheduling and lesson opt-in. test-review.mjs checks that the next planned task uses the approved base, with guidance only after opt-in. A duplicate HTML ID found during review is fixed and covered.

Verified — Windows `npm.cmd run check` passed in a disposable source copy with existing node_modules, including build, Chrome, accessibility and mobile. Both review smoke modes passed with offline Docker. The final fixture run additionally rejected a stale second proposal after approval advanced law-local. No npm ci or image pull. The live test edited a small synthetic module, not installed LAW. Draft replies are tab-scoped. Old jobs may lack structured checks. Local approval is separate from the existing operator-authorized overnight controller.

Resume — read README.md “Resume and review locally”. Run `node test-review.mjs` for a disposable check. The final fixture run injected one failing Docker recheck in the temporary worker. Chrome showed the error and log, the Git head stayed unchanged and a second confirmation succeeded. Live mode excludes fault injection.

Recovery milestone — server.mjs now reconciles pending approved receipts before queue processing. continuity.mjs checks the exact tree, parent, task and branch ancestry. README.md documents recovery. The new test-review.mjs fixture reproduced a missing SQLite commit before the fix. Afterward `node test-review.mjs` passed with a disposable worker exiting between Git and SQLite, two restarts, one commit, one recovery event, replay rejection and the matching Chrome board revision. `node test-continuity.mjs` passed for missing, mismatched and valid older receipts. Assumes an intact database and Git store. No recovery of corrupt storage.

Before Git — test-review.mjs also exits after a passing recheck before the Git transaction. Restart preserved the original branch and pending candidate with no receipt. A new explicit approval was required. server.mjs clears obsolete failure text when a recheck passes and avoids repeating identical startup errors in SQLite. Passed the expanded `node test-review.mjs`, `npm.cmd run test:docker` and isolated Windows `npm.cmd run check` (existing dependencies, temporary build). Use the README recovery commands without --live. No installed LAW data, downloads or existing containers were used as fixtures.

Next priority — exercise an inconsistent receipt through the worker and Chrome. Seed a conflicting task receipt only in the disposable repository. Accept when both restarts leave the task pending with a visible error, one diagnostic and no branch movement.

Deferred previous task — change the Repository scan label to Scan public branch in index.html, keeping the scan ID and binding. Verify npm test and Chrome visible text separately.
