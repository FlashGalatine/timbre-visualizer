# Easter Eggs scene: implementation plan

**Goal:** rebuild `easter-eggs` as a kit scene from the approved spike: Written in wax, a goose egg
turning on a lathe stand while the voice writes its wax-resist pattern (the pitch the arm's course,
the level the bead and the ornament's height, the voice's shape the motif word by word, pauses as
gaps, time as the dye stage), a nest of finished eggs, a hare in the grass and hazel catkins, and a
thump of the mic dyeing the egg dark and melting the wax off to reveal every line in the colour it
was drawn over; with the owner's three rulings (the post and arm; near-black wax while talking; the
hare's ears and back, and sitting up at Bunny chance 100 only, properly sculpted), the README's six
weak points and its four things not done, each worked on and measured.

**Architecture:** `overlay/easter.js` assigns `globalThis.TimbreEaster` (valid as a classic script
and as a module): arithmetic first, `definition()` last, as `valentine.js`. The factory file becomes
the kit's one line. The scene is stepped at 1/60 s from its own seeded generator; `dress()` only
reads it into a sheet. Every peak goes through the real `TimbreHelix.createShatter` machine by way of
`heedMachine`, under Lunar's one rule.

**Spec:** `docs/superpowers/specs/2026-12-08-easter-wax-design.md`.

## Global constraints

- Effect id `easter-eggs` and its name stay; a saved `eggCount`, `patternStyle` and `bunnyChance`
  are kept with their defaults (50, 75, 50), each doing what it says across its whole range; new
  `revealSensitivity` 50 and `cameraDrift` 50.
- No `Math.random`, clock or `slices` in the module; the log bands only through `loudness()`. No
  model, image, font or texture file. No faces, no text, no religious imagery, nothing gold.
- One peak rule, Lunar's: a peak while the set piece is on or in its 10 s rest is an accent, any
  other peak a reveal. `heedMachine` keeps DNA's 0.4 s with the mic on before a peak is heard.
- At most two light pulses in any second over the egg, the bead and the whole scene, counted from
  rendered frames.
- Nothing drawn at the canvas's edge, in any frame, at any setting, drift or Scene placement.
- With the mic and Idle animation off no step is taken; with the mic off no reveal comes.
- Nothing made in a step or a frame of the scene's own; no program made after the first frame.
- Checks that can fail: what each should come to written out from the design's numbers, behaviour
  driven wherever it can be.
- Every figure in the documents measured on the final code. Tests never touch ports 7474, 8080 or
  9222; the render suite runs on 7577 and 8191 here.
- Shared files (the two suites, the documents, `shared/viz-config.js`, the three pages, the tools)
  are touched only where they concern `easter-eggs`, in contiguous blocks, so the two sibling
  seasonal builds can be merged beside this one.

## Files

- Create `overlay/easter.js`; rewrite `overlay/factories/easter-eggs.js` (one line); the 2D effect
  goes with it.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; `revealSensitivity`
  and `cameraDrift`.
- The three overlay pages: load `easter.js` after `valentine.js` (patched by script).
- `verify.mjs`: section `[26i] easter eggs`; the checks that list the scenes and the readers of
  `slices`, and Valentine's check that it is the last scene.
- `verify-render.mjs`: block "Easter Eggs"; the textures table; the old check of the Pattern knob,
  replaced.
- `tools/input-readers.mjs`: the eggs out of the seasonal effects that read the slices; the eggs'
  eight runs as a group of their own (15).
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The view, the settings and the sound.** `project`, `orbitAt`, the five settings, `runOf`,
   `loudness`.
2. **The state and its ear.** `createWax`, `layOut`, `fit`, `rand`, `voiceStep`, `pitchAbove`,
   `hear`, `levels`.
3. **The writing.** The cells, `writeCell`, `penStep` (the course, the collar, the pen, the motif
   and its hysteresis, the weight, the bend, the dips, the wear), the finished eggs made at build.
4. **The set piece.** `reveal`, `accent`, `thump`, `heedMachine`, `pieceStep`.
5. **The nest, the hare, the catkins.** `nestStep`, `hareStep`, `catkinStep`; the hare's body.
6. **What is drawn.** `createSheet`, `dress`.
7. **The scene.** `definition()`: the shell shader, the wood, the moss, the nest, the grass, the
   hare, the catkins, build, update, debug; the factory; the config; the pages; the readers.
8. **The ten things**, each measured.
9. **Node checks** in `[26i]`; **render checks** in the block.
10. **Documents, stills, deliberate breaks.**
