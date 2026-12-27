// Araç sprite'ları: şekiller dünya pikseli koordinatında (x sağa, y aşağı; 0 = şasi merkezi)
// çizilir, ızgaraya taranır. Çıktı: src/04_sprites.js için RLE satırları (node tools/carart.cjs).
// Önizleme: node tools/preview_sprites.cjs → shots/sprites_preview.png
const CARS = {
  ayca: {
    w: 50, h: 22, ox: 25, oy: 9, wheelX: 13.92, wheelY: 10.88, wheelR: 6.4,
    draw(g) {
      // Tesla Model 3 tarzı beyaz elektrikli sedan: kısa bagaj, uzun kaput, cam tavan.
      const body = [
        [-20.6, 12], [-23.6, 10.4], [-24.2, 7.0], [-23.8, 3.6], [-22.2, 1.5], [-16.4, 0.4],
        [-8.6, -1.6], [-6.4, -7.0], [-3.8, -8.4], [2.6, -8.6], [4.8, -7.4],
        [12.0, 0.5], [20.2, 1.2], [23.4, 2.2], [24.9, 4.6], [24.4, 9.2], [22.0, 12]
      ];
      carveArches(g, body, { r: 6.95, cyOff: 2.6, fill: (X, Y) => {
        if (Y > 7.2) return 'g';                       // alt gövde yansıma gölgesi
        if (X < -22.6 || X > 23.0) return 'g';         // tampon altları
        return 'w';
      } });
      // Marşpiyel gölgesi (tekerlekler arası)
      rect(g, -7.0, 9.6, 6.2, 11.2, 'f', 'g');
      // Cam tavan + yan camlar (tek parça koyu cam, A/C sütunları gövde renginde)
      const glass = [
        [-15.8, 0.3], [-8.6, -1.8], [-6.2, -6.3], [-3.7, -6.8], [2.5, -6.9],
        [4.4, -6.1], [11.6, 0.3]
      ];
      const gm = polyMask(g, glass);
      paintMask(g, gm, () => 'd', 'k', 'w');
      // Cam parlaması (ön cam + arka cam)
      for (let r = 0; r < g.h; r++) for (let c = 0; c < g.w; c++) if (g.g[r][c] === 'S' && gm.has(r * g.w + c)) g.g[r][c] = 'd';
      for (const [c, r] of [[26, 3], [27, 4], [28, 5], [29, 6], [30, 7], [24, 4], [25, 5], [26, 6], [27, 7], [21, 4], [20, 5], [19, 6]]) {
        if (gm.has(r * g.w + c)) g.g[r][c] = 'S';
      }
      // B sütunu (ince, hafif yatık)
      for (let Y = -7.4; Y < 0.4; Y += 0.5) { const X = -2.6 + (Y + 7.4) * 0.10; setPx(g, X, Y, 'w'); }
      // Kapı kolları + kapı çizgileri
      rect(g, 1.4, 2.4, 3.4, 3.0, 'f', 'w');
      rect(g, -9.8, 2.4, -7.8, 3.0, 'f', 'w');
      line(g, 0.6, 1.0, 0.6, 9.8, 'g', 'w');
      line(g, -10.4, 1.0, -10.8, 9.8, 'g', 'w');
      // Ayna
      rect(g, 7.8, 0.2, 9.6, 1.4, 'w', 'w'); rect(g, 7.8, 0.2, 9.6, 0.3, 'k', null);
      // İnce LED far + alt ızgara + sis farı
      poly(g, [[20.6, 2.1], [24.0, 2.9], [24.5, 4.0], [21.2, 3.6]], 'a', 'w');
      rect(g, 22.4, 3.0, 24.0, 3.4, 'c', 'a');
      rect(g, 21.6, 8.6, 24.3, 9.5, 'k', 'w');
      rect(g, 23.2, 6.6, 24.6, 7.4, 'a', 'w');
      // İnce stop + arka difüzör
      poly(g, [[-24.0, 3.8], [-20.8, 2.6], [-20.8, 3.9], [-23.8, 5.0]], 'r', 'w');
      rect(g, -23.6, 9.6, -20.6, 10.8, 's', 'w');
      // Şarj kapağı
      rect(g, -18.4, 3.2, -17.2, 4.4, 'f', 'w');
    }
  },

  katir: {
    w: 46, h: 18, ox: 23, oy: 6, wheelX: 12.8, wheelY: 9.6, wheelR: 4.8,
    draw(g) {
      const body = [
        [-19.5, 10.5], [-21.5, 8.6], [-22, 5.4], [-21.2, 2.4], [-18.6, 0.2],
        [-14.6, -4.2], [-11, -5.6], [-3, -5.8], [0.6, -5.4], [5.6, -3.6],
        [10.6, 0.2], [18.4, 1.0], [21.2, 2.4], [22.4, 5.2], [21.8, 8.4], [20, 10.5]
      ];
      carveArches(g, body, { r: 5.35, cyOff: 2.6, fill: (X, Y) => (Y > 8.6 ? 'm' : 'r') });
      // alt gölge + marşpiyel
      rect(g, -6.5, 8.6, 6.5, 9.9, 'm', body);
      rect(g, 15.2, 9.0, 19.4, 10.2, 'k', body);
      // yan camlar (arka + ön, B sütunuyla ayrı)
      const rearGlass = [[-16.6, 0.8], [-13.4, -3.6], [-8.0, -4.8], [-3.4, -4.8], [-3.4, 0.8]];
      const frontGlass = [[-1.8, -4.8], [-0.2, -4.8], [4.4, -3.2], [8.4, 0.6], [-1.8, 0.8]];
      paintMask(g, polyMask(g, rearGlass), () => 'd', 'k', body);
      paintMask(g, polyMask(g, frontGlass), (X, Y) => ((Y - X * 0.9) > -1.6 && (Y - X * 0.9) < -0.3 && X > 1.5) ? 'S' : 'd', 'k', body);
      // kapı kolları, kapı çizgileri
      rect(g, -2.2, 2.2, -0.2, 2.9, 'k', body);
      rect(g, -12.6, 2.2, -10.6, 2.9, 'k', body);
      line(g, -2.2, 1.2, -2.2, 8.4, 'k', body);
      line(g, -13.2, 1.2, -13.4, 8.4, 'k', body);
      // ayna
      rect(g, 6.8, 0.0, 8.6, 1.2, 'r', body); rect(g, 6.8, 0.0, 8.6, 0.2, 'k', body);
      // ön far + arka stop + tamponlar
      poly(g, [[18.6, 1.6], [21.8, 2.6], [22.4, 4.4], [19.2, 4.0]], 'c', body);
      rect(g, 20.2, 4.2, 22.4, 4.8, 'a', body);
      poly(g, [[-22, 2.6], [-18.8, 1.6], [-18.8, 4.2], [-21.8, 5.4]], 'c', body);
      rect(g, -22, 5.2, -19.2, 6.4, 'r', body);
      rect(g, 18.6, 7.4, 22.0, 8.6, 'k', body);        // ön ızgara
      rect(g, -21.8, 7.6, -19.2, 9.0, 'k', body);      // arka tampon altı
    }
  },

  cekirge: {
    w: 30, h: 28, ox: 15, oy: 14, wheelX: 8.8, wheelY: 8.8, wheelR: 4.0,
    draw(g) {
      // Motor bloğu + şasi
      poly(g, [[-3.2, 2.6], [1.6, 2.0], [3.4, 3.4], [3.2, 6.6], [-0.4, 7.2], [-3.6, 6.2]], 's', 'k');
      rect(g, -1.8, 3.2, 1.2, 4.0, 'f', 's'); rect(g, -2.2, 5.0, 0.6, 5.8, 'f', 's');
      // Egzoz: motor altından arkaya uzanan krom boru + susturucu
      line(g, 0.4, 6.8, -5.2, 7.6, 'g', 's');
      rect(g, -8.6, 6.2, -4.6, 7.6, 'g', 'k');
      rect(g, -8.0, 6.6, -5.2, 7.0, 'f', 'g');
      // Alt motor koruması (karter)
      rect(g, -2.6, 7.2, 2.0, 8.0, 'k', 'k');
      // Benzin deposu (turuncu) + üst parlama
      const tank = [[-4.4, 1.8], [-2.2, -1.0], [1.4, -1.6], [3.8, -0.2], [4.4, 1.6], [2.8, 3.0], [-2.2, 3.2]];
      paintMask(g, polyMask(g, tank), (X, Y) => ((Y < 0.2 && X < 2.4) ? 'a' : 'o'), 'k', null);
      line(g, -1.4, 0.4, 2.2, 0.2, 'r', 'o');
      // Sele
      const seat = [[-8.4, 0.6], [-6.6, -1.8], [-3.8, -1.6], [-3.6, 0.4], [-3.2, 1.8], [-8.0, 1.8]];
      paintMask(g, polyMask(g, seat), () => 'd', 'k', null);
      // Kuyruk + stop lambası
      poly(g, [[-10.2, -1.6], [-7.8, -2.4], [-6.0, -1.4], [-8.2, 0.0], [-10.6, 0.0]], 'o', 'k');
      rect(g, -11.0, -1.8, -9.6, -0.6, 'r', 'o');
      // Ön amortisör çatalları (direksiyon mili → ön tekerlek göbeği)
      line(g, 4.2, -1.0, 8.6, 8.4, 'f', null, 2);
      line(g, 5.6, -0.6, 9.4, 8.2, 'g', null, 1);
      // Gidon + dikiz aynası
      line(g, 4.6, -0.4, 5.8, -3.8, 'k', null);
      line(g, 5.2, -4.0, 7.0, -4.2, 'k', null);
      rect(g, 6.6, -5.0, 7.2, -4.4, 'k', null);
      // Ön granaj + far
      const nose = [[4.0, 0.4], [6.2, -2.6], [8.6, -2.8], [9.6, -0.8], [8.4, 1.4], [5.6, 2.0]];
      paintMask(g, polyMask(g, nose), () => 'o', 'k', null);
      fillEllipse(g, 8.4, -0.6, 1.3, 1.5, 'c', 'k');
      fillEllipse(g, 8.8, -0.4, 0.7, 0.8, 'w', null);
      // Ön çamurluk (teker üstü)
      arcBand(g, 8.8, 8.8, 4.6, 5.8, -2.75, -0.55, 'o', 'k');
      // Arka çamurluk / kuyruk altı
      arcBand(g, -8.8, 8.8, 4.6, 5.8, -2.6, -0.5, 'o', 'k');
      // Ayak dayama + arka amortisör
      line(g, -3.0, 6.4, -8.2, 8.2, 'f', null, 1);
      line(g, -4.6, 1.8, -8.2, 7.8, 'k', null, 1);
      // Sürücü: sele üstünde oturan, gidona uzanan kasklı adam
      // Bacak: kalça → diz → ayak (ayak dayamada), bot
      line(g, -4.4, -0.4, 0.2, 1.8, 'd', null, 3);
      line(g, 0.2, 1.8, -2.6, 5.6, 'd', null, 3);
      line(g, -4.2, 0.2, -0.2, 2.2, 's', 'd');
      rect(g, -4.4, 5.4, -1.6, 6.6, 'k', null);
      rect(g, -3.8, 5.4, -2.4, 5.9, 'g', 'k');
      // Gövde (mavi mont): kalçadan omuza öne eğik
      const torso = [[-5.4, -0.6], [-3.4, -5.6], [-1.6, -8.0], [0.8, -7.6], [1.2, -5.4], [-0.6, -1.4], [-2.8, 0.4]];
      paintMask(g, polyMask(g, torso), (X, Y) => (Y < -5.0 ? 'S' : 'B'), 'k', null);
      line(g, -2.6, -1.0, -0.4, -6.2, 'k', 'B');
      // Kol: omuz → dirsek → gidon (eldiven)
      line(g, -0.4, -6.8, 2.4, -5.0, 'B', null, 3);
      line(g, 2.4, -5.0, 5.0, -4.1, 'B', null, 2);
      line(g, 0.2, -6.4, 2.2, -5.4, 'k', 'B');
      fillEllipse(g, 5.6, -4.0, 1.2, 1.1, 'k', null);
      // Boyun + kask + vizör + kask şeridi
      rect(g, -0.2, -8.4, 1.8, -7.2, 'd', null);
      fillEllipse(g, 0.9, -10.4, 3.0, 3.0, 'w', 'k');
      fillEllipse(g, 2.2, -10.0, 1.6, 1.3, 'd', null, 'w');
      rect(g, 2.0, -10.6, 3.0, -10.4, 'S', 'd');
      line(g, -1.4, -12.2, 0.4, -13.0, 'r', 'w');
      line(g, -1.7, -11.4, 0.2, -12.2, 'r', 'w');
    }
  },

  filiz: {
    w: 54, h: 30, ox: 27, oy: 17, wheelX: 13.76, wheelY: 9.6, wheelR: 6.4,
    draw(g) {
      // 1) Kargo kasası (gri) — şasi üstünde, x -26..+6, y -16..+3
      const box = [[-26, 3], [-26, -16], [-24.6, -17], [5.6, -17], [7, -16], [7, 3]];
      carveArches(g, box, { r: 6.95, cyOff: 2.6, fill: (X, Y) => {
        if (Y < -15.6) return 'w';
        if (Y > 1.0) return 'f';
        return 'g';
      } });
      // kasa kaburgaları ve yazı paneli
      for (const X of [-22, -16, -10, -4, 2]) line(g, X, -15.4, X, 0.6, 'f', 'g');
      rect(g, -23.4, -12.4, 3.4, -8.8, 'f', 'g');
      rect(g, -22.6, -11.8, 2.6, -9.4, 's', 'f');
      // 2) Şasi (koyu) + arka tampon/çamurluk
      rect(g, -26.5, 3, 8.5, 5.2, 'k', null);
      rect(g, -26.5, 5.2, -22.5, 6.6, 's', null);
      // 3) Kabin (mavi) — x 7..26, y -15..+6
      const cab = [[7.0, 6], [7.0, -15.2], [8.2, -16.4], [24.2, -16.4], [25.6, -15.2], [26.2, -8.0],
        [26.6, -2.0], [26.2, 4.6], [25.0, 6.2]];
      const cabMask = polyMask(g, cab);
      subtractArch(cabMask, g, 6.95, 2.6);
      paintMask(g, cabMask, (X, Y) => {
        if (Y < -15.2) return 'S';
        if (Y > 3.6) return 'T';
        if (X < 8.4) return 'T';
        return 'B';
      }, 'k', null);
      // Kapı çizgisi + kapı kolu + basamak
      line(g, 12.2, 0.2, 12.2, 4.6, 'k', 'B');
      rect(g, 9.2, 0.8, 11.2, 1.6, 'k', 'B');
      rect(g, 14.6, 1.0, 16.4, 1.7, 'k', 'B');
      // Yan cam (derin mavi) + ön camın yandan görünen kısmı
      const win = [[9.0, -2.6], [9.0, -13.6], [10.0, -14.6], [22.4, -14.6], [23.4, -13.6], [23.8, -8.6], [22.2, -2.6]];
      paintMask(g, polyMask(g, win), () => 'd', 'k', 'B');
      line(g, 19.0, -12.4, 21.8, -8.0, 'S', 'd');
      line(g, 15.4, -12.4, 17.4, -9.2, 'S', 'd');
      // Ayna + ön ızgara + far + tampon
      rect(g, 23.4, -6.2, 25.6, -4.4, 'k', null);
      rect(g, 24.4, -5.8, 26.2, -4.8, 'd', 'k');
      for (let Y = -3.2; Y < 2.6; Y += 1.4) rect(g, 25.6, Y, 26.6, Y + 0.6, 'k', 'B');
      rect(g, 24.2, 3.0, 26.4, 4.6, 'a', 'B');
      rect(g, 25.2, 3.4, 26.4, 4.2, 'c', 'a');
      rect(g, 23.2, 4.8, 27.0, 7.0, 'f', 'k');
      rect(g, 24.0, 5.4, 26.6, 6.2, 'g', 'f');
      // 4) Egzoz borusu (kabinin arkasında, kasa önünde yükselen krom boru)
      rect(g, 5.6, -16.2, 6.8, 2.2, 'f', 'k');
      rect(g, 5.8, -16.2, 6.4, -14.2, 'k', 'f');
      // 5) Yakıt deposu (kasanın altında, şasinin yanında)
      fillEllipse(g, -9.0, 5.0, 4.6, 2.2, 'f', 'k');
      rect(g, -11.6, 4.4, -6.4, 5.0, 'g', 'f');
      // 6) Arka stop lambası
      rect(g, -26.4, 3.4, -25.2, 5.2, 'r', null);
    }
  }
};

/* ----------------------------- tarama yardımcıları ------------------------ */
// allowed: null = her piksel; harf = sadece o renk; dizi (gövde noktaları) = boş ve dış çizgi olmayan her piksel.
function isAllowed(prev, allowed) {
  if (allowed == null) return true;
  if (typeof allowed === 'string') return prev === allowed;
  return prev !== '.' && prev !== 'k';
}
function inPoly(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function polyMask(g, pts) {
  const m = new Set();
  for (let r = 0; r < g.h; r++) for (let c = 0; c < g.w; c++) {
    if (inPoly(c + 0.5 - g.ox, r + 0.5 - g.oy, pts)) m.add(r * g.w + c);
  }
  return m;
}
function setPx(g, X, Y, ch) {
  const c = Math.floor(X + g.ox), r = Math.floor(Y + g.oy);
  if (c >= 0 && c < g.w && r >= 0 && r < g.h) g.g[r][c] = ch;
}
function getPx(g, X, Y) {
  const c = Math.floor(X + g.ox), r = Math.floor(Y + g.oy);
  if (c < 0 || c >= g.w || r < 0 || r >= g.h) return '.';
  return g.g[r][c];
}
/** Maskeyi boyar: sınır pikselleri border rengi, iç kısım fill(X,Y). allowed: sadece bu renkli piksellerin üstüne yazar (null = boş hücrelere ve her şeye). */
function paintMask(g, mask, fill, border, allowed) {
  const inside = (c, r) => mask.has(r * g.w + c);
  for (const key of mask) {
    const r = Math.floor(key / g.w), c = key % g.w;
    const edge = !inside(c - 1, r) || !inside(c + 1, r) || !inside(c, r - 1) || !inside(c, r + 1);
    const X = c + 0.5 - g.ox, Y = r + 0.5 - g.oy;
    const prev = g.g[r][c];
    const ch = edge && border ? border : fill(X, Y);
    if (allowed == null) { if (edge && border && prev !== '.') { /* dış çizgi komşuyu ezmesin */ } g.g[r][c] = ch; }
    else if (isAllowed(prev, allowed) || prev === border) g.g[r][c] = ch;
  }
}
function poly(g, pts, ch, allowed) {
  for (let r = 0; r < g.h; r++) for (let c = 0; c < g.w; c++) {
    if (!inPoly(c + 0.5 - g.ox, r + 0.5 - g.oy, pts)) continue;
    if (allowed == null || g.g[r][c] === allowed) g.g[r][c] = ch;
  }
}
function rect(g, x0, y0, x1, y1, ch, allowed) {
  if (x1 < x0) [x0, x1] = [x1, x0];
  if (y1 < y0) [y0, y1] = [y1, y0];
  for (let Y = y0; Y <= y1; Y += 0.5) for (let X = x0; X <= x1; X += 0.5) {
    const c = Math.floor(X + g.ox), r = Math.floor(Y + g.oy);
    if (c < 0 || c >= g.w || r < 0 || r >= g.h) continue;
    if (isAllowed(g.g[r][c], allowed)) g.g[r][c] = ch;
  }
}
function line(g, x0, y0, x1, y1, ch, allowed, thick) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2));
  const t = thick || 1;
  for (let i = 0; i <= n; i++) {
    const X = x0 + (x1 - x0) * i / n, Y = y0 + (y1 - y0) * i / n;
    for (let d = 0; d < t; d++) {
      const c = Math.floor(X + d * 0.9 + g.ox), r = Math.floor(Y + g.oy);
      if (c < 0 || c >= g.w || r < 0 || r >= g.h) continue;
      if (isAllowed(g.g[r][c], allowed)) g.g[r][c] = ch;
    }
  }
}
function fillEllipse(g, cx, cy, rx, ry, ch, border, allowed) {
  const m = new Set();
  for (let r = 0; r < g.h; r++) for (let c = 0; c < g.w; c++) {
    const dx = (c + 0.5 - g.ox - cx) / rx, dy = (r + 0.5 - g.oy - cy) / ry;
    if (dx * dx + dy * dy <= 1) m.add(r * g.w + c);
  }
  const ins = (c, r) => m.has(r * g.w + c);
  for (const key of m) {
    const r = Math.floor(key / g.w), c = key % g.w;
    const edge = !ins(c - 1, r) || !ins(c + 1, r) || !ins(c, r - 1) || !ins(c, r + 1);
    if (isAllowed(g.g[r][c], allowed)) g.g[r][c] = (edge && border) ? border : ch;
  }
}
/** Tekerlek yuvası: gövde maskesinden ve ızgaradan siler. Yuva daire merkezi tekerlek
 * merkezinin biraz altındadır; böylece çamurluk lastiğin üst kısmını örter. */
function archCut(g, cx, r, cyOff) {
  const cy = g.wheelY + cyOff;
  return (X, Y) => { const dx = X - cx, dy = Y - cy; return dx * dx + dy * dy <= r * r; };
}
function carveArches(g, bodyPts, { r, cyOff, fill }) {
  const body = polyMask(g, bodyPts);
  for (const cx of [-g.wheelX, g.wheelX]) {
    const cut = archCut(g, cx, r, cyOff);
    for (let rr = 0; rr < g.h; rr++) for (let c = 0; c < g.w; c++) {
      const X = c + 0.5 - g.ox, Y = rr + 0.5 - g.oy;
      if (cut(X, Y)) { body.delete(rr * g.w + c); g.g[rr][c] = '.'; }
    }
  }
  paintMask(g, body, fill, 'k', null);
}
function subtractArch(mask, g, r, cyOff) {
  for (const cx of [-g.wheelX, g.wheelX]) {
    const cut = archCut(g, cx, r, cyOff);
    for (let rr = 0; rr < g.h; rr++) for (let c = 0; c < g.w; c++) {
      const X = c + 0.5 - g.ox, Y = rr + 0.5 - g.oy;
      if (cut(X, Y)) mask.delete(rr * g.w + c);
    }
  }
}
/** Halka yayı (çamurluk): merkez (cx,cy), r0..r1 yarıçap, a0..a1 açı (radyan, 0 = sağ, negatif = yukarı). */
function arcBand(g, cx, cy, r0, r1, a0, a1, ch, border) {
  for (let r = 0; r < g.h; r++) for (let c = 0; c < g.w; c++) {
    const X = c + 0.5 - g.ox - cx, Y = r + 0.5 - g.oy - cy;
    const d = Math.hypot(X, Y), a = Math.atan2(Y, X);
    if (d < r0 || d > r1 || a < a0 || a > a1) continue;
    if (border && (d > r1 - 0.9 || d < r0 + 0.5)) g.g[r][c] = border; else g.g[r][c] = ch;
  }
}

function build(name) {
  const spec = CARS[name];
  const g = { w: spec.w, h: spec.h, ox: spec.ox, oy: spec.oy, wheelX: spec.wheelX, wheelY: spec.wheelY, wheelR: spec.wheelR, g: Array.from({ length: spec.h }, () => Array(spec.w).fill('.')) };
  spec.draw(g);
  return g;
}
function rleRow(row) {
  const parts = []; let i = 0;
  while (i < row.length) { let j = i; while (j < row.length && row[j] === row[i]) j++; parts.push((j - i) + row[i]); i = j; }
  return parts.join(' ');
}
function toSpriteDef(name) {
  const spec = CARS[name], g = build(name);
  const rows = g.g.map((r) => rleRow(r.join('')));
  return { w: spec.w, h: spec.h, ox: spec.ox, oy: spec.oy, rows, grid: g.g };
}

/** src/04_sprites.js içine yazılan araç sprite bloğu (build.mjs kullanır). */
function vehicleSpritesSource() {
  const lines = [];
  for (const name of Object.keys(CARS)) {
    const def = toSpriteDef(name);
    lines.push(`  ${name}: {`);
    lines.push(`    w: ${def.w}, h: ${def.h}, ox: ${def.ox}, oy: ${def.oy}, rows: [`);
    def.rows.forEach((r, i) => lines.push(`      '${r}'${i < def.rows.length - 1 ? ',' : ''}`));
    lines.push('    ]');
    lines.push('  },');
  }
  return lines.join('\n');
}

module.exports = { CARS, build, toSpriteDef, rleRow, vehicleSpritesSource };

if (require.main === module) {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CARS);
  for (const name of names) {
    const def = toSpriteDef(name);
    console.log(`  ${name}: {\n    w: ${def.w}, h: ${def.h}, ox: ${def.ox}, oy: ${def.oy}, rows: [`);
    def.rows.forEach((r, i) => console.log(`      '${r}'${i < def.rows.length - 1 ? ',' : ''}`));
    console.log('    ]\n  },');
  }
}
