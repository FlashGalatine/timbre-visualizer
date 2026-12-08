# Día de Muertos scene: implementation plan

**Goal:** rebuild `dia-de-muertos-calavera` as a kit scene from the approved spike: a sugar skull
on a bed of marigold petals between four candles, its royal icing re-piped by the voice (Summer's
ear and Lunar's share rule over sixteen places, eight motifs from chin to crown by two sides), its
temperature the voice's pitch, the breath in the candles (moving their light, never brightening
it), and a knock of the mic bringing a monarch's visit (the draught, the petal path, the monarch
born from two petals, its flight, the welcome, the 2 s hold, the leave-taking and the clearing);
with the owner's three rulings (the middle proportion and pastel icing at rest; the welcome's hold
shortened to about 2 s, then drying from the chin up; the skull alone, no papel picado or copal
smoke) and the README's six weak points fixed or measurably improved.

**Architecture:** `overlay/muertos.js` assigns `globalThis.TimbreMuertos` (valid as a classic
script and as a module): arithmetic first, `definition()` last, as `valentine.js`. The factory file
becomes the kit's one line. The skull is stepped at 1/60 s from its own seeded generator, in fixed
typed-array pools; `dress()` only reads it into a sheet. Every peak goes through the real
`TimbreHelix.createShatter` machine by way of `heedMachine`, under Lunar's one rule.

**Spec:** `docs/superpowers/specs/2026-12-08-dia-de-muertos-skull-design.md`.

## Global constraints

- Effect id `dia-de-muertos-calavera` and its name stay; a saved `petalDensity`, `patternIntensity`
  and `candleFlicker` are kept with their defaults (60, 50, 50), each doing what it says across its
  whole range; new `visitSensitivity` 50 and `cameraDrift` 50.
- No `Math.random`, clock or `slices` in the module; the log bands only through `loudness()` and
  `pitchAbove()`. No model, image, font or texture file. No text, no name, no figure, no emblem.
- One peak rule, Lunar's: a peak while the set piece is on or in its 10 s rest is an accent, any
  other peak a visit. `heedMachine` keeps DNA's 0.4 s with the mic on before a peak is heard.
- The candles' brightness never follows the voice: within 8% of rest, slower than 2 Hz.
- The light pulses at most twice in any second at any place, counted from rendered frames.
- Nothing drawn at the canvas's edge, in any frame, at any setting, drift or Scene placement.
- With the mic and Idle animation off no step is taken; with the mic off no visit comes.
- Nothing snaps: a knock, a peak at any moment of the set piece, a setting moved in one go, the mic
  going off and on, a long frame, a tab hidden for thirty seconds.
- Script time under 2 ms a frame on the mean, talking and through a visit; no program made after
  the first frame.
- Checks that can fail: what each should come to written out from the design's numbers, never read
  from the module's constants where the design gives the number; behaviour driven wherever it can
  be, not the source read.
- Every figure in the documents measured on the final code. Tests never touch ports 7474, 8080 or
  9222; this build's render runs use 7578 and 8192.
- Shared files are touched only where they concern this effect, in contiguous blocks; two sibling
  branches rebuild the Easter eggs and the shamrocks at the same time.

## Files

- Create `overlay/muertos.js`; rewrite `overlay/factories/dia-de-muertos-calavera.js` (one line);
  the 2D effect goes with it.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and `VIZ_SCENES`; `visitSensitivity` and
  `cameraDrift`.
- The three overlay pages: load `muertos.js` after `valentine.js` (patched by script).
- `verify.mjs`: section `[26i] día de muertos`; the checks that list the scenes and the readers of
  `slices`.
- `verify-render.mjs`: block "Día de Muertos"; the textures table; `KNOWN_SLOW` without this id.
- `tools/input-readers.mjs`: the skull out of `SEASONAL` (group 5), its eight voices a group of
  their own (15); `tools/input-replay.mjs`: the skull out of the guard's group 5 (the shamrocks
  stay); its line of `tools/input-expectations.json` goes.
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md` (under [Unreleased]).

## The module's surface (what verify reads)

- The view: `FOV`, `PITCH`, `FRAME`, `FRAME_SMALL`, `ASPECTS`, `SWAY`, `ORBIT_MOST`, `CANVAS_FADE`,
  `frameFor`, `project`, `orbitAt`.
- The settings and the sound: `densityOf`, `patternOf`, `flickerOf`, `visitOf`, `driftOf`, `runOf`,
  `loudness`, `VOICES`, `BAND_RUNS`.
- The skull: `PROP`, `SC`, `TURN`, `skullR`, `fSk`, `onFace`, `alongDir`, `toWorld`, `toLocal`;
  `motifLines(small)`, `iceArrays(lines, small)`, `skullArrays()`, `foilArrays()`, `SEQUINS`,
  `heads(small)`, `CANDLES`.
- The state: `createSkull(seed)`, `lay`, `layOut`, `fit`, `rand`, `follow`, `snapLooks`, `warmUp`;
  the ear `voiceStep`, `pitchAbove`, `hear`, `looks`, `levels`, `tempOf`; the places `markOf`,
  `placesStep`, `frontsStep`, `beatFronts`, `lineFront`; the candles `flamesStep`, `puff`; the
  petals `layBed`, `shed`, `petalsStep`, `layPath`, `assignSlots`, `pathStep`, `clearPath`; the
  monarch `monarchStep`, `wingPoint`; the set piece `thump`, `peakHeard`, `accent`, `heedGap`,
  `micOpening`, `heedMachine`, `setStep`; `stepSkull`, `advance`.
- What is drawn: `createSheet`, `dress`, `ligules`; `definition()`.

## Tasks

1. **The view, the settings and the sound.** `project`, `orbitAt`, the five settings, `runOf`,
   `loudness`.
2. **The skull, made in code.** The surface, the face map, the motifs as curves, the tubes, the
   foil, the sequins, the heads, the bed.
3. **The ear and the temperature.** As Valentine's, the pitch at 0.8 a second, held through pauses
   and eased to the middle over 3 s of silence.
4. **The places and the piping hand.** The share, the score, the tiredness, music's tied halves;
   the fronts piped in turn, the nozzle's bead, the beads on the syllables, the dry-back, the
   cascades, the idle wave with its wake, the passing sheen.
5. **The candles.** The puff, the height, the shiver, the light within 8%, the draught's bow, the
   welcome's swell, the wisps.
6. **The petals.** The bed and its search grid made once, shedding by side, the drift and its cap,
   the path laid from the rim as the draught's front passes, the clearing.
7. **The monarch.** Its birth as an open V, the flight, the landing, the fans, the leave-taking.
8. **The set piece.** The stages with the 2 s hold, the accents, the rest, `heedMachine`.
9. **What is drawn.** `createSheet`, `dress`; the shaders with the canvas's fade on every material.
10. **The scene.** `definition()`: build (with the visit's code run once on a scratch skull),
    update, debug; the factory; the config; the pages; the readers.
11. **Node checks** (`[26i]`), written before the module: the view, the settings, the skull and its
    lines, the ear and the pitch's temperature for 150 Hz and 220 Hz, the places and the piping, the
    candles' light and lean, the petals, the path, the monarch, the set piece and its timings, the
    accents and the rest, the mic's 0.4 s, frame rates agreeing, nothing made in a step, the six
    weak points each measured.
12. **Render checks.** The block, with the skull made again from the arithmetic frame for frame and
    what three.js is handed held against what it dressed; silence, talking, a loud phrase, music;
    150 Hz against 220 Hz; the visit from start to end; every setting reaching the picture; dark and
    light backdrops on all three pages; the light's pulses counted from every frame; GL resources
    made and freed; the cost.
13. **Breaking it on purpose** in a detached worktree, tightening any check a break slips past.
14. **Documents**, corrected to the measured figures.

## Found during the build

(Written as the build goes.)

## Breaking it on purpose

(Written after the round.)

## Final figures

(Written from the last full runs.)
