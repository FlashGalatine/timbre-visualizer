# Autumn fairy ring scene: implementation plan

**Goal:** rebuild `autumn-leaves` as a kit scene from the approved spike: a fairy ring of
toadstools on a clearing of forest floor, whose toadstools answer the voice through eight runs of
log bands and Summer's ear, and which a thump ducks into the litter as it puffs their spores and
whirls the leaves round the ring, the ring rising again after the calm wait; with the ten things
the owner was told were not good enough yet worked on.

**Architecture:** `overlay/autumn.js` assigns `globalThis.TimbreAutumn` (valid as a classic script
and as a module): arithmetic first, `definition()` last, as `summer.js`. The factory file becomes
the kit's one line. State is stepped at 1/60 s from its own seeded generator; `dress()` only reads
it. The toadstools are posed in the arithmetic (a stem and a cap each) and drawn as meshes; the
leaves are two instanced meshes; the spores and motes soft points; the beams quads of added light.

**Spec:** `docs/superpowers/specs/2026-12-01-autumn-toadstools-design.md`.

## Global constraints

- Effect id `autumn-leaves` and its name stay; a saved `leafDensity` and `vortexStrength` are
  kept; new `capGlow` 50, `puffSensitivity` 50, `regrowSeconds` 3 (max 10), `cameraDrift` 50.
- No `Math.random`, clock, `slices` or `frequencies[` in the module; the log bands only through
  `loudness()`. No renderer, texture file or fetch of its own.
- Nothing drawn at the canvas's edge, in any frame, at any setting: everything in the air keeps
  under the top of the view wherever the camera drifts.
- With the mic and Idle animation off no step is taken; with the mic off nothing puffs.
- Nothing jumps in one frame: at a thump, at a second and third thump while the ring ducks, the
  leaves whirl or the ring rises, when the calm wait ends early (Regrow seconds 0 and a pushed 0.4)
  or late, when a setting is moved in one go, on the mic going off and on, after a long frame, a
  hidden page or a resize. A leaf goes only by sinking into the litter.
- The ring's rise waits for the whirl to slow, but never for ever.
- The ear is Summer's, frame-rate independent, kept across a gap, and its behaviour is pinned on
  the recorded voices' shape.
- The 99th-percentile frame through a thump under 3 ms of script, the mean under 2 ms, the better
  of two passes; no program made at the first thump.
- Tests never touch ports 7474 or 8080.

## Files

- Create `overlay/autumn.js`; rewrite `overlay/factories/autumn-leaves.js` (one line).
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; new defaults; the
  `regrowSeconds` maximum.
- The three overlay pages: load `autumn.js` after `summer.js` (patched by script).
- `verify.mjs`: section `[26e] autumn ring`; the checks that list the scenes, Summer's place in
  them, and the readers of `slices`.
- `verify-render.mjs`: block "Autumn"; the textures table (7).
- `tools/input-readers.mjs`: Autumn out of the seasonal effects that read the slices, a group of
  its own (11); 24 kit scenes. `tools/input-replay.mjs` and `tools/input-expectations.json`: the
  guard of the seasonal 2D effects holds `lunar-new-year-lanterns` where it held `autumn-leaves`.
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The view, the ceiling, the settings and the sound.** Checks, then `project`, `ceilAt`,
   `orbitAt`, `patchRho`, `floorY`, `densityOf`, `vortexOf`, `glowOf`, `driftOf`, `runOf`,
   `loudness`, `idle`.
2. **The wood's day and its ear.** `createWood`, `lay`, `resetEar`, `hear`, `looks`, `snapLooks`,
   `levels`, `stepWood`, `advance`.
3. **The ring.** `growRing` (the voices' and the buttons' plans, the clumps), `poseOne`, `dNow`,
   `toadStep` (growth, squash, duck, rise, wobble), `riseReady`.
4. **The leaves.** `layLeaves`, `dropLeaf`, `lieLeaf`, `capLeaf`, `toSwirl`, `keepIn`,
   `stepLeaves` (falling, lying, the whirl, riding caps and sliding off, sinking), `leafSize`.
5. **Spores and motes.** `sporePuff`, `sporeAlpha`, `stepSpores`, `motes`.
6. **The thump and the calm.** `thump`, `calm`, `heedGap`.
7. **What is drawn.** `createSheet`, `dress`, `leafMatrix`, `capTop`, `spotAt`, `beamOf`.
8. **The scene.** `definition()`: the clearing's picture, the lathes, the leaves' outlines, the
   materials and shaders, build, update, debug; the factory; the config; the pages.
9. **The ten things**, each with stills before (the spike's) and after.
10. **Nothing jumps, frame rates, the numbers, the files.**
11. **Render checks.** The block, with the wood made again from the arithmetic frame for frame;
    two recorded voices; the cost against Summer's, Spring's and Halloween's.
12. **Documents, stills, deliberate breaks.**

## Review focus

- The calm wait over at once (Regrow seconds 0) and a pushed 0.4: the ring still shows its duck,
  waits for the whirl, and rises whole.
- A thump while the leaves whirl, and while the ring rises: the whirl holds again, the ring ducks
  from wherever it is, no leaf jumps or turns at once.
- Leaf density moved from 100 to 0 in one go: leaves sink into the litter, none vanish.
- Camera drift 100 on the 1920 page: nothing in the air reaches the top of the view.
- The small box: the leaves' least size and plainer outlines, the spores and motes still seen.

## Found during the build

- The first frame showed a wide, low clearing that read as a row: the camera looks 25 degrees down
  at a frame centred lower and further back, and the clearing and the ring were sized against the
  1920 page's drawing area.
- The caps' and stems' lathes were wound inside out (caps lit from below, white hot spots under
  them): their faces turned the right way.
- A voice's light blew out its caps and stems: it sits low in front of its foot (0.12 of the way
  up, 1.5 of its cap's radii toward the camera) and is weaker; a later look at the stills moved it
  further out still, so that it lights the litter and not the stem.
- A name was used for two things twice (the duck's numbers and a leaf's sinking mode; a leaf's size
  and the ear's): renamed.
- New leaves in silence came by chance: their count is carried on step by step, so the rate is
  exact and the same at every frame rate.
- Leaves could be carried outside the clearing by the air and off a cap's far side: nothing in the
  air goes past 0.97 of the clearing's radius, and a cap's leaves slide off toward its middle.
- A leaf whirled again started growing in from nothing again (a jump in size): it grows in by its
  own clock.
- A leaf that came down on a cap jumped onto its top: it settles onto it at 12 a second.
- A leaf sliding down a ducked cap went under the floor and snapped back: it lies where it reaches
  the litter.
- The motes' twinkle jumped when the treble changed: its phase is carried on step by step.
- The spores were flat streaks pressed against the top of the view: rounder puffs that slow and
  fade within 0.35 of it.
- The beams as a haze wrote the canvas's alpha, so they stood at the canvas's top edge and greyed a
  light page: they are light added, softer, and (from the stills) broken into gold rays.
- The leaves were laid for Leaf density 50 whatever it was when the scene started: they are laid
  for the setting as it is.
- The cost at first was 2.07 ms of script a frame on the mean through a thump: one material for
  every stem and one for each voice's caps (the floor's height worked out in the shader, where the
  stems are cut under it), the ceiling worked out once a step for a spore and only for the 1920
  page's view (the 2:1 pages see higher over the whole clearing, checked), a settled lying leaf not
  turned again, a table for the spores' colours: 0.80 ms then. In the last two full runs, beside
  the others in the same run (script talking, then through a thump on the mean and at the 99th
  percentile, in ms): Autumn 1.20, 1.55 and 2.10, then 1.28, 1.83 and 2.70; Summer 0.16, 0.20 and
  0.30, then 0.33, 0.26 and 0.60; Spring 0.95, 0.84 and 1.30, then 1.05, 0.97 and 1.50; Halloween
  1.65, 1.69 and 2.40, then 1.76, 1.80 and 2.40. The machine's load moves these from run to run;
  Autumn costs about what Spring and Halloween do, much more than Summer, and its worst frames
  through a thump come nearest the 3 ms bound.
- A value used before it was declared, found by the first render.
- From breaking it: a leaf that landed in flight kept the turn it had in the air, so when a gust
  lifted it from the litter or from a cap it snapped back to that turn (2.8 radians in one frame,
  half a second after a thump). It carries on the turn it was drawn with now, and a sinking leaf
  eases flat as a lying one does. The day checks every leaf's turn against its speed; the check
  failed first on the old code at 26.45 s, just after the day's last thump.
- From breaking it: the motes' clamp under the ceiling never bound (they come no closer than 0.08 to
  the top of the view); it is gone, and a check holds them at least 0.05 under it.
- From the final stills: each stem's lathe reached 1.2 of its height, into its cap, and on the
  thinner caps (bonnets and bell caps, and the fly agarics as a voice stretched them) its top came
  out through the cap's top as a peg. Each kind's stem now reaches only as far as its caps'
  thickness over it allows (a cep 1.18 of its height, a fly agaric 1.1, a bell cap 1.08, a bonnet
  1.06, a button 1.2 as before), worked out by posing every member at every growth, squash and
  wobble. A check written first (it failed on the old shapes: a bonnet's stem 0.77 of its cap's
  height out through the top) holds every stem's top rim under its cap's top and over where the
  two meet.
- From the final stills, too: the fly agarics read as plain orange caps, where the spike's were
  spotted white. Each wart was placed at the cap's bare profile less the height where the stem
  meets it, so it sat about a tenth of the cap's height under the lathe's surface; and its faces
  were wound inward, so a cap drawn from its front only culled the outside of every wart. Each
  wart now stands on the cap as its lathe makes it and faces outward. A check written first (it
  failed on the old warts: feet up to 0.155 of the cap's height off its top, some tops 0.092 under
  it, all 1998 faces turned inward) builds every fly agaric's cap through a stand-in for three.js
  and holds each wart's foot on the cap's top, its top clear of it and every face outward.
- In the checks themselves: the rise checks ran too short once the rise waited for the whirl, the
  squash's step counts, a spore's first step taken as a jump, the cap checks run with the air
  turning, and the cap's hold's bound were each wrong first and fixed before any number was
  trusted; the test's own ceiling, worked out by halving for every leaf of every step, made the
  section take 86 s, and is worked out once on a grid now (8 s).

## Breaking it on purpose: the arithmetic

123 one-line breaks of `overlay/autumn.js`'s arithmetic (a number, a sign, a comparison, a rate, a
branch, a clamp, a cap, a whole line left out), each run against the Autumn section of `verify.mjs`
alone, the module loaded from the broken copy.

- First round, against the section's 52 checks: 80 caught, 43 slipped.
- Each of the 43 was given a check of its own, in the block "what breaking the arithmetic slipped
  past" (and in the day, which now lowers Leaf density so that leaves sink, and holds every leaf's
  turn; and in the check of what is drawn, which now asks a least size that binds, the most drift
  and a cap mid-wobble). One of the 43 broke a clamp that never bound (the motes'); the clamp was
  removed and that break replaced by one that raises the motes. Writing the check for a lying
  leaf's turn found the bug above. Run again: 39 caught, two slipped, two no longer applied.
- The two that slipped were a leaf leaving a cap at a speed above both the true and the broken
  most (the test's leaf was moved 0.1, not 1, so its speed falls between them), and the whirl's
  room taken past its top (a check now holds a whirled leaf still at the top of its round, and
  finds it 0.98 of its room up). The two that no longer applied were re-texted to the module as it
  is (the motes' height, a sinking leaf's drop). Two breaks were added for the fix (a lying leaf's
  and a riding leaf's turn not carried into the whirl). Run again: all six caught.
- Final run of all 128 (three more after the last fixes: a bonnet's stem reaching 1.2 of its
  height again; the warts wound inward again; the warts placed a meeting's height under the cap
  again) with the section's 79 checks: 128 caught, none slipped.

## Breaking it on purpose: the scene

44 one-line breaks of the scene (`definition()`: its build, its update and its shaders, and the
shapes it is made of), each run against Autumn's render block alone: the suite's setup done once,
both pages reloaded for each break with the browser's cache off. The busy day on the 4:3 page and
the cost passes were left out of these runs (no break here touches what they hold); the whole
block ran on the final commit.

- First round, against the block's 25 checks in that form: 26 caught, 18 slipped.
- Each of the 18 was given a check: what is drawn is what the arithmetic says every frame through
  a thump (each list of leaves, so a list filled from the other's half or not sent is caught; each
  stem's and cap's world matrix; the shaft of light where it sways; each beam as bright as it
  breathes; the leaves drawn from both sides; both lists of leaves and the motes sent every frame);
  the gills glow of themselves, the caps alone with their voices' lights hidden (1.84 times as
  bright at Cap glow 100 as at 0, the line drawn at 1.1; exactly 1 when the glow is lost); ducked,
  the stems alone cover 3654 pixels (only the tops inside their caps) against 45244 standing (the
  line drawn at a quarter; 39001 when the cut under the litter is taken 0.6 lower); a spore is
  drawn as wide as its size says on this canvas (58 pixels, 57.4 worked out; 2 and 14 for the two
  breaks of its size) and darker at its edge; each cap's top stands over its stem as the duck
  reckons and each stem's top is bent to where its cap sits (both read from the shapes); the
  clearing's rim is first in the order of the transparent things; the kit's camera swings round the
  frame's middle as far as the drift says; the small page draws the plainer outlines (fewer
  vertices than the 1920 page's).
- Writing the spore's check found that its tone cannot be read back from one pixel: the canvas's
  colours are premultiplied and the output pass works on them (the first form of the check failed
  on the clean module). The edge, 0.8 of the way out, is set against the middle of a second, faint
  spore of the same colour and the same coverage instead: 336 against 459 of 765 (459 against 459
  with the darker edge taken out), the line drawn at 0.85.
- Run again: 17 of the 18 caught. The one that still slips leaves out telling three.js that a
  stem's world matrix must be worked out again. The scene updates its own matrix every frame, and
  that works out every child's again whatever the child says; the check of what is drawn holds
  every stem's world matrix to the arithmetic's under that break too. It changes nothing that is
  drawn, and is counted as slipped.
- Final run of all 44 with the block's 30 checks in that form, on the module after the stems' and
  the warts' fixes (the clean module passing all 30): 43 caught, that one slipped.
