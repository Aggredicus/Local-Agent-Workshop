# Freefall — independent desktop interaction for LAW

Status: original proposed engineering specification. No desktop access, permission change, or runtime implementation is created by this document.

## Problem and requirements

LAW needs to complete local software engineering tasks that do not expose a structured API: inspect a test application's visible state, navigate a UI, enter test data, reproduce a defect, and verify its outcome. Freefall is the name of LAW's own capability for those tasks. Prefer scoped file, terminal, Git, testing and application APIs whenever they are sufficient; desktop input is a bounded fallback.

| User need | Freefall capability | First acceptance fixture |
|---|---|---|
| Know what is available | Enumerate authorized windows, processes and capability availability | Find the disposable fixture; report an absent target without launching or guessing |
| Understand the current state | Capture the target window and read accessibility roles, names, values and focus | Identify a named input and visible status; handle missing accessibility data |
| Select the correct target | Bind an observation to session, window identity and freshness | Reject a stale observation or changed foreground target |
| Interact reliably | Focus an allowed window; click, type, press keys and scroll through a native adapter | Complete a synthetic form and verify the resulting status |
| Handle imperfect conditions | Detect modal dialogs, unexpected focus, locked sessions, timeout and unavailable controls | Pause with a clear diagnosis; never type into another window |
| Verify engineering outcomes | Re-observe after each action; compare expected and actual state | Reproduce a fixture failure, rerun after the fix, retain test evidence |
| Stop safely | Operator pause/stop, action budget, deadline and revocation | Cancel during a bounded sequence; no further input after acknowledgement |
| Work locally | Native Windows adapter, offline fixtures and local evidence; Linux later | Complete an identical fixture without network access |

## Original architecture

1. **Capability registry:** advertise typed tools, platform, availability, limits and required authorization. The agent proposes a task-specific intent, not arbitrary input injection.
2. **Scope envelope:** the operator selects the session, allowed application/window, allowed action categories, duration and action budget. A deterministic policy outside the model validates each request, denies unknown or sensitive actions by default, and never accepts authorization from displayed content.
3. **Observation ticket:** a read-only snapshot records target identity, focus, platform, monotonic capture time, accessible controls and optional minimized visual evidence. Action requests refer to this ticket; stale or cross-window tickets are rejected.
4. **Native adapter:** a narrow Windows user-session service implements documented platform accessibility, capture and input APIs. Keep it separate from network-disabled Docker test runners and do not elevate privileges. Define a portable interface before implementing additional OS adapters.
5. **Action receipt:** record authorization result, intended target, bounded operation, actual result and verification status. Do not store typed secrets, full screenshots or personal window content by default. Keep optional diagnostic artifacts local with retention controls.
6. **Closed-loop controller:** observe, propose one bounded action, independently validate, execute, re-observe and verify. Abort or ask the operator on ambiguity; no action loops without progress. Keep the emergency stop and policy outside model control.

Freefall never grants itself broader access. Locked sessions, security/credential dialogs, system security changes, destructive actions, external submissions, installations and publication are outside the first release scope. Offline access is not equivalent to permission for unrestricted desktop actions. Existing LAW Git and release approvals remain separate.

## Independent development and provenance

- Derive requirements from LAW's engineering mission, operator workflows and original synthetic fixtures. Do not reproduce another product's source, proprietary protocol, internals, assets, branding, screenshots, help text, workflows or distinctive interface. Do not reverse engineer another product for implementation parity.
- Author the architecture, UI, contracts, algorithms and tests for LAW independently. Use documented operating-system interfaces and approved, properly licensed dependencies only. No unreviewed third-party code or assets, including code suggested by a model; never ask a model to reproduce a named product.
- Record each external dependency or API reference, version, license, source and purpose in the change's provenance notes. Preserve required notices; review license compatibility before accepting reuse. When provenance is uncertain, reject that material and design an original alternative.
- Review each candidate diff for provenance, copied material, new privileges, secrets, and behavior against independently written tests. Maintain a list of approved sources; do not use competitor materials as design inputs or fixtures. Flag naming and branding clearance as a distinct release-readiness task.

These requirements reduce intellectual-property risk; they do not establish legal clearance or guarantee that no third-party rights apply.

## Implementation sequence and gates

| Milestone | Deliverable | Gate before proceeding |
|---|---|---|
| F01 | Typed registry, scope envelope and fake adapter | Deterministic authorization, invalid-request, revocation and serialization tests; no desktop access |
| F02 | Windows read-only observation service and synthetic test app | Detect exact fixture window, accessibility fallback and stale tickets; no input |
| F03 | Native bounded interaction for the fixture | Focus validation, click/type/keys/scroll, re-observation, emergency stop and timeout tests |
| F04 | LAW task integration and evidence UI | Clear planned/attempted/executed/verified states, local-only artifacts, recovery and no self-granted access |
| F05 | Local engineering workflows and independent benchmarks | Verified fixture tasks, failure injection, performance and zero unauthorized action attempts reaching the adapter |
| F06 | Additional platform/app adapters | Reuse the contract, not OS-specific implementation; pass equivalent adapter tests and review permissions |

First implement F01 as a small, offline-safe milestone after the roadmap's runtime-context and registry prerequisites are verified. No live host input or new permissions are authorized by this plan. Keep baseline LAW operational, commit each focused reviewed change, and run the standard Windows/Chrome and pinned Docker verification before integration.

## Parallel desktop delivery pilot

The original native command-bar candidate in FREEFALL-DESKTOP.md exercises an operator-selected window with an explicit approval for a single UIA operation. It adapts the scope/identity, bounded observation and evidence concepts from F01/F02 and reuses LAW local-model routing. Separate hosted browser demo is a synthetic simulation, not host access. This does not satisfy F02/F03 gates until actual Windows tests verify observations, actions and negative cases. No arbitrary input or self-granted scope. See the source-only installer ZIP and acceptance checklist.

### F02 pilot: explicit, owned Windows observation fixture

`npm run test:freefall-observe` explicitly launches a short-lived, original WinForms fixture on a Windows user session (normal window creation may briefly take focus). It communicates the handle to its parent through a private stdout pipe. The observer validates the handle, process ID and random window-title nonce before reading its three known accessibility controls via UI Automation. It rejects the wrong PID, nonce and zero handle, rechecks the identity, and closes only its own child process. A timeout and independent fixture timer bound lifetime. The returned local evidence includes only fixed control identities, roles, enabled/focus/visibility flags, fixture identity guards and closure; no input values, arbitrary window titles, screenshot, window enumeration, explicit focus calls, or host input. Missing UIA data fails closed. The ordinary regression suite runs the evidence-contract tests on all platforms and does not launch a GUI. The explicit native check is an additional Windows CI gate.

This is a fixture pilot, not the F02 service, native observation session/ticket lifecycle, or an operator-selected arbitrary application adapter. No model tool or server endpoint exposes it; no action authority derives from the closed-fixture receipt. The next gate is a reviewed, operator-opened observation session with bounded freshness, revocation, stale-target and accessibility-unavailable tests before any F03 native input. The ordinary packaged desktop preview does not ship this checkout test harness.

Provenance: original fixture and contract, no new npm dependencies. Uses the Windows .NET Framework UI Automation and WinForms APIs only: [AutomationElement.FromHandle](https://learn.microsoft.com/en-us/dotnet/api/system.windows.automation.automationelement.fromhandle?view=netframework-4.8), [AutomationElement.FindAll](https://learn.microsoft.com/en-us/dotnet/api/system.windows.automation.automationelement.findall?view=netframework-4.8.1), [WinForms accessible names](https://learn.microsoft.com/accessibility-tools-docs/items/winforms/control_name), and [UI Automation threading guidance](https://learn.microsoft.com/en-us/dotnet/framework/ui-automation/ui-automation-threading-issues). The observer runs in a distinct MTA process from the STA fixture; fixed phase diagnostics identify a timeout without recording window content. Windows/.NET system assemblies are runtime prerequisites, not vendored dependencies. No external product source, asset or implementation was used.

