// Timbre: the Spring effect (id `spring-blossoms`), as `globalThis.TimbreSpring`.
//
// A cherry tree in full blossom stands on a floating grassy mound. A low warm sun behind it and
// to the left throws its moving shadow forward over the mound and the unseen ground.
//
// The voice is a wind from the left: a steady breeze builds while you talk, and each syllable is
// a gust that crosses the canopy from left to right in about a second. Every piece of the tree
// bends on a damped spring; petals come off at the gust's leading edge, more the louder the
// voice, tumble downwind and settle on the mound, and a later gust lifts them off again. Each of
// the eight main boughs listens to one of the eight lowest log bands, the lowest bough the lowest
// band, and its blossom swells and glows while it sounds. A thump of the mic is a great gust: the
// tree whips downwind and every blossom is stripped into a tilted ring of petals circling the
// bare tree; after the calm wait the ring lets go downwind and the tree blossoms again, the low
// boughs first, each from the trunk outward.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node.
// Valid as BOTH a classic <script> and an ES module (it only assigns `globalThis.TimbreSpring`),
// the same trick as shared/viz-config.js. It follows halloween.js closely.

(function () {
  'use strict';

  // ── The mound and the tree ──────────────────────────────────────────────────
  const MOUND = [2.75, 0.3, 1.5];           // the mound: half its width, its height, half its depth
  const DOME = [2.25, 1.75, 1.1, 1.3];      // the canopy keeps inside a low, wide dome: half its width, the height of its middle, half its height, half its depth
  const SEED = 20260321;                    // what the tree is grown from; its day is made from the next number
  const STEP = 1 / 60, STEPS_MAX = 6;       // the day's step, in seconds, and the most taken in one frame
  //               trunk  limb  bough  branch  twig
  const FLEX =   [0.024, 0.048, 0.08, 0.136, 0.21];   // how far a wind of 1 straight across a piece bends it at its foot, in radians
  const SPRING = [3.0, 4.2, 5.6, 7.5, 10.5];      // how fast it springs back, radians a second (each piece up to a tenth either way)
  const DAMP = 0.3;                         // how damped its spring is (1 would not swing past)
  const TAPER = 0.66;                       // a piece's top is this share of its foot's radius

  // ── The sound and the wind ──────────────────────────────────────────────────
  const WEST = -2.5, EAST = 2.5, GUST_S = 1.0;   // a gust crosses the canopy from WEST to EAST in GUST_S seconds
  const HISTORY = 96;                       // steps of the voice the day remembers (beyond EAST the gust is older still, up to half a crossing more)
  const PUFF = 0.6, PUFF_RATE = 15;         // a beat's share in the gust, and how fast the gust takes it up and lets it go, a second
  const BREEZE_RATE = [1.2, 0.45];          // how fast the breeze builds and dies, a second
  const IDLE_AIR = [0.05, 0.045, 0.8, 0.9, 0.02, 1.7, 0.4];   // the idle air: its mean; a slow wave (how strong, how fast, how far apart across); a quicker one
  const WIND = [0.45, 1.0, 1.3];            // the wind that bends the tree: so much of the breeze, the gust and a thump's blast
  const FRONT_DX = 0.8;                     // the gust's front: how much more it blows at a place than this far downwind
  const BANDS = 8, LEVEL_RATE = [18, 4];    // the boughs' bands, and how fast a bough follows its band, up and down, a second
  const LOOK_RATE = 6;                      // how fast the gust's comb and flash follow Wind strength when it is moved, a second
  const BAND_RUNS = [2, 3];                 // the log bands a bough hears: the lowest bough from band 2 (84 Hz), each bough three bands, so the highest ends with band 25 (4.4 kHz): where a speaking voice is
  const IDLE = [0.5, 0.5, 0.9, 0.15];       // with the mic off and Idle animation on: a swell this high, this fast, this far behind from bough to bough, less this
  const LEAST_PX = 6;                       // a petal is drawn at least this many pixels of the canvas on the screen

  // ── The settings ────────────────────────────────────────────────────────────
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => t * t * (3 - 2 * t);
  const smooth = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));
  const numberOr = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, 0, 100) : otherwise);
  // Petal density (0 to 100) to a share of the usual petals: none at 0, twice as many at 100.
  function shareFor(petalDensity) {
    return numberOr(petalDensity, 50) / 50;
  }
  // Wind strength (0 to 100) to a share of how far the sound bends the tree and carries the petals.
  function windFor(windStrength) {
    return numberOr(windStrength, 50) / 50;
  }
  // How many petals a thump makes into its ring, for Petal density's share.
  const WHIRL = 400;
  function ringFor(share) {
    return Math.round(WHIRL * (0.5 + 0.5 * clamp(share, 0, 2)));
  }
  // The run of log bands bough b hears: its first, and the one after its last. Null if b is not one of the eight.
  function runOf(b) {
    return Number.isInteger(b) && b >= 0 && b < BANDS ? [BAND_RUNS[0] + BAND_RUNS[1] * b, BAND_RUNS[0] + BAND_RUNS[1] * (b + 1)] : null;
  }
  // How loud bough b's band is, 0..1: the mean of its run of log bands (each 0 to 255), times Gain, at most 1.
  function loudness(bins, band, gain) {
    const run = runOf(band);
    if (!bins || !run || bins.length < run[1]) return 0;
    let sum = 0;
    for (let i = run[0]; i < run[1]; i++) sum += bins[i];
    return Math.min(1, (sum / ((run[1] - run[0]) * 255)) * gain);
  }
  // With the mic off and Idle animation on, the boughs swell in turn, from the lowest up.
  function idle(b, t) {
    return Math.max(0, IDLE[0] * Math.sin(IDLE[1] * t - IDLE[2] * b) - IDLE[3]);
  }
  // A petal's least size, in the scene's units, for a canvas `px` pixels tall on the screen that shows `visible` units.
  function leastFor(px, visible) {
    return px > 0 && Number.isFinite(px) ? LEAST_PX * visible / px : 0;
  }
  // All but nothing is nothing, so that what dies away comes to rest.
  function settle(v) {
    return Math.abs(v) < 1e-4 ? 0 : v;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ── The mound ───────────────────────────────────────────────────────────────
  // 1 at the middle of the mound, 0 at its rim, below 0 beyond it.
  const moundQ = (x, z) => 1 - (x / MOUND[0]) * (x / MOUND[0]) - (z / MOUND[2]) * (z / MOUND[2]);
  function moundHeight(x, z) {
    const q = moundQ(x, z);
    return q <= 0 ? 0 : MOUND[1] * Math.pow(q, 0.6) * (1 + 0.12 * Math.sin(2.3 * x + 0.4) * Math.sin(2.9 * z + 1.1));
  }

  // ── Turns (quaternions: x, y, z, w) ─────────────────────────────────────────
  // a × b into out at o (out may be a or b).
  function qMul(out, o, a, ao, b, bo) {
    const ax = a[ao], ay = a[ao + 1], az = a[ao + 2], aw = a[ao + 3], bx = b[bo], by = b[bo + 1], bz = b[bo + 2], bw = b[bo + 3];
    out[o] = ax * bw + aw * bx + ay * bz - az * by;
    out[o + 1] = ay * bw + aw * by + az * bx - ax * bz;
    out[o + 2] = az * bw + aw * bz + ax * by - ay * bx;
    out[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
    return out;
  }
  // A turn of `ang` about the unit axis k, into out at o.
  function qAxis(out, o, k, ang) {
    const s = Math.sin(ang / 2);
    out[o] = k[0] * s; out[o + 1] = k[1] * s; out[o + 2] = k[2] * s; out[o + 3] = Math.cos(ang / 2);
    return out;
  }
  // v turned by q (at o), into out.
  function qTurn(out, q, o, v0, v1, v2) {
    const x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
    const tx = 2 * (y * v2 - z * v1), ty = 2 * (z * v0 - x * v2), tz = 2 * (x * v1 - y * v0);
    out[0] = v0 + w * tx + y * tz - z * ty; out[1] = v1 + w * ty + z * tx - x * tz; out[2] = v2 + w * tz + x * ty - y * tx;
    return out;
  }
  // The turn that takes the unit vector a to the unit vector b (three.js's way), into out.
  function qBetween(out, a, b) {
    let r = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + 1;
    if (r < 1e-8) { r = 0; if (Math.abs(a[0]) > Math.abs(a[2])) { out[0] = -a[1]; out[1] = a[0]; out[2] = 0; } else { out[0] = 0; out[1] = -a[2]; out[2] = a[1]; } }
    else { out[0] = a[1] * b[2] - a[2] * b[1]; out[1] = a[2] * b[0] - a[0] * b[2]; out[2] = a[0] * b[1] - a[1] * b[0]; }
    out[3] = r;
    const l = Math.hypot(out[0], out[1], out[2], out[3]);
    out[0] /= l; out[1] /= l; out[2] /= l; out[3] /= l;
    return out;
  }
  // The turn of three.js's Euler angles (x, y, z, in that order), into out at o.
  function qEuler(out, o, x, y, z) {
    const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    out[o] = s1 * c2 * c3 + c1 * s2 * s3; out[o + 1] = c1 * s2 * c3 - s1 * c2 * s3; out[o + 2] = c1 * c2 * s3 + s1 * s2 * c3; out[o + 3] = c1 * c2 * c3 - s1 * s2 * s3;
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

  // ── Growing the tree ────────────────────────────────────────────────────────
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  // A direction from its way round the trunk and how far above level, squashed front to back (the canopy is wider than deep).
  const aim = (az, el) => norm([Math.cos(el) * Math.cos(az), Math.sin(el), 0.72 * Math.cos(el) * Math.sin(az)]);
  const elevationOf = (d) => Math.asin(clamp(d[1], -1, 1));
  const azimuthOf = (d) => Math.atan2(d[2] / 0.72, d[0]);
  const PINKS = [[1.0, 0.86, 0.90], [1.0, 0.78, 0.85], [0.99, 0.70, 0.79], [1.0, 0.93, 0.95], [0.97, 0.64, 0.75]];

  // The tree, grown from a seed: a trunk, four limbs, eight main boughs (two on each limb), three
  // branches on each bough and three twigs on each branch, the spike's tree; and the clusters of
  // blossom along them, four to a twig, two to a branch and one to a bough.
  //   segs: each piece's parent, how far along it it grows (at), its direction, length, radius,
  //     level (0 trunk to 4 twig), main bough (-1 for the trunk and limbs), where it grows from
  //     (base), how far from the trunk's foot along the tree (depth); its turn at rest (restQ), its
  //     turn in its parent's frame (localQ), the axes it bends and flutters about in its parent's
  //     frame (bendAxis, flutAxis), how straight across the wind it lies (across), the middle of it
  //     across the canopy (midX), its spring (omega), and its flutter's rate and place (flutRate, flutAt)
  //   clusters: each one's piece, how far along it, its radius, where it sits in its piece's frame
  //     (offset), its own turn (q), its tint, depth, how far out it is (reach, 0 to 1), its bough and band
  //   boughBand: each main bough's band, the lowest bough the lowest band
  function growTree(seed) {
    const random = rng(seed);
    const segs = [], clusters = [];
    const y0 = moundHeight(0, 0) - 0.04;
    const inside = (q) => ((q[0] / DOME[0]) ** 2 + ((q[1] - DOME[1]) / DOME[2]) ** 2 + (q[2] / DOME[3]) ** 2) <= 1;
    const grow = (parent, at, dir, len, r, level, bough) => {
      const p = parent < 0 ? null : segs[parent];
      const base = p ? add(p.base, p.dir, p.len * at) : [0, y0, 0];
      if (level >= 2) while (len > 0.18 && !inside(add(base, dir, len))) len *= 0.9;
      segs.push({ parent, at, dir, len, r, level, bough, base, depth: p ? p.depth + p.len * at : 0 });
      return segs.length - 1;
    };
    const bloom = (seg, at, r) => clusters.push({ seg, at, r });
    const trunk = grow(-1, 0, norm([-0.05, 1, 0.03]), 0.8, 0.15, 0, -1);
    let bough = 0;
    for (let i = 0; i < 4; i++) {
      const az = i * Math.PI / 2 + 0.55 + (random() - 0.5) * 0.5, el = 0.62 + 0.25 * random();
      const limb = grow(trunk, 0.88 + 0.12 * random(), aim(az, el), 0.62 + 0.16 * random(), 0.105, 1, -1);
      for (const side of [-1, 1]) {
        const elB = clamp(el - 0.12 + side * 0.2 + 0.12 * (random() - 0.5), 0.25, 1.05);
        const b = grow(limb, 0.95, aim(az + side * (0.45 + 0.2 * random()), elB), 0.92 + 0.22 * random(), 0.074, 2, bough);
        for (let j = 0; j < 3; j++) {
          const parentDir = segs[b].dir, azP = azimuthOf(parentDir), elP = elevationOf(parentDir);
          const tip = j < 2, sideJ = j === 0 ? -1 : 1;
          const azJ = azP + (tip ? sideJ * (0.45 + 0.2 * random()) : (random() < 0.5 ? -1 : 1) * 0.95);
          const elJ = clamp(elP - 0.18 + (tip ? 0.3 * (random() - 0.4) : -0.1), 0.0, 1.0);
          const br = grow(b, tip ? 1 : 0.5, aim(azJ, elJ), 0.62 + 0.16 * random(), 0.05, 3, bough);
          bloom(br, 0.4, 0.115 + 0.03 * random()); bloom(br, 0.75, 0.115 + 0.03 * random());
          for (let m = 0; m < 3; m++) {
            const d = segs[br].dir, azT = azimuthOf(d), elT = elevationOf(d);
            const tipM = m < 2, sideM = m === 0 ? -1 : 1;
            const tw = grow(br, tipM ? 1 : 0.55, aim(azT + (tipM ? sideM * (0.5 + 0.25 * random()) : (random() < 0.5 ? -1 : 1) * 1.0), clamp(elT - 0.12 + 0.3 * (random() - 0.4), -0.12, 0.95)), 0.36 + 0.12 * random(), 0.03, 4, bough);
            bloom(tw, 1.0, 0.145 + 0.04 * random()); bloom(tw, 0.74, 0.12 + 0.03 * random()); bloom(tw, 0.48, 0.11 + 0.03 * random()); bloom(tw, 0.22, 0.1 + 0.03 * random());
          }
        }
        bloom(b, 0.75, 0.13 + 0.03 * random());
        bough++;
      }
    }
    // Each piece's turns and how it bends.
    const up = [0, 1, 0], q = [0, 0, 0, 0], roll = [0, 0, 0, 0], inv = [0, 0, 0, 0], v = [0, 0, 0];
    for (const g of segs) {
      qBetween(q, up, g.dir); qAxis(roll, 0, up, random() * Math.PI * 2);
      g.restQ = qMul([0, 0, 0, 0], 0, q, 0, roll, 0);
      const pq = g.parent < 0 ? [0, 0, 0, 1] : segs[g.parent].restQ;
      inv[0] = -pq[0]; inv[1] = -pq[1]; inv[2] = -pq[2]; inv[3] = pq[3];
      g.localQ = qMul([0, 0, 0, 0], 0, inv, 0, g.restQ, 0);
      const bend = cross(g.dir, [1, 0, 0]), flut = cross(g.dir, [0, 0, 1]);
      g.across = Math.hypot(bend[0], bend[1], bend[2]);
      const b = g.across > 1e-4 ? norm(bend) : [0, 0, -1], f = Math.hypot(flut[0], flut[1], flut[2]) > 1e-4 ? norm(flut) : [1, 0, 0];
      g.bendAxis = qTurn([0, 0, 0], inv, 0, b[0], b[1], b[2]);
      g.flutAxis = qTurn([0, 0, 0], inv, 0, f[0], f[1], f[2]);
      g.midX = g.base[0] + 0.5 * g.dir[0] * g.len;
      g.omega = SPRING[g.level] * (0.9 + 0.2 * random());
      g.flutRate = 5 + 5 * random(); g.flutAt = Math.PI * 2 * random();
    }
    // Each cluster where it sits, its turn and tint, how far out it is; each main bough its band.
    let deepest = 0;
    const boughY = new Float64Array(BANDS), boughN = new Float64Array(BANDS);
    for (const c of clusters) {
      const g = segs[c.seg], side = norm([random() - 0.5, 0, random() - 0.5]), out = g.r + 0.35 * c.r;
      c.offset = [side[0] * out, g.len * c.at, side[2] * out];
      c.q = qEuler([0, 0, 0, 0], 0, random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
      c.tint = Math.floor(random() * PINKS.length);
      c.depth = g.depth + g.len * c.at;
      c.bough = g.bough;
      qTurn(v, g.restQ, 0, c.offset[0], c.offset[1], c.offset[2]);
      c.rest = [g.base[0] + v[0], g.base[1] + v[1], g.base[2] + v[2]];
      boughY[c.bough] += c.rest[1]; boughN[c.bough]++;
      deepest = Math.max(deepest, c.depth);
    }
    const boughBand = new Array(BANDS);
    Array.from({ length: BANDS }, (x, i) => i).sort((a, b) => boughY[a] / boughN[a] - boughY[b] / boughN[b]).forEach((b, band) => { boughBand[b] = band; });
    for (const c of clusters) { c.reach = c.depth / deepest; c.band = boughBand[c.bough]; }
    return { segs, clusters, boughBand, foot: segs[0].base.slice() };
  }
  const TREE = growTree(SEED);

  // The tree posed: each piece bent `th` and fluttered `fl` (radians), into its turn (q, four to a
  // piece) and where it grows from (p, three to a piece), parents before their children.
  const POSE_B = [0, 0, 0, 0], POSE_F = [0, 0, 0, 0], POSE_L = [0, 0, 0, 0], POSE_V = [0, 0, 0];
  function poseTree(q, p, th, fl) {
    const segs = TREE.segs;
    for (let i = 0; i < segs.length; i++) {
      const g = segs[i], o = 4 * i;
      qAxis(POSE_B, 0, g.bendAxis, th[i]); qAxis(POSE_F, 0, g.flutAxis, fl[i]);
      qMul(POSE_L, 0, POSE_B, 0, POSE_F, 0); qMul(POSE_L, 0, POSE_L, 0, g.localQ, 0);
      if (g.parent < 0) {
        q[o] = POSE_L[0]; q[o + 1] = POSE_L[1]; q[o + 2] = POSE_L[2]; q[o + 3] = POSE_L[3];
        p[3 * i] = g.base[0]; p[3 * i + 1] = g.base[1]; p[3 * i + 2] = g.base[2];
      } else {
        const pi = g.parent, po = 4 * pi;
        qMul(q, o, q, po, POSE_L, 0);
        qTurn(POSE_V, q, po, 0, segs[pi].len * g.at, 0);
        p[3 * i] = p[3 * pi] + POSE_V[0]; p[3 * i + 1] = p[3 * pi + 1] + POSE_V[1]; p[3 * i + 2] = p[3 * pi + 2] + POSE_V[2];
      }
    }
  }

  // ── The blossom, the thump and the petals ───────────────────────────────────
  const FLUTTER = 0.45;                     // how far a piece flutters, for its FLEX, in still air (0.15), a gust (1) and a blast (0.8)
  const BLAST_RATE = 10, BLAST_FALL = 1.6;  // a thump's blast: how fast it rises toward what the thump asked for, and how fast that dies away, a second
  const JOSTLE = 0.5, REGROW = 0.7;         // the blast of a peak while the tree is bare, and while it blossoms again
  const STRIP_S = 0.35, STRIP_CROSS = 0.3, STRIP_LEAST = 0.15;   // a cluster is stripped over this long, the great gust crossing the canopy in this long; a cluster with less bloom than this is bare
  const OPEN_RATE = 4;                      // how fast a cluster opens again, a second
  const REBLOOM = [0.15, 0.25, 0.5];        // when a cluster begins to open again after the calm wait: this, and this for each band up, and this for its reach (0 at the trunk's foot, 1 furthest out)
  const POOL = 1200, AIR_MOST = 160, GROUND_MOST = 140;   // petals in all; in the air and on the mound at most, at the usual Petal density (not counting a thump's ring)
  const PETAL = [0.115, 0.75, 0.5];         // a petal's length: this, times from 0.75 to 1.25
  const SPAWN = [1.9, 90, 120];             // petals the wind tries for a second: in still air, for the gust over the canopy, for its front (times Petal density's share); a cluster refuses most in still air (ACCEPT), so there about 0.4 a second come off
  const ACCEPT = [0.04, 0.5, 1.2];          // the chance a cluster gives one up: in still air, and more for the gust and for its front there
  const PW = [0.1, 0.35, 1.2, 2.0, 0.9];   // the wind that carries a petal: always, and of the breeze, the gust, the blast and the ring letting go
  const DRAG = 1.9, CATCH = [0.35, 0.9];   // how fast a petal takes the wind's speed, a second; how much of the wind a petal catches: this, and up to this much more, each its own
  const LEE = [2.4, 1.6, 0.2], LEE_BRAKE = 0.5;   // the lee of the tree: the wind on a petal (and on one lying) has died at x = 2.4 (at z = 0; nearer the viewer sooner, by 0.2 a unit), over 1.6 before it; and stops a petal this much faster there
  const WEST_MOST = -2.8, CEIL = 2.9, ZSOFT = 0.8, ZPULL = 0.6, ZMOST = 1.25;   // a petal keeps east of this, under this, and back toward the middle past ZSOFT (never past ZMOST) in depth
  const KEEP = [3, 0.4, 0.2];               // a petal past the lee edge, the ceiling or ZMOST (as the ring lets go) is brought back at this rate a second, and is never more than this far past the lee edge, or this far past the others
  const FALL = [0.3, 0.35], LIFT = [0.15, 0.4], DOWN = 2.5;   // how fast a petal falls in still air, and up to how much faster; the gust and the blast lift it; in the lee of the tree the air takes it down this much faster
  const LAND_S = 0.15, SINK_S = 1.2, OFF_LIE = 3;  // a landing petal lies flat over this long; a sinking one is gone in this long; one off the mound sinks after lying this long
  const RISE = [0.32, 2.6];                 // a petal lying on the mound is lifted by a gust over this, so often a second for each unit over
  const RING_R = [1.9, 0.6], RING_H = [1.7, 0.55, 0.25], RING_W = [1.5, 0.7], RING_Z = 0.5, RING_TILT = [0.78, 0.3, 0.08];   // the ring: how wide a petal's round is, and up to how much wider; how high (and either way, and for how high it came off); how fast it goes round (radians a second), and up to how much faster; how deep the ring is for its width; how far it dips in front and rises to the lee, and its ripple
  const RING_K = 5, RING_C = 3, RING_EASE = 0.4;  // how hard the ring pulls a petal to its place, how damped, and over how long the pull comes in
  const BURST = [0.6, 0.8, 0.5, 0.6];       // a stripped petal's first speed: downwind, and up to this much more; up to this much up; this much either way in depth
  const WHIRL_RATE = 5, WHIRL_FALL = 0.4, WHIRL_LEAST = 0.55;   // how fast the ring's spin follows what it is asked; how fast that slows after a thump or a peak, and the least it slows to
  const RELEASE_FALL = 0.5;                 // how fast the push of the ring letting go dies, a second
  const MODES = { OFF: 0, AIR: 1, GROUND: 2, SINK: 3, SPIN: 4 };
  const { OFF, AIR, GROUND, SINK, SPIN } = MODES;

  // The idle air at x across the canopy, at time t: a light, slow wave of air, always from the left.
  function idleAir(x, t) {
    return IDLE_AIR[0] + IDLE_AIR[1] * Math.sin(IDLE_AIR[2] * t - IDLE_AIR[3] * x) + IDLE_AIR[4] * Math.sin(IDLE_AIR[5] * t + IDLE_AIR[6] * x);
  }
  // The lee edge at depth z: where the wind on a petal has died.
  const leeOf = (z) => LEE[0] - LEE[2] * z;

  // ── The day's state ─────────────────────────────────────────────────────────

  // A day, made from a seed.
  //   rand: its own generator's state      hist, histAt: the voice (and beats) at each of its last steps
  //   breeze: the steady breeze   puff: a beat, as the gust takes it   windLook: Wind strength's share as the gust's look follows it   blast, blastWant: a thump's blast and what it asks for   release: the push of the ring letting go   whirl, whirlWant: the ring's spin
  //   level: each band, followed    th, thv: each piece's bend and its speed   fl: its flutter   q, p: the tree as it stood at the last step
  //   comb: how far the gust combs each cluster (taken up at COMB_RATE)   bloom, want, wait: each cluster's blossom (0 to 1), whether it should be in bloom, how long before it opens again (Infinity: bare)
  //   stripping, stripT, from, owed, given: a cluster being stripped, for how long (below 0: the great gust has not reached it yet), its bloom then, its petals for the ring and how many it has given
  //   petals: mode, pos, vel, rot (Euler angles), spin, size, age, fall, seedOf, ring (its angle round, how wide, how high, how fast), landRot (its turn as it landed), landed (when), off (lying off the mound)
  //   next: where to look for a free petal; air, ground, onMound, spinning, sinking: how many there are of each; launched, stripped: how many the wind and the thumps have taken
  function createDay(seed) {
    const S = TREE.segs.length, C = TREE.clusters.length, P = POOL;
    const st = {
      seed, rand: 0, time: 0, left: 0, hist: new Float64Array(HISTORY), histAt: 0,
      breeze: 0, puff: 0, windLook: 1, blast: 0, blastWant: 0, release: 0, whirl: 0, whirlWant: 0, level: new Float64Array(BANDS),
      th: new Float64Array(S), thv: new Float64Array(S), fl: new Float64Array(S), q: new Float64Array(4 * S), p: new Float64Array(3 * S),
      comb: new Float64Array(C), bloom: new Float64Array(C), want: new Uint8Array(C), wait: new Float64Array(C), stripping: new Uint8Array(C), stripT: new Float64Array(C), from: new Float64Array(C), owed: new Int32Array(C), given: new Int32Array(C),
      mode: new Uint8Array(P), pos: new Float64Array(3 * P), vel: new Float64Array(3 * P), rot: new Float64Array(3 * P), spin: new Float64Array(3 * P), size: new Float64Array(P), age: new Float64Array(P), fall: new Float64Array(P), seedOf: new Float64Array(P),
      ring: new Float64Array(4 * P), landRot: new Float64Array(3 * P), landed: new Float64Array(P), off: new Uint8Array(P),
      next: 0, air: 0, ground: 0, onMound: 0, spinning: 0, sinking: 0, launched: 0, stripped: 0,
    };
    lay(st);
    return st;
  }
  // The day laid again whole, as it was made: the tree in bloom and at rest, no wind, no petal off it.
  function lay(st) {
    st.rand = (st.seed * 2654435761) >>> 0; st.time = 0; st.left = 0; st.hist.fill(0); st.histAt = 0;
    st.breeze = 0; st.puff = 0; st.windLook = 1; st.blast = 0; st.blastWant = 0; st.release = 0; st.whirl = 0; st.whirlWant = 0; st.level.fill(0);
    st.th.fill(0); st.thv.fill(0); st.fl.fill(0); poseTree(st.q, st.p, st.th, st.fl);
    st.comb.fill(0); st.bloom.fill(1); st.want.fill(1); st.wait.fill(0); st.stripping.fill(0); st.stripT.fill(0); st.from.fill(0); st.owed.fill(0); st.given.fill(0);
    for (const a of [st.mode, st.pos, st.vel, st.rot, st.spin, st.size, st.age, st.fall, st.seedOf, st.ring, st.landRot, st.landed, st.off]) a.fill(0);
    st.next = 0; st.air = 0; st.ground = 0; st.onMound = 0; st.spinning = 0; st.sinking = 0; st.launched = 0; st.stripped = 0;
  }
  // The day's own generator: 0 to 1, its state kept as a number in the day.
  function rand(st) {
    st.rand = (st.rand + 0x6D2B79F5) >>> 0; let t = st.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // What the day heard `ago` steps ago (between two steps too); the furthest back it can say is the oldest it remembers.
  function heard(st, ago) {
    const a = clamp(ago, 0, HISTORY - 2), j = Math.floor(a), f = a - j;
    const at = (k) => st.hist[(st.histAt - 1 - k + 2 * HISTORY) % HISTORY];
    return at(j) * (1 - f) + at(j + 1) * f;
  }
  // The gust at x across the canopy: the voice as long ago as a gust takes to come from the windward edge.
  function gustAt(st, x) {
    return heard(st, clamp((x - WEST) / (EAST - WEST), 0, 1.5) * GUST_S * 60);
  }
  // The gust's front at x: how much more it blows there than a little downwind.
  function frontAt(st, x) {
    return Math.max(0, gustAt(st, x) - gustAt(st, x + FRONT_DX));
  }
  // The wind on the tree at x, for Wind strength's share: the idle air, the sound's breeze and gust, and a thump's blast.
  function windAt(st, x, wind) {
    return idleAir(x, st.time) + wind * (WIND[0] * st.breeze + WIND[1] * gustAt(st, x)) + WIND[2] * st.blast;
  }

  // Where cluster c is, as the tree stood at the last step (or as posed in q and p), into out.
  const AT_V = [0, 0, 0];
  function clusterAt(out, q, p, c) {
    const cl = TREE.clusters[c], s = cl.seg;
    qTurn(AT_V, q, 4 * s, cl.offset[0], cl.offset[1], cl.offset[2]);
    out[0] = p[3 * s] + AT_V[0]; out[1] = p[3 * s + 1] + AT_V[1]; out[2] = p[3 * s + 2] + AT_V[2];
    return out;
  }
  // A free petal, or -1.
  function freePetal(st) {
    for (let n = 0; n < POOL; n++) { const i = (st.next + n) % POOL; if (st.mode[i] === OFF) { st.next = (i + 1) % POOL; return i; } }
    return -1;
  }
  // Petal i comes off at (x, y, z), within a cluster of radius r.
  function launch(st, i, at, r, mode) {
    const o = 3 * i;
    st.mode[i] = mode; st.age[i] = 0;
    st.pos[o] = at[0] + (rand(st) - 0.5) * 1.4 * r; st.pos[o + 1] = at[1] + (rand(st) - 0.5) * 1.2 * r; st.pos[o + 2] = at[2] + (rand(st) - 0.5) * 1.4 * r;
    st.rot[o] = rand(st) * Math.PI * 2; st.rot[o + 1] = rand(st) * Math.PI * 2; st.rot[o + 2] = rand(st) * Math.PI * 2;
    st.spin[o] = (rand(st) - 0.5) * 9; st.spin[o + 1] = (rand(st) - 0.5) * 6; st.spin[o + 2] = (rand(st) - 0.5) * 9;
    st.size[i] = PETAL[0] * (PETAL[1] + PETAL[2] * rand(st)); st.fall[i] = FALL[0] + FALL[1] * rand(st); st.seedOf[i] = Math.PI * 2 * rand(st);
    st.off[i] = 0; st.landed[i] = 0;
  }
  // A turn's way to another, the shorter way round.
  const toward = (from, to) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
  // A lying petal's turn as drawn: from how it landed to flat, over LAND_S.
  function lyingRot(out, st, i) {
    const o = 3 * i, e = ease(Math.min(1, st.age[i] / LAND_S));
    for (let k = 0; k < 3; k++) out[k] = st.landRot[o + k] + toward(st.landRot[o + k], st.rot[o + k]) * e;
    return out;
  }
  const LIE_R = [0, 0, 0];
  // Petal i settles at height y (on the mound, or off it on the unseen ground).
  function land(st, i, y, on) {
    const o = 3 * i;
    st.mode[i] = GROUND; st.pos[o + 1] = y + 0.008; st.vel[o] = 0; st.vel[o + 1] = 0; st.vel[o + 2] = 0;
    for (let k = 0; k < 3; k++) st.landRot[o + k] = st.rot[o + k] % (2 * Math.PI);
    st.rot[o] = -Math.PI / 2 + 0.25 * (rand(st) - 0.5); st.rot[o + 1] = 0; st.rot[o + 2] = st.landRot[o + 2];
    st.landed[i] = st.time; st.age[i] = 0; st.off[i] = on ? 0 : 1;
  }
  // A lying petal sinks away where it lies (or rises off the ground with its turn as it lies).
  function unlie(st, i, mode) {
    lyingRot(LIE_R, st, i);
    const o = 3 * i;
    st.rot[o] = LIE_R[0]; st.rot[o + 1] = LIE_R[1]; st.rot[o + 2] = LIE_R[2];
    st.landRot[o] = LIE_R[0]; st.landRot[o + 1] = LIE_R[1]; st.landRot[o + 2] = LIE_R[2];
    st.mode[i] = mode; st.age[i] = 0;
  }

  // A thump (strength 1), or a peak while the tree is bare (JOSTLE) or blossoms again (REGROW): the
  // great gust strips every cluster not already being stripped, from the windward side to the lee,
  // each over STRIP_S; what blossom it had goes into a ring of petals round the tree, Petal
  // density's ring for a tree in full bloom, so many fewer for less. The blast whips the tree and
  // the ring spins up.
  const STRIP_AT = [0, 0, 0];
  function strip(st, strength, share) {
    const C = TREE.clusters.length, total = ringFor(share);
    let cum = 0, gave = 0;
    for (let c = 0; c < C; c++) {
      if (st.stripping[c]) continue;
      st.want[c] = 0; st.wait[c] = Infinity;
      if (!(st.bloom[c] > 0)) continue;
      cum += st.bloom[c];
      const owed = Math.round(total * cum / C) - gave;
      gave += owed;
      st.stripping[c] = 1; st.stripT[c] = -clamp((TREE.clusters[c].rest[0] - WEST) / (EAST - WEST), 0, 1) * STRIP_CROSS;
      st.from[c] = st.bloom[c]; st.owed[c] = owed; st.given[c] = 0;
    }
    st.blastWant = Math.max(st.blastWant, strength);
    st.whirlWant = 1;
  }
  // The calm wait is over: the ring lets go downwind, and each cluster that is bare (or being stripped)
  // opens again its own time from now: the low boughs first, each from the trunk outward.
  function rebloom(st) {
    const C = TREE.clusters.length;
    for (let c = 0; c < C; c++) if (!st.want[c]) { const cl = TREE.clusters[c]; st.wait[c] = REBLOOM[0] + REBLOOM[1] * cl.band + REBLOOM[2] * cl.reach; }
    for (let i = 0; i < POOL; i++) if (st.mode[i] === SPIN) { st.mode[i] = AIR; st.age[i] = 0; }
    st.release = 1; st.whirlWant = 0; st.whirl = 0; st.spinning = 0;
  }

  // One step. `how`: flame (the voice), kick (a beat), bands (what each band hears, 0 to 1), share
  // (Petal density's) and wind (Wind strength's).
  const STEP_AT = [0, 0, 0];
  function stepDay(st, how) {
    const segs = TREE.segs, S = segs.length, C = TREE.clusters.length, t = st.time + STEP;
    st.time = t;
    // The voice, remembered; the breeze; the bands.
    st.puff += (how.kick - st.puff) * (1 - Math.exp(-PUFF_RATE * STEP)); if (how.kick === 0) st.puff = settle(st.puff);
    st.hist[st.histAt] = clamp(how.flame + PUFF * st.puff, 0, 1.5); st.histAt = (st.histAt + 1) % HISTORY;
    st.breeze += (how.flame - st.breeze) * (1 - Math.exp(-(how.flame > st.breeze ? BREEZE_RATE[0] : BREEZE_RATE[1]) * STEP));
    if (how.flame === 0) st.breeze = settle(st.breeze);
    st.windLook += (how.wind - st.windLook) * (1 - Math.exp(-LOOK_RATE * STEP));
    if (Math.abs(st.windLook - how.wind) < 1e-4) st.windLook = how.wind;
    for (let b = 0; b < BANDS; b++) {
      const v = how.bands[b];
      st.level[b] += (v - st.level[b]) * (1 - Math.exp(-(v > st.level[b] ? LEVEL_RATE[0] : LEVEL_RATE[1]) * STEP));
      if (v === 0) st.level[b] = settle(st.level[b]);
    }
    // A thump's blast rises toward what it asked for, which dies away; the ring's push; the ring's spin.
    st.blastWant = settle(st.blastWant * Math.exp(-BLAST_FALL * STEP));
    st.blast += (st.blastWant - st.blast) * (1 - Math.exp(-BLAST_RATE * STEP));
    if (st.blastWant === 0) st.blast = settle(st.blast);
    st.release = settle(st.release * Math.exp(-RELEASE_FALL * STEP));
    if (st.whirlWant > WHIRL_LEAST) st.whirlWant = WHIRL_LEAST + (st.whirlWant - WHIRL_LEAST) * Math.exp(-WHIRL_FALL * STEP);
    st.whirl += (st.whirlWant - st.whirl) * (1 - Math.exp(-WHIRL_RATE * STEP));
    // The tree: each piece springs toward the bend its wind asks for, in two half steps; it flutters.
    for (let i = 0; i < S; i++) {
      const g = segs[i], gust = gustAt(st, g.midX), flex = FLEX[g.level];
      swing(st, i, flex * g.across * windAt(st, g.midX, how.wind), g.omega);
      st.fl[i] = FLUTTER * flex * (0.15 + gust + 0.8 * st.blast) * Math.sin(g.flutRate * t + g.flutAt);
    }
    poseTree(st.q, st.p, st.th, st.fl);
    // The blossom: combed by the gust, taken up at COMB_RATE; stripped, waiting, or opening.
    const combK = 1 - Math.exp(-COMB_RATE * STEP), combW = Math.min(1, st.windLook);
    for (let c = 0; c < C; c++) {
      st.comb[c] += (Math.min(1.2, combW * gustAt(st, TREE.clusters[c].rest[0])) - st.comb[c]) * combK;
      if (st.stripping[c]) {
        st.stripT[c] += STEP;
        if (st.stripT[c] >= 0) {
          const u = Math.min(1, st.stripT[c] / STRIP_S), e = ease(u);
          st.bloom[c] = st.from[c] * (1 - e);
          const due = Math.round(st.owed[c] * e) - st.given[c];
          if (due > 0) {
            clusterAt(STEP_AT, st.q, st.p, c);
            for (let n = 0; n < due; n++) { const i = freePetal(st); if (i < 0) break; if (st.whirlWant > 0) ringPetal(st, i, STEP_AT, TREE.clusters[c].r); else loosePetal(st, i, STEP_AT, TREE.clusters[c].r); }
            st.given[c] += due;
          }
          if (u >= 1) { st.stripping[c] = 0; st.bloom[c] = 0; }
        }
        continue;
      }
      if (!st.want[c] && st.wait[c] !== Infinity) { st.wait[c] -= STEP; if (st.wait[c] <= 1e-9) { st.want[c] = 1; st.wait[c] = 0; } }
      if (st.want[c]) { st.bloom[c] += (1 - st.bloom[c]) * (1 - Math.exp(-OPEN_RATE * STEP)); if (1 - st.bloom[c] < 1e-4) st.bloom[c] = 1; }
    }
    // The wind takes petals where the gust blows, most at its front; the odd one in still air.
    const due = spawnRate(st, how.share) * STEP;
    let n = Math.floor(due) + (rand(st) < due % 1 ? 1 : 0);
    if (st.air >= AIR_MOST * how.share) n = 0;
    for (; n > 0; n--) {
      for (let tries = 0; tries < 6; tries++) {
        const c = Math.floor(rand(st) * C);
        if (st.bloom[c] < 0.7 || st.stripping[c]) continue;
        clusterAt(STEP_AT, st.q, st.p, c);
        if (rand(st) >= ACCEPT[0] + ACCEPT[1] * gustAt(st, STEP_AT[0]) + ACCEPT[2] * frontAt(st, STEP_AT[0])) continue;
        const i = freePetal(st);
        if (i < 0) { n = 0; break; }
        launch(st, i, STEP_AT, TREE.clusters[c].r, AIR);
        st.vel[3 * i] = 0.4 * (PW[0] + how.wind * (PW[1] * st.breeze + PW[2] * gustAt(st, STEP_AT[0]))); st.vel[3 * i + 1] = 0.05; st.vel[3 * i + 2] = 0;
        st.launched++;
        break;
      }
    }
    stepPetals(st, how, t);
  }
  // Piece i springs toward a bend of `target` (radians) at `w` radians a second, damped DAMP, one step in two half steps.
  function swing(st, i, target, w) {
    const h = STEP / 2;
    for (let k = 0; k < 2; k++) { st.thv[i] += (w * w * (target - st.th[i]) - 2 * DAMP * w * st.thv[i]) * h; st.th[i] += st.thv[i] * h; }
  }
  // How many petals a second the wind takes, for Petal density's share: a few in still air, more for the mean gust
  // over the canopy (and the breeze), and more again for the mean of its front, read at five places across it.
  function spawnRate(st, share) {
    let gm = 0, fm = 0;
    for (let k = 0; k < 5; k++) { const x = WEST + k * (EAST - WEST) / 4; gm += gustAt(st, x) / 5; fm += frontAt(st, x) / 5; }
    return (SPAWN[0] + SPAWN[1] * Math.pow(gm + 0.3 * st.breeze, 1.6) + SPAWN[2] * fm) * share;
  }
  // Petal i to the wind, from (x, y, z) within a cluster of radius r: a cluster still being stripped when the calm wait is over
  // (at a short Rebloom seconds) has no ring to give its petals to.
  function loosePetal(st, i, at, r) {
    launch(st, i, at, r, AIR);
    const o = 3 * i;
    st.vel[o] = BURST[0] + BURST[1] * rand(st); st.vel[o + 1] = BURST[2] * rand(st); st.vel[o + 2] = (rand(st) - 0.5) * BURST[3];
  }
  // Petal i into the ring, from (x, y, z) within a cluster of radius r.
  function ringPetal(st, i, at, r) {
    launch(st, i, at, r, SPIN);
    const o = 3 * i, x = st.pos[o], y = st.pos[o + 1], z = st.pos[o + 2], q = 4 * i;
    st.ring[q] = Math.atan2(x, z / RING_Z); st.ring[q + 1] = RING_R[0] + RING_R[1] * rand(st);
    st.ring[q + 2] = RING_H[0] + RING_H[1] * (rand(st) - 0.5) + RING_H[2] * (y - 1.9); st.ring[q + 3] = RING_W[0] + RING_W[1] * rand(st);
    st.vel[o] = BURST[0] + BURST[1] * rand(st); st.vel[o + 1] = BURST[2] * rand(st); st.vel[o + 2] = (rand(st) - 0.5) * BURST[3];
    st.stripped++;
  }
  // Every petal, one step: in the air on the wind, lying, sinking away, or in the ring.
  function stepPetals(st, how, t) {
    const drag = 1 - Math.exp(-DRAG * STEP);
    let air = 0, ground = 0, onMound = 0, spinning = 0, sinking = 0;
    for (let i = 0; i < POOL; i++) {
      const m = st.mode[i], o = 3 * i;
      if (m === OFF) continue;
      st.age[i] += STEP;
      if (m === AIR) {
        const x = st.pos[o], y = st.pos[o + 1], z = st.pos[o + 2], seed = st.seedOf[i], gust = gustAt(st, x), lee = leeOf(z);
        const calm = 1 - smooth(lee - LEE[1], lee, x), high = 1 - smooth(CEIL - 0.6, CEIL, y);
        const W = (PW[0] + idleAir(x, t) + how.wind * (PW[1] * st.breeze + PW[2] * gust) + PW[3] * st.blast + PW[4] * st.release) * calm * (CATCH[0] + CATCH[1] * ((seed * 1.618) % 1));
        st.vel[o] += (W - st.vel[o]) * (1 - Math.exp(-(DRAG + LEE_BRAKE * (1 - calm)) * STEP));
        st.vel[o + 1] += (-st.fall[i] - DOWN * (1 - calm) + (LIFT[0] * how.wind * gust + LIFT[1] * st.blast) * calm * high - st.vel[o + 1]) * drag;
        const away = Math.abs(z) - ZSOFT;
        st.vel[o + 2] += (0.14 * Math.sin(0.6 * t + seed) - (away > 0 ? ZPULL * away * Math.sign(z) : 0) - st.vel[o + 2]) * drag;
        let nx = x + (st.vel[o] + 0.22 * Math.cos(2.3 * t + seed) * calm) * STEP, ny = y + (st.vel[o + 1] + 0.1 * Math.sin(4.6 * t + 2 * seed)) * STEP, nz = z + st.vel[o + 2] * STEP;
        const back = 1 - Math.exp(-KEEP[0] * STEP);
        if (Math.abs(nz) > ZMOST) { nz = Math.sign(nz) * Math.min(ZMOST + KEEP[2], Math.abs(nz) - (Math.abs(nz) - ZMOST) * back); if (st.vel[o + 2] * nz > 0) st.vel[o + 2] = 0; }
        const most = leeOf(nz) + 0.15;
        if (nx > most) { nx = Math.min(most + KEEP[1], nx - (nx - most) * back); st.vel[o] = Math.min(st.vel[o], 0); }
        if (nx < WEST_MOST) { nx = WEST_MOST; st.vel[o] = Math.max(st.vel[o], 0); }
        if (ny > CEIL) { ny = Math.min(CEIL + KEEP[2], ny - (ny - CEIL) * back); st.vel[o + 1] = Math.min(st.vel[o + 1], 0); }
        st.pos[o] = nx; st.pos[o + 1] = ny; st.pos[o + 2] = nz;
        const spin = STEP * (0.5 + 1.5 * gust + st.blast);
        st.rot[o] += st.spin[o] * spin; st.rot[o + 1] += st.spin[o + 1] * spin; st.rot[o + 2] += st.spin[o + 2] * spin;
        const on = moundQ(nx, nz) > 0, floor = on ? moundHeight(nx, nz) : 0;
        if (ny <= floor + 0.012) land(st, i, floor, on);
        else air++;
      } else if (m === GROUND) {
        const gust = gustAt(st, st.pos[o]), lee = leeOf(st.pos[o + 2]), lift = how.wind * gust * (1 - smooth(lee - LEE[1], lee, st.pos[o])) + 0.7 * st.blast - RISE[0];
        if (st.off[i] && st.age[i] >= OFF_LIE - 1e-9) { unlie(st, i, SINK); sinking++; continue; }
        if (lift > 0 && rand(st) < lift * RISE[1] * STEP) {
          unlie(st, i, AIR);
          st.vel[o] = 0.5 + 1.3 * lift; st.vel[o + 1] = 0.55 + 0.6 * rand(st); st.vel[o + 2] = 0.2 * (rand(st) - 0.5); st.off[i] = 0;
          air++;
          continue;
        }
        ground++;
        if (!st.off[i]) onMound++;
      } else if (m === SINK) {
        if (st.age[i] >= SINK_S - 1e-9) { st.mode[i] = OFF; continue; }
        sinking++;
      } else if (m === SPIN) {
        const q = 4 * i, seed = st.seedOf[i];
        st.ring[q] += st.ring[q + 3] * st.whirl * STEP;
        st.ring[q + 2] += 0.08 * Math.sin(0.5 * t + seed) * STEP;
        const a = st.ring[q], R = st.ring[q + 1];
        const tx = R * Math.sin(a), tz = RING_Z * R * Math.cos(a), ty = st.ring[q + 2] - RING_TILT[0] * Math.cos(a) + RING_TILT[1] * Math.sin(a) + RING_TILT[2] * Math.sin(3 * a + seed);
        const k = RING_K * ease(Math.min(1, st.age[i] / RING_EASE));
        st.vel[o] += (k * (tx - st.pos[o]) - RING_C * st.vel[o]) * STEP;
        st.vel[o + 1] += (k * (ty - st.pos[o + 1]) - RING_C * st.vel[o + 1]) * STEP;
        st.vel[o + 2] += (k * (tz - st.pos[o + 2]) - RING_C * st.vel[o + 2]) * STEP;
        st.pos[o] += st.vel[o] * STEP; st.pos[o + 1] += st.vel[o + 1] * STEP; st.pos[o + 2] += st.vel[o + 2] * STEP;
        const spin = STEP * (1.3 + st.whirl);
        st.rot[o] += st.spin[o] * spin; st.rot[o + 1] += st.spin[o + 1] * spin; st.rot[o + 2] += st.spin[o + 2] * spin;
        spinning++;
      }
    }
    // Too many on the mound: those that landed first sink away.
    while (onMound > GROUND_MOST * how.share) {
      let oldest = -1;
      for (let i = 0; i < POOL; i++) if (st.mode[i] === GROUND && !st.off[i] && (oldest < 0 || st.landed[i] < st.landed[oldest])) oldest = i;
      if (oldest < 0) break;
      unlie(st, oldest, SINK); onMound--; ground--; sinking++;
    }
    st.air = air; st.ground = ground; st.onMound = onMound; st.spinning = spinning; st.sinking = sinking;
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most
  // (what is left of a longer frame is let go). Returns how many were taken.
  function advance(st, dt, how) {
    st.left += dt;
    let steps = 0;
    while (st.left >= STEP / 2 && steps < STEPS_MAX) { stepDay(st, how); st.left -= STEP; steps++; }
    if (st.left >= STEP / 2) st.left = 0;
    return steps;
  }

  // ── What is drawn ───────────────────────────────────────────────────────────
  const OPEN_BUMP = 0.22;                   // a cluster opening grows a little past its share of the way, and back
  const SWELL = 0.3, GLOW = [0.03, 0.4], BRIGHT = 0.2;   // a cluster while its band sounds: how much larger, its glow (always, and for its band) and how much brighter
  const COMB = [0.25, 0.07], COMB_RATE = 8;                 // a gust combs a cluster in bloom this far downwind and up, for a gust of 1; a cluster takes up the gust's comb this fast, a second
  const FLASH = 3, FLASH_BREEZE = 0.95, FLASH_GLOW = 0.8, PALE_SHARE = 0.95;   // the pale, sunlit flash of a gust: for the gust over this much of the breeze, times FLASH; how much sunlight it adds and how far it turns a cluster's colour pale
  const PALE = [1.0, 0.96, 0.88], BUD = [0.86, 0.32, 0.46];   // a cluster's pale side, and a bud's colour

  // The arrays `dress` fills: an instance matrix for every piece, cluster and petal (16 numbers,
  // three.js's order), each cluster's colour (3) and glow (its band's, and the gust's flash), and
  // the tree as posed for the frame (q, p, th, fl).
  function createSheet() {
    const S = TREE.segs.length, C = TREE.clusters.length;
    return { wood: new Float32Array(16 * S), blossom: new Float32Array(16 * C), color: new Float32Array(3 * C), glow: new Float32Array(2 * C), petal: new Float32Array(16 * POOL),
      q: new Float64Array(4 * S), p: new Float64Array(3 * S), th: new Float64Array(S), fl: new Float64Array(S) };
  }
  // Everything that changes, into `out`, drawn as far on as the day is ahead of its steps (`left`):
  // each piece bent by its speed that much further and fluttering at that time; each cluster as
  // large as its bloom and its band ask, combed by the gust, coloured and glowing; each petal where
  // it is (in the air and in the ring, as far on as its speed takes it), turned, and at least
  // `look.least` long. The gust's comb and flash follow Wind strength as the day's `windLook` has it.
  const DR_Q = [0, 0, 0, 0], DR_V = [0, 0, 0], DR_R = [0, 0, 0];
  function dress(out, st, look) {
    const segs = TREE.segs, S = segs.length, C = TREE.clusters.length, left = st.left, t = st.time + left;
    for (let i = 0; i < S; i++) {
      const g = segs[i];
      out.th[i] = st.th[i] + st.thv[i] * left;
      out.fl[i] = FLUTTER * FLEX[g.level] * (0.15 + gustAt(st, g.midX) + 0.8 * st.blast) * Math.sin(g.flutRate * t + g.flutAt);
    }
    poseTree(out.q, out.p, out.th, out.fl);
    for (let i = 0; i < S; i++) { const g = segs[i]; compose(out.wood, 16 * i, out.p[3 * i], out.p[3 * i + 1], out.p[3 * i + 2], out.q, 4 * i, g.r, g.len * 1.02, g.r); }
    const calmGust = Math.min(1, st.windLook);
    for (let c = 0; c < C; c++) {
      const cl = TREE.clusters[c], open = st.bloom[c], lv = st.level[cl.band], o = 16 * c;
      const k = open > 0 ? (open + OPEN_BUMP * Math.sin(Math.PI * open)) * (1 + SWELL * lv) : 0;
      const gust = gustAt(st, cl.rest[0]), comb = Math.min(1.2, st.comb[c] + st.blast) * open;
      clusterAt(DR_V, out.q, out.p, c);
      qMul(DR_Q, 0, out.q, 4 * cl.seg, cl.q, 0);
      compose(out.blossom, o, DR_V[0] + COMB[0] * comb, DR_V[1] + COMB[1] * comb, DR_V[2], DR_Q, 0, cl.r * k, 0.82 * cl.r * k, cl.r * k);
      const flash = clamp(FLASH * calmGust * (gust - FLASH_BREEZE * st.breeze), 0, 1), bud = 1 - open * open, pale = PALE_SHARE * flash * open, bright = 1 + BRIGHT * lv, tint = PINKS[cl.tint];
      for (let j = 0; j < 3; j++) { const c0 = tint[j] * (1 - bud) + BUD[j] * bud; out.color[3 * c + j] = (c0 + (PALE[j] - c0) * pale) * bright; }
      out.glow[2 * c] = GLOW[0] + GLOW[1] * lv; out.glow[2 * c + 1] = FLASH_GLOW * flash;
    }
    for (let i = 0; i < POOL; i++) {
      const m = st.mode[i], o = 16 * i, p = 3 * i;
      if (m === OFF) { for (let j = 0; j < 16; j++) out.petal[o + j] = 0; continue; }
      let size = Math.max(st.size[i], look.least), x = st.pos[p], y = st.pos[p + 1], z = st.pos[p + 2];
      if (m === AIR || m === SPIN) { x += st.vel[p] * left; y += st.vel[p + 1] * left; z += st.vel[p + 2] * left; qEuler(DR_Q, 0, st.rot[p], st.rot[p + 1], st.rot[p + 2]); }
      else if (m === GROUND) { lyingRot(DR_R, st, i); qEuler(DR_Q, 0, DR_R[0], DR_R[1], DR_R[2]); }
      else { qEuler(DR_Q, 0, st.rot[p], st.rot[p + 1], st.rot[p + 2]); size *= Math.max(0, 1 - st.age[i] / SINK_S); }
      compose(out.petal, o, x, y, z, DR_Q, 0, size, size, size);
    }
  }

  // ── The camera ──────────────────────────────────────────────────────────────
  const SWAY = 0.1, ORBIT_RATE = 0.15;      // how far the camera sways each way at Camera drift 50, in radians, and how fast
  const FOV = 30, TILT = 9;                 // how wide it sees and how far it looks down, in degrees
  const FRAME = { width: 7.4, height: 4.5, center: [0, 1.3, 0.2] };   // what the camera frames (lower and taller than the spike's, so that petals lying at the front keep clear of the bottom edge)
  function swayFor(drift) {
    return SWAY * numberOr(drift, 50) / 50;
  }
  function orbitAt(t, drift) {
    return swayFor(drift) * Math.sin(ORBIT_RATE * t);
  }

  // ── The sun ─────────────────────────────────────────────────────────────────
  const SUN_AT = [-4.6, 5.2, -4.0], SUN_TO = [0.6, 0, 0.9];   // the low warm sun, behind the tree and to the windward side, and where it points
  const SUN = [0xffc48a, 150, 0.38, 0.85];  // its colour, its strength, its cone's half angle and how soft its edge is
  const SHADOW_MAP = 2048, SHADOW_NEAR_FAR = [3, 16];   // its shadow map, and how near and far its shadow camera sees
  const SHADOW_BIAS = [-0.0015, 0.025];     // its shadow bias (of the depth its shadow camera keeps) and its normal bias

  // ── The blossom and the petals as drawn ─────────────────────────────────────
  // A cluster of blossom: seven balls, where (in its radii) and how large, so that its outline is lumpy.
  const BUNCH = [[0, 0.05, 0, 0.58], [0.5, -0.08, 0.12, 0.46], [-0.44, -0.12, 0.3, 0.45], [-0.1, -0.06, -0.52, 0.46], [0.22, 0.42, -0.12, 0.42], [-0.3, 0.36, -0.2, 0.4], [0.18, -0.24, 0.5, 0.4]];
  const BLOSSOM_LOOK = { roughness: 0.75 }, PETAL_LOOK = { roughness: 0.5, emissive: 0x3a1822 }, BARK = { color: 0x5b4036, roughness: 0.85 };
  // A piece of wood, from the THREE it is handed: a tapered column from its foot (y 0) to its top (y 1), one unit across at its foot.
  function woodGeometry(THREE) {
    const g = new THREE.CylinderGeometry(TAPER, 1, 1, 9, 1);
    g.translate(0, 0.5, 0);
    return g;
  }
  // A cluster of blossom, from the THREE it is handed: the balls of BUNCH, each a sphere of three.js's with its own map round it.
  function bunchGeometry(THREE) {
    const pos = [], nrm = [], uv = [], idx = [];
    for (const [bx, by, bz, br] of BUNCH) {
      const g = new THREE.SphereGeometry(br, 8, 6), a = g.attributes, base = pos.length / 3;
      for (let i = 0; i < a.position.count; i++) { pos.push(a.position.getX(i) + bx, a.position.getY(i) + by, a.position.getZ(i) + bz); nrm.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); uv.push(a.uv.getX(i), a.uv.getY(i)); }
      for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
      g.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  }
  // A petal, from the THREE it is handed: notched at its tip, cupped, its middle at the origin, its length along y (one unit), its face toward +z.
  function petalGeometry(THREE) {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(0.42, 0.1, 0.56, 0.62, 0.27, 0.95);
    s.quadraticCurveTo(0.12, 1.0, 0, 0.85);
    s.quadraticCurveTo(-0.12, 1.0, -0.27, 0.95);
    s.bezierCurveTo(-0.56, 0.62, -0.42, 0.1, 0, 0);
    const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, y - 0.5, 0.18 * (x / 0.5) * (x / 0.5) - 0.06 * y); }
    g.computeVertexNormals();
    return g;
  }
  // The blossom's shader: three.js's standard one, with a glow of its own for its band (iGlow.x) and the sun's flash of a gust (iGlow.y), and a rim the low sun lights.
  function blossomShader(material, uniforms) {
    material.onBeforeCompile = (sh) => {
      sh.uniforms.uSunView = uniforms.sunView; sh.uniforms.uSunCol = uniforms.sunCol;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iGlow;\nvarying vec2 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = iGlow;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGlow;\nuniform vec3 uSunView, uSunCol;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float facing = max(dot(normal, normalize(vViewPosition)), 0.0), rimB = pow(1.0 - facing, 2.0);
        float sunward = max(dot(normal, uSunView), 0.0);
        totalEmissiveRadiance += diffuseColor.rgb * (vec3(1.0, 0.5, 0.66) * vGlow.x + uSunCol * (rimB * (0.3 + 1.0 * sunward) + vGlow.y * (0.45 + 0.6 * sunward + 0.6 * rimB)));`);
    };
    material.customProgramCacheKey = () => 'timbre-spring-blossom';
    return material;
  }
  // The petals' shader: three.js's standard one, with the sun shining through a petal between it and the eye, and glinting off one that faces it.
  function petalShader(material, uniforms) {
    material.onBeforeCompile = (sh) => {
      sh.uniforms.uSunView = uniforms.sunView; sh.uniforms.uSunCol = uniforms.sunCol;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunView, uSunCol;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float through = max(-dot(normal, uSunView), 0.0), glint = pow(abs(dot(normal, uSunView)), 12.0);
        totalEmissiveRadiance += diffuseColor.rgb * uSunCol * (0.75 * through + 1.4 * glint);`);
    };
    material.customProgramCacheKey = () => 'timbre-spring-petal';
    return material;
  }
  // The petals' material and the blossom's, as the scene makes them: three.js's standard material with the look and the shader above.
  function petalMaterial(THREE, uniforms) {
    return petalShader(new THREE.MeshStandardMaterial(Object.assign({ color: 0xffffff, metalness: 0, side: THREE.DoubleSide }, PETAL_LOOK)), uniforms);
  }
  function blossomMaterial(THREE, map, uniforms) {
    // alphaTest a hair above 0: nothing of the blossom is that clear, so its picture is as without; three copies it onto the blossom's shadow
    // material before every shadow, and with it never 0 there neither that nor the dapples put back after it change the material's version.
    return blossomShader(new THREE.MeshStandardMaterial(Object.assign({ map, metalness: 0, alphaTest: 1e-4 }, BLOSSOM_LOOK)), uniforms);
  }
  // The flowers a cluster is covered in, on a 2D context of w by h (twice as wide as tall, as a sphere's map is): five-petalled
  // blossoms, white to pale pink, each with a deep pink eye and its stamens, close together over a darker pink.
  function paintFlowers(x, w, h, random) {
    x.fillStyle = '#e3a1b4'; x.fillRect(0, 0, w, h);
    const tints = ['#ffffff', '#fff2f6', '#ffe3eb', '#ffd5e0', '#fbc6d3'], cols = 4, rows = 2, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cx = (c + 0.5 + (random() - 0.5) * 0.3) * cw, cy = (r + 0.5 + (random() - 0.5) * 0.3) * ch, R = 0.5 * Math.min(cw, ch) * (0.9 + 0.15 * random()), turn = random() * Math.PI * 2;
      x.fillStyle = tints[Math.floor(random() * tints.length)];
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0]]) {
        for (let i = 0; i < 5; i++) {
          const a = turn + i * Math.PI * 2 / 5, px = cx + dx + Math.cos(a) * R * 0.52, py = cy + dy + Math.sin(a) * R * 0.52;
          x.beginPath(); x.ellipse(px, py, R * 0.5, R * 0.36, a, 0, Math.PI * 2); x.fill();
          x.save(); x.fillStyle = '#e3a1b4'; x.beginPath(); x.arc(cx + dx + Math.cos(a) * R * 1.02, cy + dy + Math.sin(a) * R * 1.02, R * 0.1, 0, Math.PI * 2); x.fill(); x.restore();
        }
        x.save(); x.fillStyle = '#c8406a'; x.beginPath(); x.arc(cx + dx, cy + dy, R * 0.2, 0, Math.PI * 2); x.fill();
        x.fillStyle = '#7a1f38'; for (let i = 0; i < 6; i++) { const a = turn + i; x.beginPath(); x.arc(cx + dx + Math.cos(a) * R * 0.3, cy + dy + Math.sin(a) * R * 0.3, R * 0.06, 0, Math.PI * 2); x.fill(); } x.restore();
      }
    }
  }
  // Dapples for the blossom's shadow, on a 2D context w square: white, with dark blotches where the sun gets through.
  function paintDapple(x, w, random) {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, w);
    x.fillStyle = '#000000';
    for (let n = 0; n < 40; n++) { const cx = random() * w, cy = random() * w, r = w * (0.07 + 0.07 * random()); for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]]) { x.beginPath(); x.ellipse(cx + dx, cy + dy, r, r * (0.6 + 0.6 * random()), random() * 3, 0, Math.PI * 2); x.fill(); } }
  }
  // Grass, with a few daisies, on a 2D context w square.
  function paintGrass(x, w, random) {
    x.fillStyle = '#5c8a35'; x.fillRect(0, 0, w, w);
    for (let n = 0; n < 2600; n++) {
      const px = random() * w, py = random() * w, l = 3 + 5 * random(), g = 110 + Math.floor(70 * random());
      x.strokeStyle = `rgba(${Math.floor(g * 0.55)},${g},${Math.floor(g * 0.3)},0.8)`; x.lineWidth = 1;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + (random() - 0.5) * 3, py - l); x.stroke();
    }
    for (let n = 0; n < 40; n++) {
      const px = random() * w, py = random() * w;
      x.fillStyle = 'rgba(255,255,250,0.9)'; x.beginPath(); x.arc(px, py, 1.6, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(250,210,60,0.9)'; x.beginPath(); x.arc(px, py, 0.7, 0, Math.PI * 2); x.fill();
    }
  }
  // The mound, as points and triangles: rings from its middle out to its rim, each MOUND_GRID[1] round.
  const MOUND_GRID = [26, 72];
  function moundGrid() {
    const [M, N] = MOUND_GRID, pos = [], uv = [], idx = [];
    for (let j = 0; j <= M; j++) {
      const r = Math.sin((j / M) * Math.PI / 2);
      for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, x = MOUND[0] * r * Math.cos(a), z = MOUND[2] * r * Math.sin(a); pos.push(x, moundHeight(x, z), z); uv.push(x * 0.9, z * 0.9); }
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = j * (N + 1) + i, q = p + N + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
    return { pos, uv, idx };
  }

  // ── The scene ───────────────────────────────────────────────────────────────

  function definition() {
    const ID = 'spring-blossoms';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise = 50) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const S = TREE.segs.length, C = TREE.clusters.length;
    const day = createDay(SEED + 1);
    const sent = createSheet();
    // The shatter machine counts its own pieces; these stand in for the blossom.
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(BANDS);
    const how = { flame: 0, kick: 0, bands, share: 1, wind: 1 };
    const look = { least: 0 };
    let THREE = null, HX = null, machine = null, camera = null, sun = null, mound = null, wood = null, blossom = null, petals = null, glowAttr = null, uniforms = null, sunDir = null, shade = null;
    // What the checks read. clock: seconds the scene has been live. steps: steps taken this frame. phase: the thump's (whole, pieces or returning).
    // screen, visible: the canvas's height on the screen in pixels, and how many units it shows; least: the least petal it asks.
    const s = { flame: 0, kick: 0, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, share: 1, wind: 1, screen: 0, visible: 0, least: 0,
      phase: 'whole', thumps: 0, jostles: 0, reblooms: 0, resets: 0 };

    // A canvas texture painted by `paint(context, width, height)`.
    function painted(k, w, h, paint, colour) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      paint(c.getContext('2d'), w, h);
      const t = k.keep(new THREE.CanvasTexture(c));
      t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      return t;
    }

    function build(k) {
      THREE = k.THREE;
      camera = k.camera;
      HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(7) });
      lay(day);
      const scene = k.scene, std = (o) => k.keep(new THREE.MeshStandardMaterial(Object.assign({ metalness: 0 }, o)));
      uniforms = { sunView: { value: new THREE.Vector3(0, 0, 1) }, sunCol: { value: new THREE.Color(1.0, 0.72, 0.45) } };
      sunDir = new THREE.Vector3(SUN_AT[0] - SUN_TO[0], SUN_AT[1] - SUN_TO[1], SUN_AT[2] - SUN_TO[2]).normalize();

      // The sun: low, warm, behind the tree and to the windward side; it lights the solids and the ground, and casts the shadows.
      sun = k.practical(new THREE.SpotLight(SUN[0], SUN[1], 0, SUN[2], SUN[3], 2));
      sun.position.set(SUN_AT[0], SUN_AT[1], SUN_AT[2]);
      sun.target.position.set(SUN_TO[0], SUN_TO[1], SUN_TO[2]);
      sun.castShadow = true;
      sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
      sun.shadow.camera.near = SHADOW_NEAR_FAR[0]; sun.shadow.camera.far = SHADOW_NEAR_FAR[1];
      sun.shadow.bias = SHADOW_BIAS[0]; sun.shadow.normalBias = SHADOW_BIAS[1];
      scene.add(sun, sun.target);
      // A soft sky and a fill from the front keep the solids readable over a dark game.
      const fill = new THREE.DirectionalLight(0xfff1ea, 0.9);
      fill.position.set(2.5, 3, 6);
      scene.add(fill, new THREE.HemisphereLight(0xd8e8ff, 0x5e7440, 0.85));

      // The mound.
      const grid = moundGrid(), mg = k.keep(new THREE.BufferGeometry());
      mg.setAttribute('position', new THREE.Float32BufferAttribute(grid.pos, 3)); mg.setAttribute('uv', new THREE.Float32BufferAttribute(grid.uv, 2)); mg.setIndex(grid.idx); mg.computeVertexNormals();
      const grass = painted(k, 256, 256, (x, w) => paintGrass(x, w, rng(11)), true);
      grass.wrapS = grass.wrapT = THREE.RepeatWrapping;
      mound = new THREE.Mesh(mg, std({ map: grass, roughness: 0.95 }));
      mound.castShadow = true; mound.receiveShadow = true;
      scene.add(mound);

      // The wood: one tapered column per piece, from its foot (y 0) to its top (y 1).
      wood = new THREE.InstancedMesh(k.keep(woodGeometry(THREE)), std(BARK), S);
      // The blossom: lumpy clusters covered in flowers, coloured and glowing each its own.
      const flowers = painted(k, 512, 256, (x, w, h) => paintFlowers(x, w, h, rng(3)), true);
      const bunch = k.keep(bunchGeometry(THREE));
      glowAttr = new THREE.InstancedBufferAttribute(new Float32Array(2 * C), 2).setUsage(THREE.DynamicDrawUsage);
      bunch.setAttribute('iGlow', glowAttr);
      blossom = new THREE.InstancedMesh(bunch, k.keep(blossomMaterial(THREE, flowers, uniforms)), C);
      blossom.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * C), 3).setUsage(THREE.DynamicDrawUsage);
      // Its shadow lets some sun through: the shadow is drawn through dapples with holes in them.
      const dapple = painted(k, 128, 128, (x, w) => paintDapple(x, w, rng(5)), false);
      dapple.wrapS = dapple.wrapT = THREE.RepeatWrapping;
      shade = blossom.customDepthMaterial = k.keep(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: dapple, alphaTest: 0.5 }));
      // three hands a caster's shadow material the caster's own alphaMap and alphaTest (none, here) before every shadow it
      // draws, and the kit then drops the map; this runs after both and puts the dapples back.
      blossom.onBeforeShadow = (r, o, cam, shadowCam, geo, depthMaterial) => { if (depthMaterial === shade) { shade.alphaMap = dapple; shade.alphaTest = 0.5; } };
      // The petals: one pool for those in the air, lying, sinking away and in the ring.
      petals = new THREE.InstancedMesh(k.keep(petalGeometry(THREE)), k.keep(petalMaterial(THREE, uniforms)), POOL);
      const pc = new THREE.Color();
      for (let i = 0; i < POOL; i++) { const t = PINKS[i % PINKS.length]; pc.setRGB(t[0], t[1] * 0.97, t[2] * 0.98); petals.setColorAt(i, pc); }
      for (const m of [wood, blossom, petals]) {
        m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        scene.add(m);
      }
      show();
    }

    // The day is dressed, and what was worked out is put on the scene.
    function show() {
      dress(sent, day, look);
      wood.instanceMatrix.array.set(sent.wood); wood.instanceMatrix.needsUpdate = true;
      blossom.instanceMatrix.array.set(sent.blossom); blossom.instanceMatrix.needsUpdate = true;
      blossom.instanceColor.array.set(sent.color); blossom.instanceColor.needsUpdate = true;
      glowAttr.array.set(sent.glow); glowAttr.needsUpdate = true;
      petals.instanceMatrix.array.set(sent.petal); petals.instanceMatrix.needsUpdate = true;
    }

    function update(k, audio, now, dt) {
      s.orbit = k.orbit = orbitAt(now / 1000, knob('cameraDrift'));

      // With the mic and Idle animation both off, the day stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      // The voice is the mic's; with the mic off and Idle animation on, the kit's slow swell stands
      // in for it, and the boughs swell in turn. A beat is the mic's alone.
      s.flame = settle(audio.flame);
      s.kick = settle(micActive ? audio.kick : 0);
      const heardBands = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < BANDS; b++) bands[b] = micActive ? loudness(heardBands, b, cfgGain) : cfgIdleAnim ? idle(b, s.clock) : 0;
      s.share = how.share = shareFor(knob('petalDensity'));
      s.wind = how.wind = windFor(knob('windStrength'));

      // The thump. The machine says when: a hard peak with the mic on is the great gust, a peak while
      // the tree is bare spins the ring up (and strips what has come back, while it blossoms again),
      // and after a calm wait the ring lets go and the tree blossoms again. The peak is the raw input
      // level, before Gain, as DNA hears it. With nothing live no time passes for it.
      const event = machine.step({
        now, dt: s.live ? dt : 0, live: !!micActive,
        peak: typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform),
        threshold: HX.threshold(knob('gustSensitivity')), reconnectS: knob('rebloomSeconds', 3),
        W: 1000, H: 1000, scale: 1, cut: () => stubs,
      });
      if (event === 'shatter') {
        s.thumps++;
        strip(day, 1, how.share);
      } else if (event === 'jostle') {
        s.jostles++;
        strip(day, jostleOf(day), how.share);
      } else if (event === 'return') {
        s.reblooms++;
        rebloom(day);
      } else if (event === 'reset') {   // the page had stopped drawing: the day is as it was made
        s.resets++;
        lay(day);
      }
      s.phase = machine.state;

      how.flame = s.flame; how.kick = s.kick;
      s.steps = s.live ? advance(day, dt, how) : 0;
      s.stepped += s.steps;
      // A petal's least size: so many pixels of the canvas as it is on the screen (a box shrunk to fit a small source is smaller there).
      s.screen = typeof canvas3d !== 'undefined' && canvas3d && canvas3d.getBoundingClientRect ? canvas3d.getBoundingClientRect().height : 0;
      s.visible = Math.max(FRAME.height, FRAME.width / (camera.aspect || 1)) / (camera.zoom || 1);
      look.least = s.least = leastFor(s.screen, s.visible);
      show();
      // The sun, as the shaders need it: its direction as the camera sees it.
      uniforms.sunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
    }

    return {
      frame: { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() },
      fov: FOV,
      pitch: TILT,
      groundColor: 0xc9d6a6,
      cooling: [0.08, 0.08, 0.08],
      build,
      update,
      debug() {
        if (!petals) return Object.assign({}, s);
        let bloom = 0; for (let c = 0; c < C; c++) bloom += day.bloom[c] / C;
        const d = Object.assign({
          time: day.time, left: day.left, breeze: day.breeze, blast: day.blast, whirl: day.whirl, release: day.release, bloom,
          air: day.air, ground: day.ground, onMound: day.onMound, spinning: day.spinning, sinking: day.sinking, launched: day.launched, stripped: day.stripped,
          levels: Array.from(day.level), across: [-2.5, -1.875, -1.25, -0.625, 0, 0.625, 1.25, 1.875, 2.5].map((x) => gustAt(day, x)),
          drawn: { wood: wood.count, blossom: blossom.count, petals: petals.count },
          // How many times each list that changes every frame has been sent to the GPU: the wood, the blossom (where, colour, glow) and the petals.
          uploads: [wood.instanceMatrix.version, blossom.instanceMatrix.version, blossom.instanceColor.version, glowAttr.version, petals.instanceMatrix.version],
          neverCulled: wood.frustumCulled === false && blossom.frustumCulled === false && petals.frustumCulled === false,
          shadows: [sun.castShadow, mound.castShadow, wood.castShadow, blossom.castShadow, petals.castShadow, mound.receiveShadow, wood.receiveShadow, blossom.receiveShadow, petals.receiveShadow],
          dappled: blossom.customDepthMaterial === shade && shade.alphaTest === 0.5 && !!shade.alphaMap, shadeVersion: shade.version,   // as the last shadow pass left it
          sun: { map: sun.shadow.mapSize.x, bias: sun.shadow.bias, normalBias: sun.shadow.normalBias, practical: sun.layers.isEnabled(1) }, sunView: uniforms.sunView.value.toArray(),
          // How the scene stands and how the camera saw the last frame, so that a check can say where on the canvas a thing was drawn.
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
        }, s);
        // The long lists, made only when asked for; `day` is the day itself, for a check to make it again beside it.
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sentWood', () => Array.from(sent.wood)); list('sentBlossom', () => Array.from(sent.blossom)); list('sentColor', () => Array.from(sent.color)); list('sentGlow', () => Array.from(sent.glow)); list('sentPetal', () => Array.from(sent.petal));
        list('modeOf', () => Array.from(day.mode)); list('bloomOf', () => Array.from(day.bloom)); list('day', () => day);
        return d;
      },
    };
  }
  // The great gust of a peak while the tree is bare, or stronger while it blossoms again.
  function jostleOf(st) {
    for (let c = 0; c < st.bloom.length; c++) if (st.bloom[c] > STRIP_LEAST) return REGROW;
    return JOSTLE;
  }

  globalThis.TimbreSpring = {
    MOUND, DOME, SEED, STEP, STEPS_MAX, FLEX, SPRING, DAMP, TAPER, WEST, EAST, GUST_S, HISTORY, PUFF, BREEZE_RATE, IDLE_AIR, WIND, FRONT_DX, BANDS, LEVEL_RATE, BAND_RUNS, IDLE, LEAST_PX, WHIRL, PINKS, TREE,
    FLUTTER, BLAST_RATE, BLAST_FALL, JOSTLE, REGROW, STRIP_S, STRIP_CROSS, STRIP_LEAST, OPEN_RATE, REBLOOM, POOL, AIR_MOST, GROUND_MOST, PETAL, SPAWN, ACCEPT, PW, DRAG, LEE, LEE_BRAKE, WEST_MOST, CEIL, ZSOFT, ZPULL, ZMOST, FALL, LIFT, LAND_S, SINK_S, OFF_LIE, RISE,
    RING_R, RING_H, RING_W, RING_Z, RING_TILT, RING_K, RING_C, RING_EASE, BURST, WHIRL_RATE, WHIRL_FALL, WHIRL_LEAST, RELEASE_FALL, MODES, CATCH, DOWN, KEEP, PUFF_RATE, LOOK_RATE,
    OPEN_BUMP, SWELL, GLOW, BRIGHT, COMB, COMB_RATE, FLASH, FLASH_BREEZE, FLASH_GLOW, PALE_SHARE, PALE, BUD, SWAY, ORBIT_RATE, FOV, TILT, FRAME, SUN_AT, SUN_TO, SUN, SHADOW_MAP, SHADOW_NEAR_FAR, SHADOW_BIAS,
    BUNCH, BLOSSOM_LOOK, PETAL_LOOK, BARK, MOUND_GRID,
    shareFor, windFor, ringFor, runOf, loudness, idle, leastFor, settle, rng, moundQ, moundHeight, qMul, qAxis, qTurn, qBetween, qEuler, compose, growTree, poseTree,
    idleAir, leeOf, createDay, lay, rand, heard, gustAt, frontAt, windAt, clusterAt, lyingRot, strip, rebloom, jostleOf, swing, spawnRate, stepDay, advance, createSheet, dress, swayFor, orbitAt,
    woodGeometry, bunchGeometry, petalGeometry, blossomShader, petalShader, petalMaterial, blossomMaterial, paintFlowers, paintDapple, paintGrass, moundGrid, definition,
  };
})();
