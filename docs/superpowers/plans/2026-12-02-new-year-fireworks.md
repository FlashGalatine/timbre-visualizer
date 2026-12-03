# New Year fireworks scene: implementation plan

**Goal:** rebuild `new-year-fireworks` as a kit scene from the approved spike: fireworks over still
water seen low from the near shore at night, whose eight launch sites each hear a run of log bands
through Summer's ear, and which a thump turns into a finale (a barrage with mines, then one huge
gold willow raining onto the water, the smoke hanging and drifting off); with the three things the
owner named worked on: stars that read on a dark and a light backdrop, finer smoke, and the whole
shore used in ordinary speech.

**Architecture:** `overlay/fireworks.js` assigns `globalThis.TimbreFireworks` (valid as a classic
script and as a module): arithmetic first, `definition()` last, as `autumn.js`. The factory file
becomes the kit's one line. The night is stepped at 1/60 s from its own seeded generator, in fixed
typed-array pools; `dress()` only reads it. Every spark is one instanced quad drawn three ways.

**Spec:** `docs/superpowers/specs/2026-12-02-new-year-fireworks-design.md`.

## Global constraints

- Effect id `new-year-fireworks` and its name stay; a saved `burstChance`, `particleCount`,
  `gravity` and `trailFade` are kept with their defaults (60, 50, 40, 30), each visibly doing what
  it says; new `finaleSensitivity` 50, `relaunchSeconds` 0 (max 10; 3 as first planned, made 0 in
  the first review round when it came to count from the great willow's end), `cameraDrift` 50.
- No `Math.random`, clock, `slices` or `frequencies[` in the module; the log bands only through
  `loudness()`. No renderer or texture file of its own. No object or array made in a step or a
  frame; no number that is not a number.
- Nothing drawn at the canvas's edge, in any frame, at any setting, drift or Scene placement.
- With the mic and Idle animation off no step is taken; with the mic off nothing starts a finale.
- Nothing snaps: at a thump, a second thump at any moment, a peak while the pieces come back, a
  setting moved in one go, the mic going off and on, a long frame, a tab hidden for thirty seconds.
- Script time under 2 ms a frame on the mean talking and through a finale, its 99th percentile
  under 3 ms, a whole frame under 7 ms; no program made at the first thump.
- Tests never touch ports 7474 or 8080.

## Files

- Create `overlay/fireworks.js`; rewrite `overlay/factories/new-year-fireworks.js` (one line); the
  2D effect and everything that served only it go.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; new defaults; the
  `relaunchSeconds` maximum.
- The three overlay pages: load `fireworks.js` after `autumn.js` (patched by script).
- `verify.mjs`: section `[26f] new year fireworks`; the checks that list the scenes and the readers
  of `slices`.
- `verify-render.mjs`: block "The New Year fireworks"; the textures table; the 2D fireworks' checks
  removed.
- `tools/input-readers.mjs`: the fireworks out of the seasonal effects that read the slices, a
  group of their own (12).
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The view, the settings and the sound.** `project`, `ceilAt`, `orbitAt`, the five settings'
   shares, `runOf`, `loudness`.
2. **The night and its ear.** `createShow`, `lay`, `rand`, `hear`, `looks`, `snapLooks`, `levels`,
   `windAt`.
3. **The pools.** `spawn`, `kill`, `ember`, `pops`, `puff`, `newBurst`.
4. **The shells.** `pickKind`, `shellR`, `launch`, `burstShell`, `sphereDir`, `starBright`,
   `lookOf`.
5. **The flight, the smoke and the light.** `stepSparks`, `stepSmoke`, `puffLook`, `stepBursts`,
   `burstLight`.
6. **The launcher and the quiet.** `launcher`, `quiet`.
7. **The finale.** `finale`, `jostle`, `calm`, `heedGap`, `finaleStep`; `stepShow`, `advance`.
   (After the second review round: `calm` is gone, `heedMachine` and `jostleStep` are new.)
8. **What is drawn.** `createSheet`, `dress`.
9. **The scene.** `definition()`: the far shore and the puffs painted, the shaders, build, update,
   debug; the factory; the config; the pages; the readers.
10. **The three things**, each measured.
11. **Render checks.** The block, with the night made again from the arithmetic frame for frame and
    what three.js is handed held against what it dressed; three recorded sounds over the eight
    sites; the stars on dark and light; every setting at its most through a finale on all three
    pages; the cost beside Autumn's, Summer's, Spring's and Halloween's.
12. **Documents, stills, deliberate breaks.**

## Review focus

- A peak while the machine brings its pieces back (after the calm wait): the wait starts again.
  (As built after the first review round: a peak at any stage of the finale, or in the 10 s after
  the voice is answered, adds crackles; the machine's calm wait is its own 3 s, and nothing in the
  night waits for it. After the second: the machine's pieces never come home, so there is no calm
  wait; every peak it hears adds crackles while a finale is on or in its rest and starts a finale
  otherwise, and no crackle goes up after the rest.)
- A second thump at any moment of the finale, at Relaunch seconds 3 and 0: the night comes back to
  the voice every time, and a great willow replaced while it rose bursts as an ordinary one. (After
  the first review round no finale starts while one is on, so a great willow is never replaced.)
- A tab hidden for thirty seconds mid-barrage: the machine starts again, ending the calm wait.
  (After the second review round: it starts again whole, and the night only counts it.)
- The camera drifting its furthest and Scene placement moved: nothing at the canvas's edge, and the
  lake's fades moving with the scene.
- The pools full: a burst takes what is free, the smoke refuses quietly.

## Found during the build

- At Camera drift 50 the water reached the canvas's left edge after thirty seconds, and at 100 the
  far shore and its reflection reached the right one: the fades in the scene's frame stay put as
  the camera drifts, so a drift carries the scene past them. Everything now also fades out at the
  canvas's own edge (`CANVAS_FADE`); a first try put the fade's start at the edge, and on the
  300x220 page the water still showed in the outer two pixels, so it is now clear for the first 1%
  (sides) and 1.5% (top and foot) before it comes in.
- That fade first read `gl_FragCoord` inside the shaders' shared part, which the vertex shaders
  include too: it did not compile there. It takes the fragment's place as an argument now.
- The render suite's placement check failed: Scene placement moved the fireworks but not the lake's
  fades (the far shore's left end stayed at 175 pixels), because the fades' camera took the drawn
  camera's projection, which carries Scene placement's offset and zoom. The fades' camera has its
  own projection now; the check measures the far shore's left end moving 259 pixels at a placement
  of 30, and Scene Size 40 shrinking the lit pixels from 303915 to 52527.
- In the checks themselves: two finale checks threw (a stage that never came read as a number), so
  a break made the section crash rather than fail; every finale figure is guarded now, and the
  section fails cleanly. The check of a jostle's names counted the machine's 'whole' as a name.
- Looking at the final stills: a crackle's pops and the stars of a strobing peony read as rings,
  and dark specks sat in the bright glows of the finale. Two causes, found by drawing the night
  layer by layer. The dots were plainly blended, so a dot's darker rim showed inside its own brighter
  glow, and a cooling ember darkened another star's glow; they now keep the brighter of themselves
  and what is drawn, channel by channel. And the kit wipes its afterglow wherever a solid thing was
  drawn, so with the afterglow of 0.04 s the scene asked for, each dot cut a hole in its own fading
  glow as it dimmed, strobed or went out; the scene now asks for none (`LINGER`). A render check
  draws the same night with the sparks' glow alone and with their dots as well, and counts the
  pixels the dots darken.
- The stills of each kind of shell took the crackle before its stars had popped; it is now taken as
  they pop.

## Breaking it on purpose

92 one-line breaks of `overlay/fireworks.js` (a number, a sign, a comparison, a rate, a branch, a
clamp, a cap, a whole line left out), each run against the fireworks section of `verify.mjs` alone,
the module loaded from the broken copy.

- First round, against the section's 72 checks: 77 caught (two of them by the section crashing:
  the great willow going up as a barrage shell, and the smoke never clearing) and 15 slipped: the
  pool one short, a freed place not reused first, a rocket's tail dropping faster, glitter lasting
  ten times as long, rocket smoke never held back, a flash of light that lingers, shells going up in
  a whisper, no limit to the rockets in the air, Idle animation's shells with the mic on, glitter
  while talking, the willow over too soon, a jostle not restarting the calm wait, Camera drift
  ignored as drawn, the sites' lights in the air, and the Particle count fallback 60 for 50.
- Each was given a check (eleven new checks, in the block "the small rules"), and the two crashes
  were made clean failures. Glitter while talking slipped once more: a glitter already due when
  the voice comes in was the only case the break changes, and the check now runs exactly that.
- Three more breaks came with the dots' blend and the afterglow (the afterglow back, the dots
  plainly blended, their colour not times their opacity). The section's check of the design's
  numbers now holds the afterglow the scene asks of the kit, and a new check reads from the source
  how the dots are blended (the render suite sees what that blend does).
- Final run of all 95 against the final module and the section's 84 checks: 95 caught, none slipped.
- The Particle count fallback (the scene reading 60 for 50 when a config lacks the setting) cannot
  be seen on screen: the page's config handling always fills the setting first. It is caught only
  by a check that reads every fallback in the source against the config's defaults.

## The second review round

The second review confirmed 17 findings. What changed:

- **Peaks.** One rule: the crackles a peak adds belong to a finale and its 10 s rest only; once the
  rest is over, the next peak the machine hears starts a finale, whether it sends 'shatter' or
  'jostle' and however long ago the last peak was. The helix machine is still the peak detector
  (a peak under 0.6 s after the last one heard is not heard; its 0.4 s with the mic on before a
  peak is heard it keeps only while whole, so after this round it held only until the first finale:
  see the third round), but it is asked never to bring its pieces home (`heedMachine`), so its
  state gates nothing; `calm` is
  gone, and `jostleStep` lets go of a crackle not up by the rest's end. Measured under Node: a loud
  talker at Finale sensitivity 100 (syllables peaking to 0.6 and 0.7, four minutes, three voices
  each) had 11 finales in every run, 21.88 to 27.55 s apart, the voice answered with 37.8 to 44.8
  shells a minute between them, and no crackle outside a finale and its rest; a thump every 3 to
  4.5 s gave a finale every 22.5 to 24 s at Relaunch seconds 0; every run ended answering the voice.
- **The newborn's light.** Twelve places for the bursts' light, not eight. A burst among the six
  brightest the step it is born takes a free place at full, or else the place of the light not
  among the six that is fading the faintest. Through 12 finales at Particle count 0, 50 and 100 and
  four minutes of loud talking: 610, 612, 616 and 1325 such newborns, every one at full its first
  step, none waiting, no fading light cut short. With eight places the same nights cut a fading
  light short 90, 86, 85 and 94 times, the brightest so cut giving 0.842. The whole frame through
  the finale cost 1.88 and 1.78 ms with twelve places, 1.75 and 1.76 ms with eight.
- **Fairness.** A site held back over its share gives way to a site that is ready, and with none
  ready it goes all the same. With one band carrying the sound, the totals are what they were before
  `FAIR`; of the review's 60 sounds and settings, 58 sent up as many shells as before `FAIR` or
  more (214 of 216 and 97 of 98 the two that did not), where as first built 42 of 60 sent up fewer,
  down to 0.72 of them. The music's busiest site in the render suite: 2.6 times its least (2.8
  before `FAIR`, 1.8 as first built). Also tried and left out: passing the held shell to a
  neighbour, which evened the music to 2.7 under Node (3.3 as built) but sent up as many as 45%
  more shells than before `FAIR`, from sites whose bands were quiet.
- The comment at a burst's release says what happens (its light ends when its last star dies), and
  the branch for a great willow replaced as it rose, which can no longer happen, is gone.
- **Breaking it on purpose, again.** 212 breaks, each run against the fireworks section of
  `verify.mjs` (108 checks) with the module loaded from the broken copy. The second review's 41:
  34 caught; six were aimed at text this round rewrote (the crackles' launch, the calm wait, the
  newborn's light) and, re-aimed at the same behaviour in the new text as seven breaks, all are
  caught; n46 (every dot, strong colours too, leaving 0.15 of the page showing) changes only the
  shader, so it slips in Node, and the render suite's new check of strong dots fails on it (256 of
  13865 of their pixels hide the page whole, against 1631 of 15247 unbroken; the check asks for one
  in twenty). Of the 13 that passed the checks at the start of the round, n07, n14, n18, n23, n27,
  n28, n35, n38 and n42 are caught as written, n19, n20 and n24 as re-aimed, and n46 by the render
  suite. The first review's 44: 43 caught; m28 was aimed at the calm wait, which is gone. Ten more
  at this round's rules (the peak rule, the newborn's light, twelve places, the give-way): all
  caught. My own 110 from the build and the first round: 106 caught; four were aimed at code this
  round removed or rewrote (the replaced great willow, a site never waiting, re-aimed among the ten,
  the calm wait, a newborn's light fading in). In all, 200 caught by the section, 1 by the render
  suite, 11 no longer apply.

## The third review round

The third review confirmed nine findings: one in what the scene does, the rest in the checks and the
words. What changed:

- **A pop as the mic comes back.** The machine keeps DNA's rule that no peak is heard until the mic
  has been on 0.4 s only while it is whole, and since the second round it never comes home after
  the first finale. So after a first finale, a pop as the mic came back (a device switch, a change
  of the input's processing, a capture retry) started a whole finale, or added crackles. The scene
  keeps the rule itself now (`MIC_REARM`): until the mic has been on 0.4 s since it came on, or
  since the page loaded, `heedMachine` shows the machine no peak, so the pop starts nothing, adds
  nothing, and does not hold off a thump after it. How long the mic has been on is kept with each
  machine, not in the night: the render suite makes the night again from its arithmetic alone, and
  with that time in the night 24 of its checks failed. Measured under Node through the scene's own
  `build()` and `update()` (three.js stood in for), the mic off 0.1, 0.5, 2 or 10 s with Idle
  animation off and on, before any finale, during one, in its rest and after it, at Finale
  sensitivity 50 (a pop of 1) and 100 (a pop of 0.55): in 192 runs, two-frame pops 0, 0.1 and 0.3 s
  after the mic came back were heard in none (before, in 144 of the 144 runs after a finale had
  been: 54 finales and 90 times crackles), and a thump 0.5 s after it was heard in all, 102 times a
  finale and 90 times crackles as the night stood (before, it was not heard in those 144). Round
  two's peak tables, run again, came out the same to the last digit. A new check drives this
  through the section's `run()`, which can now turn the mic really off, the machine told so.
- **Checks.** The lights check asserts that with twelve places no place is taken from a fading
  light (a break that used eight of the twelve took 90, 86, 85 and 94 and passed every check
  before). Speech sends up at most 120 shells a minute (111 and 105 measured), so a site let go at
  half a charge (126 and 126 shells) fails. A floor of 0.85 s on the first shell after the mic
  comes back, added too, held for one voice only; the fourth round replaced it (below).
- **Words.** The fairness rule as the code does it (when every ready site is held back, the one that
  would go first goes) in the comments, EFFECTS and spec (the CHANGELOG's words still left out the
  extra charge that lets a site over its share go: the fourth round put that right); the steady
  tone's counts as first built (8 8 8 8 9 8 8 7, not the same as now); the first peak heard after
  the rest (DNA's 0.6 s) in the CHANGELOG and spec; where the longest empty sky in the end-of-rest
  runs falls (up to 1.25 s of it after the voice is answered again); and the second round's words
  above about DNA's 0.4 s. That the fairness rule now changes little was ruled not a defect, and is
  left as it is.
- **Breaking it on purpose, a third time.** Every break so far, 227, run again against the final
  section (109 checks) with the module loaded from the broken copy. This round's 15: the reviewers'
  two for the twelve places (eight of them used, and NL 8) and their site let go at half a charge,
  and the same at 0.7, 0.8 and 0.9 of a charge: all caught (0.8 and 0.9 only by the first shell with
  the mic back, at 0.73 and 0.78 s); seven breaks of the mic-open rule (gone, at 0.2 or 0.6 s, its
  time not reset with the mic off, Idle animation counted as the mic on, the pop shown to the
  machine and only its word ignored, which held off the thump after it): all caught. Two change
  nothing a viewer could see and pass: the caller's peak not put back (the scene sets it every
  frame), and one mic-on time for every machine (a new machine is whole and keeps DNA's 0.4 s
  itself). The second round's 212, against these checks: as before, 200 caught by the section, n46
  by the render suite, and 11 no longer apply.

## The fourth review round

The fourth review found the mic-open rule sound, with no defects, and confirmed four gaps in the
checks and the words. Nothing under `overlay/` changed. What changed:

- **The charge.** The third round's floor on the first shell after the mic comes back (0.85 s) was a
  property of one voice, not of the rule: over 16 voice seeds the unbroken scene sent that shell up
  sooner for 6 of them (the 150 Hz voice; 4 at 220 Hz), and with a site let go at 0.9 of a charge
  the 150 Hz voice passed the floor for 7. The floor is gone (a shell within two seconds is still
  asked for). In its place each shell is checked as it goes: the 150 and 220 Hz voices at eight
  seeds each, ten seconds talking, ten with the mic off and ten more, each site's charge read just
  before it is spent: 600 shells, none under 1. Sites let go at 0.5, 0.7, 0.8 and 0.9 of a charge
  send shells up under 1 in all 16 runs each (2 to 12 such shells a run).
- **The scene's own `update()`.** A check now drives the scene's `build()` and `update()` under
  Node, three.js, the canvas and the page stood in for, at 30, 60 and 144 frames a second: the mic
  really off for 0.1 or 2 s, Idle animation off and on, before any finale and after a finale's
  rest. Pops on the mic's first frame back and when it has been on 0.30 s and 0.37 to 0.38 s are
  not heard and start nothing; a thump when it has been on 0.42 to 0.43 s is heard and starts a
  finale, in 24 of 24 runs. Calling `heedMachine` only while the mic is on or the night is live,
  telling the machine the mic is on after the pinned line, and stepping the machine around
  `heedMachine` now fail it, and so do the rule written as 0.34 or 0.5 s and the mic's time counted
  in frames. The page's globals are put back as they were.
- **The rest's edge and the tie.** A thump 0.3 s before the rest ends, one 0.5 s after that and one
  0.7 s after the first give crackles, then a finale, at Relaunch 0, 3 and 10 (a mic-on time reset
  by each peak shown lost that finale). When every ready site is held back, the best-scoring one
  goes: pinned with two held sites, the better on either side, and with the more charged one
  scoring worse.
- **Words.** The CHANGELOG words the fairness rule with its extra charge, as EFFECTS and the spec
  do; the third round's sentences above about the first shell and the CHANGELOG are put right.
- **Breaking it on purpose, a fourth time.** Every break so far, 255, run against the final section
  (112 checks). The 227 of the first three rounds: as before, 213 caught by the section, n46 by the
  render suite, two harmless and 11 no longer apply; the sites let go at 0.8 and 0.9 of a charge are
  now caught by the charge as each shell goes. The review's 19 of the mic-open rule and the fairness
  lines: 16 caught (three of them by throwing), among them the six that passed before (the rule as
  0.34 and as 0.5 s, the mic's time counted in frames, the reset that lost the finale after the
  rest, and the worst-scoring or the leftmost held site going); three pass and change nothing a
  viewer could see (the comparison as `<=`, one frame; the time kept by the `ask` object, one for
  each machine; the time kept only up to 0.4 s). Its 8 of `update()`'s wiring: 7 fail (one of them,
  `ask.dt` not zeroed in the pinned line, is harmless and fails only the text pin), and `ask.dt` set
  again after that line passes, harmless. In all, 237 caught by the section, 1 by the render suite,
  6 harmless, 11 no longer apply.
- `npm run verify`: 1793/1793 passed. `npm run verify:render`: 1297/1297 passed. The scene's
  code is the third round's, so its cost below stands.

## Final figures

- `npm run verify`: 1793/1793 passed. `npm run verify:render`: 1297/1297 passed.
- The cost, the better of two passes (script and whole frame talking, then script mean, 99th
  percentile and whole frame through the finale, in ms): the fireworks 1.08/2.33,
  then 0.99/1.50/2.00; beside them, each through its own thump, Autumn 0.93/2.16, then
  1.42/2.30/2.10; Summer 0.32/1.71, then 0.17/0.30/1.38; Spring 0.97/1.96, then 0.72/1.10/1.44;
  Halloween 1.29/2.63, then 1.39/1.90/2.57.
