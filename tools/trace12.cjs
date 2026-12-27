const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, T = K.Terrain, M = window.Matter;
    K.goScreen('menu'); G.startRun('cekirge'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    const rows = [];
    for (let i = 0; i < 60 * 40; i++) {
      G.updateFrame(1000 / 60);
      const d = G.debugState();
      if (d.time > 29.9 && d.time < 30.6) {
        const bodies = M.Composite.allBodies(G.engine.world);
        const terr = bodies.filter(b => b.label === 'terrain');
        const w = G.car.wheels[0].body;
        // hangi zemin parçaları tekerleğin x'ini kapsıyor?
        const near = terr.filter(b => Math.abs((b.bounds.min.x + b.bounds.max.x) / 2 - w.position.x) < 40).map(b => `${((b.bounds.min.x + b.bounds.max.x) / 2 / 16).toFixed(1)}[y${(b.bounds.min.y / 16).toFixed(1)}..${(b.bounds.max.y / 16).toFixed(1)}]`);
        const pairs = (G.engine.pairs.list || []).filter(p => p.isActive).map(p => p.bodyA.label + '/' + p.bodyB.label);
        rows.push(`t=${d.time.toFixed(2)} x=${d.xM.toFixed(1)} wy=${(w.position.y / 16).toFixed(1)} wx=${(w.position.x / 16).toFixed(1)} nTerr=${terr.length} near=${near.join(' ')} pairs=${pairs.join(',')} wf=${JSON.stringify(w.collisionFilter)} chf=${JSON.stringify(G.car.chassis.collisionFilter)}`);
      }
      if (d.time > 30.6) break;
    }
    return rows;
  });
  console.log(out.join('\n'));
  await browser.close();
})();
