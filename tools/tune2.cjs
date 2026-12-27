const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const variants = [
  { n: 'mevcut .055/.055', s: null },
  { n: '.09/.08', s: { stiffness: 0.09, damping: 0.08 } },
  { n: '.12/.10', s: { stiffness: 0.12, damping: 0.10 } },
  { n: '.15/.12', s: { stiffness: 0.15, damping: 0.12 } },
  { n: '.09/.04', s: { stiffness: 0.09, damping: 0.04 } },
  { n: '.06/.03 (mevcut+az sönüm)', s: { stiffness: 0.06, damping: 0.03 } },
  { n: '.18/.15 spread .28', s: { stiffness: 0.18, damping: 0.15, spread: 0.28 } },
];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  for (const v of variants) {
    const r = await page.evaluate((v) => {
      const K = window.__KT, C = K.CONFIG, G = K.Game, T = K.Terrain;
      if (!window.__origV) window.__origV = JSON.parse(JSON.stringify(C.vehicles));
      C.vehicles.cekirge.suspension = Object.assign({}, window.__origV.cekirge.suspension, v.s || {});
      K.goScreen('menu'); G.startRun('cekirge'); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      const d0 = G.debugState(); const ch = G.car.chassis;
      const restH = ((d0.surfaceY - ch.position.y) / 16).toFixed(2);
      const g0 = Number(d0.gapRearM).toFixed(2) + '/' + Number(d0.gapFrontM).toFixed(2);
      G.setAutoInput({ gas: true, brake: false });
      const hs = []; let i = 0;
      for (; i < 60 * 14 && G.run && G.run.phase === 'running'; i++) { G.updateFrame(1000 / 60); if (i % 60 === 59) { const d = G.debugState(); hs.push(((d.surfaceY - ch.position.y) / 16).toFixed(1)); } }
      const d = G.debugState();
      if (G.run) G.abandon(); K.goScreen('menu');
      return { restH, g0, hs: hs.join(','), dist: +d.maxDistM.toFixed(0), leaves: d.leaves, air: d.airTime.toFixed(1), flips: d.flips };
    }, v);
    console.log(v.n, JSON.stringify(r));
  }
  await browser.close();
})();
