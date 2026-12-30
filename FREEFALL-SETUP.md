# LAW Freefall on Windows

Open **LAW Freefall.cmd** from this checkout. It uses Chrome on http://127.0.0.1:17463/ with a private Windows data folder under %LOCALAPPDATA%\LAW-Freefall. The installed worker on 17461, regular preview on 17462 and older shared container on 17471 are separate. Run the launcher with `status` or `stop` to manage just this worker.

## Prepare and test a build

Use a clean reviewed Git checkout with Node 22.23.1, npm, Git, Chrome, Docker Desktop in Linux mode with cgroup v2 and local Ollama models. The following first-time steps require connectivity unless already cached. The image digest is defined in project.mjs. Keep the source, dependencies, built studio.js, installed models and images on this PC.

```powershell
npm.cmd ci
npm.cmd run build
docker pull node@sha256:9e8b1147e80ab337b0f2f41bfac690fea276ca07260da6131096cee403152d63
docker build -f Browser.Dockerfile -t law-action:1 .
```

With these prerequisites cached, run `node sandbox.mjs up 2` to build the committed source, start a test worker and run npm test. The sandbox image includes the compiled Studio asset. The command replaces the local sandbox image tag and can recreate the selected size's disposable container. Rebuild after reviewing and committing changes. The running revision and the current checkout are displayed in Repository. Other active sizes keep their existing build until recreated; an old build is not verification evidence for the current checkout.

Choose **Repository → Run LAW tests**. Auto reuses the smallest healthy Freefall container that matches the clean checkout, or starts 2 GB using the matching cached image. If the selected running container is stale, stop that size and explicitly rebuild it. Starting or testing is blocked on uncommitted tracked changes, missing revision labels, stale images or identity drift. A passing result names the verified Git revision; the CLI also emits a structured receipt with the full commit, container ID, image ID, size and result. This is local evidence under the trusted Git/Docker operator boundary, not a signed attestation. Manual options are 2, 4, 8, 16, 32 and 64 decimal GB. The corresponding CPU ceilings are 2, 2, 4, 4, 6 and 6, reduced on smaller hosts. These limits reserve no resources. Stop the previous size before switching if the sum exceeds Docker capacity. Other containers and the host also need headroom.

Use `node sandbox.mjs start 8`, `node sandbox.mjs status 8`, `node sandbox.mjs test 8` or `node sandbox.mjs stop 8` from the checkout. The CLI addresses a single size. The desktop additionally checks aggregate configured limits. Each sandbox has loopback only, a read-only root, temporary data, no Docker socket, no host mounts and no model access. Stopping loses sandbox data. The desktop holds the persistent queue, calls local Ollama and launches separate disposable 1 GB project and browser runners. Changing sandbox size does not change inference or project-runner limits.

## Develop and improve

1. Use **Workspace** for text prompts and planning. Review the draft before submitting it.
2. Use **Repository → Choose Git folder** for work on trusted local commits or **Open checkout copy** for a private copy of LAW. Choose the files, check, outcomes and attempt limit. Use normal local review. The preview blocks publication, remote scans and overnight delivery.
3. For static HTML with a passing baseline, expand Freefall user simulation. Enter `index.html | archive | result | Archived` using actual IDs and expected text. Enable the three inputs. LAW checks 390 px touch and 1366 px mouse and keyboard, up to 24 Tab presses. The original must fail the requested action. Each failed candidate supplies bounded feedback. A green suite still needs human review.
4. On a checked patch record satisfaction and ease from 1 to 5, once per source. Customer means supplied customer feedback. Operator means your own assessment. The latest 20 eligible finished projects show arithmetic means and counts per source, without targets. Practice and delivery are excluded. Simulations summarize the last recorded candidate action per project. They do not contribute human ratings. Notes stay in local reports and exported JSON. Draft a follow-up from notes, update the criteria and review scope. Lesson approval, Git approval and execution remain separate.

## Optional integrations

**Docker MCP Toolkit** checks only the pinned Sequential Thinking image already cached on this workstation. It uses standard input and output to initialize and list tools. It grants no execution or filesystem privileges. No remote profiles are connected. A different image requires review.

**Discord** requires internet and a dedicated bot able to receive your direct messages. Run **LAW Discord.cmd** separately. Supply your own numeric Discord user ID and the bot token at the hidden local prompt. Do not put credentials in LAW, chat, source files or command arguments. Use `!law status`, `!law pause`, `!law resume` or `!law draft <text>` in a private DM. Resuming allows existing queued tasks to run. Status sends aggregate counts. Draft text passes through Discord. Open Workspace → Discord requests → Check inbox and review before queuing. Dismiss after copying. Send one command at a time and wait for its reply. The bridge does not replay missed events. Close the console to disconnect. Restart after disconnection or a worker restart. Mock-tested only.

## References and boundaries

Original LAW code and synthetic fixtures. No new npm dependencies. The existing lockfile pins Three.js 0.188.0 (MIT), esbuild 0.28.2 (MIT), Playwright Core 1.66.1 (Apache-2.0) and axe-core 4.14.1 (MPL-2.0). Keep Three-LICENSE.txt. Pinned Node Docker base and browser dependencies retain their upstream notices. MCP image and Chrome are external prerequisites and are not distributed. No third-party tool implementation was copied.

API references used for compatibility include [Discord Gateway v10](https://docs.discord.com/developers/events/gateway), [Docker MCP Toolkit](https://docs.docker.com/ai/mcp-catalog-and-toolkit/get-started) and [MCP lifecycle](https://modelcontextprotocol.io/specification/2024-11-05/basic/lifecycle). This is an engineering preview. Native desktop control, automated adoption of changes and release clearance remain outside this build.

