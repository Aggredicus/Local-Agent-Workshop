# Desktop UX and security

Objective - harden the desktop, phone and Studio while preserving local work, the offline path and the separation between verdicts, local commits and release permission. Desktop integration landed in #204. Freefall remains an independent design.

Worker - server.mjs parses each write once, checks the envelope and returns safe errors. download-models.mjs refuses redirects. test-worker.mjs covers malformed, oversized and cross-origin requests and checks that pause state stays unchanged.

Checks - reviewed the worker and model request paths and checked syntax. Run Windows Chrome and pinned Docker checks on the complete branch. Next verify phone isolation, draft recovery, handoff validation and Studio recovery. Accept only if rejected requests preserve state, a changed code clears prior access and invalid imports leave active work intact.

Limits - live model, physical phone, existing user data migration and interrupted power tests remain separate. The local Windows checkout and offline snapshot require refresh when connected. Keep the preview designation.

Phone - phone.js binds cancellation to the last confirmed code and ignores outdated responses and timers. test-phone.mjs covers edits, silent autofill and page exit. Reviewed handlers and syntax. Next check imports and storage in Chrome.

Composer - app.js validates restored pins and draft fields, keeps unsaved changes per tab on write failures and isolates successful replies from storage errors. test-ui.mjs exercises switching agent drafts with malformed state and blocked writes. Checked syntax. Next verify project imports preserve the selected scope on failure.
