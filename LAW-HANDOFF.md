# Workshop interface

Objective — restore focused chat alongside Studio, Freefall and bounded agents. Preserve the advanced project workspace, history and per-step review. The previous checkpoint and its limits remain in Git history.

Design — docs/workspaces.md maps the editable Figma frames and implementation. CSS matches design-tokens.json in node test-tokens.mjs. Motion uses orbit.svg and bloom.svg. Starter handoff is manual. Next implement both the read-only Pages examples and installed worker paths, verify in Chrome and package on Windows. In progress until checks pass.
Implementation — modes.html, modes.js, modes.css and server.mjs connect the shell, local queue and native companion. Pages uses an isolated sample flow and the actual Studio. npm run build, JS syntax, token snapshot and test-agent-ui passed. Next run full Chrome, package and Docker checks before publication.

Verification — Chrome on Windows, npm run check, npm run test:docker, and packaging passed for the initial integration. The separate launcher uses port 17464 and LAW-Workspaces storage to preserve existing installations. Added regression tests for refused browser control payloads. Next verify the final candidate and hosted release, then run live chat on an isolated desktop. Real third-party desktop actions remain untested.

Freefall — the bar reports readiness only after showing its native window. Automatic local title matching replaces Target. Checked Windows startup, parsing and routing fixtures. Real host actions remain unverified. Build the standalone ZIP from source during Pages staging and check its reviewed digest. Next verify live chat and the complete release.

Chat — remember model selection across reloads, link from Pages to local chat without passing user text, show history and timestamps, and restore turn branching and scroll controls. A clean Chrome profile listed all 13 models. Llama to Gemma conversation recall, draft recovery and model retention passed with real Ollama. Pending full release checks.
Swarm — time-stamped messages remain available while earlier replies run. Each dispatch is one SQLite transaction. Agent threads are isolated. Check real follow-ups and hosted packaging before release.
Tools — reuse the Workshop switcher, bloom, tokens and navigation in Tasks, Repository, Models and Studio. Earlier chat links open the shared composer. Next check mobile widths, accessibility, the installed package and active workers.
