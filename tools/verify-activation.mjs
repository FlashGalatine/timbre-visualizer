// Exercise the actual cold bootstrap, receiver and scene kit. Deliveries are
// controlled here so a second source cannot mask a missing retry with a sync.
export async function verifyActivation(context, overlayUrl, check) {
  for (const pinned of [false, true]) {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const label = pinned ? 'pinned' : 'dock';
    const factoryPath = '**/timbre-overlay/factories/rose.js';
    try {
      await page.route(/\/timbre-shared\/panel-client-sb\.js(?:\?|$)/, (r) => r.fulfill({ body: '', contentType: 'text/javascript' }));
      await page.route(factoryPath, (r) => r.abort());
      await page.goto(overlayUrl + (pinned ? '&visualizer=rose' : ''));
      const defaultVisible = await page.evaluate((pinned) => {
        const cfg = { ...TIMBRE.defaultConfig(), activeViz: pinned ? 'matrix' : 'rose', gain: 131 };
        window.replayRose = () => window.dispatchEvent(new CustomEvent('svc:message', { detail: { type: 'timbre:config', config: cfg } }));
        window.roseDraws = () => {
          if (currentVizName !== 'rose' || !window.__timbre.scene) return false;
          currentViz.draw(performance.now(), 1 / 60);
          const gl = canvas3d.getContext('webgl2'), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
          const bytes = new Uint8Array(w * h * 4);
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
          return bytes.some((v, i) => i % 4 === 3 && v > 0);
        };
        replayRose();
        return currentVizName === 'visualizer' && canvas2d.style.display !== 'none' && window.__timbre.config.gain === 100;
      }, pinned);
      await page.unroute(factoryPath);
      await page.addScriptTag({ url: new URL('/timbre-overlay/factories/rose.js', overlayUrl).href });
      const ready = await page.evaluate(() => {
        replayRose();
        const active = currentViz, drawn = roseDraws();
        replayRose();
        return drawn && currentViz === active && window.__timbre.config.gain === 131;
      });
      check(label + ': replay after a missing script draws and a healthy duplicate keeps the scene', defaultVisible && ready);

      for (const failure of ['factory', 'start', 'build', 'cleanup', 'no THREE']) {
        const result = await page.evaluate((mode) => {
          setActiveViz('visualizer');
          const factory = VIZ_FACTORIES.rose, library = window.THREE;
          let disposed = 0, attempts = 0;
          VIZ_FACTORIES.rose = () => {
            attempts++;
            if (mode === 'factory') throw Error('once');
            if (mode === 'start') return { start() { throw Error('once'); }, stop() { disposed++; }, draw() { throw Error('partial draw'); } };
            if (mode === 'no THREE') { window.THREE = undefined; return factory(); }
            return TimbreScene.factory(() => ({
              frame: { width: 2, height: 2, center: [0, 0, 0] }, fov: 30, pitch: 0,
              build(k) {
                if (mode === 'cleanup') k.keep({ dispose() { disposed++; throw Error('cleanup'); } });
                k.keep({ dispose() { disposed++; } });
                throw Error('once');
              },
            }))();
          };
          try { replayRose(); } finally { VIZ_FACTORIES.rose = factory; window.THREE = library; }
          const fallback = currentVizName === 'visualizer' && !window.__timbre.scene;
          replayRose();
          return { attempts, fallback, drawn: roseDraws(), disposed };
        }, failure);
        const count = failure === 'cleanup' ? 2 : ['start', 'build'].includes(failure) ? 1 : 0;
        check(label + ': replay recovers from ' + failure, result.attempts === 1 && result.fallback && result.drawn && result.disposed === count, JSON.stringify(result));
      }

      const restored = await page.evaluate(async () => {
        const gl = canvas3d.getContext('webgl2'), lose = gl.getExtension('WEBGL_lose_context');
        if (!lose) return { error: 'WEBGL_lose_context unavailable' };
        const event = (name, action) => new Promise((resolve) => {
          const timer = setTimeout(() => resolve(false), 5000);
          canvas3d.addEventListener(name, () => { clearTimeout(timer); resolve(true); }, { once: true });
          action();
        });
        setActiveViz('visualizer');
        if (!await event('webglcontextlost', () => lose.loseContext())) return { error: 'loss timeout' };
        replayRose();
        const fallback = currentVizName === 'visualizer';
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (!await event('webglcontextrestored', () => lose.restoreContext())) return { error: 'restore timeout' };
        replayRose();
        return { fallback, drawn: roseDraws() };
      });
      check(label + ': retry after WebGL restoration draws without a dock switch', restored.fallback && restored.drawn && errors.length === 0, JSON.stringify({ restored, errors }));
    } finally {
      await page.close();
    }
  }
}
