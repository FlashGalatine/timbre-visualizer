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
   and, once 3 s pass with none, eased to the middle at 0.5 a second.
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
  is 3 times as large, 37 px. (The first review found its wings still in the canvas's faded top on
  later visits and as it left; the frame and its size changed again, below.)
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

## What the first review found

Independent reviewers looked at the build for what would be seen wrong on air and for promises no
check held; a second reviewer confirmed 33 findings. Each fault of the picture has a check that
failed on the build for the review's reason and passes now; each gap has a check that fails with
the review's break of the module (in a detached scratch worktree, `.worktrees/muertos-r2`, removed
after), Node's section against a copy of the module and the render block against the scratch
worktree.

- **The small page's monarch.** From the third visit on it perched on the high middle heads, its
  wings in the canvas's faded top, and was not drawn at all from its perch to its leave; on every
  visit it blinked out at the top of its loop and was gone 0.05 s into its leave-taking. It now
  always perches on the outer side head on its path's side, and the frame there is 3.4 by 2.8
  round the 1920 page's middle (the monarch 3.2 times as large, so it is still about 35 px): under
  Node, four visits on each page at Camera drift 0, 50 and 100, it is seen whole from its birth to
  the end of its hold and leaving for at least 0.83 s (on the build, alpha 0 and 0.02 s); in the
  render suite, four visits on the small page at Camera drift 100, 445 to 517 pixels and 34 to 37
  px across at 4.8 s and still seen 0.6 s into its leave (on the build, 0 pixels on the third and
  fourth). The frame's middle is now the same on both pages. (Both "leaving" figures read its alpha
  alone; the second review found it inside the dome meanwhile, below.)
- **The flower under the monarch.** Petal density lowered during a visit shrank the head it perched
  on away, leaving it in the air; that head is held grown from the knock until it leaves.
- **The idle wave** snapped on or off in a frame as the mic switched; its strength now moves at most
  4 a second.
- **The drift's ground** only ever rose; it is now the petals lying on it, lowered as they sink.
- **Taller flames.** The review worked out that the glow's quad grows 7.6% with a flame 1.4 tall and
  read it as 16% more light. On the canvas it is not: stood 1.4 tall rather than 0.9 the glow round
  the tall left candle adds 0.99 of the light (its middle rises with the flame), and held to one
  size it added 0.81. The glow was left as it was and the claim is now backed by that reading.
- **The first knock.** Measured on a page opened afresh, it is about 4 ms of script (a later knock
  1.5 to 1.9 ms, without the rehearsal 7.3 to 8.3 ms in that run, 6.9 to 10.6 ms over the second
  review's runs and this round's): better than the spike's 6.5 ms, not "like any
  other" as the spec said; running the rehearsal 4 or 12 times only took it to 3.4 to 4.3 ms. The
  spec says so now. The old check (the longest frame under 6 ms) could not fail; the new one asks
  the first knock's frames under 5.5 times the median frame before it (the build 3.2 to 4.0; "with no
  rehearsal 6.6 to 8.3" was one run's figure: the second review measured 6.00 and 5.41 for the better
  of three, so it is now under 5.0 against a finer measure, below), and the slots searched 24 a step
  is checked under Node.
- **Checks added or tightened** (each failing with its break): the hold read at every step and on
  the canvas at 5.7 s; the clearing's way on the canvas at 7.0 s (the lower half near silence's,
  the upper still held); sequin glints and music's fronts at most once each 0.6 s, an accent never
  dimming the flames; the light's swing read as its spectrum (under 5% of its power above 2 Hz); the
  leave-taking's turn and its way to the upper right; the path loosened and the flames given back
  in the clearing; each sequin glinting once in the welcome, and the welcome as deep after the
  220 Hz voice as after the 150 Hz one; the breath leaning each flame away and out, the draught's
  bow along its way; the step's sheds on the iced side, the handfuls and the accent's puff; the
  ruffle, the shiver, the border's gloss, the fresh gloss and the accent's one-sided front as
  dressed; the nozzle's bead and the drying's order read from the canvas with the skull posed; the
  small page's candles, lights and petal size as dressed and its bold monarch uniform as handed;
  the dry lean easing back; the mic re-opened (the `timbre:mic` word, and a stall through build()
  and update()); no visit with the mic off through the shatter machine; the README's count of
  effects. Two terms that could not fail went.
- **The documents**: the bead as the shader draws it (1.71 times the dry line, 1.48 times the wet,
  10.3 px; the documents had the constant's 1.45 and 8.7 px), loud shedding 5 × `SHED` a second (20
  times the silent rate, not 5), the skull 1.335 tall, the pitch held 3 s then eased at 0.5 a
  second, the small page's crown always five heads, the monarch's spots left out there, the path's
  petals at Petal density 0 taken from the bed's ring (a departure from the brief), the first
  switch's freeze in an OBS session, and `docs/EFFECTS.md`'s count of seasonal effects that read
  `slices`.

## What the second review found

Independent reviewers looked at the build after the first round; a second reviewer confirmed 11
findings. As before, each fault of the picture has a check that fails on the round's last commit
(`757efdd`) for the review's reason and passes now, and each gap has a check that fails with the
review's break of the module, made in a detached scratch worktree (`.worktrees/muertos-brk`, removed
after): Node's section run alone against it, and the render block run alone against it.

- **The monarch flew through the skull** (on air). Leaving from a flower left of the crown's middle
  on the 1920 and 1440 pages (heads 6, 8 and 10, picked on the fourth and eleventh visits at the
  default Petal density), its way to the upper right crossed the dome: its body was inside the sugar
  for 0.52 to 0.68 s while its alpha was 1, and from heads 2 and 4 it passed behind the crown; on
  the small page, from head 4, it grazed the dome and went behind the crown. The checks read only
  its alpha. Now, from a flower left of the middle, it comes forward as it lifts off (and from a low
  one rises more), so it crosses in front of the crown and the dome (`LEAVE_LEFT`). Under Node, from
  every flower it can perch on, on each page at Camera drift 0, 50 and 100, it is seen for at least
  0.85 s without a break: its alpha over 0.5, its body outside the sugar with the camera's line to
  it clear of the sugar and the other heads, a third of its wing points seen at least; its body
  never within 0.11 of the sugar (on `757efdd` seen 0.07 s, its body 0.45 deep in the sugar). In the
  render suite its footprint is read through the leave-taking, not its alpha: on the 1920 page
  through four visits (heads 0, 7, 3 and 6) 0.39 to 1.27 of its perched footprint at 6.4, 6.65 and
  6.9 s, and on the small page 178 to 304 pixels at 6.4 and 6.9 s.
- **Drift petals left lying on nothing.** A petal kept the height it landed at when the petals
  under it sank (the oldest first: the bottom of each stack). Each now keeps how many of its cell's
  petals lie under it (`pUnder`), and comes down as far as the ground under it when one of them
  goes. The check reads each petal's height against the petals of its cell that came to rest before
  it (on `757efdd` up to 0.05 over them).
- **The drift's ground was checked on one way of leaving.** The check ran only the drift's cap
  sinking the oldest; now also 30 s of loud talk and 150 s of silence (they sink by age, 341 of
  them) and five minutes of it at Petal density 100 (the pool runs out and takes 125 back), the
  ground cell by cell and each petal's height in all three. Taking `driftLeave` out of either way
  is caught (the ground 0.048 and 0.012 above what lies on it).
- **Flash safety could not tell 0.6 s from 0.31 s.** The talk's syllables came 0.3 s apart. The rule
  itself is now asked at every step: a glint asked of each sequin every step for 5 s, and music's
  fronts with a beat every step for 20 s, each given once each 0.6 s and the next within a step of
  it. Glint limits of 0.45 and 0.31 s and a music limit of 0.55 s are caught.
- **At Petal density 0 to 2 on the small page** some of the path's slots found no bed petal within
  0.6 and were filled by petals the middle head dropped (which fell the skull's height, and at the
  clearing hopped back up to the crown and lay there as drift petals). The slots now reach 0.9
  (`SLOT_REACH`), the head's drop is gone (a slot with no bed petal near would be left empty), and
  under Node every slot is filled from the bed on both pages at Petal density 0, 1, 2, 3 and 100
  through four visits from either side (on `757efdd` 10 of 12 on the second and fourth visits at
  0), the farthest 0.70 away; a reach of 4 cells again is caught.
- **"Seen leaving for 0.8 s"** was checked as "alpha over 0.5 at some moment 0.6 s in". Now from 6.2
  s until it first falls to 0.5, at least 0.8 s (0.85 on every page), and in the render suite its
  alpha at 7.0 s as well. The leave's fade from 6.4 s and a blink from 6.3 to 6.5 s are caught.
- **The perched flower held from the knock** was checked with Petal density moved 3 s into the
  visit; it is now moved at the knock, and a hold that starts at the flight's end or at the landing
  is caught.
- **The first knock's timing** separated rehearsal from none by about 9% on a clock that ticks in
  0.1 ms. That the rehearsal ran is now read: the module counts the visit's code as it runs on any
  skull (`ran()`), and before the first knock a page has run a visit, an accent and a clearing. The
  cost is now the knock's frame against the interquartile mean of the sixty quiet frames before it,
  under 5.0 for the better of three pages: as built 3.0 to 3.9 (a page alone 3.0 to 5.4 on a busy
  machine), nine pages with no rehearsal 6.0 to 7.2 (6.9 to 8.2 ms). With the rehearsal left out the
  read fails outright, and the time as well (6.02, the better of three).
- **The small page's bold monarch** was checked only as a uniform's value. It is now read in pixels:
  at 4.8 s into each of four visits its footprint's near-black pixels (veins and margin) 187 to 217
  against 82 to 88 with the bold uniform held at 0 for a frame, and its pale ones (the spots) 0 or 1
  against 25 to 32. The small page drawn as the 1920 page draws it is caught.
- **The nozzle's bead** was a hand copy of the shader's formula. The raise is now written once in the
  shaders' shared source (`iceRaise`, used by both vertex shaders), and the check reads every number
  it uses from that source (`ICE_GLSL`, `ICE_BEGIN`, `GLOW_VERT` exported for it); the gloss's raise
  taken out of the shader is caught. The figures (1.71 times the dry line, 1.48 the wet, 10.3 px) are
  unchanged.
- **The accent's puff** was sampled five times; now 150 accents back to back, 3 to 6 petals each, and
  3 to 7 is caught.

## Final figures

From the last full runs on the branch's last code, after the second review's round (`npm run
verify`: 2112 of 2112, section `[26i]` 81 checks; `npm run verify:render`: 1392 of 1392 on its
third run (the first two failed only other scenes' timing checks on a busy machine: the lanterns'
cost twice, the autumn ring's stillness and cost and the fireworks' cost once), the block 37
checks, passing whole in all three):

- **The skull.** 1.15 wide, 1.335 tall and 1.05 deep, turned 12 degrees; 130 icing lines on the 1920
  page and 66 on the small one (about 140 and 70 asked), 31862 and 14792 vertices; 1133 ligules in
  the crown at Petal density 60 (516 at 0, 1569 at 100); 2100 petals in the bed (150 at 0, 3500 at
  100; 700 on the small page).
- **The piping hand.** One line under the hand at a time, 15% of a voiced place's lines on the
  mean, 4 hands at once on the median; the tip as the shader raises it 1.71 times the dry line and
  1.48 times the wet line behind it, 10.3 px across on the 1920 page; on the canvas the front's
  change 1.33 times as wide at its tip as 0.1 behind it.
- **The idle wave.** At its middle it wets 38% of the icing's length past half (the spike's 1%);
  in the render suite 2367 more pixels of deep colour on the face than between waves.
- **The candles.** 22.0 degrees on the median syllable of loud talk at Candle flicker 50, 24.7 at
  the ninetieth percentile, 40 at 100; their light within 6.0% of rest under Node, 0.940 to 1.059 in
  the render suite, the same at every step in loud talk as in silence, none of its swing's power
  above 2 Hz; a flame stood 1.4 tall rather than 0.9 adds 0.99 of the glow's light and is 1.01 times
  as bright on the mean.
- **The temperature.** Of the face's deep colour beyond silence's, 1.00 warm under the recorded
  150 Hz voice and 0.20 under the 220 Hz voice (0.19 on the small page); music both halves alike
  (0.75), the cool pair's pixels of any colour 20 times silence's.
- **The visit.** 58 of the path's 148 petals laid at 0.4 s, all by 0.8 s, every slot of the path
  filled from the bed at every Petal density on both pages (the farthest 0.70 away); the two petals
  at least 0.79 and 0.78 of a petal's width apart through the birth (the spike's 0.13); the monarch
  76 px across on the 1920 page at 4.8 s and 34 to 37 px on the small one through four visits, 82 to
  86% of it there over the backdrop, drawn bold (187 to 217 near-black pixels against 82 to 88, its
  pale spots 0 or 1 against 25 to 32); leaving from every flower it can perch on, seen for at least
  0.85 s without a break under Node, its body never within 0.11 of the sugar, and on the canvas 0.39
  to 1.27 of its perched footprint at 6.4 to 6.9 s on the 1920 page, 178 to 304 pixels on the small
  one; the drift's petals each exactly as high as those under it raise it, whichever way they leave;
  the face held in colour at 5.7 s (32381 pixels of deep colour, 32387 at 4.8 s) and drying from the
  chin up at 7.0 s (its lower half 8823 against silence's 7819, its upper half 15981 against the
  hold's 16001).
- **The light.** At most two pulses in any second at the eyes, the crown, the tall left candle and
  the whole scene (at most 2 at the candle through a visit with peaks), no WCAG general or red
  flash.
- **The cost.** Script and whole frame talking 0.98/2.27 ms, then script mean, 99th percentile and
  whole frame through the visit 1.07/1.40/2.18 (Valentine's hearts beside it 0.67/1.54, then
  0.68/0.90/1.50), on a machine shared with two other builds and OBS; 19 programs made on the first
  frame and none after it; on a page opened afresh the first knock about 4 ms, 3.0 to 3.9 times the
  interquartile mean of the second before it, the better of three pages, a visit, an accent and a
  clearing run before it (the spike's first knock 6.5 ms).
