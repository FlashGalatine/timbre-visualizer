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
  monarch `monarchStep`, `wingPoint`; the set piece `thump`, `accent`, `heedGap`, `micOpening`,
  `heedMachine`, `setStep`, `rehearse`; `stepSkull`, `advance`.
- What is drawn: `createSheet`, `dress`, `ligules`; `definition()`.

## Tasks

1. **The view, the settings and the sound.** `project`, `orbitAt`, the five settings, `runOf`,
   `loudness`.
2. **The skull, made in code.** The surface, the face map, the motifs as curves, the tubes, the
   foil, the sequins, the heads, the bed.
3. **The ear and the temperature.** As Valentine's, the pitch at 0.8 a second, held through pauses
   and eased to the middle over 3 s of silence.
4. **The places and the piping hand.** The share, the score, the tiredness, music's tied halves;
   one hand over a place's lines (each line its stretch of the place's progress by length), the
   nozzle's bead, the beads on the syllables, the dry-back, the cascades, the idle wave with its
   wake, the passing sheen.
5. **The candles.** The puff, the height, the shiver, the light within 8%, the draught's bow, the
   welcome's swell, the wisps.
6. **The petals.** The bed and its search grid made once, shedding by side, the drift and its cap,
   the path laid from the rim as the draught's front passes, the clearing.
7. **The monarch.** Its birth as an open V, the flight, the landing, the fans, the leave-taking.
8. **The set piece.** The stages with the 2 s hold, the accents, the rest, `heedMachine`.
9. **What is drawn.** `createSheet`, `dress`; the shaders with the canvas's fade on every material.
10. **The scene.** `definition()`: build (with the visit's code run once on the scene's own skull,
    which is then laid again), update, debug; the factory; the config; the pages; the readers.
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

- **The piping hand.** The first design (the next line of a place starting when the one before is
  0.6 of its way along) still had 62% of a voiced place's lines under way at once in quiet talk: a
  patch again. It became one hand per place, each line its stretch of the place's progress by its
  length (a dot as a line 0.03 long), the hand over the whole place in 1.6 times the brief's time
  for a line: 15% of a place's lines on the mean, one at a time.
- **The monarch was not seen at its birth.** Its lower edge lay in the canvas's faded foot. Its
  fade is now worked out from its wings' tips as they fall on the canvas (0.85 to 0.9 of the way
  out), its loop and its leave-taking are lower, and its fade only falls through the leave-taking.
- **The small page.** With the brief's frame (3.4 by 2.25 round the 1920 page's middle) the bed's
  front, the path and the monarch's way crossed the canvas's edge. The frame is 3.4 by 2.6 round
  (0, 0.75, 0), and which page it is, is read from the canvas as the scene is built (the kit takes
  the frame's middle then). The monarch there was 29 px across as drawn at 2.5 times its size; it
  is 3 times as large, 37 px.
- **Music and the cool pair.** Under the recorded music the face's deep colour came out all warm:
  the colours are mixed over the white in linear light and lit by a warm key, so at music's 0.8 the
  cool pair is mint and lilac where the warm pair is deep. Kept (the brief's numbers, and the
  pastel at rest the owner approved); the render check reads the cool pair's pixels of any colour
  (20 times silence's under music, 0.9 under the 150 Hz voice).
- **The render suite.** The first frame of the scene makes its programs, 2.8 s on a busy machine,
  and the push waits 5 s for the page to say it switched: the block makes them once on the page
  before it pushes. The face's coloured pixels were mostly the ivory sugar, the foil and the border:
  the checks read deep colour (chroma 0.35 or more) beyond what silence shows.
- **Breaking it on purpose** found three faults in the picture (below) and many checks to tighten.

## Breaking it on purpose

In a detached worktree (`.worktrees/muertos-mut`, removed after), the module was broken 110 ways
(seed 20261208: a number changed, a comparison or an operator turned, a sign flipped, a line
dropped), one at a time, and section `[26i]` run against each.

- **The first round** caught 37. Going through the 73 that slipped found three faults in the
  picture itself, now fixed: the cheek's counter-scroll crossed the teeth; a petal shed from a head
  could start inside the dome; where the monarch's way doubles back over the crown its heading
  snapped 0.48 radians in a step.
- **The checks tightened** (every line drawn, each motif clear of the others, exact line counts,
  falling petals never inside the skull and never thrown up, true matrices for three.js, the
  flames' size, the path's petals' size, the landed pose, the heading in flight, the lights
  pinned): of the 73, 60 could be made again on the fixed module (13 lines had changed) and 22 of
  them were caught.
- **A second look** at the 38 left added checks for what would be seen wrong: the turn into the
  skull's frame and back, each tube's middle outside the sugar, the welcome's flames tall through
  the hold, the heads' size with Petal density, an accent lifting the monarch's wings, a falling
  petal's spin and steps, the draught's ripple, the path's petals filled from near their slots and
  never under their way, the wisps' spacing, silence the kit hears no pitch in, each place dressed
  as it stands: 13 more caught.
- **Left slipping, 25**: 15 change nothing that shows (a sentinel value, a bound at an instant, a
  search's starting guess, a loop's guard, an array longer than used, the generator's stream
  turned, the rehearsal a step longer); 10 are small details of the picture no check holds (a
  tube's end tangent, the shortest lines' tubes, the faint brow, the crown's leaves' and buds' lean,
  a falling petal's first tilt, the flames' damping in the swell, a flame 0.012 higher on its wick,
  one sequin's colour).
- **Two breaks only a picture shows**, made in the render suite's block against the break worktree:
  the shader giving a warm line the cool line's share and the other way round, and the flames'
  lights handed to three.js half as bright again as dressed. Both were caught: with the shares
  swapped the recorded 150 Hz voice came out 0.75 warm and the 220 Hz voice 1.00 (the check asks the
  lower voice warmer by 0.3 at least), and on the small page 0.68 against 1.00; with the lights
  brighter, what three.js was handed no longer matched what was dressed, failing every check that
  holds the two together (27 of the block's checks failed with the two breaks in).

## Final figures

From the last full runs on the branch's last code (`npm run verify`: 2093 of 2093, section `[26i]`
62 checks; `npm run verify:render`: 1385 of 1385; the run before it had two other scenes' checks
fail once each, the jelly's stillness by 16 pixels of 1 and the autumn's script time, 2.02 ms
against 2, under load, and both passed on this run, the block 30 checks):

- **The skull.** 1.15 wide, 1.35 tall and 1.05 deep, turned 12 degrees; 130 icing lines on the 1920
  page and 66 on the small one (about 140 and 70 asked), 31862 and 14792 vertices; 1133 ligules in
  the crown at Petal density 60 (516 at 0, 1569 at 100); 2100 petals in the bed (150 at 0, 3500 at
  100; 700 on the small page).
- **The piping hand.** One line under the hand at a time, 15% of a voiced place's lines on the
  mean, 4 hands at once on the median, the bead 8.7 px across on the 1920 page.
- **The idle wave.** At its middle it wets 38% of the icing's length past half (the spike's 1%);
  in the render suite 2367 more pixels of deep colour on the face than between waves.
- **The candles.** 22.0 degrees on the median syllable of loud talk at Candle flicker 50, 24.7 at
  the ninetieth percentile, 40 at 100; their light within 6.0% of rest under Node, 0.940 to 1.059 in
  the render suite, the same at every step in loud talk as in silence.
- **The temperature.** Of the face's deep colour beyond silence's, 1.00 warm under the recorded
  150 Hz voice and 0.20 under the 220 Hz voice (0.23 on the small page); music both halves alike
  (0.75), the cool pair's pixels of any colour 20 times silence's.
- **The visit.** 58 of the path's 148 petals laid at 0.4 s, all by 0.8 s; the two petals at least
  0.79 and 0.77 of a petal's width apart through the birth (the spike's 0.13); the monarch 76 px
  across on the 1920 page at 4.8 s and 37 px on the small one, 86% of it there over the backdrop.
- **The light.** At most two pulses in any second at the eyes, the crown, the tall left candle and
  the whole scene (at most 2 at the candle through a visit with peaks), no WCAG general or red
  flash.
- **The cost.** Script and whole frame talking 1.19/2.68 ms, then script mean, 99th percentile and
  whole frame through the visit 1.24/1.90/2.66 (Valentine's hearts beside it 0.76/2.09, then
  0.82/1.20/2.12), with two other builds' suites running; 19 programs made on the first frame and
  none after it; the longest frame of script after the first, through two visits, 3.1 ms, the better
  of two passes (the spike's first knock 6.5 ms).
