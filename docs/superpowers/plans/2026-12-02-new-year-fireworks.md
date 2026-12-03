# New Year fireworks scene: implementation plan

**Goal:** rebuild `new-year-fireworks` as a kit scene from the approved spike: fireworks over still
water seen low from the near shore at night, whose eight launch sites each hear a run of log bands
through Summer's ear, and which a thump turns into a finale (a barrage with mines, then one huge
gold willow raining onto the water, the smoke hanging and drifting off); with the three things the
owner named worked on: stars that read on a dark and a light backdrop, finer smoke, and the whole
shore used in ordinary speech.

**Architecture:** `overlay/fireworks.js` assigns `globalThis.TimbreFireworks` (valid as a classic
script and as a module): arithmetic first, `definition()` last, as `autumn.js`. The factory file
becomes the kit's one line. The night is stepped at 1/60 s from its own seeded generator, in fixed
typed-array pools; `dress()` only reads it. Every spark is one instanced quad drawn three ways.

**Spec:** `docs/superpowers/specs/2026-12-02-new-year-fireworks-design.md`.

## Global constraints

- Effect id `new-year-fireworks` and its name stay; a saved `burstChance`, `particleCount`,
  `gravity` and `trailFade` are kept with their defaults (60, 50, 40, 30), each visibly doing what
  it says; new `finaleSensitivity` 50, `relaunchSeconds` 0 (max 10; 3 as first planned, made 0 in
  the first review round when it came to count from the great willow's end), `cameraDrift` 50.
- No `Math.random`, clock, `slices` or `frequencies[` in the module; the log bands only through
  `loudness()`. No renderer or texture file of its own. No object or array made in a step or a
  frame; no number that is not a number.
- Nothing drawn at the canvas's edge, in any frame, at any setting, drift or Scene placement.
- With the mic and Idle animation off no step is taken; with the mic off nothing starts a finale.
- Nothing snaps: at a thump, a second thump at any moment, a peak while the pieces come back, a
  setting moved in one go, the mic going off and on, a long frame, a tab hidden for thirty seconds.
- Script time under 2 ms a frame on the mean talking and through a finale, its 99th percentile
  under 3 ms, a whole frame under 7 ms; no program made at the first thump.
- Tests never touch ports 7474 or 8080.

## Files

- Create `overlay/fireworks.js`; rewrite `overlay/factories/new-year-fireworks.js` (one line); the
  2D effect and everything that served only it go.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; new defaults; the
  `relaunchSeconds` maximum.
- The three overlay pages: load `fireworks.js` after `autumn.js` (patched by script).
- `verify.mjs`: section `[26f] new year fireworks`; the checks that list the scenes and the readers
  of `slices`.
- `verify-render.mjs`: block "The New Year fireworks"; the textures table; the 2D fireworks' checks
  removed.
- `tools/input-readers.mjs`: the fireworks out of the seasonal effects that read the slices, a
  group of their own (12).
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The view, the settings and the sound.** `project`, `ceilAt`, `orbitAt`, the five settings'
   shares, `runOf`, `loudness`.
2. **The night and its ear.** `createShow`, `lay`, `rand`, `hear`, `looks`, `snapLooks`, `levels`,
   `windAt`.
3. **The pools.** `spawn`, `kill`, `ember`, `pops`, `puff`, `newBurst`.
4. **The shells.** `pickKind`, `shellR`, `launch`, `burstShell`, `sphereDir`, `starBright`,
   `lookOf`.
5. **The flight, the smoke and the light.** `stepSparks`, `stepSmoke`, `puffLook`, `stepBursts`,
   `burstLight`.
6. **The launcher and the quiet.** `launcher`, `quiet`.
7. **The finale.** `finale`, `jostle`, `calm`, `heedGap`, `finaleStep`; `stepShow`, `advance`. (After the
   second review round: `calm` is gone, `heedMachine` and `jostleStep` are new.)
8. **What is drawn.** `createSheet`, `dress`.
9. **The scene.** `definition()`: the far shore and the puffs painted, the shaders, build, update,
   debug; the factory; the config; the pages; the readers.
10. **The three things**, each measured.
11. **Render checks.** The block, with the night made again from the arithmetic frame for frame and
    what three.js is handed held against what it dressed; three recorded sounds over the eight
    sites; the stars on dark and light; every setting at its most through a finale on all three
    pages; the cost beside Autumn's, Summer's, Spring's and Halloween's.
12. **Documents, stills, deliberate breaks.**

## Review focus

- A peak while the machine brings its pieces back (after the calm wait): the wait starts again.
  (As built after the first review round: a peak at any stage of the finale, or in the 10 s after
  the voice is answered, adds crackles; the machine's calm wait is its own 3 s, and nothing in the
  night waits for it. After the second: the machine's pieces never come home, so there is no calm
  wait; every peak it hears adds crackles while a finale is on or in its rest and starts a finale
  otherwise, and no crackle goes up after the rest.)
- A second thump at any moment of the finale, at Relaunch seconds 3 and 0: the night comes back to
  the voice every time, and a great willow replaced while it rose bursts as an ordinary one. (After
  the first review round no finale starts while one is on, so a great willow is never replaced.)
- A tab hidden for thirty seconds mid-barrage: the machine starts again, ending the calm wait.
  (After the second review round: it starts again whole, and the night only counts it.)
- The camera drifting its furthest and Scene placement moved: nothing at the canvas's edge, and the
  lake's fades moving with the scene.
- The pools full: a burst takes what is free, the smoke refuses quietly.

## Found during the build

- At Camera drift 50 the water reached the canvas's left edge after thirty seconds, and at 100 the
  far shore and its reflection reached the right one: the fades in the scene's frame stay put as
  the camera drifts, so a drift carries the scene past them. Everything now also fades out at the
  canvas's own edge (`CANVAS_FADE`); a first try put the fade's start at the edge, and on the
  300x220 page the water still showed in the outer two pixels, so it is now clear for the first 1%
  (sides) and 1.5% (top and foot) before it comes in.
- That fade first read `gl_FragCoord` inside the shaders' shared part, which the vertex shaders
  include too: it did not compile there. It takes the fragment's place as an argument now.
- The render suite's placement check failed: Scene placement moved the fireworks but not the lake's
  fades (the far shore's left end stayed at 175 pixels), because the fades' camera took the drawn
  camera's projection, which carries Scene placement's offset and zoom. The fades' camera has its
  own projection now; the check measures the far shore's left end moving 259 pixels at a placement
  of 30, and Scene Size 40 shrinking the lit pixels from 303915 to 52527.
- In the checks themselves: two finale checks threw (a stage that never came read as a number), so
  a break made the section crash rather than fail; every finale figure is guarded now, and the
  section fails cleanly. The check of a jostle's names counted the machine's 'whole' as a name.
- Looking at the final stills: a crackle's pops and the stars of a strobing peony read as rings,
  and dark specks sat in the bright glows of the finale. Two causes, found by drawing the night
  layer by layer. The dots were plainly blended, so a dot's darker rim showed inside its own brighter
  glow, and a cooling ember darkened another star's glow; they now keep the brighter of themselves
  and what is drawn, channel by channel. And the kit wipes its afterglow wherever a solid thing was
  drawn, so with the afterglow of 0.04 s the scene asked for, each dot cut a hole in its own fading
  glow as it dimmed, strobed or went out; the scene now asks for none (`LINGER`). A render check
  draws the same night with the sparks' glow alone and with their dots as well, and counts the
  pixels the dots darken.
- The stills of each kind of shell took the crackle before its stars had popped; it is now taken as
  they pop.

## Breaking it on purpose

92 one-line breaks of `overlay/fireworks.js` (a number, a sign, a comparison, a rate, a branch, a
clamp, a cap, a whole line left out), each run against the fireworks section of `verify.mjs` alone,
the module loaded from the broken copy.

- First round, against the section's 72 checks: 77 caught (two of them by the section crashing:
  the great willow going up as a barrage shell, and the smoke never clearing) and 15 slipped: the
  pool one short, a freed place not reused first, a rocket's tail dropping faster, glitter lasting
  ten times as long, rocket smoke never held back, a flash of light that lingers, shells going up in
  a whisper, no limit to the rockets in the air, Idle animation's shells with the mic on, glitter
  while talking, the willow over too soon, a jostle not restarting the calm wait, Camera drift
  ignored as drawn, the sites' lights in the air, and the Particle count fallback 60 for 50.
- Each was given a check (eleven new checks, in the block "the small rules"), and the two crashes
  were made clean failures. Glitter while talking slipped once more: a glitter already due when
  the voice comes in was the only case the break changes, and the check now runs exactly that.
- Three more breaks came with the dots' blend and the afterglow (the afterglow back, the dots
  plainly blended, their colour not times their opacity). The section's check of the design's
  numbers now holds the afterglow the scene asks of the kit, and a new check reads from the source
  how the dots are blended (the render suite sees what that blend does).
- Final run of all 95 against the final module and the section's 84 checks: 95 caught, none slipped.
- The Particle count fallback (the scene reading 60 for 50 when a config lacks the setting) cannot
  be seen on screen: the page's config handling always fills the setting first. It is caught only
  by a check that reads every fallback in the source against the config's defaults.

## Final figures

- `npm run verify`: 1765/1765 passed. `npm run verify:render`: 1294/1294 passed.
- The cost, the better of two passes (script and whole frame talking, then script mean, 99th
  percentile and whole frame through the finale, in ms): the fireworks 1.00/2.32,
  then 0.91/1.50/1.94; beside them, each through its own thump, Autumn 0.82/2.00, then
  1.21/1.90/1.99; Summer 0.13/1.47, then 0.13/0.30/1.63; Spring 0.88/2.02, then 0.63/1.00/1.53;
  Halloween 1.13/2.39, then 1.15/1.70/2.33.
