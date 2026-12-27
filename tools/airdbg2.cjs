const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, M = window.Matter;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    for (let i = 0; i < 30; i++) G.updateFrame(1000 / 60);
    const ch = G.car.chassis;
    const T = 33 * 256 / 1e6;
    M.Body.setPosition(ch, { x: ch.position.x, y: ch.position.y - 200 });
    M.Body.setVelocity(ch, { x: 0, y: 0 });
    const r1 = [];
    for (let i = 0; i < 10; i++) { ch.torque += -T; M.Engine.update(G.engine, 1000 / 60); r1.push((ch.angularVelocity * 60).toFixed(2)); }
    return { T, inertia: ch.inertia, mass: ch.mass, r1: r1.join(','), keys: Object.keys(K) };
  });
  console.log(JSON.stringify(out));
  await browser.close();
})();
