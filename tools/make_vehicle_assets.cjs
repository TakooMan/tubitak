// Araç resimleri: assets/filiz.png (Scania T730), cekirge.png (motosiklet),
// katir.png (Tofaş Kartal), ayca.png (Togg T10F).
// Resimler İNCE piksel (1:1 tuval pikseli) olarak çizilir; oyundaki araç
// boyutlarına (tekerlek merkezleri) birebir oturacak şekilde konumlanır.
// Kullanım: node tools/make_vehicle_assets.cjs
// Önizleme sayfası: shots/vehicle_sheet.png (3× büyütülmüş)
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const PAL = {
  ink: '#0d1321', deep: '#1d2b53', slate: '#3b3f5c', steel: '#6f7a90', fog: '#a9b4c2',
  paper: '#f4f4f0', cream: '#ffe9a8', amber: '#ffc857', orange: '#f08a24', red: '#d6453d',
  maroon: '#7a2230', brownD: '#39261b', brown: '#7a4b2a', tan: '#b5793f', sand: '#e3c078',
  forest: '#1e5c3a', green: '#2f8f4e', leaf: '#7fcf5a', leafL: '#c5ee8a', teal: '#2a7f9e',
  sky: '#5fc4d8', ice: '#b3e6ee', blue: '#3f6fb5', moon: '#8a8f9c'
};
const toRgb = (c) => {
  if (PAL[c]) c = PAL[c];
  if (c[0] === '#') return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  return [255, 0, 255];
};

class Cv {
  constructor(w, h, lx0, ly0) { this.w = w; this.h = h; this.lx0 = lx0; this.ly0 = ly0; this.d = new Uint8Array(w * h * 4); }
  _i(lx, ly) { const x = Math.floor(lx - this.lx0), y = Math.floor(ly - this.ly0); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return -1; return (y * this.w + x) * 4; }
  set(lx, ly, col) { const i = this._i(lx, ly); if (i < 0) return; const c = toRgb(col); this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255; }
  clear(lx, ly) { const i = this._i(lx, ly); if (i < 0) return; this.d[i + 3] = 0; }
  rect(x, y, w, h, col) { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) this.set(x + xx, y + yy, col); return this; }
  roundRect(x, y, w, h, r, col) {
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      const px = xx + 0.5, py = yy + 0.5;
      const qx = Math.max(r - px, 0, px - (w - r)), qy = Math.max(r - py, 0, py - (h - r));
      if (qx * qx + qy * qy <= r * r) this.set(x + xx, y + yy, col);
    }
    return this;
  }
  _shape(fn, col) {
    const x0 = Math.floor(this.lx0), y0 = Math.floor(this.ly0);
    for (let ly = y0; ly < y0 + this.h; ly++) for (let lx = x0; lx < x0 + this.w; lx++) {
      if (fn(lx + 0.5, ly + 0.5)) this.set(lx, ly, col);
    }
    return this;
  }
  circle(cx, cy, r, col) { return this._shape((x, y) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r, col); }
  ellipse(cx, cy, rx, ry, col) { return this._shape((x, y) => { const dx = (x - cx) / rx, dy = (y - cy) / ry; return dx * dx + dy * dy <= 1; }, col); }
  arc(cx, cy, r0, r1, a0, a1, col) {
    const T = Math.PI * 2;
    return this._shape((x, y) => {
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy);
      if (d < r0 || d > r1) return false;
      let a = Math.atan2(dy, dx);
      while (a < a0) a += T;
      return a <= a1;
    }, col);
  }
  poly(pts, col) {
    return this._shape((x, y) => {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    }, col);
  }
  line(x0, y0, x1, y1, thick, col) {
    const h = (thick || 1) / 2;
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1;
    return this._shape((x, y) => {
      let t = ((x - x0) * vx + (y - y0) * vy) / L2;
      t = Math.max(0, Math.min(1, t));
      const dx = x - (x0 + vx * t), dy = y - (y0 + vy * t);
      return dx * dx + dy * dy <= h * h;
    }, col);
  }
  arcLine(cx, cy, r, a0, a1, thick, col) { return this.arc(cx, cy, r - thick / 2, r + thick / 2, a0, a1, col); }
  cut(cx, cy, r) {
    for (let ly = Math.floor(this.ly0); ly < this.ly0 + this.h; ly++) for (let lx = Math.floor(this.lx0); lx < this.lx0 + this.w; lx++) {
      const dx = lx + 0.5 - cx, dy = ly + 0.5 - cy;
      if (dx * dx + dy * dy < r * r) this.clear(lx, ly);
    }
    return this;
  }
  cutRect(x, y, w, h) { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) this.clear(x + xx, y + yy); return this; }
  /** Dış hat: saydam piksellerin üstüne, komşusunda opak piksel varsa koyu kontur. */
  outline(col = 'ink', passes = 1) {
    const { w, h } = this;
    let src = this.d;
    for (let p = 0; p < passes; p++) {
      const out = src.slice();
      const c = toRgb(col);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3]) continue;
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (src[(ny * w + nx) * 4 + 3]) { near = true; break; }
        }
        if (near) { out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; out[i + 3] = 255; }
      }
      src = out;
    }
    this.d = src;
    return this;
  }
  pixels() { return { w: this.w, h: this.h, data: Buffer.from(this.d.buffer) }; }
}

/* ------------------------------- PNG yazıcı -------------------------------- */
function crc32(buf) {
  let c; const table = crc32.table || (crc32.table = []);
  if (!table.length) for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function makePng(w, h, pixels) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    pixels.data.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]);
}

/* ============================ 1) filiz — Scania T730 ====================== */
// Canvas 132×96 (44×32 mantıksal), yerel x ∈ [-66, 66], y ∈ [-66, 30]
// Tekerler (ince px): arka (-41.3, 28.8), ön (41.3, 28.8), r = 19.2
function makeFiliz() {
  const c = new Cv(132, 96, -66, -66);
  const RX = -41.3, FX = 41.3, WY = 28.8;
  // --- şasi (arka plan) ---
  c.rect(-52, 2, 104, 14, 'deep');
  c.rect(-52, 10, 104, 6, 'ink');
  // --- çamurluklar ---
  for (const wx of [RX, FX]) {
    c.arc(wx, WY, 21, 27, Math.PI, Math.PI * 2, 'blue');
    c.arc(wx, WY, 21, 23.5, Math.PI, Math.PI * 2, 'deep');
    c.arc(wx, WY, 25.8, 27.2, Math.PI * 1.08, Math.PI * 1.92, 'sky');
  }
  // --- yakıt deposu (iki teker arası) ---
  c.roundRect(-13, 12, 27, 14, 4, 'fog');
  c.rect(-10, 13, 20, 2, 'paper');
  c.rect(-13, 21, 27, 5, 'steel');
  c.rect(-6, 12, 2, 14, 'ink'); c.rect(6, 12, 2, 14, 'ink');
  // --- kabin ---
  c.roundRect(-58, -52, 54, 66, 6, 'blue');
  c.rect(-58, 4, 54, 10, 'deep');
  c.rect(-46, -53, 38, 3, 'sky');
  c.rect(-17, -52, 10, 66, 'deep');           // ön kenar gölgesi
  // tavan rüzgarlığı
  c.poly([[-58, -50], [-54, -62], [-8, -62], [-4, -53]], 'blue');
  c.rect(-52, -63, 43, 2, 'sky');
  c.poly([[-58, -55], [-54, -62], [-52, -62], [-54, -50]], 'sky');
  c.poly([[-8, -62], [-4, -53], [-8, -53], [-11, -62]], 'deep');
  // beyaz şerit + kapı
  c.rect(-56, -15, 51, 7, 'paper');
  c.rect(-56, -10, 51, 2, 'fog');
  c.rect(-28, -48, 1, 58, 'ink');
  c.rect(-36, -12, 9, 2, 'ink');
  // yan cam
  c.rect(-51, -48, 33, 24, 'ink');
  c.rect(-49, -46, 29, 20, 'deep');
  c.poly([[-45, -46], [-39, -46], [-48, -33], [-49, -33]], 'teal');
  c.poly([[-42, -46], [-40, -46], [-48, -34], [-49, -34]], 'sky');
  c.rect(-22, -44, 2, 14, 'teal');
  // --- uzun motor kapağı ---
  c.poly([[-4, -25], [42, -25], [52, -14], [52, 10], [-4, 10]], 'blue');
  c.rect(-4, -26, 46, 3, 'sky');
  c.poly([[42, -24], [51, -14], [51, -11], [42, -21]], 'sky');
  c.rect(-4, 3, 56, 8, 'deep');
  c.rect(-4, -25, 3, 35, 'deep');
  // kapak havalandırmaları
  c.rect(16, -13, 12, 2, 'deep'); c.rect(16, -9, 12, 2, 'deep'); c.rect(16, -5, 12, 2, 'deep');
  // ızgara + krom + amblem
  c.rect(48, -13, 9, 23, 'ink');
  for (let i = 0; i < 4; i++) c.rect(49, -11 + i * 5, 7, 2, 'fog');
  c.rect(49, -12, 1, 21, 'steel'); c.rect(55, -12, 1, 21, 'steel');
  c.rect(51, -7, 3, 3, 'amber');
  // farlar
  c.rect(46, -23, 10, 8, 'ink');
  c.rect(47, -22, 8, 6, 'cream');
  c.rect(47, -19, 8, 3, 'amber');
  // ön tampon
  c.roundRect(42, 9, 23, 12, 3, 'steel');
  c.rect(44, 10, 19, 2, 'fog');
  c.rect(43, 18, 21, 2, 'slate');
  c.rect(50, 13, 8, 4, 'ink');
  // --- egzoz borusu (kabinin arkasında) ---
  c.rect(-65, -58, 6, 68, 'fog');
  c.rect(-65, -58, 2, 68, 'paper');
  c.rect(-61, -58, 2, 68, 'steel');
  c.rect(-66, -61, 8, 3, 'steel');
  for (let i = 0; i < 7; i++) c.rect(-63, -50 + i * 8, 2, 3, 'ink');
  // arka stop
  c.rect(-64, 4, 4, 10, 'red');
  c.rect(-64, 9, 4, 2, 'amber');
  // basamak
  c.rect(-27, 13, 12, 3, 'steel'); c.rect(-27, 18, 12, 3, 'steel');
  // tekerlek yuvaları
  c.cut(RX, WY, 21.5); c.cut(FX, WY, 21.5);
  return c.outline('ink', 1);
}

/* ============================ 2) cekirge — motosiklet ===================== */
// Canvas 90×54 (30×18 mantıksal), yerel x ∈ [-45, 45], y ∈ [-24, 30]
// Tekerler: arka (-26.4, 26.4), ön (26.4, 26.4), r = 12
function makeCekirge() {
  const c = new Cv(90, 54, -45, -24);
  const RX = -26.4, FX = 26.4, WY = 26.4;
  // arka salıncak
  c.line(-8, 16, RX, WY, 5, 'ink');
  c.line(-8, 15, RX, WY - 1, 1, 'steel');
  // motor bloğu
  c.roundRect(-12, 2, 22, 16, 3, 'steel');
  c.rect(-10, 14, 18, 4, 'slate');
  c.rect(-8, 5, 14, 2, 'fog'); c.rect(-6, 9, 10, 2, 'slate');
  c.rect(-2, 12, 4, 4, 'ink');
  // egzoz
  c.line(2, 17, -34, 7, 6, 'ink');
  c.line(2, 17, -34, 7, 4, 'fog');
  c.line(2, 15, -34, 5, 1, 'paper');
  c.roundRect(-42, 2, 16, 9, 4, 'ink');
  c.roundRect(-40, 3, 13, 6, 3, 'fog');
  c.rect(-38, 4, 8, 1, 'paper');
  // ön amortisör
  c.line(18, -10, FX, WY - 1, 5, 'ink');
  c.line(18, -10, FX, WY - 1, 3, 'steel');
  c.line(17, -9, FX - 2, WY - 2, 1, 'fog');
  // şasi
  c.line(14, -8, 4, 4, 4, 'ink');
  // arka amortisör
  c.line(-22, 6, -16, 20, 4, 'ink');
  c.line(-22, 6, -16, 20, 2, 'amber');
  // çamurluklar
  c.arc(RX, WY, 13.5, 17.5, Math.PI * 1.02, Math.PI * 2.02, 'orange');
  c.arc(RX, WY, 13.5, 15.2, Math.PI * 1.02, Math.PI * 2.02, 'red');
  c.arc(RX, WY, 16.2, 17.5, Math.PI * 1.2, Math.PI * 1.8, 'amber');
  c.arc(FX, WY, 13.5, 17.5, Math.PI * 1.05, Math.PI * 2.0, 'orange');
  c.arc(FX, WY, 13.5, 15.2, Math.PI * 1.05, Math.PI * 2.0, 'red');
  c.arc(FX, WY, 16.2, 17.5, Math.PI * 1.2, Math.PI * 1.8, 'amber');
  // depo
  c.poly([[-16, -10], [2, -14], [10, -8], [8, 2], [-14, 2]], 'orange');
  c.poly([[-14, -9], [-3, -12], [-2, -8], [-13, -5]], 'amber');
  c.rect(-12, 0, 20, 3, 'red');
  // sele
  c.roundRect(-34, -10, 22, 9, 3, 'ink');
  c.rect(-32, -9, 17, 3, 'slate');
  // arka stop
  c.rect(-39, -6, 5, 5, 'red');
  // ön granaj + far
  c.poly([[14, -12], [24, -10], [26, -2], [16, 0]], 'orange');
  c.circle(24, -5, 5.5, 'ink');
  c.circle(24, -5, 4.2, 'amber');
  c.circle(23, -6, 2, 'cream');
  // gidon + ayna
  c.line(4, -18, 16, -16, 4, 'ink');
  c.line(14, -17, 17, -16, 3, 'steel');
  c.rect(4, -22, 4, 6, 'ink');
  return c.outline('ink', 1);
}

/* ============================ 3) katir — Tofaş Kartal ===================== */
// Canvas 114×66 (38×22 mantıksal), yerel x ∈ [-57, 57], y ∈ [-45, 21]
// Tekerler: arka (-38.4, 28.8), ön (38.4, 28.8), r = 14.4
function makeKatir() {
  const c = new Cv(114, 66, -57, -45);
  const RX = -38.4, FX = 38.4, WY = 28.8;
  // alt gövde (kutu hat)
  c.roundRect(-52, -10, 104, 26, 3, 'sand');
  // kabin (vagon)
  c.poly([[-46, -10], [-44, -36], [14, -36], [26, -10]], 'sand');
  c.rect(-44, -37, 58, 3, 'cream');
  // kaput
  c.poly([[26, -10], [46, -11], [52, -7], [52, 6], [26, 6]], 'sand');
  c.rect(26, -12, 21, 2, 'cream');
  // gövde ışık/gölge
  c.rect(-52, -11, 104, 2, 'cream');
  c.rect(-52, 9, 104, 7, 'tan');
  c.rect(-52, 13, 104, 3, 'brown');
  c.rect(-52, -9, 100, 2, 'fog');
  c.rect(-52, -9, 100, 1, 'paper');
  // çamurluk gölgeleri
  c.arc(RX, WY, 17.5, 20, Math.PI, Math.PI * 2, 'tan');
  c.arc(FX, WY, 17.5, 20, Math.PI, Math.PI * 2, 'tan');
  // camlar
  const glass = (x, y, w, h) => {
    c.rect(x, y, w, h, 'ink');
    c.rect(x + 1, y + 1, w - 2, h - 2, 'deep');
    c.rect(x + 2, y + 2, Math.max(2, Math.floor(w * 0.34)), 2, 'sky');
    c.rect(x + w - 7, y + h - 7, 4, 4, 'teal');
  };
  glass(-45, -33, 16, 23);   // bagaj yan camı
  glass(-27, -33, 23, 23);   // arka kapı camı
  glass(-2, -33, 17, 23);    // ön kapı camı (sürücü)
  // kapı dikişleri + kollar
  c.rect(-4, -35, 1, 44, 'brown');
  c.rect(-29, -35, 1, 44, 'brown');
  c.rect(-25, -13, 6, 2, 'ink');
  c.rect(1, -13, 6, 2, 'ink');
  // ayna
  c.rect(14, -29, 6, 6, 'ink'); c.rect(15, -28, 4, 4, 'fog');
  // ön: ızgara, far, tampon
  c.rect(47, -8, 5, 12, 'ink');
  c.rect(48, -7, 3, 3, 'fog'); c.rect(48, -3, 3, 2, 'fog');
  c.rect(44, -11, 6, 7, 'ink'); c.rect(45, -10, 4, 5, 'cream'); c.rect(45, -8, 4, 3, 'amber');
  c.roundRect(44, 5, 13, 8, 2, 'fog');
  c.rect(46, 6, 9, 2, 'paper'); c.rect(45, 10, 11, 2, 'steel');
  // arka: stop + tampon
  c.rect(-56, -7, 4, 11, 'red'); c.rect(-56, -1, 4, 3, 'amber');
  c.roundRect(-57, 5, 12, 8, 2, 'fog');
  c.rect(-55, 6, 8, 2, 'paper'); c.rect(-56, 10, 10, 2, 'steel');
  // tekerlek yuvaları
  c.cut(RX, WY, 17.5); c.cut(FX, WY, 17.5);
  return c.outline('ink', 1);
}

/* ============================ 4) ayca — Togg T10F ========================= */
// Canvas 120×63 (40×21 mantıksal), yerel x ∈ [-60, 60], y ∈ [-36, 27]
// Tekerler: arka (-41.8, 32.6), ön (41.8, 32.6), r = 19.2
function makeAyca() {
  const c = new Cv(120, 63, -60, -36);
  const RX = -41.8, FX = 41.8, WY = 32.6;
  // gövde silueti (fastback)
  c.poly([[-56, 10], [-59, 4], [-59, -4], [-54, -12], [-32, -26], [-12, -33], [4, -33], [24, -23], [34, -13], [48, -11], [56, -8], [58, 0], [56, 10], [50, 15], [-48, 15]], 'teal');
  // üst ışık çizgileri
  c.line(-54, -12, -32, -26, 2.2, 'sky');
  c.line(-32, -26, -12, -33, 2.2, 'sky');
  c.rect(-12, -34, 17, 2, 'sky');
  c.line(4, -32, 24, -22, 2.2, 'sky');
  c.line(24, -22, 34, -13, 2.2, 'sky');
  c.rect(34, -13, 14, 2, 'sky');
  c.rect(48, -12, 8, 2, 'sky');
  // alt gölge + marşpiyel
  c.rect(-54, 8, 108, 8, 'deep');
  c.rect(-46, 12, 92, 4, 'ink');
  // cam tavan / yan camlar
  c.poly([[-46, -13], [-32, -26], [-12, -32], [4, -32], [22, -23], [31, -14]], 'ink');
  c.poly([[-44, -14], [-32, -25], [-12, -31], [3, -31], [20, -23], [28, -15]], 'deep');
  // cam yansımaları
  c.poly([[-32, -24], [-26, -27], [-38, -17], [-42, -15]], 'teal');
  c.line(-28, -25, -39, -16, 1.4, 'sky');
  c.poly([[6, -28], [11, -27], [2, -17], [-1, -17]], 'teal');
  c.line(9, -27, 1, -17, 1.4, 'sky');
  // B sütunu + kapı dikişleri
  c.rect(-2, -29, 4, 16, 'teal');
  c.rect(-2, 4, 1, 9, 'deep');
  c.rect(22, -22, 1, 33, 'deep');
  c.rect(-26, 2, 1, 10, 'deep');
  // kapı kolları (gömme)
  c.rect(-8, -10, 6, 2, 'ice'); c.rect(14, -10, 6, 2, 'ice');
  // şarj kapağı
  c.roundRect(-37, -9, 9, 7, 2, 'deep'); c.rect(-34, -7, 3, 3, 'sky');
  // ön: ince LED far + alt ızgara
  c.rect(48, -10, 10, 4, 'ink'); c.rect(49, -9, 9, 2, 'ice'); c.rect(53, -9, 5, 1, 'paper');
  c.rect(51, 2, 8, 6, 'ink'); c.rect(53, 5, 7, 2, 'slate');
  // arka: tam genişlik stop + difüzör
  c.rect(-60, -9, 6, 5, 'ink'); c.rect(-59, -8, 5, 3, 'red'); c.rect(-57, -7, 3, 1, 'orange');
  c.rect(-56, 11, 8, 4, 'ink');
  // çamurluk kaplamaları
  c.arc(RX, WY, 22.5, 25.5, Math.PI, Math.PI * 2, 'deep');
  c.arc(FX, WY, 22.5, 25.5, Math.PI, Math.PI * 2, 'deep');
  // tekerlek yuvaları
  c.cut(RX, WY, 22.5); c.cut(FX, WY, 22.5);
  return c.outline('ink', 1);
}

/* --------------------------------- Yazma ---------------------------------- */
const VEHICLES = { filiz: makeFiliz, cekirge: makeCekirge, katir: makeKatir, ayca: makeAyca };
const dir = path.join(__dirname, '..', 'assets');
const shots = path.join(__dirname, '..', 'shots');
fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(shots, { recursive: true });
const made = {};
for (const name of Object.keys(VEHICLES)) {
  const cv = VEHICLES[name]();
  const file = path.join(dir, name + '.png');
  fs.writeFileSync(file, makePng(cv.w, cv.h, cv.pixels()));
  made[name] = cv;
  console.log('Yazıldı:', path.relative(path.join(__dirname, '..'), file), `${cv.w}×${cv.h} (${cv.w / 3}×${cv.h / 3} mantıksal)`);
}

// Önizleme sayfası (3× büyütme, açık gri zemin, ince ızgara)
{
  const Z = 3, names = Object.keys(made);
  let W = 0, H = 0;
  for (const n of names) { W += made[n].w * Z + 24; H = Math.max(H, made[n].h * Z); }
  W += 24; H += 48;
  const buf = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { buf[i * 4] = 196; buf[i * 4 + 1] = 204; buf[i * 4 + 2] = 214; buf[i * 4 + 3] = 255; }
  let ox = 24;
  for (const n of names) {
    const cv = made[n];
    for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) {
      const si = (y * cv.w + x) * 4; if (!cv.d[si + 3]) continue;
      for (let zy = 0; zy < Z; zy++) for (let zx = 0; zx < Z; zx++) {
        const di = ((y * Z + zy + 24) * W + (ox + x * Z + zx)) * 4;
        buf[di] = cv.d[si]; buf[di + 1] = cv.d[si + 1]; buf[di + 2] = cv.d[si + 2]; buf[di + 3] = 255;
      }
    }
    ox += cv.w * Z + 24;
  }
  const out = path.join(shots, 'vehicle_sheet.png');
  fs.writeFileSync(out, makePng(W, H, { w: W, h: H, data: buf }));
  console.log('Önizleme:', path.relative(path.join(__dirname, '..'), out), `${W}×${H}`);
}
