# Workshop interface

Objective — restore focused chat alongside Studio, Freefall and bounded agents. Preserve the advanced project workspace, history and per-step review. The previous checkpoint and its limits remain in Git history.

Design — docs/workspaces.md maps the editable Figma frames and implementation. CSS matches design-tokens.json in node test-tokens.mjs. Motion uses orbit.svg and bloom.svg. Starter handoff is manual. Next implement both the read-only Pages examples and installed worker paths, verify in Chrome and package on Windows. In progress until checks pass.
Implementation — modes.html, modes.js, modes.css and server.mjs connect the shell, local queue and native companion. Pages uses an isolated sample flow and the actual Studio. npm run build, JS syntax, token snapshot and test-agent-ui passed. Next run full Chrome, package and Docker checks before publication.
