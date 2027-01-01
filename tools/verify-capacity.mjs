import { readFileSync } from 'node:fs';
import { classify, summarize } from './obs-capacity.mjs';

// No OBS process, WebSocket or physical devices are involved.
export function verifyCapacity(ok) {
  const screen = { targetFps: 60, maxLagPct: 0, minSourceFps: 54 };
  const sample = (count, overrides) => ({
    series: 'matrix-300-closed', count, phase: 'ramp', frames: 600, missed: 0,
    frameMs: 0.8, minSourceFps: count ? 60 : null, ready: true, ...overrides,
  });
  const throws = fn => {
    try { fn(); return false; } catch { return true; }
  };
  const passes = (row, settings = screen) => classify(row, settings).length === 0;
  ok(passes(sample(0)), 'zero sources is a valid baseline with no page rate');
  ok(!passes(sample(1, { missed: 1 })), 'the strict screen counts one missed frame');
  ok(passes(sample(1, { missed: 3 }), { ...screen, maxLagPct: 0.5 }) &&
    !passes(sample(1, { missed: 4 }), { ...screen, maxLagPct: 0.5 }),
    'user lag allowance is a percentage, inclusive at the exact boundary');
  ok(passes(sample(1, { minSourceFps: 54 })) && !passes(sample(1, { minSourceFps: 53.9 })),
    'a slow page can fail while OBS reports zero missed frames');
  ok(!passes(sample(1, { frameMs: 17 })) &&
    passes(sample(1, { frameMs: 17 }), { ...screen, targetFps: 30 }),
    'render time uses the specified output frame budget');
  ok(!passes(sample(1, { ready: false })), 'a failed source never passes on good timing alone');
  ok(throws(() => passes(sample(2, { minSourceFps: null }))) &&
    throws(() => passes(sample(1, { missed: -1 }))) && throws(() => passes(sample(0, { frames: 0 }))) &&
    throws(() => passes(sample(0), { ...screen, maxLagPct: NaN })),
    'missing samples, reset counters and invalid limits cannot produce a source limit');

  const fail = n => sample(n, { missed: 1 });
  const [a, b] = summarize([
    sample(0), sample(1), fail(2), sample(2), sample(2), fail(3), fail(3),
    sample(1, { phase: 'recovery', ready: false }),
    sample(0, { series: 'sunburst-300-open' }), sample(1, { series: 'sunburst-300-open' }),
  ], screen);
  ok(a.lastPass === 2 && a.firstFail === 3 && a.mixed.join() === '2',
    'repeated trials use a majority, flag mixed results and keep recovery separate');
  ok(b.lastPass === 1 && b.firstFail === null, 'a series ending in a pass has no inferred failure');
  const [bad] = summarize([fail(0), sample(1)], screen);
  ok(bad.firstFail === 0 && bad.lastPass === null, 'a failed baseline cannot certify a source count');
  const [tie] = summarize([sample(0), fail(1), sample(1), sample(2)], screen);
  ok(tie.lastPass === 0 && tie.firstFail === null && tie.uncertain === 1,
    'a tied result blocks extrapolation to higher counts');
  ok(throws(() => summarize([sample(0), sample(2)], screen)) &&
    throws(() => summarize([sample(1)], screen)), 'an omitted baseline or skipped count invalidates the ramp');

  // The published trial must stay usable by the same scorer as a new trial.
  const file = new URL('../docs/obs-capacity.json', import.meta.url);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  const limits = { targetFps: data.targetFps, ...data.screen };
  const results = summarize(data.rows, limits);
  const styles = ['matrix', 'sunburst-3d'].flatMap(id => [300, 1440, 1920].map(width => id + '-' + width));
  const names = [...styles, 'test-mix'].flatMap(id => [id + '-closed', id + '-open']);
  ok(names.length === results.length && names.every(name => results.some(r => r.series === name)),
    'the recorded ramps cover all three page sizes, the mix and both preview states');
  ok(results.every(({ series, lastPass, firstFail }) => {
    const runs = data.rows.filter(r => r.series === series);
    const failed = runs.filter(r => r.phase === 'ramp' && r.count === firstFail && !passes(r, limits));
    return lastPass > 0 && firstFail === lastPass + 1 && failed.length >= 2 &&
      runs.some(r => r.phase === 'recovery' && r.count === lastPass) &&
      [lastPass, lastPass - 1].every(n => runs.filter(r => r.phase === 'repeat' && r.count === n).length === 3);
  }), 'the first failing counts were repeated, with recovery and separate checks at and below the last pass');
}
