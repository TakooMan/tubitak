const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const id = process.argv[2] || 'filiz';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate((id) => {
    const K = window.__KT, G = K.Game, T = K.Terrain;
    const feats = T.features.filter(f => f.x0 < 160).map(f => `${f.type}@${f.x0.toFixed(0)}:${f.ext.toFixed(0)}${f.H ? ' H=' + f.H.toFixed(2) : ''}${f.len ? ' len=' + f.len.toFixed(1) : ''}${f.w ? ' w=' + f.w.toFixed(1) : ''}`);
    K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const win = []; let end = '';
    for (let i = 0; i < 60 * 140; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState(); const ch = G.car.chassis;
      win.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} air=${d.airborne ? 1 : 0} ang=${d.tiltRad.toFixed(2)} w=${(ch.angularVelocity * 60).toFixed(1)} g=${d.gapRearM.toFixed(2)}/${d.gapFrontM.toFixed(2)} vy=${(ch.velocity.y * 60 / 16).toFixed(1)} vx=${(ch.velocity.x * 60 / 16).toFixed(1)} sl=${T.slopeElevAt(d.xM).toFixed(2)}`);
      if (win.length > 70) win.shift();
      if (!G.run || G.run.phase !== 'running') { end = 'END ' + d.endReason; break; }
    }
    return { feats: feats.join(' | '), end, win: win.filter((_, k) => k % 3 === 0 || k > 55) };
  }, id);
  console.log('FEATS:', out.feats); console.log(out.end); console.log(out.win.join('\n'));
  await browser.close();
})();
