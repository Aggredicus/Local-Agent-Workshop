# Continue LAW development

Next task — In the Repository panel, add a visible summary of indexed, editable and read-only file counts after opening either a live or offline scan. Keep the commit and stale-source warning visible. Use app.js and index.html only. Preserve the existing path filter and selection behavior.

Acceptance — The total equals editable plus read-only. Filtering does not change the totals. Show the summary for both sources and clear it on repository or branch change. No new network calls. Run npm test in the project workspace. The reviewer should also run npm run check in the complete checkout and check a narrow Chrome window.

Current work — LAW now stores full managed Git history for a public branch and checkpoints verified edits on law-local. Use Repository → Open local Git. Use the board to plan and chain tasks. Refresh GitHub explicitly and review each change before publishing a topic branch.

Checks — npm run check, npm run test:docker and a real offline npm test passed locally. Chrome pilot with scripted responses committed two linked tasks locally. Check Actions on the selected SHA for release evidence. Credentialed push requires separate verification.

Limits — Public Aggredicus repositories only. No arbitrary shell, automatic installs or automatic merges. GitHub remains authoritative for online releases. Resolve divergence through a reviewed merge commit that includes the local branch. Keep the history intact.
Live verification — Qwen3 Coder passed a two-file edit and reopened the local commit. Release verification also waits for the specific follow-up link after navigation to avoid reading stale child links.
