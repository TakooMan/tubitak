const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.waitForTimeout(200);
  const tryShot = async (label) => {
    try {
      await page.screenshot({ path: `/workspace/chats/8e32451319584526712d80e1/shots/t_${label}.png`, timeout: 5000 });
      console.log(label, 'OK');
    } catch (e) { console.log(label, 'ERR', e.message.split('\n')[0]); }
  };
  await page.evaluate(() => { const K = window.__KT; K.goScreen('menu'); K.renderFrame(1.0); });
  await tryShot('menu_noraf');
  await page.evaluate(() => { const K = window.__KT; K.goScreen('garage'); K.renderFrame(1.0); });
  await tryShot('garage_noraf');
  // parça parça: sadece önizleme
  await page.evaluate(() => { const K = window.__KT; const ctx = document.querySelector('#screen').getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 384, 216); K.renderFrame; });
  await tryShot('cleared');
  await browser.close();
})();
