# LAW branch recovery review

## Decision

Keep the desktop implementation. Bring forward the old quality loop in small verified steps. The most useful combination is recursive QA for cases, NCM for measurement and the inbox for human review.

## Evidence

Static comparison of all 15 legacy heads, excluding the two current desktop branches. Each link opens a representative file at the reviewed commit. Commits counts history outside archive/pre-law-next. Delta counts changed paths from the common ancestor with that archive. Same counts exact path and blob matches against the archive. Absent counts branch paths missing there. A divergent commit can have zero net changes. These metrics do not measure behavior. Historical test suites were not rerun.

| Branch and source | Commits | Delta | Same / total | Absent | Decision | Reuse |
|---|---:|---:|---:|---:|---|---|
| [agent/0001-normalize-repo-structure](https://github.com/Aggredicus/Local-Agent-Workshop/blob/b3c749be60172d9686893caff63f33b15b8949b3/README.md) | 1 | 0 | 16 / 33 | 2 | Retire | Normalized CLI skeleton. No net tree changes from its merge base. |
| [agent/0003-pre-ci-repo-status-cleanup](https://github.com/Aggredicus/Local-Agent-Workshop/blob/6a9ef8aa73efd42a68693aa7064f499a5ca19a70/scripts/verify.sh) | 4 | 4 | 27 / 43 | 1 | Reuse | Replace placeholder status checks with a real launch smoke test. Exercise the extracted ZIP in CI next. |
| [agent/0042-quality-handoff-clarification](https://github.com/Aggredicus/Local-Agent-Workshop/blob/805f89acee313d9add957ff905a4f3af185da161/docs/protocols/QUALITY_ANALYSIS_PROTOCOL.md) | 2 | 2 | 39 / 63 | 0 | Adopt | Use baseline evidence for same-run fixes. Route final QA findings into the next run to cap recursion. |
| [agent/0048-inbox-foundation](https://github.com/Aggredicus/Local-Agent-Workshop/blob/1f4ec059e5398f6882309c5d361b7e01b557c0aa/inbox/quality-observations/README.md) | 1 | 1 | 40 / 67 | 1 | Adapt | Capture evidence and confidence. Require review before observations become reusable lessons. |
| [agent/0137-dashboard-schemas](https://github.com/Aggredicus/Local-Agent-Workshop/blob/7b3de4e46ebaf27a516e79edc31f812b4e00d5e0/schemas/dashboard_projection.schema.json) | 3 | 3 | 62 / 97 | 0 | Adapt | Project status from stored events. Keep the dashboard read-only with respect to approval decisions. |
| [agent/caw-law-runtime-split-v01](https://github.com/Aggredicus/Local-Agent-Workshop/blob/d0c52d5bca570beb81f9039a878a475487012114/docs/CAW_LAW_INTEGRATION.md) | 21 | 16 | 119 / 175 | 12 | Adapt | Pass objectives, evidence and file scope as offline packets. Never import execution permission. |
| [agent/debian-server-deployment](https://github.com/Aggredicus/Local-Agent-Workshop/blob/84351a308a9b019e8f3ee29bd9f3115ff28695a3/infrastructure/debian/README.md) | 4 | 20 | 122 / 183 | 20 | Defer | Two-host Debian deployment requires private networking and separate user authentication. |
| [agent/dependency-auditor-skill](https://github.com/Aggredicus/Local-Agent-Workshop/blob/672f7b1b9a9479b709900649456de60ff0c67a02/scripts/skills/dependency_auditor.py) | 29 | 24 | 90 / 127 | 0 | Next | Inventory local manifests without installation. Retain attribution and identify missing advisory data. |
| [agent/ncm-evidence-benchmark-v01](https://github.com/Aggredicus/Local-Agent-Workshop/blob/ee9da7263854867985235ccf447545261dc8dede/docs/research/NCM_LAB.md) | 24 | 14 | 302 / 316 | 13 | Next | Replay corrupt traces to detect entity and numeric drift. Report missing measurements separately from zero. |
| [agent/powerful-tier-skills-scaffold](https://github.com/Aggredicus/Local-Agent-Workshop/blob/40b8620de80eac7143449889b2be2bdc2b18770c/docs/skills/SKILL_PORTING_STANDARD.md) | 19 | 14 | 82 / 117 | 0 | Keep policy | Record provenance, license and privilege requests. Review each skill before activating it. |
| [agent/recursive-user-qa](https://github.com/Aggredicus/Local-Agent-Workshop/blob/95b6aacd3287100c4e095112b2e0ec6eb65e50be/skills/recursive-user-qa/SKILL.md) | 10 | 7 | 121 / 169 | 6 | Next | Start with three synthetic cases and cap expansion at twelve. Replay with an independent deterministic check. |
| [agent/rust-swarm-original-v0](https://github.com/Aggredicus/Local-Agent-Workshop/blob/138700f11185a8aff3cabc77f1fd1f105bd2506f/docs/architecture/RUST_SWARM_V0.md) | 3 | 13 | 122 / 176 | 13 | Defer | Keep typed, allowlisted jobs. Peer scheduling adds trust boundaries without helping a single offline workstation. |
| [archive/pre-law-next](https://github.com/Aggredicus/Local-Agent-Workshop/blob/d534bc2599f484a1b1b77718766d484b32c6c34c/me.md) | 0 | 0 | 303 / 303 | 0 | Adopt | Bound work, save checkpoints and preserve reviewable evidence. A lesson should never trigger an unbounded chain of new tasks. |
| [develop](https://github.com/Aggredicus/Local-Agent-Workshop/blob/429753320520bb96907a3b6a887f333c9648c5ec/skills/publish/SKILL.md) | 0 | 0 | 40 / 66 | 0 | Adapt | Turn evidence gates into automated release checks. No divergent commits to recover. |
| [experimental](https://github.com/Aggredicus/Local-Agent-Workshop/blob/0a730eb713dd6c4b5802c3d7214d7c862132b22b/README.md) | 0 | 0 | 27 / 43 | 1 | Retire | Historical layout. No divergent commits. |

## What is in this preview

1. Check a clean baseline. Keep failed candidate output for the next attempt. Persist the selected source, attempt progress, elapsed deadline and report.
2. Suggest lessons from failed checks and rejected edits. Users can edit, approve or disable notes. Future runs explicitly opt into up to three notes for the same repository and test profile. Already queued jobs keep their snapshot.
3. Keep the patch and report separate from publishing. The old skill feedback mechanism suggested opening issues for problems. A local review queue avoids publishing logs and recursively creating issues.

## Next experiments in order

1. Build a fixed replay set with an ambiguous edit, two-file dependency and failed baseline. Use [scoring code](https://github.com/Aggredicus/Local-Agent-Workshop/blob/95b6aacd3287100c4e095112b2e0ec6eb65e50be/scripts/plan_and_score.py) as a reference. Check that no out-of-scope change passes. Synthetic results cannot establish human satisfaction.
2. Compare each model with and without an approved lesson on identical revisions. Record test success, failures recovered, elapsed time, peak memory and reviewer acceptance. Expand ambiguous cases up to twelve. Keep an unseen holdout. Use [NCM fixtures](https://github.com/Aggredicus/Local-Agent-Workshop/blob/ee9da7263854867985235ccf447545261dc8dede/tests/test_ncm_lab.py) to test the scorer.
3. Expire lessons after relevant files change. Show counterexamples, sample counts and rollback history before proposing any routing change. Reject improvements that drop safety or correctness checks. Never let a candidate rewrite its own verifier.
4. Produce a morning report with target SHA, scope, actual commands, unrun checks and evidence links. The [archived report](https://github.com/Aggredicus/Local-Agent-Workshop/blob/d534bc2599f484a1b1b77718766d484b32c6c34c/reports/overnight-quality/MORNING-REPORT.md) measured text compression. That metric alone cannot establish better coding quality.

This is feedback stored in the app. Model weights and agent permissions stay unchanged.
