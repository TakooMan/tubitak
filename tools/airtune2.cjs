const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const inert = await page.evaluate(() => {
    const K = window.__KT, G = K.Game; const res = {};
    for (const id of ['filiz', 'cekirge', 'katir', 'ayca']) {
      K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
      for (let i = 0; i < 20; i++) G.updateFrame(1000 / 60);
      const ch = G.car.chassis; res[id] = { inertia: +ch.inertia.toFixed(1), iSI: +(ch.inertia / 256).toFixed(3) };
      if (G.run) G.abandon(); K.goScreen('menu');
    }
    return res;
  });
  console.log('INERTIA', JSON.stringify(inert));
  const tests = [];
  for (const [id, alpha, cap] of [['filiz', 10, 7], ['filiz', 14, 7.5], ['filiz', 18, 8], ['filiz', 24, 8], ['cekirge', 14, 8], ['cekirge', 20, 9], ['katir', 6, 5], ['katir', 9, 5.5], ['ayca', 12, 7.5], ['ayca', 16, 8], ['ayca', 22, 8.5]]) {
    tests.push({ id, alpha, cap, torque: +(alpha * inert[id].iSI).toFixed(2) });
  }
  for (const t of tests) {
    const r = await page.evaluate((t) => {
      const K = window.__KT, C = K.CONFIG, G = K.Game;
      if (!window.__origV) window.__origV = JSON.parse(JSON.stringify(C.vehicles));
      C.vehicles[t.id].airTorque = t.torque; C.vehicles[t.id].maxAirSpin = t.cap;
      K.goScreen('menu'); G.startRun(t.id); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      let i = 0, lastFlips = 0; const ev = [];
      for (; i < 60 * 110; i++) {
        G.setAutoInput({ gas: true, brake: false });
        G.updateFrame(1000 / 60);
        const d = G.debugState();
        if (d.flips > lastFlips) { lastFlips = d.flips; ev.push('FLIP@' + d.xM.toFixed(0)); }
        if (!G.run || G.run.phase !== 'running') break;
      }
      const d = G.debugState();
      const res = { torque: t.torque, dist: +d.maxDistM.toFixed(0), t: +d.time.toFixed(0), reason: (G.run && G.run.endReason) || 'run', flips: d.flips, air: +d.airTime.toFixed(1), leaves: d.leaves, ev: ev.join(' ') };
      if (G.run) G.abandon(); K.goScreen('menu');
      return res;
    }, t);
    console.log(t.id, 'a=' + t.alpha, 'cap=' + t.cap, JSON.stringify(r));
  }
  await browser.close();
})();
