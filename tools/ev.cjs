const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const T = window.__KT.Terrain; const rows = [];
    for (let x = 32.4; x <= 34.2; x += 0.1) rows.push(x.toFixed(1) + ':' + T.elevAt(x).toFixed(2) + '(' + T.slopeElevAt(x).toFixed(2) + ')');
    const f = T.features.filter(f => f.x0 > 25 && f.x0 < 45).map(f => JSON.stringify(f)).join(' ');
    return { rows: rows.join(' '), f: JSON.stringify(f) };
  });
  console.log(out.f); console.log(out.rows);
  await browser.close();
})();
