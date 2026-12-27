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
    const orig = M.Body.update; const log = [];
    M.Body.update = function (b, dt) { if (b.label === 'chassis') log.push({ T: b.torque, dt, I: b.inertia, w0: b.angularVelocity }); return orig.apply(this, arguments); };
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = [];
    for (let i = 0; i < 60 * 100; i++) {
      log.length = 0;
      G.updateFrame(1000 / 60);
      const d = G.debugState(); const ch = G.car.chassis;
      if (d.xM > 412 && d.xM < 415 && d.airborne && log.length) rows.push(`t=${d.time.toFixed(2)} air=${d.airborne ? 1 : 0} ang=${d.tiltRad.toFixed(2)} w=${(ch.angularVelocity * 60).toFixed(2)} Tseen=${log[0].T.toExponential(2)} dt=${log[0].dt} I=${log[0].I.toFixed(1)} w0=${(log[0].w0 * 60).toFixed(2)} flips=${d.flips}`);
      if (d.xM > 425) break;
    }
    return rows;
  });
  console.log(out.slice(0, 12).join('\n'));
  await browser.close();
})();
