// Timbre: the Easter Eggs effect (id `easter-eggs`), as `globalThis.TimbreEaster`.
//
// Written in wax. A goose egg stands in the ring of a turned ash stand on a cushion of moss and turns like work on a lathe, a turn in 16 s,
// the front moving left to right. A turned ash post at the left carries a sliding collar and a short arm whose brass stylus touches the
// egg's left limb, a bead of molten beeswax glowing at its tip. The voice writes the egg's pattern in wax: the pitch moves the collar to a
// course of the shell (seven, five on the small page), the level is the bead and the ornament's height, the balance of the eight runs of
// log bands picks the motif word by word (a band of lozenges, wolf's teeth, wheat ears), pauses are plain shell, and the pitch's finer
// movement bends the belt. The writing glows amber and cools to near-black wax; every 16 s of writing the egg is dipped a stage darker
// (ivory, yellow, orange, madder red). A nest of finished eggs lies at the front right, a hare hides in a tuft of long grass behind it (only
// its ears show), two hazel twigs with catkins stand behind the egg, primroses grow at the front left. There is no sky and no backdrop.
//
// A mic thump is the last dip and the reveal: the lathe stops, a dark dye climbs the shell, a ring of warmth melts the wax off from the
// crown down so every line comes out in the colour it was drawn over, the egg is varnished, held, laid in the nest, and a fresh egg is
// lowered into the ring. A peak while that is on, or in the 10 s after the pen writes again, is an accent; the first peak after that is the
// next reveal. A peak in the first 0.4 s the mic is on is not heard.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node. Valid as BOTH a classic <script> and an ES
// module (it only assigns `globalThis.TimbreEaster`), the same trick as shared/viz-config.js. It follows valentine.js.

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
  function settle(v) { return Math.abs(v) < 1e-4 ? 0 : v; }
  // A number 0 to 1 from two whole numbers.
  function hash01(a, b) {
    let h = Math.imul((a | 0) ^ Math.imul(b | 0, 0x9E3779B1), 0x85EBCA6B) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // A generator of its own for what is laid out (seats, grass, twigs, a finished egg's writing): seeded afresh each time it is used.
  let genA = 0;
  function genSeed(seed) { genA = seed >>> 0; return gen; }
  function gen() {
    genA = (genA + 0x6D2B79F5) >>> 0; let t = genA;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));
  const L = (h) => lin(hex(h));
  // Seconds wrapped into 0 <= phase < period (the kit's phase(), for a shader's float).
  function phase(seconds, period) {
    if (!(period > 0) || !Number.isFinite(seconds)) return 0;
    const p = seconds - Math.floor(seconds / period) * period;
    return p >= 0 && p < period ? p : 0;
  }

  // ── The view ────────────────────────────────────────────────────────────────
  const FOV = 30, PITCH = 12;               // how wide the camera sees, and how far it looks down, in degrees
  const FRAME = { width: 4.6, height: 2.85, center: [0.25, 0.83, 0] };  // what it frames (the nest's front, the hazel's tips and the moss's grass all clear of the fade at its edges)
  const FRAME_SMALL = { width: 4.4, height: 2.85 };                     // on the small page a little closer across (its larger nest is held clear of the foot)
  const TAN_V = Math.tan(FOV * RAD / 2);
  const ASPECTS = [1728 / 624, 2];          // the drawing area's shape on the 1920 page, and on the 1440 and 300x220 pages
  const SWAY = [0.085, 0.11, 0.035, 0.27, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const ORBIT_MOST = 0.24;                  // the furthest the camera drifts (Camera drift 100), radians
  const CANVAS_FADE = [0.01, 0.025, 0.015, 0.03];   // everything is clear of this share of the canvas at its sides and comes in over this much more; at its top and foot the same
  const SMALL_H = 520;                      // a canvas under this high is the small page
  function frameFor(small) { return small ? FRAME_SMALL : FRAME; }
  // Where the place (x, y, z) falls in the camera's view, on a canvas `aspect` times as wide as it is tall, the camera swung `orbit` round
  // the frame's middle (the small page's frame if `small`): u across (1 at the canvas's side), v up (1 at its top), and the depth.
  function project(out, x, y, z, orbit, aspect, small) {
    const F = frameFor(small), d = Math.max(F.height / 2, F.width / 2 / aspect) / TAN_V, ct = Math.cos(PITCH * RAD), stl = Math.sin(PITCH * RAD), co = Math.cos(orbit), so = Math.sin(orbit), c = FRAME.center;
    const vx = x - (c[0] + d * so * ct), vy = y - (c[1] + d * stl), vz = z - (c[2] + d * co * ct);
    const depth = -(vx * so * ct + vy * stl + vz * co * ct);
    out[0] = (vx * co - vz * so) / depth / (TAN_V * aspect);
    out[1] = (-vx * so * stl + vy * ct - vz * co * stl) / depth / TAN_V;
    out[2] = depth;
    return out;
  }
  // How far the camera has drifted round the frame's middle at time t, for Camera drift's share (1 the usual).
  function orbitAt(t, share) {
    return share * (SWAY[0] * Math.sin(SWAY[1] * t) + SWAY[2] * Math.sin(SWAY[3] * t + SWAY[4]));
  }

  // ── The settings ────────────────────────────────────────────────────────────
  const NEST_MOST = [10, 6];                // the most eggs in the nest, on the 1920 and 1440 pages and on the small one
  // Egg count (0 to 100): how many finished eggs lie in the nest, a tenth of it, rounded.
  function eggCountOf(v) { return numberOr(v, 50); }
  function nestOf(count, small) { return Math.min(small ? NEST_MOST[1] : NEST_MOST[0], Math.round(clamp(count, 0, 100) / 10)); }
  // Pattern style (0 to 100): the hand the pen writes in, the old effect's steps: stripes, dots (wheat ears), zigzag (wolf's teeth), mixed.
  const STRIPES = 0, EARS = 1, TEETH = 2, MIXED = 3;
  function styleOf(v) { const p = numberOr(v, 75); return p < 25 ? STRIPES : p < 50 ? EARS : p < 75 ? TEETH : MIXED; }
  // Bunny chance (0 to 100): how bold the hare is.
  function bunnyOf(v) { return numberOr(v, 50); }
  // Reveal sensitivity (0 to 100): the shatter machine's sensitivity to a thump (50 by default; at 0 the reveal never comes).
  function sensOf(v) { return numberOr(v, 50); }
  // Camera drift (0 to 100) as a share of the usual drift: none at 0, twice at 100.
  function driftOf(v) { return numberOr(v, 50) / 50; }

  // ── The sound ───────────────────────────────────────────────────────────────
  const VOICES = 8;
  const BAND_RUNS = [2, 3];                 // the log bands a run hears: the lowest from band 2 (84 Hz), each three bands, so the highest ends with band 25 (4.4 kHz)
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
  const STEP = 1 / 60, STEPS_MAX = 6;       // the scene's step, in seconds, and the most taken in one frame
  const SEED = 20260405;                    // what the scene is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // what the ear starts from: each band's average and spread, and the shape's size
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going, a second
  const TALK = [0.8, 5];                    // the talk is held through a pause of this long, then let go at this rate
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const FLOOR_RATE = [3, 0.05], TREBLE = 14, SPARKLE_RATE = [10, 3];   // Summer's sibilants: the treble's floor followed up and down, how far over it counts, the sparkle followed
  const CLEAR_RATE = [1.2, 0.6], EVEN = [0.25, 0.6];                   // how clearly a voice: the kit's clearOf followed up and down; a voice from the first, wholly from the second
  // The pitch is Valentine's pitchAbove (see valentine.js): the 12 lowest log bands, each above a floor it learns.
  const HEAR = [16, 6, 3, 40, 16, 2.56, 6.94], HEAR_LEAST = 0.02, BYTE_DB = 70 / 255;
  const FLOOR_HOLD = [20, 0.5];
  const PITCH_ONSET = 0.1;                  // the first 0.1 s of a voice's pitch is weighed together before it is followed
  const PITCH_RATE = 0.8, FINE_RATE = 3, DRONE_RATE = 0.25;   // the pitch that holds the course, followed at this rate a second; its finer movement,
  // at this; and its drone, at this, which the belt's bend is measured from (so a held pitch writes level, and only the voice's rise and fall bends it)
  const PITCH_REST = [4, 0.5];              // after this long with no voice the course eases to the middle at this rate (and the next voice is placed afresh)

  // ── The egg ─────────────────────────────────────────────────────────────────
  // A goose egg, pointed end up, 1.55 tall and 1.07 wide, its middle 1.2 above the moss, a little left of the middle.
  const EGG = { H: 1.55, R: 0.535, K: 0.2, X: -0.3, Y: 1.2, Z: 0 };
  const R0 = (() => { let m = 0; for (let q = -1; q <= 1; q += 0.0005) m = Math.max(m, Math.sqrt(Math.max(0, 1 - q * q)) * (1 - EGG.K * q)); return EGG.R / m; })();
  // The shell's radius at height v (0 the foot, 1 the crown).
  function eggR(v) { const q = clamp(2 * v - 1, -1, 1); return R0 * Math.sqrt(Math.max(0, 1 - q * q)) * (1 - EGG.K * q); }
  const V0 = 0.12, V1 = 0.86;               // the ruled band, from the foot ring to the shoulder ring (of the egg's height)
  const TURN_S = 16, TURN_MOST = 6, HOLD_TURN = 24;   // the lathe: a turn in 16 s; never faster than a turn in 6 s; the finished egg's turn in its hold
  const COURSES = [7, 5], CELLS = [64, 24]; // the courses, and the cells a turn, on the 1920 and 1440 pages and on the small one
  const MIN_PX = [0.75, 1.0];               // no stroke under twice this many pixels of the page (half-widths): 1.5 px, and 2 px on the small page
  // The stroke floor the shell is told, in the pixels it is drawn in: the kit draws a canvas under 520 high `scale` times over (its
  // renderScale: 4 on the small page), so a page pixel is `scale` of them.
  function minPxOf(small, scale) { return MIN_PX[small ? 1 : 0] * Math.max(1, scale || 1); }
  const SLOTS = 14, MAXC = 7, MAXCELL = 64, TPC = 4, TW = MAXCELL * TPC, TH = SLOTS * MAXC;   // the writing's texture: a row a course, 4 texels a cell
  const RING_Y = 0.5, RING_R = 0.36;        // the stand's ring: how high, how wide
  const POST = [-1.25, -0.25], POST_H = 1.9;   // the turned post at the left
  // The middle of course c of nc, in the egg's height; its world height.
  function courseV(c, nc) { return V0 + (c + 0.5) / nc * (V1 - V0); }
  function courseY(c, nc) { return EGG.Y - EGG.H / 2 + courseV(c, nc) * EGG.H; }
  // The course a pitch asks for, as a position in courses: round((pitch - 0.1) x 7.5) of seven, the same share of five.
  const COURSE_OF = [0.1, 7.5];
  function courseOf(pitch, nc) { return clamp((pitch - COURSE_OF[0]) * COURSE_OF[1] * (nc - 1) / 6, 0, nc - 1); }
  // The kit's heldPlace: the place held until the position is PLACE_EDGE of a place past its edge.
  const PLACE_EDGE = 0.4;
  function heldPlace(at, was) { return Math.abs(at - was) > 0.5 + PLACE_EDGE ? Math.round(at) : was; }

  // ── The pen ─────────────────────────────────────────────────────────────────
  const COLLAR = [3, 0.6], TIP = [6, 0.5];  // the collar's spring (Hz, damping ratio), and the tip's play behind it
  const TRAVEL = [0.03, 0.15];              // the pen is travelling while the collar is this far from its course, or moving this fast
  const PLACE_AFTER = 1.0, SOUND_AFTER = 2.5;   // a voice is placed after this long of it; a sound with no pitch writes in the middle after this long
  const LIFT_RATE = [10, 6];                // the pen lifts and comes down at these rates a second
  const MOTIF = [0.5, 1.5, 0.35, 0.02, 0.04];   // a motif lasts at least this long and changes only at a gap or after this long; its score's shape weight; the mid's and high's lean
  const WEIGHT = [0.06, 0.72];              // the weight (the kit's flame) from this to this
  const HEIGHT = [0.35, 0.57];              // the ornament's height in its course: this quiet, this more loud
  // The belt's bend: its fine pitch's departure from the course's pitch, in courses, past a dead zone of BEND[1], in full at BEND[2], bends
  // its centre line up to BEND[0] of a course; the ornament's height gives way to it (it is never higher than 0.96 less twice the bend).
  const BEND = [0.25, 0.12, 0.35];
  const BEAT_BOLD = 0.25;                   // music: a beat makes its cell's ornament this much bolder
  const DIP_EVERY = 16, DIP = [1.0, 0.6];   // a dip each 16 s of writing; its waterline climbs in 1.0 s, its film drains in 0.6 s
  const WEAR = [180, 200];                  // a cell this old (s) starts to wear away, and is gone by this
  const COOL = [0.8, 0.8, 0.2, 0.9];        // the fresh wax cools over 0.8 s, 0.8 more loud (the level from 0.2 to 0.9)
  const BELTS = [0, 1, -1, 2, -2, 3, -3];   // Idle animation's courses by turns, round the middle
  const IDLE = [8, 0.6, 9];                 // Idle animation: half a turn (8 s) in each course; its meander's bend and its period
  // the bead: rest, more loud; up and down rates, a second, followed twice over (so it swells with the voice in about 0.7 s and no syllable or
  // beat pulses it); its breath (either way, Hz) in silence and its rest and breath with Idle animation; the level under which it rests
  const BEAD = [0.25, 0.75, 3, 1.5, 0.07, 0.25, 0.3, 0.15, 0.05];

  // ── The nest, the hare, the catkins ─────────────────────────────────────────
  const NEST = [1.3, 0.15], NEST_EGG = 0.32;   // where the nest lies, and a nest egg's size (of the hero's)
  const NEST_RATE = 4;                      // eggs rise out of and sink into the lining at this rate a second as Egg count moves
  const NEST_SINK = 1 / 1.2;                // the oldest egg sinks into the lining at this rate a second when the nest makes room for a finished one
  const ROCK = [1.6, 0.15];                 // a nest egg's rocking spring: Hz, damping ratio
  const KICK = [0.12, 0.5, 0.4, 1.2];       // a beat kicks the nest eggs, each after up to this delay; by this, times the level, times (this + this times the low rows)
  const HOP = [0.06, 0.12, 0.5, 0.55, 0.5]; // a hop: this high, up to this more; at most one each 0.5 s; for a beat over this level with the low rows over this
  const SETTLE_ROCK = [5, 3, 0.35];         // in silence a nest egg settles with a tiny rock every 5 to 8 s
  const GLEAM = [0.6, 0.55, 0.25];          // a gleam on a nest egg's varnish: at most each 0.6 s on an egg, living 0.55 s, one each 0.25 s at most
  const TUFT = [1.78, -0.32];               // the hare's tuft of long grass
  const EAR_SPRING = [3, 0.5];              // the ears' swivel spring (Hz, damping ratio)
  const TWITCH = [3, 3];                    // an ear twitches every 3 to 6 s
  const HOP_GAP = [6, 3, 1.1];              // the hare hops at most each 6 s (each 3 s at Bunny chance 100); a hop takes 1.1 s
  const SIT = [1.5, 10, 0.65, 0.5];         // at Bunny chance 100 it sits up 1.5 s, at most once each 10 s, on a beat with the level over 0.65, half the time
  const LOUD_SYL = 0.6;                     // a strong syllable: a beat with the level over this
  const BOLT = [0.3, 0.4, 0.8];             // the bolt starts this long after the knock, each of its three bounds this long; the grass's wake closes over this
  // the bolt's way, from the tuft (each bound's end); the long grass it runs through, this high (the hare is not drawn under its tops, so
  // only its back, ears and scut rise over them), and how high a bound in it goes (by its legs' reach, so they stay under); the third bound
  // clears the grass at Bunny chance 100, this high; on the small page the long grass and the bounds are BOLT_SMALL times as high (as the
  // hare is larger there), so the grass is seen over the nest's larger eggs
  const BOLT_PATH = [0.32, -0.3, 0.5, -0.62, 0.675, -0.95], BOLT_GRASS = [0.5, 0.2, 0.62], BOLT_SMALL = 1.35;
  // The long grass's tops, where the bolting hare is cut, on the page (the small one if small), at u of the way along its three bounds (0 to
  // 3: the grass is laid a little lower toward the end).
  function grassTop(small, u) { return BOLT_GRASS[0] * (small ? BOLT_SMALL : 1) * (1 - 0.15 * clamp(u, 0, 3) / 3); }
  const CAT = [1.1, 0.22, 0.45, 0.6, 1.6];  // a catkin's spring (Hz, damping ratio); the treble that shivers them, at most each this long, this hard
  const CAT_N = [14, 8];                    // catkins on the 1920 and 1440 pages and on the small one

  // ── The thump: the last dip and the reveal ──────────────────────────────────
  // Stages, and when each begins after the knock (s).
  const NONE = 0, STOP = 1, DIPPING = 2, MELT = 3, VARNISH = 4, HOLD = 5, TO_NEST = 6, FRESH = 7;
  const STAGE_NAMES = ['none', 'stop', 'dip', 'melt', 'varnish', 'hold', 'nest', 'fresh'];
  // The turn to the most-written side takes TURN_D[1] s for each whole turn it goes, at least TURN_D[0] (its speed eased in and out over a
  // quarter each, so it is never faster than a turn in 6 s); it turns the shorter way, so it is face-on by 5.7 s at the latest.
  const T = { STOP: 0.15, DIP0: 0.15, DIP1: 1.35, DRAIN1: 1.7, TURN: 1.7, TURN_D: [2.4, 8], WARM0: 2.0, MELT0: 2.4, MELT1: 4.4, VARN0: 5.8, VARN1: 6.4,
    HOLD1: 7.0, FLY1: 8.2, FRESH0: 7.6, FRESH1: 8.8, BEAD_OUT: 0.6, BEAD0: 8.2, BEAD1: 8.8, EARS0: 7.6, ANSWER: 9.1, ROCK: [5, 0.02, 3] };
  const FRESH_FALL = [0.45, 0.45];          // the fresh egg is lowered from this far above its seat, fading in over this share of the way
  const REST = 10;
  const ACCENT = [1.5, 6];                  // an accent at most once each this long, and at most this many for a set piece and its rest
  const STAMP_FOR = 2;                      // a rosette the pen has not written this long after its accent is let go
  const MIC_REARM = 0.4;                    // a peak is heard only once the mic has been on this long since it last came on

  // ── The ground ──────────────────────────────────────────────────────────────
  const MOSS = { x: 0.2, z: 0.05, a: 2.0, b: 0.9, feather: 0.35 };
  const mossR = (th) => 1 / Math.sqrt(Math.pow(Math.cos(th) / MOSS.a, 2) + Math.pow(Math.sin(th) / MOSS.b, 2)) * (1 + 0.05 * Math.sin(3 * th + 1) + 0.035 * Math.sin(7 * th + 2) + 0.02 * Math.sin(13 * th));
  const mossY = (x, z) => { const th = Math.atan2(z - MOSS.z, x - MOSS.x), rho = Math.hypot(x - MOSS.x, z - MOSS.z) / mossR(th); return 0.035 * (1 - Math.min(1, rho * rho)) + 0.012 * Math.sin(5.3 * x + 1.1) * Math.sin(4.7 * z + 0.3) - 0.03 * sstep(0.85, 1.05, rho); };
  // The hazel twigs: Catmull-Rom curves through these points (as three.js's CatmullRomCurve3, 'catmullrom', tension 0.5).
  const HAZEL = [
    [[0.38, -0.02, -0.62], [0.36, 0.65, -0.58], [0.26, 1.33, -0.52], [0.1, 1.86, -0.46], [0.0, 2.04, -0.44]],
    [[0.62, -0.02, -0.7], [0.68, 0.78, -0.66], [0.84, 1.42, -0.6], [1.02, 1.8, -0.55], [1.12, 1.93, -0.52]],
    [[0.31, 1.2, -0.54], [0.52, 1.5, -0.5], [0.66, 1.68, -0.47]],
  ];
  function catmull(pts, t, out) {
    const l = pts.length, p = (l - 1) * t;
    let i = Math.floor(p), w = p - i;
    if (w === 0 && i === l - 1) { i = l - 2; w = 1; }
    for (let k = 0; k < 3; k++) {
      const x1 = pts[i][k], x2 = pts[i + 1][k];
      const x0 = i > 0 ? pts[i - 1][k] : 2 * pts[0][k] - pts[1][k], x3 = i + 2 < l ? pts[i + 2][k] : 2 * pts[l - 1][k] - pts[l - 2][k];
      const t0 = 0.5 * (x2 - x0), t1 = 0.5 * (x3 - x1);
      out[k] = x1 + t0 * w + (-3 * x1 + 3 * x2 - 2 * t0 - t1) * w * w + (2 * x1 - 2 * x2 + t0 + t1) * w * w * w;
    }
    return out;
  }

  // ── Turns and matrices (three.js's own arithmetic, so the scene is dressed under Node too) ─────────────
  // Quaternions as [x, y, z, w].
  function qEuler(q, x, y, z, order) {
    const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    if (order === 'YXZ') { q[0] = s1 * c2 * c3 + c1 * s2 * s3; q[1] = c1 * s2 * c3 - s1 * c2 * s3; q[2] = c1 * c2 * s3 - s1 * s2 * c3; q[3] = c1 * c2 * c3 + s1 * s2 * s3; }
    else { q[0] = s1 * c2 * c3 + c1 * s2 * s3; q[1] = c1 * s2 * c3 - s1 * c2 * s3; q[2] = c1 * c2 * s3 + s1 * s2 * c3; q[3] = c1 * c2 * c3 - s1 * s2 * s3; }
    return q;
  }
  function qAxis(q, x, y, z, a) { const s = Math.sin(a / 2); q[0] = x * s; q[1] = y * s; q[2] = z * s; q[3] = Math.cos(a / 2); return q; }
  function qMul(out, a, b) {
    const ax = a[0], ay = a[1], az = a[2], aw = a[3], bx = b[0], by = b[1], bz = b[2], bw = b[3];
    out[0] = ax * bw + aw * bx + ay * bz - az * by; out[1] = ay * bw + aw * by + az * bx - ax * bz;
    out[2] = az * bw + aw * bz + ax * by - ay * bx; out[3] = aw * bw - ax * bx - ay * by - az * bz;
    return out;
  }
  // The shortest turn taking the unit vector a to the unit vector b.
  function qUnit(q, ax, ay, az, bx, by, bz) {
    let r = ax * bx + ay * by + az * bz + 1;
    if (r < 1e-8) { r = 0; if (Math.abs(ax) > Math.abs(az)) { q[0] = -ay; q[1] = ax; q[2] = 0; q[3] = r; } else { q[0] = 0; q[1] = -az; q[2] = ay; q[3] = r; } }
    else { q[0] = ay * bz - az * by; q[1] = az * bx - ax * bz; q[2] = ax * by - ay * bx; q[3] = r; }
    const n = Math.hypot(q[0], q[1], q[2], q[3]); q[0] /= n; q[1] /= n; q[2] /= n; q[3] /= n;
    return q;
  }
  function qSlerp(out, a, b, t) {
    let bx = b[0], by = b[1], bz = b[2], bw = b[3];
    let cos = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
    if (cos < 0) { cos = -cos; bx = -bx; by = -by; bz = -bz; bw = -bw; }
    let k0, k1;
    if (cos > 0.9995) { k0 = 1 - t; k1 = t; }
    else { const th = Math.acos(clamp(cos, -1, 1)), s = Math.sin(th); k0 = Math.sin((1 - t) * th) / s; k1 = Math.sin(t * th) / s; }
    out[0] = a[0] * k0 + bx * k1; out[1] = a[1] * k0 + by * k1; out[2] = a[2] * k0 + bz * k1; out[3] = a[3] * k0 + bw * k1;
    const n = Math.hypot(out[0], out[1], out[2], out[3]); out[0] /= n; out[1] /= n; out[2] /= n; out[3] /= n;
    return out;
  }
  // v turned by q, into out (at o).
  function qApply(out, o, q, x, y, z) {
    const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
    const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
    out[o] = x + qw * tx + qy * tz - qz * ty; out[o + 1] = y + qw * ty + qz * tx - qx * tz; out[o + 2] = z + qw * tz + qx * ty - qy * tx;
    return out;
  }
  // A matrix as three.js keeps one (by columns), at o: Matrix4.compose(position, q, scale).
  function compose(out, o, q, sx, sy, sz, px, py, pz) {
    const x = q[0], y = q[1], z = q[2], w = q[3], x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    out[o] = (1 - (yy + zz)) * sx; out[o + 1] = (xy + wz) * sx; out[o + 2] = (xz - wy) * sx; out[o + 3] = 0;
    out[o + 4] = (xy - wz) * sy; out[o + 5] = (1 - (xx + zz)) * sy; out[o + 6] = (yz + wx) * sy; out[o + 7] = 0;
    out[o + 8] = (xz + wy) * sz; out[o + 9] = (yz - wx) * sz; out[o + 10] = (1 - (xx + yy)) * sz; out[o + 11] = 0;
    out[o + 12] = px; out[o + 13] = py; out[o + 14] = pz; out[o + 15] = 1;
    return out;
  }
  const Q1 = new Float64Array(4), Q2 = new Float64Array(4), Q3 = new Float64Array(4), Q4 = new Float64Array(4), P3 = new Float64Array(3);

  // ── The hare: one body swept along a spine, posed from key spines ───────────
  // Each spine is 11 points from the rump to the nose (x forward, y up, in-plane radius, side half-width), with its forelegs and hind
  // legs (x, y, radius) and its scut (x, y, radius): ALERT is the hare low in its form with its head up (only its ears show); SIT sits up
  // tall; GATHER and STRETCH are the bolt's bunched and flying poses (the hind feet landing ahead of the forefeet in GATHER).
  const HARE_POSES = {
    alert: { body: [[-0.22, 0.08, 0.02, 0.02], [-0.2, 0.14, 0.11, 0.1], [-0.13, 0.2, 0.13, 0.11], [-0.04, 0.23, 0.12, 0.1], [0.04, 0.25, 0.1, 0.09], [0.1, 0.29, 0.08, 0.075], [0.14, 0.34, 0.06, 0.055], [0.17, 0.39, 0.062, 0.054], [0.22, 0.4, 0.054, 0.045], [0.27, 0.385, 0.034, 0.03], [0.295, 0.375, 0.012, 0.012]],
      fore: [[0.1, 0.2, 0.028], [0.14, 0.1, 0.02], [0.18, 0.03, 0.016]], hind: [[-0.14, 0.12, 0.05], [-0.06, 0.06, 0.03], [0.02, 0.03, 0.022], [0.1, 0.02, 0.016]], scut: [-0.25, 0.12, 0.045] },
    sit: { body: [[-0.13, 0.02, 0.02, 0.02], [-0.16, 0.1, 0.12, 0.115], [-0.14, 0.19, 0.135, 0.12], [-0.09, 0.29, 0.115, 0.1], [-0.03, 0.38, 0.095, 0.088], [0.02, 0.45, 0.078, 0.072], [0.055, 0.51, 0.058, 0.054], [0.085, 0.555, 0.062, 0.054], [0.135, 0.56, 0.054, 0.045], [0.185, 0.54, 0.034, 0.03], [0.21, 0.525, 0.012, 0.012]],
      fore: [[0.03, 0.36, 0.03], [0.05, 0.18, 0.022], [0.07, 0.02, 0.018]], hind: [[-0.1, 0.14, 0.05], [-0.02, 0.06, 0.03], [0.04, 0.02, 0.022], [0.12, 0.015, 0.018]], scut: [-0.21, 0.08, 0.045] },
    gather: { body: [[-0.17, 0.2, 0.02, 0.02], [-0.15, 0.22, 0.11, 0.105], [-0.09, 0.26, 0.12, 0.11], [-0.02, 0.27, 0.11, 0.1], [0.05, 0.25, 0.095, 0.088], [0.11, 0.22, 0.08, 0.075], [0.16, 0.21, 0.06, 0.055], [0.2, 0.22, 0.058, 0.05], [0.25, 0.21, 0.05, 0.042], [0.29, 0.19, 0.032, 0.028], [0.31, 0.18, 0.012, 0.012]],
      fore: [[0.12, 0.18, 0.026], [0.1, 0.09, 0.02], [0.06, 0.03, 0.016]], hind: [[-0.08, 0.2, 0.05], [0.04, 0.12, 0.03], [0.16, 0.07, 0.022], [0.24, 0.05, 0.016]], scut: [-0.21, 0.24, 0.045] },
    stretch: { body: [[-0.36, 0.22, 0.02, 0.02], [-0.32, 0.23, 0.09, 0.09], [-0.24, 0.24, 0.1, 0.095], [-0.14, 0.245, 0.095, 0.09], [-0.04, 0.245, 0.09, 0.085], [0.06, 0.245, 0.08, 0.075], [0.14, 0.255, 0.06, 0.055], [0.2, 0.275, 0.058, 0.05], [0.26, 0.275, 0.05, 0.042], [0.31, 0.26, 0.032, 0.028], [0.335, 0.25, 0.012, 0.012]],
      fore: [[0.14, 0.22, 0.026], [0.26, 0.16, 0.02], [0.38, 0.13, 0.016]], hind: [[-0.26, 0.2, 0.05], [-0.36, 0.15, 0.03], [-0.46, 0.12, 0.022], [-0.54, 0.11, 0.016]], scut: [-0.4, 0.25, 0.045] },
  };
  const HB = 11, HSEG = 12, EAR_RINGS = 5, EAR_SEG = 8, LEG_SEG = 6, SCUT_SEG = 6;
  const EAR = { LEN: 0.32, S: [0, 0.25, 0.5, 0.78, 1], W: [0.022, 0.038, 0.042, 0.032, 0.006], TH: [0.012, 0.014, 0.012, 0.01, 0.004], BEND: 0.03 };
  // The hare's mesh: how many points and triangles each part has, the ears first (in its form only they are drawn).
  const HARE_V = (() => {
    const ear = EAR_RINGS * EAR_SEG + 1, body = HB * HSEG + 2, fore = 3 * LEG_SEG + 1, hind = 4 * LEG_SEG + 1, scut = 3 * SCUT_SEG + 2;
    return { ear, body, fore, hind, scut, total: 2 * ear + body + 2 * fore + 2 * hind + scut };
  })();
  // The hare's triangles (fixed), and each point's part, its place along the part and round it (for its colour): built once.
  function hareTopology() {
    const idx = [], part = [], along = [], round = [];
    let v = 0;
    // (a body tube's sections go round its spine the other way from an ear's, so its triangles are wound the other way: out is out)
    const tube = (rings, seg, kind, capStart, capEnd, flip) => {
      const base = v, start = capStart ? base : -1;
      if (capStart) { part.push(kind); along.push(0); round.push(0); v++; }
      const r0 = v;
      for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) { part.push(kind); along.push(rings > 1 ? r / (rings - 1) : 0); round.push(Math.cos(TAU * s / seg)); v++; }
      const end = capEnd ? v : -1;
      if (capEnd) { part.push(kind); along.push(1); round.push(0); v++; }
      for (let r = 0; r + 1 < rings; r++) for (let s = 0; s < seg; s++) {
        const a = r0 + r * seg + s, b = r0 + r * seg + (s + 1) % seg, c = a + seg, d = b + seg;
        if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
      }
      if (start >= 0) for (let s = 0; s < seg; s++) { if (flip) idx.push(start, r0 + (s + 1) % seg, r0 + s); else idx.push(start, r0 + s, r0 + (s + 1) % seg); }
      if (end >= 0) { const last = r0 + (rings - 1) * seg; for (let s = 0; s < seg; s++) { if (flip) idx.push(end, last + s, last + (s + 1) % seg); else idx.push(end, last + (s + 1) % seg, last + s); } }
    };
    tube(EAR_RINGS, EAR_SEG, 1, false, true); tube(EAR_RINGS, EAR_SEG, 1, false, true);
    const earIdx = idx.length;
    tube(HB, HSEG, 2, true, true, true);
    tube(3, LEG_SEG, 3, false, true, true); tube(3, LEG_SEG, 3, false, true, true);
    tube(4, LEG_SEG, 3, false, true, true); tube(4, LEG_SEG, 3, false, true, true);
    tube(3, SCUT_SEG, 4, true, true, true);
    return { index: idx, earIndex: earIdx, part, along, round, count: v };
  }

  // ── The state ───────────────────────────────────────────────────────────────
  function createWax(seed) {
    const st = {
      seed, rand: 0, clock: 0, left: 0, n: 0, small: 0, laid: 0, nc: COURSES[0], ncell: CELLS[0], cellDur: TURN_S / CELLS[0], aspect: ASPECTS[0],
      // the ear
      avg: new Float64Array(VOICES), spread: new Float64Array(VOICES), size: 0, gate: 0, voice: 0, talk: 0, hush: 0, tone: new Float64Array(VOICES), rows: new Float64Array(VOICES), z: new Float64Array(VOICES), shape: new Float64Array(VOICES),
      trebleFloor: 0, sparkle: 0, level: 0, flame: 0, slow: 0,
      floor: new Float64Array(12), excess: new Float64Array(12), loudest: 0, floorFor: 0,
      pitch: 0.5, fine: 0.5, drone: 0.5, pitchFor: 0, sinceVoice: 99, clear: 0, voiceK: 0,
      // the settings, as followed
      eggCount: 50, style: MIXED, styleFrom: MIXED, styleMix: 1, bunny: 50, drift: 1,
      // the lathe and the pen
      phi: 0, omega: TAU / TURN_S, omega0: 0, rock: 0, course: 3, coursePos: 3, home: -1, beltK: 0, beltCells: 0, voicedFor: 0, soundFor: 0,
      collarY: 0, collarV: 0, tipY: 0, tipV: 0, lift: 1, back: 0, travel: 0,
      cell: -1, accN: 0, accGate: 0, accW: 0, accBeat: 0, accFine: 0, accFineN: 0, word: 0, wordMotif: 0, motifCells: 0, written: 0, dipFor: 0, stamp: 0, stampAt: -Infinity, beltSide: 1,
      sm01: new Float64Array(VOICES), stage: 0, dipOn: 0, dipFrom: 0, dipTo: 0, dipAt: 0, dipClimb: 0, dipDrain: 0, dips: 0,
      bead: BEAD[0], beadAim: BEAD[0], beadPress: 0, beadGather: 1,
      // the set piece
      piece: NONE, thumpAt: -Infinity, restUntil: -Infinity, thumps: 0, reveals: 0, accents: 0, accentsHeld: 0, accentsNow: 0, lastAccent: -Infinity, resumes: 0, restarts: 0,
      groundTurn: 0, phiStop: 0, phiAim: 0, aimAt: 0, turned: 0, turnD: T.TURN_D[0], melt: 2, gloss: 0, gleam: 0, gleamX: -3, warmK: 0, dipped: 0, drained: 0, flown: 0, freshDone: 0,
      hero: 0, fresh: -1, flying: -1, flyPhi: 0, laidSlot: -1, made: 0,
      // the eggs' slots: 0 free, 1 the hero, 2 in the nest, 3 flying, 4 fresh, 5 laid in the moss (Egg count 0)
      kind: new Uint8Array(SLOTS), ground: new Uint8Array(SLOTS), slotStyle: new Int8Array(SLOTS), wearAt: new Float64Array(SLOTS),
      DATA: new Float32Array(TW * TH * 4), dirty: new Uint8Array(TH), dirtyN: 0, full: 1, rowsSent: 0,
      // nest eggs, by slot
      neSeat: new Int8Array(SLOTS), neX: new Float64Array(SLOTS), neY: new Float64Array(SLOTS), neZ: new Float64Array(SLOTS), neYaw: new Float64Array(SLOTS), neSpin: new Float64Array(SLOTS),
      neFx: new Float64Array(SLOTS), neFy: new Float64Array(SLOTS), neFz: new Float64Array(SLOTS), neFyaw: new Float64Array(SLOTS), neMove: new Float64Array(SLOTS),
      neRoll: new Float64Array(SLOTS), neRollV: new Float64Array(SLOTS), neHop: new Float64Array(SLOTS), neHopV: new Float64Array(SLOTS), neSink: new Float64Array(SLOTS), neSinkRate: new Float64Array(SLOTS), neRise: new Float64Array(SLOTS),
      neKickAt: new Float64Array(SLOTS), neKickAmp: new Float64Array(SLOTS), neGleamAt: new Float64Array(SLOTS), neDelay: new Float64Array(SLOTS),
      nestN: 0, seatN: 0, seatX: new Float64Array(NEST_MOST[0]), seatY: new Float64Array(NEST_MOST[0]), seatZ: new Float64Array(NEST_MOST[0]), seatYaw: new Float64Array(NEST_MOST[0]), seatLayer: new Uint8Array(NEST_MOST[0]),
      nestR: 0.56, nestK: 1, lastEggHop: -Infinity, nextSettle: 6, lastGleam: -Infinity, eggHops: 0, gleams: 0,
      // the hare
      hareMode: 'ears', hareAt: 0, hareX: TUFT[0], hareZ: TUFT[1], hareFade: 1, earL: 0, earR: 0, earLV: 0, earRV: 0, earLT: 0, earRT: 0, earUp: 1, earUpV: 0, earsTurned: -Infinity, nextTwitch: 4,
      lastHop: -Infinity, lastSit: -Infinity, sitAt: -Infinity, hopAt: -Infinity, hopFrom: new Float64Array(2), hopTo: new Float64Array(2), boltPath: new Float64Array(8), boltHigh: 0, boltFrom: 0, boltLift0: 0, boltUp: 0, shiver: 0,
      hops: 0, sits: 0, bolts: 0, twitches: 0,
      // the catkins
      catN: 0, catX: new Float64Array(CAT_N[0]), catY: new Float64Array(CAT_N[0]), catZ: new Float64Array(CAT_N[0]), catAx: new Float64Array(CAT_N[0]), catAz: new Float64Array(CAT_N[0]),
      catVx: new Float64Array(CAT_N[0]), catVz: new Float64Array(CAT_N[0]), catLen: new Float64Array(CAT_N[0]), catW: new Float64Array(CAT_N[0]), catSeed: new Float64Array(CAT_N[0]), catShiverAt: -Infinity, catShivers: 0,
      // what is laid out once for the page: the grass, the nest's twigs, the little solid things (catkins first), the hazel twigs
      grassB: new Float32Array(4 * 1600), grassS: new Float32Array(4 * 1600), grassN: 0,
      twigM: new Float32Array(16 * 320), twigC: new Float32Array(3 * 320), twigN: 0, twigV: 0,
      blobM: new Float32Array(16 * 320), blobC: new Float32Array(3 * 320), blobK: new Float32Array(4 * 320), blobN: 0,
      pendingBeat: 0,
    };
    lay(st);
    return st;
  }
  // The scene laid again whole, as it was made (for the page it was last laid out for).
  function lay(st) {
    st.rand = (st.seed * 2654435761) >>> 0; st.clock = 0; st.left = 0; st.n = 0; st.aspect = ASPECTS[0];
    st.avg.fill(EAR0[0]); st.spread.fill(EAR0[1]); st.size = EAR0[2]; st.gate = 0; st.voice = 0; st.talk = 0; st.hush = 0; st.tone.fill(0); st.rows.fill(0); st.z.fill(0); st.shape.fill(0);
    st.trebleFloor = 0; st.sparkle = 0; st.level = 0; st.flame = 0; st.slow = 0;
    st.floor.fill(-1); st.excess.fill(0); st.loudest = 0; st.floorFor = 0;
    st.pitch = 0.5; st.fine = 0.5; st.drone = 0.5; st.pitchFor = 0; st.sinceVoice = 99; st.clear = 0; st.voiceK = 0;
    st.phi = 0; st.omega = TAU / TURN_S; st.rock = 0;
    st.piece = NONE; st.thumpAt = -Infinity; st.restUntil = -Infinity; st.thumps = 0; st.reveals = 0; st.accents = 0; st.accentsHeld = 0; st.accentsNow = 0; st.lastAccent = -Infinity; st.resumes = 0; st.restarts = 0;
    st.groundTurn = 0; st.melt = 2; st.gloss = 0; st.gleam = 0; st.gleamX = -3; st.warmK = 0; st.made = 0;
    st.lastEggHop = -Infinity; st.nextSettle = 6; st.lastGleam = -Infinity; st.eggHops = 0; st.gleams = 0;
    st.hareMode = 'ears'; st.hareAt = 0; st.hareX = TUFT[0]; st.hareZ = TUFT[1]; st.hareFade = 1; st.earL = st.earR = st.earLV = st.earRV = st.earLT = st.earRT = 0; st.earUp = 1; st.earUpV = 0; st.earsTurned = -Infinity; st.nextTwitch = 4;
    st.lastHop = -Infinity; st.lastSit = -Infinity; st.sitAt = -Infinity; st.hopAt = -Infinity; st.boltHigh = 0; st.shiver = 0; st.hops = 0; st.sits = 0; st.bolts = 0; st.twitches = 0;
    st.catShiverAt = -Infinity; st.catShivers = 0; st.pendingBeat = 0;
    layOut(st, st.small);
  }
  // The scene's own generator: 0 to 1, its state kept as a number in the scene.
  function rand(st) {
    st.rand = (st.rand + 0x6D2B79F5) >>> 0; let t = st.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);

  // ── The writing ─────────────────────────────────────────────────────────────
  // Where texel j of cell i of course c of the egg in `slot` starts in the writing.
  const at = (slot, c, i, j) => (((slot * MAXC + c) * TW) + (i * TPC + j)) * 4;
  function markRow(st, row) { if (!st.dirty[row]) { st.dirty[row] = 1; st.dirtyN++; } }
  function clearSlot(st, slot) {
    st.DATA.fill(0, at(slot, 0, 0, 0), at(slot, MAXC - 1, MAXCELL - 1, TPC - 1) + 4);
    for (let c = 0; c < MAXC; c++) markRow(st, slot * MAXC + c);
  }
  function freeSlot(st) { for (let k = 0; k < SLOTS; k++) if (!st.kind[k]) return k; return -1; }
  // A cell written: its eight rows, its weight, its bend, its motif and stage, when, how long it cools, the low, mid and high shares.
  function writeCell(st, slot, c, i, rows, w, bend, motif, stage, t, cool, lo, mi, hi) {
    const D = st.DATA, o = at(slot, c, i, 0);
    for (let k = 0; k < 8; k++) D[o + k] = rows[k];
    D[o + 8] = w; D[o + 9] = bend; D[o + 10] = motif * 4 + stage; D[o + 11] = t;
    D[o + 12] = cool; D[o + 13] = lo; D[o + 14] = mi; D[o + 15] = hi;
    markRow(st, slot * MAXC + c);
  }
  // A unit motif's two cells share one shape: when the second is written, both take the pair's mean.
  function unifyPair(st, slot, c, i) {
    const j = i - 1, D = st.DATA;
    if (j < 0 || (i & 1) === 0) return;
    const a = at(slot, c, j, 2), b = at(slot, c, i, 2);
    if (!(D[a] > 0) || Math.floor(D[a + 2] / 4 + 0.01) !== Math.floor(D[b + 2] / 4 + 0.01) || Math.abs(D[a + 3] - D[b + 3]) > 1.6 * st.cellDur) return;
    const m = Math.floor(D[b + 2] / 4 + 0.01);
    if (m !== 1 && m !== 2 && m !== 3) return;
    for (const tx of [0, 1]) for (let q = 0; q < 4; q++) { const va = at(slot, c, j, tx) + q, vb = at(slot, c, i, tx) + q, mm = (D[va] + D[vb]) / 2; D[va] = D[vb] = mm; }
    const w = Math.max(D[a], D[b]), off = (D[a + 1] + D[b + 1]) / 2; D[a] = D[b] = w; D[a + 1] = D[b + 1] = off;
    for (let q = 1; q < 4; q++) { const va = at(slot, c, j, 3) + q, vb = at(slot, c, i, 3) + q, mm = (D[va] + D[vb]) / 2; D[va] = D[vb] = mm; }
  }
  // The ornament's height in its course for a weight and a bend, and its centre line (as the shell's shader has them).
  function heightOf(w, bend) { return Math.min(HEIGHT[0] + HEIGHT[1] * w, 0.96 - 2 * Math.abs(bend)); }
  // A finished egg made at build: the scene's own writing arithmetic on a seeded made-up voice at its own pitch, grounds by turns.
  const SYN_ROWS = new Float64Array(8);
  function synthEgg(st, slot, seed) {
    clearSlot(st, slot);
    const r = genSeed(1000 + seed), nc = st.nc, ncell = st.ncell;
    const belts = 2 + Math.floor(r() * 2.5), home = Math.floor(r() * nc);
    let t = -900 + seed * 50;
    for (let b = 0; b < belts; b++) {
      const c = clamp(home + Math.round((r() - 0.5) * 4) + (b - 1) * Math.round(1 + r()), 0, nc - 1);
      const stage = Math.min(3, Math.floor(b * 1.3 + r() * 1.6));
      let i = Math.floor(r() * ncell), left = Math.floor(ncell * (0.55 + 0.45 * r()));
      let motif = Math.floor(r() * 3), run = 0;
      const ph = r() * TAU, lively = r() < 0.5 ? 1 : 0.25;
      while (left > 0) {
        const word = 2 + Math.floor(r() * (st.small ? 3 : 6));
        motif = r() < 0.7 ? (motif + 1 + Math.floor(r() * 2)) % 3 : motif;
        for (let q = 0; q < word && left > 0; q++, left--, i = (i + 1) % ncell) {
          for (let k = 0; k < 8; k++) { const grp = k < 3 ? 0 : k < 6 ? 1 : 2; SYN_ROWS[k] = clamp(0.25 + 0.45 * (grp === motif ? 1 : 0) + 0.35 * r(), 0.05, 1); }
          const lo = (SYN_ROWS[0] + SYN_ROWS[1] + SYN_ROWS[2]) / 3, mi = (SYN_ROWS[3] + SYN_ROWS[4] + SYN_ROWS[5]) / 3, hi = (SYN_ROWS[6] + SYN_ROWS[7]) / 2;
          const bend = BEND[0] * clamp(lively * Math.sin(ph + run * 0.45), -1, 1);
          writeCell(st, slot, c, i, SYN_ROWS, clamp(0.35 + 0.5 * r() + 0.15 * Math.sin(run * 0.7), 0.1, 1), bend, motif, stage, t, 1, lo, mi, hi);
          unifyPair(st, slot, c, i);
          t += st.cellDur; run++;
        }
        const gap = 1 + Math.floor(r() * 2); i = (i + gap) % ncell; left -= gap; t += st.cellDur * gap;
      }
    }
    if (r() < 0.35) {
      const c = Math.floor(r() * nc), i = (Math.floor(r() * ncell) & ~1);
      for (let k = 0; k < 8; k++) SYN_ROWS[k] = 0.6;
      for (const q of [0, 1]) writeCell(st, slot, c, (i + q) % ncell, SYN_ROWS, 0.9, 0, 3, 3, t, 1, 0.7, 0.55, 0.5);
    }
    st.slotStyle[slot] = MIXED;
  }

  // ── Laying out ──────────────────────────────────────────────────────────────
  // The scene for the page (the small one if `small`): the courses and cells, the nest and its eggs, the grass, the twigs, the catkins
  // and the flowers; the hero blank and ivory. Everything that moves starts again.
  function layOut(st, small) {
    st.small = small ? 1 : 0; st.laid++;
    st.nc = COURSES[st.small]; st.ncell = CELLS[st.small]; st.cellDur = TURN_S / st.ncell;
    st.kind.fill(0); st.ground.fill(0); st.slotStyle.fill(-1); st.wearAt.fill(-1);
    st.DATA.fill(0); st.dirty.fill(0); st.dirtyN = 0; st.full = 1;
    st.hero = 0; st.kind[0] = 1; st.ground[0] = 0; st.stage = 0; st.dipOn = 0; st.dipFor = 0; st.dips = 0; st.fresh = -1; st.flying = -1; st.laidSlot = -1;
    st.course = Math.floor(st.nc / 2); st.coursePos = st.course; st.home = -1; st.beltK = 0; st.beltCells = 0; st.voicedFor = 0; st.soundFor = 0;
    st.collarY = courseY(st.course, st.nc); st.tipY = st.collarY; st.collarV = 0; st.tipV = 0; st.lift = 1; st.back = 0; st.travel = 0;
    st.cell = -1; st.word = 0; st.wordMotif = 0; st.motifCells = 0; st.written = 0; st.stamp = 0; st.stampAt = -Infinity; st.beltSide = 1; st.sm01.fill(0.5);
    st.accN = st.accGate = st.accW = st.accBeat = st.accFine = st.accFineN = 0;
    st.bead = BEAD[0]; st.beadAim = BEAD[0]; st.beadPress = 0; st.beadGather = 1;
    st.piece = NONE; st.melt = 2; st.gloss = 0; st.gleam = 0; st.warmK = 0;
    for (const a of [st.neX, st.neY, st.neZ, st.neYaw, st.neSpin, st.neFx, st.neFy, st.neFz, st.neFyaw, st.neMove, st.neRoll, st.neRollV, st.neHop, st.neHopV, st.neSink, st.neSinkRate, st.neRise, st.neKickAmp, st.neGleamAt, st.neDelay]) a.fill(0);
    st.neSeat.fill(-1); st.neKickAt.fill(-1); st.neGleamAt.fill(-10);
    layNest(st, nestOf(st.eggCount, st.small), true);
    layGrass(st);
    layBlobs(st);
  }
  function fit(st, small) {
    if ((small ? 1 : 0) !== st.small) layOut(st, small);
  }
  // The nest for n eggs: its seats, its size, its twigs; full: its eggs made at once (as at the start).
  function nestK(n, small) { return (small ? 1.3 : 1) * (n > 5 ? mix(1, 1.15, clamp((n - 5) / 5, 0, 1)) : 1); }
  function layNest(st, n, full) {
    st.nestN = n;
    const S = SEATS[st.small][n];
    st.seatN = n;
    for (let j = 0; j < n; j++) { st.seatX[j] = S.x[j]; st.seatY[j] = S.y[j]; st.seatZ[j] = S.z[j]; st.seatYaw[j] = S.yaw[j]; st.seatLayer[j] = S.layer[j]; }
    st.nestK = nestK(n, st.small);
    st.nestR = 0.56 * st.nestK;
    layTwigs(st);
    if (full) for (let j = 0; j < n; j++) addNestEgg(st, j, 1);
  }
  // Where n eggs lie in the nest (the small page's if `small`): a little relaxation, deterministic, so none overlaps another; seats sorted
  // front to back. Worked out once for every n, below (SEATS).
  function seatsFor(n, small) {
    const out = { x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n), yaw: new Float64Array(n), layer: new Uint8Array(n) };
    if (n <= 0) return out;
    const S = NEST_EGG * (small ? 1.3 : 1), half = EGG.H / 2 * S * 0.62, rad = EGG.R * S * 0.98;
    const Rin = 0.5 * nestK(n, small);
    const bottom = n <= 5 ? n : Math.min(n, 6), top = n - bottom;
    const r = genSeed(77 + n);
    const E = [];
    for (let j = 0; j < bottom; j++) {
      const a = j / bottom * TAU + 0.4 + 0.2 * r();
      const rr = bottom === 1 ? 0 : Rin * (bottom <= 3 ? 0.35 : 0.52);
      E.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, yaw: a + Math.PI / 2 + (r() - 0.5) * 0.6, layer: 0 });
    }
    for (let j = 0; j < top; j++) {
      const a = j / Math.max(1, top) * TAU + 1.1;
      E.push({ x: Math.cos(a) * Rin * 0.3, z: Math.sin(a) * Rin * 0.3, yaw: a + 0.3 + (r() - 0.5) * 0.8, layer: 1 });
    }
    // each egg's height: on the lining's slope, the top layer 1.6 radii higher, in the hollows of the bottom one
    const yOf = (e) => { const rr = Math.hypot(e.x, e.z) / Math.max(Rin, 1e-6); return (0.05 + 0.2 * rr * rr) * (small ? 1.3 : 1) + rad + (e.layer ? rad * 1.6 : 0); };
    for (let it = 0; it < 900; it++) {
      for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
        const yi = yOf(E[i]), yj = yOf(E[j]);
        for (const si of [-1, 1]) for (const sj of [-1, 1]) {
          const ax = E[i].x + Math.cos(E[i].yaw) * half * 0.55 * si, az = E[i].z - Math.sin(E[i].yaw) * half * 0.55 * si;
          const bx = E[j].x + Math.cos(E[j].yaw) * half * 0.55 * sj, bz = E[j].z - Math.sin(E[j].yaw) * half * 0.55 * sj;
          const dx = bx - ax, dz = bz - az, dh = Math.hypot(dx, dz), d = Math.hypot(dh, yj - yi), want = 2 * rad * 0.92;
          if (d < want && dh > 1e-6) { const push = (want - d) / dh * 0.25; E[i].x -= dx * push; E[i].z -= dz * push; E[j].x += dx * push; E[j].z += dz * push; }
        }
      }
      for (const e of E) { const lim = Rin - half * 0.6, d = Math.hypot(e.x, e.z); if (d > lim) { e.x *= lim / Math.max(1e-6, d); e.z *= lim / Math.max(1e-6, d); } }
    }
    for (const e of E) e.y = yOf(e);
    E.sort((a, b) => (a.layer - b.layer) || (b.z - a.z));
    E.forEach((e, j) => { out.x[j] = e.x; out.y[j] = e.y; out.z[j] = e.z; out.yaw[j] = e.yaw; out.layer[j] = e.layer; });
    return out;
  }
  const SEATS = [0, 1].map((small) => Array.from({ length: NEST_MOST[0] + 1 }, (_, n) => seatsFor(n, small)));
  // Where an egg is laid with no nest (Egg count 0): in the moss at the stand's foot (relative to the nest's middle, as a seat is).
  function laidSeat(st, out) {
    out[0] = EGG.X + 0.62 - NEST[0]; out[1] = EGG.R * NEST_EGG * (st.small ? 1.3 : 1); out[2] = 0.5 - NEST[1]; out[3] = 0.4;
    return out;
  }
  const SEAT = new Float64Array(4);
  function seatOf(st, j, out) {
    if (st.nestN === 0 || st.seatN === 0) return laidSeat(st, out);
    const k = clamp(j, 0, st.seatN - 1);
    out[0] = st.seatX[k]; out[1] = st.seatY[k]; out[2] = st.seatZ[k]; out[3] = st.seatYaw[k];
    return out;
  }
  function addNestEgg(st, seat, full) {
    const slot = freeSlot(st); if (slot < 0) return -1;
    st.kind[slot] = 2; st.ground[slot] = st.groundTurn % 4; st.groundTurn++; st.wearAt[slot] = -1;
    synthEgg(st, slot, 5 + 13 * st.made++);
    seatOf(st, seat, SEAT);
    st.neSeat[slot] = seat; st.neX[slot] = st.neFx[slot] = SEAT[0]; st.neY[slot] = st.neFy[slot] = SEAT[1]; st.neZ[slot] = st.neFz[slot] = SEAT[2]; st.neYaw[slot] = st.neFyaw[slot] = SEAT[3];
    st.neSpin[slot] = hash01(slot + 31 * st.made, 3) * TAU; st.neMove[slot] = 1; st.neRoll[slot] = 0; st.neRollV[slot] = 0; st.neHop[slot] = 0; st.neHopV[slot] = 0;
    st.neSink[slot] = 0; st.neSinkRate[slot] = NEST_SINK; st.neRise[slot] = full ? 1 : 0; st.neKickAt[slot] = -1; st.neKickAmp[slot] = 0; st.neGleamAt[slot] = -10; st.neDelay[slot] = KICK[0] * hash01(slot, 11);
    return slot;
  }
  // The nest's twigs for its size: birch and willow twigs woven round, dry grass through them, a few loose ends (no closures, as Egg count
  // can move it while running).
  const TW0 = L(0x6e5236), TW1 = L(0x9a7a52), DGR = L(0xbfa676);
  function putTwig(st, n, x, y, z, dx, dy, dz, len, rad, c0, c1, c2) {
    if (n >= 320) return n;
    const dl = Math.hypot(dx, dy, dz);
    y = Math.max(y, 0.01 + 0.5 * len * Math.abs(dy) / dl);   // both ends above the moss
    qUnit(Q1, 0, 1, 0, dx / dl, dy / dl, dz / dl);
    compose(st.twigM, 16 * n, Q1, rad, len, rad, x, y, z);
    st.twigC[3 * n] = c0; st.twigC[3 * n + 1] = c1; st.twigC[3 * n + 2] = c2;
    return n + 1;
  }
  function layTwigs(st) {
    const r = genSeed(31), tw = st.small ? 1.5 : 1, k = st.nestK, yk = st.small ? 1.3 : 1;
    let n = 0;
    const RinW = 0.5 * k, RoutW = 0.66 * k;
    for (let j = 0; j < 190; j++) {
      const th = r() * TAU, rr = mix(RinW, 0.9 * RoutW, r()), y = (0.03 + 0.25 * r()) * yk;
      const tx = -Math.sin(th), tz = Math.cos(th), pitch = (r() - 0.5) * 0.7;
      let c0, c1, c2;
      if (r() < 0.75) { const f = r(); c0 = mix(TW0[0], TW1[0], f); c1 = mix(TW0[1], TW1[1], f); c2 = mix(TW0[2], TW1[2], f); }
      else { const f = 0.8 + 0.3 * r(); c0 = DGR[0] * f; c1 = DGR[1] * f; c2 = DGR[2] * f; }
      n = putTwig(st, n, Math.cos(th) * rr, y, Math.sin(th) * rr, tx, pitch, tz, (0.22 + 0.24 * r()) * k, (0.011 + 0.01 * r()) * tw, c0, c1, c2);
    }
    for (let j = 0; j < 40; j++) {
      const th = r() * TAU, rr = mix(RinW * 0.9, 0.9 * RoutW, r()), y = (0.12 + 0.18 * r()) * yk;
      const f = 0.85 + 0.3 * r();
      n = putTwig(st, n, Math.cos(th) * rr, y, Math.sin(th) * rr, -Math.sin(th) + (r() - 0.5), 0.3 * (r() - 0.5), Math.cos(th) + (r() - 0.5), (0.26 + 0.22 * r()) * k, 0.005 * tw, DGR[0] * f, DGR[1] * f, DGR[2] * f);
    }
    for (let j = 0; j < 22; j++) {
      const th = r() * TAU, rr = RoutW * (0.8 + 0.1 * r()), y = (0.08 + 0.2 * r()) * yk;
      const f = r();
      n = putTwig(st, n, Math.cos(th) * (rr + 0.04), y + 0.03, Math.sin(th) * (rr + 0.04), Math.cos(th) + (r() - 0.5) * 0.8, 0.25 + 0.4 * r(), Math.sin(th) + (r() - 0.5) * 0.8, (0.14 + 0.16 * r()) * k, 0.008 * tw,
        mix(TW0[0], TW1[0], f), mix(TW0[1], TW1[1], f), mix(TW0[2], TW1[2], f));
    }
    st.twigN = n; st.twigV++;
  }
  function layGrass(st) {
    const r = genSeed(53), B = st.grassB, S = st.grassS, small = st.small;
    let n = 0;
    const put = (x, z, yaw, h, w, lean, straw, sd) => { if (n >= 1600) return; B[4 * n] = x; B[4 * n + 1] = z; B[4 * n + 2] = yaw; B[4 * n + 3] = h; S[4 * n] = w; S[4 * n + 1] = lean; S[4 * n + 2] = straw; S[4 * n + 3] = sd; n++; };
    // the cushion's short grass, sparser and shorter toward the feathered rim
    const nShort = small ? 380 : 1050;
    for (let j = 0; j < nShort; j++) {
      const th = r() * TAU, rho = Math.sqrt(r()), R = mossR(th);
      const x = MOSS.x + Math.cos(th) * R * rho, z = MOSS.z + Math.sin(th) * R * rho;
      const edge = (1.04 - rho) * R * 0.96;
      const a = r() * TAU, h0 = r(), w0 = r(), l0 = r(), s0 = r(), d0 = r();
      if (edge < 0.05) continue;
      if (Math.hypot(x - EGG.X, z - EGG.Z) < 0.26 || Math.hypot(x - NEST[0], z - NEST[1]) < 0.56 * 0.85 * (small ? 1.3 : 1) || Math.hypot(x - POST[0], z - POST[1]) < 0.18) continue;
      const k = sstep(0.05, 0.4, edge);
      put(x, z, a, (0.05 + 0.11 * h0) * (0.4 + 0.6 * k) * (small ? 1.5 : 1), (0.016 + 0.01 * w0) * (small ? 1.8 : 1), (l0 - 0.3) * 0.5, s0 < 0.2 ? 1 : 0, d0);
    }
    // the hare's tuft: long spring grass, 0.8 tall at its back, lower in front
    const nTuft = small ? 140 : 300;
    for (let j = 0; j < nTuft; j++) {
      const a = r() * TAU, rr = Math.sqrt(r()) * 0.42;
      const x = TUFT[0] + Math.cos(a) * rr * 1.25, z = TUFT[1] + Math.sin(a) * rr * 0.8;
      const back = clamp(0.5 - (z - TUFT[1]) / 0.6, 0, 1);
      const h = (0.42 + 0.38 * r()) * (0.7 + 0.45 * back) * (1 - 0.45 * (rr / 0.42));
      put(x, z, r() * TAU, h, (0.02 + 0.012 * r()) * (small ? 1.7 : 1), (Math.cos(a) * 0.3 + (r() - 0.5) * 0.3) * (rr / 0.42 + 0.3), r() < 0.22 ? 1 : 0, r());
    }
    // the long grass the hare bolts through: from its tuft along the three bounds of its way, a little lower toward the end
    const nRun = small ? 150 : 220, way = [0, 0, BOLT_PATH[0], BOLT_PATH[1], BOLT_PATH[2], BOLT_PATH[3], BOLT_PATH[4] * (small ? 0.55 / 0.75 : 1), BOLT_PATH[5]];
    for (let j = 0; j < nRun; j++) {
      const u = r() * 3, k = Math.min(2, Math.floor(u)), w = u - k, ax = way[2 * k], az = way[2 * k + 1], bx = way[2 * k + 2], bz = way[2 * k + 3];
      const side = (r() - 0.5) * 0.32 * (1 - 0.25 * u / 3), dl = Math.hypot(bx - ax, bz - az) || 1, x = TUFT[0] + mix(ax, bx, w) - (bz - az) / dl * side, z = TUFT[1] + mix(az, bz, w) + (bx - ax) / dl * side;
      const h = (grassTop(small, u) + 0.12 * r() * (1 - 0.15 * u / 3) * (small ? BOLT_SMALL : 1)) * (1 - 0.5 * Math.abs(side) / 0.16);
      put(x, z, r() * TAU, h, (0.02 + 0.012 * r()) * (small ? 1.7 : 1), (r() - 0.5) * 0.3, r() < 0.22 ? 1 : 0, r());
    }
    st.grassN = n;
  }
  // The little solid things: the catkins (posed each frame) first, then hazel's crimson flowers and the primroses (left out on the small
  // page).
  function layBlobs(st) {
    const r = genSeed(91), small = st.small, M = st.blobM, Cc = st.blobC, K = st.blobK;
    let n = 0;
    const put = (q, sx, sy, sz, x, y, z, c, kind) => { compose(M, 16 * n, q, sx, sy, sz, x, y, z); Cc[3 * n] = c[0]; Cc[3 * n + 1] = c[1]; Cc[3 * n + 2] = c[2]; K[4 * n] = kind; K[4 * n + 1] = 1; K[4 * n + 2] = 0; K[4 * n + 3] = 0; n++; };
    const nCat = CAT_N[small], ck = small ? 1.55 : 1;
    st.catN = nCat;
    for (let j = 0; j < nCat; j++) {
      const cu = HAZEL[j % 3 === 2 ? 2 : j % 2], t = j % 3 === 2 ? 0.35 + 0.6 * r() : 0.42 + 0.56 * r();
      catmull(cu, t, P3);
      st.catX[j] = P3[0]; st.catY[j] = P3[1] - 0.01; st.catZ[j] = P3[2]; st.catAx[j] = (r() - 0.5) * 0.3; st.catAz[j] = (r() - 0.5) * 0.3; st.catVx[j] = 0; st.catVz[j] = 0;
      st.catLen[j] = (0.048 + 0.012 * r()) * ck; st.catW[j] = 0.021 * ck; st.catSeed[j] = r() * TAU;
      for (let q = 0; q < 4; q++) {
        const i = 4 * j + q, c = L(COL.catkin);
        K[4 * i] = 2; K[4 * i + 1] = 1; K[4 * i + 2] = 0; K[4 * i + 3] = 0;
        for (let k = 0; k < 3; k++) Cc[3 * i + k] = c[k] * (0.92 + 0.04 * q);
      }
    }
    n = 4 * nCat;
    const flower = L(COL.hazelFlower);
    for (let j = 0; j < (small ? 4 : 9); j++) {
      catmull(HAZEL[j % 2], 0.5 + 0.45 * r(), P3);
      for (let q = 0; q < 3; q++) {
        Q1[0] = 0; Q1[1] = 0; Q1[2] = 0; Q1[3] = 1;
        const kk = small ? 1.6 : 1;
        put(Q1, 0.008 * kk, 0.016 * kk, 0.008 * kk, P3[0] + (r() - 0.5) * 0.02, P3[1] + 0.012 + 0.01 * q, P3[2] + (r() - 0.5) * 0.02, flower, 0);
      }
    }
    if (!small) {
      const spots = [[-1.12, 0.52], [-0.86, 0.66], [-0.6, 0.6], [-1.38, 0.36], [-0.98, 0.38], [-0.72, 0.8], [-1.25, 0.72], [-0.47, 0.42]];
      const leaf = L(COL.leaf), petal = L(COL.primrose), eye = L(COL.eye);
      for (const [fx, fz] of spots) {
        const y0 = mossY(fx, fz);
        for (let q = 0; q < 6; q++) {
          const a = q / 6 * TAU + r() * 0.5, f = 0.85 + 0.3 * r();
          qEuler(Q1, 0, a, 0.32, 'XYZ');
          put(Q1, 0.095, 0.011, 0.036, fx + Math.cos(a) * 0.07, y0 + 0.02, fz - Math.sin(a) * 0.07, leaf.map((v) => v * f), 5);
        }
        // the flower faces up and toward the viewer (tilted about x), each petal two lobes (the notch between them)
        const tilt = 0.85 + 0.25 * r(), fy = y0 + 0.085, yaw0 = r() * TAU;
        qAxis(Q2, 1, 0, 0, tilt);
        for (let q = 0; q < 5; q++) {
          const a = yaw0 + q / 5 * TAU;
          for (const side of [-1, 1]) {
            const aa = a + side * 0.2;
            qEuler(Q3, 0, aa, 0, 'XYZ'); qMul(Q1, Q2, Q3);
            qApply(P3, 0, Q2, Math.cos(aa) * 0.04, 0, -Math.sin(aa) * 0.04);
            put(Q1, 0.032, 0.007, 0.023, P3[0] + fx, P3[1] + fy, P3[2] + fz, petal, 3);
          }
        }
        qApply(P3, 0, Q2, 0, 0.006, 0);
        put(Q2, 0.02, 0.008, 0.02, P3[0] + fx, P3[1] + fy, P3[2] + fz, eye, 0);
      }
    }
    st.blobN = n;
  }

  // ── The ear ─────────────────────────────────────────────────────────────────
  // One step of the voice's pitch, its finer movement and how clearly it is a voice.
  function voiceStep(st, how) {
    const p = how.mic ? how.pitch : -1;
    if (p >= 0) {
      if (st.pitchFor < PITCH_ONSET - 1e-9) { st.pitch = (st.pitch * st.pitchFor + p * STEP) / (st.pitchFor + STEP); st.fine = st.drone = st.pitch; st.pitchFor += STEP; }
      else { st.pitch = follow(st.pitch, p, PITCH_RATE, PITCH_RATE); st.fine = follow(st.fine, p, FINE_RATE, FINE_RATE); st.drone = follow(st.drone, p, DRONE_RATE, DRONE_RATE); }
      st.sinceVoice = 0;
    } else st.sinceVoice += STEP;
    // (a long silence forgets the voice: the next one is weighed over its first 0.1 s and placed directly)
    if (st.sinceVoice > PITCH_REST[0]) { st.pitch = follow(st.pitch, 0.5, PITCH_REST[1], PITCH_REST[1]); st.fine = follow(st.fine, st.pitch, 2, 2); st.drone = st.fine; st.pitchFor = 0; }
    if (how.mic && (how.told === undefined ? how.pitch >= 0 : how.told)) st.clear = follow(st.clear, how.clear, CLEAR_RATE[0], CLEAR_RATE[1]);
    else if (!how.mic) st.clear = settle(follow(st.clear, 0, CLEAR_RATE[1], CLEAR_RATE[1]));
    st.voiceK = sstep(EVEN[0], EVEN[1], st.clear);
  }
  // Valentine's pitchAbove (see valentine.js): the pitch, 0 to 1, from the 32 log bands (0 to 255, without Gain), or -1 with none to read.
  function pitchAbove(st, bands, gain, dt, clear) {
    if (!bands || bands.length < 12) return -1;
    const over = Math.pow(10, HEAR[1] / 10), t = dt > 0 ? dt : 0, voice = clear >= EVEN[1];
    let top = 0, weight = 0, any = 0;
    for (let b = 0; b < 12; b++) if (bands[b] > any) any = bands[b];
    const settling = !voice && any > 0 && st.floorFor < FLOOR_HOLD[1];
    if (settling) st.floorFor += t;
    for (let b = 0; b < 12; b++) {
      const v = bands[b];
      if (settling || st.floor[b] < 0 || v < st.floor[b]) st.floor[b] = v;
      const e = Math.pow(10, v * BYTE_DB / 10) - over * Math.pow(10, st.floor[b] * BYTE_DB / 10), c = e > 1 ? 10 * Math.log10(e) / BYTE_DB : 0;
      st.excess[b] = c; weight += (c / 255) * (c / 255); if (c > top) top = c;
    }
    st.loudest = Math.max(top, st.loudest - HEAR[4] * t);
    const read = weight * gain * gain > HEAR_LEAST && top >= st.loudest - HEAR[3];
    for (let b = 0; b < 12; b++) {
      if (read && voice && st.excess[b] > 0 && st.excess[b] >= top - FLOOR_HOLD[0]) continue;
      st.floor[b] = Math.min(bands[b], st.floor[b] + HEAR[0] * t);
    }
    if (!read) return -1;
    let sum = 0, moment = 0;
    for (let b = 0; b < 12; b++) if (st.excess[b] > 0) { const w = Math.pow(10, HEAR[2] * (st.excess[b] - top) * BYTE_DB / 10); sum += w; moment += b * w; }
    return clamp((moment / sum - HEAR[5]) / HEAR[6], 0, 1);
  }
  // One step of the ear: each run's z, the voice's shape and colour, and each run's row.
  function hear(st, how) {
    const voiced = how.mic && how.level > NORM[3], clear = how.mic && how.level > GATE[0] ? 1 : 0;
    st.gate += (clear - st.gate) * (1 - Math.exp(-(clear ? GATE[1] : GATE[2]) * STEP)); if (!clear) st.gate = settle(st.gate);
    st.voice += (clear - st.voice) * (1 - Math.exp(-(clear ? VOICE_RATE[0] : VOICE_RATE[1]) * STEP)); if (!clear) st.voice = settle(st.voice);
    st.hush = clear ? 0 : st.hush + STEP;
    if (clear || st.hush > TALK[0]) st.talk = settle(follow(st.talk, clear, VOICE_RATE[0], TALK[1]));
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
      st.shape[b] = how.mic ? (st.z[b] - mean) / Math.max(st.size, SHAPE[1]) : 0;
      const want = how.mic ? clamp(st.voice * TONE[0] * st.voiceK * st.tone[b] + st.gate * st.shape[b] * SHAPE[2], SHAPE[3], SHAPE[4]) : 0;
      st.rows[b] += (want - st.rows[b]) * (1 - Math.exp(-(want > st.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) st.rows[b] = settle(st.rows[b]);
    }
  }
  // One step of the level, the sibilants, and the settings as they are followed.
  function levels(st, how) {
    st.level = how.mic ? how.level : 0; st.flame = how.mic ? how.flame : 0; st.slow = how.mic ? how.slow : 0;
    st.trebleFloor = follow(st.trebleFloor, how.mic ? how.treble : 0, FLOOR_RATE[0], FLOOR_RATE[1]);
    st.sparkle = settle(follow(st.sparkle, how.mic ? clamp((how.treble - st.trebleFloor) * TREBLE, 0, 1) : 0, SPARKLE_RATE[0], SPARKLE_RATE[1]));
    looks(st, how);
  }
  // The settings: Pattern style cross-fades over STYLE_FADE; Bunny chance and Egg count are taken at once (the nest's eggs rise and sink);
  // Camera drift slowly.
  const STYLE_FADE = 0.6, DRIFT_RATE = 0.3;
  function looks(st, how) {
    const want = how.style === undefined ? st.style : how.style;
    if (want !== st.style) { st.styleFrom = st.styleMix < 0.5 ? st.styleFrom : st.style; st.style = want; st.styleMix = 0; }
    st.styleMix = Math.min(1, st.styleMix + STEP / STYLE_FADE);
    if (how.bunny !== undefined) st.bunny = clamp(how.bunny, 0, 100);
    if (how.eggCount !== undefined) st.eggCount = clamp(how.eggCount, 0, 100);
    if (how.drift !== undefined) st.drift = toward(st.drift, how.drift, 1 - Math.exp(-DRIFT_RATE * STEP));
  }
  // The settings put on at once (when the scene starts).
  function snapLooks(st, how) {
    if (how.style !== undefined) { st.style = st.styleFrom = how.style; st.styleMix = 1; }
    if (how.bunny !== undefined) st.bunny = clamp(how.bunny, 0, 100);
    if (how.drift !== undefined) st.drift = how.drift;
    if (how.eggCount !== undefined && clamp(how.eggCount, 0, 100) !== st.eggCount) { st.eggCount = clamp(how.eggCount, 0, 100); layOut(st, st.small); }
  }

  // ── The pen ─────────────────────────────────────────────────────────────────
  function resetAcc(st) { st.accN = 0; st.accGate = 0; st.accW = 0; st.accBeat = 0; st.accFine = 0; st.accFineN = 0; }
  // A voice's belt: a turn in its home course, then a turn in the course beside it on the side of it the pitch sits on (taken as that belt
  // starts), and back; so the arm is never more than a course from where the pitch asks, and of two voices more than two courses apart the
  // higher's arm is never under the lower's (voices closer than that can write in each other's courses: the arm shows a pitch to a course).
  function beltCourse(st) {
    if (st.beltK % 2 === 0) return st.home;
    const c = st.home + st.beltSide;
    return c >= 0 && c < st.nc ? c : st.home;
  }
  // The bend a cell is written with, from its fine pitch (the mean over the cell) against the voice's drone, in courses of seven (so the
  // small page's five courses bend as far for the same voice), as a share of the page's own course.
  function bendOf(fine, pitch) {
    const d = (fine - pitch) * COURSE_OF[1], a = Math.abs(d);
    return BEND[0] * Math.sign(d) * clamp((a - BEND[1]) / (BEND[2] - BEND[1]), 0, 1);
  }
  // One step of the carriage and the pen: the course the pitch holds, the collar and the tip, the pen down or lifted, and the cell the pen
  // has just left written (or not).
  function penStep(st, how) {
    const mic = how.mic, idle = !mic && how.idle, t = st.clock, nc = st.nc, mid = (nc - 1) / 2;
    let want = st.coursePos;
    if (idle) {
      // half a turn in each course, middle first, then out by belts
      const k = Math.floor(t / IDLE[0]);
      want = Math.round(mid);
      for (let q = 0; q < BELTS.length; q++) { const c = Math.round(mid) + BELTS[(k + q) % BELTS.length]; if (c >= 0 && c < nc) { want = c; break; } }
    } else if (mic && st.sinceVoice < 0.3) want = st.voiceK > 0.5 ? courseOf(st.pitch, nc) : mid;
    else if (st.sinceVoice > PITCH_REST[0]) want = follow(st.coursePos, mid, 0.6, 0.6);
    const music = mic && st.voiceK <= 0.5 && st.level > 0.1;
    if (music) want = mid;
    st.coursePos = want;
    if (mic && how.pitch >= 0) st.voicedFor += STEP;
    if (mic && st.gate > 0.5) st.soundFor += STEP;
    const placed = mic && st.sinceVoice < 0.3 && st.voicedFor >= PLACE_AFTER;
    let home = st.home;
    if (!idle && st.sinceVoice > PITCH_REST[0]) { home = -1; if (st.gate < 0.5) { st.voicedFor = 0; st.soundFor = 0; } }
    else if (home < 0) { if (placed) home = clamp(Math.round(st.voiceK > 0.5 ? courseOf(st.fine, nc) : mid), 0, nc - 1); }
    else home = clamp(heldPlace(want, home), 0, nc - 1);
    if (home !== st.home) { st.home = home; st.beltK = 0; st.beltCells = 0; st.beltSide = courseOf(st.pitch, nc) >= home ? 1 : -1; }
    if (idle || st.home < 0 || music) st.course = clamp(Math.round(want), 0, nc - 1);
    else st.course = beltCourse(st);
    // the collar glides there on a damped spring; the tip follows it with a little play
    const yT = courseY(st.course, nc), wc = TAU * COLLAR[0], w2 = TAU * TIP[0];
    st.collarV += (wc * wc * (yT - st.collarY) - 2 * COLLAR[1] * wc * st.collarV) * STEP; st.collarY += st.collarV * STEP;
    st.tipV += (w2 * w2 * (st.collarY - st.tipY) - 2 * TIP[1] * w2 * st.tipV) * STEP; st.tipY += st.tipV * STEP;
    const travel = Math.abs(yT - st.collarY) > TRAVEL[0] || Math.abs(st.collarV) > TRAVEL[1];
    st.travel = travel ? 1 : 0;
    // the pen: down while writing, lifted while it travels, between words, and through the set piece
    const writing = st.piece === NONE && (idle || (mic && (st.home >= 0 || st.soundFor > SOUND_AFTER)));
    st.lift = follow(st.lift, travel || !writing ? 1 : st.gate > 0.3 || idle ? 0 : 0.35, LIFT_RATE[0], LIFT_RATE[1]);
    // the cell under the pen (at the egg's left limb)
    const uPen = ((0.5 + st.phi / TAU) % 1 + 1) % 1, cellNow = Math.floor(uPen * st.ncell) % st.ncell;
    st.accN++;
    if (mic && st.gate > 0.5) st.accGate++;
    st.accW += idle ? clamp(IDLE_LEVEL / 0.5, 0, 1) : st.flame;
    if (how.beat) st.accBeat = 1;
    const kk = 1 - Math.exp(-3.5 * STEP);
    if (mic && st.gate > 0.5) for (let b = 0; b < VOICES; b++) st.sm01[b] += (clamp(0.5 + 0.5 * st.rows[b], 0.03, 1) - st.sm01[b]) * kk;
    if (mic && how.pitch >= 0) { st.accFine += st.fine; st.accFineN++; }
    if (cellNow === st.cell) return;
    const prev = st.cell; st.cell = cellNow;
    if (prev < 0) { resetAcc(st); return; }
    const voiced = idle ? true : mic && st.accGate >= 0.5 * st.accN;
    if (!writing || travel || !voiced || st.lift > 0.5) { st.word = 0; resetAcc(st); return; }
    // the motif: chosen word by word by the balance of the low, mid and high runs at the word's start, held at least 0.5 s, changed only
    // at a gap or after 1.5 s
    const sm = st.sm01, sh = st.shape;
    let lo = (sm[0] + sm[1] + sm[2]) / 3, mi = (sm[3] + sm[4] + sm[5]) / 3, hi = (sm[6] + sm[7]) / 2;
    const minCells = Math.max(1, Math.round(MOTIF[0] / st.cellDur)), maxCells = Math.max(2, Math.round(MOTIF[1] / st.cellDur));
    let motif;
    if (idle) motif = 4;
    else if (st.word === 0) { motif = st.motifCells > 0 && st.motifCells < minCells ? st.wordMotif : scoreOf(lo, mi, hi, sh); st.motifCells = 0; }
    else if (st.motifCells >= maxCells) { motif = scoreOf(lo, mi, hi, sh); if (motif !== st.wordMotif) st.motifCells = 0; }
    else motif = st.wordMotif;
    if (st.stamp) motif = 3;
    if (motif !== 3) st.wordMotif = motif;
    st.motifCells++; st.word++;
    // the weight and the bend
    const wAvg = st.accW / Math.max(1, st.accN);
    let w = idle ? 0.3 + 0.3 * wAvg : sstep(WEIGHT[0], WEIGHT[1], wAvg);
    if (st.accBeat > 0 && music) w = Math.min(1, w + BEAT_BOLD);
    let bend = 0;
    if (idle) bend = BEND[0] * IDLE[1] * Math.sin(TAU * t / IDLE[2]);
    else if (st.accFineN > 0 && st.voiceK > 0.5 && !music) bend = bendOf(st.accFine / st.accFineN, st.drone);
    if (motif === 3) { w = 1; bend = 0; }
    const cool = COOL[0] + COOL[1] * sstep(COOL[2], COOL[3], st.level);
    const stamp = phase(t, 1000);
    writeCell(st, st.hero, st.course, prev, sm, Math.max(0.02, w), bend, motif, st.stage, stamp, cool, lo, mi, hi);
    unifyPair(st, st.hero, st.course, prev);
    if (motif === 3) { if ((prev & 1) === 0) writeCell(st, st.hero, st.course, (prev + 1) % st.ncell, sm, 1, 0, 3, st.stage, stamp, cool, lo, mi, hi); st.stamp = 0; }
    st.written++; st.dipFor += st.cellDur;
    if (!idle && !music && ++st.beltCells >= st.ncell) { st.beltK++; st.beltCells = 0; st.beltSide = courseOf(st.pitch, nc) >= st.home ? 1 : -1; }
    if (st.dipFor >= DIP_EVERY && st.stage < 3 && !st.dipOn) { st.dipFor = 0; startDip(st, st.stage, st.stage + 1, t, DIP[0], DIP[1], 0); }
    resetAcc(st);
  }
  const IDLE_LEVEL = 0.3;                   // with Idle animation, the pen writes as if to this level
  // A motif's score: the low runs lead a band (0), the mid wolf's teeth (1), the high wheat ears (2).
  function scoreOf(lo, mi, hi, sh) {
    const shLo = (sh[0] + sh[1] + sh[2]) / 3, shMi = (sh[3] + sh[4] + sh[5]) / 3, shHi = (sh[6] + sh[7]) / 2;
    const a = lo + MOTIF[2] * shLo, b = mi + MOTIF[2] * shMi + MOTIF[3], c = hi + MOTIF[2] * shHi + MOTIF[4];
    return a >= b && a >= c ? 0 : b >= c ? 1 : 2;
  }
  // A dip: from stage `from` to `to` (4, the knock's ground), its waterline climbing from t0 over `climb`, its film draining over `drain`.
  function startDip(st, from, to, t0, climb, drain, knock) {
    st.dipOn = knock ? 2 : 1; st.dipFrom = from; st.dipTo = to; st.dipAt = t0; st.dipClimb = climb; st.dipDrain = drain; st.dips++;
  }
  // The dip in progress at time t: its waterline (of the egg's height, -1 with none), where its film has drained to, and whether done.
  const DIPS = new Float64Array(3);
  function dipState(st, t) {
    DIPS[0] = -1; DIPS[1] = 2; DIPS[2] = 0;
    if (!st.dipOn) return DIPS;
    const e = t - st.dipAt;
    if (e < st.dipClimb) { DIPS[0] = -0.03 + 1.08 * (e / st.dipClimb); return DIPS; }
    if (e < st.dipClimb + st.dipDrain) { DIPS[0] = 1.1; DIPS[1] = 1.05 - 1.12 * ((e - st.dipClimb) / st.dipDrain); return DIPS; }
    DIPS[2] = 1;
    return DIPS;
  }
  // How long ago a cell was written, from its stamp (both phases of 1000 s; the stamp is kept as a 32-bit float, so one written now can read a
  // hair after now: that is now, not 1000 s ago).
  function ageOf(now, stamp) { const a = ((now - stamp) % 1000 + 1000) % 1000; return a > 999 ? 0 : a; }
  // The wear: once a second, a cell older than WEAR[1] (it wore away in the shader over the 20 s before) is cleared.
  function wearStep(st) {
    if (st.piece !== NONE || Math.floor(st.clock) === Math.floor(st.clock - STEP)) return;
    const now = phase(st.clock, 1000), D = st.DATA;
    for (let c = 0; c < st.nc; c++) for (let i = 0; i < st.ncell; i++) {
      const o = at(st.hero, c, i, 2);
      if (D[o] > 0) { const age = ageOf(now, D[o + 3]); if (age > WEAR[1] + 1) { D[o] = 0; markRow(st, st.hero * MAXC + c); } }
    }
  }

  // ── The thump ───────────────────────────────────────────────────────────────
  function thump(st) {
    st.thumps++;
    if (st.piece !== NONE || st.clock < st.restUntil) { accent(st); return false; }
    reveal(st);
    return true;
  }
  // The last dip and the reveal, from now: the lathe stops, the dip, the melt, the varnish, the flight to the nest, the fresh egg.
  function reveal(st) {
    const t = st.clock;
    st.piece = STOP; st.thumpAt = t; st.reveals++; st.accentsNow = 0; st.dipped = 0; st.drained = 0; st.flown = 0; st.freshDone = 0; st.turned = 0; st.stamp = 0;
    st.ground[st.hero] = st.groundTurn % 4; st.groundTurn++;
    // the wear is held as it is at the knock, for good (the finished egg keeps it); what has worn away whole is let go
    const now = phase(t, 1000), D = st.DATA;
    st.wearAt[st.hero] = now;
    for (let c = 0; c < st.nc; c++) for (let i = 0; i < st.ncell; i++) { const o = at(st.hero, c, i, 2); if (D[o] > 0 && ageOf(now, D[o + 3]) >= WEAR[1]) { D[o] = 0; markRow(st, st.hero * MAXC + c); } }
    st.omega0 = st.omega;
    if (st.dipOn) { if (t - st.dipAt >= st.dipClimb) st.stage = st.dipTo; st.dipOn = 0; }
    // the most-written side: the quarter turn with the most wax; it comes face-on when the turn from T.TURN ends (turnD)
    let best = -1, bestAt = 0;
    const win = Math.round(st.ncell / 4);
    for (let i = 0; i < st.ncell; i++) {
      let sum = 0;
      for (let q = -win / 2; q < win / 2; q++) for (let c = 0; c < st.nc; c++) sum += D[at(st.hero, c, ((i + q) % st.ncell + st.ncell) % st.ncell, 2)];
      if (sum > best) { best = sum; bestAt = i; }
    }
    st.aimAt = TAU * (bestAt + 0.5) / st.ncell - Math.PI / 2;
    // the nest jolts; the hare's ears shoot up, and it bolts as Bunny chance says
    for (let k = 0; k < SLOTS; k++) if (isNest(st, k)) { st.neKickAt[k] = t + st.neDelay[k]; st.neKickAmp[k] = 1.6; }
    if (hareShown(st)) { st.earUpV += 6; startBolt(st); }
    st.shiver = 1;
  }
  // A peak while the set piece is on or in its rest: during it the nest eggs jump with one gleam and the ears flick; in the rest the pen
  // stamps a rosette and the bead is pressed once. At most one each ACCENT[0], ACCENT[1] in all for a set piece and its rest.
  function accent(st) {
    const t = st.clock;
    if (t - st.lastAccent < ACCENT[0] || st.accentsNow >= ACCENT[1]) { st.accentsHeld++; return; }
    st.lastAccent = t; st.accentsNow++; st.accents++;
    if (st.piece !== NONE) {
      let pick = -1, n = 0;
      for (let k = 0; k < SLOTS; k++) if (isNest(st, k)) { st.neKickAt[k] = t + st.neDelay[k]; st.neKickAmp[k] = 0.9; st.neHopV[k] = Math.max(st.neHopV[k], 0.9); n++; }
      if (n) { let q = Math.floor(rand(st) * n); for (let k = 0; k < SLOTS; k++) if (isNest(st, k) && q-- === 0) pick = k; }
      if (pick >= 0) { st.neGleamAt[pick] = t; st.gleams++; }
      if (hareShown(st)) { st.earLV += 5; st.earRV -= 5; }
    } else { st.stamp = 1; st.stampAt = t; st.beadPress = 1; }
  }
  // A speed profile with eased ends, a quarter each: the share of the way gone by f of the time (its peak speed 4/3 of the way over the
  // time).
  function trapez(f) {
    f = clamp(f, 0, 1);
    if (f < 0.25) return (f * f / 0.25) / 1.5;
    if (f > 0.75) return 1 - ((1 - f) * (1 - f) / 0.25) / 1.5;
    return (0.25 / 1.5) + (f - 0.25) * (1 - 2 * 0.25 / 1.5) / 0.5;
  }
  function pieceStep(st) {
    if (st.piece === NONE) { st.melt = 2; st.gloss = 0; st.gleam = 0; st.warmK = 0; return; }
    const t = st.clock, since = t - st.thumpAt;
    // 0 to 0.15 s: the lathe stops; the arm swings back and the pen lifts (the bead holds its glow)
    st.omega = since < T.STOP ? st.omega0 * (1 - since / T.STOP) : 0;
    st.back = follow(st.back, since < T.BEAD0 ? 1 : 0, 9, 3);
    // the last dip (the knock's ground), and its film draining
    if (since >= T.DIP0 && !st.dipped) { st.dipped = 1; startDip(st, st.stage, 4, st.thumpAt + T.DIP0, T.DIP1 - T.DIP0, T.DRAIN1 - T.DIP1, 1); }
    if (since >= T.DRAIN1 && !st.drained) { st.drained = 1; st.dipOn = 0; st.stage = 4; }
    // the turn: stopped, then from T.TURN to the most-written side face-on (never faster than a turn in 6 s), then slowly, eased in
    if (since < T.TURN) st.phi += st.omega * STEP;
    else {
      if (!st.turned) {
        st.turned = 1; st.phiStop = st.phi;
        let d = (st.aimAt - st.phi) / TAU; d -= Math.round(d);
        st.phiAim = st.phi + d * TAU; st.turnD = Math.max(T.TURN_D[0], T.TURN_D[1] * Math.abs(d));
      }
      const e = since - T.TURN - st.turnD;
      st.phi = mix(st.phiStop, st.phiAim, trapez((since - T.TURN) / st.turnD)) + (e <= 0 ? 0 : TAU / HOLD_TURN * (e < 0.5 ? e * e : e - 0.25));
    }
    // a ring of warmth settles round the crown and melts the wax off from the crown down
    st.warmK = since < T.WARM0 ? 0 : since < T.MELT0 ? ease((since - T.WARM0) / (T.MELT0 - T.WARM0)) : since < T.MELT1 ? 1 : Math.max(0, 1 - (since - T.MELT1) / 0.3);
    const mf = clamp((since - T.MELT0) / (T.MELT1 - T.MELT0), 0, 1);
    st.melt = since < T.MELT0 ? 1.08 : since < T.MELT1 ? 1.08 - 1.16 * (0.5 * mf + 0.5 * ease(mf)) : -1;
    // the varnish: one gleam from left to right; then glossy
    st.gloss = since < T.VARN0 ? 0 : clamp((since - T.VARN0) / (T.VARN1 - T.VARN0), 0, 1);
    const gf = (since - T.VARN0) / (T.VARN1 - T.VARN0);
    st.gleamX = gf >= 0 && gf < 1 ? -1.6 + 3.2 * gf : -3;
    st.gleam = gf >= 0 && gf < 1 ? Math.sin(Math.PI * gf) : 0;
    // the finished egg to the nest; the nest makes room, the oldest sinks into the lining
    if (since >= T.HOLD1 && !st.flown) { st.flown = 1; st.flying = st.hero; st.kind[st.hero] = 3; st.slotStyle[st.hero] = st.style; st.flyPhi = st.phi; makeRoom(st); }
    // a fresh ivory egg lowered into the ring
    if (since >= T.FRESH0 && !st.freshDone) {
      const slot = freeSlot(st);
      st.freshDone = 1;
      if (slot >= 0) { clearSlot(st, slot); st.kind[slot] = 4; st.ground[slot] = 0; st.slotStyle[slot] = -1; st.wearAt[slot] = -1; st.fresh = slot; }
    }
    if (since >= T.FLY1 && st.flying >= 0) landFlight(st);
    if (since >= T.FRESH1 && st.fresh >= 0) { st.hero = st.fresh; st.kind[st.hero] = 1; st.fresh = -1; st.stage = 0; st.cell = -1; st.word = 0; st.dipFor = 0; st.beltK = 0; st.beltCells = 0; }
    // the old bead is spent as the egg goes (over BEAD_OUT), and a new one gathers at the tip
    st.beadGather = since < T.HOLD1 ? 1 : since < T.BEAD0 ? 1 - clamp((since - T.HOLD1) / T.BEAD_OUT, 0, 1) : clamp((since - T.BEAD0) / (T.BEAD1 - T.BEAD0), 0, 1);
    if (since >= T.EARS0 && st.hareMode === 'gone' && st.bunny > 0) hareReturn(st);
    st.piece = since < T.DIP0 ? STOP : since < T.MELT0 ? DIPPING : since < T.VARN0 ? MELT : since < T.VARN1 ? VARNISH : since < T.HOLD1 ? HOLD : since < T.FLY1 ? TO_NEST : FRESH;
    if (since >= T.ANSWER) {
      st.piece = NONE; st.restUntil = t + REST; st.omega = TAU / HOLD_TURN; st.melt = 2; st.gloss = 0; st.gleam = 0; st.warmK = 0; st.beadGather = 1; st.resumes++;
      if (st.fresh >= 0) { st.hero = st.fresh; st.kind[st.hero] = 1; st.fresh = -1; st.stage = 0; st.cell = -1; }
      if (st.flying >= 0) landFlight(st);
    }
  }
  const isNest = (st, k) => (st.kind[k] === 2 || st.kind[k] === 5) && st.neSeat[k] >= 0;
  // Every egg moves one seat back; beyond the last seat it sinks into the lining (Egg count 0: the egg in the moss sinks away).
  function makeRoom(st) {
    for (let k = 0; k < SLOTS; k++) {
      if (!isNest(st, k) || st.neSink[k] > 0) continue;
      if (st.nestN === 0) { st.neSink[k] = 1e-4; st.neSinkRate[k] = NEST_SINK; continue; }
      st.neSeat[k]++;
      if (st.neSeat[k] < st.seatN) { st.neFx[k] = st.neX[k]; st.neFy[k] = st.neY[k]; st.neFz[k] = st.neZ[k]; st.neFyaw[k] = st.neYaw[k]; st.neMove[k] = 0; }
      else { st.neSink[k] = 1e-4; st.neSinkRate[k] = NEST_SINK; }
    }
  }
  // The flight lands: the finished egg lies at the front of the nest (or in the moss), keeping the style it was finished in.
  function landFlight(st) {
    const slot = st.flying; st.flying = -1;
    st.kind[slot] = st.nestN === 0 ? 5 : 2;
    seatOf(st, 0, SEAT);
    st.neSeat[slot] = 0; st.neX[slot] = st.neFx[slot] = SEAT[0]; st.neY[slot] = st.neFy[slot] = SEAT[1]; st.neZ[slot] = st.neFz[slot] = SEAT[2]; st.neYaw[slot] = st.neFyaw[slot] = SEAT[3];
    st.neSpin[slot] = st.flyPhi + (T.FLY1 - T.HOLD1) * TAU / HOLD_TURN - SEAT[3];
    st.neMove[slot] = 1; st.neRoll[slot] = 0; st.neRollV[slot] = 1.2; st.neHop[slot] = 0; st.neHopV[slot] = 0; st.neSink[slot] = 0; st.neSinkRate[slot] = NEST_SINK; st.neRise[slot] = 1;
    st.neKickAt[slot] = -1; st.neKickAmp[slot] = 0; st.neGleamAt[slot] = -10; st.neDelay[slot] = KICK[0] * hash01(slot, 11);
    if (st.nestN === 0) st.laidSlot = slot;
  }

  // ── The nest's eggs ─────────────────────────────────────────────────────────
  function nestStep(st) {
    const t = st.clock, w = TAU * ROCK[0], z = ROCK[1];
    // Egg count moved while running: eggs rise out of or sink into the lining at NEST_RATE a second
    const want = nestOf(st.eggCount, st.small);
    if (want !== st.nestN && st.piece === NONE) {
      layNest(st, want, false);
      let j = 0;
      for (let k = 0; k < SLOTS; k++) {
        if (!isNest(st, k) || st.neSink[k] > 0) continue;
        if (j < want) { st.kind[k] = 2; st.neSeat[k] = j; st.neFx[k] = st.neX[k]; st.neFy[k] = st.neY[k]; st.neFz[k] = st.neZ[k]; st.neFyaw[k] = st.neYaw[k]; st.neMove[k] = 0; j++; }
        else { st.neSink[k] = 1e-4; st.neSinkRate[k] = NEST_RATE; }
      }
      st.laidSlot = -1;
    }
    // every seat of the nest holds an egg: one not yet filled (Egg count raised while the eggs it lowered still sink and hold their slots) is
    // filled as soon as a slot is free
    if (st.piece === NONE && st.nestN > 0) {
      let held = 0;
      for (let k = 0; k < SLOTS; k++) if (isNest(st, k) && st.neSink[k] === 0 && st.neSeat[k] < st.nestN) held |= 1 << st.neSeat[k];
      for (let j = 0; j < st.nestN; j++) if (!(held & (1 << j)) && addNestEgg(st, j, 0) < 0) break;
    }
    for (let k = 0; k < SLOTS; k++) {
      if (!isNest(st, k)) continue;
      if (st.neKickAt[k] >= 0 && t >= st.neKickAt[k]) { st.neRollV[k] += st.neKickAmp[k] * (hash01(k, Math.floor(t * 7)) < 0.5 ? -1 : 1); st.neKickAt[k] = -1; }
      st.neRollV[k] += (-w * w * st.neRoll[k] - 2 * z * w * st.neRollV[k]) * STEP; st.neRoll[k] += st.neRollV[k] * STEP;
      if (st.neHop[k] > 0 || st.neHopV[k] > 0) {
        st.neHopV[k] -= HOP_G * STEP; st.neHop[k] += st.neHopV[k] * STEP;
        if (st.neHop[k] <= 0) {
          st.neHop[k] = 0; st.neHopV[k] = 0; st.neRollV[k] += 1.2;
          for (let o = 0; o < SLOTS; o++) if (o !== k && isNest(st, o) && Math.hypot(st.neX[o] - st.neX[k], st.neZ[o] - st.neZ[k]) < 0.4) { st.neKickAt[o] = t + 0.02; st.neKickAmp[o] = 0.5; }
        }
      }
      if (st.neMove[k] < 1) {
        st.neMove[k] = Math.min(1, st.neMove[k] + STEP);
        seatOf(st, st.neSeat[k], SEAT);
        const f = ease(st.neMove[k]);
        st.neX[k] = mix(st.neFx[k], SEAT[0], f); st.neY[k] = mix(st.neFy[k], SEAT[1], f) + 0.08 * Math.sin(Math.PI * f); st.neZ[k] = mix(st.neFz[k], SEAT[2], f); st.neYaw[k] = mix(st.neFyaw[k], SEAT[3], f);
      }
      if (st.neRise[k] < 1) st.neRise[k] = Math.min(1, st.neRise[k] + STEP * NEST_RATE);
      if (st.neSink[k] > 0) { st.neSink[k] += STEP * st.neSinkRate[k]; if (st.neSink[k] >= 1) { st.kind[k] = 0; st.neSeat[k] = -1; st.neSink[k] = 0; if (st.laidSlot === k) st.laidSlot = -1; } }
    }
    // a nest egg settles with a tiny rock every 5 to 8 s
    if (t > st.nextSettle) {
      let n = 0; for (let k = 0; k < SLOTS; k++) if (isNest(st, k)) n++;
      if (n) { let q = Math.floor(rand(st) * n); for (let k = 0; k < SLOTS; k++) if (isNest(st, k) && q-- === 0) st.neRollV[k] += SETTLE_ROCK[2]; }
      st.nextSettle = t + SETTLE_ROCK[0] + SETTLE_ROCK[1] * rand(st);
    }
  }
  // The bass and the syllables: the kit's beat kicks the eggs (weighted by the low rows times the level), each after its own delay; a
  // strong low syllable hops one, at most one each HOP[2].
  function nestBeat(st, lv) {
    const t = st.clock, low = (st.sm01[0] + st.sm01[1] + st.sm01[2]) / 3;
    for (let k = 0; k < SLOTS; k++) if (isNest(st, k)) { st.neKickAt[k] = t + st.neDelay[k]; st.neKickAmp[k] = KICK[1] * clamp(lv, 0, 1) * (KICK[2] + KICK[3] * low); }
    if (lv > HOP[3] && low > HOP[4] && t - st.lastEggHop > HOP[2]) {
      let n = 0;
      for (let k = 0; k < SLOTS; k++) if (canHop(st, k)) n++;
      if (n) {
        let q = Math.floor(rand(st) * n);
        for (let k = 0; k < SLOTS; k++) if (canHop(st, k) && q-- === 0) { const h = HOP[0] + (HOP[1] - HOP[0]) * clamp((lv - HOP[3]) / 0.4, 0, 1); st.neHopV[k] = Math.sqrt(2 * HOP_G * h); st.lastEggHop = t; st.eggHops++; }
      }
    }
  }

  // A nest egg that may hop: in the nest, risen, not sinking or hopping, and on top (in a nest of more than five).
  function canHop(st, k) { return isNest(st, k) && st.neSink[k] === 0 && st.neRise[k] >= 1 && st.neHop[k] === 0 && (st.nestN <= 5 || st.seatLayer[clamp(st.neSeat[k], 0, st.seatN - 1)] === 1); }
  const HOP_G = 9.8 * 0.55;                 // a hop's fall: a little slower than the world's, so it reads

  // ── The hare ────────────────────────────────────────────────────────────────
  const hareShown = (st) => st.bunny > 0 && (st.hareMode === 'ears' || st.hareMode === 'hop' || st.hareMode === 'sit');
  // Where a hop has the hare at time t: x, z, how low (its lift) and how far through it (0 to 1).
  const HOPQ = new Float64Array(4);
  function hopAt(st, t, out) {
    const e = clamp((t - st.hopAt) / HOP_GAP[2], 0, 1), down = e < 0.3 ? ease(e / 0.3) : e > 0.7 ? 1 - ease((e - 0.7) / 0.3) : 1;
    out[0] = mix(st.hopFrom[0], st.hopTo[0], sstep(0.25, 0.75, e)); out[1] = mix(st.hopFrom[1], st.hopTo[1], sstep(0.25, 0.75, e)); out[2] = -0.35 * down; out[3] = e;
    return out;
  }
  // How far up a sitting hare is at time t (0 to 1).
  function sitUp(st, t) { const e = (t - st.sitAt) / SIT[0]; return e < 0.2 ? ease(e / 0.2) : e > 0.8 ? 1 - ease((e - 0.8) / 0.2) : 1; }
  // The bolt, from wherever the hare is (in its form, part way through a hop, or sitting up: it gathers from there over BOLT[0]), along its
  // way through the long grass.
  function startBolt(st) {
    const from = st.hareMode === 'sit' ? 2 : st.hareMode === 'hop' ? 1 : 0;
    st.boltFrom = from; st.boltLift0 = 0; st.boltUp = 0;
    if (from === 1) { hopAt(st, st.clock, HOPQ); st.hareX = HOPQ[0]; st.hareZ = HOPQ[1]; st.boltLift0 = HOPQ[2]; }
    if (from === 2) st.boltUp = sitUp(st, st.clock);
    st.hareMode = 'bolt'; st.hareAt = st.clock + BOLT[0]; st.bolts++;
    const P = st.boltPath, reach = st.small ? 0.55 / 0.75 : 1;
    P[0] = st.hareX; P[1] = st.hareZ; P[2] = TUFT[0] + BOLT_PATH[0]; P[3] = TUFT[1] + BOLT_PATH[1]; P[4] = TUFT[0] + BOLT_PATH[2]; P[5] = TUFT[1] + BOLT_PATH[3]; P[6] = TUFT[0] + BOLT_PATH[4] * reach; P[7] = TUFT[1] + BOLT_PATH[5];
    st.boltHigh = st.bunny >= 100 ? 1 : 0;
  }
  // The ears at rest, as the hare comes (back) into its form: nothing left of their swing while it was away.
  function earsAtRest(st) { st.earL = st.earR = st.earLV = st.earRV = st.earLT = st.earRT = 0; st.earUp = 0; st.earUpV = 0; }
  function hareReturn(st) {
    st.hareMode = 'ears'; st.hareFade = 0; earsAtRest(st);
    const a = st.clock * 1.7;
    st.hareX = TUFT[0] + 0.14 * Math.cos(a); st.hareZ = TUFT[1] + 0.06 * Math.sin(a);
  }
  // The ears coming up on their spring (2 Hz, damping ratio 0.5): out of the grass as the hare comes back, and shooting up at the knock.
  function earUpStep(st) { const wu = TAU * 2; st.earUpV += (wu * wu * (1 - st.earUp) - 2 * 0.5 * wu * st.earUpV) * STEP; st.earUp += st.earUpV * STEP; }
  function hareStep(st) {
    const t = st.clock;
    st.shiver = settle(follow(st.shiver, 0, 2, 2));
    if (st.bunny <= 0) { if (st.hareMode !== 'bolt') { st.hareMode = 'none'; st.hareFade = 0; } }
    else if (st.hareMode === 'none') { st.hareMode = 'ears'; st.hareFade = 0; earsAtRest(st); }
    // (the knock's shoot-up plays out through the bolt's wind-up, until the first bound)
    if (st.hareMode === 'bolt') { if (t < st.hareAt) earUpStep(st); if (t - st.hareAt > 3 * BOLT[1] + 0.25) { st.hareMode = 'gone'; st.hareFade = 0; } return; }
    if (st.hareMode === 'gone' || st.hareMode === 'none') return;
    st.hareFade = follow(st.hareFade, 1, 1.5, 1.5);
    // the ears: up, swivelling one at a time; a loud syllable turns them to the egg; they settle after 2 s
    earUpStep(st);
    if (t > st.nextTwitch) { if (rand(st) < 0.5) st.earLT = (rand(st) - 0.5) * 1.6; else st.earRT = (rand(st) - 0.5) * 1.6; st.nextTwitch = t + TWITCH[0] + TWITCH[1] * rand(st); st.twitches++; }
    if (t - st.earsTurned > 2) { st.earLT *= Math.exp(-0.4 * STEP); st.earRT *= Math.exp(-0.4 * STEP); }
    const w = TAU * EAR_SPRING[0], z = EAR_SPRING[1];
    st.earLV += (w * w * (st.earLT - st.earL) - 2 * z * w * st.earLV) * STEP; st.earL += st.earLV * STEP;
    st.earRV += (w * w * (st.earRT - st.earR) - 2 * z * w * st.earRV) * STEP; st.earR += st.earRV * STEP;
    if (st.hareMode === 'hop' && t - st.hopAt >= HOP_GAP[2]) { st.hareMode = 'ears'; st.hareX = st.hopTo[0]; st.hareZ = st.hopTo[1]; }
    if (st.hareMode === 'sit' && t - st.sitAt > SIT[0]) st.hareMode = 'ears';
  }
  // A strong syllable (a beat with the level over LOUD_SYL): a loud syllable turns one ear or both toward the egg; the hare may hop, or at
  // Bunny chance 100 sit up.
  function hareHears(st, lv) {
    const t = st.clock;
    if (st.bunny <= 0 || st.hareMode !== 'ears' || st.piece !== NONE) return;
    st.earLT = -0.9; if (rand(st) < 0.6) st.earRT = -0.7; st.earsTurned = t;
    const top = st.bunny >= 100, gap = top ? HOP_GAP[1] : HOP_GAP[0];
    if (top && lv > SIT[2] && t - st.lastSit > SIT[1] && rand(st) < SIT[3]) { st.hareMode = 'sit'; st.sitAt = t; st.lastSit = t; st.sits++; return; }
    if (t - st.lastHop > gap && rand(st) < st.bunny / 100) {
      st.hareMode = 'hop'; st.hopAt = t; st.lastHop = t; st.hops++;
      const a = rand(st) * TAU, d = 0.18 + 0.12 * rand(st);
      st.hopFrom[0] = st.hareX; st.hopFrom[1] = st.hareZ;
      st.hopTo[0] = clamp(st.hareX + Math.cos(a) * d, TUFT[0] - 0.25, TUFT[0] + 0.25); st.hopTo[1] = clamp(st.hareZ + Math.sin(a) * d * 0.5, TUFT[1] - 0.12, TUFT[1] + 0.1);
    }
  }

  // ── The catkins ─────────────────────────────────────────────────────────────
  function catkinStep(st, how) {
    const t = st.clock, w = TAU * CAT[0], z = CAT[1], mic = how.mic, idle = !mic && how.idle;
    const wind = 0.05 * Math.sin(t * 0.7) + (mic ? 0.12 * st.slow : idle ? 0.06 : 0);
    const tre = mic ? clamp((how.treble - st.trebleFloor) * TREBLE, 0, 1) : 0;
    if (tre > CAT[2] && t - st.catShiverAt > CAT[3]) { st.catShiverAt = t; for (let j = 0; j < st.catN; j++) { st.catVx[j] += (rand(st) - 0.5) * CAT[4] * tre; st.catVz[j] += (rand(st) - 0.5) * CAT[4] * tre; } st.catShivers++; }
    for (let j = 0; j < st.catN; j++) {
      const s = st.catSeed[j], tx = wind * (0.6 + 0.4 * Math.sin(s + t * 0.9)), tz = 0.4 * wind * Math.sin(s * 2 + t * 0.6);
      st.catVx[j] += (-w * w * (st.catAx[j] - tx) - 2 * z * w * st.catVx[j]) * STEP; st.catAx[j] += st.catVx[j] * STEP;
      st.catVz[j] += (-w * w * (st.catAz[j] - tz) - 2 * z * w * st.catVz[j]) * STEP; st.catAz[j] += st.catVz[j] * STEP;
    }
  }

  // ── One step ────────────────────────────────────────────────────────────────
  function stepWax(st, how) {
    st.clock += STEP; st.n++;
    st.aspect = how.aspect > 0 ? how.aspect : ASPECTS[0];
    const mic = !!how.mic, idle = !mic && !!how.idle;
    voiceStep(st, how);
    hear(st, how);
    levels(st, how);
    pieceStep(st);
    // the lathe at its own pace (eased back to it after a set piece's slow turn)
    if (st.piece === NONE) { st.omega = follow(st.omega, TAU / TURN_S, 1, 1); st.phi += st.omega * STEP; st.back = follow(st.back, 0, 3, 3); }
    // the egg's small rock in its ring after the stop (5 Hz, 0.02 radians)
    const since = st.clock - st.thumpAt;
    st.rock = since >= T.STOP && since < T.STOP + 1.4 ? T.ROCK[1] * Math.exp(-(since - T.STOP) * T.ROCK[2]) * Math.sin(TAU * T.ROCK[0] * (since - T.STOP)) : 0;
    if (st.stamp && st.clock - st.stampAt > STAMP_FOR) st.stamp = 0;
    if (st.piece === NONE) penStep(st, how); else { st.cell = -1; st.word = 0; resetAcc(st); st.lift = follow(st.lift, 1, LIFT_RATE[0], LIFT_RATE[1]); }
    wearStep(st);
    // an ordinary dip finishing: the new stage (from when its waterline reaches the crown)
    if (st.dipOn === 1) { const d = dipState(st, st.clock); if (d[2]) { st.stage = st.dipTo; st.dipOn = 0; } else if (st.clock - st.dipAt >= st.dipClimb) st.stage = st.dipTo; }
    // the bead: 0.25 in silence (breathing), 1 loud; followed twice over, up at 3 a second and down at 1.5; one press for an accent
    const breath = Math.sin(TAU * BEAD[5] * st.clock);
    const want = mic ? (st.level < BEAD[8] ? BEAD[0] + BEAD[4] * breath : BEAD[0] + BEAD[1] * sstep(BEAD[8], 0.7, st.level)) : idle ? BEAD[6] + BEAD[7] * breath : BEAD[0] + BEAD[4] * breath;
    st.beadAim = follow(st.beadAim, want, BEAD[2], BEAD[3]); st.bead = follow(st.bead, st.beadAim, BEAD[2], BEAD[3]);
    st.beadPress = settle(follow(st.beadPress, 0, 1.5, 1.5));
    // beats: the nest rocks (the low rows times the level); the hare hears strong syllables
    if (how.beat && mic) {
      if (st.piece === NONE) { nestBeat(st, st.level); if (st.level > LOUD_SYL) hareHears(st, st.level); }
    }
    // the treble: a soft gleam across one nest egg's varnish, each at most once each GLEAM[0]
    if (mic && st.sparkle > 0.5 && st.clock - st.lastGleam > GLEAM[2]) {
      let n = 0; for (let k = 0; k < SLOTS; k++) if (isNest(st, k)) n++;
      if (n) { let q = Math.floor(rand(st) * n); for (let k = 0; k < SLOTS; k++) if (isNest(st, k) && q-- === 0 && st.clock - st.neGleamAt[k] > GLEAM[0]) { st.neGleamAt[k] = st.clock; st.lastGleam = st.clock; st.gleams++; } }
    }
    nestStep(st);
    hareStep(st);
    catkinStep(st, how);
    how.beat = false;
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most (what is left of a longer frame is let go).
  function advance(st, dt, how) {
    st.left += dt;
    let n = 0;
    while (st.left >= STEP / 2 && n < STEPS_MAX) { stepWax(st, how); st.left -= STEP; n++; }
    if (st.left >= STEP / 2) st.left = 0;
    return n;
  }

  // ── The thump machine ───────────────────────────────────────────────────────
  // The shatter machine (helix.js) hears the peaks, by DNA's rule, as Valentine's does: each peak it hears is thump()'s; none is shown it
  // until the mic has been on MIC_REARM since it last came on (kept for each machine); it starts again, whole, if the page stopped drawing
  // for a second while it was in pieces.
  let micOpens = 0;
  const micSeen = new WeakMap(), micOnFor = new WeakMap();
  function micOpening() { micOpens++; }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('timbre:mic', (e) => { if (e && e.detail && e.detail.state === 'acquiring') micOpening(); });
  function heedMachine(st, machine, ask) {
    ask.reconnectS = Infinity;
    const anew = micSeen.has(machine) && micSeen.get(machine) !== micOpens;
    micSeen.set(machine, micOpens);
    const was = micOnFor.get(machine), on = !ask.live ? -1 : anew || was < 0 ? 0 : (was || 0) + ask.dt;
    micOnFor.set(machine, on);
    const peak = ask.peak;
    if (on < MIC_REARM) ask.peak = 0;
    const event = machine.step(ask);
    ask.peak = peak;
    if (event === 'shatter' || event === 'jostle') thump(st);
    else if (event === 'reset') {
      st.restarts++;
      if (ask.live) {
        const dt = ask.dt; ask.dt = MIC_REARM; ask.peak = 0; machine.step(ask);
        ask.dt = 0; ask.peak = on < MIC_REARM ? 0 : peak; const again = machine.step(ask);
        ask.dt = dt; ask.peak = peak;
        if (again === 'shatter') { thump(st); return again; }
      }
    }
    return event;
  }

  // ── What is drawn ───────────────────────────────────────────────────────────
  const COL = {
    ivory: 0xecdcc0, ivoryEdge: 0x9f8a68, yellow: 0xe9bd3a, orange: 0xe0782a, red: 0xb3261e,
    grounds: [0x17120f, 0x1f3b27, 0x1d2550, 0x5e1714],
    amber: 0xf0a640, wax: 0x2b1d14, beadLight: 0xffb054, melt: 0xffcf8a,
    ash: 0xc9ad86, grain: 0x8e7354, brass: 0xc49a4c,
    moss: [0x4d7a2c, 0x6f9a3a], grass: [0x5c8f3a, 0x86b04a], straw: 0xc8b27a,
    primrose: 0xf1e3a0, eye: 0xe8b83a, leaf: 0x4f7d2e,
    twig: [0x6e5236, 0x9a7a52], dryGrass: 0xbfa676, lining: 0x5c7a2e,
    ear: 0x8b7456, earTip: 0x1d1916, earEdge: 0xd8c8a8, back: 0x5a4430, body: 0x7d6446, belly: 0x9c8466, scut: 0xefe9de,
    catkin: 0xc9c35c, hazel: 0x5a4632, hazelFlower: 0xb0263a,
  };
  const DYES = [COL.ivory, COL.yellow, COL.orange, COL.red];
  const HALOS = 2;
  function createSheet() {
    return {
      eggM: new Float32Array(16 * SLOTS), iA: new Float32Array(4 * SLOTS), iB: new Float32Array(4 * SLOTS), iC: new Float32Array(4 * SLOTS), iD: new Float32Array(4 * SLOTS), iE: new Float32Array(4 * SLOTS), eggN: 0,
      standYaw: 0, collar: new Float64Array(4), armM: new Float32Array(16), stylusM: new Float32Array(16), bead: new Float64Array(4), beadE: 0, beadLight: new Float64Array(4),
      halo: new Float32Array(4 * HALOS), haloC: new Float32Array(3 * HALOS), ring: new Float64Array(5), key: 1,
      harePos: new Float32Array(3 * HARE_V.total), hareNor: new Float32Array(3 * HARE_V.total), hareA: 0, hareDark: 1, hareRim: 0.3, hareCut: -9, hareCount: 0, hareShown: 0, wake: new Float32Array(16),
      catM: new Float32Array(16 * 4 * CAT_N[0]), orbit: 0, clock: 0, sway: 0, shiver: 0, tex: 0,
      tip: new Float64Array(3), heroAt: new Float64Array(3), freshAt: new Float64Array(4), flyAt: new Float64Array(3),
    };
  }
  const DP = new Float64Array(4), HPL = new Float64Array(3 * 4), HPF = new Float64Array(3 * 3), HSC = new Float64Array(3 * 3);
  // A pose of the hare, blended between two key poses by f: into POSE_BODY (x, y, a, b for each of its 11 spine points), HPF (the forelegs:
  // x, y, radius), HPL (the hind legs), HSC (the scut, three points round its middle).
  const POSE_BODY = new Float64Array(4 * 11), POSE_SCUT = new Float64Array(3);
  function scutOf() { const sx = POSE_SCUT[0], sy = POSE_SCUT[1], sr = POSE_SCUT[2]; for (let i = 0; i < 3; i++) { HSC[3 * i] = sx - (i - 1) * sr * 0.6; HSC[3 * i + 1] = sy + (i - 1) * sr * 0.2; HSC[3 * i + 2] = sr * (i === 1 ? 1 : 0.7); } }
  function poseOf(a, b, f) {
    for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) POSE_BODY[4 * i + k] = mix(a.body[i][k], b.body[i][k], f);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) HPF[3 * i + k] = mix(a.fore[i][k], b.fore[i][k], f);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) HPL[3 * i + k] = mix(a.hind[i][k], b.hind[i][k], f);
    for (let k = 0; k < 3; k++) POSE_SCUT[k] = mix(a.scut[k], b.scut[k], f);
    scutOf();
  }
  // The pose as it is, eased toward the key pose b by f.
  function poseToward(b, f) {
    for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) POSE_BODY[4 * i + k] = mix(POSE_BODY[4 * i + k], b.body[i][k], f);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) HPF[3 * i + k] = mix(HPF[3 * i + k], b.fore[i][k], f);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) HPL[3 * i + k] = mix(HPL[3 * i + k], b.hind[i][k], f);
    for (let k = 0; k < 3; k++) POSE_SCUT[k] = mix(POSE_SCUT[k], b.scut[k], f);
    scutOf();
  }
  // An angle turned the shorter way from a toward b by f.
  function turnToward(a, b, f) { let d = (b - a) / TAU; d -= Math.round(d); return a + d * TAU * f; }
  // The hare's mesh is written into out.harePos and out.hareNor (world), point by point (hv the next).
  let hv = 0, hx0 = 0, hy0 = 0, hz0 = 0, hcy = 1, hsy = 0, hk0 = 1, hpos = null, hnor = null;
  function hput(lx, ly, lz, nx, ny, nz) {
    hpos[3 * hv] = hx0 + (lx * hcy + lz * hsy) * hk0; hpos[3 * hv + 1] = hy0 + ly * hk0; hpos[3 * hv + 2] = hz0 + (-lx * hsy + lz * hcy) * hk0;
    const nl = Math.hypot(nx, ny, nz) || 1;
    hnor[3 * hv] = (nx * hcy + nz * hsy) / nl; hnor[3 * hv + 1] = ny / nl; hnor[3 * hv + 2] = (-nx * hsy + nz * hcy) / nl; hv++;
  }
  // A tube in the hare's side plane: n points of arr (each `stride` numbers: x, y, in-plane radius, and at +3 a side half-width, or the
  // radius times bk), at side offset zo, seg points round, capped at its start and end if asked.
  function htube(n, arr, stride, side, bk, zo, seg, capStart, capEnd) {
    if (capStart) { const tx = arr[stride] - arr[0], ty = arr[stride + 1] - arr[1], tl = Math.hypot(tx, ty) || 1, a = arr[2]; hput(arr[0] - tx / tl * a, arr[1] - ty / tl * a, zo, -tx, -ty, 0); }
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1), tx = arr[stride * i1] - arr[stride * i0], ty = arr[stride * i1 + 1] - arr[stride * i0 + 1], tl = Math.hypot(tx, ty) || 1;
      const nx = -ty / tl, ny = tx / tl, A = arr[stride * i + 2], B = side ? arr[stride * i + 3] : A * bk, Am = Math.max(A, 1e-3), Bm = Math.max(B, 1e-3);
      for (let s = 0; s < seg; s++) {
        const c = Math.cos(TAU * s / seg), sn = Math.sin(TAU * s / seg);
        hput(arr[stride * i] + nx * A * c, arr[stride * i + 1] + ny * A * c, zo + B * sn, nx * c / Am, ny * c / Am, sn / Bm);
      }
    }
    if (capEnd) { const tx = arr[stride * (n - 1)] - arr[stride * (n - 2)], ty = arr[stride * (n - 1) + 1] - arr[stride * (n - 2) + 1], tl = Math.hypot(tx, ty) || 1, a = arr[stride * (n - 1) + 2]; hput(arr[stride * (n - 1)] + tx / tl * a, arr[stride * (n - 1) + 1] + ty / tl * a, zo, tx, ty, 0); }
  }
  // The hare's mesh for its pose (POSE_BODY and the rest): each part a tube of elliptic sections round its spine, placed at (x, y, z),
  // facing yaw, scaled hk; the ears swivelled by sw0 and sw1, tilted back by tilt, spread apart, thickened by earK and lengthened by
  // earLenK, raised by earUp. Returns how many points it wrote.
  function hareMesh(out, x, y, z, yaw, hk, sw0, sw1, tilt, spread, earK, earLenK, earUp) {
    hv = 0; hx0 = x; hy0 = y; hz0 = z; hcy = Math.cos(yaw); hsy = Math.sin(yaw); hk0 = hk; hpos = out.harePos; hnor = out.hareNor;
    // the ears: from the back of the head, each turned by its own spread, tilt and swivel, a long spoon of elliptic sections
    const ex = POSE_BODY[4 * 7] - 0.01, ey = POSE_BODY[4 * 7 + 1] + 0.7 * POSE_BODY[4 * 7 + 2];
    for (let side = 0; side < 2; side++) {
      qEuler(Q1, side ? -spread : spread, 0, tilt, 'XYZ'); qAxis(Q2, 0, 1, 0, side ? sw1 : sw0); qMul(Q3, Q1, Q2);
      const len = EAR.LEN * earLenK * clamp(earUp, 0.2, 1.3), zb = (side ? -1 : 1) * 0.028;
      qApply(DP, 0, Q3, 0, 1, 0); const ly0 = DP[0], ly1 = DP[1], ly2 = DP[2];
      qApply(DP, 0, Q3, 1, 0, 0); const lx0 = DP[0], lx1 = DP[1], lx2 = DP[2];
      qApply(DP, 0, Q3, 0, 0, 1); const lz0 = DP[0], lz1 = DP[1], lz2 = DP[2];
      for (let r = 0; r < EAR_RINGS; r++) {
        const s = EAR.S[r], bend = EAR.BEND * s * s, cx = ex + ly0 * len * s - lx0 * bend, cy = ey + ly1 * len * s - lx1 * bend, cz = zb + ly2 * len * s - lx2 * bend;
        const th = EAR.TH[r] * earK, wd = EAR.W[r] * earK;
        for (let q = 0; q < EAR_SEG; q++) {
          const c = Math.cos(TAU * q / EAR_SEG), sn = Math.sin(TAU * q / EAR_SEG);
          hput(cx + lx0 * th * c + lz0 * wd * sn, cy + lx1 * th * c + lz1 * wd * sn, cz + lx2 * th * c + lz2 * wd * sn,
            lx0 * c / th + lz0 * sn / wd, lx1 * c / th + lz1 * sn / wd, lx2 * c / th + lz2 * sn / wd);
        }
      }
      hput(ex + ly0 * len * 1.03 - lx0 * EAR.BEND, ey + ly1 * len * 1.03 - lx1 * EAR.BEND, zb + ly2 * len * 1.03 - lx2 * EAR.BEND, ly0, ly1, ly2);
    }
    htube(HB, POSE_BODY, 4, true, 1, 0, HSEG, true, true);
    htube(3, HPF, 3, false, 1, 0.06, LEG_SEG, false, true); htube(3, HPF, 3, false, 1, -0.06, LEG_SEG, false, true);
    htube(4, HPL, 3, false, 0.85, 0.075, LEG_SEG, false, true); htube(4, HPL, 3, false, 0.85, -0.075, LEG_SEG, false, true);
    htube(3, HSC, 3, false, 1, 0, SCUT_SEG, true, true);
    hpos = null; hnor = null;
    return hv;
  }
  const HARE_TOPO = hareTopology();
  // One egg's numbers for the shell, at n: iA (slot, ground, style, stage), iB (waterline, dips to, wet, drained to), iC (melt, gloss,
  // gleam, gleam's place), iD (clip, live, fade, warmth), iE (style it fades from, how far).
  function setEgg(out, n, slot, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1, d2, d3, e0, e1, e2) {
    const o = 4 * n;
    out.iA[o] = slot; out.iA[o + 1] = a1; out.iA[o + 2] = a2; out.iA[o + 3] = a3;
    out.iB[o] = b0; out.iB[o + 1] = b1; out.iB[o + 2] = b2; out.iB[o + 3] = b3;
    out.iC[o] = c0; out.iC[o + 1] = c1; out.iC[o + 2] = c2; out.iC[o + 3] = c3;
    out.iD[o] = d0; out.iD[o + 1] = d1; out.iD[o + 2] = d2; out.iD[o + 3] = d3;
    out.iE[o] = e0; out.iE[o + 1] = e1; out.iE[o + 2] = e2; out.iE[o + 3] = 0;
  }
  function setHalo(out, i, x, y, z, size, c0, c1, c2, k) {
    out.halo[4 * i] = x; out.halo[4 * i + 1] = y; out.halo[4 * i + 2] = z; out.halo[4 * i + 3] = k > 0.003 ? size : 0;
    out.haloC[3 * i] = c0 * k; out.haloC[3 * i + 1] = c1 * k; out.haloC[3 * i + 2] = c2 * k;
  }
  // What the scene looks like now, into out: every number three.js is handed.
  function dress(out, st) {
    const t = st.clock, small = st.small, dip = dipState(st, t);
    let n = 0;
    // the hero: on its stand, turning (the knock's dip and drain, the melt, the varnish)
    const hero = st.hero;
    if (st.kind[hero] === 1) {
      qEuler(Q1, st.rock, st.phi, st.rock * 0.6, 'YXZ');
      compose(out.eggM, 16 * n, Q1, 1, 1, 1, EGG.X, EGG.Y, EGG.Z);
      const live = st.piece === NONE || st.piece === STOP || st.piece === DIPPING ? 1 : 0, wet = st.dipOn === 2 ? 1 : 0;
      setEgg(out, n++, hero, st.ground[hero], st.style, st.stage, dip[0], st.dipTo, wet, dip[1], st.melt, st.gloss, st.gleam, st.gleamX, -99, live, 1, st.warmK, st.styleFrom, st.styleMix, st.piece === NONE ? phase(t, 1000) : st.wearAt[hero]);
    }
    // the finished egg on its arc to the nest: lifted off its ring, along a gentle arc, laid on its side
    if (st.flying >= 0) {
      const since = t - st.thumpAt, f = clamp((since - T.HOLD1) / (T.FLY1 - T.HOLD1), 0, 1);
      seatOf(st, 0, SEAT);
      const S = NEST_EGG * (small ? 1.3 : 1), gx = NEST[0] + SEAT[0], gy = SEAT[1], gz = NEST[1] + SEAT[2];
      const lift = 0.25 * sstep(0, 0.25, f);
      const x = mix(EGG.X, gx, sstep(0.15, 1, f)), z = mix(EGG.Z, gz, sstep(0.15, 1, f));
      const y = mix(EGG.Y + lift, gy, sstep(0.25, 1, f)) + 0.45 * Math.sin(Math.PI * sstep(0.15, 1, f));
      const sc = mix(1, S, sstep(0.05, 0.75, f));
      const spinEnd = st.flyPhi + (T.FLY1 - T.HOLD1) * TAU / HOLD_TURN;
      qEuler(Q2, 0, st.flyPhi + (since - T.HOLD1) * TAU / HOLD_TURN, 0, 'YXZ');
      qEuler(Q3, 0, SEAT[3], 0, 'XYZ'); qAxis(Q4, 0, 0, 1, -Math.PI / 2); qMul(Q1, Q3, Q4); qAxis(Q4, 0, 1, 0, spinEnd - SEAT[3]); qMul(Q3, Q1, Q4);
      qSlerp(Q1, Q2, Q3, sstep(0.1, 0.95, f));
      compose(out.eggM, 16 * n, Q1, sc, sc, sc, x, y, z);
      out.flyAt[0] = x; out.flyAt[1] = y; out.flyAt[2] = z;
      const fs = st.slotStyle[st.flying] >= 0 ? st.slotStyle[st.flying] : st.style;
      setEgg(out, n++, st.flying, st.ground[st.flying], fs, 4, -1, 0, 0, 2, -1, 1, 0, -3, -99, 0, 1, 0, fs, 1, st.wearAt[st.flying]);
    }
    // the fresh egg, lowered into the ring from just above it, fading in
    if (st.fresh >= 0) {
      const since = t - st.thumpAt, f = ease((since - T.FRESH0) / (T.FRESH1 - T.FRESH0));
      const y = EGG.Y + FRESH_FALL[0] * (1 - f), a = sstep(0, FRESH_FALL[1], f);
      qEuler(Q1, 0, st.phi, 0, 'YXZ');
      compose(out.eggM, 16 * n, Q1, 1, 1, 1, EGG.X, y, EGG.Z);
      out.freshAt[0] = EGG.X; out.freshAt[1] = y; out.freshAt[2] = EGG.Z; out.freshAt[3] = a;
      setEgg(out, n++, st.fresh, 0, st.style, 0, -1, 0, 0, 2, 2, 0, 0, -3, -99, 1, a, 0, st.style, 1, -1);
    } else out.freshAt[3] = 0;
    // the nest's eggs, lying on their sides
    for (let k = 0; k < SLOTS; k++) {
      if (!isNest(st, k)) continue;
      const S = NEST_EGG * (small ? 1.3 : 1) * (st.neRise[k] < 1 ? ease(st.neRise[k]) * 0.3 + 0.7 : 1);
      const sinkY = st.neSink[k] > 0 ? -ease(st.neSink[k]) * EGG.R * S * 2.4 : 0, riseY = st.neRise[k] < 1 ? -(1 - ease(st.neRise[k])) * EGG.R * S * 2.2 : 0;
      qEuler(Q1, 0, st.neYaw[k], 0, 'XYZ');
      qAxis(Q2, 1, 0, 0, st.neRoll[k] * 0.5); qMul(Q3, Q1, Q2);
      qAxis(Q2, 0, 0, 1, -Math.PI / 2); qMul(Q1, Q3, Q2);
      qAxis(Q2, 0, 1, 0, st.neSpin[k]); qMul(Q3, Q1, Q2);
      compose(out.eggM, 16 * n, Q3, S, S, S, NEST[0] + st.neX[k], st.neY[k] + st.neHop[k] + sinkY + riseY, NEST[1] + st.neZ[k]);
      const ge = t - st.neGleamAt[k], gl = ge >= 0 && ge < GLEAM[1] ? Math.sin(Math.PI * ge / GLEAM[1]) : 0;
      const sty = st.slotStyle[k] >= 0 ? st.slotStyle[k] : MIXED;
      setEgg(out, n++, k, st.ground[k], sty, 4, -1, 0, 0, 2, -1, 1, gl * 0.8, -1.4 + 2.8 * clamp(ge / GLEAM[1], 0, 1), st.neSink[k] > 0 || st.neRise[k] < 1 ? 0.005 : -99, 0, 1, 0, sty, 1, st.wearAt[k]);
    }
    out.eggN = n;
    out.standYaw = st.phi;
    // the rig: the collar at the course's height, the arm out to the stylus at the egg's left limb
    const y = st.tipY, v = clamp((y - (EGG.Y - EGG.H / 2)) / EGG.H, 0.02, 0.98), r = eggR(v), back = st.back, lift = st.lift, k15 = small ? 1.5 : 1;
    const tx = EGG.X - r - 0.004 - 0.05 * lift - 0.16 * back, ty = y + 0.02 * lift + 0.04 * back, tz = EGG.Z - 0.05 * back;
    out.tip[0] = tx; out.tip[1] = ty; out.tip[2] = tz;
    const dl = Math.hypot(-1, 0.42, -0.32), dx = -1 / dl, dy = 0.42 / dl, dz = -0.32 / dl;
    qUnit(Q1, 0, 1, 0, dx, dy, dz);
    compose(out.stylusM, 0, Q1, k15, k15, k15, tx, ty, tz);
    const hx = tx + dx * 0.23 * k15, hy = ty + dy * 0.23 * k15, hz = tz + dz * 0.23 * k15;
    out.collar[0] = POST[0]; out.collar[1] = st.collarY; out.collar[2] = POST[1]; out.collar[3] = small ? 1.3 : 1;
    const ax = hx - POST[0], ay = hy - st.collarY, az = hz - POST[1], al = Math.hypot(ax, ay, az);
    qUnit(Q1, 0, 1, 0, ax / al, ay / al, az / al);
    compose(out.armM, 0, Q1, small ? 1.4 : 1, al, small ? 1.4 : 1, POST[0], st.collarY, POST[1]);
    // the bead of molten beeswax at the tip: its glow and size go with the level
    const g = st.bead * st.beadGather + 0.35 * st.beadPress;
    const br = (0.024 + 0.014 * g) * k15 * (0.3 + 0.7 * st.beadGather);
    out.bead[0] = tx - 0.012; out.bead[1] = ty + 0.006; out.bead[2] = tz + 0.006; out.bead[3] = br;
    out.beadE = 0.25 + 1.6 * g;
    out.beadLight[0] = tx - 0.05; out.beadLight[1] = ty + 0.03; out.beadLight[2] = tz + 0.12; out.beadLight[3] = (0.1 + 0.55 * g * g) * k15;
    setHalo(out, 0, out.bead[0], out.bead[1], out.bead[2] + 0.02, 0.2 * k15 * (0.5 + 0.6 * g), 1.0, 0.62, 0.25, 0.12 + 0.26 * g * g);
    setHalo(out, 1, out.bead[0], out.bead[1], out.bead[2] + 0.02, 0.06 * k15 * (0.8 + 0.4 * g), 1.0, 0.78, 0.45, 0.15 + 0.3 * g);
    // the melt's ring of warmth round the egg (always drawn, nothing at all when there is none, so its program is made with the rest)
    const vm = clamp(st.melt, 0.02, 0.98);
    out.ring[0] = EGG.Y - EGG.H / 2 + vm * EGG.H; out.ring[1] = eggR(vm) * 1.45; out.ring[2] = 0.55 * st.warmK; out.ring[3] = 0.62 * 0.55 * st.warmK; out.ring[4] = 0.3 * 0.55 * st.warmK;
    out.key = 0.8 + 0.45 * sstep(0.05, 0.8, st.slow);
    out.sway = 0.04 + 0.12 * st.slow; out.shiver = st.shiver;
    dressHare(out, st);
    dressCatkins(out, st);
    out.orbit = orbitAt(t, st.drift);
    out.clock = t;
  }
  const HARE_RIM = [0.3, 1];                // the hare's rim light: as it is, and sitting up dark against the light
  function setWake(out, i, x, z, r, s) { if (i < 4) { out.wake[4 * i] = x; out.wake[4 * i + 1] = z; out.wake[4 * i + 2] = r; out.wake[4 * i + 3] = s; } return i + 1; }
  function dressHare(out, st) {
    const t = st.clock, small = st.small, hk = small ? 1.35 : 1, earK = small ? 1.6 : 1, earLenK = small ? 1.15 : 1;
    for (let k = 0; k < 16; k++) out.wake[k] = k % 4 === 2 ? 1 : 0;
    out.hareShown = 0; out.hareCount = 0; out.hareA = 0; out.hareDark = 1; out.hareRim = HARE_RIM[0]; out.hareCut = -9;
    if (st.hareMode === 'none' || st.hareMode === 'gone') {
      // nothing shows: the ears are put out of sight, and nothing at all is drawn of them
      poseOf(HARE_POSES.alert, HARE_POSES.alert, 0); hareMesh(out, st.hareX, -3, st.hareZ, -1.87, hk, 0, 0, 0.25, 0.32, earK, earLenK, 1); out.hareCount = HARE_TOPO.earIndex;
      return;
    }
    let x = st.hareX, z = st.hareZ, yaw = -1.87, lift = 0, all = false, alpha = st.hareFade, earBack = 0, dark = 1, wn = 0, cut = -9;
    poseOf(HARE_POSES.alert, HARE_POSES.alert, 0);
    if (st.hareMode === 'hop') {
      hopAt(st, t, HOPQ); x = HOPQ[0]; z = HOPQ[1]; lift = HOPQ[2];
      wn = setWake(out, wn, x, z, 0.22, 0.22 * Math.sin(Math.PI * HOPQ[3]));
    } else if (st.hareMode === 'sit') {
      const up = sitUp(st, t);
      poseOf(HARE_POSES.alert, HARE_POSES.sit, up); all = true; yaw = Math.PI * 0.8; dark = mix(1, 0.45, up);
    } else if (st.hareMode === 'bolt') {
      const e = t - st.hareAt, P = st.boltPath;
      if (e < 0) {
        // the wind-up: from where it was it gathers, turns to its way and drops into the grass (the grass's tops coming up over it): sitting
        // up, the whole hare, its darkness easing back; in its form or part way through a hop, its ears, coming up where they are
        const w = ease(1 + e / BOLT[0]), yawB = Math.atan2(-(P[3] - P[1]), P[2] - P[0]);
        if (st.boltFrom === 2) { poseOf(HARE_POSES.alert, HARE_POSES.sit, st.boltUp); all = true; dark = mix(mix(1, 0.45, st.boltUp), 1, w); }
        poseToward(HARE_POSES.gather, w); yaw = turnToward(st.boltFrom === 2 ? Math.PI * 0.8 : -1.87, yawB, w); lift = st.boltLift0 * (1 - w); cut = grassTop(small, 0) * w;
      }
      if (e >= 0) {
        const bound = Math.min(2, Math.floor(e / BOLT[1])), f = clamp((e - bound * BOLT[1]) / BOLT[1], 0, 1);
        const ax = P[2 * bound], az = P[2 * bound + 1], bx = P[2 * bound + 2], bz = P[2 * bound + 3];
        x = mix(ax, bx, f); z = mix(az, bz, f);
        // in the long grass a bound keeps the legs under its tops (only the back, the ears and the scut rise over them, the rest is not drawn);
        // at Bunny chance 100 the third bound leaps clear of them, the whole hare seen at its top (it rises out of the grass and drops back in)
        const top = grassTop(small, bound + f), clear = bound === 2 && st.boltHigh, high = clear ? BOLT_GRASS[2] * (small ? 0.8 * BOLT_SMALL : 1) : top - BOLT_GRASS[1] * hk;
        lift = high * Math.sin(Math.PI * f) - 0.05; cut = top;
        yaw = Math.atan2(-(bz - az), bx - ax);
        if (f < 0.18) poseOf(HARE_POSES.gather, HARE_POSES.stretch, ease(f / 0.18));
        else if (f > 0.72) poseOf(HARE_POSES.stretch, HARE_POSES.gather, ease((f - 0.72) / 0.28));
        else poseOf(HARE_POSES.stretch, HARE_POSES.stretch, 0);
        all = true; earBack = bound === 0 ? ease(f / 0.18) : 1;
        alpha = bound === 2 ? 1 - sstep(0.35, 0.95, f) : 1;
        for (let q = 0; q <= bound; q++) { const age = e - (q + 1) * BOLT[1]; if (age > -BOLT[1]) wn = setWake(out, wn, P[2 * q + 2], P[2 * q + 3], 0.24, 0.3 * Math.max(0, 1 - Math.max(0, age) / BOLT[2])); }
        wn = setWake(out, wn, P[0], P[1], 0.26, 0.3 * Math.max(0, 1 - e / BOLT[2]));
      }
    }
    // (the ears shoot up at the knock, through the wind-up; on the bounds they are laid back)
    const earUp = st.hareMode === 'bolt' && t >= st.hareAt ? 1 : clamp(st.earUp, 0, 1.3);
    const tilt = mix(0.25, 1.35, earBack) - 0.15 * (earUp - 1), spread = 0.32 * (1 - 0.6 * earBack);
    const baseY = all ? Math.max(0, lift) : lift;
    hareMesh(out, x, baseY, z, yaw, hk, st.earL, st.earR, tilt, spread, earK, earLenK, earUp);
    out.hareShown = alpha > 0.003 ? 1 : 0; out.hareA = alpha; out.hareDark = dark; out.hareRim = mix(HARE_RIM[0], HARE_RIM[1], (1 - dark) / 0.55); out.hareCut = cut;
    out.hareCount = all ? HARE_TOPO.index.length : HARE_TOPO.earIndex;
  }
  function dressCatkins(out, st) {
    const M = out.catM;
    for (let j = 0; j < st.catN; j++) {
      let px = st.catX[j], py = st.catY[j], pz = st.catZ[j];
      for (let q = 0; q < 4; q++) {
        const ax = st.catAx[j] * (1 + 0.35 * q), az = st.catAz[j] * (1 + 0.35 * q);
        const dx = Math.sin(ax), dz = Math.sin(az), dy = -Math.sqrt(Math.max(0.05, 1 - dx * dx - dz * dz)), dl = Math.hypot(dx, dy, dz);
        const len = st.catLen[j], cx = px + dx * len * 0.5, cyy = py + dy * len * 0.5, cz = pz + dz * len * 0.5;
        qUnit(Q1, 0, -1, 0, dx / dl, dy / dl, dz / dl);
        const w = st.catW[j] * (q === 3 ? 0.8 : 1);
        compose(M, 16 * (4 * j + q), Q1, w, len * 0.88, w, cx, cyy, cz);
        px += dx * len; py += dy * len; pz += dz * len;
      }
    }
  }

  // ── The scene's shaders ─────────────────────────────────────────────────────
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const glv = (h) => 'vec3(' + L(h).map((v) => v.toFixed(4)).join(', ') + ')';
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
  // A translucent colour drawn so that over the page it is what it says (the moss's feathered rim).
  const ALPHA_GLSL = `
    vec3 toS(vec3 c) { c = max(c, 0.0); return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
    vec3 toL(vec3 c) { c = max(c, 0.0); return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
    vec3 acesF(vec3 x) { vec3 v = x * (1.1 / 0.6); return clamp((v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081), 0.0, 1.0); }
    vec3 acesInv(vec3 y) { y = clamp(y, 0.0, 0.985); vec3 qa = y * 0.983729 - 1.0, qb = y * 0.432951 - 0.0245786, qc = y * 0.238081 + 0.000090537;
      return (-qb - sqrt(max(qb * qb - 4.0 * qa * qc, 0.0))) / (2.0 * qa) * (0.6 / 1.1); }
    vec3 viaAlpha(vec3 c, float a) { if (a > 0.995) return c; a = clamp(a, 1e-3, 1.0); return acesInv(toL(a * toS(acesF(c)))) / a; }`;
  // The relief of the wax: a bump from the screen-space slope of its height (three's perturbNormalArb, under its own name).
  const BUMP_GLSL = `
    vec3 waxBump(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDir) {
      vec3 vSigmaX = normalize(dFdx(surf_pos.xyz)), vSigmaY = normalize(dFdy(surf_pos.xyz));
      vec3 R1 = cross(vSigmaY, surf_norm), R2 = cross(surf_norm, vSigmaX);
      float fDet = dot(vSigmaX, R1) * faceDir;
      vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
      return normalize(abs(fDet) * surf_norm - vGrad);
    }`;
  // The shell: one shader for every egg (instanced). Per egg: iA (slot, ground, style, stage: 4 the knock's ground), iB (a dip's waterline,
  // the stage it dips to, wet (the knock's dip), where its film has drained to), iC (the melt's front, gloss, the gleam, where the gleam
  // is), iD (clip below this world height, live (the fresh trail's glow), its fade, the warm ring), iE (the style it fades from, how far, the wear's clock). The
  // writing comes from a float texture: 4 texels a cell (rows 0-3, rows 4-7, weight / bend / motif*4+stage / written at, cooling / the
  // low, mid and high shares), a row of cells a course, 7 courses an egg.
  const SHELL_VDECL = `
    attribute vec4 iA, iB, iC, iD, iE;
    varying vec3 vLoc; varying vec4 vA, vB, vC, vD, vE; varying vec3 vWorld, vCenter; varying float vScale;`;
  const SHELL_VBEGIN = 'vLoc = position; vA = iA; vB = iB; vC = iC; vD = iD; vE = iE;';
  const SHELL_VPROJ = `
    { vec4 wp = vec4(transformed, 1.0), cp = vec4(0.0, 0.0, 0.0, 1.0); float sc = 1.0;
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp; cp = instanceMatrix * cp; sc = length(instanceMatrix[0].xyz);
    #endif
      wp = modelMatrix * wp; cp = modelMatrix * cp; vWorld = wp.xyz; vCenter = cp.xyz; vScale = sc; }`;
  const SHELL_FDECL = `
    ${NOISE_GLSL}
    ${BUMP_GLSL}
    ${MASKS}
    uniform highp sampler2D uData;
    uniform float uNC, uNCell, uCellDur, uClock, uSmall, uPhase, uRelief, uMinPx;
    uniform vec3 uDye[4]; uniform vec3 uGround[4]; uniform vec3 uEdgeK, uWaxC, uAmberC, uMeltC;
    varying vec3 vLoc; varying vec4 vA, vB, vC, vD, vE; varying vec3 vWorld, vCenter; varying float vScale;
    float gH = 0.0, gRough = 0.5, gEnv = 1.0, gLimb = 0.0, gEdge = 0.0, gCut = 0.0, gWet = 0.0; vec3 gEmit = vec3(0.0);
    vec4 cellAt(int slot, int c, int i, int j) { int n = int(uNCell + 0.5); i = ((i % n) + n) % n; return texelFetch(uData, ivec2(i * 4 + j, slot * ${MAXC} + c), 0); }
    float cv(float d, float aa) { return 1.0 - smoothstep(-aa, aa, d); }
    float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
    float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
      vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2, v0 = p - p0, v1 = p - p1, v2 = p - p2;
      vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0), pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0), pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
      float s = sign(e0.x * e2.y - e0.y * e2.x);
      vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
      return -sqrt(d.x) * sign(d.y);
    }
    float ndot2(vec2 a, vec2 b) { return a.x * b.x - a.y * b.y; }
    float sdRhombus(vec2 p, vec2 b) { p = abs(p); float h = clamp((-2.0 * ndot2(p, b) + ndot2(b, b)) / dot(b, b), -1.0, 1.0);
      float d = length(p - 0.5 * b * vec2(1.0 - h, 1.0 + h)); return d * sign(p.x * b.y + p.y * b.x - b.x * b.y); }
    // a drop stroke: thin (ra) at pa, its bulb (rb) at pb
    float sdDrop(vec2 p, vec2 pa, vec2 pb, float ra, float rb) {
      p -= pa; pb -= pa; float h = dot(pb, pb);
      vec2 q = vec2(dot(p, vec2(pb.y, -pb.x)), dot(p, pb)) / h;
      q.x = abs(q.x);
      float b = ra - rb; vec2 c = vec2(sqrt(max(h - b * b, 1e-6)), b);
      float k = c.x * q.y - c.y * q.x, m = dot(c, q), n = dot(q, q);
      if (k < 0.0) return sqrt(h * n) - ra;
      if (k > c.x) return sqrt(h * (n + 1.0 - 2.0 * q.y)) - rb;
      return m - ra;
    }
    int motifOf(vec4 t2, int style) { int m = int(floor(t2.z / 4.0 + 0.01)); if (m >= 3) return m; if (style == ${STRIPES}) return 5; if (style == ${EARS}) return 2; if (style == ${TEETH}) return 1; return m; }
    float stageOf(vec4 t2) { return t2.z - 4.0 * floor(t2.z / 4.0 + 0.01); }
    bool joins(vec4 a, vec4 b, int ma, int mb) { return b.x > 0.0 && ma == mb && abs(mod(a.w - b.w + 500.0, 1000.0) - 500.0) < 1.6 * uCellDur; }
    float hOf(float w, float b) { return min(${glf(HEIGHT[0])} + ${glf(HEIGHT[1])} * w, 0.96 - 2.0 * abs(b)); }
    float ycOf(float b) { return 0.5 + b; }
    float runOf(vec4 r0, vec4 r1, int k) { return k < 4 ? r0[k] : r1[k - 4]; }
    // The wax in one cell of one course: how much of it covers this point (0..1), the stage the line was written in, its fresh glow.
    float ornament(int slot, int c, float U, float Y, float asp, float px, int style, float live, out float stg, out float glow) {
      stg = 0.0; glow = 0.0;
      int i = int(floor(U)); float x = U - float(i);
      vec4 t2 = cellAt(slot, c, i, 2);
      if (t2.x <= 0.0) return 0.0;
      int m = motifOf(t2, style); stg = stageOf(t2);
      vec4 t3 = cellAt(slot, c, i, 3);
      float age = mod(uClock - t2.w + 1000.0, 1000.0); if (age > 999.0) age = 0.0;
      glow = live * (1.0 - smoothstep(0.0, t3.x, age));
      // the wear, by the egg's own clock (the hero's now while it is written; a finished egg's held at its knock; none on one made at build)
      float wAge = mod(vE.z - t2.w + 1000.0, 1000.0); if (wAge > 999.0) wAge = 0.0;
      float wear = vE.z < -0.5 ? 0.0 : smoothstep(${glf(WEAR[0])}, ${glf(WEAR[1])}, wAge);
      vec4 tl = cellAt(slot, c, i - 1, 2), tr = cellAt(slot, c, i + 1, 2);
      bool okL = joins(t2, tl, m, motifOf(tl, style)), okR = joins(t2, tr, m, motifOf(tr, style));
      float aa = 0.7 * px, minW = uMinPx * px;
      float h = hOf(t2.x, t2.y), yc = ycOf(t2.y), y0 = yc - 0.5 * h, y1 = yc + 0.5 * h;
      vec3 sh = t3.yzw;
      float cov = 0.0;
      if (m == 0 || m == 4 || m == 5) {
        // running motifs (a band, the endless line, the stripes): their shape carries smoothly into the next cell
        bool right = x >= 0.5; float f = abs(x - 0.5);
        vec4 tn = right ? tr : tl; bool okN = right ? okR : okL; int ni = right ? i + 1 : i - 1;
        float hh = h, yy = yc; vec3 ss = sh;
        if (okN) { float hN = hOf(tn.x, tn.y); hh = mix(h, hN, f); yy = mix(yc, ycOf(tn.y), f); ss = mix(sh, cellAt(slot, c, ni, 3).yzw, f); }
        vec2 p = vec2(x * asp, Y);
        float x0 = okL ? -9.0 : 0.18 * asp, x1 = okR ? asp + 9.0 : 0.82 * asp;
        bool shortRun = false;
        if (m == 0 && !(okL && okR)) {
          // a band reads as a band from three cells on: a word of one or two cells is one lozenge
          vec4 tll = cellAt(slot, c, i - 2, 2), trr = cellAt(slot, c, i + 2, 2);
          bool okLL = okL && joins(tl, tll, m, motifOf(tll, style)), okRR = okR && joins(tr, trr, m, motifOf(trr, style));
          shortRun = !okLL && !okRR;
        }
        if (shortRun) {
          float cx = okR ? asp : okL ? 0.0 : 0.5 * asp, hw = okR || okL ? 0.8 * asp : 0.42 * asp;
          vec4 tp = okR ? tr : tl;
          float hP = okR || okL ? 0.5 * (h + hOf(tp.x, tp.y)) : h, yP = okR || okL ? 0.5 * (yc + ycOf(tp.y)) : yc;
          cov = cv(sdRhombus(vec2(p.x - cx, p.y - yP), vec2(hw, 0.3 * hP)), aa);
        } else if (m == 0) {
          // a band: two edge lines with a chain of lozenges between them (their size the low runs' share)
          float r = 0.5 * hh * (0.3 + 0.38 * ss.x), hw = min(0.5 * asp * (0.5 + 0.4 * ss.x), 0.46 * asp);
          vec2 dq = vec2(p.x - 0.5 * asp, p.y - yy);
          bool inRun = p.x > x0 + 0.02 && p.x < x1 - 0.02;
          if (inRun) cov = cv(sdRhombus(dq, vec2(hw, r)), aa);
          float sw = max(0.018 + 0.02 * ss.y, minW), e = 0.5 * hh - sw;
          float dx2 = max(max(x0 + sw - p.x, p.x - (x1 - sw)), 0.0);
          cov = max(cov, cv(length(vec2(dx2, p.y - (yy + e))) - sw, aa));
          cov = max(cov, cv(length(vec2(dx2, p.y - (yy - e))) - sw, aa));
          if (uSmall < 0.5) {
            float k2 = smoothstep(0.38, 0.6, ss.z), e2 = 0.5 * (e + r), sw2 = max(0.009, minW);
            cov = max(cov, k2 * cv(length(vec2(dx2, p.y - (yy + e2))) - sw2, aa));
            cov = max(cov, k2 * cv(length(vec2(dx2, p.y - (yy - e2))) - sw2, aa));
          }
        } else if (m == 4) {
          // the endless line: a calm wave, a drop in each bay
          float ph = U * 6.2831853 / 4.0, amp = 0.3 * hh, yl = yy + amp * sin(ph);
          float slope = amp * cos(ph) * 6.2831853 / 4.0 / max(asp, 1e-3);
          float sw = max(0.032, minW), dx = max(max(x0 + sw - p.x, p.x - (x1 - sw)), 0.0);
          cov = cv(length(vec2(dx, abs(p.y - yl) / sqrt(1.0 + slope * slope))) - sw, aa);
          float bay = floor(U / 2.0 + 0.25);
          float bx = (bay * 2.0 - 0.5 + 1.0) - U;
          vec2 bq = vec2(-bx * asp, p.y - (yy - amp * 0.35 * sign(sin((bay * 2.0 + 0.5) * 6.2831853 / 4.0))));
          if (uSmall < 0.5) cov = max(cov, cv(length(bq) - max(0.045, minW), aa));
        } else {
          // the stripes: a hair-fine ring for each run, swelling and thinning with its row (four, the runs paired, on the small page)
          vec4 r0 = cellAt(slot, c, i, 0), r1 = cellAt(slot, c, i, 1);
          if (okN) { r0 = mix(r0, cellAt(slot, c, ni, 0), f); r1 = mix(r1, cellAt(slot, c, ni, 1), f); }
          float dx = max(max(x0 - p.x, p.x - x1), 0.0);
          int nl = uSmall > 0.5 ? 4 : 8;
          for (int k = 0; k < 8; k++) {
            if (k >= nl) break;
            float rk = uSmall > 0.5 ? 0.5 * (runOf(r0, r1, 2 * k) + runOf(r0, r1, 2 * k + 1)) : runOf(r0, r1, k);
            float yk = yy - 0.5 * hh + hh * (float(k) + 0.5) / float(nl);
            float sw = max(0.005 + 0.03 * rk * rk, minW);
            cov = max(cov, cv(length(vec2(dx, p.y - yk)) - sw, aa) * (uSmall > 0.5 ? 1.0 : 0.55 + 0.45 * smoothstep(0.1, 0.4, rk)));
          }
        }
      } else {
        // unit motifs (teeth, ears, the rosette): a unit is two cells, or one when its partner is not written with it
        bool even = (i - 2 * (i / 2)) == 0;
        bool okP = even ? okR : okL;
        float Wu = okP ? 2.0 * asp : asp;
        vec2 q = vec2(okP ? (even ? x : 1.0 + x) * asp : x * asp, Y);
        if (m == 1) {
          // wolf's teeth: filled up to the low runs' share, the outline doubled by the mid, fringed with needles by the high (solid on the
          // small page)
          float pad = 0.03 * Wu;
          vec2 A = vec2(pad, y0), B = vec2(0.5 * Wu, y1), Cc = vec2(Wu - pad, y0);
          float dt = sdTri(q, A, B, Cc);
          if (uSmall > 0.5) cov = cv(dt, aa);
          else {
            float sw = max(0.022, minW);
            cov = cv(abs(dt) - sw, aa);
            float top = y0 + h * (0.12 + 0.7 * sh.x);
            cov = max(cov, cv(max(dt, q.y - top), aa));
            float g = 0.065 + 0.03 * sh.y, k2 = smoothstep(0.3, 0.52, sh.y);
            cov = max(cov, k2 * cv(abs(dt + g) - max(0.014, minW), aa));
            float nlen = 0.03 + 0.13 * sh.z, k3 = smoothstep(0.32, 0.55, sh.z);
            vec2 nA = normalize(vec2(-(B.y - A.y), B.x - A.x)), nC = normalize(vec2(B.y - Cc.y, Cc.x - B.x));
            for (int k = 0; k < 3; k++) {
              float t = (float(k) + 0.6) / 3.4;
              vec2 eA = mix(A, B, t), eC = mix(Cc, B, t);
              cov = max(cov, k3 * cv(sdSeg(q, eA + nA * sw, eA + nA * (sw + nlen)) - max(0.009, minW), aa));
              cov = max(cov, k3 * cv(sdSeg(q, eC + nC * sw, eC + nC * (sw + nlen)) - max(0.009, minW), aa));
            }
          }
        } else if (m == 2) {
          // wheat ears: a stem, eight grains up it (three, low, mid and high, on the small page), grain k as big as run k's row
          float xs = 0.5 * Wu, sw = max(0.015, minW);
          cov = cv(sdSeg(q, vec2(xs, y0), vec2(xs, y1 - 0.02)) - sw, aa);
          vec4 r0 = cellAt(slot, c, i, 0), r1 = cellAt(slot, c, i, 1);
          int ng = uSmall > 0.5 ? 3 : 8;
          for (int k = 0; k < 8; k++) {
            if (k >= ng) break;
            float sk = uSmall > 0.5 ? (k == 0 ? sh.x : k == 1 ? sh.y : sh.z) : runOf(r0, r1, k);
            float yk = y0 + h * (0.04 + 0.8 * (float(k) + 0.35) / float(ng));
            float side = (k - 2 * (k / 2)) == 0 ? -1.0 : 1.0;
            float reach = min(0.46 * Wu - 0.015, 0.06 + 0.2 * sk);
            vec2 pa = vec2(xs, yk), pb = vec2(xs + side * reach, yk + 0.6 * reach + 0.015);
            float rb = min(0.022 + 0.045 * sk, 0.36 * reach + 0.01);
            cov = max(cov, cv(sdDrop(q, pa, pb, max(0.007, minW), max(rb, minW)), aa));
          }
          if (uSmall < 0.5) {
            float k3 = smoothstep(0.35, 0.6, sh.z), alen = 0.03 + 0.09 * sh.z;
            for (int k = -1; k <= 1; k++) cov = max(cov, k3 * cv(sdSeg(q, vec2(xs, y1 - 0.03), vec2(xs + float(k) * 0.45 * alen, y1 - 0.03 + alen)) - max(0.008, minW), aa));
          }
        } else {
          // the rosette: six drop strokes round a dot, in three opposite pairs sized by the low, mid and high shares (on the small page a
          // single bold drop flower: the six alike, bolder, no dot)
          vec2 ctr = vec2(0.5 * Wu, yc);
          float R = min(0.5 * Wu - 0.015, 0.5 * h) * 0.98;
          if (uSmall < 0.5) cov = cv(length(q - ctr) - max(0.17 * R, minW), aa);
          for (int k = 0; k < 6; k++) {
            float an = 1.5707963 + float(k) * 1.0471976;
            vec2 dir = vec2(cos(an), sin(an));
            int pr = k - 3 * (k / 3);
            float sz = uSmall > 0.5 ? (sh.x + sh.y + sh.z) / 3.0 : pr == 0 ? sh.x : pr == 1 ? sh.y : sh.z;
            float bold = uSmall > 0.5 ? 1.35 : 1.0;
            cov = max(cov, cv(sdDrop(q, ctr + dir * 0.32 * R, ctr + dir * R * (0.6 + 0.38 * sz), max(0.05 * R, minW), max((0.13 + 0.1 * sz) * R * bold, minW)), aa));
          }
        }
      }
      return cov * (1.0 - wear);
    }`;
  const SHELL_COLOR = `
    {
      if (vWorld.y < vD.x) discard;
      float v = vLoc.y / ${EGG.H.toFixed(3)} + 0.5;
      float az = atan(vLoc.z, vLoc.x) / 6.2831853; az = az < 0.0 ? az + 1.0 : az;
      int slot = int(vA.x + 0.5), g = int(vA.y + 0.5), style = int(vA.z + 0.5), st = int(vA.w + 0.5);
      float live = vD.y;
      float rr = length(vLoc.xz);
      float C = (v - ${V0.toFixed(3)}) / ${(V1 - V0).toFixed(3)} * uNC;
      float px = max(length(vec2(dFdx(C), dFdy(C))), 1e-4);
      float asp = (6.2831853 * rr / uNCell) / (${((V1 - V0) * EGG.H).toFixed(4)} / uNC);
      float U = az * uNCell;
      float stgO = 0.0, glowO = 0.0, cvO = 0.0;
      if (C >= 0.0 && C < uNC) {
        int ci = int(floor(C));
        cvO = ornament(slot, ci, U, fract(C), asp, px, style, live, stgO, glowO);
        // the pattern style moved: the hand it was written in fades into the new one
        if (vE.y < 0.999) { float s2 = 0.0, g2 = 0.0; float cvF = ornament(slot, ci, U, fract(C), asp, px, int(vE.x + 0.5), live, s2, g2); cvO = mix(cvF, cvO, vE.y); }
      }
      float cvR = 0.0;
      if (uSmall < 0.5 && C > -0.5 && C < uNC + 0.5) cvR = cv(abs(C - floor(C + 0.5)) - max(0.011, 0.6 * px), 0.7 * px);
      float wax = max(cvO, cvR);
      float lineStage = cvO >= cvR ? stgO : 0.0, glow = cvO >= cvR ? glowO : 0.0;
      // the shell: its dye stage, a dip climbing it, the knock's ground
      vec3 groundK = uGround[g];
      vec3 base = st < 4 ? uDye[st] : groundK;
      float wet = 0.0, men = 0.0;
      if (vB.x > -0.5) {
        float wl = vB.x + 0.012 * sin(az * 18.85 + uPhase * 2.0) + 0.006 * sin(az * 43.98 - uPhase * 3.1);
        float under = 1.0 - smoothstep(wl - 0.005, wl + 0.005, v);
        int to = int(vB.y + 0.5);
        base = mix(base, to < 4 ? uDye[to] : groundK, under);
        wet = under * (1.0 - smoothstep(vB.w - 0.012, vB.w + 0.012, v));
        men = exp(-pow((v - wl) / 0.008, 2.0)) * step(wl, 1.0);
      }
      float rev = smoothstep(vC.x - 0.004, vC.x + 0.004, v);
      float ndv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
      float e = 1.0 - ndv;
      float edge = pow(e, 1.1);
      base *= 0.955 + 0.07 * vnoise3(vLoc * 95.0);
      vec3 shell = mix(base, base * uEdgeK, edge);
      float darkG = 1.0 - smoothstep(0.015, 0.2, dot(shell, vec3(0.2126, 0.7152, 0.0722)));
      shell = mix(shell, shell * 0.72, wet * (1.0 - rev));
      shell = mix(shell, groundK * (0.9 + 0.1 * vnoise3(vLoc * 60.0)), rev);
      vec3 waxC = mix(uWaxC, uAmberC, glow);
      vec3 lineC = uDye[int(lineStage + 0.5)] * (1.0 - 0.75 * smoothstep(0.72, 0.92, e) * darkG);
      diffuseColor.rgb = mix(shell, mix(waxC, lineC, rev), wax);
      diffuseColor.a *= vD.z;
      float gloss = vC.y;
      gRough = mix(mix(0.64, 0.13, rev * gloss), mix(0.26, 0.13, rev * gloss), wax);
      gRough = mix(gRough, 0.07, wet);
      gEnv = max(max(rev * gloss, wet), max(wax * (1.0 - rev), rev * 0.5));
      gH = wax * (1.0 - rev) * uRelief;
      vec3 em = uAmberC * glow * wax * (1.0 - rev) * 1.6;
      float melt = vC.x;
      if (melt > -0.5 && melt < 1.5) {
        em += uMeltC * exp(-pow((v - melt + 0.03) / 0.024, 2.0)) * wax * 1.4;
        em += uMeltC * exp(-pow((v - melt) / 0.075, 2.0)) * vD.w * 0.2;
      }
      em += vec3(0.85, 0.88, 0.92) * men * 0.22;
      float gx = (vWorld.x - vCenter.x) / (0.55 * vScale);
      // (the varnish's gleam kept off a dark egg's outer half, fading out from half way to the limb, so as it passes the limb the outline
      // holds over a light page: on the small page the outline's few pixels reach that far in)
      em += vec3(1.0, 0.96, 0.88) * exp(-pow((gx - vC.w) / 0.17, 2.0)) * vC.z * ndv * 0.45 * (1.0 - darkG * smoothstep(0.15, 0.5, e));
      em += shell * 0.035 * (1.0 - rev);
      // a dark ground's edge: the varnish (or the wet dye) catching the pale sky at grazing angles, in a band just inside the outline, so a
      // dark egg keeps its outline over a dark page; the outline's very last rows are drawn down and no highlight is let onto them, so it
      // keeps one over a light page too (the wet dye's reflection is held down a little, so its sheen does not melt into a light page)
      float band = smoothstep(0.4, 0.78, e) * (1.0 - 0.9 * smoothstep(0.84, 0.95, e));
      em += vec3(0.4, 0.46, 0.54) * band * darkG * (1.0 - 0.35 * wax * (1.0 - rev)) * mix(0.3, 0.45, uSmall);
      gWet = wet * darkG;
      gEmit = em;
      // a pale shell's outline: its lit limb drawn down after lighting, so it keeps an edge over a light page
      gLimb = smoothstep(0.45, 0.9, e) * (1.0 - darkG);
      gEdge = smoothstep(0.86, 0.97, e) * darkG;
      float ramp = 1.0 - abs(2.0 * gloss - 1.0);
      gCut = smoothstep(0.8 - 0.3 * ramp, 0.95, e) * darkG;
    }`;
  // Turned ash: long streaks of grain that turn with the wood.
  const WOOD_COLOR = `
    {
      float a = atan(vObj.z, vObj.x);
      float streak = smoothstep(0.5, 0.85, vnoise(vec2(a * 7.0 + vObj.y * 0.4, vObj.y * 1.3)));
      float fine = vnoise(vec2(a * 40.0, vObj.y * 6.0));
      diffuseColor.rgb = mix(${glv(COL.ash)}, ${glv(COL.grain)}, 0.5 * streak + 0.22 * fine);
    }`;
  // The moss cushion: patches of moss and short grass with last year's straw, its edge feathered, its rim lit a little of its own.
  const MOSS_COLOR = `
    {
      vec2 w = vM.xy;
      float n1 = fbm2(w * 2.4), n2 = vnoise(w * 38.0), n3 = vnoise(w * 7.0 + 4.0), n4 = vnoise(w * 90.0 + 1.0);
      vec3 c = mix(${glv(COL.moss[0])}, ${glv(COL.moss[1])}, smoothstep(0.3, 0.75, n1));
      c = mix(c, ${glv(COL.grass[1])}, 0.35 * smoothstep(0.55, 0.8, n3));
      c = mix(c, ${glv(COL.straw)} * 0.8, 0.25 * smoothstep(0.7, 0.9, vnoise(w * 13.0 + 7.0)));
      c *= 0.72 + 0.35 * n2 + 0.15 * (n4 - 0.5);
      diffuseColor.rgb = c;
      diffuseColor.a = smoothstep(0.0, ${MOSS.feather.toFixed(2)}, vM.z);
    }`;
  // The grass: instanced blades bent by their lean, the air, the voice and the hare's wake.
  const GRASS_VDECL = `
    attribute vec4 iBase, iShape;
    uniform float uTime, uSway, uShiver; uniform vec4 uWake[4];
    varying float vT; varying vec2 vG;`;
  const GRASS_VNORMAL = `
    float yawN = iBase.z;
    vec3 objectNormal = normalize(vec3(sin(yawN), 0.9, cos(yawN)));
    #ifdef USE_TANGENT
      vec3 objectTangent = vec3(1.0, 0.0, 0.0);
    #endif`;
  const GRASS_VBEGIN = `
    {
      float t = position.y; vT = t; vG = iShape.zw;
      float yaw = iBase.z, hgt = iBase.w;
      vec3 side = vec3(cos(yaw), 0.0, -sin(yaw)), fwd = vec3(sin(yaw), 0.0, cos(yaw));
      vec3 base = vec3(iBase.x, 0.0, iBase.y);
      vec2 push = fwd.xz * iShape.y;
      float ph = uTime * 1.3 + iShape.w * 6.2831 + iBase.x * 1.7;
      push += vec2(1.0, 0.25) * (0.05 + uSway) * sin(ph) * 0.22;
      push += vec2(0.7, -0.4) * uShiver * sin(uTime * 23.0 + iShape.w * 40.0) * 0.18;
      for (int k = 0; k < 4; k++) {
        vec2 d = base.xz - uWake[k].xy; float r = length(d);
        push += d / max(r, 1e-3) * uWake[k].w * exp(-r * r / max(uWake[k].z * uWake[k].z, 1e-4)) * 0.9;
      }
      float bend = t * t;
      transformed = base + side * position.x * iShape.x * (1.0 - 0.85 * t) + vec3(0.0, t * hgt, 0.0);
      transformed.xz += push * bend * hgt;
      transformed.y -= min(length(push), 0.9) * bend * hgt * 0.35;
    }`;
  const GRASS_COLOR = `
    {
      vec3 g1 = mix(${glv(COL.grass[0])}, ${glv(COL.grass[1])}, vG.y);
      vec3 c = mix(g1, ${glv(COL.straw)}, vG.x);
      diffuseColor.rgb = c * (0.42 + 0.58 * vT);
    }`;
  // Little solid things, instanced (catkins, hazel's flowers, primroses): catkins in scaly bands, petals shaded, leaves mottled.
  const BLOB_COLOR = `
    {
      int kind = int(vK.x + 0.5);
      vec3 c = diffuseColor.rgb;
      if (kind == 2) c *= 0.78 + 0.3 * smoothstep(-0.3, 0.6, sin(vObj.y * 9.0 + vObj.x * 2.0));
      else if (kind == 3) c = mix(c * 0.86, c, smoothstep(-0.6, 0.6, vObj.x));
      else if (kind == 5) c *= 0.85 + 0.25 * vnoise(vObj.xy * 6.0 + vObj.z * 3.0);
      diffuseColor.rgb = c;
    }`;
  // The hare: its colours by part (painted once into its vertices), darkened sitting up against the light; it fades as it leaves.
  const HARE_EMIT = `
    {
      float hr = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition)));
      totalEmissiveRadiance += vec3(0.32, 0.3, 0.28) * pow(hr, 3.0) * uHareRim + vec3(0.05, 0.018, 0.006) * vEarGlow * uHareDark;
    }`;
  // Added light: soft discs (the bead's halo), and the melt's ring of warmth round the egg.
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
  const RING_VERT = `
    varying float vR;
    void main() { vR = length(position.xy); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const RING_FRAG = `
    ${MASKS}
    uniform vec3 uRingC; uniform float uRingIn;
    varying float vR;
    void main() { float t = (vR - uRingIn) / (1.0 - uRingIn); float g = exp(-t * 4.0) * smoothstep(0.0, 0.08, t) * (1.0 - t); gl_FragColor = vec4(uRingC * g * canvasMask(gl_FragCoord.xy), 1.0); }`;
  // The eggs' shadow: each egg's clip (iD.x) and fade (iD.z), a texel of the shadow map kept where a 4x4 ordered (Bayer) pattern of the map's
  // texels is under the fade, so the soft shadow's filter smooths a fading egg's shadow into an even part shadow (a hash of the texel left a
  // grain on the ground that stayed put as the egg moved).
  const EGG_DEPTH_VDECL = 'attribute vec4 iD; varying vec4 vD; varying float vWy;';
  const EGG_DEPTH_VPROJ = `{ vec4 wp = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      wp = instanceMatrix * wp;
    #endif
      wp = modelMatrix * wp; vWy = wp.y; vD = iD; }`;
  const EGG_DEPTH_FDECL = 'varying vec4 vD; varying float vWy; float bayer2(vec2 a) { a = floor(a); return fract(a.x * 0.5 + a.y * a.y * 0.75); } float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }';
  const EGG_DEPTH_CUT = 'if (vWy < vD.x || bayer4(gl_FragCoord.xy) + 1.0 / 32.0 >= vD.z) discard;';
  const LINGER = 0.001;                     // the kit's afterglow fades the last frames' light by this many more seconds: none lingers

  // ── The scene ───────────────────────────────────────────────────────────────
  function definition() {
    const ID = 'easter-eggs';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const wax = createWax(SEED);
    const sent = createSheet();
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(VOICES);
    const ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: Infinity, W: 1000, H: 1000, scale: 1, cut: () => stubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, slow: 0, beat: false, bands, treble: 0, pitch: -1, told: false, clear: 0, aspect: ASPECTS[0], eggCount: 50, style: MIXED, bunny: 50, drift: 1 };
    const frame = { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() };
    let THREE = null, HX = null, machine = null, camera = null, U = null, parts = null, lastNow = null;
    let eggMesh = null, eggAttr = null, dataTex = null, standGroup = null, collarMesh = null, armMesh = null, stylusMesh = null, beadMesh = null, beadLight = null, key = null;
    let haloGeo = null, ringMesh = null, nestGroup = null, liningMesh = null, twigMesh = null, grassMesh = null, blobMesh = null, hareMesh3 = null, hareGeo = null, hazelMesh = null;
    let laidWas = -1, twigWas = -1, rowSrc = null, rowAt = null, drawScale = 1;
    // What the checks read. level, flame, slow, beat: the kit's this frame. clock: seconds live. steps: steps taken this frame. phase: the
    // shatter machine's state; thumps, jostles, resets: what it has said. screen and aspect: the canvas's height and shape as last drawn.
    const s = { level: 0, flame: 0, slow: 0, beat: false, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, resets: 0, gaps: 0, screen: 0, aspect: 0, framed: 0, pitch: -1, clear: 0, treble: 0, rowsSent: 0, fullSent: 0 };

    function readSettings() {
      how.eggCount = eggCountOf(knob('eggCount', 50)); how.style = styleOf(knob('patternStyle', 75)); how.bunny = bunnyOf(knob('bunnyChance', 50)); how.drift = driftOf(knob('cameraDrift', 50));
    }
    // three.js's own material, with pieces of shader of its own, faded at the canvas's edge.
    function patch(m, name, o) {
      m.transparent = true;
      m.customProgramCacheKey = () => 'easter-' + name;
      m.onBeforeCompile = (sh) => {
        for (const k of Object.keys(U)) sh.uniforms[k] = U[k];
        let vs = sh.vertexShader, fs = sh.fragmentShader;
        vs = vs.replace('#include <common>', '#include <common>\n' + (o.vdecl || ''));
        if (o.vnormal) vs = vs.replace('#include <beginnormal_vertex>', o.vnormal);
        if (o.vbegin) vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vbegin);
        if (o.vproj) vs = vs.replace('#include <project_vertex>', '#include <project_vertex>\n' + o.vproj);
        fs = fs.replace('#include <common>', '#include <common>\n' + (o.fdecl && o.fdecl.indexOf('canvasMask') >= 0 ? '' : MASKS) + '\n' + (o.fdecl || ''));
        if (o.color) fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
        if (o.rough) fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
        if (o.normal) fs = fs.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
        if (o.emissive) fs = fs.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emissive);
        if (o.lightsMaps) fs = fs.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + o.lightsMaps);
        if (o.lightsEnd) fs = fs.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + o.lightsEnd);
        if (o.opaque) fs = fs.replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + o.opaque);
        fs = fs.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= canvasMask(gl_FragCoord.xy);');
        sh.vertexShader = vs; sh.fragmentShader = fs;
      };
      return m;
    }
    // A small cube of light for the polished things (the wax, the varnish, the brass): a pale spring sky, a warm sun front left, moss below.
    function envCube(k) {
      const face = (top, bot, spot) => {
        const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, top); g.addColorStop(0.55, bot); g.addColorStop(1, '#1a2410');
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        if (spot) { const r = x.createRadialGradient(spot[0], spot[1], 0, spot[0], spot[1], spot[2]); r.addColorStop(0, spot[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }
        return c;
      };
      const t = k.keep(new THREE.CubeTexture([
        face('#c4d0dc', '#5e6a52', null),
        face('#e0dccf', '#626a4e', [42, 22, 20, 'rgba(255,243,222,1)']),
        face('#eef3f8', '#d2dde9', null),
        face('#2e3e22', '#1a2410', null),
        face('#dcd8cc', '#5e6a52', [20, 22, 18, 'rgba(255,243,222,0.95)']),
        face('#b6c2ce', '#4e5a46', null),
      ]));
      t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      return t;
    }
    const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(p[0], 0), p[1])), seg);
    function eggProfile() {
      const pts = [], N = 96;
      for (let j = 0; j <= N; j++) { const q = -Math.cos(Math.PI * j / N), v = (q + 1) / 2; pts.push([eggR(v), q * EGG.H / 2]); }
      pts[0][0] = 0; pts[N][0] = 0;
      return pts;
    }
    function standProfile() {
      return [[0, 0], [0.2, 0], [0.22, 0.02], [0.2, 0.045], [0.12, 0.06], [0.095, 0.09], [0.11, 0.12], [0.075, 0.15], [0.06, 0.22], [0.075, 0.27], [0.058, 0.3],
        [0.07, 0.34], [0.1, 0.38], [0.2, 0.42], [0.3, 0.45], [0.34, 0.47], [0.32, 0.475], [0, 0.475]];
    }
    function postProfile() {
      const p = [[0, 0], [0.16, 0], [0.17, 0.025], [0.13, 0.05], [0.075, 0.08], [0.06, 0.12], [0.072, 0.16], [0.055, 0.2]];
      for (let y = 0.3; y < POST_H - 0.15; y += 0.22) p.push([0.05, y], [0.056, y + 0.03], [0.05, y + 0.06]);
      p.push([0.05, POST_H - 0.1], [0.07, POST_H - 0.06], [0.08, POST_H - 0.03], [0.05, POST_H], [0, POST_H + 0.005]);
      return p;
    }
    function mergeGeos(list) {
      let n = 0, ni = 0;
      for (const g of list) { n += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(3 * n), nor = new Float32Array(3 * n), idx = new Uint32Array(ni);
      let o = 0, oi = 0;
      for (const g of list) {
        pos.set(g.attributes.position.array, 3 * o); nor.set(g.attributes.normal.array, 3 * o);
        if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.array[i] + o;
        else for (let i = 0; i < g.attributes.position.count; i++) idx[oi++] = i + o;
        o += g.attributes.position.count;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
      return g;
    }
    // the stylus: a little brass funnel on a wire handle; its writing tip at the origin, the handle up its +y
    function stylusGeometry() {
      const f = new THREE.LatheGeometry([[0.003, 0], [0.006, 0.012], [0.012, 0.03], [0.026, 0.07], [0.028, 0.08], [0.02, 0.085], [0.006, 0.09]].map((p) => new THREE.Vector2(p[0], p[1])), 18);
      const w = new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8, 1); w.translate(0, 0.16, 0);
      const g = mergeGeos([f, w]); f.dispose(); w.dispose();
      return g;
    }
    // the moss cushion: an ellipse with a gentle dome, its outline wobbled; aM = (x, z, distance in from the edge)
    function mossGeometry() {
      const NR = 30, NA = 120, pos = [], am = [], idx = [];
      for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) {
        const th = TAU * i / NA, R = mossR(th), rho = 1.04 * Math.pow(j / NR, 0.8);
        const x = MOSS.x + Math.cos(th) * R * rho, z = MOSS.z + Math.sin(th) * R * rho;
        pos.push(x, mossY(x, z), z); am.push(x, z, (1.04 - rho) * R * 0.96 - 0.02);
      }
      for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
        const a = j * NA + i, b = j * NA + (i + 1) % NA, c = (j + 1) * NA + i, d = (j + 1) * NA + (i + 1) % NA;
        idx.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(am, 3)); g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    }
    function hazelGeometry(small) {
      const tubes = HAZEL.map((pts, i) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5), 40, (i === 2 ? 0.009 : 0.013) * (small ? 1.6 : 1), 6, false));
      const g = mergeGeos(tubes); tubes.forEach((q) => q.dispose());
      return g;
    }
    const dyn = (arr, size) => new THREE.InstancedBufferAttribute(arr, size).setUsage(THREE.DynamicDrawUsage);

    function build(k) {
      THREE = k.THREE; camera = k.camera; HX = TimbreHelix;
      const scene = k.scene;
      readSettings(); snapLooks(wax, how);
      // the page: the canvas's height as it is now, for the small page's layout before the first frame
      if (typeof document !== 'undefined' && document.getElementById) { const c = document.getElementById('vizCanvas3D'), h = c ? c.clientHeight : 0; if (h > 0) { s.screen = h; s.aspect = c.clientWidth / h; } }
      fit(wax, s.screen > 0 && s.screen < SMALL_H ? 1 : 0);
      dataTex = k.keep(new THREE.DataTexture(wax.DATA, TW, TH, THREE.RGBAFormat, THREE.FloatType));
      dataTex.magFilter = THREE.NearestFilter; dataTex.minFilter = THREE.NearestFilter; dataTex.generateMipmaps = false; dataTex.needsUpdate = true;
      // each row of the writing, as a texture three.js can copy into the big one (copyTextureToTexture reads only these fields)
      rowSrc = []; rowAt = [];
      for (let r = 0; r < TH; r++) { rowSrc.push({ isDataTexture: true, image: { width: TW, height: 1, data: wax.DATA.subarray(r * TW * 4, (r + 1) * TW * 4) } }); rowAt.push(new THREE.Vector2(0, r)); }
      const V3 = (c) => new THREE.Vector3(c[0], c[1], c[2]);
      U = {
        uData: { value: dataTex }, uNC: { value: wax.nc }, uNCell: { value: wax.ncell }, uCellDur: { value: wax.cellDur }, uClock: { value: 0 }, uSmall: { value: wax.small }, uPhase: { value: 0 }, uRelief: { value: 0.35 }, uMinPx: { value: MIN_PX[0] },
        uDye: { value: DYES.map((h) => V3(L(h))) }, uGround: { value: COL.grounds.map((h) => V3(L(h))) },
        uEdgeK: { value: V3(L(COL.ivoryEdge).map((v, i) => v / L(COL.ivory)[i])) }, uWaxC: { value: V3(L(COL.wax)) }, uAmberC: { value: V3(L(COL.amber)) }, uMeltC: { value: V3(L(COL.melt)) },
        uTime: { value: 0 }, uSway: { value: 0 }, uShiver: { value: 0 }, uWake: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) },
        uRingC: { value: new THREE.Vector3() }, uRingIn: { value: 0.66 }, uRes: { value: new THREE.Vector2(1, 1) },
        uHareA: { value: 0 }, uHareDark: { value: 1 }, uHareRim: { value: 1 }, uHareCut: { value: -9 },
      };
      const env = envCube(k);

      // ── The light: a soft spring morning ──
      key = new THREE.DirectionalLight(0xfff1dc, 2.4);
      const kd = new THREE.Vector3(-0.6, 0, 0.8).normalize(); kd.y = Math.tan(35 * RAD); kd.normalize();
      key.position.set(0.1 + kd.x * 9, 0.9 + kd.y * 9, kd.z * 9); key.target.position.set(0.1, 0.9, 0);
      key.castShadow = true; key.shadow.mapSize.set(512, 512);
      const sc = key.shadow.camera; sc.left = -2.4; sc.right = 2.4; sc.top = 1.9; sc.bottom = -1.6; sc.near = 3; sc.far = 16; sc.updateProjectionMatrix();
      key.shadow.bias = -0.0012; key.shadow.normalBias = 0.02;
      const hemi = new THREE.HemisphereLight(0xcddcec, 0x40502c, 1.05);
      const rim = new THREE.DirectionalLight(0xeef2fa, 1.25); rim.position.set(2.2, 2.4, -6.5); rim.target.position.set(0, 0.8, 0);
      beadLight = new THREE.PointLight(COL.beadLight, 0, 1.3, 2);
      scene.add(key, key.target, hemi, rim, rim.target, beadLight);

      // ── The moss cushion ──
      const mossMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, depthWrite: true }), 'moss', {
        vdecl: 'attribute vec3 aM; varying vec3 vM;', vbegin: 'vM = aM;',
        fdecl: `${NOISE_GLSL}\n${ALPHA_GLSL}\nvarying vec3 vM;`,
        color: MOSS_COLOR,
        emissive: `totalEmissiveRadiance += diffuseColor.rgb * 0.5 * (1.0 - smoothstep(0.0, ${MOSS.feather.toFixed(2)}, vM.z));`,
        opaque: 'gl_FragColor.rgb = viaAlpha(gl_FragColor.rgb, gl_FragColor.a);',
      }));
      const mossMesh = new THREE.Mesh(k.keep(mossGeometry()), mossMat);
      mossMesh.receiveShadow = true; mossMesh.renderOrder = 1;

      // ── Wood (the stand, the post, the collar, the arm) and brass ──
      const woodMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, envMap: env, envMapIntensity: 0.25 }), 'wood',
        { vdecl: 'varying vec3 vObj;', vbegin: 'vObj = position;', fdecl: `${NOISE_GLSL}\nvarying vec3 vObj;`, color: WOOD_COLOR }));
      standGroup = new THREE.Group();
      const spindle = new THREE.Mesh(k.keep(lathe(standProfile(), 48)), woodMat);
      const ring = new THREE.Mesh(k.keep(new THREE.TorusGeometry(RING_R, 0.032, 10, 56)), woodMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = RING_Y;
      for (const m of [spindle, ring]) { m.castShadow = true; m.receiveShadow = true; standGroup.add(m); }
      standGroup.position.set(EGG.X, 0, EGG.Z);
      const postMesh = new THREE.Mesh(k.keep(lathe(postProfile(), 32)), woodMat);
      postMesh.position.set(POST[0], 0, POST[1]); postMesh.castShadow = true; postMesh.receiveShadow = true;
      collarMesh = new THREE.Mesh(k.keep(lathe([[0.062, -0.05], [0.075, -0.04], [0.078, 0.04], [0.064, 0.052]], 32)), woodMat);
      collarMesh.castShadow = true;
      const armGeo = k.keep(new THREE.CylinderGeometry(0.022, 0.026, 1, 14, 1)); armGeo.translate(0, 0.5, 0);
      armMesh = new THREE.Mesh(armGeo, woodMat); armMesh.castShadow = true; armMesh.matrixAutoUpdate = false;
      const brassMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(COL.brass), roughness: 0.32, metalness: 1, envMap: env, envMapIntensity: 1.1 }), 'brass', {}));
      stylusMesh = new THREE.Mesh(k.keep(stylusGeometry()), brassMat); stylusMesh.castShadow = true; stylusMesh.matrixAutoUpdate = false;
      const beadMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(COL.amber), roughness: 0.18, metalness: 0, emissive: new THREE.Color(COL.amber), emissiveIntensity: 0.5, envMap: env, envMapIntensity: 0.8 }), 'bead', {}));
      beadMesh = new THREE.Mesh(k.keep(new THREE.SphereGeometry(1, 20, 14)), beadMat);

      // ── The eggs: one lathe mesh, instanced, the shell shader ──
      const eggMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, envMap: env, envMapIntensity: 0.6 }), 'shell', {
        vdecl: SHELL_VDECL, vbegin: SHELL_VBEGIN, vproj: SHELL_VPROJ, fdecl: SHELL_FDECL, color: SHELL_COLOR,
        rough: 'roughnessFactor = gRough;',
        normal: 'normal = waxBump(-vViewPosition, normal, vec2(dFdx(gH), dFdy(gH)), faceDirection);',
        emissive: 'totalEmissiveRadiance += gEmit;',
        lightsMaps: 'radiance *= mix(0.3, 1.0, gEnv) * (1.0 - 0.9 * gCut) * (1.0 - 0.45 * gWet);',
        lightsEnd: 'reflectedLight.directSpecular *= 1.0 - 0.9 * gCut;',
        opaque: 'gl_FragColor.rgb *= (1.0 - 0.72 * gLimb * smoothstep(0.1, 0.32, dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)))) * (1.0 - 0.8 * gEdge);',
      }));
      const eggGeo = k.keep(lathe(eggProfile(), 112));
      eggAttr = {};
      for (const name of ['iA', 'iB', 'iC', 'iD', 'iE']) { eggAttr[name] = dyn(sent[name], 4); eggGeo.setAttribute(name, eggAttr[name]); }
      eggMesh = new THREE.InstancedMesh(eggGeo, eggMat, SLOTS);
      eggMesh.instanceMatrix = dyn(sent.eggM, 16);
      eggMesh.castShadow = true; eggMesh.receiveShadow = true; eggMesh.count = 0;
      // its shadow: three's own depth material with each egg's fade and clip put on it (a dither against the fade), so an egg fading in (the
      // fresh one) or rising or sinking (in the nest) casts only as much shadow as it shows
      const eggDepth = k.keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
      eggDepth.customProgramCacheKey = () => 'easter-shell-depth';
      eggDepth.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + EGG_DEPTH_VDECL).replace('#include <project_vertex>', '#include <project_vertex>\n' + EGG_DEPTH_VPROJ);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + EGG_DEPTH_FDECL).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + EGG_DEPTH_CUT);
      };
      eggMesh.customDepthMaterial = eggDepth;
      // the writing the pen has changed is sent a course at a time, just before the eggs are drawn
      eggMesh.onBeforeRender = (renderer) => sendRows(renderer);

      // ── The nest: a moss lining and woven twigs ──
      nestGroup = new THREE.Group(); nestGroup.position.set(NEST[0], 0, NEST[1]);
      const liningMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), 'lining', { vdecl: 'varying vec3 vObj;', vbegin: 'vObj = position;', fdecl: `${NOISE_GLSL}\nvarying vec3 vObj;`,
        color: `{ float n = fbm2(vObj.xz * 9.0), f = vnoise(vObj.xz * 60.0); diffuseColor.rgb = mix(${glv(COL.lining)} * 0.7, ${glv(COL.lining)} * 1.15, n) * (0.75 + 0.35 * f); }` }));
      liningMesh = new THREE.Mesh(k.keep(lathe([[0, 0.05], [0.25, 0.06], [0.5, 0.12], [0.75, 0.24], [0.86, 0.3], [0.9, 0.26]], 40)), liningMat);
      liningMesh.receiveShadow = true; nestGroup.add(liningMesh);
      const twigMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), 'twig', {}));
      twigMesh = new THREE.InstancedMesh(k.keep(new THREE.CylinderGeometry(1, 1, 1, 5, 1)), twigMat, 320);
      twigMesh.instanceMatrix = new THREE.InstancedBufferAttribute(wax.twigM, 16); twigMesh.instanceColor = new THREE.InstancedBufferAttribute(wax.twigC, 3);
      twigMesh.castShadow = true; twigMesh.receiveShadow = true; nestGroup.add(twigMesh);

      // ── The grass: the cushion's short grass and the hare's tuft ──
      const bladeGeo = new THREE.InstancedBufferGeometry();
      const bp = new THREE.PlaneGeometry(1, 1, 1, 4); bp.translate(0, 0.5, 0);
      bladeGeo.index = bp.index; bladeGeo.setAttribute('position', bp.attributes.position); bladeGeo.setAttribute('normal', bp.attributes.normal); bladeGeo.setAttribute('uv', bp.attributes.uv);
      k.keep(bp); k.keep(bladeGeo);
      bladeGeo.setAttribute('iBase', new THREE.InstancedBufferAttribute(wax.grassB, 4)); bladeGeo.setAttribute('iShape', new THREE.InstancedBufferAttribute(wax.grassS, 4));
      const grassMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide }), 'grass', { vdecl: GRASS_VDECL, vnormal: GRASS_VNORMAL, vbegin: GRASS_VBEGIN, fdecl: 'varying float vT; varying vec2 vG;', color: GRASS_COLOR }));
      grassMesh = new THREE.Mesh(bladeGeo, grassMat); grassMesh.receiveShadow = true; grassMesh.renderOrder = 2;

      // ── Little solid things: catkins, hazel's flowers, primroses ──
      const blobGeo = k.keep(new THREE.SphereGeometry(1, 14, 10));
      blobGeo.setAttribute('iK', new THREE.InstancedBufferAttribute(wax.blobK, 4));
      const blobMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), 'blob', { vdecl: 'attribute vec4 iK; varying vec4 vK; varying vec3 vObj;', vbegin: 'vK = iK; vObj = position;', fdecl: `${NOISE_GLSL}\nvarying vec4 vK; varying vec3 vObj;`, color: BLOB_COLOR }));
      blobMesh = new THREE.InstancedMesh(blobGeo, blobMat, 320);
      blobMesh.instanceMatrix = dyn(wax.blobM, 16); blobMesh.instanceColor = new THREE.InstancedBufferAttribute(wax.blobC, 3);
      const hazelMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(COL.hazel), roughness: 0.8 }), 'hazel', {}));
      hazelMesh = new THREE.Mesh(k.keep(hazelGeometry(wax.small)), hazelMat);

      // ── The hare: one mesh, its points worked out from its pose ──
      hareGeo = new THREE.BufferGeometry();
      hareGeo.setAttribute('position', new THREE.BufferAttribute(sent.harePos, 3).setUsage(THREE.DynamicDrawUsage));
      hareGeo.setAttribute('normal', new THREE.BufferAttribute(sent.hareNor, 3).setUsage(THREE.DynamicDrawUsage));
      const hcol = new Float32Array(3 * HARE_V.total), hglow = new Float32Array(HARE_V.total);
      const cEar = L(COL.ear), cTip = L(COL.earTip), cEdge = L(COL.earEdge), cBack = L(COL.back), cBody = L(COL.body), cBelly = L(COL.belly), cScut = L(COL.scut);
      for (let i = 0; i < HARE_TOPO.count; i++) {
        const p = HARE_TOPO.part[i], a = HARE_TOPO.along[i], r = HARE_TOPO.round[i];
        let c;
        if (p === 1) { const edge = 0.7 * sstep(0.35, 0, Math.abs(r)) * (1 - sstep(0.5, 0.75, a)), tip = sstep(0.62, 0.82, a); c = cEar.map((x, j) => mix(mix(x, cEdge[j], edge), cTip[j], tip)); hglow[i] = 1 - sstep(0.5, 0.7, a); }
        else if (p === 2) c = cBody.map((x, j) => 0.85 * mix(mix(x, cBelly[j], sstep(0, -1, r) * 0.7), cBack[j], sstep(0.2, 1, r)));
        else if (p === 3) c = cBody.map((x) => x * 0.85);
        else c = cScut;
        hcol[3 * i] = c[0]; hcol[3 * i + 1] = c[1]; hcol[3 * i + 2] = c[2];
      }
      hareGeo.setAttribute('color', new THREE.BufferAttribute(hcol, 3)); hareGeo.setAttribute('aGlow', new THREE.BufferAttribute(hglow, 1));
      hareGeo.setIndex(HARE_TOPO.index);
      k.keep(hareGeo);
      const hareMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, vertexColors: true, depthWrite: true }), 'hare', {
        vdecl: 'attribute float aGlow; varying float vEarGlow, vHy;', vbegin: 'vEarGlow = aGlow; vHy = position.y;', fdecl: 'uniform float uHareA, uHareDark, uHareRim, uHareCut; varying float vEarGlow, vHy;',
        color: 'diffuseColor.rgb *= uHareDark; diffuseColor.a *= uHareA * smoothstep(uHareCut - 0.02, uHareCut + 0.02, vHy); if (diffuseColor.a < 0.004) discard;', emissive: HARE_EMIT }));
      hareMesh3 = new THREE.Mesh(hareGeo, hareMat); hareMesh3.renderOrder = 3;

      // ── Added light: the bead's halo, the melt's ring ──
      haloGeo = new THREE.InstancedBufferGeometry();
      const plane = new THREE.PlaneGeometry(2, 2);
      haloGeo.index = plane.index; haloGeo.setAttribute('position', plane.attributes.position);
      k.keep(plane); k.keep(haloGeo);
      haloGeo.setAttribute('iH', dyn(sent.halo, 4)); haloGeo.setAttribute('iHC', dyn(sent.haloC, 3)); haloGeo.instanceCount = HALOS;
      const haloMesh = new THREE.Mesh(haloGeo, k.addLight(k.keep(new THREE.ShaderMaterial({ vertexShader: HALO_VERT, fragmentShader: HALO_FRAG, uniforms: U, depthTest: true, depthWrite: false }))));
      haloMesh.renderOrder = 9;
      ringMesh = new THREE.Mesh(k.keep(new THREE.RingGeometry(0.66, 1, 72, 1)), k.addLight(k.keep(new THREE.ShaderMaterial({ vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: U, depthTest: true, depthWrite: false, side: THREE.DoubleSide }))));
      ringMesh.rotation.x = -Math.PI / 2; ringMesh.renderOrder = 8;

      parts = { moss: mossMesh, stand: standGroup, post: postMesh, collar: collarMesh, arm: armMesh, stylus: stylusMesh, bead: beadMesh, eggs: eggMesh, nest: nestGroup, grass: grassMesh, blobs: blobMesh, hare: hareMesh3, hazel: hazelMesh, halo: haloMesh, ring: ringMesh };
      for (const name of Object.keys(parts)) { const m = parts[name]; m.frustumCulled = false; m.traverse((o) => { o.frustumCulled = false; }); scene.add(m); }
      machine = HX.createShatter({ random: HX.rng(17) });
      laidWas = -1;
      show();
    }

    // The courses the pen changed, each copied alone into the writing's texture (the whole of it only when it was laid out afresh).
    function sendRows(renderer) {
      if (wax.full) { dataTex.needsUpdate = true; wax.full = 0; wax.dirty.fill(0); wax.dirtyN = 0; s.fullSent++; return; }
      if (!wax.dirtyN) return;
      if (typeof renderer.copyTextureToTexture !== 'function') { dataTex.needsUpdate = true; wax.dirty.fill(0); wax.dirtyN = 0; s.fullSent++; return; }
      for (let r = 0; r < TH; r++) if (wax.dirty[r]) { renderer.copyTextureToTexture(rowAt[r], rowSrc[r], dataTex); wax.dirty[r] = 0; s.rowsSent++; }
      wax.dirtyN = 0;
    }
    // The scene is dressed, and what was worked out is put on the scene.
    const range = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; };
    function show() {
      dress(sent, wax);
      if (wax.laid !== laidWas) {
        laidWas = wax.laid;
        U.uNC.value = wax.nc; U.uNCell.value = wax.ncell; U.uCellDur.value = wax.cellDur; U.uSmall.value = wax.small; U.uRelief.value = wax.small ? 0.5 : 0.35;
        twigMesh.count = wax.twigN; twigMesh.instanceMatrix.needsUpdate = true; twigMesh.instanceColor.needsUpdate = true;
        grassMesh.geometry.instanceCount = wax.grassN; grassMesh.geometry.attributes.iBase.needsUpdate = true; grassMesh.geometry.attributes.iShape.needsUpdate = true;
        blobMesh.count = wax.blobN; blobMesh.instanceMatrix.needsUpdate = true; blobMesh.instanceColor.needsUpdate = true; blobMesh.geometry.attributes.iK.needsUpdate = true;
        const hg = hazelGeometry(wax.small); hazelMesh.geometry.dispose(); hazelMesh.geometry = hg;
        wax.full = 1;
      }
      U.uMinPx.value = minPxOf(wax.small, drawScale);
      liningMesh.scale.set(wax.nestR / 0.86 * 0.95, wax.small ? 1.3 : 1, wax.nestR / 0.86 * 0.95);
      if (twigWas !== wax.twigV) { twigWas = wax.twigV; twigMesh.count = wax.twigN; twigMesh.instanceMatrix.needsUpdate = true; twigMesh.instanceColor.needsUpdate = true; }
      nestGroup.visible = wax.nestN > 0;
      eggMesh.count = sent.eggN; range(eggMesh.instanceMatrix, sent.eggN);
      for (const name of ['iA', 'iB', 'iC', 'iD', 'iE']) range(eggAttr[name], sent.eggN);
      standGroup.rotation.set(0, sent.standYaw, 0);
      collarMesh.position.set(sent.collar[0], sent.collar[1], sent.collar[2]); collarMesh.scale.setScalar(sent.collar[3]);
      armMesh.matrix.fromArray(sent.armM); armMesh.matrixWorldNeedsUpdate = true;
      stylusMesh.matrix.fromArray(sent.stylusM); stylusMesh.matrixWorldNeedsUpdate = true;
      beadMesh.position.set(sent.bead[0], sent.bead[1], sent.bead[2]); beadMesh.scale.setScalar(sent.bead[3]); beadMesh.material.emissiveIntensity = sent.beadE;
      beadLight.position.set(sent.beadLight[0], sent.beadLight[1], sent.beadLight[2]); beadLight.intensity = sent.beadLight[3];
      range(haloGeo.attributes.iH, HALOS); range(haloGeo.attributes.iHC, HALOS);
      ringMesh.position.set(EGG.X, sent.ring[0], EGG.Z); ringMesh.scale.set(sent.ring[1], sent.ring[1], 1);
      U.uRingC.value.set(sent.ring[2], sent.ring[3], sent.ring[4]);
      key.intensity = 2.4 * sent.key;
      U.uSway.value = sent.sway; U.uShiver.value = sent.shiver;
      for (let q = 0; q < 4; q++) U.uWake.value[q].set(sent.wake[4 * q], sent.wake[4 * q + 1], sent.wake[4 * q + 2], sent.wake[4 * q + 3]);
      // the hare (always drawn, so its program is made with the rest)
      hareGeo.attributes.position.needsUpdate = true; hareGeo.attributes.normal.needsUpdate = true;
      hareGeo.setDrawRange(0, Math.max(3, sent.hareCount));
      U.uHareA.value = sent.hareA; U.uHareDark.value = sent.hareDark; U.uHareRim.value = sent.hareRim; U.uHareCut.value = sent.hareCut;
      // the catkins
      blobMesh.instanceMatrix.array.set(sent.catM.subarray(0, 16 * 4 * wax.catN));
      range(blobMesh.instanceMatrix, 4 * wax.catN);
      U.uClock.value = phase(sent.clock, 1000); U.uPhase.value = phase(sent.clock, TAU * 100); U.uTime.value = phase(sent.clock, TAU * 100);
    }

    function frameOf(cam) {
      const ch = cam.view && cam.view.fullHeight > 0 ? cam.view.fullHeight : 300, cw = cam.view && cam.view.fullWidth > 0 ? cam.view.fullWidth : 600, rs = TimbreScene.renderScale(ch);
      s.screen = ch; s.aspect = cam.aspect; drawScale = rs;
      U.uRes.value.set(cw * rs, ch * rs);
      s.framed++;
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the scene stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      if (lastNow !== null && now - lastNow > 1000) s.gaps++;
      lastNow = now;
      if (camera.view && camera.view.fullHeight > 0) frameOf(camera);
      const small = s.screen > 0 && s.screen < SMALL_H ? 1 : 0;
      fit(wax, small);
      const F = frameFor(wax.small); frame.width = F.width; frame.height = F.height;
      // The sound: each run of log bands without Gain (the kit's level carries Gain); the kit's level, syllables and slow level; the
      // treble; the pitch and how clearly a voice.
      const heard = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame; s.slow = how.slow = audio.slow; s.beat = !!audio.beat;
      if (audio.beat) how.beat = true;
      how.mic = !!micActive; how.idle = !!cfgIdleAnim;
      const mb = typeof micBands !== 'undefined' && micBands && typeof micBands.treble === 'number' ? micBands : null;
      s.treble = how.treble = micActive ? (mb ? mb.treble : heard ? TimbreHelix.wide(heard).treble : 0) : 0;
      const gain = typeof cfgGain === 'number' ? cfgGain : 1;
      s.clear = how.clear = heard ? TimbreScene.clearOf(heard) : 0;
      s.pitch = how.pitch = heard ? pitchAbove(wax, heard, gain, dt, how.clear) : -1;
      how.told = !!heard && TimbreScene.pitchOf(heard, gain) >= 0;
      how.aspect = s.aspect > 0 ? s.aspect : ASPECTS[0];
      readSettings();
      // The thump: the machine hears the peaks (none until the mic has been on 0.4 s), each thump()'s: the reveal, or while the set piece
      // is on or in its rest, an accent. The peak is the raw input level, before Gain. With nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(sensOf(knob('revealSensitivity', 50)));
      const event = heedMachine(wax, machine, ask);
      if (event === 'shatter') s.thumps++;
      else if (event === 'jostle') s.jostles++;
      else if (event === 'reset') s.resets++;
      s.phase = machine.state;
      s.steps = s.live ? advance(wax, dt, how) : 0;
      s.stepped += s.steps;
      show();
      s.orbit = k.orbit = sent.orbit;
    }

    return {
      frame,
      fov: FOV,
      pitch: PITCH,
      groundColor: 0x101010,
      cooling: [LINGER, LINGER, LINGER],   // no afterglow: a turning patterned egg would smear
      build,
      update,
      debug() {
        if (!parts) return Object.assign({}, s);
        const st = wax, D = st.DATA, byCourse = [], motifs = [0, 0, 0, 0, 0, 0], stages = [0, 0, 0, 0, 0];
        for (let c = 0; c < st.nc; c++) { let n = 0; for (let i = 0; i < st.ncell; i++) { const o = at(st.hero, c, i, 2); if (D[o] > 0) { n++; const m = Math.floor(D[o + 2] / 4 + 0.01); motifs[m]++; stages[Math.round(D[o + 2] - 4 * m)]++; } } byCourse.push(n); }
        const d = Object.assign({
          time: st.clock, piece: STAGE_NAMES[st.piece], since: st.clock - st.thumpAt, stage: st.stage, course: st.course, home: st.home, pitchHeld: st.pitch, fine: st.fine, voiceK: st.voiceK,
          tipY: st.tipY, collarY: st.collarY, bead: st.bead, written: st.written, dips: st.dips, reveals: st.reveals, thumpsHeard: st.thumps, accents: st.accents, accentsHeld: st.accentsHeld, resumes: st.resumes, restarts: st.restarts,
          nc: st.nc, ncell: st.ncell, small: st.small, nestN: st.nestN, hareMode: st.hareMode, hops: st.hops, sits: st.sits, bolts: st.bolts, eggHops: st.eggHops, gleams: st.gleams, catShivers: st.catShivers,
          style: st.style, styleMix: st.styleMix, byCourse, motifs, stages, phi: st.phi, omega: st.omega, melt: st.melt, gloss: st.gloss, warmK: st.warmK,
          slots: Array.from(st.kind), hero: st.hero, fresh: st.fresh, flying: st.flying,
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
          drawn: { eggs: eggMesh.count, hare: sent.hareCount, catkins: wax.catN, blobs: blobMesh.count, grass: grassMesh.geometry.instanceCount, twigs: twigMesh.count },
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('wax', () => wax); list('parts', () => parts); list('uniforms', () => U); list('lights', () => ({ key, bead: beadLight }));
        return d;
      },
    };
  }

  globalThis.TimbreEaster = {
    FOV, PITCH, FRAME, FRAME_SMALL, TAN_V, ASPECTS, SWAY, ORBIT_MOST, CANVAS_FADE, SMALL_H, NEST_MOST, STRIPES, EARS, TEETH, MIXED, VOICES, BAND_RUNS,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, TALK, ROW_RATE, FLOOR_RATE, TREBLE, SPARKLE_RATE, CLEAR_RATE, EVEN, HEAR, HEAR_LEAST, BYTE_DB, FLOOR_HOLD,
    PITCH_ONSET, PITCH_RATE, FINE_RATE, DRONE_RATE, PITCH_REST, EGG, R0, V0, V1, TURN_S, TURN_MOST, HOLD_TURN, COURSES, CELLS, MIN_PX, minPxOf, SLOTS, MAXC, MAXCELL, TPC, TW, TH, RING_Y, RING_R, POST, POST_H,
    COURSE_OF, PLACE_EDGE, COLLAR, TIP, TRAVEL, PLACE_AFTER, SOUND_AFTER, LIFT_RATE, MOTIF, WEIGHT, HEIGHT, BEND, BEAT_BOLD, DIP_EVERY, DIP, WEAR, COOL, BELTS, IDLE, IDLE_LEVEL, BEAD,
    NEST, NEST_EGG, NEST_RATE, NEST_SINK, ROCK, KICK, HOP, SETTLE_ROCK, GLEAM, TUFT, EAR_SPRING, TWITCH, HOP_GAP, SIT, LOUD_SYL, BOLT, BOLT_PATH, BOLT_GRASS, BOLT_SMALL, CAT, CAT_N, STYLE_FADE, DRIFT_RATE, STAMP_FOR,
    NONE, STOP, DIPPING, MELT, VARNISH, HOLD, TO_NEST, FRESH, STAGE_NAMES, T, FRESH_FALL, REST, ACCENT, MIC_REARM, MOSS, HAZEL, COL, DYES, HALOS, HARE_POSES, HARE_V, EAR, LINGER,
    frameFor, project, orbitAt, eggCountOf, nestOf, styleOf, bunnyOf, sensOf, driftOf, runOf, loudness, settle, hash01, lin, phase, follow, eggR, courseV, courseY, courseOf, heldPlace,
    mossR, mossY, catmull, qEuler, qAxis, qMul, qUnit, qSlerp, qApply, compose, hareTopology,
    createWax, lay, layOut, fit, rand, at, writeCell, unifyPair, heightOf, synthEgg, seatsFor, seatOf, addNestEgg, voiceStep, pitchAbove, hear, levels, looks, snapLooks,
    bendOf, beltCourse, penStep, scoreOf, startDip, dipState, ageOf, wearStep, thump, reveal, accent, trapez, pieceStep, makeRoom, landFlight, nestStep, nestBeat, hopAt, sitUp, grassTop, startBolt, hareReturn, hareStep, hareHears,
    catkinStep, stepWax, advance, micOpening, heedMachine, createSheet, poseOf, hareMesh, dress, definition,
  };
})();
