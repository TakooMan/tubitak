/* ============================================================================
 * 07 — TERRAIN: tohumlu prosedürel parkur (sinüs tabanı + rampa/çukur/tümsek),
 * arazi türleri, hendekler (halat köprüsü ya da önünde yay), yıldız/bayrak,
 * yakıt ve yaprak yerleşimi, dekorlar, yerel zemin gövdeleri.
 *
 * ZORLUK EĞRİSİ: parkur başında eğim azdır; 500 m'ye doğru düzenli olarak artar
 * ve 500 m'de arazinin izin verdiği en dik eğime ulaşır (bir tepe, bir çukur;
 * gidilmez değil, yalnız zor). Taban tepeleri de parçalar da bu eğriye göre
 * ölçeklenir; hiçbir yerde arazinin maxSlope sınırı aşılmaz.
 *
 * HENDEKLER: iki türlü hendek vardır; ikisinin de içinde su bulunur.
 *   bridge → hendek üstünde halattan köprü (tahtalar + halat korkuluk) vardır,
 *            üzerinden sürülerek geçilir.
 *   spring → hendek girişinin önünde yaylı sıçrama plakası vardır; araç yayın
 *            üstünden geçerken yukarı fırlatılır ve karşıya geçer.
 * ========================================================================== */
const CAT = { TERRAIN: 0x0001, CHASSIS: 0x0002, WHEEL: 0x0004 };

const Terrain = (() => {
  const C = CONFIG;
  const PPM = C.PPM;
  const L = C.sectionLengthM;
  const GP = C.gaps;
  const SEG_M = 0.15;                    // zemin gövdesi parça uzunluğu (m): daha yumuşak yüzey
  const BASE_Y = 260;                    // dünya koordinatında 0 kotunun y'si (px)
  const segBodies = new Map();           // segment indeksi → zemin gövdesi
  const gapBodies = new Map();           // hendek indeksi → [taban, (köprü tabliyesi)]
  let phases = [0, 0, 0];
  let features = [];
  let gaps = [];
  let fuels = [];
  let leaves = [];
  let decos = [];
  let stars = [];
  let flag = null;
  let initialized = false;
  let initing = false;
  let currentSeed = C.worldSeed;
  let activeKey = 'grass';

  /** Her sürüş için rastgele tohum (aynı yerlerden geçmemek için). */
  function pickSeed() {
    const s = ((Math.floor(Math.random() * 0x7fffffff) ^ (Date.now() & 0x7fffffff)) >>> 0);
    return s === 0 ? 1 : s;
  }
  /** Arazi türünü seçer: parkurun tamamı bu araziyle üretilir. */
  function setTerrain(key) {
    if (!C.terrains[key]) return false;
    activeKey = key;
    return true;
  }
  /** Yeni rastgele parkur üretir (seed verilirse o tohumla, terrainKey verilirse o araziyle). */
  function newMap(seed, terrainKey) {
    if (terrainKey !== undefined && terrainKey !== null) setTerrain(terrainKey);
    const s = (seed === undefined || seed === null) ? pickSeed() : (seed >>> 0);
    init(s === 0 ? C.worldSeed : s);
    return currentSeed;
  }

  /* ------------------------- Zorluk eğrisi (0 → 500 m) --------------------
   * rawDiff = 0 (10 m) … 1 (500 m); eğim çarpanı 0,34 → 1,00. */
  const RAW_MAX_SLOPE = 3.00 * 0.115 + 1.50 * 0.250 + 0.70 * 0.060;   // taban tepelerinin en dik eğimi (~0,762)
  function diffAt(xM) { return smooth(clamp((xM - 10) / 490, 0, 1)); }
  function slopeScaleAt(xM) { return 0.34 + 0.66 * diffAt(xM); }

  /** Taban yükselti (m): üç sinüs dalgası; ilk 11 m yumuşak başlangıç.
   *  Genlik, bulunulan mesafenin eğim çarpanıyla ve arazinin maxSlope'uyla
   *  ölçeklenir: başta küçük dalgalar, 500 m'de arazinin izin verdiği en dik
   *  taban tepeleri. Parçalara da eğim payı kalır. */
  function baseElev(x) {
    const tmax = C.terrains[activeKey].maxSlope || 0.42;
    const amp = smooth(clamp((x - 2) / 9, 0, 1)) * slopeScaleAt(x) * (0.50 * tmax / RAW_MAX_SLOPE);
    return amp * (3.00 * Math.sin(x * 0.115 + phases[0]) + 1.50 * Math.sin(x * 0.250 + phases[1]) + 0.70 * Math.sin(x * 0.060 + phases[2]));
  }
  function featureElev(x, f) {
    switch (f.type) {
      case 'ramp': {
        // Parçalı yumuşak rampa (eğim her yerde sürekli): hızlanan tırmanış →
        // sabit eğim → tepe yayı → sabit iniş → yavaşlayan dönüş.
        const X = x - f.x0;
        if (X <= 0 || X >= f.ext) return 0;
        const a = f.a, Lm = f.Lm, R = f.R, sR = f.sR;
        const x1 = a + Lm, x2 = x1 + f.spanC, x3 = x2 + Lm;
        if (X < a) return 0.5 * sR * X * X / a;
        if (X < x1) return f.hE + sR * (X - a);
        if (X < x2) {
          const phi = Math.atan(sR) - (X - x1) / R;
          return f.H - f.hC + R * (Math.cos(phi) - f.cT);
        }
        if (X < x3) return f.H - f.hC - sR * (X - x2);
        if (X < x3 + a) { const t = X - x3; return 0.5 * sR * (a - t) * (a - t) / a; }
        return 0;
      }
      case 'bump':
      case 'pit': {
        // Kosinüs tepesi/çanağı: kenarlarda ve ortada eğim sıfır (yuvarlak).
        const d = Math.abs(x - (f.x0 + f.c)) / f.w;
        if (d >= 1) return 0;
        return f.H * 0.5 * (1 + Math.cos(Math.PI * d));
      }
      case 'whoops': {
        // Art arda yuvarlak kosinüs dalgaları.
        if (x < f.x0 || x > f.x0 + f.len) return 0;
        let s = 0;
        const step = f.len / f.n;
        for (let i = 0; i < f.n; i++) {
          const c = f.x0 + (i + 0.5) * step;
          const d = Math.abs(x - c) / f.w;
          if (d < 1) s += (i % 2 === 0 ? 1 : -1) * f.H * 0.5 * (1 + Math.cos(Math.PI * d));
        }
        return s;
      }
      default: return 0;
    }
  }
  /** Ham yüzey yükseltisi (m): taban tepeleri + parçalar (hendek ve eğim sınırı yok). */
  function rawElevAt(xM) {
    let e = baseElev(xM);
    for (let i = 0; i < features.length; i++) {
      const f = features[i];
      if (xM < f.x0 - 0.2) continue;
      if (xM > f.x0 + f.ext + 0.2) continue;
      e += featureElev(xM, f);
    }
    return e;
  }

  /* ---------------- Eğim sınırlayıcı yükseklik tablosu -------------------
   * Tablo, her noktanın eğimini o noktadaki arazinin izin verdiği eğimle
   * (maxSlope × zorluk çarpanı) sınırlar: eğrinin en büyük/küçük Lipschitz
   * zarflarının ortalaması alınır (sınır içindeki yerlerde değer değişmez). */
  const HSTEP = 0.05;                    // yükseklik tablosu adımı (m): ince, yumuşak yüzey
  const heightTable = new Float64Array(Math.round(C.trackLengthM / HSTEP) + 1);
  function buildHeightTable() {
    const n = heightTable.length;
    const raw = new Float64Array(n), lo = new Float64Array(n), hi = new Float64Array(n);
    for (let i = 0; i < n; i++) raw[i] = rawElevAt(i * HSTEP);
    const limAt = (i) => (C.terrains[activeKey].maxSlope || 0.42) * slopeScaleAt(Math.min(C.trackLengthM - 1e-6, i * HSTEP)) * HSTEP;
    lo[0] = hi[0] = raw[0];
    for (let i = 1; i < n; i++) { const d = limAt(i - 1); lo[i] = Math.min(raw[i], lo[i - 1] + d); hi[i] = Math.max(raw[i], hi[i - 1] - d); }
    for (let i = n - 2; i >= 0; i--) { const d = limAt(i); lo[i] = Math.min(lo[i], lo[i + 1] + d); hi[i] = Math.max(hi[i], hi[i + 1] - d); }
    for (let i = 0; i < n; i++) heightTable[i] = 0.5 * (lo[i] + hi[i]);
    // Yumuşatma: zarfların birleşim yerlerindeki köşeleri yuvarlar. Eğim sınırı
    // korunur (dışbükey bileşim, komşu farkların sınırını aşamaz).
    const tmp = new Float64Array(n);
    for (let pass = 0; pass < 3; pass++) {
      tmp[0] = heightTable[0]; tmp[n - 1] = heightTable[n - 1];
      for (let i = 1; i < n - 1; i++) tmp[i] = 0.25 * heightTable[i - 1] + 0.5 * heightTable[i] + 0.25 * heightTable[i + 1];
      heightTable.set(tmp);
    }
  }
  function tableElev(xM) {
    const fi = xM / HSTEP, i0 = Math.min(heightTable.length - 2, Math.floor(fi)), t = fi - i0;
    return heightTable[i0] + (heightTable[i0 + 1] - heightTable[i0]) * t;
  }
  /** xM hendek içindeyse hendeği döndürür. */
  function gapAt(xM) {
    for (let i = 0; i < gaps.length; i++) {
      const g = gaps[i];
      if (xM > g.x0 && xM < g.x1) return g;
    }
    return null;
  }
  /** Sürüş yüzeyi yükseltisi (m): köprüde tabliye, hendek içinde hendek tabanı,
   *  diğer yerlerde zemin. Tekerlek teması, toplanabilirler ve fizik bunu kullanır. */
  function elevAt(xM) {
    if (!initialized && !initing) init();
    if (xM < 0) xM = 0;
    if (xM > C.trackLengthM) xM = C.trackLengthM;
    if (initing || !initialized) return rawElevAt(xM);
    const g = gapAt(xM);
    if (g) return g.type === 'bridge' ? lerp(g.eLeft, g.eRight, (xM - g.x0) / g.w) : g.floorElev;
    return tableElev(xM);
  }
  /** Zemin (toprak) yükseltisi (m): hendek içinde hendek tabanı; köprü olsa da
   *  toprak aşağıdadır. Çizim (zemin, hendek duvarı, su) bunu kullanır. */
  function soilElevAt(xM) {
    if (!initialized && !initing) init();
    if (xM < 0) xM = 0;
    if (xM > C.trackLengthM) xM = C.trackLengthM;
    if (initing || !initialized) return rawElevAt(xM);
    const g = gapAt(xM);
    if (g) return g.floorElev;
    return tableElev(xM);
  }
  /** Dünya piksel koordinatı: sürüş yüzeyinin y'si (aşağı pozitif). */
  function surfaceY(xM) { return BASE_Y - elevAt(xM) * PPM; }
  /** Dünya piksel koordinatı: zeminin y'si (hendekte taban). */
  function soilSurfaceY(xM) { return BASE_Y - soilElevAt(xM) * PPM; }
  /** Sürüş yüzeyinin eğimi (m yükselti / m yatay); pozitif = yokuş yukarı. */
  function slopeElevAt(xM) { return (elevAt(xM + 0.25) - elevAt(xM - 0.25)) / 0.5; }
  /** Tekerlek/şasi için yüzey eğimi: hendek duvarı sıçramasını saymaz.
   *  Köprüde tabliye eğimi, yaylı hendek içinde 0, hendek ağzına 0,3 m kala
   *  tablo eğimi (hendek öncesi zemin), diğer yerlerde normal yüzey eğimi. */
  function tableSlopeAt(xM) { return (tableElev(xM + 0.25) - tableElev(xM - 0.25)) / 0.5; }
  function rideSlopeAt(xM) {
    if (!initialized && !initing) init();
    if (initing || !initialized) return 0;
    if (xM < 0) xM = 0;
    if (xM > C.trackLengthM) xM = C.trackLengthM;
    const g = gapAt(xM);
    if (g) return g.type === 'bridge' ? (g.eRight - g.eLeft) / g.w : 0;
    for (let i = 0; i < gaps.length; i++) {
      const q = gaps[i];
      if (xM > q.x0 - 0.35 && xM < q.x1 + 0.35) return tableSlopeAt(xM);
    }
    return slopeElevAt(xM);
  }
  /** Dünya yüzey normali (yukarı doğru birim vektör); açı için. */
  function surfaceAngle(xM) {
    const y0 = surfaceY(xM - 0.2), y1 = surfaceY(xM + 0.2);
    return Math.atan2(y1 - y0, 0.4 * PPM);
  }

  /* ------------------------------ Parkur üretimi --------------------------- */
  function init(seed = C.worldSeed) {
    if (initing) return;
    initing = true;
    initialized = false;
    currentSeed = seed >>> 0;
    const rng = makeRng((seed ^ 0x5bf03635) >>> 0);
    phases = [rng() * TAU, rng() * TAU, rng() * TAU];

    // ---- Hendek yerleri önce belirlenir (normal parçalar onların çevresine girmez) ----
    placeGaps(seed);

    // ---- Özel parçalar (rampa, tümsek, çukur, tümsek dizisi) ----
    // Her parçanın eğimi, bulunduğu noktanın zorluk çarpanıyla ölçeklenmiş arazi
    // sınırına (maxSlope × slopeScale) göre seçilir; taban tepesinin eğimi de
    // bütçeden düşülür. Böylece eğim 500 m'ye doğru dikleşir ama aracın
    // tırmanabileceği sınırı aşmaz.
    features = [];
    let x = 14, guard = 0;
    while (x < C.trackLengthM - 10 && guard++ < 1600) {
      // Hendek bölgesine (ön hazırlık + hendek + iniş payı) denk gelen parça konmaz.
      if (gapZoneHit(x - 9, x + 14)) { x += 2.0; continue; }
      const r = rng(), r2 = rng(), r3 = rng(), r4 = rng();
      const tkey = activeKey;
      const tmax = C.terrains[tkey].maxSlope || 0.42;
      const sc = slopeScaleAt(x + 6.0);
      const tEff = tmax * sc;
      const bMaxIn = (xa, xb) => {
        let m = 0;
        for (let bx = xa; bx <= xb; bx += 0.25) {
          const bs = Math.abs((baseElev(bx + 0.25) - baseElev(bx)) / 0.25);
          if (bs > m) m = bs;
        }
        return m;
      };
      const sB = clamp(tEff - 1.05 * bMaxIn(x - 0.5, x + 13.5), 0, tEff);   // parça için kalan eğim bütçesi
      const hScale = 0.45 + 0.55 * sc;
      let f = null;
      if (r < 0.32 && sB >= 0.24) {
        // Yumuşak sıçrama rampası: yumuşak kalkış (eğim 0 → sR), sabit eğimli
        // tırmanış, tepede küçük yarıçaplı (R) yuvarlak yay ve yumuşak iniş.
        const H0 = (0.85 + r3 * 0.40) * hScale, R = 0.30, a = 0.5;
        const sR = Math.min(1.0, tEff * 1.15);
        const th = Math.atan(sR), sT = Math.sin(th), cT = Math.cos(th);
        const hE = 0.5 * sR * a, hC = R * (1 - cT);
        const Lm = clamp((H0 - hE - hC) / sR, 0.5, 3.0);
        const H = hE + sR * Lm + hC;
        const spanC = 2 * R * sT, len = a + Lm;
        f = { type: 'ramp', x0: x, len, H, a, Lm, R, sR, sT, cT, hE, hC, spanC, ext: 2 * len + spanC + 0.5 };
      } else if (r < 0.58 || (r < 0.32 && sB < 0.24)) {
        // Yumuşak tümsek: kosinüs tepesi; en dik eğim (π/2)·H/w.
        const sE = Math.max(sB, 0.05), H0 = (0.70 + r3 * 0.50) * hScale;
        const w = Math.min(8.0, (Math.PI / 2) * H0 / sE);
        const H = Math.min(H0, sE * w * 2 / Math.PI);
        f = { type: 'bump', x0: x - w, c: w, w, H, ext: 2 * w + 0.4 };
      } else if (r < 0.76) {
        // Yumuşak çukur: kosinüs çanağı (aynı eğim sınırı).
        const sE = Math.max(sB, 0.05), H0 = (0.70 + r3 * 0.50) * hScale;
        const w = Math.min(8.0, (Math.PI / 2) * H0 / sE);
        const H = Math.min(H0, sE * w * 2 / Math.PI);
        f = { type: 'pit', x0: x - w, c: w, w, H: -H, ext: 2 * w + 0.4 };
      } else if (r < 0.93) {
        // Tümsek dizisi: yuvarlak kosinüs dalgaları (sivri köşe yok).
        const n = 3 + Math.floor(r2 * 2), step = 2.2, len = n * step + 0.4, w = step * 0.5;
        const sE = Math.max(sB, 0.05);
        const H = Math.max(0.05, Math.min((0.40 + r3 * 0.22) * hScale, sE * w * 2 / Math.PI));
        f = { type: 'whoops', x0: x, len, n, H, w, ext: len + 0.8 };
      }
      const gap = 9 + r4 * 6;
      if (f) {
        features.push(f);
        x = f.x0 + f.ext + gap;
      } else {
        x += 2.5 + gap;
      }
    }

    buildHeightTable();
    initing = false;
    initialized = true;        // bundan sonra elevAt tabloyu (ve hendekleri) kullanır

    finalizeGaps();
    buildPickups(seed);
    buildDecos(seed);

    // ---- Yıldızlar (250 m, 500 m) ve bayrak (750 m) ----
    stars = C.level.starAtM.map((xm, i) => ({
      index: i, xM: xm, x: xm * PPM, y: surfaceY(xm) - 1.15 * PPM, got: false, phase: i * 1.9
    }));
    flag = { xM: C.level.flagAtM, x: C.level.flagAtM * PPM, y: surfaceY(C.level.flagAtM) - 1.0 * PPM, got: false };
  }

  /** Hendek bölgesi (ön hazırlık + hendek + iniş payı) [a, b] aralığıyla kesişiyor mu? */
  function gapZoneHit(a, b) {
    for (const g of gaps) if (a < g.x1 + g.zonePost && b > g.x0 - g.zonePre) return true;
    return false;
  }
  /** xM, bir hendek bölgesinin içinde mi? (toplanabilir ve dekor yerleşimi için) */
  function inGapZoneM(xM, pre, post) {
    for (const g of gaps) if (xM > g.x0 - pre && xM < g.x1 + post) return true;
    return false;
  }
  /** Hendekleri yerleştirir: sırayla bridge / spring (halat köprüsü / yaylı hendek).
   *  Yıldızlardan ve bayraktan uzak durur; kotlar (eLeft/eRight) tablo kurulunca
   *  finalizeGaps içinde kesinleşir. */
  function placeGaps(seed) {
    gaps = [];
    const gr = makeRng((seed ^ 0x3c6ef372) >>> 0);
    const specials = C.level.starAtM.concat([C.level.flagAtM]);
    const keep = 11;
    const maxEnd = C.level.flagAtM - keep;
    let gx = GP.firstAtM + gr() * 8;
    let gi = 0, guard = 0;
    const flip = gr() < 0.5 ? 0 : 1;
    while (gx < maxEnd - 8 && guard++ < 40) {
      const type = (((gi + flip) % 2) === 0) ? 'bridge' : 'spring';
      const w = type === 'bridge'
        ? GP.bridgeWMinM + gr() * (GP.bridgeWMaxM - GP.bridgeWMinM)
        : GP.springWMinM + gr() * (GP.springWMaxM - GP.springWMinM);
      const zonePre = type === 'spring' ? GP.padLeadM + 1.6 : 0.8;
      const zonePost = 1.4;
      if (gx - zonePre < 16 || gx + w + zonePost > maxEnd) break;
      let jumped = false;
      for (const sx of specials) {
        if (gx - zonePre < sx + keep && gx + w + zonePost > sx - keep) { gx = sx + keep + zonePre + 1.0; jumped = true; break; }
      }
      if (jumped) continue;
      gaps.push({
        index: gaps.length, type, x0: gx, x1: gx + w, w, zonePre, zonePost,
        eLeft: 0, eRight: 0, eLip: 0, floorElev: 0, waterElev: 0,
        padX: gx - GP.padLeadM, springT: -1
      });
      gi++;
      gx += w + GP.spacingMinM + gr() * (GP.spacingMaxM - GP.spacingMinM);
    }
  }
  /** Tablo kurulduktan sonra hendek kotları: iki ağız da zemine tam oturur;
   *  köprü tabliyesi iki ağız arasında düz bir eğik doğrudur. */
  function finalizeGaps() {
    for (const g of gaps) {
      g.eLeft = tableElev(g.x0 + 0.02);
      g.eRight = tableElev(g.x1 - 0.02);
      g.eLip = 0.5 * (g.eLeft + g.eRight);
      const low = Math.min(g.eLeft, g.eRight);
      g.floorElev = low - GP.depthM;
      g.waterElev = low - GP.waterDropM;
    }
  }

  /** Yakıt bidonları, yaprak kümeleri (hendek bölgeleri hariç). */
  function buildPickups(seed) {
    fuels = [];
    {
      const fr = makeRng((seed ^ 0x1f2e3d4c) >>> 0);
      let fx = C.fuel.firstAtM;
      let g = 0;
      while (fx < C.level.flagAtM - 4 && g++ < 200) {
        const xm = Math.round(fx * 10) / 10;
        if (!inGapZoneM(xm, 3.2, 3.4)) {
          fuels.push({ xM: xm, x: xm * PPM, y: surfaceY(xm) - 0.95 * PPM, yM: elevAt(xm) + 0.95, got: false, bob: fr() * TAU });
        }
        let interval = clamp(C.fuel.intervalBaseM + C.fuel.intervalGrowth * fx, C.fuel.intervalBaseM, C.fuel.intervalMaxM);
        interval += (fr() * 2 - 1) * C.fuel.jitterM;
        fx += Math.max(22, interval);
      }
    }
    leaves = [];
    {
      const lr = makeRng((seed ^ 0x77aa11bb) >>> 0);
      let lx = C.leaves.firstAtM, ci = 0, g = 0;
      while (lx < C.level.flagAtM - 3 && g++ < 400) {
        const n = C.leaves.clusterMin + Math.floor(lr() * (C.leaves.clusterMax - C.leaves.clusterMin + 1));
        const arc = (ci % 3 === 2);
        const baseH = 1.05 + lr() * 0.24;
        const span = 0.62;
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * span;
          const px = lx + off;
          if (px < 9 || px > C.level.flagAtM - 3) continue;
          if (inGapZoneM(px, 2.2, 2.2)) continue;
          let h = baseH;
          if (arc) h = 1.02 + 1.35 * Math.sin(Math.PI * (i + 0.5) / n);
          else h += 0.10 * Math.sin(i * 1.7 + ci);
          h += (lr() - 0.5) * 0.10;
          leaves.push({ xM: px, x: px * PPM, y: surfaceY(px) - h * PPM, got: false, phase: lr() * TAU });
        }
        // Kümeler hendek ve bayrak çevresinde boşluk bıraksın
        let step = C.leaves.spacingMinM + lr() * (C.leaves.spacingMaxM - C.leaves.spacingMinM);
        const probe = lx + step;
        if (inGapZoneM(probe, 2.8, 2.8)) step += 4.0;
        lx += step;
        ci++;
      }
    }
  }

  function buildDecos(seed) {
    decos = [];
    const dr = makeRng((seed ^ 0x2468ace0) >>> 0);
    const deco = C.terrains[activeKey].deco;
    if (!deco) return;
    let dx = 8 + dr() * 6;
    while (dx < C.level.flagAtM + 14) {
      if (!inGapZoneM(dx, 2.2, 2.4)) decos.push({ xM: dx, type: deco, v: dr(), terrain: activeKey });
      dx += 9 + dr() * 9;
    }
  }

  function sectionIndexAt(xM) { return Math.floor(Math.max(0, xM) / L); }
  function terrainKeyAt(xM) { return activeKey; }
  function terrainAt(xM) { return C.terrains[terrainKeyAt(xM)]; }
  function sectionStartM(xM) { return Math.floor(Math.max(0, xM) / L) * L; }
  function sectionEndM(xM) { return sectionStartM(xM) + L; }

  function resetPickups() {
    for (const f of fuels) f.got = false;
    for (const l of leaves) l.got = false;
    for (const s of stars) s.got = false;
    if (flag) flag.got = false;
    for (const g of gaps) g.springT = -1;
  }

  /* --------------------- Yerel zemin gövdeleri (Matter.js) ----------------- */
  function clearBodies(engine) {
    if (engine) {
      for (const body of segBodies.values()) Matter.Composite.remove(engine.world, body);
      for (const list of gapBodies.values()) for (const body of list) Matter.Composite.remove(engine.world, body);
    }
    segBodies.clear();
    gapBodies.clear();
  }
  /** Kamera çevresindeki zemin parçalarını ve hendek gövdelerini üretir,
   *  uzaktakileri kaldırır. Hendek içine zemin segmenti konmaz: köprü tabliyesi
   *  ya da hendek tabanı ayrı gövde olarak eklenir; hendek ağızlarındaki eğik
   *  segmentler dik duvarı oluşturur. */
  function syncBodies(engine, focusPx) {
    const focusM = focusPx / PPM;
    const i0 = Math.floor((focusM - 24) / SEG_M);
    const i1 = Math.ceil((focusM + 28) / SEG_M);
    for (const [i, body] of segBodies) {
      if (i < i0 - 4 || i > i1 + 4) {
        Matter.Composite.remove(engine.world, body);
        segBodies.delete(i);
      }
    }
    for (let i = i0; i <= i1; i++) {
      if (segBodies.has(i)) continue;
      const xa = Math.max(0, i * SEG_M), xb = Math.max(0, (i + 1) * SEG_M);
      // Ucu hendek içine giren segment zemin parçası olarak eklenmez; hendek
      // duvarları ayrıca ince düşey gövde olarak konur (kalın eğik gövdenin uç
      // yüzü yolun üstüne taşmasın diye).
      if (gapAt(xa + 1e-6) || gapAt(xb - 1e-6)) continue;
      const ya = soilSurfaceY(xa), yb = soilSurfaceY(xb);
      const dx = (xb - xa) * PPM, dy = yb - ya;
      if (dx < 1e-6) continue;
      const angle = Math.atan2(dy, dx);
      const len = Math.hypot(dx, dy) + 0.30;   // hafif bindirme: boşluk kalmasın
      const thick = 240;  // çok kalın zemin (15 m): araç hiçbir hızda gövdeden geçemez
      const mx = (xa + xb) / 2 * PPM, my = (ya + yb) / 2;
      const cx = mx + (-Math.sin(angle)) * thick / 2;
      const cy = my + (Math.cos(angle)) * thick / 2;
      const body = Matter.Bodies.rectangle(cx, cy, len, thick, {
        isStatic: true, angle, friction: 0.4, frictionStatic: 0.4, restitution: 0.02,
        label: 'terrain', collisionFilter: { category: CAT.TERRAIN, mask: 0xFFFF }
      });
      body.plugin = { seg: i };
      Matter.Composite.add(engine.world, body);
      segBodies.set(i, body);
    }
    // Hendek gövdeleri: taban (her hendek) + köprü tabliyesi (bridge)
    for (const g of gaps) {
      const want = g.x1 > focusM - 28 && g.x0 < focusM + 34;
      const has = gapBodies.has(g.index);
      if (want && !has) {
        const list = [];
        const floorTop = BASE_Y - g.floorElev * PPM;
        const floor = Matter.Bodies.rectangle(((g.x0 + g.x1) / 2) * PPM, floorTop + 24, (g.w + 0.8) * PPM, 48, {
          isStatic: true, friction: 0.6, restitution: 0.02, label: 'terrain',
          collisionFilter: { category: CAT.TERRAIN, mask: 0xFFFF }
        });
        floor.plugin = { gap: g.index, part: 'floor' };
        list.push(floor);
        // Hendek duvarları: iki ağızda ince düşey gövdeler (üstü ağız kotunda).
        for (const side of [0, 1]) {
          const wx = (side === 0 ? g.x0 * PPM - 4 : g.x1 * PPM + 4);
          const lipY = BASE_Y - (side === 0 ? g.eLeft : g.eRight) * PPM - 3;
          const h = Math.max(8, floorTop + 12 - lipY);
          const wall = Matter.Bodies.rectangle(wx, lipY + h / 2, 12, h, {
            isStatic: true, friction: 0.3, restitution: 0.02, label: 'terrain',
            collisionFilter: { category: CAT.TERRAIN, mask: 0xFFFF }
          });
          wall.plugin = { gap: g.index, part: 'wall' };
          list.push(wall);
        }
        if (g.type === 'bridge') {
          // Tabliye iki ağız arasında düz bir eğik doğrudur (zemine tam oturur):
          // eLeft → eRight. Sürüş yüzeyi (elevAt) da bu doğruyu izler.
          const xa = g.x0, xb = g.x1;
          const ya = BASE_Y - g.eLeft * PPM, yb = BASE_Y - g.eRight * PPM;
          const dx = (xb - xa) * PPM, dy = yb - ya;
          const ang = Math.atan2(dy, dx);
          const len = Math.hypot(dx, dy) + 0.4;
          const thick = 16;
          const cx = ((xa + xb) / 2) * PPM - Math.sin(ang) * thick / 2;
          const cy = (ya + yb) / 2 + Math.cos(ang) * thick / 2;
          const deck = Matter.Bodies.rectangle(cx, cy, len, thick, {
            isStatic: true, angle: ang, friction: 0.9, frictionStatic: 0.9, restitution: 0.0, label: 'bridge',
            collisionFilter: { category: CAT.TERRAIN, mask: 0xFFFF }
          });
          deck.plugin = { gap: g.index, part: 'deck' };
          list.push(deck);
        }
        for (const b of list) Matter.Composite.add(engine.world, b);
        gapBodies.set(g.index, list);
      } else if (!want && has) {
        for (const b of gapBodies.get(g.index)) Matter.Composite.remove(engine.world, b);
        gapBodies.delete(g.index);
      }
    }
  }

  init();
  return {
    init, newMap, setTerrain, elevAt, soilElevAt, surfaceY, soilSurfaceY, slopeElevAt, rideSlopeAt, surfaceAngle, terrainKeyAt, terrainAt, sectionIndexAt,
    sectionStartM, sectionEndM, resetPickups, syncBodies, clearBodies, gapAt, inGapZoneM, diffAt, slopeScaleAt,
    get seed() { return currentSeed; },
    get fuels() { return fuels; }, get leaves() { return leaves; }, get decos() { return decos; },
    get stars() { return stars; }, get flag() { return flag; },
    get features() { return features; }, get gaps() { return gaps; }, get terrainKey() { return activeKey; },
    BASE_Y, SEG_M, PPM
  };
})();
