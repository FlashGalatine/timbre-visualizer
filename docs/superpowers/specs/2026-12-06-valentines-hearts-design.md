# Valentine's Day: Heartstrings, a heart made of paper hearts

Date: 2026-12-06. Effect id: `valentines-hearts` (unchanged). One of the eighteen seasonal scenes
that are being rebuilt as floating 3D scenes on the scene kit; the 3D successor of the 2D
Valentine's hearts.

A throwaway spike was shown in the gallery: silence, quiet talking, talking later, a loud phrase,
the pause after it, a voice at 150 Hz and at 220 Hz side by side, music, a thump's arrow in flight,
the strike, the gold spreading, the golden heart, the arrow dissolving, the heart cleared and
answering again, talking and the golden heart over a light backdrop and in the 300x220 box, the
ruby with the arrow lodged, a paper heart up close, and the settings (Heart density 0 and 100,
Pulse strength 0 and 100, Cupid chance 0 after a knock, the mic off with Idle animation on). The
owner said "Build it", with three rulings: the arrow stays lodged through the ruby; the ruby hangs
in an open heart-shaped window; a voiced heart is held gold while its band sounds. Seven things were
named to be better than the spike: music turning both lobes; a 150 Hz and a 220 Hz voice looking
different in one still; the threads visibly parting as the arrow passes; the gold wandering over a
minute of talk; a face-on crimson heart of about 70 in luminance over a dark grey without going
pink; the motion (the spin's cadence, no column flashing in step, at most two light pulses a second
counted from rendered frames, the drift's parallax); and what the spike never exercised (peaks in
the set piece, its rest and the flight; the mic off midway with Idle animation on and off; settings
moved while running; the mic off, Idle animation and both off; 30, 48, 60 and 165 frames a second
agreeing; the small page over a light backdrop; and the cause of a 26 ms frame at Heart density
100). This is the spike, built to the standard of the Lunar New Year, with those seven worked on
and each measured. Where the spike, the owner and the brief said nothing, the choices are ours, and
are marked "our call, not the owner's".

## What it replaces

Hearts on the flat 2D canvas: small hearts bubbled up from the bottom edge (Heart density, how
many), one big heart in the middle swelled with the level (Pulse strength, how much), treble
sparkles ran on the hearts' edges, and a gold Cupid's arrow streaked across on a strong bass jump
(the old 750 Hz slices; Cupid chance times 0.6, at least 4 s apart). It painted a veil at the dock's
Trail veil opacity and kept its own rose and red colours (the palette never applied). Settings:
`heartDensity`, `pulseStrength` and `cupidChance`, 50, 50 and 40.

## What it is

One heart hangs in the air, and it is made of hearts. Small paper hearts (crimson, deep rose and a
few garnet on the face, antique gold foil on the back, creased down the middle, with a darker
deckled edge) are threaded through their middles on fine silk threads that come down out of
nothing (each fades in over its top 0.8), and a thread carries hearts only where it lies inside the
outline of one big heart, 4.0 wide and 3.66 high: two staggered layers 0.18 apart on a shallow bow
0.3 toward the camera (places for 19 threads across the front, 0.212 apart, a heart every 0.24
down each; a thread that would carry fewer than three hearts, at a lobe's side, is left out), and a
third layer 0.36 behind the front growing in above Heart density 50. Each thread ends below its lowest
heart in a tiny gold knot. In an open heart-shaped window a little above the middle (the big heart
drawn 0.385 of its size about a point 0.26 above its middle) hangs a ruby-glass heart, 1.02 of the
window wide, on the middle thread, with a warm light inside that beats. The backdrop is the
stream's own: everything is a solid lit thing (paper, silk, glass, gold), with light added over it,
so the heart reads on a dark backdrop and a light one. On the 1920 page 420 hearts hang on 53
threads (17, 18 and 18 a layer), 279 of them at Heart density 50; on a canvas under 520 pixels
high (the 300x220 page), 89 larger hearts on 21 threads in two layers, 46 at 50.

## What the sound does

- **The columns are the voice.** The threads are shared out left to right among the eight runs of
  three log bands (84 to 137 Hz at the left lobe's outer edge, 2.7 to 4.4 kHz at the right's),
  heard through Summer's ear (each band against its own running average and spread, what all eight
  share taken out, the voice's own colour kept beside it, so Gain and the mic's heat do not change
  the pattern). How many columns are voiced is the level's and the syllables' (Lunar's share rule,
  scaled for a heart of 53 columns: 0.02, 0.34 of the level and 0.12 of the syllables, a half at the
  most, the talk held 0.8 s through a gap and let go at 5 a second); which ones is the voice's
  shape: each column's score is its run's row, a tenth of its own mark, a slow wander shared by its
  run, 0.22 more while it is voiced, less 0.6 of its tiredness. A column voiced for long tires (its
  tiredness follows whether it is voiced at 0.15 a second up and 0.06 down) and gives way, so the
  gold wanders over a minute of talk. A voiced column turns its hearts toward their gold, top first
  (a heart takes up its column's turn over 0.05 s and 0.6 s more for each whole of the thread above
  it), and holds them there while its band sounds (the owner's ruling). How high in the heart the
  gold sits is the voice's pitch: at a pitch of 0.41 the gold sits 0.35 of the way up the heart,
  1.2 higher for each whole of pitch, held to 0.2 to 0.8; a heart turns in full within 0.16 of that
  height and not at all past 0.36. The hearts at the outline turn only once their column is voiced
  past 0.35, wholly by 0.85, so the silhouette stays crisp.
- **The pitch is read above what sounds under the voice.** The scene reads it from the 12 lowest log
  bands (60 to 438 Hz) itself, not with the kit's `pitchOf`, which weighs the bands as they come, in
  decibels, so that music 24 dB under the voice, or a hum or a hiss at -60 dBFS, weighs nearly as
  much as the voice and draws the gold down to the tip. Each band is taken back to its power (the
  sampler's 0 to 255 span 70 dB), less its floor taken 6 dB over (the floor the quietest the band
  has lately been: down at once to a quieter look, up 16 of the 255 a second, but not under a voice:
  while a look the kit calls a voice is read, a band within 20 of its loudest keeps its floor, so
  that a note held, or talk with its ordinary pauses, is not taken for the room (talk with no break
  at all for long still is: below, Left alone, and known); on the first 0.5 s of sound that is not a
  voice the floor is the band itself), and weighs as what is left, cubed. A look is read only if its
  loudest band, so taken, comes within 40 of the loudest of late (which comes down 16 a second), so
  that the quiet ends of a syllable, where the sound under the voice is as loud as it, are passed
  over; and only with as much in those bands as the kit's own test asks. The weight's middle 2.56
  bands up is a pitch of 0, and 6.94 bands more a pitch of 1, so that the made-up voices at 150 Hz
  and 220 Hz (`tools/input-replay.mjs`'s) read alone as the kit's pitch reads them. The kit's
  `pitchOf` still says when there is a pitch to tell, for how clearly the sound is a voice.
- **Music turns both lobes.** A sound with no clear voice in it (the kit's clearness of the log
  bands under 0.25; wholly a voice from 0.6) is not taken for a voice: it turns as many columns in
  each lobe, by a mark of each lobe's own, and the gold is not held to a height.
- **The hearts.** Each is a damped torsion pendulum on its thread (0.6 Hz over the root of its own
  inertia, which is 0.75 to 1.25; a damping ratio of 0.3), pulled no harder than 2.6 radians off,
  never turning faster than 1.25 turns a second. A syllable (the kit's beat) kicks the voiced
  hearts, the kick reaching a heart up to 0.3 s after the thread's top; a loud one (over 0.92 with
  the level followed over 0.72) winds a well-turned heart of a voiced column one to three whole
  turns. Let go, a column's hearts unwind and swing back to crimson. The level leans the threads
  back at their feet by up to 0.15. The treble over its own floor (Summer's sibilants) flicks the
  hearts at the right of the heart, once each 0.12 s while it sparkles, and runs glints along the
  gold foil. In a hush the room's air turns a heart (never one at the outline) every 1.5 to 2 s for
  0.75 s.
- **The heartbeat.** The ruby beats lub-dub: 60 a minute in silence, quickening with the kit's slow
  level (60 + 36 times it, 96 at the most), rising at 0.25 a second and falling at 0.08. The light
  pulses once a beat, on the lub (its peak 0.07 s on); the dub, 0.3 s after the lub at 0.6 of its
  strength, is in the ruby's swell only. No two lubs come nearer than 0.55 s, whatever asks for one
  (the first after the strike 0.65 s, as the strike's light peaks 0.1 s later than a lub's), so the
  light pulses at most twice in any second. On each lub a ring of warmth in the paper's own colour
  goes out from the window, as far as Pulse strength says, nudging the hearts outward as it passes.
  Every ring goes at one pace, stopping where it reaches: out from the window as one going all the
  way to the rim in 1 s would (fast, then slower), in from the rim as one going all the way into the
  core in 0.6 s would; so rings going the same way pass any place of the paper as far apart as the
  lubs that sent them, and a ring that would pass some place sooner than 0.65 s after one going the
  other way is not sent then (below), so that no place of the paper is warmed more than twice in any
  second either. Each ring fades in over its first 0.08 s and out over its last 0.15 s, however
  short its life, so that none goes out of the paper at once. The core's glow follows the syllables
  slowly (0.25 in silence, 0.65 more for the kit's flame, up at 1.2 a second and down at 0.5), so
  the syllables never flash it. The ruby turns slowly on its thread with the level.
- **A thump is Cupid's arrow.** A hard peak of the mic (the shatter machine, as every thump scene
  hears it, its threshold Cupid chance by DNA's rule) looses the arrow, from the upper left and then
  the upper right by turns, its tail, as drawn, starting 0.86 of the way out across the canvas as it
  is seen. The threads quiver, the core dims (0.55, going at 6 a second: the heart holds its breath,
  no lub while the arrow flies), and the arrow flies a shallow descending arc in front of the
  curtain for 0.5 s, a solid gold streak and gold motes behind it; the threads its head passes are
  pushed out of its way and swing back (below). Its way is worked out afresh each step, into the
  lodge as the ruby swings: from where it set off toward a point half its way back along its aim
  from the lodge, 0.25 higher and 0.15 nearer the camera, and in along its aim, never further back
  than the lodge. At 0.55 s it strikes and lodges through the ruby the way it flew (fletching out at
  the upper outer side, head at the lower inner side), fixed in the ruby's frame as the ruby is
  turned then: a white-gold flash that is also the first lub of the racing heart, a ring of 30 gold
  motes, the ruby jolted back and sideways, a heart-shaped shockwave through the paper, and confetti
  hearts (12, 36 and 72 at Heart density 0, 50 and 100). It lodges 0.17 in front of the ruby's
  middle on the 1920 and 1440 pages, so that its head, out over the paper, stays clear of the front
  hearts as they turn and the strike swings the ruby back. On the small page the arrow is drawn 2.4
  times as wide, so that it reads there, and lodges 0.2 in front with a smaller jolt back. The heart
  races at 108, never faster; on its lubs five rings of gold go out from the window (the first
  0.65 s after the strike, as its light peaks later than a lub's, the rest a lub's least gap apart),
  the k-th to k fifths of the way to the rim, and every heart a ring passes swings over to its gold;
  the last ring is at the rim 4.42 s after the thump and the heart is all gold from 4.55 s to 6.93 s
  (from 4.47 s to 6.97 s on the small page; every heart past a quarter turn, in silence, with the
  thump 1 or 2 s into a fresh page, measured under Node; a step either way with it at other times,
  below, Left alone, and known). The arrow stays lodged (the owner's ruling) until 5.4 s, then
  dissolves into gold dust from the fletching to the head by 7.6 s; from 6.0 s the gold drains back
  on the slowing beats, ring by ring from the rim, each heart turning on round the same way to
  crimson, all of it by 8.5 s, the last ring sinking into the core with one warm glow; the voice is
  eased back in and answered again by 9.5 s.
- **Peaks.** A peak while the set piece is on, or in the 10 s after the voice is answered again (its
  rest), is an accent: on the next lub a ring of gold from the window, a puff of eight confetti
  hearts from the ruby, the hearts round the window spun; at most one each 1.5 s and six to a set
  piece and its rest. An accent on a fill's lub makes that fill's ring all gold; one whose ring would
  pass a place of the paper too soon after a ring going the other way waits a lub or so (the heart
  sending none of its own meanwhile), or, if it would wait longer (as the gold drains), is its light
  alone. A peak while the arrow flies is owed and is its accent as it strikes (our call, below).
  The first peak heard after the rest looses the next arrow, however long since the last. A peak in
  the first 0.4 s the mic is on is not heard (DNA's rule, kept for each machine), and one under 0.6 s
  after a peak heard is not heard (the machine's own rule). With the mic turned off midway and Idle
  animation on, the set piece plays out; with Idle animation off as well, the heart stops where it
  is, as every kit scene does with the mic and Idle animation both off, and plays out from there
  once the mic is back.
- **In silence** the curtain hangs face-on, all crimson, the ruby glowing softly at 60, the room's
  air turning a heart now and then; the camera drifts slowly.

With the mic off and Idle animation on, a slow wave of half-turns crosses the heart from left to
right every 6 s, from its left edge to its right in 2.45 s and from the middle of its left lobe to
the middle of its right in 1.16 s (each column turned 0.139 to 0.142 of the time, measured under
Node), the core beats at 60 with a glow of 0.3, and no arrow ever comes. With the mic and Idle
animation both off, nothing moves, not even the camera.

## Colours

Its own: the palette does not recolour it (as it did not recolour the old effect). In sRGB: the
paper's faces crimson `#b3172e` (about 72 in a hundred), deep rose `#b8294f` (16) and garnet
`#8e1226` (12), each heart's by where it hangs; the backs antique gold foil `#c9a04a`, a darker
deckle `#7e5e24`; the threads `#963642`, the knots `#c99a3a`; the ruby `#6a0612`, its inner light
`#ff4a3a` warming toward rose-gold `#ffb47a` as it flushes; the rings' warmth `#ffaa78`; the arrow
polished gold `#d9a846` with dark-gold edges, cream feathers tipped crimson; the confetti crimson,
blush `#e98aa3` and gold; the motes and dust gold `#d9a846` and pale gold `#eec86e`.

## Settings

| Setting | Range, default | What it does |
|---|---|---|
| `heartDensity` | 0 to 100, 50 | How many hearts hang: at 0 only the front layer's top and bottom hearts, which draw the outline (34), more with every step to 50 (279, the two front layers), the third layer growing in above 50, all 420 at 100 (measured under Node: 34, 164, 279, 356 and 420 at 0, 25, 50, 75 and 100); moved, the hearts grow in or out on their threads at 4 a second, and over 50 every heart is smaller, a tenth by 100, the standing hearts easing to their size at 2 a second (moved in one go, they change size by at most 0.364% in a frame at 60 and 144 frames a second, 0.717% at 30, 0.982% at 25, 1.057% at 20 and 2.014% at 10, as a frame takes more of the 1/60 s steps, measured under Node). The confetti at the strike: 12, 36 and 72 at 0, 50 and 100. Kept, with any saved value (it was how many hearts bubbled up). |
| `pulseStrength` | 0 to 100, 50 | How strongly the heart beats, never how fast: the heart's own ring of warmth on each lub goes out none, 0.25, 0.5, 0.75 and the whole way from the window to the rim at 0, 25, 50, 75 and 100, and the ruby swells 0, 3, 6, 9 and 12% (measured under Node). Kept, with any saved value (it was how much the centre heart swelled). |
| `cupidChance` | 0 to 100, 40 | How readily a knock on the mic looses the arrow, by DNA's rule (`TimbreHelix.threshold`): never at 0, a peak of 0.92 at 40, 0.9 at 50, 0.5 at 100. Kept, with any saved value (it was the chance of an arrow on a strong bass jump; a bass line no longer looses one). |
| `cameraDrift` | 0 to 100, 50 | How far the camera drifts round the frame's middle: none at 0, two slow waves (0.085 radians at 0.11 a second and 0.035 at 0.27) at 50, twice as far at 100, never further than 0.24. New. |

Pulse strength moved in one go is followed at 6 a second, Camera drift at 0.3; Heart density is
taken at once, the hearts growing in or out and the standing ones easing to their size; Cupid
chance, a threshold, is taken at once. The old effect had no other setting, so none is retired.
Trail veil, which set the old effect's veil, no longer changes this one (it asks the kit for no
afterglow).

## How it is made

`overlay/valentine.js`, valid as a classic script and as a module, assigns
`globalThis.TimbreValentine`: all of its arithmetic as pure functions over a heart's state, stepped
at 1/60 s (six steps a frame at most) from its own seeded generator, with no clock and no
`Math.random`; `dress()` reads the state into what is drawn; `definition()` last, as Lunar's
module. The factory file is the kit's one line. The motes and dust and the confetti live in fixed
typed-array pools (1400 motes, 220 confetti hearts, a streak of 14 points), and nothing of the
scene's own is made in a step or a frame. The paper hearts are one instanced mesh with a shader of
their own (the face and back by facing, the crease, the fibres and deckle as noise, the key, fill
and lilac rim, the core's light through the paper, and the six rings' warmth as uniforms); the
threads one instanced strip whose shader fades them in at the top and never draws them under a
pixel wide; the ruby the big heart's outline inflated and faceted in a physical glass material with
a point light inside; the arrow a few lathe and extruded parts in one mesh, dissolved in its shader;
the streak a strip drawn twice (a solid gold line and its glow); the confetti an instanced mesh;
the motes, dust and knots one instanced quad drawn twice (a solid dot and its glow); six halos and
the rings' glow quads of added light. Every part is in the scene from the first frame. The render
suite makes the heart again from the arithmetic beside the scene, frame for frame, and holds the two
to the last digit, and what three.js is handed to what the arithmetic dressed.

## What had to be better than the spike

1. **Music turns both lobes.** The spike ranked every column against one mark over the whole heart,
   so the runs music filled most decided where the gold went. Now a sound with no clear voice in it
   is ranked by a mark in each lobe, as many columns turned in each. Measured under Node on the
   suite's stand-in for the recorded music (each run as loud and as spread as the recording's, its
   clearness set to 0): on the mean 6.00 columns turned in the left lobe and 7.00 in the right, and
   every run's columns turned some of the time (left to right 0.35, 0.40, 0.31, 0.35, 0.43, 0.40,
   0.39 and 0.29 of it). How much the sound is a voice: 0 under `tools/input-replay.mjs`'s music and
   1 under its speech (from 4 s on), measured under Node through the scene's own `update()` with the
   sampler's analysis copied (below, 2); the suite's stand-ins have their clearness set to 0 and 1,
   so the suite's own 0 and 1 are those passed through. Measured in the render suite over
   twenty-four seconds of the recorded music (from its second pass), a look a second: 871 hearts
   gold on the canvas in the left lobe and 1015 in the right, summed, both lobes gold in every look,
   33.2% of the hearts gold on the mean. In the music still, 11 columns turned in the left lobe and
   10 in the right.
2. **150 Hz and 220 Hz look different in one still.** In the spike the gold sat wherever its runs
   were, so the two voices differed mostly at the left lobe's outer edge. Now the voice's pitch sets
   how high in the heart its gold sits, and the pitch is read above what sounds under the voice.
   Measured under Node on the suite's stand-ins for the two voices (their pitch set to what the
   scene reads from each alone, 0.41 and 0.745): the gold's mean height (0 the heart's tip, 1 the
   top of its lobes) 0.371 and 0.772, and the share of the hearts turned in each fifth of the
   height, tip to lobes, 0.21, 0.32, 0.24, 0.01 and 0.00 against 0.00, 0.00, 0.10, 0.29 and 0.31.
   Measured under Node through the scene's own `update()`, with the sampler's analysis copied (a
   2048-point Blackman window, smoothing 0.7, a look each 33 ms, the 32 log bands), on
   `tools/input-replay.mjs`'s made-up voices for 20 s (from 4 s on): the gold's mean height 0.366
   and 0.780 alone, and where the voice leads it 0.346 and 0.754 alone; 0.345 and 0.753 with the
   replay's music 24 dB under the voice, 0.346 and 0.754 with it 36 dB under, 0.346 and 0.754 with
   pink noise at -60 dBFS and 0.346 and 0.754 with a 60 Hz hum at -60 dBFS. With the kit's pitch, as
   the gold first followed it, the same sounds led it to 0.345 and 0.750 alone, but 0.200 and 0.200
   (the lowest it goes) with the music 24 dB under, 0.209 and 0.313 with it 36 dB under, 0.238 and
   0.385 with the pink noise and 0.200 and 0.231 with the hum. Music alone turns both lobes as it
   did (the same figures with either reading). Measured in the render suite through twenty-four
   seconds of each: 0.37 against 0.79, by fifths 0.22, 0.38, 0.26, 0.00, 0.00 against 0.00, 0.00,
   0.09, 0.30, 0.35; in one still of each, 12 s in, 0.37 against 0.80. Gain changes how many turn,
   not where: 7.3%, 14.7% and 17.2% of the hearts gold on the mean at Gain 50%, 100% and 200%, their
   mean height 0.35, 0.37 and 0.38. The side-by-side still shows the 150 Hz gold in the lower half
   and the 220 Hz gold in the lobes.
3. **The threads visibly part.** The spike's arrow gave the threads it passed a push on their two
   swing modes, within 0.35 of its path, so they swayed but did not part. Now each thread within
   0.55 of the arrow's head, across the picture, is bent out of its way (toward 0.3, more the
   nearer, by the power 0.6), a bend 0.45 wide along the thread, pushed there at 4 a second as an
   angle and critically damped, that springs back at 1.4 a second with a damping ratio of 0.35 once
   the head has passed, the hearts there spun in its wake. Measured under Node on the 1920 page:
   from the left, 29 threads bent over half a pixel, the most 24.4, 20.6 and 17.7 px, the widest gap
   at the head 25.9 px against 17.0 at rest; from the right, 29, the most 24.3, 20.4 and 18.1 px,
   24.3 px against 16.4; still again 1.13 s after the strike. Measured in the render suite: 28
   threads bent over half a pixel on the canvas, the most 17.7, 17.5 and 17.1 px, the widest gap
   between neighbouring threads of the two front layers at the head 25.5 px against 16.1 px at rest
   (30 frames of flight).
4. **The gold wanders.** In the spike a column's score was its run's row, its own mark and a slow
   wander, so the same columns held the gold for as long as the voice was the same. Now a column
   voiced for long tires and gives way. Measured under Node on the suite's made-up speech (63 s of
   syllables, each its own loudness and shape, never repeating): 13 columns turned 10 s in and 10 at
   60 s, 2 of them the same (on the mean over the five seconds round each, 11.7 and 10.6); over 34
   pairs of moments 50 s apart, 0.304 of the later moment's turned columns were turned at the
   earlier on the mean, and in 82% of the pairs most were not. On the recorded speech (a six-second
   recording, looped), by the same arithmetic, 13 columns turned 10 s in and 13 at 60 s, 3 of them
   the same. In the two stills, 4 and 8 columns turned in the left and right lobes at 10 s and
   8 and 6 at 60 s. The weakest of the seven: where a looped recording comes round to the same
   moment (pairs a whole number of passes apart), more of the same columns are turned (below, in the
   known items).
5. **Crimson of about 70 over grey 30, not pink.** The spike's key light was 1.7 and its fill 1.1,
   and its deep rose `#c43a55` read pink. The key is now 2.2 and the fill 1.43, and the deep rose
   `#b8294f`, fewer than "most crimson" asks (16 in a hundred). Measured in the render suite, the
   middles of face-on hearts: a median luminance of 67.2 over a dark grey (30), their median colour
   230, 20, 48 (hue 352, saturation 0.84, lightness 0.49; green 0.09 and blue 0.21 of red: crimson,
   where pink is pale, its green and blue half its red or more; 279 hearts), and 67.2 over a light
   grey (217); the gold backs 147.8 (186, 146, 60; 238 hearts, 4.65 s after the thump) on both. In
   the still over grey 30, 68.4 (234, 22, 48). On the 300x220 page, the faces 50 over the dark grey
   and 70 over the light, the gold 132 and 148.
6. **The motion.** The spin's cadence: no heart turns faster than 1.25 turns a second (1.250 at the
   most in loud talk); through 30 s of the suite's made-up talk under Node the hearts spin 0.462
   radians a second on the median and 2.667 at the tenth fastest, and a loud syllable winds a thread
   one to three whole turns, never more. No column flashes in step: each heart has its own inertia,
   a column's turn travels down its thread (its foot half turned 0.32 s after its top on the median,
   0.18 to 5.55 s), and a syllable's kick reaches each heart at its own moment; through 30 s of
   talk, of 1713 crossings between crimson and gold, on the median 0.200 of the heart's column
   crosses the same way within 50 ms of it, and half or more of it for 2.2% of them. By a probe over
   the recorded speech, 0.222 and 5.8% of 1669 crossings (the hearts spinning 0.292 radians a second
   on the median, 2.809 at the tenth fastest); with the turn taken up by every heart of a column at
   once, as in the spike, 0.286 and 16.3% of 2205. At most two light pulses a second: the light
   pulses on the lub only and no two lubs come nearer than 0.55 s, so the race is 108, not the
   brief's 120. Counted under Node: quiet 1 a second at the most (the nearest 1.00 s apart), talk 2
   (0.80 s), loud talk 2 (0.75 s), music 2 (0.72 s), idle 1 (1.00 s), the set piece 2 (0.53 s); the
   rings of warmth, place by place (53 places from 0.4 to 1.05 of the heart's radius out, the warmth
   the paper's shader sums, through 45 s of talk and peaks on both pages at 30, 60 and 144 frames a
   second and Pulse strength 0, 50 and 100), at most 2 at a place in any second, none nearer
   together than 0.533 s; counted in the render suite from every rendered frame, over the window
   round the ruby and over the whole heart on a dark grey: quiet 1 and 0, talk 2 and 2, music 2 and
   2, the set piece 2 and 2, the set piece with peaks 2 and 2, idle 1 and 1, no three pulses of
   either nearer together than 65 frames at 60 a second (1.08 s; 63 asked), and WCAG's general
   flashes at most 1 and its red flashes at most 2 in any second. The drift's parallax: the spike
   drifted 0.04 radians at Camera drift 50; now two waves of 0.085 and 0.035, so from one end of the
   swing to the other the front layer moves 8.9 px across the 1920 page and the back layer 1.7 px,
   parting by 10.6 px (21.0 px at Camera drift 100).
7. **What the spike never exercised.** Each measured in the render suite: twelve thumps 3.5 s apart
   all heard, the first the arrow, ten accents, none held, the first after the rest the next arrow
   (2 arrows); a peak in flight, through a frame of 0.35 s 0.3 s into the flight, held to the strike
   and its accent there, and peaks while the heart is gold accents 1.5 s apart at the least (2, one
   held back); the mic off for 3 s midway through the set piece, with Idle animation on 180 steps
   taken (the set piece going on) and with it off none (the picture unchanged), both ending with the
   voice answered again; Heart density, Pulse strength and Camera drift moved in one go (Heart
   density at once, its 420 hung half a second later; Pulse strength at 6 a second, Camera drift at
   0.3); the mic off with Idle animation on (12 columns turned by the wave at the most, 12 lubs in
   12 s, 60.0 a minute, no arrow) and both off (nothing moves, not the camera; it goes on when the
   mic is back); at 30, 48 and 165 frames a second the heart it is at 60 (560 steps, 13 lubs,
   golden, each heart turned alike to 0.0001 radians at the most); the page stopped for thirty
   seconds mid set piece (the machine starts again, counted, and the set piece plays out); the small
   page over a light backdrop (above, 5); and the 26 ms frame: it was the spike's arrow, hidden
   until loosed, so that three.js made its three programs in the frame it was loosed. Every part is
   now drawn from the first frame (the arrow, until loosed, dissolved whole in its shader): at Heart
   density 100, 17 programs made on the first frame (a frame of 100.4 ms) and none after it, and the
   longest frame of script after the first, through the thump, the flight and the gold, 1.6 ms. The
   cost, the better of two passes with every setting at its heaviest (script and whole frame
   talking, then script mean, 99th percentile and whole frame through the set piece, in ms): the
   hearts 0.51/1.59, then 0.57/1.00/1.53; beside them the lanterns 0.99/2.29, then 1.15/1.70/2.62.

## Decisions that were ours, not the owner's

- The colours are the scene's own, not the palette's; the deep rose `#b8294f`, deeper than the
  brief's `#c43a55`, which under this light reads pink, and 16 in a hundred of it.
- The light pulses once a beat, on the lub; the dub is in the ruby's swell only (a dub's light would
  be a third pulse in some second at any beat over 60).
- The race is 108, not the brief's 120, and no two lubs come nearer than 0.55 s: at 120 two lubs a
  second come 0.5 s apart, and a frame either way makes a third pulse in some second.
- The core dims while the arrow flies (no lub until the strike, which is one), so the strike's flash
  and the racing heart's first lub are one pulse.
- The first lub after the strike waits 0.1 s more than a lub's least gap (`FLASH_LATE`): the
  strike's light peaks about 0.18 s after it (its flash grows as the flush comes in), against about
  0.07 s for a lub's, so with the first fill's lub 0.55 s after the strike the light of the strike,
  the first fill and the second came within 59 frames at 60 a second in the render suite, three
  pulses in a second (60 frames on b9284a8, on the edge). Measured in the render suite now, no three
  pulses of the window or of the whole heart nearer together than 65 frames. Reshaping the flash so
  that its light peaks sooner made WCAG's general flashes 2 in a second with peaks through the set
  piece, so it was not kept; the heart is all gold 0.1 s later for it (4.55 s after the thump).
- The share rule's numbers scaled for a heart of 53 columns (0.02, 0.34 and 0.12, a half at the
  most), and each column's own tiredness (0.15 up, 0.06 down, weighed 0.6) to make the gold wander.
- How far the camera drifts: 0.085 and 0.035 radians at Camera drift 50 (the brief said 0.04),
  never further than 0.24, so the layers part by 10.6 px on the 1920 page.
- The parting rule: a bend pushed out of the head's way and springing back, not a push on the
  threads' swing (numbers above, 3).
- The pitch's lead (the gold's height from the pitch), and music ranked by a mark in each lobe.
- The pitch read above a floor each band learns (asked for in review; its numbers are ours): 6 dB
  over a floor that rises 16 of the 255 a second, what is left weighed cubed, from looks within 40
  of the loudest of late (above, What the sound does; measured, above, 2). The floor does not learn
  a held note or talk with its ordinary pauses (asked for in the second review: a note held 40 s had
  drawn the gold to the tip; talk with no break at all for long still drifts, below, Left alone, and
  known): a band within 20 of the loudest keeps its floor while a look the kit calls a voice (0.6)
  is read, and the first 0.5 s of sound that is not a voice sets it. Measured in the suite's check
  on its own made-up voices: a note sung 40 s at 220 Hz over the room put the gold at 0.682 from 4 s
  to 8 s and at 0.677 from 36 s to 40 s, where on b9284a8 it fell to 0.281 (at 150 Hz over a hum,
  0.295 and 0.294, where it fell to 0.200), and talk with no pause at 150 Hz and 220 Hz at 0.345 and
  0.749, then 0.334 and 0.741.
- The rings' one pace (out from the window to the rim in 1 s, in from the rim into the core in
  0.6 s, fast and then slower) and their waiting: a ring that would pass a place of the paper within
  0.55 s and 0.1 s more of a ring going the other way (or 0.1 either side of it) is not sent then: a
  drain waits for a later lub, an accent's ring a lub or so (or, as the gold drains, the accent is
  its light alone), and the heart's own is not sent. The fills, which went to their reach in 0.55 s
  however far it was, go at the one pace too, so the last ring of gold reaches the rim 1 s after its
  lub, not 0.55 s, and the heart is all gold 4.55 s after the thump (4.45 s before the strike's
  later light, above), where it was at 4.07 s (4.47 s, 4.37 s and 4.03 s on the small page; measured
  under Node). Every ring out at the fills' old pace would keep 4.07 s but send the heart's own
  rings out 1.8 times as fast; we kept the heart's own pace. Every ring fades in over 0.08 s and out
  over its last 0.15 s by its age (a fill or a drain over its last fifth if that is longer, living
  0.23 s at the least and resting where it stops as it fades), so that a short ring is not cut off:
  measured under Node, the last strength the paper is handed for a ring 0.0309 at the most at 60 and
  144 frames a second (0.3561 on b9284a8, where the first fill was cut off, and 0.0473 on bcf87bb),
  and 0.1222 at 30 with each frame's time jittered (0.8155 and 0.2639, and 0.1731 before the
  strike's later light, above); the warmth at a place falling by 0.2244 in a frame at the most at 60
  and 144 (0.4711 and 0.3607), and by 0.5858 at 30 jittered (0.8132 and 0.7241), where a ring
  passing a place, not one ending, falls most.
- The arrow's way: worked out afresh each step into the lodge as the ruby swings, setting off toward
  a point 0.25 higher and 0.15 nearer the camera than half its way back along its aim and coming in
  along its aim, so that it never dips behind the curtain and lodges pointing the way it flew.
  Measured under Node: in 40 flights with the voice turning the ruby (-0.44 to 0.55 radians at the
  thump), no paper in front of any of 43 points along the arrow at any step; in the step it lodges
  it turns 0.00 to 1.39 degrees, against up to 1.28 to 3.53 degrees in its flight's steps.
- On the 1920 and 1440 pages the arrow lodges 0.17 in front of the ruby's middle, going into the
  ruby 0.3 behind its middle and out 0.3 ahead, and is jolted back 1.25. It lodged 0.11 in front, and
  as the strike swung the ruby back its head went through a front paper heart (hearts 99 and 37, or
  98 and 36), 0.9 to 1.1 s after the thump. Measured under Node on b9284a8 in the second review's
  runs, a ray through each pixel: up to 39 px of the head covered in silence on the 1920 page and
  42 px on the 1440 page, for up to 10 and 11 frames of 2 px or more, and 49 and 51 px (for up to 12
  and 11 frames) with the ruby turned hard at the thump; on nearly every arrow. Measured the same
  way at 0.17, in 64 runs of 300 s on the two pages (800 arrows: in silence, talking, and loud with
  the ruby turned hard either way at the thump; Heart density 50 and 100; Camera drift 50 and 100):
  no pixel of the head covered by paper in any frame. Through its first lodged second at least 34%
  of the drawn arrow's line lies inside the drawn ruby (45% at 0.11).
- On the small page the arrow is drawn 2.4 times as wide (as long as on the larger pages), lodges 0.2
  in front of the ruby's middle and is jolted back 0.3, and its streak, its motes, its dust and the
  threads it parts work from it as drawn. Measured under Node: lodged, no line down its head went
  more than 0.03 into a front paper heart (1 across) in any of 429 lodged steps in each of eight set
  pieces; its tail starts 0.8600 of the way out across the canvas; through its first lodged second
  at least 34% of the drawn arrow's line lies inside the drawn ruby (34% on the 1920 page too); its
  shaft 2.2 px across on the 260x130 canvas and its head 10.3 px.
- Over Heart density 50 the hearts are smaller (a tenth by 100), the standing hearts easing to their
  size at 2 a second, so that a setting moved in one go never pops them.
- A peak while the arrow flies is owed and is an accent as it strikes, where the brief said it is
  not heard. In practice the shatter machine itself holds most such peaks out: a peak within 0.6 s
  of the thump that loosed the arrow is not heard at all, and the strike comes 0.55 s after it, so
  only a peak in a frame that ends past 0.6 s (a long frame) reaches the heart in flight. Both are
  measured (above, 7).
- A ring of gold for the set piece is as bright in all as it goes, its warmth spread round a longer
  ring the further out it is, so the heart's light swells with the lub, not a third of a second
  later as the ring reaches the rim.
- The drain in three or four rings (on lubs from 6.0 s, the last, the rest of the way, sent by 8.5 s
  and into the window 0.6 s later: 8.65 s with the thump 1 or 2 s into a fresh page, in silence).
- The Día de Muertos skull (`dia-de-muertos-calavera`) takes the render guard's seasonal slot on
  the slices, where the Valentine's hearts held it. The Easter eggs were put there first, but their
  frame does not change when the slices are broken: under nine ways of breaking them (none, all
  full, twice, half, the bass or the mids at 0, the two swapped, the treble at 0 or full), rendered
  as `tools/compare-input.mjs` renders the guard's frame, the eggs' used at most 0.142 of what the
  guard allows, where the skull's went past it under seven of them (up to 2.15 times), as the
  shamrocks' does.
- The arrow is drawn from the first frame (dissolved whole until loosed), so no program is made
  mid-performance.
- Where the ruby hangs: 0.05 below its thread's end, in the window, its outline swelled as far as
  Pulse strength 100 takes it 0.036 inside the window's on the 1920 page and 0.005 on the small one
  (where it is drawn larger, 1.12 of the window); swinging from two strikes it keeps 0.138 and 0.165
  from where the paper starts (measured under Node), so that where a strike's swing takes it a hair
  past the window's outline (no edge is drawn there) it is still clear of the paper.
- Confetti and dust shrink away by how far up the picture they are drawn: the picture's own height,
  worked out with no Scene placement, so that the band slides and scales with Scene placement as the
  picture does (as Lunar's and the fireworks' fades do). With the scene placed as it is by default
  they are whole down to 12% of the way up from the canvas's foot and gone by 5%, so nothing of them
  reaches the outer 4.5% the canvas's own fade takes (measured under Node on the three pages,
  drifting its furthest, through a set piece and two accents: 12144 confetti hearts drawn, 1418 of
  them shrinking, the lowest 5.0% of the way up, the dust 4.7%). Confetti flies toward the camera
  and falls in front of the curtain (falling past the heart's lower half, 0.62 in front of its front
  layer on the median, 0.30 to 1.05 for nine pieces in ten, at a depth of 0.90 in the world;
  measured under Node with three seeds, a set piece and two accents each), where shrinking it by its
  height in the world left a faint pixel near the small page's foot.
- Heart density at 0 is 34 hearts (the brief said about 36) and at 100 is 420 (the brief said about
  550): the three layers' columns 0.212 apart and hearts 0.24 down each, kept clear of the outline
  and the window, come to that.
- Nothing is cut by the canvas's edge: everything is clear of the outer 1% of the canvas at its
  sides and 1.5% at its top and foot and comes in over 2.5% and 3% more, whatever the drift and
  Scene placement do (Lunar's rule).

## Left alone, and known

- Where the recording comes round to the same moment, the gold comes back to some of the same
  columns. Under Node on the recorded speech (six seconds, looped), of pairs of moments 48 s apart
  (a whole number of passes) only 20 of 49 had most of the later moment's turned columns new, 0.477
  of them kept on the mean; 50 s apart, 43 of 49 and 0.278. The slow wander and the tiredness move
  the gold; a sound that repeats exactly still finds its way back to the columns its runs favour. A
  live voice does not repeat to the frame.
- A peak while the arrow flies reaches the heart only through a long frame (above, our calls): the
  owed accent at the strike is driven in the render suite through a frame of 0.35 s.
- The pitch read above the floor has its limits (measured under Node through the scene's own
  `update()`, on `tools/input-replay.mjs`'s voices as in 2; "dB under" is against each voice's
  level with its pauses, -26.6 and -27.3 dBFS, which is 2.7 and 2.8 dB under its level while it
  sounds). Music under the voice draws the gold down until it is about 21 dB under: the 150 Hz and
  220 Hz voices led to 0.225 and 0.453 of the heart's height with it 12 dB under, 0.257 and 0.554
  at 15 dB, 0.298 and 0.663 at 18 dB, 0.334 and 0.741 at 21 dB and 0.345 and 0.753 at 24 dB (0.346
  and 0.754 alone; with the kit's pitch, 0.200 and 0.200 at 12 dB). A 60 Hz hum at -40 dBFS, about
  16 dB under the voices while they sound, draws the 220 Hz voice down to 0.713 (the 150 Hz one to
  0.334); at -45 dBFS 0.353 and 0.754, at -50 dBFS 0.348 and 0.754. Chords with no bass 12 dB under
  lift the 150 Hz voice to 0.397 (0.506 with the kit's pitch), the 220 Hz one reading 0.746. In the
  suite's check, on its own made-up voices (0.337 and 0.747 alone), voices 24 dB quieter over a hum
  at -60 dBFS are led to 0.331 and 0.608, lower than alone but still 0.277 apart.
- The floor still learns a voice that never pauses for long (measured under Node through the scene's
  own `update()`, on the suite's talk with no pause at 220 Hz over the room, by the third review and
  again here). Held notes, and talk with its ordinary pauses, hold the gold (0.733 to 0.764 over a
  fan 20 dB under the voice); but talk with no break at all for 12 to 26 s over a steady sound
  already there when it starts (the review's fan, a rumble with blade tones at 105 and 210 Hz: 20 dB
  under the voice from 12 s, 25 dB under from 26 s; its hiss, pink noise at -40 dBFS, from 24 s,
  where the suite's own pink noise at -40 dBFS held for 40 s, so it depends on the sound), or for
  about two minutes in a quiet room (from 130 s here, 110 to 140 s with the review's voices), draws
  the 220 Hz voice's gold to the top (0.796 to 0.799, against 0.73 to 0.77 without it), and it stays
  there until the speaker pauses: a 1 s pause brought it back (0.734 to 0.784 for the next 15 s),
  and with no other pause it went to the top again. A 250 ms pause every 5 s holds it (0.740 to
  0.776 over the fan 20 dB under); a 100 ms stop every 3 s does not (0.780 to 0.799). A band the
  voice moves out of comes more than 20 under the look's loudest, so its floor rises, and the sound
  under it keeps it from dipping back. b9284a8, before the floor was held, did the same sooner:
  0.800 from 16 s in a quiet room (the review's figure).
- The kit's own pitch (`pitchOf`), which Ink and Metaball follow (through `createPitch`), still
  weighs the bands in decibels, so music under the voice, or a hum or a hiss, draws their pitch down
  as it drew the gold down here (above, 2, the kit's pitch); they are not changed here.
- Lodged on the 1920 and 1440 pages, with the ruby turned hard one way at the thump, a line down
  the arrow's head can cross a front paper heart's middle surface for a frame, at most 0.040 inside
  its outline, in 1 or 2 of 12 arrows at Heart density 50, with no pixel of the head covered
  (measured under Node, a ray through each pixel, in the runs above, our calls).
- Every heart still turned at 8.5 s is sent on round to crimson then, and the last drain is sent a
  lub's least gap after the lub before it (if that is past 7.9 s), so some hearts are sent round
  before the last drain's ring reaches them. Measured under Node through the module's own steps, on
  the 1920 page (279 hearts) and the small one (46): in silence, 0 to 7 of 279 by which step the
  thump lands on (3, two of them not yet reached by the ring, with the thump 1 or 2 s into a fresh
  page, its ring into the window at 8.65 s; 7 with it 3 to 7.5 s in; none on the small page); with a
  steady loud sound, the kit's slow level at 0.80 and up, 36 of 279 (2 of 46), the last drain at
  8.42 to 8.43 s and its ring gone by 9.03 s; with peaks through the set piece (accents), up to 109
  of 279 (16 of 46). Those sent round are the inner hearts (0.44 to 0.69 of the way out), which turn
  back together up to about 0.4 s ahead of the ring (0.41 s at the most in these runs), and the
  drain's ring is still drawn for up to 31 frames after the voice begins to be answered again at
  8.5 s. There is no pop: no heart's gold changes by more than 0.0654 in a step, as for every heart.
  It is older than the second review's round: on b9284a8, 36 of 279 with a steady loud sound and up
  to 109 with peaks.
- The light's two pulses in a second at the most are checked for the rings' warmth at each place of
  the paper (under Node) and for the window and the whole heart (in the render suite); the core's
  light through the paper and the drain's last warm glow are not counted place by place. Measured
  under Node by the third review's verifier on what is drawn (`update()`'s own paper matrices, six
  points on each heart's side to the camera, the paper's shader worked out on the CPU): at the end
  of the drain a few points get three rises driven by the light within 0.92 to 0.98 s (the drain's
  rings, then the warm glow), 5 of 1674 sampled points on 3 of the 279 hearts after a thump in
  silence, and dozens of points in talk with peaks, most of them small (the glow adds about 10% at a
  point 0.7 of the way out). Left as it is (our call).
- The pools are sized for room: two minutes of loud talk at Heart density 100 and Pulse strength
  100 with a thump every 2.5 s (6 arrows, 36 accents) use 262 of the 1400 motes and 84 of the 220
  confetti hearts at the most (our call).
- When the canvas changes size, the heart is drawn for its old size for one frame: the height is
  measured as each frame is drawn and used for the next (only the first frame reads it from the
  canvas), and a canvas that crosses 520 pixels high is laid out again then.
- Two of the brief's colours were changed (our call): the threads are `#963642`, lighter than the
  brief's `#5a1018`, so that they and their parting show on a dark backdrop; and the deep rose
  (above).
