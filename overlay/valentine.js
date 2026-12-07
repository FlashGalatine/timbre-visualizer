// Timbre: the Valentine's Day effect (id `valentines-hearts`), as `globalThis.TimbreValentine`.
//
// Heartstrings. One heart hangs in the air, and it is made of hearts: some 300 small paper hearts (crimson, deep rose and a few garnet
// on the face, antique gold foil on the back, creased down the middle, with a darker deckled edge) threaded through their middles on
// fine silk threads that come down out of nothing, carrying hearts only inside the outline of one big heart: two staggered layers on a
// shallow bow (a third grows in above Heart density 50). In an open heart-shaped window a little above the middle hangs a ruby-glass
// heart with a warm light inside that beats lub-dub. The backdrop is the stream's own: everything is a solid lit thing with light added
// over it, so it reads on a dark backdrop and a light one.
//
// The voice turns the paper hearts on their threads (Summer's ear, Lunar's share rule): the columns are shared out among the eight runs
// of log bands, low at the left lobe's edge, high at the right; as many columns are voiced as the level and the syllables say, and which
// ones the voice's shape says. A column voiced for long tires and gives way, so the gold wanders over a minute of talk. A voiced column
// turns toward its gold from the top of its thread down; how high in the heart the gold sits is the voice's pitch (a low voice turns the
// hearts toward the tip, a high one those in the lobes). A sound with no clear voice in it (music) turns whole columns, as many in each
// lobe, and its shape is not taken for a voice's colour. The syllables kick the voiced hearts, a loud one winds a thread so its hearts
// spin; let go, a thread unwinds and its hearts swing back to crimson. The core beats faster as the voice goes on (60 in silence, up to
// 96); its light never pulses more than twice a second.
//
// A mic thump looses Cupid's arrow: it flies in from an upper corner, the threads it passes are pushed apart and swing back, it lodges
// through the ruby (and stays there), and the heart falls in love: the core races at 108, five rings of warmth go out from the window and
// turn every heart they pass to gold, then the arrow dissolves into gold dust and the gold drains back ring by ring to crimson. A peak
// while that is on, or in the 10 s after the voice is answered again, is an accent (a ring of gold from the window and confetti), at most
// one each 1.5 s and six in all; a peak while the arrow is in the air is an accent as it strikes. A peak in the first 0.4 s the mic is on
// is not heard. In silence the room's air turns a heart now and then and the core glows dimly.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node. Valid as BOTH a classic <script> and an ES
// module (it only assigns `globalThis.TimbreValentine`), the same trick as shared/viz-config.js. It follows lunar.js closely.

(function () {
  'use strict';

  // ── Small things ────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sstep = (a, b, v) => ease((v - a) / (b - a));
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  // All but nothing is nothing, so that what dies away comes to rest.
  function settle(v) {
    return Math.abs(v) < 1e-4 ? 0 : v;
  }
  // A number 0 to 1 from two whole numbers: what is fixed about a heart, made from its column and its place on it.
  function hash01(a, b) {
    let h = Math.imul((a | 0) ^ Math.imul(b | 0, 0x9E3779B1), 0x85EBCA6B) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));

  // ── The view ────────────────────────────────────────────────────────────────
  const FOV = 30, PITCH = 3;                // how wide the camera sees, and how far it looks down, in degrees
  const FRAME = { width: 10, height: 5.2, center: [0, 0.3, 0] };   // what it frames (the heart is 4 wide and 3.66 high round y 0)
  const FRAME_SMALL = { width: 8.8, height: 4.8 };                 // on the small page it frames the heart a little closer
  const TAN_V = Math.tan(FOV * RAD / 2);
  const ASPECTS = [1728 / 624, 2];          // the drawing area's shape on the 1920 page, and on the 1440 and 300x220 pages
  const SWAY = [0.085, 0.11, 0.035, 0.27, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const ORBIT_MOST = 0.24;                  // the furthest the camera drifts (Camera drift 100), radians
  const CANVAS_FADE = [0.01, 0.025, 0.015, 0.03];   // everything is clear of this share of the canvas at its sides and comes in over this much more; at its top and foot the same
  // What the camera frames, on the 1920 or 1440 page or on the small one.
  function frameFor(small) { return small ? FRAME_SMALL : FRAME; }
  // Where the place (x, y, z) falls in the camera's view, on a canvas `aspect` times as wide as it is tall, with the camera swung `orbit`
  // round the frame's middle (the small page's frame if `small`): into out, u across (1 at the canvas's side), v up (1 at its top), and
  // its depth along the view.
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
  // Heart density (0 to 100): how many hearts hang (the front layers fill to 50, a third layer grows in above it).
  function densityOf(v) { return numberOr(v, 50); }
  // Pulse strength (0 to 100) as a share: how far the heart's own rings go out (none at 0, halfway at 50, to the rim at 100) and how
  // much the ruby swells on the beat.
  function pulseOf(v) { return numberOr(v, 50) / 100; }
  // Cupid chance (0 to 100): the shatter machine's sensitivity to a thump (40 by default; at 0 the arrow never flies).
  function cupidOf(v) { return numberOr(v, 40); }
  // Camera drift (0 to 100) as a share of the usual drift: none at 0, twice at 100.
  function driftOf(v) { return numberOr(v, 50) / 50; }

  // ── The sound ───────────────────────────────────────────────────────────────
  const VOICES = 8;
  const BAND_RUNS = [2, 3];                 // the log bands a run hears: the left one from band 2 (84 Hz), each three bands, so the right one ends with band 25 (4.4 kHz)
  // The run of log bands run b hears: its first, and the one after its last. Null if b is not one of the eight.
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

  // ── The ear (Summer's) ──────────────────────────────────────────────────────
  const STEP = 1 / 60, STEPS_MAX = 6;       // the heart's step, in seconds, and the most taken in one frame
  const SEED = 20260214;                    // what the heart is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // what the ear starts from: each band's average and spread, and the shape's size
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt, a second; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going, a second
  // The talk: up as the voice is heard at VOICE_RATE[0]; held through a pause of TALK[0] seconds (between words), then down at TALK[1].
  const TALK = [0.8, 5];
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const SEA_RATE = [2.2, 0.6], LIFT_RATE = [14, 3];   // how fast the level and the syllables are followed, up and down, a second
  const IDLE_SEA = [0.3, 0.2];              // with the mic off and Idle animation on, as if to this level and these syllables
  const LOOK_RATE = 6;                      // how fast Pulse strength is followed, a second
  const DRIFT_RATE = 0.3;                   // how fast the camera's drift follows Camera drift moved, a second (slowly, so the camera never lurches)
  const SIZE_RATE = 2;                      // how fast the standing hearts' size follows Heart density moved (over 50 they are smaller), a second
  const FLOOR_RATE = [3, 0.05], TREBLE = 14, SPARKLE_RATE = [10, 3];   // Summer's sibilants: the treble's floor followed up and down, how far over it counts, the sparkle followed
  // A voice, or a sound with no clear voice in it: the kit's clearOf (the vowels' share and how uneven the bands are) followed while there
  // is a pitch to tell, up and down at these rates a second; a voice from the first of these, wholly from the second.
  const CLEAR_RATE = [1.2, 0.6], EVEN = [0.25, 0.6];
  const PITCH_RATE = 2.5, PITCH_ONSET = 0.1;   // the pitch, followed at this rate a second (the first 0.1 s of it weighed together first)
  // How high in the heart a voice's gold sits (0 the tip, 1 the top of the lobes): LEAD[0] at a pitch of LEAD[1], LEAD[2] higher for each
  // whole of the pitch, held to LEAD[3] from either end; followed at LEAD[4] a second.
  const LEAD = [0.35, 0.41, 1.2, 0.2, 3];
  // The pitch the gold follows is the scene's own reading of the 12 lowest log bands (60 to 438 Hz), not the kit's pitchOf: that one weighs
  // the bands as they come, in decibels, so a sound far under the voice (music 24 dB under it, a hum or a hiss at -60 dBFS) weighs nearly
  // as much as the voice and draws the gold down to the tip. Here each band is taken back to its power (the sampler's 0 to 255 span 70 dB,
  // BYTE_DB each), less its floor taken HEAR[1] dB over, and weighs as what is left to the power HEAR[2]. The floor is the quietest the
  // band has lately been: down at once to a quieter look, and up HEAR[0] of the 255 a second, but not under a voice: in a look that is
  // read and that the kit calls a voice (its clearOf at EVEN[1] or more), a band within FLOOR_HOLD[0] of the look's loudest band keeps its
  // floor, so a note held, or talk with its ordinary pauses, is not taken for the room. Talk with no break at all for long still is
  // (measured, the spec's known items: 12 to 26 s over a steady sound already there, about two minutes in a quiet room, and a 220 Hz voice's
  // gold is at the top until the speaker pauses): a band the voice moves out of comes more than FLOOR_HOLD[0] under the look's loudest and
  // rises, and the sound under it keeps it from dipping back. On the first FLOOR_HOLD[1] seconds of sound that is not a
  // voice the floor is the band itself (the sampler's smoothing starts from nothing, so its first looks are quieter than the room). A look
  // is read only if its loudest band, so taken, comes within HEAR[3] of the loudest that has lately been (which comes down HEAR[4] a
  // second), so the quiet ends of a syllable, where the background is as loud as the voice, are passed over; and only with as much in
  // those bands as the kit's own test asks (HEAR_LEAST, times Gain squared). The weight's middle, in bands, is a pitch of 0 at HEAR[5] and
  // of 1 HEAR[6] bands higher: so the made-up voices at 150 and 220 Hz (tools/input-replay.mjs's) read as the kit reads them with nothing
  // under them.
  const HEAR = [16, 6, 3, 40, 16, 2.56, 6.94], HEAR_LEAST = 0.02, BYTE_DB = 70 / 255;
  const FLOOR_HOLD = [20, 0.5];
  const LEAD_W = [0.16, 0.36];              // a voiced heart turns in full within this of that height, and not at all past this (of the heart's height)
  // A column voiced for long tires and gives way: its tiredness follows whether it is voiced (1 or 0), up and down at these rates a second,
  // and weighs this much against its score.
  const TIRE = [0.15, 0.06, 0.6];

  // ── The big heart ───────────────────────────────────────────────────────────
  // Quilez's heart: two circles and a V; its tip at (0, 0), its cleft at (0, 1), its lobes up to 1.1036, 1.2071 wide.
  const HW = 1.2071, HMID = 0.5518, HTOP = 1.1036;
  const K = 4.0 / HW;                       // world units to a heart unit: 4.0 wide, 3.66 high, its middle at y 0
  const CORE = [0, 0.26];                   // the window's middle, which the rings spread from (world x, y)
  const CORE_U = [CORE[0] / K, CORE[1] / K + HMID];
  const RHO_W = 0.385;                      // the window: the big heart drawn this size about the core
  const BOW = [0.3, 2.2];                   // the curtain bows this far toward the camera, over this half-width
  const bowZ = (x) => BOW[0] * Math.max(0, 1 - (x / BOW[1]) * (x / BOW[1]));
  // How far (x, y) is from Quilez's heart's outline, in heart units: negative inside.
  function sdHeart(x, y) {
    x = Math.abs(x);
    if (y + x > 1) return Math.hypot(x - 0.25, y - 0.75) - Math.SQRT2 / 4;
    const m = 0.5 * Math.max(x + y, 0);
    return Math.sqrt(Math.min(x * x + (y - 1) * (y - 1), (x - m) * (x - m) + (y - m) * (y - m))) * Math.sign(x - y);
  }
  const sdW = (x, y) => K * sdHeart(x / K, y / K + HMID);   // world distance to the big heart's outline (negative inside)
  // ... and to the window's (positive outside it).
  function sdWin(x, y) {
    const u = x / K, v = y / K + HMID;
    return RHO_W * K * sdHeart(CORE_U[0] + (u - CORE_U[0]) / RHO_W, CORE_U[1] + (v - CORE_U[1]) / RHO_W);
  }
  // How far out a place is: 0 at the core, 1 on the outline, the window's rim at RHO_W (the big heart scaled about the core).
  function rhoOf(x, y) {
    const dx = x / K - CORE_U[0], dy = y / K + HMID - CORE_U[1];
    let lo = 0, hi = 3;
    for (let i = 0; i < 22; i++) { const s = 0.5 * (lo + hi); if (sdHeart(CORE_U[0] + dx / s, CORE_U[1] + dy / s) < 0) hi = s; else lo = s; }
    return 0.5 * (lo + hi);
  }
  // How high a place is in the big heart: 0 at its tip, 1 at the top of its lobes.
  const heightOf = (y) => (y / K + HMID) / HTOP;
  // The outline, counter-clockwise from the tip, n points on each arc.
  function outline(n) {
    const pts = [[0, 0]], r = Math.SQRT2 / 4;
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 4 + Math.PI * i / n; pts.push([0.25 + r * Math.cos(a), 0.75 + r * Math.sin(a)]); }
    for (let i = 1; i <= n; i++) { const a = Math.PI / 4 + Math.PI * i / n; pts.push([-0.25 + r * Math.cos(a), 0.75 + r * Math.sin(a)]); }
    return pts;
  }

  // ── The curtain ─────────────────────────────────────────────────────────────
  // For each page: columns across a layer, their spacing, the spacing down a thread, a heart's width, how far inside the outline a heart's
  // middle keeps (of its width); each layer's depth, its column offset and row offset (of a spacing), and the Heart density over which its
  // hearts grow in.
  const LAYOUT = {
    big: { cols: 19, dx: 0.212, dy: 0.24, size: 0.172, inset: 0.3, layers: [{ dz: 0, off: 0, dyOff: 0, from: 0, to: 50 }, { dz: -0.18, off: 0.5, dyOff: 0.5, from: 0, to: 50 }, { dz: -0.36, off: 0.25, dyOff: 0.25, from: 50, to: 100 }] },
    small: { cols: 11, dx: 0.366, dy: 0.4, size: 0.3, inset: 0.28, layers: [{ dz: 0, off: 0, dyOff: 0, from: 0, to: 50 }, { dz: -0.2, off: 0.5, dyOff: 0.5, from: 50, to: 100 }] },
  };
  const SMALL_H = 520;                      // a canvas under this high is the small page
  const MAXH = 900, MAXT = 64;              // hearts and threads at most
  const THREAD_TOP = 0.95, THREAD_FADE = 0.8;   // a thread runs this far above its top heart, fading in over this much of it
  const GROW_RATE = 4;                      // a heart grows in or out at this rate a second as Heart density moves
  // crimson #b3172e, deep rose #b8294f (deeper than the brief's #c43a55, which under this light reads pink), garnet #8e1226
  const FACES = [[179, 23, 46], [184, 41, 79], [142, 18, 38]];
  const FACE_SHARE = [0.72, 0.16];          // the share crimson, then deep rose; the rest garnet (fewer rose than "most crimson" asks: lit, rose reads pink)
  const RUBY = [1.02, 1.12, 0.05];          // the ruby's size (of a heart unit, as the window), on the small page, and how far below its thread's end its top hangs

  // ── The hearts on their threads ─────────────────────────────────────────────
  const W0 = 2 * Math.PI * 0.6, ZETA = 0.3; // each heart a damped torsion pendulum, 0.6 Hz, damping ratio 0.3
  const INERTIA = 0.25;                     // each heart's own inertia, this either way
  const SPIN_MAX = 2 * Math.PI * 1.25;      // never faster than 1.25 turns a second
  const PULL_MAX = 2.6;                     // a wound thread pulls no harder than this far off (radians), so it unwinds at the cap
  const KICK = [1.3, 0.55, 0.5];            // a syllable's kick (radians a second), its share of the voiced, and the rim's share
  const LOUD = [0.92, 1.0, 3, 0.72];        // a syllable louder than this (with the level followed over LOUD[3]) winds the thread, one to three turns by this level, never more than this many
  const RIM_TURN = [0.35, 0.85];            // a heart at the outline turns to gold only when its column is voiced past this, fully by this
  const AIR = [1.5, 0.5, 0.75];             // in a hush the room's air turns a heart every this many seconds (and up to this more), for this long
  // A thread's twist travels down it: a heart takes up its column's turn over TRAVEL[0] seconds and TRAVEL[1] more for each whole of the
  // thread above it, and a syllable's kick reaches it up to TRAVEL[2] seconds after the top.
  const TRAVEL = [0.05, 0.6, 0.3];

  // ── Which columns are voiced: Lunar's share rule ────────────────────────────
  const SHARE = [0.02, 0.34, 0.12, 0.5];    // the share voiced: this, more for the level and the syllables, at most this
  const SCORE = [0.1, 0.28, 0.2, 0.22, 0.12];   // a column's own mark, the slow drift (shared by a run's columns) and how fast, a voiced column's hold, the least edge
  const EDGE = [0.7, 5 * SCORE[4]];
  const IDLE_WAVE = [6, 0.18];              // with the mic off and Idle animation on, a wave of half-turns every this many seconds, this share of it turned
  const LEAN = 0.15;                        // the level leans the threads back at their feet by this much

  // ── The heartbeat ───────────────────────────────────────────────────────────
  const BPM = [60, 36, 0.25, 0.08, 108];    // in silence, more for the slow level, rising and falling at these rates, never faster than this (the race)
  const DUB = [0.3, 0.6];                   // the dub comes this long after the lub, this strong (in the ruby's swell only: the light pulses once a beat)
  const LUB_GAP = 0.55;                     // no two lubs nearer than this, whatever asks for one (the light pulses under twice a second, with room for a frame either way)
  const FLASH_LATE = 0.1;                   // and the first after the strike this much more, as the strike's light peaks this much after a lub's
  const SWELL = 0.12;                       // the ruby swells this much at Pulse strength 100 (half at 50)
  const RING = { W: 0.055, LIFE: 1.0, IN: 0.6, PUSH: 0.04 };   // a ring of warmth: its width (in heart radii), how long one takes to go out from the window to the rim, and one in from the rim to the core, how far it nudges at Pulse strength 100
  const RING_FADE = [0.08, 0.15];           // a ring fades in over its first 0.08 s and out over its last 0.15 s, by its age (a fill or a drain over its last fifth if that is longer, and living both at the least)
  const NRING = 6;
  const NHIST = 8;                          // the rings sent lately, remembered (for ringClear)
  const RING_EXT = 0.1;                     // a ring's warmth reaches this far either side of it (past two of its widths it is under a twentieth)
  const RING_ROOM = 0.1;                    // and its light at a place can come this much sooner or later than its middle, as it fades or swells (ringClear leaves room for it)
  const OWN = 0, FILL = 1, DRAIN = 2, SHOCK = 3; // the kinds of ring: the heart's own (and an accent's), the fill of gold, the drain, the strike's shockwave
  // While the arrow flies the heart holds its breath: no lub, and the core dims by DIM[0], going at DIM[1] a second; it is lit again with the
  // strike (at once: the strike's flash is the same pulse), or at DIM[2] if the flight is cut short.
  const DIM = [0.55, 6, 8];
  const GLOW = [0.25, 0.65, 0.3, 1.2, 0.5]; // the core's glow in silence, more for the syllables; with Idle animation; followed up and down at these rates a second (slowly, so the syllables never flash it)

  // ── The thump ───────────────────────────────────────────────────────────────
  const NONE = 0, FLIGHT = 1, LOVE = 2, GOLDEN = 3, GOING = 4, DRAINING = 5, SETTLING = 6;
  const STAGE_NAMES = ['none', 'flight', 'love', 'golden', 'going', 'drain', 'settle'];
  // The set piece, in seconds from the thump: the arrow comes in, strikes (the first racing lub), the five rings of gold go out on lubs from
  // LOVE, the first LUB_GAP and FLASH_LATE after the strike (the last at the rim 1 s after its lub, so the heart is all gold 4.55 s after the
  // thump, measured under Node), the race eases at GOLDEN; the arrow dissolves from GO0 to GO1; the gold drains on lubs from DRAIN0, all of
  // it by DRAIN1, and the voice is answered again by SETTLE. A peak in the REST after that is an accent.
  const T = { FLIGHT0: 0.05, STRIKE: 0.55, LOVE: 1.05, GOLDEN: 3.6, GO0: 5.4, GO1: 7.6, DRAIN0: 6.0, DRAIN1: 8.5, SETTLE: 9.5 };
  const REST = 10;
  const ACCENT = [1.5, 6];                  // an accent at most once each this long, and at most this many for a set piece and its rest
  const MIC_REARM = 0.4;                    // a peak is heard only once the mic has been on this long since it last came on (kept for each machine: heedMachine)
  const ARROW = { LEN: 1.7, START: 1.55, NEAR: 1.0, START_NDC: 0.86, FADE_IN: 0.1 };   // its length; it starts this far above its lodge, this far in front, its tail this far out across the canvas; it fades in over this long
  // The arrow on each page (the 1920 and 1440 pages, then the small one): how long, wide and deep it is drawn (of the model above); how far
  // in front of the ruby's middle it lodges; where along it (from its middle) it goes into the ruby and comes out; how hard the strike
  // jolts the ruby back. It lodges far enough forward that its head, out over the paper, stays clear of the front hearts as they turn and
  // as the strike swings the ruby back. On the small page it is drawn 2.4 times as wide, so it reads there, with less of a jolt back.
  const ARROW_PAGE = [{ len: 1, wide: 1, deep: 1, z: 0.17, inAt: -0.3, outAt: 0.3, back: 1.25 }, { len: 1, wide: 2.4, deep: 1, z: 0.2, inAt: -0.3, outAt: 0.3, back: 0.3 }];
  const LIFT = [0, 0.25, 0.15];             // the flight's arc: it sets off toward a point this much higher and nearer the camera than its aim's line
  // The threads its head passes are pushed apart: each within REACH of the head (across the picture, where it stood) is bent out of its way
  // toward MOST, more the nearer (by the power SHAPE): a bend SIGMA wide along the thread, pushed there at PUSH_W (a second, as an angle,
  // critically damped), that springs back at W with damping ratio Z, so it swings once the head has passed.
  const PART = { REACH: 0.55, MOST: 0.3, SHAPE: 0.6, SIGMA: 0.45, PUSH_W: 2 * Math.PI * 4, W: 2 * Math.PI * 1.4, Z: 0.35 };
  const CONFETTI = [12, 36, 72];            // confetti hearts at the strike: at Heart density 0, 50 and 100

  // ── The pools ───────────────────────────────────────────────────────────────
  const SPOOL = 1400, CPOOL = 220, TRAIL = 14;   // motes and dust; confetti hearts; points of the arrow's streak
  const DEAD = 0, MOTE = 1, DUST = 2;
  // Confetti and dust shrink away in a band of the picture's own height (as project() gives it, with no Scene placement: -1 at the foot of
  // the canvas as the scene is placed by default), from FOOT[0] down to FOOT[1], gone 5% of the way up from that foot, so with the scene so
  // placed the canvas's own fade (its outer 4.5%) never has them to fade. The band slides and scales with Scene placement, as the picture
  // does (as Lunar's and the fireworks' fades do).
  const FOOT = [-0.76, -0.9];

  // A heart, made from a seed.
  function createHeart(seed) {
    const hr = {
      seed, rand: 0, clock: 0, left: 0, n: 0, small: 0, laid: 0, aspect: ASPECTS[0],
      // the ear
      avg: new Float64Array(VOICES), spread: new Float64Array(VOICES), size: 0, gate: 0, voice: 0, talk: 0, hush: 0, tone: new Float64Array(VOICES), rows: new Float64Array(VOICES), z: new Float64Array(VOICES),
      sea: 0, lift: 0, trebleFloor: 0, sparkle: 0, lean: 0, pitch: 0, pitchFor: 0, clear: 0, voiceK: 0, leadAt: 0.5, lead: 0, tired: new Float64Array(MAXT),
      floor: new Float64Array(12), excess: new Float64Array(12), loudest: 0, floorFor: 0,
      density: 50, pulse: 0.5, drift: 1, sizeK: 1,
      // the threads
      tx: new Float64Array(MAXT), tz: new Float64Array(MAXT), ttop: new Float64Array(MAXT), tlen: new Float64Array(MAXT), tlayer: new Uint8Array(MAXT), tfirst: new Int32Array(MAXT), tcount: new Int32Array(MAXT),
      bp: new Float64Array(MAXT), trun: new Uint8Array(MAXT), mark: new Float64Array(MAXT), ph: new Float64Array(MAXT), shPh: new Float64Array(MAXT), wind: new Float64Array(MAXT),
      m1x: new Float64Array(MAXT), v1x: new Float64Array(MAXT), m1z: new Float64Array(MAXT), v1z: new Float64Array(MAXT),
      sh: new Float64Array(MAXT), show: new Float64Array(MAXT), score: new Float64Array(MAXT), want: new Float64Array(MAXT), on: new Uint8Array(MAXT), pa: new Float64Array(MAXT), pv: new Float64Array(MAXT), pt: new Float64Array(MAXT), pu: new Float64Array(MAXT),
      threads: 0, central: 0,
      // the hearts
      th: new Float64Array(MAXH), om: new Float64Array(MAXH), hw: new Float64Array(MAXH), R: new Float64Array(MAXH), wnd: new Float64Array(MAXH), air: new Float64Array(MAXH),
      u: new Float64Array(MAXH), ht: new Int32Array(MAXH), hsize: new Float64Array(MAXH), grow: new Float64Array(MAXH), thr: new Float64Array(MAXH), rim: new Uint8Array(MAXH), rho: new Float64Array(MAXH),
      hgt: new Float64Array(MAXH), jit: new Float64Array(MAXH), hseed: new Float64Array(MAXH), hx: new Float64Array(MAXH), hy: new Float64Array(MAXH), face: new Uint8Array(MAXH), hlayer: new Uint8Array(MAXH), J: new Float64Array(MAXH),
      hk: new Float64Array(MAXH), kickAt: new Float64Array(MAXH), kickV: new Float64Array(MAXH), kickW: new Float64Array(MAXH),
      hearts: 0, shown: 0, voiced: 0, share: 0, markG: Infinity, edgeW: SCORE[4], columns: 0,
      // the heartbeat and its rings
      bpm: BPM[0], beatPh: 0.5, lubAt: -10, lastLub: -10, lubs: 0, glow: GLOW[0], warm: GLOW[0], glowKick: 0, dim: 0, flush: 0, swell: 0, accentAt: Infinity, kickDue: Infinity, drainDue: Infinity,
      rOn: new Uint8Array(NRING), rR: new Float64Array(NRING), rA: new Float64Array(NRING), rG: new Float64Array(NRING), rAge: new Float64Array(NRING), rFrom: new Float64Array(NRING), rTo: new Float64Array(NRING),
      rLife: new Float64Array(NRING), rAmp: new Float64Array(NRING), rKind: new Uint8Array(NRING), rK: new Uint8Array(NRING),
      hT: new Float64Array(NHIST), hFrom: new Float64Array(NHIST), hTo: new Float64Array(NHIST), hN: 0,
      // the ruby: its swing (back, sideways) and turn on its thread; where it hangs from, how far below, how large; its turn and middle now
      ax: 0, vax: 0, az: 0, vaz: 0, yaw: 0, vyaw: 0, pivot: new Float64Array(3), hang: 0, scale: 1, rubyR: new Float64Array(9), rubyP: new Float64Array(3),
      // the arrow
      aOn: 0, lodged: 0, side: -1, aim: new Float64Array(3), p0: new Float64Array(3), p1: new Float64Array(3), p2: new Float64Array(3), p3: new Float64Array(3), apos: new Float64Array(3), adir: new Float64Array(3), avel: new Float64Array(3),
      lodgeP: new Float64Array(3), lodgeD: new Float64Array(3), cut: -10, inA: 0, trail: new Float64Array(3 * TRAIL), trailN: 0, trailA: 0, entry: new Float64Array(3), exit: new Float64Array(3), glowIn: 0, flashAt: -Infinity, shockAt: -Infinity,
      // the set piece
      stage: NONE, thumpAt: -Infinity, restUntil: -Infinity, answer: 1, fillK: 0, drainK: 0, arrows: 0, thumps: 0, peaks: 0, accents: 0, accentsHeld: 0, accentsNow: 0, lastAccent: -Infinity, flightPeaks: 0, owed: 0,
      restarts: 0, resumes: 0, airAt: AIR[0], sibT: 0,
      // motes and dust
      mKind: new Uint8Array(SPOOL), mAge: new Float64Array(SPOOL), mLife: new Float64Array(SPOOL), mDrag: new Float64Array(SPOOL), mGrav: new Float64Array(SPOOL), mR: new Float64Array(SPOOL), mHeat: new Float64Array(SPOOL),
      mPos: new Float64Array(3 * SPOOL), mVel: new Float64Array(3 * SPOOL), mCol: new Float64Array(3 * SPOOL), motes: 0, dropped: 0,
      // confetti hearts
      cPos: new Float64Array(3 * CPOOL), cVel: new Float64Array(3 * CPOOL), cAxis: new Float64Array(3 * CPOOL), cAng: new Float64Array(CPOOL), cSpin: new Float64Array(CPOOL), cAge: new Float64Array(CPOOL),
      cLife: new Float64Array(CPOOL), cSize: new Float64Array(CPOOL), cKind: new Uint8Array(CPOOL), cPh: new Float64Array(CPOOL), confetti: 0, confettiDropped: 0,
    };
    lay(hr);
    return hr;
  }
  // The heart laid again whole, as it was made (for the page it was last laid out for).
  function lay(hr) {
    hr.rand = (hr.seed * 2654435761) >>> 0; hr.clock = 0; hr.left = 0; hr.n = 0; hr.aspect = ASPECTS[0];
    hr.avg.fill(EAR0[0]); hr.spread.fill(EAR0[1]); hr.size = EAR0[2]; hr.gate = 0; hr.voice = 0; hr.talk = 0; hr.hush = 0; hr.tone.fill(0); hr.rows.fill(0); hr.z.fill(0);
    hr.sea = 0; hr.lift = 0; hr.trebleFloor = 0; hr.sparkle = 0; hr.lean = 0; hr.pitch = 0; hr.pitchFor = 0; hr.clear = 0; hr.voiceK = 0; hr.leadAt = 0.5; hr.lead = 0; hr.tired.fill(0);
    hr.floor.fill(-1); hr.excess.fill(0); hr.loudest = 0; hr.floorFor = 0;
    hr.density = 50; hr.pulse = 0.5; hr.drift = 1; hr.sizeK = 1;
    hr.bpm = BPM[0]; hr.beatPh = 0.5; hr.lubAt = -10; hr.lastLub = -10; hr.lubs = 0; hr.glow = GLOW[0]; hr.warm = GLOW[0]; hr.glowKick = 0; hr.dim = 0; hr.flush = 0; hr.swell = 0;
    hr.accentAt = Infinity; hr.kickDue = Infinity; hr.drainDue = Infinity;
    for (const a of [hr.rOn, hr.rR, hr.rA, hr.rG, hr.rAge, hr.rFrom, hr.rTo, hr.rLife, hr.rAmp, hr.rKind, hr.rK, hr.hT, hr.hFrom, hr.hTo]) a.fill(0);
    hr.hN = 0;
    hr.ax = 0; hr.vax = 0; hr.az = 0; hr.vaz = 0; hr.yaw = 0; hr.vyaw = 0;
    hr.aOn = 0; hr.lodged = 0; hr.side = -1; hr.cut = -10; hr.inA = 0; hr.trailN = 0; hr.trailA = 0; hr.glowIn = 0; hr.flashAt = -Infinity; hr.shockAt = -Infinity;
    for (const a of [hr.aim, hr.p0, hr.p1, hr.p2, hr.p3, hr.apos, hr.adir, hr.avel, hr.lodgeP, hr.lodgeD, hr.trail, hr.entry, hr.exit]) a.fill(0);
    hr.adir[0] = 1;
    hr.stage = NONE; hr.thumpAt = -Infinity; hr.restUntil = -Infinity; hr.answer = 1; hr.fillK = 0; hr.drainK = 0; hr.arrows = 0; hr.thumps = 0; hr.peaks = 0;
    hr.accents = 0; hr.accentsHeld = 0; hr.accentsNow = 0; hr.lastAccent = -Infinity; hr.flightPeaks = 0; hr.owed = 0; hr.restarts = 0; hr.resumes = 0; hr.airAt = AIR[0]; hr.sibT = 0;
    for (const a of [hr.mKind, hr.mAge, hr.mLife, hr.mDrag, hr.mGrav, hr.mR, hr.mHeat, hr.mPos, hr.mVel, hr.mCol]) a.fill(0);
    hr.motes = 0; hr.dropped = 0;
    for (const a of [hr.cPos, hr.cVel, hr.cAxis, hr.cAng, hr.cSpin, hr.cAge, hr.cLife, hr.cSize, hr.cKind, hr.cPh]) a.fill(0);
    hr.confetti = 0; hr.confettiDropped = 0;
    layOut(hr, hr.small);
  }
  // The heart's own generator: 0 to 1, its state kept as a number in the heart.
  function rand(hr) {
    hr.rand = (hr.rand + 0x6D2B79F5) >>> 0; let t = hr.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  // A look eased toward its setting, one step: put on it once within a ten-thousandth.
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);

  // ── Laying out the curtain ──────────────────────────────────────────────────
  // The threads and hearts for the page (the small one if `small`): each heart's place, size, face and what is fixed about it, at rest and
  // grown in as Heart density says; the ruby's thread. Everything that moves on them starts again.
  function layOut(hr, small) {
    const L = small ? LAYOUT.small : LAYOUT.big;
    hr.small = small ? 1 : 0; hr.laid++;
    let nH = 0, nT = 0;
    for (let l = 0; l < L.layers.length; l++) {
      const ly = L.layers[l], ncol = ly.off ? L.cols - 1 : L.cols;
      for (let i = 0; i < ncol; i++) {
        const x = (i - (ncol - 1) / 2) * L.dx + (ly.off === 0.25 ? 0.25 * L.dx : 0);
        const first = nH;
        let top = -Infinity, bot = Infinity;
        for (let j = -14; j <= 14; j++) {
          const y = (j + 0.5 * (i % 2) + ly.dyOff) * L.dy;
          if (!(sdW(x, y) < -L.inset * L.size) || !(sdWin(x, y) > 0.5 * L.size + 0.02)) continue;
          if (nH >= MAXH) break;
          const h = nH++;
          hr.hx[h] = x; hr.hy[h] = y; hr.hlayer[h] = l; hr.ht[h] = nT; hr.hsize[h] = L.size; hr.rho[h] = rhoOf(x, y); hr.hgt[h] = heightOf(y);
          hr.hseed[h] = hash01(l * 977 + i, j + 400);
          hr.J[h] = 1 + INERTIA * (2 * hash01(l * 31 + i, j * 7 + 3) - 1);
          hr.jit[h] = 0.1 * (2 * hash01(l * 13 + i, j * 5 + 9) - 1);
          const fc = hash01(l * 71 + i, j * 3 + 11);
          hr.face[h] = fc < FACE_SHARE[0] ? 0 : fc < FACE_SHARE[0] + FACE_SHARE[1] ? 1 : 2;
          top = Math.max(top, y); bot = Math.min(bot, y);
        }
        if (nH - first < (small ? 2 : 3)) { nH = first; continue; }   // a column of one or two hearts at a lobe's side reads as strays
        if (nT >= MAXT) { nH = first; break; }
        const t = nT++;
        hr.tx[t] = x; hr.tz[t] = bowZ(x) + ly.dz; hr.tlayer[t] = l; hr.tfirst[t] = first; hr.tcount[t] = nH - first;
        hr.ttop[t] = top + THREAD_TOP; hr.tlen[t] = hr.ttop[t] - (bot - 0.5 * L.size - 0.06);
        hr.bp[t] = clamp((x / 2.0 * 0.5 + 0.5) * VOICES - 0.5, 0, VOICES - 1); hr.trun[t] = Math.round(hr.bp[t]);
        // the mark and the slow drift's phase run smoothly across the heart, so neighbouring threads (in every layer) agree: patches, not stripes
        hr.mark[t] = 0.5 + 0.4 * Math.sin(2.3 * x + 0.7) + 0.2 * (hash01(l * 53 + i, 17) - 0.5);
        hr.ph[t] = hash01(hr.trun[t] + 1, 23) * TAU + 0.3 * hash01(l * 59 + i, 23); hr.shPh[t] = hash01(l * 61 + i, 29) * TAU;
        hr.wind[t] = hash01(l * 67 + i, 31) < 0.5 ? -1 : 1;
        for (let h = first; h < nH; h++) {
          hr.u[h] = (hr.ttop[t] - hr.hy[h]) / hr.tlen[t];
          hr.hk[h] = 1 - Math.exp(-STEP / (TRAVEL[0] + TRAVEL[1] * hr.u[h]));
          const isTop = hr.hy[h] === top, isBot = hr.hy[h] === bot;
          hr.rim[h] = isTop || isBot || sdW(x, hr.hy[h]) > -(L.inset * L.size + 0.55 * L.dx) ? 1 : 0;
          // when it grows in: the front layer's top and bottom hearts always; the rest through the layer's span of Heart density
          hr.thr[h] = l === 0 && (isTop || isBot) ? 0 : ly.from + (ly.to - ly.from) * (0.04 + 0.96 * hash01(l * 101 + i, Math.round(hr.hy[h] * 100) + 7));
        }
        if (l === 0 && Math.abs(x) < 1e-6) hr.central = t;
      }
    }
    hr.hearts = nH; hr.threads = nT;
    for (let t = 0; t < nT; t++) {
      hr.m1x[t] = hr.v1x[t] = hr.m1z[t] = hr.v1z[t] = 0;
      hr.sh[t] = 0; hr.show[t] = 0; hr.score[t] = 0; hr.want[t] = 0; hr.on[t] = 0; hr.tired[t] = 0; hr.pa[t] = 0; hr.pv[t] = 0; hr.pt[t] = 0; hr.pu[t] = 0.5;
    }
    for (let h = 0; h < nH; h++) {
      hr.th[h] = hr.jit[h]; hr.om[h] = 0; hr.hw[h] = 0; hr.R[h] = 0; hr.wnd[h] = 0; hr.air[h] = -1;
      hr.grow[h] = hr.density >= hr.thr[h] ? 1 : 0; hr.kickAt[h] = Infinity; hr.kickV[h] = 0; hr.kickW[h] = 0;
    }
    for (let t = 0; t < nT; t++) hr.show[t] = 0;
    for (let h = 0; h < nH; h++) if (hr.grow[h] > 0) hr.show[hr.ht[h]] = 1;
    hr.shown = 0; hr.voiced = 0; hr.columns = 0; hr.share = 0; hr.markG = Infinity; hr.edgeW = SCORE[4];
    // the ruby hangs on the central thread, in the window
    hr.scale = small ? RUBY[1] : RUBY[0];
    hr.hang = (1 - HMID) * hr.scale / HW + RUBY[2];
    hr.pivot[0] = CORE[0]; hr.pivot[1] = CORE[1] + hr.hang; hr.pivot[2] = bowZ(0);
    rubyFrame(hr);
  }
  // The page the heart is drawn on: laid out again if it is not the one it was laid out for.
  function fit(hr, small) {
    if ((small ? 1 : 0) !== hr.small) layOut(hr, small);
  }

  // ── The ear ─────────────────────────────────────────────────────────────────
  // One step of the voice's pitch and how clearly it is a voice: the pitch (pitchAbove's) followed while there is one (its first 0.1 s
  // weighed together); the kit's clearOf followed while the kit hears enough to tell a pitch (`told`; without that word, while there is a
  // pitch); with the mic off, the voice stops counting. The gold's height follows the pitch.
  function voiceStep(hr, how) {
    if (how.mic && how.pitch >= 0) {
      if (hr.pitchFor < PITCH_ONSET - 1e-9) { hr.pitch = (hr.pitch * hr.pitchFor + how.pitch * STEP) / (hr.pitchFor + STEP); hr.pitchFor += STEP; }
      else hr.pitch = follow(hr.pitch, how.pitch, PITCH_RATE, PITCH_RATE);
    }
    if (how.mic && (how.told === undefined ? how.pitch >= 0 : how.told)) hr.clear = follow(hr.clear, how.clear, CLEAR_RATE[0], CLEAR_RATE[1]);
    else if (!how.mic) hr.clear = settle(follow(hr.clear, 0, CLEAR_RATE[1], CLEAR_RATE[1]));
    hr.voiceK = sstep(EVEN[0], EVEN[1], hr.clear);
    hr.lead = hr.pitchFor > 0 ? hr.voiceK : 0;
    hr.leadAt = toward(hr.leadAt, leadOf(hr.pitch), 1 - Math.exp(-LEAD[4] * STEP));
  }
  // How high in the heart a voice of this pitch (pitchAbove's, 0 to 1) has its gold.
  function leadOf(pitch) {
    return clamp(LEAD[0] + LEAD[2] * (pitch - LEAD[1]), LEAD[3], 1 - LEAD[3]);
  }
  // The pitch the gold follows (see HEAR), 0 to 1, from the 32 log bands as the sampler gives them (0 to 255, without Gain), or -1 with
  // none to read; `dt` the seconds since the last frame, `clear` the kit's clearOf of these bands (a voice at EVEN[1] or more). Each band's
  // floor, what is left over it, the loudest of late and how long the floor has settled are kept in the heart.
  function pitchAbove(hr, bands, gain, dt, clear) {
    if (!bands || bands.length < 12) return -1;
    const over = Math.pow(10, HEAR[1] / 10), t = dt > 0 ? dt : 0, voice = clear >= EVEN[1];
    let top = 0, weight = 0, any = 0;
    for (let b = 0; b < 12; b++) if (bands[b] > any) any = bands[b];
    const settling = !voice && any > 0 && hr.floorFor < FLOOR_HOLD[1];
    if (settling) hr.floorFor += t;
    for (let b = 0; b < 12; b++) {
      const v = bands[b];
      if (settling || hr.floor[b] < 0 || v < hr.floor[b]) hr.floor[b] = v;
      const e = Math.pow(10, v * BYTE_DB / 10) - over * Math.pow(10, hr.floor[b] * BYTE_DB / 10), c = e > 1 ? 10 * Math.log10(e) / BYTE_DB : 0;
      hr.excess[b] = c; weight += (c / 255) * (c / 255); if (c > top) top = c;
    }
    hr.loudest = Math.max(top, hr.loudest - HEAR[4] * t);
    const read = weight * gain * gain > HEAR_LEAST && top >= hr.loudest - HEAR[3];
    // then each floor rises toward its band, but not where a voice is being read
    for (let b = 0; b < 12; b++) {
      if (read && voice && hr.excess[b] > 0 && hr.excess[b] >= top - FLOOR_HOLD[0]) continue;
      hr.floor[b] = Math.min(bands[b], hr.floor[b] + HEAR[0] * t);
    }
    if (!read) return -1;
    let sum = 0, moment = 0;
    for (let b = 0; b < 12; b++) if (hr.excess[b] > 0) { const w = Math.pow(10, HEAR[2] * (hr.excess[b] - top) * BYTE_DB / 10); sum += w; moment += b * w; }
    return clamp((moment / sum - HEAR[5]) / HEAR[6], 0, 1);
  }
  // One step of the ear: each run's z, the voice's shape and colour, and each run's row. The voice's colour counts only for a voice.
  function hear(hr, how) {
    const voiced = how.mic && how.level > NORM[3], clear = how.mic && how.level > GATE[0] ? 1 : 0;
    hr.gate += (clear - hr.gate) * (1 - Math.exp(-(clear ? GATE[1] : GATE[2]) * STEP));
    if (!clear) hr.gate = settle(hr.gate);
    hr.voice += (clear - hr.voice) * (1 - Math.exp(-(clear ? VOICE_RATE[0] : VOICE_RATE[1]) * STEP));
    if (!clear) hr.voice = settle(hr.voice);
    hr.hush = clear ? 0 : hr.hush + STEP;
    if (clear || hr.hush > TALK[0]) hr.talk = settle(follow(hr.talk, clear, VOICE_RATE[0], TALK[1]));
    const ka = 1 - Math.exp(-NORM[0] * STEP), ks = 1 - Math.exp(-NORM[1] * STEP);
    let mean = 0, avgMean = 0;
    for (let b = 0; b < VOICES; b++) {
      const x = how.bands[b];
      if (voiced) { hr.avg[b] += (x - hr.avg[b]) * ka; const d = x - hr.avg[b]; hr.spread[b] += (d * d - hr.spread[b]) * ks; }
      hr.z[b] = (x - hr.avg[b]) / Math.sqrt(hr.spread[b] + NORM[2]);
      mean += hr.z[b] / VOICES; avgMean += hr.avg[b] / VOICES;
    }
    let sq = 0;
    for (let b = 0; b < VOICES; b++) sq += (hr.z[b] - mean) * (hr.z[b] - mean) / VOICES;
    if (voiced) hr.size += (Math.sqrt(sq) - hr.size) * (1 - Math.exp(-SHAPE[0] * STEP));
    for (let b = 0; b < VOICES; b++) {
      hr.tone[b] = (hr.avg[b] - avgMean) / Math.max(avgMean, TONE[1]);
      const want = how.mic ? clamp(hr.voice * TONE[0] * hr.voiceK * hr.tone[b] + hr.gate * (hr.z[b] - mean) / Math.max(hr.size, SHAPE[1]) * SHAPE[2], SHAPE[3], SHAPE[4]) : 0;
      hr.rows[b] += (want - hr.rows[b]) * (1 - Math.exp(-(want > hr.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) hr.rows[b] = settle(hr.rows[b]);
    }
  }
  // The hearts' size at a Heart density: their own over 50 a tenth smaller by 100, so a dense curtain does not crowd.
  function sizeOf(d) { return 1 - 0.1 * sstep(50, 100, d); }
  // The look follows the settings, one step: Heart density as it is (the hearts grow in and out), the standing hearts' size at SIZE_RATE,
  // Pulse strength at LOOK_RATE, Camera drift slowly.
  function looks(hr, how) {
    hr.density = clamp(how.density, 0, 100);
    hr.sizeK = toward(hr.sizeK, sizeOf(hr.density), 1 - Math.exp(-SIZE_RATE * STEP));
    hr.pulse = toward(hr.pulse, how.pulse, 1 - Math.exp(-LOOK_RATE * STEP));
    hr.drift = toward(hr.drift, how.drift, 1 - Math.exp(-DRIFT_RATE * STEP));
  }
  // The look put on the settings as they are (when the scene starts), the hearts grown in at once.
  function snapLooks(hr, how) {
    hr.density = clamp(how.density, 0, 100); hr.sizeK = sizeOf(hr.density); hr.pulse = how.pulse; hr.drift = how.drift;
    for (let t = 0; t < hr.threads; t++) hr.show[t] = 0;
    for (let h = 0; h < hr.hearts; h++) { hr.grow[h] = hr.density >= hr.thr[h] ? 1 : 0; if (hr.grow[h] > 0) hr.show[hr.ht[h]] = 1; }
  }
  // One step of the level, the syllables, the sibilants and the threads' lean.
  function levels(hr, how) {
    const idleOn = !how.mic && how.idle;
    hr.sea = settle(follow(hr.sea, how.mic ? how.level : idleOn ? IDLE_SEA[0] : 0, SEA_RATE[0], SEA_RATE[1]));
    hr.lift = settle(follow(hr.lift, how.mic ? how.flame : idleOn ? IDLE_SEA[1] : 0, LIFT_RATE[0], LIFT_RATE[1]));
    hr.trebleFloor = follow(hr.trebleFloor, how.mic ? how.treble : 0, FLOOR_RATE[0], FLOOR_RATE[1]);
    const tre = how.mic ? clamp((how.treble - hr.trebleFloor) * TREBLE, 0, 1) : 0;
    hr.sparkle = settle(follow(hr.sparkle, tre, SPARKLE_RATE[0], SPARKLE_RATE[1]));
    hr.lean = settle(follow(hr.lean, LEAN * (how.mic ? hr.sea * hr.answer : 0), 2, 1));
  }

  // ── Which columns are voiced ────────────────────────────────────────────────
  const RANK = [new Float64Array(MAXT), new Float64Array(MAXT), new Float64Array(MAXT)], MK = new Float64Array(2);
  // A run's row at bp (between runs, between their rows).
  function rowAt(hr, bp) { const b0 = Math.floor(bp), f = bp - b0, b1 = Math.min(VOICES - 1, b0 + 1); return hr.rows[b0] * (1 - f) + hr.rows[b1] * f; }
  function gapAt(sorted, n, i) { const lo = Math.max(0, i - 1), hi = Math.min(n - 1, i + 1); return (sorted[hi] - sorted[lo]) / (hi - lo); }
  function sortInto(a, n) { for (let i = 1; i < n; i++) { const v = a[i]; let j = i - 1; while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; } a[j + 1] = v; } }
  // Lunar's mark: the score over which a share q of n sorted scores lies (with EDGE[0] more), and the edge's half-width, into MK.
  function markOf(sorted, n, q) {
    let mark = Infinity, w = SCORE[4];
    if (n > 0 && q > 0) {
      const at = n - q * n - EDGE[0];
      if (n > 1) { const a = clamp(at, 0, n - 1), i0 = Math.min(n - 2, Math.floor(a)), f = a - i0; w = Math.max(SCORE[4], gapAt(sorted, n, i0) * (1 - f) + gapAt(sorted, n, i0 + 1) * f); }
      if (at <= 0) mark = sorted[0] + at * EDGE[1] * w / SCORE[4];
      else if (at >= n - 1) mark = sorted[n - 1] + (at - n + 1) * EDGE[1] * w / SCORE[4];
      else { const i0 = Math.floor(at), f = at - i0; mark = sorted[i0] * (1 - f) + sorted[i0 + 1] * f; }
    }
    MK[0] = mark; MK[1] = w;
    return MK;
  }
  // One step of the columns: each its score (its run's row, its mark, the slow drift, a voiced column's hold, its tiredness); the share voiced
  // is the level's and the syllables'; which ones, across the whole heart for a voice, and as many in each lobe for a sound with no clear
  // voice in it. With the mic off and Idle animation on, a slow wave of half-turns. Each column's tiredness follows whether it is voiced.
  function columnStep(hr, how) {
    const t = hr.clock, mic = how.mic, idleOn = !mic && how.idle, nT = hr.threads;
    let m = 0, mL = 0, mR = 0;
    for (let c = 0; c < nT; c++) {
      hr.on[c] = hr.show[c] > 0.5 ? 1 : 0;
      if (mic) hr.score[c] = rowAt(hr, hr.bp[c]) + SCORE[0] * hr.mark[c] + SCORE[1] * Math.sin(SCORE[2] * t + hr.ph[c]) + (hr.want[c] > 0.5 ? SCORE[3] : 0) - TIRE[2] * hr.tired[c];
      if (!hr.on[c]) continue;
      RANK[0][m++] = hr.score[c];
      if (hr.tx[c] < 0) RANK[1][mL++] = hr.score[c]; else RANK[2][mR++] = hr.score[c];
    }
    hr.columns = m;
    const q = mic ? hr.answer * hr.talk * clamp(SHARE[0] + SHARE[1] * hr.sea + SHARE[2] * hr.lift, 0, SHARE[3]) : 0;
    hr.share = q;
    sortInto(RANK[0], m); sortInto(RANK[1], mL); sortInto(RANK[2], mR);
    markOf(RANK[0], m, q); const markG = MK[0], wG = MK[1];
    markOf(RANK[1], mL, q); const markL = MK[0], wL = MK[1];
    markOf(RANK[2], mR, q); const markR = MK[0], wR = MK[1];
    hr.markG = markG; hr.edgeW = wG;
    const vk = hr.voiceK;
    let voiced = 0;
    for (let c = 0; c < nT; c++) {
      let want = 0;
      if (hr.on[c]) {
        const g = markG < Infinity ? sstep(markG - wG, markG + wG, hr.score[c]) : 0;
        const left = hr.tx[c] < 0, mk = left ? markL : markR, w = left ? wL : wR;
        const l = mk < Infinity ? sstep(mk - w, mk + w, hr.score[c]) : 0;
        want = vk * g + (1 - vk) * l;
      }
      if (idleOn) {   // a slow wave of half-turns, left to right
        const ph = ((t / IDLE_WAVE[0] - (hr.tx[c] + 2.2) / 4.4 * 0.5) % 1 + 1) % 1;
        want = hr.on[c] ? sstep(0, 0.04, ph) * (1 - sstep(IDLE_WAVE[1] - 0.04, IDLE_WAVE[1], ph)) * hr.answer : 0;
      }
      hr.want[c] = want;
      if (want > 0.5) voiced++;
      hr.tired[c] = settle(follow(hr.tired[c], mic && hr.on[c] && want > 0.5 ? 1 : 0, TIRE[0], TIRE[1]));
    }
    hr.voiced = voiced;
  }

  // ── The hearts on their threads ─────────────────────────────────────────────
  // How much of its column's turn heart h takes, for the voice's pitch: all of it within LEAD_W[0] of the gold's height, none past LEAD_W[1]
  // (for a sound with no clear voice in it, all of it).
  function leadShare(hr, h) {
    return 1 - hr.lead * sstep(LEAD_W[0], LEAD_W[1], Math.abs(hr.hgt[h] - hr.leadAt));
  }
  // One step of the hearts: grown in or out with Heart density; each takes up its column's turn (top first, down the thread), as far as the
  // voice's pitch says; a syllable's kick reaches it down the thread, a loud one winds it; the rings' gold; the room's air in a hush; the
  // sibilants flick the hearts at the right. Each heart a damped torsion pendulum toward where it is turned.
  function heartStep(hr, how) {
    const t = hr.clock, nH = hr.hearts, nT = hr.threads, beat = how.beat;
    const loud = beat && how.mic && how.level > LOUD[0] && hr.sea > LOUD[3] ? how.level : 0;
    const kGrow = 1 - Math.exp(-GROW_RATE * STEP);
    let shown = 0;
    for (let c = 0; c < nT; c++) hr.show[c] = 0;
    for (let h = 0; h < nH; h++) {
      const c = hr.ht[h], want = hr.want[c], rim = hr.rim[h];
      const on = hr.density >= hr.thr[h] ? 1 : 0;
      hr.grow[h] += (on - hr.grow[h]) * kGrow; if (Math.abs(on - hr.grow[h]) < 1e-3) hr.grow[h] = on;
      if (hr.grow[h] > 0) { shown++; if (hr.grow[h] > hr.show[c]) hr.show[c] = hr.grow[h]; }
      hr.hw[h] = settle(hr.hw[h] + (want - hr.hw[h]) * hr.hk[h]);
      const f = hr.hw[h] * leadShare(hr, h);
      let turn = rim ? Math.PI * sstep(RIM_TURN[0], RIM_TURN[1], f) : Math.PI * f;
      if (hr.hw[h] < 0.2) hr.wnd[h] = 0;   // let go: the thread unwinds
      if (beat && want > 0.05 && hr.grow[h] > 0) {
        const s = hr.hseed[h], v = KICK[0] * (KICK[1] + want) * (0.6 + 0.8 * how.level) * (rim ? KICK[2] : 1) * (0.75 + 0.5 * s) / hr.J[h];
        if (hr.kickAt[h] === Infinity) hr.kickAt[h] = t + TRAVEL[2] * hr.u[h] * (0.7 + 0.6 * s);
        hr.kickV[h] += (s < 0.5 ? -1 : 1) * v;
        if (loud > 0 && !rim && want > 0.6 && f > 0.6) hr.kickW[h] = hr.wind[c] * TAU * (1 + Math.floor((s * 7.31 % 1) * (1 + 2 * sstep(LOUD[0], LOUD[1], loud)) * 0.999));
      }
      if (t >= hr.kickAt[h]) {
        hr.om[h] += hr.kickV[h];
        if (hr.kickW[h] !== 0) { hr.wnd[h] = clamp(hr.wnd[h] + hr.kickW[h], -LOUD[2] * TAU, LOUD[2] * TAU); hr.om[h] += 4 * Math.sign(hr.kickW[h]); }
        hr.kickAt[h] = Infinity; hr.kickV[h] = 0; hr.kickW[h] = 0;
      }
      if (hr.air[h] > t) turn = Math.max(turn, Math.PI);   // the room's air
      const target = hr.R[h] + hr.jit[h] + hr.answer * (turn + hr.wnd[h]) + (hr.air[h] > t ? Math.PI * (1 - hr.answer) : 0);
      const w0 = W0 / Math.sqrt(hr.J[h]);
      const e = clamp(target - hr.th[h], -PULL_MAX, PULL_MAX);
      hr.om[h] += (w0 * w0 * e - 2 * ZETA * w0 * hr.om[h]) * STEP;
      hr.om[h] = clamp(hr.om[h], -SPIN_MAX, SPIN_MAX);
      hr.th[h] += hr.om[h] * STEP;
    }
    hr.shown = shown;
    // the room's air, in a hush
    if (hr.stage === NONE && (!how.mic || hr.talk < 0.05) && t >= hr.airAt && nH > 0) {
      hr.airAt = t + AIR[0] + AIR[1] * rand(hr);
      for (let tries = 0; tries < 12; tries++) { const h = Math.floor(rand(hr) * nH); if (hr.grow[h] > 0.9 && !hr.rim[h]) { hr.air[h] = t + AIR[2]; break; } }
    }
    // sibilants flick the rightmost columns
    if (how.mic && hr.sparkle > 0.35 && t >= hr.sibT) {
      hr.sibT = t + 0.12;
      for (let h = 0; h < nH; h++) if (hr.hx[h] > 1.35 && hr.grow[h] > 0) hr.om[h] += (rand(hr) - 0.35) * 3.2 * hr.sparkle * (hr.rim[h] ? 0.5 : 1);
    }
  }

  // ── The threads ─────────────────────────────────────────────────────────────
  // One step of the threads: each swings either way from its top, stirred by the room's air; the twang's shiver dies away; the bend the
  // arrow pushed springs back.
  function threadStep(hr) {
    const t = hr.clock, W1 = 1.9, Z1 = 0.12, PW = PART.W;
    for (let c = 0; c < hr.threads; c++) {
      const air = 0.010 * W1 * W1 * Math.sin(0.37 * t + hr.ph[c]) * (0.5 + hr.sea);
      hr.v1x[c] += (-W1 * W1 * hr.m1x[c] - 2 * Z1 * W1 * hr.v1x[c] + air) * STEP; hr.m1x[c] += hr.v1x[c] * STEP;
      hr.v1z[c] += (-W1 * W1 * hr.m1z[c] - 2 * Z1 * W1 * hr.v1z[c] + 0.6 * air) * STEP; hr.m1z[c] += hr.v1z[c] * STEP;
      hr.sh[c] = settle(hr.sh[c] * Math.exp(-STEP / 0.13));
      const pw = hr.pt[c] !== 0 ? PART.PUSH_W : PW, pz = hr.pt[c] !== 0 ? 1 : PART.Z;
      hr.pv[c] += (-pw * pw * (hr.pa[c] - hr.pt[c]) - 2 * pz * pw * hr.pv[c]) * STEP; hr.pa[c] += hr.pv[c] * STEP;
      if (hr.pt[c] === 0 && Math.abs(hr.pa[c]) < 1e-5 && Math.abs(hr.pv[c]) < 1e-4) { hr.pa[c] = 0; hr.pv[c] = 0; }
      hr.pt[c] = 0;
    }
  }
  // The arrow's bend on thread c at u (0 its top, 1 its knot).
  function bendAt(hr, c, u) { const d = (u - hr.pu[c]) * hr.tlen[c] / PART.SIGMA; return hr.pa[c] * Math.exp(-d * d); }
  // Where thread c is at u, into out at o.
  function threadAt(hr, c, u, out, o) {
    const sn = Math.sin(Math.PI * u), sh = hr.sh[c] * Math.sin(TAU * 9 * hr.clock + hr.shPh[c]);
    out[o] = hr.tx[c] + hr.m1x[c] * u + sh * sn + bendAt(hr, c, u);
    out[o + 1] = hr.ttop[c] - hr.tlen[c] * u;
    out[o + 2] = hr.tz[c] + hr.m1z[c] * u - hr.lean * u * u;
    return out;
  }
  // Its slope there (along u), into out at o.
  function threadSlope(hr, c, u, out, o) {
    const cs = Math.PI * Math.cos(Math.PI * u), sh = hr.sh[c] * Math.sin(TAU * 9 * hr.clock + hr.shPh[c]), L = hr.tlen[c];
    const d = (u - hr.pu[c]) * L / PART.SIGMA;
    out[o] = hr.m1x[c] + sh * cs - 2 * d * (L / PART.SIGMA) * hr.pa[c] * Math.exp(-d * d);
    out[o + 1] = -L;
    out[o + 2] = hr.m1z[c] - 2 * hr.lean * u;
    return out;
  }

  // ── The heartbeat ───────────────────────────────────────────────────────────
  // How strongly the heart's light beats at time t: once, on the lub (a dub's light too would be a third pulse in some second at any beat
  // over 60, and LUB_GAP keeps the lubs to two a second).
  function pulseEnv(x) { return x < 0 ? 0 : (x / 0.07) * Math.exp(1 - x / 0.07); }
  function lightAt(hr, t) { return pulseEnv(t - hr.lubAt); }
  // ... and the ruby's swell: the lub and, DUB[0] later, the dub.
  function swellAt(hr, t) { return pulseEnv(t - hr.lubAt) + DUB[1] * pulseEnv(t - hr.lubAt - DUB[0]); }
  // One step of the heartbeat: the beat quickens with the level (and races in the set piece); a lub when one is due and LUB_GAP has passed
  // since the last (the fill's, an accent's, the drain's last glow, or the beat's own); the core's glow.
  function beatStep(hr, how) {
    const t = hr.clock, since = t - hr.thumpAt, set = hr.stage !== NONE, mic = how.mic, idleOn = !mic && how.idle;
    let want = mic ? BPM[0] + BPM[1] * how.slow : BPM[0];
    if (set && since >= T.STRIKE) { if (since < T.GOLDEN) want = BPM[4]; else if (since < T.GO0) want = 90; }
    if (set && since < T.STRIKE) { /* held */ }
    else if (set && since < T.GOLDEN) hr.bpm = follow(hr.bpm, want, 6, 6);
    else if (set && since < T.GO0) hr.bpm = follow(hr.bpm, want, 0.9, 0.9);
    else if (set) hr.bpm = follow(hr.bpm, want, 0.6, 0.6);
    else hr.bpm = follow(hr.bpm, want, BPM[2], BPM[3]);
    hr.bpm = Math.min(BPM[4], hr.bpm);
    hr.beatPh = Math.min(1, hr.beatPh + hr.bpm / 60 * STEP);
    const open = t - hr.lastLub >= LUB_GAP - 1e-6;
    const fill = set && hr.stage >= LOVE && hr.fillK < 5 && since >= T.LOVE + LUB_GAP * hr.fillK - 1e-6;
    // (while the arrow flies the heart holds its breath: no lub until the strike, which is one)
    if (open && hr.stage !== FLIGHT && (fill || hr.beatPh >= 1 || t >= hr.accentAt || t >= hr.kickDue || t >= hr.drainDue)) lub(hr, fill);
    // the core's glow: the syllables (followed slowly), the beat, the flush of the set piece, the skip
    const p = lightAt(hr, t), pk = hr.pulse;
    hr.warm = follow(hr.warm, mic ? GLOW[0] + GLOW[1] * how.flame * hr.answer : idleOn ? GLOW[2] : GLOW[0], GLOW[3], GLOW[4]);
    const base = hr.warm;
    hr.flush = settle(follow(hr.flush, set && since >= T.STRIKE && since < T.DRAIN0 + 1.2 ? 1 : 0, 14, 0.8));   // in with the strike's flash, so they are one pulse
    hr.dim = hr.stage === FLIGHT ? follow(hr.dim, 1, DIM[1], DIM[1]) : settle(follow(hr.dim, 0, DIM[2], DIM[2]));
    hr.glowKick = settle(hr.glowKick * Math.exp(-STEP / 0.35));
    hr.glow = clamp((base + 0.35 * hr.flush) * (1 + (0.25 + 0.75 * pk) * 0.55 * p) * (1 - DIM[0] * hr.dim) + 0.6 * hr.glowKick, 0, 1.6);
    hr.swell = SWELL * pk * swellAt(hr, t);
  }
  // A lub: the beat starts again; the set piece's ring (a fill of gold, or a drain), an accent's ring of gold, the drain's last warm glow;
  // otherwise the heart's own ring out through the paper (halfway at Pulse strength 50, to the rim at 100, none at 0; none in the set piece).
  // A ring that would pass some place of the paper too soon after another (ringClear) waits: a drain for a later lub; an accent's for a lub
  // or so (the heart sending none of its own meanwhile), or, if it would wait longer (as the gold drains), the accent is its light alone;
  // the heart's own is not sent. An accent on a fill's lub is that fill's ring made all gold.
  function lub(hr, fill) {
    const t = hr.clock, since = t - hr.thumpAt, set = hr.stage !== NONE;
    hr.lubAt = t; hr.lastLub = t; hr.lubs++; hr.beatPh = 0;
    let rang = false;
    let filled = -1;
    if (fill) { hr.fillK++; filled = ring(hr, RHO_W, RHO_W + (1.02 - RHO_W) * hr.fillK / 5, 1.0, 0.6, FILL, hr.fillK); rang = true; }
    else if (set && since >= T.DRAIN0 && hr.drainK < 4) {
      const last = hr.drainK === 3 || t >= hr.drainDue, k = last ? 4 : hr.drainK + 1, to = last ? RHO_W - 0.02 : 1.02 - (1.02 - RHO_W) * k / 4 - 0.02;
      const clear = ringClear(hr, 1.02, to);
      if (clear <= t + 1e-9) {
        hr.drainK = k; ring(hr, 1.02, to, 0.9, 0.4, DRAIN, k);
        if (last) hr.drainDue = Infinity;
        rang = true;
      } else if (hr.drainDue < Infinity) hr.drainDue = Math.max(hr.drainDue, clear);
    }
    let held = false;
    if (t >= hr.accentAt - 1e-6) {
      const clear = filled >= 0 ? -Infinity : ringClear(hr, RHO_W, RHO_W + 0.3, true);
      if (clear > t + 1e-9 && clear - t <= LUB_GAP + RING_ROOM) { hr.accentAt = clear; held = true; }
      else {
        hr.accentAt = Infinity; hr.glowKick = Math.max(hr.glowKick, 0.7); rang = true;
        if (filled >= 0) hr.rG[filled] = 1.0;
        else if (clear <= t + 1e-9) ring(hr, RHO_W, RHO_W + 0.3, 0.9, 1.0, OWN, 0);
      }
    }
    if (t >= hr.kickDue) { hr.kickDue = Infinity; hr.glowKick = 1; }
    if (!rang && !held && !(set && since < T.DRAIN1)) {
      const pk = hr.pulse, reach = (1.02 - RHO_W) * Math.min(1, pk / 0.5) * (0.5 + 0.5 * sstep(0.5, 1, pk));
      if (reach > 0.02 && ringClear(hr, RHO_W, RHO_W + reach) <= t + 1e-9) ring(hr, RHO_W, RHO_W + reach, 0.32 + 0.4 * pk + 0.25 * hr.lift, 0, OWN, 0);
    }
  }
  // The rings' one pace: every ring out of the window goes as one going all the way to the rim in RING.LIFE would (fast, then slower), and
  // every ring in from the rim as one going all the way into the core in RING.IN would, each stopping where it reaches (a fill or a drain
  // that gets there sooner than RING_FADE's two together rests there as it fades); so rings going the same way pass any one place as far
  // apart as the lubs that sent them. How far a ring has gone `age` seconds after its lub, and how long
  // after its lub it passes `d` from where it started.
  const SPAN_OUT = 1.02 - RHO_W, SPAN_IN = 1.04 - RHO_W;
  function ringGone(age, inward) { const L = inward ? RING.IN : RING.LIFE, S = inward ? SPAN_IN : SPAN_OUT; return S * (1 - Math.pow(1 - Math.min(1, age / L), 1.4)); }
  function ringTime(d, inward) { const L = inward ? RING.IN : RING.LIFE, S = inward ? SPAN_IN : SPAN_OUT; return L * (1 - Math.pow(1 - clamp(d / S, 0, 1), 1 / 1.4)); }
  // When a ring from `from` to `to` passes the place p, after its lub (at once behind where it starts, as it stops past where it stops).
  function passAt(from, to, p) { return ringTime(clamp(to < from ? from - p : p - from, 0, Math.abs(to - from)), to < from); }
  // The soonest a ring from `from` to `to` may be sent: at every place it passes (and RING_EXT either side), LUB_GAP and RING_ROOM after
  // the last ring going the other way passed it, so no place of the paper is warmed by two rings nearer together than two lubs. (Rings going
  // the same way pass each place as far apart as their lubs; but an accent's ring, which fades fast, is also kept LUB_GAP and RING_ROOM
  // after the last ring out, `fast`.)
  function ringClear(hr, from, to, fast) {
    const inward = to < from;
    let at = -Infinity;
    for (let n = Math.max(0, hr.hN - NHIST); n < hr.hN; n++) {
      const j = n % NHIST, f = hr.hFrom[j], e = hr.hTo[j];
      if ((e < f) === inward) { if (fast && hr.hT[j] !== hr.clock) at = Math.max(at, hr.hT[j] + LUB_GAP + RING_ROOM); continue; }
      const lo = Math.max(Math.min(from, to), Math.min(f, e)) - RING_EXT, hi = Math.min(Math.max(from, to), Math.max(f, e)) + RING_EXT;
      if (lo > hi) continue;
      for (let s = 0; s <= 16; s++) { const p = lo + (hi - lo) * s / 16; at = Math.max(at, hr.hT[j] + passAt(f, e, p) - passAt(from, to, p) + LUB_GAP + RING_ROOM); }
    }
    return at;
  }
  // A ring of warmth from `from` to `to` (in heart radii) at the rings' pace, this strong and this gold, of this kind (the strike's shockwave
  // out past the rim in 0.55 s), living until it stops (a fill or a drain RING_FADE's two together at the least, so it can fade in and out
  // whole): a free place, or the oldest; remembered for ringClear. Says which place.
  function ring(hr, from, to, amp, gold, kind, k) {
    let r = -1;
    for (let i = 0; i < NRING; i++) if (!hr.rOn[i]) { r = i; break; }
    if (r < 0) { r = 0; for (let i = 1; i < NRING; i++) if (hr.rAge[i] > hr.rAge[r]) r = i; }
    hr.rOn[r] = 1; hr.rFrom[r] = from; hr.rTo[r] = to; hr.rLife[r] = kind === SHOCK ? 0.55 : kind === OWN ? passAt(from, to, to) : Math.max(passAt(from, to, to), RING_FADE[0] + RING_FADE[1]); hr.rAmp[r] = amp; hr.rG[r] = gold; hr.rAge[r] = 0; hr.rR[r] = from; hr.rA[r] = 0; hr.rKind[r] = kind; hr.rK[r] = k;
    if (kind !== SHOCK) { const j = hr.hN % NHIST; hr.hT[j] = hr.clock; hr.hFrom[j] = from; hr.hTo[j] = to; hr.hN++; }
    return r;
  }
  // One step of the rings: each goes out (or in), and the gold spreads (or drains) where it has passed; the drain's last, as it sinks into
  // the core, asks for one last warm glow on the next lub.
  function ringStep(hr) {
    for (let i = 0; i < NRING; i++) {
      if (!hr.rOn[i]) continue;
      hr.rAge[i] += STEP;
      const f = hr.rAge[i] / hr.rLife[i], kind = hr.rKind[i];
      if (f >= 1) {
        hr.rOn[i] = 0; hr.rA[i] = 0;
        if (kind === DRAIN && hr.rK[i] === 4) hr.kickDue = Math.max(hr.clock, hr.lastLub + LUB_GAP);
        continue;
      }
      const inward = hr.rTo[i] < hr.rFrom[i];
      const r = hr.rR[i] = kind === SHOCK ? hr.rFrom[i] + (hr.rTo[i] - hr.rFrom[i]) * (1 - Math.pow(1 - f, 1.4))
        : hr.rFrom[i] + (inward ? -1 : 1) * Math.min(Math.abs(hr.rTo[i] - hr.rFrom[i]), ringGone(hr.rAge[i], inward));
      // (a fill or a drain is as bright in all as it goes, its warmth spread round a longer ring the further out it is: the heart's light
      // swells with the lub, not a third of a second later as the ring reaches the rim; the heart's own fades as it goes. Each comes in and
      // goes out by its age, so the last the paper is handed of it is a twentieth of it or less, however short its life)
      const fade = Math.min(1, hr.rAge[i] / RING_FADE[0]) * sstep(0, kind === OWN ? RING_FADE[1] : Math.max(0.2 * hr.rLife[i], RING_FADE[1]), hr.rLife[i] - hr.rAge[i]);
      hr.rA[i] = hr.rAmp[i] * fade * (kind !== OWN ? Math.min(1, RHO_W / r) : Math.pow(1 - f, 0.8));
      if (kind === FILL) { for (let h = 0; h < hr.hearts; h++) if (hr.rho[h] <= r && hr.R[h] < Math.PI) { hr.R[h] = Math.PI; hr.om[h] += 1.5; } }
      else if (kind === DRAIN) { for (let h = 0; h < hr.hearts; h++) if (hr.rho[h] >= r && hr.R[h] >= Math.PI && hr.R[h] < TAU) { hr.R[h] = TAU; hr.om[h] += 1.5; } }
    }
  }

  // ── The ruby ────────────────────────────────────────────────────────────────
  // The ruby's turn (by rows) as three.js turns it by Euler angles in the order Y, X, Z, and its middle, from its swing now.
  function rubyFrame(hr, shiver) {
    const R = hr.rubyR, x = hr.ax, y = hr.yaw, z = hr.az + (shiver || 0);
    const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    R[0] = cy * cz + sy * sx * sz; R[1] = sy * sx * cz - cy * sz; R[2] = sy * cx;
    R[3] = cx * sz; R[4] = cx * cz; R[5] = -sx;
    R[6] = cy * sx * sz - sy * cz; R[7] = sy * sz + cy * sx * cz; R[8] = cy * cx;
    hr.rubyP[0] = hr.pivot[0] - R[1] * hr.hang; hr.rubyP[1] = hr.pivot[1] - R[4] * hr.hang; hr.rubyP[2] = hr.pivot[2] - R[7] * hr.hang;
  }
  // A place in the ruby's own frame (its middle at 0), in the world, into out at o.
  function inRuby(hr, x, y, z, out, o) {
    const R = hr.rubyR;
    out[o] = hr.rubyP[0] + R[0] * x + R[1] * y + R[2] * z; out[o + 1] = hr.rubyP[1] + R[3] * x + R[4] * y + R[5] * z; out[o + 2] = hr.rubyP[2] + R[6] * x + R[7] * y + R[8] * z;
    return out;
  }
  // One step of the ruby: it swings back and sideways on its thread, turns slowly with the level (and faces the viewer through the set
  // piece), and the twang shivers it.
  function rubyStep(hr) {
    const t = hr.clock, set = hr.stage !== NONE, W = 4.2, Z = 0.09;
    hr.vax += (-W * W * hr.ax - 2 * Z * W * hr.vax) * STEP; hr.ax += hr.vax * STEP;
    hr.vaz += (-W * W * hr.az - 2 * Z * W * hr.vaz) * STEP; hr.az += hr.vaz * STEP;
    const yt = set ? 0 : (0.12 + 0.45 * hr.sea) * Math.sin(0.5 * t) + 0.1 * Math.sin(0.23 * t + 1);
    const WY = set ? 5 : 1.6;
    hr.vyaw += (WY * WY * (yt - hr.yaw) - 2 * 0.5 * WY * hr.vyaw) * STEP; hr.yaw += hr.vyaw * STEP;
    rubyFrame(hr, shiverOf(hr));
  }
  function shiverOf(hr) { return hr.stage === FLIGHT ? 0.02 * Math.exp(-(hr.clock - hr.thumpAt) / 0.13) * Math.sin(TAU * 9 * hr.clock) : 0; }

  // ── Cupid's arrow ───────────────────────────────────────────────────────────
  const AP = new Float64Array(3), AQ = new Float64Array(3), PR = new Float64Array(3);
  // Where the arrow lodges, in the world: its middle into out at 0, the way it points at 3.
  function lodgeOf(hr, out) {
    inRuby(hr, hr.lodgeP[0], hr.lodgeP[1], hr.lodgeP[2], out, 0);
    const R = hr.rubyR, d = hr.lodgeD;
    out[3] = R[0] * d[0] + R[1] * d[1] + R[2] * d[2]; out[4] = R[3] * d[0] + R[4] * d[1] + R[5] * d[2]; out[5] = R[6] * d[0] + R[7] * d[1] + R[8] * d[2];
    return out;
  }
  const LODGE = new Float64Array(6), AR = new Float64Array(9), AF = new Float64Array(9);
  // The arrow on this heart's page (ARROW_PAGE), and half its length as drawn.
  const arrowPage = (hr) => ARROW_PAGE[hr.small ? 1 : 0];
  const halfLen = (hr) => ARROW.LEN * 0.5 * arrowPage(hr).len;
  // A thump: the arrow is loosed from an upper corner (each from the other side), every thread shivers with the twang and the beat skips.
  function loose(hr, how) {
    const t = hr.clock;
    hr.stage = FLIGHT; hr.thumpAt = t; hr.arrows++; hr.accentsNow = 0; hr.fillK = 0; hr.drainK = 0; hr.drainDue = Infinity; hr.kickDue = Infinity; hr.accentAt = Infinity;
    hr.side = hr.arrows % 2 ? -1 : 1;
    for (let c = 0; c < hr.threads; c++) hr.sh[c] = 0.028 * (0.7 + 0.6 * hash01(c, hr.arrows));
    // where it lodges: through the ruby, a little in front of its middle; its aim (in the world), its fletching to the upper outer side, its
    // head to the lower inner side; it lodges along its aim, fixed in the ruby's frame as the ruby is turned when it strikes
    const sd = hr.side, dl = Math.hypot(1, 0.6, 0.05), half = halfLen(hr);
    hr.lodgeP[0] = 0.02 * sd; hr.lodgeP[1] = 0.05; hr.lodgeP[2] = arrowPage(hr).z;
    hr.aim[0] = -sd / dl; hr.aim[1] = -0.6 / dl; hr.aim[2] = -0.05 / dl;
    hr.lodgeD[0] = hr.aim[0]; hr.lodgeD[1] = hr.aim[1]; hr.lodgeD[2] = hr.aim[2];
    lodgeOf(hr, LODGE);
    // the flight: a shallow descending arc from inside the canvas, in front of the curtain, into the lodge; its tail (as drawn) starts
    // START_NDC of the way out across the canvas as it is seen now
    const y0 = LODGE[1] + ARROW.START, orbit = orbitAt(t, hr.drift), aspect = how && how.aspect > 0 ? how.aspect : ASPECTS[0];
    let lo = 0, hi = 12;
    for (let i = 0; i < 40; i++) {
      const m = 0.5 * (lo + hi);
      hr.p0[0] = sd * m; hr.p0[1] = y0; hr.p0[2] = ARROW.NEAR; flightPath(hr); bez(hr, 0);
      project(PR, hr.apos[0] - hr.adir[0] * half, hr.apos[1] - hr.adir[1] * half, hr.apos[2] - hr.adir[2] * half, orbit, aspect, hr.small);
      if (Math.abs(PR[0]) < ARROW.START_NDC) lo = m; else hi = m;
    }
    hr.p0[0] = sd * lo; flightPath(hr);
    hr.aOn = 1; hr.lodged = 0; hr.cut = -10; hr.inA = 0; hr.trailN = 0; hr.trailA = 1; hr.glowIn = 0;
    bez(hr, 0);
  }
  // The flight's way, worked out afresh each step: a cubic from p0 into the lodge (p3, followed as the ruby swings). It sets off toward a
  // point half its length back along its aim from the lodge, LIFT higher and nearer the camera (a shallow arc), and comes in along its aim
  // (p2 a third of its length back), so it lodges pointing the way it flew; every point of it is as near the camera as the lodge, or nearer.
  function flightPath(hr) {
    lodgeOf(hr, LODGE);
    const a = hr.aim, chord = Math.hypot(LODGE[0] - hr.p0[0], LODGE[1] - hr.p0[1], LODGE[2] - hr.p0[2]);
    for (let i = 0; i < 3; i++) {
      hr.p3[i] = LODGE[i];
      hr.p1[i] = hr.p0[i] + (2 / 3) * (LODGE[i] - a[i] * chord * 0.5 + LIFT[i] - hr.p0[i]);
      hr.p2[i] = LODGE[i] - a[i] * chord / 3;
    }
  }
  // Where the arrow's middle is u of the way along its flight, and which way it points.
  function bez(hr, u) {
    const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u;
    for (let i = 0; i < 3; i++) {
      hr.apos[i] = a * hr.p0[i] + b * hr.p1[i] + c * hr.p2[i] + d * hr.p3[i];
      hr.adir[i] = 3 * v * v * (hr.p1[i] - hr.p0[i]) + 6 * v * u * (hr.p2[i] - hr.p1[i]) + 3 * u * u * (hr.p3[i] - hr.p2[i]);
    }
    const l = Math.hypot(hr.adir[0], hr.adir[1], hr.adir[2]) || 1;
    hr.adir[0] /= l; hr.adir[1] /= l; hr.adir[2] /= l;
  }
  // The lodged arrow's turn as it is drawn (the way it lodged, as the ruby is turned now), into R; its middle into LODGE.
  function lodgedFrame(hr, R) {
    lodgeOf(hr, LODGE); frameAlong(hr.lodgeD[0], hr.lodgeD[1], hr.lodgeD[2], AF);
    return mul3(hr.rubyR, AF, R);
  }
  // One step of the arrow: in flight, along its arc (aimed at the lodge as the ruby swings), leaving gold motes and its streak, the threads it
  // passes pushed apart; it strikes at STRIKE. Lodged, it fades from the fletching to the head into gold dust from GO0 to GO1.
  function arrowStep(hr) {
    const since = hr.clock - hr.thumpAt;
    if (!hr.aOn) return;
    if (hr.stage === FLIGHT) {
      const tau = clamp((since - T.FLIGHT0) / (T.STRIKE - T.FLIGHT0), 0, 1), u = tau * (1.2 - 0.2 * tau);
      const px = hr.apos[0], py = hr.apos[1], pz = hr.apos[2];
      flightPath(hr);
      bez(hr, u);
      hr.avel[0] = (hr.apos[0] - px) / STEP; hr.avel[1] = (hr.apos[1] - py) / STEP; hr.avel[2] = (hr.apos[2] - pz) / STEP;
      hr.inA = clamp((since - T.FLIGHT0) / ARROW.FADE_IN, 0, 1);
      const h = halfLen(hr), nx = hr.apos[0] - hr.adir[0] * h, ny = hr.apos[1] - hr.adir[1] * h, nz = hr.apos[2] - hr.adir[2] * h;
      if (since >= T.FLIGHT0) {
        hr.trail.copyWithin(3, 0, 3 * (TRAIL - 1)); hr.trail[0] = nx; hr.trail[1] = ny; hr.trail[2] = nz; hr.trailN = Math.min(TRAIL, hr.trailN + 1);
        if (hr.inA > 0.3) for (let q = 0; q < 2; q++) mote(hr, nx, ny, nz, (rand(hr) - 0.5) * 0.5 + hr.avel[0] * 0.04, (rand(hr) - 0.5) * 0.5 + 0.1, (rand(hr) - 0.5) * 0.3, 0.5 + 0.5 * rand(hr), 0.016 + 0.01 * rand(hr), L_GOLD, MOTE, 2.2, 0.4, 0.8);
      }
      part(hr);
      if (since >= T.STRIKE) strike(hr);
      return;
    }
    const go = sstep(T.GO0, T.GO1, since), was = hr.cut;
    hr.cut = go > 0 ? -ARROW.LEN / 2 - 0.05 + (ARROW.LEN + 0.1) * go : -10;
    if (go > 0 && go < 1) {
      // the dust comes off the arrow as it is drawn, from the stretch (of the model) the dissolving edge passed, within 0.02 of its line
      const R = lodgedFrame(hr, AR), pg = arrowPage(hr), from = Math.max(was, -ARROW.LEN / 2);
      for (let q = 0; q < 2; q++) {
        const a = (from + (hr.cut - from) * rand(hr)) * pg.len, b = (rand(hr) - 0.5) * 0.04 * pg.wide, c = (rand(hr) - 0.5) * 0.04 * pg.deep;
        for (let i = 0; i < 3; i++) AP[i] = LODGE[i] + R[3 * i] * a + R[3 * i + 1] * b + R[3 * i + 2] * c;
        mote(hr, AP[0], AP[1], AP[2], (rand(hr) - 0.5) * 0.3, -0.1 - 0.2 * rand(hr), (rand(hr) - 0.5) * 0.2 + 0.1, 30, 0.014 + 0.012 * rand(hr), rand(hr) < 0.3 ? L_GOLD2 : L_GOLD, DUST, 0.9, 0.7, 0.35);
      }
    }
    hr.trailA = settle(hr.trailA * Math.exp(-STEP / 0.12));
    hr.glowIn = since < T.GO1 ? toward(hr.glowIn, 1, 1 - Math.exp(-6 * STEP)) : settle(hr.glowIn * Math.exp(-STEP / 0.12));
    if (since > T.GO1 + 0.6) hr.aOn = 0;
  }
  // A place along the arrow as it lies (its middle and the way it points in m: a along it, b and c across), into out.
  const AX = new Float64Array(9);
  function along(m, a, b, c, out) {
    frameAlong(m[3], m[4], m[5], AX);
    out[0] = m[0] + AX[0] * a + AX[1] * b + AX[2] * c; out[1] = m[1] + AX[3] * a + AX[4] * b + AX[5] * c; out[2] = m[2] + AX[6] * a + AX[7] * b + AX[8] * c;
    return out;
  }
  // The turn (by rows) that takes the x axis to the way (dx, dy, dz), the shortest (as three.js's setFromUnitVectors), into R.
  function frameAlong(dx, dy, dz, R) {
    const c = dx;
    if (c < -0.999999) { R[0] = -1; R[1] = 0; R[2] = 0; R[3] = 0; R[4] = -1; R[5] = 0; R[6] = 0; R[7] = 0; R[8] = 1; return R; }
    const vx = 0, vy = -dz, vz = dy, k = 1 / (1 + c);
    R[0] = c + vx * vx * k; R[1] = -vz + vx * vy * k; R[2] = vy + vx * vz * k;
    R[3] = vz + vy * vx * k; R[4] = c + vy * vy * k; R[5] = -vx + vy * vz * k;
    R[6] = -vy + vz * vx * k; R[7] = vx + vz * vy * k; R[8] = c + vz * vz * k;
    return R;
  }
  // The threads the arrow's head passes are pushed apart: each within PART.REACH of the head, at the height it passes, is bent out of its way
  // (those it has not reached yet ahead of it, those it has passed behind it, from where each stood without the bend), so the curtain opens
  // round the head and closes behind it with a swing; the hearts it brushes spin.
  function part(hr) {
    if (hr.inA <= 0) return;
    const h = halfLen(hr), hx = hr.apos[0] + hr.adir[0] * h, hy = hr.apos[1] + hr.adir[1] * h;
    for (let c = 0; c < hr.threads; c++) {
      if (hr.show[c] <= 0) continue;
      const u = (hr.ttop[c] - hy) / hr.tlen[c];
      if (u < 0.03 || u > 1.03) continue;
      threadAt(hr, c, clamp(u, 0, 1), AQ, 0);
      const dx = AQ[0] - bendAt(hr, c, clamp(u, 0, 1)) - hx, d = Math.abs(dx);
      if (d >= PART.REACH) continue;
      const w = Math.pow(1 - d / PART.REACH, PART.SHAPE);
      hr.pt[c] = (dx >= 0 ? 1 : -1) * PART.MOST * w * hr.inA;
      hr.pu[c] = clamp(u, 0, 1);
      for (let h = hr.tfirst[c]; h < hr.tfirst[c] + hr.tcount[c]; h++) {
        const du = Math.abs(hr.u[h] - hr.pu[c]) * hr.tlen[c];
        if (du < 0.45) hr.om[h] += (rand(hr) - 0.35) * 1.5 * w * (1 - du / 0.45);
      }
    }
  }
  // The strike: the ruby jolts, a flash where the arrow went in (the first lub of the racing heart) and a ring of gold motes, a shockwave
  // through the paper, confetti; a peak heard while the arrow flew is its accent now.
  function strike(hr) {
    const t = hr.clock;
    hr.stage = LOVE;
    hr.lodged = 1; hr.trailA = 1;
    // it lodges the way it flew: its aim, in the ruby's frame as the ruby is turned now (by the turn's transpose)
    const R = hr.rubyR, a = hr.aim, pg = arrowPage(hr);
    hr.lodgeD[0] = R[0] * a[0] + R[3] * a[1] + R[6] * a[2]; hr.lodgeD[1] = R[1] * a[0] + R[4] * a[1] + R[7] * a[2]; hr.lodgeD[2] = R[2] * a[0] + R[5] * a[1] + R[8] * a[2];
    hr.vax += pg.back; hr.vaz += -hr.side * 0.9;
    lodgeOf(hr, LODGE);
    along(LODGE, pg.inAt, 0, 0, hr.entry); along(LODGE, pg.outAt, 0, 0, hr.exit);
    // (the strike is a lub; its light peaks FLASH_LATE after a lub's, so the next lub's gap is counted from there)
    hr.flashAt = t; hr.lubAt = t; hr.lastLub = t + FLASH_LATE; hr.lubs++; hr.beatPh = 0; hr.dim = 0;
    for (let q = 0; q < 30; q++) {
      const a = q / 30 * TAU + rand(hr) * 0.2, sp = 1.4 + 0.8 * rand(hr);
      mote(hr, hr.entry[0], hr.entry[1], hr.entry[2] + 0.05, Math.cos(a) * sp, Math.sin(a) * sp + 0.2, 0.3 * (rand(hr) - 0.2), 0.7 + 0.4 * rand(hr), 0.02 + 0.01 * rand(hr), rand(hr) < 0.3 ? L_GOLD2 : L_GOLD, MOTE, 3.0, 0.5, 1);
    }
    ring(hr, RHO_W, 1.1, 0.0, 0, SHOCK, 0);
    hr.shockAt = t;
    const d = hr.density, nC = Math.round(d <= 50 ? CONFETTI[0] + (CONFETTI[1] - CONFETTI[0]) * d / 50 : CONFETTI[1] + (CONFETTI[2] - CONFETTI[1]) * (d - 50) / 50);
    confettiBurst(hr, hr.entry[0], hr.entry[1], hr.entry[2] + 0.15, nC, 2.6);
    if (hr.owed) { hr.owed = 0; accent(hr); }
  }

  // ── The set piece ───────────────────────────────────────────────────────────
  // A peak (a thump): while the arrow is in the air it is owed as an accent at the strike; while the set piece is on, or until the voice has
  // been answered again for REST, an accent; any other peak looses the arrow. Says whether it loosed the arrow.
  function thump(hr, how) {
    hr.thumps++;
    if (hr.stage === FLIGHT) { hr.flightPeaks++; hr.owed = 1; return false; }
    if (hr.stage !== NONE || hr.clock < hr.restUntil) { accent(hr); return false; }
    loose(hr, how);
    return true;
  }
  // thump()'s, for a peak while the set piece is on or in its rest: a ring of gold from the window on the next lub (LUB_GAP after the last
  // at the soonest), confetti from the ruby, the hearts round it spun: at most one each ACCENT[0], ACCENT[1] in all for a set piece and its
  // rest. It never makes the set piece longer.
  function accent(hr) {
    if (hr.clock - hr.lastAccent < ACCENT[0] || hr.accentsNow >= ACCENT[1]) { hr.accentsHeld++; return; }
    hr.accents++; hr.accentsNow++; hr.lastAccent = hr.clock;
    hr.accentAt = Math.max(hr.clock, hr.lastLub + LUB_GAP);
    confettiBurst(hr, hr.rubyP[0], hr.rubyP[1], hr.rubyP[2] + 0.2, 8, 1.6);
    for (let h = 0; h < hr.hearts; h++) if (hr.rho[h] < 0.66 && hr.grow[h] > 0) hr.om[h] += (rand(hr) < 0.5 ? -1 : 1) * (2 + 2 * rand(hr));
  }
  // The page stopped drawing for a while: the heart keeps what it has; if the shatter machine started again (`reset`), that is counted.
  function heedGap(hr, reset) {
    if (reset) hr.restarts++;
  }
  // The shatter machine (helix.js) hears the peaks, by DNA's rule, as Lunar's does (see lunar.js's heedMachine): each peak it hears is
  // thump()'s; none is shown it until the mic has been on MIC_REARM since it last came on (kept for each machine); it starts again, whole,
  // if the page stopped drawing for a second while it was in pieces. `how` is handed to thump() (the canvas's shape, for the arrow's start).
  let micOpens = 0;
  const micSeen = new WeakMap();
  function micOpening() { micOpens++; }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('timbre:mic', (e) => { if (e && e.detail && e.detail.state === 'acquiring') micOpening(); });
  const micOnFor = new WeakMap();
  function heedMachine(hr, machine, ask, how) {
    ask.reconnectS = Infinity;
    const anew = micSeen.has(machine) && micSeen.get(machine) !== micOpens;
    micSeen.set(machine, micOpens);
    const was = micOnFor.get(machine), on = !ask.live ? -1 : anew || was < 0 ? 0 : (was || 0) + ask.dt;
    micOnFor.set(machine, on);
    const peak = ask.peak;
    if (on < MIC_REARM) ask.peak = 0;
    const event = machine.step(ask);
    ask.peak = peak;
    if (event === 'shatter' || event === 'jostle') thump(hr, how);
    else if (event === 'reset') {
      heedGap(hr, true);
      if (ask.live) {
        const dt = ask.dt; ask.dt = MIC_REARM; ask.peak = 0; machine.step(ask);
        ask.dt = 0; ask.peak = on < MIC_REARM ? 0 : peak; const again = machine.step(ask);
        ask.dt = dt; ask.peak = peak;
        if (again === 'shatter') { thump(hr, how); return again; }
      }
    }
    return event;
  }
  // One step of the set piece: the voice is not answered through it, and eased back in over a second at its end; the stages; from GOLDEN
  // every heart is turned to its gold if a fill has not been sent by then (the five are sent by 3.42 s, so the heart is all gold as the last
  // passes the rim, 4.55 s after the thump); the last of the gold drains at DRAIN1 - 0.6 (or a lub's least gap after the lub before it, if
  // that is later); at SETTLE the voice is answered again, and for REST a peak is an accent.
  function setStep(hr) {
    const t = hr.clock, since = t - hr.thumpAt;
    if (hr.stage === NONE) { hr.answer = settle(follow(hr.answer, 1, 1.6, 1.6) - 1) + 1; return; }
    hr.answer = since < T.DRAIN1 ? settle(hr.answer * Math.exp(-STEP / 0.15)) : clamp((since - T.DRAIN1) / (T.SETTLE - T.DRAIN1), 0, 1);
    if (hr.stage === LOVE && since >= T.GOLDEN) hr.stage = GOLDEN;
    if (hr.stage === GOLDEN && since >= T.GO0) hr.stage = GOING;
    if (hr.stage === GOING && since >= T.DRAIN0) hr.stage = DRAINING;
    if (hr.stage >= GOLDEN && hr.fillK < 5) { hr.fillK = 5; for (let h = 0; h < hr.hearts; h++) hr.R[h] = Math.max(hr.R[h], Math.PI); }
    if (hr.stage === DRAINING && since >= T.DRAIN1 - 0.6 && hr.drainK < 4 && hr.drainDue === Infinity) hr.drainDue = Math.max(t, hr.lastLub + LUB_GAP);
    if (hr.stage === DRAINING && since >= T.DRAIN1) { hr.stage = SETTLING; for (let h = 0; h < hr.hearts; h++) if (hr.R[h] > 0 && hr.R[h] < TAU) hr.R[h] = TAU; }
    if (hr.stage === SETTLING && since >= T.SETTLE) {
      hr.stage = NONE; hr.restUntil = t + REST; hr.answer = 1; hr.resumes++; hr.drainDue = Infinity;
      for (let h = 0; h < hr.hearts; h++) if (hr.R[h] >= TAU - 1e-6) { hr.R[h] -= TAU; hr.th[h] -= TAU; }
    }
  }

  // ── Motes and dust ──────────────────────────────────────────────────────────
  const L_GOLD = lin([217, 168, 70]), L_GOLD2 = lin([238, 200, 110]), L_KNOT = lin([201, 154, 58]), L_CRIMSON = lin([179, 23, 46]), L_BLUSH = lin([233, 138, 163]);
  // A mote: where, its speed, how long it lasts, its radius, colour (linear), kind, drag, fall, and how hot its middle is.
  function mote(hr, x, y, z, vx, vy, vz, life, r, col, kind, drag, grav, heat) {
    if (hr.motes >= SPOOL) { hr.dropped++; return; }
    const i = hr.motes++, o = 3 * i;
    hr.mKind[i] = kind; hr.mAge[i] = 0; hr.mLife[i] = life; hr.mDrag[i] = drag; hr.mGrav[i] = grav; hr.mR[i] = r; hr.mHeat[i] = heat;
    hr.mPos[o] = x; hr.mPos[o + 1] = y; hr.mPos[o + 2] = z; hr.mVel[o] = vx; hr.mVel[o + 1] = vy; hr.mVel[o + 2] = vz;
    hr.mCol[o] = col[0]; hr.mCol[o + 1] = col[1]; hr.mCol[o + 2] = col[2];
  }
  // One step of the motes: each drifts against its drag and falls; the dead (and dust past the foot band) are let go, the living kept in
  // order at the front.
  function moteStep(hr) {
    footView(hr, orbitAt(hr.clock, hr.drift));
    let w = 0;
    for (let i = 0; i < hr.motes; i++) {
      const o = 3 * i, kind = hr.mKind[i], age = (hr.mAge[i] += STEP);
      if (age >= hr.mLife[i] || (kind === DUST && footShare(hr.mPos[o], hr.mPos[o + 1], hr.mPos[o + 2]) <= 0)) continue;
      const k = hr.mDrag[i] || 1, e = Math.exp(-k * STEP), m = (1 - e) / k, ty = -1.6 * hr.mGrav[i] / k;
      let v = hr.mVel[o]; hr.mPos[o] += v * m; hr.mVel[o] = v * e;
      v = hr.mVel[o + 1]; hr.mPos[o + 1] += ty * STEP + (v - ty) * m; hr.mVel[o + 1] = ty + (v - ty) * e;
      v = hr.mVel[o + 2]; hr.mPos[o + 2] += v * m; hr.mVel[o + 2] = v * e;
      if (w !== i) {
        const p = 3 * w;
        hr.mKind[w] = kind; hr.mAge[w] = age; hr.mLife[w] = hr.mLife[i]; hr.mDrag[w] = hr.mDrag[i]; hr.mGrav[w] = hr.mGrav[i]; hr.mR[w] = hr.mR[i]; hr.mHeat[w] = hr.mHeat[i];
        for (let q = 0; q < 3; q++) { hr.mPos[p + q] = hr.mPos[o + q]; hr.mVel[p + q] = hr.mVel[o + q]; hr.mCol[p + q] = hr.mCol[o + q]; }
      }
      w++;
    }
    for (let i = w; i < hr.motes; i++) hr.mKind[i] = DEAD;
    hr.motes = w;
  }

  // The camera's place and turn for the foot band (the page's frame, the canvas's shape as last stepped, the drift `orbit`; no Scene
  // placement), into FV.
  const FV = new Float64Array(7);
  function footView(hr, orbit) {
    const F = frameFor(hr.small), d = Math.max(F.height / 2, F.width / 2 / hr.aspect) / TAN_V, c = FRAME.center;
    FV[3] = Math.sin(orbit); FV[4] = Math.cos(orbit); FV[5] = Math.cos(PITCH * RAD); FV[6] = Math.sin(PITCH * RAD);
    FV[0] = c[0] + d * FV[3] * FV[5]; FV[1] = c[1] + d * FV[6]; FV[2] = c[2] + d * FV[4] * FV[5];
    return FV;
  }
  // How much of a piece at (x, y, z) the foot band leaves (1 above it, 0 below it), by how far up the picture it is drawn (project()'s v),
  // in the view footView() last set.
  function footShare(x, y, z) {
    const vx = x - FV[0], vy = y - FV[1], vz = z - FV[2], so = FV[3], co = FV[4], ct = FV[5], st = FV[6];
    const depth = -(vx * so * ct + vy * st + vz * co * ct);
    return sstep(FOOT[1], FOOT[0], (-vx * so * st + vy * ct - vz * co * st) / depth / TAN_V);
  }

  // ── Confetti hearts ─────────────────────────────────────────────────────────
  // A burst of confetti hearts (crimson, blush, gold) from (x, y, z): on the small page fewer, larger pieces thrown wider, so they never
  // clump into a red blot under the ruby.
  function confettiBurst(hr, x, y, z, count, power) {
    const big = hr.small ? 1.6 : 1;
    if (hr.small) { count = Math.ceil(count * 0.45); power *= 1.4; }
    for (let q = 0; q < count; q++) {
      if (hr.confetti >= CPOOL) { hr.confettiDropped++; return; }
      const i = hr.confetti++, o = 3 * i;
      const th = rand(hr) * TAU, up = 0.25 + 0.75 * rand(hr), sp = power * (0.35 + 0.65 * rand(hr));
      hr.cPos[o] = x + (rand(hr) - 0.5) * 0.2; hr.cPos[o + 1] = y + (rand(hr) - 0.5) * 0.2; hr.cPos[o + 2] = z + (rand(hr) - 0.5) * 0.2;
      hr.cVel[o] = Math.cos(th) * sp * (1 - up * 0.4); hr.cVel[o + 1] = up * sp * 0.85; hr.cVel[o + 2] = Math.sin(th) * sp * 0.45 + 0.9;
      const ax = rand(hr) - 0.5, ay = rand(hr) - 0.5, az = rand(hr) - 0.5, al = Math.hypot(ax, ay, az) || 1;
      hr.cAxis[o] = ax / al; hr.cAxis[o + 1] = ay / al; hr.cAxis[o + 2] = az / al; hr.cAng[i] = rand(hr) * TAU; hr.cSpin[i] = (3 + 5 * rand(hr)) * (rand(hr) < 0.5 ? -1 : 1);
      hr.cAge[i] = 0; hr.cLife[i] = 30; hr.cSize[i] = (0.1 + 0.04 * rand(hr)) * big;
      const r = rand(hr); hr.cKind[i] = r < 0.5 ? 0 : r < 0.75 ? 1 : 2; hr.cPh[i] = rand(hr) * TAU;
    }
  }
  // One step of the confetti: a drag toward a slow fall, rocking side to side as paper does, tumbling; gone at the foot. The last piece fills
  // a gone one's place.
  function confettiStep(hr) {
    const t = hr.clock;
    footView(hr, orbitAt(t, hr.drift));
    for (let i = hr.confetti - 1; i >= 0; i--) {
      const o = 3 * i, age = (hr.cAge[i] += STEP);
      if (age >= hr.cLife[i] || footShare(hr.cPos[o], hr.cPos[o + 1], hr.cPos[o + 2]) <= 0) {
        const last = --hr.confetti;
        if (i !== last) {
          const p = 3 * last;
          for (let q = 0; q < 3; q++) { hr.cPos[o + q] = hr.cPos[p + q]; hr.cVel[o + q] = hr.cVel[p + q]; hr.cAxis[o + q] = hr.cAxis[p + q]; }
          hr.cAng[i] = hr.cAng[last]; hr.cSpin[i] = hr.cSpin[last]; hr.cAge[i] = hr.cAge[last]; hr.cLife[i] = hr.cLife[last]; hr.cSize[i] = hr.cSize[last]; hr.cKind[i] = hr.cKind[last]; hr.cPh[i] = hr.cPh[last];
        }
        continue;
      }
      const k = 2.4, e = Math.exp(-k * STEP), m = (1 - e) / k, ph = hr.cPh[i];
      const rock = Math.sin(t * 3.1 + ph), tx = 0.45 * rock, ty = -0.55 * (0.75 + 0.5 * Math.abs(Math.cos(t * 3.1 + ph))), tz = 0.15 * Math.cos(t * 2.3 + ph);
      let v = hr.cVel[o]; hr.cPos[o] += tx * STEP + (v - tx) * m; hr.cVel[o] = tx + (v - tx) * e;
      v = hr.cVel[o + 1]; hr.cPos[o + 1] += ty * STEP + (v - ty) * m; hr.cVel[o + 1] = ty + (v - ty) * e;
      v = hr.cVel[o + 2]; hr.cPos[o + 2] += tz * STEP + (v - tz) * m; hr.cVel[o + 2] = tz + (v - tz) * e;
      hr.cAng[i] += hr.cSpin[i] * STEP * (0.6 + 0.4 * Math.abs(rock));
    }
  }

  // ── The step ────────────────────────────────────────────────────────────────
  // One step. `how`: mic, idle (whether the mic is on, and Idle animation), level, flame and slow (the kit's), beat (a syllable this step),
  // bands (each run's loudness, 0 to 1), treble (the sampler's), pitch (pitchAbove's, -1 with none), told (whether the kit's pitchOf hears
  // enough to tell a pitch), clear (the kit's clearOf of the log bands, 0 with none), aspect (the canvas's shape) and the settings: density
  // (Heart density), pulse (Pulse strength's share), drift (Camera drift's).
  function stepHeart(hr, how) {
    hr.clock += STEP; hr.n++;
    hr.aspect = how.aspect > 0 ? how.aspect : ASPECTS[0];
    voiceStep(hr, how);
    hear(hr, how);
    looks(hr, how);
    levels(hr, how);
    setStep(hr);
    beatStep(hr, how);
    ringStep(hr);
    columnStep(hr, how);
    heartStep(hr, how);
    how.beat = false;
    threadStep(hr);
    rubyStep(hr);
    arrowStep(hr);
    moteStep(hr);
    confettiStep(hr);
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most (what is left of a longer frame is let go).
  function advance(hr, dt, how) {
    hr.left += dt;
    let n = 0;
    while (hr.left >= STEP / 2 && n < STEPS_MAX) { stepHeart(hr, how); hr.left -= STEP; n++; }
    if (hr.left >= STEP / 2) hr.left = 0;
    return n;
  }
  // The heart as the scene starts: the threads have been swaying in the room's air for a while.
  function warmUp(hr) {
    const how = { mic: false, idle: false, level: 0, flame: 0, slow: 0, beat: false, bands: SILENT, treble: 0, pitch: -1, clear: 0, aspect: ASPECTS[0], density: hr.density, pulse: hr.pulse, drift: hr.drift };
    for (let i = 0; i < 240; i++) { hr.clock += STEP; threadStep(hr); }
    hr.clock = 0;
    rubyFrame(hr, 0);
    return how;
  }
  const SILENT = new Float64Array(VOICES);

  // ── What is drawn ───────────────────────────────────────────────────────────
  const THREAD_W = 0.0065;                  // a thread's half-width (never under a pixel)
  const KNOT_R = [0.021, 0.045];            // a thread's knot at its foot, on the 1920 page and the small one
  const HALOS = 6;
  // The arrays and numbers dress() fills: each paper heart's matrix (by columns, as three.js keeps them), and its face's colour and what
  // is fixed about it (sent again only when laid out again); the threads' tops, modes and the rest; the motes (the knots first); the halos;
  // the rings; the ruby's matrix, its light and its glass; the arrow's matrix and how far it has dissolved; its streak; the confetti.
  function createSheet() {
    return {
      paperM: new Float32Array(16 * MAXH), paperF: new Float32Array(3 * MAXH), paperI: new Float32Array(4 * MAXH), paperN: 0, laid: -1,
      tTop: new Float32Array(4 * MAXT), tMode: new Float32Array(4 * MAXT), tMisc: new Float32Array(4 * MAXT), tN: 0,
      iA: new Float32Array(4 * (SPOOL + MAXT)), iB: new Float32Array(4 * (SPOOL + MAXT)), iC: new Float32Array(4 * (SPOOL + MAXT)), iD: new Float32Array(4 * (SPOOL + MAXT)), top: 0,
      halo: new Float32Array(4 * HALOS), haloC: new Float32Array(3 * HALOS),
      rings: new Float32Array(3 * NRING),
      rubyM: new Float32Array(16), coreP: new Float64Array(3), coreC: new Float64Array(3), glow: 0, flush: 0, rubyE: new Float64Array(3), rubyEI: 0,
      arrowM: new Float32Array(16), arrowOn: 0, cut: -10, inA: 0,
      sP: new Float32Array(3 * 2 * TRAIL), sQ: new Float32Array(3 * 2 * TRAIL), streakA: 0,
      cM: new Float32Array(16 * CPOOL), cC: new Float32Array(3 * CPOOL), cN: 0,
      orbit: 0, glint: 0, time: 0, shockR: 0, shockA: 0, nudge: 0,
    };
  }
  // A matrix as three.js keeps one (by columns) into out at o: turned by R (3x3, by rows), scaled by sx, sy, sz, moved to (px, py, pz).
  function setMatrix(out, o, R, sx, sy, sz, px, py, pz) {
    out[o] = R[0] * sx; out[o + 1] = R[3] * sx; out[o + 2] = R[6] * sx; out[o + 3] = 0;
    out[o + 4] = R[1] * sy; out[o + 5] = R[4] * sy; out[o + 6] = R[7] * sy; out[o + 7] = 0;
    out[o + 8] = R[2] * sz; out[o + 9] = R[5] * sz; out[o + 10] = R[8] * sz; out[o + 11] = 0;
    out[o + 12] = px; out[o + 13] = py; out[o + 14] = pz; out[o + 15] = 1;
    return out;
  }
  // The turn (by rows) that stands a heart along its thread's way up (tx, ty, tz, a unit), the shortest, then turns it th about the thread.
  function heartTurn(tx, ty, tz, th, R) {
    const k = 1 / (1 + ty), c = Math.cos(th), s = Math.sin(th);
    const a0 = 1 - tx * tx * k, a1 = tx, a2 = -tx * tz * k, b0 = -tx, b1 = ty, b2 = -tz, c0 = -tx * tz * k, c1 = tz, c2 = 1 - tz * tz * k;
    R[0] = a0 * c - a2 * s; R[1] = a1; R[2] = a0 * s + a2 * c;
    R[3] = b0 * c - b2 * s; R[4] = b1; R[5] = b0 * s + b2 * c;
    R[6] = c0 * c - c2 * s; R[7] = c1; R[8] = c0 * s + c2 * c;
    return R;
  }
  const RM = new Float64Array(9), RA = new Float64Array(9), DP = new Float64Array(3), TP = new Float64Array(3), ENS = new Float64Array(3), EXS = new Float64Array(3);
  const L_INNER = lin([255, 74, 58]), L_ROSEGOLD = lin([255, 180, 122]);
  // What the heart looks like now, into out: every number three.js is handed.
  function dress(out, hr) {
    const t = hr.clock, nH = hr.hearts, nT = hr.threads;
    out.orbit = orbitAt(t + hr.left, hr.drift); out.glint = hr.sparkle; out.time = t % 1000;
    footView(hr, out.orbit);
    // the rings, for the paper's shader: the shockwave pushes, the others warm
    for (let i = 0; i < NRING; i++) { const on = hr.rOn[i] && hr.rKind[i] !== SHOCK; out.rings[3 * i] = on ? hr.rR[i] : -1; out.rings[3 * i + 1] = on ? hr.rA[i] : 0; out.rings[3 * i + 2] = hr.rG[i]; }
    // each heart on its thread, turned, nudged out by its own rings (Pulse strength over 50) and the shockwave
    const nudgeK = RING.PUSH * sstep(0.5, 1, hr.pulse), shock = t - hr.shockAt;
    const shockR = RHO_W + (1.1 - RHO_W) * clamp(shock / 0.55, 0, 1), shockA = shock < 0.9 ? 0.07 * (1 - sstep(0.4, 0.9, shock)) : 0;
    const sizeK = hr.sizeK;
    out.paperN = nH; out.nudge = nudgeK; out.shockR = shockR; out.shockA = shockA;
    for (let h = 0; h < nH; h++) {
      const c = hr.ht[h], g = ease(hr.grow[h]);
      threadAt(hr, c, hr.u[h], DP, 0); threadSlope(hr, c, hr.u[h], TP, 0);
      let push = 0;
      for (let i = 0; i < NRING; i++) if (hr.rOn[i] && hr.rKind[i] === OWN) { const d = (hr.rho[h] - hr.rR[i]) / 0.07; push += nudgeK * hr.rA[i] * Math.exp(-d * d); }
      if (shockA > 0) { const d = (hr.rho[h] - shockR) / 0.08; push += shockA * Math.exp(-d * d); }
      const dx = hr.hx[h] - CORE[0], dy = hr.hy[h] - CORE[1], dl = Math.hypot(dx, dy) || 1;
      const tl = Math.hypot(TP[0], TP[1], TP[2]) || 1;
      heartTurn(-TP[0] / tl, -TP[1] / tl, -TP[2] / tl, hr.th[h], RM);
      const sz = hr.hsize[h] * sizeK * g;
      setMatrix(out.paperM, 16 * h, RM, sz, sz, sz, DP[0] + push * dx / dl, DP[1] + push * dy / dl, DP[2]);
    }
    if (out.laid !== hr.laid) {
      out.laid = hr.laid;
      for (let h = 0; h < nH; h++) { const f = FACE_L[hr.face[h]]; out.paperF[3 * h] = f[0]; out.paperF[3 * h + 1] = f[1]; out.paperF[3 * h + 2] = f[2]; out.paperI[4 * h] = hr.hseed[h]; out.paperI[4 * h + 1] = hr.rho[h]; out.paperI[4 * h + 2] = hr.rim[h]; out.paperI[4 * h + 3] = 0; }
    }
    // the threads
    out.tN = nT;
    for (let c = 0; c < nT; c++) {
      const sh = hr.sh[c] * Math.sin(TAU * 9 * t + hr.shPh[c]), o = 4 * c;
      out.tTop[o] = hr.tx[c]; out.tTop[o + 1] = hr.ttop[c]; out.tTop[o + 2] = hr.tz[c]; out.tTop[o + 3] = hr.tlen[c];
      out.tMode[o] = hr.m1x[c]; out.tMode[o + 1] = sh; out.tMode[o + 2] = hr.m1z[c]; out.tMode[o + 3] = 0;   // the bow across a thread is the twang's shiver; none in depth
      out.tMisc[o] = hr.lean; out.tMisc[o + 1] = ease(hr.show[c]) * 0.9; out.tMisc[o + 2] = hr.pa[c]; out.tMisc[o + 3] = hr.pu[c];
    }
    // the knots (solid gold dots at each thread's foot, no glow), then the motes and the dust
    let n = 0;
    const knot = KNOT_R[hr.small];
    for (let c = 0; c < nT; c++) {
      if (hr.show[c] <= 0.01) continue;
      threadAt(hr, c, 1, DP, 0);
      const a = 4 * n++;
      out.iA[a] = DP[0]; out.iA[a + 1] = DP[1]; out.iA[a + 2] = DP[2]; out.iA[a + 3] = knot * ease(hr.show[c]);
      out.iB[a] = 0; out.iB[a + 1] = 0; out.iB[a + 2] = 0; out.iB[a + 3] = 1;
      out.iC[a] = L_KNOT[0]; out.iC[a + 1] = L_KNOT[1]; out.iC[a + 2] = L_KNOT[2]; out.iC[a + 3] = 0;
      out.iD[a] = 0; out.iD[a + 1] = 0; out.iD[a + 2] = 1; out.iD[a + 3] = 0;
    }
    for (let i = 0; i < hr.motes; i++) {
      const o = 3 * i, a = 4 * n++, kind = hr.mKind[i], age = hr.mAge[i], tt = age / hr.mLife[i];
      let b, r = hr.mR[i];
      if (kind === DUST) { b = Math.min(1, age / 0.1) * footShare(hr.mPos[o], hr.mPos[o + 1], hr.mPos[o + 2]); r *= 0.5 + 0.5 * b; }
      else { b = (1 - sstep(0.45, 1, tt)) * Math.min(1, age / 0.03); r *= 0.55 + 0.45 * b; }
      out.iA[a] = hr.mPos[o]; out.iA[a + 1] = hr.mPos[o + 1]; out.iA[a + 2] = hr.mPos[o + 2]; out.iA[a + 3] = r;
      out.iB[a] = hr.mVel[o]; out.iB[a + 1] = hr.mVel[o + 1]; out.iB[a + 2] = hr.mVel[o + 2]; out.iB[a + 3] = Math.min(1, b);
      out.iC[a] = hr.mCol[o]; out.iC[a + 1] = hr.mCol[o + 1]; out.iC[a + 2] = hr.mCol[o + 2]; out.iC[a + 3] = (kind === DUST ? 0.18 : 0.8) * b;
      out.iD[a] = hr.mHeat[i] * b; out.iD[a + 1] = kind === MOTE ? 0.03 : 0.01; out.iD[a + 2] = kind === DUST ? 3.2 : 3.6; out.iD[a + 3] = 0;
    }
    if (n === 0) { out.iB[3] = 0; out.iC[3] = 0; }
    out.top = n;
    // the ruby and its light: its glass keeps its own deep colour, only its inner light warms toward rose-gold
    const RB = hr.rubyR, sc = hr.scale * (1 + hr.swell);
    setMatrix(out.rubyM, 0, RB, sc, sc, sc * 0.44, hr.rubyP[0], hr.rubyP[1], hr.rubyP[2]);
    out.coreP[0] = hr.rubyP[0]; out.coreP[1] = hr.rubyP[1]; out.coreP[2] = hr.rubyP[2];
    const fl = hr.flush;
    for (let q = 0; q < 3; q++) out.coreC[q] = L_INNER[q] + (L_ROSEGOLD[q] - L_INNER[q]) * fl;
    out.glow = hr.glow; out.flush = fl;
    out.rubyE[0] = L_INNER[0]; out.rubyE[1] = L_INNER[1] + (0.2 - L_INNER[1]) * fl * 0.6; out.rubyE[2] = L_INNER[2] + (0.07 - L_INNER[2]) * fl * 0.6;
    out.rubyEI = Math.min(0.75, 0.1 + 0.45 * hr.glow);
    // the halos: the core's glow (behind the ruby, so the glass stays a ruby in front of its own light), the strike's flash, the glows where
    // the arrow went in and came out (worked out here as the ruby turns it, so dressing leaves the heart as it was), the arrow's own in flight
    const cc = out.coreC, hs = (i, x, y, z, size, r, g, b, k) => { const o = 4 * i, p = 3 * i; out.halo[o] = x; out.halo[o + 1] = y; out.halo[o + 2] = z; out.halo[o + 3] = k > 0.003 ? size : 0; out.haloC[p] = r * k; out.haloC[p + 1] = g * k; out.haloC[p + 2] = b * k; };
    hs(0, hr.rubyP[0], hr.rubyP[1], hr.rubyP[2] - 0.35, (hr.small ? 1.4 : 1.2) * (1 + 0.5 * hr.glow), cc[0], cc[1] * 1.2 + 0.02, cc[2] * 1.2 + 0.01, 0.4 * hr.glow);
    const lodged = hr.aOn && hr.lodged, pg = arrowPage(hr), EN = lodged ? along(lodgeOf(hr, LODGE), pg.inAt - 0.02, 0, 0, ENS) : hr.entry, EX = lodged ? along(LODGE, pg.outAt + 0.02, 0, 0, EXS) : hr.exit;
    const fa = t - hr.flashAt;
    hs(1, EN[0], EN[1], EN[2] + 0.3, 0.45 + 0.6 * clamp(fa / 0.25, 0, 1), 1.0, 0.8, 0.5, fa >= 0 && fa < 0.45 ? 0.8 * Math.pow(1 - fa / 0.45, 1.5) : 0);
    hs(2, EN[0], EN[1], EN[2] + 0.12, 0.28, 1.0, 0.7, 0.4, lodged ? 0.5 * hr.glowIn : 0);
    hs(3, EX[0], EX[1], EX[2] + 0.12, 0.24, 1.0, 0.7, 0.4, lodged ? 0.4 * hr.glowIn : 0);
    hs(4, hr.apos[0], hr.apos[1], hr.apos[2], 0.35, 1.0, 0.8, 0.45, hr.aOn && !hr.lodged ? 0.35 * hr.inA : 0);
    hs(5, 0, 0, 0, 0, 0, 0, 0, 0);
    // the arrow: in flight along its way, lodged as the ruby turns; drawn as long, wide and deep as its page has it (ARROW_PAGE); hidden (all of
    // it dissolved) when not loosed
    out.arrowOn = hr.aOn;
    if (hr.aOn) {
      if (hr.lodged) lodgedFrame(hr, RM);
      else { frameAlong(hr.adir[0], hr.adir[1], hr.adir[2], RM); LODGE[0] = hr.apos[0]; LODGE[1] = hr.apos[1]; LODGE[2] = hr.apos[2]; }
      setMatrix(out.arrowM, 0, RM, pg.len, pg.wide, pg.deep, LODGE[0], LODGE[1], LODGE[2]);
      out.cut = hr.cut; out.inA = hr.lodged ? 1 : hr.inA;
    } else { out.cut = -10; out.inA = 0; }
    // the streak, from the nock back along the trail
    const tr = hr.trail, m = hr.trailN;
    for (let i = 0; i < TRAIL; i++) {
      const j = Math.min(i, Math.max(0, m - 1)), jn = Math.min(i + 1, Math.max(0, m - 1));
      let px = tr[3 * j], py = m ? tr[3 * j + 1] : -50, pz = tr[3 * j + 2], qx, qy, qz;
      if (i + 1 < m) { qx = tr[3 * jn]; qy = tr[3 * jn + 1]; qz = tr[3 * jn + 2]; }
      else { const jp = Math.max(0, i - 1 < m ? i - 1 : m - 2); qx = 2 * px - tr[3 * jp]; qy = 2 * py - (m ? tr[3 * jp + 1] : -50); qz = 2 * pz - tr[3 * jp + 2]; }
      for (let s = 0; s < 2; s++) { const o = 6 * i + 3 * s; out.sP[o] = px; out.sP[o + 1] = py; out.sP[o + 2] = pz; out.sQ[o] = qx; out.sQ[o + 1] = qy; out.sQ[o + 2] = qz; }
    }
    out.streakA = hr.aOn && m > 1 ? hr.trailA * hr.inA : 0;
    // the confetti
    out.cN = hr.confetti;
    for (let i = 0; i < hr.confetti; i++) {
      const o = 3 * i, g = sstep(0, 0.08, hr.cAge[i]) * footShare(hr.cPos[o], hr.cPos[o + 1], hr.cPos[o + 2]), s = hr.cSize[i] * g;
      axisTurn(hr.cAxis[o], hr.cAxis[o + 1], hr.cAxis[o + 2], hr.cAng[i], RM);
      setMatrix(out.cM, 16 * i, RM, s, s, s, hr.cPos[o], hr.cPos[o + 1], hr.cPos[o + 2]);
      const col = hr.cKind[i] === 0 ? L_CRIMSON : hr.cKind[i] === 1 ? L_BLUSH : L_GOLD;
      out.cC[o] = col[0]; out.cC[o + 1] = col[1]; out.cC[o + 2] = col[2];
    }
    return out;
  }
  const FACE_L = FACES.map(lin);
  // a times b (3x3, by rows), into out.
  function mul3(a, b, out) {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out[3 * r + c] = a[3 * r] * b[c] + a[3 * r + 1] * b[3 + c] + a[3 * r + 2] * b[6 + c];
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

  // ── The scene's shaders ─────────────────────────────────────────────────────
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const MASKS = `
    uniform vec2 uRes;
    // Whatever the drift and Scene placement do, everything fades out over the last of the canvas itself, so nothing is cut by its edge.
    float canvasMask(vec2 fc) { vec2 s = fc / uRes, a = vec2(${glf(CANVAS_FADE[0])}, ${glf(CANVAS_FADE[2])}), b = a + vec2(${glf(CANVAS_FADE[1])}, ${glf(CANVAS_FADE[3])}), m = smoothstep(a, b, s) * (1.0 - smoothstep(1.0 - b, 1.0 - a, s)); return m.x * m.y; }`;
  // three.js's own materials, with the canvas's fade put on their opacity.
  const SOLID_FRAG = ['#include <common>', '#include <common>\n' + MASKS, '#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= canvasMask(gl_FragCoord.xy);'];
  const patch = (src, pairs) => { for (let i = 0; i < pairs.length; i += 2) src = src.replace(pairs[i], pairs[i + 1]); return src; };
  // The big heart's shape, how far out a place is, and the rings of warmth passing through.
  const HEART_GLSL = `
    float sdHeart(vec2 p) {
      p.x = abs(p.x);
      if (p.y + p.x > 1.0) return length(p - vec2(0.25, 0.75)) - 0.35355339;
      vec2 a = p - vec2(0.0, 1.0), b = p - vec2(0.5 * max(p.x + p.y, 0.0));
      return sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y);
    }
    uniform float uK; uniform vec2 uCoreU;
    float rhoOf(vec2 w) {
      vec2 d = vec2(w.x / uK, w.y / uK + ${HMID.toFixed(4)}) - uCoreU;
      float lo = 0.0, hi = 3.0;
      for (int i = 0; i < 10; i++) { float s = 0.5 * (lo + hi); if (sdHeart(uCoreU + d / s) < 0.0) hi = s; else lo = s; }
      return 0.5 * (lo + hi);
    }
    float hash12(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
    uniform vec3 uRings[${NRING}];
    float ringsAt(float rho, out float gold) {
      float w = 0.0; gold = 0.0;
      for (int i = 0; i < ${NRING}; i++) { float d = (rho - uRings[i].x) / ${RING.W.toFixed(3)}; float b = exp(-d * d) * uRings[i].y; w += b; gold += b * uRings[i].z; }
      return w;
    }`;
  // The paper hearts: crimson paper on the face, gold foil on the back, creased, deckled; the core's light through the paper; the rings.
  const PAPER_VERT = `
    attribute float aSide; attribute vec2 aLocal;
    attribute vec3 iFace; attribute vec4 iInfo;
    varying vec3 vN, vW, vF; varying vec2 vL; varying float vS; varying vec4 vI;
    void main() {
      mat4 m = modelMatrix * instanceMatrix;
      vec4 w = m * vec4(position, 1.0);
      vW = w.xyz; vN = normalize(mat3(m) * normal); vL = aLocal; vS = aSide; vF = iFace; vI = iInfo;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const PAPER_FRAG = `
    ${MASKS}
    ${HEART_GLSL}
    uniform vec3 uKeyDir, uKeyC, uRimC, uAmb, uCorePos, uCoreC, uGold, uGoldDk, uRingC;
    uniform float uCoreI, uTime, uGlint;
    varying vec3 vN, vW, vF; varying vec2 vL; varying float vS; varying vec4 vI;
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
      float sd = sdHeart(vL);
      float fib = vnoise(vL * vec2(40.0, 13.0) + vI.x * 31.0) * 0.6 + vnoise(vL * 95.0 + vI.x * 7.0) * 0.4;
      float rag = vnoise(vL * 24.0 + vI.x * 13.0);
      if (abs(vS) > 0.5 && sd > -0.02 * rag) discard;                   // the deckle: a torn edge
      float deck = 1.0 - smoothstep(0.0, 0.07, -sd - 0.025 * rag);      // 1 at the edge
      float gold, rho = rhoOf(vW.xy), warm = clamp(ringsAt(rho, gold), 0.0, 1.2);
      vec3 Lc = uCorePos - vW; float dc = length(Lc); Lc /= max(dc, 1e-4);
      float near = uCoreI / (1.0 + dc * dc * 2.4);
      float dk = max(dot(N, uKeyDir), 0.0);
      vec3 col;
      if (vS > -0.5) {
        vec3 alb = vF * (0.88 + 0.24 * fib);
        alb = mix(alb, alb * 0.55, deck);
        if (vS < 0.5) alb = vF * 0.45;                                   // the cut edge
        float through = near * (0.55 + 0.45 * max(dot(N, Lc), 0.0));
        col = alb * (uKeyC * dk + uAmb) + alb * uCoreC * through * 1.2;
        col += uRimC * pow(1.0 - abs(dot(N, V)), 3.0) * 0.5 * vF.r;     // a rim of light on the turning paper (not on the deckle, which stays dark)
      } else {
        vec3 Nb = normalize(N + 0.16 * vec3(vnoise(vL * 26.0 + 3.0 + vI.x) - 0.5, vnoise(vL * 26.0 + 9.0 + vI.x) - 0.5, 0.0));
        vec3 R = reflect(-V, Nb);
        float env = 0.1 + 0.5 * smoothstep(-0.4, 0.9, R.y) + 0.3 * smoothstep(0.2, 1.0, dot(R, uKeyDir));
        float spec = pow(max(dot(R, uKeyDir), 0.0), 36.0) * 1.2 + pow(max(dot(R, Lc), 0.0), 16.0) * near * 2.5;
        vec3 g = mix(uGold, uGoldDk, deck * 0.9);
        col = g * (env * 1.12 + dk * 0.34) + g * spec + g * uCoreC * near * 0.5;
        float cell = hash12(floor(vL * 7.0) + vI.x * 13.0 + floor(uTime * 5.0));
        col += uGold * 1.6 * step(1.0 - 0.25 * uGlint, cell) * (1.0 - deck);
      }
      // a ring of warmth passing through the paper: the paper itself warmer and lighter (rose-gold on a gold ring)
      col = mix(col, col * 1.6 + uRingC * 0.06, clamp(warm, 0.0, 1.0));
      col = mix(col, uGold * 1.1, clamp(gold, 0.0, 1.0) * 0.5 * step(-0.5, vS));
      gl_FragColor = vec4(col, canvasMask(gl_FragCoord.xy));
    }`;
  // The threads: fine strips that come down out of nothing, swing from their tops, bow with the twang's shiver, lean back at their feet,
  // bend where the arrow pushed them, and fade where under a pixel.
  const THREAD_VERT = `
    attribute vec4 iTop, iMode, iMisc;
    uniform float uCH, uAspect, uWidth;
    varying float vA;
    vec3 at(float u) { float s = sin(3.14159265 * u), d = (u - iMisc.w) * iTop.w / ${glf(PART.SIGMA)};
      return iTop.xyz + vec3(iMode.x * u + iMode.y * s + iMisc.z * exp(-d * d), -iTop.w * u, iMode.z * u + iMode.w * s - iMisc.x * u * u); }
    void main() {
      float u = position.y, side = position.x;
      vec3 p = at(u), q = at(min(u + 0.02, 1.0)), r = at(max(u - 0.02, 0.0));
      p += normalize(cameraPosition - p) * 0.004;                      // a hair in front, so it shows down the hearts' creases
      mat4 pv = projectionMatrix * viewMatrix;
      vec4 cp = pv * vec4(p, 1.0), cq = pv * vec4(q, 1.0), cr = pv * vec4(r, 1.0);
      vec2 asp = vec2(uAspect, 1.0), d = (cq.xy / cq.w - cr.xy / cr.w) * asp;
      d = length(d) > 1e-6 ? normalize(d) : vec2(0.0, 1.0);
      float px = uWidth * projectionMatrix[1][1] / cp.w * uCH * 0.5;
      vec2 off = vec2(-d.y, d.x) * side * max(px, 1.0) / uCH / asp;
      gl_Position = vec4(cp.xy + off * cp.w, cp.z, cp.w);
      vA = iMisc.y * clamp(px, 0.0, 1.0) * smoothstep(0.0, ${THREAD_FADE.toFixed(2)}, u * iTop.w);
      if (iMisc.y < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const THREAD_FRAG = `
    ${MASKS}
    uniform vec3 uThreadC;
    varying float vA;
    void main() { float a = vA * canvasMask(gl_FragCoord.xy); if (a < 0.004) discard; gl_FragColor = vec4(uThreadC, a); }`;
  // Motes, dust and the knots: a streak along where each is going. MODE 0 the solid dot, 1 its glow (added light).
  const SPARK_VERT = `
    attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iD;
    uniform float uAspect, uMinR;
    varying vec2 vQ; varying vec3 vC; varying float vA, vHeat;
    void main() {
      vec3 p = iA.xyz, v = iB.xyz;
    #if MODE == 1
      float alpha = iC.w; float rw = iA.w * iD.z;
    #else
      float alpha = iB.w; float rw = iA.w;
    #endif
      if (alpha < 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      mat4 pv = projectionMatrix * viewMatrix;
      vec4 cm = pv * vec4(p, 1.0), c0 = pv * vec4(p - v * iD.y * 0.5, 1.0), c1 = pv * vec4(p + v * iD.y * 0.5, 1.0);
      vec2 asp = vec2(uAspect, 1.0), d = (c1.xy / c1.w - c0.xy / c0.w) * asp;
      float len = length(d);
      vec2 dir = len > 1e-6 ? d / len : vec2(0.0, 1.0), perp = vec2(-dir.y, dir.x);
    #if MODE == 0
      float least = uMinR;
    #else
      float least = uMinR * 2.2;
    #endif
      float r = max(rw * projectionMatrix[1][1] / max(cm.w, 0.1), least);
      float hl = 0.5 * len + r;
      vec2 off = (dir * position.x * hl + perp * position.y * r) / asp;
      gl_Position = vec4(cm.xy + off * cm.w, cm.z, cm.w);
      vQ = vec2(position.x * hl / r, position.y);
      vQ.x = sign(vQ.x) * max(abs(vQ.x) - (hl / r - 1.0), 0.0);
      vC = iC.rgb; vA = alpha; vHeat = iD.x;
    }`;
  const SPARK_FRAG = `
    ${MASKS}
    varying vec2 vQ; varying vec3 vC; varying float vA, vHeat;
    void main() {
      float d2 = dot(vQ, vQ), m = canvasMask(gl_FragCoord.xy);
      if (d2 > 1.0) discard;
    #if MODE == 0
      float d = sqrt(d2), core = exp(-d2 * 22.0);
      vec3 col = mix(vC * mix(1.0, 0.42, smoothstep(0.45, 1.0, d)), mix(vC, vec3(1.0, 0.95, 0.8), 0.6) * 2.0, clamp(vHeat * core, 0.0, 1.0));
      gl_FragColor = vec4(col, vA * (1.0 - smoothstep(0.75, 1.0, d)) * m);
    #else
      float g = vA * (0.75 * exp(-d2 * 7.0) + 0.25 * exp(-d2 * 2.4)) * (1.0 - d2);
      gl_FragColor = vec4(vC * m, g);
    #endif
    }`;
  // Halos: soft discs of added light that face the eye.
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
    void main() { float d2 = dot(vQ, vQ); if (d2 > 1.0) discard; float g = (0.65 * exp(-d2 * 8.0) + 0.35 * exp(-d2 * 2.4)) * (1.0 - d2); gl_FragColor = vec4(vC * g * canvasMask(gl_FragCoord.xy), 1.0); }`;
  // The rings' faint glow of added light, inside the heart only.
  const RINGLOW_VERT = `varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const RINGLOW_FRAG = `
    ${MASKS}
    ${HEART_GLSL}
    uniform vec3 uRingC;
    varying vec3 vW;
    void main() {
      float gold, rho = rhoOf(vW.xy), w = ringsAt(rho, gold);
      float inside = 1.0 - smoothstep(0.98, 1.06, rho);
      gl_FragColor = vec4(uRingC * w * inside * 0.1 * canvasMask(gl_FragCoord.xy), 1.0);
    }`;
  // The arrow's streak: a solid gold core line with dark edges, and a glow of added light. MODE 0 the line, 1 the glow.
  const STREAK_VERT = `
    attribute vec3 aQ; attribute float aSide, aU;
    uniform float uCH, uAspect, uW, uLeast;
    varying float vS, vU;
    void main() {
      mat4 pv = projectionMatrix * viewMatrix;
      vec4 cp = pv * vec4(position, 1.0), cq = pv * vec4(aQ, 1.0);
      vec2 asp = vec2(uAspect, 1.0), d = (cq.xy / cq.w - cp.xy / cp.w) * asp;
      d = length(d) > 1e-6 ? normalize(d) : vec2(1.0, 0.0);
      float px = uW * (1.0 - 0.5 * aU) * projectionMatrix[1][1] / cp.w * uCH * 0.5;
      vec2 off = vec2(-d.y, d.x) * aSide * max(px, uLeast) / uCH / asp;
      gl_Position = vec4(cp.xy + off * cp.w, cp.z, cp.w);
      vS = aSide; vU = aU;
    }`;
  const STREAK_FRAG = `
    ${MASKS}
    uniform vec3 uC, uDk; uniform float uA;
    varying float vS, vU;
    void main() {
      float a = uA * pow(max(1.0 - vU, 0.0), 0.8) * canvasMask(gl_FragCoord.xy);
      if (a < 0.004) discard;
    #if MODE == 0
      gl_FragColor = vec4(mix(uC, uDk, smoothstep(0.3, 0.95, abs(vS))), a * (1.0 - smoothstep(0.85, 1.0, abs(vS))));
    #else
      gl_FragColor = vec4(uC * exp(-vS * vS * 3.5) * a, 1.0);
    #endif
    }`;

  // ── The look ────────────────────────────────────────────────────────────────
  const LINGER = 0.001;                     // the kit's afterglow fades the last frames' light by this many more seconds: none lingers
  const KEY = [-0.55, 0.6, 0.58];           // the paper's light comes from above and to the left, in front
  // the paper's own light: a warm key, a dim warm fill, a cool lilac rim (lit so a face-on crimson heart's middle reads about 70 of 255 in
  // luminance over a dark page: see the spec)
  const PAPER_L = { key: [255, 236, 214], keyI: 2.2, amb: [120, 96, 104], ambI: 1.43, rim: [190, 170, 255], rimI: 0.9 };
  const GOLD_C = [201, 160, 74], GOLD_DK = [126, 94, 36], THREAD_C = [150, 54, 66], RING_C = [255, 170, 120], RUBY_C = [106, 6, 18];

  // ── The scene ───────────────────────────────────────────────────────────────
  function definition() {
    const ID = 'valentines-hearts';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const heart = createHeart(SEED);
    const sent = createSheet();
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(VOICES);
    const cutStubs = () => stubs, ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: Infinity, W: 1000, H: 1000, scale: 1, cut: cutStubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, slow: 0, beat: false, bands, treble: 0, pitch: -1, told: false, clear: 0, aspect: ASPECTS[0], density: 50, pulse: 0.5, drift: 1 };
    const frame = { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() };
    let THREE = null, HX = null, machine = null, camera = null, U = null, parts = null, lastNow = null;
    let paperMesh = null, faceAttr = null, infoAttr = null, threadGeo = null, sparkGeo = null, haloGeo = null, ruby = null, rubyMat = null, arrow = null, arrowU = null, streakGeo = null, confMesh = null, coreLight = null, confWas = 0;
    const sparkAttrs = [];
    // What the checks read. level, flame, slow, beat: the kit's this frame. clock: seconds the scene has been live. steps: steps taken this
    // frame. phase: the shatter machine's state; thumps, jostles, resets: what it has said. screen and aspect: the canvas's height and shape as
    // last drawn; framed: how many times the camera's numbers were worked out.
    const s = { level: 0, flame: 0, slow: 0, beat: false, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, resets: 0, gaps: 0, screen: 0, aspect: 0, framed: 0, pitch: -1, clear: 0, treble: 0 };

    function readSettings() {
      how.density = densityOf(knob('heartDensity', 50)); how.pulse = pulseOf(knob('pulseStrength', 50)); how.drift = driftOf(knob('cameraDrift', 50));
    }
    // three.js's own material, faded at the canvas's edge.
    function faded(m, key, more) {
      m.transparent = true;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uRes = U.uRes;
        sh.fragmentShader = patch(sh.fragmentShader, SOLID_FRAG);
        if (more) more(sh);
      };
      m.customProgramCacheKey = () => key;
      return m;
    }
    // A small cube of light for the polished things: a warm room above and to the left, a lilac glow behind on the right, nothing below.
    function envCube(k) {
      const face = (top, bot, spot) => {
        const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, top); g.addColorStop(0.55, bot); g.addColorStop(1, '#050304');
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        if (spot) { const r = x.createRadialGradient(spot[0], spot[1], 0, spot[0], spot[1], spot[2]); r.addColorStop(0, spot[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }
        return c;
      };
      const t = k.keep(new THREE.CubeTexture([
        face('#8a78a8', '#3a3048', [20, 18, 16, 'rgba(210,190,255,0.9)']),
        face('#f0caa0', '#5a3a28', [40, 20, 20, 'rgba(255,244,225,1)']),
        face('#fff4e4', '#f0d8b8', null),
        face('#2a1a16', '#140c0a', null),
        face('#c8a488', '#4a3226', [14, 14, 16, 'rgba(255,236,210,1)']),
        face('#5a4a70', '#1c1626', [50, 18, 14, 'rgba(200,180,255,0.85)']),
      ]));
      t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      return t;
    }
    // A paper heart 1 wide: two flat halves creased back from the middle (a mountain fold), a front (crimson) and a back (gold), and its cut
    // edge.
    function paperGeometry() {
      const CREASE = Math.tan(13 * RAD), TH = 0.024;
      const out = outline(14);
      const right = [[0, 0]], left = [[0, 0]];
      for (const p of out.slice(1)) { if (p[0] > 1e-6 || (Math.abs(p[0]) < 1e-6 && p[1] > 0.9)) right.push(p); }
      left.push([0, 1]);
      for (const p of out.slice(1)) if (p[0] < -1e-6) left.push(p);
      const pos = [], nor = [], side = [], loc = [];
      const X = (u) => u / HW, Y = (v) => (v - HMID) / HW;
      const zf = (x) => TH / 2 - Math.abs(x) * CREASE, zb = (x) => -TH / 2 - Math.abs(x) * CREASE;
      const face = (poly, sgn) => {
        const tris = THREE.ShapeUtils.triangulateShape(poly.map((p) => new THREE.Vector2(p[0], p[1])), []);
        const nl = Math.hypot(CREASE, 1), nx = sgn * CREASE / nl, nz = 1 / nl;
        for (const tri of tris) {
          let [a, b, c] = tri;
          const area = (poly[b][0] - poly[a][0]) * (poly[c][1] - poly[a][1]) - (poly[c][0] - poly[a][0]) * (poly[b][1] - poly[a][1]);
          if (area < 0) { const q = b; b = c; c = q; }
          for (const [ord, z, sg, sd] of [[[a, b, c], zf, 1, 1], [[a, c, b], zb, -1, -1]]) {
            for (const i of ord) { const x = X(poly[i][0]), y = Y(poly[i][1]); pos.push(x, y, z(x)); nor.push(nx * sg, 0, nz * sg); side.push(sd); loc.push(poly[i][0], poly[i][1]); }
          }
        }
      };
      face(right, 1); face(left, -1);
      for (let i = 0; i < out.length; i++) {
        const p = out[i], q = out[(i + 1) % out.length];
        const x0 = X(p[0]), y0 = Y(p[1]), x1 = X(q[0]), y1 = Y(q[1]);
        const ex = y1 - y0, ey = -(x1 - x0), el = Math.hypot(ex, ey) || 1;
        const quad = [[x0, y0, zf(x0)], [x1, y1, zf(x1)], [x1, y1, zb(x1)], [x0, y0, zf(x0)], [x1, y1, zb(x1)], [x0, y0, zb(x0)]];
        const lq = [p, q, q, p, q, p];
        quad.forEach((v, j) => { pos.push(v[0], v[1], v[2]); nor.push(ex / el, ey / el, 0); side.push(0); loc.push(lq[j][0], lq[j][1]); });
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('aLocal', new THREE.Float32BufferAttribute(loc, 2));
      return g;
    }
    // A flat heart 1 wide (the confetti).
    function flatHeart() {
      return new THREE.ShapeGeometry(new THREE.Shape(outline(10).map((p) => new THREE.Vector2(p[0] / HW, (p[1] - HMID) / HW))));
    }
    // The ruby: the outline 1 wide, inflated in a few rings to a puffed, faceted heart; aInner 1 at its heart and less toward its edge.
    function rubyGeometry() {
      const out = outline(5), RINGS = [[1, 0], [0.8, 0.62], [0.5, 0.9], [0.18, 1]];
      const pos = [], inner = [];
      const P = (p, sc, h, sgn) => [p[0] * sc / HW, (p[1] - HMID) * sc / HW, sgn * h * 0.5];
      for (const sgn of [1, -1]) {
        for (let r = 0; r < RINGS.length; r++) {
          for (let i = 0; i < out.length; i++) {
            const p = out[i], q = out[(i + 1) % out.length];
            const a = P(p, RINGS[r][0], RINGS[r][1], sgn), b = P(q, RINGS[r][0], RINGS[r][1], sgn);
            let c, d;
            if (r + 1 < RINGS.length) { c = P(q, RINGS[r + 1][0], RINGS[r + 1][1], sgn); d = P(p, RINGS[r + 1][0], RINGS[r + 1][1], sgn); } else { c = [0, 0, sgn * 0.5]; d = null; }
            const ia = 0.25 + 0.75 * (r / (RINGS.length - 1)), ib = r + 1 < RINGS.length ? 0.25 + 0.75 * ((r + 1) / (RINGS.length - 1)) : 1;
            const tri = (u, v, w, iu, iv, iw) => { if (sgn > 0) { pos.push(...u, ...v, ...w); inner.push(iu, iv, iw); } else { pos.push(...u, ...w, ...v); inner.push(iu, iw, iv); } };
            if (d) { tri(a, b, c, ia, ia, ib); tri(a, c, d, ia, ib, ib); } else tri(a, b, c, ia, ia, ib);
          }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aInner', new THREE.Float32BufferAttribute(inner, 1));
      g.computeVertexNormals();
      return g;
    }
    // The arrow along +x, its head's tip at +LEN/2: a shaft, a leaf head and collars (gold), three cream feathers tipped with crimson.
    function arrowGeometry() {
      const h = ARROW.LEN / 2, gold = lin([217, 168, 70]), dark = lin([138, 100, 32]), cream = lin([242, 228, 210]), red = lin([168, 20, 40]);
      const toX = new THREE.Matrix4().makeRotationZ(-Math.PI / 2);
      const parts0 = [], parts1 = [];
      const add = (list, g, m, c) => { if (g.index) { const ng = g.toNonIndexed(); g.dispose(); g = ng; } if (m) g.applyMatrix4(m); g.applyMatrix4(toX); list.push([g, c]); };
      add(parts0, new THREE.CylinderGeometry(0.016, 0.016, ARROW.LEN - 0.3, 10, 1, true), new THREE.Matrix4().makeTranslation(0, -0.08, 0), gold);
      const leaf = [];
      for (let i = 0; i <= 12; i++) { const t = i / 12, y = h - 0.26 + 0.26 * t; leaf.push(new THREE.Vector2(0.075 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.9) + (t < 0.05 ? 0.018 : 0), y)); }
      leaf[leaf.length - 1].x = 0;
      const head = new THREE.LatheGeometry(leaf, 8); head.applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.42));
      add(parts0, head, null, (cx) => (Math.abs(cx) > 0.066 ? dark : gold));
      add(parts0, new THREE.CylinderGeometry(0.026, 0.026, 0.05, 10), new THREE.Matrix4().makeTranslation(0, h - 0.27, 0), dark);
      add(parts0, new THREE.CylinderGeometry(0.024, 0.02, 0.07, 10), new THREE.Matrix4().makeTranslation(0, -h + 0.035, 0), dark);
      add(parts0, new THREE.CylinderGeometry(0.022, 0.022, 0.03, 10), new THREE.Matrix4().makeTranslation(0, -h + 0.38, 0), dark);
      const vane = new THREE.Shape(), fl = 0.34, fy0 = -h + 0.06;
      vane.moveTo(0.012, fy0); vane.lineTo(0.07, fy0 + 0.02); vane.quadraticCurveTo(0.082, fy0 + 0.14, 0.05, fy0 + fl * 0.8); vane.quadraticCurveTo(0.03, fy0 + fl, 0.012, fy0 + fl); vane.lineTo(0.012, fy0);
      for (let f = 0; f < 3; f++) add(parts1, new THREE.ShapeGeometry(vane, 6), new THREE.Matrix4().makeRotationY(f * TAU / 3 + 0.4), (cx, cy) => (cy < fy0 + 0.085 || Math.abs(cx) > 0.068 ? red : cream));
      const merge = (list) => {
        let total = 0; for (const [g] of list) total += g.attributes.position.count;
        const pos = new Float32Array(3 * total), col = new Float32Array(3 * total);
        let o = 0;
        for (const [g, c] of list) {
          const PA = g.attributes.position.array, cnt = g.attributes.position.count;
          pos.set(PA, 3 * o);
          for (let q = 0; q < cnt; q += 3) {
            const cx = (PA[3 * q] + PA[3 * q + 3] + PA[3 * q + 6]) / 3, cy = (PA[3 * q + 1] + PA[3 * q + 4] + PA[3 * q + 7]) / 3, cz = (PA[3 * q + 2] + PA[3 * q + 5] + PA[3 * q + 8]) / 3;
            // colours are given in the part's own frame before it was turned to +x: (y along, x across)
            const cc = typeof c === 'function' ? c(Math.hypot(cy, cz), cx) : c;
            for (let v = 0; v < 3; v++) col.set(cc, 3 * (o + q + v));
          }
          o += cnt; g.dispose();
        }
        return [pos, col, total];
      };
      const [p0, c0, n0] = merge(parts0), [p1, c1, n1] = merge(parts1);
      const pos = new Float32Array(3 * (n0 + n1)), col = new Float32Array(3 * (n0 + n1));
      pos.set(p0, 0); pos.set(p1, 3 * n0); col.set(c0, 0); col.set(c1, 3 * n0);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      g.addGroup(0, n0, 0); g.addGroup(n0, n1, 1);
      return g;
    }

    function build(k) {
      THREE = k.THREE; camera = k.camera; HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(7) });
      readSettings();
      const c3 = typeof document !== 'undefined' && document.getElementById ? document.getElementById('vizCanvas3D') : null, ch0 = c3 ? c3.clientHeight : 0;
      if (ch0 > 0) { s.screen = ch0; s.aspect = c3.clientWidth / ch0; }
      heart.small = ch0 > 0 && ch0 < SMALL_H ? 1 : 0;
      lay(heart); snapLooks(heart, how); warmUp(heart);
      const F = frameFor(heart.small); frame.width = F.width; frame.height = F.height;
      const scene = k.scene, V3 = (c, m = 1) => new THREE.Vector3(...lin(c).map((v) => v * m));
      U = {
        uRes: { value: new THREE.Vector2(1728, 624) }, uAspect: { value: 1728 / 624 }, uMinR: { value: 0.003 }, uCH: { value: 624 }, uWidth: { value: THREAD_W },
        uK: { value: K }, uCoreU: { value: new THREE.Vector2(CORE_U[0], CORE_U[1]) }, uRings: { value: Array.from({ length: NRING }, () => new THREE.Vector3(-1, 0, 0)) },
        uKeyDir: { value: new THREE.Vector3(...KEY).normalize() }, uKeyC: { value: V3(PAPER_L.key, PAPER_L.keyI) }, uRimC: { value: V3(PAPER_L.rim, PAPER_L.rimI) }, uAmb: { value: V3(PAPER_L.amb, PAPER_L.ambI) },
        uCorePos: { value: new THREE.Vector3() }, uCoreC: { value: new THREE.Vector3(...L_INNER) }, uCoreI: { value: GLOW[0] },
        uGold: { value: V3(GOLD_C) }, uGoldDk: { value: V3(GOLD_DK) }, uRingC: { value: V3(RING_C) }, uTime: { value: 0 }, uGlint: { value: 0 }, uThreadC: { value: V3(THREAD_C) },
      };
      const shader = (vertexShader, fragmentShader, extra) => k.keep(new THREE.ShaderMaterial(Object.assign({ vertexShader, fragmentShader, uniforms: U, transparent: true }, extra)));
      const quad = () => { const g = k.keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
      const dyn = (arr, w) => new THREE.InstancedBufferAttribute(arr, w).setUsage(THREE.DynamicDrawUsage);

      // Light for the solid things drawn with three's own materials (the ruby, the arrow, the confetti); the paper lights itself the same way.
      const key = new THREE.DirectionalLight(0xffecd6, 1.5); key.position.set(-5.5, 6, 5.8);
      const rim = new THREE.DirectionalLight(0xbeaaff, 1.2); rim.position.set(6, 3, -7.5);
      coreLight = new THREE.PointLight(0xff5a40, 0, 3.5, 2);
      scene.add(new THREE.HemisphereLight(0xffe0d0, 0x301820, 0.45), key, rim, coreLight);
      const env = envCube(k);

      // The paper hearts: one instanced mesh, drawn first (so the camera's numbers are worked out as it is).
      const pg = k.keep(paperGeometry());
      faceAttr = new THREE.InstancedBufferAttribute(sent.paperF, 3); infoAttr = new THREE.InstancedBufferAttribute(sent.paperI, 4);
      pg.setAttribute('iFace', faceAttr); pg.setAttribute('iInfo', infoAttr);
      paperMesh = new THREE.InstancedMesh(pg, shader(PAPER_VERT, PAPER_FRAG), MAXH);
      paperMesh.instanceMatrix = dyn(sent.paperM, 16); paperMesh.count = 0; paperMesh.renderOrder = 0;
      paperMesh.onBeforeRender = (r, sc, cam) => frameOf(cam);

      // The threads: one instanced strip.
      const SEG = 32, tp = [], ti = [];
      for (let i = 0; i <= SEG; i++) tp.push(-1, i / SEG, 0, 1, i / SEG, 0);
      for (let i = 0; i < SEG; i++) { const a = 2 * i; ti.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      threadGeo = k.keep(new THREE.InstancedBufferGeometry());
      threadGeo.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); threadGeo.setIndex(ti);
      threadGeo.setAttribute('iTop', dyn(sent.tTop, 4)); threadGeo.setAttribute('iMode', dyn(sent.tMode, 4)); threadGeo.setAttribute('iMisc', dyn(sent.tMisc, 4));
      threadGeo.instanceCount = 0;
      const threads = new THREE.Mesh(threadGeo, shader(THREAD_VERT, THREAD_FRAG, { depthWrite: false, side: THREE.DoubleSide }));
      threads.renderOrder = 2;

      // The ruby: the outline inflated and faceted, deep red glass with a warm light inside.
      const rg = k.keep(rubyGeometry());
      rubyMat = k.keep(faded(new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(...lin(RUBY_C)), roughness: 0.12, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.04, ior: 1.76, envMap: env, envMapIntensity: 1.5, emissive: new THREE.Color().setRGB(...L_INNER), emissiveIntensity: 0.2, flatShading: true }), 'valentine-ruby', (sh) => {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aInner; varying float vInner;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInner = aInner;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vInner;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vInner;');
      }));
      ruby = new THREE.Mesh(rg, rubyMat); ruby.matrixAutoUpdate = false; ruby.renderOrder = 1;

      // The arrow: a few lathe and extruded parts, one merged mesh (gold, and the feathers), dissolving from its fletching.
      arrowU = { uCut: { value: -10 }, uIn: { value: 0 } };
      const ag = k.keep(arrowGeometry());
      const dissolve = (m, key2) => faded(m, key2, (sh) => {
        sh.uniforms.uCut = arrowU.uCut; sh.uniforms.uIn = arrowU.uIn;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAx;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAx = position.x;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAx; uniform float uCut, uIn;\nfloat hashA(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
          .replace('void main() {', 'void main() {\n  if (vAx < uCut + 0.03 * hashA(floor(gl_FragCoord.xy))) discard;\n  if (hashA(floor(gl_FragCoord.xy) + 0.5) >= uIn) discard;');
      });
      const arrowMats = [
        k.keep(dissolve(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.3, envMap: env, envMapIntensity: 1.2, emissive: new THREE.Color().setRGB(...lin([217, 168, 70]).map((v) => v * 0.12)) }), 'valentine-arrow-gold')),
        k.keep(dissolve(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.75, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.4 }), 'valentine-arrow-vane')),
      ];
      arrow = new THREE.Mesh(ag, arrowMats); arrow.matrixAutoUpdate = false; arrow.renderOrder = 3;

      // The streak: one strip drawn twice.
      streakGeo = k.keep(new THREE.BufferGeometry());
      const ss = new Float32Array(2 * TRAIL), su = new Float32Array(2 * TRAIL), sidx = [];
      for (let i = 0; i < TRAIL; i++) { ss[2 * i] = -1; ss[2 * i + 1] = 1; su[2 * i] = su[2 * i + 1] = i / (TRAIL - 1); }
      for (let i = 0; i < TRAIL - 1; i++) { const a = 2 * i; sidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      streakGeo.setAttribute('position', new THREE.BufferAttribute(sent.sP, 3).setUsage(THREE.DynamicDrawUsage));
      streakGeo.setAttribute('aQ', new THREE.BufferAttribute(sent.sQ, 3).setUsage(THREE.DynamicDrawUsage));
      streakGeo.setAttribute('aSide', new THREE.BufferAttribute(ss, 1)); streakGeo.setAttribute('aU', new THREE.BufferAttribute(su, 1));
      streakGeo.setIndex(sidx);
      const streakA = { value: 0 }, SU = (w, least) => Object.assign({}, U, { uW: { value: w }, uLeast: { value: least }, uA: streakA, uC: { value: V3([217, 168, 70]) }, uDk: { value: V3([138, 100, 32]) } });
      const streakSolid = new THREE.Mesh(streakGeo, k.keep(new THREE.ShaderMaterial({ vertexShader: STREAK_VERT, fragmentShader: STREAK_FRAG, uniforms: SU(0.024, 1.6), defines: { MODE: 0 }, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
      const streakGlow = new THREE.Mesh(streakGeo, k.addLight(k.keep(new THREE.ShaderMaterial({ vertexShader: STREAK_VERT, fragmentShader: STREAK_FRAG, uniforms: SU(0.16, 7), defines: { MODE: 1 }, side: THREE.DoubleSide }))));
      streakSolid.renderOrder = 4; streakGlow.renderOrder = 7; streakSolid.userData.a = streakA;

      // Confetti hearts: one instanced mesh, each its own colour.
      confMesh = new THREE.InstancedMesh(k.keep(flatHeart()), k.keep(faded(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.55, metalness: 0.1, envMap: env, envMapIntensity: 0.6, emissive: new THREE.Color(0.06, 0.03, 0.025) }), 'valentine-confetti')), CPOOL);
      confMesh.instanceMatrix = dyn(sent.cM, 16); confMesh.instanceColor = dyn(sent.cC, 3); confMesh.count = 0; confMesh.renderOrder = 5;

      // Motes, dust and the knots: one quad, instanced, drawn twice.
      sparkGeo = quad();
      for (const name of ['iA', 'iB', 'iC', 'iD']) { const a = dyn(sent[name], 4); sparkGeo.setAttribute(name, a); sparkAttrs.push(a); }
      sparkGeo.instanceCount = 1;
      const sparkGlow = new THREE.Mesh(sparkGeo, k.addLight(shader(SPARK_VERT, SPARK_FRAG, { defines: { MODE: 1 } })));
      const sparkSolid = new THREE.Mesh(sparkGeo, shader(SPARK_VERT, SPARK_FRAG, { defines: { MODE: 0 }, depthWrite: false }));
      sparkGlow.renderOrder = 8; sparkSolid.renderOrder = 6;

      // Halos: one instanced quad.
      haloGeo = quad();
      haloGeo.setAttribute('iH', dyn(sent.halo, 4)); haloGeo.setAttribute('iHC', dyn(sent.haloC, 3)); haloGeo.instanceCount = HALOS;
      const halos = new THREE.Mesh(haloGeo, k.addLight(shader(HALO_VERT, HALO_FRAG, { depthTest: true })));
      halos.renderOrder = 9;

      // The rings' glow: one quad over the heart.
      const ringGlow = new THREE.Mesh(k.keep(new THREE.PlaneGeometry(4.6, 4.4)), k.addLight(shader(RINGLOW_VERT, RINGLOW_FRAG, { depthTest: true })));
      ringGlow.position.set(0, 0, bowZ(0) + 0.05); ringGlow.renderOrder = 6;

      const all = [paperMesh, threads, ruby, arrow, streakSolid, streakGlow, confMesh, sparkGlow, sparkSolid, halos, ringGlow];
      for (const m of all) { m.frustumCulled = false; scene.add(m); }
      parts = { paper: paperMesh, threads, ruby, arrow, streakSolid, streakGlow, confetti: confMesh, sparkGlow, sparkSolid, halos, ringGlow };
      show();
    }

    // The heart is dressed, and what was worked out is put on the scene.
    const range = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; };
    let laidWas = -1;
    function show() {
      dress(sent, heart);
      paperMesh.count = sent.paperN; range(paperMesh.instanceMatrix, sent.paperN);
      if (sent.laid !== laidWas) { laidWas = sent.laid; range(faceAttr, sent.paperN); range(infoAttr, sent.paperN); }
      threadGeo.instanceCount = sent.tN;
      for (const name of ['iTop', 'iMode', 'iMisc']) range(threadGeo.attributes[name], sent.tN);
      const top = Math.max(1, sent.top);
      for (let i = 0; i < sparkAttrs.length; i++) range(sparkAttrs[i], top);
      sparkGeo.instanceCount = top;
      range(haloGeo.attributes.iH, HALOS); range(haloGeo.attributes.iHC, HALOS);
      for (let i = 0; i < NRING; i++) U.uRings.value[i].set(sent.rings[3 * i], sent.rings[3 * i + 1], sent.rings[3 * i + 2]);
      // the ruby and its light
      ruby.matrix.fromArray(sent.rubyM); ruby.matrixWorldNeedsUpdate = true;
      U.uCorePos.value.set(sent.coreP[0], sent.coreP[1], sent.coreP[2]); U.uCoreC.value.set(sent.coreC[0], sent.coreC[1], sent.coreC[2]); U.uCoreI.value = sent.glow;
      rubyMat.emissive.setRGB(sent.rubyE[0], sent.rubyE[1], sent.rubyE[2]); rubyMat.emissiveIntensity = sent.rubyEI;
      coreLight.position.set(sent.coreP[0], sent.coreP[1], sent.coreP[2]); coreLight.color.setRGB(sent.coreC[0], sent.coreC[1], sent.coreC[2]); coreLight.intensity = 1.6 * sent.glow;
      // the arrow (always drawn, so its programs are made with the rest: unloosed, every bit of it is dissolved)
      arrow.matrix.fromArray(sent.arrowM); arrow.matrixWorldNeedsUpdate = true;
      arrowU.uCut.value = sent.cut; arrowU.uIn.value = sent.inA;
      range(streakGeo.attributes.position, 2 * TRAIL); range(streakGeo.attributes.aQ, 2 * TRAIL);
      parts.streakSolid.userData.a.value = sent.streakA;
      // the confetti, sent only while there is some (and once more as the last goes)
      confMesh.count = sent.cN;
      if (sent.cN > 0 || confWas > 0) { range(confMesh.instanceMatrix, sent.cN); range(confMesh.instanceColor, sent.cN); }
      confWas = sent.cN;
      U.uTime.value = sent.time; U.uGlint.value = sent.glint;
    }

    // What hangs on the camera, worked out as the paper is drawn (the first thing drawn), so from the camera as the kit placed it for this
    // very frame: the canvas's size and shape.
    function frameOf(cam) {
      const ch = cam.view && cam.view.fullHeight > 0 ? cam.view.fullHeight : 300, cw = cam.view && cam.view.fullWidth > 0 ? cam.view.fullWidth : 600, rs = TimbreScene.renderScale(ch);
      s.screen = ch; s.aspect = cam.aspect;
      U.uRes.value.set(cw * rs, ch * rs); U.uAspect.value = cam.aspect; U.uCH.value = ch * rs;
      U.uMinR.value = 1.6 / ch;   // a mote is never less than a pixel and a half across
      s.framed++;
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the heart stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      if (lastNow !== null && now - lastNow > 1000) { s.gaps++; heedGap(heart, false); }
      lastNow = now;
      // The page: the canvas's height as last drawn (for the first frame, read from the canvas), the small page's layout and frame.
      if (!s.screen && typeof document !== 'undefined' && document.getElementById) { const c = document.getElementById('vizCanvas3D'), h = c ? c.clientHeight : 0; if (h > 0) { s.screen = h; s.aspect = c.clientWidth / h; } }
      const small = s.screen > 0 && s.screen < SMALL_H ? 1 : 0;
      fit(heart, small);
      const F = frameFor(heart.small); frame.width = F.width; frame.height = F.height;
      // The sound: each run of log bands, without Gain (the shape of the voice is the same however loud it comes in: the kit's level, which
      // carries Gain, sets how many columns turn); the kit's level, syllables and slow level; the treble; the pitch and how clearly a voice.
      const heard = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame; s.slow = how.slow = audio.slow; s.beat = !!audio.beat;
      if (audio.beat) how.beat = true;
      how.mic = !!micActive; how.idle = !!cfgIdleAnim;
      const mb = typeof micBands !== 'undefined' && micBands && typeof micBands.treble === 'number' ? micBands : null;
      s.treble = how.treble = micActive ? (mb ? mb.treble : heard ? TimbreHelix.wide(heard).treble : 0) : 0;
      const gain = typeof cfgGain === 'number' ? cfgGain : 1;
      s.clear = how.clear = heard ? TimbreScene.clearOf(heard) : 0;
      s.pitch = how.pitch = heard ? pitchAbove(heart, heard, gain, dt, how.clear) : -1;
      how.told = !!heard && TimbreScene.pitchOf(heard, gain) >= 0;
      how.aspect = s.aspect > 0 ? s.aspect : ASPECTS[0];
      readSettings();

      // The thump. The machine hears the peaks (its first 'shatter', then each a 'jostle'; none until the mic has been on 0.4 s), and each
      // is thump()'s: Cupid's arrow, or while the set piece is on or in its rest, an accent. The peak is the raw input level, before Gain.
      // With nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(cupidOf(knob('cupidChance', 40)));
      const event = heedMachine(heart, machine, ask, how);
      if (event === 'shatter') s.thumps++;
      else if (event === 'jostle') s.jostles++;
      else if (event === 'reset') s.resets++;   // the page had stopped drawing while the machine was in pieces
      s.phase = machine.state;

      s.steps = s.live ? advance(heart, dt, how) : 0;
      s.stepped += s.steps;
      show();
      s.orbit = k.orbit = sent.orbit;
    }

    return {
      frame,
      fov: FOV,
      pitch: PITCH,
      groundColor: 0x101010,
      cooling: [LINGER, LINGER, LINGER],   // no afterglow: nothing here leaves a trail
      build,
      update,
      debug() {
        if (!parts) return Object.assign({}, s);
        const hr = heart;
        // a column is turned while it is voiced; a heart is gold past a quarter turn (its goldness, (1 - cos) / 2, over a half)
        let turnedN = 0, goldN = 0, shownN = 0;
        const turnedCols = [];
        for (let c = 0; c < hr.threads; c++) if (hr.on[c] && hr.want[c] > 0.5) { turnedN++; turnedCols.push(c); }
        for (let h = 0; h < hr.hearts; h++) { if (hr.grow[h] < 0.5) continue; shownN++; if ((1 - Math.cos(hr.th[h])) / 2 > 0.5) goldN++; }
        const d = Object.assign({
          time: hr.clock, left: hr.left, sea: hr.sea, lift: hr.lift, gate: hr.gate, voice: hr.voice, talk: hr.talk, clearHeld: hr.clear, voiceK: hr.voiceK, lead: hr.lead, leadAt: hr.leadAt, pitchHeld: hr.pitch,
          rows: Array.from(hr.rows), z: Array.from(hr.z), tone: Array.from(hr.tone), tired: Array.from(hr.tired),
          stage: STAGE_NAMES[hr.stage], since: hr.clock - hr.thumpAt, bpm: hr.bpm, glow: hr.glow, lubs: hr.lubs, arrows: hr.arrows, thumpsHeard: hr.thumps, accents: hr.accents, accentsHeld: hr.accentsHeld, flightPeaks: hr.flightPeaks, restarts: hr.restarts, resumes: hr.resumes,
          hearts: hr.hearts, threads: hr.threads, shown: hr.shown, columns: hr.columns, voiced: hr.voiced, share: hr.share, turned: turnedN, turnedCols, goldShare: shownN ? goldN / shownN : 0, small: hr.small,
          motes: hr.motes, dropped: hr.dropped, confetti: hr.confetti, confettiDropped: hr.confettiDropped, lodged: hr.lodged, arrowOn: hr.aOn,
          looks: [hr.density, hr.pulse, hr.drift],
          uploads: [paperMesh.instanceMatrix.version, faceAttr.version, ...sparkAttrs.map((a) => a.version), confMesh.instanceMatrix.version],
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
          drawn: { hearts: paperMesh.count, threads: threadGeo.instanceCount, sparks: sparkGeo.instanceCount, confetti: confMesh.count, halos: haloGeo.instanceCount },
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('day', () => heart); list('parts', () => parts); list('uniforms', () => U);
        return d;
      },
    };
  }

  globalThis.TimbreValentine = {
    FOV, PITCH, FRAME, FRAME_SMALL, TAN_V, ASPECTS, SWAY, ORBIT_MOST, CANVAS_FADE, VOICES, BAND_RUNS,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, TALK, ROW_RATE, SEA_RATE, LIFT_RATE, IDLE_SEA, LOOK_RATE, DRIFT_RATE, SIZE_RATE, sizeOf, FLOOR_RATE, TREBLE, SPARKLE_RATE,
    CLEAR_RATE, EVEN, PITCH_RATE, PITCH_ONSET, LEAD, HEAR, HEAR_LEAST, BYTE_DB, FLOOR_HOLD, LEAD_W, TIRE,
    HW, HMID, HTOP, K, CORE, CORE_U, RHO_W, BOW, LAYOUT, SMALL_H, MAXH, MAXT, THREAD_TOP, THREAD_FADE, GROW_RATE, FACES, FACE_SHARE, RUBY,
    W0, ZETA, INERTIA, SPIN_MAX, PULL_MAX, KICK, LOUD, RIM_TURN, AIR, TRAVEL, SHARE, SCORE, EDGE, IDLE_WAVE, LEAN,
    BPM, DUB, LUB_GAP, FLASH_LATE, DIM, SWELL, RING, RING_FADE, NRING, NHIST, RING_EXT, RING_ROOM, ringGone, ringTime, passAt, ringClear, OWN, FILL, DRAIN, SHOCK, GLOW,
    NONE, FLIGHT, LOVE, GOLDEN, GOING, DRAINING, SETTLING, STAGE_NAMES, T, REST, ACCENT, MIC_REARM, ARROW, ARROW_PAGE, LIFT, PART, CONFETTI,
    SPOOL, CPOOL, TRAIL, DEAD, MOTE, DUST, FOOT, THREAD_W, KNOT_R, HALOS, LINGER, KEY, PAPER_L, GOLD_C, GOLD_DK, THREAD_C, RING_C, RUBY_C,
    frameFor, project, orbitAt, densityOf, pulseOf, cupidOf, driftOf, runOf, loudness, settle, hash01, lin, follow,
    sdHeart, sdW, sdWin, rhoOf, heightOf, bowZ, outline,
    createHeart, lay, layOut, fit, rand, voiceStep, leadOf, pitchAbove, hear, looks, snapLooks, levels, rowAt, markOf, columnStep, leadShare, heartStep,
    threadStep, bendAt, threadAt, threadSlope, lightAt, swellAt, beatStep, lub, ring, ringStep, rubyFrame, inRuby, rubyStep, lodgeOf, loose, flightPath, bez, lodgedFrame, arrowStep, frameAlong, along, part, strike,
    thump, accent, heedGap, micOpening, heedMachine, setStep, footView, footShare, mote, moteStep, confettiBurst, confettiStep, stepHeart, advance, warmUp,
    createSheet, setMatrix, heartTurn, mul3, axisTurn, dress, definition,
  };
})();
