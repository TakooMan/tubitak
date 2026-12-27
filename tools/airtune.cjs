const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const cases = [
  { name: 'mevcut (airT x1, spin x1)', tm: 1, sm: 1, sus: null },
  { name: 'airT x2, spin x1.4, cekirge .15/.12', tm: 2, sm: 1.4, sus: { stiffness: 0.15, damping: 0.12 } },
  { name: 'airT x3, spin x1.6', tm: 3, sm: 1.6, sus: null },
  { name: 'airT x4, spin x2', tm: 4, sm: 2, sus: null },
  { name: 'airT x3 + fren pilotu (havada gaz/fren dönüşümlü)', tm: 3, sm: 1.6, sus: null, pilot: 'level' },
];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  for (const c of cases) {
    const r = await page.evaluate((c) => {
      const K = window.__KT, C = K.CONFIG, G = K.Game;
      if (!window.__origV) window.__origV = JSON.parse(JSON.stringify(C.vehicles));
      for (const id of C.vehicleOrder) { const o = window.__origV[id], v = C.vehicles[id]; v.airTorque = o.airTorque * c.tm; v.maxAirSpin = o.maxAirSpin * c.sm; v.suspension = Object.assign({}, o.suspension, id === 'cekirge' && c.sus ? c.sus : {}); }
      K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      const ev = []; let i = 0; let airStart = -1, lastFlips = 0, crashes = 0;
      for (; i < 60 * 45; i++) {
        if (!G.run || G.run.phase !== 'running') { if (G.run && G.run.phase !== 'ending') break; }
        const d0 = G.debugState();
        let gas = true, brake = false;
        if (c.pilot === 'level' && d0.airborne) {
          // burun yukarı bakıyorsa gaz, aşağı bakıyorsa fren: havada düz tutmaya çalış
          if (d0.tiltRad < -0.1) { gas = true; brake = false; }
          else if (d0.tiltRad > 0.1) { gas = false; brake = true; }
        }
        G.setAutoInput({ gas, brake });
        G.updateFrame(1000 / 60);
        const d = G.debugState();
        if (d.airborne && airStart < 0) airStart = d.time;
        if (!d.airborne && airStart >= 0) { const dur = d.time - airStart; if (dur > 0.3) ev.push(dur.toFixed(2)); airStart = -1; }
        if (d.flips > lastFlips) { lastFlips = d.flips; ev.push('FLIP@' + d.xM.toFixed(0)); }
        if (!G.run || G.run.phase !== 'running') break;
      }
      const d = G.debugState();
      const res = { dist: +d.maxDistM.toFixed(0), reason: (G.run && G.run.endReason) || 'run', flips: d.flips, airTime: +d.airTime.toFixed(1), leaves: d.leaves, events: ev.slice(0, 16).join(' ') };
      if (G.run) G.abandon(); K.goScreen('menu');
      return res;
    }, c);
    console.log(c.name, JSON.stringify(r));
  }
  await browser.close();
})();
