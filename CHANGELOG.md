# Changelog

All notable changes to **Timbre** are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); the patch number
tracks the repository's commit count at release time.

Nothing was tagged between the initial release and 1.0.9, so that release
collects every change in between. Commit hashes and landing dates are noted for
traceability.

## [Unreleased]

**Update all three page folders and re-paste the matching action in each
bot.** On a shared endpoint set [`sbinstance`](docs/SETUP.md#choosing-the-right-bot)
before refreshing any pages. Follow the [update order](docs/SETUP.md#updating).

### Fixed

- The dock shows unconfirmed edits, clears stale errors after a successful
  empty read and keeps its settings when the same bot reconnects empty.
  An unnamed dock stays locked after a failed first subscription.
- A named OBS source retries a lost first reply. Refreshed pages avoid
  stale transport scripts and wait for a verified match before capture.
  Preview and copied addresses use the effective local WebSocket port.
  A new preview waits for verification. A known identity mismatch blocks
  copying an address until the original bot returns.
- Streamer.bot can replay literal timestamps in Matrix messages and valid
  settings that exceed its broadcast parser's depth or number limits.
- A missing effect no longer erases the working canvas on resize. Failed
  pins retry on an empty replay. One disposal error no longer prevents
  cleanup of other scene resources.
- A reconnected microphone takes priority over a substitute with the same
  label. Installation checks reject ambiguous action IDs, invalid exports
  and missing or incorrectly typed action settings.

## [1.0.500] — 2026-12-31

Sprint 18 changes tests and documentation. No page refresh or action update
is needed for this sprint alone.

### Added

- [Setup and effect checks](docs/ACCEPTANCE.md) cover two clean installations,
  all 52 effects on three page sizes and the remaining operator review.
- Run `npm run verify:tree` to check 65 deliberate changes
  to the [Christmas Tree scene and shaders](docs/superpowers/plans/2026-11-23-christmas-tree-scene.md#scene-and-shader-mutations).

### Changed

- The regular render suite checks the tree’s boughs, snow, tilt, lights,
  palette and response to muting the microphone. It now requires at least
  six live textures and zero left after exit.
- Summer Tide’s stillness check now compares three consecutive frames at
  each step. It checks for brief flashes and verifies that the clock and
  camera stop and motion returns. See [the test record](docs/ACCEPTANCE.md#summer-tide-stillness).
- The [remediation plan](docs/REMEDIATION-PLAN.md#implementation-status)
  separates the original audit from the changes and deployment steps.

## [1.0.498] — 2026-12-31

Sprint 17 changes `control`. Refresh the dock. Keep the existing overlay
and Sprint 15 action.

### Added

- [OBS measurements](docs/OBS-CAPACITY.md) compare pinned Matrix and Sunburst
  at three sizes, a three-effect mix and the cost of the dock preview. Use the
  offline scorer to compare a different performance budget.

### Changed

- The dock now explains how a long source address can fail in the OBS field
  or at Streamer.bot. For long [Matrix messages](docs/SETUP.md#long-matrix-messages),
  pin the effect and mode and let Streamer.bot supply the saved text.

## [1.0.496] — 2026-12-31

Sprint 16 changes `overlay`. Refresh each source and the dock preview.
Keep the Sprint 15 action. [Check each installation](docs/INSTALLATION-CHECK.md)
before switching profiles or updating a shared checkout.

### Fixed

- A browser could open its default input even with a selected microphone
  present. Timbre now requests a listed device by exact ID, rechecks after
  first permission, and switches back from fallback when it sees the device
  return. It can still use the default if the selected input is missing.

### Added

- A read-only installation check compares the embedded action, queue,
  mappings and files. An optional online pass verifies the expected bot,
  running action and served bytes without running the action.

## [1.0.494] — 2026-12-31

Sprint 15 requires one **Timbre Push** update. Refresh all pages first,
then re-paste and compile `actions/timbre-push.cs` in its blocking queue.
Keep each bot's own saved settings. No additional assembly is required.

### Fixed

- The action checks JSON syntax and the 65,536 UTF-16 unit limit before
  both saving and replaying. It refuses invalid edits without replacing
  the saved snapshot and leaves an unreadable cache available for recovery.
- An empty cache answers a sync with `timbre:empty`. A valid older object
  still replays, with microphone processing on if that setting is absent.

## [1.0.492] — 2026-12-31

Sprint 14 changes all three served folders. Refresh every source and reload
the dock. On a shared port, set `sbinstance` on each address before use.
Deploy together with Sprint 15 for a new or empty installation. Older actions
can still replay saved settings but cannot signal an empty cache.

### Fixed

- The dock waits for a confirmed subscription and a saved snapshot or an
  explicit empty result. Slow replays no longer let early edits replace unrelated
  settings. A damaged cache requires a fresh operator edit.
- Each page checks the Streamer.bot name and ID on reconnect. A different bot
  cannot receive pending edits or change the picture or microphone. The preview
  and copied addresses carry the intended name.

## [1.0.490] — 2026-12-31

Sprint 13 repairs effect recovery. Update `overlay` and refresh every source and
the dock preview. No action update is required.

### Fixed

- A missing or failed effect can start on the next delivery of the same settings,
  including a URL-pinned effect. The overlay keeps the previous drawing when it
  can and otherwise falls back to the bar visualizer.
- The scene kit reports startup failure and releases partial scenes. A failed
  selection leaves the microphone and the saved settings alone.

## [1.0.488] — 2026-12-31

Sprint 12 updates the test tools. Run `npm ci` to refresh an existing test checkout.
OBS sources and the Streamer.bot action need no changes.

### Fixed

- The mock server and tests now require `ws` 8.23.4 or later in the 8.x line.
- Jelly's stillness check now distinguishes sparse one-level differences in rendered
  frames from animation. The test also checks the camera and rejects a moving control.

## [1.0.484] — 2026-12-08

St Patrick's Day, Easter Eggs and Día de Muertos are rebuilt as floating 3D scenes. Copy `overlay`
and `shared` (new: `overlay/shamrocks.js`, `overlay/easter.js` and `overlay/muertos.js`; changed:
`overlay/factories/st-patricks-shamrocks.js`, `overlay/factories/easter-eggs.js`,
`overlay/factories/dia-de-muertos-calavera.js`, the three overlay pages and `shared/viz-config.js`),
then refresh every Timbre source and the dock; nothing to re-paste into Streamer.bot.

### Added

- **St Patrick's Day settings**: `showerSensitivity` (0 to 100, default 50: how hard a thump of the
  mic must be to bring the sun-shower; never at 0) and `cameraDrift` (0 to 100, default 50; moved in
  one go, the camera follows slowly), and the shared Scene placement sliders. What the new effect is
  made of is in `overlay/shamrocks.js` (`TimbreShamrocks`), loaded by all three overlay pages and by
  `verify` under Node, and documented in `docs/EFFECTS.md` ("St Patrick's Day").
- **Easter Eggs settings**: `revealSensitivity` (0 to 100, default 50: how hard a knock on the mic
  must be to bring the reveal, never at 0) and `cameraDrift` (0 to 100, default 50; moved in one go,
  the camera follows slowly) for Easter Eggs, which also has the shared Scene placement sliders now.
  What the new effect is made of is in `overlay/easter.js` (`TimbreEaster`), loaded by all three
  overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("Easter Eggs").
- **Día de Muertos settings**: `visitSensitivity` (0 to 100, default 50: how hard a knock on the
  mic must be to bring the monarch's visit; never at 0, a light tap at 100) and `cameraDrift` (0 to
  100, default 50; moved in one go, the camera follows slowly) for Día de Muertos, which also has
  the shared Scene placement sliders now. What the new effect is made of is in `overlay/muertos.js`
  (`TimbreMuertos`), loaded by all three overlay pages and by `verify` under Node, and documented in
  `docs/EFFECTS.md` ("Día de Muertos").

### Changed

- **St Patrick's Day is now the rainbow's end**, a scene on the scene kit. The falling shamrocks,
  the flat rainbow and the pot in the corner are gone. A strip of turf runs along a short dry-stone
  wall, white clover grows along its foot, an old black pot of gold sits at its right-hand end, a
  fine shower falls over it and a rainbow stands in the rain; the backdrop is your stream's own. The
  rainbow is your voice: its eight colours each hear one part of the sound, from about 84 Hz (red,
  outside) to 4.4 kHz (violet, inside), so the shape of your voice shows as the bow's colour
  balance; your pitch sets how high the bow stands and which colour leads (a 150 Hz voice holds a
  low bow led by orange, a 220 Hz voice a tall one led by green), read above what sounds under your
  voice as Valentine's Day reads it. How loud you are is the sun and the bow's strength; your
  syllables are the shower, and the wall gets wet and stays wet a while, so a minute of talk looks
  different from the first seconds. A loud syllable sends a swell of colour down the bow's right leg
  and the gold stirs (Gold rate). Music is a double rainbow, with a darker band between the two (on
  the small 300x220 page a single bow). In silence a drizzle falls, a faint ghost of the bow stands
  (a mic's low hiss counts as silence) and the clover folds up and dozes, as white clover does at
  night. A thump of the mic
  brings the sun-shower: a squall sweeps in and drains the bow (both bows, in music), the sun breaks
  through, the bow is redrawn from its far foot and comes down into the pot, the gold glows and
  spills into the clover,
  a four-leaf clover unfolds by the pot, and by about 10 s it has cleared and answers your voice
  again; in ordinary talk the bow's foot stands just off the pot. Over a light backdrop the bow is
  a watercolour band darker than the page. The settings keep their names and saved values:
  Shamrock density is how much clover grows, Rainbow saturation how much colour the bow carries (a
  white fogbow at 0), Gold rate how lively the gold is (how many coins hop and spill). Over the pot,
  the bow and the whole picture the light pulses at most twice in a second (single points down the
  bow's right leg flicker as raindrops cross them). Trail veil no longer changes this effect, and the
  palette does not recolour it.
- **Easter Eggs is now Written in wax**, a scene on the scene kit. The row of bouncing pastel eggs,
  the painted sky and the little pixel bunny are gone. A goose egg turns slowly on a turned wooden
  stand on a cushion of moss, and your voice writes its pattern in hot wax: a brass pen on a wooden
  arm touches the egg, the arm sliding up and down a post to the height of your voice (a low voice
  writes round the egg's belly, a high one near its point), how loud you are sets how bold the
  ornament is and how bright the bead of molten wax at the pen glows, the shape of your voice picks
  the ornament word by word (bands of lozenges, wolf's teeth, wheat ears), your pauses are left as
  plain shell, and the rise and fall of a lively voice bends the band it writes. The fresh wax glows
  amber and cools to near-black; every 16 s of writing the egg is dipped a shade darker (ivory,
  yellow, orange, madder red), so a minute of talking looks plainly different from ten seconds.
  Music writes one unbroken band round the middle. A nest of finished eggs lies beside it, rocking
  and hopping to your low syllables, a hare hides in the long grass behind it with only its ears
  showing, and hazel catkins tremble at your s-sounds; the backdrop is your stream's own. A thump of
  the mic is the reveal: the egg is dipped dark, a ring of warmth melts the wax off from the top
  down so every line you wrote comes out in the colour it was written over, the egg is varnished,
  laid in the nest, and a fresh egg is lowered onto the stand; the hare bolts through the long grass,
  only its back and ears showing over it, and comes back. A
  peak during that, or in the 10 s after, nudges the nest or stamps a small flower into the band
  instead; a peak in the first 0.4 s the mic is on is not heard. Nothing reaches the edge of the
  source, every egg keeps its outline over a bright backdrop as well as a dark one, the light never
  pulses more than twice a second, and on the 300x220 page the egg is ruled in fewer, larger
  cells and drawn in bolder strokes so its ornament reads there. The scene keeps its own colours (the palette never applied to
  the 2D effect either). The effect's name and id are unchanged.
- **The Easter Eggs settings, for saved profiles**: `eggCount`, `patternStyle` and `bunnyChance` stay,
  with their dock labels, any saved values and their defaults (50, 75 and 50), but what they do has
  changed. Egg count is now how many finished eggs lie in the nest (none at 0, where each finished
  egg is laid in the moss instead; 5 at 50; 10 at 100). Pattern style is now the hand the pen
  writes in, with the old steps: stripes under 25, wheat ears to 49, wolf's teeth to 74, mixed from
  75 (moved, the egg's writing fades into the new hand over 0.6 s). Bunny chance is now how bold the
  hare is: no hare at 0; its ears, its hops and its bolt above that; at 100 it may also sit up in
  the grass on a loud phrase. What each does is in `docs/EFFECTS.md` ("What each setting does").
- **Trail veil no longer affects Easter Eggs** (the 2D effect painted a veil at Trail veil's
  opacity; the scene asks the kit for no afterglow, and the backdrop is your own).
- **Easter Eggs hears the log bands**, not the old 750 Hz slices: `tools/input-readers.mjs` has the
  eggs' eight runs as a group of their own (16). The render suite's old check that the Pattern knob
  rebuilt the 2D row of eggs is replaced by checks of the new scene.
- **Día de Muertos is now a sugar skull iced by your voice**, a scene on the scene kit. The flat
  face and the petal rain are gone. A moulded sugar skull, friendly and ornamental, sits on a bed of
  marigold petals between four cream candles, crowned with marigolds, its eyes and nose crinkled
  foil and its face piped with royal icing inside a deep-rose scalloped border; the backdrop is your
  stream's own. In silence the icing is dry, matte and pastel. Your voice is the decorator's hand:
  each part of the face, from the chin up to the crown, hears one part of the sound (low sound low
  on the face), and where your voice is, a glossy wet front with a bead at its tip pipes that
  part's lines one after another in deeper colour, drying back to pastel when you stop; the parts
  that answer move round the face as you talk. Your pitch is the icing's temperature: a lower voice
  pipes in rose and marigold, a higher one in turquoise and violet, and the dry icing leans the same
  way a little. Your syllables lean the candle flames and the level makes them taller, but their
  light never follows your voice (it stays within 8% of its rest, and a taller flame is no
  brighter), so they never flare. Petals fall from the crown on the side being iced and gather at
  the skull's foot. Music ices both halves of the face alike. With the mic off and Idle animation
  on, a wave of gloss climbs the face every 8 s, drying off where it stands when the mic comes back.
  A knock on the mic is a visit: a draught bows the flames in turn and lays a path of petals to
  the skull's foot, two of its petals unfold into a monarch butterfly that flies up past the tall
  candle and settles on the crown, the whole skull is iced in full colour from the crown down and
  held so for about 2 s while it fans its wings, then it flies away and the icing dries from the
  chin up; your voice is answered again about 9 s after the knock. A knock during that, or in the
  10 s after, is a small accent instead (at most one each 1.5 s and six in all), and one in the
  first 0.4 s the mic is on, such as a pop as it opens, is not heard. Nothing reaches the edge of
  the source, it reads over a bright backdrop as over a dark one, and on the 300x220 page it is
  laid out larger and simpler, the monarch always landing on a side flower so its wings show
  against your backdrop. The scene keeps its own colours (the palette never applied to the 2D
  effect either). The effect's name and id are unchanged. The first time you switch to Día de
  Muertos in an OBS session the source can freeze for a few seconds while its shaders are made
  (about 4 s on a fast PC; switching to it again later takes about a third of a second), so select
  it once before you go live.
- **Día de Muertos's settings, for saved profiles**: `petalDensity`, `patternIntensity` and
  `candleFlicker` stay, with their dock labels, any saved values and their defaults (60, 50 and 50),
  but what they do has changed. Petal density is now how many marigolds and petals there are: three
  small heads and a thin ring of petals at 0, seven heads and a full bed at 50, eleven heads and a
  wide bed at 100, with more petals falling and gathering as it rises (on the 300x220 page the
  crown always keeps its five heads; it was how many petals rained). Pattern intensity is now how
  much colour the icing carries: white icing on the sugar at 0,
  pastel at rest at 50, full colour at 100 (it was how strongly the patterns pulsed). Candle flicker
  is now how far your breath reaches the flames, never how bright they are: steady at 0, leaning 15
  to 25 degrees on your syllables at 50, dancing up to 40 degrees at 100, where a deep lean leaves a
  wisp of smoke (it was how much the eye-socket glows flickered).
- **Trail veil no longer affects Día de Muertos** (the 2D effect painted a veil at Trail veil's
  opacity; the scene asks the kit for no afterglow, and the backdrop is your own).
- **Día de Muertos hears the log bands**, not the old 750 Hz slices: `tools/input-readers.mjs` has
  the skull's eight voices as a group of their own (17), and the skull's line of
  `tools/input-expectations.json` goes.
- **No seasonal 2D effect reads the slices any more**: with St Patrick's Day (its eight stops are
  reader group 15), Easter Eggs and Día de Muertos rebuilt, `npm run verify` lists only the 11 scene
  modules and the blob's outline as reading `slices`. `tools/input-readers.mjs` no longer has group 5
  (the old effects' `bandAverage` and the lines of it it held), the render suite's guard on the
  slices no longer has a seasonal effect (the shamrocks' line of `tools/input-expectations.json` goes
  too), and its pass over every effect holds each to 8 ms: none is given 40 ms any more.

## [1.0.424] — 2026-12-07

Valentine's Day is rebuilt as a floating 3D scene. Copy `overlay` and `shared` (new:
`overlay/valentine.js`; changed: `overlay/factories/valentines-hearts.js`, the three overlay pages
and `shared/viz-config.js`), then refresh every Timbre source and the dock; nothing to re-paste
into Streamer.bot.

### Added

- **Valentine's Day setting**: `cameraDrift` (0 to 100, default 50; moved in one go, the camera
  follows slowly) for Valentine's Day, which also has the shared Scene placement sliders now. What
  the new effect is made of is in `overlay/valentine.js` (`TimbreValentine`), loaded by all three
  overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("Valentine's
  Day").

### Changed

- **Valentine's Day is now Heartstrings**, a scene on the scene kit. The hearts bubbling up from the
  bottom and the flat heart in the middle are gone. One heart hangs in the air, made of small paper
  hearts (crimson faces, gold-foil backs) threaded on silk threads that come down out of nothing,
  and in an open heart-shaped window near its middle hangs a ruby-glass heart that beats; the
  backdrop is your stream's own. Your voice turns the paper hearts on their threads: each column of
  the heart hears one part of the sound, from about 84 Hz at the left lobe to 4.4 kHz at the right,
  so how loud you are and your syllables say how many columns turn to their gold, and the shape of
  your voice says which; your pitch sets how high in the heart the gold sits, read above what sounds
  under your voice, so that music well under it, or a low hum or hiss in the room, does not drag the
  gold down, and a note you hold, or talk with its ordinary pauses, is not taken for the room; talk
  with no break at all for long (12 to 26 s over a steady sound such as a fan, about two minutes in
  a quiet room) can still lift a high voice's gold to the top until you pause (measured under Node
  through the scene's own `update()`, on made-up voices at 150 Hz and 220 Hz, with "dB under"
  against each voice's level with its pauses, which is about 2.7 dB under its level while it sounds:
  the gold led to 0.346 and 0.754 of the heart's height alone; with music under them 0.345 and 0.753
  at 24 dB under, 0.334 and 0.741 at 21 dB, 0.298 and 0.663 at 18 dB, 0.257 and 0.554 at 15 dB and
  0.225 and 0.453 at 12 dB, so music within about 21 dB of the voice still drags it down; with a
  hiss, pink noise at -60 dBFS (about 36 dB under the voices while they sound), 0.346 and 0.754;
  with a 60 Hz hum at -60 dBFS (about 36 dB under) 0.346 and 0.754, at -50 dBFS (about 26 dB under)
  0.348 and 0.754 and at -40 dBFS (about 16 dB under) 0.334 and 0.713, so a hum that loud draws the
  higher voice down; and in the suite's check, on its own made-up voice, a note sung at
  220 Hz for 40 s read 0.682 in its first seconds and 0.677 at its end); and a column voiced for
  long tires and gives way, so the gold wanders over a minute of talk. Music turns both lobes
  (measured in the render suite over twenty-four seconds of the recorded music: both lobes gold in
  every look a second, 871 hearts gold in the left lobe and 1015 in the right, summed). A loud
  syllable spins hearts right over, winding their thread, and in a pause they unwind back to
  crimson. The ruby beats at 60 a minute in silence and quickens as you talk (up to 96); its light
  pulses at most twice in any second, and no three pulses come within about 1.08 s (counted from
  every rendered frame in the render suite; the first beat after the arrow strikes waits a tenth of
  a second longer, as the strike's flash is brightest a little later than a beat's light), and its
  rings of warmth light any one place of the paper at most twice in any second too. A thump of the
  mic looses Cupid's arrow: it flies in from an upper corner, pushing apart the threads it passes,
  lodges through the ruby, and the heart falls in love: it races, rings of gold go out from the
  window and turn every heart they pass to gold, then the arrow dissolves into gold dust and the
  gold drains back ring by ring; the voice is answered again 9.5 s after the thump. A peak during
  that, or in the 10 s after, is an accent (a ring of gold and confetti; at most one each 1.5 s and
  six in all) instead of another arrow, and the first peak heard after that looses the next; a peak
  in the first 0.4 s the mic is on, such as a pop as it opens, is not heard. Nothing reaches the
  edge of the source, the crimson and the gold read over a bright backdrop as well as a dark one,
  and on the 300x220 page the heart is laid out with fewer, larger hearts. The scene keeps its own
  colours (the palette never applied to the 2D effect either). The effect's name and id are
  unchanged.
- **Valentine's Day's settings, for saved profiles**: `heartDensity`, `pulseStrength` and
  `cupidChance` stay, with their dock labels, any saved values and their defaults (50, 50 and 40),
  but what they do has changed. Heart density is now how many paper hearts hang: the outline alone
  at 0 (34 hearts), 279 at 50 and 420 at 100 (it was how many hearts bubbled up). Pulse strength is
  now how strongly the heart beats, never how fast: how far its ring of warmth goes out through the
  paper on each beat (none at 0, halfway at 50, to the rim at 100) and how much the ruby swells (12%
  at 100) (it was how much the centre heart swelled). Cupid chance is now how readily a knock on the
  mic looses the arrow, never at 0 and at a light tap at 100 (it was the chance of an arrow on a
  strong bass jump; a bass line no longer looses one). What each does across its range is in
  `docs/EFFECTS.md` ("What each setting does").
- **Trail veil no longer affects Valentine's Day** (the 2D effect painted a veil at Trail veil's
  opacity; the scene asks the kit for no afterglow, and the backdrop is your own).
- **Valentine's Day hears the log bands**, not the old 750 Hz slices: `npm run verify` now lists
  three seasonal 2D effects that read `slices`, and `tools/input-readers.mjs` has the heart's eight
  voices as a group of their own (14). The render suite's guard on the slices takes the Día de
  Muertos skull as its seasonal effect, where it took Valentine's hearts (the Easter eggs' frame,
  measured, does not change when the slices are broken, so with them the guard could not see a
  break); one line of `tools/input-expectations.json` changes with it.

## [1.0.406] — 2026-12-06

The Lunar New Year is rebuilt as a floating 3D scene. Copy `overlay` and `shared` (new:
`overlay/lunar.js`; changed: `overlay/factories/lunar-new-year-lanterns.js`, the three overlay
pages and `shared/viz-config.js`), then refresh every Timbre source and the dock; nothing to
re-paste into Streamer.bot.

### Added

- **Lunar New Year settings**: `celebrationSensitivity` (0 to 100, default 50: how hard a peak of
  the mic must be to be heard, whether it starts the celebration or, during one or in the 10 s after
  the voice is answered again, is an accent; none is heard at 0) and `cameraDrift` (0 to 100,
  default 50; moved in one go, the camera follows slowly) for the Lunar New Year, which also has the
  shared Scene placement sliders now. What the new effect is made of is in `overlay/lunar.js`
  (`TimbreLunar`), loaded by all three overlay pages and by `verify` under Node, and documented in
  `docs/EFFECTS.md` ("The Lunar New Year").

### Changed

- **The Lunar New Year is now a festival street at night**, a scene on the scene kit. The rising
  lanterns and the flat dragon drifting across are gone. Three strings of red paper lanterns hang in
  swags across the view at three depths, and a paper dragon on dancers' poles chases a flaming pearl
  round a loop through them, passing under the front string's lanterns and never running into one;
  the sky is your stream's own backdrop. Your voice lights the lanterns: each hears one part of the
  sound, from about 84 Hz at the left to 4.4 kHz at the right, so the pattern of lit lanterns is the
  shape of what you say, and how loud you are and your syllables say how many are lit, as many a
  minute in as ten seconds in (measured under Node over the five seconds of talking up to 10 s and
  up to 10 minutes: 0.741 and 0.742 of them for a voice at 150 Hz, 0.703 and 0.727 at 220 Hz, 0.570
  and 0.580 for music); over minutes every lantern takes its turn, a lone lantern follows your voice
  from unlit to fully lit, and with two to five lanterns each of them follows it. The dragon's
  speed, waves and jaw follow your voice; it looks toward you and toward the brightest lantern and
  seldom shows its tail to the street (measured under Node over a minute of each sound: its head
  within 60 degrees of facing you 89.9% to 95.1% of the time). It looks where it is going as it
  comes in to its coil and climbs, so its snout never runs into its own neck; its pearl leads it
  round its loop, moving smoothly, and is kept clear of its head, jaw, fangs, beards and whiskers by
  where it is led (held at the top of its coil, its antlers and mane pass behind the pearl); and its
  poles are drawn shorter and longer smoothly as its body passes over them, never all at once. Gold
  sparks pop on your syllables, the first of a phrase as well as the rest. A thump of the mic is the
  celebration: a long string of firecrackers at each side goes off from the bottom up in a rattling
  chain with smoke and red shreds, every lantern flares gold from the middle outward, the dragon
  climbs round its pearl in a rising coil and rears with its face to the street, and confetti bursts
  over the street and is thrown over it from above; then the smoke clears, the dragon uncoils, the
  crackers are hung again, and the street answers your voice again 11.2 s after the thump. A peak
  during the celebration, or in the 10 s after the voice is answered again, is an accent (the dragon
  snaps its jaw and the pearl throws gold glitter; at most one each 1.5 s and six in all) instead of
  another celebration, and the first peak heard after that starts the next (one under 0.6 s after a
  peak heard is not heard, as in DNA; nor is a peak in the first 0.4 s the mic is on, such as a pop
  as it opens, even when it opened while the source was hidden or the page stalled as it came on).
  In silence the lanterns go back to a dim glow in three and a half seconds or so (measured under
  Node over 1594 runs of voices, music, a shout and singing, from one lantern to 100: 3.52 s in the
  slowest) and sway, and the dragon idles round its loop. Nothing ever reaches the edge of the
  source, a lit lantern stands out from an unlit one over a bright backdrop as well as a dark one,
  and on the 300x220 page the lanterns are drawn larger so they read; at 100 lanterns a crowded
  string hangs every other one lower, and no two ever touch, even as Lantern count is moved, nor
  does a lantern change size at once. The scene keeps its own colours (the palette never applied to
  the 2D effect either). The effect's name and id are unchanged.
- **The Lunar New Year's settings, for saved profiles**: `lanternCount`, `dragonOpacity` and
  `fireworkRate` stay, with their dock labels, any saved values and their defaults (60, 60 and 50),
  but what they do has changed. Lantern count is now how many lanterns hang, one for each step, none
  at 0 and 100 at 100 (it was 3 to 11 rising lanterns). Dragon opacity is now how much of the dragon
  is drawn, none at 0, half at 30, all of it from 60, and above 60 it is lit from within as well (it
  was drawn at Trail veil times 0.18 to 0.73). Firework rate is now how many gold sparks pop on a
  syllable, none at 0, twice as many at 100 as at 50 (measured under Node: 18.5 a syllable at 50,
  39.6 at 100), and below 50 each pop's flash shrinks with its sparks; it was the chance of a burst
  of sparks on a strong bass jump. What each does across its range is in `docs/EFFECTS.md` ("What
  each setting does").
- **Trail veil no longer affects the Lunar New Year** (the 2D effect painted its dark red sky at
  Trail veil's opacity and drew its dragon at Trail veil's share, so at Trail veil 0 it had no sky
  and no dragon; the scene asks the kit for no afterglow, and the sky is your backdrop).
- **The Lunar New Year hears the log bands**, not the old 750 Hz slices: `npm run verify` now lists
  four seasonal 2D effects that read `slices`, and `tools/input-readers.mjs` has the lanterns' eight
  voices as a group of their own (13).

## [1.0.372] — 2026-12-03

The New Year fireworks are rebuilt as a floating 3D scene. Copy `overlay` and `shared` (new:
`overlay/fireworks.js`; changed: `overlay/factories/new-year-fireworks.js`, the three overlay pages
and `shared/viz-config.js`), then refresh every Timbre source and the dock; nothing to re-paste
into Streamer.bot.

### Added

- **New Year fireworks settings**: `finaleSensitivity` (0 to 100, default 50: how hard a peak of
  the mic must be to start the finale; never at 0), `relaunchSeconds` (0 to 10, default 0: how
  much longer the display waits, once the great willow is done and its smoke has cleared, before it
  answers the voice again; measured under Node from the thump to the voice answered again, 12.07 s
  at 0 to 22.07 s at 10, each step 1.000 s; the table is in `docs/EFFECTS.md`) and `cameraDrift`
  (0 to 100, default 50; moved in one go, the camera follows slowly) for the New Year fireworks,
  which also have the shared Scene placement sliders now. `burstChance`, `particleCount`, `gravity`
  and `trailFade` stay, with any saved values and their defaults (60, 50, 40 and 30): Burst chance
  is how many shells the voice sends up (measured 0, 9 and 15 in six seconds of talking at 0, 60
  and 100; with the mic off and Idle animation on, shells still go up at 0, measured 17 in a minute
  at 0 as at 60 and 100), Particle count how many stars a shell bursts into (measured 69 stars in
  the air at 0, 384 at 100), Gravity how fast the stars fall (they hang at 0; measured falling at
  0.753 a second on the mean at 100) and Trail fade how soon the trails go (measured 312 trail
  sparks in the air at 0, 19 at 100). What the new effect is made of is in `overlay/fireworks.js` (`TimbreFireworks`),
  loaded by all three overlay pages and by `verify` under Node, and documented in
  `docs/EFFECTS.md` ("The New Year fireworks").

### Changed

- **The New Year fireworks are now fireworks over a lake at night**, a scene on the scene kit. The
  flat rockets from the bottom edge are gone. We stand low on the near shore of a still, dark lake;
  across it a far shore lies as a thin strip with a small town on it (lit windows, a church spire,
  a lighthouse, a Ferris wheel, a glow of town light), and eight launch sites stand on the water in
  front of it, each with a small red light. The sky is your stream's own backdrop, and the water
  mirrors the rockets, the stars and the town's lights (not the trail sparks), with a column of
  light under each of the brightest bursts that fades in and out as they change. Your
  voice sets the display off: each site hears one part of the sound, from about 84 Hz at the left
  to 4.4 kHz at the right, each with its own colours, so the shape of what you say decides where
  the shells go up, and how loud you are how many go up and how high and big they burst. The low
  sites throw peonies, chrysanthemums, willows and palms, the high ones rings, crackles and strobing
  peonies. Stars slow and fall, fade, some change colour or trail sparks; the smoke hangs and is lit
  by the later bursts; a star that reaches the water dies on it with a glint. A thump of the mic is
  the finale: a barrage across the whole shore with mines bursting from the water, then one huge
  gold willow that rains down onto the lake; its smoke hangs and drifts off on the wind, and the
  display answers your voice again 3.6 s after the willow is done, and Relaunch seconds more. A
  peak during the finale, or in the 10 s after the voice is answered (its rest), adds three
  crackles instead of starting another finale, and the first peak heard after the rest starts the
  next finale (one under 0.6 s after a peak heard in the rest is not heard, as in DNA; nor is a peak
  in the first 0.4 s the mic is on, such as a pop as it opens), so a loud voice gets a finale, the
  voice answered for at least 10 s, then another
  (measured under Node, four minutes of a loud talker at Finale sensitivity 100: 2.75 finales a
  minute, 21.9 to 27.6 s apart, 37.8 to 44.8 of the voice's shells a minute, and none of the
  crackles up outside a finale and its rest). In silence the last embers fall, the smoke drifts, and
  now and then a glitter of sparks hangs in the sky. Every site is used in ordinary speech, and a
  site that has fired more than its share lately, unless it is charged 3 more for each launch over
  the eight sites' mean, is held back: it gives way to any ready site that is not, and when every
  ready site is held back, the one that would go first goes (measured over
  thirty seconds of each recorded sound, launches a site from the left: 9 8 8 9 8 8 8 7 for a voice
  at 150 Hz, 6 9 9 8 8 8 8 7 at 220 Hz, 6 6 6 6 6 5 13 5 for music). Nothing ever reaches the edge
  of the source, and the stars
  show over a bright backdrop as well as a dark one; a pale star's dot leaves a little of the
  backdrop showing, so over a light one it reads as lit rather than as a grey disc (measured in the
  render suite, 2188 of 2629 pale-dot pixels stand 18 of 255 or more above a light grey, where 1157
  of 2740 did; worked out under Node as the review did, over a dark grey the same dots are 5 of
  255 brighter at the most, over black the same to the level).
  The scene keeps its own colours and no longer follows the palette. The effect's name and id are
  unchanged.
- **Burst chance 0 and Gravity 0 now mean none at all** for the New Year fireworks: at Burst chance
  0 the voice sends no shell up (the 2D effect still sent a rocket up on a strong bass jump), and at
  Gravity 0 the stars hang where they slow (the 2D effect's sparks still fell).
- **Trail veil no longer affects the New Year fireworks** (the 2D effect's trails were a veil it
  set; the scene asks the kit for no afterglow). Trail fade is the effect's own.
- **The New Year fireworks hear the log bands**, not the old 750 Hz slices: `npm run verify` now
  lists five seasonal 2D effects that read `slices`; the treble those effects read is held line by
  line in all five of them.

### Removed

- The render suite's checks of the 2D fireworks (every rocket bursts, inside the canvas, at 30 and
  60 fps) go with the 2D effect; the new scene has its own.

## [1.0.326] — 2026-12-02

Autumn is rebuilt as a floating 3D scene. Copy `overlay` and `shared`, then refresh every Timbre
source and the dock; nothing to re-paste into Streamer.bot.

### Added

- **Autumn settings**: `capGlow` (0 to 100, default 50: how brightly the toadstools' gills glow
  and light the litter; none at 0, twice at 100), `puffSensitivity` (0 to 100, default 50: how hard
  a peak of the mic must be to puff the spores and duck the ring; never at 0), `regrowSeconds` (0 to
  10, default 3: the calm wait before the ring rises again, the gust's whirl fitted inside it; the
  ring starts to rise about that long after a thump, never sooner than 1.5 s: 3 s at 3, 10 s at 10) and `cameraDrift`
  (0 to 100, default 50; moved in one go, the camera follows slowly)
  for the Autumn effect, which also has the shared Scene placement sliders now. `leafDensity` and
  `vortexStrength` stay, with any saved values: Leaf density is how many leaves fall and lie (none
  at 0, twice as many at 100), and Vortex strength how hard the air turns round the ring and how
  fast the thump's whirl goes round. What the new Autumn is made of is in `overlay/autumn.js`
  (`TimbreAutumn`), loaded by all three overlay pages and by `verify` under Node, and documented
  in `docs/EFFECTS.md` ("The Autumn ring").

### Changed

- **Autumn is now a fairy ring of toadstools**, a scene on the scene kit. The wind tunnel of flat
  leaves is gone. A clearing of forest floor floats in the box, lit by a low shaft of golden light
  through unseen trees, and a fairy ring of toadstools stands on it: fly agarics, ceps, bell caps
  and bonnets round its back and sides, small buttons closing its front. Your voice is the ring:
  the toadstools are cut into eight voices that each hear one part of the sound, from about 84 Hz
  at the left to 4.4 kHz at the right (where your voice is), so the shape of what you say makes
  some stand taller than others, tip their caps back and glow from their gills, lighting the litter
  at their feet; a lower or higher voice raises the left ones more or less, and Gain raises the
  whole ring without changing that shape. Leaves fall through the light, more of them the louder
  you are, and the air turns round the ring; the treble flips them and sets motes twinkling in the
  light. A thump of the mic puffs a cloud of spores from under every cap, which billows out and up
  (more of it out and down the higher in the picture its cap stands), drifts round with the air and
  thins away, and the ring ducks into the litter, only the tops of the caps showing, while a gust
  whirls the fallen leaves round it; after a calm wait (Regrow seconds), once the whirl has died
  down, the toadstools push back up one by one round the ring, shedding the leaves that came down
  on them. Leaves keep out of the toadstools: one blown against a stem stops at it, one blown
  against a cap goes on along it and past, and one that comes down on a cap rides it and slides
  off toward the middle of the clearing. Nothing
  ever reaches the edge of the source, and the spores and motes show over a bright backdrop as well
  as a dark one. The scene keeps its own autumn colours
  and does not follow the palette, as before. The effect's name and id are unchanged.
- **Autumn hears the log bands**, not the old 750 Hz slices: `npm run verify` now lists six
  seasonal 2D effects that read `slices`, and the render suite's guard of the seasonal 2D effects
  under the recorded speech holds the Lunar New Year lanterns where it held Autumn; the treble those
  effects read is held line by line in all six of them.

## [1.0.268] — 2026-12-01

Summer is rebuilt as a floating 3D scene. Copy `overlay` and `shared`, then refresh every Timbre
source and the dock; nothing to re-paste into Streamer.bot.

### Added

- **Summer settings**: `skyGlow` (0 to 100, default 100: how much of the sunset sky is drawn; at 0
  the sun, its glow and the sea stand alone), `waveSensitivity` (0 to 100, default 50: how hard a
  peak of the mic must be to raise the great wave; never at 0), `settleSeconds` (0 to 10, default
  3: the calm wait before the sea settles) and `cameraDrift` (0 to 100, default 50) for the Summer
  effect, which also has the shared Scene placement sliders now. `waveAmplitude`, `sunSize` and
  `sparkleRate` stay, with any saved values: Wave amplitude is how high the swell and the great
  wave stand, Sun size how large the sun and its glow are, and Sparkle rate how readily the treble
  sets the glints twinkling. What the new Summer is made of is in `overlay/summer.js`
  (`TimbreSummer`), loaded by all three overlay pages and by `verify` under Node, and documented in
  `docs/EFFECTS.md` ("The Summer sea").

### Changed

- **Summer is now a sunset sea**, a scene on the scene kit. The flat bands of water are gone. A
  patch of open sea at sunset is seen through a wide soft-cornered window: a low sun on the horizon
  with its glow, a band of sunset sky, the sun's glitter path down the water, and a distant sail.
  Your voice is the swell: rows of it roll in from the horizon, the whole sea rising with your
  voice, and the sea is cut into eight bands of depth that each hear one part of the sound, from
  about 84 Hz far out to 4.4 kHz near (where your voice is), so the shape of what you say stands
  some rows taller and a lower or higher voice stirs the far sea more or less; Gain raises the
  whole sea without changing that shape. Whitecaps break when you are loud, treble sets the glints
  twinkling and the sun breathes with the bass. A thump of the mic is a great wave: it rears up
  from the horizon, its face lit green and gold through its crest from behind by the sun, curls
  over and breaks toward you, folding into a tumbling bank of foam with spray and mist above it,
  and the whitewater runs in and leaves the sea churned white, the foam breaking into lace; after a calm wait (Settle seconds) the sea settles. Everything is
  drawn through the window, so nothing ever reaches the edge of the source, and it shows over a
  bright backdrop as well as a dark one. The scene keeps its own sunset colours and does not follow
  the palette, as before. The effect's name and id are unchanged.
- **Summer hears the log bands**, not the old 750 Hz slices: `npm run verify` now lists seven
  seasonal 2D effects that read `slices`, and the render suite's guard of the seasonal 2D effects
  under the recorded speech holds Valentine's hearts where it held Summer.

## [1.0.252] — 2026-12-01

Spring is rebuilt as a floating 3D scene. Copy `overlay` and `shared`, then refresh every Timbre
source and the dock; nothing to re-paste into Streamer.bot.

### Added

- **Spring settings**: `gustSensitivity` (0 to 100, default 50: how hard a peak of the mic must be
  to be a great gust; never at 0), `rebloomSeconds` (0 to 10, default 3: the calm wait before the
  tree blossoms again) and `cameraDrift` (0 to 100, default 50) for the Spring effect, which also
  has the shared Scene placement sliders now. `petalDensity` and `windStrength` stay, with any
  saved values: Petal density is how many petals the wind takes and how many may be in the air and
  on the mound (none at 0, twice as many at 100), and Wind strength how far your voice bends the
  tree and carries the petals (not at all at 0, twice as far at 100). What the new Spring is made
  of is in `overlay/spring.js` (`TimbreSpring`), loaded by all three overlay pages and by `verify`
  under Node, and documented in `docs/EFFECTS.md` ("The Spring cherry tree").

### Changed

- **Spring is now a cherry tree in blossom in the spring breeze**, a scene on the scene kit. The
  flat petals drifting across the box are gone. A cherry tree in full blossom stands on a floating
  grassy mound, and a low warm sun behind it throws its moving, dappled shadow over the mound and
  the floor of the scene. Your voice is a wind from the left: a breeze builds while you talk, and
  each syllable is a gust you can see cross the tree from left to right, bending the boughs and
  turning the blossom's pale side to the light. Petals come off where the gust blows, more the
  louder you are, tumble downwind and settle on the mound, and a later gust lifts them off again;
  in silence the tree sways a little and the odd petal falls. Each of the eight main boughs hears
  one part of the sound, from about 84 Hz for the lowest bough to 4.4 kHz for the highest (where your
  voice is), and its blossom swells
  and glows while that band sounds. A thump of the mic is a great gust: the tree whips downwind and
  every blossom is stripped into a ring of petals that circles the bare tree; after a calm wait
  (Rebloom seconds) the ring blows away and the tree blossoms again over about three and a half seconds, the
  low boughs first. A petal is never taken away in the air: it settles, and the oldest on the
  mound sink into the grass. In a small source a petal is drawn at least six pixels long. The scene
  keeps its own spring colours and does not follow the palette, as before. Everything but the
  sunlight is solid, so it shows over a bright backdrop too. The effect's name and id are
  unchanged.
- **Spring hears the log bands**, not the old 750 Hz slices: `npm run verify` now lists eight
  seasonal 2D effects that read `slices`.

## [1.0.235] — 2026-11-30

Halloween is rebuilt as a floating 3D scene. Copy `overlay` and `shared`, then refresh every
Timbre source and the dock; nothing to re-paste into Streamer.bot.

### Added

- **Halloween settings**: `candleGlow` (0 to 100, default 50: how far the sound swings the
  candles; not at all at 0, twice as far at 100), `blowOutSensitivity` (0 to 100, default 50;
  never at 0), `relightSeconds` (0 to 10, default 3: the calm wait before the candles catch
  again) and `cameraDrift` (0 to 100, default 50) for the Halloween effect, which also has the
  shared Scene placement sliders now. `batCount` stays, with any saved value, and is now how
  many bats there are at most: 8 at 0, 20 at its default of 50, 32 at 100. What the new
  Halloween is made of is in `overlay/halloween.js` (`TimbreHalloween`), loaded by all three
  overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The
  Halloween lanterns").

### Changed

- **Halloween is now three jack-o'-lanterns with real candles**, a scene on the scene kit.
  The flat pumpkin over a purple sky is gone. A big lantern stands in the middle with a small
  one on each side, each with its own cut face, and a candle inside each throws its face onto
  the floor of the scene as light. The big candle hears your voice and flares with each
  syllable; the small one on the left burns with the low end of the sound and the one on the
  right with the high end, so music makes the three flicker apart; a beat flares all three, and
  a lit candle never goes fully dark. Bats circle the lanterns, more of them the louder you
  are and after beats, and cast shadows as they cross the light. A thump of the mic blows all
  three candles out: smoke rises from each lantern and every bat bolts outward and upward.
  After a calm wait (Relight seconds) the candles catch again, the big one first, then the
  left, then the right, and the bats settle. With the mic off and Idle animation on the big
  candle breathes with a slow swell and the small ones take turns. The scene keeps its own
  Halloween colours and does not follow the palette, as before. Everything but the light and
  the smoke is solid, so it shows over a bright backdrop too. The effect's name and id are
  unchanged.
- Halloween reads the sampler's wide bands (`micBands`) instead of the old 750 Hz slices.

### Removed

- **Halloween's `faceExpression` and `spiderChance` settings.** The three lanterns each have
  a face of their own, and there is no spider. A saved value of either is dropped when the
  config is read.

## [1.0.226] — 2026-11-23

A Browser Source can now carry its own visualizer and look in its address. Copy `overlay`,
`shared` and `control`, then refresh every Timbre source and the dock; nothing to re-paste
into Streamer.bot.

### Added

- **Pinned sources: a visualizer and a look in the address.** An overlay page reads its
  address, for example `mic-visualizers-1920x1080.html?visualizer=rose&showBorder=0&gain=150`,
  and keeps that visualizer and those settings whatever the dock is changed to. A setting
  the address leaves out follows the dock as before, and a source with no parameters
  behaves exactly as it did. The microphone and Microphone processing always follow the dock.
  An unknown or malformed parameter is ignored, a number out of range is held to its range,
  and `sbdebug=1` makes the page log the names it ignored.
- **The dock has an "OBS source for this look" section.** Pick a page size and click **Copy
  source address** to get the address for the look the dock shows now; the address is also
  shown in a field to copy by hand if the clipboard is refused.
- `TIMBRE.lookFromQuery` and `TIMBRE.lookToQuery` in `shared/viz-config.js` turn a look into
  an address and back.

### Known limits

- Several pinned sources in one OBS scene run together, but they are heavy: tried in OBS,
  the frame time suffered. Each source opens its own microphone capture and loads every
  effect, and each WebGL visualizer has its own GL context. How many a machine can carry,
  and with which visualizers, has not been measured.
- A very long address (a lot of Matrix text, especially non-Latin text) has not been tried
  with Streamer.bot's server or OBS's URL box. The dock's note says when an address is long.

## [1.0.216] — 2026-11-23

The pitch of your voice now leads in Ink and Metaball. Copy `overlay` and refresh every
Timbre source (a shared file changed, not only the two scenes); nothing to re-paste.

### Changed

- **Metaball: the droplet that matches your voice's pitch stands clear of the ball.** A
  low voice sends out one droplet, a high voice another, and a sliding voice walks the
  lead from droplet to droplet. Under a voice the blob is more broken up than before,
  with separate beads where droplets used to stay joined.
- **Ink: the pours nearest your voice's pitch get more of the ink.** A low voice thickens
  the streams at one side of the tank and a high voice at the other, and the lead walks
  across as the pitch moves. The total ink poured is the same; a high voice thins the
  lowest pours.
- **Sound with no clear pitch leaves both scenes exactly as they were.** On the recorded
  kick drum and band nothing changes at all. The test for a clear pitch looks for vowels
  over an uneven spectrum, so singing, or music with a strong midrange, may bring the
  lead out; that has not been measured on real music.
- The lead holds still on a held note, and Gain does not move it.

### Added

- The scene kit can tell a scene the voice's pitch, the place it falls among a scene's
  parts, and how clear it is (`TimbreScene.createPitch`). Chladni keeps its own.

### Known limits

- Metaball: a few more droplets are out than before for some higher voices (5.4% more at
  260 Hz on the recordings). Above Gain 1 its lead changes more often, because every
  droplet reaches its limit together on a beat. A very low voice (90 Hz) sits between two
  droplets and can lead with either.
- Both scenes still read the old view of the sound for everything else, by choice:
  measured, moving them to the finer bands flattened them under music.

## [1.0.200] — 2026-11-23

Phosphor hears the finer bands. Copy `overlay` and refresh the sources; nothing to
re-paste.

### Changed

- **Phosphor: the shape of the traces follows what is sounding more closely.** Its ten
  bands now cover 116 Hz to 10.2 kHz on the finer bands, where before they were ten
  slices 750 Hz apart. A single note or a whistle now draws its own clear ripple, and a
  rising tone walks from slow waves to fast ones. Under speech the change is small: a
  lower and a higher voice now draw slightly different traces, where before they drew
  the same one.
- Sound below 116 Hz no longer shapes the traces; it still raises them.

### Unchanged

- How tall the traces stand, the lift on a beat, and Idle animation, which is the same on
  every frame.

### Not checked

- A real microphone and real voices in OBS; the measurements use recorded test sounds.

## [1.0.198] — 2026-11-23

Chladni hears pitch. Copy `overlay` and refresh the sources; nothing to re-paste.

### Changed

- **Chladni: a voice's pitch now picks the sand's figure.** The plate listens to the 12
  lowest of the finer bands (60 to 438 Hz), where the pitch of a voice is. Before, it
  weighed 16 values 750 Hz apart and every voice asked for the last, most intricate
  figure. On recorded voices from 90 to 300 Hz the figures now run from the fourth to
  the tenth, rising with pitch; a kick drum asks for the first two and a band for the
  fourth.
- **The figure is steadier.** It changes only when the tone is clearly past the edge
  between two figures. On the recorded voices the figure asked for changed once in six
  seconds (to the voice's own), against six to twelve times before.
- **Gain no longer changes which figure is picked.** It only decides whether there is
  enough sound to tell a tone.
- A sound with nothing below 438 Hz, such as a whistle, has no tone, and the plate keeps
  the figure it has.

### Unchanged

- Idle animation is the same on every frame, and so are the shake, the throws and the
  sand itself.

### Not checked

- A real microphone and real voices in OBS; the measurements use recorded test sounds.

## [1.0.196] — 2026-11-23

A setting for the raw microphone. **Pages first, then re-paste:** copy `overlay`,
`control` and `shared`, reload the dock and refresh the sources, and only then paste
`actions/timbre-push.cs` into `Timbre Push` and compile. In the other order the old dock
page's changes are refused ("not a full config") until that page is reloaded.

### Added

- **Microphone processing**, a toggle in the dock's Microphone section, on by default.
  On is what Timbre has always done: the browser's echo cancellation, noise suppression
  and automatic gain. Off asks for the raw microphone, which is truer to the sound (quiet
  sounds are not gated and loud is not flattened against soft) but lets room noise
  through in quiet moments. Changing it re-opens the microphone.
- If a device refuses the raw request, the overlay asks once more with processing on and
  says so in the page's console. The dock does not show this.

### Changed

- `Timbre Push` requires the new setting (`micProcessing`) in every change. Settings
  saved before this release are kept and read as Microphone processing on.

### Not checked

- A real microphone in OBS, and a real device that refuses the raw request. The tests
  use the browser's stand-in device, which accepted it.

## [1.0.194] — 2026-11-23

A finer view of the sound. Copy `overlay` and refresh the sources; nothing to re-paste.
Refresh every Timbre source after copying: an effect file from this release beside a
cached `core.js` from an earlier one will not draw.

### Changed

- **The sampler hears finer.** It reads a 2048-point analysis and folds it into 32
  log-spaced bands from 60 Hz to 12 kHz, each about a quarter of an octave. Before, its
  32 values were 750 Hz apart, so a whole voice sat in the first one or two.
- **Nine bar and spectrum effects look different on purpose:** Visualizer, Peak Hold,
  Sine Bars, Ring Bars, Tunnel, Spectrogram, Peaks Mirror, Mountains 2D and Vaporwave.
  Their bars now cover 60 Hz to 12 kHz however many bars are set, so speech sits across
  the middle of the picture instead of at its left edge, and a rising tone walks from the
  first bar to the last. Their overall brightness under speech is within 7% of before.
- **Effects that follow loudness are held to their old levels.** DNA, Comet, Fireflies,
  Pulse Rings, Orbit, Black Hole, Blob, Owl, Television, Galaxy Ripple, Matrix, Winter
  Aurora, the five flags and Sunburst take their "low", "high" and "bass" from the new
  bands, fitted to within 7% of the old levels on two recorded voices and a kick drum. A
  single pure tone, such as a whistle, drives them 26 to 69% less than it did.
- **The other effects are unchanged.** The 3D scenes not named above, the ten seasonal
  effects and the Blob's outline read `slices`, the old view of the sound, which the
  sampler still works out. Every kit scene's overall loudness and beat are made as
  before. Measured against 1.0.191 with the same recorded sound, these effects' pictures
  differ in under 4% of their pixels, most in none.

### Added

- `slices` and `micBands` (bass, mid, treble, loudness, brightness, a level and beats)
  for effects to read; `docs/EFFECTS.md` says what each is and which a new effect should
  use.
- `tools/compare-input.mjs`: feeds five recorded sounds to two builds and reports, for
  each effect, the levels it derives and the pixels that differ.
- The render suite now checks 18 effects against stored pictures under recorded speech.
  Before, its checks supplied their own values and could not notice a change in how
  effects read real sound.

### Not in this release

- The raw microphone (asking the browser not to process the sound). It becomes a dock
  setting in the next release.
- Moving the 3D scenes to the finer bands. Each will move in its own release, after a
  look in OBS.

## [1.0.191] — 2026-11-23

Docs, notices and package details. No behaviour changes: nothing to copy but the docs,
and nothing to re-paste.

### Changed

- **Node.js 20 or later** is now the stated minimum (`package.json`, README). The pinned
  browser driver for the render suite needs it. Timbre itself runs in the browser and in
  Streamer.bot; Node is only for the development tools.
- **`docs/SETUP.md`** gains: which folder map is needed for what (an overlay needs
  `timbre-overlay` and `timbre-shared`; the dock needs `timbre-control`, `timbre-shared`
  and `timbre-overlay` for its preview; `timbre-spike` is used once); an "Updating"
  section (pages first, then re-paste when the changelog says so); a table of every line
  the dock's status can show and what to do about each; and what deleting the
  `timbre.config` variable really does (new page loads start on defaults; open pages and
  the dock keep theirs until reloaded).
- **`docs/EFFECTS.md`**: the rules a kit scene must meet now include making no renderer
  of its own, building nothing up over time, making things once, every setting changing
  the picture, and reading the sound in one place. The wire-format section describes one
  request in flight and Streamer.bot's replies.
- **README**: the testing section names the three commands and says what the mock does
  and does not model, with no check counts to go stale. Statements the redesign had made
  untrue are corrected.
- **Third-party notices**: the licence texts for the Audiowide font
  (`overlay/fonts/OFL.txt`) and three.js (`overlay/vendor/LICENSE-three.txt`) are now in
  the repository, as fetched from their sources, and `THIRD_PARTY_NOTICES.md` gives the
  right copyright lines.
- **Changelog corrections**: the 1.0.9 notes no longer say every model question was
  settled at a commit where two meshes were still in the history, and no longer call the
  two sword files copyrighted (they were CC0 placeholders; the models the effects were
  designed around are the copyrighted ones). The 1.0.175 note on the history rewrite is
  corrected the same way.
- `.gitignore` covers `.worktrees/`, `.superpowers/` and `*.log`.

## [1.0.189] — 2026-11-23

**Re-paste `actions/timbre-push.cs` into the `Timbre Push` action and Compile.** Do it in
this order: copy the `overlay` and `control` folders, reload the dock and refresh the
overlay sources, and only then re-paste. A dock page from before 11 November 2026 does
not send every setting the new action asks for. Your saved settings are kept.

### Changed

- **`Timbre Push` checks what it is given.** A config must be one JSON object, no larger
  than 64 KB, carrying every top-level setting. Anything else is refused and nothing is
  saved. Before, any text that began with `{` and ended with `}` was saved and sent to
  every page, where it could not be read, and it came back after every restart.
- **A settings change that carries only some settings is refused.** It used to be saved
  as sent, and the dock and the overlay then filled in the rest differently. Anything
  that drives Timbre from outside the dock must send a full config
  (`docs/EFFECTS.md`, "Wire format").
- **The saved settings are checked before they are sent to a page.** Damaged ones are
  not sent (and not deleted): the dock says so and tells you to change any setting to
  replace them.
- **Errors carry a short code and a fixed message**: `bad-config`, `partial-config`,
  `too-large`, `bad-cache`, `exception`. An exception's own text now goes to
  Streamer.bot's log only, not to every connected page.
- **The overlay reads a broadcast the way the dock does**, over the defaults, so both end
  with the same settings from the same message.
- **The dock says why a change was refused**, in its own words for each code, and stops
  re-sending a change that was refused until you change something or it reconnects.

### Not checked by the action

- It checks structure, not full JSON: a misspelt `true`, a missing comma or a malformed
  number still gets through, and no page can then read the broadcast. The pages check
  values and ranges, as before.
- If a later release removes a top-level setting, the action must be re-pasted with it,
  or every dock change is refused as "not a full config". The dock shows that message.

## [1.0.187] — 2026-11-23

Copy the `overlay` folder and refresh the overlay sources. Nothing to re-paste. This
release changes what eight of the 2D effects draw: look at them in your streaming app
before a stream.

### Changed

- **Spectrogram.** It scrolls by time, so it moves at the same speed at any frame rate (at
  30 frames a second it used to scroll at half speed). The history has no gaps at high
  Scroll speed and no faint vertical stripes: the bright head line is no longer copied
  into it. The head line sits on the last few pixels at the right edge.
- **Mountains 2D, Vaporwave and Peaks Mirror are mirrored about the middle.** The ridge's
  peak is two columns wide in the centre of the frame and the left half mirrors the
  right. Before, the peak sat half a column right of centre and the two edges read
  different parts of the sound.
- **Trails and smoothing in Matrix, Mountains 2D, Peaks Mirror, Galaxy Ripple, Tunnel and
  Vaporwave are per second.** At 60 frames a second they look as they did. At 30 a trail
  now lasts as long in seconds as at 60 (it used to last twice as long), and the bass is
  followed as quickly.
- **Sine Bars' ribbon glow and Peaks Mirror's seam glow are drawn without a blur filter.**
  They match the old glow to within a few parts in 255. The ribbon no longer dims over
  the last 25 pixels at the left and right edges.
- **Tunnel and Galaxy Ripple do less work a frame.** Tunnel's wall wash is painted small
  and enlarged, and its rails take their colour from the palette table. Galaxy Ripple
  retires a ripple once it has left the plane and draws its dots a row at a time. To the
  eye they are the same; dot edges in Galaxy Ripple are smoothed slightly differently.

### Not changed

- Chladni. Sending its grain positions only when a grain moved was tried and measured:
  the comparison costs what the skipped upload saves, so the code is as it was.
- Loading effect files only when an effect is first selected was left out of this
  release.

## [1.0.185] — 2026-11-23

Copy the `overlay` folder and refresh the overlay sources. Nothing to re-paste.

### Fixed

- **The overlay holds one microphone, the one you picked.** When the saved microphone
  arrived while the page's first request for the default one was still waiting, both
  requests could finish: the page then held two microphones and ran two samplers, and
  could show LISTENING while reacting to the wrong device. A request that has been
  overtaken now stops the microphone it was given and builds nothing.
- **An old request failing no longer knocks out a good session**, shows MIC DENIED or
  schedules a retry. Before, switching microphones twice in a row could end with a
  MIC DENIED flash about ten seconds later.
- **Stopping the capture stops everything**, including a request that was still waiting
  when it was stopped.

### Added

- Twenty checks that run `overlay/audio-capture.js` under Node with stand-in media APIs
  and decide by hand which microphone request finishes first.

## [1.0.183] — 2026-11-23

Copy the `shared`, `overlay` and `control` folders, reload the dock and refresh the
overlay sources. Nothing to re-paste.

### Fixed

- **A config can no longer wedge a page.** A setting named after something every object
  already has (`constructor`, `toString`, `__proto__`) used to make the overlay or the
  dock throw on every config from then on, or to store a not-a-number value. Such keys
  are now ignored, and if reading a config ever fails, the page logs a warning and keeps
  what it had.
- **A dock change no longer wipes the picture.** Every config used to resize the canvas
  three times, which cleared it: the spectrogram's history, Matrix's rain and every trail
  blanked whenever a slider moved, the dock opened or another source refreshed. The
  canvas is now sized once, only when its height really changes, and a config equal to
  the one in force is not applied at all.
- **Three scenes no longer coarsen over a long stream.** Winter Aurora, School of Fish and
  Sunburst handed their shaders the seconds since the source loaded, which a graphics
  card stores too coarsely after many hours, so motion turned to steps. They now get a
  value that stays small. Winter Aurora's rays repeat after 2 hours 47 minutes, with a
  20-second dissolve at the join.

### Changed

- Switching to another 2D effect starts it with a clean drawing state. A config for the
  same effect no longer resets that state as a side effect.
- Winter Aurora differs from the last release by at most 1 part in 255 on a handful of
  pixels, from the dissolve's extra shader branch.

### Added

- In `overlay/core.js`, for effects to use: a 256-step table of the palette with ready CSS
  strings (`getColorCss`, `paletteStep`), `getColorInto` (no allocation), and the
  per-second helpers `ema`, `decay`, `chance` and `fadeOrClear`, which match the scene
  kit's. `getColor` gives exactly what it gave before.
- In the scene kit: `TimbreScene.phase`, `createClock` and `dissolve`, and a rule in
  `docs/EFFECTS.md` on handing time to a shader.
- `docs/EFFECTS.md` documents the `offline` class the pages put on `<body>` while
  Streamer.bot is unreachable, as a hook for custom CSS. The overlay itself shows nothing
  different when offline.

## [1.0.181] — 2026-11-23

Copy the `control`, `overlay` and `shared` folders, reload the dock and refresh the
overlay sources. Nothing to re-paste.

### Fixed

- **The dock no longer loses or undoes your changes.** It keeps a record of what you have
  changed and puts every incoming config underneath it, so a config that arrives while a
  change is on its way no longer flips a toggle back or leaves the overlay on a value the
  dock does not show. A control you are holding (a slider moved with the arrow keys, an
  open list) is left alone until you let it go.
- **Changes made while Streamer.bot is down are sent when it comes back**, on top of
  whatever was saved, and the status line says they are being kept.
- **A dock opened before the saved settings arrive no longer saves the defaults over
  them.** Nothing is sent until the saved config has come in, or one second has passed
  with none.
- **Picking an effect with no settings of its own no longer breaks the dock** when a
  config arrives at the wrong moment.
- **A saved microphone that is not plugged in is shown by name** in the list, not as a
  blank, and refreshing the list no longer switches you to the default device.
- **Matrix text you have typed but not applied is kept**, with an "unsaved" hint, across
  other changes and across a change of text source.
- **Matrix text is cut and drawn by whole characters**, so an emoji or a flag is never
  split in half.
- **The preview is unloaded when its section is closed**, which releases its microphone.
  It is given only the Streamer.bot port from the dock's address, and runs in a sandboxed
  frame.

### Added

- **The dock's status line says what is wrong.** "Streamer.bot offline", "Action
  missing" (no action named `Timbre Push`), "Timbre Push failed" (with the action's own
  message), "Connected, but Timbre Push did not answer" and "Streamer.bot connected" are
  told apart, with an amber dot for the failures. While one of the failures is showing
  the dock tries again every five seconds, so the line clears by itself once the action
  is fixed.
- **A note when `Timbre Push` is in the default queue**, where a change can be lost,
  pointing at `docs/SETUP.md` step 2. It goes when the action is in a blocking queue.
- Mock switches `/mock/silent`, `/mock/delay`, `/mock/kick` and `/mock/reset`, and the
  first checks that operate the dock as a streamer does (mouse, arrow keys, typing).

## [1.0.179] — 2026-11-23

Copy the `shared` folder, reload the dock and refresh the overlay sources. Nothing to
re-paste: it works with the `Timbre Push` you already have.

### Fixed

- **A page no longer talks over itself.** The transport every page loads
  (`shared/panel-client-sb.js`) now sends one request to Streamer.bot at a time and waits
  for the broadcast that answers it (or 800 ms) before sending the next. Before, a change
  made in the dock as the dock connected could land beside the dock's own "send me the
  saved settings" request and be lost, on an install that has not put `Timbre Push` in a
  blocking queue. When several changes are waiting, only the newest is sent. This orders
  one page's own requests only; two different pages are still ordered only by the
  blocking queue (`docs/SETUP.md`, step 2).
- **`?sbport=` takes a port number and nothing else.** A value such as `1@evil.example`
  used to point the page at another machine; anything that is not a number from 1 to 65535
  now falls back to 8080. A URL the browser refuses no longer stops the page from
  reconnecting.
- **Reconnecting backs off properly.** The wait went back to 2 seconds the moment a
  connection opened, so a Streamer.bot that accepted and dropped connections was dialled
  every 2 seconds for good. It now goes back only after a connection has stayed open
  5 seconds, and each wait has a random part, so every page does not come back in the
  same instant.

### Added

- The transport reads Streamer.bot's reply to each request and raises three events for
  pages to use: `sb:action-queued` (with the name of the queue the action is in),
  `sb:action-error` (for example, the action does not exist) and `sb:action-timeout`
  (no answer came). The dock starts using them in the next release.
- `/mock/drop` in the mock: accept a connection, then drop it.

## [1.0.177] — 2026-11-23

Tools only: nothing a streamer installs changes, and there is nothing to re-paste.

### Changed

- **The mock answers like Streamer.bot.** The reply to a `DoAction` is sent when the
  action is queued, with the request's own arguments and the queue's name; an action that
  does not exist gets Streamer.bot's error reply; a sync replay goes to every connected
  page, not only the one that asked; a pushed config is stored as sent after the same
  two-character check the C# makes. `.svg`, `.woff` and `.woff2` are served as
  `application/octet-stream`, as Streamer.bot 1.0.7 serves them.
- **The mock no longer falls over on a bad request**: a path that does not decode, a frame
  that is not an object, an oversized frame, a connection error. It refuses a WebSocket
  from a page of another site.
- `playwright-core` is a pinned dev dependency (1.65.0), so `npm install` is all the
  render suite needs.

### Added

- **Overlap mode in the mock** (`GET /mock/bleed?on=1` or `MOCK_ARG_BLEED=1`): two requests
  for `Timbre Push` that arrive together both run with the later one's arguments, which
  is what Streamer.bot's default queue does. Off by default. Also `/mock/throw`,
  `/mock/missing` and `/mock/stats`.
- **Every effect is smoke-tested**: one pass over all 52 on the 1920×1080 page checks that
  each one starts, throws nothing, draws something and stays inside a time budget, with
  named checks for four earlier fixes (fireworks, easter eggs, ring bars, matrix).
- **A guard that keeps the old renderer leak closed**: every WebGL effect must be a scene
  on the scene kit, and no file but the kit may create a WebGL renderer.
- **`npm run verify:cs`** (Windows only, not part of `verify`): compiles
  `actions/timbre-push.cs` with the .NET Framework compiler against a stand-in for `CPH`
  and runs its accept and reject cases.
- A check that tries every range in the settings tables at both ends.
- Both suites stop with one clear line when something already answers on their ports,
  and stop their own mock however they end.

## [1.0.175] — 2026-11-23

The first tagged release since 1.0.9. It collects everything that landed on `main` in
between (the redesign of every WebGL effect onto the scene kit, the first eight seasonal
scenes, the afterglow, Black Hole, Television and School of Fish), listed below as it was
recorded at the time, plus the two items under "Setup and history".

### Setup and history

- **Setup: put `Timbre Push` in a blocking action queue.** `docs/SETUP.md` step 2, the
  README and the wire-format notes in `docs/EFFECTS.md` now say so. In the default queue
  Streamer.bot can run two requests for the action at once, and both runs then see one
  request's arguments: a dock change can be lost, or an older config broadcast last.
  Measured on Streamer.bot 1.0.7 with a test action: 25 of 25 back-to-back requests mixed
  their arguments in the default queue, 0 of 25 in a blocking queue. Nothing to re-paste:
  `actions/timbre-push.cs` has not changed since the first commit. The setup guide's
  tested version is now 1.0.7.
- **The repository's history was rewritten on 2026-11-23.** Four model files were removed
  from every commit. Two should not have been published: the CC BY-NC-ND Japandi rose
  mesh and an earlier rose mesh of unrecorded origin. The other two, the Lightning Sword
  and Save the Queen files, were CC0 placeholders made for Timbre; they went with them
  so that the only model left in history is the author's own rose. No file in the
  current tree changed. **Every commit hash from before this
  release is different**, and the hashes cited in this changelog and in `docs/` have been
  corrected. A clone or fork made before 2026-11-23 must be made again.


### Added

- **Christmas Tree settings**: `snowfall` (0 to 100, default 50: how much snow falls; none
  at 0, twice as much at 100), `shakeSensitivity` (0 to 100, default 50; never at 0),
  `resettleSeconds` (0 to 10, default 3: the calm wait before the snow settles on the boughs
  again) and `cameraDrift` (0 to 100, default 50) for the Christmas Tree effect, which also
  has the shared Scene placement sliders now. `lightDensity` stays (48 to 128 lights on the
  string, 96 at its default of 60) and so does `starGlow` (how far the voice swings the
  star: not at all at 0, further at 100), each with any saved value. What the new tree
  is made of is in `overlay/christmas-tree.js` (`TimbreTree`), loaded by all three overlay
  pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The Christmas
  tree").
- **Rose settings**: `density` (0 to 100, default 50: 40 to 72 petals, of which 43% are
  always out), `thorns` (0 to 100, default 50: how long the thorns grow; none at 0),
  `scatterSensitivity` (0 to 100, default 50; never at 0), `regatherSeconds` (0 to 10,
  default 3: the calm wait before the petals come home) and `cameraDrift` (0 to 100, default
  50) for the Rose effect, which also has the shared Scene placement sliders now. What the
  new Rose is made of is in `overlay/rose.js` (`TimbreRose`), loaded by all three overlay
  pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The rose").
- **Boids settings**: `density` (0 to 100, default 50: 36 to 84 birds), `frightSensitivity`
  (0 to 100, default 50; never at 0), `settleSeconds` (0 to 10, default 3: the calm wait
  before a fright is over) and `cameraDrift` (0 to 100, default 50) for the Boids effect.
  `cohesion` stays, and is now how tightly the flock keeps to its lead (twice as wide at 0,
  half as wide at 100). What the new Boids is made of is in `overlay/boids.js`
  (`TimbreBoids`), loaded by all three overlay pages and by `verify` under Node, and
  documented in `docs/EFFECTS.md` ("The boids").
- **School of Fish, a new effect** (the 52nd), a scene on the scene kit. A school of fish
  swims in the box: a real flock, in which each fish keeps clear of its neighbours, swims the
  way they swim and stays with them, and which mills round as one body. Louder, it swims
  faster and draws in. Each syllable is a shimmer that runs once round the school, as fish
  roll onto their sides and their flanks flash, and a few bubbles rise. Each fish listens to
  one of the eight lowest bands and wears that band's colour of the palette, big fish for
  the low bands and small fry for the high; while its band sounds it glows, swims faster and
  swings wide. A beat makes the whole school dart. A thump of the mic is a fright: the fish
  bolt apart and loiter singly, and after a calm wait they stream back as the next of three
  shapes, a ball, a ring and a column. The fish are solid, so they show over a bright
  backdrop too. Settings: `density` (0 to 100, default 50: 96 to 480 fish),
  `frightSensitivity` (0 to 100, default 50; never at 0), `regroupSeconds` (0 to 10, default
  3) and `cameraDrift` (0 to 100, default 50). Its id is `school-of-fish` and it is listed
  after Boids, which is unchanged. What it is made of is in `overlay/school-of-fish.js`
  (`TimbreSchool`), loaded by all three overlay pages and by `verify` under Node, and
  documented in `docs/EFFECTS.md` ("The school of fish").

- **Scene kit**: `TimbreScene.factory(definition)` is the effect factory for a scene;
  `TimbreScene.follow` and `TimbreScene.fall` are the kit's smoothing formulas; a scene may
  say how its afterglow cools with `cooling` in its definition. See `docs/EFFECTS.md`
  ("Kit scenes").

- **Scene kit**: `TimbreScene.createHistory(size, hz)` is a memory of a level for things
  that travel, read by sample (`byAge`) or by age in seconds (`heard`). A scene's camera is
  now in place before its first `update`. See `docs/EFFECTS.md` ("Kit scenes").
- **Jelly settings**: `shatterSensitivity` (0 to 100, default 50: how hard a thump of the mic
  knocks the cube apart; 0 never does), `reconnectSeconds` (0 to 10, default 3: the calm wait
  before its layers drop back) and `cameraDrift` (0 to 100, default 50) for the Jelly effect.
  `stiffness` stays, and is now how firm the jelly is (half as firm at 0, twice at 100). What
  the new Jelly is made of is in `overlay/jelly.js` (`TimbreJelly`), loaded by all three
  overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The jelly").
- **Shards settings**: `bloom` (0 to 100, default 50: how far the sound opens the pane;
  at 0 it stays shut and only its lights change, at 100 it opens twice as far) and
  `cameraDrift` (0 to 100, default 50) for the Shards effect. `density` stays, and is now
  how finely the pane is broken (91 shards at 0, 280 at 50, 545 at 100). What the new
  Shards is made of is in `overlay/shards.js` (`TimbreShards`), loaded by all three
  overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The
  shards").
- **Ink settings**: `density` (0 to 100, default 50; 6,000 to 30,000 specks of ink at once),
  `glass` (0 to 100, default 50: how bright the tank's glass and the water's surface are
  drawn; at 0 they are not drawn at all and the ink floats free) and `cameraDrift` (0 to
  100, default 50) for the Ink effect. What the new Ink is made of is in `overlay/ink.js`
  (`TimbreInk`), loaded by all three overlay pages and by `verify` under Node, and
  documented in `docs/EFFECTS.md` ("The ink").
- **Glass Prism pulses on the beat and shatters on a hard peak.** A beat swells the
  crystal by about a fifth and it springs back, a little smaller for a moment, before it
  is still. A hard peak (a thump on the mic, a yell) breaks it into its twenty facets,
  which fly apart spinning, hang and drift, and after a calm wait come home and are the
  crystal again. It breaks by the rule DNA and Pulse Rings break by. While it is in
  pieces it is drawn smaller, so that no facet leaves the picture (with Scene placement
  in the middle; the Size slider above 100 leaves the pieces less room). At a high Pulse
  with the colours far apart a swell can be more than the picture has room for, and is
  drawn smaller while it lasts. New settings: `pulse`
  (0 to 100, default 50; none at 0), `shatterSensitivity` (0 to 100, default 50; never at
  0) and `reconnectSeconds` (0 to 10, default 3).
- **Glass Prism setting**: `cameraDrift` (0 to 100, default 50) for the Glass Prism effect.
  What the new Glass Prism is made of is in `overlay/glass-prism.js` (`TimbreGlassPrism`),
  loaded by all three overlay pages and by `verify` under Node, and documented in
  `docs/EFFECTS.md` ("The glass prism").
- **Metaball setting**: `cameraDrift` (0 to 100, default 50) for the Metaball effect. What the
  new Metaball is made of is in `overlay/metaball.js` (`TimbreMetaball`), loaded by all three
  overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The
  metaball").
- **Mountains 3D and Phosphor settings**: `rotateX`, `rotateY` and `rotateZ` (0 to 360 degrees,
  default 0), as on Chladni: Rotate Y spins the block of land or the deck in its own plane,
  Rotate Z rolls it to one side, Rotate X tilts its top toward the viewer. However it is
  turned it stays in the frame, wherever the camera drifts to (it reaches no further than
  it did unturned). With all three at 0 nothing changes. The block of
  land has an underside, its lights and shadows turn with it, and the deck's traces show
  from behind.
- **Scene kit**: `TimbreScene.turn`, `TimbreScene.reach` and `TimbreScene.poseFor` turn what a
  scene shows and keep it in the frame, with `TimbreScene.sweep` for a camera that sways;
  Chladni's rotation now uses them. The fit now runs until it settles and allows for
  Camera drift, so a turned plate's size differs by up to 0.05 and its place by up to 0.2
  from before at the worst rotations (turned to face the camera, by 0.8% and 0.03). See `docs/EFFECTS.md` ("Turning what a scene shows").
- **Chladni settings**: `rotateX`, `rotateY` and `rotateZ` (0 to 360 degrees, default 0) turn
  the plate about each axis: Rotate Y spins it in its own plane, Rotate Z rolls it to one
  side, Rotate X tilts its top toward the viewer. Rotate X at 46 turns it to face the
  camera, the view the old effect had. However it is turned, the plate stays in the frame.
- **Chladni setting**: `cameraDrift` (0 to 100, default 50) for the Chladni effect. What
  the new Chladni is made of is in `overlay/chladni.js` (`TimbreChladni`), loaded by all
  three overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The
  chladni plate").
- **Phosphor setting**: `cameraDrift` (0 to 100, default 50) for the Phosphor effect. What
  the new Phosphor is made of is in `overlay/phosphor.js` (`TimbrePhosphor`), loaded by all
  three overlay pages and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The
  phosphor").
- **Mountains 3D setting**: `cameraDrift` (0 to 100, default 50) for the Mountains 3D effect.
  What the new Mountains 3D is made of is in `overlay/mountains.js` (`TimbreMountains`),
  loaded by all three overlay pages and by `verify` under Node, and documented in
  `docs/EFFECTS.md` ("The mountains").
- **Sunburst settings**: `spin` (0 to 100, default 50; 0 holds the crown still) and
  `cameraDrift` (0 to 100, default 50) for the Sunburst effect. Spin also scales how fast
  the crown's tilt wanders. What the new Sunburst is
  made of is in `overlay/sunburst.js` (`TimbreSunburst`), loaded by all three overlay pages
  and by `verify` under Node, and documented in `docs/EFFECTS.md` ("The sunburst").
- **The flag**: what the five flag effects share is in `overlay/flag.js` (`TimbreFlag`),
  loaded by all three overlay pages and by `verify` under Node, and documented in
  `docs/EFFECTS.md` ("The flag"). Adding a flag is a table entry and a one-line file, plus
  the usual registration.
- **Display names**: `VIZ_LABELS` in `shared/viz-config.js` gives an effect the name the
  control panel lists it by, where its id no longer says what it is. Ids do not change.

- **Television**, a new character (the 51st effect), listed after Blob and Owl. A floating
  retro set with two springy antennae, two dials and a speaker. It hovers; like Blob and Owl
  it bounces on each syllable, and like the Owl it tilts toward the low or the high end of
  the sound. Its screen shows a face in glowing lines: two bars for eyes, which blink and
  turn happy, and a mouth that is the live waveform (with **Gain**). With the mic off the
  screen is static and the face is asleep; with the idle animation off as well, it holds
  still. It has no settings of its own; the global **Bounce** scales it.
- **Characters**: what the character effects share is in `overlay/characters.js`
  (`TimbreCharacters`), loaded by all three overlay pages and by `verify` under Node, and
  documented in `docs/EFFECTS.md` ("Characters").
- **Black Hole**, a new effect (the fiftieth), listed after Pulse Rings. A solid black disc
  with a bright rim and a tilted, turning disc of glowing gas. Streaks of light, small comets
  and fireflies come in from beyond the frame, spiral round faster as they close in, and vanish
  into the hole. Louder, the hole pulls harder: more falls in, and faster; each syllable throws
  in a handful more and ripples inward through the gas. A hard peak makes the hole gulp down
  everything in sight and fire a jet of light from each pole. Settings: `density` (how much
  falls in) and `gulpSensitivity` (0 to 100, default 50; 0 turns the gulp off). What falls in
  is in `overlay/infall.js` (`TimbreInfall`), loaded by all three overlay pages and by
  `verify` under Node, and documented in `docs/EFFECTS.md` ("Infall"). Unlike the other
  effects of this family, which only add light, the hole itself is drawn solid black.
- **Orbit settings**: `planets` (0 to 9, default 6) and `flareSensitivity` (0 to 100, default
  50; 0 turns the sun's flare off) for the Orbit effect. The system behind the new Orbit is
  `TimbrePlanets.createSystem` in `overlay/planets.js`.
- **Pulse Rings settings**: `explodeSensitivity` (0 to 100, default 50; 0 turns the explosion
  off) and `reconnectSeconds` (0 to 10, default 3) for the Pulse Rings effect. What the new
  Pulse Rings shares with the other planet effects is in `overlay/planets.js`
  (`TimbrePlanets`), loaded by all three overlay pages and by `verify` under Node, and
  documented in `docs/EFFECTS.md` ("Planets"). `TimbreHelix.createShatter` takes an optional
  `aim`; without it DNA shatters exactly as before.
- **Fireflies setting**: `startleSensitivity` (0 to 100, default 50; 0 turns the startle off)
  for the Fireflies effect. The swarm behind the new Fireflies is in
  `overlay/fireflies-swarm.js` (`TimbreSwarm`), loaded by all three overlay pages and by
  `verify` under Node, and documented in `docs/EFFECTS.md` ("Fireflies swarm").
- **Comet setting**: `flareSensitivity` (0 to 100, default 50; 0 turns flares off) for the
  Comet effect. The arithmetic behind the new Comet is in `overlay/comet-flight.js`
  (`TimbreComet`), loaded by all three overlay pages and by `verify` under Node, and
  documented in `docs/EFFECTS.md` ("Comet flight").
- **DNA settings and measurement**: the `shatterSensitivity` and `reconnectSeconds`
  settings for the DNA effect, and the `micPeak` measurement (the loudest input sample
  over at least the last two looks, before Gain) that the shatter reads.
- **Scene kit** — `overlay/scene-kit.js` and `overlay/scene-parts.js`: a shared base
  for floating 3D scenes that sit over the stream with no backdrop. A scene supplies a
  `frame`, a `build()` and an `update()`; the kit supplies the renderer, camera
  framing for any canvas shape, shadows, a light-only afterglow (length follows Trail
  veil), frame-rate-independent audio smoothing and beat detection, and full disposal.
  Light is written with alpha 0 so it adds to the picture behind it and only solid
  objects darken it. Loaded by all three overlay pages; the kit also loads under Node
  for `verify`. Documented in `docs/EFFECTS.md` ("Kit scenes (floating 3D)").
- **Afterglow for the bar and wave effects** — Bars, Peak Hold, Ring Bars, Sine Bars,
  Waveform and Ring Waveform leave a fading trace of what they just drew: bars keep ghosts
  of their recent peaks, and the two wave effects keep fading echoes of their loudest
  moments. New **Afterglow** setting (`afterglow`, 0 to 4 seconds, default 1.6, 0 is off),
  shown in the control panel for those six effects. The arithmetic is in
  `overlay/afterglow.js` (`TimbreGlow`), loaded by all three overlay pages and by `verify`
  under Node. Live bars draw exactly as before. Documented in `docs/EFFECTS.md`
  ("Afterglow (bar and wave effects)"). `verify:render` checks the ghosts, the setting and
  the cost (the six effects draw in under 0.5 ms; about 0.1 ms or less measured).
- **Scene placement settings** — a "Scene placement" group in the control panel,
  shown for kit scenes: Left-right, Up-down and Size % (new `placement` in the
  config, clamped by `PLACEMENT_RANGES`). They move and scale the scene through the
  camera, live, without rebuilding it.
- `verify` gains scene-kit arithmetic, placement-config and page-load checks;
  `verify:render` gains scene checks (internal scale, placement, resize without
  rebuilds, fps independence, no GPU growth on re-select, clean hand-off to the
  other WebGL effects, no-THREE fallback) and a per-frame cost check (`draw()`
  averaging under 4 ms; about 1.6 ms measured).
- **`overlay/mic-visualizers-1920x1080.html`** — a 16:9 overlay page alongside the
  300×220 and 1440×1080 (4:3) ones. It is the 4:3 page widened by 480px: identical
  border, type, chevrons and 624px-tall canvas, with a 1728×624 drawing buffer.
  `SCALE` is pinned to the 4:3 page's 4.8 (rather than `W/260` = 6.65) so
  radii/amplitudes sized off `SCALE` don't outgrow the canvas height — bar, column
  and scrolling effects simply get the extra width. Serve it at
  `http://127.0.0.1:7474/timbre-overlay/mic-visualizers-1920x1080.html`.
- **The 16:9 page fits any source size.** It lays out at 1920×1080 and CSS-scales
  itself (uniformly, centred/letterboxed if not 16:9) to the Browser Source's
  width × height — one page serves 1280×720, 960×540, 640×360 … The canvas still
  renders at 1728×624 and is filtered on the downscale, so small sources stay
  sharp and effect geometry is identical at every size. `core.js` now sizes the
  no-border canvas buffer from layout (`offsetHeight`) instead of screen rects so
  it stays correct under the transform. Render suite covers 1280×720 / 640×360 /
  4:3 letterbox / no-border-while-scaled.
- **The 1440×1080 (4:3) page fits any source size too** — same mechanism, 1440×1080
  reference, 1248×624 buffer untouched: 960×720, 720×540, 480×360 … from one page.
  `verify` 37/37, `verify:render` 39/39 (adds 720×540 fit, 16:9 letterbox, no-border
  while scaled; writes `test-render-720.png`).
- `window.__timbre` now exposes `SCALE`, `W` and `H` for the render suite.
- `verify` gains overlay-page parity checks (every page loads every factory; canvas
  buffers match their CSS box; the 16:9 page's pin) → 35/35. `verify:render` adds a
  1920×1080 pass (buffer/`SCALE` geometry, ring-bars stays inside the canvas,
  decoration + no-border toggles rescale); writes `test-render-1920.png` /
  `test-render-640.png`.

### Changed

- **Christmas Tree is now a lit tree in the snow**, a scene on the scene kit. The flat tree
  of pixels over a dark sky is gone. A fir tree stands on a drift of snow with presents round
  its foot: six tiers of boughs with snow lying on them, a gold star, a string of lights
  wound round it, and a bauble under the tip of every bough. The star hears the voice and
  flares at once, and what it heard runs down the string of lights, so each syllable is a
  pulse of light that winds round the tree from the star to its lowest boughs in about a
  second; in silence the lights glow low and twinkle. The baubles are a spectrum: each tier
  listens to a part of the sound, low at the foot and high under the star, and its baubles
  light from inside and swing when it sounds. The star and the string are real lights: the
  star lights the snow round the tree, and the tree and the presents throw shadows. A thump
  of the mic shakes the tree: it rocks on its trunk, the baubles swing, the lights flicker,
  and the snow comes off every bough as falling clumps; after a calm wait it settles again.
  Snow falls all the while, a little more when you speak. With the mic off and Idle
  animation on, the star and the string breathe with a slow swell and the bands swell in
  turn up the tree. The lights and the baubles take the palette's colours; the tree stays
  green and the star gold. Everything but the glows is solid, so it shows over a bright
  backdrop too. The effect's name and id are unchanged.
- **Rose is now a rose the voice makes bloom**, made in code, a scene on the scene kit. The
  spinning wireframe of a model file is gone. One rose floats in the box on a leaning stem
  with two leaves; in silence it is a small, neat rose with every petal on its head and a
  smooth stem. The voice makes it grow: thorns come out of the stem (the stem is a spectrum:
  each thorn listens to one of the eight lowest bands, low at the foot and high under the
  head, and its tip wears that band's colour), and petals sprout, more of them the louder
  the voice, until it is a full, wide bloom. Each syllable is a ripple from the heart of the
  rose out through its petals and up the stem. In a pause the outer petals fold away and the
  thorns draw in. A thump of the mic throws every petal off the head and they fly round the
  box as a flock, tumbling, as the birds and the fish do; the bare head shows a golden
  heart; after a calm wait they come home from the heart outward, each to its own place, and
  none leaves the picture. With the mic off and Idle animation on, a few petals open and
  fold and no thorn grows. The petals take the palette's colour; the stem and the leaves
  stay green. Everything is solid, so it shows over a bright backdrop too. The effect's name
  and id are unchanged. With this, every WebGL effect is a scene on the scene kit.
- **Boids is now birds on a wire that the voice sends up**, a scene on the scene kit. The
  flat-shaded cones are gone. Three wires hang across the box, and in silence birds sit on
  them in rows, wings folded. The wires are a spectrum: each stretch listens to one of the
  eight lowest bands, low at the left and high at the right, and its birds wear that band's
  colour. A bird takes off when its band sounds, or when the voice is loud enough for its
  nerve: a quiet word lifts the bold ones and a loud one lifts them all. In the air they are
  a real flock that follows a lead wheeling above the wires, banking into their turns; each
  syllable is a ripple of banking that runs back through the flock. In a pause each bird
  comes round behind its own seat and lands on it, the wire springs under it, and in silence
  the birds and the wires come to rest. A thump of the mic is a fright: every bird bursts up
  at once and stays up while it lasts, and none leaves the picture. With the mic off and Idle
  animation on, stretches of wire empty and fill while most birds sit. The birds and the wires are solid, so they show over a bright
  backdrop too. The effect's name and id are unchanged.
- **Jelly is now a cube of jelly that the sound wobbles**, a scene on the scene kit. The
  lattice of small balls and lines is gone. A rounded cube of clear jelly floats in the box,
  set in four layers of the palette's colours, with small bubbles caught inside it. It is a
  soft body held at its middle, so whatever moves it reaches the outside late, and the
  outside overshoots and wobbles. Each syllable lifts the middle and squashes the body, which
  springs back; each of the eight lowest bands pulls one of the eight corners outward; a beat
  slaps a face, and a wave runs through the body while the bubbles light. A pause lets it
  wobble to rest. A thump of the mic knocks the cube apart into its four layers: each is a
  slab of one colour that is thrown clear, tumbles and flaps on its own, and after a calm
  wait they drop back onto the stack from the bottom up, each landing with a plop, and set
  into one cube again. When it comes apart and when it comes back is the shatter that DNA and
  Glass Prism use. It is drawn as a solid you can see through, not as light, so it shows over
  a bright backdrop too. It joins the kit scenes, so the Scene placement sliders apply to it.
- `verify:render`: the checks that Sunburst, Mountains 3D, Phosphor, Chladni and Metaball
  hold still with the mic and Idle animation off, or once muted, no longer fail on a stray
  pixel. They compared two pictures' hashes, and this GPU now and then draws a pixel or
  two of the very same scene one step apart. They now compare with the last picture and
  allow what the Glass Prism, Ink and Shards checks allow: at most eight values, one step
  apart. A picture that moves differs in tens of thousands.
- **Shards is now a broken mirror that the sound opens up**, a scene on the scene kit. The
  ball of small tetrahedra is gone. A pane of mirror glass floats in the box, already
  broken: cracks run out from the point where it was struck and rings of cracks cross
  them, so it is a few hundred shards that still fit together, with a light behind it.
  Each syllable starts at the point of impact and travels outward as a ripple; the shards
  it reaches lift toward the viewer, move apart, tip outward like petals and sink back.
  A pause is a flat cracked mirror, a voice a pane that blooms open in waves, and music a
  pane that never quite closes. Each sector of the pane also follows one of the eight
  lowest bands of the sound, and a beat sends a faster ring outward. Each shard mirrors a
  sky made of the palette's colours with long soft lights in it, and flashes when it tips
  far enough to catch a lamp; the cut edges of the glass glow, and a shard seen from
  behind is a mirror too. A band quieter than 0.08 is not heard, so a room's hiss
  does not hold the pane open. The shards are solid, so
  the pane shows over a bright backdrop as well as a dark one. With the mic off and Idle
  animation on, the sectors lift a little in turn; with both off the pane is shut. It
  uses the shared Scene placement sliders, and no longer makes a renderer of its own.
- **Ink is now coloured ink poured into a tank of water**, a scene on the scene kit. The
  fluid on a coarse grid, drawn in blocks, is gone. A glass tank of clear water floats in
  the box. Each of the eight lowest bands of the sound has its own place along the top of
  the water and its own palette colour: while it sounds, ink pours in there, the more and
  the faster the louder it is. The ink sinks as a plume, the currents in the water stretch
  it into ribbons, and it thins away over some seconds, so a pause lets the water clear, a
  voice is a few plumes, and music colours the whole tank. The louder the sound, the
  stronger the currents; a beat twists the whole tank, one way and then the other, and
  rings the surface. The ink is pigment, not light, so it shows over a bright backdrop as
  well as a dark one. With the mic off and Idle animation on, bands take turns to pour a
  little; with both off nothing pours and the water clears. `swirl` is how strong the
  currents are (none at 0, though a beat still twists the tank). It uses the shared Scene placement sliders, and no
  longer makes a renderer of its own.

- **Glass Prism is now a cut crystal turning in the light**, a scene on the scene kit. The
  shaded glass body with its built-in colour map is gone. A twenty-sided crystal floats in
  the box and tumbles, drawn in light only, so it reads as glass over a dark or mid-toned
  backdrop: its
  ridges glow, a facet flashes as it turns to face a lamp, the far facets show through the
  near ones, and a soft glow sits inside. Each facet answers one of the ten lowest bands of
  the sound. Like light through a prism its colours come apart: it is drawn in three
  neighbouring palette colours that drift apart with the high end of the sound and on a
  beat, so its edges split into coloured fringes. The voice turns it faster and brightens
  it, and a beat kicks its tumble about a new axis. With the mic off and Idle animation on
  it tumbles slowly and its facets take turns; with both off it stops turning and is still
  (the camera still drifts and its colours still move through the palette).
  Colours come from the palette, not from a map of its own as before. `chroma` is how far
  the colours come apart (none at 0). It uses the shared Scene placement sliders, and no
  longer makes a renderer of its own.
- **Metaball is now a ball of liquid metal and its droplets**, a scene on the scene
  kit. The four wandering spheres are gone. One ball of liquid metal floats in the box,
  mirroring a sky made of the palette's colours. Each of the eight lowest bands of the sound
  has a droplet inside it: when its band sounds the droplet bulges out of the ball, draws a
  neck and pinches off, and when the band falls quiet it drifts home and is swallowed. Low
  bands are large drops and high bands small ones, so a pause is one calm ball, a voice a
  ball with a few drops round it, and music a cluster. The voice swells the ball and makes
  the metal glow, and a beat throws every droplet further. With the mic off and Idle
  animation on droplets come and go; with both off they drift home and the ball is still
  (the camera still drifts and its colours still move through the palette).
  Colours come from the palette, not from a hue of its own as before. `chrome` is how much of
  a mirror the metal is. It uses the shared Scene placement sliders, and no longer makes a
  renderer of its own.

- **Chladni is now sand on a floating plate**, the eleventh scene on the scene kit. The
  flat field of hard dots is gone. A square, nearly black plate floats in the box, seen
  from above at an angle, with pale sand on it. The voice shakes the plate: sand lying where
  the plate moves hops and walks to where it does not, so it gathers into the lines of a
  figure. Louder, the lines go fuzzy and the sand dances; in a pause it settles into a sharp
  figure and lies still. Each phrase draws a new figure, and how high the voice sits picks
  which of ten: low gives a simple one, high an intricate one. The plate bends and glows
  where it moves. A yell or a mic thump throws all the sand into the air, and it lands
  scattered and walks back. The plate is solid, so the sand shows over a bright game. With
  the mic off and Idle animation on the plate shakes gently and the figures drift; with
  both off the sand lies where it is (its colours still move through the palette).
  Colours come from the palette, from the middle of the plate outward. `density` now means
  how much sand (6,000 to 30,000 grains). It uses the shared Scene placement sliders, and
  no longer makes a renderer of its own or uses `Math.random`.

- **Phosphor is now glowing traces on a deck of dark slices**, the tenth scene on the scene
  kit. The tape of jittering one-pixel lines is gone. A deck of thin dark slices stands in
  the box, one behind another, each with a glowing trace along its top edge, like the line
  on an oscilloscope. The front trace is the voice now and each one behind it is the same
  trace a little earlier, so the voice and its echoes recede into the deck over about two
  seconds. A trace stands as tall as the voice was loud. Its shape comes from the sound's
  bands, not the raw waveform: the low end makes broad waves and the higher bands fine
  ripples, moving smoothly enough to see. The slices are solid, so a tall one hides the
  traces behind it and the deck still shows over a bright game. A beat flashes the nearest
  traces. With the mic off and Idle animation on the traces swell and their waves run;
  with both off the waves stop and the echoes die away (its colours still move through the
  palette).
  Colours come from the palette, front to back, as before. `depth` now means how many slices
  (12 to 36). It uses the shared Scene placement sliders, and no longer makes a renderer of
  its own.

- **Mountains 3D is now a block of land that the voice raises**, the ninth scene on the scene
  kit. The flat-shaded sheet of terrain whose rows jumped a step at a time is gone. A block
  of alpine land floats in the box, cut square like a terrain model, lit by a low sun behind
  it so the peaks throw shadows toward you. The land flows toward you, smoothly. New land
  enters at the far edge as high as the voice is loud: a phrase raises a range of peaks, and
  a pause leaves a valley of foothills. The middle of the range hears the low end of the
  sound and the flanks the higher bands. Land above the snow line is white, so a loud voice
  and music give snow-capped peaks. The sun and its light brighten with each syllable, the
  whole range lifts a little with the voice, and a beat lifts it further and flares the sun.
  With the mic off and Idle animation on the land keeps flowing under a slow swell; with
  both off it stands still (its colours still move through the palette).
  Colours come from the palette, now running across the range. `speed` is how fast the land
  flows (50 crosses the block in 5 s). It uses the shared Scene placement sliders, and no
  longer makes a renderer of its own.

- **Sunburst 3D is now a star with a crown of light**, the eighth scene on the scene kit. The
  white ball with hair-thin lines is gone. A small star floats in the box: a solid ball,
  white-hot in the middle and palette-coloured at its edge, in a soft glow. Around it is a
  crown of soft, tapered beams of light. Each beam follows one band of the sound: the low end
  drives the belt round the star's middle and the higher bands drive the beams near its
  poles, so the crown changes shape with the voice. Each syllable is a shell of brightness
  that leaves the star and travels out along every beam in under a second. A beat lengthens
  the beams and swells the star; the low end swells the star too; the high end makes the
  outer part of the beams flicker. The crown turns slowly, faster when the sound is louder.
  With the mic off and Idle animation on it breathes; with both off it is a small star that
  holds still (its colours still move through the palette).
  Colours come from the palette as before. `density` now means how many beams (24 to 144).
  It uses the shared Scene placement sliders, and no longer makes a renderer of its own.

- **The five flag effects are now one 3D cloth flag**, the third to seventh scenes on the
  scene kit: the rainbow, bi, ace and trans Pride flags and the Fourth of July flag. The
  stepped stripes that filled the frame are gone. A flag flies from a pole on a small stone
  base, floating in the box with no backdrop, and the voice is the wind. In silence the flag
  hangs and sways; talking lifts it until it flies straight out; each syllable is a gust
  that travels from the pole to the free end in just under a second; a beat snaps the
  cloth. The cloth folds without stretching, catches the light across its ripples and
  throws a moving shadow on the ground. The Pride flags shed hearts, in colours chosen for
  each flag, which blow away downwind. The Fourth of July flag has its fifty stars drawn as
  five-pointed stars, which shine with the high end of the sound, and fireworks go off
  behind it on a beat. Every flag keeps its colours and proportions, and the rainbow keeps
  its eight-stripe choice (`stripeStyle` at 50 or more).
  The control panel now lists them as Pride flag, Bi pride flag, Ace pride flag, Trans pride
  flag and Fourth of July flag; their ids are unchanged (`pride-ribbon`, `bi-pride-ribbon`,
  `ace-pride-ribbon`, `trans-pride-ribbon`, `july-fourth-stripes`).
  Settings: `wind` (how strongly the voice drives the flag; 0 leaves it hanging) and
  `cameraDrift` are new; `heartRate`, `stripeStyle`, `starTwinkle` and `burstChance` are
  kept, with any saved values; `ribbonAmplitude` and `stripeAmplitude` are retired. The
  **Scene placement** group now appears for all five.
- **Winter Aurora is now a floating 3D scene**, the second on the scene kit and the first of
  the WebGL effects to be rebuilt. A low rise of snow with six snow-laden pines and a log
  cabin floats in the box with no backdrop; three curtains of aurora hang behind it as added
  light. The voice travels along each curtain as a wave of taller, brighter rays. The low end
  of the sound keeps the rays green, the high end lifts the violet tops and brightens the
  stars, and a beat flushes the hems pink. The aurora also lights the snow from behind, so
  the pines throw shadows toward the viewer that brighten and fade with the voice. Snow
  falls, more of it with volume and beats. The cabin's lit window keeps its own time.
  Settings: `auroraGlow` (how strongly the voice drives the aurora; 0 is a steady dim
  aurora), `snowfall`, `starDensity` (kept, with any saved value) and `cameraDrift`. The
  old `ribbonCount` and `mountainOpacity` are retired. The **Scene placement** group now
  appears for it.
- **Owl is now a vector character.** Smooth shapes in place of the pixel art: a body with a
  paler belly, a head with ear tufts and large eyes, a beak, wings, a tail and feet. It still
  bobs on each syllable, leans toward the low or the high end of the sound, flaps its wings
  with the voice, opens its beak, blinks, turns happy when the voice is loud and lets music
  notes float up. **Bounce** still scales it, and at 0 stills it. It no longer leaves the
  frame at a high Bounce. With the mic off and the idle animation off, nothing about it moves.
- **Blob is now a vector character.** A smooth solid body with a clean outline in place of
  the stepped, see-through one. It still swells with loudness, bulges with the sound, bounces
  on each syllable (now stretching on the way up and squashing on the way down), blinks, turns
  happy when the voice is loud and opens its mouth with the voice. **Bounce** still scales it,
  and at 0 stills it. It no longer leaves the frame at a high Bounce. With the mic off and the
  idle animation off, nothing about it moves.
- **Orbit is now a sun with planets.** A glowing sun and up to nine planets, each on its own
  slightly different tilted orbit and leaning on its own axis, passing behind the sun and in
  front of it. Louder sound makes every planet orbit faster and leave a longer streak of light;
  the low end makes the sun swell and shrink. A hard peak flares the sun and the planets surge
  for a moment. The old Orbit was short-lived square dots circling a square core. Its
  **Density** setting is retired (a saved value is dropped); **Planets** sets how many planets
  there are.
- **Pulse Rings is now a ringed planet.** A glowing planet with a tilted ring disc. Each
  syllable is a bright ripple that starts at the inner edge of the rings and travels outward;
  louder, the planet glows brighter and its storm and the ice in the rings turn faster. A hard
  peak blows the planet into chunks and thins the rings; after a calm wait the chunks drift back
  and snap together, and the rings fill back in. The old Pulse Rings threw rings of square dots
  outward from the centre; nothing is thrown off any more. **Sensitivity** now sets how strongly
  the rings answer the voice (it was how easily a ring was thrown), and **Flow** how far out the
  rings reach (it stretched the rings sideways).
- **Fireflies is now a living swarm.** Soft glowing fireflies wander the whole frame,
  each blinking on its own slow rhythm and leaving a short streak of light. Louder, they
  blink more, glow brighter and fly faster; each syllable sets off a burst of flashes,
  and a hard peak makes the whole swarm flash and scatter. The old Fireflies sprayed
  square particles out of the centre; that spray is gone. **Density** now sets how many
  fireflies there are, 10 to 60 (it was the spawn rate). **Trail veil** no longer affects
  Fireflies.
- **Comet is now a smooth glowing comet.** A glowing head flies a slow looping path with
  a tapering tail; louder, it flies faster and wider, glows brighter and trails longer.
  The tail is thicker where the voice was louder as the head passed, the high end of the
  sound sheds sparks, and a hard peak flares the head. The old Comet plotted the sound
  wave as a stepped looping figure; that figure is gone. **Trail** now sets the tail's
  length and a higher value is a longer tail (it was the fade speed, where higher was
  shorter). **Trail veil** no longer affects Comet.
- **DNA is now a smooth glowing double helix** that twists faster and glows brighter
  with loudness, opens its two strands with the low and high end of the sound, and
  shatters on a hard peak, then reassembles. The stepped look is gone.
- **Thanksgiving Harvest is now a 3D scene** on the scene kit: a wicker cornucopia
  spilling pumpkins, apples, gourds, corn, grapes and wheat toward the viewer, with
  three candles that flicker with the voice and cast real light and shadow, and autumn
  leaves that fall more with volume and beats. Its knobs are now **Candle glow**,
  **Leaf density** and **Camera drift**; **Pumpkin pulse** and **Wheat sway** are gone
  (saved values for them are dropped on load). The effect id and count are unchanged.
- **Waveform and Ring Waveform are now smooth lines.** The stepped look is gone: the
  line is a smooth curve that follows the samples, with a glow and a thin white core.
- **Peak Hold's marker is timed in seconds and scaled to the page**, so it looks the same
  at any frame rate. It falls faster than before on the two large pages (1440×1080 and
  1920×1080).

### Removed

- **Christmas Tree's `snowSpeed` setting.** How fast the old square snow fell has no place
  in the new scene; `snowfall` (how much falls) takes its place. A saved `snowSpeed` is
  dropped when the config is read.
- **The rose model and the "3D model" settings.** `overlay/assets/rose.stl` and its notice
  are gone, with the shared settings group that only the old Rose still used (`stlObject`:
  intensity, zoom, sparks, sensitivity, jitter, smoothing, rotation, position, clones,
  arrangement, spacing, spin axis): its tables in `shared/viz-config.js`
  (`STL_OBJECT_DEFAULTS`, `STL_OBJECT_RANGES`), `cfgSTLObject` in the overlay, and its group
  in the control panel. A saved config that still holds `stlObject` is read as before and
  the key is dropped. Rose has the Scene placement sliders and its own settings instead.

## [1.0.9] — 2026-07-29

### Changed

- **Tunnel visualizer reworked** from spider-web spokes into a circular neon
  pipe. The ribs are true `arc()` circles (a constant-z ring projects to an
  exact circle), the rails taper and fade into the bore with width and alpha
  scaling as 1/z, loudness pulses ride the ribs in from the far end as radius
  bulges, and there's slow axial roll, a vanishing-point glow and a faint wall
  wash. Same bend knob and config surface. `verify` 28/28, render 14/14.
  (`978dc01`, 2026-07-11)
- **`rose.stl` replaced with the author's own CC-BY-4.0 mesh**, generated with
  Meshy.ai and converted from the Bambu 3MF (Z-up → Y-up, so the default spin
  axis is the stem). 4,558 triangles, renders as a clean wireframe rose. This
  settled the files in the tree, not the history: the Japandi mesh and the
  earlier rose mesh could still be downloaded from older commits until the
  history was rewritten on 2026-11-23 (see 1.0.175). (`d56f03f`, 2026-07-11)

### Removed

- **Japandi Rose visualizer** — its source model is CC BY-NC-ND: the ND term
  blocks redistributing the processed mesh and NC conflicts with monetized
  stream use. Down to **49 effects** (37 2D + 12 WebGL). (`2e8c6cc`,
  2026-07-11)
- **Lightning Sword and Save the Queen visualizers** — the models the two
  effects were made for are copyrighted. The sword files published here were
  recorded as CC0 procedural stand-ins for them (see 0.1.0). Down to 50
  effects (37 2D + 13 WebGL) at the time; the STL group remains. (`c267399`,
  2026-07-11)

### Documentation

- README: clone / Download-ZIP as the first setup step. (`d1c2a5d`, 2026-07-21)
- Author & support section added; the CC-BY-4.0 rose model credited in the
  README license section; support links point at the personal Discord server.
  (`6368ec4` / `397285a`, 2026-07-20)

## [0.1.0] — 2026-07-11

Initial release — Streamer.bot-native mic visualizer for OBS, ported from the
StreamService / ControlPanel toolkit. (`ee5c34a`)

### Added

- **52 visualizer effects** (2D canvas and WebGL) driven by the microphone.
  See *Removed* under 1.0.9: three were taken out, which left 49 at that
  release.
- **Self-capturing overlay** — the overlay captures the mic itself via
  `getUserMedia` inside OBS CEF, so only configuration JSON crosses the wire
  over the Streamer.bot WebSocket. No audio ever travels the bus.
- Single source of truth for settings in `shared/viz-config.js`, with a control
  page and a `spike/` permission-check page.
- Public STL swords are CC0 procedural replacements. (They are in no commit
  now: see 1.0.175.)

Verified offline: `verify` 28/28, `verify:render` 14/14.

[Unreleased]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.500...main
[1.0.500]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.498...v1.0.500
[1.0.498]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.496...v1.0.498
[1.0.496]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.494...v1.0.496
[1.0.494]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.492...v1.0.494
[1.0.492]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.490...v1.0.492
[1.0.490]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.488...v1.0.490
[1.0.488]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.484...v1.0.488
[1.0.484]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.424...v1.0.484
[1.0.424]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.406...v1.0.424
[1.0.406]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.372...v1.0.406
[1.0.372]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.326...v1.0.372
[1.0.326]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.268...v1.0.326
[1.0.268]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.252...v1.0.268
[1.0.252]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.235...v1.0.252
[1.0.235]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.226...v1.0.235
[1.0.226]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.216...v1.0.226
[1.0.216]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.200...v1.0.216
[1.0.200]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.198...v1.0.200
[1.0.198]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.196...v1.0.198
[1.0.196]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.194...v1.0.196
[1.0.194]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.191...v1.0.194
[1.0.191]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.189...v1.0.191
[1.0.189]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.187...v1.0.189
[1.0.187]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.185...v1.0.187
[1.0.185]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.183...v1.0.185
[1.0.183]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.181...v1.0.183
[1.0.181]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.179...v1.0.181
[1.0.179]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.177...v1.0.179
[1.0.177]: https://github.com/FlashGalatine/timbre-visualizer/compare/v1.0.175...v1.0.177
[1.0.175]: https://github.com/FlashGalatine/timbre-visualizer/compare/d85cf93...v1.0.175
[1.0.9]: https://github.com/FlashGalatine/timbre-visualizer/compare/ee5c34a...d85cf93
