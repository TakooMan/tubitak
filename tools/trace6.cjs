const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = [];
    for (let i = 0; i < 60 * 100; i++) {
      const d0 = G.debugState(); const ch = G.car.chassis;
      const before = ch.torque;
      G.updateFrame(1000 / 60);
      const d = G.debugState();
      if (d.xM > 404 && d.xM < 425 && (i % 3 === 0 || (d0.airborne !== d.airborne))) rows.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} air=${d.airborne ? 1 : 0} ang=${d.tiltRad.toFixed(2)} w=${(ch.angularVelocity * 60).toFixed(1)} flips=${d.flips} fuel=${d.fuel.toFixed(0)} gas=${G.run && 1}`);
      if (d.xM > 425) break;
    }
    return rows;
  });
  console.log(out.join('\n'));
  await browser.close();
})();
