const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox', '--disable-gpu'].filter(a => !/in-process-gpu|use-gl|use-angle|enable-unsafe-swiftshader|ignore-gpu-blocklist/.test(a)), env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const K = window.__KT, G = K.Game;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    for (let i = 0; i < 60 * 150; i++) { G.updateFrame(1000 / 60); if (K.UI.screen === 'report' || (G.run && G.run.phase === 'done')) break; }
    for (let k = 0; k < 40; k++) G.updateFrame(1000 / 60);
    K.renderFrame(1.0);
    const rep = G.run && G.run.report;
    return { screen: K.UI.screen, reason: rep && rep.reason, dist: rep && rep.distanceM, net: rep && +rep.netKg.toFixed(2), gkm: rep && Math.round(rep.gPerKm), flips: rep && rep.flips, air: rep && +rep.airTimeSec.toFixed(1), leaves: rep && rep.leavesCollected, trees: rep && rep.trees, treesRaw: rep && +rep.treesRaw.toFixed(2), budget: rep && +rep.budgetKg.toFixed(2), info: rep && rep.infoScore };
  });
  await page.screenshot({ path: 'shots/08_report.png' });
  await page.setViewportSize({ width: 2304, height: 1296 });
  await page.waitForTimeout(350);
  await page.evaluate(() => window.__KT.renderFrame(1.2));
  const bx = await page.evaluate(() => { const b = document.querySelector('#stage').getBoundingClientRect(); return { x: b.x, y: b.y, s: b.width / 384 }; });
  await page.screenshot({ path: 'shots/08z_a.png', clip: { x: bx.x, y: bx.y, width: bx.s * 384, height: bx.s * 56 } });
  await page.screenshot({ path: 'shots/08z_b.png', clip: { x: bx.x, y: bx.y + bx.s * 120, width: bx.s * 384, height: bx.s * 96 } });
  await page.screenshot({ path: 'shots/08z_c.png', clip: { x: bx.x + bx.s * 190, y: bx.y + bx.s * 50, width: bx.s * 194, height: bx.s * 70 } });
  console.log(JSON.stringify(r));
  await browser.close();
})();
