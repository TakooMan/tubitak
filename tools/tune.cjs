const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const cases = [
  { name: 'filiz (gaz basılı)', id: 'filiz', pilot: 'gas' },
  { name: 'cekirge (gaz basılı)', id: 'cekirge', pilot: 'gas' },
  { name: 'katir (gaz basılı)', id: 'katir', pilot: 'gas' },
  { name: 'ayca (gaz basılı)', id: 'ayca', pilot: 'gas' },
  { name: 'filiz (hafif fren pilotu)', id: 'filiz', pilot: 'smart' },
  { name: 'filiz (takla pilotu)', id: 'filiz', pilot: 'flip' },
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
      K.goScreen('menu');
      G.startRun(c.id); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      const marks = {}; let i = 0, airFrames = 0, maxTilt = 0, maxSpeed = 0, recoveries = 0, wasAir = false;
      const events = [];
      let lastLeaves = 0;
      for (; i < 60 * 70; i++) {
        if (!G.run || G.run.phase !== 'running') { G.updateFrame(1000 / 60); if (!G.run || G.run.phase !== 'running') break; }
        const d0 = G.debugState();
        let gas = true, brake = false;
        if (c.pilot === 'smart') {
          // yokuş yukarı / havada burun yukarı bakıyorsa gazı kes, frenle dengele
          if (d0.airborne) { if (d0.tiltRad < -0.35) { gas = false; brake = true; } }
          else if (d0.tiltRad < -0.55) { gas = false; brake = true; }
        } else if (c.pilot === 'flip') {
          if (d0.airborne) { if (d0.tiltRad > 0.2) { gas = true; brake = false; } else { gas = true; brake = false; } }
        }
        G.setAutoInput({ gas, brake });
        G.updateFrame(1000 / 60);
        const d = G.debugState();
        if (d.airborne) { airFrames++; if (!wasAir) events.push(`air@${d.xM.toFixed(0)}m`); }
        wasAir = d.airborne;
        if (Math.abs(d.tiltRad) > maxTilt) maxTilt = Math.abs(d.tiltRad);
        if (d.speedM > maxSpeed) maxSpeed = d.speedM;
        for (const m of [10, 20, 50, 100, 150, 200, 300, 400]) if (!marks[m] && d.maxDistM >= m) marks[m] = +d.time.toFixed(1);
      }
      const d = G.debugState();
      const res = { t: +d.time.toFixed(1), dist: +d.maxDistM.toFixed(1), reason: (G.run && G.run.endReason) || 'running', phase: G.run && G.run.phase, airPct: Math.round(100 * airFrames / Math.max(1, i)), maxTilt: +maxTilt.toFixed(2), maxSpeed: +maxSpeed.toFixed(1), marks: JSON.stringify(marks), flips: d.flips, leaves: d.leaves, fuel: +d.fuel.toFixed(1), gross: +d.grossKg.toFixed(2), events: events.slice(0, 10).join(' ') };
      if (G.run) G.abandon();
      K.goScreen('menu');
      return res;
    }, c);
    console.log('== ' + c.name + ' ==');
    console.log('  ', JSON.stringify(r));
  }
  await browser.close();
})();
