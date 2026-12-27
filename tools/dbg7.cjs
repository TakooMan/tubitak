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
    C.vehicles.filiz.suspension = { stiffness: 0.05, damping: 0.02, spread: 0.30, preload: 1.0 };
    K.goScreen('menu'); K.State.selectVehicle('filiz');
    G.startRun('filiz');
    const car = G.car, eng = G.engine;
    G.setAutoInput({ gas: false, brake: false });
    const rows = [];
    const fmt = (x) => (Math.round(x * 1000) / 1000);
    const dump = (i) => {
      const ch = car.chassis, w0 = car.wheels[0].body, w1 = car.wheels[1].body;
      const cs = car.constraints.map((c) => {
        const pA = M.Vector.add(c.bodyA.position, M.Vector.rotate(c.pointA, c.bodyA.angle));
        const pB = M.Vector.add(c.bodyB.position, M.Vector.rotate(c.pointB, c.bodyB.angle));
        const d = M.Vector.magnitude(M.Vector.sub(pB, pA));
        return `${c.label}:${fmt(d - c.length)}`;
      }).join(',');
      const pairs = eng.pairs.list.filter((p) => p.isActive).map((p) => p.bodyA.label + '/' + p.bodyB.label + '@' + fmt(p.separation)).join(' ');
      rows.push(`#${i} y=${fmt(ch.position.y)} vy=${fmt(ch.velocity.y)} vx=${fmt(ch.velocity.x)} ang=${fmt(ch.angle)} aw=${fmt(ch.angularVelocity)} w0ω=${fmt(w0.angularVelocity)} w1ω=${fmt(w1.angularVelocity)} w0y=${fmt(w0.position.y)} w1y=${fmt(w1.position.y)} | ${cs} | pairs[${pairs}]`);
    };
    for (let i = 0; i < 26; i++) { G.updateFrame(1000 / 60); dump(i); }
    return { rows, initial: { geomY: car.geomStart.y, wheelR: car.wheelRpx, iter: eng.constraintIterations, posIter: eng.positionIterations, velIter: eng.velocityIterations } };
  });
  console.log(JSON.stringify(out.initial));
  console.log(out.rows.join('\n'));
  await browser.close();
})();
