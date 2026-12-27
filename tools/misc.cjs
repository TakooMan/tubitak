const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox'], env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const out = await page.evaluate(() => {
    const K = window.__KT, G = K.Game, S = K.State, M = window.Matter, C = K.CONFIG, T = K.Terrain;
    const res = {};
    // 1) yükseltme etkileri
    res.upg = {};
    for (const lvl of [0, 1, 2, 3]) {
      S.profile.upgrades.filiz = { motor: lvl, susp: lvl, tire: lvl, cekis: lvl, yesil: lvl };
      const st = S.statsFor('filiz');
      res.upg['L' + lvl] = { torque: +st.torque.toFixed(1), frontShare: +st.frontShare.toFixed(2), grip: +st.grip.toFixed(2), stiffness: +st.stiffness.toFixed(3), fuelFactor: +st.fuelFactor.toFixed(3), emGPerKm: +st.refEmissionGPerKm.toFixed(1) };
    }
    S.profile.upgrades.filiz = { motor: 0, susp: 0, tire: 0, cekis: 0, yesil: 0 };
    // 2) karbon bütçesi bağlantısı: düşük tüketim → küçük bütçe → karbon bitişi
    K.goScreen('menu');
    S.setCalc({ inputs: { electricity: 10000, gas: 1000, water: 100, transport: 500 }, scenario: { led: 20, heat: 10, solar: 50 } });
    res.calc = (() => { const c = S.getCalcResult(); return { budgetKg: +c.budgetKg.toFixed(2), savedKg: Math.round(c.savedKg) }; })();
    G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 45; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    for (let i = 0; i < 60 * 80; i++) { G.updateFrame(1000 / 60); if (!G.run || G.run.phase !== 'running') break; }
    let d = G.debugState(); res.carbonRun = { dist: +d.maxDistM.toFixed(0), t: +d.time.toFixed(1), reason: G.run && G.run.endReason, budget: +d.budgetKg.toFixed(2), net: +d.netKg.toFixed(1) };
    if (G.run) G.abandon();
    // varsayılan hesaplayıcıya dön
    S.setCalc({ inputs: { electricity: 48000, gas: 7000, water: 900, transport: 0 }, scenario: { led: 20, heat: 10, solar: 0 } });
    // 3) ters dönme bitişi: aracı ters çevir, hareketsiz bırak
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    for (let i = 0; i < 30; i++) G.updateFrame(1000 / 60);
    { const ch = G.car.chassis; const xM = 20; const y = T.surfaceY(xM) - 0.55 * 16;
      M.Body.setAngle(ch, Math.PI); M.Body.setPosition(ch, { x: xM * 16, y });
      M.Body.setVelocity(ch, { x: 0, y: 0 }); M.Body.setAngularVelocity(ch, 0);
      for (const w of G.car.wheels) { M.Body.setPosition(w.body, { x: xM * 16 + w.lx, y: y - w.ly + 4 }); M.Body.setVelocity(w.body, { x: 0, y: 0 }); M.Body.setAngularVelocity(w.body, 0); } }
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 60 * 6; i++) { G.updateFrame(1000 / 60); if (!G.run || G.run.phase !== 'running') break; }
    d = G.debugState(); res.upside = { t: +d.time.toFixed(1), reason: G.run && G.run.endReason, tilt: +d.tiltRad.toFixed(2) };
    if (G.run) G.abandon(); K.goScreen('menu');
    return res;
  });
  console.log(JSON.stringify(out, null, 1));
  await browser.close();
})();
