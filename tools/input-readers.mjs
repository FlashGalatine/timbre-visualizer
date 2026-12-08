// The readers: how each group of effects turns the sound into a level, before the audio input
// changed (from the 32 values 750 Hz apart, `f` of an old recording) and after (from the log
// bands `f`, the slices `s` and micBands `b` of a new one). All at Gain 1. Used by
// tools/compare-input.mjs for its level tables.
//
// The new side calls overlay/helix.js itself for everything that lives there. What lives in
// an effect file is written out again here, with the line of the effect it mirrors beside it
// (`mirrors`): verify.mjs checks that every such line is still in its file, so a reader here
// cannot drift from the effect unnoticed.
import '../overlay/helix.js';
import '../overlay/chladni.js';
import '../overlay/phosphor.js';
import '../overlay/spring.js';
import '../overlay/summer.js';
import '../overlay/autumn.js';
import '../overlay/fireworks.js';
import '../overlay/lunar.js';
import '../overlay/valentine.js';
import '../overlay/shamrocks.js';
import '../overlay/easter.js';
import '../overlay/muertos.js';
const HX = globalThis.TimbreHelix, PLATE = globalThis.TimbreChladni, DECK = globalThis.TimbrePhosphor, SPRING = globalThis.TimbreSpring, SUMMER = globalThis.TimbreSummer, AUTUMN = globalThis.TimbreAutumn, FIREWORKS = globalThis.TimbreFireworks, LUNAR = globalThis.TimbreLunar, VALENTINE = globalThis.TimbreValentine;
const EASTER = globalThis.TimbreEaster;
const MUERTOS = globalThis.TimbreMuertos;

const clamp01 = (v) => (v > 1 ? 1 : v > 0 ? v : 0);
const avg = (f, from, to) => { let sum = 0; for (let i = from; i < to; i++) sum += f[i]; return sum / ((to - from) * 255); };
const rms64 = (w) => Math.sqrt(w.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / w.length);
const slice = (t, k) => (t.s ? t.s[k] : NaN);
const sliceAvg = (t, from, to) => (t.s ? avg(t.s, from, to) : NaN);

const SHAMROCKS = globalThis.TimbreShamrocks;
const SEASONAL = [];
const HELIX = ['dna', 'comet', 'fireflies', 'pulse-rings', 'orbit', 'black-hole', 'blob', 'owl', 'television'];
// Which scene modules read each slice (their BANDS, or the bands their columns and beams are given).
const MODULES = { 8: ['boids', 'christmas-tree', 'ink', 'jelly', 'rose', 'school-of-fish', 'shards', 'metaball'], 9: ['mountains-3d', 'sunburst-3d'], 10: ['glass-prism'] };
const modulesFor = (k) => Object.entries(MODULES).filter(([n]) => k < Number(n)).flatMap(([, names]) => names);

// limit: how far the mean may move (a share of the old mean); signals: the signals the limit is
// judged on (all when left out). A reader with no limit is reported only.
export const readers = [
  // Group 1: levels() in overlay/helix.js.
  { group: 1, name: 'levels() low', effects: HELIX, limit: 0.10, signals: ['speech', 'speech220', 'kick'],
    old: (t) => clamp01(avg(t.f, 0, 2) * 1.3), new: (t) => HX.levels(t.f, t.w, 1).low },
  { group: 1, name: 'levels() high', effects: HELIX, limit: 0.10, signals: ['speech', 'speech220', 'kick'],
    old: (t) => clamp01(avg(t.f, 2, 11) * 3), new: (t) => HX.levels(t.f, t.w, 1).high },
  { group: 1, name: 'levels() loud (the waveform: not changed)', effects: HELIX,
    old: (t) => HX.levels(null, t.w, 1).loud, new: (t) => HX.levels(null, t.w, 1).loud },
  { group: 1, name: "blob's outline: values 0-10, now the slices", effects: ['blob'], limit: 0.10,
    mirrors: [['overlay/factories/blob.js', 'bins: live ? slices : null,']],
    old: (t) => avg(t.f, 0, 11), new: (t) => sliceAvg(t, 0, 11) },

  // Group 2: "bass" and "high" in the effect files.
  { group: 2, name: 'bass (was values 0-3)', effects: ['galaxy-ripple', 'matrix', 'peaks-mirror'], limit: 0.10, signals: ['speech', 'speech220', 'kick'],
    mirrors: [['overlay/factories/galaxy-ripple.js', "bassInst = TimbreHelix.heard('bass', micBands) * cfgGain;"], ['overlay/factories/peaks-mirror.js', "bassInst = TimbreHelix.heard('bass', micBands) * cfgGain;"],
      ['overlay/factories/matrix.js', "bass = TimbreHelix.heard('bass', micBands) * cfgGain;"]],
    old: (t) => avg(t.f, 0, 4), new: (t) => HX.heard('bass', t.b) },
  { group: 2, name: 'low (was values 0-3, at most 1)', effects: ['winter-aurora', 'the flag (five effects)', 'sunburst-3d'], limit: 0.10, signals: ['speech', 'speech220', 'kick'],
    mirrors: [['overlay/flag.js', "low = Math.min(1, TimbreHelix.heard('bass', micBands) * cfgGain);"], ['overlay/factories/winter-aurora.js', "low = Math.min(1, TimbreHelix.heard('bass', micBands) * cfgGain);"],
      ['overlay/sunburst.js', "low = Math.min(1, TimbreHelix.heard('bass', micBands) * cfgGain);"]],
    old: (t) => Math.min(1, avg(t.f, 0, 4)), new: (t) => Math.min(1, HX.heard('bass', t.b)) },
  { group: 2, name: 'high (was values 8-31 x 3)', effects: ['winter-aurora', 'the flag (five effects)'], limit: 0.10, signals: ['speech', 'speech220', 'kick'],
    mirrors: [['overlay/flag.js', 'high = Math.min(1, TimbreHelix.bandMean(frequencies, 29, 32) * cfgGain * 3);'], ['overlay/factories/winter-aurora.js', 'high = Math.min(1, TimbreHelix.bandMean(frequencies, 29, 32) * cfgGain * 3);']],
    old: (t) => Math.min(1, avg(t.f, 8, 32) * 3), new: (t) => Math.min(1, HX.bandMean(t.f, 29, 32) * 3) },
  { group: 2, name: 'high (was values 5-14 x 2.5)', effects: ['sunburst-3d'], limit: 0.10, signals: ['speech', 'speech220', 'kick'],
    mirrors: [['overlay/sunburst.js', 'high = Math.min(1, TimbreHelix.bandMean(frequencies, 24, 31) * cfgGain * 2.38);']],
    old: (t) => Math.min(1, avg(t.f, 5, 15) * 2.5), new: (t) => Math.min(1, HX.bandMean(t.f, 24, 31) * 2.38) },
  { group: 2, name: 'overall loudness (was all 32 values)', effects: ['matrix', 'tunnel', 'vaporwave'], limit: 0.10, signals: ['speech', 'speech220', 'kick'],
    mirrors: [['overlay/factories/matrix.js', "loudness = TimbreHelix.heard('all', micBands) * cfgGain;"], ['overlay/factories/tunnel.js', "loudness = TimbreHelix.heard('all', micBands) * cfgGain;"],
      ['overlay/factories/vaporwave.js', "return TimbreHelix.heard('all', micBands) * cfgGain;"]],
    old: (t) => avg(t.f, 0, 32), new: (t) => HX.heard('all', t.b) },

  // Group 3: the scene modules' loudness(bins, band, gain) = min(1, bins[band] / 255 × gain), now of the slices.
  ...Array.from({ length: 10 }, (_, k) => ({ group: 3, name: `loudness of value ${k}, now slice ${k}`, effects: modulesFor(k), limit: 0.10,
    old: (t) => Math.min(1, t.f[k] / 255), new: (t) => Math.min(1, slice(t, k) / 255) })),

  // Group 5: the seasonal effects' bandAverage(lo, hi), now of the slices.
  { group: 5, name: 'bandAverage(0, 0.18): values 0-4', effects: SEASONAL, limit: 0.10, old: (t) => avg(t.f, 0, 5), new: (t) => sliceAvg(t, 0, 5) },
  { group: 5, name: 'bandAverage(0.18, 0.55): values 5-16', effects: SEASONAL, limit: 0.10, old: (t) => avg(t.f, 5, 17), new: (t) => sliceAvg(t, 5, 17) },
  // (No effect in the render suite's guard shows the treble. For each seasonal 2D effect left (none now: St Patrick's Day, the Easter eggs
  // and Día de Muertos are rebuilt), every line of bandAverage is written out here and held (its guard against no slices, held with the line naming the function; the
  // slices it picks, a and b; the sum's start, held with the line summing them; the count; the line dividing the sum), and the treble line
  // together with what follows it to the end of its branch, so that nothing overwrites it there. The pins are compared with line ends set aside.)
  { group: 5, name: 'bandAverage(0.55, 1): values 17-31', effects: SEASONAL, limit: 0.10, old: (t) => avg(t.f, 17, 32), new: (t) => sliceAvg(t, 17, 32),
    mirrors: SEASONAL.flatMap((n) => ['function bandAverage(lo, hi) {\n    if (!slices || slices.length === 0) return 0;', 'const a = Math.floor(lo * slices.length);', 'const b = Math.min(slices.length, Math.floor(hi * slices.length));', 'let s = 0;\n    for (let i = a; i < b; i++) s += slices[i];', 'const n = Math.max(1, b - a);',
      'return (s / (n * 255)) * cfgGain;', 'treble = bandAverage(0.55, 1.0);\n      } else if (cfgIdleAnim) {'].map((line) => [`overlay/factories/${n}.js`, line])) },

  // Group 6: the scene kit's level.
  { group: 6, name: "the scene kit's level", effects: ['every kit scene (30 effects)'], limit: 0.05,
    mirrors: [['overlay/scene-kit.js', 'if (bands) return Math.min(1, bands.level * cfgGain);']],
    old: (t) => Math.min(1, Math.max(rms64(t.w) * 3, avg(t.f, 0, 6) * 1.1)), new: (t) => (t.b ? Math.min(1, t.b.level) : NaN) },

  // Group 7: the chladni plate's tone, which picks its figure (0 where the sound has none). It was where the weight
  // of slices 0 to 15 sat, 0 at 0.4 and 1 at 3; it is where the weight of log bands 0 to 11 sits, as toneOf() has it.
  // Different on purpose, so it has no limit: `--steps state --only chladni --watch tone,want,figure` shows what it does.
  { group: 7, name: "chladni's tone (was slices 0-15, now log bands 0-11)", effects: ['chladni'],
    mirrors: [['overlay/chladni.js', 'if (micActive) { for (let b = 0; b < BANDS; b++) bands[b] = loudness(frequencies, b, 1); heard = toneOf(bands, cfgGain); }']],
    old: (t) => { if (!t.s) return NaN; let sum = 0, moment = 0; for (let b = 0; b < 16; b++) { const w = (t.s[b] / 255) ** 2; sum += w; moment += b * w; } return sum > 0.02 ? clamp01((moment / sum - 0.4) / 2.6) : 0; },
    new: (t) => Math.max(0, PLATE.toneOf(Float32Array.from({ length: PLATE.BANDS }, (_, b) => PLATE.loudness(t.f, b, 1)))) },

  // Group 8: the phosphor's ten bands, which shape its traces. Band b was slice b; it is the mean of a run of log bands
  // (runOf(b)) times BAND_GAIN, as its loudness() has it. Each band is different on purpose, so it has no limit. Their
  // total, each band times its weight() (the sum in shape()), is held to a tenth of what it was under the two voices.
  // `--steps state --only phosphor --watch now,flame,kick,stands,heard --frames` reads the bands as the scene follows them.
  ...Array.from({ length: DECK.K }, (_, b) => ({ group: 8, name: `phosphor's band ${b} (was slice ${b}, now log bands ${DECK.runOf(b)[0]}-${DECK.runOf(b)[1] - 1})`, effects: ['phosphor'],
    old: (t) => (t.s ? Math.min(1, t.s[b] / 255) : NaN), new: (t) => DECK.loudness(t.f, b, 1) })),
  { group: 8, name: "phosphor's bands, each times its weight, added", effects: ['phosphor'], limit: 0.10, signals: ['speech', 'speech220'],
    mirrors: [['overlay/phosphor.js', 'if (micActive) v = loudness(frequencies, b, cfgGain);']],
    old: (t) => { if (!t.s) return NaN; let sum = 0; for (let b = 0; b < DECK.K; b++) sum += Math.min(1, t.s[b] / 255) * DECK.weight(b); return sum; },
    new: (t) => { let sum = 0; for (let b = 0; b < DECK.K; b++) sum += DECK.loudness(t.f, b, 1) * DECK.weight(b); return sum; } },

  // Group 9: Spring's eight boughs. Bough b was log band b alone (60 to 226 Hz over the eight); it is the mean of a run of three log
  // bands (runOf(b)), from 84 Hz for the lowest bough to 4.4 kHz for the highest, as its loudness() has it. Different on purpose, so
  // they have no limit: `--steps state --only spring-blossoms --watch levels` reads the boughs as the scene follows them.
  ...Array.from({ length: SPRING.BANDS }, (_, b) => ({ group: 9, name: `spring's bough ${b} (was log band ${b}, now log bands ${SPRING.runOf(b)[0]}-${SPRING.runOf(b)[1] - 1})`, effects: ['spring-blossoms'],
    mirrors: b === 0 ? [['overlay/spring.js', 'for (let b = 0; b < BANDS; b++) bands[b] = micActive ? loudness(heardBands, b, cfgGain) : cfgIdleAnim ? idle(b, s.clock) : 0;']] : undefined,
    old: (t) => Math.min(1, t.f[b] / 255), new: (t) => SPRING.loudness(t.f, b, 1) })),

  // Group 10: Summer's eight bands of depth. The 2D tide's waves all heard its bass (bandAverage(0, 0.18), values 0-4); band of depth b
  // is the mean of a run of three log bands (runOf(b)), from 84 Hz for the farthest to 4.4 kHz for the nearest, as its loudness() has
  // it, without Gain (the kit's level carries Gain). Different on purpose, so they have no limit: `--steps state --only summer-tide --watch rows` reads the rows as the scene makes them.
  ...Array.from({ length: SUMMER.ROWS }, (_, b) => ({ group: 10, name: `summer's band of depth ${b} (was the bass, values 0-4; now log bands ${SUMMER.runOf(b)[0]}-${SUMMER.runOf(b)[1] - 1})`, effects: ['summer-tide'],
    mirrors: b === 0 ? [['overlay/summer.js', 'for (let b = 0; b < ROWS; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 5), new: (t) => SUMMER.loudness(t.f, b, 1) })),

  // Group 11: Autumn's eight voices. The 2D leaves heard the bass (bandAverage(0, 0.18), values 0-4) and the treble (bandAverage(0.55, 1), values
  // 17-31) of the slices; voice b is the mean of a run of three log bands (runOf(b)), from 84 Hz for the left-hand toadstool to 4.4 kHz for the
  // right-hand one, as its loudness() has it, without Gain (the kit's level carries Gain). Different on purpose, so they have no limit:
  // `--steps state --only autumn-leaves --watch rows` reads the rows as the scene makes them.
  ...Array.from({ length: AUTUMN.VOICES }, (_, b) => ({ group: 11, name: `autumn's voice ${b} (was the bass, values 0-4; now log bands ${AUTUMN.runOf(b)[0]}-${AUTUMN.runOf(b)[1] - 1})`, effects: ['autumn-leaves'],
    mirrors: b === 0 ? [['overlay/autumn.js', 'for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 5), new: (t) => AUTUMN.loudness(t.f, b, 1) })),

  // Group 12: the New Year fireworks' eight launch sites. The 2D fireworks heard the bass (bandAverage(0, 0.18), values 0-4) of the slices;
  // site b is the mean of a run of three log bands (runOf(b)), from 84 Hz for the left-hand site to 4.4 kHz for the right-hand one, as its
  // loudness() has it, without Gain (the kit's level carries Gain). Different on purpose, so they have no limit:
  // `--steps state --only new-year-fireworks --watch rows` reads the rows as the scene makes them.
  ...Array.from({ length: FIREWORKS.VOICES }, (_, b) => ({ group: 12, name: `fireworks' site ${b} (was the bass, values 0-4; now log bands ${FIREWORKS.runOf(b)[0]}-${FIREWORKS.runOf(b)[1] - 1})`, effects: ['new-year-fireworks'],
    mirrors: b === 0 ? [['overlay/fireworks.js', 'for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 5), new: (t) => FIREWORKS.loudness(t.f, b, 1) })),

  // Group 13: the Lunar New Year's eight voices, which light the lanterns. The 2D lanterns heard the bass (bandAverage(0, 0.18), values 0-4) and
  // the mids (bandAverage(0.18, 0.55), values 5-16) of the slices; voice b is the mean of a run of three log bands (runOf(b)), from 84 Hz for the
  // left-hand end of the strings to 4.4 kHz for the right-hand end, as its loudness() has it, without Gain (the kit's level carries Gain).
  // Different on purpose, so they have no limit: `--steps state --only lunar-new-year-lanterns --watch rows` reads the rows as the scene makes them.
  ...Array.from({ length: LUNAR.VOICES }, (_, b) => ({ group: 13, name: `lunar's voice ${b} (was the bass and mids, values 0-16; now log bands ${LUNAR.runOf(b)[0]}-${LUNAR.runOf(b)[1] - 1})`, effects: ['lunar-new-year-lanterns'],
    mirrors: b === 0 ? [['overlay/lunar.js', 'for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heardBands, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 17), new: (t) => LUNAR.loudness(t.f, b, 1) })),

  // Group 14: Valentine's eight voices, which turn the heart's columns. The 2D hearts heard the bass, the mids and the treble of the slices
  // (bandAverage: values 0-4, 5-16 and 17-31) and the waveform's loudness; voice b is the mean of a run of three log bands (runOf(b)), from
  // 84 Hz for the left-hand edge of the heart to 4.4 kHz for the right-hand one, as its loudness() has it, without Gain (the kit's level carries
  // Gain). Different on purpose, so they have no limit: `--steps state --only valentines-hearts --watch rows` reads the rows as the scene makes them.
  ...Array.from({ length: VALENTINE.VOICES }, (_, b) => ({ group: 14, name: `valentine's voice ${b} (was the bass and mids, values 0-16; now log bands ${VALENTINE.runOf(b)[0]}-${VALENTINE.runOf(b)[1] - 1})`, effects: ['valentines-hearts'],
    mirrors: b === 0 ? [['overlay/valentine.js', 'for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 17), new: (t) => VALENTINE.loudness(t.f, b, 1) })),

  // Group 15: St Patrick's eight stops, the rainbow's colours. The 2D shamrocks heard the bass, the mids and the treble of the slices
  // (bandAverage: values 0-4, 5-16 and 17-31); stop b is the mean of a run of three log bands (runOf(b)), from 84 Hz for the bow's red outer
  // edge to 4.4 kHz for its violet inner one, as its loudness() has it, without Gain (the kit's level carries Gain). Different on purpose, so
  // they have no limit: `--steps state --only st-patricks-shamrocks --watch rows` reads the rows as the scene makes them.
  ...Array.from({ length: SHAMROCKS.VOICES }, (_, b) => ({ group: 15, name: `st patrick's stop ${b} (was the bass, mids and treble, values 0-31; now log bands ${SHAMROCKS.runOf(b)[0]}-${SHAMROCKS.runOf(b)[1] - 1})`, effects: ['st-patricks-shamrocks'],
    mirrors: b === 0 ? [['overlay/shamrocks.js', 'for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 32), new: (t) => SHAMROCKS.loudness(t.f, b, 1) })),

  // Group 16: the Easter eggs' eight runs, which shape the ornament the voice writes. The 2D eggs heard the bass, the mids and the treble of
  // the slices (bandAverage: values 0-4, 5-16 and 17-31); run b is the mean of a run of three log bands (runOf(b)), from 84 Hz to 4.4 kHz, as
  // its loudness() has it, without Gain (the kit's level carries Gain). Different on purpose, so they have no limit.
  ...Array.from({ length: EASTER.VOICES }, (_, b) => ({ group: 16, name: `the eggs' run ${b} (was the bass, the mids and the treble, values 0-31; now log bands ${EASTER.runOf(b)[0]}-${EASTER.runOf(b)[1] - 1})`, effects: ['easter-eggs'],
    mirrors: b === 0 ? [['overlay/easter.js', 'for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 32), new: (t) => EASTER.loudness(t.f, b, 1) })),

  // Group 17: the Día de Muertos skull's eight voices, which choose the places of the face its icing is re-piped in. The 2D calavera heard the
  // bass, the mids and the treble of the slices (bandAverage: values 0-4, 5-16 and 17-31); voice b is the mean of a run of three log bands
  // (runOf(b)), from 84 Hz for the chin to 4.4 kHz for the crown lace, as its loudness() has it, without Gain (the kit's level carries Gain).
  // Different on purpose, so they have no limit: `--steps state --only dia-de-muertos-calavera --watch rows` reads the rows as the scene makes them.
  ...Array.from({ length: MUERTOS.VOICES }, (_, b) => ({ group: 17, name: `muertos's voice ${b} (was the bass, mids and treble, values 0-31; now log bands ${MUERTOS.runOf(b)[0]}-${MUERTOS.runOf(b)[1] - 1})`, effects: ['dia-de-muertos-calavera'],
    mirrors: b === 0 ? [['overlay/muertos.js', 'for (let b = 0; b < VOICES; b++) bands[b] = micActive ? loudness(heard, b, 1) : 0;']] : undefined,
    old: (t) => avg(t.f, 0, 32), new: (t) => MUERTOS.loudness(t.f, b, 1) })),
];

// Group 4: the bar and spectrum effects. Each lays `count` bars over the spectrum; `gain` is
// the LOG_GAIN constant of its file (read out of the file by the tool).
export const barEffects = [
  { name: 'visualizer', file: 'overlay/factories/visualizer.js', count: 20, what: '20 bars (the default)', mirrors: 'value = TimbreHelix.spread(frequencies, i, numBars) * LOG_GAIN * cfgGain;', oldIndex: (i) => i },
  { name: 'peak-hold', file: 'overlay/factories/peak-hold.js', count: 20, what: '20 bars (the default)', mirrors: 'value = TimbreHelix.spread(frequencies, i, numBars) * LOG_GAIN * cfgGain;', oldIndex: (i) => i },
  { name: 'sine-bars', file: 'overlay/factories/sine-bars.js', count: 20, what: '20 bars (the default)', mirrors: 'value = TimbreHelix.spread(frequencies, i, numBars) * LOG_GAIN * cfgGain;', oldIndex: (i) => i },
  { name: 'ring-bars', file: 'overlay/factories/ring-bars.js', count: 15, what: '15 spokes a side (30 spokes, the default)', mirrors: 'return TimbreHelix.spread(frequencies, Math.min(offset, Math.ceil(half) - 1), half) * LOG_GAIN * cfgGain;', oldIndex: (i) => Math.min(31, Math.floor(i / 15 * 32)) },
  { name: 'spectrogram', file: 'overlay/factories/spectrogram.js', count: 32, what: '32 rows', mirrors: 'return frequencies.map(v => Math.min(255, v * LOG_GAIN * cfgGain));', oldIndex: (i) => i },
  { name: 'tunnel', file: 'overlay/factories/tunnel.js', count: 14, what: '14 rails', mirrors: 'return Math.min(1, (TimbreHelix.spread(frequencies, s, STREAKS) / 255) * LOG_GAIN * cfgGain);', oldIndex: (i) => Math.min(31, Math.floor(i * 32 / 14)) },
  { name: 'peaks-mirror', file: 'overlay/factories/peaks-mirror.js', count: 11, what: '11 columns a side', mirrors: 'const v = TimbreHelix.spread(frequencies, dist, mid + 0.5) / 255 * LOG_GAIN * cfgGain;', oldIndex: (i) => Math.min(31, Math.floor(i / 10 * 31)) },
  { name: 'mountains-2d', file: 'overlay/factories/mountains-2d.js', count: 11, what: '11 columns a side', mirrors: 'const v = TimbreHelix.spread(frequencies, dist, mid + 0.5) / 255 * LOG_GAIN * cfgGain;', oldIndex: (i) => Math.min(31, Math.floor(i / 10 * 31)) },
  { name: 'vaporwave', file: 'overlay/factories/vaporwave.js', count: 11, what: '11 columns a side', mirrors: 'const v = TimbreHelix.spread(frequencies, dist, mid + 0.5) / 255 * LOG_GAIN * cfgGain;', oldIndex: (i) => Math.min(31, Math.floor(i / 10 * 31)) },
];
export const barValues = (t, effect, gain) => Array.from({ length: effect.count }, (_, i) => Math.min(255, HX.spread(t.f, i, effect.count) * gain));
export const oldBarValues = (t, effect) => Array.from({ length: effect.count }, (_, i) => t.f[effect.oldIndex(i)]);

// Every line of an effect this file mirrors: [file, text].
export const mirrored = [...readers.flatMap((r) => r.mirrors || []), ...barEffects.map((e) => [e.file, e.mirrors])];

// The scene kit's own beat detector, as it ran on every frame before the sampler found the
// beats: at 60 frames a second over the old level. Returns the beats' times, in seconds.
export function kitBeats(ticks) {
  const level = readers.find((r) => r.group === 6).old;
  let average = 0, seeded = false, last = -Infinity; const at = [];
  const frames = Math.floor(ticks[ticks.length - 1].t * 60);
  for (let frame = 0; frame < frames; frame++) {
    const ms = frame * 1000 / 60, t = ticks[Math.min(ticks.length - 1, Math.max(0, Math.floor(ms / 33) - 1))], lv = level(t);
    if (!seeded) { average = lv; seeded = true; }
    if (lv > average * 1.35 + 0.07 && ms - last >= 220) { at.push((ms / 1000).toFixed(2)); last = ms; }
    average += (lv - average) * (1 - Math.exp(-2 / 60));
  }
  return at;
}
