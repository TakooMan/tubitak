const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox', '--disable-gpu'].filter(a => !/in-process-gpu|use-gl|use-angle|enable-unsafe-swiftshader|ignore-gpu-blocklist/.test(a)), env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate(() => { window.__KT.goScreen('calc'); window.__KT.openCalcForm(); });
  await page.waitForTimeout(300);
  const info = await page.evaluate(() => {
    const q = (s) => document.querySelector(s); const p = q('#calc-form');
    const cs = (e) => { const c = getComputedStyle(e); const r = e.getBoundingClientRect(); return { t: (e.innerText || e.value || '').slice(0, 30), color: c.color, fs: c.fontSize, disp: c.display, vis: c.visibility, r: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] }; };
    const out = { form: cs(p), h3: cs(p.querySelector('h3')), lab: cs(p.querySelector('label')), inp: cs(p.querySelector('input[type=text]')), scnlab: cs(p.querySelector('.scn-row .lab')), note: cs(p.querySelector('.factor-note')), btn: cs(p.querySelector('.px-btn')), err: cs(p.querySelector('.calc-error')) };
    const u = getComputedStyle(document.documentElement).getPropertyValue('--u'); out.u = u;
    const u2 = getComputedStyle(p).getPropertyValue('--u'); out.u2 = u2;
    const ov = q('#overlay'); out.ov = cs(ov); out.ovKids = ov.children.length;
    return out;
  });
  console.log(JSON.stringify(info, null, 0));
  await page.evaluate(() => window.__KT.renderFrame(0.2));
  const box = await page.evaluate(() => { const r = document.querySelector('#overlay').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  await page.screenshot({ path: 'shots/04_calc.png' });
  await page.screenshot({ path: 'shots/04z_calc_left.png', clip: { x: box.x, y: box.y, width: box.width * 0.56, height: box.height * 0.58 } });
  await browser.close();
})();
