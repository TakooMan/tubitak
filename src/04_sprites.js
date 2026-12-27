/* ============================================================================
 * 04 — SPRITES
 * ARAÇLAR: kodla çizilmez; assets/ klasöründeki PNG resimlerinden yüklenir
 *   (filiz.png, cekirge.png, katir.png, ayca.png). Resmi değiştirmek için o
 *   dosyayı değiştirip yeniden derlemek yeterlidir (node build.mjs).
 * DİĞER SİMGELER (yaprak, bidon, HUD ikonları): kodla üretilir. Satırlar RLE
 *   ("10. 12k 12.") yazılır: sayı = tekrar, sonraki karakter = renk.
 *   Renk harfleri SPRITE_CHARS'ta PALETTE anahtarlarına eşlenir. '.' saydamdır.
 * ========================================================================== */

/* Araç resimlerinin adresleri. build.mjs bu bloğu assets/*.png dosyalarından
 * üretir: tek dosyalı HTML'de resimler data URL olarak gömülüdür, web/
 * sürümünde ise assets/ klasöründen göreli yolla yüklenir. */
/* __ASSETS_START__ */
const SPRITE_IMAGES = { filiz: 'assets/filiz.png', cekirge: 'assets/cekirge.png', katir: 'assets/katir.png', ayca: 'assets/ayca.png', leaf: 'assets/leaf.png' };
/* __ASSETS_END__ */

/* Resimle yüklenen araç sprite'ları:
 * w, h = mantıksal oyun pikseli cinsinden çizim boyutu (PNG bu boyutun
 *          renderScale katına ölçeklenir; PNG zaten o boyuttaysa 1:1 çizilir),
 *          ox, oy = şasi (geom) merkezine göre sol-üst köşe kayması (mantıksal
 *          birim; drawSpriteCentered / drawSpriteRotated kullanır).
 * Resimler kullanıcının verdiği piksel resimlerinden
 * tools/make_vehicle_assets_images.cjs ile üretilir (assets/src/*.png):
 *   filiz = Scania çekici, cekirge = motosiklet (sürücüsüyle),
 *   katir = Tofaş Kartal, ayca = Togg T10F.
 * full: resimde tekerlekler (ve motosiklette sürücü) hazır olduğu için oyun
 *   ayrıca tekerlek, süspansiyon çubuğu ve sürücü çizmez; resim olduğu gibi
 *   görünür. Dingil açıklığı ve tekerlek altı CONFIG.vehicles ile hizalıdır.
 * artWheel: resimdeki sabit tekerlekler gövdeden daire olarak kesilir; kesilen
 *   yer ŞEFFAF bırakılır (arkadan zemin görünür, koyu yuva yoktur). Tekerlekler
 *   oyun içinde/önizlemede prosedürel, tam yuvarlak piksel tekerlek olarak
 *   (lastik + jant + göbek, 24 kare) ayrıca çizilir ve süspansiyonla hareket eder.
 *   cxR/cxF/cy = tekerlek merkezi (resim ince pikseli; 1 kaynak px = 1 ince px),
 *   rimR = jant yarıçapı, tireR = lastik dış yarıçapı (görsel yarıçap ve dönüş
 *   hızı ölçeği). cover: motosiklette tekerlek üstüne şasiye sabit çizilen
 *   çatal/salıncak kolunun yönü (birim vektör); tekerlekle dönmez. */
const IMAGE_SPRITE_DEFS = {
  filiz:   { w: 44.33, h: 29.33, ox: 19.67, oy: 13.33,  asset: 'filiz',   full: true,
             artWheel: { cxR: 17.8, cxF: 100.3, cy: 75.3, rimR: 6.2, tireR: 12.5 } },
  cekirge: { w: 26,    h: 21.67, ox: 12.67, oy: 9,      asset: 'cekirge', full: true,
             artWheel: { cxR: 12.3, cxF: 65.0, cy: 53.0, rimR: 8.0, tireR: 11.5, cover: { r: [0.97, -0.25], f: [-0.5, -0.86] } } },
  katir:   { w: 43.67, h: 16,    ox: 23.33, oy: 1.67,  asset: 'katir',   full: true,
             artWheel: { cxR: 31.5, cxF: 108.0, cy: 38.4, rimR: 6.0, tireR: 9.6 } },
  ayca:    { w: 44.67, h: 15,    ox: 23.67, oy: -2.33, asset: 'ayca',    full: true,
             artWheel: { cxR: 29.3, cxF: 112.5, cy: 33.8, rimR: 7.8, tireR: 11.0 } },
  /* Yol üzerindeki yaprak ikonu (assets/leaf.png): üç yapraklı, saplı yeşil
   * yaprak. 36×42 kaynak pikseli = 12×14 mantıksal birim × renderScale 3. */
  leafPickup: { w: 12, h: 14, ox: 6, oy: 7, asset: 'leaf', full: false }
};

const SPRITES = {

  /* ---- TOPLANABİLİR NESNELER ---- */
  leaf: {
    w: 7, h: 7, ox: 3, oy: 3, rows: [
      '4. 1l 2.', '3. 1l 1L 1l 1.', '2. 1l 2L 2l', '1. 1l 2L 2l 1.',
      '1. 1l 1L 2l 1F 1.', '1l 1G 2l 1F 2.', '1b 6.'
    ]
  },
  fuelcan: {
    w: 10, h: 12, ox: 5, oy: 6, rows: [
      '3. 3k 4.', '2. 1k 3a 1k 3.', '2. 1k 3. 1k 3.', '1. 8k 1.',
      '1. 1k 6r 1k 1.', '1. 1k 1r 4m 1r 1k 1.', '1. 1k 2r 2w 2r 1k 1.',
      '1. 1k 2r 1w 3r 1k 1.', '1. 1k 2r 2w 2r 1k 1.', '1. 1k 1r 4m 1r 1k 1.',
      '1. 1k 6r 1k 1.', '1. 8k 1.'
    ]
  },
  charger: {
    w: 12, h: 15, ox: 6, oy: 8, rows: [
      '3. 6k 3.', '3. 1k 2G 2G 1k 3.', '3. 1k 1w 2a 1w 1k 3.', '3. 1k 2a 2w 1k 3.',
      '3. 1k 1w 2a 1w 1k 3.', '3. 1k 4G 1k 3.', '3. 1k 4i 1k 3.', '4. 1k 2G 1k 4.',
      '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.',
      '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.', '2. 1k 6s 1k 2.'
    ]
  },

  /* ---- HUD İKONLARI ---- */
  drop: {
    w: 6, h: 8, ox: 3, oy: 4, rows: [
      '2. 2k 2.', '1. 1k 2r 1k 1.', '1k 4r 1k', '1k 1r 2a 1r 1k',
      '1k 4r 1k', '1k 4r 1k', '1. 1k 2r 1k 1.', '2. 2k 2.'
    ]
  },
  bolt: {
    w: 6, h: 9, ox: 3, oy: 4, rows: [
      '3. 1a 2.', '2. 2a 2.', '1. 3a 2.', '5a 1.', '2. 2a 2.',
      '2. 1a 3.', '1. 2a 3.', '1. 1a 4.', '6.'
    ]
  },
  cicon: {
    w: 8, h: 6, ox: 4, oy: 3, rows: [
      '2. 4g 2.', '1. 1g 4f 1g 1.', '1g 6f 1g', '1g 6f 1g', '1. 1g 4f 1g 1.', '2. 4g 2.'
    ]
  },
  /* HUD emojileri (piksel çizim): ⛽ benzin pompası, 🌱 filiz, 🪨 kaya. */
  emjFuel: {
    w: 10, h: 11, ox: 5, oy: 6, rows: [
      '3. 4k 3.', '2. 1k 4r 1k 2.', '2. 1k 4r 1k 1g 1.',
      '2. 1k 1w 2w 1r 1k 1g 1.', '2. 1k 1w 2w 1r 1k 1g 1.', '2. 1k 1w 2w 1r 1k 1g 1.',
      '2. 1k 4r 1k 1g 1.', '2. 1k 4r 2k 1.', '2. 1k 1c 3r 1k 2.',
      '2. 1k 4r 1k 2.', '1. 2k 4s 2k 1.'
    ]
  },
  emjSprout: {
    w: 10, h: 10, ox: 5, oy: 5, rows: [
      '2. 2L 2. 2l 2.', '1. 2L 1l 2. 1l 2l 1.', '1. 1L 1l 1G 2. 1G 1l 1l 1.',
      '2. 1L 1G 2. 1G 1l 2.', '3. 1G 2l 1G 3.', '4. 2l 4.', '4. 2G 4.',
      '2. 1t 1b 2G 1b 1t 2.', '1. 3t 2b 3t 1.', '2. 6b 2.'
    ]
  },
  emjRock: {
    w: 10, h: 9, ox: 5, oy: 4, rows: [
      '3. 4f 3.', '2. 1f 3g 2f 2.', '1. 1f 2w 2g 2f 1g 1.',
      '1. 1f 1w 3g 2f 1g 1.', '1. 1f 4g 2f 1g 1.', '1. 1f 4g 1f 2g 1.',
      '1. 1s 4g 1f 2s 1.', '1. 1s 5g 2s 1.', '2. 6s 2.'
    ]
  }
};

/* Bulut şablonları (renkleri çizim sırasında gökyüzü paletine göre atanır). */
const CLOUD_TEMPLATES = [
  [
    '8. 5w 15.', '5. 10w 13.', '3. 15w 10.', '2. 20w 6.', '1. 24w 3.',
    '1. 12w 10g 3w 2.', '2. 22g 4.', '5. 15g 8.', '9. 8g 11.'
  ],
  [
    '10. 5w 13.', '7. 9w 12.', '5. 14w 9.', '5. 17w 6.', '10w 8g 6w 4.',
    '25g 3.', '7. 16g 5.'
  ]
];

function expandRLE(str, w) {
  const out = [];
  const re = /(\d+)([\s\S])/g;
  let m;
  while ((m = re.exec(str))) {
    const n = parseInt(m[1], 10);
    for (let i = 0; i < n; i++) out.push(m[2]);
  }
  if (out.length !== w) {
    console.error(`[sprite] satır genişliği hatalı: ${out.length} ≠ ${w}: "${str}"`);
    while (out.length < w) out.push('.');
    if (out.length > w) out.length = w;
  }
  return out.join('');
}

/** RLE satırlarını piksel ızgarasına çevirir (dışa/renk değişimli çizim için). */
function buildPixelMap(def) {
  const grid = def.rows.map((r) => expandRLE(r, def.w));
  if (grid.length !== def.h) console.error(`[sprite] satır sayısı hatalı: ${grid.length} ≠ ${def.h}`);
  return grid;
}

const SPRITE_CACHE = {};
const WHEEL_CACHE = {};
const CLOUD_CACHE = {};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return c;
}

/** Piksel ızgarasını (renk adı veya null) Scale3x (EPX) ile 3× ince piksele
 * genişletip tuvale çizer. Kenarlar ve çaprazlar 3 kat ince pikselle çizilir. */
function scale3xToCanvas(cells, w, h, colorOf) {
  const D = 3;                                  // ince piksel çarpanı
  const c = makeCanvas(w * D, h * D);
  const x = c.getContext('2d');
  const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= w || cy >= h) ? null : cells[cy][cx];
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const E = at(px, py);
      if (E === null) continue;
      const B = at(px, py - 1), H = at(px, py + 1), Dl = at(px - 1, py), F = at(px + 1, py);
      const A = at(px - 1, py - 1), C = at(px + 1, py - 1), G = at(px - 1, py + 1), I = at(px + 1, py + 1);
      let e0 = E, e1 = E, e2 = E, e3 = E, e5 = E, e6 = E, e7 = E, e8 = E;
      if (B !== H && Dl !== F) {
        e0 = Dl === B ? Dl : E;
        e1 = ((Dl === B && E !== C) || (B === F && E !== A)) ? B : E;
        e2 = B === F ? F : E;
        e3 = ((Dl === B && E !== G) || (Dl === H && E !== A)) ? Dl : E;
        e5 = ((B === F && E !== I) || (H === F && E !== C)) ? F : E;
        e6 = Dl === H ? Dl : E;
        e7 = ((Dl === H && E !== I) || (H === F && E !== G)) ? H : E;
        e8 = H === F ? F : E;
      }
      const bx = px * D, by = py * D;
      const put = (dx, dy, col) => {
        if (col === null) return;
        x.fillStyle = P(colorOf(col));
        x.fillRect(bx + dx, by + dy, 1, 1);
      };
      put(0, 0, e0); put(1, 0, e1); put(2, 0, e2);
      put(0, 1, e3); put(1, 1, E); put(2, 1, e5);
      put(0, 2, e6); put(1, 2, e7); put(2, 2, e8);
    }
  }
  return c;
}

/** Piksel ızgarasını tuvale çizer. colorMap: {harf: PALETTE anahtarı/hex} (isteğe bağlı). */
function rasterizeGrid(grid, w, h, colorMap) {
  const cells = grid.map((row) => Array.from(row, (ch) => {
    if (!ch || ch === '.') return null;
    if (colorMap && colorMap[ch]) return colorMap[ch];
    return SPRITE_CHARS[ch] || null;
  }));
  return scale3xToCanvas(cells, w, h, (c) => c);
}

function getSprite(name) {
  if (SPRITE_CACHE[name]) return SPRITE_CACHE[name];
  const def = SPRITES[name];
  const grid = buildPixelMap(def);
  const canvas = rasterizeGrid(grid, def.w, def.h);
  SPRITE_CACHE[name] = { def, grid, canvas, density: CONFIG.renderScale };
  return SPRITE_CACHE[name];
}

/** Araç resimlerini (assets/) yükler ve SPRITE_CACHE'ye sprite olarak koyar.
 *  Dönen Promise tüm resimler hazır olunca (ya da hata alınca) tamamlanır.
 *  Eksik/bozuk resimde oyun çökmesin diye yerine boş bir kutu konur. */
function loadSpriteImages() {
  const names = Object.keys(IMAGE_SPRITE_DEFS);
  return Promise.all(names.map((name) => new Promise((resolve) => {
    const def = IMAGE_SPRITE_DEFS[name];
    const src = SPRITE_IMAGES[def.asset];
    // Resim sprite'ları tuvalin piksel yoğunluğunda (renderScale ×) saklanır:
    // örn. 32×32 oyun pikseli → 96×96 gerçek piksel. Böylece yüksek çözünürlüklü
    // resimler (ör. 96×96 PNG) 1:1 keskin görünür, dönüşler daha düzgün olur.
    const D = CONFIG.renderScale;
    const fw = Math.max(1, Math.round(def.w * D)), fh = Math.max(1, Math.round(def.h * D));
    const fallback = () => {
      console.error('[assets] resim yüklenemedi:', name, '(assets/' + def.asset + '.png)');
      const canvas = makeCanvas(fw, fh);
      const x = canvas.getContext('2d');
      x.fillStyle = P('red'); x.fillRect(0, 0, fw, fh);
      x.fillStyle = P('ink'); x.fillRect(0, 0, fw, 2); x.fillRect(0, fh - 2, fw, 2);
      x.fillRect(0, 0, 2, fh); x.fillRect(fw - 2, 0, 2, fh);
      SPRITE_CACHE[name] = { def, grid: null, canvas, density: D };
      resolve();
    };
    const img = new Image();
    img.onload = () => {
      // Resmi oyun pikseli boyutunun renderScale katına keskin (yumuşatmasız) indir.
      const canvas = makeCanvas(fw, fh);
      const x = canvas.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.drawImage(img, 0, 0, fw, fh);
      SPRITE_CACHE[name] = { def, grid: null, canvas, density: D, image: img };
      resolve();
    };
    img.onerror = fallback;
    img.src = src;
  })));
}

/** 12 kareli, ince pikselli tekerlek (merkez etrafında ışın ve diş deseni döner).
 *  radiusPx İNCE piksel cinsinden yarıçaptır; kareler 1:1 ince pikselle üretilir. */
function getWheelFrames(radiusPx) {
  const D = CONFIG.renderScale;                  // ince ayrıntı birimi (3)
  const key = radiusPx.toFixed(2);
  if (WHEEL_CACHE[key]) return WHEEL_CACHE[key];
  const size = 2 * Math.ceil(radiusPx) + 2 * D;  // ince kare boyutu (kenarda 1 mantıksal pay)
  const c = size / 2;
  const rp = radiusPx;                           // ince piksel yarıçap
  const frames = [];
  const N = 12;
  const hubR = clamp(rp * 0.30, 1.2 * D, 2.4 * D);
  const spokeTol = 0.34;
  for (let f = 0; f < N; f++) {
    const rot = (f / N) * TAU;
    const cv = makeCanvas(size, size);
    const x = cv.getContext('2d');
    // Halka kalınlıkları ince piksel: dış kontur, lastik deseni, jant, göbek
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const dx = px + 0.5 - c, dy = py + 0.5 - c;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > rp) continue;
        const ang = Math.atan2(dy, dx);
        let color = null;
        const nearSpoke = (off, tol) => {
          for (let k = 0; k < 4; k++) if (Math.abs(normAngle(ang - (rot + off + k * Math.PI / 2))) < tol) return true;
          return false;
        };
        const rimR = rp - 5.6 * D;                // jantın dış kenarı (ince piksel)
        const t0 = Math.max(2, Math.round(0.9 * D));
        if (d > rp - t0) color = 'ink';                                  // dış kontur
        else if (d > rimR + 2 * D) color = nearSpoke(Math.PI / 4, 0.32) ? 'ink' : 'slate'; // lastik + desen
        else if (d > rimR) color = 'ink';                                // jant-kontur boşluğu
        else if (d <= hubR) color = 'amber';                             // göbek
        else if (d <= hubR + D) color = 'ink';                           // göbek çerçevesi
        else color = nearSpoke(0, spokeTol) ? 'fog' : 'steel';            // jant kolları
        if (color) { x.fillStyle = P(color); x.fillRect(px, py, 1, 1); }
      }
    }
    frames.push(cv);
  }
  WHEEL_CACHE[key] = { frames, size, radiusPx, density: D };
  return WHEEL_CACHE[key];
}

/** Bulut tuvalleri: 28×9 kaynak şablon → Scale3x → 84×27 ince piksel. */
function getCloudCanvas(type, mainColor, shadeColor) {
  const key = type + '|' + mainColor + '|' + shadeColor;
  if (CLOUD_CACHE[key]) return CLOUD_CACHE[key];
  const tpl = CLOUD_TEMPLATES[type % CLOUD_TEMPLATES.length];
  const w = 28;
  const grid = tpl.map((r) => expandRLE(r, w));
  const cells = grid.map((row) => Array.from(row, (ch) => ch === '.' ? null : (ch === 'g' ? shadeColor : mainColor)));
  const cv = scale3xToCanvas(cells, w, grid.length, (c) => c);
  CLOUD_CACHE[key] = cv;
  return cv;
}

/** Sprite'ı (x,y) sol-üst köşesine piksel hizalı çizer. Koordinatlar İNCE pikseldir;
 *  sprite tuvali zaten ince piksel (w×h×renderScale) olduğundan 1:1 çizilir. */
function drawSprite(ctx, name, x, y, opts = {}) {
  const sp = getSprite(name);
  const D = sp.density || 1;
  const s = opts.scale || 1;
  const px = Math.round(x), py = Math.round(y);
  const cv = opts.canvas || sp.canvas;
  ctx.imageSmoothingEnabled = false;
  if (s === 1) ctx.drawImage(cv, px, py);
  else ctx.drawImage(cv, px, py, Math.round(sp.def.w * D * s), Math.round(sp.def.h * D * s));
}

/** Sprite'ı (cx,cy) merkezine göre çizer (ince piksel). */
function drawSpriteCentered(ctx, name, cx, cy, opts = {}) {
  const sp = getSprite(name);
  const D = sp.density || 1;
  const s = opts.scale || 1;
  drawSprite(ctx, name, cx - Math.round(sp.def.ox * D * s) + (opts.dx || 0), cy - Math.round(sp.def.oy * D * s) + (opts.dy || 0), opts);
}

/** Sprite'ı (cx,cy) etrafında döndürerek çizer. En yakın komşu → keskin piksel.
 *  opts.pivot: resim içinde sabit kalacak nokta (mantıksal birim, sol-üstten);
 *  opts.offset: bu noktanın (cx,cy)'ye göre ince piksel kayması. Verilmezse
 *  eski davranış: pivot = sprite'ın (ox, oy) noktası, offset = 0. */
function drawSpriteRotated(ctx, name, cx, cy, angle, opts = {}) {
  const sp = getSprite(name);
  const D = sp.density || 1;
  const s = opts.scale || 1;
  const dw = Math.round(sp.def.w * D * s), dh = Math.round(sp.def.h * D * s);
  let tx = -Math.round(sp.def.ox * D * s), ty = -Math.round(sp.def.oy * D * s);
  if (opts.pivot) {
    const off = opts.offset || { x: 0, y: 0 };
    tx = Math.round(off.x - opts.pivot.x * D * s);
    ty = Math.round(off.y - opts.pivot.y * D * s);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.rotate(angle);
  ctx.drawImage(opts.canvas || sp.canvas, tx, ty, dw, dh);
  ctx.restore();
}

/* Tam yuvarlak, prosedürel piksel tekerlek kareleri (lastik + jant + göbek).
 * radiusPx, rimPx: İNCE piksel cinsinden lastik dış ve jant yarıçapı. 24 kare:
 * her karede kollar ve diş deseni döner; daire her açıda tam yuvarlak kalır. */
const ROUND_WHEEL_CACHE = {};
function getRoundWheelFrames(radiusPx, rimPx) {
  const key = radiusPx.toFixed(2) + '|' + rimPx.toFixed(2);
  if (ROUND_WHEEL_CACHE[key]) return ROUND_WHEEL_CACHE[key];
  const Ro = radiusPx - 0.5;                     // lastiğin en dış piksel yarıçapı
  const Rr = clamp(rimPx, 1.5, Ro - 1.2);        // jant dış yarıçapı
  const S = 2 * Math.ceil(Ro) + 2;               // çift boy → merkez tam ortada
  const c = S / 2;
  const N = 24;
  const kalinlik = Math.max(1.1, Ro - Rr);       // lastik kalınlığı
  const hubR = Math.max(1.3, Rr * 0.26);
  const disAralik = TAU / 10;                    // 10 diş bloğu
  const frames = [];
  for (let f = 0; f < N; f++) {
    const rot = (f / N) * TAU;
    const cv = makeCanvas(S, S), x = cv.getContext('2d');
    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        const dx = px + 0.5 - c, dy = py + 0.5 - c;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > Ro) continue;
        const ang = Math.atan2(dy, dx);
        const isik = Math.cos(ang + 2.3) > 0.15;   // sol üstten ışık
        let color = null;
        if (d > Rr + 0.9) {
          // Lastik: dış kontur, diş deseni, yanak halkası
          if (d > Ro - 1.3) color = 'ink';
          else if (kalinlik > 4.2 && d > Rr + 0.9 + kalinlik * 0.5) {
            const rel = ((ang - rot) % disAralik + disAralik) % disAralik;
            color = rel < disAralik * 0.34 ? (isik ? 'steel' : 'slate') : 'ink';
          } else if (d < Rr + 2.2) color = isik ? 'slate' : 'ink';
          else color = 'ink';
        } else if (d > Rr) color = 'ink';            // jant–lastik boşluğu
        else if (d <= hubR) color = 'amber';         // göbek
        else if (d <= hubR + Math.max(1, Rr * 0.12)) color = 'ink';
        else if (d > Rr - 1.3) color = isik ? 'fog' : 'steel';   // jant ağzı
        else {
          // 5 kollu jant: kollar fog/steel, araları koyu
          const rel = ang - rot;
          let kol = false, parlak = false;
          for (let k = 0; k < 5; k++) {
            const da = normAngle(rel - k * TAU / 5) * d;
            if (Math.abs(da) < 0.75 + d * 0.06) { kol = true; if (Math.abs(da) < 0.4) parlak = true; break; }
          }
          color = kol ? (parlak ? 'fog' : 'steel') : 'ink';
        }
        if (color) { x.fillStyle = P(color); x.fillRect(px, py, 1, 1); }
      }
    }
    frames.push(cv);
  }
  const out = { frames, size: S, radiusPx };
  ROUND_WHEEL_CACHE[key] = out;
  return out;
}

/* Resimli araçların gövdesi ile tekerlekleri AYRI çizilir: resimdeki sabit
 * tekerlekler gövdeden daire olarak kesilip ŞEFFAF bırakılır (yer görünür);
 * tekerlekler önceden üretilmiş yuvarlak karelerden çizilir ve şasiye göre
 * serbestçe hareket eder (süspansiyon sarkınca aşağı iner). Gövde resmi
 * `body`, tekerlek kareleri `wheels` olarak önbelleğe alınır. Kareler çağıranın
 * ince piksel ölçeğinde (artScale dahil) üretilir: `artS` ile seçilir. */
const VEHICLE_PARTS_CACHE = {};
function getVehicleParts(name, artS) {
  artS = artS || 1;
  const key = name + '|' + artS;
  if (VEHICLE_PARTS_CACHE[key]) return VEHICLE_PARTS_CACHE[key];
  const def = IMAGE_SPRITE_DEFS[name], sp = SPRITE_CACHE[name], aw = def && def.artWheel;
  if (!aw || !sp || !sp.canvas) return null;
  const src = sp.canvas, w = src.width, h = src.height;
  // Gövde (resim çözünürlüğünde, artS'ten bağımsız): tekerlek daireleri şeffaf.
  let body = VEHICLE_PARTS_CACHE[name + '|body'];
  if (!body) {
    const data = src.getContext('2d').getImageData(0, 0, w, h).data;
    const bodyData = new Uint8ClampedArray(data);
    for (const isFront of [false, true]) {
      const cxi = Math.round(isFront ? aw.cxF : aw.cxR), cyi = Math.round(aw.cy);
      const r = aw.tireR + 0.5;                      // lastik + ince kenar payı
      const x0 = Math.max(0, Math.floor(cxi - r)), x1 = Math.min(w - 1, Math.ceil(cxi + r));
      const y0 = Math.max(0, Math.floor(cyi - r)), y1 = Math.min(h - 1, Math.ceil(cyi + r));
      for (let sy = y0; sy <= y1; sy++) {
        for (let sx = x0; sx <= x1; sx++) {
          const dx = sx + 0.5 - cxi, dy = sy + 0.5 - cyi;
          if (dx * dx + dy * dy > r * r) continue;
          bodyData[(sy * w + sx) * 4 + 3] = 0;       // şeffaf: arkadan zemin görünür
        }
      }
    }
    body = makeCanvas(w, h);
    body.getContext('2d').putImageData(new ImageData(bodyData, w, h), 0, 0);
    VEHICLE_PARTS_CACHE[name + '|body'] = body;
  }
  const wheels = {};
  for (const isFront of [false, true]) {
    const cxi = Math.round(isFront ? aw.cxF : aw.cxR), cyi = Math.round(aw.cy);
    const fr = getRoundWheelFrames(aw.tireR * artS, aw.rimR * artS);
    wheels[isFront ? 'front' : 'rear'] = { frames: fr.frames, size: fr.size, radius: fr.radiusPx, cx: cxi, cy: cyi };
  }
  const parts = { body, wheels };
  VEHICLE_PARTS_CACHE[key] = parts;
  return parts;
}

/** Yuvarlak tekerleğin `angle` açısına karşılık gelen karesini (cx,cy)
 *  merkezinde çizer (kareler çağıranın ince piksel ölçeğinde üretilmiştir). */
function drawArtWheel(ctx, w, cx, cy, angle, scale) {
  if (!w || !w.frames) return;
  const N = w.frames.length;
  let idx = Math.round((angle || 0) / TAU * N) % N;
  if (idx < 0) idx += N;
  const s = Math.round(w.size * (scale || 1));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(w.frames[idx], Math.round(cx) - Math.round(s / 2), Math.round(cy) - Math.round(s / 2), s, s);
  ctx.restore();
}

/** Araç tekerleğini açıya göre piksel-hassas çizer. radiusPx İNCE pikseldir. */
function drawWheel(ctx, radiusPx, cx, cy, angleRad) {
  const set = getWheelFrames(radiusPx);
  let idx = Math.round((angleRad / TAU) * 12) % 12;
  if (idx < 0) idx += 12;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(set.frames[idx], Math.round(cx - set.size / 2), Math.round(cy - set.size / 2));
}

/** RLE yardımcı: testler için sprite tanımlarını doğrular. */
function validateSprites() {
  const problems = [];
  for (const name in IMAGE_SPRITE_DEFS) {
    const def = IMAGE_SPRITE_DEFS[name];
    if (!(def.w > 0 && def.h > 0)) problems.push(`${name}: resim boyutu geçersiz`);
    if (!SPRITE_IMAGES[def.asset]) problems.push(`${name}: assets/${def.asset}.png tanımlı değil`);
  }
  for (const name in SPRITES) {
    const def = SPRITES[name];
    if (def.rows.length !== def.h) problems.push(`${name}: satır sayısı ${def.rows.length} ≠ ${def.h}`);
    def.rows.forEach((row, i) => {
      let n = 0; const re = /(\d+)([\s\S])/g; let m;
      while ((m = re.exec(row))) n += parseInt(m[1], 10);
      if (n !== def.w) problems.push(`${name}[${i}]: genişlik ${n} ≠ ${def.w}`);
    });
  }
  CLOUD_TEMPLATES.forEach((tpl, ti) => tpl.forEach((row, i) => {
    let n = 0; const re = /(\d+)([\s\S])/g; let m;
    while ((m = re.exec(row))) n += parseInt(m[1], 10);
    if (n !== 28) problems.push(`bulut${ti}[${i}]: genişlik ${n} ≠ 28`);
  }));
  return problems;
}
