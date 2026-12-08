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

## Review focus

- The peak rule at every stage of the set piece, a peak in its rest, steady thumps and a loud voice:
  none stuck, the voice answered between set pieces, accents held to their limits.
- A pop as the mic opens or is asked for again, before and after a set piece.
- The light's pulses: at most two in any second in every state, counted from rendered frames.
- The small page and Egg count 100 with the camera drifting its furthest: nothing at the edges.
- Every egg's outline over grey 30 and 217: the fresh ivory, the dyed stages, the wet egg of the
  knock, the finished egg.
- The writing: where it sits for each voice, its gaps, its motifs, its bend, its dips and its wear.

## Found during the build

- The spike's turn to the most-written side kept a profile whose middle and end did not meet (the
  turn jumped at its last quarter) and could run faster than a turn in 6 s; and a half turn cannot be
  made between 1.7 s and 4.8 s at a turn in 6 s with its speed eased in and out. The turn now takes
  8 s a whole turn (2.4 s at the least), the shorter way, face-on by 5.7 s at the latest, and the
  varnish, the hold, the flight, the fresh egg and the answer come later (the spec's departures).
- The hare's body tubes were wound inside out (a body tube's sections go round its spine the other
  way from an ear's), so the bolting hare was lit from inside and read pale grey; every triangle now
  faces out, checked against its normals under Node.
- The catkins were black (their colours were never laid); fixed.
- A cell's stamp is kept as a 32-bit float, so a cell written in the step the wear's once-a-second
  pass ran could read a hair after now, an age of 999.99 s, and be worn away at once (in the shader,
  drawn worn for that frame). Its age is now taken as 0; a Node check writes such a cell at
  524.00004 s and keeps it.
- The nest's top layer (Egg count 70 to 100) lay through the bottom one: its eggs were put on a small
  circle and never relaxed. The seats are relaxed in three dimensions, the top layer 1.6 radii higher
  (no two eggs nearer than 0.91 of two radii at their ends, every count on both pages).
- With the brief's rates (the fine pitch at 1.5 a second, measured against the course's pitch at
  0.8), a lively voice's bend was 0.016 of a course on the mean; measured from a drone at 0.25, the
  fine pitch at 3, past a dead zone of 0.12, it is 0.148, and a monotone's and a jittering voice's
  stay level (0.000 and 0.025).
- On the small page the nest's front and the moss's grass reached the canvas's fade at the foot (52
  to 62 pixels lit in its outer 3 px every frame); the frame is now 2.85 high round y 0.83 on both
  pages, the nest 0.2 further back (at z 0.15, not 0.35) and narrower at ten eggs, its twigs shorter
  and above the moss, the hazel's tips lower.
- The wet dark egg's sheen and the finished egg's varnish lit their very edge, so over grey 217 the
  outline came to 8.2 and 6.3 (CIE76 dE, least of twenty rows); a dark egg's last rows are now drawn
  down and kept free of the lights' and the sky's highlights, and the wet reflection is held down a
  little: 30.9 and 16.1, with the dark-page figures 15.9 and 21.6.
- A finished egg took the style in force when it landed, not when it was finished; it now keeps the
  style it had as it left the ring.

## Breaking it on purpose

In a detached worktree (`.worktrees/easter-eggs-mut`, made and removed for this), `overlay/easter.js`
was broken one way at a time and the checks run against it. Under Node (the `[26i]` section), each
caught: no dead zone in the bend; the bend from the course's pitch; the fine pitch as slow as the
drone; a turn twice as fast; the turn the long way round; the top layer of the nest too low; the
float stamp's fix taken out; no mic re-arm; seven accents; accents 1 s apart; no motif hysteresis;
sitting up at Bunny chance 50; hops each 4 s; nest hops too high and too often; no style fade; the
finished egg's style taken late; no wear; no pauses; dips each 6 s; music taken for a voice; the
melt and the gleam earlier; a 6 s rest; the hare never back; the course rule at 6 not 7.5; every
course's row marked for a cell; 32 cells on the small page; the hare inside out; a step a frame.
Four slipped at first and their checks were tightened: the float stamp (now written at a time whose
stamp reads after it), the mic re-arm (now also asked for again with the mic on all along, where the
shatter machine's own re-arm does not cover it), accents 1 s apart (now 30 peaks 0.35 s apart, the
nearest two accents measured), dips each 6 s (now the cell count at each dip). One break was
harmless (every row of a slot marked when a slot is cleared, at a layout or a fresh egg only).
The render breaks are listed with the final figures below.

In the picture (the render block's parts run alone through a harness against the same worktree), each
caught: a dark egg's edge not drawn down and its highlights let back onto it; the dark band at the
outline taken out; the fresh egg rising through the ring, cut flat at it (the spike's way); the whole
texture sent every frame; the canvas's fade taken out; the spike's frame; the shell ignoring the style
fade; Reveal sensitivity, Bunny chance, Egg count and Camera drift each ignored; a bead flickering at
3 Hz; the melt's ring hidden until a knock, so its program is made at the knock; the style fade
skipped in the arithmetic. One slipped at first: the wet egg's sheen put back (its outline over grey
217 fell from 30.9 to 15.1 under a limit of 10); the limit is now 20.

## Final figures

- `npm run verify`: 2077/2077 (the Easter Eggs section `[26i]` 46/46), on its first run on the
  final code. The totals on main were 2031 and 1355.
- `npm run verify:render` (`SB_HTTP_PORT=7577 SB_WS_PORT=8191`): 1370/1370 on the final code (the
  Easter Eggs block 15/15; with the scene's re-selection and its place in the every-effect pass, the
  old Pattern knob check gone). Two earlier full runs, made while two sibling builds ran their own
  suites and OBS was live, each failed one check, the same one, untouched here: the autumn ring's
  cost (script time through its thump 2.06 and 2.12 ms against a limit of 2, its 99th percentile
  once 3.1 against 3); it passed on the final run.
- The cost, the better of two passes with every setting at its heaviest: script and whole frame
  talking 1.07/2.17 ms, then script mean, 99th percentile and whole frame through a set piece
  1.03/1.40/2.08 ms; 17 programs, all on the first frame.
- The figures in the spec and in `docs/EFFECTS.md` are those of these runs.
