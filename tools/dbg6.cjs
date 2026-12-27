const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const args = [...sp.args, '--no-sandbox'].filter(a => !/in-process-gpu|use-gl|use-angle|enable-unsafe-swiftshader|ignore-gpu-blocklist/.test(a)).concat(['--disable-gpu']);
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args, env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  for (const [name, scr] of [['menu', null], ['garage', 'garage'], ['climate', 'climate']]) {
    if (scr) await page.evaluate((s) => window.__KT.goScreen(s), scr);
    const t0 = Date.now();
    try { await page.screenshot({ path: `/workspace/chats/8e32451319584526712d80e1/shots/g_${name}.png`, timeout: 8000 }); console.log(name, 'OK', Date.now() - t0, 'ms'); }
    catch (e) { console.log(name, 'ERR', e.message.split('\n')[0]); }
  }
  await browser.close();
})();
