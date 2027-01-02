# Timbre remediation plan

**1 January 2027 · Off-air follow-up.** [Glow Boost](#fireflies-on-small-sources) improved Fireflies visibility in NFC’s Widget Dump. Both installations passed the [technical framing checks](ACCEPTANCE.md#framing-and-fireflies). [Intermittent OBS render skips](ACCEPTANCE.md#obs-render-skips) remain open. They also occurred with Timbre unloaded. We restored NFC as the running bot and stopped Galatine.

NFC and Galatine passed the [original deployment checks](ACCEPTANCE.md#installed-checks) on [main at bbcace3](https://github.com/FlashGalatine/timbre-visualizer/commit/bbcace3f24086e0074de49b7ac95ed87dab64677) after PRs #20–#27 merged. That revision includes the review fixes after v1.0.500. [PR #28](https://github.com/FlashGalatine/timbre-visualizer/pull/28) recorded the deployment before the Fireflies change.

- [Implementation status](#implementation-status) maps the sprint tags and later fixes to the files they changed.
- [NFC and Galatine](#nfc-and-galatine) records what changed in Streamer.bot and OBS and how to switch bots.
- [Open work](#open-work) separates pending decisions from the original findings and sprint criteria.
- [Off-air acceptance](#off-air-acceptance) covers repeat checks, monitoring and rollback.

## Implementation status

The [31 December audit](https://github.com/FlashGalatine/timbre-visualizer/blob/990f5089c25eb988ec5a694609fc4c80e839b8a9/docs/REMEDIATION-PLAN.md) used [20bbb60](https://github.com/FlashGalatine/timbre-visualizer/commit/20bbb600d0b6b06b9950beaea3ccddcb3c69272c), which matched [v1.0.484](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.484). The table shows the scope of each change. Both installations received all three runtime folders and the C# action from the merged revision.

| Sprint | Source | Result | Update scope |
| --- | --- | --- | --- |
| 12 · TIM-40, TIM-41 | [v1.0.488](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.488) | Updated `ws` and checked new and existing installs. Jelly’s stillness test allows bounded one-level changes and must still detect a moving frame. | Test checkout only. |
| 13 · TIM-37 | [v1.0.490](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.490) | Failed activation can retry the same look, including a pin. The scene kit cleans up failed builds. | Refresh `overlay`. |
| 14 · TIM-29, TIM-38, TIM-39 | [v1.0.492](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.492) | Confirm the subscription, bind to the expected name and ID and wait for saved settings or explicit absence before sending edits. | Update all three folders. Use [`sbinstance`](SETUP.md#choosing-the-right-bot) on every shared endpoint. |
| 15 · TIM-05 | [v1.0.494](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.494) | Validate the entire JSON object and the size on save and replay. Require all keys for writes, accept older reads and preserve damaged values. | Refresh pages first, then [re-paste and compile the action](SETUP.md#updating) once in its blocking queue. |
| 16 · TIM-36, TIM-43 | [v1.0.496](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.496) | Both [disposable installations](INSTALLATION-CHECK.md#sprint-16-rehearsal) passed. Chromium sometimes ignored the selected microphone. The overlay now requests the exact listed input and checks again after permission or reconnection. | Refresh `overlay`. See [installed results](ACCEPTANCE.md#installed-checks). |
| 17 · O-09 | [v1.0.498](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.498) | [OBS measurements](OBS-CAPACITY.md) separate startup, source draw rate and compositor lag. The dock warns about long URLs. [A short Matrix pin](SETUP.md#long-matrix-messages) kept all 4,096 message characters through restart. | Refresh `control`. The maintainer will decide whether to change loading. |
| 18 · TIM-42, 11.8 | [v1.0.500](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.500) | [Christmas Tree mutations](superpowers/plans/2026-11-23-christmas-tree-scene.md#scene-and-shader-mutations), [seasonal checklist and clean setup](ACCEPTANCE.md) recorded. | Tests and documentation only. |

### Review after v1.0.500

The follow-up commits on [PR #27](https://github.com/FlashGalatine/timbre-visualizer/pull/27) are newer than the tags above. They change all three runtime folders, the C# action and the installation check.

- Pending dock saves stay visible until confirmed. A recovered empty read clears a transient error. A named source retries a lost read even without an open dock.
- The preview and copied source use the dock's effective local port. Refreshed pages avoid the old transport cache and guard microphone startup during partial updates.
- The [broadcast format](EFFECTS.md#wire-format-for-driving-timbre-from-elsewhere) preserves literal dates and supports settings beyond the bot's JSON broadcast limits.
- Missing factories no longer clear the working canvas on a resize. Failed pins retry on empty replay, scene cleanup continues after a disposal error and a returning microphone ID takes priority over an identical label.

The [clean rehearsals on 1 January](ACCEPTANCE.md#review-on-1-january-2027) cover both profiles, including three switches on a shared endpoint, all 52 effects and Matrix message recovery after restart. At the original deployment revision, the isolated Windows checks passed for Node (2,339/2,339), C# (184/184) and browser rendering with synthetic input (1,508/1,508).

## NFC and Galatine

**TIM-36 · Installation checks passed on 1 January 2027.** We tested each Streamer.bot 1.0.7 installation independently. The [pre-deployment inventory](https://github.com/FlashGalatine/timbre-visualizer/blob/bbcace3f24086e0074de49b7ac95ed87dab64677/docs/REMEDIATION-PLAN.md#nfc-and-galatine) records the old actions and OBS inputs. We backed up both installations before the update and took a second snapshot with both bots closed. We replaced only the embedded C# in each existing `Timbre Push` step. Both bots kept their action and step IDs, dedicated blocking queues, HTTP mappings and saved settings.

| Installation | Streamer.bot upgrade | OBS 33.0.3 placement |
| --- | --- | --- |
| NFC | Replaced the [July action](https://github.com/FlashGalatine/timbre-visualizer/blob/ee5c34abb83c51513a96f3c398c84fcb1ade859a/actions/timbre-push.cs). | All four input URLs now name NFC. AudioWave follows the dock in the Glitch Tuber group. TEST keeps its Rose and Sunburst pins and a follower with a 1440 × 1080 page in a 1920 × 1080 source. We enabled **Shutdown source when not visible** on all three TEST inputs. AudioWave already had it enabled. |
| Galatine | Replaced the [v1.0.484 action](https://github.com/FlashGalatine/timbre-visualizer/blob/20bbb600d0b6b06b9950beaea3ccddcb3c69272c/actions/timbre-push.cs). Its older saved configuration still replays. | Added a dedicated collection with one locked 1920 × 1080 follower bound to Galatine. OBS listed the collection. The existing Background Visualizer and other collections were left alone. |

**Before switching bots**, finish pending edits, close the control page and its preview, then switch Studio preview away from all Timbre inputs. Hiding the group or source alone can leave the page and microphone active. Verify capture has stopped and wait for the current bot to exit before starting the other. Verify the new bot and its `Timbre Push` before reopening pages. Confirm the picture and input levels in preview.

The bots share the same local endpoints, instance ID and action ID. Their names differ. Set [`sbinstance`](SETUP.md#choosing-the-right-bot) on every source and control URL. [Look pins](SETUP.md#several-visualizers-in-one-scene) cover individual settings such as gain. The microphone and processing always follow the selected bot.

Both installations serve `overlay`, `shared` and `control` from one checkout through `timbre-overlay`, `timbre-shared` and `timbre-control`. Neither uses the setup-only `timbre-spike` map. Develop in a separate worktree. For future updates, follow the [installation checklist](INSTALLATION-CHECK.md) on each bot and verify the [OBS and monitoring results](ACCEPTANCE.md#installed-checks) separately.

### Fireflies on small sources

The framing review put both NFC group placements inside the canvas and set the WebGL camera size to 90% on each bot. Fireflies uses Canvas 2D, so camera size cannot make its dots easier to see. In Widget Dump, scaling and filtering left few visible dots. Increasing Density to 100 still left a blank frame. We kept Density at 50 and added [Glow Boost](EFFECTS.md#fireflies-swarm-timbreswarm). It brightens the dots and flashes, then tapers the extra light near the edges. Flight and startle sensitivity stay the same.

The off-air check used the change on top of [47d292c](https://github.com/FlashGalatine/timbre-visualizer/commit/47d292cd150404ee10fad0eb41b2d804fb05ce26). Only [the Fireflies renderer](../overlay/factories/fireflies.js) and [shared settings](../shared/viz-config.js) changed in the served files. The existing dock builds the slider from those settings. Both installed `Timbre Push` actions and queues stayed unchanged.

With Glow Boost included, the isolated Windows checks passed for Node (2,341/2,341), C# (184/184) and browser rendering (1,509/1,509).

- **NFC.** We appended `&fireflies.glowBoost=80` to AudioWave’s existing URL. Widget Dump and Desktop share the input. Both still follow the dock’s effect selection. Speech samples with at least three distinct glows rose from 12 to 116 of 120 in Widget Dump and from 14 to 118 of 120 on Desktop.
- **Galatine.** Its follower kept the default of 0. The installed OBS collection was unchanged. Older saved settings also default to 0.
- **Rollback.** To return both NFC placements to the dock’s value, remove only `fireflies.glowBoost`, keep `sbinstance` and refresh the source off air. A dock value of 0 restores the original appearance. Recheck both placements and the other bot after a shared page update.

## November reconciliation

The [22 November baseline](https://github.com/FlashGalatine/timbre-visualizer/commit/a07624be3c626e8bf180b79e4bdc350544ca03dd) had 20 resolved and 47 open findings. By 31 December another 43 had been addressed or retired with the old code. **63 of 67 were resolved at repository scope before Sprint 12.** Sprints 14, 15 and 17 cover TIM-29, TIM-05 and O-09 respectively. TIM-04 remains deferred. Installation and visual checks are tracked separately.

Of the 312 commits since that review, 285 landed after [PR #12](https://github.com/FlashGalatine/timbre-visualizer/pull/12). The comparison includes the later audio work, pinned sources and seasonal rebuilds.

The count includes 32 October findings (TIM) and 35 November defects (D), optimizations (O) and refactors (R). TIM-10 was a positive check and TIM-13 and TIM-23 were refuted. Seventeen October entries survive only as titles. The dispositions below use the November recheck, merged changes and current tests. They do not reconstruct missing evidence.

| Disposition | Finding IDs | Evidence or limit |
| --- | --- | --- |
| Already fixed by 22 November | TIM-20, D-01, D-02, D-03, D-04, D-11, D-12, D-13 | Page instructions and seven effect corrections. Several implementations were subsequently replaced. |
| Already retired by 22 November | TIM-16, TIM-32, TIM-33, TIM-34, D-05, D-15, D-16, D-18, D-19, O-04, O-08, R-01 | The WebGL rebuilds share one renderer per page and dispose scenes. The old model loader and duplicated ribbon implementations are gone. |
| Sprints 0–2, PRs [#4](https://github.com/FlashGalatine/timbre-visualizer/pull/4), [#5](https://github.com/FlashGalatine/timbre-visualizer/pull/5) and [#6](https://github.com/FlashGalatine/timbre-visualizer/pull/6) | TIM-03, TIM-07, TIM-35, R-04, TIM-01, TIM-02, TIM-12, TIM-30 | Blocking queue guidance, test and mock coverage, serialized sends, port checks and reconnect backoff. Each joining page still requests replay. |
| Sprint 3, PR [#7](https://github.com/FlashGalatine/timbre-visualizer/pull/7) | TIM-08, TIM-09, TIM-11, TIM-18, TIM-28 | The dock retains edits, reports action errors and unloads its sandboxed preview. Sprint 14 addressed the first replay deadline under TIM-29. |
| Sprints 4–5, PRs [#8](https://github.com/FlashGalatine/timbre-visualizer/pull/8)–[#9](https://github.com/FlashGalatine/timbre-visualizer/pull/9) | TIM-06, TIM-15, TIM-19, D-09, O-06, R-03, TIM-14 | Config sanitization, no redundant canvas clears, offline styling hook, shader clocks and capture cleanup. A replay leaves a working effect intact. |
| Sprint 6, PR [#10](https://github.com/FlashGalatine/timbre-visualizer/pull/10) | D-06, D-14, D-20, O-01, O-02, O-03, O-07, R-05 | Timing, spectrogram, symmetry and draw-cost work. Chladni’s proposed upload optimization cost as much as it saved. O-09 was left out. |
| Sprint 9, PR [#11](https://github.com/FlashGalatine/timbre-visualizer/pull/11) | TIM-26, TIM-31 | The current action requires full updates and reports errors with fixed messages. Older saved configurations still replay. The [NFC upgrade](#nfc-and-galatine) brought the installed action up to date. |
| Sprint 11, PR [#12](https://github.com/FlashGalatine/timbre-visualizer/pull/12) | TIM-17, TIM-21, TIM-22, TIM-24, TIM-25, TIM-27 | Counts, notices, repository history, ignores and reset guidance. See [the Sprint 18 walkthrough](ACCEPTANCE.md#clean-setup) for the clean setup check (11.8). |
| Sprint 7 and follow-ups, PRs [#13](https://github.com/FlashGalatine/timbre-visualizer/pull/13), [#14](https://github.com/FlashGalatine/timbre-visualizer/pull/14), [#15](https://github.com/FlashGalatine/timbre-visualizer/pull/15), [#16](https://github.com/FlashGalatine/timbre-visualizer/pull/16) and [#18](https://github.com/FlashGalatine/timbre-visualizer/pull/18) | D-07, D-08, R-02 | The revised sampler and optional raw capture shipped. The Rose experiment in [#17](https://github.com/FlashGalatine/timbre-visualizer/pull/17) closed unmerged. |
| Sprint 8 skipped as decided | D-10, D-17, O-05, O-10 | The remaining ten seasonal 2D implementations were replaced in 1.0.235–1.0.484. All 18 seasonal effects are scenes. |

Preserve the [audio changes](../CHANGELOG.md#10194--2026-11-23). The sampler supplies 32 log bands and shared measurements while retaining the short-window slices and level calculation for effects tuned to them. Processing defaults on. Chladni and Phosphor use the new bands, Ink and Metaball gained pitch cues, and Rose, Birds, Shards, Sunburst and the Christmas tree retain their chosen responses. Do not apply a blanket remap. [Heartbeat research](https://github.com/FlashGalatine/timbre-visualizer/issues/2) stays separate.

## Open work

- **Operator review.** The technical checks covered all 52 effects on each installation with processing on and off. [Operator sign-off](ACCEPTANCE.md#effect-review) remains pending on both. Review contrast over the intended backgrounds and recheck NFC’s group with its sibling avatar available. That page returned HTTP 404 during the visibility check.
- **OBS render skips.** Neither installation repeated a skip on the same effect in both sweep orders. Small skips clustered near bursts of NVIDIA desktop process activity about 73 seconds apart. The [measurements](ACCEPTANCE.md#obs-render-skips) leave causation and the larger bursts unresolved. Repeat the unloaded baseline off air, then vary one desktop overlay or GPU monitoring feature at a time. Compare the activity and the OBS counter together. Keep application launches and updates separate from steady runs.
- **Maintainer decisions.** The [source capacity and lazy-loading decision](OBS-CAPACITY.md) remains with the maintainer under O-09. The single-preview checks do not establish a new source limit. Authentication (TIM-04) remains deferred. Choosing a bot by name does not authenticate it.

### Original findings and sprint criteria

**The 31 December audit identified ten items for action or decision.** TIM-36 through TIM-42 were new. See [implementation status](#implementation-status) for results and TIM-43, found during rehearsal. P1 covers wrong output, settings or delivery. P2 covers tooling, measurement and test reliability. Sprint 12 stabilizes the tests used to verify the P1 fixes. The numbering continues the original plan.

| ID | Priority | Finding on 31 December 2026 | Sprint |
| --- | --- | --- | --- |
| TIM-40 | P2 | The Node mock and tests lock an affected version of `ws`. | 12 |
| TIM-41 | P2 | The Jelly stillness assertion fails intermittently across two browsers. | 12 |
| TIM-37 | P1 | A failed activation can leave the requested name selected with nothing to draw. Replaying it does not retry. | 13 |
| TIM-38 | P1 | A rejected or unanswered subscription still triggers sync. The dock can report connected. | 14 |
| TIM-29 | P1 | The initial wait reduces the startup race, but a delayed replay still lets an edit send defaults over other settings. | 14 |
| TIM-39 | P1 | A page at a reused endpoint can take the next bot’s settings or send it edits held for the first bot. | 14 |
| TIM-05 | P1 | The current structure check leaves gaps in JSON validation and the size limit on replay. | 15 |
| TIM-36 | P1 | NFC’s action predated full-update checks and standardized error responses. Neither installation had been verified independently. | [16](#nfc-and-galatine) |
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

**Valid edits worked with both revisions in isolation.** A separate Chrome trial routed changes to effect, gain and processing from the dock through each compiled action. The original page, a second page and a fresh page after simulated restart all drew pixels with the expected settings. This used synthetic settings and a simulated connection. The later [installed checks](ACCEPTANCE.md#installed-checks) covered both real queues and OBS delivery.

| Case | July action (NFC before deployment) | 1.0.484 action (Galatine before deployment) |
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

After Sprints 13–15, [disposable rehearsals](INSTALLATION-CHECK.md) preceded the [two upgrades](#nfc-and-galatine). For future updates, recheck the installed revision, follow [the update order](SETUP.md#updating) and repeat the [off-air checklist](#off-air-acceptance). Keep each bot’s own settings. Updating a checkout cannot replace embedded C#.

### 17 · Measure OBS capacity before changing how effects load

Use [issue #19](https://github.com/FlashGalatine/timbre-visualizer/issues/19) to measure OBS capacity off air. Each page size loads 90 external scripts, including 52 factories. Each loaded overlay can also open its own microphone and audio context. Script count alone cannot predict steady frame time.

Two isolated checks establish a starting point for comparison.

- Over 12 Matrix → Rose → Waveform → Sunburst cycles, each 3D scene returned to the same geometry, texture and program counts.
- The three TEST pages ran separately in Edge and together in Chrome. In the combined run, each page recovered one synthetic track and one audio context about 10 seconds after simulated device loss. Changing processing left the counts at one per page. Explicitly stopping capture reduced both counts to zero. See the subsequent [OBS measurements](OBS-CAPACITY.md) and [capture checks](ACCEPTANCE.md#microphone-and-source-lifetime).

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

Repeat these steps independently for NFC and Galatine. Record **pass, fail or untested** for each step. Use the [1 January results](ACCEPTANCE.md#installed-checks) for comparison. Keep backups and identifying details private.

1. **Prepare.** Confirm all outputs are idle and keep them off throughout. Record the bot, OBS profile, collection, program, preview, transition, Studio Mode and mixer state. Back up the folders, mappings, action, queue, settings, dock and source definitions. Verify the backups. Use preview for picture checks.
2. **Install pages first.** Unload the pages and check `sbinstance` on each URL before reconnecting. Verify all three mappings and the actual files served. Reload the dock and refresh every intended overlay before replacing an older action. Re-paste only if required, compile the selected `Timbre Push` in its own blocking queue and save. Verify the target again before repeating on the second bot.
3. **Prove delivery.** Change the effect, gain and processing. Check the matching echo, a second source joining during an edit, refresh and a cold restart. Require the expected saved settings and visible pixels. In the disposable setup, check empty and damaged caches, a partial update, a failed save, recovery and two-way handoff with different settings. Verify refusals preserve the last good snapshot. Require isolation between the two bots.
4. **Check the picture and microphone.** Confirm AudioWave in its parent group, the TEST trio and the intended Galatine placement separately. Compare pins with a follower. Check actual levels on both large pages with default and explicit device selection and processing on and off. Test denial, loss, fallback and return with simulated input. Close the control preview, hide and show sources, switch preview away and confirm that all tracks end and audio contexts close. Record [effect reviews](ACCEPTANCE.md#effect-review) separately.
5. **Check local monitoring.** Follow the [isolated cue test](ACCEPTANCE.md#audible-monitoring) with all outputs idle. Keep the visualizers silent. Verify playback and physical pickup with monitoring on. Check that the cue disappears at both points with monitoring off before and after the test. Never feed the microphone back to the speakers.
6. **Check visibility and timing.** Compare [Fireflies](ACCEPTANCE.md#framing-and-fireflies) at the saved placement sizes with the same audio and filters. Check speech, peak response and the edges. Measure OBS with Timbre unloaded, then repeat the effects in both orders. Log setup, browser draw intervals and [OBS render skips](ACCEPTANCE.md#obs-render-skips) separately.
7. **Restore.** Remove temporary sources and restore the saved settings, services and OBS state. Recheck the original picture, mixer and idle outputs. If an upgrade fails, revert the affected pages and action together, restore that bot’s own queue and settings and recheck both bots sharing the pages. Keep failed or untested combinations out of the accepted list.
