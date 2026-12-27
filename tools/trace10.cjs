const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const id = process.argv[2] || 'cekirge';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate((id) => {
    const K = window.__KT, G = K.Game, T = K.Terrain;
    K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = []; let lastX = 0, lastT = 0;
    for (let i = 0; i < 60 * 140; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState();
      if (d.xM < lastX - 0.5) rows.push(`REC t=${d.time.toFixed(1)} x=${lastX.toFixed(0)}->${d.xM.toFixed(0)}`);
      lastX = d.xM;
      if (i % 180 === 179) rows.push(`t=${d.time.toFixed(0)} x=${d.xM.toFixed(0)} v=${d.speedM.toFixed(1)} fuel=${d.fuel.toFixed(0)} air=${d.airborne ? 1 : 0} tilt=${d.tiltRad.toFixed(2)} sl=${T.slopeElevAt(d.xM).toFixed(2)}`);
      if (!G.run || G.run.phase !== 'running') { rows.push('END ' + d.endReason + ' t=' + d.time.toFixed(1)); break; }
    }
    return rows;
  }, id);
  console.log(out.join('\n'));
  await browser.close();
})();
