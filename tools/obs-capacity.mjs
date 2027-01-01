// Re-score a recorded OBS ramp offline. Do not infer a machine-independent
// source count from a page's load time or an output frame count alone.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

function requireValue(valid, key) {
  if (!valid) throw new Error('Missing or invalid ' + key);
}
function validateLimits({ targetFps, maxLagPct, minSourceFps }) {
  requireValue(Number.isFinite(targetFps) && targetFps > 0, 'output FPS');
  requireValue(Number.isFinite(maxLagPct) && maxLagPct >= 0 && maxLagPct <= 100, 'lag percentage');
  requireValue(Number.isFinite(minSourceFps) && minSourceFps >= 0, 'source FPS');
}

export function classify(row, limits) {
  validateLimits(limits);
  const { count, frames, missed, frameMs, minSourceFps, ready } = row;
  requireValue(Number.isSafeInteger(count) && count >= 0, 'source count');
  requireValue(Number.isSafeInteger(frames) && frames > 0, 'frame count');
  requireValue(Number.isSafeInteger(missed) && missed >= 0 && missed <= frames, 'missed frames');
  requireValue(Number.isFinite(frameMs) && frameMs >= 0, 'render time');
  requireValue(!count ? minSourceFps === null : Number.isFinite(minSourceFps) && minSourceFps >= 0, 'page draw rate');
  requireValue(typeof ready === 'boolean', 'source readiness');

  const failures = [];
  if (!ready) failures.push('source unavailable');
  if (100 * missed / frames > limits.maxLagPct) failures.push('rendering lag');
  if (frameMs > 1000 / limits.targetFps) failures.push('frame budget');
  if (count && minSourceFps < limits.minSourceFps) failures.push('page draw rate');
  return failures;
}

export function summarize(rows, limits) {
  validateLimits(limits);
  const groups = new Map();
  for (const row of rows) {
    if (row.phase !== 'ramp') continue;
    const { series, count } = row;
    requireValue(typeof series === 'string' && series.trim(), 'series name');
    const pass = classify(row, limits).length === 0;
    if (!groups.has(series)) groups.set(series, new Map());
    const counts = groups.get(series);
    if (!counts.has(count)) counts.set(count, []);
    counts.get(count).push(pass);
  }
  requireValue(groups.size, 'ramp data');
  return Array.from(groups, ([series, counts]) => {
    const result = { series, lastPass: null, firstFail: null, uncertain: null, mixed: [] };
    for (let n = 0; n < counts.size; n++) {
      requireValue(counts.has(n), 'count ' + n + ' for ' + series);
      const trials = counts.get(n);
      const passed = trials.filter(Boolean).length;
      if (passed && passed < trials.length) result.mixed.push(n);
      // A later pass cannot prove a continuous run past a failed or tied count.
      if (result.firstFail !== null || result.uncertain !== null) continue;
      if (passed * 2 === trials.length) result.uncertain = n;
      else if (passed * 2 < trials.length) result.firstFail = n;
      else result.lastPass = n;
    }
    return result;
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: {
      'max-lag-pct': { type: 'string' }, 'min-source-fps': { type: 'string' },
    } });
    requireValue(positionals.length === 1, 'trial file');
    const { rows, targetFps, screen } = JSON.parse(readFileSync(positionals[0], 'utf8'));
    const limits = { targetFps, maxLagPct: screen?.maxLagPct, minSourceFps: screen?.minSourceFps };
    for (const [option, key] of [['max-lag-pct', 'maxLagPct'], ['min-source-fps', 'minSourceFps']]) {
      if (values[option] === undefined) continue;
      requireValue(values[option].trim(), option);
      limits[key] = Number(values[option]);
    }
    const series = summarize(rows, limits);
    console.log(JSON.stringify({ limits, series }, null, 2));
  } catch (error) {
    console.error(error.message);
    console.error('Usage: node tools/obs-capacity.mjs trial.json [--max-lag-pct 0] [--min-source-fps 54]');
    process.exitCode = 1;
  }
}
