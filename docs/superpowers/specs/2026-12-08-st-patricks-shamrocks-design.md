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
  pot (0.35 to its right on the picture and a little behind it; on the small page, where the pot is
  1.5 times as large, 0.2 further right; past Camera drift 50 further right again, 0.04 at 100, so
  that its middle stays off the pot at the camera's furthest swing) except at the knock. It is a real
  bow: a fixed circle on the picture, worked out each frame from where the camera is, so the rain
  falls through a bow that stands still and any streak inside its band takes the band's colour
  there. Under the streaks lies a veil in the bow's place carrying a faint tinted veil of the same
  rain, drawn twice: the tint (normally blended) and its glow (added light). The bow is only where it
  rains.
- **The light.** A warm low sun (#fff0d6) from over the viewer's left shoulder, 25 degrees up, which
  the voice strengthens; a cool sky fill (#c8d6e6) from above; a pale rim from behind right; one 512
  shadow map for the wall and the pot; at the knock a small light in the pot.
- **The camera.** It looks 10 degrees down with a field of view of 30 at a frame 7.6 by 3.8 round
  (0, 1.15, 0) (6.6 by 3.45 on the small page): wide and low.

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
  followed at 0.8 a second, held through pauses, eased to the middle after 3 s of silence (0.575, the
  pitch of the middle crown, so the crown rests at 1.7 whichever voice it last heard). It sets
  the crown's height and the lead stop (index clamp(8 x pitch - 1.95, 0, 7), drawn 40% wider and
  brighter): a 150 Hz voice holds a low bow led by orange, a 220 Hz voice a tall bow led by green.
- **The level is the sun:** the key from 0.55 in silence to 1.6 loud, warming toward #ffd9a0 (up at
  2 a second, down at 0.6); the bow's strength from the ghost (0.1) in silence to about 0.45 in quiet
  talk and 1.0 loud, its band 1.15 times as wide when loud. A level up to 0.06 is silence to the bow,
  as it is to the clover: the kit's level has no gate, and a mic's noise floor sits there.
- **The syllables are the shower:** about 40 streaks in silence and 500 in a loud phrase (from a pool
  of 1600), following the kit's burst (in talk with a beat on most syllables about 450: see the
  departures); each beat a patter of 30 to 80 heavier
  drops over a third of the strip; a streak that lands on a plant knocks it on a damped spring (4 Hz,
  damping ratio 0.25); streaks on the cope stones throw splash crowns.
- **The clover wakes and sleeps:** open while you talk (over 0.6 s); after 6 s of quiet it folds over
  4 s in a wave from the strip's ends, paler undersides out, to 0.7 folded, breathing 0.05 at 0.2 Hz;
  no leaflet ever folds faster than 0.75 a second, so nothing folds it at once.
- **The wall remembers:** each stone wets under the rain on it (0.035 a second at the loud shower's
  rain) and dries at 0.01 a second, so a minute of talk soaks it where ten seconds left it damp; wet,
  it is darker and glossier.
- **Runs into the gold:** a loud syllable or a strong beat sends a swell of colour down the bow's
  right leg in 0.45 s, at most one each 0.55 s; at the foot the gold stirs and coins hop as Gold rate
  allows.
- **The treble** twinkles the dew beads (each at most once each 0.6 s), glints the coins' rims (each
  glint easing in and out over a fifth of a second, a coin at most once each 0.6 s), makes
  the clover heads tremble; a bead near the bow's right foot glints, the whole bead, in one of its
  colours as it twinkles (a small dewbow).
- **Music** (clearness under 0.25, wholly a voice from 0.6) has no pitch: the crown eases to the
  middle and no stop leads; a secondary bow stands outside the first at 1.27 times its radius, or
  further out where the band is wide (1.31 to 1.45 times), so that a darker band at least 0.35 of the
  first's width lies between them, darkening what is behind it; it is 0.85 as wide as the first,
  colours reversed, 0.45 as strong, its strength following 1 minus the clearness (on the small page
  there is no room for it below the rain's top, and it is left out, the dark band with it); the kick
  lights the red stops, cymbals and hi-hats the blue and violet; beats send runs.
- **Silence:** a drizzle of about 40 streaks in a cool overcast light; the ghost bow at 0.1; the
  clover dozing and breathing; the wall slowly drying; a bead drops off a leaf every 2 s or so; a coin
  turns to catch the light every 3 to 5 s; the camera drifts.
- **Mic off with Idle animation on:** a light shower comes and goes every 9 s as if at level 0.3; a
  slow wave of strength runs through the stops from red to violet every 6 s; the clover wakes under
  the shower and dozes behind it (it starts to fold 1 s behind each shower: the cycle leaves under 5 s
  of quiet; the quiet it has had is carried across when the mic goes off or comes back, so the switch
  folds nothing at once and wakes nothing); a coin hops every 5 s or so if Gold rate is above 0; no
  sun-shower ever comes. **Mic and Idle animation both off:** nothing moves, not even the camera.

## The thump: the sun-shower, and the rainbow's end found

A hard peak of the mic is heard by the shatter machine (Shower sensitivity, DNA's rule). From the
knock:

- 0.00 s: the coins jolt; a squall sweeps in from the left, its front crossing the strip in 0.6 s
  (1200 streaks falling 1.4 times as fast, the clover shivering, crowns along the coping, each stone
  going dark and wet as the front passes it); the light dims to 0.4 and the bow drains away (in music
  the secondary bow and the dark band between them with it), to nothing by 0.55 s. Only then, with
  nothing of it drawn, is its right foot moved onto the pot's mouth, unseen.
- 0.6 to 1.4 s: the downpour holds.
- 1.4 to 2.0 s: the sun breaks, a band of warm light (#ffd9a0) sweeping from the left, the key rising
  to 2.0, the wet stones gleaming, one rise at each place; behind it the rain thins.
- 1.8 to 2.6 s: the bow springs, drawn from its left foot over the crown and down into the pot, at
  full spectrum and the most colour the setting allows (in music the secondary with it, at its music
  strength).
- 2.6 s: the foot lands in the pot; the gold lights from within over 0.3 s; the bow's colours pool
  on the coins.
- 2.7 to 5.0 s: the gold brims and spills (about 40 coins at Gold rate 50, 110 at 100, none at 0),
  each rolling a little on edge and toppling flat among the leaves, no faster than a turn a second,
  and coming to rest on the solid turf (where one would rest on the turf's feathered rim or past it,
  it lands and rolls nearer the pot).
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
- **Gold rate** (0 to 100, 50): how lively the gold is. 0: at each run's foot a heap coin only
  glints (easing in and out over half a second) and nothing spills;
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
`createSheet()`). `definition()` makes the field unlaid (`createField(SEED, true)`), and `build()`
lays it out once, for the page it is on; `definition()` builds the meshes, hands the sheet to
three.js, and puts Scene
placement on the bow's circle (the camera's zoom and offset move a circle on the picture to a
circle). `factories/st-patricks-shamrocks.js` is one line. The thump machine is
`TimbreHelix.createShatter`, heard through `heedMachine` (Valentine's: the 0.4 s after the mic opens,
the page stopping for a while).

Draws: turf, wall stones (instanced), pot body and legs, heap dome, coins (instanced), clover
leaflets (instanced, folding in the vertex shader, the dew bead in the leaflet shader), stalks,
heads, rain (instanced streaks, drawn twice), the bow's veil (one strip, drawn twice), splash crowns
and steam (instanced soft points), halos; one 512 shadow pass for the wall and the pot. Fixed pools:
1600 streaks, 264 coins (64 places in the heap, 48 used on the 1920 page, 22 on the small one, and
200 loose), 200 splashes, 60 steam wisps. Every part is in the scene from the first frame (the bow
and the secondary at no strength), so no program is made at the knock (17 made on the first frame at
Shamrock density 100, none after, measured in the render suite). Time reaches the shaders only as the
phase wrapped at 100 s (`TimbreScene.phase`), read by the veil's rain hatch alone, each of whose
columns moves a whole number of its dashes in that time (its speed held to a hundredth), so the wrap
is not seen. Everything fades out over the canvas's outer 1% to 3.5% at its sides and 1.5% to
4.5% at its top and foot (`CANVAS_FADE`, Lunar's rule), whatever the drift and Scene placement do.

## What had to be better than the spike

The README's ten weak points. The figures are the render suite's (`npm run verify:render`, the
scene's own block) and the Node suite's (`npm run verify`, section 26i), on the built code; the
spike's are the README's, measured the same way (each stop's mean colour along its centre line, t
0.12 to 0.88 of the way from the left foot, as CIE76 dE from the grey).

1. **The light backdrop** (the bow read by hue alone, a pastel arc as light as the page, blue and
   violet weakest). The glow (added light) made the bow lighter than a light page, and at Rainbow
   saturation 60 the stops are mixed 36% toward the fogbow's white, which made blue's tint a pale
   sky blue. Now the veil carries its own tint for each stop (`stopTints`: the stop's own hue at no
   more than its own luminance and never over 0.22; 0.1 for the fogbow), apart from the light the
   glow adds; the glow is 0.08 (the spike's 0.12); the veil's alpha grows faster with the bow's
   strength (to the power 0.5, at most 0.55, where the spike's was 0.7 and 0.4; see the departures);
   a darker edge runs along the band's inner and outer edges. Measured: while talking, each stop at
   least 24.4 (mean 30.2) from a light grey (217) and 32.9 (mean 41.0) from a dark one (30); 3.8 s
   after a thump 31.2 (39.1) and 42.9 (52.0). The spike: 15.6 (32.8) and 28.5 (48.7) talking, 15.6
   (36.7) and 44.6 (57.8) at the thump. Over the light grey every stop is now darker than the page
   (its CIE lightness at most -1.6 over it, amber and yellow-green the nearest). Over the dark grey
   the means are a little lower than the spike's (41.0 against 48.7 talking): the cost of less glow.
2. **The small page** (stops about 4.3 px wide). The band is 2.1 times as wide there (the spike's
   1.6): each stop 5.1 px wide on the 260x130 canvas; at least 33.3 and 23.1 from a dark and a light
   grey while talking, 42.4 and 30.6 after a thump. Not the brief's 10 px a stop: that is a band 80
   px wide on a canvas 130 high, more than half its height, and the arch no longer reads as a bow
   (our call, not the owner's). With no secondary there, nothing is drawn past the band's red edge:
   in music and 3.8 s after a thump the canvas a tenth of the band's width past it is 0.4% more
   covered than 0.3 past it (the dark band between the bows, drawn there alone before the second
   review, ended in a hard dark line).
3. **Rainbow saturation 100 close to flag-like bands.** The stops blend wider (`blendOf`: a kernel
   of 0.5 at saturation 50, 0.36 at 100, where the spike's was 0.85 throughout), and the stops' widths
   follow the voice. Measured under Node as the share of the band's change of colour that happens in
   its steepest fifth: 27.6% at saturation 60 and 28.0% at 100, against 31.7% with the spike's blend
   and 82.5% for stripes. A modest change: the spike's bow was already one blended spectrum by this
   measure; what read as flag-like at 100 was its vividness, which is the setting's point.
4. **The coins** (tiny, some copper or silver, tinted inside the bow). Larger (radius 0.044, the
   spike's 0.036; fewer in the heap, 48), their shades held to gold (0.95 to 1.05 of the gold, the
   spike's 0.86 to 1.14, the dark rim less), the reflections less bright (0.95, the spike's 1.25)
   over a little gold of their own, the colours pooled on them at half the spike's, and the veil
   ending just over the pot's mouth when the foot is in it (3.8 s after a thump, the heap's coins
   change by 0.2 in dE on the mean when the veil is hidden). At the knock the gold lights from
   within (the heap's coins 1.70 times as bright at 2.95 s as at 2.55 s, and 1.21 times as bright as
   drawn again with the pot's glow and light put out) and the bow's colours pool on it (3.8 s after a
   thump they move the heap's coins' colours 11.5 in dE on the mean, drawn again without the pool).
   Lying coins lean their faces toward the camera, and come to rest on the solid turf (on the small
   page a third of them came to rest on its feathered rim or the bare page past it). Measured at
   each drawn coin's middle on the canvas (gold: hue 30 to 58, saturation over 0.35, lightness 0.3
   to 0.92): the heap's 96% gold 3.8 s after a thump and 98% while talking, all 68 drawn then (the
   spilled ones in the clover too) 84%.
   A break that varied the coins' shades as the spike's did was not caught by this measure (the
   plan's "Breaking it on purpose"); the heap was looked at in a crop instead.
5. **The clover** (low-poly in closeup, the dozing sprig a dark bow-tie). A finer leaflet (5 rings
   of 19 points, the spike's 4 of 13), and a folded leaflet's underside lit through (pale, as a leaf
   against the light). Measured: the dozing carpet's luminance 0.89 of the awake one's (the check asks
   0.75 at the least). No leaflet folds faster than 0.75 a second, and the mic going off after a
   pause (Idle animation on) folds nothing at once: the quiet the clover has had is carried across to
   idle's shorter wait. Not looked at in a closeup still; OBS is the owner's.
6. **The four-leaf and the darkening stones** (closeups only). The luck sprig is 1.5 times a plant's
   size (2.2 on the small page), rises 0.12 (0.19), with a rim 1.7 times as bright as the spike's
   and a soft warm halo that rises once. Measured on the canvas 3.8 s after a thump, drawn again
   with the halos, the coins and the pot hidden: its gold rim's bright pixels, in a disc of the
   sprig's own size, span 26 px on the 1920 page and 19 on the small one, and its halo adds 10.1 to
   the luminance round it (0 to 255). The squall soaks each stone as its front passes (to 0.95) and
   wet stone is darker (#3c3c3a toward 0.42 of the dry): the wall's luminance 0.75 s after the knock
   is 0.35 of what it is dry.
7. **The squall's sheet past the turf's left end.** Every streak fades out past the strip's ends, in
   its own shader, along its length. Measured: at most 3 pixels lit past the turf's left end through
   the squall and the downpour (0 in the quiet drizzle).
8. **Pitch** (a modest height difference). The crown follows the pitch more steeply in a voice's
   range: 1.7 at a pitch of 0.575, 2.0 higher for each whole of pitch, held to 1.2 to 2.3 (our call:
   the brief says 1.3 to 2.1). The recorded 150 Hz and 220 Hz voices (tools/input-replay.mjs's), 11 s
   in: crowns 1.38 and 2.06 over the turf, 108 px apart on the 1920 canvas, led by orange (stop 1.41)
   and green (4.12). The spike's rule put the made-up voices' crowns at 1.63 and 1.90.
9. **The ghost bow:** 0.1 (the owner's ruling); measured 0.10 sixteen seconds into silence. And drawn
   fainter, not only weaker: the veil's alpha grows as the square root of the strength, so a 0.1 ghost
   through the built veil was drawn as visibly as the spike's 0.15 (each stop's mean dE 12.5 and 8.9
   from a dark and a light grey, measured the same way, against the spike's 12.9 to 13.4 and 8.1 to
   8.5). In
   silence the veil is 0.6 of what the same strength gets in talk (`LOOK.ghostVeil`, the share rising
   to the whole by quiet talk): measured 9.0 and 5.9, about the owner's ruling put on the spike's
   look (9.7 to 10.0 and 5.9 to 6.2). A mic's noise floor up to a level of 0.06 holds it at 0.1. The
   owner's look in OBS decides it.
10. **Nothing seen in motion.** The run down the right leg is wider (0.07 of the bow, the spike's
    0.05) and twice as bright at its height (the spike's 1.3 times): through loud talk the leg's
    light at a run's height is 1.43 times its rest (12 runs in 8 s), while the light pulses at most
    twice in any second over the pot and over the bow (2 and 0 through loud talk; 2, 1 and 1 over
    the pot, the bow and the whole canvas through a thump: the pot's 2 counted at rises of 0.01, 1
    at 0.015, so a third would have to be about 1.5 times as large to count), WCAG's general flashes
    1 and red 0, counted from every rendered frame. Why the pot can sit at two: through loud talk its
    pulses are the runs reaching the foot (each 0.35 to 0.37 s after one starts), and the runs are at
    least 0.55 s apart, so a third cannot come in a second; through the thump the two come as the gold
    spills (3.9 and 4.35 s). A thump in music drains the bow, the secondary and the dark band between
    them together (drawn without the rain, each thins by at most 0.02 a frame, all gone by 0.55 s).
    The small details are drawn, each measured by drawing the frame again without it: the splash
    crowns over the coping (173 pixels in talk), a heap coin's rim glint (32 pixels round it), the
    dewbow (15 pixels by the foot as its 45 plants twinkle), the steam as the shower passes (1058
    pixels from 0.14 to 0.5 over the coping), the veil's rain hatch (its coverage along the band's
    middle moving 6.9 of 255 from one pixel to the next). Strips of frames through a run and through
    the thump were looked at in the build's scratch stills, not in OBS: that look is the owner's.

## Departures from the brief

- The module is `overlay/shamrocks.js` and its global `TimbreShamrocks` (the build's naming), not
  `overlay/st-patrick.js` and `TimbreStPatrick`.
- The ghost bow is 0.1, not 0.15 (the owner's ruling).
- The crown runs 1.2 to 2.3, steeper in a voice's range, not 1.3 to 2.1 (weak point 8).
- On the small page the frame is 6.6 by 3.45, not 3.3, so the spilled coins and the strip's front
  keep off the canvas's foot at the camera's furthest drift; there the coins spill more to the sides
  than to the front and not so far, and a sinking coin shrinks into the clover. The band is 2.1
  times as wide there, not 1.6, and a stop is 5.1 px, not 10 (weak point 2).
- The wall wets at 0.035 a second under the loud shower's rain and dries at 0.01, not 0.15 and 0.03:
  at the brief's rates ten seconds of talk soaked every stone, so a minute of talk looked no
  different from the first seconds, which the brief asks for (our call).
- The veil's tint is its own colour for each stop, not the bow's light made fuller (weak point 1),
  and the glow is 0.08, not the spike's 0.12.
- The rain's density follows the kit's burst, as the spike's does: with a beat on most syllables the
  burst stays near 1, so ordinary talk is about 440 to 470 streaks, not the brief's 150 (measured
  under Node and in the render suite, 469 at a syllable each 0.3 s).
- Four hidden four-leaf plants at Shamrock density 100, not about five (one in each 300 of the
  carpet as it grows in, which gives the brief's 2 at 50).
- The veil's alpha is up to 0.55 in the band and about 0.73 along its inner and outer edges (the
  darker edge raises it by up to a third there, where the bow is strong), against the brief's 0.4 at
  most (our call, for the light backdrop: weak point 1). The brief calls the veil's alpha the knife
  edge; the owner's look in OBS judges it.
- The secondary bow stands at 1.27 times the radius or further out, and is 0.85 as wide as the first
  (the brief: 1.27, its width not given), so that the darker band between them always shows: this
  band is far wider than a real bow's, and at 1.27 the two bands touched or overlapped in every state
  measured. On the small page it is left out, not halved, and the dark band with it: a band 2.1 times
  as wide leaves no room for it below the rain's top (our call).
- The bow drains away to nothing under the squall, by 0.55 s, not to its ghost: a ghost left standing
  would have to vanish in one frame when the foot is moved onto the pot.
- A level up to 0.06 is silence to the bow (the brief's bow grows from any level), so a mic's noise
  floor does not lift the ghost (our call).
- On the small page the right foot stands 0.2 further right than on the 1920 page (the spike's 0.12),
  so that its middle stays just off the pot as the camera drifts at Camera drift 50 (our call).
- Past Camera drift 50 the right foot stands further right, 0.04 at Camera drift 100 (none at 50 or
  under, so the default look is the spike's), so that at the camera's furthest swing its middle stays
  off the pot too: at Camera drift 100 it went 3.8 px behind the pot's outline on the 1920 page about
  15% of the time (our call, after the owner's ruling that it stands just off the pot).
- With Idle animation on, the clover starts to fold 1 s behind each light shower, not after 6 s of
  quiet: the 9 s cycle leaves under 5 s of quiet, so it never dozed (our call). The quiet the clover
  has had is carried across when the mic goes off or comes back, and no leaflet folds faster than
  0.75 a second, so neither the switch nor anything else folds it at once (our call).
- The dewbow is a twinkling bead's whole glint in one of the bow's colours, not only its highlight's:
  the highlight is under a pixel on the 1920 page (our call).
- As spiked: the luck sprig turns toward the viewer rather than up to the sun (from this camera,
  turned up it is edge-on); the redrawn bow fades in behind a soft bright head; the wall's shadow on
  the turf cannot be seen from this camera, so the sunbreak shows in the stones' gleam and the warm
  band.

## Left alone, and known

- **Not seen in OBS.** Every figure here is from headless Chromium; the motion (the run, the
  patter, the squall's sweep, the coins rolling) was looked at only in scratch stills.
- **The fogbow over a light page** is faint in its middle stops (dE 6 to 7 from the grey at Rainbow
  saturation 0 in the scratch stills; the check asks only that every stop be darker than the page),
  as the brief's "rain a little darker than white" asks.
- **The ghost bow over a light page** is faint too (each stop 5.9 in dE from the light grey on the
  mean), as a ghost.
- **The bow's right foot and the pot.** Its middle clears the pot's drawn outline by 7.0 px with the
  camera at rest on the 1920 page (4.3 on the small one), by at least 1.5 (2.0) as it drifts at
  Camera drift 50, and by at least 1.6 (1.4) at the furthest swing of every Camera drift up to 100,
  where it stands further right (14.0 px off the pot at rest at 100). Near the foot the band's inner
  half passes behind the pot at every drift, as spiked.
- **The pot's light pulses at two in a second** through loud talk and through a thump (counted at
  rises of 0.01): through loud talk they are the runs reaching the foot, which are at least 0.55 s
  apart, so a third cannot come; through the thump the two come as the gold spills, and only one of
  them counts at rises of 0.015.
- **The dewbow is small:** with 45 plants by the foot twinkling at once it changes about 15 pixels on
  the 1920 canvas; on the small page a bead is under a pixel.
- **The shower in steady talk** is nearer a loud phrase's than a quiet one's (above).
- **A dry wall in a loud phrase** is near white under the key at 1.6 (seen in frames through loud
  talk); the slower wetting keeps it dry for longer than the spike's rates did.
- **The small page's stops** are 5.1 px, not 10 (above).
- **The single points down the right leg** flicker as streaks cross them (6 to 8 pulses in a second at
  a single pixel); over the pot, the bow and the whole canvas the light pulses at most twice a second.
- **Pitch's known limits** are Valentine's (music within about 21 dB under the voice drags it down;
  a held hum; endless talk with no pause), as the brief says.
