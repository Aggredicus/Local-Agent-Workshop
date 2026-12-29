# Resume isolated LAW development

Goal — inspect and improve LAW offline alongside the installed application. Branch `feat/local-review-flow` from `law-next` (31e6855). Use `git status -sb`, `git log -8 --oneline` and `git diff law-next...HEAD --stat`. No push, release, startup registration, migration, dependency installation or system configuration.

Preview milestone — see README.md “Side-by-side Windows preview”. In PowerShell run `& '.\LAW Preview.cmd' status`. Use start if stopped and stop when finished. The URL is http://127.0.0.1:17462/. Keep installed LAW and its data on 17461 untouched. Use neither npm start nor launch.mjs for preview. preview.mjs owns binding, lock, checkout identity, private data, local HEAD copy and session-specific shutdown. server.mjs enforces preview routes, skips downloads and wake helpers and blocks delivery. app.js, index.html and workshop.css identify the preview and expose local actions. Browser and Studio use same-origin requests. No automatic Git import. Preview Git changes do not change the served source.

Verified on Windows with existing dependencies — `node test-preview.mjs` and `node test-preview.mjs --live` passed with launcher collisions, exclusive lock, session, isolation sentinel, Chrome Workspace and Studio, stop/restart and real llama3.2:3b conversation. `node test-review.mjs --preview` and `node test-review.mjs --preview --live` passed with a disposable checkout, Git isolation, Chrome, pinned cached Docker and fixture or qwen2.5-coder:7b. The fixture covered both approval interruption points. Docker had networking off and no pulls. Host networking remained on. Shared Ollama and Docker can contend for resources. Only a small Git fixture was edited. No CI or release checks.

Previous milestones — bounded conversation history and drafts, project evidence, reviewed local commits, opt-in lessons and iteration. server.mjs and continuity.mjs reconcile matching receipts before work. Earlier Windows check, test:docker and test-continuity.mjs passed. Recovery assumes intact Git and SQLite. Keep this local-only approval separate from overnight delivery.

Final verification — isolated `npm.cmd run check` passed including the Windows build and Chrome suite. Both launcher modes passed again with a mismatched checkout marker and two origins in one Chrome context. The actual 17462 preview opened Workspace, Repository and Studio in a fresh browser with only preview-origin requests. A duplicate start was refused. Both listeners were loopback-only and the installed PID stayed unchanged. Preview was left running with no seeded tasks. Check status for the current PID.

Busy stop — `node test-preview.mjs` held a loopback fixture response while the Windows launcher requested shutdown. The same PID stayed active, completed the job and then stopped normally. Its job survived restart.

Next — test preview reopening after the source checkout advances. Use two temporary source commits. Accept when reopening preserves the private law-local tip and the UI identifies the original base without resetting either history.

Backlog — test conflicting receipts through Chrome. Preserve the deferred scan label regression as separate work (Scan public branch on #scan).
