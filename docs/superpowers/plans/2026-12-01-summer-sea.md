# Summer sunset sea scene: implementation plan

**Goal:** rebuild `summer-tide` as a kit scene from the approved spike: a patch of sea at sunset
seen through an oval window, whose swell answers the voice through eight bands of depth and a
per-band ear, and which a thump turns into a great wave that rears, breaks and runs in, the sea
churned until the calm wait is over; with the nine things the owner was told were not good enough
yet worked on.

**Architecture:** `overlay/summer.js` assigns `globalThis.TimbreSummer` (valid as a classic script
and as a module): arithmetic first, `definition()` last, as `spring.js`. The factory file becomes
the kit's one line. State is stepped at 1/60 s from its own seeded generator; `dress()` only reads
it. The sea's height and the great wave's shape are worked out in vertex shaders from what
`dress()` hands them.

**Spec:** `docs/superpowers/specs/2026-12-01-summer-sea-design.md`.

## Global constraints

- Effect id `summer-tide` and its name stay; a saved `waveAmplitude`, `sunSize` and `sparkleRate`
  are kept; new `skyGlow` 100, `waveSensitivity` 50, `settleSeconds` 3 (max 10), `cameraDrift` 50.
- No `Math.random`, clock, `slices` or `frequencies[` in the module; the log bands only through
  `loudness()`. No renderer, texture file or fetch of its own.
- Nothing drawn outside the window, so nothing at the canvas's edge, in any frame, at any setting.
- With the mic and Idle animation off no step is taken; with the mic off nothing raises the wave.
- Nothing jumps in one frame: at a thump, at a second thump while the wave rises, breaks or after
  it, when the calm wait ends early (Settle seconds 0 and a pushed 0.4) or late, when a setting
  is moved in one go, on the mic going off and on, after a long frame or a gap.
- The ear is frame-rate independent, never divides by nothing, starts again after a gap, and its
  behaviour is pinned on the recorded voices' shape.
- The worst frame through a thump under about 3 ms of script; no program made at the first thump.
- Tests never touch ports 7474 or 8080.

## Files

- Create `overlay/summer.js`; rewrite `overlay/factories/summer-tide.js` (one line).
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; new defaults; the
  `settleSeconds` maximum.
- The three overlay pages: load `summer.js` after `spring.js` (patched by script).
- `verify.mjs`: section `[26d] summer sea`; the checks that list the scenes, Spring's place in
  them, and the readers of `slices`.
- `verify-render.mjs`: block "Summer"; the textures table.
- `tools/input-readers.mjs`: Summer out of the seasonal effects that read the slices, a group of
  its own (10); 23 kit scenes. `tools/input-replay.mjs` and `tools/input-expectations.json`: the
  guard of the seasonal 2D effects holds `valentines-hearts` where it held `summer-tide`.
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The view, the window, the settings and the sound.** Checks, then `windowAt`, `shareOf`,
   `skyOf`, `driftOf`, `runOf`, `loudness`, `idle`.
2. **The sea's day and its ear.** `createSea`, `lay`, `resetEar`, `hear`, `stepSea`, `advance`.
3. **The swell, the light and the eased settings.** `swell`, `looks`, `snapLooks`, `twinkleOf`.
4. **The great wave.** `waveAt`, `tipOf`, `controls`, `sampleProfile`, `hcOf`, `tauOf`,
   `whiteFront`, `waveCols`, `thump`, `calm`, `heedGap`, `waveStep` with the spray and the mist.
5. **What is drawn.** `phasesOf`, `sunRadius`, `orbitAt`, `swellHeight`, `createSheet`, `dress`.
6. **The scene.** `definition()`: the shaders, build, update, debug; the factory; the config; the
   pages.
7. **The nine things**, each with stills before (the spike's) and after.
8. **Nothing jumps, frame rates, the window, the numbers, the files.**
9. **Render checks.** The block, with the sea made again from the arithmetic frame for frame; the
   sheet alone against the arithmetic's profile; two recorded voices; the cost against Spring's
   and Halloween's.
10. **Documents, stills, deliberate breaks.**

## Review focus

- The calm wait over while the wave still rises (Settle seconds 0, a pushed 0.4): the sea waits for
  the water to run in and still settles whole.
- A thump while the sea is churned after the wave: the churn stays where it is.
- A gap while the sea is churned: the ear starts again, the sea settles in its own time.
- The wave at Wave amplitude 100 with the camera drifting its furthest: its peak inside the window.
- The mic going off with Idle animation off: everything stops, the camera's drift too.

## Found during the build

- The whitewater's front was worked out in the same scratch as the wave in hand, so the sheet was
  told the wrong wave and never dissolved (a green line left along the sea). `whiteFront` has its
  own scratch now, and a check holds each column against a fresh working.
- A new wave wiped what the last one had churned in one frame. What it finds churned is kept
  (`churnOld`) and fades; a check runs a second thump through a churned sea.
- The wave's last part went in one frame when it was done with; it sinks away over its last second.
- At Wave amplitude 100 with the camera drifting its furthest the crest left the window: the wave
  is lower (1.7, from 1.5 to 1.9), its crest less ragged, the window a little taller and higher;
  a check holds the peak inside it across the middle third.
- The mist was sent to the GPU every frame, and the spray's and mist's pools were rebuilt; both are
  sent only while there is some (and once more as the last goes), and a check counts the uploads.
- The lace stopped growing once it began; it goes on breaking while the sea stays churned.
- Two recorded voices made much the same rows: the ear took each band only against its own
  average. The voice's colour was added; checks under Node and in the render suite hold the two
  voices apart.
- The ragged crest was cut with `discard`, leaving holes; it is moved in the vertex shader.
- `looks()` and the shatter machine's question made objects every step; neither does now.
- A GLSL word (`patch`) is reserved, and a value was used before it was declared; both found by the
  first render.
- From the final stills: the sheet's dark back showed through its holes as it dissolved, and the
  mist veiled the sky above the horizon over a whole puff at once. The back goes as soon as the
  sheet starts to dissolve; the mist's veil is worked out fragment by fragment. The next stills
  still showed a thin white line of mist along the horizon at Sky glow 0 over a light backdrop (the
  veil faded out over a band just above the horizon instead of at it); it now fades out below the
  horizon, and a render check draws the mist alone and holds the first rows over the horizon clear
  at Sky glow 0 (it failed first on the old line, 9.6 of 255).
- From breaking it: the wave was done with 1.08 s of peel after `TDONE`, but its furthest column
  (x = 12) is 13.2 from where it breaks first, so a sliver of it (about a thousandth of a unit,
  outside the window) went in one step. It is done with once that column has sunk away (`T_OFF`).
  A check runs a wave to its end and holds every column's change at that step under 1e-4.
- In the checks themselves: a tenth-of-a-second frame's leftover compared as a float, a wave
  position not held to its range, the 30 and 60 frames a second runs sampled at different moments,
  and the render harness's measures (the box's rounding, the horizon's row, foam measured on the
  glitter path) were each wrong first and fixed before any number was trusted.

## Breaking it on purpose: the arithmetic

123 one-line breaks of `overlay/summer.js`'s arithmetic (a number, a sign, a comparison, a rate, a
branch, a clamp, a cap, a whole line left out), each run against the Summer section of `verify.mjs`
alone, the module loaded from the broken copy.

- First round, against the section's 52 checks: 94 caught, 28 slipped, and one hung (a check's own
  loop waited for a wave that the break had ended early).
- Each of the 29 was given a check of its own (25 then, 27 now, in the block "what breaking the
  arithmetic slipped past"), and the loop was bounded. Run again: 26 caught; two slipped and the
  same one hung.
- The two that still slipped were a churn held a little higher while the wave is still on (a
  check now holds it) and one where nothing can be seen (below). The hang showed the wave being
  done with 1.08 s of peel after `TDONE` when its furthest column is 13.2 from where it breaks
  first: fixed (`T_OFF`) and held by a check. Those three, the old end and a mist held higher,
  run again: four caught, one slipped.
- That one adds the frame's lead to the wave's own time even with no wave on. With no wave each
  column's height, its front's height and how much of its sheet is left are nothing, and the shaders
  use where the wave's foot is only through them, so it changes nothing that is drawn. Left as
  it is, and counted as slipped.
- Final run of all 123 (the end-of-wave break against `T_OFF`) with the section's 79 checks:
  122 caught, that one slipped.

## Breaking it on purpose: the scene

35 one-line breaks of the scene (`definition()`: its build, its update and its shaders), each run
against Summer's render block alone.

- First round, against the block's 30 checks: 21 caught, 14 slipped. (Twenty-one of the runs found
  a mock left on the suite's port and tested nothing; they were run again and are counted from
  that run.)
- Six of the 14 were given checks: the sun's disc as drawn is as wide as Sun size makes it, its
  glow grows with it and is light added to what is behind (the glow's size, and its blending);
  every drop of spray in the pool is drawn (the instance count); Gain reaches the bands of depth
  as the arithmetic hears them; with the mic and Idle animation off the calm wait waits too. The
  sheet drawn from its front alone slipped a first check (how much of each column it fills) and
  was caught by a second (how much of the canvas it lights as the lip curls: 19.8% measured, 14.7%
  from the front alone, the line drawn at 17%, a number set between the two measurements). Run
  again: those seven caught.
- 28 of 35 caught. The seven that still slip:
  - five change nothing that is drawn: the sky's plane nearer (it is drawn first, without depth,
    and covers the view at either distance); the sky facing a fixed point (the camera drifts a few
    degrees at most, and the sky's colour comes from the view's direction); the bands read without
    asking whether the mic is on (they are used only when it is); a gap telling the sea to settle
    (whenever the calm wait is still to come the shatter machine resets in the same frame and says
    so); the sail shown out of sight (it rests where it left the horizon, outside the view);
  - two change the picture a little and are not checked: the mist drawn with depth (the water cuts
    the lower edge of a puff where it meets it; there is no picture of the mist alone to hold that
    against), and the spray's least width taken away (on the 300x220 page the spray lights 18%
    fewer pixels: too small a gap to draw a line in that would hold on another graphics card).

## The fix round after an independent review

Each code fix below had its check written first and seen to fail for the stated reason, unless it
says otherwise.

- **Gain changed the voice's pattern.** The ear heard the bands times Gain, and at 200% most of
  them sat at 1 (the farthest band's difference between the two recorded voices went from 0.34 to
  -0.04). The ear now hears them without Gain; the kit's level carries Gain and raises the sea.
  Render check: the recorded 150 Hz voice at Gain 50%, 100% and 200% makes rows at most 0.021 apart
  on the mean (bound 0.08; 0.415 before) while the sea stands at 0.37, 0.74 and 0.93.
- **The sail was painted over by the far sea** (it was drawn first and wrote no depth). It is drawn
  after the sea, into its depth. Render check: from its waterline to the far sea's edge its hull and
  the foot of its sails cover 472 of 760 pixels (70 before; bound 30%).
- **A steady sound made a small change huge.** After a minute held steady a 1% rise moved a row
  0.69; the guard held only the clamp. The least spread is 0.02 (was 0.004) and the least size 0.12
  (was 0.1), chosen by measuring the recorded voices: their rows swing as before (0.29 and 0.31 on
  the mean, against 0.30 and 0.29) and the farthest band's difference rises from 0.34 to 0.38. Node
  check: the same change now moves a row 0.26 (bound 0.3). The Node stand-ins for the two voices
  fell from 0.33 to 0.27, so that check's bound moved from 0.3 to 0.25 (after measuring).
- **Breaks that passed every Node check** (the review's list): each now fails a check of its own
  (the colour's floor, a row's rates, Gain on the bass, idle whitecaps, a late thump, the boost
  dying, a burst's size, mist drifting out and born unseen, the front's spray ending, every column
  breaking at Wave amplitude 0, an earlier churn lowering whitecaps, the sail's pitch, the columns
  drawn ahead); the day has a thump late in a break. Of the review's 49 breaks, 48 are caught; the
  49th was the hold in `calm()`, which no caller could reach and is removed.
- **Wide bands made from the log bands** when the sampler has none: removed, as Halloween does.
  Render check: with no wide bands no glints twinkle (0.998 before); Node check: the source makes
  none.
- **A gap reset the ear**, and the rows sat at their limits in 22% of frames for three seconds
  after it (6% in steady speech). The ear now keeps what it learnt (0% in those three seconds on
  the recorded voice). Node check: three seconds after a gap the sea is the sea that heard none.
- **A row's most share (2.6) could not be reached** (a row is held to 1.3): only its least stays.
  No behaviour changed, so no check was written first.
- **The canvas's height was read from the page every frame**: it is read from the camera the kit
  sizes. Render check: 0 reads in 60 frames (60 before). **Allocation**: no object or array is made
  in a step or a frame; the engine still boxes numbers that small functions hand back (measured
  under Node: a few to a few hundred bytes a call, varying run to run). The claim is reworded rather
  than the code restructured.
- **The mist's cut at Camera drift 100**: looked at with the camera at its furthest, at Sky glow 0
  over a light and a dark backdrop; no sliver shows. Not pinned by a check at drift 100.
- **Timing checks**: the worst frame is now the 99th percentile, and Summer's figures the better of
  two passes; a scene costing what the spike did (3.3 ms on the mean) fails the 2 ms mean in both.
- **Look items** (from stills, not check-first): the window as wide as the spike's (its render check
  written first: 0.64 of the canvas's half width before, 0.85 now); the face as water; the collapse
  into soft billowing foam with a bank of whitewater behind the front; softer, fewer spray drops;
  broad soft lace.
- Breaking it again: the 123 arithmetic breaks (eight re-texted to the new numbers) 122 caught, the
  same one slipping; the scene breaks that touch what changed (the sheet's sides, Gain, the spray's
  window) caught, and the seven that slipped before still slip.
