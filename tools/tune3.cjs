const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const tests = [
  ['filiz', 0.06, 0.06], ['filiz', 0.08, 0.08], ['filiz', 0.10, 0.09],
  ['cekirge', 0.10, 0.08], ['cekirge', 0.12, 0.10],
  ['katir', 0.075, 0.075], ['katir', 0.10, 0.10], ['katir', 0.13, 0.12], ['katir', 0.16, 0.14],
  ['ayca', 0.065, 0.07], ['ayca', 0.08, 0.08], ['ayca', 0.10, 0.09],
];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  for (const [id, st, da] of tests) {
    const r = await page.evaluate(([id, st, da]) => {
      const K = window.__KT, C = K.CONFIG, G = K.Game;
      if (!window.__origV) window.__origV = JSON.parse(JSON.stringify(C.vehicles));
      C.vehicles[id].suspension = Object.assign({}, window.__origV[id].suspension, { stiffness: st, damping: da });
      K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      const ch = G.car.chassis;
      G.setAutoInput({ gas: true, brake: false });
      const hs = []; let i = 0, air = 0, maxTilt = 0;
      for (; i < 60 * 35 && G.run && G.run.phase === 'running'; i++) { G.updateFrame(1000 / 60); const d = G.debugState(); if (d.airborne) air++; if (Math.abs(d.tiltRad) > maxTilt) maxTilt = Math.abs(d.tiltRad); if (i % 120 === 119) hs.push(((d.surfaceY - ch.position.y) / 16).toFixed(1)); }
      const d = G.debugState(); if (G.run) G.abandon(); K.goScreen('menu');
      return { h: hs.join(','), dist: +d.maxDistM.toFixed(0), leaves: d.leaves, air: +(d.airTime).toFixed(1), tilt: +maxTilt.toFixed(2), fuel: +d.fuel.toFixed(0), why: (d.endReason || 'run') };
    }, [id, st, da]);
    console.log(id, st + '/' + da, JSON.stringify(r));
  }
  await browser.close();
})();
