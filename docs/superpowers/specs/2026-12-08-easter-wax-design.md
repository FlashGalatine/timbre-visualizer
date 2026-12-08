# Easter Eggs: Written in wax

Date: 2026-12-08. Effect id: `easter-eggs` (unchanged). One of the eighteen seasonal scenes that are
being rebuilt as floating 3D scenes on the scene kit; the 3D successor of the 2D Easter eggs.

A throwaway spike was shown in the gallery (`_audits/2026-12-07/easter-spike`): silence, quiet
talking, talking at 10 s beside 60 s, a dip caught half way, a loud phrase, a voice at 150 Hz beside
one at 220 Hz, music, the knock at 0.8, 3.0, 5.0 and 7.0 s, the egg cleared and answering again, a
light backdrop, the 300x220 page, closeups, the four pattern styles and the settings. The owner said
to build it, with three rulings (2026-12-08): the writing rig is the turned-ash post and arm holding
the brass stylus, the arm's height showing the pitch; the wax while talking is warm near-black wax,
so the knock's reveal is the payoff; the hare is ears in the grass and its back on the bolt, plus
sitting up in silhouette on a loud phrase at Bunny chance 100 only, and the sitting hare must be
properly sculpted. The spike's README named six weak points (the crude sitting hare; the wet dark egg
near-black on a dark page for about 2 s; the finished black egg losing an outline row over a light
page; strokes at the 1.5 px floor on the small page; the fresh egg rising like a mushroom; the lively
belt too subtle) and four things it did not do (the cross-fade between pattern styles, light pulses
counted from rendered frames, frame-rate determinism, small-page simplifications). This is the spike,
built to the standard of Valentine's Day, with those ten worked on and each measured. Where the
spike, the owner and the brief said nothing, the choices are ours, and are marked "our call".

## What it replaces

A row of 4 to 14 pastel eggs (4 plus 10 times Egg count's share) on an unseen ground line near the
canvas foot, tossed up at random by bass beats, falling back, bouncing and rolling, the treble
sparkling on them. Pattern style stepped through stripes, dots, zigzag and mixed at 0, 25, 50 and 75.
A small pixel bunny at the lower left hopped on strong bass jumps (Bunny chance times 0.7). It
painted a pastel sky and a grass strip at the Trail veil opacity, read the old 750 Hz slices, and
kept its own colours. Settings: `eggCount`, `patternStyle`, `bunnyChance` (50, 75, 50).

## What it is

A floating still life of an egg being written in wax-resist. There is no sky and no backdrop: the
stream's own picture shows through, and everything is a solid lit thing (moss, wood, brass, wax,
shell, twig, fur) with light added over it.

- **The ground.** A cushion of moss and short spring grass, its top at y 0, feathered to nothing
  over its outer 0.35 with a little light of its own at the rim; primroses (notched five-petal
  flowers on rosettes of crinkled leaves) at its front left.
- **The hero.** A little left of centre (x -0.3) a turned ash stand, a spindle with an open ring at
  its top, holds one goose egg, pointed end up, 1.55 tall and 1.07 wide, its middle 1.2 above the
  moss. Egg and stand turn together like work on a lathe, a turn in 16 s, the front moving left to
  right. A fresh egg is ivory with fine pores, a soft darkening at grazing angles, and hair-fine wax
  ruling rings dividing it into seven courses (five on the small page).
- **The writing rig** (the owner's first ruling). At the left a turned ash post 1.9 tall carries a
  sliding collar and a short arm; the arm's brass stylus touches the egg's left limb, with a bead of
  molten beeswax glowing at its tip. The collar slides the arm to the course being written; the arm
  reaches further toward the narrow shoulder, and has a little play and settle when it moves.
- **The wax** (the owner's second ruling). As the egg turns, the stylus lays wax ornament in a belt
  round the course it is held at. The ornament comes round onto the face glowing amber and cools to
  glossy near-black wax standing a hair proud of the shell.
- **The dyeing.** Every 16 s of writing the egg is dipped a stage: ivory, yellow, orange, madder
  red, holding at red. A dip is a glossy waterline climbing the shell; the wax lines stay dark
  through every dip and each remembers the colour it was drawn over.
- **The nest** of birch and willow twigs and dry grass with a moss lining lies at the front right,
  holding finished eggs on their sides (ivory, yellow, orange and red ornament on dark varnished
  grounds), made at build by the scene's own writing arithmetic on seeded made-up voices.
- **The hare** (the owner's third ruling) lies hidden in a tuft of long spring grass behind the
  nest; usually only its ears show. There is never a face or an eye.
- **The catkins.** Two hazel twigs behind the egg with dangling yellow-green catkins and specks of
  hazel's crimson flowers.
- **The light** is a soft spring morning: a warm key from the front left 35 degrees up, a cool sky
  fill, a pale rim light from behind right, one 512 shadow map, and a soft environment made in code
  for the varnish and the wax gloss.

## What the sound does

- **The ornament hears the voice's shape** through Summer's ear (as Valentine's): the eight runs of
  three log bands (84 Hz to 4.4 kHz), each against its own running average and spread, what all
  eight share taken out, the voice's own colour kept beside it, so Gain and a hot mic do not change
  the pattern. The pen writes in cells, 1/64 of a turn (0.25 s) on the 1920 and 1440 pages and 1/24
  (0.667 s) on the small page. A cell stores the eight rows averaged over its time, its weight (the
  kit's flame), its motif, the dye stage it was written in, its line's bend and when it was written.
  A cell is written only if the voice was over the gate for half its time, so pauses are left as
  plain shell and speech is written as words with gaps.
- **The motif** in Mixed (the default) is chosen word by word by the balance of the low runs (0-2),
  the mid (3-5) and the high (6-7) at a word's start: a low-led band of lozenges between edge lines,
  mid-led wolf's teeth, high-led wheat ears. A motif lasts at least 0.5 s and changes only at a gap
  or after 1.5 s.
- **The pitch moves the carriage.** It is read with Valentine's `pitchAbove` (the 12 lowest log
  bands above a floor each band learns). The course it holds is round((pitch - 0.1) x 7.5) of seven
  (scaled to five on the small page), held by the kit's `heldPlace`; the collar glides there on a
  damped spring (3 Hz, damping ratio 0.6), and the pen lifts while it travels. A 150 Hz voice writes
  in course 2 and a 220 Hz voice in course 5. Within the held course the pitch's finer movement
  bends the belt's centre line by up to a quarter of a course either way (weak point 6, below).
- **The level is the bead**: its glow and size from 0.25 in silence to 1 loud, up at 4 a second and
  down at 1.5; the fresh trail cools over 0.8 to 1.6 s, longer when loud; the key light goes from 0.8
  to 1.25 with the kit's slow level.
- **The syllables and the bass are the nest** (the old effect's toss): each nest egg rocks on its
  own damped spring (1.6 Hz, damping ratio 0.15); the kit's beat kicks them, weighted by the low runs
  times the level, each after its own delay of 0 to 0.12 s; a strong low syllable hops one 0.06 to
  0.12 up, at most one each 0.5 s.
- **The treble** over its own floor (Summer's sibilants) trembles the catkins (at most one shiver
  each 0.6 s) and slides a soft gleam across a nest egg's varnish (each egg at most once each 0.6 s).
- **The hare hears strong syllables** (a beat with the level over 0.6) as Bunny chance allows.
- **Music** (the kit's clearness under 0.25, wholly a voice from 0.6): the pen holds the middle
  course with a level line and writes an unbroken belt, each beat a bolder tooth or grain.
- **Silence**: the egg turns on, the bead breathes (0.2 to 0.3 at 0.25 Hz), an ear twitches every 3
  to 6 s, a nest egg settles with a tiny rock every 5 to 8 s, the catkins sway, the camera drifts.
- **Mic off with Idle animation on**: the collar writes half a turn in each course, middle first,
  then out by belts, a calm continuous meander (the endless line); dips happen, no reveal ever comes.
  With the mic and Idle animation both off nothing moves, not even the camera.
- **The writing remembers**: old cells are overwritten when the pen writes them again; a cell more
  than 3 minutes old wears away over 20 s.

## The thump: the last dip and the reveal

A hard peak of the mic is heard by the shatter machine, as in every thump scene, its threshold the
new Reveal sensitivity by DNA's rule. From the knock:

- 0 to 0.15 s, the stop: the lathe stops, the egg rocks a little in its ring (5 Hz, 0.02 radians),
  the arm swings back and lifts the pen; the nest eggs jolt; the hare's ears shoot up.
- 0.15 to 1.35 s, the last dip: a glossy dark dye (this egg's ground: black, forest, indigo or
  oxblood by turns) climbs from the foot to the crown, its waterline a wavy meniscus; the wax stands
  proud and glints. From 0.3 s the hare bolts (Settings).
- 1.35 to 1.7 s the film drains, leaving the egg matte and dark.
- 1.7 s the lathe turns again, never faster than a turn in 6 s, so that the most-written side comes
  face-on by 4.8 s.
- 2.0 to 2.4 s a ring of warmth settles round the crown; 2.4 to 4.4 s it travels down to the foot,
  the wax glistening molten once at each place at its front and wiping away just behind it, each
  line coming out in the colour it was drawn over.
- 4.8 to 5.4 s the varnish: one soft gleam sweeps across from left to right, and the surface is
  glossy.
- To 6.6 s the hold: the finished egg turns slowly (a turn in 24 s).
- 6.6 to 7.8 s the finished egg lifts off its ring, floats on an arc and is laid on its side at the
  front of the nest; the nest eggs shift to make room, and if the nest is full the oldest sinks into
  the lining over 1.2 s (at Egg count 0 it is laid in the moss at the stand's foot).
- 7.2 to 8.4 s a fresh ivory egg is lowered into the ring from just above it, fading in as it comes
  (weak point 5, below); 7.8 to 8.4 s a new bead gathers; the hare's ears rise in the tuft again.
- 8.7 s the lathe turns at its own pace and the pen writes again.

A peak while the set piece is on, or in the 10 s after the voice is answered again (its rest), is an
accent: during the set piece the nest eggs jump with one gleam on their varnish and the hare's ears
flick; during the rest the pen stamps a rosette (six drop strokes round a dot in three opposite pairs
sized by the low, mid and high rows) into the current course, with one press of the bead. Accents
come at most once each 1.5 s and six to a set piece and its rest. The first peak heard after the
rest brings the next reveal. A peak in the first 0.4 s after the mic comes on is not heard (DNA's
rule). With the mic turned off midway and Idle animation on, the set piece plays out; with Idle
animation off as well, it stops where it is and plays out once the mic is back.

## Colours

Its own; the palette does not recolour it. Shell ivory `#ecdcc0`, its grazing edge `#9f8a68`; dye
stages yellow `#e9bd3a`, orange `#e0782a`, madder red `#b3261e`; knock grounds black `#17120f`,
forest `#1f3b27`, indigo `#1d2550`, oxblood `#5e1714`; wax molten amber `#f0a640`, cooled `#2b1d14`;
the bead's light `#ffb054`, the melt's warmth `#ffcf8a`; ash `#c9ad86` with grain `#8e7354`, brass
`#c49a4c`; moss `#4d7a2c` to `#6f9a3a`, grass `#5c8f3a` to `#86b04a`, straw `#c8b27a`; primroses
`#f1e3a0` with a `#e8b83a` eye; nest twigs `#6e5236` to `#9a7a52`, dry grass `#bfa676`, lining
`#5c7a2e`; the hare's ears `#8b7456` tipped `#1d1916` and edged `#d8c8a8`, its back `#5a4430`, the
scut `#efe9de`; catkins `#c9c35c`, hazel `#5a4632`, hazel's flowers `#b0263a`.

## Settings

| Setting | Range, default | What it does |
|---|---|---|
| `eggCount` | 0 to 100, 50 | How many finished eggs lie in the nest: Egg count / 10, rounded (0, 5 and 10 at 0, 50 and 100; at most 6 on the small page). 0: no nest, and each finished egg is laid in the moss at the stand's foot. Moved while running, eggs rise out of or sink into the lining at 4 a second. Kept, with any saved value (it was how many eggs bounced). |
| `patternStyle` | 0 to 100, 75 | The hand the pen writes in: stripes 0-24 (eight hair-fine rings, one per run), dots 25-49 (wheat ears, grain k as big as run k's row), zigzag 50-74 (wolf's teeth filled to the low runs' share, doubled by the mid, fringed with needles by the high), mixed 75-100 (the motif chosen word by word). The cells store the voice, not drawn wax, so the hero shows all its writing in the current style, cross-fading over 0.6 s when moved; a finished egg keeps the style it was finished in. Kept, with any saved value. |
| `bunnyChance` | 0 to 100, 50 | How bold the hare is. 0: no hare (the tuft only sways, and shivers at the knock). Above 0: the ears stand in the tuft and swivel to loud syllables, a strong syllable hops it with a chance of Bunny chance / 100 (at most one hop each 6 s, each 3 s at 100), and at the knock it bolts in three bounds. At 100 only: on a loud phrase it may sit up for 1.5 s in silhouette (at most once each 10 s), and the third bound of the bolt clears the grass. Kept, with any saved value. |
| `revealSensitivity` | 0 to 100, 50 | How hard a peak must be to bring the reveal, by DNA's rule (`TimbreHelix.threshold`): never at 0, a peak of 0.9 at 50, 0.5 at 100. New. |
| `cameraDrift` | 0 to 100, 50 | Valentine's two slow waves (0.085 radians at 0.11 a second and 0.035 at 0.27) at 50, none at 0, twice as far at 100; followed at 0.3 a second. New. |

Trail veil no longer changes this scene (it asks the kit for no afterglow); the shared Scene
placement sliders apply.

## On the small page and over a light backdrop

On a canvas under 520 pixels high the frame comes in to 4.4 by 2.65, there are 5 courses and 24
cells a turn, the ornament draws its simple forms (below), the bead and its halo are 1.5 times as
large, at most 6 nest eggs are drawn, each 1.3 times as large, the hare's ears are 1.6 times as
thick, there are 8 larger catkins and no primroses. Nothing is cut by the canvas edge: everything is
clear of the outer 1% at the sides and 1.5% at the top and foot and comes in over 2.5% and 3% more
(Lunar's rule), whatever the drift and Scene placement do.

## How it is made

`overlay/easter.js`, valid as a classic script and as a module, assigns `globalThis.TimbreEaster`:
all of its arithmetic as pure functions over the scene's state (`createWax(seed)`), stepped at 1/60 s
(six steps a frame at most) from its own seeded generator, with no clock and no `Math.random`;
`dress()` reads the state into what is drawn (the eggs' matrices and per-egg values, the rig, the
hare's sculpted body, the catkins, the halos, the uniforms); `definition()` last. The factory file is
the kit's one line. The writing lives in one float texture (14 eggs x 7 courses x 64 cells, four
texels a cell); a course the pen writes is sent alone (`copyTextureToTexture`, one row of 256 texels),
never the whole texture. The shell is one shader on one lathe mesh, instanced for every egg; the hare
is one mesh whose vertices `dress()` works out from its pose. Every part is in the scene from the
first frame, so no program is made at a knock.

## What had to be better than the spike

1. **The sitting hare** is sculpted: one smooth body swept along a spine through the haunch, the
   back, the shoulders, the neck and a long head held nose down, with elliptic sections of the
   haunch's width, plus long spoon-shaped ears, forelegs and a scut; the same body, posed from four
   key spines (in its form, sitting, gathered, stretched), runs the bolt. Seen dark and backlit with
   a rim, never a face or an eye.
2. **The wet dark egg over a dark page**: the wet dye catches the sky at grazing angles as a wet
   surface does, so its outline holds over grey 30 through the dip and the drain.
3. **The finished black egg over a light page**: the varnish's highlight is kept off the last rows
   of the outline, which are drawn down a little, so no outline row is lost over grey 217.
4. **The small page**: 24 cells a turn in place of 32, so a motif is about twice as wide; strokes
   never under 2 px; stripes become 4 rings, ears 3 grains, teeth solid with no needles, the rosette
   a single bold drop flower, no ruling rings.
5. **The fresh egg** no longer rises through the ring (an egg wider than the ring, cut flat at it,
   read as a mushroom cap on the stand): it is lowered into the ring from just above, fading in.
6. **The lively belt**: the bend is the fine pitch's departure from the slowly followed pitch, past a
   small dead zone, so a monotone writes a level belt; the ornament's height gives way to the bend,
   so a lively voice's belt swings a quarter of a course either way.
7. **The cross-fade between pattern styles** over 0.6 s.
8. **Light pulses counted from rendered frames** over the egg, the bead and the whole scene, with
   WCAG's general and red flash counts.
9. **Frame-rate determinism**: 30, 60 and 165 frames a second agree.
10. **The small page's simplifications** (4, above).

## Departures from the brief

- The frame is 4.6 by 2.75 round (0.25, 1.0, 0) and 4.4 by 2.65 on the small page (the spike's), not
  5.2 by 3.0 round (0.15, 1.05) and 4.6 by 2.65.
- The ivory is `#ecdcc0` with an edge of `#9f8a68` (the spike's), not `#efe6d3` and `#cfc3ab`, so the
  ivory limb holds over grey 217.
- The small page has 24 cells a turn, not 32 (weak point 4), and strokes never under 2 px, not 1.5.
- The set piece's times after the drain move (the warmth settles 2.0 to 2.4 s and the melt runs 2.4
  to 4.4 s, not 1.7 to 2.0 and 2.0 to 4.2; the varnish gleam 4.8 to 5.4 s, not 4.2 to 4.8; the hold to
  6.6 s, the flight 6.6 to 7.8 s, the fresh egg 7.2 to 8.4 s, the answer at 8.7 s), so that at every
  place of the shell the dip's darkening and the melt's brightening are more than a second apart,
  and the glisten and the gleam at least 0.6 s apart, as the brief's flash rules ask.
- The fresh egg is lowered into the ring, not raised through it (weak point 5).
- With the mic off and Idle animation on the collar writes half a turn in each course in turn (the
  spike's), not a glide through the courses once each 14 s, which left a stray mark in each course.
- The pen waits for about 1 s of voice before it writes, so the register can be placed (the spike's).
- A Bunny chance above 0 but under 50 still bolts at the knock (the brief described 0, 50 and 100
  only; our call: a timid hare bolts too).
