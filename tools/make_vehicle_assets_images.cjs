// Araç resimleri: assets/src/<ad>.png (kullanıcının verdiği piksel resimler,
// 1376×768, beyaz zeminli) → assets/<ad>.png (oyunun ince piksel boyutunda,
// zemini saydam). Kullanım: node tools/make_vehicle_assets_images.cjs
//
// Görünüm korunur: resmin renkleri ve biçimi değiştirilmez; yalnız beyaz zemin
// saydam yapılır, resim oyundaki fizik ölçeğine (dingil açıklığı = wheelBase)
// alan ortalamasıyla küçültülür, oyun yönü sağa dönük değilse yatay çevrilir.
// Önizleme: shots/vehicle_sheet.png (oyun zemini üzerinde 3× büyütülmüş).
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.join(__dirname, '..');
const assetsDir = path.join(root, 'assets');
const srcDir = path.join(assetsDir, 'src');

/* ------------------------------- PNG oku/yaz ------------------------------ */
function crc32(buf) {
  let c; const table = crc32.table || (crc32.table = []);
  if (!table.length) for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; }
  c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))
  ]);
}
function decodePng(file) {
  const b = fs.readFileSync(file);
  let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p), type = b.toString('ascii', p + 4, p + 8), data = b.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; if (data[8] !== 8 || data[12] !== 0) throw new Error('PNG biçimi desteklenmiyor: ' + file); }
    else if (type === 'IDAT') idat.push(data);
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : 0;
  if (!bpp) throw new Error('PNG renk türü desteklenmiyor: ' + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp, out = new Uint8Array(w * h * 4);
  let prev = new Uint8Array(stride), cur = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i];
      const a = i >= bpp ? cur[i - bpp] : 0, up = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v;
      if (f === 0) v = x; else if (f === 1) v = x + a; else if (f === 2) v = x + up;
      else if (f === 3) v = x + ((a + up) >> 1);
      else { const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? up : c); }
      cur[i] = v & 255;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4, s = x * bpp;
      out[o] = cur[s]; out[o + 1] = cur[s + 1]; out[o + 2] = cur[s + 2]; out[o + 3] = bpp === 4 ? cur[s + 3] : 255;
    }
    const t = prev; prev = cur; cur = t;
  }
  return { w, h, data: out };
}

/* ------------------------------ Araç ayarları ----------------------------- */
// Ölçüler src/00_config.js ile aynı olmalı (dingil açıklığı, tekerlek inişi/yarıçapı).
// axles: kaynak resimde iki tekerleğin orta dikmeleri (x, piksel).
// groundY: kaynak resimde tekerleklerin yere değdiği alt çizgi (y, piksel).
// flip: kaynak resim sola dönükse true (oyunda araçlar sağa gider).
const PPM = 16, RS = 3;                          // ince piksel / metre = PPM × RS = 48
const SPECS = {
  filiz:   { wheelBase: 1.72, wheelDrop: 0.60, wheelR: 0.40, axles: [389, 1107],    groundY: 767, flip: true },
  cekirge: { wheelBase: 1.10, wheelDrop: 0.55, wheelR: 0.25, axles: [357.5, 977],   groundY: 767, flip: false },
  katir:   { wheelBase: 1.60, wheelDrop: 0.60, wheelR: 0.30, axles: [275, 1020],    groundY: 622, flip: true },
  ayca:    { wheelBase: 1.74, wheelDrop: 0.68, wheelR: 0.40, axles: [357, 944.5],  groundY: 563, flip: true }
};
const WHITE = 238;                               // bu değerden açık her kanal zemin sayılır
const HOLE_WHITE = 250;                          // kapalı saydam delikler için saf beyaz eşiği

function isNearWhite(d, i, t) { return d[i] >= t && d[i + 1] >= t && d[i + 2] >= t; }

/** Kenardan bağlantılı beyaz zemin + isteğe bağlı kapalı saf beyaz delikler. */
function backgroundMask(img, holes) {
  const { w, h, data } = img;
  const bg = new Uint8Array(w * h), st = [];
  const push = (k) => { if (!bg[k] && isNearWhite(data, k * 4, WHITE)) { bg[k] = 1; st.push(k); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (st.length) {
    const k = st.pop(), x = k % w, y = (k / w) | 0;
    if (x > 0) push(k - 1); if (x < w - 1) push(k + 1); if (y > 0) push(k - w); if (y < h - 1) push(k + w);
  }
  if (holes) {
    // Kapalı beyaz adalar (ör. teker ile çamurluk arası, şasi boşlukları): neredeyse
    // tamamı saf beyazsa saydam delik sayılır (araç gövdesindeki beyaz boyalar daha koyudur).
    const seen = new Uint8Array(w * h);
    for (let s = 0; s < w * h; s++) {
      if (bg[s] || seen[s] || !isNearWhite(data, s * 4, WHITE)) continue;
      const q = [s]; seen[s] = 1; let cnt = 0, pure = 0;
      while (q.length) {
        const k = q.pop(), x = k % w, y = (k / w) | 0; cnt++;
        if (isNearWhite(data, k * 4, HOLE_WHITE)) pure++;
        for (const nk of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, y > 0 ? k - w : -1, y < h - 1 ? k + w : -1]) {
          if (nk < 0 || seen[nk] || bg[nk] || !isNearWhite(data, nk * 4, WHITE)) continue;
          seen[nk] = 1; q.push(nk);
        }
      }
      if (pure / cnt >= 0.85) for (let k = 0; k < w * h; k++) if (seen[k]) bg[k] = 1;
    }
  }
  return bg;
}

function contentBox(img, bg, holes) {
  const { w, h, data } = img;
  const mask = backgroundMask(img, holes);
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (mask[y * w + x]) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x0, y0, x1, y1, mask };
}

/** İçerik kutusunu alan ortalamasıyla (alfa ağırlıklı) hedef boyuta küçültür.
 *  Kaynak zemin maskesi saydam sayılır; hedef piksel %50'den çok doluysa opak olur. */
function resample(img, mask, box, outW, outH) {
  const { w, data } = img;
  const cw = box.x1 - box.x0 + 1, ch = box.y1 - box.y0 + 1;
  const out = new Uint8Array(outW * outH * 4);
  for (let oy = 0; oy < outH; oy++) {
    const sy0 = box.y0 + oy * ch / outH, sy1 = box.y0 + (oy + 1) * ch / outH;
    for (let ox = 0; ox < outW; ox++) {
      const sx0 = box.x0 + ox * cw / outW, sx1 = box.x0 + (ox + 1) * cw / outW;
      let sr = 0, sg = 0, sb = 0, sa = 0, sw = 0;
      for (let y = Math.floor(sy0); y < Math.ceil(sy1); y++) {
        const wy = Math.min(y + 1, sy1) - Math.max(y, sy0); if (wy <= 0) continue;
        for (let x = Math.floor(sx0); x < Math.ceil(sx1); x++) {
          const wx = Math.min(x + 1, sx1) - Math.max(x, sx0); if (wx <= 0) continue;
          const wt = wx * wy; sw += wt;
          const k = y * w + x; if (mask[k]) continue;
          const i = k * 4; sr += data[i] * wt; sg += data[i + 1] * wt; sb += data[i + 2] * wt; sa += wt;
        }
      }
      const o = (oy * outW + ox) * 4;
      if (sa / sw < 0.45) continue;              // saydam
      out[o] = Math.round(sr / sa); out[o + 1] = Math.round(sg / sa); out[o + 2] = Math.round(sb / sa); out[o + 3] = 255;
    }
  }
  return out;
}

function flipH(rgba, w, h) {
  const out = new Uint8Array(rgba.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (y * w + x) * 4, d = (y * w + (w - 1 - x)) * 4;
    out[d] = rgba[s]; out[d + 1] = rgba[s + 1]; out[d + 2] = rgba[s + 2]; out[d + 3] = rgba[s + 3];
  }
  return out;
}

function build(name) {
  const sp = SPECS[name];
  const img = decodePng(path.join(srcDir, name + '.png'));
  const box = contentBox(img, true);
  const cw = box.x1 - box.x0 + 1, ch = box.y1 - box.y0 + 1;
  const s = (sp.wheelBase * PPM * RS) / (sp.axles[1] - sp.axles[0]);   // ince piksel / kaynak piksel
  const outW = Math.round(cw * s), outH = Math.round(ch * s);
  let rgba = resample(img, box.mask, box, outW, outH);
  // Dingil orta noktasının resmin sol kenarına uzaklığı (ince piksel)
  const midX = (sp.axles[0] + sp.axles[1]) / 2;
  let oxFine = (midX - box.x0) * s;
  if (sp.flip) { rgba = flipH(rgba, outW, outH); oxFine = outW - oxFine; }
  oxFine = Math.round(oxFine);                                          // tam sayı: çizim piksel hizalı kalsın
  const groundFine = (sp.wheelDrop + sp.wheelR) * PPM * RS;            // geom'dan yere (ince piksel)
  // geom'dan resmin üst kenarına kayma (aşağı +). Resim icinde oy = -topFine/RS
  // olarak kullanılır: çizim üstü = geom.y - oy*RS = geom.y + topFine.
  const topFine = Math.round(groundFine - outH);
  fs.writeFileSync(path.join(assetsDir, name + '.png'), encodePng(outW, outH, rgba));
  return { name, outW, outH, rgba, oxFine, topFine, ox: oxFine / RS, oy: -topFine / RS, s, box };
}

if (require.main === module) {
  const res = {};
  for (const name of Object.keys(SPECS)) {
    const r = build(name);
    res[name] = r;
    console.log(`${name}: ${r.outW}×${r.outH} ince piksel | def { w: ${(r.outW / RS).toFixed(2)}, h: ${(r.outH / RS).toFixed(2)}, ox: ${r.ox.toFixed(2)}, oy: ${r.oy.toFixed(2)} } (oxFine ${r.oxFine}, topFine ${r.topFine})`);
  }
  // Önizleme sayfası: koyu çayır zemini üzerinde 3× büyütülmüş araçlar
  const scale = 3, pad = 24, bgc = [47, 143, 78, 255];
  const totalW = Object.values(res).reduce((a, r) => a + r.outW * scale + pad, pad);
  const maxH = Math.max(...Object.values(res).map(r => r.outH * scale));
  const sheetW = totalW, sheetH = maxH + pad * 2;
  const sheet = new Uint8Array(sheetW * sheetH * 4);
  for (let i = 0; i < sheetW * sheetH; i++) { sheet[i * 4] = bgc[0]; sheet[i * 4 + 1] = bgc[1]; sheet[i * 4 + 2] = bgc[2]; sheet[i * 4 + 3] = 255; }
  let curX = pad;
  for (const name of Object.keys(res)) {
    const r = res[name], top = sheetH - pad - r.outH * scale;
    for (let y = 0; y < r.outH * scale; y++) for (let x = 0; x < r.outW * scale; x++) {
      const sx = Math.floor(x / scale), sy = Math.floor(y / scale), si = (sy * r.outW + sx) * 4;
      if (!r.rgba[si + 3]) continue;
      const di = ((top + y) * sheetW + (curX + x)) * 4;
      sheet[di] = r.rgba[si]; sheet[di + 1] = r.rgba[si + 1]; sheet[di + 2] = r.rgba[si + 2]; sheet[di + 3] = 255;
    }
    curX += r.outW * scale + pad;
  }
  fs.mkdirSync(path.join(root, 'shots'), { recursive: true });
  fs.writeFileSync(path.join(root, 'shots', 'vehicle_sheet.png'), encodePng(sheetW, sheetH, sheet));
  console.log('Önizleme: shots/vehicle_sheet.png');
}
module.exports = { encodePng, decodePng };
