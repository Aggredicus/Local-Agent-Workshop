# Continue LAW development

The release branch now binds overnight approvals to task inputs, checks PR identity before integration, limits child environments, confirms manual publication in Windows and verifies staged files again at replacement. Public project enrollment requires explicit consent outside Aggredicus. Review operator.mjs, delivery.mjs, update.mjs, arm.mjs and server.mjs. Existing tasks and offline data remain separate from package files.

Next task — Verify the extracted Windows bundle, simulated delivery and recovery, and the pinned Docker runner in CI. Run npm run check. Inspect any scope or approval failure before retrying. Live publication and unattended installation remain unverified.
