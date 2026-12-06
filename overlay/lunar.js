// Timbre: the Lunar New Year effect (id `lunar-new-year-lanterns`), as `globalThis.TimbreLunar`.
//
// A festival street at night, seen from below. Three strings of red paper lanterns (gold caps, gold tassels) hang in swags across the
// view at three depths, their ends running off the sides as if tied to the houses. The sky is the stream's own backdrop: everything is a
// solid lit thing with light added over it, so it reads on a dark backdrop and a light one.
//
// Each lantern hears the run of log bands under it (Summer's ear: low at the left, high at the right). How many are lit is the level's
// (and the syllables'); which are lit is the voice's shape, so the pattern of lit lanterns is the shape of the voice, and as many are lit
// a minute in as ten. A paper dragon on poles chases a flaming pearl round a loop through the lanterns in depth: its speed, its waves and
// its jaw follow the voice, it turns its head to the viewer and to the brightest lantern, and it never turns its tail to the street for
// long. Gold sparks pop on the syllables (Firework rate).
//
// A mic thump is the celebration: a long string of firecrackers at each side goes off from the bottom up in a rattling chain (flashes,
// sparks, fine smoke lit by the flashes, red shreds), every lantern flares gold from the middle outward, the dragon climbs round its pearl
// in a rising coil and rears at the top with its face to the street, and confetti bursts over the street and is thrown over it from
// above. Then the smoke clears, the dragon uncoils, the crackers are hung again and the voice is answered again. A peak while the
// celebration is on, or in the 10 s after the voice is answered again, is an accent (the dragon snaps its jaw and the pearl throws gold
// glitter), at most one each 1.5 s and six in all; the first peak after that starts the next celebration. A peak in the first 0.4 s the
// mic is on is not heard. In silence the lanterns glow dimly and sway, the dragon idles round its loop and a little confetti drifts down.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node. Valid as BOTH a classic <script> and an ES
// module (it only assigns `globalThis.TimbreLunar`), the same trick as shared/viz-config.js. It follows fireworks.js closely.

(function () {
  'use strict';

  // ── The view ────────────────────────────────────────────────────────────────
  const RAD = Math.PI / 180;
  const FOV = 30, TILT = -7;                // how wide the camera sees, and how far it looks down, in degrees (it looks up)
  const FRAME = { width: 24, height: 8.7, center: [0, 4.6, 0] };   // what it frames: as wide for its height as the 1920 page's drawing area
  const TAN_V = Math.tan(FOV * RAD / 2);
  const DIST = FRAME.height / 2 / TAN_V;
  const CAM0 = [FRAME.center[0], FRAME.center[1] + DIST * Math.sin(TILT * RAD), FRAME.center[2] + DIST * Math.cos(TILT * RAD)];   // where the camera is, undrifted, on a canvas of the frame's own shape
  const ASPECTS = [1728 / 624, 2];          // the drawing area's shape on the 1920 page, and on the 1440 and 300x220 pages
  const SWAY = [0.03, 0.045, 0.01, 0.13, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const ORBIT_MOST = 0.08;                  // the furthest the camera drifts (Camera drift 100), radians
  const SIDE_FADE = 0.1;                    // the strings fade over this share of the scene's own frame at its sides
  const CANVAS_FADE = [0.01, 0.025, 0.015, 0.03];   // however the camera has drifted, everything is clear of this share of the canvas itself at its sides and comes in over this much more; at its top and foot the same

  // ── Small things ────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sstep = (a, b, v) => ease((v - a) / (b - a));
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);
  const TAU = Math.PI * 2;
  const wrapPi = (a) => a - TAU * Math.round(a / TAU);   // an angle taken to within half a turn of none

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
  // How far the camera has drifted round the frame's middle at time t, for Camera drift's share (1 the usual).
  function orbitAt(t, share) {
    return share * (SWAY[0] * Math.sin(SWAY[1] * t) + SWAY[2] * Math.sin(SWAY[3] * t + SWAY[4]));
  }

  // ── The settings ────────────────────────────────────────────────────────────
  // Lantern count (0 to 100): how many lanterns hang, one for each.
  function countOf(v) { return Math.round(numberOr(v, 60)); }
  // Dragon opacity (0 to 100): how much of the dragon is drawn, none at 0, all of it from 60 (its default) up.
  function alphaOf(v) { return Math.min(1, numberOr(v, 60) / 60); }
  // ... and above 60 how much it is lit from within as well: none at 60 and below, all of it at 100.
  function innerOf(v) { return Math.max(0, numberOr(v, 60) - 60) / 40; }
  // Firework rate (0 to 100) as a share of the sparks on the syllables: none at 0, 1 at 50, 2 at 100.
  function rateOf(v) { return numberOr(v, 50) / 50; }
  // Camera drift (0 to 100) as a share of the usual drift: none at 0, twice at 100.
  function driftOf(v) { return numberOr(v, 50) / 50; }

  // ── The sound ───────────────────────────────────────────────────────────────
  const VOICES = 8;
  const BAND_RUNS = [2, 3];                 // the log bands a voice hears: the left one from band 2 (84 Hz), each three bands, so the right one ends with band 25 (4.4 kHz)
  // The run of log bands voice b hears: its first, and the one after its last. Null if b is not one of the eight.
  function runOf(b) {
    return Number.isInteger(b) && b >= 0 && b < VOICES ? [BAND_RUNS[0] + BAND_RUNS[1] * b, BAND_RUNS[0] + BAND_RUNS[1] * (b + 1)] : null;
  }
  // How loud voice b's run is, 0..1: the mean of its log bands (each 0 to 255), times Gain, at most 1.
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
  // A number 0 to 1 from two whole numbers: what is fixed about a lantern, made from its string and its place on it.
  function hash01(a, b) {
    let h = Math.imul((a | 0) ^ Math.imul(b | 0, 0x9E3779B1), 0x85EBCA6B) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // ── The ear (Summer's) ──────────────────────────────────────────────────────
  // Each voice's band is taken against its own running average and spread (its z), and what is common to all eight is taken out: what
  // is left, the shape of the moment, is each voice's row. Beside it, the voice's own colour (each band's average against the mean of the
  // eight).
  const STEP = 1 / 60, STEPS_MAX = 6;       // the street's step, in seconds, and the most taken in one frame
  const SEED = 20260217;                    // what the street is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // a new ear: each band's average, its spread (as a square), and the size of the voice's shape
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt, a second; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going, a second
  // The lanterns answer while the voice talks: coming in at VOICE_RATE[0]; held this long (seconds) through a gap, then going at this
  // many a second, so that in silence the lanterns are back at their embers within about four seconds.
  const TALK = [0.8, 5];
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const SEA_RATE = [2.2, 0.6], LIFT_RATE = [14, 3];   // how fast the level and the syllables are followed, up and down, a second
  const IDLE_SEA = [0.3, 0.2];              // with the mic off and Idle animation on, as if to this level and this voice
  const LOOK_RATE = 6;                      // how fast the look follows a setting moved, a second
  const DRIFT_RATE = 0.3;                   // how fast the camera's drift follows Camera drift moved, a second (slowly, so the camera never lurches)
  const WIND = [0.12, 0.08, 0.031, 0.05, 0.11];   // the wind down the street: this, and this more on a wave so fast, and this on one so fast
  const GUST = [4, 0.5];                    // the celebration's gust (the wind one and the gust times as strong, the lanterns, strings and crackers swung harder) follows its aim at this rate a second; its aim, 1 at the thump, dies away at this

  // ── The lanterns ────────────────────────────────────────────────────────────
  // The strings, back to front: z, the height of its ends, its sag, where its ends are (off the picture), how far either way lanterns
  // hang, its share of the lanterns (and the most it ever takes, and the most its lanterns are drawn larger on a small page). The back
  // string high and nearly straight, the middle one in a shallow swag (so the dragon's head at the loop's back passes under its
  // lanterns), the front one lower and nearly straight, as high as the top of the picture allows (its lanterns, nearest the camera, the
  // largest there), over the dragon's head wherever it goes; it never takes so many that it is crowded (and hangs every other one
  // lower), and its lanterns are drawn no more than 1.25 times larger on a small page, so that the dragon, going under it at the loop's
  // sides and past it at the front and back, and coiling under it, never meets one of its lanterns.
  const STRINGS = [
    { z: -5.5, y: 10.8, sag: 0.7, X: 17, span: 11.6, share: 0.38 },
    { z: -1.8, y: 10.3, sag: 1.8, X: 15, span: 10.2, share: 0.34 },
    { z: 2.5, y: 8.25, sag: 0.8, X: 13, span: 7.8, share: 0.28, most: 18, big: 1.25 },
  ];
  const NSTR = STRINGS.length;
  const LMAX = 100, SLOTS = NSTR * LMAX;    // lanterns at most; places for them (each string's own, LMAX of them)
  const LR = 0.3, BIG = [0.12, 1.22];       // a lantern's radius (0.92 to 1.06 of it, on the back string 1.05 times that), and this share of them this much larger
  const HANG = [0.12, 0.16, 0.08, 0.1];     // a lantern hangs this far below its string, every other one this much more, up to this more at random, a large one this more
  // A string whose lanterns are closer than this many radii hangs every other one lower by this many radii (below the tassels of those
  // above, so the two rows never meet however they swing); a lantern keeps this far from its neighbours at its own height; each is moved
  // along its string by up to half this share of the spacing either way.
  const STAGGER = [2.8, 4.4, 0.1, 0.15];
  // A lantern's parts below where it hangs, in its radii: the middle of its paper, and (a little below) the foot of its tassel.
  const SHAPE_R = [0.98, 2.9];
  const EMBER = 0.2;                        // a lantern's glow in silence
  const GLOW_RATE = [11, 1.5];              // how fast a lantern's glow follows, up and down, a second
  // How many lanterns are lit: this share, and this times the level, and this times the syllables, while the voice talks; never more than this.
  const SHARE = [0.035, 0.55, 0.25, 0.85];
  // Which are lit: a lantern's score is its band's row, its own mark (0 to this), a slow wander (this much, so many radians a second),
  // and this more while it is lit; those over the mark the share sets are lit, a lantern within this of the mark part lit. The mark only
  // breaks ties within a voice and the wander takes turns over a minute or so, so that the voice decides which are lit and over minutes
  // every lantern is lit at times.
  const SCORE = [0.1, 0.4, 0.09, 0.22, 0.12];
  // Where the share's edge falls: this far (in lanterns) below the share times the count, from the brightest down; and past the brightest
  // (or below the dimmest) the mark goes on by this much a lantern's place. So a share under a tenth of a lantern puts the mark over the
  // top score by more than SCORE[4] and none is lit, and a lone lantern goes from unlit at a share of 0.1 to fully lit at 0.5.
  const EDGE = [0.7, 5 * SCORE[4]];
  const IDLE_SHARE = 0.3;                   // with the mic off and Idle animation on, this share is lit, a wave going along the strings
  const GROW_RATE = 4;                      // a lantern hung or taken down grows in or out at this rate a second
  // While the count changes no lantern passes through another: those staying on a string hold their places while any taken down is
  // still drawn over this much of its growth, and those hung hold off growing in while any staying is further than this from its place.
  const MAKE_ROOM = [0.1, 0.05];
  // On a small canvas how much larger a lantern may be drawn (wideFor) is followed by a spring at this rate a second, critically damped, so
  // a lantern's drawn size starts to change gently and stops gently, however far the count moves.
  const SIZE_RATE = 4;
  // A lantern's swing: its natural rate, its damping, the wind's push, the push when it lights (away from the street 0.6 of it); it never
  // swings further than this (radians), stopping there; and to the side it is drawn swung no further than takes any part of it this share
  // of the way to its neighbours in its row (sideOf), so that lanterns never touch.
  const SWING = [2.0, 0.6, 0.03, 0.3, 0.16, 0.45];
  const FLARE = [7, 0.7, 0.45, 0.3];        // the celebration's flare: up at this rate, down at this, a second; it ripples out from the middle over this long; a peak's accent flares this much more
  const STR_SWAY = [0.04, 0.16, 0.06, 1.5]; // the strings sway: this high, this deep and this more, and this much more in the celebration's gust

  // ── The dragon ──────────────────────────────────────────────────────────────
  // Its loop: across at the front and at the back, its middle in depth and how far either way, its height and how much lower at the front,
  // and a bob. The front of the loop runs low in front of the front string; the back runs higher behind it, the head there under the front
  // string's lanterns as it looks to the street; the sides are short, so it seldom runs away from the street. Its front is far enough in front
  // of the front string, and its back far enough in front of the middle one, that the head's antlers (swept back) clear their lanterns;
  // the coil is at its middle.
  const LOOP = { AXF: 6.4, AXB: 7.6, Z0: 2.35, AZ: 2.05, Y0: 3.8, BY: 0.9, AY: 0.25 };
  const NR = 74, NS = 16, BODY_LEN = 11.4, BODY_R = 0.4, S0 = 0.42, HS = 1.3;   // the body's rings and the sides of each, its length, radius, where it starts behind the head; the head's size
  const SPEED = [1.15, 3.0, 0.8, 0.9];      // the head's speed: in silence, more for the level, more for the syllables (units a second); and this share faster the more it runs away from the street
  const WAVE = [0.1, 0.5, 4.8, 0.3, 0.5];   // its waves: height in silence, more for the level, wavelength, waves a second, more for the level
  const SPRING = 7;                         // how tightly the head follows where it is going
  const BEND = 0.7;                         // coming in to the coil, the head turns no more sharply than this radius (units)
  const NECK = 80 * RAD;                    // the head turns this far at most from the way it is going
  const LOOK = [1, 0.55, 3, 2.5, 1.5, 0.4]; // it looks toward the viewer (this much) and the brightest lantern (this much); its look follows at this rate, the lantern's pull comes and goes at these; a lantern pulls once this bright
  const JAW = [0.12, 0.75, 0.6, 0.7, 10, 4, 3];   // its jaw: open this much, more for the syllables, more in the coil, more for a snap; followed up and down at these rates; a snap fades at this rate
  // The jaw hangs from this point of the head (its own frame, before the head's size), and the beards on it, in the jaw's frame: where
  // each grows from, the way it hangs, how long it is and how thick at its root, and whether it is cream (else white). Six down each side,
  // and three under the chin, swept back so that with the jaw open they hang back under it.
  const JAW_AT = [0.02, -0.12];
  const BEARDS = [];
  for (const z of [1, -1]) for (let b = 0; b < 6; b++) BEARDS.push({ at: [0.12 + b * 0.15, -0.08, (0.2 - b * 0.025) * z], dir: [-0.45, -1, 0.18 * z], len: 0.62 - b * 0.06, r: 0.05, cream: b % 2 === 1 });
  for (let b = 0; b < 3; b++) BEARDS.push({ at: [0.96 - b * 0.05, -0.1, (b - 1) * 0.06], dir: [-0.6, -1, (b - 1) * 0.15], len: 0.7 - b * 0.08, r: 0.06, cream: true });
  // The head's solid balls and the jaw's, as headParts carves them (head-local, before HS; the jaw's about JAW_AT): each its middle, its
  // half-sizes and how it is turned (x, y, z, as three.js turns). The skull, the cheeks, the snout, the ridge up it, the nose, the forehead
  // plate, the inside of the mouth; the lower jaw and the chin. The pearl's pole keeps clear of them (poleReach).
  const HEAD_SOLID = [[-0.08, 0.12, 0, 0.5, 0.4, 0.42], [0.1, -0.02, 0.26, 0.3, 0.22, 0.2], [0.1, -0.02, -0.26, 0.3, 0.22, 0.2], [0.52, 0.04, 0, 0.56, 0.2, 0.3, 0, 0, 0.07],
    [0.62, 0.23, 0, 0.32, 0.07, 0.12, 0, 0, -0.22], [0.99, 0.14, 0, 0.17, 0.16, 0.27], [0.1, 0.43, 0, 0.3, 0.1, 0.22, 0, 0, 0.35], [0.48, -0.08, 0, 0.42, 0.13, 0.24]];
  const JAW_SOLID = [[0.46, -0.04, 0, 0.5, 0.085, 0.27], [0.92, -0.03, 0, 0.14, 0.09, 0.2]];
  const PEARL = [2.6, 0.75, 0.12, 4];     // the pearl leads the head along the loop by this (units), this high over it, bobbing this much; it follows at this rate
  const PEARL_WAY = [0.35, 3];            // coming in, the pearl sets off across to the coil once the coil's pull is this far in; uncoiling, it leaves the coil over this many seconds
  // The coil, at the loop's middle (so the dragon coming in never crosses its own body, which lies along the loop, and the loop never
  // comes into the coil): its radius (and its depth's share), how much higher each turn climbs (more than the body is thick, so no turn
  // touches the one below), the climb's top, how fast it turns, how long the pearl takes to rise over it, where round the coil the head
  // ends (radians, 0 the right, a quarter turn the front; the coil is wound the way the loop goes round its middle, clockwise seen from
  // above with the street to the front, so the head there is going toward the street), over how much of its last turn (radians) it slows
  // to a stop there and rears, how low the climb may start (where the thump finds the head anywhere but the loop's very back, and there),
  // how long the head takes to get going as it uncoils (s), how far the head rears up and toward the street at the top, the pearl over it,
  // how fast the coil comes and goes; uncoiling, over how much of a turn (radians) it widens before it rises; coming in,
  // how far (a share) it has come down or up to the climb's bottom before it comes in, how fast it comes down and in (units a second),
  // and how fast it may go round as it comes in (radians a second times this over its distance from the middle, at most the climb's
  // own rate). Uncoiling, it goes out to the loop's back (past its turns by more than the body and the head are thick) and joins it.
  const COIL = { X: 0, R: 1.0, RZ: 0.9, PITCH: 1.15, HIGH: 3.9, TURN: 3.8, RISE_T: 2.7, END: 2.1, STOP: 0.5, REAR: 1.5, FLOOR: [2.45, 1.7], GO: 0.8, UP: 0.3, FWD: 0.4, PEARL: 1.35, IN: 2.6, OUT: 0.9, WIDEN: 1.2, LAND: 0.85, VY: 5, VIN: 4.5, CAP: 1.3 };
  COIL.Z = LOOP.Z0; COIL.WIDE = LOOP.AZ / COIL.RZ - COIL.R;
  const NECK_RINGS = 14;                    // the rearing is carried down this many rings of the neck
  const HIST = 2048, DS = 0.03;             // the head's trail: points kept, how far apart
  const POLES = 8;                          // the dancers' poles

  // ── The firecrackers ────────────────────────────────────────────────────────
  // A string at each side, hung from the front string at this x (out past where the dragon's whiskers reach as it turns at the loop's
  // ends) on a lead this long; crackers on it, this far apart; the chain starts this long after the thump; each cracker goes this long
  // after the one before, times 0.4 to 1.6, and after every run of 4 to 9 a pause of this and up to this more; the whole string done by
  // END after the thump (a slower chain is played that much faster); once taken down, a string is hung again over this long, each
  // cracker growing in over this long. A string swings no further than takes its foot (its lowest cracker) REACH[0] across the street
  // and REACH[1] into it from where it would hang straight down, and never past 0.3 and 0.25 radians: so a long string swings less far
  // than a short one, and its crackers stay off the canvas's edge.
  const CRACK = { X: 8.7, LEAD: 0.6, N: 60, GAP: 0.072, FIRST: 0.12, EACH: 0.066, RUN: [4, 6], PAUSE: [0.12, 0.16], END: 5.3, REHANG: 2.4, HANG_IN: 0.45, REACH: [0.4, 0.2] };

  // ── The pools ───────────────────────────────────────────────────────────────
  const SPARKS = 4096, PAPERS = 1600, SMOKES = 900, FLASHES = 48;
  const DEAD = 0, GLITTER = 1, SPARK = 2, FLASH = 3;
  const SPARK_NAMES = ['dead', 'glitter', 'spark', 'flash'];
  const RED_P = 0, GOLD_P = 1, SHRED = 2;   // the kinds of paper: red confetti, gold confetti, a cracker's shred
  const NL = 8, LIGHTS = [4, 1.25, 9];      // how many lights the street is lit by (the lanterns, the crackers, the dragon, the paper and the smoke: four held, four fading out); one holding a light ranks as this much brighter; a light fades in or out over this many steps
  const LAMP = [1.6, 2.2];                  // a lit lantern's light (times how far over its ember it glows), and a flared one's
  const POP = [16, 0.6, 1.2, 2.3, 0.8];     // gold sparks on a syllable: this many at Firework rate 50, times this and up to this more, at this speed, lasting this long
  const POP_GATE = 0.3;                     // ... while the shape shows this much
  const POP_HOLD = 0.25;                    // a syllable's beat waits this long (seconds) for the shape to show: the kit's beat comes as it starts
  const IDLE_POP = [1.6, 1.8];              // with the mic off and Idle animation on, a pop every this long and up to this much more

  // ── The celebration ─────────────────────────────────────────────────────────
  const NONE = 0, BANG = 1, HOLD = 2, CLEAR = 3;
  const STAGE_NAMES = ['none', 'bang', 'hold', 'clear'];
  const CELEB = { HOLD_AT: 5.6, CLEAR_AT: 8.6, CLEAR_S: 2.6, REHANG_AT: 1.6, ANSWER: [0.8, 3] };   // the chain is done by HOLD_AT; the coil holds until CLEAR_AT; the crackers are hung again from REHANG_AT after that, and the voice is answered again CLEAR_S after it, easing in and out at these
  const CONFETTI = [[3.0, -6.2, 7.0, 1.0, 60], [3.2, -2.8, 7.6, -0.8, 60], [3.4, 2.9, 7.5, -0.4, 60], [3.6, 6.4, 7.0, 1.2, 60], [3.8, 0, 0, 0, 80]];   // bursts: when, where (the last at the pearl), how many
  const SHOWER = [2.9, 0.35, 6, 34];        // confetti thrown over the street from above: from this long after the thump, every this long, this many times, this many pieces
  const REST = 10;                          // once the voice is answered again, a peak this soon is an accent; the first after it starts the next celebration
  const ACCENT = [1.5, 6];                  // an accent at most once each this long, and at most this many for a celebration and its rest
  const MIC_REARM = 0.4;                    // a peak is heard only once the mic has been on this long since it last came on (DNA's REARM_S, kept for each machine: heedMachine)
  const DRIFTERS = [7, 0.02];               // in a quiet street, while fewer than this many pieces drift down, a new one starts this often a step

  // A street, made from a seed.
  function createStreet(seed) {
    const st = {
      seed, rand: 0, clock: 0, left: 0, n: 0,
      avg: new Float64Array(VOICES), spread: new Float64Array(VOICES), size: 0, gate: 0, voice: 0, tone: new Float64Array(VOICES), rows: new Float64Array(VOICES), z: new Float64Array(VOICES),
      sea: 0, lift: 0, wind: 0, gust: 0, gustAim: 0, lookAlpha: 1, lookInner: 0, lookRate: 1, lookDrift: 1, count: 0,
      // the lanterns, one place for each string's LMAX
      lOn: new Uint8Array(SLOTS), grow: new Float64Array(SLOTS), lx: new Float64Array(SLOTS), tx: new Float64Array(SLOTS), drop: new Float64Array(SLOTS), tdrop: new Float64Array(SLOTS),
      lr: new Float64Array(SLOTS), tr: new Float64Array(SLOTS), wide: new Float64Array(SLOTS), vlx: new Float64Array(SLOTS), vlr: new Float64Array(SLOTS), vWide: new Float64Array(SLOTS), bp: new Float64Array(SLOTS), mark: new Float64Array(SLOTS), ph: new Float64Array(SLOTS), push: new Float64Array(SLOTS), yaw: new Float64Array(SLOTS),
      glow: new Float64Array(SLOTS), want: new Float64Array(SLOTS), flare: new Float64Array(SLOTS), ax: new Float64Array(SLOTS), az: new Float64Array(SLOTS), vax: new Float64Array(SLOTS), vaz: new Float64Array(SLOTS),
      top: new Float64Array(3 * SLOTS), mid: new Float64Array(3 * SLOTS), score: new Float64Array(SLOTS), ranked: new Float64Array(LMAX), lanterns: 0, lit: 0, share: 0, mark0: 0, edgeW: SCORE[4], brightest: -1,
      // the dragon
      phi: 0, hp: new Float64Array(3), hv: new Float64Array(3), tvel: new Float64Array(3), wT: 0, unAt: 0, speed: SPEED[0], wave: 0, amp: WAVE[0], inY: 0, inR: 0, coilOn: 0, coilW: 0, coilT: 0, theta: 0, part: 0, thetaEnd: 0, angL: 0, uncoil: 0, exit0: 0, thetaJ: 0, tgt: new Float64Array(3), rear: 0, jaw: JAW[0], jawKick: 0,
      look: new Float64Array([1, 0, 0]), lookW: 0, face: new Float64Array([1, 0, 0]), pearl: new Float64Array(3), pv: new Float64Array(3), pw: 1, lw: 0, lup: 0, pearlPushes: 0, hx: new Float64Array(HIST), hy: new Float64Array(HIST), hz: new Float64Array(HIST), hHead: -1, hCount: 0,
      poleL: new Float64Array(POLES + 1),   // how far each pole is let down (the dancers', then the pearl's)
      // the firecrackers: when each goes (Infinity: not yet), how far it is hung (0 gone, 1 hung), and where; each string's swing
      fireAt: new Float64Array(2 * CRACK.N), hung: new Float64Array(2 * CRACK.N), cPos: new Float64Array(6 * CRACK.N), swing: new Float64Array(8), rehangAt: new Float64Array(2 * CRACK.N), fired: 0,
      // sparks
      kind: new Uint8Array(SPARKS), age: new Float64Array(SPARKS), life: new Float64Array(SPARKS), pos: new Float64Array(3 * SPARKS), vel: new Float64Array(3 * SPARKS), drag: new Float64Array(SPARKS),
      fall: new Float64Array(SPARKS), rad: new Float64Array(SPARKS), bright: new Float64Array(SPARKS), col: new Float64Array(3 * SPARKS), flick: new Float64Array(SPARKS), seedf: new Float64Array(SPARKS),
      born: new Float64Array(SPARKS), low: 0, hi: 0, live: 0, dropped: 0, pops: 0, popped: 0,
      // paper
      pOn: new Uint8Array(PAPERS), pPos: new Float64Array(3 * PAPERS), pVel: new Float64Array(3 * PAPERS), pAxis: new Float64Array(3 * PAPERS), pAng: new Float64Array(PAPERS), pSpin: new Float64Array(PAPERS),
      pAge: new Float64Array(PAPERS), pLife: new Float64Array(PAPERS), pW: new Float64Array(PAPERS), pH: new Float64Array(PAPERS), pKind: new Uint8Array(PAPERS), pPh: new Float64Array(PAPERS), pGrow: new Float64Array(PAPERS),
      pCol: new Float64Array(3 * PAPERS), pDrift: new Uint8Array(PAPERS), pLow: 0, pHi: 0, papers: 0, paperDropped: 0,
      // smoke
      smOn: new Uint8Array(SMOKES), smPos: new Float64Array(3 * SMOKES), smVel: new Float64Array(3 * SMOKES), smAge: new Float64Array(SMOKES), smLife: new Float64Array(SMOKES), smS0: new Float64Array(SMOKES),
      smGrow: new Float64Array(SMOKES), smPeak: new Float64Array(SMOKES), smRise: new Float64Array(SMOKES), smSeed: new Float64Array(SMOKES), smSpin: new Float64Array(SMOKES), smDoom: new Float64Array(SMOKES),
      smLow: 0, smHi: 0, smokes: 0, smokeDropped: 0,
      // flashes (their light)
      fOn: new Uint8Array(FLASHES), fPos: new Float64Array(3 * FLASHES), fCol: new Float64Array(3 * FLASHES), fBorn: new Float64Array(FLASHES), fLife: new Float64Array(FLASHES), fStr: new Float64Array(FLASHES), flashes: 0, flashesLost: 0,
      // the lights: which source each holds (a lantern's place, or SLOTS + a flash), when that source began, how far faded in
      lK: new Int16Array(NL), lBorn: new Float64Array(NL), lStep: new Uint8Array(NL), lFlick: new Uint8Array(NL), cLight: new Float64Array(SLOTS + FLASHES), lRank: new Int16Array(LIGHTS[0]), lHeld: new Int16Array(SLOTS + FLASHES),
      // the celebration
      stage: NONE, at: -Infinity, stageAt: -Infinity, restUntil: -Infinity, answer: 1, cDone: new Uint8Array(CONFETTI.length), sDone: new Uint8Array(SHOWER[2]),
      celebrations: 0, resumes: 0, thumps: 0, accents: 0, accentsHeld: 0, lastAccent: -Infinity, accentsNow: 0, restarts: 0, flareKick: 0, rehung: 1, hungFor: -1, nextIdle: 0, most: new Float64Array(NSTR), going: new Uint8Array(NSTR), away: new Float64Array(NSTR), rowBy: new Int8Array(NSTR),
    };
    lay(st);
    return st;
  }
  // The street laid again whole, as it was made.
  function lay(st) {
    st.rand = (st.seed * 2654435761) >>> 0; st.clock = 0; st.left = 0; st.n = 0;
    st.avg.fill(EAR0[0]); st.spread.fill(EAR0[1]); st.size = EAR0[2]; st.gate = 0; st.voice = 0; st.talk = 0; st.hush = 0; st.tone.fill(0); st.rows.fill(0); st.z.fill(0);
    st.sea = 0; st.lift = 0; st.wind = windAt(0); st.gust = 0; st.gustAim = 0; st.lookAlpha = 1; st.lookInner = 0; st.lookRate = 1; st.lookDrift = 1; st.count = 0;
    st.wide.fill(1);
    for (const a of [st.lOn, st.grow, st.lx, st.tx, st.drop, st.tdrop, st.lr, st.tr, st.vlx, st.vlr, st.vWide, st.bp, st.glow, st.want, st.flare, st.ax, st.az, st.vax, st.vaz, st.top, st.mid, st.score, st.ranked]) a.fill(0);
    // what is fixed about each place: its mark, its phase, which way it is pushed, how it is turned
    for (let s = 0; s < SLOTS; s++) {
      const j = Math.floor(s / LMAX), q = s % LMAX;
      st.mark[s] = hash01(j * 7919 + 11, q * 3 + 1); st.ph[s] = TAU * hash01(j * 7919 + 13, q * 3 + 2); st.push[s] = hash01(j * 7919 + 17, q) < 0.5 ? -1 : 1; st.yaw[s] = (Math.PI / 6) * hash01(j * 7919 + 19, q);
      st.glow[s] = EMBER;
    }
    st.lanterns = 0; st.lit = 0; st.share = 0; st.mark0 = 0; st.edgeW = SCORE[4]; st.brightest = -1;
    st.phi = -1.6; st.hv.fill(0); st.tvel.fill(0); st.wT = 0; st.unAt = 0; st.speed = SPEED[0]; st.wave = 0; st.amp = WAVE[0]; st.inY = 0; st.inR = 0; st.coilOn = 0; st.coilW = 0; st.coilT = 0; st.theta = 0; st.part = 0; st.thetaEnd = 0; st.angL = 0; st.uncoil = 0; st.exit0 = 0; st.thetaJ = 0; st.rear = 0; st.jaw = JAW[0]; st.jawKick = 0;
    st.look.set([1, 0, 0]); st.lookW = 0; st.face.set([1, 0, 0]); st.hHead = -1; st.hCount = 0; st.hx.fill(0); st.hy.fill(0); st.hz.fill(0); st.poleL.fill(POLE_LEN);
    st.pv.fill(0); st.pw = 1; st.lw = 0; st.lup = 0; st.pearlPushes = 0;
    loopAt(st.phi, st.hp); pearlOn(st, st.pearl);
    st.fireAt.fill(Infinity); st.hung.fill(1); st.cPos.fill(0); st.swing.fill(0); st.rehangAt.fill(Infinity); st.fired = 0;
    for (const a of [st.kind, st.age, st.life, st.pos, st.vel, st.drag, st.fall, st.rad, st.bright, st.col, st.flick, st.seedf, st.born]) a.fill(0);
    st.low = 0; st.hi = 0; st.live = 0; st.dropped = 0; st.pops = 0; st.popped = 0; st.beatHeld = 0;
    for (const a of [st.pOn, st.pPos, st.pVel, st.pAxis, st.pAng, st.pSpin, st.pAge, st.pLife, st.pW, st.pH, st.pKind, st.pPh, st.pGrow, st.pCol, st.pDrift]) a.fill(0);
    st.pLow = 0; st.pHi = 0; st.papers = 0; st.paperDropped = 0;
    for (const a of [st.smOn, st.smPos, st.smVel, st.smAge, st.smLife, st.smS0, st.smGrow, st.smPeak, st.smRise, st.smSeed, st.smSpin, st.smDoom]) a.fill(0);
    st.smLow = 0; st.smHi = 0; st.smokes = 0; st.smokeDropped = 0;
    for (const a of [st.fOn, st.fPos, st.fCol, st.fBorn, st.fLife, st.fStr]) a.fill(0);
    st.flashes = 0; st.flashesLost = 0;
    st.lK.fill(-1); st.lBorn.fill(0); st.lStep.fill(0); st.lFlick.fill(0); st.cLight.fill(0); st.lRank.fill(-1); st.lHeld.fill(-1);
    st.stage = NONE; st.at = -Infinity; st.stageAt = -Infinity; st.restUntil = -Infinity; st.answer = 1; st.cDone.fill(1); st.sDone.fill(1);
    st.celebrations = 0; st.resumes = 0; st.thumps = 0; st.accents = 0; st.accentsHeld = 0; st.lastAccent = -Infinity; st.accentsNow = 0; st.restarts = 0; st.flareKick = 0;
    st.rehung = 1; st.hungFor = -1; st.nextIdle = IDLE_POP[0]; st.most.fill(LR); st.rowBy.fill(1);
  }
  // The street's own generator: 0 to 1, its state kept as a number in the street.
  function rand(st) {
    st.rand = (st.rand + 0x6D2B79F5) >>> 0; let t = st.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // The wind down the street at time t (units a second, to the right).
  function windAt(t) {
    return WIND[0] + WIND[1] * Math.sin(WIND[2] * t) + WIND[3] * Math.sin(WIND[4] * t + 1);
  }
  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  // A look eased toward its setting, one step: put on it once within a ten-thousandth.
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);
  // x[i] followed toward `want` by a spring at w a second, critically damped (so it starts and stops gently, and never passes it from
  // still), its speed in v[i], one step: put on it once within a ten-thousandth and all but still.
  function spring(x, v, i, want, w) {
    v[i] += (w * w * (want - x[i]) - 2 * w * v[i]) * STEP; x[i] += v[i] * STEP;
    if (Math.abs(x[i] - want) < 1e-4 && Math.abs(v[i]) < 1e-3) { x[i] = want; v[i] = 0; }
  }

  // One step of the ear: each voice's z, the voice's shape and colour, and each voice's row.
  function hear(st, how) {
    const voiced = how.mic && how.level > NORM[3], clear = how.mic && how.level > GATE[0] ? 1 : 0;
    st.gate += (clear - st.gate) * (1 - Math.exp(-(clear ? GATE[1] : GATE[2]) * STEP));
    if (!clear) st.gate = settle(st.gate);
    st.voice += (clear - st.voice) * (1 - Math.exp(-(clear ? VOICE_RATE[0] : VOICE_RATE[1]) * STEP));
    if (!clear) st.voice = settle(st.voice);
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
      const want = how.mic ? clamp(st.voice * TONE[0] * st.tone[b] + st.gate * (st.z[b] - mean) / Math.max(st.size, SHAPE[1]) * SHAPE[2], SHAPE[3], SHAPE[4]) : 0;
      st.rows[b] += (want - st.rows[b]) * (1 - Math.exp(-(want > st.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) st.rows[b] = settle(st.rows[b]);
    }
  }
  // The look follows the settings, one step. The lantern count is taken as it is (the lanterns themselves ease in and out).
  function looks(st, how) {
    const k = 1 - Math.exp(-LOOK_RATE * STEP);
    st.lookAlpha = toward(st.lookAlpha, how.alpha, k); st.lookInner = toward(st.lookInner, how.inner, k); st.lookRate = toward(st.lookRate, how.rate, k);
    st.lookDrift = toward(st.lookDrift, how.drift, 1 - Math.exp(-DRIFT_RATE * STEP));
    st.count = clamp(Math.round(how.count), 0, LMAX);
  }
  // The look put on the settings as they are (when the scene starts), the lanterns hung at once.
  function snapLooks(st, how) {
    st.lookAlpha = how.alpha; st.lookInner = how.inner; st.lookRate = how.rate; st.lookDrift = how.drift; st.count = clamp(Math.round(how.count), 0, LMAX);
    hang(st); st.hungFor = st.count;
    for (let s = 0; s < SLOTS; s++) if (st.lOn[s]) { st.grow[s] = 1; st.lx[s] = st.tx[s]; st.drop[s] = st.tdrop[s]; st.lr[s] = st.tr[s]; st.wide[s] = wideFor(st, Math.floor(s / LMAX), s); st.vlx[s] = 0; st.vlr[s] = 0; st.vWide[s] = 0; }
    poseLanterns(st);
  }
  // One step of the level, the syllables and the wind.
  function levels(st, how) {
    const idleOn = !how.mic && how.idle;
    st.sea = settle(follow(st.sea, how.mic ? how.level : idleOn ? IDLE_SEA[0] : 0, SEA_RATE[0], SEA_RATE[1]));
    st.lift = settle(follow(st.lift, how.mic ? how.flame : idleOn ? IDLE_SEA[1] : 0, LIFT_RATE[0], LIFT_RATE[1]));
    st.gustAim = settle(st.gustAim * Math.exp(-GUST[1] * STEP));
    st.gust = settle(follow(st.gust, st.gustAim, GUST[0], GUST[0]));
    st.wind = windAt(st.clock) * (1 + st.gust);
  }

  // ── Hanging the lanterns ────────────────────────────────────────────────────
  // How many of `count` lanterns hang on each string, into out: its share, rounded down (and no more than its most), and what is left over
  // given to the front string first, then the middle, then the back (each up to its most).
  function perString(count, out) {
    let left = count;
    for (let j = 0; j < NSTR; j++) { out[j] = Math.min(Math.floor(count * STRINGS[j].share), STRINGS[j].most || LMAX); left -= out[j]; }
    for (let j = NSTR - 1; left > 0; j = (j + NSTR - 1) % NSTR) if (out[j] < (STRINGS[j].most || LMAX)) { out[j]++; left--; }
    return out;
  }
  const PER = new Int32Array(NSTR);
  // Where string j's cord is at x when it hangs still: its height.
  function cordY(j, x) { const S = STRINGS[j], u = x / S.X; return S.y - S.sag * (1 - u * u); }
  // Where each place's lantern is to hang for the lantern count: along its string, how far below it, how large (a crowded string hangs
  // every other lantern lower, and no lantern is so large that it touches a neighbour at its own height), and which band it hears.
  function hang(st) {
    perString(st.count, PER);
    for (let j = 0; j < NSTR; j++) {
      const S = STRINGS[j], m = PER[j], gap = m > 0 ? 2 * S.span / m : 2 * S.span, staggered = gap < STAGGER[0] * LR;
      // the nearest neighbour at the same height (both moved toward each other as far as they may be), and how large a lantern may be to
      // keep STAGGER[2] from it
      const row = (staggered ? 2 : 1) * gap - STAGGER[3] * gap, most = 0.5 * (row - STAGGER[2]);
      // how large a lantern may be drawn on a small canvas: as large as keeps it clear of its neighbours, on a string that is not staggered
      // (on one that is, no larger than the least a lantern is, so each is drawn at its own size); each lantern's own share of it is
      // followed by a spring as the count changes (wideFor, stepLanterns), and a string with none left keeps its last
      if (m > 0) st.most[j] = staggered ? 0.92 * LR : most;
      st.rowBy[j] = staggered ? 2 : 1;   // a lantern's neighbours in its row: the next but one on a staggered string
      for (let q = 0; q < LMAX; q++) {
        const s = j * LMAX + q;
        if (q >= m) { st.lOn[s] = 0; continue; }
        const h1 = hash01(j * 104729 + 3, q * 2 + 1), h2 = hash01(j * 104729 + 5, q * 2 + 2), h3 = hash01(j * 104729 + 7, q * 2 + 3);
        const big = h2 < BIG[0], R = Math.min(LR * (0.92 + 0.14 * h3) * (big ? BIG[1] : 1) * (j === 0 ? 1.05 : 1), most);
        const x = -S.span + gap * (q + 0.5) + (h1 - 0.5) * STAGGER[3] * gap;
        if (!st.lOn[s]) { st.lOn[s] = 1; if (st.grow[s] <= 0) { st.lx[s] = x; st.lr[s] = R; } }
        st.tx[s] = x; st.tr[s] = R;
        if (st.grow[s] <= 0) { st.wide[s] = wideFor(st, j, s); st.vlx[s] = 0; st.vlr[s] = 0; st.vWide[s] = 0; }
        st.tdrop[s] = HANG[0] + (q % 2) * HANG[1] + HANG[2] * h2 + (big ? HANG[3] : 0) + (staggered && q % 2 ? STAGGER[1] * LR : 0);
        st.bp[s] = clamp((x / S.span * 0.5 + 0.5) * VOICES - 0.5, 0, VOICES - 1);
        if (st.grow[s] <= 0) st.drop[s] = st.tdrop[s];
      }
    }
  }
  // Where string j's cord is at x, swaying, into out (from `at`).
  function cordAt(st, j, x, out, at) {
    const S = STRINGS[j], u = x / S.X, w = Math.max(0, 1 - u * u), t = st.clock, g = 1 + STR_SWAY[3] * st.gust;
    out[at] = x; out[at + 1] = cordY(j, x) + STR_SWAY[0] * w * Math.sin(0.7 * t + j * 2.1);
    out[at + 2] = S.z + w * (STR_SWAY[1] * Math.sin(0.43 * t + j * 1.7) + STR_SWAY[2] * Math.sin(1.1 * t + j)) * g;
    return out;
  }
  const CP = new Float64Array(3), HDIR = new Float64Array(3);
  // Which way a lantern swung by ax and az hangs from its cord, into out: straight down turned by az about the street's depth, then by ax
  // about across it (as it is drawn: turned by ax, then az, then its own yaw).
  function hangDir(ax, az, out) {
    out[0] = Math.sin(az); out[1] = -Math.cos(az) * Math.cos(ax); out[2] = -Math.cos(az) * Math.sin(ax);
    return out;
  }
  // How much larger lantern s of string j may be drawn on a small canvas: as large as its neighbours allow (the string's most), up to the
  // most any canvas draws it (SMALL) and the string's own most. Followed by st.wide.
  const wideFor = (st, j, s) => Math.min(SMALL[1], STRINGS[j].big || SMALL[1], Math.max(1, st.most[j] / st.lr[s]));
  // How large lantern s of string j is drawn on a canvas kS smaller than the usual: up to kS times larger, as far as st.wide allows.
  const drawnR = (st, j, s, kS) => st.lr[s] * Math.min(kS, st.wide[s]) * ease(st.grow[s]);
  // How far lantern s is drawn swung to the side on a canvas kS smaller: its own swing, eased off so that no part of it (down to the foot
  // of its tassel) goes more than SWING[5] of the way to either neighbour in its row, as they are drawn there. Only to the side do two
  // lanterns of a string come together; away from the street they keep their distance.
  function sideOf(st, s, kS) {
    const j = Math.floor(s / LMAX), by = st.rowBy[j], R = drawnR(st, j, s, kS);
    let room = Infinity;
    for (let k = -1; k <= 1; k += 2) {
      const n = s + k * by;
      if (n < j * LMAX || n >= (j + 1) * LMAX || st.grow[n] <= 0) continue;
      room = Math.min(room, Math.abs(st.lx[s] - st.lx[n]) - R - drawnR(st, j, n, kS));
    }
    if (room === Infinity) return st.az[s];
    const L = st.drop[s] + SHAPE_R[1] * R, reach = SWING[5] * Math.max(0, room);
    const most = reach >= L ? Math.PI / 2 : Math.max(1e-3, Math.asin(reach / L));
    return most * Math.tanh(st.az[s] / most);
  }
  // Where each lantern is: where it hangs from (`top`, its hanger's foot) and the middle of its paper (`mid`), swung by its swing.
  function poseLanterns(st) {
    for (let s = 0; s < SLOTS; s++) {
      if (st.grow[s] <= 0) continue;
      const j = Math.floor(s / LMAX);
      cordAt(st, j, st.lx[s], CP, 0);
      const d = st.drop[s], m = d + SHAPE_R[0] * st.lr[s];
      // swung about where it hangs on the cord, down along hangDir (to the side as sideOf draws it, ax away from the street)
      hangDir(st.ax[s], sideOf(st, s, 1), HDIR);
      const o = 3 * s;
      st.top[o] = CP[0] + HDIR[0] * d; st.top[o + 1] = CP[1] + HDIR[1] * d; st.top[o + 2] = CP[2] + HDIR[2] * d;
      st.mid[o] = CP[0] + HDIR[0] * m; st.mid[o + 1] = CP[1] + HDIR[1] * m; st.mid[o + 2] = CP[2] + HDIR[2] * m;
    }
  }
  // The mean gap between the score of the lantern i places from the dimmest and its neighbours' each side (n of them, sorted, n over 1).
  function gapAt(sorted, n, i) {
    const lo = Math.max(0, i - 1), hi = Math.min(n - 1, i + 1);
    return (sorted[hi] - sorted[lo]) / (hi - lo);
  }
  // A lantern's band's row, between the two bands it sits between.
  function rowAt(st, bp) {
    const b0 = Math.floor(bp), f = bp - b0, b1 = Math.min(VOICES - 1, b0 + 1);
    return st.rows[b0] * (1 - f) + st.rows[b1] * f;
  }
  // One step of the lanterns: hung or taken down, eased to their places; lit by the voice (how many is the level's, which is the shape's);
  // flared by the celebration; swung by the wind and by lighting up.
  function stepLanterns(st, how) {
    if (st.count !== st.hungFor) { hang(st); st.hungFor = st.count; }
    const k = 1 - Math.exp(-LOOK_RATE * STEP), kg = 1 - Math.exp(-GROW_RATE * STEP), t = st.clock;
    let n = 0;
    // on each string: whether a lantern taken down is still drawn (MAKE_ROOM[0]), and how far the furthest staying is from its place, or
    // drawn larger (on the smallest canvas) than it will be
    st.going.fill(0); st.away.fill(0);
    for (let s = 0; s < SLOTS; s++) {
      if (st.grow[s] <= 0) continue;
      const j = Math.floor(s / LMAX);
      if (!st.lOn[s]) { if (st.grow[s] > MAKE_ROOM[0]) st.going[j] = 1; }
      else st.away[j] = Math.max(st.away[j], Math.abs(st.lx[s] - st.tx[s]), st.lr[s] * (st.wide[s] - wideFor(st, j, s)));
    }
    for (let s = 0; s < SLOTS; s++) {
      const on = st.lOn[s], j = Math.floor(s / LMAX);
      if (!on && st.grow[s] <= 0) continue;
      // grown in once the rest are (all but) in their places, and moved to its place once those taken down are (all but) gone
      if (!on || st.away[j] <= MAKE_ROOM[1]) st.grow[s] += (on - st.grow[s]) * kg;
      if (Math.abs(on - st.grow[s]) < 1e-4) st.grow[s] = on;
      if (st.grow[s] <= 0) { st.glow[s] = EMBER; st.flare[s] = 0; st.ax[s] = 0; st.az[s] = 0; st.vax[s] = 0; st.vaz[s] = 0; continue; }
      // to its place and its size, each by a spring (so none starts or stops at once), and how much larger it may be drawn on a small
      // canvas toward what its neighbours allow
      if (on && !st.going[j]) {
        spring(st.lx, st.vlx, s, st.tx[s], LOOK_RATE); st.drop[s] = toward(st.drop[s], st.tdrop[s], k); spring(st.lr, st.vlr, s, st.tr[s], SIZE_RATE);
        spring(st.wide, st.vWide, s, wideFor(st, j, s), SIZE_RATE);
      } else { st.vlx[s] = 0; st.vlr[s] = 0; st.vWide[s] = 0; }
      // its score: its band's row, its own mark, its wander, and more while it is lit
      st.score[s] = rowAt(st, st.bp[s]) + SCORE[0] * st.mark[s] + SCORE[1] * Math.sin(SCORE[2] * t + st.ph[s]) + (st.want[s] > 0.5 ? SCORE[3] : 0);
      if (!how.mic) st.score[s] = Math.sin(0.9 * t - st.bp[s] * 0.8) + SCORE[0] * st.mark[s];
      if (on) st.ranked[n++] = st.score[s];
    }
    st.lanterns = n;
    // the share lit, and the mark it sets: the score the share's lantern has (those over it lit)
    const q = how.mic ? st.answer * st.talk * clamp(SHARE[0] + SHARE[1] * st.sea + SHARE[2] * st.lift, 0, SHARE[3]) : how.idle ? IDLE_SHARE * st.answer : 0;
    st.share = q;
    let mark = Infinity, w = SCORE[4];
    if (n > 0 && q > 0) {
      const sorted = st.ranked;
      sorted.fill(Infinity, n); sorted.sort();   // the places past the last lantern sort to the end, so no new list is made each step
      // where the share's edge falls among the lanterns, counted from the dimmest: about q times n of them are over it
      const at = n - q * n - EDGE[0];
      // how wide the edge is: SCORE[4], or as wide as the scores lie apart there if that is wider (each lantern's mean gap to the next
      // each side, followed between two lanterns), so with few lanterns, far apart, the next lantern starts to light as the one before
      // fills, and every one of them follows the voice; past the ends, the mark goes on by as many edges a place as SCORE[4]'s EDGE[1]
      if (n > 1) { const a = clamp(at, 0, n - 1), i0 = Math.min(n - 2, Math.floor(a)), f = a - i0; w = Math.max(SCORE[4], gapAt(sorted, n, i0) * (1 - f) + gapAt(sorted, n, i0 + 1) * f); }
      if (at <= 0) mark = sorted[0] + at * EDGE[1] * w / SCORE[4];
      else if (at >= n - 1) mark = sorted[n - 1] + (at - n + 1) * EDGE[1] * w / SCORE[4];
      else { const i0 = Math.floor(at), f = at - i0; mark = sorted[i0] * (1 - f) + sorted[i0 + 1] * f; }
    }
    st.mark0 = mark; st.edgeW = w;
    const fl = st.stage === BANG || st.stage === HOLD, since = t - st.at;
    let lit = 0, best = -1, bestE = 0;
    for (let s = 0; s < SLOTS; s++) {
      if (st.grow[s] <= 0) continue;
      const j = Math.floor(s / LMAX), on = st.lOn[s];
      st.want[s] = on && mark < Infinity ? sstep(mark - w, mark + w, st.score[s]) : 0;
      const before = st.glow[s];
      st.glow[s] = follow(st.glow[s], EMBER + (1 - EMBER) * st.want[s], GLOW_RATE[0], GLOW_RATE[1]);
      // the celebration's flare, rippling out from the middle (an accent's kick is put on it as it is drawn: dress)
      const reached = fl && since >= FLARE[2] * Math.abs(st.lx[s]) / STRINGS[j].span;
      const fb = st.flare[s];
      st.flare[s] = settle(follow(st.flare[s], reached ? 1 : 0, FLARE[0], FLARE[1]));
      // its swing: a pendulum, pushed by the wind and by lighting up, never further than SWING[4]
      const wind = SWING[2] * (Math.sin(0.37 * t + st.ph[s]) + 0.6 * Math.sin(0.83 * t + 2 * st.ph[s])) * (1 + 2 * st.gust);
      const rise = Math.max(0, st.glow[s] - before) + 0.6 * Math.max(0, st.flare[s] - fb);
      st.vax[s] += (-SWING[0] * SWING[0] * st.ax[s] - SWING[1] * st.vax[s] + wind + SWING[3] * 60 * rise * st.push[s] * 0.6) * STEP;
      st.vaz[s] += (-SWING[0] * SWING[0] * st.az[s] - SWING[1] * st.vaz[s] + 0.7 * wind + SWING[3] * 60 * rise * st.push[s]) * STEP;
      st.ax[s] += st.vax[s] * STEP; st.az[s] += st.vaz[s] * STEP;
      if (Math.abs(st.ax[s]) > SWING[4]) { st.ax[s] = Math.sign(st.ax[s]) * SWING[4]; st.vax[s] = 0; }
      if (Math.abs(st.az[s]) > SWING[4]) { st.az[s] = Math.sign(st.az[s]) * SWING[4]; st.vaz[s] = 0; }
      if (on && st.glow[s] > 0.5) lit++;
      // the brightest, which pulls the dragon's look: one glowing or flared over LOOK[5], the one pulling now ranked 0.12 brighter, so that
      // the look does not flit between two alike
      const g = Math.max(st.glow[s], st.flare[s]), e = on && g > LOOK[5] ? g + (s === st.brightest ? 0.12 : 0) : 0;
      if (e > bestE) { bestE = e; best = s; }
    }
    st.lit = lit;
    st.brightest = best;
    poseLanterns(st);
  }

  // ── The dragon ──────────────────────────────────────────────────────────────
  // Where the loop is at phi, into out: phi 0 at the front (moving right), a quarter turn at the right (moving away), half a turn at the back.
  function loopAt(phi, out) {
    const c = Math.cos(phi), s = Math.sin(phi), ax = LOOP.AXF + (LOOP.AXB - LOOP.AXF) * 0.5 * (1 - c);
    out[0] = ax * s; out[1] = LOOP.Y0 - LOOP.BY * c + LOOP.AY * Math.sin(2 * phi + 0.7); out[2] = LOOP.Z0 + LOOP.AZ * c;
    return out;
  }
  const LA = new Float64Array(3), LB = new Float64Array(3);
  function pushHist(st, x, y, z) {
    st.hHead = (st.hHead + 1) % HIST; st.hx[st.hHead] = x; st.hy[st.hHead] = y; st.hz[st.hHead] = z; st.hCount = Math.min(HIST, st.hCount + 1);
  }
  // How far along the loop each of LOOP_N + 1 places round it is from phi 0 (the loop as loopAt has it, in straight pieces), so that a place
  // can be found by how far along the loop it is: sOf(phi), and phiAt(how far) back.
  const LOOP_N = 720, LOOP_S = new Float64Array(LOOP_N + 1);
  { const A = new Float64Array(3), B = new Float64Array(3); loopAt(0, A);
    for (let i = 1; i <= LOOP_N; i++) { loopAt(TAU * i / LOOP_N, B); LOOP_S[i] = LOOP_S[i - 1] + Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); A.set(B); } }
  function sOf(phi) { const u = (((phi % TAU) + TAU) % TAU) / TAU * LOOP_N, i = Math.min(LOOP_N - 1, Math.floor(u)); return LOOP_S[i] + (LOOP_S[i + 1] - LOOP_S[i]) * (u - i); }
  function phiAt(len) {
    const L = LOOP_S[LOOP_N]; len = ((len % L) + L) % L;
    let lo = 0, hi = LOOP_N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (LOOP_S[m] <= len) lo = m; else hi = m; }
    return TAU * (lo + (len - LOOP_S[lo]) / (LOOP_S[lo + 1] - LOOP_S[lo])) / LOOP_N;
  }
  // Where the pearl wants to be, into out: ahead of the head along the loop and over it, PEARL[0] ahead and as far again as it lags behind
  // where it wants to be at the head's speed (following at PEARL[3], it keeps PEARL[0] ahead however fast the head goes, round the loop's
  // tight ends as well as along it); over the coil while the dragon coils: rising toward the coil's top as the coil's pull comes in, and
  // setting off across to it once the pull is PEARL_WAY[0] in (so that a pearl round the loop's end from the head as the thump comes waits
  // for the head to turn in before it crosses its way); as the dragon uncoils, leaving the coil over PEARL_WAY[1] seconds for where it will
  // lead the head from the loop's back, where the dragon takes up its loop again.
  function pearlOn(st, out) {
    const ph = st.uncoil === 1 ? Math.PI : st.phi, v = st.speed * (1 + SPEED[3] * awayAt(ph));
    loopAt(phiAt(sOf(ph) + PEARL[0] + v / PEARL[3]), LA);
    const w = st.uncoil ? Math.min(ease(st.pw), ease(st.coilW)) : ease(st.coilW), t = st.clock;
    const across = st.uncoil ? w : ease(clamp((st.coilW - PEARL_WAY[0]) / (1 - PEARL_WAY[0]), 0, 1));
    const cy = COIL.HIGH + COIL.PEARL - 0.5 * (1 - ease(st.coilT / COIL.RISE_T)) + 0.08 * Math.sin(3 * t);
    out[0] = LA[0] + (COIL.X - LA[0]) * across; out[1] = LA[1] + PEARL[1] + PEARL[2] * Math.sin(2.1 * t) + (cy - LA[1] - PEARL[1]) * w; out[2] = LA[2] + 0.1 + (COIL.Z - LA[2] - 0.1) * across;
    return out;
  }
  // How far the head is running away from the street (0 to 1) at phi.
  function awayAt(phi) {
    loopAt(phi - 0.01, LA); loopAt(phi + 0.01, LB);
    const dx = LB[0] - LA[0], dy = LB[1] - LA[1], dz = LB[2] - LA[2];
    return Math.max(0, -dz / (Math.hypot(dx, dy, dz) || 1));
  }
  const TGT = new Float64Array(3), VO = new Float64Array(3), VN = new Float64Array(3);
  // Where the dragon gets in to the coil (half-way in), coming in from where the loop has the target now as stepDragon brings it (at the
  // dragon's speed now, the climb's bottom at yB): how long after now, and at what angle about the coil's middle; into PLAN.
  const PLAN = new Float64Array(2);
  function planIn(st, yB) {
    let phi = st.phi, angL = st.angL, theta = st.theta, inY = 0, inR = 0, t = 0;
    while (inR < 0.5 && t < 5) {
      loopAt(phi - 0.005, LA); loopAt(phi + 0.005, LB);
      const dl = Math.hypot(LB[0] - LA[0], LB[1] - LA[1], LB[2] - LA[2]) / 0.01;
      phi += st.speed * (1 + SPEED[3] * awayAt(phi)) / Math.max(0.5, dl) * STEP;
      loopAt(phi, LB);
      const ax = LB[0] - COIL.X, az = (LB[2] - COIL.Z) / COIL.RZ, rL = Math.hypot(ax, az), dL = wrapPi(Math.atan2(az, ax) - angL);
      angL += dL; t += STEP;
      inY = Math.min(1, inY + COIL.VY * STEP / (1.5 * Math.max(0.3, Math.abs(yB - LB[1]))));
      if (inY >= COIL.LAND) inR = Math.min(1, inR + COIL.VIN * STEP / (1.5 * Math.max(0.5, rL - COIL.R)));
      const wR = ease(inR);
      theta += (1 - wR) * dL - wR * COIL.TURN * STEP * Math.min(1, COIL.CAP / (rL + (COIL.R - rL) * wR));
    }
    PLAN[0] = t; PLAN[1] = theta;
    return PLAN;
  }
  // One step of the dragon: its speed and waves follow the level, it goes round its loop (or climbs its coil), its head follows as a spring
  // and lays its trail; it looks where it is going, turned toward the viewer and the brightest lantern; its jaw follows the syllables.
  function stepDragon(st, warm) {
    const lvl = warm ? 0 : st.sea, sy = warm ? 0 : st.lift * st.gate;
    st.speed = follow(st.speed, SPEED[0] + SPEED[1] * lvl + SPEED[2] * sy, 1.8, 0.7);
    loopAt(st.phi - 0.005, LA); loopAt(st.phi + 0.005, LB);
    const dl = Math.hypot(LB[0] - LA[0], LB[1] - LA[1], LB[2] - LA[2]) / 0.01;
    st.phi += st.speed * (1 + SPEED[3] * awayAt(st.phi)) / Math.max(0.5, dl) * STEP;
    if (st.phi > TAU) { st.phi -= TAU; }
    loopAt(st.phi, TGT);
    // the coil round the pearl: the target is turned about the coil's middle (its depth taken as RZ of its width) the way the loop goes
    // round it, its distance from the middle and its height eased from the loop's to the coil's, so that it never comes inside the turns
    st.coilW = follow(st.coilW, st.coilOn, COIL.IN, COIL.OUT);
    if (st.coilW < 1e-3 && !st.coilOn) { st.coilW = 0; st.uncoil = 0; }
    let wT = 0;
    if (st.coilW > 0 && st.uncoil !== 2) {
      const ax = TGT[0] - COIL.X, az = (TGT[2] - COIL.Z) / COIL.RZ, rL = Math.hypot(ax, az);
      const dL = wrapPi(Math.atan2(az, ax) - st.angL); st.angL += dL;
      let rr, y, wY;
      if (st.uncoil === 1) {
        // uncoiling: on round the way it climbed, out past its turns, then up to the loop's back, at the dragon's speed; there it goes
        // on round the loop, and the coil's look (its stillness, jaw and pearl) eases off from then
        // (getting going over GO); what is left of the step that joins the loop is taken on round it
        const wide = COIL.R + COIL.WIDE * sstep(0, COIL.WIDEN, st.exit0 - st.theta), go = sstep(0, COIL.GO, st.clock - st.unAt);
        const dth = go * st.speed * STEP / (wide * Math.hypot(Math.sin(st.theta), COIL.RZ * Math.cos(st.theta))), over = Math.max(0, st.thetaJ - (st.theta - dth));
        st.theta = Math.max(st.thetaJ, st.theta - dth);
        rr = COIL.R + COIL.WIDE * sstep(0, COIL.WIDEN, st.exit0 - st.theta);
        loopAt(Math.PI, LB);
        y = COIL.HIGH + (LB[1] - COIL.HIGH) * ease((st.exit0 - st.theta - COIL.WIDEN) / (st.exit0 - st.thetaJ - COIL.WIDEN));
        wT = 1; wY = 1;
        if (st.theta === st.thetaJ) {
          loopAt(Math.PI - 0.005, LA); loopAt(Math.PI + 0.005, LB);
          const dlJ = Math.hypot(LB[0] - LA[0], LB[1] - LA[1], LB[2] - LA[2]) / 0.01;
          st.uncoil = 2; st.coilOn = 0; st.phi = Math.PI + (dth > 0 ? over / dth : 0) * st.speed * (1 + SPEED[3] * awayAt(Math.PI)) / Math.max(0.5, dlJ) * STEP;
        }
      } else {
        // coming in and climbing: on round the loop while it comes down (or up) to the climb's bottom, at VY at most; then in to the
        // coil at VIN at most, going round no faster than CAP over its distance from the middle allows; round at TURN, slowing to a stop
        // at END over STOP; and up the coil as it goes round, PITCH a turn, to HIGH at the climb's end
        if (st.coilOn) {
          st.coilT += STEP;
          const yC = COIL.HIGH - COIL.PITCH * clamp(st.theta - st.thetaEnd, 0, st.part) / TAU;
          st.inY = Math.min(1, st.inY + COIL.VY * STEP / (1.5 * Math.max(0.3, Math.abs(yC - TGT[1]))));
          if (st.inY >= COIL.LAND) st.inR = Math.min(1, st.inR + COIL.VIN * STEP / (1.5 * Math.max(0.5, rL - COIL.R)));
          const wR = ease(st.inR), r0 = rL + (COIL.R - rL) * wR, left = Math.max(0, st.theta - st.thetaEnd);
          st.theta = Math.max(st.thetaEnd, st.theta + (1 - wR) * dL - wR * COIL.TURN * Math.min(1, Math.sqrt(left / COIL.STOP)) * STEP * Math.min(1, COIL.CAP / r0));
        }
        y = COIL.HIGH - COIL.PITCH * clamp(st.theta - st.thetaEnd, 0, st.part) / TAU;
        rr = rL + (COIL.R - rL) * ease(st.inR); wY = ease(st.inY); wT = wY;
      }
      if (st.uncoil === 2) loopAt(st.phi, TGT); else {
        TGT[0] = COIL.X + rr * Math.cos(st.theta); TGT[1] += (y - TGT[1]) * wY; TGT[2] = COIL.Z + COIL.RZ * rr * Math.sin(st.theta);
      }
    }
    // back on its loop, the coil's way of following eases off with the coil's look
    if (st.uncoil === 2) wT = ease(st.coilW);
    // the head follows, as a spring, and lays its trail; in the coil it is told how its target goes (wT of it) and aims a step behind it,
    // so that once on it, it keeps to it exactly, a step late, however it turns or brakes: it never runs past where the climb stops nor
    // creeps back; as wT eases off it falls behind only as it eases
    const k2 = SPRING * SPRING, k1 = 2 * SPRING, p = st.hp, v = st.hv, tg = st.tgt, tvl = st.tvel, first = st.hCount === 0;
    VO[0] = v[0]; VO[1] = v[1]; VO[2] = v[2];
    for (let a = 0; a < 3; a++) {
      const tv = first ? 0 : (TGT[a] - tg[a]) / STEP;
      let u = v[a] - wT * tvl[a];
      u += (k2 * (TGT[a] - wT * tv * STEP - p[a]) - k1 * u) * STEP;
      v[a] = u + wT * tv; tg[a] = TGT[a]; tvl[a] = tv;
    }
    st.wT = wT;
    // coming in to the coil (where it never stops) it turns no more sharply than BEND, so the body it lays there is never creased
    const sn = Math.hypot(v[0], v[1], v[2]), so = Math.hypot(VO[0], VO[1], VO[2]);
    if (st.coilOn && !st.uncoil && st.inR < 1 && sn > 1e-6 && so > 1e-6 && (v[0] * VO[0] + v[1] * VO[1] + v[2] * VO[2]) / (sn * so) < Math.cos(Math.min(Math.PI, sn * STEP / BEND))) {
      for (let a = 0; a < 3; a++) { VO[a] /= so; VN[a] = v[a] / sn; }
      turnToward(VO, VN, sn * STEP / BEND, VN);
      for (let a = 0; a < 3; a++) v[a] = VN[a] * sn;
    }
    for (let a = 0; a < 3; a++) p[a] += v[a] * STEP;
    if (st.hCount === 0) pushHist(st, p[0], p[1], p[2]);
    let gx = p[0] - st.hx[st.hHead], gy = p[1] - st.hy[st.hHead], gz = p[2] - st.hz[st.hHead], gl = Math.hypot(gx, gy, gz);
    while (gl >= DS) { const f = DS / gl; pushHist(st, st.hx[st.hHead] + gx * f, st.hy[st.hHead] + gy * f, st.hz[st.hHead] + gz * f); gx = p[0] - st.hx[st.hHead]; gy = p[1] - st.hy[st.hHead]; gz = p[2] - st.hz[st.hHead]; gl = Math.hypot(gx, gy, gz); }
    // the waves along the body
    st.amp = follow(st.amp, (WAVE[0] + WAVE[1] * lvl) * (1 - st.coilW), 2, st.coilOn ? 3 : 0.8);
    st.wave = (st.wave + TAU * (WAVE[3] + WAVE[4] * lvl) * STEP) % (TAU * 1000);
    st.rear = follow(st.rear, st.coilOn && !st.uncoil && st.inR >= 1 && st.theta - st.thetaEnd < COIL.REAR ? 1 : 0, 2, 1.2);
    if (!warm) lookStep(st);
  }
  // Which way the head is going: from a point of its trail about a ring behind, into out.
  function goingOf(st, out) {
    const back = Math.min(st.hCount - 1, 6), i = (st.hHead - back + HIST) % HIST;
    let fx = st.hp[0] - st.hx[i], fy = st.hp[1] - st.hy[i], fz = st.hp[2] - st.hz[i];
    const fl = Math.hypot(fx, fy, fz);
    if (fl < 1e-6) { out[0] = 1; out[1] = 0; out[2] = 0; return out; }
    out[0] = fx / fl; out[1] = fy / fl; out[2] = fz / fl;
    return out;
  }
  // Where the head is drawn: on its trail, reared in the coil, into out.
  function headAt(st, out) {
    const r = ease(st.rear);
    out[0] = st.hp[0]; out[1] = st.hp[1] + COIL.UP * r; out[2] = st.hp[2] + COIL.FWD * r;
    return out;
  }
  const HD = new Float64Array(3), GO = new Float64Array(3), WANT = new Float64Array(3), LO = new Float64Array(3);
  // The head's look: toward the viewer and the brightest lantern (or, coiled, the viewer), never more than NECK from the way it is going;
  // and the face as drawn, turned to it.
  function lookStep(st) {
    goingOf(st, GO); headAt(st, HD);
    let cx = CAM0[0] - HD[0], cy = CAM0[1] - HD[1], cz = CAM0[2] - HD[2];
    const cl = Math.hypot(cx, cy, cz); cx /= cl; cy /= cl; cz /= cl;
    let wx = LOOK[0] * cx, wy = LOOK[0] * cy, wz = LOOK[0] * cz, pull = 0;
    if (st.coilW < 0.3 && st.brightest >= 0) {
      const o = 3 * st.brightest;
      let lx = st.mid[o] - HD[0], ly = st.mid[o + 1] - HD[1], lz = st.mid[o + 2] - HD[2];
      const ll = Math.hypot(lx, ly, lz) || 1; lx /= ll; ly /= ll; lz /= ll;
      pull = LOOK[1]; wx += pull * lx; wy += pull * ly; wz += pull * lz;
    }
    st.lookW = follow(st.lookW, pull > 0 ? 1 : 0, LOOK[3], LOOK[4]);
    // the look, as wanted: the viewer, and the lantern as far as its pull has come in
    wx = LOOK[0] * cx + (wx - LOOK[0] * cx) * st.lookW; wy = LOOK[0] * cy + (wy - LOOK[0] * cy) * st.lookW; wz = LOOK[0] * cz + (wz - LOOK[0] * cz) * st.lookW;
    const wl = Math.hypot(wx, wy, wz) || 1; WANT[0] = wx / wl; WANT[1] = wy / wl; WANT[2] = wz / wl;
    // no further round than NECK from the way it is going, wherever it is: in the coil too, so that coming in, climbing and uncoiling it
    // looks where it goes as it travels (held at the top, the viewer is well within NECK of the way it was going, and it faces them)
    neckToward(GO, WANT, NECK, WANT);
    // the look follows that; where what it wants is round behind the look (as the viewer passes behind the head from one side to the other
    // at the loop's right end), toward the way it is going as well, as much as the two are more than square, so that the look, followed
    // straight across, comes round by the head's front (followed straight across from one side of the neck to the other alone, it shrinks
    // to what little of it is not across, its rise over the way it goes, and the face goes up after it, over the head)
    const lb = Math.hypot(st.look[0], st.look[1], st.look[2]) || 1, back = Math.max(0, -(st.look[0] * WANT[0] + st.look[1] * WANT[1] + st.look[2] * WANT[2]) / lb);
    for (let a = 0; a < 3; a++) LO[a] = st.look[a] / lb;
    for (let a = 0; a < 3; a++) st.look[a] = follow(st.look[a], WANT[a] + back * GO[a], LOOK[2], LOOK[2]);
    // the look, following, turns no faster than LOOK_TURN[0]; and it is held to the neck too: as the way it goes turns faster than its
    // look can follow, it is turned with it
    const ll = Math.hypot(st.look[0], st.look[1], st.look[2]) || 1;
    for (let a = 0; a < 3; a++) WANT[a] = st.look[a] / ll;
    turnToward(LO, WANT, LOOK_TURN[0] * STEP, WANT);
    neckToward(GO, WANT, NECK, WANT);
    for (let a = 0; a < 3; a++) st.look[a] = WANT[a] * ll;
    // at the loop's ends, where the face is to turn is raised or lowered as far as it must to keep the head clear of the string of
    // firecrackers there: for the face as drawn only, not kept in the look
    headClear(st, WANT);
    // the face as drawn turns to that no faster than LOOK_TURN[1], in every stage (so that where what it wants goes round behind the head
    // from one side to the other, and the look, followed straight across, swings through its middle, the head comes round by its front at
    // a pace, and nothing it does snaps it round)
    turnToward(st.face, WANT, LOOK_TURN[1] * STEP, st.face);
  }
  // The parts of the head that reach furthest from it, as headParts makes them, in its own measure (ahead, up, to the side, radius): its
  // nose, its antlers' tips and tine, its skull, cheeks, snout and its snout's end (alike either side, so held on the side toward the
  // string); and the jaw's (JAW_SOLID, its lower jaw and chin, alike either side too; and every beard from its root to its tip, as thick
  // as its root, each at its own side: the three under the chin are not alike either side, the longest hanging to one).
  const BEARD_ENDS = BEARDS.map((b) => { const n = Math.hypot(...b.dir); return [...b.at, ...b.at.map((x, i) => x + b.dir[i] / n * b.len), b.r]; });
  const HEAD_FAR = [[0.99, 0.14, 0, 0.18], [-1.05, 1.0, 0.33, 0.05], [-0.82, 1.05, 0.35, 0.06], [-0.42, 1.27, 0.38, 0.045], [-0.08, 0.12, 0, 0.42], [0.1, -0.02, 0.26, 0.2], [0.42, 0.04, 0, 0.27], [0.72, 0.06, 0, 0.22]];
  const HEAD_CLEAR = [0.15, 75 * RAD];   // the head is kept this far from a string of firecrackers, its face raised or lowered as far as this for it
  const CT = new Float64Array(3);
  // How far toward (ox, 0, oz) (level, of length one) the head as drawn (headInto) reaches beyond where it is, facing f.
  function reachTo(st, f, ox, oz) {
    const lift = HEAD_TILT[0] + HEAD_TILT[1] * ease(st.rear);
    let fx = f[0], fy = f[1] + lift, fz = f[2];
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let ux = -fx * fy, uy = 1 - fy * fy, uz = -fz * fy;
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const fo = fx * ox + fz * oz, uo = ux * ox + uz * oz, zo = (fy * uz - fz * uy) * ox + (fx * uy - fy * ux) * oz, so = Math.abs(zo);
    let r = -Infinity;
    for (const [px, py, pz, pr] of HEAD_FAR) r = Math.max(r, px * fo + py * uo + pz * so + pr);
    // the jaw's, the way out turned into its own measure
    const ja = jawOf(st), jc = Math.cos(ja), js = Math.sin(ja), jf = jc * fo + js * uo, ju = jc * uo - js * fo, j0 = JAW_AT[0] * fo + JAW_AT[1] * uo;
    for (const [x, y, z, sx, sy, sz] of JAW_SOLID) r = Math.max(r, j0 + x * jf + y * ju + z * so + Math.hypot(sx * jf, sy * ju, sz * so));
    for (const [ax, ay, az, bx, by, bz, br] of BEARD_ENDS) r = Math.max(r, j0 + Math.max(ax * jf + ay * ju + az * zo, bx * jf + by * ju + bz * zo) + br);
    return HEAD_AT[0] * fo + HS * r;
  }
  // Where the face is to turn, f, raised or lowered as little as it must, no further than HEAD_CLEAR[1], for the head as drawn to be
  // HEAD_CLEAR[0] clear of the string (the cord from the front string down to its lowest cracker hung, at the head's height, less a
  // cracker's half-length and radius): of the least raise and the least lowering that do, the one nearer where the face is drawn now, so
  // that it does not swing from the one to the other as the head turns behind it; with neither, raised as far as it goes facing out toward
  // the string, lowered (its antlers out) facing in.
  function headClear(st, f) {
    const side = HD[0] < 0 ? -1 : 1;
    if (side * HD[0] < CRACK.X - 4) return f;
    cordAt(st, 2, side * CRACK.X, CT, 0);
    const s0 = side > 0 ? CRACK.N : 0;
    let low = -1; for (let k = 0; k < CRACK.N; k++) if (st.hung[s0 + k] > 0) low = k;
    const q = 3 * (s0 + low), bx = low >= 0 ? st.cPos[q] : CT[0], by = low >= 0 ? st.cPos[q + 1] : CT[1] - CRACK.LEAD, bz = low >= 0 ? st.cPos[q + 2] : CT[2];
    const u = by < CT[1] ? clamp((CT[1] - HD[1]) / (CT[1] - by), 0, 1) : 1;
    let ox = CT[0] + (bx - CT[0]) * u - HD[0], oz = CT[2] + (bz - CT[2]) * u - HD[2];
    const D = Math.hypot(ox, oz) || 1; ox /= D; oz /= D;
    const room = D - 0.134 - HEAD_CLEAR[0];
    if (reachTo(st, f, ox, oz) <= room) return f;
    const h = Math.hypot(f[0], f[2]) || 1e-9, hx = f[0] / h, hz = f[2] / h, e0 = Math.atan2(f[1], h);
    const set = (e) => { const c = Math.cos(e); f[0] = hx * c; f[1] = Math.sin(e); f[2] = hz * c; };
    // the least raise and the least lowering that clear it (as far as HEAD_CLEAR[1] up or down at the most), each found by halving
    const least = (b) => {
      let a = e0; set(b); if (reachTo(st, f, ox, oz) > room) return null;
      for (let i = 0; i < 24; i++) { const m = 0.5 * (a + b); set(m); if (reachTo(st, f, ox, oz) > room) a = m; else b = m; }
      return b;
    };
    const up = least(Math.max(e0, HEAD_CLEAR[1])), down = least(Math.min(e0, -HEAD_CLEAR[1]));
    // of the two, the one nearer where the face is drawn now, so that as the head turns it does not swing from one to the other; with
    // neither, as far as it goes the way it faces the string
    const now = Math.atan2(st.face[1], Math.hypot(st.face[0], st.face[2]));
    set(up === null && down === null ? (hx * ox + hz * oz > 0 ? Math.max(e0, HEAD_CLEAR[1]) : Math.min(e0, -HEAD_CLEAR[1]))
      : up === null ? down : down === null ? up : Math.abs(up - now) <= Math.abs(down - now) ? up : down);
    return f;
  }
  const LOOK_TURN = [7, 6];                 // the look turns no faster than this (radians a second), and the face as drawn this, in every stage
  // The direction `from` turned toward `to` by at most `most` radians, into out (both unit).
  function turnToward(from, to, most, out) {
    const c = clamp(from[0] * to[0] + from[1] * to[1] + from[2] * to[2], -1, 1), a = Math.acos(c);
    if (a <= most) { out[0] = to[0]; out[1] = to[1]; out[2] = to[2]; return out; }
    // the part of `to` square to `from`
    let px = to[0] - c * from[0], py = to[1] - c * from[1], pz = to[2] - c * from[2];
    const pl = Math.hypot(px, py, pz);
    if (pl < 1e-6) { px = -from[2]; py = 0; pz = from[0]; } else { px /= pl; py /= pl; pz /= pl; }
    const cm = Math.cos(most), sm = Math.sin(most);
    const x = from[0] * cm + px * sm, y = from[1] * cm + py * sm, z = from[2] * cm + pz * sm;
    out[0] = x; out[1] = y; out[2] = z;
    return out;
  }
  // The way `go` turned toward `to` by at most `most` radians, as the head turns on its neck, into out (all unit). Where `to` is further
  // round than that, its rise or fall square to `go` is let go as it is further round (all of it NECK_LEVEL further), so that looking back
  // past its neck the head turns round to the side, level, never up over its back (where its open jaw would come down into its neck); and
  // where `to` is then less than NECK_SIDE to the side (straight behind), it is turned that much less far, so that as `to` goes round
  // behind it from one side to the other the head comes round by its front.
  const NECK_LEVEL = 20 * RAD, NECK_SIDE = 0.25;
  function neckToward(go, to, most, out) {
    const c = clamp(go[0] * to[0] + go[1] * to[1] + go[2] * to[2], -1, 1), ang = Math.acos(c), sl = Math.hypot(go[0], go[2]);
    if (ang <= most || sl < 1e-6) return turnToward(go, to, most, out);
    // the side (level, square to go) and the up square to both; to's part square to go along each, its rise let go further round
    const sx = -go[2] / sl, sz = go[0] / sl, ux = -sz * go[1], uy = sz * go[0] - sx * go[2], uz = sx * go[1];
    const a = to[0] * sx + to[2] * sz, b = (to[0] * ux + to[1] * uy + to[2] * uz) * (1 - sstep(most, most + NECK_LEVEL, ang));
    const k = Math.sin(most) / Math.max(Math.hypot(a, b), NECK_SIDE), cm = Math.cos(most);
    const x = go[0] * cm + (a * sx + b * ux) * k, y = go[1] * cm + b * uy * k, z = go[2] * cm + (a * sz + b * uz) * k, l = Math.hypot(x, y, z);
    out[0] = x / l; out[1] = y / l; out[2] = z / l;
    return out;
  }
  // How far (radians) the head faces from the viewer: the angle between its look and the way to the camera.
  function facingAngle(st) {
    headAt(st, HD);
    const cx = CAM0[0] - HD[0], cy = CAM0[1] - HD[1], cz = CAM0[2] - HD[2], cl = Math.hypot(cx, cy, cz);
    return Math.acos(clamp((st.face[0] * cx + st.face[1] * cy + st.face[2] * cz) / cl, -1, 1));
  }
  // The jaw: open with the syllables, wide in the coil, snapped by an accent.
  function stepJaw(st, how) {
    const t = st.clock;
    st.jawKick = settle(st.jawKick * Math.exp(-JAW[6] * STEP));
    st.jaw = follow(st.jaw, Math.min(1, JAW[0] + JAW[1] * (how.mic ? st.lift * st.gate : 0) + JAW[2] * st.coilW * (0.6 + 0.4 * Math.sin(2.2 * t)) + JAW[3] * st.jawKick), JAW[4], JAW[5]);
  }

  // ── Sparks ──────────────────────────────────────────────────────────────────
  const setCol = (arr, i, c, o) => { arr[3 * i] = c[o]; arr[3 * i + 1] = c[o + 1]; arr[3 * i + 2] = c[o + 2]; };
  const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));
  const GOLD = [255, 176, 40], GOLD_PALE = [255, 214, 120], FLASH_C = [255, 214, 150], RED = [214, 26, 30], RED2 = [240, 70, 50], GOLD_P1 = [255, 190, 50], GOLD_P2 = [242, 200, 96];
  const L_GOLD = lin(GOLD), L_GOLD_PALE = lin(GOLD_PALE), L_FLASH = lin(FLASH_C), L_RED = lin(RED), L_RED2 = lin(RED2), L_GOLD_P1 = lin(GOLD_P1), L_GOLD_P2 = lin(GOLD_P2);
  // A spark of this kind in the lowest free place (its flight to be set by the caller), or -1 when the pool is full.
  function spawn(st, kind) {
    for (let i = st.low; i < SPARKS; i++) {
      if (st.kind[i] !== DEAD) continue;
      st.low = i + 1; if (i >= st.hi) st.hi = i + 1; st.live++;
      st.kind[i] = kind; st.born[i] = st.n; st.age[i] = 0; st.life[i] = 1;
      const p = 3 * i;
      st.pos[p] = 0; st.pos[p + 1] = 0; st.pos[p + 2] = 0; st.vel[p] = 0; st.vel[p + 1] = 0; st.vel[p + 2] = 0; st.col[p] = 0; st.col[p + 1] = 0; st.col[p + 2] = 0;
      st.drag[i] = 1; st.fall[i] = 0; st.rad[i] = 0; st.bright[i] = 0; st.flick[i] = 0; st.seedf[i] = rand(st);
      return i;
    }
    st.low = SPARKS; st.dropped++;
    return -1;
  }
  function kill(st, i) {
    st.kind[i] = DEAD; st.live--;
    if (i < st.low) st.low = i;
  }
  // `count` sparks from (x, y, z), out every way at up to `speed`, lasting about `life`, of colour c (a quarter of them pale gold).
  function sparks(st, x, y, z, count, speed, life, c, kind, r, fall) {
    for (let q = 0; q < count; q++) {
      const j = spawn(st, kind);
      if (j < 0) return;
      const th = rand(st) * TAU, cz = rand(st) * 2 - 1, sq = Math.sqrt(1 - cz * cz), sp = speed * (0.45 + 0.55 * rand(st)), o = 3 * j;
      st.pos[o] = x; st.pos[o + 1] = y; st.pos[o + 2] = z;
      st.vel[o] = Math.cos(th) * sq * sp; st.vel[o + 1] = cz * sp * 0.9 + 0.3; st.vel[o + 2] = Math.sin(th) * sq * sp * 0.7;
      st.life[j] = life * (0.6 + 0.6 * rand(st)); st.drag[j] = 3.2; st.fall[j] = fall; st.rad[j] = r * (0.8 + 0.4 * rand(st)); st.bright[j] = 1;
      st.flick[j] = kind === GLITTER ? 10 + 10 * rand(st) : 0;
      setCol(st.col, j, rand(st) < 0.25 ? L_GOLD_PALE : c, 0);
    }
  }
  // A flash at (x, y, z): a spark of glow alone, and a light for the dragon, the paper and the smoke.
  function flash(st, x, y, z, size, life, strength) {
    const j = spawn(st, FLASH);
    if (j >= 0) { const o = 3 * j; st.pos[o] = x; st.pos[o + 1] = y; st.pos[o + 2] = z; st.life[j] = life; st.rad[j] = size; st.bright[j] = 2.2; setCol(st.col, j, L_FLASH, 0); }
    for (let k = 0; k < FLASHES; k++) {
      if (st.fOn[k]) continue;
      st.fOn[k] = 1; st.fPos[3 * k] = x; st.fPos[3 * k + 1] = y; st.fPos[3 * k + 2] = z; setCol(st.fCol, k, L_FLASH, 0); st.fBorn[k] = st.clock; st.fLife[k] = life * 2; st.fStr[k] = strength; st.flashes++;
      return;
    }
    st.flashesLost++;
  }
  // A flash's light, `age` seconds on: its strength falling to none at the end of its life.
  function flashLight(st, k, age) {
    const t = clamp(age / st.fLife[k], 0, 1);
    return st.fStr[k] * (1 - t) * (1 - t);
  }
  // How spark i looks `a` seconds into its life, into LK: its radius, the solid dot's opacity, its glow, its heat (the white core),
  // its streak (seconds of its flight), its glow's size (in its radii) and its colour.
  const LK = new Float64Array(9);
  function lookOf(st, i, a) {
    const kd = st.kind[i], life = st.life[i], t = life > 0 ? Math.min(1, a / life) : 1, p = 3 * i;
    let r = st.rad[i], solid = 0, glow = 0, heat = 0, streak = 0, halo = 4, b;
    if (kd === FLASH) { b = st.bright[i] * (1 - t) * (1 - t); glow = b; r *= 0.7 + 0.3 * t; halo = 1; }
    else {
      b = st.bright[i] * (1 - sstep(0.55, 1, t)) * Math.min(1, a / 0.03);
      if (st.flick[i] > 0) b *= ((st.seedf[i] * 7.1 + a * st.flick[i]) % 1) < 0.5 ? 1.2 : 0.15;
      solid = Math.min(1, b); glow = 0.8 * b; heat = 0.9 * Math.min(1, b); r *= 0.6 + 0.4 * Math.min(1, b); streak = 0.035; halo = 3.6;
    }
    LK[0] = r; LK[1] = solid; LK[2] = glow; LK[3] = heat; LK[4] = streak; LK[5] = halo; LK[6] = st.col[p]; LK[7] = st.col[p + 1]; LK[8] = st.col[p + 2];
    return LK;
  }
  // One step of every spark: it slows by drag toward the wind's push and falls (worked out exactly over the step), and goes out at the end of its life.
  function stepSparks(st) {
    const wx = st.wind * 0.3, n0 = st.hi;
    for (let i = 0; i < n0; i++) {
      const kd = st.kind[i];
      if (kd === DEAD || st.born[i] === st.n) continue;
      const age = (st.age[i] += STEP), p = 3 * i;
      if (age >= st.life[i]) { kill(st, i); continue; }
      const k = st.drag[i], e = Math.exp(-k * STEP), m = (1 - e) / k, ty = -1.6 * st.fall[i] / k;
      let v = st.vel[p]; st.pos[p] += wx * STEP + (v - wx) * m; st.vel[p] = wx + (v - wx) * e;
      v = st.vel[p + 1]; st.pos[p + 1] += ty * STEP + (v - ty) * m; st.vel[p + 1] = ty + (v - ty) * e;
      v = st.vel[p + 2]; st.pos[p + 2] += v * m; st.vel[p + 2] = v * e;
    }
    while (st.hi > 0 && st.kind[st.hi - 1] === DEAD) st.hi--;
    // the flashes' lights go when their life is over (their light is none by then)
    for (let k = 0; k < FLASHES; k++) if (st.fOn[k] && st.clock - st.fBorn[k] >= st.fLife[k]) { st.fOn[k] = 0; st.flashes--; }
  }

  // ── Paper: confetti and shreds ──────────────────────────────────────────────
  // A piece of paper in the lowest free place, or none when the pool is full.
  function paper(st, x, y, z, vx, vy, vz, kind, life, grow, drift) {
    for (let j = st.pLow; j < PAPERS; j++) {
      if (st.pOn[j]) continue;
      st.pLow = j + 1; if (j >= st.pHi) st.pHi = j + 1; st.papers++;
      const q = 3 * j;
      st.pOn[j] = 1; st.pPos[q] = x; st.pPos[q + 1] = y; st.pPos[q + 2] = z; st.pVel[q] = vx; st.pVel[q + 1] = vy; st.pVel[q + 2] = vz;
      const ax = rand(st) - 0.5, ay = rand(st) - 0.5, az = rand(st) - 0.5, al = Math.hypot(ax, ay, az) || 1;
      st.pAxis[q] = ax / al; st.pAxis[q + 1] = ay / al; st.pAxis[q + 2] = az / al; st.pAng[j] = rand(st) * TAU; st.pSpin[j] = (4 + 7 * rand(st)) * (rand(st) < 0.5 ? -1 : 1);
      st.pAge[j] = 0; st.pLife[j] = life; st.pKind[j] = kind; st.pPh[j] = rand(st) * TAU; st.pGrow[j] = grow; st.pDrift[j] = drift ? 1 : 0;
      st.pW[j] = kind === SHRED ? 0.06 + 0.03 * rand(st) : 0.11 + 0.05 * rand(st); st.pH[j] = kind === SHRED ? 0.032 + 0.02 * rand(st) : 0.065 + 0.025 * rand(st);
      setCol(st.pCol, j, kind === GOLD_P ? (rand(st) < 0.5 ? L_GOLD_P1 : L_GOLD_P2) : kind === SHRED ? L_RED : (rand(st) < 0.6 ? L_RED : L_RED2), 0);
      return j;
    }
    st.pLow = PAPERS; st.paperDropped++;
    return -1;
  }
  function confettiBurst(st, x, y, z, count, power) {
    for (let q = 0; q < count; q++) {
      const th = rand(st) * TAU, up = 0.2 + 0.8 * rand(st), sp = power * (0.3 + 0.7 * rand(st));
      paper(st, x + (rand(st) - 0.5) * 0.5, y + (rand(st) - 0.5) * 0.3, z + (rand(st) - 0.5) * 0.5, Math.cos(th) * sp * (1 - up * 0.45), up * sp * 0.9, Math.sin(th) * sp * 0.6, rand(st) < 0.45 ? GOLD_P : RED_P, 10 + 6 * rand(st), 0.12, false);
    }
  }
  // Confetti thrown over the street from above (the celebration's shower): it comes in over the top and flutters down.
  function confettiShower(st, count) {
    for (let q = 0; q < count; q++) paper(st, -10 + 20 * rand(st), 9.4 + 1.4 * rand(st), -2.5 + 5.5 * rand(st), (rand(st) - 0.5) * 1.2, -0.4 - 0.6 * rand(st), (rand(st) - 0.5) * 0.4, rand(st) < 0.45 ? GOLD_P : RED_P, 14 + 6 * rand(st), 0.3, false);
  }
  // A piece drifting down through a quiet street (`start`: anywhere in the air, as the scene begins).
  function drifter(st, start) {
    paper(st, -8.5 + 17 * rand(st), start ? 1.8 + 5.5 * rand(st) : 7.6 + 0.6 * rand(st), -0.5 + 4.5 * rand(st), 0, -0.2, 0, rand(st) < 0.5 ? GOLD_P : RED_P, 30, start ? 0.01 : 1.5, true);
  }
  // How large a piece is drawn `age` seconds into its life: it grows in, shrinks away near the ground and at the end of its life.
  function paperShow(st, j) {
    const age = st.pAge[j], life = st.pLife[j];
    return sstep(0, st.pGrow[j], age) * sstep(0.7, 1.9, st.pPos[3 * j + 1]) * (1 - sstep(life - 1, life, age));
  }
  // One step of the paper: a drag toward a slow fall, a flutter from side to side, the wind; each piece falls at its own pace and drifts its
  // own way, so a burst spreads out as it comes down. A piece goes at the end of its life or once it has shrunk away near the ground.
  function stepPaper(st) {
    const t = st.clock;
    let drifting = 0;
    for (let j = 0; j < st.pHi; j++) {
      if (!st.pOn[j]) continue;
      const q = 3 * j, age = (st.pAge[j] += STEP);
      if (age >= st.pLife[j] || st.pPos[q + 1] < 0.7) { st.pOn[j] = 0; st.papers--; if (j < st.pLow) st.pLow = j; continue; }
      if (st.pDrift[j]) drifting++;
      const k = st.pKind[j] === SHRED ? 2.6 : 2.3, e = Math.exp(-k * STEP), m = (1 - e) / k, ph = st.pPh[j];
      const own = (ph * 7.13) % 1, way = (ph * 3.71) % 1 - 0.5;
      const fl = Math.sin(t * (2.2 + 0.8 * own) + ph), tx = st.wind * 0.6 + 0.5 * fl + 0.7 * way, ty = -1.7 / k * (0.55 + 0.8 * own) * (0.8 + 0.4 * Math.abs(Math.cos(t * 2.6 + ph))), tz = 0.25 * Math.cos(t * 1.9 + ph) + 0.3 * way;
      let v = st.pVel[q]; st.pPos[q] += tx * STEP + (v - tx) * m; st.pVel[q] = tx + (v - tx) * e;
      v = st.pVel[q + 1]; st.pPos[q + 1] += ty * STEP + (v - ty) * m; st.pVel[q + 1] = ty + (v - ty) * e;
      v = st.pVel[q + 2]; st.pPos[q + 2] += tz * STEP + (v - tz) * m; st.pVel[q + 2] = tz + (v - tz) * e;
      st.pAng[j] = (st.pAng[j] + st.pSpin[j] * STEP) % TAU;
    }
    while (st.pHi > 0 && !st.pOn[st.pHi - 1]) st.pHi--;
    // in a quiet street a few pieces are always on the air
    if (st.stage === NONE && drifting < DRIFTERS[0] && rand(st) < DRIFTERS[1]) drifter(st, false);
  }

  // ── Smoke ───────────────────────────────────────────────────────────────────
  const SMOKE_IN = 0.25, SMOKE_OUT = 0.35, SMOKE_WEAR = 0.5, SMOKE_DRAG = 1.2, SMOKE_SPIN = 0.3, CLEARING = [1.2, 2.4];   // a puff comes in over this long, thins from this share of its life and wears into wisps; as the celebration clears, each puff goes within this long, over this long
  // A puff of smoke, in the lowest free place, or none when the pool is full.
  function puff(st, x, y, z, vx, vy, vz, s0, grow, peak, life) {
    for (let j = st.smLow; j < SMOKES; j++) {
      if (st.smOn[j]) continue;
      st.smLow = j + 1; if (j >= st.smHi) st.smHi = j + 1; st.smokes++;
      const q = 3 * j;
      st.smOn[j] = 1; st.smPos[q] = x; st.smPos[q + 1] = y; st.smPos[q + 2] = z; st.smVel[q] = vx; st.smVel[q + 1] = vy; st.smVel[q + 2] = vz;
      st.smAge[j] = 0; st.smLife[j] = life; st.smS0[j] = s0; st.smGrow[j] = grow; st.smPeak[j] = peak; st.smRise[j] = 0.1 + 0.08 * rand(st);
      st.smSeed[j] = rand(st); st.smSpin[j] = (rand(st) - 0.5) * 2 * SMOKE_SPIN; st.smDoom[j] = st.stage === CLEAR ? st.clock + CLEARING[0] * rand(st) : Infinity;
      return j;
    }
    st.smLow = SMOKES; st.smokeDropped++;
    return -1;
  }
  // One step of the smoke: each puff takes the wind's speed and rises a little, and goes at the end of its life (or as it clears).
  function stepSmoke(st) {
    const e = Math.exp(-SMOKE_DRAG * STEP), wind = st.wind;
    for (let j = 0; j < st.smHi; j++) {
      if (!st.smOn[j]) continue;
      const age = (st.smAge[j] += STEP);
      if (age >= st.smLife[j] || st.clock >= st.smDoom[j] + CLEARING[1]) { st.smOn[j] = 0; st.smokes--; if (j < st.smLow) st.smLow = j; continue; }
      const q = 3 * j;
      st.smVel[q] = wind + (st.smVel[q] - wind) * e; st.smVel[q + 1] = st.smRise[j] + (st.smVel[q + 1] - st.smRise[j]) * e; st.smVel[q + 2] *= e;
      st.smPos[q] += st.smVel[q] * STEP; st.smPos[q + 1] += st.smVel[q + 1] * STEP; st.smPos[q + 2] += st.smVel[q + 2] * STEP;
    }
    while (st.smHi > 0 && !st.smOn[st.smHi - 1]) st.smHi--;
  }
  // A puff's size and opacity `a` seconds into its life, at `clock`, into SM.
  const SM = new Float64Array(3);
  function puffLook(st, j, a, clock) {
    const life = st.smLife[j], doom = st.smDoom[j];
    SM[0] = st.smS0[j] + st.smGrow[j] * a / (1 + 0.15 * a);
    SM[1] = st.smPeak[j] * sstep(0, SMOKE_IN, a) * (1 - sstep(SMOKE_OUT * life, life, a)) * (doom === Infinity ? 1 : 1 - sstep(doom, doom + CLEARING[1], clock));
    SM[2] = SMOKE_WEAR * sstep(SMOKE_OUT * life, life, a);
    return SM;
  }

  // ── The firecrackers ────────────────────────────────────────────────────────
  // Where cracker k of string `side` (0 the left, 1 the right; k 0 the top) hangs, into out at `at`; which way it leans (-1 or 1).
  const CA = new Float64Array(3);
  function crackerAt(st, side, k, out, at) {
    const sw = st.swing, a = sw[4 * side], az = sw[4 * side + 2], x0 = (side ? 1 : -1) * CRACK.X;
    cordAt(st, 2, x0, CA, 0);
    const along = CRACK.LEAD + k * CRACK.GAP;
    out[at] = CA[0] + Math.sin(a) * along; out[at + 1] = CA[1] - Math.cos(a) * Math.cos(az) * along; out[at + 2] = CA[2] + Math.sin(az) * along;
    return k % 2 ? 1 : -1;
  }
  // The chain's timing for one string: each cracker's moment after the thump, bottom up, rattling (runs of quick bangs and short pauses),
  // the last by CRACK.END.
  function chain(st, side, t0) {
    const start = t0 + CRACK.FIRST + (side ? 0.03 : 0);
    let t = start, last = start, run = CRACK.RUN[0] + Math.floor(CRACK.RUN[1] * rand(st));
    for (let k = CRACK.N - 1; k >= 0; k--) {
      const c = side * CRACK.N + k;
      if (st.hung[c] < 1) continue;
      st.fireAt[c] = last = t;
      t += CRACK.EACH * (0.4 + 1.2 * rand(st));
      if (--run <= 0) { t += CRACK.PAUSE[0] + CRACK.PAUSE[1] * rand(st); run = CRACK.RUN[0] + Math.floor(CRACK.RUN[1] * rand(st)); }
    }
    const fit = (t0 + CRACK.END - start) / Math.max(last - start, 1e-9);
    if (fit < 1) for (let c = side * CRACK.N; c < (side + 1) * CRACK.N; c++) if (st.hung[c] >= 1) st.fireAt[c] = start + (st.fireAt[c] - start) * fit;
  }
  // How far string `side` may swing, into out: across the street and into it (radians), as CRACK.REACH has it for the string as long as
  // it is to its lowest cracker (one being hung again counted in as it grows): the room opens as the crackers go, and closes as the
  // string is hung again, a little each step.
  function swingRoom(st, side, out, at) {
    let L = CRACK.LEAD;
    for (let k = 0; k < CRACK.N; k++) { const h = st.hung[side * CRACK.N + k]; if (h > 0) L = Math.max(L, CRACK.LEAD + (k - 1 + Math.min(1, h)) * CRACK.GAP); }
    out[at] = Math.min(0.3, Math.asin(Math.min(1, CRACK.REACH[0] / L))); out[at + 1] = Math.min(0.25, Math.asin(Math.min(1, CRACK.REACH[1] / L)));
    return out;
  }
  // One step of the crackers: each string swings, as far as it has room to; a cracker whose moment has come bangs (a flash, sparks, fine
  // smoke and shreds, and its string jumps, as much less as its room is less); one being hung again grows in.
  const ROOM = new Float64Array(4);
  function stepCrackers(st) {
    const t = st.clock, sw = st.swing;
    for (let side = 0; side < 2; side++) {
      const o = 4 * side, sgn = side ? 1 : -1, r = 2 * side;
      swingRoom(st, side, ROOM, r);
      sw[o + 1] += (-2.2 * 2.2 * sw[o] - 0.9 * sw[o + 1] + 0.04 * Math.sin(0.5 * t + sgn) * (1 + 2 * st.gust)) * STEP; sw[o] = clamp(sw[o] + sw[o + 1] * STEP, -ROOM[r], ROOM[r]);
      sw[o + 3] += (-2.2 * 2.2 * sw[o + 2] - 0.9 * sw[o + 3] + 0.03 * Math.sin(0.41 * t + 2 * sgn)) * STEP; sw[o + 2] = clamp(sw[o + 2] + sw[o + 3] * STEP, -ROOM[r + 1], ROOM[r + 1]);
    }
    for (let c = 0; c < 2 * CRACK.N; c++) {
      const side = c >= CRACK.N ? 1 : 0, k = c - side * CRACK.N;
      crackerAt(st, side, k, st.cPos, 3 * c);
      if (st.fireAt[c] <= t && st.hung[c] > 0) {
        const x = st.cPos[3 * c], y = st.cPos[3 * c + 1], z = st.cPos[3 * c + 2];
        flash(st, x, y, z, 0.38 + 0.1 * rand(st), 0.11, 1.6);
        sparks(st, x, y, z, 6, 3.0, 0.3, L_GOLD, SPARK, 0.016, 0.7);
        for (let q = 0; q < 3; q++) puff(st, x + (rand(st) - 0.5) * 0.12, y + (rand(st) - 0.5) * 0.12, z, (rand(st) - 0.5) * 0.7, 0.15 + 0.35 * rand(st), (rand(st) - 0.5) * 0.3, 0.12 + 0.06 * rand(st), 0.3, 0.12 + 0.05 * rand(st), 5 + 4 * rand(st));
        for (let q = 0; q < 3; q++) paper(st, x, y, z, (rand(st) - 0.5) * 3, 0.5 + 1.5 * rand(st), (rand(st) - 0.5) * 1.5, SHRED, 6 + 4 * rand(st), 0.02, false);
        sw[4 * side + 1] += (rand(st) - 0.5) * 0.45 * ROOM[2 * side] / 0.3 - 0.08 * sw[4 * side]; sw[4 * side + 3] += (rand(st) - 0.5) * 0.35 * ROOM[2 * side + 1] / 0.25;
        st.hung[c] = 0; st.fireAt[c] = Infinity; st.fired++;
      } else if (st.hung[c] <= 0 && st.rehangAt[c] <= t) { st.hung[c] = 1e-3; st.rehangAt[c] = Infinity; }
      else if (st.hung[c] > 0 && st.hung[c] < 1) st.hung[c] = Math.min(1, st.hung[c] + STEP / CRACK.HANG_IN);
    }
  }
  // The strings are hung again, top first, over CRACK.REHANG.
  function rehang(st) {
    for (let c = 0; c < 2 * CRACK.N; c++) {
      if (st.hung[c] > 0) continue;
      const k = c % CRACK.N;
      st.rehangAt[c] = st.clock + CRACK.REHANG * k / CRACK.N;
    }
  }

  // ── The lights ──────────────────────────────────────────────────────────────
  // Every source's light this step: a lit lantern (its glow over its ember, or its flare) and each flash.
  function sourceLights(st) {
    for (let s = 0; s < SLOTS; s++) {
      st.cLight[s] = st.grow[s] > 0 ? st.grow[s] * Math.max(LAMP[0] * Math.max(0, st.glow[s] - EMBER) / (1 - EMBER), LAMP[1] * st.flare[s]) : 0;
    }
    for (let k = 0; k < FLASHES; k++) st.cLight[SLOTS + k] = st.fOn[k] ? flashLight(st, k, st.clock - st.fBorn[k]) : 0;
  }
  // When a source began: a flash's birth; a lantern is the same source for as long as it hangs (0).
  const bornOf = (st, c) => (c >= SLOTS ? st.fBorn[c - SLOTS] : 0);
  const sourceOn = (st, c) => (c >= SLOTS ? st.fOn[c - SLOTS] === 1 : st.grow[c] > 0);
  // A flash is new light until the lights are next shared out: born in this step, or between the last step and this one (an accent's).
  const fresh = (st, c) => c >= SLOTS && st.clock - st.fBorn[c - SLOTS] < 1.5 * STEP;
  // The lights (the fireworks' rule): the LIGHTS[0] brightest sources each hold one of the NL lights, and keep it (one holding a light ranks
  // as LIGHTS[1] times as bright). A light whose source is no longer among them fades out over LIGHTS[2] steps before another may take it,
  // and a source taking a free light fades in over as long. A new flash among them has its light at full at once (it is new light anyway),
  // if a light is free (first of all); a new flash not among them (a cracker's, while the flared lanterns hold the four) takes a light still
  // free all the same, at full, and fades out from there: each bang flickers on what is near it (a light held so is not ranked brighter for
  // it, unless its flash comes to be among them). No light is ever taken from another in one step.
  function stepLights(st) {
    sourceLights(st);
    const held = st.lHeld, rank = st.lRank, C = SLOTS + FLASHES;
    held.fill(-1); rank.fill(-1);
    for (let n = 0; n < NL; n++) {
      const c = st.lK[n];
      if (c < 0) continue;
      if (!sourceOn(st, c) || bornOf(st, c) !== st.lBorn[n]) { st.lK[n] = -1; st.lStep[n] = 0; st.lFlick[n] = 0; continue; }
      held[c] = n;
    }
    for (let m = 0; m < LIGHTS[0]; m++) {
      let best = -1, most = 0.01;
      for (let c = 0; c < C; c++) {
        const l = st.cLight[c];
        if (l <= 0.01) continue;
        let taken = false; for (let q = 0; q < m; q++) if (rank[q] === c) taken = true;
        if (taken) continue;
        const w = l * (held[c] >= 0 && !st.lFlick[held[c]] ? LIGHTS[1] : 1);
        if (w > most) { most = w; best = c; }
      }
      if (best < 0) break;
      rank[m] = best;
    }
    for (let n = 0; n < NL; n++) {
      const c = st.lK[n];
      if (c < 0) continue;
      let wanted = false; for (let q = 0; q < LIGHTS[0]; q++) if (rank[q] === c) wanted = true;
      if (wanted) { st.lFlick[n] = 0; if (st.lStep[n] < LIGHTS[2]) st.lStep[n]++; }
      else if (--st.lStep[n] === 0) { st.lK[n] = -1; st.lFlick[n] = 0; held[c] = -1; }
    }
    for (let born = 1; born >= 0; born--) {
      for (let q = 0; q < LIGHTS[0]; q++) {
        const c = rank[q];
        if (c < 0 || held[c] >= 0 || (fresh(st, c) ? 1 : 0) !== born) continue;
        let n = 0; while (n < NL && st.lK[n] >= 0) n++;
        if (n === NL) continue;
        st.lK[n] = c; st.lBorn[n] = bornOf(st, c); st.lStep[n] = born ? LIGHTS[2] : 1; st.lFlick[n] = 0; held[c] = n;
      }
    }
    for (let c = SLOTS; c < C; c++) {
      if (held[c] >= 0 || !st.fOn[c - SLOTS] || st.cLight[c] <= 0.01 || !fresh(st, c)) continue;
      let n = 0; while (n < NL && st.lK[n] >= 0) n++;
      if (n === NL) break;
      st.lK[n] = c; st.lBorn[n] = bornOf(st, c); st.lStep[n] = LIGHTS[2]; st.lFlick[n] = 1; held[c] = n;
    }
  }

  // ── The voice's sparks ──────────────────────────────────────────────────────
  // On a syllable, while the voice is answered: gold sparks under the lanterns of the band that leads, as many as Firework rate says.
  function popStep(st, how) {
    const t = st.clock;
    // with the mic off and Idle animation on, a pop now and then in place of the syllables
    const idle = !how.mic && how.idle && t >= st.nextIdle;
    if (idle) st.nextIdle = t + IDLE_POP[0] + IDLE_POP[1] * rand(st);
    // a syllable's beat is held until the shape shows (the gate comes up a few steps after the kit's beat), for POP_HOLD at most
    if (how.mic && how.beat) st.beatHeld = POP_HOLD;
    else st.beatHeld = how.mic ? Math.max(0, st.beatHeld - STEP) : 0;
    if (!(idle || (st.beatHeld > 0 && st.gate >= POP_GATE)) || st.stage !== NONE || st.lookRate <= 0) return;
    st.beatHeld = 0;
    st.pops++;
    const n = Math.round(POP[0] * st.lookRate * (POP[1] + POP[2] * rand(st)));
    if (n <= 0) return;
    let bb = 0; for (let b = 1; b < VOICES; b++) if (st.rows[b] > st.rows[bb]) bb = b;
    const j = Math.floor(rand(st) * NSTR), S = STRINGS[j], x = clamp((bb + 0.5) / VOICES * 2 - 1 + (rand(st) - 0.5) * 0.25, -0.92, 0.92) * S.span;
    const y = cordY(j, x) - 0.9 - 0.6 * rand(st);
    // under Firework rate 50 the flash shrinks with the sparks: its size as the root of the share (its area as the sparks), its light as it
    const kf = Math.min(1, st.lookRate);
    flash(st, x, y, S.z, 0.4 * Math.sqrt(kf), 0.14, 0.8 * kf);
    sparks(st, x, y, S.z, n, POP[3], POP[4], L_GOLD, GLITTER, 0.021, 0.45);
    st.popped += n;
  }

  // ── The celebration ─────────────────────────────────────────────────────────
  // A peak (a thump): while a celebration is on, or until the voice has been answered again for REST, it is an accent; any other peak is a
  // celebration. Says whether it was a celebration.
  function celebrate(st) {
    st.thumps++;
    if (st.stage !== NONE || st.clock < st.restUntil) { accent(st); return false; }
    st.celebrations++;
    st.stage = BANG; st.at = st.clock; st.stageAt = st.clock; st.accentsNow = 0; st.gustAim = 1;
    chain(st, 0, st.clock); chain(st, 1, st.clock);
    st.cDone.fill(0); st.sDone.fill(0);
    // the dragon climbs round its pearl, at the loop's middle, the way the loop goes round it: on round the loop while it comes down (or
    // up) to the climb's bottom, then in, then up the coil at TURN to END, facing the street. Where it gets in is planned (twice: with the
    // climb's bottom at its usual height, then at the one that gives); from there it climbs to END as far round as it can without its
    // bottom coming lower than the floor below (within a turn of the most it may); the way in is kept at the climb's bottom.
    st.coilOn = 1; st.uncoil = 0; st.coilT = 0; st.inY = 0; st.inR = 0;
    loopAt(st.phi, LB);
    st.theta = st.angL = Math.atan2((LB[2] - COIL.Z) / COIL.RZ, LB[0] - COIL.X);
    // how low the climb may start: FLOOR[1] where the thump finds the head at the loop's very back (there it climbs nine tenths of a turn
    // or more, so its tail is off the way in before its head comes back by to join the loop), FLOOR[0] everywhere else (a climb from lower
    // comes in low and near enough to the viewer for its beards to reach the foot of the picture), eased between a little way round
    const fr = sstep(-0.95, -0.8, Math.cos(st.phi + 0.2)), floor = COIL.FLOOR[1] + (COIL.FLOOR[0] - COIL.FLOOR[1]) * fr;
    const most = (COIL.HIGH - floor) / COIL.PITCH * TAU, least = most - TAU;
    let yB = COIL.HIGH - COIL.PITCH * (most - 0.5 * TAU) / TAU;
    for (let pass = 0; pass < 2; pass++) {
      planIn(st, yB);
      const x = PLAN[1] - least - COIL.END;
      st.thetaEnd = PLAN[1] - least - (x % TAU + TAU) % TAU;
      st.part = PLAN[1] - st.thetaEnd; yB = COIL.HIGH - COIL.PITCH * st.part / TAU;
    }
    return true;
  }
  // celebrate()'s, for a peak while a celebration is on or in its rest: the dragon snaps its jaw and the pearl throws gold glitter and a
  // little confetti (the lanterns flare a little more while the celebration is on): at most one each ACCENT[0], ACCENT[1] in all for a
  // celebration and its rest. It never makes the celebration longer.
  function accent(st) {
    if (st.clock - st.lastAccent < ACCENT[0] || st.accentsNow >= ACCENT[1]) { st.accentsHeld++; return; }
    st.accents++; st.accentsNow++; st.lastAccent = st.clock;
    const p = st.pearl;
    confettiBurst(st, p[0], p[1] + 0.2, p[2], 30, 2.4);
    sparks(st, p[0], p[1], p[2], 24, 2.8, 0.8, L_GOLD, GLITTER, 0.022, 0.5);
    flash(st, p[0], p[1], p[2], 0.6, 0.16, 1.2);
    st.jawKick = 1;
    if (st.stage === BANG || st.stage === HOLD) st.flareKick = 1;
  }
  // The page stopped drawing for a while: the street keeps what it has; if the shatter machine started again (`reset`), that is counted.
  function heedGap(st, reset) {
    if (reset) st.restarts++;
  }
  // The shatter machine (helix.js) hears the peaks, by DNA's rule: the raw input at or over the threshold with the mic on, one each 0.6 s at
  // most. Its pieces are never let come home (no calm wait is long enough), so after its first shatter every peak it hears is a 'jostle':
  // whether it is in pieces or whole decides nothing here, and each peak it hears is celebrate()'s. Its own mic-open rule (no peak heard
  // until the mic has been on 0.4 s) holds only while it is whole, so it is kept here: until the mic has been on MIC_REARM since it last came
  // on (or since this machine was made, as at page load), the machine is shown no peak. A pop as the mic opens starts nothing and adds
  // nothing, after a celebration as before the first. (How long the mic has been on is kept for each machine, not in the street.) The
  // machine starts again, whole, if the page stopped drawing for a second while it was in pieces (counted); if the mic has been on 0.4 s
  // all the same (kept here, from the frames that saw it off and the capture's word that it opened anew: micOpening), the machine is then
  // told its own wait is past and shown the frame's peak again: a thump as the page draws again, or just after, is heard; if it opened
  // anew in the stall, a pop as it opened is not. Says what the machine said (a thump on the frame of the stall: 'shatter').
  // The page's capture says 'acquiring' (a 'timbre:mic' event) each time it opens the mic anew, at once, even while the page draws nothing
  // (a hidden source): each is counted (micOpening), and a machine that has not seen the latest counts its mic as coming on at the frame
  // that first sees it (that frame's time not counted). So a mic closed and opened again while no frame saw it off still waits its
  // MIC_REARM of scene time from the first frame drawn after, a stall or not. A frame that sees the mic off is kept as such (-1), and the
  // first frame after it that sees it on is likewise not counted: the mic may have come on at the very end of that frame's time (as much
  // as 0.1 s after a stall), so it too waits its MIC_REARM from the frame it is first seen on.
  let micOpens = 0;
  const micSeen = new WeakMap();
  function micOpening() { micOpens++; }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('timbre:mic', (e) => { if (e && e.detail && e.detail.state === 'acquiring') micOpening(); });
  const micOnFor = new WeakMap();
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
    if (event === 'shatter' || event === 'jostle') celebrate(st);
    else if (event === 'reset') {
      heedGap(st, true);
      if (ask.live) {
        const dt = ask.dt; ask.dt = MIC_REARM; ask.peak = 0; machine.step(ask);
        ask.dt = 0; ask.peak = on < MIC_REARM ? 0 : peak; const again = machine.step(ask);
        ask.dt = dt; ask.peak = peak;
        if (again === 'shatter') { celebrate(st); return again; }
      }
    }
    return event;
  }
  // One step of the celebration: the confetti that is due; the chain done, the coil holds; at CLEAR_AT the smoke clears, the dragon
  // uncoils and the crackers are hung again; CLEAR_S later the voice is answered again, and for REST a peak is an accent.
  function celebStep(st) {
    const t = st.clock;
    st.flareKick = settle(st.flareKick * Math.exp(-3 * STEP));   // an accent's kick on the lanterns' flare fades at 3 a second
    if (st.stage !== NONE) {
      const since = t - st.at;
      for (let k = 0; k < CONFETTI.length; k++) {
        if (st.cDone[k] || since < CONFETTI[k][0]) continue;
        st.cDone[k] = 1;
        const atPearl = k === CONFETTI.length - 1, x = atPearl ? st.pearl[0] : CONFETTI[k][1], y = atPearl ? st.pearl[1] + 0.2 : CONFETTI[k][2], z = atPearl ? st.pearl[2] : CONFETTI[k][3];
        confettiBurst(st, x, y, z, CONFETTI[k][4], 5.2);
        flash(st, x, y, z, 0.9, 0.2, 1.4);
        sparks(st, x, y, z, 26, 3.0, 0.9, L_GOLD, GLITTER, 0.022, 0.5);
      }
      for (let k = 0; k < SHOWER[2]; k++) {
        if (st.sDone[k] || since < SHOWER[0] + SHOWER[1] * k) continue;
        st.sDone[k] = 1; confettiShower(st, SHOWER[3]);
      }
      if (st.stage === BANG && since >= CELEB.HOLD_AT) { st.stage = HOLD; st.stageAt = t; }
      if (st.stage === HOLD && since >= CELEB.CLEAR_AT) {
        // the smoke clears, the dragon uncoils (on round the coil, out past its turns, up to the loop's back) and the crackers are hung again
        st.stage = CLEAR; st.stageAt = t; st.rehung = 0;
        for (let j = 0; j < st.smHi; j++) if (st.smOn[j]) st.smDoom[j] = t + CLEARING[0] * rand(st);
        st.uncoil = 1; st.exit0 = st.theta; st.unAt = t;
        let gap = ((st.theta + 0.5 * Math.PI) % TAU + TAU) % TAU;   // on to the coil's back, next round (time to widen first): the loop's back
        if (gap < COIL.WIDEN + 1) gap += TAU;
        st.thetaJ = st.theta - gap;
      }
      if (st.stage === CLEAR && !st.rehung && t - st.stageAt >= CELEB.REHANG_AT) { st.rehung = 1; rehang(st); }
      if (st.stage === CLEAR && t - st.stageAt >= CELEB.CLEAR_S) { st.stage = NONE; st.resumes++; st.restUntil = t + REST; }
    }
    // how much the lanterns answer the voice: not in the celebration, easing back after it
    st.answer = follow(st.answer, st.stage === NONE ? 1 : 0, CELEB.ANSWER[0], CELEB.ANSWER[1]);
  }

  // ── The step ────────────────────────────────────────────────────────────────
  // One step. `how`: mic, idle (whether the mic is on, and Idle animation), level and flame (the kit's), beat (a syllable this step), bands
  // (each voice's loudness, 0 to 1), and the settings: count (lanterns), alpha and inner (the dragon), rate (Firework rate's share), drift.
  function stepStreet(st, how) {
    st.clock += STEP; st.n++;
    hear(st, how);
    looks(st, how);
    levels(st, how);
    celebStep(st);
    stepLanterns(st, how);
    stepDragon(st, false);
    stepJaw(st, how);
    stepPearl(st, false);
    stepPoles(st, false);
    stepCrackers(st);
    popStep(st, how);
    how.beat = false;
    stepSparks(st);
    stepPaper(st);
    stepSmoke(st);
    stepLights(st);
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most (what is left of a longer frame is let go).
  function advance(st, dt, how) {
    st.left += dt;
    let n = 0;
    while (st.left >= STEP / 2 && n < STEPS_MAX) { stepStreet(st, how); st.left -= STEP; n++; }
    if (st.left >= STEP / 2) st.left = 0;
    return n;
  }
  // The street as the scene starts: the dragon has been going round its loop for a while, and a few pieces of paper are drifting down.
  function warmUp(st) {
    for (let i = 0; i < 900; i++) { st.clock += STEP; stepDragon(st, true); stepPearl(st, true); }
    goingOf(st, st.look); st.face.set(st.look);
    nowHead(st); clearOfHead(st.pearl, NOW.head, NOW.jaw, PEARL_R + PEARL_GAP); stepPoles(st, true);
    for (let c = 0; c < 2 * CRACK.N; c++) crackerAt(st, c >= CRACK.N ? 1 : 0, c % CRACK.N, st.cPos, 3 * c);
    for (let i = 0; i < 16; i++) drifter(st, true);
    st.clock = 0;
  }

  // ── What is drawn ───────────────────────────────────────────────────────────
  const CORD_SEG = 48;                      // each string is drawn as so many straight pieces
  const CORDS = NSTR * CORD_SEG + LMAX + 2; // pieces of cord: the strings, the lanterns' hangers, the firecrackers' strings
  const CORD_W = [0.016, 0.008, 0.009];     // the cords' half-widths: a string, a hanger, a firecracker string (never under CORD_PX of a pixel)
  const CORD_PX = 0.6;
  const WSEG = 22, WSIDES = 6;              // the whiskers: points along each, sides round it
  const SMALL = [520, 1.5];                 // on a canvas under this high, lanterns (as far as their neighbours allow), paper and crackers are drawn larger, as the square root of how much smaller, up to this
  const HEAD_AT = [0.15, 0.08], HEAD_TILT = [0.1, 0.25];   // the head is drawn this far ahead of where it is and this high; its snout raised this much, and this more reared
  // How much larger things are drawn on a canvas `ch` high.
  function smallOf(ch) { return clamp(Math.sqrt(SMALL[0] / Math.max(ch, 1)), 1, SMALL[1]); }
  // The arrays and numbers dress() fills. The lanterns: a matrix each (as three.js keeps them, by columns), and its glow, flare, seed and
  // growth; their halos (where, size; colour), and the middle of each lantern's paper as drawn, by its place (where its light is); the
  // cords (each piece's ends and half-width, and its kind); the crackers' matrices; the
  // dragon's rings (middles, frames, radii), its body, fringe, crest and whiskers as points and normals, its head's and tail's matrices,
  // its jaw, its poles, its pearl; the paper's matrices and colours; the sparks' and the smoke's lists; the lights.
  function createSheet() {
    const vb = NR * (NS + 1), vw = 2 * WSEG * (WSIDES + 1);
    return {
      lanM: new Float32Array(16 * LMAX), lanG: new Float32Array(4 * LMAX), lanS: new Int16Array(LMAX).fill(-1), lanN: 0,
      halo: new Float32Array(4 * (LMAX + 1)), haloC: new Float32Array(3 * (LMAX + 1)), lanMid: new Float64Array(3 * SLOTS),
      cA: new Float32Array(4 * CORDS), cB: new Float32Array(4 * CORDS), cordN: 0,
      crM: new Float32Array(16 * 2 * CRACK.N), crN: 0,
      rc: new Float64Array(3 * NR), rt: new Float64Array(3 * NR), ru: new Float64Array(3 * NR), rs: new Float64Array(3 * NR), rr: new Float64Array(NR),
      body: new Float32Array(3 * vb), bodyN: new Float32Array(3 * vb), fringe: new Float32Array(3 * 4 * NR), fringeN: new Float32Array(3 * 4 * NR), fin: new Float32Array(3 * 2 * NR), finN: new Float32Array(3 * 2 * NR),
      whisk: new Float32Array(3 * vw), whiskN: new Float32Array(3 * vw), head: new Float32Array(16), headP: new Float64Array(3), jaw: 0, tail: new Float32Array(16), poles: new Float32Array(16 * (POLES + 1)),
      pearl: new Float64Array(3), heat: 0, spin: 0, flick: new Float64Array(4),
      pM: new Float32Array(16 * PAPERS), pC: new Float32Array(3 * PAPERS), pN: 0,
      iA: new Float32Array(4 * SPARKS), iB: new Float32Array(4 * SPARKS), iC: new Float32Array(4 * SPARKS), iD: new Float32Array(4 * SPARKS), top: 0,
      smPos: new Float32Array(3 * SMOKES), smSize: new Float32Array(SMOKES), smAlpha: new Float32Array(SMOKES), smInfo: new Float32Array(3 * SMOKES), smTop: 0,
      lp: new Float64Array(4 * NL), lc: new Float64Array(3 * NL), lit: new Int16Array(NL),
      orbit: 0, alpha: 1, inner: 0, kS: 1,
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
  // A lantern's turn: about across the street by ax, then about its depth by az, then about its own axis by yaw (so it hangs along hangDir).
  function lanternTurn(ax, az, yaw, R) {
    const ca = Math.cos(ax), sa = Math.sin(ax), cz = Math.cos(az), sz = Math.sin(az), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const a10 = sz * cy, a12 = sz * sy;
    R[0] = cz * cy; R[1] = -sz; R[2] = cz * sy;
    R[3] = ca * a10 + sa * sy; R[4] = ca * cz; R[5] = ca * a12 - sa * cy;
    R[6] = sa * a10 - ca * sy; R[7] = sa * cz; R[8] = sa * a12 + ca * cy;
    return R;
  }
  // three.js's turn for the Euler angles (x, y, z) in the order XYZ, into R.
  function eulerXYZ(x, y, z, R) {
    const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z), ae = a * e, af = a * f, be = b * e, bf = b * f;
    R[0] = c * e; R[1] = -c * f; R[2] = d;
    R[3] = af + be * d; R[4] = ae - bf * d; R[5] = -b * c;
    R[6] = bf - ae * d; R[7] = be + af * d; R[8] = a * c;
    return R;
  }
  // The turn by `ang` about the unit axis (x, y, z), into R.
  function axisTurn(x, y, z, ang, R) {
    const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
    R[0] = t * x * x + c; R[1] = t * x * y - s * z; R[2] = t * x * z + s * y;
    R[3] = t * x * y + s * z; R[4] = t * y * y + c; R[5] = t * y * z - s * x;
    R[6] = t * x * z - s * y; R[7] = t * y * z + s * x; R[8] = t * z * z + c;
    return R;
  }
  // A point through the matrix m (by columns, at o), into out at at.
  function through(m, o, x, y, z, out, at) {
    out[at] = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12]; out[at + 1] = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13]; out[at + 2] = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14];
    return out;
  }
  // A tube along the points pts (n of them), its radius from r0 to r1, `sides` round: its points and normals into pos and nor from o.
  function tubeInto(pos, nor, o0, pts, n, r0, r1, sides) {
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let tx = pts[3 * b] - pts[3 * a], ty = pts[3 * b + 1] - pts[3 * a + 1], tz = pts[3 * b + 2] - pts[3 * a + 2];
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let ux = 0, uy = 1;
      if (Math.abs(ty) > 0.9) { ux = 1; uy = 0; }
      const d = ux * tx + uy * ty;
      let nx = ux - tx * d, ny = uy - ty * d, nz = -tz * d;
      const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, r = r0 + (r1 - r0) * i / (n - 1);
      for (let j = 0; j <= sides; j++) {
        const an = j / sides * TAU, c = Math.cos(an), s = Math.sin(an), ex = nx * c + bx * s, ey = ny * c + by * s, ez = nz * c + bz * s, o = o0 + 3 * (i * (sides + 1) + j);
        pos[o] = pts[3 * i] + ex * r; pos[o + 1] = pts[3 * i + 1] + ey * r; pos[o + 2] = pts[3 * i + 2] + ez * r;
        nor[o] = ex; nor[o + 1] = ey; nor[o + 2] = ez;
      }
    }
  }
  const waveAt = (st, sArc) => st.amp * Math.sin(TAU * sArc / WAVE[2] - st.wave);
  // The body's rings along the head's trail behind it: their middles (the waves added, and near the head its rearing), their frames (the
  // way toward the head, up, the side) and their radii.
  function spineOf(out, st) {
    const rc = out.rc, rt = out.rt, ru = out.ru, rs = out.rs, rr = out.rr, rear = ease(st.rear);
    let idx = st.hHead, ax = st.hp[0], ay = st.hp[1], az = st.hp[2], bx = st.hx[idx], by = st.hy[idx], bz = st.hz[idx], seg = Math.hypot(bx - ax, by - ay, bz - az), acc = 0, walked = 0;
    for (let i = 0; i < NR; i++) {
      const sArc = S0 + i * BODY_LEN / (NR - 1);
      while (acc + seg < sArc && walked < st.hCount - 1) {
        acc += seg; ax = bx; ay = by; az = bz; idx = (idx - 1 + HIST) % HIST; bx = st.hx[idx]; by = st.hy[idx]; bz = st.hz[idx]; seg = Math.hypot(bx - ax, by - ay, bz - az); walked++;
      }
      const f = seg > 1e-6 ? clamp((sArc - acc) / seg, 0, 1) : 0, o = 3 * i, w = rear * (1 - ease(i / NECK_RINGS)), fr = i / (NR - 1);
      rc[o] = ax + (bx - ax) * f; rc[o + 1] = ay + (by - ay) * f + waveAt(st, sArc) + COIL.UP * w; rc[o + 2] = az + (bz - az) * f + COIL.FWD * w;
      rr[i] = BODY_R * (0.88 + 0.12 * sstep(0, 0.08, fr)) * (1 - 0.86 * sstep(0.55, 1, fr)) * (0.95 + 0.07 * Math.pow(Math.sin(Math.PI * sArc / 0.78), 2));
    }
    for (let i = 0; i < NR; i++) {
      const a = Math.max(0, i - 1), b = Math.min(NR - 1, i + 1), o = 3 * i;
      let tx = rc[3 * a] - rc[3 * b], ty = rc[3 * a + 1] - rc[3 * b + 1], tz = rc[3 * a + 2] - rc[3 * b + 2];
      const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      let ux = -tx * ty, uy = 1 - ty * ty, uz = -tz * ty;
      const ul = Math.hypot(ux, uy, uz);
      if (ul < 1e-6) { ux = 1; uy = 0; uz = 0; } else { ux /= ul; uy /= ul; uz /= ul; }
      rt[o] = tx; rt[o + 1] = ty; rt[o + 2] = tz; ru[o] = ux; ru[o + 1] = uy; ru[o + 2] = uz;
      rs[o] = ty * uz - tz * uy; rs[o + 1] = tz * ux - tx * uz; rs[o + 2] = tx * uy - ty * ux;
    }
  }
  const RM = new Float64Array(9), PT = new Float64Array(3 * WSEG), DP = new Float64Array(3);
  const HOT = lin([255, 120, 40]), FLARE_C = lin([255, 186, 70]);
  const HALO = [0.3, 1.8, 1.4];             // a lantern's halo: this bright times its glow squared, this many radii across and this many more as it glows
  // Piece c of cord into out: its ends, its half-width and its kind (0 a string, 1 a lantern's hanger, 2 a firecracker string). The next piece.
  function cordInto(out, c, x0, y0, z0, x1, y1, z1, w, kind) {
    const o = 4 * c;
    out.cA[o] = x0; out.cA[o + 1] = y0; out.cA[o + 2] = z0; out.cA[o + 3] = w; out.cB[o] = x1; out.cB[o + 1] = y1; out.cB[o + 2] = z1; out.cB[o + 3] = kind;
    return c + 1;
  }
  // Everything that changes, into out, for a canvas `kS` times smaller than the usual (smallOf), drawn as far on as the street is ahead of
  // its steps (`left`) where things fly.
  function dress(out, st, kS) {
    const left = st.left, t = st.clock + left;
    out.kS = kS; out.alpha = st.lookAlpha; out.inner = st.lookInner; out.orbit = orbitAt(t, st.lookDrift);
    // the lanterns, their halos and their hangers; the strings
    let n = 0, c = 0;
    for (let j = 0; j < NSTR; j++) {
      const S = STRINGS[j];
      for (let q = 0; q < CORD_SEG; q++) {
        cordAt(st, j, -S.X + 2 * S.X * q / CORD_SEG, CP, 0); cordAt(st, j, -S.X + 2 * S.X * (q + 1) / CORD_SEG, DP, 0);
        c = cordInto(out, c, CP[0], CP[1], CP[2], DP[0], DP[1], DP[2], CORD_W[0], 0);
      }
    }
    for (let s = 0; s < SLOTS && n < LMAX; s++) {
      if (st.grow[s] <= 0) continue;
      const j = Math.floor(s / LMAX), g = ease(st.grow[s]), R = drawnR(st, j, s, kS), side = sideOf(st, s, kS), d = st.drop[s];
      // hung from its cord, swung as it is drawn at this size
      cordAt(st, j, st.lx[s], CP, 0);
      hangDir(st.ax[s], side, HDIR);
      const tx = CP[0] + HDIR[0] * d, ty = CP[1] + HDIR[1] * d, tz = CP[2] + HDIR[2] * d;
      setMatrix(out.lanM, 16 * n, lanternTurn(st.ax[s], side, st.yaw[s], RM), R, R, R, tx, ty, tz);
      // its flare, and an accent's kick on top
      const fl = st.flare[s] * (1 + FLARE[3] * st.flareKick);
      out.lanG[4 * n] = st.glow[s]; out.lanG[4 * n + 1] = fl; out.lanG[4 * n + 2] = st.ph[s] / TAU; out.lanG[4 * n + 3] = g;
      out.lanS[n] = s;
      // its halo, round the middle of its paper: warm as it glows, gold as it flares
      const gl = Math.max(st.glow[s], fl) * g, hk = HALO[0] * gl * gl * (1 - 0.3 * fl), m = SHAPE_R[0] * R;
      const mx = tx + HDIR[0] * m, my = ty + HDIR[1] * m, mz = tz + HDIR[2] * m;
      out.halo[4 * n] = mx; out.halo[4 * n + 1] = my; out.halo[4 * n + 2] = mz; out.halo[4 * n + 3] = gl > 0.02 ? R * (HALO[1] + HALO[2] * gl) : 0;
      out.haloC[3 * n] = hk; out.haloC[3 * n + 1] = (0.3 * (1 - fl) + 0.5 * fl) * hk; out.haloC[3 * n + 2] = (0.1 * (1 - fl) + 0.12 * fl) * hk;
      out.lanMid[3 * s] = mx; out.lanMid[3 * s + 1] = my; out.lanMid[3 * s + 2] = mz;
      c = cordInto(out, c, CP[0], CP[1], CP[2], tx, ty, tz, CORD_W[1] * Math.max(g, 0.3), 1);
      n++;
    }
    for (let q = n; q < out.lanN; q++) { out.halo[4 * q + 3] = 0; out.lanS[q] = -1; }
    out.lanN = n;
    // the pearl's halo, the last
    const A = st.lookAlpha, heat = 0.7 + 0.3 * Math.sin(t * 7) * Math.sin(t * 3.1) + 0.6 * st.coilW;
    out.pearl[0] = st.pearl[0]; out.pearl[1] = st.pearl[1]; out.pearl[2] = st.pearl[2]; out.heat = heat; out.spin = (t * 1.3) % TAU;
    for (let k = 0; k < 4; k++) out.flick[k] = TAU * ((t * (0.37 + 0.21 * k)) % 1);
    out.halo[4 * LMAX] = st.pearl[0]; out.halo[4 * LMAX + 1] = st.pearl[1]; out.halo[4 * LMAX + 2] = st.pearl[2]; out.halo[4 * LMAX + 3] = A > 0.004 ? (1.3 + 0.5 * st.coilW) * (0.8 + 0.4 * st.lookInner) : 0;
    const ph = 0.55 * A * heat;
    out.haloC[3 * LMAX] = ph; out.haloC[3 * LMAX + 1] = 0.62 * ph; out.haloC[3 * LMAX + 2] = 0.3 * ph;
    // the firecrackers: a herringbone of red crackers down each string, swinging with it, grown in as they are hung again
    let cn = 0;
    const kC = Math.min(kS, 1.3);
    for (let side = 0; side < 2; side++) {
      let low = -1;
      for (let k = 0; k < CRACK.N; k++) {
        const cc = side * CRACK.N + k, h = st.hung[cc];
        if (h <= 0) continue;
        const lean = k % 2 ? 1 : -1, sc = ease(h) * kC, p = 3 * cc;
        eulerXYZ(0.1 * lean, 0.3 * lean, lean * 1.05 + st.swing[4 * side], RM);
        setMatrix(out.crM, 16 * cn, RM, sc, sc, sc, st.cPos[p] - RM[1] * 0.09 * sc, st.cPos[p + 1] - RM[4] * 0.09 * sc, st.cPos[p + 2] - RM[7] * 0.09 * sc);
        cn++; low = k;
      }
      const x0 = (side ? 1 : -1) * CRACK.X;
      cordAt(st, 2, x0, CP, 0);
      if (low >= 0) { const p = 3 * (side * CRACK.N + low); c = cordInto(out, c, CP[0], CP[1], CP[2], st.cPos[p], st.cPos[p + 1], st.cPos[p + 2], CORD_W[2], 2); }
      else c = cordInto(out, c, CP[0], CP[1], CP[2], CP[0], CP[1] - CRACK.LEAD, CP[2], CORD_W[2], 2);
    }
    out.crN = cn; out.cordN = c;
    // the dragon
    dressDragon(out, st, t);
    // the paper: each piece turned about its own axis, shown as paperShow says (larger on a small canvas)
    let pn = 0;
    const kP = Math.min(kS, 1.4);
    for (let j = 0; j < st.pHi; j++) {
      if (!st.pOn[j]) continue;
      const q = 3 * j, g = paperShow(st, j) * kP;
      axisTurn(st.pAxis[q], st.pAxis[q + 1], st.pAxis[q + 2], st.pAng[j] + st.pSpin[j] * left, RM);
      setMatrix(out.pM, 16 * pn, RM, st.pW[j] * g, st.pH[j] * g, 1, st.pPos[q] + st.pVel[q] * left, st.pPos[q + 1] + st.pVel[q + 1] * left, st.pPos[q + 2] + st.pVel[q + 2] * left);
      out.pC[3 * pn] = st.pCol[q]; out.pC[3 * pn + 1] = st.pCol[q + 1]; out.pC[3 * pn + 2] = st.pCol[q + 2];
      pn++;
    }
    out.pN = pn;
    // the sparks
    for (let i = 0; i < st.hi; i++) {
      const o = 4 * i, p = 3 * i, kd = st.kind[i];
      if (kd === DEAD) { for (let k = 0; k < 4; k++) { out.iA[o + k] = 0; out.iB[o + k] = 0; out.iC[o + k] = 0; out.iD[o + k] = 0; } continue; }
      const L = lookOf(st, i, st.age[i] + left), ahead = kd === FLASH ? 0 : left;
      out.iA[o] = st.pos[p] + st.vel[p] * ahead; out.iA[o + 1] = st.pos[p + 1] + st.vel[p + 1] * ahead; out.iA[o + 2] = st.pos[p + 2] + st.vel[p + 2] * ahead; out.iA[o + 3] = L[0];
      out.iB[o] = st.vel[p]; out.iB[o + 1] = st.vel[p + 1]; out.iB[o + 2] = st.vel[p + 2]; out.iB[o + 3] = L[1];
      out.iC[o] = L[6]; out.iC[o + 1] = L[7]; out.iC[o + 2] = L[8]; out.iC[o + 3] = L[2];
      out.iD[o] = L[3]; out.iD[o + 1] = L[4]; out.iD[o + 2] = L[5]; out.iD[o + 3] = 1;
    }
    out.top = st.hi;
    // the smoke (and those past the last now cleared, so the one puff always drawn is never one that has gone)
    for (let j = st.smHi; j < out.smTop; j++) { out.smAlpha[j] = 0; out.smSize[j] = 0; }
    for (let j = 0; j < st.smHi; j++) {
      const q = 3 * j;
      if (!st.smOn[j]) { out.smAlpha[j] = 0; out.smSize[j] = 0; continue; }
      const a = st.smAge[j] + left, S = puffLook(st, j, a, t);
      out.smPos[q] = st.smPos[q] + st.smVel[q] * left; out.smPos[q + 1] = st.smPos[q + 1] + st.smVel[q + 1] * left; out.smPos[q + 2] = st.smPos[q + 2] + st.smVel[q + 2] * left;
      out.smSize[j] = S[0]; out.smAlpha[j] = S[1]; out.smInfo[q] = st.smSeed[j]; out.smInfo[q + 1] = (st.smSeed[j] * TAU + st.smSpin[j] * a) % TAU; out.smInfo[q + 2] = S[2];
    }
    out.smTop = st.smHi;
    // the lights, each as bright as its source, times how far it has faded in (stepLights says which source holds which)
    for (let m = 0; m < NL; m++) {
      const k = st.lK[m], o4 = 4 * m, o3 = 3 * m;
      out.lit[m] = k;
      if (k < 0) { out.lp[o4] = 0; out.lp[o4 + 1] = -50; out.lp[o4 + 2] = 0; out.lp[o4 + 3] = 0; out.lc[o3] = 0; out.lc[o3 + 1] = 0; out.lc[o3 + 2] = 0; continue; }
      const fade = st.lStep[m] / LIGHTS[2];
      if (k >= SLOTS) {
        const f = k - SLOTS;
        out.lp[o4] = st.fPos[3 * f]; out.lp[o4 + 1] = st.fPos[3 * f + 1]; out.lp[o4 + 2] = st.fPos[3 * f + 2]; out.lp[o4 + 3] = flashLight(st, f, t - st.fBorn[f]) * fade;
        out.lc[o3] = st.fCol[3 * f]; out.lc[o3 + 1] = st.fCol[3 * f + 1]; out.lc[o3 + 2] = st.fCol[3 * f + 2];
      } else {
        const fl = st.flare[k], w = fl / (fl + Math.max(0, st.glow[k] - EMBER) + 1e-6);
        out.lp[o4] = out.lanMid[3 * k]; out.lp[o4 + 1] = out.lanMid[3 * k + 1]; out.lp[o4 + 2] = out.lanMid[3 * k + 2]; out.lp[o4 + 3] = st.cLight[k] * fade;
        for (let a = 0; a < 3; a++) out.lc[o3 + a] = HOT[a] + (FLARE_C[a] - HOT[a]) * w;
      }
    }
  }
  // The dragon into the sheet: its rings, its body, the fringe under it and the crest along its back, its head (turned to its look,
  // raised a little, more as it rears), its jaw, its whiskers, its tail, its poles and its pearl.
  function dressDragon(out, st, t) {
    spineOf(out, st);
    const rc = out.rc, ru = out.ru, rs = out.rs, rt = out.rt, rr = out.rr;
    for (let i = 0; i < NR; i++) {
      const o = 3 * i, r = rr[i];
      for (let j = 0; j <= NS; j++) {
        const a = j / NS * TAU, sa = Math.sin(a), ca = Math.cos(a), q = 3 * (i * (NS + 1) + j);
        out.body[q] = rc[o] + r * (sa * rs[o] - ca * 1.06 * ru[o]); out.body[q + 1] = rc[o + 1] + r * (sa * rs[o + 1] - ca * 1.06 * ru[o + 1]); out.body[q + 2] = rc[o + 2] + r * (sa * rs[o + 2] - ca * 1.06 * ru[o + 2]);
        out.bodyN[q] = sa * rs[o] - ca * ru[o]; out.bodyN[q + 1] = sa * rs[o + 1] - ca * ru[o + 1]; out.bodyN[q + 2] = sa * rs[o + 2] - ca * ru[o + 2];
      }
    }
    // the fringe hangs from both sides of the belly, swept back as the body goes
    const speed = Math.hypot(st.hv[0], st.hv[1], st.hv[2]);
    for (let strip = 0; strip < 2; strip++) {
      const a = strip ? TAU - 1.2 : 1.2, sa = Math.sin(a), ca = Math.cos(a), side = strip ? -1 : 1;
      for (let i = 0; i < NR; i++) {
        const o = 3 * i, r = rr[i], q = 3 * (strip * NR * 2 + i * 2), fr = i / (NR - 1);
        const len = (0.36 + 0.04 * Math.sin(i * 1.7)) * (1 - 0.75 * sstep(0.55, 1, fr)), lag = Math.min(0.3, 0.045 * speed) * len;
        const px = rc[o] + r * (sa * rs[o] - ca * 1.06 * ru[o]), py = rc[o + 1] + r * (sa * rs[o + 1] - ca * 1.06 * ru[o + 1]), pz = rc[o + 2] + r * (sa * rs[o + 2] - ca * 1.06 * ru[o + 2]);
        out.fringe[q] = px; out.fringe[q + 1] = py; out.fringe[q + 2] = pz;
        out.fringe[q + 3] = px + side * rs[o] * 0.07 * len - rt[o] * lag; out.fringe[q + 4] = py - len - rt[o + 1] * lag; out.fringe[q + 5] = pz + side * rs[o + 2] * 0.07 * len - rt[o + 2] * lag;
        for (let e = 0; e < 6; e += 3) { out.fringeN[q + e] = side * rs[o]; out.fringeN[q + e + 1] = side * rs[o + 1]; out.fringeN[q + e + 2] = side * rs[o + 2]; }
      }
    }
    for (let i = 0; i < NR; i++) {
      const o = 3 * i, r = rr[i], q = 6 * i, fr = i / (NR - 1);
      const h = (0.3 - 0.12 * sstep(0.1, 0.6, fr) + 0.16 * sstep(0.88, 1, fr)) * (1 - 0.2 * sstep(0.6, 0.85, fr));
      const bx = rc[o] + ru[o] * r * 0.95, by = rc[o + 1] + ru[o + 1] * r * 0.95, bz = rc[o + 2] + ru[o + 2] * r * 0.95;
      out.fin[q] = bx; out.fin[q + 1] = by; out.fin[q + 2] = bz; out.fin[q + 3] = bx + ru[o] * h; out.fin[q + 4] = by + ru[o + 1] * h; out.fin[q + 5] = bz + ru[o + 2] * h;
      for (let e = 0; e < 6; e += 3) { out.finN[q + e] = rs[o]; out.finN[q + e + 1] = rs[o + 1]; out.finN[q + e + 2] = rs[o + 2]; }
    }
    // the head: where it is (reared), on the waves, turned to its look with the snout raised a little
    headInto(st, out.head, out.headP);
    out.jaw = jawOf(st);
    // the whiskers: two long barbels from the nose, waving, faster as the voice is louder
    const sw = 1 + 2 * st.sea;
    for (let side = 0; side < 2; side++) {
      const z = side ? -1 : 1;
      for (let i = 0; i < WSEG; i++) {
        const u = i / (WSEG - 1);
        through(out.head, 0, 0.98 - 1.5 * u, 0.04 - 0.28 * u + 0.14 * u * Math.sin(3.2 * Math.PI * u - 2.4 * t * sw + side), z * (0.24 + 0.62 * u + 0.1 * u * Math.sin(TAU * u - 1.9 * t * sw + 1 + side)), PT, 3 * i);
      }
      tubeInto(out.whisk, out.whiskN, side * WSEG * (WSIDES + 1) * 3, PT, WSEG, 0.035 * HS, 0.008 * HS, WSIDES);
    }
    // the tail fan, along the last ring
    const e = 3 * (NR - 1);
    RM[0] = -rt[e]; RM[3] = -rt[e + 1]; RM[6] = -rt[e + 2]; RM[1] = ru[e]; RM[4] = ru[e + 1]; RM[7] = ru[e + 2];
    RM[2] = RM[3] * RM[7] - RM[6] * RM[4]; RM[5] = RM[6] * RM[1] - RM[0] * RM[7]; RM[8] = RM[0] * RM[4] - RM[3] * RM[1];
    setMatrix(out.tail, 0, RM, 1, 1, 1, rc[e], rc[e + 1], rc[e + 2]);
    // the dancers' poles, under the body, and the pearl's; each as long as stepPoles has let it down
    RM.fill(0); RM[0] = 1; RM[4] = 1; RM[8] = 1;
    for (let p = 0; p <= POLES; p++) { poleAt(out, st, p, PP); setMatrix(out.poles, 16 * p, RM, 1, st.poleL[p] / POLE_LEN, 1, PP[0], PP[1], PP[2]); }
  }
  // The head as it is drawn, into m (its matrix, as three.js keeps one) and P (where it is): on its trail (reared), on the waves, turned to
  // its look with the snout raised a little. And the jaw's angle as it is drawn.
  function headInto(st, m, P) {
    headAt(st, HD);
    const lift = HEAD_TILT[0] + HEAD_TILT[1] * ease(st.rear);
    let fx = st.face[0], fy = st.face[1] + lift, fz = st.face[2];
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let ux = -fx * fy, uy = 1 - fy * fy, uz = -fz * fy;
    const ul = Math.hypot(ux, uy, uz);
    if (ul < 1e-6) { ux = 1; uy = 0; uz = 0; } else { ux /= ul; uy /= ul; uz /= ul; }
    RM[0] = fx; RM[3] = fy; RM[6] = fz; RM[1] = ux; RM[4] = uy; RM[7] = uz; RM[2] = fy * uz - fz * uy; RM[5] = fz * ux - fx * uz; RM[8] = fx * uy - fy * ux;
    const hx = HD[0] + fx * HEAD_AT[0], hy = HD[1] + waveAt(st, 0) + HEAD_AT[1], hz = HD[2] + fz * HEAD_AT[0];
    setMatrix(m, 0, RM, HS, HS, HS, hx, hy, hz);
    P[0] = hx; P[1] = hy; P[2] = hz;
  }
  const jawOf = (st) => -(0.08 + 0.55 * st.jaw);
  // Where pole p hangs from, into P: a dancer's from under its ring (the rings in out), the pearl's (the last) from under the pearl. Its
  // own ring (-1, the pearl's).
  const PP = new Float64Array(3);
  function poleAt(out, st, p, P) {
    if (p === POLES) { P[0] = st.pearl[0]; P[1] = st.pearl[1] - 0.24; P[2] = st.pearl[2]; return -1; }
    const i = Math.round((0.06 + 0.86 * p / (POLES - 1)) * (NR - 1)), o = 3 * i, d = out.rr[i] * 0.8;
    P[0] = out.rc[o] - out.ru[o] * d; P[1] = out.rc[o + 1] - out.ru[o + 1] * d; P[2] = out.rc[o + 2] - out.ru[o + 2] * d;
    return i;
  }

  // How far a pole hanging from (x, y, z) may reach: POLE_LEN, or less, to just over the body under it, its own ring's neighbours (NEAR
  // each way) left out (none, for -1), and the pearl's over the head too (overHead). Each ring is taken as a cap POLE_CLEAR higher than
  // the ring and 1.6 times as wide, coming down to the ring's middle at its rim; past its rim a pole may reach its whole length, so this
  // changes all at once as a ring's rim passes under a pole. The poles are not drawn to it as it is: stepPoles lets each down or takes it
  // up toward it, no faster than POLE_RATE.
  const POLE_LEN = 2.4, POLE_CLEAR = 0.08, NEAR = 10, POLE_EASE = 0.6;
  function poleReach(out, x, y, z, own) {
    const rc = out.rc, rr = out.rr;
    let reach = POLE_LEN;
    for (let j = 0; j < NR; j++) {
      if (own >= 0 && Math.abs(j - own) <= NEAR) continue;
      const o = 3 * j, r = rr[j] + POLE_CLEAR, w = 1.6 * r, h2 = (rc[o] - x) * (rc[o] - x) + (rc[o + 2] - z) * (rc[o + 2] - z);
      if (h2 >= w * w || rc[o + 1] - r >= y) continue;
      reach = Math.min(reach, y - (rc[o + 1] + r - h2 / (2.56 * r)));
    }
    if (own < 0) reach = Math.min(reach, overHead(out, x, y, z));
    return Math.max(0.01, reach);
  }
  // The head's and the jaw's solid balls as poleReach and clearOfHead take them: each its middle, its turn (by rows), its half-sizes, and
  // one over each half-size made POLE_CLEAR larger (in the head's own measure).
  const SOLIDS = [HEAD_SOLID, JAW_SOLID].map((list) => list.map(([x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0]) => ({
    c: [x, y, z], R: eulerXYZ(rx, ry, rz, new Float64Array(9)), h: [sx, sy, sz], k: [sx, sy, sz].map((s) => 1 / (s + POLE_CLEAR / HS)) })));
  // How far the pearl's pole, hanging from (x, y, z), may reach over the head and the jaw as they are drawn (the sheet's head and jaw):
  // each solid ball taken as a cap as the rings are, in its own measure, wider and higher than the ball and as deep below its middle as
  // above; where the pole hangs from inside a cap, a hundredth; let out to its whole length over POLE_EASE of the street's units as the
  // ball passes clear of its side or rises wholly above where it hangs, so that it is not let out whole the moment the head is beside it.
  function overHead(out, x, y, z) {
    const m = out.head, s2 = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], hs = Math.sqrt(s2), dx = x - m[12], dy = y - m[13], dz = z - m[14];
    // where it hangs from and the way down, in the head's own measure
    const ax = (m[0] * dx + m[1] * dy + m[2] * dz) / s2, ay = (m[4] * dx + m[5] * dy + m[6] * dz) / s2, az = (m[8] * dx + m[9] * dy + m[10] * dz) / s2;
    const bx = -m[1] / s2, by = -m[5] / s2, bz = -m[9] / s2;
    let reach = POLE_LEN;
    for (let w = 0; w < 2; w++) {
      let px = ax, py = ay, qx = bx, qy = by;
      if (w) { const c = Math.cos(out.jaw), s = Math.sin(out.jaw), ux = ax - JAW_AT[0], uy = ay - JAW_AT[1]; px = c * ux + s * uy; py = c * uy - s * ux; qx = c * bx + s * by; qy = c * by - s * bx; }
      for (const b of SOLIDS[w]) {
        // into the ball's own frame, over its half-sizes: the pole is a + s b there, s its length down
        const R = b.R, ex = px - b.c[0], ey = py - b.c[1], ez = az - b.c[2];
        const a0 = (R[0] * ex + R[3] * ey + R[6] * ez) * b.k[0], a1 = (R[1] * ex + R[4] * ey + R[7] * ez) * b.k[1], a2 = (R[2] * ex + R[5] * ey + R[8] * ez) * b.k[2];
        const b0 = (R[0] * qx + R[3] * qy + R[6] * bz) * b.k[0], b1 = (R[1] * qx + R[4] * qy + R[7] * bz) * b.k[1], b2 = (R[2] * qx + R[5] * qy + R[8] * bz) * b.k[2];
        const bb = b0 * b0 + b1 * b1 + b2 * b2, ab = a0 * b0 + a1 * b1 + a2 * b2, bl = Math.sqrt(bb), at = -ab / bb, rho = Math.sqrt(Math.max(0, a0 * a0 + a1 * a1 + a2 * a2 - ab * ab / bb));
        // in the street's units: how far the pole passes clear of the ball's side (along the way out from its middle), and how far the
        // ball's lowest point is above where the pole hangs from
        const k0 = b.k[0] * b.k[0], k1 = b.k[1] * b.k[1], k2 = b.k[2] * b.k[2], q0 = (a0 + at * b0) / b.k[0], q1 = (a1 + at * b1) / b.k[1], q2 = (a2 + at * b2) / b.k[2];
        const side = rho > 1 ? (1 - 1 / rho) * hs * Math.sqrt(q0 * q0 + q1 * q1 + q2 * q2) : 0;
        const over = ((a0 * b0 / k0 + a1 * b1 / k1 + a2 * b2 / k2) - Math.sqrt(b0 * b0 / (k0 * k0) + b1 * b1 / (k1 * k1) + b2 * b2 / (k2 * k2))) * s2;
        if (side >= POLE_EASE || over >= POLE_EASE) continue;
        const half = Math.max(0, 1 - rho * rho / 2.56) / bl, top = Math.max(0.01, at - half);
        reach = Math.min(reach, top + (POLE_LEN - top) * Math.max(sstep(0, POLE_EASE, side), sstep(0, POLE_EASE, over)));
      }
    }
    return reach;
  }
  // Pushes the point P out of the head's and the jaw's solid balls (as the head's matrix m and the jaw's angle have them), each ball taken
  // `grow` larger all round (in the street's units): out the way the ball's surface faces, to its larger surface (Newton's way, three steps:
  // the least way out, near enough); the balls in turn, until it is in none (three times round at most).
  function clearOfHead(P, m, jaw, grow) {
    const s2 = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], g = grow / Math.sqrt(s2), c = Math.cos(jaw), s = Math.sin(jaw);
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (let w = 0; w < 2; w++) for (const b of SOLIDS[w]) {
        // into the head's own measure (and the jaw's), and the ball's own frame; its larger half-sizes
        const dx = P[0] - m[12], dy = P[1] - m[13], dz = P[2] - m[14];
        let lx = (m[0] * dx + m[1] * dy + m[2] * dz) / s2, ly = (m[4] * dx + m[5] * dy + m[6] * dz) / s2;
        const lz = (m[8] * dx + m[9] * dy + m[10] * dz) / s2;
        if (w) { const ux = lx - JAW_AT[0], uy = ly - JAW_AT[1]; lx = c * ux + s * uy; ly = c * uy - s * ux; }
        const R = b.R, ex = lx - b.c[0], ey = ly - b.c[1], ez = lz - b.c[2], k0 = 1 / (b.h[0] + g), k1 = 1 / (b.h[1] + g), k2 = 1 / (b.h[2] + g);
        let e0 = R[0] * ex + R[3] * ey + R[6] * ez, e1 = R[1] * ex + R[4] * ey + R[7] * ez, e2 = R[2] * ex + R[5] * ey + R[8] * ez, rho = Math.hypot(e0 * k0, e1 * k1, e2 * k2);
        if (rho >= 1) continue;
        // out to its surface the way it faces (each step along how its measure grows), and back: the ball's turn, the jaw's, the head's
        for (let it = 0; it < 3 && rho < 1; it++) {
          const g0 = k0 * k0 * e0 / Math.max(rho, 1e-6), g1 = k1 * k1 * e1 / Math.max(rho, 1e-6), g2 = k2 * k2 * e2 / Math.max(rho, 1e-6), gg = g0 * g0 + g1 * g1 + g2 * g2 || 1, t = (1 + 1e-6 - rho) / gg;
          e0 += g0 * t; e1 += g1 * t; e2 += g2 * t; rho = Math.hypot(e0 * k0, e1 * k1, e2 * k2);
        }
        if (rho < 1) { const f = 1 / Math.max(rho, 1e-6); e0 *= f; e1 *= f; e2 *= f; }
        let qx = b.c[0] + R[0] * e0 + R[1] * e1 + R[2] * e2, qy = b.c[1] + R[3] * e0 + R[4] * e1 + R[5] * e2;
        const qz = b.c[2] + R[6] * e0 + R[7] * e1 + R[8] * e2;
        if (w) { const vx = c * qx - s * qy, vy = s * qx + c * qy; qx = vx + JAW_AT[0]; qy = vy + JAW_AT[1]; }
        P[0] = m[12] + m[0] * qx + m[4] * qy + m[8] * qz; P[1] = m[13] + m[1] * qx + m[5] * qy + m[9] * qz; P[2] = m[14] + m[2] * qx + m[6] * qy + m[10] * qz;
        moved = true;
      }
      if (!moved) break;
    }
  }

  // ── The pearl and the poles, once the head has looked and its jaw moved ─
  // The rings, the head and the jaw as they are drawn after this step (dress draws them the same), for the step.
  const NOW = { rc: new Float64Array(3 * NR), rt: new Float64Array(3 * NR), ru: new Float64Array(3 * NR), rs: new Float64Array(3 * NR), rr: new Float64Array(NR), head: new Float64Array(16), headP: new Float64Array(3), jaw: 0 };
  const PEARL_GAP = 0.04;                   // a last resort: the pearl is pushed out of the head's solid balls to this clear of them (counted)
  const PEARL_LIFT = [0.1, 1.5, 0.6, 0.4, 8]; // coming in, the pearl is raised over the head where it will come within this of it across the street (wholly within the first), looking this far ahead (seconds), to clear it by this; eased in and out at this rate
  const POLE_RATE = [20, 4];                // a pole is taken up this fast at most (units a second), and let down this fast
  const POLE_AHEAD = 16;                     // the pearl's pole is taken up for the head this many steps ahead, at its speed against the pearl's
  // The head and the jaw as drawn, every part of them (the solid balls, the fangs and teeth, the tongue, the beards, the brows and eyes, the
  // antlers, the mane and the whiskers waving), within balls: each whether it is the jaw's, its middle (head-local, before HS; the jaw's
  // about JAW_AT) and its radius; those off the middle on both sides.
  const HEAD_KEEP = [[0, -0.08, 0.12, 0, 0.56], [0, 0.45, 0.04, 0, 0.42], [0, 0.85, 0.08, 0, 0.36], [0, 0.3, 0.45, 0, 0.2], [0, -0.7, 0.2, 0, 0.95],
    [0, -0.2, 0.72, 0.24, 0.14], [0, -0.55, 0.98, 0.33, 0.14], [0, -0.95, 1.02, 0.34, 0.14], [0, -0.38, 1.1, 0.35, 0.14], [0, -0.42, 1.22, 0.37, 0.08],
    [0, 0.7, 0, 0.35, 0.15], [0, 0.25, -0.1, 0.55, 0.16], [0, -0.2, -0.17, 0.72, 0.2], [0, -0.52, -0.24, 0.86, 0.25], [0, 0.97, 0.27, 0.3, 0.1],
    [0, 0.36, 0.42, 0.3, 0.18], [0, 0.2, 0.56, 0.24, 0.1], [0, 0.46, 0.28, 0.36, 0.1], [0, 0.1, 0.7, 0.36, 0.12], [0, 0.9, -0.2, 0.17, 0.1], [0, 0.3, -0.1, 0.32, 0.1],
    [1, -0.02, -0.04, 0, 0.14], [1, 0.1, -0.02, 0.22, 0.1], [1, 0.3, -0.04, 0, 0.32], [1, 0.75, -0.02, 0, 0.3], [1, 0.55, -0.05, 0.2, 0.12], [1, 0.95, -0.04, 0, 0.14],
    [1, 0.05, -0.4, 0.12, 0.26], [1, 0.45, -0.4, 0, 0.3], [1, 0.75, -0.42, 0, 0.3], [1, -0.1, -0.58, 0.25, 0.12], [1, 0.6, -0.62, 0, 0.16]]
    .flatMap((b) => (b[3] ? [b, [b[0], b[1], b[2], -b[3], b[4]]] : [b]));
  const PV = new Float64Array(3), PF = new Float64Array(3);
  // The pearl: on toward where it wants to be (pearlOn), at PEARL[3] a second. Coming in, where the head as it will be over the next
  // PEARL_LIFT[2] seconds (at its velocity against the pearl's) comes within PEARL_LIFT[1] of it across the street, where it wants to be is
  // raised over the head as drawn (HEAD_KEEP), by as much as it must to clear its tops by PEARL_LIFT[3] where the head comes within
  // PEARL_LIFT[0] of it, and less the further off (that lift eased in and out at PEARL_LIFT[4] a second, so that its speed changes
  // smoothly); so it is led clear of the head, and is never caught by it. As a last resort it is pushed out of the head's solid balls
  // (PEARL_GAP clear of them), which the way it is led keeps from happening: each step it is, counted (pearlPushes). Its velocity is kept
  // (pv), for its lift and its pole.
  function stepPearl(st, warm) {
    st.pw = st.uncoil ? Math.max(0, st.pw - STEP / PEARL_WAY[1]) : 1;
    pearlOn(st, LA);
    if (!warm) {
      nowHead(st);
      st.lw = follow(st.lw, st.coilOn && !st.uncoil && st.inR < 1 ? 1 : 0, PEARL_LIFT[4], PEARL_LIFT[4]);
      const m = NOW.head, hs = Math.sqrt(m[0] * m[0] + m[1] * m[1] + m[2] * m[2]), c = Math.cos(NOW.jaw), sn = Math.sin(NOW.jaw);
      const rx = st.pv[0] - st.hv[0], rz = st.pv[2] - st.hv[2], ahead = Math.round(PEARL_LIFT[2] / STEP);
      let up = 0;
      for (const [jaw, x0, y0, z0, r] of HEAD_KEEP) {
        const x = jaw ? JAW_AT[0] + c * x0 - sn * y0 : x0, y = jaw ? JAW_AT[1] + sn * x0 + c * y0 : y0;
        const bx = m[12] + m[0] * x + m[4] * y + m[8] * z0, by = m[13] + m[1] * x + m[5] * y + m[9] * z0, bz = m[14] + m[2] * x + m[6] * y + m[10] * z0;
        const need = by + r * hs + PEARL_R + PEARL_LIFT[3] - LA[1];
        if (need <= up) continue;
        // how near it comes across the street, the head and the pearl going on as they go now
        let near = Infinity;
        for (let k = 0; k <= ahead; k += 4) near = Math.min(near, Math.hypot(st.pearl[0] - bx + rx * k * STEP, st.pearl[2] - bz + rz * k * STEP));
        up = Math.max(up, need * (1 - sstep(PEARL_LIFT[0], PEARL_LIFT[1], near - r * hs - PEARL_R)));
      }
      st.lup = follow(st.lup, up * st.lw, PEARL_LIFT[4], PEARL_LIFT[4]);
      LA[1] += st.lup;
    }
    for (let a = 0; a < 3; a++) { PV[a] = st.pearl[a]; st.pearl[a] = PF[a] = follow(st.pearl[a], LA[a], PEARL[3], PEARL[3]); }
    if (!warm) {
      clearOfHead(st.pearl, NOW.head, NOW.jaw, PEARL_R + PEARL_GAP);
      if (st.pearl[0] !== PF[0] || st.pearl[1] !== PF[1] || st.pearl[2] !== PF[2]) st.pearlPushes++;
    }
    for (let a = 0; a < 3; a++) st.pv[a] = warm ? 0 : (st.pearl[a] - PV[a]) / STEP;
  }
  function nowHead(st) { headInto(st, NOW.head, NOW.headP); NOW.jaw = jawOf(st); }
  // The poles: each let down or taken up toward how far it may reach over the body and the head as they are now (poleReach), no faster
  // than POLE_RATE, so that none changes its length all at once as the body passes under it; or set to it (`snap`).
  function stepPoles(st, snap) {
    spineOf(NOW, st); nowHead(st);
    for (let p = 0; p <= POLES; p++) {
      const own = poleAt(NOW, st, p, PP), L = st.poleL[p];
      let want = poleReach(NOW, PP[0], PP[1], PP[2], own);
      // the pearl's, over the head as it will be against the pearl POLE_AHEAD steps on, the two going on as they go now, as well, so that it
      // is taken up before the head is under it (and not for a head that the pearl, going on, will have left behind)
      if (own < 0 && !snap) for (let k = 2; k <= POLE_AHEAD; k += 2) want = Math.min(want, overHead(NOW, PP[0] - (st.hv[0] - st.pv[0]) * k * STEP, PP[1] - (st.hv[1] - st.pv[1]) * k * STEP, PP[2] - (st.hv[2] - st.pv[2]) * k * STEP));
      st.poleL[p] = snap ? want : L + clamp(want - L, -POLE_RATE[0] * STEP, POLE_RATE[1] * STEP);
    }
  }

  // ── The look of things ──────────────────────────────────────────────────────
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const EDGE_DARK = 0.42;                   // a spark's edge is its colour times this, so it reads on a light page as on a dark one
  const PALE_SEE = [0.15, 0.2, 0.45];       // a pale spark's dot leaves up to this much of the page showing (the fireworks' rule)
  const LINGER = 0.001;                     // the kit's afterglow fades the last frames' light by this many more seconds: none lingers
  const WHOLE_MATS = ['body', 'head', 'pearl'], CUT_MATS = ['fringe', 'fin'], SMOKE_LISTS = ['position', 'aSize', 'aAlpha', 'aInfo'];   // the dragon's materials drawn whole and cut out; the smoke's lists
  // An attribute sent to the GPU again: its first n items (one at least).
  const range = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, a.itemSize * Math.max(1, n)); a.needsUpdate = true; };
  const LAMP_I = 9, LAMP_R = 7;             // a light's strength at 1 (three.js's point light: candela), and how far it reaches
  const SMOKE_C = [132, 126, 128], SMOKE_LIT = 0.5;   // the smoke's grey, and how much the flashes light it
  const KEY = [-0.35, 0.55, 0.76];          // the street's light comes from the lanterns above and in front
  const PAPER_C = { red: [196, 24, 22], rib: [226, 162, 64], hot: [255, 64, 20], core: [255, 156, 54], gold: [232, 118, 8], goldHot: [255, 186, 56], key: [150, 120, 100], sky: [96, 66, 70], ground: [60, 30, 34] };
  const LIT_IN = [0.1, 2.0, 1.5];          // a lantern's candle through its paper: this much in silence, and this much more times its lighting up to this power
  const FLARE_IN = 1.9;                     // and its gold as it flares
  const PEARL_R = 0.24, FLAME = [0.8, 1.1]; // the pearl's radius; its flames reach this far round it (at full Dragon opacity) and burn this bright
  const CORD_C = [178, 120, 70];
  // The dragon's skin laid flat: along the body to the tail across, round it down; the belly at the top and bottom edges, the spine in the middle.
  function paintScales(x) {
    const W = x.canvas.width, H = x.canvas.height;
    x.fillStyle = '#9a1016'; x.fillRect(0, 0, W, H);
    const rows = 16, cols = 40, sw = W / cols, rh = H / rows;
    for (let col = cols + 1; col >= -1; col--) {
      for (let r = 0; r < rows; r++) {
        const cx = col * sw + (r % 2 ? sw / 2 : 0), cy = (r + 0.5) * rh, hh = rh * 0.66;
        x.beginPath();
        x.moveTo(cx - sw * 0.5, cy - hh); x.lineTo(cx, cy - hh);
        x.quadraticCurveTo(cx + sw * 0.62, cy - hh, cx + sw * 0.62, cy);
        x.quadraticCurveTo(cx + sw * 0.62, cy + hh, cx, cy + hh);
        x.lineTo(cx - sw * 0.5, cy + hh); x.closePath();
        const g = x.createLinearGradient(cx - sw * 0.5, 0, cx + sw * 0.62, 0);
        g.addColorStop(0, '#6e0a0e'); g.addColorStop(0.6, '#c81d22'); g.addColorStop(1, '#e8452c');
        x.fillStyle = g; x.fill();
        x.lineWidth = 3; x.strokeStyle = '#f4be48'; x.stroke();
      }
    }
    const bh = Math.round(H * 0.18);
    for (const [y0, y1] of [[0, bh], [H - bh, H]]) {   // the belly: cream-gold plates across
      const g = x.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, y0 === 0 ? '#f7dc8a' : '#e0a83c'); g.addColorStop(1, y0 === 0 ? '#e0a83c' : '#f7dc8a');
      x.fillStyle = g; x.fillRect(0, y0, W, y1 - y0);
      x.fillStyle = '#a8701c';
      for (let px = 0; px < W; px += W / 64) x.fillRect(px, y0, 2.5, y1 - y0);
    }
    x.fillStyle = '#5a080c'; x.fillRect(0, bh, W, 3); x.fillRect(0, H - bh - 3, W, 3);
  }
  // The fringe along the belly: a gold band and cream strands.
  function paintFringe(x, rand) {
    const W = x.canvas.width, H = x.canvas.height, n = 26;
    for (let i = 0; i < n; i++) {
      const sx = (i + 0.5) * W / n, len = (H - 8) * (0.82 + 0.18 * rand());
      x.fillStyle = i % 2 ? '#fff3d6' : '#ffdf8e'; x.fillRect(sx - 3, 6, 6, len);
    }
    x.fillStyle = '#e9a82c'; x.fillRect(0, 0, W, 9);
  }
  // The crest along the back: spikes raked toward the tail, gold at the root and red at the tip.
  function paintFin(x) {
    const W = x.canvas.width, H = x.canvas.height, n = 11, w = W / n, g = x.createLinearGradient(0, H, 0, 0);
    g.addColorStop(0, '#f6c445'); g.addColorStop(0.55, '#f08a28'); g.addColorStop(1, '#d42a1c');
    x.fillStyle = g;
    for (let i = 0; i < n; i++) {
      const bx = i * w;
      x.beginPath(); x.moveTo(bx - 1, H); x.quadraticCurveTo(bx + w * 0.55, H * 0.5, bx + w * 0.98, 1); x.quadraticCurveTo(bx + w * 0.86, H * 0.55, bx + w + 1, H); x.closePath(); x.fill();
    }
    x.fillRect(0, H - 8, W, 8);
  }
  // The poles fade out downward.
  function paintPoleFade(x) {
    const H = x.canvas.height, g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#fff'); g.addColorStop(1, '#000');
    x.fillStyle = g; x.fillRect(0, 0, x.canvas.width, H);
  }
  // Four puffs of smoke, white, each in its quarter (the fireworks'): a soft body heaped with rounded lumps and a fine grain, so a puff
  // reads as a billow and wears into wisps.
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
      for (let k = 0; k < 160; k++) {
        const a = rand() * TAU, d = Math.sqrt(rand()) * R * 0.8, cx = ox + Math.cos(a) * d, cy = oy + Math.sin(a) * d, r = 2 + 4 * rand();
        x.fillStyle = `rgba(255,255,255,${(0.03 + 0.04 * rand()) * (1 - d / R)})`; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
      }
    }
  }

  // ── The scene's shaders ─────────────────────────────────────────────────────
  const MASKS = `
    uniform vec2 uRes;
    uniform mat4 uHomePV;
    // Where a place is in the scene's own frame, as the undrifted camera would see it with no Scene placement (0 to 1 across and up): the
    // strings fade at its sides, so the fades slide and scale with Scene placement and stay put as the camera drifts.
    vec2 homeOf(vec3 w) { vec4 c = uHomePV * vec4(w, 1.0); return c.xy / max(c.w, 1e-4) * 0.5 + 0.5; }
    float sideMask(vec2 h) { return smoothstep(0.0, ${glf(SIDE_FADE)}, h.x) * (1.0 - smoothstep(${glf(1 - SIDE_FADE)}, 1.0, h.x)); }
    // And whatever the drift and Scene placement do, everything fades out over the last of the canvas itself, so nothing is cut by its edge.
    float canvasMask(vec2 fc) { vec2 s = fc / uRes, a = vec2(${glf(CANVAS_FADE[0])}, ${glf(CANVAS_FADE[2])}), b = a + vec2(${glf(CANVAS_FADE[1])}, ${glf(CANVAS_FADE[3])}), m = smoothstep(a, b, s) * (1.0 - smoothstep(1.0 - b, 1.0 - a, s)); return m.x * m.y; }`;
  const COMMON = `
    ${MASKS}
    uniform vec4 uLP[${NL}];
    uniform vec3 uLC[${NL}];`;
  // three.js's own materials, with the canvas's fade put on their opacity.
  const SOLID_VERT = ['#include <common>', '#include <common>\nvarying vec3 vWorldP;', '#include <project_vertex>', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq;\n#endif\nvWorldP = (modelMatrix * wq).xyz; }'];
  const SOLID_FRAG = ['#include <common>', '#include <common>\nvarying vec3 vWorldP;\n' + MASKS, '#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= canvasMask(gl_FragCoord.xy);'];
  // ... and a lantern's gold (its caps and tassel) warmed by its glow, gold as it flares.
  const GOLD_VERT = ['#include <common>', '#include <common>\nattribute vec4 iGlow;\nvarying vec4 vLG;', '#include <begin_vertex>', '#include <begin_vertex>\nvLG = iGlow;'];
  const GOLD_FRAG = ['#include <common>', '#include <common>\nvarying vec4 vLG;', '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (0.35 * max(vLG.x - ${glf(EMBER)}, 0.0) + 0.9 * vLG.y);`];
  const patch = (src, pairs) => { for (let i = 0; i < pairs.length; i += 2) src = src.replace(pairs[i], pairs[i + 1]); return src; };
  // A lantern's paper: lit from outside by the street and its lights, and from inside by its candle through the paper (the ribs and the
  // gold bands by the caps dark against it); as it flares, gold, the ribs and bands lit gold too.
  const LANTERN_VERT = `
    attribute vec4 iGlow;
    varying vec3 vN, vW;
    varying vec4 vG;
    varying vec2 vUv;
    void main() {
      mat4 m = modelMatrix * instanceMatrix;
      vec4 w = m * vec4(position, 1.0);
      vW = w.xyz; vN = normalize(mat3(m) * normal); vUv = uv; vG = iGlow;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const LANTERN_FRAG = `
    ${COMMON}
    uniform vec3 uKeyDir, uKeyC, uSkyC, uGroundC, uRed, uRib, uHot, uCore, uGold, uGoldHot;
    varying vec3 vN, vW;
    varying vec4 vG;
    varying vec2 vUv;
    void main() {
      vec3 N = normalize(vN), V = normalize(cameraPosition - vW);
      float f = fract(vUv.x * 12.0), rib = 1.0 - smoothstep(0.0, 0.07, min(f, 1.0 - f));
      float band = smoothstep(0.86, 0.9, vUv.y) + smoothstep(0.14, 0.1, vUv.y);
      vec3 alb = mix(mix(uRed, uRib, rib * 0.7), uRib, band * 0.8);
      vec3 lit = uKeyC * max(dot(N, uKeyDir), 0.0) + mix(uGroundC, uSkyC, 0.5 + 0.5 * N.y);
      for (int i = 0; i < ${NL}; i++) { vec3 d = uLP[i].xyz - vW; float dd = max(dot(d, d), 1e-4); lit += uLC[i] * uLP[i].w * max(dot(N, d * inversesqrt(dd)), 0.0) * 0.6 / (1.0 + dd * 0.6); }
      vec3 col = alb * lit;
      float g = vG.x, fl = vG.y, facing = max(dot(N, V), 0.0), mid = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159);
      float through = (0.22 + 0.78 * pow(facing, 1.2)) * (0.3 + 0.7 * mid) * (1.0 - 0.8 * rib) * (1.0 - 0.7 * band);
      float on = clamp((g - ${glf(EMBER)}) / ${glf(1 - EMBER)}, 0.0, 1.0);
      col += mix(uHot, uCore, pow(facing, 2.5) * mid * on) * (${glf(LIT_IN[0])} + ${glf(LIT_IN[1])} * pow(on, ${glf(LIT_IN[2])})) * through * (1.0 - 0.7 * fl);
      col += mix(uGold, uGoldHot, pow(facing, 2.0) * mid) * fl * (through + 0.5 * (rib + band) * (0.4 + 0.6 * facing)) * ${glf(FLARE_IN)};
      gl_FragColor = vec4(col, canvasMask(gl_FragCoord.xy));
    }`;
  // A lantern's halo, and the pearl's: a soft disc of added light that faces the eye.
  const HALO_VERT = `
    attribute vec4 iH;
    attribute vec3 iHC;
    varying vec2 vQ;
    varying vec3 vC;
    void main() {
      vec4 mv = viewMatrix * vec4(iH.xyz, 1.0);
      mv.xy += position.xy * iH.w;
      vQ = position.xy; vC = iHC;
      gl_Position = iH.w <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
    }`;
  const HALO_FRAG = `
    ${MASKS}
    varying vec2 vQ;
    varying vec3 vC;
    void main() { float d2 = dot(vQ, vQ); if (d2 > 1.0) discard; float g = (0.7 * exp(-d2 * 7.0) + 0.3 * exp(-d2 * 2.2)) * (1.0 - d2); gl_FragColor = vec4(vC * g * canvasMask(gl_FragCoord.xy), 1.0); }`;
  // The cords: each piece a strip between its ends, never thinner than CORD_PX of a pixel; the strings fade where they run off the picture.
  const CORD_VERT = `
    ${MASKS}
    attribute vec4 cA, cB;
    uniform float uAspect, uPx1;
    varying float vMask, vQ;
    void main() {
      mat4 pv = projectionMatrix * viewMatrix;
      float t = position.x * 0.5 + 0.5;
      vec3 w = mix(cA.xyz, cB.xyz, t);
      vec4 c0 = pv * vec4(cA.xyz, 1.0), c1 = pv * vec4(cB.xyz, 1.0), c = pv * vec4(w, 1.0);
      vec2 asp = vec2(uAspect, 1.0), d = (c1.xy / max(c1.w, 0.1) - c0.xy / max(c0.w, 0.1)) * asp;
      float len = length(d);
      vec2 dir = len > 1e-6 ? d / len : vec2(1.0, 0.0), perp = vec2(-dir.y, dir.x);
      float r = max(cA.w * projectionMatrix[1][1] / max(c.w, 0.1), ${glf(CORD_PX)} * uPx1);
      gl_Position = vec4((c.xy / max(c.w, 0.1) + perp * position.y * r / asp) * c.w, c.z, c.w);
      vMask = cB.w < 0.5 ? sideMask(homeOf(w)) : 1.0; vQ = position.y;
    }`;
  const CORD_FRAG = `
    ${MASKS}
    uniform vec3 uCordC;
    varying float vMask, vQ;
    void main() {
      float a = vMask * canvasMask(gl_FragCoord.xy) * (1.0 - smoothstep(0.55, 1.0, abs(vQ)));
      if (a < 0.003) discard;
      gl_FragColor = vec4(uCordC * (0.75 + 0.25 * (1.0 - abs(vQ))), a);
    }`;
  // The pearl's flames: added light round it, tongues licking up, flickering.
  const FLAME_VERT = `
    uniform vec4 uPearl;
    varying vec2 vQ;
    void main() {
      vec4 mv = viewMatrix * vec4(uPearl.xyz, 1.0);
      mv.xy += position.xy * uPearl.w * vec2(1.0, 1.4) + vec2(0.0, 0.35 * uPearl.w);
      mv.z += ${glf(PEARL_R)};
      vQ = position.xy;
      gl_Position = uPearl.w <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
    }`;
  const FLAME_FRAG = `
    ${MASKS}
    uniform vec4 uFlick;
    uniform float uHeat;
    varying vec2 vQ;
    void main() {
      vec2 q = vQ, c = q + vec2(0.0, 0.25);
      // three tongues rising from the pearl (at c = 0), the middle one tallest, the others leaning out, each swaying as it climbs and
      // narrowing to its tip
      float fire = 0.0;
      for (int i = 0; i < 3; i++) {
        float fi = float(i) - 1.0, h = 0.9 + 0.18 * sin(uFlick[i]) - 0.25 * abs(fi), yy = c.y / h;
        float dx = q.x - fi * (0.1 + 0.25 * max(yy, 0.0)) - 0.09 * sin(c.y * 7.0 - uFlick.w + 2.0 * fi) * max(yy, 0.0);
        float w = 0.34 * sqrt(max(1.0 - yy, 0.0)) * smoothstep(-0.45, 0.0, yy);
        fire = max(fire, (1.0 - smoothstep(0.3 * w, w, abs(dx))) * step(yy, 1.0));
      }
      float glow = exp(-dot(c, c) * 7.0);
      if (fire + glow < 0.003) discard;
      vec3 col = mix(vec3(1.0, 0.2, 0.03), vec3(1.0, 0.62, 0.14), fire * (1.0 - 0.5 * c.y)) * fire + vec3(1.0, 0.78, 0.42) * glow * 0.6;
      gl_FragColor = vec4(col * uHeat * ${glf(FLAME[1])} * canvasMask(gl_FragCoord.xy), 1.0);
    }`;
  // Sparks (the fireworks'): each a streak from where it is back along where it came from, MODE 0 the solid dot (hiding the page, never
  // darkening light drawn before it), 1 its glow (added light).
  const SPARK_VERT = `
    ${MASKS}
    attribute vec4 iA, iB, iC, iD;
    uniform float uAspect, uMinR;
    varying vec2 vQ;
    varying vec3 vC;
    varying float vA, vHeat, vL, vT;
    void main() {
      vec3 p = iA.xyz, v = iB.xyz;
    #if MODE == 1
      float alpha = iC.w, rw = iA.w * iD.z;
    #else
      float alpha = iB.w, rw = iA.w;
    #endif
      if (alpha < 0.003) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = vec2(0.0); vC = vec3(0.0); vA = 0.0; vHeat = 0.0; vL = 0.0; vT = 0.0; return; }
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
      gl_Position = vec4((0.5 * (n0 + n1) + off) * cm.w, cm.z, cm.w);
      vQ = vec2(position.x * hl / r, position.y); vL = hl / r - 1.0; vT = position.x;
      vC = iC.rgb; vA = alpha; vHeat = iD.x;
    }`;
  const SPARK_FRAG = `
    ${MASKS}
    varying vec2 vQ;
    varying vec3 vC;
    varying float vA, vHeat, vL, vT;
    void main() {
      vec2 q = vec2(sign(vQ.x) * max(abs(vQ.x) - vL, 0.0), vQ.y);
      float d2 = dot(q, q);
      if (d2 > 1.0) discard;
      float k = clamp(vL * 0.3, 0.0, 1.0), fade = (1.0 - k * (1.0 - pow(0.5 + 0.5 * vT, 1.4))) * canvasMask(gl_FragCoord.xy);
    #if MODE == 0
      float d = sqrt(d2), core = exp(-d2 * 22.0) * mix(1.0, smoothstep(0.55, 1.0, vT), k);
      vec3 col = mix(vC, vC * ${EDGE_DARK.toFixed(2)}, smoothstep(0.5, 0.95, d));
      col = mix(col, mix(vC, vec3(1.0), 0.7) * 1.6, clamp(vHeat * core, 0.0, 1.0));
      float a = vA * fade * (1.0 - smoothstep(0.8, 1.0, d));
      float see = ${glf(PALE_SEE[0])} * smoothstep(${glf(PALE_SEE[1])}, ${glf(PALE_SEE[2])}, min(col.r, min(col.g, col.b)) / max(max(col.r, max(col.g, col.b)), 0.001));
      gl_FragColor = vec4(col * a, a * (1.0 - see));
    #else
      gl_FragColor = vec4(vC, vA * fade * (0.75 * exp(-d2 * 7.0) + 0.25 * exp(-d2 * 2.4)) * (1.0 - d2));
    #endif
    }`;
  // Smoke: grey wisps (solid, so they read on a light page), lit by the flashes near them, turning slowly, worn thin as they age.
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
      for (int i = 0; i < ${NL}; i++) { vec3 d = uLP[i].xyz - position; lit += uLC[i] * uLP[i].w / (1.0 + dot(d, d) * 2.5); }
      vC = uSmokeC + lit * uSmokeLit;
      vA = aAlpha; vCell = floor(aInfo.x * 4.0); vTurn = aInfo.y; vWear = aInfo.z;
    }`;
  const SMOKE_FRAG = `
    ${MASKS}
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

  // ── The scene ───────────────────────────────────────────────────────────────
  function definition() {
    const ID = 'lunar-new-year-lanterns';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const street = createStreet(SEED);
    const sent = createSheet();
    // The shatter machine counts its own pieces; these stand in for the display.
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(VOICES);
    const cutStubs = () => stubs, ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: Infinity, W: 1000, H: 1000, scale: 1, cut: cutStubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, beat: false, bands, count: 60, alpha: 1, inner: 0, rate: 1, drift: 1 };
    let THREE = null, HX = null, machine = null, camera = null, home = null, U = null, parts = null, lastNow = null, smokeWas = 0, paperWas = 0, sparkGeo = null, smokeGeo = null, cordGeo = null;
    let lanPaper = null, lanGold = null, glowAttr = null, haloGeo = null, crackMesh = null, paperMesh = null, bodyGeo = null, fringeGeo = null, finGeo = null, whiskGeo = null, liveGeos = [];
    let headMesh = null, jawGroup = null, tailMesh = null, poleMesh = null, pearlMesh = null, dragonMats = null, prepass = [], dragonColour = [];
    const sparkAttrs = [], lamps = [];
    let pearlLight = null;
    // What the checks read. level, flame, beat: the kit's this frame. clock: seconds the scene has been live. steps: steps taken this frame.
    // phase: the shatter machine's state; thumps, jostles, resets: what it has said. screen: the canvas's height as last drawn; framed: how
    // many times the camera's numbers were worked out.
    const s = { level: 0, flame: 0, beat: false, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, resets: 0, gaps: 0, screen: 0, framed: 0 };

    function readSettings() {
      how.count = countOf(knob('lanternCount', 60)); how.alpha = alphaOf(knob('dragonOpacity', 60)); how.inner = innerOf(knob('dragonOpacity', 60));
      how.rate = rateOf(knob('fireworkRate', 50)); how.drift = driftOf(knob('cameraDrift', 50));
    }
    // A canvas texture painted by `paint(context)`.
    function painted(k, w, h, paint, colour, wrap) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      paint(c.getContext('2d'));
      const t = k.keep(new THREE.CanvasTexture(c));
      t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      if (wrap) t.wrapS = THREE.RepeatWrapping;
      t.anisotropy = 4;
      return t;
    }
    // three.js's own material, faded at the canvas's edge (and, for a lantern's gold, warmed by its glow).
    function solid(k, o, gold) {
      const m = k.keep(new THREE.MeshStandardMaterial(Object.assign({ metalness: 0.15, roughness: 0.55, transparent: true }, o)));
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uRes = U.uRes; sh.uniforms.uHomePV = U.uHomePV;
        sh.vertexShader = patch(sh.vertexShader, SOLID_VERT); sh.fragmentShader = patch(sh.fragmentShader, SOLID_FRAG);
        if (gold) { sh.vertexShader = patch(sh.vertexShader, GOLD_VERT); sh.fragmentShader = patch(sh.fragmentShader, GOLD_FRAG); }
      };
      m.customProgramCacheKey = () => (gold ? 'lunar-gold' : 'lunar-solid');
      return m;
    }
    // Parts made into one geometry: each { g, m (a Matrix4, or none), c (a linear colour, or fn(cx, cy, cz) giving one for each triangle) }.
    function merge(list) {
      const done = [];
      let total = 0;
      for (const p of list) {
        let g = p.g;
        if (g.index) { const ng = g.toNonIndexed(); g.dispose(); g = ng; }
        if (p.m) g.applyMatrix4(p.m);
        if (!g.attributes.normal) g.computeVertexNormals();
        done.push([g, p.c]); total += g.attributes.position.count;
      }
      const pos = new Float32Array(3 * total), nor = new Float32Array(3 * total), col = new Float32Array(3 * total), uv = new Float32Array(2 * total);
      let o = 0;
      for (const [g, c] of done) {
        const PA = g.attributes.position.array, cnt = g.attributes.position.count;
        pos.set(PA, 3 * o); nor.set(g.attributes.normal.array, 3 * o);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, 2 * o);
        for (let q = 0; q < cnt; q += 3) {
          const cc = typeof c === 'function' ? c((PA[3 * q] + PA[3 * q + 3] + PA[3 * q + 6]) / 3, (PA[3 * q + 1] + PA[3 * q + 4] + PA[3 * q + 7]) / 3, (PA[3 * q + 2] + PA[3 * q + 5] + PA[3 * q + 8]) / 3) : c;
          for (let v = 0; v < 3 && q + v < cnt; v++) col.set(cc, 3 * (o + q + v));
        }
        o += cnt;
        g.dispose();
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      return out;
    }
    const mtx = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
    const ball = (r, x, y, z, sx, sy, sz, rx, ry, rz, seg) => ({ g: new THREE.SphereGeometry(r, seg || 18, Math.max(8, Math.round((seg || 18) * 0.65))), m: mtx(x, y, z, rx, ry, rz, sx, sy, sz) });
    // A cone from base along dir.
    function cone(r, len, base, dir, segs) {
      const g = new THREE.ConeGeometry(r, len, segs || 8), d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(base[0], base[1], base[2]).addScaledVector(d, len / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), new THREE.Vector3(1, 1, 1)));
      return g;
    }
    // A ring of `tube` thickness, radius r, at (x, y, z), facing n.
    function ring(r, tube, x, y, z, n) {
      const g = new THREE.TorusGeometry(r, tube, 8, 22);
      g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(n[0], n[1], n[2]).normalize()), new THREE.Vector3(1, 1, 1)));
      return g;
    }
    function tubeIndex(m, sides) {
      const idx = [];
      for (let i = 0; i < m - 1; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + 1, c = a + sides + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      return idx;
    }
    // A fixed tube through the control points.
    function tube(ctrl, r0, r1, segs, sides) {
      const pts = new Float64Array(3 * segs), curve = new THREE.CatmullRomCurve3(ctrl.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      curve.getPoints(segs - 1).forEach((p, i) => { pts[3 * i] = p.x; pts[3 * i + 1] = p.y; pts[3 * i + 2] = p.z; });
      const pos = new Float32Array(3 * segs * (sides + 1)), nor = new Float32Array(pos.length);
      tubeInto(pos, nor, 0, pts, segs, r0, r1, sides);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(tubeIndex(segs, sides));
      return g;
    }
    // A geometry whose points (and normals) are the sheet's own lists, sent each frame.
    function live(k, pos, nor, uv, idx, colour) {
      const g = k.keep(new THREE.BufferGeometry());
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
      if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      if (colour) { const c = new Float32Array(pos.length); for (let i = 0; i < c.length; i += 3) c.set(colour, i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      g.setIndex(idx);
      return g;
    }

    // The head, carved and painted: built along +x (forward), y up, z to its right. A skull and cheeks, a long snout with a gold ridge and
    // a gold lip line, a bulbous gold nose with flared nostrils, heavy carved brows over small fierce eyes (amber, slit pupils, a gold
    // rim, a lid slanting down to the snout), a forehead plate with a jewel, antlers, finned ears, a mane of spikes round the back, the
    // upper teeth and fangs. The jaw (its own part, hinged under the ears) has a gold chin, a lip line, teeth, a tongue and a long beard.
    function headParts() {
      const red = lin([200, 26, 28]), redDeep = lin([120, 12, 16]), gold = lin([242, 182, 56]), goldDeep = lin([196, 124, 32]), cream = lin([250, 238, 210]), white = lin([252, 250, 244]);
      const black = lin([12, 8, 10]), mouth = lin([66, 8, 12]), amber = lin([255, 168, 24]), green = lin([40, 150, 80]);
      const hp = [];
      // the skull, the cheeks, the snout, the ridge up it, the nose and the forehead plate (HEAD_SOLID)
      [red, red, red, red, gold, gold, gold].forEach((c, i) => hp.push({ ...ball(1, ...HEAD_SOLID[i]), c }));
      hp.push({ ...ball(0.075, 0.2, 0.52, 0, 1, 1, 1, 0, 0, 0, 12), c: green });        // a jewel on it
      hp.push({ ...ball(1, ...HEAD_SOLID[7]), c: mouth });                               // the inside of the mouth
      for (const z of [1, -1]) {
        // flared nostrils: a rim turned out and up, a dark hole, and a curl of gold flaring back from each
        hp.push({ g: ring(0.07, 0.03, 1.07, 0.21, 0.12 * z, [0.7, 0.5, 0.5 * z]), c: redDeep });
        hp.push({ ...ball(1, 1.08, 0.215, 0.125 * z, 0.035, 0.05, 0.05, 0, 0.6 * z, 0, 10), c: black });
        hp.push({ g: cone(0.045, 0.2, [1.02, 0.22, 0.2 * z], [-0.4, 0.55, 1.0 * z], 7), c: gold });
        // the gold lip line along the upper jaw
        hp.push({ g: tube([[0.12, -0.08, 0.3 * z], [0.5, -0.08, 0.3 * z], [0.85, -0.05, 0.24 * z], [1.0, -0.02, 0.14 * z]], 0.03, 0.022, 12, 6), c: gold });
        // the eyes: small, amber, a slit pupil, a gold rim, a lid slanting down toward the snout, under a heavy carved brow
        hp.push({ ...ball(0.1, 0.37, 0.3, 0.3 * z, 1, 0.78, 1, 0, 0, 0, 14), c: white });
        hp.push({ ...ball(0.062, 0.44, 0.3, 0.355 * z, 1, 1, 0.5, 0, 0.6 * z, 0, 12), c: amber });
        hp.push({ ...ball(1, 0.475, 0.3, 0.385 * z, 0.012, 0.05, 0.016, 0, 0.6 * z, 0, 8), c: black });
        hp.push({ g: ring(0.098, 0.018, 0.38, 0.3, 0.31 * z, [0.5, 0.1, 0.86 * z]), c: gold });
        hp.push({ ...ball(1, 0.38, 0.36, 0.3 * z, 0.13, 0.05, 0.12, 0.25 * z, 0, -0.38), c: red });        // the lid
        hp.push({ ...ball(1, 0.31, 0.44, 0.26 * z, 0.32, 0.1, 0.13, 0.32 * z, -0.35 * z, -0.48), c: gold });   // the brow ridge, frowning
        hp.push({ ...ball(1, 0.3, 0.4, 0.28 * z, 0.28, 0.06, 0.11, 0.3 * z, -0.3 * z, -0.5), c: redDeep });     // its shadowed underside
        for (let b = 0; b < 3; b++) hp.push({ g: cone(0.05, 0.36 - b * 0.06, [0.24 - b * 0.11, 0.5 + b * 0.02, 0.27 * z], [-0.6, 0.8, 0.35 * z]), c: cream });   // brow tufts
        // teeth and fangs
        for (let k = 0; k < 5; k++) hp.push({ g: cone(0.028, 0.09, [0.45 + k * 0.12, -0.11, (0.24 - k * 0.012) * z], [0, -1, 0], 6), c: white });
        hp.push({ g: cone(0.042, 0.17, [0.9, -0.1, 0.17 * z], [0.1, -1, 0], 7), c: white });
        // the antlers, swept back, with a tine
        hp.push({ g: tube([[-0.05, 0.42, 0.15 * z], [-0.2, 0.72, 0.24 * z], [-0.48, 0.96, 0.32 * z], [-0.82, 1.05, 0.35 * z], [-1.05, 1.0, 0.33 * z]], 0.08, 0.018, 18, 8), c: gold });
        hp.push({ g: tube([[-0.38, 0.9, 0.29 * z], [-0.34, 1.1, 0.35 * z], [-0.42, 1.27, 0.38 * z]], 0.045, 0.012, 8, 6), c: gold });
        // the ears: fins behind the cheeks
        hp.push({ ...ball(1, -0.22, 0.22, 0.42 * z, 0.32, 0.16, 0.035, 0.2 * z, 0.5 * z, 0.5), c: goldDeep });
        hp.push({ ...ball(1, -0.3, 0.06, 0.4 * z, 0.3, 0.1, 0.03, 0.1 * z, 0.45 * z, 0.2), c: gold });
      }
      // the mane: a ruff of spikes round the back of the head in two rows, cream, gold and red
      for (let i = 0; i < 17; i++) {
        const a = -2.0 + 4.0 * i / 16, cy = Math.cos(a), cz = Math.sin(a), len = 0.62 + 0.2 * Math.cos(a * 2.3) + (i % 2 ? 0.1 : 0);
        hp.push({ g: cone(0.085, len, [-0.38, 0.12 + 0.3 * cy, 0.33 * cz], [-1, 0.95 * cy, 1.05 * cz], 7), c: i % 2 ? cream : gold });
      }
      for (let i = 0; i < 9; i++) {
        const a = -1.6 + 3.2 * i / 8, cy = Math.cos(a), cz = Math.sin(a);
        hp.push({ g: cone(0.07, 0.42, [-0.25, 0.14 + 0.22 * cy, 0.25 * cz], [-0.8, 1.2 * cy, 1.2 * cz], 7), c: i % 2 ? red : cream });
      }
      const jp = [];
      jp.push({ ...ball(1, ...JAW_SOLID[0]), c: red });                                  // the lower jaw
      jp.push({ ...ball(1, ...JAW_SOLID[1]), c: gold });                                 // the chin
      jp.push({ ...ball(1, 0.44, 0.04, 0, 0.36, 0.035, 0.13), c: lin([226, 70, 96]) }); // the tongue, its tip curled
      jp.push({ ...ball(1, 0.86, 0.1, 0, 0.13, 0.03, 0.08, 0, 0, 0.6), c: lin([226, 70, 96]) });
      for (const z of [1, -1]) {
        jp.push({ g: tube([[0.1, -0.02, 0.26 * z], [0.5, 0.0, 0.25 * z], [0.92, 0.0, 0.14 * z]], 0.028, 0.02, 10, 6), c: gold });   // the lip line
        for (let k = 0; k < 4; k++) jp.push({ g: cone(0.026, 0.08, [0.5 + k * 0.12, 0.02, (0.2 - k * 0.01) * z], [0, 1, 0], 6), c: white });
        jp.push({ g: cone(0.036, 0.13, [0.86, 0.03, 0.12 * z], [0.05, 1, 0], 7), c: white });   // the lower fangs
        for (let b = 0; b < 6; b++) { const bd = BEARDS[(z > 0 ? 0 : 6) + b]; jp.push({ g: cone(bd.r, bd.len, bd.at, bd.dir, 6), c: bd.cream ? cream : white }); }   // the beard
      }
      for (let b = 12; b < BEARDS.length; b++) { const bd = BEARDS[b]; jp.push({ g: cone(bd.r, bd.len, bd.at, bd.dir, 6), c: bd.cream ? cream : white }); }   // the beard under the chin
      const tp = [];   // the tail: a fan of fur and fins
      for (let i = 0; i < 7; i++) { const a = -1.1 + 2.2 * i / 6; tp.push({ g: cone(0.09, 0.75 + 0.25 * Math.cos(a * 1.5), [0, 0, 0], [1, 0.9 * Math.sin(a) + 0.35, 0.35 * Math.cos(a * 3)], 7), c: i % 2 ? cream : gold }); }
      return { head: merge(hp), jaw: merge(jp), tail: merge(tp) };
    }

    function build(k) {
      THREE = k.THREE; camera = k.camera; HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(7) });
      readSettings(); lay(street); snapLooks(street, how); warmUp(street);
      const scene = k.scene, V3 = (c) => new THREE.Vector3(...lin(c));
      home = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
      U = {
        uRes: { value: new THREE.Vector2(1728, 624) }, uHomePV: { value: new THREE.Matrix4() }, uAspect: { value: 1728 / 624 }, uMinR: { value: 0.004 }, uPx1: { value: 0.003 }, uPx: { value: 500 },
        uLP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -50, 0, 0)) }, uLC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
        uKeyDir: { value: new THREE.Vector3(...KEY).normalize() }, uKeyC: { value: V3(PAPER_C.key) }, uSkyC: { value: V3(PAPER_C.sky) }, uGroundC: { value: V3(PAPER_C.ground) },
        uRed: { value: V3(PAPER_C.red) }, uRib: { value: V3(PAPER_C.rib) }, uHot: { value: V3(PAPER_C.hot) }, uCore: { value: V3(PAPER_C.core) }, uGold: { value: V3(PAPER_C.gold) }, uGoldHot: { value: V3(PAPER_C.goldHot) },
        uCordC: { value: V3(CORD_C) }, uPuff: { value: null }, uSmokeC: { value: V3(SMOKE_C) }, uSmokeLit: { value: SMOKE_LIT },
        uPearl: { value: new THREE.Vector4() }, uFlick: { value: new THREE.Vector4() }, uHeat: { value: 1 },
      };
      const shader = (vertexShader, fragmentShader, extra) => k.keep(new THREE.ShaderMaterial(Object.assign({ vertexShader, fragmentShader, uniforms: U, transparent: true }, extra)));
      const quad = () => { const g = k.keep(new THREE.InstancedBufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
      const dyn = (arr, w) => new THREE.InstancedBufferAttribute(arr, w).setUsage(THREE.DynamicDrawUsage);

      // The street's light: warm from the lanterns above and in front, a cool rim from behind, and the lights the brightest sources hold.
      const key = new THREE.DirectionalLight(0xffe2c4, 2.6); key.position.set(-4, 7, 10);
      const rim = new THREE.DirectionalLight(0x8fa0ff, 1.4); rim.position.set(3, 5, -10);
      scene.add(new THREE.HemisphereLight(0xffc89a, 0x3a2030, 1.5), key, rim);
      for (let i = 0; i < NL; i++) { const l = new THREE.PointLight(0xffffff, 0, LAMP_R, 2); scene.add(l); lamps.push(l); }
      pearlLight = new THREE.PointLight(0xffb060, 0, 5, 2); scene.add(pearlLight);

      // The cords: drawn first, so the camera's numbers are worked out as they are.
      cordGeo = quad();
      cordGeo.setAttribute('cA', dyn(sent.cA, 4)); cordGeo.setAttribute('cB', dyn(sent.cB, 4)); cordGeo.instanceCount = CORDS;
      const cords = new THREE.Mesh(cordGeo, shader(CORD_VERT, CORD_FRAG));
      cords.renderOrder = 0;
      cords.onBeforeRender = (r, sc, cam) => frameOf(cam);

      // The lanterns: paper, and gold (caps, knob, knot, tassel), each instanced on the sheet's matrices.
      const pg = k.keep(new THREE.SphereGeometry(1, 48, 16, 0, TAU, 0.44, Math.PI - 0.88));
      { const p = pg.attributes.position, uv = pg.attributes.uv;
        for (let i = 0; i < p.count; i++) {
          const f = (uv.getX(i) * 12) % 1, bulge = 0.93 + 0.07 * Math.pow(Math.sin(Math.PI * f), 0.6);
          p.setXYZ(i, p.getX(i) * bulge, p.getY(i) * 0.86 - SHAPE_R[0], p.getZ(i) * bulge);
        }
        pg.computeVertexNormals(); }
      const goldC = lin([214, 160, 58]), goldDark = lin([150, 96, 30]), knotRed = lin([180, 20, 18]);
      const lg = k.keep(merge([
        { g: new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8), m: mtx(0, -0.05, 0), c: goldDark },
        { g: new THREE.CylinderGeometry(0.4, 0.45, 0.13, 24), m: mtx(0, -0.16, 0), c: goldC },
        { g: new THREE.CylinderGeometry(0.45, 0.38, 0.13, 24), m: mtx(0, -1.82, 0), c: goldC },
        { g: new THREE.SphereGeometry(0.11, 12, 8), m: mtx(0, -1.98, 0), c: knotRed },
        { g: new THREE.CylinderGeometry(0.09, 0.2, 0.78, 20, 1, false), m: mtx(0, -2.47, 0), c: (cx, cy, cz) => ((Math.floor((Math.atan2(cz, cx) / TAU + 1) * 20) % 2) ? lin([240, 186, 70]) : lin([196, 120, 36])) },
      ]));
      glowAttr = dyn(sent.lanG, 4);
      pg.setAttribute('iGlow', glowAttr); lg.setAttribute('iGlow', glowAttr);
      lanPaper = new THREE.InstancedMesh(pg, shader(LANTERN_VERT, LANTERN_FRAG), LMAX);
      lanGold = new THREE.InstancedMesh(lg, solid(k, { vertexColors: true, roughness: 0.42, metalness: 0.35 }, true), LMAX);
      const lanM = dyn(sent.lanM, 16);
      for (const m of [lanPaper, lanGold]) { m.instanceMatrix = lanM; m.count = 0; m.renderOrder = 2; }
      // their halos, and the pearl's: added light
      haloGeo = quad();
      haloGeo.setAttribute('iH', dyn(sent.halo, 4)); haloGeo.setAttribute('iHC', dyn(sent.haloC, 3)); haloGeo.instanceCount = LMAX + 1;
      const halos = new THREE.Mesh(haloGeo, k.addLight(shader(HALO_VERT, HALO_FRAG)));
      halos.renderOrder = 6;

      // The firecrackers: two strings, each cracker a red tube with gold ends and a fuse.
      const cg = k.keep(merge([
        { g: new THREE.CylinderGeometry(0.034, 0.034, 0.2, 10, 1, false), m: null, c: (cx, cy) => (Math.abs(cy) > 0.072 ? lin([236, 182, 64]) : lin([206, 22, 20])) },
        { g: new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4), m: mtx(0, 0.13, 0), c: lin([60, 40, 30]) },
      ]));
      crackMesh = new THREE.InstancedMesh(cg, solid(k, { vertexColors: true, roughness: 0.6, metalness: 0.05 }), 2 * CRACK.N);
      crackMesh.instanceMatrix = dyn(sent.crM, 16); crackMesh.count = 0; crackMesh.renderOrder = 2;

      // The dragon.
      const bodyTex = painted(k, 1024, 256, paintScales, true, true);
      const bodyMat = solid(k, { map: bodyTex, emissive: 0xffffff, emissiveMap: bodyTex, emissiveIntensity: 0.1, roughness: 0.5, metalness: 0.12 });
      const headMat = solid(k, { vertexColors: true, roughness: 0.48, metalness: 0.12, emissive: 0x2a0c06, emissiveIntensity: 1 });
      const fringeMat = solid(k, { map: painted(k, 256, 64, (x) => paintFringe(x, rng(SEED + 9)), true, true), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8, metalness: 0, emissive: 0x30261a, emissiveIntensity: 1 });
      const finMat = solid(k, { map: painted(k, 512, 64, paintFin, true, true), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, emissive: 0x401808, emissiveIntensity: 1 });
      const poleMat = solid(k, { color: 0x8a5a2a, alphaMap: painted(k, 4, 64, paintPoleFade, false, false), depthWrite: false, roughness: 0.6 });
      const pearlMat = solid(k, { color: 0xfff2e0, emissive: 0xffc878, emissiveIntensity: 0.9, roughness: 0.18, metalness: 0.1 });
      dragonMats = { body: bodyMat, head: headMat, fringe: fringeMat, fin: finMat, pole: poleMat, pearl: pearlMat };
      const vb = NR * (NS + 1), buv = new Float32Array(2 * vb), bidx = [];
      for (let i = 0; i < NR; i++) for (let j = 0; j <= NS; j++) { const o = 2 * (i * (NS + 1) + j); buv[o] = (S0 + i * BODY_LEN / (NR - 1)) / 10.5; buv[o + 1] = j / NS; }
      for (let i = 0; i < NR - 1; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + 1, c = a + NS + 1, d = c + 1; bidx.push(a, b, c, b, d, c); }
      bodyGeo = live(k, sent.body, sent.bodyN, buv, bidx);
      const ribbon = (strips, uScale) => {
        const cnt = strips * NR * 2, uv = new Float32Array(2 * cnt), idx = [];
        for (let q = 0; q < strips; q++) for (let i = 0; i < NR; i++) {
          const o = q * NR * 2 + i * 2, s2 = (S0 + i * BODY_LEN / (NR - 1)) / uScale;
          uv[2 * o] = s2; uv[2 * o + 1] = 1; uv[2 * o + 2] = s2; uv[2 * o + 3] = 0;
          if (i < NR - 1) idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
        }
        return { uv, idx };
      };
      const fr = ribbon(2, 1.0), fn = ribbon(1, 2.3);
      fringeGeo = live(k, sent.fringe, sent.fringeN, fr.uv, fr.idx); finGeo = live(k, sent.fin, sent.finN, fn.uv, fn.idx);
      const one = tubeIndex(WSEG, WSIDES);
      whiskGeo = live(k, sent.whisk, sent.whiskN, null, one.concat(one.map((v) => v + WSEG * (WSIDES + 1))), lin([242, 182, 56]));
      liveGeos = [bodyGeo, fringeGeo, finGeo, whiskGeo];
      const hp = headParts();
      for (const g of [hp.head, hp.jaw, hp.tail]) k.keep(g);
      const body = new THREE.Mesh(bodyGeo, bodyMat), fringe = new THREE.Mesh(fringeGeo, fringeMat), fin = new THREE.Mesh(finGeo, finMat), whiskers = new THREE.Mesh(whiskGeo, headMat);
      headMesh = new THREE.Mesh(hp.head, headMat); headMesh.matrixAutoUpdate = false;
      jawGroup = new THREE.Group(); jawGroup.position.set(JAW_AT[0], JAW_AT[1], 0);
      const jawMesh = new THREE.Mesh(hp.jaw, headMat);
      jawGroup.add(jawMesh); headMesh.add(jawGroup);
      tailMesh = new THREE.Mesh(hp.tail, headMat); tailMesh.matrixAutoUpdate = false;
      const poleGeo = k.keep(new THREE.CylinderGeometry(0.035, 0.035, POLE_LEN, 6)); poleGeo.translate(0, -POLE_LEN / 2, 0);
      poleMesh = new THREE.InstancedMesh(poleGeo, poleMat, POLES + 1); poleMesh.instanceMatrix = dyn(sent.poles, 16);
      pearlMesh = new THREE.Mesh(k.keep(new THREE.SphereGeometry(PEARL_R, 24, 16)), pearlMat);
      const flameGeo = k.keep(new THREE.PlaneGeometry(2, 2));
      const flame = new THREE.Mesh(flameGeo, k.addLight(shader(FLAME_VERT, FLAME_FRAG)));
      // For a dragon drawn less than whole: the same shapes drawn first into depth only, so that only its nearest surface is seen.
      const depthMat = k.keep(new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }));
      for (const [g, parent] of [[bodyGeo, null], [whiskGeo, null], [hp.head, headMesh], [hp.jaw, jawGroup], [hp.tail, tailMesh]]) {
        const m = new THREE.Mesh(g, depthMat); m.renderOrder = 3; m.visible = false;
        if (parent) parent.add(m); else scene.add(m);
        prepass.push(m);
      }
      dragonColour = [body, headMesh, jawMesh, whiskers, tailMesh, fringe, fin, pearlMesh];
      for (const m of dragonColour) m.renderOrder = 4;
      poleMesh.renderOrder = 4; flame.renderOrder = 6;

      // The sparks: one quad, instanced, drawn two ways from the sheet's own lists.
      sparkGeo = quad();
      for (const name of ['iA', 'iB', 'iC', 'iD']) { const a = dyn(sent[name], 4); sparkGeo.setAttribute(name, a); sparkAttrs.push(a); }
      sparkGeo.instanceCount = 1;
      const sparkMat = (mode, light) => { const m = shader(SPARK_VERT, SPARK_FRAG, { defines: { MODE: mode }, depthWrite: false }); return light ? k.addLight(m) : m; };
      const dotBlend = (m) => Object.assign(m, { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
      const glow = new THREE.Mesh(sparkGeo, sparkMat(1, true)); glow.renderOrder = 7;
      const dots = new THREE.Mesh(sparkGeo, dotBlend(sparkMat(0, false))); dots.renderOrder = 9;
      // The paper: one card, instanced, each its own colour.
      paperMesh = new THREE.InstancedMesh(k.keep(new THREE.PlaneGeometry(1, 1)), solid(k, { side: THREE.DoubleSide, roughness: 0.45, metalness: 0.3, emissive: 0x3a1a08, emissiveIntensity: 0.6 }), PAPERS);
      paperMesh.instanceMatrix = dyn(sent.pM, 16); paperMesh.instanceColor = dyn(sent.pC, 3); paperMesh.count = 0; paperMesh.renderOrder = 5;
      // The smoke.
      U.uPuff.value = painted(k, 512, 512, (x) => paintPuffs(x, rng(SEED + 5)), false, false);
      smokeGeo = k.keep(new THREE.BufferGeometry());
      smokeGeo.setAttribute('position', new THREE.BufferAttribute(sent.smPos, 3).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(sent.smSize, 1).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sent.smAlpha, 1).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setAttribute('aInfo', new THREE.BufferAttribute(sent.smInfo, 3).setUsage(THREE.DynamicDrawUsage));
      smokeGeo.setDrawRange(0, 1);
      const smoke = new THREE.Points(smokeGeo, shader(SMOKE_VERT, SMOKE_FRAG, { depthWrite: false }));
      smoke.renderOrder = 8;
      const all = [cords, lanPaper, lanGold, halos, crackMesh, body, fringe, fin, whiskers, headMesh, tailMesh, poleMesh, pearlMesh, flame, glow, dots, paperMesh, smoke];
      for (const m of all) { m.frustumCulled = false; if (!m.parent) scene.add(m); }
      headMesh.traverse((o) => { o.frustumCulled = false; });
      for (const m of prepass) m.frustumCulled = false;
      parts = { cords, paper: lanPaper, gold: lanGold, halos, crackers: crackMesh, body, fringe, fin, whiskers, head: headMesh, jaw: jawGroup, tail: tailMesh, poles: poleMesh, pearl: pearlMesh, flame, glow, dots, bits: paperMesh, smoke };
      show();
    }

    // The street is dressed, and what was worked out is put on the scene.
    function show() {
      dress(sent, street, smallOf(s.screen || 624));
      // the lanterns and their halos
      lanPaper.count = lanGold.count = sent.lanN;
      range(lanPaper.instanceMatrix, sent.lanN); range(glowAttr, sent.lanN);
      range(haloGeo.attributes.iH, LMAX + 1); range(haloGeo.attributes.iHC, LMAX + 1);
      range(cordGeo.attributes.cA, sent.cordN); range(cordGeo.attributes.cB, sent.cordN); cordGeo.instanceCount = sent.cordN;
      crackMesh.count = sent.crN; range(crackMesh.instanceMatrix, sent.crN);
      // the dragon, drawn while there is any of it; less than whole, only its nearest surface
      const A = sent.alpha, shown = A > 0.004, whole = A >= 0.999;
      for (let i = 0; i < dragonColour.length; i++) dragonColour[i].visible = shown;
      parts.poles.visible = parts.flame.visible = shown;
      if (shown) {
        for (let i = 0; i < liveGeos.length; i++) { const g = liveGeos[i]; g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; }
        headMesh.matrix.fromArray(sent.head); headMesh.matrixWorldNeedsUpdate = true;
        jawGroup.rotation.z = sent.jaw;
        tailMesh.matrix.fromArray(sent.tail); tailMesh.matrixWorldNeedsUpdate = true;
        range(poleMesh.instanceMatrix, POLES + 1);
        pearlMesh.position.set(sent.pearl[0], sent.pearl[1], sent.pearl[2]); pearlMesh.rotation.y = sent.spin;
        for (let i = 0; i < WHOLE_MATS.length; i++) { const m = dragonMats[WHOLE_MATS[i]]; m.opacity = A; m.depthWrite = true; }
        for (let i = 0; i < CUT_MATS.length; i++) { const m = dragonMats[CUT_MATS[i]]; m.opacity = A; m.alphaTest = Math.max(0.02, 0.5 * A); }
        dragonMats.pole.opacity = 0.9 * A;
        dragonMats.body.emissiveIntensity = 0.1 + 0.3 * sent.inner; dragonMats.head.emissiveIntensity = 1 + 1.6 * sent.inner; dragonMats.pearl.emissiveIntensity = 0.9 + 0.8 * sent.inner;
      }
      for (let i = 0; i < prepass.length; i++) prepass[i].visible = shown && !whole;
      U.uPearl.value.set(sent.pearl[0], sent.pearl[1], sent.pearl[2], shown ? FLAME[0] * A : 0);
      U.uFlick.value.set(sent.flick[0], sent.flick[1], sent.flick[2], sent.flick[3]); U.uHeat.value = sent.heat * A * (1 + 0.6 * sent.inner);
      pearlLight.position.set(sent.pearl[0], sent.pearl[1], sent.pearl[2]); pearlLight.intensity = shown ? 3 * sent.heat * A : 0;
      // the paper, the sparks and the smoke, sent only while there is some (and once more as the last goes)
      paperMesh.count = sent.pN;
      if (sent.pN > 0 || paperWas > 0) { range(paperMesh.instanceMatrix, sent.pN); range(paperMesh.instanceColor, sent.pN); }
      paperWas = sent.pN;
      const top = Math.max(1, sent.top);
      for (let i = 0; i < sparkAttrs.length; i++) range(sparkAttrs[i], top);
      sparkGeo.instanceCount = top;
      if (sent.smTop > 0 || smokeWas > 0) {
        const g = smokeGeo.attributes, m = Math.max(1, sent.smTop);
        for (let i = 0; i < SMOKE_LISTS.length; i++) range(g[SMOKE_LISTS[i]], m);
        smokeGeo.setDrawRange(0, m);
      }
      smokeWas = sent.smTop;
      // the lights
      for (let n = 0; n < NL; n++) {
        U.uLP.value[n].set(sent.lp[4 * n], sent.lp[4 * n + 1], sent.lp[4 * n + 2], sent.lp[4 * n + 3]);
        U.uLC.value[n].set(sent.lc[3 * n], sent.lc[3 * n + 1], sent.lc[3 * n + 2]);
        const l = lamps[n];
        l.position.set(sent.lp[4 * n], sent.lp[4 * n + 1], sent.lp[4 * n + 2]); l.color.setRGB(sent.lc[3 * n], sent.lc[3 * n + 1], sent.lc[3 * n + 2]); l.intensity = LAMP_I * sent.lp[4 * n + 3];
      }
    }

    // What hangs on the camera, worked out as the cords are drawn (the first thing drawn), so from the camera as the kit placed it for this
    // very frame: the canvas's size, and the fades' camera (the undrifted one, with no Scene placement: so the fades slide and scale with
    // the scene as it is placed, and stay put as the camera drifts).
    function frameOf(cam) {
      const ch = cam.view && cam.view.fullHeight > 0 ? cam.view.fullHeight : 300, cw = cam.view && cam.view.fullWidth > 0 ? cam.view.fullWidth : 600, rs = TimbreScene.renderScale(ch);
      s.screen = ch;
      U.uRes.value.set(cw * rs, ch * rs); U.uAspect.value = cam.aspect;
      U.uMinR.value = 1.5 / ch;   // a spark is never less than a pixel and a half across
      U.uPx1.value = 2 / ch;      // a pixel, in the view's own measure
      U.uPx.value = (ch * rs) / (2 * TAN_V) * cam.zoom;
      const d = TimbreScene.fitDistance(FRAME.width, FRAME.height, FOV, cam.aspect), p = TILT * RAD;
      home.position.set(FRAME.center[0], FRAME.center[1] + d * Math.sin(p), FRAME.center[2] + d * Math.cos(p));
      home.lookAt(FRAME.center[0], FRAME.center[1], FRAME.center[2]); home.updateMatrixWorld();
      if (home.aspect !== cam.aspect) { home.aspect = cam.aspect; home.updateProjectionMatrix(); }
      U.uHomePV.value.multiplyMatrices(home.projectionMatrix, home.matrixWorldInverse);
      s.framed++;
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the street stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      if (lastNow !== null && now - lastNow > 1000) { s.gaps++; heedGap(street, false); }
      lastNow = now;
      // The sound: each voice's run of log bands, without Gain (the shape of the voice is the same however loud it comes in: the kit's
      // level, which carries Gain, sets how many lanterns are lit); the kit's level, voice and syllables.
      const heardBands = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame; s.beat = !!audio.beat;
      if (audio.beat) how.beat = true;
      how.mic = !!micActive; how.idle = !!cfgIdleAnim;
      readSettings();

      // The thump. The machine hears the peaks (its first 'shatter', then each a 'jostle'; none until the mic has been on 0.4 s), and each
      // is celebrate()'s: a celebration, or while one is on or in its rest, an accent. The peak is the raw input level, before Gain. With
      // nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(knob('celebrationSensitivity', 50));
      const event = heedMachine(street, machine, ask);
      if (event === 'shatter') s.thumps++;
      else if (event === 'jostle') s.jostles++;
      else if (event === 'reset') s.resets++;   // the page had stopped drawing while the machine was in pieces
      s.phase = machine.state;

      s.steps = s.live ? advance(street, dt, how) : 0;
      s.stepped += s.steps;
      // The canvas's height is worked out as the frame is drawn (frameOf), after this; for the first frame it is read once from the canvas,
      // so that the street is drawn at its size on a small page from the start.
      if (!s.screen && typeof document !== 'undefined' && document.getElementById) { const c = document.getElementById('vizCanvas3D'), h = c ? c.clientHeight : 0; if (h > 0) s.screen = h; }
      show();
      s.orbit = k.orbit = sent.orbit;
    }

    return {
      frame: { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() },
      fov: FOV,
      pitch: TILT,
      groundColor: 0x101010,
      cooling: [LINGER, LINGER, LINGER],   // no afterglow: nothing here leaves a trail
      build,
      update,
      debug() {
        if (!parts) return Object.assign({}, s);
        const st = street, d = Object.assign({
          time: st.clock, left: st.left, sea: st.sea, lift: st.lift, gate: st.gate, voice: st.voice, talk: st.talk, wind: st.wind,
          rows: Array.from(st.rows), z: Array.from(st.z), tone: Array.from(st.tone),
          stage: STAGE_NAMES[st.stage], celebrations: st.celebrations, resumes: st.resumes, accents: st.accents, accentsHeld: st.accentsHeld, restarts: st.restarts, thumpsHeard: st.thumps,
          lanterns: st.lanterns, lit: st.lit, share: st.share, brightest: st.brightest, pops: st.pops, popped: st.popped, fired: st.fired,
          coil: st.coilW, rear: st.rear, jaw: st.jaw, facing: facingAngle(st), head: Array.from(sent.headP), pearl: Array.from(st.pearl),
          live: st.live, hi: st.hi, sparksDropped: st.dropped, papers: st.papers, paperDropped: st.paperDropped, smokes: st.smokes, smokeDropped: st.smokeDropped, flashes: st.flashes, flashesLost: st.flashesLost,
          looks: [st.count, st.lookAlpha, st.lookInner, st.lookRate, st.lookDrift],
          uploads: [lanPaper.instanceMatrix.version, glowAttr.version, ...sparkAttrs.map((a) => a.version), smokeGeo.attributes.position.version, paperMesh.instanceMatrix.version],
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(), drawn: { lanterns: lanPaper.count, gold: lanGold.count, crackers: crackMesh.count, paper: paperMesh.count, sparks: sparkGeo.instanceCount, smoke: smokeGeo.drawRange.count, cords: cordGeo.instanceCount },
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('day', () => street); list('parts', () => parts); list('uniforms', () => U);
        return d;
      },
    };
  }

  globalThis.TimbreLunar = {
    FOV, TILT, FRAME, DIST, CAM0, TAN_V, ASPECTS, SWAY, ORBIT_MOST, SIDE_FADE, CANVAS_FADE, VOICES, BAND_RUNS,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, TALK, ROW_RATE, SEA_RATE, LIFT_RATE, IDLE_SEA, LOOK_RATE, DRIFT_RATE, WIND, GUST,
    STRINGS, NSTR, LMAX, SLOTS, LR, BIG, HANG, STAGGER, SHAPE_R, EMBER, GLOW_RATE, SHARE, SCORE, EDGE, IDLE_SHARE, GROW_RATE, MAKE_ROOM, SIZE_RATE, SWING, FLARE, STR_SWAY,
    LOOP, NR, NS, BODY_LEN, BODY_R, S0, HS, SPEED, WAVE, SPRING, BEND, NECK, LOOK, JAW, JAW_AT, BEARDS, HEAD_SOLID, JAW_SOLID, PEARL, COIL, NECK_RINGS, HIST, DS, POLES, POLE_LEN, POLE_CLEAR, NEAR, POLE_EASE, POLE_RATE, POLE_AHEAD, PEARL_GAP, PEARL_WAY, PEARL_LIFT, HEAD_KEEP, LOOK_TURN, NECK_LEVEL, NECK_SIDE, HEAD_CLEAR, CRACK,
    SPARKS, PAPERS, SMOKES, FLASHES, DEAD, GLITTER, SPARK, FLASH, SPARK_NAMES, RED_P, GOLD_P, SHRED, NL, LIGHTS, LAMP, POP, POP_GATE, POP_HOLD, IDLE_POP,
    NONE, BANG, HOLD, CLEAR, STAGE_NAMES, CELEB, CONFETTI, SHOWER, REST, ACCENT, MIC_REARM, DRIFTERS, SMOKE_IN, SMOKE_OUT, SMOKE_WEAR, SMOKE_DRAG, SMOKE_SPIN, CLEARING,
    GOLD, GOLD_PALE, FLASH_C, RED, RED2, GOLD_P1, GOLD_P2, HOT, FLARE_C,
    CORD_SEG, CORDS, CORD_W, CORD_PX, WSEG, WSIDES, SMALL, HEAD_AT, HEAD_TILT, EDGE_DARK, PALE_SEE, LINGER, LAMP_I, LAMP_R, SMOKE_C, SMOKE_LIT, KEY, PAPER_C, LIT_IN, FLARE_IN, PEARL_R, FLAME, HALO, CORD_C,
    project, orbitAt, countOf, alphaOf, innerOf, rateOf, driftOf, runOf, loudness, settle, rng, hash01, follow, windAt, lin,
    createStreet, lay, rand, hear, looks, snapLooks, levels, perString, cordY, hang, cordAt, hangDir, wideFor, drawnR, sideOf, poseLanterns, rowAt, stepLanterns,
    wrapPi, loopAt, sOf, phiAt, LOOP_S, pearlOn, awayAt, planIn, PLAN, poleReach, overHead, clearOfHead, stepPearl, stepPoles, poleAt, headInto, jawOf, stepDragon, goingOf, headAt, lookStep, turnToward, neckToward, facingAngle, stepJaw,
    headClear: (st, f) => { headAt(st, HD); return headClear(st, f); }, reachTo, BEARD_ENDS,
    spawn, kill, sparks, flash, flashLight, lookOf, stepSparks, paper, confettiBurst, confettiShower, drifter, paperShow, stepPaper, puff, stepSmoke, puffLook,
    crackerAt, swingRoom, chain, stepCrackers, rehang, sourceLights, stepLights, popStep, celebrate, accent, heedGap, micOpening, heedMachine, celebStep, stepStreet, advance, warmUp,
    smallOf, createSheet, setMatrix, lanternTurn, eulerXYZ, axisTurn, through, tubeInto, waveAt, spineOf, dress, dressDragon,
    paintScales, paintFringe, paintFin, paintPoleFade, paintPuffs, definition,
  };
})();
