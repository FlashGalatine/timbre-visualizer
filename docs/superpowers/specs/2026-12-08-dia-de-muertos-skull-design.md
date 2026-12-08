# Día de Muertos: the sugar skull iced by the voice, and the monarch's visit

Date: 2026-12-08. Effect id: `dia-de-muertos-calavera` (unchanged). One of the eighteen seasonal
scenes that are being rebuilt as floating 3D scenes on the scene kit; the 3D successor of the 2D
Día de Muertos calavera.

A throwaway spike was shown in the gallery (`_audits/2026-12-07/muertos-spike`): the skull trial
sheet, silence, quiet talking, talking at 10 s and 60 s, a loud phrase, a 150 Hz and a 220 Hz voice
side by side, music, the knock at 0.4, 1.0, 1.8, 3.2, 4.8 and 6.8 s and cleared, a light backdrop,
the 300x220 page, closeups and the settings. The owner said to build it, with three rulings
(2026-12-08):

1. The skull keeps the **middle proportion** with **matte pastel icing at rest**, as spiked.
2. **The welcome:** the whole skull is held glossy and jewel-coloured from the crown down while the
   monarch fans, but the hold is shortened to **about 2 seconds**, then it dries from the chin up.
3. The skull **stands alone** with its marigolds, four candles, petal path and monarch: no papel
   picado, no copal smoke.

The spike's README named six weak points, each fixed or measurably improved here (below, The six
weak points). This is remembrance and welcome, not Halloween and not horror. Where the spike, the
owner and the brief said nothing, the choices are ours, and are marked "our call, not the
owner's".

## What it replaces

One flat calavera face made of ellipses in the middle of the 2D canvas, with a warm halo behind it,
over a purple sky painted at the Trail veil opacity. Flowers over the eyes and on the forehead and
orange cheek dots swelled with the bass of the old 750 Hz slices; candle glows inside its black eye
sockets flickered with the treble and the mids; marigold petals rained from the top edge, more with
the mids and bass, and fell past the foot. Its colours were its own (the palette never applied).
Settings: `petalDensity`, `patternIntensity` and `candleFlicker`, 60, 50 and 50.

## What it is

One calavera de azúcar, the moulded sugar skull set on an ofrenda, sits on a low bed of loose
cempasúchil petals floating in the box. It is crowned with marigolds and stands between four plain
cream candles. There is no altar, cloth, sky or backdrop: the stream's own picture shows through.
Everything is a solid lit thing (sugar, royal icing, foil, flowers, wax, flame, wings) with light
added over it, so it reads on a dark backdrop and a light one. It is a sweet and a gift: friendly,
rounded and ornamental, never an anatomical skull.

- **The skull**, made in code: a deformed sphere 1.335 tall (the brief's 1.35), 1.15 wide and 1.05
  deep as measured, a round dome,
  two shallow socket bowls, a heart-shaped nose and full cheeks, the jaw moulded in one piece with
  the face (the middle of the trial sheet's three proportions, ruling 1). It is turned 12 degrees to
  the viewer's left, its flat base on the bed. Ivory sugar `#f1e7d6` with a fine crystalline grain
  in its normal and a faint wrap of warm light for the sugar's translucency. No hollow, crack, root
  or dark hole anywhere.
- **The icing**: raised, round-section royal icing lines piped over the skull, each wobbling a
  little as if by hand, starting round and ending in a bead. Eight motifs run up the face from chin
  to crown, each with a left and a right half (16 places): a scalloped border and a daisy at the
  chin; the teeth as rounded tiles with a stitch line; spiral scrolls with bead dots on the cheeks;
  the heart nose outlined with leaf sprays; a ring of petal loops round each socket; curling vines
  with tiny leaves over each brow; a layered flower on the forehead (never a name, a letter or any
  text); a lace of scallops and dots along the crown. A scalloped deep-rose border (`#b8285e`) runs
  round the face's whole outline: the skull's solid edge over a light page. On the 1920 page there
  are 130 lines (counting the dots; about 140 asked), on the small page 66 (about 70 asked).
- **Foil and sequins.** The sockets are crinkled rose-magenta metallic foil and the nose turquoise
  foil: many small facets that catch the candles, so the eyes are bright and jewelled, never dark
  holes. 24 sequins (gold, rose, turquoise) are pressed into the icing; on the small page only the
  forehead's.
- **The crown.** Marigold heads across the top from temple to temple (three, seven or eleven by
  Petal density; on the small page always five larger ones), the middle one 0.34 across, each a ruffled
  pompom of instanced ligules, deep orange in its folds and golden at its tips; fern-like leaves and
  green buds between.
- **The bed.** An oval mound of loose ligules (2.6 by 1.6 at Petal density 50, 3.0 by 1.8 at 100),
  thinning at its rim to single petals, so it has no edge.
- **The candles.** Four plain cream pillar candles with wax drips: two tall ones behind the skull's
  shoulders (1.05 and 0.85 tall), two short ones (0.3) in front at the far sides. Each has a small
  solid teardrop flame on a dark wick and its glow in added light; each flame is a warm practical
  point light with no shadow.
- **The monarch** is in the scene from the first frame, dissolved, and seen only on a visit.
- **The light.** A warm soft key from above front left (40 degrees up), a faint cool fill from above
  right, the four flames; never strong light from below. One 512 shadow map, from the key only.
- **The camera** looks 8 degrees down with a field of view of 30 degrees at a frame 4.0 wide and 2.6
  high round (0, 0.85, 0); on the small page 3.4 by 2.8 round the same middle, so the bed's front
  below and the monarch's wings above keep clear of its edges.

The skull never acts as a character: no jaw, no eyes, no turning of the head. Only the camera
drifts.

## What the sound does

The voice is the decorator's hand. In silence the icing is dry, matte and pastel; speaking re-pipes
it.

- **The motifs are the voice's shape.** Each of the eight motifs hears one run of three log bands
  through Summer's ear (each band against its own running average and spread, the share all eight
  have in common taken out, the voice's own colour kept beside it, so Gain and a hot mic do not
  change the pattern). Low runs are low on the face: chin 84 to 137 Hz, teeth 137 to 225 Hz, cheeks
  225 to 369 Hz, nose 369 to 606 Hz, eye rims 606 to 995 Hz, brows 1.0 to 1.6 kHz, the forehead
  flower 1.6 to 2.7 kHz, the crown lace 2.7 to 4.4 kHz.
- **Which places answer** is Lunar's share rule (0.03, plus 0.45 of the level and 0.2 of the
  syllables, at most 0.75 of the 16; the talk held 0.8 s through a gap and let go at 5 a second) and
  the voice's shape: a place's score is its run's row, a tenth of its own mark, a slow wander shared
  by its run, 0.22 more while it is voiced, less 0.6 of its tiredness (Valentine's: 0.15 a second up
  while voiced, 0.06 down). So a voice ices one side and then the other, and the work moves round
  the face over a minute.
- **The piping hand.** When a place is voiced, one hand pipes its lines one after another, as a
  decorator works: a glossy wet front sets off along the first line from its start and, as it
  reaches the line's end, the next line's front sets off, each line taking its share of the place's
  time by its length (a dot as a line 0.03 long). The hand goes over the whole place in 1.6 times
  the brief's time for a line: 1.92 s in quiet talk and 0.64 s when loud ((1.2 - 0.8 x the level) x
  1.6; our call: below, weak point 1). At the hand's tip sits the nozzle's bead (its own rise 0.45
  of the line, `TIP`; with the wetness and the freshest gloss under it the tip stands about 1.7
  times the dry line and 1.5 times the wet line just behind it); just behind it the freshest icing
  is glossiest. Behind the front the line is wet: deeper colour, glossy (the candles' highlights run
  in it), raised 15%, with a soft glow in added light.
  While the place stays voiced, each syllable sends a fresh gloss over its lines; no point of a line
  is passed by a front more often than once each 0.6 s. Let go, a line dries back to pastel over 2.5
  s, oldest end first. The outline border hears only the level, as a gentle overall gloss.
- **The syllables are squeezes of the bag.** Each beat swells every line's tip being piped into a
  bead, 1.3 times the line over 0.12 s, then settling; the bead stays until the line dries.
- **The pitch is the icing's temperature.** Read with Valentine's `pitchAbove` (the 12 lowest log
  bands over a floor each band learns), followed at 0.8 a second, held through pauses, and once 3 s
  pass with no pitch eased to the middle at 0.5 a second. With s = smoothstep(0.3, 0.85, pitch), a
  wet warm line (rose or marigold) goes to 0.25 + 0.75 x (1 - s) of its full colour and gloss, a wet cool line (turquoise
  or violet) to 0.25 + 0.75 x s: a 150 Hz voice re-pipes in rose and orange, a 220 Hz voice in
  turquoise and violet. The dry icing leans too (at Pattern intensity 50 the warm lines' resting
  colour 0.55 and the cool 0.35 for a low voice, the other way for a high one), so the temperature
  reads over the whole skull on the small page; the lean eases back to even in silence.
- **The breath is in the candles.** Each syllable is a puff that leans the flames away from the
  viewer and out to their sides on a damped spring (1.5 Hz, damping ratio 0.35): 15 to 25 degrees at
  Candle flicker 50, up to 40 at 100. The level makes them taller (0.9 in silence, 1.4 when loud),
  followed up at 2 a second and down at 0.6; sibilants shiver their shape. The candles' light never
  follows the voice: their brightness stays within 8% of its rest and swings slower than 2 Hz, and
  taller flames are not brighter: a taller flame is a larger one, its own colour does not follow
  its height, and its glow in added light adds as much light round it as round a short one
  (measured on the canvas: stood 1.4 tall rather than 0.9, its glow 0.99 of the light and its own
  pixels 1.01 times as bright on the mean). As the flames lean and shiver their highlights move
  over the crinkled foil, so the eyes glimmer with the "s" sounds; sequins glint at most once each
  0.6 s.
- **The marigolds.** Sibilants ruffle the crown's petal tips. The crown sheds petals with the level
  from the heads above the side being iced (music from both); a loud syllable throws a handful of 4
  to 8. They tumble down as solid curled cards and lie in a drift round the skull's foot, each
  raising the drift's ground a little where it rests; the oldest sink into the bed after two
  minutes and the ground comes down with them, so a minute of talking looks different from ten
  seconds, and however long the talk the ground is never higher than what lies on it.
- **Music** (the kit's clearness under 0.25; wholly a voice from 0.6) has no pitch: all four colours
  answer at 0.8, the dry lean is even, the two halves of each motif are tied, and each beat sends
  mirrored fronts from the forehead flower down both sides at once. The kick dips all four flames
  together (in height, not in light).
- **Silence.** Matte pastel icing, steady flames swaying at 0.2 Hz, the foil gleaming softly, a
  petal dropping from the crown every 3 to 5 s, one short line taking a faint passing sheen every
  5 s or so, the camera drifting.
- **Mic off, Idle animation on.** A wave of gloss climbs the face from chin to crown every 8 s, warm
  and cool in turn, with a wake that dries behind it (weak point 2); the flames sway, a petal falls
  now and then, no visit ever comes. The mic switched on dries the wave off where it stands over a
  quarter of a second, and switched off lets it fade in as fast, never in a frame. **Mic and Idle
  animation both off**: nothing moves, not even the camera.

## The visit (a thump)

A hard peak of the mic is heard by the shatter machine (`TimbreHelix.createShatter`), as in every
thump scene, its threshold Visit sensitivity by DNA's rule (`TimbreHelix.threshold`). Monarchs
reach Mexico in these days and are held to carry the souls, so the set piece is one monarch's
visit. Times from the knock:

- **0.00 to 0.6 s, the draught.** It comes in along the bed from its front-left rim, its front
  reaching the skull's foot at 0.5 s. Each flame bows away as the front passes it, the front-left
  short candle first and the right short candle last; each dims to 0.6 over 0.15 s and recovers
  over 0.6 s, one dip at each place. All the icing dries to matte over 0.4 s; the voice is let go.
- **0.05 to 0.8 s, the way is shown.** Where the draught's front passes, the petals lying on the bed
  lift, slide and hop into a narrow path (0.12 wide) from the bed's front-left rim to the skull's
  foot, laid from the rim inward: about half of it laid at 0.4 s, all of it by 0.8 s. It lies flat
  on the bed; it never lifts into the air, never forms a bridge and never glows.
- **0.7 to 1.2 s, the visitor is born.** At the path's rim end two of its petals rise, swing out as
  an open V either side of a shared body (seen as two, never edge-on together: weak point 6) and
  unfold into a monarch's fore- and hindwings, their marigold orange deepening to monarch orange as
  the black veins and the white-dotted border draw in from the body out. One mesh with a
  petal-to-wing parameter in its shader, so nothing pops or swaps.
- **1.2 to 2.4 s, the flight**: a butterfly's bobbing flight (bursts of 2.6 beats a second, then a
  glide) up the skull's left side, in front of the tall left candle at about 1.8 s (its wing glows
  through once like stained glass), and a loop over the crown (on the small page within 0.15 of the
  crown's top).
- **2.4 to 2.7 s, alighting** on the middle marigold (another grown head on each later visit; on the
  small page always the outer side head on its path's side, so its wings are seen against the
  backdrop). The flower it perches on stays grown while it is there, whatever Petal density does
  meanwhile, and goes with the setting once it has left.
- **2.7 to 3.9 s, the welcome.** The four flames stand up tall in one swell (its peak at 2.9 s, the
  light rising at most 25%, once). A single wet front runs down every line from the crown to the
  chin in 1.2 s, all four colours at full whatever the pitch, as much colour as Pattern intensity
  allows; beads plop at the scroll ends as it reaches them, and each sequin glints once in its wake.
- **3.9 to 5.9 s, the hold (ruling 2)**: the whole skull glossy and jewel-coloured for 2.0 s while
  the monarch opens its wings flat over the marigolds and closes them (three fans of 0.8 s, from
  3.9 s); the path lies as a bright orange runner to the skull's foot; the flames burn tall and
  still.
- **5.9 to 8.4 s, the clearing.** The icing dries back to pastel from the chin up; the path loosens,
  its petals hopping back into the bed; the flames return to the voice.
- **6.2 to 7.4 s, the leave-taking.** The monarch lifts off and flutters away to the upper right,
  seen going for 0.8 s on every page from every flower it perches on, fading out well inside the
  canvas (and fading wherever its wings' tips would near the canvas's faded edge, 0.85 to 0.9 of the
  way out, which outside the leave-taking's end they never do). From a flower left of the crown's
  middle it comes forward as it lifts off (toward the viewer, and from a low one up as well), so it
  crosses in front of the crown and the dome, never through them. It turns at most 0.12 radians in
  a step, so its heading never snaps.
- **8.4 s**: the voice is eased back in, and by 8.9 s it is answered fully again (0.8 s sooner than
  the brief, by the shortened hold).

A peak while the set piece is on, or in the 10 s after the voice is answered again (its rest), is
an accent: a smaller draught (the flames bow, no dimming), a short wet front from the forehead
flower down one side, the monarch's wings lifted once if it is on the crown, and a puff of 3 to 6
petals off the crown; at most one each 1.5 s and six to a set piece and its rest. The first peak
heard after the rest brings the next visit, however long since the last, the path curving in from
the other side and the monarch choosing another flower. A peak in the first 0.4 s the mic is on is
not heard, and one under 0.6 s after a peak heard is not heard (the machine's own rule). With the
mic turned off midway and Idle animation on, the set piece plays out; with Idle animation off as
well, it stops where it is and plays on once the mic is back.

**Flash safety.** The large lights each rise once at any place: the draught's dip and recovery at
each flame, the monarch's wing lit through at the left candle, the welcome's swell. The welcome's
front passes each place once; fronts pass a point at most once each 0.6 s; sequins glint at most
once each 0.6 s; the foil's facets move with flames whose brightness swings at most 8% and slower
than 2 Hz. Counted from rendered frames: at most two light pulses in any second over the eyes, over
the crown, over the left candle and over the whole scene, with WCAG's general and red flash counts,
at Candle flicker 100 and Pattern intensity 100, in a loud phrase and through a visit with peaks.

## Colours

Its own; the palette does not recolour it (it did not recolour the old effect). One set serves
both backdrops. Sugar ivory `#f1e7d6`; icing white `#fbf7ef`, the four colours rose `#d23a75`,
marigold `#e06d0c`, turquoise `#179aa6` and violet `#7a40c0`, pastel 45% of the colour over the
white; the border deep rose `#b8285e`; foil rose-magenta `#c21d6a` and turquoise `#12808c`; sequins
gold `#d9a846`, rose `#e0407f`, turquoise `#1fb3bd`; marigolds `#c85508` in the folds, `#e46a0a`,
`#f7b51c` at the tips, leaves `#2f5a25`, buds `#5c8a34`; loose petals `#f08a12` to `#f7b520` with a
darker edge `#c85a08`, the path's `#f26a04`; wax `#efe3c8`; the flame core `#fff3c4`, body
`#ffb340`, rim `#f07a1a`, wick `#2a1d14`, glow `#ffb45a`; the monarch `#e8780e` with veins and
margin `#1a1410` and spots `#f4f0e6`, its underside `#d98a3a`, within 10% of the upper side's
luminance, so a flap is a change of shape, not of light.

## Settings

| Setting | Range, default | What it does |
|---|---|---|
| `petalDensity` | 0 to 100, 60 | How many marigolds and petals there are: at 0 a slim garland (three small heads, a thin ring of about 150 petals round the skull's base and the candles' feet, no petal falling while talking, no drift); at 50 seven heads, about 1800 petals in the bed, a drift of up to 300; at 60 about 2100 and a drift of up to 360; at 100 eleven heads to the temples, a 3.0 by 1.8 bed of about 3500, up to 9 petals shed a second, a drift of up to 700 and a path of about 260; moved, heads and petals grow in or out at 4 a second (the head the monarch perches on stays grown until it leaves). On the small page the crown is always its five heads, and Petal density changes only the bed, the drift, the path and the shedding. Kept, with any saved value (it was how many petals rained). |
| `patternIntensity` | 0 to 100, 50 | How much colour the icing carries, at rest and where the voice re-pipes it: at 0 a blanco skull, white icing whose fronts are a colourless wet sheen (cream for a low voice, blue-white for a high one); at 50 pastel at rest, re-piped lines deep and glossy; at 100 full colour at rest, jewel-deep fronts, beads 1.3 times as large and a share of places 30% larger (at most 0.85). Followed at 6 a second. Kept, with any saved value (it was how strongly the patterns pulsed). |
| `candleFlicker` | 0 to 100, 50 | How far the voice's breath reaches the candles, never how bright they are: at 0 four steady flames, their height breathing only slowly with the level (0.9 to 1.1); at 50 syllables lean them 15 to 25 degrees and sibilants shiver them, 0.9 to 1.4 tall; at 100 they dance, up to 40 degrees and 1.6 tall, and a deep lean leaves a thin grey wisp of smoke for a second. The knock's draught bows them at every value. Followed at 6 a second. Kept, with any saved value (it was how much the eye-socket glows flickered). |
| `visitSensitivity` | 0 to 100, 50 | How hard a knock on the mic must be to bring the visit, by DNA's rule: never at 0, a peak of 0.9 at 50, 0.5 at 100. Taken at once. New. |
| `cameraDrift` | 0 to 100, 50 | How far the camera drifts round the frame's middle: none at 0, two slow waves (0.085 radians at 0.11 a second and 0.035 at 0.27) at 50, twice as far at 100, never further than 0.24. Followed at 0.3 a second. New. |

The shared Scene placement sliders apply. Trail veil no longer changes this scene (it asks the kit
for no afterglow, since falling petals and the wings would comb).

## On the small page and over a light backdrop

On a canvas under 520 px high (the 300x220 page): the frame is 3.4 by 2.8 round the 1920 page's
middle, (0, 0.85, 0); the icing is drawn 1.6 times as thick (at least 1.5 px) and simplified to 66
lines (six loops a socket, one scroll a cheek, the forehead flower in one layer), the 16 places
kept; the crown is five heads 1.3 times as large, whatever Petal density; only the two tall candles
stand; the petals are a third as many and 1.8 times as large; the monarch is 3.2 times as large and
lands on the outer side head on its path's side (weak point 4), its veins and margin drawn bolder
and its white spots left out, so the black margin reads at that size; only the forehead sequin is
kept. Nothing
is cut by the canvas edge: everything is clear of the outer 1% at the sides and 1.5% at the top and
foot and comes in over 2.5% and 3% more (Lunar's rule), at every drift and Scene placement.

Over a light backdrop (grey 217) the silhouette is carried by solids, never by added light: the
key leaves the skull's right side a shaded warm grey, the deep-rose border runs round its outline,
the foil is dark jewel tones, the marigolds and petals solid orange with dark folds, the monarch's
black veins the strongest contrast in the scene.

## How it is made

`overlay/muertos.js`, valid as a classic script and as a module, assigns `globalThis.TimbreMuertos`:
all of its arithmetic as pure functions over a skull's state, stepped at 1/60 s (six steps a frame
at most) from its own seeded generator, with no clock and no `Math.random`; `dress()` reads the
state into a sheet of what is drawn; `definition()` last, as Valentine's module. The skull's
surface, the icing's lines and their tubes, the foil, the sequins, the crown's ligules and leaves
and the bed are worked out in plain arithmetic too, so `verify` counts and measures them under
Node. The factory file is the kit's one line. The petals live in one fixed pool of 4300 (bed,
drift, path and falling), with 24 sequins, one monarch and 8 smoke wisps; nothing of the scene's own
is made in a step or a frame. Every part is in the scene from the first frame, the monarch
dissolved, so no program is made at a knock. The render suite makes the skull again from the
arithmetic beside the scene, frame for frame, and holds the two together, and what three.js is
handed to what the arithmetic dressed.

## The six weak points

1. **The piping at full view read as patches, not a piping hand.** In the spike every line of a
   voiced place was piped at once from its start, so a place went glossy as a patch, and the bead
   came only on a syllable and was small (the tip 1.16 times the line). Now one hand goes over a
   place's lines one after another, and the nozzle's bead (raised 0.45 of the line) rides its tip,
   with the freshest stretch behind it glossiest. Measured under Node in made-up quiet speech: a
   place being re-piped has one line under the hand at a time (15% of its lines on the mean; the
   spike's 100%), 4 hands going over the face at once on the median, and the tip, as the icing's
   vertex shaders raise it (`iceRaise`, its numbers read from the shader's own source), 1.71 times the
   dry line on the median (1.62 to 1.71, tenth to ninetieth percentile) and 1.48 times the wet line
   behind it, 10.3 px across on the 1920 page; in the render suite, with the skull posed, what a
   front changes across a line at its tip is 1.33 times as wide as 0.1 behind it on the median of
   the face's longest coloured lines.
2. **The idle wave was faint**: a band 0.07 tall in the face map, only the lines of one temperature
   coloured, at 0.85. Now a band 0.14 tall at full strength with a wake 0.4 long drying below it,
   the leading temperature's lines at the most colour Pattern intensity allows and the other's at
   0.75 of it. Measured under Node, at its middle it wets 38% of the icing's length past half (the
   spike's band, worked out the same way, 1%); in the render suite, halfway up the face has 2367
   more pixels of deep colour than between waves.
3. **The flames leaned less than the brief asks** at Candle flicker 50 (10 to 14 degrees against 15
   to 25). The puff is now strong enough. Measured under Node in loud made-up talk: 22.0 degrees on
   the median syllable at 50 and 24.7 at the ninetieth percentile, 40 at 100 (never past it); in
   the render suite talking leans them 26.0 degrees at the most at 50.
4. **The monarch on the small page** was about 26 px across, orange against the orange crown. It is
   now 3.2 times as large there, always lands on the outer side head on its path's side with its
   wings held up, so most of it is seen against the backdrop, and its veins and margin are drawn
   bolder there (its white spots left out). Its frame there is 3.4 by 2.8 round the 1920 page's
   middle, so its wings stay clear of the canvas's faded top through its flight, its perch and its
   leave-taking. Measured in the render suite at 4.8 s into each of four visits at Camera drift
   100: 34 to 37 px across as drawn (35 asked), 82 to 86% of it over the backdrop, its near-black
   pixels (veins and margin) 187 to 217 against 82 to 88 drawn as the 1920 page draws it and its
   pale ones (the spots) 0 or 1 against 25 to 32; leaving, still seen (178 to 304 pixels at 6.4
   and 6.9 s, its alpha 0.62 at 7.0 s); under Node, seen whole from its birth to the end of its hold
   on every visit at every drift, its alpha over 0.5 for at least 0.85 s of its leave-taking, and
   leaving from either outer head seen for 0.87 s without a break (its body clear of the sugar and
   the crown).
5. **The first knock cost one 6.5 ms frame**, its code running for the first time (laying the path
   2.9 ms of it). The bed's search grid is now made once with the bed, the path's slots are searched
   24 a step (11 steps for the 260 at Petal density 100, checked under Node), and `build()` runs the
   visit's code once on the scene's own skull (which is then laid again); that it ran is read, not
   timed: before the first knock the page has run a visit, an accent and a clearing (`ran()`). The
   first knock is not quite like any other: measured in the render suite on a page opened afresh at
   Petal density 100, its longest frame of script, with the twelve after it, is about 4 ms (3.1 to
   5.6 ms), 3.0 to 3.9 times the interquartile mean of the second before it, the better of three
   pages (3.0 to 5.4 a page on a busy machine; a later knock's 1.5 to 1.9 ms); with no rehearsal 6.9
   to 10.6 ms (6.0 to 7.2 times over nine pages, and as low as 5.2 times in the review's runs on a
   busy machine), and with the slots all searched at the knock 5.5 to 5.9 ms. Running the rehearsal
   four or twelve times instead of once took the first knock only to 3.4 to 4.3 ms, and was left
   out.
6. **At 0.8 s into the knock the two petals were edge-on** and read as one shape: they rose closed
   with the body turned side-on to the camera. Now they open as a V with the body turned to look
   away from the camera, so the two are always seen apart. Measured under Node through the birth:
   their middles at least 0.79 of a petal's own width apart on the 1920 page and 0.78 on the small
   one (0.96 and 0.95 at 0.8 s); the spike's, worked out the same way, 0.13.

## Where this departs from the brief

- The module is `overlay/muertos.js` (the brief said `overlay/dia-de-muertos.js`), as the task asks.
- The hold is 2.0 s, not until 6.7 s, and the clearing runs 5.9 to 8.4 s, so the voice is answered
  again by 8.9 s, not 9.7 s (ruling 2).
- No papel picado and no copal smoke (ruling 3).
- One hand goes over a place's lines one after another, in 1.6 times the brief's time for one line
  (1.92 s quiet, 0.64 s loud), where the brief sent a front along every line at once, each in 1.2 s
  quiet and 0.4 s loud (weak point 1; our call, not the owner's). A single line is piped faster
  than the brief's front, a whole place a little slower.
- The monarch is born from the two petals at the path's rim end (the spike's reading of "far end"),
  and rises past the front-left candle to the tall left candle.
- The monarch is 1.3 times the brief's size at 1920 (the spike's, so the landed visitor reads as
  the still's hero) and 3.2 times on the small page (the brief said 1.8, which measured 26 px, not
  the 35 it asked for), where it always lands on the outer side head on its path's side.
- On the small page the frame is 3.4 by 2.8 round the 1920 page's middle, not 3.4 by 2.25: with the
  brief's frame the bed's front, the path and the monarch's way crossed the canvas's edge, and with
  the build's first (3.4 by 2.6 round (0, 0.75, 0)) the monarch's wings reached the canvas's faded
  top at its loop, as it perched on the higher heads and as it left, so it faded out there.
- The path's petals are always taken from the bed, each slot the nearest bed petal shown within 0.9
  of it: at Petal density 0 its 24 (12 on the small page) from the bed's thin ring round the skull's
  base and the candles' feet (lent for the visit), where the brief had the middle head drop them.
  Dropped from the crown they would fall the skull's whole height in the path's 0.12 s hop; the ring
  lies near enough to fill every slot on either page at every Petal density, from either side
  (checked under Node through four visits at 0, 1, 2, 3 and 100), and a slot with none near would
  be left empty rather than filled from the crown.
- The flames lean out to their sides as well as away from the viewer (a lean along the view alone
  cannot be seen from the camera).
- The path's petals are a deeper orange (`#f26a04`, mixed 0.55) and 1.2 times as large, so the path
  reads against the bed.
- The idle wave has a wake and colours both temperatures (weak point 2).
- The monarch fades wherever its wings' tips would near the canvas's faded edge, and turns at most
  0.12 radians in a step.

## Decisions that were ours, not the owner's

- One hand per place, each line its share of the place's time by its length (a dot as a line 0.03
  long), and 1.6 times the brief's line time for the whole place (weak point 1).
- The cheeks keep one spiral scroll each with its dots and leaves: a smaller counter-scroll below it
  crossed the teeth and was taken out.
- A petal shed from a head that would start inside the dome starts on the sugar's surface.
- The small page's frame and the monarch's size there, above; on the small page it always perches
  on the outer side head on its path's side, and its white spots are left out so its bold black
  margin reads at that size.
- The frame's middle is the same on both pages; its size follows the page as it is drawn.
- The flower the monarch perches on is held grown from the knock until it leaves, whatever Petal
  density does meanwhile.
- The idle wave's strength moves at most 4 a second, so the mic switched on or off never takes it
  away or brings it in a frame.
- The drift's ground is the petals lying on it: each raises its cell while it rests there and
  lowers it again as it sinks or is taken back by the pool, and the petals that came to rest on it
  come down as far, so none is left lying on nothing.
- From a flower left of the crown's middle the monarch comes forward as it lifts off and crosses in
  front of the crown and the dome on its way to the upper right (the brief's way), rather than
  leaving to the upper left: flown straight to the upper right it went through the dome.

## Left alone, and known

- The pitch rests on `pitchAbove`'s known limits (Valentine's spec): music within about 21 dB under
  the voice, a held hum, and talk with no pause for long.
- The cool pair reads lighter than the warm pair at the same share: the colours are mixed over the
  white in linear light and lit by a warm key, so at music's 0.8 turquoise and violet come out mint
  and lilac where rose and marigold are deep (in the render suite, under the recorded music the
  cool pair's pixels of any colour are 20 times silence's, and its deep ones barely more). The
  brief's numbers are kept; a mix in the eye's own steps would change the pastel at rest the owner
  approved.
- The first switch to the skull in a browser session (an OBS session: the GPU process's first time
  for the page's size) freezes the source for some seconds: measured by the review in headless Edge
  (ANGLE on Direct3D 11) on a fast GPU, about 3.7 to 4.0 s on the 1920 page (some 0.4 s of the
  scene's geometry worked out, the rest the first frame making its 23 programs) and about 2.9 s on
  the small one; every later switch about 0.3 s (the kit makes every material anew at each switch).
  It is the heaviest first switch of the kit's scenes (Halloween's next, about 3 s). The streamer's
  way round it, in the documents: select it once before going live. Both pages' icing is built
  whatever the page (about 0.1 to 0.2 s of the first switch), so a page resized across 520 px finds
  the other's ready.
