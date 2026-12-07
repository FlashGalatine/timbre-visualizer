# Valentine's Day scene: implementation plan

**Goal:** rebuild `valentines-hearts` as a kit scene from the approved spike: Heartstrings, one
heart made of small paper hearts on silk threads round a ruby-glass heart that beats in an open
heart-shaped window; the voice turning columns of hearts to their gold through Summer's ear and
Lunar's share rule, and a thump of the mic loosing Cupid's arrow (the threads parting, the arrow
lodged through the ruby, the heart turning gold ring by ring, the arrow dissolving, the gold
draining back), after which the voice is answered again; with the owner's three rulings (the arrow
stays lodged through the ruby; the ruby hangs in an open heart-shaped window; voiced hearts are held
gold while their band sounds) and the seven things named worked on: music turning both lobes; 150 Hz
and 220 Hz looking different in one still; the threads visibly parting; the gold wandering; crimson
of about 70 over grey 30 without going pink; the motion; and what the spike never exercised.

**Architecture:** `overlay/valentine.js` assigns `globalThis.TimbreValentine` (valid as a classic
script and as a module): arithmetic first, `definition()` last, as `lunar.js`. The factory file
becomes the kit's one line. The heart is stepped at 1/60 s from its own seeded generator, in fixed
typed-array pools; `dress()` only reads it into a sheet. Every peak goes through the real
`TimbreHelix.createShatter` machine by way of `heedMachine`, under Lunar's one rule.

**Spec:** `docs/superpowers/specs/2026-12-06-valentines-hearts-design.md`.

## Global constraints

- Effect id `valentines-hearts` and its name stay; a saved `heartDensity`, `pulseStrength` and
  `cupidChance` are kept with their defaults (50, 50, 40), each doing what it says across its whole
  range; new `cameraDrift` 50.
- No `Math.random`, clock or `slices` in the module; the log bands only through `loudness()`. No
  model, image, font or texture file. No figure of Cupid, no faces, no text. No object or array made
  in a step or a frame; no number that is not a number.
- One peak rule, Lunar's: a peak while the set piece is on or in its 10 s rest is an accent, any
  other peak an arrow. `heedMachine` keeps DNA's 0.4 s with the mic on before a peak is heard.
- The light pulses at most twice in any second, counted from rendered frames.
- Nothing drawn at the canvas's edge, in any frame, at any setting, drift or Scene placement.
- With the mic and Idle animation off no step is taken; with the mic off no arrow is loosed.
- Nothing snaps: at a thump, a peak at any moment of the set piece, a setting moved in one go, the
  mic going off and on, a long frame, a tab hidden for thirty seconds.
- Script time under 2 ms a frame on the mean talking and through a set piece, its 99th percentile
  under 3 ms, a whole frame under 7 ms; no program made after the first frame.
- Checks that can fail: what each should come to written out from the design's numbers, never read
  from the module's constants; behaviour driven wherever it can be, not the source read.
- Comments state only numbers the code uses. Every figure in the documents measured on the final
  code. Tests never touch ports 7474, 8080 or 9222.

## Files

- Create `overlay/valentine.js`; rewrite `overlay/factories/valentines-hearts.js` (one line); the
  2D effect goes with it.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; `cameraDrift`.
- The three overlay pages: load `valentine.js` after `lunar.js` (patched by script).
- `verify.mjs`: section `[26h] valentine's day`; the checks that list the scenes, the seasonal 2D
  effects and the readers of `slices`.
- `verify-render.mjs`: block "Valentine's Day"; the textures table (5).
- `tools/input-readers.mjs` and `tools/input-replay.mjs`: the hearts out of the seasonal effects
  that read the slices, a group of their own (14); the guard's seasonal effect on the slices is now
  the Día de Muertos skull (first the Easter eggs, whose frame the slices do not move: below); one
  line of `tools/input-expectations.json`.
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The view, the settings and the sound.** `project`, `orbitAt`, the four settings' shares,
   `runOf`, `loudness`.
2. **The heart and its ear.** `createHeart`, `lay`, `layOut`, `fit`, `rand`, `voiceStep`, `hear`,
   `looks`, `snapLooks`, `levels`.
3. **The columns.** `markOf`, `columnStep`: the share, the score, the tiredness, music by lobe, the
   idle wave.
4. **The hearts and the threads.** `heartStep` (the pitch's lead, the travel down a thread, the
   kicks and the winding, the room's air, the sibilants), `threadStep`, `threadAt`.
5. **The heartbeat, the rings and the ruby.** `beatStep`, `lub`, `ring`, `ringStep`, `rubyStep`.
6. **The arrow and the set piece.** `loose`, `arrowStep`, `part`, `strike`, `thump`, `accent`,
   `heedMachine`, `heedGap`, `setStep`.
7. **The pools.** Motes, dust and confetti; the foot band.
8. **What is drawn.** `createSheet`, `dress`.
9. **The scene.** `definition()`: the paper heart, the ruby and the arrow made in code, the
   shaders, build, update, debug; the factory; the config; the pages; the readers.
10. **The seven things**, each measured.
11. **Render checks.** The block, with the heart made again from the arithmetic frame for frame and
    what three.js is handed held against what it dressed; the recorded speech at 150 Hz and 220 Hz
    and the recorded music; crimson and gold on dark and light; the light's pulses from every
    frame; each setting; every setting at its most through two arrows on all three pages; the small
    page; the cost beside the lanterns'.
12. **Documents, stills, deliberate breaks.**

## Review focus

- The peak rule at every stage of the set piece, a peak in flight, steady thumps and a loud voice:
  none stuck, the voice answered between set pieces, accents held to their limits.
- A pop as the mic opens, before and after a set piece, at page load and with Idle animation on.
- The light's pulses: at most two in any second in every state.
- The small page and Heart density 100: nothing at the edges; the ruby inside its window.
- The gold: where it sits for each voice, how it wanders, how it drains.

## Found during the build

- The arrow was first drawn hidden until loosed, as in the spike, and three.js made its three
  programs in the frame it was loosed: a frame of 26 ms at Heart density 100. Every part is now
  drawn from the first frame, the arrow dissolved whole in its shader until loosed (17 programs on
  the first frame, none after).
- The light pulsed on the lub and the dub, as in the spike, and at the race's 120 that is four
  pulses a second. It now pulses on the lub only, the dub in the ruby's swell; no two lubs come
  nearer than 0.55 s, and the race is 108.
- Laying the heart out again (a new page size) left the share voiced, its mark and the edge's width
  from before: they are cleared with the rest, so a heart laid again starts as a fresh one.
- On the 300x220 page a faint dark pixel showed in the third row from the canvas's foot in 73 to 77
  frames of a set piece (alpha 28 of 255): confetti falls in front of the curtain (0.62 in front of
  its front layer on the median as it falls past the heart's lower half, at a depth of 0.90 in the
  world), where a place is drawn lower than its
  height says, and shrinking it by its height in the world left it whole too near the foot.
  Confetti and dust now shrink away by how far up the picture they are drawn, gone 5% of the way up.
- A peak while the arrow flies is held out by the shatter machine itself unless a frame runs long
  (the strike comes 0.55 s after the thump, the machine's own rule 0.6 s). The render check drives
  it through a frame of 0.35 s, 0.3 s into the flight, and the owed accent comes at the strike.
- Writing the checks found two of their own: the frame-rate check's count of columns turned was
  read after the thump, when none are (0 at every rate); it is read before. The check of the
  settings moved in one go expected Camera drift's share at 100 to be 1, not 2; it now expects twice
  the usual drift, followed at 0.3 a second. The crimson check first told "not pink" by a bound on a
  face's lightness, which the crimson's own (0.49) did not meet; it is now told by the colour's
  make-up (its green and blue against its red).
- The break round below found three things in the module itself. The threads' second mode of swing
  was never stirred (always 0); it is gone, and the bow across a thread is the twang's shiver.
  `dress()` wrote where the arrow went in and came out into the heart, so dressing changed what it
  dressed; it works those places out in its own scratch now, and a check holds the heart unchanged
  by dressing at every step of a set piece on both pages. The module's own generator was never used
  (the scene draws from the helix's); it is gone.

## Breaking it on purpose

Two rounds of one-line breaks of `overlay/valentine.js`, from its first line of arithmetic to the
shaders: a number changed, a comparison or an operator turned, `Math.min` and `Math.max` swapped, a
sign dropped, a line left out. 110 a round, drawn from a seeded generator, each run against the
`[26h]` section alone; a break is caught when a check fails or the section throws.

**Round one** (seed 20260214, 58 checks): 51 caught, 59 slipped.

- 14 change nothing a check can or should see: a sum of `(z + mean)(z - mean)` for one of
  `(z - mean)²` (the same sum); a tie on the lubs' least gap less a millionth; a term of the turn
  along the arrow multiplied by a part that is always 0; writes past a typed array's end (they do
  nothing); four ties on values that are never equal; a row above the heart; the threads' second
  mode, twice (never stirred, now gone); an index used only in a branch not taken; a place with no
  column; the sign of a number that is 1 or -1, read only where the two are the same.
- 45 were real: what three.js is handed for the streak, the halos, the rings and the motes (10);
  the arrow drawn in flight (1); the turns under the picture (3); a thread's shape and slope (4);
  the ruby (3); confetti (5); the motes (7); the kicks (4); the idle wave (1); the columns' marks
  (2); the hearts' size and the layers' depths (2); the swell (1); the rings of a set piece (2).
- Seventeen checks were written for them (75 in all). Each of the 45, made again on the module as
  it then was (found by its line's text), is caught.

**Round two** (seed 20260215, 75 checks): 76 caught, 34 slipped.

- 13 change nothing a check can or should see: a seventh halo (drawn at size 0); a fourth number
  in a three-number place; a pulse's edge at 0; the voice's answer eased back to 1 where it is
  always 1; four ties; where an arrow not loosed is cut (unread until one is); another seed for the
  hearts' jitter; a first lub that `lay()` sets again; the fill's timing, which the lubs' least gap
  governs; the module's unused generator (now gone).
- 1 cannot happen in the scene but breaks what `lay()` says it does: left out, the confetti's count
  outlives a heart laid again mid set piece. The scene builds a fresh heart each time it starts, so
  only a direct call shows it.
- 20 were real: the heart's own ring's strength and the first lub (2); the mark past the high end
  of the scores (1); the streak's fade and its strength in flight (2); the arrow's arc and its
  heading (2); a run's columns drifting together (1); each heart's face and the numbers its shader
  needs (1); a new heart answering at once (1); a throw of confetti and its fall (3); the canvas's
  shape (1); the ruby's light (1); the idle wave's onset across the heart (1); the page's mic
  listener (1); the shockwave and the push handed to the paper's shader, and the push's way (2);
  the outline (1).
- Eight checks were written for them (83 in all). Each of the 21, made again on the module as it is
  now, is caught. The page's mic listener is checked on a second copy of the module loaded on a
  stand-in page; its break was run by hand with that copy loaded from the broken file.

## The review, and the round that answered it

A review of bcf87bb found 27 things (c0 to c26), each measured again by a second reader, and each was
ruled on. Every fix of the scene's behaviour began with a check in `[26h]` that fails on bcf87bb for
the reason found, then the fix and the check passing; every gap in the checks (c7 to c20) got a
check, shown to fail on a scratch copy of the module broken on purpose (never the worktree).

- **c0: Heart density moved in one go popped every standing heart.** Their size (a tenth smaller by
  100) followed the setting at once; it now eases at 2 a second (`SIZE_RATE`). The check, at 30, 60
  and 144 frames a second, 50 to 100, 100 to 50, 100 to 0 and 0 to 100: on bcf87bb the standing
  hearts changed size by 11.11% in a frame (10.00% from 50 to 100); now at most 0.72%, and 3 s on
  they are within 0.028% of their new size.
- **c1: the gold's height followed whatever sounded in 60 to 438 Hz.** The kit's `pitchOf` weighs
  the bands in decibels, so music 24 dB under the voice led both voices' gold to the lowest it goes.
  The scene now reads the pitch above a floor each band learns (`pitchAbove`, `HEAR`). The check
  drives `build()` and `update()` with the sampler's analysis copied, over made-up voices with
  music, a hum and pink noise under them: on bcf87bb the 150 Hz and 220 Hz voices were led to 0.200
  and 0.235 with the music 24 dB under, 0.200 and 0.228 with the hum, 0.235 and 0.389 with the pink
  noise, and 0.200 and 0.200 when 24 dB quieter over the noise or the hum; now 0.336 and 0.747,
  0.337 and 0.747, 0.337 and 0.747, 0.330 and 0.730, and 0.282 and 0.480, against 0.337 and 0.747
  alone. Six breaks of the reading each fail it: the test against the loudest of late left out, no
  floor, weight not cubed, the kit's line from the weight's middle to a pitch, a floor that never
  rises, the kit's pitch again. The limits are in the spec's known items, with the kit's own pitch
  as Ink and Metaball follow it (not changed here).
- **c2: the rings of warmth warmed one place of the paper three times in under a second.** Every
  fill lived 0.55 s whatever its reach, so a far ring passed a place sooner after its lub than a
  near one; and a drain going in could be followed at once by a ring going out. Every ring now goes
  at one pace (`ringGone`) and waits rather than pass a place too soon after one going the other way
  (`ringClear`). The check, place by place on both pages at three frame rates and three Pulse
  strengths: on bcf87bb 3 pulses at a place in a second, 0.117 s apart; now 2 at the most, none
  nearer than 0.533 s. At the one pace the fills, which went to their reach in 0.55 s, take up to
  1 s, so the heart is all gold 4.45 s after the thump, not 4.07 s (4.37 s and 4.03 s on the small
  page; measured under Node). The render suite looked at the golden heart 4.15 s after the thump
  (4.25 s on the small page), where 215 of 279 hearts were now gold on the canvas (41 of 46); it
  looks at 4.65 s and 4.75 s now (278 of 279, 46 of 46).
- **c3: the arrow went through paper hearts in flight** when the voice had turned the ruby: its
  arc's middle point was worked out once, as it was loosed, from the ruby's turn then. Its way is
  now worked out afresh each step and never comes further back than the lodge (`flightPath`). The
  check, 40 flights with the voice turning the ruby: on bcf87bb 12 had paper in front of the drawn
  arrow, up to 18 of its 43 points in a step; now none.
- **c5: on the small page the arrow was drawn 1.3 times as long and 2.4 times as thick, and worked
  out at its own size**, so its lodged head sat in a front paper heart. It is now drawn 2.4 times as
  wide only, lodges 0.2 in front of the ruby's middle with a jolt back of 0.3 (`ARROW_PAGE`), and its
  streak, motes, dust and parting work from it as drawn. The checks: on bcf87bb 160 to 193 of 429
  lodged steps in each of eight set pieces had the drawn head through a front heart, now none; its
  drawn tail started 0.96 of the way out on the small page, now 0.8600; its streak was 0.26 from its
  drawn nock, now 2.6e-7; 17 to 20 of a flight's pushes to the threads went toward the drawn head,
  now none.
- **c6: at the strike the arrow turned up to 19 degrees in a frame**, as the flight's end heading
  was not its lodged heading. It now flies in along its aim and lodges that way, in the ruby's frame
  as the ruby is turned then. The check: on bcf87bb 3.47 to 33.49 degrees in the step it strikes; now
  0.00 to 1.39, against up to 1.28 to 3.52 degrees in its flight's steps.
- **c4** (the ruby's swing a hair past the window on the small page at Pulse strength 100) is not a
  defect: no edge is drawn there, and the spec now says it keeps clear of the paper.
- **c7 to c20: what nothing checked**, each now checked and each check failing on its break: the
  arrow left out of the scene, hidden until loosed, dissolving from its head, or lodged in front of
  the ruby (c7); the wrap at the end of a set piece (c8); the room's air turning no heart (c9); the
  lodge's turn transposed, and where it goes in and comes out swapped (c10); the voices' order across
  the heart (c11); an accent's allowance never reset, an owed accent never cleared (c12); the
  syllables handed to the scene's own `update()` (c13); the beat's rise at 0.25 a second, and a
  beat that jumps (c14); the parting at the arrow's head all the way down (c15); a piece of confetti
  keeping its tumble as it takes another's place (c16); how long the ruby's rose-gold flush lasts
  (c17); Camera drift in the arrow's start and in the dust's foot band (c18); the small page's knots,
  arrow and confetti (c19); the ruby's jolt the arrow's way, an accent's ring gold, winding that
  builds up, and the mic's guard as the machine starts again (c20).
- **c21: the guard's seasonal effect on the slices could not see them.** Under nine ways of breaking
  the slices, rendered as `tools/compare-input.mjs` renders the guard's frame, the Easter eggs' frame
  used at most 0.142 of what the guard allows; the Día de Muertos skull's went past it under seven
  (up to 2.15 times), as the shamrocks' does. The skull takes the slot; its line of
  `tools/input-expectations.json` was made again, the other 17 the same.
- **c22 to c26: the documents.** Item 4's figures are from the suite's made-up speech, not the
  recording looped (the recording's own are beside them now); the confetti's 0.90 was its depth in
  the world, not in front of the curtain (0.62); "measured under Node" for how much the music and the
  speech are a voice was the suite's stand-ins' clearness passed through (now measured through the
  scene's own `update()`); the idle wave's 2.45 s is from the heart's left edge to its right (1.16 s
  lobe to lobe); the foot band is the picture's own and slides and scales with Scene placement.
- **Weakest after the round.** Lodged on the 1920 page, the arrow's head can go behind a front paper
  heart for up to 10 frames (up to 23 px of it) as the ruby swings from the strike. On the small
  page the jolt back is a quarter of the larger pages', and the share of the drawn arrow's line
  inside the ruby there is 34% (45% on the 1920 page). The pitch's limits (music 12 dB under the
  voice, chords with no bass, quiet voices over a hum) are in the spec's known items. The heart is
  all gold 0.38 s later than before the round (above, c2), so it stands wholly gold for 1.55 s
  before the drain begins at 6.0 s, where it stood 1.93 s.

## Final figures

- After the review's round: `npm run verify` 2024/2024 passed on bf0e6cc (the round's code and
  checks; the Valentine's Day section 110/110), its first run on that code. `npm run verify:render`
  on bf0e6cc failed 26 of the Valentine block's checks, each because the heart the block makes again
  from the arithmetic still took the scene's pitch as reported, so its own floors for `pitchAbove`
  never moved; the block now reads the pitch as `update()` does. Run alone (a scratch copy of the
  suite cut to its set-up and this block), it then failed three checks: they looked at the golden
  heart 4.15 s after the thump (4.25 s on the small page), before the last ring of gold, at its one
  pace, had passed the rim (215 of 279 hearts gold on the canvas, 41 of 46 on the small page; above,
  c2). They look at 4.65 s and 4.75 s now. Then `npm run verify:render` 1355/1355 passed, its first
  run on that block, nothing run again; the scene is bf0e6cc's.
- The render block's figures from that run: under the recorded music 872 hearts gold in the left
  lobe and 1015 in the right, summed over a look a second, both lobes gold in 100% of the looks,
  33.2% gold on the mean; the 150 Hz and 220 Hz voices' gold at 0.37 and 0.79 of the heart's height
  (0.37 and 0.80 in one still of each); Gain 50%, 100% and 200% 7.3%, 14.7% and 17.2% gold; the
  parting 28 threads bent, the most 17.7, 17.3 and 17.1 px, the widest gap at the head 25.5 px
  against 16.1 px; 278 of 279 hearts gold on the canvas 4.65 s after the thump; the crimson faces
  67.2 (230, 20, 48) over grey 30 and over grey 217, the gold backs 148.7 (233 hearts); the light's
  pulses in any second, the window's and the whole heart's, quiet 1 and 0, talk, music, the set
  piece and the set piece with peaks 2 and 2, idle 1 and 1; twelve thumps all heard, 10 accents and
  2 arrows; the small page 89 hearts on 21 threads, the faces 50 and 70, the gold 137 and 149 (46 of
  46 gold); 17 programs made on the first frame (a frame of 113.2 ms) and none after, the longest
  frame of script after it 1.7 ms.
- The cost from that run, the better of two passes with every setting at its heaviest (script and
  whole frame talking, then script mean, 99th percentile and whole frame through the set piece, in
  ms): the hearts 0.63/1.53, then 0.68/0.90/1.52; beside them the lanterns 1.18/2.28, then
  1.42/1.90/2.55. (On 732f828, before the review: the hearts 0.63/1.41, then 0.67/1.10/1.46; the
  lanterns 1.22/2.23, then 1.41/2.00/2.52.)
- The final stills, rendered again on the round's code, 35 of them, each looked at (the small page's
  golden heart enlarged four times too): the music still 11 columns turned in the left lobe and 10
  in the right; the 150 Hz and 220 Hz stills' gold at 0.382 and 0.797 of the heart's height; the
  crimson still over grey 30 68.4 (234, 22, 48); the stills of item 4, 4 and 8 columns turned in the
  left and right lobes at 10 s and 8 and 6 at 60 s. The golden-heart stills (14b and 15b) are taken
  4.65 s after the thump, where they were taken at 4.0 s; the still at 4 s (11) shows the fifth ring
  on its way out, the rim still crimson.
- The figures the round changed were measured on its code (above, and in the spec); of the probes
  the spec's other figures come from, the motion probe over the recorded speech, the recording's
  columns for item 4 (the same as before) and the confetti's depth were run again on it, and the
  rest were not.
- Breaking it on purpose (above): round one 51 of 110 caught, round two 76 of 110; the 45 and the 21
  that were real, or broke what `lay()` promises, are each caught now. In the review's round, on
  scratch copies of the module: 28 breaks (c0's and c2's fixes undone, and each of c7 to c20
  broken), all caught, and c1's reading broken six ways, each caught.
