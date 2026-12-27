/* ============================================================================
 * 03 — PIXEL FONT: "Perfect DOS VGA 437" (8×16 hücre, düz/kalın VGA yazı tipi)
 * Kullanıcının verdiği Perfect DOS VGA 437 Win TTF'inden 16 piksel boyunda
 * çıkarılmış bitmap glifler gömülüdür (dış font dosyası kullanılmaz).
 * Her kaynak piksel 2×2 ince piksele genişler: hücre 16×32 ince piksel,
 * karakter aralığı 18 ince piksel (VGA 9×16 hücre). Türkçe harfler
 * (Ç Ğ İ Ö Ş Ü ç ğ ı ö ş ü â î) ve simgeler (→ ← ↑ ↓ ► ◄ ▲ ▼ ● ○ ■ □ ★ ✓ ✗ …)
 * fontun kendi glifleridir. Geniş simgeler kendi doğal genişliğinde çizilir.
 * Glif kaydı: a = ilerleme (ince piksel, 1×), c = sütun sayısı (kaynak piksel),
 * h = 16 satırlık bit maskesi (soldan sağa, sütun c-1 … 0).
 * ========================================================================== */
const FONT_GLYPHS = {
  ' ': { a: 18, c: 7, h: '00000000000000000000000000000000' },
  '!': { a: 18, c: 7, h: '0000183c3c3c18181800181800000000' },
  '"': { a: 18, c: 7, h: '00666666240000000000000000000000' },
  '#': { a: 18, c: 7, h: '00000036367f3636367f363600000000' },
  '$': { a: 18, c: 7, h: '18183e6343033e606061633e18180000' },
  '%': { a: 18, c: 7, h: '00000000436330180c06636100000000' },
  '&': { a: 18, c: 7, h: '00001c36361c6e3b3333336e00000000' },
  '\'': { a: 18, c: 7, h: '000c0c0c060000000000000000000000' },
  '(': { a: 18, c: 7, h: '000030180c0c0c0c0c0c183000000000' },
  ')': { a: 18, c: 7, h: '00000c18303030303030180c00000000' },
  '*': { a: 18, c: 8, h: '0000000000663cff3c66000000000000' },
  '+': { a: 18, c: 7, h: '000000000018187e1818000000000000' },
  ',': { a: 18, c: 7, h: '0000000000000000001818180c000000' },
  '-': { a: 18, c: 7, h: '000000000000007f0000000000000000' },
  '.': { a: 18, c: 7, h: '00000000000000000000181800000000' },
  '/': { a: 18, c: 7, h: '00000000406030180c06030100000000' },
  '0': { a: 18, c: 7, h: '00001c3663636b6b6363361c00000000' },
  '1': { a: 18, c: 7, h: '0000181c1e1818181818187e00000000' },
  '2': { a: 18, c: 7, h: '00003e636030180c0603637f00000000' },
  '3': { a: 18, c: 7, h: '00003e6360603c606060633e00000000' },
  '4': { a: 18, c: 7, h: '000030383c36337f3030307800000000' },
  '5': { a: 18, c: 7, h: '00007f0303033f606060633e00000000' },
  '6': { a: 18, c: 7, h: '00001c0603033f636363633e00000000' },
  '7': { a: 18, c: 7, h: '00007f63606030180c0c0c0c00000000' },
  '8': { a: 18, c: 7, h: '00003e6363633e636363633e00000000' },
  '9': { a: 18, c: 7, h: '00003e6363637e606060301e00000000' },
  ':': { a: 18, c: 7, h: '00000000181800000018180000000000' },
  ';': { a: 18, c: 7, h: '00000000181800000018180c00000000' },
  '<': { a: 18, c: 7, h: '0000006030180c060c18306000000000' },
  '=': { a: 18, c: 7, h: '00000000007e00007e00000000000000' },
  '>': { a: 18, c: 7, h: '000000060c18306030180c0600000000' },
  '?': { a: 18, c: 7, h: '00003e63633018181800181800000000' },
  '@': { a: 18, c: 7, h: '0000003e63637b7b7b3b033e00000000' },
  'A': { a: 18, c: 7, h: '0000081c3663637f6363636300000000' },
  'B': { a: 18, c: 7, h: '00003f6666663e666666663f00000000' },
  'C': { a: 18, c: 7, h: '00003c66430303030343663c00000000' },
  'D': { a: 18, c: 7, h: '00001f36666666666666361f00000000' },
  'E': { a: 18, c: 7, h: '00007f6646161e160646667f00000000' },
  'F': { a: 18, c: 7, h: '00007f6646161e160606060f00000000' },
  'G': { a: 18, c: 7, h: '00003c664303037b6363665c00000000' },
  'H': { a: 18, c: 7, h: '0000636363637f636363636300000000' },
  'I': { a: 18, c: 7, h: '00003c18181818181818183c00000000' },
  'J': { a: 18, c: 7, h: '00007830303030303333331e00000000' },
  'K': { a: 18, c: 7, h: '0000676666361e1e3666666700000000' },
  'L': { a: 18, c: 7, h: '00000f06060606060646667f00000000' },
  'M': { a: 18, c: 7, h: '000063777f7f6b636363636300000000' },
  'N': { a: 18, c: 7, h: '000063676f7f7b736363636300000000' },
  'O': { a: 18, c: 7, h: '00003e63636363636363633e00000000' },
  'P': { a: 18, c: 7, h: '00003f6666663e060606060f00000000' },
  'Q': { a: 18, c: 7, h: '00003e6363636363636b7b3e30700000' },
  'R': { a: 18, c: 7, h: '00003f6666663e366666666700000000' },
  'S': { a: 18, c: 7, h: '00003e6363061c306063633e00000000' },
  'T': { a: 18, c: 7, h: '00007e7e5a1818181818183c00000000' },
  'U': { a: 18, c: 7, h: '00006363636363636363633e00000000' },
  'V': { a: 18, c: 7, h: '000063636363636363361c0800000000' },
  'W': { a: 18, c: 7, h: '0000636363636b6b6b7f773600000000' },
  'X': { a: 18, c: 7, h: '00006363363e1c1c3e36636300000000' },
  'Y': { a: 18, c: 7, h: '0000666666663c181818183c00000000' },
  'Z': { a: 18, c: 7, h: '00007f636130180c0643637f00000000' },
  '[': { a: 18, c: 7, h: '00003c0c0c0c0c0c0c0c0c3c00000000' },
  '\\': { a: 18, c: 7, h: '0000000103070e1c3870604000000000' },
  ']': { a: 18, c: 7, h: '00003c30303030303030303c00000000' },
  '^': { a: 18, c: 7, h: '081c3663000000000000000000000000' },
  '_': { a: 18, c: 8, h: '00000000000000000000000000ff0000' },
  '`': { a: 18, c: 7, h: '000c1830000000000000000000000000' },
  'a': { a: 18, c: 7, h: '00000000001e303e3333336e00000000' },
  'b': { a: 18, c: 7, h: '00000706061e36666666663e00000000' },
  'c': { a: 18, c: 7, h: '00000000003e63030303633e00000000' },
  'd': { a: 18, c: 7, h: '00003830303c36333333336e00000000' },
  'e': { a: 18, c: 7, h: '00000000003e637f0303633e00000000' },
  'f': { a: 18, c: 7, h: '0000386c4c0c1e0c0c0c0c1e00000000' },
  'g': { a: 18, c: 7, h: '00000000006e33333333333e30331e00' },
  'h': { a: 18, c: 7, h: '0000070606366e666666666700000000' },
  'i': { a: 18, c: 7, h: '00001818001c18181818183c00000000' },
  'j': { a: 18, c: 7, h: '00006060007060606060606066663c00' },
  'k': { a: 18, c: 7, h: '000007060666361e1e36666700000000' },
  'l': { a: 18, c: 7, h: '00001c18181818181818183c00000000' },
  'm': { a: 18, c: 7, h: '0000000000377f6b6b6b6b6300000000' },
  'n': { a: 18, c: 7, h: '00000000003b66666666666600000000' },
  'o': { a: 18, c: 7, h: '00000000003e63636363633e00000000' },
  'p': { a: 18, c: 7, h: '00000000003b66666666663e06060f00' },
  'q': { a: 18, c: 7, h: '00000000006e33333333333e30307800' },
  'r': { a: 18, c: 7, h: '00000000003b6e660606060f00000000' },
  's': { a: 18, c: 7, h: '00000000003e63061c30633e00000000' },
  't': { a: 18, c: 7, h: '0000080c0c3f0c0c0c0c6c3800000000' },
  'u': { a: 18, c: 7, h: '00000000003333333333336e00000000' },
  'v': { a: 18, c: 7, h: '00000000006363636363361c00000000' },
  'w': { a: 18, c: 7, h: '000000000063636b6b6b7f3600000000' },
  'x': { a: 18, c: 7, h: '000000000063361c1c1c366300000000' },
  'y': { a: 18, c: 7, h: '00000000006363636363637e60301f00' },
  'z': { a: 18, c: 7, h: '00000000007f33180c06637f00000000' },
  '{': { a: 18, c: 7, h: '0000701818180e181818187000000000' },
  '|': { a: 18, c: 7, h: '00001818181818181818181800000000' },
  '}': { a: 18, c: 7, h: '00000e18181870181818180e00000000' },
  '~': { a: 18, c: 7, h: '006e3b00000000000000000000000000' },
  'Ç': { a: 18, c: 7, h: '00003c66430303030343663c180e0000' },
  'Ğ': { a: 23, c: 10, h: '00000031820400600600330730630630c3b8000000000000' },
  'İ': { a: 11, c: 7, h: '00000c0c0c0c0c0c0c0c0c1e00000000' },
  'Ö': { a: 18, c: 7, h: '0063003e636363636363633e00000000' },
  'Ş': { a: 18, c: 8, h: '00006442060e3c70c0c2c27e10301000' },
  'Ü': { a: 18, c: 7, h: '00630063636363636363633e00000000' },
  'ç': { a: 18, c: 7, h: '00000000003e63030303633e180e0000' },
  'ğ': { a: 16, c: 8, h: '00002438003c6666663c027ec2826e00' },
  'ı': { a: 9, c: 7, h: '00000000000606040404040e00000000' },
  'ö': { a: 18, c: 7, h: '00006300003e63636363633e00000000' },
  'ş': { a: 12, c: 7, h: '00000000001e12061c30321e080c0c00' },
  'ü': { a: 18, c: 7, h: '00003300003333333333336e00000000' },
  'î': { a: 18, c: 7, h: '00183c66001c18181818183c00000000' },
  'â': { a: 18, c: 7, h: '00081c36001e303e3333336e00000000' },
  '−': { a: 18, c: 7, h: '00000000000000000000000000000000' },
  '—': { a: 32, c: 16, h: '00000000000000000000000000000000ffff0000000000000000000000000000' },
  '–': { a: 16, c: 8, h: '0000000000000000ff00000000000000' },
  '“': { a: 14, c: 7, h: '00002213760000000000000000000000' },
  '”': { a: 14, c: 7, h: '00007744240200000000000000000000' },
  '’': { a: 11, c: 7, h: '00000e08000000000000000000000000' },
  '°': { a: 18, c: 7, h: '001c36361c0000000000000000000000' },
  '²': { a: 18, c: 7, h: '003c6630184c7e000000000000000000' },
  '³': { a: 10, c: 7, h: '00000c040c0807000000000000000000' },
  '×': { a: 18, c: 8, h: '00000000442810384482000000000000' },
  '÷': { a: 18, c: 7, h: '000000000018007e0018000000000000' },
  '→': { a: 32, c: 15, h: '0000000000000000000010003000700070003000100000000000000000000000' },
  '←': { a: 32, c: 7, h: '0000000000080c0e0e0c080000000000' },
  '↑': { a: 16, c: 7, h: '0000181c3e0808080808080808080800' },
  '↓': { a: 16, c: 7, h: '0000080808080808080808083e1c1800' },
  '►': { a: 32, c: 13, h: '0000000c003c00fc03fc0ffc1ffc07fc01fc007c001c00040000000000000000' },
  '◄': { a: 32, c: 14, h: '000038003e003f803fe03ff83ff83ff03fc03f003c0030000000000000000000' },
  '▲': { a: 32, c: 13, h: '000000000180018003c003c007e007e00ff00ff01ff81ffc0000000000000000' },
  '▼': { a: 32, c: 13, h: '00001ffc1ff80ff00ff007e007e003c003c00180018000000000000000000000' },
  '●': { a: 19, c: 9, h: '0000000000000780fc0fe1fe0fe0fc078000000000000000' },
  '○': { a: 19, c: 9, h: '000000000000078084002102002084078000000000000000' },
  '■': { a: 18, c: 7, h: '000000007e7e7e7e7e7e7e0000000000' },
  '□': { a: 19, c: 9, h: '000000000000000102102102102102102182000000000000' },
  '★': { a: 27, c: 12, h: '0000400400c00e0ffe7fc3f01f03f0318208000000000000' },
  '✓': { a: 24, c: 11, h: '4006003001001800800c004206602c038030000000000000' },
  '✗': { a: 26, c: 11, h: '4006183101300b00e00600e00b019031820800c004000000' },
  '·': { a: 18, c: 7, h: '00000000000000180000000000000000' },
  '…': { a: 32, c: 14, h: '00000000000000000000000000000000000000002184318c0000000000000000' },
  '₂': { a: 10, c: 7, h: '00000000000000090804000f00000000' },
  '┄': { a: 32, c: 16, h: '0000000000000000000000000000fbdf00000000000000000000000000000000' },
  '≈': { a: 18, c: 7, h: '00000000006e3b006e3b000000000000' },
  '«': { a: 18, c: 7, h: '00000000006c361b366c000000000000' },
  '»': { a: 18, c: 7, h: '00000000001b366c361b000000000000' },
  '≠': { a: 18, c: 9, h: '0000000400400200300100100001ff008004004004000000' },
  '½': { a: 18, c: 7, h: '000607466636180c063b6130187c0000' },
  '≤': { a: 18, c: 7, h: '00000030180c060c1830007e00000000' },
  '↔': { a: 32, c: 15, h: '000000000000000000001008300c700e700e300c100800000000000000000000' },
  'π': { a: 18, c: 7, h: '00000000007f36363636363600000000' }
};

const FONT = (() => {
  const D = 2;                                   // 1 kaynak piksel = 2×2 ince piksel
  const SRC_ROWS = 16;
  const ROWS = SRC_ROWS * D, COLS = 7 * D;       // 32 × 14 ince piksel (normal hücre)
  const ADV = 9 * D, LINE = 30;                  // 18 ince piksel aralık; satır aralığı 30
  const compiled = {};
  const missing = new Set();

  /** Kayıt → { a (ilerleme), ink (mürekkep genişliği ince px), bits: 16 satır bit maskesi } */
  function compile(g) {
    const rows = Math.ceil(g.c / 4);
    const bits = new Int32Array(SRC_ROWS);
    let maxCol = -1;
    for (let r = 0; r < SRC_ROWS; r++) {
      const v = parseInt(g.h.slice(r * rows, (r + 1) * rows), 16) || 0;
      bits[r] = v;
      for (let c = g.c - 1; c > maxCol; c--) if ((v >> c) & 1) { maxCol = c; break; }
    }
    return { a: g.a, c: g.c, ink: maxCol < 0 ? 0 : (maxCol + 1) * D, bits };
  }
  for (const ch in FONT_GLYPHS) compiled[ch] = compile(FONT_GLYPHS[ch]);

  /** Metin genişliği (ince piksel): son glifin mürekkep genişliği kadar. */
  function width(text, scale = 1) {
    const arr = Array.from(String(text));
    if (!arr.length) return 0;
    let w = 0;
    for (let i = 0; i < arr.length; i++) {
      const g = compiled[arr[i]] || compiled['?'];
      w += (i === arr.length - 1) ? g.ink : g.a;
    }
    return w * scale;
  }
  /** Verilen ince piksel genişliğe sığan (ortalama) karakter sayısı. */
  function charsPerLine(maxWidthPx, scale = 1) {
    return Math.max(1, Math.floor((maxWidthPx + 4 * scale) / (ADV * scale)));
  }
  function resolveColor(c) { return c && c[0] === '#' ? c : P(c); }

  function drawRaw(ctx, text, x, y, color, scale) {
    const arr = Array.from(String(text));
    let cx = Math.round(x);
    const cy = Math.round(y);
    const S = D * scale, ch = SRC_ROWS * S;
    ctx.fillStyle = color;
    for (let i = 0; i < arr.length; i++) {
      const chr = arr[i];
      let g = compiled[chr];
      if (!g) {
        if (chr !== '\n' && chr !== '\r') missing.add(chr);
        g = compiled['?'];
      }
      for (let r = 0; r < SRC_ROWS; r++) {
        let v = g.bits[r];
        if (!v) continue;
        let c = 0;
        while (c < g.c) {
          if ((v >> c) & 1) {
            let c2 = c;
            // aynı satırdaki ardışık dolu pikselleri tek dikdörtgende çiz
            while (c2 + 1 < g.c && ((v >> (c2 + 1)) & 1)) c2++;
            ctx.fillRect(cx + c * S, cy + r * S, (c2 - c + 1) * S, S);
            c = c2 + 1;
          } else c++;
        }
      }
      cx += g.a * scale;
    }
    return ch;
  }

  /** Metni çizer. Koordinatlar ince pikseldir. opts: {scale, align:'left'|'center'|'right', shadow: renk, shadowOff} */
  function draw(ctx, text, x, y, color = 'paper', opts = {}) {
    const scale = opts.scale || 1;
    const col = resolveColor(color);
    if (opts.shadow) {
      const w = width(text, scale);
      let sx = x;
      if (opts.align === 'center') sx = x - w / 2;
      else if (opts.align === 'right') sx = x - w;
      const off = (opts.shadowOff !== undefined ? opts.shadowOff : 1) * 2 * scale;
      drawRaw(ctx, text, sx + off, y + off, resolveColor(opts.shadow), scale);
    }
    let px = x;
    if (opts.align === 'center') px = x - width(text, scale) / 2;
    else if (opts.align === 'right') px = x - width(text, scale);
    drawRaw(ctx, text, px, y, col, scale);
    return width(text, scale);
  }

  /** Kalın (sahte bold) başlık: karakteri 3 ince piksel sağa kaydırarak ikinci kez çizer. */
  function drawBold(ctx, text, x, y, color = 'paper', opts = {}) {
    const scale = opts.scale || 1;
    draw(ctx, text, x, y, color, opts);
    const w = width(text, scale);
    let px = x;
    if (opts.align === 'center') px = x - w / 2;
    else if (opts.align === 'right') px = x - w;
    drawRaw(ctx, text, px + 2 * scale, y, resolveColor(color), scale);
    return w;
  }

  return { ROWS, COLS, ADV, LINE, width, charsPerLine, draw, drawBold, missing, resolveColor };
})();

/** Bir metni piksel genişliğine göre satırlara böler. */
function wrapPx(text, maxWidthPx, scale = 1) {
  return wrapText(text, FONT.charsPerLine(maxWidthPx, scale));
}

/** Paragrafı çizer, sonraki satırın y koordinatını döndürür (ince piksel). */
function drawWrapped(ctx, text, x, y, maxWidth, color, lineH = 30, opts = {}) {
  const lines = wrapPx(text, maxWidth, opts.scale || 1);
  const lh = lineH;
  for (let i = 0; i < lines.length; i++) FONT.draw(ctx, lines[i], x, y + i * lh, color, opts);
  return y + lines.length * lh;
}

/** STRINGS + CONFIG içindeki tüm karakterlerin fontta tanımlı olup olmadığını döndürür. */
function findMissingFontChars(extraTexts) {
  const miss = new Set();
  const visit = (v) => {
    if (typeof v === 'string') {
      for (const ch of Array.from(v)) {
        if (ch === '\n' || ch === '\r' || ch === '\t' || ch === ' ') continue;
        if (!FONT_GLYPHS[ch]) miss.add(ch);
      }
    } else if (Array.isArray(v)) {
      for (const x of v) visit(x);
    } else if (v && typeof v === 'object') {
      for (const k in v) visit(v[k]);
    }
  };
  visit(STRINGS); visit(CONFIG);
  if (extraTexts) visit(extraTexts);
  return Array.from(miss);
}
