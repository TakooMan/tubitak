const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const logs = [];
  page.on('console', (m) => { if (logs.length < 15) logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  console.log('goto ok');
  const t0 = Date.now();
  try {
    const r = await Promise.race([
      page.evaluate(() => {
        const K = window.__KT;
        const t = performance.now();
        K.handleAction('menu.garage');
        const t1 = performance.now();
        K.renderFrame(1.0);
        const t2 = performance.now();
        return { screen: K.UI.screen, actionMs: t1 - t, renderMs: t2 - t1, hits: K.UI.hits.length, preview: K.UI.garagePreview };
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('evaluate timeout')), 8000))
    ]);
    console.log('result', r, 'ms', Date.now() - t0);
  } catch (e) { console.log('ERR', e.message); }
  const t1 = Date.now();
  try {
    await page.screenshot({ path: '/workspace/chats/8e32451319584526712d80e1/shots/02_garage.png', timeout: 8000 });
    console.log('shot ok', Date.now() - t1);
  } catch (e) { console.log('shot ERR', e.message.split('\n')[0]); }
  console.log(logs.join('\n'));
  await browser.close();
})();
