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
  hearts changed size by 11.11% in a frame (10.00% from 50 to 100); now at most 0.72% (at 30 frames
  a second; 0.36% at 60 and 144), and 3 s on they are within 0.028% of their new size.
- **c1: the gold's height followed whatever sounded in 60 to 438 Hz.** The kit's `pitchOf` weighs
  the bands in decibels, so music 24 dB under the voice led both voices' gold to the lowest it goes.
  The scene now reads the pitch above a floor each band learns (`pitchAbove`, `HEAR`). The check
  drives `build()` and `update()` with the sampler's analysis copied, over the suite's own made-up
  voices (harmonics only up to 640 Hz, with no noise and no hiss, so its figures are its own:
  `tools/input-replay.mjs`'s voices, whose figures the spec, `docs/EFFECTS.md` and the CHANGELOG
  give, read 0.346 and 0.754 alone) with music, a hum and pink noise under them: on bcf87bb the
  150 Hz and 220 Hz voices were led to 0.200 and 0.235 with the music 24 dB under, 0.200 and 0.228
  with the hum, 0.235 and 0.389 with the pink noise, and 0.200 and 0.200 when 24 dB quieter over the
  noise or the hum; now 0.336 and 0.747, 0.337 and 0.747, 0.337 and 0.747, 0.330 and 0.730, and
  0.282 and 0.480, against 0.337 and 0.747 alone. Five breaks of the reading each fail it, measured
  again in the third review's round: the test against the loudest of late left out, no floor, weight
  not cubed, the kit's line from the weight's middle to a pitch, the kit's pitch again. A floor that
  never rises failed it too until the second review's round, which set the floor from the first
  half-second of sound that is not a voice; the sounds here are all there from the start, so that
  break now passes it and fails the check of a hum switched on once the mic has settled (the third
  review, below). The limits are in the spec's known items, with the kit's own pitch as Ink and
  Metaball follow it (not changed here).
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
- **Weakest after the round.** Lodged on the 1920 and 1440 pages, the arrow's head went through a
  front paper heart as the ruby swung from the strike, on nearly every arrow: measured again in the
  second review on b9284a8, a ray through each pixel, up to 39 px of it covered for up to 10 frames
  (of 2 px or more) on the 1920 page and 42 px for up to 11 on the 1440 page, 49 and 51 px with the
  ruby turned hard at the thump, where this list said up to 23 px for up to 10 frames, on the 1920
  page alone (answered in the second round, below). On the small page the jolt back is a quarter of
  the larger pages', and the share of the drawn arrow's line inside the ruby there is 34% (45% on
  the 1920 page). The pitch's limits (music 12 dB under the voice, chords with no bass, quiet voices
  over a hum) are in the spec's known items. The heart is all gold 0.48 s later than before the
  round (0.38 s from c2's one pace, above, and 0.1 s from the strike's later light, in the second
  round, below), and for a shorter time: measured under Node in silence, from 4.55 s to 6.93 s after
  the thump (2.38 s) where it was from 4.07 s to 6.92 s (2.85 s), and on the small page from 4.47 s
  to 6.97 s (2.50 s) where it was from 4.03 s to 7.03 s (3.00 s); before the strike's later light,
  from 4.45 s to 6.80 s and from 4.37 s to 6.82 s. The first ring of the drain is sent on the first
  lub after 6.0 s (at 6.67 s; 6.53 s before), and it goes in at the one pace, fast at first.

## The second review, and the round that answered it

A review of b9284a8 measured c0, c1, c2, c3, c5, c6 and c21 as holding, and found 18 more things (1
to 18 here), each measured again by a second reader and ruled on. As in the first round, each fix of
the scene's behaviour began with a check in `[26h]` that fails on b9284a8 for the reason found, then
the fix and the check passing; each gap in the checks got a check, or a tighter one, shown to fail
on a scratch copy of the module broken on purpose (never the worktree). The section passes 113 of
113 on the round's code and 103 of 113 on b9284a8: the new checks for 1, 3 and 4 fail there for
their reasons, the set piece's fills (the first now 0.65 s after the strike, below), and six whose
figures the fixes moved (the rings' strength, their pace and the set piece's rings, which now fade
by age; the arrow's dress and its glows at the new lodge; the pinned numbers).

- **1: a note held, or talk with no pause, drew the gold away.** Each band's floor rose 16 of the
  255 a second under whatever sounded, a voice too, so a voice that never paused came to be taken
  for the room. The floor now does not learn a held note, or talk with its ordinary pauses
  (`FLOOR_HOLD`; talk with no break at all for long still drifts: the third review, below): while a
  look the kit calls a voice (its clearness 0.6 or more) is read, a band within 20 of the look's
  loudest keeps its floor, and on the first 0.5 s of sound that is not a voice the floor is the band
  itself. The check, on the suite's own made-up voices, the gold from 4 s to 8 s and then from 36 s
  to 40 s: on b9284a8 a note held at 220 Hz over the room went from 0.682 to 0.281 (0.200 with 0.5%
  vibrato, and over a hum), at 150 Hz over a hum from 0.294 to 0.200, talk with no pause from 0.345
  to 0.353 and from 0.749 to 0.800, and 8 s notes with breaths over the music 24 dB under read 0.227
  to 0.741 in their seconds; now 0.682 and 0.677 (0.678 with 0.5% vibrato, 0.677 over the hum),
  0.295 and 0.294, 0.345 and 0.334, 0.749 and 0.741, and 0.672 to 0.683. A slower rise (4 of the 255
  a second) held the note too, but drew the voices further down under music 12 to 18 dB under and
  under a hum at -40 dBFS (the 220 Hz voice 0.308 there, against 0.479 on b9284a8), so the floor is
  held instead. Measured under Node on `tools/input-replay.mjs`'s voices, b9284a8 against now: music
  12, 15, 18, 21 and 24 dB under, 0.217 and 0.414, 0.246 and 0.520, 0.290 and 0.654, 0.334 and
  0.740, 0.345 and 0.753, against 0.225 and 0.453, 0.257 and 0.554, 0.298 and 0.663, 0.334 and
  0.741, 0.345 and 0.753; a hum at -40, -45, -50 and -60 dBFS, 0.263 and 0.479, 0.316 and 0.665,
  0.348 and 0.753, 0.347 and 0.754, against 0.334 and 0.713, 0.353 and 0.754, 0.348 and 0.754, 0.346
  and 0.754; the mic opening on the voice settled in 1.68 s and 2.12 s, now 0.75 s and 1.18 s; music
  starting or stopping mid-sentence 24 dB under within 0.002 of b9284a8's figures, and 18 dB under
  within 0.004, either way. Sung notes held over the music 24 dB under, which fell to 0.269 by their
  eighth second, now hold (0.657 to 0.663).
- **2 and 14: the pitch's limits** (documents): the spec, `docs/EFFECTS.md` and the CHANGELOG give
  the music from 12 to 24 dB under and the hum from -60 to -40 dBFS as measured (above), that "dB
  under" is against each voice's level with its pauses (-26.6 and -27.3 dBFS, 2.7 and 2.8 dB under
  its level while it sounds), and the CHANGELOG's hum and hiss with their levels in plain words.
- **3: the first ring of gold was cut off.** At the one pace the first fill lives 0.147 s, so its
  fade over the last fifth of its life never ran and it was let go at a third of its strength. Every
  ring now fades by its age (`RING_FADE`): in over 0.08 s and out over its last 0.15 s (a fill or a
  drain over its last fifth if that is longer), a fill or a drain living 0.23 s at the least and
  resting where it stops as it fades. The new check, on both pages at 60 and 144 frames a second and
  at 30 with each frame's time jittered, in quiet and talk at three Pulse strengths: on b9284a8 the
  last strength the paper was handed for a ring 0.3561 at 60 and 144 and 0.8155 at 30 jittered, and
  the warmth at a place falling by 0.4711 in a frame at 60 and 144 and 0.8132 at 30 jittered; now
  0.0309, 0.1222, 0.2244 and 0.5858 (on bcf87bb 0.0473, 0.2639, 0.3607 and 0.7241; at 30 jittered
  0.1731 before the strike's later light, below). At 30 jittered the largest fall is a ring passing
  a place, not one ending. c2's result holds: at most 2 pulses at a place in a second, none nearer
  than 0.533 s.
- **4 and 5: lodged on the 1920 and 1440 pages, the arrow's head went through a front paper heart**
  (above, Weakest after the round, where the figure is now the second review's). It now lodges 0.17
  in front of the ruby's middle there, not 0.11, and goes into the ruby 0.3 behind its middle and
  out 0.3 ahead, where it went in 0.42 behind and out 0.4 ahead (`ARROW_PAGE`), so the entry and
  exit glows, the strike's motes and its confetti, which start there, moved with them. The new
  check, 32 set pieces on the two pages (Heart density 50 and 100; in silence, talking, and talking
  loud with the thump where the ruby has swung furthest, 0.45 or more each way; from either side):
  on b9284a8 30 had a line down the drawn head more than 0.03 inside a front heart, in up to 9 steps
  and up to 0.141 inside its outline; now none. With a ray through each pixel at 0.17, in 64 runs of
  300 s on the two pages (800 arrows), no pixel of the head was covered in any frame (at 0.11, in a
  shorter run of the same kinds, 11 to 34 px at the most). In 8 of those runs (Heart density 50, the
  ruby turned hard one way) 1 or 2 of 12 arrows had a line down the head more than 0.03 inside a
  heart's outline for a frame (0.036 to 0.040 at the deepest in a run), past the check's margin,
  with no pixel covered: it is in the spec's known items. Through its first lodged second at least
  34% of the drawn arrow's line lies inside the drawn ruby on every page (45% at 0.11). c3's, c5's
  and c6's checks pass.
- **6: the arrow could vanish, never dissolve, or dissolve from its head, and no check saw it**
  (c7). The arrow block now builds each arrow material's shader on stand-ins, and asks that they
  share one cut and one fade-in, that the vertex shader hands on the model's x, and that in every
  frame the shader is handed the sheet's cut and fade-in. Broken on purpose: the fade-in held at 0
  or never set (488 of 1320 frames wrong), the cut held at -10 or never set (168), the model's x
  handed on with its sign turned (the vertex shader's rule): each fails it.
- **7: leaving out the wrap at the end of a set piece passed** (c8). The check now runs two set
  pieces (thumps 2 s and 24 s in) and asks that each turns over 99% of the shown hearts gold: with
  the wrap left out, or made only past a whole turn, the second turns none.
- **8: a beat never cleared passed** (c13). The check now asks that no frame with no beat in it or
  the one before sets a new kick: 0 of 426 now, 422 with the beat never cleared.
- **9: a piece of confetti taking another's tumble passed** (c16). The check now counts the steps
  where a piece's axis changes: 0 now, 97 with the copy of its axis left out.
- **10: the confetti's foot band seen without the drift passed** (c18). The check now finds, by
  halving, where a piece of confetti standing still is let go and asks that it is drawn at the
  band's foot as the picture is seen with the camera drifted: 108 pieces within 1e-6 of it now; with
  the band taken from the view without the drift, -0.9788 to -0.8243 of the way up (-0.9 the foot).
- **11: the rings' pace check took where a ring stops from the module's own `ringTime`** (check 31).
  It now works that out from the design's pace by its own arithmetic and asks that each ring is
  drawn last there: with `ringTime`'s power made 1/1.2 (`ringGone` as it is), the rings are drawn
  last at 0.217, 0.400, 0.433, 0.983, 0.217 and 0.583 s, the rim and the core never reached, and it
  fails (with the set piece's rings check).
- **12: the beat between slow 0 and 1 was unchecked** (c14). The check now asks that a minute at
  slow 0.25, 0.5 and 0.75 beats 69, 78 and 87 a minute (60 and 36 times it) within 0.01: 69.00,
  78.00 and 87.00 now; 62.25, 69.00 and 80.25 with the slow level squared.
- **13: the guard's comment** in `tools/input-replay.mjs` said every group of readers is guarded. It
  now says what is true: at least two effects of each of groups 1 to 6, and none of groups 7 and up,
  which read differently on purpose with no limit to hold them to. No guards were added: there is no
  limit to hold those groups to.
- **15: how long the heart is all gold** (above, Weakest after the round): the measured times
  replace 1.55 s and 1.93 s, which ran from when it is all gold to 6.0 s, not to when it stops being
  all gold; here, in the spec and in `docs/EFFECTS.md`.
- **16: two comments in `overlay/valentine.js` said the heart is gold by 3.6 s** (`GOLDEN`). They
  now say the last fill is at the rim 1 s after its lub, so the heart is all gold 4.55 s after the
  thump, and that from `GOLDEN` a heart not yet sent a fill is turned to its gold; a comment in the
  check, and the pinned check's words, likewise.
- **17: the size easing figure** is given with its frame rate (0.364% in a frame at 60 and 144
  frames a second, 0.666% at 48, 0.717% at 30, 0.982% at 25 and 24, 1.057% at 20, 1.387% at 15 and
  2.014% at 10, measured under Node), here (c0), in the spec and in `docs/EFFECTS.md`.
- **18: two sets of figures for made-up voices**: each is now labelled with the voices it measures,
  the suite's check's own (harmonics only to 640 Hz, no noise, no hiss: 0.337 and 0.747 alone) or
  `tools/input-replay.mjs`'s (0.346 and 0.754 alone), here (c1), in the CHANGELOG,
  `docs/EFFECTS.md`, the spec and the check's comment. The render block's remake of the pitch calls
  the module's own `pitchAbove`, and its comment now says so, so that nobody takes it for a second
  opinion.
- **The render suite's one failure: the strike's light.** `npm run verify:render` on the round's
  code failed one check of 1355: through the set piece the light of the window round the ruby
  pulsed 3 times in a second. The strike's light peaks about 11 frames (0.18 s) after it, against
  about 4 frames (0.07 s) for a lub's, as its flash grows while the flush comes in, so with the
  first fill's lub a lub's least gap after the strike and the second's 0.55 s after that, the three
  peaks came within 59 frames at 60 a second (60 on b9284a8, on the edge of the check). The render
  check now asks for room too: three pulses of the window or of the whole heart never nearer
  together than 63 frames (59 on the round's code before the fix and 60 on b9284a8, each failing; 65
  now). The fix: the first lub after the strike waits 0.1 s more (`FLASH_LATE`), so the fills go out
  at 1.217, 1.767, 2.317, 2.867 and 3.417 s, the heart is all gold from 4.55 s to 6.93 s (4.47 s to
  6.97 s on the small page) and the drains are at 6.667, 7.500 and 8.050 s (measured under Node,
  with the thump 1 or 2 s into a fresh page; a step either way at other times, the third review,
  below). Its Node check, the set piece's fills with the first 0.65 s after the strike, failed on
  the round's code before the fix and fails on a copy with the strike's lub on time. Reshaping the
  flash so that its light peaks sooner was tried first and made WCAG's general flashes 2 in a second
  with peaks through the set piece, so it was not kept. Two checks were made exact to the module:
  the last drain is due by 7.9 s or a lub's least gap after the lub before it, if that is later (it
  asked for 7.9 s and a step, which held only as the beat fell), and the turn-back check watches the
  second set piece for 5 s, not 4.5 s, to its all gold. The last drain's ring now sinks into the
  window at 8.65 s (in silence, with the thump 1 or 2 s in), after the 8.5 s rule sends every heart
  round, so some hearts are sent round by the rule before it reaches them: 3 of 279 on the 1920 page
  there, which is one case of many (the third review, below, and the spec's known items).
- Breaking it on purpose, this round: 13 breaks on scratch copies of the module (five for 6, two for
  7, one each for 8 to 12, and the strike's lub on time for the strike's light), each caught by its
  check and by no other, but for the break of `ringTime`, which the set piece's rings check catches
  too.

## The third review, and the round that answered it

A review of bcad497 measured the held note, the rings' fade, the lodged head and `FLASH_LATE` as
holding, and confirmed 10 more things (c0 to c9 here), none of them a fix of the scene's behaviour:
`overlay/valentine.js` changed in its comments only, so nothing the three reviews measured moved.
Each gap in the checks got a check in `[26h]`, shown to fail on a scratch copy of the module broken
the way the finding names (never the worktree) and to pass on the round's code. The section passes
117 of 117.

- **c5 and c6: no check covered how the floor learns the room.** Since the second review's round the
  first half-second of sound that is not a voice sets the floor, and every sound in the first
  review's c1 check is there from the start, so the floor's rise was never needed there: six breaks
  of the rise or its release passed all 113 checks (the floor never rising; no floor rising again
  once a voice is read; every band held under a voice that is read; every band held while the kit
  calls the sound a voice; the rise at a quarter of its rate; the half-second left out). A new check
  switches a hum at -40 dBFS on 8 s in, under the suite's voices with their ordinary pauses over the
  room, so that only the floor's rise in the voice's pauses can learn it: the gold is drawn down
  while the hum is new (from 0.341 to 0.200 and from 0.753 to 0.277, from 4 s to 8 s and then from
  10 s to 16 s) and from 24 s to 40 s is back where it was before the hum (0.331 and 0.705, no
  further than 0.048). Each of the first five breaks fails it (from 24 s to 40 s 0.202 or 0.203 and
  0.315 to 0.325), and the half-second left out fails the next check (below). The first review's c1
  sentence (above) now says which check catches a floor that never rises.
- **c1: no check guarded the half-second, or the hold's two conditions.** Two more checks. With the
  same hum there from the start, the voice coming in at 0.5 s, the gold sits from 4 s to 24 s at
  0.343 and 0.729, no further than 0.024 from where the voices sit over the room before the late
  hum; with the half-second left out, 0.202 and 0.295. And the floor's rule step by step,
  `pitchAbove` driven 0.125 s a step: through the first half-second of sound that is not a voice the
  floor is the band itself (120); then it rises 16 of the 255 a second (128 half a second later);
  under a voice that is read the bands within 20 of its loudest keep their floors (30, 30, 30) and a
  band further under rises (38); every band rises in a look that is read but not a voice (38, 38,
  38, 46), in one the kit calls a voice that is too quiet for the Gain (46, 46, 46, 54) and in one
  far under the loudest of late (54). The half-second left out gives 66 where the band is 120; the
  hold without its `voice` condition keeps the floors in the look that is not a voice (30, 30, 30
  where they rise to 38), and fails the late hum's check too (0.264 and 0.358 from 24 s to 40 s);
  without its `read` condition it keeps them in the voice too quiet to read (38, 38, 38 where they
  rise to 46, and 38 far under the loudest where it rises to 54); and each of c5's breaks fails it
  as well. The `read` condition moves the gold little in any sound tried (by 0.05 at the most, a hum
  at -40 dBFS before the voice; under 0.02 with hums at -45 to -55 dBFS, pink noise at -50 dBFS,
  music 18 dB under and a voice 12 dB quieter, each switched on 8 s in), so the rule step by step is
  what checks it.
- **c7: no check covered the fade-in of the fills and drains.** A new check sends a fill to the rim,
  a short fill, a drain into the core and a short drain, and asks that at each step of their first
  0.08 s the paper is handed their strength times their age over 0.08, to the last digit (0.208 of
  it at the first step at 60 a second). With the fade-in left out for the fills and drains only, the
  first step hands the paper all of it (1.000) and the check fails; with it left out for every ring,
  the check fails, and check 30 too through the heart's own ring, as before.
- **c0: "never under a voice" was too strong** (the comment and the documents). The floor's comment
  in `overlay/valentine.js`, the spec, `docs/EFFECTS.md`, the CHANGELOG and this plan (above, 1) now
  say what was measured: held notes and talk with its ordinary pauses hold; talk with no break at
  all for 12 to 26 s over a steady sound already there, or for about two minutes in a quiet room,
  draws the 220 Hz voice's gold to the top, where it stays until the speaker pauses; a 250 ms pause
  every 5 s holds it. Measured again here on the suite's no-pause talk with the review's fan and
  hiss: the gold at the top (0.796 to 0.799) from 12 s with the fan 20 dB under, from 26 s at 25 dB
  and from 24 s with the hiss, and from 130 s in a quiet room; a 1 s pause brought it back for 15 s;
  pauses of 250 ms every 5 s held it at 0.740 to 0.776, stops of 100 ms every 3 s did not. The
  suite's own pink noise at -40 dBFS held for 40 s, so it depends on the sound. It is in the spec's
  known items, with b9284a8's quiet room (0.800 from 16 s, the review's).
- **c2 and c9: the 8.5 s rule's 3 of 279 hearts was one case.** Measured again here through the
  module's own steps (the spec's known items): in silence 0, 2, 3 or 7 of 279 by which step the
  thump lands on (871 thump steps from 0.5 s to 15 s; the strike at 0.550 or 0.567 s, the heart all
  gold from 4.53 or 4.55 s to 6.90 to 6.95 s, the last drain at 8.017 to 8.067 s and the rule at
  8.500 or 8.517 s), none of 46 on the small page; with a steady loud sound (the kit's slow level at
  0.80 and up, 14 of 51 levels sending any) 36 of 279 and 2 of 46, the last drain at 8.42 to 8.43 s
  and its ring gone by 9.03 s; with peaks through the set piece (180 runs on each page) up to 109 of
  279 and 16 of 46, the hearts 0.44 to 0.69 of the way out turning back together up to 0.41 s ahead
  of the ring, which is still drawn up to 31 frames after the voice begins to be answered again; no
  heart's gold changing by more than 0.0654 in a step. On b9284a8 the same: 36 at the most over 23
  of 51 levels, and up to 109 with peaks. The set piece's figures in the spec, `docs/EFFECTS.md` and
  here now name the thump 1 or 2 s into a fresh page, or give these ranges, and "none before the
  strike's later light" is gone.
- **c3: the two pulses in a second at a place** are checked for the rings' warmth only (and for the
  window and the whole heart in the render suite): the spec's known items now say so, with the
  figures the review's verifier measured on what is drawn (a few points with three rises driven by
  the light within 0.92 to 0.98 s at the end of the drain, mostly small). No change to the scene.
- **c4: the arrow's entry and exit on the larger pages moved in the second review's round** (from
  0.42 behind the ruby's middle and 0.4 ahead to 0.3 and 0.3), which its 4 and 5 (above) said were
  "still" 0.3; they now say so.
- **c8: "the last the rest of the way by 8.5 s"** was stale since the strike's later light: the last
  drain is sent by 8.5 s and reaches the window 0.6 s later (8.65 s with the thump 1 or 2 s in, in
  silence). `docs/EFFECTS.md`, the spec and the set piece's rings check's comment now say so; the
  check asks that it is sent by 8.5 s.
- Breaking it on purpose, this round: 10 breaks on scratch copies of the module, each run through
  the whole section and failing only these checks: the first five of c5's six, the late hum's and
  the rule's (115 of 117 passing); the half-second left out, the hum from the start's and the rule's
  (115); the hold without `voice`, the late hum's and the rule's (115); without `read`, the rule's
  (116); the fade-in left out for the fills and drains, the new one (116); and left out for every
  ring, the new one and check 30 (115). The round's code passes all 117.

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
- After the second review's round: `npm run verify` 2027/2027 passed on the round's code and checks
  (the Valentine's Day section 113/113), its first run on that code. `npm run verify:render` on the
  round's code before the strike's later light failed one check of 1355 (the light's pulses, above);
  with it, its first run failed one check of 1355, Summer's stillness with the mic and Idle
  animation off (1013 pixels a level or up to 7 off in its first look; Summer is not changed here,
  and the check's stray pixels are known), and run again whole, 1355/1355 passed, nothing else run
  again.
- The render block's figures from that run: under the recorded music 871 hearts gold in the left
  lobe and 1015 in the right, summed over a look a second, both lobes gold in 100% of the looks,
  33.2% gold on the mean; the 150 Hz and 220 Hz voices' gold at 0.37 and 0.79 of the heart's height
  (0.37 and 0.80 in one still of each); Gain 50%, 100% and 200% 7.3%, 14.7% and 17.2% gold; the
  parting 28 threads bent, the most 17.7, 17.5 and 17.1 px, the widest gap at the head 25.5 px
  against 16.1 px; 278 of 279 hearts gold on the canvas 4.65 s after the thump; the crimson faces
  67.2 (230, 20, 48) over grey 30 and over grey 217, the gold backs 147.8 (186, 146, 60; 238
  hearts); the light's pulses in any second, the window's and the whole heart's, quiet 1 and 0,
  talk, music, the set piece and the set piece with peaks 2 and 2, idle 1 and 1, and no three
  pulses nearer together than 65 frames; twelve thumps all heard, 10 accents and 2 arrows; the small
  page 89 hearts on 21 threads, the faces 50 and 70, the gold 132 and 148 (46 of 46 gold); 17
  programs made on the first frame (a frame of 100.4 ms) and none after, the longest frame of script
  after it 1.6 ms. The cost, the better of two passes (as above, in ms): the hearts 0.51/1.59, then
  0.57/1.00/1.53; beside them the lanterns 0.99/2.29, then 1.15/1.70/2.62.
- The final stills, rendered again on the round's code, 65 of them: the 35 before, and for 3 and 4
  the strike at 0.60 s, the arrow lodged at 0.97 s and 2.45 s and the first ring of gold at 1.30 s
  and 1.40 s on the 1920, 1440 and 300x220 pages, each whole and close up. The fifteen close-ups
  were looked at enlarged (twice, six times on the small page), and the small page's golden heart
  four times: the arrow goes through the ruby with its head in front of the paper in every lodged
  close-up, the first ring of gold glows as it goes out, and the small page's heart is all gold
  4.65 s after the thump. Their figures are those before: the music still 11 and 10 columns, the
  voices' gold 0.382 and 0.797, the crimson still 68.4 (234, 22, 48), item 4's 4 and 8 columns, then
  8 and 6.
- Breaking it on purpose, the second round: the 13 breaks above, each caught by its check.
- After the third review's round: `npm run verify` 2031/2031 passed on 1343eab (the round's checks
  and comments; the Valentine's Day section 117/117), its first run on that code; then
  `npm run verify:render` 1355/1355 passed on it, its first run, nothing run again. The render
  block's figures are the second round's (above; the scene's behaviour did not change) but for the
  frame its programs are made in, 97.4 ms, the longest frame of script after it, 1.5 ms, and the
  cost, the better of two passes (as above, in ms): the hearts 0.54/1.55, then 0.56/0.90/1.54;
  beside them the lanterns 0.95/2.28, then 1.14/1.80/2.56. No still was rendered again.
- Breaking it on purpose, the third round: the 10 breaks above, each caught by its check, and the
  first review's five breaks of the reading, each failing check 107 on the module as it is now.
