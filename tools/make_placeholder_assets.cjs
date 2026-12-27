// Yer tutucu (placeholder) araç resimleri: assets/filiz.png, cekirge.png, katir.png, ayca.png
// Şimdilik hepsi 32×32 kare kutu. Kendi çizimlerinizi aynı adla assets/ klasörüne koyun.
// Kullanım: node tools/make_placeholder_assets.cjs   (var olan dosyaların üzerine yazar)
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const SIZE = 32;
const BOXES = {
  filiz:   { fill: '#6f7a90', hi: '#a9b4c2', lo: '#3b3f5c' }, // çelik grisi
  cekirge: { fill: '#f08a24', hi: '#ffc857', lo: '#b05a12' }, // turuncu
  katir:   { fill: '#d6453d', hi: '#f08a24', lo: '#7a2230' }, // kırmızı
  ayca:    { fill: '#f4f4f0', hi: '#ffffff', lo: '#a9b4c2' }  // beyaz
};
const INK = '#0d1321';

function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 255]; }
function crc32(buf) {
  let c, table = crc32.table;
  if (!table) { table = crc32.table = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } }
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
    Buffer.from(pixels.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))
  ]);
}
function makeBox(def) {
  const px = new Uint8Array(SIZE * SIZE * 4);
  const ink = hex(INK), fill = hex(def.fill), hi = hex(def.hi), lo = hex(def.lo);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const edge = Math.min(x, y, SIZE - 1 - x, SIZE - 1 - y);
    let c = fill;
    if (edge < 2) c = ink;                                  // koyu çerçeve
    else if (edge === 2 && (y < SIZE / 2)) c = hi;          // üst-sol iç ışık
    else if (edge === 2) c = lo;                            // alt-sağ iç gölge
    px.set(c, (y * SIZE + x) * 4);
  }
  return makePng(SIZE, SIZE, px);
}

const dir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(dir, { recursive: true });
for (const name of Object.keys(BOXES)) {
  const file = path.join(dir, name + '.png');
  fs.writeFileSync(file, makeBox(BOXES[name]));
  console.log('Yazıldı:', path.relative(path.join(__dirname, '..'), file));
}
