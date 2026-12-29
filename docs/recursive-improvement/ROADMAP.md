# Universal agent capability architecture and offline RSI

Status: proposed engineering specification, not implemented capability claims. Start from the actual local revision; this documentation branch was based on law-next 31e6855.

## Mission
Enable LAW to operate as a local-first software engineering agent, with discoverable desktop and development capabilities, persistent context, bounded autonomy, independent verification and recursive improvement. Models are interchangeable; the runtime supplies tools and evidence.

## Architecture and priorities
| Phase | Deliverable | Acceptance gate |
|---|---|---|
| P01 | Runtime identity, repository and host context | Exact revision, scope, available tools and unknowns supplied to model |
| P02 | Capability registry and authorization gateway | Typed schemas, availability, risk, scope, audit, deny by default |
| P03 | File, terminal, Git and testing adapters | Scoped edits, bounded commands, local commits and verified recovery |
| P04 | Persistent engineering memory and evidence | Retrieve relevant task history; distinguish output from verified completion |
| P05 | Docker and native host services | Cached pinned image, no network/pulls, isolated resources; Windows first, Linux adapter later |
| P06 | [Freefall](FREEFALL.md): independent desktop perception and interaction | Target-bound observation, authorized input, verified outcome and emergency stop in a disposable test app |
| P07 | Browser, IDE, debugger and package tools | Prefer structured APIs; explicit approval for network/install |
| P08 | Model routing and specialist coordination | Matched-task comparisons, resource locks, independent review |
| P09 | Extensible MCP/API/tool adapters | Missing capability can be proposed, tested and reviewed; never self-grant permissions |
| P10 | Benchmark runner, BI and recursive improvement | Baseline versus candidate, held-out cases, local evidence, rollback |
| P11 | Remote/Discord and production hardening | Authenticated scoped access, no public worker exposure |

Freefall's [independent design specification](FREEFALL.md) defines requirements, architecture, acceptance fixtures, original-development rules and dependency provenance. Do not derive implementation or UI from another product.

Security and recovery are cross-cutting prerequisites, not deferred phases. Native desktop service must run in the authorized user session, not a privileged Docker container. Require target-window verification, stale observation rejection, bounded action counts, emergency stop, credential redaction and audit. No unattended access to sensitive applications or security settings. Keep policy, approval and release gates outside the agent's unilateral control.

## Initial evidence: RSI-0001
Six handoff exports dated 2026-12-29, summarized here without publishing raw private runtime data. All report Done, null repository bindings, empty checks/artifacts and publishApproved false. This does not establish what the model actually received. Scores are preliminary subjective assessments, not measured benchmarks.

| Task | Model | Mode | Score | Finding |
|---|---|---|---|---|
| 4 | qwen2.5-coder:7b | Plan | 65 | Docker matrix useful; missing explicit offline enforcement, unsafe interruption proposal |
| 5 | qwen2.5-coder:7b | Plan | 45 | Invented dependencies/resources; unsafe common rollback |
| 6 | qwen3-coder-next:q4_K_M | Review | 43 | Generic Docker/GUI advice, no project grounding |
| 7 | qwen3-coder-next:q4_K_M | Patch | 23 | Confused agent infrastructure with weights; no patch |
| 8 | qwen3-coder-next:q4_K_M | Plan | 52 | Useful abstract RSI plan, arbitrary thresholds, no LAW grounding |
| 9 | deepseek-r1:32b | Review | 15 | Confused language-model routing with statistical mixture training |

Mean 40.5/100; zero verified implementations in these exports. Different tasks prevent model ranking. Keep originals locally until explicitly approved for publication. Re-run identical prompts with matched settings and capture commit, context, tools, timing, tokens, resource usage, patch and checks. Separate proposed, attempted, executed and verified states.

## Tonight: offline execution runbook
1. While connected, obtain this reviewed checkpoint and refresh LAW's local Git database for the selected branch. Preserve existing local commits; do not overwrite divergent history. Cache dependencies, installed models and the pinned Docker image documented in README. Confirm Docker and Ollama are running, disk space and wakefulness. No downloads after going offline.
2. Use Repository > Open local Git, not a fresh Ask/Patch chat. Confirm actual revision, select explicit existing paths and test profile. Read LAW-HANDOFF.md and the roadmap; paste a focused objective within the UI limit. Save tasks to backlog with predecessor dependencies. Normal Start is local-only; do NOT use Authorize overnight (online publication mode).
3. Queue first the existing scoped UI checkpoint in LAW-HANDOFF.md if still applicable; otherwise mark it superseded with evidence. Then inspect runtime context/handoff implementation, propose a narrowly scoped regression for missing repository binding and truthful completion, and queue a small implementation only after identifying actual paths and supported test profile. Follow with capability registry design and scoped implementation if the current runner supports it. Do not invent paths or claim new-file support. If blocked, export a plan and stop that dependency chain.
4. Keep one inference workload at a time; no large model tests alongside inference. Protect existing workers and histories; do not restart or modify live instances. Use isolated disposable test resources, no network, no pulls, no installs, no publication, no host desktop actions tonight. Use bounded attempts and deadlines. Each passing Git-mode job waits for local review and a fresh check before commit. Keep the report, patch, checks and failure evidence. Failed predecessor or unexpected head blocks successors.
5. On interruption preserve local database and Git history; resume only after checking actual head, task state and per-job refs. Never reset unrelated worktrees. In the morning review all patches, export handoffs, compare remote history when connected, run full Windows/Chrome and Docker checks and request review before publishing.

## Recursive loop
Capture evidence -> diagnose model/context/tool/runtime failures -> propose bounded change -> isolated patch -> independent regression/security/performance review -> authorized integration -> versioned baseline. Rollback is a successful safety control when it prevents regression. Optimize verified task completion, intervention, tokens/time per verified task, recovery and zero unauthorized actions. Do not tune approval boundaries from success rates.

## Limitations
This document does not install adapters, schedule jobs, change permissions, or establish that the local runner supports every proposed phase. The existing offline workflow is bounded repository editing, not general desktop autonomy. Local operator must configure the queue and verify prerequisites. No raw handoff exports are included.
