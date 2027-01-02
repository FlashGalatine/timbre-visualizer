# Timbre — writing your own effect

Every effect is a self-registering **factory**: one plain `<script>` file that adds an
entry to `VIZ_FACTORIES`. The core (`overlay/core.js`) owns the canvases, the config, the
audio arrays, and the animation loop; a factory only draws.

## The contract

```js
// overlay/factories/my-effect.js
VIZ_FACTORIES['my-effect'] = () => {
  // one-time setup per activation (runs each time the effect is selected)
  return {
    start() {},                 // optional — return false if activation failed
    stop() {},                  // optional — before switching away (free GL resources!)
    draw(now, dt) {             // required — every animation frame; now in ms, dt in seconds
      ctx.clearRect(0, 0, W, H);
      if (!micActive || !frequencies) { /* draw an idle state if cfgIdleAnim */ return; }
      for (let i = 0; i < cfgBars; i++) {
        const v = (TimbreHelix.spread(frequencies, i, cfgBars) / 255) * cfgGain;   // bar i of cfgBars, over all 32 bands; 0..~2
        const [r, g, b] = getColor(now / 1000 * cfgColorSpeed + cfgColorHue + i * 0.2);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(i * (W / cfgBars), H - v * H, W / cfgBars - 2, v * H);
      }
    },
    onResize() {},              // optional — canvas buffer size changed
    onConfig(cfg) {},           // optional — full config object after each apply (one equal to the last is not applied)
  };
};
```

A failed constructor or `start` leaves the selection eligible for retry when the
same settings arrive again. Return `false` from `start` to signal failure. An
omitted method or a normal return with no value succeeds. Make `stop` safe
after partial startup. The core calls it once on a rejected object. If the
factory itself throws, free any resources it allocated before throwing.

Script-scope globals available to factories (from core.js):

| Name | Meaning |
|---|---|
| `ctx`, `canvas2d` | 2D canvas + context (visible for 2D effects) |
| `canvas3d` | WebGL canvas (visible for effects listed in `VIZ_USES_3D`) |
| `W`, `H`, `SCALE` | canvas buffer size + width-based scale factor (1.0 at 260 px wide) |
| `frequencies` | `Uint8Array(32)`: 32 bands from 60 Hz to 12 kHz, low to high, 0–255, or `null` when no mic (below) |
| `slices` | `Uint8Array(32)`: what `frequencies` held before the bands, 32 values 750 Hz apart, 0–255, or `null` when no mic. For the effects tuned on those values only (below) |
| `waveform` | `Uint8Array(64)`: the newest 64 input samples, 0–255 (128 is rest), or `null` |
| `micActive` | mic currently captured |
| `micPeak` | loudest input sample over at least the last two looks (4096 samples at 48 kHz), 0 to 1, before Gain, or `null` when no mic |
| `micBands` | the same sound summed up once per look: `{ bass, mid, treble, rms, centroid, level, beat, beats }`, or `null` when no mic (below) |
| `cfgGain`, `cfgBars`, `cfgBounce`, `cfgColorSpeed`, `cfgColorHue`, `cfgIdleAnim`, `cfgEffectBgOpacity` | normalized global knobs |
| `perViz['my-effect']` | your effect's own knobs |
| `getColor(t)` | palette lookup → `[r,g,b]`, a new array each call |
| `getColorInto(out, t)` | the same colour written into an array of yours, which it returns: no array is made |
| `getColorCss(t)`, `paletteStep(t)`, `PALETTE_RGB`, `PALETTE_CSS` | the palette as a table of 256 colours with ready CSS strings (below) |
| `ema`, `decay`, `chance`, `fadeOrClear` | per-second helpers (below) |
| `THREE` | three.js r160 (vendored) |

**The sound.** `overlay/audio-capture.js` opens the microphone (`{ audio: true }`, or the
device picked in the dock) and looks at it about 30 times a second. Everything it publishes
is before Gain, but for the beat.

Asked for that way, the browser runs its own echo cancellation, noise suppression and
automatic gain on the microphone before the overlay sees it. That is the dock's **Browser
processing** toggle (the top-level setting `micProcessing`), on by default. With it off the
capture asks for the same device with `echoCancellation`, `noiseSuppression` and
`autoGainControl` all `false`: the raw microphone, which is truer to the sound (quiet sounds
are not gated, loud and soft are not evened out) but lets room noise through in quiet
moments, so an effect that sat still in silence may stir. A device that refuses those
constraints (`OverconstrainedError`) is asked for once more without them, and the console
says so; any other failure is `MIC DENIED` and a retry, as before. Changing the setting
closes the session and opens the microphone again (`timbreCapture.setProcessing(on)`, under
the same request counter as a change of device), so `micBands`, its beat count included,
starts afresh. Nothing an effect reads changes shape. An effect tuned with the processing
on reads a little differently with it off: Gain is where the streamer evens that out.

- `frequencies` is 32 **log bands**, each the same musical width (about a quarter of an
  octave): band `k` runs from `60 · 200^(k/32)` Hz to `60 · 200^((k+1)/32)` Hz. The edges,
  in Hz: 60, 71, 84, 99, 116, 137, 162, 191, 226, 266, 314, 371, 438, 516, 609, 719, 849,
  1001, 1182, 1394, 1645, 1942, 2291, 2704, 3191, 3766, 4444, 5244, 6188, 7302, 8617, 10169,
  12000. A voice's pitch is in bands 2 to 8, its vowels in 9 to 24, and "s" and "t" in 25
  to 31.
- A band is folded from a 2048-point analysis (1024 bins, 23.4 Hz apart at 48 kHz; twice as
  many points for each doubling of the sample rate, so a bin stays about 23 Hz). Its value
  is the **mean power** of the bins it overlaps, each counted by the Hz of overlap, in
  decibels, plus 15 dB (`BAND_LIFT_DB`), on the browser's own byte scale (-100 dB is 0, -30 dB
  is 255). The mean, so a wide band at the top reads no louder than a narrow one at the
  bottom when every bin is at the same level. The 15 dB is 10·log10(32): a bin of this
  analysis is 32 times narrower than one of the 64-point analysis it replaced, so a sound
  spread over many bins (a breath, an "s", a hi-hat) would read 15 dB lower in each; with the
  lift it reads what it read before. A single steady tone is not spread, so in the narrow low
  bands it reads up to 15 dB (55 of 255) higher than it used to, and a tone louder than
  about -31 dB of full scale fills its band.
- Each bin is smoothed over time by the analyser, 0.7 a look. A look at the bands sees 43 ms
  of sound, so two looks in a row overlap, a value does not jump with where in a wave the
  look happened to fall, and a sound shorter than 43 ms is spread over that long.
- `slices` is what `frequencies` was before the bands, and it is kept for the effects that
  were tuned on it. Slice `k` is the sound around `750 · k` Hz (at 48 kHz; the sample rate
  divided by 64, at any rate), about 750 Hz to either side: slice 0 is the bottom of the
  spectrum, slice 1 is centred on 750 Hz, slice 31 on 23.25 kHz, and a whole voice is in
  the first six. A look at the slices sees the newest 64 samples (1.3 ms), so a low tone
  reads differently from one look to the next, as it always did. The sampler works the
  slices out itself from those 64 samples, by the arithmetic of the 64-point analysis it
  used to ask the browser for (a Blackman window, the transform, 0.7 smoothing, the same
  byte scale); fed the same recorded sound, the slices and the old values agree to within 1
  of 255 (`npm run verify:render` checks it against a real 64-point `AnalyserNode`).
- **Which one to read.** A new effect, or one being rebuilt, reads `micBands` or the log
  bands. `slices` exists for the effects tuned before this change: 11 scene modules
  (`loudness(slices, band, gain)`) and the
  blob's outline. Each scene moves to the log bands in a change of its own; the chladni
  plate was the first (its tone is weighed over log bands 0 to 11, see its section) and the
  phosphor the second (its ten bands are runs of log bands 4 to 30, see its section). The
  Halloween lanterns, rebuilt from a seasonal 2D effect, hear `micBands` (see their section); the
  Spring cherry tree, the Summer sea, the Autumn ring, the New Year fireworks, the Lunar New Year,
  Valentine's Day, St Patrick's Day, the Easter eggs and Día de Muertos, each rebuilt from another, hear runs of the log bands (see their sections); and
  `npm run verify` lists exactly which files still read `slices`. Do not read `frequencies` by position (`frequencies[3]`): a position is a
  band a quarter of an octave wide, not 750 Hz. To lay bars over the spectrum use
  `TimbreHelix.spread(frequencies, i, count)`: bar `i` of `count` reads the mean of the
  bands from `i × 32 / count` to the next bar's first, so 20 bars cover 60 Hz to 12 kHz
  with no band left out. `npm run verify` fails if an effect file reads `frequencies[`.
- `waveform` is the newest 64 samples, about a thousandth of a second: a fragment of
  one cycle of a voice. Use `micBands.rms` for how loud the input is.
- `micBands` is one object per microphone session, written afresh on every look:

  | Field | Meaning |
  |---|---|
  | `bass` | the mean of bands 0 to 8 (60 Hz to 266 Hz), 0 to 1 |
  | `mid` | the mean of bands 9 to 24 (266 Hz to 3.77 kHz), 0 to 1 |
  | `treble` | the mean of bands 25 to 31 (3.77 kHz to 12 kHz), 0 to 1 |
  | `rms` | the root mean square of the last 2048 input samples, 0 to 1 (a full-scale sine is 0.707) |
  | `centroid` | where the weight of the 32 bands lies, 0 (all in band 0) to 1 (all in band 31); `60 · 200^centroid` is roughly its frequency in Hz. 0 in silence |
  | `level` | one loudness: the larger of 3 × the root mean square of the newest 64 samples and 1.1 × the mean of slices 0 to 5. Times Gain and held to 1, it is the `level` the scene kit hands a scene. It is made the way the kit made its own before the sampler did, so the kit's scenes and their beats are where they were |
  | `beat` | `true` on the one look where `level` × Gain jumps above 1.35 × its recent average + 0.07, at most once every 220 ms |
  | `beats` | how many beats this session has had |

  The beat is the one value that takes Gain into account, because Gain is how the streamer
  says how loud their microphone is. An effect draws faster or slower than the sampler
  looks, so it should not test `beat` every frame (it would take one beat twice at 60 fps
  and could miss one at 20): keep the `beats` you saw last and act when it has moved. The
  scene kit does this for a scene (`audio.beat`).
- **The re-mapped readers.** The effects that read "low", "bass" or "high" off fixed
  positions of the 750 Hz values now take them from the new input, through
  `overlay/helix.js`. `TimbreHelix.heard(which, micBands)` is a weighted sum of `bass`, `mid`
  and `treble`, before Gain and not clamped; the weights (`TimbreHelix.HEARD`) were fitted on
  recorded sound (a voice at 150 Hz and one at 220 Hz, a kick with a hi-hat, a band) so that
  each lands within a tenth of its old level, in the mean, on every one of them:

  | `which` | Stands in for | bass, mid, treble | Read by |
  |---|---|---|---|
  | `low` | the mean of values 0-1 × 1.3 | 1.22, 0.74, 0 | `levels()`: dna, comet, fireflies, pulse-rings, orbit, black-hole, blob, owl, television |
  | `high` | the mean of values 2-10 × 3 | 0, 0.96, 1.44 | `levels()` |
  | `bass` | the mean of values 0-3 | 0.47, 0.42, 0.56 | galaxy-ripple, matrix, peaks-mirror, winter-aurora, the flag, sunburst |
  | `all` | the mean of all 32 values | 0.13, 0.03, 0.89 | matrix, tunnel, vaporwave |

  The "high" of winter-aurora and the flag (values 8-31 × 3) is the mean of log bands 29 to
  31 (7.3 to 12 kHz) × 3, and the sunburst's (values 5-14 × 2.5) the mean of bands 24 to 30
  (3.2 to 10.2 kHz) × 2.38: `TimbreHelix.bandMean(frequencies, from, to)`. The bar and
  spectrum effects (visualizer, peak-hold, sine-bars, ring-bars, spectrogram, tunnel,
  peaks-mirror, mountains-2d, vaporwave) read the log bands through `spread`, each times a
  `LOG_GAIN` of its own, fitted so that the recorded 150 Hz voice gives the light the old
  values gave; their shape is different on purpose. `tools/compare-input.mjs` (README,
  "Verification") measures all of this against any earlier build.
- Beside a cached `core.js` from before `micBands` or `slices`, the sampler publishes the
  rest and not those; beside a cached `audio-capture.js` from before them, `micBands` and
  `slices` stay `null`, the scene kit works its level out from `waveform` and `frequencies`
  as it used to, and an effect that reads `slices` or `micBands` hears nothing until the
  source is refreshed. An effect that reads `micBands` must allow for `null`.

**The palette table.** An effect that paints many things a frame should not build a colour
array and an `rgb(...)` string for each. `getColorCss(t)` returns a ready string for the
palette colour nearest `t`, from a table of 256 colours spaced evenly round the palette;
`paletteStep(t)` is that entry's index (0 to 255) and `PALETTE_RGB[i * 3]` onward its three
numbers. A table colour is within 3 of 255 on any channel of the exact `getColor(t)`. For
the exact colour without the array, hand `getColorInto` an array you keep. The table is
rebuilt whenever the palette changes, which only `setPalette(colours)` does.

**Per-second helpers.** `ema(current, target, rate, dt)` moves a value toward a target and
`decay(current, rate, dt)` lets it die away, at `rate` per second; they are the scene kit's
`follow` and `fall`. `chance(perSecond, dt)` is the chance that something which happens
`perSecond` times a second on average happens in this frame: `if (Math.random() <
chance(2, dt))`. `fadeOrClear(alpha, dt)` fades what is on the 2D canvas toward nothing,
where `alpha` is the share a 60 fps frame takes off (multiply your own strength by
`cfgEffectBgOpacity`, as the trail effects do); with nothing to fade by (Trail veil 0) it
clears the canvas instead, so nothing smears for ever. All four give the same result over a
second at any frame rate.

**Painting over a trail.** `fadeOrClear` makes a trail last as long in seconds at any frame
rate. What is painted over it every frame must then be scaled too, or a line that stands
still is brighter the more frames there are. `fadeOrClear` returns the share it took off;
the five effects that repaint their lines over a trail (`mountains-2d`, `peaks-mirror`,
`galaxy-ripple`, `tunnel`, and `vaporwave` with its backdrop off) each hold the same small
`trailAlpha(alpha, veil, share)`, which gives the alpha to paint with: `alpha` itself at
60 fps and when the canvas was cleared, less in a shorter frame, more in a longer one.
`npm run verify` holds the five copies to the same words. Matrix paints its glyphs solid
and needs none.

**What you keep on the canvas stays.** The core sets the canvas height only when it changes,
and a config equal to the one in force is not applied at all (no `onConfig`, no `onResize`),
so a history or a trail kept on the canvas survives every config that does not resize it.
When the effect changes, the 2D canvas is cleared and its context put back as new before the
next effect starts.

Multiply pixel-tuned constants by `SCALE` so the 300×220, 1440×1080 and 1920×1080 layouts all
look right. `SCALE` is 1.0 / 4.8 / 4.8 on those pages — the 16:9 page pins it to the 4:3 value
(its canvas is the same 624px tall, only wider), so size things off `SCALE`, not off `W`, and
let horizontal layouts (bars, columns, scrolling scenes) fill `W` naturally.

## Registration (3 edits)

1. Drop the file in `overlay/factories/my-effect.js`.
2. `shared/viz-config.js`: add `'my-effect'` to `ACTIVE_VIZ_NAMES` (an effect that renders
   WebGL is a kit scene, registered as below); add a
   `DEFAULT_PER_VIZ['my-effect'] = { myKnob: 50 }` entry if it
   has knobs — the control panel generates sliders from it automatically (numeric knobs
   are 0–100 unless overridden in `PER_VIZ_MAX`).
3. Add the `<script src="factories/my-effect.js">` tag to all three overlay HTML pages.

`npm run verify` fails if a name/factory-file/defaults entry is missing — run it.

## Kit scenes (floating 3D)

A kit scene is a lit 3D set that floats over the stream with no backdrop. It is written
against the **scene kit** (`overlay/scene-kit.js`, plus the shared geometry in
`overlay/scene-parts.js`), which owns everything that is easy to get wrong: the one shared
WebGL renderer, the camera and framing, the Scene placement sliders, the afterglow, shadows
and disposal. A scene only builds objects and animates them. `thanksgiving-harvest` was the
first; `winter-aurora` is the second and the one to copy. The five flag effects are one
scene with five pictures; see "The flag" below.

### The factory

A scene is a function that returns a fresh scene definition; `TimbreScene.factory` turns it
into the effect factory:

```js
VIZ_FACTORIES['my-scene'] = TimbreScene.factory(function () {
  // the scene's own state lives here: this function runs each time the effect starts
  return {
    frame: { width: 6.8, height: 3.1, center: [-0.4, 0.75, 0.3] }, // the box that must always fit
    fov: 30,               // vertical field of view, degrees
    pitch: 14,             // camera elevation above the centre, degrees
    groundColor: 0x7a6f66, // optional: the invisible ground that catches practical light
    cooling: [Infinity, 0.098, 0.035], // optional: how the afterglow cools (see the rules)
    build(k) {},           // once: create objects, add them to k.scene
    update(k, audio, now, dt) {},  // every frame, before drawing
    debug() { return {}; },        // optional: state for tests / DevTools
  };
});
```

The factory's `start` calls `TimbreScene.create(definition())`, `stop` disposes the scene,
and `onResize` and `draw` pass through. `create` returns `null` when three.js or WebGL is
missing, or when `build()` throws (the error goes to the console and whatever `build` had
made is freed). A wrapper reports this by returning `false` so the core can fall back.
`dispose()` frees everything the scene
made and puts the WebGL context back to its defaults, so the next effect starts clean.
(`thanksgiving-harvest` writes the same wrapper out by hand.)

### The `k` context (passed to `build` and `update`)

| Name | Meaning |
|---|---|
| `k.THREE` | three.js r160 |
| `k.scene` | the `THREE.Scene` to add objects to |
| `k.camera` | the camera; the kit places it when the scene is created and again after every `update`, so don't move it. In `update` it is where the last frame left it |
| `k.orbit` | radians; set it in `update` to swing the camera around the frame centre |
| `k.keep(obj)` | register a geometry, material or texture for disposal; returns `obj` |
| `k.practical(light)` | mark a light as a *practical* (see below); returns the light |
| `k.addLight(material)` | make a material add light without adding alpha; also sets `transparent = true` and `depthWrite = false`; returns the same material |
| `k.glowTexture(r, g, b)` | a soft round glow texture (0-255 channels), already kept |

`audio` in `update` is already smoothed, and every field but `beat` is 0 to 1:

| Field | Meaning |
|---|---|
| `level` | the raw mic loudness (Gain applied) |
| `flame` | fast attack, slow release: for anything that should flicker |
| `slow` | a slow average of the level: for ambient drift |
| `kick` | 1 on a beat, then decays quickly |
| `burst` | builds on beats, decays over a few seconds |
| `beat` | `true` on the one step a beat fires |

With no mic the level is a slow swell when **Idle animation** is on, otherwise silence.

For a value of the scene's own, `TimbreScene.follow(current, target, rate, dt)` moves it
toward a target and `TimbreScene.fall(current, rate, dt)` lets it die away, both at `rate`
per second whatever the frame rate. They are what the fields above are made with.

For something that should travel (a gust along a flag, a pulse along a beam), keep a history
of a level: `TimbreScene.createHistory(size, hz)` gives `{ step(level, dt), byAge,
heard(seconds) }`. Call `step` once a frame. `byAge[0]` is the level now and `byAge[i]` the
level `i` samples ago (`hz` samples a second); `heard(seconds)` reads it at any age, held at
both ends. It glides between samples and writes each sample at its own moment, so what it
drives travels at the same speed at any frame rate.

For time in a shader, hand it a phase, never seconds that only grow. A shader's float has 32
bits: after 9 hours of seconds it steps 4 ms at a time, after 36 hours 16 ms, and what it
moves judders. `TimbreScene.phase(seconds, period)` wraps seconds into `0 <= phase <
period` (below one period it is the seconds themselves, to the bit). Choose the period at
which everything the shader makes of the time has come round: `sin(rate * t)` comes round
every `2π / rate`, and several together at the first time that is a whole number of turns
for each (rates of 1.7, 1 and 1.3 come round every 20π). Then the wrap cannot be seen.
`TimbreScene.createClock()` gives a clock of the scene's own, kept as a JavaScript number:
`step(dt)` adds a frame (call it only while the scene is live, if it should stand still
otherwise), `seconds` reads it, `phase(period, rate)` is the phase of `seconds * rate`.
Something that never comes round (a noise) cannot be wrapped unseen. Draw it a second time
at `phase - period`, which is where the next period starts, and mix the two by
`TimbreScene.dissolve(seconds, period, lead)`: 0 until `lead` seconds before the wrap, then
a smooth rise to 1 at the wrap. Winter Aurora does this for its rays; School of Fish and
Sunburst need only the phase.

### The rules

- **A scene is the kit's factory, and makes no renderer.** Register it with
  `TimbreScene.factory`. Never create a `WebGLRenderer` or ask a canvas for a WebGL
  context: every scene draws through the kit's one renderer, and that is what keeps GPU
  memory from growing as effects are switched. `npm run verify` fails if any file under
  `overlay/` but `scene-kit.js` does either, or if `VIZ_USES_3D` and `VIZ_SCENES` do not
  hold the same names. `npm run verify:render` selects every scene in `VIZ_SCENES` twice
  and fails if its count of geometries, textures or shader programs grew ("re-selecting
  <name> does not grow GPU resources"); a new scene is covered without a new check.
- **Only solid objects may darken the stream.** Light is written with alpha 0, so it adds
  to whatever is behind the overlay in OBS and never greys it. Never use three's stock
  `AdditiveBlending` for light, glows or sprites; wrap their material in `k.addLight()`.
- **Light goes through the kit.** A light whose glow should land on the ground is marked
  with `k.practical(light)` (a candle's point light, say). Other lights light the solids
  only. Shadow-casting lights are the most expensive thing in a scene; keep their shadow
  maps small.
- **Everything is per second.** Speeds, decays and probabilities are computed from `dt`
  (`x += speed * dt`, `v *= Math.exp(-rate * dt)`), never per frame, so a scene looks the
  same at 30 and 60 fps. A random part that must not speed up with the frame rate is
  redrawn at a fixed rate, not on every call. Something that fires on a peak or a beat
  has its wait before it may fire again counted in seconds too. Prove it with a render
  check that feeds the scene the same sound at two frame rates and compares what it
  reports through `debug()`. Every scene has such checks (search the suite for "30 and 60
  fps" and "30 frames a second").
- **A shader gets a phase, not the time.** Time handed to a shader comes through
  `TimbreScene.phase()` or a `createClock()` (above), wrapped where the shader's waves come
  round, so its float stays small on a source left open for days. Never hand a shader
  `now / 1000` or a clock that only grows.
- **Size the scene in the frame, not in pixels.** `frame` is the box (in scene units) that
  must fit the canvas at Size 100%, in any canvas shape: the kit picks the camera distance
  from it and the canvas aspect. Design for the frame; the 300x220, 4:3 and 16:9 pages all
  show it whole.
- **Own what you create.** `dispose()` frees every geometry, material and texture it can
  reach from the objects in `k.scene` (a texture is found as a property of a material or as
  the value of one of its uniforms), along with lights and instanced meshes. Anything it
  cannot reach that way goes through `k.keep()`: something not attached to the scene, or a
  texture held somewhere else (a `customDepthMaterial`, a uniform holding an array of
  textures, `scene.background`, a `SpotLight`'s `map`). Passing everything through
  `k.keep()` is still the habit to keep.
- **A shadow ignores its caster's texture** unless the material cuts holes with it
  (`alphaTest` above 0). three.js would otherwise leave the texture on its shared shadow
  materials and upload it again in the next scene, where nothing frees it. The kit does
  this through each object's `onBeforeShadow`; if an object has one of its own, it still
  runs, after the kit's.
- **The afterglow cools the way the scene says.** `cooling` is three extra fade times in
  seconds, for red, green and blue, on top of the afterglow time; `Infinity` adds none. The
  default, `[Infinity, 0.098, 0.035]`, lets green and blue go first, so fading candlelight
  turns warm. Winter Aurora uses `[0.05, Infinity, 0.25]` so trailing light stays green.
- **Rendering is the kit's.** The kit draws solids and light into a half-float target,
  folds in the previous frame so light lingers, tone-maps, and writes the canvas. The
  afterglow length follows the global **Trail veil** setting. Don't render, clear or resize
  anything yourself.
- **Nothing builds up.** The kit draws the scene afresh every frame. The one thing carried
  from frame to frame is the kit's afterglow, which fades. A scene keeps no picture of its
  own (no 2D canvas it paints over and over, no render target it never clears), so nothing
  can pile up to solid over a long stream.
- **Make it once, in `build`.** Geometries, materials, textures, gradients, tables and
  arrays are made in `build` (or when a setting that sizes them changes) and written into
  in `update`. Nothing that could be made once is made every frame. Each scene has a cost
  check in `npm run verify:render` that it must stay under: `draw()` averaged over many
  frames, a few milliseconds of script time (search the suite for "draw() averages
  under"). Give a new scene one, taken at the settings where it does the most work.
- **Every setting changes the picture.** Give each key the scene lists in
  `DEFAULT_PER_VIZ` a render check that shows the picture, or the state `debug()`
  reports, differs between two values of it.
- **Read the sound in one place.** The kit hands `update` the level and the beat
  (`audio`, above); both come from the sampler's `micBands` (its `level` times Gain, and
  its count of beats). A new scene that wants more reads `micBands.bass`, `mid` and
  `treble`, or the log bands in `frequencies`, through one small function of its own
  module. The scenes built before the log bands read `slices` that way, as
  `loudness(bins, band, gain)` in `overlay/rose.js` does: wherever the notes on a scene
  below say "bins" or "the eight lowest bins", they mean the slices. The chladni plate
  and the phosphor read the log bands that way (`loudness(frequencies, band, gain)`). Do not paste the
  `bandAverage` helper of the older 2D effects into a scene.

### Scene placement

Every kit scene gets the **Scene placement** group in the control panel: Left-right and
Up-down (-100 to 100, percent of the half frame) and Size % (40 to 200). They are the
`placement` object in the config (`PLACEMENT_RANGES` in `shared/viz-config.js` is the
schema) and apply live through the camera, without rebuilding the scene.

### Registering a scene

The same three edits as any effect (above), plus the id in two more lists in
`shared/viz-config.js`:

1. Add the id to `VIZ_SCENES`, the list of kit scenes (it shows the Scene placement
   group for the effect), and to `VIZ_USES_3D`, the list of every WebGL effect (it shows
   the WebGL canvas). The two lists must hold the same names. `ACTIVE_VIZ_NAMES` and
   `DEFAULT_PER_VIZ` work as usual.
2. Add the scene's `<script>` tag to all three overlay pages, after `scene-kit.js` and
   `scene-parts.js`, which the pages already load before the factories.

If an id no longer says what the effect is, give it a display name in `VIZ_LABELS`
(`shared/viz-config.js`): the control panel lists the effect by that name. The id stays, so
saved configs and Streamer.bot actions keep working.

For tests, `TimbreScene.testLevel = 0.8` replaces the mic level (`null` restores it),
`TimbreScene.testClock = 129600` starts the next `createClock()` that many seconds on
(`null` restores it), and `TimbreScene.debug()` returns the live scene's render scale, GPU
resource counts, the camera's position and its own `debug()` state.

## Afterglow (bar and wave effects)

Six 2D effects (`visualizer`, `peak-hold`, `ring-bars`, `sine-bars`, `waveform`,
`ring-waveform`) leave a fading trace of what they just drew. The length is the
**Afterglow** setting, `cfgAfterglow` in seconds (0 to 4, default 1.6; 0 is off).
`overlay/afterglow.js` sets one global, `TimbreGlow`. It holds the arithmetic plus two
small canvas helpers (`trace`, `glowLine`) that draw only on the context they are handed:
the effect decides what to draw, `TimbreGlow` says what to remember and how strongly.

### What `TimbreGlow` offers

| Name | Meaning |
|---|---|
| `fade(ageSec, T)` | a ghost's strength, 0 to 1: full for the first 15% of `T`, then eased down to 0 at `T` |
| `createBarGhosts()` | per-bar memory of recent peaks. `sync(key)`, then `step(i, height, now, T, record)` returns the strips (`{ lo, hi, strength }`, nearest the live bar first) to draw above bar `i` |
| `createEchoes()` | frozen copies of a wave's loudest moments. `sync(key)`, then `step(loudness, now, dt, T, record, snapshot)` returns `{ shape, strength, born }` for each live echo; `snapshot()` is called to capture the wave. Never more than `MAX_ECHOES` (6) are alive, even if `T` is raised |
| `trace(ctx, xs, ys, closed)` | adds a smooth curve that follows the points to the current path, rounding each one: it passes through the midpoints between neighbours, and an open curve starts and ends on its end points (it does not begin or stroke the path) |
| `glowLine(ctx, addPath, { width, stroke, glowColor, blur })` | the live wave line: a glowing stroke with a thin white core, drawn from the path `addPath` adds |
| `BAR`, `BAR_TIP`, `ECHO`, `ECHO_FILL` | alpha ceilings (0.42, 0.63, 0.6, 0.07); multiply each by the ghost's `strength` |

### The rules

- **Ghosts go behind.** Draw them before the live shape, so the live shape looks the same
  with the afterglow on or off.
- **Redraw, don't fade.** Ghosts are redrawn every frame from remembered values. Never
  fade the previous frame's pixels.
- **Time comes from `now` and `dt`.** Never count frames, so the effect looks the same at
  30 and 60 fps.
- **Call `sync` at draw time.** Pass a key made of whatever should start the memory afresh
  (for example `` `${bars}:${W}:${H}` ``). A key that changes clears the ghosts; the same
  key keeps them, so a config push does not wipe them.
- **Never reset in `onResize`.** A resize that leaves the key unchanged keeps the ghosts.
- **No new ghosts while the mic is off.** Pass `record` as true only while there is live
  audio (the factories use `micActive` plus a check that the audio array exists); ghosts
  already alive keep fading.
- **The live drawing is unchanged.** Afterglow 0 must look exactly like the effect without
  any ghosts.

### Adding an effect

Add its id to `VIZ_AFTERGLOW` in `shared/viz-config.js`: that shows the Afterglow slider in
the control panel for the effect. Load `afterglow.js` before the factories (all three
overlay pages already do). Then read `cfgAfterglow` in `draw`, keep one `createBarGhosts()`
or `createEchoes()` per activation, and follow the rules above. `npm run verify:render` has
a set of checks every afterglow effect should pass, and a speed check (under 0.5 ms a
draw); add the new id to the `glowChecks` calls there. The speed check picks it up from
`VIZ_AFTERGLOW`.

## Helix arithmetic (`TimbreHelix`)

`overlay/helix.js` holds the plain numbers behind the DNA effect as `globalThis.TimbreHelix`;
the effect in `factories/dna.js` cuts and draws, nothing in `helix.js` draws. It offers:

- `threshold(sensitivity)`: the peak a shatter needs, from Shatter Sensitivity (0 never shatters).
- `peakOf(samples)`, `levels(frequencies, waveform, gain)`: the loudness, low and high levels (0 to 1).
  `frequencies` is the 32 log bands; low and high are `heard('low', …)` and `heard('high', …)` of their
  three wide bands, times Gain, held to 1.
- `wide(bands)`, `heard(which, bands)`, `HEARD`, `bandMean(values, from, to)`, `spreadRange(i, count, n)`,
  `spread(values, i, count)`: the re-mapped readers and the bar spread ("The sound", above).
- `twist(loud)`, `radius(level)`, `follow(current, target, dt, tau)`: turn speed, strand radius and
  frame-rate-independent smoothing.
- `returnShare(u, lag)`: the return curve (share of the way home, and heat).
- `rng(seed)`: a seedable random source; `window.__dnaSeed` makes the effect use it.
- `createShatter({ random, aim })`: the whole / pieces / returning state machine with the motion of the
  pieces, driven by `step({ now, dt, ... })`; all timing comes from `now` and `dt`. `aim` is
  optional: `aim(x, y, W, H, scale, random)` returns the angle a blast pushes the piece at
  `(x, y)`. Without it a blast pushes away from the frame's long axis, as the helix needs; Pulse
  Rings aims every chunk away from the middle of the frame. A jostle is random either way.
- `RETURN_S`, `HANDOVER_U`, `MIN_CALM_S`, `REARM_S`, `JOSTLE_GAP_S`, `GAP_MS`: its timing constants.

It must stay loadable under Node (a classic script that only assigns `globalThis.TimbreHelix`; no
`document`, `window`, `ctx` or core.js globals), because `npm run verify` imports it.

## Comet flight (`TimbreComet`)

`overlay/comet-flight.js` holds the plain numbers behind the Comet effect as
`globalThis.TimbreComet`; the effect in `factories/comet.js` reads the sound and draws, nothing
in `comet-flight.js` draws. Comet takes its sound levels, smoothing, peak threshold and random
source from `TimbreHelix`, so it hears what DNA hears. It offers:

- `at(theta, reach, lean, W, H, scale)`, `lean(clock)`: the looping path the head flies, and its
  slow reshaping.
- `speed(loud, flash)`, `reach(loud)`, `tailLength(trail, loud, scale)`, `radius(a, loudNow,
  loudThen, z, scale)`, `alpha(a, loudNow, loudThen)`: how the voice sets the flight and the tail.
- `capBulges(radii)`: trims each half-width (tip first, head last) to at most `BULGE` (1.25)
  times the narrowest one nearer the head, so a loud stretch of tail bulges gently.
- `createTrail({ step, keep })` and `fly(trail, { ... })`: the tail's memory of where the head has
  been and how loud the voice was there. `fly` cuts each frame's movement into sub-steps, so the
  remembered path is the same smooth curve at any frame rate.
- `createFlare()`: the gate that decides when a peak flares the head, driven by
  `step({ dt, live, peak, threshold })`.
- `step(scale)`, `keep(scale)`, `MARGIN`, `REACH_MIN`, `LEAN_MAX`, `REARM_S`, `BULGE`: its sizes and constants.

`window.__cometSeed` seeds the effect's sparks. Like `helix.js`, the file must stay loadable under
Node, because `npm run verify` imports it.

## Fireflies swarm (`TimbreSwarm`)

`overlay/fireflies-swarm.js` holds the swarm behind the Fireflies effect as
`globalThis.TimbreSwarm`; the effect in `factories/fireflies.js` reads the sound and draws,
nothing in `fireflies-swarm.js` draws. It offers:

- `count(density)`: how many fireflies a Density of 0 to 100 gives (10 to 60).
- `createSwarm({ random })`: the swarm, driven by
  `step({ dt, live, loud, peak, threshold, density, W, H, scale })`, which returns `'startle'` on
  the frame a peak startles it. It exposes `flies` (each with its place, depth `z`, brightness
  `env`, fade `born`, palette offset `col` and recent places `hist`), `waves`, `flashes`,
  `startles`, its smoothed `loud`, `fast` and `sync` levels, and its `clock`.
- `MARGIN`, `TRAIL_S`, `REARM_S`, `PUSH`, `MAX_WAVES`: its sizes and constants.

All its timing comes from `dt` and all its randomness from the `random` it is given;
`window.__firefliesSeed` seeds the effect. Like `helix.js`, the file must stay loadable under
Node, because `npm run verify` imports it.

**Glow Boost** runs from 0 to 100 and defaults to 0. On a small OBS source, raise
it to keep the dots visible after scaling and chroma keying. The dots grow with
the bass and the flashes brighten. Density, flight and startle sensitivity stay
the same.

To set this for one browser source, append `&fireflies.glowBoost=80` to a URL that
already has a query, or `?fireflies.glowBoost=80` to one without a query. The source
still follows the effect picker. The URL overrides the dock's Glow Boost value for
every scene that reuses this source. Remove the parameter to follow the dock again.

## Planets (`TimbrePlanets`)

`overlay/planets.js` holds what the ringed-planet Pulse Rings and the other planet effects share,
as `globalThis.TimbrePlanets`. The effects in `factories/` read the sound and draw. It offers:

- `place(a, th, k, roll)`, `reach(k, roll)`, `fit(W, H, edge, k, roll)`: a point on a circle seen
  tilted (flattened to `k` of its width) and leaning by `roll`, with `z` saying which half is
  nearer; how far such a circle reaches; and the largest one that fits a frame.
- `createEcho(span)`: a memory of a level; `note(t, v)` records it and `heard(t, delay)` is what
  it was `delay` seconds ago.
- `createRings()`: the ring disc, driven by `step({ dt, level, flow, blastAgo, refillAgo })`. Its
  `bands` each give `u` (0 inner edge to 1 outer), `radius` (in planet radii), `level`, `lift`,
  `show` and `shock`. `blastAgo` starts a blast that thins the rings from the inside out and
  `refillAgo` starts them filling back in; each is how long before the end of that step it
  happened. `reset()` puts the rings back whole at once. `ringRest(u)`, `outer(flow)` and
  `gain(sensitivity)` are its rules.
- `crack(R, pieces, random)`: cuts a planet's disc into convex chunks that tile it exactly.
- `createSystem({ random })`: the sun-and-planets system behind Orbit, driven by
  `step({ dt, live, loud, peak, threshold, count, W, H, scale })`, which returns `'flare'` on the
  frame a peak flares the sun. It exposes `planets` (each with its orbit `a`, `k`, `roll`, its
  angle `th`, its place `x`, `y` as an offset from the sun, `z` and `depth` (which half of its orbit
  it is on, and how near it really is), drawn radius `r`, turning
  `w`, fade `born`, `leaving`, and its looks), `speed`, `loud`, `fast`, `flare`, `flares`,
  `sinceFlare`, `aMax` and `aMin`. `planetCount(setting)` is how many a Planets setting gives.
- `rgba`, `whiten`, `shade`: colour helpers.
- `bodyFill(ctx, R, c, lx, ly, lit)` returns the fill of a lit sphere, and
  `paintBands(ctx, R, c, k, list, lit)` paints its cloud bands. Both work on the context they are
  handed.
- `TILT`, `ROLL`, `INNER`, `OUTER`, `BANDS`, `TRAVEL_S`, `GHOST`, `PIECES`, `SUN_R`, `ORBIT_K`,
  `ORBIT_ROLL`: its constants.

All its timing comes from `dt` and all its randomness from the `random` it is given;
`window.__pulseRingsSeed` seeds Pulse Rings and `window.__orbitSeed` Orbit. Like `helix.js`, the file must stay loadable under
Node, because `npm run verify` imports it.

## Infall (`TimbreInfall`)

`overlay/infall.js` holds what falls into the Black Hole effect as `globalThis.TimbreInfall`;
the effect in `factories/black-hole.js` reads the sound and draws, nothing in `infall.js` draws.
It offers:

- `most(density)` and `rate(density)`: the most things there can be at once for a Density of 0
  to 100 (30 to 100), and how often they arrive as a multiple (0.4 to 1.6).
- `createInfall({ random })`: everything that is falling, driven by
  `step({ dt, live, loud, peak, threshold, density, W, H, scale })`, which returns `'gulp'` on the
  frame a peak makes the hole gulp. It exposes `things` (each with its `kind`, its distance `r`
  and angle `th`, its place `x`, `y` as an offset from the hole, depth `z`, `near`, fade `born`,
  `size`, palette offset `col` and the recent places `hist` its trail is drawn from; a swallowed
  thing stays listed with `sunk` set while its trail drains, `fade` falling to 0), `eaten`,
  `gulps`, `pull`, `feed`, `gulp`, `jet`, `spin`, `sinceGulp`, `loud`, `fast` and `clock`.
- `HOLE_R`, `END`, `TRAIL`, `NOTE_S`: its sizes and constants.

All its timing comes from `dt` and all its randomness from the `random` it is given;
`window.__blackHoleSeed` seeds the effect. It uses `TimbrePlanets.place` and `reach`, so
`planets.js` must be loaded before it. Like `helix.js`, the file must stay loadable under Node,
because `npm run verify` imports it.

## Characters (`TimbreCharacters`)

`overlay/characters.js` holds what the character effects share, and each character's pose, as
`globalThis.TimbreCharacters`. The effects in `factories/` read the sound, step a pose and draw.
It offers:

- `createEars()`: how a character hears, driven by `step({ dt, live, idle, loud, low, high })`.
  It keeps `loud` (slow) and `fast`, `low` and `high`, `rise` (a syllable starting), `lean` (-1
  the low end winning, 1 the high end), `happy` and `clock`, and two weights that ease over
  0.3 s: `awake` (the mic or the idle animation is on; a character's own small movements are
  scaled by it) and `rest` (mic off with the idle animation on: its idle breathing).
- `createSpring(hz, damping)`: the bounce, driven by `step(dt, force)` and solved exactly for
  each step, so it is in the same place at any frame rate; `x`, `v` and `reset()`. `hz` must be
  above 0 and `damping` from 0 to below 1; anything else throws a `RangeError`.
- `blink(clock, every, offset)`: 0 open to 1 shut. `bounce(setting)`: the Bounce setting as a
  strength (1 at 50). `mouth(fast)`: how far the mouth is open.
- `createBlob()`: the Blob's pose, driven by
  `step({ dt, live, level, bins, gain, bounce, idle, W, H, scale })`. It holds `radius`, `lift`
  (how far above its resting place it is drawn), `stretch`, `shrink`, `held` (the frame is
  holding it back), `cy`, its outline `px` / `py` (offsets from the middle of the frame),
  `bulge`, `look`, `blink` and its `ears`.
- `createOwl()`: the Owl's pose, driven by `step({ dt, live, level, bounce, idle, W, H, scale })`.
  It holds `k` (px for one unit of the owl's drawing), `cy`, `lift`, `shrink`, `held`, `tilt`,
  `flap` and `wing`, `open` (its beak), `look`, `blink`, `sing`, its `notes` (each
  `{ x, y, a, hue }`) and its `ears`. `OWL_UP` (48) and `OWL_BELOW` (41.5) are how far it
  reaches above and below its middle however it leans, in those units; it is fitted to the
  frame by them.
- `createTelevision()`: the Television's pose, driven by the same `step({ ... })` as the Owl's. It
  holds `k`, `cy` (with its hover in it), `lift`, `shrink`, `held`, `tilt`, `wag` (its antennae),
  `dials` (`[low, high]`), `speaker`, `roll` (the band on its screen), `snow` (which picture of
  static shows: a count that goes up 20 times a second), `asleep` (the mic is off), `open` and
  `smile` (its mouth), `look`, `blink` and its `ears`. `TV_UP` (56) and `TV_BELOW` (40) are its
  reach, in its own units. Its hover, band and static stop when the mic and the idle animation
  are both off.
- `paintFace(ctx, x, y, u, f)` and `glowBehind(ctx, x, y, r, c, a)`: the shared face (or, with
  `eyesOnly`, just its eyes) and the glow behind a character. These two draw, on the context
  they are handed.

All its timing comes from `dt`. The only randomness is the Television's static, which
`factories/television.js` draws: the pose says which picture shows (`snow`), and
`window.__televisionSeed` seeds the pictures. It uses `TimbrePlanets`' colour helpers when it paints, so
`planets.js` must be loaded before it. Like `helix.js`, the file must stay loadable under Node,
because `npm run verify` imports it.

## The flag (`TimbreFlag`)

`overlay/flag.js` is what the four Pride flags and the Fourth of July flag share, as
`globalThis.TimbreFlag`: the flags themselves, the arithmetic that moves the cloth, and the
kit scene. Each of the five effect files in `factories/` is one line,
`VIZ_FACTORIES[id] = TimbreScene.factory(() => TimbreFlag.definition(id))`. It offers:

- **The flags.** `FLAGS[id]` is `{ aspect, stripes, stripes8?, canton?, hearts?, sparks? }`.
  A stripe is `[red, green, blue, share of the height]`, top to bottom. `stripesOf(spec,
  eight)` is the list in use; `starPoints()` is the fifty stars as fractions of the union.
  `paint(ctx, w, h, spec, eight)` draws a flag on the canvas context it is handed, and
  `paintStars(ctx, w, h, spec)` draws the stars alone, white on black.
- **The voice, remembered.** `createHistory()` gives `{ step(level, dt), byAge }`: 16 samples,
  16 a second, index 0 is now. It glides between samples and writes each sample at its own
  moment, so a gust travels at the same speed at any frame rate. `gusts(byAge, out)` spreads
  it along the cloth, smoothed, from the pole (now) to the free end (the oldest).
- **Lift and droop.** `lift(wind)` says how far the wind lifts the flag (0.1 hangs, 1 flies
  straight out). `droop(fly, length)` says how far below level the cloth runs, limited so the
  longest flag stays clear of the ground when it hangs.
- **The cloth.** `shape(out, p)` writes the cloth's points for
  `p = { length, fly, droop, phase, t, gust, low, high, kick }`: rows top to bottom, columns
  from the pole to the free end, origin at the top corner by the pole. The cloth keeps its
  length, so a ripple shortens its reach instead of stretching it; it keeps its height to
  within 2%; and the edge at the pole never moves. `measure(positions)` reads off the free
  end's corner, the lowest point and the deepest ripple.
- **The scene.** `definition(id)` returns the kit scene definition: the pole and base, the
  lamp, the cloth, and the hearts or the fireworks.

To add a flag: an entry in `FLAGS`, a one-line factory file, and the usual registration as a
kit scene. A flag with `hearts` sheds hearts in those colours; one with `sparks` has
fireworks in those colours; one with a `canton` gets the union and its stars, which shine
with the high end of the sound. The three are independent.

All its timing comes from `dt`. The arithmetic touches nothing at load, and the file must stay
loadable under Node, because `npm run verify` imports it; the scene looks up `THREE`,
`TimbreScene`, `document` and the core.js globals only when it is built. It must be loaded
after `scene-kit.js` and before the factories.

## The sunburst (`TimbreSunburst`)

`overlay/sunburst.js` is the Sunburst effect, as `globalThis.TimbreSunburst`: a small star
with a crown of beams of light. `factories/sunburst-3d.js` is one line,
`VIZ_FACTORIES['sunburst-3d'] = TimbreScene.factory(() => TimbreSunburst.definition())`. It
offers:

- **The crown.** `rayCount(density)` is how many beams a Density setting means (24 to 144).
  `directions(n)` spreads `n` directions evenly over a sphere, from one pole to the other.
- **The sound.** `bandOf(y, scatter)` is the band a beam follows, as a place among the
  frequency bins: the belt round the crown's middle hears bin 0 and the poles hear bin 9,
  with `scatter(i)` moving each beam up to a bin either way. `loudness(bins, band, gain)`
  reads that band, and `answer(band, flame)` adds a little of the voice as a whole.
- **A beam.** `lengthOf(amp, kick)` and `widthOf(amp, kick)` are its size.
  `strip(out, at, centre, dir, cam, len, width)` writes it as 13 pairs of points: a spine
  running straight out of the star, with its width across the beam and across the line of
  sight, so the strip faces the camera, tapering to 8% at the tip.
- **Its light.** `glow(u, pulse, amp, kick, shimmer)` is how bright it is at `u` along its
  length, where `pulse` is the voice as it was when that light left the star;
  `shimmer(high, u, wave)` is the flicker the high end gives its outer part; `tint(out, rgb,
  u, b)` is its colour, white at the star and its own colour further out.
- **The scene.** `definition()` returns the kit scene definition: the star, its glow and
  the crown. It keeps the voice in `TimbreScene.createHistory(25, 20)`.

All its timing comes from `dt`. The arithmetic touches nothing at load, and the file must stay
loadable under Node, because `npm run verify` imports it; the scene looks up `THREE`,
`TimbreScene`, `document` and the core.js globals only when it is built. It must be loaded
after `scene-kit.js` and before the factories.

Two things the kit's afterglow does, worth knowing before building on this: a shape that
moves outward (an expanding ring) leaves a filled shape behind it, and a moving point leaves
a dotted trail. Both were tried here and dropped.

## The mountains (`TimbreMountains`)

`overlay/mountains.js` is the Mountains 3D effect, as `globalThis.TimbreMountains`: a block
of alpine land that the voice raises and that flows toward the viewer.
`factories/mountains-3d.js` is one line,
`VIZ_FACTORIES['mountains-3d'] = TimbreScene.factory(() => TimbreMountains.definition())`.
It offers:

- **The shape of the land.** `hash(ix, iz)` and `noise(x, z)` are smooth noise in 0 to 1.
  `ridge(x, w)` is the land before the voice scales it, 0.16 to 1: long connected crests,
  smaller ones on them and a little roughness. `w` runs along the way the land travels, in
  the land's own coordinate, so a crest keeps its shape as it moves.
- **The sound.** `columnX(c)` is where a column is across the block. `bandOf(x)` is the
  band it follows, as a place among the frequency bins: the middle hears bin 0 and the
  flanks (2.6 from the middle, where the land begins to sink toward the sides) hear bin 9.
  `loudness(bins, band, gain)` reads that band, and `answer(band, flame)` adds a little of
  the voice as a whole.
- **Height.** `rise(amp)` is the share of its full height the land stands at for a
  loudness (15% in silence), `heightAt(x, w, amp)` the height of a point, and
  `lift(flame, kick)` what the whole range is scaled by as the voice and a beat lift it.
  `sink(x, z)` is the share the land keeps toward the block's edges (14% at the edge).
- **Flow and colour.** `flow(speed)` is how fast the land moves for a Speed setting, in
  units a second. `shade(out, rgb, h)` is the land's colour at a height: its own colour,
  dark in the valleys, and white above the snow line. `idle(c, t)` is the swell a column
  follows with the mic off.
- **The land.** `createLand()` gives `{ advance(distance, amps), row(j), z(j),
  write(positions, heights, lift), stored(i), travel, top }`. It keeps rows of heights that
  ride with the terrain. `advance` moves the land on and writes each row it passes, once,
  with every column's loudness at the moment the far edge passed that row's place. `row(j)`
  and `z(j)` are what to draw: row 0 is the far edge (the voice now), the last row is the
  near edge (read between the two stored rows either side of it), and the rows between are
  the stored rows, newest first. `write` fills a position buffer with the whole land, sunk
  toward the edges and lifted. It also fills `heights` with every point's height before the
  lift, which is what colour and snow go by, and returns the tallest of those.
- **The cut sides.** `rim()` gives `{ from, normals, index }`: for each point of the land's
  rim, that point and the point under it on the block's base, with the triangles wound to
  face out of the block.
- **The scene.** `definition()` returns the kit scene definition: the land, the cut sides
  of the block, the sun's light with its shadow, a weak fill light and a sky light, the sun
  and the glow of the sky.

All its timing comes from `dt`, as a distance handed to `advance`. The arithmetic touches
nothing at load, and the file must stay loadable under Node, because `npm run verify`
imports it; the scene looks up `THREE`, `TimbreScene` and the core.js globals only when it
is built. It must be loaded after `scene-kit.js` and before the factories.

Worth knowing before building another piece of moving ground: the rows move with the land
and only the two edge rows stay put. Sampling a moving height field at fixed points makes
every sharp crest swim as it passes between them.

## The phosphor (`TimbrePhosphor`)

`overlay/phosphor.js` is the Phosphor effect, as `globalThis.TimbrePhosphor`: a deck of dark
slices with a glowing trace along the top of each, the voice at the front and its echoes
behind. `factories/phosphor.js` is one line,
`VIZ_FACTORIES['phosphor'] = TimbreScene.factory(() => TimbrePhosphor.definition())`. It
offers:

- **The deck.** `sliceCount(depth)` is how many slices a Depth setting means (12 to 36).
  `backOf(i, n)` is where slice `i` of `n` is, 0 at the front and 1 at the back;
  `ageOf(back)` is how old the voice it shows is (2.2 s at the back) and `zOf(back)` where
  it stands. `xOf(j)` is where point `j` of a trace is across the deck.
- **The sound.** How tall the traces stand, and the lift on a beat, come from the scene
  kit's level and beat. The shape of a trace comes from ten bands, each one sine across the
  width: `waves(b)` is how many waves band `b` has, `pace(b)` how fast it runs along the
  trace (odd bands the other way) and `weight(b)` how much it counts. The ten bands are
  runs of the sampler's log bands, one run after another from log band 4 (`FIRST`), each
  as many log bands as `RUNS` says: 4-5, 6-7 and 8-9 (116 to 314 Hz, where a voice's pitch
  and the note an octave above it are), then seven runs of three, up to log band 30
  (10.2 kHz). `runOf(b)` is band `b`'s run, and `loudness(bands, band, gain)` reads a
  band: the mean of its run, times 0.96 (`BAND_GAIN`), times Gain, held to 1. Log bands
  0 to 3 (60 to 116 Hz) and 31 are in no band; what sounds there still raises the traces,
  through the level. Before, band `b` was slice `b`, 750 Hz wide, and every voice drew
  much the same wave. The runs and the 0.96 were fitted on the recorded sounds of
  `tools/compare-input.mjs`, against the build that read the slices:
  - The bands' total (each band times its weight, added: the sum in `shape()`) is within
    a tenth of what it was under both voices: 8.8% more under the voice at 150 Hz, 8.1%
    less under the one at 220 Hz.
  - Five of the ten bands carry a tenth or more of that total under each voice, as five
    did before.
  - The two voices give different mixes: the first band has 0.196 of the total under the
    voice at 150 Hz and 0.089 under the one at 220 Hz (before: 0.201 and 0.188, and no
    band's share differed by more than 0.015).
  - Under the rising tone the loudest band goes from the first to the last, never back.
  - A band moves 0.96 and 0.92 times as far in a second under the two voices as it did
    (1.22 times under the kick, 0.80 under the band).
  With the runs starting at 60 Hz (log bands 0 to 28 in threes) the two voices' shares
  differed by 0.093 at most, and by less with the runs ending lower, which is why the
  first run starts at 116 Hz. To see what a change to any of this does, run
  `node tools/compare-input.mjs --ref <git ref> --steps record,state --only phosphor --watch now,flame,kick,stands,heard --signals speech,speech220,kick,music,sweep --idle 60 --frames`:
  `now` is the ten bands as the scene follows them, and the others are what sets the
  heights, which must stay the same on every frame.
- **A trace.** `shape(u, amps, phases)` is its shape at `u` along it, -1 to 1: the bands'
  sines, each as strong as its band is loud, scaled to their total. `stand(level, kick, back)`
  is how tall the slice at `back` stands for a loudness, and `heightOf(A, pinned, w)` the height of
  one point. `pin(u)` holds a trace down at its two ends and `ends(u)` fades its light there.
- **What is drawn.** `strip(out, at, xs, ys, z, half)` writes a trace as pairs of points
  centred on it, across the trace, flat in the plane of its slice (the scene puts it 0.006
  in front). A strip turned to face the camera would, on a steep flank, put half of itself
  behind its own slice. `wall(out, at, xs, ys, z)` writes the slice under it as three points for each
  point of the trace: the top edge, where its glow ends, and the foot.
- **Light.** `fade(back)`, `bright(A, kick, back)`, `hot(back)`, `halfWidth(A, kick, back)`,
  `under(A, back)` and `tint(out, rgb, heat, b)` are how bright, how white, how wide and
  what colour a trace is, and how bright its slice glows under it. They go by how far back
  a slice is, not by its number, so a beat and the white heat reach as deep at any Depth. `idle(b, t)` is
  what a band pretends to hear with the mic off: Idle animation feeds the ten bands itself and
  reads no log band, so it draws what it drew before the bands moved (`npm run verify` holds
  a minute of it to the old arithmetic).
- **The scene.** `definition()` returns the kit scene definition: the slices and the
  traces. It keeps the voice in eleven of the kit's histories
  (`TimbreScene.createHistory(56, 24)`): one for the loudness and one for each band. A band
  is followed before it is kept (up at 20 a second, down at 8), because the log bands are read
  only 30 times a second and a trace drawn straight from them changes shape in steps.

All its timing comes from `dt`. The arithmetic touches nothing at load, and the file must stay
loadable under Node, because `npm run verify` imports it; the scene looks up `THREE`,
`TimbreScene`, `document` and the core.js globals only when it is built. It must be loaded
after `scene-kit.js` and before the factories.

Worth knowing before building another effect on the waveform: the `waveform` Timbre captures
is 64 samples, about a thousandth of a second, which is a fragment of one cycle of a voice.
It jitters from one reading to the next and cannot show a whole wave. This effect draws its
trace from the log bands instead. And nothing in this deck moves from place to place,
only in shape, so the kit's afterglow gives the traces a little persistence where they rise
and fall, not the filled wake it leaves behind something that travels.

## Turning what a scene shows

Three scenes have Rotate X, Rotate Y and Rotate Z settings (0 to 360 degrees): Chladni,
Mountains 3D and Phosphor. They turn the thing the scene shows, not the camera, and the
scene kit has the arithmetic so that all turn the same way:

- `TimbreScene.turn(out, x, y, z, rx, ry, rz)` turns a point: it spins about its upright
  axis first (y), then rolls to one side (z), then tilts its top toward the viewer (x).
  three.js calls that order `'XZY'`, and a scene gives it to the group it turns.
- `TimbreScene.reach(box, view, rx, ry, rz, scale, px, py, pz, orbit)` is how far a turned
  box reaches from the middle of the frame: `[lowest, highest, leftmost, rightmost]`, as
  the camera sees it from where it rests, or swung `orbit` radians round the frame's
  middle as `k.orbit` swings it. `box` is `{ min, max }` and `view` is
  `{ frame, fov, pitch }` as in the scene's definition. `TimbreScene.sweep(..., sway)` is
  the same over everywhere a camera that sways `sway` radians each way comes to.
- `TimbreScene.poseFor(box, view, rx, ry, rz, sway)` is where to put the turned box and
  how large to draw it so that it stays in the frame: `{ scale, x, y, z }`. Seen from
  where the camera rests, the box may be as tall and as wide as it was unturned, or 86% of
  the frame if that is more; it sits where the unturned box does, but never reaches
  further out than that did (or 86% of the way to the frame's edge). Wherever a camera
  that sways `sway` radians each way comes to, the box is inside the frame (or reaches no
  further than the unturned box does from there). With no rotation it is exactly
  `{ scale: 1, x: 0, y: 0, z: 0 }`. It allocates, so call it when a setting changes, not
  every frame.

The fit takes the camera to be as far away as the frame's height asks, which it is on any
page at least as wide as the frame.

To give a scene the settings: put everything it shows in one `THREE.Group` with
`rotation.order = 'XZY'`; describe its solid part as a box; each frame set the group's
rotation from the settings, and its scale and position from `poseFor` (give it the
furthest the scene's own `k.orbit` swings at the present Camera drift); add `rotateX`, `rotateY` and `rotateZ` (default 0) to its entry in
`DEFAULT_PER_VIZ` and their limit of 360 to `PER_VIZ_MAX`. A scene that sizes anything in
pixels has to take the pose's scale into account as well (Chladni's grains do).

Lights need care (Mountains 3D has them):

- A `DirectionalLight` turns with the group only if its `target` is in the group too. A
  target that is not in the scene stays at the origin.
- A `HemisphereLight` takes its direction from its place in the scene, so inside the group
  the group's own position leaks into it. Keep it in the scene and set its position to the
  group's up each frame.
- A shadow camera's reach and `normalBias` are in the scene's units: scale them with the
  pose.
- A thing that can now be seen from behind or below needs a back and an underside: the
  land has a base, and the deck's traces move to the side of their slices the camera sees.

## The chladni plate (`TimbreChladni`)

`overlay/chladni.js` is the Chladni effect, as `globalThis.TimbreChladni`: a dark plate
floating in the box, with sand on it that gathers into the lines of a figure as the voice
shakes the plate. `factories/chladni.js` is one line,
`VIZ_FACTORIES['chladni'] = TimbreScene.factory(() => TimbreChladni.definition())`. It
offers:

- **The figures.** `FIGURES` is the ten figures, simplest first, each `[n, m, s]`.
  `value(fig, x, z)` is a figure's value at a place on the plate (x and z from -1 to 1):
  `cos(n·π·x)·cos(m·π·z) + s·cos(m·π·x)·cos(n·π·z)`. Its lines are where that is zero.
  `cell(x)` is the table cell for a place, and `sample(fig, ix, iz, out)` reads a figure's
  value and its slope each way from the tables (2,048 cells across the plate).
- **The sound.** The level and the beat (the shake and the throws) come from the scene kit.
  The tone, which picks the figure, comes from the log bands: `toneOf(bands)` is where the
  sound's weight sits among the 12 lowest (`BANDS`: 60 to 438 Hz, where a voice's pitch and
  the note an octave above it are), each band weighing as its square, so the bands that
  sound decide it and hiss under them does not. `centreOf(bands, count, gain)` is that
  place as a band number; the tone is 0 with it at band 3 (`TONE_LOW`) and 1 at band 9
  (`TONE_LOW + TONE_SPAN`), or -1 with too little sound in those bands to tell (the figure
  is then kept). Gain says how loud the microphone is, so it counts in that one test (the
  squares, times Gain squared, must come to more than 0.02) and nowhere else: the bands
  are weighed as the sampler gives them, and a voice asks for the same figure at any Gain. What sounds above 438 Hz, the vowels and an "s", does not count, so the
  tone goes by the pitch and not by what is being said. The two constants were fitted on
  the recorded sounds of `tools/compare-input.mjs`: the voice at 150 Hz sits in the middle
  of the sixth figure's tenth of the tone (0.55) and the voice at 220 Hz in the middle of
  the eighth's (0.74), the band at 0.37 and the kick between 0.05 and 0.2, and the rising
  tone asks for all ten figures in turn. Before, the tone was weighed over slices 0 to 15,
  where both voices read 0.99 and asked for the last figure. To see what a change to any
  of this does, run
  `node tools/compare-input.mjs --ref <git ref> --steps record,state --only chladni --watch tone,want,figure --signals speech,speech220,kick,music,sweep`.
  `meanOf(...)` is the running mean the scene takes of the tone over a phrase's first tenth
  of a second. `wantFigure(tone)` is the figure a tone asks for, and
  `heldFigure(tone, was)` the figure the mic's tone asks for given the one it asked for
  last: the same one until the tone is 0.4 of a figure (`EDGE`) past its edge, either way,
  so a voice whose tone lies on the edge between two figures does not go back and forth
  between them. 0.4 is the least of the margins tried (0, 0.2, 0.3, 0.4, 0.5) at which the
  recorded voices at 260 and 300 Hz, whose tones lie on an edge, stop going back and
  forth, at Gain 1, 1.5 and 2; the rising tone still asks for all ten figures. (The voice
  at 90 Hz moves its tone by more than a figure, and still changes three times in six
  seconds.) Idle animation's
  tone is taken as it is, by `wantFigure`. `voice()` is what the plate remembers
  (its figure, the one before, what the tone last asked for, how long since it changed, how
  long the voice has been quiet, whether a phrase is waiting) and `listen(st, level, want,
  dt)` is one moment of listening: a new phrase takes `phraseFigure(want, has, had)`, the
  figure the tone asks for or the nearest one along that the plate neither has nor had, and
  within a phrase the figure moves only when the tone has, and not within 3 s of the last
  change. `blendOf(since)` is how far a change has got.
- **The shake.** `shakeOf(flame, kick, live)` is how hard the plate shakes. `pace(shake)`,
  `jostle(shake, h)`, `hopChance(shake, h)` and `hopSpeed(shake, moved, r)` are what that
  does to a grain. `thrown(level, rose, sinceHit)` is how hard a beat throws the sand.
- **The sand.** `createSand(n, seed)` makes n grains as plain typed arrays, each with its
  own place beside a line and its own run of random numbers. `stepSand(sand, count, figA,
  figB, blend, shake, live, h)` moves the first `count` of them one step: a grain on the
  plate walks toward its place, is jostled, and may hop; a grain in the air flies and falls.
  Within reach of its place a grain's distance from it dies away at a rate that does not
  depend on the step, and `sand.f` is left as the plate's value under each grain.
  `throwSand(sand, count, strength)` throws those lying on the plate. `measure(...)` says how
  the sand lies. `stepsFor(dt)` is how many steps a frame takes (none longer than a sixtieth
  of a second). `grainCount(density)` is how many grains a Density setting means (6,000 to
  30,000).
- **The plate and the light.** `bend(shake, clock)` is how far the plate is bent just now and
  `glow(f, shake)` how bright it glows where the figure's value is `f`. `sandBright(shake,
  inAir)`, `pale(out, rgb)` and `radius(x, z)` are how bright and what colour a grain is,
  and `grainSize(scale, zoom)` how wide it is drawn.
  `idle(b, t)` is what one of 16 pretended bands hears with the mic off, and `idleTone(t)`
  the tone of those bands (0 with their weight at 0.4, 1 at 3: `IDLE_LOW`, `IDLE_SPAN`).
  They are the bands and the tone the plate had before it heard the log bands, kept so
  that Idle animation draws the same figures at the same moments as it did;
  `npm run verify` holds a minute of it to the old arithmetic, frame by frame.
- **The Rotate settings.** `turn(out, x, y, z, rx, ry, rz)`, `bounds(...)` and
  `poseFor(rx, ry, rz)` turn the plate, say how far it then reaches from the middle of the
  frame, and say where to put it and how large to draw it so that it stays inside. They are
  the scene kit's `turn`, `reach` and `poseFor` (see "Turning what a scene shows"), given
  the plate's box (`BOX`: its slab, and room above it for sand in the air).
- **The scene.** `definition()` returns the kit scene definition: the plate (a grid of 48
  by 48 cells with a skirt round its edge) and the sand (points of added light), in one
  group that the Rotate settings turn.

All its timing comes from `dt`, and it takes no numbers from `Math.random`. The arithmetic
touches nothing at load but its own tables, and the file must stay loadable under Node,
because `npm run verify` imports it; the scene looks up `THREE`, `TimbreScene` and the
core.js globals only when it is built. It must be loaded after `scene-kit.js` and before
the factories.

Worth knowing before building another effect out of particles: the sand is stepped in
steps no longer than a sixtieth of a second whatever the frame rate, and each grain has its
own run of random numbers, so a run is repeatable and the checks can step the sand under
Node. three.js sizes a point (`PointsMaterial` with `sizeAttenuation`) by the height of the
canvas, not of the picture the kit draws into, and takes no notice of the camera's zoom: on
the small page, where the kit draws four times taller, points come out a quarter of their
size, and the Size slider does not scale them. The scene sets the size itself each frame.
Two frame rates still give the same kind of figure and not the same grains, because a hop
is a chance taken each step. And the kit's afterglow lingers only where nothing solid is
drawn: sand over the plate leaves no trail, sand thrown beyond its edge does.

## The glass prism (`TimbreGlassPrism`)

`overlay/glass-prism.js` is the Glass Prism effect, as `globalThis.TimbreGlassPrism`: a cut
crystal of twenty facets that tumbles in the box, drawn in light only, whose colours come
apart like light through a prism. `factories/glass-prism.js` is one line,
`VIZ_FACTORIES['glass-prism'] = TimbreScene.factory(() => TimbreGlassPrism.definition())`.
It offers:

- **The sound.** `loudness(bins, band, gain)` reads one of the ten lowest bins, `idle(b, t)`
  is what a band pretends to hear with the mic off, `highOf(bands)` the mean of the five
  highest bands, and `bandOf(facet)` the band a facet answers. `settle(v)` makes nothing of
  a level within a ten-thousandth of nothing.
- **The colours coming apart.** `apartOf(high, kick, chroma)` is how far apart the three
  copies of the crystal should be, and `copyAt(out, c, apart)` copy `c`'s size, its roll
  about the line of sight and its move to the camera's right.
- **Light.** `brightOf(flame, kick, flash)` is how bright the crystal is drawn and
  `heartOf(out, flame, kick, flash)` the glow inside it; `flash` is a shatter's.
- **The pulse.** `pushOf(pulse)` is the push a beat gives, `swing(sw, dt)` carries the
  swing (`[how far out, how fast]`) on by `dt` exactly, and `sizeOf(x)` is the crystal's
  size with the swing `x` out.
- **The shatter.** `layout(corners)` gives each facet's middle and the way it faces.
  `createShards()` is the facets' flight: `blast(sh, normals, strength, random, outward,
  fresh)` pushes and spins them, `fly(sh, dt)` carries them on, `startReturn(sh, random)`
  and `place(sh, u, share)` bring them home, `resume(sh)` takes up the flight when a
  return is broken off, and `home(sh)` puts them at rest. `shape(pos, nor, corners,
  normals, centres, sh)` writes the crystal as drawn and returns how far its furthest
  corner is from the middle. `limitFor(enlarged, apart)` is how far from the middle
  anything may be drawn (less when the Size slider enlarges the picture),
  `roomFor(reach, size, apart, limit)` how much smaller it must be drawn to fit,
  `headFor(reach)` the room kept for a beat while it is in pieces, and
  `zoomAfter(zoom, room, dt)` what is held of that a step later. When it breaks
  and when it comes back is `TimbreHelix.createShatter`, as for DNA.
- **The tumble.** `turnRate(flame)` is how fast it turns by itself, `axisAt(out, clock)` the
  wandering axis it turns about, `kickAt(out, n)` the spin the nth beat gives it and
  `kickAngle(speed, dt)` the angle a dying spin turns in a step. `turn(q, x, y, z, angle)`
  turns a quaternion (x, y, z, w) about a world axis, and `tumble(q, spin, mid, flame, dt)`
  is one whole step.
- **The scene.** `VERT` and `FRAG` draw a facet in added light: its ridges, light bleeding
  in from them, a flash when it mirrors a lamp, and its band. `definition()` returns the
  kit scene definition: one icosahedron drawn three times, and a glow sprite inside.

All its timing comes from `dt`. The arithmetic touches nothing at load, and the file must
stay loadable under Node, because `npm run verify` imports it; the scene looks up `THREE`,
`TimbreScene`, `TimbreHelix` and the core.js globals only when it is built. It must be
loaded after `scene-kit.js` and before the factories; `helix.js` may come after it.

Worth knowing before making another thing that turns freely:

- Two turns do not add up the same in either order, so a step that makes one and then the
  other comes out differently at 30 and at 60 frames a second. `tumble` makes half of the
  crystal's own turn, then the whole of the kick's, then the other half, which agrees
  across frame rates to a few ten-thousandths of a radian over two seconds.
- A spin that dies away turns through an angle that can be worked out exactly
  (`kickAngle`); multiplying the speed by the step would depend on the frame rate.
- The kit's afterglow keeps every frame's light for a third of a second. Thin bright lines
  that move fast leave a comb of themselves behind, and a tumbling crystal smears into a
  blob. A scene's `cooling` shortens it: this one gives 0.06 s for all three colours.
- On a small page the kit draws into a picture several times the page, and a page pixel
  shows only the middle four of each block of sixteen. Anything a shader draws thinner than
  a page pixel (a ridge sized with `fwidth`, say) comes out in dashes that crawl. Multiply
  the `fwidth` by `TimbreScene.renderScale(canvas3d.height)` and keep the line at least
  three quarters of a page pixel wide.
- A thing that springs is better worked out than stepped: `swing` is where a damped
  spring would be after `dt`, so thirty steps a second and two hundred and forty agree to
  fourteen places, and a beat is only a push added to its speed.
- A scene whose frame its subject nearly fills has no room to throw pieces about. This
  one works out each frame how far its furthest corner is from the middle and draws the
  whole of itself smaller by just enough (`roomFor`), which looks like the camera pulling
  back. The bound is a ball about the middle, which is inside the picture wherever the
  camera drifts, so it needs no projection. What the pieces need shrinks at once and grows
  back slowly (`zoomAfter`): following it both ways would make the crystal quiver as its
  pieces spin. What a beat's swell needs on top is followed both ways: held like the
  rest, the crystal sat a quarter small after every beat at a high Pulse.
- That ball is inside the picture only as the kit frames it. The Scene Size slider is the
  camera's zoom (`k.camera.zoom`, 0.4 to 2), which a scene that fits itself to the picture
  must divide its room by; and the kit's output pass dims light in the bottom fifth, the
  top tenth and a seventh at each side, so "no light at the very edge" says little about
  where a thing is drawn. The checks work out where each corner lands from the meshes.
- Pushes any way at all, one after another, are a random walk: without something to bring
  them back the pieces all end up at their limit. Here a jostle pushes a piece that is
  beyond its limit back toward its place.
- The shatter machine in `helix.js` counts and moves flat pieces of its own. A scene in 3D
  can use it for the rule alone: hand it stand-in pieces, read its state and its events,
  and count the seconds of the return yourself, in step with it, as Pulse Rings does.
- The crystal's corners are rewritten on the CPU while it is in pieces (sixty of them),
  and copied back from a saved copy when it is whole, so that whole it is exactly the
  crystal it was and not a sum that is nearly it.
- three.js builds an icosahedron with no shared corners, three to a facet in order, so a
  facet's number is its first corner's index over three. Each corner carries one of
  1,0,0 / 0,1,0 / 0,0,1, and the least of the three at a point says how near a ridge it
  is: that is how the ridges are drawn without a second mesh of lines.
## The metaball (`TimbreMetaball`)

**A spike, not a release: the pitch of the voice chooses the droplet that leads.** The
bands still come from `slices`. The scene kit's `createPitch(8)` reads the voice's pitch
from the 12 lowest log bands (`frequencies`), the same at every Gain, and holds one of the
eight droplets for it: a low voice a low band's droplet, a high voice a high band's. That
droplet goes by the loudest band instead of its own (`lifted`) and a quarter further
(`reach(band, kick, lead)`, `LEAD_REACH`), its neighbours a little (`leadOf`,
`LEAD_WIDTH`), and none past `FURTHEST`, which is as far as a droplet went before. The pitch
counts only as far as it is clear (`clearOf` in the kit: the sound must have a voice's
vowels and must not lie evenly over every band), and comes and goes over about a second.
With no clear pitch (a drum, a band, silence, Idle animation) the scene is as it was.

`overlay/metaball.js` is the Metaball effect, as `globalThis.TimbreMetaball`: one ball of
liquid metal that each of the eight lowest bands of the sound pulls a droplet out of.
`factories/metaball.js` is one line,
`VIZ_FACTORIES['metaball'] = TimbreScene.factory(() => TimbreMetaball.definition())`. It
offers:

- **The droplets.** `direction(out, b)` is the way droplet `b` leaves the ball, the eight
  spread evenly round it, and `swing(b, clock)` how far round the ball it has turned.
  `reach(band, kick)` is how far from the middle it is and `dropSize(b, band)` its radius.
  `dropAt(out, at, b, band, kick, clock)` writes it as x, y, z and radius, and
  `coreAt(out, at, flame, kick, clock)` the ball. `ease(v)` eases a band.
- **The surface.** `smin(a, b, k)` is the smooth union of two distances, and
  `field(x, y, z, balls)` how far a point is from the one surface the ball and its droplets
  make (negative inside). `VERT` and `FRAG` are the shader that draws it: `field` again in
  GLSL, built from the same numbers, with a ray marched to it from the sphere it is drawn
  on. `boundOf(balls)` is that sphere's radius: 0.16 (`ROOM`) past the furthest reach of the
  ball or any droplet.
- **Light.** `glowOf(flame, kick)` is how much the metal glows in its own colour, and
  `pixelOf(height, zoom)` the width of the surface's soft edge. `loudness(bins, band, gain)`
  reads a band, and `idle(b, t)` is what a band pretends to hear with the mic off.
  `settle(v)` makes nothing of a level within a ten-thousandth of nothing, so that a muted
  blob comes to rest.
- **The scene.** `definition()` returns the kit scene definition: one sphere with the
  shader on it, scaled each frame to `boundOf` (and 2% over, `SKIN`, because the sphere is
  drawn flat-sided), so that in a pause the shader runs on little more than the ball. It
  follows each band (out at 12 a second, home at 2.2).

All its timing comes from `dt`. The arithmetic touches nothing at load, and the file must
stay loadable under Node, because `npm run verify` imports it; the scene looks up `THREE`,
`TimbreScene` and the core.js globals only when it is built. It must be loaded after
`scene-kit.js` and before the factories.

Worth knowing before drawing another surface in a shader:

- The kit's multisampling smooths the edges of meshes, and a surface found by a ray inside
  a shader has none. So the shader makes its own soft edge from how nearly a ray missed,
  and it has to know the height of the picture the kit draws into and the camera's zoom to
  make it a pixel and a half of that picture wide. (On the small page that picture is
  several times the canvas, so on the canvas the edge is finer.) The material is
  transparent only for that edge; everywhere else the metal is solid.
- The outlines inside the surface need the same care: where a ray only just misses a
  droplet and then meets the ball behind it, the pixel is a blend of the two, by how nearly
  it missed. Without that those outlines are hard steps that crawl as the droplets turn.
- A ray that passes close to a droplet creeps past it in small steps. With too few steps
  it gives up before it reaches the metal behind, and leaves a see-through hole along the
  droplet's outline. The march has 128 steps, and ends where the ray leaves the sphere.
- `verify-render` compares the picture with the arithmetic: it sends a ray through every
  fourth pixel (and every pixel of the soft edge) and asks `field()` whether the metal is
  there. That is what holds the GLSL to the JavaScript.

## The ink (`TimbreInk`)

**A spike, not a release: the pitch of the voice chooses the pour that leads.** The bands
still come from `slices`. The scene kit's `createPitch(8)` reads the voice's pitch from the
12 lowest log bands (`frequencies`), the same at every Gain, and holds one of the eight
pours for it: a low voice at one end of the tank, a high voice at the other.
`leadRates(rate, at, clear)` then shares the ink out anew: the pour at the pitch's place
keeps all of its ink, its neighbours about half and the rest `LEAD_FLOOR` of theirs
(`leadWeight`, a bump `LEAD_WIDTH` pours wide), and all are scaled so that together they
pour what they did, so the budget holds as before. The pitch counts only as far as it is
clear (`clearOf` in the kit: the sound must have a voice's vowels and must not lie evenly
over every band), and comes and goes over about a second. With no clear pitch (a drum, a
band, silence, Idle animation) the scene is as it was.

`overlay/ink.js` is the Ink effect, as `globalThis.TimbreInk`: coloured ink poured into a
glass tank of water, as thousands of small soft specks. `factories/ink.js` is one line,
`VIZ_FACTORIES['ink'] = TimbreScene.factory(() => TimbreInk.definition())`. It offers:

- **The sound.** `loudness(bins, band, gain)` reads one of the eight lowest bins,
  `idle(b, t)` is what a band pretends to hear with the mic off, and `settle(v)` makes
  nothing of a level within a ten-thousandth of nothing.
- **Pouring.** `placeOf(out, b, clock)` is where band `b` pours, `pourRate(level, share)`
  how many specks a second, `pourShare(total, count)` the share of that the bands may pour
  when together they ask for more than the specks can hold, `speckCount(density)` how many
  specks there are and `shareOf(count)` their share of the most.
- **The water.** `strengthOf(flame, swirl)` is how strong the currents are and
  `current(out, x, y, z, t, strength)` the current at a place and time. `tabulate(tab, t)`
  and `flow(out, tab, x, y, z, strength)` are the same current read from tables, which is
  what the ink uses.
  `nearGlass(out, x, y, z)` is how much of it is left near the glass, the floor and the
  surface, and `fromGlass(out, x, y, z)` how fast those turn ink back. `twistOf(whirl, n)`
  is a beat's twist and `whirlAfter(whirl, dt)` how it dies away.
- **The ink.** `createInk(n, seed)` makes room for the specks, `pour(ink, count, b, level,
  clock, colour)` pours one, and `stepInk(ink, count, h, clock, strength, whirl)` moves
  them all a step; `stepsFor(dt)` is how many steps a frame takes. `lookFor(out, share)`
  and `lookOf(out, age, size, k)` are a speck's size and how much it covers, `litOf(y)` how
  lit it is, and
  `measure(ink, count)` says where the ink is, for the checks.
- **The tank.** `glassOf(glass, flame, kick)` and `surfaceOf(glass, flame, kick)` are how
  bright the glass and the water's surface are drawn, and `pxOf(height, zoom)` how many
  pixels a unit is, one unit from the camera.
- **The scene.** `GLASS_VERT`, `GLASS_FRAG` and `SURFACE_FRAG` draw the glass and the
  surface in added light; `INK_VERT` and `INK_FRAG` draw a speck as a soft disc that
  covers what is behind it. `definition()` returns the kit scene definition.

All its timing comes from `dt`. The arithmetic touches nothing at load, and the file must
stay loadable under Node, because `npm run verify` imports it; the scene looks up `THREE`,
`TimbreScene` and the core.js globals only when it is built. It must be loaded after
`scene-kit.js` and before the factories.

Worth knowing before drawing another thing that is not light:

- The kit draws light by adding it, and a scene's solid things by covering. Pigment is a
  third kind: a material that is `transparent` with three.js's usual blending and no depth
  writing covers what is behind it by its alpha, and the kit's picture carries that alpha
  out to the page, so it shows over a bright backdrop. But the kit's last pass was made
  for light and for solid things, and treats what is in between as partly light: thin
  pigment comes out brighter than a pigment would be, and in the bands along the picture's
  edges where the kit dims light, see-through pigment is darkened but still covers. Keep
  pigment out of those bands (the bottom fifth, the top tenth, a seventh at each side):
  this scene's frame is taller than its tank for that.
- Light that should lie over pigment must be drawn after it, and light behind it before:
  give the meshes a `renderOrder`. Left alone, three.js draws in the order things were
  made, and the tank's near edges were hidden by the ink behind them.
- A ring of specks that gives each new one the oldest place needs a budget. If more is
  poured in a speck's lifetime than there are specks, each is poured over while it is
  still there: here loud music cut every speck off at four seconds of its eight and a
  half, when it showed most. `pourShare` holds the pour to what the ring can hold.
- Nine sines for each of 30,000 specks, each step, was most of this scene's cost. Each
  wave of the current runs along one direction only, so it is worked out at 513 places
  along that side of the tank once a step, and a speck reads between the two nearest.
- A current that is worked out and not simulated can still be one that neither gathers nor
  thins what it carries: make each of its three parts independent of its own direction.
  But a wall breaks that. If the current only dies away at the glass, whatever reaches
  the glass stays on it and gathers where the currents along it meet (the first build
  had a tenth of its ink in a heap on the floor, and at a high Swirl a third of it in the
  tank's upright edges). The glass, the floor and the surface each turn ink back
  (`fromGlass`), and harder the stronger the current is. A check for it must be run at
  several strengths and timings: one run passed by the luck of when its beats fell.
- A thing with an age must be nothing at the end of its life and after it, not a number
  that is not one. A speck a frame older than its life had `pow(negative, 1.5)` for its
  cover in the spike, and the GPU drew square holes in the ink with it.
- Soft specks read as dots unless each is thickest in its middle, thins smoothly to
  nothing at its rim, and is wide enough to lie over its neighbours.
- A point's size is in pixels of the picture the kit draws into, which on a small page is
  several times the page, and the Scene Size slider is the camera's zoom: `pxOf` takes
  both.

## The shards (`TimbreShards`)

`overlay/shards.js` is the Shards effect, as `globalThis.TimbreShards`: a broken pane of
mirror glass that the sound opens up. `factories/shards.js` is one line,
`VIZ_FACTORIES['shards'] = TimbreScene.factory(() => TimbreShards.definition())`. It offers:

- **The cracks.** `spokesFor(density)` and `ringsFor(density)` say how many cracks run
  outward from the point of impact and how many rings cross them; `edgeAt(angle)` is how
  far the pane's edge is from that point in a direction; `crack(spokes, rings, seed)`
  gives the shards, each a polygon of three or four corners, which together fill the pane
  exactly.
- **The pane.** `createPane(density, seed)` gives every shard its middle, its distance and
  direction from the point of impact, the band its sector listens to, numbers of its own
  (how far it lifts and tips, a lean, a twist, how it lies at rest), and its corners as a
  small prism: a top (the mirror), a back and a cut side along each edge. `COUNT_MIN` and
  `COUNT_MAX` are how many shards the coarsest and the finest pane have (91 and 545; 280
  at the usual Density).
- **The sound.** `loudness(bins, band, gain)` reads one of the eight lowest bins, and
  hears nothing of one quieter than `QUIET` (0.08); `idle(b, t)` is what a band pretends
  to hear with the mic off, and `settle(v)` makes nothing of a level within a
  ten-thousandth of nothing.
- **Opening.** `amountOf(bloom)` is what the Bloom setting makes of every opening;
  `delayOf(d)` and `beatDelayOf(d)` are how long the voice's ripple and a beat's ring take
  to reach a shard; `openOf(voice, band, beat, amount)` is how far open a shard is, and
  `openAll(out, pane, voice, bands, beat, amount)` that for every shard, from what is
  remembered of the sound (the kit's `createHistory`).
- **Placing.** `poseOf(out, pane, i, e)` is where an opening puts a shard (its move, and
  its one turn), and `place(pane, open, pos, norm, shown)` every corner of every shard and
  the way it faces. `measure(pane, pos)` is the box they lie in, for the checks.
- **The light behind.** `glowOf(out, flame, kick)` is how bright and how wide it is.
- **The scene.** `MIRROR_VERT` and `MIRROR_FRAG` draw a shard, solid; `GLOW_VERT` and
  `GLOW_FRAG` draw the light behind the pane, in added light. `definition()` returns the
  kit scene definition.

All its timing comes from `dt`. The arithmetic touches nothing at load, and the file must
stay loadable under Node, because `npm run verify` imports it; the scene looks up `THREE`,
`TimbreScene` and the core.js globals only when it is built. It must be loaded after
`scene-kit.js` and before the factories.

Worth knowing before drawing another thing made of many solid pieces:

- A few hundred pieces that each move and turn on their own are cheapest as one mesh
  whose corners the arithmetic places each frame: the finest pane's 11,000 corners cost
  about a third of a millisecond, need one draw call, and can be checked under Node to
  the last corner. The buffers are made once for the most pieces there can be; breaking
  the pane anew only fills them again and changes how much is drawn, and it is broken
  anew only when Density asks for other cracks (there are 27 different panes).
- A flat mirror that shows a smooth sky reads as coloured paper. What makes it a mirror is
  something in the sky with edges (here, long soft lights), so that each piece shows its
  own part of it and the parts do not line up across a crack. No piece lies quite flat,
  even at rest, for the same reason.
- A piece that turns far enough shows its back. Holding its lean from the pane to
  `TILT_MAX` is not enough to prevent that: the pane is turned, the camera sees its far
  side at an angle, and the camera sways, so with the camera swung to the right a shard
  wide open on the left is seen from behind (the first build drew backs all but dark, and
  at the widest opening a few of every hundred pixels of the pane went black). So a
  shard's back is the same mirror as its top. A mirror looks the same from either side
  of edge-on, so nothing jumps as a shard tips through it.
- A band of the sound that is never quite silent (a room's hiss) would hold its sectors a
  little open for good, and the lights in the mirror make much of a small tilt. A band
  quieter than `QUIET` is not heard at all, as in the ink.
- What moves toward the camera grows in the picture. The frame is sized for the widest
  opening as the camera sees it, not for the box the pieces lie in: the check projects
  every corner from where the kit puts the camera, on each page and at the furthest the
  camera sways.
- A picture of many small mirrors is hard to check by its totals: how much of it is
  covered and how bright it is on average hardly change when the sky they show is wrong.
  The checks here read it two more ways. The shards' mean colour in each of 48 cells of
  the box they lie in is compared with what was measured, for the shut pane and for an
  open one (`PANE_GRID`, `OPEN_GRID` in `verify-render.mjs`: measure them again after any
  change to the look). And the scene tells the checks how the pane stands and how the
  camera saw the last frame (`world`, `view`, `proj` in its `debug()`), so a check can
  find the pixel in the middle of one shard's mirror, or of one of its cut sides, and
  say what colour it is.
- The cracks are a tiling: the shards are cut from one set of corners, so they fill the
  pane exactly (where a crack stops halfway along a neighbour's edge the two still meet).
  The checks add up the shards' areas and want the pane's, for every pane there is, and
  want every one of a few thousand places in the pane to lie in one shard and no more. A
  shard is drawn a little smaller than its polygon, so the cracks show and the light
  behind leaks through.

## The jelly (`TimbreJelly`)

`overlay/jelly.js` is the Jelly effect, as `globalThis.TimbreJelly`: a rounded cube of clear
jelly, set in four layers of the palette's colours, that wobbles as a soft body and that a
thump of the mic knocks apart into its layers. `factories/jelly.js` is one line,
`VIZ_FACTORIES['jelly'] = TimbreScene.factory(() => TimbreJelly.definition())`. It offers:

- **The sound and the settings.** `loudness(bins, band, gain)` reads one of the eight lowest
  bins; `idle(b, t)` is what a band pretends to hear with the mic off; `settle(v)` makes
  nothing of a level within a ten-thousandth of nothing. `firmOf(stiffness)` is how firm the
  jelly is: half as firm at Stiffness 0, twice at 100, and 50 for anything that is not a number.
- **The shape.** `rounded(out, x, y, z)` draws a point of a cube in onto the rounded cube
  (the fifth powers of its three numbers add up to 1). `skin(n)` is its skin, `n` squares
  along an edge: one closed sheet, every point shared by the squares round it, every
  triangle facing out. `normalsOf(pos, index, norm)` finds the way each point faces from
  the triangles round it. `layerOf(y)` is the layer at a height of the resting cube, as the
  number of its colour, and between two numbers in the narrow band where two layers meet;
  `slabOf(y)`, `slabAt(i)` and `slabWide(i)` are the slab a height belongs to, the height of
  a slab's middle and how wide the cube is there. `bubblesAt(seed)` is where its 46 bubbles are.
- **The body.** `createBody()` is a lattice of 9 x 9 x 9 points filling the cube: how far
  each is from its place (`u`) and how fast it is going (`vel`). `pull(body, bands, firm)`
  sets what the bands pull with: each on its own corner (`CORNER`), outward, by as much as
  it is louder than `QUIET` (0.06). `slapAt(out, n)` is where the nth beat slaps it and
  `slap(body, n)` the slap. `stepBody(body, firm, lift)` is one step of `STEP` (1/240 s):
  each point is drawn toward where its neighbours are, toward the lift of the middle by a
  spring that is hard at the middle and all but gone 0.8 out, and slowed, the more the
  faster it moves against its neighbours. `advance(body, dt, firm, lift)` takes as many
  whole steps as have come due (at most `STEPS_MAX`), carries the rest to the next frame,
  and puts a body that has all but stopped exactly at rest when nothing pulls it.
  `atRest(body)`, `calm(body)` and `land(body)` ask whether it is at rest, put it there, and
  put it there moving down at its top, as the last slab's landing leaves it.
- **The skin.** `locate(cells, fracs, at, x, y, z)` finds where in the lattice a point of the
  resting cube lies; `sample` and `sampleOne` read a field there, evenly between the
  lattice's points. `shape(pos, lit, body, home, cells, fracs, q, gain)` puts points where
  the body has them, squashed by `q` (`shownSquash`, `wideFor`: flatter is wider by as much
  as keeps the volume), says how fast the body is moving at each, and returns how far the
  furthest is from the middle. `measure(body)` comes first: it finds how fast each point of
  the body is going. The cube's skin and its bubbles are both drawn this way.
- **A spring let go.** `spring(sw, dt, rate, damp, to)` is where a spring would be `dt` on,
  not a step toward it, so two half steps are one whole. The body's squash, each slab's
  flight, its turning, its own squash and its flapping are all this.
- **The slabs.** `createSlabs()` is the four slabs in flight. `throwSlabs(sl, strength,
  random, fresh)` gives each a place to make for and a push; `flySlabs(sl, dt)` is the
  flight; `wobbleSlabs(sl, dt, rise, bands, firm)` is each slab's own squash and flap, in the
  air or on the stack; `showSlabs(sl, clock)` is where each is drawn (never further than
  `FLY_MAX` from where it sat, and swaying once it is loose). `startBack`, `backShare(u, i)`,
  `placeSlabs(sl, u, clock)` and `plop(sl, i)` are the way back: from the bottom up, each
  speeding up into a landing that shakes the slabs beneath it; `landAll(sl)` counts as landed
  any slab still in the air when the cube sets. `resumeSlabs` takes flight up
  again from where the slabs are drawn; `homeSlabs` puts them away. `bent(out, x, y, z, q,
  bend)` is a point of a slab squashed and bent, as the slab's shader does it;
  `slabPoint(out, sl, i, x, y, z)` is where a point of a slab is drawn; `slabHalf` and
  `reachOf(sl)` say how far anything of the slabs can be from the middle.
- **Room.** `limitFor(enlarged)`, `roomFor(reach, limit)` and `zoomAfter(zoom, room, dt)`:
  nothing is drawn further than `ROOM` (2) from the middle, whole or apart; less by as much
  as the Scene Size slider enlarges the picture, but never less than the cube at rest takes
  (`WHOLE`), so a picture enlarged past about 140% no longer holds all of the cube. It is
  drawn smaller at once and grows back slowly.
- **Camera and light.** `turnAt(out, clock)`, `orbitAt(t, drift)`, `glowOf(out, flame, kick,
  flash)`, `flareOf(kick, flash)`, `pxOf(height, zoom)`.
- `definition()`: the scene, for `TimbreScene.factory()`.

Things worth knowing:

- The jelly is a solid you can see through, drawn with ordinary blending and no depth test,
  in a fixed order: its far side, its bubbles (these are light), its near side. Apart, the
  slabs are put in order each frame, the furthest from the camera first, each with its own
  bubbles between its two sides.
- The body is the only thing here that is stepped and not worked out exactly, so it is
  stepped in fixed steps whatever the frame rate. The same pull, slap and lift give the same
  body at 30, 60 and 120 frames a second to the last digit; with real sound the bands are
  read once a frame, so two frame rates differ a little, and the check allows 0.02.
- The body is held softly, not pinned: a band that pulls a corner draws the middle after it
  by a little under a third of the corner's move.
- A firmer body is pulled harder (by the square root of how firm), or Stiffness 100 would
  show half of the movement instead of 0.7 of it.
- The scene's `debug()` gives its long lists (`points`, `facing`, `stirred`, `bubbles`,
  `bubbleLit`, `bubbleHome`, `lattice`) only when one is asked for by name; they are not
  among its own keys, so reading the whole state every frame stays cheap.
- The checks make the body again from the arithmetic beside the scene, frame for frame,
  while the cube is whole (`remade`), and work out again what is drawn from the slabs'
  flight while it is apart (`reworked`).
- The slabs are rounded tiles of their own. Stacked, they are not the cube's skin point for
  point; the knock and the last landing hide the change.
- A step of the body moves every point by where the others were at the start of the step.
  Taking the points one after another, each seeing the ones before it already moved, lets a
  body that is pulled evenly drift out of its symmetry.
- The scene's `debug()` also gives `world`, `view` and `proj`: how the cube stands and how
  the camera saw the last frame. The checks carry every point of the skin, or of the four
  slabs as the arithmetic bends, squashes and turns them, to the canvas with these, and want
  the box they lie in to be the box the GPU drew, to within `BOX_GAP` pixels. That is what
  holds the slab's shader to `bent()`.

## The school of fish (`TimbreSchool`)

`overlay/school-of-fish.js` is the School of Fish effect, as `globalThis.TimbreSchool`: a few
hundred fish that flock for real, mill as a ball, a ring or a column, and bolt apart on a
thump of the mic. `factories/school-of-fish.js` is one line,
`VIZ_FACTORIES['school-of-fish'] = TimbreScene.factory(() => TimbreSchool.definition())`. The
control panel shows it as "School of Fish" (`VIZ_LABELS`). It offers:

- **The sound and the settings.** `loudness(bins, band, gain)`, `idle(b, t)` and `settle(v)`
  as the jelly has them. `countFor(density)` is how many fish there are: 96 at Density 0, 288
  at 50, 480 at 100, always the same number to each of the eight bands, and 50 for anything
  that is not a number.
- **One fish.** `fishShape()` is its points, the way each faces and its triangles, nose toward
  +x and back toward +y: a body of rings that closes at the nose, a forked tail and a fin on
  its back. The tail and the fin are flat and marked as fins.
- **The school.** `createSchool(seed)` is every fish there can be (`FISH_MAX`, 480): where it
  is (`p`), the way it heads (`d`), how fast it swims (`sp`), its size and band (fish `i`
  listens to band `i % 8`; the low bands are the big fish), its own tilted round of the ball
  (`axis`, `shell`) and its place in the ring and in the column (`off`, `off2`, `high`). It
  starts as a ball. Only the first `n` fish are stepped and drawn; `join(sc, from, to)` puts
  fish that come in when Density is raised beside fish already there, of their own band.
- **Steering.** `steer(out, sc, i, form, tight, loud)` is where the school wants fish `i` to
  swim: round with the rest, and toward its own place in the shape (`FORMS`: ball, ring,
  column; each leans toward the viewer by `LEAN`). It returns how far the fish is from that
  place. `flock(out, sc, n, i, whole, flame, gain)` is what the fish within `NEAR` (0.46) do
  to it: it is drawn toward them, turned the way they swim, and pushed off any that is too
  close. `wantOf(size, gain, hurry, flame, loud, dart)` is how fast it wants to swim.
- **Steps.** `stepSchool(sc, n, how)` is one step of `STEP` (1/60 s): each fish turns a
  little toward where it is steered, its speed goes toward the speed it wants, it moves, and
  its tail beats faster the faster it swims. `advance(sc, n, dt, how)` takes a step once half
  of it has come due, `STEPS_MAX` (6) at most in a frame, and forgets the rest; each step
  also remembers the syllable for the shimmer and steps the bubbles. `sc.left` is then how
  far the school is behind its steps, or ahead of them.
- **The fright.** `bolt(sc, n, strength, random, fresh)` sends each fish a share of the way
  to the edge of an egg-shaped space (`EGG`), away from the middle of the school, and gives
  it the speed that gets it there in a dash; `toEdge(sc, i)` is how far that edge is. A fish
  caught outside the egg bolts back in. Where a fish ends up is its `home`: alone, it loiters
  there (`wander`, `loiterTo`). `nextForm(form)` is the shape the school comes back as.
- **The shimmer.** `pulseOf(flame, trail)` is a syllable: how much louder it has just become.
  `roundOf(sc, i, form)` is how far round the school a fish is, and `heard(sc, round)` what
  it hears of the shimmer now: the syllable of that share of `ROUND_S` (0.7 s) ago, fainter
  the further round. `dress(A, B, sc, n, how)` is what each fish is sent to be drawn with:
  its size, its tail's beat, how far it has rolled onto its side, its band, its flash, its
  glow, how wide its tail swings, and how far on along its way to draw it (`lead`, which is
  `sc.left`): a fish is drawn where it will be, or was, between two steps.
- **The bubbles.** `createBubbles(seed)` and `stepBubbles(b, sc, n, pulse)`: bubbles leave
  the school from where a fish is, as fast as the syllable is loud, rise for `BUBBLE_S`
  (2.6 s) and are put away.
- **Room.** `needOf(sc, n, sway)` is the share of the frame the school needs: the furthest
  any fish reaches, tail and all, as the swaying camera sees it. `roomFor(need, enlarged)`
  and `zoomAfter(zoom, room, dt)`: needing more than `FILL` (0.96) of the frame, or enlarged
  by the Scene Size slider, it is drawn smaller at once, and grows back slowly.
- **Camera.** `orbitAt(t, drift)`, `swayFor(drift)`, `pxOf(height, zoom)`.
- `definition()`: the scene, for `TimbreScene.factory()`.

Things worth knowing:

- The fish are solid, drawn with the depth buffer, so they show over a bright backdrop as
  well as a dark one, and one fish hides another properly. The bubbles are light.
- All the fish are one instanced mesh. Where each is, the way it heads and the eight numbers
  `dress` makes for it are sent every frame; the vertex shader bends the fish into its
  swimming wave, rolls it and places it.
- The school is the only thing here that is stepped and not worked out exactly, so it is
  stepped in fixed steps whatever the frame rate: the same sound gives the same school, fish
  for fish, at 30, 60 and 120 frames a second. Frames never come exactly on time, so a step is
  taken once half of it has come due: a frame a little early or late is then still one step
  at 60 frames a second (two at 30), where a step taken only when all of it had come due
  would be none and then two, and the fish would judder. What is left over moves each fish
  along its way as it is drawn. Each fish looks at every other each step, so a step costs
  the square of the number of fish: a little over a millisecond at Density 100.
- With the mic and Idle animation both off no step is taken: the fish stop where they are.
  No time passes for the fright either, so a scattered school stays scattered, and streams
  back only once the mic has been on for the rest of the calm wait.
- Nothing comes from `Math.random`. A thump scatters the fish by the number of the thump, so
  the same thump scatters the same school the same way.
- When the school bolts and when it regroups is `TimbreHelix.createShatter`'s machine, as for
  DNA, Glass Prism and Jelly; Fright sensitivity and Regroup seconds are its two settings
  under names that fit fish. The shape it comes back as is the one after the shape it last
  was as a whole school, however often it was frightened on the way back.
- Fish streaming back hurry only while they are far from their place, so they do not overshoot
  it. For a moment on the way back the school can still need more than the frame, and is
  drawn smaller for it.

## The boids (`TimbreBoids`)

`overlay/boids.js` is the Boids effect, as `globalThis.TimbreBoids`: birds that sit in rows
on three wires, fly up as a flock with the voice, land in a pause, and are flushed by a thump
of the mic. `factories/boids.js` is one line,
`VIZ_FACTORIES['boids'] = TimbreScene.factory(() => TimbreBoids.definition())`. It follows the
school of fish closely. It offers:

- **The sound and the settings.** `loudness` and `settle` as the jelly has them.
  `countFor(density)` is how many birds there are: 36 at Density 0, 60 at 50, 84 at 100, the
  same number to each wire. `spreadFor(cohesion)` is how wide of the lead the birds' places
  are: twice as wide at Cohesion 0, half as wide at 100. `callOf(band, flame)` is a bird's
  call: its band (and a quarter more) or seven tenths of the voice, whichever is louder.
  `pulseOf(flame, trail)` is a syllable. `idle(band, t)` is a band with the mic off and Idle
  animation on: each swells for about a third of the time, to a quarter at most.
- **One bird.** `birdShape()`: a body with a head, closed at both ends, a tail, a beak and two
  wings, beak toward +x and back toward +y. Each point's `wing` says how far out along a
  wing it is (0 for all but the wings), with the sign of its side.
- **The wires.** `wireY(fl, w, x)` is how high wire `w` hangs at `x`: from its two ends
  (`WIRE_Y`), sagging in the middle, a little more for the birds on it (`load`), and swinging
  as a spring (`bounce`). `seatY(fl, i)` is how high a bird sits; `wirePoints(out, fl, w)`
  is the wire as the ribbon it is drawn as.
- **The flock.** `createFlock(seed, n)` is every bird there can be (`BIRDS_MAX`, 84) with
  what is its own: its size, its nerve, how long it stays up after its call, its place by the
  lead and the way it sits. `state` is 0 sitting, 1 flying, 2 coming home. `reseat(fl, n)`
  makes the rows for `n` birds: bird `i` is on wire `i % 3`, in seat `floor(i / 3)` from the
  left, and listens to the band of its stretch of wire. The middle wire's seats are half a
  seat along from the others', so that no bird sits right above another. With less room to a
  seat than a bird needs (`FIT`), every bird is smaller by as much (`fl.fit`: 1 up to 60
  birds, 0.72 at 84). Birds that join sit, birds that sit move to their new seats, and a bird
  in the air flies on.
- **Flying.** `leadAt(out, tau, flame)` is the lead, which wheels above the wires, wider and
  faster the louder it is. `placeOf(out, fl, i, wide, loose)` is a bird's own place: by the
  lead, or, in a fright, its own part of the air; always inside the air (`AIR`, `ROOM`).
  `takeOff(fl, i, hard, random)` sends a sitting bird up, the way it faces and forward, off
  the wires (in a fright, harder and any way), and springs its wire.
  `stepFlock(fl, n, how)` is one step of `STEP` (1/60 s) of the wires and the birds. A
  sitting bird takes off when its call is louder than its nerve, or in a fright. A flying
  bird flies at its cruising speed and steers by turning: toward its place, off any flying
  bird too close, the way the birds near it fly, and back from the edge of its air. It banks
  into its turn and beats harder to climb. `advance(fl, n, dt, how)` takes a step once half
  of it has come due, six at most in a frame; `fl.left` is how far the flock is behind its
  steps, or ahead.
- **Staying in the picture.** `HARD` is all the air there is, an egg a little larger than
  `AIR`: from `HARD_FROM` of the way out a flying bird loses its speed outward, and at the
  edge it has none, so it turns along the edge. However often the birds are frightened, no
  bird and its open wings leave the frame.
- **Among the wires.** A bird leaves by the front and comes home round the back. Until a
  flying bird is clear of the wires (above the top one, or well in front) it flies up and
  away from them on the side it is on (`OFF`), and below the top wire it does not cross them
  (`PANE`). A bird that has heard nothing for its `stay` comes home: over the top wire to
  above and behind its seat, then down and forward onto it, slowing, and `perch` puts it
  exactly there; it folds its wings and turns to sit as it sits over the next second. So it
  comes in flying toward us and pitches up to sit with its breast to us, and it passes no
  bird that sits. One that is called again as it lands, lands first and leaves from its seat.
- **How it is drawn heading.** A bird in the air is drawn turning as a bird turns: round, at
  most `YAW_MAX` radians a second, and up or down, never steeper than `PITCH_MAX`. So it is
  always level about its heading (but for its bank), and never heads straight up, where
  "level" means nothing.
- **The fright.** `fright(fl, n, random)`: every bird is up at once; one that was sitting
  leaves hard, one in the air is thrown off its way. While `how.loose` is set every bird
  stays up, flies faster and makes for its own part of the air.
- **What is drawn.** `dress(A, B, fl, n, how)` is what each bird is sent: its size, where its
  wings are in their beat, its roll, its band, how hard it beats, how folded its wings are,
  and a flash. The ripple of a syllable reaches a flying bird later the further behind the
  lead it is, and rolls it one way or the other.
- **Camera.** `orbitAt(t, drift)`, `swayFor(drift)`.
- `definition()`: the scene, for `TimbreScene.factory()`.

Things worth knowing:

- In silence, with the mic on, every bird ends up sitting, the wires stop swinging, and then
  every number the birds and the wires are drawn with has settled to a fixed value. What
  still moves is not theirs: the palette, which drifts with its own Colour speed, and the
  camera, which sways with Camera drift. (That is why the birds' colours do not drift with
  the clock, as the fish's do.) The checks that say "exactly still" turn both off.
- The voice is the mic's alone. With the mic off and Idle animation on, the kit's own idle
  swell is not heard as a voice: the bands move the birds, and most of them sit.
- The birds are one instanced mesh, solid, drawn with the depth buffer. The wires are thin
  ribbons that fade out toward their ends. They are see-through, so three.js draws them after
  the birds; they test depth and write none.
- The flock is stepped in fixed steps whatever the frame rate, a step coming due at its half,
  and a bird in the air is drawn as far on along its way as the flock is ahead of or behind
  its steps (`uLead`), as the school of fish does it. A step weighs the wires once, as it
  begins, so that every bird that sits through it sits on the same wire.
- With the mic and Idle animation both off no step is taken and no time passes for the
  fright: birds in the air stop where they are.
- Nothing comes from `Math.random`. A thump flushes the birds by the number of the thump.
- When a fright starts and ends is `TimbreHelix.createShatter`'s machine; Fright sensitivity
  and Settle seconds are its two settings under names that fit birds. (The machine waits at
  least 0.3 s of calm, so Settle seconds 0 is that.)
- The scene is made to fill the frame at Scene Size 100. Enlarged past that it is cropped, as
  the landscape scenes are: nothing here is drawn smaller to stay in.
- A folded wing is drawn as nothing: a sitting bird is its body, its tail and its beak.
- A bird's nerve starts at 0.10, so a band that sits at about 0.08 with nobody talking (hum,
  or a noisy room at a high Gain) keeps the boldest birds of its stretch in the air.

## The rose (`TimbreRose`)

`overlay/rose.js` is the Rose effect, as `globalThis.TimbreRose`: one rose, made in code,
that grows thorns and sprouts petals with the voice, and whose petals fly as a flock on a
thump of the mic. `factories/rose.js` is one line,
`VIZ_FACTORIES['rose'] = TimbreScene.factory(() => TimbreRose.definition())`. It follows the
boids closely. It offers:

- **The sound and the settings.** `loudness`, `settle`, `pulseOf` and `idle` as the boids
  have them. `countFor(density)` is how many petals there are: 40 at Density 0, 56 at 50, 72
  at 100. `keptFor(n)` is how many of them are always out (43%: 17, 24, 31).
  `thornFor(thorns)` is how long a thorn grows: nothing at Thorns 0, 0.26 at 50, 0.52 at 100.
  `callOf(band, flame)` is a folded petal's call: its band (and a quarter more) or 0.85 of
  the voice, whichever is louder. `thornCall(band, flame, j)` is how far out thorn `j` wants
  to be: its band, or a loud voice.
- **The stem.** One curve from its foot (`FOOT`) by a bend (`BEND`) to the head (`HEAD`),
  which it runs into the way the head faces. `curve(ro)` sets it from where the head has
  swayed to; `stemAt(ro, t)` is where it is a share `t` of the way up, the way it runs there
  and two directions across it; `stemRadius(t)` is how thick it is.
- **The head.** `createRose(seed, n)` is every petal there can be (`PETALS_MAX`, 72) with
  what is its own. `state` is 0 on the head, 1 flying, 2 coming home. `lay(ro, n)` lays the
  head for `n` petals: petal `i` is the `i`-th from the heart, about 137.5 degrees further
  round than the last, a little longer and wider, and listens to band `i % 8`. The first
  `kept` are out; each of the rest is folded away and has a nerve, greater the nearer the rim.
  `pose(ro)` says where each petal belongs just now: its base, the way it grows, its inner
  face, and how far it wraps round, how deep its cup is and how far its tip rolls back.
- **How far a petal leans out** goes by its rank among the petals now out: its rank over how
  full the head is (`ro.full`, which `fullOf` measures and a step follows). So the outermost
  petals of a small rose open as the outermost of a full one do, and as more unfurl the ones
  inside them stand closer. The inner ranks stand close and only the outer ones open
  (`LEAN`, `LEAN_FROM`): leaning out evenly from heart to rim, it read as a cabbage.
- **A step.** `stepRose(ro, n, how)` is one step of `STEP` (1/60 s). The head sways on its
  stem as a spring, more for a loud voice, and nods when it is knocked. The bloom opens with
  the voice and a little further on a beat. A folded petal whose call is louder than its
  nerve unfurls, stays out for its own time after its last call, and folds away to exactly
  nothing. A thorn follows its call, quickly out and slowly in; with the mic off
  (`how.mic` false) no thorn grows. `advance(ro, n, dt, how)` takes a step once half of it
  has come due, six at most in a frame; `ro.left` is how far the rose is behind its steps.
- **The ripple.** Each step remembers the syllable (`how.pulse`). `rippleAt(ro, ago)` is the
  ripple as it was: a petal `u` of the way to the rim leans out and flashes `WAVE_SPAN * u`
  steps later; a thorn and a leaf answer later the nearer the foot they are (`STEM_WAVE`).
- **The thump.** `scatter(ro, n, strength, random)` throws every petal off the head, out
  from its axis and along it; one already in the air is thrown off its way.
  `gather(ro, n, random)` starts them for home, from the heart outward over `HOME_OVER`
  seconds.
- **Flying.** `leadAt(out, tau, flame)` is the lead, which wheels round the box. A loose petal
  flies at its cruising speed and steers by turning, as a bird does: toward its own place by
  the lead (`placeOf`: to one side of the lead or the other, above or below, and kept inside
  the air: `AIR`, `ROOM`), off any petal too close, and the way the petals near it fly. Far
  from its place it flies faster, at its place slower. A petal is light: thrown faster than it flies, it soon slows (`BRAKE`). It
  heads the way it flies and tumbles about that way; its face is carried along from step to
  step, so it never spins about itself.
- **Staying in the picture.** `HARD` is all the air there is, an egg a little larger than
  `AIR`. From `HARD_FROM` of the way out a loose petal loses its speed outward by degrees;
  what it had along the edge is made up toward the speed it had (by `KEEP` times at most),
  so it turns along the edge and does not rebound. No petal, flying or coming home, passes
  the edge. However often the petals are thrown, none leaves the frame.
- **Coming home.** A petal makes for a point a little way along the way it will grow, then
  for its base, slowing as it comes. Near its place it turns to lie as it will sit, at
  `LAND_TURN` radians a second (`turnTo`). It lands (`perch`) when it is within `LANDED`
  of its place and no faster than `CATCH`; one that passes its place faster flies on and
  comes round. It lands as it is: what is left of its turn it makes on the head, at
  `SEAT_TURN` radians a second, so it is never turned at a stroke. It flashes, stays out a
  moment and then answers to the sound like any other.
- **How loose a petal is drawn** (`ro.loose`) is one number that eases, whatever the petal
  is doing: toward 1 in the air, toward how far it still has to come as it comes home, toward
  0 on the head. Its size (`AWAY`), its flatter shape (`FLAT`) and where its middle is drawn
  all go by it, so none of them changes at a stroke: not when a peak throws a petal that was
  landing, and not when it touches down.
- **What is drawn.** `bladeGrid()` is the one grid a petal, a leaflet and a sepal are drawn
  with. `dress(out, ro, n, look)` is what each is sent: the five sepals, the six leaflets,
  then the petals (its base, the way it grows, its inner face; its length, width, wrap, cup
  and roll; its rank, its flash, how grown and how loose it is). A loose petal is drawn
  `AWAY` of its size, flatter, about its own middle, rocking as it tumbles.
  `stalk(out, ro, look)` is the stem with the heart on its top, the sixteen thorns and the
  two leaf stalks, as one mesh worked out again each frame; `stalkIndex()` is its triangles.
  Each point says what it is: stem 0, the heart 1, a thorn 2. The heart is numbered next to
  the stem it joins, so that what is drawn between them is between green and gold.
  `leafAt(ro, m, flame)` is a leaf; `thornLength(ro, j, long)` how long a thorn is drawn.
- **Camera.** `orbitAt(t, drift)`, `swayFor(drift)`.
- `definition()`: the scene, for `TimbreScene.factory()`.

Things worth knowing:

- There is no model file. The rose that was here before was the wireframe of
  `overlay/assets/rose.stl`, with a group of "3D model" settings of its own
  (`config.stlObject`). Both are gone; a saved config that still has `stlObject` is read as
  before and the key is dropped.
- The head sways a little even in silence, so the picture is not exactly still then; the
  petals, the thorns and the bloom do come to rest (a folded petal and a thorn drawn in are
  exactly 0). With the mic and Idle animation both off no step is taken and the rose does not
  move; the camera's sway and the palette's Colour speed go on, as for every scene.
- The voice is the mic's alone. With the mic off and Idle animation on, the bands swell in
  turn and a few petals open and fold; the kit's own idle swell is not heard as a voice, and
  no thorn grows.
- The petals take the palette's colour (`uPal[0]`, a little further round toward the rim:
  `PETAL_HUES`), and a thorn's tip its band's. The stem, the leaves and the sepals are green
  whatever the palette is, with a little of the palette in it (`GREEN`, `GREEN_PALETTE`), so
  when the palette's colour is green the petals are green too. The heart is gold; it lies low
  under the petals and stands up when the head is bare.
- A blade is shaped in the vertex shader (`blade()` in `BLADE_VERT`): bent across round a
  cylinder, cupped along, its tip rolled back. Its face at a point is worked out there from
  the points beside it. Everything is solid and drawn with the depth buffer, both sides.
- When Density changes the head is laid again: every petal is back on it at once.
- Nothing comes from `Math.random`. A thump throws the petals by the number of the thump.
- When a thump starts and when the petals start for home is `TimbreHelix.createShatter`'s
  machine; Scatter sensitivity and Regather seconds are its two settings under names that
  fit a rose. (The machine waits at least 0.3 s of calm, so Regather seconds 0 is that. It
  calls the rose whole 1.5 s after the petals start for home. They set off over two seconds
  and take a second or so to land, so the last of them land about two seconds after that; a
  peak in that time is a new thump, and throws those that have landed too.)
- The rose is stepped in fixed steps whatever the frame rate, a step coming due at its half,
  and a loose petal is drawn as far on along its way as the rose is ahead of or behind its
  steps. The sound is read once a frame and a thump is taken in the frame that hears it, so
  after a thump the petals are not where they would be at another frame rate; with a steady
  sound and no thump the rose is the same at any.
- The scene is made to fill the frame at Scene Size 100. Enlarged past that it is cropped.

## The Christmas tree (`TimbreTree`)

`overlay/christmas-tree.js` is the Christmas Tree effect, as `globalThis.TimbreTree`: a lit
fir tree in the snow, whose star hears the voice, whose string of lights carries it down the
tree, whose baubles are a spectrum, and which a thump of the mic shakes the snow off.
`factories/christmas-tree.js` is one line,
`VIZ_FACTORIES['christmas-tree'] = TimbreScene.factory(() => TimbreTree.definition())`. It
follows the rose closely. It offers:

- **The sound and the settings.** `loudness`, `settle` and `idle` as the rose has them
  (with the mic off the bands swell in turn, from the lowest up). `countFor(lightDensity)`
  is how many lights are on the string: 48 at 0, 96 at the default of 60, 128 at 100.
  `glowFor(starGlow)` and `snowFor(snowfall)` are shares of the usual: 0 at 0, 1 at 50, 2 at
  100. `levelOf(bands, i)` is what tier `i` hears: its own place among the eight bands,
  between two of them, the lowest at the foot and the highest under the star.
- **The tree's shape.** `TIERS` is the six tiers of boughs, foot to top (how far out the rim
  reaches, how tall, the height of its base). A tier is a skirt with a rim of seven tips
  that hangs a fifth of its height below its base, each tier turned from the one below.
  `rimY(i)` and `rimR(i, phi)` are a rim's height and how far out it is the way `phi` round;
  `tierR(i, y, phi)` is how far out a tier's boughs are at a height (0 above its top and below
  its rim); `surfaceR(y, phi)` is how far out the tree reaches: its boughs, or between one
  rim and the next 0.92 of the line from rim to rim, along which a string hangs.
  `garland(n)` is the string: a spiral down that surface, 0.42 lower each turn, with `n`
  lights evenly along it (`at`, three numbers each, from the tree's foot; `u`, how far along
  the string each is; `wire`, the string's own path; `length`). `baubleSpots()` is the 42
  baubles: each one's tier, the way round it hangs (under a tip), its radius and which of
  seven colours it is. `tierGrid(snow)`, `driftGrid()` and `starPoints()` are the points and
  triangles of a tier (or the snow lying on it), the drift and the star; `driftHeight(x, z)`
  is the drift's height, and `snowAt(x, z)` is where falling snow lands: on the drift, or
  beyond it a little above the unseen ground (`FLOOR`), so that no flake is drawn at the
  bottom edge of the picture.
- **The tree's state.** `createTree(seed, n, snow)` makes a tree with `n` lights and Snowfall's share of the usual
  snow already in the air: what the star
  heard at each of its last 96 steps (`hist`), the star's own level, the lean of the trunk
  and its speed, sideways and toward the viewer (`lean`), how much snow lies on each tier
  (`snow`, 0 to 1) and whether it may lie (`lying`), what each tier hears (`level`), each
  bauble's swing, its speed and its inner light, each light's own twinkle, and every flake
  and clump (`flake`, `flakeV`, `on`). `lay(tr, n)` lays it again whole, as it was made;
  `restring(tr, n)` lays the string alone, which is all that Light density changes.
  `heard(tr, ago)` is what the star heard so many steps ago, between two steps too.
- **The thump.** `shake(tr, strength, random)` pushes the trunk, sets every bauble swinging,
  and makes each tier with snow on it throw clumps (eighteen at most, as many as it has
  snow), outward and down; the snow itself goes a moment later, the top tiers first.
  A clump still in the air from the last shake is left where it is. `resettle(tr)` lets the
  snow settle again; snow that a shake set going is all gone first, however soon that is. The scene calls them when the shatter machine
  says so: `shake` at 1 for a thump and at `JOSTLE` (0.6) for a peak while the tree is bare,
  `resettle` after the calm wait, and `lay` when the page had stopped drawing.
- **The step.** `stepTree(tr, how)` is one step of 1/60 s: the star follows the voice (up
  fast, down slowly) and what it heard is remembered; the trunk and each bauble are springs
  that come to rest; each tier's snow goes or settles; each bauble's inner light follows its
  tier, and a rise in the tier sets it swinging; flakes fall and sway, and one that lands
  starts again at the top while there should be as many (two more at most start in a step);
  clumps fall faster and faster, keep over the drift (`KEEP`), and end at the snow.
  `advance(tr, dt, how)` takes the steps that are due, a step once half of it is due and six
  at most. `how` is the voice (`flame`), a beat (`kick`), beats lately (`burst`), the eight
  bands and Snowfall's share (`snow`).
- **What is drawn.** `dress(out, tr, look)` works out everything that changes: each light's
  level (its twinkle, what the star heard when the voice now at that light was spoken, a
  beat by its own share, and the flicker while the tree rocks), its colour and its glow's
  colour and size; each bauble's place on its string, colour and inner light; where each
  tier's snow is drawn and how much of it; every flake as drawn (smaller to nothing toward
  the sides and the top of its air and as it lands); the star's own light, its glow, its
  rays and the light it throws; and the string's light. `look` gives the string's five
  colours and the baubles' seven (`pal`, `balls`), a beat, and Star glow's share.
- **Between steps.** What moves (the trunk's lean, the baubles, the flakes and the clumps) is
  drawn as far on as the tree is ahead of or behind its steps (`tr.left`), so that it moves
  evenly at 50 or 144 frames a second as at 60.
- **The camera.** `swayFor` and `orbitAt` as the rose has them.

Worth knowing:

- The boughs, the snow, the trunk, the drift, the presents and the star are three.js's own
  lit materials, so the star's light (a point light that casts shadows) and the string's
  (one more, in front of the tree) light them. What is drawn many times over has a small
  shader of its own: a light of the string, its glow (added light, a disc that faces the
  eye), a bauble and a flake. The render suite draws one of each alone to check them.
- With the mic off and Idle animation on, the kit's slow swell stands in for the voice, so
  the star and the string breathe; a beat and a thump are the mic's alone. With the mic and
  Idle animation off no step is taken: the snow hangs in the air.
- The string's lights are sent where they are only when the string is laid; everything else
  that is sent is sent every frame.
- Clumps of snow fall straight through the boughs below them, and the lowest boughs reach a
  little past the drift at the front.

## The Halloween lanterns (`TimbreHalloween`)

`overlay/halloween.js` is the Halloween effect (id `halloween-jack`), as
`globalThis.TimbreHalloween`: three jack-o'-lanterns with real candles inside, a big one in
the middle that hears the voice and a small one on each side that hears the low or the high
end of the sound, bats that circle them, and a thump of the mic that blows the candles out.
`factories/halloween-jack.js` is one line,
`VIZ_FACTORIES['halloween-jack'] = TimbreScene.factory(() => TimbreHalloween.definition())`.
It follows the Christmas tree closely. It offers:

- **The sound and the settings.** `mostFor(batCount)` is how many bats there are at most: 8
  at 0, 20 at the default of 50, 32 at 100. `glowFor(candleGlow)` is how far the sound swings
  the candles: 0 at 0, 1 at 50, 2 at 100. `heardOf(bands, mix, gain)` is what a small lantern
  hears of the sampler's three wide bands (`micBands`, or null), times Gain, held to 0..1:
  the left lantern's mix `LOW_MIX` is 1.3 of `bass`; the right's `HIGH_MIX` is 0.4 of `mid`
  and twice `treble`, so that a voice, which has little above 3.77 kHz, lights it too. On the
  recorded signals of `tools/input-replay.mjs`, followed as a candle follows them, speech
  keeps the left lantern between 0.15 and 0.92 and the right between 0.10 and 1.0 (the tenth
  and ninetieth of a hundred), and a band keeps the left at 0.95 to 1 and the right at 0.61
  to 0.88. `idle(k, t)` is a small lantern's swell with the mic off and Idle animation on;
  the two take turns and never swell together. The big lantern hears the kit's `audio.flame`.
  It reads neither `slices` nor `frequencies`.
- **The lanterns' shape.** `LANTERNS` is the three: where each stands, its size (the big
  one's radius is 1, the small ones' 0.46 and 0.38), how far it is turned, its face, and how
  long after the calm wait it is relit (0, 0.55 and 0.95 seconds). `skinPoint(out, u, v,
  radius)` is a point of a lantern's skin: squat and boxy, fourteen fat lobes with sharp
  creases, one lobe in the middle of its front, dented round the stem; `skinGrid` is those
  points on three.js's sphere grid. A lantern is three skins: the shell, the flesh inside it
  (so that the cut has a thickness), and the glowing inside. `faceHoles(face)` is a face's
  openings as polygons in face units (`grin`: two eyes, a nose, a toothed mouth and a star on
  each side; `round`; `sly`), `onMap(fx, fy)` where a face point lies on the map of the
  shell laid out flat, and `cut(face, fx, fy)` whether a face point is cut.
- **The night's state.** `createNight(seed)` makes a night: what each candle hears
  (`level`), how lit it is (`lit`), whether it should be (`want`), how long before it catches
  again (`wait`), a relit candle's flare, the bats' fright (`scare`, which sets how fast they fly
  and how many come out, and `fright`, the same followed at 8 a second, which sets where they
  fly, so that a thump makes them bolt rather than jump), each bat's own ways
  (`bat`) and where it is (`ang`, `beat`, `presence`), and every wisp of smoke (`age`, `life`,
  `puff`). `lay(st)` lays it again whole, as it was made.
- **The thump.** `blowOut(st, random)` puts every candle out until it is relit; a candle
  that was lit starts a column of six wisps of smoke from its lantern's top, unless its last
  smoke is still rising; the bats take fright. `relight(st)` sets each candle that is out to
  catch again its own time after the calm wait. The scene calls them when the shatter
  machine says so: `blowOut` for a thump and for a peak while the candles are out or catching
  again, `relight` after the calm wait, and `lay` when the page had stopped drawing. The calm
  wait is the machine's own rule, as in every thump scene: the candles stay out until the
  level has been under the threshold for Relight seconds (at least 0.3), and a peak meanwhile
  starts the wait again.
- **The step.** `stepNight(st, how)` is one step of 1/60 s: each candle follows what it
  hears (up fast, down slowly), catches when its wait is over (with a flare) and goes out or
  catches at its own rates; the fright passes, but not while the candles are out; as many bats
  come out as `batsOut(most, flame, burst, scare)` says (15% of Bat count's in silence, up to
  half of them more for a full voice, for beats lately and for a fright), and each goes round
  faster for the voice, a beat and a fright; the smoke rises. `advance(st, dt, how)` takes the
  steps that are due, a step once half of it is due and six at most.
- **Where a bat is.** `batPlace(out, a, R, h, dir, scare)` is a bat on a flat oval round the
  lanterns, nose first; one whose round would take it through a lantern rises clear over it;
  a fright sends it a fifth wider and 0.3 higher. The ovals are sized so that every bat, at
  rest and in a fright, with its wings at their widest, keeps inside the frame with a margin
  wherever the camera sways (`npm run verify` measures 0.93 of the way to an edge at Camera
  drift 100). At a Scene Size above 100 the frame itself is larger than the canvas and no such
  promise is made. `wingGeometry(THREE)`, `batPose(o, bat, w, side)` and `BAT_LOOK` are a bat as
  it is drawn: its right wing, a part posed on an `Object3D` (every scale positive: the left wing
  is the right one turned half round the body, since three shades a mirror made by a negative
  instance scale as the wing's underside), and its colours. The render suite draws one bat alone
  with them.
- **What is drawn.** `dress(out, st, look)` works out everything that changes: each candle's
  light (an ember of 0.2 with a flicker while it is lit, its sound on top by Candle glow, a
  beat and a flare), the light it throws, the glow of its inside, shell, flesh and flame, the
  big candle's bloom; each bat's place, heading, wing swing and size (nothing when it is not
  out); each wisp's place, size, stretch, lean and strength. What moves is drawn as far on as
  the night is ahead of its steps.
- **The camera.** `swayFor` and `orbitAt` as the tree has them: 0.2 radians each way at
  Camera drift 50, once in about 29 seconds.

Worth knowing:

- Each candle is a point light that casts shadows, marked a practical, so each lantern throws
  its own face onto the kit's unseen ground; the shell's cut is an `alphaMap` with `alphaTest`
  0.5, which the kit's shadow guard keeps. A point light's shadow map is a cube: each face is 1024
  square for the big candle and 512 for a small one, and three lays the six faces out on one sheet
  four faces by two, 4096 by 2048 and 2048 by 1024, about 64 MiB and 16 MiB each with its depth
  (worked out from three's allocation, not measured). Three shadow-casting lights are the most any
  scene has; measured on the 16:9 page a frame costs about 1.2 times the Christmas tree's.
- The candles' shadow bias is small (`SHADOW_BIAS`: -0.0005, which three takes as a share of the
  light's reach of 22, so about a hundredth of a unit, and a normal bias of 0.005 radii). With the
  spike's -0.003 and 0.03 the candlelight leaked onto the ground under every lantern's belly as a
  bright scalloped rim.
- Each candle lights the other lanterns as if its own shell were open, for the shells do not
  receive shadows (the small lanterns' inner sides brighten with the big candle). It is left so;
  see the design's "Left alone, and known".
- The smoke is added light: one instanced mesh of wisps with a small shader of its own, a soft
  wavering streak that faces the eye. The kit's warm afterglow leaves a reddish trail under each
  rising wisp. The render suite draws one wisp alone to check its shader.
- The palette does not colour it: the pumpkins are orange, the candlelight warm and the bats
  dark violet whatever the palette, as the old effect was.
- With the mic and Idle animation off no step is taken: the candles stop flickering and the
  bats hang where they are. The kit's afterglow of the last bright moment takes a second or two
  to fade before the picture is still.

## The Spring cherry tree (`TimbreSpring`)

`overlay/spring.js` is the Spring effect (id `spring-blossoms`), as `globalThis.TimbreSpring`: a
cherry tree in blossom on a floating grassy mound, which the voice bends as a wind from the left,
whose eight main boughs are eight runs of the log bands from 84 Hz to 4.4 kHz, whose petals blow off, settle and are
lifted again, and which a thump of the mic strips into a ring of petals.
`factories/spring-blossoms.js` is one line,
`VIZ_FACTORIES['spring-blossoms'] = TimbreScene.factory(() => TimbreSpring.definition())`. It
follows the Halloween lanterns closely. It offers:

- **The sound and the settings.** `shareFor(petalDensity)` and `windFor(windStrength)` are shares
  of the usual: 0 at 0, 1 at 50, 2 at 100. `ringFor(share)` is how many petals a thump makes into
  its ring: 200, 400 and 600 at Petal density 0, 50 and 100. `runOf(b)` is the run of log bands
  bough `b` hears, three bands from band `2 + 3b` (`BAND_RUNS`): the lowest bough 84 to 137 Hz, the
  highest 2.7 to 4.4 kHz, where a speaking voice is, as the phosphor takes its runs. `loudness(bins,
  band, gain)` is the mean of that run (each 0 to 255) times Gain, at most 1. `idle(b, t)` is a bough's swell with the mic
  off and Idle animation on: the boughs swell in turn, the lowest first, each 1.8 s after the one
  below. The wind is the kit's `audio.flame`; a beat (`audio.kick`) is a sharper puff in it. It
  does not read `slices`; it reads the log bands only through `loudness`, by runs of three (the scene's
  one line that hands it `frequencies` is mirrored in `tools/input-readers.mjs`, group 9). `leastFor(px, visible)` is a petal's
  least length in the scene's units, for a canvas `px` pixels tall on the screen that shows
  `visible` units: six pixels.
- **The tree.** `TREE` is the tree grown once by `growTree(SEED)`, the spike's tree: a trunk on
  the mound (`moundHeight`, `moundQ`), four limbs, eight main boughs, three branches to a bough
  and three twigs to a branch (109 pieces), the canopy kept inside a low dome (`DOME`); and 344
  clusters of blossom along them (four to a twig, two to a branch, one to a bough). Each piece
  knows its turn at rest and in its parent's frame, the axis it bends about (across its length and
  the wind) and flutters about, how straight across the wind it lies, and its spring; each cluster
  where it sits on its piece, its turn, tint, how far out it is (`reach`) and its bough's band.
  `poseTree(q, p, th, fl)` poses it, each piece bent `th` and fluttered `fl` at its foot in its
  parent's frame, with quaternions (`qMul`, `qAxis`, `qTurn`, `qBetween`, `qEuler`), and
  `compose` makes an instance matrix as three.js does. Nothing of the tree is a three.js
  hierarchy, so that where everything is drawn can be checked under Node.
- **The day's state.** `createDay(seed)` makes a day: its own generator's state (`rand`, kept as a
  number, so a day can be made again), what it heard at each of its last 96 steps (`hist`), the
  breeze, a beat's puff, a thump's blast, the ring's spin and the push of the ring letting go, each
  band (`level`), each piece's bend and its speed (`th`, `thv`), each cluster's bloom, whether it
  should be in bloom, its wait, and its stripping, and every petal (`mode`: off, in the air, lying,
  sinking or in the ring; where it is, its speed, its turn, size, age and ring). `lay(st)` lays it
  again whole. `heard(st, ago)` is the voice `ago` steps ago; `gustAt(st, x)` is the gust at `x`
  across the canopy, the voice as long ago as a gust takes to come from the windward edge (a
  crossing, from -2.5 to 2.5, a second); `frontAt` is how much more it blows there than 0.8
  downwind; `windAt` is the wind on the tree there: the idle air (`idleAir`, a light slow wave
  from the left), and, for Wind strength's share, 0.45 of the breeze and the gust, and 1.3 of a
  thump's blast.
- **The thump.** `strip(st, strength, share)` is the great gust: every cluster with blossom is
  stripped over 0.35 s, the gust crossing the canopy from the windward side to the lee in 0.3 s,
  and what blossom it had goes into a ring of petals round the tree (`ringFor`, so many fewer for a
  tree half in bloom); the blast whips the tree and the ring spins up. `rebloom(st)` is the calm
  wait over: the ring lets go downwind and each bare cluster opens again 0.15 s, plus 0.25 s for
  each band up, plus 0.5 s for its reach, from now, so the low boughs first and each from the trunk
  outward; a cluster the great gust is still stripping then (at a short Rebloom seconds) gives the
  rest of its petals to the wind, not to the ring that has let go. The scene calls them when the
  shatter machine says so: `strip` at 1 for a thump, and
  for a peak meanwhile at `jostleOf(st)` (`JOSTLE`, 0.5, on a bare tree, which spins the ring up;
  `REGROW`, 0.7, while it blossoms again, which strips it again), `rebloom` after the calm wait,
  and `lay` when the page had stopped drawing. The calm wait is the machine's own rule, as in every
  thump scene: the tree stays bare until the level has been under the threshold for Rebloom
  seconds (at least 0.3), and a peak meanwhile starts the wait again.
- **The step.** `stepDay(st, how)` is one step of 1/60 s: the voice and a beat's puff are
  remembered; the breeze builds (1.2 a second) and dies (0.45); each band is followed (up 18, down
  4); a thump's blast rises toward what the thump asked for at 10 a second while that dies at 1.6,
  so the tree whips quickly but not at once; each piece springs toward `FLEX` times how far across
  the wind it lies times its wind (`windAt`), in two half steps of a damped spring (`swing`, damped 0.3), and
  flutters; each cluster is
  stripped, waits or opens (4 a second); the wind takes petals (`spawnRate`: 1.9 a second tried in
  still air, most of them refused (about 0.4 a second come off), many more for the gust over the canopy and for its front, times Petal density's share,
  while fewer than 160 times that share are in the air), each from a cluster in bloom, most
  likely where the gust blows and most of all at its front; and every petal moves. `advance(st,
  dt, how)` takes the steps that are due, a step once half of it is due and six at most. `how` is
  the voice (`flame`), a beat (`kick`), the eight bands, and Petal density's and Wind strength's
  shares.
- **The petals.** In the air a petal takes the wind's speed (each catches its own share of it),
  falls, tumbles, and is lifted a little by the gust; the wind on it dies in the lee of the tree
  (by x = 2.4 at the middle, `leeOf(z)`), where the air takes it down, so that it settles on the
  mound's lee side or on the unseen ground just past it. Lying, it turns flat over 0.15 s; a later
  gust over 0.32 lifts it off the mound again (not in the lee). More than 140 times Petal density's
  share on the mound and those that landed first sink away; one past the mound sinks after 3 s. A
  sinking petal shrinks to nothing over 1.2 s where it lies, which is the only way one goes: no
  petal is ever taken away in the air. A petal keeps inside a room the picture always shows
  (`WEST_MOST`, the lee edge, `CEIL`, `ZMOST`); one the ring lets go beyond it is brought back
  softly (`KEEP`). In the ring a petal is pulled (more and more over 0.4 s) toward its place on a
  tilted ring, low in front and high behind, going round at its own speed times the ring's spin.
- **What is drawn.** `createSheet()` is the arrays `dress(out, st, look)` fills: the instance
  matrix of every piece, cluster and petal, each cluster's colour and its glow (its band's, and the
  gust's flash). A cluster is as large as its bloom (a deeper pink while small), swells and glows
  while its band sounds, and is combed downwind by the gust it is in (taking it up at 8 a second,
  `COMB_RATE`); a gust turns its pale, sunlit
  side to the eye by how much the gust blows over the breeze, so steady music does not turn the
  canopy white; the comb and the flash follow Wind strength at 6 a second (`LOOK_RATE`, the day's
  `windLook`), so moving it does not jump the canopy. A petal is drawn at least `look.least` long. What moves is drawn as far on as the
  day is ahead of its steps.
- **As drawn.** `woodGeometry(THREE)` is a piece of wood, a tapered column from its foot to its
  top; `bunchGeometry(THREE)` is a cluster: seven balls, so its outline is lumpy;
  `paintFlowers` covers it in five-petalled blossoms with deep pink eyes, eight to a ball's
  map, on a paler pink; `petalGeometry(THREE)` is a petal, notched and cupped; `blossomShader` and `petalShader`
  add the glow, the flash and a rim lit by the low sun, and the sun shining through a petal, and
  `blossomMaterial` and `petalMaterial` are the materials the scene makes with them. The render
  suite draws one cluster and one petal alone with them.
- **The camera.** `swayFor` and `orbitAt` as Halloween has them: 0.1 radians each way at Camera
  drift 50, once in about 42 seconds.

Worth knowing:

- The sun is one spot light marked a practical, behind the tree and to the windward side, with a
  2048 shadow map; the mound, the wood, the blossom and the petals cast, and all of them take shadows (a
  petal lying in the canopy's shadow is shaded; stills at 1920 and in the 300 box showed no speckle). The blossom's shadow is
  drawn through dapples (`paintDapple`): three.js gives a caster's own shadow material the caster's
  `alphaMap` and `alphaTest` before every shadow it draws (none, for the blossom), so the blossom's
  `onBeforeShadow` puts the dapples back on its `customDepthMaterial`, after the kit's guard. The
  blossom's own `alphaTest` is a hair above 0 (1e-4: nothing of it is that clear, so its picture is
  as without), so neither three's copying nor the dapples put back cross 0, and the shadow material's
  `version` does not change from frame to frame (three bumps it when `alphaTest` crosses 0, and
  would look its program up again each time).
- The shadow bias is the spike's (`SHADOW_BIAS`: -0.0015 of the spot light's depth, and a normal
  bias of 0.025), chosen by measuring: the trunk's shadow reaches its foot at every bias tried (0 to
  -0.004), and a smaller bias draws a dark line of the mound's own shadow along its rim. The render
  suite draws the mound alone under the scene's sun to hold the rim to the ground beyond it.
- The palette does not colour it: the bark is dark, the blossom pink and white and the grass green
  whatever the palette, as the old effect was.
- With the mic and Idle animation off no step is taken: the tree stops swaying and the petals hang
  where they are. The kit's afterglow of the last bright moment takes a second or two to fade
  before the picture is still.
- The frame is lower and taller than the spike's (4.5 high round 1.3 up, not 4.3 round 1.45), so
  that petals lying at the front of the mound keep clear of the bottom edge when the camera sways
  its furthest.

## The Summer sea (`TimbreSummer`)

`overlay/summer.js` is the Summer effect (id `summer-tide`), as `globalThis.TimbreSummer`: a
patch of sea at sunset seen through a wide soft-cornered window, whose swell answers the voice through eight
bands of depth, and which a thump of the mic turns into a great wave that breaks toward the
camera. `factories/summer-tide.js` is one line,
`VIZ_FACTORIES['summer-tide'] = TimbreScene.factory(() => TimbreSummer.definition())`. It
follows the Spring cherry tree closely. It offers:

- **The view and the window.** The camera looks 8 degrees down at a frame 8 wide and 4 high
  (`FRAME`), as wide as the narrowest page, so the frame's height sets the camera's distance on
  every page and the camera is at `CAM0` unless it drifts. Everything is seen through a window
  fixed in the camera's own view, as wide as the spike's: `windowAt(u, v)` is 1 inside a wide
  soft-cornered shape (`WINDOW`: half width 0.86 of the canvas's own half width on every page,
  half height 0.92 of the frame's centred 0.02 up, |u|^6 + |v|^6 = 1, faded over its last 0.09),
  0 outside it; u is 1 at the canvas's side (the frame's, on the narrowest pages), v at its top.
  The shaders use the same rule on every part, so nothing is ever drawn outside the window, at
  any setting or drift; its edge reaches 0.939 of the way to the edges of the narrowest canvas.
- **The sound and the settings.** `shareOf(v)` is Wave amplitude, Sun size and Sparkle rate as
  shares (0 to 1, a half by default); `skyOf(v)` Sky glow's (all of it by default); `driftOf(v)`
  Camera drift's (none at 0, the usual at 50, twice at 100). `runOf(b)` is the run of log bands
  band of depth `b` hears, three from band `2 + 3b` (`BAND_RUNS`): the farthest 84 to 137 Hz, the
  nearest 2.7 to 4.4 kHz, as Spring's boughs. `loudness(bins, b, gain)` is the mean of that run
  (each 0 to 255) times `gain`, at most 1; the scene hands it no Gain (1), so the voice's pattern
  is the same however loud it comes in (a hot mic or Gain at 200% no longer flattens it): Gain
  raises the whole sea through the kit's level, which carries it. The level and the voice are the
  kit's `audio.level` and `audio.flame`; treble and bass the sampler's `micBands` (none without
  the sampler: it makes no wide bands of its own). It does not read `slices`; it reads the log
  bands only through `loudness` (the scene's one line that hands it `frequencies` is mirrored in
  `tools/input-readers.mjs`, group 10). `idle(b, t)` is what row `b` asks with the mic off and
  Idle animation on: the bands rise in turn, from the far one in, each 1.7 s after the one beyond.
- **The ear.** On speech every band rises and falls with the voice, so `hear(st, how)` takes each
  band against its own running average and spread (followed at 0.25 a second, learnt only while
  the level is over 0.08; the spread at least 0.02 as a square, so that after a sound held steady
  for a minute one band a hundredth louder moves a row 0.26, not 0.69, of the 2.3 a row spans),
  takes out what is common to all eight, and scales what is left (the shape of the moment) by its
  own running size (0.5 a second, at least 0.12): 0.55 of
  it, shown while the level is over 0.15 (in at 8 a second, out at 12). Beside it, the voice's
  colour (`tone`: each band's average against the mean of the eight's) is shown while the voice is
  there (in at 3 a second, out at 0.6, so it holds between syllables): a voice with little below
  its pitch keeps the far sea calm, a deep one or music stirs it. A row is the two together, held
  to -1 and 1.3, and followed at 9 a second up and 3.5 down. Equal bands make no row stand out.
  `resetEar(st)` makes the ear new when the sea is laid. When the page has stopped drawing for over
  a second (`GAP_S`, as the shatter machine counts a gap) the ear keeps what it learnt: starting it
  again made the rows sit at their limits in a fifth of the frames for three seconds after.
- **The swell and the light.** `swell(st, how)`: the whole sea follows the level (2.2 a second
  up, 0.6 down) and is lifted by the voice (14 up, 3 down); band of depth `b` swells by its share
  of its distance from the camera (`zoneD(b)`): 0.0062, and 0.0125 of the level and 0.0105 of
  the voice more, times its row's share (1 + row, at least 0.2: `ROW_LEAST`; at most 2.3, as a row
  is held to 1.3), times Wave amplitude's
  (0.4, and 1.2 more for all of it), followed at 5 a second up and 2 down. Crests roll in every
  3.4 s in silence and every 2.3 s when it is loud (counted in crests and kept below 64, so that
  each crest's own shape comes round whole), long and slow far out and short near (`LAW`), each
  crest coming and going along its length its own way, beside a cross swell at 0.8 of their
  pace. Whitecaps break on the crests of a band that stands out while the voice is up (`CAPS`),
  and on every crest when it is loud (`CAP_ALL`). Treble over its own floor (which rises to it at
  3 a second and falls at 0.05), times 14 and Gain, sets the glints twinkling (followed up at 10,
  down at 3); bass over its floor, times 3.5 and Gain, and the voice make the sun breathe (0.55
  and 0.45, up at 6, down at 1.5). What is shown of the twinkling is (0.15 + 0.85 of it) times
  (0.3 + 1.4 of Sparkle rate), at most 1.3 (`twinkleOf`); the glints change 3 and up to 7 more
  times a second. `looks(st, how)` eases Wave amplitude, Sun size, Sparkle rate, Sky glow and
  Camera drift toward their settings at 6 a second (`LOOK_RATE`), so a setting moved in one go
  does not jump the picture; `snapLooks` puts them on the settings when the scene starts.
- **The great wave.** `waveAt(out, tau, hc)` is the wave at a place whose own time is `tau` and
  full height `hc`: it rises over 1.8 s from z = -15.5, steepens from 1.0 s to 2.15 s, curls
  from 2.0 s to 2.75 s (when its crest's foot is at z = -3.4), plunges to 3.2 s (losing a quarter
  of its height) and collapses from 2.9 s to 3.75 s to 0.12 of what is left, which sinks away from
  4.95 s to 5.95 s (`TDONE`); it rolls on, slowing to a stop. It breaks first at x = -1.2 and
  peels to both sides at 0.09 s a unit (`tauOf`), and is done with once its furthest column (at
  x = 12) has sunk away too, 7.14 s after the thump (`T_OFF`), so nothing of it goes at once. `hcOf(st, x)` is its height there: 1.7 at the usual strength where it is highest,
  0.88 of that at Wave amplitude 0 and 1.12 at 100 (so that its peak stands inside the window),
  lower at its sides, its crest uneven by 3% and 2%. `controls` and `sampleProfile` are its
  profile, eight points through which the sheet is drawn by Catmull-Rom, seven points to a
  stretch: a long back, the crest, four points of the face that curl over into the lip and the
  barrel's inside, and the face's foot; the vertex shader does the same from the columns.
  `whiteFront` is the whitewater's front and its height as it runs in. `waveCols` tells the sea
  and the sheet the wave column by column (48 across, from x = -12), each from its own time.
- **The thump and the calm.** `thump(st, strength)`: a new wave from the horizon; another while
  it rises makes it stronger (followed at 2 a second, not at once); one while it breaks churns
  the sea more (`BOOST`) and throws spray; one after it, while the sea is still churned, is a new
  wave, and what was churned stays where it is and fades (`churnOld`). `calm(st)` is the calm wait
  over: the sea settles once the wave is done with and it has stayed churned 1.6 s more
  (`HOLD_S`), over 4.5 s (`SETTLE_S`); a wave that starts again takes it back. `heedGap(st, reset)`
  is the page having stopped: if the shatter machine started again, the sea settles in its own
  time, nothing snatched away; the ear keeps what it learnt. The scene calls them when the machine says
  so: `thump` at 1 for a thump, and at 0.8 for a peak while a wave is on (0.65 while the sea is
  only churned; `JOSTLE`); `calm` after the calm wait and when the machine resets. The calm wait
  is the machine's own rule, as in every thump scene: the level under the threshold for Settle
  seconds (at least 0.3), a peak meanwhile starting it again. At Settle seconds 0 it ends about a
  third of a second after the thump, while the wave still rises; the sea still waits for it to run
  in.
- **The churned sea, the spray and the mist.** `waveStep(st)`: the churn rises at 4 a second as
  the lip lands and the whitewater runs in, is held at 0.5 until the sea settles, and falls at
  0.45 (0.7 while it settles); the mist the same (3, 0.32, 0.35, 0.6); the foam breaks into lace
  0.25 s into the run-in (at 0.8 a second) and goes on doing so while the sea stays churned; it
  mends at 1.5 a second once the churn has gone. Churn, mist and lace under 0.002 are none. Spray
  is a pool of 1200 drops (`SPRAY_MOST`): spindrift blown back off the crest as it rears and curls,
  drops thrown where the lip lands, and spray off the whitewater's front, each falling at 6.5 and
  slowed at 0.6 a second, coming in over 0.1 s and going out over its last 0.25 s (and, if it
  falls into the water, over at most 0.25 s from where it is), so none blinks; three drops a column
  where the lip lands (`BURST_N`) and a few off the front (`FRONT_P`), each drawn as a short soft
  streak (0.025 s of its path, at least 1.6 pixels across, 0.65 opaque: `SPRAY_LOOK`), more mist
  than rain. The mist is a pool
  of 48 puffs, rising where the lip lands and drifting back out to sea; a haze puff now and then
  while the sea is churned.
- **What is drawn.** `createSheet()` is what `dress(out, st)` fills: the wave's columns, each
  band's swell and whitecaps, the phases for the shaders (`phasesOf`: each sine of `PH_RATES`
  wrapped at a turn, each noise's drift of `SCROLL` wrapped at the noise's period of 256 cells, so
  a shader's floats stay small on a source left open for days), the swell in crests and the cross
  swell's phase, the sun (`sunRadius`: its radius 0.018 of its distance at Sun size 0, 0.045 at 50,
  0.072 at 100, a twentieth larger for a breath), where it sits (its middle 0.72 of its radius over
  the horizon), its glow (a halo 2.8 times the sun's width across, more for a breath), the sky's share, the glints,
  the lace, the whitecaps, the camera's drift (`orbitAt`: 0.045 radians on a wave once in 70 s
  and 0.018 once in 27 s at Camera drift 50), every drop of spray and puff of mist, and the sail.
  Everything is drawn as far on as the sea is ahead of its steps.
- **The step.** `stepSea(st, how)` is one step of 1/60 s: the ear, the looks, the swell and the
  light, the wave, the spray and the mist. `advance(st, dt, how)` takes the steps that are due, a
  step once half of it is due and six at most.

Worth knowing:

- The sea is one grid fitted to the view, its height worked out in its vertex shader (the swell,
  the wave's draw-down and roller, the churn); its colour (the sky's reflection, the light through
  the crests, the glitter path, the foam and lace, the whitecaps, and a bank of fresh whitewater
  just behind the running front) in its fragment shader. The great wave is a sheet of 121 columns
  and 50 points a profile, shaped in its vertex shader from the columns: nothing of it is rebuilt
  on the CPU, so a thump costs about what talking does. Its face is lit through only toward the
  crest and the lip's tip and darkens toward its base, with fine streaks that curve with it; as it
  plunges and collapses it folds into foam from the top, which billows and fades softly (no
  hard-edged holes). The render suite draws the sheet alone and holds its silhouette to the
  arithmetic's profile.
- The sail is drawn after the sea and into its depth: in front of the far sea, behind nearer swell
  and the wave.
- Every part is in the scene from the first frame (the sheet folded to nothing, one drop of spray
  drawn unseen), so no program is made when the first thump comes. The spray and the mist are sent
  to the GPU only while there is some.
- Its colours are its own: the palette does not recolour it.
- The sky is a band of real colour, normally blended, so the scene stands on a light backdrop as
  well as a dark one; at Sky glow 0 it is gone and the sun, its glow and the sea stand alone. The
  sun's glow is added light; the mist veils the sky only as much as there is sky.
- With the mic and Idle animation off no step is taken: the sea and the camera's drift stop. The
  kit's afterglow of the last bright moment takes a second or two to fade before the picture is
  still, and its slow tail on the sun's glow leaves a few pixels a level off a while longer.
- The gull of the spike is gone (see the design).

## The Autumn ring (`TimbreAutumn`)

`overlay/autumn.js` is the Autumn effect (id `autumn-leaves`), as `globalThis.TimbreAutumn`: a
fairy ring of toadstools on an oval clearing of forest floor, lit by a low shaft of light through
unseen trees, whose toadstools answer the voice through eight voices round the ring, which leaves
fall on and swirl round, and which a thump of the mic makes puff its spores and duck into the
litter. `factories/autumn-leaves.js` is one line,
`VIZ_FACTORIES['autumn-leaves'] = TimbreScene.factory(() => TimbreAutumn.definition())`. It
follows the Summer sea and the Spring cherry tree closely. It offers:

- **The view.** The camera looks 25 degrees down at a frame 8.9 wide and 3.21 high (`FRAME`,
  centred at (0, 0.58, -0.6)), as wide for its height as the 1920 page's drawing area, so on the
  2:1 pages (the 1440 and the 300x220) the width sets the distance and there is room above and
  below. `project(out, x, y, z, orbit, aspect)` is where a place falls in the view, swung by the
  drift. `ceilAt(x, z)` is the height at which a place there is seen 0.84 of the way up the view
  (`CEIL_V`), the least over the camera's drift (as far as Camera drift 100 takes it, 0.2 radians:
  `ORBIT_MOST`); over the clearing the 1920 page's view is always the lower of the two shapes, so
  only its three drifts are worked out (`CEIL_CAMS`; verify holds that over the whole clearing).
  The leaves and the spores keep 0.1 under it (`CEIL_MARGIN`), and the motes drift lower still
  (verify holds them at least 0.05 under that), so nothing is ever drawn at a canvas's edge on any
  page. `orbitAt(t, share)` is the camera's drift: 0.075
  radians once in 105 s and 0.025 once in 37 s at Camera drift 50 (`SWAY`).
- **The clearing.** An oval 7.4 wide and 3.1 deep (`PATCH`), a low dome (`floorY`), its middle
  opaque and its rim fading softly out from 0.8 to 0.99 of its radius (`CORE`, `EDGE`); the fairy
  ring an oval 5.2 by 2.5 on it (`RING`). The litter is painted once: dark loam and old brown
  leaves, quiet in the middle so that the leaves that fall on it stand out, brighter leaves only
  toward the edge, moss, and the fairy ring itself as a band of darker, lusher grass. The shaft of
  light does not reach the clearing's edge, so the litter there has a little light of its own (its
  colour times 1, coming in from 0.55 of the radius to 0.86: `FLOOR_LIFT`): over a light page it
  fades out to its edge without a band darker than its middle (the render suite holds that).
- **The ring of toadstools.** `growRing(seed)` places 20 (`MEMBERS`): eight voices round the back
  and sides of the ring, evenly from 1.92 radians either side of its back (`ARC`), left (low) to
  right (high), each further right on the 1920 page than the one before (`VOICE_PLAN`): a fat cep,
  a fly agaric, a cep, a fly agaric, two bell caps, a fly agaric, three bell caps and three bonnets;
  a clump moves as one voice, its members leaning a little apart (`CLUMP`). Seven small buttons in
  five clumps close the ring's front (`FRONT_PLAN`). The voices' cap radii are 0.15 to 0.36 (the
  spike's 0.15 to 0.48; the buttons' 0.08 to 0.12), a voice's caps together at most 1.8 times
  another's, and the two ends, as the 1920 page sees them, within half again of each other (the
  left 1.23 times the right).
- **The sound and the settings.** `densityOf(v)` is Leaf density's share (1 at 50, twice at 100,
  none at 0); `vortexOf(v)` Vortex strength's (0 to 1, 0.3 by default); `glowOf(v)` Cap glow's (1
  at 50, twice at 100); `driftOf(v)` Camera drift's (none at 0, twice at 100). `runOf(b)` is the
  run of log bands voice `b` hears, three from band `2 + 3b` (`BAND_RUNS`): the left one 84 to 137
  Hz, the right one 2.7 to 4.4 kHz. `loudness(bins, b, gain)` is the mean of that run times `gain`,
  at most 1; the scene hands it no Gain (1). The level and the voice are the kit's `audio.level`
  and `audio.flame`; treble and bass the sampler's `micBands` (none without the sampler). It does
  not read `slices`; it reads the log bands only through `loudness` (mirrored in
  `tools/input-readers.mjs`, group 11). `idle(b, t)`: with the mic off and Idle animation on the
  voices rise in turn round the ring from the left, each 1.7 s after the one before.
- **The ear (Summer's).** `hear(st, how)`: each voice against its own running average and spread
  (0.25 a second, learnt only while the level is over 0.08, the spread at least 0.02 as a square),
  what is common to all eight taken out, what is left scaled by its own running size (0.5 a
  second, at least 0.12), 0.55 of it shown while the level is over 0.15 (in at 8 a second, out at
  12); beside it the voice's colour (each band's average against the mean of the eight's, at least
  0.1), in at 3 a second and out at 0.6. A row is the two together, held to -1 and 1.3, followed
  at 9 a second up and 3.5 down. Equal bands stand no toadstool out; Gain does not change the
  pattern; after a gap the ear keeps what it learnt. The level follows at 2.2 up and 0.6 down, the
  syllables at 14 and 3 (`SEA_RATE`, `LIFT_RATE`); treble and bass over their own floors (3 up,
  0.05 down) times 14 and 3.5 and Gain twinkle the motes and turn the air (`TREBLE`, `BASS`).
  `looks(st, how)` eases Leaf density, Vortex strength and Cap glow toward their settings at 6 a
  second, and Camera drift at 0.3 (`DRIFT_RATE`), so the camera never lurches when it is moved in
  one go: as it catches up it swings at most 0.063 radians a second (0.0628 from 100 to 0, 0.0598
  from 0 to 100: the worst of every moment it might be moved, swept every 0.05 s over 20 minutes).
- **The toadstools.** `toadStep(st, how)`: a voice grows toward (0.62 of the level and 0.55 of the
  syllables) times one and its row (at least 0.15), at most 1.6, at 6 a second up and 2.5 down
  (`GROW`, `GROW_RATE`); the buttons toward 0.35 of a voice that stands even (`FRONT`). `poseOne`
  poses a member: it stands on the floor, leans by its own lean less 0.08 of its growth (back) and
  sways 0.04 radians aside; its stem stretches 0.4 of its growth; its cap sits on the stem's top,
  tips back 0.38 of its growth (its gills to the camera) and swells 0.18 of it, breathing 0.014
  (`STRETCH`, `LEAN_BACK`, `SIDE`, `TIP`, `SWELL`, `BREATH`). A voice's gills glow (0.06 and its
  growth) times how far it stands, squared, times Cap glow's share (`GLOW`), the buttons a third;
  each voice throws a light from 0.12 of the way up to its largest cap and 1.5 of its radii toward
  the camera (`LIGHT_AT`), so its glow lights the litter at its foot.
- **The thump, the duck and the rise.** `thump(st, strength)`: every cap still standing (ducked
  less than 0.7) puffs its spores (when the pool has too few free for them all, each puffs the same
  share of what it asks: a peak 0.6 s after a thump finds about 145 free, and every standing cap
  puffs 0.13 to 0.15 of its count); every cap squashes, 0.3 lower and 0.14 wider and its stem 0.12
  shorter, coming at 16 a second for 0.15 s and going at 3.5 (`SQUASH`); each toadstool then sinks
  from wherever it is over 0.8 s, 0.12 s after the thump and up to 0.25 s later round the ring
  (`DUCK`), until only the top of its cap shows in the litter, 0.42 of its height (`SHOW`). The
  gust lifts the lying leaves into a whirl (below), its hold and fall fitted inside the calm wait.
  `calm(st)` is the calm wait over (the machine calls it Regrow seconds after the last peak): the ring
  is ready once the whirl has slowed below 0.06, the least a whirled leaf is let go at, and no leaf
  still whirls, never sooner than 1.5 s after the thump (`RISE_WAIT`). The whirl being fitted to
  have slowed by then, the ring starts to rise as the calm wait ends: through the real shatter
  machine, at Leaf density 0, 50 or 100, within 0.1 s after Regrow seconds (1.5 s at 1.5 or less),
  later for every half second of the setting from there (1.55 s at 1.5, 3.05 at 3, 10.03 at 10).
  When the rise is due (the calm wait over and those 1.5 s past) and the whirl is still up, as when
  Regrow seconds is raised just after the calm wait or a page stall brings the calm early, the
  whirl's hold ends there and it slows at its quickest, as at Regrow seconds 1.5 or less (3.64 a
  second), its steps no larger than they ever are, and the ring rises as it drops under 0.06: within
  a second (2.43 s after the thump at Regrow seconds 4, 2.47 s at 5 and 10 in verify's cases, held
  there within two frames), never through the whirl. It rises round the ring from the left, 0.15 s
  on and 0.3 s apart (the buttons 0.15 s apart after them, from the right), each over 0.9 s
  (`RISE`); at its top each cap is set wobbling by a kick to a spring (10 radians a second, damping
  0.18: `WOBBLE`).
  A second calm while the ring rises (the machine starting again after a stall) leaves the
  toadstools already rising, or waiting their turn, as they were. A peak while the ring is down
  (`JOSTLE`, 0.6) ducks it again from wherever it is, and a thump cancels a rise still to come.
  `dNow(st, m, t)` is where a member is in its duck at any time, an eased curve, so nothing jumps
  however the thumps and the calm come. `heedGap(st, reset)`: after the page has stopped, the ear
  keeps what it learnt; if the shatter machine started again, the ring rises in its own time.
- **The leaves.** A pool of 520 (`POOL`): 135 lie at the start at Leaf density 50 and at most 175
  (`LIE`, times its share); new leaves fall in only while fewer than 70 are in the air (`AIR_MOST`,
  a limit on new leaves only). As a gust's whirl lets go many more are: through the real shatter
  machine, about as many as were lying, as a thump lifts them all: about 130 to 140 after one
  thump in silence at Leaf density 50 and 270 to 360 at 100; while talking with a thump every 5 to
  15 s, up to about 220 at 50 (260 counting the whirl) and 340 to 455 at 100. With peaks a few
  seconds apart what the count does turns on the whirl. A whirled leaf is let go only once the whirl
  has slowed below its own level, drawn from 0.06 to 0.36 as it is whirled; after a jostle at Regrow
  3 the whirl holds about a second and then slows: 0.20 at 2 s, 0.084 at 2.5 s, 0.064 at 2.65 s,
  and under 0.06, the lowest level, at 2.70 s. So a gap of 2 s lets go a leaf whose level is over
  0.20 (about half of them), one of 2.5 s about nine in ten, and one of 2.70 s or more every one. A
  leaf not let go keeps its level and goes on whirling, while the next peak whirls again the leaves
  that were let go, with new levels, and lifts the lying ones; and a leaf goes only by sinking. So
  what decides the count is how often a gap comes that is long enough to let the
  low-level leaves go: when such gaps come often the count climbs for minutes towards the whole
  pool; when they seldom come the low-level leaves gather in the whirl, a few more each peak, and
  over minutes the air empties, the faster the shorter the gaps. Measured examples at 50 (Vortex
  strength 30, Regrow 3, talking), the most in the air from the first minute to the eighth: with a
  peak every 3 s about 200, 380 by the fourth and 500 to 510 from the sixth, the whole pool of 520
  counting the whirl; every 2.7 or 2.8 s, or at random gaps of 2 to 3 s, about 510; at random gaps
  of 1 to 3 s 515 to 520; at random gaps of 1 to 2.7 s 463 to 516, the gaps close to 2.7 s letting
  nearly every leaf go; at random gaps of 1 to 2.65 s 284 to 379, and every 2.65 s about 210, still
  108 to 321 in the eighth minute; every 2.6 s about 150 falling to 14 to 17, every 2.5 s about 140
  falling to 0 or 1, every 2 s 80 to 90 falling to 0, every 1.5 s 8 falling to 0, and at random gaps
  of 1.5 to 2.5 s 131 to 152 falling to 5 to 15. At 100 the whole pool is in the air or whirling
  with thumps 5 s apart or closer. Then for a while no new leaf falls. Leaves fall, 0.2 a second in
  silence and more for the level (2.6 of it to the power 1.3) and the syllables (0.6) (`SPAWN`),
  each coming in from nothing 0.05 under the top of the view and growing over half a second
  (`GROW_IN`). A leaf's own speed is 0.34 to 0.52 a second, faster for the level (`FALL`); in still
  air it falls at 0.7 to 1 of that as it rocks (0.24 to 0.52 a second: `ROCK`), taking the air's
  speed at 1.8 a second (`DRAG`); the air turns round the ring at 0.1 radians a second, and 0.42
  more for the level and 0.5 for the bass, times 0.25 and 2.5 more of Vortex strength's share
  (`VORT`, `TURN`), drawing a leaf in a little (0.04 of its turn: `VORT_IN`) and hard past the ring
  (2.6 out from its middle, in the scene's units across, depth drawn in by the ring's own
  proportions), and nothing in the air is ever past 0.97 of the clearing's radius (`KEEP`). A
  standing stem keeps leaves out of it (1.45 of its radius, along the line from its foot to its
  cap, so a leaning stem is followed, and down to its foot, so a fast low leaf whose last step dips
  below the foot's height is kept out too: `STEM_KEEP`): a leaf in the air coming in stops at the
  edge, one already inside (a stem rising past it) is put back out gently, at most 0.6 a second, and
  a stem rising up through a lying leaf eases it out along the litter as gently; a leaf that comes
  to lie inside the keep of a stem not fully ducked by any other way (as one sliding off a
  neighbouring cap could) is marked as it lies and eased out as gently. (Only a stem part way up,
  and the one a leaf was marked for, is looked at for a lying leaf: a standing one never comes up
  through one, a ducked one is under the litter.) A cap's body, from its underside (as its lathe
  draws it) to its top, keeps the leaves in the air out too. A leaf is met against a cap by its path
  over the cap, as the cap was posed at the step's start and as it is now, so a cap moving onto a
  leaf meets it as a leaf moving onto a cap does: a leaf's step is swept for caps, so one that
  crosses a thin cap's top in a single step comes down where it crossed (within 0.8 of its radius);
  one that comes into the body through the top (coming down onto it, or the cap rising or growing
  under it) comes down on the cap where it came in (within 0.95 of its radius); one that meets the
  side or the underside goes on along the surface from where it met it (the underside as the lathe
  slopes there), with at least 0.2 a second out from it (`CAP_OFF`). A strong wind can still hold a
  leaf against a cap's rim for a moment: it pushes the leaf back against the rim within a few steps
  of each 0.2 out, so the leaf creeps along the rim at about 0.1 to 0.15 a second. In the runs
  measured such holds lasted up to about a second, rarer and usually shorter at lower Vortex
  strength. Measured as verify measures a hold (a leaf in the air near a cap within 0.02 of one
  spot), in ten-minute runs of loud talk without thumps at Leaf density 50 and Regrow 3: at Vortex
  strength 100, in 75 runs, the longest was 1.02 s, at the second cep's rim, the middle run's
  longest about a third of a second, and a hold over a quarter second came once in about 7 minutes
  of the runs together; at 60, in 60 runs, the longest was 0.93 s, again at the second cep's rim,
  the middle run's longest about a fifth of a second, one over a quarter second in about 15 minutes;
  at 30, in 80 runs, the longest was 0.35 s, at the left fly agaric's rim, with two over a quarter
  second in all. One found already
  inside (as after the page has stopped) comes down on the cap if the top is its nearest way out, or
  else is put out the nearest way at 0.6 a second (a cap moves
  a leaf once a step), losing its speed into the cap; one put out of a cap of a clump is tried
  against the others once more. Verify holds it through the real machine with thumps, in three runs:
  no step of a leaf in the air inside a standing cap; for caps ducking, rising or growing round
  leaves 40 steps at most (5 now), never deeper than 0.06 of a unit (0.052, once: a leaf riding the
  left fly agaric, whose cap the fat cep's in front of it had squashed into as both ducked, put out
  for a step before it came down on the cep); no leaf in the air near a cap within 0.02 of one spot
  for more than a quarter second (0.200 s; these runs all have thumps); a leaf coming down on a cap
  moves on that step at most 0.03 beyond its own speed (0.022); and no lying leaf inside a standing
  stem's foot. It holds too that a leaf driven steadily at 2.3 a second up into a cep's underside
  near its stem, or in against its rim's side, gets clear of the cap, never inside it: half a second
  on it is at least 0.2 in a straight line from where it started (the least of the six cases is
  0.445), having slid along the underside to the rim (about 0.2 on these ceps) and flown on past it,
  or gone along the rim. Leaves the air blows in under a cap's rim from the side may lie there. On
  the floor a leaf lies flat over 0.3 s
  (`LAND_S`); one too many lying sinks into the litter over 1.6 s (`SINK_S`), the only way a leaf goes (a leaf gone
  any other way is counted, `vanished`, and verify holds it at 0). One that comes down on a cap
  rides it, settling onto it, for 2.5 to 6 s (`CAP_HOLD`), then slides off toward the clearing's
  middle (at 1.6 of the cap's radii a second each second: `SLIDE_A`), at once if its voice swells
  faster than 1.5 a second or its toadstool rises from the litter (`SHAKE`); one that slides down a
  ducked cap to the litter lies there, once clear of the stem's foot (until then it slides on over
  the litter). A slide never leaves a rim past the clearing's keep line: one that would (the back
  agaric's rim reaches over it) slides straight toward the middle instead, aimed so as it sets off
  with 0.06 of the clearing's radius to spare for the cap's own movement, and judged again every
  step it runs: one its cap carries out toward the line as it rises or tips back turns toward the
  middle, eased, at most 3 radians a second (`SLIDE_TURN`). A leaf steering home to a ducked cap
  stops once that cap starts to rise. A thump's gust lifts the lying leaves 0.05 s on, later
  toward the ring's edge (`LIFT_AT`), into a whirl round the ring that holds 1.5 s and slows at 1.3
  a second (`WHIRL`: under 0.06 about 4 s after the thump), both shortened in proportion when the
  calm wait (Regrow seconds, or the 1.5 s floor) is shorter than 4.2 s (`WHIRL_FIT`), so it has
  slowed by the time the wait ends, and worked out each step from the setting as it is, so lowering
  Regrow seconds while the ring is down slows the whirl with it (and a whirl the rise is waiting on
  slows at its quickest, above); each whirled leaf
  has a round 0.7 to 2.6 out (0.27 to 1 of the ring's half-width) and a height 0.25 to 0.95 of
  the room under the top of the view there (`WHIRL_ORBIT`, `WHIRL_H`), so the
  whirl is shaped to the view: tall in front, low at the back. As it slows the leaves are let go
  and fall, at most two coming down on each ducked cap (`HOME_N`). A leaf lifted from the litter
  or from a cap carries on the turn it was drawn with there (`lyingTurn`, `capTurn`).
- **Spores and motes.** A cap of radius 0.36 puffs 170 spores and 10 more (fewer for a smaller
  one, to the power 0.8: `SPORE_N`; a cap ducked part way, 1 less 0.8 of how far it is down; none
  ducked past 0.7), from a pool of 2400: fine dust living 2.2 to 4.2 s, and a quarter a faint haze
  that swells, living 3.2 to 5.2 s. Every puff starts at its own cap: from under it and round its
  rim (0.15 to 1 of its radius out, from 0.45 of its height under its middle to 0.65 over it), with
  some depth (a cloud, not a ring), billowing out and up (0.05 to 1.15 a second, more for a big
  cap), each setting off outward along its own offset from its cap's axis; a cap high in the view,
  with no more than 0.35 of room over it, sends its spores out and down along its rim instead, and
  one with 0.35 to 1.15 sends down a share of them that falls from all to none across that span,
  each as fast as it would go up, so every puff has height whatever room its cap has
  (`SPORE_HIGH`); a spore that would be born past the clearing's keep line is born on the other
  side of its cap (and so sets off that way). One that comes down to the litter settles on it. Each
  spore comes in over 0.3 s (`SPORE_IN`) and fades out over the last two thirds of its life, takes the air's speed at 1.8 a second (`SPORE_DRAG`), goes round with
  the air as one body (0.2 of its turn times how far out it is, so a puff is never sheared into a
  bar: `SPORE_SWIRL`), is drawn in toward the ring's middle (0.15 of the turn, and hard past the
  ring: `SPORE_PULL`), wanders a little its own way (up to 0.07 a second: `SPORE_WANDER`), and
  rises at 0.06 a second where it has more than 0.35 of room under the top of the view and sinks a
  little where it has less (`SPORE_RISE`, `SPORE_ROOM`). It fades out toward the top of the view
  (gone within 0.05 of it, whole past 0.35, so the tallest caps' puffs, which start in it, are
  seen) and toward the clearing's wall (whole within 0.84 of its radius, gone past 0.95:
  `SPORE_WALL`) rather than gathering there. Its opacity as drawn moves
  toward what its age, room and place make it at 2.4 a second at most (`SPORE_SHOW`), so it never
  jumps, however those fades and its coming in combine. 90 motes drift in the shaft of light
  (`MOTES`), each coming and going from nothing as it rises, twinkling (0.15, 0.3 more for their twinkle and 2
  more for the treble, at 1.5 radians a second and 4 more for the treble, each mote a whole number of
  tenths from 0.7 to 1.3 as fast: `MOTE`); their twinkle's phase wraps at 20 pi, where every
  mote's is whole, so none jumps there (`TWINKLE_WRAP`).
- **What is drawn.** `createSheet()` is what `dress(out, st, least)` fills: every stem's and cap's
  matrix, each voice's glow and light, every leaf's matrix (at least `least` long), every spore and
  mote, the shaft of light (`spotAt`), its beams' brightness (`beamOf`) and the camera's drift.
  Drawn as far on as the wood is ahead of its steps: each toadstool's duck and wobble (and so where
  it stands, and where its light is), every leaf in the air or the whirl (where its speed takes
  it), a leaf on a cap (where the cap is drawn), a leaf growing in, sinking or easing flat, every
  spore's place, the motes' places and the phase of their twinkle, the shaft of light, its beams
  and the camera's drift. Drawn as the last step left them (so, at a frame rate that is not a whole
  number of steps, they move up to a step behind): the growth, the squash and the glow (and so how
  bright a voice's light is), a leaf's spin and its slide on a cap, how much the treble raises the
  motes' twinkle, and a spore's opacity.
- **The step.** `stepWood(st, how)` is one step of 1/60 s: the ear, the looks, the level and the
  light, the toadstools, the leaves, the spores. `advance(st, dt, how)` takes the steps that are
  due, a step once half of it is due and six at most.

Worth knowing:

- The toadstools are a stem and a cap each, posed every frame from the arithmetic; every stem
  shares one material and each voice's caps one (whose glow is the voice's), and the shaders work
  out the floor's height themselves to draw nothing of a ducked toadstool below the litter. Caps
  have gills (radial on the agarics, bells, bonnets and buttons, pores on the ceps), a speckled,
  uneven, a little wavy rim, a fly agaric's white warts (standing on the cap as its lathe makes it,
  and facing outward: verify builds every cap and holds them so); the agarics a ring and the cup
  they grew from;
  stems not quite round, uneven up their length and bent, each reaching into its cap only as far
  as the cap's thickness over it allows (`STEM_SHAPE`), so that none shows through its cap's top
  and no gap opens under it as the cap tips back (verify holds that at every growth, squash and
  wobble).
- The spores and the motes are soft points, normally blended, each its own colour with a darker
  edge (`EDGE_DARK`), so they show on a light page as on a dark one. The beams are gold light
  added (nothing written to alpha), broken into rays with little haze between them and kept faint:
  they show on a dark page and only brighten a light one, where they read as rays rather than white
  slabs (over a pale sky about a seventh of their light turns white; the render suite holds it
  under 15%). A fly agaric's red is little deeper at its middle than toward its rim, so a ducked
  cap, which shows only its middle, is the same red as a standing one.
- A leaf is drawn at least 5 pixels of the canvas long (`LEAST_PX`, from the canvas's height as
  the kit sized the camera, never read from the page a frame); a box that asks more than 0.9 of a
  leaf's own least length draws plainer outlines (the maple's lobes cut less deep: `PLAIN`).
- The transparent things are drawn in a fixed order of their own: the clearing's fading rim, the
  beams, the spores, the motes (light added first, so the spores and motes in front of a beam are
  not lit through).
- Its colours are its own: the palette does not recolour it.
- With the mic and Idle animation off no step is taken: the wood and the camera's drift stop.

## The New Year fireworks (`TimbreFireworks`)

`overlay/fireworks.js` is the New Year effect (id `new-year-fireworks`), as
`globalThis.TimbreFireworks`: fireworks over still water, seen low from the near shore at night.
Across a dark lake a far shore lies as a thin strip with a small town on it; eight launch sites
stand on the water in front of it, each with a small red light; the sky is the stream's own
backdrop, and the water mirrors the rockets, the stars, the flashes and the town (not the trail
sparks: see "Worth knowing"). Each site hears its own run of log bands, so the shape
of the voice decides where the shells go up, and a thump of the mic is the finale.
`factories/new-year-fireworks.js` is one line,
`VIZ_FACTORIES['new-year-fireworks'] = TimbreScene.factory(() => TimbreFireworks.definition())`.
It follows the Autumn ring and the Summer sea closely. It offers:

- **The view.** The camera stands low on the near shore and looks 0.9 degrees up (`TILT`) at a
  frame 26 wide and 9.4 high (`FRAME`, centred at (0, 1.3, -11)), as wide for its height as the
  1920 page's drawing area, with a field of view of 30 degrees (`FOV`); on the 2:1 pages (the 1440
  and the 300x220) the width sets the distance. `project(out, x, y, z, orbit, aspect)` is where a
  place falls in the view, swung by the drift. `ceilAt(x, z)` is the height at which a place there
  is seen 0.84 of the way up the view (`CEIL_V`), the least of both page shapes and of the
  furthest Camera drift 100 swings the camera (0.13 radians: `ORBIT_MOST`); every burst keeps under
  it. `orbitAt(t, share)` is the camera's drift: 0.05 radians once in 140 s and 0.015 once in 48 s
  at Camera drift 50 (`SWAY`).
- **The lake and the far shore.** The water is a plane from the far shore's waterline (`SHORE_Z`,
  -16.2) toward the camera: dark, with a sheen that grows toward the horizon, the town's glow on it
  near the shore, and under each of the brightest bursts (see "The light") a column of its light down the
  water, as wide as the burst and broken by the ripples into bars (`WATER_LIGHT`). The ripples are
  four phases sent whole (`PHASE`), never a clock. The far shore is a strip 48 wide and 2.4 high
  (`SKY_W`, `SKY_H`) painted once by `paintShore`: a treeline, houses with lit windows thicker in the
  town, its blocks, a church and its spire, a lighthouse on the left point with its lamp lit, a
  Ferris wheel strung with coloured lights and a jetty with lamps; it is lit by the bursts. Its
  reflection is the same strip upside down, a little darker, its lit windows smeared down the water
  and broken by the ripples; behind it the town's glow is added light that thins upward. The water
  and the far shore fade over 12% of the scene's frame at its sides and the water over 17% at its
  foot (`MASK`); what is in the sky fades over 3% at the sides and 6% at the top (`SKY_MASK`). These
  fades are worked out with the scene's own undrifted camera with no Scene placement (`uHomePV`), so
  they slide and shrink with the scene as it is placed and stay put as the camera drifts. And
  whatever the drift and the placement do, everything is clear of the outer 1% of the canvas itself
  at its sides and 1.5% at its top and foot, and comes in over 2.5% and 3% more (`CANVAS_FADE`), so
  nothing is cut by the canvas's edge. Measured in the render suite: no pixel is lit in the outer
  three of any of the three pages through finales with every setting at its most and at its
  heaviest and the camera drifting its furthest, nor at a Scene Size of 40; on the 1920 page the far
  shore's waterline is 38.7% of the way up the canvas, the water and both reflections draw only
  under it, and the shore only over it.
- **The launch sites.** Eight, evenly along a line on the water (`SITE_Z`, -11) from -9 (low, at
  the left) to +9 (high, at the right) (`SITES`); each has a small red light standing on the water
  (0.07 high) that never goes out. A shell goes up within 0.45 across and 0.7 deep of its site
  (`SITE_JIT`). Each site has a colour family, its main colour and a second (`FAMS`): from the left
  red, orange, gold, green, cyan, blue, violet and white.
- **The sound and the settings.** `burstOf(v)` is Burst chance's share of the voice's launch
  budget (1 at 60, its default, none at 0, five thirds at 100; it does not touch Idle animation's
  shells: measured under Node, with the mic off and Idle animation on, 17 18 18 16 17 shells in a
  minute over five nights at Burst chance 0, and the same at 60 and 100); `countOf(v)` Particle count's share of the stars
  in a shell (0.2 at 0, 1 at 50, 1.8 at 100); `gravityOf(v)` Gravity's share of the stars' fall (1
  at 40, its default, none at 0, two and a half at 100); `fadeOf(v)` Trail fade's share of how long
  the trails last (4 to the power of 0.3 less a hundredth of the setting: 1 at 30, its default, 1.52
  at 0, a quarter of that at 100: `FADE_BASE`); `driftOf(v)` Camera drift's (none at 0, twice at
  100). What is not a number is the default, and every setting is held to 0 to 100. `runOf(b)` is
  the run of log bands site `b` hears, three from band `2 + 3b` (`BAND_RUNS`): the left one 84 to
  137 Hz, the right one 2.7 to 4.4 kHz. `loudness(bins, b, gain)` is the mean of that run times
  `gain`, at most 1; the scene hands it no Gain (the kit's level, which carries Gain, fills the
  budget instead). The level and the syllables are the kit's `audio.level` and `audio.flame`. It
  does not read `slices`; it reads the log bands only through `loudness` (mirrored in
  `tools/input-readers.mjs`, group 12).
- **The ear (Summer's).** `hear(st, how)`, as the Autumn ring's: each site's band against its own
  running average and spread (0.25 a second, learnt only while the level is over 0.08, the spread
  at least 0.02 as a square), what is common to all eight taken out, what is left scaled by its
  own running size (0.5 a second, at least 0.12), 0.55 of it shown while the level is over 0.15
  (in at 8 a second, out at 12); beside it the voice's colour (each band's average against the
  mean of the eight's, at least 0.1), in at 3 a second and out at 0.6. A row is the two together,
  held to -1 and 1.3, followed at 9 a second up and 3.5 down. The level follows at 2.2 up and 0.6
  down, the syllables at 14 and 3 (`SEA_RATE`, `LIFT_RATE`); with the mic off and Idle animation
  on, as if to a level of 0.3 and syllables of 0.2 (`IDLE_SEA`). `looks(st, how)` eases Particle
  count, Gravity, Trail fade and Burst chance toward their settings at 6 a second, and Camera drift
  at 0.3 (`DRIFT_RATE`), so the camera never lurches when it is moved in one go; Relaunch seconds
  is taken as it is, 0 to 10.
- **The launcher.** `launcher(st, how)`: a site charges while its band stands over its own average
  by more than 0.15 of its spreads, at 3 a second for each spread over, times one and half its row
  (`CHARGE`); one that has sent nothing up for 5 s charges as well, at half the level a second
  (`CHARGE_WAIT`), so a voice with little in a site's band still uses it now and then; never over
  3; in a pause the charge ebbs at 0.35 a second. The budget fills at (0.15, 2.6 times the level to
  the power 1.6, and 0.6 times the syllables times the level) launches a second, times Burst
  chance's share (`RATE`), saved up to 0.6 and 3.4 times the level, never less than one (`CAP`).
  Shells go up only while the voice is clearly there (its shape shown 0.3 or more and the level over
  0.15: `LAUNCH_GATE`). Of the sites that are ready (charged to 1 or more, half a second since their
  last shell: `BAND_GAP`), the one whose charge over one and 1.2 for each of its recent launches
  (forgotten over 5 s: `USE`) is the most goes first; but a site that has fired more than its share
  lately (its recent launches over the eight's mean) is held back unless its charge is one and 3
  more for each launch over (`FAIR`): a site held back gives way to any ready site that is not, and
  when every ready site is held back, the one of them that would go first goes all the same: the
  rule never throws a shell away. A launch spends one of the budget and empties its site's
  charge. The voice sends no shell up while ten rockets are in the air
  (`IN_FLIGHT`); the finale's shells and the crackles a peak adds are not held to that. Measured
  under Node: the voice alone at full level, Burst chance 100 and every site held charged, 8
  rockets at once at the most in a minute; a thump in silence 9 (the finale's own); a thump and
  three more peaks 0.6 s apart 16, more than ten for 1.5 s; a thump every 0.25 s for a minute while
  talking 15. A shell's strength is 0.15, and
  0.65 of the level, 0.3 of its site's row (when over 0) and 0.15 of the syllables, at least 0.12
  and at most 1.1 (`STR`). It bursts at 2.2 and 2.4 times its strength and up to 0.35 more high
  (`APEX`), held so that the burst reaches no more than 1.15 of its radii (`REACH`) over where it
  bursts and stays under `ceilAt`, never lower than 1.4; it rises on a rocket slowing at 3.2 a
  second a second (`RISE`; the barrage's 5.4, the great willow's 2.6), on a visible trail of 65
  sparks and 20 puffs of smoke a second (`ROCKET_SMOKE`). Measured, launches a site from the left:
  in a minute of the speech-shaped sound under Node, 13 16 14 15 15 14 13 11 at 150 Hz and 7 13 14
  15 16 16 13 11 at 220 Hz; in the render suite, over thirty seconds of each sound recorded through
  the real analysis, 9 8 8 9 8 8 8 7 (65 in all) for the speech at 150 Hz, 6 9 9 8 8 8 8 7 (63) at
  220 Hz, and 6 6 6 6 6 5 13 5 (53) for the music, its busiest site 2.6 times its least (before
  `FAIR`, 6 6 6 6 6 5 14 5, 2.8 times; with `FAIR` as first built, which held a site over its share
  back even with no other ready, 6 6 6 6 6 5 9 5, 1.8 times); from the 150 Hz recording 23, 65 and
  89 shells at Gain 50%, 100% and 200%, every site in use at each. A sound as loud in every band
  stands no site out (measured: 15 launches a site in a minute). One site's band coming and going
  every half second for a minute while the others hold steady (a level of 0.7, Burst chance 60)
  sends up 8 8 8 8 8 8 56 7 (it the seventh). Measured under Node over sixty seconds of each of the
  review's sounds recorded through the real analysis (music; beeping tones at 1 kHz and 3.3 kHz; a
  steady 1 kHz tone; speech at 150 and 220 Hz; four voice-like sounds, each in one site's band), at
  Gain 100% and 200% and Burst chance 30, 60 and 100: in 58 of the 60 the voice sent up as many
  shells as before `FAIR` or more, and in the other two 214 for 216 and 97 for 98 (another site
  having gone first, so the dice fell otherwise); with `FAIR` as first built, 42 of the 60 sent up
  fewer, down to 0.72 of them. At Gain 100% and Burst chance 60, launches a site now, before `FAIR`
  and as first built: music 9 9 11 11 10 10 30 14 (its busiest 3.3 times its least), 9 9 11 11 10
  10 29 14 (3.2) and 9 9 11 11 10 10 20 14 (2.2); the beeping 3.3 kHz tone 7 7 6 6 7 6 8 32, the
  same, and 7 7 7 6 7 6 8 18; the beeping 1 kHz tone 7 7 11 16 29 27 7 7, the same, and 7 7 11 16
  21 21 8 7; the voice-like sound in the seventh site's band 8 8 7 7 7 7 43 7, the same, and 8 8 8
  8 7 7 20 7; the steady 1 kHz tone 8 8 8 7 9 8 8 8 (64), the same, and 8 8 8 8 9 8 8 7 (64);
  speech at 150 and 220 Hz launch for launch the same all three times. So a sound in one or two
  sites' bands leans on them as it did before the rule; the rule spreads the shells only where a
  site not held back is ready.
- **The shells.** `pickKind(st, b, str)` draws a kind by the site's own weights (`TYPE_W`): the
  low sites peonies, chrysanthemums, willows and palms; the high ones rings, crackles and strobing
  peonies with a few peonies and chrysanthemums; a shell under strength 0.45 is a willow or a palm a
  fifth as often (`WEAK`); the voice never throws a mine. `burstShell` bursts it by its kind's row
  (`SHELLS`): its radius (times 0.85: `R_SCALE`), its stars (times Particle count's share, at least
  6), their drag, their share of the fall, how long they burn, their size and brightness, and how
  much smoke it leaves. A peony is an even ball of stars; two in five change to the site's second
  colour between 0.5 and 0.65 of their burn (`CHANGE`), and 45% have an inner ball of the second
  colour, slower and without trails (`PISTIL`). A chrysanthemum's stars trail sparks, 12 a second
  each, gold, flickering silver or their own colour (`TRAILS`), and a little smoke. A willow is
  gold, its stars falling 1.6 times as fast and leaving hanging gold trails; each grows a tail of
  0.55 s of its fall over its first second (`WILLOW_TAIL`), dims as it falls and glitters toward its
  end. A palm has a few heavy stars, all thrown upward, trailing 40 sparks a second. A ring's stars
  fly in one plane turned toward the camera. A crackle's stars each end in 4 to 7 pops of glitter
  (`POPS`). A strobing peony's stars flash 11 times a second, lit 45% of each (`STROBE_HZ`,
  `STROBE_ON`). A mine (the finale's only) has no rocket: it bursts on the water at its site,
  throwing its stars up in a cone, each at most 0.45 radians from straight up (a half-angle: the
  cone is 0.9 radians across), each trailing its own colour. Every burst has
  one flash, a place in the table of bursts for its light (64: `BURSTS`), and a ball of smoke of 5
  and 5 times its radius puffs, times its kind's smoke.
- **How a star burns.** `stepSparks(st)`: every spark but a rocket slows by its drag toward 0.3 of
  the wind (`WIND_PUSH`) and falls by gravity (1.24 a second a second at Gravity 40, times its own
  share: `GRAV`), both worked out exactly over the step; a star comes in over 0.05 s and fades over
  the last third of its burn (`starBright`). A star that reaches the water (0.03 high: `WATER_Y`)
  goes out, glinting on it a moment if it is still brighter than 0.12 (`GLINT`). A star is drawn as
  a streak of 0.035 s of its flight times Trail fade's share, and none is longer than 0.5 before
  Trail fade (`STREAK`, `STREAK_MOST`). A trail spark (`EMBERS`, one row a kind) lasts its time
  times Trail fade's share. Trail sparks and glitter are made only while under 72% of the pool is
  in use (`EMBER_ROOM`).
- **The light.** `burstLight(st, k, age)`: a flash 2.4 bright dying over 0.09 s, then 0.45 times
  the share of its stars still alive (to the power 0.7), coming in over 0.12 s (`LIGHT`). The six
  brightest bursts whose light is over 0.01 light the water (their columns), the far shore and its
  glow, and the smoke (0.17 of it: `SMOKE_LIT`), from twelve places (`NL`). `stepLights(st)` keeps
  each burst in its place: one that has a place already counts 1.25 times its light, so two
  near-equals do not swap back and forth; a light whose burst is no longer among the six fades out
  over 9 steps (0.15 s) before another burst may take its place, and a burst taking a free place
  fades in over as long. A burst among the six the very step it bursts has its light at full at once
  (its flash is new light anyway): it takes a free place, or if none is free the place whose fading
  light is giving the least, which goes out then; any other burst among the six waits for a free
  place. A burst that is over gives its place up at once (`LIGHTS`): its light follows how many of
  its stars are left, not how bright they are, so it is still lit a little the step its last star
  dies, and goes out in that one frame. Measured under Node, each step read, through 12 finales (a
  thump every 25 s, talking between) at Particle count 0, 50 and 100 and four minutes of loud
  talking at Burst chance 100: every burst among the six the step it burst (610, 612, 616 and 1325
  of them, the 12 great willows of each run of finales among them) had its light at full that step;
  no place was taken from a fading light, and no burst among the six waited for a place; no light
  changed from one frame to the next by more than its own burst's change and a ninth of its light
  (3448, 3519, 3477 and 15253 frames had a light fading). With eight places, the same nights
  (measured with `NL` set to 8) took a place from a fading light 90, 86, 85 and 94 times, the
  brightest so taken giving 0.842, and one giving the whole of its own light. Through 12 finales a
  thump every 30 s, at most 21 bursts were alight at once and at most 11 of the twelve places in use.
- **The smoke.** A pool of 768 puffs (`SMOKES`). A puff takes the wind's speed at 1.5 a second
  (`SMOKE_DRAG`) and rises a little (0.03 to 0.06 a second), never below 0.12; it grows as it goes,
  slowing, comes in over 0.35 s, and from 0.3 of its life thins and wears into wisps (`SMOKE_IN`,
  `SMOKE_OUT`, `SMOKE_WEAR`), turning at up to 0.25 radians a second (`SMOKE_SPIN`). `paintPuffs`
  paints four billows once, each a soft body heaped with rounded lumps and a fine grain; the shader
  wears a puff by cutting its billow below a rising level, so an old puff is wisps. In a finale a
  puff lasts half as long again (`FINALE_SMOKE`). A rocket's trail smokes only while fewer than 60%
  of the puffs are in use (`TRAIL_SMOKE_ROOM`). The wind across the lake is 0.14 to the right, and
  0.07 more on a wave 203 s long and 0.04 on one 57 s long (`WIND`).
- **The finale.** `finale(st)`: a hard peak of the mic, through the real `TimbreHelix.createShatter`
  machine (Finale sensitivity its threshold, by DNA's rule), starts the barrage: 18 shells across
  the whole shore, from both ends inward and out again, 0.115 s apart (`FIN_SITE`, `FIN_KIND`,
  `FIN_AT`), and 8 low mines bursting on the water between 0.25 and 2.05 s; then the great willow
  goes up from the middle at 1.95 s (`BIG`): 320 stars (times Particle count's share) of radius 3,
  burning 5.2 s give or take 1.2, falling 1.8 times as fast, 1.5 times as wide as tall and 0.6 as
  deep, with a bigger, longer flash and more smoke. What is in the air finishes its own flight; the
  voice sends nothing up meanwhile. The willow is over once 3% of its stars are left, or 9 s after
  it burst (`BLOOM_END`); its smoke hangs 0.8 s, then each puff clears within 1.5 s more, over 3.2
  s, as the wind gets up to three times as hard (`CLEARING`). The voice is answered again 3.6 s
  (`CLEAR_S`) and Relaunch seconds after the willow is over, with 0.6 of a launch saved up
  (`RESUME_TOKENS`, times Burst chance's share up to 1); the rest is the 10 s after that
  (`FINALE_REST`), whatever Relaunch seconds is. The rule for peaks: a peak while a finale is on or in
  its rest is `jostle(st)`, which adds three crackles, 0.05 s on and 0.12 s apart, each from a site
  at random, rising as the barrage's shells do (`JOSTLE_ADD`, six waiting at most: `JOSTLES`),
  whatever the finale's stage, and never holds the voice off longer; a crackle not up by the end of
  the rest is let go (`jostleStep`), so a peak's crackles belong to a finale and its rest and to
  nothing else. Any other peak starts a finale, however long since the last. `heedMachine(st,
  machine, ask)` steps the real shatter machine as the scene does and hands every peak it hears to
  `finale(st)`: it hears a peak by DNA's rule (the raw input at or over the threshold with the mic
  on, one each 0.6 s at most, so a peak under 0.6 s after the last one heard is not heard); its
  pieces are never let come home (no calm wait is long enough), so whether it calls a peak a shatter
  or a jostle decides nothing. DNA's other rule, no peak heard until the mic has been on 0.4 s, the
  machine keeps only while it is whole, so the scene keeps it (`MIC_REARM`): until the mic has been
  on 0.4 s since it last came on, or since the page loaded, `heedMachine` shows the machine no peak,
  so a pop as the mic comes back (a device switch, a change of the input's processing, a capture
  retry) starts nothing and adds nothing, after a finale as before the first, and does not hold off
  a thump after it. `heedGap(st, reset)` (after the page has stopped, the ear keeps what it learnt)
  counts the machine starting again. Measured under Node through the scene's own `build()` and
  `update()` (three.js stood in for), the mic off for 0.1, 0.5, 2 or 10 s with Idle animation off
  and on, before any finale, during one, in its rest and after it, at Finale sensitivity 50 with a
  pop of 1 and at 100 with a pop of 0.55: in 192 runs, a two-frame pop 0, 0.1 or 0.3 s after the mic
  came back was heard in none, and a thump 0.5 s after it was heard in all, 102 times a finale and
  90 times crackles, as the night stood. Before the night kept the rule, the same pops were heard in
  144 of the 144 runs after a finale had been (54 finales, 90 times crackles), and the thump after
  each was not heard (the machine's 0.6 s).
  Measured under Node, a thump while talking at 10.00 s at Relaunch seconds 0: the willow up at
  11.95 s, burst at 13.07 and over at 18.45 (5.38 s after it burst), the voice answered again from
  22.07 with 0.64 of a launch saved up, and its first shell 0.18 s after that.

From the thump to the voice answered again, in seconds, at each Relaunch seconds; measured under
Node with the review's talking voice and a thump in it, the night stepped as `update()` steps it
(the real shatter machine heeded through `heedMachine`, then `advance`). "Before" is this effect
before Relaunch seconds was made to count from the willow's end: from 0 to 8 it changed nothing.

| Relaunch seconds | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Talking after the thump | 12.13 | 13.13 | 14.13 | 15.13 | 16.13 | 17.13 | 18.13 | 19.13 | 20.13 | 21.13 | 22.13 |
| Silent after the thump | 12.13 | 13.13 | 14.13 | 15.13 | 16.13 | 17.13 | 18.13 | 19.13 | 20.13 | 21.13 | 22.13 |
| Gravity 0 | 13.00 | 14.00 | 15.00 | 16.00 | 17.00 | 18.00 | 19.00 | 20.00 | 21.00 | 22.00 | 23.00 |
| Gravity 100 | 9.27 | 10.27 | 11.27 | 12.27 | 13.27 | 14.27 | 15.27 | 16.27 | 17.27 | 18.27 | 19.27 |
| Particle count 0 | 12.15 | 13.15 | 14.15 | 15.15 | 16.15 | 17.15 | 18.15 | 19.15 | 20.15 | 21.15 | 22.15 |
| Particle count 100 | 11.92 | 12.92 | 13.92 | 14.92 | 15.92 | 16.92 | 17.92 | 18.92 | 19.92 | 20.92 | 21.92 |
| 30 frames a second | 12.17 | 13.17 | 14.17 | 15.17 | 16.17 | 17.17 | 18.17 | 19.17 | 20.17 | 21.17 | 22.17 |
| 144 frames a second | 11.87 | 12.87 | 13.87 | 14.87 | 15.87 | 16.87 | 17.87 | 18.87 | 19.87 | 20.87 | 21.87 |
| Before, talking | 12.13 | 12.13 | 12.13 | 12.13 | 12.13 | 12.13 | 12.13 | 12.13 | 12.13 | 12.62 | 13.62 |

Each step of every row but the last measured 1.000 s; the Node suite's own voice gives 12.07 to
22.07. The default is 0, which gives the 12.13 s the old default of 3 gave.

Peaks, measured the same way at 60 a second, talking under the threshold between them (an empty
sky is no spark in it but the sites' eight lights, counted from the first finale on; each run was
followed by thirty seconds more of talking, and every run ended answering the voice). A loud
talker at Finale sensitivity 100, syllables peaking up to 0.7 or 0.6, for four minutes, three
voices each:

| Peaks up to | Finales | Between finales | The voice's shells a minute | Crackles up in a finale, in its rest, outside both | Longest empty sky |
|---|---|---|---|---|---|
| 0.7 | 11, 11, 11 (2.75 a minute) | 21.88 to 24.21 s | 43.0, 37.8, 42.3 | 321, 268, 0; 346, 264, 0; 322, 293, 0 | 0.03, 0.10, 0.03 s |
| 0.6 | 11, 11, 11 (2.75 a minute) | 22.04 to 27.55 s | 42.8, 44.3, 44.8 | 213, 179, 0; 214, 188, 0; 234, 180, 0 | 0.35, 1.70, 0.12 s |

Peaks from 10 s on, at Relaunch seconds 0, 3 and 10 (every peak heard but where said; in none did a
crackle go up outside a finale and its rest):

| What the mic does from 10 s | Finales at 0, 3, 10 | Longest empty sky at 0, 3, 10 |
|---|---|---|
| A peak of 0.95 every 2 s for a minute | 3, 3, 2 | 0.07 s, 4.42 s, none |
| every 3 s | 3, 3, 2 | 0.58, 4.48, 0.25 s |
| every 4 s | 3, 3, 2 | 1.28, 5.92, 1.33 s |
| every 6 s | 3, 2, 2 | 1.88, 1.82, 3.23 s |
| every 8 s | 3, 2, 2 | 1.53, 4.37, 5.22 s |
| A thump every 0.25 s for a minute (80 of the 240 heard: DNA's 0.6 s) | 3, 3, 2 | none, 4.63 s, none |
| A thump every 3 s for two minutes | 5, 5, 4 | 0.28, 3.78, 1.37 s |
| every 4 s | 5, 5, 4 | 1.30, 4.73, 7.12 s |
| every 4.5 s | 6, 5, 4 | 1.75, 3.82, 10.23 s |

With a thump every 3 to 4.5 s a finale came every 22.5 to 24 s at Relaunch seconds 0, every 27 to
28 s at 3 and every 32 to 36 s at 10: a finale, its rest, and the next thump. A thump in the last
0.45, 0.3 or 0.1 s of the rest and another 0.2, 0.35 or 0.55 s after its end, at Relaunch seconds
0, 3 and 10: each time the first added crackles (three went up before the rest ended, or one when
it came 0.1 s before the end, the other two let go) and the second started the next finale. The
longest empty sky in those runs, 2.27 to 2.47 s at 0, 4.85 to 5.90 s at 3 and 11.87 to 12.02 s at
10, ran from the willow's last sparks going out to the voice's first shell once it was answered
again: at 0, 0.63 to 1.15 s of it came after the voice was answered (the talker between phrases,
until its next syllable came 1.12, 0.97 and 0.60 s on); at 3, 0.18 s twice, and 1.25 s once (0.12 s
of a syllable, too little to save up a whole launch, then a pause); at 10, 0.20 s each time. The
rest of it was the wait after the willow (3.6 s, `CLEAR_S`, for the smoke to clear) and, at 3 and
10, the wait Relaunch seconds asks for.

- **In silence.** With the mic on, while the level is under 0.04 and nothing is in the air, a
  glitter of 9 to 13 gold-white sparks hangs in the sky now and then, every 4.5 to 8.5 s
  (`TWINKLE_EVERY`, `TWINKLE_QUIET`), and never while the voice is up. With the mic off and Idle
  animation on, a shell goes up every 2.6 to 4.2 s (`IDLE_EVERY`) whatever Burst chance is (at 0
  too), and nothing starts a finale. With
  the mic and Idle animation both off no step is taken: the night and the camera's drift stop.
- **The pools.** 8192 sparks (`SPARKS`): rockets, stars, trail sparks, flashes, glitter, glints and
  the sites' lights; a spark takes the lowest free place. A burst leaves 96 places free
  (`STAR_KEEP`) and, when the pool is short, has what is free, its stars and its inner ball alike.
  Measured under Node, in a loud minute at Particle count 100, Burst chance 100 and Trail fade 0:
  6215 sparks at the most, the 768 puffs full (534 refused while it was), 11 bursts at once; no
  spark and no burst refused.
- **What is drawn.** `createSheet()` is what `dress(out, st)` fills: four numbers of four for each
  spark (where it is and its radius; how it moves and its solid dot's opacity; its colour and its
  glow; its heat, its streak and its glow's size), the smoke's lists, the brightest bursts' places,
  colours and sizes, the water's phases and the camera's drift; each drawn as far on as the night
  is ahead of its steps. The sparks' four lists are sent every frame up to the last spark alive;
  the smoke's only while there is some (and once more as the last goes).
- **The step.** `stepShow(st, how)` is one step of 1/60 s: the ear, the looks, the level and the
  wind, the finale, the launcher, the quiet, the sparks, the smoke and the bursts' light.
  `advance(st, dt, how)` takes the steps that are due, a step once half of it is due and six at
  most (`STEPS_MAX`). A night is its seed and its sound: `createShow(SEED)` makes one, `rand(st)`
  is its own generator, and nothing in it reads `Math.random` or a clock.

Worth knowing:

- The sparks are one instanced quad drawn three ways from the sheet's own lists: the solid dot (a
  white-hot core, its colour, and an edge darker still, its colour times 0.42: `EDGE_DARK`), so a
  star reads on a light page as on a dark one; its glow, added light; and its
  reflection in the water, added light stretched 2.4 times down the water and broken by the ripples
  (`REFLECT`; the trail sparks, the most of them, are not mirrored). A spark is never less than a
  pixel and a half across, worked out from the canvas's height as the kit sized the camera, never
  read from the page each frame. Measured in the render suite after three seconds of talking: the
  stars alone (their dots and their glow) stand 18 of 255 or more away from a light grey (217) in
  11186 pixels and from a dark one (30) in 13139, 24.2 and 45.6 of 255 on the mean where they are
  drawn.
- A pale dot leaves a little of the page showing (`PALE_SEE`): where the colour it is drawn in has
  its least channel 0.2 of its most or more, up to 0.15 of what is behind it, all of that from 0.45.
  Of the colours as drawn: the white site's white, the silver trail sparks, the gold site's cream,
  the cyan site's pale cyan and the blue site's pale blue leave 0.15; gold-white (the pops, the
  glints on the water, the gold-white crackles) 0.128; the orange site's pale gold 0.063; the white
  site's pink 0.047; the white-hot core of any star up to 0.15. The rest leave none: the red,
  orange, gold, green, cyan, blue and violet sites' own colours, the red site's gold, the green
  site's lime, the violet site's pink, gold (willows, palms, rockets), the dim gold trails, a
  rocket's tail, a trail spark's deep red and the sites' red lights. Before, such a star read on a
  light page as a grey disc in the white ring
  of its glow. Worked out under Node as the review did (the glow, the dot by its blend, the kit's
  tone mapping, sRGB, the browser's composite), a dot's body over a light grey (217), in luma
  against the page, before and now: site 7's white +8 and +38, pale blue -9 and +23, cream +11 and
  +38, pale cyan +8 and +36, gold-white +4 and +32; over a dark grey (30) the same bodies 4 to 5
  levels brighter, over black the same to the level; red, gold, green and blue bodies the same on
  every page. Over the stars of a finale (the review's night, every sixth frame from the thump),
  the share of star bodies within 12 of the light page and greyish (less than 32 between their
  channels) went from 14.2% to 0.0%, and of white-hot centres from 16.7% to 0.0%. Measured in the
  render suite, the dots alone through six seconds of talking: of the pixels of pale dots' bodies
  (half opaque or more, their least channel 0.85 of their most or more), 2188 of 2629 stand 18 of
  255 or more above the light grey and 302 within 12 of it (before, 1157 of 2740 and 1155). And a
  strong colour's dot leaves none of the page showing: of the pixels of strong dots' bodies in the
  same frames (half opaque or more, their least channel 0.3 of their most or less), 1631 of 15247
  hide the page whole (the canvas's alpha 250 or more); drawn with every dot leaving 0.15 of the
  page showing, 256 of 13865 did.
- A dot hides the page by its opacity but never darkens light already drawn: its blend keeps the
  brighter of the dot and what is under it, channel by channel. Plainly blended, a crackle's pop or
  a rocket's head showed a dark rim inside its own bright glow, and a cooling ember a dark speck in
  another star's. And the scene asks the kit for no afterglow (`LINGER`, 0.001 s): the kit wipes its
  afterglow wherever a solid thing was drawn, so each dot cut a dark hole in its own fading glow as
  it dimmed, strobed or went out (the strobing peony's stars were rings). Measured in the render
  suite, the same night drawn with the sparks' glow alone and again with their dots as well, mid-
  barrage and at the great willow: 0 and 0 pixels darker for the dots by 24 of 255 or more
  (measured the same way during the build with a fix undone, mid-barrage: 97 with the plain blend,
  156 with an afterglow of 0.04 s, the one asked for before). So Trail veil, which sets the kit's
  afterglow, no longer changes this effect (the 2D effect's trails were a veil it set): worked out
  with the kit's own arithmetic, the afterglow left after one frame at 60 a second is 5.71e-8 of it
  at Trail veil 0 and 5.51e-8 at 100. Trail fade is this effect's own.
- The smoke is grey, normally blended, and lit by the bursts; measured alone eight seconds after a
  thump, it stands 18 of 255 or more away from the dark grey in 24228 pixels (the render
  suite) and from the light grey in 0 pixels, 6.7 and 3.6 of 255
  from them on the mean where it is drawn (the same run measured during the build), so on a light
  page it all but vanishes. That is left as it is: smoke dark enough to show on a light page would
  read as soot on a dark one.
- The transparent things are drawn in a fixed order of their own: the water, the shore's
  reflection, the sparks' reflections, the town's glow, the far shore, the sparks' glow, the smoke,
  the sparks' dots (light added first where it is added, so a spark keeps its colour over the smoke
  on a light page).
- Its colours are its own: the palette does not recolour it.
- The far shore (2880x144) and the puffs (512x512) are painted once, into canvas textures; the
  scene makes five GL textures in all as it starts and deletes every one when it stops (measured
  by the render suite).
- The cost, measured in the render suite with every setting at its heaviest, the better of two
  passes, in ms (script and whole frame finished by the GPU talking, then script mean, its 99th
  percentile and whole frame through the finale): the fireworks 1.08/2.33,
  then 0.99/1.50/2.00; beside them, each through its own thump, Autumn 0.93/2.16, then
  1.42/2.30/2.10; Summer 0.32/1.71, then 0.17/0.30/1.38; Spring 0.97/1.96, then 0.72/1.10/1.44;
  Halloween 1.29/2.63, then 1.39/1.90/2.57.

## The Lunar New Year (`TimbreLunar`)

`overlay/lunar.js` is the Lunar New Year effect (id `lunar-new-year-lanterns`), as
`globalThis.TimbreLunar`: a festival street at night, seen from below. Three strings of red paper
lanterns (gold caps, gold tassels) hang in swags across the view at three depths, their ends running
off the sides as if tied to the houses; a paper dragon on eight dancers' poles chases a flaming
pearl round a loop through the strings in depth; a string of 60 firecrackers hangs from the front
string near each side, and a few pieces of red and gold paper drift down. The sky is the stream's
own backdrop: nothing is painted there. Each lantern hears the run of log bands under it, so the
shape of the voice decides which are lit, and a thump of the mic is the celebration.
`factories/lunar-new-year-lanterns.js` is one line,
`VIZ_FACTORIES['lunar-new-year-lanterns'] = TimbreScene.factory(() => TimbreLunar.definition())`.
It follows the New Year fireworks closely. It offers:

- **The view.** The camera stands in the street and looks 7 degrees up (`TILT`) at a frame 24 wide
  and 8.7 high (`FRAME`, centred at (0, 4.6, 0)), as wide for its height as the 1920 page's drawing
  area, with a field of view of 30 degrees (`FOV`); on the 2:1 pages (the 1440 and the 300x220) the
  width sets the distance. `project(out, x, y, z, orbit, aspect)` is where a place falls in the
  view, swung by the drift. `orbitAt(t, share)` is the camera's drift: 0.03 radians once in 140 s
  and 0.01 once in 48 s at Camera drift 50 (`SWAY`), 0.08 at the most at 100 (`ORBIT_MOST`). The
  strings fade over 10% of the scene's own frame at its sides (`SIDE_FADE`), worked out with the
  scene's own undrifted camera with no Scene placement (`uHomePV`), so the fade slides and shrinks
  with the scene as it is placed and stays put as the camera drifts. And whatever the drift and the
  placement do, everything is clear of the outer 1% of the canvas itself at its sides and 1.5% at
  its top and foot, and comes in over 2.5% and 3% more (`CANVAS_FADE`), so nothing is cut by the
  canvas's edge. Measured under Node, in forty seconds of talking with a celebration at 60 and 100
  lanterns, on both page shapes, drawn as on the 1920 page and a small one, the camera drifted as
  far as it goes either way: nothing solid comes nearer the canvas's edge than 0.925 of the way out
  across (a cracker, its tube noted at both ends; 0.903 with the strings hung at 8.5, before fix
  round 5), 0.940 up (a lantern) and 0.907 down (the head), the head noted as a ball of radius 1.3
  round its middle and its beards and whiskers at their tips. With both strings held as far as they
  can swing every way, 60 crackers hung down to 1, the crackers come 0.969 of the way out at the
  most (60 hung, swung right and forward; 0.947 at 8.5), short of the band from 0.98, at the clock 0
  and with no gust. The strings' own sway and the celebration's gust take them further: all 60 hung
  and held so, every 0.2 s of 160 s of sway, with no gust, half the gust and the gust at its peak
  (0.740, 0.60 s after a thump), a tip comes 0.9858 of the way out at the most (swung left and
  forward, 39.6 s into the sway, the gust at its peak, drawn as on the small page; held so for
  longer, 0.98607, 171.0 s into the sway, and no more in 20000 s of it), past 0.98, where the
  canvas's fade has it wholly gone, so that it fades out there and is not cut off (the check holds
  it past 0.98 and no further than 0.9865). Through real celebrations no cracker comes so far: 0.952
  at the most by a probe over 40 street seeds of three celebrations each under the 150 Hz voice,
  looked at every second step, drawn as on the 1920 page with the camera held as far as it drifts
  either way, and 0.940 at its real drift (the sixth review measured 0.958 and 0.950 over 200 seeds,
  and found no string at the end of its swing both ways at once). Measured in the render suite, the
  canvas's own fade holds: no pixel is lit in the outer three of any of the three pages through
  celebrations with every setting at its most and the camera
  drifting its furthest, nor at a Scene Size of 40.
- **The sound and the settings.** `countOf(v)` is Lantern count (how many lanterns hang: one for
  each step of the slider, none at 0, 60 its default); `alphaOf(v)` Dragon opacity's share of the
  dragon (none at 0, half at 30, all of it from 60, its default) and `innerOf(v)` how much it is lit
  from within above 60 (a quarter at 70, all at 100); `rateOf(v)` Firework rate's share of the
  syllables' sparks (1 at 50, its default, none at 0, twice at 100); `driftOf(v)` Camera drift's
  (none at 0, twice at 100). What is not a number is the default, and every setting is held to 0 to
  100. Measured under Node, every setting moves with each step of its slider over its whole range
  (Lantern count by one lantern, Firework rate and Camera drift by a fiftieth, Dragon opacity by a
  sixtieth of the dragon below 60 and a fortieth of its inner light above it): no step changes
  nothing and none goes backward. `runOf(b)` is the run of log bands lantern voice `b` hears, three
  from band `2 + 3b` (`BAND_RUNS`): the left one 84 to 137 Hz, the right one 2.7 to 4.4 kHz.
  `loudness(bins, b, gain)` is the mean of that run times `gain`, at most 1; the scene hands it no
  Gain (the kit's level, which carries Gain, sets how many lanterns are lit). The level and the
  syllables are the kit's `audio.level` and `audio.flame`, a syllable its `audio.beat`. It does not
  read `slices`; it reads the log bands only through `loudness` (mirrored in
  `tools/input-readers.mjs`, group 13). Celebration sensitivity is the shatter machine's threshold
  (`TimbreHelix.threshold`, DNA's rule): how hard a peak must be to be heard at all, whether it then
  starts the celebration or, during one or in its rest, is an accent; at 0 none is heard.
- **What each setting does.** The dock's labels are the old effect's, kept with their keys, and two
  of them say less than the setting now does. Lantern count: how many lanterns hang, one for each
  step, none at 0, 60 by default and 100 at 100 (the front string never more than 18). Dragon
  opacity: up to 60, how much of the dragon is drawn (none at 0, half at 30, whole at 60, its
  default); from 60 to 100 the dragon stays whole and is lit from within as well, a quarter at 70
  and fully at 100. Firework rate: not how often anything goes off, but how many gold sparks pop on
  a syllable: none at 0, and no pop at all; 18.5 on the mean at 50, its default; 39.6 at 100. Below
  50 each pop's flash shrinks with its sparks; from 50 up it is as at 50; the celebration's
  crackers, confetti and glitter are the same at any rate. Celebration sensitivity: how hard a peak
  of the mic must be to be heard, whether it then starts the celebration or, during one or in its
  rest, is an accent: at 0 none is heard; at 1 a peak must reach 1, the loudest there is; at 50, its
  default, 0.9; at 100, 0.5 (`TimbreHelix.threshold`). Camera drift: how far the camera drifts round
  the frame's middle, none at 0, up to 0.04 radians at 50, its default, and up to 0.08 at 100.
- **The ear (Summer's).** `hear(st, how)`, as the fireworks': each voice's band against its own
  running average and spread (0.25 a second, learnt only while the level is over 0.08, the spread at
  least 0.02 as a square), what is common to all eight taken out, what is left scaled by its own
  running size (0.5 a second, at least 0.12), 0.55 of it shown while the level is over 0.15 (in at 8
  a second, out at 12); beside it the voice's colour (each band's average against the mean of the
  eight's, at least 0.1), in at 3 a second and out at 0.6. A row is the two together, held to -1 and
  1.3, followed at 9 a second up and 3.5 down. The level follows at 2.2 up and 0.6 down, the
  syllables at 14 and 3 (`SEA_RATE`, `LIFT_RATE`); with the mic off and Idle animation on, as if to
  a level of 0.3 and syllables of 0.2 (`IDLE_SEA`). `looks(st, how)` eases Dragon opacity and
  Firework rate toward their settings at 6 a second, and Camera drift at 0.3 (`DRIFT_RATE`), so the
  camera never lurches when it is moved in one go; Lantern count is taken as it is, and the lanterns
  grow in or out.
- **The strings.** `STRINGS`, back to front: 5.5 behind the frame's middle, 1.8 behind it and 2.5 in
  front of it; their ends 10.8, 10.3 and 8.25 high, off the picture at 17, 15 and 13 either side; a
  sag of 0.7, 1.8 and 0.8; lanterns hung within 11.6, 10.2 and 7.8 either side of the middle; 0.38,
  0.34 and 0.28 of the lanterns, the front string never more than 18 (`perString`: each its share
  rounded down, what is left over to the front string first, then the middle, then the back, each up
  to its most). The back string is high and nearly straight; the middle one's swag is shallow, so
  that at the back of its loop the dragon's head passes under its lanterns; the front one is lower
  and nearly straight, as high as the top of the picture allows, over the dragon's head wherever it
  goes, and never so crowded that it hangs every other lantern lower. A string sways 0.04 high and
  0.16 and 0.06 more deep, 1.5 times as much more in the celebration's gust (`STR_SWAY`), most in
  its middle: measured under Node, its ends, tied to the houses, never move (1.9e-7 at the most, as
  drawn) while its middle sways up to 0.040.
- **The lanterns.** `hang(st)` spaces a string's lanterns evenly along it (each moved up to 7.5% of
  the spacing either way: `STAGGER`), a radius of 0.3 times 0.92 to 1.06, one in eight 1.22 times
  larger, those on the back string 1.05 times (`LR`, `BIG`), hung 0.12 below the cord, every other
  one 0.16 lower, up to 0.08 more at random and a large one 0.1 more (`HANG`). A string so crowded
  that its lanterns would come closer than 2.8 radii (0.84) hangs every other one 4.4 radii (1.32)
  lower, below the tassels of those above (`STAGGER`), and no lantern is larger than keeps 0.1 from
  the next in its row as both may be moved together. Measured under Node at every Lantern count: 157
  lanterns held to that size, on 60 strings in two rows and 237 in one. Moved, Lantern count takes
  lanterns down or hangs more at once, each growing out or in at 4 a second (`GROW_RATE`: measured,
  0.0645 of a lantern a step at the most), and those still hung move to their new places along the
  string and to their new sizes each as a spring, critically damped, at 6 and 4 a second (`spring`,
  `LOOK_RATE`, `SIZE_RATE`), so that none starts or stops at once, and down as a look does
  (measured under Node, Lantern count moved from 20 to 90: the first step takes the 20 still hung
  1.00% of the way along the street at the most). None passes through another on the way
  (`MAKE_ROOM`): those staying on a string hold their places until every one taken down from it has
  shrunk to a tenth of its size, and those hung wait to grow in until every one staying is within
  0.05 of its new place and of the size it will be drawn (below, What is drawn). Measured under
  Node, Lantern count moved between 100, 60, 30 and 20, in one go and a step a frame,
  drawn as on the 1920 page and 1.5 times larger: no step with two lanterns of a string touching.
- **Which are lit.** `stepLanterns(st, how)`: how many are lit is the level's and the syllables': a
  share of 0.035, and 0.55 of the level and 0.25 of the syllables, so 0.835 at the most (`SHARE`:
  its cap of 0.85 is no longer reached, the level and the syllables each being at most 1), times how
  much there is talk (`TALK`: coming in at 3 a second while the level is over 0.15, held 0.8 s
  through a gap, then going at 5 a second), and times `answer` (none in a celebration, easing back
  after it). Which are lit is the voice's shape: each lantern's score is its band's row (between the
  two bands it sits between), 0.1 of its own mark (fixed, 0 to 1, so that it only tells apart
  lanterns the voice holds alike), a slow wander of 0.4 (0.09 radians a second, so that over a
  minute or so the lanterns take turns) and 0.22 more while it is lit (`SCORE`). The share sets a
  mark among the scores, 0.7 of a lantern below the share times the count, counted from the
  brightest (`EDGE`), and a lantern within the edge's width of it is part lit: 0.12, or as wide as
  the scores lie apart there if that is wider (the mean gap from a lantern's score to the next each
  side, followed between the two lanterns the mark falls between: `gapAt`), so that with few
  lanterns, their scores far apart, the next starts to light as the one before fills, and each of
  them follows the voice. Past the brightest the mark goes on up 0.6 a lantern for an edge of 0.12,
  and as much more as the edge is wider, so that a share under a tenth of a lantern lights none, and
  a lone lantern goes from unlit at a share of 0.1 to fully lit at 0.5. Its glow follows 0.2 (its
  ember: `EMBER`) and 0.8 of how lit it is asked to be, at 11 a second up and 1.5 down
  (`GLOW_RATE`). With the mic off and Idle animation on, 0.3 of them are lit (`IDLE_SHARE`), their
  scores a wave going along the strings. Measured under Node: the lanterns over the mark the share
  times the count and 0.7 more, 1.00 of a lantern off that at the most in 1066 steps of a voice; a
  shout lights 0.835 of them, the share's 0.035 and all the level's and the syllables' (50 of 60);
  of the lanterns the voice lights, 0.092 are only part lit (asked to be between 0.1 and 0.9 lit)
  under 50 s of talk; with one lantern it glows 0.47, 0.74 and 0.85 on the mean under quiet, normal
  and loud talk, fully lit for 0.65 of the loud talk; with two, the brighter glows 0.67, 0.80 and
  0.86 (fully lit for 0.60 of the loud talk) and the other 0.243, 0.317 and 0.382 while talking, and
  under a steady voice at a level of 0.15, 0.25, 0.35, 0.45, 0.55 and 0.65 the other glows 0.233,
  0.267, 0.312, 0.381, 0.433 and 0.493; with three, four and five, the second brightest glows 0.303
  to 0.625, 0.452 to 0.830 and 0.615 to 0.868 from quiet to loud talk, and how lit they are in all
  (each one's glow over its ember, over the most it can be over it, added up) is 0.92 to 1.49, 1.27
  to 2.10 and 1.58 to 2.61 (with two, 0.64 to 1.06). A lantern of two to five is held within 0.01
  of 0.6 for 0.62 s at the longest under a minute of the 150 Hz talker, quiet, normal and loud, at
  three seeds (3 lanterns, normal talk, seed 31), and 0.43 s under a minute of music at two seeds (4
  lanterns, seed 123); under a steadier sound a lantern near the mark follows the steady level, part
  lit, and stays near 0.6 longer, as it is meant to (the fifth review measured 1.00 s to its music
  and 1.42 s to a steady pad, 3 lanterns). In silence (a level of 0.02) after half a minute of the
  150 Hz talker, every lantern is back within 0.05 of its ember 2.52 s after loud talk with one
  lantern, 2.65 s with two, 3.00 s with 10, 3.33 s with 60 and 3.42 s with 100, the brightest held
  at 0.6 for 0.08 s in the longest of these ten runs; over 1584 runs more (1, 2, 10, 30, 60 and 100
  lanterns, six seeds, both voices quiet, normal and loud, two other talkers, a shout, music and
  singing, then silence at a level of 0, 0.02, 0.08 or 0.14), 3.52 s in the slowest (a shout, 100
  lanterns, silence at 0.14), 6 runs over 3.5 s, the brightest held at 0.6 for 0.17 s in the
  longest; the left-hand lanterns (those over the lowest band) glow 0.691 and 0.689 on the mean
  under two runs of the 150 Hz voice and 0.469 and 0.470 under the 220 Hz one, which has little
  below its pitch, and those hanging in the left quarter of each string 0.761 and 0.763 against
  0.587 and 0.581 (in the right quarter, 0.771 and 0.778 against 0.816 and 0.826); over ten minutes
  every one of the 60 lanterns is lit at times, each for 0.119 to 0.445 of the time under a quiet
  150 Hz voice, 0.008 to 0.523 under a quiet 220 Hz one and 0.479 to 0.690 under music, and which
  are lit follows the voice more than each lantern's mark (by rank, the share of the time each is
  lit follows its band's row by 0.89, 0.89 and 0.87, its mark by 0.37, 0.26 and 0.43); and the share
  lit (glowing over half) over the five seconds of talking up to 10 s, 1, 3 and 10 minutes:

  | Sound | 10 s | 1 minute | 3 minutes | 10 minutes |
  |---|---|---|---|---|
  | 150 Hz voice | 0.741 | 0.716 | 0.740 | 0.742 |
  | 150 Hz voice, again | 0.764 | 0.752 | 0.766 | 0.763 |
  | 220 Hz voice | 0.703 | 0.707 | 0.733 | 0.727 |
  | 220 Hz voice, again | 0.713 | 0.726 | 0.750 | 0.748 |
  | music | 0.570 | 0.581 | 0.582 | 0.580 |

  Measured in the render suite, over thirty seconds of each sound recorded through the real analysis
  (a six-second recording played five times): the share lit 0.764, 0.738 and 0.667 (the 150 Hz
  voice, the 220 Hz voice and music); over each pass 0.619, 0.784, 0.797, 0.805 and 0.816; 0.586,
  0.724, 0.781, 0.798 and 0.803; and 0.539, 0.666, 0.693, 0.714 and 0.725 (the first lower as the
  voice comes in from silence; the passes after it still climbing a little, as the ear learns each
  band's average and spread at a quarter a second, and only while the level is over 0.08, which a
  pass of six seconds does not see out; from the second pass 0.032, 0.079 and 0.059 apart at the
  most, the same in three runs); 60, 60 and 59 of the 60 lit at some time; and the lowest voice's
  lanterns lit 0.787 of the time under the 150 Hz voice and 0.325 under the 220 Hz one, the
  highest's 0.135 under music.
- **The swing.** A lantern is a pendulum (`SWING`: its natural rate 2, its damping 0.6), pushed by
  its own wind (0.03 on two slow waves of its own, twice as hard again for the gust) and by lighting
  up and flaring (0.3 for each glow it gains in a second, 0.6 of that away from the street), and it
  never swings further than 0.16 radians, stopping dead there. To the side it is drawn swung no
  further than takes any part of it, down to the foot of its tassel, 0.45 of the way to the next in
  its row as both are drawn (`sideOf`: the next but one on a string in two rows), its swing eased
  off as most times tanh(swing / most). Measured under Node: at every Lantern count from 1 to 100,
  drawn as on the 1920 page and up to 1.5 times larger on a small one, every lantern's paper is
  clear of every other on its string and of their tassels by 0.144 at the least hanging still, and
  through twenty seconds of talking and a celebration at 100, swinging, by 0.109; 732 lanterns at 8
  to 100, 450 of them held well short of their own swing, 288 on strings in two rows (0 wrong); in a
  minute of silence after talking they sway in the wind up to 0.0092 radians.
- **The flare.** In the celebration every lantern flares gold, rippling out from the middle of its
  string: it starts to flare 0.45 s times how far out it hangs after the thump, up at 7 a second,
  and holds until the smoke clears and the coil lets go, then dims at 0.7 (`FLARE`); while the
  crackers go and the coil holds, an accent flares the lanterns 0.3 more as they are drawn, the kick
  fading at 3 a second. Measured under Node: each lantern half flared 0.45 s times how far out it
  hangs and a tenth of a second after the thump (0.015 s off at the most), all of them nine tenths
  flared 0.75 s after it; with talk going on through the celebration, the flare is down to 0.244 at
  the most in the clearing's last 0.6 s, and from 1 s into the clearing the brightest lantern glows
  0.200, its ember, until the voice is answered again.
- **The brightest.** The dragon looks toward the lantern glowing or flared most, over 0.4, the one
  it looks toward now ranked 0.12 brighter, so that its look does not flit between two alike.
  Measured under Node, through talking and a celebration it was kept 1308 times with another a
  little brighter; in silence there is none.
- **The dragon.** Its loop (`LOOP`, `loopAt(phi)`): 6.4 across at the front and 7.6 at the back, its
  middle 2.35 in front of the frame's middle and 2.05 either way in depth, 3.8 high, 0.9 lower at
  the front, with a bob of 0.25. The front runs low in front of the front string, the back higher
  behind it, the head there under the front string's lanterns as it looks to the street; the front
  is far enough in front of the front string, and the back far enough in front of the middle one,
  that the head's antlers clear their lanterns; the sides are short, so it seldom runs away from the
  street. Its head goes round at 1.15 a second in silence, 3.0 more for the level and 0.8 for the
  syllables (`SPEED`), and 0.9 of that faster for all the loop runs away from the street; it follows
  where it is going as a spring (`SPRING`, 7) and lays a trail the body follows: 74 rings of 16
  sides (`NR`, `NS`), 11.4 long and 0.4 round, narrowing to the tail. Its waves are 0.1 high in
  silence and 0.5 more for the level, 4.8 long, 0.3 a second and 0.5 more for the level (`WAVE`),
  gone in the coil (dying away at 3 a second as the coil comes in, and coming back at 2). It looks
  toward the viewer (weight 1) and toward the brightest lantern (0.55, its pull coming in at 2.5 a
  second and going at 1.5); what it would look at is turned no further than 80 degrees from the way
  it is going (`NECK`), wherever it is, in the coil as well, so that coming in, climbing and
  uncoiling it looks where it goes (held at the top of its climb it is going toward the street, and
  faces it). Past the neck, what it would look at is turned round to the side and level, its rise
  let go over the 20 degrees beyond the neck (`NECK_LEVEL`), so that it never looks up over its
  back, and turned that much less far where it is less than 0.25 to the side (`NECK_SIDE`), so that
  as it goes round behind the head from one side to the other the head comes round by its front.
  Its look follows that at 3 a second (`LOOK`), drawn on round by the way it is going as well where
  what it would look at is round behind the look, turning no faster than 7 radians a second
  (`LOOK_TURN[0]`), and is itself held to the neck: as the way it goes turns faster than its look
  can follow, the look is turned with it, never further round than the neck. At the loop's ends,
  where the face is to turn is raised (facing out, toward the string of firecrackers there) or
  lowered (facing in, its antlers out) as little as it must, no further than 75 degrees, for the
  head as drawn (its nose, antlers, skull, cheeks and snout: `HEAD_FAR`; its lower jaw and chin, the
  jaw turned as far as it is open: `JAW_SOLID`; and every beard to its tip, each at its own side,
  the three under the chin not being alike either side: `BEARD_ENDS`) to keep 0.15 clear of the
  string (`HEAD_CLEAR`; the string taken as its cord from the front string down to
  its lowest cracker hung, at the head's height, less a cracker's half-length and radius:
  `headClear`): of the least raise and the least lowering that clear it, the one nearer where the
  face is drawn then, so that as the head turns it does not swing from one to the other. That
  raising or lowering is for the face as drawn alone and is not kept in the look. The face as drawn
  turns to where it is to turn no faster than 6 radians a second (`LOOK_TURN[1]`), in every stage,
  so that nothing snaps it round; it is not itself held to the neck (coming in to the coil, as the
  way it goes turns faster than that, it falls behind: measured below). Its jaw is open 0.12, and
  0.75 more for the syllables, 0.6 more in the coil, 0.7 more for an accent's snap (fading at 3 a
  second), at most 1, followed at 10 a second up and 4 down (`JAW`). The pearl leads the head along
  the loop by 2.6, and by as far again as it lags behind where it would be at the head's speed
  (`PEARL`: following at 4 a second, it keeps 2.6 ahead along the loop however fast the head goes,
  round the loop's tight ends as well as along it), 0.75 over it, bobbing 0.12. In the celebration
  it rises toward the coil's top as the coil's pull comes in, and sets off across to it only once
  the pull is 0.35 in (`PEARL_WAY[0]`), so that a pearl round the loop's end from the head as the
  thump comes waits for the head to turn in before it crosses its way; uncoiling, it leaves the coil
  over 3 s (`PEARL_WAY[1]`) for where it will lead the head from the loop's back: in silence, where
  the uncoil takes 6.68 s, it is there by about 3.3 s and still from 3.55 s, and waits there,
  bobbing, 3.13 s until the head comes round to it, up to 5.80 from the head (5.74 while it waits;
  417 px from it on the 1920 page), moving against the head's way for up to 108 steps; talking, the
  uncoil takes 2.23 to 2.33 s and it does not wait, coming up to 3.87 from the head (by a probe over
  64 thumps spread over a lap, silent and under the 150 Hz voice; on 15350f6 it stayed over the
  coil, 2.66 from the head at the most). Coming in, where the head as it will be over the next 0.6 s
  (going on at its velocity against the pearl's) comes within 1.5 of the pearl across the street,
  where the pearl wants to be is raised over the head as drawn, every part of it held in 52 balls
  (`HEAD_KEEP`: the fangs, teeth, tongue, beards, brows, eyes, antlers, mane and waving whiskers
  too), by as much as clears its tops by 0.4 where the head comes within 0.1 of it and less the
  further off, that lift eased in and out at 8 a second (`PEARL_LIFT`), so that the pearl's speed
  changes smoothly. So the pearl is kept clear of the head by where it is led, and the head never
  catches it. As a last resort it would be pushed out of the
  head's and the jaw's solid balls to 0.04 clear of them (`PEARL_GAP`, `clearOfHead`), each step it
  is counted; in every run measured below it never is. The dancers' poles hang 2.4 from under the
  body (`POLE_LEN`), and the pearl's from under the pearl, each reaching down no further than just
  over the body under it (0.08 clear of it: `poleReach`, `POLE_CLEAR`), a dancer's own ring and its
  ten neighbours either way left out (`NEAR`); the pearl's no further than just over the head and
  the jaw as they are drawn either (`overHead`: each of their solid balls, `HEAD_SOLID` and
  `JAW_SOLID`, taken as a cap as the rings are, 0.08 larger), a hundredth while it hangs from inside
  one, and let out to its whole length over 0.6 as the head passes clear of its side or rises wholly
  above where it hangs (`POLE_EASE`, in the street's units). How far a pole may reach changes at
  once as the rim of a ring passes under it (over 24 thumps talking, each watched 15 s, how far the
  pearl's may reach over the head and the jaw changes 0.826 in a step at the most, 2.18 to 1.35,
  0.43 s after the 13th thump, as the head comes in fast); the pole as drawn follows it, taken up no
  faster than 20 a second and let down no faster than 4 (`POLE_RATE`, `stepPoles`: 0.333 and 0.067 a
  step), and the pearl's is taken up for the head as it will be up to 16 steps on, going on at its
  velocity against the pearl's, as well (`POLE_AHEAD`), so that it is up before the head comes under
  it and is not taken up where the head passes by and not under it (taken up for nothing: its drawn
  length falling while more than 0.5 below the least it may reach over the next 0.4 s): 0 times in a
  minute of the plain loop each way and twice through the 32 celebrations of the dragon's guard
  (below), where on 15350f6, looking ahead by the head's velocity alone, 26 and 100 times.
  Uncoiling, as the pearl leaves the coil's middle, the coil's turns pass under its pole, and it is
  taken up at the full 20 a second about 0.5 s into the uncoil, in every celebration: by a probe
  over 64 thumps spread over a lap, silent, under the 150 Hz voice and to music, it shortens by up
  to 85 px in three steps on the 1920 page, from 0.53 to 0.55 s into the uncoil talking and to music
  and from 0.43 to 0.53 s in silence (after a thump 20 s into the 150 Hz voice, from 2.40 to 1.40 by
  0.58 s, 201 to 116 px, and to 1.25 by 0.60 s, 103 px), resting on the coil at about 1 (0.83 at the
  least, 0.87 in silence; under 1 for 32 steps at the longest, 30 in silence) and let down again,
  whole by 1.80 to 1.87 s talking and to music and by 1.92 to 1.98 s in silence (fix round 7's run
  of the seventh review's probe, on ee6a273's code); on 15350f6, where the pearl stayed over the
  coil's middle, it was never taken up uncoiling. Measured under
  Node: in silence it goes round at 1.15 a second, its waves 0.1 high and running from the
  head toward the tail (4 rings in 0.4 s), its jaw 0.12 open; talking, 3.83 a second, its waves 0.48
  high on the mean and running 8 to 9 rings toward the tail in 0.4 s, its jaw open up to 0.54; round
  its loop 0.017 of its speed off at the most in a minute; the pearl ahead of the head, the way it
  is going, in all 1500 steps looked at, by 0.29 at the least (0.79 on 15350f6, led 0.5 radians
  round; by a probe over a minute of the plain loop each way and 16 thumps round the loop, silent
  and talking, every step, ahead on its loop in every step, by 0.115 at the least, 20.35 s after a
  thump, talking; 0.216 on 15350f6, 0.028 on 6fcf9cc). After a celebration's join it leads the head
  from the loop's back, and is ahead of it in every step from the join on, by 0.195 at the least in
  the 13829 steps until the coil has eased off (in the same probe; on 15350f6 its middle was behind
  the head's until 2.18 s after the join, and on 6fcf9cc 2.28 s). On the page, though, as the head
  runs into either end of the loop, the pearl, already round the end, comes back toward it along the
  far side and is drawn behind the head for a moment, over its back: by the sixth review's measure
  (the pearl less the head on the 1920 page, along the head's motion there, while the head moves
  over 2 px a frame, 0.5 in silence), over 180 s of the plain loop it is behind in 9.8% of the
  frames and up to 271 px under the 150 Hz voice, 9.4% and 247 px to music, 9.6% and 264 px to
  phrases and 8.0% and 210 px in silence, and over 600 s after a join 9.0% to 10.6% and up to 277
  px; on 15350f6, led 0.5 radians round, 3.0% and 116 px, 2.6% and 100, 2.6% and 109 and 3.4% and 64
  on the loop. Fix round 6 found no shorter lead at the ends that kept the pearl clear of the head
  as well (the plan gives what it tried), and the owner, looking at the scene running in OBS on
  2026-12-05, accepted it as it is for now ("looks right for now"). Where the viewer is further
  round than the neck allows, its look settles 80.000 degrees from the way it is going (six places
  round the loop); where the climb takes it away from the street (the thump finding it at the loop's
  back: 32 steps going more than 120 degrees from the viewer, up to 171), its face is 80.000 degrees
  from the way it is going at the most. A second of its look with the front string's left-hand or
  right-hand lantern the brightest leaves it 31.0 and 75.2 degrees from it, where with none it is
  39.0 and 93.9 (the head at the loop's right end, the right-hand lantern almost straight over it:
  past its neck the face turns to the side, level, not up over its back, where on 6fcf9cc it looked
  up, 14.6 and 43.3). The head faces within 60 degrees of the viewer, over a minute of each sound:
  silence 95.1% of the time (2 laps), the 150 Hz voice 89.9% and 90.0% (8 laps each), the 220 Hz
  voice 89.9% and 91.0% (8), music 90.9% (7); the dragon goes more than 120 degrees away from the
  viewer, its tail to the street, 9.1% of the time in silence, 11.6% and 11.6% under the 150 Hz
  voice, 11.6% and 11.1% under the 220 Hz one and 11.1% to music. At every Lantern count from 1 to
  100, drawn as on the 1920 page and 1.5 times larger, round its loop and in a celebration (25600
  and 22400 moments looked at), neither the dragon nor its pearl ever meets a lantern: its head
  comes within 0.210 of one at the nearest (the paper of one on the middle string, at 100 lanterns).
  Nor does the dragon meet a firecracker: every step of a minute each of silence, silence with two
  thumps, the 220 Hz voice with two thumps, the 150 Hz voice and music (17700 steps), no part of the
  head as drawn, nor the body or a pole, meets a cracker as drawn or a string's cord. The jaw, the
  chin and the beards come within 0.061 of a cracker at the nearest (the chin, 22.17 s into the
  silence with two thumps, coming in; the check holds them 0.03 off at the least: without the lower
  jaw and the chin in the head's reach the chin comes within 0.017), the rest of the head 0.126 (an
  antler, in silence), the whiskers 0.208 (in silence), the body 1.287 and the poles 1.619 of a cord
  (on 15350f6, with the strings at 8.5 and the jaw, chin and beards left out of the head's reach, a
  beard went 0.087 into a cracker, in 10 steps, an antler came within 0.037 and the whiskers 0.033).
  By a probe over three minutes each of those five sounds and 16 silent thumps round the loop, each
  watched 25 s, every step (14792 steps with the head near a string): none meeting one, the jaw,
  chin and beards 0.061 at the nearest (the same chin), the rest of the head 0.108 (an antler, in
  silence) and the whiskers 0.133 (in silence with two thumps, on its loop). By a probe over a
  minute of silence looked at every step, the head as drawn (its solid parts and its antlers) comes
  within 0.143 of a cracker at the nearest (0.055 on 15350f6; 0.107 on f7918d7, where the raise was
  kept in the look; 0.218 on 6fcf9cc; with fix round 3's look and the face not raised or lowered,
  0.189 into the right-hand string); by a probe over 16 thumps round the loop, silent and talking,
  each watched from 2 s before to 22 s after, and a minute of the plain loop each way, looked at
  every step, where the face is to turn is raised for it up to 22.5 degrees from the look (41.95 s
  into the plain loop, in silence) and lowered up to 7.9 (42.28 s), in 0.2% of the steps on the loop
  (33), and raised up to 26.9 in 0.3% of the steps coming in to the coil (8; 0.10 s after a thump,
  silent), and at no other time (on 15350f6, raised up to 23.8 and lowered up to 21.6 in 0.5% on the
  loop, and raised up to 26.9 in 0.4% coming in). In those runs the face as drawn (the way the head
  is turned, before its snout's lift) turns 5.730 degrees in a step at the most in every stage but
  the held coil (0.130 there); on f7918d7, 42.8 on the loop (at its right end, in silence, as it was
  lowered at once), 9.8 coming in to the coil and 6.7 climbing, uncoiling and after the join; on
  6fcf9cc, 5.8 on the loop and 11.4 coming in. The head as a whole is kept level with the world, so
  where the face is pitched up or down it turns further round the upright than the face does: in
  those runs up to 9.668 degrees in a step after the join (17.20 s after a thump, talking), 8.128 on
  the loop talking and 6.465 in silence, 8.574 coming in (silent), 7.523 climbing and 6.316
  uncoiling, and its snout's axis 6.174 at the most (coming in, silent), smoothly, rising and
  falling over several steps, never a snap (the fifth review measured 9.84 on the loop at its right
  end, under the 150 Hz voice at another seed, the face pitched 57 degrees up toward a lantern
  overhead). Held at the top of its climb, it faces within 2.373 degrees of the viewer from when it
  stops climbing (2.373 on f7918d7, 1.686 on 6fcf9cc). Coming in to the coil, turning no faster than
  it does, the face falls behind the way the head goes as the head turns in fast: up to 99.8 degrees
  from it (0.25 s after a thump, talking), more than 80.5 in 46 of the 2492 steps coming in, for 19
  steps (0.32 s) running at the longest; over 96 thumps spread over a lap, up to 108.7 under the 150
  Hz voice (0.43 s after its 23rd), 104.2 to music and 93.3 in silence, for 19, 19 and 13 steps
  running at the longest, and over 48 thumps spread over 15 s under the voice 107.3, for 20 steps
  (the fifth review measured up to 109.5 and 21 steps); on f7918d7 the neck held it to 80.0 there by
  turning it up to 9.8 degrees in a step, and on 6fcf9cc it came 169.5 from it. On the loop,
  climbing, held, uncoiling and after the join it is 80.0 from the way it goes at the most. Over 16
  thumps round its loop in silence and 16 talking, each watched every step from 2 s before to 22 s
  after, and a minute of its plain loop each way (53280 steps): its snout, nose, ridge, mouth, jaw
  and chin come 0.000 inside its neck (its first 14 rings, the first only behind it), coming in,
  climbing, held, uncoiling and on its loop; the solid pearl comes 0.000 into the head's and the
  jaw's solid balls, and is pushed out of them in no step; the pearl's pole as drawn goes 0.000 into
  the head; a pole's length as drawn changes 0.333 in a step at most (the pearl's, taken up coming
  in, 0.30 s after the first thump, silent; let down 0.067 at the most, a dancer's, uncoiling,
  talking), and as it eases a pole is drawn into a ring (any but a dancer's own and its ten
  neighbours either way, the ring taken 1.06 times as tall as wide and the pole 0.035 round) 0.059
  at the deepest and for 3 steps (0.05 s) at the longest (a dancer's, uncoiling, talking); the
  dancers' poles are drawn their whole 2.4 on the loop and 0.188 long at the shortest in the coil
  (uncoiling, in silence). On 6fcf9cc, in the same runs, the face came 0.406 inside the neck (its
  chin, climbing, talking), the pearl 0.253 into the head (on the loop, in silence), and a pole
  changed its length 1.911 in a step (a dancer's, uncoiling, in silence). In those runs the pearl
  moves smoothly: its velocity (its move in a step) changes 0.0051 in a step at the most on its loop
  (46.27 s into the plain minute, talking), 0.0052 after the join (talking) and 0.0165 coming in
  (0.25 s after a thump, talking; over 0.015 in 5 steps), where on 15350f6, pushed out of the head,
  it changed 0.0787, 0.0604 and 0.1404 (over 0.015 in 63 steps coming in). Its surface is clear of
  every part of the head and the jaw as drawn (the antlers' tines and the nostrils' rings as tight
  as they are drawn; the fangs, teeth, tongue, beards and whiskers too) by 0.272 at the least on its
  loop (the chin, in silence), 0.105 coming in (a nostril, 0.28 s after a thump, silent; 0.055 with
  the tines and the nostrils' rings taken fatter, as before fix round 6) and 0.270 after the join
  (the chin, in silence). Coming in after a thump at every step of a lap, wider than those runs, it
  is clear by 0.0535 at the least in silence (an antler's tine as `HEADT` has it, 0.63 s after a
  thump at the run's step 1162, the lap's step 862; 1488 thumps, as the check runs them), 0.186
  under the 150 Hz voice (a nostril; 535 thumps) and 0.173 to music (a nostril; 600 thumps), pushed
  out in no step. With the tines and the rings taken fatter (`HEADX`, as before fix round 6), the
  same 1488 thumps come 0.0008 into that tine at the nearest, at the same step, the only one of them
  to go in, and a nostril next, 0.0003 clear at the run's steps 497 and 498 (fix round 7's run of
  the seventh review's sweep; the sixth review measured 0.011 that way over 96 silent thumps). The
  sixth review's 0.060 clear at step 1162 is the tine by the drawn triangles, beside the check's
  0.0535 by `HEADT`. On 15350f6 a beard came 0.291 into it on the loop, the mane 0.283 coming in and
  a fang 0.257 after the join. At the end of the climb, held and as it starts to uncoil, the pearl
  hangs over the head, in front of it from the camera, and the antlers and the mane pass into it
  behind: climbing, in 326 steps of the climb's last 1.08 s, 0.258 in at the deepest (the mane,
  talking); held, in all 11373 steps, 0.289 (the mane); uncoiling, in 1265 steps of its first 0.80
  s, 0.342 (the mane); nothing else of the head comes into it. Held, it hangs over the coil's
  middle, 0.047 across the street from it at the most, and 0.793 over the head at the least (0.024
  and 0.746 on 15350f6). A dancer's pole, hanging its whole length, is not kept off the head: the
  head passes through it coming in and climbing. By the lower-bound measure the guard takes for the
  pearl's pole (`HEADM`: how far into a ball, as a share of the way to its middle, times its least
  half-size), in the guard's runs (its 16 thumps silent and 16 talking, by a probe) up to 0.097 into
  the back of the skull coming in in silence (for 33 steps running) and 0.123 into the chin climbing
  (in silence; 0.100 talking, 6 steps running); over 96 thumps spread over a lap, each sound, up to
  0.139 into the chin climbing in silence (2.47 s after the 96th thump; the skull 0.108 coming in,
  34 steps running), 0.133 into the chin under the 150 Hz voice (6 steps running at the longest),
  and to music 0.124 with the thumps spread over its own lap and 0.140 spread over 1488 frames (the
  chin). By the exact distance to each ball's surface it goes deeper: in the guard's runs 0.104 into
  the skull and 0.145 into the chin in silence and 0.129 talking (32 and 4 steps running), and over
  96 thumps 0.149, 0.148, 0.146 and 0.150 into the chin (the skull 0.117; 34, 5, 4 and 4 steps
  running at the longest; outside a ball the lower-bound measure puts the pole nearer it than it is,
  so its runs are the longer). These figures are fix round 7's, by the seventh review's probe with
  its cut made safe for a thin ball (on ee6a273's code, each pole looked at every 0.004 of its
  length); the 0.101 given for the skull before did not come again (nor, by the seventh review's
  run, on 3037467's code). The head is between it and the camera there (the fifth review's ray
  casts), so that it is never seen. By a probe over 48 thumps spread over 15 s under the 150 Hz
  voice, each watched 15 s, looked at every step: a pole is drawn into a ring 0.121 at the deepest
  and for 3 steps running at the longest (a dancer's, uncoiling), in 100 of the 43200 steps; in the
  guard's runs in silence, none. The pearl's pole clears every ring by 0.021 at the least. How far
  the head and the pearl move from one step to the next, as drawn on the 1920 page: through 30 s of
  the 150 Hz voice with one thump 10 s in, 0.116 and 0.166 in the largest step (the pearl 0.52 s
  after the thump, crossing to the coil; 0.140 on 15350f6); over 48 thumps spread over 15 s, each
  watched 15 s, 0.160 and 0.173 under the 150 Hz voice (the head 0.12 s and the pearl 0.48 s after a
  thump, coming in), 0.151 and 0.173 to music and 0.146 and 0.170 in silence (on 15350f6, where the
  pearl was pushed out of the head, the pearl's 0.247, 0.248 and 0.171; on f7918d7 0.167, 0.153 and
  0.147 for the head, the pearl's the same; on 6fcf9cc 0.153 and 0.184, 0.138 and 0.179, and 0.132
  and 0.172).
- **The head.** Carved and painted: a skull and cheeks, a long snout with a gold ridge and a gold
  lip line, a bulbous gold nose with flared nostrils, heavy carved brows over small amber eyes (slit
  pupils, a gold rim, a lid slanting down to the snout), a forehead plate with a jewel, antlers with
  a tine, finned ears, a mane of spikes in two rows round the back, the upper teeth and fangs; the
  jaw, hinged under the ears, has a gold chin, a lip line, teeth, a tongue and a long beard; two
  long whiskers that curl as it goes. It is drawn 0.15 ahead of where it is and 0.08 higher, its
  snout raised 0.1, and 0.25 more as it rears (`HEAD_AT`, `HEAD_TILT`). The tail ends in a fan; a
  fringe runs along the belly and a crest along the spine.
- **The coil.** In the celebration the dragon climbs round its pearl at the loop's middle (`COIL`),
  so that coming in it never crosses its own body, which lies along the loop: round (0, 2.35) on the
  ground, 1.0 across and 0.9 of that in depth, wound the way the loop goes round its middle
  (clockwise seen from above, the street to the front). At the thump it goes on round its loop while
  it comes down (or up) to the climb's foot, at 5 a second at the most (`VY`), and from 0.85 of the
  way there (`LAND`) in to the coil, at 4.5 a second at the most (`VIN`), going round no faster than
  1.3 over its distance from the middle (`CAP`), and turning no more sharply than a radius of 0.7
  (`BEND`), so that the body it lays there is never creased. In the coil its head is told how its
  target goes and aims a step behind it, so that once on it, it keeps to it exactly, a step late,
  however it turns or brakes. It climbs 1.15 a turn (`PITCH`: more than the body is thick, so that
  no turn touches the one below) to 3.9 high, at 3.8 radians a second, slowing to a stop over its
  last 0.5 radians (`STOP`) 2.1 radians round the coil from its right (`END`), going toward the
  street. Where it gets in is planned at the thump (`planIn`: twice, with the climb's foot at its
  usual height and then at the one that gives), and from there it climbs to the place 2.1 radians
  round as far round as it can without its foot coming lower than 2.45 high, within a turn of the
  most it may (`FLOOR[0]`: a climb from lower comes in low and near enough to the viewer for its
  beards to reach the foot of the picture); where the thump finds the head at the loop's very back,
  1.7 (`FLOOR[1]`, eased between the two a little way round), so that there it climbs nine tenths of
  a turn or more and its tail is off the way in before its head comes back by to join the loop. Over
  the last 1.5 radians of the climb (`REAR`), once it is wholly in, it rears 0.3 up and 0.4 toward
  the street, carried down 14 rings of its neck; the pearl rises 0.5 over the first 2.7 s (`RISE_T`)
  to hang 1.35 over the top. The coil comes in at 2.6 a second and goes at 0.9; in it the head looks
  no further than 80 degrees from the way it is going, as on its loop, and the climb ends with it
  going toward the street, so that held at the top it faces the viewer. As the smoke clears it
  uncoils: on round the way it
  climbed, getting going over 0.8 s (`GO`) and then at its own speed, out past its turns to the
  loop's depth over 1.2 radians (`WIDEN`), then up to the loop's back, half way round the loop,
  where it takes up its loop again, the rest of the step that gets it there taken on round the loop;
  the coil's look (its stillness, its jaw and the pearl) and its way of following its target ease
  off from when it takes up its loop. Measured under Node, for 14
  thumps a second apart round its loop: the coil turns 0.62 to 1.56 times from when its pull is half
  on to its end, and the head goes round the coil's middle 0.64 to 1.59 times, always the way the
  coil turns and within 0.053 of a turn of it, as it climbs from 2.38 to 3.30 high to 3.90 (from
  2.60 at the lowest where the thump finds it anywhere but the loop's back; at its very back, 1.48
  turns); it rears to 4.20, nine tenths reared 0.83 s after its head reaches the top, and faces
  within 0.0 degrees of the viewer all the while the coil is held; held, 21 to 57 of its 74 rings
  are wound round the pearl, the lowest and the highest 0.80 to 1.74 apart in height; the climb ends
  1.3e-15 radians off at the most, from six places round the loop. For 200 thumps spread over a lap,
  silent and talking, each watched 4.5 s as it comes in and climbs, every point of the head (its
  solid parts, jaw, beards, antlers, mane and whiskers) through the camera on both page shapes, at
  the drift the sheet has and at drift 100's two ends: its lowest point 0.880 (silent) and 0.900
  (talking) of the half-height below the middle, its highest 0.445 and 0.524 above, its widest 0.883
  and 0.835 of the half-width out, none reaching the band the canvas's fade clears (0.91 and 0.93).
  For 24 thumps spread round its loop, each watched for 15 s under the 150 Hz voice through the
  climb, the held coil, the uncoiling and after, the body never passes through itself (each ring's
  middle is further from every ring 8 or more along it than their two radii, by 0.194 at the least,
  after it takes up its loop), and the head moves 0.1417 in its largest step. Climbing, as the head
  passes over the coil's turn below it, its open jaw and its chin go into that turn (rings 26 to 48,
  past the neck's 14) for ten steps or so at a time, mostly hidden from the camera behind the turn's
  front: over 16 thumps round the loop, each watched every step, 0.364 at the deepest in silence and
  0.369 under the 150 Hz voice (the chin, ring 44; 20 and 89 steps deeper than 0.05), and over 48
  thumps 0.379 and 0.378 (67 and 252 steps); as deep before these rounds, in more steps (the fifth
  review measured 0.370 on 6fcf9cc and 0.367 on 02b61a8). For 48 thumps spread
  over 15 s (30 s in silence), each watched 21 s, 0.194 at the least under the 150 Hz voice and to
  music, and 0.171 in silence (uncoiling; 0.151 for 96 thumps in silence looked at every step). For
  16 thumps round its loop in silence and 16 talking, each watched every step from 2 s before to 22
  s after (its face against its neck in every stage: above): the sharpest bend of its spine is 1.071
  times the ring's drawn height in radius (coming in, talking); it takes up its loop without
  slowing, its least speed in the 1.2 s after against its mean in the 0.3 s before 0.789 at the
  least, and its speed changes 0.032 a second from one step to the next at the most from 1 s before
  to 2 s after (talking), and 0.216 as it gets going to uncoil (talking). Uncoiling, it takes up
  its loop 0.014 from where its head was making for, 0.28 of a step taken on round it (three
  thumps). Through the scene's `update()` at 60 frames a second, syllables of 0.2 s each 0.3 s at a
  level of 0.8 (24 thumps round the loop), it is back on its loop 10.98 to 11.00 s after the thump,
  a quarter of a second before the voice is answered again (11.22 s), and the coil's pull is under a
  tenth 13.55 to 13.57 s after it; in silence, still uncoiling when the voice is answered again,
  15.28 to 15.30 s and 17.85 to 17.87 s.
- **The firecrackers.** A string at each side (`CRACK`), hung from the front string 8.7 either side
  of the middle (out past where the dragon's whiskers and beards reach as it turns at the loop's
  ends: at 8.5, with the face turning no faster than 6 radians a second, a beard still met a
  cracker) on a lead of 0.6: 60 crackers 0.072 apart in a herringbone. At the thump each goes off
  from the bottom up (`chain`): from 0.12 s after it (the right 0.03 s later), each 0.066 s times
  0.4 to 1.6 after the one before, and after every run of 4 to 9 a pause of 0.12 to 0.28 s; the
  whole string done by 5.3 s after the thump (a slower chain is played that much faster). A bang is
  a flash, six gold sparks, three small puffs of smoke and three red shreds, and its string jumps. A
  string swings no further than takes its foot (its lowest cracker) 0.4 across the street and 0.2
  into it from where it would hang straight down, and never past 0.3 and 0.25 radians
  (`CRACK.REACH`, `swingRoom`): a long string swings less far than a short one, and a bang makes it
  jump that much less, so that its crackers stay off the canvas's edge however it swings. Once the
  smoke clears they are hung again from 1.6 s after, top first over 2.4 s, each growing in over 0.45
  s (its string's room closing as it grows in). Measured under Node: every one of the 120 goes off,
  the last 5.30 s after the thump; on the left 22 bangs follow the one before within 0.06 s and 9
  come after a pause of over 0.11 s (25 and 8 on the right); each bang in a run follows the one
  before after 0.025 to 0.102 s; all hung again by 13.03 s after the thump. Held as far as it can
  go, a string has its foot 0.400 across the street and 0.200 into it with all 60 hung (0.326 and
  0.200 with 8, 0.177 and 0.148 with 1); in the 10 s from a thump (eight celebrations) a string is
  at the end of its swing 0.1% of the time.
- **The syllables' sparks.** `popStep(st, how)`: on each syllable while the voice's shape shows 0.3
  or more (`POP_GATE`) and no celebration is on, gold sparks pop under the lanterns of the band that
  leads, on a string at random: 16 times Firework rate's share times 0.6 to 1.8 (`POP`), flickering
  glitter, with a small flash. The kit's beat comes as a syllable starts, a few steps before the
  voice's shape shows, so a beat waits up to 0.25 s for it (`POP_HOLD`) and is then let go (measured
  under Node: a click, and the voice with no beats of its own 0.2 s later pops once, 0.3 s to 5 s
  later not at all), and the first syllable of a phrase pops as the rest do. Below Firework rate 50
  the flash shrinks with the sparks, its size as the square root of the share (its area as the
  sparks) and its light as the share; from 50 up it is as at 50. With the mic off and Idle animation
  on, a pop every 1.6 to 3.4 s (`IDLE_POP`) in place of the syllables. Measured under Node: 0, 9.5,
  18.5, 29.0 and 39.6 sparks a syllable at Firework rate 0, 25, 50, 75 and 100; a pop's flash of
  size 0.126 and light 0.080 at Firework rate 5, 0.283 and 0.400 at 25, and 0.400 and 0.800 at 50
  and at 100; every syllable pops, under quiet and normal talk alike (635 pops for 635 syllables, 82
  of the 82 that start a phrase), and through the scene's `update()` the same 90 s of talk pops 175
  times at 30, 60 and 144 frames a second; with the second voice from the left leading, and the
  second from the right, each of 40 pops is within 0.121 of a string's span of the middle of its
  voice's lanterns; with the mic off and Idle animation on, a pop every 1.73 to 3.40 s (22 in a
  minute).
- **How a spark burns.** `stepSparks(st)`: a spark stays where it is born for that step and flies
  from the next; it slows by its drag (3.2 a second) toward 0.3 of the wind and falls toward its own
  fall speed, worked out exactly over the step, and goes the step its age reaches its life. A flash
  is a spark of glow alone and a light (`flash`): its light lasts twice as long as its glow, falling
  as the square of what is left of it (a cracker's flash of 0.11 s gives 1.6, 0.9, 0.4, 0.1 and 0 at
  each 0.055 s).
- **The paper.** Confetti (red and gold cards) and the crackers' shreds (smaller, red) each fall at
  their own pace and drift their own way, fluttering from side to side in the wind, so a burst
  spreads out as it comes down; each grows in, and shrinks away near the ground and over the last
  second of its life. In a quiet street, while fewer than 7 pieces drift down, a new one starts now
  and then (`DRIFTERS`). Measured under Node: confetti flutters down at 0.43 to 1.05 a second, a
  shred at 0.38 to 0.93.
- **The smoke.** Each bang leaves three puffs 0.12 to 0.18 across, growing 0.3 a second and lasting
  5 to 9 s. A puff takes the wind's speed and its own rise (0.1 to 0.18 a second) at 1.2 a second
  (`SMOKE_DRAG`), comes in over 0.25 s and from 0.35 of its life thins and wears into wisps
  (`SMOKE_IN`, `SMOKE_OUT`, `SMOKE_WEAR`), turning at up to 0.3 radians a second. `paintPuffs`
  paints four billows once; the shader wears a puff by cutting its billow below a rising level. As
  the celebration clears each puff goes within 1.2 s, fading out over 2.4 s (`CLEARING`). The wind
  down the street is 0.12 to the right, and 0.08 more on a wave 203 s long and 0.05 on one 57 s long
  (`WIND`), one and the gust times as strong in the celebration (the gust follows its aim at 4 a
  second, the aim 1 at the thump and dying away at 0.5 a second: `GUST`). Measured under Node: 360
  puffs at the most, gone 3.60 s after the clearing starts; six celebrations 30 s apart have 360,
  359, 360, 359, 360 and 359 puffs in the air at the most, each puff's place freed and used again.
- **The light.** `stepLights(st)`: a lit lantern gives 1.6 times how far over its ember it glows, a
  flared one 2.2 times its flare (`LAMP`), a flash its strength times the square of how much of its
  life is left (`flashLight`). A lantern's light is at the middle of its paper as it is drawn, where
  its halo is, on a small page too; it is a hot red-orange while it glows (`HOT`) and the flare's
  gold while it flares (`FLARE_C`). The four brightest sources each hold one of eight lights (`NL`,
  `LIGHTS`), which light the dragon, the paper and the smoke, and keep it: one holding a light ranks
  1.25 times as bright, so two near-equals do not swap back and forth. A light whose source is no
  longer among the four fades out over 9 steps before another source may take it, and a source
  taking a free light fades in over as long. A new flash among the four has its light at full at
  once (it is new light anyway) if a light is free; a new flash not among them (a cracker's, while
  the flared lanterns hold the four) takes a light still free all the same, at full, and fades out
  from there, ranked no brighter for holding it: each bang flickers on what is near it. No light is
  ever taken from another in one step. Measured under Node, step by step: in 320 changes of hands
  (all eight lights held in 166 steps, 14 flashes born with every light held) none was taken from a
  source still there before the end of its fade, and a source gone was giving nothing as it went
  (0.0000 at the most); every light as bright as its source times how far it has faded in (a flash's
  checked in 1849 steps); 180 new flashes at full; each bang lights the street though the flared
  lanterns hold the four (a light at 1.60 the step it goes off); a light a lantern holds 3.0e-7 off
  the middle of its halo at the most, drawn as on the 1920 page and 1.5 times larger; a lantern
  holding a light throws (1.00, 0.19, 0.02) in linear red, green and blue while it glows and (1.00,
  0.50, 0.06) while it flares.
- **The celebration.** `celebrate(st)`: a hard peak of the mic, through the real
  `TimbreHelix.createShatter` machine (Celebration sensitivity its threshold, by DNA's rule), starts
  it: both strings of crackers go off, every lantern flares, the dragon climbs its coil, the wind
  gets up, confetti bursts over the street four times from 3.0 s (60 pieces each) and once more at
  the pearl at 3.8 s (80: `CONFETTI`), each with a flash and gold glitter, and is thrown over it
  from above six times, 34 pieces each, from 2.9 s, 0.35 s apart (`SHOWER`). The stages (`CELEB`):
  the bang, until the chain is done; from 5.6 s the hold; at 8.6 s the clearing (the smoke clears,
  the dragon uncoils, and from 1.6 s later the crackers are hung again); 2.6 s later the voice is
  answered again, the lanterns easing back in (`answer`, at 0.8 a second, and out at 3), and the 10
  s after that is the rest (`REST`). No syllable pops through the bang, the held coil or the
  clearing. With the mic turned off mid-way and Idle animation on, the celebration plays out as it
  would have. With Idle animation off as well, the street stops where it is, as every kit scene does
  with the mic and Idle animation both off (each takes no step then), and plays out from there once
  the mic is back. The rule for peaks: a peak while a celebration is on or in its rest is
  `accent(st)`: the dragon snaps its jaw and the pearl throws 24 gold sparks, 30 pieces of confetti
  and a flash (and while the crackers go and the coil holds, the lanterns flare 0.3 more), at most
  one each 1.5 s and six for a celebration and its rest (`ACCENT`); it never makes the celebration
  longer. Any other peak starts a celebration, however long since the last. `heedMachine(st,
  machine, ask)` steps the real shatter machine as the scene does and hands every peak it hears to
  `celebrate(st)`: it hears a peak by DNA's rule (the raw input at or over the threshold with the
  mic on, one each 0.6 s at most); its pieces are never let come home, so whether it calls a peak a
  shatter or a jostle decides nothing. DNA's other rule, no peak heard until the mic has been on 0.4
  s, the machine keeps only while it is whole, so the scene keeps it (`MIC_REARM`): until the mic
  has been on 0.4 s since it last came on, or since the page loaded, `heedMachine` shows the machine
  no peak (the first frame seen with the mic on after one seen with it off counts nothing toward
  that, however long that frame took, so a stall as it comes on does not shorten it), so a pop as
  the mic comes back starts nothing and adds nothing, after a celebration as before the first.
  `heedGap(st, reset)` counts the machine starting again after the page has stopped drawing. A page
  that stalled is not the mic coming on: when the machine starts again whole after a stall with the
  mic on, it is told its own wait is past and shown the frame's peak again, so a thump as the page
  draws again, or just after, is heard. A mic opened anew while the page drew nothing is still the
  mic coming on: the page's capture says each time it opens the mic (a `timbre:mic` event,
  'acquiring'), at once, even while the page draws nothing (a hidden source); each is counted
  (`micOpening`), and the first frame drawn after it starts the mic's 0.4 s again, so a pop as it
  opened is not heard, a stall or not. Measured under Node: a thump while talking at 10.00 s: the
  crackers done and the coil held from 5.60 s after it, the smoke clearing from 8.60 s, the voice
  answered again from 11.22 s (10 or more lanterns lit again 11.60 s after the thump); confetti 720
  pieces in the air 4 s after the thump, 867 at the most; talking all the while for 35 s, 34
  syllables popped before the thump, none from it until the voice was answered again, 8 in the 2.12
  s after that, 18 in the 5 s after and 47 to the end of the run (and in a run of the celebration
  and 13.33 s of talk, none until the voice was answered again and 8 in the 2.13 s after). The mic
  turned off 2 s after a thump while talking, for 10 s: with Idle animation on, the celebration
  played out and the voice was answered again 11.22 s after the thump, as with the mic on; with it
  off, the street stood still from 2.00 s after the thump (in its bang, 43 crackers gone off, 129
  puffs and 134 pieces of paper in the air, the coil's pull 0.994) until the mic was back, and then
  played out, the voice answered again 11.22 s after the thump by the street's own time. A pop as
  the mic comes back on (off 0.1, 0.5 or 2 s, Idle animation off and on, before any celebration,
  during one, in its rest and after it) is heard in none of the runs, and a thump 0.5 s after it is
  heard in all, 12 times a celebration and 12 times an accent as the street stood; at page load the
  same. With the mic on throughout, a thump 0, 1, 6 or 23 frames after the page stalled for 1.2 or 5
  s starts a celebration every time; with the mic turned off and on again, at 48 frames a second, a
  thump 0, 1, 10, 18 or 19 frames after it comes on is not heard and one 20 frames after is (0.396
  and 0.417 s: the first frame it is seen on counts nothing, where one counting a step would hear it
  at the 19th), with or without a stall on the frame it comes on (at 60 frames a second, 23 frames
  after it not and 25 after it heard; on 15350f6 one 23 frames after such a stall was heard); and
  with the mic opened anew while the page drew nothing for 1.2 or 5 s, the same, before the first
  celebration and after one. Measured too through the scene's own `build()` and `update()`
  (three.js, the canvas and the page stood in for) at 30, 60 and 144 frames a second: a pop as the
  mic opens is not heard, and at 30 frames a second, the mic turned off for 1 s and on again, the
  pop as it comes back is not heard and a thump 0.5 s after it is; talking lights 42 lanterns and
  pops on 20 syllables at each rate; a thump 6 s in is the one celebration,
  played out by 19 s; with the mic seen off and then on after the page drew nothing for 0.05 to 600
  s, a thump is first heard 0.400 to 0.433 s after the frame it comes on, at each rate (0.300 to
  0.333 s on 15350f6, the stall counted). And through them, nothing calls `Math.random`, `Date.now`
  or `performance.now`; the page's `slices` and `micBands` set to nonsense change nothing in the
  street, to the last digit; the shatter machine is stepped once a frame (540 steps in 540 frames),
  always told its pieces never come home (`reconnectS` Infinity), and shown no peak until the mic
  has been on 0.4 s.

Peaks, measured under Node for four minutes each, thumps at a steady pace (talking under the
threshold between them) and a loud voice peaking every 0.6 s:

| The mic | Celebrations | Accents (most to one) | The voice answered between them | Lanterns lit then |
|---|---|---|---|---|
| A thump every 3 s | 10 | 60 (6) | 12.8 s or more | 48 or more |
| every 3.5 s | 10 | 58 (6) | 13.3 s or more | 47 or more |
| every 4 s | 10 | 49 (5) | 12.8 s or more | 48 or more |
| every 4.5 s | 11 | 42 (4) | 11.3 s or more | 47 or more |
| A loud voice peaking every 0.6 s | 11 | 66 (6) | 10.4 s or more | 47 or more |

None was ever stuck in a celebration. A peak each 0.67 s for 17 s after a thump: a celebration, then
six accents 2.00 s apart at the least, then nothing.

- **In silence.** With the mic on, the lanterns go back to their embers (in the runs measured above,
  3.42 s after the voice stops in the slowest of the check's ten and 3.52 s in the slowest of 1584
  more) and sway in the wind, the dragon idles round its loop, and a few pieces of paper drift
  down. Measured under Node, a minute of silence after talking: every lantern back at its ember,
  none lit and none holding a light, none of the sparks left, the dragon at 1.15 a second, and 6
  pieces of paper drifting down (7 at the most). With the mic off and Idle animation on, 0.3 of the
  lanterns are lit in a wave and a pop comes every 1.6 to 3.4 s; nothing starts a celebration. With
  the mic and Idle animation both off no step is taken: the street and the camera's drift stop, a
  celebration under way too (see the celebration).
- **The pools.** 4096 sparks (`SPARKS`): the syllables' and the crackers' sparks, glitter and the
  flashes; 1600 pieces of paper (`PAPERS`); 900 puffs (`SMOKES`); 48 flashes' lights (`FLASHES`).
  Each takes the lowest free place, and a full pool takes no more and counts each it could not take.
  Measured under Node, two loud minutes at the heaviest settings (100 lanterns, Firework rate 100)
  with a thump every 3 s (5 celebrations, 30 accents): 179 sparks at the most, 913 pieces of paper,
  360 puffs and 11 flashes' lights; none refused.
- **What is drawn.** `createSheet()` is what `dress(out, st, kS)` fills: each lantern's matrix (as
  three.js keeps one), its glow, flare, seed and growth; their halos and the pearl's; the cords (the
  strings, each lantern's hanger and the crackers' strings, each piece's ends and half-width); the
  crackers' matrices; the dragon's body, fringe, crest and whiskers as points and normals, its
  head's and tail's matrices, its jaw, its poles and its pearl; the paper's matrices and colours;
  the sparks' four lists of four and the smoke's lists; the lights. Each is drawn as far on as the
  street is ahead of its steps. On a canvas under 520 high (`SMALL`, `smallOf`), a lantern is drawn
  as much as 1.5 times larger (the square root of how much smaller), as far as its neighbours leave
  room on a string hung in one row (on a staggered string, none), and on the front string no more
  than 1.25 times (`big`); the crackers up to 1.3 times and the paper up to 1.4. How much larger
  each lantern may be drawn (`wideFor`: as large as its neighbours allow, up to the string's own
  most) is followed by a spring, critically damped, at 4 a second (`SIZE_RATE`), held while lanterns
  taken down from its string are still shrinking, and the size it is drawn at is taken from that
  (`drawnR`), so that as Lantern count changes no lantern's drawn size changes at once. The canvas's
  height is measured as each frame is drawn and used for the next; on the first frame, before the
  canvas has been drawn, it is read from the canvas itself, so a small page is drawn at its size
  from the start (measured through `update()`: 1.3166 times larger on the first frame at 300 high,
  1.5 at 220). Measured under Node: of 60 lanterns on a small page, 22 of the 22 on the back string
  are drawn larger (1.07 to 1.37 times), 21 of the 21 on the middle one (1.05 to 1.31) and 16 of the
  17 on the front one (1.00 to 1.23); of 100, 16 of the 18 on the front string (1.00 to 1.15), the
  back and middle strings being staggered; Lantern count moved between each two of 12 counts from 0
  to 100, in one go and a step a frame, silent, drawn up to 1.5 and up to 1.32 times larger, a
  lantern hung all the while changes its drawn size 1.20% in a step at the most (64 to 12 in one go,
  at both), any lantern its size apart from its growing 1.20%, and one hung all the while slides
  0.687 along its string in a step at the most (12 to 100 in one go); between each two of 58 counts
  (every even count from 0 to 100, and 1, 3, 5, 7, 9, 65 and 99), the same two ways and at the same
  two sizes, 1.56% in a step at the most (70 to 8, in one go and a step a frame alike, a lantern on
  the front string), the slide the same 0.687, and no step with two lanterns of a string touching;
  moved from 100 to 0 in one go, none is drawn larger on its way out; every lantern drawn has its
  gold caps (60 and 60; at Lantern count 10, 10 and 10). Measured in the render suite on the 300x220
  page: on a canvas 130 high, a lantern may be drawn 1.50 times larger, its radius 3.4, 3.6 and 4.1
  pixels (the least, the median and the most).
- **The step.** `stepStreet(st, how)` is one step of 1/60 s: the ear, the looks, the level and the
  wind, the celebration, the lanterns, the dragon, its jaw, the crackers, the syllables' sparks, the
  sparks, the paper, the smoke and the lights. `advance(st, dt, how)` takes the steps that are due,
  a step once half of it is due and six at most (`STEPS_MAX`). A street is its seed and its sound:
  `createStreet(SEED)` makes one, `rand(st)` is its own generator, and nothing in it reads
  `Math.random` or a clock. Measured under Node, the same sound gives the same street at 30, 60 and
  144 frames a second, to the last digit.

Worth knowing:

- The lanterns are their paper, drawn with a shader of its own, and their gold (caps, a knob, a knot
  and a tassel), each one instanced mesh on the sheet's matrices. A lit lantern shows its candle
  through the paper, 0.1 of it in silence and 2.0 more times its lighting up to the power 1.5
  (`LIT_IN`), its ribs and the gold bands by its caps dark against it; as it flares it turns gold
  (`FLARE_IN`), the ribs and bands lit gold too; its halo, added light round the middle of its
  paper, is 0.3 bright times its glow squared and 1.8 radii across and 1.4 more as it glows
  (`HALO`). An unlit lantern is lit only from outside. Measured in the render suite, the middles of
  unlit, lit and flared lanterns (the median of each, of 30 unlit, 28 lit and 60 flared, the
  lanterns alone) come to a luminance of 36, 199 and 214 over a dark grey (30) and 36, 199 and 214
  over a light one (217); on the paper round the middle green is 0.09, 0.55 and 0.76 of red (unlit,
  lit and flared), a flared one gold beside a lit one's red.
- The sparks are one instanced quad drawn two ways from the sheet's own lists, as the fireworks'
  are: the solid dot (a white-hot core, its colour, and an edge darker still, its colour times 0.42:
  `EDGE_DARK`), so a spark reads on a light page as on a dark one, and its glow, added light. A pale
  dot leaves up to 0.15 of the page showing (`PALE_SEE`, the fireworks' rule). A spark is never less
  than a pixel and a half across, worked out from the canvas's height as the kit sized the camera,
  never read from the page each frame. A dot hides the page by its opacity but never darkens light
  already drawn: its blend keeps the brighter of the dot and what is under it, channel by channel.
- The scene asks the kit for no afterglow (`LINGER`, 0.001 s): nothing here leaves a trail, so Trail
  veil, which set the old effect's sky and the dragon's opacity, no longer changes it.
- The dragon is drawn less than whole (Dragon opacity under 60) by drawing its shapes into depth
  first, so only its nearest surface is seen and its far side never shows through its near side.
- The smoke is grey, normally blended, and lit by the flashes (`SMOKE_LIT`).
- The transparent things are drawn in a fixed order of their own: the cords, the lanterns and the
  crackers, the dragon's depth (when it is drawn less than whole), the dragon and its poles, the
  paper, the halos and the pearl's flames, the sparks' glow, the smoke, the sparks' dots.
- Its colours are its own: the palette does not recolour it (measured in the render suite: under
  Colour hue 0 and 3, mid-celebration, the picture the same, colour for colour).
- The dragon's scales (1024x256), its fringe (256x64) and crest (512x64), the poles' fade (4x64) and
  the puffs (512x512) are painted once, into canvas textures; the scene makes five GL textures in
  all as it starts and deletes every one when it stops (measured by the render suite).
- The cost, measured in the full render suite run on 6bd1947 (the code as it stands after fix
  round 5, on the owner's rulings on the pearl, the firecrackers and the mic) with every setting at
  its heaviest (100 lanterns), the better of two passes, in ms (script and whole frame finished by
  the GPU talking, then script mean, its 99th percentile and whole frame through the celebration):
  the lanterns 0.90/2.02, then 1.07/1.50/2.24; the fireworks beside them in the same run 0.95/2.16,
  then 0.68/1.20/0.91 (on 2a61c8e, after fix round 4, the lanterns 0.87/1.97, then 1.05/1.50/2.23,
  and the fireworks 0.93/2.14, then 0.69/1.30/0.94).

## Valentine's Day (`TimbreValentine`)

`overlay/valentine.js` is the Valentine's Day effect (id `valentines-hearts`), as
`globalThis.TimbreValentine`: Heartstrings. One heart hangs in the air, and it is made of hearts:
small paper hearts (crimson, deep rose and a few garnet on the face, antique gold foil on the back,
creased down the middle, with a darker deckled edge) threaded through their middles on fine silk
threads that come down out of nothing, carrying hearts only inside the outline of one big heart.
In an open heart-shaped window a little above the middle hangs a ruby-glass heart with a warm light
inside that beats lub-dub. The backdrop is the stream's own: nothing is painted there. The voice
turns columns of hearts to their gold, and a thump of the mic looses Cupid's arrow.
`factories/valentines-hearts.js` is one line,
`VIZ_FACTORIES['valentines-hearts'] = TimbreScene.factory(() => TimbreValentine.definition())`. It
follows the Lunar New Year closely. It offers:

- **The view.** The camera looks 3 degrees down (`PITCH`) at a frame 10 wide and 5.2 high round
  (0, 0.3, 0) (`FRAME`; 8.8 by 4.8 on the small page, `FRAME_SMALL`, so the heart is a little larger
  there), with a field of view of 30 degrees (`FOV`). `project(out, x, y, z, orbit, aspect, small)`
  is where a place falls in the view, swung by the drift. `orbitAt(t, share)` is the camera's drift
  round the frame's middle: 0.085 radians at 0.11 a second and 0.035 at 0.27 at Camera drift 50
  (`SWAY`), none at 0, twice at 100, never further than 0.24 (`ORBIT_MOST`; 0.2398 in fifteen
  minutes at 100). Everything is clear of the outer 1% of the canvas at its sides and 1.5% at its
  top and foot and comes in over 2.5% and 3% more (`CANVAS_FADE`, Lunar's rule), whatever the drift
  and Scene placement do. Measured in the render suite: no pixel lit at the canvas's edges on any of
  the three pages through talking, music and thumps over two arrows with every setting at its most
  and the camera drifting its furthest, nor at a Scene Size of 40.
- **The sound and the settings.** `densityOf(v)` is Heart density (50 if missing), `pulseOf(v)`
  Pulse strength's share (0.5), `cupidOf(v)` Cupid chance (40), `driftOf(v)` Camera drift's share
  of the usual drift (1 at 50, 2 at 100); what is not a number is the default. `runOf(b)` is the run
  of log bands voice `b` hears, three from band `2 + 3b` (`BAND_RUNS`): the left one 84 to 137 Hz,
  the right one 2.7 to 4.4 kHz. `loudness(bins, b, gain)` is the mean of that run over 255 times
  `gain`, at most 1. The level and the syllables are the kit's `audio.level` and `audio.flame`, a
  syllable its `audio.beat`; the beat's pace hears the kit's slow level; the gold's height the
  scene's own reading of the log bands' pitch (`pitchAbove`, below), and whether it is a voice the
  kit's clearness (`clearOf`) of them, followed while the kit's pitch (`pitchOf`) can tell one. It
  does not read `slices`; it reads the log bands only through `loudness` (mirrored in
  `tools/input-readers.mjs`, group 14). Cupid chance is the shatter machine's threshold
  (`TimbreHelix.threshold`, DNA's rule): at 0 no peak looses the arrow, at 40 a peak of 0.920, at
  100 one of 0.5.
- **What each setting does.** Heart density: how many hearts hang, at 0 only the front layer's top
  and bottom hearts, which draw the outline (34), more with every step to 50 (279, the two front
  layers), the third layer growing in above 50, all 420 at 100 (34, 164, 279, 356 and 420 at 0, 25,
  50, 75 and 100); moved, hearts grow in or out on their threads at 4 a second (`GROW_RATE`), and
  over 50 every heart is smaller, a tenth by 100 (`sizeOf`), the standing hearts easing to their
  size at 2 a second (`SIZE_RATE`; moved in one go, they change size by at most 0.364% in a frame
  at 60 and 144 frames a second, 0.717% at 30, 0.982% at 25, 1.057% at 20 and 2.014% at 10, as a
  frame takes more of the 1/60 s steps, measured under Node); the confetti at the strike 12, 36 and
  72 at 0, 50 and 100 (`CONFETTI`).
  Pulse strength: how strongly the heart beats, never how fast: the heart's own ring of warmth goes
  out none, a quarter, half, three quarters and the whole way from the window to the rim at 0, 25,
  50, 75 and 100, and the ruby swells 0, 3, 6, 9 and 12% (`SWELL`); followed at 6 a second
  (`LOOK_RATE`). Cupid chance: how readily a knock looses the arrow (above); taken at once. Camera
  drift: how far the camera drifts, followed at 0.3 a second (`DRIFT_RATE`), so it never lurches.
  The dock's labels are the old effect's, kept with their keys and any saved values.
- **The ear (Summer's).** `hear(hr, how)`: each of the eight runs against its own running average
  and spread (followed at 0.25 a second, `NORM`, and only while the level is over 0.08), what all
  eight share taken out and the rest measured in sizes of the shape (0.55 a size, `SHAPE`), and the
  voice's own colour kept beside it (`TONE`), only as much as the sound is a voice; each run's row
  held to -1 to 1.3 and followed at 9 a second up and 3.5 down (`ROW_RATE`). The shape shows while
  the level is over 0.15 (`GATE`). `pitchAbove(hr, bands, gain, dt, clear)` is the pitch the gold
  follows, read above what sounds under the voice (the kit's `pitchOf` weighs the bands in decibels,
  so music 24 dB under the voice, or a hum or a hiss at -60 dBFS, weighs nearly as much as the
  voice): each of the 12 lowest log bands (60 to 438 Hz) taken back to its power (`BYTE_DB`, the
  sampler's 70 dB over 255), less its floor taken 6 dB over (the floor down at once to a quieter look
  and up 16 of the 255 a second, but not under a voice: in a look that is read and that the kit's
  clearness, `clear`, calls a voice (0.6), a band within 20 of the look's loudest keeps its floor,
  so a note held, or talk with its ordinary pauses, is not taken for the room (talk with no break at
  all for 12 to 26 s over a steady sound already there, or for about two minutes in a quiet room,
  still draws a 220 Hz voice's gold to the top until the speaker pauses, measured under Node), and
  on the first 0.5 s of sound that is not a voice the floor is the band itself, `FLOOR_HOLD`),
  weighed as what is left, cubed; a look read only if its loudest band so taken comes within 40 of
  the loudest of late (which comes down 16 a second), and only with as much in those bands as the
  kit's test asks (`HEAR_LEAST`, times Gain squared); the weight's middle 2.56 bands up a pitch of
  0, 6.94 bands more a pitch of 1 (`HEAR`). Measured under Node through the scene's own `update()`
  with the sampler's analysis copied, on `tools/input-replay.mjs`'s made-up voices at 150 Hz and
  220 Hz (the decibels under them are against each voice's level with its pauses, -26.6 and
  -27.3 dBFS, which is 2.7 and 2.8 dB under its level while it sounds): the gold led to 0.346 and
  0.754 of the heart's height alone; with its music under them 0.345 and 0.753 at 24 dB, 0.334 and
  0.741 at 21 dB, 0.298 and 0.663 at 18 dB, 0.257 and 0.554 at 15 dB and 0.225 and 0.453 at 12 dB,
  so the reading holds from about 21 dB under and fully at 24 dB; 0.346 and 0.754 with pink noise at
  -60 dBFS; with a 60 Hz hum 0.346 and 0.754 at -60 dBFS, 0.348 and 0.754 at -50, 0.353 and 0.754 at
  -45 and 0.334 and 0.713 at -40 (with the kit's pitch: 0.200 and 0.200 with the music 24 dB under,
  0.238 and 0.385 with the pink noise, 0.200 and 0.231 with the hum at -60 dBFS). In the suite's
  check, on its own made-up voices (harmonics only up to 640 Hz, no noise, no hiss: 0.337 and 0.747
  alone), a note sung 40 s at 220 Hz over the room put the gold at 0.682 from 4 s to 8 s and at
  0.677 from 36 s to 40 s (at 150 Hz over a hum, 0.295 and 0.294), and talk with no pause at 150 Hz
  and 220 Hz at 0.345 and 0.749, then 0.334 and 0.741; 8 s notes with breaths over the music 24 dB
  under them 0.672 to 0.683 in their seconds. `voiceStep(hr, how)`: the pitch, weighed together over
  its first 0.1 s and then followed at 2.5 a second; the kit's clearness followed at 1.2 up and 0.6
  down while the kit's pitch can tell one (`CLEAR_RATE`), a voice from 0.25 and wholly one from 0.6
  (`EVEN`): through the scene's own `update()` as above, the replay's music is a voice 0 and its
  speech 1 (measured under Node). `leadOf(pitch)`: the gold sits 0.35 of the way up the heart at a
  pitch of 0.41, 1.2 higher for each whole of pitch, held to 0.2 to 0.8 (`LEAD`), followed at 3 a
  second.
- **The curtain.** `layOut(hr, small)`: Quilez's heart (`sdHeart`), 4.0 wide and 3.66 high round
  y 0 (`K`); the window is the big heart drawn 0.385 of its size (`RHO_W`) about the core, 0.26
  above the middle (`CORE`). On the 1920 page (`LAYOUT.big`) places for 19 threads across, 0.212
  apart, a heart every 0.24 down each, 0.172 across; two staggered layers 0.18 apart and a third
  0.36 behind the front, on a bow 0.3 toward the camera over a half-width of 2.2 (`BOW`); a heart
  hangs only where it keeps inside the outline by 0.3 of its width and outside the window by half
  its width and 0.02; a thread with fewer than three hearts (two on the small page) is left out:
  420 hearts on 53 threads (17, 18 and 18 a layer). On a canvas under 520 high (`SMALL_H`,
  `LAYOUT.small`) 11 places across, 0.366 apart, hearts 0.3 across in two layers: 89 on 21. Each
  thread runs 0.95 above its top heart, fading in over its top 0.8, and ends in a gold knot; each
  heart has its own inertia (0.75 to 1.25), its own small twist at rest and its face: crimson for
  70.7% of them, deep rose 16.0%, garnet 13.3% (measured on the 1920 page). The ruby hangs on the
  middle thread of the front layer, 1.02 of the window wide (1.12 on the small page, `RUBY`): its
  outline, swelled as far as Pulse strength 100 takes it, keeps 0.036 inside the window's on the
  1920 page and 0.005 on the small one; swinging from two strikes it keeps 0.138 and 0.165 from
  where the paper starts (measured under Node).
- **Which columns are voiced.** `columnStep(hr, how)`, Lunar's share rule: the share voiced is the
  talk's times 0.02, 0.34 of the level and 0.12 of the syllables, a half at the most (`SHARE`); the
  talk held 0.8 s through a gap and let go at 5 a second (`TALK`). Each column's score is its run's
  row, 0.1 of its own mark, a slow wander shared by its run (0.28 at 0.2 a second), 0.22 more while
  it is voiced, less 0.6 of its tiredness (`SCORE`, `TIRE`). `markOf(sorted, n, q)` is Lunar's mark:
  the score over which the share of the sorted scores lies, 0.7 of a column more, the edge as wide
  as the scores lie apart there and at least 0.12 (`EDGE`). A voice's columns are those over one
  mark across the heart; a sound with no clear voice in it, those over a mark in each lobe, as many
  in each; between, a blend by how much it is a voice. Each column's tiredness follows whether it is
  voiced at 0.15 a second up and 0.06 down. With the mic off and Idle animation on, a slow wave of
  half-turns crosses the heart from left to right every 6 s (`IDLE_WAVE`), from its left edge to its
  right in 2.45 s and from the middle of its left lobe to the middle of its right in 1.16 s, each
  column turned 0.139 to 0.142 of the time; with Idle animation off too, none.
- **The hearts.** `heartStep(hr, how)`: a heart takes up its column's turn over 0.05 s and 0.6 s
  more for each whole of the thread above it (`TRAVEL`), as much of it as the pitch says
  (`leadShare`: all of it within 0.16 of the gold's height, none past 0.36, `LEAD_W`; for a sound
  with no clear voice in it, all of it); a heart at the outline turns only past 0.35 of its column's
  turn, wholly by 0.85 (`RIM_TURN`). Each is a damped torsion pendulum toward where it is turned
  (0.6 Hz over the root of its inertia, damping ratio 0.3, `W0` and `ZETA`), pulled no harder than
  2.6 radians off (`PULL_MAX`), never faster than 1.25 turns a second (`SPIN_MAX`). A syllable kicks
  the voiced hearts (1.3 radians a second times their share and the level, half at the outline,
  `KICK`), reaching each up to 0.3 s after the thread's top; a loud one (over 0.92 with the level
  followed over 0.72, `LOUD`) winds a well-turned heart of a voiced column one to three whole turns,
  never more; let go (a column's turn under 0.2) the thread unwinds. In a hush (the talk under 0.05,
  or the mic off) the room's air turns a heart, never one at the outline, every 1.5 to 2 s for
  0.75 s (`AIR`). The sibilants (the treble over its own floor, Summer's rule) flick the hearts
  right of 1.35 once each 0.12 s while the sparkle is over 0.35. The level leans the threads back at
  their feet by up to 0.15 (`LEAN`).
- **The threads.** `threadStep(hr)`: each swings either way from its top, stirred by the room's
  air; the arrow's twang shivers them for a moment as it is loosed; and the bend the arrow pushes
  (below) springs back. `threadAt(hr, c, u, out, o)` is where thread `c` is at `u` (0 its top, 1 its
  knot).
- **The heartbeat.** `beatStep(hr, how)`: 60 a minute in silence, 60 and 36 times the kit's slow
  level (96 at the most), rising at 0.25 a second and falling at 0.08 (`BPM`); 108 in the set piece
  from the strike to 3.6 s, then 90 to 5.4 s, then back to the voice's pace. `lub(hr, fill)`: a lub
  when one is due and 0.55 s have passed since the last (`LUB_GAP`; the first after the strike 0.1 s
  more, `FLASH_LATE`, as the strike's light peaks that much later than a lub's), whatever asks for
  it (the beat, a ring of gold, an accent, the drain's last glow); the light pulses on the lub only
  (`pulseEnv`, its peak 0.07 s on); the dub, 0.3 s on at 0.6 (`DUB`), is in the ruby's swell only.
  Measured under Node, the light's pulses in any second at the most: quiet 1, talk 2, loud talk 2,
  music 2, idle 1, the set piece 2 (the nearest 0.53 s apart); counted in the render suite, no three
  pulses of the light nearer together than 65 frames at 60 a second. Outside the set piece each lub
  sends the heart's own ring of warmth out through the paper as far as Pulse strength says, nudging
  the hearts outward as it passes; six rings at most (`NRING`), a seventh taking the oldest's place.
  Every ring goes at one pace (`ringGone`, `ringTime`, `passAt`), stopping where it reaches: out
  from the window as one going all the way to the rim in 1 s would, in from the rim as one going all
  the way into the core in 0.6 s would (`RING`), so rings going the same way pass any place of the
  paper as far apart as their lubs. Each fades in over its first 0.08 s and out over its last 0.15 s
  by its age (`RING_FADE`; a fill or a drain over its last fifth if that is longer, living 0.23 s at
  the least and resting where it stops as it fades). Measured under Node through 32 s with two set
  pieces on both pages, in quiet and talk at Pulse strength 0, 50 and 100: the last strength the
  paper is handed for a ring 0.0309 at the most at 60 and 144 frames a second and 0.1222 at 30 with
  each frame's time jittered, and the warmth at a place falling by 0.2244 in a frame at the most at
  60 and 144 and by 0.5858 at 30 jittered (0.7241 before the rings' one pace: at that rate a ring
  passing a place, not one ending, falls most). `ringClear(hr, from, to, fast)` is the soonest a
  ring may be sent so that at every place it passes (and 0.1 either side, `RING_EXT`) it comes
  0.55 s and 0.1 s more (`RING_ROOM`) after the last ring going the other way (of the eight last
  sent, `NHIST`); an accent's ring, which fades fast, is kept as far after the last ring out too. A
  drain not yet clear waits for a later lub; the heart's own ring, not clear, is not sent. Measured
  under Node, place by place (53 places from 0.4 to 1.05 of the heart's radius out, the warmth the
  paper's shader sums), through 45 s of talk and peaks on both pages at 30, 60 and 144 frames a
  second and Pulse strength 0, 50 and 100: at most 2 pulses at a place in any second, none nearer
  together than 0.533 s; out a fifth of the way at 0.147 s, halfway at 0.390 s and to the rim at
  1.000 s, in a quarter of the way at 0.122 s and into the core at 0.600 s. The core's glow: 0.25 in
  silence and 0.65 more for the kit's flame (0.3 with Idle animation), followed at 1.2 a second up
  and 0.5 down (`GLOW`), flushed through the set piece, dimmed 0.55 while the arrow flies (`DIM`).
- **The ruby.** `rubyStep(hr)`: it swings back and sideways on its thread (4.2 a second, damping
  0.09), turns slowly with the level, faces the viewer through the set piece, and shivers at the
  twang. `inRuby(hr, x, y, z, out, o)` is a place in its own frame in the world.
- **Cupid's arrow.** `loose(hr, how)`: from the upper left and then the upper right by turns, its
  tail as drawn 0.86 of the way out across the canvas as it is seen (`ARROW.START_NDC`, worked out
  for the page, the canvas's shape and the drift), 1.55 above its lodge and 1.0 in front of the
  curtain; it fades in over 0.1 s. Its aim is the way it will lodge, in the world. On each page it
  is drawn as `ARROW_PAGE` has it: lodged 0.17 in front of the ruby's middle on the 1920 and 1440
  pages and jolted back 1.25 by the strike, and on the small page 2.4 times as wide, lodged 0.2 in
  front and jolted back 0.3, so that its head, out over the paper, stays clear of the front hearts
  as the strike swings the ruby back; it goes into the ruby 0.3 behind its middle and comes out 0.3
  ahead on every page; its streak, motes and dust and the threads it parts all work from it as
  drawn. `flightPath(hr)`, worked out afresh each step into the lodge as the ruby swings, is a cubic
  from where it set off toward a point half its way back along its aim from the lodge, 0.25 higher
  and 0.15 nearer the camera (`LIFT`), coming in along its aim, never further back than the lodge;
  `bez(hr, u)` is where it is along it. `arrowStep(hr)`: from 0.05 s it flies that way into its
  lodge, slowing a touch, its streak and gold motes behind it; `part(hr)` bends each thread within
  0.55 of its head across the picture out of its way, toward 0.3 the nearer (by the power 0.6), a
  bend 0.45 wide along the thread pushed there at 4 a second (critically damped), springing back at
  1.4 a second with a damping ratio of 0.35, the hearts there spun (`PART`). Measured under Node on
  the 1920 page: from the left 29 threads bent over half a pixel, the most 24.4 px, the widest gap
  at the head 25.9 px against 17.0 at rest; from the right 29, 24.3 px, 24.3 against 16.4; still
  again 1.13 s after the strike. `strike(hr)` at 0.55 s: it lodges through the ruby the way it flew
  (its aim, in the ruby's frame as the ruby is turned then), its fletching out at the upper outer
  side and its head at the lower inner side; `lodgedFrame(hr, R)` is its turn as drawn after; a
  flash that is the first lub of the racing heart; 30 gold motes; the ruby jolted; a shockwave
  through the paper; confetti hearts by Heart density (17, each 1.6 times as large and thrown 1.4
  times as hard, on the small page at 50). Lodged, it stays until 5.4 s and dissolves into gold dust
  from the fletching to the head by 7.6 s; it is gone 8.2 s after the thump. Measured under Node: in
  40 flights with the voice turning the ruby (-0.44 to 0.55 radians at the thump), no paper in front
  of any of 43 points along the arrow at any step; in the step it lodges it turns 0.00 to 1.39
  degrees, against up to 1.28 to 3.53 degrees in its flight's steps; through its first lodged second
  at least 34% of the drawn arrow's line lies inside the drawn ruby on every page; no line down its
  head went more than 0.03 into a front paper heart (1 across) in any of 429 to 430 lodged steps in
  each of 32 set pieces on the 1920 and 1440 pages (in silence, talking, and with the ruby turned
  -0.52 to 0.62 at the thump) or of eight on the small page, and in 800 arrows on the 1920 and 1440
  pages (a ray cast through each pixel) no pixel of its head was covered by paper; on the small page
  its shaft is 2.2 px across on the 260x130 canvas and its head 10.3 px, and a thread's knot is
  0.045 across (0.021 on the 1920 page). The arrow is drawn from the first frame, dissolved whole
  until loosed, so three.js makes its programs with the rest.
- **The set piece.** `thump(hr, how)`: a peak while the arrow flies is owed and is an accent as it
  strikes; one while the set piece is on, or for 10 s after the voice is answered again (`REST`), an
  accent; any other looses the arrow. `setStep(hr)`: the stages from the thump (`T`) are the flight,
  love from the strike at 0.55 s (five rings of gold on lubs, the first 0.65 s after the strike and
  the rest 0.55 s apart, the k-th to k fifths of the way to the rim, every heart a ring passes
  turned to gold), golden from 3.6 s, going from 5.4 s (the arrow dissolving), the drain from 6.0 s
  (rings on lubs from the rim inward, each heart turning on round to crimson, the last, the rest of
  the way, sent by 8.5 s and one warm glow as it sinks into the window; every heart still turned at
  8.5 s sent on round then), settling from 8.5 s (the voice eased back in) and none from 9.5 s, the
  voice answered again. Measured under Node, with the thump 1 or 2 s into a fresh page (with it at
  other times each comes a step earlier or later: the strike at 0.550 or 0.567 s, the heart all gold
  from 4.53 or 4.55 s to 6.90 to 6.95 s, the last drain at 8.017 to 8.067 s): the stages a step at
  most after their times; the strike at 0.567 s and five rings at 1.217, 1.767, 2.317, 2.867 and
  3.417 s, the fifth at the rim 1.000 s after it; every heart gold (past a quarter turn) from 4.55 s
  after the thump to 6.93 s in silence (from 4.47 s to 6.97 s on the small page), and a second after
  3.6 s; drains at 6.667, 7.500 and 8.050 s (the last a lub's least gap after the lub before it,
  past 7.9 s, its ring into the window at 8.65 s); 0.4% of the hearts gold a second after the voice
  is answered again. `accent(hr)`: on the next lub a ring of gold from the window, eight confetti
  hearts from the ruby, the hearts round the window spun; at most one each 1.5 s and six for a set
  piece and its rest (`ACCENT`); it never makes the set piece longer. On a fill's lub its gold is
  that fill's ring; where its ring is not yet clear (`ringClear`) it waits for the lub on which it
  is, if that is a lub or so away (the heart sending none of its own meanwhile), or else is its
  light alone. Measured under Node, a peak alone in the rest at 12, 12.2, 12.4 or 12.6 s is paid
  0.67, 0.02, 0.02 or 1.03 s after, with its ring; as the fills go out, 0.47 and 0.52 s after, on
  the next fill's ring; as the gold drains, 0.57 s after, its light alone. Peaks every half second
  through a set piece and its rest make six accents, the rest held, and the first peak after the
  rest looses a new arrow.
- **The shatter machine.** `heedMachine(hr, machine, ask, how)`, as Lunar's: each peak the machine
  hears is `thump()`'s; none is shown it until the mic has been on 0.4 s since it last came on
  (`MIC_REARM`, kept for each machine), so a pop as the mic opens is not heard; it starts again,
  whole, if the page stopped drawing for a second while it was in pieces (counted, `heedGap`), and a
  peak as it draws again is heard. A peak within 0.6 s of one heard is not heard (the machine's own
  rule); so a peak in flight reaches the heart only through a frame that ends past 0.6 s from the
  thump, and is the accent at the strike (driven in the render suite through a frame of 0.35 s).
  With the mic turned off midway and Idle animation on, the set piece plays out; with Idle animation
  off as well the heart stops where it is and goes on once the mic is back.
- **Motes, dust and confetti.** `mote(...)` and `moteStep(hr)`: the arrow's motes, the strike's and
  the gold dust, each drifting against its drag and falling, in a pool of 1400 (`SPOOL`);
  `confettiBurst(...)` and `confettiStep(hr)`: confetti hearts (crimson, blush, gold), rocking and
  tumbling as paper falls, in a pool of 220 (`CPOOL`; on the small page fewer, larger pieces thrown
  wider). A full pool takes no more and counts what it could not take. Confetti and dust shrink away
  in a band of the picture's own height (`FOOT`, `footView`, `footShare`), worked out with no Scene
  placement, so that it slides and scales with Scene placement as the picture does (as Lunar's and
  the fireworks' fades do): with the scene placed as it is by default, whole down to 12% of the way
  up from the canvas's foot and gone by 5%, so the canvas's own fade never has them to fade there.
  Measured under Node on the three pages, drifting its furthest, through a set piece and two
  accents: 12144 confetti hearts drawn, 1418 of them shrinking, the lowest 5.0% of the way up, the
  dust 4.7%. Two minutes of loud talk at Heart density 100 and Pulse strength 100 with a thump every
  2.5 s use 262 motes and 84 confetti hearts at the most.
- **The step.** `stepHeart(hr, how)` is one step of 1/60 s: the voice, the ear, the looks, the
  levels, the set piece, the beat, the rings, the columns, the hearts, the threads, the ruby, the
  arrow, the motes and the confetti. `advance(hr, dt, how)` takes the steps that are due, one once
  half of one is due, six at most (`STEPS_MAX`), letting the rest of a long frame go. Measured under
  Node, 20 s of talk with a thump at 30, 48, 60, 144 and 165 frames a second: 1200 steps and 28 lubs
  at each; in the render suite, at 30, 48 and 165 the heart it is at 60 (each heart turned alike to
  0.0001 radians). `createHeart(seed)` makes a heart from a seed (`SEED`); the same seed and sound
  make the same heart to the last digit. `warmUp(hr)` lets the threads sway in the room's air for
  four seconds before the first frame.
- **What is drawn.** `createSheet()` is what `dress(out, hr)` fills: each paper heart's matrix
  (stood along its thread and turned on it, its size its own times how far it has grown in), its
  face and how it is lit; each thread's top, its swing, the twang's shiver and the arrow's bend; the
  knots, motes and dust; the halos; the rings; the ruby's matrix, swelled, its inner light; the
  arrow's matrix and how much of it is dissolved; the streak; the confetti. It reads the heart and
  changes nothing in it. The paper hearts are one instanced mesh with a shader of their own (the
  face and back by facing, the crease, the fibres and deckle as noise, a warm key from above left in
  front, a dim warm fill, a cool lilac rim, the core's light through the paper and the rings'
  warmth), the threads one instanced strip (never under a pixel wide), the ruby a faceted physical
  glass with a point light inside, the arrow one mesh of lathe and extruded parts, the streak and
  the motes each drawn twice (solid, then its glow), the confetti an instanced mesh, six halos and
  the rings' glow added light. Everything that carries the picture is solid, normally blended, so it
  reads on a light backdrop: measured in the render suite, face-on crimson hearts' middles come to a
  median luminance of 67.2 over a dark grey (30) and over a light one (217), their colour 230, 20,
  48 (hue 352, saturation 0.84); the gold backs 147.8 on both, 4.65 s after a thump; on the 300x220
  page the faces 50 and 70 and the gold 132 and 148. The scene asks the kit for no afterglow, so
  Trail veil does not change it, and the palette does not recolour it.
- **The cost.** Measured in the render suite, the better of two passes with every setting at its
  heaviest (420 hearts): script and whole frame talking, then script mean, 99th percentile and whole
  frame through the set piece, in ms: 0.51/1.59, then 0.57/1.00/1.53 (the lanterns beside it
  0.99/2.29, then 1.15/1.70/2.62). Every program is made on the first frame (17 at Heart density
  100) and none after it; the longest frame of script after the first, through the thump, the flight
  and the gold, 1.6 ms.

## St Patrick's Day (`TimbreShamrocks`)

`overlay/shamrocks.js` is the St Patrick's Day effect (id `st-patricks-shamrocks`), as
`globalThis.TimbreShamrocks`: the rainbow's end. A corner of an Irish field on a soft day, in a
passing sun-shower: a strip of short turf and moss along a dry-stone wall of grey limestone, white
clover thick along its foot, a small three-legged iron pot of plain gold coins in front of its
right-hand end, a fine shower falling out of nothing, and a rainbow standing in the rain. The
backdrop is the stream's own: nothing is painted there. The voice is the rainbow and a thump of the
mic brings the sun-shower. `factories/st-patricks-shamrocks.js` is one line,
`VIZ_FACTORIES['st-patricks-shamrocks'] = TimbreScene.factory(() => TimbreShamrocks.definition())`.
It follows Valentine's Day closely: everything but `definition()` is arithmetic stepped at 1/60 s
from its own seeded generator, and `dress()` reads it into every number three.js is handed. It
offers:

- **The view.** The camera looks 10 degrees down (`PITCH`) at a frame 7.6 wide and 3.8 high round
  (0, 1.15, 0) (`FRAME`; 6.6 by 3.45 on the small page, `FRAME_SMALL`), with a field of view of 30
  degrees. `project(out, x, y, z, orbit, aspect, small)` is where a place falls in the view as the
  kit places the camera (without Scene placement), and `unproject(out, X, Y, depth, orbit, aspect,
  small)` takes it back. `orbitAt(t, share)` is Valentine's drift (0.085 radians at 0.11 a second
  and 0.035 at 0.27 at Camera drift 50, none at 0, twice at 100, never further than 0.24).
  Everything fades out over the canvas's outer 1% to 3.5% at its sides and 1.5% to 4.5% at its top
  and foot (`CANVAS_FADE`), whatever the drift and Scene placement do.
- **The settings.** `densityOf(v)` Shamrock density (50 if missing), `saturationOf(v)` Rainbow
  saturation's share (0.6), `goldOf(v)` Gold rate (50), `showerOf(v)` Shower sensitivity (50),
  `driftOf(v)` Camera drift's share of the usual drift (1 at 50, 2 at 100). Shamrock density: how
  much clover grows, the plants growing in or out at 4 a second (`GROW_RATE`): 26, 385, 759, 1133
  and 1458 plants at 0, 25, 50, 75 and 100 (at 0 only the fringe along the wall's foot and round the
  pot, with no heads), 0, 20, 41, 71 and 100 clover heads, 0, 1, 2, 4 and 4 hidden four-leaf plants
  (one in each 300 of the carpet as it grows in, `FOUR_LEAF`); over 50 the leaflets are smaller, a
  tenth by 100. Rainbow saturation, followed at 6 a second (`LOOK_RATE`): how much colour the bow
  carries, a white fogbow 1.4 times as wide at 0, a soft bow at 50, a vivid one 1.2 times as wide
  with pale supernumerary fringes inside the violet at 100. Gold rate: how lively the gold is
  (below). Shower sensitivity is the shatter machine's threshold (`TimbreHelix.threshold`): never at
  0, a peak of 0.9 at 50, 0.5 at 100. Camera drift is followed at 0.3 a second. The dock's labels
  are the old effect's, kept with their keys and any saved values.
- **The field.** `layOut(fd, small)` lays the strip (5.6 by 1.9 along the wall, its top rising 0.3
  toward the back left, its outer 0.4 feathered: `SHALF`, `RISE`, `FEATHER`), the wall from (-2.5,
  -0.7) to (1.3, -0.1), 3.9 long and 0.5 high (`WA`, `WB`, `WALL_H`): 83 stones on the 1920 page in
  four courses with cope stones on edge, the squat stone at the right end and the dark hearting
  behind (44 larger ones in three courses on the small page), each one block bent by its own noise
  in the shader; the pot at (1.95, 0.25) (`POT`, 1.5 times as large on the small page) with 48 coins
  heaped just over its rim (22 on the small page); and the clover (`layClover`): the five sprigs the
  luck is chosen from just in front of the pot, the fringe, the carpet sampled where clover grows
  (thickest in the wall's lee and over the front of the strip), the wall's bottom chinks only when
  lush; on the small page a third as many plants, 1.8 times as large.
- **The sound and the ear.** The eight stops of the bow hear eight runs of three log bands
  (`runOf(b)`, `loudness`, from 84 Hz for red outside to 4.4 kHz for violet inside; mirrored in
  `tools/input-readers.mjs`, group 15), through Summer's ear (`hear`, Valentine's to the last
  digit). The pitch is Valentine's `pitchAbove` (the 12 lowest log bands above a floor each learns),
  followed at 0.8 a second (`PITCH_RATE`), held through pauses and eased to the middle after 3 s
  without one (`PITCH_REST`: to 0.575, the middle crown's pitch, so the crown rests at 1.7 whichever
  voice it last heard); the kit's clearness tells a voice (`EVEN`). It does not read `slices`.
- **The bow.** `bowOf(fd, orbit, aspect, B)` is a real bow's rule: a fixed circle on the picture
  through the left foot in the field beyond the wall (`FOOT_L`, hidden by the wall), the crown, and
  the right foot just off the pot (`FOOT_R`: to its right on the picture and a little behind it; 0.2
  further right on the small page, `FOOT_SMALL`; its middle 7.0 px right of the pot's drawn outline
  with the camera at rest on the 1920 page, 4.3 on the small one, at least 1.5 and 2.0 as the camera
  drifts at Camera drift 50; past Camera drift 50 further right again, 0.04 at 100, `FOOT_DRIFT`, so
  at the furthest swing of every Camera drift its middle clears the outline by at least 1.6 and 1.4
  px, and at 100 stands 14.0 px off the pot at rest; the band's inner half passing behind the pot;
  `footX(fd)`) or, as the thump moves it,
  on its mouth; worked out each frame from where the camera is, so the rain
  falls through a bow that stands still. The crown stands `crownOf(pitch)` over the turf: 1.7 at a
  pitch of 0.575, 2.0 higher for each whole of pitch, held to 1.2 to 2.3 (`CROWN`; a 150 Hz voice
  at 0.41 holds 1.37, a 220 Hz voice at 0.745 holds 2.04; the brief's 1.3 to 2.1 would have put them
  1.63 and 1.90); music's crown is the middle. The lead stop is `leadOf(pitch)` = clamp(8 x pitch -
  1.95, 0, 7) (`LEAD`), drawn 40% wider and brighter: orange for the 150 Hz voice, green for the 220
  Hz one. A stop's row sets its strength (0.25 to 1) and its share of the band (0.7 to 1.4 of an
  even share; the stops always fill it), followed up at 4 a second and down at 1.2 (`STOP_RATE`).
  The band is 0.5 world units wide at the crown, 1.15 times as wide when loud and 2.1 times as wide
  on the small page (`BOW`). The stops blend as one spectrum (`spectrumAt`, `blendOf`: wider as the
  saturation grows), so the steepest fifth of the band carries 27.6% of its change of colour at
  Rainbow saturation 60 and 28.0% at 100 (31.7% with the spike's blend; stripes 82.5%). The bow's
  light (its glow, added light, `stopColours`) runs from the fogbow's whites to the vivid stops; the
  veil's tint (normally blended, `stopTints`) is each stop's own hue at no more than its own
  luminance and never over 0.22 (0.1 at Rainbow saturation 0), so the bow is darker than a light
  page; a darker edge runs along the band's inner and outer edges (`LOOK.edge`). The veil's alpha is
  up to 0.55 in the band (`LOOK.veilA`, growing as the square root of the strength), about 0.73 along
  its edges. Music stands a second bow outside the first at 1.27 times its radius, or further out where
  the band is wide (1.31 to 1.45 times: `BOW.R2`, `BOW.gap`), 0.85 as wide (`BOW.W2`), its colours
  reversed, 0.45 as strong, so that a darker band at least 0.35 of the first's width lies between
  them, darkening what is behind it; the shader is handed its radius (`uBowG`). On the small page
  there is no room for it below the rain's top, and it is left out, the dark band with it.
- **The level, the shower, the clover and the wall.** `lookStep(fd, how)`: the key light from 0.55
  in silence to 1.6 loud, warming (`KEY`); the bow from a ghost of 0.1 in silence (the owner's
  ruling; any level up to 0.06 is silence to it, as to the clover, `HUSH`: the kit's level has no gate
  and a mic's noise floor sits there) to about 0.45 in quiet talk and 1 loud. The ghost is drawn
  fainter than its strength alone would draw it: in silence the veil is 0.6 of what the same strength
  gets in talk (`LOOK.ghostVeil`), the share rising to the whole by quiet talk. The shower follows the
  kit's burst: 40 streaks in silence, about 450 to 470 in talk with a beat on most syllables (the
  burst stays near 1; only very quiet speech with few beats is far fewer), 500 in a loud phrase (a
  third on the small page), from a pool of 1600 (`RAIN_N`); each beat a patter of 30 to 80 heavier drops; a streak that lands on a plant
  knocks it on a damped spring (4 Hz, damping ratio 0.25), on the coping throws a splash crown;
  every streak fades out past the strip's ends. The clover wakes as you talk and, after 6 s of
  quiet, folds over 4 s in a wave from the strip's ends to 0.7, breathing 0.05 at 0.2 Hz (`DOZE`),
  no leaflet ever folding faster than 0.75 a second (`FOLD_UP`), so nothing folds it at once;
  a folded leaflet's underside is lit through, so a dozing sprig is pale, not a dark bow-tie. The
  wall remembers: a stone wets at 0.035 a second under the loud shower's rain and dries at 0.01
  (`WET`; the brief's 0.15 and 0.03 soaked it in ten seconds of talk). A loud syllable (or a strong
  beat) sends a run of colour down the bow's right leg in 0.45 s, at most one each 0.55 s (`RUN`);
  at the foot coins hop as Gold rate allows (at 0 a coin only glints, easing in and out over half a
  second; at 50 a run hops one coin half
  the time, two now and then, one hop each 0.7 s at most; at 100 two or three, three a second at
  most). The treble twinkles the dew (each bead at most once each 0.6 s), glints the coins' rims (each
  glint easing in and out over a fifth of a second, a coin at most once each 0.6 s) and trembles the
  clover heads; a bead near the bow's right foot glints, the whole bead, in one of its colours as it
  twinkles (the dewbow, centred under the foot wherever it stands). In silence a bead drops off a
  grown leaf every 2 s or so and a heap coin turns to the light every 3 to 5 s.
- **The set piece.** `thump(fd)`: a peak while the set piece is on, or in the 10 s after the voice
  is answered again (`REST`), is an accent (a short run, a hop or a glint, a spatter by the pot),
  at most one each 1.5 s and six in all (`ACCENT`); any other peak brings the sun-shower. From the
  knock (`T`): the coins jolt and a squall's front crosses the strip in 0.6 s (1200 streaks falling
  1.4 times as fast, the clover shivering, each stone soaked as the front passes it), the light dims
  to 0.4 and the bow drains away (in music the secondary and the dark band between them with it), to
  nothing by 0.55 s (`T.DRAIN`), and only then, with nothing of it
  drawn, is its right foot moved onto the pot's mouth; the downpour holds
  to 1.4 s; the sun breaks from the left to 2.0 s (the key to 2.0, a warm band, each place's light
  rising once); the bow is drawn from its left foot over the crown into the pot 1.8 to 2.6 s (in
  music the secondary with it, at its music strength); at
  2.6 s the gold lights over 0.3 s (once) and the bow's colours pool on the coins; 2.7 to 5.0 s the
  gold spills (0, 40 and 110 coins at Gold rate 0, 50 and 100, `SPILL`), each sliding down the pot's
  side, rolling a little on edge and toppling, leaning its face to the camera, and coming to rest on
  the solid turf (drawn back toward the pot from the turf's feathered rim; on the small page more to
  the sides and not so far); 2.9 to 3.6 s the
  secondary bow; 3.4 to 4.0 s the luck: one of the five sprigs by the pot (a different one each
  time) rises and unfolds a fourth leaflet with a gold rim and a soft halo; 3 to 7 s the shower
  passes off to the right and steam rises off the sunlit coping; 7 to 9 s the clearing (the coins
  sink one by one into the clover, each shrinking away over 1.2 s, the foot steps back off the pot,
  the four-leaf folds away); at
  9.5 s the voice is answered again. With the mic off midway and Idle animation on it plays out;
  with Idle animation off too it stops where it is and plays out once the mic is back.
- **The shatter machine.** `heedMachine(fd, machine, ask)`, Valentine's: no peak is heard in the
  first 0.4 s the mic is on (`MIC_REARM`, kept for each machine; the capture's `timbre:mic`
  'acquiring' word starts it again), none under 0.6 s after a heard one (DNA's rule), and the
  machine starts again, whole, if the page stopped drawing for a second while it was in pieces.
- **Idle.** With the mic off and Idle animation on, a light shower comes and goes every 9 s as if at
  level 0.3, a wave of strength runs through the stops from red to violet every 6 s, the clover
  wakes under the shower and dozes behind it (it starts to fold 1 s behind each shower, `IDLE_DOZE`:
  the cycle leaves under 5 s of quiet; the quiet the clover has had is carried across when the mic
  goes off or comes back, so the switch folds nothing at once and wakes nothing), a coin hops every
  5 s or so (none at Gold rate 0), and
  no sun-shower comes. With the mic and Idle animation both off nothing moves, not even the camera.
- **What is drawn.** `createSheet()` is what `dress(out, fd)` fills: the stones' matrices (sent
  again only when laid out again) and wetness, the coins, the clover's plants, stalks and heads, the
  rain, the splashes and steam, four halos, the veil's strip (its points on the bow's circle at
  depths from the left foot, behind the wall, to the right foot), the bow's uniforms and stops, the
  light. `definition()` makes the field unlaid and `build()` lays it out once, for the page it is on;
  it puts Scene placement on the bow's circle (the camera's zoom and offset move a circle on the picture
  to a circle). Time reaches the shaders only as the phase wrapped at 100 s, read by the veil's rain
  hatch alone, each of whose columns moves a whole number of its dashes in that time. Draws: turf, wall (instanced), pot body, legs and heap dome,
  coins (instanced), leaflets (instanced, folding in the vertex shader, the dew bead in its shader),
  stalks, heads, rain (drawn twice: the tint, then its glow), the veil (drawn twice), splashes and
  steam, halos; one 512 shadow map for the wall and the pot. Every part is in the scene from the
  first frame. The scene asks the kit for no afterglow, so Trail veil does not change it, and the
  palette does not recolour it.
- **Measured** in the render suite (each stop's mean colour along its centre line as CIE76 dE from
  the grey; light pulses counted from every rendered frame). The bow over a dark grey (30) and a light
  one (217): each stop at least 32.9 and 24.4 (means 41.0 and 30.2) while talking, 42.9 and 31.2
  (52.0 and 39.1) 3.8 s after a thump, every stop darker than the light page; on the 300x220 page,
  stops 5.1 px wide, at least 33.3 and 23.1 talking, 42.4 and 30.6 after a thump. The recorded
  150 Hz and 220 Hz voices hold crowns of 1.38 and 2.06, 108 px apart on the 1920 canvas, led by
  orange and green, each voice's lead stop handed the widest share of the eight; drawn again with only
  the veil's tint, each stop's own colour lies where its middle is handed (0.5% and 0.7% of the band
  away on the mean, against 3.0% and 3.3% from an even stop's middle), the lead stop drawn over 14.9%
  and 16.1% of the band (10.3% and 12.7% under the other voice). Music: the second bow at 0.45,
  the crown at 1.70; on the canvas the second bow 26.0 in dE from a dark grey (24.1 3.8 s after a
  thump), red inside, the band between the bows 7.8 (5.0) darker in lightness than the page inside the
  first and outside the second over a light grey. The ghost bow 16 s into silence: each stop 9.0 and
  5.9 on the mean from a dark and a light grey. The light pulses at most twice in any second over the
  pot, the bow and the whole canvas through talk and a thump; WCAG's general flashes 1, red 0. Over
  the pot it is two at rises of 0.01: through loud talk its pulses are the runs reaching the foot
  (each 0.35 to 0.37 s after one starts), at least 0.55 s apart, so a third cannot come; through a
  thump the two come as the gold spills, one of them counted at rises of 0.015. A run raises the right leg's light 1.43 times. The dozing clover is 0.89 of the
  awake clover's luminance. The squall darkens the wall to 0.35 of its dry luminance. At most 3
  pixels are lit past the turf's left end in the squall. Through the thump: the canvas along the
  band thins by at most 0.02 a frame as the bow drains, and a thump in music drains the bow, the
  secondary and the band between them together (drawn without the rain, at most 0.02, 0.01 and 0.01
  a frame, all gone by 0.55 s); at 1.7 s the stones behind the sun's front are
  2.28 times as bright as those ahead of it; at 2.2 s the bow's left leg is drawn and its right not;
  the heap's coins are 1.70 times as bright at 2.95 s as at 2.55 s and 1.21 times as bright as drawn
  again with the pot's glow put out; 3.8 s after the knock the bow's colours pooled on them move their
  colours 11.5 in dE on the mean (drawn again without the pool); the four-leaf's gold rim spans 26 px (19 on the small page) and its halo adds 10.1 to the luminance round it. Nothing is lit at the canvas's edges on the
  1920 and 1440 pages through talk, music and two sun-showers with every setting at its most and the
  camera drifting its furthest, nor on the 300x220 page through talk and a sun-shower at Camera drift
  100; on the 300x220 page, with no secondary, nothing is drawn just past the band's red edge in music
  and after a thump (0.4% more covered a tenth of the band's width past it than 0.3 past it). The
  small details, each drawn again without it: the splash crowns over the coping in talk (173 pixels),
  a heap coin's rim glint (32 pixels round it), the dewbow (15 pixels by the foot as its 45 plants
  twinkle), the steam as the shower passes (1058 pixels over the coping), the veil's rain hatch (its
  coverage along the band's middle moving 6.9 of 255 from one pixel to the next); the turf's rim, its
  coverage taken out, 0.98 and 1.02 of the turf's own colour further in, 0.1 and 0.2 in from its
  outline (no dark band). Every program is made on the first frame (17 at Shamrock density
  100) and none after it.
- **The cost.** Measured in the render suite, the better of two passes with every setting at its
  heaviest (1458 plants, 110 coins spilling, the squall's 1200 streaks): script and whole frame
  talking, then script mean, 99th percentile and whole frame through the set piece, in ms:
  1.06/2.04, then 1.09/1.50/2.12 (Valentine's hearts beside it 0.64/1.55, then 0.71/1.00/1.50);
  under Node a step and its dressing 0.21 ms on the mean through a sun-shower at the heaviest.

## Easter Eggs (`TimbreEaster`)

`overlay/easter.js` is the Easter Eggs effect (id `easter-eggs`), as `globalThis.TimbreEaster`:
Written in wax. A goose egg stands in the ring of a turned ash stand on a cushion of moss and turns
like work on a lathe while the voice writes its wax-resist pattern; a nest of finished eggs lies at
the front right, a hare hides in a tuft of long grass behind it, two hazel twigs with catkins stand
behind the egg and primroses grow at the front left. The backdrop is the stream's own: nothing is
painted there. A thump of the mic dyes the egg dark and melts the wax off to reveal every line in
the colour it was drawn over. `factories/easter-eggs.js` is one line,
`VIZ_FACTORIES['easter-eggs'] = TimbreScene.factory(() => TimbreEaster.definition())`. It follows
Valentine's Day. It offers:

- **The view.** The camera looks 12 degrees down (`PITCH`) at a frame 4.6 wide and 2.85 high round
  (0.25, 0.83, 0) (`FRAME`; 4.4 by 2.85 on the small page, `FRAME_SMALL`), with a field of view of
  30 degrees (`FOV`). `project(out, x, y, z, orbit, aspect, small)` is where a place falls in the
  view; `orbitAt(t, share)` the camera's drift, Valentine's two slow waves (`SWAY`), never further
  than 0.24 radians. Everything fades out over the outer 1% and 2.5% more of the canvas at its sides
  and 1.5% and 3% more at its top and foot (`CANVAS_FADE`), whatever the drift and Scene placement
  do; the scene itself is framed clear of that fade on every page.
- **The settings.** `eggCountOf(v)` is Egg count (50 if missing) and `nestOf(count, small)` the eggs
  in the nest, a tenth of it rounded (0, 5 and 10 at 0, 50 and 100; at most 6 on the small page,
  `NEST_MOST`). `styleOf(v)` is Pattern style's hand (`STRIPES` under 25, `EARS` to 49, `TEETH` to
  74, `MIXED` from 75; mixed if missing). `bunnyOf(v)` is Bunny chance, `sensOf(v)` Reveal
  sensitivity (both 50 if missing), `driftOf(v)` Camera drift's share of the usual drift. Reveal
  sensitivity is the shatter machine's threshold (`TimbreHelix.threshold`, DNA's rule): never at 0,
  a peak of 0.9 at 50, 0.5 at 100. What each does across its range is below.
- **The ear.** Summer's, as Valentine's (`hear(st, how)`): the eight runs of three log bands
  (`runOf(b)`, from band 2, 84 Hz, to band 25, 4.4 kHz; `loudness(bins, b, gain)`), each against
  its own running average and spread, what all eight share taken out, the voice's own colour kept
  beside it. The pitch is Valentine's `pitchAbove` (the 12 lowest log bands above a floor each
  learns), followed three ways (`voiceStep`): at 0.8 a second for the course (`PITCH_RATE`), at 3
  for its finer movement (`FINE_RATE`), at 0.25 for its drone (`DRONE_RATE`). It reads the log
  bands only through `loudness` (mirrored in `tools/input-readers.mjs`, group 16) and never
  `slices`.
- **The writing.** The shell is ruled in 7 courses of 64 cells a turn (5 of 24 on the small page:
  `COURSES`, `CELLS`); a cell is 0.25 s of sound (0.667 s). The pen writes the cell it has just left
  if the voice was over the gate for half its time, so pauses are plain shell (`penStep`). A cell
  keeps the eight rows, its weight (the kit's flame from 0.06 to 0.72, `WEIGHT`), its motif, the dye
  stage, its bend and when it was written (`writeCell`), in one float texture of 14 eggs x 7 courses
  x 64 cells, four texels a cell (`TW`, `TH`); a course the pen changes is sent alone, one row of 256
  texels, never the whole texture. The course a pitch asks for is round((pitch - 0.1) x 7.5) of
  seven, the same share of five (`courseOf`), held by the kit's rule (`heldPlace`, 0.4 past an
  edge); the collar glides there on a damped spring (3 Hz, damping ratio 0.6, `COLLAR`) and the pen
  lifts while it travels, writing nothing. A voice is placed after 1 s of it (`PLACE_AFTER`) and writes
  a turn in its home course, then a turn in the course beside it on the side of it the pitch sits on,
  and back (`beltCourse`), so the arm is never more than a course from where the pitch asks, and of two
  voices more than two courses apart the higher's arm is never under the lower's, however long the
  talk (closer voices can write in each other's courses: the arm shows a pitch to within a course). The motif (`scoreOf`): low runs lead a
  band of lozenges, mid runs wolf's teeth, high runs wheat ears; it lasts at least 0.5 s and changes
  only at a gap or after 1.5 s (`MOTIF`). The ornament is 0.35 of its course quiet and 0.92 loud
  (`HEIGHT`, `heightOf`). The belt's bend (`bendOf`) is the fine pitch's departure from the drone,
  in courses of seven, past 0.12 of a course and in full at 0.35, up to a quarter course either way
  (`BEND`), the ornament's height giving way to it. Music (a sound whose clearness, as followed, is
  under about 0.43, where the kit's clearness counts it half a voice) writes one level belt in the
  middle course, a beat 0.25 bolder (`BEAT_BOLD`). Every 16 s of writing the egg
  is dipped a stage (`DIP_EVERY`, `DIP`: a waterline climbing in 1.0 s, its film draining in 0.6 s),
  ivory, yellow, orange, madder red, holding at red; each cell keeps the stage it was written in. A
  cell more than 180 s old wears away by 200 s (`WEAR`), by its egg's own clock: at a knock the wear
  is held as it is, and the finished egg keeps it. With the mic off and Idle animation on the pen writes an endless line half a turn in each
  course in turn (`IDLE`). Measured under Node on made-up voices: 150 Hz writes all of its first
  12 s in course 2 and 220 Hz in course 5, the arm 0.49 higher, and in three minutes courses 2 and 3
  against 4 and 5 (two voices half a course apart cross in 44% of the steps); a lively voice's belt
  bends 0.148 of a course on the mean, a monotone's none, one
  jittering 0.04 from syllable to syllable 0.025. The bead (`BEAD`) is the level followed twice over,
  up at 3 a second and down at 1.5, from 0.25 in silence to 1 loud (63% of the way in 0.72 s), so no
  syllable, kick or beat pulses its light (its glow and its light on the shell follow it, not the
  level); the fresh trail cools over 0.8 s written quietly to 1.6 s
  loud (`COOL`); the key light goes from 0.8 to 1.25 with the kit's slow level (`debug().lights`
  shows it in the scene).
- **The set piece.** `thump(st)` brings the reveal (`reveal`), or while it is on or in the 10 s after
  (`REST`) an accent (`accent`, at most one each 1.5 s and six to a set piece and its rest:
  `ACCENT`). From the knock (`T`): the lathe stops in 0.15 s; the last dip in the knock's ground
  (black, forest, indigo, oxblood by turns) climbs to 1.35 s and drains to 1.7 s; from 1.7 s the
  lathe turns the shorter way to the most-written quarter, 8 s a whole turn and 2.4 s at the least
  (`TURN_D`), never faster than a turn in 6 s, face-on by 5.7 s at the latest; a ring of warmth
  settles round the crown 2.0 to 2.4 s and melts the wax from the crown to the foot 2.4 to 4.4 s; the
  varnish's one gleam 5.8 to 6.4 s; the finished egg goes to the nest 7.0 to 8.2 s; a fresh egg is
  lowered into the ring 7.6 to 8.8 s from 0.45 above, fading in over its first 45% (`FRESH_FALL`); a
  new bead gathers 8.2 to 8.8 s; the voice is answered again at 9.1 s. At every height of the shell
  the dip's darkening comes at least 1.32 s before the melt's brightening, and the glisten 1.72 s
  before the gleam (read from the scene as it steps, under Node). An accent in the rest stamps a
  rosette sized by the voice's low, mid and high shares, with one press of the bead; one the pen has
  not written 2 s after (`STAMP_FOR`), or at a reveal, is let go. `heedMachine` is Valentine's: no peak is heard in the first
  0.4 s the mic is on (`MIC_REARM`).
- **The nest, the hare, the catkins.** Each nest egg rocks on its own spring (1.6 Hz, damping ratio
  0.15, `ROCK`); a beat kicks them by the low rows times the level, each after its own delay; a
  strong low syllable hops one 0.06 to 0.12, at most one each 0.5 s (`HOP`). Every seat is kept
  filled: one left empty while Egg count's lowered eggs still sink is filled once a slot is free. The seats (`seatsFor`)
  are relaxed in three dimensions, the top layer of a nest of more than five 1.6 radii higher, so no
  two eggs come nearer than 0.91 of two radii at their ends. The hare (`hareStep`, `hareHears`):
  ears in its form, a hop (at most one each 6 s, each 3 s at Bunny chance 100: `HOP_GAP`), sitting
  up 1.5 s at Bunny chance 100 only (at most once each 10 s: `SIT`), darkened to 0.45 and rim-lit, the
  bolt at the knock in three bounds of 0.4 s from 0.3 s (`BOLT`), its ears shooting up on their spring
  as it gathers from wherever it was (in its form, part way through a hop, sitting up), back in the
  tuft at 7.6 s with its ears at rest. In its form and on a hop only its ears are drawn. The
  long grass runs from its tuft along the bolt's way (`BOLT_PATH`), and the hare is not drawn under
  its tops (`BOLT_GRASS`, `grassTop`: a cut in its shader that follows the grass, a little lower toward
  the end of the way), so on the bolt only its back, ears and scut rise over them; at Bunny chance 100
  the third bound leaps clear of the grass, the whole hare seen at its top, rising out of it and
  dropping back in (it never pops into view). On the small page the long grass and the bounds are
  1.35 times as high (`BOLT_SMALL`, as the hare is larger there) and the grass's blades 150, so the
  grass is seen past the nest's larger eggs. Its body is one mesh worked out
  from its pose each frame (`hareMesh`): a tube of elliptic sections swept along an 11-point spine
  from the rump to the nose, long spoon-shaped ears, forelegs, hind legs and a scut, posed from four
  key spines (`HARE_POSES`: alert, sit, gather, stretch); 324 points, 588 triangles. The catkins are
  chains of four segments on springs (`CAT`), a treble over its floor shivering them at most each
  0.6 s.
- **What is drawn.** `createSheet()` is what `dress(out, st)` fills: every egg's matrix and its five
  vec4s for the shell (`iA` to `iE`: slot, ground, style and stage; the dip; the melt, gloss and
  gleam; clip, live, fade and warmth; the style it fades from and how far), the rig, the bead and
  its halos, the melt's ring, the hare's points and normals, the catkins' matrices. The matrices are
  three.js's own arithmetic (`compose`, `qEuler`, `qUnit`, `qSlerp`), so the scene is dressed under
  Node too. The eggs' shadow is three's depth material with each egg's fade and clip put on it (a 4x4
  ordered dither of the shadow map's texels under the fade, which the soft shadow's filter smooths), so
  the fresh egg's shadow fades in with it, evenly. The shell is one shader on one lathe mesh, instanced for every egg: the four hands as
  signed-distance shapes from the texture, anti-aliased and raised as wax relief, never a stroke
  under 1.5 px (2 px on the small page: `MIN_PX`; `minPxOf(small, scale)` is the floor in the shader's
  own pixels, the kit drawing the small page 4 times over); on the small page stripes are 4 rings, ears 3
  grains, teeth solid, the rosette a bold drop flower, no ruling rings. Pattern style moved fades
  from one hand to the other over 0.6 s (`STYLE_FADE`). A pale shell's lit limb and a dark egg's
  last rows are drawn down, and a dark egg's edge is kept free of highlights, so every egg keeps its
  outline over a dark page and a light one (while the varnish's gloss is part way the edge is kept
  off the sky further in, the varnish's gleam is kept off a dark egg's outer half, and revealed lines
  darken toward a dark egg's outline): measured in the
  render suite (CIE76 dE of the outline, the least of twenty rows), the fresh ivory 22.0 over grey 30
  and 28.2 over 217, the madder red 14.2 and 25.1, the wet dark egg of the knock 16.4 over 30 (30.9
  over 217), mid-melt 13.6 over 217, through the varnish 15.2 (14.7 on the small page; every frame), the finished egg 21.0 over 217
  (21.6 over 30), eggs written for 36 s and 84 s 21.3 and 20.4 over 217. The scene asks the kit for no afterglow (`LINGER`), so Trail veil does not
  change it, and the palette does not recolour it.
- **What each setting does.** Egg count: how many finished eggs lie in the nest (above); at 0 there
  is no nest and each finished egg is laid in the moss at the stand's foot, the one before sinking
  away; moved while running, eggs rise out of or sink into the lining at 4 a second (`NEST_RATE`; the
  set piece's oldest egg sinks over 1.2 s, `NEST_SINK`), every seat kept filled.
  Pattern style: the hand the whole of the hero's writing is drawn in (the cells keep the voice, not
  drawn wax); a finished egg keeps the hand it was finished in. Bunny chance: no hare at 0; above it
  the ears, the hops and the bolt (its back, ears and scut over the long grass); at 100 only, sitting
  up and the bolt's third bound leaping clear of the grass. Reveal sensitivity and Camera drift: above. The dock's labels for the kept three are the
  old effect's, with their keys and any saved values.
- **The cost.** Measured in the render suite, the better of two passes with every setting at its
  heaviest (ten nest eggs, Bunny chance 100): script and whole frame talking, then script mean,
  99th percentile and whole frame through the set piece, in ms: 1.04/2.15, then 1.01/1.50/2.04.
  Every program is made on the first frame (18) and none after it.

## Día de Muertos (`TimbreMuertos`)

`overlay/muertos.js` is the Día de Muertos effect (id `dia-de-muertos-calavera`), as
`globalThis.TimbreMuertos`: the sugar skull iced by the voice, and the monarch's visit. One
calavera de azúcar (a moulded sugar skull: a sweet and a gift, friendly and ornamental, never an
anatomical skull) sits on a bed of loose marigold petals between four cream candles, crowned with
marigolds. Its eyes and nose are crinkled foil, and royal icing is piped over it in raised lines
inside a deep-rose scalloped border. The backdrop is the stream's own: nothing is painted there.
The voice re-pipes the icing, its pitch the icing's temperature, and a knock of the mic brings a
monarch's visit. `factories/dia-de-muertos-calavera.js` is one line,
`VIZ_FACTORIES['dia-de-muertos-calavera'] = TimbreScene.factory(() => TimbreMuertos.definition())`.
It follows Valentine's Day closely. It offers:

- **The view.** The camera looks 8 degrees down (`PITCH`) at a frame 4.0 wide and 2.6 high round (0,
  0.85, 0) (`FRAME`; 3.4 by 2.8 round the same middle on the small page, `FRAME_SMALL`, so the bed's
  front below and the monarch's wings above keep clear of its edges), with a field of view of 30
  degrees (`FOV`).
  `project(out, x, y, z, orbit, aspect, small)` is where a place falls in the view, swung by the
  drift; `orbitAt(t, share)` the camera's drift (0.085 radians at 0.11 a second and 0.035 at 0.27 at
  Camera drift 50, `SWAY`; none at 0, twice at 100, never further than 0.24, `ORBIT_MOST`).
  Everything is clear of the outer 1% of the canvas at its sides and 1.5% at its top and foot and
  comes in over 2.5% and 3% more (`CANVAS_FADE`, Lunar's rule), whatever the drift and Scene
  placement do.
- **The sound and the settings.** `densityOf(v)` is Petal density (60 if missing), `patternOf(v)`
  Pattern intensity (50), `flickerOf(v)` Candle flicker (50), `visitOf(v)` Visit sensitivity (50),
  `driftOf(v)` Camera drift's share of the usual drift (1 at 50, 2 at 100); what is not a number is
  the default. `runOf(b)` is the run of log bands motif `b` hears, three from band `2 + 3b`
  (`BAND_RUNS`): the chin 84 to 137 Hz, the teeth 137 to 225 Hz, the cheeks 225 to 369 Hz, the nose
  369 to 606 Hz, the eye rims 606 to 995 Hz, the brows 1.0 to 1.6 kHz, the forehead flower 1.6 to
  2.7 kHz, the crown lace 2.7 to 4.4 kHz. `loudness(bins, b, gain)` is the mean of that run over 255
  times `gain`, at most 1. The level and the syllables are the kit's `audio.level` and
  `audio.flame`, a syllable its `audio.beat`, the kick `audio.kick`; the icing's temperature hears
  the scene's own reading of the pitch (`pitchAbove`, Valentine's, unchanged), and whether it is a
  voice the kit's clearness (`clearOf`). It does not read `slices`; it reads the log bands only
  through `loudness` (mirrored in `tools/input-readers.mjs`, group 17) and `pitchAbove`. Visit
  sensitivity is the shatter machine's threshold (`TimbreHelix.threshold`, DNA's rule): at 0 no
  peak brings the monarch, at 50 a peak of 0.9, at 100 one of 0.5.
- **What each setting does.** Petal density: how many marigolds and petals there are, three,
  seven or eleven heads at 0, 50 and 100 (`headsShown`) and 150, 1800, 2100 and 3500 petals in the
  bed at 0, 50, 60 and 100 (`SHOWN`; a third, 1.8 times as large, on the small page), a drift at the
  foot of up to 300, 360 and 700 at 50, 60 and 100 (`DRIFT_CAP`), a path of 24, 120 and 260 petals
  at 0, 50 and 100 (`PATH_N`), the crown shedding with the level (`SHED`): none at 0; moved, the
  heads and petals grow in or out at 4 a second (`GROW_RATE`), but the head the monarch perches on
  stays grown from the knock until it leaves. On the small page the crown is always its five heads
  at their full size, and Petal density changes only the bed, the drift, the path and the shedding.
  Pattern intensity: how much colour
  the icing carries, at rest and where re-piped: white icing (blanco) at 0, its fronts a colourless
  wet sheen, cream for a low voice and blue-white for a high one; pastel at rest (45% of the colour
  over the white) at 50, re-piped lines deep and glossy; full colour at rest at 100, re-piped lines
  jewel-deep (1.4), beads 1.3 times as large and the share of places answering 30% larger (0.85 at
  the most); followed at 6 a second (`LOOK_RATE`). Candle flicker: how far the voice's breath
  reaches the flames, never how bright they are (below, The candles); followed at 6 a second. Visit
  sensitivity: taken at once. Camera drift: followed at 0.3 a second (`DRIFT_RATE`). The dock's
  labels are the old effect's for the kept settings, with their keys and any saved values.
- **The skull, made in code.** `skullR(dx, dy, dz)`, `fSk`, `onFace(fx, fy, out)` and
  `alongDir`: a deformed sphere about (0, 0.68, 0) (`SC`), a dome, cheek pads, a moulded jaw block,
  shallow socket bowls, a heart-shaped nose dip and a faint brow, its flat base on the bed (`PROP`,
  the middle of the spike's three proportions, the owner's ruling); 1.15 wide, 1.335 tall and 1.05
  deep, turned 12 degrees to the viewer's left (`TURN`); measured under Node. `motifLines(small)`:
  the face's eight motifs as curves in the face map, each with a left and a right half (16 places,
  `PLACES`), and the deep-rose border round each side: 130 lines (counting the dots) on the 1920
  page and 66 on the small one; `iceArrays(lines, small)`: their tubes, round in section, each line
  wobbled as by hand, half sunk into the sugar, a round start and a bead at its end, 0.0125 thick on
  the 1920 page and 1.6 times that on the small one (`ICE_R`); 31862 and 14792 vertices.
  `foilArrays()`, `SEQUINS` (24, the forehead flower's first, the only one on the small page),
  `heads(small)` (11, or 5 1.3 times as large on the small page), `CANDLES`.
- **The ear (Summer's).** `hear(sk, how)` is Valentine's, unchanged (each run against its own
  running average and spread, what all eight share taken out, the voice's own colour beside it):
  measured under Node, the same rows at every step for the same sound. `voiceStep(sk, how)`: the
  pitch weighed together over its first 0.1 s, followed at 0.8 a second (`PITCH_RATE`), held
  through pauses and eased to the middle at 0.5 a second once 3 s pass with none (`PITCH_REST`);
  the kit's clearness followed at 1.2 up and 0.6 down (`CLEAR_RATE`), a voice from 0.25 and wholly
  one from 0.6 (`EVEN`). `tempOf(sk)` is the icing's temperature (`TEMP`): with
  s = smoothstep(0.3, 0.85, pitch), a wet warm line (rose, marigold) takes 0.25 + 0.75 (1 - s) of
  its full colour and a cool one (turquoise, violet) 0.25 + 0.75 s; at a pitch of 0.41 (the 150 Hz
  voice) warm 0.92 and cool 0.33, at 0.745 (the 220 Hz voice) 0.32 and 0.93; music 0.8 and 0.8. The
  dry icing leans too: at Pattern intensity 50, 0.55 and 0.35 for a low voice, 0.35 and 0.55 for a
  high one, even in silence and for music.
- **Which places answer.** `placesStep(sk, how)`, Lunar's share rule: the share of the 16 voiced
  is the talk's times 0.03, 0.45 of the level and 0.2 of the syllables, 0.75 at the most (`SHARE`);
  the talk held 0.8 s through a gap and let go at 5 a second (`TALK`). A place's score is its run's
  row, 0.1 of its own mark, a slow wander shared by its motif's two halves (0.28 at 0.2 a second),
  0.22 more while it is voiced, less 0.6 of its tiredness, which follows whether it is voiced at
  0.15 a second up and 0.06 down (`SCORE`, `TIRE`). `markOf(sorted, n, q)` is Lunar's mark. A
  sound with no clear voice in it is ranked by each motif's two halves together, so music ices both
  halves alike. After a visit the voice comes back one place first and the rest over 3 s (`BACK`).
- **The piping hand.** `frontsStep(sk)`: when a place is voiced, the decorator's hand pipes its
  lines one after another in the order they were listed, each line its stretch of the place's
  progress by its share of their length (a dot as a line 0.03 long, `DOT_LEN`; `lineFront(g, a0,
  a1)`); the hand goes over the whole place in 1.6 times the brief's time for a line (`PIPE`,
  `FRONT`: 1.92 s in quiet talk, 0.64 s when loud, `placeTime`). At its tip rides the nozzle's bead,
  rising 0.45 of the line (`TIP`), the freshest icing just behind it glossiest; behind it the line
  is wet: deeper colour, glossy, raised 15%, with a soft glow in added light. No point of a line is
  passed by a front more often than once each 0.6 s. Let go, the place dries back along the same way
  in 2.5 s (`DRY`). `beatFronts(sk)`: each syllable a bead at the hand's tip, swelling to 1.3 times
  the line over 0.12 s and settling to 1.18 (`BEAD`), and a fresh gloss along a place already wet.
  The border hears only the level, as a gentle gloss. `cascade(...)`: music's mirrored fronts from
  the forehead flower down both sides on its beats, and an accent's down one side. Measured under
  Node in made-up quiet speech: a place being re-piped has one line under the hand at a time (15% of
  its lines on the mean), 4 hands going over the face at once on the median; the tip as the icing's
  vertex shaders raise it (`iceRaise`: its wetness, the bead and the freshest gloss, each number
  read from the shader's own source) 1.71 times the dry line on the median (1.62 to 1.71, tenth to
  ninetieth percentile) and 1.48 times the wet line behind it, 10.3 px across on the 1920 page.
- **The idle wave and the passing sheen.** `idleStep(sk, how)`: with the mic off and Idle
  animation on, a wave of gloss climbs the face from chin to crown every 8 s in 3.6 s
  (`IDLE_WAVE`), warm and cool in turn, a band 0.14 high in the face map with a wake 0.4 long
  drying below it (`idleBand`), its leading temperature's lines at the most colour Pattern
  intensity allows and the other's at 0.75 of it; measured under Node, at its middle it wets 38% of
  the icing's length past half (the spike's band, of one temperature, 1%). Its strength moves at
  most 4 a second (`IDLE_EASE`), so the mic switched on dries the wave off where it stands in a
  quarter of a second and switched off lets it fade in, never in a frame. In silence one short line
  takes a faint passing sheen every 4 to 6 s (`SHEEN`).
- **The candles.** `flamesStep(sk, how)` and `puff(sk, k)`: each syllable is a puff that leans the
  flames away from the viewer and out to their sides on a damped spring (1.5 Hz, damping 0.35,
  `SPRING`; `PUFF`), never further than 40 degrees (`LEAN_MOST`): measured under Node in loud
  made-up talk, 22.0 degrees on the median syllable at Candle flicker 50 and 24.7 at the ninetieth
  percentile, 40 at 100, only the slow sway (3.6) at 0. The level makes them taller (0.9 in silence;
  1.1, 1.4 and 1.6 when loud at 0, 50 and 100, `HEIGHT`), followed up at 2 a second and down at 0.6;
  the sibilants shiver them; over 90 a lean past 0.62 leaves a wisp of smoke, at most one each 2.5 s
  a flame (`WISP`). `flameLight(sk, i)`: their light never follows the voice: within 6% of its rest,
  swinging at 0.55 and 1.37 Hz (`LIGHT`), the same at every step in loud talk as in silence
  (measured under Node); the draught's one dip at each flame (to 0.6 over 0.15 s, back over 0.6 s,
  `DIP`), and the welcome's one rise (25% at 2.9 s, held at 8% through the visit, `SWELL_L`,
  `swellLight`). Each flame is a warm practical point light with no shadow. A taller flame is a
  larger one, never a brighter one: its colour does not follow its height, and its glow in added
  light (`HALO_VERT`, a little larger as the flame grows, its middle rising with it) adds as much
  light round it, measured in the render suite: stood 1.4 tall rather than 0.9, the glow round the
  tall left candle 0.99 of the light and the flame's own pixels 1.01 times as bright on the mean
  (a glow held to one size would add a fifth less as the flame grows).
- **The petals.** One pool of 4300 (`POOL`): the bed (`layBed`, up to 3500, ranked so the fewest hug
  the skull's base and the candles' feet, filed once on a grid of 0.15 for the path's search),
  falling petals, the drift at the foot and the path. `shed(sk, n, side, speed)`: from the heads
  above the side being iced (music from both); in silence 0.25 of `SHED` a second (a petal every 4 s
  at Petal density 50), up to 5 × `SHED` a second when loud (5 a second at Petal density 50, 9 at
  100, 20 times the silent rate); a loud syllable throws a handful of 4 to 8. `petalsStep(sk)`: they
  tumble as curled cards, pushed off the skull, and lie in a drift that sinks after two minutes
  (`SINK`); measured under Node, the drift 38 petals 10 s into made-up talk and 360 at 60 s (its cap
  at 60). The drift's ground is what lies on it: each petal resting in a cell of its grid raises it
  0.0032 (2.4 times that on the small page), 0.05 at the most, and lowers it again as it sinks or is
  taken (`DRIFT_G`, `driftRest`, `driftLeave`), so after a long talk new petals never settle on a
  shelf left by sunk ones; and the petals that came to rest on one that goes come down as far (each
  keeps how many of its cell's petals lie under it, `pUnder`), so none is left lying on nothing as
  the oldest under it sink. Measured under Node after 130 s of loud talk (the cap sinking the
  oldest), after 150 s of silence (sinking by age) and after five minutes at Petal density 100 (the
  pool taking the oldest back), the ground is what lies on it, cell by cell, and each petal lies
  exactly as high as those under it raise it.
- **The visit.** `thump(sk, how)` is each peak the machine hears: a visit, or an accent while the
  visit is on or in the 10 s after the voice is answered again (`REST`; `accent`: a small draught, a
  short front down one side, the monarch's wings lifted, 3 to 6 petals off the crown; at most one
  each 1.5 s and six to a visit and its rest, `ACCENT`). `heedMachine(...)` is Valentine's: no peak
  heard until the mic has been on 0.4 s (`MIC_REARM`). `visit(sk)`: the draught from the bed's
  front-left rim (`draughtU`, `frontU`: at the skull's foot at 0.5 s), each flame bowing as it
  passes; `layPath(sk)`, `assignSlots(sk)` and `pathStep(sk)`: the petals hop into a path 0.12 wide
  from the rim to the skull's foot as the front reaches each slot (measured under Node, 58 of 148
  laid at 0.4 s, all by 0.8 s), lying flat, each slot taking the nearest bed petal shown within 0.9
  of it (`SLOT_REACH`; at Petal density 0 its 24, 12 on the small page, come from the thin ring
  round the skull's base and the candles' feet, lent for the visit): measured under Node, every slot
  is filled from the bed on either page at Petal density 0, 1, 2, 3 and 100 through four visits from
  either side, the farthest 0.70 from its slot (a slot with none near would be left empty; none is
  ever dropped from the crown); `monarchStep(sk)`: born at 0.7 s from the two petals at the path's
  rim end, rising as an open V with its body looking away from the camera, so the two are always
  seen apart (at least 0.79 of a petal's width between their middles on the 1920 page, 0.78 on the
  small one, measured under Node; the spike's came to 0.13), unfolding by 1.2 s, its flight up past
  the tall left candle and a loop over the crown (kept low on the small page, `LOOP_LOW`), alighting
  at 2.7 s on the middle head, another grown head on each later visit (on the small page always the
  outer side head on its path's side, its wings held up over the backdrop; there it is 3.2 times as
  large, at 1920 1.3, `MON`, its veins and margin bolder and its white spots left out), the head it
  perches on held grown until it leaves whatever Petal density does, never turning more than 0.12
  radians in a step (`TURN_MOST`), three fans of 0.8 s from 3.9 s, leaving to the upper right from
  6.2 s and gone by 7.4 s (from a flower left of the crown's middle it comes forward as it lifts
  off, and from a low one rises more, so it crosses in front of the crown and the dome, never
  through them, `LEAVE_LEFT`), fading out as its wings' tips near the canvas's edge (`EDGE_FADE`,
  0.85 to 0.9 of the way out, which only the end of its leave-taking reaches): measured under Node
  through four visits on each page at Camera drift 0, 50 and 100, it is seen whole from its birth to
  the end of its hold and its alpha stays over 0.5 for at least 0.85 s of its leave-taking; and
  leaving from every flower it can perch on (all eleven on the 1920 and 1440 pages, the outer two on
  the small one) it is seen for at least 0.85 s without a break, its body outside the sugar with the
  camera's line to it clear of the sugar and the other heads and a third of its wing points seen at
  least, its body never within 0.11 of the sugar. `setStep(sk)`: the icing matte over 0.4 s and the
  voice let go; the welcome's front from the crown to the chin 2.7 to 3.9 s, all four colours at the
  most Pattern intensity allows; the skull held so to 5.9 s (2 s, the owner's ruling, `T.HOLD1`);
  the clearing dries it from the chin up 5.9 to 8.4 s and the path's petals hop home; the voice
  eased back in from 8.4 s and answered by 8.9 s. With the mic turned off midway and Idle animation
  on the visit plays out; with Idle animation off as well the skull stops where it is and goes on
  once the mic is back.
- **The step.** `stepSkull(sk, how)` is one step of 1/60 s; `advance(sk, dt, how)` takes the steps
  due, six at most. `createSkull(seed)` makes a skull from a seed (`SEED`); the same seed and sound
  make the same skull to the last digit. `warmUp(sk)` lets the flames sway before the first frame.
  `rehearse(sk)` runs the visit's code once on the scene's own skull as it is built (laid again
  after), so that the first knock is not the first time it runs; `ran()` is how often the visit's
  code has run in the page on any skull (visits, accents, clearings), so a page can be shown to have
  rehearsed before its first knock.
- **What is drawn.** `createSheet()` is what `dress(out, sk)` fills: the icing's uniforms (each
  place's fronts and beads, the welcome and the clearing, the cascades, the idle wave, the sheen,
  the rest and wet colours, the look, the blanco sheen, the glow); the candles, the flames and the
  four lights; the sequins' glints; the crown's ligules and leaves (`ligules`, laid again only when
  the heads or the page change); the petals; the monarch's matrix, morph, flap and fade; the smoke.
  It reads the skull and changes nothing in it. Everything that carries the picture is solid,
  normally blended, so it reads on a light backdrop: measured in the render suite, the face's mean
  colour 32.3 (CIE76) from a light grey (217) talking, 38.4 held in colour 4.8 s into a visit, 28.8
  at Pattern intensity 0 (blanco) and 30.5 on the 300x220 page; 54.9 from a dark grey (30). The
  scene asks the kit for no afterglow, so Trail veil does not change it, and the palette does not
  recolour it.
- **What the render suite sees.** The skull made again from the arithmetic beside the scene is the
  scene's to the last digit at every frame, and what three.js is handed is what it dressed. Of the
  face's deep colour beyond silence's, the recorded 150 Hz voice's is 1.00 warm and the 220 Hz
  voice's 0.20 (0.19 on the small page). The recorded music ices both halves alike (0.75 of each
  other), the cool pair lighter than the warm (its pixels of any colour 20 times silence's, its deep
  ones barely more): the colours are mixed over the white in linear light under a warm key, so at
  music's 0.8 turquoise and violet come out mint and lilac where rose and marigold are deep. Counted
  from every rendered frame at Candle flicker and Pattern intensity 100, over the eyes, the crown,
  the tall left candle and the whole scene, the light pulses at most twice in any second in quiet,
  loud talk, music, a visit with peaks and idle, with no WCAG general or red flash; the flames'
  light (the point lights) 0.940 to 1.059 of its rest at every Candle flicker. At 4.8 s into a visit
  the monarch is 76 px across on the 1920 page, and through four visits there (on heads 0, 7, 3 and
  6) it is seen leaving: its footprint at 6.4, 6.65 and 6.9 s 0.39 to 1.27 of its perched footprint
  (from head 6 it once flew through the dome, 0.00 to 0.02). On the 300x220 page, through four
  visits at Camera drift 100, it is 34 to 37 px across (35 asked; the spike's 26), covering 445 to
  517 pixels, 82 to 86% of it over the backdrop, always on the outer side head on its path's side,
  drawn bold (187 to 217 near-black pixels of its footprint against 82 to 88 drawn as the 1920 page
  draws it, its pale spots 0 or 1 against 25 to 32), and still seen leaving (178 to 304 pixels at
  6.4 and 6.9 s, alpha 0.62 at 7.0 s). The welcome holds the face in colour through ruling 2's 2 s
  (32381 pixels of deep colour at 5.7 s, 32387 at 4.8 s, 13665 in silence) and is as deep after the
  recorded 220 Hz voice as after the 150 Hz one (32360 pixels, 5604 of them cool, each); at 7.0 s
  the clearing has dried the face's lower half back near silence's (8823, against 7819) while its
  upper half is still held (15981, against 16001). The skull posed with no time passing: a front's
  tip on the face's longest coloured lines changes a run of pixels across the line 1.33 times as
  wide as 0.1 behind it on the median (the nozzle's bead); a place half dried is dry where the hand
  went first and wet where it went last (0.09 and 1.00 of the way from dry to wet); the flames stood
  1.4 tall rather than 0.9 add 0.99 of the glow's light round the tall left candle and their own
  pixels are 1.01 times as bright on the mean.
- **The cost.** Measured in the render suite, the better of two passes with every setting at its
  heaviest: script and whole frame talking, then script mean, 99th percentile and whole frame
  through the visit, in ms: 0.96/2.27, then 1.05/1.50/2.04 (Valentine's hearts beside it 0.70/1.68,
  then 0.77/1.00/1.71; measured on a machine shared with two other builds). Every program is made on
  the first frame (19 at Petal density 100) and none after it, not at a knock. The path's slots are
  searched 24 a step (`SLOT_CHUNK`; 11 steps for the 260 at Petal density 100), and the visit's code
  is rehearsed as the scene is built (before the first knock the page has run a visit, an accent and
  a clearing, `ran()`): on a page opened afresh the first knock's longest frame of script, with the
  twelve after it, is about 4 ms (3.1 to 5.6 ms), 3.0 to 3.9 times the interquartile mean of the
  second before it, the better of three pages (a later knock's 1.5 to 1.9 ms; with no rehearsal 6.9
  to 10.6 ms, 6.0 to 7.2 times and as low as 5.2 on a busy machine; with the slots all searched at
  the knock 5.5 to 5.9 ms; the spike's first knock 6.5 ms). The first switch to the scene in an OBS
  session freezes the source while the scene is built and its programs made: measured by the review
  in headless Edge on a fast GPU, about 3.7 to 4.0 s on the 1920 page (some 0.4 s of geometry worked
  out, the rest making 23 programs on the first frame) and about 2.9 s on the small one, the
  heaviest of the kit's scenes; each later switch about 0.3 s. Select it once before going live.

## When Streamer.bot is away (the `offline` class)

An overlay shows nothing special on air when its connection to Streamer.bot is down: it
goes on drawing with the settings it has. While the connection is down the page's `<body>`
has the class `offline`, and no style of Timbre's own hangs on it. It is a hook for custom
CSS: a rule such as `body.offline .visualizer-box { opacity: 0.4; }` in the OBS browser
source's Custom CSS box marks a disconnected overlay, if you want one marked.

## Wire format (for driving Timbre from elsewhere)

Anything that can call a Streamer.bot action can drive Timbre:

```
DoAction "Timbre Push"  args: { config: "<full config JSON>" }     — set + broadcast
DoAction "Timbre Push"  args: { reason: "…" }                      — re-broadcast cached
```

On Streamer.bot's WebSocket Server that is one frame,
`{ "request": "DoAction", "id": "<an id of yours>", "action": { "name": "Timbre Push" }, "args": { … } }`.
Wait for Streamer.bot's `Hello`. Compare `info.name` exactly with the intended
instance (`?sbinstance=Studio%20A`). Require a nonblank `info.instanceId` too.
Cloned installations can share an ID. Choose distinct names or separate endpoints.
If no name is specified, a page binds to the first valid name it sees. It retains
the name and ID across reconnects until reload. Set the name on every page at a
shared address, including the dock, to protect the first connection and reloads.
This check helps prevent profile mix-ups. It does not authenticate either party.

On a matching connection, send
`{ "request": "Subscribe", "id": "<an id>", "events": { "general": ["Custom"] } }`. The key
is lowercase `general` in the request; the events arrive with the source `General`.
Wait for the matching `status: "ok"` before requesting a replay or accepting events.
Discard traffic from a superseded socket.

**First save.** With no saved value, a sync broadcasts `{"type":"timbre:empty"}`.
A new dock can then start from defaults. On reconnect, an open dock keeps
its existing settings and offline edits. Empty can clear a read error but
cannot acknowledge a pending write. A queue receipt, error or timeout cannot
establish that a cache is empty. Retry reads until the bot supplies settings
or explicitly reports an empty cache. After `bad-cache`, require a fresh
operator edit to replace the damaged value.

Send one `Timbre Push` per change, and keep the action in a blocking queue
([SETUP.md](SETUP.md), step 2). Two requests for the action that overlap in the default
queue share one set of arguments, so one of them is lost.

Do not send the next request until the last one has run. Timbre's own pages
(`shared/panel-client-sb.js`) keep one request in flight each: the next is sent when the
reply and a `timbre:config`, `timbre:empty` or `timbre:error` broadcast have both arrived, in either
order, or after 800 ms. That timer only frees the transport queue. While a
push waits its turn, a newer push takes its place. This orders one sender's own
requests. Only the blocking queue orders two senders.

The usual `General.Custom` broadcast carries
`{ "type": "timbre:config", "config": { …full config… } }`.
Streamer.bot 1.0.7 can rewrite a timestamp in a string, including literal
Matrix text. For date-like values the action also sends `configJson`, the
exact trimmed JSON as a string. At 64 or more nested containers (counting the
outer config object), or when a number exceeds the host parser's range, the
action sends `configJson` alone. This avoids a successful save with no replay.

When `configJson` is present, check for a string of at most 65,536 UTF-16
code units and parse it as a single JSON object. Reject the message if that
fails. Otherwise use this object even if `config` is also present. The shared
transport does this before dispatching `svc:message`, so page listeners
continue to receive an object under `config`. The argument sent to
`Timbre Push` remains `config` on every write.

The full config shape is `TIMBRE.defaultConfig()` in
`shared/viz-config.js`. `afterglow` (seconds, 0 to 4, default
1.6) is the top-level key for the bar and wave effects' afterglow. `micProcessing` (`true`
or `false`, default `true`) is the top-level key for the browser's own handling of the
microphone: `true` leaves its echo cancellation, noise suppression and automatic gain on,
`false` asks for the raw microphone. A value that is neither is ignored.

**A push must be a full config.** `config` is the text of one JSON object. It
must contain every top-level key of
`TIMBRE.defaultConfig()`:

`activeViz`, `mic`, `micProcessing`, `bars`, `bounce`, `gain`, `colorSpeed`, `colorHue`, `bgOpacity`, `effectBgOpacity`, `idleAnim`, `showLabels`, `showChevrons`, `showDecorations`, `showBorder`, `placement`, `afterglow`, `perViz`

A partial config (`{ "gain": 150 }`) is not merged into the saved one. It is refused:
nothing is saved, no `timbre:config` is sent, the saved config stays as it was, and the
action broadcasts a `timbre:error` saying why. To change one setting, take the config of
the last `timbre:config` broadcast, change the value and send the whole object back.

Both writes and replays must be valid JSON objects of at most **65,536 UTF-16
code units** after trimming JSON whitespace (space, tab, CR and LF). The
display text calls this limit “64 KB”. A supplementary character such as 🎤
takes two units. The action checks JSON syntax and decodes top-level key names
for comparison. It keeps the trimmed text intact. An older saved object may
lack keys, including `micProcessing`, which defaults to on.

Each page puts a value back in its range and drops a key it does not know. Each page
also merges a broadcast over the defaults, so a setting missing inside `mic`,
`placement` or `perViz` (and, in a config an older version saved, a missing top-level
key) is its default on the overlay and on the dock alike.

What the action cannot take or replay, it logs in Streamer.bot and broadcasts as
`{ "type": "timbre:error", "code": "…", "message": "…" }`:

| `code` | When | `message` |
|---|---|---|
| `too-large` | the trimmed config exceeds 65,536 UTF-16 units | `the config is over 64 KB` |
| `bad-config` | the text is not one valid JSON object | `the config is not one JSON object` |
| `partial-config` | a top-level key is missing | `the config is not a full config` |
| `bad-cache` | the saved text is invalid or over the limit and stays untouched | `the saved config is damaged; change a setting to replace it` |
| `exception` | the action threw; the exception itself is in Streamer.bot's log only | `the action threw an exception` |

The reply to the `DoAction` request says only that the action was queued. It comes
before the action has run, its `status` is `ok` for a refused config too, and its
`args.queueName` is the name of the queue the action is in (`Default` for the default
queue). When no action has the name, the reply is
`{ "id": "…", "status": "error", "error": "The action '<name>' was not found" }` and
nothing runs. (Both replies as measured on Streamer.bot 1.0.7.) For a request that was
queued, the `timbre:config`, `timbre:empty` or `timbre:error` broadcast is the answer. An action pasted before
these checks existed sends `{ "type": "timbre:error", "message": "<the exception's text>" }`
with no `code`, and broadcasts nothing when it refuses a config.
