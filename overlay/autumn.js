// Timbre: the Autumn effect (id `autumn-leaves`), as `globalThis.TimbreAutumn`.
//
// A fairy ring of toadstools on the forest floor: an oval clearing of litter, moss and a darker
// ring of grass, lit by a low warm shaft of light through unseen trees; eight voices of
// toadstools round the back and sides of the ring, low (left) to high (right), and small ones
// closing it at the front. Leaves fall through the light and the air turns round the ring.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node.
// Valid as BOTH a classic <script> and an ES module (it only assigns `globalThis.TimbreAutumn`),
// the same trick as shared/viz-config.js. It follows summer.js and spring.js closely.

(function () {
  'use strict';

  // ── The view ────────────────────────────────────────────────────────────────
  const RAD = Math.PI / 180;
  const FOV = 30, TILT = 25;                // how wide the camera sees and how far it looks down, in degrees
  const FRAME = { width: 8.9, height: 3.21, center: [0, 0.58, -0.6] };   // what it frames: as wide for its height as the 1920 page's drawing area, so on the 2:1 pages the width sets the distance
  const DIST = FRAME.height / 2 / Math.tan(FOV * RAD / 2);
  const CAM0 = [FRAME.center[0], FRAME.center[1] + DIST * Math.sin(TILT * RAD), FRAME.center[2] + DIST * Math.cos(TILT * RAD)];   // where the camera is, undrifted, on a canvas of the frame's own shape
  const TAN_V = Math.tan(FOV * RAD / 2);
  const ASPECTS = [1728 / 624, 2];          // the drawing area's shape on the 1920 page, and on the 1440 and 300x220 pages
  const SWAY = [0.075, 0.06, 0.025, 0.17, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const ORBIT_MOST = 0.2;                   // the furthest the camera drifts (Camera drift 100), radians
  const CEIL_V = 0.84;                      // what is in the air keeps below this far up the view

  // ── Small things ────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sstep = (a, b, v) => ease((v - a) / (b - a));
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);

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
  // The height at which a place at (x, z) is seen CEIL_V of the way up the view: the least of every page's and every drift's (over the clearing).
  // (each camera it is worked out for, once: where it is, and the sines and cosines of its drift. Only the 1920 page's: the 2:1 pages,
  // whose camera stands further back and higher, see higher than it everywhere over the clearing, which verify checks)
  const CEIL_CAMS = (() => {
    const ct = Math.cos(TILT * RAD), stl = Math.sin(TILT * RAD), c = FRAME.center, out = [];
    for (let k = 0; k < 1; k++) {
      const d = Math.max(FRAME.height / 2, FRAME.width / 2 / ASPECTS[k]) / TAN_V;
      for (let j = -1; j <= 1; j++) { const o = j * ORBIT_MOST, co = Math.cos(o), so = Math.sin(o); out.push(c[0] + d * so * ct, c[1] + d * stl, c[2] + d * co * ct, co, so); }
    }
    return out;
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

  // ── The forest floor ────────────────────────────────────────────────────────
  const PATCH = [0, -0.75, 3.7, 1.55];        // the clearing: its middle (x, z), half its width and half its depth
  const RING = [0, -0.75, 2.6, 1.25];        // the fairy ring: its middle (x, z), half its width and half its depth
  // How far a place is from the clearing's middle, 1 at its edge.
  function patchRho(x, z) {
    const a = (x - PATCH[0]) / PATCH[2], b = (z - PATCH[1]) / PATCH[3];
    return Math.sqrt(a * a + b * b);   // (not Math.hypot: this is reached for every leaf in the air and every spore, each step)
  }
  // The floor's height at (x, z): a low dome, gently uneven.
  function floorY(x, z) {
    const r = patchRho(x, z), q = Math.max(0, 1 - r * r);
    return 0.02 + 0.12 * Math.pow(q, 1.4) + 0.028 * Math.sin(2.1 * x + 0.3) * Math.sin(1.7 * z + 1.2) * q;
  }

  // ── The settings ────────────────────────────────────────────────────────────
  // Leaf density (0 to 100) as a share: 1 at 50, twice at 100.
  function densityOf(v) { return numberOr(v, 50) / 50; }
  // Vortex strength (0 to 100) as a share, 0 to 1 (0.3 by default).
  function vortexOf(v) { return numberOr(v, 30) / 100; }
  // Cap glow (0 to 100) as a share: 1 at 50, twice at 100.
  function glowOf(v) { return numberOr(v, 50) / 50; }
  // Camera drift (0 to 100) as a share of the usual drift: none at 0, twice at 100.
  function driftOf(v) { return numberOr(v, 50) / 50; }

  // ── The sound ───────────────────────────────────────────────────────────────
  const VOICES = 8;
  const BAND_RUNS = [2, 3];                 // the log bands a voice hears: the left one from band 2 (84 Hz), each three bands, so the right one ends with band 25 (4.4 kHz): where a speaking voice is
  const IDLE = [0.55, 0.5, 0.85, 0.12, 2.2, 0.25];   // with the mic off and Idle animation on: a swell this high, this fast, this far behind from voice to voice, less this; made a row by times this, less this
  // The run of log bands voice b hears: its first, and the one after its last. Null if b is not one of the eight.
  function runOf(b) {
    return Number.isInteger(b) && b >= 0 && b < VOICES ? [BAND_RUNS[0] + BAND_RUNS[1] * b, BAND_RUNS[0] + BAND_RUNS[1] * (b + 1)] : null;
  }
  // How loud voice b is, 0..1: the mean of its run of log bands (each 0 to 255), times Gain, at most 1.
  function loudness(bins, b, gain) {
    const run = runOf(b);
    if (!bins || !run || bins.length < run[1]) return 0;
    let sum = 0;
    for (let i = run[0]; i < run[1]; i++) sum += bins[i];
    return Math.min(1, (sum / ((run[1] - run[0]) * 255)) * gain);
  }
  // With the mic off and Idle animation on, the voices rise in turn round the ring from the left: what row b asks at time t.
  function idle(b, t) {
    return Math.max(0, IDLE[0] * Math.sin(IDLE[1] * t - IDLE[2] * b) - IDLE[3]) * IDLE[4] - IDLE[5];
  }
  // All but nothing is nothing, so that what dies away comes to rest.
  function settle(v) {
    return Math.abs(v) < 1e-4 ? 0 : v;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ── The ear (Summer's) ──────────────────────────────────────────────────────
  // On speech every band rises and falls with the voice, so each voice is taken against its own
  // running average and spread, and what is common to all eight is taken out: what is left, the
  // shape of the moment, stands some toadstools taller than the others. Beside it, the voice's own
  // colour (each band's average against the mean of the eight) keeps the left toadstool calm for a
  // voice with little below its pitch, and stirs it for a deep one or for music. The common part,
  // the loudness, raises the whole ring.
  const STEP = 1 / 60, STEPS_MAX = 6;       // the wood's step, in seconds, and the most taken in one frame
  const SEED = 20261018;                    // what the wood's day is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // a new ear: each band's average, its spread (as a square), and the size of the voice's shape
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt, a second; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going, a second
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const EAR_Z = new Float64Array(VOICES);
  const SEA_RATE = [2.2, 0.6], LIFT_RATE = [14, 3];   // how fast the ring follows the level, and the syllables, up and down, a second
  const IDLE_SEA = [0.3, 0.2];              // with the mic off and Idle animation on, the ring stands as if to this level and this voice
  const FLOOR_RATE = [3, 0.05];             // the floors of the treble and the bass rise to them, and fall, so fast a second
  const TREBLE = 14, BASS = 3.5;            // the treble and the bass over their floors, times these (and Gain)
  const SPARKLE_RATE = [10, 3], BAS_RATE = [6, 1.5];   // how fast the treble's twinkle and the bass's push follow, up and down
  const IDLE_LIGHT = [0.25, 0.2, 0.7];      // with the mic off and Idle animation on the motes twinkle 0.25 and 0.2 more on a wave 0.7 a second
  const LOOK_RATE = 6;                      // how fast the look follows a setting moved, a second
  const DRIFT_RATE = 0.3;                   // how fast the camera's drift follows Camera drift moved, a second (slowly, so the camera never lurches)
  const TWINKLE_WRAP = 20 * Math.PI;        // the motes' twinkle phase wraps here: each mote twinkles a whole number of tenths as fast, so every one is whole here

  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  // A look eased toward its setting, one step: put on it once within a ten-thousandth.
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);

  // A wood, made from a seed.
  function createWood(seed, share = 1) {
    const st = {
      seed, rand: 0, clock: 0, left: 0,
      avg: new Float64Array(VOICES), spread: new Float64Array(VOICES), size: 0, gate: 0, voice: 0, tone: new Float64Array(VOICES), rows: new Float64Array(VOICES),
      sea: 0, lift: 0, trebleFloor: 0, bassFloor: 0, sparkle: 0, bas: 0, twinkle: 0,
      lookDensity: 1, lookVortex: 0.3, lookGlow: 1, lookDrift: 1, regrow: 3, whirlFall: 1.3,
      grow: new Float64Array(VOICES), frontGrow: 0, d: new Float64Array(NM), dFrom: new Float64Array(NM), dTo: new Float64Array(NM), dAt: new Float64Array(NM), dDur: new Float64Array(NM), rise: new Uint8Array(NM), kicked: new Uint8Array(NM),
      sq: new Float64Array(NM), sqUntil: 0, wob: new Float64Array(NM), wv: new Float64Array(NM),
      stemP: new Float64Array(3 * NM), stemQ: new Float64Array(4 * NM), stemH: new Float64Array(NM), capP: new Float64Array(3 * NM), capQ: new Float64Array(4 * NM), capS: new Float64Array(3 * NM),
      capP0: new Float64Array(3 * NM), capQ0: new Float64Array(4 * NM), capS0: new Float64Array(3 * NM),
      calmWanted: false, calmAt: 0, thumpAt: -Infinity, thumps: 0, whirl: 0, flying: 0, lifted: 0, growRate: new Float64Array(VOICES), homes: new Uint8Array(NM),
      mode: new Uint8Array(POOL), pos: new Float64Array(3 * POOL), vel: new Float64Array(3 * POOL), q: new Float64Array(4 * POOL), qFrom: new Float64Array(4 * POOL), qTo: new Float64Array(4 * POOL), spin: new Float64Array(3 * POOL),
      rockAx: new Float64Array(2 * POOL), leafS: new Float64Array(POOL), fall: new Float64Array(POOL), seedOf: new Float64Array(POOL), age: new Float64Array(POOL), landAge: new Float64Array(POOL), landed: new Float64Array(POOL),
      liftAt: new Float64Array(POOL), orbit: new Float64Array(4 * POOL), rel: new Float64Array(POOL), home: new Int16Array(POOL), toad: new Int16Array(POOL), local: new Float64Array(3 * POOL),
      born: new Float64Array(POOL), hold: new Float64Array(POOL), slide: new Float64Array(POOL), slideA: new Float64Array(POOL), slideIn: new Uint8Array(POOL), fresh: new Uint8Array(POOL), fromGust: new Uint8Array(POOL), footOf: new Uint8Array(POOL),
      leafNext: 0, spawned: 0, spawnDue: 0, vanished: 0, wasMode: new Uint8Array(POOL), whirlWant: 0, whirlUntil: -Infinity, air: 0, ground: 0, swirl: 0, cap: 0, sinking: 0,
      sporeOn: new Uint8Array(SPORE_POOL), sporePos: new Float64Array(3 * SPORE_POOL), sporeVel: new Float64Array(3 * SPORE_POOL), sporeAge: new Float64Array(SPORE_POOL), sporeLife: new Float64Array(SPORE_POOL),
      sporeSize: new Float64Array(SPORE_POOL), sporeGrow: new Float64Array(SPORE_POOL), sporePeak: new Float64Array(SPORE_POOL), sporeKind: new Uint8Array(SPORE_POOL), sporeRoom: new Float64Array(SPORE_POOL), sporeSeed: new Float64Array(SPORE_POOL), sporeFrom: new Uint8Array(SPORE_POOL), sporeShow: new Float64Array(SPORE_POOL), sporeNext: 0, spores: 0, share,
    };
    lay(st);
    return st;
  }
  // The wood laid again whole, as it was made.
  function lay(st) {
    st.rand = (st.seed * 2654435761) >>> 0; st.clock = 0; st.left = 0;
    resetEar(st); st.gate = 0; st.voice = 0; st.tone.fill(0); st.rows.fill(0);
    st.sea = 0; st.lift = 0; st.trebleFloor = 0; st.bassFloor = 0; st.sparkle = 0; st.bas = 0; st.twinkle = 0;
    st.lookDensity = 1; st.lookVortex = 0.3; st.lookGlow = 1; st.lookDrift = 1; st.regrow = 3; st.whirlFall = WHIRL[1];
    st.grow.fill(0); st.frontGrow = 0; st.d.fill(0); st.dFrom.fill(0); st.dTo.fill(0); st.dAt.fill(0); st.dDur.fill(1); st.rise.fill(0); st.kicked.fill(0);
    st.sq.fill(0); st.sqUntil = 0; st.wob.fill(0); st.wv.fill(0);
    st.calmWanted = false; st.calmAt = 0; st.thumpAt = -Infinity; st.thumps = 0; st.whirl = 0; st.flying = 0; st.lifted = 0; st.growRate.fill(0); st.homes.fill(0);
    for (let m = 0; m < NM; m++) poseOne(st, m, 0, 0, 0, 0, st);
    st.capP0.set(st.capP); st.capQ0.set(st.capQ); st.capS0.set(st.capS);
    for (const a of [st.sporeOn, st.sporePos, st.sporeVel, st.sporeAge, st.sporeLife, st.sporeSize, st.sporeGrow, st.sporePeak, st.sporeKind, st.sporeRoom, st.sporeSeed, st.sporeFrom, st.sporeShow]) a.fill(0);
    st.sporeNext = 0; st.spores = 0;
    layLeaves(st, st.share);
  }
  // The ear as new.
  function resetEar(st) {
    st.avg.fill(EAR0[0]); st.spread.fill(EAR0[1]); st.size = EAR0[2];
  }
  // The wood's own generator: 0 to 1, its state kept as a number in the wood.
  function rand(st) {
    st.rand = (st.rand + 0x6D2B79F5) >>> 0; let t = st.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // One step of the ear: what each voice's row asks, from the bands (or, with the mic off and Idle animation on, the voices rising in turn).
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
      EAR_Z[b] = (x - st.avg[b]) / Math.sqrt(st.spread[b] + NORM[2]);
      mean += EAR_Z[b] / VOICES; avgMean += st.avg[b] / VOICES;
    }
    let sq = 0;
    for (let b = 0; b < VOICES; b++) sq += (EAR_Z[b] - mean) * (EAR_Z[b] - mean) / VOICES;
    if (voiced) st.size += (Math.sqrt(sq) - st.size) * (1 - Math.exp(-SHAPE[0] * STEP));
    for (let b = 0; b < VOICES; b++) {
      st.tone[b] = (st.avg[b] - avgMean) / Math.max(avgMean, TONE[1]);
      const want = how.mic ? clamp(st.voice * TONE[0] * st.tone[b] + st.gate * (EAR_Z[b] - mean) / Math.max(st.size, SHAPE[1]) * SHAPE[2], SHAPE[3], SHAPE[4]) : how.idle ? idle(b, st.clock) : 0;
      st.rows[b] += (want - st.rows[b]) * (1 - Math.exp(-(want > st.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) st.rows[b] = settle(st.rows[b]);
    }
  }
  // The look follows the settings, one step.
  function looks(st, how) {
    const k = 1 - Math.exp(-LOOK_RATE * STEP);
    st.lookDensity = toward(st.lookDensity, how.density, k); st.lookVortex = toward(st.lookVortex, how.vortex, k);
    st.lookGlow = toward(st.lookGlow, how.glow, k); st.lookDrift = toward(st.lookDrift, how.drift, 1 - Math.exp(-DRIFT_RATE * STEP));
    st.regrow = typeof how.regrow === 'number' && Number.isFinite(how.regrow) ? clamp(how.regrow, 0, 10) : 3;
  }
  // The look put on the settings as they are (when the scene starts).
  function snapLooks(st, how) {
    st.lookDensity = how.density; st.lookVortex = how.vortex; st.lookGlow = how.glow; st.lookDrift = how.drift;
  }
  // One step of the level, the syllables and the light.
  function levels(st, how) {
    const idleOn = !how.mic && how.idle;
    st.sea = settle(follow(st.sea, how.mic ? how.level : idleOn ? IDLE_SEA[0] : 0, SEA_RATE[0], SEA_RATE[1]));
    st.lift = settle(follow(st.lift, how.mic ? how.flame : idleOn ? IDLE_SEA[1] : 0, LIFT_RATE[0], LIFT_RATE[1]));
    st.trebleFloor = follow(st.trebleFloor, how.treble, FLOOR_RATE[0], FLOOR_RATE[1]);
    st.bassFloor = follow(st.bassFloor, how.bass, FLOOR_RATE[0], FLOOR_RATE[1]);
    const tre = how.mic ? clamp((how.treble - st.trebleFloor) * TREBLE * how.gain, 0, 1) : idleOn ? IDLE_LIGHT[0] + IDLE_LIGHT[1] * Math.sin(IDLE_LIGHT[2] * st.clock) : 0;
    const bas = how.mic ? clamp((how.bass - st.bassFloor) * BASS * how.gain, 0, 1) : 0;
    st.sparkle = settle(follow(st.sparkle, tre, SPARKLE_RATE[0], SPARKLE_RATE[1]));
    st.twinkle = (st.twinkle + STEP * (MOTE[3] + MOTE[4] * st.sparkle)) % TWINKLE_WRAP;
    st.bas = settle(follow(st.bas, bas, BAS_RATE[0], BAS_RATE[1]));
  }
  // ── Turns (quaternions: x, y, z, w) and matrices ────────────────────────────
  // a × b into out at o (out may be a or b).
  function qMul(out, o, a, ao, b, bo) {
    const ax = a[ao], ay = a[ao + 1], az = a[ao + 2], aw = a[ao + 3], bx = b[bo], by = b[bo + 1], bz = b[bo + 2], bw = b[bo + 3];
    out[o] = ax * bw + aw * bx + ay * bz - az * by;
    out[o + 1] = ay * bw + aw * by + az * bx - ax * bz;
    out[o + 2] = az * bw + aw * bz + ax * by - ay * bx;
    out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
    return out;
  }
  // A turn of `ang` about the unit axis (ax, ay, az), into out at o.
  function qAxis(out, o, ax, ay, az, ang) {
    const s = Math.sin(ang / 2);
    out[o] = ax * s; out[o + 1] = ay * s; out[o + 2] = az * s; out[o + 3] = Math.cos(ang / 2);
    return out;
  }
  // v turned by q (at o), into out.
  function qTurn(out, q, o, v0, v1, v2) {
    const x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
    const tx = 2 * (y * v2 - z * v1), ty = 2 * (z * v0 - x * v2), tz = 2 * (x * v1 - y * v0);
    out[0] = v0 + w * tx + y * tz - z * ty; out[1] = v1 + w * ty + z * tx - x * tz; out[2] = v2 + w * tz + x * ty - y * tx;
    return out;
  }
  // A matrix (three.js's, by columns) from a place, a turn and a scale, into out at o.
  function compose(out, o, px, py, pz, q, qo, sx, sy, sz) {
    const x = q[qo], y = q[qo + 1], z = q[qo + 2], w = q[qo + 3], x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    out[o] = (1 - (yy + zz)) * sx; out[o + 1] = (xy + wz) * sx; out[o + 2] = (xz - wy) * sx; out[o + 3] = 0;
    out[o + 4] = (xy - wz) * sy; out[o + 5] = (1 - (xx + zz)) * sy; out[o + 6] = (yz + wx) * sy; out[o + 7] = 0;
    out[o + 8] = (xz + wy) * sz; out[o + 9] = (yz - wx) * sz; out[o + 10] = (1 - (xx + yy)) * sz; out[o + 11] = 0;
    out[o + 12] = px; out[o + 13] = py; out[o + 14] = pz; out[o + 15] = 1;
    return out;
  }

  // ── The ring of toadstools ──────────────────────────────────────────────────
  // Eight voices round the back and sides of the ring, left (low) to right (high), each one toadstool or a clump that moves as one;
  // small buttons close its front. A kind, and each member's stem height, stem radius, cap radius and cap height.
  const VOICE_PLAN = [
    ['cep', [[0.5, 0.13, 0.34, 0.27]]],
    ['agaric', [[0.82, 0.08, 0.36, 0.22]]],
    ['cep', [[0.48, 0.12, 0.32, 0.25]]],
    ['agaric', [[0.8, 0.075, 0.32, 0.2]]],
    ['bell', [[0.72, 0.05, 0.26, 0.21], [0.6, 0.045, 0.21, 0.18]]],
    ['agaric', [[0.65, 0.07, 0.28, 0.18]]],
    ['bell', [[0.62, 0.048, 0.23, 0.19], [0.54, 0.044, 0.2, 0.17], [0.46, 0.04, 0.17, 0.15]]],
    ['bonnet', [[0.62, 0.038, 0.2, 0.19], [0.52, 0.035, 0.17, 0.17], [0.44, 0.032, 0.15, 0.15]]],
  ];
  const ARC = 1.92;                         // the voices stand from this far round the ring from its back (radians), on either side, evenly
  // The buttons at the front: how far round the ring (from its back, on round past the right-hand voice), and each member's stem height, stem radius, cap radius and cap height.
  const FRONT_PLAN = [
    [2.35, [[0.2, 0.035, 0.12, 0.1]]], [2.76, [[0.16, 0.03, 0.1, 0.085], [0.12, 0.026, 0.085, 0.07]]], [Math.PI, [[0.18, 0.032, 0.11, 0.09]]],
    [3.52, [[0.15, 0.03, 0.1, 0.085], [0.12, 0.026, 0.08, 0.07]]], [3.93, [[0.2, 0.034, 0.115, 0.095]]],
  ];
  const CLUMP = [[[0, 0]], [[-0.11, 0.03], [0.11, -0.03]], [[-0.13, -0.03], [0.12, -0.05], [0.01, 0.08]]];   // where a clump's members stand, along the ring and outward of it, for one, two and three
  const KIND_TOP = { cep: 0.85, agaric: 0.9, bell: 0.63, bonnet: 0.48, button: 0.84 };   // a cap's top over where its stem meets it, in its heights
  // The ring, grown from a seed: every member's voice (-1 for a button), kind, where it stands, its sizes, its own lean (x, z) and the bend of its
  // stem's top (x, z), its phase and the turn of its cap about its stem; where its clump is round the ring (0 at the left-hand voice, 1 at the last
  // button), and its turn to rise (the voices 0 to 7, the buttons 8 on from the right).
  function growRing(seed) {
    const r = rng(seed), out = [], last = FRONT_PLAN[FRONT_PLAN.length - 1][0];
    const place = (a, plan, voice, kind, order) => {
      const n = plan.length, c = CLUMP[n - 1], sa = Math.sin(a), ca = Math.cos(a);
      const tx = RING[2] * ca, tz = RING[3] * sa, tl = Math.hypot(tx, tz), nx = sa / RING[2], nz = -ca / RING[3], nl = Math.hypot(nx, nz);
      plan.forEach(([h, rs, cr, ch], k) => {
        const along = c[k][0], outward = c[k][1];
        const x = RING[0] + RING[2] * sa + along * tx / tl + outward * nx / nl, z = RING[1] - RING[3] * ca + along * tz / tl + outward * nz / nl;
        // a clump's members lean away from one another, each a little its own way
        const apart = n > 1 ? 0.09 : 0, lx = (r() - 0.5) * 0.1 + apart * Math.sign(outward || 1) * 0.6, lz = (r() - 0.5) * 0.1 - apart * Math.sign(along || 1);
        out.push({ voice, kind, x, z, h, rs, cr, ch, lean: [lx, lz], bend: [(r() - 0.5) * 0.12 * h, (r() - 0.5) * 0.08 * h], phase: r() * Math.PI * 2, spin: r() * Math.PI * 2,
          ringPos: (a + ARC) / (last + ARC), order, angle: a });
      });
    };
    VOICE_PLAN.forEach(([kind, plan], v) => place(-ARC + 2 * ARC * v / (VOICES - 1), plan, v, kind, v));
    let order = VOICES;
    for (const [a, plan] of FRONT_PLAN) { const before = out.length; place(a, plan, -1, 'button', 0); for (let k = before; k < out.length; k++) out[k].order = order++; }
    return out;
  }
  const MEMBERS = growRing(SEED + 3), NM = MEMBERS.length;
  const GROW = [0.62, 0.55, 0.15, 1.6], GROW_RATE = [6, 2.5];   // a voice grows toward (this much of the level and this of the syllables) times one and its row (at least this), at most this; at this rate up and down, a second
  const FRONT = [0.35, 1 / 3];              // the buttons grow this share of a voice that stands even, and glow this share as much
  const STRETCH = 0.4, SWELL = 0.18, TIP = 0.38, LEAN_BACK = 0.08;   // for its growth, a stem stretches, a cap swells, tips back (radians, its gills to the camera) and the stem leans back
  const SIDE = [0.04, 0.7, 0.35], BREATH = [0.014, 0.9];   // a toadstool sways side to side this far (radians) this fast, by this and its growth; its cap breathes this much this fast
  const SQUASH = [0.3, 0.14, 0.12], SQ_RATE = [16, 3.5], SQUASH_HOLD = 0.15;   // a thump squashes a cap this much lower and this much wider and its stem this much shorter, coming and going at these rates, held this long
  const DUCK = [0.12, 0.8, 0.25], SHOW = 0.42;   // the duck: it sinks from this long after the thump, over this long, up to this much later round the ring; ducked, this share of its cap's height shows
  const RISE = [0.15, 0.3, 0.15, 0.9];      // the rise: from this long after it is ready, the voices this far apart, the buttons this far apart after them, each over this long
  const RISE_WAIT = [0.06, 1.5];            // it is ready once the whirl has slowed below this (the least a whirled leaf is let go at) and no leaf still whirls; never sooner than this after the thump
  const WOBBLE = [10, 0.18, 2.4, 0.5, 0.7, 0.4];   // the wobble as a cap comes up: its pace (radians a second), damping and kick; its share in the cap's tip, the stem's lean back and its lean aside
  const GLOW = [0.06, 1];                   // a voice's gills glow this, and its growth, times how far it stands (squared) and Cap glow's share
  const LIGHT_AT = [0.12, 1.5];              // the light a voice's gills throw is this share of the way up from the floor to its largest cap, this many of its radii toward the camera

  // Where member m stands in its duck at time t: 0 up, 1 ducked.
  function dNow(st, m, t) {
    return t <= st.dAt[m] ? st.dFrom[m] : st.dFrom[m] + (st.dTo[m] - st.dFrom[m]) * ease((t - st.dAt[m]) / st.dDur[m]);
  }
  // How much member m has grown: its voice's growth, or the buttons'.
  const growOf = (st, m) => (MEMBERS[m].voice >= 0 ? st.grow[MEMBERS[m].voice] : st.frontGrow);
  const PQ = new Float64Array(8), PV = new Float64Array(3);
  // Member m posed at time t, ducked d, squashed sq, wobbling wob, into P (stemP, stemQ, stemH, capP, capQ, capS): its stem's foot, turn and height, its
  // cap's middle (where the stem meets it), turn and size.
  function poseOne(st, m, t, d, sq, wob, P) {
    const T = MEMBERS[m], stand = 1 - clamp(d, 0, 1), g = growOf(st, m) * stand;
    const swell = 1 + SWELL * g + BREATH[0] * Math.sin(BREATH[1] * t + T.phase), H = T.h * (1 + STRETCH * g - SQUASH[2] * sq);
    const lx = T.lean[0] - LEAN_BACK * g + WOBBLE[4] * wob, lz = T.lean[1] + SIDE[0] * Math.sin(SIDE[1] * t + T.phase) * (SIDE[2] + g) * stand + WOBBLE[5] * wob * Math.cos(T.phase);
    const tip = TIP * g + WOBBLE[3] * wob;
    // the stem's turn: its lean back (about x), then aside (about z)
    qAxis(PQ, 0, 0, 0, 1, lz); qAxis(PQ, 4, 1, 0, 0, lx); qMul(P.stemQ, 4 * m, PQ, 0, PQ, 4);
    // the cap's: the stem's, tipped back, turned about its own axis
    qAxis(PQ, 0, 1, 0, 0, -tip); qMul(P.capQ, 4 * m, P.stemQ, 4 * m, PQ, 0); qAxis(PQ, 4, 0, 1, 0, T.spin); qMul(P.capQ, 4 * m, P.capQ, 4 * m, PQ, 4);
    const sx = T.cr * swell * (1 + SQUASH[1] * sq), sy = T.ch * swell * (1 - SQUASH[0] * sq);
    P.capS[3 * m] = sx; P.capS[3 * m + 1] = sy; P.capS[3 * m + 2] = sx;
    qTurn(PV, P.stemQ, 4 * m, T.bend[0], H, T.bend[1]);
    const q = P.capQ, o = 4 * m, ryy = 1 - 2 * (q[o] * q[o] + q[o + 2] * q[o + 2]);   // how upright the cap stands
    const sink = clamp(d, 0, 1) * (PV[1] + KIND_TOP[T.kind] * sy * ryy - SHOW * T.ch);
    const fy = floorY(T.x, T.z) - sink;
    P.stemP[3 * m] = T.x; P.stemP[3 * m + 1] = fy; P.stemP[3 * m + 2] = T.z; P.stemH[m] = H;
    P.capP[3 * m] = T.x + PV[0]; P.capP[3 * m + 1] = fy + PV[1]; P.capP[3 * m + 2] = T.z + PV[2];
  }
  // Is the ring ready to rise: the whirl slowed and no leaf still whirling, and never soon after the thump.
  function riseReady(st) {
    if (st.clock - st.thumpAt < RISE_WAIT[1]) return false;
    return st.whirl < RISE_WAIT[0] && st.swirl === 0;
  }
  // One step of the toadstools: their growth, the rise when it is due, each one's duck, squash and wobble, and its pose.
  function toadStep(st, how) {
    const t = st.clock, kg = st.sea * GROW[0] + st.lift * GROW[1];
    for (let v = 0; v < VOICES; v++) { const g0 = st.grow[v]; st.grow[v] = settle(follow(g0, clamp(kg * Math.max(GROW[2], 1 + st.rows[v]), 0, GROW[3]), GROW_RATE[0], GROW_RATE[1])); st.growRate[v] = (st.grow[v] - g0) / STEP; }
    st.frontGrow = settle(follow(st.frontGrow, FRONT[0] * kg, GROW_RATE[0], GROW_RATE[1]));
    if (st.calmWanted && riseReady(st)) {
      st.calmWanted = false;
      for (let m = 0; m < NM; m++) {
        if (st.dTo[m] === 0) continue;   // (already rising, or waiting its turn to: left as it was)
        const o = MEMBERS[m].order;
        st.dFrom[m] = dNow(st, m, t); st.dTo[m] = 0; st.dDur[m] = RISE[3]; st.rise[m] = 1; st.kicked[m] = 0;
        st.dAt[m] = t + RISE[0] + (o < VOICES ? RISE[1] * o : RISE[1] * VOICES + RISE[2] * (o - VOICES));
      }
    }
    const sqWant = t < st.sqUntil - 1e-9 ? 1 : 0, h = STEP / 2;
    for (let m = 0; m < NM; m++) {
      st.sq[m] = settle(follow(st.sq[m], sqWant, SQ_RATE[0], SQ_RATE[1]));
      st.d[m] = dNow(st, m, t);
      if (st.rise[m] && !st.kicked[m] && t >= st.dAt[m] + st.dDur[m]) { st.kicked[m] = 1; st.wv[m] += WOBBLE[2] * (0.6 + 0.4 * MEMBERS[m].phase / (Math.PI * 2)); }
      for (let k = 0; k < 2; k++) { st.wv[m] += (-WOBBLE[0] * WOBBLE[0] * st.wob[m] - 2 * WOBBLE[1] * WOBBLE[0] * st.wv[m]) * h; st.wob[m] += st.wv[m] * h; }
      if (Math.abs(st.wob[m]) < 1e-6 && Math.abs(st.wv[m]) < 1e-5) { st.wob[m] = 0; st.wv[m] = 0; }
      poseOne(st, m, t, st.d[m], st.sq[m], st.wob[m], st);
    }
  }

  // ── The leaves ──────────────────────────────────────────────────────────────
  // Leaves fall through the light, more and faster the louder the voice, and the air turns round the ring (Autumn Leaves' vortex);
  // they lie on the litter, or on a cap a while before they slide off it. A thump's gust lifts the lying leaves into a whirl round the
  // ring, shaped to the view; as it slows they are let go and fall. A leaf goes only by sinking into the litter where it lies.
  const LEAF_MODES = { OFF: 0, AIR: 1, GROUND: 2, SWIRL: 3, CAP: 4, SINK: 5 };
  const { OFF, AIR, GROUND, SWIRL, CAP, SINK } = LEAF_MODES;
  const POOL = 520;                         // leaves in all
  const LIE = [135, 175], AIR_MOST = 70;    // lying at the start and lying at most, at Leaf density 50 (times its share); new leaves fall in only while fewer than this are in the air (a gust's whirl lets more go)
  const LEAF = [0.17, 0.09];                // a leaf's length, and up to this much more
  const FALL = [0.34, 0.18, 0.9];           // how fast a leaf falls, up to this much faster, and this much more for the level
  const DRAG = 1.8, ROCK = [0.34, 2.3, 1.6];   // how fast a leaf takes the air's speed, a second; its rocking as it falls: how far, how fast, how much it turns
  const SPAWN = [0.2, 2.6, 1.3, 0.6];       // leaves a second, times Leaf density's share: in silence, and more for the level (to this power) and for the syllables
  const GROW_IN = 0.5, SPAWN_DROP = 0.05;   // a new leaf grows from nothing over this long, coming in this far under the top of the view
  const CEIL_MARGIN = 0.1;                  // what is in the air keeps this far under the ceiling (ceilAt)
  const VORT = [0.1, 0.42, 0.5, 2.0], TURN = [0.25, 2.5], VORT_IN = 0.04;   // the air's turn round the ring (radians a second): always, for the level, for the bass, turning as one inside this radius; times this and this more of Vortex strength's share; drawn in this much
  const KEEP = [2.6, 0.97, 2.5];            // past this far from the ring's middle (in the scene's units across, depth drawn in by the ring's own proportions: 2.6 is the ring itself) the air draws a leaf back in, so fast a second for each unit past; and nothing in the air is ever past this share of the clearing's radius
  const SLIDE_TURN = 3;                   // a slide that would leave the rim past the keep line turns toward the clearing's middle at this at most, radians a second
  const LAND_S = 0.3, SINK_S = 1.6;         // a leaf lies flat over this long; one too many lying sinks into the litter over this long
  const WHIRL = [1.5, 1.3, 6];              // a thump's whirl holds this long, then slows at this rate a second (under RISE_WAIT[0] about 4 s after the thump); it builds at this rate
  const WHIRL_FIT = 4.2;                 // for a calm wait (Regrow seconds, or RISE_WAIT[1] if more) shorter than this, the whirl's hold and fall are shortened in proportion, so it has slowed by the time the wait ends
  const WHIRL_ORBIT = [0.7, 2.6], WHIRL_H = [0.25, 0.95], WHIRL_V = [0.6, 1.3], WHIRL_LIFT = 0.3, WHIRL_AIR = 1.1;   // a whirled leaf's round (as far out as this, in the same units: 0.27 to 1 of the ring's half-width), its height (a share of the room under the ceiling), its speed (this and this more for Vortex strength); the whirl lifts and turns the air too
  const RING_K = 15, RING_C = 6, RING_EASE = 0.45;   // how hard the whirl pulls a leaf to its place, how damped, eased in over this long
  const LIFT_AT = [0.05, 0.4, 0.1];         // a lying leaf is lifted this long after a thump, this much later at the ring's edge, and up to this much later again
  const HOME_N = 2;                         // leaves that come down on each ducked cap as the whirl lets go
  const CAP_HOLD = [2.5, 3.5], SLIDE_A = 1.6, SHAKE = [1.5, 1.2], LEAF_SPEED_MOST = 2.5;   // a leaf on a cap stays this long and up to this much more, then slides off (in its radii a second, a second); a cap whose voice swells faster than this a second sheds its leaves at once, from this speed; a leaf leaves a cap no faster than this
  const CAP_REST = 0.03, SETTLE = 12;       // a leaf on a cap lies this far over it, in the cap's heights, settling onto it at this rate a second
  const STEM_KEEP = [1.45, 0.6];            // a leaf keeps this many of a stem's radii from its middle (the stem's widest, at its foot): one in the air coming in stops at that edge; one inside (a stem rising past it, or up through it as it lies) is put back out at this speed at most
  const CAP_OFF = 0.2;                      // a leaf in the air that meets a cap's side or underside goes on along it with at least this speed out from it, a second
  // A new leaf, or -1.
  function freeLeaf(st) {
    for (let n = 0; n < POOL; n++) { const i = (st.leafNext + n) % POOL; if (st.mode[i] === OFF) { st.leafNext = (i + 1) % POOL; return i; } }
    return -1;
  }
  // A turn about a random axis by a random angle, for leaf i (from the wood's generator).
  function randomTurn(st, i) {
    const u = rand(st), v = rand(st), w = rand(st), a = Math.sqrt(1 - u), b = Math.sqrt(u), o = 4 * i;
    st.q[o] = a * Math.sin(2 * Math.PI * v); st.q[o + 1] = a * Math.cos(2 * Math.PI * v); st.q[o + 2] = b * Math.sin(2 * Math.PI * w); st.q[o + 3] = b * Math.cos(2 * Math.PI * w);
  }
  // A leaf in the air at (x, y, z), new (it grows in from nothing), still. Returns it, or -1.
  function dropLeaf(st, x, y, z) {
    const i = freeLeaf(st);
    if (i < 0) return -1;
    const o = 3 * i;
    st.mode[i] = AIR; st.age[i] = 0; st.fresh[i] = 1; st.born[i] = st.clock; st.fromGust[i] = 0; st.home[i] = -1; st.toad[i] = -1; st.liftAt[i] = Infinity;
    st.pos[o] = x; st.pos[o + 1] = y; st.pos[o + 2] = z; st.vel[o] = 0; st.vel[o + 1] = 0; st.vel[o + 2] = 0;
    for (let k = 0; k < 3; k++) st.spin[o + k] = (rand(st) - 0.5) * 3;
    randomTurn(st, i);
    return i;
  }
  // The flat turn of a lying leaf, face up, its own way round and a little tilted, into out at o.
  const LT = new Float64Array(8);
  function flatTurn(st, out, o) {
    qAxis(LT, 0, 0, 1, 0, rand(st) * Math.PI * 2); qAxis(LT, 4, 1, 0, 0, -Math.PI / 2 + (rand(st) - 0.5) * 0.25); qMul(out, o, LT, 0, LT, 4);
    qAxis(LT, 4, 0, 0, 1, (rand(st) - 0.5) * 0.25); qMul(out, o, out, o, LT, 4);
  }
  // Leaf i comes to lie on the floor where it is (now: at once, flat; otherwise eased flat from how it was turned over LAND_S). One that
  // comes to lie inside the keep of a stem not fully ducked (by whatever way it came down) is marked, and eased out along the litter.
  function lieLeaf(st, i, now) {
    const o = 3 * i, x = st.pos[o], z = st.pos[o + 2];
    st.footOf[i] = 0;
    if (!now) for (let k = 0; k < NM; k++) if (st.d[k] < 1 && Math.hypot(x - st.stemP[3 * k], z - st.stemP[3 * k + 2]) < STEM_KEEP[0] * MEMBERS[k].rs) { st.footOf[i] = k + 1; break; }
    st.mode[i] = GROUND; st.pos[o + 1] = floorY(x, z) + 0.006 + 0.004 * rand(st); st.vel[o] = 0; st.vel[o + 1] = 0; st.vel[o + 2] = 0;
    st.landAge[i] = now ? LAND_S : 0; st.landed[i] = st.clock; st.liftAt[i] = Infinity; st.fromGust[i] = 0; st.fresh[i] = 0; st.home[i] = -1; st.toad[i] = -1;
    for (let k = 0; k < 4; k++) st.qFrom[4 * i + k] = st.q[4 * i + k];
    flatTurn(st, st.qTo, 4 * i);
    if (now) for (let k = 0; k < 4; k++) st.q[4 * i + k] = st.qTo[4 * i + k];
  }
  const CV = new Float64Array(3), CQ = new Float64Array(8);
  // Where the place (x, y, z) is on member m's cap, as posed in P: into out, across and up in the cap's own radii and heights.
  function onCapAt(out, P, m, x, y, z) {
    const o = 4 * m;
    CQ[0] = -P.capQ[o]; CQ[1] = -P.capQ[o + 1]; CQ[2] = -P.capQ[o + 2]; CQ[3] = P.capQ[o + 3];
    qTurn(CV, CQ, 0, x - P.capP[3 * m], y - P.capP[3 * m + 1], z - P.capP[3 * m + 2]);
    out[0] = CV[0] / P.capS[3 * m]; out[1] = CV[1] / P.capS[3 * m + 1]; out[2] = CV[2] / P.capS[3 * m + 2];
    return out;
  }
  // Where a place on member m's cap is, as posed in P, from its own radii and heights (lx, ly, lz): into out.
  function fromCap(out, P, m, lx, ly, lz) {
    qTurn(out, P.capQ, 4 * m, lx * P.capS[3 * m], ly * P.capS[3 * m + 1], lz * P.capS[3 * m + 2]);
    out[0] += P.capP[3 * m]; out[1] += P.capP[3 * m + 1]; out[2] += P.capP[3 * m + 2];
    return out;
  }
  // Leaf i comes down on member m's cap at (lx, lz) of its radii: it rides it from now on, easing flat on it.
  const LC = new Float64Array(3);
  function capLeaf(st, i, m, lx, lz) {
    const T = MEMBERS[m], r = Math.hypot(lx, lz), k = 1, o = 3 * i, q4 = 4 * i;
    st.mode[i] = CAP; st.toad[i] = m; st.home[i] = -1; st.landAge[i] = 0;
    onCapAt(LC, st, m, st.pos[o], st.pos[o + 1], st.pos[o + 2]);
    st.local[o] = lx; st.local[o + 2] = lz; st.local[o + 1] = LC[1];
    st.hold[i] = CAP_HOLD[0] + CAP_HOLD[1] * rand(st); st.slide[i] = 0; st.slideIn[i] = 0; st.slideA[i] = r * k > 0.05 ? Math.atan2(lz, lx) : rand(st) * Math.PI * 2;
    CQ[0] = -st.capQ[4 * m]; CQ[1] = -st.capQ[4 * m + 1]; CQ[2] = -st.capQ[4 * m + 2]; CQ[3] = st.capQ[4 * m + 3];
    qMul(st.qFrom, q4, CQ, 0, st.q, q4);
    flatTurn(st, st.qTo, q4);
    st.vel[o] = 0; st.vel[o + 1] = 0; st.vel[o + 2] = 0;
    fromCap(LC, st, m, st.local[o], st.local[o + 1], st.local[o + 2]);
    st.pos[o] = LC[0]; st.pos[o + 1] = LC[1]; st.pos[o + 2] = LC[2];
  }
  // Leaf i into the thump's whirl, from where it is.
  function toSwirl(st, i, strength) {
    // (it carries on the turn it was drawn with: as it lay, or as it rode its cap)
    if (st.mode[i] === GROUND) lyingTurn(st, st.q, 4 * i, i, 0);
    else if (st.mode[i] === CAP) { capTurn(st, st, SQ, i, st.toad[i], 0); for (let j = 0; j < 4; j++) st.q[4 * i + j] = SQ[j]; }
    const o = 3 * i, KZ = RING[3] / RING[2], dx = st.pos[o] - RING[0], dz = (st.pos[o + 2] - RING[1]) / KZ, d = Math.hypot(dx, dz), q = 4 * i;
    st.mode[i] = SWIRL; st.age[i] = 0; st.fromGust[i] = 1; st.home[i] = -1; st.toad[i] = -1; st.liftAt[i] = Infinity;
    st.orbit[q] = Math.atan2(dz, dx); st.orbit[q + 1] = clamp(d * (0.75 + 0.5 * rand(st)), WHIRL_ORBIT[0], WHIRL_ORBIT[1]);
    st.orbit[q + 2] = WHIRL_H[0] + (WHIRL_H[1] - WHIRL_H[0]) * Math.pow(rand(st), 0.9); st.orbit[q + 3] = (0.75 + 0.6 * rand(st)) * (WHIRL_V[0] + WHIRL_V[1] * st.lookVortex) * (0.6 + 0.4 * strength);
    st.rel[i] = 0.06 + 0.3 * rand(st);
    st.vel[o + 1] += 1.0 + 1.2 * rand(st);
    for (let k = 0; k < 3; k++) st.spin[o + k] = (rand(st) - 0.5) * 12;
  }
  // Leaf i's size as drawn, `left` seconds on (its own, before the least the screen asks): a new one grows in from nothing, a sinking one shrinks.
  function leafSize(st, i, left) {
    const m = st.mode[i];
    if (m === OFF) return 0;
    let s = st.leafS[i];
    if (st.fresh[i]) s *= ease((st.clock + left - st.born[i]) / GROW_IN);
    if (m === SINK) s *= Math.max(0, 1 - (st.age[i] + left) / SINK_S);
    return s;
  }
  // The leaves laid as at the start: so many lying already (for Leaf density's share), clear of the toadstools; each leaf's own size, speed and rocking.
  function layLeaves(st, share) {
    for (const a of [st.mode, st.pos, st.vel, st.q, st.qFrom, st.qTo, st.spin, st.age, st.landAge, st.landed, st.orbit, st.rel, st.local, st.born, st.hold, st.slide, st.slideA, st.slideIn, st.fresh, st.fromGust, st.footOf]) a.fill(0);
    st.home.fill(-1); st.toad.fill(-1); st.liftAt.fill(Infinity);
    for (let i = 0; i < POOL; i++) {
      st.leafS[i] = LEAF[0] + LEAF[1] * rand(st); st.fall[i] = FALL[0] + FALL[1] * rand(st); st.seedOf[i] = rand(st);
      const ra = rand(st) * Math.PI * 2; st.rockAx[2 * i] = Math.cos(ra); st.rockAx[2 * i + 1] = Math.sin(ra);
    }
    st.leafNext = 0; st.spawned = 0; st.spawnDue = 0; st.vanished = 0; st.whirl = 0; st.whirlWant = 0; st.whirlUntil = -Infinity; st.lifted = 0; st.flying = 0;
    let n = 0;
    for (let tries = 0; tries < 6000 && n < Math.round(LIE[0] * share); tries++) {
      const a = rand(st) * Math.PI * 2, d = Math.sqrt(rand(st)) * 0.83, x = PATCH[0] + d * PATCH[2] * Math.cos(a), z = PATCH[1] + d * PATCH[3] * Math.sin(a);
      let under = d > KEEP[1];
      for (let m = 0; m < NM; m++) if (Math.hypot(x - MEMBERS[m].x, z - MEMBERS[m].z) < MEMBERS[m].cr * 0.9 + 0.05) under = true;
      if (under) continue;
      const i = n++, o = 3 * i;
      st.pos[o] = x; st.pos[o + 2] = z;
      lieLeaf(st, i, true);
      st.landed[i] = -1000 + i;
    }
    countLeaves(st);
  }
  // How many leaves there are of each kind.
  function countLeaves(st) {
    let air = 0, ground = 0, swirl = 0, cap = 0, sinking = 0, flying = 0;
    for (let i = 0; i < POOL; i++) { const m = st.mode[i]; if (m === AIR) { air++; if (st.fromGust[i]) flying++; } else if (m === GROUND) ground++; else if (m === SWIRL) { swirl++; flying++; } else if (m === CAP) cap++; else if (m === SINK) sinking++; }
    st.air = air; st.ground = ground; st.swirl = swirl; st.cap = cap; st.sinking = sinking; st.flying = flying;
  }
  // The air's turn round the ring now (radians a second at the ring's middle).
  function airTurn(st) {
    return (TURN[0] + TURN[1] * st.lookVortex) * (VORT[0] + VORT[1] * st.sea + VORT[2] * st.bas) + WHIRL_AIR * st.whirl * (WHIRL_V[0] + WHIRL_V[1] * st.lookVortex);
  }
  // Keep a place in the air on the clearing and under the top of the view: into P.pos at o, its speed in V at o. Returns how far under that top it is.
  function keepIn(P, V, o) {
    const r = patchRho(P[o], P[o + 2]);
    if (r > KEEP[1]) {
      const k = KEEP[1] / r, dx = (P[o] - PATCH[0]) / PATCH[2], dz = (P[o + 2] - PATCH[1]) / PATCH[3];
      P[o] = PATCH[0] + (P[o] - PATCH[0]) * k; P[o + 2] = PATCH[1] + (P[o + 2] - PATCH[1]) * k;
      const nx = dx / PATCH[2], nz = dz / PATCH[3], nl = Math.hypot(nx, nz), out = (V[o] * nx + V[o + 2] * nz) / nl;
      if (out > 0) { V[o] -= out * nx / nl; V[o + 2] -= out * nz / nl; }
    }
    const cy = ceilAt(P[o], P[o + 2]) - CEIL_MARGIN;
    if (P[o + 1] > cy) { P[o + 1] = cy; if (V[o + 1] > 0) V[o + 1] = 0; }
    return cy - P[o + 1];
  }
  const SW = new Float64Array(3), SQ = new Float64Array(4);
  // Turn leaf i by its spin (times mul) and its rocking for one step.
  function spinLeaf(st, i, mul, rockTurn) {
    const o = 3 * i, wx = st.spin[o] * mul + rockTurn * st.rockAx[2 * i + 1], wy = st.spin[o + 1] * mul, wz = st.spin[o + 2] * mul - rockTurn * st.rockAx[2 * i], w = Math.sqrt(wx * wx + wy * wy + wz * wz);
    if (w > 1e-7) { qAxis(SQ, 0, wx / w, wy / w, wz / w, w * STEP); qMul(st.q, 4 * i, SQ, 0, st.q, 4 * i); }
  }
  const PL = new Float64Array(3), PP = new Float64Array(3);
  // One step of the leaves: new ones fall in; each in the air, lying, whirling, on a cap or sinking; too many lying sink.
  function stepLeaves(st, how) {
    const t = st.clock, KZ = RING[3] / RING[2];
    // (is any toadstool part way up or down? only then is a lying leaf tested against the stems, besides one marked as it lay)
    let partWay = false;
    for (let k = 0; k < NM; k++) if (st.d[k] > 0 && st.d[k] < 1) partWay = true;
    // The whirl: held a while after a thump, then it slows; both fitted inside the calm wait Regrow seconds asks for now (so they follow the
    // setting as it moves: the whirl itself never jumps, it only holds and slows at what is asked)
    const quick = clamp(Math.max(st.regrow, RISE_WAIT[1]) / WHIRL_FIT, 0, 1);
    st.whirlUntil = st.thumpAt + WHIRL[0] * quick; st.whirlFall = WHIRL[1] / quick;
    // (the rise due, the calm wait over and the floor past, and the whirl still up, as when Regrow seconds was raised after the calm or a page
    // stall brought the calm early: its hold ends and it slows at its quickest, as at Regrow seconds 1.5 or less, and the rise follows)
    if (st.calmWanted && st.clock - st.thumpAt >= RISE_WAIT[1]) { st.whirlUntil = Math.min(st.whirlUntil, st.clock); st.whirlFall = WHIRL[1] * WHIRL_FIT / RISE_WAIT[1]; }
    if (st.clock >= st.whirlUntil) st.whirlWant = settle(st.whirlWant * Math.exp(-st.whirlFall * STEP));
    st.whirl = settle(follow(st.whirl, st.whirlWant, WHIRL[2], 2 * st.whirlFall));
    const omega = airTurn(st), spinMul = 0.4 * (1 + 3 * st.sparkle), drag = 1 - Math.exp(-DRAG * STEP);
    // New leaves, just under the top of the view.
    st.spawnDue += st.lookDensity * (SPAWN[0] + SPAWN[1] * Math.pow(st.sea, SPAWN[2]) + SPAWN[3] * st.lift) * STEP;
    let n = Math.floor(st.spawnDue);
    st.spawnDue -= n;
    if (st.air >= AIR_MOST * st.lookDensity) n = 0;
    for (; n > 0; n--) {
      const a = rand(st) * Math.PI * 2, d = Math.sqrt(rand(st)) * 2.4, x = RING[0] + d * Math.cos(a), z = RING[1] + KZ * d * Math.sin(a);
      const i = dropLeaf(st, x, ceilAt(x, z) - CEIL_MARGIN - SPAWN_DROP, z);
      if (i < 0) break;
      st.vel[3 * i + 1] = -0.5 * st.fall[i]; st.spawned++;
    }
    let oldest = -1;
    st.wasMode.set(st.mode);
    for (let i = 0; i < POOL; i++) {
      const m = st.mode[i], o = 3 * i;
      if (m === OFF) continue;
      st.age[i] += STEP;
      if (st.fresh[i] && st.clock - st.born[i] >= GROW_IN - 1e-9) st.fresh[i] = 0;
      if (m === AIR) {
        const x = st.pos[o], z = st.pos[o + 2], dx = x - RING[0], dz = (z - RING[1]) / KZ, r = Math.sqrt(dx * dx + dz * dz) || 1e-6, seed = st.seedOf[i];
        const vt = omega * Math.min(r, VORT[3]), vr = VORT_IN * omega * r + (r > KEEP[0] ? (r - KEEP[0]) * KEEP[2] : 0), rock = ROCK[0] * Math.cos(ROCK[1] * t + seed * 40);
        let tx = (-dz / r) * vt - (dx / r) * vr + st.rockAx[2 * i] * rock, tz = KZ * ((dx / r) * vt - (dz / r) * vr) + st.rockAx[2 * i + 1] * rock * KZ;
        const ty = -st.fall[i] * (1 + FALL[2] * st.sea) * (0.7 + 0.3 * Math.abs(Math.sin(ROCK[1] * t + seed * 40))) + WHIRL_LIFT * st.whirl;
        // (it steers home to a ducked cap only while that cap is ducked: once it starts to rise, it falls as any other)
        if (st.home[i] >= 0 && st.dTo[st.home[i]] !== 1) st.home[i] = -1;
        const h = st.home[i];
        if (h >= 0) { const hx = st.capP[3 * h] - x, hz = st.capP[3 * h + 2] - z, hd = Math.hypot(hx, hz), sp = Math.min(1.4, 2.6 * hd); tx = hd > 1e-6 ? hx / hd * sp : 0; tz = hd > 1e-6 ? hz / hd * sp : 0; }
        st.vel[o] += (tx - st.vel[o]) * drag; st.vel[o + 1] += (ty - st.vel[o + 1]) * drag; st.vel[o + 2] += (tz - st.vel[o + 2]) * drag;
        const py = st.pos[o + 1];   // (where it was: x, py, z)
        st.pos[o] += st.vel[o] * STEP; st.pos[o + 1] += st.vel[o + 1] * STEP; st.pos[o + 2] += st.vel[o + 2] * STEP;
        keepIn(st.pos, st.vel, o);
        // a standing stem is in its way: inside one (between its foot and its cap, or come down below its foot's height, at its foot), it is
        // put back outside, its speed into the stem taken away: one that came in this step stops at the edge (no further back than it came),
        // one already inside (a stem rising past it) gently
        for (let k = 0; k < NM; k++) {
          const T = MEMBERS[k], fy = st.stemP[3 * k + 1], cy = st.capP[3 * k + 1], ly = st.pos[o + 1];
          if (ly > cy || Math.abs(st.pos[o] - T.x) > 0.7 || Math.abs(st.pos[o + 2] - T.z) > 0.7) continue;
          const u = Math.max(0, (ly - fy) / (cy - fy)), ax = st.stemP[3 * k] + (st.capP[3 * k] - st.stemP[3 * k]) * u, az = st.stemP[3 * k + 2] + (st.capP[3 * k + 2] - st.stemP[3 * k + 2]) * u;
          const ex = st.pos[o] - ax, ez = st.pos[o + 2] - az, e = Math.hypot(ex, ez), keep = STEM_KEEP[0] * T.rs;
          if (e >= keep) continue;
          const was = Math.sqrt((x - ax) * (x - ax) + (z - az) * (z - az)), ux = e > 1e-9 ? ex / e : 1, uz = e > 1e-9 ? ez / e : 0, into = st.vel[o] * ux + st.vel[o + 2] * uz;
          const out = was >= keep ? keep - e : Math.min(keep - e, STEM_KEEP[1] * STEP);
          st.pos[o] += ux * out; st.pos[o + 2] += uz * out;
          if (into < 0) { st.vel[o] -= into * ux; st.vel[o + 2] -= into * uz; }
        }
        spinLeaf(st, i, spinMul, ROCK[2] * Math.sin(ROCK[1] * t + seed * 40));
        // it comes down on a cap (through its top, never from under its rim), or on the floor; the step is swept, so a leaf that crossed a
        // cap's top during it (a thin cap, a fast leaf) comes down where it crossed; and it is kept out of every cap's body
        const nx = st.pos[o], ny = st.pos[o + 1], nz = st.pos[o + 2], falling = st.vel[o + 1] < 0;
        let landed = false, pushed = false, pushedBy = 0;
        for (let k = 0; k < NM && !landed; k++) {
          const R = st.capS[3 * k], cx = st.capP[3 * k], cy = st.capP[3 * k + 1], cz = st.capP[3 * k + 2];
          if (Math.min((nx - cx) * (nx - cx) + (nz - cz) * (nz - cz), (x - cx) * (x - cx) + (z - cz) * (z - cz)) > 1.2 * R * R) continue;
          if (Math.min(ny, py) > cy + R || Math.max(ny, py) < cy - R) continue;   // (well over it or under it)
          onCapAt(PL, st, k, nx, ny, nz);
          const T = MEMBERS[k], rl = Math.hypot(PL[0], PL[2]), top = capTop(T.kind, Math.min(rl, 1)), surf = top + CAP_REST;
          if (falling || h === k) {
            if (rl < 0.8 && PL[1] <= surf && PL[1] > surf - 0.15) { capLeaf(st, i, k, PL[0], PL[2]); landed = true; continue; }
            if (PL[1] > surf) continue;
            onCapAt(PP, st, k, x, py, z);
            const above = PP[1] - (capTop(T.kind, Math.hypot(PP[0], PP[2])) + CAP_REST);
            if (above > 0) {
              const f = above / (above + surf - PL[1]), lx = PP[0] + (PL[0] - PP[0]) * f, lz = PP[2] + (PL[2] - PP[2]) * f;
              if (Math.hypot(lx, lz) < 0.8) { st.pos[o] = x + (nx - x) * f; st.pos[o + 1] = py + (ny - py) * f; st.pos[o + 2] = z + (nz - z) * f; capLeaf(st, i, k, lx, lz); landed = true; continue; }
            }
          }
          // inside the cap's body (under its top, over its underside, within its rim): out the nearest way
          P0V[0] = x; P0V[1] = py; P0V[2] = z;
          const out = outOfCap(st, i, k, PL, P0V);
          if (out === 2) landed = true; else if (out === 1) { pushed = true; pushedBy |= 1 << k; }
        }
        // (put out of one cap of a clump, it may be in its neighbour: the other caps are tried once more; a cap moves it once a step)
        if (pushed && !landed) for (let k = 0; k < NM && !landed; k++) {
          if (pushedBy & (1 << k)) continue;
          const R = st.capS[3 * k], cx = st.capP[3 * k], cy = st.capP[3 * k + 1], cz = st.capP[3 * k + 2], qx = st.pos[o], qy = st.pos[o + 1], qz = st.pos[o + 2];
          if ((qx - cx) * (qx - cx) + (qz - cz) * (qz - cz) > 1.2 * R * R || Math.abs(qy - cy) > R) continue;
          onCapAt(PL, st, k, qx, qy, qz);
          P0V[0] = x; P0V[1] = py; P0V[2] = z;
          if (outOfCap(st, i, k, PL, P0V) === 2) landed = true;
        }
        if (!landed && ny <= floorY(nx, nz) + 0.012) lieLeaf(st, i, false);
      } else if (m === GROUND) {
        if (st.landAge[i] < LAND_S) st.landAge[i] = Math.min(LAND_S, st.landAge[i] + STEP);
        if (st.clock >= st.liftAt[i]) { toSwirl(st, i, 1); continue; }
        // a stem coming up through it (rising from its duck), or the stem it came to lie inside the keep of: it is eased out along the litter,
        // as gently as one in the air (only a stem part way up is tested, and the one it was marked for as it came to lie: one standing never
        // comes up through a lying leaf, one ducked is under the litter)
        const fo = st.footOf[i];
        if (partWay || fo) for (let k = 0; k < NM; k++) {
          if ((st.d[k] >= 1 || st.d[k] <= 0) && fo !== k + 1) continue;
          const ex = st.pos[o] - st.stemP[3 * k], ez = st.pos[o + 2] - st.stemP[3 * k + 2];
          if (Math.abs(ex) > 0.7 || Math.abs(ez) > 0.7) continue;
          const e = Math.sqrt(ex * ex + ez * ez), keep = STEM_KEEP[0] * MEMBERS[k].rs;
          if (e >= keep - 1e-9) { if (st.footOf[i] === k + 1) st.footOf[i] = 0; continue; }
          const ux = e > 1e-9 ? ex / e : 1, uz = e > 1e-9 ? ez / e : 0, out = Math.min(keep - e, STEM_KEEP[1] * STEP), above = st.pos[o + 1] - floorY(st.pos[o], st.pos[o + 2]);
          st.pos[o] += ux * out; st.pos[o + 2] += uz * out; st.pos[o + 1] = floorY(st.pos[o], st.pos[o + 2]) + above;
        }
        if (st.liftAt[i] === Infinity && (oldest < 0 || st.landed[i] < st.landed[oldest])) oldest = i;
      } else if (m === SWIRL) {
        const q = 4 * i, seed = st.seedOf[i];
        st.orbit[q] += st.orbit[q + 3] * (0.25 + st.whirl) * STEP;
        const a = st.orbit[q], R = st.orbit[q + 1], tx = RING[0] + R * Math.cos(a), tz = RING[1] + KZ * R * Math.sin(a), fy = floorY(tx, tz);
        const room = Math.max(0.15, ceilAt(tx, tz) - CEIL_MARGIN - fy), ty = fy + room * Math.min(0.98, st.orbit[q + 2] * (0.35 + 0.65 * st.whirl) + 0.08 * Math.sin(2 * a + seed * 20) * st.whirl);
        const kk = RING_K * ease(st.age[i] / RING_EASE);
        st.vel[o] += (kk * (tx - st.pos[o]) - RING_C * st.vel[o]) * STEP;
        st.vel[o + 1] += (kk * (ty - st.pos[o + 1]) - RING_C * st.vel[o + 1]) * STEP;
        st.vel[o + 2] += (kk * (tz - st.pos[o + 2]) - RING_C * st.vel[o + 2]) * STEP;
        st.pos[o] += st.vel[o] * STEP; st.pos[o + 1] += st.vel[o + 1] * STEP; st.pos[o + 2] += st.vel[o + 2] * STEP;
        const ly = floorY(st.pos[o], st.pos[o + 2]) + 0.02;
        if (st.pos[o + 1] < ly) { st.pos[o + 1] = ly; st.vel[o + 1] = Math.max(0, st.vel[o + 1]); }
        keepIn(st.pos, st.vel, o);
        spinLeaf(st, i, 0.5 + st.whirl, 0);
        // let go as the whirl slows: it falls, and a few come down on the ducked caps
        if (st.whirl < st.rel[i] && st.clock > st.whirlUntil) {
          st.mode[i] = AIR; st.age[i] = GROW_IN;
          for (let k = 0; k < NM; k++) if (st.dTo[k] === 1 && st.homes[k] < HOME_N && Math.hypot(st.pos[o] - st.capP[3 * k], st.pos[o + 2] - st.capP[3 * k + 2]) < 1.3) { st.home[i] = k; st.homes[k]++; break; }
        }
      } else if (m === CAP) {
        const k = st.toad[i], T = MEMBERS[k], v = T.voice;
        if (st.landAge[i] < LAND_S) st.landAge[i] = Math.min(LAND_S, st.landAge[i] + STEP);
        st.hold[i] -= STEP;
        // it slides off after a while, or at once when its toadstool swells sharply or rises from the litter
        if (st.slide[i] === 0 && ((v >= 0 && st.growRate[v] > SHAKE[0]) || (st.rise[k] && st.d[k] < 0.98 && st.d[k] > 0))) st.slide[i] = SHAKE[1];
        if (st.slide[i] === 0 && st.hold[i] <= 0) st.slide[i] = 1e-6;
        if (st.slide[i] > 0 && !st.slideIn[i]) {
          // it slides off the side of the cap toward the clearing's middle, so that it leaves the cap over the clearing
          CQ[0] = -st.capQ[4 * k]; CQ[1] = -st.capQ[4 * k + 1]; CQ[2] = -st.capQ[4 * k + 2]; CQ[3] = st.capQ[4 * k + 3];
          qTurn(CV, CQ, 0, PATCH[0] - st.capP[3 * k], 0, PATCH[1] - st.capP[3 * k + 2]);
          const inA = Math.atan2(CV[2], CV[0]), off = Math.atan2(Math.sin(st.slideA[i] - inA), Math.cos(st.slideA[i] - inA));
          st.slideA[i] = inA + clamp(off, -Math.PI / 3, Math.PI / 3); st.slideIn[i] = 1;
          // (one that would leave the rim past the clearing's keep line, or within 0.06 of it, slides straight toward the middle instead)
          const px = st.local[o], pz = st.local[o + 2], dx = Math.cos(st.slideA[i]), dz = Math.sin(st.slideA[i]), pd = px * dx + pz * dz, tx = -pd + Math.sqrt(Math.max(0, pd * pd - (px * px + pz * pz - 1)));
          fromCap(LC, st, k, px + tx * dx, capTop(T.kind, 1) + CAP_REST, pz + tx * dz);
          if (patchRho(LC[0], LC[2]) > KEEP[1] - 0.06) st.slideA[i] = inA;
        } else if (st.slide[i] > 0) {
          // (and every step it runs: if it would now leave the rim past the keep line, or within 0.06 of it, its cap having carried it out,
          // its way turns toward the middle, at most SLIDE_TURN radians a second)
          const px = st.local[o], pz = st.local[o + 2], dx = Math.cos(st.slideA[i]), dz = Math.sin(st.slideA[i]), pd = px * dx + pz * dz, tx = -pd + Math.sqrt(Math.max(0, pd * pd - (px * px + pz * pz - 1)));
          fromCap(LC, st, k, px + tx * dx, capTop(T.kind, 1) + CAP_REST, pz + tx * dz);
          if (patchRho(LC[0], LC[2]) > KEEP[1] - 0.06) {
            CQ[0] = -st.capQ[4 * k]; CQ[1] = -st.capQ[4 * k + 1]; CQ[2] = -st.capQ[4 * k + 2]; CQ[3] = st.capQ[4 * k + 3];
            qTurn(CV, CQ, 0, PATCH[0] - st.capP[3 * k], 0, PATCH[1] - st.capP[3 * k + 2]);
            const inA = Math.atan2(CV[2], CV[0]), off = Math.atan2(Math.sin(inA - st.slideA[i]), Math.cos(inA - st.slideA[i]));
            st.slideA[i] += clamp(off, -SLIDE_TURN * STEP, SLIDE_TURN * STEP);
          }
        }
        let r = Math.hypot(st.local[o], st.local[o + 2]);
        // (it settles onto the cap's top, at SETTLE a second)
        st.local[o + 1] += (capTop(T.kind, Math.min(r, 1)) + CAP_REST - st.local[o + 1]) * (1 - Math.exp(-SETTLE * STEP));
        if (st.slide[i] > 0) {
          st.slide[i] += SLIDE_A * STEP;
          const r0 = Math.min(r, 1);
          st.local[o] += Math.cos(st.slideA[i]) * st.slide[i] * STEP; st.local[o + 2] += Math.sin(st.slideA[i]) * st.slide[i] * STEP;
          r = Math.hypot(st.local[o], st.local[o + 2]); st.local[o + 1] += capTop(T.kind, Math.min(r, 1)) - capTop(T.kind, r0);
        }
        fromCap(LC, st, k, st.local[o], st.local[o + 1], st.local[o + 2]);
        const fl = floorY(LC[0], LC[2]);
        if (LC[1] <= fl + 0.012) {
          // a ducked cap: where it slides down to the litter, it lies, once clear of the stem's foot (until then it slides on over the litter)
          const fx = LC[0] - st.stemP[3 * k], fz = LC[2] - st.stemP[3 * k + 2], keep = STEM_KEEP[0] * T.rs;
          if (fx * fx + fz * fz < keep * keep) LC[1] = fl + 0.012;
        }
        if (LC[1] <= fl + 0.012 - 1e-12) {
          st.pos[o] = LC[0]; st.pos[o + 2] = LC[2]; capTurn(st, st, SQ, i, k, 0); for (let j = 0; j < 4; j++) st.q[4 * i + j] = SQ[j];
          lieLeaf(st, i, false);
          continue;
        }
        if (r >= 1) {
          // off the rim: into the air at the speed it had, its turn as it lay
          let vx = (LC[0] - st.pos[o]) / STEP, vy = (LC[1] - st.pos[o + 1]) / STEP, vz = (LC[2] - st.pos[o + 2]) / STEP;
          const sp = Math.sqrt(vx * vx + vy * vy + vz * vz); if (sp > LEAF_SPEED_MOST) { vx *= LEAF_SPEED_MOST / sp; vy *= LEAF_SPEED_MOST / sp; vz *= LEAF_SPEED_MOST / sp; }
          capTurn(st, st, SQ, i, k, 0); for (let j = 0; j < 4; j++) st.q[4 * i + j] = SQ[j];
          st.mode[i] = AIR; st.age[i] = GROW_IN; st.toad[i] = -1; st.vel[o] = vx; st.vel[o + 1] = vy; st.vel[o + 2] = vz;
          for (let j = 0; j < 3; j++) st.spin[o + j] = (rand(st) - 0.5) * 6;
          st.pos[o] = LC[0]; st.pos[o + 1] = LC[1]; st.pos[o + 2] = LC[2];
          // (off the rim into a neighbouring cap's body, it is put out of it there and then)
          for (let q = 0; q < NM; q++) { if (q === k) continue; const R = st.capS[3 * q], cx = st.capP[3 * q], cy = st.capP[3 * q + 1], cz = st.capP[3 * q + 2];
            if ((LC[0] - cx) * (LC[0] - cx) + (LC[2] - cz) * (LC[2] - cz) > 1.2 * R * R || Math.abs(LC[1] - cy) > R) continue;
            onCapAt(PL, st, q, st.pos[o], st.pos[o + 1], st.pos[o + 2]); if (outOfCap(st, i, q, PL, null) === 2) break; }
          continue;
        }
        st.pos[o] = LC[0]; st.pos[o + 1] = LC[1]; st.pos[o + 2] = LC[2];
      } else if (m === SINK) {
        if (st.landAge[i] < LAND_S) st.landAge[i] = Math.min(LAND_S, st.landAge[i] + STEP);
        if (st.age[i] >= SINK_S - 1e-9) st.mode[i] = OFF;
      }
    }
    // (the caps as posed now, for the next step's leaves to be met against)
    st.capP0.set(st.capP); st.capQ0.set(st.capQ); st.capS0.set(st.capS);
    // (a leaf goes only by sinking into the litter: one gone from anywhere else is counted, and should never be)
    for (let i = 0; i < POOL; i++) if (st.mode[i] === OFF && st.wasMode[i] !== OFF && st.wasMode[i] !== SINK) st.vanished++;
    countLeaves(st);
    // Too many lying: the one that landed first sinks into the litter.
    if (st.ground > LIE[1] * st.lookDensity && oldest >= 0) { st.mode[oldest] = SINK; st.age[oldest] = 0; countLeaves(st); }
  }
  const CT = new Float64Array(4);
  // Leaf i's turn on member k's cap as posed in P (its own on the cap, eased flat on it over LAND_S, `left` seconds on), into out.
  function capTurn(st, P, out, i, k, left) {
    qSlerp(CT, st.qFrom, 4 * i, st.qTo, 4 * i, ease((st.landAge[i] + left) / LAND_S));
    return qMul(out, 0, P.capQ, 4 * k, CT, 0);
  }
  const LQ = new Float64Array(4);
  // Leaf i's turn as it lies (eased flat over LAND_S from how it landed, `left` seconds on), into out at o.
  function lyingTurn(st, out, o, i, left) {
    const u = (st.landAge[i] + left) / LAND_S, q = 4 * i;
    if (u >= 1) { out[o] = st.qTo[q]; out[o + 1] = st.qTo[q + 1]; out[o + 2] = st.qTo[q + 2]; out[o + 3] = st.qTo[q + 3]; return out; }
    qSlerp(LQ, st.qFrom, q, st.qTo, q, ease(u));
    out[o] = LQ[0]; out[o + 1] = LQ[1]; out[o + 2] = LQ[2]; out[o + 3] = LQ[3];
    return out;
  }
  // Between two turns (at ao and bo), u of the way, the shorter way round, into out.
  function qSlerp(out, a, ao, b, bo, u) {
    let bx = b[bo], by = b[bo + 1], bz = b[bo + 2], bw = b[bo + 3], c = a[ao] * bx + a[ao + 1] * by + a[ao + 2] * bz + a[ao + 3] * bw;
    if (c < 0) { c = -c; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    let k0 = 1 - u, k1 = u;
    if (c < 0.9999) { const th = Math.acos(Math.min(1, c)), s = Math.sin(th); k0 = Math.sin((1 - u) * th) / s; k1 = Math.sin(u * th) / s; }
    out[0] = a[ao] * k0 + bx * k1; out[1] = a[ao + 1] * k0 + by * k1; out[2] = a[ao + 2] * k0 + bz * k1; out[3] = a[ao + 3] * k0 + bw * k1;
    const l = Math.hypot(out[0], out[1], out[2], out[3]); out[0] /= l; out[1] /= l; out[2] /= l; out[3] /= l;
    return out;
  }

  // ── Spores and motes ────────────────────────────────────────────────────────
  // A thump puffs a cloud of spores from under every cap that stands: fine dust, and a quarter of a faint haze that swells. Each puff billows
  // up and out, then the cloud drifts round with the air as one body, drawn in toward the ring's middle, each spore wandering a little its own
  // way; it rises gently where there is room and sinks a little where there is not, and thins away, fading out toward the top of the view and
  // toward the clearing's wall rather than gathering there. A cap high in the view, with little room over it, sends its puff out and down
  // along its rim instead. A spore's opacity as drawn follows what its age, room and place make it at a bounded rate, so it never jumps.
  // Motes drift in the shaft of light, twinkling for the treble.
  const SPORE_POOL = 2400, SPORE_N = 170;   // spores in the pool; a cap of radius 0.36 puffs this many (and 10 more), a smaller one fewer (to the power 0.8)
  const SPORE_DRAG = 1.8, SPORE_RISE = 0.06, SPORE_SWIRL = 0.2, SPORE_IN = 0.3;   // a spore takes the air's speed at this, a second; rises at this where it has room; goes round at this share of the air's turn; comes in over this long
  const SPORE_PULL = [0.15, 2.6];           // drawn in toward the ring's middle at this share of the air's turn, and hard past this (the ring, in its own widths)
  const SPORE_ROOM = [0.05, 0.35, 0.35, 0.3]; // near the top of the view: gone within the first, whole past the second; it rises where it has more room than the third and sinks a little where it has less (over the fourth)
  const SPORE_WALL = [0.84, 0.95];          // toward the clearing's wall: whole inside the first share of its radius, gone past the second
  const SPORE_WANDER = 0.07;                // each wanders its own way at up to this, a second
  const SPORE_HIGH = [0.35, 0.8];          // a cap with no more room under the top of the view than the first puffs out and down along its rim (its spores' upward speed turned down); one with the first and the second or more, up and out; between the two, between
  const SPORE_SHOW = 2.4;               // a spore's opacity as drawn moves toward what its age, room and place make it at this at most, a second (so it never jumps, however they combine)
  const KIND_INDEX = { cep: 0, agaric: 1, bell: 2, bonnet: 3, button: 4 }, KIND_NAMES = ['cep', 'agaric', 'bell', 'bonnet', 'button'];
  const SP = new Float64Array(3), AXV = new Float64Array(3), EV = new Float64Array(3), CQP = new Float64Array(3), CQE = new Float64Array(3), P0V = new Float64Array(3), WAS = { capP: null, capQ: null, capS: null };
  // How many spores member m puffs, as strong as `strength`.
  function sporeCount(m, strength) {
    return Math.round(SPORE_N * strength * Math.pow(MEMBERS[m].cr / 0.36, 0.8) + 10);
  }
  // Member m puffs its spores, as strong as `strength` (and `share` of them, when the pool is short).
  function sporePuff(st, m, strength, share = 1) {
    const T = MEMBERS[m], n = Math.max(1, Math.round(sporeCount(m, strength) * share)), big = Math.sqrt(T.cr / 0.36);
    // a cap high in the view, with little room over it, sends its spores out and down along its rim; one with room, up and out; between the
    // two, that share of them down (each as fast as it would go up), so every puff has height
    const capRoom = ceilAt(st.capP[3 * m], st.capP[3 * m + 2]) - CEIL_MARGIN - st.capP[3 * m + 1], high = 1 - clamp((capRoom - SPORE_HIGH[0]) / SPORE_HIGH[1], 0, 1);
    qTurn(AXV, st.capQ, 4 * m, 0, 1, 0);   // (the cap's axis)
    for (let j = 0; j < n; j++) {
      let i = -1;
      for (let k = 0; k < SPORE_POOL; k++) { const c = (st.sporeNext + k) % SPORE_POOL; if (!st.sporeOn[c]) { i = c; st.sporeNext = (c + 1) % SPORE_POOL; break; } }
      if (i < 0) return;
      // from under the cap and round its rim, with some depth (a cloud, not a ring), billowing out each its own way, up (or down, high in the view)
      let a = rand(st) * Math.PI * 2;
      const haze = j % 4 === 0, rr = 0.15 + 0.85 * rand(st), o = 3 * i, ly = -0.45 + 1.1 * rand(st);
      fromCap(SP, st, m, rr * Math.cos(a), ly, rr * Math.sin(a));
      // (one that would be past the clearing's keep line, a cap at the back reaching over it, is born on the other side of its cap)
      if (patchRho(SP[0], SP[2]) > KEEP[1]) { a += Math.PI; fromCap(SP, st, m, rr * Math.cos(a), ly, rr * Math.sin(a)); }
      // it sets off outward from where it is born: across, along its offset from the cap's axis
      const ox = SP[0] - st.capP[3 * m], oy = SP[1] - st.capP[3 * m + 1], oz = SP[2] - st.capP[3 * m + 2], along = ox * AXV[0] + oy * AXV[1] + oz * AXV[2];
      const px = ox - along * AXV[0], pz = oz - along * AXV[2], pl = Math.sqrt(px * px + pz * pz) || 1e-9, down = ((j + 0.5) * 0.6180339887498949) % 1 < high;
      const out = (0.08 + 0.3 * rand(st)) * (0.5 + 0.5 * big) * strength * (haze ? 0.7 : 1), up = (0.05 + 1.1 * rand(st)) * (0.6 + 0.4 * big) * strength;
      st.sporeOn[i] = 1; st.sporeAge[i] = -0.1 * rand(st); st.sporeLife[i] = (haze ? 3.2 : 2.2) + 2.0 * rand(st);
      st.sporePos[o] = SP[0]; st.sporePos[o + 1] = SP[1]; st.sporePos[o + 2] = SP[2];
      st.sporeVel[o] = px / pl * out; st.sporeVel[o + 1] = down ? -up : up; st.sporeVel[o + 2] = pz / pl * out;
      if (haze) { st.sporeSize[i] = (0.06 + 0.07 * rand(st)) * (0.6 + 0.4 * big); st.sporeGrow[i] = 0.02 + 0.025 * rand(st); st.sporePeak[i] = 0.08 + 0.06 * rand(st); }
      else { st.sporeSize[i] = (0.014 + 0.018 * rand(st)) * (0.7 + 0.3 * big); st.sporeGrow[i] = 0.003 + 0.006 * rand(st); st.sporePeak[i] = 0.36 + 0.3 * rand(st); }
      st.sporeRoom[i] = keepIn(st.sporePos, st.sporeVel, o); st.sporeSeed[i] = rand(st) * Math.PI * 2; st.sporeShow[i] = 0;
      st.sporeKind[i] = KIND_INDEX[T.kind]; st.sporeFrom[i] = m; st.spores++;
    }
  }
  // How opaque spore i is as drawn: what it was a step before, moved toward sporeTarget at SPORE_SHOW a second at most.
  function sporeAlpha(st, i) {
    return !st.sporeOn[i] || st.sporeAge[i] < 0 ? 0 : st.sporeShow[i];
  }
  // How opaque spore i would be: it comes in over SPORE_IN and fades out over the last two thirds of its life, and toward the top of the view and the clearing's wall.
  function sporeTarget(st, i) {
    const a = st.sporeAge[i], l = st.sporeLife[i];
    if (!st.sporeOn[i] || a < 0) return 0;
    return st.sporePeak[i] * sstep(0, SPORE_IN, a) * (1 - sstep(0.35 * l, l, a)) * sstep(SPORE_ROOM[0], SPORE_ROOM[1], st.sporeRoom[i]) * (1 - sstep(SPORE_WALL[0], SPORE_WALL[1], patchRho(st.sporePos[3 * i], st.sporePos[3 * i + 2])));
  }
  // One step of the spores.
  function stepSpores(st, omega) {
    const sd = Math.exp(-SPORE_DRAG * STEP), KZ = RING[3] / RING[2], most = SPORE_SHOW * STEP;
    let on = 0;
    for (let i = 0; i < SPORE_POOL; i++) {
      if (!st.sporeOn[i]) continue;
      const o = 3 * i;
      st.sporeAge[i] += STEP;
      if (st.sporeAge[i] >= st.sporeLife[i] - 1e-9) { st.sporeOn[i] = 0; continue; }
      on++;
      if (st.sporeAge[i] < 0) continue;
      // round with the air as one body (no shear), drawn in toward the ring's middle, wandering its own way; rising where there is room
      const dx = st.sporePos[o] - RING[0], dz = (st.sporePos[o + 2] - RING[1]) / KZ, r = Math.sqrt(dx * dx + dz * dz) || 1e-6, age = st.sporeAge[i], s = st.sporeSeed[i];
      const vt = SPORE_SWIRL * omega * r, vr = SPORE_PULL[0] * Math.abs(omega) * r + (r > SPORE_PULL[1] ? (r - SPORE_PULL[1]) * KEEP[2] : 0), room = st.sporeRoom[i];
      const tx = (-dz / r) * vt - (dx / r) * vr + SPORE_WANDER * Math.sin(1.3 * age + s), tz = KZ * ((dx / r) * vt - (dz / r) * vr) + SPORE_WANDER * Math.cos(1.1 * age + 2 * s);
      const ty = SPORE_RISE * clamp((room - SPORE_ROOM[2]) / SPORE_ROOM[3], -1, 1) + 0.5 * SPORE_WANDER * Math.sin(0.9 * age + 3 * s);
      st.sporeVel[o] = st.sporeVel[o] * sd + (1 - sd) * tx; st.sporeVel[o + 1] = st.sporeVel[o + 1] * sd + (1 - sd) * ty; st.sporeVel[o + 2] = st.sporeVel[o + 2] * sd + (1 - sd) * tz;
      st.sporePos[o] += st.sporeVel[o] * STEP; st.sporePos[o + 1] += st.sporeVel[o + 1] * STEP; st.sporePos[o + 2] += st.sporeVel[o + 2] * STEP;
      // (it settles on the litter rather than going under it: the floor is never higher than 0.17)
      if (st.sporePos[o + 1] < 0.17) { const fl = floorY(st.sporePos[o], st.sporePos[o + 2]) + 0.01; if (st.sporePos[o + 1] < fl) { st.sporePos[o + 1] = fl; if (st.sporeVel[o + 1] < 0) st.sporeVel[o + 1] = 0; } }
      st.sporeRoom[i] = keepIn(st.sporePos, st.sporeVel, o);
      st.sporeSize[i] += st.sporeGrow[i] * STEP;
      const want = sporeTarget(st, i), was = st.sporeShow[i];
      st.sporeShow[i] = was + clamp(want - was, -most, most);
    }
    st.spores = on;
  }
  const MOTES = 90, MOTE = [0.15, 0.3, 2.0, 1.5, 4];   // motes in the shaft; how bright: always, and for their twinkle, and more for the treble; how fast they twinkle (radians a second of their phase), and more for the treble
  // Each mote's place and its own numbers (four), made once from its seed.
  const MOTE_BASE = (() => { const r = rng(SEED + 9), b = new Float64Array(7 * MOTES); for (let i = 0; i < MOTES; i++) { b[7 * i] = -3.0 + 6.0 * r(); b[7 * i + 1] = 0.35 + 0.65 * r(); b[7 * i + 2] = -2.2 + 2.6 * r(); for (let j = 0; j < 4; j++) b[7 * i + 3 + j] = r(); } return b; })();
  // The motes at time t, their twinkle at `phase` (carried on at MOTE[3] and MOTE[4] of the treble a second), the treble's twinkle and the shaft
  // from (sx, sy, sz): where each is, how opaque and how large, into out.
  function motes(out, t, phase, sparkle, sx, sy, sz) {
    const ax = SPOT_TO[0] - sx, ay = SPOT_TO[1] - sy, az = SPOT_TO[2] - sz, al = Math.hypot(ax, ay, az);
    for (let i = 0; i < MOTES; i++) {
      const b = 7 * i, o = 3 * i, rise = (0.045 * t + MOTE_BASE[b + 3]) % 1;
      const x = MOTE_BASE[b] + 0.3 * Math.sin(0.13 * t + 6.28 * MOTE_BASE[b + 4]), z = MOTE_BASE[b + 2] + 0.3 * Math.sin(0.11 * t + 6.28 * MOTE_BASE[b + 6]);
      const y = MOTE_BASE[b + 1] + 0.5 * (rise - 0.5) + 0.12 * Math.sin(0.21 * t + 6.28 * MOTE_BASE[b + 5]);
      out.mote[o] = x; out.mote[o + 1] = y; out.mote[o + 2] = z;
      const px = x - sx, py = y - sy, pz = z - sz, along = (px * ax + py * ay + pz * az) / al, off = Math.sqrt(Math.max(0, px * px + py * py + pz * pz - along * along));
      const tw = Math.pow(0.5 + 0.5 * Math.sin(6.28 * MOTE_BASE[b + 5] * 7 + phase * (7 + Math.round(6 * MOTE_BASE[b + 6])) / 10), 4);
      out.moteA[i] = (1 - sstep(0.9, 2.4, off)) * sstep(0.02, 0.14, rise) * (1 - sstep(0.84, 0.98, rise)) * (MOTE[0] + MOTE[1] * tw + MOTE[2] * sparkle * tw);
      out.moteS[i] = 0.028 + 0.02 * MOTE_BASE[b + 4];
    }
  }

  // ── The thump and the calm ──────────────────────────────────────────────────
  // A thump (strength 1), or a peak while the ring is down (JOSTLE): every cap squashes as it puffs its spores, and each toadstool ducks into the
  // litter from wherever it is; the calm wait starts again.
  const JOSTLE = 0.6;
  function thump(st, strength) {
    st.thumpAt = st.clock; st.calmWanted = false; st.sqUntil = st.clock + SQUASH_HOLD; st.thumps++;
    // the spores, from every cap that still stands; when the pool is short, each puffs the same share of what it asks
    let asked = 0, free = 0;
    for (let m = 0; m < NM; m++) { const d = dNow(st, m, st.clock); if (d < 0.7) asked += sporeCount(m, strength * (1 - 0.8 * Math.max(0, d))); }
    for (let i = 0; i < SPORE_POOL; i++) if (!st.sporeOn[i]) free++;
    const share = asked > free ? free / asked : 1;
    for (let m = 0; m < NM; m++) { const d = dNow(st, m, st.clock); if (d < 0.7) sporePuff(st, m, strength * (1 - 0.8 * Math.max(0, d)), share); }
    // the gust: the lying leaves lifted in turn, those in the air or on a cap whirled at once
    const KZ = RING[3] / RING[2];
    for (let i = 0; i < POOL; i++) {
      const md = st.mode[i], o = 3 * i;
      if (md === GROUND) { if (st.liftAt[i] === Infinity) st.liftAt[i] = st.clock + LIFT_AT[0] + LIFT_AT[1] * clamp(Math.hypot(st.pos[o] - RING[0], (st.pos[o + 2] - RING[1]) / KZ) / 3, 0, 1) + LIFT_AT[2] * rand(st); }
      else if (md === AIR || md === CAP) toSwirl(st, i, strength);
      st.home[i] = -1;
    }
    st.homes.fill(0);
    let lifted = 0; for (let i = 0; i < POOL; i++) if (st.mode[i] === SWIRL || (st.mode[i] === GROUND && st.liftAt[i] < Infinity)) lifted++;
    st.lifted = lifted; st.whirlWant = Math.max(st.whirlWant, strength);
    countLeaves(st);
    for (let m = 0; m < NM; m++) {
      st.dFrom[m] = dNow(st, m, st.clock); st.dTo[m] = 1; st.dAt[m] = st.clock + DUCK[0] + DUCK[2] * MEMBERS[m].ringPos; st.dDur[m] = DUCK[1]; st.rise[m] = 0; st.kicked[m] = 0;
    }
  }
  // The calm wait is over: the ring rises once the whirl has slowed below RISE_WAIT[0] and no leaf still whirls, never sooner than RISE_WAIT[1]
  // after the thump (a whirl still up then is brought down at its quickest: stepLeaves).
  function calm(st) {
    st.calmWanted = true; st.calmAt = st.clock;
  }
  // The page stopped drawing for a while: the ear keeps what it has learnt; if the shatter machine started again, the ring rises in its own time.
  function heedGap(st, reset) {
    if (reset) calm(st);
  }

  // ── What is drawn ───────────────────────────────────────────────────────────
  // The arrays and numbers dress() fills.
  function createSheet() {
    return {
      stem: new Float32Array(16 * NM), cap: new Float32Array(16 * NM), glow: new Float32Array(VOICES + 1), light: new Float32Array(4 * VOICES),
      stemP: new Float64Array(3 * NM), stemQ: new Float64Array(4 * NM), stemH: new Float64Array(NM), capP: new Float64Array(3 * NM), capQ: new Float64Array(4 * NM), capS: new Float64Array(3 * NM), stand: new Float64Array(NM),
      leaf: new Float32Array(16 * POOL), spore: new Float32Array(3 * SPORE_POOL), sporeA: new Float32Array(SPORE_POOL), sporeS: new Float32Array(SPORE_POOL), sporeK: new Uint8Array(SPORE_POOL), sporeTop: 0,
      mote: new Float32Array(3 * MOTES), moteA: new Float32Array(MOTES), moteS: new Float32Array(MOTES), spot: new Float64Array(3), beam: new Float32Array(BEAMS.length), orbit: 0,
    };
  }
  // Everything that changes, into out, drawn as far on as the wood is ahead of its steps (`left`).
  const DQ = new Float64Array(4), DV = new Float64Array(3);
  function dress(out, st, least = 0) {
    const left = st.left, t = st.clock + left;
    for (let m = 0; m < NM; m++) {
      const d = dNow(st, m, t);
      out.stand[m] = 1 - clamp(d, 0, 1);
      poseOne(st, m, t, d, st.sq[m], st.wob[m] + st.wv[m] * left, out);
      compose(out.stem, 16 * m, out.stemP[3 * m], out.stemP[3 * m + 1], out.stemP[3 * m + 2], out.stemQ, 4 * m, 1, out.stemH[m], 1);
      compose(out.cap, 16 * m, out.capP[3 * m], out.capP[3 * m + 1], out.capP[3 * m + 2], out.capQ, 4 * m, out.capS[3 * m], out.capS[3 * m + 1], out.capS[3 * m + 2]);
    }
    // The glow: each voice's gills, and the light they throw, from under its largest cap; the buttons'.
    for (let v = 0; v <= VOICES; v++) {
      let stand = 0, n = 0, big = -1;
      for (let m = 0; m < NM; m++) if (MEMBERS[m].voice === (v < VOICES ? v : -1)) { stand += out.stand[m]; n++; if (big < 0 || MEMBERS[m].cr > MEMBERS[big].cr) big = m; }
      stand /= n;
      const g = v < VOICES ? st.grow[v] : st.frontGrow, glow = (GLOW[0] + GLOW[1] * g * stand) * stand * stand * st.lookGlow * (v < VOICES ? 1 : FRONT[1]);
      out.glow[v] = glow;
      if (v < VOICES) { const o = 4 * v, T = MEMBERS[big], fy = floorY(T.x, T.z); out.light[o] = out.capP[3 * big]; out.light[o + 1] = fy + LIGHT_AT[0] * (out.capP[3 * big + 1] - fy); out.light[o + 2] = out.capP[3 * big + 2] + LIGHT_AT[1] * T.cr; out.light[o + 3] = glow; }
    }
    // The leaves: where each is (in the air and the whirl as far on as its speed takes it, on a cap where the cap is drawn), turned, at least
    // `least` long (a new one growing in from nothing, a sinking one shrinking).
    for (let i = 0; i < POOL; i++) {
      const md = st.mode[i], o = 16 * i, p = 3 * i;
      if (md === OFF) { for (let j = 0; j < 16; j++) out.leaf[o + j] = 0; continue; }
      const s = Math.max(st.leafS[i], least) * leafSize(st, i, left) / st.leafS[i];
      let x = st.pos[p], y = st.pos[p + 1], z = st.pos[p + 2];
      if (md === AIR || md === SWIRL) { x += st.vel[p] * left; y += st.vel[p + 1] * left; z += st.vel[p + 2] * left; compose(out.leaf, o, x, y, z, st.q, 4 * i, s, s, s); }
      else if (md === GROUND || md === SINK) { lyingTurn(st, DQ, 0, i, left); compose(out.leaf, o, x, md === SINK ? y - 0.01 * (st.age[i] + left) : y, z, DQ, 0, s, s, s); }
      else { const k = st.toad[i]; fromCap(DV, out, k, st.local[p], st.local[p + 1], st.local[p + 2]); capTurn(st, out, DQ, i, k, left); compose(out.leaf, o, DV[0], DV[1], DV[2], DQ, 0, s, s, s); }
    }
    // The spores: where each is, as far on as its speed takes it, how large (at least a third of `least`) and how opaque.
    let top = 0;
    for (let i = 0; i < SPORE_POOL; i++) {
      const p = 3 * i;
      if (!st.sporeOn[i]) { out.sporeA[i] = 0; continue; }
      top = i + 1;
      for (let k = 0; k < 3; k++) out.spore[p + k] = st.sporePos[p + k] + (st.sporeAge[i] >= 0 ? st.sporeVel[p + k] * left : 0);
      out.sporeS[i] = Math.max(st.sporeSize[i] + st.sporeGrow[i] * left, 0.3 * least); out.sporeA[i] = sporeAlpha(st, i); out.sporeK[i] = st.sporeKind[i];
    }
    out.sporeTop = top;
    // The shaft of light as the canopy sways, its beams and its motes; the camera's drift.
    spotAt(out.spot, t, st.sea);
    for (let k = 0; k < BEAMS.length; k++) out.beam[k] = beamOf(k, t);
    motes(out, t, st.twinkle + left * (MOTE[3] + MOTE[4] * st.sparkle), st.sparkle, out.spot[0], out.spot[1], out.spot[2]);
    for (let i = 0; i < MOTES; i++) out.moteS[i] = Math.max(out.moteS[i], 0.4 * least);
    out.orbit = orbitAt(t, st.lookDrift);
  }
  // The matrix leaf i is drawn with, from a sheet.
  function leafMatrix(out, i) {
    return out.leaf.subarray(16 * i, 16 * i + 16);
  }

  // ── The step ────────────────────────────────────────────────────────────────
  // One step. `how`: mic, idle (whether the mic is on, and Idle animation), level and flame (the kit's), bands (each voice's loudness,
  // 0 to 1), treble and bass (the sampler's), gain, and the settings' shares: density, vortex, glow and drift.
  function stepWood(st, how) {
    st.clock += STEP;
    hear(st, how);
    looks(st, how);
    levels(st, how);
    toadStep(st, how);
    stepLeaves(st, how);
    stepSpores(st, airTurn(st));
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most (what is left of a longer frame is let go).
  function advance(st, dt, how) {
    st.left += dt;
    let n = 0;
    while (st.left >= STEP / 2 && n < STEPS_MAX) { stepWood(st, how); st.left -= STEP; n++; }
    if (st.left >= STEP / 2) st.left = 0;
    return n;
  }

  // ── The look of things ──────────────────────────────────────────────────────
  // A cap's shape, as a lathe of height 1 and radius 1: its top's height at radius share r, and its underside (at the stem, half way, at
  // the rim's foot, and the rim), from the spike. Where the stem meets it is `under[0]`, so a cap's top over that is KIND_TOP.
  const CAP_SHAPE = {
    cep: { top: [0.24, 0.76, 2.3, 0.6, 0], under: [0.15, 0.06, 0.02, 0.06], gills: 0 },
    agaric: { top: [0.14, 0.86, 2, 0.72, 0], under: [0.1, 0.05, 0.03, 0.08], gills: 110 },
    bell: { top: [0.1, 0.9, 1.6, 0.85, 0.05], under: [0.42, 0.28, 0.12, 0.03], gills: 56 },
    bonnet: { top: [0.06, 0.94, 1, 0.8, 0], under: [0.52, 0.32, 0.12, 0.03], gills: 34 },
    button: { top: [0.22, 0.78, 2, 0.55, 0], under: [0.16, 0.1, 0.05, 0.1], gills: 40 },
  };
  // Is a place, at L in member T's cap's own radii and heights, inside the cap's body (under its top, over its underside, within its rim)?
  function inCap(T, L) {
    const rl = Math.hypot(L[0], L[2]);
    return rl < 1 && L[1] < capTop(T.kind, rl) && L[1] > capUnder(T, rl);
  }
  // Leaf i in the air, at PL in member k's cap's own radii and heights (from P0, where it was at the step's start, or null): if its middle is
  // inside the cap's body, it is put out. Where it was at the step's start is put on the cap as the cap was posed then, so a cap that moves
  // onto a leaf meets it as a leaf that moves onto a cap does, along its path over the cap. One that came in during the step through the
  // cap's top (coming down onto it, or the cap coming up under it) comes down on the cap where it came in, within 0.95 of its radius: 2. One
  // that came in from the side or from under the rim goes on along the cap's surface from where it met it (the rest of its step less the
  // part into the cap), its speed into the cap turned into a little speed out (CAP_OFF), so it is never held at one spot: 1. One already
  // inside (as after the page has stopped) comes down on the cap if its nearest way out is the top (2), or else is moved out the nearest
  // way at 0.6 a second, as a stem puts one out, its speed into the cap taken away (1). Outside: 0.
  function outOfCap(st, i, k, PL, P0) {
    const T = MEMBERS[k], o = 3 * i;
    if (!inCap(T, PL)) return 0;
    WAS.capP = st.capP0; WAS.capQ = st.capQ0; WAS.capS = st.capS0;
    if (P0 && !inCap(T, onCapAt(CQP, WAS, k, P0[0], P0[1], P0[2]))) {
      // (it came in during the step, by its own way or the cap's: where along its path over the cap?)
      const a0 = CQP[0], a1 = CQP[1], a2 = CQP[2];
      let lo = 0, hi = 1;
      for (let n = 0; n < 10; n++) { const f = (lo + hi) / 2; CQE[0] = a0 + (PL[0] - a0) * f; CQE[1] = a1 + (PL[1] - a1) * f; CQE[2] = a2 + (PL[2] - a2) * f; if (inCap(T, CQE)) hi = f; else lo = f; }
      const lx = a0 + (PL[0] - a0) * lo, ly = a1 + (PL[1] - a1) * lo, lz = a2 + (PL[2] - a2) * lo, re = Math.hypot(lx, lz);
      if (ly >= capTop(T.kind, Math.min(re, 1))) {
        // (through the top: it comes down on the cap there, within 0.95 of its radius, settling onto it)
        fromCap(CQE, st, k, lx, ly, lz); st.pos[o] = CQE[0]; st.pos[o + 1] = CQE[1]; st.pos[o + 2] = CQE[2];
        const s = Math.min(1, 0.95 / Math.max(re, 1e-9)); capLeaf(st, i, k, lx * s, lz * s); return 2;
      }
      // (from the side, its rim facing out there, or from under it, its underside facing down and out as the lathe slopes there: on along it
      // from where it met it, the rest of its step less the part into the cap; where the cap curves into that way, put on its surface ahead)
      let nx = 0, ny = -1, nz = 0;
      if (re >= 1) { nx = lx / re; ny = 0; nz = lz / re; } else if (re > 1e-9) {
        const r0 = Math.max(0, re - 0.01), r1 = Math.min(1, re + 0.01), du = (capUnder(T, r1) - capUnder(T, r0)) / (r1 - r0), nl = Math.sqrt(du * du + 1);
        nx = du * lx / re / nl; ny = -1 / nl; nz = du * lz / re / nl;
      }
      let rx = PL[0] - lx, ry = PL[1] - ly, rz = PL[2] - lz;
      const rn = rx * nx + ry * ny + rz * nz;
      if (rn < 0) { rx -= rn * nx; ry -= rn * ny; rz -= rn * nz; }
      CQE[0] = lx + rx; CQE[1] = ly + ry; CQE[2] = lz + rz;
      if (inCap(T, CQE)) {
        const fx = CQE[0], fy = CQE[1], fz = CQE[2];
        CQE[0] = fx + nx * 0.2; CQE[1] = fy + ny * 0.2; CQE[2] = fz + nz * 0.2;
        if (inCap(T, CQE)) { CQE[0] = lx; CQE[1] = ly; CQE[2] = lz; } else {
          let a = 0, b = 0.2;
          for (let n = 0; n < 10; n++) { const c = (a + b) / 2; CQE[0] = fx + nx * c; CQE[1] = fy + ny * c; CQE[2] = fz + nz * c; if (inCap(T, CQE)) a = c; else b = c; }
          CQE[0] = fx + nx * b; CQE[1] = fy + ny * b; CQE[2] = fz + nz * b;
        }
      }
      fromCap(EV, st, k, CQE[0], CQE[1], CQE[2]); st.pos[o] = EV[0]; st.pos[o + 1] = EV[1]; st.pos[o + 2] = EV[2];
      // (its way out, in the world: the normal in the cap's own radii and heights, turned and scaled to the world)
      qTurn(EV, st.capQ, 4 * k, nx / st.capS[3 * k], ny / st.capS[3 * k + 1], nz / st.capS[3 * k + 2]);
      const el = Math.hypot(EV[0], EV[1], EV[2]) || 1; EV[0] /= el; EV[1] /= el; EV[2] /= el;
      const out = st.vel[o] * EV[0] + st.vel[o + 1] * EV[1] + st.vel[o + 2] * EV[2];
      if (out < CAP_OFF) { st.vel[o] += (CAP_OFF - out) * EV[0]; st.vel[o + 1] += (CAP_OFF - out) * EV[1]; st.vel[o + 2] += (CAP_OFF - out) * EV[2]; }
      return 1;
    }
    const rl = Math.hypot(PL[0], PL[2]), top = capTop(T.kind, rl), under = capUnder(T, rl);
    const R = st.capS[3 * k], H = st.capS[3 * k + 1], dTop = (top - PL[1]) * H, dRim = (1 - rl) * R, dUnder = (PL[1] - under) * H;
    if (dTop <= dRim && dTop <= dUnder) { const s = Math.min(1, 0.95 / Math.max(rl, 1e-9)); capLeaf(st, i, k, PL[0] * s, PL[2] * s); return 2; }
    let lxo = 0, lyo = 0, lzo = 0;
    if (dRim <= dTop && dRim <= dUnder) { lxo = rl > 1e-9 ? PL[0] / rl : 1; lzo = rl > 1e-9 ? PL[2] / rl : 0; } else lyo = -1;
    qTurn(EV, st.capQ, 4 * k, lxo, lyo, lzo);
    const move = Math.min(Math.min(dTop, dRim, dUnder) + 0.002, STEM_KEEP[1] * STEP);
    st.pos[o] += EV[0] * move; st.pos[o + 1] += EV[1] * move; st.pos[o + 2] += EV[2] * move;
    const into = st.vel[o] * EV[0] + st.vel[o + 1] * EV[1] + st.vel[o + 2] * EV[2];
    if (into < 0) { st.vel[o] -= into * EV[0]; st.vel[o + 1] -= into * EV[1]; st.vel[o + 2] -= into * EV[2]; }
    return 1;
  }
  // How high a cap's underside is at r of its radius, in its own heights, as its lathe draws it (from where the stem meets it out to 0.96).
  function capUnder(T, r) {
    const S = CAP_SHAPE[T.kind].under, inner = Math.min(0.5, (T.rs / T.cr) * (T.kind === 'cep' ? 1 : 0.9));
    if (r <= inner) return 0;
    const u = Math.min(1, (r - inner) / (0.96 - inner));
    return (S[2] - S[0]) * Math.pow(u, 0.8) + (S[1] - (S[0] + S[2]) / 2) * Math.sin(Math.PI * u) * 0.6;
  }
  // A cap's top at radius share r (0 at its middle, 1 at its rim), over where its stem meets it, in its heights.
  function capTop(kind, r) {
    const P = CAP_SHAPE[kind].top, q = Math.max(0, 1 - Math.pow(clamp(r, 0, 1), P[2]));
    return P[0] + P[1] * Math.pow(q, P[3]) + P[4] * Math.exp(-r * r * 40) - CAP_SHAPE[kind].under[0];
  }
  // A stem's shape, as a lathe: radius (in stem radii) and height (in stem heights; below 0 it is in the litter).
  // (each reaches into its cap as far as the cap's thickness over it allows: far enough that no gap opens as the cap tips back, never
  // through its top, at any growth, squash or wobble; verify holds that)
  const STEM_SHAPE = {
    cep: [[0, -0.6], [1.15, -0.6], [1.3, -0.02], [1.42, 0.1], [1.42, 0.28], [1.28, 0.55], [1.1, 0.82], [1.0, 1.0], [0.96, 1.18], [0, 1.18]],
    agaric: [[0, -0.6], [1.15, -0.6], [1.25, -0.05], [1.3, 0.04], [1.16, 0.16], [1.04, 0.36], [0.96, 0.62], [0.9, 0.86], [0.88, 1.0], [0.85, 1.1], [0, 1.1]],
    bell: [[0, -0.6], [1.25, -0.6], [1.3, 0.0], [1.12, 0.06], [1.0, 0.22], [0.95, 0.55], [0.9, 0.85], [0.88, 1.0], [0.85, 1.08], [0, 1.08]],
    bonnet: [[0, -0.6], [1.3, -0.6], [1.35, 0.0], [1.08, 0.05], [1.0, 0.25], [0.95, 0.6], [0.92, 1.0], [0.9, 1.06], [0, 1.06]],
    button: [[0, -0.6], [1.3, -0.6], [1.35, 0.0], [1.15, 0.12], [1.0, 0.5], [0.95, 1.0], [0.92, 1.2], [0, 1.2]],
  };
  // Colours of each kind (linear): its cap's top, rim, underside; its stem's top and foot; its gills' glow; its spores.
  const KINDS = {
    cep: { top: [0.30, 0.14, 0.055], rim: [0.52, 0.32, 0.15], under: [0.72, 0.62, 0.16], stem: [0.78, 0.70, 0.52], base: [0.55, 0.42, 0.26], glow: [0.9, 1.0, 0.36], spore: [0.5, 0.4, 0.16] },
    agaric: { top: [0.8, 0.13, 0.03], rim: [0.9, 0.24, 0.045], under: [0.9, 0.85, 0.7], stem: [0.9, 0.87, 0.78], base: [0.8, 0.76, 0.64], glow: [1.0, 0.72, 0.38], spore: [0.86, 0.72, 0.46] },
    bell: { top: [0.34, 0.17, 0.07], rim: [0.66, 0.45, 0.24], under: [0.82, 0.66, 0.42], stem: [0.66, 0.52, 0.34], base: [0.34, 0.22, 0.12], glow: [1.0, 0.66, 0.3], spore: [0.7, 0.48, 0.24] },
    bonnet: { top: [0.2, 0.17, 0.16], rim: [0.6, 0.56, 0.52], under: [0.8, 0.77, 0.74], stem: [0.74, 0.71, 0.68], base: [0.4, 0.35, 0.3], glow: [0.55, 1.0, 0.62], spore: [0.66, 0.7, 0.44] },
    button: { top: [0.7, 0.48, 0.26], rim: [0.9, 0.78, 0.58], under: [0.8, 0.72, 0.62], stem: [0.88, 0.82, 0.72], base: [0.62, 0.52, 0.4], glow: [1.0, 0.8, 0.5], spore: [0.8, 0.62, 0.36] },
  };
  const SPORE_COLOURS = Float32Array.from(['cep', 'agaric', 'bell', 'bonnet', 'button'].flatMap((k) => KINDS[k].spore));   // each kind's spores, by KIND_INDEX
  const WART = [0.97, 0.94, 0.86];          // a fly agaric's warts
  const SPOT_AT = [-3.2, 5.4, -6.4], SPOT_TO = [0.4, 0, -0.5];   // the shaft of light: from the back left, low, through unseen trees
  const SPOT = [0xffc27a, 230, 0.5, 0.7];   // its colour, its strength, its cone's half angle and how soft its edge is
  const SHADOW_MAP = 2048, SHADOW_NEAR_FAR = [4, 16], SHADOW_BIAS = [-0.0012, 0.02];
  const LIGHT = [0.9, 2.2];                 // the light a voice's gills throw: so strong for a glow of 1, reaching so far
  const BEAMS = [[0, 0, 1.1, 0.132, 0], [1.3, 0.35, 0.6, 0.105, 1.7], [-1.2, -0.3, 0.75, 0.105, 3.1], [0.6, -0.8, 0.45, 0.116, 4.4], [-2.2, 0.2, 0.5, 0.088, 5.3]];   // the beams down the shaft: where (across, along), how wide, how bright, their phase
  const TEX = [7.9, 3.5];                   // the litter's picture covers this much of the floor (x, z), on the clearing's middle
  const CORE = 0.84, EDGE = [0.8, 0.99];    // the clearing: the opaque middle, and the rim's fade from and to, as shares of its radius
  // Where the shaft of light comes from at time t, swaying with the canopy (more for the level), into out.
  function spotAt(out, t, sea) {
    const sw = 1 + 1.5 * sea;
    out[0] = SPOT_AT[0] + 0.22 * sw * Math.sin(0.23 * t) + 0.06 * Math.sin(0.9 * t); out[1] = SPOT_AT[1]; out[2] = SPOT_AT[2] + 0.18 * sw * Math.sin(0.17 * t + 1.1) + 0.05 * Math.sin(1.1 * t + 2);
    return out;
  }
  // How bright beam k is at time t: breathing as the canopy sways.
  function beamOf(k, t) {
    const B = BEAMS[k];
    return B[3] * (0.65 + 0.35 * Math.sin(0.31 * t + B[4]) * Math.sin(0.19 * t + 2 * B[4]));
  }

  // A cap, from the THREE it is handed, for member T: a lathe of height 1 and radius 1 (where its stem meets it at the origin), its rim uneven and a
  // little wavy, its top coloured to its rim, its underside (aUnder 1) the gills' colour; a fly agaric's warts on it. aGrid: where on it (round, out).
  function capGeometry(THREE, T, random) {
    const S = CAP_SHAPE[T.kind], K = KINDS[T.kind], SEG = 44, inner = Math.min(0.5, (T.rs / T.cr) * (T.kind === 'cep' ? 1 : 0.9)), u0 = S.under[0];
    const prof = [];
    for (let j = 0; j <= 5; j++) { const u = j / 5, r = inner + (0.96 - inner) * u; prof.push([r, j === 5 ? S.under[3] * 0.5 : S.under[0] + (S.under[2] - S.under[0]) * Math.pow(u, 0.8) + (S.under[1] - (S.under[0] + S.under[2]) / 2) * Math.sin(Math.PI * u) * 0.6, 1]); }
    const rimTop = capTop(T.kind, 0.985) + u0;
    prof.push([1.0, S.under[3] * 0.5 + 0.35 * (rimTop - S.under[3] * 0.5), 0.5], [0.995, rimTop * 0.85 + 0.15 * S.under[3], 0.1]);
    for (let j = 1; j <= 16; j++) { const r = 0.985 * (1 - Math.pow(j / 16, 1.15)); prof.push([Math.max(r, 0), capTop(T.kind, r) + u0, 0]); }
    const np = prof.length, pos = [], col = [], under = [], grid = [], idx = [];
    const ph = T.phase, w1 = 0.035 + 0.02 * random(), w2 = 0.02 + 0.015 * random(), w3 = 0.012 * random(), lift = 0.04 + 0.03 * random();
    const lin = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    for (let s = 0; s <= SEG; s++) {
      const a = (s / SEG) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const wob = w1 * Math.sin(3 * a + ph) + w2 * Math.sin(7 * a + 2 * ph) + w3 * Math.sin(13 * a + 3 * ph);
      for (let j = 0; j < np; j++) {
        const [r, y, u] = prof[j], k = r * r * r, rr = r * (1 + wob * k), yy = y + lift * Math.sin(5 * a + ph) * sstep(0.75, 1, r) * (u > 0.4 ? 0.6 : 1) + 0.03 * k * Math.sin(2 * a + ph);
        pos.push(rr * ca, yy - u0, rr * sa);
        const m = 0.9 + 0.14 * random(), w = Math.pow(clamp(r, 0, 1), T.kind === 'cep' ? 1.6 : 2.4), c = u > 0.4 ? lin(KINDS[T.kind].under, K.rim, 1 - clamp((r - inner) * 3, 0, 1) * 0.2) : lin(K.top, K.rim, w);
        col.push(c[0] * m, c[1] * m, c[2] * m); under.push(u); grid.push(s / SEG, j / (np - 1));
      }
    }
    for (let s = 0; s < SEG; s++) for (let j = 0; j < np - 1; j++) { const a = s * np + j, b = a + np; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    if (T.kind === 'agaric') {
      // the warts: low domes on its top, more on a larger cap
      const n = Math.round(14 + 26 * T.cr / 0.36);
      for (let i = 0; i < n; i++) {
        const r = 0.14 + 0.72 * Math.sqrt((i + 0.5) / n), a = i * 2.39996 + 0.3 * random(), k3 = r * r * r, dy = (capTop('agaric', Math.min(1, r + 0.02)) - capTop('agaric', r - 0.02)) / 0.04;
        // (on the cap as its lathe makes it: its rim's lift and its wave, its uneven round)
        const y = capTop('agaric', r) + lift * Math.sin(5 * a + ph) * sstep(0.75, 1, r) + 0.03 * k3 * Math.sin(2 * a + ph), round = 1 + (w1 * Math.sin(3 * a + ph) + w2 * Math.sin(7 * a + 2 * ph) + w3 * Math.sin(13 * a + 3 * ph)) * k3;
        const nx = -dy * Math.cos(a) * (T.ch / T.cr), nz = -dy * Math.sin(a) * (T.ch / T.cr), nl = Math.hypot(nx, 1, nz), N = [nx / nl, 1 / nl, nz / nl];
        const wr = (0.05 + 0.04 * random()) * (1.1 - 0.4 * r), base = pos.length / 3, cx = r * round * Math.cos(a), cz = r * round * Math.sin(a);
        // a dome of 6 round and 2 up, its height in the cap's own heights (a cap is wider than it is tall)
        const T1 = [N[1], -N[0], 0], tl = Math.hypot(T1[0], T1[1]) || 1, t1 = [T1[0] / tl, T1[1] / tl, 0], t2 = [N[1] * t1[2] - N[2] * t1[1], N[2] * t1[0] - N[0] * t1[2], N[0] * t1[1] - N[1] * t1[0]];
        for (let ring = 0; ring <= 2; ring++) {
          const el = (ring / 2) * Math.PI / 2, rad = wr * Math.cos(el), up = wr * 0.55 * Math.sin(el);
          for (let q = 0; q < 6; q++) { const b = (q / 6) * Math.PI * 2, ox = rad * Math.cos(b), oz = rad * Math.sin(b);
            pos.push(cx + t1[0] * ox + t2[0] * oz + N[0] * up, y - 0.004 + (t1[1] * ox + t2[1] * oz + N[1] * up) * (T.cr / T.ch), cz + t1[2] * ox + t2[2] * oz + N[2] * up);
            col.push(WART[0], WART[1], WART[2]); under.push(0); grid.push(-1, -1); }
        }
        for (let ring = 0; ring < 2; ring++) for (let q = 0; q < 6; q++) { const a0 = base + ring * 6 + q, a1 = base + ring * 6 + (q + 1) % 6; idx.push(a0, a1, a0 + 6, a1, a1 + 6, a0 + 6); }   // (wound to face outward)
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('aUnder', new THREE.Float32BufferAttribute(under, 1)); g.setAttribute('aGrid', new THREE.Float32BufferAttribute(grid, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // A stem, from the THREE it is handed, for member T: a lathe of height 1 (so that its height is the scale it is drawn at), its radius in
  // the scene's units, not quite round and a little uneven up its length, bent toward its top; a fly agaric's ring and the cup at its foot.
  function stemGeometry(THREE, T, random) {
    const K = KINDS[T.kind], SEG = 18, pos = [], col = [], idx = [];
    const lathe = (prof, rs, colour, bent, rough) => {
      const base = pos.length / 3, np = prof.length;
      for (let s = 0; s <= SEG; s++) {
        const a = (s / SEG) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), ov = 1 + rough * (0.07 * Math.sin(2 * a + T.phase) + 0.04 * Math.sin(3 * a + 2 * T.phase));
        for (let j = 0; j < np; j++) {
          const [r, y] = prof[j], u = clamp(y, 0, 1), rr = r * rs * ov * (1 + rough * 0.04 * Math.sin(9 * y + T.phase + a));
          pos.push(rr * ca + (bent ? T.bend[0] * u * u : 0), y, rr * sa + (bent ? T.bend[1] * u * u : 0));
          const c = colour(y, a), m = 0.93 + 0.1 * random(); col.push(c[0] * m, c[1] * m, c[2] * m);
        }
      }
      for (let s = 0; s < SEG; s++) for (let j = 0; j < np - 1; j++) { const a = base + s * np + j, b = a + np; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    };
    const shade = (y) => { const w = Math.pow(clamp(y, 0, 1), 0.6); return [K.base[0] + (K.stem[0] - K.base[0]) * w, K.base[1] + (K.stem[1] - K.base[1]) * w, K.base[2] + (K.stem[2] - K.base[2]) * w]; };
    lathe(STEM_SHAPE[T.kind], T.rs, shade, true, 1);
    if (T.kind === 'agaric') {
      // the ring, hanging from high on the stem (its heights in the stem's, which is drawn T.h tall at rest)
      const ry = 0.8, k = T.rs / T.h;
      lathe([[0.88, ry + 0.03 * k * 8], [1.2, ry + 0.01], [1.55, ry - 0.07 * k * 8], [1.72, ry - 0.16 * k * 8], [1.66, ry - 0.21 * k * 8], [1.4, ry - 0.2 * k * 8], [0.9, ry - 0.04]].map(([r, y]) => [r, y]), T.rs, () => K.stem, true, 0.5);
      // the cup it grew from, at its foot, its rim ragged
      lathe([[0.9, -0.12], [1.55, -0.1], [1.78, 0.0], [1.72, 0.06], [1.62, 0.1], [1.3, 0.04]], T.rs, (y, a) => (Math.sin(5 * a + T.phase) > 0.2 && y > 0.05 ? K.stem : K.base), false, 1.4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // The clearing's floor between two shares of its radius, r0 and r1 (a ring, or the middle with r0 = 0), its picture over TEX.
  function floorGeometry(THREE, r0, r1, rings, segs) {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= rings; j++) {
      const r = r0 + (r1 - r0) * (j / rings);
      for (let i = 0; i < segs; i++) { const a = (i / segs) * Math.PI * 2, x = PATCH[0] + r * PATCH[2] * Math.cos(a), z = PATCH[1] + r * PATCH[3] * Math.sin(a); pos.push(x, floorY(x, z), z); uv.push((x - PATCH[0]) / TEX[0] + 0.5, 0.5 - (z - PATCH[1]) / TEX[1]); }
    }
    for (let j = 0; j < rings; j++) for (let i = 0; i < segs; i++) { const a = j * segs + i, b = j * segs + ((i + 1) % segs); idx.push(a, b, a + segs, b, b + segs, a + segs); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // The litter, on a 2D context w by h over TEX: dark loam, old leaves gone brown and quiet in the clearing (so the leaves that fall on it
  // stand out), brighter ones only toward its edge, moss, and the fairy ring itself, a band of darker, lusher grass.
  function paintLitter(x, w, h, random) {
    const px = w / TEX[0], P = (wx, wz) => [((wx - PATCH[0]) / TEX[0] + 0.5) * w, ((wz - PATCH[1]) / TEX[1] + 0.5) * h];
    const rgba = (c, a) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
    const blob = (cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
    const anywhere = () => [random() * w, random() * h], rho = (cx, cy) => Math.hypot((cx / w - 0.5) * TEX[0] / PATCH[2], (cy / h - 0.5) * TEX[1] / PATCH[3]);
    const ringRho = (cx, cy) => Math.hypot(((cx / w - 0.5) * TEX[0] + PATCH[0] - RING[0]) / RING[2], ((cy / h - 0.5) * TEX[1] + PATCH[1] - RING[1]) / RING[3]);
    x.fillStyle = '#2a1b11'; x.fillRect(0, 0, w, h);
    for (let n = 0; n < 420; n++) { const [cx, cy] = anywhere(); blob(cx, cy, (0.12 + 0.25 * random()) * px, random() < 0.5 ? [52, 36, 22] : [22, 14, 9], 0.4); }
    const leaf = (cx, cy, len, rot, c, a, kind) => {
      x.save(); x.translate(cx, cy); x.rotate(rot); x.fillStyle = rgba(c, a); x.beginPath();
      if (kind === 0) { for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2, rr = mapleR(t, 1) * len; if (i) x.lineTo(Math.sin(t) * rr, -Math.cos(t) * rr); else x.moveTo(Math.sin(t) * rr, -Math.cos(t) * rr); } }
      else x.ellipse(0, 0, len * (kind === 1 ? 0.26 : 0.14), len * 0.5, 0, 0, Math.PI * 2);
      x.closePath(); x.fill(); x.restore();
    };
    // the old litter: brown, dull, close together
    const OLD = [[78, 52, 30], [96, 64, 34], [64, 42, 24], [58, 38, 22], [104, 76, 44]];
    for (let n = 0; n < 2600; n++) { const [cx, cy] = anywhere(), c = OLD[Math.floor(random() * OLD.length)], k = 0.75 + 0.3 * random(); leaf(cx, cy, (0.07 + 0.08 * random()) * px, random() * 6.28, [c[0] * k, c[1] * k, c[2] * k], 0.85, Math.floor(random() * 3)); }
    // moss, here and there
    const MOSS = [[58, 76, 30], [70, 92, 34], [48, 66, 24]];
    for (let m = 0; m < 22; m++) { const a = random() * Math.PI * 2, d = Math.sqrt(random()) * 0.95, [cx, cy] = P(PATCH[0] + d * PATCH[2] * Math.cos(a), PATCH[1] + d * PATCH[3] * Math.sin(a));
      for (let n = 0; n < 18; n++) blob(cx + (random() - 0.5) * 0.45 * px, cy + (random() - 0.5) * 0.45 * px, (0.05 + 0.09 * random()) * px, MOSS[Math.floor(random() * 3)], 0.5); }
    // the fairy ring: a band of darker, lusher grass, the litter thin on it
    for (let n = 0; n < 900; n++) { const a = random() * Math.PI * 2, rr = 1 + (random() - 0.5) * 0.2, [cx, cy] = P(RING[0] + RING[2] * rr * Math.cos(a), RING[1] + RING[3] * rr * Math.sin(a)); blob(cx, cy, (0.08 + 0.1 * random()) * px, random() < 0.5 ? [12, 26, 9] : [18, 34, 12], 0.8); }
    for (let n = 0; n < 7000; n++) {
      const a = random() * Math.PI * 2, rr = 1 + (random() - 0.5) * 0.22, [cx, cy] = P(RING[0] + RING[2] * rr * Math.cos(a), RING[1] + RING[3] * rr * Math.sin(a)), l = (0.02 + 0.035 * random()) * px, g = 40 + 45 * random();
      x.strokeStyle = rgba([g * 0.42, g, g * 0.3], 0.75); x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + (random() - 0.5) * l * 0.6, cy - l); x.stroke();
    }
    // brighter leaves toward the clearing's edge (and few in the ring of grass)
    for (let n = 0; n < 900; n++) {
      const [cx, cy] = anywhere(), r = rho(cx, cy);
      if (random() > sstep(0.55, 0.95, r) || Math.abs(ringRho(cx, cy) - 1) < 0.12) continue;
      const c = LEAF_COLORS[Math.floor(random() * LEAF_COLORS.length)].map((v) => v * (0.55 + 0.25 * random()));
      leaf(cx, cy, (0.08 + 0.08 * random()) * px, random() * 6.28, c, 0.9, Math.floor(random() * 2));
    }
    // twigs and needles
    for (let n = 0; n < 70; n++) { const [cx, cy] = anywhere(), len = (0.12 + 0.35 * random()) * px, a = random() * 6.28; x.strokeStyle = rgba([60 + 25 * random(), 42 + 16 * random(), 28], 0.9); x.lineWidth = 2 + 2.5 * random();
      x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * len * 0.5 + (random() - 0.5) * 16, cy + Math.sin(a) * len * 0.5 + (random() - 0.5) * 16, cx + Math.cos(a) * len, cy + Math.sin(a) * len); x.stroke(); }
    for (let n = 0; n < 500; n++) { const [cx, cy] = anywhere(), len = (0.03 + 0.04 * random()) * px, a = random() * 6.28; x.strokeStyle = rgba([104, 72, 40], 0.7); x.lineWidth = 1.1; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); x.stroke(); }
  }
  // The dapple the canopy lets through, as the shaft's map, on a 2D context w square: a dim floor everywhere and bright patches.
  function paintDapple(x, w, random) {
    x.fillStyle = '#000'; x.fillRect(0, 0, w, w);
    const g0 = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g0.addColorStop(0, 'rgba(120,105,80,1)'); g0.addColorStop(0.8, 'rgba(90,78,60,1)'); g0.addColorStop(1, 'rgba(0,0,0,1)');
    x.fillStyle = g0; x.fillRect(0, 0, w, w);
    x.globalCompositeOperation = 'lighter';
    for (let n = 0; n < 150; n++) {
      const a = random() * Math.PI * 2, d = Math.sqrt(random()) * w * 0.44, cx = w / 2 + Math.cos(a) * d, cy = w / 2 + Math.sin(a) * d, r = (0.025 + 0.07 * random()) * w, k = 0.55 + 0.45 * random();
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(255,${Math.round(225 + 25 * random())},${Math.round(170 + 50 * random())},${0.75 * k})`); g.addColorStop(0.55, `rgba(255,230,180,${0.45 * k})`); g.addColorStop(1, 'rgba(255,230,180,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
    x.globalCompositeOperation = 'source-over';
  }
  // A beam of the shaft, on a 2D context w by h: brightest at its middle and its top, soft across, broken into rays along its length (little haze
  // between them, so over a pale page it reads as rays, not a slab), fading out at both ends.
  function paintBeam(x, w, h) {
    const img = x.createImageData(w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w - 0.5, v = (j + 0.5) / h, rays = 0.12 + 0.88 * Math.pow(0.5 + 0.5 * Math.sin(41 * u + 1.3), 3.5) * (0.75 + 0.25 * Math.sin(97 * u + 0.4)) + 0.05 * Math.sin(163 * u + 2.2);
      const a = Math.exp(-(u / 0.26) * (u / 0.26)) * rays * sstep(0, 0.3, v) * (1 - sstep(0.62, 1, v)) * (1.15 - 0.4 * v);
      const o = 4 * (j * w + i); img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(255 * clamp(a, 0, 1));
    }
    x.putImageData(img, 0, 0);
  }
  // A maple leaf's outline: its radius at angle t from the tip of its top lobe, for how deep its lobes are cut (1 the spike's, less for a plainer leaf).
  function mapleR(t, cut) {
    let a = t; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
    const lobe = (c, wd, hh) => hh * Math.exp(-((a - c) / wd) * ((a - c) / wd)), k = cut;
    const r = 0.13 + (1 - k) * 0.2 + k * (lobe(0, 0.3, 0.37) + lobe(1.1, 0.3, 0.33) + lobe(-1.1, 0.3, 0.33) + lobe(2.15, 0.28, 0.18) + lobe(-2.15, 0.28, 0.18)) + (1 - k) * (lobe(0, 0.6, 0.2) + lobe(1.1, 0.6, 0.15) + lobe(-1.1, 0.6, 0.15));
    return r * (1 + 0.07 * k * Math.abs(Math.sin(a * 9))) * (1 - 0.35 * Math.exp(-((Math.abs(a) - Math.PI) / 0.18) * ((Math.abs(a) - Math.PI) / 0.18)));
  }
  const LEAF_COLORS = [[212, 64, 28], [232, 110, 36], [240, 168, 50], [185, 80, 30], [156, 60, 24], [220, 130, 40], [122, 70, 30], [196, 92, 36]];   // Autumn Leaves' own

  // ── The scene ───────────────────────────────────────────────────────────────
  // The shaders' additions to three.js's standard one: nothing of a toadstool below the floor at its foot (a ducked one's stem would show
  // through the clearing's fading rim); a cap's gills, speckles and glow; the leaves lit through by the low sun and glinting.
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const CLIP_UNDER = 0.004;                 // nothing of a toadstool is drawn this far below the floor where it is
  const FLOOR_GLSL = `
    float floorAt(vec2 p) {
      float r = length(vec2((p.x - (${glf(PATCH[0])})) / ${glf(PATCH[2])}, (p.y - (${glf(PATCH[1])})) / ${glf(PATCH[3])})), q = max(0.0, 1.0 - r * r);
      return 0.02 + 0.12 * pow(q, 1.4) + 0.028 * sin(2.1 * p.x + 0.3) * sin(1.7 * p.y + 1.2) * q;
    }`;
  // The clearing's edge, which the shaft of light does not reach, has a little light of its own (its litter's colour times FLOOR_LIFT[0],
  // coming in from FLOOR_LIFT[1] of its radius to FLOOR_LIFT[2]), so it never reads darker than its middle as it fades out.
  const FLOOR_LIFT = [1.0, 0.55, 0.86];
  const FLOOR_LIFT_VERT = ['#include <common>', '#include <common>\nvarying vec2 vFloor;', '#include <begin_vertex>', '#include <begin_vertex>\nvFloor = position.xz;'];
  const FLOOR_LIFT_FRAG = ['#include <common>', `#include <common>
    varying vec2 vFloor;
    vec2 floorQ() { return vec2((vFloor.x - (${PATCH[0].toFixed(3)})) / ${PATCH[2].toFixed(3)}, (vFloor.y - (${PATCH[1].toFixed(3)})) / ${PATCH[3].toFixed(3)}); }`,
    '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ' + FLOOR_LIFT[0].toFixed(3) + ' * smoothstep(' + FLOOR_LIFT[1].toFixed(3) + ', ' + FLOOR_LIFT[2].toFixed(3) + ', length(floorQ()));'];
  const CLIP_VERT = ['#include <common>', '#include <common>\nvarying vec3 vWorldP;', '#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldP = (modelMatrix * vec4(transformed, 1.0)).xyz;'];
  const CLIP_FRAG = ['#include <common>', '#include <common>\nvarying vec3 vWorldP;' + FLOOR_GLSL, '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vWorldP.y < floorAt(vWorldP.xz) - ' + glf(CLIP_UNDER) + ') discard;'];
  const CAP_VERT = ['#include <common>', '#include <common>\nattribute float aUnder;\nattribute vec2 aGrid;\nvarying float vUnder;\nvarying vec2 vGrid;', '#include <begin_vertex>', '#include <begin_vertex>\nvUnder = aUnder; vGrid = aGrid;'];
  const CAP_FRAG = ['#include <common>', '#include <common>\nvarying float vUnder;\nvarying vec2 vGrid;\nuniform float uGlow, uGills;\nuniform vec3 uGlowCol;\nfloat capHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    '#include <color_fragment>', `#include <color_fragment>
      float gill = uGills > 0.5 ? 0.5 + 0.5 * cos(vGrid.x * 6.2831853 * uGills) : 0.55 + 0.45 * capHash(floor(vGrid * vec2(220.0, 60.0)));
      float speck = vGrid.x < -0.5 ? 1.0 : 0.9 + 0.1 * sin(vGrid.x * 106.8 + 3.0 * sin(vGrid.y * 23.0)) * sin(vGrid.y * 41.0 + 2.0 * sin(vGrid.x * 37.7)) + 0.06 * (capHash(floor(vGrid * vec2(90.0, 30.0))) - 0.5);
      diffuseColor.rgb *= mix(speck, 0.55 + 0.45 * gill, vUnder);`,
    '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += uGlowCol * uGlow * (vUnder * (0.35 + 0.65 * gill) * 1.4 + 0.05 * (1.0 - vUnder));`];
  const LEAF_FRAG = ['#include <common>', '#include <common>\nuniform vec3 uLightView;', '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float through = max(-dot(normal, uLightView), 0.0), glint = pow(abs(dot(normal, uLightView)), 10.0);
      totalEmissiveRadiance += diffuseColor.rgb * (vec3(1.0, 0.75, 0.45) * (0.55 * through + 0.5 * glint) + 0.09);`];
  const patch = (src, pairs) => { for (let i = 0; i < pairs.length; i += 2) src = src.replace(pairs[i], pairs[i + 1]); return src; };
  // Soft points, normally blended (so they read on a light backdrop as on a dark one): each its own colour at its middle, darker toward its
  // edge (by EDGE_DARK), fading out at its rim; sized in the scene's units for the canvas (uPx: pixels a unit at a unit's distance).
  const EDGE_DARK = 0.42;
  const POINT_VERT = `
    attribute float aSize, aAlpha;
    attribute vec3 aColor;
    uniform float uPx;
    varying float vA;
    varying vec3 vC;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mv;
      gl_PointSize = clamp(aSize * uPx / max(-mv.z, 0.1), 1.5, 220.0);
      vA = aAlpha; vC = aColor;
    }`;
  const POINT_FRAG = `
    varying float vA;
    varying vec3 vC;
    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float d = dot(p, p);
      if (d > 1.0 || vA < 0.003) discard;
      vec3 c = mix(vC * ${EDGE_DARK.toFixed(2)}, vC, 1.0 - smoothstep(0.15, 0.85, d));
      gl_FragColor = vec4(c, vA * pow(1.0 - d, 1.3));
    }`;
  // A beam: warm light added to what is behind (nothing written to alpha), as the beam's picture and its brightness have it.
  const BEAM_LOOK = [1.0, 0.66, 0.3];      // a beam's light (linear): gold
  const BEAM_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const BEAM_FRAG = `
    uniform sampler2D uMap;
    uniform vec3 uLight;
    uniform float uOpacity;
    varying vec2 vUv;
    void main() {
      float t = texture2D(uMap, vUv).a * uOpacity;
      if (t < 0.002) discard;
      gl_FragColor = vec4(uLight, t);
    }`;
  const LEAST_PX = 5, PLAIN = 0.9;          // a leaf is drawn at least this many pixels of the canvas long (spores a third of that, motes 0.4); a box where that is over this share of a leaf's own least length draws plainer leaves
  // A leaf, from the THREE it is handed: a maple (kind 0) or an oak (kind 1), one unit long, in the xy plane facing +z, a little curled;
  // `plain` for the outline a small box draws (the maple's lobes cut less deep, fewer points).
  function leafGeometry(THREE, kind, plain) {
    const s = new THREE.Shape();
    if (kind === 0) {
      const N = plain ? 30 : 72, cut = plain ? 0.35 : 1;
      for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, rr = mapleR(t, cut), px = Math.sin(t) * rr, py = Math.cos(t) * rr; if (i === 0) s.moveTo(px, py); else s.lineTo(px, py); }
    } else {
      const N = plain ? 14 : 26, wave = plain ? 0.1 : 0.22;
      for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, rr = 0.36 * (1 - wave + wave * Math.cos(t * 6)), px = Math.cos(t) * rr * 0.8, py = Math.sin(t) * rr * 1.3; if (i === 0) s.moveTo(px, py); else s.lineTo(px, py); }
    }
    const g = new THREE.ShapeGeometry(s, 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.64 * x * x - 0.1 * y * y); }
    g.computeVertexNormals();
    return g;
  }

  function definition() {
    const ID = 'autumn-leaves';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const day = createWood(SEED);
    const sent = createSheet();
    // The shatter machine counts its own pieces; these stand in for the ring.
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(VOICES);
    const cutStubs = () => stubs, ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: 3, W: 1000, H: 1000, scale: 1, cut: cutStubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, bands, treble: 0, bass: 0, gain: 1, density: 1, vortex: 0.3, glow: 1, drift: 1, regrow: 3 };
    let THREE = null, HX = null, machine = null, camera = null, spot = null, lastNow = null, leaves = null, plainLeaves = null, fullLeaves = null, spores = null, motesP = null, pointPx = null, lightView = null, sunDir = null;
    let sporeWas = 0, plainNow = false, floor = null;
    const stems = [], caps = [], capMats = [], lights = [], beams = [], half = POOL / 2;
    // What the checks read. clock: seconds the scene has been live. steps: steps taken this frame. phase: the thump's (whole, pieces or returning).
    // screen, visible: the canvas's height in pixels as the kit sized it, and how many units it shows; least: the least leaf it asks.
    const s = { level: 0, flame: 0, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, returns: 0, resets: 0, gaps: 0, screen: 0, visible: 0, least: 0, plain: false };

    function readSettings() {
      how.density = densityOf(knob('leafDensity', 50)); how.vortex = vortexOf(knob('vortexStrength', 30)); how.glow = glowOf(knob('capGlow', 50)); how.drift = driftOf(knob('cameraDrift', 50)); how.regrow = knob('regrowSeconds', 3);
    }
    // A canvas texture painted by `paint(context, width, height)`.
    function painted(k, w, h, paint, colour) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      paint(c.getContext('2d'), w, h);
      const t = k.keep(new THREE.CanvasTexture(c));
      t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    }
    // A pool of soft points, n of them, its lists sent as they change.
    function pointPool(k, n) {
      const g = k.keep(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('aColor', new THREE.BufferAttribute(new Float32Array(3 * n), 3).setUsage(THREE.DynamicDrawUsage));
      const m = k.keep(new THREE.ShaderMaterial({ vertexShader: POINT_VERT, fragmentShader: POINT_FRAG, uniforms: { uPx: pointPx }, transparent: true, depthWrite: false }));
      const p = new THREE.Points(g, m); p.frustumCulled = false;
      return p;
    }

    function build(k) {
      THREE = k.THREE;
      camera = k.camera;
      HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(7) });
      readSettings(); day.share = how.density; lay(day); snapLooks(day, how);
      const scene = k.scene, C = (c) => new THREE.Color(c[0], c[1], c[2]);
      pointPx = { value: 300 }; lightView = { value: new THREE.Vector3(0, 0, 1) }; sunDir = new THREE.Vector3();

      // The light: a low warm shaft from the back left, through unseen trees, dappled; a cool fill and a soft sky keep the solids readable.
      spot = new THREE.SpotLight(SPOT[0], SPOT[1], 0, SPOT[2], SPOT[3], 2);
      spot.position.set(SPOT_AT[0], SPOT_AT[1], SPOT_AT[2]); spot.target.position.set(SPOT_TO[0], SPOT_TO[1], SPOT_TO[2]);
      spot.map = painted(k, 512, 512, (x, w) => paintDapple(x, w, rng(SEED + 7)), true);
      spot.castShadow = true; spot.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
      spot.shadow.camera.near = SHADOW_NEAR_FAR[0]; spot.shadow.camera.far = SHADOW_NEAR_FAR[1]; spot.shadow.bias = SHADOW_BIAS[0]; spot.shadow.normalBias = SHADOW_BIAS[1];
      const fill = new THREE.DirectionalLight(0xd0dcff, 0.95); fill.position.set(2.5, 3.0, 6);
      scene.add(spot, spot.target, fill, new THREE.HemisphereLight(0xf0e0c8, 0x6a4424, 1.0));

      // The floor: an opaque middle and a rim that fades softly away.
      const litter = painted(k, 2048, Math.round(2048 * TEX[1] / TEX[0]), (x, w, h) => paintLitter(x, w, h, rng(SEED + 1)), true);
      litter.anisotropy = 8;
      const coreMat = k.keep(new THREE.MeshStandardMaterial({ map: litter, roughness: 0.93, metalness: 0 }));
      coreMat.onBeforeCompile = (sh) => { sh.vertexShader = patch(sh.vertexShader, FLOOR_LIFT_VERT); sh.fragmentShader = patch(sh.fragmentShader, FLOOR_LIFT_FRAG); };
      coreMat.customProgramCacheKey = () => 'timbre-autumn-core';
      const core = new THREE.Mesh(k.keep(floorGeometry(THREE, 0, CORE, 30, 160)), coreMat);
      core.receiveShadow = true;
      const rimMat = k.keep(new THREE.MeshStandardMaterial({ map: litter, roughness: 0.93, metalness: 0, transparent: true, depthWrite: false }));
      rimMat.onBeforeCompile = (sh) => {
        sh.vertexShader = patch(sh.vertexShader, FLOOR_LIFT_VERT);
        sh.fragmentShader = patch(patch(sh.fragmentShader, FLOOR_LIFT_FRAG), ['#include <map_fragment>', `#include <map_fragment>
          vec2 fq = floorQ();
          float fa = atan(fq.y, fq.x), wob = 0.022 * sin(5.0 * fa + 1.3) + 0.015 * sin(11.0 * fa + 0.4) + 0.008 * sin(23.0 * fa + 2.1);
          diffuseColor.a *= 1.0 - smoothstep(${EDGE[0].toFixed(3)} + wob, ${EDGE[1].toFixed(3)} + wob * 0.6, length(fq));`]);
      };
      rimMat.customProgramCacheKey = () => 'timbre-autumn-rim';
      const rim = new THREE.Mesh(k.keep(floorGeometry(THREE, CORE - 0.02, 1.02, 12, 160)), rimMat);
      rim.receiveShadow = true; rim.renderOrder = 1;
      scene.add(core, rim); floor = [core, rim];

      // The toadstools: each member's stem and cap, drawn where dress() puts them (one material for every stem, one for each voice's caps,
      // which glow together); each voice's light.
      const random = rng(SEED + 5);
      const stemMat = k.keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }));
      stemMat.onBeforeCompile = (sh) => { sh.vertexShader = patch(sh.vertexShader, CLIP_VERT); sh.fragmentShader = patch(sh.fragmentShader, CLIP_FRAG); };
      stemMat.customProgramCacheKey = () => 'timbre-autumn-stem';
      for (let v = 0; v <= VOICES; v++) {
        const kind = MEMBERS.find((t) => t.voice === (v < VOICES ? v : -1)).kind, glowU = { value: 0 }, glowCol = { value: C(KINDS[kind].glow) }, gillsU = { value: CAP_SHAPE[kind].gills };
        const capMat = k.keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === 'cep' ? 0.55 : 0.6, metalness: 0 }));
        capMat.onBeforeCompile = (sh) => {
          sh.uniforms.uGlow = glowU; sh.uniforms.uGlowCol = glowCol; sh.uniforms.uGills = gillsU;
          sh.vertexShader = patch(patch(sh.vertexShader, CLIP_VERT), CAP_VERT); sh.fragmentShader = patch(patch(sh.fragmentShader, CLIP_FRAG), CAP_FRAG);
        };
        capMat.customProgramCacheKey = () => 'timbre-autumn-cap';
        capMats.push({ mat: capMat, glow: glowU });
      }
      for (let m = 0; m < NM; m++) {
        const T = MEMBERS[m];
        const stem = new THREE.Mesh(k.keep(stemGeometry(THREE, T, random)), stemMat), cap = new THREE.Mesh(k.keep(capGeometry(THREE, T, random)), capMats[T.voice >= 0 ? T.voice : VOICES].mat);
        for (const o of [stem, cap]) { o.castShadow = true; o.receiveShadow = true; o.matrixAutoUpdate = false; o.frustumCulled = false; scene.add(o); }
        stems.push(stem); caps.push({ mesh: cap, voice: T.voice });
      }
      for (let v = 0; v < VOICES; v++) {
        const T = MEMBERS.find((t) => t.voice === v), L = new THREE.PointLight(C(KINDS[T.kind].glow), 0, LIGHT[1], 2);
        scene.add(L); lights.push(L);
      }

      // The leaves: maple and oak, half the pool each, lit through by the low sun; their outlines plainer on a small box.
      const leafMat = k.keep(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }));
      leafMat.onBeforeCompile = (sh) => { sh.uniforms.uLightView = lightView; sh.fragmentShader = patch(sh.fragmentShader, LEAF_FRAG); };
      leafMat.customProgramCacheKey = () => 'timbre-autumn-leaf';
      fullLeaves = [0, 1].map((kind) => k.keep(leafGeometry(THREE, kind, false))); plainLeaves = [0, 1].map((kind) => k.keep(leafGeometry(THREE, kind, true)));
      const lc = new THREE.Color(), lr = rng(SEED + 11);
      leaves = [0, 1].map((kind) => {
        const mesh = new THREE.InstancedMesh(fullLeaves[kind], leafMat, half);
        mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (let j = 0; j < half; j++) { const c = LEAF_COLORS[Math.floor(lr() * LEAF_COLORS.length)], b = 0.9 + 0.3 * lr(); lc.setRGB(Math.min(1, c[0] * b / 255), Math.min(1, c[1] * b / 255), Math.min(1, c[2] * b / 255), THREE.SRGBColorSpace); mesh.setColorAt(j, lc); }
        scene.add(mesh);
        return mesh;
      });

      // The spores and the motes: soft points, normally blended.
      spores = pointPool(k, SPORE_POOL); spores.renderOrder = 3; spores.geometry.setDrawRange(0, 1);
      motesP = pointPool(k, MOTES); motesP.renderOrder = 4;
      const mc = motesP.geometry.attributes.aColor.array;
      for (let i = 0; i < MOTES; i++) { mc[3 * i] = 1.0; mc[3 * i + 1] = 0.62 + 0.12 * MOTE_BASE[7 * i + 4]; mc[3 * i + 2] = 0.24 + 0.1 * MOTE_BASE[7 * i + 5]; }
      scene.add(spores, motesP);

      // The beams down the shaft: warm light added to what is behind, each turned about its own length to face the camera.
      const beamTex = painted(k, 64, 256, (x, w, h) => paintBeam(x, w, h), true), beamGeo = k.keep(new THREE.PlaneGeometry(1, 1));
      for (let b = 0; b < BEAMS.length; b++) {
        const u = { uMap: { value: beamTex }, uLight: { value: C(BEAM_LOOK) }, uOpacity: { value: BEAMS[b][3] } };
        const m = k.keep(k.addLight(new THREE.ShaderMaterial({ vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, uniforms: u, side: THREE.DoubleSide })));
        const mesh = new THREE.Mesh(beamGeo, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 2 + b * 0.01;
        scene.add(mesh); beams.push({ mesh, u });
      }
      show();
    }

    // The wood is dressed, and what was worked out is put on the scene.
    function show() {
      dress(sent, day, s.least);
      for (let m = 0; m < NM; m++) {
        stems[m].matrix.fromArray(sent.stem, 16 * m); stems[m].matrixWorldNeedsUpdate = true;
        caps[m].mesh.matrix.fromArray(sent.cap, 16 * m); caps[m].mesh.matrixWorldNeedsUpdate = true;
      }
      for (let v = 0; v <= VOICES; v++) capMats[v].glow.value = sent.glow[v];
      for (let v = 0; v < VOICES; v++) { const o = 4 * v; lights[v].position.set(sent.light[o], sent.light[o + 1], sent.light[o + 2]); lights[v].intensity = LIGHT[0] * sent.light[o + 3]; }
      spot.position.set(sent.spot[0], sent.spot[1], sent.spot[2]);
      // the leaves: the maples are the even ones of the pool, the oaks the odd
      const ma = leaves[0].instanceMatrix.array, oa = leaves[1].instanceMatrix.array;
      for (let j = 0; j < half; j++) for (let k = 0; k < 16; k++) { ma[16 * j + k] = sent.leaf[32 * j + k]; oa[16 * j + k] = sent.leaf[32 * j + 16 + k]; }
      leaves[0].instanceMatrix.needsUpdate = true; leaves[1].instanceMatrix.needsUpdate = true;
      // the spores, sent only while there are some (and once more as the last goes)
      if (sent.sporeTop > 0 || sporeWas > 0) {
        const a = spores.geometry.attributes, top = Math.max(1, sent.sporeTop);
        for (let i = 0; i < top; i++) {
          a.position.array[3 * i] = sent.spore[3 * i]; a.position.array[3 * i + 1] = sent.spore[3 * i + 1]; a.position.array[3 * i + 2] = sent.spore[3 * i + 2];
          a.aSize.array[i] = sent.sporeS[i]; a.aAlpha.array[i] = sent.sporeA[i];
          const c = 3 * sent.sporeK[i]; a.aColor.array[3 * i] = SPORE_COLOURS[c]; a.aColor.array[3 * i + 1] = SPORE_COLOURS[c + 1]; a.aColor.array[3 * i + 2] = SPORE_COLOURS[c + 2];
        }
        a.position.needsUpdate = true; a.aSize.needsUpdate = true; a.aAlpha.needsUpdate = true; a.aColor.needsUpdate = true;
        spores.geometry.setDrawRange(0, top);
      }
      sporeWas = sent.sporeTop;
      // the motes
      const mp = motesP.geometry.attributes;
      mp.position.array.set(sent.mote); mp.aAlpha.array.set(sent.moteA); mp.aSize.array.set(sent.moteS);
      mp.position.needsUpdate = true; mp.aAlpha.needsUpdate = true; mp.aSize.needsUpdate = true;
      // the beams: along the shaft, each turned about its own length to face the camera, breathing as the canopy sways
      const ax = SPOT_TO[0] - sent.spot[0], ay = SPOT_TO[1] - sent.spot[1], az = SPOT_TO[2] - sent.spot[2], al = Math.hypot(ax, ay, az), dx = ax / al, dy = ay / al, dz = az / al;
      for (let b = 0; b < BEAMS.length; b++) {
        const B = BEAMS[b], len = 7, mx = SPOT_TO[0] + B[0] - dx * len * 0.5, my = -dy * len * 0.5, mz = SPOT_TO[2] + B[1] - dz * len * 0.5;
        const cx = camera.position.x - mx, cy = camera.position.y - my, cz = camera.position.z - mz;
        let wx = dy * cz - dz * cy, wy = dz * cx - dx * cz, wz = dx * cy - dy * cx; const wl = Math.hypot(wx, wy, wz) || 1; wx /= wl; wy /= wl; wz /= wl;
        const nx = wy * dz - wz * dy, ny = wz * dx - wx * dz, nz = wx * dy - wy * dx;
        beams[b].mesh.matrix.set(wx * B[2], dx * len, nx, mx, wy * B[2], dy * len, ny, my, wz * B[2], dz * len, nz, mz, 0, 0, 0, 1); beams[b].mesh.matrixWorldNeedsUpdate = true;
        beams[b].u.uOpacity.value = sent.beam[b];
      }
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the wood stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      if (lastNow !== null && now - lastNow > 1000) { s.gaps++; heedGap(day, false); }
      lastNow = now;
      // The sound: each voice's run of log bands, without Gain (the voice's pattern is the same however loud it comes in: the kit's level,
      // which carries Gain, raises the whole ring); the sampler's treble and bass (none without the sampler); the kit's level and voice.
      const heardBands = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;
      const wide = micActive && typeof micBands !== 'undefined' && micBands ? micBands : null;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame;
      how.mic = !!micActive; how.idle = !!cfgIdleAnim; how.treble = wide ? wide.treble : 0; how.bass = wide ? wide.bass : 0; how.gain = cfgGain;
      readSettings();

      // The thump. The machine says when: a hard peak with the mic on puffs the spores and ducks the ring, a peak while it is down ducks it
      // again, and after a calm wait it rises. The peak is the raw input level, before Gain. With nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(knob('puffSensitivity', 50)); ask.reconnectS = knob('regrowSeconds', 3);
      const event = machine.step(ask);
      if (event === 'shatter') { s.thumps++; thump(day, 1); }
      else if (event === 'jostle') { s.jostles++; thump(day, JOSTLE); }
      else if (event === 'return') { s.returns++; calm(day); }
      else if (event === 'reset') { s.resets++; heedGap(day, true); }   // the page had stopped drawing while the ring was down: it rises in its own time
      s.phase = machine.state;

      s.steps = s.live ? advance(day, dt, how) : 0;
      s.stepped += s.steps;
      // A leaf's least size: so many pixels of the canvas as the kit sized it (not read from the page every frame); a small box draws plainer leaves.
      s.screen = camera.view && camera.view.fullHeight > 0 ? camera.view.fullHeight : 0;
      s.visible = Math.max(FRAME.height, FRAME.width / (camera.aspect || 1)) / (camera.zoom || 1);
      s.least = s.screen > 0 ? LEAST_PX * s.visible / s.screen : 0;
      const plain = s.least > PLAIN * LEAF[0];
      if (plain !== plainNow) { plainNow = plain; for (let kind = 0; kind < 2; kind++) leaves[kind].geometry = plain ? plainLeaves[kind] : fullLeaves[kind]; }
      s.plain = plain;
      show();
      s.orbit = k.orbit = sent.orbit;
      // The low sun's direction as the leaves' shader needs it; the points sized for the canvas.
      sunDir.set(sent.spot[0] - SPOT_TO[0], sent.spot[1] - SPOT_TO[1], sent.spot[2] - SPOT_TO[2]).normalize();
      lightView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
      const ch = s.screen > 0 ? s.screen : 300;
      pointPx.value = (ch * TimbreScene.renderScale(Math.max(ch, 1))) / (2 * Math.tan((FOV * Math.PI) / 360)) * (camera.zoom || 1);
    }

    return {
      frame: { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() },
      fov: FOV,
      pitch: TILT,
      groundColor: 0x8a6a4a,
      cooling: [0.08, 0.08, 0.08],
      build,
      update,
      debug() {
        if (!spot) return Object.assign({}, s);
        const d = Object.assign({
          time: day.clock, left: day.left, sea: day.sea, lift: day.lift, gate: day.gate, voice: day.voice, sparkle: day.sparkle, bas: day.bas,
          rows: Array.from(day.rows), tone: Array.from(day.tone), grow: Array.from(day.grow), duck: Array.from(day.d), glow: Array.from(sent.glow), calmWanted: day.calmWanted,
          air: day.air, ground: day.ground, swirl: day.swirl, cap: day.cap, sinking: day.sinking, flying: day.flying, lifted: day.lifted, spawned: day.spawned, vanished: day.vanished, whirl: day.whirl, spores: day.spores,
          looks: [day.lookDensity, day.lookVortex, day.lookGlow, day.lookDrift],
          // How many times each list that changes every frame has been sent to the GPU: the leaves' two, the spores' and the motes'.
          uploads: [leaves[0].instanceMatrix.version, leaves[1].instanceMatrix.version, spores.geometry.attributes.position.version, motesP.geometry.attributes.position.version],
          versions: [leaves[0].material.version, spores.material.version, motesP.material.version, beams[0].mesh.material.version, stems[0].material.version, caps[0].mesh.material.version],
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('day', () => day); list('parts', () => ({ spot, floor, leaves, spores, motes: motesP, beams: beams.map((b) => b.mesh), stems, caps: caps.map((c) => c.mesh), lights }));
        return d;
      },
    };
  }

  globalThis.TimbreAutumn = {
    FOV, TILT, FRAME, DIST, CAM0, TAN_V, ASPECTS, SWAY, ORBIT_MOST, CEIL_V, VOICES, BAND_RUNS, IDLE,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, ROW_RATE, SEA_RATE, LIFT_RATE, IDLE_SEA, FLOOR_RATE, TREBLE, BASS, SPARKLE_RATE, BAS_RATE, IDLE_LIGHT, LOOK_RATE, DRIFT_RATE, TWINKLE_WRAP,
    PATCH, RING, VOICE_PLAN, ARC, FRONT_PLAN, CLUMP, KIND_TOP, MEMBERS, GROW, GROW_RATE, FRONT, STRETCH, SWELL, TIP, LEAN_BACK, SIDE, BREATH, SQUASH, SQ_RATE, SQUASH_HOLD, DUCK, SHOW, RISE, RISE_WAIT, WOBBLE, GLOW, JOSTLE,
    patchRho, floorY, project, ceilAt, orbitAt, densityOf, vortexOf, glowOf, driftOf, runOf, loudness, idle, settle, rng, follow,
    qMul, qAxis, qTurn, compose, growRing, dNow, poseOne, riseReady, toadStep, thump, calm, heedGap, createSheet, dress,
    leafMatrix, createWood, lay, resetEar, rand, hear, looks, snapLooks, levels, stepWood, advance,
    LIGHT_AT, CAP_SHAPE, STEM_SHAPE, FLOOR_LIFT, KINDS, WART, SPOT_AT, SPOT_TO, SPOT, SHADOW_MAP, SHADOW_NEAR_FAR, SHADOW_BIAS, LIGHT, BEAMS, TEX, CORE, EDGE, LEAF_COLORS, capTop, capUnder, outOfCap, spotAt, beamOf, mapleR, capGeometry, stemGeometry, floorGeometry, paintLitter, paintDapple, paintBeam, definition,
    LEAF_MODES, POOL, LIE, AIR_MOST, LEAF, FALL, DRAG, ROCK, SPAWN, GROW_IN, SPAWN_DROP, CEIL_MARGIN, VORT, TURN, VORT_IN, KEEP, LAND_S, SINK_S, WHIRL, WHIRL_ORBIT, WHIRL_H, WHIRL_V, WHIRL_LIFT, WHIRL_AIR, RING_K, RING_C, RING_EASE, WHIRL_FIT, LIFT_AT, HOME_N, CAP_HOLD, SLIDE_A, SLIDE_TURN, SHAKE, LEAF_SPEED_MOST, CAP_REST, SETTLE, STEM_KEEP, CAP_OFF, SPORE_POOL, SPORE_N, SPORE_DRAG, SPORE_RISE, SPORE_SWIRL, SPORE_IN, SPORE_PULL, SPORE_WALL, SPORE_WANDER, SPORE_HIGH, SPORE_SHOW, MOTES, MOTE, MOTE_BASE, freeLeaf, dropLeaf, lieLeaf, onCapAt, fromCap, capLeaf, toSwirl, leafSize, layLeaves, countLeaves, airTurn, keepIn, stepLeaves, capTurn, lyingTurn, qSlerp, sporeCount, sporePuff, sporeAlpha, sporeTarget, stepSpores, motes,
    EDGE_DARK, BEAM_LOOK, SPORE_ROOM, SPORE_COLOURS, CLIP_UNDER, FLOOR_GLSL, CEIL_CAMS, LEAST_PX, PLAIN, KIND_NAMES, leafGeometry,
  };
})();
