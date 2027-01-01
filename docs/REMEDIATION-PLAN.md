# Timbre remediation plan

Reviewed **31 December 2026** against [main at 20bbb60](https://github.com/FlashGalatine/timbre-visualizer/commit/20bbb600d0b6b06b9950beaea3ccddcb3c69272c). Its files match [v1.0.484](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.484). The installation observations and original sprint criteria below describe that baseline. The stack has been tested off air. Live installation and acceptance are still pending.

**Before switching bots**, finish pending edits, close the dock and its preview, and unload Timbre sources. Hiding a source can leave its page connected. Verify the new bot and its installed `Timbre Push` before reopening pages. Confirm the picture and microphone in preview before going on air. NFC needs an action upgrade before relying on the current checks.

- [Implementation status](#implementation-status) summarizes the changes and what to refresh.
- [Installation review](#nfc-and-galatine) distinguishes running services from saved settings.
- [Original findings and sprint criteria](#open-work) preserve the evidence for each change.
- [Off-air acceptance](#off-air-acceptance) covers deployment, recovery and rollback.

## Implementation status

The [original audit](https://github.com/FlashGalatine/timbre-visualizer/blob/990f5089c25eb988ec5a694609fc4c80e839b8a9/docs/REMEDIATION-PLAN.md) records what was installed before this stack. Review the changes below in order. A release tag identifies the tested source. Applying it to an installation is a separate operation.

| Sprint | Source | Result in this stack | Delivery |
| --- | --- | --- | --- |
| 12 · TIM-40, TIM-41 | [v1.0.488](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.488) | Updated `ws` and checked new and existing installs. Jelly’s stillness test allows bounded one-level changes and must still detect a moving frame. | Test checkout only. |
| 13 · TIM-37 | [v1.0.490](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.490) | Failed activation can retry the same look, including a pin. The scene kit cleans up failed builds. | Refresh `overlay`. |
| 14 · TIM-29, TIM-38, TIM-39 | [v1.0.492](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.492) | Confirm the subscription, bind to the expected name and ID and wait for saved settings or explicit absence before sending edits. | Update all three folders. Use [`sbinstance`](SETUP.md#choosing-the-right-bot) on every shared endpoint. |
| 15 · TIM-05 | [v1.0.494](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.494) | Validate the entire JSON object and the size on save and replay. Require all keys for writes, accept older reads and preserve damaged values. | Refresh pages first, then [re-paste and compile the action](SETUP.md#updating) once in its blocking queue. |
| 16 · TIM-36, TIM-43 | [v1.0.496](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.496) | Both [disposable installations](INSTALLATION-CHECK.md#sprint-16-rehearsal) passed. Chromium sometimes ignored the selected microphone. The overlay now requests the exact listed input and checks again after permission or reconnection. | Refresh `overlay`. Both live installations still need independent qualification. |
| 17 · O-09 | [v1.0.498](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.498) | [OBS measurements](OBS-CAPACITY.md) separate startup, source draw rate and compositor lag. The dock warns about long URLs. [A short Matrix pin](SETUP.md#long-matrix-messages) kept all 4,096 message characters through restart. | Refresh `control`. The maintainer will decide whether to change loading. |
| 18 · TIM-42, 11.8 | [v1.0.500](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.500) | [Christmas Tree mutations](superpowers/plans/2026-11-23-christmas-tree-scene.md#scene-and-shader-mutations), [seasonal checklist and clean setup](ACCEPTANCE.md) recorded. | Tests and documentation only. |

### Review after v1.0.500

The follow-up commits on [PR #27](https://github.com/FlashGalatine/timbre-visualizer/pull/27) are newer than the tags above. They change all three runtime folders, the C# action and the installation check.

- Pending dock saves stay visible until confirmed. A recovered empty read clears a transient error. A named source retries a lost read even without an open dock.
- The preview and copied source use the dock's effective local port. Refreshed pages avoid the old transport cache and guard microphone startup during partial updates.
- The [broadcast format](EFFECTS.md#wire-format-for-driving-timbre-from-elsewhere) preserves literal dates and supports settings beyond the bot's JSON broadcast limits.
- Missing factories no longer clear the working canvas on a resize. Failed pins retry on empty replay, scene cleanup continues after a disposal error and a returning microphone ID takes priority over an identical label.

The [clean rehearsals on 1 January](ACCEPTANCE.md#review-on-1-january-2027) cover both profiles, including three switches on a shared endpoint, all 52 effects and Matrix message recovery after restart.

**Installation recheck on 1 January 2027.** All 96 runtime files served by NFC matched the baseline checkout. The saved action revisions below were unchanged. The bots share an endpoint and instance ID, with distinct names. None of the four inactive NFC inputs named a bot. Three have shutdown disabled. The Galatine-named collection still had no Timbre input.

**When deploying**, wait for pending edits to finish, unload all pages and put the correct [`sbinstance`](SETUP.md#choosing-the-right-bot) on every shared-address URL before loading it. Serve the three folders together, reload the pages and compile the action from that same revision once in each bot. Follow the [installation checklist](INSTALLATION-CHECK.md) separately for each. Authentication (TIM-04) stays deferred. Production deployment, physical input checks, Galatine placement and visual sign-off remain open.

## NFC and Galatine

These observations predate the sprint changes. See [installation checks](INSTALLATION-CHECK.md) for the rehearsal results and the checks to repeat on each live setup.

| Surface | Observed | What remains unverified |
| --- | --- | --- |
| NFC Streamer.bot 1.0.7 | Running for NewbieFightClub (NFC). One enabled `Timbre Push`. Its saved C# matches the [July action](https://github.com/FlashGalatine/timbre-visualizer/blob/ee5c34abb83c51513a96f3c398c84fcb1ade859a/actions/timbre-push.cs) after line-ending and outer whitespace normalization. All 11 sampled HTTP files matched this release byte for byte, including all three overlay pages, the dock, shared scripts and the Rose and Sunburst factories. | Compile the current action in this bot. Confirm that a dock edit reaches the intended sources and that a fresh page receives the saved result. |
| Galatine Streamer.bot 1.0.7 | Closed during inspection. The saved action matches [the release](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/actions/timbre-push.cs) under the same comparison. | Verify the running instance, files served, compilation, delivery and restart independently. |
| Both bots | Each save has one enabled C# step in a dedicated blocking queue and a parseable `timbre.config` with all 18 required keys, including `micProcessing`. The three runtime maps (`timbre-overlay`, `timbre-shared`, `timbre-control`) point to the same checkout. Neither has the setup-only `timbre-spike` map. | Check the target before changing any files. Develop in a separate worktree. Repeat the [microphone check](SETUP.md#3-cef-mic-check-do-this-once) if setup needs verification. |
| NFC in OBS 33.0.3 | Four browser inputs use the 1440 × 1080 page. AudioWave follows the dock in the Glitch Tuber group. TEST has Rose and Sunburst pinned at 1440 × 1080 and one unpinned source sized 1920 × 1080. All four were inactive and not showing. Three pages remained loaded. | Check visibility, capture and the picture separately. The 4:3 page centered with 240 px on either side in a simulated 1920 × 1080 source. Confirm the framing before resizing anything. |
| Galatine in OBS | The saved Galatine-named collection contains no Timbre input. A separate collection has an unpinned 1440 × 1080 Background Visualizer. No Timbre dock appeared in the inspected settings or running browser targets. | Confirm the intended OBS profile, scene collection and dock together. The background source cannot be assigned to Galatine by elimination. No Galatine profile or collection was activated. |

NFC’s running action list matched its save. The two installations share the same local endpoints and Push action ID. A port, URL pin or action ID alone cannot identify the connected bot. Both bots logged broadcasts on 30 December. That confirms attempts only. The NFC StreamKit broadcast files and scripts had no direct Timbre reference. OBS loads the pages directly.

Since [v1.0.226](../CHANGELOG.md#10226--2026-11-23), [source addresses](SETUP.md#several-visualizers-in-one-scene) can pin individual settings. Unspecified settings follow the dock. The microphone device and processing always follow the connected bot. The two TEST pins cover the look, including gain.

Keep the previous decision to defer replacing NFC’s action until that installation needs Timbre. Include direct TEST use in that decision. Rehearse the upgrade first.

## November reconciliation

The [22 November baseline](https://github.com/FlashGalatine/timbre-visualizer/commit/a07624be3c626e8bf180b79e4bdc350544ca03dd) had 20 resolved and 47 open findings. By 31 December another 43 had been addressed or retired with the old code. **63 of 67 were resolved at repository scope before Sprint 12.** Sprints 14, 15 and 17 cover TIM-29, TIM-05 and O-09 respectively. TIM-04 remains deferred. Installation and visual checks are tracked separately.

Of the 312 commits since that review, 285 landed after [PR #12](https://github.com/FlashGalatine/timbre-visualizer/pull/12). The comparison includes the later audio work, pinned sources and seasonal rebuilds.

The count includes 32 October findings (TIM) and 35 November defects (D), optimizations (O) and refactors (R). TIM-10 was a positive check and TIM-13 and TIM-23 were refuted. Seventeen October entries survive only as titles. The dispositions below use the November recheck, merged changes and current tests. They do not reconstruct missing evidence.

| Disposition | Finding IDs | Evidence or limit |
| --- | --- | --- |
| Already fixed by 22 November | TIM-20, D-01, D-02, D-03, D-04, D-11, D-12, D-13 | Page instructions and seven effect corrections. Several implementations were subsequently replaced. |
| Already retired by 22 November | TIM-16, TIM-32, TIM-33, TIM-34, D-05, D-15, D-16, D-18, D-19, O-04, O-08, R-01 | The WebGL rebuilds share one renderer per page and dispose scenes. The old model loader and duplicated ribbon implementations are gone. |
| Sprints 0–2, PRs [#4](https://github.com/FlashGalatine/timbre-visualizer/pull/4), [#5](https://github.com/FlashGalatine/timbre-visualizer/pull/5) and [#6](https://github.com/FlashGalatine/timbre-visualizer/pull/6) | TIM-03, TIM-07, TIM-35, R-04, TIM-01, TIM-02, TIM-12, TIM-30 | Blocking queue guidance, test and mock coverage, serialized sends, port checks and reconnect backoff. Each joining page still requests replay. |
| Sprint 3, PR [#7](https://github.com/FlashGalatine/timbre-visualizer/pull/7) | TIM-08, TIM-09, TIM-11, TIM-18, TIM-28 | The dock retains edits, reports action errors and unloads its sandboxed preview. The first replay deadline remains a separate problem under TIM-29. |
| Sprints 4–5, PRs [#8](https://github.com/FlashGalatine/timbre-visualizer/pull/8)–[#9](https://github.com/FlashGalatine/timbre-visualizer/pull/9) | TIM-06, TIM-15, TIM-19, D-09, O-06, R-03, TIM-14 | Config sanitization, no redundant canvas clears, offline styling hook, shader clocks and capture cleanup. A replay leaves a working effect intact. |
| Sprint 6, PR [#10](https://github.com/FlashGalatine/timbre-visualizer/pull/10) | D-06, D-14, D-20, O-01, O-02, O-03, O-07, R-05 | Timing, spectrogram, symmetry and draw-cost work. Chladni’s proposed upload optimization cost as much as it saved. O-09 was left out. |
| Sprint 9, PR [#11](https://github.com/FlashGalatine/timbre-visualizer/pull/11) | TIM-26, TIM-31 | The current action requires full updates and reports errors with fixed messages. Older saved configurations still replay. NFC has an installation gap. |
| Sprint 11, PR [#12](https://github.com/FlashGalatine/timbre-visualizer/pull/12) | TIM-17, TIM-21, TIM-22, TIM-24, TIM-25, TIM-27 | Counts, notices, repository history, ignores and reset guidance. See [the Sprint 18 walkthrough](ACCEPTANCE.md#clean-setup) for the clean setup check (11.8). |
| Sprint 7 and follow-ups, PRs [#13](https://github.com/FlashGalatine/timbre-visualizer/pull/13), [#14](https://github.com/FlashGalatine/timbre-visualizer/pull/14), [#15](https://github.com/FlashGalatine/timbre-visualizer/pull/15), [#16](https://github.com/FlashGalatine/timbre-visualizer/pull/16) and [#18](https://github.com/FlashGalatine/timbre-visualizer/pull/18) | D-07, D-08, R-02 | The revised sampler and optional raw capture shipped. The Rose experiment in [#17](https://github.com/FlashGalatine/timbre-visualizer/pull/17) closed unmerged. |
| Sprint 8 skipped as decided | D-10, D-17, O-05, O-10 | The remaining ten seasonal 2D implementations were replaced in 1.0.235–1.0.484. All 18 seasonal effects are scenes. |

Preserve the [audio changes](../CHANGELOG.md#10194--2026-11-23). The sampler supplies 32 log bands and shared measurements while retaining the short-window slices and level calculation for effects tuned to them. Processing defaults on. Chladni and Phosphor use the new bands, Ink and Metaball gained pitch cues, and Rose, Birds, Shards, Sunburst and the Christmas tree retain their chosen responses. Do not apply a blanket remap. [Heartbeat research](https://github.com/FlashGalatine/timbre-visualizer/issues/2) stays separate.

## Open work

**The 31 December audit identified ten items for action or decision.** TIM-36 through TIM-42 were new. This section preserves the original findings and acceptance criteria. See [implementation status](#implementation-status) for results and TIM-43, found during rehearsal. P1 covers wrong output, settings or delivery. P2 covers tooling, measurement and test reliability. Sprint 12 stabilizes the tests used to verify the P1 fixes. The numbering continues the original plan.

| ID | Priority | Finding | Sprint |
| --- | --- | --- | --- |
| TIM-40 | P2 | The Node mock and tests lock an affected version of `ws`. | 12 |
| TIM-41 | P2 | The Jelly stillness assertion fails intermittently across two browsers. | 12 |
| TIM-37 | P1 | A failed activation can leave the requested name selected with nothing to draw. Replaying it does not retry. | 13 |
| TIM-38 | P1 | A rejected or unanswered subscription still triggers sync. The dock can report connected. | 14 |
| TIM-29 | P1 | The initial wait reduces the startup race, but a delayed replay still lets an edit send defaults over other settings. | 14 |
| TIM-39 | P1 | A page at a reused endpoint can take the next bot’s settings or send it edits held for the first bot. | 14 |
| TIM-05 | P1 | The current structure check leaves gaps in JSON validation and the size limit on replay. | 15 |
| TIM-36 | P1 | NFC’s action predates full-update checks and standardized error responses. Both installations still need independent acceptance. | 16 |
| O-09 | P2 | All pages load every effect. Measure cold start and sustained multi-source cost before deciding on lazy loading. | 17 |
| TIM-42 | P2 | The seasonal checklist is stale. Christmas tree regression coverage still needs reconciliation. | 18 |
| TIM-04 | P1 · Deferred | Coordinate Streamer.bot authentication across the plugin family. | 10 |

### 12 · Establish a reliable baseline

On 31 December, the unmodified test suites ran on Windows with Node 22.24.0, npm 11.7.0 and the release lockfile. The mock used isolated ports.

| Check | Result | Scope |
| --- | --- | --- |
| `npm run verify` | 2,238/2,238 passed | Node and mock tests |
| `npm run verify:cs` | 93/93 passed | C# compiled with the test stand-in |
| `npm run verify:render` | **1,452/1,453 passed** | Browser with synthetic media. Only Jelly’s stillness check failed. |

All 30 scene reselections passed, as did texture cleanup across all 900 ordered scene pairs. The dock preview opened, captured synthetic audio, unloaded on close and reopened. These checks do not establish OBS capacity or real-device behavior.

- **Update the test dependency.** Both full and production-only npm audits flagged `ws` 8.21.0, the direct dependency used by the mock and tests. Its five high-severity advisories cover [automatic pongs](https://github.com/advisories/GHSA-37g9-w4hg-h9qr), [retained buffers](https://github.com/advisories/GHSA-rx28-c24h-x234), [parser errors](https://github.com/advisories/GHSA-w7p6-25gg-jppr), [decompression](https://github.com/advisories/GHSA-8862-65x6-997w) and [event loop blocking](https://github.com/advisories/GHSA-25qv-j4h4-x525). Both audits were clean with 8.23.4 in a disposable copy. The browser pages use native WebSockets. Raise the minimum and lock a reviewed 8.x version at least as new as 8.23.4. Test fresh and existing installs and rerun both audits.
- **Investigate the intermittent failure.** With mic and idle animation off, [Jelly’s check](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/verify-render.mjs#L4152) counted 13 changed channel values, each off by one. The allowance is eight. Repeating the unchanged check on three fresh pages per browser failed 2/12 times in Chrome and 1/12 in Edge. The clock stayed at zero. In a separate diagnostic run, all 45 paired reads of the same frame agreed, but the failure did not recur. Capture renderer, frame buffers and scene state on a failing run. Keep a deliberate movement test and explain any tolerance change before adopting it.
- **To finish this sprint**, run `npm run verify`, `npm run verify:cs` and `npm run verify:render` on Windows with isolated mock ports. Require actual assertions, no skips and a repeatable result. Keep the mock off live bot ports. Carry these checks through later sprints.

### 13 · Retry an effect that failed to start

[The selector](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/overlay/core.js#L243) stops the old effect and records the requested name before the replacement is ready. Both the name check and [the config shortcut](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/overlay/core.js#L336) can then suppress a retry. [The scene kit](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/overlay/scene-kit.js#L760) can also return a wrapper with no working scene.

In an isolated one-time constructor failure, two identical deliveries produced **one attempt and zero draws**. Switching away and back restored drawing. Missing factories, a throwing `start()` and an injected scene build failure also failed to restart on replay. Changing the dock’s effect could not dislodge a failed URL pin. These are simulated failures of shared code. No specific shipped effect or physical GPU was shown to fail at startup.

- Commit the active name and applied settings only after successful activation. Make a failed scene observable, release partial resources once and avoid drawing a half-started object. Keep the last good picture where possible or provide a recoverable fallback. Avoid retries on every frame.
- **To verify recovery**, restore each missing or failing dependency and replay the same effective config. Require a second attempt and a drawn frame on both pinned and unpinned pages. Include cold start, lost and restored WebGL contexts, missing WebGL, a null scene and 2D ↔ 3D transitions. A duplicate after success must preserve canvas history and avoid a second construction. Compare scene, texture, geometry and program counts over repeated switches.

### 14 · Keep changes with their intended bot

The [transport](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/shared/panel-client-sb.js) and [dock](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/control/control.html) ran against simulated bot connections in Edge. No production action was sent. Define how an empty cache and the intended instance will be identified in the [message format](EFFECTS.md#wire-format-for-driving-timbre-from-elsewhere) before changing the client. Coordinate with Sprint 15.

- **Wait for subscription confirmation.** The dock requested sync after explicit refusal and after about 400 ms of silence. Require successful subscription before sync or writes, display failure in the dock and retry with backoff. A `DoAction` receipt confirms queueing only.
- **Keep edits until the saved settings arrive.** With a replay delayed to 1.9 s, changing only Gain sent a full snapshot after about 1.12 s with the default effect and processing. Distinguish an explicitly empty cache from a slow or missing reply. Preserve the edit and merge it over the right snapshot. Test empty, delayed, error and stale replies plus a second source joining mid-edit.
- **Keep edits with their original bot.** An offline Gain change made for A was sent to B on reconnect. The unpinned source switched from Matrix to Waveform. Rose and Sunburst kept their looks, but all three accepted B’s processing setting. Bind pending edits and incoming settings to the intended instance. Test whether the instance identifier is distinct on both installations and stable across restarts. Consider separate endpoints if it is unreliable. A URL look pin cannot identify a bot or authenticate a client.
- **To verify isolation**, simulate A → B → A with distinguishable states, failed or missing identity, delayed replies and an open preview. Reject wrong-instance syncs, writes and microphone changes. Preserve legitimate same-bot offline edits, including an edit made before initial replay. Document the behavior for older actions that cannot signal an empty cache. Keep writes on hold when the result is ambiguous.

### 15 · Validate saves and replay together

An offline harness compiled both matched action revisions against [a stand-in for Streamer.bot](../tools/cs/CphStub.cs). Each ran 23 cases, including fresh state, save, simulated restart, older settings, failure and recovery.

**Valid edits worked with both revisions in isolation.** A separate Chrome trial routed changes to effect, gain and processing from the dock through each compiled action. The original page, a second page and a fresh page after simulated restart all drew pixels with the expected settings. This used synthetic settings and a simulated connection. It leaves the actual bot compiler, queue and OBS delivery unverified.

| Case | July action on disk at NFC | 1.0.484 action on disk at Galatine |
| --- | --- | --- |
| Empty cache on initial sync | No broadcast | No broadcast |
| Full save and simulated restart | Saved and replayed | Saved and replayed |
| New partial update or missing `micProcessing` | Replaced saved state | Refused, prior state retained |
| Valid older cache lacking `micProcessing` | Replayed | Replayed |
| Structurally broken cache | Broadcast unreadable text | Reported `bad-cache` |
| Failed write | Returned exception detail | Returned a fixed error and code |
| Three documented invalid JSON cases | Saved and replayed unreadable output | Same result |
| 65,536 UTF-16 units | Saved and replayed | Saved and replayed |
| 65,537 UTF-16 units | Accepted on write and replay | Rejected on write, replayed from cache |

Require one valid JSON object and a consistent size bound before saving or replaying. Keep all 18 current top-level keys mandatory on **new writes**. Preserve compatible older reads, default missing processing to on, and keep range checks in [the shared config](../shared/viz-config.js). Refuse an invalid cache without deleting it. Keep diagnostic detail local and allow the next valid save to recover.

**To verify compatibility**, update the [shared case table](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/tools/cs/push-cases.json), mock and compiled action together. Change the three known-gap expectations to rejection. Check both sides of the 65,536-unit boundary, Unicode, older caches, error codes, unchanged prior state on refusal and successful recovery. Keep the default Streamer.bot reference set. Bundle any required protocol changes into one compatible re-paste.

### 16 · Reconcile each installation

After Sprints 13–15, use [the update order](SETUP.md#updating) and the [off-air checklist](#off-air-acceptance). Test in disposable copies first. Recheck the installed revision before replacing anything. If NFC needs Timbre sooner, rehearse the current released action and document the remaining TIM-05 limitation. Keep each bot’s own settings. Updating a checkout cannot replace embedded C#.

### 17 · Measure OBS capacity before changing how effects load

Use [issue #19](https://github.com/FlashGalatine/timbre-visualizer/issues/19) to measure OBS capacity off air. Each page size loads 90 external scripts, including 52 factories. Each loaded overlay can also open its own microphone and audio context. Script count alone cannot predict steady frame time.

Two isolated checks establish a starting point for comparison.

- Over 12 Matrix → Rose → Waveform → Sunburst cycles, each 3D scene returned to the same geometry, texture and program counts.
- The three TEST pages ran separately in Edge and together in Chrome. In the combined run, each page recovered one synthetic track and one audio context about 10 seconds after simulated device loss. Changing processing left the counts at one per page. Explicitly stopping capture reduced both counts to zero. OBS performance and hidden-source capture remain unmeasured.

Agree on the target frame rate and acceptable lag before the OBS trial.

1. Start with no Timbre source. Run separate series for pinned 2D, pinned WebGL and the actual TEST mix. Add one source at a time through the first failing combination. Repeat with the dock preview open and closed. Compare 300 × 220, 1440 × 1080 and 1920 × 1080 pages, logging the OBS source dimensions independently.
2. Record machine, CPU, GPU, OBS and browser versions, target frame rate, effects, pins, visibility, shutdown and refresh settings, microphone state and elapsed time. Separate cold load and first useful frame from steady frame time, missed frames due to rendering lag, CPU, GPU and memory. Include hide/show, switching, a sustained run and recovery after unloading.
3. Publish the last passing and first failing combinations for that machine. Identify the largest cost before recommending any change. Keep the lazy-loading decision with the maintainer.
4. Test a long Matrix address through Streamer.bot and the OBS URL field. With 4,096 copies of a single Han character in the message, the dock helper produced addresses over 37,500 characters on all three sizes. It warned about length and the local parser recovered the text. Verify the full address and visible message survive an OBS save and restart.

### 18 · Finish the remaining test and documentation work

Reconcile [issue #3](https://github.com/FlashGalatine/timbre-visualizer/issues/3) against [the registry](../shared/viz-config.js) and [the Christmas Tree work log](superpowers/plans/2026-11-23-christmas-tree-scene.md). The seasonal rebuilds and package count have landed. All 52 effects are registered, with 22 Canvas 2D and 30 WebGL effects.

- Complete the 65 deliberate changes to the scene and shaders. Record how many changes the tests caught and which ones slipped through. Cover tier and snow rotation, lighting, palette conversion, lean and beats with the microphone off. Keep the recorded visual limitations separate.
- [The texture check](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/verify-render.mjs#L10207) requires at least two live textures and zero left on exit. An isolated run measured six live and zero left after each of 30 preceding scenes in both Chrome and Edge. Confirm the expected minimum across supported renderers before changing the assertion.
- Update the issue by checklist item once verified. Neither this clone nor the remote listed `feat/christmas-tree`, and this clone had no matching worktree. There was no branch cleanup to perform here.

Repeat the README and setup walkthrough from a clean folder after the delivery changes. Record versions, tested profile and collection, results and any outstanding operator sign-off.

### Release and deferred decisions

Use the existing stacked PR process with maintainer merge commits and one tagged release per implementation sprint. Take the patch number from `git rev-list --count HEAD` immediately before the release commit. Keep published tags fixed. The maintainer deferred Sprint 10 with the related work in Tally, Zipper and Fortuna (TAL-20, ZIP-23 and FOR-14). Profile selection cannot replace authentication.

## Off-air acceptance

Run this independently for NFC and Galatine. Record **pass, fail or untested** for each step. The original audit used read-only inspection and synthetic media. The later rehearsals compiled the action and ran OBS in isolated copies. They leave the installed actions, physical microphones and live scene placement unverified.

1. **Prepare.** Confirm outputs are idle. Record the bot, OBS profile, collection, program and preview state. Preserve the previous folders, mappings, action, queue, settings, dock and source definitions privately. Use a temporary preview and keep program unchanged.
2. **Install pages first.** Verify all three mappings and the actual files served. Reload the dock and refresh every intended overlay before replacing an older action. Re-paste only if required, compile the selected `Timbre Push` in its own blocking queue and save. Verify the target again before repeating on the second bot.
3. **Prove delivery.** Change the effect, gain and processing. Check the matching echo, a second source joining during an edit, refresh and a cold restart. Require the expected saved settings and visible pixels. In the disposable setup, check empty and damaged caches, a partial update, a failed save, recovery and two-way handoff with different settings. Verify refusals preserve the last good snapshot. Require isolation between the two bots.
4. **Check the picture and sound input.** Confirm AudioWave in its parent group, the TEST trio and the intended Galatine placement separately. Compare pins with a dock-driven source. Verify the chosen non-default mic on both large pages, processing on and off, denied permission, device loss and return, preview open/close, hide/show and unload. Confirm the final track and context are released on shutdown. Track visual acceptance by effect across all 52. Reuse documented approvals and flag unreviewed 2D effects, scene transitions and audio responses.
5. **Restore.** Remove temporary sources and restore the prior program, preview and profile selections. If a check fails, revert the affected pages and action together, restore that bot’s own settings and queue, reload and verify the prior picture. Keep failed or untested combinations out of the accepted list.
