# Local Agent Workshop

This branch starts the Windows desktop edition of LAW. Its baseline is a local Ollama queue, adaptive model routing, second opinions, handoff exports and an editable Three.js studio. The first repository workflow creates a checked, downloadable patch from one public source file.

## GitHub delivery and offline continuation

[Actions](https://github.com/Aggredicus/Local-Agent-Workshop/actions/workflows/delivery.yml) tests pushes to law-next and main and pull requests targeting them. Windows builds the ZIP after Chrome checks. Linux verifies the project runner. A passing main build publishes a commit-specific [preview](https://github.com/Aggredicus/Local-Agent-Workshop/releases) with SHA-256. Download both files from the same release and compare Get-FileHash with the checksum before extracting into a new folder. Keep the prior folder for rollback. Stop the prior worker after its queue drains. Published previews do not silently replace running software. Checksums detect corruption and are not publisher signatures.

1. While connected, install Git, Docker Desktop in Linux mode and the local models you want. Run **docker pull node@sha256:9e8b1147e80ab337b0f2f41bfac690fea276ca07260da6131096cee403152d63** once. Start Docker and Ollama before leaving the PC unattended.
2. In Repository choose Scan branch to cache the latest eligible snapshot for that repository and branch. Open offline snapshot reuses it without contacting GitHub. Load committed handoff into task reads the first 5,000 characters of LAW-HANDOFF.md when present. Review the text before queuing. The enclosing revision identifies its base. Offline mode cannot detect a newer remote commit.
3. Select one to six existing targets and a test profile. The scan maps up to 2,000 eligible UTF-8 sources totaling 12 MiB, skips binary and restricted paths and ranks snippets for a limited context window. Some dependencies, configuration and assets can be absent. Only trusted repositories should run. The selected command executes repository code in an unprivileged, network-disabled container without host mounts. No packages are installed. npm test relies on the project's exit code. A green result covers only the selected checks.
4. Set one to four attempts, optional required text and a start time up to 24 hours ahead. Each project has a two-hour deadline from first execution. Keep the worker running. Optional stay-awake requests do not prevent shutdown or a forced sleep. Review the patch and report against the pinned revision. Approved notes are opt-in by repository and test profile. Logs, source and notes remain in local SQLite in plain text.
5. In Models choose a preferred installed model per role. Auto still accounts for memory and recent failures. Manual selection takes priority. The interface uses text inputs. See [recovery decisions](Legacy-review.md) and [the next task](LAW-HANDOFF.md).

## Windows release candidate 0.3.0-rc.1

For a prebuilt ZIP, extract all files and read [START-HERE.txt](START-HERE.txt). This is a local, single-user preview for Windows and Chrome. No installers, cloud accounts or model weights are bundled. Use a trusted Windows account. The local worker does not authenticate other local processes.

### Everyday controls

- Use the sidebar to search by task title, number or model. Filter active, saved and failed tasks. Saved stars and the current draft are specific to your Chrome profile.
- Ctrl+K opens the composer. Ctrl+Enter submits the focused draft. Slash focuses history search. On small screens open History in the worker bar.
- Options adds a local start time or optional npm lookup. A past scheduled time must be corrected before submission.
- Open a result to follow streaming output, copy code, save it, export a handoff, or edit a copy. Follow-up questions create linked tasks with up to four preceding turns and a combined prior-context limit of 9,000 characters. Long turns are shortened.
- Use Repository for a public file patch, Models for downloads or a manual override, and 3D Studio to create or revise geometry. Studio supports PNG and GLB downloads, editable scene JSON import/export and undo/redo. The scene JSON contains geometry only.

## Run from source

1. Install Windows Node.js 22.13 or newer with npm, Google Chrome and Ollama. Git for Windows is required for repository patches. Start Ollama and install at least one local text model, for example with `ollama pull gemma4:12b`.
2. In this folder run `npm ci`, `npm run build` and `npm test`. The build produces the local Three.js bundle.
3. Double-click **Local Agent Workshop.cmd** or create a Desktop shortcut to it. Alternatively run `npm start` and open http://127.0.0.1:17461 in Chrome. Only one copy can own that port. Close any older worker before testing a different checkout.
4. Submit a short question in Ask mode. For 3D testing, use the Scout sample or generate a new scene. Sample-table.glb is a separate Blender import fixture.

## Previous development

The original [LAW snapshot](https://github.com/Aggredicus/Local-Agent-Workshop/tree/d534bc2599f484a1b1b77718766d484b32c6c34c) remains available. Use `git fetch origin archive/pre-law-next` and `git show origin/archive/pre-law-next:me.md` for the current legacy instructions. Inspect candidates with `git ls-tree -r --name-only origin/archive/pre-law-next`. Bring over individual components on a task branch, verify dependencies and tests, and document the source revision. Avoid merging the entire legacy tree into this baseline.

## Use the command center

- Pick Ask, Review, Plan or Patch. Paste the relevant context, up to 5,000 characters. New tasks start fresh. Use the reply box to keep context. Use the PC’s local time for scheduled starts.
- Auto chooses one local model at execution time. Click a job to see the reason, model, elapsed time and partial output. Manual selection overrides routing. Use the second-opinion picker below a completed text answer for a separate review by another model. Long answers need confirmation to use excerpts.
- Export handoff downloads JSON containing the task and answer. Fill in repository, branch, scope, evidence and next steps before sharing it. It may contain confidential text. See [development checklist](Development-checklist.md) for how to build an independent GitHub workflow.
- ForgeDesk remains the internal data directory to preserve existing jobs. Prompts and results are stored in plain text under %LOCALAPPDATA%\ForgeDesk\jobs.sqlite. The API is loopback only and trusts local processes. Keep secrets out of prompts. The optional package name goes to npm. Repository previews send public repo, branch and path details to GitHub. Downloading models contacts Ollama’s registry.
- Workshop does not execute model-written scripts, edit your checkout, publish changes or provide Android remote access. Do not expose the worker or Ollama port publicly.

## Model mix

Auto uses a task classification and a preference list in router.mjs. It estimates memory using 1.2 times the model file size plus 12 GiB of headroom, then penalizes failures in recent jobs of that type. It does not measure answer quality. The estimate is conservative and does not guarantee fit. Manual choices bypass this estimate.

A short coding question favors Qwen2.5 Coder 7B. Reviews and patches favor Qwen3 Coder 30B. Planning favors GPT-OSS 20B, or 120B for complex planning when RAM permits. Simple chat favors Llama 3.2 3B. Geometry favors Qwen3 Coder 30B. The model list changes as downloads finish. Some models may not support structured output. The current client accepts text only.

Multiple models are used sequentially. Expert selection inside a mixture-of-experts model is handled by the model itself. On this CPU, cold starts and large generations may take minutes. Standard text jobs have 8,192 context tokens, a 2,048-token generation limit and a 30-minute timeout.

## Downloads and power

The optional ten-model batch downloads about 153 GB sequentially, with an available-space check, one retry and a local inventory check. Progress is per layer. The Models page displays the current download and its model library has individual controls. No models are removed. To start or resume the batch, first start Ollama and double-click **Resume model downloads.cmd**. Keep its console open while it works. Installed models are skipped. Ensure Windows remains awake for the duration.

Closing Chrome leaves the worker running. For later overnight jobs, keep the PC awake and signed in. Lock the screen as needed. After reboot, start Ollama and reopen Workshop. Running jobs restart from the beginning. To stop the worker, identify only the node.exe running this folder’s server.mjs in Task Manager. Do not stop unrelated Node processes.

## 3D Studio

Start with the Scout sample or create a new scene. Drag to orbit, right-drag to pan, scroll to zoom. Pick a part to edit its transform, shape and color. Use Continue this design to send the preview with the next prompt. Manual edits save in the current Chrome profile. Export GLB to preserve an editable mesh copy.

Scenes support up to 36 parts including boxes, rounded boxes, capsules, cylinders, cones, spheres, rings and a procedural open hand. The model produces validated shape data. Generated scripts are never executed. In Blender use File → Import → glTF 2.0 and choose the exported GLB. Inspect dimensions and scale before real-world use. This is a file handoff, with no live Blender control.

The app uses Windows Node.js and built-in SQLite. Studio ships as a local Three.js bundle with its license and readable source. To rebuild, use Three.js 0.188.0 and esbuild 0.28.2 to bundle studio.source.js into studio.js.



## Continue from Codex

Before switching tools, record the objective, current branch and SHA, affected path, checks run, failures, remaining work and acceptance criteria. Preserve uncommitted work separately. LAW cannot see Codex conversations or uncommitted files.

1. Expand **Continue from Codex**. Import a LAW v1 handoff or paste a focused summary. Confirm the public Aggredicus repository, branch and one source path. Imported handoffs never trigger execution.
2. Preview the pinned file. Reconcile a stale base before proceeding. The worker checks the branch again at submission and uses the stored snapshot for queued work. A later branch change does not rewrite the patch.
3. Select a model or Auto and queue one local patch. Ollama proposes an exact replacement. LAW rejects ambiguous matches, checks the diff with Git and applies it only inside a disposable directory. JS syntax is checked without running repository code. This does not establish functional correctness.
4. Inspect the patch, download it and review it against the pinned revision. In a clean checkout use `git apply --check path/to/change.patch` and review the project tests before applying. Export a handoff to retain the base, path, prompt and result.

Limits include unauthenticated GitHub API quotas, regular text up to 12,000 characters and 24 KB, one contiguous change, and 16,384 context tokens for this mode. The snapshot and prompt stay in local SQLite. Do not use for private files or secrets. No repository scripts, installs, pushes or PRs run automatically.

### Live 3D revisions

Use **Hand study** to explore a smooth, fixed-pose hand mesh. It is a procedural approximation with no joint rig, skin textures or nail detail. Export GLB for further sculpting in Blender.

**Continue this design** sends the current part list, including manual edits, plus short excerpts of up to 12 recent turns to the local model. Uncheck it to start fresh. Enter submits and Shift+Enter adds a line. During generation, only complete validated parts appear. Refinements keep the camera in place. Use Fit view if new parts extend beyond the frame. Stop restores the prior design. A finished revision adds one undo step. View an earlier revision to branch from it. Summaries compare part slots, so reordered parts can appear as edits.

Scene jobs use up to 16,384 context tokens and 6,144 generated tokens. Large revisions on a CPU can take minutes. Single-part designs appear when that part is complete. AI-generated geometry can still be inaccurate.

## Release checks

Use Node.js 22.13+ with npm, Git and Chrome. Run `npm ci` and `npm run check` in a clean checkout. The UI suite starts an isolated test worker and a simulated Ollama service on loopback ports 17590 and 17591. It writes temporary screenshots and test data to the printed directory. It includes automated axe checks, viewport overflow checks and Chrome interaction tests. These checks do not replace assistive-technology testing or live inference.

After the checks pass, use PowerShell to run `.\package-windows.ps1`. The script includes only a fixed list of application assets and produces a ZIP with a SHA-256 checksum in dist. Review the inventory before distributing. The archive is unsigned. Do not include personal prompts, SQLite data or model files.
