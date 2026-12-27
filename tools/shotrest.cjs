const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox', '--disable-gpu'].filter(a => !/in-process-gpu|use-gl|use-angle|enable-unsafe-swiftshader|ignore-gpu-blocklist/.test(a)), env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  for (let i = 0; i < 3; i++) {
    await page.evaluate((i) => { const K = window.__KT; K.goScreen('help'); K.UI.helpPage = i; K.renderFrame(0.3 + i); }, i);
    await page.screenshot({ path: `shots/05_help_${i + 1}.png` });
  }
  // pause screen inside a run
  await page.evaluate(() => {
    const K = window.__KT, G = K.Game;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: true, brake: false });
    for (let i = 0; i < 60 * 20; i++) { G.updateFrame(1000 / 60); if (G.debugState().xM > 120) break; }
    G.setAutoInput({ gas: false, brake: false });
    K.goScreen('pause'); K.renderFrame(0.5);
  });
  await page.screenshot({ path: 'shots/07_pause.png' });
  console.log('shots ok');
  await browser.close();
})();
