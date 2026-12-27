const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, C = K.CONFIG, G = K.Game;
    C.vehicles.filiz.airTorque = 0;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = []; const win = [];
    for (let i = 0; i < 60 * 110; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState(); const ch = G.car.chassis;
      win.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} air=${d.airborne ? 1 : 0} ang=${d.tiltRad.toFixed(2)} w=${(ch.angularVelocity * 60).toFixed(1)} g=${d.gapRearM.toFixed(2)}/${d.gapFrontM.toFixed(2)} vy=${(ch.velocity.y * 60 / 16).toFixed(1)} vx=${(ch.velocity.x * 60 / 16).toFixed(1)}`);
      if (d.time > 39.6 && d.time < 41.25 && i % 4 === 0) rows.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} air=${d.airborne ? 1 : 0} ang=${d.tiltRad.toFixed(2)} w=${(ch.angularVelocity * 60).toFixed(1)} g=${d.gapRearM.toFixed(2)}/${d.gapFrontM.toFixed(2)} vy=${(ch.velocity.y * 60 / 16).toFixed(1)} vx=${(ch.velocity.x * 60 / 16).toFixed(1)} slope=${(K.Terrain.slopeElevAt(d.xM)).toFixed(2)}`); if (win.length > 40) win.shift();
      if (!G.run || G.run.phase !== 'running') { rows.push('END ' + d.endReason); break; }
    }
    return rows.concat(win.filter((_, k) => k % 2 === 0 || k > 30));
  });
  console.log(out.join('\n'));
  await browser.close();
})();
