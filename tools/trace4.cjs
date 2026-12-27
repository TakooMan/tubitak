const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, T = K.Terrain, c = () => K.Game.car;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = [];
    for (let i = 0; i < 60 * 25; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState();
      if (d.xM > 6 && d.xM < 100 && i % 3 === 0) {
        const ch = c().chassis, w0 = c().wheels[0].body, w1 = c().wheels[1].body;
        const ca = Math.cos(-ch.angle), sa = Math.sin(-ch.angle);
        const rel = (w) => { const dx = w.position.x - ch.position.x, dy = w.position.y - ch.position.y; return [(dx * ca - dy * sa).toFixed(1), (dx * sa + dy * ca).toFixed(1)]; };
        const tilt = Math.abs(d.tiltRad) > 0.3 ? 'TILT!' : '';
        if (tilt || (d.xM > 84 && d.xM < 99)) rows.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} ang=${d.tiltRad.toFixed(2)} w=${(ch.angularVelocity * 60).toFixed(1)} g=${d.gapRearM.toFixed(2)}/${d.gapFrontM.toFixed(2)} air=${d.airborne ? 1 : 0} relR=${rel(w0)} relF=${rel(w1)} v=${d.speedM.toFixed(1)} ${tilt}`);
      }
    }
    return rows;
  });
  console.log(out.slice(0, 34).join('\n'));
  await browser.close();
})();
