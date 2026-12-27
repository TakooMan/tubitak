const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const inert = { filiz: 0.274, cekirge: 0.107, katir: 0.657, ayca: 0.358 };
const tests = [
  ['filiz', 0, 8, 'gas'], ['filiz', 0, 8, 'smart'], ['filiz', 3, 8, 'gas'], ['filiz', 4, 8, 'gas'], ['filiz', 5, 8, 'gas'],
  ['cekirge', 0, 9, 'gas'], ['cekirge', 5, 9, 'gas'],
  ['ayca', 0, 8, 'gas'], ['ayca', 4, 8, 'gas'],
  ['katir', 0, 6, 'gas'],
];
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300); await page.evaluate((i) => { window.__inert = i; }, inert);
  for (const [id, alpha, cap, pilot] of tests) {
    const r = await page.evaluate(([id, alpha, cap, pilot]) => {
      const K = window.__KT, C = K.CONFIG, G = K.Game;
      if (!window.__origV) window.__origV = JSON.parse(JSON.stringify(C.vehicles));
      C.vehicles[id].airTorque = +(alpha * window.__inert[id]).toFixed(2); C.vehicles[id].maxAirSpin = cap;
      K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      let lastFlips = 0; const ev = []; let airStart = -1, maxAir = 0, lastX = 0, rec = 0;
      for (let i = 0; i < 60 * 110; i++) {
        const d0 = G.debugState();
        let gas = true, brake = false;
        if (pilot === 'smart' && d0.airborne && d0.tiltRad < -1.05) { gas = false; }
        G.setAutoInput({ gas, brake });
        G.updateFrame(1000 / 60);
        const d = G.debugState();
        if (d.airborne && airStart < 0) airStart = d.time;
        if (!d.airborne && airStart >= 0) { maxAir = Math.max(maxAir, d.time - airStart); airStart = -1; }
        if (d.flips > lastFlips) { lastFlips = d.flips; ev.push('FLIP@' + d.xM.toFixed(0) + '(' + d.tiltRad.toFixed(1) + ')'); }
        if (d.xM < lastX - 0.01) ev.push('REC@' + d.xM.toFixed(0));
        lastX = d.xM;
        if (!G.run || G.run.phase !== 'running') break;
      }
      const d = G.debugState();
      const res = { torque: C.vehicles[id].airTorque, dist: +d.maxDistM.toFixed(0), t: +d.time.toFixed(0), reason: (G.run && G.run.endReason) || 'run', flips: d.flips, air: +d.airTime.toFixed(1), maxAir: +maxAir.toFixed(2), leaves: d.leaves, ev: ev.slice(0, 8).join(' ') };
      if (G.run) G.abandon(); K.goScreen('menu');
      return res;
    }, [id, alpha, cap, pilot]).catch((e) => ({ err: String(e).slice(0, 120) }));
    console.log(id, 'a=' + alpha, 'cap=' + cap, pilot, JSON.stringify(r));
    await page.evaluate((i) => { window.__inert = i; }, inert).catch(() => {});
  }
  await browser.close();
})();
