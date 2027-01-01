// Real dock and overlays, with the WebSocket intercepted before the first page script.
// Both simulated bots have the same instance ID, as cloned installs can do.
import { setTimeout as sleep } from 'node:timers/promises';

export async function verifyHandoff(context, controlUrl, overlayUrl, check) {
  const pages = [], peers = new Set(), calls = [], errors = [], hellos = [];
  const A = 'Studio A & Co', B = 'Studio B';
  const pin = '&sbinstance=' + encodeURIComponent(A);
  const first = { activeViz: 'matrix', gain: 140, bars: 12, micProcessing: false };
  const foreign = { activeViz: 'waveform', gain: 42, bars: 19, micProcessing: true };
  let name = A, mode = 'silent', saved = first, identity = 'same';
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
  async function open(url, clock = false, setup) {
    const page = await context.newPage();
    if (clock) await page.clock.install();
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
      const owner = name, token = identity;
      hellos.push(owner);
      peers.add(peer);
      peer.onClose(() => peers.delete(peer));
      peer.onMessage(raw => {
        const message = JSON.parse(raw);
        calls.push({ owner, token, message });
        const { request, id, args } = message;
        if (request === 'Subscribe') {
          if (mode !== 'no-ack') peer.send(JSON.stringify({ id, status: mode === 'refuse' ? 'error' : 'ok' }));
          return;
        }
        peer.send(JSON.stringify({ id, status: 'ok', args: { queueName: 'Timbre' } }));
        if (args.config) {
          if (mode === 'drop-save') return;
          saved = JSON.parse(args.config);
          replay(saved);
        } else if (mode === 'ready') replay(saved);
        else if (mode === 'empty') emit(peer, { type: 'timbre:empty' });
        else if (mode === 'damaged') emit(peer, { type: 'timbre:error', code: 'bad-cache' });
      });
      peer.send(JSON.stringify({ request: 'Hello', info: { name: owner, instanceId: token } }));
      if (owner === B) emit(peer, { type: 'timbre:config', config: foreign });
    });
    await setup?.(page);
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
    // An unnamed dock has no destination for edits until the first
    // successful subscription. A Hello alone must not unlock it.
    mode = 'refuse';
    const unbound = await open(controlUrl);
    const refusedFirst = await wait(async () => /subscription.*refused/i.test(await line(unbound)));
    check('a refused first subscription does not let an unnamed dock hold edits or open a preview',
      refusedFirst && await unbound.evaluate(() =>
        [...document.querySelectorAll('section, details')].every(section => section.inert)));
    await unbound.close();
    peers.clear();

    // The prior transport sends a sync immediately, even to the wrong
    // instance. A refreshed page must not reuse that cached script URL.
    for (const url of [overlayUrl, controlUrl]) {
      const refreshed = await open(url + pin, false, page =>
        page.route('**/timbre-shared/panel-client-sb.js', r => r.fulfill({
          contentType: 'text/javascript', body: 'window.usedLegacyTransport = true;',
        })));
      check('refresh skips the pre-handoff script cache for ' + (url === overlayUrl ? 'source' : 'dock'),
        await refreshed.evaluate(() => !window.usedLegacyTransport && !!window.sbTargetName?.()));
      await refreshed.close();
    }
    peers.clear();

    // OBS can load a current page beside a cached transport that never
    // checked Hello, or beside a core that predates named capture.
    const mixed = await open(overlayUrl + pin, false, page =>
      page.route(/\/panel-client-sb\.js(?:\?|$)/, r => r.fulfill({
        contentType: 'text/javascript',
        body: `window.dispatchEvent(new CustomEvent('sb:connection', { detail: { connected: true } }));
          window.dispatchEvent(new CustomEvent('svc:message', {
            detail: { type: 'timbre:config', config: ${JSON.stringify(foreign)} }
          }));`,
      })));
    const cached = await picture(mixed);
    check('a named overlay ignores an older transport without verified identity',
      cached.asks === 0 && cached.gain === 100, JSON.stringify(cached));
    await mixed.close();
    const oldCore = await open(overlayUrl + pin, false, page =>
      page.route(/\/core\.js(?:\?|$)/, async r => {
        const response = await r.fetch();
        const body = (await response.text()).replaceAll('awaitInstance', 'legacyCoreFlag');
        await r.fulfill({ response, body });
      }));
    check('a named page with no capture gate in cached core cannot open the default mic',
      (await picture(oldCore)).asks === 0);
    await oldCore.close();
    peers.clear();

    // A local WebSocket override takes precedence over the dock's URL.
    // Both kinds of new source must get the same port as the dock.
    mode = 'ready';
    const overridden = await open(controlUrl + pin, false, page =>
      page.addInitScript(() => {
        if (window === window.top) window.__SB_WS_URL = 'ws://127.0.0.1:28111/';
      }));
    await wait(async () => (await overridden.inputValue('#activeViz')) === 'matrix');
    await overridden.click('details summary');
    await overridden.click('#btnCopySource');
    const pair = await overridden.evaluate(() => [
      document.querySelector('#previewFrame').src, document.querySelector('#txtSourceAddress').value,
    ]);
    check('the preview and copy both use the effective WebSocket port with the right name',
      pair.every(url => url && new URL(url).searchParams.get('sbport') === '28111' &&
        new URL(url).searchParams.get('sbinstance') === A), JSON.stringify(pair));
    await overridden.close();
    const custom = await open(controlUrl + pin, false, page =>
      page.addInitScript(() => {
        if (window === window.top) window.__SB_WS_URL = 'ws://127.0.0.1:28111/custom';
      }));
    await custom.click('details summary');
    await custom.click('#btnCopySource');
    check('an unrepresentable endpoint cannot silently redirect a new source to another bot',
      await custom.evaluate(() => document.querySelector('#previewFrame').src === 'about:blank' &&
        !document.querySelector('#txtSourceAddress').value &&
        /WebSocket/.test(document.querySelector('#sourceCopyNote').textContent)));
    await custom.close();
    peers.clear();

    // An OBS source can be the only open page. A single missed reply must
    // neither start the default mic nor leave the source silent forever.
    mode = 'silent';
    const marker = calls.length;
    const solo = await open(overlayUrl + pin, true);
    const requested = await wait(() => calls.slice(marker).some(c => c.message.args?.reason));
    await solo.clock.fastForward(2000);
    const muted = (await picture(solo)).asks === 0;
    mode = 'ready';
    saved = first;
    await solo.clock.fastForward(5000);
    const heard = await wait(async () => (await picture(solo)).asks === 1, 2000);
    const active = await picture(solo);
    check('a named source alone retries a lost sync and opens only the saved mic',
      requested && muted && heard && active.viz === 'matrix' && !active.processing && active.gain === 140, JSON.stringify(active));
    const firstCount = calls.length;
    await solo.clock.fastForward(65000);
    await sleep(100);
    check('a successful read stops retries without any writes or repeated capture',
      calls.length === firstCount && !calls.slice(marker).some(c => c.message.args?.config) && (await picture(solo)).asks === 1);
    await solo.close();
    peers.clear();

    // A queued action may fail temporarily, including after a successful
    // empty sync. A subsequent successful read must stop the dock's retry.
    mode = 'empty';
    const blank = await open(controlUrl + pin, true);
    const connected = pg => line(pg).then(text => text === 'Streamer.bot connected');
    await wait(() => connected(blank));
    for (const peer of peers) emit(peer, { type: 'timbre:error', code: 'exception' });
    const failedRead = await wait(async () => /failed/i.test(await line(blank)));
    const reads = () => calls.filter(c => c.message.args?.reason === 'dock-retry').length;
    const beforeRetry = reads();
    await blank.clock.fastForward(5100);
    await wait(() => reads() > beforeRetry);
    const recovered = await wait(() => connected(blank), 1500);
    await blank.clock.fastForward(5100);
    await sleep(100);
    check('an empty retry clears a transient error and stops further reads',
      failedRead && recovered && reads() === beforeRetry + 1, await line(blank));
    mode = 'drop-save';
    const unanswered = pushes().length;
    await editGain(blank, 162);
    await blank.clock.fastForward(200);
    const sent = await wait(() => pushes().length > unanswered);
    const saving = await line(blank);
    check('a queued save is visibly pending until its settings come back',
      /saving/i.test(saving) && !await connected(blank), saving);
    for (const peer of peers) emit(peer, { type: 'timbre:empty' });
    await blank.clock.fastForward(1900);
    const noAck = await wait(async () => /did not answer/i.test(await line(blank)), 1000);
    mode = 'ready';
    await blank.clock.fastForward(5100);
    check('an empty read never acknowledges an unanswered edit or discards its retry',
      sent && noAck && await wait(() => saved.gain === 162, 1500) && pushes().length === unanswered + 2);
    await blank.close();
    peers.clear();

    // Deleting the saved value does not reset already open pages. A
    // reconnect to the same bot must not replace their look with defaults.
    saved = first;
    mode = 'ready';
    const kept = await open(controlUrl + pin);
    const initial = await wait(async () => (await kept.inputValue('#activeViz')) === 'matrix');
    await switchTo(A, 'empty');
    await wait(async () => /offline/i.test(await line(kept)));
    const countBefore = pushes().length;
    await editGain(kept, 137);
    const resent = await wait(() => pushes().length > countBefore);
    check('an empty same-bot reconnect retains the open dock settings under an offline edit',
      initial && resent && saved.gain === 137 && saved.activeViz === 'matrix' && saved.bars === 12 && !saved.micProcessing);
    await kept.close();
    peers.clear();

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

    // An installation can be replaced without changing its name. New pages
    // have no previous ID to compare with the replacement's Hello.
    await damaged.close();
    peers.clear();
    mode = 'ready';
    saved = first;
    const ownerDock = await open(controlUrl + pin, true);
    const bound = await wait(() => connected(ownerDock));
    await ownerDock.click('#btnCopySource');
    const priorAddress = await ownerDock.inputValue('#txtSourceAddress');
    identity = 'replacement';
    await switchTo(A, 'ready');
    await wait(async () => /offline/.test(await line(ownerDock)));
    await ownerDock.clock.fastForward(3000);
    const mismatch = await wait(async () => /wrong.*instance/i.test(await line(ownerDock)), 2000);
    await ownerDock.click('details summary');
    await ownerDock.evaluate(() => document.querySelector('#btnCopySource').click());
    const child = () => ownerDock.frames().find(f => f.url().includes('/timbre-overlay/'));
    await wait(() => calls.some(c => c.token === 'replacement' && c.message.request === 'DoAction'), 3000);
    const wrongCalls = calls.filter(c => c.token === 'replacement').length;
    const newAddress = await ownerDock.inputValue('#txtSourceAddress');
    check('a known wrong ID under the same name cannot start a fresh preview or issue a new address',
      bound && priorAddress && mismatch && !wrongCalls && !child() && !newAddress, JSON.stringify({ wrongCalls, child: !!child(), mismatch, issued: !!newAddress }));
    identity = 'same';
    await switchTo(A, 'ready');
    await ownerDock.clock.fastForward(6000);
    const resumedPreview = await wait(async () => child() && await child().evaluate(() => window.__timbre?.micActive), 5500);
    await ownerDock.evaluate(() => document.querySelector('#btnCopySource').click());
    check('the pending preview and Copy resume when the original ID is verified again',
      resumedPreview && await connected(ownerDock) && await ownerDock.inputValue('#txtSourceAddress') === priorAddress);
    check('no page exceptions in the handoff checks', !errors.length, errors.join(' | '));
  } finally {
    await Promise.all(pages.filter(p => !p.isClosed()).map(p => p.close()));
  }
}
