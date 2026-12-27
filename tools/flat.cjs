const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, C = K.CONFIG, G = K.Game, M = Matter;
    const results = [];
    for (const mode of ['normal', 'flat', 'normalseam']) {
      for (const grip of [1.0, 0.6]) {
        // fresh run
        if (!window.__origVeh) window.__origVeh = JSON.parse(JSON.stringify(C.vehicles));
        const o = window.__origVeh.filiz;
        C.vehicles.filiz.suspension = { stiffness: 0.05, damping: 0.03, spread: 0.30, preload: 1.0 };
        C.vehicles.filiz.gripBase = o.gripBase * grip;
        K.goScreen('menu'); K.State.selectVehicle('filiz');
        G.startRun('filiz'); K.UI.screen = 'game';
        // rAF'i durdur
        const eng = G.engine, w = eng.world;
        if (mode === 'flat' || mode === 'normalseam') {
          for (const b of M.Composite.allBodies(w)) if (b.label === 'terrain') M.Composite.remove(w, b);
          // düz zemin: yüzey y=261.7 → üst yüzey; kalınlık 30 aşağı
          const y0 = 261.7;
          const rect = M.Bodies.rectangle(400, y0 + 15, 1600, 30, { isStatic: true, friction: mode === 'flat' ? 0.6 : 2.0, frictionStatic: mode === 'flat' ? 0.6 : 2.0, restitution: 0.02, label: 'terrain', collisionFilter: { category: 1, mask: 0xFFFF } });
          M.Composite.add(w, rect);
        }
        G.setAutoInput({ gas: false, brake: false });
        const s = [];
        for (let i = 0; i < 60; i++) { G.updateFrame(1000 / 60); if (i === 29 || i === 59) { const d = G.debugState(); s.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(2)} y=${d.geomY.toFixed(1)} tilt=${d.tiltRad.toFixed(2)} sp=${d.speedM.toFixed(2)} gR=${Number(d.gapRearM).toFixed(2)} gF=${Number(d.gapFrontM).toFixed(2)}`); } }
        G.setAutoInput({ gas: true, brake: false });
        let i = 0, maxSpeed = 0, airFrames = 0, maxTilt = 0, maxW = 0;
        for (; i < 60 * 15 && G.run && G.run.phase === 'running'; i++) {
          G.updateFrame(1000 / 60);
          const d = G.debugState(); if (d.speedM > maxSpeed) maxSpeed = d.speedM; if (d.airborne) airFrames++; if (Math.abs(d.tiltRad) > maxTilt) maxTilt = Math.abs(d.tiltRad);
          const w0 = G.car.wheels[0].body, w1 = G.car.wheels[1].body; const mw = Math.max(Math.abs(w0.angularVelocity), Math.abs(w1.angularVelocity)); if (mw > maxW) maxW = mw;
        }
        const d = G.debugState();
        results.push(`${mode} grip=${grip}: settle[${s.join(' | ')}] run t=${d.time.toFixed(1)} dist=${d.maxDistM.toFixed(1)} reason=${(G.run && G.run.endReason) || 'running'} maxSp=${maxSpeed.toFixed(1)} air%=${Math.round(100 * airFrames / Math.max(1, i))} maxTilt=${maxTilt.toFixed(2)} maxWω=${maxW.toFixed(2)} fuel=${d.fuel.toFixed(1)}`);
        if (G.run) G.abandon(); K.goScreen('menu');
      }
    }
    return results;
  });
  console.log(out.join('\n'));
  await browser.close();
})();
