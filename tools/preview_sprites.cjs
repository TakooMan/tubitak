// Araç sprite önizlemesi: shots/sprites_preview.png (6× büyütme, tekerlekler + zemin çizgisi).
// Kullanım: node tools/preview_sprites.cjs
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const { CARS, build } = require('./carart.cjs');
const PALETTE = {
  ink: '#0d1321', deep: '#1d2b53', slate: '#3b3f5c', steel: '#6f7a90', fog: '#a9b4c2', paper: '#f4f4f0',
  cream: '#ffe9a8', amber: '#ffc857', orange: '#f08a24', red: '#d6453d', maroon: '#7a2230', brownD: '#39261b',
  brown: '#7a4b2a', tan: '#b5793f', sand: '#e3c078', forest: '#1e5c3a', green: '#2f8f4e', leaf: '#7fcf5a',
  leafL: '#c5ee8a', teal: '#2a7f9e', sky: '#5fc4d8', ice: '#b3e6ee', blue: '#3f6fb5', moon: '#8a8f9c'
};
const CH = { k: 'ink', d: 'deep', s: 'slate', f: 'steel', g: 'fog', w: 'paper', c: 'cream', a: 'amber', o: 'orange', r: 'red', m: 'maroon', b: 'brown', t: 'tan', n: 'sand', F: 'forest', G: 'green', l: 'leaf', L: 'leafL', T: 'teal', S: 'sky', i: 'ice', B: 'blue', u: 'moon' };
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function writePng(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

const S = 8, names = Object.keys(CARS);
const cellW = 60, cellH = 36;
const W = cellW * S * 2, H = cellH * S * 2;
const img = Buffer.alloc(W * H * 3, 30);
const put = (x, y, [r, g, b]) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; img[i] = r; img[i + 1] = g; img[i + 2] = b; };
const sky = hex('#8fb8d8');
names.forEach((name, idx) => {
  const spec = CARS[name], grid = build(name);
  const ox = (idx % 2) * cellW * S, oy = Math.floor(idx / 2) * cellH * S;
  for (let y = 0; y < cellH * S; y++) for (let x = 0; x < cellW * S; x++) put(ox + x, oy + y, sky);
  const cx = ox + Math.round(cellW * S / 2), cy = oy + Math.round((cellH - 10) * S / 2 + 6 * S);
  // zemin
  const gy = cy + Math.round((spec.wheelY + spec.wheelR) * S);
  for (let y = gy; y < oy + cellH * S; y++) for (let x = ox; x < ox + cellW * S; x++) put(x, y, hex('#3a6b35'));
  // tekerlekler
  for (const sx of [-1, 1]) {
    const wcx = cx + sx * spec.wheelX * S, wcy = cy + spec.wheelY * S, wr = spec.wheelR * S;
    for (let y = Math.floor(wcy - wr) - 1; y <= wcy + wr + 1; y++) for (let x = Math.floor(wcx - wr) - 1; x <= wcx + wr + 1; x++) {
      const d = Math.hypot(x + 0.5 - wcx, y + 0.5 - wcy);
      if (d > wr) continue;
      let c = hex('#3b3f5c');
      if (d > wr - 0.9 * S) c = hex('#0d1321');
      else if (d > wr - 2.2 * S) c = hex('#3b3f5c');
      else if (d > wr - 2.7 * S) c = hex('#0d1321');
      else if (d <= wr * 0.3) c = hex('#ffc857');
      else if (d <= wr * 0.3 + 0.95 * S) c = hex('#0d1321');
      else { const a = Math.atan2(y + 0.5 - wcy, x + 0.5 - wcx); c = (Math.abs(((a + Math.PI / 2) % (Math.PI / 4)) - Math.PI / 8) < 0.15) ? hex('#a9b4c2') : hex('#6f7a90'); }
      put(x, y, c);
    }
  }
  // gövde
  for (let r = 0; r < spec.h; r++) for (let c = 0; c < spec.w; c++) {
    const ch = grid.g[r][c]; if (ch === '.') continue;
    const col = hex(PALETTE[CH[ch]] || '#ff00ff');
    const px = cx + Math.round((c - spec.ox) * S), py = cy + Math.round((r - spec.oy) * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) put(px + x, py + y, col);
  }
  // gövde sınırı (hücre çerçevesi)
  for (let x = ox; x < ox + cellW * S; x += 1) { put(x, oy, [0, 0, 0]); put(x, oy + cellH * S - 1, [0, 0, 0]); }
  for (let y = oy; y < oy + cellH * S; y += 1) { put(ox, y, [0, 0, 0]); put(ox + cellW * S - 1, y, [0, 0, 0]); }
});
const out = path.join(__dirname, '..', 'shots', 'sprites_preview.png');
writePng(out, W, H, img);
console.log('yazıldı:', out, W + '×' + H);
