const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, T = K.Terrain, C = K.CONFIG;
    const feats = T.features.filter(f => f.x0 < 330).map(f => `${f.type}@${f.x0.toFixed(0)}${f.type==='ramp' ? ' H=' + f.H.toFixed(2) + ' len=' + f.len.toFixed(1) : f.type==='whoops' ? ' n=' + f.n + ' H=' + f.H.toFixed(2) : ' H=' + f.H.toFixed(2)}`);
    const res = {};
    for (const pilot of ['gas', 'brakeInAir']) {
      K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      let airStart = -1, lastFlips = 0; const ev = []; let lastRec = 0;
      for (let i = 0; i < 60 * 100; i++) {
        if (!G.run || G.run.phase !== 'running') { if (G.run && G.run.phase !== 'ending') { G.updateFrame(1000/60); if (!G.run || G.run.phase !== 'running') break; } }
        const d0 = G.debugState();
        let gas = true, brake = false;
        if (pilot === 'brakeInAir' && d0.airborne) { gas = false; brake = true; }
        G.setAutoInput({ gas, brake });
        G.updateFrame(1000 / 60);
        const d = G.debugState();
        if (d.airborne && airStart < 0) airStart = d.time;
        if (!d.airborne && airStart >= 0) { const dur = d.time - airStart; if (dur > 0.35) ev.push(`air${dur.toFixed(2)}@${d.xM.toFixed(0)}`); airStart = -1; }
        if (d.flips > lastFlips) { lastFlips = d.flips; ev.push(`FLIP@${d.xM.toFixed(0)}`); }
        if (d.popups && d.popups.some(p => p.text.includes('Kurtarıldı'))) { ev.push('REC@' + d.xM.toFixed(0)); }
        if (!G.run || G.run.phase !== 'running') break;
      }
      const d = G.debugState();
      res[pilot] = { t: +d.time.toFixed(1), dist: +d.maxDistM.toFixed(0), reason: (G.run && G.run.endReason) || 'run', flips: d.flips, airTime: +d.airTime.toFixed(1), leaves: d.leaves, fuel: +d.fuel.toFixed(0), gross: +d.grossKg.toFixed(1), events: ev.slice(0, 22).join(' ') };
      if (G.run) G.abandon();
    }
    return { feats, res };
  });
  console.log('FEATS:', out.feats.join(' | '));
  console.log('GAS:', JSON.stringify(out.res.gas));
  console.log('AIREM:', JSON.stringify(out.res.brakeInAir));
  await browser.close();
})();
