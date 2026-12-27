const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
const fs = require('fs');
const path = require('path');
const root = '/workspace/chats/8e32451319584526712d80e1';
const shots = path.join(root, 'shots');
fs.mkdirSync(shots, { recursive: true });
const shot = (page, name) => page.screenshot({ path: path.join(shots, name), timeout: 10000 });

(async () => {
  const args = [...sp.args, '--no-sandbox'].filter((a) => !/in-process-gpu|use-gl|use-angle|enable-unsafe-swiftshader|ignore-gpu-blocklist/.test(a)).concat(['--disable-gpu']);
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args, env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(500);
  const K = (fn, arg) => page.evaluate(fn, arg);

  // 1. Menü
  await shot(page, '01_menu.png');

  // 2. Garaj
  await K(() => window.__KT.handleAction('menu.garage'));
  await page.mouse.move(640, 400);
  await page.waitForTimeout(300);
  await shot(page, '02_garage.png');

  // 3. Sıcaklık eğilimi
  await K(() => window.__KT.goScreen('climate'));
  await page.waitForTimeout(300);
  await shot(page, '03_climate.png');

  // 3b. Veri düzenleyici açık
  await K(() => window.__KT.handleAction('climate.edit'));
  await page.waitForTimeout(300);
  await shot(page, '03b_data_editor.png');
  const dataState = await K(() => ({ overlay: window.__KT.UI.overlay, err: (document.querySelector('#data-error') || {}).textContent, ta: (document.querySelector('#data-text') || {}).value.split('\n').length }));
  console.log('data editor:', JSON.stringify(dataState));
  // Hatalı veri dene
  await K(() => { const t = document.querySelector('#data-text'); t.value = 'yil;sicaklik\nabc;12\n2000;x\n'; t.dispatchEvent(new Event('input')); document.querySelector('#data-apply').click(); });
  const dataErr = await K(() => (document.querySelector('#data-error') || {}).textContent);
  console.log('data hata mesajı:', dataErr);
  await shot(page, '03c_data_editor_error.png');
  // İptal
  await K(() => document.querySelector('#data-cancel').click());

  // 4. Hesap makinesi
  await K(() => window.__KT.handleAction('menu.calc'));
  await page.waitForTimeout(350);
  await shot(page, '04_calc.png');
  const calcInfo = await K(() => ({
    overlay: window.__KT.UI.overlay,
    form: !!document.querySelector('#calc-form'),
    formRect: (() => { const r = document.querySelector('#calc-form').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, scrollH: document.querySelector('#calc-form').scrollHeight, clientH: document.querySelector('#calc-form').clientHeight }; })(),
    vals: { e: document.querySelector('#ci-elec').value, g: document.querySelector('#ci-gas').value, w: document.querySelector('#ci-water').value, t: document.querySelector('#ci-trans').value },
    saved: window.__KT.State.getCalcResult().savedKg, budget: window.__KT.State.getCalcResult().budgetKg
  }));
  console.log('calc:', JSON.stringify(calcInfo));
  // Geçersiz girdi
  await K(() => { const i = document.querySelector('#ci-elec'); i.value = '-5'; i.dispatchEvent(new Event('input')); });
  await page.waitForTimeout(150);
  await shot(page, '04b_calc_invalid.png');
  const invalidInfo = await K(() => ({ err: document.querySelector('#calc-error').textContent, inv: document.querySelectorAll('#calc-form .invalid').length, saved: window.__KT.State.getCalcResult().savedKg }));
  console.log('calc invalid:', JSON.stringify(invalidInfo));
  // Varsayılana dön + senaryoyu değiştir
  await K(() => {
    document.querySelector('#calc-defaults').click();
    const s = document.querySelector('#sr-solar'); s.value = '40'; s.dispatchEvent(new Event('input'));
    const l = document.querySelector('#sr-led'); l.value = '30'; l.dispatchEvent(new Event('input'));
  });
  await page.waitForTimeout(200);
  await shot(page, '04c_calc_changed.png');
  console.log('calc changed:', JSON.stringify(await K(() => window.__KT.State.getCalcResult().budgetKg)));

  // 5. Yardım sayfaları
  await K(() => { window.__KT.closeCalcForm(); window.__KT.goScreen('help', { page: 0 }); });
  for (let p = 0; p < 5; p++) {
    await K((pg) => { window.__KT.UI.helpPage = pg; }, p);
    await page.waitForTimeout(150);
    const info = await K(() => ({ page: window.__KT.UI.helpPage, pages: window.__KT.STRINGS.helpPages.length }));
    if (p < info.pages) await shot(page, `05_help_${p + 1}.png`);
    else break;
  }

  // 6. Oyun: başlat, gaz ver (rAF'e güvenmeden sabit adımlarla ilerlet)
  await K(() => {
    const K = window.__KT; K.handleAction('menu.start');
    K.Game.setAutoInput({ gas: true, brake: false });
    for (let i = 0; i < 100; i++) K.Game.updateFrame(1000 / 60);
    K.renderFrame(2.0);
  });
  await shot(page, '06_game_start.png');
  console.log('game 1.67s:', JSON.stringify(await K(() => { const d = window.__KT.Game.debugState(); delete d.report; return d; })));

  // Duraklat
  await K(() => { window.__KT.handleAction('game.pause'); window.__KT.renderFrame(2.1); });
  await shot(page, '07_pause.png');
  await K(() => { window.__KT.handleAction('pause.resume'); });

  // 7. Hızlı ileri sar (senkron adımlar)
  const endInfo = await K(() => {
    const K = window.__KT; const log = [];
    K.Game.setAutoInput({ gas: true, brake: false });
    let i = 0;
    for (; i < 60 * 90 && K.UI.screen === 'game'; i++) {
      K.Game.updateFrame(1000 / 60);
      if (i % 300 === 0) { const d = K.Game.debugState(); log.push(`${d.time}s x=${d.distanceM}m v=${d.speedM}m/s fuel=${d.fuel} gross=${d.grossKg} budget=${d.budgetKg} phase=${d.phase} air=${d.airborne}`); }
    }
    return { steps: i, screen: K.UI.screen, log, report: K.UI.report ? { reason: K.UI.report.reason, distanceM: K.UI.report.distanceM, grossKg: K.UI.report.grossKg, netKg: K.UI.report.netKg, leaves: K.UI.report.leavesCollected, flips: K.UI.report.flips, gPerKm: K.UI.report.gPerKm, totalLeaves: K.UI.report.totalLeaves, trees: K.UI.report.trees, timeSec: K.UI.report.timeSec } : null };
  });
  console.log('run end:', JSON.stringify(endInfo, null, 1));
  await K(() => { window.__KT.Game.setAutoInput(null); window.__KT.renderFrame(3.0); });
  await shot(page, '08_report.png');

  console.log('CONSOLE ERRORS:', logs.length ? '\n' + logs.join('\n') : 'yok');
  await browser.close();
})();
