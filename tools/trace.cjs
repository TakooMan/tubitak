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
    const res = {};
    // 1) Düz zemin ivme testi
    K.goScreen('menu'); K.State.selectVehicle('filiz');
    G.startRun('filiz'); K.UI.screen = 'game';
    for (const b of M.Composite.allBodies(G.engine.world)) if (b.label === 'terrain') M.Composite.remove(G.engine.world, b);
    M.Composite.add(G.engine.world, M.Bodies.rectangle(600, 261.7 + 15, 3000, 30, { isStatic: true, friction: 0.3, frictionStatic: 0.3, restitution: 0.02, label: 'terrain', collisionFilter: { category: 1, mask: 0xFFFF } }));
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const flat = []; let marks = {};
    for (let i = 0; i < 60 * 8; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState();
      if (i % 30 === 0) flat.push(`t=${d.time.toFixed(1)} d=${d.maxDistM.toFixed(1)} v=${d.speedM.toFixed(2)} tilt=${d.tiltRad.toFixed(2)} gR=${Number(d.gapRearM).toFixed(2)} gF=${Number(d.gapFrontM).toFixed(2)}`);
      for (const m of [5, 10, 20, 30, 40]) if (!marks[m] && d.maxDistM >= m) marks[m] = +d.time.toFixed(2);
    }
    const dF = G.debugState();
    res.flat = { log: flat, marks, maxDist: dF.maxDistM, maxSpeed: dF.maxSpeedM };
    G.abandon(); K.goScreen('menu');
    // 2) Normal parkur izi (gaz basılı)
    G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const tr = []; let prevTilt = 0;
    for (let i = 0; i < 60 * 30 && G.run && G.run.phase === 'running'; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState();
      if (i % 20 === 0) tr.push(`t=${d.time.toFixed(1)} x=${d.xM.toFixed(1)} y=${d.geomY.toFixed(0)} surf=${d.surfaceY.toFixed(0)} tilt=${d.tiltRad.toFixed(2)} v=${d.speedM.toFixed(1)} air=${d.airborne ? 1 : 0} gR=${Number(d.gapRearM).toFixed(1)}/${Number(d.gapFrontM).toFixed(1)} fuel=${d.fuel.toFixed(0)} leaves=${d.leaves} flips=${d.flips}`);
    }
    const dR = G.debugState();
    res.run = { log: tr, dist: dR.maxDistM, reason: G.run ? G.run.endReason : 'none', time: dR.time, flips: dR.flips, leaves: dR.leaves };
    return res;
  });
  console.log('FLAT marks', JSON.stringify(out.flat.marks), 'maxDist', out.flat.maxDist, 'maxSpeed', out.flat.maxSpeed);
  console.log(out.flat.log.join('\n'));
  console.log('RUN:', JSON.stringify(out.run.reason), 'dist', out.run.dist, 'time', out.run.time, 'flips', out.run.flips, 'leaves', out.run.leaves);
  console.log(out.run.log.join('\n'));
  await browser.close();
})();
