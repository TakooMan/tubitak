/* ============================================================================
 * 14 — BOOT: öz-test, ölçekleme, ana döngü, ekran yönlendirmesi, dışa açılan
 * test kancaları. rAF yalnızca çizer; fizik sabit adımla ilerler.
 * ========================================================================== */
/* Piksel yoğunluğu: tuval 1152×648 gerçek pikseldir (384×216 mantıksal × renderScale 3).
 * "İnce piksel" dönemi: tüm çizim kodu artık doğrudan ince piksel koordinatıyla
 * (1152×648) çalışır; ctx'e ölçek dönüşümü uygulanmaz (1 birim = 1 tuval pikseli).
 * Girdi/vuru alanı, kamera ve fizik mantıksal 384×216 biriminde kalır. */
const RENDER_SCALE = CONFIG.renderScale;
const canvasEl = document.getElementById('screen');
canvasEl.width = FW;
canvasEl.height = FH;
const ctx = canvasEl.getContext('2d');
ctx.imageSmoothingEnabled = false;
const stageEl = document.getElementById('stage');

/* ------------------------------- Öz-testler ------------------------------- */
const missingChars = findMissingFontChars(['…', '’', '“', '”', '✓', '✗', '→', '←', '−', '×']);
const spriteProblems = validateSprites();
const SelfTestResult = MathModels.runSelfTests([
  { name: STRINGS.selftestFont, pass: missingChars.length === 0, detail: missingChars.length ? ('eksik: ' + missingChars.join(' ')) : 'tamam' },
  { name: 'Sprite RLE genişlikleri', pass: spriteProblems.length === 0, detail: spriteProblems.length ? spriteProblems.join('; ') : 'tamam' }
]);
(function logSelfTest() {
  try {
    const ok = SelfTestResult.allPass;
    const head = `%c${STRINGS.selfTestHeader}: ${ok ? STRINGS.selftestOk : STRINGS.selftestBad} (${SelfTestResult.passed}/${SelfTestResult.total})`;
    console.log(head, 'font-weight:bold;font-size:13px;color:' + (ok ? '#2f8f4e' : '#d6453d'));
    for (const r of SelfTestResult.results) console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.detail ? ' — ' + r.detail : ''));
  } catch (e) { /* konsol yoksa sessiz geç */ }
})();

/* ------------------------------ Ölçekleme -------------------------------- */
function resizeStage() {
  const aw = Math.max(1, window.innerWidth - 6);
  const ah = Math.max(1, window.innerHeight - 6);
  const s = Math.max(1, Math.min(Math.floor(aw / SCREEN_W), Math.floor(ah / SCREEN_H)));
  stageEl.style.setProperty('--s', String(s));
  UI.scale = s;
}
window.addEventListener('resize', resizeStage);
window.addEventListener('orientationchange', () => setTimeout(resizeStage, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeStage);

function applyCrtSetting() {
  stageEl.classList.toggle('crt-off', !State.settings.crt);
}

/* ------------------------- Fuar / boşta kalma yönetimi -------------------- */
function uiFrameUpdate(dtMs) {
  const dt = Math.min(dtMs, 100) / 1000;
  UI.idleT += dt;
  if (UI.garageFlashT > 0) UI.garageFlashT = Math.max(0, UI.garageFlashT - dt);
  if (UI.transT > 0) UI.transT = Math.max(0, UI.transT - dt / 0.16);   // ekran geçiş karartması söner
  if (UI.screen === 'game') {
    if (Game.run && Game.run.phase === 'paused') {
      UI.pausedIdle += dt;
      if (UI.pausedIdle > 90) { Game.abandon(); goScreen('menu'); }
    }
  } else if (UI.screen === 'report') {
    if (!UI.modal) {
      UI.reportTimer -= dt;
      if (UI.reportTimer <= 0) goScreen('menu'); // ziyaretçi bitirince kendiliğinden başa dön
    }
  } else {
    // Menü dışındaki ekranlarda uzun hareketsizlik → menü
    if (UI.idleT > CONFIG.game.otherIdleSec) {
      UI.idleT = 0;
      if (UI.screen !== 'menu') goScreen('menu');
    }
  }
}

/* ------------------------------ Ekran çizimi ------------------------------ */
function renderFrame(tNow) {
  uiFrameAnimBegin();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 1;
  ctx.fillStyle = P('ink'); ctx.fillRect(0, 0, FW, FH);
  UI.hits = [];
  switch (UI.screen) {
    case 'menu': renderMenu(ctx, tNow); break;
    case 'garage': renderGarage(ctx, tNow); break;
    case 'about': renderAbout(ctx, tNow); break;
    case 'report': renderReport(ctx, tNow); break;
    case 'game': {
      renderGame(ctx, tNow);
      if (Game.run) {
        // Konsol açıkken duraklatma menüsü çizilmez; yalnız konsol paneli görünür.
        if (Game.run.phase === 'paused') {
          if (!(typeof ConsoleUI !== 'undefined' && ConsoleUI.open)) renderPauseOverlay(ctx, tNow);
        }
        else if (Game.run.phase === 'running') {
          const pr = GAME_HUD.pauseRect;
          uiAddHit(pr.x, pr.y, pr.w, pr.h, 'game.pause');
        }
      }
      break;
    }
    default: renderMenu(ctx, tNow); break;
  }
  // Hafif ekran geçişi: yeni ekran kısa bir karartmadan açılır.
  if (UI.transT > 0) {
    const a = Math.min(1, UI.transT);
    ctx.fillStyle = 'rgba(13,19,33,' + (0.62 * a).toFixed(3) + ')';
    ctx.fillRect(0, 0, FW, FH);
  }
  ctx.globalAlpha = 1;
}

/* --------------------------------- Döngü ---------------------------------- */
let lastTs = 0, bootTime = 0;
function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dtFrame = Math.min(120, Math.max(0, ts - lastTs));
  lastTs = ts;
  bootTime += dtFrame;
  const tNow = ts / 1000;
  try {
    uiFrameUpdate(dtFrame);
    const musicPlaying = !(UI.screen === 'game' && Game.run && Game.run.phase === 'paused');
    AudioSys.updateMusic(Math.min(dtFrame, 60) / 1000, musicPlaying);
    if (UI.screen === 'game') Game.updateFrame(dtFrame);
    renderFrame(tNow);
  } catch (err) {
    // Beklenmeyen bir hata oyunu tamamen kilitlemesin; konsola yaz.
    console.error('[Karbon Tırmanışı] çalışma hatası:', err);
  }
  requestAnimationFrame(frame);
}

/* ------------------------- Başlatma ve dışa açma -------------------------- */
Game.onFinished = function (report) {
  goScreen('report', { report });
};
UI.garagePreview = State.profile.selected;
AudioSys.setSettings(State.settings);
applyCrtSetting();
resizeStage();
if (!Game.available()) {
  UI.menuError = 'Fizik kütüphanesi yüklenemedi.';
  console.error('[Karbon Tırmanışı] Matter.js bulunamadı.');
}

// Test, hata ayıklama ve öğrenci deneyleri için denetim kancası (kişisel veri yok).
window.__KT = {
  CONFIG, STRINGS, PALETTE, State, MathModels, Game, Terrain, UI, Input, AudioSys,
  goScreen, startNewRun, handleAction,
  renderFrame, renderGame, renderMenu, renderGarage, renderReport,
  validateSprites, findMissingFontChars,
  selfTest: () => SelfTestResult
};

// Araç resimleri (assets/*.png) yüklenince ilk kareyi başlat.
loadSpriteImages().then(() => requestAnimationFrame(frame));
