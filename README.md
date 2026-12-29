# Local Agent Workshop

This branch starts the Windows desktop edition of LAW. Its baseline is a local Ollama queue, adaptive model routing, second opinions, handoff exports and an editable Three.js studio. The first repository workflow creates a checked, downloadable patch from one public source file.

## Tonight: offline recursive self-improvement

**Start here:** [Universal agent capability architecture and offline RSI roadmap](docs/recursive-improvement/ROADMAP.md). It records the initial six-task capability assessment, target desktop/software engineering capabilities, security gates and the next offline work sequence.

**Freefall** is LAW's independently designed desktop-interaction capability. Read its [original requirements, architecture and provenance rules](docs/recursive-improvement/FREEFALL.md) before implementing any desktop adapters. Freefall is planned, not yet an implemented desktop-control service.

The overnight **offline** work takes place in LAW's **Repository → Open local Git → backlog**, using normal Start and predecessor-linked tasks. Passing Git-mode tasks commit locally to law-local; reports and evidence remain on this PC. Refresh the reviewed branch while connected, cache models and the pinned Docker image, start Ollama and Docker, and keep the worker awake. Load [LAW-HANDOFF.md](LAW-HANDOFF.md) for the current scoped checkpoint, then follow the roadmap's runbook. Verify actual paths, revision and checks before queuing each task. No network, downloads, installation, publication or host desktop actions are authorized by this roadmap.

Do not confuse this with **Authorize overnight**, the separate online delivery workflow below. The roadmap is a proposed development target, not a claim that general desktop control or autonomous capability expansion already works. Review local commits and evidence in the morning before publication.

## Compact local chat

In a build containing this change, choose **Compact chat** on the worker bar. Chrome is asked for a 420 × 680 window. Position it beside your editor. If the browser blocks the popup, the current tab switches to the compact view. You can also use `/#chat` on the same worker origin. This is an ordinary browser window with no always-on-top behavior, desktop access or global hotkeys.

- Opening from an Ask task brings that turn into the window. Otherwise choose an Ask turn in **Resume conversation** or begin a new one. **Full view** opens the selected task in the same window. Earlier turn links let you branch. New turns are saved in the existing local queue in plain text.
- Type in the focused composer. Enter adds a line. Ctrl+Enter sends one message. Tab and Shift+Tab move between controls. Focus the transcript to use Home, End or Page Up. Scroll up to pause following streamed text, then choose **Latest**. Cancel requires confirmation and discards the partial reply.
- Choose Auto or an installed text model. The header distinguishes worker connectivity from model availability. During generation you can draft the next message. Send stays disabled until the current turn succeeds and a model is available. A missing model selection is preserved until you change it or it returns.
- Context uses the worker's limit of four earlier turns and 9,000 characters. The transcript shows those excerpts and the current answer as plain text. Drafts are separate from Workspace and stored per turn in this tab's session. Closing the window can discard them. Use the full workspace for projects, reviews and approvals.
- For isolated verification in the compact worktree run `node test-preview.mjs` without `--live` using the existing dependencies, Studio bundle and Chrome. This exercises the popup against a temporary worker and mock model on 17594 and 17596, including staged streaming, reload, model loss, reconnection, cancellation and an axe scan. Leave any existing workers on 17461 and 17462 alone. The compact branch is not automatically deployed to either one.

## Offline Docker readiness

Run `npm.cmd --offline run docker:ready` from this checkout with Node 22.13+, a local Linux Docker engine and the exact Node digest in `project.mjs` already cached. No npm install is needed. Use `node docker-readiness.mjs` for a single JSON line. The check accepts the local Windows Docker Desktop Linux or default engine pipe and Unix sockets. It rejects TCP and SSH contexts.

Exit 0 and `status=ready` mean the project runner detected an intentional assertion failure and then passed in a fresh sandbox. Both probes verify non-root execution, dropped capabilities, no new privileges, loopback-only interfaces, a read-only root and fresh writable tmpfs storage. Input travels over stdin. There are no pulls, host mounts or published ports. The result identifies the image, platform, Node version and two auto-removed containers.

Exit 1 gives the failed stage. Check CLI access, engine mode and local image availability first. If removal cannot be confirmed, inspect only the reported name with `docker ps -a --filter name=<name>` after restoring access. No global cleanup runs. Test failure handling without Docker using `node --test test-docker-readiness.mjs`.

This validates disposable project checks only. The Windows launcher, persistent worker data, Studio build, Chrome and host Ollama integration still need a separate deployment design.

## Side-by-side Windows preview from this checkout

Use PowerShell in the checkout. Leave installed LAW running. The preview uses **http://127.0.0.1:17462/** exclusively. Use the preview launcher for all three commands. The ordinary launcher and `npm start` still target installed data on 17461.

```powershell
& '.\LAW Preview.cmd' start
& '.\LAW Preview.cmd' status
# After inspecting the preview in Chrome
& '.\LAW Preview.cmd' stop
```

- Requires Node 22.13+ on PATH, a writable local app data directory and the existing checkout assets including `studio.js`. Open the printed URL manually in Chrome. The launcher detaches the worker, prints its PID and never registers startup. Closing a tab leaves it running. Stop waits for the matching process to exit. If busy, let the current task, scan or review finish before retrying. Queued jobs persist across restarts.
- One checkout owns `%LOCALAPPDATA%\LAW-Preview`. The checkout marker and exclusive SQLite lock are outside its private `ForgeDesk` subdirectory containing jobs, settings, lessons and Git. There is no migration. Browser drafts and Studio state use the separate port origin. Occupied ports, a different checkout owner and lock conflicts fail closed. Use status before retrying. Do not delete locks or terminate other processes. The worker assumes a trusted local account.
- Local text generation shares Ollama on 127.0.0.1:11434 and requires an installed model. Preview blocks registry lookups, downloads, remote Git operations, publication, overnight delivery, self-update and stay-awake requests. Separate storage does not reserve CPU, GPU, memory or Docker capacity.
- For Git, use **Repository → Open checkout copy** with Git on PATH. Confirm to copy the committed HEAD once via local file transport into the preview's bare Git repository. Reopening preserves its own `law-local` history. It does not follow later checkout changes. Review the displayed revision. This copies committed files, including ones excluded from the model index. Approved edits only advance that private branch. They do not change the served files, your checkout or installed LAW.
- Project checks require the existing Linux Docker engine and the pinned cached Node image listed below. Only eligible indexed files reach the container. Missing dependencies or Git metadata can prevent full projects from passing. A successful small fixture is not a full LAW self-build.

### Repeat the preview checks

Use existing dependencies, Chrome and free test ports 17592–17594 and 17596. Run sequentially. Tests use temporary storage and separate worker ports. No image pulls or software installation.

```powershell
node test-preview.mjs
node test-preview.mjs --live
node test-review.mjs --preview
node test-review.mjs --preview --live
```

The launcher test checks foreign and duplicate listeners, checkout ownership, the database lock, origin and session checks, the installed-data sentinel, draft and Studio isolation across two browser origins, browser requests, stop and restart. Default mode uses a loopback model fixture that holds a response while testing that stop refuses to interrupt active work. Live mode uses installed llama3.2:3b for a two-turn conversation. The review test copies a disposable Git HEAD, uses a fixture model with interrupted approval checks or installed qwen2.5-coder:7b in live mode, and verifies the source HEAD remains unchanged. Docker checks use `--network=none --pull=never`. These are local-path checks with a connected host. They do not simulate a disconnected Windows machine.

## Overnight delivery for LAW

1. Run the current Windows preview. Start Ollama and Docker with the pinned image. Connect or refresh Aggredicus/Local-Agent-Workshop on law-next. Both online branches must start with matching trees. Use a clean local Git head.
2. Choose app.js, index.html or workshop.css and npm test. Set the exact new visible text (4 to 120 characters) and a start time. Save an independent task to the backlog. Use an existing element ID visible on Workspace, Repository or Models in the desktop Chrome suite. A simple example is a new label for the scan button, whose ID is scan.
3. Click Authorize overnight, enter the element ID without # and check the task, scope and timing in the Windows dialog. Alternatively run LAW Overnight.cmd and follow its prompts. This grants one task permission to publish, merge and update this installation. The normal Start button keeps local-only behavior. Choose only trusted tasks. Generated UI code will run in your browser after deployment.
4. Keep LAW running. The worker requests wakefulness while queued and running. It uses the scheduled time, selected model and one shared budget of 1–4 attempts within six hours. Internet is needed for publication and release checks. Follow progress and the pull request number in the task report. Cancellation stops subsequent operations. Existing GitHub changes stay in place.

A fixed test generator adds an assertion to regressions.json. npm test checks the source and the Chrome suite checks visible text. The model cannot edit tests, credentials, launchers, workflow files or release code in this mode. The controller also updates the handoff and release candidate version. A failed PR check can trigger another scoped edit using job details. A blocked merge, review objection, branch drift or post-merge failure stops further promotion. Review the PR and report before replanning.

The updater checks the public ZIP against its GitHub digest and checks every replacement against the exact main Git tree. Only UI, version, regression data and documents are replaced. It backs up these files under %LOCALAPPDATA%\ForgeDesk\updates and restores them if startup fails. Reopen or refresh Chrome after installation. A failed update never rewinds GitHub. If interrupted during file copying, use the prior folder or extract the verified release to a fresh location. No guarantee of rollback after power loss.

## Work without internet

Launch **Local Agent Workshop.cmd** to start the worker and open Chrome. Bookmark http://127.0.0.1:17461/ in Chrome on the same PC. A bookmark needs a running worker. For sign-in startup create a shortcut to node.exe with the absolute path to launch.mjs followed by --check in the Windows Startup folder. Remove that shortcut to disable sign-in startup. The packaged interface loads locally. Start Ollama for inference and Docker for tests.

### From a GitHub checkpoint to a reviewed change

1. In Repository enter a trusted public Aggredicus project and branch. **Connect or refresh GitHub** fetches the selected branch and its history. **Open local Git** reopens the saved Git database offline. The two patch-only buttons use snapshots without creating commits.
2. Review the local revision, load the handoff if available and select the editable paths, model and checks. Save tasks to the backlog. To build a sequence, choose a preceding task before saving its successor. Start planned tasks individually or queue successors ahead of time. They wait until the predecessor finishes. A failed predecessor or unexpected head blocks edits by failing the dependent task. Review and replan it. Independent tasks pinned to an outdated head fail closed.
3. The board follows the local SQLite queue. Ordinary Git jobs pause for review. Use **Recheck & commit locally** to approve a single proposal on law-local. Each commit records the job number, changed paths and test profile. The report keeps the objective, patch and evidence. The Git transaction also saves a per-job reference to avoid duplicate commits on recovery. Unrelated paths and executable bits are preserved. A commit is local evidence, not permission to release.
4. Open local Git again to see the latest commits. When connected, refresh to compare the target. LAW advances automatically only if the target contains all local history. Diverged histories are retained. Review **all** outgoing task patches. Publish review branch explicitly sends the commits to a public law/review-* branch using an existing Git Credential Manager sign-in. Neither task prompts nor logs are added by LAW to commit messages. Check the actual file contents for sensitive data before publishing. If GitHub moved, refresh first. If credentials are unavailable the commits stay local and you can download each patch.
5. Open the comparison and review a pull request. Use a regular merge commit to preserve ancestry, then refresh GitHub in LAW. Squashes and rebases may appear divergent and need manual reconciliation. The standard review flow never force-pushes or automatically merges generated changes. The board stays on this PC and does not sync GitHub Issues.

Git data is stored under %LOCALAPPDATA%\ForgeDesk\git in a separate bare repository per project and branch. Back up the entire ForgeDesk directory with the worker stopped. No user checkout or staging area is touched. History may use more disk than the filtered source index. Scans omit restricted files and tests run on eligible files only. No private repository, Git LFS payload or submodule provisioning. Run full CI before merging. The workflow uses standard public runners, skips private repositories and retains temporary main artifacts for one day.

## Resume and review locally

Use `npm start` in the checkout with the existing dependencies and visit http://127.0.0.1:17461/. Stop any other LAW worker first. This uses the normal local data directory. For a disposable check use the tests below.

- Workspace links to the last opened task and pending reviews (up to three links). History and the Repository board retain older jobs. Conversation shows up to four earlier turns within the worker’s 9,000-character budget. Ctrl+Enter sends a follow-up. Unsent replies survive reload in the same tab. Closing the tab can discard them.
- In **Open local Git**, select paths and a test profile, then **Queue for local review**. Follow the baseline, attempts and changed paths above the diff. Open **Evidence and checks** for output. Only worker events produce check badges. Older runs may only have logs.
- A completed proposal can be discussed before approval. Follow-ups include the original profile and baseline and attempt results alongside the patch excerpt. Raw test logs are excluded from this automatic context. Check the base, file contents and scope. Confirmation reruns the profile on the stored candidate. A different patch, moved local head or failing check blocks a new commit. Reopen Git and replan stale changes. Decline retains the patch and stops dependent tasks from building on it. A pending review blocks queued successors until decided.
- The local decision does not authorize publishing, installing or approving guidance. Edit a lesson and approve it separately. After a local decision or failed Git run, **Prepare next iteration** asks before replacing the Repository draft. It reopens local Git offline and restores the objective, eligible paths, profile and acceptance criteria. Check the current revision and edit the objective. Scheduling, predecessor, stay-awake and lesson opt-in start fresh. Nothing queues until you choose it. Snapshot runs remain patch-only. **Authorize overnight** is a separate publication workflow. Local processes with account access are trusted. Keep secrets out of the local database and inspect exports before sharing.

### Local verification

With dependencies already present, run `npm test`, `node test-ui.mjs` (existing Studio bundle) and `npm run test:docker`. The normal `npm run check` also rebuilds Studio. Run `node test-review.mjs` with Chrome and the cached pinned Docker image for a disposable Git and SQLite review cycle. Add `--live` to use installed qwen2.5-coder:7b instead of the fixture response. Reserve loopback ports 17592 and 17593 for these tests. No downloads or credentials are required. Tests use temporary data and make no publication requests.

### Recover an interrupted local approval

Restart the same worker with its original data directory. Before processing queued jobs LAW checks pending managed reviews with a recorded passing recheck. Git updates `law-local` and `refs/law/jobs/<id>` together. If the receipt exists, LAW verifies the reviewed patch, task, parent, full tree and ancestry against local Git. It records the original commit in SQLite without moving the branch or repeating the model or Docker run. Look for **Recovered local commit** in the run log and the matching short revision on the Repository board. A later local head is preserved.

Without a receipt the task stays pending. Check the local history before approving again. A mismatch leaves the decision unresolved. Preserve the database and Git directory together for inspection. This handles worker interruption and assumes intact storage.

To reproduce from the checkout with existing dependencies, run `node test-continuity.mjs` and then `node test-review.mjs` without `--live`. The second command needs Chrome and the running engine with the pinned image cached. It first exits the temporary worker after the passing recheck, verifies no receipt or commit exists and confirms the proposal again. It then exits after Git succeeds, verifies the pending SQLite row and restarts twice. Expect “Interrupted approval recovered once” and a passing review suite. It checks the SHA, single commit, single recovery event, replay rejection and the board in Chrome. Fault injection is confined to the temporary copy.

## GitHub delivery and offline continuation

[Actions](https://github.com/Aggredicus/Local-Agent-Workshop/actions/workflows/delivery.yml) tests pushes to law-next and main and pull requests targeting them. Windows builds the ZIP after Chrome checks. Linux verifies the project runner. A passing main build publishes a commit-specific [preview](https://github.com/Aggredicus/Local-Agent-Workshop/releases) with SHA-256. Download both files from the same release and compare Get-FileHash with the checksum before extracting into a new folder. Keep the prior folder for rollback. Stop the prior worker after its queue drains. Published previews do not silently replace running software. Checksums detect corruption and are not publisher signatures.

1. While connected, install Git, Docker Desktop in Linux mode and the local models you want. Run **docker pull node@sha256:9e8b1147e80ab337b0f2f41bfac690fea276ca07260da6131096cee403152d63** once. Start Docker and Ollama before leaving the PC unattended.
2. In Repository choose Scan branch to cache the latest eligible snapshot for that repository and branch. Open offline snapshot reuses it without contacting GitHub. Load committed handoff into task reads the first 5,000 characters of LAW-HANDOFF.md when present. Review the text before queuing. The enclosing revision identifies its base. Offline mode cannot detect a newer remote commit.
3. Select one to six existing targets and a test profile. The scan maps up to 2,000 eligible UTF-8 sources totaling 12 MiB, skips binary and restricted paths and ranks snippets for a limited context window. Some dependencies, configuration and assets can be absent. Only trusted repositories should run. The selected command executes repository code in an unprivileged, network-disabled container without host mounts. No packages are installed. npm test relies on the project's exit code. A green result covers only the selected checks.
4. Set one to four attempts, optional required text and a start time up to 24 hours ahead. Each project has a two-hour deadline from first execution. Keep the worker running. Optional stay-awake requests do not prevent shutdown or a forced sleep. Review the patch and report against the pinned revision. Approved notes are opt-in by repository and test profile. Logs, source and notes remain in local SQLite in plain text.
5. In Models choose a preferred installed model per role. Auto still accounts for memory and recent failures. Manual selection takes priority. The interface uses text inputs. See [recovery decisions](Legacy-review.md) and [the next task](LAW-HANDOFF.md).

## Windows release candidate 0.5.0-rc.1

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
