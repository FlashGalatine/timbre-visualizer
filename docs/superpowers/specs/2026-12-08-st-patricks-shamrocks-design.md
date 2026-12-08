# St Patrick's Day: the rainbow's end, a sun-shower over a dry-stone wall

Date: 2026-12-08. Effect id: `st-patricks-shamrocks` (unchanged). One of the eighteen seasonal
scenes that are being rebuilt as floating 3D scenes on the scene kit; the 3D successor of the 2D
St Patrick's shamrocks.

A throwaway spike was shown in the gallery (`_audits/2026-12-07/shamrocks-spike`): silence, quiet
talking, talking later (10 s beside 60 s), a loud phrase, a 150 Hz and a 220 Hz voice side by side,
music, the knock at 0.4, 2.2, 3.8 and 6 s, cleared and answering again, the light backdrop, the
300x220 box, closeups (the pot with the bow's foot in it, the four-leaf, wet stones beside dry, a
leaf awake beside one dozing), and the settings (Shamrock density 0 and 100, Gold rate 0 and 100 at
the knock, Rainbow saturation 0 over dark and light and 100, the mic off with Idle animation on).
The owner said to build it, with three rulings (2026-12-08) that settle the spike's open questions:

1. The bow's right foot stands just off the pot in ordinary talk and lands in the pot only at the
   mic thump.
2. The turf is a strip along the wall's foot, not a narrow verge.
3. Silence is a fine drizzle with a ghost bow and dozing clover; the ghost bow's strength comes down
   from 0.15 to about 0.1.

The spike's README named ten weak points to fix in the build (each answered below, under "What had
to be better than the spike"), and the build adds what a spike skips: the checks, the spec and this
plan, the housekeeping and the wiring. Where the spike, the owner and the brief said nothing, the
choices are ours, and are marked "our call, not the owner's".

## What it replaces

The flat 2D effect: shamrocks, mostly three-leaf with a rare four-leaf (6%), fell and spun from the
top edge; behind them a rainbow arc of six curved bands pulsed its saturation with the bass of the
old slices; a pot of gold in the lower-right corner threw coins on a strong bass jump. It painted a
sky at the Trail veil's opacity, and its colours were its own. Settings: Shamrock density, Rainbow
saturation, Gold rate (50, 60, 50).

## What it is

A corner of an Irish field on a soft day, in a passing sun-shower. There is no sky and no backdrop:
the stream's own picture shows through everything. Every part is a solid lit thing (turf, stone,
clover, iron, gold, rain) with light added over it.

- **The turf.** A strip of short turf and moss 5.6 long and 1.9 deep runs along the wall, its top
  rising 0.3 toward the back left; its outer 0.4 feathers to nothing and its rim has a little light
  of its own, so over a light page it fades out with no dark band (Autumn's rule).
- **The wall.** A dry-stone wall of grey limestone crosses the strip from the back left
  (x -2.5, z -0.7) to the middle right (x 1.3, z -0.1): 3.9 long, 0.5 high, 0.45 thick at its foot
  narrowing to 0.3, four courses of hand-laid stones (three on the small page), cope stones on edge
  along its top, dark gaps between, a squat upright stone at its right end, pale-yellow and orange
  lichen as shader noise. Each stone is an instance of one rounded block bent by its own noise.
- **The clover.** White clover grows thick in the wall's lee, along its foot and over the front of
  the strip: three broad leaflets with notched tips and white clover's pale chevron on a thin stalk,
  a dew bead where the leaflets meet, clover heads a little above the leaves, and about one plant in
  300 with four leaflets hidden among the rest.
- **The pot.** In front of the wall's right end (x 1.95, z 0.25) a small three-legged cast-iron pot
  sits sunk to its legs in the clover, 0.55 across at the belly and 0.42 tall, dull iron with a rust
  bloom and a worn rim, heaped just over its rim with plain gold coins (a disc with a raised rim: no
  face, mark, harp or lettering).
- **The shower.** A fine shower falls over the strip out of nothing, fading in between 3.0 and 2.5
  up, slanting 8 degrees from the left at 5.5 a second: thin, normally blended streaks with a
  slightly darker edge. Every streak fades out where it falls past the strip's ends.
- **The rainbow.** A low sun behind the viewer's left shoulder lights the rain, so a rainbow stands
  in it: its left foot in the field beyond the wall (hidden by the wall), its right foot just off the
  pot (0.35 to its right on the picture and a little behind it) except at the knock. It is a real
  bow: a fixed circle on the picture, worked out each frame from where the camera is, so the rain
  falls through a bow that stands still and any streak inside its band takes the band's colour
  there. Under the streaks lies a veil in the bow's place carrying a faint tinted veil of the same
  rain, drawn twice: the tint (normally blended) and its glow (added light). The bow is only where it
  rains.
- **The light.** A warm low sun (#fff0d6) from over the viewer's left shoulder, 25 degrees up, which
  the voice strengthens; a cool sky fill (#c8d6e6) from above; a pale rim from behind right; one 512
  shadow map for the wall and the pot; at the knock a small light in the pot.
- **The camera.** It looks 10 degrees down with a field of view of 30 at a frame 7.6 by 3.8 round
  (0, 1.15, 0) (6.6 by 3.3 on the small page): wide and low.

## What the sound does

- **The bow's eight stops are the voice's shape.** Each stop hears one run of three log bands
  through Summer's ear (each band against its own running average and spread, the share all eight
  have in common taken out, the voice's own colour kept beside it, so Gain and a hot mic do not
  change the pattern). Outer to inner: red 84-137 Hz, orange 137-225 Hz, amber 225-369 Hz,
  yellow-green 369-606 Hz, green 606-995 Hz, teal 1.0-1.6 kHz, blue 1.6-2.7 kHz, violet 2.7-4.4 kHz.
  A stop's row sets its strength (0.25 to 1) and its share of the band (0.7 to 1.4 of an even share;
  the stops always fill the band), followed up at 4 a second and down at 1.2, so syllables swell the
  bow and never flash it.
- **The pitch** is Valentine's `pitchAbove` (the 12 lowest log bands, above a floor each learns),
  followed at 0.8 a second, held through pauses, eased to the middle after 3 s of silence. It sets
  the crown's height and the lead stop (index clamp(8 x pitch - 1.95, 0, 7), drawn 40% wider and
  brighter): a 150 Hz voice holds a low bow led by orange, a 220 Hz voice a tall bow led by green.
- **The level is the sun:** the key from 0.55 in silence to 1.6 loud, warming toward #ffd9a0 (up at
  2 a second, down at 0.6); the bow's strength from the ghost (0.1) in silence to about 0.45 in quiet
  talk and 1.0 loud, its band 1.15 times as wide when loud.
- **The syllables are the shower:** about 40 streaks in silence, 150 in quiet talk and 500 in a loud
  phrase (from a pool of 1600), following the kit's burst; each beat a patter of 30 to 80 heavier
  drops over a third of the strip; a streak that lands on a plant knocks it on a damped spring (4 Hz,
  damping ratio 0.25); streaks on the cope stones throw splash crowns.
- **The clover wakes and sleeps:** open while you talk (over 0.6 s); after 6 s of quiet it folds over
  4 s in a wave from the strip's ends, paler undersides out, to 0.7 folded, breathing 0.05 at 0.2 Hz.
- **The wall remembers:** each stone wets under the rain on it (0.15 a second at full rain) and dries
  at 0.03 a second; wet, it is darker and glossier.
- **Runs into the gold:** a loud syllable or a strong beat sends a swell of colour down the bow's
  right leg in 0.45 s, at most one each 0.55 s; at the foot the gold stirs and coins hop as Gold rate
  allows.
- **The treble** twinkles the dew beads (each at most once each 0.6 s), glints the coins' rims, makes
  the clover heads tremble; beads near the bow's right foot glint in its colours (a small dewbow).
- **Music** (clearness under 0.25, wholly a voice from 0.6) has no pitch: the crown eases to the
  middle and no stop leads; a secondary bow stands outside the first at 1.27 times its radius,
  colours reversed, 0.45 as strong, with a darker band between, its strength following 1 minus the
  clearness; the kick lights the red stops, cymbals and hi-hats the blue and violet; beats send runs.
- **Silence:** a drizzle of about 40 streaks in a cool overcast light; the ghost bow at 0.1; the
  clover dozing and breathing; the wall slowly drying; a bead drops every 2 s or so; a coin turns to
  catch the light every 3 to 5 s; the camera drifts.
- **Mic off with Idle animation on:** a light shower comes and goes every 9 s as if at level 0.3; a
  slow wave of strength runs through the stops from red to violet every 6 s; the clover wakes under
  the shower and dozes behind it; a coin hops every 5 s or so if Gold rate is above 0; no sun-shower
  ever comes. **Mic and Idle animation both off:** nothing moves, not even the camera.

## The thump: the sun-shower, and the rainbow's end found

A hard peak of the mic is heard by the shatter machine (Shower sensitivity, DNA's rule). From the
knock:

- 0.00 s: the coins jolt; a squall sweeps in from the left, its front crossing the strip in 0.6 s
  (1200 streaks falling 1.4 times as fast, the clover shivering, crowns along the coping, each stone
  going dark and wet as the front passes it); the light dims to 0.4 and the bow drains to its ghost.
  While it is drained its right foot is moved onto the pot's mouth, unseen.
- 0.6 to 1.4 s: the downpour holds.
- 1.4 to 2.0 s: the sun breaks, a band of warm light (#ffd9a0) sweeping from the left, the key rising
  to 2.0, the wet stones gleaming, one rise at each place; behind it the rain thins.
- 1.8 to 2.6 s: the bow springs, drawn from its left foot over the crown and down into the pot, at
  full spectrum and the most colour the setting allows.
- 2.6 s: the foot lands in the pot; the gold lights from within over 0.3 s; the bow's colours pool
  on the coins.
- 2.7 to 5.0 s: the gold brims and spills (about 40 coins at Gold rate 50, 110 at 100, none at 0),
  each rolling a little on edge and toppling flat among the leaves, no faster than a turn a second.
- 2.9 to 3.6 s: the secondary bow fades in (0.3, or its music strength if higher).
- 3.4 to 4.0 s: the luck: one sprig just in front of the pot rises and unfolds a fourth leaflet with
  a thin gold rim, a different sprig each time.
- 3.0 to 7.0 s: the shower passes off to the right; steam rises off the sunlit coping.
- 7.0 to 9.0 s: the clearing; the secondary bow fades, the bow and the sun ease back to the voice,
  the foot steps back off the pot, the spilled coins sink one by one (each over 1.2 s), the four-leaf
  folds away. 9.5 s: the voice is answered again.

A peak while the set piece is on, or in the 10 s after the voice is answered again, is an accent (a
short run, a coin hop as Gold rate allows or a glint at 0, a spatter by the pot), at most one each
1.5 s and six in all; the first peak after that brings the next sun-shower. A peak in the first 0.4 s
the mic is on is not heard, nor one under 0.6 s after a heard one. The mic off midway: with Idle
animation on the set piece plays out; with it off as well it stops where it is and plays out from
there once the mic is back.

## Colours

Its own; the palette does not recolour it. Turf #3d6b2c to #57873a; clover #2e6a2a to #4a8c38,
chevrons #9cc48a, undersides #6f9c62, heads #f2efe6; limestone dry #9a978f, wet a darker sheen;
lichen #d8c45a and #d07a2c; iron #1d1c1e, rust #6b3a22; gold #d9a846, highlight #eec86e, dark edge
#8a6420; rain #b9c6cf. The bow's eight stops, outer to inner: #e8402a, #f08a2a, #f5c23a, #b9d84a,
#4cbf5a, #2fb0b8, #3a6fe0, #7a4cc8, always blended into one spectrum with soft edges. The sunbreak's
warm band #ffd9a0.

## Settings

The three kept ids keep their defaults and any saved value; the two new ones take theirs.

- **Shamrock density** (0 to 100, 50): how much clover grows. 0: a fringe of about 20 sprigs along
  the wall's foot and round the pot (no heads), the patter showing as small splashes on the turf; 50:
  about 700 plants over the front two thirds and in the wall's lee, 40 heads, 2 or 3 hidden
  four-leaf plants; 100: about 1500, lush to the rim and in the wall's bottom chinks, 100 heads, the
  leaflets 10% smaller. Moved, plants grow in or out at 4 a second. The knock's four-leaf comes at
  every value.
- **Rainbow saturation** (0 to 100, 60): how much colour the bow and its dew carry, followed at 6 a
  second. 0 a fogbow (white and silver-grey, 1.4 times as wide, a faint warm outer and cool inner
  edge, the rain silvery); 50 a soft natural bow; 100 a vivid one with pale supernumerary fringes
  inside the violet and the band 20% wider.
- **Gold rate** (0 to 100, 50): how lively the gold is. 0: the heap only glints and nothing spills;
  50: a run hops one coin half the time, two now and then, one hop each 0.7 s at most, about 40
  spilled at the knock; 100: every run hops two or three, about 110 spilled.
- **Shower sensitivity** (0 to 100, 50, new): how hard a peak must be to bring the sun-shower
  (`TimbreHelix.threshold`): never at 0, 0.9 at 50, 0.5 at 100.
- **Camera drift** (0 to 100, 50, new): Valentine's two slow waves at 50, none at 0, twice as far at
  100, followed at 0.3 a second.

Trail veil no longer changes it (no afterglow: rain would comb). The shared Scene placement sliders
apply.

## How it is made

`overlay/shamrocks.js`, as `globalThis.TimbreShamrocks`, valid as a classic script and as a module.
As in Valentine and Lunar, everything but `definition()` is arithmetic stepped at 1/60 s from its own
seeded generator (no Math.random, no clock), so `verify` can check it under Node: `createField(seed)`,
`lay`, `layOut`, the ear, the steps, the set piece, the bow's geometry on the picture (`bowOf`, from
the module's own `project` and `unproject`, the kit's camera worked out without three.js), and
`dress()`, which reads the state into every number three.js is handed (a sheet from
`createSheet()`). `definition()` builds the meshes, hands the sheet to three.js, and puts Scene
placement on the bow's circle (the camera's zoom and offset move a circle on the picture to a
circle). `factories/st-patricks-shamrocks.js` is one line. The thump machine is
`TimbreHelix.createShatter`, heard through `heedMachine` (Valentine's: the 0.4 s after the mic opens,
the page stopping for a while).

Draws: turf, wall stones (instanced), pot body and legs, heap dome, coins (instanced), clover
leaflets (instanced, folding in the vertex shader, the dew bead in the leaflet shader), stalks,
heads, rain (instanced streaks, drawn twice), the bow's veil (one strip, drawn twice), splash crowns
and steam (instanced soft points), halos; one 512 shadow pass for the wall and the pot. Fixed pools:
1600 streaks, 280 coins (80 in the heap), 200 splashes, 60 steam wisps. Every part is in the scene
from the first frame (the bow and the secondary at no strength), so no program is made at the knock.
Time reaches shaders only through `TimbreScene.phase`. Everything fades out over the canvas's last
1% to 3.5% (`CANVAS_FADE`, Lunar's rule), whatever the drift and Scene placement do.

## What had to be better than the spike

The README's ten weak points, each fixed or measurably improved (the figures, measured on the built
code, are in "Final figures" in the plan):

1. **The light backdrop** (the bow read by hue alone, a pastel arc as light as the page, blue and
   violet weakest): the veil's tint is held under a luminance, so every stop is darker than a light
   page, and a thin darker edge runs along the band's inner and outer edges (a watercolour wash's
   edge). Measured as each stop's colour difference from the page along its centre line.
2. **The small page** (stops about 4.3 px wide): the band is wider there. Not the brief's 10 px a
   stop: that is a band 80 px wide on a canvas about 130 high, more than half its height, and the
   arch would no longer read as a bow (our call, not the owner's).
3. **Rainbow saturation 100 close to flag-like bands:** the stops blend wider at high saturation, so
   no stop has a flat plateau; measured as the share of the band's width where the colour stands
   still.
4. **The coins** (tiny, some copper or silver, tinted inside the bow): larger coins, the heap's
   shades held to gold, the reflections tinted gold, the veil ending before the pot's mouth.
5. **The clover** (low-poly in closeup, the dozing sprig a dark bow-tie): a finer leaflet, and a
   folded leaflet's underside lit through (pale, as a leaf against the light), measured as the
   dozing carpet's luminance against the awake one's.
6. **The four-leaf and the darkening stones** (closeups only): the luck sprig is larger and rises
   higher with a brighter rim and a soft warm halo (one rise); the squall soaks the stones darker.
7. **The squall's sheet past the turf's left end:** every streak fades out past the strip's ends.
8. **Pitch** (a modest height difference): the crown follows the pitch more steeply in a voice's
   range, 1.2 to 2.3 (our call: the brief says 1.3 to 2.1).
9. **The ghost bow:** 0.1 (the owner's ruling).
10. **Nothing seen in motion:** the run is wider and brighter, still under two light pulses a second;
    frames through a run and through the thump are looked at; OBS is the owner's to look at.

## Departures from the brief

- The module is `overlay/shamrocks.js` and its global `TimbreShamrocks` (the build's naming), not
  `overlay/st-patrick.js` and `TimbreStPatrick`.
- The ghost bow is 0.1, not 0.15 (the owner's ruling).
- The crown runs 1.2 to 2.3, steeper in a voice's range, not 1.3 to 2.1 (weak point 8).
- On the small page the stops are wider but not 10 px (weak point 2).
- As spiked: the luck sprig turns toward the viewer rather than up to the sun (from this camera,
  turned up it is edge-on); the redrawn bow fades in behind a soft bright head; the wall's shadow on
  the turf cannot be seen from this camera, so the sunbreak shows in the stones' gleam and the warm
  band.

## Left alone, and known

Filled in at the end of the build, from what was measured.
