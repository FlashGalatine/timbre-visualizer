// Timbre: the St Patrick's Day effect (id `st-patricks-shamrocks`), as `globalThis.TimbreShamrocks`.
//
// The rainbow's end. A corner of an Irish field on a soft day, in a passing sun-shower: a strip of short turf and moss runs along a
// dry-stone wall of grey limestone; white clover grows thick in the wall's lee and over the front of the strip; in front of the wall's
// right end a small three-legged iron pot sits sunk in the clover, heaped just over its rim with plain gold coins. A fine shower falls
// over the strip out of nothing, and a rainbow stands in it: a fixed circle on the picture (a real bow's rule), so the rain falls through
// a bow that stands still; any streak inside its band takes the band's colour there, and under the streaks lies a faint tinted veil of the
// same rain. There is no sky and no backdrop: everything is a solid lit thing with light added over it, so it reads on a dark backdrop
// and a light one.
//
// The bow's eight stops are the eight runs of log bands (Summer's ear), so the voice's shape shows as the bow's colour balance; the pitch
// (Valentine's reading, above what sounds under the voice) sets how high the bow stands and which stop leads; the level is the sun; the
// syllables are the shower, and the wall gets wet and stays wet a while. Music is a double rainbow. In silence a drizzle falls, a ghost
// of the bow stands, the clover folds up and dozes. A mic thump brings the sun-shower: a squall from the left drains the bow, the sun
// breaks through, the bow is redrawn from its left foot and lands in the pot, the gold glows and spills into the clover, a four-leaf
// clover unfolds by the pot, and by about 10 s it has cleared and answers the voice again. In ordinary talk the bow's foot stands just
// off the pot; only the thump brings it in.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node. Valid as BOTH a classic <script> and an ES
// module (it only assigns `globalThis.TimbreShamrocks`), the same trick as shared/viz-config.js. It follows valentine.js closely.

(function () {
  'use strict';

  // ── Small things ────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sstep = (a, b, v) => ease((v - a) / (b - a));
  const mix = (a, b, t) => a + (b - a) * t;
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  // All but nothing is nothing, so that what dies away comes to rest.
  function settle(v) {
    return Math.abs(v) < 1e-4 ? 0 : v;
  }
  // A number 0 to 1 from two whole numbers.
  function hash01(a, b) {
    let h = Math.imul((a | 0) ^ Math.imul(b | 0, 0x9E3779B1), 0x85EBCA6B) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));
  const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  // A generator of numbers 0 to 1 from a seed, for laying out (a closure: made only when the field is laid out).
  function gen(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ── The view ────────────────────────────────────────────────────────────────
  const FOV = 30, PITCH = 10;               // how wide the camera sees, and how far it looks down, in degrees
  const FRAME = { width: 7.6, height: 3.8, center: [0, 1.15, 0] };   // what it frames: wide and low, made for a corner
  const FRAME_SMALL = { width: 6.6, height: 3.45 };                  // on the small page it comes in a little (3.45 high, not the brief's 3.3, so the spilled coins and the
                                                                     // strip's front keep off the canvas's foot at the camera's furthest drift)
  const TAN_V = Math.tan(FOV * RAD / 2);
  const ASPECTS = [1728 / 624, 2];          // the drawing area's shape on the 1920 page, and on the 1440 and 300x220 pages
  const SWAY = [0.085, 0.11, 0.035, 0.27, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const ORBIT_MOST = 0.24;                  // the furthest the camera drifts (Camera drift 100), radians
  const CANVAS_FADE = [0.01, 0.025, 0.015, 0.03];   // everything is clear of this share of the canvas at its sides and comes in over this much more; at its top and foot the same
  const SMALL_H = 520;                      // a canvas under this high is the small page
  function frameFor(small) { return small ? FRAME_SMALL : FRAME; }
  // Where the place (x, y, z) falls in the camera's view, on a canvas `aspect` times as wide as it is tall, with the camera swung `orbit`
  // round the frame's middle (the small page's frame if `small`): into out, u across (1 at the canvas's side), v up (1 at its top), and
  // its depth along the view. (As the kit places the camera, without Scene placement.)
  function project(out, x, y, z, orbit, aspect, small) {
    const F = frameFor(small), d = Math.max(F.height / 2, F.width / 2 / aspect) / TAN_V, ct = Math.cos(PITCH * RAD), stl = Math.sin(PITCH * RAD), co = Math.cos(orbit), so = Math.sin(orbit), c = FRAME.center;
    const vx = x - (c[0] + d * so * ct), vy = y - (c[1] + d * stl), vz = z - (c[2] + d * co * ct);
    const depth = -(vx * so * ct + vy * stl + vz * co * ct);
    out[0] = (vx * co - vz * so) / depth / (TAN_V * aspect);
    out[1] = (-vx * so * stl + vy * ct - vz * co * stl) / depth / TAN_V;
    out[2] = depth;
    return out;
  }
  // project()'s other way: the place at `depth` along the view that falls at (X, Y) on the picture (X across in the picture's units, u
  // times the aspect; Y up, v), into out.
  function unproject(out, X, Y, depth, orbit, aspect, small) {
    const F = frameFor(small), d = Math.max(F.height / 2, F.width / 2 / aspect) / TAN_V, ct = Math.cos(PITCH * RAD), stl = Math.sin(PITCH * RAD), co = Math.cos(orbit), so = Math.sin(orbit), c = FRAME.center;
    const a = X * TAN_V, b = Y * TAN_V;
    out[0] = c[0] + d * so * ct + depth * (-so * ct + a * co - b * so * stl);
    out[1] = c[1] + d * stl + depth * (-stl + b * ct);
    out[2] = c[2] + d * co * ct + depth * (-co * ct - a * so - b * co * stl);
    return out;
  }
  // How far the camera has drifted round the frame's middle at time t, for Camera drift's share (1 the usual).
  function orbitAt(t, share) {
    return share * (SWAY[0] * Math.sin(SWAY[1] * t) + SWAY[2] * Math.sin(SWAY[3] * t + SWAY[4]));
  }

  // ── The settings ────────────────────────────────────────────────────────────
  // Shamrock density (0 to 100): how much clover grows.
  function densityOf(v) { return numberOr(v, 50); }
  // Rainbow saturation (0 to 100) as a share: how much colour the bow and its dew carry (0 a fogbow).
  function saturationOf(v) { return numberOr(v, 60) / 100; }
  // Gold rate (0 to 100): how lively the gold is.
  function goldOf(v) { return numberOr(v, 50); }
  // Shower sensitivity (0 to 100): the shatter machine's sensitivity to a thump (at 0 no sun-shower comes).
  function showerOf(v) { return numberOr(v, 50); }
  // Camera drift (0 to 100) as a share of the usual drift: none at 0, twice at 100.
  function driftOf(v) { return numberOr(v, 50) / 50; }

  // ── The sound ───────────────────────────────────────────────────────────────
  const VOICES = 8;
  const BAND_RUNS = [2, 3];                 // the log bands a stop hears: the outer one (red) from band 2 (84 Hz), each three bands, so the inner one (violet) ends with band 25 (4.4 kHz)
  // The run of log bands stop b hears: its first, and the one after its last. Null if b is not one of the eight.
  function runOf(b) {
    return Number.isInteger(b) && b >= 0 && b < VOICES ? [BAND_RUNS[0] + BAND_RUNS[1] * b, BAND_RUNS[0] + BAND_RUNS[1] * (b + 1)] : null;
  }
  // How loud run b is, 0..1: the mean of its log bands (each 0 to 255), times the gain it is handed, at most 1.
  function loudness(bins, b, gain) {
    const run = runOf(b);
    if (!bins || !run || bins.length < run[1]) return 0;
    let sum = 0;
    for (let i = run[0]; i < run[1]; i++) sum += bins[i];
    return Math.min(1, (sum / ((run[1] - run[0]) * 255)) * gain);
  }

  // ── The ear (Summer's, as Valentine's) ──────────────────────────────────────
  const STEP = 1 / 60, STEPS_MAX = 6;       // the field's step, in seconds, and the most taken in one frame
  const SEED = 20260317;                    // what the field is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // what the ear starts from: each band's average and spread, and the shape's size
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt, a second; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going, a second
  const TALK = [0.8, 5];                    // the talk: held through a pause of this long, then let go at this rate a second
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const SEA_RATE = [2.2, 0.6], LIFT_RATE = [14, 3];   // how fast the level and the syllables are followed, up and down, a second
  const HUSH = 0.06;                        // a level at or under this is silence (the kit's level has no gate, so a mic's noise floor sits here): the clover sleeps through it and the bow stays its ghost
  const IDLE_SEA = [0.3, 0.2];              // with the mic off and Idle animation on, the shower's crest is as if at this level and these syllables
  const LOOK_RATE = 6;                      // how fast Rainbow saturation is followed, a second
  const DRIFT_RATE = 0.3;                   // how fast the camera's drift follows Camera drift moved, a second (slowly, so the camera never lurches)
  const GROW_RATE = 4;                      // a plant grows in or out at this rate a second as Shamrock density moves
  const FLOOR_RATE = [3, 0.05], TREBLE = 14, SPARKLE_RATE = [10, 3];   // Summer's sibilants: the treble's floor followed up and down, how far over it counts, the sparkle followed
  const CLEAR_RATE = [1.2, 0.6], EVEN = [0.25, 0.6];   // the kit's clearOf followed up and down; a voice from the first, wholly from the second
  // The pitch: followed at PITCH_RATE a second (its first PITCH_ONSET weighed together), held through pauses, and after PITCH_REST[0]
  // seconds with none eased at PITCH_REST[1] a second to the middle: CROWN.at, the pitch whose crown is the middle height.
  const PITCH_RATE = 0.8, PITCH_ONSET = 0.1, PITCH_REST = [3, 0.5];
  // Valentine's pitchAbove (see valentine.js): the 12 lowest log bands, each above a floor it learns, so music, a hum or a hiss under the
  // voice does not drag the bow down.
  const HEAR = [16, 6, 3, 40, 16, 2.56, 6.94], HEAR_LEAST = 0.02, BYTE_DB = 70 / 255;
  const FLOOR_HOLD = [20, 0.5];
  // The lead stop: index clamp(LEAD[0] x pitch - LEAD[1], 0, 7), drawn LEAD[3] wider and brighter, over a soft width of LEAD[2] stops.
  const LEAD = [8, 1.95, 0.62, 0.4];
  // The crown's height over the turf: CROWN.mid at a pitch of CROWN.at, CROWN.slope higher for each whole of pitch, held to CROWN.low to
  // CROWN.high; with no clear voice (music), the middle. Steeper than the brief's 1.3 to 2.1, so a 150 Hz and a 220 Hz voice stand apart.
  const CROWN = { low: 1.2, high: 2.3, mid: 1.7, slope: 2.0, at: 0.575, rate: 2 };
  // The stops' strength and share: a row's strength 0.25 to 1 about STOP[0] (STOP[1] a row), its share of the band 0.7 to 1.4 of an
  // even share about 1 (STOP[2] a row); followed up at STOP_RATE[0] a second and down at STOP_RATE[1], so syllables swell and never flash.
  const STOP = [0.62, 0.45, 0.45, 0.25, 1, 0.7, 1.4];
  const STOP_RATE = [4, 1.2];

  // ── The field: a strip along the wall, 5.6 by 1.9, its top rising 0.3 toward the back left, its outer 0.4 feathered ──
  const SC = [0, -0.15], SANG = Math.atan2(0.6, 3.8), SA = [Math.cos(SANG), Math.sin(SANG)], SN = [-Math.sin(SANG), Math.cos(SANG)];
  const SHALF = [2.8, 0.95], FEATHER = 0.4, RISE = 0.3;
  const toU = (x, z) => (x - SC[0]) * SA[0] + (z - SC[1]) * SA[1];
  const toV = (x, z) => (x - SC[0]) * SN[0] + (z - SC[1]) * SN[1];
  const fromUV = (u, v, out) => { out[0] = SC[0] + u * SA[0] + v * SN[0]; out[1] = SC[1] + u * SA[1] + v * SN[1]; return out; };
  const wob = (u, v) => 0.045 * Math.sin(2.3 * u + 1.1) + 0.03 * Math.sin(5.7 * u + 0.3 * v + 2) + 0.03 * Math.sin(4.1 * v + 0.7 + u);
  // How far in from the strip's outline (a rounded rectangle, wobbled), world units.
  function edgeOf(u, v) {
    const rc = 0.55, qx = Math.abs(u) - (SHALF[0] - rc), qy = Math.abs(v) - (SHALF[1] - rc);
    return -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rc) + wob(u, v);
  }
  const alphaOf = (u, v) => sstep(0, FEATHER, edgeOf(u, v));
  // The turf's height at (u, v) on the strip.
  function groundUV(u, v) {
    const t = clamp(0.5 - 0.35 * u / SHALF[0] - 0.3 * v / SHALF[1], 0, 1);
    return RISE * ease(t) + 0.012 * Math.sin(3.7 * u + 1.3) * Math.sin(5.1 * v + 0.4) + 0.008 * Math.sin(9.3 * u - 2.2 * v) - 0.035 * (1 - sstep(0, FEATHER, edgeOf(u, v)));
  }
  const groundY = (x, z) => groundUV(toU(x, z), toV(x, z));

  // ── The wall: from the back left to the middle right, 3.9 long, 0.5 high, 0.45 thick at its foot narrowing to 0.3 ──
  const WA = [-2.5, -0.7], WB = [1.3, -0.1];
  const WLEN = Math.hypot(WB[0] - WA[0], WB[1] - WA[1]), WD = [(WB[0] - WA[0]) / WLEN, (WB[1] - WA[1]) / WLEN], WN = [-WD[1], WD[0]];
  const WALL_H = 0.5, WALL_T = [0.45, 0.3];
  const thickAt = (y) => WALL_T[0] + (WALL_T[1] - WALL_T[0]) * clamp(y / WALL_H, 0, 1);
  const wallAt = (s, d, out) => { out[0] = WA[0] + s * WD[0] + d * WN[0]; out[1] = WA[1] + s * WD[1] + d * WN[1]; return out; };
  const COURSES = { big: [[0, 0.1], [0.1, 0.19], [0.19, 0.28], [0.28, 0.36]], small: [[0, 0.13], [0.13, 0.25], [0.25, 0.36]] };
  const STONE_LEN = { big: [0.24, 0.42], small: [0.42, 0.66] }, COPE_T = { big: [0.06, 0.095], small: [0.12, 0.17] };
  const MAXSTONES = 140;
  const HEARTING = 2, COPE = 1, COURSED = 0;    // a stone's kind: laid in a course, a cope stone on edge, the dark hearting seen through the gaps

  // ── The pot: in front of the wall's right end, 0.55 across at the belly and 0.42 tall ──
  const POT = [1.95, 0.25], POT_R = 0.275, POT_H = 0.42, POT_MOUTH = 0.205, POT_SMALL = 1.5;
  const FOOT_L = [-2.2, -1.05];             // the bow's left foot, in the field beyond the wall (the wall hides it)
  const FOOT_R = [2.3, 0.12];               // its right foot, 0.35 to the pot's right on the picture and a little behind it
  const FOOT_SMALL = 0.2;                   // on the small page (its pot 1.5 times as large) the right foot this much further right, so its middle stays just off the pot as the camera drifts
  const FOOT_DRIFT = 0.04;                  // and this much further right at Camera drift 100 (none at 50 or under), so its middle stays off the pot at the drift's furthest swing too
  // The pot's lathe (radius, height; unscaled): up the outside from the foot, over the worn rim and down the inside.
  const POT_PROFILE = [[0.0, 0.05], [0.12, 0.055], [0.2, 0.08], [0.255, 0.13], [POT_R, 0.2], [0.268, 0.27], [0.24, 0.33], [0.215, 0.37], [0.212, 0.395], [0.226, 0.405], [0.232, POT_H - 0.006], [0.226, POT_H], [POT_MOUTH, POT_H - 0.004], [0.2, 0.39], [0.21, 0.3], [0.2, 0.15], [0.0, 0.1]];
  // The pot's outside radius at local height y (unscaled).
  function potSide(y) {
    if (y > 0.33) return 0.24 - (y - 0.33) * 0.4;
    if (y > 0.2) return POT_R - (y - 0.2) * 0.27;
    if (y > 0.08) return 0.2 + (y - 0.08) / 0.12 * (POT_R - 0.2);
    return 0.15;
  }

  // ── The shower ──
  const SLANT = 8 * RAD, RAIN_V = 5.5, RAIN_TOP = 3.0, RAIN_IN = 2.5;   // from the left, this fast, out of nothing between these heights
  const RAIN_N = { silence: 40, quiet: 150, loud: 500, squall: 1200, pool: 1600 };
  const STREAK = { len: 0.17, w: 0.006, a: 0.42, heavyW: 1.7, heavyA: 0.55 };
  const PATTER = [30, 80];                  // a beat's patter of heavier drops, by its loudness
  const SPLASH_POOL = 200, STEAM_POOL = 60, SPOOL = SPLASH_POOL + STEAM_POOL;
  const RF = 10, RX = 0, RY = 1, RZ = 2, RLAND = 3, RSP = 4, RLEN = 5, RW = 6, RAL = 7, RKIND = 8, RHIT = 9;   // a streak's numbers
  const VOICE_RAIN = 0, SQUALL = 1, PATTERED = 2;

  // ── The clover ──
  const MAXP = 1600, MAXHEADS = 110, LEAF = { big: 0.058, small: 0.104 }, SPACING = { big: 0.052, small: 0.1 };
  const PLANTS = { big: 1500, small: 500 }, HEADS = { big: 100, small: 34 };
  const KNOCK = [TAU * 4, 0.25];            // a plant on a damped spring: 4 Hz, damping ratio 0.25
  // After DOZE[0] seconds of quiet the leaflets fold over DOZE[1] (a wave from the strip's ends), to DOZE[2], breathing DOZE[3] at DOZE[4] Hz.
  const DOZE = [6, 4, 0.7, 0.05, 0.2];
  const IDLE_DOZE = 1;                     // with the mic off and Idle animation on, the clover starts to fold this long behind each light shower (a 9 s cycle leaves under 5 s of quiet)
  const WAKE = 0.6;                         // and open again over this long
  const FOLD_UP = 0.75;                     // a leaflet folds no faster than this a second (the doze's own wave is at most about 0.57), so nothing folds the clover at once
  const FOUR_LEAF = 1 / 300;                // the share of plants with four leaflets, hidden among the rest
  const LUCK = { big: 1.5, small: 2.2, rise: 0.12, riseSmall: 0.19 };   // the luck sprig: this much larger on each page, rising this far
  const GRID = { x0: -3.2, z0: -1.6, cell: 0.1, nx: 64, nz: 32 };

  // ── The coins ──
  const COIN_R = { big: 0.044, small: 0.066 }, HEAP_N = { big: 48, small: 22 }, HEAPMAX = 64, LOOSE = 200;
  const HOP = 1, SLIDE = 2, ROLL = 3, TOPPLE = 4, LIE = 5, SINK = 6;   // a loose coin's state

  // ── The bow and the light ──
  // The bow's strength: a ghost in silence (the owner's 0.1), about quiet in quiet talk, full when loud; its band's width (picture units
  // per world unit at the crown), wider when loud, on the small page, as a fogbow and vivid; the secondary sec as strong, W2 as wide as the
  // first, at R2 times the radius or further out where the band is wide, so that a darker band at least gap of the first's width lies between
  // them (on the small page, where a band 2.1 times as wide leaves no room for it below the rain's top, it is left out, and the dark band
  // with it).
  const BOW = { ghost: 0.1, quiet: 0.45, full: 1.0, width: 0.5, loudW: 1.15, smallW: 2.1, fogW: 1.4, vividW: 1.2, R2: 1.27, W2: 0.85, gap: 0.35, sec: 0.45 };
  // The bow's look: the veil's most alpha and how its alpha grows with the bow's strength; the tint's highest luminance (so every stop is
  // darker than a light page) and its colour (the stop's own hue, none at Rainbow saturation 0, all of it by tintChroma[0], tintChroma[1]
  // more at 100); the dark edge of the wash; the blending of the stops (lower is wider), at default and at saturation 100;
  // its glow (added light, over a dark page); how much fuller the tint is than the light; the ghost's veil, this share of the veil the
  // same strength would have in talk (so the ghost is fainter than the spike's 0.15 was, not only weaker: the veil's alpha grows as the square
  // root of the strength, which alone would draw a 0.1 ghost as visibly as the spike's 0.15), the share rising to the whole by quiet talk.
  const LOOK = { veilA: 0.55, veilPow: 0.5, streakA: 0.8, tintMax: [0.1, 0.22], tintChroma: [0.55, 0.15], edge: 0.55, blend: 0.5, blendVivid: 0.36, glow: 0.08, boost: 1.4, ghostVeil: 0.6 };
  const KEY = { silence: 0.55, loud: 1.6, squall: 0.4, sun: 2.0, up: 2, down: 0.6 };
  // The run: a swell of colour down the right leg in RUN[0] seconds, at most one each RUN[1]; RUN[2] its width along the bow, RUN[3] how
  // much brighter.
  const RUN = [0.45, 0.55, 0.07, 2.0];
  // The wall remembers: a stone wets at WET[0] a second under the loud shower's rain and dries at WET[1], so a minute of talk soaks it where
  // ten seconds left it damp (the brief's 0.15 and 0.03 soak it in ten seconds of talk); the squall soaks each stone as its front passes.
  const WET = [0.035, 0.01];
  const POOL_K = 0.25;                      // how much of the bow's colours pool on the coins at the knock

  // ── The thump ──
  const NONE = 0, SQUALLING = 1, DOWNPOUR = 2, SUNBREAK = 3, SPRING = 4, FOUND = 5, CLEARING = 6;
  const STAGE_NAMES = ['none', 'squall', 'downpour', 'sunbreak', 'spring', 'found', 'clearing'];
  const T = { FRONT: 0.6, DRAIN: 0.55, BREAK0: 1.4, BREAK1: 2.0, SPRING0: 1.8, SPRING1: 2.6, GLOW: 2.6, GLOW_IN: 0.3, SPILL0: 2.7, SPILL1: 5.0, SEC0: 2.9, SEC1: 3.6,
    LUCK0: 3.4, LUCK1: 4.0, PASS0: 3.0, PASS1: 7.0, CLEAR0: 7.0, CLEAR1: 9.0, ANSWER: 9.5 };
  const REST = 10;
  const ACCENT = [1.5, 6];                  // an accent at most once each this long, and at most this many for a set piece and its rest
  const MIC_REARM = 0.4;                    // a peak is heard only once the mic has been on this long since it last came on
  const SPILL = [0.8, 40, 1.4];             // coins spilled at the knock: Gold rate x 0.8 to 50 (40), then 1.4 more a point (110 at 100)
  const HOP_GAP = [0.7, 1 / 3];             // at most one hop each 0.7 s at Gold rate 50, three a second at 100

  // The bow's eight stops, outer to inner; the fogbow's; the rain; the sunbreak's warm band.
  const STOP_HEX = [0xe8402a, 0xf08a2a, 0xf5c23a, 0xb9d84a, 0x4cbf5a, 0x2fb0b8, 0x3a6fe0, 0x7a4cc8];
  const STOPS = STOP_HEX.map((h) => lin(hex(h)));
  const FOG = [[255, 236, 220], [248, 244, 238], [244, 244, 242], [240, 242, 242], [238, 242, 244], [234, 240, 246], [226, 234, 248], [222, 228, 250]].map(lin);
  const RAIN_C = lin(hex(0xb9c6cf)), RAIN_SILVER = lin([214, 220, 226]);
  const WARM_BAND = lin(hex(0xffd9a0));

  // ── The field, made from a seed ─────────────────────────────────────────────
  // Laid out for the 1920 page, unless `unlaid` (the scene lays it out once, for the page it finds itself on).
  function createField(seed, unlaid) {
    const f64 = (n) => new Float64Array(n);
    const fd = {
      seed, rand: 0, clock: 0, left: 0, n: 0, small: 0, laid: 0, aspect: ASPECTS[0],
      // the ear
      avg: f64(VOICES), spread: f64(VOICES), size: 0, gate: 0, voice: 0, talk: 0, hush: 0, tone: f64(VOICES), rows: f64(VOICES), z: f64(VOICES),
      sea: 0, lift: 0, trebleFloor: 0, sparkle: 0, kick: 0, pitch: 0.5, pitchFor: 0, sinceVoice: 99, clear: 0, voiceK: 0, leadK: 0, lead: 0, music: 0,
      floor: f64(12), excess: f64(12), loudest: 0, floorFor: 0,
      density: 50, sat: 0.6, gold: 50, drift: 1,
      // the bow and the light
      stopS: f64(VOICES), stopW: f64(VOICES), stopE: f64(VOICES + 1), crownH: CROWN.mid, crownWant: CROWN.mid,
      key: KEY.silence, keyWant: KEY.silence, warm: 0, warmWant: 0, bow: BOW.ghost, bowWant: BOW.ghost, bowW: 1, bowWWant: 1, sec: 0, secMusic: 0, secKnock: 0,
      rainWant: RAIN_N.silence, rainNow: RAIN_N.silence, idleShower: 0,
      // the wall
      stones: 0, stoneM: f64(16 * MAXSTONES), stoneDim: f64(3 * MAXSTONES), stoneSeed: f64(MAXSTONES), stoneKind: new Uint8Array(MAXSTONES), stoneLich: new Uint8Array(MAXSTONES),
      stoneU: f64(MAXSTONES), stoneP: f64(3 * MAXSTONES), wet: f64(MAXSTONES),
      // the pot and its coins
      potP: f64(3), potK: 1, heapN: 0, heapP: f64(3 * HEAPMAX), heapR: f64(9 * HEAPMAX), hidden: new Uint8Array(HEAPMAX),
      lcSt: new Uint8Array(LOOSE), lcT: f64(LOOSE), lcSlot: new Int32Array(LOOSE), lcP: f64(3 * LOOSE), lcA: f64(3 * LOOSE), lcB: f64(3 * LOOSE), lcDir: f64(2 * LOOSE),
      lcAng: f64(LOOSE), lcDur: f64(LOOSE), lcRoll: f64(LOOSE), lcSinkAt: f64(LOOSE), lcSpin: f64(LOOSE), lcTilt: f64(LOOSE), lcSide: f64(LOOSE),
      // the clover
      plants: 0, px: f64(MAXP), py: f64(MAXP), pz: f64(MAXP), yaw: f64(MAXP), ph: f64(MAXP), psize: f64(MAXP), pseed: f64(MAXP), pkind: new Uint8Array(MAXP), thr: f64(MAXP),
      pu: f64(MAXP), edgeA: f64(MAXP), grow: f64(MAXP), tx: f64(MAXP), tz: f64(MAXP), vx: f64(MAXP), vz: f64(MAXP), fold: f64(MAXP), tw: f64(MAXP), twAt: f64(MAXP),
      heads: 0, hdPlant: new Int32Array(MAXHEADS), hdThr: f64(MAXHEADS), hdDx: f64(MAXHEADS), hdDz: f64(MAXHEADS), hdGrow: f64(MAXHEADS), hdH: f64(MAXHEADS), hdR: f64(MAXHEADS),
      gStart: new Int32Array(GRID.nx * GRID.nz + 1), gList: new Int32Array(MAXP), luckC: new Int32Array(5),
      shown: 0, doze: 0, quiet: 20, beadAt: 2, wasIdle: 0,
      // the shower
      R: f64(RF * RAIN_N.pool), rn: 0, spA: f64(4 * SPOOL), spT: f64(4 * SPOOL), spL: f64(3 * SPOOL), spN: 0,
      dropped: 0, patters: 0, splashes: 0,
      // the set piece
      stage: NONE, thumpAt: -Infinity, restUntil: -Infinity, answer: 1, showers: 0, thumps: 0, accents: 0, accentsNow: 0, accentsHeld: 0, lastAccent: -Infinity,
      runAt: -Infinity, runs: 0, runHop: 0, hops: 0, lastHop: -Infinity, glintCoin: -1, glintAt: -10, turnAt: 3, turnCoin: -1, turnStart: -10, idleHopAt: 0,
      potGlow: 0, pool: 0, luck: -1, lucks: 0, luckK: 0, spilled: 0, spillWant: 0, coinsOut: 0, hopping: 0, footK: 0, draw: 1, full: 0, bowKnock: 0,
      front: 99, back: -99, sunFront: 99, sunAhead: 1, sunBand: 0, squallK: 0, showerL: -9, showerR: 9, sinkSet: 0, restarts: 0, resumes: 0,
    };
    if (!unlaid) lay(fd);
    return fd;
  }
  // The field laid again whole, as it was made (for the page it was last laid out for).
  function lay(fd) {
    fd.rand = (fd.seed * 2654435761) >>> 0; fd.clock = 0; fd.left = 0; fd.n = 0; fd.aspect = ASPECTS[0];
    fd.avg.fill(EAR0[0]); fd.spread.fill(EAR0[1]); fd.size = EAR0[2]; fd.gate = 0; fd.voice = 0; fd.talk = 0; fd.hush = 0; fd.tone.fill(0); fd.rows.fill(0); fd.z.fill(0);
    fd.sea = 0; fd.lift = 0; fd.trebleFloor = 0; fd.sparkle = 0; fd.kick = 0; fd.pitch = 0.5; fd.pitchFor = 0; fd.sinceVoice = 99; fd.clear = 0; fd.voiceK = 0; fd.leadK = 0; fd.lead = 0; fd.music = 0;
    fd.floor.fill(-1); fd.excess.fill(0); fd.loudest = 0; fd.floorFor = 0;
    fd.density = 50; fd.sat = 0.6; fd.gold = 50; fd.drift = 1;
    fd.stopS.fill(0.6); fd.stopW.fill(1); for (let i = 0; i <= VOICES; i++) fd.stopE[i] = i / VOICES;
    fd.crownH = CROWN.mid; fd.crownWant = CROWN.mid; fd.key = KEY.silence; fd.keyWant = KEY.silence; fd.warm = 0; fd.warmWant = 0;
    fd.bow = BOW.ghost; fd.bowWant = BOW.ghost; fd.bowW = 1; fd.bowWWant = 1; fd.sec = 0; fd.secMusic = 0; fd.secKnock = 0; fd.rainWant = RAIN_N.silence; fd.rainNow = RAIN_N.silence; fd.idleShower = 0;
    fd.rn = 0; fd.R.fill(0); fd.spA.fill(0); fd.spT.fill(0); fd.spL.fill(0); fd.spN = 0; fd.dropped = 0; fd.patters = 0; fd.splashes = 0;
    fd.stage = NONE; fd.thumpAt = -Infinity; fd.restUntil = -Infinity; fd.answer = 1; fd.showers = 0; fd.thumps = 0; fd.accents = 0; fd.accentsNow = 0; fd.accentsHeld = 0; fd.lastAccent = -Infinity;
    fd.runAt = -Infinity; fd.runs = 0; fd.runHop = 0; fd.hops = 0; fd.lastHop = -Infinity; fd.glintCoin = -1; fd.glintAt = -10; fd.turnAt = 3; fd.turnCoin = -1; fd.turnStart = -10; fd.idleHopAt = 0;
    fd.potGlow = 0; fd.pool = 0; fd.luck = -1; fd.lucks = 0; fd.luckK = 0; fd.spilled = 0; fd.spillWant = 0; fd.coinsOut = 0; fd.hopping = 0; fd.footK = 0; fd.draw = 1; fd.full = 0; fd.bowKnock = 0;
    fd.front = 99; fd.back = -99; fd.sunFront = 99; fd.sunAhead = 1; fd.sunBand = 0; fd.squallK = 0; fd.showerL = -9; fd.showerR = 9; fd.sinkSet = 0; fd.restarts = 0; fd.resumes = 0;
    fd.quiet = 20; fd.beadAt = 2; fd.doze = DOZE[2]; fd.wasIdle = 0;
    layOut(fd, fd.small);
  }
  // The field's own generator: 0 to 1, its state kept as a number in the field.
  function rand(fd) {
    fd.rand = (fd.rand + 0x6D2B79F5) >>> 0; let t = fd.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  // A look eased toward its setting, one step: put on it once within a ten-thousandth.
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);

  // ── Turns and matrices (3x3 by rows; three.js's 4x4 by columns) ─────────────
  // A matrix as three.js keeps one (by columns) into out at o: turned by R (3x3, by rows), scaled by sx, sy, sz, moved to (px, py, pz).
  function setMatrix(out, o, R, sx, sy, sz, px, py, pz) {
    out[o] = R[0] * sx; out[o + 1] = R[3] * sx; out[o + 2] = R[6] * sx; out[o + 3] = 0;
    out[o + 4] = R[1] * sy; out[o + 5] = R[4] * sy; out[o + 6] = R[7] * sy; out[o + 7] = 0;
    out[o + 8] = R[2] * sz; out[o + 9] = R[5] * sz; out[o + 10] = R[8] * sz; out[o + 11] = 0;
    out[o + 12] = px; out[o + 13] = py; out[o + 14] = pz; out[o + 15] = 1;
    return out;
  }
  // a times b (3x3, by rows), into out.
  function mul3(a, b, out) {
    const a0 = a[0], a1 = a[1], a2 = a[2], a3 = a[3], a4 = a[4], a5 = a[5], a6 = a[6], a7 = a[7], a8 = a[8];
    const b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3], b4 = b[4], b5 = b[5], b6 = b[6], b7 = b[7], b8 = b[8];
    out[0] = a0 * b0 + a1 * b3 + a2 * b6; out[1] = a0 * b1 + a1 * b4 + a2 * b7; out[2] = a0 * b2 + a1 * b5 + a2 * b8;
    out[3] = a3 * b0 + a4 * b3 + a5 * b6; out[4] = a3 * b1 + a4 * b4 + a5 * b7; out[5] = a3 * b2 + a4 * b5 + a5 * b8;
    out[6] = a6 * b0 + a7 * b3 + a8 * b6; out[7] = a6 * b1 + a7 * b4 + a8 * b7; out[8] = a6 * b2 + a7 * b5 + a8 * b8;
    return out;
  }
  // The turn (by rows) of `ang` about the unit axis (x, y, z), into R.
  function axisTurn(x, y, z, ang, R) {
    const c = Math.cos(ang), s = Math.sin(ang), k = 1 - c;
    R[0] = c + x * x * k; R[1] = x * y * k - z * s; R[2] = x * z * k + y * s;
    R[3] = y * x * k + z * s; R[4] = c + y * y * k; R[5] = y * z * k - x * s;
    R[6] = z * x * k - y * s; R[7] = z * y * k + x * s; R[8] = c + z * z * k;
    return R;
  }
  // The turn (by rows) of three.js's Euler angles (x, y, z) in its own order (XYZ), into R.
  function eulerTurn(x, y, z, R) {
    const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
    const ae = a * e, af = a * f, be = b * e, bf = b * f;
    R[0] = c * e; R[1] = -c * f; R[2] = d;
    R[3] = af + be * d; R[4] = ae - bf * d; R[5] = -b * c;
    R[6] = bf - ae * d; R[7] = be + af * d; R[8] = a * c;
    return R;
  }
  const RM = new Float64Array(9), RA = new Float64Array(9), RB = new Float64Array(9), RC = new Float64Array(9), P3 = new Float64Array(3), P2 = [0, 0];

  // ── Laying out the field ────────────────────────────────────────────────────
  // The wall's stones, the pot and its heap, and the clover for the page (the small one if `small`), as fixed by the seed; everything that
  // moves on them starts again.
  function layOut(fd, small) {
    small = small ? 1 : 0;
    const key2 = small ? 'small' : 'big', r = gen(fd.seed + (small ? 501 : 101));
    fd.small = small; fd.laid++;
    // ── the stones: in their courses, the cope stones on edge, the squat upright stone at the right end, the dark hearting behind ──
    let n = 0;
    const B = [WD[0], 0, WN[0], 0, 1, 0, WD[1], 0, WN[1]];   // the wall's own turn (by rows): along it, up, across it
    const put = (sMid, yMid, dMid, len, h, dep, kind, rot, lich) => {
      if (n >= MAXSTONES) return;
      wallAt(sMid, dMid, P2);
      const gy = groundY(P2[0], P2[1]);
      eulerTurn(rot[0], rot[1], rot[2], RA); mul3(B, RA, RM);
      setMatrix(fd.stoneM, 16 * n, RM, len, h, dep, P2[0], gy + yMid, P2[1]);
      fd.stoneDim[3 * n] = len; fd.stoneDim[3 * n + 1] = h; fd.stoneDim[3 * n + 2] = dep;
      fd.stoneSeed[n] = r(); fd.stoneKind[n] = kind; fd.stoneLich[n] = lich; fd.wet[n] = 0;
      fd.stoneU[n] = toU(P2[0], P2[1]); fd.stoneP[3 * n] = P2[0]; fd.stoneP[3 * n + 1] = gy + yMid; fd.stoneP[3 * n + 2] = P2[1];
      n++;
    };
    const courses = COURSES[key2], SL = STONE_LEN[key2], CT = COPE_T[key2];
    const endS = WLEN - (small ? 0.16 : 0.12);
    put(0.25 + (endS - 0.3) / 2, 0.2, 0, endS - 0.5, 0.34, thickAt(0.2) * 0.8, HEARTING, [0, 0, 0], 0);
    courses.forEach(([y0, y1], c) => {
      const ym = (y0 + y1) / 2, h = y1 - y0 - 0.012, dep = thickAt(ym);
      let sPos = 0.04 + c * (small ? 0.14 : 0.1);                  // the left end steps down: higher courses start further in
      sPos += (c % 2) * (SL[0] * 0.5) * r();
      while (sPos < endS - 0.1) {
        let len = SL[0] + (SL[1] - SL[0]) * r();
        if (sPos + len > endS - 0.02) len = endS - 0.02 - sPos;
        if (len < 0.08) break;
        const hh = h * (0.78 + 0.3 * r());
        put(sPos + len / 2, ym + (r() - 0.5) * 0.014 - (h - hh) * 0.3, (r() - 0.5) * 0.04, len - 0.01 - 0.012 * r(), hh, dep * (0.9 + 0.16 * r()), COURSED, [(r() - 0.5) * 0.1, (r() - 0.5) * 0.14, (r() - 0.5) * 0.16], r() < 0.3 ? 1 : 0);
        sPos += len;
      }
    });
    const yTop = courses[courses.length - 1][1];
    let sc = 0.04 + courses.length * (small ? 0.14 : 0.1) + 0.02;
    while (sc < endS - 0.05) {
      const t = CT[0] + (CT[1] - CT[0]) * r(), h = (WALL_H - yTop) * (0.86 + 0.26 * r());
      put(sc + t / 2, yTop + h / 2 - 0.005, (r() - 0.5) * 0.02, t, h, thickAt(yTop) * (1.0 + 0.1 * r()), COPE, [(r() - 0.5) * 0.08, (r() - 0.5) * 0.12, (r() - 0.5) * 0.24], 1);
      sc += t + 0.006;
    }
    put(WLEN - 0.1, 0.27, 0, small ? 0.26 : 0.22, 0.56, 0.42, COURSED, [0, 0.05, 0.02], 1);
    fd.stones = n;
    // ── the pot, sunk to its legs ──
    const potK = small ? POT_SMALL : 1;
    fd.potK = potK; fd.potP[0] = POT[0]; fd.potP[1] = groundY(POT[0], POT[1]) - 0.035 * potK; fd.potP[2] = POT[1];
    // ── the heap: coins on a low dome just over the rim (in the pot's own units) ──
    const cr = COIN_R[key2] / potK, hn = HEAP_N[key2], dome = 0.055;
    fd.heapN = 0;
    for (let i = 0; i < hn; i++) {
      const a = r() * TAU, rho = Math.sqrt(r()) * (POT_MOUTH - cr * 0.6);
      const x = Math.cos(a) * rho, z = Math.sin(a) * rho;
      const y = POT_H - 0.012 + dome * (1 - (rho / POT_MOUTH) * (rho / POT_MOUTH)) + 0.004 + r() * 0.01;
      const slope = Math.atan(2 * dome * rho / (POT_MOUTH * POT_MOUTH));
      eulerTurn(Math.sin(a) * slope + (r() - 0.5) * 0.6, r() * TAU, -Math.cos(a) * slope + (r() - 0.5) * 0.6, RM);
      fd.heapP[3 * i] = x; fd.heapP[3 * i + 1] = y; fd.heapP[3 * i + 2] = z;
      for (let q = 0; q < 9; q++) fd.heapR[9 * i + q] = RM[q];
      fd.hidden[i] = 0; fd.heapN++;
    }
    for (const arr of [fd.lcSt, fd.lcT, fd.lcSlot, fd.lcP, fd.lcA, fd.lcB, fd.lcDir, fd.lcAng, fd.lcDur, fd.lcRoll, fd.lcSinkAt, fd.lcSpin, fd.lcTilt, fd.lcSide]) arr.fill(0);
    fd.coinsOut = 0; fd.hopping = 0;
    // ── the clover ──
    layClover(fd, small, r);
  }
  // The clover for the page: the luck's sprigs just in front of the pot, the fringe along the wall's foot and round the pot (every
  // density), the carpet sampled over the strip where clover grows (thickest in the wall's lee and over the front), the wall's bottom
  // chinks (only when lush); each plant's threshold of Shamrock density, the clover heads, and the grid the rain looks plants up in.
  function layClover(fd, small, r) {
    const key2 = small ? 'small' : 'big', want = PLANTS[key2], sp = SPACING[key2], leaf = LEAF[key2], potK = small ? POT_SMALL : 1;
    const wallV = toV(WA[0], WA[1]);
    const cand = [], occ = new Map(), keyOf = (x, z) => Math.floor(x / sp) + ',' + Math.floor(z / sp);
    const free = (x, z) => { const cx = Math.floor(x / sp), cz = Math.floor(z / sp); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = occ.get((cx + i) + ',' + (cz + j)); if (l) for (const q of l) if (Math.hypot(q[0] - x, q[1] - z) < sp) return false; } return true; };
    const take = (x, z) => { const k2 = keyOf(x, z); if (!occ.has(k2)) occ.set(k2, []); occ.get(k2).push([x, z]); };
    const inWall = (x, z, pad) => { const sx = (x - WA[0]) * WD[0] + (z - WA[1]) * WD[1], d = (x - WA[0]) * WN[0] + (z - WA[1]) * WN[1]; return sx > -0.08 && sx < WLEN + 0.06 && Math.abs(d) < thickAt(0) / 2 + pad; };
    const inPot = (x, z, pad) => Math.hypot(x - POT[0], z - POT[1]) < POT_R * potK + pad;
    const push = (x, z, prio, kind, thr) => { cand.push({ x, z, prio, kind, thr }); take(x, z); };
    for (let i = 0; i < 5; i++) {
      const a = -0.95 + 0.38 * i, d = POT_R * potK + (small ? 0.14 : 0.09) + 0.03 * (i % 2);
      fd.luckC[i] = cand.length; push(POT[0] + Math.sin(a) * d, POT[1] + Math.cos(a) * d, 9, 2, 0);
    }
    const nf = small ? 10 : 16;
    for (let i = 0; i < nf; i++) {
      const sx = 0.3 + (WLEN - 0.6) * (i + 0.5) / nf + (r() - 0.5) * 0.1;
      wallAt(sx, thickAt(0) / 2 + 0.035 + r() * 0.03, P2);
      if (free(P2[0], P2[1])) push(P2[0], P2[1], 8, 0, 0);
    }
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.6; const x = POT[0] + Math.cos(a) * (POT_R * potK + 0.04), z = POT[1] + Math.sin(a) * (POT_R * potK + 0.04); if (free(x, z)) push(x, z, 8, 0, 0); }
    let tries = 0;
    while (cand.length < want && tries < want * 40) {
      tries++;
      const u = (r() * 2 - 1) * (SHALF[0] - 0.05), v = (r() * 2 - 1) * (SHALF[1] - 0.04);
      const al = alphaOf(u, v); if (al < 0.35) continue;
      fromUV(u, v, P2);
      if (inWall(P2[0], P2[1], 0.012) || inPot(P2[0], P2[1], 0.02)) continue;
      if (!free(P2[0], P2[1])) continue;
      const dv = v - wallV;
      let d = dv > 0.24 ? 1.0 : dv > -0.24 ? 0.95 : dv > -0.62 ? 0.85 : 0.22;
      if (v > -0.1 && Math.abs(u) < 2.5) d = Math.max(d, 0.95);
      d *= 0.55 + 0.45 * al;
      push(P2[0], P2[1], d + 0.25 * r(), 0, -1);
    }
    for (let i = 0; i < (small ? 6 : 14); i++) { wallAt(0.4 + (WLEN - 0.8) * r(), thickAt(0) / 2 - 0.01, P2); push(P2[0], P2[1], -1, 0, 88 + 10 * r()); }
    const sorted = cand.filter((c) => c.thr < 0).sort((a, b) => b.prio - a.prio);
    sorted.forEach((c, i) => { c.thr = 1 + 99 * (i / Math.max(1, sorted.length)) * (sorted.length / (want - 20)); });
    const np = Math.min(MAXP, cand.length);
    fd.plants = np;
    for (let i = 0; i < np; i++) {
      const c = cand[i], u = toU(c.x, c.z), v = toV(c.x, c.z);
      fd.px[i] = c.x; fd.pz[i] = c.z; fd.py[i] = groundUV(u, v) - 0.004; fd.pu[i] = u; fd.thr[i] = Math.min(100, c.thr);
      fd.yaw[i] = r() * TAU; fd.pseed[i] = r();
      fd.pkind[i] = c.kind === 2 ? 2 : 0;
      const big = c.kind === 2 ? (small ? LUCK.small : LUCK.big) : 1;
      fd.ph[i] = (0.035 + 0.05 * r()) * (small ? 1.5 : 1) * (c.kind === 2 ? 1.25 : 1);
      fd.psize[i] = leaf * (0.78 + 0.42 * r()) * big;
      fd.edgeA[i] = alphaOf(u, v);
      fd.grow[i] = fd.density >= fd.thr[i] ? 1 : 0; fd.tx[i] = fd.tz[i] = fd.vx[i] = fd.vz[i] = 0; fd.fold[i] = DOZE[2]; fd.tw[i] = 0; fd.twAt[i] = 0;
    }
    // the hidden four-leaf plants: one in each FOUR_LEAF of the carpet, taken in the order it grows in (so 2 at Shamrock density 50, 4 at 100)
    const carpet = [];
    for (let i = 0; i < np; i++) if (fd.pkind[i] === 0 && fd.thr[i] >= 1 && fd.thr[i] < 88) carpet.push(i);
    carpet.sort((a, b) => fd.thr[a] - fd.thr[b]);
    for (let q = Math.round(0.5 / FOUR_LEAF); q < carpet.length; q += Math.round(1 / FOUR_LEAF)) fd.pkind[carpet[q]] = 1;
    // the heads, by the carpet's plants: 40% of them by Shamrock density 50, the rest by 100
    const hn = HEADS[key2], order = [];
    for (let i = 0; i < np; i++) if (fd.pkind[i] === 0 && fd.thr[i] > 0.5 && fd.thr[i] < 60) order.push(i);
    fd.heads = 0;
    for (let j = 0; j < hn && order.length; j++) {
      const pick = order.splice(Math.floor(r() * order.length), 1)[0];
      fd.hdPlant[j] = pick; fd.hdThr[j] = j < hn * 0.4 ? 1 + 49 * j / (hn * 0.4) : 50 + 50 * (j - hn * 0.4) / (hn * 0.6);
      const a = r() * TAU; fd.hdDx[j] = Math.cos(a) * 0.02; fd.hdDz[j] = Math.sin(a) * 0.02; fd.hdGrow[j] = fd.density >= fd.hdThr[j] ? 1 : 0;
      fd.hdH[j] = fd.ph[pick] + (small ? 0.07 : 0.045); fd.hdR[j] = (small ? 0.034 : 0.019) * (0.85 + 0.3 * hash01(j, 77));
      fd.heads++;
    }
    // the grid the rain looks plants up in (each cell's plants, in a list)
    const nc = GRID.nx * GRID.nz, cellOf = (i) => { const gx = Math.floor((fd.px[i] - GRID.x0) / GRID.cell), gz = Math.floor((fd.pz[i] - GRID.z0) / GRID.cell); return gx < 0 || gz < 0 || gx >= GRID.nx || gz >= GRID.nz ? -1 : gz * GRID.nx + gx; };
    fd.gStart.fill(0);
    for (let i = 0; i < np; i++) { const c = cellOf(i); if (c >= 0) fd.gStart[c + 1]++; }
    for (let c = 0; c < nc; c++) fd.gStart[c + 1] += fd.gStart[c];
    const fill = new Int32Array(nc);
    for (let i = 0; i < np; i++) { const c = cellOf(i); if (c >= 0) fd.gList[fd.gStart[c] + fill[c]++] = i; }
    fd.shown = 0;
  }
  // The page the field is drawn on: laid out again if it is not the one it was laid out for.
  function fit(fd, small) {
    if ((small ? 1 : 0) !== fd.small) layOut(fd, small);
  }
  // The grown plant nearest (x, z) within `reach`, or -1.
  function plantNear(fd, x, z, reach) {
    const gx = Math.floor((x - GRID.x0) / GRID.cell), gz = Math.floor((z - GRID.z0) / GRID.cell);
    if (gx < 0 || gz < 0 || gx >= GRID.nx || gz >= GRID.nz) return -1;
    const c = gz * GRID.nx + gx;
    let best = -1, bd = reach;
    for (let k = fd.gStart[c]; k < fd.gStart[c + 1]; k++) { const i = fd.gList[k]; if (fd.grow[i] < 0.5) continue; const d = Math.hypot(fd.px[i] - x, fd.pz[i] - z); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  // ── The ear ─────────────────────────────────────────────────────────────────
  // One step of the voice's pitch and how clearly it is a voice: the pitch (pitchAbove's) followed while there is one (its first 0.1 s
  // weighed together), held through pauses, eased to the middle in a long silence; the kit's clearOf followed while the kit hears enough
  // to tell a pitch (`told`); with the mic off, the voice stops counting.
  function voiceStep(fd, how) {
    if (how.mic && how.pitch >= 0) {
      if (fd.pitchFor < PITCH_ONSET - 1e-9) { fd.pitch = (fd.pitch * fd.pitchFor + how.pitch * STEP) / (fd.pitchFor + STEP); fd.pitchFor += STEP; }
      else fd.pitch = follow(fd.pitch, how.pitch, PITCH_RATE, PITCH_RATE);
      fd.sinceVoice = 0;
    } else fd.sinceVoice += STEP;
    if (fd.sinceVoice > PITCH_REST[0]) fd.pitch = toward(fd.pitch, CROWN.at, 1 - Math.exp(-PITCH_REST[1] * STEP));
    if (how.mic && (how.told === undefined ? how.pitch >= 0 : how.told)) fd.clear = follow(fd.clear, how.clear, CLEAR_RATE[0], CLEAR_RATE[1]);
    else if (!how.mic) fd.clear = settle(follow(fd.clear, 0, CLEAR_RATE[1], CLEAR_RATE[1]));
    fd.voiceK = sstep(EVEN[0], EVEN[1], fd.clear);
    fd.leadK = fd.pitchFor > 0 ? fd.voiceK : 0;
  }
  // The lead stop for a pitch (0 to 1): 0 red to 7 violet, between stops as the pitch says.
  function leadOf(pitch) { return clamp(LEAD[0] * pitch - LEAD[1], 0, VOICES - 1); }
  // The crown's height over the turf for a pitch (0 to 1).
  function crownOf(pitch) { return clamp(CROWN.mid + CROWN.slope * (pitch - CROWN.at), CROWN.low, CROWN.high); }
  // Valentine's pitchAbove, the floor kept in the field (see valentine.js): 0 to 1, or -1 with none to read.
  function pitchAbove(fd, bands, gain, dt, clear) {
    if (!bands || bands.length < 12) return -1;
    const over = Math.pow(10, HEAR[1] / 10), t = dt > 0 ? dt : 0, voice = clear >= EVEN[1];
    let top = 0, weight = 0, any = 0;
    for (let b = 0; b < 12; b++) if (bands[b] > any) any = bands[b];
    const settling = !voice && any > 0 && fd.floorFor < FLOOR_HOLD[1];
    if (settling) fd.floorFor += t;
    for (let b = 0; b < 12; b++) {
      const v = bands[b];
      if (settling || fd.floor[b] < 0 || v < fd.floor[b]) fd.floor[b] = v;
      const e = Math.pow(10, v * BYTE_DB / 10) - over * Math.pow(10, fd.floor[b] * BYTE_DB / 10), c = e > 1 ? 10 * Math.log10(e) / BYTE_DB : 0;
      fd.excess[b] = c; weight += (c / 255) * (c / 255); if (c > top) top = c;
    }
    fd.loudest = Math.max(top, fd.loudest - HEAR[4] * t);
    const read = weight * gain * gain > HEAR_LEAST && top >= fd.loudest - HEAR[3];
    for (let b = 0; b < 12; b++) {
      if (read && voice && fd.excess[b] > 0 && fd.excess[b] >= top - FLOOR_HOLD[0]) continue;
      fd.floor[b] = Math.min(bands[b], fd.floor[b] + HEAR[0] * t);
    }
    if (!read) return -1;
    let sum = 0, moment = 0;
    for (let b = 0; b < 12; b++) if (fd.excess[b] > 0) { const w = Math.pow(10, HEAR[2] * (fd.excess[b] - top) * BYTE_DB / 10); sum += w; moment += b * w; }
    return clamp((moment / sum - HEAR[5]) / HEAR[6], 0, 1);
  }
  // One step of the ear: each run's z, the voice's shape and colour, and each run's row. The voice's colour counts only for a voice.
  function hear(fd, how) {
    const voiced = how.mic && how.level > NORM[3], clear = how.mic && how.level > GATE[0] ? 1 : 0;
    fd.gate += (clear - fd.gate) * (1 - Math.exp(-(clear ? GATE[1] : GATE[2]) * STEP));
    if (!clear) fd.gate = settle(fd.gate);
    fd.voice += (clear - fd.voice) * (1 - Math.exp(-(clear ? VOICE_RATE[0] : VOICE_RATE[1]) * STEP));
    if (!clear) fd.voice = settle(fd.voice);
    fd.hush = clear ? 0 : fd.hush + STEP;
    if (clear || fd.hush > TALK[0]) fd.talk = settle(follow(fd.talk, clear, VOICE_RATE[0], TALK[1]));
    const ka = 1 - Math.exp(-NORM[0] * STEP), ks = 1 - Math.exp(-NORM[1] * STEP);
    let mean = 0, avgMean = 0;
    for (let b = 0; b < VOICES; b++) {
      const x = how.bands[b];
      if (voiced) { fd.avg[b] += (x - fd.avg[b]) * ka; const d = x - fd.avg[b]; fd.spread[b] += (d * d - fd.spread[b]) * ks; }
      fd.z[b] = (x - fd.avg[b]) / Math.sqrt(fd.spread[b] + NORM[2]);
      mean += fd.z[b] / VOICES; avgMean += fd.avg[b] / VOICES;
    }
    let sq = 0;
    for (let b = 0; b < VOICES; b++) sq += (fd.z[b] - mean) * (fd.z[b] - mean) / VOICES;
    if (voiced) fd.size += (Math.sqrt(sq) - fd.size) * (1 - Math.exp(-SHAPE[0] * STEP));
    for (let b = 0; b < VOICES; b++) {
      fd.tone[b] = (fd.avg[b] - avgMean) / Math.max(avgMean, TONE[1]);
      const want = how.mic ? clamp(fd.voice * TONE[0] * fd.voiceK * fd.tone[b] + fd.gate * (fd.z[b] - mean) / Math.max(fd.size, SHAPE[1]) * SHAPE[2], SHAPE[3], SHAPE[4]) : 0;
      fd.rows[b] += (want - fd.rows[b]) * (1 - Math.exp(-(want > fd.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) fd.rows[b] = settle(fd.rows[b]);
    }
  }
  // The look follows the settings, one step: Shamrock density and Gold rate as they are (the plants grow in and out), Rainbow
  // saturation at LOOK_RATE, Camera drift slowly.
  function looks(fd, how) {
    fd.density = clamp(how.density, 0, 100);
    fd.gold = clamp(how.gold, 0, 100);
    fd.sat = toward(fd.sat, clamp(how.sat, 0, 1), 1 - Math.exp(-LOOK_RATE * STEP));
    fd.drift = toward(fd.drift, how.drift, 1 - Math.exp(-DRIFT_RATE * STEP));
  }
  // The look put on the settings as they are (when the scene starts), the plants grown in at once.
  function snapLooks(fd, how) {
    fd.density = clamp(how.density, 0, 100); fd.gold = clamp(how.gold, 0, 100); fd.sat = clamp(how.sat, 0, 1); fd.drift = how.drift;
    for (let i = 0; i < fd.plants; i++) fd.grow[i] = fd.density >= fd.thr[i] ? 1 : 0;
    for (let j = 0; j < fd.heads; j++) fd.hdGrow[j] = fd.density >= fd.hdThr[j] ? 1 : 0;
  }

  // ── The voice's bow, sun and shower (what the set piece eases back to) ─────
  // One step: the level, the syllables and the sibilants followed; each stop's strength and share of the band from its row (music evens
  // them and lights the ends with the kick and the cymbals; with Idle animation a slow wave runs through them); the crown's height from the
  // pitch; the sun, the bow's strength and width from the level; the shower from the syllables.
  function lookStep(fd, how) {
    const mic = how.mic, idle = !mic && how.idle, t = fd.clock;
    fd.sea = settle(follow(fd.sea, mic ? how.level : idle ? IDLE_SEA[0] * fd.idleShower : 0, SEA_RATE[0], SEA_RATE[1]));
    fd.lift = settle(follow(fd.lift, mic ? how.flame : idle ? IDLE_SEA[1] * fd.idleShower : 0, LIFT_RATE[0], LIFT_RATE[1]));
    fd.trebleFloor = follow(fd.trebleFloor, mic ? how.treble : 0, FLOOR_RATE[0], FLOOR_RATE[1]);
    const tre = mic ? clamp((how.treble - fd.trebleFloor) * TREBLE, 0, 1) : 0;
    fd.sparkle = settle(follow(fd.sparkle, tre, SPARKLE_RATE[0], SPARKLE_RATE[1]));
    fd.kick = mic ? how.kick || 0 : 0;
    const music = mic ? (1 - fd.voiceK) * sstep(0.06, 0.25, fd.sea) : 0;
    fd.music = music;
    const L = leadOf(fd.pitch);
    fd.lead = L;
    let wsum = 0;
    for (let i = 0; i < VOICES; i++) {
      let st, w;
      if (mic) {
        st = clamp(STOP[0] + STOP[1] * fd.rows[i], STOP[3], STOP[4]); w = clamp(1 + STOP[2] * fd.rows[i], STOP[5], STOP[6]);
        const lead = fd.leadK * Math.exp(-Math.pow((i - L) / LEAD[2], 2));
        st = Math.min(1.25, st * (1 + LEAD[3] * lead)); w *= 1 + LEAD[3] * lead;
        st = mix(st, 0.72, music * 0.6);
        if (i <= 1) st += music * 0.55 * fd.kick * (i === 0 ? 1 : 0.6);
        if (i >= 6) st += music * 0.6 * fd.sparkle * (i === 7 ? 1 : 0.7);
        w = mix(w, 1, music * 0.7);
      } else if (idle) {
        const ph = ((t / 6 - i / 8) % 1 + 1) % 1;
        st = 0.38 + 0.62 * Math.exp(-Math.pow((ph - 0.5) / 0.12, 2)); w = 1;
      } else { st = 0.6; w = 1; }
      fd.stopS[i] = follow(fd.stopS[i], st, STOP_RATE[0], STOP_RATE[1]);
      fd.stopW[i] = follow(fd.stopW[i], w, STOP_RATE[0], STOP_RATE[1]);
      wsum += fd.stopW[i];
    }
    fd.stopE[0] = 0; for (let i = 0; i < VOICES; i++) fd.stopE[i + 1] = fd.stopE[i] + fd.stopW[i] / wsum;
    fd.stopE[VOICES] = 1;
    fd.crownWant = mic ? mix(CROWN.mid, crownOf(fd.pitch), fd.voiceK) : idle ? CROWN.mid : fd.crownWant;
    const lv = mic ? fd.sea : idle ? IDLE_SEA[0] * fd.idleShower : 0;
    fd.keyWant = KEY.silence + (KEY.loud - KEY.silence) * sstep(0.05, 0.85, lv);
    fd.warmWant = sstep(0.3, 0.9, lv);
    fd.bowWant = BOW.ghost + (BOW.full - BOW.ghost) * Math.pow(clamp((lv - HUSH) / (0.82 - HUSH), 0, 1), 0.95);
    fd.bowWWant = 1 + (BOW.loudW - 1) * sstep(0.5, 0.9, lv);
    fd.secMusic = music * BOW.sec;
    const b = mic ? Math.max(how.burst || 0, 0.5 * fd.sea) : idle ? 0.55 * fd.idleShower : 0;
    fd.rainWant = RAIN_N.silence + (RAIN_N.loud - RAIN_N.silence) * Math.pow(clamp(b, 0, 1), 1.35);
  }

  // ── The rain ────────────────────────────────────────────────────────────────
  // A streak of a kind over the strip (between uMin and uMax along it), from up to yExtra above the cloud's base: where it lands (on the
  // turf, the coping or in the pot), how fast and long and wide and strong it is. -1 if the pool is full.
  function spawnStreak(fd, kind, uMin, uMax, yExtra) {
    if (fd.rn >= RAIN_N.pool) { fd.dropped++; return -1; }
    let u = 0, v = 0, tries = 0;
    do { u = uMin + (uMax - uMin) * rand(fd); v = (rand(fd) * 2 - 1) * (SHALF[1] - 0.05); tries++; } while (alphaOf(u, v) < 0.25 + 0.5 * rand(fd) && tries < 8);
    fromUV(u, v, P2);
    let land = groundUV(u, v), hit = 0;
    const sx = (P2[0] - WA[0]) * WD[0] + (P2[1] - WA[1]) * WD[1], d = (P2[0] - WA[0]) * WN[0] + (P2[1] - WA[1]) * WN[1];
    if (sx > 0.3 && sx < WLEN && Math.abs(d) < thickAt(WALL_H) / 2 + 0.02) { land = groundY(P2[0], P2[1]) + WALL_H; hit = 1; }
    else if (Math.hypot(P2[0] - POT[0], P2[1] - POT[1]) < POT_MOUTH * fd.potK) { land += POT_H * fd.potK + 0.03; hit = 2; }
    const sp = kind === SQUALL ? 1.4 : kind >= PATTERED ? 1.15 : 1;
    const y0 = RAIN_TOP + 0.05 + (yExtra || 0) * rand(fd);
    const vy = Math.cos(SLANT), vx = Math.sin(SLANT);
    const o = fd.rn * RF, R = fd.R; fd.rn++;
    R[o + RX] = P2[0] - vx / vy * (y0 - land); R[o + RY] = y0; R[o + RZ] = P2[1]; R[o + RLAND] = land; R[o + RSP] = sp * (0.92 + 0.16 * rand(fd));
    R[o + RLEN] = STREAK.len * sp * (0.8 + 0.4 * rand(fd)); R[o + RW] = STREAK.w * (kind >= PATTERED ? STREAK.heavyW : 1);
    R[o + RAL] = (kind >= PATTERED ? STREAK.heavyA : STREAK.a) * (0.75 + 0.35 * rand(fd)); R[o + RKIND] = kind; R[o + RHIT] = hit;
    return fd.rn - 1;
  }
  // A streak gone, made again at once at the cloud's base in place j (its kind's band of the strip).
  function respawnAt(fd, j, kind) {
    const keep = fd.rn; fd.rn = j;
    spawnStreak(fd, kind, kind === SQUALL ? Math.max(-SHALF[0], fd.back) : -SHALF[0], kind === SQUALL ? Math.min(SHALF[0], fd.front) : SHALF[0], 0.15);
    fd.rn = keep;
  }
  // One step of the rain: as many of the voice's streaks as the syllables ask (a third on the small page), the squall's between its back
  // and front edges; each falls; one that lands knocks a plant, throws a crown off the coping or splashes; one whose tail is down is gone
  // (made again at the cloud's base while it is wanted). The living are kept in order at the front of the pool.
  function rainStep(fd) {
    const set = fd.stage !== NONE, R = fd.R, k3 = fd.small ? 1 / 3 : 1;
    const vy = Math.cos(SLANT) * RAIN_V, vx = Math.sin(SLANT) * RAIN_V;
    let nVoice = 0, nSquall = 0;
    for (let i = 0; i < fd.rn; i++) { const k = R[i * RF + RKIND]; if (k === VOICE_RAIN) nVoice++; else if (k === SQUALL) nSquall++; }
    const voiceWant = (set ? RAIN_N.silence + (fd.rainWant - RAIN_N.silence) * fd.answer : fd.rainWant) * k3;
    const squallWant = fd.squallK * (RAIN_N.squall - RAIN_N.silence) * k3;
    fd.rainNow = voiceWant;
    const gapV = voiceWant - nVoice, addV = gapV > 0 ? Math.min(Math.ceil(gapV), Math.max(2, Math.ceil(gapV * 0.12))) : 0;
    for (let q = 0; q < addV; q++) spawnStreak(fd, VOICE_RAIN, -SHALF[0], SHALF[0], 0.6);
    if (set) {
      const addS = Math.min(80, Math.max(0, Math.round(squallWant - nSquall)));
      const lo = Math.max(-SHALF[0], fd.back), hi = Math.min(SHALF[0], fd.front);
      if (hi > lo) for (let q = 0; q < addS; q++) spawnStreak(fd, SQUALL, lo, hi, 0.5);
    }
    let w = 0;
    for (let i = 0; i < fd.rn; i++) {
      const o = i * RF, sp = R[o + RSP];
      R[o + RX] += vx * sp * STEP; R[o + RY] -= vy * sp * STEP;
      if (R[o + RY] <= R[o + RLAND] && R[o + RHIT] >= 0) land(fd, o);
      if (R[o + RY] + R[o + RLEN] * Math.cos(SLANT) <= R[o + RLAND]) {
        const k = R[o + RKIND];
        if (k === VOICE_RAIN && nVoice <= voiceWant + 0.5) { R.copyWithin(w * RF, o, o + RF); respawnAt(fd, w, VOICE_RAIN); w++; continue; }
        if (k === SQUALL && nSquall <= squallWant + 0.5 && fd.front > fd.back + 0.2) { R.copyWithin(w * RF, o, o + RF); respawnAt(fd, w, SQUALL); w++; continue; }
        if (k === VOICE_RAIN) nVoice--; else if (k === SQUALL) nSquall--;
        continue;
      }
      if (w !== i) R.copyWithin(w * RF, o, o + RF);
      w++;
    }
    fd.rn = w;
  }
  // A streak lands: on a plant (its spring is knocked), on the coping (a splash crown), in the pot, on the turf (a small splash, most
  // often where there is little clover).
  function land(fd, o) {
    const R = fd.R, x = R[o + RX], z = R[o + RZ], heavy = R[o + RKIND] >= PATTERED, hit = R[o + RHIT];
    R[o + RHIT] = -1;
    if (hit === 1) { if (rand(fd) < 0.85) splash(fd, x, R[o + RLAND], z, heavy ? 1.3 : 1); return; }
    if (hit === 2) { if (rand(fd) < 0.3) splash(fd, x, R[o + RLAND], z, 0.8); return; }
    const p = plantNear(fd, x, z, fd.small ? 0.1 : 0.065);
    if (p >= 0) {
      const imp = (heavy ? 2.4 : 1.0) * (0.6 + 0.8 * rand(fd)), a = rand(fd) * TAU;
      fd.vx[p] += Math.cos(a) * imp; fd.vz[p] += Math.sin(a) * imp;
    } else if (rand(fd) < (fd.density < 20 ? 0.5 : 0.12)) splash(fd, x, R[o + RLAND], z, heavy ? 0.9 : 0.6);
  }
  // A splash crown at (x, y, z), k its size.
  function splash(fd, x, y, z, k) {
    if (fd.spN >= SPLASH_POOL) { fd.dropped++; return; }
    const i = fd.spN++;
    fd.spA[4 * i] = x; fd.spA[4 * i + 1] = y; fd.spA[4 * i + 2] = z; fd.spA[4 * i + 3] = 0.05 * k * (fd.small ? 1.8 : 1);
    fd.spT[4 * i] = 0; fd.spT[4 * i + 1] = 0; fd.spT[4 * i + 2] = 0.55; fd.spT[4 * i + 3] = rand(fd);
    fd.spL[3 * i] = 0.2 + 0.06 * rand(fd); fd.spL[3 * i + 1] = 0; fd.spL[3 * i + 2] = 0;
    fd.splashes++;
  }
  // A wisp of steam off the coping at (x, y, z), in the steam's end of the pool.
  function steam(fd, x, y, z) {
    let i = -1;
    for (let j = SPLASH_POOL; j < SPOOL; j++) if (fd.spA[4 * j + 3] <= 0) { i = j; break; }
    if (i < 0) return;
    fd.spA[4 * i] = x; fd.spA[4 * i + 1] = y; fd.spA[4 * i + 2] = z; fd.spA[4 * i + 3] = 0.05 * (fd.small ? 1.6 : 1);
    fd.spT[4 * i] = 0; fd.spT[4 * i + 1] = 1; fd.spT[4 * i + 2] = 0; fd.spT[4 * i + 3] = rand(fd);
    fd.spL[3 * i] = 1.8 + 0.8 * rand(fd); fd.spL[3 * i + 1] = 0; fd.spL[3 * i + 2] = 1;
  }
  // One step of the splashes (grow and fade over their short life, kept at the front of the pool) and the steam (rising and drifting).
  function softStep(fd) {
    const A = fd.spA, Tt = fd.spT, L = fd.spL;
    let w = 0;
    for (let i = 0; i < fd.spN; i++) {
      const life = L[3 * i]; L[3 * i + 1] += STEP; const f = L[3 * i + 1] / life;
      if (f >= 1) continue;
      if (w !== i) { for (let c = 0; c < 4; c++) { A[4 * w + c] = A[4 * i + c]; Tt[4 * w + c] = Tt[4 * i + c]; } for (let c = 0; c < 3; c++) L[3 * w + c] = L[3 * i + c]; }
      Tt[4 * w] = ease(f / 0.6); Tt[4 * w + 2] = 0.6 * (1 - sstep(0.45, 1, f));
      w++;
    }
    for (let i = w; i < fd.spN; i++) A[4 * i + 3] = 0;
    fd.spN = w;
    for (let j = SPLASH_POOL; j < SPOOL; j++) {
      if (A[4 * j + 3] <= 0) continue;
      L[3 * j + 1] += STEP; const f = L[3 * j + 1] / L[3 * j];
      if (f >= 1) { A[4 * j + 3] = 0; continue; }
      A[4 * j + 1] += 0.16 * STEP; A[4 * j] += 0.03 * STEP; A[4 * j + 3] += 0.03 * STEP;
      Tt[4 * j] = f; Tt[4 * j + 2] = 0.13 * sstep(0, 0.2, f) * (1 - sstep(0.5, 1, f));
    }
  }
  // A patter: n heavier drops between uFrom and uTo along the strip.
  function patter(fd, n, uFrom, uTo) {
    for (let q = 0; q < n; q++) spawnStreak(fd, PATTERED, uFrom, uTo, 0.35);
    fd.patters++;
  }

  // ── The clover ──────────────────────────────────────────────────────────────
  // One step: each plant grown in or out as Shamrock density says (the luck's sprig while it is the luck), knocked on its spring, waking
  // while you talk and dozing after DOZE[0] s of quiet (a wave from the strip's ends; with the mic off and Idle animation on after
  // IDLE_DOZE, the quiet already had carried across, so the switch folds nothing at once), the luck's sprig awake, no leaflet folding
  // faster than FOLD_UP; the treble twinkles the dew; in silence a bead drops now and then.
  function cloverStep(fd, how) {
    const t = fd.clock, k = 1 - Math.exp(-GROW_RATE * STEP), w0 = KNOCK[0], zeta = KNOCK[1];
    const mic = how.mic, idle = !mic && how.idle;
    if ((idle ? 1 : 0) !== fd.wasIdle) { fd.quiet += (idle ? -1 : 1) * (DOZE[0] - IDLE_DOZE); fd.wasIdle = idle ? 1 : 0; }
    const talking = mic ? how.slow > HUSH || fd.talk > 0.35 : idle ? fd.idleShower > 0.4 : false;
    if (talking) fd.quiet = 0; else fd.quiet += STEP;
    const shiver = fd.stage !== NONE ? fd.squallK * 0.9 : sstep(0.6, 1, fd.sea) * 0.5;
    let shown = 0, foldSum = 0;
    for (let i = 0; i < fd.plants; i++) {
      const on = fd.density >= fd.thr[i] || (fd.pkind[i] === 2 && fd.luck === i) ? 1 : 0;
      fd.grow[i] += (on - fd.grow[i]) * k; if (Math.abs(on - fd.grow[i]) < 1e-3) fd.grow[i] = on;
      if (fd.grow[i] <= 0) continue;
      shown++;
      fd.vx[i] += (-w0 * w0 * fd.tx[i] - 2 * zeta * w0 * fd.vx[i]) * STEP; fd.tx[i] += fd.vx[i] * STEP;
      fd.vz[i] += (-w0 * w0 * fd.tz[i] - 2 * zeta * w0 * fd.vz[i]) * STEP; fd.tz[i] += fd.vz[i] * STEP;
      if (shiver > 0 && rand(fd) < 0.08) { fd.vx[i] += (rand(fd) - 0.5) * 3 * shiver; fd.vz[i] += (rand(fd) - 0.5) * 3 * shiver; }
      const delay = (1 - Math.abs(fd.pu[i]) / SHALF[0]) * (DOZE[1] * 0.5);
      const fw = DOZE[2] * sstep(0, DOZE[1] * 0.5, fd.quiet - (idle ? IDLE_DOZE : DOZE[0]) - delay);
      let ft = fw > 0 ? fw + DOZE[3] * sstep(0.5, 0.7, fw) * Math.sin(TAU * DOZE[4] * t + fd.pu[i] * 0.9) : 0;
      if (fd.pkind[i] === 2 && fd.luck === i) ft = 0;
      fd.fold[i] = ft > fd.fold[i] ? Math.min(ft, fd.fold[i] + FOLD_UP * STEP) : follow(fd.fold[i], ft, 3 / WAKE, 3 / WAKE);
      foldSum += fd.fold[i];
      fd.tw[i] = settle(fd.tw[i] * Math.exp(-STEP / 0.12));
    }
    if (fd.sparkle > 0.2) {
      for (let q = 0; q < 6; q++) { const i = Math.floor(rand(fd) * fd.plants); if (fd.grow[i] > 0.5 && t - fd.twAt[i] > 0.6 && rand(fd) < fd.sparkle) { fd.tw[i] = 1; fd.twAt[i] = t; } }
    }
    if (t >= fd.beadAt) {
      fd.beadAt = t + 1.6 + 0.8 * rand(fd);
      // off a plant that has grown (a few tries: at Shamrock density 0 most have not)
      for (let q = 0; q < 8; q++) { const i = Math.floor(rand(fd) * fd.plants); if (fd.grow[i] > 0.5 && t - fd.twAt[i] > 0.6) { fd.tw[i] = 0.8; fd.twAt[i] = t; fd.vx[i] += 0.8; break; } }
    }
    fd.shown = shown; fd.doze = foldSum / Math.max(1, shown);
    for (let j = 0; j < fd.heads; j++) { const on = fd.density >= fd.hdThr[j] ? 1 : 0; fd.hdGrow[j] += (on - fd.hdGrow[j]) * k; if (Math.abs(on - fd.hdGrow[j]) < 1e-3) fd.hdGrow[j] = on; }
  }

  // ── The wall remembers ──────────────────────────────────────────────────────
  // Each stone wets under the rain on it (WET[0] a second at the loud shower's rain, the squall's while its front is past it) and dries at
  // WET[1] a second.
  function wallStep(fd) {
    const voiceRain = fd.rainNow / ((fd.small ? 1 / 3 : 1) * RAIN_N.loud);
    for (let i = 0; i < fd.stones; i++) {
      if (fd.stoneKind[i] === HEARTING) continue;
      const u = fd.stoneU[i];
      let r = voiceRain;
      if (fd.stage !== NONE) r += fd.squallK * (RAIN_N.squall / RAIN_N.loud) * (u < fd.front && u > fd.back ? 1 : 0);
      fd.wet[i] = clamp(fd.wet[i] + (WET[0] * Math.min(r, 2.5) - WET[1]) * STEP, 0, 1);
    }
  }

  // ── The coins ───────────────────────────────────────────────────────────────
  // A coin hops from the heap (from `fromSlot`, or any): up and back into its place, turning over; `big` for a run's hop.
  function hop(fd, fromSlot, big) {
    let j = -1; for (let q = 0; q < LOOSE; q++) if (fd.lcSt[q] === 0) { j = q; break; }
    if (j < 0 || fd.heapN === 0) return false;
    const slot = fromSlot >= 0 ? fromSlot : Math.floor(rand(fd) * fd.heapN);
    if (fd.hidden[slot]) return false;
    fd.hidden[slot] = 1;
    fd.lcSt[j] = HOP; fd.lcT[j] = 0; fd.lcSlot[j] = slot; fd.lcDur[j] = 0.5 + 0.1 * rand(fd);
    fd.lcA[3 * j] = (rand(fd) - 0.5) * 0.06; fd.lcA[3 * j + 2] = (rand(fd) - 0.5) * 0.06; fd.lcA[3 * j + 1] = (big ? 0.22 : 0.15) + 0.06 * rand(fd);
    fd.lcSpin[j] = Math.PI * (rand(fd) < 0.5 ? -1 : 1);
    fd.hops++;
    return true;
  }
  // A coin spills over the rim toward the front or a side, slides down the pot's side, rolls a little on edge, topples and lies (on the
  // small page, where the pot is larger and nearer the canvas's foot, not so far from it).
  function spill(fd) {
    let j = -1; for (let q = 0; q < LOOSE; q++) if (fd.lcSt[q] === 0) { j = q; break; }
    if (j < 0) { fd.dropped++; fd.spilled++; return; }
    const potK = fd.potK, P = fd.potP;
    const a = Math.PI / 2 + (rand(fd) - 0.5) * Math.PI * 1.5;
    fd.lcSt[j] = SLIDE; fd.lcT[j] = 0; fd.lcSlot[j] = -1; fd.lcDur[j] = 0.5 + 0.25 * rand(fd);
    const fz = fd.small ? 0.4 : 1, dl = Math.hypot(Math.cos(a), fz * Math.sin(a)), dx = Math.cos(a) / dl, dz = fz * Math.sin(a) / dl;   // on the small page more to the sides than to the front
    fd.lcDir[2 * j] = dx; fd.lcDir[2 * j + 1] = dz;
    const r0 = POT_MOUTH * potK * 0.9, rMin = (POT_R + 0.06) * potK;
    let r1 = rMin + (fd.small ? 0.1 : 0.22) * potK * rand(fd), roll = 0.04 + 0.1 * rand(fd);
    // where it comes to rest (where it lands and rolls to) is kept on the solid turf: drawn back toward the pot while the turf there is less
    // than 0.8 of itself (its feathered rim, the bare page past it); at the spill's nearest reach it is at least 0.85 on both pages
    const reach = r1 + roll;
    let fit = reach;
    while (fit > rMin + 1e-9 && alphaOf(toU(P[0] + dx * fit, P[2] + dz * fit), toV(P[0] + dx * fit, P[2] + dz * fit)) < 0.8) fit = Math.max(rMin, fit - 0.01);
    if (fit < reach) { const k = (fit - rMin) / (reach - rMin); r1 = rMin + (r1 - rMin) * k; roll *= k; }
    fd.lcP[3 * j] = P[0] + dx * r0; fd.lcP[3 * j + 1] = P[1] + (POT_H + 0.03) * potK; fd.lcP[3 * j + 2] = P[2] + dz * r0;
    fd.lcB[3 * j] = P[0] + dx * r1; fd.lcB[3 * j + 2] = P[2] + dz * r1; fd.lcB[3 * j + 1] = groundY(fd.lcB[3 * j], fd.lcB[3 * j + 2]);
    fd.lcRoll[j] = roll; fd.lcAng[j] = rand(fd) * TAU; fd.lcTilt[j] = rand(fd);
    fd.lcSide[j] = dx >= 0 ? 1 : -1;     // which way it lies: its face tilted toward the camera
    fd.lcSinkAt[j] = Infinity;
    fd.spilled++;
  }
  // One step of the loose coins through their states; in silence one heap coin turns slowly to catch the light every 3 to 5 s.
  function coinStep(fd) {
    const t = fd.clock;
    let out = 0, up = 0;
    for (let j = 0; j < LOOSE; j++) {
      const st = fd.lcSt[j]; if (!st) continue;
      fd.lcT[j] += STEP;
      if (st === HOP) { if (fd.lcT[j] >= fd.lcDur[j]) { fd.lcSt[j] = 0; fd.hidden[fd.lcSlot[j]] = 0; } else up++; continue; }
      out++;
      if (st === SLIDE && fd.lcT[j] >= fd.lcDur[j]) { fd.lcSt[j] = ROLL; fd.lcT[j] = 0; }
      else if (st === ROLL && fd.lcT[j] >= 0.6) { fd.lcSt[j] = TOPPLE; fd.lcT[j] = 0; }
      else if (st === TOPPLE && fd.lcT[j] >= 0.35) { fd.lcSt[j] = LIE; fd.lcT[j] = 0; }
      else if (st === LIE && t >= fd.lcSinkAt[j]) { fd.lcSt[j] = SINK; fd.lcT[j] = 0; }
      else if (st === SINK && fd.lcT[j] >= 1.2) { fd.lcSt[j] = 0; out--; }
    }
    fd.coinsOut = out; fd.hopping = up;
    if (t >= fd.turnAt && fd.heapN) { fd.turnAt = t + 3 + 2 * rand(fd); fd.turnCoin = Math.floor(rand(fd) * fd.heapN); fd.turnStart = t; }
  }
  // The rest of a coin's lean as it lies (radians, its face toward the camera), and its radius on this page.
  const restLean = (fd, j) => fd.lcSide[j] * (0.35 + 0.25 * fd.lcTilt[j]);
  const coinR = (fd) => (fd.small ? COIN_R.small : COIN_R.big);
  // Where loose coin j is and how it lies: its place into P (3) and its turn (by rows) into R.
  function coinPose(fd, j, P, R) {
    const st = fd.lcSt[j], t = fd.lcT[j], potK = fd.potK, cr = coinR(fd), pp = fd.potP;
    if (st === HOP) {
      const slot = fd.lcSlot[j], f = t / fd.lcDur[j];
      P[0] = pp[0] + fd.heapP[3 * slot] * potK + fd.lcA[3 * j] * Math.sin(Math.PI * f);
      P[1] = pp[1] + fd.heapP[3 * slot + 1] * potK + fd.lcA[3 * j + 1] * 4 * f * (1 - f) * potK;
      P[2] = pp[2] + fd.heapP[3 * slot + 2] * potK + fd.lcA[3 * j + 2] * Math.sin(Math.PI * f);
      for (let q = 0; q < 9; q++) RB[q] = fd.heapR[9 * slot + q];
      axisTurn(1, 0, 0, fd.lcSpin[j] * f * fd.lcDur[j], RA); mul3(RB, RA, R);
      return;
    }
    const dx = fd.lcDir[2 * j], dz = fd.lcDir[2 * j + 1], side = fd.lcSide[j];
    if (st === SLIDE) {
      const f = t / fd.lcDur[j], e = f * f;
      const y = mix(fd.lcP[3 * j + 1], fd.lcB[3 * j + 1] + cr, e);
      let rr = mix(POT_MOUTH * potK * 0.9, Math.hypot(fd.lcB[3 * j] - pp[0], fd.lcB[3 * j + 2] - pp[2]), e);
      const sideR = potSide((y - pp[1]) / potK) * potK + cr * 0.8; if (rr < sideR) rr = sideR;
      P[0] = pp[0] + dx * rr; P[1] = y; P[2] = pp[2] + dz * rr;
      const upK = sstep(0.55, 1, f);
      axisTurn(dx, 0, dz, side * (upK * Math.PI / 2 + (1 - upK) * 0.4), R);
      return;
    }
    const bx = fd.lcB[3 * j], bz = fd.lcB[3 * j + 2];
    const rollT = st === ROLL ? t : 0.6, d = fd.lcRoll[j] * (1 - Math.pow(1 - clamp(rollT / 0.6, 0, 1), 2));
    const x = bx + dx * d, z = bz + dz * d, gy = groundY(x, z);
    const lean = st === ROLL ? 0 : st === TOPPLE ? ease(t / 0.35) : 1;
    const sink = st === SINK ? ease(t / 1.2) : 0;
    const rest = restLean(fd, j), restY = gy + cr * Math.abs(Math.sin(rest)) * 0.7 + 0.006;
    P[0] = x; P[1] = mix(gy + cr, restY, lean) - sink * cr * 0.8; P[2] = z;
    axisTurn(dx, 0, dz, mix(side * Math.PI / 2, rest, lean), RA);
    axisTurn(0, 1, 0, d / cr * 0.5 + fd.lcAng[j], RC);
    mul3(RA, RC, R);
  }

  // ── The set piece ───────────────────────────────────────────────────────────
  // A peak (a thump): while the set piece is on, or until the voice has been answered again for REST, an accent; any other peak brings
  // the sun-shower. Says whether it brought it.
  function thump(fd) {
    fd.thumps++;
    if (fd.stage !== NONE || fd.clock < fd.restUntil) { accent(fd); return false; }
    shower(fd);
    return true;
  }
  // The sun-shower: the coins jolt, the squall comes in, and the luck is chosen (a different sprig of the five each time).
  function shower(fd) {
    fd.stage = SQUALLING; fd.thumpAt = fd.clock; fd.showers++; fd.accentsNow = 0; fd.spilled = 0; fd.sinkSet = 0; fd.bowKnock = fd.bow; fd.secKnock = fd.sec;
    const g = fd.gold;
    fd.spillWant = g <= 50 ? SPILL[0] * g : SPILL[1] + SPILL[2] * (g - 50);
    for (let q = 0; q < 6; q++) hop(fd, -1, false);
    fd.luck = fd.luckC[fd.lucks % fd.luckC.length]; fd.lucks++;
  }
  // thump()'s, for a peak while the set piece is on or in its rest: a short run down the right leg (a hop as Gold rate allows, a glint at
  // 0) and a spatter by the pot, at most one each ACCENT[0], ACCENT[1] for a set piece and its rest. It never makes the set piece longer.
  function accent(fd) {
    if (fd.clock - fd.lastAccent < ACCENT[0] || fd.accentsNow >= ACCENT[1]) { fd.accentsHeld++; return; }
    fd.lastAccent = fd.clock; fd.accentsNow++; fd.accents++;
    run(fd, true);
    const pu = toU(POT[0], POT[1]);
    patter(fd, fd.small ? 6 : 14, pu - 0.5, pu + 0.5);
  }
  // A run: a swell of colour down the bow's right leg in RUN[0] seconds, at most one each RUN[1]; at the foot, the gold stirs.
  function run(fd, accented) {
    if (fd.clock - fd.runAt < RUN[1]) return false;
    fd.runAt = fd.clock; fd.runs++; fd.runHop = accented ? 2 : 1;
    return true;
  }
  // A run reaching the foot: coins hop as Gold rate allows (at 0 one coin glints instead).
  function runStep(fd) {
    const t = fd.clock;
    if (!fd.runHop || (t - fd.runAt) / RUN[0] < 1) return;
    const g = fd.gold;
    let n = 0;
    if (g > 0) {
      if (g >= 99) n = 2 + (rand(fd) < 0.5 ? 1 : 0);
      else if (g >= 50) n = rand(fd) < 0.5 + 0.5 * (g - 50) / 50 ? (rand(fd) < 0.2 + 0.6 * (g - 50) / 50 ? 2 : 1) : 0;
      else n = rand(fd) < g / 100 ? 1 : 0;
    }
    const gap = mix(HOP_GAP[0], HOP_GAP[1], sstep(50, 100, g));
    if (n > 0 && t - fd.lastHop >= gap) { for (let q = 0; q < n; q++) hop(fd, -1, true); fd.lastHop = t; }
    if (g === 0) { fd.glintCoin = Math.floor(rand(fd) * fd.heapN); fd.glintAt = t; }
    fd.runHop = 0;
  }
  // One step of the set piece: the squall's front, the downpour, the sunbreak, the bow springing and landing in the pot, the glow, the
  // spill, the secondary bow, the luck, the shower passing and the steam, the clearing; out of it, the look eased to what the voice asks.
  function setStep(fd) {
    const t = fd.clock, since = t - fd.thumpAt;
    if (fd.stage === NONE) {
      fd.answer = settle(follow(fd.answer, 1, 1.6, 1.6) - 1) + 1;
      fd.squallK = 0; fd.front = 99; fd.back = -99; fd.sunFront = 99; fd.sunAhead = 1; fd.sunBand = 0; fd.draw = 1;
      fd.potGlow = settle(follow(fd.potGlow, 0, 2, 2)); fd.footK = settle(follow(fd.footK, 0, 1.2, 1.2)); fd.pool = settle(follow(fd.pool, 0, 2, 2)); fd.luckK = settle(follow(fd.luckK, 0, 1, 1));
      fd.full = settle(follow(fd.full, 0, 1, 1));
      fd.key = follow(fd.key, fd.keyWant, KEY.up, KEY.down);
      fd.warm = follow(fd.warm, fd.warmWant, 2, 0.6);
      fd.bow = follow(fd.bow, fd.bowWant, 2, 0.8);
      fd.bowW = follow(fd.bowW, fd.bowWWant, 2, 0.8);
      fd.crownH = follow(fd.crownH, fd.crownWant, CROWN.rate, CROWN.rate);
      fd.sec = follow(fd.sec, fd.secMusic, 1, 1);
      fd.showerL = -9; fd.showerR = 9;
      return;
    }
    fd.answer = since < T.CLEAR0 ? settle(fd.answer * Math.exp(-STEP / 0.15)) : clamp((since - T.CLEAR0) / (T.ANSWER - T.CLEAR0), 0, 1);
    fd.front = -SHALF[0] - 0.3 + (2 * SHALF[0] + 0.6) * clamp(since / T.FRONT, 0, 1);
    const sunF = -SHALF[0] - 0.5 + (2 * SHALF[0] + 1.0) * clamp((since - T.BREAK0) / (T.BREAK1 - T.BREAK0), 0, 1);
    fd.back = since < T.PASS0 ? -SHALF[0] - 0.3 : -SHALF[0] - 0.3 + (2 * SHALF[0] + 0.6) * clamp((since - T.PASS0) / (T.PASS1 - T.PASS0), 0, 1);
    fd.squallK = since < T.BREAK0 ? 1 : since < T.PASS1 ? mix(1, 0.4, sstep(T.BREAK0, T.BREAK1, since)) : 0;
    fd.showerL = fd.back; fd.showerR = fd.front;
    // the light: dims to 0.4 under the squall; the sun breaks from the left (each place's key rises once as the front passes it)
    if (since < T.BREAK0) { fd.key = follow(fd.key, KEY.squall, 6, 6); fd.sunFront = 99; fd.sunAhead = 1; fd.sunBand = 0; }
    else if (since < T.BREAK1 + 0.3) { fd.key = KEY.sun; fd.sunFront = sunF; fd.sunAhead = KEY.squall / KEY.sun; fd.sunBand = 1 - sstep(T.BREAK1, T.BREAK1 + 0.3, since); }
    else if (since < T.CLEAR0) { fd.key = KEY.sun; fd.sunFront = 99; fd.sunAhead = 1; fd.sunBand = 0; }
    else fd.key = follow(fd.key, fd.keyWant, 0.8, 0.8);
    fd.warm = since > T.BREAK0 && since < T.CLEAR0 ? follow(fd.warm, 1, 3, 3) : follow(fd.warm, since < T.BREAK0 ? 0 : fd.warmWant, 1, 1);
    // the bow: drained away under the squall (eased from its strength at the knock to nothing by T.DRAIN, the secondary and the dark band
    // between them with it, below), and only once nothing of it is drawn its right foot moved onto the pot's mouth, unseen; drawn from its
    // left foot 1.8 to 2.6 s; eased back over the clearing, its foot stepping back off the pot
    if (since < T.SPRING0) { fd.bow = fd.bowKnock * (1 - sstep(0, T.DRAIN, since)); fd.draw = since < T.FRONT ? 1 : 0; if (since >= T.FRONT) fd.footK = 1; }
    else if (since < T.CLEAR0) { fd.draw = ease((since - T.SPRING0) / (T.SPRING1 - T.SPRING0)); fd.bow = follow(fd.bow, BOW.full, 6, 6); fd.footK = 1; }
    else { fd.draw = 1; fd.bow = follow(fd.bow, fd.bowWant, 0.9, 0.9); fd.footK = 1 - sstep(T.CLEAR0, T.CLEAR1, since); }
    fd.bowW = follow(fd.bowW, since > T.SPRING0 && since < T.CLEAR0 ? BOW.loudW : fd.bowWWant, 2, 1);
    fd.crownH = follow(fd.crownH, fd.crownWant, 1, 1);
    fd.full = since > T.SPRING0 - 0.1 && since < T.CLEAR0 ? 1 : since >= T.CLEAR0 ? 1 - sstep(T.CLEAR0, T.CLEAR1, since) : 0;
    // the pot's glow from 2.6 s over 0.3 s (once); the colours pool on the coins; out over the clearing
    const glowWant = since >= T.GLOW && since < T.CLEAR0 ? 1 : since >= T.CLEAR0 ? 1 - sstep(T.CLEAR0, T.CLEAR1, since) : 0;
    fd.potGlow = since >= T.GLOW && since < T.GLOW + T.GLOW_IN ? Math.max(fd.potGlow, ease((since - T.GLOW) / T.GLOW_IN)) : since >= T.CLEAR0 ? Math.min(fd.potGlow, glowWant) : follow(fd.potGlow, glowWant, 4, 1.2);
    fd.pool = follow(fd.pool, since >= T.GLOW && since < T.CLEAR0 ? 1 : 0, 3, 1);
    // the gold brims and spills
    if (since >= T.SPILL0 && since < T.SPILL1) { const want = fd.spillWant * (since - T.SPILL0) / (T.SPILL1 - T.SPILL0); while (fd.spilled < want) spill(fd); }
    // the secondary bow: drained with the bow from its strength at the knock (in music the double rainbow is up), redrawn with it at its
    // music strength, then to 0.3 (or its music strength) 2.9 to 3.6 s, out over the clearing
    const secWant = Math.max(0.3, fd.secMusic);
    fd.sec = since < T.SPRING0 ? fd.secKnock * (1 - sstep(0, T.DRAIN, since)) : since < T.SEC0 ? fd.secMusic * fd.draw : since < T.CLEAR0 ? mix(fd.secMusic, secWant, ease((since - T.SEC0) / (T.SEC1 - T.SEC0))) : mix(secWant, fd.secMusic, sstep(T.CLEAR0, T.CLEAR1, since));
    // the luck, folded away over the clearing
    fd.luckK = since < T.LUCK0 ? 0 : since < T.CLEAR0 ? ease((since - T.LUCK0) / (T.LUCK1 - T.LUCK0)) : 1 - sstep(T.CLEAR0 + 0.6, T.CLEAR1, since);
    // the steam off the sunlit coping, behind the shower's back edge
    if (since > T.PASS0 && since < T.PASS1 && rand(fd) < 0.11) {
      for (let tries = 0; tries < 6; tries++) { const i = Math.floor(rand(fd) * fd.stones); if (fd.stoneKind[i] === COPE && fd.stoneU[i] < fd.back + 0.6) { steam(fd, fd.stoneP[3 * i], fd.stoneP[3 * i + 1] + 0.07, fd.stoneP[3 * i + 2]); break; } }
    }
    // the spilled coins sink one by one over the clearing
    if (since >= T.CLEAR0 && !fd.sinkSet) {
      fd.sinkSet = 1; let n = 0;
      for (let j = 0; j < LOOSE; j++) if (fd.lcSt[j] >= SLIDE) n++;
      let i = 0;
      for (let j = 0; j < LOOSE; j++) if (fd.lcSt[j] >= SLIDE) { fd.lcSinkAt[j] = fd.thumpAt + T.CLEAR0 + (T.CLEAR1 - T.CLEAR0 - 1.2) * i / Math.max(1, n - 1); i++; }
    }
    // the squall's front wets each stone as it passes
    if (since < T.FRONT + 0.05) for (let i = 0; i < fd.stones; i++) if (fd.stoneKind[i] !== HEARTING && Math.abs(fd.stoneU[i] - fd.front) < 0.12) fd.wet[i] = Math.max(fd.wet[i], 0.95);
    // the stages
    const was = fd.stage;
    fd.stage = since < T.FRONT ? SQUALLING : since < T.BREAK0 ? DOWNPOUR : since < T.SPRING0 ? SUNBREAK : since < T.SPRING1 ? SPRING : since < T.CLEAR0 ? FOUND : since < T.ANSWER ? CLEARING : NONE;
    if (fd.stage === NONE && was !== NONE) { fd.restUntil = t + REST; fd.answer = 1; fd.luck = -1; fd.squallK = 0; fd.resumes++; }
  }
  // The page stopped drawing for a while: the field keeps what it has; if the shatter machine started again (`reset`), that is counted.
  function heedGap(fd, reset) {
    if (reset) fd.restarts++;
  }
  // The shatter machine (helix.js) hears the peaks, by DNA's rule, as Valentine's does (see valentine.js's heedMachine): each peak it
  // hears is thump()'s; none is shown it until the mic has been on MIC_REARM since it last came on (kept for each machine); it starts
  // again, whole, if the page stopped drawing for a second while it was in pieces.
  let micOpens = 0;
  const micSeen = new WeakMap();
  function micOpening() { micOpens++; }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('timbre:mic', (e) => { if (e && e.detail && e.detail.state === 'acquiring') micOpening(); });
  const micOnFor = new WeakMap();
  function heedMachine(fd, machine, ask) {
    ask.reconnectS = Infinity;
    const anew = micSeen.has(machine) && micSeen.get(machine) !== micOpens;
    micSeen.set(machine, micOpens);
    const was = micOnFor.get(machine), on = !ask.live ? -1 : anew || was < 0 ? 0 : (was || 0) + ask.dt;
    micOnFor.set(machine, on);
    const peak = ask.peak;
    if (on < MIC_REARM) ask.peak = 0;
    const event = machine.step(ask);
    ask.peak = peak;
    if (event === 'shatter' || event === 'jostle') thump(fd);
    else if (event === 'reset') {
      heedGap(fd, true);
      if (ask.live) {
        const dt = ask.dt; ask.dt = MIC_REARM; ask.peak = 0; machine.step(ask);
        ask.dt = 0; ask.peak = on < MIC_REARM ? 0 : peak; const again = machine.step(ask);
        ask.dt = dt; ask.peak = peak;
        if (again === 'shatter') { thump(fd); return again; }
      }
    }
    return event;
  }

  // ── The step ────────────────────────────────────────────────────────────────
  // One step. `how`: mic, idle (whether the mic is on, and Idle animation), level, flame, slow, kick, burst (the kit's), beat (a syllable
  // this step), bands (each run's loudness, 0 to 1), treble (the sampler's), pitch (pitchAbove's, -1 with none), told (whether the kit's
  // pitchOf hears enough to tell a pitch), clear (the kit's clearOf of the log bands), aspect (the canvas's shape) and the settings:
  // density, sat (Rainbow saturation's share), gold, drift (Camera drift's share).
  function stepField(fd, how) {
    fd.clock += STEP; fd.n++;
    fd.aspect = how.aspect > 0 ? how.aspect : ASPECTS[0];
    const mic = how.mic, idle = !mic && how.idle;
    looks(fd, how);
    hear(fd, how);
    voiceStep(fd, how);
    // with the mic off and Idle animation on, a light shower comes and goes every 9 s
    fd.idleShower = idle ? Math.pow(0.5 - 0.5 * Math.cos(TAU * fd.clock / 9), 1.5) : 0;
    lookStep(fd, how);
    setStep(fd);
    // a loud syllable or a strong beat sends a run; each beat is a patter
    if (how.beat) {
      if (fd.stage === NONE && mic) {
        if (how.level > 0.75 && fd.sea > 0.6) run(fd, false);
        const n = Math.round(PATTER[0] + (PATTER[1] - PATTER[0]) * clamp((how.level - 0.2) / 0.7, 0, 1));
        const u0 = (rand(fd) * 2 - 1) * SHALF[0] * 0.66;
        patter(fd, fd.small ? Math.round(n / 3) : n, u0 - SHALF[0] / 3, u0 + SHALF[0] / 3);
      }
      how.beat = false;
    }
    if (idle && fd.clock - fd.idleHopAt > 5 && fd.gold > 0) { fd.idleHopAt = fd.clock + rand(fd); hop(fd, -1, false); }
    runStep(fd);
    rainStep(fd);
    softStep(fd);
    cloverStep(fd, how);
    wallStep(fd);
    coinStep(fd);
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most (what is left of a longer frame is let go).
  function advance(fd, dt, how) {
    fd.left += dt;
    let n = 0;
    while (fd.left >= STEP / 2 && n < STEPS_MAX) { stepField(fd, how); fd.left -= STEP; n++; }
    if (fd.left >= STEP / 2) fd.left = 0;
    return n;
  }
  // The field as the scene starts: the drizzle has been falling a while.
  function warmUp(fd) {
    for (let i = 0; i < 150; i++) { fd.clock += STEP; rainStep(fd); softStep(fd); }
    fd.clock = 0;
    return fd;
  }
  const SILENT = new Float64Array(VOICES);

  // ── The bow on the picture ──────────────────────────────────────────────────
  // A real bow's rule: a fixed circle on the picture, through its left foot (in the field beyond the wall), its crown and its right foot
  // (just off the pot, or on its mouth as the thump moves it), as the camera is placed this frame (without Scene placement, which
  // definition() puts on it). Into B: its middle and radius (the picture's units: x times the aspect, y up), its band's width, the angles
  // of its feet, their depths, where the rain's cloud base is and the lower foot (picture y), and the scale of a world unit at the crown.
  const QL = new Float64Array(3), QR = new Float64Array(3), QC = new Float64Array(3), QU = new Float64Array(3), QK = new Float64Array(3);
  function createBow() { return { C: new Float64Array(2), R: 1, W: 0.1, phiL: Math.PI, phiR: 0, zL: 10, zR: 10, cloud: 1, low: -1, scale: 1, feet: new Float64Array(4), crown: new Float64Array(2) }; }
  // Where the bow's right foot stands across the field in ordinary talk (x): FOOT_R's, further right on the small page, and further right
  // again as Camera drift goes past 50 (the camera swinging further).
  const footX = (fd) => FOOT_R[0] + (fd.small ? FOOT_SMALL : 0) + FOOT_DRIFT * clamp(fd.drift - 1, 0, 1);
  function bowOf(fd, orbit, aspect, B) {
    const small = fd.small, lx = FOOT_L[0], lz = FOOT_L[1], ly = groundY(lx, lz);
    const ox = footX(fd), oz = FOOT_R[1], oy = groundY(ox, oz);
    const pk = fd.potK, mx = fd.potP[0], mz = fd.potP[2], my = fd.potP[1] + (POT_H + 0.03) * pk;
    const fk = ease(fd.footK), rx = mix(ox, mx, fk), ry = mix(oy, my, fk), rz = mix(oz, mz, fk);
    project(QL, lx, ly, lz, orbit, aspect, small); project(QR, rx, ry, rz, orbit, aspect, small);
    const cx = (lx + ox) / 2, cz = (lz + oz) / 2, cy = groundY(cx, cz) + fd.crownH;
    project(QC, cx, cy, cz, orbit, aspect, small); project(QU, cx, cy + 1, cz, orbit, aspect, small);
    QL[0] *= aspect; QR[0] *= aspect; QC[0] *= aspect; QU[0] *= aspect;
    const d = 2 * (QL[0] * (QC[1] - QR[1]) + QC[0] * (QR[1] - QL[1]) + QR[0] * (QL[1] - QC[1]));
    const aa = QL[0] * QL[0] + QL[1] * QL[1], bb = QC[0] * QC[0] + QC[1] * QC[1], cc = QR[0] * QR[0] + QR[1] * QR[1];
    const ux = (aa * (QC[1] - QR[1]) + bb * (QR[1] - QL[1]) + cc * (QL[1] - QC[1])) / d, uy = (aa * (QR[0] - QC[0]) + bb * (QL[0] - QR[0]) + cc * (QC[0] - QL[0])) / d;
    B.C[0] = ux; B.C[1] = uy; B.R = Math.hypot(QL[0] - ux, QL[1] - uy);
    let phiL = Math.atan2(QL[1] - uy, QL[0] - ux);
    const phiR = Math.atan2(QR[1] - uy, QR[0] - ux);
    if (phiL < phiR) phiL += TAU;             // the left foot is round from the right one over the top
    B.phiL = phiL; B.phiR = phiR;
    B.scale = Math.hypot(QU[0] - QC[0], QU[1] - QC[1]);
    const satK = fd.sat;
    B.W = BOW.width * B.scale * fd.bowW * (small ? BOW.smallW : 1) * mix(BOW.fogW, 1, sstep(0, 0.35, satK)) * mix(1, BOW.vividW, sstep(0.6, 1, satK));
    project(QK, cx, RAIN_TOP - 0.2, cz, orbit, aspect, small);
    B.cloud = QK[1]; B.low = Math.max(QL[1], QR[1]); B.zL = QL[2]; B.zR = QR[2];
    B.feet[0] = QL[0]; B.feet[1] = QL[1]; B.feet[2] = QR[0]; B.feet[3] = QR[1]; B.crown[0] = QC[0]; B.crown[1] = QC[1];
    return B;
  }
  // The colour of the bow's spectrum at b across its band (0 outer, 1 inner) as the shader blends it, from the stops' colours (linear,
  // 8 x 3), strengths and edges, `blend` its kernel: into out (r, g, b, strength). Kept beside the shader's spectrum() so the checks can
  // measure the blend under Node.
  function spectrumAt(b, colours, strengths, edges, blend, out) {
    let r = 0, g = 0, bl = 0, st = 0, sw = 1e-5;
    for (let i = 0; i < VOICES; i++) {
      const m = 0.5 * (edges[i] + edges[i + 1]), h = 0.5 * (edges[i + 1] - edges[i]) + 0.012, x = (b - m) / h, k = Math.exp(-x * x * blend);
      r += colours[3 * i] * k; g += colours[3 * i + 1] * k; bl += colours[3 * i + 2] * k; st += strengths[i] * k; sw += k;
    }
    out[0] = r / sw; out[1] = g / sw; out[2] = bl / sw; out[3] = st / sw;
    return out;
  }
  // The stops' colours at a saturation (0 a fogbow, 0.5 pastel, 1 vivid), into out (8 x 3, linear).
  function stopColours(sat, out) {
    const k = sat < 0.5 ? 0.12 + (0.55 - 0.12) * (sat / 0.5) : 0.55 + 0.45 * ((sat - 0.5) / 0.5);
    for (let i = 0; i < VOICES; i++) for (let c = 0; c < 3; c++) out[3 * i + c] = mix(FOG[i][c], STOPS[i][c], k);
    return out;
  }
  // The veil's tint for each stop at a saturation, into out (8 x 3, linear): the stop's own colour at no more than its own luminance and
  // never over LOOK.tintMax (the first at Rainbow saturation 0, the second from 50: so a desaturated stop does not turn pale, and the
  // fogbow's grey shows over a light page through its own glow), its hue as much as the saturation asks (a grey at 0: the fogbow's
  // rain, a little darker than white, darker still at the band's edges, where red and violet are dark).
  function stopTints(sat, out) {
    const chroma = sstep(0, LOOK.tintChroma[0], sat) * (1 + LOOK.tintChroma[1] * sstep(0.6, 1, sat));
    for (let i = 0; i < VOICES; i++) {
      const V = STOPS[i], Yv = 0.2126 * V[0] + 0.7152 * V[1] + 0.0722 * V[2], Yt = Math.min(Yv, mix(LOOK.tintMax[0], LOOK.tintMax[1], sstep(0, 0.5, sat))), k = Yt / Yv;
      for (let c = 0; c < 3; c++) out[3 * i + c] = Math.max(0, Yt + (V[c] * k - Yt) * chroma);
    }
    return out;
  }
  // The stops' blend at a saturation: wider (lower) as the colour grows, so no stop stands flat like a flag's stripe.
  const blendOf = (sat) => mix(LOOK.blend, LOOK.blendVivid, sstep(0.5, 1, sat));

  // ── What is drawn ───────────────────────────────────────────────────────────
  const HALOS = 4, VEIL_SEG = 96;
  // The arrays and numbers dress() fills: the stones (their matrices and what is fixed about them sent again only when laid out again;
  // their wetness every frame); the coins; the clover's plants, stalks and heads; the rain; the splashes and steam; the halos; the veil's
  // strip; the bow; the light.
  function createSheet() {
    return {
      laid: -1,
      stoneM: new Float32Array(16 * MAXSTONES), stoneA: new Float32Array(4 * MAXSTONES), stoneDim: new Float32Array(3 * MAXSTONES), stoneN: 0,
      coinM: new Float32Array(16 * (HEAPMAX + LOOSE)), coinA: new Float32Array(4 * (HEAPMAX + LOOSE)), coinN: 0,
      leafBase: new Float32Array(4 * MAXP), leafShape: new Float32Array(4 * MAXP), leafState: new Float32Array(4 * MAXP), leafFx: new Float32Array(4 * MAXP), leafN: 0,
      stalkBase: new Float32Array(4 * (MAXP + MAXHEADS)), stalkShape: new Float32Array(4 * (MAXP + MAXHEADS)), stalkState: new Float32Array(4 * (MAXP + MAXHEADS)), stalkFx: new Float32Array(4 * (MAXP + MAXHEADS)), stalkN: 0,
      headBase: new Float32Array(4 * MAXHEADS), headShape: new Float32Array(4 * MAXHEADS), headState: new Float32Array(4 * MAXHEADS), headFx: new Float32Array(4 * MAXHEADS), headN: 0,
      rainA: new Float32Array(4 * RAIN_N.pool), rainB: new Float32Array(4 * RAIN_N.pool), rainN: 0,
      softA: new Float32Array(4 * SPOOL), softT: new Float32Array(4 * SPOOL),
      halo: new Float32Array(4 * HALOS), haloC: new Float32Array(3 * HALOS),
      veil: new Float32Array(3 * 2 * (VEIL_SEG + 1)),
      bowC: new Float64Array(4), bowA: new Float64Array(4), bowD: new Float64Array(4), bowE: new Float64Array(4), bowF: new Float64Array(4), bowG: new Float64Array(4),
      stopC: new Float64Array(3 * VOICES), stopT: new Float64Array(3 * VOICES), stopS: new Float64Array(VOICES), stopE: new Float64Array(VOICES + 1),
      rainC: new Float64Array(3), keyC: new Float64Array(3), keyI: 0, key: 0, sun: new Float64Array(3), potGlow: 0, pool: 0, potLight: 0, potLightP: new Float64Array(3), dewBow: new Float64Array(4),
      potP: new Float64Array(3), potK: 1, orbit: 0, time: 0, phase: 0, sparkle: 0, satBoost: 1, blend: LOOK.blend, aspect: ASPECTS[0],
    };
  }
  const BOWS = createBow(), CC = new Float64Array(3 * VOICES), CT = new Float64Array(3 * VOICES), VP = new Float64Array(3), PP = new Float64Array(3);
  // What the field looks like now, into out: every number three.js is handed. `orbit` is the camera's drift this frame.
  function dress(out, fd) {
    const t = fd.clock, small = fd.small, satK = fd.sat;
    const orbit = orbitAt(t + fd.left, fd.drift), aspect = fd.aspect;
    out.orbit = orbit; out.time = t % 1000; out.phase = t % 100; out.sparkle = fd.sparkle; out.aspect = aspect;
    out.potP[0] = fd.potP[0]; out.potP[1] = fd.potP[1]; out.potP[2] = fd.potP[2]; out.potK = fd.potK;
    // what is fixed for a layout: the stones' matrices and kinds, the plants' and heads' places and shapes
    if (out.laid !== fd.laid) {
      out.laid = fd.laid;
      for (let q = 0; q < 16 * fd.stones; q++) out.stoneM[q] = fd.stoneM[q];
      for (let q = 0; q < 3 * fd.stones; q++) out.stoneDim[q] = fd.stoneDim[q];
      for (let i = 0; i < fd.stones; i++) { out.stoneA[4 * i] = fd.stoneSeed[i]; out.stoneA[4 * i + 1] = fd.stoneKind[i]; out.stoneA[4 * i + 3] = fd.stoneLich[i]; }
      for (let i = 0; i < fd.plants; i++) {
        out.leafBase[4 * i] = fd.px[i]; out.leafBase[4 * i + 1] = fd.py[i]; out.leafBase[4 * i + 2] = fd.pz[i]; out.leafBase[4 * i + 3] = fd.yaw[i];
        out.leafShape[4 * i] = fd.ph[i]; out.leafShape[4 * i + 1] = fd.psize[i]; out.leafShape[4 * i + 2] = fd.pseed[i]; out.leafShape[4 * i + 3] = small ? 1.6 : 1;
      }
      for (let j = 0; j < fd.heads; j++) {
        const i = fd.hdPlant[j];
        out.headBase[4 * j] = fd.px[i] + fd.hdDx[j]; out.headBase[4 * j + 1] = fd.py[i]; out.headBase[4 * j + 2] = fd.pz[i] + fd.hdDz[j]; out.headBase[4 * j + 3] = 0;
        out.headShape[4 * j] = fd.hdH[j]; out.headShape[4 * j + 1] = fd.hdR[j]; out.headShape[4 * j + 2] = hash01(j, 78); out.headShape[4 * j + 3] = 1;
      }
      out.stalkBase.set(out.leafBase.subarray(0, 4 * fd.plants)); out.stalkShape.set(out.leafShape.subarray(0, 4 * fd.plants));
      for (let j = 0; j < fd.heads; j++) { const o = 4 * (fd.plants + j); for (let c = 0; c < 4; c++) { out.stalkBase[o + c] = out.headBase[4 * j + c]; out.stalkShape[o + c] = out.headShape[4 * j + c]; } out.stalkShape[o + 1] = 0; out.stalkShape[o + 3] = small ? 1.6 : 1; }
    }
    // the stones' wetness
    out.stoneN = fd.stones;
    for (let i = 0; i < fd.stones; i++) out.stoneA[4 * i + 2] = fd.wet[i];
    // the clover
    const sizeK = 1 - 0.1 * sstep(50, 100, fd.density), luckRise = small ? LUCK.riseSmall : LUCK.rise;
    for (let i = 0; i < fd.plants; i++) {
      let four = fd.pkind[i] === 1 ? 1 : 0, rise = 0, rimK = 0;
      if (fd.luck === i) { const e = ease(fd.luckK); four = e; rise = luckRise * e; rimK = e; }
      out.leafState[4 * i] = fd.fold[i]; out.leafState[4 * i + 1] = fd.tx[i]; out.leafState[4 * i + 2] = fd.tz[i]; out.leafState[4 * i + 3] = four;
      out.leafFx[4 * i] = ease(fd.grow[i]) * sizeK * (0.55 + 0.45 * fd.edgeA[i]); out.leafFx[4 * i + 1] = fd.tw[i]; out.leafFx[4 * i + 2] = rimK; out.leafFx[4 * i + 3] = rise;
    }
    out.leafN = fd.plants;
    out.stalkState.set(out.leafState.subarray(0, 4 * fd.plants)); out.stalkFx.set(out.leafFx.subarray(0, 4 * fd.plants));
    for (let j = 0; j < fd.heads; j++) {
      const i = fd.hdPlant[j], tr = fd.sparkle * 0.06 * Math.sin(TAU * 11 * t + j * 1.7), o = 4 * j, s = 4 * (fd.plants + j);
      out.headState[o] = 0; out.headState[o + 1] = fd.tx[i] * 0.7 + tr; out.headState[o + 2] = fd.tz[i] * 0.7 - tr * 0.6; out.headState[o + 3] = 0;
      out.headFx[o] = ease(fd.hdGrow[j]); out.headFx[o + 1] = 0; out.headFx[o + 2] = 0; out.headFx[o + 3] = 0;
      for (let c = 0; c < 4; c++) { out.stalkState[s + c] = out.headState[o + c]; out.stalkFx[s + c] = out.headFx[o + c]; }
    }
    out.headN = fd.heads; out.stalkN = fd.plants + fd.heads;
    // the coins: the heap (one turning slowly to catch the light; the hidden ones hopping), then the loose ones
    const cr = coinR(fd), pk = fd.potK, P = fd.potP;
    let n = 0;
    for (let i = 0; i < fd.heapN; i++) {
      for (let q = 0; q < 9; q++) RB[q] = fd.heapR[9 * i + q];
      let glint = 0;
      if (i === fd.turnCoin) { const f = clamp((t - fd.turnStart) / 1.4, 0, 1), s = Math.sin(Math.PI * f); axisTurn(0.9578, 0, 0.2873, s * 0.7, RA); mul3(RB, RA, RM); for (let q = 0; q < 9; q++) RB[q] = RM[q]; glint = s * 0.7; }
      const sc = fd.hidden[i] ? 0 : cr;
      setMatrix(out.coinM, 16 * n, RB, sc, sc, sc, P[0] + fd.heapP[3 * i] * pk, P[1] + fd.heapP[3 * i + 1] * pk, P[2] + fd.heapP[3 * i + 2] * pk);
      // the treble glints its rim: a coin is picked for a fifth of a second (none picked in the two before it, so at most once each 0.6 s),
      // and its glint eases in and out over it, as bright as the sparkle allows
      const q5 = Math.floor(t * 5), pick = (q) => hash01(i, q) < 0.12;
      const tw = pick(q5) && !pick(q5 - 1) && !pick(q5 - 2) ? 0.8 * Math.sin(Math.PI * (t * 5 - q5)) * sstep(0.25, 0.6, fd.sparkle) : 0;
      // (and at Gold rate 0, a run's glint at its foot, easing in and out over half a second)
      out.coinA[4 * n] = Math.max(glint, tw, fd.glintCoin === i ? Math.sin(Math.PI * clamp((t - fd.glintAt) / 0.5, 0, 1)) : 0); out.coinA[4 * n + 1] = 1; out.coinA[4 * n + 2] = 0; out.coinA[4 * n + 3] = hash01(i, 5);
      n++;
    }
    for (let j = 0; j < LOOSE; j++) {
      if (!fd.lcSt[j]) continue;
      coinPose(fd, j, PP, RM);
      const sc = fd.lcSt[j] === SINK ? cr * (1 - ease(fd.lcT[j] / 1.2)) : cr;   // a coin sinks into the clover as it goes (never down through the turf's feathered rim)
      setMatrix(out.coinM, 16 * n, RM, sc, sc, sc, PP[0], PP[1], PP[2]);
      out.coinA[4 * n] = fd.lcSt[j] === HOP ? 0.25 * Math.abs(Math.sin(fd.lcSpin[j] * fd.lcT[j])) : 0; out.coinA[4 * n + 1] = fd.lcSt[j] === SLIDE ? 0.6 : 0.15; out.coinA[4 * n + 2] = 0; out.coinA[4 * n + 3] = hash01(j, 9);
      n++;
    }
    out.coinN = n;
    // the rain
    const R = fd.R;
    for (let i = 0; i < fd.rn; i++) {
      const o = i * RF, a = 4 * i;
      out.rainA[a] = R[o + RX]; out.rainA[a + 1] = R[o + RY]; out.rainA[a + 2] = R[o + RZ]; out.rainA[a + 3] = R[o + RLAND];
      out.rainB[a] = R[o + RLEN]; out.rainB[a + 1] = R[o + RW] * (small ? 1.4 : 1); out.rainB[a + 2] = R[o + RAL]; out.rainB[a + 3] = R[o + RKIND] >= PATTERED ? 1 : 0;
    }
    if (fd.rn === 0) out.rainB[2] = 0;
    out.rainN = fd.rn;
    // the splashes and steam
    out.softA.set(fd.spA); out.softT.set(fd.spT);
    // the bow: its circle on the picture, its stops, its strength; the run down its right leg; the secondary and the dark band between
    const B = bowOf(fd, orbit, aspect, BOWS);
    stopColours(satK, CC); stopTints(satK, CT);
    const full = fd.full;
    for (let i = 0; i < VOICES; i++) {
      for (let c = 0; c < 3; c++) { out.stopC[3 * i + c] = CC[3 * i + c]; out.stopT[3 * i + c] = CT[3 * i + c]; }
      out.stopS[i] = full > 0 ? mix(fd.stopS[i], 1, full) : fd.stopS[i];
    }
    for (let i = 0; i <= VOICES; i++) out.stopE[i] = full > 0 ? mix(fd.stopE[i], i / VOICES, full) : fd.stopE[i];
    const tTop = (B.phiL - Math.PI / 2) / (B.phiL - B.phiR), rf = (t - fd.runAt) / RUN[0];
    const runAmp = rf >= 0 && rf < 1.15 ? Math.sin(Math.PI * clamp(rf / 1.15, 0, 1)) : 0;
    const darkK = clamp(fd.sec / 0.3, 0, 1) * 0.9;
    out.bowC[0] = B.C[0]; out.bowC[1] = B.C[1]; out.bowC[2] = B.R; out.bowC[3] = B.W;
    out.bowA[0] = B.phiR; out.bowA[1] = B.phiL; out.bowA[2] = fd.bow; out.bowA[3] = small ? 0 : fd.sec * 0.7;
    out.bowD[0] = fd.draw; out.bowD[1] = tTop + (1 - tTop) * clamp(rf, 0, 1); out.bowD[2] = runAmp; out.bowD[3] = small ? 0 : sstep(0.75, 1, satK);
    out.bowE[0] = small ? 0 : darkK; out.bowE[1] = 1 - satK; out.bowE[2] = B.cloud; out.bowE[3] = B.low;
    out.bowF[0] = ease(fd.footK); out.bowF[1] = blendOf(satK); out.bowF[2] = LOOK.edge; out.bowF[3] = 0;
    // the secondary's radius as a share of the first's (room for the dark band between); the ghost's own share of the veil
    const R2 = Math.max(BOW.R2 * B.R, B.R + (0.5 + BOW.gap + 0.5 * BOW.W2) * B.W);
    out.bowG[0] = R2 / B.R; out.bowG[1] = mix(LOOK.ghostVeil, 1, sstep(BOW.ghost, BOW.quiet, fd.bow)); out.bowG[2] = 0; out.bowG[3] = 0;
    out.blend = out.bowF[1];
    out.satBoost = 1 + LOOK.boost * sstep(0.1, 0.6, satK) * (1 - 0.7 * sstep(0.6, 1, satK));
    // the veil: a strip in the bow's place, its points on the bow's circle on the picture at depths running from the left foot (behind
    // the wall) to the right foot; wider out to the secondary while it shows
    const secOn = fd.sec > 0.003 || darkK > 0.003;
    const rIn = B.R - 0.5 * B.W - 0.75 * B.W, rOut = secOn && !small ? R2 + 0.65 * BOW.W2 * B.W : B.R + 0.62 * B.W;
    for (let i = 0; i <= VEIL_SEG; i++) {
      const tt = -0.04 + 1.08 * i / VEIL_SEG, phi = B.phiL + (B.phiR - B.phiL) * tt, z = mix(B.zL, B.zR, clamp(tt, 0, 1));
      for (let j = 0; j < 2; j++) {
        const r = j ? rOut : rIn;
        unproject(VP, B.C[0] + r * Math.cos(phi), B.C[1] + r * Math.sin(phi), z, orbit, aspect, small);
        const o = 3 * (2 * i + j); out.veil[o] = VP[0]; out.veil[o + 1] = VP[1]; out.veil[o + 2] = VP[2];
      }
    }
    // the rain's colour: silvery at Rainbow saturation 0
    const rk = sstep(0, 0.3, satK);
    for (let c = 0; c < 3; c++) out.rainC[c] = mix(RAIN_SILVER[c], RAIN_C[c], rk);
    // the light: the sun's strength and warmth; its sweep at the sunbreak; the pot's glow and light; the colours pooled on the coins
    out.key = fd.key; out.keyI = 2.6 * fd.key;
    out.keyC[0] = 1; out.keyC[1] = mix(0.871, 0.693, fd.warm); out.keyC[2] = mix(0.672, 0.352, fd.warm);
    out.sun[0] = fd.sunFront; out.sun[1] = fd.sunAhead; out.sun[2] = fd.sunBand;
    out.potGlow = fd.potGlow; out.pool = fd.pool * (0.3 + 0.7 * satK) * POOL_K; out.potLight = 0.15 * fd.potGlow;
    out.potLightP[0] = P[0]; out.potLightP[1] = P[1] + (POT_H + 0.06) * pk; out.potLightP[2] = P[2];
    out.dewBow[0] = mix(footX(fd), P[0], ease(fd.footK)); out.dewBow[1] = 0; out.dewBow[2] = mix(FOOT_R[1], P[2], ease(fd.footK)); out.dewBow[3] = sstep(0.3, 0.5, fd.bow) * sstep(0.2, 0.6, satK);
    // the halos: the pot's glow (a wide one and its core), the luck's warm halo
    const hs = (i, x, y, z, size, r, g, b, k) => { const o = 4 * i, p = 3 * i; out.halo[o] = x; out.halo[o + 1] = y; out.halo[o + 2] = z; out.halo[o + 3] = k > 0.003 ? size : 0; out.haloC[p] = r * k; out.haloC[p + 1] = g * k; out.haloC[p + 2] = b * k; };
    hs(0, P[0], P[1] + (POT_H + 0.04) * pk, P[2] + 0.05, 0.36 * pk, 1.0, 0.6, 0.2, 0.2 * fd.potGlow);
    hs(1, P[0], P[1] + (POT_H + 0.1) * pk, P[2] + 0.02, 0.16 * pk, 1.0, 0.8, 0.45, 0.08 * fd.potGlow);
    if (fd.luck >= 0) { const i = fd.luck, e = ease(fd.luckK); hs(2, fd.px[i], fd.py[i] + fd.ph[i] + luckRise * e + 0.02, fd.pz[i] + 0.04, (small ? 0.2 : 0.13), 1.0, 0.78, 0.36, 0.22 * e); }
    else hs(2, 0, 0, 0, 0, 0, 0, 0, 0);
    hs(3, 0, 0, 0, 0, 0, 0, 0, 0);
    return out;
  }

  // ── The scene's shaders ─────────────────────────────────────────────────────
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const v3 = (c) => 'vec3(' + c.map((v) => v.toFixed(4)).join(', ') + ')';
  const MASKS = `
    uniform vec2 uRes;
    // Whatever the drift and Scene placement do, everything fades out over the last of the canvas itself, so nothing is cut by its edge.
    float canvasMask(vec2 fc) { vec2 s = fc / uRes, a = vec2(${glf(CANVAS_FADE[0])}, ${glf(CANVAS_FADE[2])}), b = a + vec2(${glf(CANVAS_FADE[1])}, ${glf(CANVAS_FADE[3])}), m = smoothstep(a, b, s) * (1.0 - smoothstep(1.0 - b, 1.0 - a, s)); return m.x * m.y; }`;
  const NOISE_GLSL = `
    float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float hash13(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
    float vnoise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float a = mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y);
      float b = mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y);
      return mix(a, b, f.z); }
    float fbm2(vec2 p) { return 0.5 * vnoise(p) + 0.25 * vnoise(p * 2.07 + 1.7) + 0.125 * vnoise(p * 4.13 + 3.1) + 0.0625 * vnoise(p * 8.3 + 5.3); }`;
  // A translucent colour drawn so that over the page it is what it says: the kit's output tone-maps (ACES) and encodes the premultiplied
  // value, which would make a faint colour pale. This picks the value whose tone-mapped, encoded self is a times the colour's own.
  const ALPHA_GLSL = `
    vec3 toS(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    vec3 toL(vec3 c) { c = max(c, 0.0); return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
    vec3 acesF(vec3 x) { vec3 v = x * (1.1 / 0.6); return clamp((v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081), 0.0, 1.0); }
    vec3 acesInv(vec3 y) { y = clamp(y, 0.0, 0.985); vec3 qa = y * 0.983729 - 1.0, qb = y * 0.432951 - 0.0245786, qc = y * 0.238081 + 0.000090537;
      return (-qb - sqrt(max(qb * qb - 4.0 * qa * qc, 0.0))) / (2.0 * qa) * (0.6 / 1.1); }
    vec3 viaAlpha(vec3 c, float a) { if (a > 0.995) return c; a = clamp(a, 1e-3, 1.0); return acesInv(toL(a * toS(acesF(c)))) / a; }`;
  // The bow: a fixed circle on the picture. uBowC: its middle (the picture's units: x times the aspect, y up, -1..1), radius, band width;
  // uBowA: the angles of its right and left feet, its strength, the secondary's; uBowD: how far it is drawn from its left foot, where a run
  // is along it and how strong, the supernumeraries; uBowE: the dark band, the fog, where the rain's cloud base is, the lowest foot (picture
  // y); uBowF: how far its right foot is in the pot (the veil ends just over the mouth), the stops' blend, the wash's dark edge; uBowG: the
  // secondary's radius as a share of the first's, the share of the veil drawn (the ghost's own, fainter, in silence). The stops:
  // colour (the light), tint (the veil's and the rain's), strength, and their edges across the band (0 outer, 1 inner).
  const BOW_GLSL = `
    uniform vec4 uBowC, uBowA, uBowD, uBowE, uBowF, uBowG;
    uniform vec3 uStopC[8], uStopT[8]; uniform float uStopS[8]; uniform float uStopE[9];
    uniform float uAspect, uSatBoost;
    vec3 fullOf(vec3 c) { float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); return max(vec3(l) + (c - vec3(l)) * uSatBoost, vec3(0.0)); }
    vec3 spectrum(float b, out float st, out vec3 tint) {
      vec3 col = vec3(0.0); float sw = 1e-5; st = 0.0; tint = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        float m = 0.5 * (uStopE[i] + uStopE[i + 1]), h = 0.5 * (uStopE[i + 1] - uStopE[i]) + 0.012;
        float x = (b - m) / h, k = exp(-x * x * uBowF.y);
        col += uStopC[i] * k; tint += uStopT[i] * k; st += uStopS[i] * k; sw += k;
      }
      st /= sw; tint /= sw; return col / sw;
    }
    // The bow at this fragment: its colour, how much of it there is (a1 the primary and supernumeraries, a2 the secondary), the dark band,
    // where across the band it is (0 outer, 1 inner), how far along from the left foot (0 to 1), and its tint.
    vec3 bowAt(vec2 frag, out float a1, out float a2, out float dark, out float bb, out float along, out vec3 tint) {
      vec2 n = frag / uRes * 2.0 - 1.0, q = vec2(n.x * uAspect, n.y) - uBowC.xy;
      float r = length(q), phi = atan(q.y, q.x);
      if (phi < uBowA.x - 1.0) phi += 6.2831853;
      float span = uBowA.y - uBowA.x, t = (uBowA.y - phi) / span;
      along = t;
      float drawn = smoothstep(-0.012, 0.025, t) * smoothstep(1.012, 0.975, t) * (uBowD.x >= 0.999 ? 1.0 : 1.0 - smoothstep(uBowD.x * 1.18 - 0.16, uBowD.x * 1.18 + 0.02, t));
      float tipX = (t - uBowD.x * 1.18 + 0.08) / 0.06, tip = uBowD.x < 0.999 ? exp(-tipX * tipX) : 0.0;
      float cloud = smoothstep(uBowE.z + 0.04, uBowE.z - 0.16, q.y + uBowC.y);
      float rx = (t - uBowD.y) / ${glf(RUN[2])};
      float run = max(uBowD.z * exp(-rx * rx), tip * 0.8);
      float R = uBowC.z, W = uBowC.w;
      float b = (R + 0.5 * W - r) / W;
      bb = b;
      float env = smoothstep(-0.07, 0.1, b) * smoothstep(1.07, 0.9, b);
      float st; vec3 t1; vec3 col = spectrum(b, st, t1);
      col = mix(col, vec3(1.0, 0.97, 0.9), 0.18 * clamp(run, 0.0, 1.0));
      a1 = env * st * uBowA.z * (1.0 + ${glf(RUN[3])} * run);
      float sb = b - 1.0, sup = uBowD.w * smoothstep(-0.04, 0.06, sb) * smoothstep(0.5, 0.2, sb) * (0.6 + 0.4 * cos((sb - 0.1) / 0.24 * 6.2832));
      vec3 supC = mix(vec3(0.95, 0.5, 0.8), vec3(0.5, 0.9, 0.6), smoothstep(0.12, 0.28, sb));
      float R2 = R * uBowG.x, W2 = W * ${glf(BOW.W2)}, b2 = (r - (R2 - 0.5 * W2)) / W2;
      float env2 = smoothstep(-0.07, 0.1, b2) * smoothstep(1.07, 0.9, b2);
      float st2; vec3 t2; vec3 col2 = spectrum(b2, st2, t2);
      float low2 = smoothstep(uBowE.w - 0.02, uBowE.w + 0.14, q.y + uBowC.y);
      a2 = env2 * st2 * uBowA.w * low2;
      dark = uBowE.x * smoothstep(0.0, -0.12, b) * smoothstep(0.0, 0.12, -b2) * low2;
      float s1 = a1 + sup * uBowA.z * 0.22;
      vec3 c = (col * a1 + supC * sup * uBowA.z * 0.22 + col2 * a2) / max(s1 + a2, 1e-4);
      tint = (t1 * a1 + supC * 0.3 * sup * uBowA.z * 0.22 + t2 * a2) / max(s1 + a2, 1e-4);
      a1 = s1 * drawn * cloud; a2 *= drawn * cloud; dark *= drawn * cloud;
      return c;
    }`;
  // The rain: a streak from where a drop is (its head) back up along its fall, clipped where it lands, faded out past the strip's ends;
  // drawn as a quad at least uMinW px wide and uMinL px long. MODE 0 the solid streak (normally blended, a darker edge), 1 its glow core
  // (added light).
  const RAIN_VERT = `
    attribute vec4 iA, iB;
    uniform vec3 uVel; uniform float uCH, uMinW, uMinL, uTop, uIn, uAspect;
    varying vec2 vQ; varying float vA, vHeavy, vU;
    void main() {
      vec3 head = iA.xyz, tail = head - uVel * iB.x;
      if (head.y < iA.w) head = mix(head, tail, clamp((iA.w - head.y) / max(tail.y - head.y, 1e-4), 0.0, 1.0));
      float fade = 1.0 - smoothstep(uIn, uTop, 0.5 * (head.y + tail.y));
      float alpha = iB.z * fade;
      if (alpha < 0.004 || tail.y <= iA.w + 0.002) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      mat4 pv = projectionMatrix * viewMatrix;
      vec4 ch = pv * vec4(head, 1.0), ct = pv * vec4(tail, 1.0);
      vec2 asp = vec2(uAspect, 1.0), sh = ch.xy / ch.w * asp, st = ct.xy / ct.w * asp;
      vec2 d = sh - st; float L = length(d); vec2 dir = L > 1e-6 ? d / L : vec2(0.0, -1.0), perp = vec2(-dir.y, dir.x);
      float pu = 2.0 / uCH;
      float wpx = max(iB.y * projectionMatrix[1][1] / ch.w * uCH * 0.5, uMinW);
      float lmin = uMinL * pu; if (L < lmin) { sh += dir * 0.5 * (lmin - L); st -= dir * 0.5 * (lmin - L); }
      float hw = 0.5 * wpx + 0.6;
      vec2 p = mix(st, sh, position.x) + perp * position.y * hw * pu;
      float w = mix(ct.w, ch.w, position.x), z = mix(ct.z, ch.z, position.x);
      gl_Position = vec4(p / asp * w, z, w);
      vQ = vec2(position.x, position.y * hw / max(0.5 * wpx, 0.5));
      vA = alpha; vHeavy = iB.w;
      vec3 at = mix(tail, head, position.x);
      vU = dot(at.xz - vec2(${SC[0].toFixed(3)}, ${SC[1].toFixed(3)}), vec2(${SA[0].toFixed(5)}, ${SA[1].toFixed(5)}));
    }`;
  const STRIP_END = `float stripEnds(float u) { return smoothstep(${glf(-SHALF[0] - 0.05)}, ${glf(-SHALF[0] + 0.35)}, u) * smoothstep(${glf(SHALF[0] + 0.05)}, ${glf(SHALF[0] - 0.35)}, u); }`;
  const RAIN_FRAG = `
    ${MASKS}
    ${NOISE_GLSL}
    ${ALPHA_GLSL}
    ${BOW_GLSL}
    ${STRIP_END}
    uniform vec3 uRainC; uniform float uBowStreakA, uGlowK;
    varying vec2 vQ; varying float vA, vHeavy, vU;
    void main() {
      float ax = abs(vQ.y), cov = 1.0 - smoothstep(0.65, 1.3, ax), edge = smoothstep(0.15, 0.95, ax);
      float alongS = smoothstep(0.0, 0.4, vQ.x) * (0.7 + 0.3 * smoothstep(1.0, 0.8, vQ.x));
      float a1, a2, dk, bb, al; vec3 tn; vec3 bc = bowAt(gl_FragCoord.xy, a1, a2, dk, bb, al, tn);
      float inb = clamp(a1 + a2, 0.0, 1.0), mask = canvasMask(gl_FragCoord.xy) * stripEnds(vU);
    #if MODE == 0
      vec3 col = mix(uRainC, tn, clamp(inb * 1.6, 0.0, 1.0)) * mix(1.0, 0.6, edge);
      float a = mix(vA, max(vA, uBowStreakA), inb) * cov * alongS * mask;
      if (a < 0.003) discard;
      gl_FragColor = vec4(viaAlpha(col, a), a);
    #else
      float core = exp(-ax * ax * 3.0) * alongS * vA / ${STREAK.a.toFixed(2)};
      gl_FragColor = vec4((fullOf(bc) * inb * core * uGlowK + uRainC * 0.025 * core) * mask, 1.0);
    #endif
    }`;
  // The veil: one strip in the bow's place, carrying a faint tinted veil of the same rain (a falling-streak texture), with a darker edge
  // along the band's inner and outer edges (a watercolour wash's). MODE 0 the solid tint (normally blended), 1 its glow (added light).
  const VEIL_VERT = `
    attribute float aT;
    varying float vT; varying vec3 vW;
    void main() { vT = aT; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const VEIL_FRAG = `
    ${MASKS}
    ${NOISE_GLSL}
    ${ALPHA_GLSL}
    ${BOW_GLSL}
    uniform float uVeilA, uVeilPow, uPhase, uHatchPx, uSlant, uGlowK, uShowerL, uShowerR;
    varying float vT; varying vec3 vW;
    float hatch(vec2 frag) {
      vec2 p = frag / uHatchPx;
      p.x += p.y * uSlant;
      float col = floor(p.x), fx = fract(p.x);
      float r1 = hash12(vec2(col, 3.1)), r2 = hash12(vec2(col, 7.7));
      // each column's speed held to a hundredth, so that in the 100 s the phase runs it moves a whole number of dashes: the wrap is unseen
      float sp = floor((9.0 + 3.0 * r2) * 100.0 + 0.5) / 100.0;
      float y = p.y / (5.0 + 4.0 * r1) + uPhase * sp + r2 * 13.0;
      float seg = fract(y);
      float on = smoothstep(0.0, 0.06, seg) * smoothstep(0.66, 0.52, seg);
      return on * (1.0 - smoothstep(0.16, 0.44, abs(fx - 0.5)));
    }
    void main() {
      float a1, a2, dk, bb, al; vec3 tn; vec3 bc = bowAt(gl_FragCoord.xy, a1, a2, dk, bb, al, tn);
      float h = hatch(gl_FragCoord.xy);
      // where the shower is (more than the drizzle), the veil is fuller
      float u = dot(vW.xz - vec2(${SC[0].toFixed(3)}, ${SC[1].toFixed(3)}), vec2(${SA[0].toFixed(5)}, ${SA[1].toFixed(5)}));
      float wet = mix(0.55, 1.0, smoothstep(uShowerL - 0.3, uShowerL + 0.3, u) * smoothstep(uShowerR + 0.3, uShowerR - 0.3, u));
      // the foot in the pot: the veil ends just over its mouth, so the coins keep their gold
      float foot = 1.0 - uBowF.x * smoothstep(0.955, 0.995, al);
      float amt = clamp(a1 + a2, 0.0, 1.2) * wet * foot, mask = canvasMask(gl_FragCoord.xy);
      // the wash's darker edge, at the band's outer and inner edges
      float ed = (exp(-pow(bb / 0.07, 2.0)) + exp(-pow((bb - 1.0) / 0.07, 2.0))) * step(0.001, a1);
    #if MODE == 0
      float a = uVeilA * pow(min(amt, 1.0), uVeilPow) * (0.74 + 0.26 * h) * uBowG.y;
      vec3 c = tn * (1.0 - uBowF.z * ed);
      a = min(1.0, a * (1.0 + 0.6 * uBowF.z * ed));
      float ad = dk * 0.16 * (0.6 + 0.4 * h);
      vec3 col = (c * a + vec3(0.008, 0.009, 0.011) * ad) / max(a + ad, 1e-4);
      float aa = clamp(a + ad, 0.0, 1.0) * mask;
      if (aa < 0.003) discard;
      gl_FragColor = vec4(viaAlpha(col, aa), aa);
    #else
      gl_FragColor = vec4(fullOf(bc) * clamp(a1 + a2, 0.0, 2.0) * wet * foot * (0.6 + 0.4 * h) * uGlowK * mask, 1.0);
    #endif
    }`;
  // Splash crowns and steam: soft billboards. Kind 0 a crown (a thin cup with points on its rim), 1 a wisp of steam.
  const SOFT_VERT = `
    attribute vec4 iS, iT;
    varying vec2 vP; varying vec4 vT;
    void main() {
      if (iS.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vec4 mv = viewMatrix * vec4(iS.xyz, 1.0);
      if (iT.y < 0.5) mv.xy += vec2(position.x, position.y * 0.5 + 0.5) * iS.w;
      else mv.xy += position.xy * iS.w * vec2(0.75, 1.0);
      gl_Position = projectionMatrix * mv;
      vP = position.xy; vT = iT;
    }`;
  const SOFT_FRAG = `
    ${MASKS}
    ${NOISE_GLSL}
    ${ALPHA_GLSL}
    uniform vec3 uRainC;
    varying vec2 vP; varying vec4 vT;
    void main() {
      float a; vec3 col;
      if (vT.y < 0.5) {
        vec2 p = vec2(vP.x, vP.y * 0.5 + 0.5);
        float g = vT.x, w = (0.18 + 0.62 * p.y) * (0.45 + 0.55 * g);
        float wall = 1.0 - smoothstep(0.05, 0.16, abs(abs(p.x) - w));
        float top = (0.35 + 0.55 * g) * (0.82 + 0.18 * cos(p.x * 21.0 + vT.w * 9.0));
        a = wall * smoothstep(top + 0.04, top - 0.08, p.y) * smoothstep(0.0, 0.08, p.y) * vT.z;
        col = uRainC * 1.05;
      } else {
        float r = length(vP), n = vnoise(vP * 2.5 + vT.w * 17.0 + vec2(0.0, -vT.x * 2.0));
        a = (1.0 - smoothstep(0.15, 1.0, r)) * (0.45 + 0.55 * n) * vT.z;
        col = vec3(0.94, 0.95, 0.96);
      }
      a *= canvasMask(gl_FragCoord.xy);
      if (a < 0.003) discard;
      gl_FragColor = vec4(viaAlpha(col, a), a);
    }`;
  // Halos: soft discs of added light (the pot's glow, the luck's).
  const HALO_VERT = `
    attribute vec4 iH; attribute vec3 iHC;
    varying vec2 vQ; varying vec3 vC;
    void main() {
      vec4 mv = viewMatrix * vec4(iH.xyz, 1.0);
      mv.xy += position.xy * iH.w;
      vQ = position.xy; vC = iHC;
      gl_Position = projectionMatrix * mv;
      if (iH.w <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const HALO_FRAG = `
    ${MASKS}
    varying vec2 vQ; varying vec3 vC;
    void main() { float d2 = dot(vQ, vQ); if (d2 > 1.0) discard; float g = (0.6 * exp(-d2 * 7.0) + 0.4 * exp(-d2 * 2.2)) * (1.0 - d2); gl_FragColor = vec4(vC * g * canvasMask(gl_FragCoord.xy), 1.0); }`;
  // The sun's sweep, for every lit solid: the key's own strength behind the front (left of it), uAhead of that ahead; a warm band at it.
  const SUN_VERT_DECL = 'varying float vSunU;';
  const SUN_VERT = `
    {
      vec4 sunW = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      sunW = instanceMatrix * sunW;
    #endif
      sunW = modelMatrix * sunW;
      vSunU = dot(sunW.xz - vec2(${SC[0].toFixed(3)}, ${SC[1].toFixed(3)}), vec2(${SA[0].toFixed(5)}, ${SA[1].toFixed(5)}));
    }`;
  const SUN_FRAG_DECL = 'varying float vSunU; uniform vec3 uSun, uWarm;';
  const SUN_FRAG = `
    {
      float sm = mix(uSun.y, 1.0, 1.0 - smoothstep(uSun.x - 0.3, uSun.x + 0.3, vSunU));
      float bx = (vSunU - uSun.x) / 0.55, bd = uSun.z * exp(-bx * bx);
      vec3 kk = vec3(sm) * mix(vec3(1.0), uWarm, bd);
      reflectedLight.directDiffuse *= kk; reflectedLight.directSpecular *= kk;
    }`;

  // ── The look ────────────────────────────────────────────────────────────────
  const LINGER = 0.001;                     // the kit's afterglow fades the last frames' light by this many more seconds: none lingers (rain would comb)
  const KEY_DIR = [-0.5, Math.tan(25 * RAD) * Math.hypot(0.5, 0.86), 0.86];   // the sun over the viewer's left shoulder, 25 degrees up

  // ── The scene ───────────────────────────────────────────────────────────────
  function definition() {
    const ID = 'st-patricks-shamrocks';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const day = createField(SEED, true);   // laid out once, in build(), for the page it is on
    const sent = createSheet();
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(VOICES);
    const cutStubs = () => stubs, ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: Infinity, W: 1000, H: 1000, scale: 1, cut: cutStubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, slow: 0, kick: 0, burst: 0, beat: false, bands, treble: 0, pitch: -1, told: false, clear: 0, aspect: ASPECTS[0], density: 50, sat: 0.6, gold: 50, drift: 1 };
    const frame = { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() };
    let THREE = null, HX = null, machine = null, camera = null, U = null, parts = null, lastNow = null;
    let wallMesh = null, coinMesh = null, leafGeo = null, stalkGeo = null, headGeo = null, rainGeo = null, veilGeo = null, softGeo = null, haloGeo = null, potGroup = null, key = null, potLight = null;
    let laidWas = -1, coinWas = 0;
    // What the checks read. level, flame, slow, kick, burst, beat: the kit's this frame. clock: seconds the scene has been live. steps:
    // steps taken this frame. phase: the shatter machine's state; thumps, jostles, resets: what it has said. screen and aspect: the canvas's
    // height and shape as last drawn; framed: how many times the camera's numbers were worked out.
    const s = { level: 0, flame: 0, slow: 0, kick: 0, burst: 0, beat: false, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, resets: 0, gaps: 0, screen: 0, aspect: 0, framed: 0, pitch: -1, clear: 0, treble: 0, sens: 50, place: [0, 0, 1] };

    function readSettings() {
      how.density = densityOf(knob('shamrockDensity', 50)); how.sat = saturationOf(knob('rainbowSaturation', 60)); how.gold = goldOf(knob('goldRate', 50)); how.drift = driftOf(knob('cameraDrift', 50));
      s.sens = showerOf(knob('showerSensitivity', 50));
    }
    // three.js's own material with the scene's pieces of shader (and its own program), faded at the canvas's edge.
    function patch(m, name, o) {
      m.transparent = true;
      m.customProgramCacheKey = () => 'shamrocks-' + name;
      m.onBeforeCompile = (sh) => {
        for (const k2 of Object.keys(U)) sh.uniforms[k2] = U[k2];
        let vs = sh.vertexShader, fs = sh.fragmentShader;
        vs = vs.replace('#include <common>', '#include <common>\n' + (o.vdecl || '') + '\n' + (o.sun ? SUN_VERT_DECL : ''));
        if (o.vnormal) vs = vs.replace('#include <beginnormal_vertex>', o.vnormal);
        if (o.vbegin) vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vbegin);
        if (o.sun) vs = vs.replace('#include <project_vertex>', '#include <project_vertex>\n' + SUN_VERT);
        fs = fs.replace('#include <common>', '#include <common>\n' + MASKS + '\n' + (o.fdecl || '') + '\n' + (o.sun ? SUN_FRAG_DECL : ''));
        if (o.color) fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
        if (o.rough) fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
        if (o.metal) fs = fs.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + o.metal);
        if (o.emissive) fs = fs.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emissive);
        if (o.sun) fs = fs.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + SUN_FRAG);
        if (o.opaque) fs = fs.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + o.opaque);
        fs = fs.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= canvasMask(gl_FragCoord.xy);');
        sh.vertexShader = vs; sh.fragmentShader = fs;
      };
      return m;
    }
    // A small cube of light for the polished things: a pale grey-blue soft-day sky, a warm low sun behind the viewer's left, green below.
    function envCube(k) {
      const face = (top, bot, spot) => {
        const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, top); g.addColorStop(0.55, bot); g.addColorStop(1, '#141a10');
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        if (spot) { const r = x.createRadialGradient(spot[0], spot[1], 0, spot[0], spot[1], spot[2]); r.addColorStop(0, spot[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }
        return c;
      };
      const t = k.keep(new THREE.CubeTexture([
        face('#b8c4d0', '#56604e', null),
        face('#d8d4c8', '#5a6048', [44, 26, 20, 'rgba(255,240,214,1)']),
        face('#e4ecf4', '#c8d6e6', null),
        face('#2a3a20', '#18200f', null),
        face('#d4d2c8', '#56604e', [18, 24, 18, 'rgba(255,240,214,0.95)']),
        face('#aab6c4', '#4a5444', null),
      ]));
      t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      return t;
    }
    // ── Geometry ──
    function turfGeometry() {
      const NU = 140, NV = 50, U0 = SHALF[0] + 0.08, V0 = SHALF[1] + 0.08;
      const pos = [], st = [], idx = [];
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const u = -U0 + 2 * U0 * i / NU, v = -V0 + 2 * V0 * j / NV;
        fromUV(u, v, P2);
        pos.push(P2[0], groundUV(u, v), P2[1]); st.push(u, v, edgeOf(u, v));
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aStrip', new THREE.Float32BufferAttribute(st, 3)); g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    // A unit block with rounded edges, subdivided so the stone's own noise can bend it.
    function stoneGeometry() {
      const g = new THREE.BoxGeometry(1, 1, 1, 8, 5, 5), p = g.attributes.position, nn = g.attributes.normal, r = 0.12, v = new THREE.Vector3(), inner = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i);
        inner.set(clamp(v.x, -0.5 + r, 0.5 - r), clamp(v.y, -0.5 + r, 0.5 - r), clamp(v.z, -0.5 + r, 0.5 - r));
        const d = v.clone().sub(inner); const l = d.length() || 1; d.divideScalar(l);
        p.setXYZ(i, inner.x + d.x * r, inner.y + d.y * r, inner.z + d.z * r); nn.setXYZ(i, d.x, d.y, d.z);
      }
      return g;
    }
    // The pot: a lathe up the outside from the foot, over the worn rim and down the inside.
    function potGeometry() {
      return new THREE.LatheGeometry(POT_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 40);
    }
    // A coin of radius 1: a plain disc with a raised rim, lying flat.
    function coinGeometry() {
      const prof = [[0, -0.07], [0.8, -0.07], [0.84, -0.1], [0.98, -0.1], [1, -0.08], [1, 0.08], [0.98, 0.1], [0.84, 0.1], [0.8, 0.07], [0, 0.07]];
      return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24);
    }
    // Four leaflets (the fourth only for a four-leaf), each a polar fan from its base: broad, its tip notched; finer than the spike's.
    function leafletGeometry(g) {
      const NR = 5, NA = 18, FMAX = 84 * RAD, pos = [], lf = [], idx = [];
      const Rof = (f) => Math.pow(Math.cos(f), 1.55) * (1 - 0.1 * Math.exp(-Math.pow(f / 0.14, 2))) * 1.08;
      for (let leaf = 0; leaf < 4; leaf++) {
        const base = pos.length / 3;
        pos.push(0, 0, 0); lf.push(0, 0, leaf);
        for (let k = 1; k <= NR; k++) for (let j = 0; j <= NA; j++) {
          const f = -FMAX + 2 * FMAX * j / NA, rr = Rof(f) * k / NR;
          const x = rr * Math.cos(f), y = rr * Math.sin(f);
          pos.push(x, 0, y); lf.push(x, y, leaf);
        }
        const at = (k, j) => base + 1 + (k - 1) * (NA + 1) + j;
        for (let j = 0; j < NA; j++) idx.push(base, at(1, j), at(1, j + 1));
        for (let k = 1; k < NR; k++) for (let j = 0; j < NA; j++) idx.push(at(k, j), at(k + 1, j), at(k, j + 1), at(k, j + 1), at(k + 1, j), at(k + 1, j + 1));
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 1 ? 1 : 0)), 3));
      g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(lf, 3));
      g.setIndex(idx);
    }
    const dyn = (arr, w) => new THREE.InstancedBufferAttribute(arr, w).setUsage(THREE.DynamicDrawUsage);
    const fixed = (arr, w) => new THREE.InstancedBufferAttribute(arr, w);
    function plantAttrs(g, base, shape, state, fx) {
      g.setAttribute('iBase', fixed(base, 4)); g.setAttribute('iShape', fixed(shape, 4)); g.setAttribute('iState', dyn(state, 4)); g.setAttribute('iFx', dyn(fx, 4));
      g.instanceCount = 0;
    }
    const STALK_TOP = 'vec3 top = vec3(sin(iState.y) * iShape.x, iShape.x * cos(iState.y) * cos(iState.z) + iFx.w, sin(iState.z) * iShape.x);';

    function build(k) {
      THREE = k.THREE; camera = k.camera; HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(17) });
      readSettings();
      const c3 = typeof document !== 'undefined' && document.getElementById ? document.getElementById('vizCanvas3D') : null, ch0 = c3 ? c3.clientHeight : 0;
      if (ch0 > 0) { s.screen = ch0; s.aspect = c3.clientWidth / ch0; }
      day.small = ch0 > 0 && ch0 < SMALL_H ? 1 : 0;
      lay(day); snapLooks(day, how); warmUp(day);
      const F = frameFor(day.small); frame.width = F.width; frame.height = F.height;
      const scene = k.scene, V3 = (c) => new THREE.Vector3(c[0], c[1], c[2]);
      U = {
        uRes: { value: new THREE.Vector2(1728, 624) }, uAspect: { value: 1728 / 624 }, uCH: { value: 624 },
        uBowC: { value: new THREE.Vector4(0, -1, 2, 0.2) }, uBowA: { value: new THREE.Vector4(0.3, 2.8, 0, 0) }, uBowD: { value: new THREE.Vector4(1, 0, 0, 0) }, uBowE: { value: new THREE.Vector4(0, 0, 2, -2) }, uBowF: { value: new THREE.Vector4(0, LOOK.blend, LOOK.edge, 0) }, uBowG: { value: new THREE.Vector4(BOW.R2, LOOK.ghostVeil, 0, 0) },
        uStopC: { value: STOPS.map((c) => V3(c)) }, uStopT: { value: STOPS.map((c) => V3(c)) }, uStopS: { value: new Array(VOICES).fill(0.6) }, uStopE: { value: Array.from({ length: VOICES + 1 }, (_, i) => i / VOICES) },
        uVel: { value: new THREE.Vector3(Math.sin(SLANT), -Math.cos(SLANT), 0) }, uMinW: { value: 1 }, uMinL: { value: 3 }, uTop: { value: RAIN_TOP }, uIn: { value: RAIN_IN },
        uRainC: { value: V3(RAIN_C) }, uBowStreakA: { value: LOOK.streakA }, uGlowK: { value: LOOK.glow }, uSatBoost: { value: 1 },
        uVeilA: { value: LOOK.veilA }, uVeilPow: { value: LOOK.veilPow }, uPhase: { value: 0 }, uHatchPx: { value: 3.5 }, uSlant: { value: Math.tan(SLANT) }, uShowerL: { value: -9 }, uShowerR: { value: 9 },
        uSun: { value: new THREE.Vector3(99, 1, 0) }, uWarm: { value: V3([1.55, 1.28, 0.85]) },
        uWetC: { value: V3(lin(hex(0x3c3c3a))) }, uKeyDir: { value: new THREE.Vector3(...KEY_DIR).normalize() }, uKeyI: { value: 1 }, uSparkle: { value: 0 },
        uPool: { value: 0 }, uPotGlow: { value: 0 }, uLuckC: { value: V3(lin([255, 214, 120])) }, uDewBow: { value: new THREE.Vector4(0, 0, 0, 0) },
      };
      const shader = (vertexShader, fragmentShader, extra) => k.keep(new THREE.ShaderMaterial(Object.assign({ vertexShader, fragmentShader, uniforms: U }, extra)));
      const env = envCube(k);

      // ── The light: a warm low sun over the viewer's left shoulder, a cool sky fill, a pale rim from behind right; at the knock a light in the pot ──
      key = new THREE.DirectionalLight(0xfff0d6, 1);
      const kd = new THREE.Vector3(...KEY_DIR).normalize();
      key.position.set(-0.2 + kd.x * 9, 0.2 + kd.y * 9, -0.2 + kd.z * 9); key.target.position.set(-0.2, 0.2, -0.2);
      key.castShadow = true; key.shadow.mapSize.set(512, 512);
      const sc = key.shadow.camera; sc.left = -3.0; sc.right = 3.0; sc.top = 1.5; sc.bottom = -1.5; sc.near = 3; sc.far = 16; sc.updateProjectionMatrix();
      key.shadow.bias = -0.0015; key.shadow.normalBias = 0.025;
      const hemi = new THREE.HemisphereLight(0xc8d6e6, 0x2a3a20, 1.25);
      const rim = new THREE.DirectionalLight(0xe8eefa, 1.4); rim.position.set(4.5, 2.2, -5.5); rim.target.position.set(0, 0.2, 0);
      potLight = new THREE.PointLight(0xffc060, 0, 1.6, 2);
      scene.add(key, key.target, hemi, rim, rim.target, potLight);

      // ── The turf: its outer 0.4 feathered, a little light of its own at the rim (so over a light page it fades with no dark band) ──
      const turfMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 }), 'turf', {
        vdecl: 'attribute vec3 aStrip; varying vec3 vStrip;', vbegin: 'vStrip = aStrip;',
        fdecl: `${NOISE_GLSL}\n${ALPHA_GLSL}\nvarying vec3 vStrip;`,
        color: `
          vec2 w = vStrip.xy;
          float n1 = fbm2(w * vec2(3.0, 5.0)), n2 = vnoise(w * vec2(70.0, 26.0)), n3 = vnoise(w * 13.0 + 4.0);
          vec3 tc = mix(${v3(lin(hex(0x3d6b2c)))}, ${v3(lin(hex(0x57873a)))}, smoothstep(0.3, 0.75, n1));
          tc = mix(tc, vec3(0.13, 0.17, 0.035), 0.35 * smoothstep(0.62, 0.8, n3));
          tc *= 0.82 + 0.3 * n2;
          tc = mix(tc, vec3(0.045, 0.035, 0.02), 0.5 * smoothstep(0.86, 0.95, vnoise(w * 31.0 + 9.0)));
          diffuseColor.rgb = tc;
          diffuseColor.a = smoothstep(0.0, ${glf(FEATHER)}, vStrip.z);`,
        emissive: 'totalEmissiveRadiance += diffuseColor.rgb * 0.45 * (1.0 - smoothstep(0.0, 0.4, vStrip.z));',
        opaque: 'gl_FragColor.rgb = viaAlpha(gl_FragColor.rgb, gl_FragColor.a);',
        sun: true,
      }));
      const turf = new THREE.Mesh(k.keep(turfGeometry()), turfMat);
      turf.receiveShadow = true; turf.renderOrder = 1;

      // ── The wall: noise-bent blocks, one instanced mesh ──
      const sg = k.keep(stoneGeometry());
      sg.setAttribute('iStone', dyn(sent.stoneA, 4)); sg.setAttribute('iDim', fixed(sent.stoneDim, 3));
      const stoneMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0, envMap: env, envMapIntensity: 0.55 }), 'stone', {
        vdecl: `${NOISE_GLSL}\nattribute vec4 iStone; attribute vec3 iDim; varying vec4 vStone; varying vec3 vSP, vSN;
          float stoneD(vec3 p) { return vnoise3(p * 9.0 + iStone.x * 31.0) * 0.6 + vnoise3(p * 23.0 + iStone.x * 7.0) * 0.4 - 0.5; }`,
        vnormal: `
          vec3 sp = position * iDim, sn = normal;
          float amp = iStone.y > 1.5 ? 0.0 : 0.024;
          float d0 = stoneD(sp);
          vec3 gr = vec3(stoneD(sp + vec3(0.01, 0, 0)) - d0, stoneD(sp + vec3(0, 0.01, 0)) - d0, stoneD(sp + vec3(0, 0, 0.01)) - d0) / 0.01;
          vec3 snS = normalize(sn / iDim);
          vec3 dispL = snS * d0 * amp / iDim;
          vec3 nS = normalize(snS - amp * (gr - dot(gr, snS) * snS));
          vec3 objectNormal = nS * iDim;
          vStone = iStone; vSP = sp; vSN = sn;`,
        vbegin: 'transformed += dispL;',
        fdecl: `${NOISE_GLSL}\nvarying vec4 vStone; varying vec3 vSP, vSN; uniform vec3 uWetC, uKeyDir; uniform float uKeyI;`,
        color: `
          float sd = vStone.x, kind = vStone.y, wet = vStone.z;
          vec3 base = ${v3(lin(hex(0x9a978f)))} * (0.82 + 0.32 * fract(sd * 7.31));
          base *= vec3(1.0 + 0.06 * (fract(sd * 3.7) - 0.5), 1.0, 1.0 - 0.06 * (fract(sd * 5.3) - 0.5));
          vec3 p = vSP + sd * 13.0;
          float n = vnoise3(p * 14.0), pit = vnoise3(p * 60.0);
          vec3 c = base * (0.78 + 0.34 * n) * (0.85 + 0.15 * smoothstep(0.2, 0.6, pit));
          float up = smoothstep(-0.2, 0.8, vSN.y), ln = vnoise3(p * 24.0 + 3.0) * 0.6 + vnoise3(p * 61.0) * 0.4;
          float lt = 0.7 - 0.07 * up - 0.04 * step(0.5, vStone.w);
          float lichen = smoothstep(lt, lt + 0.035, ln) * step(0.35, fract(sd * 13.7));
          vec3 lc = mix(${v3(lin(hex(0xd8c45a)))}, ${v3(lin(hex(0xd07a2c)))}, step(0.7, vnoise3(p * 9.0 + 11.0)));
          lc = mix(lc, vec3(0.62, 0.64, 0.6), step(0.55, vnoise3(p * 7.0 + 5.0)) * 0.6);
          c = mix(c, lc * (0.8 + 0.3 * n), lichen * 0.7);
          if (kind > 1.5) c = vec3(0.012, 0.012, 0.011);
          c = mix(c, mix(uWetC, c * 0.42, 0.3), wet * (1.0 - 0.35 * lichen));
          diffuseColor.rgb = c;`,
        rough: 'roughnessFactor = vStone.y > 1.5 ? 1.0 : mix(0.86, 0.2, vStone.z);',
        emissive: `
          { vec3 Vv = normalize(vViewPosition); vec3 Nn = normal; vec3 Lv = normalize((viewMatrix * vec4(uKeyDir, 0.0)).xyz);
            float sh = pow(max(dot(reflect(-Vv, Nn), Lv), 0.0), 28.0) * vStone.z * uKeyI * 0.55 * (vStone.y > 1.5 ? 0.0 : 1.0);
            totalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * sh; }`,
        sun: true,
      }));
      wallMesh = new THREE.InstancedMesh(sg, stoneMat, MAXSTONES);
      wallMesh.instanceMatrix = new THREE.InstancedBufferAttribute(sent.stoneM, 16);
      wallMesh.castShadow = true; wallMesh.receiveShadow = true; wallMesh.count = 0;

      // ── The pot: dull iron, a rust bloom, a worn rim; its legs; the heap's dome under the coins ──
      potGroup = new THREE.Group();
      const ironMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.65, envMap: env, envMapIntensity: 0.8, side: THREE.DoubleSide }), 'iron', {
        vdecl: 'varying vec3 vPP;', vbegin: 'vPP = position;',
        fdecl: `${NOISE_GLSL}\nvarying vec3 vPP; uniform float uPotGlow;`,
        color: `
          vec3 p = vPP * 9.0;
          float rust = smoothstep(0.62, 0.8, vnoise3(p * 2.2) * 0.6 + vnoise3(p * 6.0) * 0.4) * (0.25 + 0.75 * smoothstep(0.3, 0.05, vPP.y)) * 0.8;
          float worn = smoothstep(${(POT_H - 0.035).toFixed(3)}, ${POT_H.toFixed(3)}, vPP.y) * step(${(POT_MOUTH - 0.012).toFixed(3)}, length(vPP.xz));
          vec3 iron = ${v3(lin(hex(0x1d1c1e)))} * (0.85 + 0.3 * vnoise3(p * 3.0));
          vec3 c = mix(iron, ${v3(lin(hex(0x6b3a22)))} * (0.7 + 0.5 * vnoise3(p * 7.0)), rust);
          c = mix(c, vec3(0.2, 0.19, 0.18), worn);
          diffuseColor.rgb = c;
          float potRust = rust, potWorn = worn;`,
        rough: 'roughnessFactor = mix(mix(0.55, 0.92, potRust), 0.3, potWorn);',
        metal: 'metalnessFactor = mix(mix(0.7, 0.1, potRust), 0.95, potWorn);',
        emissive: 'totalEmissiveRadiance += vec3(1.0, 0.62, 0.22) * uPotGlow * 0.18 * smoothstep(0.3, 0.42, vPP.y) * step(length(vPP.xz), 0.235);',
        sun: true,
      }));
      ironMat.forceSinglePass = true;
      const body = new THREE.Mesh(k.keep(potGeometry()), ironMat);
      body.castShadow = true; body.receiveShadow = true;
      potGroup.add(body);
      const legGeo = k.keep(new THREE.CylinderGeometry(0.022, 0.012, 0.09, 8));
      for (let i = 0; i < 3; i++) {
        const leg = new THREE.Mesh(legGeo, ironMat), a = i * TAU / 3 + 0.4;
        leg.position.set(Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15); leg.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        leg.castShadow = true; potGroup.add(leg);
      }
      const gold = new THREE.Color().setRGB(...lin(hex(0xd9a846)));
      const domeMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: gold, roughness: 0.42, metalness: 1, envMap: env, envMapIntensity: 0.95, emissive: gold.clone().multiplyScalar(0.05) }), 'dome',
        { fdecl: 'uniform float uPotGlow;', emissive: 'totalEmissiveRadiance += vec3(1.0, 0.66, 0.26) * uPotGlow * 0.14;', sun: true }));
      const heapDome = new THREE.Mesh(k.keep(new THREE.SphereGeometry(1, 24, 8, 0, TAU, 0, Math.PI / 2)), domeMat);
      heapDome.scale.set(POT_MOUTH * 0.98, 0.055, POT_MOUTH * 0.98); heapDome.position.set(0, POT_H - 0.012, 0);
      potGroup.add(heapDome);

      // ── The coins: plain discs with a raised rim, their shades held to gold (the heap and the loose ones, one instanced mesh) ──
      const cg = k.keep(coinGeometry());
      cg.setAttribute('iCoin', dyn(sent.coinA, 4));
      const coinMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: gold, roughness: 0.3, metalness: 1, envMap: env, envMapIntensity: 0.95, emissive: gold.clone().multiplyScalar(0.06) }), 'coin', {
        vdecl: 'attribute vec4 iCoin; varying vec4 vCoin; varying float vCR;', vbegin: 'vCoin = iCoin; vCR = length(position.xz);',
        fdecl: `varying vec4 vCoin; varying float vCR; uniform float uPotGlow, uPool; uniform vec3 uStopC[8];`,
        color: `
          float rimz = smoothstep(0.8, 0.9, vCR);
          diffuseColor.rgb *= mix(0.95 + 0.1 * fract(vCoin.w * 9.1), 1.06, rimz);
          diffuseColor.rgb = mix(diffuseColor.rgb, ${v3(lin(hex(0x8a6420)))}, smoothstep(0.97, 1.0, vCR) * 0.45);`,
        rough: 'roughnessFactor = mix(0.36, 0.22, smoothstep(0.8, 0.9, vCR));',
        emissive: `
          { float rimz = smoothstep(0.82, 0.92, vCR);
            totalEmissiveRadiance += vec3(1.0, 0.85, 0.5) * vCoin.x * rimz * 1.6;
            totalEmissiveRadiance += vec3(1.0, 0.68, 0.28) * uPotGlow * vCoin.y * 0.16;
            int hi = int(mod(floor(vCoin.w * 8.0), 8.0));
            vec3 pc = uStopC[0];
            for (int i = 0; i < 8; i++) if (i == hi) pc = uStopC[i];
            totalEmissiveRadiance += pc * uPool * vCoin.y; }`,
        sun: true,
      }));
      coinMesh = new THREE.InstancedMesh(cg, coinMat, HEAPMAX + LOOSE);
      coinMesh.instanceMatrix = dyn(sent.coinM, 16); coinMesh.receiveShadow = true; coinMesh.count = 0;

      // ── The clover: leaflets (one instanced draw, folding in the vertex shader, the dew bead in its own shader), stalks, heads ──
      leafGeo = k.keep(new THREE.InstancedBufferGeometry());
      leafletGeometry(leafGeo);
      plantAttrs(leafGeo, sent.leafBase, sent.leafShape, sent.leafState, sent.leafFx);
      const leafMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.35 }), 'leaf', {
        vdecl: `attribute vec3 aLeaf; attribute vec4 iBase, iShape, iState, iFx; varying vec3 vLeaf; varying vec4 vFx, vShape; varying float vFold, vDew;
          uniform vec4 uDewBow;
          vec3 leafAt(vec3 l, out vec3 nrm) {
            float four = iState.w, fold = iState.x, idx = l.z, luck = iFx.z;
            float ang = iBase.w + mix(idx * 2.0944, idx * 1.5708, four);
            float th = fold * 1.25;
            float side = sign(l.y);
            vec3 q = vec3(l.x, l.y * cos(th), abs(l.y) * sin(th));
            vec3 n = vec3(0.0, -side * sin(th), cos(th));
            float pitch = mix(0.18, -0.32, clamp(fold / 0.7, 0.0, 1.0)) + 0.17 * luck;
            float cp = cos(pitch), sp = sin(pitch);
            q = vec3(q.x * cp - q.z * sp, q.y, q.x * sp + q.z * cp);
            n = vec3(n.x * cp - n.z * sp, n.y, n.x * sp + n.z * cp);
            float ca = cos(ang), sa = sin(ang);
            vec3 along = vec3(ca, 0.0, -sa), across = vec3(-sa, 0.0, -ca);
            nrm = normalize(along * n.x + across * n.y + vec3(0.0, n.z, 0.0));
            vec3 off = (along * q.x + across * q.y + vec3(0.0, q.z, 0.0)) * iShape.y * (idx > 2.5 ? four : 1.0) * iFx.x;
            float face = 0.95 * luck, cf = cos(face), sf = sin(face);   // the luck turns its face to the viewer
            off = vec3(off.x, off.y * cf - off.z * sf, off.y * sf + off.z * cf);
            nrm = vec3(nrm.x, nrm.y * cf - nrm.z * sf, nrm.y * sf + nrm.z * cf);
            ${STALK_TOP}
            return iBase.xyz + top + off;
          }`,
        vnormal: 'vec3 leafN; vec3 leafP = leafAt(aLeaf, leafN); vec3 objectNormal = leafN; vLeaf = aLeaf; vFx = iFx; vShape = iShape; vFold = iState.x; vDew = uDewBow.w * smoothstep(0.7, 0.15, distance(iBase.xz, uDewBow.xz));',
        vbegin: 'transformed = leafP;',
        fdecl: `${NOISE_GLSL}\nvarying vec3 vLeaf; varying vec4 vFx, vShape; varying float vFold, vDew; uniform vec3 uLuckC; uniform vec3 uStopC[8];`,
        color: `
          float sd = vShape.z;
          vec2 l = vLeaf.xy;
          vec3 top = mix(${v3(lin(hex(0x2e6a2a)))}, ${v3(lin(hex(0x4a8c38)))}, fract(sd * 5.37)) * (0.9 + 0.2 * vnoise(l * 18.0 + sd * 40.0));
          float chev = 1.0 - smoothstep(0.035, 0.075, abs(l.x - (0.36 + 0.62 * abs(l.y))));
          top = mix(top, ${v3(lin(hex(0x9cc48a)))}, chev * 0.8 * step(0.12, l.x));
          top *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.018, abs(l.y))) * step(0.08, l.x);
          vec3 under = ${v3(lin(hex(0x6f9c62)))} * (0.92 + 0.12 * vnoise(l * 14.0 + sd * 9.0));
          vec3 c = gl_FrontFacing ? top : under;
          c *= mix(0.72, 1.0, smoothstep(0.0, 0.25, l.x));
          diffuseColor.rgb = c;
          float bd = length(l - vec2(0.09, 0.0)) / 0.085;
          float onBead = (1.0 - smoothstep(0.85, 1.0, bd)) * step(vLeaf.z, 0.5) * step(0.5, vFx.x);
          diffuseColor.rgb = mix(diffuseColor.rgb, c * 0.45 + vec3(0.06, 0.08, 0.07), onBead * smoothstep(0.55, 0.95, bd));
          diffuseColor.rgb = mix(diffuseColor.rgb, c * 1.5 + vec3(0.12), onBead * (1.0 - smoothstep(0.0, 0.55, bd)) * 0.5);
          float leafBead = onBead, leafRimK = vFx.z, leafUnder = gl_FrontFacing ? 0.0 : 1.0;`,
        rough: 'roughnessFactor = gl_FrontFacing ? 0.55 : 0.8;',
        emissive: `
          { vec2 lb = vLeaf.xy - vec2(0.09, 0.0) + vec2(0.03, -0.03);
            float hl = (1.0 - smoothstep(0.0, 0.035, length(lb))) * leafBead;
            vec3 bc = vec3(1.0, 0.98, 0.94);
            // the dewbow: by the bow's right foot a twinkling bead glints in one of its colours, the whole bead (its highlight alone is
            // under a pixel on the 1920 page)
            if (vDew > 0.001) { int hi = int(mod(floor(vShape.z * 47.0), 8.0)); vec3 dc = uStopC[0]; for (int i = 0; i < 8; i++) if (i == hi) dc = uStopC[i];
              bc = mix(bc, dc * 1.6, vDew * vFx.y); totalEmissiveRadiance += dc * leafBead * vDew * vFx.y * 0.9; }
            totalEmissiveRadiance += bc * hl * (0.35 + 2.2 * vFx.y);
            // a folded leaflet's underside, lit through (pale, as a leaf against the light), so a dozing sprig is no dark bow-tie
            totalEmissiveRadiance += diffuseColor.rgb * leafUnder * (0.18 + 0.32 * clamp(vFold / 0.7, 0.0, 1.0));
            // the luck's thin gold rim of light
            float rr = smoothstep(0.7, 0.95, length(vLeaf.xy - vec2(0.42, 0.0)) / 0.5);
            totalEmissiveRadiance += uLuckC * rr * leafRimK * 3.0; }`,
        sun: true,
      }));
      leafMat.forceSinglePass = true;
      const leaves = new THREE.Mesh(leafGeo, leafMat);
      leaves.receiveShadow = true;
      stalkGeo = k.keep(new THREE.InstancedBufferGeometry());
      const stp = [], sti = [];
      for (let j = 0; j <= 4; j++) for (let a = 0; a < 4; a++) { const an = a * TAU / 4; stp.push(Math.cos(an), j / 4, Math.sin(an)); }
      for (let j = 0; j < 4; j++) for (let a = 0; a < 4; a++) { const i0 = j * 4 + a, i1 = j * 4 + (a + 1) % 4; sti.push(i0, i1, i0 + 4, i1, i1 + 4, i0 + 4); }
      stalkGeo.setAttribute('position', new THREE.Float32BufferAttribute(stp, 3)); stalkGeo.setIndex(sti);
      stalkGeo.setAttribute('normal', new THREE.Float32BufferAttribute(stp.map((v, i) => (i % 3 === 1 ? 0 : v)), 3));
      plantAttrs(stalkGeo, sent.stalkBase, sent.stalkShape, sent.stalkState, sent.stalkFx);
      const stalkMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(...lin([120, 160, 92])), roughness: 0.7, side: THREE.DoubleSide }), 'stalk', {
        vdecl: 'attribute vec4 iBase, iShape, iState, iFx;',
        vbegin: `{ float u = position.y; ${STALK_TOP}
          transformed = iBase.xyz + top * u + vec3(position.x, 0.0, position.z) * 0.0042 * iShape.w * iFx.x; }`,
        sun: true,
      }));
      stalkMat.forceSinglePass = true;
      const stalks = new THREE.Mesh(stalkGeo, stalkMat);
      stalks.receiveShadow = true;
      headGeo = k.keep(new THREE.InstancedBufferGeometry());
      const ico = k.keep(new THREE.IcosahedronGeometry(1, 2));
      headGeo.setAttribute('position', ico.attributes.position); headGeo.setAttribute('normal', ico.attributes.normal); if (ico.index) headGeo.setIndex(ico.index);
      plantAttrs(headGeo, sent.headBase, sent.headShape, sent.headState, sent.headFx);
      const headMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75 }), 'head', {
        vdecl: `${NOISE_GLSL}\nattribute vec4 iBase, iShape, iState, iFx; varying vec3 vHP;`,
        vnormal: 'vec3 objectNormal = normal; vHP = position;',
        vbegin: `{ ${STALK_TOP}
          float bump = 1.0 + 0.14 * (vnoise3(position * 5.0 + iShape.z * 30.0) - 0.5);
          transformed = iBase.xyz + top + vec3(0.0, iShape.y * 0.8, 0.0) + position * vec3(1.0, 0.92, 1.0) * iShape.y * bump * iFx.x; }`,
        fdecl: `${NOISE_GLSL}\nvarying vec3 vHP;`,
        color: `
          float fl = vnoise3(vHP * 9.0);
          vec3 c = ${v3(lin(hex(0xf2efe6)))} * (0.78 + 0.3 * fl);
          c = mix(c, vec3(0.75, 0.42, 0.42), smoothstep(-0.1, -0.75, vHP.y) * 0.75);
          c = mix(c, vec3(0.3, 0.32, 0.22), smoothstep(-0.7, -0.98, vHP.y) * 0.6);
          diffuseColor.rgb = c;`,
        sun: true,
      }));
      const heads = new THREE.Mesh(headGeo, headMat);
      heads.receiveShadow = true;

      // ── The rain: instanced streaks, drawn twice ──
      rainGeo = k.keep(new THREE.InstancedBufferGeometry());
      rainGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); rainGeo.setIndex([0, 1, 2, 0, 2, 3]);
      rainGeo.setAttribute('iA', dyn(sent.rainA, 4)); rainGeo.setAttribute('iB', dyn(sent.rainB, 4)); rainGeo.instanceCount = 1;
      const rainSolid = new THREE.Mesh(rainGeo, shader(RAIN_VERT, RAIN_FRAG, { defines: { MODE: 0 }, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      const rainGlow = new THREE.Mesh(rainGeo, k.addLight(shader(RAIN_VERT, RAIN_FRAG, { defines: { MODE: 1 }, side: THREE.DoubleSide })));
      rainSolid.renderOrder = 4; rainGlow.renderOrder = 8;

      // ── The veil: one strip in the bow's place, drawn twice ──
      veilGeo = k.keep(new THREE.BufferGeometry());
      const vt = new Float32Array(2 * (VEIL_SEG + 1)), vi = [];
      for (let i = 0; i <= VEIL_SEG; i++) vt[2 * i] = vt[2 * i + 1] = -0.04 + 1.08 * i / VEIL_SEG;
      for (let i = 0; i < VEIL_SEG; i++) { const a = 2 * i; vi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      veilGeo.setAttribute('position', new THREE.BufferAttribute(sent.veil, 3).setUsage(THREE.DynamicDrawUsage)); veilGeo.setAttribute('aT', new THREE.BufferAttribute(vt, 1)); veilGeo.setIndex(vi);
      const veilSolid = new THREE.Mesh(veilGeo, shader(VEIL_VERT, VEIL_FRAG, { defines: { MODE: 0 }, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      const veilGlow = new THREE.Mesh(veilGeo, k.addLight(shader(VEIL_VERT, VEIL_FRAG, { defines: { MODE: 1 }, side: THREE.DoubleSide })));
      veilSolid.renderOrder = 3; veilGlow.renderOrder = 7;

      // ── Splash crowns and steam ──
      softGeo = k.keep(new THREE.InstancedBufferGeometry());
      softGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); softGeo.setIndex([0, 1, 2, 0, 2, 3]);
      softGeo.setAttribute('iS', dyn(sent.softA, 4)); softGeo.setAttribute('iT', dyn(sent.softT, 4)); softGeo.instanceCount = SPOOL;
      const soft = new THREE.Mesh(softGeo, shader(SOFT_VERT, SOFT_FRAG, { transparent: true, depthWrite: false }));
      soft.renderOrder = 5;

      // ── Halos ──
      haloGeo = k.keep(new THREE.InstancedBufferGeometry());
      haloGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); haloGeo.setIndex([0, 1, 2, 0, 2, 3]);
      haloGeo.setAttribute('iH', dyn(sent.halo, 4)); haloGeo.setAttribute('iHC', dyn(sent.haloC, 3)); haloGeo.instanceCount = HALOS;
      const halo = new THREE.Mesh(haloGeo, k.addLight(shader(HALO_VERT, HALO_FRAG, { depthTest: true, depthWrite: false })));
      halo.renderOrder = 9;

      scene.onBeforeRender = (r, sc2, cam) => frameOf(cam);   // before anything is drawn (the shadow pass too), from the camera as placed for this frame
      const all = [turf, wallMesh, potGroup, coinMesh, leaves, stalks, heads, rainSolid, rainGlow, veilSolid, veilGlow, soft, halo];
      for (const m of all) { m.frustumCulled = false; scene.add(m); }
      parts = { turf, wall: wallMesh, pot: potGroup, coins: coinMesh, leaves, stalks, heads, rainSolid, rainGlow, veilSolid, veilGlow, soft, halo };
      show();
    }

    // The field is dressed, and what was worked out is put on the scene.
    const range = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; };
    function show() {
      dress(sent, day);
      // what is fixed for a layout, sent again only when laid out again
      if (sent.laid !== laidWas) {
        laidWas = sent.laid;
        wallMesh.instanceMatrix.needsUpdate = true; wallMesh.geometry.attributes.iDim.needsUpdate = true;
        for (const g of [leafGeo, stalkGeo, headGeo]) { g.attributes.iBase.needsUpdate = true; g.attributes.iShape.needsUpdate = true; }
        potGroup.position.set(sent.potP[0], sent.potP[1], sent.potP[2]); potGroup.scale.setScalar(sent.potK);
      }
      wallMesh.count = sent.stoneN; range(wallMesh.geometry.attributes.iStone, sent.stoneN);
      coinMesh.count = sent.coinN;
      if (sent.coinN > 0 || coinWas > 0) { range(coinMesh.instanceMatrix, sent.coinN); range(coinMesh.geometry.attributes.iCoin, sent.coinN); }
      coinWas = sent.coinN;
      leafGeo.instanceCount = sent.leafN; range(leafGeo.attributes.iState, sent.leafN); range(leafGeo.attributes.iFx, sent.leafN);
      stalkGeo.instanceCount = sent.stalkN; range(stalkGeo.attributes.iState, sent.stalkN); range(stalkGeo.attributes.iFx, sent.stalkN);
      headGeo.instanceCount = sent.headN; range(headGeo.attributes.iState, sent.headN); range(headGeo.attributes.iFx, sent.headN);
      const rn = Math.max(1, sent.rainN);
      rainGeo.instanceCount = rn; range(rainGeo.attributes.iA, rn); range(rainGeo.attributes.iB, rn);
      range(softGeo.attributes.iS, SPOOL); range(softGeo.attributes.iT, SPOOL);
      range(haloGeo.attributes.iH, HALOS); range(haloGeo.attributes.iHC, HALOS);
      veilGeo.attributes.position.needsUpdate = true;
      // the bow, on the picture as Scene placement moves it (the camera's zoom and offset move a circle on the picture to a circle)
      const pl = (typeof timbreConfig !== 'undefined' && timbreConfig && timbreConfig.placement) || null;
      const zoom = pl && Number.isFinite(pl.size) ? pl.size / 100 : 1, ox = pl && Number.isFinite(pl.x) ? pl.x / 100 : 0, oy = pl && Number.isFinite(pl.y) ? pl.y / 100 : 0, asp = sent.aspect;
      s.place[0] = ox; s.place[1] = oy; s.place[2] = zoom;
      U.uBowC.value.set(zoom * sent.bowC[0] + ox * asp, zoom * sent.bowC[1] + oy, zoom * sent.bowC[2], zoom * sent.bowC[3]);
      U.uBowA.value.set(sent.bowA[0], sent.bowA[1], sent.bowA[2], sent.bowA[3]);
      U.uBowD.value.set(sent.bowD[0], sent.bowD[1], sent.bowD[2], sent.bowD[3]);
      U.uBowE.value.set(sent.bowE[0], sent.bowE[1], zoom * sent.bowE[2] + oy, zoom * sent.bowE[3] + oy);
      U.uBowF.value.set(sent.bowF[0], sent.bowF[1], sent.bowF[2], sent.bowF[3]);
      U.uBowG.value.set(sent.bowG[0], sent.bowG[1], sent.bowG[2], sent.bowG[3]);
      for (let i = 0; i < VOICES; i++) { U.uStopC.value[i].set(sent.stopC[3 * i], sent.stopC[3 * i + 1], sent.stopC[3 * i + 2]); U.uStopT.value[i].set(sent.stopT[3 * i], sent.stopT[3 * i + 1], sent.stopT[3 * i + 2]); U.uStopS.value[i] = sent.stopS[i]; }
      for (let i = 0; i <= VOICES; i++) U.uStopE.value[i] = sent.stopE[i];
      U.uSatBoost.value = sent.satBoost;
      U.uShowerL.value = day.stage !== NONE ? day.showerL : -9; U.uShowerR.value = day.stage !== NONE ? day.showerR : 9;
      U.uPhase.value = TimbreScene.phase(sent.phase, 100); U.uSparkle.value = sent.sparkle;
      U.uRainC.value.set(sent.rainC[0], sent.rainC[1], sent.rainC[2]);
      // the light
      key.color.setRGB(sent.keyC[0], sent.keyC[1], sent.keyC[2]); key.intensity = sent.keyI; U.uKeyI.value = sent.key;
      U.uSun.value.set(sent.sun[0], sent.sun[1], sent.sun[2]);
      potLight.intensity = sent.potLight; potLight.position.set(sent.potLightP[0], sent.potLightP[1], sent.potLightP[2]);
      U.uPotGlow.value = sent.potGlow; U.uPool.value = sent.pool;
      U.uDewBow.value.set(sent.dewBow[0], sent.dewBow[1], sent.dewBow[2], sent.dewBow[3]);
    }

    // What hangs on the camera, worked out as the scene starts to be drawn, so from the camera as the kit placed it for this very frame: the canvas's
    // size and shape; the rain's least width and length; the veil's hatch.
    function frameOf(cam) {
      const ch = cam.view && cam.view.fullHeight > 0 ? cam.view.fullHeight : 300, cw = cam.view && cam.view.fullWidth > 0 ? cam.view.fullWidth : 600, rs = TimbreScene.renderScale(ch);
      s.screen = ch; s.aspect = cam.aspect;
      U.uRes.value.set(cw * rs, ch * rs); U.uAspect.value = cam.aspect; U.uCH.value = ch * rs;
      U.uMinW.value = rs; U.uMinL.value = (ch < SMALL_H ? 5 : 3) * rs; U.uHatchPx.value = (ch < SMALL_H ? 2.2 : 3.5) * rs;
      s.framed++;
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the field stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      if (lastNow !== null && now - lastNow > 1000) { s.gaps++; heedGap(day, false); }
      lastNow = now;
      // The page: the canvas's height as last drawn (for the first frame, read from the canvas), the small page's layout and frame.
      if (!s.screen && typeof document !== 'undefined' && document.getElementById) { const c = document.getElementById('vizCanvas3D'), h = c ? c.clientHeight : 0; if (h > 0) { s.screen = h; s.aspect = c.clientWidth / h; } }
      const small = s.screen > 0 && s.screen < SMALL_H ? 1 : 0;
      fit(day, small);
      const F = frameFor(day.small); frame.width = F.width; frame.height = F.height;
      // The sound: each run of log bands, without Gain (the kit's level carries it); the kit's level, syllables, slow level, kick and
      // burst; the treble; the pitch and how clearly a voice.
      const heard = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame; s.slow = how.slow = audio.slow; s.kick = how.kick = audio.kick || 0; s.burst = how.burst = audio.burst || 0; s.beat = !!audio.beat;
      if (audio.beat) how.beat = true;
      how.mic = !!micActive; how.idle = !!cfgIdleAnim;
      const mb = typeof micBands !== 'undefined' && micBands && typeof micBands.treble === 'number' ? micBands : null;
      s.treble = how.treble = micActive ? (mb ? mb.treble : heard ? TimbreHelix.wide(heard).treble : 0) : 0;
      const gain = typeof cfgGain === 'number' ? cfgGain : 1;
      s.clear = how.clear = heard ? TimbreScene.clearOf(heard) : 0;
      s.pitch = how.pitch = heard ? pitchAbove(day, heard, gain, dt, how.clear) : -1;
      how.told = !!heard && TimbreScene.pitchOf(heard, gain) >= 0;
      how.aspect = s.aspect > 0 ? s.aspect : ASPECTS[0];
      readSettings();

      // The thump. The machine hears the peaks (its first 'shatter', then each a 'jostle'; none until the mic has been on 0.4 s), and
      // each is thump()'s: the sun-shower, or while the set piece is on or in its rest, an accent. The peak is the raw input level, before
      // Gain. With nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(s.sens);
      const event = heedMachine(day, machine, ask);
      if (event === 'shatter') s.thumps++;
      else if (event === 'jostle') s.jostles++;
      else if (event === 'reset') s.resets++;
      s.phase = machine.state;

      s.steps = s.live ? advance(day, dt, how) : 0;
      s.stepped += s.steps;
      show();
      s.orbit = k.orbit = sent.orbit;
    }

    return {
      frame,
      fov: FOV,
      pitch: PITCH,
      groundColor: 0x101010,
      cooling: [LINGER, LINGER, LINGER],   // no afterglow: rain would comb
      build,
      update,
      debug() {
        if (!parts) return Object.assign({}, s);
        const fd = day;
        let wet = 0, wn = 0; for (let i = 0; i < fd.stones; i++) if (fd.stoneKind[i] !== HEARTING) { wet += fd.wet[i]; wn++; }
        const d = Object.assign({
          time: fd.clock, left: fd.left, n: fd.n, sea: fd.sea, lift: fd.lift, gate: fd.gate, voice: fd.voice, talk: fd.talk, clearHeld: fd.clear, voiceK: fd.voiceK, leadK: fd.leadK, lead: fd.lead, pitchHeld: fd.pitch, music: fd.music,
          rows: Array.from(fd.rows), stopS: Array.from(fd.stopS), stopE: Array.from(fd.stopE), crownH: fd.crownH, bow: fd.bow, sec: fd.sec, keyNow: fd.key, warm: fd.warm, footK: fd.footK, draw: fd.draw, full: fd.full,
          stage: STAGE_NAMES[fd.stage], since: fd.clock - fd.thumpAt, showers: fd.showers, thumpsHeard: fd.thumps, accents: fd.accents, accentsHeld: fd.accentsHeld, runs: fd.runs, hops: fd.hops, restarts: fd.restarts, resumes: fd.resumes,
          plants: fd.plants, shown: fd.shown, heads: fd.heads, stones: fd.stones, doze: fd.doze, rain: fd.rn, rainNow: fd.rainNow, wetMean: wn ? wet / wn : 0, coinsOut: fd.coinsOut, spilled: fd.spilled, potGlow: fd.potGlow, luck: fd.luck, luckK: fd.luckK,
          small: fd.small, dropped: fd.dropped, looks: [fd.density, fd.sat, fd.gold, fd.drift],
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
          drawn: { stones: wallMesh.count, coins: coinMesh.count, leaves: leafGeo.instanceCount, stalks: stalkGeo.instanceCount, heads: headGeo.instanceCount, rain: rainGeo.instanceCount, soft: softGeo.instanceCount, halos: haloGeo.instanceCount },
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('day', () => day); list('parts', () => parts); list('uniforms', () => U);
        return d;
      },
    };
  }

  globalThis.TimbreShamrocks = {
    FOV, PITCH, FRAME, FRAME_SMALL, TAN_V, ASPECTS, SWAY, ORBIT_MOST, CANVAS_FADE, SMALL_H, VOICES, BAND_RUNS,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, TALK, ROW_RATE, SEA_RATE, LIFT_RATE, HUSH, IDLE_SEA, LOOK_RATE, DRIFT_RATE, GROW_RATE, FLOOR_RATE, TREBLE, SPARKLE_RATE,
    CLEAR_RATE, EVEN, PITCH_RATE, PITCH_ONSET, PITCH_REST, HEAR, HEAR_LEAST, BYTE_DB, FLOOR_HOLD, LEAD, CROWN, STOP, STOP_RATE,
    SC, SA, SN, SHALF, FEATHER, RISE, WA, WB, WLEN, WD, WN, WALL_H, WALL_T, COURSES, STONE_LEN, COPE_T, MAXSTONES, HEARTING, COPE, COURSED,
    POT, POT_R, POT_H, POT_MOUTH, POT_SMALL, POT_PROFILE, FOOT_L, FOOT_R, FOOT_SMALL, FOOT_DRIFT, SLANT, RAIN_V, RAIN_TOP, RAIN_IN, RAIN_N, STREAK, PATTER, SPLASH_POOL, STEAM_POOL, SPOOL, RF, RX, RY, RZ, RLAND, RSP, RLEN, RW, RAL, RKIND, RHIT, VOICE_RAIN, SQUALL, PATTERED,
    MAXP, MAXHEADS, LEAF, SPACING, PLANTS, HEADS, KNOCK, DOZE, IDLE_DOZE, WAKE, FOLD_UP, FOUR_LEAF, LUCK, GRID, COIN_R, HEAP_N, HEAPMAX, LOOSE, HOP, SLIDE, ROLL, TOPPLE, LIE, SINK,
    BOW, LOOK, KEY, RUN, WET, POOL_K, NONE, SQUALLING, DOWNPOUR, SUNBREAK, SPRING, FOUND, CLEARING, STAGE_NAMES, T, REST, ACCENT, MIC_REARM, SPILL, HOP_GAP,
    STOP_HEX, STOPS, FOG, RAIN_C, RAIN_SILVER, WARM_BAND, HALOS, VEIL_SEG, LINGER, KEY_DIR,
    frameFor, project, unproject, orbitAt, densityOf, saturationOf, goldOf, showerOf, driftOf, runOf, loudness, settle, hash01, lin, follow,
    toU, toV, fromUV, edgeOf, alphaOf, groundUV, groundY, thickAt, wallAt, potSide,
    createField, lay, layOut, fit, rand, plantNear, voiceStep, leadOf, crownOf, pitchAbove, hear, looks, snapLooks, lookStep,
    spawnStreak, rainStep, land, splash, steam, softStep, patter, cloverStep, wallStep, hop, spill, coinStep, coinPose, restLean,
    thump, shower, accent, run, runStep, setStep, heedGap, micOpening, heedMachine, stepField, advance, warmUp,
    createBow, footX, bowOf, spectrumAt, stopColours, stopTints, blendOf, createSheet, setMatrix, mul3, axisTurn, eulerTurn, dress, definition,
  };
})();
