const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, M = window.Matter;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = []; let i = 0; let inAirWin = false, airFrames = 0;
    for (; i < 60 * 100; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState(); const ch = G.car.chassis;
      if (d.airborne) airFrames++;
      if (d.xM > 400 && d.xM < 432 && i % 4 === 0) rows.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} air=${d.airborne ? 1 : 0} ang=${d.tiltRad.toFixed(2)} w=${(ch.angularVelocity * 60).toFixed(1)} T=${(ch.torque).toFixed(4)} airRot=${G.run.airRot.toFixed(2)} flips=${d.flips} ground=${d.grounded ? 1 : 0} g=${d.gapRearM.toFixed(1)}/${d.gapFrontM.toFixed(1)}`);
      if (d.xM > 432) break;
    }
    return rows;
  });
  console.log(out.join('\n'));
  await browser.close();
})();
