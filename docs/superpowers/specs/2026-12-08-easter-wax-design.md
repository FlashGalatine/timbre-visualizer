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
  ruling rings dividing it into seven courses (five on the small page, where no rings are drawn).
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
- **The nest** of birch and willow twigs and dry grass with a moss lining lies at the front right (1.3,
  0.15), holding finished eggs on their sides (ivory, yellow, orange and red ornament on dark varnished
  grounds), made at build by the scene's own writing arithmetic on seeded made-up voices.
- **The hare** (the owner's third ruling) lies hidden in a tuft of long spring grass behind the
  nest, the grass trailing back along the way it bolts; usually only its ears show. There is never a face or an eye.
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
  plain shell and speech is written as words with gaps (measured under Node: a voice of short words
  with pauses writes 40 of its course's 64 cells, in 18 runs).
- **The motif** in Mixed (the default) is chosen word by word by the balance of the low runs (0-2),
  the mid (3-5) and the high (6-7) at a word's start: a low-led band of lozenges between edge lines,
  mid-led wolf's teeth, high-led wheat ears (64%, 67% and 67% of the cells of a made-up low-, mid- and
  high-led voice). A motif lasts at least 0.5 s and changes only at a gap or after 1.5 s.
- **The pitch moves the carriage.** It is read with Valentine's `pitchAbove` (the 12 lowest log
  bands above a floor each band learns; number for number the same function), and followed three
  ways: at 0.8 a second for the course, at 3 for its finer movement, at 0.25 for its drone. The course
  it holds is round((pitch - 0.1) x 7.5) of seven (the same share of five on the small page), held by
  the kit's `heldPlace`; the collar glides there on a damped spring (3 Hz, damping ratio 0.6: half way
  in 0.05 s, over by 5.9% of the way, settled within 5% by 0.22 s, under Node), and the pen lifts while
  it travels (no cell is written while it does). A voice is placed after 1 s of it and writes a turn in
  its home course, then a turn in the course beside it on the side of it the pitch sits on (taken as
  that belt starts), and back; so the arm is never more than a course from where the pitch asks, and of
  two voices more than two courses apart the higher's arm is never under the lower's, however long the
  talk (three minutes of a made-up 150 Hz and 220 Hz voice under Node: courses 2 and 3 against 4 and 5;
  on the small page 1 and 2 against 3 and 4; and 48 pairs of steady voices 2.05 to 3.25 courses apart,
  90 s each on both pages). Voices closer than that can write in each other's courses, so the arm
  shows a pitch to within a course: two voices half a course apart (2.0 and 2.6 of seven) cross in 44%
  of three minutes' steps (Node). A made-up 150 Hz voice writes all of its first 12 s in course 2 and a 220 Hz voice
  in course 5, the arm's tip at 1.021 against 1.512 (a course is 36.4 px on the 1920 page); on the
  small page courses 2 and 3, the arm 10.6 px higher; the recorded voices of
  `tools/input-replay.mjs` the same courses, the bead 109 px higher on the 1920 page (render suite).
  Within the held course the pitch's rise and fall bends the belt (weak point 6, below).
- **The level is the bead**: its glow and size from 0.25 in silence to 1 loud, the level followed
  twice over, up at 3 a second and down at 1.5, so it swells with the voice (63% of the way in 0.72 s,
  90% in 1.30 s) and no syllable, kick or beat pulses it (a level beating 2.2 to 8 times a second swings
  it 0.028 at the most, and its light on the shell, which follows it and not the level, 0.020 of 0.65,
  under Node; its light, drawn alone, pulses once a second at the most under the
  recorded talk, music and kick at Gain 100% and 200%, render suite); the fresh trail cools over 0.8 s
  written quietly to 1.6 s loud; the key light goes from 0.8 to 1.25 with the kit's slow level (its
  intensity 1.92 in silence and 3.00 after 5 s of a loud sound, read from the scene in the render suite).
- **The syllables and the bass are the nest** (the old effect's toss): each nest egg rocks on its
  own damped spring (1.6 Hz, damping ratio 0.15); the kit's beat kicks them, weighted by the low runs
  times the level, each after its own delay of 0 to 0.12 s; a strong low syllable hops one 0.06 to
  0.12 up, at most one each 0.5 s (48 hops in 30 s of a deep made-up voice, the nearest 0.6 s apart).
- **The treble** over its own floor (Summer's sibilants) trembles the catkins (at most one shiver
  each 0.6 s) and slides a soft gleam across a nest egg's varnish (each egg at most once each 0.6 s).
  These are checked by what they move and draw, not by their counts (under Node: a shiver's step
  changes the catkins' swing 0.35 on the mean, no other step more than 0.07; the gleam is handed to the
  egg's shell, 0.8 in full).
- **The hare hears strong syllables** (a beat with the level over 0.6) as Bunny chance allows.
- **Music**: the pen takes a sound as music while its clearness, as followed (the kit's `clearOf` at
  1.2 a second up and 0.6 down), is under about 0.43, where it counts as half a voice (the voice's own
  colour shows in the ear from 0.25 and wholly from 0.6): it holds the middle course with a level line
  and writes an unbroken belt, each beat a bolder tooth or grain (made-up music: 64 of 64 cells of the
  middle course, and with a beat the kit hears each half second 51 of them 0.25 bolder than the same
  music without its beats; the recorded music: 60 of 64, render suite; a 220 Hz sound held at a clearness of
  0.40 for 40 s is written in the middle course only, at 0.45 in its own course 5, under Node).
- **Silence**: the egg turns on, the bead breathes (0.220 to 0.306 at 0.25 Hz, measured), an ear
  twitches every 3 to 6 s (swinging up to 29 degrees in 20 s), a nest egg settles with a tiny rock
  every 5 to 8 s (at 6.0 and 12.6 s), the catkins sway (0.08 radians), the camera drifts (under Node).
- **Mic off with Idle animation on**: the collar writes half a turn in each course, middle first,
  then out by belts, a calm continuous meander (the endless line); dips happen, no reveal ever comes.
  With the mic and Idle animation both off nothing moves, not even the camera.
- **The writing remembers**: old cells are overwritten when the pen writes them again; every 64
  cells of writing (16 s) the egg is dipped a stage (at 64, 128 and 192 cells, measured); a cell more
  than 180 s old wears away by 200 s, so an hour of talk with no knock leaves the last few minutes
  (43% of the egg written at the end of an hour of a voice sweeping slowly through its range, no cell
  older than 201 s). At a knock the wear is held as it is: the finished egg keeps it, in the ring, in
  flight and in the nest (the shell wears each egg by its own clock), and nothing is cleared from it
  (under Node, cells 199.25 s old at the knock, which the wear's pass would clear 2 s later, are kept;
  in the render suite a finished egg's lines, written 184 s before its knock, are as they were 15 s
  later in the nest, where by the live clock they would be gone).

## The thump: the last dip and the reveal

A hard peak of the mic is heard by the shatter machine, as in every thump scene, its threshold the
new Reveal sensitivity by DNA's rule. From the knock:

- 0 to 0.15 s, the stop: the lathe stops, the egg rocks a little in its ring (5 Hz, 0.02 radians),
  the arm swings back and lifts the pen; the nest eggs jolt; the hare's ears shoot up (on their spring,
  1.21 times as long 0.08 s after the knock, under Node).
- 0.15 to 1.35 s, the last dip: a glossy dark dye (this egg's ground: black, forest, indigo or
  oxblood by turns) climbs from the foot to the crown, its waterline a wavy meniscus; the wax stands
  proud and glints. From 0.3 s the hare bolts (Settings), gathering from wherever it was: in its form,
  part way through a hop, or sitting up (then it turns, crouches and drops into the grass, whole).
- 1.35 to 1.7 s the film drains, leaving the egg matte and dark.
- 1.7 s the lathe turns again, the shorter way to the most-written quarter, 8 s a whole turn and
  2.4 s at the least, its speed eased in and out over a quarter each, so it is never faster than a
  turn in 6 s and face-on by 5.7 s at the latest (5.08 s at the latest in 40 set pieces under Node,
  0.1667 turns a second at the most).
- 2.0 to 2.4 s a ring of warmth settles round the crown; 2.4 to 4.4 s it travels down to the foot,
  the wax glistening molten once at each place at its front and wiping away just behind it, each
  line coming out in the colour it was drawn over.
- 5.8 to 6.4 s the varnish: one soft gleam sweeps across from left to right, and the surface is
  glossy; to 7.0 s the hold, the finished egg turning slowly (a turn in 24 s).
- 7.0 to 8.2 s the finished egg lifts off its ring, floats on an arc and is laid on its side at the
  front of the nest, keeping the wear it had at the knock; the nest eggs shift to make room, and if the
  nest is full the oldest sinks into the lining over 1.2 s (1.18 s measured under Node; at Egg count 0 it is laid in the moss at the stand's foot, the one there
  before sinking away). The old bead is spent as the egg goes.
- 7.6 to 8.8 s a fresh ivory egg is lowered into the ring from 0.45 above it, fading in over its
  first 45% (weak point 5, below), its shadow fading in with it (the eggs' shadow is three's depth
  material with each egg's fade and clip put on it, a 4x4 ordered dither of the shadow map's texels
  under the fade, which the soft shadow's filter smooths into an even part shadow: render suite, the
  frame it comes into the ring 0 pixels from the same frame without it, and at fades of 0.33, 0.49
  and 0.67 the share of its shadow cast 0.29, 0.48 and 0.67, spreading 0.06 to 0.09 where a hash of the
  map's texels left a grain spreading 0.15); 8.2 to 8.8 s a new bead gathers; from 7.6 s the hare's ears rise
  in the tuft again.
- 9.1 s the lathe eases back to its own pace and the pen writes again.

At every height of the shell the dip's darkening comes at least 1.32 s before the melt's brightening,
and the glisten at least 1.72 s before the varnish's gleam (read from the scene as it steps, under Node),
as the brief's flash rules ask. A peak while the set piece is on, or in the 10 s after the voice is answered again (its
rest), is an accent: during the set piece the nest eggs jump with one gleam on their varnish and the
hare's ears flick; during the rest the pen stamps a rosette (six drop strokes round a dot in three
opposite pairs sized by the low, mid and high rows: 0.89/0.37/0.30 under a made-up low-led voice and
0.35/0.44/0.97 under a high-led one) into the current course, with one press of the bead; a rosette the
pen has not written 2 s after its accent (no one talking) is let go, and a reveal lets it go. Accents come at most once each 1.5 s and six to a set piece and its rest. The first peak heard
after the rest brings the next reveal. A peak in the first 0.4 s after the mic comes on, or after
it is asked for again, is not heard (DNA's rule). With the mic turned off midway and Idle animation
on, the set piece plays out; with Idle animation off as well, it stops where it is and plays out once
the mic is back.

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
| `eggCount` | 0 to 100, 50 | How many finished eggs lie in the nest: Egg count / 10, rounded (0, 5 and 10 at 0, 50 and 100; at most 6 on the small page). 0: no nest, and each finished egg is laid in the moss at the stand's foot. Moved while running, eggs rise out of or sink into the lining at 4 a second (0.27 s and 0.25 s measured), and every seat is kept filled: lowered and raised again while its eggs still sink, a seat left empty is filled as soon as a slot is free (100, 0 and 100 0.3 s apart, or the slider dragged down and back, leave the nest full, under Node). Kept, with any saved value (it was how many eggs bounced). |
| `patternStyle` | 0 to 100, 75 | The hand the pen writes in: stripes 0-24 (eight hair-fine rings, one per run), dots 25-49 (wheat ears, grain k as big as run k's row), zigzag 50-74 (wolf's teeth filled to the low runs' share, doubled by the mid, fringed with needles by the high), mixed 75-100 (the motif chosen word by word). The cells store the voice, not drawn wax, so the hero shows all its writing in the current style, cross-fading over 0.6 s when moved; a finished egg keeps the style it was finished in. Kept, with any saved value. |
| `bunnyChance` | 0 to 100, 50 | How bold the hare is. 0: no hare (the tuft only sways, and shivers at the knock). Above 0: the ears stand in the tuft and swivel to loud syllables, a strong syllable hops it with a chance of Bunny chance / 100 (at most one hop each 6 s, each 3 s at 100), and at the knock it bolts in three bounds through the long grass along its way, only its back, ears and scut rising over the grass's tops (the hare is not drawn under them, the cut following the grass's tops, a little lower toward the end of its way; its lower legs never show, under Node). At rest only its ears are drawn (in its form and on a hop). At 100 only: on a loud phrase it may sit up for 1.5 s, darkened to 0.45 and rim-lit in silhouette (at most once each 10 s), and the third bound of the bolt leaps clear of the grass, the whole hare seen at its top, rising out of the grass and dropping back in. It never pops into view (render suite: its pixels change by at most 0.38 of its largest in a frame, where a whole hare popping out of the grass was 0.79). Kept, with any saved value. |
| `revealSensitivity` | 0 to 100, 50 | How hard a peak must be to bring the reveal, by DNA's rule (`TimbreHelix.threshold`): never at 0, a peak of 0.9 at 50, 0.5 at 100. New. |
| `cameraDrift` | 0 to 100, 50 | Valentine's two slow waves (0.085 radians at 0.11 a second and 0.035 at 0.27) at 50, none at 0, twice as far at 100; followed at 0.3 a second. New. |

Trail veil no longer changes this scene (it asks the kit for no afterglow); the shared Scene
placement sliders apply.

## On the small page and over a light backdrop

On a canvas under 520 pixels high the frame is 4.4 by 2.85, there are 5 courses and 24 cells a turn
(a unit motif 12.8 px wide on the egg's belly, a course 10.6 px high: measured under Node), the
ornament draws its simple forms (below), the bead and its halo are 1.5 times as large, at most 6 nest
eggs are drawn, each 1.3 times as large, the hare's ears are 1.6 times as thick, the long grass along
its way and its bounds through it are 1.35 times as high and its blades 150, not 90 (so the grass is
seen past the nest's larger eggs, and the bolting hare's back moves through it: render suite, its lower
edge lies on the grass, the nest or its eggs in 75% of its columns at Bunny chance 50, 56% in the third
bound, where with the 1920 page's grass it was 21%, cut flat in open air), there are 8 larger
catkins and no primroses. The egg is 341 px tall on the 1920 page and 71 px on the small one.
Everything is framed clear of the canvas's fade (the outer 1% at the sides and 1.5% at the top and
foot, coming in over 2.5% and 3% more, Lunar's rule) with the camera drifting its furthest; pushed
off the canvas by Scene placement the scene fades out before the edge (render suite: no pixel lit
in the outer 3 px on any of the three pages through talk and a set piece at every setting's most,
nor at Scene placement x 100 and size 200).

Every egg keeps its outline over a dark page and a light one. Measured in the render suite, CIE76 dE
of the outline (the outline pixel and the two inside it, against the grey), the least of twenty
rows: the fresh ivory 22.0 over grey 30 and 28.2 over grey 217; the madder red 14.2 and 25.1; the
wet dark egg of the knock 16.4 over grey 30 and 30.9 over 217; mid-melt (3.0 s) 13.6 over 217 and
17.9 over 30; through the varnish (every frame, 5.8 to 6.4 s) 15.2 over 217 and 20.4 over 30 at the
least, on the small page 14.7 and 28.6; the finished egg at the hold 21.0 over grey 217 and 21.6 over 30, one written for 36 s (its
lines mostly ivory and yellow) 21.3 and 24.0, the red egg written for 84 s 20.4 and 23.5; on the
small page the ivory 28.1 and 21.3.

## How it is made

`overlay/easter.js`, valid as a classic script and as a module, assigns `globalThis.TimbreEaster`:
all of its arithmetic as pure functions over the scene's state (`createWax(seed)`), stepped at 1/60 s
(six steps a frame at most) from its own seeded generator, with no clock and no `Math.random`;
`dress()` reads the state into what is drawn (the eggs' matrices and per-egg values, the rig, the
hare's sculpted body, the catkins, the halos, the uniforms), with three.js's own matrix arithmetic,
so the scene is dressed under Node too; `definition()` last. The factory file is the kit's one line.
The writing lives in one float texture (14 eggs x 7 courses x 64 cells, four texels a cell); a course
the pen writes is sent alone (`copyTextureToTexture`, one row of 256 texels, from the eggs'
`onBeforeRender`), the whole texture only when the scene is laid out (render suite: at most one row
a frame while talking). The shell is one shader on one lathe mesh, instanced for every egg; the hare
is one mesh whose 324 points `dress()` works out from its pose. Every part is in the scene from the
first frame (the hare and the melt's ring drawn at nothing), so no program is made at a knock (18 on
the first frame, the eggs' shadow material among them, none after, render suite). Script time a frame
with every setting at its heaviest: about 1 ms (render suite: 1.04 ms talking, 1.01 through a set
piece, its 99th percentile 1.50).

## What had to be better than the spike

1. **The sitting hare** is sculpted: one smooth body swept along an 11-point spine through the
   haunch, the back, the shoulders, the neck and a long head held nose forward, its sections ellipses
   of their own depth and width (widest at the haunch), with long spoon-shaped ears rising 0.34 over
   the head (dark-tipped, pale-edged), forelegs, hind legs and a scut; 324 points and 588 triangles,
   every one facing out (Node). The same body, posed from four key spines (low in its form with its
   head up, sitting, gathered, stretched), runs the bolt, the hind feet landing ahead of the forefeet.
   Sitting up it is darkened to 0.45 and rim-lit against the light; never a face or an eye.
2. **The wet dark egg over a dark page**: a dark ground's edge catches the sky in a band just inside
   the outline, so the wet egg of the knock keeps its outline over grey 30 (least 16.4 against the
   spike's 11.7), and its wet reflection is held down a little so it does not melt into a light page
   (30.9 over 217).
3. **The finished black egg over a light page**: the last rows of a dark egg's outline are drawn down
   and no highlight (the varnish's reflection or the lights' specular) is let onto them; while the
   varnish's gloss is part way (its roughness passing the middle, when the sky's reflection spreads to
   the outline) that cut reaches further in; the varnish's gleam is kept off a dark egg's outer half
   (on the small page the outline's few pixels reach that far in); and the revealed lines darken toward
   a dark egg's outline, so a pale line does not fade into a light page where it crosses it. So no row
   is lost over grey 217: at the least 21.0 on the finished egg at the hold, 15.2 through the varnish
   (14.7 on the small page, every frame), 13.6 mid-melt, 21.3 and 20.4 on eggs written for 36 s and
   84 s, against the spike's 11.4. (Before the first review the gloss took it to 9.2 and an egg written
   for 30 s to 11.0; before the second, the gleam passing the small page's limb took it to 5.2.)
4. **The small page**: 24 cells a turn in place of 32, so a unit motif is 12.8 px wide; strokes never
   under 2 px (the floor is told the shader in its own pixels, and the kit draws the small page 4 times
   over, so 4 of them a half-width: render suite, its thinnest stroke, the endless line, 2.66 px wide at
   the least of most columns as measured with its antialiasing, which adds about 0.6 px; a floor of
   1.5 px measures 2.07; before the second review it was told 1, a floor of half a pixel, and the line
   measured 1.23); stripes become 4 rings (run together into one band when quiet), ears 3
   grains, teeth solid with no needles, the rosette a single bold drop flower, no ruling rings (render
   suite: each form alone differs from the large page's in 254 to 857 pixels off the rings' rows, and
   with the large form once more in 1 to 202).
5. **The fresh egg** no longer rises through the ring (an egg wider than the ring, cut flat at it,
   read as a mushroom cap on the stand): it is lowered into the ring from 0.45 above, fading in over
   the first 45% of the way. Measured in the render suite as it comes down, the eggs alone drawn: its
   lowest rows are at most 62% as wide as its widest (an egg's own foot; a cap cut flat would be 100%).
6. **The lively belt**: the bend is the fine pitch's departure from the voice's drone, in courses of
   seven, past a dead zone of 0.12 of a course and in full at 0.35, up to a quarter course either way,
   the ornament's height giving way to it. Under Node on made-up voices: a monotone 0.000 of a course
   on the mean, one jittering 0.04 from syllable to syllable 0.025, a lively voice (0.09 either way at
   0.35 Hz) 0.148 (5.4 px on the 1920 page; 0.124 of a course on the small page). The spike's figures
   were 0.27 against 0.142 of its own offset, about 2 px apart.
7. **The cross-fade between pattern styles** over 0.6 s: the hero's whole writing fades from the
   old hand to the new (render suite: 833 pixels of the egg changed 0.3 s after a move and 1150 at
   0.8 s, against the same run with no move).
8. **Light pulses counted from rendered frames** over the egg's box and the whole canvas, with
   everything drawn, and over the bead's box with only the bead and its halo drawn, in silence, talk,
   music, the recorded kick, talk, music and the kick at Gain 200%, a level beating 3 and 6 times a
   second, a set piece, a set piece under peaks and Idle animation: one in any second at the most over
   each (the rule is two), WCAG's general flashes at most 1 and its red
   flashes 0 in any second (render suite; the limits one general flash and no red flash). The bead's box read with everything drawn (the egg's limb
   where the wax is laid, the stylus, the bead's light on the shell) still counts 3 small pulses in a
   second under the recorded music at Gain 200% (rises of 0.01 to 0.02 at the threshold of 0.01, from
   the bolder cells written on its beats), not the bead's own; it is not limited.
9. **Frame-rate determinism**: the scene steps at 1/60 s from what has accumulated, a beat kept until a
   step takes it; under Node a run of talk and a thump heard at 30, 60 and 165 frames a second (the
   sound made at each rate as the kit hears it, 66 beats each) ends in the same stage with the lathe
   within 0.0065 radians, the nest hops within one (17, 16, 16) and the cells written within one, and in
   the render suite in the same place with the same cells written.
10. **The small page's simplifications** (4, above).

## Departures from the brief

- The frame is 4.6 by 2.85 round (0.25, 0.83, 0) and 4.4 by 2.85 on the small page, not 5.2 by 3.0
  round (0.15, 1.05) and 4.6 by 2.65 (the spike had 4.6 by 2.75 round (0.25, 1.0) and 4.4 by 2.65,
  which put the nest's front and the moss's grass in the canvas's fade on the small page). The nest
  lies at (1.3, 0.15), not (1.3, 0.35), and is 1.15 times as wide at ten eggs, not about 1.24; its
  twigs are shorter and kept above the moss; the hazel twigs end at 2.04 and 1.93, not 2.25 and 2.12.
- The ivory is `#ecdcc0` with an edge of `#9f8a68` (the spike's), not `#efe6d3` and `#cfc3ab`, so the
  ivory limb holds over grey 217.
- The small page has 24 cells a turn, not 32 (weak point 4), and strokes never under 2 px, not 1.5.
- The pitch's finer movement is followed at 3 a second, not 1.5, and measured from a drone followed
  at 0.25 (weak point 6); at 1.5 a lively voice's bend was a third of what it is now.
- The set piece is longer and its times after the drain move: the lathe is face-on by 5.7 s at the
  latest, not 4.8 (a half turn cannot be made in 3.1 s at a turn in 6 s with its speed eased in and
  out); the warmth settles 2.0 to 2.4 s and the melt runs 2.4 to 4.4 s, not 1.7 to 2.0 and 2.0 to
  4.2; the varnish's gleam 5.8 to 6.4 s, not 4.2 to 4.8; the hold to 7.0 s, the flight 7.0 to 8.2 s,
  the fresh egg 7.6 to 8.8 s, the new bead 8.2 to 8.8 s, the answer at 9.1 s, not 8.5. So the dip's
  darkening and the melt's brightening are more than a second apart at every place, and the glisten
  and the gleam at least 0.6 s apart, as the brief's flash rules ask.
- The fresh egg is lowered into the ring, not raised through it (weak point 5).
- With the mic off and Idle animation on the collar writes half a turn in each course in turn (the
  spike's), not a glide through the courses once each 14 s, which left a stray mark in each course.
- The pen waits for about 1 s of voice before it writes, so the register can be placed (the spike's).
- Music writes in the middle course only, never stepping out to the courses beside it as a voice's
  belts do (our call: the brief's one unbroken level belt).
- A Bunny chance above 0 but under 50 still bolts at the knock (the brief described 0, 50 and 100
  only; our call: a timid hare bolts too; a knock at Bunny chance 20 bolts it, under Node).
- The bead follows the level twice over, up at 3 a second and down at 1.5, not once at 4 and 1.5,
  which pulsed its light three times a second under a kick (the first review; the brief asks that it
  follow the level smoothly).
- A voice's belts are its home course and the course beside it toward its pitch, by turns, not out
  through the courses round it (0, +1, -1, +2, ...), which after a minute put a 150 Hz voice's arm above
  a 220 Hz voice's (the first review; the owner's first ruling has the arm's height show the pitch). The
  egg is written in two courses a voice, the later turns over the earlier.
- The long grass runs from the hare's tuft along the three bounds of its bolt, and the hare is not
  drawn under its tops, so only its back, ears and scut rise over them (the owner's third ruling; the
  spike's bolt left the tuft and showed the whole hare at any Bunny chance). At Bunny chance 100 the
  third bound leaps out of the grass and back into it, the cut kept at the grass's tops (the first
  review's cut was taken away at that bound's start, so the whole hare popped into view at once). On the
  small page the long grass and the bounds through it are 1.35 times as high and the grass's blades
  150 (our call: at the 1920 page's height the nest's larger eggs hid the grass, and the hare's back was
  cut flat in open air).
- A rosette the pen has not written 2 s after its accent is let go (our call: the brief's rosette
  comes with the bead's press, not a minute later on the next egg).

- The writing is sent a course at a time with `copyTextureToTexture` (three.js 160 has no update
  ranges for a texture), one row of 256 texels, not "a few texels".
