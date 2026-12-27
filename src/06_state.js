/* ============================================================================
 * 06 — STATE: kayıt (yalnız localStorage, try/catch), araç yükseltme matematiği.
 * Kişisel veri toplanmaz; yalnız oyun ilerlemesi ve ayarlar tutulur.
 * ========================================================================== */
const State = (() => {
  const UK = Object.keys(CONFIG.upgrades);
  const FRONT = UK.find((k) => !['motor', 'susp', 'tire', 'yesil'].includes(k)) || 'cekir';
  const UPG_KEYS = ['motor', 'susp', 'tire', FRONT, 'yesil'];
  let save = null;

  function zeroUp() { const o = {}; for (const k of UK) o[k] = 0; return o; }
  function defaultProfile() {
    const upgrades = {};
    for (const id of CONFIG.vehicleOrder) upgrades[id] = zeroUp();
    return { leaves: 0, unlocked: ['filiz'], selected: 'filiz', terrain: CONFIG.terrainOrder[0], upgrades, bestDistance: 0, runs: 0, totalCollected: 0,
      unlockedTerrains: [CONFIG.terrainOrder[0]], terrainStars: {}, terrainFlags: {} };
  }
  function defaultSave() {
    return { v: 3, profile: defaultProfile(), settings: { sound: true, music: true, crt: true } };
  }

  const isFiniteNum = (v) => typeof v === 'number' && isFinite(v);

  function sanitizeProfile(raw) {
    const p = defaultProfile();
    if (!raw || typeof raw !== 'object') return p;
    if (isFiniteNum(raw.leaves)) p.leaves = Math.max(0, Math.floor(raw.leaves));
    if (Array.isArray(raw.unlocked)) {
      const set = new Set(['filiz']);
      for (const id of raw.unlocked) if (CONFIG.vehicles[id]) set.add(id);
      p.unlocked = CONFIG.vehicleOrder.filter((id) => set.has(id));
    }
    if (raw.upgrades && typeof raw.upgrades === 'object') {
      for (const id of CONFIG.vehicleOrder) {
        const src = raw.upgrades[id];
        if (src && typeof src === 'object') {
          for (const k of UK) {
            const lv = Number(src[k]);
            if (isFinite(lv)) p.upgrades[id][k] = clamp(Math.round(lv), 0, CONFIG.upgrades[k].maxLevel);
          }
        }
      }
    }
    p.selected = (CONFIG.vehicles[raw.selected] && p.unlocked.includes(raw.selected)) ? raw.selected : 'filiz';
    if (Array.isArray(raw.unlockedTerrains)) {
      const set = new Set([CONFIG.terrainOrder[0]]);
      for (const k of raw.unlockedTerrains) if (CONFIG.terrains[k]) set.add(k);
      // Yalnız baştan kesintisiz açık zincir geçerli (sırayla açılır).
      const chain = [];
      for (const k of CONFIG.terrainOrder) { if (set.has(k)) chain.push(k); else break; }
      p.unlockedTerrains = chain;
    }
    if (raw.terrainStars && typeof raw.terrainStars === 'object') {
      for (const k of CONFIG.terrainOrder) {
        const v = Number(raw.terrainStars[k]);
        if (isFinite(v) && v > 0) p.terrainStars[k] = clamp(Math.round(v), 0, 2);
      }
    }
    if (raw.terrainFlags && typeof raw.terrainFlags === 'object') {
      for (const k of CONFIG.terrainOrder) if (raw.terrainFlags[k]) p.terrainFlags[k] = true;
    }
    if (typeof raw.terrain === 'string' && CONFIG.terrains[raw.terrain] && p.unlockedTerrains.includes(raw.terrain)) p.terrain = raw.terrain;
    if (isFiniteNum(raw.bestDistance)) p.bestDistance = Math.max(0, raw.bestDistance);
    if (isFiniteNum(raw.runs)) p.runs = Math.max(0, Math.floor(raw.runs));
    if (isFiniteNum(raw.totalCollected)) p.totalCollected = Math.max(0, Math.floor(raw.totalCollected));
    return p;
  }

  function load() {
    save = defaultSave();
    const raw = Store.get(CONFIG.storageKey);
    if (!raw) return;
    try {
      const obj = JSON.parse(raw);
      if (obj && typeof obj === 'object') {
        save.profile = sanitizeProfile(obj.profile);
        if (obj.settings && typeof obj.settings === 'object') {
          save.settings.sound = obj.settings.sound !== false;
          save.settings.music = obj.settings.music !== false;
          save.settings.crt = obj.settings.crt !== false;
        }
      }
    } catch (e) { save = defaultSave(); }
  }
  function saveNow() {
    try { Store.set(CONFIG.storageKey, JSON.stringify(save)); } catch (e) { /* yoksay */ }
  }

  load();

  function ensureVehicleUp(profileObj, id) {
    if (!profileObj.upgrades[id]) profileObj.upgrades[id] = zeroUp();
    for (const k of UK) if (!isFiniteNum(profileObj.upgrades[id][k])) profileObj.upgrades[id][k] = 0;
    return profileObj.upgrades[id];
  }

  /** Araç + yükseltme sonrası tüm etkin değerler. */
  function statsFor(id, profileObj) {
    const v = CONFIG.vehicles[id];
    const p = profileObj || save.profile;
    const up = ensureVehicleUp(p, id);
    const U = CONFIG.upgrades;
    const torque = v.maxTorque * (1 + up.motor * U.motor.torquePerLevel);
    const topSpeed = v.topSpeed * (1 + up.motor * U.motor.speedPerLevel);
    const motorEmissionTrade = up.motor * U.motor.emissionTradePerLevel;
    const ecoEmissionCut = up.yesil * U.yesil.emissionCutPerLevel;
    const emissionFactor = v.emissionFactor * (1 + motorEmissionTrade) * (1 - ecoEmissionCut);
    const fuelCut = up.yesil * U.yesil.fuelCutPerLevel;
    const grip = v.gripBase * (1 + up.tire * U.tire.gripPerLevel);
    const stiffness = v.suspension.stiffness * (1 + up.susp * U.susp.stiffnessPerLevel);
    const damping = v.suspension.damping * (1 + up.susp * U.susp.dampingPerLevel);
    const springK = v.suspension.springK * (1 + up.susp * U.susp.stiffnessPerLevel);
    const springC = v.suspension.springC * (1 + up.susp * U.susp.dampingPerLevel);
    const frontShare = up[FRONT] * U[FRONT].frontSharePerLevel;
    return {
      id, v, up, torque,
      torquePct: up.motor * U.motor.torquePerLevel * 100,
      motorEmissionTradePct: motorEmissionTrade * 100,
      ecoEmissionCutPct: ecoEmissionCut * 100,
      fuelCutPct: fuelCut * 100,
      fuelFactor: 1 - fuelCut,
      emissionFactor,
      emissionPct: (emissionFactor / v.emissionFactor - 1) * 100, // taban araca göre
      grip, gripPct: up.tire * U.tire.gripPerLevel * 100,
      stiffness, stiffnessPct: up.susp * U.susp.stiffnessPerLevel * 100,
      damping, dampingPct: up.susp * U.susp.dampingPerLevel * 100,
      springK, springC,
      frontShare, frontSharePct: frontShare * 100,
      topSpeed, topSpeedPct: up.motor * U.motor.speedPerLevel * 100,
      wheelRadiusPx: v.wheelR * CONFIG.PPM,
      fullTankEmissionKg: v.emissionFactor * (1 + motorEmissionTrade) * (1 - ecoEmissionCut) * 100,
      refEmissionGPerKm: v.refEbPerKm * v.emissionFactor * 1000 // temsili, taban yükseltmesiz
    };
  }

  function upgradeCost(key, level) {
    const c = CONFIG.upgrades[key];
    if (!c || level >= c.maxLevel) return null;
    return Math.round(c.baseCost * Math.pow(c.growth, level));
  }

  /* --------------------------- Profil işlemleri --------------------------- */
  function selectVehicle(id) {
    const p = save.profile;
    if (!CONFIG.vehicles[id] || !p.unlocked.includes(id)) return false;
    p.selected = id;
    saveNow();
    return true;
  }
  /** Menüdeki arazi seçiciden arazi seçer (sürüş boyunca sabit kalır).
   *  Arazi ancak önceki arazinin bayrağı alındıysa (kilidi açıksa) seçilebilir. */
  function selectTerrain(key) {
    if (!CONFIG.terrains[key] || !isTerrainUnlocked(key)) return false;
    save.profile.terrain = key;
    saveNow();
    return true;
  }
  function isTerrainUnlocked(key) { return save.profile.unlockedTerrains.includes(key); }
  /** Sıradaki arazi anahtarı (son araziyse null). */
  function nextTerrain(key) {
    const i = CONFIG.terrainOrder.indexOf(key);
    return (i >= 0 && i + 1 < CONFIG.terrainOrder.length) ? CONFIG.terrainOrder[i + 1] : null;
  }
  /** Arazi sonucu: toplanan yıldızları (en iyi) kaydeder. */
  function recordTerrainStars(key, stars) {
    const p = save.profile;
    if (!CONFIG.terrains[key]) return 0;
    const st = clamp(Math.round(Number(stars) || 0), 0, 2);
    p.terrainStars[key] = Math.max(p.terrainStars[key] || 0, st);
    saveNow();
    return p.terrainStars[key];
  }
  /** Bayrak alınınca: bayrak + yıldızlar kaydedilir, sıradaki arazinin kilidi açılır.
   *  Yeni açılan arazi anahtarını (yoksa null) döndürür. */
  function completeTerrain(key, stars) {
    const p = save.profile;
    if (!CONFIG.terrains[key]) return null;
    recordTerrainStars(key, stars);
    p.terrainFlags[key] = true;
    let unlockedNext = null;
    const nx = nextTerrain(key);
    if (nx && !p.unlockedTerrains.includes(nx)) {
      p.unlockedTerrains.push(nx);
      p.unlockedTerrains = CONFIG.terrainOrder.filter((k) => p.unlockedTerrains.includes(k));
      unlockedNext = nx;
    }
    saveNow();
    return unlockedNext;
  }
  /** Konsoldan yaprak ekler (ekle 100 → cüzdana 100 yaprak). */
  function addLeaves(n) {
    const amount = Math.max(0, Math.floor(Number(n) || 0));
    if (amount <= 0) return save.profile.leaves;
    save.profile.leaves = Math.max(0, Math.floor((save.profile.leaves || 0) + amount));
    saveNow();
    return save.profile.leaves;
  }
  function unlockVehicle(id) {
    const v = CONFIG.vehicles[id];
    const p = save.profile;
    if (!v || p.unlocked.includes(id)) return false;
    if (p.leaves < v.unlockCost) return false;
    p.leaves -= v.unlockCost;
    p.unlocked.push(id);
    p.unlocked = CONFIG.vehicleOrder.filter((x) => p.unlocked.includes(x));
    ensureVehicleUp(p, id);
    p.selected = id;
    saveNow();
    return true;
  }
  function buyUpgrade(vehicleId, key) {
    const p = save.profile;
    const c = CONFIG.upgrades[key];
    if (!c || !CONFIG.vehicles[vehicleId] || !p.unlocked.includes(vehicleId)) return false;
    const up = ensureVehicleUp(p, vehicleId);
    const cost = upgradeCost(key, up[key]);
    if (cost === null || p.leaves < cost) return false;
    p.leaves -= cost;
    up[key] += 1;
    saveNow();
    return true;
  }
  /** Sürüş sonu ödülleri: yapraklar, rekor, istatistik. */
  function settleRun(earnedLeaves, distanceM) {
    const p = save.profile;
    const bonus = Math.max(0, Math.floor(earnedLeaves));
    p.leaves += bonus;
    p.runs += 1;
    p.totalCollected += bonus;
    const oldBest = p.bestDistance || 0;
    const newRecord = distanceM > oldBest + 0.5;
    if (newRecord) p.bestDistance = Math.round(distanceM * 10) / 10;
    saveNow();
    return { oldBest, newRecord, totalLeaves: p.leaves };
  }

  function resetAll() {
    save = defaultSave();
    Store.remove(CONFIG.storageKey);
  }
  function setSetting(key, val) {
    if (!(key in save.settings)) return;
    save.settings[key] = !!val;
    saveNow();
  }

  return {
    UPG_KEYS, FRONT, get profile() { return save.profile; },
    get settings() { return save.settings; },
    statsFor, upgradeCost, selectVehicle, selectTerrain, addLeaves, unlockVehicle, buyUpgrade, settleRun, resetAll,
    isTerrainUnlocked, nextTerrain, recordTerrainStars, completeTerrain,
    setSetting, saveNow, zeroUp
  };
})();
