const { chromium } = require('/tmp/pw/node_modules/playwright');
const sp = require('/tmp/pw/node_modules/@sparticuz/chromium/build/index.js').default;
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: await sp.executablePath(), args: [...sp.args, '--no-sandbox', '--disable-gpu'].filter(a => !/in-process-gpu|use-gl|use-angle|enable-unsafe-swiftshader|ignore-gpu-blocklist/.test(a)), env: { ...process.env, LD_LIBRARY_PATH: '/tmp/al2023/lib' } });
  const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  page.on('pageerror', (e) => console.log('[pageerror] ' + e.message));
  await page.goto('http://127.0.0.1:3002/karbon-tirmanisi.html', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const K = window.__KT, G = K.Game;
    K.goScreen('menu'); G.startRun('filiz'); K.UI.screen = 'game';
    G.setAutoInput({ gas: false, brake: false });
    for (let i = 0; i < 40; i++) G.updateFrame(1000 / 60);
    G.setAutoInput({ gas: true, brake: false });
    window.__stepUntil = (cond, maxS) => { let i = 0; for (; i < 60 * maxS; i++) { G.updateFrame(1000 / 60); const d = G.debugState(); if (cond(d) || !G.run || G.run.phase !== 'running') break; } K.renderFrame(i / 60 + 0.5); return G.debugState(); };
  });
  const shots = [
    ['06_game_start', 'd => false', 0.2],
    ['06b_game_ramp', 'd => d.xM > 101 && d.airborne', 30],
    ['06c_game_flip', 'd => d.xM > 455 && d.flips >= 1', 80],
    ['06d_game_late', 'd => d.xM > 800', 40],
  ];
  for (const [name, code, maxS] of shots) {
    const d = await page.evaluate(([code, maxS]) => {
      const G = window.__KT.Game;
      const cond = eval(code);
      const d = window.__stepUntil(cond, maxS);
      return { x: +d.xM.toFixed(1), air: d.airborne, flips: d.flips, t: +d.time.toFixed(1), leaves: d.leaves };
    }, [code, maxS]);
    await page.screenshot({ path: `shots/${name}.png` });
    console.log(name, JSON.stringify(d));
  }
  await browser.close();
})();
