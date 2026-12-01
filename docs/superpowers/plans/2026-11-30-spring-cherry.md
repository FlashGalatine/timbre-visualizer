# Spring cherry tree scene: implementation plan

**Goal:** rebuild `spring-blossoms` as a kit scene: a cherry tree in blossom on a floating mound,
whose boughs the voice bends as a wind from the left (a breeze, and a gust for every syllable that
crosses the canopy), whose eight main boughs are the eight lowest log bands, whose petals blow
off, settle and are lifted again, and which a thump strips into a ring of petals until the calm
wait is over.

**Architecture:** `overlay/spring.js` assigns `globalThis.TimbreSpring` (valid as a classic script
and as a module): arithmetic first, `definition()` last, as `halloween.js`. The factory file
becomes the kit's one line. State is stepped at 1/60 s from seeded generators.

**Spec:** `docs/superpowers/specs/2026-11-30-spring-cherry-design.md`.

## Global constraints

- Effect id `spring-blossoms` and its name stay; a saved `petalDensity` and `windStrength` are
  kept; new `gustSensitivity` 50, `rebloomSeconds` 3 (max 10), `cameraDrift` 50.
- No `Math.random`, `slices` or `frequencies[` in the module. No renderer, texture file or fetch
  of its own.
- Nothing solid is drawn at the canvas's edge in any frame, at any setting; every petal keeps
  inside the picture and none vanishes in the air.
- With the mic and Idle animation off no step is taken; with the mic off nothing strips the tree.
- Nothing jumps in one frame when the thump fires, when a peak comes during the wait, or when the
  wait ends.
- Tests never touch ports 7474 or 8080.

## Files

- Create `overlay/spring.js`; rewrite `overlay/factories/spring-blossoms.js` (one line).
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and last in `VIZ_SCENES`; new defaults; the
  `rebloomSeconds` maximum.
- The three overlay pages: load `spring.js` after `helix.js` (patched by script).
- `verify.mjs`: section `[26c] spring cherry`; the checks that list the scenes and the readers of
  `slices`.
- `verify-render.mjs`: block "Spring"; the textures table.
- `tools/input-readers.mjs`: Spring out of the seasonal effects that read the slices; 22 kit
  scenes.
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md`.

## Tasks

1. **The tree.** Checks, then `growTree`, the quaternion helpers and `pose`.
2. **The settings and the sound.** `shareFor`, `windFor`, `ringFor`, `loudness`, `idle`,
   `leastFor`.
3. **The day's state and its step.** `createDay`, `lay`, `heard`, `gustAt`, `frontAt`,
   `windAt`, `strip`, `rebloom`, `stepDay`, `advance`: the breeze and the gusts, the bands, the
   springs, the blossom, the petals in the air, on the mound and in the ring.
4. **What is drawn.** `dress`; `swayFor`, `orbitAt`; everything inside the picture; nothing jumps.
5. **The scene.** `definition()`: build, update, debug; the factory; the config; the pages.
6. **Render checks.** The block, with the day made again from the arithmetic frame for frame; one
   petal and one cluster alone under the scene's own shader; the cost against the Christmas
   tree's and Halloween's.
7. **The five things the owner was told did not look right yet**, each with a still before and
   after.
8. **Documents, stills, deliberate breaks.**

## Review focus

Inputs the spec implies and no single task's first checks cover:

- A peak while the tree blossoms again (the machine's return, and after it): stripped again.
- A peak while it is bare: the ring spins up, nothing jumps.
- Petal density lowered while many petals lie on the mound: they sink away, none vanishes at once.
- A frame that takes half a second just after a thump: six steps and no more, and everything
  still in the picture.
- The mic going off while the ring circles: everything stops where it is (Idle animation off),
  and no time passes for the calm wait.

## Found during the build

- **Petals landed in a curtain at the lee edge.** With the spike's wind on a petal (up to 1.9 of the
  gust) and its slow fall, every petal reached the lee bound within a second or two and then hung
  there falling, a curtain at x = 2.3. Measured under Node over thirty seconds of talking, petals
  launched anywhere on the canopy landed between x = 1.4 and 2.2 whatever the lee's width or brake.
  The cure was in the petal's flight: the gust carries it less (1.2) and lifts it far less (0.15, the
  spike's 0.55, which let petals hover), each petal catches its own share of the wind (0.35 to
  1.25), it falls faster (0.3 to 0.65), and in the lee of the tree the air takes it down (2.5 a
  second) rather than braking it, so its path curves down and it lands on the mound's lee side. In
  long talking a stream still falls from the lee end of the canopy (see the design's "Left alone").
- **The frame.** The spike's frame (4.3 high round 1.45 up) left petals lying at the front of the
  mound at 0.995 of the way to the bottom edge on the 16:9 page with the camera at its furthest
  sway; 4.5 round 1.3 brings everything to 0.95 at most, and the petals' room is held to depth 1.25
  (the mound reaches 1.5).
- **The blossom's dappled shadow did nothing at first.** three.js hands a caster's shadow material
  the caster's own `alphaMap` and `alphaTest` before every shadow it draws (none, for the blossom),
  and then the kit's guard drops the map, so a `customDepthMaterial` with holes in it draws a solid
  shadow. The blossom's `onBeforeShadow`, which runs after both, puts the dapples back; `debug()`
  says whether the last shadow pass had them, and a still with them off is beside one with them on.
- **Every petal over the mound's cap sinks at once.** One a step let the mound hold 340 petals at
  Petal density 100 (the cap is 280) while a ring came down; now all that are over sink, the
  oldest first.
- **The ring and the room.** A ring petal can be past the lee edge, the ceiling or the room's depth
  when the ring lets go; the hard clamps of the air then moved it 0.11 in a step. Past them it is
  now brought back at 3 a second, never more than 0.4 past the lee edge or 0.2 past the others, and
  the check that nothing jumps holds.
- **A beat jerked the canopy.** The kit's `audio.kick` is 1 on its step; added straight into the
  gust it combed the windward clusters 0.18 in one step. The puff is now taken up at 15 a second.
- **The shadow bias, measured.** On the 16:9 page in silence, for biases 0, -0.0005, -0.0015 and
  -0.004 (normal biases 0, 0.005, 0.025, 0.06): the mound at the trunk's foot along its shadow read
  96, 141, 142, 147, 150 (red + green + blue) at every bias, against 242 for open sunlit grass, so the
  trunk's shadow reaches its foot at all of them; the ground just past the lee rim read 78, 57, 6
  and 0 in the scene, where the canopy's shadow also falls. The mound alone under the sun, on a
  ground that takes its shadow, showed what a small bias does: at 0 a dark line of the mound's own
  shadow along its rim (the ground just past it 311, 270 and 257 at 0, 30 and 60 degrees round,
  against 354, 400 and 435 a little further out); at -0.0015 and beyond, the ground at the rim reads
  like the ground past it. The spike's -0.0015 and 0.025 is kept; a render check draws the mound
  alone and holds the rim to within 5% of the ground beyond.
- **Cost.** Measured in the render suite's block on the 16:9 page (one run), talking with the most
  petals and the strongest wind and again just after a thump with the ring circling: Spring 0.99
  and 2.31 ms (script, whole frame finished by the GPU) talking and 1.02 and 2.00 just after the
  thump; the Christmas tree 1.13 and 2.23, then 1.06 and 2.20; Halloween 1.47 and 2.90, then 1.48
  and 2.97. Spring's whole frame is about 1.03 times the tree's (1.06 in another run), so the 2048
  shadow map stays.
- **30 and 60 frames a second** give the same day to a hundredth on the wood (the voice is read once
  a frame, as in the lanterns); at 144 frames a second what is drawn is still the arithmetic.

## Breaking it on purpose: the arithmetic

87 one-line breaks of `overlay/spring.js` (the tree's growth and pose, the settings, the wind, the
springs, the blossom's strip and opening, the spawning, every petal's flight, landing, lying,
sinking and ring, the cap, what is drawn, the camera) against the Node section, run on their own
(a runner of its own, outside the repository, six at a time): 54 caught at first, 32 slipped past and one was not found (a
line that had moved). Each of the 32 has a check now:

- **Numbers the checks took from the module itself** (the twig's FLEX, the spring's damping, the
  spawn rate's front and share, the blast's weight in the wind): a check of the numbers the design
  gives, and checks that measure them: the spring against the damped spring worked out exactly
  (two half steps a step keep within 6%; one whole step is 8% off), the spawn rate in still air,
  at half and twice the share and with a gust's front, and the wind on the tree with a blast and
  no sound. `swing` and `spawnRate` became functions of their own for it, and the step now uses
  `windAt`, which nothing used before (a break of it had slipped past).
- **Things only seen at their ends** (the blast and the ring's push dying away, a cluster stripped
  at once, its petals given up at once, a cluster opening at once, the ring's pull with no ease,
  the ring going round without its spin, the whirl): each is now measured in the middle, where the
  formula's parts do not drop out.
- **A petal's flight** (its share of the wind, the lee's calm, its downdraft and the lift there,
  the drift back from the sides, the soft edges of the room, its speed coming off the tree, the
  landing turning flat): a petal is set up alone, or a day already blowing, and measured. Two of
  these slipped twice: the lift in the lee (the first check placed the petal before the gust had
  reached the lee) and the room's depth (the drift back toward the middle hid the soft edge, so the
  hard edge is now checked too).
- **Settings at values the checks never used** (the flash at a Wind strength under 50, the cap at
  half the Petal density, a petal lying in the lee): checked at those values.
- **One that changed nothing the checks could see** (a shorter read of the gust past the lee edge,
  where the test's history held nothing): the test now feeds a longer history.

Run again with the checks added: all 87 caught.

## Breaking it on purpose: the scene

31 one-line breaks of `definition()` (the sun, its shadow and bias, the practical light, the
mound's shadow, each upload to the GPU, the dapples, the wood's column, the beat's gate, Gain, the
idle bands, every setting, the great gust's share and the regrowing strip, the reblooming, the
reset, stepping while nothing is live, time passing for the machine while nothing is live, the
least petal, the gust's look, the sun's direction for the shaders, culling, the petals' two sides,
the voice and the beat) against the render block alone (the cut-down runner): 28 caught at first.
The three that slipped past each have a check now:

- **The wood's column not lifted to stand on its foot** (each piece drawn half below where it
  grows): two picture checks did not catch it (the bark just above the trunk's foot, and the bark at
  0.85 along each bough, were covered by the limbs' and branches' own columns either way), and a third
  (the highest bark against the highest tip) was too noisy, since blossom in shadow reads as dark as
  bark. The column is now made by `woodGeometry`, which a lone check holds to a column from its foot
  (y 0) to its top (y 1); the scene's check that the bark is solid just above the trunk's foot stays.
- **The sun's direction never handed to the shaders** (the rim light, the flash and the light
  through a petal from a fixed direction): `debug()` gives the direction the shaders have, and the
  check holds it to the sun's direction as the camera saw the frame.
- **The petals drawn one-sided**: the check drew a petal alone with a material of its own, so the
  scene's could be anything. The scene's petal and blossom materials are now made by
  `petalMaterial` and `blossomMaterial`, which the lone checks use too. Drawn with the scene's own
  material the lone petal was white all over (the sun's glint off a petal facing it), so its two
  sides could not be told apart; the shader's sun is now put across the picture for those two shots,
  and the light is weaker, so that only the lit material is compared.

Four checks were also added for breaks that were caught only by chance or by one check: the
boughs swelling with the idle animation, a peak while the tree blossoms again whipping it harder
than one while it is bare, the ring a thump makes at Petal density 0 and 100, and no gust turning
the blossom pale at Wind strength 0. Run again: the three caught.
