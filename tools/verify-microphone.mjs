// Check what the browser actually opened, not just the constraints it was given.
// Run only inside the render suite's synthetic-media context.
export async function verifyMicrophone(ctxt, controlUrl, urls, check) {
  const dock = await ctxt.newPage();
  const pages = [];
  try {
    await dock.goto(controlUrl);
    await dock.waitForFunction(() => document.querySelector('#sbStatus').classList.contains('on'), null, { timeout: 8000 });
    await dock.click('#btnMicRefresh');
    const selected = await dock.waitForFunction(() =>
      [...document.querySelector('#micSelect').options].find(o =>
        o.value && !o.dataset.missing && !['default', 'communications'].includes(o.value))?.value,
    null, { timeout: 8000 }).then(handle => handle.jsonValue());
    for (const url of urls) {
      const page = await ctxt.newPage();
      pages.push(page);
      await page.addInitScript(() => {
        window.testTracks = [];
        const media = navigator.mediaDevices;
        const get = media.getUserMedia.bind(media);
        media.getUserMedia = async constraints => {
          const stream = await get(constraints);
          window.testTracks.push(...stream.getAudioTracks());
          return stream;
        };
      });
      await page.goto(url);
    }
    await dock.selectOption('#micSelect', selected);
    for (const processing of [true, false]) {
      await dock.locator('#micProcessing').setChecked(processing);
      for (const page of pages) {
        const actual = await page.waitForFunction(([id, setting]) => {
          const live = window.testTracks.filter(track => track.readyState === 'live');
          const { config, micActive } = window.__timbre;
          if (micActive && config.mic.deviceId === id && config.micProcessing === setting && live.length === 1)
            return { matched: live[0].getSettings().deviceId === id };
        }, [selected, processing], { timeout: 10000 }).then(handle => handle.jsonValue());
        const size = new URL(page.url()).pathname.split('-').at(-1).split('.')[0];
        check(`${size} opens the selected synthetic microphone with processing ${processing ? 'on' : 'off'}`, actual.matched);
      }
    }
    await dock.selectOption('#micSelect', '');
    await dock.locator('#micProcessing').setChecked(true);
    await pages[0].waitForFunction(() => !window.__timbre.config.mic.deviceId && window.__timbre.config.micProcessing);
  } finally {
    await Promise.all([dock, ...pages].map(page => page.close()));
  }
}
