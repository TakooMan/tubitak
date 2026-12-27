const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
// pilot: 'gas' = sürekli gaz; 'smart' = yerde gaz, havada takla tamamlanana kadar gaz (takla pilotu)
const only = process.argv[2] ? process.argv[2].split(',') : null;
const MAXS = Number(process.argv[3] || 140);
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  for (const id of ['filiz', 'cekirge', 'katir', 'ayca']) {
    if (only && !only.includes(id)) continue;
    for (const pilot of ['gas', 'flip']) {
      const r = await page.evaluate(([id, pilot, MAXS]) => {
        const K = window.__KT, G = K.Game, C = K.CONFIG;
        K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
        G.setAutoInput({ gas: false, brake: false });
        for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
        let lastFlips = 0; const ev = []; let airStart = -1, maxAir = 0, lastX = 0, recs = [], wasAir = false;
        for (let i = 0; i < 60 * MAXS; i++) {
          const d0 = G.debugState();
          let gas = true, brake = false;
          if (pilot === 'flip') {
            // havada: takla atmak için gazı basılı tut; ama yatayın çok altına inince (ters) bırak
            if (!d0.airborne) gas = true;
            else gas = (G.run.airInputT || 0) < 1.0 && d0.tiltRad > -5.6;
          }
          G.setAutoInput({ gas, brake });
          G.updateFrame(1000 / 60);
          const d = G.debugState();
          if (d.airborne && airStart < 0) airStart = d.time;
          if (!d.airborne && airStart >= 0) { const dur = d.time - airStart; if (dur > maxAir) maxAir = dur; if (dur > 0.9) ev.push('bigair' + dur.toFixed(2) + '@' + d.xM.toFixed(0)); airStart = -1; }
          if (d.flips > lastFlips) { lastFlips = d.flips; ev.push('FLIP@' + d.xM.toFixed(0)); }
          if (d.xM < lastX - 0.5) { recs.push(Math.round(d.xM)); }
          lastX = d.xM;
          if (!G.run || G.run.phase !== 'running') break;
        }
        const d = G.debugState();
        const res = { dist: +d.maxDistM.toFixed(0), t: +d.time.toFixed(0), reason: (G.run && G.run.endReason) || 'run', flips: d.flips, air: +d.airTime.toFixed(1), maxAir: +maxAir.toFixed(2), leaves: d.leaves, fuel: +d.fuel.toFixed(0), gross: +d.grossKg.toFixed(1), net: +d.netKg.toFixed(1), budget: +d.budgetKg.toFixed(1), rec: recs.length, ev: ev.join(' ') };
        if (G.run) G.abandon(); K.goScreen('menu');
        return res;
      }, [id, pilot, MAXS]);
      console.log(id, pilot, JSON.stringify(r));
    }
  }
  await browser.close();
})();
