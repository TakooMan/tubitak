const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const fs = require('fs');
const path = require('path');
const root = '/workspace/chats/8e32451319584526712d80e1';
const shots = path.join(root, 'shots');
fs.mkdirSync(shots, { recursive: true });

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}\n${e.stack || ''}`));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(700);
  console.log('LOGS:\n' + logs.join('\n'));
  const info = await page.evaluate(() => {
    const K = window.__KT;
    if (!K) return { fail: 'no __KT' };
    return {
      screen: K.UI.screen, scale: K.UI.scale,
      selftest: K.selfTest(),
      sprites: K.validateSprites(),
      miss: K.findMissingFontChars(),
      budget: K.State.getCalcResult().budgetKg,
      terrainCount: { fuels: K.Terrain.fuels.length, leaves: K.Terrain.leaves.length, features: K.Terrain.features.length, decos: K.Terrain.decos.length }
    };
  });
  console.log(JSON.stringify(info, null, 1).slice(0, 4000));
  await page.screenshot({ path: path.join(shots, '01_menu.png') });
  await browser.close();
})();
