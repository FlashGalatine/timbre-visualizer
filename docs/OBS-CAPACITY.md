# OBS source capacity

[Issue #19](https://github.com/FlashGalatine/timbre-visualizer/issues/19) asks how many independent Timbre sources OBS can carry. Each page loads 90 external scripts, runs one effect and can keep its own microphone and audio context. These measurements were taken on 31 December 2026 on one machine.

## Results

**All three TEST sources held 60 draws per second for three minutes with the dock preview open or closed.** When the three-effect sequence was repeated, the slowest page dropped below 54 draws per second at 12 sources with the preview open and 15 with it closed. OBS still reported zero missed frames in those failing windows.

These are short off-air measurements. Broadcast load, games, physical devices and different effects can change them. Close an unused preview first. Unload unused sources where the startup delay is acceptable. Watch the actual animation as well as OBS Stats before relying on a scene.

### Where motion slowed

We added one visible source at a time. A pass requires zero missed frames, average OBS render time within the 60 fps budget and at least 54 draws per second on every visible source. The last column shows how many of three follow-up windows passed at each of two counts. [Method and settings](#scope-and-method) are below.

| Page or series | Preview | Last pass → first fail | Slowest source at failure (fps) | After removal (fps) | Repeats at last pass / one fewer |
| --- | --- | --- | --- | --- | --- |
| Matrix 300 × 220 | Closed | 20 → 21 | 53.1, 53.3 | 56.1 | 3/3 · 3/3 |
| Matrix 300 × 220 | Open | 17 → 18 | 50.0, 49.2 | 52.1 (fail) | 3/3 · 3/3 |
| Matrix 1440 × 1080 | Closed | 19 → 20 | 52.7, 52.8 | 56.0 | 3/3 · 3/3 |
| Matrix 1440 × 1080 | Open | 16 → 17 | 50.2, 49.2 | 53.1 (fail) | 3/3 · 3/3 |
| Matrix 1920 × 1080 | Closed | 19 → 20 | 52.2, 52.4 | 55.5 | 3/3 · 3/3 |
| Matrix 1920 × 1080 | Open | 16 → 17 | 49.0, 48.0 | 52.2 (fail) | 3/3 · 3/3 |
| Sunburst 300 × 220 | Closed | 16 → 17 | 49.4, 49.8 | 54.3 | 2/3 · 3/3 |
| Sunburst 300 × 220 | Open | 12 → 13 | 49.9, 47.9 | 52.4 (fail) | 3/3 · 3/3 |
| Sunburst 1440 × 1080 | Closed | 15 → 16 | 51.8, 51.5 | 56.2 | 2/3 · 3/3 |
| Sunburst 1440 × 1080 | Open | 12 → 13 | 47.6, 46.8 | 50.5 (fail) | 3/3 · 3/3 |
| Sunburst 1920 × 1080 | Closed | 15 → 16 | 51.6, 51.8 | 56.4 | 3/3 · 3/3 |
| Sunburst 1920 × 1080 | Open | 12 → 13 | 48.1, 47.1 | 50.6 (fail) | 3/3 · 3/3 |
| TEST | Closed | 14 → 15 | 53.0, 53.7 | 60.0 | 3/3 · 3/3 |
| TEST | Open | 11 → 12 | 52.5, 50.4 | 56.3 | 3/3 · 3/3 |

- With the same preview setting, the larger Matrix pages carried four more sources than Sunburst. Changing from 1440 × 1080 to 1920 × 1080 changed compositor cost more than the count. At 19 Matrix sources with preview closed, OBS render time rose from 2.789 to 3.381 ms.
- All 14 limits came from the source rate. Two earlier 12-second samples missed one of 720 frames each, at three small Matrix sources with preview open and 15 small Sunburst sources with it closed. Both passed twice on repeat at that count.
- After overload, removing one source immediately restored a pass in eight series. The six failures were all single-effect trials with preview open. Rebuilding from empty gave better results. Two follow-up windows at the original last pass failed, one at 53.98 fps for small Sunburst and one missed frame at 1440 × 1080 for Sunburst. All 42 follow-up windows with one fewer source passed. Leave headroom.

### Startup, switching and sustained cost

Across 228 additions the median times were 622 ms to first draw, 775 ms to a useful picture and 856 ms from the OBS command to that picture. The slowest useful picture took 3.45 seconds from navigation. Adding the second small Matrix source with preview open missed six of 60 frames during startup. No other startup window recorded a missed frame.

Each three-source trial below ran for 180 seconds. CPU includes the portable OBS host and its browser helpers. GPU and VRAM are for the entire device.

| Series | Preview | OBS ms | Missed / frames | Slowest fps | Preview fps | CPU % | GPU % | Private MiB | VRAM MiB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Matrix 1440 × 1080 | Closed | 0.394 | 0 / 10800 | 60 | — | 3.2 | 31.18 | 1922 | 5530 |
| Sunburst 1440 × 1080 | Closed | 0.431 | 0 / 10800 | 60 | — | 3.49 | 34.6 | 1887 | 5607 |
| TEST | Closed | 0.391 | 0 / 10800 | 60 | — | 3.7 | 37.93 | 2631 | 6181 |
| TEST | Open | 0.438 | 0 / 10800 | 60 | 164.9 | 6.31 | 38.34 | 2965 | 6342 |

For comparison, the 14 ramps started with no sources. With preview closed, CPU usage ranged from 0.22% to 0.32% and whole-device GPU usage from 24.58% to 27.92%. Opening the preview raised the starting ranges to 2.67–3.05% and 31.73–35.36% respectively.

Switching to an empty scene unloaded Matrix and Sunburst with shutdown enabled. The three TEST pages stayed loaded and retained their tracks and audio contexts. Returning recreated the shutdown sources and refreshed Rose in the TEST mix. Each post-switch 12-second window passed. Every empty-scene check after removing the sources and closing the preview passed.

### What cost the most

With three sources and the preview closed, we paused drawing, stopped capture and finally removed the pages. Each cell is **CPU % / GPU %**. The empty measurements lasted 20 seconds each and the other steps lasted 25 seconds.

| Series | Empty | Drawing with capture | Drawing paused | Capture also stopped | Unloaded |
| --- | --- | --- | --- | --- | --- |
| Matrix 1440 × 1080 | 0.17 / 26.37 | 3.29 / 30.17 | 2.19 / 30.79 | 1.82 / 30.36 | 0.25 / 25.21 |
| Sunburst 1440 × 1080 | 0.22 / 26.42 | 3.76 / 35.88 | 2.03 / 30.42 | 2.17 / 31.16 | 0.26 / 26.45 |
| TEST | 0.29 / 26.16 | 3.46 / 38.46 | 0.67 / 27.64 | 0.29 / 27.67 | 0.25 / 26.05 |

For TEST, stopping the draw loop produced the largest drop, 2.79 CPU and 10.82 GPU percentage points. For Matrix, unloading the remaining pages produced the largest drop. For Sunburst, pausing drawing and removing the remaining pages both mattered. Stopping synthetic capture alone had a smaller effect across these trials. Small differences can reflect background activity.

This comparison includes browser and compositing work. It does not isolate script parsing, a particular shader or hardware audio processing. To decide on lazy loading, compare otherwise identical builds for startup, memory and the first switch to an unloaded effect. The maintainer retains that decision. This release keeps the current loading strategy.

## Scope and method

- Windows 11 26H2, AMD Ryzen 9 3900X (12 cores, 24 logical processors), 64 GiB RAM, GeForce RTX 4090 (24 GiB), driver 621.40.
- Portable OBS 33.0.3, obs-browser 2.27.6, CEF 150.0.7871.287, hardware acceleration enabled. One 1920 × 1080 canvas and output at 60 fps. Custom source FPS disabled. Streamer.bot 1.0.7 served the pages locally. No encoder, recording, streaming or virtual camera.
- The [Sprint 16 build](https://github.com/FlashGalatine/timbre-visualizer/tree/v1.0.496) ran in disposable copies with synthetic 48 kHz input and processing on. Instrumentation counted frame callbacks and sampled the canvas after a completed draw. Pages had to sync, open one input and one audio context, and produce nonblank pixels. The trials did not access a physical microphone.
- Each run started with an empty scene. The real custom browser dock stayed loaded. `closed` means its preview iframe was unloaded. `open` adds a 300 × 220 preview of the dock effect, outside the source count. Every counted source was visible on a grid. OBS source dimensions below are the browser viewports before scaling into that grid.
- Settings were constant within a series. The [413 measurement windows](obs-capacity.json) cover 35 runs. They exclude device identifiers, local addresses, scene exports and microphone data.

| Series | Page and OBS source | Behavior |
| --- | --- | --- |
| `matrix` | 300 × 220, 1440 × 1080 or 1920 × 1080 with the source matching the page | Pinned default Matrix Rain, Canvas 2D. Shutdown on hide, no refresh on activation. |
| `sunburst-3d` | Same three matched sizes | Pinned default Sunburst, WebGL. Same visibility settings as Matrix. |
| `test-mix` | All use the 1440 × 1080 page. The first two sources are 1440 × 1080 and the third is 1920 × 1080. | Repeat the TEST order one at a time. Pinned Rose with refresh, pinned Sunburst without refresh, then a follower showing Día de Muertos Calavera. Shutdown disabled on all three. The first three match the installation. Higher counts repeat the sequence. |

### Reading the measurements

The diagnostic screen uses the observed 60 fps target, zero missed frames due to rendering lag, a 16.67 ms average frame budget and at least 54 completed draws per second on the slowest visible source. Each pilot source ran at 60 fps with custom source FPS disabled. The 54 fps threshold flags a loss of more than 10%. The dock preview ran at about 165 fps in the pilot and is measured separately. These criteria identify degradation for comparison. An operator still needs to choose acceptable lag, motion and headroom for their own show.

1. Add one source. Record `firstMs` from navigation to first completed frame, `usefulMs` to the first sampled picture with sync and capture, and `commandMs` from the OBS request to that picture. These are new pages with a potentially warm browser cache. `startFrames` and `startMissed` cover startup separately from steady state.
2. Let the page settle, then measure for about 12 seconds per step. `frames` and `missed` are OBS counter differences within that window. `frameMs` and `peakAvgMs` are the mean and maximum of OBS's reported average render time sampled about once per second. The latter does not measure the worst individual frame. `obsFps` is the mean active output rate. `minSourceFps` uses completed page draws, which can slow independently of the compositor.
3. `hostCpu` is OBS CPU time as a percentage of the entire CPU. `cpu` includes its browser helpers. `privateMiB` is their combined private memory. `gpu` and `vramMiB` are whole-device utilization and memory from NVIDIA's driver. The machine's other activity contributes to these two numbers. Compare changes from the matching baseline.
4. Repeat a failing window at the same count. If the two disagree, use a third and mark the mixed result. Stop at the first majority failure. Remove the last source and check recovery. Exclude recovery, scene switches, sustained runs and cost comparisons from the step-by-step limit.
5. In a fresh portable OBS session, rebuild each series from zero to the last passing count. Measure three consecutive 20-second windows. Remove one source and measure three more. The `repeat` windows test consistency independently of the original ramp. One sample below the threshold can be a real interruption even if the majority passes.

### Recheck a different budget

From the repository root, run the offline analysis with Node.js 20 or later.

```powershell
node tools/obs-capacity.mjs docs/obs-capacity.json
node tools/obs-capacity.mjs docs/obs-capacity.json --max-lag-pct 0.1 --min-source-fps 30
```

`lastPass` is the largest consecutive passing count from zero. `firstFail` is the next measured failure. A tie stops the sequence at `uncertain`. `mixed` lists counts with differing observations. A missing limit means the experiment did not establish it. With the second command, every series passes through its highest tested count and no failure boundary is established. Changing a budget cannot supply missing measurements.

To repeat locally, use an off-air collection at the desired output rate. Record the version, machine, page, source, effect, active microphone and visibility flags. Take before and after readings in **View → Stats**. Count source draws over the same interval if instrumenting an isolated browser. Use a new series for each page, effect and preview combination. Start at count zero. Copy the sample JSON structure and record a row for each trial. The scorer reads `series`, `count`, `phase` (`ramp`), `frames`, `missed`, `frameMs`, `ready` and `minSourceFps` (`null` only at zero sources). Use unrounded measurements when available. Test real broadcast load and listen to the intended input before relying on a configuration.

## Matrix message length

The same text was generated in the dock on all three pages. Each copy of `星` expanded to nine URL characters. Total length includes the host, instance selector, port and other pinned settings, so it will vary.

| Message | Address length | Result on this installation |
| --- | --- | --- |
| 512 characters | 5,304–5,306 | The native URL field accepted the small-page address. All three sources kept the exact pin, recovered all 512 characters and drew the glyph before and after an OBS restart. |
| 830 characters | 8,166–8,168 | Streamer.bot returned matching HTML for all three. HTTP check only. |
| 900 and 1,024 characters | 8,796–8,798 and 9,912–9,914 | HTTP 414 for all three. |
| 4,096 characters | 37,560–37,562 | The native field kept only the first 32,767 characters of the small-page address. Setting each URL property directly preserved the full text across restart. The server rejected the requests with HTTP 414 or a connection reset. None of the pages showed the effect. |
| 4,096 characters saved in the bot | 167–169 in the test URLs | Pinning the Matrix effect and message mode only recovered all 4,096 characters and drew the glyph on all sizes before and after restart, with another effect selected in the dock. |

The dock warns above 8,000 characters. Treat that as a prompt to test. [Keep long messages in the bot](SETUP.md#long-matrix-messages) or shorten each independent pin.
