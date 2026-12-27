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
    K.goScreen('menu'); G.startRun('cekirge'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = []; let lastX = 0;
    for (let i = 0; i < 60 * 40; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState(); const ch = G.car.chassis; const w0 = G.car.wheels[0].body, w1 = G.car.wheels[1].body;
      if (d.xM < lastX - 0.5) rows.push(`REC t=${d.time.toFixed(2)} ${lastX.toFixed(1)}->${d.xM.toFixed(1)}`);
      lastX = d.xM;
      if (d.time > 29 && d.time < 36) {
        if (i % 6 === 0) {
          const loc = (w) => { const ca = Math.cos(ch.angle), sa = Math.sin(ch.angle); const dx = w.position.x - ch.position.x, dy = w.position.y - ch.position.y; return ((dx * ca + dy * sa) - w.__lx).toFixed(1) + ',' + ((-dx * sa + dy * ca) - w.__ly).toFixed(1); };
          rows.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} v=${d.speedM.toFixed(1)} vx=${(ch.velocity.x * 60 / 16).toFixed(1)} vy=${(ch.velocity.y * 60 / 16).toFixed(1)} w=${(ch.angularVelocity * 60).toFixed(1)} air=${d.airborne ? 1 : 0} g=${d.gapRearM.toFixed(2)}/${d.gapFrontM.toFixed(2)} ang=${d.tiltRad.toFixed(2)} sl=${T.slopeElevAt(d.xM).toFixed(2)} y=${(ch.position.y / 16).toFixed(1)} surf=${(d.surfaceY / 16).toFixed(1)}`);
        }
      }
      if (d.time > 36) break;
    }
    // expose rest locals for diagnostics
    return rows;
  });
  console.log(out.join('\n'));
  await browser.close();
})();
