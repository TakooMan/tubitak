/* ============================================================================
 * 07 — TERRAIN: tohumlu prosedürel parkur (sinüs tabanı + rampa/çukur/tümsek),
 * arazi türleri, yakıt/şarj ve yaprak yerleşimi, dekorlar, yerel zemin gövdeleri.
 * Parkur her sürüşte rastgele bir tohumla yeniden üretilir (newMap); aynı tohum
 * aynı parkuru verir. Eğim geçişleri YUMUŞAKTIR: rampa smoothstep eğrisiyle
 * çıkar (tepe ve dip yuvarlak), tümsek/çukur kosinüs tepesi, tümsek dizisi
 * yuvarlak dalgalardır; hiçbir yerde sivri köşe yoktur.
 * ========================================================================== */
const CAT = { TERRAIN: 0x0001, CHASSIS: 0x0002, WHEEL: 0x0004 };

const Terrain = (() => {
  const C = CONFIG;
  const PPM = C.PPM;
  const L = C.sectionLengthM;
  const SEG_M = 0.15;                    // zemin gövdesi parça uzunluğu (m): daha yumuşak yüzey
  const BASE_Y = 260;                    // dünya koordinatında 0 kotunun y'si (px)
  const segBodies = new Map();
  let phases = [0, 0, 0];
  let features = [];
  let fuels = [];
  let leaves = [];
  let decos = [];
  let initialized = false;
  let initing = false;
  let currentSeed = C.worldSeed;
  let activeKey = 'grass';       // seçilen arazi: parkur boyunca değişmez

  /** Her sürüş için rastgele tohum (aynı yerlerden geçmemek için). */
  function pickSeed() {
    const s = ((Math.floor(Math.random() * 0x7fffffff) ^ (Date.now() & 0x7fffffff)) >>> 0);
    return s === 0 ? 1 : s;
  }
  /** Arazi türünü seçer (menüdeki seçim): parkurun tamamı bu araziyle üretilir. */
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

  function init(seed = C.worldSeed) {
    if (initing) return;
    initing = true;
    initialized = false;
    currentSeed = seed >>> 0;
    const rng = makeRng((seed ^ 0x5bf03635) >>> 0);
    phases = [rng() * TAU, rng() * TAU, rng() * TAU];

    // ---- Özel parçalar (rampa, tümsek, çukur, tümsek dizisi) ----
    // DİK PARKUR: her parçanın eğimi, bulunduğu arazinin tırmanma sınırına göre
    // seçilir (CONFIG.terrains[key].maxSlope). Taban tepesinin eğimi de bütçeden
    // düşülür. Böylece yollar dikleşir ama araç dik duvara çarpıp geri kaymaz.
    features = [];
    let x = 15, guard = 0;
    while (x < C.trackLengthM - 8 && guard++ < 600) {
      const secEnd = (Math.floor(x / L) + 1) * L;
      const r = rng(), r2 = rng(), r3 = rng(), r4 = rng();
      const tkey = activeKey;
      const tmax = C.terrains[tkey].maxSlope || 0.42;
      // Parçanın oturacağı aralıktaki EN DİK taban eğimi ölçülür (tüm parça
      // alanı ~13 m'ye sığar): böylece taban + parça toplamı tmax'ı aşmaz ve
      // eğim sınırlayıcı tablo yüzeyi köşeli biçimde kesmek zorunda kalmaz.
      const bMaxIn = (xa, xb) => {
        let m = 0;
        for (let bx = xa; bx <= xb; bx += 0.25) {
          const bs = Math.abs((baseElev(bx + 0.25) - baseElev(bx)) / 0.25);
          if (bs > m) m = bs;
        }
        return m;
      };
      const sB = clamp(tmax - 1.05 * bMaxIn(x - 0.5, x + 13.5), 0, tmax);   // parça için kalan eğim bütçesi
      let f = null;
      if (r < 0.32 && sB >= 0.30) {
        // Yumuşak sıçrama rampası: yumuşak kalkış (eğim 0 → sB), sabit eğimli
        // tırmanış, tepede küçük yarıçaplı (R) yuvarlak yay (eğim +sB → −sB) ve
        // yumuşak iniş (eğim −sB → 0). Köşe yoktur; tepe yayı kısa olduğundan
        // hızlı girince tekerler yerden kesilir ve araç havalanır.
        // Rampa ham eğimi tmax'ın biraz üstünde seçilir; taban eğimi eklenince
        // eğim sınırlayıcı tablo tepeyi arazinin izin verdiği en dik eğime (tmax)
        // yumuşakça oturtur. Böylece rampa her arazide dik ve sıçratıcı olur.
        const H0 = 0.85 + r3 * 0.40, R = 0.30, a = 0.5;
        const sR = Math.min(1.0, tmax * 1.15);
        const th = Math.atan(sR), sT = Math.sin(th), cT = Math.cos(th);
        const hE = 0.5 * sR * a, hC = R * (1 - cT);
        const Lm = clamp((H0 - hE - hC) / sR, 0.5, 3.0);
        const H = hE + sR * Lm + hC;
        const spanC = 2 * R * sT, len = a + Lm;
        f = { type: 'ramp', x0: x, len, H, a, Lm, R, sR, sT, cT, hE, hC, spanC, ext: 2 * len + spanC + 0.5 };
      } else if (r < 0.56 || (r < 0.32 && sB < 0.30)) {
        // Yumuşak tümsek: kosinüs tepesi; en dik eğim (π/2)·H/w. Genişlik en çok
        // 8 m; eğim bütçesi (sB) darsa tepe alçaltılır, böylece eğim sınırı aşılmaz.
        const sE = Math.max(sB, 0.06), H0 = 0.70 + r3 * 0.50;
        const w = Math.min(8.0, (Math.PI / 2) * H0 / sE);
        const H = Math.min(H0, sE * w * 2 / Math.PI);
        f = { type: 'bump', x0: x - w, c: w, w, H, ext: 2 * w + 0.4 };
      } else if (r < 0.74) {
        // Yumuşak çukur: kosinüs çanağı (aynı eğim sınırı).
        const sE = Math.max(sB, 0.06), H0 = 0.70 + r3 * 0.50;
        const w = Math.min(8.0, (Math.PI / 2) * H0 / sE);
        const H = Math.min(H0, sE * w * 2 / Math.PI);
        f = { type: 'pit', x0: x - w, c: w, w, H: -H, ext: 2 * w + 0.4 };
      } else if (r < 0.92) {
        // Tümsek dizisi: yuvarlak kosinüs dalgaları (sivri köşe yok).
        const n = 3 + Math.floor(r2 * 2), step = 2.2, len = n * step + 0.4, w = step * 0.5;
        const sE = Math.max(sB, 0.06);
        const H = Math.max(0.06, Math.min(0.40 + r3 * 0.22, sE * w * 2 / Math.PI));
        f = { type: 'whoops', x0: x, len, n, H, w, ext: len + 0.8 };
      }
      const gap = 9 + r4 * 6;
      if (f) {
        if (f.x0 + f.ext + 1.5 > secEnd) { x = secEnd + 4.0; continue; } // parçayı bölüm sınırına taşırma
        features.push(f);
        x = f.x0 + f.ext + gap;
      } else {
        x += 2.5 + gap;
      }
    }

    buildHeightTable();

    // ---- Yakıt bidonları / şarj istasyonları ----
    fuels = [];
    {
      const fr = makeRng((seed ^ 0x1f2e3d4c) >>> 0);
      let fx = C.fuel.firstAtM;
      let g = 0;
      while (fx < C.trackLengthM - 6 && g++ < 200) {
        const xm = Math.round(fx * 10) / 10;
        fuels.push({ xM: xm, x: xm * PPM, y: surfaceY(xm) - 0.95 * PPM, yM: elevAt(xm) + 0.95, got: false, bob: fr() * TAU });
        let interval = clamp(C.fuel.intervalBaseM + C.fuel.intervalGrowth * fx, C.fuel.intervalBaseM, C.fuel.intervalMaxM);
        interval += (fr() * 2 - 1) * C.fuel.jitterM;
        fx += Math.max(22, interval);
      }
    }

    // ---- Yaprak kümeleri ----
    leaves = [];
    {
      const lr = makeRng((seed ^ 0x77aa11bb) >>> 0);
      let lx = C.leaves.firstAtM, ci = 0, g = 0;
      while (lx < C.trackLengthM - 6 && g++ < 400) {
        const n = C.leaves.clusterMin + Math.floor(lr() * (C.leaves.clusterMax - C.leaves.clusterMin + 1));
        const arc = (ci % 3 === 2);
        const baseH = 1.05 + lr() * 0.24;
        const span = 0.62;
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * span;
          const px = lx + off;
          if (px < 9 || px > C.trackLengthM - 4) continue;
          let h = baseH;
          if (arc) h = 1.02 + 1.35 * Math.sin(Math.PI * (i + 0.5) / n);
          else h += 0.10 * Math.sin(i * 1.7 + ci);
          h += (lr() - 0.5) * 0.10;
          leaves.push({ xM: px, x: px * PPM, y: surfaceY(px) - h * PPM, got: false, phase: lr() * TAU });
        }
        lx += C.leaves.spacingMinM + lr() * (C.leaves.spacingMaxM - C.leaves.spacingMinM);
        ci++;
      }
    }

    // ---- Dekorlar (çarpışmasız, arka planda çizilir) ----
    decos = [];
    {
      const dr = makeRng((seed ^ 0x2468ace0) >>> 0);
      const total = Math.ceil(C.trackLengthM / L);
      for (let s = 0; s < total; s++) {
        const key = activeKey;
        const deco = C.terrains[key].deco;
        if (!deco) continue;                      // dekoru olmayan arazi (asfalt): boş bırak
        let dx = s * L + 8 + dr() * 6;
        while (dx < (s + 1) * L - 4) {
          decos.push({ xM: dx, type: deco, v: dr(), terrain: key });
          dx += 9 + dr() * 9;
        }
      }
    }
    initialized = true;
    initing = false;
  }

  /** Taban yükselti (m): üç sinüs dalgası; ilk 11 m yumuşak başlangıç.
   *  Çok dik parkur: tepe eğimleri ~%76'ya, tipik eğim ~%36'ya çıkar; hız sınırı
   *  düşük olduğu için araç dik inişlerde kolay kaza yapar. */
  function baseElev(x) {
    const amp = smooth(clamp((x - 2) / 9, 0, 1));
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
  /** Ham yüzey yükseltisi (m): taban tepeleri + parçalar (eğim sınırlaması yok). */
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
   * Parçalar (rampa/tümsek/çukur) taban tepesinin üstüne bindiğinde yerel eğim
   * arazinin sınırının (maxSlope) üstüne çıkabiliyordu (buzda 0,6'ya kadar);
   * araç o yamaçta tutunamayıp geri kayıyor ve saplanıyordu. Tablo, her bölümün
   * eğimini maxSlope ile sınırlar: eğrinin en büyük/küçük Lipschitz zarflarının
   * ortalaması alınır (sınır içindeki yerlerde değer değişmez). */
  const HSTEP = 0.05;                    // yükseklik tablosu adımı (m): ince, yumuşak yüzey
  const heightTable = new Float64Array(Math.round(C.trackLengthM / HSTEP) + 1);
  function buildHeightTable() {
    const n = heightTable.length;
    const raw = new Float64Array(n), lo = new Float64Array(n), hi = new Float64Array(n);
    for (let i = 0; i < n; i++) raw[i] = rawElevAt(i * HSTEP);
    const limAt = (i) => (C.terrains[terrainKeyAt(Math.min(C.trackLengthM - 1e-6, i * HSTEP))].maxSlope || 0.42) * HSTEP;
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

  /** Yüzey yükseltisi (m). x<0 → 0 kabul edilir; x>parkur sonu → son kot. */
  function elevAt(xM) {
    if (!initialized && !initing) init();
    if (xM < 0) xM = 0;
    if (xM > C.trackLengthM) xM = C.trackLengthM;
    if (initing) return rawElevAt(xM);
    const fi = xM / HSTEP, i0 = Math.min(heightTable.length - 2, Math.floor(fi)), t = fi - i0;
    return heightTable[i0] + (heightTable[i0 + 1] - heightTable[i0]) * t;
  }
  /** Dünya piksel koordinatı: yüzeyin y'si (aşağı pozitif). */
  function surfaceY(xM) { return BASE_Y - elevAt(xM) * PPM; }
  /** Yüzeyin eğimi (m yükselti / m yatay); pozitif = yokuş yukarı. */
  function slopeElevAt(xM) { return (elevAt(xM + 0.25) - elevAt(xM - 0.25)) / 0.5; }
  /** Dünya yüzey normali (yukarı doğru birim vektör); açı için. */
  function surfaceAngle(xM) {
    const y0 = surfaceY(xM - 0.2), y1 = surfaceY(xM + 0.2);
    return Math.atan2(y1 - y0, 0.4 * PPM);
  }

  function sectionIndexAt(xM) { return Math.floor(Math.max(0, xM) / L); }
  function terrainKeyAt(xM) {
    return activeKey;
  }
  function terrainAt(xM) { return C.terrains[terrainKeyAt(xM)]; }
  function sectionStartM(xM) { return Math.floor(Math.max(0, xM) / L) * L; }
  function sectionEndM(xM) { return sectionStartM(xM) + L; }

  function resetPickups() {
    for (const f of fuels) f.got = false;
    for (const l of leaves) l.got = false;
  }

  /* --------------------- Yerel zemin gövdeleri (Matter.js) ----------------- */
  function clearBodies(engine) {
    if (!engine) { segBodies.clear(); return; }
    for (const body of segBodies.values()) Matter.Composite.remove(engine.world, body);
    segBodies.clear();
  }
  /** Kamera çevresindeki zemin parçalarını üretir, uzaktakileri kaldırır. */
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
      const ya = surfaceY(xa), yb = surfaceY(xb);
      const dx = (xb - xa) * PPM, dy = yb - ya;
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
  }

  init();
  return {
    init, newMap, setTerrain, elevAt, surfaceY, slopeElevAt, surfaceAngle, terrainKeyAt, terrainAt, sectionIndexAt,
    sectionStartM, sectionEndM, resetPickups, syncBodies, clearBodies, get seed() { return currentSeed; },
    get fuels() { return fuels; }, get leaves() { return leaves; }, get decos() { return decos; },
    get features() { return features; }, get terrainKey() { return activeKey; }, BASE_Y, SEG_M, PPM
  };
})();
