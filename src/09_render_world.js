/* ============================================================================
 * 09 — RENDER WORLD (2.5D, İNCE PİKSEL): gökyüzü (karbon oranına göre kirlenen),
 * paralaks katmanlar, derinlikli yol şeridi + uçurum ön yüzü, dekorlar,
 * toplanabilirler, araç + gölgesi, parçacıklar, HUD ve pedallar.
 *
 * PİKSEL YOĞUNLUĞU: Tuval 1152×648 gerçek (ince) pikseldir = 384×216 mantıksal
 * birim × RS (renderScale = 3). Bu dosyadaki tüm çizim koordinatları İNCE
 * pikseldir (1 birim = 1 tuval pikseli); kamera, fizik ve girdi mantıksal
 * birimde kalır (çarpım RS ile yapılır). Satır/sütun döngüleri ince piksel
 * adımıyla çalıştığından zemin, dağlar, dither ve gölgeler 3× daha ince çizilir.
 * ========================================================================== */
const SCREEN_W = CONFIG.internalW, SCREEN_H = CONFIG.internalH;   // mantıksal 384×216
const RS = CONFIG.renderScale;                                     // ince piksel çarpanı (3)
const FW = SCREEN_W * RS, FH = SCREEN_H * RS;                      // ince tuval 1152×648
const PPM_G = CONFIG.PPM;                                          // mantıksal px / m
const PPM_F = PPM_G * RS;                                          // ince px / m
const ROAD_FAR = 10 * RS, ROAD_NEAR = 11 * RS;                     // 2.5D yol şeridi (ince px)
const ROAD_D = ROAD_FAR + ROAD_NEAR;                               // şerit kalınlığı (ince px)
/* Girdi ve vuru alanları MANTIKSAL birimde tutulur (sabit boyut). */
const GAME_HUD = { pauseRect: { x: 360, y: 3, w: 20, h: 19 }, turboRect: { x: 164, y: 190, w: 56, h: 18 } };

function mod(a, n) { return ((a % n) + n) % n; }

/** İnce piksel daire (satır satır yatay dolgu). */
function fillCirclePx(ctx, cx, cy, r, color) {
  ctx.fillStyle = P(color);
  cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    if (w > 0) ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}
/** İnce piksel çizgi; thick > 1 ise kalın uçlu fırça gibi çizer. */
function drawPixelLine(ctx, x0, y0, x1, y1, color, thick) {
  const t = Math.max(1, Math.round(thick || 1));
  const off = Math.floor((t - 1) / 2);
  ctx.fillStyle = P(color);
  const nx = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= nx; i++) {
    const tt = i / nx;
    ctx.fillRect(Math.round(x0 + (x1 - x0) * tt) - off, Math.round(y0 + (y1 - y0) * tt) - off, t, t);
  }
}

/** Gökyüzü paleti: tek palet, her zaman mavi arka plan (gece/gündüz ya da
 *  kirlilik kararması yok). */
function skyFor() {
  return Object.assign({ mood: -1, space: false }, CONFIG.fixedSky);
}

/** 2×2 Bayer sıralı geçiş (ince piksel). Satır başına yalnız gerekli noktalar çizilir. */
function ditherRect(ctx, x0, y0, w, h, colA, colB) {
  if (h <= 0 || w <= 0) return;
  const cA = P(colA), cB = P(colB);
  for (let y = 0; y < h; y++) {
    const t = (y + 0.5) / h;
    const p = y & 1;
    const thrE = p * 0.5 + 0.125, thrO = p * 0.5 + 0.625;
    const bE = t > thrE, bO = t > thrO;
    if (bE && bO) { ctx.fillStyle = cB; ctx.fillRect(x0, y0 + y, w, 1); continue; }
    ctx.fillStyle = cA; ctx.fillRect(x0, y0 + y, w, 1);
    if (!bE && !bO) continue;
    ctx.fillStyle = cB;
    const start = bE ? 0 : 1;
    for (let x = start; x < w; x += 2) ctx.fillRect(x0 + x, y0 + y, 1, 1);
  }
}

/* ------------------------- Önbellekli gökyüzü katmanları ------------------ */
const SKY_BASE_CACHE = { key: '', canvas: null };
/** Gökyüzü renk bantları + dither geçişleri (renk/ufuk değişmedikçe yeniden üretilmez). */
function getSkyBaseCanvas(sky, hzL) {
  const key = [sky.top, sky.mid, sky.low, hzL].join('|');
  if (SKY_BASE_CACHE.key === key && SKY_BASE_CACHE.canvas) return SKY_BASE_CACHE.canvas;
  const cv = (SKY_BASE_CACHE.canvas && SKY_BASE_CACHE.canvas.width === FW) ? SKY_BASE_CACHE.canvas : makeCanvas(FW, FH);
  const x = cv.getContext('2d');
  x.clearRect(0, 0, FW, FH);
  const hz = hzL * RS;
  const yA = Math.round(hz * 0.36), yB = yA + 14 * RS;
  const yC = Math.round(hz * 0.66), yD = yC + 12 * RS;
  x.fillStyle = P(sky.top); x.fillRect(0, 0, FW, yA);
  x.fillStyle = P(sky.mid); x.fillRect(0, yB, FW, Math.max(0, yC - yB));
  x.fillStyle = P(sky.low); x.fillRect(0, yD, FW, FH - yD);
  ditherRect(x, 0, yA, FW, yB - yA, sky.top, sky.mid);
  ditherRect(x, 0, yC, FW, yD - yC, sky.mid, sky.low);
  SKY_BASE_CACHE.key = key;
  SKY_BASE_CACHE.canvas = cv;
  return cv;
}

const SUN_CACHE = {};
/** Güneş diski + ince noktalı hale (renk başına bir kez üretilir, 48×48 mantıksal kutu). */
function getSunCanvas(sunCol, innerCol, haloCol) {
  const key = sunCol + '|' + innerCol + '|' + (haloCol || '-');
  if (SUN_CACHE[key]) return SUN_CACHE[key];
  const S = 48 * RS, c = S / 2;
  const cv = makeCanvas(S, S), x = cv.getContext('2d');
  if (haloCol) {
    x.fillStyle = P(haloCol);
    const R0 = 14 * RS, R1 = 21 * RS, R2 = 17 * RS;
    for (let dy = -R1; dy <= R1; dy++) {
      for (let dx = -R1; dx <= R1; dx++) {
        const d = Math.hypot(dx, dy);
        if (d < R0 || d > R1) continue;
        if (((dx + dy) & 1) === 0 && (((dx - dy) & 7) === 0 || d < R2)) x.fillRect(c + dx, c + dy, 1, 1);
      }
    }
    for (const [dx, dy] of [[-17, 0], [17, 0], [0, -17], [0, 17], [-12, -12], [12, -12], [-12, 12], [12, 12]]) {
      x.fillRect(c + dx * RS - 3, c + dy * RS - 3, 6, 6);
    }
  }
  fillCirclePx(x, c, c, 12 * RS, sunCol);
  fillCirclePx(x, c - 6, c - 6, 8 * RS, innerCol);
  fillCirclePx(x, c - 9, c - 9, 4 * RS, 'cream');
  SUN_CACHE[key] = cv;
  return cv;
}

/* Ufuk pusu şeritleri: desen yalnız renge ve ufuk yüksekliğine bağlıdır; bir kez
 * üretilip önbellekten çizilir (her karede binlerce nokta çizmeyi önler). */
const FOG_CACHE = new Map();
function fogCachePut(key, val) {
  if (FOG_CACHE.size > 8) FOG_CACHE.clear();
  FOG_CACHE.set(key, val);
  return val;
}
function getFogBand(lowCol, hzL) {
  const key = 'band|' + lowCol + '|' + hzL;
  if (FOG_CACHE.has(key)) return FOG_CACHE.get(key);
  const hz = hzL * RS, hzA = Math.max(0, Math.round(hz) - 16 * RS), hh = 16 * RS;
  const cv = makeCanvas(FW, hh), x = cv.getContext('2d');
  x.fillStyle = P(lowCol);
  for (let y = 0; y < hh; y++) {
    const t = (y + 0.5) / hh, p = (hzA + y) & 1;
    const bE = t > p * 0.5 + 0.125, bO = t > p * 0.5 + 0.625;
    if (bE && bO) x.fillRect(0, y, FW, 1);
    else if (bE || bO) {
      const start = bE ? 0 : 1;
      for (let xx = start; xx < FW; xx += 2) x.fillRect(xx, y, 1, 1);
    }
  }
  return fogCachePut(key, { cv, y: hzA });
}
function getHazeBand(lowCol, hzL) {
  const key = 'haze|' + lowCol + '|' + hzL;
  if (FOG_CACHE.has(key)) return FOG_CACHE.get(key);
  const hz = hzL * RS, top = hz - 24, hh = 54;
  const cv = makeCanvas(FW, hh), x = cv.getContext('2d');
  x.fillStyle = P(lowCol);
  for (let xx = 0; xx < FW; xx += 6) {
    x.fillRect(xx + 3, hz - 21 - top, 3, 6);
    x.fillRect(xx, hz - 12 - top, 3, 9);
    x.fillRect(xx + 3, hz + 12 - top, 3, 6);
  }
  return fogCachePut(key, { cv, y: top });
}

function drawSky(ctx, camX, camY, terrKey, ratio, tNow) {
  const W = FW, H = FH;
  const sky = skyFor();
  const hzL = Math.round(clamp(138 + (camY - 242) * 0.06, 116, 156));
  const hz = hzL * RS;
  ctx.drawImage(getSkyBaseCanvas(sky, hzL), 0, 0);

  if (sky.space) {
    // Yıldızlar (paralaks + hafif ışıldama, ince piksel)
    for (let i = 0; i < 70; i++) {
      const sx = Math.round(mod(i * 137.3 * RS + 19 * RS - camX * 0.02 * RS, W));
      const sy = Math.round(mod(i * 53.7 * RS + 7 * RS, 146 * RS) - (camY - 242) * 0.01 * RS);
      if (sy < 6 || sy > hz - 18) continue;
      const tw = Math.sin(tNow * 2.1 + i * 1.7);
      if (tw < -0.55) continue;
      ctx.fillStyle = P(tw > 0.55 || i % 11 === 0 ? 'paper' : 'fog');
      const s = i % 9 === 0 ? 3 : (i % 4 === 0 ? 2 : 1);
      ctx.fillRect(sx, sy, s, s);
    }
    // Ay diski (kraterli)
    const mx = 316 * RS, my = 35 * RS;
    fillCirclePx(ctx, mx, my, 13 * RS, 'paper');
    fillCirclePx(ctx, mx - 18, my - 12, 9, 'fog'); fillCirclePx(ctx, mx + 18, my + 15, 12, 'fog');
    fillCirclePx(ctx, mx + 6, my - 21, 6, 'ice'); fillCirclePx(ctx, mx - 15, my + 6, 6, 'fog');
    fillCirclePx(ctx, mx - 21, my - 15, 3, 'paper'); fillCirclePx(ctx, mx + 9, my + 9, 4, 'fog');
  } else {
    // Güneş (kirlilik arttıkça halesi solar)
    const sunCol = sky.sun;
    const innerCol = (sunCol === 'paper' || sunCol === 'cream') ? 'cream' : sunCol;
    const sunCv = getSunCanvas(sunCol, innerCol, sky.mood < 1 ? sunCol : null);
    ctx.drawImage(sunCv, Math.round(318 * RS - sunCv.width / 2), Math.round(36 * RS - sunCv.height / 2));
  }

  // 2.5D bulutlar: iki derinlik katmanı (uzak: küçük/yavaş, yakın: 2× büyük/hızlı)
  const cloudMain = sky.cloud, cloudShade = (sky.cloud === 'paper' || sky.cloud === 'cream') ? 'fog' : 'slate';
  for (let i = 0; i < 5; i++) {
    const cw = getCloudCanvas(i % 2, cloudMain, cloudShade);
    const px = Math.round(mod(i * 113 * RS + 31 * RS - camX * 0.05 * RS + tNow * (2.2 + i * 0.3) * RS, W + 192) - 96);
    const py = Math.round(14 * RS + ((i * 23 + 5) % 30) * RS - (camY - 242) * 0.02 * RS);
    ctx.drawImage(cw, px, py);
  }
  for (let i = 0; i < 3; i++) {
    const cw = getCloudCanvas((i + 1) % 2, cloudMain, cloudShade);
    const px = Math.round(mod(i * 167 * RS + 74 * RS - camX * 0.12 * RS + tNow * (4.6 + i * 0.7) * RS, W + 360) - 180);
    const py = Math.round(38 * RS + ((i * 31 + 12) % 20) * RS - (camY - 242) * 0.035 * RS);
    ctx.drawImage(cw, px, py, cw.width * 2, cw.height * 2);
  }
  // Uzakta süzülen kuşlar (ince kanat çırpma)
  if (!sky.space && sky.mood < 2) {
    ctx.fillStyle = P(sky.near);
    for (let i = 0; i < 3; i++) {
      const bx = Math.round(mod(40 * RS + i * 37 * RS + camX * 0.03 * RS + tNow * (5 + i) * RS, W + 90) - 45);
      const by = Math.round(50 * RS + i * 33 + Math.sin(tNow * 1.4 + i * 2) * 6 - (camY - 242) * 0.02 * RS);
      const flap = Math.sin(tNow * 6 + i * 2) > 0;
      ctx.fillRect(bx, by, 6, 3);
      ctx.fillRect(bx - 6, by - 3, 6, 3); ctx.fillRect(bx + 6, by - 3, 6, 3);
      if (flap) { ctx.fillRect(bx - 9, by - 6, 3, 3); ctx.fillRect(bx + 12, by - 6, 3, 3); }
      else { ctx.fillRect(bx - 9, by, 3, 3); ctx.fillRect(bx + 12, by, 3, 3); }
    }
  }

  // 2.5D dağlar: üç sıra, ince piksel sütunlar. Güneş sağdan vurur: sağa bakan
  // (alçalan) yamaçlar ışıklı, solu gölgeli taranır → hacimli görünüm.
  const step = 6;
  const snowy = sky.mood < 1 && !sky.space && (terrKey === 'snow' || terrKey === 'ice');
  const ridge = (o) => {
    let prevTop = null;
    const ditherEnd = Math.min(H, hz + 48);
    for (let sx = 0; sx < W; sx += step) {
      const u = camX * o.speed * RS + sx;
      const hgt = (o.base + o.amp * (0.58 * Math.abs(Math.sin(u * o.f1 + o.ph1)) + 0.42 * Math.abs(Math.sin(u * o.f2 + o.ph2)))) * RS
                + o.detail * Math.abs(Math.sin(u * o.f3 + o.ph3)) + o.detail * 0.5 * Math.sin(u * o.f3 * 2.3 + o.ph1);
      const top = Math.round(hz - hgt);
      const lit = prevTop === null || top >= prevTop;
      ctx.fillStyle = P(o.lit); ctx.fillRect(sx, top, step, H - top);
      if (!lit) {
        // Gölge yüzü: ince kesikli dama taraması (yumuşak koyu gölge)
        ctx.fillStyle = P(o.dither);
        const end = Math.min(ditherEnd, Math.min(H, top + o.shadowH));
        for (let yy = top + 3; yy < end; yy += 12) {
          const ph = ((yy / 12) | 0) & 1;
          ctx.fillRect(sx + (ph ? 0 : 3), yy, 3, 2);
          ctx.fillRect(sx + (ph ? 3 : 0), yy + 6, 3, 2);
        }
        // Alta doğru seyrelen ikinci tarama (derinlik)
        for (let yy = end; yy < ditherEnd; yy += 36) ctx.fillRect(sx + (((yy / 36) | 0) & 1 ? 0 : 3), yy, 3, 2);
      }
      // Sırt ışığı (üst kenar) — 3 ince piksel, üstünde 1 ince parlak çizgi
      ctx.fillStyle = P(o.rim || o.lit); ctx.fillRect(sx, top, step, 3);
      ctx.fillStyle = P(o.speck || o.rim || o.lit); ctx.fillRect(sx, top, step, 1);
      // Kar/buz zirveleri
      const capThr = (o.base + o.amp * 0.42) * RS;
      if (o.cap && hgt > capThr) {
        ctx.fillStyle = P(o.cap);
        ctx.fillRect(sx, top, step, 6 + Math.round((hgt - capThr) / 9));
      }
      prevTop = top;
    }
  };
  // En uzak sıra: sisli, en yavaş (açık renk, sırtında pus çizgisi)
  ridge({ speed: 0.05, base: 18, amp: 24, f1: 0.0052 / RS, f2: 0.013 / RS, ph1: 0.7, ph2: 2.6,
          detail: 9, f3: 0.021, ph3: 0.9, lit: sky.far, rim: sky.low, cap: snowy ? 'paper' : null, shadowH: 15 * RS });
  // Katmanlar arası pus: uzak dağların eteği ufuk rengine karışır (önbellekli ince dither)
  if (!sky.space) {
    const band = getFogBand(sky.low, hzL);
    ctx.drawImage(band.cv, 0, band.y);
  }
  // Orta sıra: ışıklı ve taramalı gölgeli yüzler
  ridge({ speed: 0.10, base: 8, amp: 32, f1: 0.0075 / RS, f2: 0.019 / RS, ph1: 1.3, ph2: 0.4,
          detail: 14, f3: 0.030, ph3: 2.2, lit: sky.far, dither: sky.near, rim: sky.low, cap: snowy ? 'paper' : null, shadowH: 24 * RS });
  // Yakın sıra: koyu, hafif taramalı gölgeli yüzler
  ridge({ speed: 0.22, base: 2, amp: 22, f1: 0.011 / RS, f2: 0.027 / RS, ph1: 2.1, ph2: 1.1,
          detail: 11, f3: 0.045, ph3: 0.3, lit: sky.near, dither: 'deep', rim: sky.far, speck: sky.far, shadowH: 18 * RS });
  // Ufuk pusu
  if (sky.hazy) {
    const hzBand = getHazeBand(sky.low, hzL);
    ctx.drawImage(hzBand.cv, 0, hzBand.y);
  }
}

/* ------------------------------- Dekor çizimi ----------------------------- */
/* Dekorlar ince piksel çizilir: gövde, dallar, yaprak kümeleri ve ışık/gölge
 * benekleri 3× daha ayrıntılıdır. Her (tür, boy) varyantı bir kez offscreen
 * tuvale çizilir, sonra tek drawImage ile yerleştirilir. */
const DECO_CACHE = {};
const DECO_BOX = { w: 108, h: 190, ax: 54, ay: 184 };

function drawDeco(ctx, deco, x, y) {
  const vq = Math.round((deco.v || 0) * 10) / 10;
  const key = deco.type + '|' + vq;
  let entry = DECO_CACHE[key];
  if (!entry) {
    const cv = makeCanvas(DECO_BOX.w, DECO_BOX.h);
    const c = cv.getContext('2d');
    drawDecoArt(c, DECO_BOX.ax, DECO_BOX.ay, deco.type, vq);
    entry = DECO_CACHE[key] = cv;
  }
  ctx.drawImage(entry, Math.round(x) - DECO_BOX.ax, Math.round(y) - DECO_BOX.ay);
}

/** Dekorun kendisi (offscreen tuvale bir kez çizilir). (x, y) = zeminle buluşma noktası. */
function drawDecoArt(ctx, x, y, type, v) {
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = P(c); ctx.fillRect(x + dx, y + dy, w, h); };
  switch (type) {
    case 'tree': {
      const h = (12 + Math.floor(v * 8)) * RS;
      // gövde: koyu sağ kenar + açık sol ışık + kök
      R(-3, -h, 9, h, 'brown'); R(-3, -h, 3, h, 'tan'); R(3, -h, 3, h, 'brownD');
      R(-6, -9, 15, 9, 'brownD'); R(-6, -9, 6, 3, 'brown');
      // yaprak kümeleri: koyu taban → orta → ışıklı üst-sol → parlak benekler
      fillCirclePx(ctx, x + 3, y - h - 24, 27, 'forest');
      fillCirclePx(ctx, x - 6, y - h - 33, 21, 'green');
      fillCirclePx(ctx, x - 15, y - h - 42, 11, 'leaf');
      fillCirclePx(ctx, x - 21, y - h - 45, 5, 'leafL');
      R(6, -h - 36, 6, 6, 'leaf'); R(-18, -h - 27, 6, 6, 'leaf'); R(12, -h - 18, 6, 6, 'leafL');
      R(-9, -h - 15, 6, 6, 'forest'); R(0, -h - 21, 5, 5, 'forest'); R(-24, -h - 33, 4, 4, 'leafL');
      break;
    }
    case 'pine': {
      const h = (24 + Math.floor(v * 8)) * RS;
      R(-3, -15, 9, 15, 'brown'); R(-6, -3, 15, 3, 'brownD'); R(-3, -15, 3, 15, 'tan');
      for (let i = 0; i < h; i++) {
        const half = Math.max(3, Math.floor((i / h) * 27) + 3);
        const col = (i % 15 < 3) ? 'forest' : (i > h * 0.62 ? 'green' : 'forest');
        R(-half, -h + i - 9, half * 2 + 1, 1, col);
        if (i % 9 === 0) R(-half, -h + i - 9, half, 1, 'green');           // sağ taraf gölgede
        if (i > h * 0.72 && i % 9 === 3) R(-half + 3, -h + i - 9, Math.max(3, half - 3), 1, 'leaf'); // sol ışık
      }
      R(-6, -h - 12, 12, 6, 'paper'); R(-3, -h - 6, 6, 3, 'paper'); R(3, -h - 12, 3, 6, 'fog');
      break;
    }
    case 'cactus': {
      const h = (15 + Math.floor(v * 6)) * RS;
      R(-6, -h, 15, h, 'green'); R(-6, -h, 3, h, 'forest'); R(6, -h + 6, 3, h - 6, 'forest');
      R(-21, -h + 15, 15, 9, 'green'); R(-21, -h + 3, 9, 21, 'green'); R(-21, -h + 3, 3, 21, 'forest'); R(-21, -h + 21, 15, 3, 'forest');
      R(9, -h + 24, 15, 9, 'green'); R(15, -h + 12, 9, 21, 'green'); R(21, -h + 12, 3, 21, 'forest'); R(9, -h + 30, 15, 3, 'forest');
      // dikenler + çiçek
      for (let i = -h + 12; i < -6; i += 18) { R(-9, i, 3, 3, 'leafL'); R(9, i + 9, 3, 3, 'leafL'); }
      R(-3, -h - 6, 6, 6, 'amber'); R(0, -h - 3, 3, 3, 'cream');
      break;
    }
    case 'reed': {
      const h = (12 + Math.floor(v * 6)) * RS;
      R(-12, -h, 3, h, 'green'); R(0, -h - 9, 3, h + 9, 'forest'); R(12, -h + 6, 3, h - 6, 'tan');
      R(-9, -h + 9, 3, h - 9, 'leaf'); R(6, -h - 3, 3, h + 3, 'green');
      R(-15, -h - 6, 9, 9, 'tan'); R(-3, -h - 15, 9, 9, 'brown'); R(9, -h, 9, 9, 'tan');
      R(-12, -h - 6, 3, 3, 'cream'); R(0, -h - 15, 3, 3, 'amber');
      break;
    }
    case 'ice': {
      const h = (12 + Math.floor(v * 8)) * RS;
      for (let i = 0; i < h; i++) {
        const half = Math.max(0, Math.floor((i / h) * 12));
        R(-half, -h + i, half * 2 + 1, 1, i % 9 === 0 ? 'paper' : 'ice');
        R(-half, -h + i, 1, 1, 'sky');
        if (i % 6 === 0) R(-half, -h + i, Math.max(1, half), 1, 'paper');  // buz parlaması
      }
      R(15, -18, 6, 18, 'sky'); R(15, -24, 6, 6, 'paper'); R(-24, -12, 6, 12, 'ice'); R(-24, -12, 3, 12, 'sky');
      R(6, -30, 3, 9, 'paper');
      break;
    }
    case 'rock': {
      const r = (5 + v * 2) * RS;
      fillCirclePx(ctx, x, y - 5 * RS, r, 'moon');
      R(-12, -8 * RS, 9, 6, 'fog'); R(6, -5 * RS, 9, 6, 'steel'); R(-3, -2 * RS, 6, 6, 'steel');
      R(-6, -7 * RS, 4, 4, 'paper'); R(9, -3 * RS, 3, 3, 'fog'); R(-15, -3 * RS, 6, 6, 'steel');
      break;
    }
    case 'bush': {
      fillCirclePx(ctx, x + 3, y - 9, 14, 'forest');
      fillCirclePx(ctx, x - 12, y - 6, 12, 'forest');
      fillCirclePx(ctx, x + 12, y - 6, 12, 'forest');
      fillCirclePx(ctx, x - 3, y - 15, 12, 'green');
      fillCirclePx(ctx, x - 6, y - 18, 5, 'leaf');
      R(-6, -18, 6, 6, 'leafL'); R(9, -12, 6, 6, 'leafL'); R(-15, -9, 6, 6, 'leaf'); R(3, -6, 6, 6, 'leaf');
      break;
    }
    default: break;
  }
}

/* -------------------------------- Zemin çizimi ---------------------------- */
// 2.5D görünüm: arazi yüzeyi fizik çizgisinin iki yanına yayılan bir "yol şeridi"
// (derinlik bandı) olarak çizilir; şeridin yakın kenarının altında uçurum ön yüzü
// (koyu toprak/kaya) uzanır. Şerit üzerinde tekerlek izleri ve kesik orta çizgi vardır.
// İNCE PİKSEL: sütunlar tek tek ince piksel genişliğindedir; şerit, doku ve
// katmanlar 3× daha ince adımlarla taranır. Çağıran ctx'i (ox, oy) kadar ötelemiştir.
// ÖNEMLİ: ekranın alt kenarı dünya koordinatında FH - oy'dir. Ön yüz dolgusu oraya
// kadar (ekranın altına kadar) çizilmelidir.
function drawGround(ctx, camX, camY, ox, oy) {
  const W = FW, H = FH;
  const yBot = H - (oy || 0) + 6;          // ekran alt kenarının dünya y'si (ince px)
  const yTop = -(oy || 0) - 60;            // ekran üst kenarının biraz üstü
  for (let sx = 0; sx < W; sx++) {
    const wx = sx - ox;
    const xM = wx / PPM_F;
    const key = Terrain.terrainKeyAt(xM);
    const pal = CONFIG.terrains[key];
    const gy = Math.round(Terrain.surfaceY(xM) * RS);
    const yF = gy - ROAD_FAR, yN = gy + ROAD_NEAR;
    if (yF > yBot + 12) continue;
    const cell = Math.floor(wx / 6);
    const hTop = hash01(cell, 3, 53 + key.charCodeAt(0));

    // --- 1) Yol şeridi (üst yüzey): 2.5D derinlik bandı ---
    // Uzak kenardan taşan çim püskülleri / kar pırıltısı (ince yapraklar)
    if (key === 'grass' && hTop < 0.42) {
      const tall = hTop < 0.07 ? 12 : (hTop < 0.20 ? 8 : 4);
      ctx.fillStyle = P(hTop < 0.16 ? 'leafL' : 'leaf');
      ctx.fillRect(wx, yF - tall, 1, tall);
    } else if ((key === 'snow' || key === 'ice') && hTop < 0.16) {
      ctx.fillStyle = P('paper'); ctx.fillRect(wx, yF - 3 - (hTop < 0.05 ? 3 : 0), 1, 3 + (hTop < 0.05 ? 3 : 0));
    } else if (key !== 'asphalt' && hTop < 0.46) {
      ctx.fillStyle = P(pal.topHi); ctx.fillRect(wx, yF - 3, 1, 3);   // kenar tüyü (toprak/kum/çamur)
    }
    // Şerit satırları: r = 0 uzak kenar … ROAD_D-1 yakın kenar
    const rA = Math.max(0, yTop - yF), rB = Math.min(ROAD_D, yBot - yF);
    let curCol = null, curY = 0;
    for (let r = rA; r < rB; r++) {
      let col;
      if (key === 'asphalt') {
        // Asfalt yol: koyu şerit, kesikli açık orta çizgi ve kenar şeritleri.
        if (r === 0) col = pal.topHi;
        else if (r <= 2) col = pal.top;
        else if (r >= ROAD_D - 1) col = 'ink';
        else if (r >= ROAD_D - 9) col = pal.fillAlt;
        else {
          const c = r - (ROAD_D >> 1);
          col = pal.fill;
          if (r === ROAD_D - 12 || r === ROAD_D - 13) col = mod(wx, 36) < 24 ? 'fog' : pal.fill;   // kenar şeridi
          else if ((c >= -14 && c <= -10) || (c >= 10 && c <= 14)) { if ((wx + (r >> 1)) % 2 === 0) col = pal.fillAlt; }
          else if (c >= -2 && c <= 2) col = mod(wx, 78) < 36 ? 'cream' : pal.fill;                 // orta çizgi
          else if (c >= -40 && c <= 40 && ((wx + r) % 14 === 0) && r < ROAD_D - 14) col = pal.fillAlt;
        }
      } else if (r === 0) col = pal.topHi;
      else if (r <= 2) col = pal.top;
      else if (r <= 9) col = pal.sub;
      else if (r >= ROAD_D - 1) col = 'ink';                    // yakın kenar konturu
      else if (r >= ROAD_D - 9) col = pal.fillAlt;              // yakın kenar gölgesi
      else {
        const c = r - (ROAD_D >> 1);                            // şerit merkezine göre
        col = pal.fill;
        if ((c >= -14 && c <= -10) || (c >= 10 && c <= 14)) {   // iki tekerlek izi (taralı)
          if ((wx + (r >> 1)) % 2 === 0) col = pal.fillAlt;
        } else if (c >= -3 && c <= 3) {                         // kesikli orta çizgi
          col = mod(wx, 66) < 33 ? pal.topHi : pal.fill;
        } else if (c >= -40 && c <= 40 && ((wx + r) % 14 === 0) && r < ROAD_D - 14) {
          col = pal.fillAlt;                                    // ince yatay tarama dokusu
        }
      }
      const yy = yF + r;
      if (col !== curCol) {
        if (curCol !== null) { ctx.fillStyle = P(curCol); ctx.fillRect(wx, curY, 1, yy - curY); }
        curCol = col; curY = yy;
      }
    }
    if (curCol !== null) { ctx.fillStyle = P(curCol); ctx.fillRect(wx, curY, 1, yF + rB - curY); }

    // --- 2) Ön yüz tabanı (uçurum gövdesi): yakın kenardan ekranın altına ---
    if (yN < yBot) {
      const bodyTop = Math.max(yN, yTop);
      ctx.fillStyle = P(pal.fillAlt);
      ctx.fillRect(wx, bodyTop, 1, yBot - bodyTop);
    }
  }
  // --- 2b) Ön yüz dokusu: 12 px'lik dünya hücrelerinde yatay toprak/kaya katmanları,
  // taneler ve çakıl taşları (satır satır → satır başına az sayıda çizim). ---
  {
    const cellW = 12, rowStep = 9;
    const colA = Math.floor((-ox) / cellW), colB = Math.floor((W - ox) / cellW);
    const nC = colB - colA + 1;
    const faceY = new Float32Array(nC), pals = new Array(nC);
    for (let i = 0; i < nC; i++) {
      const wx = (colA + i) * cellW;
      faceY[i] = Math.round(Terrain.surfaceY(wx / PPM_F) * RS) + ROAD_NEAR;
      pals[i] = CONFIG.terrains[Terrain.terrainKeyAt(wx / PPM_F)];
    }
    for (let row = Math.ceil((yTop + 12) / rowStep) * rowStep; row < yBot; row += rowStep) {
      for (let i = 0; i < nC; i++) {
        const yN = faceY[i];
        if (row < yN + 18 || row > yBot - 3) continue;
        const wx = (colA + i) * cellW;
        const pal = pals[i];
        const h = hash01(colA + i, Math.floor(row / rowStep), 41);
        if (h < 0.14) { ctx.fillStyle = P(pal.speck); ctx.fillRect(wx + 3, row, 3, 3); }
        else if (h < 0.40) { ctx.fillStyle = P(pal.fill); ctx.fillRect(wx, row, 9, 2); }
        else if (h < 0.46) { ctx.fillStyle = P(pal.fill); ctx.fillRect(wx + 3, row + 4, 6, 2); }
        else if (h > 0.965) {
          ctx.fillStyle = P(pal.rock); ctx.fillRect(wx + 3, row, 9, 9);
          ctx.fillStyle = P(pal.speck); ctx.fillRect(wx + 3, row, 3, 3);
          ctx.fillStyle = P(pal.fill); ctx.fillRect(wx + 3, row + 9, 9, 3);
        }
      }
    }
  }
}

/* -------------------------------- Araç çizimi ----------------------------- */
/** 2.5D gölge: aracın yol şeridi üzerine düşen yumuşak gölgesi (ince piksel).
 *  Gölge aracın görsel boyuna göre (resim genişliği × artScale) yanlara yayılır,
 *  her sütunda zeminin o noktadaki yüksekliği alınır: eğimli zeminde gölge de
 *  eğimi izler. Araç havadayken gölge küçülür ve solar. */
function drawVehicleShadow(ctx, car) {
  const ch = car.chassis, v = car.v, comPx = car.comPx;
  const geom = { x: ch.position.x + Math.cos(ch.angle) * (-comPx.x) - Math.sin(ch.angle) * (-comPx.y),
                 y: ch.position.y + Math.sin(ch.angle) * (-comPx.x) + Math.cos(ch.angle) * (-comPx.y) };
  let gap = 0;
  for (const w of car.wheels) {
    const g = Terrain.surfaceY(w.body.position.x / PPM_G) - (w.body.position.y + car.wheelRpx);
    gap += Math.max(0, g);
  }
  gap = clamp(gap / Math.max(1, car.wheels.length), 0, 140);
  const k = 1 / (1 + gap / 75);
  const artS = v.artScale || 1;
  const sdef = (typeof IMAGE_SPRITE_DEFS !== 'undefined') ? IMAGE_SPRITE_DEFS[v.sprite] : null;
  // Yarı uzunluk: aracın görsel boyu (+ biraz taşkınlık); resim yoksa fizik genişliği.
  const halfL = Math.max(18 * RS, (sdef ? sdef.w * artS * 0.52 : v.bodyW * artS * PPM_G * 0.82) * (0.72 + 0.28 * k) * RS);
  const hMax = 5.8 * RS * (0.45 + 0.55 * k);       // en kalın yerde yarı yükseklik (ince px)
  const cx = geom.x * RS + (sdef ? (sdef.w * 0.5 - sdef.ox) * artS * RS : 0);
  ctx.fillStyle = 'rgba(13,19,33,' + (0.34 * (0.45 + 0.55 * k)).toFixed(3) + ')';
  const r = Math.round(halfL);
  for (let dx = -r; dx <= r; dx++) {
    const t = dx / halfL;
    const th = hMax * Math.sqrt(Math.max(0, 1 - t * t));
    if (th < 0.8) continue;
    const xFine = cx + dx;
    // Gölge zeminin eğimini izler: sütunun altındaki yol şeridi yüksekliği.
    // +16: gölge yol şeridinin (2.5D derinlik bandı) alt kısmına düşer, tekerlek
    // ve gövdenin altından taşarak görünür.
    const ySurf = Terrain.surfaceY(xFine / PPM_F) * RS + 16;
    ctx.fillRect(Math.round(xFine), Math.round(ySurf - th), 1, Math.max(1, Math.round(th * 2)));
  }
}

/* ------------------------------- Sürücü ---------------------------------- */
/* Araç resminin üstüne çizilen adam (sürücü). Gövde resimdeki camın/koltuğun
 * içinde sabit durur; KAFA boyun etrafında dönerek sallanır: hız arttıkça
 * sallanma büyür, durunca durur. Yerel koordinatlar ince pikseldir ve araç
 * merkezine (geom) göredir; resimdeki cam/koltuğa göre ayarlanmıştır. */
const DRIVER_DEFS = {
  filiz:   { x: -34, y: -26, tw: 15, th: 7,  hr: 6.5, shirt: 'orange', shirtHi: 'amber',  shirtLo: 'red',    skin: 'sand', cap: 'red',   hair: 'brownD' },
  cekirge: { x: -15, y: -8,  tw: 14, th: 12, hr: 7,   shirt: 'red',    shirtHi: 'orange', shirtLo: 'maroon', skin: 'sand', cap: 'amber', hair: 'brownD', arm: { x: 15, y: -16 } },
  katir:   { x: 7,   y: -13, tw: 12, th: 6,  hr: 5.5, shirt: 'forest', shirtHi: 'leaf',   shirtLo: 'green',  skin: 'sand', cap: null,    hair: 'brownD' },
  ayca:    { x: 11,  y: -14, tw: 11, th: 4,  hr: 4.5, shirt: 'paper',  shirtHi: 'paper',  shirtLo: 'fog',    skin: 'sand', cap: null,    hair: 'ink' }
};
const DRIVER_HEAD_CACHE = {};

/** İnce piksel yuvarlatılmış dikdörtgen (tuval üzerine 1:1). */
function fillRoundRectPx(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = P(color);
  x = Math.round(x); y = Math.round(y);
  for (let yy = 0; yy < h; yy++) {
    let inset = 0;
    const dT = r - yy - 0.5, dB = r - (h - 1 - yy) - 0.5;
    if (dT > 0) inset = Math.ceil(r - Math.sqrt(Math.max(0, r * r - dT * dT)));
    else if (dB > 0) inset = Math.ceil(r - Math.sqrt(Math.max(0, r * r - dB * dB)));
    ctx.fillRect(x + inset, y + yy, Math.max(0, w - 2 * inset), 1);
  }
}

/** Sürücü kafası (küçük tuval; boyun dibi tuvalin alt-orta noktasıdır). */
function getDriverHead(id, dd) {
  if (DRIVER_HEAD_CACHE[id]) return DRIVER_HEAD_CACHE[id];
  const r = dd.hr, pad = 3;
  const hw = Math.ceil(2 * (r + pad)), hh = Math.ceil(2 * (r + pad));
  const cv = makeCanvas(hw, hh + 2);
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  const cx = Math.round(hw / 2), cy = Math.round(hh / 2);
  // dış kontur
  fillCirclePx(x, cx, cy, r + 1.8, 'ink');
  // yüz (sağ-alt gölge, sol-üst ışık)
  fillCirclePx(x, cx, cy, r, 'tan');
  fillCirclePx(x, cx - 0.6, cy - 0.8, r - 1, dd.skin);
  fillCirclePx(x, cx - 2, cy - 2, r * 0.42, 'cream');
  // kulak
  x.fillStyle = P('ink'); x.fillRect(cx - r - 2, cy - 1, 3, 5);
  x.fillStyle = P('tan'); x.fillRect(cx - r - 1, cy, 2, 3);
  // göz + ağız
  x.fillStyle = P('ink'); x.fillRect(cx + 1, cy - 2, 2, 3);
  x.fillStyle = P('maroon'); x.fillRect(cx, cy + Math.round(r * 0.45), 4, 1);
  // saç (üst ve arka)
  x.fillStyle = P(dd.hair);
  for (let yy = -r - 1; yy <= 0; yy++) {
    const span = Math.floor(Math.sqrt(Math.max(0, (r + 1) * (r + 1) - yy * yy)));
    const keep = Math.floor(Math.sqrt(Math.max(0, r * r - yy * yy)));
    x.fillRect(cx - span, cy + yy, Math.max(0, span - keep) + 1, 1); // arka taraf
    if (yy < -r * 0.25) {
      const cut = yy < -r * 0.7 ? keep : Math.floor(keep * 0.75);
      x.fillRect(cx - cut + 1, cy + yy, Math.max(0, 2 * cut - 2), 1);
    }
  }
  // şapka (varsa)
  if (dd.cap) {
    const col = dd.cap;
    for (let yy = -r - 2; yy <= -r * 0.2; yy++) {
      const span = Math.floor(Math.sqrt(Math.max(0, (r + 2) * (r + 2) - yy * yy)));
      if (span <= 0) continue;
      x.fillStyle = P('ink'); x.fillRect(cx - span, cy + yy, span * 2 + 1, 1);
      x.fillStyle = P(col); x.fillRect(cx - span + 1, cy + yy, Math.max(0, span * 2 - 1), 1);
    }
    // siperlik (öne doğru)
    const by = cy - Math.round(r * 0.2);
    x.fillStyle = P('ink'); x.fillRect(cx + 1, by, Math.round(r * 1.15) + 2, 3);
    x.fillStyle = P(col); x.fillRect(cx + 1, by, Math.round(r * 1.15) + 1, 1);
  }
  const entry = { canvas: cv, ox: cx, oy: hh - 1 };
  DRIVER_HEAD_CACHE[id] = entry;
  return entry;
}

/** Sürücüyü çizer. tNow = zaman (sn), moving = 0..1 hareket şiddeti (hız).
 *  Koordinatlar araç yerel ince pikselidir (çağıran ctx aracın konumuna ve
 *  açısına göre ötelenmiş/döndürülmüş olmalıdır). */
function drawDriver(ctx, id, tNow, moving) {
  const dd = DRIVER_DEFS[id];
  if (!dd) return;
  const tt = tNow || 0;
  const mv = clamp(moving || 0, 0, 1);
  // Kafa sallanması: iki sinüsün bileşimi; hız arttıkça genlik artar.
  const sway = mv * (Math.sin(tt * 8.5 + 0.4) * 0.22 + Math.sin(tt * 14.3) * 0.08);
  const lean = mv * Math.sin(tt * 8.5 + 0.4) * 0.05;
  const bob = Math.round(Math.sin(tt * 15) * 0.9 * mv);
  const x = dd.x, y = dd.y + bob, tw = dd.tw, th = dd.th;
  // kol (motosiklet: gidona uzanır)
  if (dd.arm) {
    drawPixelLine(ctx, x + 4, y - th + 3, dd.arm.x, dd.arm.y, 'ink', 6);
    drawPixelLine(ctx, x + 4, y - th + 3, dd.arm.x, dd.arm.y, dd.shirt, 4);
    drawPixelLine(ctx, x + 4, y - th + 2, dd.arm.x, dd.arm.y - 1, dd.shirtHi, 1);
    fillCirclePx(ctx, dd.arm.x, dd.arm.y, 3, 'ink');
    fillCirclePx(ctx, dd.arm.x, dd.arm.y, 2, dd.skin);
  }
  // gövde (omuzlar)
  fillRoundRectPx(ctx, x - tw / 2 - 1, y - th - 1, tw + 2, th + 2, 3, 'ink');
  fillRoundRectPx(ctx, x - tw / 2, y - th, tw, th, 3, dd.shirt);
  ctx.fillStyle = P(dd.shirtLo); ctx.fillRect(Math.round(x + tw / 2 - 4), Math.round(y - th + 2), 4, Math.max(1, th - 2));
  ctx.fillStyle = P(dd.shirtHi); ctx.fillRect(Math.round(x - tw / 2 + 2), Math.round(y - th + 1), Math.max(2, Math.round(tw / 2 - 2)), 1);
  // boyun
  ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(x - 3), Math.round(y - th - 2), 6, 4);
  ctx.fillStyle = P(dd.skin); ctx.fillRect(Math.round(x - 2), Math.round(y - th - 2), 4, 3);
  // kafa: boyun etrafında döner + hafif yana kayar
  const hd = getDriverHead(id, dd);
  ctx.save();
  ctx.translate(x + Math.sin(tt * 8.5 + 0.4) * 1.6 * mv, y - th - 1);
  ctx.rotate(lean + sway);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(hd.canvas, -hd.ox, -hd.oy);
  ctx.restore();
}

function drawVehicleWorld(ctx, car, run, tNow) {
  const ch = car.chassis, v = car.v;
  const comPx = car.comPx;
  const geom = { x: ch.position.x + Math.cos(ch.angle) * (-comPx.x) - Math.sin(ch.angle) * (-comPx.y),
                 y: ch.position.y + Math.sin(ch.angle) * (-comPx.x) + Math.cos(ch.angle) * (-comPx.y) };
  // Resmi bütün araç (tekerlekleri ve motosiklette sürücüsü resimde hazır) ise
  // ayrıca süspansiyon, tekerlek ve sürücü çizilmez; görünüm resimdeki gibi kalır.
  const fullArt = !!(IMAGE_SPRITE_DEFS[v.sprite] && IMAGE_SPRITE_DEFS[v.sprite].full);
  if (!fullArt) {
    // Süspansiyon çubukları (V yayların görünümü; 3 ince piksel kalınlık)
    const halfSpread = v.suspension.spread * PPM_G / 2;
    for (const w of car.wheels) {
      for (const s of [-1, 1]) {
        const lx = w.lx + s * halfSpread - comPx.x, ly = -0.04 * PPM_G - comPx.y;
        const wx = ch.position.x + Math.cos(ch.angle) * lx - Math.sin(ch.angle) * ly;
        const wy = ch.position.y + Math.sin(ch.angle) * lx + Math.cos(ch.angle) * ly;
        drawPixelLine(ctx, wx * RS, wy * RS, w.body.position.x * RS, w.body.position.y * RS, 'ink', 3);
        drawPixelLine(ctx, wx * RS - 3, wy * RS - 3, w.body.position.x * RS - 3, w.body.position.y * RS - 3, 'slate', 1);
      }
    }
    // Tekerlekler (ince pikselli dönen kareler)
    for (const w of car.wheels) drawWheel(ctx, car.wheelRpx * RS, w.body.position.x * RS, w.body.position.y * RS, w.body.angle);
  }
  // Gövde resmi (en yakın komşu döndürme, ince piksel). Büyütme (artScale)
  // tekerlek altı zemin noktasından yapılır: araç büyür, tekerlekler yine yere basar.
  // Resimli araçta tekerlekler resimden kesilmiştir (getVehicleParts): gövdede
  // onların yeri şeffaftır (zemin görünür); yuvarlak tekerlekler aşağıda ayrı çizilir.
  const artS = v.artScale || 1;
  const sdef = IMAGE_SPRITE_DEFS[v.sprite];
  const parts = sdef && sdef.artWheel ? getVehicleParts(v.sprite, artS) : null;
  const bodyCanvas = parts ? parts.body : null;
  if (artS !== 1 && sdef) {
    drawSpriteRotated(ctx, v.sprite, geom.x * RS, geom.y * RS, ch.angle, {
      canvas: bodyCanvas, scale: artS,
      pivot: { x: sdef.ox, y: sdef.h },
      offset: { x: 0, y: (v.wheelDrop + v.wheelR) * PPM_F }
    });
  } else {
    drawSpriteRotated(ctx, v.sprite, geom.x * RS, geom.y * RS, ch.angle, { canvas: bodyCanvas });
  }
  // Tekerlekler: her biri ayrı gövde (fizik) — konumu süspansiyon hareketiyle
  // gövdeye göre değişir. Resimdeki tekerlek merkezi gövdeyle aynı çizim
  // dönüşümüyle bulunur; fizik tekerleğinin rest konumundan sapması (sarkma /
  // sıkışma) aynı ölçekle eklenir. Dönüş hızı görünen yarıçapa göre ölçeklenir.
  const aw = sdef && sdef.artWheel;
  if (aw && parts) {
    const SD = 3;                                        // resim yoğunluğu (1 kaynak px = 1 ince px)
    const spinK = (v.wheelR * PPM_F) / (aw.tireR * artS);
    const ca = Math.cos(ch.angle), sa = Math.sin(ch.angle);
    const gx = Math.round(geom.x * RS), gy = Math.round(geom.y * RS);
    const tx = Math.round(0 - sdef.ox * SD * artS);
    const ty = Math.round((v.wheelDrop + v.wheelR) * PPM_F - sdef.h * SD * artS);
    for (const w of car.wheels) {
      const isF = w.isFront;
      const wp = parts.wheels[isF ? 'front' : 'rear'];
      // Gövde resmindeki tekerlek merkezi (şasi yerel, ince px)
      const restX = tx + wp.cx * artS, restY = ty + wp.cy * artS;
      // Tekerleğin şasiye göre rest'ten sapması (fizik px → ince px)
      const dx = w.body.position.x - ch.position.x, dy = w.body.position.y - ch.position.y;
      const locX = dx * ca + dy * sa, locY = -dx * sa + dy * ca;
      const offX = (locX - (w.lx - comPx.x)) * RS * artS;
      const offY = (locY - (w.ly - comPx.y)) * RS * artS;
      const lx = restX + offX, ly = restY + offY;
      const wx = gx + ca * lx - sa * ly, wy = gy + sa * lx + ca * ly;
      drawArtWheel(ctx, wp, wx, wy, ch.angle + w.body.angle * spinK, 1);
      // Motosiklette çatal/salıncak kolu dönmemeli: şasiye bağlı kol göbekten
      // lastiğin dış kenarına kadar tekerleğin üstüne statik olarak çizilir.
      if (aw.cover) {
        const dir = isF ? aw.cover.f : aw.cover.r, rF = aw.tireR * artS;
        ctx.save();
        ctx.translate(Math.round(wx), Math.round(wy));
        ctx.rotate(ch.angle);
        drawPixelLine(ctx, 0, 0, dir[0] * rF, dir[1] * rF, 'ink', Math.max(2, Math.round(3.5 * artS)));
        drawPixelLine(ctx, 0, 0, dir[0] * rF, dir[1] * rF, 'steel', Math.max(1, Math.round(1.5 * artS)));
        fillCirclePx(ctx, 0, 0, Math.round(2 * artS), 'ink');
        fillCirclePx(ctx, 0, 0, Math.max(1, Math.round(1 * artS)), 'steel');
        ctx.restore();
      }
    }
  }
  // Sürücü (resmin üstünde; kafası giderken sallanır) — yalnız eski çizim stilinde
  if (!fullArt) {
    const spdM = Math.hypot(ch.velocity.x, ch.velocity.y) * 60 / PPM_G;
    const moving = clamp(spdM / 2.2, 0, 1);
    ctx.save();
    ctx.translate(Math.round(geom.x * RS), Math.round(geom.y * RS));
    ctx.rotate(ch.angle);
    ctx.imageSmoothingEnabled = false;
    drawDriver(ctx, car.id, tNow, moving);
    ctx.restore();
  }
  // Elektrikli araçta şarj kıvılcımı (duman yok): gövdenin üstünde ince mavi kıvılcımlar
  if (v.electric && run.fuel > 0 && (run.phase === 'running')) {
    if (Math.sin(tNow * 9) > 0.55) {
      const ca = Math.cos(ch.angle), sa = Math.sin(ch.angle);
      const sp = [[-0.45, -0.80], [-0.30, -0.90], [-0.58, -0.68]];
      ctx.fillStyle = P('sky');
      for (let i = 0; i < sp.length; i++) {
        if (Math.sin(tNow * 13 + i * 2.1) < 0.1) continue;
        // Kıvılcımlar da araç resmiyle birlikte zemin noktasından büyür.
        const gyS = (v.wheelDrop + v.wheelR) * PPM_G;
        const lx = sp[i][0] * PPM_G * artS, ly = gyS + (sp[i][1] * PPM_G - gyS) * artS;
        ctx.fillRect(Math.round((geom.x + ca * lx - sa * ly) * RS), Math.round((geom.y + sa * lx + ca * ly) * RS), 3, 6);
        ctx.fillStyle = P(i % 2 ? 'ice' : 'sky');
      }
    }
  }
}

/* ---------------------------------- HUD ----------------------------------- */
/** 10 bölmeli enerji/karbon çubuğu (ince piksel; çerçeve 3 px). */
function drawBarBlocks(ctx, x, y, w, h, ratio, color, patterned, dim) {
  const b = 3;
  ctx.fillStyle = P('paper'); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = P('ink'); ctx.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
  const innerW = w - 2 * b, innerH = h - 2 * b;
  const gap = 3;
  const bw = Math.max(6, Math.floor((innerW - 9 * gap) / 10));
  const x0 = x + b + Math.floor((innerW - (10 * bw + 9 * gap)) / 2);
  const filled = dim ? 0 : (ratio >= 0.999 ? 10 : Math.floor(clamp(ratio, 0, 1) * 10 + 1e-6));
  for (let i = 0; i < 10; i++) {
    const bx = x0 + i * (bw + gap);
    if (i < filled) {
      ctx.fillStyle = P(color); ctx.fillRect(bx, y + b, bw, innerH);
      ctx.fillStyle = P('paper'); ctx.fillRect(bx, y + b, bw, 1);        // üst ışık
      ctx.fillStyle = P('ink'); ctx.fillRect(bx + bw - 1, y + b + 1, 1, innerH - 1); // sağ gölge
      if (patterned) {
        ctx.fillStyle = P('ink');
        for (let k = 0; k < innerH; k += 6) ctx.fillRect(bx + (((k / 6) | 0) % 2 ? 3 : 0), y + b + k, 3, 2);
      }
    } else {
      ctx.fillStyle = P('deep'); ctx.fillRect(bx, y + b, bw, innerH);
      ctx.fillStyle = P('ink'); ctx.fillRect(bx, y + b, bw, 1);
    }
  }
}

function drawHUD(ctx, run, car, tNow) {
  const W = FW;
  const v = car.v;
  // Minimal üst şerit: kalın siyah blok ve çerçeveler yok; yarı saydam ince bant.
  ctx.save();
  ctx.globalAlpha = 0.68;
  ctx.fillStyle = P('ink');
  ctx.fillRect(0, 0, W, 68);
  ctx.restore();
  // --- Enerji / yakıt: ibreli gösterge (sayı yazılmaz) ---
  const fRatio = clamp(run.fuel / run.tank, 0, 1);
  const fLow = fRatio <= CONFIG.game.lowFuelWarn / 100;
  const blink = fLow && (Math.floor(tNow * 5) % 2 === 0);
  drawGauge(ctx, 38, 34, fRatio, {
    r: 31,
    color: fLow ? (blink ? 'brownD' : 'red') : (v.electric ? 'sky' : 'amber'),
    needle: fLow ? 'orange' : 'paper'
  });
  drawSpriteCentered(ctx, 'emjFuel', 84, 17);
  FONT.draw(ctx, STRINGS.hudEnergy, 106, 2, fLow ? 'orange' : 'paper');
  // --- Karbon ---
  drawSpriteCentered(ctx, 'emjRock', 344, 17);
  FONT.draw(ctx, STRINGS.hudCarbon, 364, 2, 'paper');
  const cRatio = run.carbonNet / Math.max(0.001, run.carbonBudgetKg);
  const cCol = cRatio < 0.5 ? 'leaf' : cRatio < 0.75 ? 'amber' : cRatio < 0.9 ? 'orange' : 'red';
  // İnce düz karbon çubuğu (bölmeli kalın çerçeve yok)
  const cbx = 482, cby = 14, cbw = 184, cbh = 9;
  ctx.fillStyle = P('ink'); ctx.fillRect(cbx, cby, cbw, cbh);
  ctx.fillStyle = P(cCol);
  ctx.fillRect(cbx, cby, Math.round(cbw * clamp(cRatio, 0, 1)), cbh);
  FONT.draw(ctx, fmt(run.carbonNet, 1) + '/' + fmt(run.carbonBudgetKg, 1) + ' kg', 678, 2, cCol === 'leaf' ? 'leafL' : 'cream');
  // --- Duraklat: çervesiz iki ince çizgi (vuru alanı GAME_HUD.pauseRect) ---
  ctx.fillStyle = P('paper');
  ctx.fillRect(1100, 20, 7, 28); ctx.fillRect(1113, 20, 7, 28);
  // --- İkinci satır ---
  FONT.draw(ctx, STRINGS.hudDistance + ' ' + fmt(Math.max(0, Math.floor(run.maxDistM)), 0) + ' m', 106, 34, 'paper');
  drawSpriteCentered(ctx, 'emjSprout', 374, 49);
  FONT.draw(ctx, STRINGS.hudLeaves + ' ' + fmt(run.leavesCollected, 0), 394, 34, 'leafL');
  if (run.turbo) FONT.draw(ctx, 'TURBO ×' + CONFIG.game.turbo.costMul, 884, 34, Math.floor(tNow * 8) % 2 === 0 ? 'orange' : 'amber', { align: 'right', shadow: 'brownD' });
  // --- Hız: ibreli gösterge (sayı yazılmaz) ---
  const spdM = Math.hypot(car.chassis.velocity.x, car.chassis.velocity.y) * 60 / PPM_G;
  const spdMax = (car.st.topSpeed || 6) * (CONFIG.game.turbo.speedMul || 1);
  const sRatio = clamp(spdM / spdMax, 0, 1);
  drawGauge(ctx, 1014, 34, sRatio, {
    r: 31,
    color: sRatio > 0.85 ? 'red' : sRatio > 0.65 ? 'orange' : 'sky',
    needle: 'orange'
  });
  FONT.draw(ctx, STRINGS.hudSpeed, 972, 20, 'fog', { align: 'right' });
}

/** İnce piksel yay şeridi: merkez (cx,cy), r0..r1 yarıçap, a0..a1 açı (radyan). */
function drawArcBand(ctx, cx, cy, r0, r1, a0, a1, color) {
  if (a1 <= a0) return;
  ctx.fillStyle = P(color);
  const steps = Math.max(6, Math.ceil((a1 - a0) * r1 * 1.2));
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps, ca = Math.cos(a), sa = Math.sin(a);
    for (let rr = r0; rr <= r1; rr += 1.5) ctx.fillRect(Math.round(cx + ca * rr), Math.round(cy + sa * rr), 2, 2);
  }
}

/** İbreli gösterge (hız/yakıt): sade 270° iz yayı, renkli dolgu ve ibre.
 *  Minimal: dış halka ve çentik yok. ratio 0..1 (sol alt = 0, sağ alt = 1).
 *  Değer sayı olarak yazılmaz. */
function drawGauge(ctx, cx, cy, ratio, o) {
  const A0 = Math.PI * 0.75, SW = Math.PI * 1.5, R = o.r;
  ratio = clamp(ratio, 0, 1);
  // iz yayı + dolgu yayı
  drawArcBand(ctx, cx, cy, R - 5, R, A0, A0 + SW, 'ink');
  if (ratio > 0.002) drawArcBand(ctx, cx, cy, R - 5, R, A0, A0 + SW * ratio, o.color);
  // ibre + küçük göbek
  const a = A0 + SW * ratio, ca = Math.cos(a), sa = Math.sin(a);
  drawPixelLine(ctx, cx, cy, cx + ca * (R - 9), cy + sa * (R - 9), o.needle, 4);
  fillCirclePx(ctx, cx, cy, 4, 'paper');
  fillCirclePx(ctx, cx, cy, 2, 'ink');
}

/** Tek pedal plakası: gölge, çerçeve, gövde, lastik kaburgalar ve üst ışık (ince piksel).
 *  o.c0 = basılmamış renkleri, o.c1 = basılmış renkleri, o.anim = 0..1 yumuşak
 *  basılma oranı (plaka aşağı kayar, renkler yumuşakça geçer). */
function drawPedalPlate(ctx, x, y, w, h, o) {
  const a = clamp(o.anim === undefined ? (o.on ? 1 : 0) : o.anim, 0, 1);
  const yy = y + Math.round(6 * a);
  const c = (k) => mixHex(o.c0[k], o.c1[k], a);
  ctx.fillStyle = P('ink'); ctx.fillRect(x + 3, yy + 6, w, h);            // gölge
  ctx.fillStyle = P(c('edge')); ctx.fillRect(x, yy, w, h);                // çerçeve
  ctx.fillStyle = P(c('body')); ctx.fillRect(x + 3, yy + 3, w - 6, h - 6); // plaka
  ctx.fillStyle = P(c('rib'));                                            // kaburgalar
  const n = Math.max(2, Math.floor((h - 18) / 12));
  for (let i = 0; i < n; i++) {
    const ry = yy + 12 + i * 12;
    if (ry + 6 <= yy + h - 6) ctx.fillRect(x + 12, ry, w - 24, 6);
  }
  ctx.fillStyle = P(mixHex(c('hi'), 'paper', Math.max(0, (a - 0.55) / 0.45))); ctx.fillRect(x + 6, yy, w - 12, 3); // üst kenar
  ctx.fillStyle = P(mixHex(c('rib'), c('hi'), a)); ctx.fillRect(x + 3, yy + 3, 3, h - 6); // sol kenar
  const barW = Math.round(6 * a);
  if (barW > 0) { ctx.fillStyle = P(c('hi')); ctx.fillRect(x + 3, yy + 3, barW, h - 6); }
}

/** Pedallar: sol pedal FREN (geniş plaka), sağ pedal GAZ (uzun dar plaka).
 *  Basılıyken plaka hafif bir geçişle 6 px aşağı iner ve parlar. */
function drawPedals(ctx, run) {
  const gi = Game.input;
  const gasOn = !!gi.gas || !!gi.turbo, brakeOn = !!gi.brake, turboOn = !!gi.turbo;
  const aB = uiPedalAnim('brake', brakeOn), aG = uiPedalAnim('gas', gasOn), aT = uiPedalAnim('turbo', turboOn);
  // Sol: FREN pedalı — taban ayağı + plaka
  ctx.fillStyle = P('ink'); ctx.fillRect(75, 618, 42, 36);
  ctx.fillStyle = P('steel'); ctx.fillRect(81, 618, 30, 36);
  ctx.fillStyle = P('slate'); ctx.fillRect(81, 618, 30, 6);
  drawPedalPlate(ctx, 42, 555, 150, 66, {
    anim: aB,
    c0: { body: 'slate', edge: 'ink', rib: 'fog', hi: 'steel' },
    c1: { body: 'sky', edge: 'ink', rib: 'deep', hi: 'ice' }
  });
  FONT.draw(ctx, STRINGS.pedalBrake, 210, 579, mixHex('ice', 'sky', aB), { shadow: 'ink' });
  // Sağ: GAZ pedalı — taban ayağı + plaka
  ctx.fillStyle = P('ink'); ctx.fillRect(1065, 624, 42, 30);
  ctx.fillStyle = P('steel'); ctx.fillRect(1071, 624, 30, 30);
  ctx.fillStyle = P('slate'); ctx.fillRect(1071, 624, 30, 6);
  drawPedalPlate(ctx, 1032, 525, 66, 102, {
    anim: aG,
    c0: { body: 'deep', edge: 'ink', rib: 'amber', hi: 'steel' },
    c1: { body: 'amber', edge: 'ink', rib: 'brown', hi: 'cream' }
  });
  FONT.draw(ctx, STRINGS.pedalGas, 1014, 579, mixHex('cream', 'amber', aG), { shadow: 'ink', align: 'right' });
  // Orta: TURBO düğmesi (BOŞLUK tuşu da aynı işi yapar). Basılıyken turuncu parlar.
  const tr = GAME_HUD.turboRect;
  const tx = tr.x * RS, ty = tr.y * RS, tw = tr.w * RS, th = tr.h * RS;
  drawPedalPlate(ctx, tx, ty, tw, th, {
    anim: aT,
    c0: { body: 'deep', edge: 'ink', rib: 'slate', hi: 'steel' },
    c1: { body: 'orange', edge: 'ink', rib: 'amber', hi: 'cream' }
  });
  FONT.draw(ctx, STRINGS.pedalTurbo, tx + tw / 2, ty + 18, mixHex('amber', 'paper', aT), { align: 'center', shadow: 'ink' });
}

function drawTutorial(ctx, run) {
  if (!run || run.phase !== 'running' || run.time > CONFIG.game.introTutorialSec) return;
  const text = STRINGS.tutorial;
  const w = FONT.width(text) + 42;
  const x = Math.round((FW - w) / 2), y = 489;
  ctx.fillStyle = P('ink'); ctx.fillRect(x, y, w, 45);
  ctx.fillStyle = P('amber');
  ctx.fillRect(x, y, w, 3); ctx.fillRect(x, y + 42, w, 3); ctx.fillRect(x, y, 3, 45); ctx.fillRect(x + w - 3, y, 3, 45);
  FONT.draw(ctx, text, x + 21, y + 9, 'cream');
}

/** Sıkışma uyarısı: 3 saniye aynı yerde kalınca çıkan, tıklanabilir "KURTAR (E)" düğmesi. */
function drawStuckPrompt(ctx, run, tNow) {
  if (!run || run.phase !== 'running' || !run.stuckPrompt) return;
  const label = STRINGS.stuckPrompt;
  const w = FONT.width(label) + 84;
  const x = Math.round((FW - w) / 2), y = 324;
  const pulse = Math.floor(tNow * 2) % 2 === 0;
  // Koyu arka panel + yanıp sönen çerçeve
  ctx.fillStyle = P('ink'); ctx.fillRect(x - 12, y - 12, w + 24, 78);
  ctx.fillStyle = P(pulse ? 'amber' : 'orange');
  ctx.fillRect(x - 12, y - 12, w + 24, 3); ctx.fillRect(x - 12, y + 63, w + 24, 3);
  ctx.fillRect(x - 12, y - 12, 3, 78); ctx.fillRect(x + w + 9, y - 12, 3, 78);
  drawButton(ctx, { x, y: y + 3, w, h: 48, label, id: 'game.rescue', style: pulse ? 'amber' : 'normal' });
}

/** Başlangıç geri sayımı: ekran hafifçe kararır, 3 → 2 → 1 → BAŞLA yazısı
 *  yumuşak bir açılma/hareketle görünür. Süre bitince oyun başlar. */
function drawCountdown(ctx, run, tNow) {
  const total = CONFIG.game.countdownSec;
  const el = clamp(total - run.countdown, 0, total);
  let dark;
  if (el < 0.25) dark = 0.46 * (el / 0.25);
  else if (el < 3.0) dark = 0.46;
  else dark = 0.46 * Math.max(0, 1 - (el - 3.0) / Math.max(0.01, total - 3.0));
  ctx.fillStyle = 'rgba(13,19,33,' + dark.toFixed(3) + ')';
  ctx.fillRect(0, 0, FW, FH);
  if (dark <= 0.01) return;
  const isGo = el >= 3.0;
  const seg = isGo ? (el - 3.0) : (el - Math.floor(el));
  const label = isGo ? STRINGS.menuStart : String(Math.max(1, 3 - Math.floor(el)));
  const scale = isGo ? 4 : 5;
  const ease = 1 - Math.exp(-seg * 10);
  const alpha = clamp(seg / 0.13, 0, 1) * (isGo ? clamp((total - el) / 0.20, 0.15, 1) : 1);
  ctx.globalAlpha = alpha;
  const y = Math.round((FH - 32 * scale) / 2 - 10 * ease);
  FONT.drawBold(ctx, label, FW / 2, y, isGo ? 'leafL' : 'cream', { scale, align: 'center', shadow: 'ink' });
  ctx.globalAlpha = 1;
}

function drawEndingBanner(ctx, run) {
  if (!run || run.phase !== 'ending') return;
  const map = { crash: STRINGS.endingCrash, flip: STRINGS.endingFlip, fuel: STRINGS.endingFuel, carbon: STRINGS.endingCarbon, finish: STRINGS.endingFinish };
  const text = map[run.endReason] || '';
  const col = run.endReason === 'finish' ? 'leaf' : run.endReason === 'crash' || run.endReason === 'flip' ? 'orange' : run.endReason === 'carbon' ? 'red' : 'amber';
  const w = FONT.width(text, 2) + 84;
  const x = Math.round((FW - w) / 2), y = 276;
  ctx.fillStyle = P('ink'); ctx.fillRect(x, y, w, 78);
  ctx.fillStyle = P(col); ctx.fillRect(x, y, w, 6); ctx.fillRect(x, y + 72, w, 6); ctx.fillRect(x, y, 6, 78); ctx.fillRect(x + w - 6, y, 6, 78);
  FONT.drawBold(ctx, text, FW / 2, y + 15, col, { scale: 2, align: 'center', shadow: 'brownD' });
}

/* ------------------------------ Dünya render ------------------------------ */
function renderGame(ctx, tNow) {
  const run = Game.run, car = Game.car;
  if (!run || !car) return;
  const cam = Game.cam, camX = cam.x, camY = cam.y;
  const W = FW, H = FH;
  const ratio = run.carbonNet / Math.max(0.001, run.carbonBudgetKg);
  const terrKey = Terrain.terrainKeyAt(camX / PPM_G);
  drawSky(ctx, camX, camY, terrKey, ratio, tNow);

  const shakeX = cam.shake > 0.15 ? Math.round((Math.random() * 2 - 1) * cam.shake * RS) : 0;
  const shakeY = cam.shake > 0.15 ? Math.round((Math.random() * 2 - 1) * cam.shake * 0.7 * RS) : 0;
  const ox = Math.round(W / 2 - camX * RS) + shakeX;
  const oy = Math.round(H * CONFIG.camera.screenY - camY * RS) + shakeY;
  const vx0 = camX - W / 2 - 6, vx1 = camX + W / 2 + 6;   // dünya (mantıksal px) görünür aralık

  ctx.save();
  ctx.translate(ox, oy);
  drawGround(ctx, camX, camY, ox, oy);

  // Dekorlar (yolun uzak kenarında, arka planda)
  // DİKKAT: dünya x'i ince pikseldir = metre × PPM_F (16 × 3 = 48).
  for (const d of Terrain.decos) {
    const dx = d.xM * PPM_F;
    if (dx < (vx0 - 90) * RS || dx > (vx1 + 90) * RS) continue;
    drawDeco(ctx, d, dx, (Terrain.surfaceY(d.xM) - 10 + 1) * RS);
  }

  // Bitiş kapısı (yolun uzak kenarında)
  {
    const fx = CONFIG.trackLengthM * PPM_F;
    if (fx > (vx0 - 120) * RS && fx < (vx1 + 120) * RS) {
      const fy = (Terrain.surfaceY(CONFIG.trackLengthM) - 10 + 1) * RS;
      ctx.fillStyle = P('ink'); ctx.fillRect(fx - 72, fy - 198, 9, 198); ctx.fillRect(fx + 66, fy - 198, 9, 198);
      ctx.fillStyle = P('slate'); ctx.fillRect(fx - 69, fy - 198, 3, 198); ctx.fillRect(fx + 69, fy - 198, 3, 198);
      for (let i = 0; i < 17; i++) { ctx.fillStyle = P(i % 2 === 0 ? 'paper' : 'ink'); ctx.fillRect(fx - 66 + i * 8, fy - 198, 8, 12); }
      ctx.fillStyle = P('ink'); ctx.fillRect(fx - 66, fy - 180, 144, 48);
      ctx.fillStyle = P('amber'); ctx.fillRect(fx - 66, fy - 180, 144, 3); ctx.fillRect(fx - 66, fy - 135, 144, 3);
      FONT.draw(ctx, STRINGS.finishBanner, fx + 6, fy - 174, 'amber', { align: 'center' });
      for (let i = 0; i < 17; i++) { ctx.fillStyle = P(i % 2 === 0 ? 'paper' : 'ink'); ctx.fillRect(fx - 60 + i * 8, fy - 3, 8, 9); }
    }
  }

  // Toplanabilirler
  for (const f of Terrain.fuels) {
    if (f.got) continue;
    if (f.x < vx0 || f.x > vx1) continue;
    const bob = Math.round(Math.sin(tNow * 3 + f.bob) * 4.5);
    const py = Math.round((f.y - 6) * RS + bob);
    ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(f.x * RS) - 21, py + 31, 42, 3);
    // Benzin/şarj noktası: HUD'daki ⛽ ikonunun aynısı (piksel benzin pompası)
    drawSprite(ctx, 'emjFuel', Math.round(f.x * RS) - 15, py);
    // Parlama ipucu (okunabilirlik)
    if (Math.sin(tNow * 5 + f.bob) > 0.7) { ctx.fillStyle = P('paper'); ctx.fillRect(Math.round(f.x * RS) + 15, py - 6, 3, 3); }
  }
  for (const l of Terrain.leaves) {
    if (l.got) continue;
    if (l.x < vx0 || l.x > vx1) continue;
    const bob = Math.round(Math.sin(tNow * 4 + l.phase) * 3.6);
    // Yol yaprağı: resimli üç yapraklı ikon (leafPickup), merkezi yaprak noktasında
    drawSpriteCentered(ctx, 'leafPickup', Math.round(l.x * RS), Math.round(l.y * RS) + bob);
  }

  drawVehicleShadow(ctx, car);
  drawVehicleWorld(ctx, car, run, tNow);

  // Parçacıklar (ince piksel)
  for (const p of Game.particles) {
    const a = clamp(p.life / p.maxLife * 1.7, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = P(p.color);
    const sz = Math.max(1, Math.round(p.size * RS));
    ctx.fillRect(Math.round(p.x * RS), Math.round(p.y * RS), sz, sz);
  }
  ctx.globalAlpha = 1;

  // Uçan yazılar
  for (const p of Game.popups) {
    const a = clamp(p.life / p.maxLife * 2.2, 0, 1);
    ctx.globalAlpha = a;
    FONT.draw(ctx, p.text, Math.round(p.x * RS), Math.round(p.y * RS), p.color, { align: 'center', scale: p.scale, shadow: 'ink' });
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Ekran efektleri ve HUD
  const lowFuel = run.fuel <= CONFIG.game.lowFuelWarn;
  if (lowFuel && run.phase === 'running' && Math.floor(tNow * 4) % 2 === 0) {
    ctx.fillStyle = P('maroon'); ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, 15, H); ctx.fillRect(W - 15, 0, 15, H);
    ctx.globalAlpha = 1;
  }
  drawHUD(ctx, run, car, tNow);
  if (run.phase !== 'ending') drawPedals(ctx, run);
  drawTutorial(ctx, run);
  drawStuckPrompt(ctx, run, tNow);
  drawEndingBanner(ctx, run);
  if (run.phase === 'countdown') drawCountdown(ctx, run, tNow);
}
