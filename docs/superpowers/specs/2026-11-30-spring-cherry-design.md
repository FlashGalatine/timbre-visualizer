# Spring, as a cherry tree in the spring breeze

Date: 2026-11-30. Effect id: `spring-blossoms` (unchanged). One of the eighteen seasonal
scenes that are being rebuilt as floating 3D scenes on the scene kit.

A throwaway spike was shown in the gallery (silence, talking, a gust part-way across, music, a
thump with the tree stripped and the petals whirling, the re-blossoming, and a small box), and
the owner said "Build it". The owner was also told that five things did not look right yet: a
gust could not be seen crossing the tree, petals vanished in mid-air, petals turned to a haze in
a small box, the blossom read as balls of cotton wool, and the shadow in full bloom was one
solid mass. This is what the spike showed, built to the standard of the Halloween lanterns, with
those five worked on. Where the spike and the owner said nothing, the choices are ours, and are
marked "our call, not the owner's".

## What it replaces

Soft pink and white petals (and the odd pale green leaf) drawn flat on the 2D canvas, coming in
from the right and drifting down to the left. The low end of the sound blew them faster, the
middle and the low end made more of them, and the high end made single petals sparkle. It read
the old 750 Hz slices. It kept its own spring colours and did not follow the palette. Settings:
`petalDensity`, `windStrength`.

## What it is

A cherry tree in full blossom stands on a floating grassy mound. Its trunk, four limbs, eight
main boughs, their branches and twigs are grown in code from a seed, in solid dark bark; clusters
of blossom in pinks and whites sit along the boughs, branches and twigs. A low warm sun behind
the tree and to the windward side throws the tree's moving shadow forward over the mound and the
unseen ground. Petals blow off, tumble downwind, settle on the mound and are lifted off again.

Everything is solid but the light: the sunlight on the unseen ground is added light, so the scene
shows over a bright game as well as a dark one.

## What the sound does

- **The voice is a wind from the left.** A steady breeze builds while you talk (the kit's
  `audio.flame`, followed slowly). Each syllable is a gust that crosses the canopy from left to
  right in a second: the scene remembers the voice for a second and a half, and each piece of
  the tree hears it as long ago as the gust takes to reach it. A beat (`audio.kick`) is a sharper
  puff in the same gust. Every piece of the tree bends on a damped spring, more the further out
  it is; a gust also combs each cluster of blossom downwind and turns its pale, sunlit side to
  the eye, but only by as much as the gust blows over the steady breeze, so that steady music
  does not turn the whole canopy white.
- **Petals come off at the gust's leading edge**, more the louder the voice, tumble downwind,
  and settle on the mound (a capped number; the oldest sink away into the grass) or on the
  unseen ground just past it. A later gust lifts petals lying on the mound off again. In silence
  the tree sways slowly and the odd petal falls.
- **The spectrum is in the boughs.** Each of the eight main boughs listens to one of the eight
  runs of the log bands: three bands each from 84 Hz (the lowest bough) to 4.4 kHz (the highest), where a speaking voice is; its blossom swells and
  glows while its band sounds.
- **A thump is a great gust.** A hard peak of the mic (the shatter machine, as the tree and the
  other thump scenes hear it) whips the tree downwind and strips every blossom, from the windward
  side to the lee in a third of a second, into a tilted ring of petals circling the bare tree. A
  peak during the wait spins the ring up again. The tree stays bare until the level has been calm
  for Rebloom seconds, the machine's own rule: a peak meanwhile starts the wait again. Then the
  ring lets go downwind and the tree blossoms again over about three and a half seconds, the low boughs
  first and each from the trunk outward. A peak while it blossoms again strips it again.
- **The camera sways slowly.**

With the mic off and Idle animation on, the kit's slow swell stands in for the voice (a breeze
and gusts), the boughs swell in turn, and nothing strips the tree. With the mic and Idle
animation both off nothing moves and the picture holds still; the camera goes on, as in every
scene.

## Colours

The bark is dark, the blossom pink and white, the grass green and the sunlight warm, whatever the
palette: the old effect did not follow the palette either (our call to keep it so).

## Settings

| Setting | Range, default | What it does |
| --- | --- | --- |
| `petalDensity` | 0 to 100, 50 | How many petals the wind takes and how many may be in the air and on the mound: none at 0, twice as many at 100; the ring a thump makes is half as many at 0 and half as many again at 100. Kept, with any saved value. |
| `windStrength` | 0 to 100, 50 | How far the sound bends the tree and carries the petals: none at 0 (the tree only sways in its idle air and petals fall straight), twice as far at 100. Kept, with any saved value. |
| `gustSensitivity` | 0 to 100, 50 | How hard a peak must be to be a great gust, by DNA's rule; never at 0. New. |
| `rebloomSeconds` | 0 to 10, 3 | The calm wait before the tree blossoms again (at least 0.3 s, the machine's least). New. |
| `cameraDrift` | 0 to 100, 50 | How far the camera sways: 0.1 radians each way at 50. New. |

An old saved config (only the two kept keys) is read as the new set with the new defaults. The
shared Scene placement sliders apply.

## How it is made

`overlay/spring.js` is `globalThis.TimbreSpring`, in the manner of `halloween.js`: everything but
`definition()` is arithmetic that runs under Node, and the factory file is the kit's one line. The
three overlay pages load it after `scene-kit.js` and `helix.js` (the shatter machine), before the
factories. The effect joins `VIZ_USES_3D` and is the last of `VIZ_SCENES`; its place in
`ACTIVE_VIZ_NAMES` and its name are unchanged.

- **The tree** is grown once from a seed (`growTree`): every piece's place, direction, length,
  radius and rest turn, the axis it bends about, and every cluster of blossom. Its pose is
  worked out in the module (quaternions, each piece in its parent's frame), not by a three.js
  hierarchy, so that where everything is drawn can be checked under Node.
- **The day's state** (`createDay`) is stepped at 1/60 s, a step due at its half and at most six a
  frame, like the night and the tree: the voice's history, the breeze, the bands, the blast of a
  thump, each piece's bend and its speed, each cluster's bloom and its wait, and every petal. It
  takes no numbers from `Math.random`: it has a generator of its own, seeded, kept as a number in
  the state, so the render checks can make the day again frame for frame.
- **What is drawn** (`dress`) is arithmetic too: the instance matrix of every piece, every cluster
  and every petal, each cluster's colour and glow.
- **The scene** builds the solids with three.js's own lit materials, the blossom and the petals
  with a small addition of their own to the standard shader (a band's glow, the sun's flash, and
  light through a petal). The sun is a spot light marked a practical, with a shadow map.

## Decisions that were ours, not the owner's

- The id stays `spring-blossoms` and the display name is unchanged; the module is
  `overlay/spring.js` as `TimbreSpring`; the factory is the kit's one line.
- The settings above, in that order: Petal density and Wind strength kept, Gust sensitivity,
  Rebloom seconds (at most 10) and Camera drift new.
- The wind follows the kit's `audio.flame` through a history, and a beat is a sharper puff in it;
  the eight boughs read runs of three log bands from 84 Hz to 4.4 kHz (the coordinator's call in the review, not the owner's; first built on the eight lowest bands, 60 to 226 Hz), times Gain, with the idle swell in turn when
  the mic is off and Idle animation is on. `spring-blossoms` no longer reads `slices`.
- The thump keeps the machine's own rule (bare until the level has been calm for Rebloom
  seconds), as the other thump scenes do.
- Everything random comes from seeded generators; with the mic and Idle animation off the picture
  holds still.
- The palette does not recolour the scene, as before.

## What differs from the spike as the owner saw it

The five things the owner was told did not look right yet:

1. **A gust can be seen crossing the tree.** The gust over the steady breeze turns a cluster's
   pale, sunlit side to the eye three times over (the spike's 2.4) and combs it 0.25 downwind; the
   tree bends with it. Half a second after a syllable began, the windward half of the canopy is
   pale and bent and the lee half is not yet (a render check compares the windward third of the
   canopy with the lee third, and the gust's place across the canopy in numbers). Steady music
   does not turn the canopy white: only the gust over the breeze flashes.
2. **No petal vanishes in the air.** The spike shrank petals away as they neared the lee edge of
   the box and made one that came down off the mound sink in 0.45 s. Here the wind on a petal dies
   in the lee of the tree (by x = 2.4) where the air takes it down, so every petal settles on the
   mound's lee side or on the unseen ground just past it; a petal goes only by sinking where it
   lies, over 1.2 s (on the mound when more lie there than Petal density allows, the oldest first;
   past the mound after lying 3 s). Petals keep inside a room the picture always shows, on the
   16:9, 4:3 and small pages with the camera swaying its furthest, and one the ring lets go beyond
   it is brought back softly. Checked under Node and in the render suite, frame by frame: a petal's
   drawn size only ever shrinks as fast as it sinks.
3. **Petals stay legible in a small box.** A petal is drawn at least six pixels long on the screen,
   from the canvas's height on the screen (so a 1920 page shrunk into a 432-wide source counts as
   140 pixels tall, and the 300x220 page as 130): about 0.2 units there, against the spike's 0.115.
4. **The blossom reads more as cherry blossom.** 344 smaller clusters (the spike's 248), four to a
   twig, so that there are gaps between them; each cluster is a lumpy bunch of seven balls (the
   spike's one ball with a ripple); each ball's map carries eight large five-petalled flowers, white
   to pale pink with notched petals, deep pink eyes and stamens, on a paler pink (the spike's 900
   small flowers were finer than a pixel and read as a speckle). What it cost: about 152,000
   vertices for the blossom against the spike's 97,000, drawn twice (for the picture and the
   shadow); measured on the 16:9 page a whole frame costs about 1.03 to 1.06 times the Christmas
   tree's.
5. **Some light comes through the canopy's shadow.** The blossom's shadow is drawn through dapples
   with holes in them (its own shadow material with an alpha map). It shows at the shadow's thinner
   edges and on the ground past the mound; where three or more clusters overlap the shadow is still
   solid. It costs a texture lookup in the shadow pass.

Also different:

- **The wind follows the kit's voice** (`audio.flame`) through a history of the day's own steps,
  and a beat is a puff in it, taken up over a few steps; the spike followed the raw level.
- **The boughs read runs of three log bands through `loudness`**, from 84 Hz to 4.4 kHz; the spike read the eight lowest bands by
  position.
- **Nothing jumps at a thump.** The spike gave every piece a kick in speed and stripped every
  cluster at once. Here the blast rises toward what the thump asked for (a seventh of it in the
  first step), the great gust strips the canopy from the windward side to the lee in a third of a
  second, each cluster easing out over 0.35 s, and the ring's pull on a petal comes in over 0.4 s;
  a peak while bare spins the ring up over a few steps. Under Node no petal, cluster or piece moves
  more in the step of a thump, a peak, or the end of the wait than 1.5 times the most it moves in
  any other step of a busy day.
- **The ring follows Petal density**: 200, 400 or 600 petals, against the spike's 360 always.
- **The tree bends a fifth less**, petals fall faster (0.3 to 0.65 a second) and the gust carries
  and lifts them less (so they settle on the mound), and the wind on a petal is its own share (0.35
  to 1.25 of it).
- **The mound casts a shadow** as well as taking one.
- **The re-blossoming** begins 0.15 s after the wait, 0.25 s later for each band up and 0.5 s for
  how far out a cluster is, and opens at 4 a second: all open about three and a half seconds after
  the wait.
- **The frame is lower and taller** (4.5 high round 1.3 up, the spike's 4.3 round 1.45), so that
  petals lying at the front of the mound keep clear of the bottom edge; the camera sways on the
  page's clock, 0.1 radians each way at Camera drift 50.

## Left alone, and known

- Petals gather on the lee half of the mound and just past it, since every petal drifts that way;
  in long talking a stream of them falls from the lee end of the canopy.
- The dappled shadow lets light through only where the canopy is thin; its middle is still one
  mass.
- A petal lying on the unseen ground past the mound lies on nothing that is drawn but the sunlight.
- The pool of petals is shared: at Petal density 100, with the air already full, a thump's ring can
  have fewer than its 600 (484 measured in the render suite's busiest day).
- The shadow bias is the spike's: measured, the trunk's shadow reaches its foot at every bias
  tried, and a smaller bias draws a dark line of the mound's own shadow along its rim.
- With the mic and Idle animation off, the kit's afterglow of the last bright moment takes a second
  or two to fade before the picture is still.
