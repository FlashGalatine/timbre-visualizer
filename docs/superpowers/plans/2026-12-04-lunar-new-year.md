# Lunar New Year scene: implementation plan

**Goal:** rebuild `lunar-new-year-lanterns` as a kit scene from the approved spike: a festival
street at night seen from below, three strings of paper lanterns lit by runs of the voice's log
bands through Summer's ear, a paper dragon on poles chasing its flaming pearl round a loop through
them, and a thump of the mic the celebration (both strings of firecrackers going off from the bottom
up, every lantern flaring gold, the dragon climbing round its pearl, confetti), after which the
smoke clears, the crackers are hung again and the street answers the voice again; with the seven
things the owner named worked on: the tail seldom to the street, a carved head, a rising coil, a
gold flare and lit against unlit on a dark and a light backdrop, as many lit a minute in as ten
seconds in, a 300x220 page that reads and 100 lanterns that never touch, and a longer, rattling
chain with finer smoke.

**Architecture:** `overlay/lunar.js` assigns `globalThis.TimbreLunar` (valid as a classic script and
as a module): arithmetic first, `definition()` last, as `fireworks.js`. The factory file becomes the
kit's one line. The street is stepped at 1/60 s from its own seeded generator, in fixed typed-array
pools; `dress()` only reads it into a sheet. Every peak goes through the real
`TimbreHelix.createShatter` machine by way of `heedMachine`, under the fireworks' one rule.

**Spec:** `docs/superpowers/specs/2026-12-04-lunar-new-year-design.md`.

## Global constraints

- Effect id `lunar-new-year-lanterns` and its name stay; a saved `lanternCount`, `dragonOpacity` and
  `fireworkRate` are kept with their defaults (60, 60, 50), each doing what it says across its whole
  range; new `celebrationSensitivity` 50 and `cameraDrift` 50.
- No `Math.random`, clock or `slices` in the module; the log bands only through `loudness()`. No
  renderer or texture file of its own. No object or array made in a step or a frame; no number that
  is not a number.
- One peak rule, the fireworks': a peak while a celebration is on or in its 10 s rest is an accent,
  any other peak a celebration. `heedMachine` keeps DNA's 0.4 s with the mic on before a peak is
  heard, for every machine and after every celebration.
- No light is cut: a light changes hands only at the end of its fade, or when its source has gone.
- Nothing drawn at the canvas's edge, in any frame, at any setting, drift or Scene placement.
- With the mic and Idle animation off no step is taken; with the mic off nothing starts a
  celebration.
- Nothing snaps: at a thump, a peak at any moment of the celebration, a setting moved in one go, the
  mic going off and on, a long frame, a tab hidden for thirty seconds.
- Script time under 2 ms a frame on the mean talking and through a celebration, its 99th percentile
  under 3 ms, a whole frame under 7 ms; no program made at the first thump.
- Checks that can fail: what each should come to written out from the design's numbers, never read
  from the module's constants; behaviour driven wherever it can be, not the source read; no bound
  shown on one seed or one phase only. At least 80 one-line breaks, each caught or explained.
- Comments state only numbers the code uses. Every figure in the documents measured on the final
  code.
- Tests never touch ports 7474, 8080 or 9222.

## Files

- Create `overlay/lunar.js`; rewrite `overlay/factories/lunar-new-year-lanterns.js` (one line); the
  2D effect and everything that served only it go.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; the new defaults.
- The three overlay pages: load `lunar.js` after `fireworks.js` (patched by script).
- `verify.mjs`: section `[26g] lunar new year`; the checks that list the scenes and the readers of
  `slices`.
- `verify-render.mjs`: block "The Lunar New Year"; the textures table (5); the guard's seasonal
  effect on the slices is now St Patrick's shamrocks.
- `tools/input-readers.mjs`: the lanterns out of the seasonal effects that read the slices, a group
  of their own (13); one line of `tools/input-expectations.json`.
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The view, the settings and the sound.** `project`, `orbitAt`, the five settings' shares,
   `runOf`, `loudness`.
2. **The street and its ear.** `createStreet`, `lay`, `rand`, `hear`, `looks`, `snapLooks`,
   `levels`, the wind and the gust.
3. **The lanterns.** Hanging (`hang`, staggering, sizes, `sideOf`), the score and the share lit,
   the glow, the swing, the flare, the brightest.
4. **The dragon.** The loop, the head on its spring and its trail, the look and the neck, the jaw,
   the pearl, the coil and its fit.
5. **The pools and the syllables.** Sparks, paper, smoke and flashes; the pops.
6. **The crackers.** The chain, the bangs, the smoke, hanging them again.
7. **The light.** `stepLights`.
8. **The celebration.** `celebrate`, `accent`, `heedMachine`, `heedGap`, `celebStep`; `stepStreet`,
   `advance`.
9. **What is drawn.** `createSheet`, `dress`, `dressDragon`.
10. **The scene.** `definition()`: the scales, fringe, crest, poles' fade and puffs painted, the
    shaders, build, update, debug; the factory; the config; the pages; the readers.
11. **The seven things**, each measured.
12. **Render checks.** The block, with the street made again from the arithmetic frame for frame and
    what three.js is handed held against what it dressed; three recorded sounds over the eight
    voices; lit against unlit on dark and light; each setting; every setting at its most through a
    celebration on all three pages; the small page; the cost beside the fireworks'.
13. **Documents, stills, deliberate breaks.**

## Review focus

- The peak rule at every stage of the celebration, steady thumps and a loud voice: none stuck, the
  voice answered between celebrations, accents held to their limits.
- A pop as the mic opens, before and after a celebration, at page load and with Idle animation on.
- The lights: none cut; the bangs lighting the street while the flared lanterns hold the four.
- 100 lanterns and the small page: none touching, hanging still or swinging; nothing at the edges.
- The coil's fit, wherever round its loop the thump finds the dragon.

## Found during the build

- The back string's top lantern and the reared head reached the canvas's faded band on the 2:1
  pages: the back string hangs lower (10.8, sagging 0.7) and the coil starts lower (2.2).
- A flash born when every light was held took the faintest of them in one step, a light cut: it now
  waits for a light to come free.
- 100 lanterns ran into each other. A crowded string now hangs every other lantern lower when they
  would come closer than 2.8 radii, its lower row 4.4 radii down, below the tassels of the row
  above; the size a lantern may take counts how far it and its neighbour may be moved along the
  string; a lantern is drawn swung to the side no further than takes any part of it 0.45 of the way
  to its neighbours (`sideOf`), the swing stopped at 0.16 radians, and the push when it lights up is
  0.3.
- The chain ran to 5.9 s after the thump on the median, past the moment the coil is held: it is
  fitted to end by 5.3 s.
- An accent's kick on the lanterns was kept but never used: it now flares them 0.3 more as they are
  drawn.
- The celebration's gust came in at once and the strings jumped: it now comes in at 4 a second.
- Making the checks able to fail (below) found three things in the scene. The brightest lantern
  (the dragon's look) was held only against a brighter one, and an ember could be picked when none
  glowed over 0.4: now only lanterns over 0.4 count, the one held ranked 0.12 brighter. The coil's
  climb was fitted to a turn worked out as a whole, which the stepped, eased turn falls short of by
  0.025 radians: it is now summed step by step as the dragon is turned, and the climb ends with the
  head 1.05 radians round to the last digits. And a cracker's flash never held a light while the
  flared lanterns held the four, so the bangs lit nothing: a new flash not among the four now takes
  a light still free, at full, and fades out (a flicker, ranked no brighter for holding it); a flash
  made between steps, as an accent's is, counts as new.

## Breaking it on purpose

One-line breaks of `overlay/lunar.js` (a number, a sign, a comparison, a rate, a branch, a clamp, a
cap, a whole line left out), each run against the lanterns' section of `verify.mjs` alone, the
module loaded from the broken copy.

- **First round**, 170 breaks against the section's 53 checks as first written: 111 caught, 59
  slipped (the ear 2, the levels and the gust 3, the hanging 9, the lanterns 10, the dragon 7, the
  sparks 4, the paper 2, the smoke 3, the crackers 3, the lights 3, the celebration 7, the machine
  1, what is drawn 5). Many of the first checks read what they expected from the module's own
  constants or read the source. The section was rewritten: each expectation written out from the
  design, each small rule driven step by step with what it should come to worked out in the check,
  the settings' fallbacks driven through `update()`. That found the three things above.
- **Second round**, 176 (six more for those three fixes) against the 74 checks of the rewritten
  section: 176 caught.
- **The first review round's**, ten more (below): eight caught; two slipped. Testing the coil's miss
  against 0 rather than half a turn before it is wrapped changes nothing at all (the miss is never
  positive there). Never wrapping a miss below half a turn back was said here to change nothing a
  check could see, only turning the long way round into the short one; that was wrong. It changed
  what the street did: the climb never went the long way round, which it did for about 1 thump in
  10, and no check saw it (the third review found it). The miss and its wrap are gone now, with the
  coil rebuilt in the third review's fix round (below).
- **The second review round's**, four more (below): all four caught, the chin's beard hung straight
  down and the jaw hung lower by the edge check, the coil turned the wrong way and the head pulled
  to it half as hard by the check that holds the head to the coil.
- **Final** (before the third review), all 190 again against the 75 checks of the section then: 188
  caught, two slipped (the two above).
- **The third review's**, 48 breaks of its own (one, the tail fan's, not visible) and a control,
  and all of these again, each against the section after its fix round: in the third review
  round's section below.
- **The fourth review's**, 42 breaks of its own and a control, and 33 more of ours for its fix
  round, with all of the earlier ones again, each against the section after that fix round: in the
  fourth review round's section below.

## The first review round

An independent review (Opus, given the code, the checks and the documents, not this plan's
conclusions) confirmed the peak rule, the mic-open guard, that no light is cut, that no stage sticks
and no number goes bad, the hangers' clearance and the five textures, and found eight things:

- **The coil's turns were shown on one phase.** The climb's check asked for 1.25 turns on the one
  thump it made; the climb turns the coil as far as brings the head to its end facing the street,
  so how far the head goes round depends on where the thump finds it. The check now sweeps the
  thump over 14 phases (13 thumps 0.67 s apart, a lap of the voice's, and one where the head is
  furthest round toward the street) and asks for more than 1.1 turns at each: measured, 1.18 to
  1.64. The documents give the range.
- **The lights' check missed two gaps.** It never asked that a source gone gives nothing as it goes
  (a flash put out at a third of its life passed), and checked a light's brightness against its
  source for lanterns only. Both are asked now: a source gone gave 0.0000 at the most, and flashes'
  lights are checked in 1833 steps.
- **Objects were made every frame**, in `show()` (a closure and the lists of what to upload) and in
  `dress()` (a closure for the cords): now module constants and one module function.
- **On a small page a lantern's light was not where it is drawn**: lights were placed at the middle
  of the lantern as it hangs at the usual size, up to 0.094 away from the middle of its paper as
  drawn 1.5 times larger. `dress()` now keeps each lantern's drawn middle (`lanMid`), and a check
  holds every light a lantern holds to its halo's middle on both page sizes (3.4e-7 off at the
  most).
- **The first frame was drawn at the usual size**, as the canvas's height is measured as each frame
  is drawn, for the next: the first frame now reads it from the canvas (once), and a check drives
  that through `update()` (1.3166 times larger on the first frame at 300 high, 1.5 at 220).
- **Facing is not heading.** The head may look at the viewer while the body goes away. A share is
  now measured and bounded too: the dragon goes more than 120 degrees away from the viewer, its tail
  to the street, 9.2% to 11.3% of a minute.
- **Source pins where behaviour can be driven.** The check that read the source for `Math.random`,
  a clock, `bins[i]`, `machine.step(` and `heedMachine(` is replaced by one driven through `build()`
  and `update()`: no call to `Math.random`, `Date.now` or `performance.now`; the page's `slices` and
  `micBands` set to nonsense change nothing in the street; the machine stepped once a frame, always
  told its pieces never come home, and shown no peak in the mic's first 0.4 s.
- **Words.** The CHANGELOG named an EFFECTS section that was not there yet, and did not say that
  Celebration sensitivity also decides which peaks are accents; `SHAPE_R` had three numbers no code
  used; the gust's comment called the celebration's wind twice as strong (it is one and the gust
  times as strong); the stages' comment left out when the crackers are hung again, and the lights'
  left out the lanterns and the crackers they light; dead code; the spec said nothing was made in a
  frame (true now of the scene's own) and gave the climb as 1.49 turns. All put right. Left as it
  was then: the Node edge check took the head as a ball and noted nothing else of it (the second
  round found that this missed the beard under the chin).

## The second review round

A second independent review (Opus, given the code, the checks, the documents and the measured logs)
confirmed the lanterns' drawn middles and the lights placed at them, the first frame's read of the
canvas, the lights' watcher, the check driven through `update()`, the pools, and every figure in the
EFFECTS draft but the edge's, and found what follows. The first item began before the review: the
review was given what had been done about it, and found it short.

- **The render suite's three Lunar failures.** The first whole render run failed three Lunar checks
  whose bounds had come over from the fireworks' shell counts: the share lit held under 0.6 (the
  design lights up to 0.85 of the lanterns), each voice's lanterns lit within three times as often
  as each other's (the voice's colour ranks the lanterns, so music, with little in its top run,
  lights those 0.078 of the time), the share lit steady over all five passes (the first starts from
  silence), and a lit lantern's colour read at its middle (where it shows its candle). They now ask
  that every voice's lanterns are lit some of the time, which ones by the sound's colour (the 220 Hz
  voice lights the lowest run's lanterns under two thirds as often as the 150 Hz voice), the share
  lit steady from the second pass within a tenth of the lanterns, Gain changing how many and the
  voices' order alike (Spearman's 0.7 at the least), and a flared lantern's gold read on the paper
  round its middle. The review found the lantern check would still fail (4 unlit lanterns where 5
  are asked: they were looked at mid-phrase, those going out not yet out), and that none of the
  three had run (the cut-down copy of the suite failed to start); the lit and unlit are now looked
  at after two seconds of a steady voice, and the copy keeps the kit's block. A probe under Node
  showed the first pass's lower share is the voice coming in from silence (a share of 0.29 lit in
  its first second; the share asked the same from the second pass on). The bound of a tenth was set
  after the first run had measured 0.088 at the most: said here as such.
- **The beard under the chin reached the band the canvas's own fade clears**, 1.014 of the way down
  on the 1920 page with the jaw open (in 0.8% of frames at the usual drift), which the Node edge
  check missed (it took the head as a ball) and the render suite cannot see (its edge reads lie
  inside that band on every page). The chin's beard is swept back (0.943 now), the beards are one
  list shared by the head and the checks, and the edge check follows their tips and the whiskers.
- **The coil sweep could not tell a head that skips a turn**: its bounds (1.1 to 2.3 turns) passed
  the long way's 1.18 beside the coil's 2.17. A check now holds the head to the coil: the same way
  round, and within a sixth of a turn where the coil turns the short way (0.038 at the most).
- **Words.** The spec and this plan gave wrong figures for how far the head's parts reach and said
  the render suite covers them; the head was called a ball 1.3 across (its radius is 1.3); the spec
  said nothing is made in a frame (three.js keeps a small note of each part of a list it is told to
  send, as for the fireworks; `show()`'s loops are now by index); the spec gave the chain's gaps as
  designed, not as measured; the loudness check's words named Gain, which the scene does not hand
  it. All put right.
- Left as they are: the check that a light is at its halo's middle looks at the lanterns holding
  lights (four at each size); the heading share is taken with the module's own `goingOf` and
  `facingAngle`.

## The third review round, and its fix round

A third independent review (given the code, the checks, the documents and the logs) confirmed 27
findings and disputed none; the owner ruled on what each should come to. Each was reproduced on
08be951 first, and each new check was run there before the fix: 13 of the 24 new checks failed on
08be951, those of the behaviour found wrong; the other 11 hold what 08be951 already did and were
written for the breaks that slipped, which they catch (below). Two more came later in the round: the
strings held as far as they swing (it fails on 08be951 too, a cracker 1.085 of the way out), and the
dragon's waves, way in and slowing, for our own breaks that slipped (it cannot run on 08be951, which
plans no way in). The section has 101 checks (75 on 08be951).

- **The lanterns after the voice stops.** With a share under one lantern the mark sat on the top
  score, so one to three lanterns stayed at 0.60 for about 11 s and kept a light. The share now
  follows the talk (`TALK`: held 0.8 s through a gap, then let go at 5 a second), and its edge falls
  0.7 of a lantern below the share times the count, the mark going on past the brightest (`EDGE`).
  Measured in the check's ten runs (1, 2, 10, 60 and 100 lanterns after half a minute of quiet and
  loud talk by the 150 Hz talker, then a level of 0.02): every lantern back within 0.05 of its ember
  3.43 s after the voice stops in the slowest, the brightest at 0.6 for 0.08 s in the longest (on
  08be951 never within 15 s, the brightest at 0.6 for 15.00 s); in a celebration's clearing with
  talk going on, 0.200 (0.600). Over the fourth review's 720 runs (six seeds, both voices quiet to
  loud, music and a shout, silence at 0, 0.02 and 0.14, 1 to 100 lanterns), 3.53 s in the slowest
  (a shout, 100 lanterns, silence at 0.14), on 02b61a8.
- **One or two lanterns.** The same edge held a lone lantern at 0.60 whatever the voice. Now one
  lantern glows 0.47, 0.74 and 0.85 under quiet, normal and loud talk, fully lit for 0.65 of the
  loud talk, and two 0.85, 0.92 and 0.94, fully lit for 0.85 (0.60, 0.60, 0.60 and 0.60, 0.60, 0.66
  on 08be951, fully lit 0.00 and 0.01).
- **Which lanterns light over minutes.** Each lantern's fixed mark (0.5 of its score) outweighed the
  voice. The mark is now 0.1, the wander 0.4, and the share's floor 0.035, so that the share lit
  stays about as it was. Over ten minutes, the least and the most lit lantern: quiet 150 Hz, 0.119
  and 0.445 (0.007 and 0.729 on 08be951); quiet 220 Hz, 0.008 and 0.524 (0.000 and 0.750); music,
  0.479 and 0.690 (0.358 and 0.835); by rank, the time each is lit follows its band's row by 0.89,
  0.89 and 0.87 and its mark by 0.37, 0.26 and 0.44 (the row 0.41, 0.53 and 0.48 and the mark 0.88,
  0.81 and 0.88). The share lit up to 10 minutes moved by 0.035 at the most (the table in EFFECTS).
- **The syllables after a pause.** The kit's beat comes before the voice's shape shows, and a beat
  not taken was lost. A beat is now held 0.25 s (`POP_HOLD`): 635 pops for 635 syllables under quiet
  and normal talk, 82 of the 82 that start a phrase (18 and 319 pops, none of the 82, on 08be951);
  through `update()`, 175 pops at 30, 60 and 144 frames a second, quiet and normal (21, 8 and 12;
  88, 92 and 107).
- **The pop's flash at a low Firework rate.** Below 50 its size goes as the root of the rate's share
  and its light as the share: 0.126 and 0.080 at 5, 0.283 and 0.400 at 25, 0.4 and 0.8 from 50 (0.4
  and 0.8 at every rate on 08be951); none at 0.
- **Sizes on the small page as Lantern count moves.** The size a string allows is eased to, and held
  while lanterns taken down still shrink: 1.7% a step at the most, Lantern count moved one at a time
  (15.2% on 08be951), and none drawn larger on its way out from 100 to 0 (1.5 times). Moved further,
  as the fourth review found, it still changed up to 50.5% in a step in one go and 30.6% dragged
  (the fourth round, below).
- **Lanterns through each other as the count moves.** Those staying wait for those going, and those
  coming wait for those staying (`MAKE_ROOM`): no step with two touching (499 on 08be951).
- **The dragon's body through itself, the pearl's pole through the body, the head's step.** The coil
  is rebuilt: at the loop's middle, wound the way the loop goes round it, the way in planned
  (`planIn`) and the way out round the coil to the loop's back, so that the dragon never crosses its
  own body; it climbs 1.15 a turn; the head on its spring is told how fast its target goes; the
  poles stop just over the body. Over 24 thumps round the loop under the 150 Hz voice, 15 s each:
  no two rings 8 or more apart nearer than their two radii, by 0.101 at the least (-0.753 on
  08be951); the pearl's pole clear of the body by 0.031, the dancers' by 0.025 (-0.440 and -0.461);
  the head's largest step 0.1546 (0.2062). Over 48 thumps the fourth review measured, on 02b61a8,
  0.091 under the voice and 0.042 in silence for the rings, and the head's largest step 0.1591 and
  the pearl's 0.1836 under the voice. The miss and its wrap (break 186) are gone with the old fit.
- **The dragon in the lanterns.** The front string is lower and nearly straight (8.25 high, a sag of
  0.8), never more than 18 lanterns, and drawn no more than 1.25 times larger on a small page; the
  middle string's swag is shallower (1.8); the loop is lower (3.8, 0.9 lower at the front) and
  further forward (its middle 2.35 in front). At every count from 1 to 100, at both sizes, on the
  loop and in a celebration: no moment with the dragon or its pearl in a lantern, the head 0.192
  from one at the nearest (20354 and 12137 moments met on 08be951, -0.699; the pearl was taken into
  the check in this round, the solid pearl having met lanterns on 08be951 too). The face, within 60
  degrees of the viewer: silence 96.8% of a minute, the voices 94.0%, 94.6%, 93.3% and 93.3%, music
  93.9% (96.6%, 96.0%, 95.4%, 95.5%, 95.4% and 93.8% on 08be951); away, its tail to the street, 9.1%
  to 11.6% (9.2% to 11.3%).
- **A stall is not the mic coming on.** When the machine starts again whole after a stall with the
  mic on, it is told its own wait is past: a thump 0, 1, 6 or 23 frames after a stall of 1.2 or 5 s
  starts a celebration every time (none of them on 08be951); the mic really coming on still keeps
  the 0.4 s.
- **The whiskers and the crackers (found in this round, not by the review).** With the loop's ends
  brought forward to the crackers' depth, the whiskers, the part of the dragon that reaches furthest
  across as it turns there, passed through the bottom of a string: a new check (a minute each of
  silence, the 220 Hz voice with two thumps and music; every cracker as drawn, its tube, and the
  cords) found 29 of 3540 moments with a cracker met, by 0.029 at the most (6 and 0.021 on 08be951,
  where the loop's ends were further back). The strings now hang 8.5 either side of the middle, not
  8 (`CRACK.X`): none met, the whiskers 0.039 from a cracker at the nearest, in silence. The check
  of the canvas's edge now notes each cracker's tube at its two ends (it took a ball of 0.13 round
  its place). That check passed at 8.5 (0.933 of the way across), but a reviewer's break that only
  changed the random stream took a cracker to 0.989: over 100 celebrations, each with its own
  stream, the crackers came 1.038 of the way across at the most and in 19 of them reached the band
  from 0.98 (0.979 at the most and none with the strings at 8, so 08be951 had all but no margin), a
  string of 60 swinging its foot up to 1.22 across the street and 0.99 into it. A string now swings
  no further than takes its foot 0.4 across and 0.2 into the street (`CRACK.REACH`, `swingRoom`),
  and a bang makes a long string jump that much less: over the same 100, 0.930 at the most and none
  at the band; held as far as they go every way, 60 crackers hung down to 1, 0.947 at the most
  (1.141 before, 1.085 on 08be951; a new check); the edge check's own figure 0.903. Over 40
  celebrations a string is at the end of its swing 0.2% of the time across and 0.0% into the street
  (0.7% and 0.5% before). The whiskers still 0.039 from a cracker at the nearest. Confetti at the
  most 866 pieces (864).
- **The checks.** No pops through the hold and the clearing as well as the bang; the smoke's places
  used again over six celebrations (360, 359, 360, 359, 360 and 359 puffs at the most); the neck's
  80 degrees read from where the look settles (80.000 at six places), not handed to `turnToward` by
  the check; the left-hand lanterns chosen by where they hang, in the Node check and in the render
  suite; the gold caps counted as drawn (`debug().drawn.gold`: 60 and 60, 10 and 10). For our own
  breaks that slipped: the dragon's waves run faster in a voice (8.58 radians in 2 s against 3.77 in
  silence), it gets in to the coil when and where it was planned to (thumps at 24 places round the
  loop: 0.017 s and 0.005 radians off at the most; 0.150 s and 0.076 radians with the way in planned
  once) and slows to its stop at the climb's end (2.09 radians a second at the most in the 0.1 s
  before, against 3.80 without the slowing); the jaw's hinge and the beards are among the design's
  numbers.
- **The render check that the share lit is steady.** It said the share lit is steady from the second
  pass within 0.1, with no reason given for its moving at all and no margin stated. Each pass is the
  same six-second recording again, and the share still creeps from pass to pass because the ear is
  still learning: each band's average and spread move at 0.25 a second (`NORM`), and only while the
  level is over 0.08, which a pass of six seconds, pauses and all, does not see out. The check now
  says so, and keeps 0.1: over three runs of the render block on the final code (the same to the
  third place in each), passes 2 to 5 came 0.032, 0.079 and 0.059 apart at the most, so 0.021 to
  spare (0.031, 0.088 and 0.057 earlier in the round).
- **The breaks that slipped.** Checks were added for each of the 25 of the review's breaks that
  slipped, and the tally run again on the final code: The first full run (98 checks, the strings
  still at 8; our own load at the time sent 118 of our runs past five minutes, 112 of them after a
  check had already failed): of the review's 49, 47 caught, its 18 (a bang throwing no sparks) and
  45 slipped; of our 190, 183 caught, our 55 slipped and 6 not settled. The celebration as drawn now
  counts the sparks of every bang (720 for 120 bangs), for its 18. The second, of the breaks touched
  since (99 checks, the strings at 8.5): the review's 18, 27, 31, 32, 33 and 47 caught, 45 slipped;
  our 6 unsettled all slipped (76, 144, 173, 179, 187 and 188), as did 55, and checks were added for
  76, 144, 179, 187 and 188 (above). The third, every break again on the final code with nothing
  else running (101 checks; ours now 194, four new ones of the strings' room): of the review's 49,
  48 caught, 45 slipped; of ours 190, with 55, 99, 173 and 193 slipped. Our 99 (paper come down to
  the street left to its life's end) had been caught only by chance, a cracker moving 0.052 in a
  step against the 0.05 allowed, which the strings' room took away; the paper check now says a piece
  come down to the street is taken away at once, and catches it. Last, the five slipped against the
  final section: 99 caught; the review's 45 and our 55, 173 and 193 slipped. So on the final code
  the review's 48 of 49 are caught and 191 of our 194.
- **Words.** Six accents, not five; four seasonal 2D effects read `bandAverage`, and the Lunar New
  Year is among the scenes that hear runs of the log bands; the coil's figures, now from when its
  pull is half on; what the street does with the mic off mid-celebration, Idle animation on and off
  (it stops, as every kit scene does with both off); what each setting does across its range, the
  keys and the dock's labels kept.
- **Left as they are.** The head's antlers and mane still reach over its own neck as it turns to
  face the viewer (0.517 into the rings in the climb, 0.375 on the loop; in the spec). The
  fireworks' `heedMachine` has the same stall as the one fixed here; it is outside this round and
  unchanged. Under the voices the face is within 60 degrees of the viewer up to 2.2 points less of
  the time than on 08be951 (93.3% to 94.6% against 95.4% to 96.0%), the loop now passing under the
  lanterns. The lanterns now hang together in the top band of the picture, the dragon's loop below
  them. While it turns, the face may be about 100 degrees from the way it is going as the look
  catches up (it settles at 80.000). The uncoil, out round the coil to the loop's back, is longer
  than the old one: talking, the dragon takes up its loop 10.4 to 10.5 s after the thump, before the
  voice is answered again at 11.22 s; in quiet it is still uncoiling then, and takes up its loop
  14.9 s after the thump. The pearl's flame (drawn as a glow, not the solid pearl) overlaps a
  lantern in 189 of 9600 moments, by 0.180 at the most (820 and 0.844 on 08be951). Four breaks slip
  on the final code. The review's 45 (the paper pool's top never trimmed) changes nothing to be
  seen, only how far each step looks through the pool. Our 55 (the share's cap taken off) changes
  nothing: the share comes to 0.835 at the most, under its cap. Our 173 (the climb's turns fitted
  from where the dragon gets in, not from where it would be at RISE_T) changes nothing in silence at
  48 places round the loop; talking, at a few of them, the climb ends sooner, 1.97 s after the thump
  at the soonest against 2.27 s, still within half a turn of RISE_T, so no check sees it. Our 193 (a
  cracker being hung again counted in at once) makes a string's room close a little faster as it is
  hung again: 0.0147 radians a step at the most against 0.0136.

## The fourth review round, and its fix round

A fourth independent review (given the code at 02b61a8, the checks, the documents and the logs)
confirmed 17 findings and disputed none; the owner ruled on what each should come to. Each was
reproduced on 02b61a8 before it was fixed, and each new check was run there first: the section has
111 checks (101 on 02b61a8), and on 02b61a8 100 pass and 11 fail, those of the behaviour found wrong
(c0 to c7) and the check that pins the design's numbers. The checks for c8, c9 and c10 hold what
02b61a8 already did and were written for the review's breaks that slipped, which they catch; three
more, and a wider check of the join, were written for breaks that slipped in this round's tally
(below).

- **c0, sizes on a small page as Lantern count moves far.** The size a string allows was eased in a
  measure the clamp on the drawn size hid, so the whole change seen came in two steps once the
  lanterns going had shrunk. Now how much larger each lantern may be drawn (`wideFor`) is itself
  followed, a critically damped spring at 4 a second (`SIZE_RATE`), and the size drawn is taken from
  it (`drawnR`); places along the string are a spring at 6 (`LOOK_RATE`). Lantern count moved
  between each two of 12 counts from 0 to 100, in one go and a step a frame, drawn up to 1.5 and
  1.32 times larger (the check): a lantern hung all the while changes its drawn size 1.20% in a step
  at the most, 64 to 12 in one go (50.47% and 32.41% on 02b61a8); between each two of 58 counts
  (every even count, and 1, 3, 5, 7, 9, 65 and 99), the same ways and sizes, 1.56% at the most (70
  to 8, in one go and dragged alike); dragged from 100 to 20 the review measured 30.6% on 02b61a8
  and 15.2% on 08be951. A lantern hung all the while slides 0.687 along its string in a step at the
  most (1.744 on 02b61a8, 12 to 100 in one go; after a drag the review measured 0.706 on 08be951);
  the first step of a move from 20 to 90 takes those still hung 1.00% of the way along the street
  (9.52% on 02b61a8). No step with two lanterns of a string touching.
- **c1, two to five lanterns.** The edge (0.12 wide) was much narrower than two lanterns' scores lie
  apart, so one was full and the other at its ember until a share of about 0.65. The edge is now as
  wide as the scores lie apart where the mark falls (`gapAt`: the mean gap to the next score each
  side, followed between the two lanterns the mark falls between), and the mark goes on past the
  brightest that much further. With two lanterns under quiet, normal and loud talk, the other glows
  0.243, 0.317 and 0.382 on the mean (0.216, 0.226 and 0.227 on 02b61a8) and the brighter 0.67, 0.80
  and 0.86; under a steady voice at a level of 0.15 to 0.65 the other glows 0.233, 0.267, 0.312,
  0.381, 0.433 and 0.493 (0.200, 0.201, 0.203, 0.244, 0.236 and 0.283); with three, four and five,
  the second brightest 0.303 to 0.625, 0.452 to 0.830 and 0.615 to 0.868 from quiet to loud (0.220
  to 0.695, 0.385 to 0.851 and 0.641 to 0.888); none of two to five held at 0.6 longer than 0.20 s
  (0.17 s) under the check's one talker (the fifth review found that it holds for that input alone:
  fix round 5, below). One lantern is as it was: 0.47, 0.74 and 0.85.
- **c2, the head as it uncoils.** The coil's neck (as far round as the face must turn to meet the
  viewer) held through the uncoil, so the head looked back at the viewer as it went away and its
  neck ran across its face: the snout and jaw 0.390 inside the neck (8 thumps round the loop, silent
  and talking). Now the neck closes back to 80 degrees over the uncoil's first 1.2 radians
  (`WIDEN`), and the face is held to the neck as its look follows: 0.000 inside the neck. The face
  is up to 89 degrees from the way it goes while uncoiling (16 thumps, silent and talking). Within
  60 degrees of the viewer over a minute of each sound: silence 95.6%, the voices 91.4%, 92.0%,
  90.9% and 91.4%, music 92.0% (96.8%, 94.0%, 94.6%, 93.3%, 93.3% and 93.9% on 02b61a8).
- **c3, the way in to the climb.** The climb's foot could be as low as 1.6, so the head came in low
  and near the viewer. The foot now comes no lower than 2.45 (`FLOOR`; 1.7 where the thump finds the
  head at the loop's very back, eased between the two). For 200 thumps spread over a lap, silent and
  talking, each watched 4.5 s, every point of the head on both page shapes at the camera's drift and
  at both ends of drift 100: its lowest point 0.878 and 0.898 of the half-height below the middle,
  none reaching the band the canvas's fade clears (from 0.91 and 0.93); on 02b61a8 1.148 and 1.265,
  with 61 silent and 127 talking climbs reaching the band. The climbs are shorter for it: over 14
  thumps a second apart the head goes 0.64 to 1.59 times round the coil (1.03 to 1.94), climbing
  from 2.38 to 3.30 high (1.85 to 2.79), with 21 to 57 of its rings wound round the pearl (45 to
  74).
- **c4, the join to the loop.** The feed-forward was cut in the step the uncoil joined the loop, and
  the head all but stopped: its least speed in the 1.2 s after against its mean in the 0.3 s before
  0.215, its speed changing 0.940 a second in a step (8 thumps, silent and talking). Now the uncoil
  gets going over 0.8 s (`GO`), the step that reaches the join is carried on round the loop, and the
  head's way of following (it aims a step behind its target) eases off with the coil: 0.791 and
  0.030. Over 16 thumps silent and 16 talking, the largest step-to-step change of speed near the
  join 0.032 a second (talking; 0.008 silent), and anywhere in the uncoil 0.216 (talking; 0.055
  silent), at its start as it gets going.
- **c5, the crease.** The sharpest bend of the spine, as its radius over the ring's drawn height:
  0.117 on 02b61a8 (uncoiling, talking), 1.087 now (8 thumps, silent and talking); over 16 thumps
  each way, 1.071 at the least. The head no longer overshoots the climb's stop and creeps back (it
  aims a step behind its target), and coming in it turns no more sharply than a radius of 0.7
  (`BEND`).
- **c6, the pearl's pole and the head.** The pole now stops just over the head's and the jaw's solid
  balls as they are drawn (`overHead`), is not drawn while it hangs from inside one, and is let down
  over 0.6 as the head passes clear (`POLE_EASE`). Into the head at the most: 0.319 on 02b61a8,
  0.000 now in the check and in 24 thumps silent and 24 talking, each watched 22 s, every frame. It
  still clears the body by 0.041 (the dancers' 0.022).
- **c7, a mic opened while the page drew nothing.** The capture says each time it opens the mic, at
  once, even while the page draws nothing; each is counted (`micOpening`) and the next frame drawn
  restarts the mic's 0.4 s. A thump 0, 1, 12 or 23 frames after the page draws again, after a stall
  of 1.2 or 5 s, before the first celebration and after one: none heard and one 25 frames after
  heard (on 02b61a8 each of the four started a celebration); with the mic on throughout, a thump 0,
  1, 6 or 23 frames after a stall still starts one every time.
- **c8, c9, c10, the checks.** The dancers' poles are held to their whole 2.4 on the loop and over
  0.15 in the coil (0.188 at the shortest, uncoiling; 0.386 on 02b61a8); the second brightest of two
  to five lanterns is held to follow the voice, which needs the mark's interpolation; the rear is
  held both early and late (a tenth reared 0.45 s before the climb stops at the most, the head then
  0.24 below the top; nine tenths 0.83 s after it reaches the top). Each catches the breaks it was
  written for: the review's 33, 34 and 35, 10 and 29, and our 208, 226 and 227.
- **c11 to c16, the words.** Each figure is now a measurement with its scenario, and the documents
  agree. The head's and pearl's largest steps: 0.115 and 0.118 through 30 s of the 150 Hz voice with
  one thump; over 48 thumps spread over 15 s, 0.153 and 0.184 under the voice, 0.138 and 0.179 to
  music, 0.132 and 0.172 in silence (the review measured 0.1591 and 0.1836 on 02b61a8). The cost
  from this round's full render run (below). The lanterns back at their embers: the check's ten runs
  2.52 to 3.42 s, and over 1584 more runs 3.52 s in the slowest (a shout, 100 lanterns, silence at
  0.14), 6 of them over 3.5 s. The body's rings: 0.194 at the least over the check's 24 thumps under
  the voice; over 48 thumps 0.194 under the voice and to music and 0.171 in silence, and over 96 in
  silence looked at every step 0.151 (the review measured 0.091 and 0.042 on 02b61a8). Talking, the
  dragon takes up its loop 10.98 to 11.00 s after the thump, before the voice is answered again at
  11.22 s; in silence it is still uncoiling then, back on its loop 15.28 to 15.30 s after, and the
  coil's pull under a tenth 17.85 to 17.87 s after. The pops: in the 35 s run, 34 before the thump,
  none until the voice is answered again, 8 in the 2.12 s after, 18 in the 5 s after and 47 to the
  end; in the 13.33 s run, 8 in the 2.13 s after.
- **Breaking it on purpose.** Every break was run again on 3bccf62 against the section then (108
  checks), and those that slipped were run again against the final section (111 checks). The
  review's 42 and its control: on 3bccf62 38 and the control caught; its 13 and 14 (a beat held a
  whole second, or never let go: a click pops when the voice comes up to a second later, or however
  late), 19 (a string with none left given the most room) and 25 (the uncoiling without its extra
  turn) slipped; against 02b61a8 in the review's own run 13, 14 and 25 slipped too, and 19 was
  caught by the small page's sizes, which jumped there. The third review's 48 and its control: 46
  and the control caught on 3bccf62; its 45 slipped as before, and its 21 (the body's waves run
  toward the head), caught before only by the head's jumps through the celebrations, which this
  round took away. Our 227 (33 new for this round): 220 caught; 55 and 193 slipped as before, and
  203, 206, 209, 215 (the pearl's pole let down whole as soon as it is beside the head) and 219 (the
  head not let get going as it uncoils). For those that change what is seen the section now holds
  that the body's waves run from the head toward the tail (4 rings in 0.4 s in silence, 8 to 9 under
  each voice); that a beat the voice does not follow is let go after its quarter second (a click,
  and the voice 0.2 s later pops once, 0.3 s to 5 s later not at all); that the pearl's pole is let
  down over the head as the head passes, never all at once (how far it may reach over the head and
  the jaw changes 1.093 in a step at the most, over the 24 thumps talking of the body's check; 2.390
  with our 215); and, in the join's check, that the head's speed changes smoothly as the uncoil gets
  going (0.213 a second in a step at the most; 3.880 with our 219, and 0.958 on 02b61a8). Against
  the final section the review's 13 and 14, the third review's 21 and our 215 and 219 are caught,
  and the rest slip. Of those, the review's 19 and 25 and our 203 change nothing: every lantern's
  drawn size and place the same at every step over 48 count moves at both small sizes (19 and 203),
  the least clearance between two lanterns of a string the same over 960 (203), and the uncoil
  always starting 3.671 radians short of the loop's back over 200 thumps silent and 200 talking, so
  the turn is never added (25). Our 206 and 209 move the mean glows of one to five lanterns by 0.02
  at the most. So on the final code: of the review's 42, 40 and the control caught; of the third
  review's 48, 47 and the control; of our 227, 222.
- **Found in this round, not by the review.** Checking the pearl's pole every frame (c6) showed the
  pearl itself, a ball of 0.24 led 0.3 radians ahead of the head and 0.75 over it, passing into the
  head's snout and nose as the head turns toward the viewer: over 24 thumps round the loop, each
  watched 22 s, its surface goes into the head 0.159 at the most on the plain loop in silence and
  0.251 talking, in 6.4% and 13.5% of the time there, and up to 0.252 in 15.4% and 12.0% of the time
  after the dragon takes up its loop again; never in the coil. On 02b61a8 the same (0.256 at the
  most; 6.4% and 12.5% on the loop). Its pole is not drawn then, as it hangs from inside the head.
  Not changed: it is not among the findings, and how the pearl should lead the head is the owner's
  to rule (in the spec's known items).
- **The poles, also found in this round.** A pole changes its length at once as the body passes it:
  each ring is a cap the pole stops over, coming down at its rim to the ring's middle, and past the
  rim the pole hangs whole. Over 16 thumps round the loop, silent and talking, each watched until 2
  s after the dragon takes up its loop again, and a minute of the plain loop each way, every step: a
  dancer's pole changes its length by more than 1.0 in a step 129 times, 1.911 at the most
  (uncoiling), and the pearl's 8 times, 1.203 at the most (after the dragon takes up its loop
  again); on 02b61a8 134 and 16 times, 1.768 and 1.837 at the most. Over the head (c6) the pearl's
  pole is let down over 0.6, yet as the head comes in fast how far it may reach there changes 1.093
  in a step (above). Letting a pole down past a ring's rim over 0.6 further out was tried: the
  largest change in a step came to 0.505 and 0.636, but the dancers' poles on the loop were cut to
  2.253 by rings 11 or more along that come that near, against the c8 ruling, so it was not taken.
  Whether a pole should be let down over time or over how near the body is is the owner's to rule
  (in the spec's known items).
- **Left as they are.** Coming in and climbing, the head faces the viewer while its body goes round
  the coil, and its snout, mouth and jaw come into its neck: over 16 thumps round the loop each way,
  0.398 and 0.394 at the most coming in and 0.399 and 0.406 climbing (silent and talking), over a
  tenth for 1.67 and 2.00 s and for 6.43 and 5.70 s in all (0.396, 0.386, 0.400 and 0.396 on
  02b61a8, for 2.20, 2.60, 9.07 and 8.80 s, the climbs being longer); the ruling for c2 is the
  uncoil's. After the dragon takes up its loop again, talking, its jaw comes 0.279 into the ring
  behind its head at the most, over a tenth for 0.60 s in the 16 (0.339 and 1.62 s on 02b61a8). The
  antlers and the mane still reach over the neck as the head turns (0.325 in the climb, 0.359
  uncoiling, 0.412 on the loop; in the spec). The climbs are shorter (c3). The dancers' poles are
  shorter in the coil than before, 0.188 at the shortest against 0.386, as the coil is lower. Over
  48 thumps the pearl's largest step, 0.184, is over the 0.15 the one-thump check allows (as it
  rises over the coil, 0.32 s after a thump); the check keeps its one thump, and the documents give
  both. The head's speed changes most as the uncoil gets going (0.216 a second in a step, talking).
  The face meets the viewer a little less of the time (c2).
- **The count in 2af6907's message.** Its message says four checks were written for the breaks that
  slipped. There were three new checks (the body's waves, a beat let go after its quarter second,
  the pearl's pole over the head) and the join's check widened to the uncoil's getting going: the
  section went from 108 checks to 111. The message stays as it is (no history is rewritten).

## Fix round 3: the owner's rulings on the poles, the pearl and the neck

The owner ruled on the two things the fourth review's fix round left for a ruling (the pearl in the
snout, the poles changing their length at once) and on the face coming into the neck before the
uncoil, and let three things stand. Each check was written first and run on 6fcf9cc: the section
has 112 checks (111 on 6fcf9cc), and on 6fcf9cc 107 pass and 5 fail: the look (in the coil, its
face 169.634 degrees from the way it is going), the neck (0.406, its chin in ring 10, climbing,
1.00 s after thump 15, talking), the pearl (0.253 into the head, its snout, on the loop, 54.37 s
into a minute of the plain loop, silent), the poles (a pole's length changing 1.911 in a step, pole
1, uncoiling, 12.18 s after thump 9, silent) and the check that pins the design's numbers. The
check that the poles never pass through the body is folded into the poles' new check, which
measures how deep and how long a pole is drawn into a ring. The three new checks run 16 thumps
round the loop silent and 16 talking, each watched every step from 2 s before to 22 s after, and
a minute of the plain loop each way (53280 steps); the figures below are theirs unless a probe is
named.

- **The poles (ruling 1).** Each pole's length as drawn now follows how far the body lets it reach
  (`stepPoles`), taken up no faster than 20 a second and let down no faster than 4 (`POLE_RATE`;
  0.333 and 0.067 a step), and the pearl's is taken up for the head as it will be up to 16 steps
  on at its speed then as well (`POLE_AHEAD`). A pole's length changes 0.333 in a step at the most
  (the pearl's, taken up, after the dragon takes up its loop, talking; 1.911 on 6fcf9cc); a pole
  drawn into a ring as it eases goes 0.059 into it at the deepest and stays 3 steps (0.05 s) at the
  longest (a dancer's, uncoiling, talking; in silence none, and a dancer's pole passing through the
  head unseen: fix round 5, below); by a probe over 48 thumps spread over 15 s under the
  150 Hz voice, each watched 15 s, every step, 0.121 at the deepest and 3 steps at the longest, in
  100 of 43200 steps. The dancers' poles hang their whole 2.400 on the loop (c8's check as it was)
  and 0.188 at the shortest in the coil. The pearl's pole goes 0.000 into the head. With the
  pearl's taken up at 12 a second it went into the head 0.241 without looking ahead, and 0.187,
  0.134 and 0.134 looking 8, 16 and 24 steps ahead; at 16 a second and 16 ahead 0.056, at 20 and 8
  ahead 0.056, at 20 and 16 ahead 0.000, as at 30 and 8 (a probe over the same runs as the checks).
  20 and 16 were taken. The comment on `poleReach` now says what the code does: how far a pole may
  reach changes at once as a ring's rim passes under it, and `stepPoles` eases the pole toward it.
- **The pearl (ruling 2).** The pearl leads the head by 0.5 radians (0.3 before). Where it would be
  is steered 0.3 clear of the head's and the jaw's solid balls as they are drawn, and the pearl is
  pushed out of them to 0.04 clear (`PEARL_GAP`, `clearOfHead`), the pearl and the poles stepped
  after the head has looked and its jaw moved, so that both meet the head as it is drawn. The solid
  pearl now comes 0.000 into the head on the loop, coming in, climbing, held, uncoiling and after
  the join, silent and talking; on 6fcf9cc, by a probe over the same runs, 0.253 and 0.251 on the
  loop (silent and talking), 0.214 and 0.241 coming in, and 0.198 and 0.252 after the join. It
  leads the head, the way it is going, in all 1500 steps of the check by 0.79 at the least (0.33).
  After the join it comes down from over the coil and its middle is behind the head's, the way the
  head goes, until 2.18 s after the join at the latest (2.28 s on 6fcf9cc; a probe over the same
  runs; in the spec's known items). Its largest step is larger (below).
- **The neck (ruling 3).** The face is held to 80 degrees from the way the head is going in every
  stage, the coil too, so coming in and climbing it looks where it goes, as it did uncoiling; held
  at the top of the climb, it is going toward the street, and faces it (within 0.0 degrees once the
  coil is held, the check; within 2.37 degrees from when it stops climbing, a probe over the same
  runs). Past the neck the face turns to the side, level, its rise let go over 20 degrees
  (`NECK_LEVEL`), not up over its back where its open jaw would come down into its neck; the look
  is drawn round by the way it is going where it would otherwise swing across behind the head
  (`NECK_SIDE`, and the look's own following), so the head comes round by its front; and the face
  turns to the look no faster than 7 radians a second (`LOOK_TURN`). The snout, nose, ridge, mouth,
  jaw and chin now come 0.000 into the neck in every stage, silent and talking; on 6fcf9cc, by a
  probe over the same runs, 0.398 and 0.394 coming in (silent and talking), 0.399 and 0.406
  climbing, and 0.279 after the join, talking. Within 60 degrees of the viewer over a minute of each
  sound: silence 95.3%, the voices 90.8%, 90.9%, 90.8% and 91.8%, music 91.8% (95.6%, 91.4%,
  92.0%, 90.9%, 91.4% and 92.0% on 6fcf9cc); none under 88%. With the head at the loop's right end
  and the front string's right-hand lantern straight over it, a second of its look leaves it 75.2
  degrees from the lantern, 93.9 with none (14.6 and 43.3 on 6fcf9cc, where it looked up over its
  back); the left-hand lantern 31.0 and 39.0 (26.8 and 45.2).
- **Found in this round: the head in the firecrackers.** With this look and nothing more, the head
  came 0.189 into the right-hand string of firecrackers at the loop's end in a minute of silence
  (the firecracker check failed); on 6fcf9cc it kept 0.218 off. At the loop's ends the face is now
  raised (facing out) or lowered (facing in) as little as it must, no further than 75 degrees, for
  the head as drawn to keep 0.15 clear of the string (`headClear`, `HEAD_FAR`, `HEAD_CLEAR`): the
  head comes within 0.107 of a cracker at the nearest (a probe over a minute of silence, every
  step), and the check's whiskers within 0.040. By a probe over the checks' runs the face is raised
  up to 6.4 degrees and lowered up to 40.7, in 0.3% of the steps on the loop and 0.3% coming in,
  and never as far as its 75. Three other ways were tried and not taken: the face jumped, or other
  checks failed, or the head came no further off. This way snaps the face too, found only by the
  tally (below): the raising is kept in the look, so at the loop's right end in silence the face is
  raised step by step to 51 degrees (25 without it), and as it swings across behind the head it is
  lowered to 9 in one step, a turn of 42.8 degrees (5.8 at the most on the loop on 6fcf9cc). Not
  fixed in this round; fixed in fix round 4 (below).
- **Left as they are (ruling 4).** The antlers and the mane over the neck: by a probe over 48
  thumps round the loop under the 150 Hz voice, each watched 15 s, every step, 0.315 into the rings
  12 or more behind the head in the climb (on fbc1167; the same on 6bd1947 by this probe, and 0.309
  by the fifth review's way of measuring it: fix round 5, below) and 0.414 after the join, clear of
  them held (0.568) and uncoiling (0.270); on 6fcf9cc 0.325, 0.359 uncoiling and 0.412. The shorter
  climbs: the head goes 0.64 to 1.59 times round the coil, as before. The pearl's step: the owner
  let 0.184 stand, with both figures given; this round's pearl moves further, as it is kept clear of
  the head coming in at it. On the 1920 page, through 30 s of the 150 Hz voice with one thump, 0.140
  (the check allows 0.15; 0.118 on 6fcf9cc); over 48 thumps spread over 15 s, each watched 15 s,
  0.247 under the 150 Hz voice, 0.248 to music and 0.171 in silence (0.184, 0.179 and 0.172 on
  6fcf9cc). Of the pearl's leads tried, 0.5 gave the smallest (0.300 at 0.3, 0.288 at 0.4, 0.267 at
  0.45). The head's own largest step in those 48 thumps is 0.167, 0.153 and 0.147 (0.153, 0.138 and
  0.132).
- **The tally, on fbc1167.** Each break on a copy of `lunar.js` against the final section (112
  checks). Our 58: those that touch the dragon, the poles and the pearl (69 to 86, 143, 168, 173,
  179, 185 to 190 and 213 to 227; 82 and 223 put on this round's text, breaking the same thing) and
  this round's 15 (228 to 242: the poles' ease, the pearl kept out of the head and steered round
  it, the look drawn round by the front, the face's turn, the neck in the coil, `NECK_SIDE`, the
  head kept off the firecrackers, the pearl's pole taken up ahead): 54 caught. 81 (the neck no freer
  in the coil) is now the design and breaks nothing. 214 (the pearl's pole kept off the head but
  not the jaw) slipped, caught on 2af6907: with it the pearl's pole is drawn up to 1.600 longer, in
  1482 of the 53280 steps of the dragon's guard, yet comes 0.000 into the head and the jaw as the
  check measures them, the pearl now led further and steered clear of the jaw. 235 (the pearl moved
  before the jaw) slipped: the pearl goes up to 0.120 elsewhere, in 9559 of those steps, and still
  0.000 into the head. 237 (the face turned to its look as fast as it likes) slipped: no check
  holds how far the face turns in a step; with it the face turns more than 8 degrees in a step in
  841 of those steps (14 on fbc1167), and looking at why showed the face's snap at the loop's right
  end (above). The third review's dragon, facing, coil, rear and head breaks (19 to 30; 28 and 30
  put on this round's text) and its control: all 12 and the control caught. The fourth review's
  coil and pole breaks (23 to 36; 34 and 36 put on this round's text) and its control: 13 and the
  control caught; its 25 (the uncoiling leaves without its extra turn of room) slipped as before and
  changes nothing: every pole, the pearl, the face, the head, the jaw and the rings the same at
  every one of the guard's 53280 steps.
- **The stills, on fbc1167.** The whole set again, with this round's close ones: the pearl ahead of
  the snout on the loop (three), the head coming in, climbing and held (six), the poles taken up
  and let down as the body passes and the pearl's over the head (five), and the pearl after the
  join (four), each looked at. Coming in and climbing the head looks where it goes, its snout clear
  of its neck; held, it faces the street; no pole is seen through a ring; the pearl is in front of
  the snout on the loop and, 0.3 s after the join, still above and behind the head, coming down,
  and ahead of it 1 s after the join (by the probe, 2.18 s after it at the latest: in the spec's
  known items).

## Fix round 4: the face snap

The owner ruled that the face snapping at the loop's right end, found by fix round 3's tally, is a
fault and must go, by the way out we gave in the known items, with the check first; that nothing
fix round 3 gained may be given back; and that five things stand as they are. The figures below
are from the dragon's guard (16 thumps round the loop silent and 16 talking, each watched every
step from 2 s before to 22 s after, and a minute of the plain loop each way: 53280 steps) unless a
probe is named; the probes run over the same runs unless said otherwise.

- **The check first (ruling 2).** The guard now measures how far the face as drawn turns in a step
  and holds it within 7 radians a second (6.685 degrees) in every stage, and on the loop to no more
  than it turned there on 6fcf9cc (5.809). Run with this round's section on f7918d7's `lunar.js`:
  112 of 114 pass; it fails (the face turns 42.841 degrees in a step, on the loop, 1.22 s before
  thump 13, silent: the snap) and so does the check that pins the design's numbers. On 6fcf9cc it
  finds 11.418 (coming in, 0.40 s after thump 12, silent) and 5.809 on the loop. A second check
  came with the fix: held at the top of its climb, from when it stops climbing, the head faces the
  viewer no worse than on f7918d7 (2.373 degrees; it passes there). The section has 114 checks.
- **The fix (ruling 1).** The raise or lowering that keeps the head off the firecracker strings is
  put on where the face is to turn, for the face as drawn alone, and never kept in the look
  (`headClear` takes that direction and leaves `st.look` alone). Of the least raise and the least
  lowering that keep the head 0.15 clear, the one nearer where the face is drawn then is taken, so
  the target does not swing from one to the other as the face comes round behind the head. The face
  as drawn turns to it no faster than 6 radians a second in every stage (`LOOK_TURN[1]`), so the
  change from raising to lowering is a turn at that pace, never a step: 6, because at 7 the face
  turned 6.685 degrees in a step on the loop, more than its 5.809 on 6fcf9cc. The look turns no
  faster than 7 (`LOOK_TURN[0]`), as it did on f7918d7 through the face it was kept to, and is held
  to the neck: with the look turning as fast as it likes, the head held at the top of the climb was
  up to 2.70 degrees from the viewer from when it stops climbing, at 6 2.63, at 7 2.373, as on
  f7918d7. The face is no longer pulled round by the neck after it turns, which is what turned it
  9.8 degrees in a step coming in on f7918d7. The face now turns 5.730 degrees in a step at most,
  on the loop (in silence, 42.37 s into the plain minute) and in every stage (0.130 held, by a
  probe). Step by step through the place where it snapped (by a probe, the plain loop in silence,
  frames 1320 to 1362): the face rises to 30.4 degrees, dips to 17.7, rises to 25.7 as it swings
  across behind the head, and comes down to 13.4, each step 5.73 at the most; on f7918d7 it rose to
  51.7 and was lowered to 9.2 in one step. Where the face is to turn is raised up to 23.8 degrees
  from the look and lowered up to 21.6 on the loop (both at its right end, in silence), in 0.5% of
  the steps there, and raised up to 26.9 in 0.4% of those coming in; never as far as its 75.
- **What fix round 3 gained, again (ruling 3).** All held, none against another. The solid pearl
  comes 0.000 into the head (the check), on the loop, coming in, climbing, held, uncoiling and after
  the join (a probe per stage). The snout, nose, ridge, mouth, jaw and chin come 0.000 into the neck
  (the check), in each of those stages (the probe). A pole's length changes 0.333 in a step at the
  most (the pearl's, after the join, talking), as on f7918d7; a pole is drawn 0.059 into a ring at
  the deepest and for 3 steps at the longest (the check), 0.121 and 3 steps in 100 of 43200 by the
  probe over 48 thumps under the 150 Hz voice, as on f7918d7. The dragon meets no firecracker: its
  whiskers come within 0.040 of one (the check, as on f7918d7), and the head as drawn within 0.055
  (a probe over a minute of silence, every step; 0.107 on f7918d7, where the raise was kept in the
  look and the face went up to 51.7 degrees; 0.218 on 6fcf9cc): nearer, still clear. Held at the
  top of the climb the head faces within 2.373 degrees of the viewer from when it stops climbing
  (the check; 2.373 on f7918d7) and within 0.0 once the coil is held. Within 60 degrees of the
  viewer over a minute of each sound: silence 95.1%, the voices 89.9%, 90.0%, 89.9% and 91.0%,
  music 90.9% (95.3%, 90.8%, 90.9%, 90.8%, 91.8% and 91.8% on f7918d7); none under 88%.
- **Moved besides.** Coming in to the coil the face, turning no faster than 6 radians a second,
  falls behind the way the head goes as the head turns in fast: up to 99.8 degrees from it (0.25 s
  after thump 5, talking), more than 80.5 in 46 of the 2492 steps coming in, 19 steps (0.32 s)
  running at the longest; on f7918d7 the neck held it to 80.0 there by turning it up to 9.8 degrees
  in a step, over the 7 radians a second; at 7 it would be 92.0. Its snout still comes 0.000 into
  the neck (in the spec's known items). Climbing, uncoiling, after the join and on the loop the face
  is 80.0 from the way it goes at the most, as before. The head's largest step over 48 thumps spread
  over 15 s, each watched 15 s: 0.160 under the 150 Hz voice, 0.151 to music and 0.146 in silence
  (0.167, 0.153 and 0.147 on f7918d7); through the 24 celebrations of the head's check, 0.1417
  (0.1414).
- **Left as they are (ruling 4).** The same figures as on f7918d7, each in the spec's known items:
  the pearl's step, 0.247 under the 150 Hz voice; its lead of 0.5 radians; a dancer's pole 0.121
  into a ring for 3 steps at the most; the pearl behind the head until 2.18 s after the join at the
  latest; the head looking less far toward a lantern straight over it (75.2 degrees from the
  right-hand lantern, 93.9 with none). Breaks 214 (the pearl's pole kept off the head but not the
  jaw) and 235 (the pearl moved before the jaw) slip, and the owner accepts that they do: neither
  changes anything that is seen to go wrong, the pearl and its pole coming 0.000 into the head and
  the jaw with either (by a probe over the guard's runs, on 2a61c8e: with 214 the pearl's pole is
  drawn up to 1.424 longer beside the jaw, in 1261 of the 53280 steps, and with 235 the pearl goes
  up to 0.120 elsewhere, in 9559, and a pole's length with it up to 0.094; the face, the head, the
  jaw and the rings the same).
- **The tally, on 2a61c8e.** Each break on a copy of `lunar.js` against the final section (114
  checks). Our 66: fix round 3's 58 (82 and 223 put on this round's text, breaking the same thing)
  and this round's 8 (243 to 250: the raise kept in the look again, raised or lowered by the way the
  face faces and not the nearer of the two, the face at 7 radians a second, the face pulled round
  by the neck again, raising alone, the look neither paced nor held to the neck, the look as fast
  as it likes, the look no faster than the face): 61 caught. 237 (the face turned to its look as
  fast as it likes), which slipped in fix round 3, is caught by the face's turn in a step; 243, 249
  and 250 by the head held at the top facing the viewer; 245 and 246 by the face's turn. 81 (the
  neck no freer in the coil) is the design and breaks nothing. 214 and 235 slip, as above. 244
  slips and changes nothing: the guard's 53280 steps are the same to the last bit, as is the head's
  nearest approach to a cracker over a minute of silence (0.055); in these runs the nearer of the
  least raise and the least lowering is always the one the way the face faces would pick. 247
  (raising alone, lowering only where no raise clears) slips: the face differs in 88 of the 53280
  steps, at the loop's right end, where it is pitched down to 30 degrees below level facing away
  from the viewer, instead of swinging on round 13 to 26 degrees up; the head keeps further off the
  crackers with it (0.096, by the probe over a minute of silence) and no check holds which of the
  two is taken. The third review's dragon, facing, coil, rear and head breaks (19 to 30) and its
  control: all 12 and the control caught. The fourth review's coil and pole breaks (23 to 36) and
  its control: 13 and the control caught; its 25 slipped as before and changes nothing.
- **The stills, on 2a61c8e.** The whole set again (96 in all, every one written this round), with
  this round's: 12 frames running at the loop's right end in silence through the place where the
  face snapped (the plain loop's frames 1337 to 1348, the head 1.897 to 2.009 round its loop, the
  snap having been at 1343), each a closeup round the head, and the whole picture at the first. The
  page's face is the probe's to the tenth of a degree. Through the 12 the head swings from facing
  the right-hand string to facing away along the way it goes and on round, its face rising from
  18.8 degrees to 25.7 and back to 19.0, turning 5.73 degrees a frame; nothing jumps, and the head
  and its whiskers stay off the string. Looked at: those 13, the head coming in, climbing and held,
  the pearl on the loop, the held coil, the uncoiling, silence, the thump and the head talking.

## The fifth review round, and fix round 5

The fifth review read 15350f6 and confirmed 19 findings, none disputed. The owner ruled on all of
them: the pearl (c2, c3, c9) is the main item, with smoothness, clearance and its pole all to hold,
or the round to stop and say which cannot; the firecrackers' reach takes in the jaw, chin and beards
(c6, c11); the mic's 0.4 s holds with a stall on the frame it comes on (c0); four checks are added
or widened (c1, c10, c12, c13); five behaviours stand, the documents made true (c1, c4, c5, c7, c8);
and six document fixes (c14 to c18). Nothing fix rounds 3 and 4 gained is to be given back. All
three of the pearl's wants hold together, so the round did not stop. The figures below are from the
dragon's guard (16 thumps round the loop silent and 16 talking, each watched every step from 2 s
before to 22 s after, and a minute of the plain loop each way: 53280 steps) unless a probe is
named; the probes run over the same runs unless said otherwise. The code is 6bd1947.

- **The checks first.** The final section (120 checks) run on 15350f6's `lunar.js`: 112 of 120
  pass. It fails: the mic stalled on the frame it comes on (a thump 23 frames after it heard: 1 1 1
  2 2 celebrations); the dragon off the firecrackers every step of five sounds, the jaw, chin and
  beards in it (a beard 0.087 into a cracker, 10 steps met; an antler within 0.037, the whiskers
  0.033); the raise by a string as little as it must (15350f6 has no way to place the head before
  asking, 0 steps measured); the pearl moving smoothly (its velocity changing 0.0787 in a step on the
  loop, 0.0604 after the join and 0.1404 coming in, over 0.015 in 63 steps there; behind the head
  until 2.18 s after the join); the pearl clear of the head as drawn (a beard 0.291 into it on the
  loop, the mane 0.283 coming in, a fang 0.257 after the join); only the antlers and the mane in the
  pearl at the end of the climb, held and as it starts to uncoil, and only then (from 1.37 s before
  the climb ends to 0.98 s into the uncoil, against 1.2 and 0.8); the pearl's pole taken up for
  nothing (26 times in the plain minutes, 100 through the celebrations); and the design's numbers.
  The checks for behaviour that already held pass on 15350f6 as on 6bd1947: the poles let down no
  faster than 4 a second, apart from taken up no faster than 20 (c10); a lantern's size settling
  after Lantern count moves, and a lantern hung again starting at its own size (c13); and the 0.6
  hold under three talker seeds and music (c1). The section had 114 checks; it has 120. After the
  tally two of them gained a condition (the pearl held over the coil, the jaw 0.03 off a cracker:
  below); on 15350f6 the section still passes 112 of 120.
- **The pearl (ruling A).** It is led clear, not pushed. It leads the head along the loop by 2.6 and
  as far again as it lags behind where it would be at the head's speed, so it keeps as far ahead
  round the loop's tight ends as along it (`PEARL`, `sOf` and `phiAt` over the loop's length).
  Coming in, it sets off across to the coil once the coil's pull is 0.35 in (`PEARL_WAY[0]`), so a
  pearl round the loop's end from the head as the thump comes waits for the head to turn in, and
  it is raised over the head as drawn (every part, the fangs, teeth, tongue, beards, brows, eyes,
  antlers, mane and waving whiskers, held in 52 balls: `HEAD_KEEP`) where the head as it will be
  over the next 0.6 s, at its velocity against the pearl's, comes within 1.5 of it across the street,
  by as much as clears its tops by 0.4 where it comes within 0.1, eased in and out at 8 a second
  (`PEARL_LIFT`). Uncoiling, it leaves the coil over 3 s (`PEARL_WAY[1]`) for where it will lead
  the head from the loop's back. The push-out out of the head's solid balls stays, 0.04 clear, as a
  last resort, counted (`pearlPushes`): in the guard's runs it is reached in 0 steps.
  - Smooth: its velocity changes 0.0051 in a step at the most on the loop (46.27 s into the plain
    minute, talking), 0.0052 after the join (16.05 s after thump 12, talking) and 0.0165 coming in
    (0.25 s after thump 10, talking; over 0.015 in 5 steps), against the owner's 0.015 and 0.03
    (6fcf9cc: 0.0106, 0.0106 and 0.0205; 15350f6: 0.0787, 0.0604 and 0.1404).
  - Clear: the solid pearl is clear of every part of the head and the jaw as drawn (measured against
    a model of each drawn part, the fangs, teeth, tongue, beards and whiskers too, not only the solid
    balls) by 0.272 at the least on the loop (the chin, 53.37 s into the plain minute, silent),
    0.055 coming in (a nostril, 0.28 s after thump 3, silent) and 0.270 after the join (the chin,
    21.20 s after thump 14, silent). At the end of the climb, held and as it starts to uncoil, the
    pearl hangs over the head, in front of it from the camera, and only the antlers and the mane
    pass into it, behind: climbing, in 326 steps of the climb's last 1.08 s, 0.258 at the deepest
    (the mane, 2.22 s after thump 14, talking); held, in all 11373 steps, 0.289 (the mane, 8.25 s
    after thump 3); uncoiling, in 1265 steps of its first 0.80 s, 0.342 (the mane, 8.95 s after
    thump 8). The owner accepts these; the documents no longer say 0.000 there. Held, the pearl
    hangs over the coil's middle, 0.047 across the street from it at the most (1.83 s after thump
    16, talking), and over the head, 0.793 above it at the least (2.15 s after thump 3, talking);
    0.024 and 0.746 on 15350f6.
  - The pole: the pearl's looks ahead by the head's velocity against the pearl's (the review's
    variant). Taken up for nothing (its drawn length falling while more than 0.5 below the least it
    may reach over the next 0.4 s, the review's measure): 0 times in a minute of the plain loop each
    way, 2 through the 32 celebrations (26 and 100 on 15350f6). It goes 0.000 into the head.
  - What moved: the pearl leads the head in all 1500 steps of the check by 0.29 at the least (0.79
    on 15350f6), and by a probe, on the loop in every step by 0.115 at the least (20.35 s after thump
    11, talking; 0.216 on 15350f6), and after the join ahead from the join on (0.195 at the least
    in 13829 steps), where on 15350f6 it was behind until 2.18 s after the join (the accepted 2.18 s
    is gone). Its largest step: 0.172 coming in (0.48 s after thump 4, talking), 0.111 on the loop
    and 0.112 after the join; through 30 s of the 150 Hz voice with one thump, 0.166 (0.52 s after
    the thump, crossing to the coil; 0.140 on 15350f6), so the check that nothing jumps allows the
    pearl 0.2, not 0.15; over 48 thumps spread over 15 s, 0.173 under the 150 Hz voice (thump 14,
    0.48 s after), 0.173 to music and 0.170 in silence (the accepted 0.247, 0.248 and 0.171 on
    15350f6). How far the pearl's pole may reach over the head changes 0.826 in a step at the most
    (2.18 to 1.35, thump 13, 0.43 s after; the documents said 1.089). Its halo grows 1.385 times
    coiled. Its pole clears every ring by 0.021 at the least (0.019), and at 0.92 of its length down
    reaches 0.951 of the way down the canvas (0.927), the fading part, short of the band from 0.97.
- **The firecrackers (ruling B).** `headClear`'s reach takes in the lower jaw and the chin
  (`JAW_SOLID`, the jaw turned as it is open) and the beards to their tips (`BEARD_ENDS`), and the
  guard looks at every step of a minute each of silence, silence with two thumps, the 220 Hz voice
  with two thumps, the 150 Hz voice and music (17700 steps) against every cracker as drawn and its
  cord. With that reach alone and the face held to 6 radians a second (round 4's limit, kept), a
  beard still met a cracker at the loop's end in silence: 4 steps with the strings at 8.5, 3
  at 8.6, 0 at 8.7 (a probe over the guard's runs), so the strings hang 8.7 either side
  (`CRACK.X`). The whiskers are kept off by where the strings hang, not by the reach (they wave);
  the guard holds them too (the review measured 0.028 after a silent join on 15350f6). Measured: 0
  steps met; the jaw, chin and beards 0.061 at the nearest (the chin, 22.17 s into the silence with
  two thumps, coming in; the check holds them 0.03 off at the least, since the tally); the rest of
  the head 0.126 (an antler, 47.37 s, silence); the whiskers 0.208 (59.52 s, silence); the body
  1.287 and the poles 1.619 of a cord. By a probe over three minutes each of the five sounds and 16
  silent thumps round the loop, each watched 25 s (14792 steps near a string): 0 met, the jaw, chin
  and beards 0.061, the rest 0.108, the whiskers 0.133 (after a silent thump, on the loop; the
  review's older 0.028). The face still turns 5.730 degrees in a step at the most (round 4's limits
  hold); where the face is to turn is raised up to 22.5 degrees and lowered up to 7.9 on the loop in
  0.2% of its steps, and raised up to 26.9 in 0.3% of the steps coming in (23.8 and 21.6 in 0.5%,
  and 26.9 in 0.4%, on 15350f6). The head as drawn comes within 0.143 of a cracker over a minute of
  silence (0.055 on 15350f6). Across, the crackers now come 0.925 of the way out in the check's
  forty seconds (0.903 at 8.5), and held as far as they swing, 0.969 (0.947), short of the band from
  0.98: the least room any figure here leaves.
- **The mic (ruling C).** The first frame seen with the mic on after one seen with it off counts
  nothing toward the 0.4 s, as when it is opened anew, so a stall on that frame does not shorten
  it. verify's `run()` gives a stalled frame `min(0.1, gap)`, as the core does. The check: with the
  mic turned off and on again, a thump 0, 1, 12 or 23 frames after it comes on is not heard and one
  25 frames after is, with or without a stall on the frame it comes on (1 1 1 1 2; 1 1 1 1 2). By
  the review's own probe through `update()` at 30, 60 and 144 frames a second, every stall from
  0.05 to 600 s: first heard 0.400 to 0.433 s after the frame it comes on (0.300 to 0.333 s on
  15350f6).
- **The checks (ruling D).** c10: the poles' check bounds the let-down at 4 a second apart from
  the take-up at 20 (taken up 0.3333 in a step at the most, the pearl's, coming in, 0.30 s after
  thump 1, silent; let down 0.0667, pole 3, uncoiling, 10.53 s after thump 1, talking). c13: a
  behaviour check that after Lantern count moves every lantern hung is drawn within 1% of the size
  it settles at 129 steps after at the latest (20 to 90, 1.5 times larger), and a lantern hung
  again starts at its own size (1.0000; with break 26 it settles in 311 to 357 steps, and with
  break 25 a lantern hung again starts up to 1.498 times its size). c12: `headClear` is exported
  (placing the head first), and a check holds that what it gives is as little as it must be: in the
  guard's runs it moves where the face is to turn in 30 steps, clear in all 30, 0.1 degree less
  clear in none, and the nearer of the least raise and the least lowering to where the face is drawn
  within 0.008 degrees (22.12 s, silence: 22.96 up for 22.97). It catches the fifth review's break
  23 (the least raise found in 2 halvings) and our 247 (raising alone); the review's 22 (the reach
  measured without the snout's lift) slips, as the check asks `headClear` itself what is clear.
  What a viewer sees with it, by a probe over the guard's five sounds: the face raised by a string in
  28 steps, not 30, and by a little more or less; no cracker met, an antler within 0.094 of one
  (0.126 now) and the jaw, chin and beards 0.097 (0.061). No check holds the reach itself to the
  drawn snout; the firecracker guard holds the drawn head off the crackers. c1: the 0.6 guard runs
  the 150 Hz talker quiet, normal and loud at three seeds and music at two, each a minute, at two to
  five lanterns: 0.62 s at the longest (3 lanterns, normal talk, seed 31), 0.43 s to music (4
  lanterns, seed 123); its bound, 0.75 s.
- **Accepted as they are (ruling E), measured on 6bd1947 and in the spec's known items.** c1: a
  lantern of two to five near 0.6 under a steady sound (above; the review's 1.00 s to music and 1.42
  s to a steady pad); the 0.20 s claim is gone. c4: climbing, the open jaw and the chin go into the
  coil's turn below (rings 26 to 48): 0.364 in silence and 0.369 under the 150 Hz voice over the
  guard's thumps (20 and 89 steps deeper than 0.05), 0.379 and 0.378 over 48 thumps (67 and 252),
  mostly hidden; as deep before these rounds. c5: a dancer's pole passes through the head unseen, up
  to 0.097 into the back of the skull coming in in silence (33 steps running; given as 0.101 until
  fix round 7) and 0.123 into the chin climbing (by the lower-bound measure; fix round 7 gives the
  exact distances beside them); into a ring other than its own and its ten neighbours, in silence
  none (the guard's runs and 48 thumps), under the voice 0.059 and 3 steps (0.121 and 3 over 48):
  the "3 steps at the longest" stands for the voice, and in silence there are none. c7: coming in,
  the face up to 99.8 degrees from the way it goes in the guard's runs (19 steps running), 108.7
  over 96 thumps under the 150 Hz voice (19), 104.2 to music (19), 93.3 in silence (13), 107.3 over
  48 (20); the review's 109.5 and 21. c8: the face (the way the head is turned, before its snout's
  lift) turns 5.730 degrees in a step at the most; the head as a whole, kept level with the world,
  up to 9.668 after the join (talking), 8.128 on the loop talking, 8.574 coming in (silent), 7.523
  climbing, 6.316 uncoiling, the snout's axis 6.174; the documents say which is which.
- **The documents (ruling F).** c14: the spec says the look is held within 80 degrees and the face
  turns to it no faster than 6 radians a second, falling behind coming in, in both places. c15: the
  head reaches 0.907 down (0.898 was 02b61a8's). c16: back on its loop 15.28 to 15.30 s after the
  thump in silence, and the coil's pull under a tenth 17.85 to 17.87 s after (corrected above). c17:
  the no-pops message measures when the voice is answered again (11.20 s after the thump) and gives
  2.13 s to the end of the 13.33 s run, not 4.73. c18: by the builder's probe on 6bd1947 (the head's
  solid balls and its antlers, by the time from the thump, 48 thumps under the 150 Hz voice) the
  head comes 0.315 into the rings 12 or more back in the climb and 0.414 after the join, clear by
  0.568 held and 0.270 uncoiling, unchanged since fbc1167; by the review's way (the antlers' and the
  mane's points against each ring as drawn, by verify's stages) 0.309 in the climb (the mane, ring
  43, 2.50 s after thump 44; 0.302 in silence), 0.248 coming in (0.361 in silence), 0.364 after
  the join, none held or uncoiling. The spec gives both.
- **What fix rounds 3 and 4 gained, again (ruling G).** All held. The snout, nose, ridge, mouth, jaw
  and chin come 0.000 into the neck (the check, every stage). A pole's length changes 0.333 in a
  step at the most (the pearl's, coming in, 0.30 s after thump 1, silent). The face turns 5.730
  degrees in a step at the most in every stage (0.130 held; on the loop 5.730 against 6fcf9cc's
  5.809), and nothing snaps it. Held at the top of its climb the head faces within 2.373 degrees of
  the viewer from when it stops climbing. Within 60 degrees of the viewer over a minute of each
  sound: silence 95.1%, the voices 89.9%, 90.0%, 89.9% and 91.0%, music 90.9%; none under 88%.
  Besides: the dancers' poles 2.400 on the loop and 0.188 at the shortest; the spine's sharpest bend
  1.071; the join 0.789, 0.032 and 0.216; the head's largest step 0.1417 through the 24
  celebrations and 0.160, 0.151 and 0.146 over 48 thumps. Of the section's other figures, two
  moved: coming in, in silence, the head's widest point 0.883 of the half-width out (0.881), and
  the confetti in the air 867 at the most (866).
- **The tally, on 6bd1947.** Each break on a copy of `lunar.js` against the final section (120
  checks). Our 148: those of earlier rounds that still apply (48 to 86, 109 to 119, 143, 146 to
  152, 168, 173, 179 to 204 and 210 to 250; 78, 79, 148, 223, 231, 233, 238 and 240 put on this
  round's text, breaking the same thing) and this round's 21 (251 to 271: the pearl's lead, its way
  across to the coil and back, its lift, what it keeps clear of and its velocity, its pole taken up
  by the head's velocity alone, the crackers' reach without the jaw, the chin or the beards, the
  strings at 8.5 again, the mic's first frame, and the exported `headClear` not placing the head
  first): 130 caught. What each that slipped changes, over the guard's 53280 steps against 6bd1947:
  - 79 (the pearl not over the coil) is a fault a viewer sees: held, the pearl hangs 6.983 across
    the street from the coil's middle, and it goes up to 6.983 elsewhere in 30860 steps (its pole up
    to 1.874). The check of the held coil's contacts now also holds that, held, the pearl hangs over
    the coil's middle, 0.047 across the street from it at the most (1.83 s after thump 16, talking;
    the bound 0.1), and over the head, 0.793 above it at the least (2.15 s after thump 3, talking);
    0.024 and 0.746 on 15350f6, where that check already failed on the antlers' and mane's window.
  - 262 (the reach without the lower jaw and chin) and 264 (the jaw's reach with the jaw shut): the
    face turned up to 12.9 and 10.6 degrees otherwise, in 163 steps each, at the loop's ends, and by
    the firecracker probe over a minute of each of the five sounds, no cracker met, but the chin
    within 0.017 and 0.019 of one (0.061 on 6bd1947). The firecracker check now also holds the jaw,
    chin and beards 0.03 off a cracker at the least.
  - Run again with those two additions, the section fails 79 (6.983 across the street), 262 and
    264 (the chin 0.017 and 0.019 off): 133 of our 148 caught. The section is still 120 checks.
  - 81 (the neck no freer in the coil) is the design and breaks nothing; 55, 193 and 203 slip as
    before (above).
  - The same to the last bit at every step: 231, 232 and 233 (the push-out, which the pearl, led
    clear, never reaches), 244 (raised or lowered by the way the face faces), 263 and 265 (the
    beards' reach left out, or to their roots only: with the strings at 8.7 the beards' reach never
    decides the raise in these runs) and 271 (the exported `headClear` not placing the head first:
    the scene does not call the export, and the check's answers stay within its bounds).
  - 214 (the pearl's pole kept off the head but not the jaw): the pole up to 0.484 longer in 630
    steps, still 0.000 into the head and the jaw as the check measures them. 235 (the pearl moved
    before the jaw): the pearl 0.000002 elsewhere in 108 steps. 259 (the jaw's balls in `HEAD_KEEP`
    not turned as the jaw opens): the pearl 0.002 elsewhere in 240 steps, the poles 0.0004.
  - 241 (the head kept off the crackers by its nose and skull alone, not its antlers): the face
    turned up to 3.2 degrees otherwise in 46 steps; by the firecracker probe no cracker met, an
    antler 0.086 from one (0.126 on 6bd1947) and the jaw, chin and beards 0.061.
- **The other reviews' breaks, on 6bd1947.** The third review's 21 that apply and its control (12,
  13, 19 to 33, 41, 42, 47 and 48; 20 and 41 put on this round's text): all 22 caught. The fourth
  review's 42 and its control (36 put on this round's text): 41 caught; its 19 and 25 slip as before
  and change nothing. The fifth review's 33 and its control (in its `checks`; 2, 5, 7, 8 and 29 put
  on this round's text): 21 caught. In the review's own run on 15350f6, 0, 3, 5, 18, 19, 22, 23,
  25, 26, 27, 29 and 31 slipped; this round's checks catch 0 (the let-down bounded apart from the
  take-up), 23 (the raise as little as it must), 25 and 26 (a lantern's size settling and the
  re-hang) and 29 (the mic's first frame). Those that slip:
  - The same to the last bit at every step: 5 (the poles eased from whole as the scene starts: the
    same from the scene's first frame too), 9 to 12 (`clearOfHead`, the push-out, caught on 15350f6,
    where it was how the pearl kept clear; now never reached), 18 and 19 (raised or lowered by the
    nearer to the look, or the further of the two: as our 244) and 31 (the back's floor placed by
    phi: under 3e-14).
  - 1 (the pearl's pole taken up for the head 4 steps ahead, not 16): the pole up to 1.530 otherwise
    in 7491 steps, still 0.000 into the head (1 and 8 were caught on 15350f6). 3 (the poles stepped
    before the pearl moves): up to 0.690 in 20441 steps; within every pole check's bounds. 8 (the
    pearl raised over the head as it was a step before): the pearl 0.035 elsewhere in 10233 steps,
    the poles 0.030; still clear by the check's measure, and held 0.047 from the coil's middle.
  - 22 (the reach measured without the snout's lift): the face up to 5.1 degrees otherwise in 170
    steps; by the probe no cracker met, an antler 0.094 and the jaw, chin and beards 0.097 from one
    (above, ruling D).
  - 27 (below the dimmest, the mark goes on by `SCORE[4]`'s edges, not this one's): of the lantern
    probe's figures (one to five lanterns, quiet, normal and loud talk, and a steady level from
    0.15 to 0.85) one moves: two lanterns under a steady 0.85, the second's mean glow 0.63 against
    0.66.
- **The stills, on 6bd1947.** The whole set again into `lunar-final-stills` (148 in all, every one
  written this round), with this round's four runs of 12 frames running, each with the whole
  picture at the first: (u) the pearl on its loop at the right end, talking, close on the pearl,
  which moves 0.0889 to 0.0778 a frame, steadily: already round the end, it comes back along the far
  side and, as the head reaches the end, is drawn over the dragon's back about 300 px behind the
  head (u00 and u06; the sixth review's c0, left open in fix round 6: below); (v) the pearl coming
  in after a thump, from 0.15 s after it, 0.0517 to 0.0883 a frame as it crosses to the coil,
  smoothly; (j) the pearl just after the join, leading the head from the loop's back, 0.0278 to
  0.0476 a frame; (k) the plain silent loop's right end as the chin passes the string of
  firecrackers, close on the head, the pearl 0.0333 to 0.0305 a frame. Looked at: those 52, the head
  talking, the held coil (the pearl in front of the antlers and the mane) and the closeups of
  earlier rounds. Nothing jumps; the pearl leads the head along the loop in the street, but on the
  page it is behind the head at the loop's right end (u00 and u06, and t00, fix round 4's run as
  shot again); the chin and the beards pass the string clear of it.

## The sixth review round, and fix round 6

The sixth review read 3037467 and confirmed 10 findings, none refuted. The owner ruled on all of
them: the pearl drawn behind the head on the page at the loop's ends (c0) is to be no worse than on
15350f6, with fix round 5's clearance, smoothness and push-outs held, or the round to stop on it and
give the trade-offs; the pearl's clearance check (c4), the mic check (c5), the head's reach by a
string (c6) and the held-contact check's uncoil bound (c8) are tightened, and the held crackers'
check widened, its words made true (c3); two behaviours stand, the documents made true (c1, c2); and
the documents give the guard's figures with wider sweeps beside them (c7, c9). The round stopped on
c0 and did the rest. The figures below are from the dragon's guard (16 thumps round the loop silent
and 16 talking, each watched every step from 2 s before to 22 s after, and a minute of the plain
loop each way: 53280 steps) unless a probe is named. The code is ee6a273.

- **The pearl on the page (ruling A): stopped, for the owner, who has since accepted it as it is for
  now (fix round 7, below).** Measured as the review measures it (its pearl-verify-0: the 1920
  page's 1728 by 624 drawing area, the pearl less the head dotted with
  the head's motion on the page, counted while the head moves over 2 px a frame, 0.5 in silence),
  over 180 s of the plain loop and 600 s after a join (a thump every 26 s), under the 150 Hz voice,
  to music, to phrases and in silence, as the share of frames with the pearl behind and the deepest,
  in that order:
  - 15350f6: on the loop 3.0% and 116 px, 2.6% and 100, 2.6% and 109, 3.4% and 64; after the join
    13.9% and 125, 10.2% and 109, 10.3% and 109, 9.2% and 67.
  - 3037467, and ee6a273: on the loop 9.8% and 271 px, 9.4% and 247, 9.6% and 264, 8.0% and 210;
    after the join 9.7% and 277, 10.3% and 264, 9.0% and 267, 10.6% and 113. In the guard: pushed
    out in 0 steps, its velocity changing 0.0051, 0.0052 and 0.0165 in a step at the most (on the
    loop, after the join, coming in), clear of the head as drawn by 0.272 at the least on the loop.
  - The lead shortened near each end of the loop (eased in and out by how far along the loop the
    head is from the end, the speed term dropped there), each on a copy of `lunar.js`, measured the
    same ways and over the guard's runs. To 1 at both ends: on the loop 2.9% and 97 px, 3.3% and 84,
    3.2% and 89, 3.6% and 69, after the join 3.4% and 98, 3.3% and 85, 3.6% and 86, 6.7% and 69; but
    pushed out of the head in 4101 steps, its velocity changing 0.054, 0.046 and 0.059 in a step,
    and a beard 0.228 into it.
  - To 1 at the right end and 1.8 at the left: on the loop 3.3% and 91, 2.9% and 79, 2.6% and 89,
    3.3% and 52, after the join 3.1% and 98, 2.9% and 85, 2.5% and 75, 6.3% and 57; pushed out in
    2282 steps, 0.064, 0.057 and 0.113, the upper teeth 0.162 into it. To 1.4 at both ends and 0.8
    further out from the loop: 2.9% and 97, 2.9% and 85, 3.1% and 94, 3.6% and 64, after the join
    3.4% and 104, 3.1% and 90, 3.5% and 84, 6.3% and 59; pushed out in 1274 steps, 0.036, 0.018 and
    0.016. To 1 at the right end alone: on the loop 6.2% and 165, 5.8% and 154, 5.8% and 161, 5.1%
    and 108; pushed out in 35 steps, 0.048 on the loop, 0.089 into the head.
  - To 1 at both ends with the pearl raised over the head there as it is coming in: clear by 0.088,
    pushed out in 0 steps, 0.0056, 0.0060 and 0.0150; but on the loop 7.4% and 237 px, 7.2% and 237,
    7.8% and 232, 7.8% and 209, and after the join 8.1% and 238, 8.0% and 238, 9.0% and 233, 17.3%
    and 211.
  - Why: at the loop's ends the head's motion on the page is mostly up (the right end) or down (the
    left). A short lead there puts the pearl in the antlers and the brow tufts (the right end) or
    the snout, the jaw and the beards (the left); raising it clear of them puts it behind the head
    on the page again at the left end. No variant met both, so the code is as it was there, no check
    on the page's measure is added, and the t and u stills are not shot again; the u set's caption
    (fix round 5, above) is made true, and EFFECTS and the spec say what the page shows.
- **The pearl's clearance check (ruling B).** The head is measured as tight as it is drawn where
  that decides the result (`HEADT`): each ring (the nostrils', the eyes') as the torus it is, each
  cone as the cone it is, and each tube (the lip lines, the antlers and their tines) along the curve
  three.js draws through its points (centripetal Catmull-Rom, at the points `headParts` takes on
  it), as rods between them as thick as the thicker; the old measure (`HEADX`, the tubes 0.03
  thicker and the rings as balls) stays for the held contacts and the firecrackers. And the
  coming-in stretch is run after a thump at every step of a silent lap (1488 thumps, 124764 steps
  coming in), each from the plain run's state at that step, cloned and celebrated as `heedMachine`
  does at a shatter. Failing first: the review's break ahead02 (the lift looking 0.2 s ahead, not
  0.6) passed the old check and fails the new one, -0.0172 into an antler's tine 0.63 s after a
  thump at the run's step 1162 (the lap's step 862). On ee6a273: 0.272 on the loop (the chin), 0.105
  coming in in the guard's runs (a nostril, 0.28 s after thump 3, silent; 0.055 by the old measure),
  0.0535 over the silent lap (the antler's tine, 0.63 s after a thump at the run's step 1162) and
  0.270 after the join; pushed out in 0 steps. By a probe of the same sweep under the 150 Hz voice
  (535 thumps, a lap) and to music (600): 0.186 and 0.173 (a nostril), pushed out in no step. The
  review's near spots (thumps at frames 497 and 498, a nostril, 0.0003 by the old measure; 1150 to
  1175, the tine) are among the sweep's thumps. With this round's other checks, the lanterns'
  section takes 522 s on ee6a273 against 455 s on 3037467, run alone one after the other (67 s, 15%
  more).
- **The mic (ruling C).** The check adds a thump 24 frames after the mic comes on: 24 steps of 1/60
  come to just short of 0.4 s, so a first frame that counts nothing is told from one that counts a
  step (1 1 1 1 1 2; 1 1 1 1 1 2, and 0 0 0 0 0 1 opened anew). Failing first: the review's micCap
  (the first frame counting its step) passed the old check and fails the new one (1 1 1 1 2 2). That
  row held only by how 24 sums of 1/60 round; fix round 7 runs these rows at 48 frames a second
  instead (below).
- **The head's reach by a string (ruling D).** `BEARD_ENDS` held only the beards on the near side
  and down the middle, turned toward the string as the head's own parts are; the three under the
  chin are not alike either side, and the longest (0.70, hanging to one side) was left out. It now
  holds every beard at its own side, and its comment says so. A new check, "the head's reach by a
  string", sweeps 120960 ways the face, the jaw and the string may be (reared and not; the jaw shut,
  half and wholly open; the face from 85 degrees down to 85 up every 5 and round every 15; the
  string round it every 15) and holds `reachTo` as far as the jaw as drawn reaches toward the string
  (`HEADT`'s reach). Failing first: on 3037467's `lunar.js` the drawn jaw reaches 0.0891 beyond it
  (the face 75 degrees down, the string 30 degrees round from it, the jaw wholly open, reared); on
  ee6a273, 0.0000. Breaks: the 13th beard left out (0.1171) and the beards turned toward the string
  as before (0.0891), both caught. The guard's figures do not move: the section's other 120 checks
  give the same messages, to the digit, on 3037467's code and ee6a273's. What the page draws does
  move, as the fix means it to: in the silent plain loop the face as drawn differs from 3037467's in
  four spells of about 0.58 s by the right-hand string (from 121.30, 146.08, 195.67 and 220.47 s),
  up to 5.67 degrees, the longest chin beard there kept about 0.017 further from a cracker (0.097
  against 0.080 at the first; the seventh review's measure).
- **The uncoil bound (ruling E).** The held-contact check bounds the uncoil's contacts by
  `K.COIL.GO` and 3 steps (0.85 s), not a bare 0.8 on the measured 0.80, and its comment says the
  climb's last 1.2 s and that window hold in this guard's two sounds (silence and the 150 Hz voice;
  to music the review measured the climb's contacts from 1.28 s before its end). Failing first:
  `COIL.GO` 0.85, a change too small to see, failed the old check (the contacts to 0.83 s) and
  passes the new one (the design's numbers still pin `COIL.GO`); the pearl kept over the coil as it
  uncoils (`st.pw` held at 1) fails it (0.98 s), as well as the pearl's smoothness and clearance.
- **The held crackers (ruling F).** The check holds the figure at the clock 0 with no gust as before
  (0.969, 60 hung, swung right and forward), and sweeps the strings' own sway and the gust too: all
  60 hung, held as far as they swing each way, every 0.2 s of 160 s of sway, the gust none, half and
  at its peak (0.740, 0.60 s after a thump, found by a celebration): a tip reaches 0.9858 (swung
  left and forward, 39.6 s into the sway, the gust at its peak, drawn as on the small page), past
  0.98, where the canvas's fade has it wholly gone; the check pins that (past 0.98 and no further
  than 0.9858; fix round 7 moves the upper bound to 0.9865, from the longer sweep, below). Failing
  first: the strings' sway 0.2 deep, not 0.16, and their sway 2 times more in the gust, not 1.5,
  reach 0.9890 and 0.9889 and fail it; the old check passed both (0.969 for both,
  at the clock 0 with no gust), though the design's numbers caught them. Through real celebrations,
  by a probe over 40 street seeds of three celebrations each under the 150 Hz voice, looked at every
  second step, drawn as on the 1920 page: 0.952 at the most with the camera held as far as it drifts
  either way, and 0.940 at its real drift (the review: 0.958 and 0.950 over 200 seeds). `CRACK.X`
  stays 8.7.
- **The pearl's pole uncoiling (ruling G), accepted.** As the pearl leaves the coil's middle, the
  coil's turns pass under its pole and it is taken up at the full 20 a second about 0.5 s into the
  uncoil, in every celebration: by the review's probe (pearl-verify-1, 64 thumps spread over a lap,
  each of silence, the 150 Hz voice and music) shortened by up to 85 px in three steps on the 1920
  page, the same to the digit on ee6a273; as fix round 7 measured it again (the seventh review's
  c4), 2.40 to 1.40 by 0.58 s (201 to 116 px) and 1.25 at 0.60 s (103 px) after a thump 20 s into
  the 150 Hz voice, resting at about 1 (0.83 at the least, 0.87 in silence; under 1 for 32 steps at
  the longest, 30 in silence) and whole again by 1.80 to 1.87 s talking and to music and by 1.92 to
  1.98 s in silence; on 15350f6 never taken up uncoiling. EFFECTS and the spec say so.
- **The pearl uncoiling in silence (ruling H), accepted.** By the review's probe (pearl-verify-2, 64
  thumps spread over a lap, on 3037467; round 6 does not change the uncoil): in silence the uncoil
  takes 6.68 s, and the pearl is at its spot by about 3.3 s, still from 3.55 s, and waits there 3.13
  s until the head comes round to it, up to 5.80 from the head (5.74 while it waits; 417 px on the
  1920 page), moving against the head's way for up to 108 steps; under the 150 Hz voice the uncoil
  takes 2.23 to 2.33 s and it does not wait (3.87 from the head at the most). On 15350f6 it stayed
  over the coil, 2.66 from the head at the most. In EFFECTS and the spec.
- **The documents' wider figures (ruling I).** c7: the dancers' poles through the head are given as
  the guard's figures (0.101, corrected in fix round 7 to 0.097, into the skull coming in, 33 steps
  running, and 0.123 into the chin climbing, in silence; 0.100 talking) with the wider sweep beside
  them: over 96 thumps spread over a lap, each sound, up to 0.138 into the chin climbing in silence
  (2.47 s after the 96th thump; the skull 0.108 coming in, 34 steps running), 0.133 into the chin
  under the 150 Hz voice (6 steps running at the longest), and to music 0.124 with the thumps spread
  over its own lap and 0.140 spread over 1488 frames (the chin; by the sixth review's probe, run on
  ee6a273), all by the lower-bound measure (fix round 7 gives the exact distances beside them). c9:
  the pearl's clearance coming in is given as the guard's figure with the swept ones beside it
  (ruling B).
- **Left open.** c0 (ruling A), for the owner, with the trade-offs above; the owner has since looked
  at the scene running in OBS (2026-12-05) and accepted it as it is for now (fix round 7). The tally
  of breaks was not run again against the whole section; the breaks above are the ones this round's
  checks were tried on.

## The seventh review round, and fix round 7

The seventh review read b8980f3 and confirmed 8 minor findings, none disputed. The owner ruled on
all of them: the pearl drawn behind the head on the page at the loop's ends (c3) is accepted as it
is for now, the owner having looked at the scene running in OBS on 2026-12-05 ("looks right for
now"); the uncoil pole's figures (c4), the fat model's nearest coming in (c5), the dancers' poles'
depths (c6) and the run's step against the lap's (c7) are measured again and made true in the
documents; the mic check (c0) and the held crackers' check (c1) no longer hang on a sampled or
rounded figure; and what the reach fix changes in the drawn face is written down (c2, not a defect).
`overlay/lunar.js` does not change: the checks are aba6747, the code ee6a273's.

- **The pearl on the page (ruling 1): accepted for now.** The owner looked at the scene running in
  OBS on 2026-12-05 and said the pearl at the loop's ends "looks right for now". EFFECTS, the spec
  and the plan say the behaviour is accepted as it is for now where they said it was left for the
  owner; fix round 6's record of what it tried, and the measured figures, stand.
- **The uncoil pole (ruling 2).** Measured again on ee6a273's code by the seventh review's probe (64
  thumps spread over a lap: 1488 frames in silence, 535 under the 150 Hz voice and to music; the
  real `heedMachine` and shatter machine, a step a frame, the 1920 page). After a thump 20 s into
  the 150 Hz voice the pole is 2.400 long 0.533 s into the uncoil (201.2 px), then 2.067 (172.7),
  1.733 (144.4), 1.400 at 0.583 s (116.2 px) and 1.248 at 0.600 s (103.4 px): 2.40 to 1.40 by 0.58 s
  is 201 to 116 px, and 1.25 comes a step later, at 103 px (the documents had paired 1.25 with 116
  px). Whole again by 1.800 to 1.867 s into the uncoil under the voice and to music, and by 1.917 to
  1.983 s in silence (the documents had 1.8 s for all three); under 1 for 32 steps at the longest
  under the voice and to music (31 with music's thumps spread over its own 600 frames) and 30 in
  silence; 0.831, 0.826 and 0.873 at the least; taken up first 0.533 to 0.550 s into the uncoil
  under the voice and to music and 0.433 to 0.533 s in silence; up to 85.1, 85.1 and 85.0 px in
  three steps; taken up in 64 of 64 celebrations each.
- **The fat model coming in (ruling 3).** The seventh review's sweep (verify's own coming-in sweep,
  measured with `HEADX` and `HEADT` both), run on ee6a273: 1488 thumps, 124764 steps coming in,
  pushed out in none. `HEADT` is 0.0535 clear at the least (the antler's tine, 0.63 s after a thump
  at the run's step 1162); `HEADX`, the tines and the rings taken fatter, goes 0.0008 into the tine
  there, the only one of the 1488 thumps to go in, then a nostril 0.0003 clear (the run's steps 498
  and 497, 0.27 s after the thump) and the tine 0.0011 at 1160. EFFECTS had given the 0.0003 as the
  fat model's nearest and the review's 0.060 (the tine by the drawn triangles) as "the tine as
  drawn"; it now gives the 0.0008 into the tine and says which figure is the check's (0.0535, by
  `HEADT`) and which the review's (0.060, by the triangles).
- **The dancers' poles (ruling 4).** The documents' depths are by the lower-bound measure
  (`HEADM`'s: (1 - rho) times a ball's least half-size, never deeper than the point is); they now
  give the exact distance to each ball's surface beside them. Measured again by the seventh review's
  probe with one change: it skipped a point past 1.2 of a ball's size, which can drop a touch on the
  thin balls (the lower jaw, the chin, the ridge), so the cut is now where a pole of radius 0.035
  cannot touch (past 1 + 0.035 over the ball's least half-size as drawn, as a share of its size).
  Run on ee6a273, each pole looked at every 0.004 of its length, by the lower bound and the exact
  distance: in the guard's runs in silence the skull 0.0967 and 0.1041 (thump 2, 0.92 s after it,
  coming in, pole 0; 33 and 32 steps running) and the chin 0.1230 and 0.1455 (thump 15, 2.32 s,
  climbing, pole 5); talking, the chin 0.1001 and 0.1294 (6 and 4 steps running, at the lower jaw);
  over 96 thumps the chin 0.1388 and 0.1489 in silence (the skull 0.1077 and 0.1173, 34 and 34 steps
  running), 0.1328 and 0.1479 under the voice (6 and 5), 0.1241 and 0.1458 to music over its own lap
  (6 and 4) and 0.1399 and 0.1500 over 1488 frames (6 and 4). The skull's 0.101, given since fix
  round 5, did not come again: 0.097 (the seventh review had the same on 3037467, 15350f6, 2a61c8e
  and fbc1167). The chin over 96 silent thumps is 0.139 looked at every 0.004 (0.138 at every 0.008,
  the sixth review's probe). Talking, 6 steps running is the lower-bound measure's figure and 4 the
  exact distance's (the seventh review's 4 by the lower bound came from its cut): outside a
  ball the lower-bound measure puts the pole nearer it than it is, so its runs are the longer. The
  documents give both.
- **The run's step (ruling 5).** The coming-in sweep's thumps start after 300 steps to settle, so
  its step 1162 is the run's step 1162 and the lap's step 862. EFFECTS and the plan say so, and the
  check's own message now reads "at the run's step 1162, the lap's step 862".
- **The mic (ruling 6).** The stall check's rows for the mic turned off and on again, and opened
  anew in a stall, are run at 48 frames a second: 0.4 s is not a whole number of frames of 1/48 s
  (19.2), so 19 frames come to 0.396 s and 20 to 0.417 s, and no row is within 0.004 s of 0.4 s. A
  first frame back that counts nothing is heard first at the 20th frame; one that counts a step
  (1/60 s), at the 19th (0.413 s). The rows: a thump 0, 1, 10, 18 or 19 frames after not heard and
  one 20 after heard (1 1 1 1 1 2, with and without a stall; 0 0 0 0 0 1 four times, opened anew).
  `run()` takes the frame rate (`fps`, 60 unless said); the rows after a stall with the mic on
  throughout stay at 60. And through the scene's own `build()` and `update()` at 30 frames a second,
  the mic turned off for 1 s and on again: the pop as it comes back is not shown and a thump 0.5 s
  after it is, the one celebration (a fourth run beside the three; the check's message now gives
  each run's thumps shown, peaks shown too soon and celebrations). Breaks, the section's checks
  against each: micCap (the first frame back counting its step) fails (1 1 1 1 2 2, and with the
  nanosecond to spare the same); micDtCap (each live frame counting at most a step), which passed
  every check on b8980f3, fails both the rows (1 1 1 1 1 1 and 0 0 0 0 0 0: at 48 frames a second it
  hears nothing by the 20th) and the 30-frame drive (thumps shown 1/1/1/0 and celebrations 1/1/1/0:
  the thump 0.5 s after the mic comes back not shown). Harmless: the 0.4 s compared with a
  nanosecond to spare (`on < MIC_REARM - 1e-9`), compared as `on + 1e-12 < MIC_REARM`, the time kept
  rounded to 1e-6 s and the test written `!(on >= MIC_REARM)` all pass, where the old rows failed
  the first three (1 1 1 1 2 2, and 0 0 0 0 1 1 opened anew).
- **The held crackers (ruling 7).** 0.9858 is the most in the 160 s the check sweeps; the same held
  case reaches 0.98607 over longer (171.0 s into the sway: the most over 2000 s every 0.2 s and over
  200 s every 0.05 s, and over 20000 s every 0.2 s the same to five figures, at 3312.6 s, and no
  more; the seventh review's `held.mjs`, run on ee6a273). The upper bound is now 0.9865, that with
  0.0004 to spare, and the lower stays past 0.98; the comment and the message say what each catches
  (short of 0.98, the sway or the gust no longer takes the strings as far; past 0.9865, further than
  the design has them) and give the window and the longer figure. Breaks: the strings' sway 0.2 deep
  and 2 times more in the gust (0.9890 and 0.9889) fail, as before; the gust not swinging the cords
  at all fails the lower bound (0.9765); the crackers hung 0.15 further out than their cord's top
  fail (1.0023). Harmless: the slow sway's phase moved 0.10 radians earlier or 0.5 later and the
  quick sway's 0.25 later pass (0.98581, 0.98578 and 0.98585), where the old bound failed the first
  and the third; over -0.3 to 0.3 radians every 0.05, either sway's phase moved reaches 0.98599 (the
  slow sway 0.30 radians earlier) at the most in the window, all within the bound; the gust swinging
  only the slow sway reaches 0.9832 and passes, as before.
- **The drawn face (ruling 8).** Fix round 6's record (ruling D, above) now says what the reach fix
  changes on the page: in the silent plain loop, four spells of about 0.58 s by the right-hand
  string, the face up to 5.67 degrees from 3037467's, and the longest chin beard there about 0.017
  further from a cracker.
- **Left open.** Nothing of the eight. The section's time alone was not measured again (the mic's
  rows run as many frames as before, at 48 a second, and the fourth drive through `update()` adds
  270 frames).

## Final figures

- On aba6747, the checks after fix round 7 (the code still ee6a273's): `npm run verify` 1914/1914
  passed, then `npm run verify:render` 1324/1324 passed. The lanterns' section of `verify.mjs`:
  121/121 passed in that run. The pearl drawn behind the head on the page at the loop's ends (c0 of
  the sixth review) is accepted by the owner as it is for now (in OBS, 2026-12-05). The cost, from
  that render run, measured as on ee6a273 (below): the lanterns 1.03/2.35, then 1.26/2.00/2.59;
  beside them the fireworks 1.12/2.43, then 0.81/1.60/1.12 (both above round 6's figures on the same
  code, the fireworks' as much as the lanterns').
- On ee6a273, the code and the checks after fix round 6: `npm run verify` 1914/1914 passed, then
  `npm run verify:render` 1323/1324 (the autumn scene's check that nothing moves with the mic and
  Idle animation off failing on 831 stray pixels, at most 6 off, in a scene this round does not
  touch) and, run again, 1324/1324. The lanterns' section of `verify.mjs` alone: 121/121 passed
  (120/121 on 3037467's `lunar.js` given the two names the new check asks of it, the head's reach by
  a string failing). Fix round 6 stopped on the pearl drawn behind the head on the page at the
  loop's ends (c0); the owner has since accepted it as it is for now (fix round 7).
- The cost, from the render run on ee6a273 that passed, with every setting at its heaviest (100
  lanterns), the better of two passes (script and whole frame talking, then script mean, 99th
  percentile and whole frame through the celebration, in ms): the lanterns 0.92/2.05, then
  1.06/1.50/2.25; beside them the fireworks 0.96/2.21, then 0.69/1.30/0.93 (in the first run, the
  lanterns 0.90/2.04, then 1.07/1.60/2.27).
- On b39ca59, the code and the checks as they stand after fix round 5 (the code 6bd1947's, two
  checks given a condition more after the tally): `npm run verify` 1913/1913 passed. On 6bd1947:
  `npm run verify` 1913/1913 and `npm run verify:render` 1324/1324 passed. The lanterns' section of
  `verify.mjs` alone: 120/120 passed (112/120 on 15350f6's `lunar.js`, the mic after a stall, the
  dragon off the firecrackers, the raise as little as it must, the pearl's smoothness, its
  clearance, the antlers and mane only behind it held, its pole taken up for nothing and the
  design's numbers failing).
- The cost, from that full render run on 6bd1947, with every setting at its heaviest (100
  lanterns), the better of two passes (script and whole frame talking, then script mean, 99th
  percentile and whole frame through the celebration, in ms): the lanterns 0.90/2.02, then
  1.07/1.50/2.24; beside them the fireworks 0.95/2.16, then 0.68/1.20/0.91 (on 2a61c8e the lanterns
  0.87/1.97, then 1.05/1.50/2.23, and the fireworks 0.93/2.14, then 0.69/1.30/0.94).
- Breaking it on purpose, on 6bd1947: our 148, 130 caught, and 133 with the two conditions
  added after the tally (79, the pearl held off the coil; 262 and 264, the chin 0.017 and 0.019 off
  a cracker), 81 breaking nothing, and 55, 193, 203, 214, 231 to 233, 235, 241, 244, 259, 263, 265
  and 271 slipped (above); the third review's 21 and its control, all caught; the fourth review's
  42 and its control, 41 caught, its 19 and 25 slipped (they change nothing); the fifth review's 33
  and its control, 21 caught, its 1, 3, 5, 8 to 12, 18, 19, 22, 27 and 31 slipped (above).
- On 2a61c8e, the code and the checks as they stand after fix round 4: `npm run verify` 1907/1907
  passed, and `npm run verify:render` 1324/1324 passed. The lanterns' section of `verify.mjs` alone:
  114/114 passed (112/114 on f7918d7's `lunar.js`, the face's turn in a step and the design's
  numbers failing). On fbc1167, after fix round 3: `npm run verify` 1905/1905 and `npm run
  verify:render` 1324/1324, the section 112/112 (107/112 on 6fcf9cc; 111 on 2af6907, 101 before the
  fourth review, 75 before the third). On 2af6907, after the fourth review's fix round: `npm run
  verify` 1904/1904 and `npm run verify:render` 1324/1324.
- The cost, from the full render run on 2a61c8e, with every setting at its heaviest (100
  lanterns), the better of two passes (script and whole frame talking, then script mean, 99th
  percentile and whole frame through the celebration, in ms): the lanterns 0.87/1.97, then
  1.05/1.50/2.23; beside them the fireworks 0.93/2.14, then 0.69/1.30/0.94 (on fbc1167 the
  lanterns 0.88/2.02, then 1.05/1.50/2.20, and the fireworks 0.95/2.12, then 0.67/1.20/0.92; on
  2af6907 the lanterns 0.88/2.03, then 1.01/1.50/2.22, and the fireworks 0.91/2.17, then
  0.66/1.10/0.89).
- Breaking it on purpose, on 2a61c8e, the breaks that touch the dragon, the poles and the pearl:
  our 66, 61 caught (237 among them, by the face's turn in a step), 81 now breaking nothing, and
  214 and 235 (the owner accepts them), 244 (it changes nothing in these runs) and 247 (raising
  alone: the face pitched down at the loop's right end; no check holds which is taken) slipped; the
  third review's 12 and its control, all caught; the fourth review's 14 and its control, 13 and the
  control caught, its 25 slipped (it changes nothing) (above).
- Breaking it on purpose, on fbc1167, the breaks that touch the dragon, the poles and the pearl:
  our 58, 54 caught, 81 now breaking nothing, and 214, 235 (with either the pearl and its pole come
  0.000 into the head) and 237 (no check holds the face's turn in a step) slipped; the third
  review's 12 and its control, all caught; the fourth review's 14 and its control, 13 and the
  control caught, its 25 slipped (it changes nothing) (above).
- Breaking it on purpose, on 2af6907: the fourth review's 42 breaks and its control, 40 and
  the control caught, its 19 and 25 slipped (they change nothing); the third review's 48 and its
  control, 47 and the control caught, its 45 slipped (not visible); our 227, 222 caught, and 55 and
  203 (they change nothing), 193 (a string's room closing 0.0147 radians a step at the most against
  0.0136) and 206 and 209 (0.02 at the most in the lanterns' mean glows) slipped (above).
