# St Patrick's Day scene: implementation plan

The spec is `docs/superpowers/specs/2026-12-08-st-patricks-shamrocks-design.md`. The spike is
`_audits/2026-11-10/timbre-gallery/spikes/shamrocks.js`, its README and brief
`_audits/2026-12-07/shamrocks-spike/`. The precedent is Valentine's Day (`21dcd59..6f4775b`).

## Global constraints

- Work only in the worktree `.worktrees/shamrocks` on `feat/shamrocks-rainbow` (cut from `main`
  `c325952`). The live checkout is OBS's; never change it. No push, tag, version or Release commit.
- No `.html` file is edited with an editor tool: the three overlay pages are patched by a small node
  script.
- Two sibling branches rebuild Easter and Día de Muertos at the same time and touch the same shared
  files. Additions there are contiguous blocks; only lines about `st-patricks-shamrocks` change;
  where a list names the three old seasonal effects only this id is taken out.
- Checks are written first and must bite: each is broken on purpose in a detached worktree
  `.worktrees/shamrocks-mut`, never in the branch.

## Files

- `overlay/shamrocks.js` (new): the arithmetic and `definition()`.
- `overlay/factories/st-patricks-shamrocks.js`: the kit's one line.
- `overlay/mic-visualizers-{1920x1080,1440x1080,300x220}.html`: load `shamrocks.js` after
  `valentine.js`.
- `shared/viz-config.js`: the id in `VIZ_USES_3D` and `VIZ_SCENES`; its defaults with Shower
  sensitivity and Camera drift.
- `tools/input-readers.mjs`, `tools/input-replay.mjs`, `tools/input-expectations.json`: the old 2D
  effect's places taken out; the new scene's eight voices as a group of their own.
- `verify.mjs` (section 26i), `verify-render.mjs` (its own block; the texture count; the slow list).
- `docs/EFFECTS.md`, `README.md`, `CHANGELOG.md` (under Unreleased).

## Tasks

1. Spec and plan (this).
2. The module: the spike's arithmetic taken out of three.js into a field state stepped at 1/60 s;
   the bow's circle worked out from the module's own camera; `dress()` into a sheet; `definition()`.
3. The wiring: factory, pages, config, tools lists.
4. Node checks (verify.mjs) for the view, settings, the field's making, the bow, the ear, the level
   and the shower, the clover, the wall, the coins, the thump and its accents, idle, the small page,
   the scene through its own `build()` and `update()` at several frame rates, the housekeeping.
5. Render checks (verify-render.mjs): the picture on all three pages over dark and light, silence,
   talking, the recorded voices and music, the thump from start to end, every setting, GL
   resources, light pulses counted from rendered frames, the cost, and each weak point's measure.
6. Breaking it on purpose; tightening any check a break slips past.
7. The documents; the spec and this plan corrected to the code's figures.

## Order of the work, as it went

The spec and this plan were written and committed first. The checks were not: the module's first
version came before them (from the spike, which already ran), then the Node checks and the render
block, then the breaks ("Breaking it on purpose" lists each break and the check that caught it).

## Found during the build

- **The glow made the bow lighter than a light page.** Measured on the first build (each stop's mean
  colour along its centre line, CIE76 dE from the grey): over a light grey (217) the orange to teal
  stops were 1 to 5 in lightness above the page, the bow a pastel arc of added light, as the spike's
  was. Darkening the tint alone did not help blue and violet: at Rainbow saturation 60 a stop is
  mixed 36% toward the fogbow's white, which lifts blue's luminance from 0.18 to 0.41, so its tint
  was a pale sky blue. The veil now carries its own tint for each stop (`stopTints`): the stop's own
  hue at no more than its own luminance and never over 0.22 (0.1 for the fogbow), apart from the
  light the glow adds (`stopColours`); the glow is 0.08 where the spike's was 0.12, and the veil's
  alpha grows faster with the bow's strength (to the power 0.5, at most 0.55).
- **The wall soaked in ten seconds.** At the brief's 0.15 a second (wet) and 0.03 (dry), talk with a
  syllable each 0.3 s soaked every stone in under ten seconds, so a minute of talk looked no
  different from the first seconds, which the brief asks for. Now 0.035 and 0.01 (our call).
- **The shower is loud in any talk.** The shower follows the kit's burst, as the spike's did; with a
  beat on most syllables the burst stays near 1, so ordinary talk is about 440 streaks, not the
  brief's 150 (measured under Node with a syllable each 0.3 s at levels 0.2 to 0.6). Left as it is:
  the sampler's beats are fewer in real speech than in the made-up voice, and nothing was seen in
  OBS to say it is too much.
- **Lone carriage returns.** A patch script turned the inserted EFFECTS.md section's line ends into
  CR CR LF, which git took for a binary rewrite of the whole file; caught before the commit, fixed.
- **Backslashes in Bash heredocs.** A regular expression written into verify.mjs through a heredoc
  lost its backslashes (`laid:\d+` became `laid:d+`), so the determinism check compared the wrong
  thing and failed; patches with backslashes are now written with the Write tool.
- **`leadOf(1)` is 6.05**, not 7: clamp(8 x 1 - 1.95, 0, 7). Violet never leads, as in the brief.
- **A coin at the small page's foot.** At Camera drift 100 a spilled coin, or one sinking through
  the turf's feathered rim, lit a pixel in the small canvas's bottom three rows (the render suite's
  edge rule). The small frame is 6.6 by 3.45, the small page's coins spill more to the sides and not
  so far, a sinking coin shrinks into the clover, and the band is 2.1 times as wide there so a stop
  stays 5.1 px.
- **The render block's own first figures** were wrong in places and were corrected against what was
  drawn: the coins are all out by 5 s (not by the 3.8 s look), the drift's check starts from Camera
  drift 0, a still picture is at most 1 of 255 from frame to frame (the kit's afterglow), each frame
  rate is held to a step for each 1/60 s it ran (48 frames a second runs a little longer, as a step's
  frames are rounded), the light pulses are counted over areas (a single pixel down the right leg
  flickers as streaks cross it: 8 in a second), and Shamrock density is seen in the clover heads.
- **Under the load of the sibling builds' suites** two other scenes' cost checks (Autumn's and the
  lanterns') failed once in the first full render run, and one of Summer's (its still picture moved
  86 pixels by 1 of 255) in the second; each passed in the other runs. None of them is this scene's.
- **A dry wall in a loud phrase** is near white under the key at 1.6 (frames through loud talk):
  the slower wetting keeps it dry longer than the spike's did. Left for the owner's look in OBS.

## Breaking it on purpose

In a detached worktree `.worktrees/shamrocks-mut` (never in the branch), one break at a time, each
run against the scene's own checks (section 26i under Node; the render block alone, with the suite's
setup). Node, 22 breaks, all caught (the last after a check was tightened):

| Break | Caught by |
|---|---|
| the ghost bow back to 0.15 | the level and shower; the design's numbers |
| the crown back to the spike's slope (1.3 to 2.1) | the pitch's crown and lead stop; the numbers |
| pitchAbove: the floor rising under a voice | the pitch as Valentine's |
| the veil's tint not held to its stop's luminance | the veil's tints |
| the bow's foot never moved onto the pot | the bow on the picture; the thump |
| the spill at Gold rate 100 short | the knock's spills; the numbers |
| accents 0.5 s apart | the accents; the numbers |
| runs 0.3 s apart | runs and hops; the numbers |
| a peak heard as the mic opens | the machine's rules |
| the wall at the brief's rates | the wall |
| the clover dozing all at once | the clover's sleep |
| the luck's sprigs behind the pot | the pot and the luck |
| the same luck sprig every time | the luck |
| the pot's glow rising twice | the thump (its glow rises once) |
| a third of the rain not taken on the small page | the small page's rain |
| the small page's band no wider | the small page; the numbers |
| the idle shower never coming | idle |
| Rainbow saturation put on at once | the settings followed |
| layOut leaving the loose coins' numbers | the field is its seed's |
| Scene placement not put on the bow | build() and update() |
| the stops blending as the spike's | the spectrum against stripes |
| music's secondary bow at the primary's strength | missed at first (the check asked only more than 0.4); now asks 0.45 of the music's strength, and catches it |

Render, 7 breaks, 6 caught:

| Break | Caught by |
|---|---|
| the rain not faded past the strip's ends | the thump (lit past the turf's left end) |
| the solids not faded at the canvas's edge | the small page (its edges) |
| a folded leaflet's underside not lit through | talking and silence (the dozing clover's luminance) |
| the spike's glow and tint | the bow over a light page; Rainbow saturation; the small page |
| the stops' tints not handed to three.js | the scene made again (what three.js is handed) and the legibility checks |
| the run no brighter than the bow | the pulses and the run seen |
| the coins' shades as the spike's (0.3 to 1.7 of the gold) | **missed**, and still: a coin's middle on the canvas reads gold either way (at the thump the heap is lit by the pot's glow; while talking 96% of the heap's middles read gold under the break, 98% without it). The heap's gold was looked at in a crop of the pot at 1920 instead: uniform gold where the break, taken to 0.05, turns it dark. |

## The first review's round

Independent reviewers examined the build, a second reviewer confirmed what they found, and each
finding was fixed by first writing or tightening a check that failed because of it (or, where the
code was right and only a check was missing, a check that a break of the code fails), then the code
or the document. By number:

1. and 21. **The bow's foot moved where it could be seen, and the bow was cut in one frame.** At the
   knock the right foot jumped about 80 px onto the pot at 0.48 s while the bow was drawn, and what
   was left of it went in one frame at 0.6 s. Now the bow drains away to nothing by 0.55 s (from its
   strength at the knock, eased) and the foot moves at 0.6 s, with nothing drawn. Node: the strength
   handed the shader falls at most 0.045 a step and the foot moves only once it is gone; render: the
   canvas along the band thins by at most 0.02 a frame (0.11 in one frame before).
2. **A mic's noise floor lifted the ghost** (0.13 to 0.18 at steady levels of 0.02 to 0.06, where the
   clover slept). A level up to 0.06 (`HUSH`) is silence to the bow too.
3. **Spilled coins came to rest on the turf's feathered rim or the bare page** (a third on the small
   page). Where one lands and rolls to is drawn back toward the pot until the turf there is at least
   0.8 of itself; checked on both pages at Gold rate 100.
4. **The heap's treble glints were hard steps**, up to three a second at a coin (partly true: they
   cannot be held at full sparkle for long). Each glint eases in and out, a coin at most once each
   0.6 s.
5. **The veil's rain hatch jumped once every 100 s.** Each column's speed is held to a hundredth, so
   it moves a whole number of dashes in the 100 s the phase runs; a check reads the shader's source,
   and the unused `uTime` is gone.
6. **The field was laid out twice on every switch.** `definition()` makes it unlaid and `build()`
   lays it out once. (The render block's own field made again is made the same way.)
7. **No check covered the stops following the voice.** Node: a row's strength and share, the lead's
   1.4 times, the follow at 4 and 1.2; render: each recorded voice's lead stop is handed the widest
   share and reads stronger in its own voice, and the strengths away from the lead are not one.
8. and 19. **The 0.1 ghost was drawn as visibly as the spike's 0.15.** The veil's square-root curve
   gave the strength back. In silence the veil is 0.6 of what the same strength gets in talk: each
   stop 9.0 and 5.9 in dE from a dark and a light grey (12.5 and 8.9 before; the spike's 0.15 ghost
   12.9 to 13.4 and 8.1 to 8.5); a render check bounds it above and below, and `LOOK` is pinned.
9. **The double rainbow was never measured, and its dark band could not show:** at 1.27 times the
   radius the two bands touched or overlapped in every state, and the dark band was a light grey
   over a dark page. The secondary stands where a darker band at least 0.35 of the first's width
   fits (1.31 to 1.45 times), 0.85 as wide, the band between darkening what is behind it; on the
   small page it is left out. Node: the room for the band, the small page; render: the secondary
   drawn, red inside, the band between darker than inside and outside (7.8 and 5.0 in lightness over
   a light grey, 0.0 and -1.5 over a dark one).
10. **The clover's sleep and sway were checked only as numbers, and idle never dozed (20).** Render:
    dozing to awake, drawn bare (no rain, veil, splashes, halos or coins), 29108 pixels change against
    59 in the next 0.2 s; in loud talk 1202 pixels move from frame to frame; with Idle animation it
    is folded 0.00 under a crest and 0.72 behind it. Node: a streak's knock, the spring's damping
    (each swing 0.178 of the last, 0.197 for a damping ratio of 0.25 in continuous time), the
    squall's shiver. With Idle animation the clover starts to fold 1 s behind each shower.
11. **The sun-shower's look was unchecked.** Render: at 1.7 s the stones behind the sun's front are
    2.28 times as bright as those ahead; at 2.2 s the left leg is drawn (55.0 in dE) and the right
    not (1.5), landed at 2.65 s (57.7); Node: the sweep's numbers, the jolt, the coins sinking one by
    one, rolling and leaning toward the camera.
12. **The drawing's own rules were unchecked.** Render: the streaks in the band carry its colours
    (chroma 26.6 with the veil hidden, 1.5 outside); nothing lit above the rain's top; the turf's
    rim feathered (2% covered just inside its outline) and lit by its own light over a light page;
    the band's edges darker than the stops inside them; the supernumeraries at saturation 100; the
    veil ending over the pot's mouth (the heap's coins change by 0.2 in dE with it hidden).
13. **The four-leaf's rim and halo were not measured** (partly true: the halo did make its pixel
    brighter; the rim was invisible to the check). Drawn again with the halos, the coins and the pot hidden,
    the rim's bright gold pixels in a disc of the sprig's size span 26 px (19 on the small page) and the
    halo adds 10.1 to the luminance round it.
14. **Small details passed with no check, and the silence check counted timers.** Each is now checked
    by what it does; half the bead drops picked a plant that had not grown, so a drop now picks a grown
    one (30 a minute that show, 17 before).
15. **Heads seen counted bright pixels that were not heads.** Now the heads that change their place
    when drawn again without them: 0, 36 and 87 at Shamrock density 0, 50 and 100.
16. **The pot's pulses at their limit, the gold's glow unmeasured.** The pulse count is recorded with
    its margin (2 at rises of 0.007 and 0.01, 1 at 0.015); the heap's coins are 1.70 times as bright
    at 2.95 s as at 2.55 s.
17. **The foot's clearance was measured at one point.** Against the pot's drawn lathe, across the
    drift, on both pages: 7.0 and 4.3 px at rest, at least 1.5 and 2.0 at Camera drift 50 (the small
    page's foot moved 0.2 right, from the spike's 0.12, where it sat on the outline and went behind it).
18. A condition that could not fail is gone.
22. The veil's alpha (0.55, about 0.73 at the band's edges) is listed among the departures.
23. EFFECTS.md gives the shower in talk as about 450 to 470 streaks.
24. The changelog scopes the light's pulses to the pot, the bow and the whole picture.
25. **The crown rested at 1.55 in a mic-on silence.** The silent pitch eases to 0.575, the middle
    crown's.
26. **Reader group 15 is used by all three seasonal branches** (partly true: only labels and one
    message). The check now asks that no other effect's readers share the group, so the merge fails
    loudly until the three are renumbered (15, 16 and 17 in merge order, say) with their messages and
    EFFECTS.md's group numbers.
27. Two stale comments now say 4 at Shamrock density 100 and 0.035 and 0.01.

Found on the way: a redraw in place (dt 0) calls the scene's `update()` again, and `pitchAbove`
works its floors' excess out again from floors the frame's first call raised, so the field made
again in the page stopped matching through a voiced run; the render block puts the pitch reader's
state back after each redraw.

### Breaking it on purpose, round 1

In detached worktrees (`.worktrees/shamrocks-brk`, `.worktrees/shamrocks-brk2`), one break at a
time. Node, section 26i: 48 breaks, all caught (the reviewers' N01 to N46 that still apply, and one
for each fix, each undoing it). Render, the scene's block alone: 26 breaks, all caught in the end;
five slipped past the first measures, which were made sharper (in the table):

| Break | Caught by |
|---|---|
| the lead stop no wider or brighter (N01) | the stops on the canvas |
| the stops' strengths not following their rows (N03) | missed at first (the lead's width and boost still read); now also the strengths handed the stops two or more from the lead, which must not be one |
| the ghost's veil heavier, to the power 0.25 (R19) | the ghost as drawn; the drain |
| the ghost drawn at 0.2 while the field says 0.1 (N31) | the ghost as drawn; the drain |
| the secondary never drawn (R02) | the double rainbow |
| no dark band in the shader (R03), or none handed (N22) | the double rainbow |
| the secondary's colours not reversed (R05) | the double rainbow |
| the leaflets never folding (R09) | the clover on the canvas |
| the plants never swaying or knocked (R24) | the clover on the canvas |
| the clover never waking under the idle shower (N15) | idle |
| the sun's sweep never applied (R06) | the sun-shower as drawn |
| the bow whole at once in the shader (R12) | the sun-shower as drawn |
| the streaks never taking the band's colours (R01) | the drawing's rules |
| the rain not faded in (R10) | missed at first: measured above the rain's top, which is the canvas's top; now what is drawn strongly above where 2.8 up falls (6 pixels, 177 under the break) |
| the veil over the pot's mouth (R11) | missed at first: the heap's mean hardly moved; now within 10 px of the mouth's middle (0 pixels change, 32 under the break) |
| no darker edge (R20) | the drawing's rules |
| no supernumeraries (R04) | Rainbow saturation 100's fringes |
| the turf's rim with no light of its own (R17) | the drawing's rules |
| the turf not feathered (R18) | the drawing's rules |
| the four-leaf with no rim and no halo (LK) | the four-leaf; on the small page missed at first (other gold-bright pixels in its box, at Camera drift 100), now read in a disc of the sprig's own size |
| the four-leaf with no rim (R14), or no halo (N34) | the four-leaf |
| wet stones not darker (R07) | the thump (the wall) and the sun-shower as drawn; the heads seen no longer fail with it |
| the gold not lit from within (R13) | the thump (the heap's gold share); the glow measure at first let it through (1.49 against 1.70, with a limit of 1.15), now asks 1.6 |
| the old drain, the foot moved while drawn and the ghost cut (F01) | the sun-shower as drawn (the drain) |

## The second review's round

Independent reviewers examined the build again, a second reviewer confirmed what they found, and
each finding was fixed the same way: a check written or tightened that failed because of it, the
code or the document fixed, the check passing, and the fix broken again in a detached scratch
worktree to see the check catch it (the table below). By number:

1. and 6. **A thump in music cut the secondary bow and the dark band in one frame.** The first
   round's drain took only the bow: in music the secondary and the dark band between the bows stood
   at their music strength (0.31 and 0.90 handed the shader) until 0.6 s, and went in the frame the
   foot moved. The secondary is now drained from its strength at the knock with the bow (the dark
   band follows it), to nothing by 0.55 s, and redrawn with the bow at its music strength. Node: the
   drain check runs in music too, on both pages, and measures the secondary and the dark band
   (falling at most 0.014 and 0.060 a step); render: a thump in music, drawn again without the rain
   frame by frame, the bow, the secondary and the band between thin by at most 0.02, 0.01 and 0.01
   a frame, all gone by 0.55 s.
2. **On the small page the dark band was drawn alone**, a hard-ended dark line just outside the red
   edge, in music and after every thump (the second reviewer: after every thump, clear voice or
   not). It is left out there with the secondary. Node: no dark band handed on the small page;
   render: in music and 3.8 s after a thump the canvas a tenth of the band's width past the red edge
   is 0.4% more covered than 0.3 past it.
3. **At Gold rate 0 each run's glint came on in one step.** It eases in and out over half a second
   (a sine, at most 0.10 a step). The glint check runs two minutes of loud talk at Gold rate 0 on
   both pages.
4. and 11. **At Camera drift 100 the right foot's middle went behind the pot** (partly: about 15% of
   the time on the 1920 and 1440 pages, at most 3.8 px, where the first reviewer said 17.8% and
   4.4 px; the spec listed it under "Left alone", EFFECTS.md gave only the Camera drift 50 figures,
   and no check bounded it). Past Camera drift 50 the foot now stands further right, 0.04 at 100
   (`FOOT_DRIFT`; none at 50 or under, so the default look is unchanged): at the furthest swing of
   every Camera drift up to 100 its middle clears the pot's outline by at least 1.6 px (1.4 on the
   small page), and at 100 it stands 14.0 px off the pot at rest. The check bounds every drift. A
   fixed offset (the reviewer's +0.03) would have moved it at the default too. That it moves at all
   past Camera drift 50 is ours to have done and the owner's to look at in OBS (the second reviewer
   called it a taste call).
5. **The dewbow was centred on `FOOT_R` whatever the page**, 0.2 left of the small page's foot and
   inside its pot. It is centred under the foot as `bowOf` places it (`footX`), on every page and
   drift; a Node check asks that it is under the foot, on its way into the pot too.
7. **The mic going off after a pause snapped the clover shut** (Idle animation on: the doze's wait
   dropped from 6 s to 1 s in one step, and a fold was never eased). The quiet the clover has had
   is carried across the switch, both ways, and no leaflet folds faster than 0.75 a second
   (`FOLD_UP`; the doze's own wave is at most about 0.57): the luck's sprig, let go after a
   sun-shower in silence, had snapped shut by 0.74 in one frame too. A Node check switches the mic
   off after 3 to 8 s of silence at four places in the idle cycle (0.0094 a step at the most, the
   ordinary doze's), back on in silence (the clover stays dozing), and lets the luck go in silence.
8. **The stops' shares were not checked as drawn.** Render: in each recorded voice the band is
   drawn again with only the veil's tint, with the stops' edges as handed and with even ones. Each
   stop's own colour (the even band's at its middle) lies where its middle is handed: 0.5% and 0.7%
   of the band away on the mean, against 3.0% and 3.3% from where an even stop's middle would be.
   The lead stop is drawn over 14.9% and 16.1% of the band (an even share is 12.5%; the second widest
   and the widest), against 10.3% and 12.7% under the other voice.
9. **Small details could be taken out of the drawing with no check failing.** Each is now drawn
   again without it: the splash crowns over the coping while talking (173 pixels change), a heap
   coin's rim glint (a run's at its height: 32 pixels round the coin), the steam as the shower passes
   (1058 pixels from 0.14 to 0.5 over the coping), the veil's rain hatch (drawn without the rain, its
   coverage along the band's middle moves 6.9 of 255 from one pixel to the next past a smooth run).
   The dewbow was effectively invisible, its colour on the beads' highlights only, under a pixel on
   the 1920 page: a twinkling bead by the foot now glints whole in one of the bow's colours, and with
   its 45 plants twinkling, putting the dewbow out changes 15 pixels.
10. **Picture checks on thresholds tuned to one break** (partly). The pool had no measure of its own:
    drawn again without it, 3.8 s after a thump, the heap's coins' colours move 11.5 in dE on the
    mean. So the glow ratio's 1.6 no longer has to catch the pool (it did by 0.01): it sits midway
    between its own break (1.49) and the build (1.70). The glow is also read drawn again with it put
    out, light and all (the heap 1.21 times as bright, the limit 1.1); with only the pot's light left
    it is 1.13, so the glow from within alone is the ratio's to catch. The turf's rim is read
    by its own colour, the coverage taken out, drawn with only the turf, the wall and the pot: 0.98
    and 1.02 of the turf's further in, 0.1 and 0.2 in from the outline (no dark band). The pot's
    pulses sit at two in a second, and the check now says why and asks it: through loud talk they are
    the runs reaching the foot, each 0.35 to 0.37 s after one starts, and runs come at least 0.55 s
    apart; through the thump the two come as the gold spills, and only one counts at rises of 0.015
    (asked). Left as they were: the double rainbow's gap (5.0 against 4) and the ghost over the light
    grey (5.9 against 7): bounds with a reason (a band taken away reads 0 or less; the spike's ghost
    the owner ruled too strong read 8.1 to 8.5), not set between the branch and one break.
12. **The glint check's `lit > 0` could not fail on its own.** It is now the share of the time a coin
    is lit at the most sparkle (8.6%, asked between 4% and 12%).

### Breaking it on purpose, round 2

In detached worktrees (`.worktrees/shamrocks-brk3` and `-brk4`), one break at a time: each fix of
this round undone, and each part of the drawing the review found unchecked broken. Node, section 26i:

| Break | Caught by |
|---|---|
| the secondary and the dark band following their music strength through the squall (fixes 1 and 6 undone) | the drain (they fall 0.31 and 0.90 in one step) |
| the secondary drained but cut in at its music strength at 1.8 s, not eased in with the draw | not caught, and not a defect: the bow's redraw from its left foot reveals the secondary with it (what is drawn is the strength times the draw either way); it is eased in all the same |
| the dark band handed on the small page (fix 2 undone) | the small page |
| the run's glint at Gold rate 0 coming on in one step (fix 3 undone) | the glints (1.00 in a step) |
| the right foot no further right past Camera drift 50 (fix 4 undone) | the bow (-3.8 px at Camera drift 100's furthest swing) |
| the dew centred on `FOOT_R` (fix 5 undone) | the dewbow under the foot (0.24 off at the most) |
| the quiet not carried across the switch (fix 7's first half undone) | the switch (0.0125 a step, `FOLD_UP`'s, against the ordinary doze's 0.0094; the mic back on woke it, 0.00) |
| no `FOLD_UP` (fix 7's second half undone) | the switch (the luck's sprig 0.74 in a step) |
| the treble picking a coin to glint far more often | the glints (lit 13.6% of the time) |

Render, the scene's block alone:

| Break | Caught by |
|---|---|
| the shader ignoring each stop's share, eight even stops (RB1) | the stops as drawn (2.7% and 2.8% of the band from the handed middles, 0.05% from even ones) |
| the dewbow never drawn (RB2) | the small details (0 pixels) |
| the dewbow on the beads' highlights only, as before this round | the small details (4 pixels; 15 as built) |
| the bow's colours never pooled on the coins (RB3) | the sun-shower as drawn (the pool 0.0 in dE; the glow ratio 1.59 too) |
| the steam never drawn (RB4) | the small details (0 pixels over the coping) |
| the splash crowns never drawn (RB5) | the small details (0 pixels) |
| the coins' rim glints never drawn (RB6) | the small details (0 pixels round the coin) |
| the veil with no rain hatch (RB7) | the drawing's rules (0.4 of 255 a pixel; 6.9 as built) |
| the gold never lit from within (round 1's R13) | the thump (the heap's gold share) and the sun-shower as drawn (the glow ratio 1.49); drawn again with the pot's glow put out the heap is still 1.13 times as bright with only the pot's light, so that measure's 1.1 lets it through |
| the turf's rim with no light of its own (round 1's R17) | the drawing's rules (its own colour 0.80 and 0.90 of the turf's further in) |
| the dark band handed on the small page (fix 2 undone) | the small page (8.5% and 8.9% more covered just past the red edge) |
| the secondary following its music strength through the squall (fix 1 undone) | a thump in music (the secondary and the band between fall 0.13 and 0.11 in a frame) |

## Final figures

From the last full runs on the branch (`feat/shamrocks-rainbow`), from the worktree, after the
second review's round:

- `npm run verify`: 2087/2087 (section 26i, St Patrick's Day, 56/56).
- `SB_HTTP_PORT=7576 SB_WS_PORT=8190 npm run verify:render`: 1391/1391. The scene's own
  block run alone, with the suite's setup, was 53/53 (and 52/53 or 51/53 under each break).
- The render block's figures are the spec's ("What had to be better than the spike") and
  docs/EFFECTS.md's ("Measured", "The cost"). With the right foot further right at Camera drift
  100 and no dark band on the small page, the small page's stops (measured at Camera drift 100)
  read at least 33.3 and 23.1 from a dark and a light grey while talking (32.9 and 23.0 before).
- Before the second review's round: `npm run verify` 2085/2085 (section 26i 54/54) and
  `npm run verify:render` 1387/1387; before the first, 2070/2070 (39/39) and 1379/1379.
