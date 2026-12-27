/* ============================================================================
 * 01 — UTIL: küçük yardımcılar, biçimlendirme, güvenli depolama, giriş ayrıştırma
 * ========================================================================== */
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);
/** Açıyı (-π, π] aralığına indirger. */
function normAngle(a) {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
}
/** Tohumlu deterministik rastgele sayı üreteci (mulberry32). Aynı tohum → aynı parkur. */
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Tamsayı hash → [0,1). Piksel dokusu ve arka plan için. */
function hash01(x, y, seed) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((seed | 0) + 17, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const deepClone = (o) => JSON.parse(JSON.stringify(o));

/* ------------------------------ Sayı biçimleme ---------------------------- */
/** Ondalık ayırıcı virgül, negatif işareti − (U+2212). */
function fmt(n, digits = 2) {
  if (!isFinite(n)) return '—';
  const neg = n < 0 && Math.abs(n) >= Math.pow(10, -digits) / 2;
  let s = Math.abs(n).toFixed(digits);
  if (digits > 0) s = s.replace(/\.?0+$/, '');
  if (s === '' || s === '-') s = '0';
  s = s.replace('.', ',');
  return (neg ? '−' : '') + s;
}
/** Sabit basamaklı, binlik ayırıcılı biçim (ör. 35.390). */
function fmtInt(n, digits = 0) {
  if (!isFinite(n)) return '—';
  const neg = n < 0;
  const parts = Math.abs(n).toFixed(digits).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '−' : '') + parts.join(',');
}
function fmtFixed(n, digits) {
  return fmtInt(n, digits);
}
const pad2 = (n) => (n < 10 ? '0' : '') + n;

/** Kullanıcının yazdığı sayıyı ayrıştırır. Virgül ondalık, nokta ondalık kabul edilir.
 *  Geçersizse null döner. */
function parseLocaleNumber(raw) {
  if (typeof raw === 'number') return isFinite(raw) ? raw : null;
  if (raw === null || raw === undefined) return null;
  let s = String(raw).trim().replace(/\s+/g, '');
  if (s === '') return null;
  s = s.replace(/\u2212/g, '-'); // görsel eksi işareti
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const v = Number(s);
  return isFinite(v) ? v : null;
}

/* ------------------------------ Güvenli depolama -------------------------- */
const Store = (() => {
  const mem = {};
  let available = false;
  try {
    const k = '__kt_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    available = true;
  } catch (e) { available = false; }
  function get(key) {
    try {
      if (available) return window.localStorage.getItem(key);
    } catch (e) { /* depolama kapalı olabilir */ }
    return Object.prototype.hasOwnProperty.call(mem, key) ? mem[key] : null;
  }
  function set(key, value) {
    mem[key] = String(value);
    try {
      if (available) { window.localStorage.setItem(key, String(value)); return true; }
    } catch (e) { /* kota ya da gizlilik hatası: bellekte kalmaya devam et */ }
    return false;
  }
  function remove(key) {
    delete mem[key];
    try { if (available) window.localStorage.removeItem(key); } catch (e) { /* yoksay */ }
  }
  return { get, set, remove, get available() { return available; } };
})();

/* ------------------------------ DOM yardımcıları -------------------------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
function el(tag, attrs = {}, html = '') {
  const node = document.createElement(tag);
  for (const k in attrs) {
    if (k === 'class') node.className = attrs[k];
    else if (k === 'text') node.textContent = attrs[k];
    else node.setAttribute(k, attrs[k]);
  }
  if (html) node.innerHTML = html;
  return node;
}
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ------------------------------ Metin sarma ------------------------------- */
/** Metni maxChars genişliğinde satırlara böler; \n korunur. */
function wrapText(text, maxChars) {
  const out = [];
  const paragraphs = String(text).split('\n');
  for (const para of paragraphs) {
    if (para === '') { out.push(''); continue; }
    const words = para.split(' ');
    let line = '';
    for (let w of words) {
      while (w.length > maxChars) {
        if (line) { out.push(line); line = ''; }
        out.push(w.slice(0, maxChars));
        w = w.slice(maxChars);
      }
      if (!line) line = w;
      else if (line.length + 1 + w.length <= maxChars) line += ' ' + w;
      else { out.push(line); line = w; }
    }
    if (line) out.push(line);
  }
  return out;
}

/** Basit Türkçe büyük harf (İ/I dönüşümü) — gerekiyorsa. */
const trUpper = (s) => String(s).replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
