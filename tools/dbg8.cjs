const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, M = Matter;
    K.goScreen('menu'); K.State.selectVehicle('filiz');
    G.startRun('filiz'); K.UI.screen = 'game';
    const car = G.car, ch = car.chassis;
    G.setAutoInput({ gas: true, brake: false });
    const rows = [];
    const f = (x) => Math.round(x * 100) / 100;
    const dump = (tag) => {
      const rect = ch.parts[0], ball = ch.parts[1] || null;
      const surf = K.Terrain.surfaceY(ch.position.x / 16);
      const cs = car.constraints.map((c) => {
        const pA = M.Vector.add(c.bodyA.position, M.Vector.rotate(c.pointA, c.bodyA.angle));
        const pB = M.Vector.add(c.bodyB.position, M.Vector.rotate(c.pointB, c.bodyB.angle));
        return c.label + ':' + f(M.Vector.magnitude(M.Vector.sub(pB, pA)) - c.length);
      }).join(',');
      const ws = car.wheels.map((w) => `${w.side} pos=(${f(w.body.position.x)},${f(w.body.position.y)}) w=${f(w.body.angularVelocity)} r=${f(w.body.circleRadius || 0)}`).join(' | ');
      rows.push(`${tag} chpos=(${f(ch.position.x)},${f(ch.position.y)}) ang=${f(ch.angle)} rect=(${f(rect.position.x)},${f(rect.position.y)}) parts=${ch.parts.length} ballast=${ball ? f(ball.position.x) + ',' + f(ball.position.y) : 'yok'} surf=${f(surf)} | ${ws} | ${cs} | ch.v=(${f(ch.velocity.x)},${f(ch.velocity.y)}) aw=${f(ch.angularVelocity)}`);
    };
    dump('t0');
    for (let i = 0; i < 100; i++) { G.updateFrame(1000 / 60); if (i === 0 || i === 5 || i === 15 || i === 30 || i === 60 || i === 99) dump('#' + i); }
    return { rows, comPx: car.comPx, geomStart: car.geomStart, wheelR: car.wheelRpx, wheelDrop: car.v.wheelDrop, wheelBase: car.v.wheelBase, susp: car.v.suspension, cons: car.constraints.map(c => ({ label: c.label, len: f(c.length), stiff: c.stiffness, damp: c.damping, pointA: c.pointA })) };
  });
  console.log(JSON.stringify(out.comPx), JSON.stringify(out.geomStart), 'wheelR', out.wheelR, 'drop', out.wheelDrop, 'base', out.wheelBase, JSON.stringify(out.susp));
  console.log(JSON.stringify(out.cons));
  console.log(out.rows.join('\n'));
  await browser.close();
})();
