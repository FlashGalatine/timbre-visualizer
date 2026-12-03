# Autumn, as a fairy ring of toadstools

Date: 2026-12-01. Effect id: `autumn-leaves` (unchanged). One of the eighteen seasonal scenes that
are being rebuilt as floating 3D scenes on the scene kit.

A throwaway spike was shown in the gallery: a fairy ring of toadstools on a clearing of forest
floor (silence, talking, the two recorded voices, a loud phrase, music, a thump with the spores
puffing and the ring ducking, the leaves whirling, the ring ducked and rising again, a light
backdrop and a small box). The owner said "Build it". Ten things about the spike were named as not
good enough yet: it read as a row, not a ring; its beams, motes and spores vanished on a light
backdrop; its ends were unbalanced (a big cep at the left, a thin, tiny right end, small ones
gone when ducked); its duck was too quick; its shapes were plain; the leaves lying on the litter
blended into its busy picture; on a small box the falling leaves were specks and the maples read
as stars; caps that collected leaves kept them until the next rise; the thump's whirl reached the
top of the drawing area; and a voiced toadstool did not read at a glance. This is the spike, built
to the standard of the Summer sea and the Spring cherry tree, with those ten worked on. Where the
spike, the owner and the brief said nothing, the choices are ours, and are marked "our call, not
the owner's".

## What it replaces

A wind tunnel of leaves on the 2D canvas: maple and oak leaves in Autumn Leaves' own reds,
oranges and golds flying toward the camera, the bass turning a vortex round the middle and a gust
outward, the treble spinning the leaves so they flipped and caught the light. It read the old 750
Hz slices (their bass and treble). Settings: `leafDensity`, `vortexStrength`.

## What it is

An oval clearing of forest floor floating in the box: dark loam and old brown leaves, moss, twigs
and needles, brighter leaves toward its edge, its rim fading softly away; a fairy ring on it, a
band of darker, lusher grass. A low warm shaft of light falls on it from the back left through
unseen trees, so the floor is dappled and the dapple drifts as the canopy sways; a few golden
beams of it and motes of dust drift in it. Eight voices of toadstools stand round the back and
sides of the ring, left (low) to right (high): a fat cep, a fly agaric, a cep, a fly agaric, two
bell caps, a fly agaric, three bell caps and three bonnets, the clumps moving as one voice; seven
small buttons in five clumps close the ring's front. Leaves fall through the light all the while.

## What the sound does

- **The toadstools are the voice.** Each voice hears one run of three log bands, the left one 84
  to 137 Hz and the right one 2.7 to 4.4 kHz, as Summer's bands of depth and Spring's boughs do,
  through Summer's ear: each band against its own running average and spread, what all eight
  share taken out, so the shape of the moment makes some toadstools stand taller than others; and
  the voice's own colour beside it, so a voice with little below its pitch keeps the left
  toadstool low and a deep voice or music raises it. Gain does not change the pattern. The level
  and each syllable raise the whole ring.
- **A voiced toadstool** rises on its stem (0.4 of its growth), swells its cap, tips it back (0.38
  radians for its growth, the stem leaning back too) so its gills face the camera, and its gills
  glow, lighting the litter at its foot. The buttons at the front hear the level gently.
- **The air** turns round the ring (Autumn Leaves' vortex), faster for the level and the bass and
  for Vortex strength; more leaves fall the louder the voice; the treble flips them and sets the
  motes twinkling.
- **A thump** (the shatter machine, as every thump scene hears it): every standing cap squashes
  as it puffs a cloud of spores from under it and round its rim, which billows out and up (out and
  down from a cap high in the view, with little room over it, and part of it down from one with a
  little more, so every puff has height), drifts round with the air and thins
  away (when the pool of spores is short, as on a second peak soon after, every standing cap puffs
  the same share of what it asks); each toadstool sinks into the litter over 0.8 s, staggered round the ring, until only the
  top of its cap shows; the gust lifts the lying leaves into a whirl round the ring, shaped under
  the top of the view, which slows and lets them go. A peak while the ring is down ducks it again
  from wherever it is. The whirl's hold and fall are fitted inside the calm wait (Regrow seconds,
  the machine's own rule, at least 0.3 s), shortened in proportion when it is shorter than 4.2 s,
  and follow the setting as it is moved. As the calm wait ends (once the whirl is under 0.06 and no
  leaf still whirls, never sooner than 1.5 s after the thump; a whirl still up then is brought down
  at its quickest, so the ring never rises through it) the
  toadstools push back up round the ring from the left, each over 0.9 s, their caps wobbling as
  they reach the top and shedding the leaves that came down on them. So the ring starts to rise
  Regrow seconds after the thump at every setting, later for every step of the slider: 1.5 s at
  1.5 or less, 3.05 s at 3, 10.03 s at 10.
- **The camera drifts slowly** round the frame's middle.

With the mic off and Idle animation on the voices rise in turn round the ring, leaves fall and the
motes twinkle a little; nothing puffs. With the mic and Idle animation both off, nothing moves,
not even the camera.

## Colours

Its own, as the old effect's were: the palette does not recolour it. Leaves in Autumn Leaves' own
eight colours. Caps (linear): cep top `0.30, 0.14, 0.055` to its rim; fly agaric red `0.8,
0.13, 0.03` at its middle to `0.9, 0.24, 0.045` at its rim (little deeper at the middle, so a
ducked cap, which shows only its middle, is the same red as a standing one) with white warts; bell caps tan; bonnets grey; buttons pale tan. The gills' glow:
yellow-green for the ceps, warm gold for the agarics, bells and buttons, green (foxfire) for the
bonnets. Spores each kind's own, darker at their edges. The shaft of light `#ffc27a`; its beams
gold `1.0, 0.66, 0.3` (linear).

## Settings

| Setting | Range, default | What it does |
|---|---|---|
| `leafDensity` | 0 to 100, 50 | How many leaves fall and lie: 135 lying at the start and at most 175 at 50, twice at 100, none at 0. Kept, with any saved value. |
| `vortexStrength` | 0 to 100, 30 | How hard the air turns round the ring (0.25 of the usual turn at 0, 1 at 30, 2.75 at 100) and how fast the thump's whirl goes round. Kept, with any saved value. |
| `capGlow` | 0 to 100, 50 | How brightly the gills glow and light the litter: none at 0, twice at 100. New. |
| `puffSensitivity` | 0 to 100, 50 | How hard a peak must be to puff the spores and duck the ring, by DNA's rule; never at 0. New. |
| `regrowSeconds` | 0 to 10, 3 | The calm wait before the ring rises (at least 0.3 s, the machine's least; the rise never sooner than 1.5 s after the thump), the whirl fitted inside it: the ring starts to rise as it ends, 1.5 s after a thump at 0 to 1.5, 3.05 s at 3, 10.03 s at 10. New. |
| `cameraDrift` | 0 to 100, 50 | How far the camera drifts: none at 0, twice as far at 100. New. |

Leaf density, Vortex strength and Cap glow moved in one go (a click or a push) are followed at 6 a
second, not taken at once; Camera drift at 0.3 a second, so the camera never lurches. The old effect had no other setting, so none is retired.

## How it is made

`overlay/autumn.js`, valid as a classic script and as a module, assigns `globalThis.TimbreAutumn`:
all of its arithmetic as pure functions over a wood's state, stepped at 1/60 s (six steps a frame
at most) from its own seeded generator, with no clock and no `Math.random`; `dress()` reads the
state into what is drawn; `definition()` last, as Summer's. The factory file is the kit's one
line. Each toadstool is a stem and a cap, posed every frame from the arithmetic (one material for
every stem, one for each voice's caps); the leaves are two instanced meshes (maple and oak); the
spores and motes soft points; the beams quads of added light. The render suite makes the wood again
from the arithmetic beside the scene, frame for frame, and holds the two to the last digit.

## What had to be better than the spike

1. **A ring, not a row.** The camera looks 25 degrees down (the spike's 15) at a frame centred
   lower and further back, so the ring's depth shows: on the 1920 page its front is 0.65 of the
   way down the view and its back at the middle. The voices stand evenly from 1.92 radians either
   side of the ring's back, so its ends come forward of its middle on both sides and the ring
   curves round, each voice further right on the page than the one before; seven buttons close the
   front, part of the ring (they hear the level gently: 0.35 of an even voice, a third of its
   glow; our call, not the owner's); the fairy ring itself is a band of darker, lusher grass. The
   clearing fills 79% of the 1920 page's drawing area (80% on the 2:1 pages).
2. **A light backdrop.** The spores and the motes are soft points, normally blended, each its own
   colour with a darker edge, so they read on a light page as on a dark one. The beams are gold
   light added, faint and broken into rays with little haze between them: on a dark page they read
   as light (the spike's were dull brown streaks); on a light one they can only brighten it, never
   grey or darken it, and read as rays, not white slabs. The clearing's edge, which the shaft of
   light does not reach, has a little light of its own, so over a light page it fades out without a
   band darker than its middle.
3. **Balanced ends.** The voices' cap radii run 0.15 to 0.36 (the spike's 0.15 to 0.48); the right-hand
   voices are clumps of two and three or sturdy (the bonnets' stems 0.032 to 0.038, the spike's
   0.024); the two ends, as the 1920 page sees them, are within a quarter of each other (the left
   1.23 times the right). Ducked,
   every toadstool leaves the top of its cap in the litter, 0.42 of its height.
4. **The duck's weight.** Every cap squashes at once as it puffs (0.3 lower, 0.14 wider, its stem
   0.12 shorter, coming at 16 a second for 0.15 s), then each sinks over 0.8 s from 0.12 s after
   the thump, up to 0.25 s later round the ring. Both are eased curves of time, so nothing moves
   faster than its easing allows (a duck at most 1.5/48 of its depth a step).
5. **Character.** Gills under the caps (radial on agarics, bells, bonnets and buttons, pores on the
   ceps), a speckled top, an uneven, a little wavy rim, a slight tilt and lean of its own; the fly
   agarics' white warts, a ring hanging high on their stems and the ragged cup they grew from;
   stems not quite round, uneven up their length and bent toward their tops, each reaching into its
   cap only as far as the cap's thickness allows (none shows through its cap).
6. **Lying leaves that read.** The painted litter is quiet in the clearing (dark loam, old leaves
   gone brown, little contrast); brighter painted leaves only toward the edge. The 3D leaves are lit
   through by the low sun and glint, with a little light of their own.
7. **The small box.** A leaf is drawn at least 5 pixels of the canvas long, and a box that asks
   that of most leaves draws plainer outlines (the maple's lobes cut less deep, so it does not read
   as a star; the oak's waves gentler).
8. **Caps that shed their leaves.** A leaf on a cap settles onto it, stays 2.5 to 6 s and then
   slides off toward the clearing's middle; at once if its voice swells faster than 1.5 a second or
   its toadstool rises from the litter. It leaves the cap at the speed it had, so it does not jump.
9. **Inside the picture.** Everything in the air keeps 0.1 under the height at which it would be
   seen 0.84 of the way up the view, wherever the camera drifts; the whirl's heights are shares of
   that room, so the whirl is shaped to the view (tall in front, low at the back) rather than
   leaves taken away; new leaves come in from nothing just under that top. A leaf goes only by
   sinking into the litter, and the wood counts one gone any other way (`vanished`); the render
   suite watches the canvas's edges every frame of busy days on the 1920, 4:3 and small pages. The
   spores do not gather at the top of the view or on the clearing's wall: they fade out toward both
   (their opacity never jumps, however the fades and their coming in combine) and are drawn in
   toward the ring's middle; every puff still starts at its own cap.
10. **A voiced toadstool at a glance.** It rises 0.4 of its growth (at most 1.6: two thirds taller)
    and tips its cap back 0.38 of its growth with its stem leaning back 0.08 more (the spike: 0.15 and 0.13), so
    its glowing gills face the camera; each voice throws a light low in front of its foot that
    lights the litter there.

## Decisions that were ours, not the owner's

- The buttons hear the level gently (0.35 of an even voice) and glow a third as much.
- The rise goes round the ring: the voices from the left, then the buttons from the right.
- A cap's leaves slide off toward the clearing's middle, so they leave it over the clearing.
- Leaves come in from nothing just under the top of the view, on every page, rather than falling
  in across the canvas's top edge (which lies in the middle of the box on the overlay pages).
- The ring rises as the calm wait ends: the whirl is fitted inside it (shortened in proportion
  below 4.2 s and followed as the setting moves), so Regrow seconds sets the rise at every value;
  never sooner than 1.5 s after the thump (so a Regrow seconds of 0 still shows the duck), and never
  through the whirl: one still up when the rise is due (Regrow seconds raised after the calm wait,
  or a page stall bringing the calm early) slows at its quickest, and the ring rises as it drops.
- A cap high in the view, with little room over it, sends its spores out and down along its rim,
  so its puff starts at the cap but is not a flat band under the top of the view; one with some
  room sends that share of them down and the rest up, so no puff is a flat disc, at rest or not.
  Each spore sets off outward from where it is born, away from its cap's axis.
- The seasonal 2D guard of the recorded-speech checks holds `lunar-new-year-lanterns` where it held
  `autumn-leaves` (for the bass and the middle; `new-year-fireworks`, which reads what Autumn
  Leaves read, has next to nothing drawn at the guarded moment). Only Valentine's hearts guard the
  treble there now: no other seasonal effect both uses it and changes its frame enough, so the
  treble reader's lines are held in all six files instead.
- A standing stem keeps leaves out of it: those in the air (along its lean, and down to its foot),
  and lying ones it rises through, eased out along the litter; a leaf sliding down a ducked cap lies
  clear of the stem's foot, and one that comes to lie inside a stem's keep by any other way is eased
  out as it lies. A cap's body keeps the leaves in the air out too, met along their path over the
  cap as the cap moves: one coming into it through the top lands on it where it came in, one
  meeting its side or underside goes on along it with a little speed out (a strong wind can still
  hold one against a cap's rim for a moment: up to about a second in the runs measured, the longest
  1.02 s in 75 ten-minute runs of loud talk at Vortex strength 100 without thumps, rarer and usually
  shorter at lower strength); one found inside is eased out. Leaves the air blows in under a cap's
  rim from the side may lie there. A slide never leaves a rim
  past the clearing's keep line (the back agaric's reaches over it), judged again every step it
  runs, as its cap rises and tips back under it.

## What differs from the spike as the owner saw it

- The camera higher and the toadstools placed round the ring; the front closed by buttons in the
  ring, not four buttons across its middle.
- Smaller, sturdier, clumped toadstools to the right; the big cep smaller.
- The duck slower and weighted; the rise eased, with a wobble.
- The beams gold light broken into faint rays; the spores and motes normally blended; the spores
  a soft cloud that billows, drifts and thins, not a ring that spreads.
- The litter quieter in the clearing.
- Leaves on caps slide off; the whirl shaped under the top of the view.
- Its own settings (Cap glow, Puff sensitivity, Regrow seconds, Camera drift), the old two kept.

## Left alone, and known

- On a light page the beams brighten it as light does; there is no way for added light to know
  the page under it. Over a pale sky about a seventh of their light still turns white (the cores
  of the rays).
- A resize changes the least leaf size with the canvas (a leaf drawn at its least is so many
  pixels long), so leaves at their least change size when the canvas does.
