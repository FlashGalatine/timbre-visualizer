// Timbre: the New Year effect (id `new-year-fireworks`), as `globalThis.TimbreFireworks`.
//
// New Year fireworks over still water, seen low from the near shore at night. Across a dark lake a
// far shore lies as a thin strip (a treeline, a small town with lit windows, a church spire, a
// lighthouse, a Ferris wheel, a faint glow of town light behind it). Eight launch sites stand along a
// line on the water in front of it, each with a small red light, low (left) to high (right). The sky
// is the stream's own backdrop; the water mirrors the far shore and the fireworks (all but their trail sparks).
//
// Each site hears its own run of log bands (Summer's ear). A band rising over its own slow average
// charges its site, and the charged site that has fired least lately sends up a shell on a visible
// trail (one that has fired more than its share lately gives way to a ready site that has not; when every ready site has, the one
// that would go first goes); how many go up is a budget
// the level fills, how high and how big each is the level and how far the band stands out. A mic thump is the finale: a barrage across the whole shore with low mines,
// then one huge gold willow that rains onto the water; the smoke hangs and drifts off, and the voice
// is answered again once it has cleared and Relaunch seconds more, however loud the voice is. A peak
// while the finale is on, or in the 10 s after the voice is answered again, adds crackles; the first
// peak heard after that starts the next finale. A peak in the first 0.4 s the mic is on is not heard.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node.
// Valid as BOTH a classic <script> and an ES module (it only assigns `globalThis.TimbreFireworks`),
// the same trick as shared/viz-config.js. It follows autumn.js and summer.js closely.

(function () {
  'use strict';

  // ── The view ────────────────────────────────────────────────────────────────
  const RAD = Math.PI / 180;
  const FOV = 30, TILT = -0.9;              // how wide the camera sees, and how far it looks down, in degrees (it looks up a little)
  const FRAME = { width: 26, height: 9.4, center: [0, 1.3, -11] };    // what it frames: as wide for its height as the 1920 page's drawing area
  const TAN_V = Math.tan(FOV * RAD / 2);
  const DIST = FRAME.height / 2 / TAN_V;
  const CAM0 = [FRAME.center[0], FRAME.center[1] + DIST * Math.sin(TILT * RAD), FRAME.center[2] + DIST * Math.cos(TILT * RAD)];   // where the camera is, undrifted, on a canvas of the frame's own shape
  const ASPECTS = [1728 / 624, 2];          // the drawing area's shape on the 1920 page, and on the 1440 and 300x220 pages
  const SWAY = [0.05, 0.045, 0.015, 0.13, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const ORBIT_MOST = 0.13;                  // the furthest the camera drifts (Camera drift 100), radians
  const CEIL_V = 0.84;                      // a burst keeps below this far up the view
  const SHORE_Z = -16.2;                    // the far shore's waterline
  const SITE_Z = -11, SITE_X = 9, SITE_JIT = [0.9, 1.4];   // the launch line: eight sites from -9 (low) to +9 (high); a shell goes up at random within a span this wide and this deep round its site (half of each either side)
  const VOICES = 8;
  const SITES = Float64Array.from({ length: VOICES }, (_, b) => -SITE_X + b * (2 * SITE_X / (VOICES - 1)));
  const MASK = [0.12, 0.17], SKY_MASK = [0.03, 0.06];   // the water and the far shore fade over this share of the canvas at the sides, the water at its foot; what is in the sky at the sides and the top
  const CANVAS_FADE = [0.01, 0.025, 0.015, 0.03];   // and, however the camera has drifted, everything is clear of this share of the canvas itself at its sides and comes in over this much more; at its top and foot the same

  // ── Small things ────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sstep = (a, b, v) => ease((v - a) / (b - a));
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);
  const TAU = Math.PI * 2;

  // Where the place (x, y, z) falls in the camera's view, on a canvas `aspect` times as wide as it is tall, with the camera swung `orbit`
  // round the frame's middle: into out, u across (1 at the canvas's side), v up (1 at its top), and its depth along the view.
  function project(out, x, y, z, orbit, aspect) {
    const d = Math.max(FRAME.height / 2, FRAME.width / 2 / aspect) / TAN_V, ct = Math.cos(TILT * RAD), stl = Math.sin(TILT * RAD), co = Math.cos(orbit), so = Math.sin(orbit), c = FRAME.center;
    const vx = x - (c[0] + d * so * ct), vy = y - (c[1] + d * stl), vz = z - (c[2] + d * co * ct);
    const depth = -(vx * so * ct + vy * stl + vz * co * ct);
    out[0] = (vx * co - vz * so) / depth / (TAN_V * aspect);
    out[1] = (-vx * so * stl + vy * ct - vz * co * stl) / depth / TAN_V;
    out[2] = depth;
    return out;
  }
  // The height at which a place at (x, z) is seen CEIL_V of the way up the view: the least of every page's and every drift's.
  // (each camera it is worked out for, once: where it is, and the sines and cosines of its drift)
  const CEIL_CAMS = (() => {
    const ct = Math.cos(TILT * RAD), stl = Math.sin(TILT * RAD), c = FRAME.center, out = [];
    for (let k = 0; k < ASPECTS.length; k++) {
      const d = Math.max(FRAME.height / 2, FRAME.width / 2 / ASPECTS[k]) / TAN_V;
      for (let j = -1; j <= 1; j++) { const o = j * ORBIT_MOST, co = Math.cos(o), so = Math.sin(o); out.push(c[0] + d * so * ct, c[1] + d * stl, c[2] + d * co * ct, co, so); }
    }
    return Float64Array.from(out);
  })();
  function ceilAt(x, z) {
    const ct = Math.cos(TILT * RAD), stl = Math.sin(TILT * RAD), V = CEIL_V * TAN_V;
    let least = Infinity;
    for (let n = 0; n < CEIL_CAMS.length; n += 5) {
      const co = CEIL_CAMS[n + 3], so = CEIL_CAMS[n + 4], ax = x - CEIL_CAMS[n], ay = -CEIL_CAMS[n + 1], az = z - CEIL_CAMS[n + 2];
      const aF = -(ax * so * ct + ay * stl + az * co * ct), aU = -ax * so * stl + ay * ct - az * co * stl;
      const y = (V * aF - aU) / (ct + V * stl);
      if (y < least) least = y;
    }
    return least;
  }
  // How far the camera has drifted round the frame's middle at time t, for Camera drift's share (1 the usual).
  function orbitAt(t, share) {
    return share * (SWAY[0] * Math.sin(SWAY[1] * t) + SWAY[2] * Math.sin(SWAY[3] * t + SWAY[4]));
  }

  // ── The settings ────────────────────────────────────────────────────────────
  // Burst chance (0 to 100) as a share of the launch budget's rate: 1 at 60 (its default), none at 0, five thirds at 100.
  function burstOf(v) { return numberOr(v, 60) / 60; }
  // Particle count (0 to 100) as a share of the stars in a shell: 1 at 50, 0.2 at 0, 1.8 at 100.
  function countOf(v) { return 0.2 + 1.6 * numberOr(v, 50) / 100; }
  // Gravity (0 to 100) as a share of the stars' fall: 1 at 40 (its default), none at 0, two and a half at 100.
  function gravityOf(v) { return numberOr(v, 40) / 40; }
  // Trail fade (0 to 100) as how long trails last: 1 at 30 (its default), more at 0 (4 to the power 0.3), less the higher (4 to the power -0.7 at 100).
  function fadeOf(v) { return Math.pow(FADE_BASE, 0.3 - numberOr(v, 30) / 100); }
  // Camera drift (0 to 100) as a share of the usual drift: none at 0, twice at 100.
  function driftOf(v) { return numberOr(v, 50) / 50; }
  const FADE_BASE = 4;

  // ── The sound ───────────────────────────────────────────────────────────────
  const BAND_RUNS = [2, 3];                 // the log bands a site hears: the left one from band 2 (84 Hz), each three bands, so the right one ends with band 25 (4.4 kHz)
  // The run of log bands site b hears: its first, and the one after its last. Null if b is not one of the eight.
  function runOf(b) {
    return Number.isInteger(b) && b >= 0 && b < VOICES ? [BAND_RUNS[0] + BAND_RUNS[1] * b, BAND_RUNS[0] + BAND_RUNS[1] * (b + 1)] : null;
  }
  // How loud site b's run is, 0..1: the mean of its log bands (each 0 to 255), times Gain, at most 1.
  function loudness(bins, b, gain) {
    const run = runOf(b);
    if (!bins || !run || bins.length < run[1]) return 0;
    let sum = 0;
    for (let i = run[0]; i < run[1]; i++) sum += bins[i];
    return Math.min(1, (sum / ((run[1] - run[0]) * 255)) * gain);
  }
  // All but nothing is nothing, so that what dies away comes to rest.
  function settle(v) {
    return Math.abs(v) < 1e-4 ? 0 : v;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // A number 0 to 1 from a spark's own seed (0 to 1) and a whole number: the willow's glitter.
  function hash01(seed, n) {
    let h = Math.imul(Math.floor(seed * 4294967296) ^ Math.imul(n | 0, 0x9E3779B1), 0x85EBCA6B) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ── The ear (Summer's) ──────────────────────────────────────────────────────
  // Each site's band is taken against its own running average and spread (its z), and what is common to all eight is taken out: what
  // is left, the shape of the moment, is each site's row. Beside it, the voice's own colour (each band's average against the mean of the
  // eight). A band over its own average charges its site; the row leans the charge a little; the loudness fills the budget.
  const STEP = 1 / 60, STEPS_MAX = 6;       // the night's step, in seconds, and the most taken in one frame
  const SEED = 20261231;                    // what the night is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // a new ear: each band's average, its spread (as a square), and the size of the voice's shape
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt, a second; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going, a second
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const SEA_RATE = [2.2, 0.6], LIFT_RATE = [14, 3];   // how fast the level and the syllables are followed, up and down, a second
  const IDLE_SEA = [0.3, 0.2];              // with the mic off and Idle animation on, as if to this level and this voice
  const LOOK_RATE = 6;                      // how fast the look follows a setting moved, a second
  const DRIFT_RATE = 0.3;                   // how fast the camera's drift follows Camera drift moved, a second (slowly, so the camera never lurches)
  const WIND = [0.14, 0.07, 0.031, 0.04, 0.11];   // the wind across the lake: this, and this more on a wave so fast, and this on one so fast
  const WIND_PUSH = 0.3;                    // the sparks drift with this share of the wind

  // ── The launcher ────────────────────────────────────────────────────────────
  const LAUNCH_GATE = 0.3;                  // shells go up only while the shape shows this much (and the level is over GATE[0])
  const CHARGE = [0.15, 3, 0.5, 0.35];      // a site charges while its band is over its own average by more than this (in its spreads), so fast for each spread over, times one and this of its row; in a pause the charge ebbs at this rate a second
  const CHARGE_WAIT = [5, 0.5];             // a site that has sent nothing up for this long charges as well, at this times the level a second (so a voice with little in a site's band still uses it now and then)
  const CHARGE_MOST = 3;                  // a site's charge is never more than this
  const USE = [1.2, 5];                     // a site's recent launches count against it this much each, forgotten over this many seconds: the charged site that fired least lately goes first
  const FAIR = 3;                           // a site with more recent launches than the eight's mean needs this much more charge for each one over, or else is held back:
                                            // it gives way to any ready site that is not, and when every ready site is held back the one of them that would go first goes
  const RATE = [0.15, 2.6, 1.6, 0.6];       // launches a second, times Burst chance's share: always, more for the level (to this power), more for the syllables (times the level)
  const CAP = [0.6, 3.4];                   // the most launches saved up: this, and more for the level (never less than one)
  const STR = [0.15, 0.65, 0.3, 0.15, 0.12, 1.1];   // a shell's strength: this, and this of the level, this of its row (when over 0), this of the syllables; at least and at most
  const BAND_GAP = 0.5, IN_FLIGHT = 10;     // a site waits this long between shells; the voice sends none while this many rockets are in the air (the finale's own are not held to it)
  const RESUME_TOKENS = 0.6;                // as the voice is answered again after a finale, this much of a launch is saved up
  const APEX = [2.2, 2.4, 0.35], APEX_LEAST = 1.4, REACH = 1.15;   // a voice's shell bursts this high, and this more for its strength, and up to this more; never lower than this; a burst reaches at most this many of its radii above where it bursts
  const RISE = [3.2, 5.4, 2.6];             // how fast a rocket slows as it rises (a second, a second): a voice's, the barrage's, the great willow's
  const IDLE_EVERY = [2.6, 1.6], TWINKLE_EVERY = [4.5, 4], TWINKLE_QUIET = 0.04;   // with the mic off and Idle animation on, a shell every this long and up to this much more; in silence a glitter every this long and up to this much more, while the level is under this

  // ── Shells and stars ────────────────────────────────────────────────────────
  const PEONY = 0, CHRYS = 1, WILLOW = 2, PALM = 3, RING = 4, CRACKLE = 5, STROBE = 6, MINE = 7;
  const KIND_NAMES = ['peony', 'chrysanthemum', 'willow', 'palm', 'ring', 'crackle', 'strobe', 'mine'];
  // How often each site throws each kind (peony, chrysanthemum, willow, palm, ring, crackle, strobing peony): the low sites peonies,
  // chrysanthemums, willows and palms, the high ones rings, crackles and strobing peonies. A weak shell is seldom a willow or a palm.
  const TYPE_W = [
    [3, 3, 2.5, 2, 0, 0, 0], [3, 3, 2, 2, 0, 0, 0], [3, 3, 1.6, 1.6, 0.3, 0, 0], [3, 2.6, 1.2, 1.2, 0.6, 0.3, 0],
    [1.2, 0.6, 0, 0, 2.4, 1.6, 1.2], [1, 0.4, 0, 0, 2.4, 2, 1.6], [0.8, 0, 0, 0, 2.2, 2.4, 2], [0.6, 0, 0, 0, 2, 2.6, 2.4],
  ];
  const WEAK = [0.45, 0.2];                 // a shell under this strength is a willow or a palm this much as often
  const FAMS = [   // each site's colours (sRGB): its main and its second
    [[255, 44, 40], [255, 196, 90]], [[255, 122, 24], [255, 228, 150]], [[255, 196, 62], [255, 250, 225]], [[64, 255, 96], [214, 255, 90]],
    [[36, 236, 222], [190, 255, 255]], [[60, 118, 255], [176, 196, 255]], [[192, 76, 255], [255, 86, 205]], [[236, 240, 255], [255, 146, 196]],
  ];
  const GOLD = [255, 178, 72], GOLD_DIM = [236, 142, 52], GOLD_WHITE = [255, 226, 166], SILVER = [242, 242, 255], EMBER_DEEP = [190, 56, 14], TAIL = [255, 172, 74], LANTERN_RED = [255, 60, 30];
  const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));
  const FAM_L = Float64Array.from(FAMS.flatMap((f) => [...lin(f[0]), ...lin(f[1])]));   // linear: 6 a site
  const L_GOLD = lin(GOLD), L_GOLD_DIM = lin(GOLD_DIM), L_GOLD_WHITE = lin(GOLD_WHITE), L_SILVER = lin(SILVER), L_DEEP = lin(EMBER_DEEP), L_TAIL = lin(TAIL), L_LANTERN = lin(LANTERN_RED);
  // Each kind's shell: its radius (this and this more for its strength), stars (this and this more, times Particle count's share), their drag
  // (a second), their share of the fall, how long they burn and how much that varies, their size and brightness, and how much smoke it leaves.
  const SHELLS = [
    [0.9, 1.45, 55, 95, 3.2, 1, 1.45, 0.45, 0.034, 1, 1],       // peony
    [0.95, 1.4, 45, 80, 2.9, 1, 1.7, 0.45, 0.032, 1, 1],        // chrysanthemum
    [1.15, 1.45, 60, 90, 3.0, 1.6, 2.9, 0.5, 0.028, 0.8, 1],    // willow
    [1.45, 1.3, 9, 6, 1.6, 1.35, 1.9, 0.3, 0.044, 1.1, 0.6],    // palm
    [0.95, 1.2, 36, 34, 3.2, 1, 1.4, 0.3, 0.034, 1.05, 0.35],   // ring
    [0.8, 1.1, 40, 55, 3.4, 1, 0.95, 0.35, 0.03, 0.95, 1],      // crackle
    [0.9, 1.3, 50, 80, 3.2, 1, 1.5, 0.4, 0.034, 1.05, 1],       // strobing peony
    [1.6, 1.0, 18, 14, 1.9, 1.2, 1.05, 0.35, 0.03, 1.05, 0.5],  // mine
  ];
  const R_SCALE = 0.85;                     // every shell's radius, times this
  const BIG = [3.0, 320, 2.5, 1.8, 5.2, 0.45, 0.032, 0.95, 1.4, 1.5, 0.6];   // the finale's willow: its radius, stars, drag, fall, burn and its spread, size, brightness, smoke; how much wider and deeper than tall
  const LEAST_STARS = 6;
  const SPEED_J = 0.16, RING_J = 0.04, INHERIT = 0.25;   // how much a star's speed varies (a ring's less); a burst keeps this share of its rocket's speed
  const PISTIL = [0.45, 0.3, 0.42];         // a peony or chrysanthemum has an inner ball of its second colour this often: this many of its stars, this fast
  const CHANGE = [0.4, 0.5, 0.15, 0.6, 0.55];   // a peony changes colour this often, this far through its burn and up to this later; a ring this often, this far through
  const STROBE_HZ = 11, STROBE_ON = 0.45;   // a strobing star flashes so many times a second, lit this share of each
  const TRAILS = [12, 6, 40, 14];       // trail sparks a second from each star of a chrysanthemum, a willow, a palm, a mine
  const STAR_SMOKE = [0.2, 0.2, 0.7];     // smoke puffs a second from each star of a chrysanthemum, a willow, a palm
  const POPS = [4, 4, 0.12, 0.32];          // a crackle star ends in this many pops of glitter and a whole number under this many more (4 to 7), within this far, over this long
  const STREAK = 0.035, STREAK_MOST = 0.5;  // a star is drawn as a streak of this many seconds of its flight, never longer than this (at Trail fade 30)
  const WILLOW_TAIL = [0.55, 0.7, 1];       // a willow's star trails a tail of this many seconds of its fall, and is this much as wide; the tail grows over this many seconds
  const WATER_Y = 0.03, GLINT = [0.12, 0.12, 0.1];  // a star that reaches the water (this high) dies; if brighter than this it glints for this long and up to this much more

  // ── The pools ───────────────────────────────────────────────────────────────
  const SPARKS = 8192;                      // sparks in all: rockets, stars, trail sparks, flashes, glitter, glints and the sites' lights
  const EMBER_ROOM = 0.72, STAR_KEEP = 96;  // trail sparks and glitter are made only while fewer than this share of the pool is in use; a burst leaves this many free
  const SMOKES = 768, TRAIL_SMOKE_ROOM = 0.6;   // smoke puffs in all; a rocket's trail smokes only while fewer than this share are in use
  const BURSTS = 64, NL = 12;               // bursts kept (their light), and how many lights the water, the shore and the smoke are lit by (six held, six fading out)
  const LIGHTS = [6, 1.25, 9];              // this many of the brightest bursts hold a light (one holding a light ranks as this much brighter); a light fades in or out over this many steps
  const DEAD = 0, ROCKET = 1, STAR = 2, EMBER = 3, FLASH = 4, POP = 5, LANTERN = 6, SPLASH = 7;
  const SPARK_NAMES = ['dead', 'rocket', 'star', 'ember', 'flash', 'pop', 'lantern', 'splash'];
  const EMBERS = {   // a trail spark of each kind: how long it lasts and up to this much more, its size, brightness, drag, fall, how much of its star's speed it keeps, how much it scatters
    1: [0.4, 0.35, 0.016, 0.9, 2.8, 0.5, 0.18, 0.12], 2: [0.3, 0.25, 0.012, 0.9, 2.8, 0.5, 0.18, 0.12], 3: [1.3, 1.1, 0.013, 0.75, 2.4, 0.42, 0.08, 0.05],
    4: [0.8, 0.4, 0.018, 1, 2.8, 0.5, 0.18, 0.08], 5: [0.22, 0.3, 0.013, 0.9, 2.8, 0.5, -0.05, 0.3], 6: [0.35, 0.3, 0.016, 0.9, 2.8, 0.5, 0.18, 0.12], 7: [0.5, 0.4, 0.016, 0.9, 2.8, 0.5, 0.18, 0.2],
  };
  const GRAV = 1.24;                        // how fast a star falls at Gravity 40, before its own share, units a second a second
  const LIGHT = [2.4, 0.09, 0.45, 0.7, 0.12];   // a burst's light: a flash this bright dying over this long, then this times the share of its stars alive (to this power), coming in over this long

  // ── The smoke ───────────────────────────────────────────────────────────────
  const SMOKE_DRAG = 1.5;                   // a puff takes the wind's speed at this, a second
  const SMOKE_SPIN = 0.25;                  // a puff turns at up to this, a second
  const SMOKE_IN = 0.35, SMOKE_OUT = 0.3, SMOKE_WEAR = 0.5;   // a puff comes in over this long, thins from this share of its life, and wears into wisps up to this much
  const ROCKET_SMOKE = [20, 30];            // puffs a second from a rocket, and from the great willow's
  const FINALE_SMOKE = 1.5;                 // in a finale a puff lasts this many times as long
  const CLEARING = [0.8, 1.5, 3.2, 2, 0.6]; // the finale's smoke starts to clear this long after the willow has gone, each puff within this much more, over this long; the wind blows this much harder as it does, coming and going at this rate a second

  // ── The finale ──────────────────────────────────────────────────────────────
  const NONE = 0, BARRAGE = 1, RISING = 2, BLOOM = 3, CLEAR = 4;
  const STAGE_NAMES = ['none', 'barrage', 'willow-rising', 'willow', 'smoke'];
  const FIN_SITE = [0, 7, 1, 6, 2, 5, 3, 4, 4, 3, 5, 2, 6, 1, 7, 0, 2, 5, 1, 6, 3, 4, 0, 7, 2, 5, 3];
  const FIN_KIND = [CRACKLE, PEONY, RING, CHRYS, PEONY, CRACKLE, CHRYS, RING, STROBE, CRACKLE, PALM, PEONY, CHRYS, RING, CRACKLE, STROBE, CHRYS, PEONY, MINE, MINE, MINE, MINE, MINE, MINE, MINE, MINE, WILLOW];
  const FIN_AT = [0.04, 0.155, 0.27, 0.385, 0.5, 0.615, 0.73, 0.845, 0.96, 1.075, 1.19, 1.305, 1.42, 1.535, 1.65, 1.765, 1.88, 1.995, 0.25, 0.55, 0.9, 1.15, 1.45, 1.6, 1.85, 2.05, 1.95];
  const FIN_N = FIN_AT.length, FIN_JIT = 0.04, FIN_STR = [0.62, 0.25], FIN_APEX = [2.5, 1.6], MINE_STR = [0.6, 0.3];
  const BLOOM_END = [0.03, 9];              // the willow is over once this share of its stars is left, or this long after it burst
  const CLEAR_S = 3.6;                      // once the willow is done its smoke has this long to clear, and then Relaunch seconds more, before the voice is answered again
  const FINALE_REST = 10;                   // once the voice is answered again, a peak this soon adds crackles; the first after it starts the next finale
  const MIC_REARM = 0.4;                    // a peak is heard only once the mic has been on this long since it last came on (DNA's REARM_S, kept for each machine: heedMachine)
  const JOSTLES = 6, JOSTLE_ADD = [3, 0.05, 0.12, 0.7];   // a peak while a finale is on or in its rest adds this many crackles (at most JOSTLES waiting), from this long after it, this far apart, this strong; they rise as the barrage's do

  // A night, made from a seed.
  function createShow(seed) {
    const N = SPARKS, M = SMOKES;
    const st = {
      seed, rand: 0, clock: 0, left: 0, n: 0,
      avg: new Float64Array(VOICES), spread: new Float64Array(VOICES), size: 0, gate: 0, voice: 0, tone: new Float64Array(VOICES), rows: new Float64Array(VOICES), z: new Float64Array(VOICES),
      sea: 0, lift: 0, wind: 0, lookCount: 1, lookGravity: 1, lookFade: 1, lookBurst: 1, lookDrift: 1, relaunch: 0,
      charge: new Float64Array(VOICES), used: new Float64Array(VOICES), last: new Float64Array(VOICES), tokens: 0, inFlight: 0,
      launches: 0, byBand: new Float64Array(VOICES), byKind: new Float64Array(8), nextIdle: 0, nextTwinkle: 0, twinkles: 0,
      kind: new Uint8Array(N), born: new Float64Array(N), age: new Float64Array(N), life: new Float64Array(N), pos: new Float64Array(3 * N), vel: new Float64Array(3 * N),
      drag: new Float64Array(N), fall: new Float64Array(N), rad: new Float64Array(N), bright: new Float64Array(N), col: new Float64Array(3 * N), col2: new Float64Array(3 * N),
      change: new Float64Array(N), trail: new Float64Array(N), tacc: new Float64Array(N), tkind: new Uint8Array(N), flick: new Float64Array(N), seedf: new Float64Array(N),
      burst: new Int16Array(N), smoke: new Float64Array(N), sacc: new Float64Array(N), crack: new Uint8Array(N), shell: new Int8Array(N), shellStr: new Float64Array(N), shellFam: new Uint8Array(N), shellBig: new Float64Array(N),
      low: 0, hi: 0, live: 0, dropped: 0,
      bOn: new Uint8Array(BURSTS), bPos: new Float64Array(3 * BURSTS), bCol: new Float64Array(3 * BURSTS), bScale: new Float64Array(BURSTS), bR: new Float64Array(BURSTS), bBorn: new Float64Array(BURSTS),
      bN0: new Float64Array(BURSTS), bAlive: new Float64Array(BURSTS), bLight: new Float64Array(BURSTS), bursts: 0, burstsLost: 0,
      lK: new Int16Array(NL), lBorn: new Float64Array(NL), lStep: new Uint8Array(NL), lHeld: new Int16Array(BURSTS), lRank: new Int16Array(LIGHTS[0]),
      smOn: new Uint8Array(M), smPos: new Float64Array(3 * M), smVel: new Float64Array(3 * M), smAge: new Float64Array(M), smLife: new Float64Array(M), smS0: new Float64Array(M), smGrow: new Float64Array(M),
      smPeak: new Float64Array(M), smRise: new Float64Array(M), smSeed: new Float64Array(M), smSpin: new Float64Array(M), smDoom: new Float64Array(M), smLow: 0, smHi: 0, smokes: 0, smokeDropped: 0,
      stage: NONE, finales: 0, shatterAt: -Infinity, willowAt: -Infinity, willowBurst: -1, finaleDoneAt: -Infinity, resumeAt: -Infinity, restUntil: -Infinity, cleared: false, gust: 1, resumes: 0,
      fAt: new Float64Array(FIN_N), fDone: new Uint8Array(FIN_N), jAt: new Float64Array(JOSTLES), jSite: new Uint8Array(JOSTLES), jOn: new Uint8Array(JOSTLES), thumps: 0, jostles: 0, crackled: 0, restarts: 0,
    };
    lay(st);
    return st;
  }
  // The night laid again whole, as it was made.
  function lay(st) {
    st.rand = (st.seed * 2654435761) >>> 0; st.clock = 0; st.left = 0; st.n = 0;
    st.avg.fill(EAR0[0]); st.spread.fill(EAR0[1]); st.size = EAR0[2]; st.gate = 0; st.voice = 0; st.tone.fill(0); st.rows.fill(0); st.z.fill(0);
    st.sea = 0; st.lift = 0; st.wind = windAt(0); st.lookCount = 1; st.lookGravity = 1; st.lookFade = 1; st.lookBurst = 1; st.lookDrift = 1; st.relaunch = 0;
    st.charge.fill(0); st.used.fill(0); st.last.fill(-1e9); st.tokens = 0; st.inFlight = 0; st.launches = 0; st.byBand.fill(0); st.byKind.fill(0);
    st.nextIdle = IDLE_EVERY[0]; st.nextTwinkle = TWINKLE_EVERY[0]; st.twinkles = 0;
    for (const a of [st.kind, st.born, st.age, st.life, st.pos, st.vel, st.drag, st.fall, st.rad, st.bright, st.col, st.col2, st.change, st.trail, st.tacc, st.tkind, st.flick, st.seedf, st.smoke, st.sacc, st.crack, st.shellStr, st.shellFam, st.shellBig]) a.fill(0);
    st.burst.fill(-1); st.shell.fill(-1);
    st.low = 0; st.hi = 0; st.live = 0; st.dropped = 0;
    for (const a of [st.bOn, st.bPos, st.bCol, st.bScale, st.bR, st.bBorn, st.bN0, st.bAlive, st.bLight]) a.fill(0);
    st.bursts = 0; st.burstsLost = 0;
    st.lK.fill(-1); st.lBorn.fill(0); st.lStep.fill(0); st.lHeld.fill(-1); st.lRank.fill(-1);
    for (const a of [st.smOn, st.smPos, st.smVel, st.smAge, st.smLife, st.smS0, st.smGrow, st.smPeak, st.smRise, st.smSeed, st.smSpin, st.smDoom]) a.fill(0);
    st.smLow = 0; st.smHi = 0; st.smokes = 0; st.smokeDropped = 0;
    st.stage = NONE; st.finales = 0; st.shatterAt = -Infinity; st.willowAt = -Infinity; st.willowBurst = -1; st.finaleDoneAt = -Infinity; st.resumeAt = -Infinity; st.restUntil = -Infinity; st.cleared = false; st.gust = 1; st.resumes = 0;
    st.fAt.fill(0); st.fDone.fill(1); st.jAt.fill(0); st.jSite.fill(0); st.jOn.fill(0); st.thumps = 0; st.jostles = 0; st.crackled = 0; st.restarts = 0;
    // the launch sites' lights: they never go out
    for (let b = 0; b < VOICES; b++) {
      const i = spawn(st, LANTERN), p = 3 * i;
      st.pos[p] = SITES[b]; st.pos[p + 1] = 0.07; st.pos[p + 2] = SITE_Z + 0.35 * Math.sin(b * 2.1);
      st.rad[i] = 0.024; st.bright[i] = 0.85; setCol(st.col, i, L_LANTERN, 0);
    }
  }
  // The night's own generator: 0 to 1, its state kept as a number in the night.
  function rand(st) {
    st.rand = (st.rand + 0x6D2B79F5) >>> 0; let t = st.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // The wind across the lake at time t (units a second, to the right).
  function windAt(t) {
    return WIND[0] + WIND[1] * Math.sin(WIND[2] * t) + WIND[3] * Math.sin(WIND[4] * t + 1);
  }
  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  // A look eased toward its setting, one step: put on it once within a ten-thousandth.
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);

  // One step of the ear: each site's z, the voice's shape and colour, and each site's row.
  function hear(st, how) {
    const voiced = how.mic && how.level > NORM[3], clear = how.mic && how.level > GATE[0] ? 1 : 0;
    st.gate += (clear - st.gate) * (1 - Math.exp(-(clear ? GATE[1] : GATE[2]) * STEP));
    if (!clear) st.gate = settle(st.gate);
    st.voice += (clear - st.voice) * (1 - Math.exp(-(clear ? VOICE_RATE[0] : VOICE_RATE[1]) * STEP));
    if (!clear) st.voice = settle(st.voice);
    const ka = 1 - Math.exp(-NORM[0] * STEP), ks = 1 - Math.exp(-NORM[1] * STEP);
    let mean = 0, avgMean = 0;
    for (let b = 0; b < VOICES; b++) {
      const x = how.bands[b];
      if (voiced) { st.avg[b] += (x - st.avg[b]) * ka; const d = x - st.avg[b]; st.spread[b] += (d * d - st.spread[b]) * ks; }
      st.z[b] = (x - st.avg[b]) / Math.sqrt(st.spread[b] + NORM[2]);
      mean += st.z[b] / VOICES; avgMean += st.avg[b] / VOICES;
    }
    let sq = 0;
    for (let b = 0; b < VOICES; b++) sq += (st.z[b] - mean) * (st.z[b] - mean) / VOICES;
    if (voiced) st.size += (Math.sqrt(sq) - st.size) * (1 - Math.exp(-SHAPE[0] * STEP));
    for (let b = 0; b < VOICES; b++) {
      st.tone[b] = (st.avg[b] - avgMean) / Math.max(avgMean, TONE[1]);
      const want = how.mic ? clamp(st.voice * TONE[0] * st.tone[b] + st.gate * (st.z[b] - mean) / Math.max(st.size, SHAPE[1]) * SHAPE[2], SHAPE[3], SHAPE[4]) : 0;
      st.rows[b] += (want - st.rows[b]) * (1 - Math.exp(-(want > st.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) st.rows[b] = settle(st.rows[b]);
    }
  }
  // The look follows the settings, one step.
  function looks(st, how) {
    const k = 1 - Math.exp(-LOOK_RATE * STEP);
    st.lookCount = toward(st.lookCount, how.count, k); st.lookGravity = toward(st.lookGravity, how.gravity, k); st.lookFade = toward(st.lookFade, how.fade, k);
    st.lookBurst = toward(st.lookBurst, how.burst, k); st.lookDrift = toward(st.lookDrift, how.drift, 1 - Math.exp(-DRIFT_RATE * STEP));
    st.relaunch = typeof how.relaunch === 'number' && Number.isFinite(how.relaunch) ? clamp(how.relaunch, 0, 10) : 0;
  }
  // The look put on the settings as they are (when the scene starts).
  function snapLooks(st, how) {
    st.lookCount = how.count; st.lookGravity = how.gravity; st.lookFade = how.fade; st.lookBurst = how.burst; st.lookDrift = how.drift;
  }
  // One step of the level, the syllables and the wind.
  function levels(st, how) {
    const idleOn = !how.mic && how.idle;
    st.sea = settle(follow(st.sea, how.mic ? how.level : idleOn ? IDLE_SEA[0] : 0, SEA_RATE[0], SEA_RATE[1]));
    st.lift = settle(follow(st.lift, how.mic ? how.flame : idleOn ? IDLE_SEA[1] : 0, LIFT_RATE[0], LIFT_RATE[1]));
    st.gust = follow(st.gust, st.cleared ? 1 + CLEARING[3] : 1, CLEARING[4], CLEARING[4]);
    st.wind = windAt(st.clock) * st.gust;
  }

  // ── Sparks ──────────────────────────────────────────────────────────────────
  const setCol = (arr, i, c, o) => { arr[3 * i] = c[o]; arr[3 * i + 1] = c[o + 1]; arr[3 * i + 2] = c[o + 2]; };
  // A spark of this kind in the lowest free place (its flight to be set by the caller), or -1 when the pool is full.
  function spawn(st, kind) {
    for (let i = st.low; i < SPARKS; i++) {
      if (st.kind[i] !== DEAD) continue;
      st.low = i + 1; if (i >= st.hi) st.hi = i + 1; st.live++;
      st.kind[i] = kind; st.born[i] = st.n; st.age[i] = 0; st.life[i] = 1;
      const p = 3 * i;
      st.pos[p] = 0; st.pos[p + 1] = 0; st.pos[p + 2] = 0; st.vel[p] = 0; st.vel[p + 1] = 0; st.vel[p + 2] = 0;
      st.col[p] = 0; st.col[p + 1] = 0; st.col[p + 2] = 0; st.col2[p] = 0; st.col2[p + 1] = 0; st.col2[p + 2] = 0;
      st.drag[i] = 1; st.fall[i] = 0; st.rad[i] = 0; st.bright[i] = 0; st.change[i] = 0; st.trail[i] = 0; st.tacc[i] = 0; st.tkind[i] = 0; st.flick[i] = 0;
      st.seedf[i] = rand(st); st.burst[i] = -1; st.smoke[i] = 0; st.sacc[i] = 0; st.crack[i] = 0; st.shell[i] = -1; st.shellStr[i] = 0; st.shellFam[i] = 0; st.shellBig[i] = 0;
      return i;
    }
    st.low = SPARKS; st.dropped++;
    return -1;
  }
  // Spark i goes out (a star's burst counts one fewer alive).
  function kill(st, i) {
    if (st.kind[i] === STAR && st.burst[i] >= 0) st.bAlive[st.burst[i]]--;
    st.kind[i] = DEAD; st.live--;
    if (i < st.low) st.low = i;
  }
  // Is there room for a trail spark or glitter?
  const emberRoom = (st) => st.live < SPARKS * EMBER_ROOM;
  // A trail spark from spark i, of trail kind tk (1 gold, 2 silver and flickering, 3 the willow's hanging gold, 4 a palm's, 5 a rocket's tail,
  // 6 its star's own colour, 7 the great willow's rocket).
  function ember(st, i, tk) {
    const j = spawn(st, EMBER);
    if (j < 0) return;
    const E = EMBERS[tk], p = 3 * i, q = 3 * j, u = rand(st) * STEP;
    const vx = st.vel[p], vy = st.vel[p + 1], vz = st.vel[p + 2], keep = E[6], jit = E[7];
    st.pos[q] = st.pos[p] - vx * u; st.pos[q + 1] = st.pos[p + 1] - vy * u; st.pos[q + 2] = st.pos[p + 2] - vz * u;
    st.vel[q] = vx * keep + (rand(st) - 0.5) * 2 * jit; st.vel[q + 1] = vy * keep + (rand(st) - 0.5) * 2 * jit - (tk === 5 ? 0.25 : 0); st.vel[q + 2] = vz * keep + (rand(st) - 0.5) * 2 * jit;
    st.life[j] = (E[0] + E[1] * rand(st)) * st.lookFade; st.rad[j] = E[2] * (0.8 + 0.4 * rand(st)); st.bright[j] = E[3]; st.drag[j] = E[4]; st.fall[j] = E[5];
    if (tk === 2) { setCol(st.col, j, L_SILVER, 0); setCol(st.col2, j, L_SILVER, 0); st.flick[j] = 16 + 8 * rand(st); }
    else if (tk === 3) { setCol(st.col, j, L_GOLD_DIM, 0); setCol(st.col2, j, L_DEEP, 0); if (rand(st) < 0.25) st.flick[j] = 9 + 6 * rand(st); }
    else if (tk === 5) { setCol(st.col, j, L_TAIL, 0); setCol(st.col2, j, L_DEEP, 0); }
    else if (tk === 6) { for (let k = 0; k < 3; k++) { st.col[q + k] = st.col[p + k]; st.col2[q + k] = st.col[p + k] * 0.4; } }
    else if (tk === 7) { setCol(st.col, j, L_GOLD_WHITE, 0); setCol(st.col2, j, L_DEEP, 0); }
    else { setCol(st.col, j, L_GOLD, 0); setCol(st.col2, j, L_DEEP, 0); }
  }
  // Glitter: `count` pops round (x, y, z), each after up to `delay` seconds, of colour c.
  function pops(st, x, y, z, vx, vy, vz, count, spread, delay, c) {
    for (let k = 0; k < count; k++) {
      if (!emberRoom(st)) return;
      const j = spawn(st, POP);
      if (j < 0) return;
      const q = 3 * j;
      st.pos[q] = x + (rand(st) - 0.5) * spread; st.pos[q + 1] = y + (rand(st) - 0.5) * spread; st.pos[q + 2] = z + (rand(st) - 0.5) * spread;
      st.vel[q] = vx * 0.3 + (rand(st) - 0.5) * 0.5; st.vel[q + 1] = vy * 0.3 + (rand(st) - 0.5) * 0.5; st.vel[q + 2] = vz * 0.3 + (rand(st) - 0.5) * 0.4;
      st.age[j] = -rand(st) * delay; st.life[j] = 0.05 + 0.08 * rand(st); st.drag[j] = 3; st.fall[j] = 0.4; st.rad[j] = 0.02 + 0.012 * rand(st); st.bright[j] = 1.3;
      setCol(st.col, j, c, 0);
    }
  }
  // A puff of smoke, in the lowest free place, or none when the pool is full.
  function puff(st, x, y, z, vx, vy, vz, s0, grow, peak, life) {
    for (let j = st.smLow; j < SMOKES; j++) {
      if (st.smOn[j]) continue;
      st.smLow = j + 1; if (j >= st.smHi) st.smHi = j + 1; st.smokes++;
      const q = 3 * j;
      st.smOn[j] = 1; st.smPos[q] = x; st.smPos[q + 1] = Math.max(y, 0.12); st.smPos[q + 2] = z; st.smVel[q] = vx; st.smVel[q + 1] = vy; st.smVel[q + 2] = vz;
      st.smAge[j] = 0; st.smLife[j] = life * (st.stage !== NONE ? FINALE_SMOKE : 1); st.smS0[j] = s0; st.smGrow[j] = grow; st.smPeak[j] = peak; st.smRise[j] = 0.03 + 0.03 * rand(st);
      st.smSeed[j] = rand(st); st.smSpin[j] = (rand(st) - 0.5) * 2 * SMOKE_SPIN; st.smDoom[j] = st.cleared ? st.clock + CLEARING[1] * rand(st) : Infinity;
      return j;
    }
    st.smLow = SMOKES; st.smokeDropped++;
    return -1;
  }
  // A burst's place in the table of bursts (its light), or -1 when all are taken.
  function newBurst(st, x, y, z, c, o, scale, R) {
    for (let k = 0; k < BURSTS; k++) {
      if (st.bOn[k]) continue;
      st.bOn[k] = 1; st.bPos[3 * k] = x; st.bPos[3 * k + 1] = y; st.bPos[3 * k + 2] = z; st.bCol[3 * k] = c[o]; st.bCol[3 * k + 1] = c[o + 1]; st.bCol[3 * k + 2] = c[o + 2];
      st.bScale[k] = scale; st.bR[k] = R; st.bBorn[k] = st.clock; st.bN0[k] = 0; st.bAlive[k] = 0; st.bLight[k] = 0; st.bursts++;
      return k;
    }
    st.burstsLost++;
    return -1;
  }

  // ── Shells ──────────────────────────────────────────────────────────────────
  // A kind of shell for site b at strength str, drawn by the site's weights.
  function pickKind(st, b, str) {
    const w = TYPE_W[b];
    let sum = 0;
    for (let t = 0; t < w.length; t++) sum += (t === WILLOW || t === PALM) && str < WEAK[0] ? w[t] * WEAK[1] : w[t];
    let r = rand(st) * sum;
    for (let t = 0; t < w.length; t++) { r -= (t === WILLOW || t === PALM) && str < WEAK[0] ? w[t] * WEAK[1] : w[t]; if (r <= 0 && w[t] > 0) return t; }
    for (let t = w.length - 1; t >= 0; t--) if (w[t] > 0) return t;
    return PEONY;
  }
  // A shell's radius: its kind's at its strength (the great willow's its own).
  function shellR(kind, str, big) {
    return big ? BIG[0] : (SHELLS[kind][0] + SHELLS[kind][1] * str) * R_SCALE;
  }
  // A shell goes up from site b: a voice's (mode 0), the barrage's (1) or the great willow (2). A mine bursts on the water at once.
  // Returns the rocket, or -1 (a mine, or no room).
  function launch(st, b, str, kind, mode) {
    const big = mode === 2, fam = big ? 2 : b;
    const x = big ? 0 : SITES[b] + (rand(st) - 0.5) * SITE_JIT[0], z = SITE_Z + (rand(st) - 0.5) * SITE_JIT[1];
    st.launches++; st.byBand[b]++; st.byKind[kind]++;
    if (kind === MINE) { burstShell(st, MINE, str, fam, 0, x, 0.12, z, 0, 0, 0); return -1; }
    const R = shellR(kind, str, big), want = mode === 0 ? APEX[0] + APEX[1] * str + APEX[2] * rand(st) : mode === 1 ? FIN_APEX[0] + FIN_APEX[1] * rand(st) : Infinity;
    const apex = Math.max(APEX_LEAST, Math.min(want, ceilAt(x, z) - REACH * R));
    const gr = RISE[mode], T = Math.sqrt(2 * apex / gr), v0 = gr * T;
    const i = spawn(st, ROCKET);
    if (i < 0) return -1;
    const p = 3 * i;
    st.pos[p] = x; st.pos[p + 1] = 0.05; st.pos[p + 2] = z;
    st.vel[p] = (rand(st) - 0.5) * 0.3 - x * 0.006; st.vel[p + 1] = v0; st.vel[p + 2] = (rand(st) - 0.5) * 0.12;
    st.life[i] = T; st.fall[i] = gr; st.change[i] = v0; st.rad[i] = big ? 0.042 : 0.03; st.bright[i] = 1;
    st.trail[i] = big ? 150 : 65; st.tkind[i] = big ? 7 : 5; st.smoke[i] = ROCKET_SMOKE[big ? 1 : 0];
    st.shell[i] = kind; st.shellStr[i] = str; st.shellFam[i] = fam; st.shellBig[i] = big ? 1 : 0;
    return i;
  }
  // The stars of a burst are set from these (one object, filled again for each burst).
  const O = { k: 0, gm: 0, r: 0, br: 0, c: null, co: 0, c2: null, c2o: 0, change: 0, life: 0, lifeJ: 0, trail: 0, tk: 0, smoke: 0, flick: 0, crack: 0, burst: -1 };
  function star(st, x, y, z, vx, vy, vz) {
    const j = spawn(st, STAR);
    if (j < 0) return;
    const q = 3 * j;
    st.pos[q] = x; st.pos[q + 1] = y; st.pos[q + 2] = z; st.vel[q] = vx; st.vel[q + 1] = vy; st.vel[q + 2] = vz;
    st.life[j] = O.life * (1 - O.lifeJ / 2 + O.lifeJ * rand(st)); st.drag[j] = O.k; st.fall[j] = O.gm; st.rad[j] = O.r * 1.2 * (0.85 + 0.3 * rand(st)); st.bright[j] = O.br;
    setCol(st.col, j, O.c, O.co);
    if (O.c2) { setCol(st.col2, j, O.c2, O.c2o); st.change[j] = O.change; }
    st.trail[j] = O.trail * (0.8 + 0.4 * rand(st)); st.tkind[j] = O.tk; st.tacc[j] = rand(st); st.smoke[j] = O.smoke; st.sacc[j] = rand(st);
    st.flick[j] = O.flick ? O.flick * (0.8 + 0.4 * rand(st)) : 0; st.crack[j] = O.crack;
    st.burst[j] = O.burst;
    if (O.burst >= 0) { st.bN0[O.burst]++; st.bAlive[O.burst]++; }
  }
  // Directions spread evenly over a sphere (a spiral, turned and tipped at random), with a little jitter: direction k of n into DIR.
  const DIR = new Float64Array(3);
  function sphereDir(k, n, rot, tilt, jitter, st) {
    const y = 1 - 2 * (k + 0.5) / n, r = Math.sqrt(Math.max(0, 1 - y * y)), ph = k * Math.PI * (3 - Math.sqrt(5)) + rot;
    let dx = r * Math.cos(ph) + (rand(st) - 0.5) * jitter, dy = y + (rand(st) - 0.5) * jitter, dz = r * Math.sin(ph) + (rand(st) - 0.5) * jitter;
    const ct = Math.cos(tilt), stt = Math.sin(tilt), ty = dy * ct - dz * stt, tz = dy * stt + dz * ct; dy = ty; dz = tz;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    DIR[0] = dx / l; DIR[1] = dy / l; DIR[2] = dz / l;
    return DIR;
  }
  // A shell bursts at (x, y, z), moving (vx, vy, vz): its stars, its flash and its ball of smoke.
  function burstShell(st, kind, str, fam, big, x, y, z, vx, vy, vz) {
    const S = SHELLS[kind], fo = 6 * fam;
    let R = shellR(kind, str, big), count = (S[2] + S[3] * str) * st.lookCount, cloud = S[10], speedJ = SPEED_J, lightC = FAM_L, lightO = fo;
    O.k = S[4]; O.gm = S[5]; O.life = S[6]; O.lifeJ = S[7]; O.r = S[8]; O.br = S[9]; O.c = FAM_L; O.co = fo; O.c2 = null; O.c2o = 0; O.change = 0;
    O.trail = 0; O.tk = 0; O.smoke = 0; O.flick = 0; O.crack = 0;
    if (kind === PEONY) { if (rand(st) < CHANGE[0]) { O.c2 = FAM_L; O.c2o = fo + 3; O.change = CHANGE[1] + CHANGE[2] * rand(st); } }
    else if (kind === CHRYS) { O.trail = TRAILS[0]; const r = rand(st); O.tk = r < 0.45 ? 1 : r < 0.725 ? 2 : 6; O.smoke = STAR_SMOKE[0]; }
    else if (kind === WILLOW) { O.c = L_GOLD; O.co = 0; O.trail = TRAILS[1]; O.tk = 3; O.smoke = STAR_SMOKE[1]; lightC = L_GOLD; lightO = 0; }
    else if (kind === PALM) { if (rand(st) < 0.55) { O.c = L_GOLD; O.co = 0; lightC = L_GOLD; lightO = 0; } O.trail = TRAILS[2]; O.tk = 4; O.smoke = STAR_SMOKE[2]; speedJ = 0.1; }
    else if (kind === RING) { speedJ = RING_J; if (rand(st) < CHANGE[3]) { O.c2 = FAM_L; O.c2o = fo + 3; O.change = CHANGE[4]; } }
    else if (kind === CRACKLE) { O.crack = 1; if (rand(st) < 0.5) { O.c = L_GOLD_WHITE; O.co = 0; lightC = L_GOLD_WHITE; lightO = 0; } }
    else if (kind === STROBE) { O.flick = STROBE_HZ; }
    else if (kind === MINE) { O.trail = TRAILS[3]; O.tk = 6; }
    if (big) { R = BIG[0]; count = BIG[1] * st.lookCount; O.k = BIG[2]; O.gm = BIG[3]; O.life = BIG[4]; O.lifeJ = BIG[5]; O.r = BIG[6]; O.br = BIG[7]; O.c = L_GOLD; O.co = 0; O.trail = TRAILS[1] * 0.55; O.tk = 3; O.smoke = 0.22; O.flick = 0; O.c2 = null; cloud = BIG[8]; lightC = L_GOLD; lightO = 0; }
    let n = Math.max(LEAST_STARS, Math.round(count));
    let inner = (kind === PEONY || kind === CHRYS) && !big && rand(st) < PISTIL[0] ? Math.round(n * PISTIL[1]) : 0;
    // When the pool is short, the burst has what is free (keeping some for the rockets), its stars and its inner ball alike.
    const free = SPARKS - st.live - STAR_KEEP;
    if (n + inner > free) { const share = Math.max(0, free) / (n + inner); n = Math.floor(n * share); inner = Math.floor(inner * share); }
    const id = newBurst(st, x, y, z, lightC, lightO, R * (kind === MINE ? 0.6 : 1) * (big ? 1.4 : 1), R * 0.8);
    O.burst = id;
    if (big) st.willowBurst = id < 0 ? -2 : id;
    const v0 = R * O.k, bvx = vx * INHERIT, bvy = vy * INHERIT, bvz = vz * INHERIT;
    if (kind === RING) {
      // a ring in a plane turned mostly toward the camera, so it reads as a ring
      const nx = (rand(st) - 0.5) * 1.1, ny = (rand(st) - 0.5) * 1.1, nl = Math.sqrt(nx * nx + ny * ny + 1), Nx = nx / nl, Ny = ny / nl, Nz = 1 / nl;
      const al = Math.sqrt(Ny * Ny + Nx * Nx) || 1, Ax = Ny / al, Ay = -Nx / al;
      const Bx = -Nz * Ay, By = Nz * Ax, Bz = Nx * Ay - Ny * Ax, ph = rand(st) * TAU;
      for (let q = 0; q < n; q++) { const a = ph + q / n * TAU, c = Math.cos(a), s = Math.sin(a), sp = v0 * (1 + (rand(st) - 0.5) * 2 * speedJ); star(st, x, y, z, (Ax * c + Bx * s) * sp + bvx, (Ay * c + By * s) * sp + bvy, (Bz * s) * sp + bvz); }
    } else if (kind === PALM) {
      const ph = rand(st) * TAU;
      for (let q = 0; q < n; q++) { const a = ph + q / n * TAU, el = 0.25 + 0.7 * rand(st), sp = v0 * (1 + (rand(st) - 0.5) * 2 * speedJ); star(st, x, y, z, Math.cos(a) * Math.cos(el) * sp + bvx, Math.sin(el) * sp + bvy, Math.sin(a) * Math.cos(el) * 0.6 * sp + bvz); }
    } else if (kind === MINE) {
      for (let q = 0; q < n; q++) { const a = rand(st) * TAU, sp0 = 0.45 * Math.sqrt(rand(st)), sp = v0 * (1 + (rand(st) - 0.5) * 2 * speedJ); star(st, x, y, z, Math.sin(sp0) * Math.cos(a) * sp, Math.cos(sp0) * sp, Math.sin(sp0) * Math.sin(a) * 0.6 * sp); }
    } else {
      const rot = rand(st) * TAU, tilt = (rand(st) - 0.5) * 0.6, wx = big ? BIG[9] : 1, wz = big ? BIG[10] : 1;
      for (let q = 0; q < n; q++) { const d = sphereDir(q, n, rot, tilt, 0.12, st), sp = v0 * (1 + (rand(st) - 0.5) * 2 * speedJ); star(st, x, y, z, d[0] * sp * wx + bvx, d[1] * sp + bvy, d[2] * sp * wz + bvz); }
      if (inner > 0) {
        // the inner ball: the second colour, no trails, no smoke
        O.c = FAM_L; O.co = fo + 3; O.c2 = null; O.change = 0; O.trail = 0; O.smoke = 0;
        const rot2 = rand(st) * TAU, tilt2 = (rand(st) - 0.5) * 0.6;
        for (let q = 0; q < inner; q++) { const d = sphereDir(q, inner, rot2, tilt2, 0.15, st), sp = R * PISTIL[2] * O.k * (1 + (rand(st) - 0.5) * speedJ); star(st, x, y, z, d[0] * sp + bvx, d[1] * sp + bvy, d[2] * sp + bvz); }
      }
    }
    // the flash
    const f = spawn(st, FLASH);
    if (f >= 0) {
      const q = 3 * f; st.pos[q] = x; st.pos[q + 1] = y; st.pos[q + 2] = z;
      st.life[f] = big ? 0.26 : 0.13; st.rad[f] = (0.28 + 0.16 * R) * (kind === MINE ? 0.6 : 1); st.bright[f] = big ? 2.2 : 1.6; st.drag[f] = 1;
      for (let k = 0; k < 3; k++) st.col[q + k] = 0.5 * lightC[lightO + k] + 0.5;
    }
    // the smoke the shell leaves: a ball that spreads and slows
    const puffs = Math.round((5 + 5 * R) * cloud);
    for (let q = 0; q < puffs; q++) {
      const d = sphereDir(q, puffs, rand(st) * TAU, 0, 2, st), sp = v0 * (0.1 + 0.2 * rand(st));
      puff(st, x + d[0] * 0.1, y + d[1] * 0.1, z + d[2] * 0.1, d[0] * sp, d[1] * sp, d[2] * sp * 0.6, 0.32 + 0.12 * R, 0.1 + 0.06 * rand(st), 0.05 + 0.03 * rand(st), 6 + 4 * rand(st));
    }
  }

  // ── How a spark burns ───────────────────────────────────────────────────────
  // How bright star i is `a` seconds into its burn (its fade, its strobe, the willow's glitter as it dies).
  function starBright(st, i, a) {
    const t = st.life[i] > 0 ? a / st.life[i] : 1;
    let b = st.bright[i] * (st.tkind[i] === 3 ? Math.pow(Math.max(0, 1 - t), 0.55) * sstep(0, 0.02, t) : (1 - sstep(0.68, 1, t)) * Math.min(1, a / 0.05));
    if (st.flick[i] > 0) b *= ((st.seedf[i] * 7.1 + a * st.flick[i]) % 1) < STROBE_ON ? 1 : 0.1;
    if (st.tkind[i] === 3 && t > 0.6 && hash01(st.seedf[i], Math.floor(a * 13)) > 0.55) b *= 1.6;
    return b;
  }
  // What spark i looks like `a` seconds into its life, into LK: its radius, the solid dot's opacity, its glow, its heat (the white core),
  // its streak (seconds of its flight), its glow's size (in its radii) and its colour.
  const LK = new Float64Array(9);
  function lookOf(st, i, a, clockNow) {
    const kd = st.kind[i], life = st.life[i], t = life > 0 ? Math.min(1, a / life) : 1, p = 3 * i;
    let r = st.rad[i], solid = 0, glow = 0, heat = 0, streak = 0, halo = 4.5, b = 0;
    let cr = st.col[p], cg = st.col[p + 1], cb = st.col[p + 2];
    if (kd === ROCKET) {
      b = 0.85 + 0.15 * Math.sin(a * 60 + st.seedf[i] * 20);
      solid = 0.95 * b; glow = 1.1 * b; heat = 0.9; streak = 0.06; cr = L_GOLD[0]; cg = L_GOLD[1]; cb = L_GOLD[2];
    } else if (kd === STAR) {
      b = starBright(st, i, a);
      const ch = st.change[i];
      if (ch > 0) { const w = sstep(ch, ch + 0.07, t); cr += (st.col2[p] - cr) * w; cg += (st.col2[p + 1] - cg) * w; cb += (st.col2[p + 2] - cb) * w; }
      // (a willow's star grows its tail over its first second, and no streak is longer than STREAK_MOST before Trail fade)
      const willow = st.tkind[i] === 3, sp = Math.sqrt(st.vel[p] * st.vel[p] + st.vel[p + 1] * st.vel[p + 1] + st.vel[p + 2] * st.vel[p + 2]);
      streak = willow ? STREAK + (WILLOW_TAIL[0] - STREAK) * sstep(0, WILLOW_TAIL[2], a) : STREAK;
      if (sp * streak > STREAK_MOST) streak = STREAK_MOST / sp;
      solid = Math.min(1, 1.1 * b); glow = 0.5 * b; heat = 0.35 * Math.min(1, b); r *= (0.55 + 0.45 * Math.min(1, b)) * (willow ? WILLOW_TAIL[1] : 1); streak *= st.lookFade; halo = 2.3;
    } else if (kd === EMBER) {
      b = st.bright[i] * Math.pow(1 - t, 1.4) * Math.min(1, a / 0.03);
      if (st.flick[i] > 0) b *= ((st.seedf[i] * 5.3 + a * st.flick[i]) % 1) < 0.5 ? 1.3 : 0.2;
      const w = Math.pow(t, 0.8);
      cr += (st.col2[p] - cr) * w; cg += (st.col2[p + 1] - cg) * w; cb += (st.col2[p + 2] - cb) * w;
      solid = Math.min(1, 0.9 * b); glow = 0.45 * b; heat = 0.3 * b * (1 - t); r *= 1 - 0.35 * t; streak = 0.02 * st.lookFade; halo = 2.6;
    } else if (kd === FLASH) {
      b = st.bright[i] * (1 - t) * (1 - t); glow = b; r *= 0.7 + 0.3 * t; halo = 1;
    } else if (kd === POP || kd === SPLASH) {
      b = st.bright[i] * (1 - t * t); solid = Math.min(1, b); glow = 1.1 * b; heat = 1; halo = 4;
    } else if (kd === LANTERN) {
      b = st.bright[i] * (0.9 + 0.1 * Math.sin(clockNow * 2.3 + st.seedf[i] * 9));
      solid = 0.9; glow = 0.4 * b; heat = 0.35; halo = 3.5;
    }
    LK[0] = r; LK[1] = solid; LK[2] = glow; LK[3] = heat; LK[4] = streak; LK[5] = halo; LK[6] = cr; LK[7] = cg; LK[8] = cb;
    return LK;
  }

  // ── The flight ──────────────────────────────────────────────────────────────
  // One step of every spark: a rocket rises (slowing) and bursts; every other spark slows by drag toward the wind and falls by gravity
  // (worked out exactly over the step), trails sparks and smoke, and goes out at the end of its life; a star that reaches the water glints.
  function stepSparks(st) {
    const g = GRAV * st.lookGravity, wx = st.wind * WIND_PUSH, n0 = st.hi;
    let inFlight = 0;
    for (let i = 0; i < n0; i++) {
      const kd = st.kind[i];
      if (kd === DEAD || kd === LANTERN || st.born[i] === st.n) continue;
      const age = (st.age[i] += STEP), p = 3 * i;
      if (age < 0) continue;
      if (kd === ROCKET) {
        st.vel[p + 1] -= st.fall[i] * STEP;
        st.pos[p] += st.vel[p] * STEP; st.pos[p + 1] += st.vel[p + 1] * STEP; st.pos[p + 2] += st.vel[p + 2] * STEP;
        if (st.vel[p + 1] <= 0.1 * st.change[i] || age >= st.life[i]) {
          const kind = st.shell[i], str = st.shellStr[i], fam = st.shellFam[i], big = st.shellBig[i];
          const x = st.pos[p], y = st.pos[p + 1], z = st.pos[p + 2], vx = st.vel[p], vy = st.vel[p + 1], vz = st.vel[p + 2];
          kill(st, i);
          burstShell(st, kind, str, fam, big, x, y, z, vx, vy, vz);
          continue;
        }
        inFlight++;
        // its tail of sparks and its trail of smoke
        st.tacc[i] += st.trail[i] * STEP;
        while (st.tacc[i] >= 1) { st.tacc[i] -= 1; if (emberRoom(st)) ember(st, i, st.tkind[i]); }
        st.sacc[i] += st.smoke[i] * STEP;
        while (st.sacc[i] >= 1) { st.sacc[i] -= 1; if (st.smokes < SMOKES * TRAIL_SMOKE_ROOM) puff(st, st.pos[p] + (rand(st) - 0.5) * 0.04, st.pos[p + 1] - rand(st) * st.vel[p + 1] * STEP, st.pos[p + 2], (rand(st) - 0.5) * 0.1, -0.05, 0, 0.07 + 0.04 * rand(st), 0.09, 0.12 + 0.05 * rand(st), 2.6 + 1.8 * rand(st)); }
        continue;
      }
      // drag toward the wind's push and gravity's fall, exactly over the step
      const k = st.drag[i], e = Math.exp(-k * STEP), m = (1 - e) / k, ty = -g * st.fall[i] / k;
      let v = st.vel[p]; st.pos[p] += wx * STEP + (v - wx) * m; st.vel[p] = wx + (v - wx) * e;
      v = st.vel[p + 1]; st.pos[p + 1] += ty * STEP + (v - ty) * m; st.vel[p + 1] = ty + (v - ty) * e;
      v = st.vel[p + 2]; st.pos[p + 2] += v * m; st.vel[p + 2] = v * e;
      const t = age / st.life[i];
      if (kd === STAR) {
        if (t >= 1) {
          if (st.crack[i]) pops(st, st.pos[p], st.pos[p + 1], st.pos[p + 2], st.vel[p], st.vel[p + 1], st.vel[p + 2], POPS[0] + Math.floor(POPS[1] * rand(st)), POPS[2], POPS[3], L_GOLD_WHITE);
          kill(st, i); continue;
        }
        const b = starBright(st, i, age);
        if (st.pos[p + 1] <= WATER_Y) {
          if (b > GLINT[0] && emberRoom(st)) { const j = spawn(st, SPLASH); if (j >= 0) { const q = 3 * j; st.pos[q] = st.pos[p]; st.pos[q + 1] = 0.02; st.pos[q + 2] = st.pos[p + 2]; st.vel[q + 1] = 0.15; st.life[j] = GLINT[1] + GLINT[2] * rand(st); st.drag[j] = 2; st.fall[j] = 0.2; st.rad[j] = 0.026; st.bright[j] = Math.min(1.3, 0.7 + b); setCol(st.col, j, L_GOLD_WHITE, 0); } }
          kill(st, i); continue;
        }
        if (st.trail[i] > 0) { st.tacc[i] += st.trail[i] * STEP * clamp(b * 1.4, 0, 1); while (st.tacc[i] >= 1) { st.tacc[i] -= 1; if (emberRoom(st)) ember(st, i, st.tkind[i]); } }
        if (st.smoke[i] > 0) { st.sacc[i] += st.smoke[i] * STEP; if (st.sacc[i] >= 1) { st.sacc[i] -= 1; puff(st, st.pos[p], st.pos[p + 1], st.pos[p + 2], st.vel[p] * 0.08, st.vel[p + 1] * 0.08, st.vel[p + 2] * 0.08, 0.2 + 0.1 * rand(st), 0.12, 0.04 + 0.02 * rand(st), 3.5 + 2.5 * rand(st)); } }
      } else if (kd === EMBER) {
        if (t >= 1 || st.pos[p + 1] <= 0.02) kill(st, i);
      } else if (t >= 1) kill(st, i);
    }
    st.inFlight = inFlight;
    while (st.hi > 0 && st.kind[st.hi - 1] === DEAD) st.hi--;
  }
  // One step of the smoke: each puff takes the wind's speed and rises a little, grows, and goes at the end of its life (or as it clears).
  function stepSmoke(st) {
    const e = Math.exp(-SMOKE_DRAG * STEP), wind = st.wind;
    for (let j = 0; j < st.smHi; j++) {
      if (!st.smOn[j]) continue;
      const age = (st.smAge[j] += STEP);
      if (age >= st.smLife[j] || st.clock >= st.smDoom[j] + CLEARING[2]) { st.smOn[j] = 0; st.smokes--; if (j < st.smLow) st.smLow = j; continue; }
      const q = 3 * j;
      st.smVel[q] = wind + (st.smVel[q] - wind) * e; st.smVel[q + 1] = st.smRise[j] + (st.smVel[q + 1] - st.smRise[j]) * e; st.smVel[q + 2] *= e;
      st.smPos[q] += st.smVel[q] * STEP; st.smPos[q + 1] = Math.max(0.12, st.smPos[q + 1] + st.smVel[q + 1] * STEP); st.smPos[q + 2] += st.smVel[q + 2] * STEP;
    }
    while (st.smHi > 0 && !st.smOn[st.smHi - 1]) st.smHi--;
  }
  // A puff's size and opacity `a` seconds into its life, at `clock`, into SM.
  const SM = new Float64Array(3);
  function puffLook(st, j, a, clock) {
    const life = st.smLife[j];
    SM[0] = st.smS0[j] + st.smGrow[j] * a / (1 + 0.12 * a);
    const doom = st.smDoom[j];   // (Infinity while the puff is not cleared away)
    SM[1] = st.smPeak[j] * sstep(0, SMOKE_IN, a) * (1 - sstep(SMOKE_OUT * life, life, a)) * (doom === Infinity ? 1 : 1 - sstep(doom, doom + CLEARING[2], clock));
    SM[2] = SMOKE_WEAR * sstep(SMOKE_OUT * life, life, a);
    return SM;
  }
  // One step of the bursts' light: a flash, then a glow as long as its stars burn; a burst whose stars are all out is let go after a second.
  function stepBursts(st) {
    for (let k = 0; k < BURSTS; k++) {
      if (!st.bOn[k]) continue;
      const age = st.clock - st.bBorn[k];
      st.bLight[k] = burstLight(st, k, age);
      if (st.bAlive[k] <= 0 && age > 1) { st.bOn[k] = 0; st.bursts--; if (st.willowBurst === k) st.willowBurst = -2; }
    }
    stepLights(st);
  }
  // The bursts' lights: the LIGHTS[0] brightest bursts each hold one of the NL lights, and keep it (one holding a light ranks as LIGHTS[1]
  // times as bright, so two near-equals do not swap back and forth). A light whose burst is no longer among them fades out over LIGHTS[2]
  // steps before another burst may take it, and a burst taking a free light fades in over as long. A burst among them the very step it
  // bursts has its light at full at once (its flash is new light anyway): it takes a free light, or if none is free the fading light that
  // is giving the least, which goes out then; any other waits for a free one. A burst's light ends the step its last star dies: its light
  // follows how many of its stars are left, not how bright they are, so it is still lit a little then, and goes out in that one frame.
  function stepLights(st) {
    const held = st.lHeld, rank = st.lRank;
    held.fill(-1); rank.fill(-1);
    for (let n = 0; n < NL; n++) {
      const k = st.lK[n];
      if (k < 0) continue;
      if (!st.bOn[k] || st.bBorn[k] !== st.lBorn[n]) { st.lK[n] = -1; st.lStep[n] = 0; continue; }
      held[k] = n;
    }
    for (let m = 0; m < LIGHTS[0]; m++) {
      let best = -1, most = 0.01;
      for (let k = 0; k < BURSTS; k++) {
        if (!st.bOn[k]) continue;
        let taken = false; for (let q = 0; q < m; q++) if (rank[q] === k) taken = true;
        if (taken) continue;
        const l = st.bLight[k] * (held[k] >= 0 ? LIGHTS[1] : 1);
        if (l > most) { most = l; best = k; }
      }
      if (best < 0) break;
      rank[m] = best;
    }
    for (let n = 0; n < NL; n++) {
      const k = st.lK[n];
      if (k < 0) continue;
      let wanted = false; for (let q = 0; q < LIGHTS[0]; q++) if (rank[q] === k) wanted = true;
      if (wanted) { if (st.lStep[n] < LIGHTS[2]) st.lStep[n]++; }
      else if (--st.lStep[n] === 0) { st.lK[n] = -1; held[k] = -1; }
    }
    // the newborns first, then the others
    for (let born = 1; born >= 0; born--) {
      for (let q = 0; q < LIGHTS[0]; q++) {
        const k = rank[q];
        if (k < 0 || held[k] >= 0 || (st.bBorn[k] === st.clock ? 1 : 0) !== born) continue;
        let n = 0; while (n < NL && st.lK[n] >= 0) n++;
        if (n === NL && born) {
          // none free: the fading light giving the least (there is always one: at most five of the six hold a light)
          let least = Infinity;
          for (let m = 0; m < NL; m++) {
            const j = st.lK[m];
            let wanted = false; for (let r = 0; r < LIGHTS[0]; r++) if (rank[r] === j) wanted = true;
            if (!wanted && st.bLight[j] * st.lStep[m] < least) { least = st.bLight[j] * st.lStep[m]; n = m; }
          }
          if (n < NL) held[st.lK[n]] = -1;
        }
        if (n === NL) continue;   // no light is free: it waits for one
        st.lK[n] = k; st.lBorn[n] = st.bBorn[k]; st.lStep[n] = born ? LIGHTS[2] : 1; held[k] = n;
      }
    }
  }
  function burstLight(st, k, age) {
    const share = st.bN0[k] > 0 ? Math.max(0, st.bAlive[k]) / st.bN0[k] : 0;
    return st.bScale[k] * (LIGHT[0] * Math.exp(-age / LIGHT[1]) + LIGHT[2] * Math.pow(share, LIGHT[3]) * sstep(0, LIGHT[4], age));
  }

  // ── The voice launches the display ──────────────────────────────────────────
  function launcher(st, how) {
    const voiced = how.mic && st.gate > LAUNCH_GATE && how.level > GATE[0];
    const kc = Math.exp(-CHARGE[3] * STEP), ku = Math.exp(-STEP / USE[1]);
    // (fairness: a ready site that has fired more than its share lately, without FAIR more charge for each launch over, is held back: it
    // gives way to any ready site that is not, and when every ready site is held back the one of them that would go first goes all the
    // same, so no shell is thrown away and a band that comes and goes while the others hold steady, as music's chords or a beeping tone
    // do, still has its shells)
    let mean = 0; for (let b = 0; b < VOICES; b++) mean += st.used[b] / VOICES;
    for (let b = 0; b < VOICES; b++) {
      if (voiced) st.charge[b] = Math.min(CHARGE_MOST, st.charge[b] + (CHARGE[1] * Math.max(0, st.z[b] - CHARGE[0]) * Math.max(0, 1 + CHARGE[2] * st.rows[b]) + (st.clock - st.last[b] > CHARGE_WAIT[0] ? CHARGE_WAIT[1] * st.sea : 0)) * STEP);
      else st.charge[b] *= kc;
      st.used[b] *= ku;
    }
    if (st.stage !== NONE) { st.tokens = 0; return; }
    if (!how.mic) { st.tokens = Math.min(1, st.tokens + RATE[0] * st.lookBurst * STEP); return; }
    const sea = st.sea, rate = st.lookBurst * (RATE[0] + RATE[1] * Math.pow(sea, RATE[2]) + RATE[3] * st.lift * sea);
    st.tokens = Math.min(Math.max(1, CAP[0] + CAP[1] * sea), st.tokens + rate * STEP);
    if (!voiced) return;
    for (let tries = 0; tries < 2 && st.tokens >= 1 && st.inFlight < IN_FLIGHT; tries++) {
      let best = -1, bestScore = 0, held = -1, heldScore = 0;
      for (let b = 0; b < VOICES; b++) {
        if (st.charge[b] < 1 || st.clock - st.last[b] < BAND_GAP) continue;
        const score = st.charge[b] / (1 + USE[0] * st.used[b]);
        if (st.charge[b] < 1 + FAIR * Math.max(0, st.used[b] - mean)) { if (held < 0 || score > heldScore) { held = b; heldScore = score; } continue; }
        if (best < 0 || score > bestScore) { best = b; bestScore = score; }
      }
      if (best < 0) best = held;   // every ready site held back: the one that would go first goes all the same (fairness never throws a shell away)
      if (best < 0) return;
      const b = best, str = clamp(STR[0] + STR[1] * sea + STR[2] * Math.max(0, st.rows[b]) + STR[3] * st.lift, STR[4], STR[5]);
      launch(st, b, str, pickKind(st, b, str), 0);
      st.last[b] = st.clock; st.used[b] += 1; st.tokens -= 1; st.inFlight++; st.charge[b] = -0.3 * rand(st);
    }
  }
  // With the mic off and Idle animation on, a shell now and then; in silence, now and then a glitter of sparks hangs in the sky a moment.
  function quiet(st, how) {
    const t = st.clock;
    if (!how.mic && how.idle && st.stage === NONE && t >= st.nextIdle) {
      const b = Math.floor(rand(st) * VOICES), str = 0.4 + 0.35 * rand(st);
      launch(st, b, str, pickKind(st, b, str), 0); st.nextIdle = t + IDLE_EVERY[0] + IDLE_EVERY[1] * rand(st);
    }
    if (how.mic && st.stage === NONE && st.sea < TWINKLE_QUIET && st.inFlight === 0 && t >= st.nextTwinkle) {
      pops(st, -7 + 14 * rand(st), 2.6 + 1.8 * rand(st), SITE_Z + (rand(st) - 0.5) * 2, 0, -0.3, 0, 9 + Math.floor(5 * rand(st)), 0.5, 0.7, L_GOLD_WHITE);
      st.nextTwinkle = t + TWINKLE_EVERY[0] + TWINKLE_EVERY[1] * rand(st); st.twinkles++;
    } else if (st.sea >= TWINKLE_QUIET) st.nextTwinkle = Math.max(st.nextTwinkle, t + 3);
  }

  // ── The finale ──────────────────────────────────────────────────────────────
  // A peak (a thump): while a finale is on, or until the voice has been answered again for FINALE_REST, it only adds crackles; any other peak
  // is the finale: the barrage across the whole shore with its mines, then the great willow. What is in the air finishes its flight. Says
  // whether it was a finale.
  function finale(st) {
    st.thumps++;
    if (st.stage !== NONE || st.clock < st.restUntil) { jostle(st); return false; }
    st.finales++;
    st.stage = BARRAGE; st.shatterAt = st.clock; st.willowAt = -Infinity; st.willowBurst = -1; st.finaleDoneAt = -Infinity; st.resumeAt = -Infinity; st.cleared = false;
    st.tokens = 0;
    for (let k = 0; k < FIN_N; k++) { st.fAt[k] = st.clock + FIN_AT[k] + (FIN_KIND[k] === MINE || k === FIN_N - 1 ? 0 : FIN_JIT * rand(st)); st.fDone[k] = 0; }
    st.jOn.fill(0);
    return true;
  }
  // finale()'s, for a peak while a finale is on or in its rest: it adds crackles (when there is room for them). It never holds the voice off longer.
  function jostle(st) {
    st.jostles++;
    for (let n = 0; n < JOSTLE_ADD[0]; n++) {
      let slot = -1;
      for (let k = 0; k < JOSTLES; k++) if (!st.jOn[k]) { slot = k; break; }
      if (slot < 0) return;
      st.jOn[slot] = 1; st.jAt[slot] = st.clock + JOSTLE_ADD[1] + n * JOSTLE_ADD[2]; st.jSite[slot] = Math.floor(rand(st) * VOICES);
    }
  }
  // The page stopped drawing for a while: the ear keeps what it has learnt; if the shatter machine started again (`reset`), that is counted.
  function heedGap(st, reset) {
    if (reset) st.restarts++;
  }
  // The crackles a peak has added go up when they are due, while the finale is on or the rest lasts; one not up by the rest's end is let go
  // (a peak's crackles belong to the finale and its rest, and to nothing else).
  function jostleStep(st) {
    const held = st.stage !== NONE || st.clock < st.restUntil;
    for (let k = 0; k < JOSTLES; k++) {
      if (!st.jOn[k] || st.clock < st.jAt[k]) continue;
      st.jOn[k] = 0;
      if (held) { launch(st, st.jSite[k], JOSTLE_ADD[3], CRACKLE, 1); st.crackled++; }
    }
  }
  // The shatter machine (helix.js) hears the peaks, by DNA's rule: the raw input at or over the threshold with the mic on, one each 0.6 s at
  // most. Its pieces are never let come home (no calm wait is long enough), so after its first shatter every peak it hears is a 'jostle':
  // whether it is in pieces or whole decides nothing here, and each peak it hears is finale()'s. Its own mic-open rule (no peak heard until
  // the mic has been on 0.4 s) holds only while it is whole, so it is kept here: until the mic has been on MIC_REARM since it last came on
  // (or since this machine was made, as at page load), the machine is shown no peak. A pop as the mic opens (a device switch, a capture
  // retry) starts nothing and adds nothing, after a finale as before the first, and does not hold off a thump that follows it. (How long
  // the mic has been on is the ear's, kept for each machine, not the night's.) The machine starts again, whole, if the page stopped
  // drawing for a second while it was in pieces (counted). Says what the machine said.
  const micOnFor = new WeakMap();
  function heedMachine(st, machine, ask) {
    ask.reconnectS = Infinity;
    const on = ask.live ? (micOnFor.get(machine) || 0) + ask.dt : 0;
    micOnFor.set(machine, on);
    const peak = ask.peak;
    if (on < MIC_REARM) ask.peak = 0;
    const event = machine.step(ask);
    ask.peak = peak;
    if (event === 'shatter' || event === 'jostle') finale(st);
    else if (event === 'reset') heedGap(st, true);
    return event;
  }
  // One step of the finale: what is due goes up; the willow, once it has burst, is watched until it is over; the smoke clears; CLEAR_S
  // after the willow is done and Relaunch seconds more, the voice is answered again.
  function finaleStep(st) {
    if (st.stage === NONE) return;
    const t = st.clock;
    for (let k = 0; k < FIN_N; k++) {
      if (st.fDone[k] || t < st.fAt[k]) continue;
      st.fDone[k] = 1;
      const kind = FIN_KIND[k], b = FIN_SITE[k];
      if (k === FIN_N - 1) { if (launch(st, 3, 1, WILLOW, 2) < 0) { st.stage = CLEAR; st.finaleDoneAt = t; } else st.stage = RISING; }
      else if (kind === MINE) launch(st, b, MINE_STR[0] + MINE_STR[1] * rand(st), MINE, 1);
      else launch(st, b, FIN_STR[0] + FIN_STR[1] * rand(st), kind, 1);
    }
    if (st.stage === RISING && st.willowBurst !== -1) { st.stage = BLOOM; st.willowAt = t; }
    if (st.stage === BLOOM) {
      const k = st.willowBurst;
      if (k < 0 || st.bAlive[k] <= BLOOM_END[0] * st.bN0[k] || t - st.willowAt > BLOOM_END[1]) { st.stage = CLEAR; st.finaleDoneAt = t; }
    }
    if (st.stage === CLEAR) {
      if (!st.cleared && t >= st.finaleDoneAt + CLEARING[0]) {
        st.cleared = true;
        for (let j = 0; j < st.smHi; j++) if (st.smOn[j]) st.smDoom[j] = t + CLEARING[1] * rand(st);
      }
      st.resumeAt = st.finaleDoneAt + CLEAR_S + st.relaunch;
      if (t >= st.resumeAt) { st.stage = NONE; st.resumes++; st.restUntil = t + FINALE_REST; st.tokens = RESUME_TOKENS * Math.min(1, st.lookBurst); st.cleared = false; }
    }
  }

  // ── The step ────────────────────────────────────────────────────────────────
  // One step. `how`: mic, idle (whether the mic is on, and Idle animation), level and flame (the kit's), bands (each site's loudness, 0 to 1),
  // and the settings' shares: count, gravity, fade, burst, drift, and relaunch (Relaunch seconds).
  function stepShow(st, how) {
    st.clock += STEP; st.n++;
    hear(st, how);
    looks(st, how);
    levels(st, how);
    finaleStep(st);
    jostleStep(st);
    launcher(st, how);
    quiet(st, how);
    stepSparks(st);
    stepSmoke(st);
    stepBursts(st);
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most (what is left of a longer frame is let go).
  function advance(st, dt, how) {
    st.left += dt;
    let n = 0;
    while (st.left >= STEP / 2 && n < STEPS_MAX) { stepShow(st, how); st.left -= STEP; n++; }
    if (st.left >= STEP / 2) st.left = 0;
    return n;
  }

  // ── What is drawn ───────────────────────────────────────────────────────────
  // The arrays and numbers dress() fills: four numbers of four for each spark (where it is and its radius; how it moves and the solid
  // dot's opacity; its colour and its glow; its heat, streak and glow's size), the smoke's, the brightest bursts' light, the water's phases.
  function createSheet() {
    return {
      iA: new Float32Array(4 * SPARKS), iB: new Float32Array(4 * SPARKS), iC: new Float32Array(4 * SPARKS), iD: new Float32Array(4 * SPARKS), top: 0,
      smPos: new Float32Array(3 * SMOKES), smSize: new Float32Array(SMOKES), smAlpha: new Float32Array(SMOKES), smInfo: new Float32Array(3 * SMOKES), smTop: 0,
      lp: new Float64Array(4 * NL), lc: new Float64Array(3 * NL), lr: new Float64Array(NL), lit: new Int16Array(NL), phase: new Float64Array(4), orbit: 0,
    };
  }
  const PHASE = [0.11, 0.17, 0.07, 0.23];   // the water's ripples go round so many times a second (their phases sent whole, never a clock)
  // Everything that changes, into out, drawn as far on as the night is ahead of its steps (`left`).
  function dress(out, st) {
    const left = st.left, t = st.clock + left;
    for (let i = 0; i < st.hi; i++) {
      const o = 4 * i, p = 3 * i, kd = st.kind[i];
      if (kd === DEAD || st.age[i] + left < 0) { for (let k = 0; k < 4; k++) { out.iA[o + k] = 0; out.iB[o + k] = 0; out.iC[o + k] = 0; out.iD[o + k] = 0; } continue; }
      const ahead = kd === LANTERN ? 0 : left, L = lookOf(st, i, kd === LANTERN ? st.age[i] : st.age[i] + left, t);
      out.iA[o] = st.pos[p] + st.vel[p] * ahead; out.iA[o + 1] = st.pos[p + 1] + st.vel[p + 1] * ahead; out.iA[o + 2] = st.pos[p + 2] + st.vel[p + 2] * ahead; out.iA[o + 3] = L[0];
      out.iB[o] = st.vel[p]; out.iB[o + 1] = st.vel[p + 1]; out.iB[o + 2] = st.vel[p + 2]; out.iB[o + 3] = L[1];
      out.iC[o] = L[6]; out.iC[o + 1] = L[7]; out.iC[o + 2] = L[8]; out.iC[o + 3] = L[2];
      out.iD[o] = L[3]; out.iD[o + 1] = L[4]; out.iD[o + 2] = L[5]; out.iD[o + 3] = kd === EMBER ? 0 : 1;   // trail sparks, the most of them, are not mirrored
    }
    out.top = st.hi;
    // the smoke: where each puff is, as far on as its speed takes it, how large, how opaque, its turn and how worn (and those past the
    // last now cleared, so the one puff always drawn is never one that has gone)
    for (let j = st.smHi; j < out.smTop; j++) { out.smAlpha[j] = 0; out.smSize[j] = 0; }
    for (let j = 0; j < st.smHi; j++) {
      const q = 3 * j;
      if (!st.smOn[j]) { out.smAlpha[j] = 0; out.smSize[j] = 0; continue; }
      const a = st.smAge[j] + left, S = puffLook(st, j, a, t);
      out.smPos[q] = st.smPos[q] + st.smVel[q] * left; out.smPos[q + 1] = st.smPos[q + 1] + st.smVel[q + 1] * left; out.smPos[q + 2] = st.smPos[q + 2] + st.smVel[q + 2] * left;
      out.smSize[j] = S[0]; out.smAlpha[j] = S[1]; out.smInfo[q] = st.smSeed[j]; out.smInfo[q + 1] = (st.smSeed[j] * TAU + st.smSpin[j] * a) % TAU; out.smInfo[q + 2] = S[2];
    }
    out.smTop = st.smHi;
    // the bursts' lights, each as bright as its burst then, times how far it has faded in (stepLights says which burst holds which)
    for (let n = 0; n < NL; n++) {
      const k = st.lK[n];
      out.lit[n] = k;
      if (k < 0) { out.lp[4 * n] = 0; out.lp[4 * n + 1] = -50; out.lp[4 * n + 2] = 0; out.lp[4 * n + 3] = 0; out.lc[3 * n] = 0; out.lc[3 * n + 1] = 0; out.lc[3 * n + 2] = 0; out.lr[n] = 1; continue; }
      out.lp[4 * n] = st.bPos[3 * k]; out.lp[4 * n + 1] = st.bPos[3 * k + 1]; out.lp[4 * n + 2] = st.bPos[3 * k + 2]; out.lp[4 * n + 3] = burstLight(st, k, t - st.bBorn[k]) * st.lStep[n] / LIGHTS[2];
      out.lc[3 * n] = st.bCol[3 * k]; out.lc[3 * n + 1] = st.bCol[3 * k + 1]; out.lc[3 * n + 2] = st.bCol[3 * k + 2]; out.lr[n] = st.bR[k];
    }
    for (let k = 0; k < 4; k++) out.phase[k] = TAU * ((t * PHASE[k]) % 1);
    out.orbit = orbitAt(t, st.lookDrift);
  }

  // ── The look of things ──────────────────────────────────────────────────────
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const SKY_W = 48, SKY_H = 2.4;            // the far shore's strip: so wide and so high
  const EDGE_DARK = 0.42;                   // a star's edge is its colour times this, so it reads on a light page as on a dark one
  // A pale dot (the least channel of the colour it is drawn in over its most, from [1] up to [2]) leaves up to [0] of what is behind it
  // showing. Of the colours as drawn (linear): the white site's white, the silver trail sparks, the gold site's cream, the cyan site's pale
  // cyan and the blue site's pale blue leave 0.15; gold-white (the pops, the glints on the water, the gold-white crackles) 0.128; the
  // orange site's pale gold 0.063; the white site's pink 0.047; the white-hot core of any star up to 0.15. The rest leave none: the red,
  // orange, gold, green, cyan, blue and violet sites' own colours, the red site's gold, the green site's lime, the violet site's pink, gold
  // (willows, palms, rockets), the dim gold trails, a rocket's tail, a trail spark's deep red and the sites' red lights. Over a light page
  // that is light added, so it reads as a lit thing and not a grey disc in its glow; over a dark page it is next to nothing (30 of 255
  // behind it: 4.5 at most), over black nothing.
  const PALE_SEE = [0.15, 0.2, 0.45];
  // The kit's afterglow fades the light of the last frames by this many more seconds (so it is gone within the frame). The kit wipes it
  // wherever a solid thing was drawn, so a spark's dot would cut a dark hole in its own fading glow as it dimmed, strobed or went out.
  const LINGER = 0.001;
  const WATER = [[10, 16, 30], [40, 52, 80], [44, 40, 64]];   // the water: deep, its sheen, the town's glow on it (sRGB)
  const SHORE_DARK = [16, 18, 26], SMOKE_C = [108, 106, 118], SMOKE_LIT = 0.17;   // the far shore's dark, the smoke's grey and how much the bursts light it
  const REFLECT = [0.62, 2.4], WATER_LIGHT = 0.09;   // the sparks' reflections: how bright, how stretched down the water; the bursts' columns on the water, how bright
  // The far shore, painted once: R G B the lit windows, A the silhouette.
  function paintShore(x, rand) {
    const NW = x.canvas.width, NH = x.canvas.height, sx = NW / SKY_W, sy = NH / SKY_H;
    const X = (wx) => (wx + SKY_W / 2) * sx, Y = (wy) => NH - wy * sy;
    x.fillStyle = '#000';
    x.beginPath(); x.moveTo(0, NH);
    for (let wx = -SKY_W / 2; wx <= SKY_W / 2 + 0.01; wx += 0.04) {
      const h = 0.1 + 0.05 * Math.sin(wx * 1.3 + 1) + 0.035 * Math.sin(wx * 4.7) + 0.05 * Math.pow(Math.abs(Math.sin(wx * 9.1 + 2)), 3) + 0.025 * rand();
      x.lineTo(X(wx), Y(h));
    }
    x.lineTo(NW, NH); x.closePath(); x.fill();
    const box = (cx, w, h) => x.fillRect(X(cx - w / 2), Y(h), w * sx, h * sy);
    const windows = (cx, w, h, rows, cols, share) => {
      x.fillStyle = 'rgb(255,196,120)';
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        if (rand() > share) continue;
        const wx = cx - w / 2 + (q + 0.5) * w / cols, wy = h * (0.12 + 0.8 * (r + 0.5) / rows);
        x.globalAlpha = 0.5 + 0.5 * rand();
        x.fillRect(X(wx) - 1.5, Y(wy) - 1.5, 3, 3);
      }
      x.globalAlpha = 1; x.fillStyle = '#000';
    };
    for (let n = 0; n < 46; n++) {   // houses along the shore, thicker in the town
      const town = rand() < 0.65, cx = town ? -6 + 15 * rand() : -20 + 40 * rand(), w = 0.22 + 0.35 * rand(), h = 0.14 + 0.2 * rand();
      box(cx, w, h);
      x.beginPath(); x.moveTo(X(cx - w / 2 - 0.02), Y(h)); x.lineTo(X(cx), Y(h + 0.08 + 0.08 * rand())); x.lineTo(X(cx + w / 2 + 0.02), Y(h)); x.closePath(); x.fill();
      windows(cx, w, h * 0.9, 1, 2, 0.35);
    }
    for (const [cx, w, h] of [[-3.2, 0.55, 0.55], [-2.1, 0.4, 0.78], [0.6, 0.7, 0.48], [2.3, 0.45, 0.95], [3.1, 0.6, 0.62], [5.2, 0.5, 0.72], [7.4, 0.42, 0.5]]) {   // blocks in the town
      box(cx, w, h); windows(cx, w, h, Math.round(h * 9), Math.round(w * 9), 0.3);
    }
    x.fillRect(X(2.3) - 1, Y(1.2), 2, 0.25 * sy);   // an aerial
    box(-7.6, 0.62, 0.32); box(-7.95, 0.17, 0.72);   // a church: its nave, its tower and its spire
    x.beginPath(); x.moveTo(X(-8.04), Y(0.72)); x.lineTo(X(-7.95), Y(1.28)); x.lineTo(X(-7.86), Y(0.72)); x.closePath(); x.fill();
    box(-14.2, 0.13, 0.7); box(-14.2, 0.2, 0.06);   // a lighthouse on the left point, its lamp lit
    x.fillStyle = 'rgb(255,230,170)'; x.fillRect(X(-14.24), Y(0.79), 0.08 * sx, 0.07 * sy); x.fillStyle = '#000';
    box(-14.2, 0.16, 0.86);
    const fx = 10.6, fy = 0.66, fr = 0.52;   // a Ferris wheel, its rim strung with small lights
    x.strokeStyle = '#000'; x.lineWidth = 0.035 * sx;
    x.beginPath(); x.arc(X(fx), Y(fy), fr * sx, 0, TAU); x.stroke();
    x.lineWidth = 0.012 * sx;
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; x.beginPath(); x.moveTo(X(fx), Y(fy)); x.lineTo(X(fx + fr * Math.cos(a)), Y(fy + fr * Math.sin(a))); x.stroke(); }
    x.lineWidth = 0.04 * sx;
    x.beginPath(); x.moveTo(X(fx - 0.3), Y(0)); x.lineTo(X(fx), Y(fy)); x.lineTo(X(fx + 0.3), Y(0)); x.stroke();
    const BULB = ['rgb(255,90,90)', 'rgb(255,210,90)', 'rgb(110,200,255)', 'rgb(160,255,140)'];
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; x.fillStyle = BULB[k % 4]; x.fillRect(X(fx + fr * Math.cos(a)) - 2, Y(fy + fr * Math.sin(a)) - 2, 4, 4); }
    x.fillStyle = '#000'; x.fillRect(X(3.6), Y(0.07), 2.4 * sx, 0.035 * sy);   // a jetty with lamps
    for (let k = 0; k < 4; k++) { x.fillStyle = '#000'; x.fillRect(X(3.8 + k * 0.6) - 1, Y(0.2), 2, 0.13 * sy); x.fillStyle = 'rgb(255,214,150)'; x.fillRect(X(3.8 + k * 0.6) - 2, Y(0.22), 4, 4); }
  }
  // Four puffs of smoke, white, each in its quarter of the picture: a soft body heaped with rounded lumps (each a short walk of soft blobs,
  // smaller toward the edge), so a puff reads as a billow of smoke and not as a ball; worn away from its thin parts as it ages (the shader
  // cuts below a rising level), so an old puff is wisps.
  function paintPuffs(x, rand) {
    const N = x.canvas.width, half = N / 2, R = half * 0.42;
    for (let cell = 0; cell < 4; cell++) {
      const ox = (cell % 2) * half + half / 2, oy = Math.floor(cell / 2) * half + half / 2;
      const g0 = x.createRadialGradient(ox, oy, 0, ox, oy, R * 1.05);
      g0.addColorStop(0, 'rgba(255,255,255,0.26)'); g0.addColorStop(0.55, 'rgba(255,255,255,0.12)'); g0.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g0; x.fillRect(ox - R * 1.1, oy - R * 1.1, R * 2.2, R * 2.2);
      for (let c = 0; c < 7; c++) {
        let a = rand() * TAU, d = Math.pow(rand(), 0.8) * R * 0.5, cx = ox + Math.cos(a) * d, cy = oy + Math.sin(a) * d, dir = rand() * TAU;
        for (let s = 0; s < 9; s++) {
          dir += (rand() - 0.5) * 1.3; cx += Math.cos(dir) * R * 0.08; cy += Math.sin(dir) * R * 0.08;
          const fromMid = Math.hypot(cx - ox, cy - oy) / R; if (fromMid > 0.8) { dir += Math.PI; continue; }
          const r = R * (0.12 + 0.14 * rand()) * (1 - 0.55 * fromMid), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, 'rgba(255,255,255,0.13)'); g.addColorStop(0.5, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
        }
      }
      // a fine grain over it, so it is never smooth
      for (let n = 0; n < 160; n++) {
        const a = rand() * TAU, d = Math.sqrt(rand()) * R * 0.8, cx = ox + Math.cos(a) * d, cy = oy + Math.sin(a) * d, r = 2 + 4 * rand();
        x.fillStyle = `rgba(255,255,255,${(0.03 + 0.04 * rand()) * (1 - d / R)})`; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
      }
    }
  }

  // ── The scene's shaders ─────────────────────────────────────────────────────
  const COMMON = `
    uniform vec2 uRes;
    uniform mat4 uHomePV;
    uniform vec4 uPh;
    uniform vec4 uLP[${NL}];
    uniform vec3 uLC[${NL}];
    float hash12(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y); }
    // Where a place is in the scene's own frame, as the undrifted camera would see it with no Scene placement (0 to 1 across and up): the
    // water, the far shore and what is in the sky fade there, so the fades slide and scale with Scene placement and stay put as the camera drifts.
    vec2 homeOf(vec3 w) { vec4 c = uHomePV * vec4(w, 1.0); return c.xy / max(c.w, 1e-4) * 0.5 + 0.5; }
    float sideMask(vec2 h) { return smoothstep(0.0, ${glf(MASK[0])}, h.x) * (1.0 - smoothstep(${glf(1 - MASK[0])}, 1.0, h.x)); }
    float waterMask(vec2 h) { return sideMask(h) * smoothstep(0.0, ${glf(MASK[1])}, h.y); }
    float skyMask(vec2 h) { return smoothstep(0.0, ${glf(SKY_MASK[0])}, h.x) * (1.0 - smoothstep(${glf(1 - SKY_MASK[0])}, 1.0, h.x)) * (1.0 - smoothstep(${glf(1 - SKY_MASK[1])}, 1.0, h.y)); }
    // And whatever the drift and Scene placement do, everything fades out over the last of the canvas itself, so nothing is cut by its edge.
    float canvasMask(vec2 fc) { vec2 s = fc / uRes, a = vec2(${glf(CANVAS_FADE[0])}, ${glf(CANVAS_FADE[2])}), b = a + vec2(${glf(CANVAS_FADE[1])}, ${glf(CANVAS_FADE[3])}), m = smoothstep(a, b, s) * (1.0 - smoothstep(1.0 - b, 1.0 - a, s)); return m.x * m.y; }`;
  // Sparks: each a streak from where it is back along where it came from (iD.y seconds of its flight), fading toward its tail the longer
  // it is. MODE 0 the solid dot (hiding the page, never darkening light drawn before it: a white-hot core, its colour, an edge darker
  // still), 1 its glow (added light), 2 its reflection in the water (added light, stretched down and broken by the ripples). vQ is across
  // the streak in its radii (x along it, with vL radii of straight between its round ends), vT from its tail (-1) to its head (1).
  const SPARK_VERT = `
    ${COMMON}
    attribute vec4 iA, iB, iC, iD;
    uniform float uAspect, uMinR;
    varying vec2 vQ;
    varying vec3 vC;
    varying float vA, vHeat, vMask, vL, vT;
    void main() {
      vec3 p = iA.xyz, v = iB.xyz;
    #if MODE == 2
      p.y = -p.y; v.y = -v.y;
      float alpha = iC.w + 0.7 * iB.w, rw = iA.w * iD.z * 0.75;
    #elif MODE == 1
      float alpha = iC.w, rw = iA.w * iD.z;
    #else
      float alpha = iB.w, rw = iA.w;
    #endif
    #if MODE == 2
      if (iD.w < 0.5) alpha = 0.0;
    #endif
      if (alpha < 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = vec2(0.0); vC = vec3(0.0); vA = 0.0; vHeat = 0.0; vMask = 0.0; vL = 0.0; vT = 0.0; return; }
      mat4 pv = projectionMatrix * viewMatrix;
      vec3 tail = p - v * iD.y;
      vec4 cm = pv * vec4(0.5 * (p + tail), 1.0), c0 = pv * vec4(tail, 1.0), c1 = pv * vec4(p, 1.0);
      vec2 n0 = c0.xy / max(c0.w, 0.1), n1 = c1.xy / max(c1.w, 0.1), asp = vec2(uAspect, 1.0), d = (n1 - n0) * asp;
      float len = length(d);
      vec2 dir = len > 1e-6 ? d / len : vec2(0.0, 1.0), perp = vec2(-dir.y, dir.x);
    #if MODE == 0
      float least = uMinR;
    #else
      float least = uMinR * 2.2;
    #endif
      float r = max(rw * projectionMatrix[1][1] / max(cm.w, 0.1), least), hl = 0.5 * len + r;
      vec2 off = (dir * position.x * hl + perp * position.y * r) / asp;
    #if MODE == 2
      off.y *= ${glf(REFLECT[1])};
      vMask = waterMask(homeOf(p));
    #else
      vMask = skyMask(homeOf(p));
    #endif
      gl_Position = vec4((0.5 * (n0 + n1) + off) * cm.w, cm.z, cm.w);
      vQ = vec2(position.x * hl / r, position.y); vL = hl / r - 1.0; vT = position.x;
      vC = iC.rgb; vA = alpha; vHeat = iD.x;
    }`;
  const SPARK_FRAG = `
    ${COMMON}
    uniform float uShoreV;
    varying vec2 vQ;
    varying vec3 vC;
    varying float vA, vHeat, vMask, vL, vT;
    void main() {
      vec2 q = vec2(sign(vQ.x) * max(abs(vQ.x) - vL, 0.0), vQ.y);
      float d2 = dot(q, q);
      if (d2 > 1.0 || vMask < 0.002) discard;
      float k = clamp(vL * 0.3, 0.0, 1.0), fade = (1.0 - k * (1.0 - pow(0.5 + 0.5 * vT, 1.4))) * canvasMask(gl_FragCoord.xy);
    #if MODE == 0
      float d = sqrt(d2), core = exp(-d2 * 22.0) * mix(1.0, smoothstep(0.55, 1.0, vT), k);
      vec3 col = mix(vC, vC * ${EDGE_DARK.toFixed(2)}, smoothstep(0.5, 0.95, d));
      col = mix(col, mix(vC, vec3(1.0), 0.7) * 1.6, clamp(vHeat * core, 0.0, 1.0));
      float a = vA * fade * (1.0 - smoothstep(0.8, 1.0, d)) * vMask;
      float see = ${glf(PALE_SEE[0])} * smoothstep(${glf(PALE_SEE[1])}, ${glf(PALE_SEE[2])}, min(col.r, min(col.g, col.b)) / max(max(col.r, max(col.g, col.b)), 0.001));
      gl_FragColor = vec4(col * a, a * (1.0 - see));   // its colour already times its opacity: the blend keeps the brighter of this and what is drawn; a pale dot leaves a little of the page showing
    #elif MODE == 1
      gl_FragColor = vec4(vC, vA * fade * (0.75 * exp(-d2 * 7.0) + 0.25 * exp(-d2 * 2.4)) * (1.0 - d2) * vMask);
    #else
      vec2 sv = gl_FragCoord.xy / uRes;
      if (sv.y > uShoreV) discard;
      vec2 cp = sv * vec2(uRes.x / uRes.y, 1.0) * 600.0;
      float rip = vnoise(vec2(cp.x * 0.05, cp.y * 0.55) + 3.0 * vec2(sin(uPh.x), cos(uPh.x))) * 0.65 + vnoise(vec2(cp.x * 0.11 + 3.0, cp.y * 1.1) + 2.0 * vec2(cos(uPh.y), sin(uPh.y))) * 0.35;
      gl_FragColor = vec4(vC, vA * fade * ${glf(REFLECT[0])} * exp(-d2 * 3.5) * (1.0 - d2) * vMask * smoothstep(0.18, 0.75, rip) * smoothstep(0.0, 0.006, uShoreV - sv.y));
    #endif
    }`;
  // The water: a dark floating patch that mirrors the town's glow, the sheen of the sky and the bursts' light in columns down it.
  const HOME_VERT = `uniform mat4 uHomePV; varying vec4 vHome; varying vec3 vP; varying vec2 vUv; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vHome = uHomePV * w; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const WATER_FRAG = `
    ${COMMON}
    uniform vec3 uDeep, uSheen, uGlowC;
    uniform vec4 uLS[${NL}];
    uniform float uShoreV;
    varying vec4 vHome;
    varying vec3 vP;
    void main() {
      float mask = waterMask(vHome.xy / max(vHome.w, 1e-4) * 0.5 + 0.5) * canvasMask(gl_FragCoord.xy);
      if (mask < 0.003) discard;
      vec3 V = normalize(cameraPosition - vP);
      float D = length(cameraPosition - vP);
      vec2 q = vP.xz;
      float amp = 0.09 / (1.0 + D * 0.05);
      float sx = 0.4 * sin(q.x * 1.7 + q.y * 0.6 + uPh.x) + 0.3 * sin(q.x * 3.1 - q.y * 1.3 - uPh.y);
      float sz = 0.6 * sin(q.y * 4.2 - uPh.z + 1.5 * sin(q.x * 0.9)) + 0.35 * sin(q.y * 7.3 + q.x * 2.1 + uPh.w) + 0.25 * (vnoise(q * vec2(2.0, 6.0) + 0.6 * vec2(sin(uPh.x), cos(uPh.z))) - 0.5);
      vec3 N = normalize(vec3(sx * amp * 0.5, 1.0, sz * amp));
      float fres = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 col = mix(uDeep, uSheen, clamp(fres * 1.1, 0.0, 1.0));
      col += uGlowC * (1.0 - smoothstep(${glf(SHORE_Z)}, -9.0, vP.z)) * 0.6 * fres;
      // the bursts: a column of light down the water under each, as wide as the burst, broken by the ripples into bars
      vec2 sv = gl_FragCoord.xy / uRes;
      float rip = vnoise(vec2(q.x * 2.2, q.y * 9.0) + 0.8 * vec2(sin(uPh.y), cos(uPh.w))) * 0.6 + vnoise(vec2(q.x * 5.0 + 7.0, q.y * 23.0) + 0.5 * vec2(cos(uPh.x), sin(uPh.z))) * 0.4;
      float bars = smoothstep(0.3, 0.75, rip);
      vec3 add = vec3(0.0);
      for (int i = 0; i < ${NL}; i++) {
        vec4 L = uLS[i];
        float dx = (sv.x - L.x) / max(L.z, 1e-4), dy = (sv.y - L.y) / max(uShoreV - L.y, 0.04);
        add += uLC[i] * L.w * exp(-dx * dx - dy * dy * 1.5) * step(sv.y, uShoreV);
      }
      col += add * ${glf(WATER_LIGHT)} * (0.15 + 0.85 * bars);
      gl_FragColor = vec4(col, 0.96 * mask);
    }`;
  // The far shore and its reflection (uMirror 1): a silhouette lit by the bursts, with lit windows that smear down the water.
  const SHORE_FRAG = `
    ${COMMON}
    uniform sampler2D uMap;
    uniform vec3 uDark, uWin;
    uniform float uMirror;
    varying vec4 vHome;
    varying vec3 vP;
    varying vec2 vUv;
    void main() {
      vec2 h = vHome.xy / max(vHome.w, 1e-4) * 0.5 + 0.5;
      float mask = (uMirror > 0.5 ? waterMask(h) : sideMask(h)) * canvasMask(gl_FragCoord.xy);
      if (mask < 0.003) discard;
      vec2 uv = vUv;
      vec3 win = vec3(0.0);
      vec4 t;
      if (uMirror > 0.5) {
        uv.x += 0.0016 * sin(vUv.y * 140.0 + uPh.y) + 0.0009 * sin(vUv.y * 310.0 - uPh.w);
        t = texture2D(uMap, uv);
        for (int k = 1; k < 6; k++) win += texture2D(uMap, uv - vec2(0.0, float(k) * 0.03)).rgb;
        win = (win + t.rgb) / 6.0 * (0.5 + 0.8 * vnoise(vec2(uv.x * 900.0, uv.y * 60.0) + 2.0 * vec2(sin(uPh.x), cos(uPh.x))));
      } else {
        t = texture2D(uMap, uv);
        win = t.rgb;
      }
      vec3 lit = vec3(0.0);
      for (int i = 0; i < ${NL}; i++) { vec3 d = uLP[i].xyz - vP; lit += uLC[i] * uLP[i].w / (1.0 + dot(d, d) * 0.05); }
      vec3 col = uDark + lit * 0.012 * (0.6 + 0.4 * vUv.y) + win * uWin;
      float a = t.a * mask;
      if (uMirror > 0.5) { col = uDark * 0.75 + lit * 0.004 + win * uWin * 0.7; a *= 0.85; }
      if (a < 0.003) discard;
      gl_FragColor = vec4(col, a);
    }`;
  // The town's glow behind the far shore: added light, thinning upward.
  const HAZE_FRAG = `
    ${COMMON}
    uniform vec3 uGlowC;
    varying vec4 vHome;
    varying vec3 vP;
    varying vec2 vUv;
    void main() {
      vec3 lit = vec3(0.0);
      for (int i = 0; i < ${NL}; i++) { vec3 d = uLP[i].xyz - vP; lit += uLC[i] * uLP[i].w / (1.0 + dot(d, d) * 0.08); }
      float g = exp(-vUv.y * 4.0) * sideMask(vHome.xy / max(vHome.w, 1e-4) * 0.5 + 0.5) * canvasMask(gl_FragCoord.xy) * (0.75 + 0.25 * sin(vUv.x * 40.0) * sin(vUv.x * 17.0));
      gl_FragColor = vec4(uGlowC + lit * 0.01, g);
    }`;
  // Smoke: grey wisps, lit by the bursts near them, turning slowly, worn thin as they age.
  const SMOKE_VERT = `
    ${COMMON}
    attribute float aSize, aAlpha;
    attribute vec3 aInfo;
    uniform float uPx, uSmokeLit;
    uniform vec3 uSmokeC;
    varying float vA, vCell, vTurn, vWear;
    varying vec3 vC;
    void main() {
      vec4 mv = viewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(aSize * uPx / max(-mv.z, 0.1), 1.0, 640.0);
      if (aAlpha < 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 1.0; vA = 0.0; vCell = 0.0; vTurn = 0.0; vWear = 0.0; vC = vec3(0.0); return; }
      vec3 lit = vec3(0.0);
      for (int i = 0; i < ${NL}; i++) { vec3 d = uLP[i].xyz - position; lit += uLC[i] * uLP[i].w / (1.0 + dot(d, d) * 0.5); }
      vC = uSmokeC + lit * uSmokeLit;
      vA = aAlpha * skyMask(homeOf(position)); vCell = floor(aInfo.x * 4.0); vTurn = aInfo.y; vWear = aInfo.z;
    }`;
  const SMOKE_FRAG = `
    ${COMMON}
    uniform sampler2D uPuff;
    varying float vA, vCell, vTurn, vWear;
    varying vec3 vC;
    void main() {
      vec2 p = gl_PointCoord - 0.5;
      float c = cos(vTurn), s = sin(vTurn);
      p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      if (abs(p.x) > 0.5 || abs(p.y) > 0.5) discard;
      vec2 uv = (p + 0.5) * 0.5 + vec2(mod(vCell, 2.0), floor(vCell / 2.0)) * 0.5;
      float d = texture2D(uPuff, uv).a;
      float a = vA * clamp((d - vWear * 0.45) / (1.0 - vWear * 0.45), 0.0, 1.0) * 3.4 * canvasMask(gl_FragCoord.xy);
      if (a < 0.003) discard;
      gl_FragColor = vec4(vC, min(a, 1.0));
    }`;

  function definition() {
    const ID = 'new-year-fireworks';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const night = createShow(SEED);
    const sent = createSheet();
    // The shatter machine counts its own pieces; these stand in for the display.
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(VOICES);
    const cutStubs = () => stubs, ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: Infinity, W: 1000, H: 1000, scale: 1, cut: cutStubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, bands, count: 1, gravity: 1, fade: 1, burst: 1, drift: 1, relaunch: 0 };
    let THREE = null, HX = null, machine = null, camera = null, home = null, U = null, sparkGeo = null, smokeGeo = null, parts = null, lastNow = null, smokeWas = 0;
    const attrs = [], at = [null, null];
    // What the checks read. clock: seconds the scene has been live. steps: steps taken this frame. phase: the shatter machine's state;
    // thumps, jostles, resets: what it has said. screen: the canvas's height as last drawn; framed: how many times the water has worked out the
    // camera's numbers.
    const s = { level: 0, flame: 0, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, resets: 0, gaps: 0, screen: 0, framed: 0 };

    function readSettings() {
      how.count = countOf(knob('particleCount', 50)); how.gravity = gravityOf(knob('gravity', 40)); how.fade = fadeOf(knob('trailFade', 30)); how.burst = burstOf(knob('burstChance', 60));
      how.drift = driftOf(knob('cameraDrift', 50)); how.relaunch = knob('relaunchSeconds', 0);
    }
    // A canvas texture painted by `paint(context)`.
    function painted(k, w, h, paint, colour) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      paint(c.getContext('2d'));
      const t = k.keep(new THREE.CanvasTexture(c));
      t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    }

    function build(k) {
      THREE = k.THREE; camera = k.camera; HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(7) });
      readSettings(); lay(night); snapLooks(night, how);
      const scene = k.scene, V3 = (c) => new THREE.Vector3(...lin(c));
      home = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
      at[0] = new THREE.Vector3(); at[1] = new THREE.Vector3();
      U = {
        uRes: { value: new THREE.Vector2(1728, 624) }, uHomePV: { value: new THREE.Matrix4() }, uPh: { value: new THREE.Vector4() },
        uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -50, 0, 0)) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
        uLS: { value: Array.from({ length: NL }, () => new THREE.Vector4()) }, uShoreV: { value: 0.3 }, uAspect: { value: 1728 / 624 }, uMinR: { value: 0.004 },
        uDeep: { value: V3(WATER[0]) }, uSheen: { value: V3(WATER[1]) }, uGlowC: { value: V3(WATER[2]) }, uDark: { value: V3(SHORE_DARK) }, uWin: { value: new THREE.Vector3(1.4, 1.2, 1.0) }, uMirror: { value: 0 },
        uMap: { value: null }, uPuff: { value: null }, uPx: { value: 500 }, uSmokeC: { value: V3(SMOKE_C) }, uSmokeLit: { value: SMOKE_LIT },
      };
      const shader = (vertexShader, fragmentShader, extra, uniforms) => k.keep(new THREE.ShaderMaterial(Object.assign({ vertexShader, fragmentShader, uniforms: uniforms || U, transparent: true, depthWrite: false, depthTest: false }, extra)));

      // The water: a patch from the far shore to past the nearest camera's foot of the view.
      const wg = k.keep(new THREE.PlaneGeometry(90, 31, 1, 1)); wg.rotateX(-Math.PI / 2); wg.translate(0, 0, SHORE_Z + 15.5);
      const water = new THREE.Mesh(wg, shader(HOME_VERT, WATER_FRAG)); water.renderOrder = 0;
      water.onBeforeRender = (r, sc, cam) => frameOf(cam);
      // The far shore, and its reflection.
      U.uMap.value = painted(k, 2880, 144, (x) => paintShore(x, rng(SEED + 3)), true); U.uMap.value.anisotropy = 4;
      const sg = k.keep(new THREE.PlaneGeometry(SKY_W, SKY_H)); sg.translate(0, SKY_H / 2, 0);
      const shore = new THREE.Mesh(sg, shader(HOME_VERT, SHORE_FRAG)); shore.position.z = SHORE_Z; shore.renderOrder = 3;
      const mirror = new THREE.Mesh(sg, shader(HOME_VERT, SHORE_FRAG, { side: THREE.DoubleSide }, Object.assign({}, U, { uMirror: { value: 1 } })));
      mirror.position.z = SHORE_Z; mirror.scale.y = -1; mirror.renderOrder = 1;
      const haze = new THREE.Mesh(k.keep(new THREE.PlaneGeometry(SKY_W, 3.4).translate(0, 1.7, 0)), k.keep(k.addLight(new THREE.ShaderMaterial({ vertexShader: HOME_VERT, fragmentShader: HAZE_FRAG, uniforms: U, depthTest: false }))));
      haze.position.z = SHORE_Z - 0.3; haze.renderOrder = 2.5;
      // The sparks: one quad, instanced, drawn three ways from the sheet's own lists.
      sparkGeo = k.keep(new THREE.InstancedBufferGeometry());
      sparkGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
      sparkGeo.setIndex([0, 1, 2, 0, 2, 3]);
      for (const name of ['iA', 'iB', 'iC', 'iD']) { const a = new THREE.InstancedBufferAttribute(sent[name], 4).setUsage(THREE.DynamicDrawUsage); sparkGeo.setAttribute(name, a); attrs.push(a); }
      sparkGeo.instanceCount = 1;
      const sparkMat = (mode, light) => { const m = shader(SPARK_VERT, SPARK_FRAG, { defines: { MODE: mode } }); return light ? k.addLight(m) : m; };
      // The dots hide the page behind the canvas (their alpha) but never darken light already drawn: their own glow, another star's, lit
      // smoke. The brighter of the two is kept, channel by channel, so a cooling ember or a crackle's darker rim over a bright glow is no
      // dark speck or ring in it; over nothing it is the plain blend.
      const dotBlend = (m) => Object.assign(m, { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
      const reflect = new THREE.Mesh(sparkGeo, sparkMat(2, true)); reflect.renderOrder = 2;
      const glow = new THREE.Mesh(sparkGeo, sparkMat(1, true)); glow.renderOrder = 4;   // under the smoke: on a light page a glow would whiten the smoke round every spark
      const solid = new THREE.Mesh(sparkGeo, dotBlend(sparkMat(0, false))); solid.renderOrder = 6;   // over the glow, so a spark keeps its colour on a light page
      // The smoke.
      U.uPuff.value = painted(k, 512, 512, (x) => paintPuffs(x, rng(SEED + 5)), false);
      smokeGeo = k.keep(new THREE.BufferGeometry());
      smokeGeo.setAttribute('position', new THREE.BufferAttribute(sent.smPos, 3).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(sent.smSize, 1).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sent.smAlpha, 1).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setAttribute('aInfo', new THREE.BufferAttribute(sent.smInfo, 3).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setDrawRange(0, 1);
      const smoke = new THREE.Points(smokeGeo, shader(SMOKE_VERT, SMOKE_FRAG)); smoke.renderOrder = 5;
      for (const m of [water, shore, mirror, haze, reflect, glow, solid, smoke]) { m.frustumCulled = false; scene.add(m); }
      parts = { water, shore, mirror, haze, reflect, glow, solid, smoke };
      show();
    }

    // The night is dressed, and what was worked out is put on the scene.
    function show() {
      dress(sent, night);
      const top = Math.max(1, sent.top);
      for (const a of attrs) { a.clearUpdateRanges(); a.addUpdateRange(0, 4 * top); a.needsUpdate = true; }
      sparkGeo.instanceCount = top;
      // the smoke, sent only while there is some (and once more as the last goes)
      if (sent.smTop > 0 || smokeWas > 0) {
        const g = smokeGeo.attributes, m = Math.max(1, sent.smTop);
        for (const [name, w] of SMOKE_LISTS) { g[name].clearUpdateRanges(); g[name].addUpdateRange(0, w * m); g[name].needsUpdate = true; }
        smokeGeo.setDrawRange(0, m);
      }
      smokeWas = sent.smTop;
      for (let n = 0; n < NL; n++) {
        U.uLP.value[n].set(sent.lp[4 * n], sent.lp[4 * n + 1], sent.lp[4 * n + 2], sent.lp[4 * n + 3]);
        U.uLC.value[n].set(sent.lc[3 * n], sent.lc[3 * n + 1], sent.lc[3 * n + 2]);
      }
      U.uPh.value.set(sent.phase[0], sent.phase[1], sent.phase[2], sent.phase[3]);
    }
    const SMOKE_LISTS = [['position', 3], ['aSize', 1], ['aAlpha', 1], ['aInfo', 3]];

    // What hangs on the camera, worked out as the water is drawn (the first thing drawn), so from the camera as the kit placed it for this
    // very frame: the canvas's size, the fades' camera (the undrifted one, with no Scene placement: so the fades slide and scale with the
    // scene as it is placed, and stay put as the camera drifts), where the far shore meets the water on the canvas, and each burst's column
    // on the water.
    function frameOf(cam) {
      const ch = cam.view && cam.view.fullHeight > 0 ? cam.view.fullHeight : 300, cw = cam.view && cam.view.fullWidth > 0 ? cam.view.fullWidth : 600, rs = TimbreScene.renderScale(ch);
      s.screen = ch;
      U.uRes.value.set(cw * rs, ch * rs); U.uAspect.value = cam.aspect;
      U.uMinR.value = 1.5 / ch;   // a spark is never less than a pixel and a half across
      U.uPx.value = (ch * rs) / (2 * TAN_V) * cam.zoom;
      const d = TimbreScene.fitDistance(FRAME.width, FRAME.height, FOV, cam.aspect), p = TILT * RAD;
      home.position.set(FRAME.center[0], FRAME.center[1] + d * Math.sin(p), FRAME.center[2] + d * Math.cos(p));
      home.lookAt(FRAME.center[0], FRAME.center[1], FRAME.center[2]); home.updateMatrixWorld();
      if (home.aspect !== cam.aspect) { home.aspect = cam.aspect; home.updateProjectionMatrix(); }
      U.uHomePV.value.multiplyMatrices(home.projectionMatrix, home.matrixWorldInverse);
      at[0].set(cam.position.x, 0, SHORE_Z).project(cam);
      U.uShoreV.value = clamp(0.5 + 0.5 * at[0].y, 0, 1);
      for (let n = 0; n < NL; n++) {
        const L = U.uLS.value[n], x = sent.lp[4 * n], y = sent.lp[4 * n + 1], z = sent.lp[4 * n + 2];
        if (sent.lp[4 * n + 3] <= 0) { L.set(0, 0, 1, 0); continue; }
        at[0].set(x, -y, z).project(cam); at[1].set(x + sent.lr[n], -y, z).project(cam);
        L.set(0.5 + 0.5 * at[0].x, 0.5 + 0.5 * at[0].y, Math.max(0.004, 0.5 * Math.abs(at[1].x - at[0].x)), sent.lp[4 * n + 3]);
      }
      s.framed++;
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the night stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      if (lastNow !== null && now - lastNow > 1000) { s.gaps++; heedGap(night, false); }
      lastNow = now;
      // The sound: each site's run of log bands, without Gain (the shape of the voice is the same however loud it comes in: the kit's level,
      // which carries Gain, fills the budget); the kit's level and voice.
      const heardBands = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame;
      how.mic = !!micActive; how.idle = !!cfgIdleAnim;
      readSettings();

      // The thump. The machine hears the peaks (its first 'shatter', then each a 'jostle'; none until the mic has been on 0.4 s), and each is
      // finale()'s: the finale, or while one is on or in its rest, crackles. The peak is the raw input level, before Gain. With nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(knob('finaleSensitivity', 50));
      const event = heedMachine(night, machine, ask);
      if (event === 'shatter') s.thumps++;
      else if (event === 'jostle') s.jostles++;
      else if (event === 'reset') s.resets++;   // the page had stopped drawing while the machine was in pieces
      s.phase = machine.state;

      s.steps = s.live ? advance(night, dt, how) : 0;
      s.stepped += s.steps;
      show();
      s.orbit = k.orbit = sent.orbit;
    }

    return {
      frame: { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() },
      fov: FOV,
      pitch: TILT,
      groundColor: 0x101820,
      cooling: [LINGER, LINGER, LINGER],   // no afterglow: the scene draws its own trails
      build,
      update,
      debug() {
        if (!parts) return Object.assign({}, s);
        const d = Object.assign({
          time: night.clock, left: night.left, sea: night.sea, lift: night.lift, gate: night.gate, voice: night.voice, wind: night.wind,
          rows: Array.from(night.rows), z: Array.from(night.z), tone: Array.from(night.tone), charge: Array.from(night.charge), used: Array.from(night.used), tokens: night.tokens,
          stage: STAGE_NAMES[night.stage], finales: night.finales, resumes: night.resumes, crackled: night.crackled, restarts: night.restarts, launches: night.launches, byBand: Array.from(night.byBand), byKind: Array.from(night.byKind),
          inFlight: night.inFlight, live: night.live, hi: night.hi, sparksDropped: night.dropped, smokes: night.smokes, smokeDropped: night.smokeDropped, bursts: night.bursts, burstsLost: night.burstsLost, twinkles: night.twinkles,
          looks: [night.lookCount, night.lookGravity, night.lookFade, night.lookBurst, night.lookDrift], relaunch: night.relaunch,
          // How many times each list that changes every frame has been sent to the GPU: the sparks' four and the smoke's position.
          uploads: [...attrs.map((a) => a.version), smokeGeo.attributes.position.version],
          versions: [parts.water.material.version, parts.shore.material.version, parts.mirror.material.version, parts.haze.material.version, parts.reflect.material.version, parts.glow.material.version, parts.solid.material.version, parts.smoke.material.version],
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(), shoreV: U.uShoreV.value, instances: sparkGeo.instanceCount, smokeRange: smokeGeo.drawRange.count,
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('day', () => night); list('parts', () => parts); list('uniforms', () => U);
        return d;
      },
    };
  }

  globalThis.TimbreFireworks = {
    FOV, TILT, FRAME, DIST, CAM0, TAN_V, ASPECTS, SWAY, ORBIT_MOST, CEIL_V, CEIL_CAMS, SHORE_Z, SITE_Z, SITE_X, SITE_JIT, VOICES, SITES, MASK, SKY_MASK,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, ROW_RATE, SEA_RATE, LIFT_RATE, IDLE_SEA, LOOK_RATE, DRIFT_RATE, WIND, WIND_PUSH, BAND_RUNS, FADE_BASE,
    LAUNCH_GATE, CHARGE, CHARGE_WAIT, CHARGE_MOST, USE, FAIR, RATE, CAP, STR, BAND_GAP, IN_FLIGHT, RESUME_TOKENS, APEX, APEX_LEAST, REACH, RISE, IDLE_EVERY, TWINKLE_EVERY, TWINKLE_QUIET,
    PEONY, CHRYS, WILLOW, PALM, RING, CRACKLE, STROBE, MINE, KIND_NAMES, TYPE_W, WEAK, FAMS, FAM_L, SHELLS, R_SCALE, BIG, LEAST_STARS, SPEED_J, RING_J, INHERIT, PISTIL, CHANGE, STROBE_HZ, STROBE_ON, TRAILS, STAR_SMOKE, POPS, STREAK, STREAK_MOST, WILLOW_TAIL, WATER_Y, GLINT,
    GOLD, GOLD_DIM, GOLD_WHITE, SILVER, EMBER_DEEP, TAIL, LANTERN_RED,
    SPARKS, EMBER_ROOM, STAR_KEEP, SMOKES, TRAIL_SMOKE_ROOM, BURSTS, NL, LIGHTS, DEAD, ROCKET, STAR, EMBER, FLASH, POP, LANTERN, SPLASH, SPARK_NAMES, EMBERS, GRAV, LIGHT,
    SMOKE_DRAG, SMOKE_SPIN, SMOKE_IN, SMOKE_OUT, SMOKE_WEAR, ROCKET_SMOKE, FINALE_SMOKE, CLEARING,
    NONE, BARRAGE, RISING, BLOOM, CLEAR, STAGE_NAMES, FIN_SITE, FIN_KIND, FIN_AT, FIN_N, FIN_JIT, FIN_STR, FIN_APEX, MINE_STR, BLOOM_END, CLEAR_S, FINALE_REST, MIC_REARM, JOSTLES, JOSTLE_ADD,
    PHASE, EDGE_DARK, PALE_SEE, LINGER, CANVAS_FADE, SKY_W, SKY_H, WATER, SHORE_DARK, SMOKE_C, SMOKE_LIT, REFLECT, WATER_LIGHT,
    project, ceilAt, orbitAt, burstOf, countOf, gravityOf, fadeOf, driftOf, runOf, loudness, settle, rng, hash01, follow, windAt,
    createShow, lay, rand, hear, looks, snapLooks, levels, spawn, kill, ember, pops, puff, newBurst, pickKind, shellR, launch, burstShell, sphereDir, starBright, lookOf,
    stepSparks, stepSmoke, puffLook, stepBursts, stepLights, burstLight, launcher, quiet, finale, jostle, heedGap, jostleStep, heedMachine, finaleStep, stepShow, advance, createSheet, dress,
    paintShore, paintPuffs, definition,
  };
})();
