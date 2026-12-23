# Local Agent Workshop

**Local Agent Workshop** is a local-first, human-governed workspace for agent-assisted software development: reusable Agent Skills, reviewable branches, deterministic project state, evidence-backed verification, and explicit human approval at risk boundaries.

**USB installer test candidate:** [Windows/Debian tools ZIP](https://github.com/Aggredicus/Local-Agent-Workshop/releases/download/usb-recovery-762be5e67445/LAW-USB-Tools.zip) · [custom offline Debian + LAW ISO (~1 GB)](https://github.com/Aggredicus/Local-Agent-Workshop/releases/download/law-iso-d2ab3794cf9f/LAW-Debian-13.7.0-amd64.iso). Extract the ZIP, open `LAW`, and double-click `START-USB.cmd`. Actions return to the menu; option **2** downloads the ISO and option **3** copies it with the LAW tools onto an already prepared Ventoy USB. [Preparation guide](setup/usb/README.md) · [ISO build/install guide](setup/iso/README.md) · [latest Windows tool verification](reports/usb-paths/delivery.json). Confirm the target disk in Debian Installer.

**Start from `main`.** [Current status](plan/STATUS.md) is the compact entrypoint; old work branches are not required for normal use. Agents follow [me.md](me.md), then read the task's relevant linked protocols.

## Get running again

Requirements: Python 3.11+ and Git.

```bash
git clone https://github.com/Aggredicus/Local-Agent-Workshop.git
cd Local-Agent-Workshop
python -m venv .venv
```

Activate the virtual environment, then:

```bash
python -m pip install --upgrade "pip==26.3"
python -m pip install -e ".[dev]"
workshop skills validate
workshop skills sync
workshop doctor --summary
bash scripts/verify.sh
```

`workshop skills sync` materializes the canonical `skills/` library into `.agents/skills/`, the modern project-level Agent Skills discovery location used by Cursor and other compatible clients. Legacy first-party skills are normalized to current Agent Skills frontmatter in the generated cache, while standards-compliant skills are copied as-is. The generated copy is gitignored: **edit `skills/<name>/` and sync again**, rather than editing `.agents/skills/`.

After syncing, reopen or reload your agent client so its skill inventory refreshes.

## Local runtime and CAW interoperability (experimental)

This is LAW's implementation home for private local **human/computer/agent node identities**, versioned agent-origin records and prospective runtime execution. These records use a private SQLite file, not a shared network database or public JSON.

See [CAW–LAW integration and security boundaries](docs/CAW_LAW_INTEGRATION.md). The work-packet contract and skill taxonomy are canonical in [Codex Agent Workshop](https://github.com/Aggredicus/Codex-Agent-Workshop); LAW reads a reviewed local checkout. The new `scripts/work_packet.py` command validates a task and generates a **non-executable, default-deny plan**. It does not yet provide OS-level sandbox enforcement.

Quick local check: `python scripts/node_registry.py summary`. See integration docs for node enrollment and `--taxonomy` usage.

## Useful commands

```text
workshop --version
workshop doctor
workshop skills list
workshop skills validate
workshop skills sync
workshop skills select --task "review this pull request before merge"
workshop hk validate
workshop hk next
workshop hk list
workshop hk show HK-001
```

`workshop skills select` is the deterministic CLI entrypoint for the repository's `/skill-discovery` gate. It checks explicitly named skills first, applies mandatory gate rules for merge review, external skill imports, dependency review, and environment/secrets review, then ranks the remaining local skills using inspectable lexical matching. Use `--json` for the full selection report or `--skill /name` to force a direct-path check before broad matching.

`workshop doctor` checks the local Python/Git environment, core repository files, Agent Skill validity/discovery, and HyperKanban state. Warnings are actionable but non-fatal; hard readiness failures return a non-zero exit code.

## What is canonical?

```text
AGENTS.md / CLAUDE.md / CODEX.md / Cursor rules
  ↓
me.md                         canonical instruction spine
  ↓
skills/                      canonical reusable Agent Skills source
schemas/ + docs/ + scripts/  contracts, protocols, verification
  ↓
chronicle/                    historical event memory
orchestration/hyperkanban/    operational project-state projection
reviews/ + reports/           review/evidence artifacts
```

`.agents/skills/` is a generated compatibility/discovery cache, not a second source of truth.

## Core loop

```text
repo → preflight → task selection → isolated agent branch/worktree
→ work → verify → closeout → review card → human decision → resume
```

The branch policy is intentionally conservative: normal work happens on short-lived branches and pull requests target `main`. Protected-branch merges and other consequential actions remain human-gated. The old `develop` branch is retained only as legacy history and is not part of the active development path.

## Development workflow

Before changing code:

```bash
workshop doctor
workshop skills select --task "describe the work you are about to do"
bash scripts/verify.sh
```

During development, keep changes on an isolated branch and add tests alongside behavior. Open normal pull requests against `main`. Before opening or updating a PR:

```bash
workshop skills validate
bash scripts/verify.sh
python scripts/repo_cleanup.py --phase after
```

CI tests supported Python versions and runs the same local verification path.
For compact logs, use `bash scripts/verify.sh --quiet` and
`python scripts/repo_cleanup.py --phase after --quiet`. These modes retain
warnings, failures, counts and exit status; JSON reports remain complete.

## HyperKanban

HyperKanban is a deterministic operational projection, not the sole source of truth. The current CLI supports validation, compact packets, card inspection, next-card selection, and evidence-gated completion.

```bash
workshop hk validate
workshop hk next
workshop hk show HK-002
```

## Repository instruction entrypoint

Start with `me.md`. Tool-specific instruction files such as `AGENTS.md`, `CLAUDE.md`, `CODEX.md`, and Cursor rules are intentionally thin adapters that route back to it.

## Status

`main` contains the reviewed Python CLI, skill discovery/synchronization,
HyperKanban validation and recovery, and the Windows/Debian USB test candidate.
Windows PowerShell 5.1 startup, synthetic credential encryption and Debian 12/13 offline installation are tested;
physical USB boot, firmware, WLAN and network rollback still need hardware tests.
Unmerged deployment/runtime experiments remain separate from the accepted tools.

For the rebuilt CLI's acceptance checks, generated-cache migration, state recovery,
and explicit limits of security/release checks, see
[Baseline QA and recovery](docs/operations/BASELINE_QA.md).
