// Timbre: the Halloween effect, as `globalThis.TimbreHalloween`.
//
// Three jack-o'-lanterns stand in the dark: a big one in the middle with a small one on each
// side, each with its own cut face and a real candle inside, so that each throws its face onto
// the unseen ground as light. Bats circle them.
//
// The big candle is the voice: it flares with each syllable. The small one on the left burns
// with the low end of the sound and the one on the right with the high end, so music makes the
// three flicker apart. A beat flares all three, and a candle never goes fully dark while it is
// lit. The bats are more the louder the voice and after beats, and they cross the beams. A
// thump of the mic blows the three candles out: smoke rises from each lantern and every bat
// bolts outward and upward. After the calm wait the candles catch again, the big one first,
// then the left, then the right, each with a flare, and the bats settle back.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node.
// Valid as BOTH a classic <script> and an ES module (it only assigns `globalThis.TimbreHalloween`),
// the same trick as shared/viz-config.js. It follows christmas-tree.js closely.

(function () {
  'use strict';

  // ── The lanterns ────────────────────────────────────────────────────────────
  //                x      z     radius  turned  its face  relit this many seconds after the calm wait is over
  const LANTERNS = [[0, 0, 1, 0, 'grin', 0], [-1.95, 0.85, 0.46, 0.35, 'round', 0.55], [1.75, 1.0, 0.38, -0.4, 'sly', 0.95]];
  const SIT = 0.78;                         // a lantern's middle stands this many of its radii above the ground
  const SKINS = [1, 0.93, 0.86];            // the shell, the flesh inside it (the cut's thickness) and the glowing inside, in radii
  const GRID = [[176, 64], [112, 44]];      // the big lantern's grid (around, down) and a small one's
  const LOBES = 7, LOBE_SHARP = 0.55, CREASE = 0.15, WIDE = 1.12, SQUAT = 0.86, DENT = [0.22, 0.04];   // seven pairs of lobes (fourteen), how sharp their creases are and how deep; how wide and how tall a lantern is, in radii; the dent round the stem and under the foot
  const STEM = [0.07, 0.15, 0.56, 0.84, 0.05, 0.38];   // the stem: its radius at the top and the foot, its height, how high and how far over it stands, and its lean
  const TOP = 1.9;                          // a lantern's top (its stem's) stands this many of its radii above the ground
  const CANDLE_AT = [0, 0.3, 0], FLAME_AT = [0, -0.42, 0.2];   // the candle's light (higher than the flame, so that the mouth lands on the ground just in front) and its flame, in radii from the middle
  const SEED = 20261031;                    // what the night is made from
  const STEP = 1 / 60, STEPS_MAX = 6;       // the night's step, in seconds, and the most taken in one frame

  // The faces, in face units (1 is the pumpkin's radius on the front; x to the right, y down).
  // A face is drawn on a map of the shell laid out flat (u round it, v down it) with its middle
  // at u = FACE_MAP[0] (the front) and FACE_MAP[1] down from the top, FACE_MAP[2] of u and
  // FACE_MAP[3] of v to a face unit.
  const FACE_MAP = [0.25, 490 / 1024, 340 / 2048, 380 / 1024];
  const EYE = [[-0.58, -0.38], [-0.14, -0.17], [-0.44, -0.02]];
  const MOUTH = [[-0.66, 0.16], [-0.42, 0.29], [-0.31, 0.29], [-0.31, 0.39], [-0.15, 0.39], [-0.15, 0.32], [0.15, 0.32], [0.15, 0.39], [0.31, 0.39], [0.31, 0.29], [0.42, 0.29], [0.66, 0.16],
    [0.47, 0.50], [0.22, 0.61], [0.10, 0.61], [0.10, 0.52], [-0.10, 0.52], [-0.10, 0.61], [-0.22, 0.61], [-0.47, 0.50]];
  const STAR = [420 / 340, -20 / 380, 62 / 340, 62 / 380, 0.45];   // the grin's side openings: how far out, how high, how wide and tall, and how deep the notches are
  const ROUND_EYE = [0.36, -0.22, 0.17, 0.19], ROUND_MOUTH = [0, 0.42, 0.25, 0.17], ROUND_STEPS = 32;   // the round face's eyes and mouth (where, how wide, how tall), each a polygon of this many sides
  const SLY_EYE = [[0.6, -0.34], [0.14, -0.12], [0.2, -0.02], [0.56, -0.16]];
  const SLY_MOUTH = [[-0.58, 0.18], [-0.32, 0.32], [-0.16, 0.22], [0, 0.34], [0.16, 0.22], [0.32, 0.32], [0.58, 0.18], [0.34, 0.52], [0, 0.6], [-0.34, 0.52]];
  const NOSE = [[0, -0.10], [-0.09, 0.07], [0.09, 0.07]], ROUND_NOSE = [[0, -0.02], [-0.08, 0.12], [0.08, 0.12]];
  const MAP_SIZE = [[2048, 1024], [1024, 512]], GLOW_SIZE = [512, 256], GLOW_BLUR = 26;   // the face maps: the big lantern's and a small one's; the glow maps, blurred this many pixels of a 2048-wide map

  // ── The sound and the candles ───────────────────────────────────────────────
  // What the small lanterns hear, as shares of the sampler's three wide bands (bass, mid,
  // treble): the left the low end, the right the high end with some of the middle, so that a
  // voice (which has little above 3.77 kHz) lights it too. Measured on the recorded signals of
  // tools/input-replay.mjs, followed as below: speech (150 Hz) left 0.15 to 0.92, right 0.10 to
  // 1.0 (the tenth and ninetieth of a hundred); a band left 0.95 to 1.0, right 0.61 to 0.88.
  const LOW_MIX = [1.3, 0, 0], HIGH_MIX = [0, 0.4, 2.0];
  const IDLE = [0.5, 0.5, 0.15];            // with the mic off and Idle animation on: a swell this high, this fast, less this; the two small lanterns take turns
  const LEVEL_RATE = [30, 6];               // how fast a candle follows what it hears, up and down, a second
  const LIT_RATE = [5, 16], FLARE_FALL = 2.6;   // how fast a candle catches and goes out; how fast a relit candle's flare dies
  const EMBER = 0.2, MOST = 1.5, LIGHT_MOST = 1.6;   // a lit candle's least light (with no sound); the most of the sound it shows, whatever Candle glow; the most light it gives
  const FLICK = [0.84, 0.16, 17.3, 7.1, 1.7];   // the flicker: its least, how much more, its two rates, and how far apart in time the three candles are
  const KICK = 0.3, FLARE = 0.9;            // how much a beat and a relighting flare add
  const CANDLE_LIGHT = [3, 40], CANDLE_REACH = 22;   // the light a candle throws: for being lit, and for its light; how far it reaches
  const INNER = [0.035, 0.27, 1.5], SHELL_GLOW = [0.05, 0.9], FLESH_GLOW = [0.02, 0.28];   // the glowing inside, the shell round the cut and the flesh of the cut: at nothing, lit, and for the light
  const FLAME = [0.35, 0.35, 0.4], WANDER = [19, 0.02];   // the flame: its size, how much more for its light, its least strength; how fast and how far the candle wanders
  const BLOOM = [0.08, 0.36];               // the big candle's bloom: for being lit, and for its light
  const SHADOW_MAP = [1024, 512];           // the candles' shadow maps: the big one's and a small one's, each a face of a cube (three lays the six out on a sheet four by two)
  const SHADOW_BIAS = [-0.0005, 0.005];     // a candle's shadow bias (three takes it as a share of the light's reach, 22: about a hundredth of a unit) and its normal bias in radii
  const SMOKE_LIT = 0.3;                    // a candle lit more than this smokes when it is blown out

  // ── The smoke ───────────────────────────────────────────────────────────────
  const PUFFS = 6, PUFF_GAP = 0.18;         // wisps in a lantern's column of smoke, and how far apart in time they start
  const SMOKE_LIFE = [2.0, 0.5], RISE = [0.38, 0.2];   // how long a wisp lasts, and how much longer the last; how fast it rises, and how much faster for a bigger lantern
  const SMOKE_FROM = [1.62, 0.12, 0.3];     // where a column starts: this many radii up, this far forward, and up to half this either way
  const SMOKE_DRIFT = 0.25, SMOKE_SWAY = [0.22, 2.4], SMOKE_TILT = 0.25;   // how fast a wisp drifts sideways, at most either way; how far (radii) and how fast it sways; how far it leans with its sway
  const SMOKE_SIZE = [0.3, 0.6], SMOKE_GROW = [0.8, 0.4], STRETCH = [1.8, 0.6], SMOKE_A = 0.28;   // a wisp's size (radii) and how much more as it rises; its own share of that; how much taller than wide, less as it rises; its strength

  // ── The bats ────────────────────────────────────────────────────────────────
  const BATS_MAX = 32, BATS_LEAST = 8;      // bats at Bat count 100 and at 0
  const PRESENT = [0.15, 0.5, 0.5, 0.5];    // the share of the bats out: always, for the voice, for beats lately, for a fright
  const PRESENCE_RATE = [1.4, 0.7];         // how fast a bat comes out and goes, a second
  const BAT_R = [1.35, 0.85], BAT_H = [0.9, 0.85], BAT_BOB = [0.05, 0.15];   // how wide a bat's round is, and up to how much wider; how high it flies, and up to how much higher; how far it rises and falls, and up to how much more
  const BAT_Z = -0.4, BAT_DEEP = [0.6, 0.25];   // the middle of the round, toward the viewer; how deep it is for its width, and how much shallower in a fright
  const BAT_SPEED = [0.35, 0.5], BAT_PACE = [0.7, 0.9, 1.5, 2.1];   // how fast a bat goes round (radians a second), and up to how much faster; times this, more for the voice, a beat, a fright
  const FLAP = [5, 4], FLAP_PACE = [0.6, 1.0], FLAP_MOST = 0.75, BAT_TILT = 0.6;   // how fast a bat's wings beat and up to how much faster (radians a second); faster for a beat, a fright; how far they swing; how far a bat leans
  const BAT_SIZE = [0.3, 0.2];              // a bat's size (its wing's length) and up to how much larger
  const CLEAR = [1.2, 0.35, 0.3, 0.7];      // a bat rises over a lantern within this many radii and this much more of its middle, to this much above its top; it starts to rise at this share of the way in
  const FRIGHT = [0.2, 0.3];                // a fright makes a bat's round this much wider and this much higher
  const SCARE_FALL = [0.9, 1.2], SCARE_DARK = 0.5;   // how fast a fright passes, with the candles lit and out; while they are out it stays at least this
  const FRIGHT_RATE = 8;                    // how fast a bat's flight follows the fright (it bolts and settles), a second: most of the way in a quarter of a second

  // ── The camera ──────────────────────────────────────────────────────────────
  const SWAY = 0.2, ORBIT_RATE = 0.22;      // how far the camera sways each way at Camera drift 50, in radians, and how fast
  const FOV = 30, TILT = 9;                 // how wide it sees and how far it looks down, in degrees
  const FRAME = { width: 7.6, height: 4.2, center: [0, 1.15, 0.3] };   // what the camera frames

  // ── The settings and the sound ──────────────────────────────────────────────

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const smooth = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);
  // Bat count (0 to 100) to how many bats there are at most: 8 at 0, 20 at 50, 32 at 100.
  function mostFor(batCount) {
    return Math.round(BATS_LEAST + (BATS_MAX - BATS_LEAST) * numberOr(batCount, 50) / 100);
  }
  // Candle glow (0 to 100) to how far the sound swings the candles: not at all at 0, twice as far at 100.
  function glowFor(candleGlow) {
    return numberOr(candleGlow, 50) / 50;
  }
  // What a mix hears of the sampler's wide bands (micBands, or null), times Gain, from 0 to 1.
  function heardOf(bands, mix, gain) {
    if (!bands) return 0;
    const v = (mix[0] * bands.bass + mix[1] * bands.mid + mix[2] * bands.treble) * gain;
    return Number.isFinite(v) ? clamp(v, 0, 1) : 0;
  }
  // With the mic off and Idle animation on, the small lantern k (0 left, 1 right) hears a slow swell; they take turns.
  function idle(k, t) {
    return Math.max(0, IDLE[0] * Math.sin(IDLE[1] * t - Math.PI * k) - IDLE[2]);
  }
  // All but nothing is nothing, so that what dies away comes to rest.
  function settle(v) {
    return Math.abs(v) < 1e-4 ? 0 : v;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ── The lanterns' shape ─────────────────────────────────────────────────────

  // A point of a lantern's skin, `radius` in radii, into out (x, y, z, from its middle): u is the
  // way round (0 to 1, the front at 0.25), v the way up (0 at the foot, 1 at the top), as three.js
  // lays out a sphere. Squat and boxy, fourteen fat lobes with sharp creases, dented round the
  // stem and under the foot.
  function skinPoint(out, u, v, radius) {
    const phi = u * Math.PI * 2, theta = (1 - v) * Math.PI, st = Math.sin(theta), ct = Math.cos(theta);
    const lobe = Math.pow(Math.abs(Math.cos((phi - Math.PI / 2) * LOBES)), LOBE_SHARP);
    const sr = radius * WIDE * Math.pow(st, 0.58) * (1 - CREASE * (1 - lobe) * Math.pow(st, 0.25));
    out[0] = -Math.cos(phi) * sr;
    out[1] = Math.sign(ct) * Math.pow(Math.abs(ct), 0.8) * SQUAT * (0.9 + 0.1 * lobe) * (1 - DENT[0] * Math.exp(-st * st / DENT[1])) * radius;
    out[2] = Math.sin(phi) * sr;
    return out;
  }
  // The places of a skin on a grid of `around` by `down` (three.js's sphere's points, row by row from the top).
  function skinGrid(radius, around, down) {
    const points = new Float32Array((around + 1) * (down + 1) * 3), p = [0, 0, 0];
    for (let j = 0; j <= down; j++) for (let i = 0; i <= around; i++) {
      skinPoint(p, i / around, 1 - j / down, radius);
      const q = (j * (around + 1) + i) * 3;
      points[q] = p[0]; points[q + 1] = p[1]; points[q + 2] = p[2];
    }
    return points;
  }

  // A polygon of n sides round an ellipse (x, y, half width, half height).
  function ellipse(e, n) {
    const out = [];
    for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n; out.push([e[0] + e[2] * Math.cos(a), e[1] + e[3] * Math.sin(a)]); }
    return out;
  }
  // A five-pointed star (x, y, half width, half height, the notches' share), one point up.
  function starPoints(s) {
    const out = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s[4] : 1; out.push([s[0] + Math.cos(a) * s[2] * rr, s[1] + Math.sin(a) * s[3] * rr]); }
    return out;
  }
  const mirror = (poly) => poly.map(([x, y]) => [-x, y]);
  // The openings of a face ('grin', 'round' or 'sly'): polygons in face units.
  function faceHoles(face) {
    if (face === 'grin') return [EYE, mirror(EYE), NOSE, MOUTH, starPoints([-STAR[0], STAR[1], STAR[2], STAR[3], STAR[4]]), starPoints(STAR)];
    if (face === 'round') return [ellipse([-ROUND_EYE[0], ROUND_EYE[1], ROUND_EYE[2], ROUND_EYE[3]], ROUND_STEPS), ellipse(ROUND_EYE, ROUND_STEPS), ROUND_NOSE, ellipse(ROUND_MOUTH, ROUND_STEPS)];
    if (face === 'sly') return [mirror(SLY_EYE), SLY_EYE, SLY_MOUTH];
    return [];
  }
  // Where a face point is on the flat map of the shell: [u, the share of the way down].
  function onMap(fx, fy) {
    return [FACE_MAP[0] + fx * FACE_MAP[2], FACE_MAP[1] + fy * FACE_MAP[3]];
  }
  // Whether a face point is in one of the face's openings.
  function cut(face, fx, fy) {
    for (const poly of faceHoles(face)) {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > fy) !== (yj > fy) && fx < ((xj - xi) * (fy - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }

  // ── The night's state ───────────────────────────────────────────────────────

  // A night, made from a seed.
  //   level: what each candle hears, followed   lit: how lit each is (0 to 1)   want: whether it should be   wait: how long before it catches again   flare: a relit candle's flare
  //   scare: the bats' fright (0 to 1), which sets how fast they fly and how many come out   fright: the same followed, which sets where they fly, so that a fright makes them bolt, not jump
  //   bat: each bat's own ways (the way round it starts, its way round (±1), its speed, width, height, rise and fall, its place in that, size, wing beat and place in it)
  //   ang, beat, presence: where each bat is round its round and in its wing beat, and how far out it is; angV, beatV: how fast they went in the last step
  //   puff: each wisp of smoke (its age, how long it lasts (0: none), where it started, its drift, its place in its sway, its size)
  function createNight(seed) {
    const n = LANTERNS.length, P = n * PUFFS;
    const st = {
      seed, time: 0, left: 0,
      level: new Float32Array(n), lit: new Float32Array(n), want: new Uint8Array(n), wait: new Float64Array(n), flare: new Float32Array(n), scare: 0, fright: 0,
      bat: new Float32Array(BATS_MAX * 10), ang: new Float64Array(BATS_MAX), beat: new Float64Array(BATS_MAX), presence: new Float32Array(BATS_MAX), angV: new Float32Array(BATS_MAX), beatV: new Float32Array(BATS_MAX),
      age: new Float32Array(P), life: new Float32Array(P), puff: new Float32Array(P * 6), out: 0,
    };
    lay(st);
    return st;
  }
  // The night laid again whole, as it was made: every candle lit, no smoke, no fright, the bats where they start, none of them out.
  function lay(st) {
    const r = rng(st.seed);
    st.time = 0; st.left = 0; st.scare = 0; st.fright = 0;
    st.level.fill(0); st.lit.fill(1); st.want.fill(1); st.wait.fill(0); st.flare.fill(0);
    for (let i = 0; i < BATS_MAX; i++) {
      const b = st.bat, q = i * 10;
      b[q] = 2 * Math.PI * r(); b[q + 1] = r() < 0.5 ? -1 : 1; b[q + 2] = BAT_SPEED[0] + BAT_SPEED[1] * r(); b[q + 3] = BAT_R[0] + BAT_R[1] * r(); b[q + 4] = BAT_H[0] + BAT_H[1] * r();
      b[q + 5] = BAT_BOB[0] + BAT_BOB[1] * r(); b[q + 6] = 2 * Math.PI * r(); b[q + 7] = BAT_SIZE[0] + BAT_SIZE[1] * r(); b[q + 8] = FLAP[0] + FLAP[1] * r(); b[q + 9] = 2 * Math.PI * r();
      st.ang[i] = b[q]; st.beat[i] = b[q + 9];
    }
    st.presence.fill(0); st.angV.fill(0); st.beatV.fill(0);
    st.age.fill(0); st.life.fill(0); st.puff.fill(0); st.out = 0;
  }
  // How many bats should be out: a share of the most, more for the voice, beats lately and a fright.
  function batsOut(most, flame, burst, scare) {
    return Math.round(most * Math.min(1, PRESENT[0] + PRESENT[1] * flame + PRESENT[2] * burst + PRESENT[3] * scare));
  }
  // A thump (or a peak while the candles are out or catching again): every candle goes out, and
  // stays out until it is relit; a candle that was lit smokes, unless its last smoke is still
  // rising; the bats take fright.
  function blowOut(st, random) {
    for (let i = 0; i < LANTERNS.length; i++) {
      const [x, z, rr] = LANTERNS[i];
      let free = true;
      for (let k = 0; k < PUFFS; k++) if (st.life[i * PUFFS + k] > 0) free = false;
      if (free && st.lit[i] > SMOKE_LIT) {
        for (let k = 0; k < PUFFS; k++) {
          const p = i * PUFFS + k, q = p * 6;
          st.age[p] = -k * PUFF_GAP; st.life[p] = SMOKE_LIFE[0] + SMOKE_LIFE[1] * k / (PUFFS - 1);
          st.puff[q] = x + (random() - 0.5) * SMOKE_FROM[2] * rr; st.puff[q + 1] = SMOKE_FROM[0] * rr; st.puff[q + 2] = z + SMOKE_FROM[1] * rr;
          st.puff[q + 3] = (2 * random() - 1) * SMOKE_DRIFT; st.puff[q + 4] = 2 * Math.PI * random(); st.puff[q + 5] = rr * (SMOKE_GROW[0] + SMOKE_GROW[1] * random());
        }
      }
      st.want[i] = 0; st.wait[i] = Infinity; st.flare[i] = 0;
    }
    st.scare = 1;
  }
  // The calm wait is over: the candles catch again, each its own time after the first.
  function relight(st) {
    for (let i = 0; i < LANTERNS.length; i++) if (!st.want[i]) st.wait[i] = LANTERNS[i][5];
  }
  // One step. `how`: flame (the voice), kick (a beat), burst (beats lately), low and high (what
  // the small lanterns hear), most (Bat count's bats).
  function stepNight(st, how) {
    const n = LANTERNS.length;
    st.time += STEP;
    let lit = 0;
    for (let i = 0; i < n; i++) {
      const heard = i === 0 ? how.flame : i === 1 ? how.low : how.high;
      let v = st.level[i];
      v += (heard - v) * (1 - Math.exp(-(heard > v ? LEVEL_RATE[0] : LEVEL_RATE[1]) * STEP));
      st.level[i] = heard === 0 ? settle(v) : v;
      if (!st.want[i]) { st.wait[i] -= STEP; if (st.wait[i] <= 1e-9) { st.want[i] = 1; st.wait[i] = 0; st.flare[i] = 1; } }
      const to = st.want[i];
      let l = st.lit[i];
      l += (to - l) * (1 - Math.exp(-(to ? LIT_RATE[0] : LIT_RATE[1]) * STEP));
      st.lit[i] = Math.abs(l - to) < 1e-4 ? to : l;
      st.flare[i] = settle(st.flare[i] * Math.exp(-FLARE_FALL * STEP));
      lit += st.lit[i] / n;
    }
    // The fright passes, but not while the candles are out.
    st.scare = lit < 0.5 ? Math.max(SCARE_DARK, st.scare * Math.exp(-SCARE_FALL[1] * STEP)) : settle(st.scare * Math.exp(-SCARE_FALL[0] * STEP));
    st.fright += (st.scare - st.fright) * (1 - Math.exp(-FRIGHT_RATE * STEP));
    if (st.scare === 0) st.fright = settle(st.fright);
    // The bats.
    const target = batsOut(how.most, how.flame, how.burst, st.scare), pace = BAT_PACE[0] + BAT_PACE[1] * how.flame + BAT_PACE[2] * how.kick + BAT_PACE[3] * st.scare, flap = 1 + FLAP_PACE[0] * how.kick + FLAP_PACE[1] * st.scare;
    let out = 0;
    for (let i = 0; i < BATS_MAX; i++) {
      const q = i * 10, want = i < target ? 1 : 0;
      let p = st.presence[i];
      p += (want - p) * (1 - Math.exp(-(want ? PRESENCE_RATE[0] : PRESENCE_RATE[1]) * STEP));
      st.presence[i] = Math.abs(p - want) < 1e-3 ? want : p;
      st.angV[i] = st.bat[q + 1] * st.bat[q + 2] * pace; st.ang[i] += st.angV[i] * STEP;
      st.beatV[i] = st.bat[q + 8] * flap; st.beat[i] += st.beatV[i] * STEP;
      if (st.presence[i] > 0.5) out++;
    }
    st.out = out;
    // The smoke rises.
    for (let p = 0; p < st.life.length; p++) {
      if (!(st.life[p] > 0)) continue;
      st.age[p] += STEP;
      if (st.age[p] >= st.life[p]) { st.life[p] = 0; st.age[p] = 0; }
    }
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most
  // (what is left of a longer frame is let go). Returns how many were taken.
  function advance(st, dt, how) {
    st.left += dt;
    let steps = 0;
    while (st.left >= STEP / 2 && steps < STEPS_MAX) { stepNight(st, how); st.left -= STEP; steps++; }
    if (st.left >= STEP / 2) st.left = 0;
    return steps;
  }

  // ── Where a bat is ──────────────────────────────────────────────────────────

  // A bat `a` of the way round a round `R` wide at height `h`, going the way `dir`, in a fright of
  // `scare`, into out: x, y, z and its heading (the way its nose points round the upright).
  // Where its round passes over a lantern it rises clear of it.
  function batPlace(out, a, R, h, dir, scare) {
    const wide = R * (1 + FRIGHT[0] * scare), deep = BAT_DEEP[0] - BAT_DEEP[1] * scare;
    const x = Math.cos(a) * wide, z = BAT_Z + Math.sin(a) * wide * deep;
    let y = h + FRIGHT[1] * scare;
    for (const [lx, lz, rr] of LANTERNS) {
      const d = Math.hypot(x - lx, z - lz) / (CLEAR[0] * rr + CLEAR[1]), over = (TOP * rr + CLEAR[2]) - y;
      if (over > 0 && d < 1) y += over * smooth(1, CLEAR[3], d);
    }
    out[0] = x; out[1] = y; out[2] = z;
    out[3] = Math.atan2(dir * Math.sin(a), -dir * deep * Math.cos(a));
    return out;
  }

  // ── What is drawn ───────────────────────────────────────────────────────────

  // Everything that changes, into `out`:
  //   lantern: for each, its light, how lit it is, the light its candle throws, the glowing inside, the shell's and the flesh's glow, the flame's size and strength, and where its candle has wandered
  //   bloom: the big candle's bloom
  //   bat: for each, where it is (x, y, z), its heading, its wings' swing and its size (0: not out)
  //   puff: for each wisp, where it is (x, y, z), its size, how much taller than wide, its lean and its strength
  // What moves (the bats and the smoke) is drawn as far on as the night is ahead of or behind its steps (`left`).
  // `look`: glow (Candle glow's share), kick (a beat).
  function dress(out, st, look) {
    const left = st.left, swing = Math.min(1, look.glow), at = [0, 0, 0, 0];
    for (let i = 0; i < LANTERNS.length; i++) {
      const rr = LANTERNS[i][2], t = st.time + FLICK[4] * i, q = i * 9;
      const v = Math.min(MOST, st.level[i] * look.glow), flick = FLICK[0] + FLICK[1] * (0.5 + 0.5 * Math.sin(t * FLICK[2]) * Math.sin(t * FLICK[3] + 1.3));
      const light = Math.min(LIGHT_MOST, (EMBER + (1 - EMBER) * v) * flick + KICK * look.kick * swing + FLARE * st.flare[i]) * st.lit[i];
      out.lantern[q] = light; out.lantern[q + 1] = st.lit[i];
      out.lantern[q + 2] = (CANDLE_LIGHT[0] * st.lit[i] + CANDLE_LIGHT[1] * light) * rr * rr;
      out.lantern[q + 3] = INNER[0] + INNER[1] * st.lit[i] + INNER[2] * light;
      out.lantern[q + 4] = SHELL_GLOW[0] * st.lit[i] + SHELL_GLOW[1] * light;
      out.lantern[q + 5] = FLESH_GLOW[0] + FLESH_GLOW[1] * st.lit[i];
      out.lantern[q + 6] = FLAME[0] + FLAME[1] * light;
      out.lantern[q + 7] = Math.min(1, FLAME[2] + light) * st.lit[i];
      out.lantern[q + 8] = WANDER[1] * Math.sin(t * WANDER[0]);
    }
    out.bloom[0] = Math.min(1, BLOOM[0] * st.lit[0] + BLOOM[1] * out.lantern[0]);
    for (let i = 0; i < BATS_MAX; i++) {
      const b = st.bat, q = i * 10, w = i * 6, a = st.ang[i] + st.angV[i] * left;
      batPlace(at, a, b[q + 3], b[q + 4] + b[q + 5] * Math.sin(2 * a + b[q + 6]), b[q + 1], st.fright);
      out.bat[w] = at[0]; out.bat[w + 1] = at[1]; out.bat[w + 2] = at[2]; out.bat[w + 3] = at[3];
      out.bat[w + 4] = FLAP_MOST * Math.sin(st.beat[i] + st.beatV[i] * left);
      out.bat[w + 5] = b[q + 7] * Math.min(1, 1.5 * st.presence[i]);
    }
    for (let i = 0; i < LANTERNS.length; i++) {
      const rr = LANTERNS[i][2], rise = RISE[0] + RISE[1] * rr;
      for (let k = 0; k < PUFFS; k++) {
        const p = i * PUFFS + k, q = p * 6, w = p * 7, age = st.age[p] + left, u = st.life[p] > 0 ? age / st.life[p] : -1;
        if (!(u > 0 && u < 1)) { for (let j = 0; j < 7; j++) out.puff[w + j] = 0; continue; }
        const sway = SMOKE_SWAY[1] * age + st.puff[q + 4];
        out.puff[w] = st.puff[q] + st.puff[q + 3] * age + SMOKE_SWAY[0] * st.puff[q + 5] * Math.sin(sway);
        out.puff[w + 1] = st.puff[q + 1] + rise * age;
        out.puff[w + 2] = st.puff[q + 2];
        out.puff[w + 3] = st.puff[q + 5] * (SMOKE_SIZE[0] + SMOKE_SIZE[1] * u);
        out.puff[w + 4] = STRETCH[0] - STRETCH[1] * u;
        out.puff[w + 5] = SMOKE_TILT * Math.cos(sway);
        out.puff[w + 6] = SMOKE_A * Math.sin(Math.PI * Math.sqrt(u));
      }
    }
  }

  // ── The camera ──────────────────────────────────────────────────────────────

  // How far the camera sways each way, in radians, for a Camera drift of 0 to 100.
  function swayFor(drift) {
    return SWAY * numberOr(drift, 50) / 50;
  }
  function orbitAt(t, drift) {
    return swayFor(drift) * Math.sin(ORBIT_RATE * t);
  }

  // ── A bat as it is drawn ─────────────────────────────────────────────────────

  // A bat's look: its colour, how rough it is, and the little light of its own.
  const BAT_LOOK = { color: 0x5b4a7a, roughness: 0.7, emissive: 0x1a1230 };
  // A bat's right wing, from the THREE it is handed: flat, its span along x (one unit), its nose toward -z.
  function wingGeometry(THREE) {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.14);
    sh.quadraticCurveTo(0.42, 0.46, 1.0, 0.10);
    sh.quadraticCurveTo(0.82, -0.02, 0.74, -0.22);
    sh.quadraticCurveTo(0.58, -0.02, 0.44, -0.20);
    sh.quadraticCurveTo(0.30, -0.03, 0.10, -0.18);
    sh.lineTo(0, -0.24);
    sh.closePath();
    const g = new THREE.ShapeGeometry(sh, 6);
    g.rotateX(-Math.PI / 2);
    return g;
  }
  // A bat's part posed on an Object3D (o): the right wing (side 1), the left (-1) or the body (0), for the
  // bat at w in a dressed list (x, y, z, heading, the wings' swing, size). It leans BAT_TILT, faces its heading
  // and rolls its wing up by the swing. Every scale is positive.
  function batPose(o, bat, w, side) {
    const size = bat[w + 5], fl = bat[w + 4];
    o.position.set(bat[w], bat[w + 1], bat[w + 2]);
    if (side < 0) { o.rotation.set(BAT_TILT, bat[w + 3], Math.PI - fl); o.scale.set(size, size, size); }   // the left wing: the right one turned half round the body (the wing is flat, so this is its mirror), never a negative scale, which three would shade as the wing's underside
    else { o.rotation.set(BAT_TILT, bat[w + 3], side > 0 ? fl : 0); o.scale.set(size, size, size); }
    return o;
  }

  // ── The shaders ─────────────────────────────────────────────────────────────

  // A wisp of smoke: a soft streak of added light that faces the eye, taller than wide, leaning with its sway.
  const WISP_VERT = `
    attribute vec4 iAt;      // where it is, and its size
    attribute vec3 iHow;     // how much taller than wide, its lean, its strength
    varying vec2 vUv; varying float vA;
    void main() {
      vec4 mv = viewMatrix * modelMatrix * vec4(iAt.xyz, 1.0);
      float c = cos(iHow.y), s = sin(iHow.y);
      vec2 p = vec2(position.x, position.y * iHow.x) * iAt.w;
      mv.xy += vec2(c * p.x - s * p.y, s * p.x + c * p.y);
      vUv = uv; vA = iHow.z;
      gl_Position = projectionMatrix * mv;
    }`;
  const WISP_FRAG = `
    precision highp float;
    uniform sampler2D uMap;
    uniform vec3 uColor;
    varying vec2 vUv; varying float vA;
    void main() { gl_FragColor = vec4(uColor * texture2D(uMap, vUv).a * vA, 1.0); }`;

  // ── The scene ───────────────────────────────────────────────────────────────

  function definition() {
    const ID = 'halloween-jack';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise = 50) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const N = LANTERNS.length, P = N * PUFFS;
    const night = createNight(SEED);
    const sent = { lantern: new Float32Array(N * 9), bloom: new Float32Array(1), bat: new Float32Array(BATS_MAX * 6), puff: new Float32Array(P * 7) };
    // The shatter machine counts its own pieces; these stand in for the candles.
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const how = { flame: 0, kick: 0, burst: 0, low: 0, high: 0, most: mostFor(50) };
    const look = { glow: 1, kick: 0 };
    let THREE = null, HX = null, machine = null, random = null, camera = null, dummy = null;
    let lamps = [], bloom = null, wingR = null, wingL = null, bodies = null, wisps = null, wispAt = null, wispHow = null;
    // What the checks read. clock: seconds the scene has been live. steps: steps taken this frame.
    // phase: the thump's (whole, pieces or returning). low, high: what the small lanterns heard this frame.
    const s = { flame: 0, kick: 0, burst: 0, low: 0, high: 0, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, most: 0, out: 0, scare: 0, lit: 0,
      phase: 'whole', thumps: 0, jostles: 0, relights: 0, resets: 0 };

    // A face map: the shell laid out flat, `bg` with the openings in `fg`, blurred `blur` pixels of a 2048-wide map.
    function faceMap(k, face, size, blur, bg, fg) {
      const c = document.createElement('canvas'); c.width = size[0]; c.height = size[1];
      const x = c.getContext('2d'), sc = size[0] / 2048;
      x.fillStyle = bg; x.fillRect(0, 0, size[0], size[1]);
      x.filter = blur ? `blur(${blur * sc}px)` : 'none';
      x.fillStyle = fg;
      for (const poly of faceHoles(face)) {
        x.beginPath();
        poly.forEach(([fx, fy], i) => { const [u, v] = onMap(fx, fy); x[i ? 'lineTo' : 'moveTo'](u * size[0], v * size[1]); });
        x.closePath(); x.fill();
      }
      const t = k.keep(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.NoColorSpace;
      return t;
    }
    // A wisp of smoke: soft wavering strokes up a narrow canvas, fading at both ends.
    function wispTexture(k) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 256;
      const x = c.getContext('2d');
      x.filter = 'blur(9px)'; x.lineCap = 'round';
      for (const [w, a, lean] of [[30, 0.35, 1], [16, 0.5, -1], [8, 0.6, 0.5]]) {
        x.strokeStyle = `rgba(255,255,255,${a})`; x.lineWidth = w;
        x.beginPath(); x.moveTo(64, 232);
        x.bezierCurveTo(64 + 34 * lean, 176, 64 - 38 * lean, 104, 64 + 12 * lean, 24);
        x.stroke();
      }
      x.filter = 'none'; x.globalCompositeOperation = 'destination-in';
      const g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 256);
      const t = k.keep(new THREE.CanvasTexture(c));
      t.colorSpace = THREE.NoColorSpace;
      return t;
    }
    // A skin as a sphere of three.js's whose points are moved to the lantern's shape.
    function skinGeometry(k, radius, grid) {
      const g = new THREE.SphereGeometry(1, grid[0], grid[1]);
      g.attributes.position.array.set(skinGrid(radius, grid[0], grid[1]));
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
      return k.keep(g);
    }

    function build(k) {
      THREE = k.THREE;
      camera = k.camera;
      HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(7) });
      random = rng(7);
      dummy = new THREE.Object3D();
      lay(night);
      const scene = k.scene;
      const std = (o) => k.keep(new THREE.MeshStandardMaterial(Object.assign({ metalness: 0 }, o)));

      // Moonlight and a dim violet fill keep the solids readable when the candles are out.
      const moon = new THREE.DirectionalLight(0x6f8cff, 2.0);
      moon.position.set(-5, 6, 3);
      scene.add(moon, new THREE.AmbientLight(0x2a2450, 1.5));

      // The inside of a lantern: dark red at the foot to pale yellow at the top.
      const gc = document.createElement('canvas'); gc.width = 4; gc.height = 128;
      const gx = gc.getContext('2d'), gg = gx.createLinearGradient(0, 0, 0, 128);
      gg.addColorStop(0, 'rgb(190,60,8)'); gg.addColorStop(0.55, 'rgb(255,160,44)'); gg.addColorStop(1, 'rgb(255,244,196)');
      gx.fillStyle = gg; gx.fillRect(0, 0, 4, 128);
      const gradTex = k.keep(new THREE.CanvasTexture(gc)); gradTex.colorSpace = THREE.SRGBColorSpace;
      const glowTex = k.glowTexture(255, 170, 70);
      const skins = GRID.map((grid) => SKINS.map((r) => skinGeometry(k, r, grid)));
      const stemGeo = k.keep(new THREE.CylinderGeometry(STEM[0], STEM[1], STEM[2], 10));

      LANTERNS.forEach(([x, z, rr, turn, face], n) => {
        const geo = skins[n ? 1 : 0];
        const g = new THREE.Group();
        g.position.set(x, SIT * rr, z); g.rotation.y = turn; g.scale.setScalar(rr);
        scene.add(g);
        const alpha = faceMap(k, face, MAP_SIZE[n ? 1 : 0], 0, '#fff', '#000'), glowMap = faceMap(k, face, GLOW_SIZE, GLOW_BLUR, '#000', '#fff');
        const shell = new THREE.Mesh(geo[0], std({ color: 0xf07818, roughness: 0.5, alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xff4a08, emissiveMap: glowMap, emissiveIntensity: 0 }));
        shell.castShadow = true;
        // A second, smaller skin with the same cut gives the opening a visible thickness.
        const flesh = new THREE.Mesh(geo[1], std({ color: 0xffa23a, roughness: 0.7, alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xff7a14, emissiveIntensity: FLESH_GLOW[0] + FLESH_GLOW[1] }));
        const inner = new THREE.Mesh(geo[2], k.keep(new THREE.MeshBasicMaterial({ map: gradTex, side: THREE.BackSide })));
        const stem = new THREE.Mesh(stemGeo, std({ color: 0x4a5e22, roughness: 0.9 }));
        stem.position.set(STEM[4], STEM[3], 0); stem.rotation.z = -STEM[5] * (n === 2 ? -1 : 1);
        stem.castShadow = true;
        g.add(shell, flesh, inner, stem);

        const candle = k.practical(new THREE.PointLight(0xff8a2a, CANDLE_LIGHT[0] * rr * rr, CANDLE_REACH, 2));
        candle.position.set(CANDLE_AT[0], CANDLE_AT[1], CANDLE_AT[2]);
        candle.castShadow = true;
        const size = SHADOW_MAP[n ? 1 : 0];
        candle.shadow.mapSize.set(size, size);
        candle.shadow.camera.near = 0.05 * rr; candle.shadow.camera.far = CANDLE_REACH;
        candle.shadow.bias = SHADOW_BIAS[0]; candle.shadow.normalBias = SHADOW_BIAS[1] * rr;
        g.add(candle);
        const flame = new THREE.Sprite(k.keep(k.addLight(new THREE.SpriteMaterial({ map: glowTex }))));
        flame.position.set(FLAME_AT[0], FLAME_AT[1], FLAME_AT[2]);
        g.add(flame);
        lamps.push({ g, shell, flesh, inner, candle, flame });
      });

      // No post-processing in the vendored three.js, so the big candle's bloom is one large sprite of added light.
      bloom = new THREE.Sprite(k.keep(k.addLight(new THREE.SpriteMaterial({ map: glowTex, depthTest: false, opacity: 0 }))));
      bloom.position.set(0, 0.7, 1.0); bloom.scale.set(5.4, 3.8, 1); bloom.renderOrder = 10;
      scene.add(bloom);

      // The bats: two wings and a body each, dark violet, casting shadows in the candles' light.
      const batMat = std({ color: BAT_LOOK.color, roughness: BAT_LOOK.roughness, side: THREE.DoubleSide, emissive: BAT_LOOK.emissive, emissiveIntensity: 1 });
      const wg = k.keep(wingGeometry(THREE)), bg = k.keep(new THREE.SphereGeometry(0.1, 8, 6));
      bg.scale(1, 0.8, 2.4);
      wingR = new THREE.InstancedMesh(wg, batMat, BATS_MAX);
      wingL = new THREE.InstancedMesh(wg, batMat, BATS_MAX);
      bodies = new THREE.InstancedMesh(bg, batMat, BATS_MAX);
      for (const m of [wingR, wingL, bodies]) {
        m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(m);
      }

      // The smoke: every wisp at once, added light that faces the eye.
      const plane = k.keep(new THREE.PlaneGeometry(1, 1)), geo = k.keep(new THREE.InstancedBufferGeometry());
      geo.setAttribute('position', plane.attributes.position); geo.setAttribute('uv', plane.attributes.uv); geo.setIndex(plane.index);
      wispAt = new THREE.InstancedBufferAttribute(new Float32Array(P * 4), 4).setUsage(THREE.DynamicDrawUsage);
      wispHow = new THREE.InstancedBufferAttribute(new Float32Array(P * 3), 3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('iAt', wispAt); geo.setAttribute('iHow', wispHow);
      geo.instanceCount = P;
      wisps = new THREE.Mesh(geo, k.keep(k.addLight(new THREE.ShaderMaterial({ vertexShader: WISP_VERT, fragmentShader: WISP_FRAG, uniforms: { uMap: { value: wispTexture(k) }, uColor: { value: new THREE.Color(0.77, 0.79, 0.87) } } }))));
      wisps.frustumCulled = false; wisps.renderOrder = 8;
      scene.add(wisps);

      show();
    }

    // The night is dressed, and what was worked out is put on the scene.
    function show() {
      dress(sent, night, look);
      for (let i = 0; i < N; i++) {
        const L = lamps[i], q = i * 9;
        L.candle.intensity = sent.lantern[q + 2];
        L.candle.position.x = CANDLE_AT[0] + sent.lantern[q + 8];
        L.inner.material.color.setScalar(sent.lantern[q + 3]);
        L.shell.material.emissiveIntensity = sent.lantern[q + 4];
        L.flesh.material.emissiveIntensity = sent.lantern[q + 5];
        L.flame.scale.setScalar(sent.lantern[q + 6]);
        L.flame.material.opacity = sent.lantern[q + 7];
      }
      bloom.material.opacity = sent.bloom[0];
      for (let i = 0; i < BATS_MAX; i++) {
        const w = i * 6;
        batPose(dummy, sent.bat, w, 1).updateMatrix(); wingR.setMatrixAt(i, dummy.matrix);
        batPose(dummy, sent.bat, w, -1).updateMatrix(); wingL.setMatrixAt(i, dummy.matrix);
        batPose(dummy, sent.bat, w, 0).updateMatrix(); bodies.setMatrixAt(i, dummy.matrix);
      }
      wingR.instanceMatrix.needsUpdate = true; wingL.instanceMatrix.needsUpdate = true; bodies.instanceMatrix.needsUpdate = true;
      for (let p = 0; p < P; p++) {
        const w = p * 7;
        wispAt.array[p * 4] = sent.puff[w]; wispAt.array[p * 4 + 1] = sent.puff[w + 1]; wispAt.array[p * 4 + 2] = sent.puff[w + 2]; wispAt.array[p * 4 + 3] = sent.puff[w + 3];
        wispHow.array[p * 3] = sent.puff[w + 4]; wispHow.array[p * 3 + 1] = sent.puff[w + 5]; wispHow.array[p * 3 + 2] = sent.puff[w + 6];
      }
      wispAt.needsUpdate = true; wispHow.needsUpdate = true;
    }

    function update(k, audio, now, dt) {
      const t = now / 1000;
      s.orbit = k.orbit = orbitAt(t, knob('cameraDrift'));

      // With the mic and Idle animation both off, the night stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      // The voice is the mic's; with the mic off and Idle animation on, the kit's slow swell stands
      // in for it, and the small lanterns take turns with a swell of their own. A beat is the mic's alone.
      const flame = s.flame = settle(audio.flame);
      s.kick = settle(micActive ? audio.kick : 0);
      s.burst = settle(micActive ? audio.burst : 0);
      const bands = micActive && typeof micBands !== 'undefined' && micBands ? micBands : null;
      if (micActive) { s.low = heardOf(bands, LOW_MIX, cfgGain); s.high = heardOf(bands, HIGH_MIX, cfgGain); }
      else if (cfgIdleAnim) { s.low = idle(0, s.clock); s.high = idle(1, s.clock); }
      else { s.low = 0; s.high = 0; }

      // The thump. The machine says when: a hard peak with the mic on blows the candles out, a
      // peak while they are out or catching again blows them out again, and after a calm wait they
      // are relit. The peak is the raw input level, before Gain, as DNA hears it. With nothing live
      // no time passes for it.
      const event = machine.step({
        now, dt: s.live ? dt : 0, live: !!micActive,
        peak: typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform),
        threshold: HX.threshold(knob('blowOutSensitivity')), reconnectS: knob('relightSeconds', 3),
        W: 1000, H: 1000, scale: 1, cut: () => stubs,
      });
      if (event === 'shatter') {
        random = rng(1000 + ++s.thumps);   // each thump its own, and the same again another day
        blowOut(night, random);
      } else if (event === 'jostle') {
        s.jostles++;
        blowOut(night, random);
      } else if (event === 'return') {
        s.relights++;
        relight(night);
      } else if (event === 'reset') {   // the page had stopped drawing: the night is as it was made
        s.resets++;
        lay(night);
      }
      s.phase = machine.state;

      how.flame = flame; how.kick = s.kick; how.burst = s.burst; how.low = s.low; how.high = s.high; how.most = s.most = mostFor(knob('batCount'));
      s.steps = s.live ? advance(night, dt, how) : 0;
      s.stepped += s.steps;
      look.kick = s.kick; look.glow = glowFor(knob('candleGlow'));
      show();
      s.out = night.out; s.scare = night.scare;
      s.lit = (night.lit[0] + night.lit[1] + night.lit[2]) / N;
    }

    return {
      frame: { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() },
      fov: FOV,
      pitch: TILT,
      groundColor: 0xa89c90,
      build,
      update,
      debug() {
        if (!wisps) return Object.assign({}, s);
        let smoke = 0;
        for (let p = 0; p < P; p++) if (sent.puff[p * 7 + 6] > 0) smoke++;
        const d = Object.assign({
          time: night.time, left: night.left, look: { glow: look.glow, kick: look.kick },
          levels: Array.from(night.level), litOf: Array.from(night.lit), wantOf: Array.from(night.want), waitOf: Array.from(night.wait, (v) => (Number.isFinite(v) ? v : -1)), flareOf: Array.from(night.flare),
          lights: Array.from({ length: N }, (v, i) => sent.lantern[i * 9]), candles: lamps.map((L) => L.candle.intensity), shadows: lamps.map((L) => L.candle.castShadow), smoke,
          drawn: { bats: wingR.count, wisps: wisps.geometry.instanceCount }, batShadows: [wingR.castShadow, wingL.castShadow, bodies.castShadow],
          // How many times each list that changes every frame has been sent to the GPU: the bats' wings and bodies, and the wisps.
          uploads: [wingR.instanceMatrix.version, wingL.instanceMatrix.version, bodies.instanceMatrix.version, wispAt.version, wispHow.version],
          neverCulled: wingR.frustumCulled === false && wingL.frustumCulled === false && bodies.frustumCulled === false && wisps.frustumCulled === false,
          smokeAdds: wisps.material.transparent === true && wisps.material.depthWrite === false && wisps.material.blending === THREE.CustomBlending,
          // How the scene stands and how the camera saw the last frame, so that a check can say where on the canvas a thing was drawn.
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
        }, s);
        // The long lists, made only when asked for.
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sentLantern', () => Array.from(sent.lantern)); list('sentBloom', () => Array.from(sent.bloom)); list('sentBat', () => Array.from(sent.bat)); list('sentPuff', () => Array.from(sent.puff));
        list('presenceOf', () => Array.from(night.presence)); list('scareOf', () => night.scare); list('frightOf', () => night.fright);
        return d;
      },
    };
  }

  globalThis.TimbreHalloween = {
    LANTERNS, SIT, SKINS, GRID, LOBES, LOBE_SHARP, CREASE, WIDE, SQUAT, DENT, STEM, TOP, CANDLE_AT, FLAME_AT, SEED, STEP, STEPS_MAX,
    FACE_MAP, EYE, MOUTH, STAR, ROUND_EYE, ROUND_MOUTH, ROUND_STEPS, SLY_EYE, SLY_MOUTH, NOSE, ROUND_NOSE, MAP_SIZE, GLOW_SIZE, GLOW_BLUR,
    LOW_MIX, HIGH_MIX, IDLE, LEVEL_RATE, LIT_RATE, FLARE_FALL, EMBER, MOST, LIGHT_MOST, FLICK, KICK, FLARE, CANDLE_LIGHT, CANDLE_REACH, INNER, SHELL_GLOW, FLESH_GLOW, FLAME, WANDER, BLOOM, SHADOW_MAP, SHADOW_BIAS, SMOKE_LIT,
    PUFFS, PUFF_GAP, SMOKE_LIFE, RISE, SMOKE_FROM, SMOKE_DRIFT, SMOKE_SWAY, SMOKE_TILT, SMOKE_SIZE, SMOKE_GROW, STRETCH, SMOKE_A,
    BATS_MAX, BATS_LEAST, PRESENT, PRESENCE_RATE, BAT_R, BAT_H, BAT_BOB, BAT_Z, BAT_DEEP, BAT_SPEED, BAT_PACE, FLAP, FLAP_PACE, FLAP_MOST, BAT_TILT, BAT_SIZE, CLEAR, FRIGHT, SCARE_FALL, SCARE_DARK, FRIGHT_RATE,
    SWAY, ORBIT_RATE, FOV, TILT, FRAME, WISP_VERT, WISP_FRAG, BAT_LOOK, wingGeometry, batPose,
    mostFor, glowFor, heardOf, idle, settle, rng, skinPoint, skinGrid, faceHoles, onMap, cut, createNight, lay, batsOut, blowOut, relight, stepNight, advance, batPlace, dress, swayFor, orbitAt, definition,
  };
})();
