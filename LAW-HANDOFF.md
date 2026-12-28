# Continue LAW development

Next task — Show the scheduled start time and predecessor status on each queued project card. Use app.js and workshop.css. Use existing queue data without new requests. Keep controls keyboard accessible and avoid horizontal overflow.

Acceptance — Distinguish a future start, a waiting predecessor and a runnable task. Preserve existing status, links and start controls. Verify at 390px and desktop widths. Run npm test in the offline project and npm run check in a full checkout.

Completed — LAW generated the source count summary from its offline handoff. The local Git commit 5b3063f passed npm test, was independently checked in Chrome and published to a review branch through LAW with Git Credential Manager. The release follow-up puts rendering after the source guard and covers filtering and invalidation.

Continuity — Open local Git for offline work. Refresh GitHub before publishing and inspect all outgoing changes. Review publication requires Git Credential Manager on this device. Merge via a regular merge commit to preserve ancestry and refresh again. Private projects, arbitrary shell commands, dependency installation and automatic conflict resolution are outside this workflow.
