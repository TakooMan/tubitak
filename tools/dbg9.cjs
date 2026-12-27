const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, T = K.Terrain;
    const res = {};
    for (const id of ['filiz', 'cekirge']) {
      K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      G.setAutoInput({ gas: true, brake: false });
      const rows = [];
      let i = 0;
      for (; i < 60 * 16 && G.run && G.run.phase === 'running'; i++) {
        G.updateFrame(1000 / 60);
        if (i % 60 === 0) { const d = G.debugState(); const ch = G.car.chassis; rows.push(`t=${d.time.toFixed(1)} x=${d.xM.toFixed(1)} comH=${((d.surfaceY - ch.position.y) / 16).toFixed(2)} y=${d.geomY.toFixed(0)} surf=${d.surfaceY.toFixed(0)} tilt=${d.tiltRad.toFixed(2)} leaves=${d.leaves} air=${d.airborne?1:0}`); }
      }
      // ilk 80m'deki yapraklar ve toplanmışlık
      const leaves80 = T.leaves.filter(l => l.xM >= 10 && l.xM <= 80);
      res[id] = { rows, total80: leaves80.length, got80: leaves80.filter(l => l.got).length, sample: leaves80.slice(0, 8).map(l => `x=${l.xM.toFixed(1)} h=${((T.surfaceY(l.xM) - l.y) / 16).toFixed(2)} got=${l.got}`), d: G.debugState().leaves, dist: G.debugState().maxDistM };
      if (G.run) G.abandon();
    }
    return res;
  });
  for (const id of ['filiz', 'cekirge']) { console.log('==', id, JSON.stringify({ total80: out[id].total80, got80: out[id].got80, leaves: out[id].d, dist: out[id].dist })); console.log(out[id].sample.join(' | ')); console.log(out[id].rows.join('\n')); }
  await browser.close();
})();
