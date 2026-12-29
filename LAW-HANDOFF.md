# Bounded agent sessions

Local only on feat/bounded-agents from 6bf198b (descends from law-next). Keep active worktrees, installed data, ports 17461/17462 and Ollama settings untouched. No publication.

Worker milestone in server.mjs and test-agents.mjs. Main owns existing history and repository jobs. Scout and Builder have separate reply chains. Parallel admission defaults off each restart. Global repository exclusion covers active work and review requests. Existing receipt reconciliation runs first.

Windows Node 22.23.1 on disposable loopback fixtures, node test-agents.mjs passed. Peak two open chat streams held 267 ms, third queued. Cancellation, model failure, isolation, restart, 8 GiB fallback and held same-repo projects/review passed. Git and project execution stubbed. No inference, Docker, browser, dependency install or CI. No throughput measurement.

UI milestone in app.js, index.html and workshop.css. Named buttons show running IDs and queued counts. Browser-local drafts and model picks are independent. Shared history remains searchable. New tasks start fresh. Reply follows the selected task's agent. node --check app.js and node test-agent-ui.mjs passed using a minimal DOM fixture. No visual check.

Next verify Auto routing under the memory guard and legacy history. Accept when safe Auto requests can overlap and old threads remain available under Main.
