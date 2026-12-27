/* ============================================================================
 * 11 — SCREENS: menü, garaj, rapor, duraklatma ekranlarının çizimi ve eylemleri.
 * Tüm çizim İNCE PİKSEL (1152×648 = 384×216 × renderScale 3) birimindedir.
 * Vuru alanları drawButton/drawIconButton içinde mantıksal birime çevrilir.
 * ========================================================================== */

function drawPanel(ctx, x, y, w, h, opts = {}) {
  const border = opts.border || 'paper', bg = opts.bg || 'ink';
  const b = 3;
  ctx.fillStyle = P(border); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = P(bg); ctx.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
  // iç üst ışık şeridi (hacim)
  ctx.fillStyle = P(border); ctx.globalAlpha = 0.25;
  ctx.fillRect(x + b, y + b, w - 2 * b, 3); ctx.globalAlpha = 1;
  if (opts.shadow !== false) {
    ctx.fillStyle = P('ink'); ctx.fillRect(x + w - 3, y + 9, 3, h - 9); ctx.fillRect(x + 9, y + h - 3, w - 9, 3);
  }
}

/* ------------------------- Araç önizleme (menü/garaj) --------------------- */
// Animasyon (v.anim): gövde yaylanır (bob), motor titrer (shake), tekerler döner (spin).
// Benzinli/dizel araçta egzozdan minik duman pufu çıkar; elektrikli araçta gövdenin
// çevresinde mavi şarj parıltısı dolaşır. Tüm iç ölçüler İNCE pikseldir; `scale`
// parametresi eski mantıksal ölçekle aynıdır (2 = iki kat büyük önizleme).
function drawVehiclePreview(ctx, id, cx, cy, scale, angle, tNow) {
  const st = State.statsFor(id), v = st.v;
  const PPM = PPM_F;
  const an = v.anim || { bob: 1, rate: 2.4, spin: 2.2 };
  const tt = tNow || 0;
  const bob = tt ? Math.round(Math.sin(tt * an.rate) * an.bob * RS) : 0;
  const shake = tt && an.shake ? Math.round(Math.sin(tt * 37) * an.shake * RS) : 0;
  ctx.save();
  ctx.translate(Math.round(cx) + shake, Math.round(cy) + bob);
  ctx.rotate(angle || 0);
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;
  const wheelR = v.wheelR * PPM;
  const wdefs = [
    { lx: -v.wheelBase * PPM / 2, ly: v.wheelDrop * PPM },
    { lx: v.wheelBase * PPM / 2, ly: v.wheelDrop * PPM }
  ];
  const spin = tt * (an.spin || 2.2);
  // Zemin gölgesi (tekerleklerin altında, ince piksel elips)
  {
    const gy = (v.wheelDrop + v.wheelR) * PPM + 3;
    const sw = Math.max(48, v.bodyW * PPM * 0.60);
    ctx.fillStyle = 'rgba(13,19,33,0.32)';
    for (let dx = -Math.round(sw); dx <= Math.round(sw); dx++) {
      const hh = Math.sqrt(Math.max(0, 1 - (dx / sw) * (dx / sw))) * 6.6;
      if (hh > 0.6) ctx.fillRect(dx, Math.round(gy - hh), 1, Math.max(1, Math.round(hh * 2)));
    }
  }
  // Resmi bütün araç ise (tekerlekler ve motosiklette sürücü resimde hazır)
  // süspansiyon, tekerlek ve sürücü ayrıca çizilmez; görünüm resimdeki gibi kalır.
  const fullArt = !!(IMAGE_SPRITE_DEFS[v.sprite] && IMAGE_SPRITE_DEFS[v.sprite].full);
  // süspansiyon çubukları (ince V yaylar) — yalnız eski çizim stilinde
  if (!fullArt) {
    for (const w of wdefs) {
      for (const sgn of [-1, 1]) {
        const mx = w.lx + sgn * v.suspension.spread * PPM / 2, my = -0.04 * PPM;
        ctx.fillStyle = P('ink');
        const n = 14;
        for (let i = 1; i <= n; i++) ctx.fillRect(Math.round(lerp(mx, w.lx, i / n)) - 1, Math.round(lerp(my, w.ly, i / n)) - 1, 3, 3);
        ctx.fillStyle = P('slate');
        for (let i = 2; i <= n; i += 2) ctx.fillRect(Math.round(lerp(mx, w.lx, i / n)) - 1, Math.round(lerp(my, w.ly, i / n)) - 1, 1, 1);
      }
    }
  }
  // Egzoz dumanı / şarj parıltısı (aracın arkasında)
  if (tt) {
    if (v.electric) {
      for (let i = 0; i < 5; i++) {
        const a = tt * 3 + i * 1.4;
        const px = Math.cos(a) * 48, py = -6 + Math.sin(a * 1.3) * 21;
        if (Math.sin(tt * 7 + i * 2) > 0.15) { ctx.fillStyle = P(i % 2 ? 'sky' : 'ice'); ctx.fillRect(Math.round(px), Math.round(py), 3, 3); }
      }
    } else {
      const ex = v.exhaustLocal || { x: -v.bodyW * 0.52, y: v.bodyH * 0.15 };
      const col = (id === 'filiz' || id === 'katir') ? 'slate' : 'amber';
      for (let i = 0; i < 3; i++) {
        const ph = ((tt * 1.5 + i * 0.33) % 1);
        if (ph > 0.15) {
          const s = ph < 0.45 ? 6 : 3;
          ctx.fillStyle = P(col);
          ctx.fillRect(Math.round(ex.x * PPM - 9 - ph * 27), Math.round(ex.y * PPM - ph * 27 - Math.sin(tt * 6 + i * 2) * 3.6), s, s);
          if (s === 6) { ctx.fillStyle = P('fog'); ctx.fillRect(Math.round(ex.x * PPM - 9 - ph * 27), Math.round(ex.y * PPM - ph * 27 - Math.sin(tt * 6 + i * 2) * 3.6), 2, 2); }
        }
      }
    }
  }
  if (!fullArt) for (const w of wdefs) drawWheel(ctx, wheelR, w.lx, w.ly, spin);
  // Resimli araçta tekerlekler gövdeden ayrı çizilir: gövde resminde tekerlek
  // yerleri şeffaftır; yuvarlak tekerlekler (lastik + jant) rest konumunda döner.
  const sdef = IMAGE_SPRITE_DEFS[v.sprite];
  const parts = fullArt && sdef && sdef.artWheel ? getVehicleParts(v.sprite, 1) : null;
  drawSpriteCentered(ctx, v.sprite, 0, 0, parts ? { scale: 1, canvas: parts.body } : { scale: 1 });
  const aw = fullArt && sdef && sdef.artWheel;
  if (aw && parts) {
    const SD = 3;                                   // resim yoğunluğu
    const btx = -Math.round(sdef.ox * SD), bty = -Math.round(sdef.oy * SD);
    for (const f of [false, true]) {
      const wp = parts.wheels[f ? 'front' : 'rear'];
      const cxw = btx + wp.cx, cyw = bty + wp.cy;
      drawArtWheel(ctx, wp, cxw, cyw, spin, 1);
      if (aw.cover) {
        const dir = f ? aw.cover.f : aw.cover.r, rF = aw.tireR;
        drawPixelLine(ctx, cxw, cyw, cxw + dir[0] * rF, cyw + dir[1] * rF, 'ink', 4);
        drawPixelLine(ctx, cxw, cyw, cxw + dir[0] * rF, cyw + dir[1] * rF, 'steel', 2);
        fillCirclePx(ctx, cxw, cyw, 2, 'ink'); fillCirclePx(ctx, cxw, cyw, 1, 'steel');
      }
    }
  }
  // Sürücü (önizlemede de kafası sallanır) — yalnız eski çizim stilinde
  if (!fullArt) drawDriver(ctx, id, tt, tt ? 0.8 : 0);
  ctx.restore();
}

/* ----------------------------- MENÜ ARKA PLANI ---------------------------- */
// Gün batımı gökyüzü (bordo → turuncu → krem), karlı dağ sırtları, rüzgâr
// türbinleri, kuşlar, çiçekli çayır. Oyun içi mavi gökyüzünden farklıdır.
// Statik katmanlar (gökyüzü, güneş, dağlar, tepeler, zemin, dekorlar) bir kez
// offscreen tuvale çizilir; her karede yalnız ışınlar, bulutlar, kuşlar ve
// türbin kanatları hareket eder.
const MENU_STATIC = { canvas: null, groundY: 136 * RS, turbines: [] };

function getMenuStaticBackdrop() {
  if (MENU_STATIC.canvas) return MENU_STATIC;
  const W = FW, H = FH, groundY = MENU_STATIC.groundY;
  const x = makeCanvas(W, H).getContext('2d');

  // 1) Gökyüzü: bordo → turuncu → sıcak ufuk (ince dither geçişli)
  x.fillStyle = P('maroon'); x.fillRect(0, 0, W, 38 * RS);
  x.fillStyle = P('orange'); x.fillRect(0, 58 * RS, W, 36 * RS);
  x.fillStyle = P('cream'); x.fillRect(0, 120 * RS, W, groundY - 120 * RS);
  ditherRect(x, 0, 38 * RS, W, 20 * RS, 'maroon', 'orange');
  ditherRect(x, 0, 94 * RS, W, 26 * RS, 'orange', 'cream');

  // 2) Güneş diskleri (katmanlı: amber → krem → kâğıt, hafif yukarı-sol ışık)
  const sunX = 304 * RS, sunY = 62 * RS;
  fillCirclePx(x, sunX, sunY, 21 * RS, 'amber');
  fillCirclePx(x, sunX - 3, sunY - 3, 17 * RS, 'cream');
  fillCirclePx(x, sunX - 6, sunY - 6, 12 * RS, 'paper');

  // 3) Uzak karlı dağlar (iki yüzlü: ışık/gölge, ince tarama)
  const farTops = [];
  for (let sx = 0; sx < W; sx += 6) {
    const m = sx / RS;
    const h = (20 + 36 * Math.pow(Math.abs(Math.sin(m * 0.012 + 0.6)), 1.5) + 7 * Math.abs(Math.sin(m * 0.05 + 1.9))) * RS
            + 7 * Math.abs(Math.sin(sx * 0.085 + 1.1)) + 3 * Math.sin(sx * 0.21);
    farTops.push({ sx, top: Math.round(groundY - 4 * RS - h) });
  }
  const snowLine = 84 * RS;
  for (let k = 0; k < farTops.length; k++) {
    const sx = farTops[k].sx, top = farTops[k].top;
    const down = k + 1 < farTops.length && farTops[k + 1].top > top;
    x.fillStyle = P(down ? 'slate' : 'steel');
    x.fillRect(sx, top, 6, groundY - top);
    if (down) {
      x.fillStyle = P('steel');
      for (let yy = top + 15; yy < Math.min(groundY, top + 90); yy += 6) x.fillRect(sx, yy, 6, 3);
    } else {
      x.fillStyle = P('fog');
      for (let yy = top + 15; yy < Math.min(groundY, top + 72); yy += 12) x.fillRect(sx + 3, yy, 3, 3);
    }
    if (top < snowLine) {
      const cap = Math.min(21, snowLine - top + 12);
      x.fillStyle = P(down ? 'fog' : 'paper');
      x.fillRect(sx, top, 6, cap);
      x.fillStyle = P(down ? 'steel' : 'fog');
      x.fillRect(sx, top, 3, Math.min(9, cap));
    }
  }

  // 4) Orta dağlar + rüzgâr türbini kuleleri
  const midTops = [];
  for (let sx = 0; sx < W; sx += 6) {
    const m = sx / RS;
    const h = (10 + 24 * Math.pow(Math.abs(Math.sin(m * 0.021 + 2.3)), 1.25) + 4 * Math.abs(Math.sin(m * 0.06 + 0.4))) * RS
            + 5 * Math.abs(Math.sin(sx * 0.11 + 2.8));
    midTops.push(Math.round(groundY - h));
  }
  for (let k = 0; k < midTops.length; k++) {
    x.fillStyle = P('teal'); x.fillRect(k * 6, midTops[k], 6, groundY - midTops[k]);
    x.fillStyle = P('sky'); x.fillRect(k * 6, midTops[k], 6, 3);
    x.fillStyle = P('blue'); x.fillRect(k * 6, midTops[k] + 3, 3, 6);
  }
  MENU_STATIC.turbines = [];
  for (const [txL, sc] of [[46, 1], [84, 0.8], [330, 0.9], [362, 1]]) {
    const tx = txL * RS;
    const baseY = midTops[Math.min(midTops.length - 1, tx >> 1)];
    const towerH = Math.round(26 * sc * RS);
    const hubY = baseY - towerH;
    x.fillStyle = P('paper'); x.fillRect(tx, hubY, 3, towerH);
    x.fillStyle = P('fog'); x.fillRect(tx + 3, hubY, 3, towerH); x.fillRect(tx - 3, baseY - 6, 9, 6);
    x.fillStyle = P('cream'); x.fillRect(tx, hubY, 6, 6);
    MENU_STATIC.turbines.push({ x: tx + 2, hubY, sc, a0: txL * 0.37 });
  }

  // 5) Yakın yeşil tepeler (ince dither gölgeli)
  for (let sx = 0; sx < W; sx += 6) {
    const m = sx / RS;
    const h = (4 + 15 * Math.pow(Math.abs(Math.sin(m * 0.034 + 1.2)), 1.2)) * RS + 4 * Math.abs(Math.sin(sx * 0.13));
    const top = Math.round(groundY - h);
    x.fillStyle = P('forest'); x.fillRect(sx, top, 6, groundY - top);
    x.fillStyle = P('green'); x.fillRect(sx, top, 6, 3);
    x.fillStyle = P('leaf'); x.fillRect(sx + 3, top, 3, 1);
    x.fillStyle = P('deep');
    for (let yy = top + 21; yy < groundY - 6; yy += 12) x.fillRect(sx + (((yy / 12) | 0) & 1 ? 0 : 3), yy, 3, 3);
  }

  // 6) Çayır zemin + ince doku
  x.fillStyle = P('brown'); x.fillRect(0, groundY, W, H - groundY);
  x.fillStyle = P('leaf'); x.fillRect(0, groundY, W, 6);
  x.fillStyle = P('green'); x.fillRect(0, groundY + 6, W, 9);
  x.fillStyle = P('forest'); x.fillRect(0, groundY + 15, W, 3);
  x.fillStyle = P('leafL'); x.fillRect(0, groundY, W, 2);
  for (let px = 0; px < W; px += 6) {
    const h = hash01(px >> 3, 7, 11);
    if (h < 0.22) { x.fillStyle = P('brownD'); x.fillRect(px, groundY + 27 + Math.floor(h * 120), 6, 3); }
    else if (h > 0.80) { x.fillStyle = P('tan'); x.fillRect(px, groundY + 24 + Math.floor((h - 0.8) * 180), 3, 3); }
    else if (h > 0.70) { x.fillStyle = P('forest'); x.fillRect(px + 3, groundY + 9 + Math.floor((h - 0.7) * 40), 3, 3); }
  }
  // Çim tutamları (ufukta, ince)
  for (let px = 0; px < W; px += 9) {
    const h = hash01(px, 21, 5);
    if (h < 0.45) { x.fillStyle = P(h < 0.2 ? 'leafL' : 'leaf'); x.fillRect(px, groundY - (h < 0.2 ? 9 : 6), 3, (h < 0.2 ? 9 : 6)); }
  }

  // 7) Çiçekler + dekorlar (aracın arkasında)
  for (const [fxL, col] of [[20, 'amber'], [72, 'paper'], [96, 'red'], [300, 'amber'], [326, 'paper'], [369, 'red'], [140, 'paper'], [262, 'amber']]) {
    const fx = fxL * RS;
    x.fillStyle = P('green'); x.fillRect(fx, groundY - 9, 3, 9);
    x.fillStyle = P('leaf'); x.fillRect(fx - 6, groundY - 3, 6, 3); x.fillRect(fx + 3, groundY - 6, 6, 3);
    x.fillStyle = P(col); x.fillRect(fx - 6, groundY - 15, 15, 6);
    x.fillStyle = P('cream'); x.fillRect(fx - 3, groundY - 15, 6, 3); x.fillRect(fx, groundY - 18, 3, 9);
  }
  drawDeco(x, { type: 'tree', v: 0.45 }, 34 * RS, groundY + 3);
  drawDeco(x, { type: 'bush', v: 0.45 }, 76 * RS, groundY + 6);
  drawDeco(x, { type: 'pine', v: 0.6 }, 108 * RS, groundY + 3);
  drawDeco(x, { type: 'tree', v: 0.7 }, 344 * RS, groundY + 3);
  drawDeco(x, { type: 'bush', v: 0.4 }, 374 * RS, groundY + 6);

  MENU_STATIC.canvas = x.canvas;
  return MENU_STATIC;
}

function renderMenuBackdrop(ctx, tNow, groundY) {
  const W = FW, st = getMenuStaticBackdrop();
  ctx.drawImage(st.canvas, 0, 0);

  // Dönen ışınlar (ince, iki tonlu)
  const sunX = 304 * RS, sunY = 62 * RS;
  for (let i = 0; i < 12; i++) {
    const a = tNow * 0.25 + i * TAU / 12;
    const r0 = 25 * RS, r1 = (i % 2 === 0) ? 33 * RS : 29 * RS;
    drawPixelLine(ctx, sunX + Math.cos(a) * r0, sunY + Math.sin(a) * r0, sunX + Math.cos(a) * r1, sunY + Math.sin(a) * r1, i % 2 ? 'amber' : 'cream', 3);
  }

  // Süzülen bulutlar
  for (let i = 0; i < 5; i++) {
    const cw = getCloudCanvas(i % 2, 'paper', 'fog');
    const px = Math.round(mod(i * 103 * RS + 26 * RS + tNow * (3 + i * 0.5) * RS, W + 192) - 96);
    const py = (24 + ((i * 19 + 7) % 44)) * RS;
    ctx.drawImage(cw, px, py);
  }

  // Kuşlar (solda, başlığın uzağında)
  ctx.fillStyle = P('ink');
  for (let i = 0; i < 2; i++) {
    const bx = Math.round(mod(58 * RS + i * 24 * RS + tNow * (6 + i * 2) * RS, 128 * RS));
    const by = 42 * RS + i * 24 + Math.round(Math.sin(tNow * 1.3 + i * 2) * 6);
    const flap = Math.sin(tNow * 7 + i * 2) > 0;
    ctx.fillRect(bx, by, 6, 3);
    ctx.fillRect(bx - 6, by - 3, 6, 3); ctx.fillRect(bx + 6, by - 3, 6, 3);
    if (flap) { ctx.fillRect(bx - 9, by - 6, 3, 3); ctx.fillRect(bx + 12, by - 6, 3, 3); }
    else { ctx.fillRect(bx - 9, by, 3, 3); ctx.fillRect(bx + 12, by, 3, 3); }
  }

  // Rüzgâr türbini kanatları
  for (const tb of st.turbines) {
    const a0 = tNow * (1.1 + (tb.sc * 0.1)) + tb.a0;
    for (let b = 0; b < 3; b++) {
      const a = a0 + b * TAU / 3;
      drawPixelLine(ctx, tb.x, tb.hubY, tb.x + Math.cos(a) * 10 * tb.sc * RS, tb.hubY + Math.sin(a) * 10 * tb.sc * RS, 'paper', 3);
      drawPixelLine(ctx, tb.x, tb.hubY, tb.x + Math.cos(a) * 10 * tb.sc * RS - 3, tb.hubY + Math.sin(a) * 10 * tb.sc * RS - 3, 'fog', 1);
    }
    ctx.fillStyle = P('amber'); ctx.fillRect(tb.x - 3, tb.hubY - 3, 6, 6);
  }
}

/* ---------------------------------- MENÜ ---------------------------------- */
function renderMenu(ctx, tNow) {
  const W = FW, H = FH, S = STRINGS;
  const prof = State.profile;
  const st = State.statsFor(prof.selected);
  const groundY = MENU_STATIC.groundY;

  renderMenuBackdrop(ctx, tNow, groundY);

  // Havada süzülen yapraklar
  for (let i = 0; i < 5; i++) {
    const lx = ((i * 83 * RS + tNow * (9 + i * 3) * RS) % (W + 72)) - 36;
    const ly = 192 + i * 18 + Math.sin(tNow * 1.7 + i) * 9;
    drawSprite(ctx, 'leaf', Math.round(lx), Math.round(ly));
  }

  // Seçili araç (animasyonlu; tekerlekleri çayırın üstünde durur)
  drawVehiclePreview(ctx, prof.selected, 576, groundY - RS - (st.v.wheelDrop + st.v.wheelR) * CONFIG.PPM * RS * 2, 2, 0, tNow);

  // Başlık
  // 16 satırlı hücre (2×2 px): başlık 3× = 96 px hücre; alt uzantılar (Ş, ç) altyazıya değmesin.
  FONT.drawBold(ctx, S.gameTitle1, 576, 18, 'leafL', { scale: 3, align: 'center', shadow: 'forest' });
  FONT.drawBold(ctx, S.gameTitle2, 576, 84, 'cream', { scale: 3, align: 'center', shadow: 'maroon' });
  FONT.draw(ctx, S.gameSubtitle, 576, 174, 'ice', { align: 'center', shadow: 'ink' });

  // Sol üst: yaprak cüzdanı; yanında: rekor
  const walletTxt = fmtInt(prof.leaves);
  const ww = FONT.width(walletTxt) + 78;
  drawPanel(ctx, 18, 15, ww, 42, { border: 'amber', bg: 'ink', shadow: false });
  drawSprite(ctx, 'leaf', 36, 24);
  FONT.draw(ctx, walletTxt, 66, 24, 'leafL');
  const bestTxt = prof.bestDistance > 0 ? S.menuBest + ': ' + fmt(prof.bestDistance, prof.bestDistance < 100 ? 1 : 0) + ' m' : S.menuRecordNone;
  const bw = FONT.width(bestTxt) + 36;
  drawPanel(ctx, 18 + ww + 12, 15, bw, 42, { border: 'paper', bg: 'ink', shadow: false });
  FONT.draw(ctx, bestTxt, 18 + ww + 30, 24, 'cream');

  // Araç adı levhası (çayırın üstünde, aracın altında)
  const nameTxt = trUpper(st.v.name + ' · ' + st.v.kind);
  const nw = FONT.width(nameTxt) + 48;
  drawPanel(ctx, 576 - nw / 2, 423, nw, 42, { border: 'paper', bg: 'ink', shadow: false });
  FONT.draw(ctx, nameTxt, 576, 435, 'cream', { align: 'center' });

  // BAŞLA'nın solunda: HAKKINDA düğmesi
  drawButton(ctx, { x: 24, y: 480, w: 276, h: 84, label: '? ' + S.menuAbout, id: 'menu.about', style: 'normal' });
  // BAŞLA: orta-alt, büyük düğme
  drawButton(ctx, { x: 312, y: 480, w: 528, h: 84, label: '► ' + S.menuStart, id: 'menu.start', style: 'primary', scale: 2 });
  // BAŞLA'nın sağında: arazi seçici (seçilen arazi sürüş boyunca sabit kalır)
  const terrName = trUpper((CONFIG.terrains[prof.terrain] || CONFIG.terrains.grass).name);
  drawButton(ctx, { x: 852, y: 480, w: 279, h: 84, label: S.menuTerrain + ': ' + terrName, id: 'menu.terrain', style: 'amber' });

  // Alt sıra: GARAJ · SIFIRLA
  drawButton(ctx, { x: 24, y: 597, w: 390, h: 42, label: S.menuGarage, id: 'menu.garage', style: 'normal' });
  drawButton(ctx, { x: 738, y: 597, w: 390, h: 42, label: S.menuReset, id: 'menu.reset', style: 'danger' });

  drawSettingButtons(ctx, 9, 1140);

  // Ses ipucu: AudioContext henüz çalışmıyorsa ya da iki ses ayarı da kapalıysa göster.
  const audioOff = !State.settings.sound && !State.settings.music;
  const audioLocked = !AudioSys.ctx || AudioSys.ctx.state !== 'running';
  if (audioOff || audioLocked) {
    const hint = audioOff ? S.menuSoundOff : S.menuSoundHint;
    const hw = FONT.width(hint);
    ctx.fillStyle = P('ink'); ctx.fillRect(576 - hw / 2 - 18, 564, hw + 36, 30);
    FONT.draw(ctx, hint, 576, 570, audioOff || (Math.floor(tNow * 2) % 2) ? 'amber' : 'cream', { align: 'center' });
  }

  if (UI.menuError) {
    ctx.fillStyle = P('maroon'); ctx.fillRect(264, 573, 624, 42);
    FONT.draw(ctx, UI.menuError, 576, 582, 'paper', { align: 'center' });
  }

  // Arazi seçimi
  if (UI.modal === 'terrain') {
    ctx.fillStyle = P('ink'); ctx.globalAlpha = 0.82; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    uiAddHit(0, 0, SCREEN_W, SCREEN_H, null);
    drawPanel(ctx, 198, 126, 756, 396, { border: 'amber' });
    FONT.drawBold(ctx, S.terrainTitle, 576, 142, 'amber', { align: 'center' });
    // Araziler sırayla açılır: her satırda arazi adı, yıldızlar (250/500 m) ve
    // bayrak (750 m) durumu görünür. Kilitli araziler seçilemez.
    CONFIG.terrainOrder.forEach((key, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const unlocked = State.isTerrainUnlocked(key);
      const sel = prof.terrain === key;
      const stars = prof.terrainStars[key] || 0;
      const marks = unlocked ? ((stars >= 1 ? '★' : '·') + (stars >= 2 ? '★' : '·') + ' ' + (prof.terrainFlags[key] ? '✓' : '·')) : S.terrainLocked;
      drawButton(ctx, {
        x: 234 + col * 360, y: 190 + row * 52, w: 336, h: 44,
        label: trUpper(CONFIG.terrains[key].name) + '  ' + marks,
        id: unlocked ? 'terrain.pick' : null, data: key, style: sel ? 'primary' : 'normal', disabled: !unlocked
      });
    });
    FONT.draw(ctx, S.terrainLegend, 576, 404, 'fog', { align: 'center' });
    drawButton(ctx, { x: 435, y: 448, w: 282, h: 48, label: S.cancel, id: 'terrain.close', style: 'normal' });
  }

  // Sıfırlama onayı
  if (UI.modal === 'reset') {
    ctx.fillStyle = P('ink'); ctx.globalAlpha = 0.82; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    drawPanel(ctx, 210, 198, 732, 276, { border: 'amber' });
    FONT.drawBold(ctx, S.resetTitle, 576, 222, 'amber', { align: 'center' });
    FONT.draw(ctx, S.resetBody1, 576, 270, 'paper', { align: 'center' });
    FONT.draw(ctx, S.resetBody2, 576, 303, 'paper', { align: 'center' });
    drawButton(ctx, { x: 252, y: 378, w: 312, h: 54, label: S.resetYes, id: 'reset.yes', style: 'danger' });
    drawButton(ctx, { x: 588, y: 378, w: 312, h: 54, label: S.resetNo, id: 'reset.no', style: 'normal' });
  }
}

/* ---------------------------------- GARAJ --------------------------------- */
function garagePreviewId() {
  const p = State.profile;
  if (UI.garagePreview && CONFIG.vehicles[UI.garagePreview]) return UI.garagePreview;
  return p.selected;
}
function garageStep(dir) {
  const order = CONFIG.vehicleOrder;
  const cur = garagePreviewId();
  const i = order.indexOf(cur);
  const n = (i + dir + order.length) % order.length;
  UI.garagePreview = order[n];
  AudioSys.sfx('click');
}
function garageSelect() {
  const id = garagePreviewId();
  if (State.selectVehicle(id)) { UI.garageFlash = 'Seçildi'; UI.garageFlashT = 1.4; AudioSys.sfx('select'); }
  else { UI.garageFlash = STRINGS.garageLocked; UI.garageFlashT = 1.4; AudioSys.sfx('error'); }
}
function garageUnlock() {
  const id = garagePreviewId(), v = CONFIG.vehicles[id];
  if (!v) return;
  if (State.profile.unlocked.includes(id)) { garageSelect(); return; }
  if (State.unlockVehicle(id)) {
    UI.garageFlash = STRINGS.garageUnlocked + ' ' + v.name; UI.garageFlashT = 1.6;
    AudioSys.sfx('buy'); AudioSys.sfx('select');
  } else {
    UI.garageFlash = STRINGS.garageNotEnough; UI.garageFlashT = 1.6;
    AudioSys.sfx('error');
  }
}
function garageUpgrade(key) {
  const id = garagePreviewId();
  const p = State.profile;
  if (!p.unlocked.includes(id)) { AudioSys.sfx('error'); return; }
  if (State.buyUpgrade(id, key)) {
    UI.garageFlash = STRINGS.garageBought; UI.garageFlashT = 1.2;
    AudioSys.sfx('buy');
  } else {
    UI.garageFlash = STRINGS.garageNotEnough; UI.garageFlashT = 1.4;
    AudioSys.sfx('error');
  }
}

/** Yükseltme satırındaki iki etki metni (sayısal değer + yüzde). */
function upgradeLines(id, key) {
  const v = CONFIG.vehicles[id], c = CONFIG.upgrades[key];
  const st = State.statsFor(id);
  const lv = st.up[key] || 0, max = c.maxLevel, nx = lv < max ? lv + 1 : lv, isMax = lv >= max;
  const pc = (x) => fmt(x * 100, 0);
  // Not: l1 düğmenin yanında (≤22 karakter), l2 düğmenin altında (≤31 karakter) kalmalı.
  switch (key) {
    case 'motor': {
      const t0 = v.maxTorque * (1 + lv * c.torquePerLevel), t1 = v.maxTorque * (1 + nx * c.torquePerLevel);
      return {
        l1: isMax ? ('Tork ' + fmt(t0, 1) + ' N·m') : ('Tork ' + fmt(t0, 1) + '→' + fmt(t1, 1) + ' N·m'),
        l2: 'Güç+%' + pc(nx * c.torquePerLevel) + ' · Hız+%' + pc(nx * c.speedPerLevel) + ' · Emisyon+%' + pc(nx * c.emissionTradePerLevel)
      };
    }
    case 'susp': {
      const s0 = v.suspension.stiffness * (1 + lv * c.stiffnessPerLevel), s1 = v.suspension.stiffness * (1 + nx * c.stiffnessPerLevel);
      const d0 = v.suspension.damping * (1 + lv * c.dampingPerLevel), d1 = v.suspension.damping * (1 + nx * c.dampingPerLevel);
      return {
        l1: isMax ? ('Yay ' + fmt(s0, 2) + ' (%+' + pc(lv * c.stiffnessPerLevel) + ') · MAX') : ('Yay ' + fmt(s0, 2) + '→' + fmt(s1, 2) + ' (%+' + pc(nx * c.stiffnessPerLevel) + ')'),
        l2: isMax ? ('Sönüm ' + fmt(d0, 3) + ' (%+' + pc(lv * c.dampingPerLevel) + ') · MAX') : ('Sönüm ' + fmt(d0, 3) + '→' + fmt(d1, 3) + ' (%+' + pc(nx * c.dampingPerLevel) + ')')
      };
    }
    case 'tire': {
      const g0 = st.grip, g1 = v.gripBase * (1 + nx * c.gripPerLevel);
      return {
        l1: isMax ? ('Tutuş ×' + fmt(g0, 2) + ' (%+' + pc(lv * c.gripPerLevel) + ') · MAX') : ('Tutuş ×' + fmt(g0, 2) + '→×' + fmt(g1, 2) + ' (%+' + pc(nx * c.gripPerLevel) + ')'),
        l2: 'Kum/çamur/buzda az patinaj'
      };
    }
    case State.FRONT: {
      const f0 = lv * c.frontSharePerLevel, f1 = nx * c.frontSharePerLevel;
      return {
        l1: isMax ? ('Ön çeker payı %' + pc(f0)) : ('Ön çeker payı %' + pc(f0) + '→%' + pc(f1)),
        l2: 'Çamur ve yokuşta kararlılık'
      };
    }
    case 'yesil': {
      return {
        l1: isMax ? ('Yakıt −%' + pc(lv * c.fuelCutPerLevel) + ' · MAX') : ('Yakıt −%' + pc(lv * c.fuelCutPerLevel) + '→−%' + pc(nx * c.fuelCutPerLevel)),
        l2: isMax ? ('Emisyon −%' + pc(lv * c.emissionCutPerLevel) + ' · yeşil paket MAX') : ('Emisyon −%' + pc(lv * c.emissionCutPerLevel) + '→−%' + pc(nx * c.emissionCutPerLevel) + ' yeşil paket')
      };
    }
    default: return { l1: '', l2: '' };
  }
}

function renderGarage(ctx, tNow) {
  const S = STRINGS, C = CONFIG;
  const p = State.profile;
  const id = garagePreviewId();
  const st = State.statsFor(id), v = st.v;
  const unlocked = p.unlocked.includes(id);
  const selected = p.selected === id;

  drawHeader(ctx, S.garageTitle, { backId: 'nav.back' });
  const walletTxt = S.menuWallet.toUpperCase() + ': ' + fmtInt(p.leaves);
  FONT.draw(ctx, walletTxt, 1131, 18, 'leafL', { align: 'right' });
  drawSprite(ctx, 'leaf', 1131 - FONT.width(walletTxt) - 30, 21);

  /* ---- Sol: araç vitrini + bilgi ---- */
  // Vitrin kutusu (önce çerçeve, sonra iç sahne; araç en üstte)
  drawPanel(ctx, 24, 75, 516, 222, { shadow: false });
  ctx.fillStyle = P('sky'); ctx.fillRect(27, 78, 510, 216);
  ctx.fillStyle = P('ice'); ctx.fillRect(27, 78, 510, 78);
  ctx.fillStyle = P('deep'); ctx.fillRect(27, 156, 510, 138);
  // ufukta yumuşak geçiş (ince dither) + yıldız/pırıltı
  ditherRect(ctx, 27, 147, 510, 9, 'ice', 'deep');
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = P(i % 2 === 0 ? 'cream' : 'fog');
    ctx.fillRect(45 + i * 30, 93 + (i * 13) % 45, i % 3 === 0 ? 3 : 1, i % 3 === 0 ? 3 : 1);
  }
  // zemin: tekerlekler bu çizginin üstünde durur
  ctx.fillStyle = P('leaf'); ctx.fillRect(27, 282, 510, 6);
  ctx.fillStyle = P('leafL'); ctx.fillRect(27, 282, 510, 2);
  ctx.fillStyle = P('green'); ctx.fillRect(27, 288, 510, 6);
  ctx.fillStyle = P('ink'); ctx.fillRect(27, 294, 510, 3);
  // zeminde araç gölgesi (ince elips)
  ctx.fillStyle = 'rgba(13,19,33,0.30)';
  for (let dx = -110; dx <= 110; dx++) {
    const hh = Math.sqrt(Math.max(0, 1 - (dx / 110) * (dx / 110))) * 7;
    if (hh > 0.6) ctx.fillRect(276 + dx, Math.round(288 - hh), 1, Math.max(1, Math.round(hh * 2)));
  }
  const cyShow = 282 - (v.wheelDrop + v.wheelR) * CONFIG.PPM * RS * 2;
  drawVehiclePreview(ctx, id, 276, cyShow, 2, 0, tNow);
  // tür rozeti (üst çubukta, başlığın yanında) + sıra
  const badgeKey = v.badge || 'amber';
  const tag = v.kind.toUpperCase();
  const bw = FONT.width(tag) + 24;
  ctx.fillStyle = P('ink'); ctx.fillRect(264, 9, bw + 6, 39);
  ctx.fillStyle = P(badgeKey); ctx.fillRect(267, 12, bw, 33);
  ctx.fillStyle = P('paper'); ctx.fillRect(267, 12, bw, 3);
  FONT.draw(ctx, tag, 279, 18, 'ink');
  FONT.draw(ctx, (C.vehicleOrder.indexOf(id) + 1) + '/' + C.vehicleOrder.length, 528, 93, 'paper', { align: 'right', shadow: 'ink' });
  // İsim + seçim okları
  FONT.drawBold(ctx, v.name.toUpperCase(), 27, 309, unlocked ? 'amber' : 'fog');
  drawButton(ctx, { x: 414, y: 303, w: 57, h: 42, label: '◄', id: 'garage.prev', style: 'normal' });
  drawButton(ctx, { x: 483, y: 303, w: 57, h: 42, label: '►', id: 'garage.next', style: 'normal' });
  // Tür / eylem düğmesi
  FONT.draw(ctx, v.kind, 27, 357, 'fog');
  if (!unlocked) {
    const enough = p.leaves >= v.unlockCost;
    drawButton(ctx, { x: 288, y: 345, w: 252, h: 45, label: enough ? (S.garageUnlock + ' · ' + fmtInt(v.unlockCost)) : S.garageLocked + ' ' + fmtInt(v.unlockCost), id: 'garage.unlock', style: enough ? 'good' : 'normal', disabled: !enough, scale: 1 });
  } else if (selected) {
    drawButton(ctx, { x: 288, y: 345, w: 252, h: 45, label: S.garageSelected + ' ✓', disabled: true });
  } else {
    drawButton(ctx, { x: 288, y: 345, w: 252, h: 45, label: S.garageSelect, id: 'garage.select', style: 'primary' });
  }
  // Açıklama (en fazla 3 satır)
  let dl = wrapPx(v.desc, 498);
  if (dl.length > 3) { dl = dl.slice(0, 3); dl[2] = dl[2].slice(0, Math.max(0, dl[2].length - 1)) + '…'; }
  dl.forEach((line, i) => FONT.draw(ctx, line, 27, 402 + i * 27, 'paper'));

  // İstatistik çubukları
  const statRows = [
    { label: S.garageTorque, val: fmt(st.torque, 1) + ' N·m', ratio: st.torque / (v.maxTorque * 1.7), color: 'amber' },
    { label: S.garageSpeed, val: fmt(st.topSpeed, 1) + ' m/s', ratio: st.topSpeed / 12.5, color: 'sky' },
    { label: S.garageGrip, val: '×' + fmt(st.grip, 2), ratio: st.grip / 1.6, color: 'leaf' },
    { label: S.garageEmission, val: fmt(st.emissionFactor, 3) + ' kg/EB', ratio: st.emissionFactor / 0.06, color: 'orange' }
  ];
  statRows.forEach((r, i) => {
    const y = 495 + i * 30;
    FONT.draw(ctx, r.label, 27, y, 'fog');
    FONT.draw(ctx, r.val, 363, y, 'paper', { align: 'right' });
    drawBarBlocks(ctx, 372, y + 3, 162, 24, r.ratio, r.color, r.color === 'orange', false);
  });

  /* ---- Sağ: yükseltmeler ---- */
  drawPanel(ctx, 552, 69, 588, 555);
  FONT.drawBold(ctx, S.garageUpgrades, 567, 81, 'amber');
  if (UI.garageFlashT > 0 && UI.garageFlash) {
    FONT.draw(ctx, UI.garageFlash, 1128, 81, UI.garageFlash === S.garageBought || UI.garageFlash === S.garageUnlocked + ' ' + v.name || UI.garageFlash === 'Seçildi' ? 'leafL' : 'orange', { align: 'right' });
  }
  State.UPG_KEYS.forEach((key, idx) => {
    const c = C.upgrades[key];
    const y0 = 120 + idx * 96;
    ctx.fillStyle = P(idx % 2 === 0 ? 'deep' : 'ink'); ctx.fillRect(564, y0, 564, 90);
    ctx.fillStyle = P(idx % 2 === 0 ? 'slate' : 'deep'); ctx.fillRect(564, y0, 564, 3);
    ctx.fillStyle = P('slate'); ctx.fillRect(564, y0 + 90, 564, 3);
    FONT.draw(ctx, c.name, 573, y0 + 1, 'cream');
    // seviye pips (ince çerçeveli kutular)
    for (let k = 0; k < c.maxLevel; k++) {
      const px = 849 + k * 21, py = y0 + 12;
      const on = k < (st.up[key] || 0);
      ctx.fillStyle = P(on ? 'leaf' : 'slate'); ctx.fillRect(px, py, 15, 15);
      ctx.fillStyle = P(on ? 'leafL' : 'deep'); ctx.fillRect(px + 3, py + 3, 9, 9);
      if (on) { ctx.fillStyle = P('paper'); ctx.fillRect(px + 3, py + 3, 9, 2); }
    }
    const lines = upgradeLines(id, key);
    FONT.draw(ctx, lines.l1, 573, y0 + 29, 'paper');
    FONT.draw(ctx, lines.l2, 573, y0 + 57, key === 'yesil' ? 'leafL' : key === 'motor' ? 'orange' : 'fog');
    const cost = State.upgradeCost(key, st.up[key] || 0);
    const can = unlocked && cost !== null && p.leaves >= cost;
    drawButton(ctx, {
      x: 1010, y: y0 + 6, w: 118, h: 39,
      label: cost === null ? S.garageMax : '+' + fmtInt(cost),
      id: 'garage.upgrade', data: key, style: can ? 'amber' : 'normal', disabled: !can
    });
  });
}

/* -------------------------------- HAKKINDA -------------------------------- */
/* Uzun Hakkında metni, ekrana sığacak sayfalara bölünür (başlıklar ve satırlar
 * piksel yüksekliğine göre ölçülür). Sayfalar bir kez hesaplanır. */
const ABOUT_PAGES = { pages: null };
function buildAboutPages() {
  if (ABOUT_PAGES.pages) return ABOUT_PAGES.pages;
  const S = STRINGS;
  const blocks = [];
  blocks.push({ t: 'h', s: S.aboutPurposeTitle });
  blocks.push({ t: 'p', s: S.aboutPurpose });
  blocks.push({ t: 'h', s: S.aboutLearnTitle });
  for (const b of S.aboutLearn) blocks.push({ t: 'b', s: b });
  blocks.push({ t: 'h', s: S.aboutControlsTitle });
  blocks.push({ t: 'p', s: S.aboutControls });
  blocks.push({ t: 'h', s: S.aboutProjectTitle });
  blocks.push({ t: 'p', s: S.aboutProject });
  const maxW = 1044, xText = 48, top = 90, bottom = 566, lineH = 27, headH = 40, gapP = 12;
  const pages = [];
  let lines = [], y = top;
  const newPage = () => { if (lines.length) pages.push(lines); lines = []; y = top; };
  for (const b of blocks) {
    if (b.t === 'h') {
      if (y + headH + lineH > bottom) newPage();
      lines.push({ kind: 'h', text: b.s, x: xText, y });
      y += headH;
    } else {
      const wrapped = wrapPx(b.s, b.t === 'b' ? maxW - 40 : maxW);
      for (let li = 0; li < wrapped.length; li++) {
        if (y + lineH > bottom) newPage();
        lines.push({ kind: b.t, text: wrapped[li], x: b.t === 'b' ? xText + 36 : xText, y, first: li === 0 });
        y += lineH;
      }
      y += gapP;
    }
  }
  newPage();
  ABOUT_PAGES.pages = pages;
  return pages;
}

function renderAbout(ctx, tNow) {
  const S = STRINGS;
  const pages = buildAboutPages();
  const idx = clamp(UI.aboutPage || 0, 0, pages.length - 1);
  drawHeader(ctx, S.aboutTitle, {
    backId: 'nav.back',
    right: S.aboutPage.replace('{a}', fmt(idx + 1, 0)).replace('{b}', fmt(pages.length, 0))
  });
  drawPanel(ctx, 24, 70, 1104, 512, { border: 'slate', shadow: false });
  for (const ln of pages[idx]) {
    if (ln.kind === 'h') FONT.drawBold(ctx, ln.text, ln.x, ln.y, 'amber');
    else if (ln.kind === 'b') {
      if (ln.first) FONT.draw(ctx, '●', 56, ln.y, 'leaf');
      FONT.draw(ctx, ln.text, ln.x, ln.y, 'paper');
    } else FONT.draw(ctx, ln.text, ln.x, ln.y, 'paper');
  }
  // Sayfa noktaları
  const dotY = 622;
  for (let i = 0; i < pages.length; i++) {
    ctx.fillStyle = P(i === idx ? 'amber' : 'slate');
    ctx.fillRect(Math.round(576 - (pages.length * 22 - 8) / 2 + i * 22), dotY - 7, 14, 14);
  }
  if (idx > 0) drawButton(ctx, { x: 24, y: 596, w: 230, h: 42, label: S.aboutPrev, id: 'about.prev', style: 'normal' });
  if (idx < pages.length - 1) drawButton(ctx, { x: 898, y: 596, w: 230, h: 42, label: S.aboutNext, id: 'about.next', style: 'primary' });
  else drawButton(ctx, { x: 898, y: 596, w: 230, h: 42, label: S.back, id: 'nav.back', style: 'normal' });
}

/* ---------------------------------- RAPOR --------------------------------- */
function renderReport(ctx, tNow) {
  const S = STRINGS, r = UI.report;
  if (!r) { FONT.draw(ctx, 'Rapor bulunamadı.', 576, 300, 'paper', { align: 'center' }); return; }
  const reasonTxt = S.reportReasons[r.reason] || '';
  drawHeader(ctx, S.reportTitle, { back: false, right: reasonTxt, rightColor: r.reason === 'finish' ? 'leafL' : r.reason === 'carbon' ? 'orange' : 'cream' });

  // Büyük mesafe + araç
  const distTxt = fmt(r.distanceM, r.distanceM < 100 ? 1 : 0) + ' m';
  FONT.draw(ctx, distTxt, 30, 69, r.reason === 'finish' ? 'leafL' : 'paper', { scale: 2, shadow: 'deep' });
  const bigW = FONT.width(distTxt, 2);
  FONT.draw(ctx, r.vehicleName + ' · ' + r.vehicleKind, 30 + bigW + 36, 81, 'cream');
  if (r.newRecord) {
    ctx.fillStyle = P('amber'); ctx.fillRect(408, 117, 222, 36);
    ctx.fillStyle = P('cream'); ctx.fillRect(408, 117, 222, 3);
    FONT.draw(ctx, S.reportNewRecord, 519, 123, 'ink', { align: 'center' });
  } else {
    FONT.draw(ctx, S.menuBest + ': ' + fmt(r.oldBest, 0) + ' m', 408, 123, 'fog');
  }
  // Arazi sonucu: bu sürüşte alınan yıldızlar (250/500 m) ve bayrak (750 m)
  {
    const marks = '★ ' + fmt(r.starsEarned || 0, 0) + '/2  ' + (r.flagGot ? '✓ ' + S.reportFlag : '· ' + S.reportFlag) + '  (' + trUpper(r.levelName || '') + ')';
    FONT.draw(ctx, marks, 1131, 81, r.flagGot ? 'leafL' : 'amber', { align: 'right' });
  }

  // İstatistik ızgarası (emisyon satırları yok)
  const colL = 30, colR = 588;
  const left = [
    S.reportVehicle + ': ' + r.vehicleName + ' (' + r.vehicleKind + ')',
    S.reportDistance + ': ' + fmt(r.distanceM, r.distanceM < 100 ? 1 : 0) + ' m',
    S.reportTime + ': ' + fmt(r.timeSec, 1) + ' sn',
    S.reportMaxSpeed + ': ' + fmt(r.maxSpeedM, 1) + ' m/s',
    S.reportLeaves + ': ' + fmt(r.leavesCollected, 0),
    S.reportAir + ': ' + fmt(r.airTimeSec, 1) + ' sn'
  ];
  const right = [
    S.reportAirBonus + ': +' + fmt(r.airBonusLeaves, 0) + ' yaprak',
    S.reportRecordBonus + ': +' + fmt(r.recordBonusLeaves, 0) + ' yaprak',
    S.reportWallet + ': ' + fmtInt(r.totalLeaves) + ' yaprak',
    S.reportAirRate
  ];
  const y0 = 165, lh = 30;
  for (let i = 0; i < 6; i++) {
    FONT.draw(ctx, left[i], colL, y0 + i * lh, i === 5 ? 'cream' : 'paper');
    if (right[i]) FONT.draw(ctx, right[i], colR, y0 + i * lh, i === 0 ? 'leafL' : i === 3 ? 'fog' : 'paper');
  }
  // Bilgi puanı vurgulu şerit
  ctx.fillStyle = P('amber'); ctx.fillRect(573, y0 + 6 * lh - 3, 561, 39);
  ctx.fillStyle = P('cream'); ctx.fillRect(576, y0 + 6 * lh, 555, 3);
  ctx.fillStyle = P('amber'); ctx.fillRect(576, y0 + 6 * lh + 6, 555, 27);
  FONT.drawBold(ctx, S.reportInfoScore + ': ' + fmt(r.infoScore, 0) + ' yaprak', 591, y0 + 6 * lh + 3, 'ink');
  FONT.draw(ctx, '→ ' + fmtInt(r.totalLeaves), 1119, y0 + 6 * lh + 3, 'ink', { align: 'right' });

  // Hesap kutusu: hava bonusu ve bilgi puanı adım adım
  const qy = 384;
  drawPanel(ctx, 18, qy, 1116, 190, { bg: 'deep', border: 'paper' });
  FONT.drawBold(ctx, S.reportCalcTitle, 36, qy + 15, 'amber');
  const calc1 = S.reportStep1.replace('{air}', fmt(r.airTimeSec, 1)).replace('{bonus}', fmt(r.airBonusLeaves, 0));
  const calc2 = S.reportStep2.replace('{leaves}', fmt(r.leavesCollected, 0)).replace('{bonus}', fmt(r.airBonusLeaves, 0)).replace('{rec}', fmt(r.recordBonusLeaves, 0)).replace('{info}', fmt(r.infoScore, 0));
  const calc3 = S.reportStep3.replace('{total}', fmtInt(r.totalLeaves));
  [calc1, calc2, calc3].forEach((ln, i) => {
    const s = ln.length > 58 ? ln.slice(0, 57) + '…' : ln;
    FONT.draw(ctx, s, 36, qy + 51 + i * 31, i === 1 ? 'cream' : i === 2 ? 'leafL' : 'paper');
  });
  // Bayrakla açılan yeni arazi (varsa)
  if (r.unlockedNextName) {
    FONT.draw(ctx, S.terrainUnlockedReport.replace('{name}', trUpper(r.unlockedNextName)), 36, qy + 51 + 3 * 31, 'amber');
  }

  // Düğmeler
  drawButton(ctx, { x: 18, y: 600, w: 228, h: 42, label: S.reportAgain, id: 'report.again', style: 'primary' });
  drawButton(ctx, { x: 258, y: 600, w: 138, h: 42, label: S.menuGarage, id: 'report.garage', style: 'normal' });
  drawButton(ctx, { x: 408, y: 600, w: 138, h: 42, label: S.reportMenu, id: 'nav.back', style: 'normal' });
  FONT.draw(ctx, S.reportAuto.replace('{n}', fmt(Math.max(0, Math.ceil(UI.reportTimer)), 0)), 1131, 612, 'fog', { align: 'right' });
}

/* ------------------------------- DURAKLATMA ------------------------------- */
function renderPauseOverlay(ctx, tNow) {
  const S = STRINGS, W = FW, H = FH;
  ctx.fillStyle = P('ink'); ctx.globalAlpha = 0.72; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  drawPanel(ctx, 276, 126, 600, 402, { border: 'amber' });
  FONT.drawBold(ctx, S.pauseTitle, 576, 153, 'amber', { align: 'center', scale: 2 });
  ctx.fillStyle = P('slate'); ctx.fillRect(336, 219, 480, 3);
  drawButton(ctx, { x: 351, y: 234, w: 450, h: 51, label: S.pauseResume, id: 'pause.resume', style: 'primary' });
  drawButton(ctx, { x: 351, y: 297, w: 450, h: 51, label: S.pauseRestart, id: 'pause.restart', style: 'normal' });
  drawButton(ctx, { x: 351, y: 360, w: 450, h: 51, label: S.pauseGarage, id: 'pause.garage', style: 'normal' });
  drawButton(ctx, { x: 351, y: 423, w: 450, h: 51, label: S.pauseMenu, id: 'pause.menu', style: 'danger' });
  FONT.draw(ctx, S.pauseHint, 576, 489, 'fog', { align: 'center' });
}
