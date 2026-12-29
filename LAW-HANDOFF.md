# Resume LAW local evidence

Branch `feat/local-evidence` at base 6bf198b in a separate worktree attached to an independent local bare repository. No remote. Inspect `git status -sb`, `git log -4 --oneline`, `git diff 6bf198b...HEAD --stat`. Both source commits are available locally. Leave other worktrees, installed LAW and preview untouched.

Objective — peer-reviewable matched measurements of worker behavior. Read evidence/PROTOCOL.md first. A (31e6855) is a reconstructed baseline. B (6bf198b) is frozen. Four counterbalanced blocks, scripted model and check predicate, real worker queue, restart and temporary Git. No user data, external requests, inference, Docker or publication. This is not human UX or a causal test.

Unfinished — evidence/run.mjs extracts the inspected source objects and uses evidence/fixture.mjs for in-memory responses and check substitution. Verified both commit IDs, Git connectivity, exact adapter sites and Node syntax. Next run all planned slots with `node evidence/run.mjs evidence/results.json` and audit observations. A comparison must not impute missing data or treat unoffered approvals as failures.
