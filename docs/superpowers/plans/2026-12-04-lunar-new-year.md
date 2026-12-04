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
- **The first review round's**, ten more (below): eight caught; two slipped, and neither changes
  anything a check could see: testing the coil's miss against 0 rather than half a turn before it is
  wrapped changes nothing at all (the miss is never positive there), and never wrapping a miss below
  half a turn back only turns the long way round into the short one, the head going round 1.18 times
  either way (the spec's "Left alone").
- **The second review round's**, four more (below): all four caught, the chin's beard hung straight
  down and the jaw hung lower by the edge check, the coil turned the wrong way and the head pulled
  to it half as hard by the check that holds the head to the coil.
- **Final**, all 190 again against the 75 checks of the final section: 188 caught, two slipped (the
  two above).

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

## Final figures

- `npm run verify`: 1868/1868 passed. `npm run verify:render`: 1324/1324 passed. The lanterns'
  section of `verify.mjs` alone: 75/75 passed.
- The cost, with every setting at its heaviest (100 lanterns), the better of two passes (script and
  whole frame talking, then script mean, 99th percentile and whole frame through the celebration, in
  ms): the lanterns 0.82/1.91, then 0.98/1.40/2.08; beside them the fireworks 0.92/2.12, then
  0.67/1.10/0.92.
- Breaking it on purpose: 190 one-line breaks, 188 caught, 2 slipped (above).
