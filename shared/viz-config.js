// Timbre — single source of truth for every visualizer name, knob default, and
// range. Loaded by BOTH the overlay (core.js) and the control panel
// (control.html), and imported by the mock/verify suites, so the old
// hand-sync obligation between core.js and the server is gone: there is
// exactly one copy of these tables.
//
// The file is deliberately valid as BOTH a classic <script> and an ES module
// (it only assigns `globalThis.TIMBRE`), the same trick as Tally's nations.js.

(function () {
  'use strict';

  // Allowlist of visualizer names accepted by `activeViz`. Order is the
  // dropdown order in the control panel.
  const ACTIVE_VIZ_NAMES = [
    'visualizer', 'waveform', 'blob', 'owl', 'television', 'peak-hold', 'ring-bars', 'ring-waveform',
    'comet', 'orbit', 'spectrogram', 'dna', 'fireflies', 'pulse-rings', 'black-hole', 'matrix',
    'sine-bars', 'mountains-2d', 'mountains-3d', 'vaporwave', 'peaks-mirror', 'sunburst-3d',
    'galaxy-ripple', 'tunnel', 'metaball', 'glass-prism', 'chladni', 'phosphor', 'ink',
    'shards', 'jelly', 'boids', 'school-of-fish', 'rose',
    'spring-blossoms', 'summer-tide', 'autumn-leaves', 'winter-aurora',
    'halloween-jack', 'christmas-tree', 'new-year-fireworks', 'valentines-hearts',
    'easter-eggs', 'st-patricks-shamrocks', 'july-fourth-stripes', 'thanksgiving-harvest',
    'lunar-new-year-lanterns', 'pride-ribbon', 'dia-de-muertos-calavera',
    'bi-pride-ribbon', 'ace-pride-ribbon', 'trans-pride-ribbon',
  ];

  // Which visualizers render on the WebGL canvas (all depend on the THREE global).
  const VIZ_USES_3D = [
    'mountains-3d', 'sunburst-3d', 'metaball', 'glass-prism', 'chladni',
    'phosphor', 'ink', 'shards', 'jelly', 'boids', 'school-of-fish',
    'rose', 'winter-aurora', 'thanksgiving-harvest',
    'pride-ribbon', 'bi-pride-ribbon', 'ace-pride-ribbon', 'trans-pride-ribbon', 'july-fourth-stripes',
    'christmas-tree', 'halloween-jack', 'spring-blossoms', 'summer-tide', 'autumn-leaves', 'new-year-fireworks', 'lunar-new-year-lanterns',
    'valentines-hearts',
    'st-patricks-shamrocks',
    'easter-eggs',
    'dia-de-muertos-calavera',
  ];

  // Effects built on the scene kit (overlay/scene-kit.js); all of them are 3D.
  const VIZ_SCENES = [
    'thanksgiving-harvest', 'winter-aurora',
    'pride-ribbon', 'bi-pride-ribbon', 'ace-pride-ribbon', 'trans-pride-ribbon', 'july-fourth-stripes',
    'sunburst-3d', 'mountains-3d', 'phosphor', 'chladni', 'glass-prism', 'metaball', 'ink',
    'shards', 'jelly', 'school-of-fish', 'boids', 'rose', 'christmas-tree', 'halloween-jack', 'spring-blossoms', 'summer-tide', 'autumn-leaves',
    'new-year-fireworks', 'lunar-new-year-lanterns', 'valentines-hearts',
    'st-patricks-shamrocks',
    'easter-eggs',
    'dia-de-muertos-calavera',
  ];

  // The name the control panel shows, where the id no longer says what the effect
  // is (the ids stay, so saved configs and Streamer.bot actions keep working), or
  // where the id does not capitalise into its name.
  const VIZ_LABELS = {
    'pride-ribbon': 'Pride flag',
    'bi-pride-ribbon': 'Bi pride flag',
    'ace-pride-ribbon': 'Ace pride flag',
    'trans-pride-ribbon': 'Trans pride flag',
    'july-fourth-stripes': 'Fourth of July flag',
    'school-of-fish': 'School of Fish',
  };

  // Where a scene sits in the frame: offset from centre (percent of the half
  // frame) and size (percent of its natural size).
  const PLACEMENT_RANGES = {
    x:    { min: -100, max: 100, step: 1, default: 0 },
    y:    { min: -100, max: 100, step: 1, default: 0 },
    size: { min: 40,   max: 200, step: 1, default: 100 },
  };

  // 2D effects that draw a fading afterglow behind their live shape.
  const VIZ_AFTERGLOW = ['visualizer', 'peak-hold', 'ring-bars', 'sine-bars', 'waveform', 'ring-waveform'];

  // How long the afterglow lingers, in seconds; 0 turns it off.
  const AFTERGLOW_RANGE = { min: 0, max: 4, step: 0.1, default: 1.6 };

  // Per-viz knobs are 0-100 sliders by default; each visualizer normalizes to
  // its own range. String-typed defaults (see 'matrix') pass through verbatim
  // (capped at 4096 UTF-16 units, cut between whole characters) instead of clamped.
  const DEFAULT_PER_VIZ = {
    'television':    {},
    'peak-hold':     { fallSpeed: 50 },
    'ring-bars':     { spokes: 50 },
    'ring-waveform': { amplitude: 50 },
    'comet':         { trail: 50, flareSensitivity: 50 },
    'pulse-rings':   { sensitivity: 50, flow: 0, explodeSensitivity: 50, reconnectSeconds: 3 },
    'orbit':         { planets: 6, flareSensitivity: 50 },
    'black-hole':    { density: 50, gulpSensitivity: 50 },
    'spectrogram':   { scrollSpeed: 50 },
    'dna':           { helixFreq: 50, shatterSensitivity: 50, reconnectSeconds: 3 },
    'fireflies':     { density: 50, startleSensitivity: 50, glowBoost: 0 },
    'matrix':        {
      flow: 50,
      mode: 'pool',
      pool: 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎ0123456789',
      messages: 'HELLO\nGG WP\nGL HF',
    },
    'sine-bars':     { ribbon: 50 },
    'mountains-2d':  { speed: 50 },
    'mountains-3d':  { speed: 50, cameraDrift: 50, rotateX: 0, rotateY: 0, rotateZ: 0 },
    'vaporwave':     { speed: 50, sunSize: 50 },
    'tunnel':        { bend: 50 },
    'peaks-mirror':  { seam: 50 },
    'sunburst-3d':   { density: 50, spin: 50, cameraDrift: 50 },
    'galaxy-ripple': { sensitivity: 50 },
    'metaball':      { chrome: 50, cameraDrift: 50 },
    'glass-prism':   { chroma: 50, pulse: 50, shatterSensitivity: 50, reconnectSeconds: 3, cameraDrift: 50 },
    'chladni':       { density: 50, cameraDrift: 50, rotateX: 0, rotateY: 0, rotateZ: 0 },
    'phosphor':      { depth: 50, cameraDrift: 50, rotateX: 0, rotateY: 0, rotateZ: 0 },
    'ink':           { swirl: 50, density: 50, glass: 50, cameraDrift: 50 },
    'shards':        { density: 50, bloom: 50, cameraDrift: 50 },
    'jelly':         { stiffness: 50, shatterSensitivity: 50, reconnectSeconds: 3, cameraDrift: 50 },
    'boids':         { cohesion: 50, density: 50, frightSensitivity: 50, settleSeconds: 3, cameraDrift: 50 },
    'school-of-fish': { density: 50, frightSensitivity: 50, regroupSeconds: 3, cameraDrift: 50 },
    'rose':          { density: 50, thorns: 50, scatterSensitivity: 50, regatherSeconds: 3, cameraDrift: 50 },
    'spring-blossoms': { petalDensity: 50, windStrength: 50, gustSensitivity: 50, rebloomSeconds: 3, cameraDrift: 50 },
    'summer-tide':     { waveAmplitude: 50, sunSize: 50, sparkleRate: 50, skyGlow: 100, waveSensitivity: 50, settleSeconds: 3, cameraDrift: 50 },
    'autumn-leaves':   { leafDensity: 50, vortexStrength: 30, capGlow: 50, puffSensitivity: 50, regrowSeconds: 3, cameraDrift: 50 },
    'winter-aurora':   { auroraGlow: 50, snowfall: 50, starDensity: 50, cameraDrift: 50 },
    'halloween-jack':     { batCount: 50, candleGlow: 50, blowOutSensitivity: 50, relightSeconds: 3, cameraDrift: 50 },
    'christmas-tree':     { lightDensity: 60, starGlow: 50, snowfall: 50, shakeSensitivity: 50, resettleSeconds: 3, cameraDrift: 50 },
    'new-year-fireworks': { burstChance: 60, particleCount: 50, gravity: 40, trailFade: 30, finaleSensitivity: 50, relaunchSeconds: 0, cameraDrift: 50 },
    'valentines-hearts':  { heartDensity: 50, pulseStrength: 50, cupidChance: 40, cameraDrift: 50 },
    'easter-eggs':              { eggCount: 50, patternStyle: 75, bunnyChance: 50, revealSensitivity: 50, cameraDrift: 50 },
    'st-patricks-shamrocks':    { shamrockDensity: 50, rainbowSaturation: 60, goldRate: 50, showerSensitivity: 50, cameraDrift: 50 },
    'july-fourth-stripes':      { wind: 50, starTwinkle: 50, burstChance: 50, cameraDrift: 50 },
    'thanksgiving-harvest':     { candleGlow: 50, leafDensity: 50, cameraDrift: 50 },
    'lunar-new-year-lanterns':  { lanternCount: 60, dragonOpacity: 60, fireworkRate: 50, celebrationSensitivity: 50, cameraDrift: 50 },
    'pride-ribbon':             { wind: 50, heartRate: 50, stripeStyle: 0, cameraDrift: 50 },
    'bi-pride-ribbon':          { wind: 50, heartRate: 50, cameraDrift: 50 },
    'ace-pride-ribbon':         { wind: 50, heartRate: 50, cameraDrift: 50 },
    'trans-pride-ribbon':       { wind: 50, heartRate: 50, cameraDrift: 50 },
    'dia-de-muertos-calavera':  { petalDensity: 60, patternIntensity: 50, candleFlicker: 50, visitSensitivity: 50, cameraDrift: 50 },
  };

  // Per-knob max overrides for numeric perViz values; default max is 100.
  const PER_VIZ_MAX = { 'dna': { reconnectSeconds: 10 }, 'pulse-rings': { reconnectSeconds: 10 }, 'orbit': { planets: 9 }, 'chladni': { rotateX: 360, rotateY: 360, rotateZ: 360 }, 'glass-prism': { reconnectSeconds: 10 }, 'jelly': { reconnectSeconds: 10 }, 'school-of-fish': { regroupSeconds: 10 }, 'boids': { settleSeconds: 10 }, 'rose': { regatherSeconds: 10 }, 'christmas-tree': { resettleSeconds: 10 }, 'halloween-jack': { relightSeconds: 10 }, 'spring-blossoms': { rebloomSeconds: 10 }, 'summer-tide': { settleSeconds: 10 }, 'autumn-leaves': { regrowSeconds: 10 }, 'new-year-fireworks': { relaunchSeconds: 10 },
    'mountains-3d': { rotateX: 360, rotateY: 360, rotateZ: 360 }, 'phosphor': { rotateX: 360, rotateY: 360, rotateZ: 360 } };

  // Top-level numeric knobs with their ranges…
  const TOP_RANGES = {
    bars:            { min: 4,  max: 32,  step: 1, default: 20 },
    bounce:          { min: 0,  max: 100, step: 1, default: 50 },
    gain:            { min: 0,  max: 200, step: 1, default: 100 },  // % multiplier on amplitudes
    colorSpeed:      { min: 50, max: 300, step: 1, default: 100 },  // % multiplier on palette cycle
    colorHue:        { min: 0,  max: 100, step: 1, default: 0 },    // palette starting offset
    bgOpacity:       { min: 0,  max: 100, step: 1, default: 88 },   // % opacity of the dark box background
    effectBgOpacity: { min: 0,  max: 100, step: 1, default: 100 },  // % on the per-frame dark trail veil
  };
  // …and the boolean toggles.
  const TOP_BOOLS = {
    idleAnim: true,        // show idle animation when the mic is off
    showLabels: true,      // show "AUDIO" header + status sub-header
    showChevrons: true,    // show the marquee chevron tracks at top + bottom
    showDecorations: true, // master toggle: off hides labels+chevrons+ticks and grows the canvas
    showBorder: true,      // show the accent border + glow halo around the box
  };

  // The microphone's own toggle (it is in the dock's Microphone section, not with the Global
  // toggles above). On: the browser's echo cancellation, noise suppression and automatic gain,
  // which is what the capture has always had. Off: the raw microphone, truer to the sound,
  // which lets room noise through in quiet moments.
  const MIC_PROCESSING_DEFAULT = true;

  const MAX_STRING = 4096;

  function clamp(v, lo, hi) {
    v = Number(v);
    if (!Number.isFinite(v)) return lo;
    return Math.max(lo, Math.min(hi, v));
  }

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  // Whether `key` is a key of `obj` itself. Every object also answers to `constructor`,
  // `toString`, `__proto__` and the like by inheritance, so a key that came in with a config
  // is looked up in a table only through this.
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

  // Text by whole characters. A character here is what a reader sees as one: an
  // emoji is two UTF-16 units, and a joined one (a flag, a family, a skin tone)
  // is several code points. Where the browser cannot tell (no Intl.Segmenter),
  // code points are used, which still never halves a surrogate pair.
  const segmenter = (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function')
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  function splitChars(text) {
    text = String(text == null ? '' : text);
    if (!segmenter) return Array.from(text);
    const out = [];
    for (const part of segmenter.segment(text)) out.push(part.segment);
    return out;
  }

  // At most `max` UTF-16 units of `text`, cut between two characters and never
  // inside one. The result can be shorter than `max`, never longer.
  function cutText(text, max) {
    text = String(text == null ? '' : text);
    if (text.length <= max) return text;
    // A little past the limit is enough to see where the character at the limit ends.
    let end = 0;
    for (const ch of splitChars(text.slice(0, max + 64))) {
      if (end + ch.length > max) break;
      end += ch.length;
    }
    return text.slice(0, end);
  }

  // A complete config object with every default.
  function defaultConfig() {
    const cfg = { activeViz: 'visualizer', mic: { deviceId: '', label: '' }, micProcessing: MIC_PROCESSING_DEFAULT };
    for (const [k, r] of Object.entries(TOP_RANGES)) cfg[k] = r.default;
    for (const [k, v] of Object.entries(TOP_BOOLS)) cfg[k] = v;
    cfg.placement = {};
    for (const [k, r] of Object.entries(PLACEMENT_RANGES)) cfg.placement[k] = r.default;
    cfg.afterglow = AFTERGLOW_RANGE.default;
    cfg.perViz = clone(DEFAULT_PER_VIZ);
    return cfg;
  }

  // Merge `partial` over `base` (or the defaults), clamping every value to its
  // range and dropping unknown keys. Always returns a complete, valid config.
  // Used by the control panel before every push and defensively by the overlay
  // on every receive — both ends run the exact same code.
  function sanitizeConfig(partial, base) {
    const cfg = base ? clone(base) : defaultConfig();
    if (!partial || typeof partial !== 'object') return cfg;

    for (const [k, r] of Object.entries(TOP_RANGES)) {
      if (partial[k] != null) cfg[k] = clamp(partial[k], r.min, r.max);
    }
    for (const k of Object.keys(TOP_BOOLS)) {
      if (partial[k] != null) cfg[k] = !!partial[k];
    }
    if (typeof partial.activeViz === 'string' && ACTIVE_VIZ_NAMES.includes(partial.activeViz)) {
      cfg.activeViz = partial.activeViz;
    }
    if (partial.mic && typeof partial.mic === 'object') {
      if (typeof partial.mic.deviceId === 'string') cfg.mic.deviceId = partial.mic.deviceId.slice(0, 256);
      if (typeof partial.mic.label === 'string') cfg.mic.label = partial.mic.label.slice(0, 256);
    }
    // Only true or false: anything else is ignored, not read as one of them, because the
    // value decides how the microphone is opened.
    if (typeof partial.micProcessing === 'boolean') cfg.micProcessing = partial.micProcessing;
    if (partial.placement && typeof partial.placement === 'object') {
      for (const [k, v] of Object.entries(partial.placement)) {
        const r = own(PLACEMENT_RANGES, k) ? PLACEMENT_RANGES[k] : null;
        if (r && typeof v === 'number') cfg.placement[k] = clamp(v, r.min, r.max);
      }
    }
    if (typeof partial.afterglow === 'number') {
      cfg.afterglow = clamp(partial.afterglow, AFTERGLOW_RANGE.min, AFTERGLOW_RANGE.max);
    }
    if (partial.perViz && typeof partial.perViz === 'object') {
      for (const [name, knobs] of Object.entries(partial.perViz)) {
        const target = own(cfg.perViz, name) ? cfg.perViz[name] : null;
        if (!target || typeof target !== 'object' || !knobs || typeof knobs !== 'object') continue;
        const maxes = own(PER_VIZ_MAX, name) ? PER_VIZ_MAX[name] : null;
        for (const [k, v] of Object.entries(knobs)) {
          if (!own(target, k)) continue;
          if (typeof target[k] === 'number' && typeof v === 'number') {
            target[k] = clamp(v, 0, (maxes && own(maxes, k) && maxes[k]) || 100);
          } else if (typeof target[k] === 'string' && typeof v === 'string') {
            target[k] = cutText(v, MAX_STRING);
          }
        }
      }
    }
    return cfg;
  }

  // The look as a query string, so a page can be given its look in its address. The names
  // are the config's own for the top-level settings, `placement.<key>` for where the scene
  // sits, and `<visualizer>.<knob>` for a knob; the visualizer is `visualizer=<id>`. The
  // microphone is never part of it, and neither are the config's own key names.
  const NUMBER_TEXT = /^-?\d+(\.\d+)?$/;

  // A number as the address shows it: plain digits, never an exponent.
  function numberText(n) {
    const s = String(n);
    return NUMBER_TEXT.test(s) ? s : String(Number(n.toFixed(6)));
  }

  // What the address names, as a partial config holding only what it names. A parameter
  // that is unknown or of the wrong type is skipped and its name pushed onto `ignored`
  // (when given), except `sbport`, `sbinstance` and `sbdebug`, which the transport reads for itself.
  // The first of a name given twice is the one used. Never throws.
  function lookFromQuery(search, ignored) {
    const look = {};
    if (typeof search !== 'string') return look;
    let params;
    try { params = new URLSearchParams(search); } catch (e) { return look; }
    const seen = new Set();
    const got = {};   // address name -> the value read for it
    const num = (name, v) => {
      if (!NUMBER_TEXT.test(v)) return false;
      const n = Number(v);
      if (!Number.isFinite(n)) return false;   // a digit string too long for a Number
      got[name] = n;
      return true;
    };
    for (const name of params.keys()) {
      if (seen.has(name)) continue;
      seen.add(name);
      if (name === 'sbport' || name === 'sbinstance' || name === 'sbdebug') continue;
      const v = params.get(name);
      let good = false;
      if (name === 'visualizer') {
        good = ACTIVE_VIZ_NAMES.includes(v);
        if (good) got[name] = v;
      } else if (own(TOP_RANGES, name) || name === 'afterglow') {
        good = num(name, v);
      } else if (own(TOP_BOOLS, name)) {
        good = v === '1' || v === '0';
        if (good) got[name] = v === '1';
      } else {
        const dot = name.indexOf('.');
        const head = name.slice(0, dot), knob = name.slice(dot + 1);
        if (dot > 0 && head === 'placement') {
          good = own(PLACEMENT_RANGES, knob) && num(name, v);
        } else if (dot > 0 && own(DEFAULT_PER_VIZ, head) && own(DEFAULT_PER_VIZ[head], knob)) {
          if (typeof DEFAULT_PER_VIZ[head][knob] === 'string') { got[name] = v; good = true; }
          else good = num(name, v);
        }
      }
      if (!good && Array.isArray(ignored)) ignored.push(name);
    }
    // Written in table order, whatever the address's order.
    if (own(got, 'visualizer')) look.activeViz = got.visualizer;
    for (const k of Object.keys(TOP_RANGES)) if (own(got, k)) look[k] = got[k];
    for (const k of Object.keys(TOP_BOOLS)) if (own(got, k)) look[k] = got[k];
    if (own(got, 'afterglow')) look.afterglow = got.afterglow;
    for (const k of Object.keys(PLACEMENT_RANGES)) {
      if (own(got, 'placement.' + k)) (look.placement || (look.placement = {}))[k] = got['placement.' + k];
    }
    for (const [name, knobs] of Object.entries(DEFAULT_PER_VIZ)) {
      for (const k of Object.keys(knobs)) {
        const key = name + '.' + k;
        if (!own(got, key)) continue;
        if (!look.perViz) look.perViz = {};
        (look.perViz[name] || (look.perViz[name] = {}))[k] = got[key];
      }
    }
    return look;
  }

  // The query string (no leading `?`) that gives `config`'s look back through
  // lookFromQuery: the visualizer, the top-level settings, the placement, and the knobs of
  // the active visualizer only. The config is sanitized first.
  function lookToQuery(config) {
    const cfg = sanitizeConfig(config);
    const q = new URLSearchParams();
    q.set('visualizer', cfg.activeViz);
    for (const k of Object.keys(TOP_RANGES)) q.set(k, numberText(cfg[k]));
    for (const k of Object.keys(TOP_BOOLS)) q.set(k, cfg[k] ? '1' : '0');
    q.set('afterglow', numberText(cfg.afterglow));
    for (const k of Object.keys(PLACEMENT_RANGES)) q.set('placement.' + k, numberText(cfg.placement[k]));
    const knobs = own(cfg.perViz, cfg.activeViz) ? cfg.perViz[cfg.activeViz] : {};
    for (const [k, v] of Object.entries(knobs)) q.set(cfg.activeViz + '.' + k, typeof v === 'number' ? numberText(v) : v);
    return q.toString();
  }

  globalThis.TIMBRE = {
    ACTIVE_VIZ_NAMES,
    VIZ_USES_3D,
    VIZ_SCENES,
    VIZ_LABELS,
    PLACEMENT_RANGES,
    VIZ_AFTERGLOW,
    AFTERGLOW_RANGE,
    DEFAULT_PER_VIZ,
    PER_VIZ_MAX,
    TOP_RANGES,
    TOP_BOOLS,
    MAX_STRING,
    clamp,
    splitChars,
    cutText,
    defaultConfig,
    sanitizeConfig,
    lookFromQuery,
    lookToQuery,
  };
})();
