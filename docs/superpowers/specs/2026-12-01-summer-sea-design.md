# Summer, as a sunset sea

Date: 2026-12-01. Effect id: `summer-tide` (unchanged). One of the eighteen seasonal scenes that
are being rebuilt as floating 3D scenes on the scene kit.

Two throwaway spikes were shown in the gallery: a sandcastle, and a sunset sea (silence, talking,
a loud phrase, music, a thump with the wave rearing, breaking and running in, the churned sea, the
sea settling, a light backdrop and a small box). The owner picked the sea and said "Build the
sunset sea". Nine things about the spike were named as not good enough yet: the wave's face read
as plastic, the barrel as a black band, the collapsing flank as paper with a sawtooth end, the
spray as dots, the churned foam as cow print, the loud swell as ploughed rows breaking the glitter
path, the scene's edges as a soft rectangle with a grey band over a light backdrop, a thump as
expensive on the CPU (and a hitch on the first one), and the gull as a speck. This is the spike,
built to the standard of the Spring cherry tree, with those nine worked on. Where the spike, the
owner and the brief said nothing, the choices are ours, and are marked "our call, not the
owner's".

## What it replaces

A flat ocean horizon on the 2D canvas: a warm sky gradient and five layered bands of water, a sun
that was a soft radial glow breathing with the sound, its reflection a few bars down the water.
The low end of the sound raised the waves' crests and the high end spawned sparkles on the water.
It read the old 750 Hz slices. It drew its backdrop only when the background opacity was up. It
kept its own warm colours. Settings: `waveAmplitude`, `sunSize`, `sparkleRate`.

## What it is

A patch of open sea at sunset, seen from just above the water through a wide window: a low sun
on the horizon with its glow, a band of sunset sky (gold at the horizon, orange, rose, violet
above), and the sun's glitter path running down the water toward the camera. A distant sail
crosses the horizon slowly and rides the swell.

The window is fixed in the camera's own view and as wide as the spike's (a wide soft-cornered
shape, 0.86 of the canvas's half width on every page and 0.92 of the frame's half height, centred
a little above the middle, faded over its last 0.09), and every part of the scene, the sky, the sea, the wave, the spray and the mist, is drawn through it. The
sky and the sea are real, normally blended colour, so the scene stands over a bright game as well
as a dark one; the sun's glow is added light.

## What the sound does

- **The swell is the voice.** Rows of swell roll in from the horizon toward the camera, long and
  slow far out and short near. The whole sea rises with the level and is lifted by each syllable.
  The sea is cut into eight bands of depth; the farthest hears the lowest run of three log bands
  (84 to 137 Hz) and the nearest the highest (3.2 to 4.4 kHz), as Spring's boughs do.
- **The ear.** On real speech every band rises and falls together, so each band is taken against
  its own running average and spread, and what is common to all eight is taken out: what is left,
  the shape of the moment, stands some rows taller than the others while the voice is clearly
  there. Beside it, the voice's own colour (each band's average against the mean of the eight)
  holds while the voice talks: a voice with little below its pitch keeps the far sea calm, a deep
  voice or bass-heavy music stirs it. On the recorded speech at 150 Hz and at 220 Hz the farthest
  band's colour differs by about half its size, and its row on the mean by about a third (the
  Node check and the render check hold both). A sound as loud in every band stands no row out.
  Gain does not change the pattern (the ear hears the bands without it); it raises the whole sea.
  After the page has stopped drawing the ear keeps what it learnt.
- **Whitecaps** break on the crests of a band that stands out while the voice is up, and on every
  crest when it is loud.
- **The light.** Treble over its own slow floor sets glints twinkling in the glitter path (the
  meaning of Sparkle rate); bass over its floor and the voice make the sun breathe, a little larger
  and brighter.
- **A thump is a great wave.** A hard peak of the mic (the shatter machine, as every thump scene
  hears it) raises a wave from the horizon. It rears up, its face thin water lit green and gold
  from behind by the sun, streaked along its flow; its lip curls over and plunges toward the camera
  with spindrift blown back off its crest, a burst of spray where the lip lands and mist; the front
  turns to foam and the sheet dissolves into it; the whitewater runs in toward the camera, the sea
  is left churned white and the foam breaks into lace. The mist dims the sun. A peak while the
  wave rises makes it stronger, one while it breaks churns the sea more, and one after it is a new
  wave. After the calm wait (Settle seconds; the machine's own rule, at least 0.3 s) and never
  before the water has run in and stayed churned a moment, the sea settles: the lace mends, the
  mist clears, the swell and the glitter path come back.
- **The camera drifts slowly** round the frame's middle.

With the mic off and Idle animation on, the sea swells gently as if to a quiet voice, the bands
of depth rising in turn, and the glints twinkle a little; nothing raises the wave. With the mic
and Idle animation both off, nothing moves, not even the camera.

## Colours

Its own, as the old effect's were: the palette does not recolour it. Sky gold `#ffb45e`, orange
`#f47a52`, rose `#c4506e`, violet `#4a3a7a`; deep water `#0b2438` near and `#2a2c4c` far; the light
through the crests teal `#1c9c80`; the wave's face from `#0a2f40` through emerald `#2fb36a` to gold
`#d8d65a`; foam `#fff1e2`; the glints `#ffd9a0`; spray `#ffd9a0` lit and `#8f9cb4` in shade; the
sail `#2a2236`.

## Settings

| Setting | Range, default | What it does |
|---|---|---|
| `waveAmplitude` | 0 to 100, 50 | How high the swell stands (0.4 of it at 0, 1.6 at 100) and how high the great wave rears (1.5, 1.7 and 1.9 at 0, 50 and 100). Kept, with any saved value. |
| `sunSize` | 0 to 100, 50 | How large the sun is (its radius 0.018, 0.045 and 0.072 of its distance) and so its glow. Kept. |
| `sparkleRate` | 0 to 100, 50 | How readily treble sets the glints twinkling (0.3 of it at 0, 1.7 at 100). Kept. |
| `skyGlow` | 0 to 100, 100 | How much of the sunset sky band is drawn: at 0 the sun, its glow and the sea stand alone. New. |
| `waveSensitivity` | 0 to 100, 50 | How hard a peak must be to raise the great wave, by DNA's rule; never at 0. New. |
| `settleSeconds` | 0 to 10, 3 | The calm wait before the sea settles (at least 0.3 s, the machine's least). New. |
| `cameraDrift` | 0 to 100, 50 | How far the camera drifts: none at 0, twice as far at 100. New. |

Every setting moved in one go (a click or a push) is followed at 6 a second, not taken at once.
The old effect had no other setting, so none is retired.

## How it is made

`overlay/summer.js`, valid as a classic script and as a module, assigns `globalThis.TimbreSummer`:
all of its arithmetic as pure functions over a sea's state, stepped at 1/60 s (six steps a frame
at most) from its own seeded generator, with no clock and no `Math.random`; `dress()` reads the
state into what is drawn; `definition()` last, as Spring's. The factory file is the kit's one line.
Everything moving is in shaders: the sea's height (the swell, the wave's draw-down and roller, the
churn) in its vertex shader; the great wave's sheet, a fixed grid whose profile the vertex shader
shapes from the wave's 48 columns (so nothing of it is rebuilt on the CPU); the spray as
instanced streaks, each a quad stretched along where its drop is going; the mist as soft points;
the sky band, the sun and its glow as their own small shaders. Time reaches the shaders as phases
wrapped where each wave comes round. Every part is in the scene from the first frame. The render
suite makes the sea again from the arithmetic beside the scene, frame for frame, and holds the
two to the last digit.

## What had to be better than the spike

1. **The wave's face.** Water lit from behind, not a wall of ice: thin and lit through only toward
   the crest and the lip's tip, thick and darkening toward its base (deep blue-green at the foot,
   emerald higher, a little gold only at the thinnest); fine short streaks that curve with the
   face and run with the water; ripples across it catch the sky in thin lines; foam only as a line
   along the lip's edge and a little feathering at the crest until the plunge.
2. **The barrel.** Lit from the lip above (green, streaked, fading deeper in), its curved wall
   showing the sky; no dead band.
3. **The collapse.** As it plunges the face folds into foam from the top; as it collapses that foam
   billows (its top lifted and dropped by a noise that rolls with the water) and fades softly from
   the top down, ragged and soft-edged, what is not yet foam going first: no hard-edged holes or
   floating white pieces. A bank of fresh whitewater runs in just behind the front, with a wider
   roller, then spreads flat. The crest is ragged in its shape and the wave's height uneven along
   it.
4. **Spray.** Fewer drops (three a column where the lip lands, fewer off the front), each a short
   soft streak (a fortieth of a second of its path) at 0.65 of its opacity, coloured gold where the
   sun is behind it: more mist than rain. Spindrift fainter and finer than the burst.
5. **Churned foam.** Soft-edged streaks drawn out along the water's run toward the camera,
   translucent where thin, patchy; it breaks into lace a quarter of a second into the run-in (broad,
   soft strands round warped cells, their width wandering, not thin cracks), and goes on doing so
   while the sea stays churned.
6. **The loud swell.** Each crest comes and goes along its length its own way (a whole number of
   turns in 64 crests, so the pattern comes round unseen), a cross swell runs beside it, and the
   phase bends along the crests; the far-to-near bands still read. The glitter path is tested on a
   gentler surface than the swell's, so it holds together.
7. **The edges.** The window (above) is as wide as the spike's and has a narrow soft edge, the same over a dark and a light
   backdrop and at Sky glow 0 and 100; over a light backdrop what shows in the edge goes only from
   the sea to the backdrop (the render suite measures it a third of the way out from the middle,
   beside the glitter path). The sun's glow is a halo round the disc (the sky has the wide glow),
   so over a light backdrop it is no window-shaped patch; the mist veils the sky only as much as
   there is sky, and none of it above the horizon at Sky glow 0.
8. **The thump's cost.** The wave's shape is worked out on the GPU; spray and mist are pools of
   typed arrays, capped (1200 drops, 48 puffs), sent only while there are some; no object or array
   is made in a step or a frame (the engine still boxes some numbers a small function hands back:
   at most a few hundred bytes a call to step, dress or tell the wave's columns, measured under Node). Measured in the
   render suite's own cost check: about 0.15 ms of script on the mean through a whole wave and
   0.3 ms at the 99th percentile frame, against the spike's 3.3 and 11.9 (its mean alone would
   fail the check's 2 ms in both of its passes). Every
   part is drawn from the first frame, and the suite checks that no program is made at the first
   thump.
9. **The gull** is gone: at the spike's size it could only be a speck in a small source, and made
   large enough to read it crossed the window's edge or the sun. The sail stays.

## Decisions that were ours, not the owner's

- The window: fixed in the camera's view, instead of the spike's soft rectangle fixed in the world,
  and (after the owner's coordinator asked) as wide as the spike's on every page. Our call, not the
  owner's, that it is fixed in the view: it answers the edge's grey band and keeps everything
  inside the picture whatever the camera's drift, without measuring each part.
- The frame 8 wide (the spike's 7.6) so that it is as wide as the narrowest page, and the camera
  is at the same place on every page.
- The ear's second part, the voice's colour: the spike's ear took each band against its own
  average, so two voices with different spectra made much the same rows. Our call, not the
  owner's.
- The great wave's height: 1.7 at the usual Wave amplitude (the spike's 2.0), from 1.5 to 1.9, so
  that its peak stands inside the window at any setting and drift. The window crops its shoulders,
  as a window would.
- What is left of the wave after its collapse sinks away over its last second before it is done
  with, and what a new wave finds churned stays and fades: both so that nothing goes in one frame.
- A gap (the page stopping for over a second) leaves the ear as it was (a review found that
  starting it again made a burst of rows at their limits); if the machine was busy, the sea settles
  in its own time instead of being laid again.
- The ear hears the bands without Gain (a review found Gain flattening the voice's pattern); Gain
  raises the whole sea through the kit's level.
- The camera's drift runs on the sea's own clock, so it stops with the mic and Idle animation off.
- The gull removed; the sail kept, drawn in front of the far sea (it was painted over by it).
- `waveSensitivity` and `settleSeconds` named after the effect's own wave, as Spring named its own.

## What differs from the spike as the owner saw it

- The window fixed in the camera's view (as wide as the spike's, soft-cornered) for the soft
  rectangle in the world; the frame a little wider.
- The wave a little lower (1.7 for 2.0), uneven along its crest, tapering inside the window.
- The face, the barrel, the collapse, the spray, the foam, the lace, the loud swell and the glow
  as above.
- The rows hear the voice's colour as well as its moment.
- The great wave is drawn by the GPU from 48 columns, not rebuilt by the CPU each frame.
- No gull.
- Settings of its own (the spike read Summer Tide's three and had no others).

## Left alone, and known

- The window crops the great wave's shoulders at the sides; the render suite checks that its peak,
  across the middle third of the window, stands clear at Wave amplitude 100 and Camera drift 100.
- At Scene Size above 100 the window can be larger than the canvas; no promise is made there.
- With the mic and Idle animation off the picture is still once the afterglow fades, but for a few
  dozen pixels a level off while its slow tail on the sun's glow goes.
