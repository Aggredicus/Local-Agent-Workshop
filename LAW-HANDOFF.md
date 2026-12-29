# Resume compact chat

Goal — make one local Ask conversation usable beside an editor. Branch `feat/compact-chat` in sibling worktree `law-compact-chat`, based on `6bf198b`. Check `git status -sb`, `git log -3 --oneline` and `git diff 6bf198b...HEAD --stat`. Keep the existing checkout and workers on 17461/17462 untouched. Do not start either launcher in this worktree. No installs, downloads, live inference, publishing or desktop changes.

Milestone — index.html, app.js and workshop.css add a compact popup with same-tab fallback. Routes `#chat` and `#chat-<Ask ID>` share the state, job, queue and cancellation APIs. There are no worker or schema changes. Session drafts are per turn. Context and prior turns use existing excerpts. The composer stays visible, scrollback pauses following and Latest resumes it. Full view returns to the task. README.md has keyboard controls and limitations.

Verified — `node --check app.js`, `git diff --check`, and `node test-preview.mjs` on Windows with an isolated worker, a loopback fixture and fresh headless Chrome. test-preview.mjs covers popup keyboard entry, multiline input, streaming before completion, reader scroll position, resize to 320 × 480, reply context, separate drafts, reload, model disappearance, worker reconnect, cancellation, full-view handoff, axe and the previous launcher checks. Use existing node_modules and studio.js copied into the worktree. No real model or live preview used. No claim of machine-wide offline coverage. Browser window behavior is browser-controlled. The test simulates disconnection by aborting state requests.

Next — run the broader Windows suite on disposable files. Check the workspace at narrow widths, confirm no effects on ordinary queue behavior and keep the branch ready for review.

Previous backlog — preserve preview Git history when source HEAD advances and test conflicting receipts in Chrome. The earlier review and isolated preview work is in the base commit.
