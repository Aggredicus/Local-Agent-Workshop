# Bounded agent sessions

Local only on feat/bounded-agents from 6bf198b (descends from law-next). Keep active worktrees, installed data, ports 17461/17462 and Ollama settings untouched. No publication.

Worker milestone in server.mjs and test-agents.mjs. Main owns existing history and repository jobs. Scout and Builder have separate reply chains. Parallel admission defaults off each restart. Global repository exclusion covers active work and review requests. Existing receipt reconciliation runs first.

Windows Node 22.23.1 on disposable loopback fixtures, node test-agents.mjs passed. Peak two open chat streams held 267 ms, third queued. Cancellation, model failure, isolation, restart, 8 GiB fallback and held same-repo projects/review passed. Git and project execution stubbed. No inference, Docker, browser, dependency install or CI. No throughput measurement.

Unfinished UI. Next add session, draft and model controls, visible statuses and serialization reasons. Accept when per-agent submission and replies preserve ownership and progress follows selected job.
