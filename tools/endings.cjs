const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const cases = [
    ['filiz', 'brakeAir', 120], ['filiz', 'brakeAlways', 60], ['cekirge', 'brakeAir', 60],
    ['cekirge', 'gasAirBrakeGround', 60], ['filiz', 'noInput', 40], ['katir', 'brakeAir', 80],
    ['ayca', 'brakeAir', 80], ['filiz', 'gasAirBrakeGround', 30],
  ];
  for (const [id, pilot, maxS] of cases) {
    const r = await page.evaluate(([id, pilot, maxS]) => {
      const K = window.__KT, G = K.Game;
      K.goScreen('menu'); G.startRun(id); K.UI.screen = 'game';
      G.setAutoInput({ gas: false, brake: false });
      for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
      for (let i = 0; i < 60 * maxS; i++) {
        const d0 = G.debugState();
        let gas = true, brake = false;
        if (pilot === 'brakeAir') { if (d0.airborne) { gas = false; brake = true; } }
        else if (pilot === 'brakeAlways') { gas = false; brake = true; }
        else if (pilot === 'gasAirBrakeGround') { if (!d0.airborne) { gas = false; brake = true; } }
        else if (pilot === 'noInput') { gas = false; brake = false; }
        G.setAutoInput({ gas, brake });
        G.updateFrame(1000 / 60);
        if (!G.run || G.run.phase !== 'running') break;
      }
      const d = G.debugState();
      const res = { dist: +d.maxDistM.toFixed(0), t: +d.time.toFixed(1), reason: (G.run && G.run.endReason) || 'run', flips: d.flips, air: +d.airTime.toFixed(1), leaves: d.leaves, tilt: +d.tiltRad.toFixed(2), fuel: +d.fuel.toFixed(0) };
      if (G.run) G.abandon(); K.goScreen('menu');
      return res;
    }, [id, pilot, maxS]);
    console.log(id, pilot, JSON.stringify(r));
  }
  await browser.close();
})();
