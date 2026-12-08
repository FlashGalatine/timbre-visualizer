// Timbre: the Día de Muertos effect (id `dia-de-muertos-calavera`), as `globalThis.TimbreMuertos`.
//
// The sugar skull iced by the voice, and the monarch's visit. One calavera de azúcar (a moulded sugar skull, a sweet and a gift) sits on
// a low bed of loose marigold petals floating in the box, crowned with marigold heads and standing between four plain candles. Its eyes
// are crinkled foil, its nose too, and royal icing is piped over it in raised lines: eight motifs from chin to crown, each with a left and
// a right half, inside a deep-rose scalloped border. The backdrop is the stream's own: everything is a solid lit thing with light added
// over it, so it reads on a dark backdrop and a light one.
//
// The voice is the decorator's hand. In silence the icing is dry, matte and pastel; speaking re-pipes it: Summer's ear and Lunar's share
// rule choose which of the sixteen places answer (the eight motifs hear the eight runs of log bands, low on the face for low sound), and
// a glossy wet front with the nozzle's bead at its tip runs along each of the place's lines in turn, drying back when the voice lets go.
// The pitch is the icing's temperature (rose and marigold for a low voice, turquoise and violet for a high one); the syllables squeeze
// beads; the breath leans the candles' flames (never brightening them); sibilants ruffle the crown and move the candles' highlights over
// the foil. The crown sheds petals on the side being iced; they gather in a drift at the skull's foot.
//
// A mic thump is a knock at the door: a draught comes in along the bed, bowing each flame in turn and sweeping petals into a path to the
// skull's foot; two petals at its rim end unfold into a monarch that flies up past the tall candle, loops over the crown and settles on a
// marigold; a wet front runs down every line from the crown and the skull is held glossy and jewel-coloured for 2 s while the monarch fans
// its wings, then it dries from the chin up as the monarch leaves to the upper right and the path settles back into the bed. A peak while
// that is on, or in the 10 s after the voice is answered again, is an accent, at most one each 1.5 s and six in all. A peak in the first
// 0.4 s the mic is on is not heard.
//
// Everything here but `definition()` is arithmetic, so that `verify` can check it under Node. Valid as BOTH a classic <script> and an ES
// module (it only assigns `globalThis.TimbreMuertos`), the same trick as shared/viz-config.js. It follows valentine.js closely.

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
  // A number 0 to 1 from two whole numbers: what is fixed about a thing, made from its index and a salt.
  function hash01(a, b) {
    let h = Math.imul((a | 0) ^ Math.imul(b | 0, 0x9E3779B1), 0x85EBCA6B) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 0xC2B2AE35) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const lin = (c) => c.map((v) => Math.pow(v / 255, 2.2));
  const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
  // A small generator of its own for what is laid out once (0 to 1), never for what moves.
  function seq(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // A value off a table of [x, y] by straight lines, held at its ends.
  function pw(tab, x) {
    if (x <= tab[0][0]) return tab[0][1];
    for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); }
    return tab[tab.length - 1][1];
  }
  // The smooth least of two (k wide).
  function smin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }

  // ── The view ────────────────────────────────────────────────────────────────
  const FOV = 30, PITCH = 8;                // how wide the camera sees, and how far it looks down, in degrees
  const FRAME = { width: 4.0, height: 2.6, center: [0, 0.85, 0] };   // what it frames: the skull and its crown about 0.63 of its height
  // On the small page it frames the same middle taller than the brief's 3.4 by 2.25, so that the bed's front and its path below and the
  // monarch's wings above (its flight, its perch and its leave-taking) all keep clear of the canvas's faded edges (the skull with its crown
  // 82 px tall).
  const FRAME_SMALL = { width: 3.4, height: 2.8, center: [0, 0.85, 0] };
  const TAN_V = Math.tan(FOV * RAD / 2);
  const ASPECTS = [1728 / 624, 2];          // the drawing area's shape on the 1920 page, and on the 1440 and 300x220 pages
  const SWAY = [0.085, 0.11, 0.035, 0.27, 1];   // the camera's drift at Camera drift 50: radians, and how fast, on two slow waves
  const ORBIT_MOST = 0.24;                  // the furthest the camera drifts (Camera drift 100), radians
  const CANVAS_FADE = [0.01, 0.025, 0.015, 0.03];   // everything is clear of this share of the canvas at its sides and comes in over this much more; at its top and foot the same
  // What the camera frames, on the 1920 or 1440 page or on the small one (its size and its middle).
  function frameFor(small) { return small ? FRAME_SMALL : FRAME; }
  // Where the place (x, y, z) falls in the camera's view, on a canvas `aspect` times as wide as it is tall, with the camera swung `orbit`
  // round the frame's middle (the small page's frame if `small`): into out, u across (1 at the canvas's side), v up (1 at its top), and
  // its depth along the view.
  function project(out, x, y, z, orbit, aspect, small) {
    const F = frameFor(small), d = Math.max(F.height / 2, F.width / 2 / aspect) / TAN_V, ct = Math.cos(PITCH * RAD), stl = Math.sin(PITCH * RAD), co = Math.cos(orbit), so = Math.sin(orbit), c = F.center;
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
  // Petal density (0 to 100): how many marigolds and petals (60 by default).
  function densityOf(v) { return numberOr(v, 60); }
  // Pattern intensity (0 to 100): how much colour the icing carries (50 by default).
  function patternOf(v) { return numberOr(v, 50); }
  // Candle flicker (0 to 100): how far the voice's breath reaches the candles, never how bright they are (50 by default).
  function flickerOf(v) { return numberOr(v, 50); }
  // Visit sensitivity (0 to 100): the shatter machine's sensitivity to a knock (50 by default; at 0 the monarch never comes).
  function visitOf(v) { return numberOr(v, 50); }
  // Camera drift (0 to 100) as a share of the usual drift: none at 0, twice at 100.
  function driftOf(v) { return numberOr(v, 50) / 50; }

  // ── The sound ───────────────────────────────────────────────────────────────
  const VOICES = 8;
  const BAND_RUNS = [2, 3];                 // the log bands a run hears: the chin's from band 2 (84 Hz), each three bands, so the crown's ends with band 25 (4.4 kHz)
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

  // ── The skull, made in code ─────────────────────────────────────────────────
  // A deformed sphere about SC: a dome, cheek pads, a moulded jaw block, shallow socket bowls (filled with foil), a heart-shaped nose dip and
  // a faint brow, its flat base on the bed at y 0. The middle of the spike's three proportions (the owner's ruling). In its own frame x is
  // to the viewer's right and z toward the viewer; the whole is turned TURN about y.
  const SC = [0, 0.68, 0], TURN = -12 * RAD;
  const PROP = { rx: 0.575, ry: 0.675, rzF: 0.5, rzB: 0.55, e: 2.35, jaw: 0.19, jawY: -0.12, cheek: 0.04, cheekAt: [0.34, 0.41], sockR: 0.17, sockAt: [0.25, 0.7], sock: 0.045, brow: 0.012, nose: 0.026 };
  // How far the surface is from SC along a unit direction.
  function skullR(dx, dy, dz) {
    const P = PROP, low = sstep(P.jawY, -0.92, dy);
    const rx = P.rx * (1 - P.jaw * low);
    const rz = (dz > 0 ? P.rzF : P.rzB) * (1 - 0.1 * low);
    const e = P.e;
    let r = Math.pow(Math.pow(Math.abs(dx / rx), e) + Math.pow(Math.abs(dy / P.ry), e) + Math.pow(Math.abs(dz / rz), e), -1 / e);
    const front = sstep(0.05, 0.45, dz);
    if (front > 0) {
      const x = Math.abs(dx * r), y = SC[1] + dy * r;
      r += P.cheek * front * Math.exp(-((x - P.cheekAt[0]) ** 2 + (y - P.cheekAt[1]) ** 2) / 0.0196);
      const ts = Math.hypot(x - P.sockAt[0], y - P.sockAt[1]) / P.sockR;
      if (ts < 1) r -= P.sock * front * (1 - ts * ts) ** 2;
      r += P.brow * front * Math.exp(-((x - P.sockAt[0]) ** 2 / 0.04 + (y - (P.sockAt[1] + P.sockR + 0.07)) ** 2 / 0.004));
      const tn = Math.hypot(x / 0.075, (y - 0.45) / 0.085);
      if (tn < 1) r -= P.nose * front * (1 - tn * tn) ** 2;
    }
    if (dy < -0.05) r = smin(r, SC[1] / -dy, 0.07);   // the flat base
    return r;
  }
  // How far (x, y, z) in the skull's own frame is outside its surface (less than 0 inside).
  function fSk(x, y, z) {
    const vx = x - SC[0], vy = y - SC[1], vz = z - SC[2], d = Math.hypot(vx, vy, vz);
    if (d < 1e-6) return -1;
    return d - skullR(vx / d, vy / d, vz / d);
  }
  function normalSk(x, y, z, out) {
    const h = 0.0015;
    const gx = fSk(x + h, y, z) - fSk(x - h, y, z), gy = fSk(x, y + h, z) - fSk(x, y - h, z), gz = fSk(x, y, z + h) - fSk(x, y, z - h);
    const l = Math.hypot(gx, gy, gz) || 1;
    out[0] = gx / l; out[1] = gy / l; out[2] = gz / l;
    return out;
  }
  const NT = [0, 0, 0];
  // The front surface at face-map (fx, fy), seen straight on in the skull's own frame: [x, y, z, nx, ny, nz] into out, or false.
  // With zNear (where the surface was found for a point close by), the search starts just in front of it.
  function onFace(fx, fy, out, zNear) {
    const near = typeof zNear === 'number', dz = near ? 0.01 : 0.02;
    let z = near ? Math.min(0.85, zNear + 0.04) : 0.85, hit = false;
    if (near && fSk(fx, fy, z) < 0) z = 0.85;   // already inside there: search from the front after all
    for (; z > -0.4; z -= dz) if (fSk(fx, fy, z) < 0) { hit = true; break; }
    if (!hit) return false;
    let a = z, b = z + dz;
    for (let i = 0; i < (near ? 17 : 18); i++) { const m = (a + b) / 2; if (fSk(fx, fy, m) < 0) a = m; else b = m; }
    out[0] = fx; out[1] = fy; out[2] = (a + b) / 2;
    normalSk(fx, fy, out[2], NT); out[3] = NT[0]; out[4] = NT[1]; out[5] = NT[2];
    return true;
  }
  // The surface along a direction from SC: [x, y, z, nx, ny, nz] into out.
  function alongDir(dx, dy, dz, out) {
    const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    const r = skullR(dx, dy, dz);
    out[0] = SC[0] + dx * r; out[1] = SC[1] + dy * r; out[2] = SC[2] + dz * r;
    normalSk(out[0], out[1], out[2], NT); out[3] = NT[0]; out[4] = NT[1]; out[5] = NT[2];
    return out;
  }
  const cT = Math.cos(TURN), sT = Math.sin(TURN);
  // The skull's own frame to the world's (turned TURN about y), and back.
  const toWorld = (p, out) => { const x = p[0], z = p[2]; out[0] = x * cT + z * sT; out[1] = p[1]; out[2] = -x * sT + z * cT; return out; };
  const toLocal = (p, out) => { const x = p[0], z = p[2]; out[0] = x * cT - z * sT; out[1] = p[1]; out[2] = x * sT + z * cT; return out; };

  // ── The icing's lines ───────────────────────────────────────────────────────
  const PLACES = 16, BORDER = 16;            // eight motifs by two sides (2m the left half, 2m + 1 the right), and the border
  const MOTIFS = ['chin', 'teeth', 'cheeks', 'nose', 'eyes', 'brows', 'forehead', 'crown'];
  const CLS = { white: 0, rose: 1, mari: 2, turq: 3, viol: 4, border: 5 };
  const ICE_R = [0.0125, 0.02], BORDER_R = [0.0105, 0.0168];   // a line's radius (and the border's) on the 1920 page and the small one (1.6 times)
  const DS = [0.006, 0.011];                // how far apart a tube's rings are, along a line
  const FH = 1.06;                          // the forehead flower's middle, up the face map
  const DOT_LEN = 0.03;                     // a dot takes the decorator's hand as long as a line this long
  function polyLen(p) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; }
  function resample(pts, step) {
    const out = [pts[0].slice()], L = polyLen(pts);
    if (L < 1e-6) return out;
    const n = Math.max(1, Math.round(L / step)), d = L / n;
    let i = 1, acc = 0, prev = pts[0];
    for (let k = 1; k <= n; k++) {
      const want = k * d;
      while (i < pts.length) {
        const sg = Math.hypot(pts[i][0] - prev[0], pts[i][1] - prev[1]);
        if (acc + sg >= want - 1e-9) { const f = sg > 0 ? (want - acc) / sg : 0; prev = [prev[0] + (pts[i][0] - prev[0]) * f, prev[1] + (pts[i][1] - prev[1]) * f]; acc = want; break; }
        acc += sg; prev = pts[i]; i++;
      }
      out.push(prev.slice());
    }
    return out;
  }
  // The face's motifs as curves in the face map (x to the viewer's right, y up; the skull's own front), each with its place, colour and
  // start (where a decorator would begin it), in the order a decorator pipes them; then the border. On the small page fewer, larger.
  // Each line: { place, cls, pts, r, dot, closed, id, len, a0, a1 (the stretch of its place's progress it is piped in: the place's lines one
  // after another, as the decorator's hand goes, each for its share of their length) }.
  function buildLines(small) {
    const L = [];
    const R0 = small ? ICE_R[1] : ICE_R[0];
    const add = (motif, side, cls, pts, r, closed) => { if (pts.length > 1) L.push({ place: motif * 2 + (side > 0 ? 1 : 0), cls, pts, r: r || R0, dot: false, closed: !!closed }); };
    const dot = (motif, side, cls, x, y, r) => { if (onFace(x, y, DOT6)) L.push({ place: motif * 2 + (side > 0 ? 1 : 0), cls, pts: [[x, y]], r: r || R0 * 1.05, dot: true, closed: false }); };   // a dot off the face is left out
    const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    const petal = (bx, by, ang, len, wid) => { const ca = Math.cos(ang), sa = Math.sin(ang), out = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * TAU, u = len * (1 - Math.cos(t)) / 2, v = wid / 2 * Math.sin(t) * (1 - 0.3 * Math.cos(t)); out.push([bx + u * ca - v * sa, by + u * sa + v * ca]); } return out; };
    const spiral = (cx, cy, r1, r0, turns, a0, dir, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = r1 + (r0 - r1) * t, a = a0 + dir * turns * TAU * t; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    const quad = (a, b, c, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
    const scallop = (pts, amp, n, out = 1) => {   // bumps along a polyline, out to its left (out 1) or right
      const res = resample(pts, polyLen(pts) / 160), o2 = [];
      for (let i = 0; i < res.length; i++) {
        const a = res[Math.max(0, i - 1)], b = res[Math.min(res.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1;
        const k = Math.abs(Math.sin(Math.PI * n * i / (res.length - 1)));
        o2.push([res[i][0] - out * ty / tl * amp * k, res[i][1] + out * tx / tl * amp * k]);
      }
      return o2;
    };
    const roundRect = (cx, cy, w, h, rr) => {
      const pts = [], hw = w / 2 - rr, hh = h / 2 - rr;
      pts.push([cx, cy + h / 2]);
      for (const [ox, oy, a0, a1] of [[hw, hh, 90, 0], [hw, -hh, 0, -90], [-hw, -hh, -90, -180], [-hw, hh, -180, -270]]) for (let i = 0; i <= 5; i++) { const a = (a0 + (a1 - a0) * i / 5) * RAD; pts.push([cx + ox + rr * Math.cos(a), cy + oy + rr * Math.sin(a)]); }
      pts.push([cx, cy + h / 2]);
      return pts;
    };
    const [kx, ky] = PROP.sockAt, sr = PROP.sockR, [chx, chy] = PROP.cheekAt;
    const browY = ky + sr + 0.07;
    for (const sx of [-1, 1]) {
      const m = (pts) => pts.map(([x, y]) => [sx * x, y]);
      // 1 the chin: a scalloped border along the chin, a small daisy, and a row of tiny scallops inside the border
      add(0, sx, CLS.rose, m(scallop(quad([0.05, 0.135], [0.16, 0.13], [0.28, 0.17], 20), 0.016, small ? 3 : 4, 1)));
      for (const a of [0, 60, -60]) { const ar = a * RAD; add(0, sx, CLS.turq, m(petal(0.012 * Math.cos(ar), 0.15 + 0.012 * Math.sin(ar), ar, 0.034, 0.022)), R0 * 0.85, true); }
      add(0, sx, CLS.white, m(scallop(quad([0.07, 0.19], [0.15, 0.185], [0.235, 0.205], 16), 0.009, small ? 2 : 3, -1)), R0 * 0.85);
      // 2 the teeth: rounded tiles along a smile, and the stitch line through them
      const tiles = small ? [[0.045, 0.07, 0.085], [0.13, 0.066, 0.078], [0.205, 0.055, 0.062]] : [[0.033, 0.052, 0.075], [0.096, 0.05, 0.07], [0.157, 0.048, 0.062], [0.212, 0.042, 0.052]];
      const smile = (x) => 0.265 + 0.42 * x * x;
      for (const [tx, tw, th] of tiles) add(1, sx, CLS.white, m(roundRect(tx, smile(tx), tw, th, 0.016)), R0 * 0.9, true);
      add(1, sx, CLS.viol, m(Array.from({ length: 21 }, (_, i) => { const x = 0.004 + 0.236 * i / 20; return [x, smile(x)]; }).concat([[0.252, 0.3], [0.258, 0.315]])));
      // 3 the cheeks: a spiral scroll with bead dots, and a pair of leaves
      const scx = chx + 0.02, scy = chy - 0.05;
      add(2, sx, CLS.mari, m([[scx - 0.08, scy - 0.1], [scx - 0.06, scy - 0.08]].concat(spiral(scx, scy, 0.074, 0.012, 1.55, -125 * RAD, 1, 70))));
      for (const a of (small ? [-20, -60] : [25, -5, -35, -65])) dot(2, sx, CLS.turq, sx * (scx + 0.104 * Math.cos(a * RAD)), scy + 0.104 * Math.sin(a * RAD));
      if (!small) for (const a of [118, 148]) add(2, sx, CLS.turq, m(petal(scx + 0.07 * Math.cos(a * RAD), scy + 0.07 * Math.sin(a * RAD), (a + 20) * RAD, 0.03, 0.016)), R0 * 0.8, true);
      // 4 the nose: the heart outlined (its point up), and leaf sprays either side
      const heart = [];
      for (let i = 0; i <= 40; i++) { const t = Math.PI - Math.PI * i / 40, hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); heart.push([hx * 0.0046, 0.45 + (-hy - 2.5) * 0.0046]); }
      add(3, sx, CLS.mari, m(heart));
      const stem = quad([0.08, 0.405], [0.14, 0.43], [0.205, 0.405], 18);
      add(3, sx, CLS.viol, m(stem));
      if (!small) for (const [t, up] of [[0.4, 1], [0.65, -1], [0.9, 1]]) { const i = Math.round(t * 18), a = stem[Math.max(0, i - 1)], b = stem[Math.min(18, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + up * 55 * RAD; add(3, sx, CLS.turq, m(petal(stem[i][0], stem[i][1], ang, 0.03, 0.018)), R0 * 0.8, true); }
      // 5 the eye rims: a ring round each socket, petal loops round it, and three teardrops below it
      add(4, sx, CLS.mari, m(arc(kx, ky, sr + 0.006, 90 * RAD, -270 * RAD, 64)), R0 * 0.95, true);
      const np = small ? 6 : 12;
      for (let i = 0; i < np; i++) { const a = (90 - i * 360 / np) * RAD; add(4, sx, i % 2 ? CLS.turq : CLS.rose, m(petal(kx + (sr + 0.018) * Math.cos(a), ky + (sr + 0.018) * Math.sin(a), a, small ? 0.05 : 0.042, small ? 0.036 : 0.032)), R0 * 0.85, true); }
      if (!small) for (const a of [-70, -90, -110]) { const ar = a * RAD; add(4, sx, CLS.viol, m(petal(kx + (sr + 0.075) * Math.cos(ar), ky + (sr + 0.075) * Math.sin(ar), ar, 0.028, 0.018)), R0 * 0.8, true); }
      // 6 the brows: curling vines with tiny leaves, and a small swirl at the temple
      const vine = quad([0.14, browY - 0.01], [0.27, browY + 0.065], [0.42, browY - 0.005], 26).concat(spiral(0.44, browY - 0.03, 0.027, 0.006, 0.9, 100 * RAD, -1, 22).slice(1));
      add(5, sx, CLS.viol, m(vine));
      if (!small) for (const [t, up] of [[0.12, -1], [0.18, 1], [0.38, -1], [0.58, 1], [0.78, -1], [0.88, 1]]) { const i = Math.round(t * 26), a = vine[i - 1], b = vine[i + 1], ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + up * 60 * RAD; add(5, sx, CLS.rose, m(petal(vine[i][0], vine[i][1], ang, 0.03, 0.016)), R0 * 0.8, true); }
      add(5, sx, CLS.turq, m(spiral(0.47, browY - 0.12, 0.03, 0.006, 1.0, 80 * RAD, -1, 28)), R0 * 0.85);
      // 7 the forehead flower: two layers of petals and a heart (the right half on the right), with dots round its middle
      for (const a of [67.5, 22.5, -22.5, -67.5]) { const ar = a * RAD; add(6, sx, CLS.rose, m(petal(0.028 * Math.cos(ar), FH + 0.028 * Math.sin(ar), ar, small ? 0.115 : 0.105, small ? 0.078 : 0.07)), R0, true); }
      if (!small) for (const a of (sx > 0 ? [90, 45, 0, -45] : [45, 0, -45, -90])) { const ar = a * RAD; add(6, sx, CLS.mari, m(petal(0.018 * Math.cos(ar), FH + 0.018 * Math.sin(ar), ar, 0.056, 0.036)), R0 * 0.85, true); }
      add(6, sx, CLS.turq, m(arc(0, FH, 0.024, 90 * RAD, -90 * RAD, 14)), R0 * 0.85);
      if (!small) for (const a of [60, 0, -60]) dot(6, sx, CLS.viol, sx * 0.155 * Math.cos(a * RAD), FH + 0.155 * Math.sin(a * RAD), R0 * 0.95);
      // 8 the crown lace: scallops along the crown line, dots above, and a second, smaller row of scallops above the dots
      const lace = arc(0, 0.62, 0.636, 86 * RAD, 38 * RAD, 40);
      add(7, sx, CLS.turq, m(scallop(lace, 0.022, small ? 4 : 6, -1)));
      const nd = small ? 3 : 5;
      for (let i = 0; i < nd; i++) { const a = (86 - (i + 1) * 48 / (nd + 1)) * RAD; dot(7, sx, i % 2 ? CLS.viol : CLS.white, sx * 0.67 * Math.cos(a), 0.62 + 0.67 * Math.sin(a)); }
      add(7, sx, CLS.rose, m(scallop(arc(0, 0.62, 0.7, 84 * RAD, 52 * RAD, 30), 0.014, small ? 3 : 4, -1)), R0 * 0.85);
    }
    // the outline border: deep rose scallops round the face's whole outline, from the chin up each side
    const o = [0, 0, 0, 0, 0, 0];
    for (const sx of [-1, 1]) {
      const pts = [];
      let last = -1;
      for (let i = 0; i <= 90; i++) {
        const a = (-88 + 176 * i / 90) * RAD, dx = Math.cos(a), dy = Math.sin(a);
        // out from the face's middle in steps of 0.02 to where the face ends (below the chin, off the skull, or turned away past a
        // normal's z of 0.3), then that edge found to 0.0002 by halving
        // (each search starts a little inside the edge found at the angle before, as the outline is smooth)
        const inFace = (r) => { const fy = 0.62 + dy * r; return fy >= 0.075 && onFace(dx * r, fy, o) && o[5] >= 0.3; };
        let good = -1, r = last > 0 ? Math.max(0.2, last - 0.06) : 0.2;
        while (r > 0.2 && !inFace(r)) r = Math.max(0.2, r - 0.06);
        for (; r < 0.95; r += 0.02) { if (!inFace(r)) break; good = r; }
        if (good < 0) continue;
        let bad = Math.min(r, 0.95);
        for (let k = 0; k < 7; k++) { const mid = (good + bad) / 2; if (inFace(mid)) good = mid; else bad = mid; }
        pts.push([dx * good, 0.62 + dy * good]); last = good;
      }
      const sm = pts.map((p, i) => { let ax = 0, ay = 0, n = 0; for (let j = Math.max(0, i - 2); j <= Math.min(pts.length - 1, i + 2); j++) { ax += pts[j][0]; ay += pts[j][1]; n++; } return [ax / n, ay / n]; });
      const len = polyLen(sm);
      L.push({ place: BORDER, cls: CLS.border, pts: scallop(sm, small ? 0.02 : 0.013, Math.round(len / (small ? 0.075 : 0.05)), 1).map(([x, y]) => [sx * x, y]), r: small ? BORDER_R[1] : BORDER_R[0], dot: false, closed: false });
    }
    // each line's id and length, and its stretch of its place's progress: the decorator pipes a place's lines one after another in the
    // order they were listed, each for its share of their length (a dot as a short line, DOT_LEN)
    const total = new Array(PLACES + 1).fill(0), done = new Array(PLACES + 1).fill(0);
    L.forEach((l, i) => { l.id = i; l.len = l.dot ? 0.05 : polyLen(l.pts); total[l.place] += l.dot ? DOT_LEN : l.len; });
    for (const l of L) { const w = l.dot ? DOT_LEN : l.len; l.a0 = done[l.place] / total[l.place]; done[l.place] += w; l.a1 = done[l.place] / total[l.place]; }
    return L;
  }
  const DOT6 = [0, 0, 0, 0, 0, 0];
  const LINES = [null, null];
  // The lines for the 1920 page (0) or the small one (1), made once.
  function motifLines(small) { const k = small ? 1 : 0; if (!LINES[k]) LINES[k] = buildLines(!!small); return LINES[k]; }

  // The icing's tubes: each line resampled, wobbled by hand, projected on the skull, given a round six-sided section half sunk into the
  // sugar, a round start and a bead at its end. Each vertex: its ring's middle, its offset, its normal; its place, where along its line
  // (0 to 1), its colour and its line; its place in the face map, its kind (0 the tube, 1 the end's bead, 2 a dot, 3 the start) and its
  // line's length; its stretch of its place's progress.
  function iceArrays(L, small) {
    const pos = [], nor = [], off = [], aLine = [], aFace = [], aPipe = [], idx = [], o = [0, 0, 0, 0, 0, 0];
    const SIDES = 6, ds = DS[small ? 1 : 0];
    const sphere = (c, rb, place, sv, cls, id, fx, fy, kind, len, l) => {
      const base = pos.length / 3, NA = 6, NB = 4;
      for (let j = 0; j <= NB; j++) for (let i = 0; i <= NA; i++) {
        const th = Math.PI * j / NB, ph = TAU * i / NA, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
        pos.push(c[0], c[1], c[2]); off.push(x * rb, y * rb, z * rb); nor.push(x, y, z);
        aLine.push(place, sv, cls, id); aFace.push(fx, fy, kind, len); aPipe.push(l.a0, l.a1);
      }
      for (let j = 0; j < NB; j++) for (let i = 0; i < NA; i++) { const a = base + j * (NA + 1) + i, b = a + 1, cc = a + NA + 1, d = cc + 1; idx.push(a, b, cc, b, d, cc); }
    };
    let lines = 0;
    for (const l of L) {
      const wob = hash01(l.id, 3) * TAU, wob2 = hash01(l.id, 5) * TAU;
      if (l.dot) {
        if (!onFace(l.pts[0][0], l.pts[0][1], o)) continue;
        sphere([o[0] + o[3] * l.r * 0.55, o[1] + o[4] * l.r * 0.55, o[2] + o[5] * l.r * 0.55], l.r, l.place, 0.5, l.cls, l.id, o[0], o[1], 2, l.len, l);
        lines++;
        continue;
      }
      let pts = resample(l.pts, ds);
      const len = polyLen(pts);
      // the hand's wobble, across the line
      pts = pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, sa = i * ds;
        const w = 0.0021 * (Math.sin(sa * 41 + wob) + 0.6 * Math.sin(sa * 97 + wob2));
        return [p[0] - ty / tl * w, p[1] + tx / tl * w];
      });
      const ring = [];
      let zNear;
      for (let i = 0; i < pts.length; i++) { if (onFace(pts[i][0], pts[i][1], o, zNear)) { zNear = o[2]; ring.push({ p: [o[0], o[1], o[2]], n: [o[3], o[4], o[5]], s: i / Math.max(1, pts.length - 1), f: pts[i] }); } }
      if (ring.length < 2) continue;
      lines++;
      const r = l.r;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[Math.max(0, i - 1)].p, b = ring[Math.min(ring.length - 1, i + 1)].p, N = ring[i].n;
        let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        let bx = N[1] * tz - N[2] * ty, by = N[2] * tx - N[0] * tz, bz = N[0] * ty - N[1] * tx; const bl = Math.hypot(bx, by, bz) || 1; bx /= bl; by /= bl; bz /= bl;
        const nx = ty * bz - tz * by, ny = tz * bx - tx * bz, nz = tx * by - ty * bx;
        const cx = ring[i].p[0] + N[0] * r * 0.5, cy = ring[i].p[1] + N[1] * r * 0.5, cz = ring[i].p[2] + N[2] * r * 0.5;
        const base = pos.length / 3;
        for (let k2 = 0; k2 < SIDES; k2++) {
          const an = k2 / SIDES * TAU, ca = Math.cos(an), sa = Math.sin(an);
          const ox = (ca * nx + sa * bx), oy = (ca * ny + sa * by), oz = (ca * nz + sa * bz);
          pos.push(cx, cy, cz); off.push(ox * r, oy * r, oz * r); nor.push(ox, oy, oz);
          aLine.push(l.place, ring[i].s, l.cls, l.id); aFace.push(ring[i].f[0], ring[i].f[1], 0, len); aPipe.push(l.a0, l.a1);
        }
        if (i > 0) for (let k2 = 0; k2 < SIDES; k2++) { const a2 = base - SIDES + k2, b2 = base - SIDES + (k2 + 1) % SIDES, c2 = base + k2, d2 = base + (k2 + 1) % SIDES; idx.push(a2, c2, b2, b2, c2, d2); }
      }
      const r0 = ring[0], r1 = ring[ring.length - 1];
      sphere([r0.p[0] + r0.n[0] * r * 0.5, r0.p[1] + r0.n[1] * r * 0.5, r0.p[2] + r0.n[2] * r * 0.5], r, l.place, 0, l.cls, l.id, r0.f[0], r0.f[1], 3, len, l);
      const rb = r * (l.place === BORDER ? 1.0 : 1.32);
      sphere([r1.p[0] + r1.n[0] * rb * 0.55, r1.p[1] + r1.n[1] * rb * 0.55, r1.p[2] + r1.n[2] * rb * 0.55], rb, l.place, 1, l.cls, l.id, r1.f[0], r1.f[1], 1, len, l);
    }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), off: new Float32Array(off), line: new Float32Array(aLine), face: new Float32Array(aFace), pipe: new Float32Array(aPipe), idx, lines, verts: pos.length / 3 };
  }

  // The sugar: a sphere pushed out to the skull's surface, its normals from the surface itself (the seam at the back).
  function skullArrays() {
    const NU = 150, NV = 110, pos = [], nor = [], idx = [], o = [0, 0, 0, 0, 0, 0];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const th = Math.PI * j / NV, ph = TAU * i / NU + Math.PI;
      alongDir(Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph), o);
      pos.push(o[0], o[1], o[2]); nor.push(o[3], o[4], o[5]);
    }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx };
  }
  // The heart nose's outline in the face map (its point up), t from 0 to TAU.
  function heartAt(t, k) { const hx = 16 * Math.pow(Math.sin(t), 3), hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return [hx * 0.0046 * k, 0.45 + (-hy - 2.5) * 0.0046 * k]; }
  // The foil: a fan over each socket and the heart nose, laid on the surface and filling the socket's bowl; its colour and where in the
  // face map each vertex is (for the crinkle's facets). No normals: three works them out.
  const C = {
    sugar: 0xf1e7d6, white: 0xfbf7ef, rose: 0xd23a75, mari: 0xe06d0c, turq: 0x179aa6, viol: 0x7a40c0, border: 0xb8285e,
    foilEye: 0xc21d6a, foilNose: 0x12808c, seqGold: 0xd9a846, seqRose: 0xe0407f, seqTurq: 0x1fb3bd,
    fold: 0xc85508, body: 0xe46a0a, tip: 0xf7b51c, leaf: 0x2f5a25, bud: 0x5c8a34,
    p0: 0xf08a12, p1: 0xf7b520, pEdge: 0xc85a08, runner: 0xf26a04, wax: 0xefe3c8, core: 0xfff3c4, flame: 0xffb340, rim: 0xf07a1a, wick: 0x2a1d14, glow: 0xffb45a,
    mon: 0xe8780e, black: 0x1a1410, spot: 0xf4f0e6, under: 0xd98a3a,
  };
  function foilArrays() {
    const pos = [], col = [], af = [], idx = [], o = [0, 0, 0, 0, 0, 0];
    const eye = lin(hex(C.foilEye)), nose = lin(hex(C.foilNose));
    const fan = (outline, cx, cy, depth, colr) => {
      const NR = 9, NS = outline.length, base = pos.length / 3;
      for (let j = 0; j <= NR; j++) for (let i = 0; i < NS; i++) {
        const f = j / NR, fx = cx + (outline[i][0] - cx) * f, fy = cy + (outline[i][1] - cy) * f;
        if (!onFace(fx, fy, o)) { o[3] = 0; o[4] = 0; o[5] = 1; }
        const lift = 0.003 + depth * 0.85 * (1 - f * f) * (1 - f * f);
        pos.push(o[0] + o[3] * lift, o[1] + o[4] * lift, o[2] + o[5] * lift); col.push(colr[0], colr[1], colr[2]); af.push(fx, fy);
      }
      for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const i2 = (i + 1) % NS, a = base + j * NS + i, b = base + j * NS + i2, c = a + NS, d = b + NS; idx.push(a, c, b, b, c, d); }
    };
    for (const sx of [-1, 1]) { const out = []; for (let i = 0; i < 56; i++) { const a = TAU * i / 56; out.push([sx * PROP.sockAt[0] + (PROP.sockR - 0.002) * Math.cos(a), PROP.sockAt[1] + (PROP.sockR - 0.002) * Math.sin(a)]); } fan(out, sx * PROP.sockAt[0], PROP.sockAt[1], PROP.sock, eye); }
    const ho = []; for (let i = 0; i < 56; i++) ho.push(heartAt(TAU * i / 56, 0.82));
    fan(ho, 0, 0.45, PROP.nose, nose);
    return { pos: new Float32Array(pos), col: new Float32Array(col), uv: new Float32Array(af), idx };
  }

  // ── Turns and matrices (plain arithmetic: three.js keeps a matrix by columns) ──
  // The shortest turn taking (0, 1, 0) to the unit (x, y, z), as a quaternion [x, y, z, w] into q.
  function qUp(q, x, y, z) {
    const w = 1 + y;
    if (w < 1e-6) { q[0] = 1; q[1] = 0; q[2] = 0; q[3] = 0; return q; }
    const l = Math.hypot(z, 0, -x, w);
    q[0] = z / l; q[1] = 0; q[2] = -x / l; q[3] = w / l;
    return q;
  }
  // A turn of `ang` about the unit axis (x, y, z).
  function qAxis(q, x, y, z, ang) { const s = Math.sin(ang / 2); q[0] = x * s; q[1] = y * s; q[2] = z * s; q[3] = Math.cos(ang / 2); return q; }
  // a times b (b first, then a), into out.
  function qMul(out, a, b) {
    const x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0];
    const z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2];
    out[0] = x; out[1] = y; out[2] = z; out[3] = w;
    return out;
  }
  // The turn of three.js's Euler (x, y, z) in the order YXZ.
  function qYXZ(q, x, y, z) {
    const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2);
    q[0] = s1 * c2 * c3 + c1 * s2 * s3; q[1] = c1 * s2 * c3 - s1 * c2 * s3; q[2] = c1 * c2 * s3 - s1 * s2 * c3; q[3] = c1 * c2 * c3 + s1 * s2 * s3;
    return q;
  }
  // A matrix (by columns, into out at o): turned by q, scaled by sx, sy, sz, moved to (px, py, pz).
  function compose(out, o, px, py, pz, q, sx, sy, sz) {
    const x = q[0], y = q[1], z = q[2], w = q[3], x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    out[o] = (1 - (yy + zz)) * sx; out[o + 1] = (xy + wz) * sx; out[o + 2] = (xz - wy) * sx; out[o + 3] = 0;
    out[o + 4] = (xy - wz) * sy; out[o + 5] = (1 - (xx + zz)) * sy; out[o + 6] = (yz + wx) * sy; out[o + 7] = 0;
    out[o + 8] = (xz + wy) * sz; out[o + 9] = (yz - wx) * sz; out[o + 10] = (1 - (xx + yy)) * sz; out[o + 11] = 0;
    out[o + 12] = px; out[o + 13] = py; out[o + 14] = pz; out[o + 15] = 1;
    return out;
  }
  // A matrix from three columns (X, Y, Z, each 3 long) scaled by sx, sy, sz, moved to (px, py, pz).
  function basisM(out, o, X, Y, Z, sx, sy, sz, px, py, pz) {
    out[o] = X[0] * sx; out[o + 1] = X[1] * sx; out[o + 2] = X[2] * sx; out[o + 3] = 0;
    out[o + 4] = Y[0] * sy; out[o + 5] = Y[1] * sy; out[o + 6] = Y[2] * sy; out[o + 7] = 0;
    out[o + 8] = Z[0] * sz; out[o + 9] = Z[1] * sz; out[o + 10] = Z[2] * sz; out[o + 11] = 0;
    out[o + 12] = px; out[o + 13] = py; out[o + 14] = pz; out[o + 15] = 1;
    return out;
  }
  // A point of the skull's own frame into the world, as a matrix the skull's group would carry (turned TURN about y).
  function skullM(out, o, m) {
    // world = turn(local); a local matrix m (by columns) turned: rows x and z of each column mixed
    for (let c = 0; c < 4; c++) { const x = m[o + 4 * c], z = m[o + 4 * c + 2]; out[o + 4 * c] = x * cT + z * sT; out[o + 4 * c + 2] = -x * sT + z * cT; out[o + 4 * c + 1] = m[o + 4 * c + 1]; out[o + 4 * c + 3] = m[o + 4 * c + 3]; }
    return out;
  }

  // ── The sequins, the crown's heads, the candles ─────────────────────────────
  const SEQ_MAX = 24;
  // The sequins pressed into the icing: the forehead flower's heart first (the only one kept on the small page), at the scroll ends, the
  // vine tips, round the eyes; each its place in the face map, its colour (gold, rose, turquoise), and its matrix in the skull's frame.
  const SEQUINS = (() => {
    const [kx, ky] = PROP.sockAt, sr = PROP.sockR, [chx, chy] = PROP.cheekAt, browY = ky + sr + 0.07;
    const spots = [[0, FH, 0]];
    for (const sx of [-1, 1]) {
      spots.push([sx * (chx + 0.02), chy - 0.05, 1], [sx * 0.44, browY - 0.03, 2], [sx * 0.205, 0.405, 0]);
      for (const a of [75, 15, -45, -135]) spots.push([sx * (kx + (sr + 0.052) * Math.cos(a * RAD)), ky + (sr + 0.052) * Math.sin(a * RAD), (a + 135) % 3]);
      spots.push([sx * 0.3, 0.62 + 0.67 * Math.sin(63 * RAD), 1], [sx * 0.262, 0.32, 2], [sx * 0.47, browY - 0.12, 0]);
    }
    spots.push([0, 0.15, 0], [-0.27, 0.175, 2], [0.27, 0.175, 1]);
    const o = [0, 0, 0, 0, 0, 0], q = [0, 0, 0, 1], q2 = [0, 0, 0, 1], cols = [C.seqGold, C.seqRose, C.seqTurq];
    const out = { n: 0, fy: new Float64Array(SEQ_MAX), m: new Float32Array(16 * SEQ_MAX), col: new Float32Array(3 * SEQ_MAX) };
    for (const [fx, fy, ci] of spots) {
      if (out.n >= SEQ_MAX || !onFace(fx, fy, o)) continue;
      qUp(q, o[3], o[4], o[5]); qAxis(q2, o[3], o[4], o[5], hash01(out.n, 9) * TAU); qMul(q, q2, q);
      const r = out.n === 0 ? 0.02 : 0.0155;
      compose(out.m, 16 * out.n, o[0] + o[3] * 0.016, o[1] + o[4] * 0.016, o[2] + o[5] * 0.016, q, r, r, r);
      const c = lin(hex(cols[ci % 3])); out.col.set(c, 3 * out.n);
      out.fy[out.n] = fy; out.n++;
    }
    return out;
  })();
  // The crown: heads on an arc over the dome along the surface's normal, the middle largest, ranked from the middle out (so Petal density
  // shows the middle three, seven or eleven); on the small page five, 1.3 times as large. Each head: its middle, its axis, its size and its
  // top, in the skull's frame, and its angle over the dome.
  const HEADS_AT = [[0, 19, -19, 37, -37, 54, -54, 68, -68, 80, -80], [0, 22, -22, 44, -44]];
  const HEADS_SIZE = [[0.34, 0.29, 0.29, 0.26, 0.26, 0.23, 0.23, 0.2, 0.2, 0.18, 0.18], [0.34, 0.29, 0.29, 0.25, 0.25].map((v) => v * 1.3)];
  const HEADS = [0, 1].map((small) => {
    const o = [0, 0, 0, 0, 0, 0], H = { n: HEADS_AT[small].length, ang: HEADS_AT[small].slice(), c: [], axis: [], size: [], top: [] };
    for (let i = 0; i < H.n; i++) {
      const a = H.ang[i] * RAD, sz = HEADS_SIZE[small][i], lift = small ? 0.28 : 0.3;
      alongDir(Math.sin(a), Math.cos(a), -0.14, o);
      const c = [o[0] + o[3] * sz * lift, o[1] + o[4] * sz * lift, o[2] + o[5] * sz * lift];
      const ax = [o[3], o[4] + 0.1, o[5] + 0.4], al = Math.hypot(ax[0], ax[1], ax[2]); ax[0] /= al; ax[1] /= al; ax[2] /= al;
      H.c.push(c); H.axis.push(ax); H.size.push(sz); H.top.push([c[0] + ax[0] * sz * 0.46, c[1] + ax[1] * sz * 0.46, c[2] + ax[2] * sz * 0.46]);
    }
    return H;
  });
  function heads(small) { return HEADS[small ? 1 : 0]; }
  // How many heads stand at a Petal density: three, seven or eleven (by straight lines between).
  function headsShown(d) { return pw([[0, 3], [50, 7], [100, 11]], d); }
  // The four candles: two tall behind the skull's shoulders, two short in front at the far sides (the small page keeps the tall two).
  const CANDLES = [
    { x: -0.72, z: -0.35, h: 1.05, r: 0.1 },
    { x: 0.74, z: -0.4, h: 0.85, r: 0.1 },
    { x: -1.08, z: 0.42, h: 0.3, r: 0.092 },
    { x: 1.12, z: 0.38, h: 0.3, r: 0.092 },
  ];
  const FLAME_H = 0.115, FLAME_SMALL = 1.35;   // a flame's size, and on the small page this much more
  const CANDLE_I = 0.3;                     // a flame's light at rest (its practical point light)
  const WICK = 0.952;                       // a candle's wick stands at this share of its height (the top of its dish)

  // ── The ear (Summer's, as Valentine's) ──────────────────────────────────────
  const STEP = 1 / 60, STEPS_MAX = 6;       // the skull's step, in seconds, and the most taken in one frame
  const SEED = 20261102;                    // what the skull is made from
  const NORM = [0.25, 0.25, 0.02, 0.08];    // how fast a band's average and spread follow it, a second; the least spread (as a square); the level below which the ear learns nothing
  const EAR0 = [0.3, 0.01, 0.2];            // a band's average and spread, and the shape's size, as the ear starts
  const SHAPE = [0.5, 0.12, 0.55, -1, 1.3]; // the shape: how fast its size is learnt, a second; the least size; how far a row stands out at one size; the least and most a row is
  const TONE = [1.0, 0.1];                  // the voice's colour: its share in a row, and the least mean average it is taken against
  const GATE = [0.15, 8, 12];               // the shape shows while the level is over this: coming in, and going, at so many a second
  const VOICE_RATE = [3, 0.6];              // the voice's colour shows while it talks: coming in, and going, a second
  // Talk is held through a gap of this long, then let go at this rate a second.
  const TALK = [0.8, 5];
  const ROW_RATE = [9, 3.5];                // how fast a row follows what it is asked, up and down, a second
  const SEA_RATE = [2.2, 0.6], LIFT_RATE = [14, 3];   // how fast the level and the syllables are followed, up and down, a second
  const LOOK_RATE = 6;                      // how fast Pattern intensity and Candle flicker are followed, a second
  const DRIFT_RATE = 0.3;                   // how fast the camera's drift follows Camera drift moved, a second (slowly, so the camera never lurches)
  const GROW_RATE = 4;                      // how fast heads and petals grow in or out as Petal density moves, a second
  const FLOOR_RATE = [3, 0.05], TREBLE = 14, SPARKLE_RATE = [10, 3];   // Summer's sibilants: the treble's floor followed up and down, how far over it counts, the sparkle followed
  // How clearly the sound is a voice (the kit's clearOf, followed up and down a second), and at what clearness it counts not at all, and
  // in full.
  const CLEAR_RATE = [1.2, 0.6], EVEN = [0.25, 0.6];
  const PITCH_RATE = 0.8, PITCH_ONSET = 0.1;   // the pitch, followed at this rate a second (the first 0.1 s of it weighed together first)
  const PITCH_REST = [3, 0.5];              // after this long with no pitch, the pitch eases to the middle at this rate a second
  // The pitch is read above what sounds under the voice (Valentine's pitchAbove): each of the 12 lowest log bands taken back to its power,
  // less its floor taken HEAR[1] dB over (the floor down at once to a quieter look and up HEAR[0] of the 255 a second, but not under a voice
  // that is read: FLOOR_HOLD), weighed as what is left to the power HEAR[2]; a look read only if its loudest band so taken comes within
  // HEAR[3] of the loudest of late (which comes down HEAR[4] a second); the weight's middle HEAR[5] bands up a pitch of 0, HEAR[6] more 1.
  const HEAR = [16, 6, 3, 40, 16, 2.56, 6.94], HEAR_LEAST = 0.02, BYTE_DB = 70 / 255;
  const FLOOR_HOLD = [20, 0.5];
  // The icing's temperature: with s = smoothstep(TEMP[0], TEMP[1], pitch), a wet warm line takes TEMP[2] + TEMP[3] x (1 - s) of its full
  // colour, a cool one TEMP[2] + TEMP[3] x s; music's lines all TEMP[4]. The dry lines lean by TEMP[5] (at Pattern intensity 50).
  const TEMP = [0.3, 0.85, 0.25, 0.75, 0.8, 0.1];
  // Lunar's share rule (the share of the 16 places voiced: this, more for the level and the syllables, at most this; at Pattern intensity
  // 100 this much larger, at most this) and Valentine's score and tiredness.
  const SHARE = [0.03, 0.45, 0.2, 0.75, 1.3, 0.85];
  const SCORE = [0.1, 0.28, 0.2, 0.22, 0.12];   // a place's own mark, the slow wander (shared by a motif's two halves) and how fast, a voiced place's hold, the least edge
  const EDGE = [0.7, 5 * SCORE[4]];
  const TIRE = [0.15, 0.06, 0.6];           // a place tires at this rate a second while voiced and rests at this, its tiredness weighed this much
  // The piping: the decorator's hand pipes a place's lines one after another, the whole place in (1 + PIPE) x (FRONT[0] - FRONT[1] x the
  // level) s (1.92 s in quiet talk, 0.64 s when loud); no point of a line passed by a front more often than once each FRONT[2] s; let go,
  // the place dries back along the same way over DRY s.
  const FRONT = [1.2, 0.8, 0.6], PIPE = 0.6, DRY = 2.5;
  const BEAD = [0.3, 0.12, 0.18];           // a syllable's bead: 1.3 times the line, swelling over 0.12 s, then settling to 1.18
  const TIP = 0.45;                         // the nozzle's bead at a travelling front's tip, raised this much of the line (with the wetness and the freshest gloss under it, about 1.7 times the dry line as drawn)
  const IDLE_WAVE = [8, 0.45, 0.14, 0.4, 0.75]; // with the mic off and Idle animation on: a wave every 8 s, climbing for this share of it; its band's half-height and its wake, in the face map; the other temperature's share of its colour (the leading one's is the most Pattern intensity allows, as the welcome's)
  const IDLE_EASE = 4;                      // the wave's strength moves at most this much a second (the mic switched on or off)
  const SHEEN = [4, 2, 1.2, 0.55];          // in silence a short line takes a passing sheen every 4 to 6 s, travelling for 1.2 s, this strong

  // ── The petals ──────────────────────────────────────────────────────────────
  const BED = { a: 1.3, b: 0.8, a100: 1.5, b100: 0.9, h: 0.085 };   // the bed's half-length and half-depth at Petal density 50 and 100, and its height
  const POOL = 4300, BED_MAX = 3500;        // petals in all (bed, drift, path, falling), and at most in the bed
  const SHOWN = [[0, 150], [50, 1800], [60, 2100], [100, 3500]];   // bed petals shown by Petal density (a third on the small page)
  const DRIFT_CAP = [[0, 0], [50, 300], [60, 360], [100, 700]];    // the drift at the foot, at most
  const PATH_N = [[0, 24], [50, 120], [100, 260]];                 // the path's petals (half on the small page)
  const SHED = [[0, 0], [50, 1], [100, 1.8]];                     // how readily the crown sheds: in silence 0.25 of this a second, 5 of it when loud
  const PETAL = { len: 0.058, smallK: 1.8, pathK: 1.2 };          // a petal's length; on the small page this much more; in the path this much more
  const PATH = [[-0.84, 0.7], [-0.44, 0.82], [-0.08, 0.53]];      // the path's curve, from the bed's front-left rim to the skull's foot (mirrored from the right)
  const PATH_W = 0.12;
  const HOP = [0.12, 0.36];                 // a path petal hops into its slot in this long, and back home in this long
  const SINK = [120, 4];                    // a drift petal sinks into the bed after this long, over this long
  const DRIFT_G = { nx: 30, nz: 20, x0: -1.6, z0: -1.0, cell: 0.107, rise: 0.0032, small: 2.4, most: 0.05 };   // the drift's heights, on a grid: each petal resting in a cell raises it this much (this many times as much on the small page), to this at the most
  const GRID = { cell: 0.15, max: 4096 };   // the bed's petals, filed by place once as the bed is laid (for the path's search)
  // The draught: a front along the bed from its front-left rim (mirrored on the visits from the right), at u along DRAUGHT_DIR from
  // DRAUGHT_O: at the bed's front-left rim (u 0.2) as it comes in, reaching the skull's foot (u 1.13) at 0.5 s at a steady pace, then on
  // across the bed to the far candles at 11.6 a second.
  const DRAUGHT_DIR = [0.944, -0.33], DRAUGHT_O = [-1.3, 0.6];
  function draughtU(x, z, m) { return (m * x - DRAUGHT_O[0]) * DRAUGHT_DIR[0] + (z - DRAUGHT_O[1]) * DRAUGHT_DIR[1]; }
  function frontU(t) { return t < 0 ? -1 : t < 0.5 ? 0.2 + 1.86 * t : 1.13 + 11.6 * (t - 0.5); }

  // ── The candles ─────────────────────────────────────────────────────────────
  const SPRING = [TAU * 1.5, 0.35];         // a flame's lean: a damped spring at 1.5 Hz, damping ratio 0.35
  const PUFF = [6.2, 1.2];                  // a syllable's puff at Candle flicker 50 (radians a second, away and out), and across, at random
  const LEAN_MOST = 40 * RAD;               // a flame never leans further than this
  const HEIGHT = [0.9, 1.1, 1.4, 1.6];      // a flame's height in silence; when loud at Candle flicker 0, 50 and 100
  const LIGHT = [0.035, 0.55, 0.025, 1.37]; // a flame's light swings this much at 0.55 Hz and this at 1.37 Hz: never the voice's, within 8% of rest, slower than 2 Hz
  const DIP = [0.4, 0.15, 0.6];             // the draught dims a flame to 1 - 0.4 over 0.15 s and it recovers over 0.6 s
  const SWELL_L = [0.25, 0.08];             // the welcome's swell raises the light 25% at its peak, held at 8% through the visit
  const WISPS = 8, WISP = [90, 0.62, 2.5, 1];  // at Candle flicker over 90 a lean past 0.62 (35.5 degrees) leaves a wisp of smoke, at most one each 2.5 s a flame, living 1 s

  // ── The monarch and the visit ───────────────────────────────────────────────
  const MON = [1.3, 3.2];                   // the monarch's size on the 1920 page, and on the small one
  const MIC_REARM = 0.4;                    // a peak is heard only once the mic has been on this long since it last came on (kept for each machine: heedMachine)
  const NONE = 0, DRAUGHT = 1, BIRTH = 2, FLIGHT = 3, WELCOME = 4, HOLD = 5, CLEARING = 6;
  const STAGE_NAMES = ['none', 'draught', 'birth', 'flight', 'welcome', 'hold', 'clearing'];
  // The visit's times, from the knock: the icing matte by MATTE; the path laid from PATH0 to PATH1; the monarch born from BIRTH0 to BIRTH1,
  // flying to FLY1, alighted by LAND1; the welcome's front from WEL0 to WEL1 (the flames' swell peaking at SWELL); the hold to HOLD1 (2 s,
  // the owner's ruling), the fans from VISIT0; the leave-taking from VISIT1 to LEAVE1; the clearing from CLEAR0 to CLEAR1; the voice eased
  // back in from ANSWER0, answered fully by ANSWER1.
  const T = { MATTE: 0.4, PATH0: 0.05, PATH1: 0.8, BIRTH0: 0.7, BIRTH1: 1.2, FLY1: 2.4, LAND1: 2.7, WEL0: 2.7, WEL1: 3.9, SWELL: 2.9, VISIT0: 3.9, HOLD1: 5.9,
    VISIT1: 6.2, LEAVE1: 7.4, CLEAR0: 5.9, CLEAR1: 8.4, ANSWER0: 8.4, ANSWER1: 8.9, FAN: 0.8 };
  const REST = 10;
  const ACCENT = [1.5, 6];                  // an accent at most once each this long, and at most this many for a set piece and its rest
  const BACK = 3;                           // after a visit the voice comes back one place first, then the rest over this long
  const BIRTH_V = [0.62, 0.35];             // the two petals at their birth: held open as a V this wide (flap, radians), the body pitched up this much
  // The flight's keyframes [time, x, y, z] (x mirrored on the visits from the right), and the leave-taking's, from the landing.
  const FLY = [[1.2, -0.80, 0.13, 0.70], [1.42, -0.63, 0.24, 0.68], [1.62, -0.68, 0.6, 0.36], [1.8, -0.69, 1.12, 0.06], [1.98, -0.42, 1.55, 0.14], [2.12, -0.02, 1.72, 0.2], [2.26, 0.3, 1.66, 0.06], [2.36, 0.2, 1.62, -0.12]];
  const LEAVE = [[6.2, 0, 0, 0], [6.5, 0.25, 0.04, 0.08], [6.8, 0.7, 0.09, 0.12], [7.1, 1.2, 0.13, 0.15], [7.4, 1.7, 0.16, 0.18]];
  // From a flower left of the crown's middle the way to the upper right would cross the dome and the crown, so the monarch comes forward
  // (toward the viewer) as it lifts off and crosses in front of them a little later, and from a low flower rises more as well. Its share
  // is how far the perch is left of `from` (all of it `span` further left); at each of LEAVE's keyframes its way is held back by dx,
  // brought forward by fwd (on the small page `small` of that) and raised by up (as far as the perch is under `low`, all of it `lowSpan`
  // under).
  const LEAVE_LEFT = { from: 0.05, span: 0.35, low: 1.3, lowSpan: 0.4, dx: [0, -0.2, -0.25, -0.2, -0.1], fwd: [0, 0.45, 0.7, 0.8, 0.85], up: [0, 0.1, 0.15, 0.18, 0.2], small: 0.6 };
  const LAND_PITCH = [0.9, 1.1];            // landed: the body's pitch on the 1920 page, and on the small one (its wings held up over the backdrop there)
  const TURN_MOST = 0.12;                   // the monarch turns at most this far in a step (7.2 radians a second)
  const LAND_LIFT = [0.012, 0.02];          // and how far above the head's top it perches (times its size)
  const LOOP_LOW = [1.25, 0.25];             // on the small page the flight's loop over the crown is kept low: what is over this height is squeezed to this share of it
  const EDGE_FADE = [0.85, 0.9];            // the monarch fades out as a wing's tip comes this far toward the canvas's edge (1 at the edge; the canvas's own fade starts at 0.91), gone by the second

  // ── The skull's state ───────────────────────────────────────────────────────
  // Everything that changes, in typed arrays made once: the ear, the looks, the sixteen places and their fronts, the cascades, the flames,
  // the smoke, the sequins' glints, the heads, the petals (one pool), the drift, the path, the monarch and the set piece.
  function createSkull(seed) {
    const sk = {
      seed, rand: 0, clock: 0, left: 0, n: 0, small: 0, laid: 0, aspect: ASPECTS[0],
      // the ear
      avg: new Float64Array(VOICES), spread: new Float64Array(VOICES), size: 0, gate: 0, voice: 0, talk: 0, hush: 0, tone: new Float64Array(VOICES), rows: new Float64Array(VOICES), z: new Float64Array(VOICES),
      sea: 0, lift: 0, trebleFloor: 0, sparkle: 0, pitch: 0.5, pitchFor: 0, sinceVoice: 99, clear: 0, voiceK: 0, leanK: 0, music: 0, kick: 0,
      floor: new Float64Array(12), excess: new Float64Array(12), loudest: 0, floorFor: 0,
      // the looks
      density: 60, densityK: 60, pattern: 50, flicker: 50, drift: 1, sens: 50,
      // the temperature
      sp: 0.5, warmW: 0.8, coolW: 0.8, restWarm: 0.45, restCool: 0.45, lean: 0, wetMax: 1,
      // the places: each one's want, whether its front runs, tiredness, score and mark; its front (g1), the dry front (d), the wet stretch's
      // end (e), a fresh gloss (g2), all in its own progress (0 to 1 over its lines piped in turn); when its front last started and its gloss
      // last ran, whether it dries; its two beads (where, how large, when, which next)
      want: new Float64Array(PLACES), on: new Uint8Array(PLACES), tired: new Float64Array(PLACES), score: new Float64Array(PLACES), mark: new Float64Array(PLACES + 1),
      g1: new Float64Array(PLACES), d: new Float64Array(PLACES), e: new Float64Array(PLACES), g2: new Float64Array(PLACES),
      startAt: new Float64Array(PLACES), sheenAt: new Float64Array(PLACES), drying: new Uint8Array(PLACES),
      bs: new Float64Array(2 * PLACES), bk: new Float64Array(2 * PLACES), bt: new Float64Array(2 * PLACES), bslot: new Uint8Array(PLACES),
      share: 0, voiced: 0, side: 0, back: 1, answer: 1, matte: 0,
      // two cascades (music's mirrored fronts and an accent's): from the forehead flower down to `low`, on a side (0 both)
      cY: new Float64Array(2), cK: new Float64Array(2), cSide: new Float64Array(2), cLow: new Float64Array(2), cAt: new Float64Array(2), cDur: new Float64Array(2), cAmt: new Float64Array(2), cNext: 0, cascAt: -9,
      // the idle wave and the passing sheen
      idleY: -1, idleK: 0, idleWarm: 0, sheenLine: -1, sheenS: 0, sheenK: 0, sheenNext: SHEEN[0], sheenStart: -9,
      // the flames: lean (x, z) and how fast, height, shiver, dim, the draught's bow, the light; the smoke
      fAx: new Float64Array(4), fAz: new Float64Array(4), fVx: new Float64Array(4), fVz: new Float64Array(4), fH: new Float64Array(4), fShiver: new Float64Array(4), fDim: new Float64Array(4),
      fBowAt: new Float64Array(4), fBowSmall: new Uint8Array(4), fLight: new Float64Array(4), fWispAt: new Float64Array(4), beats: 0, wisps: 0, leanMost: 0,
      wAt: new Float64Array(WISPS), wX: new Float64Array(WISPS), wY: new Float64Array(WISPS), wZ: new Float64Array(WISPS), wNext: 0,
      // the sequins' glints, the heads' growth
      gAt: new Float64Array(SEQ_MAX), gLast: new Float64Array(SEQ_MAX), gPassed: new Uint8Array(SEQ_MAX), glints: 0, hGrow: new Float64Array(11),
      // the petals: state (0 none, 1 bed, 2 falling, 3 drift, 4 path, 5 sinking), the bed's rank, growth, colour and edge; home pose; pose;
      // velocity and spin; the time a state began, born, how visible, its path slot, where it starts a hop from (pool petals), its hops
      pSt: new Uint8Array(POOL), pRank: new Float64Array(POOL), pGrow: new Float64Array(POOL), pHue: new Float64Array(POOL), pEdge: new Float64Array(POOL),
      pHx: new Float64Array(POOL), pHy: new Float64Array(POOL), pHz: new Float64Array(POOL), pHq: new Float64Array(4 * POOL), pHu: new Float64Array(POOL),
      pX: new Float64Array(POOL), pY: new Float64Array(POOL), pZ: new Float64Array(POOL), pQ: new Float64Array(4 * POOL),
      pVx: new Float64Array(POOL), pVy: new Float64Array(POOL), pVz: new Float64Array(POOL), pWx: new Float64Array(POOL), pWy: new Float64Array(POOL), pWz: new Float64Array(POOL),
      pT: new Float64Array(POOL), pBorn: new Float64Array(POOL), pVis: new Float64Array(POOL), pSlot: new Int32Array(POOL),
      pHopAt: new Float64Array(POOL), pBackAt: new Float64Array(POOL),
      beds: 0, shownBed: 0, falling: 0, drifted: 0, dropped: 0, sheds: 0, handfuls: 0, shedAcc: 0, handAt: -9, bedK: -1, top: 0,
      // the drift's ground: each cell's height, from how many drift petals rest in it (and the cell each rests in, -1 none, and how many of
      // its cell's petals lie under it)
      dH: new Float64Array(DRIFT_G.nx * DRIFT_G.nz), dN: new Int32Array(DRIFT_G.nx * DRIFT_G.nz), pCell: new Int32Array(POOL), pUnder: new Int32Array(POOL),
      // the bed's petals filed by place (made once with the bed), and the path's search through them
      gHead: new Int32Array(GRID.max), gNext: new Int32Array(POOL), gW: 1, gH: 1, gX0: 0, gZ0: 0, used: new Uint8Array(POOL),
      slN: 0, slX: new Float64Array(300), slY: new Float64Array(300), slZ: new Float64Array(300), slYaw: new Float64Array(300), slT: new Float64Array(300), slPetal: new Int32Array(300), slK: 0, slDone: 1, pathFromBed: 0, pathLaid: 0,
      // the monarch
      mMorph: 0, mFlap: 1.4, mAlpha: 0, mFade: 1, mAt: new Float64Array(3), mYaw: 0, mPitch: 0, mPhase: 0, monSrc: new Int32Array(2), liftAt: -9,
      // the set piece
      stage: NONE, thumpAt: -Infinity, restUntil: -Infinity, mirror: 1, visits: 0, thumps: 0, accents: 0, accentsNow: 0, accentsHeld: 0, lastAccent: -Infinity,
      welY: 2, clearY: -1, welK: 0, welRun: 0, headPick: 0, dried: 0, cleared: 0, restarts: 0, resumes: 0,
    };
    lay(sk);
    return sk;
  }
  // The skull's own generator: 0 to 1, its state kept as a number in the skull.
  function rand(sk) {
    sk.rand = (sk.rand + 0x6D2B79F5) >>> 0; let t = sk.rand;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  // A value followed toward a target at up or down a second, one step.
  function follow(cur, target, up, down) {
    return cur + (target - cur) * (1 - Math.exp(-(target > cur ? up : down) * STEP));
  }
  // A look eased toward its setting, one step: put on it once within a ten-thousandth.
  const toward = (cur, want, k) => (Math.abs(cur + (want - cur) * k - want) < 1e-4 ? want : cur + (want - cur) * k);
  // The skull laid again whole, as it was made (for the page it was last laid out for).
  function lay(sk) {
    for (const key of Object.keys(sk)) if (ArrayBuffer.isView(sk[key])) sk[key].fill(0);   // every array as made, then what does not start at 0
    sk.rand = (sk.seed * 2654435761) >>> 0; sk.clock = 0; sk.left = 0; sk.n = 0; sk.top = 0; sk.aspect = ASPECTS[0];
    sk.avg.fill(EAR0[0]); sk.spread.fill(EAR0[1]); sk.size = EAR0[2]; sk.gate = 0; sk.voice = 0; sk.talk = 0; sk.hush = 0; sk.tone.fill(0); sk.rows.fill(0); sk.z.fill(0);
    sk.sea = 0; sk.lift = 0; sk.trebleFloor = 0; sk.sparkle = 0; sk.pitch = 0.5; sk.pitchFor = 0; sk.sinceVoice = 99; sk.clear = 0; sk.voiceK = 0; sk.leanK = 0; sk.music = 0; sk.kick = 0;
    sk.floor.fill(-1); sk.excess.fill(0); sk.loudest = 0; sk.floorFor = 0;
    sk.density = 60; sk.densityK = 60; sk.pattern = 50; sk.flicker = 50; sk.drift = 1; sk.sens = 50;
    sk.sp = 0.5; sk.warmW = 0.8; sk.coolW = 0.8; sk.restWarm = 0.45; sk.restCool = 0.45; sk.lean = 0; sk.wetMax = 1;
    for (const a of [sk.want, sk.on, sk.tired, sk.score, sk.g1, sk.d, sk.e, sk.g2, sk.drying, sk.bs, sk.bk, sk.bslot]) a.fill(0);
    sk.startAt.fill(-9); sk.sheenAt.fill(-9); sk.bt.fill(-9);
    for (let p = 0; p <= PLACES; p++) sk.mark[p] = 2 * hash01(p, sk.seed) - 1;
    sk.share = 0; sk.voiced = 0; sk.side = 0; sk.back = 1; sk.answer = 1; sk.matte = 0;
    for (const a of [sk.cK, sk.cSide, sk.cLow, sk.cAmt]) a.fill(0);
    sk.cY.fill(2); sk.cAt.fill(-9); sk.cDur.fill(0.9); sk.cNext = 0; sk.cascAt = -9;
    sk.idleY = -1; sk.idleK = 0; sk.idleWarm = 0; sk.sheenLine = -1; sk.sheenS = 0; sk.sheenK = 0; sk.sheenNext = SHEEN[0]; sk.sheenStart = -9;
    for (const a of [sk.fAx, sk.fAz, sk.fVx, sk.fVz, sk.fShiver, sk.fBowSmall]) a.fill(0);
    sk.fH.fill(HEIGHT[0]); sk.fDim.fill(1); sk.fLight.fill(1); sk.fBowAt.fill(-9); sk.fWispAt.fill(-9); sk.beats = 0; sk.wisps = 0; sk.leanMost = 0;
    sk.wAt.fill(-9); sk.wX.fill(0); sk.wY.fill(0); sk.wZ.fill(0); sk.wNext = 0;
    sk.gAt.fill(-9); sk.gLast.fill(-9); sk.gPassed.fill(0); sk.glints = 0; sk.hGrow.fill(0);
    sk.dH.fill(0); sk.dN.fill(0); sk.pCell.fill(-1);
    sk.slN = 0; sk.slK = 0; sk.slDone = 1; sk.pathFromBed = 0; sk.pathLaid = 0; sk.slPetal.fill(-1);
    sk.mMorph = 0; sk.mFlap = 1.4; sk.mAlpha = 0; sk.mFade = 1; sk.mAt.fill(0); sk.mYaw = 0; sk.mPitch = 0; sk.mPhase = 0; sk.monSrc.fill(-1); sk.liftAt = -9;
    sk.stage = NONE; sk.thumpAt = -Infinity; sk.restUntil = -Infinity; sk.mirror = 1; sk.visits = 0; sk.thumps = 0; sk.accents = 0; sk.accentsNow = 0; sk.accentsHeld = 0; sk.lastAccent = -Infinity;
    sk.welY = 2; sk.clearY = -1; sk.welK = 0; sk.welRun = 0; sk.headPick = 0; sk.dried = 0; sk.cleared = 0; sk.restarts = 0; sk.resumes = 0;
    sk.sheds = 0; sk.handfuls = 0; sk.shedAcc = 0; sk.handAt = -9; sk.falling = 0; sk.drifted = 0; sk.dropped = 0; sk.bedK = -1;
    sk.laid = 0; sk.shownBed = 0;
    layBed(sk);
    layOut(sk, sk.small);
  }
  // The skull for a page (the small one if `small`): what depends on it starts again (the passing sheen, the path), the rest is kept.
  function layOut(sk, small) {
    sk.small = small ? 1 : 0; sk.laid++;
    sk.sheenLine = -1; sk.sheenK = 0;
  }
  function fit(sk, small) {
    if ((small ? 1 : 0) !== sk.small) layOut(sk, small);
  }

  // ── The bed ─────────────────────────────────────────────────────────────────
  // How high the bed is at (x, z), for the Petal density it is grown to: a low mound, thinner round the skull's foot.
  function bedH(sk, x, z) {
    const k = clamp((sk.densityK - 50) / 50, 0, 1), a = BED.a + (BED.a100 - BED.a) * k, b = BED.b + (BED.b100 - BED.b) * k;
    const rho = (x / a) ** 2 + (z / b) ** 2;
    if (rho >= 1) return 0;
    let h = BED.h * Math.pow(1 - rho, 0.6);
    const ds = Math.hypot(x / 0.62, z / 0.58);
    if (ds < 1.25) h *= 0.5 + 0.5 * sstep(0.85, 1.25, ds);
    return h;
  }
  // The drift's cell at (x, z), or -1 off its grid.
  function driftCell(x, z) {
    const gx = Math.floor((x - DRIFT_G.x0) / DRIFT_G.cell), gz = Math.floor((z - DRIFT_G.z0) / DRIFT_G.cell);
    return gx >= 0 && gz >= 0 && gx < DRIFT_G.nx && gz < DRIFT_G.nz ? gz * DRIFT_G.nx + gx : -1;
  }
  function groundAt(sk, x, z) {
    const c = driftCell(x, z);
    return bedH(sk, x, z) + 0.006 + (c >= 0 ? sk.dH[c] : 0);
  }
  // The drift's ground is what lies on it: a petal coming to rest in the drift raises its cell, DRIFT_G.rise (on the small page DRIFT_G.small
  // times that) for each petal resting there, DRIFT_G.most at the most; one sinking or taken away lowers it again, and each petal of the
  // cell that came to rest on it (after it) comes down as far as the ground under it has, so none is left lying on nothing.
  const driftUp = (sk, n) => Math.min(DRIFT_G.most, n * DRIFT_G.rise * (sk.small ? DRIFT_G.small : 1));
  function driftRest(sk, i) {
    const c = driftCell(sk.pX[i], sk.pZ[i]);
    sk.pCell[i] = c;
    if (c >= 0) { sk.pUnder[i] = sk.dN[c]; sk.dN[c]++; sk.dH[c] = driftUp(sk, sk.dN[c]); }
  }
  function driftLeave(sk, i) {
    const c = sk.pCell[i];
    sk.pCell[i] = -1;
    if (c < 0 || sk.dN[c] <= 0) return;
    sk.dN[c]--; sk.dH[c] = driftUp(sk, sk.dN[c]);
    const under = sk.pUnder[i];
    for (let j = sk.beds; j < POOL; j++) {
      if (sk.pCell[j] !== c || sk.pSt[j] !== 3 || sk.pUnder[j] <= under) continue;
      sk.pY[j] -= driftUp(sk, sk.pUnder[j]) - driftUp(sk, sk.pUnder[j] - 1); sk.pUnder[j]--;
    }
  }
  // Under the skull (its section just above the bed, turned), so the petals reach right up to the sugar but not into it.
  function insideFoot(x, z, m) {
    const lx = x * cT - z * sT, lz = x * sT + z * cT;
    return fSk(lx, 0.035, lz) < m;
  }
  function quatSet(arr, i, x, y, z, w) { const l = Math.hypot(x, y, z, w) || 1; arr[4 * i] = x / l; arr[4 * i + 1] = y / l; arr[4 * i + 2] = z / l; arr[4 * i + 3] = w / l; }
  // A yaw about y, then a small tilt about x and z.
  function quatYawTilt(arr, i, yaw, tx, tz) {
    const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cx = Math.cos(tx / 2), sx = Math.sin(tx / 2), cz = Math.cos(tz / 2), sz = Math.sin(tz / 2);
    const ax = cy * sx, ay = sy * cx, az = -sy * sx, aw = cy * cx;
    quatSet(arr, i, ax * cz + ay * sz, ay * cz - ax * sz, aw * sz + az * cz, aw * cz - az * sz);
  }
  // The bed: up to BED_MAX loose ligules in an oval mound, thinner to the rim so it has no edge, ranked so that the fewest hug the skull's
  // base and the candles' feet; then filed by place on a grid of GRID.cell for the path's search (once: the bed's petals never move home).
  function layBed(sk) {
    let n = 0, tries = 0;
    while (n < BED_MAX && tries < 60000) {
      tries++;
      const x = (rand(sk) * 2 - 1) * BED.a100, z = (rand(sk) * 2 - 1) * BED.b100;
      const rho = (x / BED.a100) ** 2 + (z / BED.b100) ** 2;
      if (rho > 1 || insideFoot(x, z, 0.004)) continue;
      if (rand(sk) > 1 - sstep(0.35, 1.0, rho) * 0.85) continue;
      let dA = Math.hypot(x, z) - 0.5;
      for (const c of CANDLES) dA = Math.min(dA, Math.hypot(x - c.x, z - c.z) - c.r);
      sk.pRank[n] = 0.6 * Math.max(0, dA) / 0.9 + 0.4 * rand(sk) + 0.25 * Math.max(0, rho - 0.55);
      sk.pHx[n] = x; sk.pHz[n] = z; sk.pHu[n] = rand(sk);
      sk.pHue[n] = rand(sk); sk.pEdge[n] = 0.4 + 0.6 * rand(sk);
      quatYawTilt(sk.pHq, n, rand(sk) * TAU, (rand(sk) - 0.5) * 0.7, (rand(sk) - 0.5) * 0.7);
      n++;
    }
    sk.beds = n;
    for (let i = 0; i < POOL; i++) { sk.pSt[i] = i < n ? 1 : 0; sk.pGrow[i] = 0; sk.pVis[i] = 1; sk.pSlot[i] = -1; sk.pHopAt[i] = 0; sk.pBackAt[i] = 0; sk.pBorn[i] = 0; sk.pT[i] = 0; }
    for (let i = n; i < POOL; i++) { sk.pHue[i] = rand(sk); sk.pEdge[i] = 0.4 + 0.6 * rand(sk); sk.pRank[i] = 9; }
    settleBed(sk);
    for (let i = 0; i < n; i++) { sk.pX[i] = sk.pHx[i]; sk.pY[i] = sk.pHy[i]; sk.pZ[i] = sk.pHz[i]; for (let k = 0; k < 4; k++) sk.pQ[4 * i + k] = sk.pHq[4 * i + k]; }
    // the grid
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = sk.pHx[i], z = sk.pHz[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    let gw = Math.max(1, Math.floor((x1 - x0) / GRID.cell) + 1), gh = Math.max(1, Math.floor((z1 - z0) / GRID.cell) + 1);
    if (!(gw * gh <= GRID.max)) { gw = 1; gh = 1; }
    sk.gW = gw; sk.gH = gh; sk.gX0 = x0; sk.gZ0 = z0;
    sk.gHead.fill(-1);
    for (let i = n - 1; i >= 0; i--) { const c = Math.min(gw - 1, Math.floor((sk.pHx[i] - x0) / GRID.cell)) + gw * Math.min(gh - 1, Math.floor((sk.pHz[i] - z0) / GRID.cell)); sk.gNext[i] = sk.gHead[c]; sk.gHead[c] = i; }
  }
  // The bed petals' heights for the bed's present size.
  function settleBed(sk) {
    for (let i = 0; i < sk.beds; i++) { const h = bedH(sk, sk.pHx[i], sk.pHz[i]); sk.pHy[i] = h * (0.55 + 0.45 * sk.pHu[i]) + 0.004; if (sk.pSt[i] === 1) sk.pY[i] = sk.pHy[i]; }
    sk.bedK = sk.densityK;
  }
  // A free petal of the pool past the bed's (or, with none free, the oldest of the drift, sunk at once).
  function freePetal(sk) {
    for (let i = sk.beds; i < POOL; i++) if (sk.pSt[i] === 0) return i;
    let old = -1, at = Infinity;
    for (let i = sk.beds; i < POOL; i++) if (sk.pSt[i] === 3 && sk.pBorn[i] < at) { at = sk.pBorn[i]; old = i; }
    if (old >= 0) { sk.pSt[old] = 0; sk.dropped++; driftLeave(sk, old); return old; }
    return -1;
  }

  // ── The ear ─────────────────────────────────────────────────────────────────
  // One step of the voice's pitch and how clearly it is a voice: the pitch (pitchAbove's) followed while there is one (its first 0.1 s
  // weighed together), held through pauses and eased to the middle after PITCH_REST[0] s with none; the kit's clearOf followed while the
  // kit hears enough to tell a pitch; with the mic off, the voice stops counting. leanK: how much the dry icing leans with the pitch.
  function voiceStep(sk, how) {
    if (how.mic && how.pitch >= 0) {
      if (sk.pitchFor < PITCH_ONSET - 1e-9) { sk.pitch = (sk.pitch * sk.pitchFor + how.pitch * STEP) / (sk.pitchFor + STEP); sk.pitchFor += STEP; }
      else sk.pitch = follow(sk.pitch, how.pitch, PITCH_RATE, PITCH_RATE);
      sk.sinceVoice = 0;
    } else sk.sinceVoice += STEP;
    if (sk.sinceVoice > PITCH_REST[0]) { sk.pitch = follow(sk.pitch, 0.5, PITCH_REST[1], PITCH_REST[1]); if (sk.pitchFor > 0 && Math.abs(sk.pitch - 0.5) < 1e-4) { sk.pitch = 0.5; sk.pitchFor = 0; } }
    if (how.mic && (how.told === undefined ? how.pitch >= 0 : how.told)) sk.clear = follow(sk.clear, how.clear, CLEAR_RATE[0], CLEAR_RATE[1]);
    else if (!how.mic) sk.clear = settle(follow(sk.clear, 0, CLEAR_RATE[1], CLEAR_RATE[1]));
    sk.voiceK = sstep(EVEN[0], EVEN[1], sk.clear);
    sk.leanK = settle(follow(sk.leanK, how.mic && sk.sinceVoice < PITCH_REST[0] && sk.pitchFor > 0 ? 1 : 0, 1.5, PITCH_REST[1]));
  }
  // The pitch the icing's temperature follows, 0 to 1, from the 32 log bands as the sampler gives them (0 to 255, without Gain), or -1 with
  // none to read (Valentine's, unchanged): each band's floor, what is left over it, the loudest of late and how long the floor has settled
  // are kept in the skull.
  function pitchAbove(sk, bands, gain, dt, clear) {
    if (!bands || bands.length < 12) return -1;
    const over = Math.pow(10, HEAR[1] / 10), t = dt > 0 ? dt : 0, voice = clear >= EVEN[1];
    let top = 0, weight = 0, any = 0;
    for (let b = 0; b < 12; b++) if (bands[b] > any) any = bands[b];
    const settling = !voice && any > 0 && sk.floorFor < FLOOR_HOLD[1];
    if (settling) sk.floorFor += t;
    for (let b = 0; b < 12; b++) {
      const v = bands[b];
      if (settling || sk.floor[b] < 0 || v < sk.floor[b]) sk.floor[b] = v;
      const e = Math.pow(10, v * BYTE_DB / 10) - over * Math.pow(10, sk.floor[b] * BYTE_DB / 10), c = e > 1 ? 10 * Math.log10(e) / BYTE_DB : 0;
      sk.excess[b] = c; weight += (c / 255) * (c / 255); if (c > top) top = c;
    }
    sk.loudest = Math.max(top, sk.loudest - HEAR[4] * t);
    const read = weight * gain * gain > HEAR_LEAST && top >= sk.loudest - HEAR[3];
    for (let b = 0; b < 12; b++) {
      if (read && voice && sk.excess[b] > 0 && sk.excess[b] >= top - FLOOR_HOLD[0]) continue;
      sk.floor[b] = Math.min(bands[b], sk.floor[b] + HEAR[0] * t);
    }
    if (!read) return -1;
    let sum = 0, moment = 0;
    for (let b = 0; b < 12; b++) if (sk.excess[b] > 0) { const w = Math.pow(10, HEAR[2] * (sk.excess[b] - top) * BYTE_DB / 10); sum += w; moment += b * w; }
    return clamp((moment / sum - HEAR[5]) / HEAR[6], 0, 1);
  }
  // One step of the ear: each run's z, the voice's shape and colour, and each run's row. The voice's colour counts only for a voice.
  function hear(sk, how) {
    const voiced = how.mic && how.level > NORM[3], clear = how.mic && how.level > GATE[0] ? 1 : 0;
    sk.gate += (clear - sk.gate) * (1 - Math.exp(-(clear ? GATE[1] : GATE[2]) * STEP));
    if (!clear) sk.gate = settle(sk.gate);
    sk.voice += (clear - sk.voice) * (1 - Math.exp(-(clear ? VOICE_RATE[0] : VOICE_RATE[1]) * STEP));
    if (!clear) sk.voice = settle(sk.voice);
    sk.hush = clear ? 0 : sk.hush + STEP;
    if (clear || sk.hush > TALK[0]) sk.talk = settle(follow(sk.talk, clear, VOICE_RATE[0], TALK[1]));
    const ka = 1 - Math.exp(-NORM[0] * STEP), ks = 1 - Math.exp(-NORM[1] * STEP);
    let mean = 0, avgMean = 0;
    for (let b = 0; b < VOICES; b++) {
      const x = how.bands[b];
      if (voiced) { sk.avg[b] += (x - sk.avg[b]) * ka; const d = x - sk.avg[b]; sk.spread[b] += (d * d - sk.spread[b]) * ks; }
      sk.z[b] = (x - sk.avg[b]) / Math.sqrt(sk.spread[b] + NORM[2]);
      mean += sk.z[b] / VOICES; avgMean += sk.avg[b] / VOICES;
    }
    let sq = 0;
    for (let b = 0; b < VOICES; b++) sq += (sk.z[b] - mean) * (sk.z[b] - mean) / VOICES;
    if (voiced) sk.size += (Math.sqrt(sq) - sk.size) * (1 - Math.exp(-SHAPE[0] * STEP));
    for (let b = 0; b < VOICES; b++) {
      sk.tone[b] = (sk.avg[b] - avgMean) / Math.max(avgMean, TONE[1]);
      const want = how.mic ? clamp(sk.voice * TONE[0] * sk.voiceK * sk.tone[b] + sk.gate * (sk.z[b] - mean) / Math.max(sk.size, SHAPE[1]) * SHAPE[2], SHAPE[3], SHAPE[4]) : 0;
      sk.rows[b] += (want - sk.rows[b]) * (1 - Math.exp(-(want > sk.rows[b] ? ROW_RATE[0] : ROW_RATE[1]) * STEP));
      if (want === 0) sk.rows[b] = settle(sk.rows[b]);
    }
  }
  // The looks follow the settings, one step: Petal density at GROW_RATE (the heads and petals grow in and out), Pattern intensity and Candle
  // flicker at LOOK_RATE, Camera drift slowly; Visit sensitivity is taken at once.
  function looks(sk, how) {
    sk.density = clamp(how.density, 0, 100);
    sk.densityK = toward(sk.densityK, sk.density, 1 - Math.exp(-GROW_RATE * STEP));
    if (Math.abs(sk.densityK - sk.bedK) > 0.5) settleBed(sk);
    sk.pattern = toward(sk.pattern, clamp(how.pattern, 0, 100), 1 - Math.exp(-LOOK_RATE * STEP));
    sk.flicker = toward(sk.flicker, clamp(how.flicker, 0, 100), 1 - Math.exp(-LOOK_RATE * STEP));
    sk.drift = toward(sk.drift, how.drift, 1 - Math.exp(-DRIFT_RATE * STEP));
    sk.sens = clamp(how.sens === undefined ? 50 : how.sens, 0, 100);
  }
  // The looks put on the settings as they are (when the scene starts): the heads and the bed grown in at once.
  function snapLooks(sk, how) {
    sk.density = sk.densityK = clamp(how.density, 0, 100); sk.pattern = clamp(how.pattern, 0, 100); sk.flicker = clamp(how.flicker, 0, 100); sk.drift = how.drift;
    sk.sens = clamp(how.sens === undefined ? 50 : how.sens, 0, 100);
    settleBed(sk);
    const shown = headsShown(sk.densityK);
    for (let h = 0; h < 11; h++) sk.hGrow[h] = h < shown - 0.5 ? 1 : 0;
    const want = pw(SHOWN, sk.densityK) / (sk.small ? 3 : 1), order = bedOrder(sk, sk.small);
    const thr = want < 1 ? -1 : sk.pRank[order[Math.min(order.length - 1, Math.max(0, Math.round(want) - 1))]];
    for (let i = 0; i < sk.beds; i++) sk.pGrow[i] = (!sk.small || hash01(i, 21) < 1 / 3) && sk.pRank[i] <= thr ? 1 : 0;
  }
  // The bed's petals in their rank's order (all, or the third the small page shows), made once for a skull.
  const ORDERS = new WeakMap();
  function bedOrder(sk, small) {
    let o = ORDERS.get(sk);
    if (!o || o.beds !== sk.beds) {
      const all = Array.from({ length: sk.beds }, (_, i) => i).sort((a, b) => sk.pRank[a] - sk.pRank[b] || a - b);
      o = { beds: sk.beds, big: Int32Array.from(all), small: Int32Array.from(all.filter((i) => hash01(i, 21) < 1 / 3)) };
      ORDERS.set(sk, o);
    }
    return small ? o.small : o.big;
  }
  // One step of the level, the syllables, the sibilants and music; and the icing's temperature (tempOf).
  function levels(sk, how) {
    sk.sea = settle(follow(sk.sea, how.mic ? how.level : 0, SEA_RATE[0], SEA_RATE[1]));
    sk.lift = settle(follow(sk.lift, how.mic ? how.flame : 0, LIFT_RATE[0], LIFT_RATE[1]));
    sk.trebleFloor = follow(sk.trebleFloor, how.mic ? how.treble : 0, FLOOR_RATE[0], FLOOR_RATE[1]);
    const tre = how.mic ? clamp((how.treble - sk.trebleFloor) * TREBLE, 0, 1) : 0;
    sk.sparkle = settle(follow(sk.sparkle, tre, SPARKLE_RATE[0], SPARKLE_RATE[1]));
    sk.kick = how.mic ? how.kick || 0 : 0;
    sk.music = how.mic ? (1 - sk.voiceK) * sstep(0.06, 0.25, sk.sea) : 0;
    tempOf(sk);
  }
  // The icing's temperature: how much of its full colour a wet warm and a wet cool line take (warmW, coolW), the most colour Pattern
  // intensity allows a wet line (wetMax), and the dry lines' colour, leaning with the pitch (restWarm, restCool).
  function tempOf(sk) {
    sk.sp = sstep(TEMP[0], TEMP[1], sk.pitch);
    const vk = sk.voiceK;
    sk.warmW = mix(TEMP[4], TEMP[2] + TEMP[3] * (1 - sk.sp), vk); sk.coolW = mix(TEMP[4], TEMP[2] + TEMP[3] * sk.sp, vk);
    const pk = sk.pattern;
    const restBase = pk <= 50 ? 0.45 * pk / 50 : 0.45 + 0.55 * (pk - 50) / 50;
    sk.wetMax = pk <= 50 ? pk / 50 : 1 + 0.4 * (pk - 50) / 50;
    sk.lean = (restBase / 0.45) * TEMP[5] * clamp((0.5 - sk.sp) * 2.5, -1, 1) * sk.leanK * vk * (pk > 50 ? 1 - (pk - 50) / 50 * 0.5 : 1);
    sk.restWarm = clamp(restBase + sk.lean, 0, 1); sk.restCool = clamp(restBase - sk.lean, 0, 1);
  }

  // ── The places ──────────────────────────────────────────────────────────────
  const RANK = [new Float64Array(PLACES), new Float64Array(8)], MK = new Float64Array(2), WANDER = new Float64Array(8), TIED = new Float64Array(8);
  function gapAt(sorted, n, i) { const lo = Math.max(0, i - 1), hi = Math.min(n - 1, i + 1); return (sorted[hi] - sorted[lo]) / Math.max(1, hi - lo); }
  function sortInto(a, n) { for (let i = 1; i < n; i++) { const v = a[i]; let j = i - 1; while (j >= 0 && a[j] > v) { a[j + 1] = a[j]; j--; } a[j + 1] = v; } }
  // Lunar's mark: the score above which a share q of n sorted scores is voiced, and the edge's width round it (into MK).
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
  // Which places are voiced (Lunar's share rule, Valentine's tiredness); music ties each motif's halves.
  function placesStep(sk, how) {
    const t = sk.clock, mic = how.mic;
    for (let m = 0; m < 8; m++) WANDER[m] = SCORE[1] * Math.sin(SCORE[2] * t + m * 2.1);
    for (let p = 0; p < PLACES; p++) {
      if (mic) sk.score[p] = sk.rows[p >> 1] + SCORE[0] * sk.mark[p] + WANDER[p >> 1] + (sk.want[p] > 0.5 ? SCORE[3] : 0) - TIRE[2] * sk.tired[p];
      RANK[0][p] = sk.score[p];
    }
    for (let m = 0; m < 8; m++) { TIED[m] = 0.5 * (sk.score[2 * m] + sk.score[2 * m + 1]); RANK[1][m] = TIED[m]; }
    let q = mic ? sk.answer * sk.talk * clamp(SHARE[0] + SHARE[1] * sk.sea + SHARE[2] * sk.lift, 0, SHARE[3]) : 0;
    if (sk.pattern > 50) q = Math.min(SHARE[5], q * (1 + (SHARE[4] - 1) * (sk.pattern - 50) / 50));
    q = Math.min(q, 0.09 + 0.91 * sk.back);
    sk.share = q;
    sortInto(RANK[0], PLACES); sortInto(RANK[1], 8);
    markOf(RANK[0], PLACES, q); const markG = MK[0], wG = MK[1];
    markOf(RANK[1], 8, q); const markT = MK[0], wT = MK[1];
    let voiced = 0, left = 0, right = 0;
    for (let p = 0; p < PLACES; p++) {
      const g = markG < Infinity ? sstep(markG - wG, markG + wG, sk.score[p]) : 0;
      const gt = markT < Infinity ? sstep(markT - wT, markT + wT, TIED[p >> 1]) : 0;
      const want = sk.voiceK * g + (1 - sk.voiceK) * gt;
      sk.want[p] = want;
      const on = want > 0.5 ? 1 : 0;
      if (on) { voiced++; if (p & 1) right++; else left++; }
      sk.tired[p] = settle(follow(sk.tired[p], mic && on ? 1 : 0, TIRE[0], TIRE[1]));
    }
    sk.voiced = voiced;
    sk.side = follow(sk.side, voiced ? (right - left) / voiced : 0, 2, 0.5);
  }
  // Where along its own line (0 to 1) a front stands when its place's progress is g, for the line's stretch [a0, a1] of it (the lines piped
  // one after another: before its stretch it is under 0, past it over 1).
  function lineFront(g, a0, a1) { return (g - a0) / Math.max(1e-6, a1 - a0); }
  // How long the hand takes over a place's lines, at the level followed.
  function placeTime(sk) { return (FRONT[0] - FRONT[1] * clamp(sk.sea, 0, 1)) * (1 + PIPE); }
  // The fronts: a voiced place sends the hand along its lines one after another; each syllable a fresh gloss and a bead; let go, its lines
  // dry back along the same way over DRY s.
  function frontsStep(sk) {
    const t = sk.clock, dur = placeTime(sk);
    for (let p = 0; p < PLACES; p++) {
      const want = sk.want[p] > 0.5 && sk.answer > 0.5;
      if (want && !sk.on[p] && t - sk.startAt[p] >= FRONT[2]) {
        sk.on[p] = 1; sk.startAt[p] = t; sk.g1[p] = 1e-4;
        if (sk.drying[p] && sk.d[p] < 0.02) { sk.d[p] = 0; sk.e[p] = 0; sk.drying[p] = 0; }
      } else if (!want && sk.on[p]) {
        sk.on[p] = 0; sk.e[p] = Math.max(sk.e[p], Math.min(1, sk.g1[p])); sk.g1[p] = 0; sk.d[p] = 1e-4; sk.drying[p] = 1;
      }
      if (sk.on[p]) {
        sk.g1[p] = Math.min(1.2, sk.g1[p] + STEP / dur);
        if (sk.drying[p] && sk.g1[p] >= sk.d[p]) { sk.e[p] = Math.max(sk.e[p], sk.g1[p]); sk.d[p] = 0; sk.drying[p] = 0; }
        if (!sk.drying[p]) sk.e[p] = Math.max(sk.e[p], Math.min(1, sk.g1[p]));
      }
      if (sk.drying[p]) {
        sk.d[p] += STEP / DRY;
        if (sk.d[p] >= sk.e[p]) { sk.d[p] = 0; sk.e[p] = 0; sk.drying[p] = 0; }
      }
      if (sk.g2[p] > 0) { sk.g2[p] += STEP / dur; if (sk.g2[p] > 1.05) sk.g2[p] = 0; }
      // the beads: swell to 1.3 over 0.12 s, settle, flatten when the dry front reaches them
      for (let k = 0; k < 2; k++) {
        const j = 2 * p + k, age = t - sk.bt[j];
        if (age < 0 || age > 60) { sk.bk[j] = 0; continue; }
        const size = age < BEAD[1] ? BEAD[0] * ease(age / BEAD[1]) : mix(BEAD[0], BEAD[2], sstep(BEAD[1], BEAD[1] + 0.3, age));
        const dry = (sk.drying[p] && sk.d[p] > sk.bs[j]) || (!sk.on[p] && !sk.drying[p] && sk.e[p] === 0);
        if (dry) { sk.bk[j] = Math.max(0, sk.bk[j] - STEP / 0.3); if (sk.bk[j] === 0) sk.bt[j] = -9; } else sk.bk[j] = size;
      }
    }
  }
  // A syllable over the places: a bead where each voiced place's front now stands, and a fresh gloss along an already wet place (no
  // oftener than once each FRONT[2] s).
  function beatFronts(sk) {
    const t = sk.clock;
    for (let p = 0; p < PLACES; p++) {
      if (!sk.on[p]) continue;
      let tip = -1;
      if (sk.g1[p] > 0.02 && sk.g1[p] < 1) tip = sk.g1[p]; else if (sk.g2[p] > 0.02 && sk.g2[p] < 1) tip = sk.g2[p];
      if (tip > 0) { const j = 2 * p + sk.bslot[p]; sk.bs[j] = tip; sk.bt[j] = t; sk.bk[j] = 0; sk.bslot[p] ^= 1; }
      if (sk.g1[p] >= 1 && sk.g2[p] === 0 && t - sk.sheenAt[p] >= FRONT[2]) { sk.g2[p] = 1e-4; sk.sheenAt[p] = t; }
    }
  }
  function dryAll(sk) {
    for (let p = 0; p < PLACES; p++) { sk.on[p] = 0; sk.g1[p] = 0; sk.g2[p] = 0; sk.d[p] = 0; sk.e[p] = 0; sk.drying[p] = 0; sk.bk[2 * p] = 0; sk.bk[2 * p + 1] = 0; sk.bt[2 * p] = -9; sk.bt[2 * p + 1] = -9; }
  }
  // A cascade: a wet front from the forehead flower down to `low` on a side (0 both) over `dur` s, this strong.
  function cascade(sk, side, low, amt, dur) {
    const c = sk.cNext; sk.cNext ^= 1;
    sk.cAt[c] = sk.clock; sk.cSide[c] = side; sk.cLow[c] = low; sk.cAmt[c] = amt; sk.cDur[c] = dur;
  }
  function cascadesStep(sk) {
    for (let c = 0; c < 2; c++) { const a = (sk.clock - sk.cAt[c]) / sk.cDur[c]; sk.cK[c] = a >= 0 && a < 1.25 ? sk.cAmt[c] * (1 - sstep(0.85, 1.25, a)) : 0; sk.cY[c] = 1.12 - (1.12 - sk.cLow[c] + 0.05) * clamp(a, 0, 1); }
  }
  // How wet the idle wave makes a line at fy (the face map's height), its band's middle at y, k strong: a band of IDLE_WAVE[2] climbing,
  // with a wake IDLE_WAVE[3] long drying below it (the shader works out the same).
  function idleBand(y, k, fy) {
    if (k <= 0) return 0;
    const d = fy - y;
    return k * (d >= 0 ? Math.exp(-((d / IDLE_WAVE[2]) ** 2)) : Math.exp(-((d / IDLE_WAVE[3]) ** 2)));
  }
  // With the mic off and Idle animation on, the wave of gloss climbing from chin to crown every IDLE_WAVE[0] s, warm and cool in turn; in
  // silence (and idle), the passing sheen on one short line every 4 to 6 s.
  // Its strength follows the wave's at no more than IDLE_EASE a second (faster than the wave itself ever moves), so that the mic switched on
  // dries the band off where it stands and switched off lets it fade in, never in a frame.
  function idleStep(sk, how) {
    const idle = !how.mic && how.idle;
    let want = 0;
    if (idle) {
      const ph = (sk.clock % IDLE_WAVE[0]) / IDLE_WAVE[0];
      sk.idleY = -0.05 + 1.5 * clamp(ph / IDLE_WAVE[1], 0, 1);
      want = sstep(0, 0.06, ph) * (1 - sstep(IDLE_WAVE[1], IDLE_WAVE[1] + 0.12, ph));
      sk.idleWarm = Math.floor(sk.clock / IDLE_WAVE[0]) % 2;
    }
    sk.idleK = Math.abs(want - sk.idleK) <= IDLE_EASE * STEP ? want : sk.idleK + Math.sign(want - sk.idleK) * IDLE_EASE * STEP;
    if (!idle && sk.idleK === 0) sk.idleY = -1;
    if ((how.mic && sk.talk < 0.1 && sk.answer > 0.9 && sk.stage === NONE) || idle) {
      if (sk.clock >= sk.sheenNext) {
        const list = motifLines(sk.small);
        let id = Math.floor(rand(sk) * list.length), tries = 0;
        while (tries++ < 20 && (list[id].dot || list[id].place === BORDER || list[id].len > 0.35)) id = Math.floor(rand(sk) * list.length);
        sk.sheenLine = id; sk.sheenStart = sk.clock; sk.sheenNext = sk.clock + SHEEN[0] + SHEEN[1] * rand(sk);
      }
    }
    const sa = sk.clock - sk.sheenStart;
    sk.sheenS = sa / SHEEN[2]; sk.sheenK = sa >= 0 && sa < SHEEN[2] + 0.1 ? SHEEN[3] * Math.sin(Math.PI * clamp(sa / (SHEEN[2] + 0.1), 0, 1)) : 0;
  }

  // ── The candles ─────────────────────────────────────────────────────────────
  // The welcome's swell of the flames' height (0 to 1): up at SWELL, held tall through the visit, back with the voice in the clearing.
  function swellOf(sk) {
    if (sk.stage === NONE) return 0;
    const since = sk.clock - sk.thumpAt;
    return sstep(T.WEL0, T.SWELL, since) * (1 - 0.3 * sstep(T.SWELL, T.WEL1, since)) * (1 - sstep(T.CLEAR0, T.CLEAR1 - 1, since));
  }
  // The welcome's rise of the flames' light: once, SWELL_L[0] at its peak, held at SWELL_L[1] through the visit, gone in the clearing.
  function swellLight(sk) {
    if (sk.stage === NONE) return 1;
    const since = sk.clock - sk.thumpAt;
    return 1 + SWELL_L[0] * sstep(T.WEL0, T.SWELL, since) * (1 - sstep(T.SWELL, T.WEL1 + 0.6, since)) + SWELL_L[1] * sstep(T.SWELL, T.WEL1, since) * (1 - sstep(T.CLEAR0, T.CLEAR1 - 1, since));
  }
  // A flame's light at time t for its seed, with the draught's dip and the welcome's swell: never the voice's.
  function flameLight(sk, i) {
    const t = sk.clock, seed = hash01(i, 77);
    let dim = 1;
    if (t - sk.fBowAt[i] >= 0 && !sk.fBowSmall[i]) { const a = t - sk.fBowAt[i]; dim = a < DIP[1] ? 1 - DIP[0] * ease(a / DIP[1]) : 1 - DIP[0] + DIP[0] * ease((a - DIP[1]) / DIP[2]); }
    sk.fDim[i] = dim;
    return dim * swellLight(sk) * (1 + LIGHT[0] * Math.sin(TAU * LIGHT[1] * t + seed * 9) + LIGHT[2] * Math.sin(TAU * LIGHT[3] * t + seed * 13));
  }
  // One step of the flames: the breath leans them (on their springs), the level makes them taller, the sibilants shiver them; their light
  // never follows the voice. A deep lean at Candle flicker over 90 leaves a wisp of smoke.
  function flamesStep(sk, how) {
    const t = sk.clock, fk = sk.flicker / 50, swellH = swellOf(sk);
    const hMax = sk.flicker <= 50 ? mix(HEIGHT[1], HEIGHT[2], sk.flicker / 50) : mix(HEIGHT[2], HEIGHT[3], (sk.flicker - 50) / 50);
    const lv = how.mic ? sk.sea : how.idle ? 0.12 : 0;
    for (let i = 0; i < 4; i++) {
      const seed = hash01(i, 77);
      let hT = HEIGHT[0] + (hMax - HEIGHT[0]) * sstep(0.05, 0.85, lv) * sk.answer;
      if (how.mic) hT -= 0.15 * sk.kick * sk.music * sk.answer;
      hT = mix(hT, 1.45, swellH);
      sk.fH[i] = follow(sk.fH[i], hT, 2, 0.6);
      // the lean's target: a slow sway; the draught's bow along its own way (from the front rim toward the back, across)
      let tx = 0.04 * Math.sin(TAU * 0.2 * t + seed * 6) * (1 - 0.8 * swellH), tz = 0.03 * Math.sin(TAU * 0.17 * t + seed * 4);
      if (t - sk.fBowAt[i] >= 0 && t - sk.fBowAt[i] < 0.45) { const b = 0.6 * Math.sin(Math.PI * Math.min(1, (t - sk.fBowAt[i]) / 0.45)) * (sk.fBowSmall[i] ? 0.6 : 1); tx += b * DRAUGHT_DIR[0] * sk.mirror; tz += b * DRAUGHT_DIR[1]; }
      const w = SPRING[0], z = SPRING[1] * (1 + 1.2 * swellH);
      sk.fVx[i] += (-w * w * (sk.fAx[i] - tx) - 2 * z * w * sk.fVx[i]) * STEP; sk.fVz[i] += (-w * w * (sk.fAz[i] - tz) - 2 * z * w * sk.fVz[i]) * STEP;
      sk.fAx[i] += sk.fVx[i] * STEP; sk.fAz[i] += sk.fVz[i] * STEP;
      const lm = Math.hypot(sk.fAx[i], sk.fAz[i]);
      if (lm > LEAN_MOST) { sk.fAx[i] *= LEAN_MOST / lm; sk.fAz[i] *= LEAN_MOST / lm; }
      if (lm > sk.leanMost) sk.leanMost = Math.min(LEAN_MOST, lm);
      sk.fShiver[i] = follow(sk.fShiver[i], how.mic ? sk.sparkle * Math.min(1, fk) * (1 - swellH) * sk.answer : 0, 10, 3);
      sk.fLight[i] = flameLight(sk, i);
      if (sk.flicker > WISP[0] && lm > WISP[1] && t - sk.fWispAt[i] > WISP[2] && (!sk.small || i < 2)) {
        sk.fWispAt[i] = t; const j = sk.wNext; sk.wNext = (j + 1) % WISPS; sk.wAt[j] = t; sk.wX[j] = CANDLES[i].x; sk.wY[j] = CANDLES[i].h * WICK + 0.03; sk.wZ[j] = CANDLES[i].z; sk.wisps++;
      }
    }
  }
  // A syllable's puff (k its strength, 0.4 to 1.1): the breath comes from the viewer and spreads, so each flame leans away from the viewer
  // and out to its own side; PUFF[0] at Candle flicker 50, none at 0, twice at 100.
  function puff(sk, k) {
    const fk = sk.flicker / 50;
    if (fk <= 0.02) return;
    for (let i = 0; i < 4; i++) {
      const c = CANDLES[i], dl = Math.hypot(c.x * 0.8, 1), amt = k * PUFF[0] * fk * (0.8 + 0.4 * hash01(i, sk.beats));
      sk.fVz[i] -= amt / dl; sk.fVx[i] += amt * c.x * 0.8 / dl + k * PUFF[1] * fk * (hash01(i, sk.beats + 7) - 0.5);
    }
  }

  // ── The petals ──────────────────────────────────────────────────────────────
  // n petals shed from the crown: each from a head on the voiced side (sideBias, -1 the left, 1 the right, 0 either), flung out at `speed`.
  const W3 = [0, 0, 0], LP3 = [0, 0, 0];
  function shed(sk, n, sideBias, speed) {
    const H = heads(sk.small);
    for (let k = 0; k < n; k++) {
      let h = -1, tries = 0;
      while (tries++ < 12) {
        const cand = Math.floor(rand(sk) * H.n);
        if (!sk.small && sk.hGrow[cand] < 0.5) continue;
        const cx = H.c[cand][0];
        if (sideBias !== 0 && Math.sign(cx * cT) !== Math.sign(sideBias) && Math.abs(cx) > 0.05 && tries < 10) continue;
        h = cand; break;
      }
      if (h < 0) continue;
      const i = freePetal(sk); if (i < 0) return;
      const c = H.c[h], R = H.size[h] * 0.45, a = rand(sk) * TAU, el = rand(sk) * 0.8 - 0.1;
      LP3[0] = c[0] + R * Math.cos(a) * Math.cos(el); LP3[1] = c[1] + R * Math.sin(el); LP3[2] = c[2] + R * Math.sin(a) * Math.cos(el) + 0.05;
      // (a petal that would start inside the dome, under its head, starts on the sugar's surface instead)
      const inDome = fSk(LP3[0], LP3[1], LP3[2]);
      if (inDome < 0.012) { normalSk(LP3[0], LP3[1], LP3[2], NT); LP3[0] += NT[0] * (0.012 - inDome); LP3[1] += NT[1] * (0.012 - inDome); LP3[2] += NT[2] * (0.012 - inDome); }
      toWorld(LP3, W3);
      sk.pSt[i] = 2; sk.pX[i] = W3[0]; sk.pY[i] = W3[1]; sk.pZ[i] = W3[2];
      sk.pVx[i] = Math.cos(a) * 0.15 * speed; sk.pVy[i] = 0.1 * speed; sk.pVz[i] = 0.12 + 0.1 * rand(sk);
      sk.pWx[i] = (rand(sk) - 0.5) * 9; sk.pWy[i] = (rand(sk) - 0.5) * 6; sk.pWz[i] = (rand(sk) - 0.5) * 9;
      quatYawTilt(sk.pQ, i, rand(sk) * TAU, rand(sk) * 3, rand(sk) * 3);
      sk.pBorn[i] = sk.clock; sk.pVis[i] = 1; sk.pSlot[i] = -1;
      if (i >= sk.top) sk.top = i + 1;
      sk.sheds++;
    }
  }
  function integrateSpin(sk, i) {
    const q = sk.pQ, o = 4 * i, wx = sk.pWx[i] * STEP * 0.5, wy = sk.pWy[i] * STEP * 0.5, wz = sk.pWz[i] * STEP * 0.5;
    const x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
    quatSet(q, i, x + wx * w + wy * z - wz * y, y - wx * z + wy * w + wz * x, z + wx * y - wy * x + wz * w, w - wx * x - wy * y - wz * z);
  }
  // One step of the petals: the bed shown by rank for the density (grown in and out at GROW_RATE), lifted where the draught's front passes;
  // falling petals tumbling as curled cards, pushed out of the skull, landing in the drift round its foot; the drift's oldest sinking; the
  // path.
  function petalsStep(sk) {
    const t = sk.clock, small = sk.small;
    const want = pw(SHOWN, sk.densityK) / (small ? 3 : 1), order = bedOrder(sk, small);
    const thr = want < 1 || !order.length ? -1 : sk.pRank[order[Math.min(order.length - 1, Math.max(0, Math.round(want) - 1))]];
    const draught = sk.stage !== NONE && t - sk.thumpAt < 0.75, fu = frontU(t - sk.thumpAt), gk = 1 - Math.exp(-GROW_RATE * STEP * 2);
    let shown = 0;
    for (let i = 0; i < sk.beds; i++) {
      const tg = (!small || hash01(i, 21) < 1 / 3) && sk.pRank[i] <= thr ? 1 : 0;
      sk.pGrow[i] += (tg - sk.pGrow[i]) * gk;
      if (sk.pGrow[i] < 0.004 && !tg) sk.pGrow[i] = 0;
      if (tg) shown++;
      if (sk.pSt[i] === 1) {
        sk.pX[i] = sk.pHx[i]; sk.pZ[i] = sk.pHz[i]; sk.pY[i] = sk.pHy[i];
        if (draught) { const d = (draughtU(sk.pHx[i], sk.pHz[i], sk.mirror) - fu) / 0.07; sk.pY[i] += 0.022 * Math.exp(-d * d); }
      }
    }
    sk.shownBed = shown;
    let falling = 0, drifted = 0, top = sk.beds;
    for (let i = sk.beds; i < POOL; i++) {
      const st = sk.pSt[i];
      if (st !== 0) top = i + 1;
      if (st === 2) {
        falling++;
        sk.pVy[i] += (-1.6 - 3.2 * sk.pVy[i]) * STEP;
        sk.pVx[i] *= 1 - 0.9 * STEP; sk.pVz[i] *= 1 - 0.9 * STEP;
        sk.pVx[i] += 0.25 * Math.sin(t * 3.1 + i) * STEP;
        sk.pX[i] += sk.pVx[i] * STEP; sk.pY[i] += sk.pVy[i] * STEP; sk.pZ[i] += sk.pVz[i] * STEP;
        LP3[0] = sk.pX[i]; LP3[1] = sk.pY[i]; LP3[2] = sk.pZ[i]; toLocal(LP3, LP3);
        if (LP3[1] > 0.02 && Math.abs(LP3[0]) < 0.75 && Math.abs(LP3[2]) < 0.75 && fSk(LP3[0], LP3[1], LP3[2]) < 0.025) {
          normalSk(LP3[0], LP3[1], LP3[2], NT);
          const nx = NT[0] * cT + NT[2] * sT, nz = -NT[0] * sT + NT[2] * cT;
          sk.pX[i] += nx * 0.01; sk.pZ[i] += nz * 0.01; sk.pY[i] += Math.max(0, NT[1]) * 0.01;
          sk.pVx[i] += nx * 0.3; sk.pVz[i] += nz * 0.3;
        }
        integrateSpin(sk, i);
        const gy = groundAt(sk, sk.pX[i], sk.pZ[i]);
        if (sk.pY[i] <= gy) {
          sk.pSt[i] = 3; sk.pY[i] = gy; sk.pBorn[i] = t;
          quatYawTilt(sk.pQ, i, rand(sk) * TAU, (rand(sk) - 0.5) * 0.8, (rand(sk) - 0.5) * 0.8);
          driftRest(sk, i);
        }
        if (sk.pY[i] < -0.5) sk.pSt[i] = 0;
      } else if (st === 3) {
        drifted++;
        if (t - sk.pBorn[i] > SINK[0]) { sk.pSt[i] = 5; sk.pT[i] = t; driftLeave(sk, i); }
      } else if (st === 5) {
        const a = (t - sk.pT[i]) / SINK[1];
        sk.pVis[i] = 1 - a; sk.pY[i] -= 0.006 * STEP;
        if (a >= 1) { sk.pSt[i] = 0; sk.pVis[i] = 1; }
      }
    }
    for (let i = 0; i < sk.beds; i++) if (sk.pSt[i] === 4) pathPose(sk, i, t);
    sk.top = top; sk.falling = falling; sk.drifted = drifted;
    // the drift's cap: the oldest sink
    const cap = pw(DRIFT_CAP, sk.densityK) / (small ? 3 : 1);
    if (drifted > cap) { let old = -1, at = Infinity; for (let i = sk.beds; i < POOL; i++) if (sk.pSt[i] === 3 && sk.pBorn[i] < at) { at = sk.pBorn[i]; old = i; } if (old >= 0) { sk.pSt[old] = 5; sk.pT[old] = t; driftLeave(sk, old); } }
  }
  // A path petal (one of the bed's): lifted by the draught as its front passes, hopping into its slot; at the clearing, hopping home.
  function pathPose(sk, i, t) {
    const j = sk.pSlot[i];
    if (j < 0) { sk.pSt[i] = 1; return; }
    if ((i === sk.monSrc[0] || i === sk.monSrc[1]) && sk.stage !== NONE && t - sk.thumpAt >= T.BIRTH0) sk.pVis[i] = 0;
    const sx = sk.slX[j], sy = sk.slY[j], sz = sk.slZ[j], hx = sk.pHx[i], hy = sk.pHy[i], hz = sk.pHz[i];
    let x = hx, y = hy, z = hz, f = 0;
    if (sk.pHopAt[i] >= 0) {
      const a = clamp((t - sk.pHopAt[i]) / HOP[0], 0, 1), lift = 0.03 + 0.05 * hash01(i, 11);
      f = ease(a);
      x = mix(hx, sx, f); z = mix(hz, sz, f); y = mix(hy, sy, f) + lift * Math.sin(Math.PI * a);
      if (a >= 1) sk.pHopAt[i] = -1;
    } else if (sk.pHopAt[i] === -1) { x = sx; y = sy; z = sz; f = 1; }
    if (sk.pBackAt[i] > 0 && t >= sk.pBackAt[i]) {
      const a = clamp((t - sk.pBackAt[i]) / HOP[1], 0, 1), g = ease(a);
      x = mix(sx, hx, g); z = mix(sz, hz, g); y = mix(sy, hy, g) + 0.04 * Math.sin(Math.PI * a); f = 1 - g;
      if (a >= 1) {
        sk.pSlot[i] = -1; sk.pBackAt[i] = 0;
        sk.pSt[i] = 1; sk.pX[i] = hx; sk.pY[i] = hy; sk.pZ[i] = hz; for (let k = 0; k < 4; k++) sk.pQ[4 * i + k] = sk.pHq[4 * i + k];
        return;
      }
    }
    sk.pX[i] = x; sk.pY[i] = y; sk.pZ[i] = z;
    // flat along the path as it lands
    const hq = sk.pHq, o = 4 * i, yw = sk.slYaw[j], ff = clamp(f, 0, 1);
    quatSet(sk.pQ, i, mix(hq[o], 0, ff), mix(hq[o + 1], Math.sin(yw / 2), ff), mix(hq[o + 2], 0, ff), mix(hq[o + 3], Math.cos(yw / 2), ff));
  }
  // The path, laid at a knock: slots along a curve from the rim to the skull's foot (mirrored on the visits from the right), each to be
  // taken by the nearest bed petal shown (assignSlots, a chunk a step).
  function layPath(sk) {
    const m = sk.mirror, n = Math.min(300, Math.round(pw(PATH_N, sk.densityK) / (sk.small ? 2 : 1)));
    const A = PATH[0], B = PATH[1], Cc = PATH[2];
    sk.slN = 0;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, u = 1 - t;
      const x = u * u * A[0] + 2 * u * t * B[0] + t * t * Cc[0], z = u * u * A[1] + 2 * u * t * B[1] + t * t * Cc[1];
      const dx = 2 * u * (B[0] - A[0]) + 2 * t * (Cc[0] - B[0]), dz = 2 * u * (B[1] - A[1]) + 2 * t * (Cc[1] - B[1]), dl = Math.hypot(dx, dz);
      const off = (hash01(k, 31 + sk.visits) - 0.5) * PATH_W * (sk.small ? 1.5 : 1);
      const px = m * (x - dz / dl * off), pz = z + dx / dl * off;
      sk.slX[k] = px; sk.slZ[k] = pz; sk.slY[k] = bedH(sk, px, pz) + 0.016 + 0.006 * hash01(k, 41);
      sk.slYaw[k] = Math.atan2(m * dx, dz) + (hash01(k, 51) - 0.5) * 0.8; sk.slT[k] = t; sk.slPetal[k] = -1;
      sk.slN++;
    }
    sk.used.fill(0, 0, sk.beds);
    sk.slK = 0; sk.slDone = 0; sk.pathFromBed = 0; sk.monSrc[0] = -1; sk.monSrc[1] = -1;
    assignSlots(sk);
  }
  const SLOT_CHUNK = 24;                    // slots searched a step (the rim end first), so no step carries the whole search
  const SLOT_REACH = 6;                     // a slot takes a bed petal at most this many of the grid's cells away (0.9): at every Petal density, on
                                            // either page, the bed's thin ring at 0 the least, one always lies nearer than that
  // The next chunk of slots takes its petals: the nearest bed petal shown, ring by ring out from the slot's cell of the bed's grid (a slot
  // with none within its reach is left empty). With all done, the monarch's two petals are the two at the rim end.
  function assignSlots(sk) {
    const G = GRID.cell, gw = sk.gW, gh = sk.gH, x0 = sk.gX0, z0 = sk.gZ0, reach = gw === 1 && gh === 1 ? 0 : SLOT_REACH;
    const end = Math.min(sk.slN, sk.slK + SLOT_CHUNK);
    for (let k = sk.slK; k < end; k++) {
      let best = -1, bd = (SLOT_REACH * G) ** 2;
      const sx = sk.slX[k], sz = sk.slZ[k], cx = Math.floor((sx - x0) / G), cz = Math.floor((sz - z0) / G);
      for (let ring = 1; ring <= reach || ring === 1; ring++) {
        const r = Math.min(ring, reach);
        for (let jz = Math.max(0, cz - r); jz <= Math.min(gh - 1, cz + r); jz++) {
          for (let jx = Math.max(0, cx - r); jx <= Math.min(gw - 1, cx + r); jx++) {
            if (ring > 1 && Math.abs(jx - cx) < r && Math.abs(jz - cz) < r) continue;
            for (let i = sk.gHead[jx + gw * jz]; i >= 0; i = sk.gNext[i]) {
              if (sk.used[i] || sk.pSt[i] !== 1 || sk.pGrow[i] < 0.5) continue;
              const dx = sk.pHx[i] - sx, dz = sk.pHz[i] - sz, d = dx * dx + dz * dz;
              if (d < bd || (d === bd && i < best)) { bd = d; best = i; }
            }
          }
        }
        if (best >= 0 && bd <= r * G * r * G) break;
        if (ring >= reach) break;
      }
      if (best >= 0) { sk.used[best] = 1; sk.slPetal[k] = best; sk.pSt[best] = 4; sk.pSlot[best] = k; sk.pHopAt[best] = -2; sk.pBackAt[best] = 0; sk.pathFromBed++; }
    }
    sk.slK = end;
    if (sk.slK < sk.slN || sk.slDone) return;
    sk.slDone = 1;
    sk.monSrc[0] = sk.slN > 0 ? sk.slPetal[0] : -1; sk.monSrc[1] = sk.slN > 1 ? sk.slPetal[1] : -1;
  }
  // One step of the path: the slots' search, and each petal hopping as the draught's front reaches its slot (from the rim inward).
  function pathStep(sk) {
    if (!sk.slDone) assignSlots(sk);
    const t = sk.clock - sk.thumpAt, fu = frontU(t);
    let laid = 0;
    for (let k = 0; k < sk.slN; k++) {
      const i = sk.slPetal[k]; if (i < 0) continue;
      if (sk.pSt[i] !== 4 || sk.pSlot[i] !== k) continue;
      if (sk.pHopAt[i] === -2) {
        // due as the draught's front reaches its slot, so the path is laid from the rim inward
        const due = fu >= draughtU(sk.slX[k], sk.slZ[k], sk.mirror) - 0.02 || (k < 2 && t >= 0.25);
        if (due && t >= T.PATH0) sk.pHopAt[i] = sk.clock;
      }
      if (sk.pHopAt[i] === -1) laid++;
    }
    sk.pathLaid = laid;
  }
  // The clearing: the path's petals hop home, each at its own moment over 1.9 s; the monarch's two are grown again at home.
  function clearPath(sk) {
    RAN.clearings++;
    for (let k = 0; k < sk.slN; k++) {
      const i = sk.slPetal[k]; if (i < 0) continue;
      if (i === sk.monSrc[0] || i === sk.monSrc[1]) {
        sk.pSlot[i] = -1; sk.pBackAt[i] = 0; sk.pVis[i] = 1;
        sk.pSt[i] = 1; sk.pGrow[i] = 0; sk.pX[i] = sk.pHx[i]; sk.pY[i] = sk.pHy[i]; sk.pZ[i] = sk.pHz[i]; for (let q = 0; q < 4; q++) sk.pQ[4 * i + q] = sk.pHq[4 * i + q];
        continue;
      }
      if (sk.pSt[i] === 4) sk.pBackAt[i] = sk.clock + 0.2 + 1.9 * hash01(k, 61 + sk.visits);
    }
    sk.monSrc[0] = -1; sk.monSrc[1] = -1;
  }

  // ── The monarch ─────────────────────────────────────────────────────────────
  // A Catmull-Rom curve through keyframes [time, x, y, z] (x mirrored), ending at `end` at endT when given, at time t: into out.
  const KP = Array.from({ length: 12 }, () => new Float64Array(4));
  function catmull(K, nK, t, out, mirror, end, endT) {
    let n = 0;
    for (let j = 0; j < nK; j++) { const k = K[j], p = KP[n++]; p[0] = k[0]; p[1] = mirror * k[1]; p[2] = k[2]; p[3] = k[3]; }
    if (end) { const p = KP[n++]; p[0] = endT; p[1] = end[0]; p[2] = end[1]; p[3] = end[2]; }
    let i = 0; while (i < n - 2 && t > KP[i + 1][0]) i++;
    const p0 = KP[Math.max(0, i - 1)], p1 = KP[i], p2 = KP[Math.min(n - 1, i + 1)], p3 = KP[Math.min(n - 1, i + 2)];
    const u = clamp((t - p1[0]) / Math.max(1e-4, p2[0] - p1[0]), 0, 1), u2 = u * u, u3 = u2 * u;
    for (let a = 1; a <= 3; a++) out[a - 1] = 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * u + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * u3);
    return out;
  }
  const angMix = (a, b, k) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; };
  // Where the monarch perches: above the top of the head it picked, in the world.
  const LAND = new Float64Array(3), MP = new Float64Array(3), MP2 = new Float64Array(3), PRJ = new Float64Array(3), WP = [0, 0, 0], MQ2 = new Float64Array(4), MM = new Float64Array(16), FK = Array.from({ length: 10 }, () => new Float64Array(4));
  const key4 = (j, t, x, y, z) => { const k = FK[j]; k[0] = t; k[1] = x; k[2] = y; k[3] = z; };
  function landing(sk, out) {
    const H = heads(sk.small), top = H.top[Math.min(H.n - 1, sk.headPick)], sz = MON[sk.small];
    LP3[0] = top[0]; LP3[1] = top[1]; LP3[2] = top[2]; toWorld(LP3, W3);
    out[0] = W3[0]; out[1] = W3[1] + LAND_LIFT[sk.small] * sz; out[2] = W3[2] + 0.01;
    return out;
  }
  // The landed pose's heading: head up and away from the room, turned a little, so its open wings face the camera.
  function landYaw(sk) { return Math.PI + sk.mirror * 0.62; }
  // One step of the monarch through its visit: born from the two petals at the path's rim end (rising as an open V, the body looking away
  // from the camera, so the two are never seen edge-on together), its flight, alighting, the fans, the leave-taking.
  function monarchStep(sk) {
    const t = sk.clock - sk.thumpAt;
    if (sk.stage === NONE || t < T.BIRTH0) { sk.mAlpha = 0; sk.mPhase = 0; return; }
    const small = sk.small, sz = MON[small], yaw0 = sk.mYaw;
    landing(sk, LAND);
    const k0 = sk.slN > 0 ? 0 : -1, k1 = sk.slN > 1 ? 1 : k0;
    const bx = k0 < 0 ? 0 : (sk.slX[k0] + sk.slX[k1]) / 2, by = k0 < 0 ? 0.1 : (sk.slY[k0] + sk.slY[k1]) / 2, bz = k0 < 0 ? 0.6 : (sk.slZ[k0] + sk.slZ[k1]) / 2;
    sk.mAlpha = 1;
    let pitchUp = 0;
    if (t < T.BIRTH1) {
      sk.mPhase = 1;
      const a = (t - T.BIRTH0) / (T.BIRTH1 - T.BIRTH0);
      MP[0] = bx; MP[1] = by + 0.1 * sstep(0, 0.35, a); MP[2] = bz;
      sk.mMorph = sstep(0.3, 1, a);
      // flat on the path, then held open as a V (never closed, so the two petals are always two), then opening to the flight's beat
      sk.mFlap = a < 0.3 ? mix(0.05, BIRTH_V[0], sstep(0.05, 0.3, a)) : mix(BIRTH_V[0], 0.55, sstep(0.6, 1, a));
      sk.mYaw = Math.PI + sk.mirror * 0.25;
      pitchUp = BIRTH_V[1] * sstep(0, 0.4, a);
    } else if (t < T.LAND1) {
      sk.mPhase = t < T.FLY1 ? 2 : 3;
      sk.mMorph = 1;
      const tt = Math.min(t, T.LAND1);
      // the flight starts where the monarch was born (mirrored back, as catmull mirrors x); on the small page its loop is kept low
      for (let n = 0; n < FLY.length; n++) { const k = FLY[n]; if (n === 0) key4(0, k[0], bx * sk.mirror, by + 0.1, bz); else key4(n, k[0], k[1], small && k[2] > LOOP_LOW[0] ? LOOP_LOW[0] + (k[2] - LOOP_LOW[0]) * LOOP_LOW[1] : k[2], k[3]); }
      catmull(FK, FLY.length, tt, MP, sk.mirror, LAND, T.LAND1);
      catmull(FK, FLY.length, tt + 0.03, MP2, sk.mirror, LAND, T.LAND1);
      const vx = MP2[0] - MP[0], vy = MP2[1] - MP[1], vz = MP2[2] - MP[2];
      let vyaw = sk.mYaw;
      if (Math.hypot(vx, vz) > 1e-4) vyaw = Math.atan2(vx, vz);
      const vp = clamp(Math.atan2(vy, Math.hypot(vx, vz)), -0.6, 0.9) * 0.6;
      const al = sstep(T.FLY1, T.LAND1, t), lead = sstep(T.BIRTH1, T.BIRTH1 + 0.25, t);
      sk.mYaw = angMix(vyaw, landYaw(sk), al);
      if (lead < 1) sk.mYaw = angMix(Math.PI + sk.mirror * 0.25, sk.mYaw, lead);
      pitchUp = mix(mix(BIRTH_V[1], vp, lead), LAND_PITCH[small], al);
      // a butterfly's flight: bursts of 2.6 beats a second, then a glide
      const ph = (tt - T.BIRTH1) % 0.95;
      if (ph < 0.6 && t < T.FLY1 + 0.1) { sk.mFlap = 0.65 + 0.8 * Math.sin(TAU * 2.6 * ph); MP[1] += 0.022 * Math.sin(TAU * 2.6 * ph) * sz; }
      else sk.mFlap = mix(sk.mFlap, t >= T.FLY1 ? 1.4 : 0.25, 0.2);
      if (t >= T.FLY1) sk.mFlap = mix(sk.mFlap, 1.42, sstep(T.FLY1, T.LAND1, t));
    } else if (t < T.VISIT1) {
      sk.mPhase = t < T.VISIT0 ? 4 : 5;
      sk.mMorph = 1;
      MP[0] = LAND[0]; MP[1] = LAND[1]; MP[2] = LAND[2];
      sk.mYaw = landYaw(sk); pitchUp = LAND_PITCH[small];
      let fan = 0;
      if (t >= T.VISIT0) { const ph = ((t - T.VISIT0) / T.FAN) % 1, k = Math.floor((t - T.VISIT0) / T.FAN); if (k < 3) fan = sstep(0, 0.12, ph) * (1 - sstep(0.7, 0.9, ph)); }
      sk.mFlap = mix(1.42, 0.04, fan);
      const la = sk.clock - sk.liftAt; if (la >= 0 && la < 0.5) sk.mFlap = Math.min(sk.mFlap, mix(1.42, 0.5, Math.sin(Math.PI * la / 0.5)));
    } else if (t < T.LEAVE1) {
      sk.mPhase = 6;
      sk.mMorph = 1;
      // it always leaves to the upper right, whichever side the visit came from; from a flower left of the middle it comes forward first, so
      // it crosses in front of the crown and the dome, never through them (LEAVE_LEFT)
      const LL = LEAVE_LEFT, lk = clamp((LL.from - LAND[0]) / LL.span, 0, 1), lw = lk * clamp((LL.low - LAND[1]) / LL.lowSpan, 0, 1), fk = lk * (small ? LL.small : 1);
      for (let n = 0; n < LEAVE.length; n++) { const k = LEAVE[n]; key4(n, k[0], LAND[0] + (k[1] + lk * LL.dx[n]) * (small ? 0.8 : 1), LAND[1] + k[2] * (small ? 0.35 : 1) + lw * LL.up[n], LAND[2] + k[3] + fk * LL.fwd[n]); }
      catmull(FK, LEAVE.length, t, MP, 1, null); catmull(FK, LEAVE.length, t + 0.03, MP2, 1, null);
      const vx = MP2[0] - MP[0], vz = MP2[2] - MP[2], vy = MP2[1] - MP[1];
      let vyaw = sk.mYaw;
      if (Math.hypot(vx, vz) > 1e-4) vyaw = Math.atan2(vx, vz);
      const tk = sstep(T.VISIT1, T.VISIT1 + 0.35, t);
      sk.mYaw = angMix(landYaw(sk), vyaw, tk);
      pitchUp = mix(LAND_PITCH[small], clamp(Math.atan2(vy, Math.hypot(vx, vz)), -0.5, 0.8) * 0.6, tk);
      const ph = (t - T.VISIT1) % 0.9;
      sk.mFlap = ph < 0.6 ? 0.65 + 0.8 * Math.sin(TAU * 2.6 * ph) : 0.3;
      MP[1] += 0.02 * Math.sin(TAU * 2.6 * ph) * sz;
      sk.mAlpha = 1 - sstep(T.VISIT1 + 0.55, T.LEAVE1 - 0.05, t);
    } else { sk.mAlpha = 0; sk.mPhase = 7; }
    // in the air and landed it turns at most TURN_MOST a step, so its heading never snaps (where its way doubles back over the crown)
    if (sk.mPhase >= 2) { const d = Math.atan2(Math.sin(sk.mYaw - yaw0), Math.cos(sk.mYaw - yaw0)); sk.mYaw = yaw0 + clamp(d, -TURN_MOST, TURN_MOST); }
    sk.mAt[0] = MP[0]; sk.mAt[1] = MP[1]; sk.mAt[2] = MP[2]; sk.mPitch = pitchUp;
    // wherever it is, it fades out before a wing could reach the canvas's faded edge (as the camera has drifted now)
    // (where its wings' tips are, as the camera has drifted now: it is born on the bed and flies up and away, so the foot never comes near)
    qYXZ(MQ2, -pitchUp, sk.mYaw, 0); compose(MM, 0, MP[0], MP[1], MP[2], MQ2, sz, sz, sz);
    const orbit = orbitAt(sk.clock, sk.drift);
    let edge = 0;
    for (let k = 0; k < 8; k++) {
      wingPoint(WP, k & 1 ? 1 : -1, k & 2 ? 1 : 0, 1, k & 4 ? 0.5 : -0.5, sk.mMorph, sk.mFlap);
      project(PRJ, MM[0] * WP[0] + MM[4] * WP[1] + MM[8] * WP[2] + MM[12], MM[1] * WP[0] + MM[5] * WP[1] + MM[9] * WP[2] + MM[13], MM[2] * WP[0] + MM[6] * WP[1] + MM[10] * WP[2] + MM[14], orbit, sk.aspect, small);
      edge = Math.max(edge, Math.abs(PRJ[0]), PRJ[1]);
    }
    const fade = 1 - sstep(EDGE_FADE[0], EDGE_FADE[1], edge);
    sk.mFade = sk.mPhase === 6 ? Math.min(sk.mFade, fade) : fade;   // leaving, once it has begun to fade it never comes back
    sk.mAlpha *= sk.mFade;
  }
  // A point of a wing in the monarch's own frame (the shader works out the same): side sd (1 or -1), fore (1) or hind (0), u along its span
  // (0 to 1), v across it (-0.5 to 0.5), for the morph and the flap.
  function wingPoint(out, sd, fore, u, v, morph, flap) {
    const span = mix(0.112, 0.15, fore), chord = mix(0.1, 0.088, fore), k = mix(0.36, 1.0, ease(morph));
    let qx = u * span * k, qy = v * chord * k;
    const r = mix(0, mix(-0.5, 0.42, fore), morph), c = Math.cos(r), s = Math.sin(r);
    const rx = c * qx - s * qy, ry = s * qx + c * qy; qx = rx; qy = ry + mix(0, mix(-0.012, 0.014, fore), morph);
    out[0] = sd * qx * Math.cos(flap); out[1] = qx * Math.sin(flap); out[2] = qy;
    return out;
  }

  // ── The visit ───────────────────────────────────────────────────────────────
  // How often the visit's code has run in this page, on any skull (visits laid, accents, clearings): so that a page can be shown to have
  // rehearsed a visit before its first knock (ran()).
  const RAN = { visits: 0, accents: 0, clearings: 0 };
  function ran() { return { visits: RAN.visits, accents: RAN.accents, clearings: RAN.clearings }; }
  // thump()'s, for each peak the machine hears: an accent while the set piece is on or in its rest, else a visit.
  function thump(sk, how) {
    sk.thumps++;
    if (sk.stage !== NONE || sk.clock < sk.restUntil) { accent(sk); return false; }
    visit(sk);
    return true;
  }
  // A visit: the draught (each flame bows as its front passes), the path laid, the monarch's flower picked; from the other side each time.
  function visit(sk) {
    const t = sk.clock;
    sk.stage = DRAUGHT; sk.thumpAt = t; sk.visits++; sk.accentsNow = 0; sk.lastAccent = t; RAN.visits++;
    sk.mirror = sk.visits % 2 === 1 ? 1 : -1;
    const H = heads(sk.small);
    // on the small page always the outer side head on the path's side, its wings over the backdrop; on the others the middle one first, then
    // another grown head each visit
    if (sk.small) sk.headPick = sk.mirror > 0 ? 4 : 3;
    else if (sk.visits === 1) sk.headPick = 0;
    else { let opts = 0; for (let h = 1; h < H.n; h++) if (sk.hGrow[h] > 0.6) opts++; let pick = 0; if (opts) { let want = (sk.visits * 3) % opts; for (let h = 1; h < H.n; h++) if (sk.hGrow[h] > 0.6) { if (want === 0) { pick = h; break; } want--; } } sk.headPick = pick; }
    for (let i = 0; i < 4; i++) { const c = CANDLES[i], u = draughtU(c.x, c.z, sk.mirror); let tt = 0; while (frontU(tt) < u && tt < 1) tt += 0.005; sk.fBowAt[i] = t + tt; sk.fBowSmall[i] = 0; }
    sk.gPassed.fill(0); sk.dried = 0; sk.cleared = 0; sk.liftAt = -9;
    layPath(sk);
  }
  // An accent: a smaller draught (the flames bow, no dimming), a short front down one side, the monarch's wings lifted once, a puff of
  // petals; at most one each ACCENT[0] s, ACCENT[1] for a set piece and its rest.
  function accent(sk) {
    if (sk.clock - sk.lastAccent < ACCENT[0] || sk.accentsNow >= ACCENT[1]) { sk.accentsHeld++; return; }
    const t = sk.clock;
    sk.accents++; sk.accentsNow++; sk.lastAccent = t; RAN.accents++;
    for (let i = 0; i < 4; i++) { sk.fBowAt[i] = t + 0.05 * i; sk.fBowSmall[i] = 1; }
    cascade(sk, sk.accents % 2 ? 1 : -1, 0.6, sk.wetMax, 0.7);
    sk.liftAt = t;
    shed(sk, 3 + Math.floor(rand(sk) * 4), 0, 1.2);
  }
  // The page stopped drawing for a while: the skull keeps what it has; if the shatter machine started again (`reset`), that is counted.
  function heedGap(sk, reset) {
    if (reset) sk.restarts++;
  }
  // The shatter machine (helix.js) hears the peaks, by DNA's rule, as Valentine's does: each peak it hears is thump()'s; none is shown it
  // until the mic has been on MIC_REARM since it last came on (kept for each machine); it starts again, whole, if the page stopped drawing
  // for a second while it was in pieces.
  let micOpens = 0;
  const micSeen = new WeakMap();
  function micOpening() { micOpens++; }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('timbre:mic', (e) => { if (e && e.detail && e.detail.state === 'acquiring') micOpening(); });
  const micOnFor = new WeakMap();
  function heedMachine(sk, machine, ask, how) {
    ask.reconnectS = Infinity;
    const anew = micSeen.has(machine) && micSeen.get(machine) !== micOpens;
    micSeen.set(machine, micOpens);
    const was = micOnFor.get(machine), on = !ask.live ? -1 : anew || was < 0 ? 0 : (was || 0) + ask.dt;
    micOnFor.set(machine, on);
    const peak = ask.peak;
    if (on < MIC_REARM) ask.peak = 0;
    const event = machine.step(ask);
    ask.peak = peak;
    if (event === 'shatter' || event === 'jostle') thump(sk, how);
    else if (event === 'reset') {
      heedGap(sk, true);
      if (ask.live) {
        const dt = ask.dt; ask.dt = MIC_REARM; ask.peak = 0; machine.step(ask);
        ask.dt = 0; ask.peak = on < MIC_REARM ? 0 : peak; const again = machine.step(ask);
        ask.dt = dt; ask.peak = peak;
        if (again === 'shatter') { thump(sk, how); return again; }
      }
    }
    return event;
  }
  // One step of the set piece: the icing matte and the voice let go; the welcome's front from the crown down and the hold (the welcome's
  // wetness kept to HOLD1), the clearing from the chin up; the path; the sequins glinting once as the welcome passes them; the voice eased
  // back in, then its rest.
  function setStep(sk) {
    const t = sk.clock, since = t - sk.thumpAt;
    if (sk.stage === NONE) {
      sk.matte = 0; sk.welK = 0; sk.welRun = 0; sk.welY = 2; sk.clearY = -1;
      sk.answer = settle(follow(sk.answer, 1, 4, 4) - 1) + 1;
      sk.back = sk.clock < sk.restUntil ? sstep(0, BACK, sk.clock - (sk.restUntil - REST)) : 1;
      return;
    }
    sk.stage = since < T.BIRTH0 ? DRAUGHT : since < T.BIRTH1 ? BIRTH : since < T.WEL0 ? FLIGHT : since < T.WEL1 ? WELCOME : since < T.HOLD1 ? HOLD : CLEARING;
    sk.matte = since < T.MATTE ? ease(since / T.MATTE) : since < T.ANSWER0 ? 1 : 1 - sstep(T.ANSWER0, T.ANSWER1, since);
    sk.answer = since < 0.05 ? 1 - since / 0.05 : since < T.ANSWER0 ? 0 : sstep(T.ANSWER0, T.ANSWER1, since);
    sk.back = 0;
    if (since >= T.ANSWER0 && !sk.dried) { dryAll(sk); sk.dried = 1; }
    sk.welK = since >= T.WEL0 && since < T.CLEAR1 ? 1 : 0;
    sk.welY = since < T.WEL0 ? 2 : mix(1.42, -0.05, clamp((since - T.WEL0) / (T.WEL1 - T.WEL0), 0, 1));
    sk.welRun = since >= T.WEL0 && since < T.WEL1 + 0.05 ? 1 : 0;
    sk.clearY = since < T.CLEAR0 ? -0.2 : mix(-0.1, 1.45, clamp((since - T.CLEAR0) / (T.CLEAR1 - T.CLEAR0), 0, 1));
    pathStep(sk);
    if (since >= T.CLEAR0 && !sk.cleared) { clearPath(sk); sk.cleared = 1; }
    if (sk.welRun) for (let i = 0; i < SEQUINS.n; i++) if (!sk.gPassed[i] && sk.welY < SEQUINS.fy[i]) { sk.gPassed[i] = 1; glint(sk, i); }
    if (since >= T.ANSWER1) { sk.stage = NONE; sk.restUntil = t + REST; sk.answer = 1; sk.matte = 0; sk.welK = 0; sk.welRun = 0; sk.welY = 2; sk.clearY = -1; sk.resumes++; sk.back = 0; }
  }
  // A sequin glints: at most once each FRONT[2] s.
  function glint(sk, i) { const t = sk.clock; if (t - sk.gLast[i] >= FRONT[2]) { sk.gAt[i] = t; sk.gLast[i] = t; sk.glints++; } }

  // ── One step of the skull ───────────────────────────────────────────────────
  // how: { mic, idle, level, flame, slow, kick, beat (and beatLevel: the level at the syllable), bands (eight runs), treble, pitch, told,
  // clear, density, pattern, flicker, drift, sens }.
  function stepSkull(sk, how) {
    sk.clock += STEP; sk.n++;
    if (how.aspect > 0) sk.aspect = how.aspect;
    voiceStep(sk, how);
    hear(sk, how);
    looks(sk, how);
    levels(sk, how);
    setStep(sk);
    placesStep(sk, how);
    frontsStep(sk);
    if (how.beat) {
      const lv = how.beatLevel === undefined ? how.level : how.beatLevel;
      sk.beats++;
      if (how.mic && sk.answer > 0.5) {
        beatFronts(sk);
        puff(sk, clamp(0.45 + 0.7 * lv, 0.4, 1.1) * sk.answer);
        // music: mirrored fronts from the forehead flower down both sides
        if (sk.music > 0.3 && sk.clock - sk.cascAt >= FRONT[2]) { sk.cascAt = sk.clock; cascade(sk, 0, 0, TEMP[4] * sk.wetMax, 0.9); }
        // a loud syllable throws a handful from the voiced side
        if (lv > 0.85 && sk.sea > 0.6 && sk.densityK > 2 && sk.clock - sk.handAt > 0.5) { sk.handAt = sk.clock; sk.handfuls++; shed(sk, 4 + Math.floor(rand(sk) * 5), sk.music > 0.5 ? 0 : sk.side, 1.4); }
        // sequins glint with the sibilants, at most once each 0.6 s
        if (sk.sparkle > 0.3) for (let i = 0; i < SEQUINS.n; i++) if (rand(sk) < 0.15 * sk.sparkle) glint(sk, i);
      }
      how.beat = false;
    }
    cascadesStep(sk);
    // the crown sheds with the level from the voiced side (music from both); now and then in silence
    if (sk.densityK > 1 && (how.mic || how.idle)) {
      const lv = how.mic ? sk.sea * sk.answer : 0;
      sk.shedAcc += pw(SHED, sk.densityK) * (0.25 + 4.75 * sstep(0.05, 0.9, lv)) * STEP * (sk.small ? 0.4 : 1);
      if (sk.shedAcc >= 1) { sk.shedAcc -= 1; shed(sk, 1, sk.music > 0.5 || lv < 0.05 ? 0 : sk.side, 1); }
    }
    idleStep(sk, how);
    flamesStep(sk, how);
    // the heads grow in and out with Petal density, but the one the monarch perches on is held from the knock until it leaves
    const shownH = headsShown(sk.densityK), held = sk.stage !== NONE && sk.clock - sk.thumpAt < T.VISIT1 ? sk.headPick : -1;
    for (let h = 0; h < 11; h++) { const want = h < shownH - 0.5 || h === held ? 1 : 0; sk.hGrow[h] = toward(sk.hGrow[h], want, 1 - Math.exp(-GROW_RATE * STEP)); }
    petalsStep(sk);
    monarchStep(sk);
  }
  // Take the steps that are due after `dt` seconds: a step once half of it is due, six at most (what is left of a longer frame is let go).
  function advance(sk, dt, how) {
    sk.left += dt;
    let n = 0;
    while (sk.left >= STEP / 2 && n < STEPS_MAX) { stepSkull(sk, how); sk.left -= STEP; n++; }
    if (sk.left >= STEP / 2) sk.left = 0;
    return n;
  }
  const SILENT = new Float64Array(VOICES);
  // The visit's code run once on the scene's own skull as it is built (a knock, its steps, an accent, the clearing), so that the first real
  // knock is not the first time it runs (the spike's first knock cost a 6.5 ms frame). The caller lays the skull again after it.
  function rehearse(sk) {
    const how = { mic: true, idle: false, level: 0.5, flame: 0.5, slow: 0.3, kick: 0, beat: false, bands: SILENT, treble: 0.2, pitch: 0.5, told: true, clear: 1, density: 100, pattern: 50, flicker: 100, drift: 1, sens: 50 };
    snapLooks(sk, how);
    for (let i = 0; i < 12; i++) { how.beat = i % 4 === 0; how.beatLevel = 0.95; stepSkull(sk, how); }
    thump(sk, how);
    // through each stage of the visit, three steps at each moment (the clock set there), with an accent in the hold
    for (const at of [0.1, 0.3, 0.5, 0.75, 0.95, 1.3, 1.9, 2.5, 2.8, 3.3, 4.2, 5.95, 6.4, 7.0, 7.6, 8.5, 8.95]) {
      sk.clock = sk.thumpAt + at;
      for (let i = 0; i < 3; i++) { if (i === 1 && at === 4.2) thump(sk, how); stepSkull(sk, how); }
    }
    return sk.visits;
  }

  // ── What is drawn ───────────────────────────────────────────────────────────
  const LIG_MAX = 2600, LEAF_MAX = 24;
  // The arrays and numbers dress() fills: the icing's uniforms (each place's fronts and beads, the welcome and the clearing, the cascades,
  // the idle wave, the passing sheen, the rest colours, the wet colours, the look, the blanco sheen, the glow); the candles' matrices, the
  // flames' lean, height, shiver and dim, the four lights; the sequins' glints; the crown's ligules and leaves (laid again only when the
  // heads or the page change); the petals; the monarch's matrix and its morph, flap and fade; the smoke.
  function createSheet() {
    return {
      orbit: 0, time: 0, small: 0,
      pa: new Float32Array(4 * PLACES), pb: new Float32Array(4 * PLACES), set: new Float32Array(4), casc0: new Float32Array(4), casc1: new Float32Array(4),
      idle: new Float32Array(4), sheen: new Float32Array(4), rest: new Float32Array(4), wetK: new Float32Array(4), look: new Float32Array(4), blanco: new Float32Array(4), glowK: 0, ruffle: 0,
      candleM: new Float32Array(64), flameM: new Float32Array(64), fl: new Float32Array(16), fl2: new Float32Array(16), cp: new Float32Array(16), lightOn: new Uint8Array(4),
      seqG: new Float32Array(SEQ_MAX), seqN: 0,
      ligM: new Float32Array(16 * LIG_MAX), ligI: new Float32Array(4 * LIG_MAX), ligN: 0, leafM: new Float32Array(16 * LEAF_MAX), leafN: 0, ligKey: -1, ligLaid: 0, buds: 0,
      pA: new Float32Array(4 * POOL), pB: new Float32Array(4 * POOL), pC: new Float32Array(4 * POOL), pN: 0,
      monM: new Float32Array(16), morph: 0, flap: 1.4, alpha: 0,
      wA: new Float32Array(4 * WISPS), wB: new Float32Array(4 * WISPS), wN: 0,
    };
  }
  const QA = new Float64Array(4), QB = new Float64Array(4), VX = new Float64Array(3), VY = new Float64Array(3), VZ = new Float64Array(3), VX2 = new Float64Array(3), VZ2 = new Float64Array(3);
  const O6 = [0, 0, 0, 0, 0, 0];
  const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };
  const set3 = (v, x, y, z) => { v[0] = x; v[1] = y; v[2] = z; return v; };
  // the crown's own generator, started again at each layout (the same seq() as everything laid out once, kept in one place)
  const LIG_R = { a: 0, next: () => { LIG_R.a = (LIG_R.a + 0x6D2B79F5) >>> 0; let t = LIG_R.a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } };
  const T1 = new Float64Array(3), T2 = new Float64Array(3), D3 = new Float64Array(3), M3 = new Float64Array(3);
  // The crown laid out for the heads shown (each grown by its growth) and the page, into out: its ligules (ruffled pompoms of them laid over
  // a ball like overlapping scales, each leaning downhill from the head's top, twisted a little; and the buds' green ones), its leaves.
  function ligules(out, sk) {
    const small = sk.small, H = heads(small); LIG_R.a = (SEED + 31) >>> 0; const r = LIG_R.next;
    const ligK = sk.densityK > 50 && !small ? 1 - 0.1 * (sk.densityK - 50) / 50 : 1;
    const sizeK = small ? 1 : 0.8 + 0.2 * Math.min(1, sk.densityK / 50);
    const M = out.ligM, I = out.ligI;
    let n = 0;
    const tag = (kind, ao, ph) => { I[4 * n] = kind; I[4 * n + 1] = ao; I[4 * n + 2] = ph; I[4 * n + 3] = 0; n++; };
    for (let h = 0; h < H.n; h++) {
      const g = small ? 1 : sk.hGrow[h];
      if (g < 0.02) continue;
      const R = H.size[h] * 0.5 * sizeK * g, c = H.c[h], up = H.axis[h];
      const t1 = norm3(set3(T1, -up[1], up[0], 0)), t2 = norm3(set3(T2, up[1] * t1[2] - up[2] * t1[1], up[2] * t1[0] - up[0] * t1[2], up[0] * t1[1] - up[1] * t1[0]));
      const N = Math.round((small ? 90 : 210) * Math.pow(H.size[h] / (small ? 0.34 * 1.3 : 0.34), 2) / (ligK * ligK));
      for (let kk = 0; kk < N && n < LIG_MAX; kk++) {
        const hh = 1 - (kk + 0.5) / N * 1.45, rr = Math.sqrt(Math.max(0, 1 - hh * hh)), ph = kk * 2.39996 + h, cp = Math.cos(ph), sp = Math.sin(ph);
        const d = norm3(set3(D3, up[0] * hh + (t1[0] * cp + t2[0] * sp) * rr, up[1] * hh + (t1[1] * cp + t2[1] * sp) * rr, up[2] * hh + (t1[2] * cp + t2[2] * sp) * rr));
        const du = d[0] * up[0] + d[1] * up[1] + d[2] * up[2];
        const m = set3(M3, -(up[0] - d[0] * du), -(up[1] - d[1] * du), -(up[2] - d[2] * du));
        if (m[0] * m[0] + m[1] * m[1] + m[2] * m[2] < 1e-4) set3(m, t1[0] * cp + t2[0] * sp, t1[1] * cp + t2[1] * sp, t1[2] * cp + t2[2] * sp);
        norm3(m);
        const lean = 0.3 + 0.35 * r();
        VY[0] = d[0] * (1 - lean) + m[0] * lean; VY[1] = d[1] * (1 - lean) + m[1] * lean; VY[2] = d[2] * (1 - lean) + m[2] * lean; norm3(VY);
        const dy = d[0] * VY[0] + d[1] * VY[1] + d[2] * VY[2];
        VZ[0] = d[0] - VY[0] * dy; VZ[1] = d[1] - VY[1] * dy; VZ[2] = d[2] - VY[2] * dy; norm3(VZ);
        VX[0] = VY[1] * VZ[2] - VY[2] * VZ[1]; VX[1] = VY[2] * VZ[0] - VY[0] * VZ[2]; VX[2] = VY[0] * VZ[1] - VY[1] * VZ[0];
        const tw = (r() - 0.5) * 1.1, ct = Math.cos(tw), st = Math.sin(tw);
        for (let a = 0; a < 3; a++) { VX2[a] = VX[a] * ct + VZ[a] * st; VZ2[a] = VZ[a] * ct - VX[a] * st; }
        const b = 0.38 + 0.12 * r(), len = R * (0.5 + 0.16 * r()) * ligK, wid = len * (0.82 + 0.2 * r());
        const ao = (0.6 + 0.4 * sstep(-0.45, 0.85, hh)) * (0.86 + 0.14 * r());
        basisM(M, 16 * n, VX2, VY, VZ2, wid, len, wid, c[0] + d[0] * R * b, c[1] + d[1] * R * b, c[2] + d[2] * R * b);
        tag(0, ao, r());
      }
    }
    // the buds (more with Petal density) between the heads, tight green clusters
    let buds = 0;
    const budAt = small ? [[11, 0.5]] : [[30, 0.6], [-30, 0.6], [62, 0.9], [-62, 0.9]];
    for (const [ang, need] of budAt) {
      if (!small && sk.densityK / 100 < need - 0.5) continue;
      const aa = ang * RAD; alongDir(Math.sin(aa), Math.cos(aa), 0.05, O6);
      const bx = O6[0] + O6[3] * 0.05, by = O6[1] + O6[4] * 0.05, bz = O6[2] + O6[5] * 0.05;
      for (let kk = 0; kk < 16 && n < LIG_MAX; kk++) {
        const ph = kk * 2.39996, hh = 1 - kk / 16 * 1.2, rr = Math.sqrt(Math.max(0, 1 - hh * hh));
        const d = norm3(set3(D3, O6[3] * hh + Math.cos(ph) * rr * 0.7, O6[4] * hh + Math.sin(ph) * rr * 0.5, O6[5] * hh + Math.sin(ph) * rr * 0.6));
        const len = 0.05 * (small ? 1.4 : 1), twist = r() * TAU;
        qUp(QA, d[0], d[1], d[2]); qAxis(QB, 1, 0, 0, 0.6); qMul(QA, QA, QB); qAxis(QB, d[0], d[1], d[2], twist); qMul(QA, QB, QA);
        compose(M, 16 * n, bx, by, bz, QA, len * 0.58, len, len * 0.58);
        tag(1, 0.8, r());
      }
      buds++;
    }
    out.ligN = n; out.buds = buds;
    // the leaves: fern-like fronds between the heads and beyond the end ones
    let shownTo = 60;
    if (!small) { let most = 0, any = false; for (let h = 0; h < H.n; h++) if (sk.hGrow[h] > 0.3) { any = true; most = Math.max(most, Math.abs(H.ang[h])); } if (any) shownTo = most; } else shownTo = 90;
    let nl = 0;
    for (const ang of (small ? [-60, -33, 33, 60] : [-88, -74, -61, -46, -28, -10, 10, 28, 46, 61, 74, 88])) {
      if (Math.abs(ang) > shownTo + 14 || nl >= LEAF_MAX) continue;
      const aa = ang * RAD; alongDir(Math.sin(aa), Math.cos(aa), 0.12, O6);
      const a = norm3(set3(D3, Math.sin(aa) * 0.8 + O6[3] * 0.3, Math.cos(aa) * 0.8 + O6[4] * 0.3, 0.45 + O6[5] * 0.2));
      qUp(QA, a[0], a[1], a[2]); qAxis(QB, a[0], a[1], a[2], (ang > 0 ? -1 : 1) * 0.4 + hash01(nl, 4) * 0.6); qMul(QA, QB, QA);
      const ls = (small ? 0.2 : 0.13) * (0.85 + 0.3 * hash01(nl, 8));
      compose(out.leafM, 16 * nl, O6[0] - O6[3] * 0.01, O6[1] - O6[4] * 0.01, O6[2] - O6[5] * 0.01, QA, ls, ls, ls);
      nl++;
    }
    out.leafN = nl; out.ligLaid++;
  }
  // The crown's layout key: the density rounded, each head's growth in fiftieths, the page.
  function ligKeyOf(sk) {
    let g = 0; for (let h = 0; h < 11; h++) g += Math.round(sk.hGrow[h] * 50);
    return Math.round(sk.densityK) + g * 1000 + (sk.small ? 1e7 : 0);
  }
  const L_LOW = lin([255, 236, 200]), L_HIGH = lin([222, 236, 255]);
  const MQ = new Float64Array(4);
  // What the skull looks like now, into out: every number three.js is handed.
  function dress(out, sk) {
    const t = sk.clock, small = sk.small;
    out.orbit = orbitAt(t + sk.left, sk.drift); out.time = t % 1000; out.small = small;
    // the candles: all four, or the tall two (the short ones put far under the bed), their flames on their wicks
    const fs = FLAME_H * (small ? FLAME_SMALL : 1);
    QA[0] = 0; QA[1] = 0; QA[2] = 0; QA[3] = 1;
    for (let i = 0; i < 4; i++) {
      const c = CANDLES[i], on = !small || i < 2;
      compose(out.candleM, 16 * i, c.x, on ? 0 : -50, c.z, QA, c.r, c.h, c.r);
      compose(out.flameM, 16 * i, c.x, on ? c.h * WICK + 0.012 : -50, c.z, QA, fs, fs, fs);
      out.lightOn[i] = on ? 1 : 0;
      out.fl[4 * i] = Math.sin(sk.fAx[i]); out.fl[4 * i + 1] = Math.sin(sk.fAz[i]); out.fl[4 * i + 2] = sk.fH[i]; out.fl[4 * i + 3] = sk.fShiver[i];
      out.fl2[4 * i] = sk.fDim[i]; out.fl2[4 * i + 1] = hash01(i, 77); out.fl2[4 * i + 2] = 1; out.fl2[4 * i + 3] = 0;
      out.cp[4 * i] = c.x + sk.fAx[i] * fs * 0.5; out.cp[4 * i + 1] = c.h * WICK + 0.012 + fs * 0.5 * sk.fH[i]; out.cp[4 * i + 2] = c.z + sk.fAz[i] * fs * 0.5;
      out.cp[4 * i + 3] = on ? CANDLE_I * sk.fLight[i] : 0;
    }
    // the icing
    for (let p = 0; p < PLACES; p++) {
      out.pa[4 * p] = sk.g1[p]; out.pa[4 * p + 1] = sk.drying[p] ? sk.d[p] : 0; out.pa[4 * p + 2] = sk.e[p]; out.pa[4 * p + 3] = sk.g2[p];
      out.pb[4 * p] = sk.bs[2 * p]; out.pb[4 * p + 1] = sk.bk[2 * p]; out.pb[4 * p + 2] = sk.bs[2 * p + 1]; out.pb[4 * p + 3] = sk.bk[2 * p + 1];
    }
    out.set[0] = sk.welY; out.set[1] = sk.clearY; out.set[2] = sk.welK; out.set[3] = sk.welRun;
    out.casc0[0] = sk.cY[0]; out.casc0[1] = sk.cK[0]; out.casc0[2] = sk.cSide[0]; out.casc0[3] = sk.cLow[0];
    out.casc1[0] = sk.cY[1]; out.casc1[1] = sk.cK[1]; out.casc1[2] = sk.cSide[1]; out.casc1[3] = sk.cLow[1];
    out.idle[0] = sk.idleY; out.idle[1] = sk.idleK; out.idle[2] = sk.idleWarm; out.idle[3] = 0;
    out.sheen[0] = sk.sheenLine; out.sheen[1] = sk.sheenS; out.sheen[2] = sk.sheenK; out.sheen[3] = 0;
    out.rest[0] = sk.restWarm; out.rest[1] = sk.restCool; out.rest[2] = 1; out.rest[3] = sk.matte;
    const wm = sk.wetMax, pk = sk.pattern;
    out.wetK[0] = Math.max(sk.restWarm, sk.warmW * wm); out.wetK[1] = Math.max(sk.restCool, sk.coolW * wm); out.wetK[2] = TEMP[4] * wm; out.wetK[3] = Math.max(wm, sk.restWarm);
    out.look[0] = 0.55 + 0.45 * sstep(0, 100, pk) + (pk < 20 ? 0.1 : 0); out.look[1] = pk > 50 ? 1 + 0.3 * (pk - 50) / 50 : 1; out.look[2] = 1; out.look[3] = 0.55 * sstep(0.05, 0.85, sk.sea) * sk.answer;
    const blanco = 1 - sstep(0, 18, pk);
    out.blanco[0] = mix(L_LOW[0], L_HIGH[0], sk.sp); out.blanco[1] = mix(L_LOW[1], L_HIGH[1], sk.sp); out.blanco[2] = mix(L_LOW[2], L_HIGH[2], sk.sp); out.blanco[3] = blanco * 0.7;
    out.glowK = 0.22 * sstep(0, 50, pk) * (pk > 50 ? 1 + (pk - 50) / 50 : 1);
    // the sequins: a glint lasts 0.3 s
    out.seqN = small ? 1 : SEQUINS.n;
    for (let i = 0; i < SEQ_MAX; i++) { const a = t - sk.gAt[i]; out.seqG[i] = a >= 0 && a < 0.3 ? Math.sin(Math.PI * a / 0.3) : 0; }
    // the crown
    out.ruffle = clamp(sk.sparkle * 1.2 * sk.answer + 0.15 * sk.music * sk.kick, 0, 1);
    const key = ligKeyOf(sk);
    if (key !== out.ligKey) { out.ligKey = key; ligules(out, sk); }
    // the petals
    const pa = out.pA, pb = out.pB, pc = out.pC, size = PETAL.len * (small ? PETAL.smallK : 1), n = Math.max(sk.beds, sk.top);
    for (let i = 0; i < n; i++) {
      const st = sk.pSt[i];
      let sc, vis = 1;
      if (st === 1) sc = sk.pGrow[i];
      else if (st === 0) sc = 0;
      else { sc = st === 4 ? PETAL.pathK : 1; vis = sk.pVis[i]; }
      if (vis <= 0) sc = 0;
      pa[4 * i] = sk.pX[i]; pa[4 * i + 1] = sk.pY[i]; pa[4 * i + 2] = sk.pZ[i]; pa[4 * i + 3] = sc * size * (0.85 + 0.15 * sk.pEdge[i]);
      const q = st === 1 ? sk.pHq : sk.pQ;
      pb[4 * i] = q[4 * i]; pb[4 * i + 1] = q[4 * i + 1]; pb[4 * i + 2] = q[4 * i + 2]; pb[4 * i + 3] = q[4 * i + 3];
      pc[4 * i] = sk.pHue[i]; pc[4 * i + 1] = sk.pEdge[i]; pc[4 * i + 2] = vis; pc[4 * i + 3] = st === 4 ? 1 : 0;
    }
    for (let i = n; i < out.pN; i++) { pa[4 * i + 3] = 0; pc[4 * i + 2] = 0; }
    out.pN = n;
    // the monarch
    qYXZ(MQ, -sk.mPitch, sk.mYaw, 0);
    compose(out.monM, 0, sk.mAt[0], sk.mAt[1], sk.mAt[2], MQ, MON[small], MON[small], MON[small]);
    out.morph = sk.mMorph; out.flap = sk.mFlap; out.alpha = sk.mAlpha;
    // the smoke
    let wn = 0;
    for (let j = 0; j < WISPS; j++) {
      const a = (t - sk.wAt[j]) / WISP[3]; if (a < 0 || a >= 1) continue;
      out.wA[4 * wn] = sk.wX[j]; out.wA[4 * wn + 1] = sk.wY[j]; out.wA[4 * wn + 2] = sk.wZ[j]; out.wA[4 * wn + 3] = Math.sin(Math.PI * a) * 0.8;
      out.wB[4 * wn] = a; out.wB[4 * wn + 1] = j; out.wB[4 * wn + 2] = 0; out.wB[4 * wn + 3] = 0;
      wn++;
    }
    out.wN = wn;
    return out;
  }

  // ── The scene's shaders ─────────────────────────────────────────────────────
  const glf = (v) => { const s = String(v); return /[.e]/.test(s) ? s : s + '.0'; };
  const L3 = (h) => lin(hex(h)).map((v) => v.toFixed(4)).join(',');
  const MASKS = `
    uniform vec2 uRes;
    // Whatever the drift and Scene placement do, everything fades out over the last of the canvas itself, so nothing is cut by its edge.
    float canvasMask(vec2 fc) { vec2 s = fc / uRes, a = vec2(${glf(CANVAS_FADE[0])}, ${glf(CANVAS_FADE[2])}), b = a + vec2(${glf(CANVAS_FADE[1])}, ${glf(CANVAS_FADE[3])}), m = smoothstep(a, b, s) * (1.0 - smoothstep(1.0 - b, 1.0 - a, s)); return m.x * m.y; }`;
  const NOISE_GLSL = `
    float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float hash13(vec3 p3) { p3 = fract(p3 * 0.1031); p3 += dot(p3, p3.zyx + 31.32); return fract((p3.x + p3.y) * p3.z); }
    float vnoise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float a = mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y);
      float b = mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y);
      return mix(a, b, f.z); }`;
  // The icing's state at a point s of a line (piped in the stretch o of its place's progress): how wet (the voice's hand along the place's
  // lines one after another, and a syllable's fresh gloss; the welcome from the
  // crown down and the clearing from the chin up; music's and an accent's cascades; the idle wave and its wake; the passing sheen), how
  // much colour, a fresh gloss's sheen, and how near the travelling tip it is (the freshest icing); and how far it is raised (the nozzle's
  // bead at each travelling tip, the syllables' beads, the welcome's band and the beads it plops).
  const ICE_GLSL = `
    uniform vec4 uPA[${PLACES}];
    uniform vec4 uPB[${PLACES}];
    uniform vec4 uSet, uCasc0, uCasc1, uIdle, uSheen, uRest, uWetK, uLook;
    float sq(float x) { return x * x; }
    float lineS(float g, vec2 o) { return (g - o.x) / max(1e-6, o.y - o.x); }
    float iceWetVoice(int p, float s, float L, vec2 o) {
      vec4 a = uPA[p];
      float e = 0.008 / L, f1 = lineS(a.x, o), fd = lineS(a.y, o), fe = lineS(a.z, o);
      float w1 = a.x > 0.0 ? 1.0 - smoothstep(f1 - e, f1 + 0.25 * e, s) : 0.0;
      float w2 = a.z > 0.0 ? smoothstep(fd - e, fd + e, s) * (1.0 - smoothstep(fe - 0.25 * e, fe + e, s)) : 0.0;
      return max(w1, w2);
    }
    float iceCasc(vec4 c, float fx, float fy) {
      if (c.y <= 0.001) return 0.0;
      float side = abs(c.z) < 0.5 ? 1.0 : step(0.0, fx * c.z);
      float band = smoothstep(c.x - 0.02, c.x + 0.01, fy) * (1.0 - smoothstep(c.x + 0.2, c.x + 0.34, fy));
      return c.y * band * side * (1.0 - step(1.17, fy)) * step(c.w, fy);
    }
    float idleBand(float fy) { float d = fy - uIdle.x; return uIdle.y * (d >= 0.0 ? exp(-sq(d / ${glf(IDLE_WAVE[2])})) : exp(-sq(d / ${glf(IDLE_WAVE[3])}))); }
    vec4 iceState(vec4 ln, vec4 fc, vec2 o) {
      int p = int(ln.x + 0.5);
      float s = ln.y, cls = ln.z, L = max(fc.w, 0.02), fx = fc.x, fy = fc.y;
      float warm = (cls > 0.5 && cls < 2.5) ? 1.0 : 0.0, cool = (cls > 2.5 && cls < 4.5) ? 1.0 : 0.0, border = step(4.5, cls);
      float wv = p < ${PLACES} ? iceWetVoice(p, s, L, o) * (1.0 - uRest.w) : uLook.w;
      float ww = uSet.z * smoothstep(uSet.x - 0.012, uSet.x + 0.012, fy) * smoothstep(uSet.y - 0.03, uSet.y + 0.03, fy);
      float wc = max(iceCasc(uCasc0, fx, fy), iceCasc(uCasc1, fx, fy));
      float wi = idleBand(fy);
      float wsn = abs(ln.w - uSheen.x) < 0.5 ? uSheen.z * exp(-sq((s - uSheen.y) * L / 0.04)) : 0.0;
      float w = max(max(wv, ww), max(wc, max(wi, wsn)));
      float tone = warm + cool;
      float rest = warm * uRest.x + cool * uRest.y;
      float idleTone = uIdle.z < 0.5 ? warm + ${glf(IDLE_WAVE[4])} * cool : cool + ${glf(IDLE_WAVE[4])} * warm;
      float amt = max(rest, max(wv * (warm * uWetK.x + cool * uWetK.y), max(ww * uWetK.w * tone, max(wc * uWetK.z * tone, wi * idleTone * uWetK.w))));
      amt = mix(amt, uRest.z, border);
      float sh = 0.0, fr = 0.0;
      if (p < ${PLACES}) {
        vec4 a = uPA[p];
        float f2 = lineS(a.w, o), f1 = lineS(a.x, o);
        sh = (a.w > 0.0 && f2 > 0.0 && f2 < 1.0) ? exp(-sq((s - f2) * L / 0.018)) * (1.0 - uRest.w) : 0.0;
        fr = (a.x > 0.0 && f1 > 0.0 && f1 < 1.0 && s <= f1) ? exp(-sq((f1 - s) * L / 0.05)) * (1.0 - uRest.w) : 0.0;
      }
      return vec4(w, amt, sh, fr);
    }
    float iceBump(vec4 ln, vec4 fc, vec2 o) {
      int p = int(ln.x + 0.5);
      float s = ln.y, L = max(fc.w, 0.02), fy = fc.y, kind = fc.z;
      float b = 0.0;
      if (p < ${PLACES}) {
        vec4 a = uPA[p], bb = uPB[p];
        float f1 = lineS(a.x, o), f2 = lineS(a.w, o), b0 = lineS(bb.x, o), b1 = lineS(bb.z, o);
        if (a.x > 0.0 && f1 > 0.0 && f1 < 1.0) b = max(b, ${glf(TIP)} * exp(-sq((s - f1) * L / 0.012)));
        if (a.w > 0.0 && f2 > 0.0 && f2 < 1.0) b = max(b, 0.1 * exp(-sq((s - f2) * L / 0.012)));
        if (b0 > 0.0 && b0 < 1.0) b = max(b, bb.y * uLook.y * exp(-sq((s - b0) * L / 0.011)));
        if (b1 > 0.0 && b1 < 1.0) b = max(b, bb.w * uLook.y * exp(-sq((s - b1) * L / 0.011)));
        b *= 1.0 - uRest.w;
      }
      float wf = uSet.w * exp(-sq((fy - uSet.x) / 0.016));
      b = max(b, 0.14 * wf);
      if (kind > 0.5 && kind < 1.5) b = max(b, 0.45 * wf * uLook.y);
      return b;
    }
    float iceRaise(vec4 st, vec4 ln, vec4 fc, vec2 o) { return 1.0 + 0.15 * st.x + iceBump(ln, fc, o) + 0.12 * st.w; }
    vec3 iceColour(int ci) {
      return ci == 1 ? vec3(${L3(C.rose)}) : ci == 2 ? vec3(${L3(C.mari)}) : ci == 3 ? vec3(${L3(C.turq)}) : ci == 4 ? vec3(${L3(C.viol)}) : ci == 5 ? vec3(${L3(C.border)}) : vec3(${L3(C.white)});
    }`;
  const QROT_GLSL = 'vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }';
  // The monarch: one mesh (four wings and the body), the wings' shape from petals to wings by uMorph, flapping by uFlap; its own light (the
  // key, the fill, the sky, the four flames) and their light through the wing's cells from behind; its underside within 10% of its upper
  // side's luminance, so a flap is a change of shape, not of light. On the small page its veins and margin are bolder and its white spots
  // are left out, so the black margin reads at that size.
  const MON_VERT = `
    attribute vec4 aW;
    varying vec4 vW; varying vec3 vWP; varying vec3 vWN;
    uniform float uMorph, uFlap;
    vec2 rot2(vec2 q, float a) { float c = cos(a), s = sin(a); return vec2(c * q.x - s * q.y, s * q.x + c * q.y); }
    void main() {
      vec3 p, n;
      if (aW.y > 1.5) { p = position * smoothstep(0.25, 0.7, uMorph); n = normal; }
      else {
        float fore = 1.0 - aW.y;
        float span = mix(0.112, 0.15, fore), chord = mix(0.1, 0.088, fore);
        float k = mix(0.36, 1.0, smoothstep(0.0, 1.0, uMorph));
        vec2 q = vec2(aW.z * span, aW.w * chord) * k;
        q = rot2(q, mix(0.0, mix(-0.5, 0.42, fore), uMorph));
        q.y += mix(0.0, mix(-0.012, 0.014, fore), uMorph);
        float a = uFlap, sd = aW.x;
        p = vec3(sd * q.x * cos(a), q.x * sin(a), q.y);
        n = vec3(-sd * sin(a), cos(a), 0.0);
      }
      vec4 wp = modelMatrix * vec4(p, 1.0);
      vWP = wp.xyz; vWN = normalize(mat3(modelMatrix) * n); vW = aW;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`;
  const MON_FRAG = `
    ${MASKS}
    varying vec4 vW; varying vec3 vWP; varying vec3 vWN;
    uniform float uMorph, uAlpha, uTrans, uBold;
    uniform vec3 uKeyDir, uKeyC, uFillDir, uFillC, uSkyC, uGndC, uCC, uCam;
    uniform vec4 uCP[4];
    float sq(float x) { return x * x; }
    void main() {
      if (uAlpha < 0.003) discard;
      float which = vW.y, u = vW.z, v = vW.w;
      vec3 alb, albU; float clearK = 0.0;
      if (which > 1.5) { alb = vec3(${L3(C.black)}); albU = alb; }
      else {
        float fore = 1.0 - which;
        float fp = sq((u - 0.5) / 0.5) + sq(v / (0.18 + 0.14 * smoothstep(0.0, 0.5, u))) - 1.0;
        float fw = fore > 0.5 ? sq((u - 0.52) / 0.5) + sq((v - 0.08 * u) / (0.5 - 0.2 * u)) - 1.0
                              : sq((u - 0.46) / 0.5) + sq((v + 0.02) / 0.47) - 1.0;
        float f = mix(fp, fw, smoothstep(0.1, 0.9, uMorph));
        if (f > 0.0) discard;
        float r = length(vec2(u, v * 1.3)), ph = atan(v, max(u, 1e-3));
        float drawn = smoothstep(r - 0.06, r + 0.06, uMorph * 1.5 - 0.35);
        float vw = 1.0 + 0.6 * uBold, vein = 0.0;
        for (int k = 0; k < 7; k++) { float pk = -0.95 + 0.3 * float(k) + 0.05 * fore; vein = max(vein, smoothstep(0.024 * vw, 0.01 * vw, abs(ph - pk) * r)); }
        vein *= smoothstep(0.1, 0.2, r);
        vein = max(vein, smoothstep(0.022 * vw, 0.008 * vw, abs(r - 0.52)) * step(abs(ph + 0.15), 0.42));
        float margin = smoothstep(-0.3 - 0.12 * uBold, -0.22 - 0.12 * uBold, f);
        float row1 = smoothstep(-0.2, -0.17, f) * (1.0 - smoothstep(-0.14, -0.11, f));
        float row2 = smoothstep(-0.085, -0.06, f) * (1.0 - smoothstep(-0.04, -0.02, f));
        float dots = (smoothstep(0.3, 0.16, abs(fract(ph * 6.5) - 0.5)) * row1 + smoothstep(0.3, 0.16, abs(fract(ph * 9.0 + 0.5) - 0.5)) * row2) * (1.0 - uBold);
        vec3 petal = mix(vec3(${L3(C.p0)}), vec3(${L3(C.p1)}), 0.4);
        vec3 c = mix(petal, vec3(${L3(C.mon)}), smoothstep(0.2, 0.9, uMorph));
        float black = max(vein, margin) * drawn;
        c = mix(c, vec3(${L3(C.black)}), black);
        c = mix(c, vec3(${L3(C.spot)}), dots * margin * drawn);
        alb = c;
        vec3 cu = mix(petal, vec3(${L3(C.under)}), smoothstep(0.2, 0.9, uMorph));
        cu = mix(cu, vec3(${L3(C.black)}) * 1.6 + 0.02, max(vein * 0.85, margin) * drawn);
        cu = mix(cu, vec3(${L3(C.spot)}), dots * margin * drawn);
        albU = cu;
        clearK = 1.0 - black;
      }
      vec3 N = normalize(vWN);
      vec3 V = normalize(uCam - vWP);
      vec3 a = gl_FrontFacing ? alb : albU;
      vec3 Ns = dot(N, V) >= 0.0 ? N : -N;
      vec3 L = uSkyC * (0.5 + 0.5 * Ns.y) + uGndC * (0.5 - 0.5 * Ns.y);
      L += uKeyC * max(dot(Ns, uKeyDir), 0.0) + uFillC * max(dot(Ns, uFillDir), 0.0);
      vec3 Tr = vec3(0.0);
      for (int i = 0; i < 4; i++) {
        vec3 d = uCP[i].xyz - vWP; float dd = max(dot(d, d), 0.02); vec3 ld = d * inversesqrt(dd);
        L += uCC * uCP[i].w / dd * max(dot(Ns, ld), 0.0);
        float back = pow(max(dot(-ld, V), 0.0), 3.0) * max(dot(-Ns, ld), 0.0);
        Tr += uCC * uCP[i].w / dd * back;
      }
      // a thin wing: the key and the sky come through it from the far side, so seen from below (flying off) its cells glow, the veins stay dark
      Tr += (uKeyC * max(dot(-Ns, uKeyDir), 0.0) + uSkyC * 0.5 * max(-Ns.y, 0.0)) * 0.55;
      vec3 col = a * L * 0.3183 + a * Tr * clearK * uTrans;
      gl_FragColor = vec4(col, uAlpha * canvasMask(gl_FragCoord.xy));
    }`;
  const FLAME_VERT = `
    attribute float aPart; attribute vec4 iFl; attribute vec4 iFl2; uniform float uT;
    varying float vPart; varying vec3 vN; varying vec3 vV; varying float vY; varying float vDim;
    void main() {
      vec3 p = position;
      if (aPart < 0.5) {
        p.y *= iFl.z;
        float sh = iFl.w * 0.14 * p.y;
        p.x += sh * sin(uT * 31.0 + p.y * 9.0 + iFl2.y * 7.0);
        p.z += sh * 0.7 * sin(uT * 27.0 + p.y * 11.0 + iFl2.y * 3.0);
        float b = p.y * p.y / max(iFl.z, 0.3);
        p.x += iFl.x * b; p.z += iFl.y * b;
        p.y -= 0.3 * (iFl.x * iFl.x + iFl.y * iFl.y) * b;
      }
      vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
      vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = -mv.xyz; vY = position.y; vPart = aPart; vDim = iFl2.x;
      gl_Position = projectionMatrix * mv;
    }`;
  const FLAME_FRAG = `
    ${MASKS}
    varying float vPart; varying vec3 vN; varying vec3 vV; varying float vY; varying float vDim;
    void main() {
      float m = canvasMask(gl_FragCoord.xy);
      if (vPart > 0.5) { gl_FragColor = vec4(vec3(${L3(C.wick)}), m); return; }
      float f = abs(dot(normalize(vN), normalize(vV)));
      vec3 c = mix(vec3(${L3(C.rim)}) * 1.5, vec3(${L3(C.flame)}) * 2.4, smoothstep(0.1, 0.5, f));
      c = mix(c, vec3(${L3(C.core)}) * 3.4, smoothstep(0.55, 0.95, f) * (1.0 - smoothstep(0.2, 0.68, vY)));
      c *= mix(1.0, 0.75, smoothstep(0.7, 1.0, vY));
      gl_FragColor = vec4(c * (0.6 + 0.4 * vDim), m);
    }`;
  // A flame's glow in added light, on the flame's middle as it leans and grows, a little larger as it grows: as drawn (depth tested, its
  // middle rising with the flame) it adds as much light round a tall flame as round a short one (measured in the render suite), where one
  // of fixed size would add a fifth less.
  const HALO_VERT = `
    attribute vec4 iFl; attribute vec4 iFl2; uniform float uGlowSize; varying vec2 vQ; varying float vK;
    void main() {
      vec4 c = modelViewMatrix * instanceMatrix * vec4(iFl.x * 0.45, 0.42 * iFl.z, iFl.y * 0.45, 1.0);
      c.xy += position.xy * uGlowSize * (0.85 + 0.15 * iFl.z);
      vQ = position.xy * 2.0; vK = iFl2.x;
      gl_Position = projectionMatrix * c;
    }`;
  const HALO_FRAG = `
    ${MASKS}
    varying vec2 vQ; varying float vK; uniform float uFlameGlowK;
    void main() { float r2 = dot(vQ, vQ); float a = exp(-r2 * 4.0) * 0.85 + exp(-r2 * 26.0) * 0.7; gl_FragColor = vec4(vec3(${L3(C.glow)}) * a * vK * uFlameGlowK * canvasMask(gl_FragCoord.xy), 1.0); }`;
  // The icing's own vertex start: the tube raised as iceRaise says (the glow's below the same), its state handed on to the fragment.
  const ICE_BEGIN = 'vec4 iceS0 = iceState(aLine, aFace, aOrd); vec3 transformed = position + aOff * iceRaise(iceS0, aLine, aFace, aOrd); vLine = aLine; vFace = aFace; vOrd = aOrd;';
  const GLOW_VERT = `
    ${ICE_GLSL}
    attribute vec3 aOff; attribute vec4 aLine; attribute vec4 aFace; attribute vec2 aOrd; uniform float uGlowK;
    varying vec3 vCol; varying float vA;
    void main() {
      vec4 st = iceState(aLine, aFace, aOrd);
      float k = iceRaise(st, aLine, aFace, aOrd);
      vec4 mv = modelViewMatrix * vec4(position + aOff * k * 1.3, 1.0);
      gl_Position = projectionMatrix * mv;
      vec3 n = normalize(normalMatrix * normalize(aOff));
      float rim = 1.0 - abs(dot(n, normalize(-mv.xyz)));
      vec3 full = iceColour(int(aLine.z + 0.5));
      vCol = full * (st.x * (0.3 + 0.7 * min(st.y, 1.2)) + st.z * 0.8 + st.w * 0.4);
      vA = uGlowK * (0.35 + 0.65 * rim);
    }`;
  const GLOW_FRAG = `${MASKS}\nvarying vec3 vCol; varying float vA; void main() { gl_FragColor = vec4(vCol * vA * canvasMask(gl_FragCoord.xy), 1.0); }`;
  const WISP_VERT = `
    attribute vec4 iWA; attribute vec4 iWB; varying vec2 vQ; varying float vA;
    void main() {
      float age = iWB.x;
      vec4 base = modelViewMatrix * vec4(iWA.xyz, 1.0);
      float yy = (position.y + 0.5) * (0.12 + 0.25 * age);
      base.y += yy; base.x += position.x * 0.018 + 0.025 * sin(yy * 22.0 + iWB.y * 6.0) * yy * 4.0;
      vQ = position.xy + 0.5; vA = iWA.w;
      gl_Position = projectionMatrix * base;
    }`;
  const WISP_FRAG = `${MASKS}\nvarying vec2 vQ; varying float vA; void main() { float a = vA * (1.0 - abs(vQ.x - 0.5) * 2.0) * smoothstep(0.0, 0.2, vQ.y) * (1.0 - vQ.y); gl_FragColor = vec4(vec3(0.42, 0.4, 0.38), a * 0.55 * canvasMask(gl_FragCoord.xy)); }`;

  // ── The scene ───────────────────────────────────────────────────────────────
  const SMALL_H = 520;                      // a canvas under this high is the small page
  const LINGER = 0.001;                     // the kit's afterglow fades the last frames' light by this many more seconds: none lingers
  const KEY_DIR = [-0.55, Math.tan(40 * RAD) * Math.hypot(0.55, 0.83), 0.83];   // the key: from above front left, 40 degrees up
  const LIGHTS = { key: 2.5, fill: 0.5, hemi: 0.85 };
  // The geometry worked out in arithmetic, once for the page's life: the sugar, the foil, the icing for each page.
  const GEO = { skull: null, foil: null, ice: [null, null] };
  function geometryOf(name, small) {
    if (name === 'skull') return GEO.skull || (GEO.skull = skullArrays());
    if (name === 'foil') return GEO.foil || (GEO.foil = foilArrays());
    const k = small ? 1 : 0; return GEO.ice[k] || (GEO.ice[k] = iceArrays(motifLines(k), k));
  }

  function definition() {
    const ID = 'dia-de-muertos-calavera';
    // A setting, read live so the control panel's sliders apply at once.
    const knob = (name, otherwise) => {
      const v = typeof perViz !== 'undefined' && perViz[ID];
      return v && typeof v[name] === 'number' ? v[name] : otherwise;
    };
    const skull = createSkull(SEED);
    const sent = createSheet();
    const stubs = Array.from({ length: 4 }, () => ({ cx: 500, cy: 500 }));
    const bands = new Float64Array(VOICES);
    const cutStubs = () => stubs, ask = { now: 0, dt: 0, live: false, peak: 0, threshold: 0, reconnectS: Infinity, W: 1000, H: 1000, scale: 1, cut: cutStubs };
    const how = { mic: false, idle: false, level: 0, flame: 0, slow: 0, kick: 0, beat: false, beatLevel: 0, bands, treble: 0, pitch: -1, told: false, clear: 0, aspect: ASPECTS[0], density: 60, pattern: 50, flicker: 50, drift: 1, sens: 50 };
    // the frame's middle is the same on every page (the kit takes it as the scene is made); its size follows the page as it is drawn
    const frame = { width: FRAME.width, height: FRAME.height, center: FRAME.center.slice() };
    let THREE = null, HX = null, machine = null, camera = null, U = null, parts = null, lastNow = null;
    // What the checks read. level, flame, slow, beat: the kit's this frame. clock: seconds the scene has been live. steps: steps taken this
    // frame. phase: the shatter machine's state; thumps, jostles, resets: what it has said. screen and aspect: the canvas's height and shape as
    // last drawn; framed: how many times the camera's numbers were worked out.
    const s = { level: 0, flame: 0, slow: 0, kick: 0, beat: false, clock: 0, live: false, orbit: 0, steps: 0, stepped: 0, phase: 'whole', thumps: 0, jostles: 0, resets: 0, gaps: 0, screen: 0, aspect: 0, framed: 0, pitch: -1, clear: 0, treble: 0, rehearsed: 0 };

    function readSettings() {
      how.density = densityOf(knob('petalDensity', 60)); how.pattern = patternOf(knob('patternIntensity', 50)); how.flicker = flickerOf(knob('candleFlicker', 50));
      how.sens = visitOf(knob('visitSensitivity', 50)); how.drift = driftOf(knob('cameraDrift', 50));
    }
    // Give a standard material its own pieces of shader (and its own program), with the canvas's fade on its opacity.
    function patch(m, name, o) {
      m.transparent = true;
      m.customProgramCacheKey = () => 'muertos-' + name;
      m.onBeforeCompile = (sh) => {
        for (const key2 of Object.keys(U)) sh.uniforms[key2] = U[key2];
        let vs = sh.vertexShader, fs = sh.fragmentShader;
        vs = vs.replace('#include <common>', '#include <common>\n' + (o.vdecl || ''));
        if (o.vnormal) vs = vs.replace('#include <beginnormal_vertex>', o.vnormal);
        if (o.vbeginReplace) vs = vs.replace('#include <begin_vertex>', o.vbeginReplace);
        else if (o.vbegin) vs = vs.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + o.vbegin);
        fs = fs.replace('#include <common>', '#include <common>\n' + MASKS + '\n' + (o.fdecl || ''));
        if (o.color) fs = fs.replace('#include <color_fragment>', '#include <color_fragment>\n' + o.color);
        if (o.normal) fs = fs.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
        if (o.rough) fs = fs.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
        if (o.emissive) fs = fs.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emissive);
        fs = fs.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= canvasMask(gl_FragCoord.xy);');
        sh.vertexShader = vs; sh.fragmentShader = fs;
      };
      return m;
    }
    // A small cube of light for the polished things: a dim warm room, a soft window up at the key's side, the candles' warm glows behind.
    function envCube(k) {
      const face = (top, bot, spots) => {
        const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, top); g.addColorStop(1, bot);
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        for (const sp of spots) { const r = x.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], sp[2]); r.addColorStop(0, sp[3]); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); }
        return c;
      };
      const t = k.keep(new THREE.CubeTexture([
        face('#3a2e28', '#1e1410', [[30, 34, 10, 'rgba(255,190,110,0.9)']]),
        face('#6a5a4c', '#24180f', [[30, 16, 22, 'rgba(255,236,210,1)']]),
        face('#8a7a68', '#5a4a3c', [[20, 40, 20, 'rgba(255,240,220,0.9)']]),
        face('#2a1408', '#140804', [[32, 32, 26, 'rgba(240,120,20,0.5)']]),
        face('#4a3a30', '#1a1008', [[14, 30, 9, 'rgba(255,200,120,0.95)'], [50, 34, 9, 'rgba(255,200,120,0.95)']]),
        face('#3a2c22', '#180e08', [[18, 30, 11, 'rgba(255,190,100,1)'], [46, 32, 10, 'rgba(255,190,100,1)']]),
      ]));
      t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      return t;
    }
    const buffer = (a) => new THREE.Float32BufferAttribute(a, 1);
    function fromArrays(A, attrs) {
      const g = new THREE.BufferGeometry();
      for (const [name, key2, w] of attrs) g.setAttribute(name, new THREE.BufferAttribute(A[key2], w));
      g.setIndex(A.idx);
      return g;
    }
    function ligGeometry() {
      const g = new THREE.PlaneGeometry(1, 1, 2, 4);
      g.translate(0, 0.5, 0);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.2 * x * x + 0.18 * y * y - 0.06 * y); }
      g.computeVertexNormals();
      return g;
    }
    function leafGeometry() {
      const sh = new THREE.Shape(), pts = [[0.025, 0]];
      for (let k2 = 1; k2 <= 6; k2++) { const y = k2 / 7.2, w = 0.2 * (1 - y * 0.75); pts.push([0.025, y - 0.05], [w, y + 0.015], [w * 0.7, y + 0.05], [0.022, y + 0.045]); }
      pts.push([0, 1]);
      const all = pts.concat(pts.slice(0, -1).reverse().map(([x, y]) => [-x, y]));
      sh.moveTo(all[0][0], all[0][1]); for (let i = 1; i < all.length; i++) sh.lineTo(all[i][0], all[i][1]);
      const g = new THREE.ShapeGeometry(sh, 4);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.12 * y * y + 0.25 * x * x); }
      g.computeVertexNormals();
      return g;
    }
    function candleGeometry() {
      const prof = [[0, 0], [0.98, 0], [1, 0.02], [1, 0.95], [0.985, 0.985], [0.94, 0.993], [0.8, 0.976], [0.3, 0.957], [0, 0.952]].map(([x, y]) => new THREE.Vector2(x, y));
      const g = new THREE.LatheGeometry(prof, 36, 0, TAU);
      const p = g.attributes.position, drips = [[0.4, 0.22], [1.9, 0.12], [2.7, 0.3], [4.1, 0.16], [5.3, 0.24]];
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
        if (r < 0.9 || y < 0.3 || y > 0.99) continue;
        let a = Math.atan2(z, x); if (a < 0) a += TAU;
        let bump = 0;
        for (const [da, len] of drips) { let d = Math.abs(a - da); d = Math.min(d, TAU - d); const along = sstep(0.97 - len - 0.06, 0.97 - len, y); bump = Math.max(bump, 0.075 * Math.exp(-(d * d) / 0.012) * along * (0.6 + 0.4 * sstep(0.95 - len, 0.9, y))); }
        p.setX(i, x * (1 + bump)); p.setZ(i, z * (1 + bump));
      }
      g.computeVertexNormals();
      return g;
    }
    function flameGeometry() {
      const prof = [];
      for (let i = 0; i <= 14; i++) { const y = i / 14; prof.push(new THREE.Vector2(Math.max(0.0001, 0.34 * Math.pow(Math.sin(Math.PI * Math.pow(y, 0.62)), 0.85) * (1 - 0.15 * y)), y)); }
      const f = new THREE.LatheGeometry(prof, 14), w = new THREE.CylinderGeometry(0.045, 0.05, 0.32, 6); w.translate(0, -0.1, 0);
      const pos = [], nor = [], part = [], idx = [];
      let base = 0;
      [f, w].forEach((g, j) => {
        const p = g.attributes.position, n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); part.push(j); }
        const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base);
        base += p.count; g.dispose();
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
      g.setIndex(idx);
      return g;
    }
    function petalCard() {
      const g = new THREE.PlaneGeometry(0.6, 1, 2, 3);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.22 * x * x + 0.09 * z * z + 0.03 * z); }
      g.computeVertexNormals();
      return g;
    }
    function monarchGeometry() {
      const pos = [], nor = [], aw = [], idx = [];
      for (const [side, which] of [[1, 0], [1, 1], [-1, 0], [-1, 1]]) {
        const base = pos.length / 3, N = 9;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { pos.push(0, 0, 0); nor.push(0, 1, 0); aw.push(side, which, i / (N - 1), j / (N - 1) - 0.5); }
        for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = base + j * N + i, b = a + 1, c = a + N, d = c + 1; if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
      }
      const ell = (cx, cy, cz, rx, ry, rz, nu, nv) => {
        const base = pos.length / 3;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
          const th = Math.PI * j / nv, ph = TAU * i / nu, x = Math.sin(th) * Math.cos(ph), y = Math.sin(th) * Math.sin(ph), z = Math.cos(th);
          pos.push(cx + rx * x, cy + ry * y, cz + rz * z); const nl = Math.hypot(x / rx, y / ry, z / rz) || 1; nor.push(x / rx / nl, y / ry / nl, z / rz / nl); aw.push(0, 2, 0, 0);
        }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      };
      ell(0, 0, -0.012, 0.011, 0.011, 0.05, 8, 8);
      ell(0, 0.002, 0.045, 0.012, 0.012, 0.012, 8, 6);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(aw, 4));
      g.setIndex(idx);
      return g;
    }

    let skullMesh = null, iceBig = null, iceSmall = null, glowBig = null, glowSmall = null, foilMesh = null, seqMesh = null, seqGlint = null, ligMesh = null, ligAttr = null, leafMesh = null;
    let candleMesh = null, flameMesh = null, flameGlow = null, flAttr = null, flAttr2 = null, lights = [], petalGeo = null, petalAttrs = [], monarch = null, wispGeo = null, wispAttrs = [];
    let ligLaidWas = -1;

    function build(k) {
      THREE = k.THREE; camera = k.camera; HX = TimbreHelix;
      machine = HX.createShatter({ random: HX.rng(17) });
      readSettings();
      const c3 = typeof document !== 'undefined' && document.getElementById ? document.getElementById('vizCanvas3D') : null, ch0 = c3 ? c3.clientHeight : 0;
      if (ch0 > 0) { s.screen = ch0; s.aspect = c3.clientWidth / ch0; }
      skull.small = ch0 > 0 && ch0 < SMALL_H ? 1 : 0;
      s.rehearsed = rehearse(skull);
      lay(skull); snapLooks(skull, how); warmUp(skull);
      const F = frameFor(skull.small); frame.width = F.width; frame.height = F.height;
      const scene = k.scene, V3 = (h) => new THREE.Vector3(...lin(hex(h)));
      U = {
        uRes: { value: new THREE.Vector2(1728, 624) },
        uPA: { value: Array.from({ length: PLACES }, () => new THREE.Vector4()) }, uPB: { value: Array.from({ length: PLACES }, () => new THREE.Vector4()) },
        uSet: { value: new THREE.Vector4(2, -1, 0, 0) }, uCasc0: { value: new THREE.Vector4(2, 0, 0, 0) }, uCasc1: { value: new THREE.Vector4(2, 0, 0, 0) },
        uIdle: { value: new THREE.Vector4(-1, 0, 0, 0) }, uSheen: { value: new THREE.Vector4(-1, 0, 0, 0) },
        uRest: { value: new THREE.Vector4(0.45, 0.45, 1, 0) }, uWetK: { value: new THREE.Vector4(0.8, 0.8, 0.8, 1) }, uLook: { value: new THREE.Vector4(1, 1, 1, 0) },
        uBlanco: { value: new THREE.Vector4(1, 1, 1, 0) }, uGlowK: { value: 0.22 }, uGrain: { value: 0.07 }, uWrap: { value: 0.06 },
        uRuffle: { value: 0 }, uT: { value: 0 }, uMorph: { value: 0 }, uFlap: { value: 1.4 }, uAlpha: { value: 0 }, uTrans: { value: 0.9 }, uBold: { value: 0 },
        uKeyDir: { value: new THREE.Vector3(...KEY_DIR).normalize() }, uKeyC: { value: new THREE.Vector3(1, 0.913, 0.8).multiplyScalar(LIGHTS.key * 0.72) }, uFillDir: { value: new THREE.Vector3(6, 4.4, 3).normalize() },
        uFillC: { value: new THREE.Vector3(0.78, 0.82, 0.9).multiplyScalar(LIGHTS.fill * 0.55) }, uSkyC: { value: new THREE.Vector3(0.79, 0.72, 0.62).multiplyScalar(LIGHTS.hemi) }, uGndC: { value: new THREE.Vector3(0.1, 0.035, 0.01).multiplyScalar(LIGHTS.hemi) },
        uCP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uCC: { value: V3(C.glow) }, uCam: { value: new THREE.Vector3() }, uGlowSize: { value: 0.42 }, uFlameGlowK: { value: 0.32 },
      };
      const env = envCube(k);
      const dyn = (arr, w) => new THREE.InstancedBufferAttribute(arr, w).setUsage(THREE.DynamicDrawUsage);

      // ── The light: a warm soft key from above front left, a faint cool fill from above right, the four flames ──
      const key = new THREE.DirectionalLight(0xffe9cc, LIGHTS.key);
      key.position.set(KEY_DIR[0] / Math.hypot(...KEY_DIR) * 9, 0.6 + KEY_DIR[1] / Math.hypot(...KEY_DIR) * 9, KEY_DIR[2] / Math.hypot(...KEY_DIR) * 9); key.target.position.set(0, 0.6, 0);
      key.castShadow = true; key.shadow.mapSize.set(512, 512);
      const sc = key.shadow.camera; sc.left = -2.0; sc.right = 2.0; sc.top = 1.6; sc.bottom = -1.6; sc.near = 4; sc.far = 15; sc.updateProjectionMatrix();
      key.shadow.bias = -0.0012; key.shadow.normalBias = 0.02;
      const fill = new THREE.DirectionalLight(0xc8d2e6, LIGHTS.fill);
      fill.position.set(6, 5, 3); fill.target.position.set(0, 0.6, 0);
      const hemi = new THREE.HemisphereLight(0xe6dccd, 0x5a3418, LIGHTS.hemi);
      scene.add(key, key.target, fill, fill.target, hemi);
      for (let i = 0; i < 4; i++) { const l = k.practical(new THREE.PointLight(0xffb45a, CANDLE_I, 0, 2)); l.castShadow = false; lights.push(l); scene.add(l); }

      const skullG = new THREE.Group(); skullG.rotation.y = TURN; scene.add(skullG);
      // ── The sugar ──
      const skullMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(C.sugar), roughness: 0.58, metalness: 0, envMap: env, envMapIntensity: 0.35 }), 'skull', {
        vdecl: 'varying vec3 vSk;', vbegin: 'vSk = position;',
        fdecl: `${NOISE_GLSL}\nvarying vec3 vSk; uniform float uGrain, uWrap;`,
        normal: '{ vec3 g = vec3(vnoise3(vSk * 150.0), vnoise3(vSk * 150.0 + 17.0), vnoise3(vSk * 150.0 + 41.0)) - 0.5; normal = normalize(normal + uGrain * g); }',
        emissive: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.86, 0.7) * uWrap;',
      }));
      const SA = geometryOf('skull');
      skullMesh = new THREE.Mesh(k.keep(fromArrays(SA, [['position', 'pos', 3], ['normal', 'nor', 3]])), skullMat);
      skullMesh.castShadow = true; skullMesh.receiveShadow = true; skullMesh.renderOrder = 0;
      skullMesh.onBeforeRender = (r, sc2, cam) => frameOf(cam);
      skullG.add(skullMesh);
      // ── The icing: one merged tube mesh for each page, its fronts and wetness in uniforms; its glow, the same mesh in added light ──
      const iceMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, envMap: env, envMapIntensity: 0.7 }), 'ice', {
        vdecl: `${ICE_GLSL}\nattribute vec3 aOff; attribute vec4 aLine; attribute vec4 aFace; attribute vec2 aOrd; varying vec4 vLine; varying vec4 vFace; varying vec2 vOrd;`,
        vbeginReplace: ICE_BEGIN,
        fdecl: `${ICE_GLSL}\nvarying vec4 vLine; varying vec4 vFace; varying vec2 vOrd; uniform vec4 uBlanco;`,
        color: `
          vec4 iceS = iceState(vLine, vFace, vOrd);
          vec3 full = iceColour(int(vLine.z + 0.5));
          float amt = iceS.y;
          vec3 ic = amt <= 1.0 ? mix(vec3(${L3(C.white)}), full, amt) : mix(full, full * full * 1.4, clamp((amt - 1.0) / 0.4, 0.0, 1.0));
          ic = mix(ic, uBlanco.rgb, uBlanco.a * iceS.x * (1.0 - step(4.5, vLine.z)));
          diffuseColor.rgb = ic;
          float iceW = iceS.x, iceSh = iceS.z, iceFr = iceS.w;`,
        rough: 'roughnessFactor = mix(mix(0.8, 0.12, clamp(iceW * uLook.x, 0.0, 1.0)), 0.05, clamp(iceFr * uLook.x, 0.0, 1.0));',
        emissive: 'totalEmissiveRadiance += diffuseColor.rgb * (iceSh * 0.25 + iceFr * 0.1);',
      }));
      const glowMat = k.keep(k.addLight(new THREE.ShaderMaterial({ uniforms: U, vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, depthTest: true })));
      const iceGeo = (small) => k.keep(fromArrays(geometryOf('ice', small), [['position', 'pos', 3], ['normal', 'nor', 3], ['aOff', 'off', 3], ['aLine', 'line', 4], ['aFace', 'face', 4], ['aOrd', 'pipe', 2]]));
      const gb = iceGeo(0), gs = iceGeo(1);
      iceBig = new THREE.Mesh(gb, iceMat); iceSmall = new THREE.Mesh(gs, iceMat);
      glowBig = new THREE.Mesh(gb, glowMat); glowSmall = new THREE.Mesh(gs, glowMat);
      for (const m of [iceBig, iceSmall]) { m.receiveShadow = true; m.renderOrder = 1; skullG.add(m); }
      for (const m of [glowBig, glowSmall]) { m.renderOrder = 8; skullG.add(m); }
      // ── The foil: crinkled metallic foil in the sockets (rose-magenta) and the nose (turquoise) ──
      const foilMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.3, metalness: 0.82, envMap: env, envMapIntensity: 1.7 }), 'foil', {
        vdecl: 'attribute vec2 aFoil; varying vec2 vFoil;', vbegin: 'vFoil = aFoil;',
        fdecl: `${NOISE_GLSL}\nvarying vec2 vFoil;
          vec2 foilCell(vec2 p) { vec2 i = floor(p), f = fract(p); float best = 9.0; vec2 id = vec2(0.0);
            for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = vec2(hash12(i + g), hash12(i + g + 19.7));
              float d = length(g + o - f); if (d < best) { best = d; id = i + g; } }
            return id; }`,
        normal: '{ vec2 id = foilCell(vFoil * 48.0); vec3 r = vec3(hash12(id * 1.3 + 2.1), hash12(id * 1.7 + 5.3), hash12(id * 0.7 + 9.1)) - 0.5; normal = normalize(normal + 0.6 * r); }',
        color: '{ vec2 id = foilCell(vFoil * 48.0); diffuseColor.rgb *= 0.85 + 0.3 * hash12(id + 3.3); }',
      }));
      const FA = geometryOf('foil');
      const fgeo = fromArrays(FA, [['position', 'pos', 3], ['color', 'col', 3], ['aFoil', 'uv', 2]]); fgeo.computeVertexNormals();
      foilMesh = new THREE.Mesh(k.keep(fgeo), foilMat); foilMesh.renderOrder = 1;
      skullG.add(foilMesh);
      // ── The sequins ──
      const seqMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.6, envMap: env, envMapIntensity: 1.5 }), 'seq', { vdecl: 'attribute float iGlint; varying float vGlint;', vbegin: 'vGlint = iGlint;', fdecl: 'varying float vGlint;', emissive: 'totalEmissiveRadiance += diffuseColor.rgb * (0.12 + vGlint * 2.2) + vec3(vGlint * 0.4);' }));
      const seqGeo = k.keep(new THREE.CylinderGeometry(1, 1, 0.22, 16));
      seqGlint = dyn(sent.seqG, 1); seqGeo.setAttribute('iGlint', seqGlint);
      seqMesh = new THREE.InstancedMesh(seqGeo, seqMat, SEQ_MAX);
      seqMesh.instanceMatrix = new THREE.InstancedBufferAttribute(SEQUINS.m, 16); seqMesh.instanceColor = new THREE.InstancedBufferAttribute(SEQUINS.col, 3); seqMesh.count = SEQUINS.n; seqMesh.renderOrder = 1;
      skullG.add(seqMesh);
      // ── The crown: marigold ligules (and the buds' green ones), instanced; fern-like leaves ──
      const ligGeo = k.keep(ligGeometry());
      ligAttr = dyn(sent.ligI, 4); ligGeo.setAttribute('iLig', ligAttr);
      const ligMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, metalness: 0, side: THREE.DoubleSide }), 'lig', {
        vdecl: 'attribute vec4 iLig; varying vec4 vLig; varying vec2 vLUv; uniform float uRuffle, uT;',
        vbegin: 'vLig = iLig; vLUv = uv; { float tk = smoothstep(0.55, 1.0, uv.y); transformed.z += tk * uRuffle * 0.3 * sin(uT * 23.0 + iLig.z * 40.0 + uv.x * 3.0); }',
        fdecl: 'varying vec4 vLig; varying vec2 vLUv; float sq2(float x) { return x * x; }',
        color: `
          float ly = vLUv.y, lx = (vLUv.x - 0.5) * 2.0;
          float hw = (0.42 + 0.58 * smoothstep(0.0, 0.32, ly)) * sqrt(max(0.0, 1.0 - sq2(max(0.0, ly - 0.5) / 0.47)));
          float fr = 0.96 - 0.07 * abs(sin(lx * 5.5 + vLig.z * 30.0));
          if (abs(lx) > hw || ly > fr) discard;
          vec3 cf = vec3(${L3(C.fold)}), cb = vec3(${L3(C.body)}), ct = vec3(${L3(C.tip)});
          if (vLig.x > 0.5) { cf = vec3(${L3(C.bud)}) * 0.5; cb = vec3(${L3(C.bud)}); ct = vec3(${L3(C.bud)}) * 1.2; }
          vec3 lc = ly < 0.45 ? mix(cf, cb, ly / 0.45) : mix(cb, ct, (ly - 0.45) / 0.55);
          lc = mix(lc, lc * vec3(1.0, 0.75, 0.6), 0.35 * (1.0 - smoothstep(0.0, 0.5, ly)));
          diffuseColor.rgb = lc * vLig.y;`,
        emissive: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.55) * 0.07;',
      }));
      ligMesh = new THREE.InstancedMesh(ligGeo, ligMat, LIG_MAX);
      ligMesh.instanceMatrix = dyn(sent.ligM, 16); ligMesh.count = 0; ligMesh.castShadow = true; ligMesh.renderOrder = 1;
      skullG.add(ligMesh);
      const leafMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(C.leaf), roughness: 0.62, metalness: 0, side: THREE.DoubleSide }), 'leaf', {}));
      leafMesh = new THREE.InstancedMesh(k.keep(leafGeometry()), leafMat, LEAF_MAX);
      leafMesh.instanceMatrix = dyn(sent.leafM, 16); leafMesh.count = 0; leafMesh.castShadow = true; leafMesh.receiveShadow = true; leafMesh.renderOrder = 1;
      skullG.add(leafMesh);
      // ── The candles, their flames (the solid teardrop, then its glow in added light) ──
      const waxMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: new THREE.Color(C.wax), roughness: 0.55, metalness: 0 }), 'wax', { vdecl: 'varying float vCY;', vbegin: 'vCY = position.y;', fdecl: 'varying float vCY;', emissive: 'totalEmissiveRadiance += vec3(1.0, 0.52, 0.18) * 0.16 * smoothstep(0.82, 1.0, vCY);' }));
      candleMesh = new THREE.InstancedMesh(k.keep(candleGeometry()), waxMat, 4);
      candleMesh.instanceMatrix = new THREE.InstancedBufferAttribute(sent.candleM, 16).setUsage(THREE.DynamicDrawUsage); candleMesh.castShadow = true; candleMesh.receiveShadow = true; candleMesh.renderOrder = 2;
      const fg = k.keep(flameGeometry());
      flAttr = dyn(sent.fl, 4); flAttr2 = dyn(sent.fl2, 4);
      fg.setAttribute('iFl', flAttr); fg.setAttribute('iFl2', flAttr2);
      flameMesh = new THREE.InstancedMesh(fg, k.keep(new THREE.ShaderMaterial({ uniforms: U, vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG, transparent: true })), 4);
      flameMesh.instanceMatrix = new THREE.InstancedBufferAttribute(sent.flameM, 16).setUsage(THREE.DynamicDrawUsage); flameMesh.renderOrder = 3;
      const gq = k.keep(new THREE.PlaneGeometry(1, 1));
      gq.setAttribute('iFl', flAttr); gq.setAttribute('iFl2', flAttr2);
      flameGlow = new THREE.InstancedMesh(gq, k.keep(k.addLight(new THREE.ShaderMaterial({ uniforms: U, vertexShader: HALO_VERT, fragmentShader: HALO_FRAG }))), 4);
      flameGlow.instanceMatrix = flameMesh.instanceMatrix; flameGlow.renderOrder = 9;
      // ── The petals: one instanced pool (bed, drift, path and falling) ──
      petalGeo = k.keep(new THREE.InstancedBufferGeometry());
      const pg = k.keep(petalCard());
      petalGeo.index = pg.index;
      for (const name of ['position', 'normal', 'uv']) petalGeo.setAttribute(name, pg.getAttribute(name));
      for (const [name, arr] of [['iA', sent.pA], ['iB', sent.pB], ['iC', sent.pC]]) { const a = dyn(arr, 4); petalGeo.setAttribute(name, a); petalAttrs.push(a); }
      petalGeo.instanceCount = 1;
      const petalMat = k.keep(patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, metalness: 0, side: THREE.DoubleSide }), 'petal', {
        vdecl: `attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; varying vec4 vPC; varying vec2 vPUv; ${QROT_GLSL}`,
        vnormal: 'vec3 objectNormal = qrot(iB, normal);',
        vbeginReplace: 'vec3 transformed = qrot(iB, position * iA.w) + iA.xyz; vPC = iC; vPUv = uv;',
        fdecl: `${NOISE_GLSL}\nvarying vec4 vPC; varying vec2 vPUv;`,
        color: `
          float py = vPUv.y, px = (vPUv.x - 0.5) * 2.0;
          float hw = 0.42 + 0.58 * smoothstep(0.0, 0.36, py);
          float fr = 0.9 - 0.08 * abs(sin(px * 7.5 + vPC.x * 20.0));
          if (abs(px) > hw || py > fr || vPC.z < hash12(gl_FragCoord.xy)) discard;
          vec3 pc = mix(vec3(${L3(C.p0)}), vec3(${L3(C.p1)}), vPC.x);
          float edge = max(smoothstep(0.62, 1.0, abs(px) / hw), smoothstep(fr - 0.14, fr, py));
          pc = mix(pc, vec3(${L3(C.pEdge)}), 0.8 * edge * vPC.y + 0.3 * (1.0 - smoothstep(0.0, 0.3, py)));
          pc = mix(pc, vec3(${L3(C.runner)}), 0.55 * vPC.w * (1.0 - edge * 0.5));
          diffuseColor.rgb = pc;`,
      }));
      const petals = new THREE.Mesh(petalGeo, petalMat);
      petals.receiveShadow = true; petals.renderOrder = 2;
      // ── The monarch: one mesh, dissolved until its visit ──
      const monMat = k.keep(new THREE.ShaderMaterial({ uniforms: U, vertexShader: MON_VERT, fragmentShader: MON_FRAG, side: THREE.DoubleSide, transparent: true }));
      monarch = new THREE.Mesh(k.keep(monarchGeometry()), monMat);
      monarch.matrixAutoUpdate = false; monarch.renderOrder = 5;
      // ── The smoke wisps (Candle flicker over 90 only) ──
      wispGeo = k.keep(new THREE.InstancedBufferGeometry());
      const wg = k.keep(new THREE.PlaneGeometry(1, 1, 1, 6));
      wispGeo.index = wg.index; wispGeo.setAttribute('position', wg.getAttribute('position'));
      for (const [name, arr] of [['iWA', sent.wA], ['iWB', sent.wB]]) { const a = dyn(arr, 4); wispGeo.setAttribute(name, a); wispAttrs.push(a); }
      wispGeo.instanceCount = 0;
      const wisps = new THREE.Mesh(wispGeo, k.keep(new THREE.ShaderMaterial({ uniforms: U, vertexShader: WISP_VERT, fragmentShader: WISP_FRAG, transparent: true, depthWrite: false })));
      wisps.renderOrder = 7;

      const all = [skullMesh, iceBig, iceSmall, glowBig, glowSmall, foilMesh, seqMesh, ligMesh, leafMesh, candleMesh, flameMesh, flameGlow, petals, monarch, wisps];
      for (const m of all) m.frustumCulled = false;
      scene.add(candleMesh, flameMesh, flameGlow, petals, monarch, wisps);
      parts = { skull: skullMesh, iceBig, iceSmall, glowBig, glowSmall, foil: foilMesh, sequins: seqMesh, ligules: ligMesh, leaves: leafMesh, candles: candleMesh, flames: flameMesh, halos: flameGlow, petals, monarch, wisps, lights, skullGroup: skullG, key, fill, hemi };
      show();
    }

    // The skull is dressed, and what was worked out is put on the scene.
    const range = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * a.itemSize); a.needsUpdate = true; };
    function show() {
      dress(sent, skull);
      const small = sent.small === 1;
      iceBig.visible = glowBig.visible = !small; iceSmall.visible = glowSmall.visible = small;
      for (let p = 0; p < PLACES; p++) { U.uPA.value[p].fromArray(sent.pa, 4 * p); U.uPB.value[p].fromArray(sent.pb, 4 * p); }
      U.uSet.value.fromArray(sent.set); U.uCasc0.value.fromArray(sent.casc0); U.uCasc1.value.fromArray(sent.casc1); U.uIdle.value.fromArray(sent.idle); U.uSheen.value.fromArray(sent.sheen);
      U.uRest.value.fromArray(sent.rest); U.uWetK.value.fromArray(sent.wetK); U.uLook.value.fromArray(sent.look); U.uBlanco.value.fromArray(sent.blanco); U.uGlowK.value = sent.glowK;
      U.uRuffle.value = sent.ruffle; U.uT.value = sent.time;
      U.uMorph.value = sent.morph; U.uFlap.value = sent.flap; U.uAlpha.value = sent.alpha; U.uBold.value = small ? 1 : 0;
      monarch.matrix.fromArray(sent.monM); monarch.matrixWorldNeedsUpdate = true;
      for (let i = 0; i < 4; i++) { const l = lights[i]; l.position.set(sent.cp[4 * i], sent.cp[4 * i + 1], sent.cp[4 * i + 2]); l.intensity = sent.cp[4 * i + 3]; l.visible = sent.lightOn[i] === 1; U.uCP.value[i].fromArray(sent.cp, 4 * i); }
      candleMesh.instanceMatrix.needsUpdate = true; flameMesh.instanceMatrix.needsUpdate = true; flAttr.needsUpdate = true; flAttr2.needsUpdate = true;
      seqMesh.count = sent.seqN; seqGlint.needsUpdate = true;
      if (sent.ligLaid !== ligLaidWas) { ligLaidWas = sent.ligLaid; ligMesh.count = sent.ligN; range(ligMesh.instanceMatrix, sent.ligN); range(ligAttr, sent.ligN); leafMesh.count = sent.leafN; range(leafMesh.instanceMatrix, sent.leafN); }
      petalGeo.instanceCount = Math.max(1, sent.pN);
      for (const a of petalAttrs) range(a, sent.pN);
      wispGeo.instanceCount = sent.wN;
      if (sent.wN) for (const a of wispAttrs) range(a, sent.wN);
    }

    // What hangs on the camera, worked out as the sugar is drawn (the first thing drawn), so from the camera as the kit placed it for this
    // very frame: the canvas's size and shape.
    function frameOf(cam) {
      const ch = cam.view && cam.view.fullHeight > 0 ? cam.view.fullHeight : 300, cw = cam.view && cam.view.fullWidth > 0 ? cam.view.fullWidth : 600, rs = TimbreScene.renderScale(ch);
      s.screen = ch; s.aspect = cam.aspect;
      U.uRes.value.set(cw * rs, ch * rs); U.uCam.value.copy(cam.position);
      s.framed++;
    }

    function update(k, audio, now, dt) {
      // With the mic and Idle animation both off, the skull stops as it is.
      s.live = !!(micActive || cfgIdleAnim);
      if (s.live) s.clock += dt;
      if (lastNow !== null && now - lastNow > 1000) { s.gaps++; heedGap(skull, false); }
      lastNow = now;
      // The page: the canvas's height as last drawn (for the first frame, read from the canvas), the small page's layout and frame.
      if (!s.screen && typeof document !== 'undefined' && document.getElementById) { const c = document.getElementById('vizCanvas3D'), h = c ? c.clientHeight : 0; if (h > 0) { s.screen = h; s.aspect = c.clientWidth / h; } }
      const small = s.screen > 0 && s.screen < SMALL_H ? 1 : 0;
      fit(skull, small);
      const F = frameFor(skull.small); frame.width = F.width; frame.height = F.height;
      // The sound: each run of log bands, without Gain (the shape of the voice is the same however loud it comes in: the kit's level, which
      // carries Gain, sets how many places answer); the kit's level, syllables, kick and slow level; the treble; the pitch and how clearly a voice.
      const heard = micActive && typeof frequencies !== 'undefined' ? frequencies : null;
      for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;
      s.level = how.level = audio.level; s.flame = how.flame = audio.flame; s.slow = how.slow = audio.slow; s.kick = how.kick = audio.kick; s.beat = !!audio.beat;
      if (audio.beat) { how.beat = true; how.beatLevel = audio.level; }
      how.mic = !!micActive; how.idle = !!cfgIdleAnim;
      const mb = typeof micBands !== 'undefined' && micBands && typeof micBands.treble === 'number' ? micBands : null;
      s.treble = how.treble = micActive ? (mb ? mb.treble : heard ? TimbreHelix.wide(heard).treble : 0) : 0;
      const gain = typeof cfgGain === 'number' ? cfgGain : 1;
      s.clear = how.clear = heard ? TimbreScene.clearOf(heard) : 0;
      s.pitch = how.pitch = heard ? pitchAbove(skull, heard, gain, dt, how.clear) : -1;
      how.told = !!heard && TimbreScene.pitchOf(heard, gain) >= 0;
      how.aspect = s.aspect > 0 ? s.aspect : ASPECTS[0];
      readSettings();

      // The knock. The machine hears the peaks (its first 'shatter', then each a 'jostle'; none until the mic has been on 0.4 s), and each is
      // thump()'s: a visit, or while the set piece is on or in its rest, an accent. The peak is the raw input level, before Gain. With
      // nothing live no time passes for it.
      ask.now = now; ask.dt = s.live ? dt : 0; ask.live = !!micActive;
      ask.peak = typeof micPeak === 'number' ? micPeak : HX.peakOf(typeof waveform === 'undefined' ? null : waveform);
      ask.threshold = HX.threshold(how.sens);
      const event = heedMachine(skull, machine, ask, how);
      if (event === 'shatter') s.thumps++;
      else if (event === 'jostle') s.jostles++;
      else if (event === 'reset') s.resets++;   // the page had stopped drawing while the machine was in pieces
      s.phase = machine.state;

      s.steps = s.live ? advance(skull, dt, how) : 0;
      s.stepped += s.steps;
      show();
      s.orbit = k.orbit = sent.orbit;
    }

    return {
      frame,
      fov: FOV,
      pitch: PITCH,
      groundColor: 0x4a3a30,
      cooling: [LINGER, LINGER, LINGER],   // no afterglow: falling petals and the wings would comb
      build,
      update,
      debug() {
        if (!parts) return Object.assign({}, s);
        const sk = skull;
        const placeWet = [];
        for (let p = 0; p < PLACES; p++) { const g = Math.min(1, sk.g1[p]); const w = sk.drying[p] ? Math.max(0, sk.e[p] - sk.d[p]) : Math.max(g, sk.e[p]); placeWet.push(w * (1 - sk.matte)); }
        const d = Object.assign({
          time: sk.clock, left: sk.left, sea: sk.sea, lift: sk.lift, gate: sk.gate, voice: sk.voice, talk: sk.talk, clearHeld: sk.clear, voiceK: sk.voiceK, pitchHeld: sk.pitch, sp: sk.sp, warmW: sk.warmW, coolW: sk.coolW, restWarm: sk.restWarm, restCool: sk.restCool,
          rows: Array.from(sk.rows), tired: Array.from(sk.tired), placeWet, placeOn: Array.from(sk.on), share: sk.share, voiced: sk.voiced,
          stage: STAGE_NAMES[sk.stage], since: sk.clock - sk.thumpAt, visits: sk.visits, thumpsHeard: sk.thumps, accents: sk.accents, accentsHeld: sk.accentsHeld, restarts: sk.restarts, resumes: sk.resumes,
          flameH: Array.from(sk.fH), flameLean: [0, 1, 2, 3].map((i) => Math.hypot(sk.fAx[i], sk.fAz[i])), flameLight: Array.from(sk.fLight), small: sk.small,
          shownBed: sk.shownBed, falling: sk.falling, drifted: sk.drifted, pathN: sk.slN, pathLaid: sk.pathLaid, monPhase: sk.mPhase, monAlpha: sk.mAlpha, monAt: Array.from(sk.mAt), wisps: sk.wisps,
          looks: [sk.densityK, sk.pattern, sk.flicker, sk.drift, sk.sens],
          view: camera.matrixWorldInverse.toArray(), proj: camera.projectionMatrix.toArray(),
          drawn: { ligules: ligMesh.count, leaves: leafMesh.count, sequins: seqMesh.count, petals: petalGeo.instanceCount, wisps: wispGeo.instanceCount, ice: iceBig.visible ? 'big' : 'small' },
        }, s);
        const list = (name, get) => Object.defineProperty(d, name, { get });
        list('sent', () => sent); list('day', () => skull); list('parts', () => parts); list('uniforms', () => U);
        return d;
      },
    };
  }

  // The skull as the scene starts: the crown and the bed grown to the settings, the flames swaying a while.
  function warmUp(sk) {
    const how = { mic: false, idle: false, level: 0, flame: 0, slow: 0, kick: 0, beat: false, bands: SILENT, treble: 0, pitch: -1, clear: 0, density: sk.density, pattern: sk.pattern, flicker: sk.flicker, drift: sk.drift, sens: sk.sens };
    for (let i = 0; i < 120; i++) { sk.clock += STEP; flamesStep(sk, how); }
    sk.clock = 0;
    return how;
  }

  globalThis.TimbreMuertos = {
    FOV, PITCH, FRAME, FRAME_SMALL, TAN_V, ASPECTS, SWAY, ORBIT_MOST, CANVAS_FADE, VOICES, BAND_RUNS, SMALL_H, LINGER,
    STEP, STEPS_MAX, SEED, NORM, EAR0, SHAPE, TONE, GATE, VOICE_RATE, TALK, ROW_RATE, SEA_RATE, LIFT_RATE, LOOK_RATE, DRIFT_RATE, GROW_RATE, FLOOR_RATE, TREBLE, SPARKLE_RATE,
    CLEAR_RATE, EVEN, PITCH_RATE, PITCH_ONSET, PITCH_REST, HEAR, HEAR_LEAST, BYTE_DB, FLOOR_HOLD, TEMP, SHARE, SCORE, EDGE, TIRE, FRONT, PIPE, DRY, BEAD, TIP, IDLE_WAVE, IDLE_EASE, SHEEN, SLOT_CHUNK,
    SC, TURN, PROP, PLACES, BORDER, MOTIFS, CLS, ICE_R, BORDER_R, DS, FH, C, SEQ_MAX, SEQUINS, HEADS_AT, HEADS_SIZE, CANDLES, FLAME_H, FLAME_SMALL, WICK, CANDLE_I, KEY_DIR, LIGHTS,
    BED, POOL, BED_MAX, SHOWN, DRIFT_CAP, PATH_N, SHED, PETAL, PATH, PATH_W, HOP, SINK, DRIFT_G, GRID, SLOT_REACH, DRAUGHT_DIR, DRAUGHT_O,
    SPRING, PUFF, LEAN_MOST, HEIGHT, LIGHT, DIP, SWELL_L, WISPS, WISP, MON, MIC_REARM, NONE, DRAUGHT, BIRTH, FLIGHT, WELCOME, HOLD, CLEARING, STAGE_NAMES, T, REST, ACCENT, BACK, BIRTH_V, FLY, LEAVE, LEAVE_LEFT, LAND_PITCH, LAND_LIFT,
    LIG_MAX, LEAF_MAX, ICE_GLSL, ICE_BEGIN, GLOW_VERT,
    clamp, ease, sstep, settle, hash01, lin, follow, pw, frameFor, project, orbitAt, densityOf, patternOf, flickerOf, visitOf, driftOf, runOf, loudness,
    skullR, fSk, normalSk, onFace, alongDir, toWorld, toLocal, polyLen, resample, motifLines, iceArrays, skullArrays, foilArrays, heartAt, heads, headsShown,
    qUp, qAxis, qMul, qYXZ, compose, basisM,
    createSkull, rand, lay, layOut, fit, bedH, groundAt, driftCell, driftRest, driftLeave, insideFoot, layBed, settleBed, freePetal, bedOrder,
    voiceStep, pitchAbove, hear, looks, snapLooks, levels, tempOf, markOf, placesStep, lineFront, placeTime, frontsStep, beatFronts, dryAll, cascade, cascadesStep, idleBand, idleStep,
    swellOf, swellLight, flameLight, flamesStep, puff, shed, petalsStep, pathPose, layPath, assignSlots, pathStep, clearPath, draughtU, frontU,
    catmull, landing, landYaw, monarchStep, wingPoint, thump, visit, accent, glint, heedGap, micOpening, heedMachine, ran, setStep, stepSkull, advance, warmUp, rehearse,
    createSheet, ligules, ligKeyOf, dress, definition,
  };
})();
