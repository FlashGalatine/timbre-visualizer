# Halloween, as three jack-o'-lanterns and their bats

Date: 2026-11-30. Effect id: `halloween-jack` (unchanged). One of the eighteen seasonal
scenes that are being rebuilt as floating 3D scenes on the scene kit.

A throwaway spike was shown in the gallery (talking, a thump with the candles out and the
bats scattered, the relighting, music, idle), and the owner said "Build it". This is what the
spike showed, built to the standard of the Christmas tree. Where the spike said nothing, the
choices are ours, and are marked "our call, not the owner's".

## What it replaces

A flat pumpkin of five ellipses over a purple sky with a moon: its eyes glowed with a candle
flicker, its mouth opened with the loudness, bass beats sent flat bats across, and long quiet
stretches let a spider down on a thread. It kept its own Halloween colours and did not follow
the palette. Settings: `faceExpression`, `batCount`, `spiderChance`.

## What it is

Three jack-o'-lanterns stand in the dark: a big one in the middle and a small one a little in
front on each side. Each is a squat, boxy pumpkin with fourteen fat lobes, a stem, and a face
of its own cut through its shell: the big one grins, with a star cut on each side; the left
one is round-faced; the right one is sly. A real candle burns inside each, so each throws its
own face onto the ground as light. Bats circle them.

Everything is solid but the light: the candlelight on the ground, the glow of the flames, the
big candle's bloom and the smoke are added light, so the scene shows over a bright game as
well as a dark one.

## What the sound does

- **The big candle hears the voice** (the kit's `audio.flame`): it flares with each
  syllable, its face glows brighter and the light it throws on the ground grows.
- **The small candles hear the two ends of the sound.** The left one burns with the low end
  and the right one with the high end, so music makes the three flicker apart. They read the
  sampler's wide bands (`micBands`), times Gain, not the old 750 Hz slices: the left hears
  1.3 of `bass`; the right hears 0.4 of `mid` and twice `treble`, because a voice has little
  above 3.77 kHz and the right lantern should live under speech too (our call, not the
  owner's; the numbers and why are in the plan).
- **A beat flares all three**, and **a candle never goes fully dark while it is lit**: a
  steady ember (0.2 of its light) with a flicker.
- **Bats circle the lanterns**, more of them the louder the voice and after beats, and cross
  the light, throwing shadows. They fly round faster with the voice and a beat.
- **A thump blows the candles out.** A hard peak of the mic (the shatter machine, as the tree
  and the other thump scenes hear it) puts all three out: smoke rises from each lantern and
  every bat bolts outward and upward, and more of them come out. The candles stay out until
  the level has been calm for Relight seconds, the machine's own rule: a peak meanwhile
  starts the wait again, and a peak while the candles are catching blows them out again.
  After the wait the candles catch, each with a flare: the big one at once, the left 0.55
  seconds later and the right 0.95 seconds later. The bats' fright passes and they settle
  back.
- **The camera sways slowly.**

With the mic off and Idle animation on, the kit's slow swell stands in for the voice (the big
candle breathes), the two small candles take turns with a swell of their own, the bats circle,
and nothing blows the candles out. With the mic and Idle animation both off nothing moves: the
candles stop flickering and the bats hang where they are; the camera goes on, as in every
scene.

## Colours

The pumpkins are orange, the candlelight warm and the bats dark violet (blue-lit by the moon),
whatever the palette: the old effect did not follow the palette either (our call to keep it
so, as the brief asked).

## Settings

| Setting | Range, default | What it does |
| --- | --- | --- |
| `batCount` | 0 to 100, 50 | How many bats there are at most: 8 at 0, 20 at 50, 32 at 100. Kept, with any saved value. |
| `candleGlow` | 0 to 100, 50 | How far the sound swings the candles: not at all at 0 (an ember with a flicker), twice as far at 100 (the most of the sound a candle shows is 1.5 of a full voice), as the tree's Star glow. New. |
| `blowOutSensitivity` | 0 to 100, 50 | How hard a peak must be to blow the candles out, by DNA's rule; never at 0. New. |
| `relightSeconds` | 0 to 10, 3 | The calm wait before the candles catch again (at least 0.3 s, the machine's least). New. |
| `cameraDrift` | 0 to 100, 50 | How far the camera sways: 0.2 radians each way at 50. New. |

`faceExpression` and `spiderChance` are retired: a saved value of either is dropped when the
config is read. The shared Scene placement sliders apply.

## How it is made

`overlay/halloween.js` is `globalThis.TimbreHalloween`, in the manner of `christmas-tree.js`:
everything but `definition()` is arithmetic that runs under Node, and the factory file is the
kit's one line. The three overlay pages load it after `helix.js` (the shatter machine), before
the factories. The effect joins `VIZ_USES_3D` and is the last of `VIZ_SCENES`; its place in
`ACTIVE_VIZ_NAMES` and its name are unchanged.

- **The lanterns' shape** is arithmetic: `skinPoint` moves a point of three.js's sphere to the
  spike's pumpkin (squat, fourteen lobes, sharp creases, dented round the stem). A lantern is
  three skins of that shape: the orange shell, the flesh inside it with the same cut (so the
  cut has a thickness), and a glowing inside. The faces are polygons (`faceHoles`), drawn on a
  map of the shell laid out flat: one map cuts the shell (an `alphaMap` with `alphaTest`, which
  the kit's shadow guard keeps, so that each candle's shadow has the face's holes in it) and a
  blurred one makes the cut's edge glow.
- **The night's state** (`createNight`) is stepped at 1/60 s, a step due at its half and at
  most six a frame, like the tree: each candle's level, how lit it is, its wait and its flare;
  the bats' fright; each bat's place round its round, its wing beat and how far out it is; and
  every wisp of smoke. It takes no numbers from `Math.random`: the bats are made from a seed and
  each thump draws its smoke from a generator seeded by its count, so the render checks can make
  the night again frame for frame.
- **What is drawn** (`dress`) is arithmetic too: each candle's light and everything it drives,
  each bat's place, heading, wing swing and size, each wisp's place, size, stretch, lean and
  strength.
- **The scene** builds the solids with three.js's own lit materials and one small shader of its
  own, for the smoke.

## Decisions that were ours, not the owner's

- The id stays `halloween-jack` and the display name is unchanged; the module is
  `overlay/halloween.js` as `TimbreHalloween`.
- The settings above, in that order; Bat count's new meaning (8 to 32 at most); Face expression
  and Spider chance retired.
- The small lanterns' mixes of the wide bands (above, and in the plan).
- The thump keeps the shatter machine's own calm-wait rule, as the other thump scenes do.
- The bats keep inside the frame with a margin, at rest and scattered, wherever the camera
  sways (below): at every Scene Size from 40 to 100 they are inside the picture. Above 100 the
  frame itself is larger than the canvas by design, so nothing can be promised there.
- Everything random comes from seeded generators; with the mic and Idle animation off the
  picture holds still.
- The palette does not recolour the scene, as before.
- The smoke is added light, drawn as soft wavering wisps rather than round glows.

## What differs from the spike as the owner saw it

- **The bats keep inside the picture.** In the spike they flew out to the sides and off the
  top of the canvas (a still shows one cut off by the top), and absent bats waited far off the
  canvas and flew in. Here each bat flies a flatter oval (at most 2.2 wide, 2.64 in a fright),
  lower (0.9 to 1.75, 0.3 higher in a fright), a little further back, and comes out of the dark
  where it is by growing from nothing. A bat whose oval would take it through a lantern rises
  clear over it. Measured under Node, with every bat's wings at their widest and the camera at
  its furthest sway, the furthest a bat reaches is 0.93 of the way to an edge.
- **The bats are smaller**: a wing 0.3 to 0.5 long (the spike's 0.46 to 0.76), and they do
  not come as near the camera, so none fills a corner of the picture as one did in the spike.
- **The camera sways less**: 0.2 radians each way at Camera drift 50 (the spike's 0.3), so that
  at Camera drift 100 the bats still have room; it sways on the page's clock, as the tree's
  does, not on the scene's.
- **The smoke** is wisps (soft wavering streaks that lean as they sway and grow as they rise),
  six to a lantern, starting one after another, instead of four round glows.
- **The bats bolt rather than jump.** Where a bat flies follows the fright at 8 a second (most of
  the way in a quarter of a second), while how fast it flies and how many come out answer the
  fright at once; in the spike every bat leapt to its frightened place in one frame.
- **A bat's two wings are lit alike.** The spike drew the left wing as a mirror by a negative
  scale, which three shades as the wing's underside, so every left wing was dark under the moon;
  here the left wing is the right one turned half round the body.
- **No bright rim round each lantern's foot.** The spike's candles had a shadow bias of 0.066
  units (three takes a point light's bias as a share of its reach), which let the candlelight
  out onto the ground under each lantern's belly; with a bias of a hundredth of a unit the rim is
  gone and each face's light on the ground is as it was.
- The spike re-blew nothing when a peak came while the candles were catching; here such a peak
  blows them out again, so the candles stay out until the level has been calm for the whole
  wait.

## Left alone, and known

- The kit's warm afterglow leaves a reddish trail under each rising wisp of smoke and behind a
  fast bat, as it did in the spike.
- **Each candle lights the other lanterns as if its own shell were open**, for the shells do not
  receive shadows: the small lanterns' inner sides brighten with the big candle, though the big
  lantern's shell is between them. Left as it is, for the owner to rule on. Fixing it means
  `receiveShadow` on the shells, which needs the small shadow bias the candles now have, would
  throw the big lantern's side stars onto the small lanterns as light, and costs a lookup of all
  three candles' shadow maps for every pixel of every shell.
- The bats are lit blue by the moonlight, as in the spike.
- A second blow-out while the last smoke is still rising starts no new smoke from that lantern.
- With the mic and Idle animation off, the kit's afterglow of the last bright moment takes a
  second or two to fade before the picture is still.
- Three shadow-casting candles are the most any scene has; measured on the 16:9 page a frame
  costs about 1.2 times the Christmas tree's, so all three keep their shadows. Each candle's
  shadow map is a cube of six faces, 1024 square for the big candle and 512 for each small one,
  which three lays out on one sheet four faces by two: 4096 by 2048 and 2048 by 1024. With four
  bytes of colour and four of depth to a texel that is about 64 MiB for the big candle and 16 MiB
  for each small one, 96 MiB in all (worked out from how three allocates them, not measured; the
  Christmas tree's star alone takes as much as the big candle).
