# LAW desktop release review

Reviewed the Windows desktop application at `31e6855` against `main` at `b39085d`. The common ancestor `ae88040` and that main revision share tree `30ba974ba22ae3bf326b3ce6c8c1afe4e27f6b9f`. The ancestry difference includes the archived project. There is no reason to bring those branches back into the desktop tree. Preserve history with a reviewed merge. Do not reset either branch.

## What the evidence establishes

- [Windows and container run 13](https://github.com/Aggredicus/Local-Agent-Workshop/actions/runs/52261446980) passed on the initial controller commit. The publish job was skipped. [Run 12](https://github.com/Aggredicus/Local-Agent-Workshop/actions/runs/52259581513) published the preceding main preview. The initial controller requires matching trees, so a different main tree stops it before publication.
- The failed queue task used the earlier parent and ordinary project mode. The baseline passed. One generation was incomplete, one edit lacked a unique match and the final candidate failed mandatory scope coverage. The selected set omitted the requested stylesheet and included unrelated documents. The export lacked the underlying checks. This was a project failure with no delivery approval. It gives no evidence of a failed GitHub merge or installer.
- [Legacy recovery review](Legacy-review.md) recommended a clean launch check, bounded replay, evidence-based lessons and operator review. Keep the single worker, local SQLite, separate Git histories and read-only projections. Do not promote a model or a lesson from a single replay. Broader orchestration and mobile control remain separate work.

## Findings and changes

| Priority | Component | Observed behavior and disposition |
|---|---|---|
| Release blocker | Deployment | Per-file copies could leave a mixed application. Verify sizes and hashes again before replacement. Use a temporary sibling and rename for each file. Restore replaced files on startup failure, preserve conflicting edits and retain backups. A power cut across several renames still needs manual recovery. |
| High | Approval | A command-line argument could substitute for confirmation. Require interactive confirmation, compare the full planned row on write and bind execution to the selected task, base, paths, model, timing, attempts and rule. Old approvals without this binding fail closed. It detects stale inputs. It does not authenticate a hostile local process that can rewrite SQLite. |
| High | Publication | Previously, manual review publication relied on browser confirmation. Require Windows confirmation for the exact local commit, target and branch, then recheck both heads. Keep credential helper access in the GitHub path. Use a small child environment and exclude release internals from job responses. |
| High | CI and retries | Check the workflow, event, head, branch, PR identity and base. Reject incomplete job inventories, unexpected merges, review objections, moved branches, repeated patches and failed unattended baselines. Recheck review status before pushing repairs. Require a clean GitHub merge state. Simulate lost responses to both merge and promotion in tests. GitHub can move between the last read and merge. Compare the resulting tree before promotion. |
| High | Local execution | Reject invalid scope before submitting unless the operator acknowledges the exact warning. Reject known acceptance misses before another Docker invocation. Detect setup problems on demand. Inspect the Docker context and pass the verified local endpoint to test and cleanup commands. A Docker socket and the local account remain trust boundaries. Distinguish engine access errors from test failures. Parse the last model stream record even without a newline. Record stage, elapsed time, validation result and token counts when reported. |
| Medium | Responsiveness | Reduce repeated lowercasing in source ranking. Prefer relevant neighborhoods and keep exact-match writes. Cache model inventory briefly for display. Use database revisions to omit unchanged history, cap initial history rendering and preserve keyboard focus. Model availability is rechecked for execution. |
| Medium | Distribution | The old ZIP was built without a startup test. Extract and compare the shipped files, launch the packaged worker with temporary data and test its offline routes and reopen with a saved task and preference before emitting a checksum. |

## Validation and limits

Run `npm ci`, `npm run check`, `npm run test:docker` with the pinned image, then `./package-windows.ps1` from a clean checkout. See the PR checks for the exact tested commit. The container suite tests an actual filtered Git revision with network access disabled. Browser tests use simulated Ollama. GitHub promotion fixtures use a mock API. Failed startup and changed staged files use temporary directories. None of these fixtures authorize a release.

The queue test covers 1366, 390 and 320 pixel viewports, keyboard navigation, scheduled and ready work, a planned predecessor, long titles, an offline snapshot, explicit scope selection and rejection of a mismatched submission. The wider suite tests history, drafts, cancellation, model selection, accessibility, scene editing and exports. Single-file patches still require independent project tests. Offline tests cover only indexed sources. A successful exit alone cannot establish that the requested behavior is correct.

## Before a paid stable build

1. Verify a clean Windows account, real Ollama, Docker Desktop and Git Credential Manager. Exercise refused and expired authorization, local-only work, offline reopen, controlled network loss and restart after a public write. Check for exactly one PR and no duplicate commit.
2. Run a separately authorized end-to-end maintainer delivery on a disposable installation. Confirm the published asset, staged digest, installed version, rollback, manual recovery after interruption, and retention of history, drafts and scenes. Do not run the updater against a working source checkout.
3. Keep the default distribution a candidate until a verified release identity, signing procedure, support contact and commercial terms are established. SHA-256 detects corruption and does not identify the publisher. No customer data, model weights, repository credentials or machine logs belong in the archive.

## Recovery

Stop the worker before making a private copy of the entire ForgeDesk folder. Export important scene JSON and drafts from the original Chrome profile. A new release belongs in a separate directory. On interrupted update, preserve the staged directory and its prior files, verify GitHub state and extract a known good complete build into a fresh directory. Review local changes before reconciling any files. No desktop rollback undoes remote history. Resume only after checking the board, Git heads and open PRs.
