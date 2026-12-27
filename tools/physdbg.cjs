const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, M = Matter, C = K.CONFIG;
    K.handleAction('menu.start');
    const car = G.car, eng = G.engine;
    const rows = [];
    const snap = (tag) => {
      const ch = car.chassis, w0 = car.wheels[0].body, w1 = car.wheels[1].body;
      const d = G.debugState();
      rows.push(`${tag} t=${d.time.toFixed(2)} xM=${d.xM.toFixed(2)} y=${d.geomY.toFixed(1)} surf=${d.surfaceY.toFixed(1)} tilt=${d.tiltRad.toFixed(2)} air=${d.airborne} gr=${d.grounded} gapR=${Number(d.gapRearM).toFixed(3)} gapF=${Number(d.gapFrontM).toFixed(3)} ch.v=(${ch.velocity.x.toFixed(3)},${ch.velocity.y.toFixed(3)}) ch.w=${ch.angularVelocity.toFixed(4)} w0=(${w0.position.x.toFixed(1)},${w0.position.y.toFixed(1)}) w0.w=${w0.angularVelocity.toFixed(3)} w1=(${w1.position.x.toFixed(1)},${w1.position.y.toFixed(1)}) w1.w=${w1.angularVelocity.toFixed(3)} pairs=${eng.pairs.list.length} active=${eng.pairs.list.filter(p=>p.isActive).length} bodies=${M.Composite.allBodies(eng.world).length}`);
    };
    
    // ilk 1 adımı elle incele
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 40; i++) { G.updateFrame(1000 / 60); if (i < 8 || i % 10 === 9) snap('nogas#' + i); }
    G.setAutoInput({ gas: true, brake: false });
    for (let i = 0; i < 120; i++) { G.updateFrame(1000 / 60); if (i < 12 || i % 10 === 9) snap('gas#' + i); }
    return { startX: C.startX, rows, v: { wheelR: car.v.wheelR, wheelDrop: car.v.wheelDrop, bodyW: car.v.bodyW, bodyH: car.v.bodyH, com: car.v.com, mass: car.v.mass, wheelMass: car.v.wheelMass, susp: car.v.suspension, torque: car.st.torque, topSpeed: car.st.topSpeed, grip: car.st.grip }, st: { stiffness: car.st.stiffness, damping: car.st.damping }, grav: { scale: eng.gravity.scale, y: eng.gravity.y } };
  });
  console.log(JSON.stringify(out.v), JSON.stringify(out.st), JSON.stringify(out.grav), 'startX', out.startX);
  console.log(out.rows.join('\n'));
  await browser.close();
})();
