const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, T = K.Terrain;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = [];
    for (let i = 0; i < 60 * 22 && G.run && G.run.phase === 'running'; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState();
      if (d.xM > 88 && d.xM < 115 && i % 6 === 0) {
        const ch = G.car.chassis;
        rows.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} slope=${(T.elevAt ? (T.elevAt(d.xM + 0.3) - T.elevAt(d.xM - 0.3)).toFixed(2) : "?")} comH=${((d.surfaceY - ch.position.y) / 16).toFixed(2)} v=${(Math.hypot(ch.velocity.x, ch.velocity.y) * 60 / 16).toFixed(1)} tilt=${d.tiltRad.toFixed(2)} air=${d.airborne ? 1 : 0} g=${Number(d.gapRearM).toFixed(2)}/${Number(d.gapFrontM).toFixed(2)}`);
      }
    }
    return rows;
  });
  console.log(out.join('\n'));
  await browser.close();
})();
