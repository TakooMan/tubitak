const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  const errs = [];
  page.on('pageerror', (e) => { errs.push(e.message); console.log('[pageerror] ' + e.message); });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + '] ' + m.text()); });
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const out = await page.evaluate(() => {
    const K = window.__KT;
    const st = K.selfTest();
    const sp = K.validateSprites();
    const miss = K.findMissingFontChars ? K.findMissingFontChars() : null;
    return { st, sp: typeof sp === 'object' ? sp : sp, miss };
  });
  console.log(JSON.stringify(out).slice(0, 900));
  console.log('pageerrors:', errs.length);
  await browser.close();
})();
