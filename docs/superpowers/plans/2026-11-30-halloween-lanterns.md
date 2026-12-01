# Halloween lanterns scene: implementation plan

**Goal:** rebuild `halloween-jack` as a kit scene: three jack-o'-lanterns with real candles,
the big one hearing the voice and the small ones the two ends of the sound, bats that circle
them, and a thump that blows the candles out until the calm wait is over.

**Architecture:** `overlay/halloween.js` assigns `globalThis.TimbreHalloween` (valid as a
classic script and as a module): arithmetic first, `definition()` last, as
`christmas-tree.js`. The factory file becomes the kit's one line. State is stepped at 1/60 s
from seeded generators.

**Spec:** `docs/superpowers/specs/2026-11-30-halloween-lanterns-design.md`.

## Global constraints

- Effect id `halloween-jack` and its name stay; a saved `batCount` is kept; `faceExpression` and
  `spiderChance` are retired (dropped on sanitising); new `candleGlow` 50, `blowOutSensitivity`
  50, `relightSeconds` 3 (max 10), `cameraDrift` 50.
- No `Math.random`, `slices` or `frequencies` in the module. No renderer, texture file or fetch
  of its own.
- Nothing solid is drawn at the canvas's edge in any frame, at any setting; every bat keeps
  inside the frame with a margin, at rest and scattered.
- With the mic and Idle animation off no step is taken; with the mic off nothing blows the
  candles out.
- Tests never touch ports 7474 or 8080.

## Files

- Create `overlay/halloween.js`; rewrite `overlay/factories/halloween-jack.js` (one line).
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; new defaults; the
  `relightSeconds` maximum.
- The three overlay pages: load `halloween.js` after `helix.js` (patched by script).
- `verify.mjs`: section `[26b] halloween lanterns`; the checks that list the scenes and the
  readers of `slices`.
- `verify-render.mjs`: block "Halloween"; the textures table.
- `tools/input-readers.mjs`: Halloween out of the seasonal effects that read the slices; 21 kit
  scenes.
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## What the small lanterns hear

The sampler's three wide bands are `bass` (60 to 266 Hz), `mid` (266 Hz to 3.77 kHz) and
`treble` (3.77 to 12 kHz). Speech has its pitch in `bass`, its vowels in `mid` and little in
`treble` but its "s" sounds; a band has a strong, steady `bass`. The mixes were chosen on the
recorded signals of `tools/input-replay.mjs` (`node tools/compare-input.mjs --steps record`),
each followed as a candle follows it (up at 30 a second, down at 6), reading the tenth and
ninetieth of a hundred of every look:

| Signal | bass, mid, treble (means) | Left: 1.3 × bass | Right: 0.4 × mid + 2 × treble |
| --- | --- | --- | --- |
| speech (150 Hz) | 0.52, 0.60, 0.26 | 0.15 to 0.92 | 0.10 to 1.0 |
| speech (220 Hz) | 0.37, 0.55, 0.30 | 0.09 to 0.70 | 0.10 to 1.0 |
| band | 0.91, 0.56, 0.21 | 0.95 to 1.0 | 0.61 to 0.88 |
| kick and hi-hat | 0.73, 0.21, 0.15 | 0.85 to 1.0 | 0.14 to 0.79 |

- The left lantern hears `bass` alone, so a voice lights it with its pitch and a band's bass
  holds it near full. 1.3 is the weight the old "low" reader gave the bass (`TimbreHelix.HEARD`),
  so a voice is not pinned at full.
- The right lantern hears `treble` twice over, so a hiss or a hi-hat lights it, and 0.4 of `mid`,
  so that a voice with little above 3.77 kHz lights it as well (with `treble` alone, a 150 Hz
  voice gave it 0.05 to 0.99, and the mean lantern was dimmer than the left one under speech).
- Under speech both swing between dark and full with the syllables; under the band the left is
  steady near full while the right swings with the hi-hat and the chords (they differ by 0.19 on
  the mean); under a kick and a hi-hat they are as far apart as they get (0.39). Among the mixes
  tried, giving the right lantern more `mid` (0.7 or 0.8) made it follow the left too closely
  under the band (0.06 to 0.16 apart).

## Tasks

1. **The shape.** Checks, then `skinPoint`, `skinGrid`, `faceHoles`, `onMap`, `cut`.
2. **The settings and the sound.** `mostFor`, `glowFor`, `heardOf`, `idle`.
3. **The state and its step.** `createNight`, `lay`, `batsOut`, `blowOut`, `relight`,
   `stepNight`, `advance`: the candles, the fright, the bats, the smoke.
4. **What is drawn.** `batPlace`, `dress`; `swayFor`, `orbitAt`; the bats inside the frame.
5. **The scene.** `definition()`: build, update, debug; the factory; the config; the pages.
6. **Render checks.** The block, with the night made again from the arithmetic frame for frame;
   one wisp alone under its shader; the cost against the tree's.
7. **Documents, stills, one independent review, deliberate breaks.**

## Review focus

Inputs the spec implies and no single task's first checks cover:

- A peak while the candles are catching again (the machine's return): they go out again and the
  wait starts over; a peak while they are out keeps them out.
- A thump while the last smoke is still rising: no column starts over it.
- Bat count lowered while many bats are out, or raised in a fright: bats go and come by growing
  and shrinking where they are, never off the picture.
- A frame that takes half a second just after a thump: six steps and no more, and everything still
  in the picture.
- The mic going off while the candles are out and smoking: everything stops where it is (Idle
  animation off), and no time passes for the calm wait.

## Found during the build

- **The wide bands, measured.** The mixes above came from recorded signals, not from guesses:
  with `treble` alone the right lantern was the dimmer of the two under speech, and with much
  `mid` it moved with the left under music.
- **The spike's bats left the picture.** Its ovals reached 2.5 to 3 times the way to the edge
  of the canvas once the camera swayed. The ovals were made flatter, lower and smaller, the bats
  smaller and kept from the camera, the camera's sway cut to 0.2 radians at 50, and a bat now
  comes and goes by growing and shrinking where it is. A Node check measures every bat of the
  night, and the widest, highest and largest a bat may be, at rest and in a fright, at every
  place round its oval and on all four page shapes: 0.93 of the way to an edge at Camera drift
  100. A second check finds no place where a bat flies through a lantern (in the spike they
  could).
- **The smoke** was first six narrow streaks to a lantern, adding up to a hard white column. It
  is now a softer, wider wisp at half the strength, leaning less; a render check draws one wisp
  alone under its shader.
- **Relighting is counted from the end of the calm wait**, so the left candle catches 0.55 s
  after the wait and 0.53 s after the big one (which catches on the first step); the checks say
  so.
- **The kit's afterglow and the stillness check.** With the mic and Idle animation off, the
  picture still changed for over a second: the kit's afterglow of the bright candlelight (light
  is half-float, so it can be many times brighter than white) fades slowly. The night itself had
  stopped (no steps; everything sent the same). The render check waits two seconds before it
  compares pictures.
- **30 and 60 frames a second** give the same night to a thousandth, not to the bit: the kit's
  envelope (the voice, the beat) is read once a frame, so two steps of one 30 fps frame hear the
  same value where two 60 fps frames hear two. The tree's check compared only what the sound does
  not drive.
- **Cost.** Three shadow-casting point lights: measured in one run on the 16:9 page, loud with
  the most bats, 1.02 ms of script and 2.34 ms for a whole frame finished by the GPU (just after
  a thump, 1.13 and 2.42 ms), against the Christmas tree's 0.88 and 1.94 ms in the same run:
  about 1.2 times. All three candles keep their shadows (maps of 1024 for the big one and 512
  for the small ones).
- **Breaking the arithmetic on purpose** (before the independent round below): 62 one-line
  breaks of `overlay/halloween.js` against the Node section, 50 caught at first. Of the 12 that
  slipped past, nine have a check now: the shape in numbers (three breaks: the crease, the
  profile, the dent, which the checks had compared to the module's own constants), the fright's
  floor while the candles are out, relighting only what is out, smoke drawn between steps, the
  fright's shallower oval, the candle's wander (checked only at time 0), a wisp done on the step
  its life runs out. One was the same as the line it replaced (the point-in-polygon test's ray
  cast the other way gives the same answer). One was a cap that never made a difference
  (`batsOut` was held to Bat count's bats twice) and one a field nothing read (`random` in the
  night); both are removed. Run again: all caught.
- **Breaking the scene on purpose**: 10 one-line breaks of `definition()` (what is put on the
  scene, the candles' lights, the face cut, the smoke's upload, the second blow-out, the two small
  lanterns' mixes, the bloom, the shell's glow, the beat's gate, the practical light) against the
  render block alone: 8 caught at first. The two that slipped past each have a check now: the
  right wings sent to the GPU only once (they froze where the first frame left them), which
  `debug()` now shows as how many times each list that changes every frame has been sent; and a
  beat not stopped when the mic goes off (the kit's envelope fires beats only with the mic on, so
  only the moment just after mattered), which a run that turns the mic off just after a beat now
  shows. Run again: both caught.

## Breaking it on purpose: the arithmetic

## What the review found

One independent review of the branch at `fe1fe56`. Each finding, and what was done; for each fix
the check was written first and failed on the code as it was, and the fixing line was then broken
again to see the check fail. Nothing it said was found to be wrong.

1. **The bats jumped at a thump instead of bolting.** The fright was set to 1 at once and placed
   the bats directly: the new Node check measured a bat moving 0.649 in the thump's step against
   0.057 in an ordinary one. Where a bat flies now follows the fright at 8 a second (most of the
   way in a quarter of a second; 8 rather than the suggested 6, so that the bolt still reads as
   sudden), while how fast the bats fly and how many come out still answer the fright at once. In
   the step of a thump a bat now moves at most 0.150, and of a peak while the candles are out
   0.194, against up to 0.211 in the steps of the frightened flight that follows; the check holds
   both to 1.5 times that flight. The fright stays between 0 and 1, so the check that the bats keep
   inside the picture still holds as it was (0.93 of the way to an edge).
2. **Every left wing was shaded as its own underside.** Seen in a picture: one bat drawn alone, as
   the scene draws it, under a light straight above, had its left wing at 92 (the mean of red,
   green and blue) against the right's 298. The left wing is now the right one turned half round
   the body, with every scale positive (`batPose`); the two wings are lit alike, cover alike, and
   fold alike when they beat up. A Node check holds the pose to positive scales.
3. **The shadow bias let candlelight out under every lantern's foot.** Confirmed in a render: the
   light on the ground from 0.55 to 1.15 radii round each foot, in silence, was 517, 515 and 420
   (in thousands of red, green and blue) against 713, 205 and 207 for the face's light in front;
   with a bias of -0.0005 (a hundredth of a unit, as three takes it for a point light) and a normal
   bias of 0.005 radii it is 194, 66 and 56, and the face's light 731, 236 and 253. No acne was
   seen on the shells or the bats in stills of the whole scene (no check looks for it). The render
   check now counts the face's light in front of each lantern, holds the ground round each foot
   under 0.45 of it (it was 0.72, 2.5 and 2.0), and looks for the face's shape (the light along a
   line in front of the big lantern, broken by the shell's shadow). The design's entry on the rim
   is gone; the rim is listed among the differences from the spike.
4. **Each candle lights the other lanterns as if its own shell were open.** Not changed, as asked:
   the design says so under what is left alone, for the owner to rule on, with what fixing it
   would mean.
5. **The flicker's least and most were checked against the test's own copy of it.** They are now
   taken through the module's own `dress`, sweeping the night's time over thirty seconds for all
   three candles: 0.84 and 1 of the ember.
6. **Checks that could not fail.** The first render check no longer compares how many bats and
   wisps are drawn and which candles cast shadows, which `build` itself sets; the candles' shadows
   are now seen in the picture (the face's shape on the ground, above). The palette check no longer
   compares the candles' numbers, which the module never takes from the palette; it compares two
   whole pictures, row by row, under Colour hue 0 and 3. Taken in silence that slipped past a break
   that made Candle glow follow the hue (in silence Candle glow does nothing), so the two pictures
   are taken while it talks; the break is then caught.
7. **Promises with no check.** A beat flaring all three candles: under Node every candle's light
   rises by the beat's 0.3, and in the picture every face is brighter in a beat's frame (by 80, 37
   and 33), the small ones hearing nothing else. The bats casting shadows: `debug()` says whether
   each bat mesh casts, and the first render check asks it; no picture check holds a bat in a beam
   (there is no cheap way to hold one there in the scene). The face on the ground: item 3.
8. **Documents.** The rim's cause (item 3); "bolts outward and upward" is true after item 1; the
   shadow maps are per face of a cube, which three lays out on a sheet four faces by two (4096 by
   2048 for the big candle, 2048 by 1024 for each small one, about 64 and 16 MiB each with depth,
   worked out from three's allocation, not measured), in the design and `docs/EFFECTS.md`.
