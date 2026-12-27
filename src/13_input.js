/* ============================================================================
 * 13 — INPUT: klavye (→ ← / D A, BOŞLUK, P/ESC, Enter), fare ve çoklu dokunmatik.
 * Oyun içinde ekranın sağ yarısı = gaz, sol yarısı = fren/geri, TURBO düğmesi =
 * gaz + turbo. Basılı tutmak gerekir; kısa dokunuş da kısa bir gaz/fren darbesi
 * verir. Sürükleyerek gaz ↔ fren ↔ turbo arasında geçilebilir.
 * Butonlar tıklama bölgeleriyle çalışır. Girdi, fizikten ayrı tutulur.
 * ========================================================================== */
const Input = (() => {
  const W = SCREEN_W, H = SCREEN_H;
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('screen');
  let keyGas = false, keyBrake = false, keyTurbo = false;
  const touch = new Map();   // pointerId → 'gas' | 'brake' | 'turbo'
  const downAt = new Map();  // pointerId → basılma zamanı (ms)
  const pulses = new Map();  // 'gas' | 'brake' | 'turbo' → bitiş zamanı (ms), kısa dokunuş darbesi
  let pulseTimer = null;

  function prunePulses(now) {
    let changed = false;
    for (const [side, until] of pulses) if (until <= now) { pulses.delete(side); changed = true; }
    return changed;
  }
  function recompute() {
    const now = performance.now();
    prunePulses(now);
    let g = false, b = false, t = false;
    for (const side of touch.values()) { if (side === 'gas') g = true; else if (side === 'turbo') t = true; else b = true; }
    for (const side of pulses.keys()) { if (side === 'gas') g = true; else if (side === 'turbo') t = true; else b = true; }
    Game.setPedals(keyGas || g, keyBrake || b, keyTurbo || t);
    // Süren darbeler için tek bir zamanlayıcı: bitince pedalları yeniden hesapla.
    if (pulseTimer) { clearTimeout(pulseTimer); pulseTimer = null; }
    if (pulses.size) {
      let soonest = Infinity;
      for (const until of pulses.values()) if (until < soonest) soonest = until;
      pulseTimer = setTimeout(() => { pulseTimer = null; recompute(); }, Math.max(10, soonest - now + 5));
    }
  }
  function resetPresses() {
    keyGas = false; keyBrake = false; keyTurbo = false;
    touch.clear(); downAt.clear(); pulses.clear();
    if (pulseTimer) { clearTimeout(pulseTimer); pulseTimer = null; }
    Game.setPedals(false, false, false);
  }
  function toInternal(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
  }
  function ignoreCanvas(e) {
    return !!(e.target && e.target.closest && e.target.closest('#overlay'));
  }
  /** Oyun içi pedal bölgesi: TURBO düğmesi ya da ekranın sol/sağ yarısı. */
  function pedalAt(p) {
    if (p.y <= 26) return null;
    const tr = GAME_HUD.turboRect;
    if (p.x >= tr.x - 4 && p.x <= tr.x + tr.w + 4 && p.y >= tr.y - 6 && p.y <= tr.y + tr.h + 4) return 'turbo';
    return p.x < W / 2 ? 'brake' : 'gas';
  }
  function inGame() {
    return UI.screen === 'game' && Game.run && (Game.run.phase === 'running' || Game.run.phase === 'ending');
  }

  /* ------------------------------- Fare / dokunma ------------------------- */
  function onPointerDown(e) {
    uiActivity();
    AudioSys.unlock();
    if (ignoreCanvas(e)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = toInternal(e);
    UI.hover.x = p.x; UI.hover.y = p.y;
    UI.pointerDown.x = p.x; UI.pointerDown.y = p.y;
    const hit = uiFindHit(p.x, p.y);
    if (hit) {
      UI.pressedId = hit.id || null;
      if (hit.id) handleAction(hit.id, hit.data);
      e.preventDefault();
      return;
    }
    if (inGame()) {
      const side = pedalAt(p);
      if (side) {
        touch.set(e.pointerId, side);
        downAt.set(e.pointerId, performance.now());
        recompute();
        e.preventDefault();
      }
    }
  }
  function onPointerMove(e) {
    if (ignoreCanvas(e)) return;
    const p = toInternal(e);
    if (touch.has(e.pointerId)) {
      // Basılı parmak/fare başka pedala kaydıysa yeni pedala geç.
      const side = inGame() ? pedalAt(p) : null;
      if (side && touch.get(e.pointerId) !== side) { touch.set(e.pointerId, side); recompute(); }
      return;
    }
    if (e.pointerType === 'touch') return; // dokunmatikte hover yok
    UI.hover.x = p.x; UI.hover.y = p.y;
  }
  function onPointerUp(e) {
    if (UI.pressedId !== null) UI.pressedId = null;
    if (!touch.has(e.pointerId)) return;
    const side = touch.get(e.pointerId);
    const dur = performance.now() - (downAt.get(e.pointerId) || 0);
    touch.delete(e.pointerId);
    downAt.delete(e.pointerId);
    // Kısa dokunuş: pedal 300 ms daha basılı kalsın (telefonda tek dokunuşla gaz/fren).
    if (dur < 200 && inGame() && side === pedalAt(toInternal(e))) {
      pulses.set(side, performance.now() + 300);
    }
    recompute();
  }
  function onPointerLeave() { UI.hover.x = -1; UI.hover.y = -1; }

  /* --------------------------------- Klavye ------------------------------- */
  function isTyping(e) {
    const t = e.target;
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  }
  function onKeyDown(e) {
    uiActivity();
    if (isTyping(e)) return;
    AudioSys.unlock();
    const code = e.code, key = e.key;

    // Oyun içi basılı tutulan gaz/fren
    if (UI.screen === 'game' && Game.run) {
      if (code === 'ArrowRight' || code === 'KeyD') { keyGas = true; recompute(); e.preventDefault(); return; }
      if (code === 'ArrowLeft' || code === 'KeyA') { keyBrake = true; recompute(); e.preventDefault(); return; }
      if (code === 'Space' && Game.run.phase === 'running') { keyTurbo = true; recompute(); e.preventDefault(); return; }
      if (code === 'KeyE' && Game.run.phase === 'running') { Game.rescue(); e.preventDefault(); return; }
    }
    if (e.repeat) return;

    if (key === 'Escape') {
      if (UI.modal) { UI.modal = null; return; }
      if (UI.screen === 'game' && Game.run) {
        if (Game.run.phase === 'running') { Game.pause(); UI.pausedIdle = 0; AudioSys.sfx('click'); }
        else if (Game.run.phase === 'paused') { Game.resume(); AudioSys.sfx('click'); }
        e.preventDefault(); return;
      }
      if (UI.screen === 'garage' || UI.screen === 'report' || UI.screen === 'about') { goScreen('menu'); return; }
      return;
    }
    if (UI.screen === 'game' && Game.run) {
      if (code === 'KeyP') {
        if (Game.run.phase === 'running') { Game.pause(); UI.pausedIdle = 0; AudioSys.sfx('click'); }
        else if (Game.run.phase === 'paused') { Game.resume(); AudioSys.sfx('click'); }
        e.preventDefault();
      }
      return;
    }
    if (UI.modal) return;
    if (UI.screen === 'menu' && key === 'Enter') { handleAction('menu.start'); e.preventDefault(); }
    else if (UI.screen === 'report' && key === 'Enter') { handleAction('report.again'); e.preventDefault(); }
    else if (UI.screen === 'garage') {
      if (key === 'ArrowRight') handleAction('garage.next');
      else if (key === 'ArrowLeft') handleAction('garage.prev');
    } else if (UI.screen === 'about') {
      if (key === 'ArrowRight') handleAction('about.next');
      else if (key === 'ArrowLeft') handleAction('about.prev');
    }
  }
  function onKeyUp(e) {
    const code = e.code;
    if (code === 'ArrowRight' || code === 'KeyD') { if (keyGas) { keyGas = false; recompute(); } }
    if (code === 'ArrowLeft' || code === 'KeyA') { if (keyBrake) { keyBrake = false; recompute(); } }
    if (code === 'Space') { if (keyTurbo) { keyTurbo = false; recompute(); } }
  }
  function onBlur() { resetPresses(); UI.hover.x = -1; UI.hover.y = -1; UI.pressedId = null; }

  stage.addEventListener('pointerdown', onPointerDown, { passive: false });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  stage.addEventListener('pointerleave', onPointerLeave);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  // Ses kilidi: sayfadaki ilk dokunuş/tıklama (yakalama aşamasında) AudioContext'i açar.
  document.addEventListener('pointerdown', () => AudioSys.unlock(), { capture: true, passive: true });
  window.addEventListener('pointerup', () => AudioSys.unlock(), { passive: true });
  document.addEventListener('touchend', () => AudioSys.unlock(), { capture: true, passive: true });
  document.addEventListener('click', () => AudioSys.unlock(), { capture: true, passive: true });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', () => { if (document.hidden) onBlur(); });

  return { recompute, resetPresses, get keyGas() { return keyGas; }, get keyBrake() { return keyBrake; }, get keyTurbo() { return keyTurbo; } };
})();
