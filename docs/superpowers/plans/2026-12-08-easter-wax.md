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

## The first review

Independent reviewers examined the build and a second reviewer confirmed thirty findings. Each was
fixed with a check that fails without the fix (run against the build's code before it, and, for the
gaps, against the reviewers' breaks in a detached worktree, `.worktrees/easter-eggs-brk`, made and
removed for this).

- **On air.** The bead followed the raw level up at 4 a second, so its light pulsed three times a
  second under the recorded kick (and a level beating 3 to 8 times a second pulsed it as often). It
  now follows the level twice over, up at 3 and down at 1.5 (a beating level swings it 0.028 at the
  most, under Node), and the render block reads its pulses from frames with only it and its halo
  drawn (once a second at the most), under the kick, the talk, the music and the kick at Gain 200%,
  and a level beating 3 and 6 times a second. The bead's box read with everything drawn still counts
  three small pulses in a second under the music at Gain 200%: the bolder cells written on its beats,
  rises of 0.01 to 0.02, not the bead's; it is not limited (the second reviewer found the same).
- **Wrong, fixed.** The finished egg's worn writing came back at the melt and was cleared during the
  set piece (the shell now wears each egg by its own clock, held at its knock, and the wear's pass
  waits out a set piece); Egg count moved down and up within 1.2 s left the nest short (every seat is
  filled once a slot is free), and its eggs sank over 1.2 s, not at 4 a second (they sink at 4 a
  second now; the set piece's oldest still over 1.2 s); the hare knocked while sitting up lost its
  body for 0.3 s, and a hop snapped back to where it began (it gathers from where it was); the fresh
  egg cast its whole shadow while unseen (the eggs' shadow takes each egg's fade and clip); a rosette
  from a knock in a silent rest waited a minute or more, onto the next egg (it is let go after 2 s,
  and at a reveal); the ears' swing grew while the hare was away (at rest while it is); the rosette's
  pairs were never sized by the voice (they are its shares); at Bunny chance 50 the bolting hare was
  seen whole (the long grass now runs along its way and the hare is not drawn under its tops, its
  back, ears and scut over them); through the varnish's gloss the finished egg's outline over grey 217
  fell to 9.2 (the cut reaches further in while the gloss is part way; revealed lines darken toward
  a dark egg's outline: 15.2 at the least, 21.3 on an egg written for 36 s, which had fallen to 11.0);
  after a minute of talk a 150 Hz voice's arm rose above a 220 Hz voice's (a voice's belts are its
  course and the one beside it toward its pitch: the arm keeps showing the pitch, as the owner's first
  ruling has it; the egg is written in two courses a voice).
- **Check gaps, closed.** Under Node: the bead's rates, the trail's cooling and the key light; the
  collar's spring and no writing while it travels; music below a followed clearness of about 0.43;
  every cell's stage and the grounds by turns; the accents' effects; the nest's, hare's and catkins'
  reactions and paces; the bolt's whole body and its legs under the grass; the flash rules read from
  the scene each step; a hot mic and Gain; the frame rates with the beats heard at each. In the
  picture: ruling 2 (the shell's dyes, the near-black wax, each line in its stage's colour on the
  knock's ground); the hare sitting dark and on the bolt; the mic and Idle animation off, and off
  mid-set-piece; the small page's forms and stroke floor; the outline mid-melt and through the
  varnish. Two clauses that could not fail were dropped or made to fail.
- **Documents.** The spec's ruling rings on the small page, the music threshold, the sink rate, the
  belts; `tools/input-readers.mjs` group 15's names; the render suite's header; the nest's move (0.2,
  not 0.13).

Breaking it on purpose again: under Node each of these failed a check: a cell's stage lost, the
grounds all black, the bolt drawing only the ears, the sitting hare not darkened, the bolt's cut taken
out, the dip late, the gleam early, the bead deaf to the level, the bead at its old rates, the cooling
fixed, the key light fixed, the collar snapping, the collar underdamped, writing while travelling, no
bead press in the rest, a set piece's accent doing nothing, no beat kick, no knock jolt, the arm not
swinging back, catkins shivering each 0.05 s, gleams each 0.05 s, a beat never taken, beats let go
with a frame, each row straight from the band, music below a clearness of 0.05, the wear by `live`. In
the picture: the wax amber, every line ivory, every dye ivory, every ground black (in the shader and
in the scene), the fresh egg's shadow put back, the bead at its old rates, the scene stepping with the
mic and Idle animation off, the small page told the large page's forms and stroke floor, the
varnish's cut put back, the lines' edge put back, the hare's cut ignored by its shader, the bolt drawing
only the ears, the sitting hare not darkened. The fresh trail with no glow now passes, as it should
(it was caught before only by the bead's pulses read with the egg in the box).

## The second review

Independent reviewers examined the build again and a second reviewer confirmed sixteen findings. Each
was fixed with a check that fails without the fix, run against the code before it and against the
reviewers' breaks (and some more) in a detached worktree (`.worktrees/easter-eggs-brk`, made and
removed for this).

- **Wrong, fixed.** At Bunny chance 100 the third bound took the long grass's cut away at its start,
  with the hare still down in the grass, so the whole hare popped into view in one frame (0 to 1830
  of its 2313 pixels). The cut now stays at the grass's tops and the hare leaps out of the grass and
  back in: its pixels change by at most 0.38 of its largest in a frame (render suite, both pages, Bunny
  chance 50 and 100), and the share of its points seen by at most 0.40 (Node), where the pop was 0.79
  and 1.00. On the small page the cut at the 1920 page's grass left the hare's back a flat-bottomed
  slice in open air, the grass hidden behind the nest's larger eggs: there the long grass and the
  bounds are now 1.35 times as high and the grass's blades 150, and on both pages the cut follows the
  grass's tops, a little lower toward the end of the way; at Bunny chance 50 the hare's lower edge
  lies on the scene in 75% of its columns on the small page (56% in the third bound, where it was
  21%) and 79% on the 1920 page (76%, where with the cut flat along the way it was 33%).
- **Fixed in the picture.** On the small page the varnish's gleam crossed the outline's few pixels,
  and the finished egg's outline over grey 217 fell to 5.2; the gleam is kept off a dark egg's outer
  half and the outline holds at 14.7 every frame of the varnish (15.2 on the 1920 page). The fresh
  egg's shadow was dithered by a hash of the shadow map's own texels, a grain that stayed on the ground
  as the egg moved; a 4x4 ordered dither, which the soft shadow's filter smooths, makes an even part
  shadow (the share cast spreading 0.06 to 0.09, where the hash spread 0.15). The small page's stroke
  floor was told the shader in page pixels though the kit draws that page 4 times over, so it was half
  a pixel, not 2: it is now told in the shader's own pixels (`minPxOf`), and the thinnest stroke
  measures 2.66 px with its antialiasing (1.23 before). The knock's "ears shoot up" was never drawn: the ears now shoot up on
  their spring through the bolt's wind-up (1.21 times as long 0.08 s after the knock).
- **The documents.** "A higher voice's arm is never under a lower one's" holds for voices more than
  two courses apart (48 pairs of steady voices under Node), not for any two: voices half a course apart
  write in each other's courses (44% of the steps crossed); the spec, `docs/EFFECTS.md`, the module and
  the check now say so. The spec's red flashes are given with their limit (none), and the check allows
  none.
- **Check gaps, closed.** Under Node: the wear's pass waiting out a set piece (the scenario's oldest
  cell is now 199.25 s old at the knock); the collar's spring (its three figures held to the 1/60 s
  step they are read on, so 2.75 and 3.25 Hz, or a damping ratio of 0.55 or 0.65, each fail); the
  accents' and reactions' effects as drawn and moved, not their counters (the bead's press in its
  glow, a gleam handed to the shell, a shiver's kick, the sway, a twitch's swing, the ears turned to a
  loud syllable, the settling rock, music's beats written bolder); only the ears drawn at rest and on a
  hop; the bead's light on the shell following the bead, not the level; a knock at Bunny chance 20
  bolting. In the picture: the finished egg's held wear (its lines unchanged in the nest 15 s on,
  where by the live clock they would be gone), replacing a test of the shader's text; the small page's
  four forms each alone, off the rows of the large page's ruling rings; the key light's intensity in
  the scene; an upper bound on the hare's pixels at rest; the revealed lines' darkening held to 18 on
  the egg written for 36 s and the finished egg (its removal gave 14.5 and 15.4).

Breaking it on purpose again (35 breaks under Node, 18 in the picture, on the final code): under Node
each of these failed a check: the third bound's cut taken away at its start (as before the fix), eased
away over a tenth of a second, or never there; the small page's cut at the 1920 page's grass; the cut
flat along the way; the whole hare drawn in its form, or on a hop; the knock's shoot-up taken out, or
kicked and not drawn (as before the fix); the bolt only from Bunny chance 50; the collar at 2, 2.5,
2.75, 3.25, 3.5 and 4.5 Hz, at damping ratios of 0.5, 0.55 and 0.65, and at 1.5 Hz and 0.7; the wear's
pass through the set piece; the hero or the nest eggs handed the live clock; the bead's press or a nest
egg's gleam not drawn; the catkins' shiver kick taken out, its count kept; a twitch's swing nothing, its
count kept; the ears never turned to a loud syllable; no settling rock, or one of nothing; no sway;
music's beats no bolder; the bead's light, or its glow, on the raw level; the small page's stroke floor
unscaled. In the picture each of these failed a check: the third bound's cut taken away (the pop, 0.79
and 0.54 of the hare a frame); the small page's grass as the 1920 page's (its third bound's edge on the
scene 43%), and with the cut flat along the way as well (21%, and 33% on the 1920 page); the gleam let
onto the outer half again (5.2); the hash dither again (spreading 0.15 and 0.16); the wear by the live
clock, or from the live age with the line still naming the held clock (the lines 3166 pixels from a
blank egg's and gone 15 s later); the stroke floor unscaled (1.23 px), or 1.5 px (2.07 as measured);
stripes with 8 rings, ears with 8 grains, teeth with their needles, the rosette as the large page's,
each on the small page (202, 51, 1 and 1 pixels from the large form); the whole hare in its form (4555
pixels); the key light held (1.92 loud); the lines' darkening taken out (14.5 and 15.4), or 0.35 in place
of 0.75 (17.6). One slipped: the cut flat along the way with the grass laid as tall along it, which is
the same picture; it is caught under Node.

## Final figures

After the second review (the figures of the runs before it are kept below them):

- `npm run verify`: 2101/2101 (the Easter Eggs section `[26i]` 70/70), on its first run on the final
  code.
- `npm run verify:render` (`SB_HTTP_PORT=7577 SB_WS_PORT=8191`): 1380/1380 on its first run on the
  final code (the Easter Eggs block 25/25), while two sibling builds ran their own suites and OBS was
  live.
- The cost, the better of two passes with every setting at its heaviest: script and whole frame
  talking 1.04/2.15 ms, then script mean, 99th percentile and whole frame through a set piece
  1.01/1.50/2.04 ms; 18 programs, all on the first frame.
- The figures in the spec and in `docs/EFFECTS.md` are those of these runs.

After the first review:

- `npm run verify`: 2094/2094 (the Easter Eggs section `[26i]` 63/63), on its first run on the
  final code.
- `npm run verify:render` (`SB_HTTP_PORT=7577 SB_WS_PORT=8191`): 1375/1375 on the final code (the
  Easter Eggs block 20/20). The run before it, made while `npm run verify` ran beside it and two
  sibling builds ran their own suites, failed two cost checks untouched here, the autumn ring's and
  the lanterns' (script time through their thumps over 2 ms); both passed on the final run.
- The cost, the better of two passes with every setting at its heaviest: script and whole frame
  talking 1.20/2.44 ms, then script mean, 99th percentile and whole frame through a set piece
  1.13/1.70/2.30 ms; 18 programs, all on the first frame.
- The figures in the spec and in `docs/EFFECTS.md` are those of these runs.

Before the first review:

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
