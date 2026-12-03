# New Year fireworks, over still water

Date: 2026-12-02. Effect id: `new-year-fireworks` (unchanged). One of the eighteen seasonal scenes
that are being rebuilt as floating 3D scenes on the scene kit; the 3D successor of the 2D New Year
fireworks.

A throwaway spike was shown in the gallery: silence, quiet talking, talking later, a loud phrase,
a voice at 150 Hz and at 220 Hz, music, a thump's barrage, the great willow at its fullest and
raining onto the water, the smoke hanging, the sky cleared and answering again, talking and the
finale's willow over a light backdrop, and talking and the finale in the 300x220 box. The owner
said "Build it". Three things were named to be better than the spike: the stars to read on a dark
and on a light backdrop alike, measured; finer, more believable smoke; and the launch sites used
across the whole shore in ordinary speech, the spread measured and stated for the voice at 150 Hz,
the voice at 220 Hz and music. This is the spike, built to the standard of the Autumn ring, with
those three worked on. Where the spike, the owner and the brief said nothing, the choices are ours,
and are marked "our call, not the owner's".

## What it replaces

Rockets on the flat 2D canvas: a bass spike (the bass of the old 750 Hz slices against its own
slow average, with the waveform's loudness) launched a rocket from the bottom edge, which burst
into a ring of sparks under gravity; the treble dusted the bursts with white sparkles; with the mic
off and Idle animation on a burst went up about every 3 s. Its colours came from the palette, so
Colour hue and Colour speed moved them. Settings: `burstChance` (how low the spike's threshold
was), `particleCount` (28 to 88 sparks a burst), `gravity` (the sparks' fall) and `trailFade` (a
veil over the canvas times the dock's Trail veil %, so it showed only with Trail veil up).

## What it is

We stand low on the near shore of a lake at night. Across the still, dark water a far shore lies
as a thin strip: a treeline, a small town with lit windows, a church spire, a lighthouse on the
left point, a Ferris wheel strung with coloured lights, a jetty with lamps, and a faint glow of
town light behind it. Eight launch sites stand along a line on the water in front of it, each
with a small red light. The sky is the stream's own backdrop: nothing is drawn there but the
display. The water fades softly at its sides and at its foot, and mirrors the display: each
rocket, star and flash is drawn again below the surface, stretched and broken by the ripples (the
trail sparks are not), the town's lit windows smear down the water, and under each of the
brightest bursts a column of its light runs down the lake.

## What the sound does

- **The shore is the voice.** Each site listens to one run of three log bands, the left the lowest
  (84 to 137 Hz) and the right the highest (2.7 to 4.4 kHz), each with its own colours: red,
  orange, gold, green, cyan, blue, violet and white from the left.
- **The ear (Summer's).** Each band is taken against its own slow average and spread, what all
  eight share is taken out, and the voice's own colour is kept beside it, as the Summer sea and the
  Autumn ring do. A band rising over its own average charges its site; the charged site that has
  fired least lately sends a shell up on a visible trail. A site that has sent nothing up for five
  seconds charges a little as well, so every site is used now and then whatever the voice.
- **How many, how high, how big.** How many go up is a budget the level fills (Burst chance scales
  it); how high and how big each bursts is the level, how far its band stands out, and the
  syllables. No burst rises above 0.84 of the way up the view on any page however the camera
  drifts. A whisper sends none up.
- **What each site throws.** The low sites peonies, chrysanthemums, willows and palms; the high
  ones rings, crackles and strobing peonies, with a few peonies and chrysanthemums.
- **A burst.** A flash; stars that slow by drag, fall by gravity and fade; some change colour, some
  trail sparks, willows trail long gold that hangs, crackles pop into glitter, strobing stars flash;
  a ball of smoke that the later bursts light from inside. A star that reaches the water dies on it
  with a glint.
- **A thump is the finale.** A hard peak of the mic (the shatter machine, as every thump scene
  hears it) starts a barrage across the whole shore, 18 shells from both ends inward and out again
  with 8 mines bursting low from the water, then one huge gold willow that fills the sky and rains
  down onto the lake. The smoke hangs, lit gold by the willow, then clears and drifts off as the
  wind gets up. The display answers the voice again 3.6 s after the willow is done and Relaunch
  seconds more. A peak while the finale is on, or in the 10 s after the voice is answered (its
  rest), adds three crackles and starts no finale; the first peak heard after the rest starts the
  next finale, however long since the last finale (a peak under 0.6 s after one heard in the rest is
  not heard: DNA's 0.6 s), so a loud voice gets a finale, the voice answered at least
  10 s, then another, and a peak's crackles belong to a finale and its rest only. A peak in the
  first 0.4 s the mic is on is not heard (DNA's rule, kept after a finale too), so a pop as the mic
  opens starts nothing. Nothing snaps:
  whatever is in the air finishes its own flight.
- **In silence** the last embers fall, the smoke drifts, the water goes dark, and now and then a
  glitter of sparks hangs in the sky a moment. The camera drifts slowly round the frame's middle.

With the mic off and Idle animation on, a shell goes up every 2.6 to 4.2 s, whatever Burst chance
is; nothing starts a finale. With the mic and Idle animation both off, nothing moves, not even the camera.

## Colours

Its own: the palette does not recolour it (our call, not the owner's; the old effect followed the
palette). The sites' families (sRGB, main and second): red `#ff2c28` and `#ffc45a`, orange
`#ff7a18` and `#ffe496`, gold `#ffc43e` and `#fffae1`, green `#40ff60` and `#d6ff5a`, cyan
`#24ecde` and `#beffff`, blue `#3c76ff` and `#b0c4ff`, violet `#c04cff` and `#ff56cd`, white
`#ecf0ff` and `#ff92c4`. The willows and some palms gold `#ffb248`; crackles' glitter `#ffe2a6`;
silver trails `#f2f2ff`; the sites' lights `#ff3c1e`; the water `#0a101e` deep and `#283450` its
sheen; the far shore `#10121a`; the smoke `#6c6a76`.

## Settings

| Setting | Range, default | What it does |
|---|---|---|
| `burstChance` | 0 to 100, 60 | How many shells the voice sends up: a share of the launch budget, none at 0, five thirds at 100 (measured: 0, 9 and 15 shells in six seconds of talking at 0, 60 and 100). Idle animation's shells go up whatever it is (measured: 17 in a minute at 0, 60 and 100). Kept, with any saved value; at 0 it now means none at all (the old effect still sent a rocket up on a strong bass jump). |
| `particleCount` | 0 to 100, 50 | How many stars a shell bursts into: 0.2 of them at 0, 1.8 at 100 (measured: 69 stars in the air at 0, 384 at 100). Kept. |
| `gravity` | 0 to 100, 40 | How fast the stars fall: none at 0 (they hang where they slow), two and a half times at 100 (measured on the mean, in the scene's units a second: the stars rising 0.033 at 0, so they hang, and falling 0.753 at 100). Kept; at 0 it now means no fall at all (the old effect's sparks still fell). |
| `trailFade` | 0 to 100, 30 | How soon the trails go: every trail spark lasts, and every star's streak is, 1.52 times as long at 0 and a quarter of that at 100 (measured: 312 trail sparks in the air at 0, 19 at 100). Kept. |
| `finaleSensitivity` | 0 to 100, 50 | How hard a peak must be to start the finale, by DNA's rule; never at 0. New. |
| `relaunchSeconds` | 0 to 10, 0 | How much longer, once the great willow is done and its smoke has cleared (3.6 s), before the voice is answered again (measured under Node from the thump: 12.07 s at 0 to 22.07 s at 10, each step 1.000 s; the table is in `docs/EFFECTS.md`). New. |
| `cameraDrift` | 0 to 100, 50 | How far the camera drifts: none at 0, twice as far at 100. New. |

Burst chance, Particle count, Gravity and Trail fade moved in one go are followed at 6 a second,
Camera drift at 0.3, not taken at once. The old effect had no other setting, so none is retired.
Trail veil, which set the old effect's veil, no longer changes this one (it asks the kit for no
afterglow; Trail fade is its own).

## How it is made

`overlay/fireworks.js`, valid as a classic script and as a module, assigns
`globalThis.TimbreFireworks`: all of its arithmetic as pure functions over a night's state, stepped
at 1/60 s (six steps a frame at most) from its own seeded generator, with no clock and no
`Math.random`; `dress()` reads the state into what is drawn; `definition()` last, as the Autumn
ring's. The factory file is the kit's one line. The sparks live in fixed typed-array pools (8192
sparks, 768 puffs, 64 bursts), and nothing is made in a step or a frame. Every spark is one
instanced quad, drawn three ways from the same four lists: its solid dot, its glow and its
reflection. The water, the far shore, its reflection and the town's glow are four meshes with
shaders of their own; the smoke is points drawn from a painted texture of four billows. Every part
is in the scene from the first frame. The render suite makes the night again from the arithmetic
beside the scene, frame for frame, and holds the two to the last digit, and what three.js is
handed to what the arithmetic dressed.

## What had to be better than the spike

1. **Stars on a light backdrop.** In the spike's still over a light backdrop the stars are small
   dots in pale smudges of their glow, and the trails all but vanish. The spike already drew a
   solid dot, normally blended, under its glow of added light; what changed is the balance. A
   star's glow is weaker and narrower (0.5 of its brightness over 2.3 of its radii, where the
   spike's was 0.8 over 3.4), its white-hot core smaller and less white (0.35 of the heat, the
   spike's 0.75), and its solid dot opaque out to 0.8 of its radius (the spike's faded from half),
   in its colour with an edge darker still (its colour times 0.42: `EDGE_DARK`), drawn over the
   smoke and the glow. The dot hides the page by its opacity but keeps the brighter of itself and
   what is drawn under it, channel by channel, so its darker edge is never a dark rim in its own
   bright glow nor a cooling ember a speck in another star's; and the scene asks the kit for no
   afterglow, which the kit wipes wherever a solid thing was drawn (with the 0.04 s asked for at
   first, a dimming, strobing or dying dot cut a hole in its own fading glow). Measured in the
   render suite, the same night drawn with the sparks' glow alone and with their dots as well,
   mid-barrage and at the great willow: 0 and 0 pixels darker for the dots by 24 of 255 or
   more. Measured in the render suite after three seconds of talking: the stars alone
   (dots and glow) stand 18 of 255 or more away from a light grey (217) in 11186 pixels and
   from a dark grey (30) in 13139, 24.2 and 45.6 of 255 on the mean where
   they are drawn; their dots alone 4441 and 6525 pixels. The check holds the light
   figures over half the dark ones. A pale star (white, cream, pale blue, pale cyan) still read
   on a light page as a grey disc in the white ring of its glow, its body within about 12 levels
   of the page; its dot now leaves up to 0.15 of the page showing, light added over a light page
   and next to nothing over a dark one (worked out under Node: its body 23 to 38 levels above a
   light grey, where it was -9 to +11; over a dark grey 4 to 5 levels brighter than before, over
   black the same). Measured in the render suite, the dots alone through six seconds of talking:
   2188 of 2629 pale-dot pixels stand 18 of 255 or more above the light grey and 302 within 12 of
   it, where 1157 of 2740 and 1155 did.
2. **The smoke.** The spike's puffs were a soft disc heaped with forty round blobs, began large
   (0.7 and 0.22 times the shell's radius across) and faded whole. A puff now begins smaller (0.32
   and 0.12 times the radius), a shell leaves more of them (5 and 5 times its radius, the spike's 4
   and 4), and each is drawn from four painted billows, a soft body heaped with rounded lumps that
   are each a short walk of soft blobs, smaller toward the edge, under a fine grain; it turns
   slowly as it drifts, and as it ages the shader cuts it below a rising level, so that it wears
   into wisps rather than fading as a disc. The bursts light it from inside, and the finale's smoke
   clears puff by puff as the wind gets up. The pool is 768 puffs (the spike's 3200), a rocket's
   trail smokes only while under 60% of it is in use, and a puff refused when it is full is simply
   not made.
3. **The whole shore in ordinary speech.** The spike charged a site by its z and its row squared
   (2.2 of the row), so the voice's colour decided much of where the shells went, and the most
   charged site always went first. Now the row leans a charge by half of it, a site that has sent
   nothing up for five seconds charges with the level as well, among the charged sites the one
   that has fired least lately goes first, and a site that has fired more than its share lately,
   unless it is charged 3 more for each recent launch over the eight's mean, is held back: it gives
   way to any ready site that is not, and when every ready site is held back, the one of them that
   would go first goes. Measured in the render suite,
   launches a site from the left over thirty seconds of each sound recorded through the real
   analysis: 9 8 8 9 8 8 8 7 (65 in all) for the speech at 150 Hz, 6 9 9 8 8 8 8 7 (63) at 220 Hz,
   and 6 6 6 6 6 5 13 5 (53) for the music (before that last rule 6 6 6 6 6 5 14 5; as the rule was
   first built, holding a site back even with no other ready, 6 6 6 6 6 5 9 5, which threw shells
   away; the speech the same each time). The check holds every site at 3 or more for each sound,
   and for each sound the busiest site at no more than three times the least.

## Decisions that were ours, not the owner's

- The colours are the scene's own, not the palette's.
- Nothing is cut by the canvas's edge: besides the water's and the far shore's fades in the scene's
  own frame, everything is clear of the outer 1% of the canvas itself at its sides and 1.5% at its
  top and foot and comes in over 2.5% and 3% more, whatever the drift and Scene placement do
  (measured before that fade was added: at Camera drift 50 the water reached the canvas's left edge
  after thirty seconds, and at 100 the far shore and its reflection reached the right edge).
- The fades in the scene's own frame are worked out with its undrifted camera without Scene
  placement, so the lake moves and shrinks with the scene as it is placed.
- The great willow goes up from the middle and stands no higher than 0.84 of the way up the view;
  the barrage is 18 shells and 8 mines, about two seconds long.
- The voice is answered again 3.6 s after the willow's end, so the smoke has a moment to clear,
  and Relaunch seconds more (default 0). As first built, Relaunch seconds was the shatter
  machine's calm wait and did nothing from 0 to 8; the first review round had it count from the
  willow's end, gave the machine a calm wait of its own (3 s), had a peak at any stage of the
  finale add crackles, and had no new finale start until the voice has been answered for 10 s. The
  second made one rule of every peak the machine hears, whatever the machine's own state: crackles
  while a finale is on or in its rest (and none up after it), any other peak a new finale; the
  machine's pieces never come home now, so it has no calm wait at all. The third kept DNA's
  mic-open rule after a finale too: the machine keeps it only while whole, so the night does (a
  peak in the first 0.4 s the mic is on is not heard).
- The bursts' light comes from twelve places for the six brightest bursts, so a burst among them
  has its light at full the step it bursts; with none free it takes the fading light giving the
  least (in the nights measured, no place was ever so taken). A site over its share of launches
  waits only while a site not held back is ready; when every ready site is held back, the one that
  would go first goes.
- Idle animation sends a shell up every 2.6 to 4.2 s (the old effect's every 3 s).
- The smoke all but vanishes over a light backdrop (below).
- `finaleSensitivity` and `relaunchSeconds` named after the effect's own finale.

## Left alone, and known

- The smoke is grey and normally blended: it shows over a dark backdrop and all but vanishes over a
  light one (measured alone eight seconds after a thump: 24228 pixels 18 of 255 or more from
  the dark grey, 0 pixels from the light; 6.7 and 3.6 of 255 from
  them on the mean where it is drawn). Smoke dark enough to show over a light backdrop would read as soot over a dark one.
- A Particle count setting missing from a config falls back to 50 in the scene; the page's config
  handling always fills it first, so that fallback is never seen on screen (a Node check reads it
  from the source).
- The trail sparks are not mirrored in the water; the rockets, the stars and the flashes are.
- The voice sends no shell up while ten rockets are in the air, but the finale's own shells and
  the crackles a peak adds are not held to that (measured under Node: a thump and three more peaks
  0.6 s apart, 16 rockets at once, more than ten for 1.5 s).
- Music, beeping tones and a sound in one site's band lean on one or two sites as they did before
  the fairness rule: the rule spreads shells only while a site not held back is ready, and when
  every ready site is held back the one that would go first goes, so no shell is thrown away
  (measured under Node over a minute of each of
  the review's recorded sounds at Gain 100% and Burst chance 60, the busiest site against the
  least: music 3.3, a beeping 3.3 kHz tone 5.3, a beeping 1 kHz tone 4.1, a voice-like sound in one
  band 6.1; before the rule 3.2, 5.3, 4.1 and 6.1; as the rule was first built, holding the site
  back even with no other ready, 2.2, 3.0, 3.0 and 2.9, but with up to 28% fewer shells in all).
  Passing such a site's shell to a neighbour instead evened music to 2.7, but sent shells up from
  sites whose bands were quiet, up to 45% more of them than before the rule; a stronger rule that
  also charged the quiet sites evened music further but changed how speech is spread. Both were
  left out.
