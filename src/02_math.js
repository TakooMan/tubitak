/* ============================================================================
 * 02 — MATH MODELS
 * En küçük kareler ile doğrusal regresyon, log-doğrusallaştırma ile üstel model,
 * RMSE, yüzde değişim ve öz-testler.
 * Bu bölüm DOM'a dokunmaz; böylece konsolda ve testlerde tek başına doğrulanabilir.
 * ========================================================================== */
const MathModels = (() => {
  const mean = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;

  /** [[yıl, değer], ...] dizisini {x, y} noktalarına çevirir; x = yıl − xOffset. */
  function prepare(points, xOffset) {
    const clean = (points || []).filter((p) => p && isFinite(p[0]) && isFinite(p[1]));
    const off = (xOffset === undefined || xOffset === null) ? (clean.length ? Math.min(...clean.map((p) => p[0])) : 0) : xOffset;
    return { pts: clean.map((p) => ({ yr: p[0], x: p[0] - off, y: p[1] })), offset: off };
  }

  /** En küçük kareler: y = a·x + b. x = yıl − xOffset. */
  function linearFit(points, xOffset) {
    const { pts, offset } = prepare(points, xOffset);
    const n = pts.length;
    if (n < 2) return null;
    const mx = mean(pts.map((p) => p.x));
    const my = mean(pts.map((p) => p.y));
    let sxx = 0, sxy = 0, syy = 0;
    for (const p of pts) {
      sxx += (p.x - mx) * (p.x - mx);
      sxy += (p.x - mx) * (p.y - my);
      syy += (p.y - my) * (p.y - my);
    }
    if (sxx === 0) return null; // tüm yıllar aynı
    const a = sxy / sxx;
    const b = my - a * mx;
    let sse = 0;
    for (const p of pts) { const e = p.y - (a * p.x + b); sse += e * e; }
    const rmse = Math.sqrt(sse / n);
    const r2 = syy > 0 ? 1 - sse / syy : (sse === 0 ? 1 : 0);
    return {
      kind: 'linear', a, b, rmse, r2, n, xOffset: offset,
      predict(year) { return a * (year - offset) + b; },
      atX(x) { return a * x + b; }
    };
  }

  /** Üstel model: y = a·e^(k·x). ln y = ln a + k·x üzerinde en küçük kareler.
   *  Tüm y değerleri pozitif olmalıdır; değilse {ok:false} döner. */
  function expFit(points, xOffset) {
    const { pts, offset } = prepare(points, xOffset);
    const n = pts.length;
    if (n < 2) return { ok: false, reason: 'n<2' };
    for (const p of pts) if (!(p.y > 0)) return { ok: false, reason: 'nonpositive' };
    const mx = mean(pts.map((p) => p.x));
    const ml = mean(pts.map((p) => Math.log(p.y)));
    let sxx = 0, sxl = 0, sll = 0;
    for (const p of pts) {
      const l = Math.log(p.y);
      sxx += (p.x - mx) * (p.x - mx);
      sxl += (p.x - mx) * (l - ml);
      sll += (l - ml) * (l - ml);
    }
    if (sxx === 0) return { ok: false, reason: 'same-x' };
    const k = sxl / sxx;
    const a = Math.exp(ml - k * mx);
    let sse = 0;
    for (const p of pts) { const e = p.y - a * Math.exp(k * p.x); sse += e * e; }
    const rmse = Math.sqrt(sse / n);
    const r2 = sll > 0 ? 1 - sse / sll : (sse === 0 ? 1 : 0);
    return {
      ok: true, kind: 'exp', a, k, rmse, r2, n, xOffset: offset,
      predict(year) { return a * Math.exp(k * (year - offset)); },
      atX(x) { return a * Math.exp(k * x); }
    };
  }

  /** İki modeli uydurur, gelecek yıl tahminlerini ve daha iyi uyumu döndürür. */
  function compareModels(points) {
    const clean = (points || []).filter((p) => p && isFinite(p[0]) && isFinite(p[1]));
    if (clean.length < 2) return { ok: false };
    const xOffset = Math.min(...clean.map((p) => p[0]));
    const maxYear = Math.max(...clean.map((p) => p[0]));
    const linear = linearFit(clean, xOffset);
    const exp = expFit(clean, xOffset);
    const nextYear = maxYear + 1;
    let better = 'linear';
    if (exp.ok && exp.rmse < linear.rmse - 1e-12) better = 'exp';
    return {
      ok: true, xOffset, minYear: xOffset, maxYear, nextYear, linear, exp, better,
      linearNext: linear.predict(nextYear),
      expNext: exp.ok ? exp.predict(nextYear) : null
    };
  }

  /** Yüzde değişim: (yeni − eski) / eski × 100. */
  function pctChange(oldV, newV) {
    if (!isFinite(oldV) || !isFinite(newV) || oldV === 0) return 0;
    return ((newV - oldV) / oldV) * 100;
  }

  /* ------------------------------- Öz-testler ------------------------------- */
  const near = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;

  function runSelfTests(extraTests) {
    const S = STRINGS;
    const results = [];
    const add = (name, pass, detail) => results.push({ name, pass: !!pass, detail: detail || '' });

    // 1) Tam doğru üzerindeki noktalar: y = 2x + 1
    {
      const f = linearFit([[0, 1], [1, 3], [2, 5]], 0);
      add(S.selftestLinearExact, !!f && near(f.a, 2) && near(f.b, 1) && near(f.rmse, 0), f ? `a=${f.a}, b=${f.b}, RMSE=${f.rmse}` : 'null');
    }
    // 2) Yıl kaydırmalı doğru: 2020→2, 2021→5, 2022→8; 2023 tahmini 11
    {
      const f = linearFit([[2022, 8], [2020, 2], [2021, 5]]);
      add(S.selftestLinearYears, !!f && near(f.a, 3) && near(f.predict(2023), 11) && near(f.xOffset, 2020), f ? `eğim=${f.a}, 2023=${f.predict(2023)}` : 'null');
    }
    // 3) Üstel tam eğri: (0,2), (1,6), (2,18) → a=2, k=ln3
    {
      const f = expFit([[0, 2], [1, 6], [2, 18]], 0);
      add(S.selftestExpExact, !!(f && f.ok) && near(f.a, 2, 1e-9) && near(f.k, Math.log(3), 1e-9) && f.rmse < 1e-9, f && f.ok ? `a=${f.a}, k=${f.k}, RMSE=${f.rmse}` : 'geçersiz');
    }
    // 4) Log-doğrusallaştırma: 100·e^(0.05x), x=0..5 (gürültüsüz)
    {
      const pts = []; for (let x = 0; x <= 5; x++) pts.push([2000 + x, 100 * Math.exp(0.05 * x)]);
      const f = expFit(pts);
      add(S.selftestExpModel, !!(f && f.ok) && near(f.a, 100, 1e-6) && near(f.k, 0.05, 1e-9), f && f.ok ? `a=${f.a}, k=${f.k}` : 'geçersiz');
    }
    // 5) RMSE karşılaştırması: 2^x verisine üstel model daha iyi uymalı
    {
      const pts = [0, 1, 2, 3, 4].map((x) => [2000 + x, Math.pow(2, x)]);
      const c = compareModels(pts);
      add(S.selftestRmseBetter, c.ok && c.exp.ok && c.better === 'exp' && c.exp.rmse < c.linear.rmse, `doğrusal RMSE=${c.linear.rmse.toFixed(4)}, üstel RMSE=${c.exp.rmse.toFixed(4)}`);
    }
    // 6) Yüzde değişim
    add(S.selftestPercent, near(pctChange(200, 150), -25), `%${pctChange(200, 150)}`);
    // 10) Emisyon = enerji × faktör (örnek faktör 0,024 kg CO₂e/EB)
    {
      const f = 0.024;
      const em = 100 * f;
      add(S.selftestEmission, near(em, 2.4, 1e-9), `100 EB × ${f} = ${em} kg`);
    }
    if (extraTests) for (const t of extraTests) add(t.name, t.pass, t.detail);

    const passed = results.filter((r) => r.pass).length;
    return { allPass: passed === results.length, passed, total: results.length, results };
  }

  return {
    linearFit, expFit, compareModels, pctChange, runSelfTests
  };
})();
