// Real dock and overlays, with the WebSocket intercepted before the first page script.
// Both simulated bots have the same instance ID, as cloned installs can do.
import { setTimeout as sleep } from 'node:timers/promises';

export async function verifyHandoff(context, controlUrl, overlayUrl, check) {
  const pages = [], peers = new Set(), calls = [], errors = [], hellos = [];
  const A = 'Studio A & Co', B = 'Studio B';
  const pin = '&sbinstance=' + encodeURIComponent(A);
  const first = { activeViz: 'matrix', gain: 140, bars: 12, micProcessing: false };
  const foreign = { activeViz: 'waveform', gain: 42, bars: 19, micProcessing: true };
  let name = A, mode = 'silent', saved = first;
  const wait = async (fn, ms = 8000) => {
    const end = Date.now() + ms;
    do { if (await fn()) return true; await sleep(40); } while (Date.now() < end);
    return false;
  };
  const pushes = () => calls.filter(r => r.message.args?.config).map(r => JSON.parse(r.message.args.config));
  const emit = (peer, data) => peer.send(JSON.stringify({ event: { source: 'General', type: 'Custom' }, data }));
  const replay = config => peers.forEach(p => emit(p, { type: 'timbre:config', config }));
  const switchTo = async (next, how) => {
    name = next;
    mode = how;
    const old = [...peers];
    peers.clear();
    await Promise.all(old.map(peer => peer.close()));
  };
  async function open(url) {
    const page = await context.newPage();
    pages.push(page);
    page.on('pageerror', error => errors.push(String(error)));
    await page.addInitScript(() => {
      const media = navigator.mediaDevices;
      const capture = media.getUserMedia.bind(media);
      window.testMicRequests = [];
      media.getUserMedia = options => {
        window.testMicRequests.push(options.audio);
        return capture(options);
      };
    });
    await page.routeWebSocket('**', peer => {
      const owner = name;
      hellos.push(owner);
      peers.add(peer);
      peer.onClose(() => peers.delete(peer));
      peer.onMessage(raw => {
        const message = JSON.parse(raw);
        calls.push({ owner, message });
        const { request, id, args } = message;
        if (request === 'Subscribe') {
          if (mode !== 'no-ack') peer.send(JSON.stringify({ id, status: mode === 'refuse' ? 'error' : 'ok' }));
          return;
        }
        peer.send(JSON.stringify({ id, status: 'ok', args: { queueName: 'Timbre' } }));
        if (args.config) {
          saved = JSON.parse(args.config);
          replay(saved);
        } else if (mode === 'ready') replay(saved);
        else if (mode === 'damaged') emit(peer, { type: 'timbre:error', code: 'bad-cache' });
      });
      peer.send(JSON.stringify({ request: 'Hello', info: { name: owner, instanceId: 'same' } }));
      if (owner === B) emit(peer, { type: 'timbre:config', config: foreign });
    });
    await page.goto(url);
    return page;
  }
  const line = pg => pg.textContent('#sbStatusText');
  const picture = frame => frame.evaluate(() => ({
    viz: window.__timbre.currentVizName, processing: window.__timbre.config.micProcessing,
    gain: window.__timbre.config.gain, asks: window.testMicRequests.length,
  }));
  const editGain = async (dock, gain) => dock.locator('#g-gain').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, String(gain));
  try {
    const dock = await open(controlUrl + pin);
    await editGain(dock, 123);
    await sleep(1900);
    check('dock holds a pre-replay edit past 1.9 s and explains that a queue receipt is insufficient',
      !pushes().length && /waiting.*saved settings/i.test(await line(dock)) && /kept/i.test(await line(dock)));
    for (const peer of peers) {
      emit(peer, { type: 'timbre:config', config: [] });
      emit(peer, { type: 'timbre:error', code: 'exception' });
    }
    await sleep(250);
    check('a malformed snapshot and run failure release no edit', !pushes().length && /failed/i.test(await line(dock)));
    mode = 'ready';
    const follow = await open(overlayUrl);
    const merged = await wait(() => pushes().length > 0);
    check('a source joining mid-edit supplies the right base, with the original processing and bars',
      merged && pushes().length === 1 && saved.activeViz === 'matrix' && saved.gain === 123 && saved.bars === 12 && saved.micProcessing === false);
    const pinned = await open(overlayUrl + pin + '&visualizer=rose');
    await dock.click('details summary');
    const frame = () => dock.frames().find(f => f.url().includes('/timbre-overlay/'));
    const watching = await wait(async () => frame() && await frame().evaluate(() => window.__timbre?.micActive && !window.__timbre.config.micProcessing));
    check('the open preview uses the exact instance and the saved mic', watching && new URL(frame().url()).searchParams.get('sbinstance') === A);
    if (!frame()) throw new Error('No preview frame for the handoff checks');
    const states = () => Promise.all([follow, pinned, frame()].map(picture));
    const before = await states();
    await switchTo(B, 'ready');
    await wait(async () => /offline/.test(await line(dock)), 1000);
    await editGain(dock, 165);
    await sleep(3000);
    const wrong = calls.filter(x => x.owner === B);
    const after = await states();
    check('on A → B no socket subscribes, syncs or writes to the other name even with a shared ID',
      hellos.filter(owner => owner === B).length >= 4 && !wrong.length && /wrong.*instance/i.test(await line(dock)) && /kept/i.test(await line(dock)), await line(dock));
    check('A → B leaves the overlay, look pin and preview on A without switching microphones',
      before.map(s => s.viz).join() === 'matrix,rose,matrix' && before.every(s => !s.processing) && JSON.stringify(before) === JSON.stringify(after));
    const cold = await open(overlayUrl + pin + '&visualizer=sunburst-3d');
    await sleep(300);
    const refused = await picture(cold);
    check('a cold, instance-pinned page at B cannot open even the default microphone', refused.viz === 'sunburst-3d' && refused.asks === 0, JSON.stringify(refused));
    await cold.close();
    saved = { ...first, gain: 150, bars: 24 };
    await switchTo(A, 'ready');
    const resumed = await wait(async () => saved.gain === 165 && (await states()).every(s => s.gain === 165), 14000);
    check('back at A, the dock sends only its own offline edit over the new A snapshot',
      resumed && saved.bars === 24 && !saved.micProcessing && saved.activeViz === 'matrix' && pushes().length === 2);
    await Promise.all(pages.filter(p => !p.isClosed()).map(p => p.close()));
    peers.clear();
    for (const [how, pattern] of [['refuse', /subscription.*refused/i], ['no-ack', /subscription.*timed out/i]]) {
      mode = how;
      const index = calls.length;
      const failed = await open(controlUrl + pin);
      await editGain(failed, 132);
      const shown = await wait(async () => pattern.test(await line(failed)), 6000);
      check('dock reports ' + how + ' and sends no action', shown && calls.slice(index).every(x => x.message.request === 'Subscribe'), await line(failed));
      await failed.close();
    }
    // An old action's silent sync must never let an offline edit overwrite
    // an unknown snapshot. Retry a read even if the queue said OK.
    const mark = calls.length;
    const count = pushes().length;
    mode = 'silent';
    const legacy = await open(controlUrl + pin);
    await editGain(legacy, 146);
    const retried = await wait(() => calls.slice(mark).filter(c => c.message.args?.reason).length > 1);
    check('an older, silent action only gets read retries', retried && pushes().length === count);
    for (const peer of peers) emit(peer, { type: 'timbre:error', code: 'bad-cache' });
    await wait(async () => /damaged/.test(await line(legacy)));
    await sleep(300);
    check('damage cannot release an earlier edit', pushes().length === count);
    await legacy.close();
    mode = 'damaged';
    const damaged = await open(controlUrl + pin);
    const warned = await wait(async () => /damaged/.test(await line(damaged)));
    const prior = pushes().length;
    await editGain(damaged, 154);
    check('an explicit edit after the damaged-cache warning can recover', warned && await wait(() => pushes().length === prior + 1 && saved.gain === 154));
    check('no page exceptions in the handoff checks', !errors.length, errors.join(' | '));
  } finally {
    await Promise.all(pages.filter(p => !p.isClosed()).map(p => p.close()));
  }
}
