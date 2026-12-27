/* ============================================================================
 * 10 — UI CORE: ekran durumu, tıklama bölgeleri, piksel butonlar, boşta kalma
 * zamanlayıcısı (fuar modu), kalıcı DOM katmanı yönetimi.
 * ========================================================================== */
const UI = {
  screen: 'menu',
  params: {},
  hits: [],
  hover: { x: -1, y: -1 },
  pointerDown: { x: -1, y: -1 },
  pressedId: null,          // basılı tutulan düğmenin id'si (basılma animasyonu)
  transT: 0,                // ekran geçiş karartması (1 → 0 söner)
  modal: null,              // 'reset'
  report: null,
  reportTimer: 0,
  idleT: 0,
  pausedIdle: 0,
  garageFlash: null,
  garageFlashT: 0,
  menuT: 0,
  aboutPage: 0                // Hakkında ekranındaki sayfa (0'dan başlar)
};

/* Hafif geçiş animasyonları: düğme hover/basılma, pedal basılma. Değerler kare
 * başına hedefe doğru yumuşakça yaklaşır (ani renk/konum sıçraması olmaz). */
const UI_ANIM = { last: 0, dt: 0.016, btn: {}, pedal: { brake: 0, gas: 0, turbo: 0 } };
function uiFrameAnimBegin() {
  const now = performance.now() / 1000;
  let dt = UI_ANIM.last ? now - UI_ANIM.last : 0.016;
  if (dt < 0) dt = 0;
  if (dt > 0.06) dt = 0.06;
  UI_ANIM.last = now;
  UI_ANIM.dt = dt;
}
function uiAnimTo(key, target, speed) {
  const cur = UI_ANIM.btn[key] === undefined ? target : UI_ANIM.btn[key];
  const nx = cur + (target - cur) * Math.min(1, UI_ANIM.dt * (speed || 16));
  UI_ANIM.btn[key] = Math.abs(nx - target) < 0.003 ? target : nx;
  return UI_ANIM.btn[key];
}
function uiPedalAnim(key, on) {
  const target = on ? 1 : 0;
  const cur = UI_ANIM.pedal[key] || 0;
  const nx = cur + (target - cur) * Math.min(1, UI_ANIM.dt * (on ? 24 : 14));
  UI_ANIM.pedal[key] = Math.abs(nx - target) < 0.004 ? target : nx;
  return UI_ANIM.pedal[key];
}
/** İki renk (palet adı ya da #hex) arasında yumuşak geçiş. */
function mixHex(a, b, t) {
  const pa = P(a), pb = P(b);
  if (t <= 0) return pa;
  if (t >= 1) return pb;
  const A = (pa[0] === '#' && pa.length === 7) ? pa : '#000000';
  const B = (pb[0] === '#' && pb.length === 7) ? pb : '#000000';
  const r = Math.round(parseInt(A.slice(1, 3), 16) + (parseInt(B.slice(1, 3), 16) - parseInt(A.slice(1, 3), 16)) * t);
  const g = Math.round(parseInt(A.slice(3, 5), 16) + (parseInt(B.slice(3, 5), 16) - parseInt(A.slice(3, 5), 16)) * t);
  const bl = Math.round(parseInt(A.slice(5, 7), 16) + (parseInt(B.slice(5, 7), 16) - parseInt(A.slice(5, 7), 16)) * t);
  return '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join('');
}

function uiInside(hit, x, y) { return x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h; }
function uiHover(hit) { return uiInside(hit, UI.hover.x, UI.hover.y); }
function uiAddHit(x, y, w, h, id, data) {
  UI.hits.push({ x, y, w, h, id: id || null, data: data || null });
}
function uiFindHit(x, y) {
  for (let i = UI.hits.length - 1; i >= 0; i--) if (uiInside(UI.hits[i], x, y)) return UI.hits[i];
  return null;
}
function uiActivity() {
  UI.idleT = 0;
  if (UI.pausedIdle !== undefined) UI.pausedIdle = 0;
  if (UI.screen === 'report') UI.reportTimer = CONFIG.game.reportIdleSec;
  if (UI.screen === 'game' && Game.isPaused && Game.isPaused()) UI.pausedIdle = 0;
}

/* Vuru alanları ve hover MANTIKSAL birimde (384×216) tutulur; çizim ince
 * piksel (1152×648) birimindedir. Bu iki yardımcı ince → mantıksal çevirir. */
function uiHoverF(r) { return uiHover({ x: r.x / RS, y: r.y / RS, w: r.w / RS, h: r.h / RS }); }
function uiAddHitF(x, y, w, h, id, data) { uiAddHit(x / RS, y / RS, w / RS, h / RS, id, data); }

/** Piksel buton çizer ve tıklama bölgesi kaydeder (koordinatlar ince piksel). */
function drawButton(ctx, o) {
  const { x, y, w, h, label } = o;
  const style = o.style || 'normal';
  const disabled = !!o.disabled;
  const hovered = !disabled && uiHoverF({ x, y, w, h });
  const hit = { x, y, w, h };
  let bg = 'deep', fg = 'paper', bd = 'paper', bd2 = 'ink';
  if (style === 'primary') { bg = 'leaf'; fg = 'ink'; bd = 'ink'; bd2 = 'forest'; }
  else if (style === 'good') { bg = 'green'; fg = 'paper'; bd = 'ink'; bd2 = 'forest'; }
  else if (style === 'danger') { bg = 'maroon'; fg = 'paper'; bd = 'orange'; bd2 = 'ink'; }
  else if (style === 'amber') { bg = 'amber'; fg = 'ink'; bd = 'ink'; bd2 = 'brown'; }
  else if (style === 'dark') { bg = 'ink'; fg = 'cream'; bd = 'steel'; bd2 = 'ink'; }
  // Hover renkleri (animasyon bu iki durum arasında yumuşak geçer)
  let hbg = bg, hfg = fg, hbd = bd, hbd2 = bd2;
  if (style === 'primary') { hbg = 'leafL'; }
  else if (style === 'danger') { hbg = 'red'; hfg = 'paper'; hbd = 'paper'; }
  else if (style === 'amber') { hbg = 'cream'; }
  else if (style === 'dark') { hbg = 'deep'; hfg = 'amber'; hbd = 'amber'; }
  else { hbg = 'amber'; hfg = 'ink'; hbd = 'ink'; }
  if (disabled) { bg = 'slate'; fg = 'steel'; bd = 'steel'; bd2 = 'ink'; hbg = bg; hfg = fg; hbd = bd; hbd2 = bd2; }
  // Hafif geçiş: hover'da 2 px yukarı kalkar ve renk yumuşakça değişir;
  // basılıyken 3 px aşağı iner.
  const key = o.id || (label + '@' + x + ',' + y);
  const pressed = !disabled && !!o.id && UI.pressedId === o.id;
  const ah = disabled ? 0 : uiAnimTo(key + '|h', hovered ? 1 : 0, 18);
  const ap = disabled ? 0 : uiAnimTo(key + '|p', pressed ? 1 : 0, 34);
  const oy = Math.round(-2 * ah + 3 * ap);
  const yy = y + oy;
  const colBg = mixHex(bg, hbg, ah), colFg = mixHex(fg, hfg, ah), colBd = mixHex(bd, hbd, ah), colBd2 = mixHex(bd2, hbd2, ah);
  const b = 3;
  ctx.fillStyle = P(colBd); ctx.fillRect(x, yy, w, h);
  ctx.fillStyle = P(colBg); ctx.fillRect(x + b, yy + b, w - 2 * b, h - 2 * b);
  // üst iç ışık + sağ/alt iç gölge (ince piksel kabartma)
  ctx.fillStyle = P(bd === hbd ? colBd : (colBd === P('ink') ? colBg : colBd)); ctx.fillRect(x + b, yy + b, w - 2 * b, 1);
  ctx.fillStyle = P(colBd2);
  ctx.fillRect(x + b, yy + h - 2 * b, w - 2 * b, b);
  ctx.fillRect(x + w - 2 * b, yy + b, b, h - 2 * b);
  const scale = o.scale || 1;
  const ty = Math.round(yy + (h - 21 * scale) / 2) - 3 * scale;
  FONT.draw(ctx, label, Math.round(x + w / 2), ty, colFg, { align: 'center', scale });
  if (!disabled) uiAddHitF(x, y, w, h, o.id, o.data);
  return hit;
}

/** Küçük kare ikon butonu (ses, müzik, CRT, geri vb.). Koordinatlar ince piksel. */
function drawIconButton(ctx, o) {
  // o: {x,y,size,id,data,active,icon:'sound'|'music'|'crt'|'back'|'pause', title}
  const s = o.size || 45;
  const hovered = uiHoverF({ x: o.x, y: o.y, w: s, h: s });
  const key = o.id || ('icon@' + o.x + ',' + o.y);
  const pressed = !!o.id && UI.pressedId === o.id;
  const ah = uiAnimTo(key + '|h', hovered ? 1 : 0, 18);
  const ap = uiAnimTo(key + '|p', pressed ? 1 : 0, 34);
  const oy = Math.round(-1 * ah + 2 * ap);
  const bx = o.x, by = o.y + oy;
  const base = o.active ? 'leaf' : 'deep', hoverCol = o.active ? 'leafL' : 'amber';
  ctx.fillStyle = P(mixHex(base, hoverCol, ah));
  ctx.fillRect(bx, by, s, s);
  ctx.fillStyle = P('ink'); ctx.fillRect(bx + 3, by + 3, s - 6, s - 6);
  ctx.fillStyle = P(mixHex(o.active ? 'leaf' : 'deep', hovered ? 'ink' : (o.active ? 'leaf' : 'deep'), ah));
  ctx.fillRect(bx + 3, by + 3, s - 6, s - 6);
  // iç ışık
  ctx.fillStyle = P(mixHex(o.active ? 'leafL' : 'slate', hovered ? 'amber' : (o.active ? 'leafL' : 'slate'), ah));
  ctx.fillRect(bx + 3, by + 3, s - 6, 1); ctx.fillRect(bx + 3, by + 3, 1, s - 6);
  const col = ah > 0.5 ? 'ink' : 'paper';
  const cx = bx + Math.floor(s / 2), cy = by + Math.floor(s / 2);
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = P(c || col); ctx.fillRect(cx + dx, cy + dy, w, h); };
  if (o.icon === 'sound') {
    R(-12, -3, 6, 9); R(-6, -6, 3, 15); R(-3, -9, 3, 21); R(3, -9, 3, 6); R(6, -6, 3, 6); R(3, 6, 3, 6); R(6, 3, 3, 6); R(9, -3, 3, 9);
    if (!o.active) { ctx.fillStyle = P('red'); ctx.fillRect(cx - 12, cy + 12, 24, 3); ctx.fillRect(cx - 9, cy - 12, 18, 3); }
  } else if (o.icon === 'music') {
    R(-9, -9, 3, 21); R(-6, -12, 6, 3); R(0, -9, 3, 3); R(3, -6, 3, 3); R(6, -12, 3, 21);
    R(-12, 9, 6, 6); R(3, 6, 6, 6);
    if (!o.active) { ctx.fillStyle = P('red'); ctx.fillRect(cx - 12, cy + 12, 24, 3); }
  } else if (o.icon === 'crt') {
    R(-15, -12, 30, 24); ctx.fillStyle = P(hovered ? 'amber' : 'deep'); ctx.fillRect(cx - 9, cy - 6, 18, 12);
    ctx.fillStyle = P(col); ctx.fillRect(cx - 9, cy - 6, 18, 3); ctx.fillRect(cx - 9, cy, 18, 3); ctx.fillRect(cx - 6, cy + 12, 12, 3);
    ctx.fillRect(cx - 3, cy + 3, 6, 3);
  } else if (o.icon === 'undo') {
    R(-12, -6, 3, 15); R(-9, -3, 3, 15); R(-6, 0, 3, 15); R(-3, 3, 3, 15); R(0, 6, 3, 15);
    R(3, -12, 3, 6); R(6, -15, 12, 3); R(6, -12, 3, 24); R(9, -12, 6, 3);
  }
  uiAddHitF(o.x, o.y, s, s, o.id, o.data);
}

/** Sağ üstteki ses / müzik / CRT düğmeleri (menü ve diğer ekranlarda; ince piksel). */
function drawSettingButtons(ctx, y = 9, right = 1140) {
  const s = 45, gap = 9;
  const items = [
    { key: 'crt', icon: 'crt', x: right - s, active: State.settings.crt, id: 'setting.crt' },
    { key: 'music', icon: 'music', x: right - s * 2 - gap, active: State.settings.music, id: 'setting.music' },
    { key: 'sound', icon: 'sound', x: right - s * 3 - gap * 2, active: State.settings.sound, id: 'setting.sound' }
  ];
  for (const it of items) drawIconButton(ctx, { x: it.x, y, size: s, icon: it.icon, active: it.active, id: it.id });
}

/** Üst bilgi çubuğu (alt ekranlar): geri düğmesi + başlık + sağ içerik (ince piksel). */
function drawHeader(ctx, title, opts = {}) {
  ctx.fillStyle = P('ink'); ctx.fillRect(0, 0, FW, 57);
  ctx.fillStyle = P('slate'); ctx.fillRect(0, 57, FW, 3);
  ctx.fillStyle = P('deep'); ctx.fillRect(0, 60, FW, 1);
  if (opts.back !== false) {
    drawButton(ctx, { x: 12, y: 6, w: 138, h: 42, label: '◄ ' + STRINGS.back, style: 'normal', id: opts.backId || 'nav.back', scale: 1 });
    FONT.draw(ctx, title, 168, 18, 'amber');
  } else {
    FONT.draw(ctx, title, 24, 18, 'amber');
  }
  if (opts.right) FONT.draw(ctx, opts.right, FW - 18, 18, opts.rightColor || 'cream', { align: 'right' });
}

/* ------------------------------ Ekran geçişi ------------------------------ */
function goScreen(name, params = {}) {
  const prev = UI.screen;
  if (typeof ConsoleUI !== 'undefined' && ConsoleUI.open) ConsoleUI.close(false);
  if (prev === 'game' && name !== 'game') {
    if (Game.active) Game.abandon();
    AudioSys.motorStop();
  }
  UI.screen = name;
  UI.params = params || {};
  UI.hits = [];
  UI.modal = null;
  UI.hover.x = -1; UI.hover.y = -1;
  UI.pressedId = null;
  UI.transT = 1;                     // hafif ekran karartmasıyla geçiş
  UI.idleT = 0; UI.pausedIdle = 0;
  if (name === 'report') {
    UI.report = params.report || UI.report;
    UI.reportTimer = CONFIG.game.reportIdleSec;
  }
  if (name === 'garage') UI.garagePreview = State.profile.selected;
  if (name === 'about') UI.aboutPage = 0;
  if (name === 'game') UI.report = null;
  if (name === 'menu') State.saveNow();
}

/** Oyunu başlat (menü / rapor / garaj / duraklat). */
function startNewRun() {
  const id = State.profile.selected;
  if (!State.profile.unlocked.includes(id)) { State.selectVehicle('filiz'); }
  UI.screen = 'game';
  UI.hits = [];
  UI.modal = null;
  UI.pressedId = null;
  UI.transT = 1;
  UI.idleT = 0; UI.pausedIdle = 0;
  // Gerçek oyunda başlangıçta 3-2-1-BAŞLA geri sayımı oynar (test araçları
  // Game.startRun'ı doğrudan geri sayımsız çağırabilir).
  if (!Game.startRun(State.profile.selected, { countdown: true })) {
    // Fizik kütüphanesi yüklenemediyse kullanıcıyı bilgilendir.
    UI.screen = 'menu';
    UI.menuError = 'Fizik kütüphanesi yüklenemedi. Dosyayı yeniden indirin.';
    return;
  }
}

/* ---------------------- Tıklama eylemleri (ortak) ------------------------- */
function handleAction(id, data) {
  if (!id) return;
  uiActivity();
  switch (id) {
    case 'setting.sound': {
      State.setSetting('sound', !State.settings.sound);
      AudioSys.setSettings(State.settings);
      AudioSys.sfx('click');
      return;
    }
    case 'setting.music': {
      State.setSetting('music', !State.settings.music);
      AudioSys.setSettings(State.settings);
      AudioSys.sfx('click');
      return;
    }
    case 'setting.crt': {
      State.setSetting('crt', !State.settings.crt);
      applyCrtSetting();
      AudioSys.sfx('click');
      return;
    }
    case 'nav.back': {
      goScreen('menu');
      AudioSys.sfx('click');
      return;
    }
    case 'menu.start': AudioSys.unlock(); startNewRun(); return;
    case 'menu.garage': goScreen('garage'); AudioSys.sfx('click'); return;
    case 'menu.about': goScreen('about'); AudioSys.sfx('click'); return;
    case 'about.next': { const pages = buildAboutPages(); UI.aboutPage = Math.min(pages.length - 1, (UI.aboutPage || 0) + 1); AudioSys.sfx('click'); return; }
    case 'about.prev': UI.aboutPage = Math.max(0, (UI.aboutPage || 0) - 1); AudioSys.sfx('click'); return;
    case 'menu.reset': UI.modal = 'reset'; AudioSys.sfx('click'); return;
    case 'menu.terrain': UI.modal = 'terrain'; AudioSys.sfx('click'); return;
    case 'terrain.close': UI.modal = null; AudioSys.sfx('click'); return;
    case 'terrain.pick': if (State.selectTerrain(data)) { UI.modal = null; AudioSys.sfx('select'); } return;
    case 'reset.yes': State.resetAll(); AudioSys.setSettings(State.settings); applyCrtSetting(); UI.modal = null; UI.garageFlash = STRINGS.resetDone; UI.garageFlashT = 1.6; UI.garagePreview = State.profile.selected; AudioSys.sfx('buy'); return;
    case 'reset.no': UI.modal = null; AudioSys.sfx('click'); return;
    case 'garage.prev': garageStep(-1); return;
    case 'garage.next': garageStep(1); return;
    case 'garage.select': garageSelect(); return;
    case 'garage.unlock': garageUnlock(); return;
    case 'garage.upgrade': garageUpgrade(data); return;
    case 'report.again': AudioSys.unlock(); startNewRun(); return;
    case 'report.garage': goScreen('garage'); AudioSys.sfx('click'); return;
    case 'game.pause': if (Game.run && Game.run.phase === 'running') { Game.pause(); UI.pausedIdle = 0; AudioSys.sfx('click'); } return;
    case 'game.rescue': Game.rescue(); return;
    case 'pause.resume': Game.resume(); AudioSys.sfx('click'); return;
    case 'pause.restart': Game.abandon(); startNewRun(); return;
    case 'pause.garage': Game.abandon(); goScreen('garage'); AudioSys.sfx('click'); return;
    case 'pause.menu': Game.abandon(); goScreen('menu'); AudioSys.sfx('click'); return;
    default: break;
  }
}
