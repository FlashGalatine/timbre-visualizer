// Timbre: the Summer effect (id `summer-tide`), as `globalThis.TimbreSummer`.
//
// A patch of open sea at sunset, seen from just above the water through an oval window: a low
// sun on the horizon, its glow, a sunset sky, and the sun's glitter path running down the water.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node.
// Valid as BOTH a classic <script> and an ES module (it only assigns `globalThis.TimbreSummer`),
// the same trick as shared/viz-config.js. It follows spring.js closely.

(function () {
  'use strict';

  // ── The view ────────────────────────────────────────────────────────────────
  const RAD = Math.PI / 180;
  const FOV = 30, TILT = 8;                 // how wide the camera sees and how far it looks down, in degrees
  const FRAME = { width: 8, height: 4, center: [0, 0.25, -1.5] };   // what it frames: as wide as the narrowest page, so its height sets the distance on every page
  const DIST = FRAME.height / 2 / Math.tan(FOV * RAD / 2);
  const CAM0 = [FRAME.center[0], FRAME.center[1] + DIST * Math.sin(TILT * RAD), FRAME.center[2] + DIST * Math.cos(TILT * RAD)];   // where the camera is, unswayed
  const TAN_V = Math.tan(FOV * RAD / 2), TAN_W = FRAME.width / 2 / DIST;   // the frame's half height and half width, as tangents from the camera
  const Z_FAR = -16, Z_NEAR = 3.4;          // the sea's far edge (the horizon) and its near edge (below the window)
  const D_FAR = CAM0[2] - Z_FAR, D_LOW = CAM0[1] / Math.tan((TILT + FOV / 2) * RAD);   // the horizon's distance, and the distance at the frame's foot
  const INV_FAR = 1 / D_FAR, INV_SPAN = 1 / (1 / D_LOW - 1 / D_FAR);
  const ROWS = 8, ZONE_SPAN = ROWS / 0.9;   // eight bands of depth fill the sea from the horizon to 0.9 of the way to the frame's foot
  const HORIZON_E = -CAM0[1] / Math.hypot(D_FAR, CAM0[1]);   // the sine of the horizon's elevation, from the camera
  const SKY_SPAN = Math.sin((FOV / 2 - TILT) * RAD) - HORIZON_E;   // from the horizon to the frame's top, in the same sines
  const WINDOW = [0.86, 0.92, 6, 0.09, 0.02];  // the window: its half width (u, in the canvas's half widths) and half height (v, in the frame's half heights), how square its corners are, how far in it fades, and how far up its middle is (room above the great wave's peak)

  // ── Small things ────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sstep = (a, b, v) => ease((v - a) / (b - a));
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);

  // How much of the scene is shown at a place in the camera's view: u across (1 at the canvas's
  // side: the frame's on the narrowest pages), v up (1 at the frame's top). 1 inside a wide
  // soft-cornered shape, fading over its last WINDOW[3].
  function windowAt(u, v) {
    const r = Math.pow(Math.pow(Math.abs(u) / WINDOW[0], WINDOW[2]) + Math.pow(Math.abs(v - WINDOW[4]) / WINDOW[1], WINDOW[2]), 1 / WINDOW[2]);
    return 1 - ease((r - (1 - WINDOW[3])) / WINDOW[3]);
  }

  // ── The settings ────────────────────────────────────────────────────────────
  // Wave amplitude, Sun size and Sparkle rate (0 to 100) as shares, 0 to 1.
  function shareOf(v) {
    return numberOr(v, 50) / 100;
  }
  // Sky glow (0 to 100) as a share: all of it unless set.
  function skyOf(v) {
    return numberOr(v, 100) / 100;
  }
  // Camera drift (0 to 100) as a share of the usual sway: none at 0, twice at 100.
  function driftOf(v) {
    return numberOr(v, 50) / 50;
  }

  // ── The sound ───────────────────────────────────────────────────────────────
  const BAND_RUNS = [2, 3];                 // the log bands a band of depth hears: the farthest from band 2 (84 Hz), each three bands, so the nearest ends with band 25 (4.4 kHz): where a speaking voice is
  const IDLE = [0.55, 0.5, 0.85, 0.12, 2.2, 0.25];   // with the mic off and Idle animation on: a swell this high, this fast, this far behind from band to band, less this; made a row by times this, less this
  // The run of log bands band b hears: its first, and the one after its last. Null if b is not one of the eight.
  function runOf(b) {
    return Number.isInteger(b) && b >= 0 && b < ROWS ? [BAND_RUNS[0] + BAND_RUNS[1] * b, BAND_RUNS[0] + BAND_RUNS[1] * (b + 1)] : null;
  }
  // How loud band b is, 0..1: the mean of its run of log bands (each 0 to 255), times Gain, at most 1.
  function loudness(bins, b, gain) {
    const run = runOf(b);
    if (!bins || !run || bins.length < run[1]) return 0;
    let sum = 0;
    for (let i = run[0]; i < run[1]; i++) sum += bins[i];
    return Math.min(1, (sum / ((run[1] - run[0]) * 255)) * gain);
  }
  // With the mic off and Idle animation on, the bands of depth rise in turn, from the far one in: what row b asks at time t.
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

  // ── The ear ─────────────────────────────────────────────────────────────────
  // On speech every band rises and falls with the voice (the runs are 0.97 to 1.00 alike on the
  // recorded voices), so each band is taken against its own running average and spread, and what
  // is common to all eight is taken out: what is left, the shape of the moment, stands some rows
  // out. Beside it, the voice's own colour (each band's average against the mean of the eight)
  // keeps the farthest band calm for a voice with little below its pitch, and stirs it for a deep
  // one or for music. The common part, the loudness, raises the whole sea (below).
  const STEP = 1 / 60, STEPS_MAX = 6;       // the sea's step, in seconds, and the most taken in one frame
  const SEED = 20260621;                    // what the sea's day is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square: a sound held steady does not make a small change huge); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // a new ear: each band's average, its spread (as a square), and the size of the voice's shape
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt, a second; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going (more slowly, so that it holds between syllables), a second
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const EAR_Z = new Float64Array(ROWS);

  // A sea, made from a seed: its ear (avg, spread, size, gate, tone, rows), and everything else below.
  function createSea(seed) {
    const st = {
      seed, rand: 0, clock: 0, left: 0,
      avg: new Float64Array(ROWS), spread: new Float64Array(ROWS), size: 0, gate: 0, voice: 0, tone: new Float64Array(ROWS), rows: new Float64Array(ROWS),
      lookAmp: 0, lookSun: 0, lookSpark: 0, lookSky: 0, lookDrift: 0,
      sea: 0, lift: 0, amps: new Float64Array(ROWS), exc: new Float64Array(ROWS), swell: 0, cross: 0, trebleFloor: 0, bassFloor: 0, sparkle: 0, breath: 0, twinkle: 0, churn: 0,
      waveOn: false, waveT: 0, waveS: 0, waveWant: 0, boost: 0, churnOld: 0, mist: 0, lace: 0, settle: 0, settleWanted: false, settleAt: Infinity, broke: new Uint8Array(SPRAY_COLS), puffed: new Uint8Array(PUFF_X.length),
      sprayOn: new Uint8Array(SPRAY_MOST), sprayPos: new Float64Array(3 * SPRAY_MOST), sprayVel: new Float64Array(3 * SPRAY_MOST), spraySize: new Float64Array(SPRAY_MOST), sprayAge: new Float64Array(SPRAY_MOST), sprayLife: new Float64Array(SPRAY_MOST), sprayOp: new Float64Array(SPRAY_MOST), sprayNext: 0, sprayN: 0,
      mistOn: new Uint8Array(MIST_MOST), mistPos: new Float64Array(3 * MIST_MOST), mistVel: new Float64Array(3 * MIST_MOST), mistSize: new Float64Array(MIST_MOST), mistGrow: new Float64Array(MIST_MOST), mistAge: new Float64Array(MIST_MOST), mistLife: new Float64Array(MIST_MOST), mistPeak: new Float64Array(MIST_MOST), mistN: 0,
    };
    lay(st);
    return st;
  }
  // The sea laid again whole, as it was made.
  function lay(st) {
    st.rand = (st.seed * 2654435761) >>> 0; st.clock = 0; st.left = 0;
    resetEar(st); st.gate = 0; st.voice = 0; st.tone.fill(0); st.rows.fill(0);
    st.lookAmp = 0.5; st.lookSun = 0.5; st.lookSpark = 0.5; st.lookSky = 1; st.lookDrift = 1;
    st.sea = 0; st.lift = 0; st.amps.fill(0); st.exc.fill(0); st.swell = 0; st.cross = 0; st.trebleFloor = 0; st.bassFloor = 0; st.sparkle = 0; st.breath = 0; st.twinkle = 0; st.churn = 0;
    for (let b = 0; b < ROWS; b++) st.amps[b] = ZONE_D[b] * (WAVE_AMP[0] + WAVE_AMP[1] * st.lookAmp) * AMP[0];
    st.waveOn = false; st.waveT = 0; st.waveS = 0; st.waveWant = 0; st.boost = 0; st.churnOld = 0; st.mist = 0; st.lace = 0; st.settle = 0; st.settleWanted = false; st.settleAt = Infinity; st.broke.fill(0); st.puffed.fill(0);
    for (const a of [st.sprayOn, st.sprayPos, st.sprayVel, st.spraySize, st.sprayAge, st.sprayLife, st.sprayOp, st.mistOn, st.mistPos, st.mistVel, st.mistSize, st.mistGrow, st.mistAge, st.mistLife, st.mistPeak]) a.fill(0);
    st.sprayNext = 0; st.sprayN = 0; st.mistN = 0;
  }
  // The ear starts again, as new (after the page has stopped drawing for a while).
  function resetEar(st) {
    st.avg.fill(EAR0[0]); st.spread.fill(EAR0[1]); st.size = EAR0[2];
  }
  // The sea's own generator: 0 to 1, its state kept as a number in the sea.
  function rand(st) {
    st.rand = (st.rand + 0x6D2B79F5) >>> 0; let t = st.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // One step of the ear: what each row asks, from the bands (or, with the mic off and Idle animation on, the bands rising in turn).
  function hear(st, how) {
    const voiced = how.mic && how.level > NORM[3], clear = how.mic && how.level > GATE[0] ? 1 : 0;
    st.gate += (clear - st.gate) * (1 - Math.exp(-(clear ? GATE[1] : GATE[2]) * STEP));
    if (!clear) st.gate = settle(st.gate);
    st.voice += (clear - st.voice) * (1 - Math.exp(-(clear ? VOICE_RATE[0] : VOICE_RATE[1]) * STEP));
    if (!clear) st.voice = settle(st.voice);
    const ka = 1 - Math.exp(-NORM[0] * STEP), ks = 1 - Math.exp(-NORM[1] * STEP);
    let mean = 0, avgMean = 0;
    for (let b = 0; b < ROWS; b++) {
      const x = how.bands[b];
      if (voiced) { st.avg[b] += (x - st.avg[b]) * ka; const d = x - st.avg[b]; st.spread[b] += (d * d - st.spread[b]) * ks; }
      EAR_Z[b] = (x - st.avg[b]) / Math.sqrt(st.spread[b] + NORM[2]);
      mean += EAR_Z[b] / ROWS; avgMean += st.avg[b] / ROWS;
    }
    let sq = 0;
    for (let b = 0; b < ROWS; b++) sq += (EAR_Z[b] - mean) * (EAR_Z[b] - mean) / ROWS;
    if (voiced) st.size += (Math.sqrt(sq) - st.size) * (1 - Math.exp(-SHAPE[0] * STEP));
    for (let b = 0; b < ROWS; b++) {
      st.tone[b] = (st.avg[b] - avgMean) / Math.max(avgMean, TONE[1]);
      const want = how.mic ? clamp(st.voice * TONE[0] * st.tone[b] + st.gate * (EAR_Z[b] - mean) / Math.max(st.size, SHAPE[1]) * SHAPE[2], SHAPE[3], SHAPE[4]) : how.idle ? idle(b, st.clock) : 0;
      st.rows[b] += (want - st.rows[b]) * (1 - Math.exp(-(want > st.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) st.rows[b] = settle(st.rows[b]);
    }
  }

  // ── The swell and the light ─────────────────────────────────────────────────
  // Rows of swell roll in from the horizon toward the camera, long and slow far out and short near.
  // The whole sea rises with the level and is lifted by each syllable; each band of depth swells
  // by its row. The sun breathes with the bass and the voice; treble sets glints twinkling.
  const SEA_RATE = [2.2, 0.6], LIFT_RATE = [14, 3], AMP_RATE = [5, 2];   // how fast the sea follows the level, the lift the voice, and a band's swell what it is asked, up and down, a second
  const AMP = [0.0062, 0.0125, 0.0105];     // a band's swell as a share of its distance: in silence, and more for the level and for the voice
  const ROW_LEAST = 0.2;                    // a band swells 1 and its row times the whole sea's, at least this (at most 2.3, as a row is held to 1.3)
  const WAVE_AMP = [0.4, 1.2];              // Wave amplitude's share of the swell: this at 0, and this much more at 100
  const IDLE_SEA = [0.3, 0.2];              // with the mic off and Idle animation on, the sea swells as if to this level and this voice
  const PERIOD = [3.4, 2.3], CROSS = 0.8;   // seconds between crests, calm and loud; the cross swell goes round at this share of the swell's pace
  const SWELL_TURNS = 64;                   // the swell is counted in crests and kept below this many, so that each crest's own shape (LEN_K) comes round whole
  const LAW = [2.7, 16, 1.35];              // a swell is LAW[0] long LAW[1] from the camera, and its length goes as the distance to the power LAW[2]: long far out, short near
  const KC = (2 * Math.PI / LAW[0]) * Math.pow(LAW[1], LAW[2]) / (LAW[2] - 1), KP = 1 - LAW[2];   // so its phase is -KC * D^KP
  const CAPS = [0.5, 0.9, 0.45, 2.2, 0.9, 0.5], EXC_RATE = [6, 2.5];   // whitecaps on a band: so much of the sea and of its row, less this, times this, at most this (half that with the mic off); followed at so many a second, up and down
  const FLOOR_RATE = [3, 0.05];             // the floors of the treble and the bass rise to them, and fall, so fast a second
  const TREBLE = 14, BASS = 3.5;            // the treble and the bass over their floors, times these (and Gain)
  const SPARKLE_RATE = [10, 3], BREATH_RATE = [6, 1.5], BREATH = [0.55, 0.45];   // how fast the twinkling and the sun's breath follow, up and down; the breath's share of the bass and of the voice
  const IDLE_LIGHT = [0.25, 0.2, 0.7, 0.3]; // with the mic off and Idle animation on: the twinkling is 0.25 and 0.2 more on a wave 0.7 a second; the sun breathes as if to a voice of 0.3
  const TWINKLE = [3, 7, 0.15, 0.85, 0.3, 1.4, 1.3];   // the glints change three times a second and up to seven more: for what is shown of the twinkling (0.15 of it always and 0.85 for the treble, times 0.3 and up to 1.4 more for Sparkle rate, at most 1.3)
  const LOOK_RATE = 6;                      // how fast the look follows a setting moved, a second
  // The middle of band of depth b, as a distance from the camera.
  function zoneD(b) {
    return 1 / (INV_FAR + ((b + 0.5) / ZONE_SPAN) / INV_SPAN);
  }
  const ZONE_D = Float64Array.from({ length: ROWS }, (x, b) => zoneD(b));
  // What is shown of the twinkling, for the sea's sparkle and Sparkle rate's share as the look has it.
  function twinkleOf(sparkle, look) {
    return Math.min(TWINKLE[6], (TWINKLE[2] + TWINKLE[3] * sparkle) * (TWINKLE[4] + TWINKLE[5] * look));
  }
  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  // The look follows the settings, one step: each eased toward its own at LOOK_RATE, and put on it once within a ten-thousandth.
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);
  function looks(st, how) {
    const k = 1 - Math.exp(-LOOK_RATE * STEP);
    st.lookAmp = toward(st.lookAmp, how.amp, k); st.lookSun = toward(st.lookSun, how.sun, k); st.lookSpark = toward(st.lookSpark, how.sparkle, k);
    st.lookSky = toward(st.lookSky, how.sky, k); st.lookDrift = toward(st.lookDrift, how.drift, k);
  }
  // The look put on the settings as they are (when the scene starts).
  function snapLooks(st, how) {
    st.lookAmp = how.amp; st.lookSun = how.sun; st.lookSpark = how.sparkle; st.lookSky = how.sky; st.lookDrift = how.drift;
  }
  // One step of the swell and the light.
  function swell(st, how) {
    const idleOn = !how.mic && how.idle;
    st.sea = follow(st.sea, how.mic ? how.level : idleOn ? IDLE_SEA[0] : 0, SEA_RATE[0], SEA_RATE[1]);
    st.lift = follow(st.lift, how.mic ? how.flame : idleOn ? IDLE_SEA[1] : 0, LIFT_RATE[0], LIFT_RATE[1]);
    st.sea = settle(st.sea); st.lift = settle(st.lift);
    const wa = WAVE_AMP[0] + WAVE_AMP[1] * st.lookAmp;
    for (let b = 0; b < ROWS; b++) {
      const m = Math.max(ROW_LEAST, 1 + st.rows[b]);
      st.amps[b] = follow(st.amps[b], ZONE_D[b] * wa * (AMP[0] + (AMP[1] * st.sea + AMP[2] * st.lift) * m), AMP_RATE[0], AMP_RATE[1]);
      const e = clamp((CAPS[0] * st.sea + CAPS[1] * st.rows[b] - CAPS[2]) * CAPS[3], 0, CAPS[4]) * (idleOn ? CAPS[5] : 1) * (1 - Math.max(st.churn, st.churnOld));
      st.exc[b] = settle(follow(st.exc[b], e, EXC_RATE[0], EXC_RATE[1]));
    }
    const period = PERIOD[0] + (PERIOD[1] - PERIOD[0]) * clamp(st.sea * 1.2, 0, 1), turn = 2 * Math.PI;
    st.swell = (st.swell + STEP / period) % SWELL_TURNS;
    st.cross = (st.cross + CROSS * STEP * turn / period) % turn;
    // The light.
    st.trebleFloor = follow(st.trebleFloor, how.treble, FLOOR_RATE[0], FLOOR_RATE[1]);
    st.bassFloor = follow(st.bassFloor, how.bass, FLOOR_RATE[0], FLOOR_RATE[1]);
    const tre = how.mic ? clamp((how.treble - st.trebleFloor) * TREBLE * how.gain, 0, 1) : idleOn ? IDLE_LIGHT[0] + IDLE_LIGHT[1] * Math.sin(IDLE_LIGHT[2] * st.clock) : 0;
    const bas = how.mic ? clamp((how.bass - st.bassFloor) * BASS * how.gain, 0, 1) : 0;
    st.sparkle = settle(follow(st.sparkle, tre, SPARKLE_RATE[0], SPARKLE_RATE[1]));
    st.breath = settle(follow(st.breath, BREATH[0] * bas + BREATH[1] * (how.mic ? how.flame : idleOn ? IDLE_LIGHT[3] : 0), BREATH_RATE[0], BREATH_RATE[1]));
    st.twinkle = (st.twinkle + STEP * (TWINKLE[0] + TWINKLE[1] * twinkleOf(st.sparkle, st.lookSpark))) % 1000;
  }

  // ── The great wave ──────────────────────────────────────────────────────────
  // A thump of the mic is a great wave: it rears up from the horizon, its face lit from behind by
  // the sun, its lip curls over and plunges toward the camera, throwing spray and mist; the
  // whitewater runs in, the sea is left churned white and the foam breaks into lace. After the
  // calm wait (and never before the water has run in and stayed churned a moment) the sea settles.
  const WAVE_T = [1.6, 0.55, 0.6, 0.45, 0.55, 1.8];   // its life, in seconds: rising, steepening, curling, plunging, collapsing, and the whitewater running in
  const T1 = WAVE_T[0], T2 = T1 + WAVE_T[1], T3 = T2 + WAVE_T[2], T4 = T3 + WAVE_T[3], TB = T3 + 0.2, TDONE = TB + WAVE_T[5] + 1.2;   // risen, steep, curled, plunged; broken; done with
  const Z_START = -15.5, Z_BREAK = -3.4, V_END = (Z_BREAK - Z_START) * 0.8 / T3;   // where it rises and where it breaks; how fast it goes on after, slowing to a stop
  const PEEL = 0.09, PEAK_X = -1.2;         // it breaks first at x = PEAK_X and peels to both sides, so many seconds a unit
  const HMAX = 1.7, WAVE_H = [0.88, 0.24]; // its height where it is highest, at the usual strength; Wave amplitude's share of it: this at 0 and this much more at 100 (so that its crest stands inside the window)
  const RIB_W = 10.5;                       // its sheet reaches this far either way across
  const NCOL = 48, COL_X = [-12, 24 / (NCOL - 1)];   // the wave as the sea and its sheet are told it: so many columns across, from x = -12, so far apart
  const T_OFF = TDONE + PEEL * Math.max(Math.abs(COL_X[0] - PEAK_X), Math.abs(COL_X[0] + COL_X[1] * (NCOL - 1) - PEAK_X));   // it is done with once its furthest column's own time is past TDONE
  const WAVE_RATE = 2, BOOST = [0.25, 0.5]; // how fast a wave's strength follows a stronger thump's while it rises; a thump while it breaks churns the sea this much more, which dies at this rate a second
  const CHURN = [4, 0.45, 0.5, 0.7];        // the churned sea: rises at, falls at, is held at until the sea settles, and falls at then, a second (what a new wave finds churned fades at the second, or the fourth while the sea settles)
  const MIST = [3, 0.35, 0.32, 0.6];        // the mist: the same
  const LACE = [0.25, 0.8, 1.5];             // the foam begins to break into lace this long into the run-in, at this rate a second; it mends at this rate once the sea is calm
  const HOLD_S = 1.6, SETTLE_S = 4.5, UNSETTLE_S = 0.6;   // the sea stays churned this long after the run at least; it settles over this long; a new wave takes it back over this long
  const SNAP = 2e-3;                        // churn, mist and lace this small are none
  const JOSTLE = [0.65, 0.8];               // a peak of the mic while the sea is churned is a wave this strong, or this much while one still rises
  const GAP_S = 1;                          // the page stopping for longer than this (as the shatter machine counts it) is a gap
  // Spray and mist.
  const SPRAY_MOST = 1200, SPRAY_COLS = 81, MIST_MOST = 48;   // drops in the pool, the columns that throw them, puffs of mist at most
  const GRAVITY = 6.5, SPRAY_DRAG = 0.6, SPRAY_IN = 0.1, SPRAY_OUT = 0.25;   // a drop falls so fast, is slowed so much, comes in over this long and goes out over this long, in seconds
  const DRIFT_P = 0.24, BURST_N = 3, FRONT_P = 0.05, HAZE_P = 0.02;   // spindrift: the chance a column throws a drop in a step, for a steep full wave; drops a column throws as its lip lands; the chance the whitewater's front throws one; the chance of a puff of haze while the sea is churned
  const PUFF_X = (() => { const r = rng(31), out = []; for (let i = 0; i < 16; i++) out.push(-8 + 16 * (i + 0.2 + 0.6 * r()) / 16); return out; })();   // where the mist rises as the wave breaks
  const WV = new Float64Array(7), WF = new Float64Array(2), WW = new Float64Array(7);   // the wave in hand, the whitewater's front, and whiteFront's own wave
  const easeOut3 = (t) => { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t) * (1 - t); };

  // The great wave at a place whose own time is tau (the sides are later) and whose full height is hc, into out:
  // [how far risen, steep, curled, plunged, collapsed, its height, where its crest's foot is (z)].
  function waveAt(out, tau, hc) {
    const g = sstep(0, T1 + 0.2, tau), steep = sstep(T1 - 0.6, T2, tau), curl = sstep(T2 - 0.15, T3, tau);
    const plunge = sstep(T3 - 0.1, T4, tau), coll = sstep(T4 - 0.3, T4 + WAVE_T[4], tau);
    let zc;
    if (tau <= T3) { const u = clamp(tau / T3, 0, 1); zc = Z_START + (Z_BREAK - Z_START) * u * (1.2 - 0.2 * u); }
    else { const d = Math.min(tau - T3, 2); zc = Z_BREAK + V_END * d * (1 - 0.25 * d); }
    out[0] = g; out[1] = steep; out[2] = curl; out[3] = plunge; out[4] = coll;
    out[5] = hc * Math.pow(g, 1.4) * (1 - 0.25 * plunge) * (1 - 0.88 * coll) * (1 - sstep(TDONE - 1, TDONE, tau)); out[6] = zc;   // what is left of it sinks away before it is done with
    return out;
  }
  // How far ahead of its crest's foot the lip's tip reaches.
  function tipOf(w) {
    return 0.12 * w[5] * w[1] + 0.18 * w[5] * w[2] + (0.78 + 0.25 * w[3]) * w[5] * w[2];
  }
  // The profile of the sheet, as eight (forward of the crest's foot, height) pairs into out: a long back, the crest,
  // four points of the face that curl over into the lip and the barrel's inside, and the face's foot.
  const FACE = [0.18, 0.36, 0.54, 0.76];
  const CURL = [[0.42, 0, 0.99, -0.08], [0.78, 0.25, 0.62, -0.58], [0.5, 0, 0.5, -0.22], [0.3, 0, 0.28, 0]];   // each curled point: forward (and more for the plunge), up (and more for the plunge), in heights
  function controls(w, out) {
    const H = Math.max(w[5], 1e-4), st = w[1], cu = w[2], pl = w[3];
    const Lb = 0.9 + 1.4 * H, cx = 0.12 * H * st + 0.18 * H * cu, fx = cx + (1.05 - 0.75 * st) * H + 0.15, p = 1 + 1.2 * st;
    out[0] = -Lb; out[1] = 0; out[2] = -0.5 * Lb; out[3] = 0.56 * H; out[4] = cx; out[5] = H;
    for (let k = 0; k < 4; k++) {
      const ux = cx + (fx - cx) * Math.pow(FACE[k], p), uy = H * (1 - FACE[k]), c = CURL[k];
      out[6 + 2 * k] = ux + (cx + (c[0] + c[1] * pl) * H - ux) * cu;
      out[7 + 2 * k] = uy + (H * (c[2] + c[3] * pl) - uy) * cu;
    }
    out[14] = fx; out[15] = 0;
    return 8;
  }
  // Catmull-Rom through the n control points, per points a stretch, into out (pairs); seg is how far along the stretches each is.
  function sampleProfile(ctl, n, per, out, seg) {
    let o = 0;
    for (let s = 0; s < n - 1; s++) {
      const i0 = Math.max(s - 1, 0), i2 = s + 1, i3 = Math.min(s + 2, n - 1);
      for (let i = 0; i < per; i++) {
        const t = i / per, t2 = t * t, t3 = t2 * t;
        for (let c = 0; c < 2; c++) {
          const p0 = ctl[2 * i0 + c], p1 = ctl[2 * s + c], p2 = ctl[2 * i2 + c], p3 = ctl[2 * i3 + c];
          out[2 * o + c] = 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
        }
        seg[o] = s + t; o++;
      }
    }
    out[2 * o] = ctl[2 * (n - 1)]; out[2 * o + 1] = ctl[2 * (n - 1) + 1]; seg[o] = n - 1; o++;
    return o;
  }
  // The wave's full height at x across: its strength, Wave amplitude's share, lower at its sides, its crest uneven.
  function hcOf(st, x) {
    return HMAX * st.waveS * (WAVE_H[0] + WAVE_H[1] * st.lookAmp) * (1 - 0.72 * sstep(5, 11, Math.abs(x - 0.4 * PEAK_X))) * (0.93 + 0.07 * Math.cos(0.9 * x + 0.4))
      * (1 + 0.03 * Math.sin(1.7 * x + 0.3) + 0.02 * Math.sin(3.1 * x + 1.9));
  }
  // The wave's own time at x across (later at its sides).
  function tauOf(st, x) {
    return st.waveT - PEEL * Math.abs(x - PEAK_X);
  }
  // Where the whitewater's front is (z) and how tall, at a place whose own time is tau, into out.
  function whiteFront(out, tau, hc) {
    if (tau < TB) { waveAt(WW, tau, hc); out[0] = WW[6] + tipOf(WW); out[1] = 0; return out; }
    waveAt(WW, TB, hc);
    const z0 = WW[6] + tipOf(WW), u = (tau - TB) / WAVE_T[5];
    out[0] = z0 + (Z_NEAR + 1 - z0) * easeOut3(u) + Math.max(0, tau - TB - WAVE_T[5]) * 0.6;
    out[1] = 0.14 * hc * sstep(0.06, 0.3, u) * Math.pow(1 - clamp(u, 0, 1), 0.8);
    return out;
  }
  // The wave as the sea and its sheet are told it, for each column across, as far on as `ahead` seconds: into ca [where its crest's
  // foot is, its height, steep, curled], cb [plunged, collapsed, the whitewater's front and its height], cc [the churn there, how much of
  // the sheet is left]. When there is no wave its height is nothing and its front far off.
  function waveCols(ca, cb, cc, st, ahead) {
    const on = st.waveOn, t0 = st.waveT + (on ? ahead : 0);
    for (let c = 0; c < NCOL; c++) {
      const x = COL_X[0] + COL_X[1] * c, tau = t0 - PEEL * Math.abs(x - PEAK_X), hc = hcOf(st, x), o = 4 * c;
      waveAt(WV, tau, hc);
      const H = on ? WV[5] : 0;
      ca[o] = WV[6]; ca[o + 1] = H; ca[o + 2] = WV[1]; ca[o + 3] = WV[2];
      if (on) whiteFront(WF, tau, hc);
      cb[o] = WV[3]; cb[o + 1] = WV[4]; cb[o + 2] = on ? WF[0] : Z_NEAR + 4; cb[o + 3] = on ? WF[1] : 0;
      cc[o] = st.churn * (on ? sstep(TB - 0.1, TB + 0.5, tau) : 1) * (1 - sstep(7, 11, Math.abs(x)));
      cc[o + 1] = on ? (1 - sstep(0.1, 0.6, WV[4])) * sstep(0, 0.08, H) : 0; cc[o + 2] = st.churnOld * (1 - sstep(7, 11, Math.abs(x))); cc[o + 3] = 0;
    }
  }

  // A drop of spray, if the pool has room: at (x, y, z), moving (vx, vy, vz), so large, living so long, so opaque.
  function drop(st, x, y, z, vx, vy, vz, size, life, op) {
    if (st.sprayN >= SPRAY_MOST) return -1;
    let i = st.sprayNext;
    while (st.sprayOn[i]) i = (i + 1) % SPRAY_MOST;
    st.sprayNext = (i + 1) % SPRAY_MOST;
    const o = 3 * i;
    st.sprayOn[i] = 1; st.sprayN++;
    st.sprayPos[o] = x; st.sprayPos[o + 1] = y; st.sprayPos[o + 2] = z; st.sprayVel[o] = vx; st.sprayVel[o + 1] = vy; st.sprayVel[o + 2] = vz;
    st.spraySize[i] = size; st.sprayAge[i] = 0; st.sprayLife[i] = life; st.sprayOp[i] = op;
    return i;
  }
  // How opaque drop i is: it comes in over SPRAY_IN and goes out over the last SPRAY_OUT of its life.
  function sprayAlpha(st, i) {
    return st.sprayOp[i] * ease(st.sprayAge[i] / SPRAY_IN) * clamp((st.sprayLife[i] - st.sprayAge[i]) / SPRAY_OUT, 0, 1);
  }
  // A puff of mist, if there is room: at (x, y, z), so large, at most so opaque, living so long. It rises and drifts back out to sea.
  function puff(st, x, y, z, size, peak, life) {
    let i = 0;
    while (i < MIST_MOST && st.mistOn[i]) i++;
    if (i === MIST_MOST) return -1;
    const o = 3 * i;
    st.mistOn[i] = 1; st.mistN++;
    st.mistPos[o] = x; st.mistPos[o + 1] = y; st.mistPos[o + 2] = z;
    st.mistVel[o] = (rand(st) - 0.5) * 0.12; st.mistVel[o + 1] = 0.06 + 0.1 * rand(st); st.mistVel[o + 2] = -(0.15 + 0.25 * rand(st));
    st.mistSize[i] = size; st.mistGrow[i] = 0.22 + 0.2 * rand(st); st.mistAge[i] = 0; st.mistLife[i] = life; st.mistPeak[i] = peak;
    return i;
  }
  // How opaque puff i is: it comes in over 0.8 s and goes out over the second half of its life.
  function mistAlpha(st, i) {
    return st.mistPeak[i] * sstep(0, 0.8, st.mistAge[i]) * (1 - sstep(0.45, 1, st.mistAge[i] / st.mistLife[i]));
  }
  // A burst of spray across the wave's lip (a thump while it breaks).
  function burst(st, strength) {
    for (let n = 0, m = Math.round(60 * strength); n < m; n++) {
      const x = (rand(st) - 0.5) * 12, hc = hcOf(st, x);
      waveAt(WV, tauOf(st, x), hc);
      const y = 0.1 + rand(st) * 0.4, z = WV[6] + tipOf(WV) + rand(st) * 0.2;
      drop(st, x, y, z, (rand(st) - 0.5) * 0.6, 1.2 + 2.2 * rand(st), 0.4 + 1.4 * rand(st), 0.012 + 0.02 * rand(st), 1.2 + 0.6 * rand(st), 0.8);
    }
  }

  // A thump (strength 1), or a peak while the sea is churned: a new wave from the horizon; while one rises, it is stronger; while it breaks, the sea churns more.
  function thump(st, strength) {
    st.settleWanted = false; st.settleAt = Infinity;
    if (st.waveOn && st.waveT < TB) { st.waveWant = Math.max(st.waveWant, strength); return; }
    if (st.waveOn && st.waveT < TDONE) { st.boost = Math.min(1, st.boost + BOOST[0] * strength); burst(st, strength); return; }
    // What is churned stays where it is and fades, whatever the new wave's front; the new wave churns the sea behind its own.
    st.churnOld = Math.max(st.churnOld, st.churn); st.churn = 0;
    st.waveOn = true; st.waveT = 0; st.waveS = strength; st.waveWant = strength; st.broke.fill(0); st.puffed.fill(0);
  }
  // The calm wait is over: the sea settles once the wave has run in and the sea stayed churned a moment (the wave's end sets when).
  function calm(st) {
    st.settleWanted = true;
  }
  // The page stopped drawing for a while: if the shatter machine started again, the sea settles in its own time. The ear keeps what it
  // has learnt (starting it again made a burst of rows at their limits); nothing of it moves with time.
  function heedGap(st, reset) {
    if (reset) calm(st);
  }
  // One step of the great wave, its spray and its mist, and of the churned sea.
  function waveStep(st) {
    let churnT = 0, mistT = 0;
    if (st.waveOn) {
      st.waveT += STEP;
      st.waveS = follow(st.waveS, st.waveWant, WAVE_RATE, WAVE_RATE);
      for (let i = 0; i < SPRAY_COLS; i++) {
        const x = -RIB_W + 2 * RIB_W * i / (SPRAY_COLS - 1), tau = tauOf(st, x), hc = hcOf(st, x);
        if (hc < 0.05) continue;
        waveAt(WV, tau, hc);
        const H = WV[5], steep = WV[1], curl = WV[2], plunge = WV[3], zc = WV[6];
        // Spindrift: fine spray blown back off the crest as it rears and curls.
        if (steep > 0.2 && plunge < 0.5 && rand(st) < DRIFT_P * steep * (1 - 2 * plunge) * hc / HMAX) {
          const dx = (rand(st) - 0.5) * 0.2, y = H * (0.97 + 0.06 * rand(st)), z = zc + 0.12 * H * steep + 0.3 * H * curl + 0.1 * rand(st);
          drop(st, x + dx, y, z, (rand(st) - 0.5) * 0.25, 0.4 + 0.8 * rand(st), -(0.6 + 1.2 * rand(st)), 0.012 + 0.014 * rand(st), 0.6 + 0.5 * rand(st), 0.3);
        }
        // Where the lip lands: most of it low, a few drops thrown high.
        if (!st.broke[i] && tau >= TB) {
          st.broke[i] = 1;
          const tipZ = zc + tipOf(WV);
          for (let n = 0; n < BURST_N; n++) {
            const r = rand(st), dx = (rand(st) - 0.5) * 0.5, y = 0.1 + 0.25 * H * rand(st), z = tipZ + 0.25 * rand(st);
            drop(st, x + dx, y, z, (rand(st) - 0.5) * 0.35, (0.6 + 2.4 * r * r) * st.waveS, (0.2 + 0.8 * rand(st)) * st.waveS, 0.01 + 0.016 * rand(st), 0.7 + 0.6 * rand(st), 0.8);
          }
        }
        // The whitewater's front throws a little spray as it runs in.
        if (tau > TB + 0.2 && tau < TB + WAVE_T[5] && rand(st) < FRONT_P) {
          whiteFront(WF, tau, hc);
          const dx = (rand(st) - 0.5) * 0.4;
          drop(st, x + dx, 0.05, WF[0], (rand(st) - 0.5) * 0.3, 0.4 + 0.8 * rand(st) * WF[1] / 0.4, 0.4 + 0.5 * rand(st), 0.01 + 0.012 * rand(st), 0.6 + 0.3 * rand(st), 0.7);
        }
      }
      // Mist rises where the lip lands, and again a moment later nearer.
      for (let k = 0; k < PUFF_X.length; k++) {
        const x = PUFF_X[k], tau = tauOf(st, x), hc = hcOf(st, x);
        if (hc < 0.2) continue;
        if (st.puffed[k] === 0 && tau >= TB) { st.puffed[k] = 1; waveAt(WV, tau, hc); const size = 1.3 + 0.5 * rand(st), life = 6 + 2 * rand(st); puff(st, x, 0.55 * WV[5] + 0.3, WV[6] + tipOf(WV), size, 0.42, life); }
        if (st.puffed[k] === 1 && tau >= TB + 0.5) { st.puffed[k] = 2; waveAt(WV, TB, hc); const dx = rand(st) - 0.5, size = 1.0 + 0.4 * rand(st), life = 5 + 2 * rand(st); puff(st, x + dx, 0.3, WV[6] + tipOf(WV) + 0.8, size, 0.26, life); }
      }
      const tc = st.waveT;   // the wave's own time where it breaks first
      churnT = tc >= TB && tc < TB + WAVE_T[5] ? 1 : tc >= TB ? CHURN[2] : 0;
      mistT = tc >= TB && tc < TB + 1.2 ? 1 : tc >= TB ? MIST[2] : 0;
      if (st.waveT > T_OFF) {
        st.waveOn = false;
        if (st.settleAt === Infinity) st.settleAt = st.clock + HOLD_S;
      }
    } else if (Math.max(st.churn, st.churnOld) > 0.02 && st.settle < 1) { churnT = CHURN[2]; mistT = MIST[2]; }
    churnT = Math.min(1, churnT + st.boost);
    st.boost = settle(st.boost * Math.exp(-BOOST[1] * STEP));
    // The sea settles after the calm wait, once the water has run in and stayed churned a moment.
    const settling = st.settleWanted && !st.waveOn && st.clock >= st.settleAt;
    if (settling) { st.settle = Math.min(1, st.settle + STEP / SETTLE_S); churnT = 0; mistT = 0; }
    else if (st.waveOn) st.settle = Math.max(0, st.settle - STEP / UNSETTLE_S);
    st.churn = follow(st.churn, churnT, CHURN[0], settling ? CHURN[3] : CHURN[1]);
    st.churnOld = st.churnOld * Math.exp(-(settling ? CHURN[3] : CHURN[1]) * STEP);
    if (st.churnOld < SNAP) st.churnOld = 0;
    st.mist = follow(st.mist, mistT, MIST[0], settling ? MIST[3] : MIST[1]);
    if (st.waveOn ? st.waveT >= TB + LACE[0] : Math.max(st.churn, st.churnOld) > SNAP && !settling) st.lace = follow(st.lace, 1, LACE[1], LACE[1]);
    else if (settling && Math.max(st.churn, st.churnOld) < 0.01) st.lace = follow(st.lace, 0, LACE[2], LACE[2]);
    if (st.churn < SNAP && churnT === 0) st.churn = 0;
    if (st.mist < SNAP && mistT === 0) st.mist = 0;
    if (st.lace < SNAP && settling) st.lace = 0;
    // Lingering haze while the sea is churned.
    if (st.mist > 0.2 && !settling && rand(st) < HAZE_P) { const x = -7 + 14 * rand(st), z = Z_BREAK - 2 + 4 * rand(st), size = 1.0 + 0.6 * rand(st); puff(st, x, 0.25, z, size, 0.1, 6); }
    // The spray and the mist.
    const drag = Math.exp(-SPRAY_DRAG * STEP);
    let n = 0;
    for (let i = 0; i < SPRAY_MOST; i++) {
      if (!st.sprayOn[i]) continue;
      const o = 3 * i;
      st.sprayAge[i] += STEP;
      st.sprayVel[o + 1] -= GRAVITY * STEP; st.sprayVel[o] *= drag; st.sprayVel[o + 2] *= drag;
      st.sprayPos[o] += st.sprayVel[o] * STEP; st.sprayPos[o + 1] += st.sprayVel[o + 1] * STEP; st.sprayPos[o + 2] += st.sprayVel[o + 2] * STEP;
      // Into the water: it goes out from where it is, over at most SPRAY_OUT, without a jump.
      if (st.sprayVel[o + 1] < 0 && st.sprayPos[o + 1] < 0) st.sprayLife[i] = Math.min(st.sprayLife[i], st.sprayAge[i] + SPRAY_OUT * clamp((st.sprayLife[i] - st.sprayAge[i]) / SPRAY_OUT, 0, 1));
      if (st.sprayAge[i] >= st.sprayLife[i] - 1e-9) { st.sprayOn[i] = 0; continue; }
      n++;
    }
    st.sprayN = n;
    let m = 0;
    for (let i = 0; i < MIST_MOST; i++) {
      if (!st.mistOn[i]) continue;
      const o = 3 * i;
      st.mistAge[i] += STEP;
      st.mistPos[o] += st.mistVel[o] * STEP; st.mistPos[o + 1] += st.mistVel[o + 1] * STEP; st.mistPos[o + 2] += st.mistVel[o + 2] * STEP;
      st.mistSize[i] += st.mistGrow[i] * STEP;
      if (st.mistAge[i] >= st.mistLife[i] - 1e-9) { st.mistOn[i] = 0; continue; }
      m++;
    }
    st.mistN = m;
  }

  // ── What is drawn ───────────────────────────────────────────────────────────
  // Time reaches the shaders as phases, each wrapped where its wave comes round: a sine's at a turn,
  // a drifting noise's at the noise's own period, so that a shader's floats stay small on a source
  // left open for days. PH_RATES are the sines' rates (radians a second); SCROLL the noises' drifts (cells a second).
  const PH_RATES = [0.17, -0.11, 0.05, 0.4, -1.7, 1.3, 1.7, -2.3, 3.1, 4.4, -1.3, 2.9, -3.3, -4.1, 2.1, -3.0, -1.7, 2.6, 0.9, -0.6];
  const SCROLL = [[0, -1.6], [0.7, -0.9], [0.04, -0.75], [-0.06, -1.1], [0.03, 0.05], [0.05, -0.6], [-0.08, -0.8], [0, -0.9], [0, 1], [0, -2], [-0.2, -0.45], [0.3, -0.5]];
  const NOISE_PERIOD = 256;                 // the shaders' noise repeats every so many cells
  const LEN_K = [2 * Math.PI * 23 / 64, 2 * Math.PI * 17 / 64];   // how a crest's length is drawn from the one before: a whole number of turns in 64 crests
  const SUN_Z = -19.5, SUN_E_OVER = 0.72;   // the sun's distance, and how many of its radii its middle stands over the horizon
  const SUN_R = [0.018, 0.054, 0.05];       // its radius (a share of its distance): this at Sun size 0, this much more at 100; a breath makes it this share larger
  const SUN_LOOK = [0.22, 0.7, 2.8, 1.0, 0.45, 0.3, 0.2];   // a breath makes it brighter by this; the mist dims it by this; its glow is so many of its widths across and more for a breath, so strong and more for a breath, less when dimmed
  const CAP_ALL = [0.55, 2.2, 0.8];         // whitecaps on every crest: as the sea rises over this, times this, at most this
  const SWAY = [0.045, 0.09, 0.018, 0.23, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const SAIL = [150, 110, 35, -14, 28, -12.2];  // a distant sail: its round, how long it takes to cross, where in its round it starts, where it starts across and how far it goes, how far off
  function mod(v, m) { return ((v % m) + m) % m; }
  // The phases at time t, into ph (one for each of PH_RATES) and sc (two for each of SCROLL).
  function phasesOf(ph, sc, t) {
    for (let k = 0; k < PH_RATES.length; k++) ph[k] = mod(PH_RATES[k] * t, 2 * Math.PI);
    for (let k = 0; k < SCROLL.length; k++) { sc[2 * k] = mod(SCROLL[k][0] * t, NOISE_PERIOD); sc[2 * k + 1] = mod(SCROLL[k][1] * t, NOISE_PERIOD); }
  }
  // The sun's radius, as a share of its distance, for Sun size's share and its breath.
  function sunRadius(sun, breath) {
    return (SUN_R[0] + SUN_R[1] * sun) * (1 + SUN_R[2] * breath);
  }
  // How far the camera has drifted round the frame's middle at time t, for Camera drift's share (1 the usual).
  function orbitAt(t, share) {
    return share * (SWAY[0] * Math.sin(SWAY[1] * t) + SWAY[2] * Math.sin(SWAY[3] * t + SWAY[4]));
  }
  // The swell's height at (x, z) as the sea's shader works it out, for what rides on it: amps (each band's), the swell (in crests),
  // the cross swell's phase and the sines' phases.
  function zoneAmp(amps, q) {
    const qc = clamp(q - 0.5, 0, ROWS - 1), i = Math.floor(qc), j = Math.min(i + 1, ROWS - 1), f = ease(qc - i);
    return amps[i] + (amps[j] - amps[i]) * f;
  }
  function swellHeight(amps, swellK, cross, ph, x, z) {
    const D = Math.max(CAM0[2] - z, 0.5), q = (1 / D - INV_FAR) * INV_SPAN * ZONE_SPAN, chopness = sstep(2.5, 7.5, q), dk = Math.pow(D, KP);
    const pp = -KC * dk + 2 * Math.PI * swellK + 0.7 * Math.sin(0.31 * x + ph[0]) + 0.35 * Math.sin(0.73 * x + ph[1] + 1.3) + 0.5 * Math.sin(0.13 * x + 0.9);
    const prof = Math.exp(1.6 * (Math.cos(pp) - 1)), k = pp / (2 * Math.PI);
    const len = 0.5 + 0.5 * Math.sin(0.37 * x + LEN_K[0] * k + 0.4) * Math.sin(0.23 * x - LEN_K[1] * k + 2.1);
    let along = (0.84 + 0.16 * Math.sin(0.45 * x + 1.7 + ph[2])) * (0.15 + 0.85 * len);
    const seg = 0.5 + 0.5 * Math.sin(2.3 * x + 0.9 * Math.sin(1.7 * z) + ph[3]);
    along *= 1 + (0.25 + 0.95 * seg - 1) * chopness * 0.8;
    const xsw = 0.38 * Math.sin(-KC * 0.62 * dk + 1.9 * x / D * 6 + cross + 1.1);
    const chop = chopness * 0.35 * Math.sin(9 * (0.55 * x + 0.83 * z) + ph[4]) * Math.sin(7 * (-0.6 * x + 0.8 * z) + ph[5]);
    return zoneAmp(amps, q) * (along * (prof - 0.3) + xsw + chop);
  }
  // The arrays and numbers dress() fills.
  function createSheet() {
    return {
      ca: new Float32Array(4 * NCOL), cb: new Float32Array(4 * NCOL), cc: new Float32Array(4 * NCOL), amps: new Float32Array(ROWS), exc: new Float32Array(ROWS),
      ph: new Float32Array(PH_RATES.length), sc: new Float32Array(2 * SCROLL.length), swellK: 0, cross: 0,
      sunR: 0, sunY: 0, sunBright: 0, sunVis: 0, glowSize: 0, glowA: 0, skyA: 0, sparkle: 0, twinkle: 0, lace: 0, cap: 0, orbit: 0,
      sprayA: new Float32Array(4 * SPRAY_MOST), sprayB: new Float32Array(4 * SPRAY_MOST), sprayCount: 0, mistA: new Float32Array(4 * MIST_MOST), mistB: new Float32Array(MIST_MOST),
      sail: new Float64Array(6),
    };
  }
  // Everything that changes, into out, drawn as far on as the sea is ahead of its steps (`left`).
  function dress(out, st) {
    const left = st.left, t = st.clock + left;
    waveCols(out.ca, out.cb, out.cc, st, left);
    for (let b = 0; b < ROWS; b++) { out.amps[b] = st.amps[b]; out.exc[b] = st.exc[b]; }
    phasesOf(out.ph, out.sc, t);
    const period = PERIOD[0] + (PERIOD[1] - PERIOD[0]) * clamp(st.sea * 1.2, 0, 1);
    out.swellK = (st.swell + left / period) % SWELL_TURNS;
    out.cross = (st.cross + CROSS * 2 * Math.PI * left / period) % (2 * Math.PI);
    // The sun, its glow and the sky.
    const R = sunRadius(st.lookSun, st.breath), sd = CAM0[2] - SUN_Z, vis = 1 - SUN_LOOK[1] * st.mist;
    out.sunR = R; out.sunY = CAM0[1] + sd * Math.tan(Math.asin(HORIZON_E) + SUN_E_OVER * R); out.sunVis = vis; out.sunBright = 1 + SUN_LOOK[0] * st.breath;
    out.glowSize = 2 * R * sd * (SUN_LOOK[2] + SUN_LOOK[3] * st.breath); out.glowA = (SUN_LOOK[4] + SUN_LOOK[5] * st.breath) * (SUN_LOOK[6] + (1 - SUN_LOOK[6]) * vis);
    out.skyA = st.lookSky;
    out.sparkle = twinkleOf(st.sparkle, st.lookSpark); out.twinkle = Math.floor(st.twinkle); out.lace = st.lace;
    out.cap = clamp((st.sea - CAP_ALL[0]) * CAP_ALL[1], 0, CAP_ALL[2]) * (1 - Math.max(st.churn, st.churnOld));
    out.orbit = orbitAt(t, st.lookDrift);
    // The spray and the mist.
    let top = 0;
    for (let i = 0; i < SPRAY_MOST; i++) {
      const o = 4 * i, p = 3 * i;
      if (!st.sprayOn[i]) { out.sprayA[o + 3] = 0; out.sprayB[o + 3] = 0; continue; }
      top = i + 1;
      for (let k = 0; k < 3; k++) { out.sprayA[o + k] = st.sprayPos[p + k] + st.sprayVel[p + k] * left; out.sprayB[o + k] = st.sprayVel[p + k]; }
      out.sprayA[o + 3] = st.spraySize[i]; out.sprayB[o + 3] = sprayAlpha(st, i);
    }
    out.sprayCount = top;
    for (let i = 0; i < MIST_MOST; i++) {
      const o = 4 * i, p = 3 * i;
      if (!st.mistOn[i]) { out.mistA[o + 3] = 0; out.mistB[i] = 0; continue; }
      for (let k = 0; k < 3; k++) out.mistA[o + k] = st.mistPos[p + k] + st.mistVel[p + k] * left;
      out.mistA[o + 3] = st.mistSize[i] + st.mistGrow[i] * left; out.mistB[i] = mistAlpha(st, i);
    }
    // The sail: across the horizon in 110 seconds, then 40 out of sight; it rides the swell.
    const us = mod(t + SAIL[2], SAIL[0]) / SAIL[1], s = out.sail;
    s[5] = us < 1 ? 1 : 0;
    if (us < 1) {
      const x = SAIL[3] + SAIL[4] * us, z = SAIL[5], h = swellHeight(st.amps, out.swellK, out.cross, out.ph, x, z), h2 = swellHeight(st.amps, out.swellK, out.cross, out.ph, x, z + 0.3);
      s[0] = x; s[1] = h - 0.03; s[2] = z; s[3] = Math.atan2(h2 - h, 0.3) * 0.6; s[4] = 0.05 * Math.sin(0.8 * t);
    }
  }

  // ── The step ────────────────────────────────────────────────────────────────
  // One step. `how`: mic, idle (whether the mic is on, and Idle animation), level and flame (the kit's), bands (each band of depth's
  // loudness, 0 to 1), treble and bass (the sampler's), gain, and the settings: amp, sun, sparkle, sky (0 to 1) and drift (0 to 2).
  function stepSea(st, how) {
    st.clock += STEP;
    hear(st, how);
    looks(st, how);
    swell(st, how);
    waveStep(st);
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most
  // (what is left of a longer frame is let go). Returns how many were taken.
  function advance(st, dt, how) {
    st.left += dt;
    let n = 0;
    while (st.left >= STEP / 2 && n < STEPS_MAX) { stepSea(st, how); st.left -= STEP; n++; }
    if (st.left >= STEP / 2) st.left = 0;
    return n;
  }

  // ── The scene ───────────────────────────────────────────────────────────────
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const SEA_GRID = [230, 180, 0.72, 0.6];   // the sea's grid: rows (evenly spread on the picture), columns, and how wide each row is (this share of its distance, and this more)
  const SHEET_GRID = [121, 7];              // the wave's sheet: columns across, points a stretch of its profile
  const SPRAY_LOOK = [0.025, 1.6, 0.65];    // a drop is drawn as a streak of where it goes in this many seconds, at least this many pixels across, and so opaque (soft, more mist than rain)
  const COLORS = {
    skyLo: 0xffb45e, skyMid: 0xf47a52, skyHi: 0xc4506e, skyTop: 0x4a3a7a, glow: 0xffa04a,
    deepNear: 0x0b2438, deepFar: 0x2a2c4c, teal: 0x1c9c80, foam: 0xfff1e2, glint: 0xffd9a0,
    faceDeep: 0x0a2f40, green: 0x2fb36a, gold: 0xd8d65a, sprayLit: 0xffd9a0, sprayShade: 0x8f9cb4, mist: 0xfff0e4, sail: 0x2a2236,
  };
  // GLSL shared by every part: the view's numbers, a noise that repeats every NOISE_PERIOD cells, and the window.
  const COMMON_GLSL = `
    #define CAM_Z ${glf(CAM0[2])}
    #define INV_FAR ${glf(INV_FAR)}
    #define INV_SPAN ${glf(INV_SPAN)}
    #define ZONE_SPAN ${glf(ZONE_SPAN)}
    uniform vec4 uWin;
    uniform float uWinY;
    uniform vec2 uTan;
    uniform vec4 uPh[5];
    uniform vec2 uSc[${SCROLL.length}];
    float hash12(vec2 p) { p = mod(p, ${glf(NOISE_PERIOD)}); p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vnoise(vec2 p) {
      vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    // How much of the scene is shown at a place: a wide soft-cornered shape in the camera's own view.
    float windowView(vec3 v) {
      float d = max(-v.z, 1e-3);
      vec2 q = abs(vec2(v.x / (d * uTan.x), v.y / (d * uTan.y) - uWinY)) / uWin.xy;
      float r = pow(pow(q.x, uWin.z) + pow(q.y, uWin.z), 1.0 / uWin.z);
      return 1.0 - smoothstep(1.0 - uWin.w, 1.0, r);
    }
    float windowOf(vec3 wp) { return windowView((viewMatrix * vec4(wp, 1.0)).xyz); }
    // How near a place is to the border between two cells of a cellular noise (0 on it), for lace.
    float cellEdge(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      float d1 = 8.0, d2 = 8.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(float(x), float(y)), o = vec2(hash12(i + g), hash12(i + g + 17.0));
        float d = length(g + o - f);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      return d2 - d1;
    }`;
  // The sky as a direction sees it: gold at the horizon, orange, rose, violet above; the sun's glow round it.
  const SKY_GLSL = `
    uniform vec3 uSunPos, uSkyLo, uSkyMid, uSkyHi, uSkyTop, uGlowC;
    uniform float uSunR, uSunBright, uSunVis;
    vec3 skyBase(vec3 dir) {
      float t = clamp((dir.y - ${glf(HORIZON_E)}) / ${glf(SKY_SPAN)}, -0.2, 1.6);
      vec3 c = mix(uSkyLo, uSkyMid, smoothstep(0.0, 0.32, t));
      c = mix(c, uSkyHi, smoothstep(0.28, 0.72, t));
      return mix(c, uSkyTop, smoothstep(0.65, 1.35, t));
    }
    vec3 skyCol(vec3 dir) {
      vec3 sd = normalize(uSunPos - cameraPosition);
      float ang = sqrt(max(0.0, 2.0 * (1.0 - dot(dir, sd))));
      return skyBase(dir) + uGlowC * (0.25 + 0.75 * uSunVis) * uSunBright * (0.55 * exp(-ang / (uSunR * 1.3)) + 0.28 * exp(-ang / (uSunR * 5.0)));
    }`;
  // The wave as the sea and its sheet are told it, column by column.
  const COLS_GLSL = `
    uniform vec4 uCa[${NCOL}], uCb[${NCOL}], uCc[${NCOL}];
    // Catmull-Rom across the columns, so that nothing the columns shape has a corner at a column.
    vec4 cr(vec4 p0, vec4 p1, vec4 p2, vec4 p3, float t) { return 0.5 * (2.0 * p1 + (p2 - p0) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t * t + (3.0 * p1 - p0 - 3.0 * p2 + p3) * t * t * t); }
    void colsAt(float x, out vec4 a, out vec4 b, out vec4 c) {
      float f = clamp((x - ${glf(COL_X[0])}) / ${glf(COL_X[1])}, 0.0, ${glf(NCOL - 1)});
      int i = int(min(floor(f), ${glf(NCOL - 2)})); f -= float(i);
      int h = max(i - 1, 0), j = i + 1, k = min(i + 2, ${NCOL - 1});
      a = cr(uCa[h], uCa[i], uCa[j], uCa[k], f); b = cr(uCb[h], uCb[i], uCb[j], uCb[k], f); c = cr(uCc[h], uCc[i], uCc[j], uCc[k], f);
    }`;

  // ── The sea: a grid over the patch, its height worked out on the GPU ──
  const SEA_VERT = `
    ${COMMON_GLSL}
    ${COLS_GLSL}
    uniform float uAmp[${ROWS}];
    uniform float uSwellK, uCross;
    varying vec3 vP, vN;
    varying float vProf, vChurn, vRoll, vFresh;
    float zoneAmp(float q) {
      float qc = clamp(q - 0.5, 0.0, ${glf(ROWS - 1)});
      int i = int(floor(qc)); int j = min(i + 1, ${ROWS - 1});
      float f = qc - float(i); f = f * f * (3.0 - 2.0 * f);
      return mix(uAmp[i], uAmp[j], f);
    }
    // The voice's swell: crests that roll in from the horizon, long far out and short near, where they break up into chop. A crest's
    // height comes and goes along it, each crest its own way, and a cross swell runs beside it, so the rows are not a ploughed field.
    float swellAt(vec2 p, out float prof) {
      float D = max(CAM_Z - p.y, 0.5);
      float q = (1.0 / D - INV_FAR) * INV_SPAN * ZONE_SPAN;
      float chopness = smoothstep(2.5, 7.5, q);
      float dk = pow(D, ${glf(KP)});
      float ph = -${glf(KC)} * dk + 6.2831853 * uSwellK + 0.7 * sin(0.31 * p.x + uPh[0].x) + 0.35 * sin(0.73 * p.x + uPh[0].y + 1.3) + 0.5 * sin(0.13 * p.x + 0.9);
      prof = exp(1.6 * (cos(ph) - 1.0));
      float k = ph / 6.2831853;
      float len = 0.5 + 0.5 * sin(0.37 * p.x + ${glf(LEN_K[0])} * k + 0.4) * sin(0.23 * p.x - ${glf(LEN_K[1])} * k + 2.1);
      float along = (0.84 + 0.16 * sin(0.45 * p.x + 1.7 + uPh[0].z)) * (0.15 + 0.85 * len);
      float seg = 0.5 + 0.5 * sin(2.3 * p.x + 0.9 * sin(1.7 * p.y) + uPh[0].w);
      along *= 1.0 + (0.25 + 0.95 * seg - 1.0) * chopness * 0.8;
      float xsw = 0.38 * sin(-${glf(KC * 0.62)} * dk + 1.9 * p.x / D * 6.0 + uCross + 1.1);
      float chop = chopness * 0.35 * sin(9.0 * (0.55 * p.x + 0.83 * p.y) + uPh[1].x) * sin(7.0 * (-0.6 * p.x + 0.8 * p.y) + uPh[1].y);
      return zoneAmp(q) * (along * (prof - 0.3) + xsw + chop);
    }
    float seaH(vec2 p, out float prof, out float churn, out float roll, out float fresh) {
      vec4 a, b, c; colsAt(p.x, a, b, c);
      float sw = swellAt(p, prof);
      float dz = p.y - a.x, hs = clamp(a.y / 0.5, 0.0, 1.0) * (1.0 - b.y);
      float nearWave = hs * exp(-dz * dz / (dz < 0.0 ? 24.0 : 6.0));
      float behind = smoothstep(${glf(Z_BREAK - 2.6)}, ${glf(Z_BREAK - 1.2)}, p.y);
      churn = max(c.x * behind * (1.0 - smoothstep(b.z - 0.3, b.z + 0.4, p.y)), c.z * behind);
      float calm = clamp(1.0 - 0.85 * nearWave - 0.72 * churn, 0.08, 1.0);
      // the trough the wave draws down in front of its face; the whitewater's tumbling roller at its front
      float draw = -0.24 * hs * exp(-(dz - 0.6) * (dz - 0.6) / 0.8);
      float dw = p.y - b.z;
      float rough = vnoise(p * vec2(2.3, 3.1) + uSc[0]) - 0.5;
      float roller = b.w * exp(-dw * dw / 0.18) * (0.55 + 1.1 * rough);
      roll = clamp(b.w * 4.0, 0.0, 1.0) * smoothstep(-1.4, -0.2, dw) * (1.0 - smoothstep(0.05, 0.4, dw));
      // the fresh whitewater: a bank of foam just behind the running front
      fresh = c.x * behind * smoothstep(-2.6, -0.4, dw) * (1.0 - smoothstep(-0.3, 0.4, dw));
      float chop = churn * 0.06 * (vnoise(p * vec2(3.7, 4.9) + uSc[1]) - 0.5);
      return sw * calm + draw + roller + chop;
    }
    void main() {
      vec2 q = position.xz;
      float prof, churn, roll, fresh, pr, ch, ro, fr;
      float h = seaH(q, prof, churn, roll, fresh);
      float e = 0.02 + 0.004 * (CAM_Z - q.y);
      float hx = seaH(q + vec2(e, 0.0), pr, ch, ro, fr) - seaH(q - vec2(e, 0.0), pr, ch, ro, fr);
      float hz = seaH(q + vec2(0.0, e), pr, ch, ro, fr) - seaH(q - vec2(0.0, e), pr, ch, ro, fr);
      vN = normalize(vec3(-hx, 2.0 * e, -hz));
      vProf = prof; vChurn = churn; vRoll = roll; vFresh = fresh;
      vP = vec3(q.x, h, q.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`;
  const SEA_FRAG = `
    ${COMMON_GLSL}
    ${SKY_GLSL}
    uniform float uSparkle, uLace, uCap, uTwinkle;
    uniform float uExc[${ROWS}];
    uniform vec3 uDeepNear, uDeepFar, uTeal, uFoamC, uGlintC;
    varying vec3 vP, vN;
    varying float vProf, vChurn, vRoll, vFresh;
    void main() {
      float mask = windowOf(vP);
      if (mask < 0.004) discard;
      vec3 V = normalize(cameraPosition - vP);
      vec2 p = vP.xz;
      float D = max(CAM_Z - p.y, 0.5);
      // Ripples on the swell, for the glitter; they fade with distance, where they would only shimmer.
      float fd = clamp(1.3 - D / 18.0, 0.35, 1.0) * 1.35;
      vec3 m = vec3(fd * (0.10 * sin(3.1 * p.x + 5.3 * p.y + uPh[1].z) + 0.07 * sin(-4.7 * p.x + 7.1 * p.y + uPh[1].w) + 0.05 * sin(9.3 * p.x + 2.1 * p.y + uPh[2].x) + 0.04 * sin(17.0 * p.x - 6.0 * p.y + uPh[2].y)), 0.0,
                    fd * (0.12 * sin(4.3 * p.y - 1.9 * p.x + uPh[2].z) + 0.06 * sin(8.9 * p.y + 3.7 * p.x + uPh[2].w) + 0.05 * sin(13.1 * p.y - 6.3 * p.x + uPh[3].x) + 0.04 * sin(21.0 * p.y + 5.0 * p.x + uPh[3].y)));
      vec3 N = normalize(vN + m);
      // the glitter is tested on a gentler surface, so that the path holds together when the swell is big
      vec3 Ng = normalize(mix(vec3(0.0, 1.0, 0.0), vN, 0.3) + m);
      float NV = clamp(dot(N, V), 0.0, 1.0);
      float fres = 0.02 + 0.98 * pow(1.0 - NV, 5.0);
      vec3 R = reflect(-V, N); R.y = abs(R.y);
      vec3 sky = skyCol(R);
      vec3 body = mix(uDeepNear, uDeepFar, smoothstep(4.0, 18.0, D));
      // The low sun shines through the swell's crests, from behind: only where the sun is behind them.
      vec3 L = normalize(uSunPos - vP);
      float back = pow(clamp(dot(-V, L), 0.0, 1.0), 40.0);
      float thin = smoothstep(0.55, 1.0, vProf) * clamp(dot(vN, V) * 3.0 - 0.3, 0.0, 1.0);
      body += uTeal * thin * (0.12 + 1.1 * back) * (0.3 + 0.7 * uSunVis) * (1.0 - vChurn);
      vec3 col = mix(body, sky, clamp(fres * 1.25, 0.0, 1.0));
      // The glitter path: a broken column of light where the ripples turn the sun to the camera, twinkling.
      float ang = sqrt(max(0.0, 2.0 * (1.0 - dot(reflect(-V, Ng), L))));
      float path = exp(-ang * ang / (uSunR * uSunR * 14.0));
      float lobe = exp(-ang * ang / (uSunR * uSunR * 5.0));
      float cell = hash12(floor(p * vec2(30.0, 60.0) / (0.4 + 0.05 * D)) + mod(uTwinkle, 97.0) * 7.31);
      float tw = smoothstep(0.8 - 0.3 * uSparkle, 1.0, cell);
      float glint = 0.5 * path + lobe * (0.25 + tw * (2.5 + 7.0 * uSparkle));
      col += uGlintC * glint * uSunBright * (0.15 + 0.85 * uSunVis) * (1.0 - 0.9 * vChurn);
      // Foam: soft streaks drawn out along the water's run toward the camera, breaking into lace as it thins.
      vec2 fp = p * vec2(3.2, 0.7);
      float s1 = vnoise(fp + uSc[2]), s2 = vnoise(fp * vec2(2.1, 2.4) + vec2(3.1, 1.7) + uSc[3]);
      float streak = 0.6 * s1 + 0.4 * s2;
      float patchy = vnoise(p * vec2(0.5, 0.3) + uSc[4]);
      vec2 lp = p * vec2(1.7, 0.9) + vec2(0.7, 0.5) * (vec2(vnoise(p * 1.1 + uSc[5]), vnoise(p * 1.1 + vec2(5.0, 3.0) + uSc[6])) - 0.5) * 2.0;
      // (the lace: broad soft strands round the cells, their width wandering, not thin cracks)
      float ridge = (1.0 - smoothstep(0.0, 0.3 + 0.25 * s1, cellEdge(lp + uSc[5]))) * (0.45 + 0.55 * s2) * (0.6 + 0.6 * patchy) + 0.18 * (1.0 - smoothstep(0.0, 0.2, cellEdge(lp * 2.3 + vec2(3.0, 7.0) + uSc[6])));
      float lace = uLace * (1.0 - vFresh);
      float field = mix(streak, ridge * (0.45 + 0.8 * patchy), lace);
      float cov = clamp(max(vChurn * (0.55 + 0.8 * patchy), 1.1 * vFresh), 0.0, 1.0);
      float thr = 1.0 - cov * mix(0.55, 0.5, lace);
      float soft = mix(0.2, 0.18, lace);
      float foam = smoothstep(thr - soft, thr + soft, field) * smoothstep(0.0, 0.08, cov) * mix(0.85, 0.62, lace);
      foam = max(foam, vFresh * smoothstep(0.15, 0.55, 0.6 * streak + 0.4 * patchy + 0.3 * vFresh) * 0.92);
      float n2 = vnoise(p * vec2(3.9, 5.7) + uSc[10]);
      foam = max(foam, vRoll * smoothstep(0.2, 0.6, 0.5 * streak + 0.5 * n2 + 0.25 * vRoll));
      // whitecaps: on every crest when the voice is loud, and on the rows of whichever bands stand out
      float qz = clamp((1.0 / D - INV_FAR) * INV_SPAN * ZONE_SPAN - 0.5, 0.0, ${glf(ROWS - 1)});
      int zi = int(floor(qz)); int zj = min(zi + 1, ${ROWS - 1});
      float zf = qz - float(zi); zf = zf * zf * (3.0 - 2.0 * zf);
      float cap = max(uCap, mix(uExc[zi], uExc[zj], zf));
      foam = max(foam, cap * smoothstep(0.78, 0.98, vProf) * smoothstep(0.4, 0.78, n2) * (1.0 - vChurn));
      float lit = clamp(0.6 + 0.3 * dot(N, L) + 0.22 * N.y, 0.0, 1.15);
      vec3 foamCol = mix(uFoamC, uFoamC * vec3(1.0, 0.86, 0.8), 0.5 - 0.5 * N.z) * lit * (0.55 + 0.45 * uSunVis);
      col = mix(col, foamCol, foam);
      gl_FragColor = vec4(col, mask);
    }`;

  // ── The great wave: a sheet whose profile is shaped on the GPU from the columns ──
  const SHEET_VERT = `
    ${COMMON_GLSL}
    ${COLS_GLSL}
    attribute float aS;   // how far along the profile's stretches (0 to 7)
    varying vec3 vP, vN;
    varying vec4 vInfo;   // how thin the water is, foam, how much of the sheet is left, how far inside the barrel
    varying vec2 vXS;
    varying float vCrest;   // how much a place is the crest or the lip's edge, where it feathers
    varying float vYH;      // how high a place is on the wave, of its height
    void controlsOf(vec4 a, vec4 b, out vec2 P[8]) {
      float H = max(a.y, 1e-4), st = a.z, cu = a.w, pl = b.x;
      float Lb = 0.9 + 1.4 * H, cx = 0.12 * H * st + 0.18 * H * cu, fx = cx + (1.05 - 0.75 * st) * H + 0.15, pw = 1.0 + 1.2 * st;
      P[0] = vec2(-Lb, 0.0); P[1] = vec2(-0.5 * Lb, 0.56 * H); P[2] = vec2(cx, H);
      vec4 face = vec4(${FACE.map(glf).join(', ')});
      vec4 cxs = vec4(${CURL.map((c) => glf(c[0])).join(', ')}), cxp = vec4(${CURL.map((c) => glf(c[1])).join(', ')}), cys = vec4(${CURL.map((c) => glf(c[2])).join(', ')}), cyp = vec4(${CURL.map((c) => glf(c[3])).join(', ')});
      for (int k = 0; k < 4; k++) {
        vec2 un = vec2(cx + (fx - cx) * pow(face[k], pw), H * (1.0 - face[k]));
        vec2 cur = vec2(cx + (cxs[k] + cxp[k] * pl) * H, H * (cys[k] + cyp[k] * pl));
        P[3 + k] = un + (cur - un) * cu;
      }
      P[7] = vec2(fx, 0.0);
    }
    // Catmull-Rom through the eight points at s, and its slope.
    vec2 profileAt(vec2 P[8], float s, out vec2 slope) {
      int k = int(min(floor(s), 6.0)); float t = s - float(k);
      vec2 p0 = P[max(k - 1, 0)], p1 = P[k], p2 = P[k + 1], p3 = P[min(k + 2, 7)];
      vec2 c1 = -p0 + p2, c2 = 2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3, c3 = -p0 + 3.0 * p1 - 3.0 * p2 + p3;
      slope = 0.5 * (c1 + 2.0 * c2 * t + 3.0 * c3 * t * t);
      return 0.5 * (2.0 * p1 + c1 * t + c2 * t * t + c3 * t * t * t);
    }
    void main() {
      float x = position.x, s = aS;
      vec4 a, b, c; colsAt(x, a, b, c);
      vec2 P[8]; controlsOf(a, b, P);
      vec2 slope; vec2 uy = profileAt(P, s, slope);
      float e = 0.08;
      vec4 a2, b2, c2; colsAt(x + e, a2, b2, c2);
      vec2 P2[8]; controlsOf(a2, b2, P2);
      vec2 sl2; vec2 uy2 = profileAt(P2, s, sl2);
      // The crest and the lip's edge are ragged where they feather into spray: lifted and dropped by a noise along the wave.
      float crest = a.z * exp(-(s - 2.0) * (s - 2.0) / 0.12) + a.w * (1.0 - b.x) * exp(-(s - 3.4) * (s - 3.4) / 0.25);
      uy.y += crest * a.y * 0.07 * (vnoise(vec2(x * 3.1, 0.0) + uSc[11]) + 0.5 * vnoise(vec2(x * 8.3, 5.0) + uSc[11]) - 0.75);
      vec3 pos = vec3(x + 0.02 * sin(3.0 * uy.y + x), uy.y, a.x + uy.x);
      vec3 tx = vec3(e, uy2.y - uy.y, (a2.x + uy2.x) - (a.x + uy.x)), ts = vec3(0.0, slope.y, slope.x);
      vN = normalize(cross(ts, tx));
      float H = max(a.y, 1e-4), yh = uy.y / H, st = a.z, cu = a.w, pl = b.x, coll = b.y;
      float lip = 0.85 * cu * smoothstep(3.1, 3.8, s) * (1.0 - smoothstep(4.3, 4.7, s));   // the lip is thin only toward its tip
      // thin (lit through) only toward the crest and at the lip; thick and dark toward the base
      float thin = s < 2.0 ? 0.15 * smoothstep(0.7, 1.0, yh) : max(pow(smoothstep(0.3, 1.0, yh), 2.0), lip);
      float inside = cu * smoothstep(4.2, 4.7, s) * (1.0 - smoothstep(6.2, 6.8, s)) * (1.0 - 0.5 * pl);
      float edge = exp(-(s - 4.0) * (s - 4.0) / 0.12), low = exp(-(s - 4.3) * (s - 4.3) / 0.35);
      // foam: a line at the lip's edge and a little feathering at the crest while it curls; where the lip lands; then, as it plunges and
      // collapses, the face folds down into foam from the top
      float foam = max(0.85 * cu * cu * edge, 0.2 * st * exp(-(s - 2.1) * (s - 2.1) / 0.05));
      foam = max(foam, smoothstep(0.2, 1.0, pl) * max(low, 0.6 * smoothstep(4.9, 5.1, s) * (1.0 - yh)));
      float fold = 0.75 * smoothstep(0.1, 1.0, pl) + 0.9 * coll;
      foam = max(foam, smoothstep(1.0 - fold, 1.2 - fold, yh) * smoothstep(0.05, 0.4, pl));
      foam = clamp(max(foam, coll), 0.0, 1.0);
      // where it has gone to foam its top billows: lumps that roll with the water
      pos.y += smoothstep(0.35, 0.9, foam) * smoothstep(0.05, 0.5, coll) * smoothstep(0.45, 1.0, yh) * H * 0.3 * (vnoise(vec2(x * 1.6, s * 0.8) + uSc[8]) + 0.5 * vnoise(vec2(x * 4.1, s * 2.0) + uSc[9]) - 0.75);
      vInfo = vec4(thin, foam, c.y, inside);
      vCrest = crest;
      vYH = clamp(yh, 0.0, 1.2);
      vXS = vec2(x, s);
      vP = pos;
      gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
    }`;
  const SHEET_FRAG = `
    ${COMMON_GLSL}
    ${SKY_GLSL}
    uniform vec3 uFaceDeep, uTeal, uGreen, uGold, uFoamC;
    varying vec3 vP, vN;
    varying vec4 vInfo;
    varying vec2 vXS;
    varying float vCrest;
    varying float vYH;
    void main() {
      // As it collapses it goes to foam and sinks into the whitewater from the top down, softly, in soft-edged patches (no hard holes).
      float bits = 0.6 * vnoise(vP.xz * vec2(1.6, 2.2) + uSc[8]) + 0.4 * vnoise(vP.xy * 3.6 + uSc[9]);
      float keep = vInfo.z * 1.2 - 0.12 - 0.45 * bits - 0.5 * vYH * (1.0 - vInfo.z);
      float a = windowOf(vP) * smoothstep(0.0, 0.24, vP.y) * smoothstep(-0.02, 0.22, keep + 0.25 * smoothstep(0.92, 1.0, vInfo.z));
      // its back (behind the crest) fades as soon as it starts to go, so that no dark back shows
      if (vXS.y < 2.0) a *= smoothstep(0.88, 0.99, vInfo.z);
      // and its top goes soft as it sinks; where it is foam its top is ragged and soft
      a *= 1.0 - (1.0 - vInfo.z) * smoothstep(0.6, 1.05, vYH + 0.3 * (bits - 0.5));
      a *= mix(1.0, smoothstep(0.0, 0.32, 1.04 - vYH + 0.45 * (bits - 0.5)), smoothstep(0.4, 0.9, vInfo.y));
      // as it collapses, what is not yet foam goes first
      a *= mix(1.0, smoothstep(0.3, 0.7, vInfo.y), smoothstep(0.0, 0.3, 1.0 - vInfo.z));
      // its foot frays softly into the sea's foam
      a *= smoothstep(-0.02, 0.08, vP.y - (0.3 * bits - 0.04) * smoothstep(0.2, 0.7, vInfo.y));
      if (a < 0.004) discard;
      vec3 V = normalize(cameraPosition - vP);
      vec3 N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
      float flowing = 0.45 + 0.55 * max(smoothstep(2.4, 3.2, vXS.y) * smoothstep(5.2, 4.2, vXS.y), vInfo.w);   // the lip and the curtain run hardest
      // Streaks drawn along the water's flow (up the face, over the lip and down the curtain), moving with it: where the water is thinner.
      vec2 sq = vec2(vXS.x * 17.0 + 1.2 * sin(1.4 * vXS.y + 0.6 * vXS.x), vXS.y * 2.0);   // fine and short, curving with the face
      float streak = 0.5 * vnoise(sq + uSc[7]) + 0.5 * vnoise(sq * vec2(2.3, 1.6) + vec2(7.0, 3.0) + uSc[11]);
      // ripples running across the face, catching the sky in thin bright lines
      vec2 q = vec2(vP.x, vP.y + 0.3 * vP.z);
      float rip = sin(13.0 * q.y + 1.3 * q.x + uPh[3].z) + 0.6 * sin(21.0 * q.y - 2.1 * q.x + uPh[3].w);
      N = normalize(N + 0.06 * vec3(sin(5.1 * q.x + 3.3 * q.y + uPh[4].x) + 0.5 * sin(9.1 * q.y + 6.3 * q.x + uPh[4].y), 0.0, 0.0) + vec3(0.14 * (streak - 0.5), 0.16 * rip, 0.0));
      vec3 L = normalize(uSunPos - vP);
      float NV = clamp(dot(N, V), 0.0, 1.0);
      float fres = 0.02 + 0.98 * pow(1.0 - NV, 5.0);
      vec3 R = reflect(-V, N); R.y = abs(R.y);
      vec3 sky = skyCol(R);
      float th = clamp(vInfo.x * (1.0 + 0.3 * flowing * (streak - 0.5)), 0.0, 1.0), inside = vInfo.w;
      float toward = clamp(dot(-V, L), 0.0, 1.0);
      float back = 0.1 + 1.4 * pow(toward, 14.0);
      // Light through the water: deep blue-green where it is thick, emerald where thinner, yellow-green and gold only at the thin lip.
      vec3 through = mix(uTeal, uGreen, smoothstep(0.2, 0.62, th));
      through = mix(through, uGold, 0.6 * smoothstep(0.9, 1.0, th));
      vec3 deep = mix(uFaceDeep * 0.75, uTeal * 0.42, smoothstep(0.0, 0.8, th));
      vec3 body = deep + through * back * pow(th, 1.8) * 1.25 * (0.3 + 0.7 * uSunVis);
      // Inside the barrel it is not a dead band: the curtain's light leaks in from above, its curved wall shows the sky, and the water
      // there still runs in streaks; darker deeper in.
      float lit = 1.0 - smoothstep(4.4, 6.4, vXS.y);
      vec3 inner = uFaceDeep * 0.9 + uGreen * (0.3 + 0.45 * streak) * lit * (0.35 + 0.65 * uSunVis) * (0.6 + 0.6 * back) + uTeal * 0.5 * (1.0 - lit) + sky * (0.2 + 0.1 * lit);
      body = mix(body, inner, inside);
      vec3 col = mix(body, sky, clamp(fres * 0.7, 0.0, 1.0) * (1.0 - 0.6 * inside));
      col += through * 0.06 * flowing * smoothstep(0.5, 0.9, streak) * th * back;
      col += sky * 0.16 * smoothstep(0.6, 1.4, rip) * (1.0 - 0.7 * th) * (1.0 - inside);
      // Foam: the lip's white line, the crest feathering, white water down the face after the plunge.
      float f2 = vnoise(vP.xy * vec2(2.4, 2.8) + vec2(0.0, vP.z) + uSc[10]), f3 = vnoise(vP.xy * 6.5 + uSc[7]);
      float foam = smoothstep(0.25, 0.75, vInfo.y * (0.45 + 0.5 * f2 + 0.3 * f3) + 0.2 * vCrest * f3);
      vec3 foamCol = uFoamC * (0.62 + 0.3 * f2 + 0.25 * f3) * (0.75 + 0.45 * pow(toward, 6.0) * smoothstep(1.5, 2.6, vXS.y)) * (1.0 - 0.35 * inside) * (0.6 + 0.4 * uSunVis);
      col = mix(col, foamCol, foam * (0.75 + 0.25 * f3));
      gl_FragColor = vec4(col, a);
    }`;

  // ── The sky band behind the sea, with the sun's disc in it; the sun's glow ──
  const SKY_VERT = `varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const SKY_FRAG = `
    ${COMMON_GLSL}
    ${SKY_GLSL}
    uniform vec3 uSunCore, uSunRim;
    uniform float uSkyA;
    varying vec3 vP;
    void main() {
      vec3 dir = normalize(vP - cameraPosition);
      vec3 c = skyCol(dir);
      vec3 sd = normalize(uSunPos - cameraPosition);
      vec3 right = normalize(cross(sd, vec3(0.0, 1.0, 0.0))), up = cross(right, sd);
      vec2 o = vec2(dot(dir, right), dot(dir, up) * 1.1);   // a setting sun is a little flattened
      float r = length(o) / uSunR;
      float disc = 1.0 - smoothstep(0.95, 1.03, r);
      vec3 sun = mix(uSunRim, uSunCore, pow(clamp(1.0 - r * r, 0.0, 1.0), 0.5)) * uSunBright * (0.16 + 0.84 * uSunVis * uSunVis);
      sun = mix(c * 1.15, sun, 0.3 + 0.7 * uSunVis);   // the mist dims it, toward the sky's colour
      c = mix(c, sun, disc);
      float t = (dir.y - ${glf(HORIZON_E)}) / ${glf(SKY_SPAN)};
      float a = uSkyA * smoothstep(-0.4, -0.05, t) * (1.0 - 0.3 * smoothstep(0.5, 1.1, t));
      gl_FragColor = vec4(c, max(a, disc) * windowOf(vP));
    }`;
  const GLOW_VERT = `varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const GLOW_FRAG = `
    ${COMMON_GLSL}
    uniform vec3 uGlowC;
    uniform float uGlowA;
    varying vec2 vUv; varying vec3 vP;
    void main() {
      float r = length(vUv - 0.5) * 2.0;
      float g = uGlowA * (0.65 * exp(-r * r * 9.0) + 0.35 * exp(-r * 5.0)) * (1.0 - smoothstep(0.6, 1.0, r)) * windowOf(vP);
      gl_FragColor = vec4(uGlowC, g);
    }`;

  // ── Spray: streaks drawn along where each drop is going; mist: soft puffs ──
  const SPRAY_VERT = `
    ${COMMON_GLSL}
    attribute vec4 iA;   // where the drop is, and how large
    attribute vec4 iB;   // how it moves, and how opaque it is
    uniform float uStretch, uAspect, uMinR, uSprayA;
    uniform vec3 uSunPos, uSprayLit, uSprayShade;
    varying vec2 vQ;
    varying float vA;
    varying vec3 vC;
    void main() {
      vec3 p = iA.xyz, v = iB.xyz;
      mat4 pv = projectionMatrix * viewMatrix;
      vec4 cm = pv * vec4(p, 1.0), c0 = pv * vec4(p - v * uStretch * 0.5, 1.0), c1 = pv * vec4(p + v * uStretch * 0.5, 1.0);
      vec2 asp = vec2(uAspect, 1.0), d = (c1.xy / c1.w - c0.xy / c0.w) * asp;
      float len = length(d);
      vec2 dir = len > 1e-6 ? d / len : vec2(0.0, 1.0), perp = vec2(-dir.y, dir.x);
      float r = max(iA.w * projectionMatrix[1][1] / max(cm.w, 0.1), uMinR), hl = 0.5 * len + r;
      vec2 off = (dir * position.x * hl + perp * position.y * r) / asp;
      gl_Position = vec4(cm.xy + off * cm.w, cm.z, cm.w);
      vQ = vec2(position.x * hl / r, position.y);
      vQ.x = sign(vQ.x) * max(abs(vQ.x) - (hl / r - 1.0), 0.0);   // the streak's middle is whole, its ends round
      vA = iB.w * uSprayA * windowOf(p);
      vec3 V = normalize(cameraPosition - p), L = normalize(uSunPos - p);
      float through = pow(clamp(dot(-V, L), 0.0, 1.0), 10.0);
      vC = mix(uSprayShade, uSprayLit, clamp(0.35 + 0.3 * p.y + 0.8 * through, 0.0, 1.0)) * (1.0 + 0.9 * through);
    }`;
  const SPRAY_FRAG = `
    varying vec2 vQ;
    varying float vA;
    varying vec3 vC;
    void main() {
      float a = vA * exp(-dot(vQ, vQ) * 2.6) * (1.0 - smoothstep(0.4, 1.0, length(vQ)));
      if (a < 0.006) discard;
      gl_FragColor = vec4(vC, a);
    }`;
  const MIST_VERT = `
    ${COMMON_GLSL}
    attribute float aSize, aAlpha;
    uniform float uPx;
    varying float vAlpha, vSize;
    varying vec3 vDir, vView;
    void main() {
      vec4 mv = viewMatrix * vec4(position, 1.0);
      vDir = position - cameraPosition;
      gl_PointSize = min(aSize * uPx / max(-mv.z, 0.2), 1000.0);
      vAlpha = aAlpha; vSize = aSize; vView = mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`;
  const MIST_FRAG = `
    ${COMMON_GLSL}
    ${SKY_GLSL}
    uniform vec3 uMistC;
    uniform float uSkyA;
    varying float vAlpha, vSize;
    varying vec3 vDir, vView;
    void main() {
      vec2 pc = gl_PointCoord - 0.5;
      float d = length(pc) * 2.0;
      float a = vAlpha * pow(clamp(1.0 - d, 0.0, 1.0), 1.6) * windowView(vView + vec3(pc.x, -pc.y, 0.0) * vSize);
      vec3 fv = vView + vec3(pc.x, -pc.y, 0.0) * vSize;
      a *= mix(1.0, uSkyA, smoothstep(-0.01, 0.0, fv.y / max(-fv.z, 1e-3) - ${glf(Math.tan(TILT * RAD + Math.asin(HORIZON_E)))}));   // above the horizon, only as much as there is sky
      if (a < 0.004) discard;
      // haze: the sky's own light, paler, so that it veils without blotting
      gl_FragColor = vec4(mix(skyBase(normalize(vDir)), uMistC, 0.45) * (0.75 + 0.25 * uSunVis), a);
    }`;
  const FLAT_VERT = `varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const FLAT_FRAG = `
    ${COMMON_GLSL}
    uniform vec3 uColor;
    varying vec3 vP;
    void main() { float a = windowOf(vP); if (a < 0.004) discard; gl_FragColor = vec4(uColor, a); }`;

  // The sea's grid, fitted to the view: rows evenly spread on the picture from the horizon to below the window, each as wide as the view there and more.
  function seaGrid() {
    const [NR, NC, W0, W1] = SEA_GRID, pos = [], idx = [];
    for (let j = 0; j <= NR; j++) {
      const inv = 1 / D_FAR + (j / NR) * (1 / (CAM0[2] - Z_NEAR) - 1 / D_FAR), D = 1 / inv, z = CAM0[2] - D, w = W0 * D + W1;
      for (let i = 0; i <= NC; i++) pos.push(CAM0[0] + (2 * i / NC - 1) * w, 0, z);
    }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) { const a = j * (NC + 1) + i, b = a + NC + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return { pos, idx };
  }
  // The wave's sheet: columns across, and points along the profile (s from 0 to 7, seven a stretch).
  function sheetGrid() {
    const [NX, PER] = SHEET_GRID, NP = 7 * PER + 1, pos = [], s = [], idx = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NP; j++) { pos.push(-RIB_W + 2 * RIB_W * i / (NX - 1), 0, 0); s.push(j / PER); }
    for (let i = 0; i < NX - 1; i++) for (let j = 0; j < NP - 1; j++) { const a = i * NP + j, b = a + NP; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return { pos, s, idx };
  }

  function definition() {
    const ID = 'summer-tide';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise = 50) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const day = createSea(SEED);
    const sent = createSheet();
    // The shatter machine counts its own pieces; these stand in for the sea.
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(ROWS);
    // What the shatter machine is handed each frame (one object, filled each frame).
    const cutStubs = () => stubs, ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: 3, W: 1000, H: 1000, scale: 1, cut: cutStubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, bands, treble: 0, bass: 0, gain: 1, amp: 0.5, sun: 0.5, sparkle: 0.5, sky: 1, drift: 1 };
    let THREE = null, HX = null, machine = null, camera = null, U = null, sea = null, sheet = null, sky = null, glow = null, spray = null, mist = null, sail = null, lastNow = null, sprayWas = 0, mistWas = 0;
    // What the checks read. clock: seconds the scene has been live. steps: steps taken this frame. phase: the thump's (whole, pieces or returning).
    const s = { level: 0, flame: 0, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, returns: 0, resets: 0, gaps: 0, screen: 0 };

    function readSettings() {
      how.amp = shareOf(knob('waveAmplitude')); how.sun = shareOf(knob('sunSize')); how.sparkle = shareOf(knob('sparkleRate'));
      how.sky = skyOf(knob('skyGlow', 100)); how.drift = driftOf(knob('cameraDrift'));
    }

    function build(k) {
      THREE = k.THREE;
      camera = k.camera;
      HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(7) });
      lay(day);
      readSettings(); snapLooks(day, how);
      dress(sent, day);
      const scene = k.scene, C = (hex) => new THREE.Color(hex);
      U = {
        uWin: { value: new THREE.Vector4(WINDOW[0], WINDOW[1], WINDOW[2], WINDOW[3]) }, uWinY: { value: WINDOW[4] }, uTan: { value: new THREE.Vector2(TAN_W, TAN_V) },
        uPh: { value: sent.ph }, uSc: { value: sent.sc }, uCa: { value: sent.ca }, uCb: { value: sent.cb }, uCc: { value: sent.cc }, uAmp: { value: sent.amps }, uExc: { value: sent.exc },
        uSwellK: { value: 0 }, uCross: { value: 0 }, uSparkle: { value: 0 }, uLace: { value: 0 }, uCap: { value: 0 }, uTwinkle: { value: 0 },
        uSunPos: { value: new THREE.Vector3(0, 0.6, SUN_Z) }, uSunR: { value: 0.045 }, uSunBright: { value: 1 }, uSunVis: { value: 1 }, uSkyA: { value: 1 }, uGlowA: { value: 0.5 },
        uSkyLo: { value: C(COLORS.skyLo) }, uSkyMid: { value: C(COLORS.skyMid) }, uSkyHi: { value: C(COLORS.skyHi) }, uSkyTop: { value: C(COLORS.skyTop) }, uGlowC: { value: C(COLORS.glow).multiplyScalar(1.6) },
        uDeepNear: { value: C(COLORS.deepNear) }, uDeepFar: { value: C(COLORS.deepFar) }, uTeal: { value: C(COLORS.teal) }, uFoamC: { value: C(COLORS.foam) }, uGlintC: { value: C(COLORS.glint).multiplyScalar(2.4) },
        uFaceDeep: { value: C(COLORS.faceDeep) }, uGreen: { value: C(COLORS.green) }, uGold: { value: C(COLORS.gold) }, uSunCore: { value: new THREE.Color(5.2, 4.3, 2.6) }, uSunRim: { value: new THREE.Color(3.4, 1.55, 0.5) },
        uStretch: { value: SPRAY_LOOK[0] }, uSprayA: { value: SPRAY_LOOK[2] }, uAspect: { value: 2 }, uMinR: { value: 0.004 }, uSprayLit: { value: C(COLORS.sprayLit) }, uSprayShade: { value: C(COLORS.sprayShade) },
        uPx: { value: 500 }, uMistC: { value: C(COLORS.mist) }, uColor: { value: C(COLORS.sail) },
      };
      const shader = (vertexShader, fragmentShader, extra) => k.keep(new THREE.ShaderMaterial(Object.assign({ vertexShader, fragmentShader, uniforms: U, transparent: true, depthWrite: false }, extra)));

      // The sky band and the sun.
      const skyGeo = k.keep(new THREE.PlaneGeometry(40, 9));
      skyGeo.translate(0, 2.4, 0);
      sky = new THREE.Mesh(skyGeo, shader(SKY_VERT, SKY_FRAG));
      sky.position.z = -20; sky.renderOrder = 0;
      // The sun's glow: light added over the sky (which is there beneath it on any backdrop).
      glow = new THREE.Mesh(k.keep(new THREE.PlaneGeometry(1, 1)), k.keep(k.addLight(new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: U }))));
      glow.renderOrder = 1;
      // The sea.
      const sg = seaGrid(), seaGeo = k.keep(new THREE.BufferGeometry());
      seaGeo.setAttribute('position', new THREE.Float32BufferAttribute(sg.pos, 3)); seaGeo.setIndex(sg.idx);
      sea = new THREE.Mesh(seaGeo, shader(SEA_VERT, SEA_FRAG, { depthWrite: true }));
      sea.renderOrder = 2;
      // The great wave's sheet: in the scene from the first frame (folded to nothing while there is no wave), so that its program is made
      // with the first frame and not when the first thump comes.
      const rg = sheetGrid(), sheetGeo = k.keep(new THREE.BufferGeometry());
      sheetGeo.setAttribute('position', new THREE.Float32BufferAttribute(rg.pos, 3)); sheetGeo.setAttribute('aS', new THREE.Float32BufferAttribute(rg.s, 1)); sheetGeo.setIndex(rg.idx);
      sheet = new THREE.Mesh(sheetGeo, shader(SHEET_VERT, SHEET_FRAG, { depthWrite: true, side: THREE.DoubleSide }));
      sheet.renderOrder = 3;
      // The spray: a streak for each drop of the pool (at least one always drawn, so that its program is made with the first frame).
      const quad = k.keep(new THREE.InstancedBufferGeometry());
      quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
      quad.setAttribute('iA', new THREE.InstancedBufferAttribute(sent.sprayA, 4).setUsage(THREE.DynamicDrawUsage));
      quad.setAttribute('iB', new THREE.InstancedBufferAttribute(sent.sprayB, 4).setUsage(THREE.DynamicDrawUsage));
      quad.instanceCount = 1;
      spray = new THREE.Mesh(quad, shader(SPRAY_VERT, SPRAY_FRAG));
      spray.renderOrder = 4;
      // The mist.
      const mg = k.keep(new THREE.BufferGeometry()), mistPos = new Float32Array(3 * MIST_MOST);
      mg.setAttribute('position', new THREE.BufferAttribute(mistPos, 3).setUsage(THREE.DynamicDrawUsage));
      mg.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(MIST_MOST), 1).setUsage(THREE.DynamicDrawUsage));
      mg.setAttribute('aAlpha', new THREE.BufferAttribute(sent.mistB, 1).setUsage(THREE.DynamicDrawUsage));
      mist = new THREE.Points(mg, shader(MIST_VERT, MIST_FRAG, { depthTest: false }));   // a veil: cut by nothing
      mist.renderOrder = 5;
      // A distant sail, crossing slowly along the horizon: dark against the sunset.
      const dark = shader(FLAT_VERT, FLAT_FRAG, { depthWrite: true });   // drawn after the sea, into its depth: in front of the far sea, behind the nearer swell
      sail = new THREE.Group();
      const hull = new THREE.Mesh(k.keep(new THREE.BoxGeometry(0.62, 0.08, 0.16)), dark); hull.position.y = 0.02; sail.add(hull);
      const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0.02, 0.62); tri.lineTo(0.3, 0.04); tri.lineTo(0, 0);
      const main = new THREE.Mesh(k.keep(new THREE.ShapeGeometry(tri)), dark); main.position.set(-0.08, 0.08, 0); sail.add(main);
      const jib = new THREE.Shape(); jib.moveTo(0, 0); jib.lineTo(0, 0.5); jib.lineTo(-0.22, 0.02); jib.lineTo(0, 0);
      const jibM = new THREE.Mesh(k.keep(new THREE.ShapeGeometry(jib)), dark); jibM.position.set(-0.1, 0.08, 0); sail.add(jibM);
      for (const m of [sky, glow, sea, sheet, spray, mist, hull, main, jibM]) m.frustumCulled = false;
      for (const m of [hull, main, jibM]) m.renderOrder = 2.5;
      scene.add(sky, glow, sea, sheet, spray, mist, sail);
      show();
    }

    // The sea is dressed, and what was worked out is put on the scene.
    function show() {
      dress(sent, day);
      U.uSwellK.value = sent.swellK; U.uCross.value = sent.cross; U.uSparkle.value = sent.sparkle; U.uLace.value = sent.lace; U.uCap.value = sent.cap; U.uTwinkle.value = sent.twinkle;
      U.uSunR.value = sent.sunR; U.uSunPos.value.set(0, sent.sunY, SUN_Z); U.uSunBright.value = sent.sunBright; U.uSunVis.value = sent.sunVis; U.uSkyA.value = sent.skyA; U.uGlowA.value = sent.glowA;
      glow.position.set(0, sent.sunY, SUN_Z + 0.2); glow.scale.set(sent.glowSize, sent.glowSize, 1);
      // The spray, sent only while there is some (and once more as the last goes).
      if (sent.sprayCount > 0 || sprayWas > 0) {
        const g = spray.geometry; g.attributes.iA.needsUpdate = true; g.attributes.iB.needsUpdate = true;
        g.instanceCount = Math.max(1, sent.sprayCount);
      }
      sprayWas = sent.sprayCount;
      // The mist, likewise.
      if (day.mistN > 0 || mistWas > 0) {
        const mp = mist.geometry.attributes;
        for (let i = 0; i < MIST_MOST; i++) { mp.position.array[3 * i] = sent.mistA[4 * i]; mp.position.array[3 * i + 1] = sent.mistA[4 * i + 1]; mp.position.array[3 * i + 2] = sent.mistA[4 * i + 2]; mp.aSize.array[i] = sent.mistA[4 * i + 3]; }
        mp.position.needsUpdate = true; mp.aSize.needsUpdate = true; mp.aAlpha.needsUpdate = true;
      }
      mistWas = day.mistN;
      sail.visible = sent.sail[5] === 1;
      if (sail.visible) { sail.position.set(sent.sail[0], sent.sail[1], sent.sail[2]); sail.rotation.set(sent.sail[3], 0, sent.sail[4]); }
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the sea stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      // After the page has stopped drawing for a while, the ear starts again (the shatter machine says so too, if it was busy).
      if (lastNow !== null && now - lastNow > GAP_S * 1000) { s.gaps++; heedGap(day, false); }
      lastNow = now;
      // The sound: each band of depth's run of log bands, without Gain (the voice's pattern is the same however loud it comes in: the
      // kit's level, which carries Gain, raises the whole sea); the sampler's treble and bass (none without the sampler); the kit's level and voice.
      const heardBands = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < ROWS; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;
      const wide = micActive && typeof micBands !== 'undefined' && micBands ? micBands : null;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame;
      how.mic = !!micActive; how.idle = !!cfgIdleAnim; how.treble = wide ? wide.treble : 0; how.bass = wide ? wide.bass : 0; how.gain = cfgGain;
      readSettings();

      // The thump. The machine says when: a hard peak with the mic on is a great wave, a peak while the sea is churned another, and after
      // a calm wait the sea settles. The peak is the raw input level, before Gain, as DNA hears it. With nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(knob('waveSensitivity')); ask.reconnectS = knob('settleSeconds', 3);
      const event = machine.step(ask);
      if (event === 'shatter') { s.thumps++; thump(day, 1); }
      else if (event === 'jostle') { s.jostles++; thump(day, day.waveOn ? JOSTLE[1] : JOSTLE[0]); }
      else if (event === 'return') { s.returns++; calm(day); }
      else if (event === 'reset') { s.resets++; calm(day); }   // the page had stopped drawing while the sea was churned: it settles in its own time
      s.phase = machine.state;

      s.steps = s.live ? advance(day, dt, how) : 0;
      s.stepped += s.steps;
      show();
      s.orbit = k.orbit = sent.orbit;
      // The sky faces the camera; the drops' streaks and the mist's puffs are sized for the canvas.
      sky.lookAt(camera.position.x, sky.position.y, camera.position.z);
      glow.lookAt(camera.position);
      // (the canvas's height as the kit last sized the camera to it, not read from the page every frame; the page only before the first)
      const ch = camera.view && camera.view.fullHeight > 0 ? camera.view.fullHeight : typeof canvas3d !== 'undefined' && canvas3d ? canvas3d.clientHeight : 300;
      s.screen = ch;
      U.uAspect.value = camera.aspect || 2;
      U.uTan.value.x = TAN_V * U.uAspect.value;   // the window is as wide as its share of the canvas, on every page
      U.uMinR.value = SPRAY_LOOK[1] / Math.max(ch, 1);
      U.uPx.value = (ch * TimbreScene.renderScale(Math.max(ch, 1))) / (2 * Math.tan((FOV * Math.PI) / 360)) * (camera.zoom || 1);
    }

    return {
      frame: { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() },
      fov: FOV,
      pitch: TILT,
      groundColor: 0x203040,
      cooling: [0.08, 0.08, 0.08],
      build,
      update,
      debug() {
        if (!sea) return Object.assign({}, s);
        const d = Object.assign({
          time: day.clock, left: day.left, sea: day.sea, lift: day.lift, gate: day.gate, voice: day.voice, sparkle: day.sparkle, breath: day.breath,
          waveOn: day.waveOn, waveT: day.waveT, waveS: day.waveS, churn: day.churn, mist: day.mist, lace: day.lace, settle: day.settle, settleWanted: day.settleWanted,
          sprayN: day.sprayN, mistN: day.mistN, rows: Array.from(day.rows), amps: Array.from(day.amps), exc: Array.from(day.exc), tone: Array.from(day.tone),
          looks: [day.lookAmp, day.lookSun, day.lookSpark, day.lookSky, day.lookDrift], sunR: sent.sunR, skyA: sent.skyA, sail: Array.from(sent.sail),
          // How many times each list that changes every frame has been sent to the GPU: the spray's two, the mist's three.
          uploads: [spray.geometry.attributes.iA.version, spray.geometry.attributes.iB.version, mist.geometry.attributes.position.version],
          instances: spray.geometry.instanceCount, versions: [sea.material.version, sheet.material.version, sky.material.version, spray.material.version, mist.material.version, glow.material.version],
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('day', () => day); list('parts', () => ({ sky, glow, sea, sheet, spray, mist, sail }));
        return d;
      },
    };
  }

  globalThis.TimbreSummer = {
    FOV, TILT, FRAME, DIST, CAM0, TAN_V, TAN_W, Z_FAR, Z_NEAR, D_FAR, D_LOW, INV_FAR, INV_SPAN, ROWS, ZONE_SPAN, HORIZON_E, SKY_SPAN, WINDOW, BAND_RUNS, IDLE,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, ROW_RATE,
    SEA_RATE, LIFT_RATE, AMP_RATE, AMP, ROW_LEAST, WAVE_AMP, IDLE_SEA, PERIOD, CROSS, LAW, KC, KP, CAPS, EXC_RATE, FLOOR_RATE, TREBLE, BASS, SPARKLE_RATE, BREATH_RATE, BREATH, IDLE_LIGHT, TWINKLE, LOOK_RATE,
    WAVE_T, T1, T2, T3, T4, TB, TDONE, T_OFF, Z_START, Z_BREAK, V_END, PEEL, PEAK_X, HMAX, WAVE_H, RIB_W, NCOL, COL_X, WAVE_RATE, BOOST, CHURN, MIST, LACE, HOLD_S, SETTLE_S, UNSETTLE_S, SNAP,
    JOSTLE, GAP_S, SPRAY_MOST, SPRAY_COLS, MIST_MOST, GRAVITY, SPRAY_DRAG, SPRAY_IN, SPRAY_OUT, DRIFT_P, BURST_N, FRONT_P, HAZE_P, PUFF_X, FACE, CURL,
    PH_RATES, SCROLL, NOISE_PERIOD, LEN_K, SUN_Z, SUN_E_OVER, SUN_R, SUN_LOOK, CAP_ALL, SWAY, SAIL, SWELL_TURNS, SEA_GRID, SHEET_GRID, SPRAY_LOOK, COLORS,
    SEA_VERT, SEA_FRAG, SHEET_VERT, SHEET_FRAG, SKY_FRAG, SPRAY_VERT, SPRAY_FRAG,
    windowAt, shareOf, skyOf, driftOf, runOf, loudness, idle, phasesOf, sunRadius, orbitAt, zoneAmp, swellHeight, createSheet, dress, seaGrid, sheetGrid, definition, settle, rng, createSea, lay, resetEar, rand, hear, stepSea, advance, zoneD, twinkleOf, follow, looks, snapLooks, swell,
    waveAt, tipOf, controls, sampleProfile, hcOf, tauOf, whiteFront, waveCols, drop, sprayAlpha, puff, mistAlpha, burst, thump, calm, heedGap, waveStep,
  };
})();
