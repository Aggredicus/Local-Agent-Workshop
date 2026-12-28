# Local Agent Workshop · Development continuity checklist

**Goal** — Finish a GitHub issue from local files and Ollama after Codex becomes unavailable. Preserve the user’s changes, demonstrate correctness and leave a patch for review. GitHub credentials, the inference engine and the task record must work independently of this conversation.

**Current boundary** — Trusted local Git folders and trusted public GitHub repositories. Other owners require explicit approval on this PC. LAW uses filtered source for generation. Managed Git mode checkpoints passing edits locally. Publishing requires an explicit decision and a configured Git identity with access. No private checkout or access to Codex history. Open items below include partially implemented features.

## Candidate verification

Track scope, evidence, isolation, selection, recovery and release checks in [ENGINEERING-PLAN.md](ENGINEERING-PLAN.md). A box below represents the full described test. Partial implementations stay open until their on-device checks are recorded.

- [x] Separate checked proposals and reviewed outcomes. Cover manual corrections, changed evidence and outdated notes.
- [x] Import committed history from a dirty Git folder and leave the original index, files and unpublished work alone in a disposable fixture.
- [x] Persist a pause and reload worker history twice with no live service.
- [x] Verify copied private data and preserve edits during interrupted update recovery with disposable files.
- [ ] Run the paired evaluation on independent, operator-approved cases with a real model. Keep the current rules unless the results meet the stated thresholds.
- [ ] Exercise optional HTTPS monitoring on Android with a trusted certificate and verify that revocation takes effect.

## Overnight delivery

- [x] Opt-in delivery for scoped LAW UI tasks with generated source and Chrome assertions.
- [x] Publish a topic, open a PR, monitor the matching Actions run and retry failed PR checks within the task budget.
- [x] Gate integration on Windows and Linux success, check the merge tree and verify the published artifact.
- [x] Stage the desktop changes and restore the previous files if startup fails.
- [x] Exercise queue timing, keyboard access, predecessor state, scope selection and narrow screens independently of generated text checks.
- [x] Extract and start the built Windows ZIP with disposable history before publishing the checksum.
- [ ] Verify a full approved delivery on a disposable Windows installation, including interruption recovery and a real release download. Automated delivery remains LAW-only.
- [ ] Confirm release signing, clean-PC onboarding, backup restoration and supported sales terms before a stable customer release.

## Local Git milestone

- [x] Preserve history offline in a separate Git database. Check the expected head and commit verified paths atomically.
- [x] Plan a backlog, queue dependent tasks and track the review queue locally.
- [x] Compare local and remote history, fast-forward safe updates and preserve divergence.
- [x] Verify authenticated review publication with a real offline change. The local commit and remote review branch matched.
- [ ] Reconcile squash merges and synchronize GitHub Issues and local project status.

## Desktop continuity milestone

- [x] Save eligible branch source and open it offline with the committed task from LAW-HANDOFF.md.
- [x] Select up to six existing editable files. Validate unique replacements and inspect a Git patch.
- [x] Run a baseline and bounded repairs in offline Linux containers. Save progress and evidence locally.
- [x] Approve or disable repository-specific lessons and choose preferred models by role.
- [x] Check Windows and Linux on GitHub and gate main preview publication on both jobs.
- [ ] Replay historical fixtures and score candidate improvements on held-out tasks. See [legacy review](Legacy-review.md).
- [ ] Verify update signatures, rollback, native installation and unattended restart before a stable release.

## 1. What already works

- [x] Chrome-only Desktop launcher, loopback HTTP service, local SQLite history.
- [x] Single-worker queue, future start time, streamed output, cancellation and retry of interrupted running jobs at worker startup.
- [x] Installed-model discovery, curated model downloads, local model selection, optional npm latest metadata.
- [x] Auto routing by task, RAM estimate and recent failures. Optional second-model review for completed text jobs.
- [x] Ask, Review, Plan and Patch modes for pasted text. Prompts are independent.
- [x] Downloadable JSON task handoff with empty repository, scope, acceptance and evidence fields for completion by the operator.
- [x] Primitive-based 3D editor with local generation, scene revisions, undo and GLB export tested in Blender.

- [x] Import LAW v1 handoffs or paste a Codex summary. Preview a public file, pin the branch SHA, reject revision races and save a task snapshot.
- [x] Turn a unique local-model edit into a downloadable Git diff, check application and JavaScript syntax in isolation. Full repository tests are separate.

## 2. First milestone — a reviewed patch without Codex

### Repository intake

- [ ] Pick an approved local folder or GitHub owner/repository. Confirm canonical remote, visibility, default branch, target revision and allowed directories. Use a separate project profile per repository.
- [ ] Use a local credential manager or scoped GitHub App with read access first. Check expiry and API limits. Keep tokens out of the browser, prompts, child processes and logs. Support offline Git and patch export.
- [ ] Read issue, acceptance criteria, linked PRs, current CI failures and branch rules. Treat third-party issue text and files as untrusted input.
- [ ] Inventory untracked, staged and unstaged changes. Record the base SHA and preserve the original checkout. Check submodules, LFS, symlinks, junctions, generated files, line endings and long Windows paths.
- [ ] Detect repository instructions, nested overrides, tool versions, lockfiles, build commands, migrations and test fixtures. Show missing prerequisites in a preflight report.

### Context and handoff

- [ ] Import the exported task packet. Validate fields, show unknowns and reject a stale base until reconciled. Add file references, decisions, unfinished changes and the smallest reproducible failure.
- [ ] Read the project’s AGENTS.md and relevant local procedures. Index tracked sources, symbols, dependencies, tests and recent diffs. Exclude credentials, private data, dependency folders and binaries.
- [ ] Retrieve relevant snippets with paths, line ranges and commit hashes. Limit context, reserve output space, summarize completed steps and refresh changed files. Make historical notes advisory.
- [ ] Separate user instructions from retrieved text and web pages. Keep web lookup opt-in with domain limits, source links, access dates, cache and offline mode. Never include private snippets in search terms by default.
- [ ] Support a local reasoning pass, implementation pass and independent review pass on one model. Route to larger models only when a smaller one fails a concrete check.

### Safe implementation loop

- [ ] Create one temporary worktree and branch per task. Lock conflicting jobs. Store the base commit and patch outside the original checkout. Never reset an existing working tree.
- [ ] Provide scoped file listing, text search, symbol lookup, read, patch preview and patch application. Restrict resolved paths, enforce file-size and diff limits, check file hashes before writes and reject out-of-scope edits.
- [ ] Run approved build/test templates inside a disposable environment with explicit mounts, network policy, CPU/RAM/time limits, no host credentials or Docker socket. Treat install scripts and changed tests as executable code. Worktrees alone provide no sandbox.
- [ ] Validate model tool requests against schemas. Use argument arrays, explicit working directories and bounded logs. Require human decisions for elevated privileges, new dependencies, external writes, destructive migrations or generation of executable workflows.
- [ ] Reproduce first, implement a narrow fix, inspect the diff, run targeted tests, then the repository’s normal verification suite. Cap retries, tool calls, elapsed time and repeated failures. Stop for ambiguity or failed preconditions.
- [ ] Save checkpoints after each stage. Resume from the last verified artifact after a crash. Distinguish a safe retry from a side effect that may already have occurred.

### Verification and delivery

- [ ] Show changed files, highlighted diffs, test command, exit status, baseline failures, logs, screenshots and skipped checks. Check for secrets, accidental lockfile changes, licensing issues and modifications to unrelated files.
- [ ] Generate a patch and review summary with risks, rollback, known gaps and next steps. Confirm patch applies to a clean checkout. Let the user reject it without losing their own work.
- [ ] Require approval to commit, push, open a PR, comment, merge, publish or deploy. Bind approval to an exact diff and destination. Invalidate it if either changes. Keep GitHub writes separate from local execution.
- [ ] After an approved push, monitor checks and reviews. Detect stale branches and conflicts, prevent duplicate PRs and retain evidence. Respect branch protection and use an explicit rollback plan.

**Release test** — Disable Codex access. In a disposable checkout of the hex editor, reproduce one failing browser test, fix it, produce a passing Chrome test and a patch. Restart halfway through. Verify the user’s original checkout is unchanged, the patch reapplies and no external write occurred.

## 3. Repository-specific test profiles

| Repository | First repeatable checks |
|---|---|
| [permaculture-hex-map-editor](https://github.com/Aggredicus/permaculture-hex-map-editor) | Open standalone HTML offline, edit a cell, exercise save and restore where supported, compare desktop and touch layouts. |
| [SpaceLabyrinth](https://github.com/Aggredicus/SpaceLabyrinth) | Start a new run, verify keyboard controls, deterministic fixtures and save compatibility. |
| [Svara-Lab](https://github.com/Aggredicus/Svara-Lab) | Test each entry point, gesture-driven audio start, stop, mobile layouts and offline asset loading. |
| [Permaculture-Agent-Dev-3](https://github.com/Aggredicus/Permaculture-Agent-Dev-3) | Validate skill metadata and links, test selection against sample prompts, review changes to tool permissions. |
| 3D work | Verify WebGL startup, bounds, part count, materials, units, GLB round trip and headless Blender import on a temporary copy. |

These are proposed tests from representative README reviews. Confirm exact commands from each checkout. For other repositories, add language profiles for lint, formatting, type checks, unit/integration tests, packaging, accessibility and platform-specific CI.

## 4. Reuse decisions

| Existing asset | How to use it |
|---|---|
| [LAW instructions](https://github.com/Aggredicus/Local-Agent-Workshop/blob/main/me.md) and [CLI](https://github.com/Aggredicus/Local-Agent-Workshop) | Keep a short project map. Evaluate a pinned local copy of workshop doctor, skills validate and skills select --json as read-only adapters before rewriting the logic. Validate Python and dependencies in isolation. |
| [LAW status](https://github.com/Aggredicus/Local-Agent-Workshop/blob/main/plan/STATUS.md) | Reuse recoverable updates and HyperKanban task validation where projects already use them. Keep SQLite responsible for run state and Git responsible for source history. |
| [Codex Agent Workshop](https://github.com/Aggredicus/Codex-Agent-Workshop) | Adapt its single-model role sequence, team configuration and bounded work packets. Use local Ollama for execution. Keep any Codex-only adapter optional. |
| [Migration analysis](https://github.com/Aggredicus/Codex-Agent-Workshop/blob/main/docs/LOCAL_AGENT_WORKSHOP_ANALYSIS.md) | Keep deterministic checks and review gates. Defer another supervisor, virtualization infrastructure and broad orchestration until a real task requires them. |

The local handoff now carries recorded checks and a local commit when available. Older exports may lack evidence. Imported packets never grant publication permission.

## 5. Overnight operation and Android

- [ ] Add service startup, Ollama readiness checks, wake/sleep handling, health probes, heartbeat, deadlines, interruption recovery and notification when the workstation goes offline.
- [ ] Add private Android HTTPS access, owner authentication, per-device revocation, CSRF protection, origin checks, session expiry and approval history. Keep Ollama and the raw worker private.
- [ ] Add phone task submission, live logs, approval cards, cancellation of entire process trees and a global pause. Confirm receipt only after durable storage. Test on cellular data.
- [ ] Provide database migrations, encrypted backups, restore tests, retention controls, per-project separation and deletion. Redact secrets before logging or notification.
- [ ] Add model integrity and capability checks, pinned versions, disk budgets, memory pressure limits and a reproducible evaluation suite. Compare cold load, time to first token, tokens/s, RAM, valid tool calls, passing tests and manual fixes per patch.
- [ ] Run adverse tests for network loss, restart, conflicting jobs, malicious repository instructions, disk exhaustion, hung tests, expired credentials and a changed base branch.

**Overnight acceptance** — With the screen locked, submit a task from Android, interrupt the network and restart the worker. The task must either finish once with verifiable output or pause with a clear reason. No unapproved publication or deployment may occur.
