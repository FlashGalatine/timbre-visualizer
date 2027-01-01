# Effect and setup checks

## Installed checks

**1 January 2027 · NFC and Galatine passed off air.** Both installations ran [main at bbcace3](https://github.com/FlashGalatine/timbre-visualizer/commit/bbcace3f24086e0074de49b7ac95ed87dab64677) with Streamer.bot 1.0.7 and OBS 33.0.3. This includes the review fixes after v1.0.500. The [remediation plan](REMEDIATION-PLAN.md#nfc-and-galatine) records the upgrades and the procedure for switching bots. The [clean setup](#clean-setup) below used separate, disposable installations.

Checksums verified the pre-deployment backups of both bots, the shared checkout, dependencies and OBS, plus a second snapshot of both bots after shutdown. We tested one bot at a time on the shared endpoint with the intended `sbinstance` on every URL. Each control page and its fold-out preview ran in a temporary OBS browser source. The permanent dock layout stayed unchanged.

| Installed check | NFC | Galatine |
| --- | --- | --- |
| Correct bot, `Timbre Push` compiled and executed in its blocking queue, HTTP files matched across all three maps | Pass · 96/96 files | Pass · 96/96 files |
| Edit, matching echo, second page joining mid-edit, visible update and refresh | Pass | Pass |
| Original `timbre.config` restored byte for byte and replayed after bot restart | Pass | Pass |
| Page bound to the other bot’s name | 0 deliveries | 0 deliveries |
| Refreshed OBS inputs with moving pixels and microphone activity | AudioWave and all three TEST inputs | Standalone 1920 × 1080 source in a temporary scene |
| Positive physical input readings across both large pages | 720/720 | 720/720 |
| Simulated input selection, processing change, loss with fallback, return, denial, retry and shutdown | 7 stages passed | 7 stages passed |

The control edit selected Winter Aurora, gain 137 and processing off. Both large pages received it. NFC’s Rose and Sunburst pins kept their looks and gain while following the processing change. Galatine’s older configuration gained seven per-effect defaults in memory only. In both wrong-bot tests the overlay stayed offline without opening the microphone and the control page refused to copy a source URL.

**Galatine placement.** The running OBS session listed the new collection and kept the original profile and collection selected. We recreated the installed source settings in a temporary scene for the physical checks. A separate portable OBS instance opened the exact collection with synthetic input and produced 15 distinct frames and 15 positive peaks. The installed file matched that tested copy by checksum.

### Microphone and source lifetime

On both bots the first microphone check showed `LISTENING` with no measured signal. OBS logged a device interruption and recovery. After recovery we saw 90 positive RMS readings per mode on both the 1440 × 1080 and 1920 × 1080 pages. We used the default input, selected the same physical microphone by ID, disabled processing, then restored the default with processing on. Frame counters advanced. On release all observed tracks ended and their audio contexts closed. The separate seven-stage test used simulated devices to exercise failure and recovery.

In Studio Mode, hiding the NFC group or Galatine source could leave the page and its microphone active while preview still referenced it. Switching preview to a scene without the source unloaded it. Reopening restored the picture. Check the meter for a signal at startup and confirm capture stops on unload, even with **Shutdown source when not visible** enabled.

### Audible monitoring

Timbre uses microphone input to draw and normally sends no sound to the mixer. A separate temporary browser source bound to each bot generated a 1,125 Hz cue. Preview alone produced silence. With outputs idle, we nested the original program scene inside a temporary active scene to preserve the picture. We placed the test sources off canvas. The cue stayed muted for program output and excluded from all six audio tracks. We enabled monitoring only for the three test pulses, with one control pulse before and one after. The microphone was never routed to the speakers.

| Observation | NFC | Galatine |
| --- | --- | --- |
| Pulses detected at speaker playback with monitoring on | 3/3 | 3/3 |
| Pulses picked up by the physical microphone through the temporary browser source | 3/3 | 3/3 |
| Control pulses detected with monitoring off at either measurement point | 0/2 | 0/2 |
| Primary visualizer checks with microphone activity | 58/58 | 58/58 |
| Normal visualizer meters in OBS | Silent across 435 events per input, four inputs | Silent across 423 events, one input |

Background playback complicated early readings. The 40 ms Windows microphone meter missed parts of the pattern. The browser analyser used a 341 ms window with processing disabled on the probe. It detected the first NFC pulse outside the timing window on the first attempt. An unchanged repeat passed. These results confirm local playback and acoustic pickup. They do not measure latency, speech quality, headphone balance or the audience mix.

**Restoration.** Streaming, recording and the virtual camera stayed off. OBS reported the replay buffer unavailable. No audio was saved. We removed the test sources, unloaded the pages and verified the original OBS program, preview, transition, Studio Mode, profile, collection, mixer and device settings. Both saved configurations matched their backups. NFC and its original helpers were running again and Galatine was stopped. Final framing and [operator sign-off for all 52 effects](#effect-review) remain open for each installation.

## Issue #3 reconciliation

[Issue #3](https://github.com/FlashGalatine/timbre-visualizer/issues/3) tracks work from the first Christmas Tree release. The current [registry](../shared/viz-config.js) and [package description](../package.json) agree on 52 effects. There are 22 Canvas 2D effects and 30 WebGL scenes. All 18 seasonal effects are now WebGL scenes.

| Item from the issue | Evidence |
| --- | --- |
| Christmas Tree scene and shader changes, totals and texture floor | [Test record](superpowers/plans/2026-11-23-christmas-tree-scene.md#scene-and-shader-mutations) |
| Old `feat/christmas-tree` cleanup | No matching local branch, worktree or remote branch was present at review. No deletion needed. |
| Halloween Jack | [1.0.235](../CHANGELOG.md#10235--2026-11-30) |
| Spring Blossoms | [1.0.252](../CHANGELOG.md#10252--2026-12-01) |
| Summer Tide | [1.0.268](../CHANGELOG.md#10268--2026-12-01) |
| Autumn Leaves | [1.0.326](../CHANGELOG.md#10326--2026-12-02) |
| New Year Fireworks | [1.0.372](../CHANGELOG.md#10372--2026-12-03) |
| Lunar New Year Lanterns | [1.0.406](../CHANGELOG.md#10406--2026-12-06) |
| Valentine's Hearts | [1.0.424](../CHANGELOG.md#10424--2026-12-07) |
| St Patrick's Shamrocks | [1.0.484](../CHANGELOG.md#10484--2026-12-08) |
| Easter Eggs | [1.0.484](../CHANGELOG.md#10484--2026-12-08) |
| Día de Muertos Calavera | [1.0.484](../CHANGELOG.md#10484--2026-12-08) |
| Description says 51 | Already corrected to 52. |
| Heartbeat input | Separate [issue #2](https://github.com/FlashGalatine/timbre-visualizer/issues/2). |

The Christmas Tree's original visual limitations remain. Top-tier baubles may brush the boughs below. Snow clumps fall through lower branches. Green lights and baubles can blend into the tree.

## Clean setup

On 31 December 2026 the [README](../README.md) and [setup guide](SETUP.md) were exercised from clean archives of [v1.0.498](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.498) on Windows. The tagged Sprint 18 release, v1.0.500, used the same pages and C#. The [installed revision](#installed-checks) also includes the later [review changes](REMEDIATION-PLAN.md#review-after-v10500).

**Mock.** An offline install from the npm cache used Node 22.24.0 and npm 11.7.0. The mock ran via `node mock-sb-server.mjs`, the `npm start` entry point, on the two example loopback ports in the README. The index opened one dock and all three pages in Chrome 159.0.8154.113 with a fake microphone. An empty reply enabled the first save. Waveform, gain and processing reached all three pages. The preview used the same bot and unloaded when closed. A copied address preserved the target, both ports and look. Reloading restored the saved settings. A test clipboard kept the system clipboard untouched.

**Streamer.bot and OBS.** NFC and Galatine each used a fresh Streamer.bot 1.0.7 folder and a temporary portable OBS 33.0.3 profile and collection, both called `TimbreTrial`. The two tests used the same ports in sequence. Each bot had one unmodified `Timbre Push` in a blocking queue. The test prepared the configuration in files, checked the saved settings and exercised the compiled action. Verify the menu steps on the target build.

| Step | NFC rehearsal | Galatine rehearsal |
| --- | --- | --- |
| Confirm the bot, four maps including the setup probe and 96 matching runtime files | Pass | Pass |
| Save from empty, receive a matching echo, join a second page mid-edit, refresh and replay after bot restart | Pass | Pass |
| Use a named dock, capture on both large pages, change processing and recover from input loss and denial in Chrome | Pass | Pass |
| Run two 800 × 600 mic probes at once, one with OBS audio control enabled. Check signal, labels and WebGL | Pass | Pass |
| Show the grouped source and the TEST mix of two pins and a follower. Close the preview, hide and reload sources, check released capture | Pass | Pass |
| Select a non-default input, change processing, simulate loss, return and permission denial in OBS | Pass | Pass |
| Hear a physical microphone, verify monitoring or accept the production placement | Untested | Untested |

The asset comparison ran before a synthetic media provider was added to the temporary pages. That provider allowed repeatable signals, device changes and errors. See [installed checks](#installed-checks) for physical input and local monitoring. For the separate check with shutdown **disabled**, see [the installation rehearsal](INSTALLATION-CHECK.md#sprint-16-rehearsal).

### Review on 1 January 2027

The [reviewed code](https://github.com/FlashGalatine/timbre-visualizer/commit/7d6dcf3518a1a7a4493571b1621a8bad442c1e3e) passed the mock walkthrough from a fresh archive. Chrome and Edge each passed all 43 focused checks for bot handoffs and effect activation. The [earlier fault tests](INSTALLATION-CHECK.md#follow-up-rehearsal-on-1-january-2027) used the same action.

The NFC and Galatine rehearsals each started with a fresh Streamer.bot 1.0.7 installation and only the reviewed `Timbre Push` action in a dedicated blocking queue. Both compiled the action and served 96 matching runtime files over HTTP before instrumentation. Both bots replayed their settings after restart. In three switches on one endpoint, the dock, open preview, pinned source and follower sent no requests to the wrong bot. Each offline edit reached only its intended bot on return.

| Portable OBS 33.0.3 check | NFC copy | Galatine copy |
| --- | --- | --- |
| Hidden TEST sources with shutdown off | 3 pages, each with a track and audio context | 3 pages, each with a track and audio context |
| Hidden TEST sources with shutdown on | All 3 unloaded | All 3 unloaded |
| Synthetic input, preview close, processing changes, loss, denial and recovery | Pass | Pass |
| 52 effects at three sizes with signal, advancing frames and lit pixels | 156/156 | 156/156 |
| Christmas Tree after each of 30 WebGL scenes at three sizes, six textures live and zero left on exit | 90/90 | 90/90 |

The dock warned on all six long [Matrix addresses](SETUP.md#long-matrix-messages). All exceeded 37,500 characters. Five requests returned HTTP 414 (URI Too Long) and the sixth connection reset. Pinning just the effect and mode left the 4,096-character message in each bot’s settings. All three sizes displayed the message with another effect selected in the dock, both before and after restarting Streamer.bot and OBS.

These rehearsals used synthetic input and temporary scenes. The [installed tests](#installed-checks) covered physical input and monitoring. The [effect review](#effect-review) tracks operator decisions separately.

## Summer Tide stillness

One full run passed 1,489 of 1,490 checks. With microphone and idle animation off, two frames differed from their predecessors in 79 and 66 individual channel values. All differences were one level. The old test allowed 64. The scene math matched exactly.

The same test failed in 5 of 168 focused Chrome and Edge trials across v1.0.498 and the Sprint 18 candidate. The camera and simulation stayed still in every trial. Reading the same drawing buffer twice gave identical results in all 156 paired comparisons. Drawing another frame could change a few channel values.

The revised test compares the per-channel median of the last three draws at each observation. It keeps the limit of 64 differences of at most one level. It checks the clock, camera and projection exactly. To catch a flash that the median might hide, the sum of squared channel ranges across the three raw frames must also stay within three times the 64-unit budget. Motion must return when input resumes.

All 60 Chrome trials and all 60 Edge trials passed, including the return to motion. A one-pixel shift and a one-frame flash were each rejected on all three test pages. The effect and its timing limits are unchanged.

## Effect review

Each temporary bot sent one complete configuration for each of the 52 effects. Three following sources at 300 × 220, 1440 × 1080 and 1920 × 1080 were visible together. All 312 combinations showed the requested effect and renderer, a signal, advancing frames, nonblank canvas pixels and a single live track and running audio context per source. This checks startup and transitions under synthetic input. It cannot establish that an effect responds naturally to speech, looks right or meets a streaming frame budget.

The first pixel probe required opacity. It missed the [Glass Prism](EFFECTS.md#the-glass-prism-timbreglassprism) because that scene draws only additive light. The repeated run read RGB values directly from the WebGL drawing buffer. All three prism pages produced light without solid pixels. Inspect the actual result over the intended OBS background before signing off.

The last two columns track operator sign-off on the live installations. A dash records no prior decision found in the reviewed material. Earlier observations cover only the decisions shown here. They do not approve a new deployment. For each bot, use the [off-air checklist](REMEDIATION-PLAN.md#off-air-acceptance) to review each effect under silence, speech and peaks, in both processing modes, and when switching between renderers. Record the reviewer, date, version and exclusions privately.

| Effect | Renderer | Earlier observation | NFC | Galatine |
| --- | --- | --- | --- | --- |
| `visualizer` | Canvas 2D | — | Pending | Pending |
| `waveform` | Canvas 2D | — | Pending | Pending |
| `blob` | Canvas 2D | — | Pending | Pending |
| `owl` | Canvas 2D | — | Pending | Pending |
| `television` | Canvas 2D | — | Pending | Pending |
| `peak-hold` | Canvas 2D | — | Pending | Pending |
| `ring-bars` | Canvas 2D | — | Pending | Pending |
| `ring-waveform` | Canvas 2D | — | Pending | Pending |
| `comet` | Canvas 2D | — | Pending | Pending |
| `orbit` | Canvas 2D | — | Pending | Pending |
| `spectrogram` | Canvas 2D | — | Pending | Pending |
| `dna` | Canvas 2D | — | Pending | Pending |
| `fireflies` | Canvas 2D | — | Pending | Pending |
| `pulse-rings` | Canvas 2D | — | Pending | Pending |
| `black-hole` | Canvas 2D | — | Pending | Pending |
| `matrix` | Canvas 2D | — | Pending | Pending |
| `sine-bars` | Canvas 2D | — | Pending | Pending |
| `mountains-2d` | Canvas 2D | — | Pending | Pending |
| `mountains-3d` | WebGL | [Landscape](superpowers/plans/2026-11-19-mountains-land.md) reviewed with a real mic in OBS. | Pending | Pending |
| `vaporwave` | Canvas 2D | — | Pending | Pending |
| `peaks-mirror` | Canvas 2D | — | Pending | Pending |
| `sunburst-3d` | WebGL | [Star](superpowers/plans/2026-11-14-sunburst-star.md) reviewed with a real mic in OBS. | Pending | Pending |
| `galaxy-ripple` | Canvas 2D | — | Pending | Pending |
| `tunnel` | Canvas 2D | — | Pending | Pending |
| `metaball` | WebGL | [Pitch prototype](https://github.com/FlashGalatine/timbre-visualizer/pull/18) approved in OBS. | Pending | Pending |
| `glass-prism` | WebGL | [Beat and shatter](https://github.com/FlashGalatine/timbre-visualizer/commit/741d9bc) requested after the first OBS review. | Pending | Pending |
| `chladni` | WebGL | Pitch selection [#15](https://github.com/FlashGalatine/timbre-visualizer/pull/15) accepted in OBS in November. | Pending | Pending |
| `phosphor` | WebGL | Trace shapes [#16](https://github.com/FlashGalatine/timbre-visualizer/pull/16) accepted in OBS in November. | Pending | Pending |
| `ink` | WebGL | [Pitch prototype](https://github.com/FlashGalatine/timbre-visualizer/pull/18) approved in OBS. | Pending | Pending |
| `shards` | WebGL | — | Pending | Pending |
| `jelly` | WebGL | — | Pending | Pending |
| `boids` | WebGL | — | Pending | Pending |
| `school-of-fish` | WebGL | — | Pending | Pending |
| `rose` | WebGL | [Log-band proposal](https://github.com/FlashGalatine/timbre-visualizer/pull/17) closed without merging. | Pending | Pending |
| `spring-blossoms` | WebGL | — | Pending | Pending |
| `summer-tide` | WebGL | [Window width](https://github.com/FlashGalatine/timbre-visualizer/commit/1b4aaa7) approved at the prototype stage. | Pending | Pending |
| `autumn-leaves` | WebGL | — | Pending | Pending |
| `winter-aurora` | WebGL | — | Pending | Pending |
| `halloween-jack` | WebGL | [Design direction](https://github.com/FlashGalatine/timbre-visualizer/issues/3) approved. | Pending | Pending |
| `christmas-tree` | WebGL | — | Pending | Pending |
| `new-year-fireworks` | WebGL | — | Pending | Pending |
| `valentines-hearts` | WebGL | — | Pending | Pending |
| `easter-eggs` | WebGL | — | Pending | Pending |
| `st-patricks-shamrocks` | WebGL | — | Pending | Pending |
| `july-fourth-stripes` | WebGL | — | Pending | Pending |
| `thanksgiving-harvest` | WebGL | — | Pending | Pending |
| `lunar-new-year-lanterns` | WebGL | [Loop ends](superpowers/plans/2026-12-04-lunar-new-year.md) accepted in OBS on 5 December. | Pending | Pending |
| `pride-ribbon` | WebGL | — | Pending | Pending |
| `dia-de-muertos-calavera` | WebGL | [Resting colours](superpowers/plans/2026-12-08-dia-de-muertos-skull.md) approved. | Pending | Pending |
| `bi-pride-ribbon` | WebGL | — | Pending | Pending |
| `ace-pride-ribbon` | WebGL | — | Pending | Pending |
| `trans-pride-ribbon` | WebGL | — | Pending | Pending |
