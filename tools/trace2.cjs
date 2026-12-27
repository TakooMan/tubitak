const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, C = K.CONFIG, G = K.Game, T = K.Terrain;
    const feats = T.features.filter(f => f.x0 < 140).map(f => `${f.type}@${f.x0.toFixed(1)} len=${(f.len || f.w || 0).toFixed(1)} H=${(f.H || 0).toFixed(2)} ext=${(f.ext || 0).toFixed(1)}`);
    const slopes = [];
    let maxSl = 0, maxSlX = 0;
    for (let x = 4; x < 140; x += 0.25) { const s = T.slopeElevAt(x); if (s > maxSl) { maxSl = s; maxSlX = x; } }
    // s.06/d.06/pre1 + T1.5 + L.85 ile iz
    C.vehicles.filiz.maxTorque *= 1.5;
    C.game.tractionLoad = 0.85;
    C.vehicles.filiz.suspension = { stiffness: 0.06, damping: 0.06, spread: 0.30, preload: 1.0 };
    K.goScreen('menu'); K.State.selectVehicle('filiz');
    G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const tr = [];
    for (let i = 0; i < 60 * 40 && G.run && G.run.phase === 'running'; i++) {
      G.updateFrame(1000 / 60);
      if (i % 30 === 0) {
        const d = G.debugState(); const g = G.car.geomStart;
        const sl = T.slopeElevAt(d.xM);
        const gR = Number(d.gapRearM), gF = Number(d.gapFrontM);
        let spin = Math.max(Math.abs(G.car.wheels[0].body.angularVelocity), Math.abs(G.car.wheels[1].body.angularVelocity));
        tr.push(`t=${d.time.toFixed(1)} x=${d.xM.toFixed(1)} slope=${sl.toFixed(2)} tilt=${d.tiltRad.toFixed(2)} v=${Math.hypot(G.car.chassis.velocity.x, G.car.chassis.velocity.y) * 60 / 16 | 0} air=${d.airborne ? 1 : 0} g=${gR.toFixed(1)}/${gF.toFixed(1)} ω=${spin.toFixed(2)} fuel=${d.fuel.toFixed(0)} leaves=${d.leaves}`);
      }
    }
    const d = G.debugState();
    return { feats, maxSlope: maxSl.toFixed(2) + '@' + maxSlX, tr, end: { dist: d.maxDistM, reason: G.run && G.run.endReason, phase: G.run && G.run.phase, fuel: d.fuel, time: d.time } };
  });
  console.log('FEATURES:', out.feats.join(' | '));
  console.log('MAX SLOPE:', out.maxSlope, 'END:', JSON.stringify(out.end));
  console.log(out.tr.join('\n'));
  await browser.close();
})();
