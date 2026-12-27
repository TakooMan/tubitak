(function () {
'use strict';

/* ==================== 00_config.js ==================== */
/* ============================================================================
 * 00 — CONFIG, PALETTE, STRINGS
 * Öğretmenler ve öğrenciler oyunu değiştirmek için öncelikle bu bölümü düzenler.
 * Tüm denge sayıları buradadır; oyun kodunda sabit denge sayısı tutulmaz.
 * ========================================================================== */

/* 24 renkli özgün retro palet. Sprite haritalarında kullanılan kısa harfler:
 * k=ink d=deep s=slate f=steel g=fog w=paper c=cream a=amber o=orange r=red
 * m=maroon b=brown t=tan n=sand F=forest G=green l=leaf L=leafL T=teal S=sky
 * i=ice B=blue u=moon  ('.' = saydam) */
const PALETTE = {
  ink:    '#0d1321',
  deep:   '#1d2b53',
  slate:  '#3b3f5c',
  steel:  '#6f7a90',
  fog:    '#a9b4c2',
  paper:  '#f4f4f0',
  cream:  '#ffe9a8',
  amber:  '#ffc857',
  orange: '#f08a24',
  red:    '#d6453d',
  maroon: '#7a2230',
  brownD: '#39261b',
  brown:  '#7a4b2a',
  tan:    '#b5793f',
  sand:   '#e3c078',
  forest: '#1e5c3a',
  green:  '#2f8f4e',
  leaf:   '#7fcf5a',
  leafL:  '#c5ee8a',
  teal:   '#2a7f9e',
  sky:    '#5fc4d8',
  ice:    '#b3e6ee',
  blue:   '#3f6fb5',
  moon:   '#8a8f9c'
};
const SPRITE_CHARS = {
  k:'ink', d:'deep', s:'slate', f:'steel', g:'fog', w:'paper', c:'cream', a:'amber',
  o:'orange', r:'red', m:'maroon', b:'brown', t:'tan', n:'sand', F:'forest', G:'green',
  l:'leaf', L:'leafL', T:'teal', S:'sky', i:'ice', B:'blue', u:'moon'
};
const P = (name) => PALETTE[name] || name;

const CONFIG = {
  internalW: 384,
  internalH: 216,
  renderScale: 3,              // piksel yoğunluğu: tuval 384×3 = 1152 × 216×3 = 648 fiziksel piksel
  PPM: 16,                     // 1 metre = 16 iç piksel (fizik dünyası piksel biriminde)
  fixedDt: 1000 / 60,          // sabit fizik adımı (ms)
  maxCatchUpSteps: 4,
  gravityMS2: 9.81,
  worldSeed: 20260507,         // aynı tohum → aynı parkur
  trackLengthM: 1200,          // parkurun üretildiği toplam uzunluk (m)
  sectionLengthM: 200,         // (eski) arazi bölüm uzunluğu (m)
  /* ARAZİ İLERLEMESİ: araziler sırayla açılır (Çayır → Kar → Kum → Çamur → Buz
   * → Asfalt → Ay). Her arazide 250 m ve 500 m'de birer yıldız, 750 m'de bayrak
   * vardır. Bayrağı alınca sıradaki arazinin kilidi açılır. */
  terrainOrder: ['grass', 'snow', 'sand', 'mud', 'ice', 'asphalt', 'moon'],
  level: { starAtM: [250, 500], flagAtM: 750 },
  /* Hendekler: bazılarının üstünde halattan köprü, bazılarının önünde yay vardır.
   * Hendek derinliği ve su seviyesi (hendek ağzına göre, m). */
  gaps: {
    depthM: 2.8, waterDropM: 1.05, padLeadM: 2.6, landMarginM: 1.8,
    firstAtM: 58, spacingMinM: 58, spacingMaxM: 84,
    bridgeWMinM: 7.4, bridgeWMaxM: 9.3, springWMinM: 7.6, springWMaxM: 9.5
  },
  startX: 4,                   // başlangıç konumu (m)

  startFuel: 100,
  fuel: {
    pickupAmount: 30,          // bidon/şarj başına enerji (EB)
    firstAtM: 24,
    intervalBaseM: 28,
    intervalGrowth: 0.05,      // her metre için açılma: aralık = 28 + 0.05·x
    intervalMaxM: 48,
    jitterM: 2,
    pickupRadiusM: 0.95
  },
  leaves: {
    firstAtM: 12,
    spacingMinM: 7,
    spacingMaxM: 11,
    clusterMin: 3,
    clusterMax: 5,
    pickupRadiusM: 1.00,
    carbonOffsetKg: 0.001,     // her yaprağın karbon sayacından geri aldığı kg CO₂e
    airBonusIntervalSec: 0.1,  // her 0,1 saniye havada kalma için yaprak bonusu (1 yaprak / 0,1 sn)
    airBonusPerInterval: 1,    // her aralıkta verilen yaprak
    recordBonus: 10            // yeni mesafe rekorunda ek yaprak
  },
  tree: {
    absorptionKgPerYear: 21.77, // YER TUTUCU: bir ağacın yıllık CO₂ emilimi; resmî kaynakla doğrulanacak
    placeholder: true
  },

  /* Karbon bütçesi (emisyon sınırı): net emisyon bu değere ulaşınca sürüş biter. */
  budget: {
    kg: 6
  },

  /* Yükseltmeler: maliyet = baseCost × growth^seviye. Etkiler seviye başına. */
  upgrades: {
    motor:  { name: 'Motor',            maxLevel: 4, baseCost: 25, growth: 1.6, torquePerLevel: 0.15, speedPerLevel: 0.03, emissionTradePerLevel: 0.02 },
    susp:   { name: 'Süspansiyon',      maxLevel: 4, baseCost: 22, growth: 1.6, stiffnessPerLevel: 0.27, dampingPerLevel: 0.15 },
    tire:   { name: 'Lastikler',        maxLevel: 4, baseCost: 20, growth: 1.6, gripPerLevel: 0.12 },
    cekis:  { name: 'Dört Çeker',       maxLevel: 4, baseCost: 28, growth: 1.6, frontSharePerLevel: 0.13 },
    yesil:  { name: 'Yeşil Verimlilik', maxLevel: 4, baseCost: 30, growth: 1.6, fuelCutPerLevel: 0.07, emissionCutPerLevel: 0.08 }
  },
  upgradeOrder: ['motor', 'susp', 'tire', 'cekir', 'yesil'],

  /* Arazi türleri. grip: 0-1 arası tutuş çarpanı; gravity: yerçekimi çarpanı.
   * maxSlope: o arazide rampa/tümsek/çukur yamacının en dik eğimi (taban tepeleri
   * hariç). Araçların tırmanabildiği sınıra göre seçilir: çayır/kum/kar/Ay dik,
   * çamur orta, buz yumuşak olur; yoksa araç dik yamaçta geri kayıp takla atar.
   * Renk alanları PALETTE anahtarlarıdır. */
  terrains: {
    grass: { name: 'Çayır', grip: 0.95, gravity: 1.00, maxSlope: 0.95, top: 'leaf',  topHi: 'leafL', sub: 'green',  fill: 'brown',  fillAlt: 'brownD', speck: 'forest', rock: 'moon',  deco: 'tree' },
    asphalt: { name: 'Asfalt', grip: 1.00, gravity: 1.00, maxSlope: 0.90, top: 'steel', topHi: 'fog', sub: 'slate', fill: 'ink', fillAlt: 'deep', speck: 'fog',   rock: 'moon',  deco: null },
    sand:  { name: 'Kum',   grip: 0.70, gravity: 1.00, maxSlope: 0.82, top: 'sand',  topHi: 'cream', sub: 'tan',    fill: 'tan',    fillAlt: 'brown',  speck: 'brownD', rock: 'sand',  deco: 'cactus' },
    mud:   { name: 'Çamur', grip: 0.60, gravity: 1.00, maxSlope: 0.70, top: 'brownD', topHi: 'brown', sub: 'brown', fill: 'brownD', fillAlt: 'ink',   speck: 'tan',   rock: 'slate', deco: 'reed' },
    ice:   { name: 'Buz',   grip: 0.45, gravity: 1.00, maxSlope: 0.36, top: 'ice',   topHi: 'paper', sub: 'sky',    fill: 'teal',   fillAlt: 'blue',   speck: 'ice',   rock: 'ice',   deco: 'ice' },
    snow:  { name: 'Kar',   grip: 0.64, gravity: 1.00, maxSlope: 0.76, top: 'paper', topHi: 'paper', sub: 'fog',    fill: 'steel',  fillAlt: 'slate',  speck: 'paper', rock: 'fog',   deco: 'pine' },
    moon:  { name: 'Ay',    grip: 0.80, gravity: 0.42, maxSlope: 0.98, top: 'fog',   topHi: 'paper', sub: 'moon',   fill: 'slate',  fillAlt: 'deep',   speck: 'moon',  rock: 'steel', deco: 'rock' }
  },

  /* Temiz hava paletleri (mood 0). Karbon oranı yükseldikçe skyMoods uygulanır.
   * ÖNEMLİ: far/near (uzak ve yakın dağ siluetleri) hiçbir arazinin zemin
   * dolgu rengiyle (terrains.*.fill / fillAlt) aynı olmamalıdır; yoksa arka
   * plan tepeleri zeminle aynı renge düşer ve zemin gökyüzüne taşmış görünür. */
  skies: {
    grass: { space: false, top: 'blue',  mid: 'sky',  low: 'ice',  cloud: 'paper', sun: 'cream', far: 'teal',  near: 'slate' },
    asphalt: { space: false, top: 'blue', mid: 'sky', low: 'ice', cloud: 'paper', sun: 'cream', far: 'teal', near: 'slate' },
    sand:  { space: false, top: 'blue',  mid: 'sky',  low: 'sand', cloud: 'paper', sun: 'cream', far: 'steel', near: 'slate' },
    mud:   { space: false, top: 'slate', mid: 'teal', low: 'fog',  cloud: 'fog',   sun: 'cream', far: 'steel', near: 'slate' },
    ice:   { space: false, top: 'deep',  mid: 'blue', low: 'ice',  cloud: 'paper', sun: 'paper', far: 'steel', near: 'slate' },
    snow:  { space: false, top: 'blue',  mid: 'sky',  low: 'paper',cloud: 'paper', sun: 'paper', far: 'fog',   near: 'blue' },
    moon:  { space: true,  top: 'ink',   mid: 'deep', low: 'deep', cloud: 'steel', sun: 'paper', far: 'moon',  near: 'steel' }
  },
  /* Oyun içi gökyüzü tek palettir: her zaman mavi arka plan (gece/gündüz ya
   * da kirlilik kararması yok). */
  fixedSky: { space: false, top: 'blue', mid: 'sky', low: 'ice', cloud: 'paper', sun: 'cream', far: 'teal', near: 'slate' },
  /* Kirlilik aşamaları: [0.40, 0.70, 0.90] oranlarında devreye girer. */
  skyMoodThresholds: [0.40, 0.70, 0.90],
  skyMoods: [
    { mid: 'fog',   low: 'cream', cloud: 'fog',    sun: 'amber',  far: 'slate', near: 'ink', hazy: true },
    { top: 'slate', mid: 'steel', low: 'tan',   cloud: 'steel',  sun: 'orange', far: 'slate', near: 'ink', hazy: true },
    { top: 'maroon',mid: 'brown', low: 'sand',  cloud: 'slate',  sun: 'orange', far: 'slate', near: 'ink', hazy: true }
  ],
  /* Egzoz dumanı rengi, etkin emisyon faktörüne (kg CO₂e/EB) göre koyulaşır. */
  smokeColors: [
    { max: 0.016, color: 'fog' },
    { max: 0.024, color: 'steel' },
    { max: 0.032, color: 'slate' },
    { max: 99,    color: 'brownD' }
  ],

  /* Araçlar. Birimler: kütle kg, uzunluk m, tork N·m (tekerlek başına), hız m/s,
   * yakıt EB (Enerji Birimi; 100 EB = tam depo), emisyon kg CO₂e/EB.
   * Yeni araç eklemek için buraya bir satır ekleyip SPRITES'e çizimini koymak yeter.
   * anim: menü/garaj önizlemesindeki sallanma (bob, px), hız (rate), teker dönüşü (spin)
   *       ve motor titremesi (shake). exhaustLocal: egzozun gövde merkezine göre yeri (m).
   * artScale: oyun içinde çizilen araç resminin büyütme katı (yalnız görünüm;
   *       tekerlek altı zemin noktasından büyür, sürüş fiziği değişmez). */
  vehicles: {
    filiz: {
      name: 'Scania T730', kind: 'Dizel', tag: 'Başlangıç: dizel çekici',
      desc: 'Scania T730: 730 beygirlik V8 dizel çekici. Ağır ve çok güçlü; çok yakar, çok karbon salar.',
      unlockCost: 0, electric: false, sprite: 'filiz', badge: 'steel', artScale: 2.0,
      mass: 8.5, wheelMass: 1.6, bodyW: 2.30, bodyH: 0.56,
      com: { x: 0.06, y: -0.05 }, comMassShare: 0.28,
      wheelBase: 1.72, wheelDrop: 0.60, wheelR: 0.40,
      suspension: { stiffness: 0.07, damping: 0.07, spread: 0.34, preload: 1.0, springK: 700, springC: 34, travelUp: 0.18, travelDown: 0.26 },
      gripBase: 1.0, maxTorque: 36.0, topSpeed: 6.5, brakeRate: 0.14, reverseFactor: 0.60,
      torqueCurve: [[0, 1.0], [0.35, 0.95], [0.70, 0.65], [0.90, 0.30], [1, 0.08]],
      airDrag: { chassis: 0.0040, wheel: 0.006 },
      fuelUse: { idle: 0.62, drive: 2.55, speed: 0.11, uphill: 0.8, brake: 0.6 },
      emissionFactor: 0.030, refEbPerKm: 0.80,
      headLocal: { x: 0.55, y: -0.55 },
      exhaustLocal: { x: -1.28, y: 0.08 },
      anim: { bob: 0.9, rate: 2.0, spin: 1.8, shake: 0.8 }
    },
    cekirge: {
      name: 'Motosiklet', kind: 'Benzinli', tag: 'Hafif ve çevik',
      desc: 'İki tekerlekli, hafif ve çok çevik motosiklet. Dik yokuşta tutuş zayıf.',
      unlockCost: 750, electric: false, sprite: 'cekirge', badge: 'orange',
      mass: 1.8, wheelMass: 0.3, bodyW: 1.60, bodyH: 0.50,
      com: { x: 0.0, y: -0.05 }, comMassShare: 0.20,
      wheelBase: 1.10, wheelDrop: 0.55, wheelR: 0.25,
      suspension: { stiffness: 0.10, damping: 0.09, spread: 0.20, preload: 1.0, springK: 150, springC: 9, travelUp: 0.14, travelDown: 0.22 },
      gripBase: 0.90, maxTorque: 8.0, topSpeed: 9.0, brakeRate: 0.16, reverseFactor: 0.50, airSpinMul: 0.75,
      torqueCurve: [[0, 1.0], [0.40, 0.95], [0.75, 0.65], [0.92, 0.30], [1, 0.08]],
      airDrag: { chassis: 0.0025, wheel: 0.004 },
      fuelUse: { idle: 0.20, drive: 1.8, speed: 0.08, uphill: 0.5, brake: 0.3 },
      emissionFactor: 0.034, refEbPerKm: 0.40,
      headLocal: { x: 0.10, y: -0.55 },
      exhaustLocal: { x: -0.52, y: 0.42 },
      anim: { bob: 1.4, rate: 3.6, spin: 3.4 }
    },
    katir: {
      name: 'Tofaş Kartal', kind: 'Benzinli', tag: 'Dengeli ve güçlü',
      desc: 'Tofaş Kartal: yılların benzinli aile arabası. Dengeli ve güçlü; yokuşta kararlı.',
      unlockCost: 1500, electric: false, sprite: 'katir', badge: 'amber', artScale: 1.5,
      mass: 6.0, wheelMass: 1.0, bodyW: 1.85, bodyH: 0.50,
      com: { x: 0.02, y: -0.02 }, comMassShare: 0.26,
      wheelBase: 1.60, wheelDrop: 0.60, wheelR: 0.30,
      suspension: { stiffness: 0.08, damping: 0.08, spread: 0.30, preload: 1.0, springK: 600, springC: 30, travelUp: 0.17, travelDown: 0.25 },
      gripBase: 0.95, maxTorque: 18.0, topSpeed: 7.4, brakeRate: 0.15, reverseFactor: 0.60,
      torqueCurve: [[0, 1.0], [0.35, 0.95], [0.70, 0.65], [0.90, 0.30], [1, 0.08]],
      airDrag: { chassis: 0.0035, wheel: 0.006 },
      fuelUse: { idle: 0.33, drive: 2.3, speed: 0.11, uphill: 0.8, brake: 0.5 },
      emissionFactor: 0.038, refEbPerKm: 0.60,
      headLocal: { x: 0.20, y: -0.55 },
      exhaustLocal: { x: -1.25, y: 0.55 },
      anim: { bob: 0.9, rate: 2.4, spin: 2.4 }
    },
    ayca: {
      name: 'Togg T10F', kind: 'Elektrikli', tag: 'Elektrikli: temiz ve dengeli',
      desc: 'Togg T10F: Türkiye\'nin elektrikli fastback\'i. Sessiz ve dumansız; şarjla çalışır.',
      unlockCost: 2250, electric: true, sprite: 'ayca', badge: 'sky', artScale: 1.5,
      mass: 5.8, wheelMass: 1.3, bodyW: 1.95, bodyH: 0.48,
      com: { x: 0.02, y: 0.02 }, comMassShare: 0.30,
      wheelBase: 1.74, wheelDrop: 0.68, wheelR: 0.40,
      suspension: { stiffness: 0.065, damping: 0.07, spread: 0.34, preload: 1.0, springK: 560, springC: 30, travelUp: 0.17, travelDown: 0.25 },
      gripBase: 0.95, maxTorque: 27.0, topSpeed: 7.3, brakeRate: 0.15, reverseFactor: 0.65,
      torqueCurve: [[0, 1.0], [0.35, 0.95], [0.70, 0.65], [0.90, 0.30], [1, 0.08]],
      airDrag: { chassis: 0.0030, wheel: 0.007 },
      fuelUse: { idle: 0.30, drive: 2.7, speed: 0.12, uphill: 0.8, brake: 0.5 },
      emissionFactor: 0.012, refEbPerKm: 0.62,
      headLocal: { x: 0.05, y: -0.58 },
      anim: { bob: 0.8, rate: 2.2, spin: 2.2, glow: true }
    }
  },
  vehicleOrder: ['filiz', 'cekirge', 'katir', 'ayca'],

  /* Kamera, oyun akışı, giriş ve performans sabitleri */
  camera: { lookAheadM: 6.0, screenY: 0.60, followX: 0.16, followY: 0.085 },
  game: {
    reportIdleSec: 30,         // raporda hareketsiz kalınca menüye dön
    otherIdleSec: 75,          // diğer ekranlarda hareketsiz kalınca menüye dön
    introTutorialSec: 8,
    endDelaySec: 0.9,
    countdownSec: 3.7,         // oyun başı geri sayım: 3-2-1-BAŞLA (sn)
    /* Turbo (BOŞLUK ya da TURBO düğmesi): gazla birlikte daha çok tork ve son hız;
     * yakıt tüketimi ve karbon emisyonu bu kat kadar artar. */
    turbo: { torqueMul: 1.8, speedMul: 1.35, pushMul: 1.25, costMul: 3 },
    crashTiltRad: 1.50,        // bu açıdan fazla yatıkken kask yere değerse çöküş (~86°)
    upsideDownRad: 1.80,       // bu açıdan fazla yatık (ters) kalırsa sürüş biter (~103°)
    upsideDownStopSec: 0.25,   // ters kalma süresi (sn): bu kadar sürerse oyun biter
    landingFlipRad: 1.65,      // havadan bu açıdan fazla yatık (ters) inerse araç hemen yere çakılır (~95°)
    airGapM: 0.10,             // tekerlek bu kadar havadaysa araç havadadır
    airSpinRadPerSec: 7.0,     // havada gaz/frenle dönüş hızı (rad/s): basılı tutulursa tam takla attırır (araçta airSpinMul varsa onunla çarpılır)
    airKp: 2.2, airKd: 0.45,   // kumanda yokken havada dengeleme PD kazançları (düşük = kolay takla)
    airRescueKp: 2.6, airRescueDamp: 0.55, airRescueKd: 0.6, airDamp: 0.35,
    groundContactM: 0.14,
    tractionLoad: 1.35,        // çekiş sınırı = tutuş × m·g × bu katsayı (lastik yükü payı); dik yamaçta (gras 0,62 / Ay 0,66) dört araç da tırmanabilsin diye 1,35
    brakeDecel: 8.5,           // çimde fren yavaşlaması (m/s²); düşük tutuşta azalır
    coastDecel: 0.55,          // gaz yokken motor freni + yuvarlanma direnci (m/s²)
    speedCapFactor: 1.2,       // güvenlik sınırı: en fazla son hız × bu katsayı
    lowFuelWarn: 20,
    stuckPromptSec: 3,         // aynı yerde bu kadar saniye kalınca «Sıkıştın mı?» uyarısı çıkar
    maxParticles: 140,
    maxPopups: 12
  },
  storageKey: 'karbonTirmanisi_v1'
};

/* ----------------------------------------------------------------------------
 * STRINGS — Tüm arayüz metinleri Türkçe ve tek yerde.
 * -------------------------------------------------------------------------- */
const STRINGS = {
  gameTitle1: 'KARBON', gameTitle2: 'TIRMANIŞI',
  gameSubtitle: 'Matematikle İklimi Okumak',
  menuStart: 'BAŞLA', menuGarage: 'GARAJ', menuReset: 'SIFIRLA', menuAbout: 'HAKKINDA',
  back: 'GERİ', apply: 'UYGULA', cancel: 'VAZGEÇ',
  resetTitle: 'SIFIRLA', resetBody1: 'Tüm ilerleme, yapraklar ve yükseltmeler',
  resetBody2: 'silinsin mi?', resetYes: 'EVET, SIFIRLA', resetNo: 'VAZGEÇ',
  resetDone: 'Sıfırlandı.',
  menuBest: 'Rekor', menuWallet: 'Yaprak', menuVehicle: 'Araç', menuRecordNone: 'Rekor: henüz yok',
  menuTerrain: 'ARAZİ', terrainTitle: 'ARAZİ SEÇ', terrainLocked: 'KİLİTLİ', terrainLegend: '★ 250 m     ★ 500 m     ✓ 750 m bayrağı', terrainUnlockedReport: 'Yeni arazi açıldı: {name}', terrainAllDone: 'Tüm araziler açık!', terrainLockedPick: 'Bu arazi henüz kilitli. Önce bayrağı al.',
  aboutTitle: 'HAKKINDA', aboutPurposeTitle: 'OYUNUN AMACI',
  aboutPurpose: 'Engebeli ve giderek dikleşen yollarda devrilmeden, yakıtın bitmeden ve karbon sınırını aşmadan olabildiğince uzağa git. Yolda benzin bidonlarını bul, yaprak topla ve yapraklarla aracını geliştir. Ne kadar hızlı gidersen, o kadar çok karbon salarsın. Sınırın içinde kal.',
  aboutLearnTitle: 'NASIL KAZANIRSIN, NE ÖĞRENİRSİN?',
  aboutLearn: [
    'Uzağa git: Mesafen arttıkça sürüşün başarılı sayılır.',
    'Yakıtı yönet: Yakıt yalnızca yoldaki bidonlarla dolar. Daha hızlı ve güçlü gitmek daha çok yakıt demektir.',
    'Karbonu yönet: Karbon ayak izi, saldığın sera gazının karşılığıdır. Turbo hızı, yakıtı ve karbonu 3 katına çıkarır. Bu bir doğru orantıdır.',
    'Doğru aracı seç: Elektrikli araç sıfır emisyonlu değildir, emisyonu elektriğin üretim şekline bağlıdır. Verimli araç aynı yolda daha az karbon salar.',
    'Yaprak topla: Yaprak puan kazandırır ve karbonunu biraz dengeler, ama salımı azaltmanın yerini tutmaz.',
    'Dengede kal: Takla atarsan veya sürücünün başı yere çarparsa sürüş biter.',
    'Aracını geliştir: Motor, süspansiyon, lastik, dört çeker ve yeşil verimlilik paketini yükselt.',
    'Verini oku: Sürüş raporunda emisyon/km, mesafe ve tüketim gibi oranları yorumla.'
  ],
  aboutControlsTitle: 'KONTROLLER',
  aboutControls: 'Gaz: Sağ ok veya D. Fren: Sol ok veya A. Turbo: Boşluk veya Shift. Havadayken gaz burnu kaldırır, fren burnu indirir. Sıkışırsan E tuşuna basıp sürüşü bitirebilirsin.',
  aboutProjectTitle: 'HAKKINDA',
  aboutProject: 'Karbon Tırmanışı, küresel ısınma ve karbon ayak izini oyunla anlatmak için tasarlanmış bir TÜBİTAK 4006-B projesidir. Oyun kişisel veri toplamaz ve internet bağlantısı gerektirmez.',
  aboutPage: 'Sayfa {a}/{b}', aboutPrev: '◄ ÖNCEKİ', aboutNext: 'SONRAKİ ►',
  menuSettingsSound: 'SES', menuSettingsMusic: 'MÜZİK', menuSettingsCRT: 'CRT',
  consoleTitle: 'KONSOL', consoleHint: 'Komut: ekle 100 · Kapat: ESC',
  consoleAdded: '{n} yaprak eklendi. Cüzdan: {total} yaprak.',
  consoleUsage: 'Kullanım: ekle 100',
  consoleUnknown: 'Bilinmeyen komut. Kullanım: ekle 100',
  menuSoundHint: 'SES İÇİN EKRANA DOKUN', menuSoundOff: 'SES KAPALI — SAĞ ÜSTTEN AÇ',
  on: 'AÇIK', off: 'KAPALI',
  garageTitle: 'GARAJ', garageUpgrades: 'YÜKSELTMELER', garageLocked: 'KİLİTLİ',
  garageUnlock: 'AÇ', garageSelect: 'SEÇ', garageSelected: 'SEÇİLİ', garageMax: 'MAX',
  garageNotEnough: 'Yeterli yaprak yok', garageBought: 'Yükseltildi!', garageUnlocked: 'Araç açıldı!',
  garageTorque: 'Tork', garageSpeed: 'Son hız', garageGrip: 'Tutuş', garageEmission: 'Emisyon',
  garageFuelTank: 'Depo', garageWheel: 'Tekerlek',
  garageHint: 'Yaprak topla, aracını yükselt. Motor gücü emisyonu artırır; Yeşil paket azaltır.',
  garageStatSpeedUnit: 'm/s', garageStatEmissionUnit: 'kg/100 EB',
  stuckRescued: 'Kurtarıldı: biraz geri alındı.',
  stuckPrompt: 'SIKIŞTIN MI? KURTAR (E)',

  // Oyun içi
  hudEnergy: 'YAKIT', hudCarbon: 'KARBON', hudDistance: 'MESAFE', hudLeaves: 'YAPRAK', hudSpeed: 'HIZ',
  pedalBrake: 'FREN', pedalGas: 'GAZ', pedalTurbo: 'TURBO',
  tutorial: 'SAĞ: GAZ · SOL: FREN · BOŞLUK: TURBO (3× YAKIT/KARBON)',
  pauseTitle: 'DURAKLATILDI', pauseResume: 'DEVAM', pauseRestart: 'YENİDEN BAŞLAT', pauseGarage: 'GARAJ', pauseMenu: 'MENÜ',
  pauseHint: 'Devam etmek için P / ESC veya DEVAM.',
  fuelLow: 'ENERJİ AZ!', carbonWarn: 'BÜTÇE DOLUYOR!', noFuel: 'ENERJİ BİTTİ',
  pickupFuel: '+{n} EB', pickupCharge: '+{n} EB ŞARJ', pickupLeaf: '+{n} YAPRAK', pickupStar: '★ YILDIZ!', pickupFlag: 'BAYRAK!', waterSplash: 'ŞLAP!',
  leafOffsetPopup: '−{v} kg CO₂',
  endingCrash: 'KASK ÇARPTI!', endingFlip: 'TERS DÖNDÜ!', endingFuel: 'ENERJİ BİTTİ!', endingCarbon: 'BÜTÇE AŞILDI!', endingFinish: 'BİTİŞ!',
  finishBanner: 'BİTİŞ',

  // Rapor
  reportTitle: 'SÜRÜŞ RAPORU',
  reportReasons: {
    crash: 'Kask yere çarptı', flip: 'Araç ters döndü', fuel: 'Enerji bitip araç durdu',
    carbon: 'Karbon bütçesi aşıldı', finish: 'Bayrak alındı, arazi tamamlandı'
  },
  reportNewRecord: 'YENİ REKOR!', reportVehicle: 'Araç', reportDistance: 'Mesafe', reportTime: 'Süre',
  reportLeaves: 'Toplanan yaprak', reportAir: 'Havada', reportRecordBonus: 'Rekor bonusu',
  reportMaxSpeed: 'En yüksek hız', reportAirBonus: 'Hava bonusu', reportWallet: 'Cüzdan',
  reportAirRate: 'Oran: 0,1 sn = 1 yaprak',
  reportInfoScore: 'BİLGİ PUANI', reportAwarded: 'cüzdana eklendi', reportWinner: 'Parkur tamamlandı!',
  reportCalcTitle: 'HESAP',
  reportStep1: '1) Hava bonusu = {air} sn ÷ 0,1 sn = {bonus} yaprak',
  reportStep2: '2) Bilgi puanı = {leaves} + {bonus} + {rec} = {info} yaprak',
  reportStep3: 'Kazanılan yapraklar cüzdana eklendi: cüzdan = {total} yaprak',
  reportAgain: 'TEKRAR OYNA', reportMenu: 'MENÜ', reportAuto: 'Otomatik menü: {n} sn',
  reportFlag: 'Bayrak', reportStars: 'Yıldız',

  // Öz-test
  selfTestHeader: 'MATEMATİK ÖZ-TESTİ',
  selftestLinearExact: 'Doğrusal regresyon (tam doğru): eğim 2, kesişim 1, RMSE 0',
  selftestLinearYears: 'Doğrusal regresyon (yıl kaydırmalı): 2023 tahmini 11',
  selftestExpExact: 'Üstel model (tam eğri): a=2, k=ln3, RMSE≈0',
  selftestExpModel: 'Üstel model log-doğrusallaştırma: k ve a doğru',
  selftestRmseBetter: 'RMSE karşılaştırması: doğru modele daha küçük RMSE',
  selftestPercent: 'Yüzde değişim: 200→150 = −%25',
  selftestEmission: 'Emisyon = enerji × faktör: 100 EB × 0,024 = 2,4 kg',
  selftestFont: 'Piksel yazı tipi: tüm arayüz karakterleri tanımlı',
  selftestOk: 'GEÇTİ', selftestBad: 'BAŞARISIZ'
};


/* ==================== 01_util.js ==================== */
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


/* ==================== 02_math.js ==================== */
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


/* ==================== 03_font.js ==================== */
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


/* ==================== 04_sprites.js ==================== */
/* ============================================================================
 * 04 — SPRITES
 * ARAÇLAR: kodla çizilmez; assets/ klasöründeki PNG resimlerinden yüklenir
 *   (filiz.png, cekirge.png, katir.png, ayca.png). Resmi değiştirmek için o
 *   dosyayı değiştirip yeniden derlemek yeterlidir (node build.mjs).
 * DİĞER SİMGELER (yaprak, bidon, HUD ikonları): kodla üretilir. Satırlar RLE
 *   ("10. 12k 12.") yazılır: sayı = tekrar, sonraki karakter = renk.
 *   Renk harfleri SPRITE_CHARS'ta PALETTE anahtarlarına eşlenir. '.' saydamdır.
 * ========================================================================== */

/* Araç resimlerinin adresleri. build.mjs bu bloğu assets/*.png dosyalarından
 * üretir: tek dosyalı HTML'de resimler data URL olarak gömülüdür, web/
 * sürümünde ise assets/ klasöründen göreli yolla yüklenir. */
/* __ASSETS_START__ */
const SPRITE_IMAGES = {
  filiz: 'assets/filiz.png',
  cekirge: 'assets/cekirge.png',
  katir: 'assets/katir.png',
  ayca: 'assets/ayca.png',
  leaf: 'assets/leaf.png'
};
/* __ASSETS_END__ */

/* Resimle yüklenen araç sprite'ları:
 * w, h = mantıksal oyun pikseli cinsinden çizim boyutu (PNG bu boyutun
 *          renderScale katına ölçeklenir; PNG zaten o boyuttaysa 1:1 çizilir),
 *          ox, oy = şasi (geom) merkezine göre sol-üst köşe kayması (mantıksal
 *          birim; drawSpriteCentered / drawSpriteRotated kullanır).
 * Resimler kullanıcının verdiği piksel resimlerinden
 * tools/make_vehicle_assets_images.cjs ile üretilir (assets/src/*.png):
 *   filiz = Scania çekici, cekirge = motosiklet (sürücüsüyle),
 *   katir = Tofaş Kartal, ayca = Togg T10F.
 * full: resimde tekerlekler (ve motosiklette sürücü) hazır olduğu için oyun
 *   ayrıca tekerlek, süspansiyon çubuğu ve sürücü çizmez; resim olduğu gibi
 *   görünür. Dingil açıklığı ve tekerlek altı CONFIG.vehicles ile hizalıdır.
 * artWheel: resimdeki sabit tekerlekler gövdeden daire olarak kesilir; kesilen
 *   yer ŞEFFAF bırakılır (arkadan zemin görünür, koyu yuva yoktur). Tekerlekler
 *   oyun içinde/önizlemede prosedürel, tam yuvarlak piksel tekerlek olarak
 *   (lastik + jant + göbek, 24 kare) ayrıca çizilir ve süspansiyonla hareket eder.
 *   cxR/cxF/cy = tekerlek merkezi (resim ince pikseli; 1 kaynak px = 1 ince px),
 *   rimR = jant yarıçapı, tireR = lastik dış yarıçapı (görsel yarıçap ve dönüş
 *   hızı ölçeği). cover: motosiklette tekerlek üstüne şasiye sabit çizilen
 *   çatal/salıncak kolunun yönü (birim vektör); tekerlekle dönmez. */
const IMAGE_SPRITE_DEFS = {
  filiz:   { w: 44.33, h: 29.33, ox: 19.67, oy: 13.33,  asset: 'filiz',   full: true,
             artWheel: { cxR: 17.8, cxF: 100.3, cy: 75.3, rimR: 6.2, tireR: 12.5 } },
  cekirge: { w: 26,    h: 21.67, ox: 12.67, oy: 9,      asset: 'cekirge', full: true,
             artWheel: { cxR: 12.3, cxF: 65.0, cy: 53.0, rimR: 8.0, tireR: 11.5, cover: { r: [0.97, -0.25], f: [-0.5, -0.86] } } },
  katir:   { w: 43.67, h: 16,    ox: 23.33, oy: 1.67,  asset: 'katir',   full: true,
             artWheel: { cxR: 31.5, cxF: 108.0, cy: 38.4, rimR: 6.0, tireR: 9.6 } },
  ayca:    { w: 44.67, h: 15,    ox: 23.67, oy: -2.33, asset: 'ayca',    full: true,
             artWheel: { cxR: 29.3, cxF: 112.5, cy: 33.8, rimR: 7.8, tireR: 11.0 } },
  /* Yol üzerindeki yaprak ikonu (assets/leaf.png): üç yapraklı, saplı yeşil
   * yaprak. 36×42 kaynak pikseli = 12×14 mantıksal birim × renderScale 3. */
  leafPickup: { w: 12, h: 14, ox: 6, oy: 7, asset: 'leaf', full: false }
};

const SPRITES = {

  /* ---- TOPLANABİLİR NESNELER ---- */
  leaf: {
    w: 7, h: 7, ox: 3, oy: 3, rows: [
      '4. 1l 2.', '3. 1l 1L 1l 1.', '2. 1l 2L 2l', '1. 1l 2L 2l 1.',
      '1. 1l 1L 2l 1F 1.', '1l 1G 2l 1F 2.', '1b 6.'
    ]
  },
  fuelcan: {
    w: 10, h: 12, ox: 5, oy: 6, rows: [
      '3. 3k 4.', '2. 1k 3a 1k 3.', '2. 1k 3. 1k 3.', '1. 8k 1.',
      '1. 1k 6r 1k 1.', '1. 1k 1r 4m 1r 1k 1.', '1. 1k 2r 2w 2r 1k 1.',
      '1. 1k 2r 1w 3r 1k 1.', '1. 1k 2r 2w 2r 1k 1.', '1. 1k 1r 4m 1r 1k 1.',
      '1. 1k 6r 1k 1.', '1. 8k 1.'
    ]
  },
  charger: {
    w: 12, h: 15, ox: 6, oy: 8, rows: [
      '3. 6k 3.', '3. 1k 2G 2G 1k 3.', '3. 1k 1w 2a 1w 1k 3.', '3. 1k 2a 2w 1k 3.',
      '3. 1k 1w 2a 1w 1k 3.', '3. 1k 4G 1k 3.', '3. 1k 4i 1k 3.', '4. 1k 2G 1k 4.',
      '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.',
      '4. 1k 2i 1k 4.', '4. 1k 2i 1k 4.', '2. 1k 6s 1k 2.'
    ]
  },

  /* ---- HUD İKONLARI ---- */
  drop: {
    w: 6, h: 8, ox: 3, oy: 4, rows: [
      '2. 2k 2.', '1. 1k 2r 1k 1.', '1k 4r 1k', '1k 1r 2a 1r 1k',
      '1k 4r 1k', '1k 4r 1k', '1. 1k 2r 1k 1.', '2. 2k 2.'
    ]
  },
  bolt: {
    w: 6, h: 9, ox: 3, oy: 4, rows: [
      '3. 1a 2.', '2. 2a 2.', '1. 3a 2.', '5a 1.', '2. 2a 2.',
      '2. 1a 3.', '1. 2a 3.', '1. 1a 4.', '6.'
    ]
  },
  cicon: {
    w: 8, h: 6, ox: 4, oy: 3, rows: [
      '2. 4g 2.', '1. 1g 4f 1g 1.', '1g 6f 1g', '1g 6f 1g', '1. 1g 4f 1g 1.', '2. 4g 2.'
    ]
  },
  /* HUD emojileri (piksel çizim): ⛽ benzin pompası, 🌱 filiz, 🪨 kaya. */
  emjFuel: {
    w: 10, h: 11, ox: 5, oy: 6, rows: [
      '3. 4k 3.', '2. 1k 4r 1k 2.', '2. 1k 4r 1k 1g 1.',
      '2. 1k 1w 2w 1r 1k 1g 1.', '2. 1k 1w 2w 1r 1k 1g 1.', '2. 1k 1w 2w 1r 1k 1g 1.',
      '2. 1k 4r 1k 1g 1.', '2. 1k 4r 2k 1.', '2. 1k 1c 3r 1k 2.',
      '2. 1k 4r 1k 2.', '1. 2k 4s 2k 1.'
    ]
  },
  emjSprout: {
    w: 10, h: 10, ox: 5, oy: 5, rows: [
      '2. 2L 2. 2l 2.', '1. 2L 1l 2. 1l 2l 1.', '1. 1L 1l 1G 2. 1G 1l 1l 1.',
      '2. 1L 1G 2. 1G 1l 2.', '3. 1G 2l 1G 3.', '4. 2l 4.', '4. 2G 4.',
      '2. 1t 1b 2G 1b 1t 2.', '1. 3t 2b 3t 1.', '2. 6b 2.'
    ]
  },
  emjRock: {
    w: 10, h: 9, ox: 5, oy: 4, rows: [
      '3. 4f 3.', '2. 1f 3g 2f 2.', '1. 1f 2w 2g 2f 1g 1.',
      '1. 1f 1w 3g 2f 1g 1.', '1. 1f 4g 2f 1g 1.', '1. 1f 4g 1f 2g 1.',
      '1. 1s 4g 1f 2s 1.', '1. 1s 5g 2s 1.', '2. 6s 2.'
    ]
  }
};

/* Bulut şablonları (renkleri çizim sırasında gökyüzü paletine göre atanır). */
const CLOUD_TEMPLATES = [
  [
    '8. 5w 15.', '5. 10w 13.', '3. 15w 10.', '2. 20w 6.', '1. 24w 3.',
    '1. 12w 10g 3w 2.', '2. 22g 4.', '5. 15g 8.', '9. 8g 11.'
  ],
  [
    '10. 5w 13.', '7. 9w 12.', '5. 14w 9.', '5. 17w 6.', '10w 8g 6w 4.',
    '25g 3.', '7. 16g 5.'
  ]
];

function expandRLE(str, w) {
  const out = [];
  const re = /(\d+)([\s\S])/g;
  let m;
  while ((m = re.exec(str))) {
    const n = parseInt(m[1], 10);
    for (let i = 0; i < n; i++) out.push(m[2]);
  }
  if (out.length !== w) {
    console.error(`[sprite] satır genişliği hatalı: ${out.length} ≠ ${w}: "${str}"`);
    while (out.length < w) out.push('.');
    if (out.length > w) out.length = w;
  }
  return out.join('');
}

/** RLE satırlarını piksel ızgarasına çevirir (dışa/renk değişimli çizim için). */
function buildPixelMap(def) {
  const grid = def.rows.map((r) => expandRLE(r, def.w));
  if (grid.length !== def.h) console.error(`[sprite] satır sayısı hatalı: ${grid.length} ≠ ${def.h}`);
  return grid;
}

const SPRITE_CACHE = {};
const WHEEL_CACHE = {};
const CLOUD_CACHE = {};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  return c;
}

/** Piksel ızgarasını (renk adı veya null) Scale3x (EPX) ile 3× ince piksele
 * genişletip tuvale çizer. Kenarlar ve çaprazlar 3 kat ince pikselle çizilir. */
function scale3xToCanvas(cells, w, h, colorOf) {
  const D = 3;                                  // ince piksel çarpanı
  const c = makeCanvas(w * D, h * D);
  const x = c.getContext('2d');
  const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= w || cy >= h) ? null : cells[cy][cx];
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const E = at(px, py);
      if (E === null) continue;
      const B = at(px, py - 1), H = at(px, py + 1), Dl = at(px - 1, py), F = at(px + 1, py);
      const A = at(px - 1, py - 1), C = at(px + 1, py - 1), G = at(px - 1, py + 1), I = at(px + 1, py + 1);
      let e0 = E, e1 = E, e2 = E, e3 = E, e5 = E, e6 = E, e7 = E, e8 = E;
      if (B !== H && Dl !== F) {
        e0 = Dl === B ? Dl : E;
        e1 = ((Dl === B && E !== C) || (B === F && E !== A)) ? B : E;
        e2 = B === F ? F : E;
        e3 = ((Dl === B && E !== G) || (Dl === H && E !== A)) ? Dl : E;
        e5 = ((B === F && E !== I) || (H === F && E !== C)) ? F : E;
        e6 = Dl === H ? Dl : E;
        e7 = ((Dl === H && E !== I) || (H === F && E !== G)) ? H : E;
        e8 = H === F ? F : E;
      }
      const bx = px * D, by = py * D;
      const put = (dx, dy, col) => {
        if (col === null) return;
        x.fillStyle = P(colorOf(col));
        x.fillRect(bx + dx, by + dy, 1, 1);
      };
      put(0, 0, e0); put(1, 0, e1); put(2, 0, e2);
      put(0, 1, e3); put(1, 1, E); put(2, 1, e5);
      put(0, 2, e6); put(1, 2, e7); put(2, 2, e8);
    }
  }
  return c;
}

/** Piksel ızgarasını tuvale çizer. colorMap: {harf: PALETTE anahtarı/hex} (isteğe bağlı). */
function rasterizeGrid(grid, w, h, colorMap) {
  const cells = grid.map((row) => Array.from(row, (ch) => {
    if (!ch || ch === '.') return null;
    if (colorMap && colorMap[ch]) return colorMap[ch];
    return SPRITE_CHARS[ch] || null;
  }));
  return scale3xToCanvas(cells, w, h, (c) => c);
}

function getSprite(name) {
  if (SPRITE_CACHE[name]) return SPRITE_CACHE[name];
  const def = SPRITES[name];
  const grid = buildPixelMap(def);
  const canvas = rasterizeGrid(grid, def.w, def.h);
  SPRITE_CACHE[name] = { def, grid, canvas, density: CONFIG.renderScale };
  return SPRITE_CACHE[name];
}

/** Araç resimlerini (assets/) yükler ve SPRITE_CACHE'ye sprite olarak koyar.
 *  Dönen Promise tüm resimler hazır olunca (ya da hata alınca) tamamlanır.
 *  Eksik/bozuk resimde oyun çökmesin diye yerine boş bir kutu konur. */
function loadSpriteImages() {
  const names = Object.keys(IMAGE_SPRITE_DEFS);
  return Promise.all(names.map((name) => new Promise((resolve) => {
    const def = IMAGE_SPRITE_DEFS[name];
    const src = SPRITE_IMAGES[def.asset];
    // Resim sprite'ları tuvalin piksel yoğunluğunda (renderScale ×) saklanır:
    // örn. 32×32 oyun pikseli → 96×96 gerçek piksel. Böylece yüksek çözünürlüklü
    // resimler (ör. 96×96 PNG) 1:1 keskin görünür, dönüşler daha düzgün olur.
    const D = CONFIG.renderScale;
    const fw = Math.max(1, Math.round(def.w * D)), fh = Math.max(1, Math.round(def.h * D));
    const fallback = () => {
      console.error('[assets] resim yüklenemedi:', name, '(assets/' + def.asset + '.png)');
      const canvas = makeCanvas(fw, fh);
      const x = canvas.getContext('2d');
      x.fillStyle = P('red'); x.fillRect(0, 0, fw, fh);
      x.fillStyle = P('ink'); x.fillRect(0, 0, fw, 2); x.fillRect(0, fh - 2, fw, 2);
      x.fillRect(0, 0, 2, fh); x.fillRect(fw - 2, 0, 2, fh);
      SPRITE_CACHE[name] = { def, grid: null, canvas, density: D };
      resolve();
    };
    const img = new Image();
    img.onload = () => {
      // Resmi oyun pikseli boyutunun renderScale katına keskin (yumuşatmasız) indir.
      const canvas = makeCanvas(fw, fh);
      const x = canvas.getContext('2d');
      x.imageSmoothingEnabled = false;
      x.drawImage(img, 0, 0, fw, fh);
      SPRITE_CACHE[name] = { def, grid: null, canvas, density: D, image: img };
      resolve();
    };
    img.onerror = fallback;
    img.src = src;
  })));
}

/** 12 kareli, ince pikselli tekerlek (merkez etrafında ışın ve diş deseni döner).
 *  radiusPx İNCE piksel cinsinden yarıçaptır; kareler 1:1 ince pikselle üretilir. */
function getWheelFrames(radiusPx) {
  const D = CONFIG.renderScale;                  // ince ayrıntı birimi (3)
  const key = radiusPx.toFixed(2);
  if (WHEEL_CACHE[key]) return WHEEL_CACHE[key];
  const size = 2 * Math.ceil(radiusPx) + 2 * D;  // ince kare boyutu (kenarda 1 mantıksal pay)
  const c = size / 2;
  const rp = radiusPx;                           // ince piksel yarıçap
  const frames = [];
  const N = 12;
  const hubR = clamp(rp * 0.30, 1.2 * D, 2.4 * D);
  const spokeTol = 0.34;
  for (let f = 0; f < N; f++) {
    const rot = (f / N) * TAU;
    const cv = makeCanvas(size, size);
    const x = cv.getContext('2d');
    // Halka kalınlıkları ince piksel: dış kontur, lastik deseni, jant, göbek
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const dx = px + 0.5 - c, dy = py + 0.5 - c;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > rp) continue;
        const ang = Math.atan2(dy, dx);
        let color = null;
        const nearSpoke = (off, tol) => {
          for (let k = 0; k < 4; k++) if (Math.abs(normAngle(ang - (rot + off + k * Math.PI / 2))) < tol) return true;
          return false;
        };
        const rimR = rp - 5.6 * D;                // jantın dış kenarı (ince piksel)
        const t0 = Math.max(2, Math.round(0.9 * D));
        if (d > rp - t0) color = 'ink';                                  // dış kontur
        else if (d > rimR + 2 * D) color = nearSpoke(Math.PI / 4, 0.32) ? 'ink' : 'slate'; // lastik + desen
        else if (d > rimR) color = 'ink';                                // jant-kontur boşluğu
        else if (d <= hubR) color = 'amber';                             // göbek
        else if (d <= hubR + D) color = 'ink';                           // göbek çerçevesi
        else color = nearSpoke(0, spokeTol) ? 'fog' : 'steel';            // jant kolları
        if (color) { x.fillStyle = P(color); x.fillRect(px, py, 1, 1); }
      }
    }
    frames.push(cv);
  }
  WHEEL_CACHE[key] = { frames, size, radiusPx, density: D };
  return WHEEL_CACHE[key];
}

/** Bulut tuvalleri: 28×9 kaynak şablon → Scale3x → 84×27 ince piksel. */
function getCloudCanvas(type, mainColor, shadeColor) {
  const key = type + '|' + mainColor + '|' + shadeColor;
  if (CLOUD_CACHE[key]) return CLOUD_CACHE[key];
  const tpl = CLOUD_TEMPLATES[type % CLOUD_TEMPLATES.length];
  const w = 28;
  const grid = tpl.map((r) => expandRLE(r, w));
  const cells = grid.map((row) => Array.from(row, (ch) => ch === '.' ? null : (ch === 'g' ? shadeColor : mainColor)));
  const cv = scale3xToCanvas(cells, w, grid.length, (c) => c);
  CLOUD_CACHE[key] = cv;
  return cv;
}

/** Sprite'ı (x,y) sol-üst köşesine piksel hizalı çizer. Koordinatlar İNCE pikseldir;
 *  sprite tuvali zaten ince piksel (w×h×renderScale) olduğundan 1:1 çizilir. */
function drawSprite(ctx, name, x, y, opts = {}) {
  const sp = getSprite(name);
  const D = sp.density || 1;
  const s = opts.scale || 1;
  const px = Math.round(x), py = Math.round(y);
  const cv = opts.canvas || sp.canvas;
  ctx.imageSmoothingEnabled = false;
  if (s === 1) ctx.drawImage(cv, px, py);
  else ctx.drawImage(cv, px, py, Math.round(sp.def.w * D * s), Math.round(sp.def.h * D * s));
}

/** Sprite'ı (cx,cy) merkezine göre çizer (ince piksel). */
function drawSpriteCentered(ctx, name, cx, cy, opts = {}) {
  const sp = getSprite(name);
  const D = sp.density || 1;
  const s = opts.scale || 1;
  drawSprite(ctx, name, cx - Math.round(sp.def.ox * D * s) + (opts.dx || 0), cy - Math.round(sp.def.oy * D * s) + (opts.dy || 0), opts);
}

/** Sprite'ı (cx,cy) etrafında döndürerek çizer. En yakın komşu → keskin piksel.
 *  opts.pivot: resim içinde sabit kalacak nokta (mantıksal birim, sol-üstten);
 *  opts.offset: bu noktanın (cx,cy)'ye göre ince piksel kayması. Verilmezse
 *  eski davranış: pivot = sprite'ın (ox, oy) noktası, offset = 0. */
function drawSpriteRotated(ctx, name, cx, cy, angle, opts = {}) {
  const sp = getSprite(name);
  const D = sp.density || 1;
  const s = opts.scale || 1;
  const dw = Math.round(sp.def.w * D * s), dh = Math.round(sp.def.h * D * s);
  let tx = -Math.round(sp.def.ox * D * s), ty = -Math.round(sp.def.oy * D * s);
  if (opts.pivot) {
    const off = opts.offset || { x: 0, y: 0 };
    tx = Math.round(off.x - opts.pivot.x * D * s);
    ty = Math.round(off.y - opts.pivot.y * D * s);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(cx), Math.round(cy));
  ctx.rotate(angle);
  ctx.drawImage(opts.canvas || sp.canvas, tx, ty, dw, dh);
  ctx.restore();
}

/* Tam yuvarlak, prosedürel piksel tekerlek kareleri (lastik + jant + göbek).
 * radiusPx, rimPx: İNCE piksel cinsinden lastik dış ve jant yarıçapı. 24 kare:
 * her karede kollar ve diş deseni döner; daire her açıda tam yuvarlak kalır. */
const ROUND_WHEEL_CACHE = {};
function getRoundWheelFrames(radiusPx, rimPx) {
  const key = radiusPx.toFixed(2) + '|' + rimPx.toFixed(2);
  if (ROUND_WHEEL_CACHE[key]) return ROUND_WHEEL_CACHE[key];
  const Ro = radiusPx - 0.5;                     // lastiğin en dış piksel yarıçapı
  const Rr = clamp(rimPx, 1.5, Ro - 1.2);        // jant dış yarıçapı
  const S = 2 * Math.ceil(Ro) + 2;               // çift boy → merkez tam ortada
  const c = S / 2;
  const N = 24;
  const kalinlik = Math.max(1.1, Ro - Rr);       // lastik kalınlığı
  const hubR = Math.max(1.3, Rr * 0.26);
  const disAralik = TAU / 10;                    // 10 diş bloğu
  const frames = [];
  for (let f = 0; f < N; f++) {
    const rot = (f / N) * TAU;
    const cv = makeCanvas(S, S), x = cv.getContext('2d');
    for (let py = 0; py < S; py++) {
      for (let px = 0; px < S; px++) {
        const dx = px + 0.5 - c, dy = py + 0.5 - c;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > Ro) continue;
        const ang = Math.atan2(dy, dx);
        const isik = Math.cos(ang + 2.3) > 0.15;   // sol üstten ışık
        let color = null;
        if (d > Rr + 0.9) {
          // Lastik: dış kontur, diş deseni, yanak halkası
          if (d > Ro - 1.3) color = 'ink';
          else if (kalinlik > 4.2 && d > Rr + 0.9 + kalinlik * 0.5) {
            const rel = ((ang - rot) % disAralik + disAralik) % disAralik;
            color = rel < disAralik * 0.34 ? (isik ? 'steel' : 'slate') : 'ink';
          } else if (d < Rr + 2.2) color = isik ? 'slate' : 'ink';
          else color = 'ink';
        } else if (d > Rr) color = 'ink';            // jant–lastik boşluğu
        else if (d <= hubR) color = 'amber';         // göbek
        else if (d <= hubR + Math.max(1, Rr * 0.12)) color = 'ink';
        else if (d > Rr - 1.3) color = isik ? 'fog' : 'steel';   // jant ağzı
        else {
          // 5 kollu jant: kollar fog/steel, araları koyu
          const rel = ang - rot;
          let kol = false, parlak = false;
          for (let k = 0; k < 5; k++) {
            const da = normAngle(rel - k * TAU / 5) * d;
            if (Math.abs(da) < 0.75 + d * 0.06) { kol = true; if (Math.abs(da) < 0.4) parlak = true; break; }
          }
          color = kol ? (parlak ? 'fog' : 'steel') : 'ink';
        }
        if (color) { x.fillStyle = P(color); x.fillRect(px, py, 1, 1); }
      }
    }
    frames.push(cv);
  }
  const out = { frames, size: S, radiusPx };
  ROUND_WHEEL_CACHE[key] = out;
  return out;
}

/* Resimli araçların gövdesi ile tekerlekleri AYRI çizilir: resimdeki sabit
 * tekerlekler gövdeden daire olarak kesilip ŞEFFAF bırakılır (yer görünür);
 * tekerlekler önceden üretilmiş yuvarlak karelerden çizilir ve şasiye göre
 * serbestçe hareket eder (süspansiyon sarkınca aşağı iner). Gövde resmi
 * `body`, tekerlek kareleri `wheels` olarak önbelleğe alınır. Kareler çağıranın
 * ince piksel ölçeğinde (artScale dahil) üretilir: `artS` ile seçilir. */
const VEHICLE_PARTS_CACHE = {};
function getVehicleParts(name, artS) {
  artS = artS || 1;
  const key = name + '|' + artS;
  if (VEHICLE_PARTS_CACHE[key]) return VEHICLE_PARTS_CACHE[key];
  const def = IMAGE_SPRITE_DEFS[name], sp = SPRITE_CACHE[name], aw = def && def.artWheel;
  if (!aw || !sp || !sp.canvas) return null;
  const src = sp.canvas, w = src.width, h = src.height;
  // Gövde (resim çözünürlüğünde, artS'ten bağımsız): tekerlek daireleri şeffaf.
  let body = VEHICLE_PARTS_CACHE[name + '|body'];
  if (!body) {
    const data = src.getContext('2d').getImageData(0, 0, w, h).data;
    const bodyData = new Uint8ClampedArray(data);
    for (const isFront of [false, true]) {
      const cxi = Math.round(isFront ? aw.cxF : aw.cxR), cyi = Math.round(aw.cy);
      const r = aw.tireR + 0.5;                      // lastik + ince kenar payı
      const x0 = Math.max(0, Math.floor(cxi - r)), x1 = Math.min(w - 1, Math.ceil(cxi + r));
      const y0 = Math.max(0, Math.floor(cyi - r)), y1 = Math.min(h - 1, Math.ceil(cyi + r));
      for (let sy = y0; sy <= y1; sy++) {
        for (let sx = x0; sx <= x1; sx++) {
          const dx = sx + 0.5 - cxi, dy = sy + 0.5 - cyi;
          if (dx * dx + dy * dy > r * r) continue;
          bodyData[(sy * w + sx) * 4 + 3] = 0;       // şeffaf: arkadan zemin görünür
        }
      }
    }
    body = makeCanvas(w, h);
    body.getContext('2d').putImageData(new ImageData(bodyData, w, h), 0, 0);
    VEHICLE_PARTS_CACHE[name + '|body'] = body;
  }
  const wheels = {};
  for (const isFront of [false, true]) {
    const cxi = Math.round(isFront ? aw.cxF : aw.cxR), cyi = Math.round(aw.cy);
    const fr = getRoundWheelFrames(aw.tireR * artS, aw.rimR * artS);
    wheels[isFront ? 'front' : 'rear'] = { frames: fr.frames, size: fr.size, radius: fr.radiusPx, cx: cxi, cy: cyi };
  }
  const parts = { body, wheels };
  VEHICLE_PARTS_CACHE[key] = parts;
  return parts;
}

/** Yuvarlak tekerleğin `angle` açısına karşılık gelen karesini (cx,cy)
 *  merkezinde çizer (kareler çağıranın ince piksel ölçeğinde üretilmiştir). */
function drawArtWheel(ctx, w, cx, cy, angle, scale) {
  if (!w || !w.frames) return;
  const N = w.frames.length;
  let idx = Math.round((angle || 0) / TAU * N) % N;
  if (idx < 0) idx += N;
  const s = Math.round(w.size * (scale || 1));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(w.frames[idx], Math.round(cx) - Math.round(s / 2), Math.round(cy) - Math.round(s / 2), s, s);
  ctx.restore();
}

/** Araç tekerleğini açıya göre piksel-hassas çizer. radiusPx İNCE pikseldir. */
function drawWheel(ctx, radiusPx, cx, cy, angleRad) {
  const set = getWheelFrames(radiusPx);
  let idx = Math.round((angleRad / TAU) * 12) % 12;
  if (idx < 0) idx += 12;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(set.frames[idx], Math.round(cx - set.size / 2), Math.round(cy - set.size / 2));
}

/** RLE yardımcı: testler için sprite tanımlarını doğrular. */
function validateSprites() {
  const problems = [];
  for (const name in IMAGE_SPRITE_DEFS) {
    const def = IMAGE_SPRITE_DEFS[name];
    if (!(def.w > 0 && def.h > 0)) problems.push(`${name}: resim boyutu geçersiz`);
    if (!SPRITE_IMAGES[def.asset]) problems.push(`${name}: assets/${def.asset}.png tanımlı değil`);
  }
  for (const name in SPRITES) {
    const def = SPRITES[name];
    if (def.rows.length !== def.h) problems.push(`${name}: satır sayısı ${def.rows.length} ≠ ${def.h}`);
    def.rows.forEach((row, i) => {
      let n = 0; const re = /(\d+)([\s\S])/g; let m;
      while ((m = re.exec(row))) n += parseInt(m[1], 10);
      if (n !== def.w) problems.push(`${name}[${i}]: genişlik ${n} ≠ ${def.w}`);
    });
  }
  CLOUD_TEMPLATES.forEach((tpl, ti) => tpl.forEach((row, i) => {
    let n = 0; const re = /(\d+)([\s\S])/g; let m;
    while ((m = re.exec(row))) n += parseInt(m[1], 10);
    if (n !== 28) problems.push(`bulut${ti}[${i}]: genişlik ${n} ≠ 28`);
  }));
  return problems;
}


/* ==================== 05_audio.js ==================== */
/* ============================================================================
 * 05 — AUDIO: WebAudio ile 8-bit efektler ve araç tipine özel motor sesi;
 * oyun müziği assets/music.mp3 dosyasından gelir (tek HTML'de gömülü, web/
 * sürümünde ayrı dosya). Dış ağ bağlantısı yoktur. İlk kullanıcı dokunuşundan
 * sonra açılır. Ses zinciri: sfx/motor → master → sıkıştırıcı → çözümleyici →
 * hoparlör. Müzik, MÜZİK ayarına ve duraklatma durumuna göre çalar/durur.
 *
 * Motor sesleri (gaza basınca devirlenir):
 *   filiz   (Scania tır)   → dizel: 6 eşit aralıklı boğuk ateşleme + boru yankısı
 *   cekirge (motosiklet)   → V-twin: düzensiz "pat-pat" (315° + 405°)
 *   katir   (Tofaş Kartal) → V8: 8 düzensiz ateşleme, homurtu
 *   ayca    (Togg T10F)    → elektrik: üç sesli vınlama + lastik/rüzgâr uğultusu
 * Her ses, döngüsel tamponlardan düşük/yüksek devir iki kanalın çapraz
 * geçişiyle üretilir; gaz basınca devir hızlı yükselir, bırakınca yavaş düşer.
 * ========================================================================== */

/* Müzik dosyasının adresi. build.mjs bu bloğu doldurur: tek dosyalı HTML'de
 * data URL olarak gömülüdür, web/ sürümünde 'assets/music.mp3' yoludur. */
/* __AUDIO_START__ */
const AUDIO_FILES = {
  music: 'assets/music.mp3'
};
/* __AUDIO_END__ */

const AudioSys = (() => {
  let ctx = null, masterGain = null, comp = null, analyser = null, levelBuf = null;
  let sfxGain = null;
  let noiseBuf = null;
  const settings = { sound: true, music: true };
  let unlocked = false, resumeTried = 0;
  let musicEl = null, musicBroken = false, musicActive = true, playTried = 0;
  // Araç motor sesleri daha yüksek, müzik biraz daha kısık.
  const SFX_VOL = 1.0, MUSIC_VOL = 0.38;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      // Ana hat: kazanç → sıkıştırıcı → çözümleyici (seviye ölçümü) → hoparlör
      masterGain = ctx.createGain(); masterGain.gain.value = 1.0;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18;
      analyser = ctx.createAnalyser(); analyser.fftSize = 512;
      levelBuf = new Float32Array(analyser.fftSize);
      masterGain.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = settings.sound ? SFX_VOL : 0; sfxGain.connect(masterGain);
      // Gürültü tamponu (efektler: çarpma, iniş vb.)
      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < data.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; data[i] = (seed / 0x3fffffff) - 1; }
    } catch (e) { ctx = null; }
    return ctx;
  }

  function tryResume(force) {
    if (!ctx) return;
    if (ctx.state === 'running') return;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (!force && now - resumeTried < 600) return;
    resumeTried = now;
    try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* yoksay */ }
  }

  function unlock() {
    ensure();
    unlocked = true;
    if (ctx) tryResume(true);
    // Bazı mobil tarayıcılarda resume zaman uyumsuz tamamlanır: kısa süre sonra tekrar dene.
    if (typeof setTimeout === 'function') setTimeout(() => { if (ctx && ctx.state !== 'running') tryResume(true); }, 150);
    // Ses ayarlarını uygula (kilit açıldıktan sonra kazançlar garanti)
    applySettings();
    updateMusic(0, musicActive);
  }

  function applySettings() {
    if (musicEl) {
      try { musicEl.volume = settings.music ? MUSIC_VOL : 0; } catch (e) { /* yoksay */ }
    }
    if (!ctx) return;
    const t = ctx.currentTime;
    try {
      sfxGain.gain.setTargetAtTime(settings.sound ? SFX_VOL : 0, t, 0.02);
    } catch (e) { /* yoksay */ }
  }
  function setSettings(s) {
    if (s && typeof s.sound === 'boolean') settings.sound = s.sound;
    if (s && typeof s.music === 'boolean') settings.music = s.music;
    applySettings();
    if (!settings.music) stopMusic();
  }

  /* ------------------------------- Müzik ---------------------------------- */
  /** Müzik öğesini (MP3) bir kez oluşturur; dosya yoksa/bozuksa null kalır. */
  function ensureMusic() {
    if (musicEl || musicBroken) return musicEl;
    if (typeof Audio === 'undefined' || !AUDIO_FILES || !AUDIO_FILES.music) { musicBroken = true; return null; }
    try {
      musicEl = new Audio();
      musicEl.src = AUDIO_FILES.music;
      musicEl.loop = true;
      musicEl.preload = 'auto';
      musicEl.volume = settings.music ? MUSIC_VOL : 0;
      musicEl.addEventListener('error', () => { musicBroken = true; });
    } catch (e) { musicEl = null; musicBroken = true; }
    return musicEl;
  }
  function playMusic() {
    const el = ensureMusic();
    if (!el) return;
    if (!el.paused) return;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (now - playTried < 400) return;               // başarısız denemede her karede zorlama
    playTried = now;
    try { const p = el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* yoksay */ }
  }
  function stopMusic() {
    if (!musicEl) return;
    try { if (!musicEl.paused) musicEl.pause(); } catch (e) { /* yoksay */ }
  }

  /** Müzik yönetimi: oyun döngüsünden her karede çağrılır.
   *  active=false (oyun duraklatıldı) ya da MÜZİK kapalıyken müzik durur. */
  function updateMusic(dt, active = true) {
    musicActive = active !== false;
    // AudioContext yalnız ilk kullanıcı hareketinde (unlock) oluşturulur; mobil
    // tarayıcılarda ses ancak dokunuşun içinde açılırsa çalışır.
    if (!ctx && unlocked) ensure();
    if (ctx && ctx.state !== 'running') tryResume(false);
    const el = ensureMusic();
    if (!el) return;
    if (settings.music && musicActive && unlocked) playMusic();
    else stopMusic();
  }

  /** Tek osilatör notası (efekt). */
  function tone(freq, dur, opts = {}) {
    if (!ctx || !settings.sound) return;
    try {
      const t0 = ctx.currentTime + (opts.delay || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = opts.type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + dur);
      const v = (opts.vol === undefined ? 0.12 : opts.vol) * 1.7;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(sfxGain);
      o.start(t0); o.stop(t0 + dur + 0.03);
    } catch (e) { /* yoksay */ }
  }

  /** Kısa gürültü patlaması (çarpma, iniş, patinaj). */
  function noise(dur, vol = 0.15, freq = 900, delay = 0) {
    if (!ctx || !noiseBuf || !settings.sound) return;
    try {
      const t0 = ctx.currentTime + delay;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * 1.6, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(sfxGain);
      src.start(t0); src.stop(t0 + dur + 0.02);
    } catch (e) { /* yoksay */ }
  }

  function sfx(name) {
    if (!ctx || !settings.sound) return;
    switch (name) {
      case 'click': tone(660, 0.05, { vol: 0.07, to: 880 }); break;
      case 'select': tone(520, 0.05, { vol: 0.07 }); tone(780, 0.06, { vol: 0.07, delay: 0.05 }); break;
      case 'leaf': tone(1046, 0.06, { vol: 0.08 }); tone(1397, 0.09, { vol: 0.07, delay: 0.055 }); break;
      case 'star': [880, 1175, 1568].forEach((f, i) => tone(f, 0.09, { vol: 0.09, delay: i * 0.055 })); break;
      case 'spring': tone(150, 0.28, { type: 'triangle', vol: 0.24, to: 520 }); tone(1040, 0.1, { vol: 0.06, delay: 0.24 }); noise(0.08, 0.14, 1400, 0.0); break;
      case 'splash': noise(0.35, 0.3, 1600); tone(220, 0.22, { type: 'sine', vol: 0.12, to: 70 }); break;
      case 'fuel': tone(330, 0.09, { type: 'triangle', vol: 0.16, to: 440 }); tone(660, 0.08, { vol: 0.07, delay: 0.08 }); tone(880, 0.1, { vol: 0.07, delay: 0.15 }); break;
      case 'flip': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.09, { vol: 0.09, delay: i * 0.055 })); break;
      case 'record': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.12, { vol: 0.09, delay: i * 0.07 })); break;
      case 'land': noise(0.09, 0.2, 420); tone(95, 0.12, { type: 'triangle', vol: 0.16, to: 48 }); break;
      case 'crash': noise(0.35, 0.32, 1200); tone(220, 0.35, { vol: 0.13, to: 55 }); tone(160, 0.3, { type: 'sawtooth', vol: 0.07, to: 40, delay: 0.05 }); break;
      case 'carbon': tone(196, 0.25, { vol: 0.1, to: 130 }); tone(147, 0.3, { vol: 0.1, to: 98, delay: 0.18 }); noise(0.3, 0.1, 300, 0.05); break;
      case 'win': [523, 659, 784, 1047, 1319, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.16, { vol: 0.09, delay: i * 0.11 })); break;
      case 'buy': tone(660, 0.06, { vol: 0.08 }); tone(990, 0.09, { vol: 0.08, delay: 0.06 }); break;
      case 'error': tone(170, 0.1, { vol: 0.09, to: 120 }); tone(130, 0.12, { vol: 0.09, to: 90, delay: 0.1 }); break;
      case 'start': [392, 523, 659].forEach((f, i) => tone(f, 0.1, { vol: 0.09, delay: i * 0.08 })); break;
      case 'warn': tone(880, 0.07, { vol: 0.06 }); tone(880, 0.07, { vol: 0.06, delay: 0.12 }); break;
      default: break;
    }
  }

  /* ------------------------- Motor sesi: tamponlar ------------------------ */
  function normalize(d) {
    let tepe = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > tepe) tepe = a; }
    if (tepe > 1e-6) for (let i = 0; i < d.length; i++) d[i] /= tepe;
  }

  /** V8 (Tofaş Kartal): 2 krank turunda 8 düzensiz ateşleme → homurtu. */
  function v8Kaydi(c, rpm) {
    const hz = c.sampleRate, tur = 120 / rpm, adet = 16;
    const buf = c.createBuffer(1, Math.round(hz * tur * adet), hz);
    const d = buf.getChannelData(0);
    const sira = [1, 0, 0, 1, 0, 1, 1, 0];          // düzensiz sağ-sol sıra
    for (let i = 0; i < adet * 8; i++) {
      const sag = sira[i % 8];
      const bas = Math.round((i + (sag ? 0.12 : 0) + Math.random() * 0.04) * tur / 8 * hz);
      const guc = (sag ? 1 : 0.6) * (0.85 + Math.random() * 0.3);
      for (let n = 0; n < hz * 0.06; n++) {
        const t = n / hz;
        const patlama = Math.sin(2 * Math.PI * 75 * t) * Math.exp(-t * 70)
                      + 0.6 * Math.sin(2 * Math.PI * 160 * t) * Math.exp(-t * 110)
                      + 0.5 * Math.sin(2 * Math.PI * 320 * t) * Math.exp(-t * 120)
                      + 0.6 * (Math.random() * 2 - 1) * Math.exp(-t * 260);
        d[(bas + n) % d.length] += patlama * guc;
      }
    }
    normalize(d);
    return buf;
  }

  /** V-twin (motosiklet): 2 krank turunda 2 düzensiz ateşleme (315° + 405°). */
  function vtwinKaydi(c, rpm) {
    const hz = c.sampleRate, tur = 120 / rpm, adet = 16;
    const buf = c.createBuffer(1, Math.round(hz * tur * adet), hz);
    const d = buf.getChannelData(0);
    for (let i = 0; i < adet * 2; i++) {
      const tek = i % 2;
      const aci = Math.floor(i / 2) + (tek ? 315 / 720 : 0);
      const bas = Math.round((aci + Math.random() * 0.01) * tur * hz);
      const guc = (tek ? 0.8 : 1) * (0.85 + Math.random() * 0.3);
      for (let n = 0; n < hz * 0.1; n++) {
        const t = n / hz;
        const patlama = Math.sin(2 * Math.PI * 65 * t) * Math.exp(-t * 45)
                      + 0.7 * Math.sin(2 * Math.PI * 130 * t) * Math.exp(-t * 70)
                      + 0.5 * Math.sin(2 * Math.PI * 260 * t) * Math.exp(-t * 90)
                      + 0.7 * (Math.random() * 2 - 1) * Math.exp(-t * 220);
        d[(bas + n) % d.length] += patlama * guc;
      }
    }
    normalize(d);
    return buf;
  }

  /** Dizel (Scania tır): 2 krank turunda 6 eşit aralıklı boğuk ateşleme + boru yankısı. */
  function dizelKaydi(c, rpm) {
    const hz = c.sampleRate, tur = 120 / rpm, adet = 16;
    const buf = c.createBuffer(1, Math.round(hz * tur * adet), hz);
    const d = buf.getChannelData(0);
    for (let i = 0; i < adet * 6; i++) {
      const bas = Math.round((i + Math.random() * 0.08) * tur / 6 * hz);
      const guc = [1, 0.65, 0.9, 0.6, 0.95, 0.75][i % 6] * (0.75 + Math.random() * 0.5);
      let kalin = 0, orta = 0;
      for (let n = 0; n < hz * 0.14; n++) {
        const t = n / hz, g = Math.random() * 2 - 1;
        kalin += (g - kalin) * 0.03;                 // boğuk egzoz patlaması
        orta += (g - orta) * 0.2;                    // hırıltı ve dizel tıkırtısı
        const patlama = kalin * 6 * Math.exp(-t * 35)
                      + orta * 1.2 * Math.exp(-t * 90)
                      + 0.5 * Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 110)
                      + 0.35 * Math.sin(2 * Math.PI * 50 * t) * Math.exp(-t * 40);
        d[(bas + n) % d.length] += patlama * guc;
      }
    }
    // egzoz borusu yankısı
    const boru = Math.round(hz * 0.011);
    const ham = d.slice();
    for (let i = 0; i < d.length * 2; i++) {
      const j = i % d.length;
      d[j] = ham[j] - 0.55 * d[(j - boru + d.length) % d.length];
    }
    normalize(d);
    return buf;
  }

  /** Döngülü ses kanalı: tampon + kaynak + seviye kazancı. */
  function kanal(c, rpm, cikis, gen) {
    const kaynak = c.createBufferSource();
    kaynak.buffer = gen(c, rpm); kaynak.loop = true;
    const seviye = c.createGain(); seviye.gain.value = 0;
    kaynak.connect(seviye); seviye.connect(cikis); kaynak.start();
    return { kaynak, seviye, rpm };
  }

  /* Motor tipi ayarları: iki kanal (düşük/yüksek devir), rpm aralığı, süzgeç. */
  const ENG_PERC = {
    katir:   { gen: v8Kaydi,    loRpm: 1200, hiRpm: 3600, rpmLo: 800, rpmHi: 6000, bandLo: 1800, bandHi: 3600, shelfF: 160, shelfG: 7,  filt: [900, 2200, 1500], rise: 2.5, fall: 1.3, vol: 0.25 },
    cekirge: { gen: vtwinKaydi, loRpm: 1100, hiRpm: 2800, rpmLo: 850, rpmHi: 5500, bandLo: 1700, bandHi: 3200, shelfF: 150, shelfG: 8,  filt: [800, 1800, 1600], rise: 2.5, fall: 1.3, vol: 0.28 },
    filiz:   { gen: dizelKaydi, loRpm: 800,  hiRpm: 1700, rpmLo: 600, rpmHi: 2300, bandLo: 900,  bandHi: 1600, shelfF: 130, shelfG: 10, filt: [550, 900, 900],   rise: 1.1, fall: 0.7, vol: 0.30 }
  };
  const ENG_ELEC = { rise: 1.6, fall: 0.7, vol: 1.45 };

  /* ---------------------- Motor sesi: ses zinciri ------------------------- */
  let eng = null;

  function disposeEngine() {
    if (!eng) return;
    try {
      for (const s of eng.sources || []) { try { s.stop(); } catch (e) { /* zaten durmuş */ } }
      for (const k of ['out', 'lp', 'shelf', 'shaper', 'road', 'roadF']) {
        if (eng[k] && eng[k].disconnect) { try { eng[k].disconnect(); } catch (e) { /* yoksay */ } }
      }
    } catch (e) { /* yoksay */ }
    eng = null;
  }

  function buildEngine(kind) {
    disposeEngine();
    const c = ctx;
    if (!c || !sfxGain) return;
    if (kind === 'ayca') {
      // Elektrik motoru: üç sesli vınlama + lastik/rüzgâr uğultusu
      const out = c.createGain(); out.gain.value = 0; out.connect(sfxGain);
      const oscs = [[90, 480, 0.10], [180, 1100, 0.05], [420, 2600, 0.018]].map(([taban, artis, guc]) => {
        const o = c.createOscillator(), g = c.createGain();
        g.gain.value = 0; o.connect(g); g.connect(out); o.start();
        return { o, g, taban, artis, guc };
      });
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * 2), c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const roadF = c.createBiquadFilter(); roadF.type = 'lowpass';
      const road = c.createGain(); road.gain.value = 0;
      src.connect(roadF); roadF.connect(road); road.connect(out); src.start();
      eng = { id: 'ayca', elec: true, spec: ENG_ELEC, out, oscs, roadF, road, devir: 0, lastT: 0, sources: [src, ...oscs.map((x) => x.o)] };
      return;
    }
    const spec = ENG_PERC[kind] || ENG_PERC.katir;
    const shaper = c.createWaveShaper();              // egzoz hırıltısı
    const egri = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) egri[i] = Math.tanh((i / 511.5 - 1) * 2.5);
    shaper.curve = egri;
    const shelf = c.createBiquadFilter();
    shelf.type = 'lowshelf'; shelf.frequency.value = spec.shelfF; shelf.gain.value = spec.shelfG;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = spec.filt[0];
    const out = c.createGain(); out.gain.value = 0;
    shaper.connect(shelf); shelf.connect(lp); lp.connect(out); out.connect(sfxGain);
    const lo = kanal(c, spec.loRpm, shaper, spec.gen);
    const hi = kanal(c, spec.hiRpm, shaper, spec.gen);
    eng = { id: kind, elec: false, spec, shaper, shelf, lp, out, lo, hi, devir: 0, lastT: 0, sources: [lo.kaynak, hi.kaynak] };
  }

  /** Motor sesi: araç tipine göre ses üretir. Gaz (throttle) basınca devir
   *  hızlı yükselir, bırakınca yavaş düşer. active=false ya da yakıt yokken
   *  (fuelOk=false) ses susar. vehicleId: filiz | cekirge | katir | ayca. */
  function motor(active, throttle, speedNorm, fuelOk, vehicleId) {
    if (!ctx || !sfxGain) return;
    try {
      const kind = (vehicleId && (ENG_PERC[vehicleId] || vehicleId === 'ayca')) ? vehicleId : (eng ? eng.id : 'filiz');
      if (!eng || eng.id !== kind) buildEngine(kind);
      if (!eng) return;
      const t = ctx.currentTime;
      const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      const dt = eng.lastT ? Math.min(0.05, Math.max(0, (now - eng.lastT) / 1000)) : 0;
      eng.lastT = now;
      const on = !!(settings.sound && active && fuelOk);
      const gaz = clamp(+throttle || 0, 0, 1);
      const spd = clamp(+speedNorm || 0, 0, 1.3);
      const sp = eng.spec;
      // Devir: gaz > devirken hızlı yükselir, bırakınca yavaş düşer.
      const hiz = gaz > eng.devir ? sp.rise : sp.fall;
      eng.devir += (gaz - eng.devir) * Math.min(1, hiz * dt);
      const dev = clamp(eng.devir, 0, 1);
      if (eng.elec) {
        eng.out.gain.setTargetAtTime(on ? sp.vol : 0, t, 0.05);
        const acik = Math.min(1, dev * 8);            // dururken neredeyse sessiz
        for (const x of eng.oscs) {
          x.o.frequency.setTargetAtTime(x.taban + dev * x.artis, t, 0.05);
          x.g.gain.setTargetAtTime(x.guc * acik * (0.5 + gaz * 0.5), t, 0.05);
        }
        const yol = dev * 0.7 + Math.min(1, spd) * 0.3;
        eng.roadF.frequency.setTargetAtTime(200 + yol * 1200, t, 0.1);
        eng.road.gain.setTargetAtTime(yol * 0.25, t, 0.1);
      } else {
        const rpm = sp.rpmLo + dev * (sp.rpmHi - sp.rpmLo);
        const x = clamp((rpm - sp.bandLo) / Math.max(1, sp.bandHi - sp.bandLo), 0, 1);
        const guc = 0.35 + gaz * 0.3 + dev * 0.15;
        eng.out.gain.setTargetAtTime(on ? sp.vol : 0, t, 0.04);
        for (const k of [[eng.lo, Math.cos(x * Math.PI / 2)], [eng.hi, Math.sin(x * Math.PI / 2)]]) {
          k[0].kaynak.playbackRate.setTargetAtTime(rpm / k[0].rpm, t, 0.03);
          k[0].seviye.gain.setTargetAtTime(k[1] * guc, t, 0.03);
        }
        eng.lp.frequency.setTargetAtTime(sp.filt[0] + gaz * sp.filt[1] + dev * sp.filt[2], t, 0.05);
      }
    } catch (e) { /* yoksay */ }
  }

  function motorStop() {
    if (!ctx || !eng) return;
    try {
      eng.out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      eng.lastT = 0;
    } catch (e) { /* yoksay */ }
  }

  /** Çıkış seviyesi (RMS, 0..1): sesin gerçekten üretildiğini ölçmek için. */
  function level() {
    if (!ctx || !analyser || ctx.state !== 'running') return 0;
    try {
      analyser.getFloatTimeDomainData(levelBuf);
      let s = 0;
      for (let i = 0; i < levelBuf.length; i++) s += levelBuf[i] * levelBuf[i];
      return Math.sqrt(s / levelBuf.length);
    } catch (e) { return 0; }
  }

  return { ensure, unlock, sfx, motor, motorStop, updateMusic, setSettings, level, settings,
    get ctx() { return ctx; }, get unlocked() { return unlocked; }, get musicEl() { return musicEl; } };
})();


/* ==================== 06_state.js ==================== */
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


/* ==================== 07_terrain.js ==================== */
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


/* ==================== 08_game.js ==================== */
/* ============================================================================
 * 08 — GAME (fizik + sürüş + karbon + yaprak + rapor verisi)
 * Matter.js 0.20 kullanılır. Dünya birimi pikseldir; 1 m = CONFIG.PPM piksel.
 * Araç: bileşik gövde (şasi dikdörtgeni + görünmez balast → kütle merkezi) ve
 * ondan AYRI iki tekerlek gövdesi. Her tekerlek şasiye, şasi ekseninde çalışan
 * gerçek bir yay-sönümleyici (kuvvet) ve darbe dayamalarıyla bağlıdır; araç
 * havadayken tekerlekler aşağı sarkar, inişte yaylar gövdeyi zıplatır.
 * ========================================================================== */
const PX_TORQUE = (CONFIG.PPM * CONFIG.PPM) / 1e6; // N·m → Matter tork birimi
const FORCE_K = CONFIG.PPM / 1e6;                  // N → Matter kuvvet birimi (aynı birim sistemi)

let gameParticles = [];
let gamePopups = [];

const Game = (() => {
  const C = CONFIG, PPM = C.PPM, DT_MS = C.fixedDt, DT = DT_MS / 1000, G = C.game;
  let engine = null, world = null, car = null;
  let run = null;
  let acc = 0;
  const input = { gas: false, brake: false, turbo: false };
  let autoInput = null;
  let cam = { x: 0, y: 0, shake: 0 };
  function available() { return typeof Matter !== 'undefined'; }
  function setPedals(gas, brake, turbo) { input.gas = !!gas; input.brake = !!brake; input.turbo = !!turbo; }

  /* ------------------------------ Yardımcılar ------------------------------ */
  function rot(v, a) { const c = Math.cos(a), s = Math.sin(a); return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }; }
  function geomOf(body, comPx) {
    const r = rot({ x: -comPx.x, y: -comPx.y }, body.angle);
    return { x: body.position.x + r.x, y: body.position.y + r.y };
  }
  function fuelSmokeColor(st) {
    for (const s of C.smokeColors) if (st.emissionFactor <= s.max) return s.color;
    return 'brownD';
  }
  function pushPopup(x, y, text, color = 'paper', scale = 1, life = 0.9) {
    gamePopups.push({ x, y, text, color, scale, life, maxLife: life });
    if (gamePopups.length > C.game.maxPopups) gamePopups.shift();
  }
  function addParticle(p) {
    if (gameParticles.length >= C.game.maxParticles) gameParticles.shift();
    gameParticles.push(p);
  }
  function burst(x, y, n, colors, opts = {}) {
    const spd = opts.speed === undefined ? 1.1 : opts.speed;
    for (let i = 0; i < n; i++) {
      const a = (opts.dir !== undefined ? opts.dir : 0) + (Math.random() - 0.5) * (opts.spread === undefined ? TAU : opts.spread);
      const s = spd * (0.4 + Math.random() * 0.8);
      addParticle({
        x: x + (Math.random() - 0.5) * (opts.jitter || 2), y: y + (Math.random() - 0.5) * (opts.jitter || 2),
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - (opts.up || 0),
        life: (opts.life || 0.5) * (0.7 + Math.random() * 0.6), maxLife: opts.life || 0.5,
        color: colors[Math.floor(Math.random() * colors.length)], size: opts.size || (Math.random() < 0.3 ? 2 : 1),
        grav: opts.grav === undefined ? 0.02 : opts.grav, drag: opts.drag === undefined ? 0.985 : opts.drag
      });
    }
  }

  /* ------------------------------ Araç kurulumu --------------------------- */
  function buildVehicle(id, sxM) {
    const st = State.statsFor(id);
    const v = st.v;
    const comPx = { x: v.com.x * PPM, y: v.com.y * PPM };
    const wheelRpx = v.wheelR * PPM;
    // Doğuş: araç zemin eğimine paralel ve tekerlekleri yüzeye eşit açıklıkta
    // konur (yamaçta bir tekerleğin gömülü başlamaması için).
    const spawnAng = Terrain.surfaceAngle(sxM);
    const spawnCos = Math.max(0.5, Math.cos(spawnAng));
    const geomX = sxM * PPM;
    const geomY = Terrain.surfaceY(sxM) - ((v.wheelDrop + v.wheelR) / spawnCos + 0.05) * PPM;
    const share = v.comMassShare;

    // 1) Şasi dikdörtgeni + balast (kütle merkezini kaydırmak için görünmez parça)
    const rect = Matter.Bodies.rectangle(geomX, geomY, v.bodyW * PPM, v.bodyH * PPM, {
      chamfer: { radius: 2 }, mass: v.mass * (1 - share),
      collisionFilter: { category: CAT.CHASSIS, mask: CAT.TERRAIN },
      friction: 0.35, frictionStatic: 0.4, restitution: 0.05, label: 'chassisRect'
    });
    const ballast = Matter.Bodies.circle(geomX + comPx.x / share, geomY + comPx.y / share, 1.5, {
      mass: v.mass * share, collisionFilter: { category: 0, mask: 0 }, label: 'ballast'
    });
    const chassis = Matter.Body.create({ label: 'chassis', frictionAir: v.airDrag.chassis });
    Matter.Body.setParts(chassis, [rect, ballast], false);
    chassis.frictionAir = v.airDrag.chassis;
    chassis.friction = 0.35;
    chassis.restitution = 0.05;
    // Matter çarpışma filtresini PARÇA değil ANA gövde üzerinden denetler; şasinin
    // zemine çarpması (karın üstü / ters dönme) için ana gövde filtresi doğru olmalı.
    chassis.collisionFilter = { category: CAT.CHASSIS, mask: CAT.TERRAIN };
    // setParts sonrası konum kütle merkezidir (geom + comPx). Kontrol amaçlı düzeltme:
    const comErr = { x: (geomX + comPx.x) - chassis.position.x, y: (geomY + comPx.y) - chassis.position.y };
    if (Math.abs(comErr.x) > 0.01 || Math.abs(comErr.y) > 0.01) Matter.Body.translate(chassis, comErr);
    // Bileşik gövdenin eylemsizlik momenti: Matter setParts yalnız parça öz
    // eylemsizliklerini toplar (paralel eksen terimleri yok) → şasi gereğinden
    // çok kolay döner. Gerçek (paralel eksenli) değeri burada bir kez kurulur.
    {
      const mRect = v.mass * (1 - share), mBall = v.mass * share;
      const Wp = v.bodyW * PPM, Hp = v.bodyH * PPM;
      const bRx = comPx.x / Math.max(0.01, share) - comPx.x, bRy = comPx.y / Math.max(0.01, share) - comPx.y;
      const Iphys = mRect * (Wp * Wp + Hp * Hp) / 12 + mRect * (comPx.x * comPx.x + comPx.y * comPx.y)
        + 0.5 * mBall * 1.5 * 1.5 + mBall * (bRx * bRx + bRy * bRy);
      Matter.Body.setInertia(chassis, Iphys);
    }
    if (spawnAng !== 0) {
      Matter.Body.setAngle(chassis, spawnAng);
      const gOff = rot({ x: -comPx.x, y: -comPx.y }, spawnAng);
      Matter.Body.translate(chassis, { x: geomX - (chassis.position.x + gOff.x), y: geomY - (chassis.position.y + gOff.y) });
    }

    // 2) Tekerlekler
    const wheels = [];
    const defs = [
      { side: 'rear', lx: -v.wheelBase * PPM / 2, ly: v.wheelDrop * PPM, isFront: false },
      { side: 'front', lx: v.wheelBase * PPM / 2, ly: v.wheelDrop * PPM, isFront: true }
    ];
    for (const d of defs) {
      const wp0 = rot({ x: d.lx, y: d.ly }, spawnAng);
      const body = Matter.Bodies.circle(geomX + wp0.x, geomY + wp0.y, wheelRpx, {
        mass: v.wheelMass, friction: 0.18, frictionStatic: 0.22, frictionAir: v.airDrag.wheel, restitution: 0.04,
        collisionFilter: { category: CAT.WHEEL, mask: CAT.TERRAIN }, label: 'wheel_' + d.side
      });
      // Gerçek silindir/tabla ataleti: I = ½·m·r² (Matter'ın çokgen varsayılanından büyük → kararlı yuvarlanma)
      Matter.Body.setInertia(body, 0.5 * v.wheelMass * wheelRpx * wheelRpx);
      wheels.push({ side: d.side, isFront: d.isFront, body, lx: d.lx, ly: d.ly });
    }

    // 3) Süspansiyon: her tekerlek AYRI gövde kabul edilir; şasi ile arasında
    // şasi ekseninde çalışan yay-sönümleyici kuvveti uygulanır (applySuspension)
    // ve darbe dayamaları konumu sınırlar (clampSuspension). Tekerlek havadayken
    // yay onu aşağı sarkıtır: tam açılma dayamasına (travelDown) kadar iner.
    const springK = st.springK !== undefined ? st.springK : v.suspension.springK;
    const springC = st.springC !== undefined ? st.springC : v.suspension.springC;
    const mountY = -0.04 * PPM; // askı üst bağlantısı (geom'a göre, yukarı)
    const constraints = [];
    for (const w of wheels) {
      w.mountX = w.lx - comPx.x;
      w.mountY = mountY - comPx.y;
    }
    const travelUpPx = v.suspension.travelUp * PPM;
    const travelDownPx = v.suspension.travelDown * PPM;
    const sideLimitPx = 0.7;
    // Yay ön yükü: yüklü dengede (tekerlek tam wheelDrop yerinde) yay, doğal
    // boyundan sag kadar SIKIŞMIŞTIR ve şasinin yarı ağırlığını taşır.
    const sagM = (0.5 * v.mass * C.gravityMS2) / springK;
    // Sarkma (açılma) yayı yumuşaktır: tekerlek havada kalınca kendi ağırlığıyla
    // aşağı sarkar; sıkışma yayı sert kalır (inişte gövdeyi zıplatır, dayamaya
    // vurmaz). İki oran ey=0'da birbirine eşit kuvvetle birleşir.
    const droopM = v.suspension.travelDown;
    const droopK = Math.min(0.35 * springK, (0.75 * 0.5 * v.mass * C.gravityMS2) / Math.max(0.05, droopM));
    return { id, st, v, comPx, wheelRpx, wheels, chassis, constraints, rect, geomStart: { x: geomX, y: geomY },
      springK, springC, sagM, droopK, travelUpPx, travelDownPx, sideLimitPx };
  }

  function destroyWorld() {
    if (engine) {
      try { Matter.Composite.clear(engine.world, false, true); } catch (e) { /* yoksay */ }
      try { Matter.Engine.clear(engine); } catch (e) { /* yoksay */ }
    }
    Terrain.clearBodies(engine);
    engine = null; world = null; car = null;
  }

  /* ------------------------------ Sürüş başlat ----------------------------- */
  function startRun(vehicleId, opts) {
    if (!available()) return false;
    const id = (vehicleId && CONFIG.vehicles[vehicleId]) ? vehicleId : State.profile.selected;
    destroyWorld();
    engine = Matter.Engine.create({ enableSleeping: false });
    world = engine.world;
    engine.positionIterations = 10;
    engine.velocityIterations = 8;
    engine.constraintIterations = 5;
    engine.gravity.x = 0;
    engine.gravity.y = 1;
    engine.timing.timeScale = 1;
    engine.gravity.scale = C.gravityMS2 * PPM / 1e6;

    const sx = C.startX + 0.5;
    // Parkur her sürüşte rastgele üretilir (aynı yerlerden geçmeyiz). Test için opts.seed.
    Terrain.newMap(opts && opts.seed !== undefined ? opts.seed : undefined, State.profile.terrain);
    Terrain.resetPickups();
    Terrain.clearBodies(engine);
    Terrain.syncBodies(engine, sx * PPM);

    car = buildVehicle(id, sx);
    Matter.Composite.add(world, car.chassis);
    for (const w of car.wheels) Matter.Composite.add(world, w.body);
    for (const c of car.constraints) Matter.Composite.add(world, c);

    const st = car.st;
    const withCountdown = !!(opts && opts.countdown);
    run = {
      vehicleId: id, stats: st, phase: withCountdown ? 'countdown' : 'running', time: 0, endTimer: 0, endReason: null,
      countdown: withCountdown ? C.game.countdownSec : 0,
      levelKey: Terrain.terrainKey, starsMask: 0, flagGot: false, unlockedNext: null, starsBest: 0,
      springAir: false, inWater: false,
      fuel: clamp(C.startFuel, 0, 100), tank: 100,
      carbonBudgetKg: C.budget.kg,
      fuelUsed: 0, emissionGross: 0, leafOffsetRaw: 0, carbonNet: 0,
      leavesCollected: 0, airTime: 0, maxDistM: 0, distanceM: 0,
      airborne: false, grounded: true, wasAirborne: false, prevAngle: car.chassis.angle,
      stoppedTimer: 0, stuckTimer: 0, stuckPrompt: false, stuckAnchor: undefined, upsideTimer: 0, gravFactor: 1, exhaustTimer: 0, tutorialT: 0,
      prevVy: 0, lastGapF: 0, lastGapR: 0, maxSpeedM: 0, fuelWarned: false, carbonWarned: false,
      turbo: false, overwritten: false, flags: {}
    };
    const geom = geomOf(car.chassis, car.comPx);
    cam.x = geom.x + C.camera.lookAheadM * PPM;
    cam.y = geom.y - 0.15 * PPM;
    cam.shake = 0;
    acc = 0;
    gameParticles = []; gamePopups = [];
    run.tutorialT = 0;
    if (!withCountdown) AudioSys.sfx('start');   // geri sayımlı başlangıçta ses "BAŞLA"da çalar
    // Motor sesini şimdiden hazırla (araç tipine özel tampon döngüleri başta üretilsin)
    AudioSys.motor(false, 0, 0, false, id);
    return true;
  }

  /* ------------------- Süspansiyon dayamaları (bump stop) ------------------
   * Tekerlek şasiye göre yalnız şasi ekseninde (yukarı-aşağı) hareket eder:
   * yanal kayma ±sideLimitPx içinde tutulur; yukarıda sıkışma (travelUpPx),
   * aşağıda sarkma (travelDownPx) dayaması vardır. Dayamaya çarpan tekerlek
   * o eksende şasiyle birlikte hareket eder; serbest eksendeki hızı korunur. */
  function clampSuspension() {
    const ch = car.chassis;
    const ang = ch.angle, ca = Math.cos(ang), sa = Math.sin(ang);
    const wStep = ch.angularVelocity;
    const comp = car.travelUpPx, droop = car.travelDownPx, side = car.sideLimitPx;
    for (const wh of car.wheels) {
      const wb = wh.body;
      const rxC = wh.lx - car.comPx.x, ryC = wh.ly - car.comPx.y;
      const dx0 = wb.position.x - ch.position.x, dy0 = wb.position.y - ch.position.y;
      const locX = dx0 * ca + dy0 * sa, locY = -dx0 * sa + dy0 * ca;
      const ex0 = locX - rxC, ey0 = locY - ryC;
      const outX = ex0 < -side || ex0 > side, outY = ey0 < -comp || ey0 > droop;
      if (!outX && !outY) continue;
      const ex = outX ? clamp(ex0, -side, side) : ex0;
      const ey = outY ? clamp(ey0, -comp, droop) : ey0;
      const nx = rxC + ex, ny = ryC + ey;
      const rxW = nx * ca - ny * sa, ryW = nx * sa + ny * ca;
      const px = ch.position.x + rxW, py = ch.position.y + ryW;
      Matter.Body.setPosition(wb, { x: px, y: py });
      // Şasi tarafındaki noktanın hızı + serbest kalan bağıl hız bileşenleri
      const vcx = ch.velocity.x - wStep * ryW, vcy = ch.velocity.y + wStep * rxW;
      const relX = wb.velocity.x - vcx, relY = wb.velocity.y - vcy;
      let rd = relX * -sa + relY * ca;                    // aşağı eksenindeki bağıl hız
      let rl = relX * ca + relY * sa;                     // yanal bağıl hız
      if (outY) rd = 0;
      if (outX) rl = 0;
      Matter.Body.setVelocity(wb, { x: vcx - rd * sa + rl * ca, y: vcy + rd * ca + rl * sa });
    }
  }

  /* ------------------- Süspansiyon yay-sönümleyicileri ---------------------
   * Her tekerlek için şasi ekseninde gerçek yay-sönümleyici kuvveti: yay
   * tekerleği aşağı iter (havada sarkar), sıkışınca şasiyi yukarı taşır;
   * sönümleyici bağıl hızı söndürür. Kuvvet tekerleğe merkezinden, tersi
   * şasiye askı bağlantı noktasından uygulanır (doğal şahlanma/çömelme). */
  function applySuspension() {
    const ch = car.chassis;
    const ang = ch.angle, ca = Math.cos(ang), sa = Math.sin(ang);
    const wStep = ch.angularVelocity;
    const k = car.springK, c = car.springC, sag = car.sagM, F = FORCE_K;
    const dxA = -sa, dyA = ca;                            // şasi yerel +y (aşağı) dünya yönü
    for (const wh of car.wheels) {
      const wb = wh.body;
      const rx = wb.position.x - ch.position.x, ry = wb.position.y - ch.position.y;
      const locY = -rx * sa + ry * ca;
      const ey = locY - (wh.ly - car.comPx.y);            // + aşağı sarkma, − sıkışma (fizik px)
      const vcx = ch.velocity.x - wStep * ry, vcy = ch.velocity.y + wStep * rx;
      const relX = wb.velocity.x - vcx, relY = wb.velocity.y - vcy;
      const vRel = (relX * dxA + relY * dyA) * 60 / PPM;  // bağıl hız (m/s, aşağı +)
      // Yay: sıkışınca (ey<0) sert yay tekerleği aşağı iter; sarkarken (ey>0)
      // yumuşak yay tekerleğin aşağı sarkmasına izin verir. Sönümleyici bağıl
      // hızı söndürür. Fy > 0 → tekerleğe şasi yerel +y (aşağı) yönünde kuvvet.
      const ext = ey / PPM;                               // + sarkma, − sıkışma (m)
      const yay = ext > 0 ? (k * sag - car.droopK * ext) : k * (sag - ext);
      const Fy = F * (yay - c * vRel);                    // Newton
      Matter.Body.applyForce(wb, wb.position, { x: Fy * dxA, y: Fy * dyA });
      const mxW = ch.position.x + wh.mountX * ca - wh.mountY * sa;
      const myW = ch.position.y + wh.mountX * sa + wh.mountY * ca;
      Matter.Body.applyForce(ch, { x: mxW, y: myW }, { x: -Fy * dxA, y: -Fy * dyA });
    }
  }

  /* --------------------------- Pedal / giriş mantığı ---------------------- */
  function gasPressed() { return autoInput ? !!autoInput.gas : !!input.gas; }
  function brakePressed() { return autoInput ? !!autoInput.brake : !!input.brake; }
  function turboPressed() { return autoInput ? !!autoInput.turbo : !!input.turbo; }
  function setAutoInput(v) { autoInput = v; } // test / otomatik sürüş için

  function torqueAtSpeed(curve, speedNorm) {
    const s = clamp(speedNorm, 0, 1);
    for (let i = 0; i < curve.length - 1; i++) {
      const a = curve[i], b = curve[i + 1];
      if (s >= a[0] && s <= b[0]) {
        const t = (s - a[0]) / Math.max(1e-9, b[0] - a[0]);
        return lerp(a[1], b[1], t);
      }
    }
    return curve[curve.length - 1][1];
  }

  function wheelGapM(w) {
    const xM = w.body.position.x / PPM;
    const raw = Terrain.surfaceY(xM) - (w.body.position.y + car.wheelRpx);
    const s = Terrain.rideSlopeAt(xM);          // hendek duvarı sıçraması sayılmaz
    // Eğimli zeminde tekerlek merkezinin düşey açıklığı geometrik olarak büyür; bunu düzelt.
    const corr = (car.wheelRpx / PPM) * (Math.sqrt(1 + s * s) - 1);
    return raw / PPM - corr;
  }

  /* ------------------------------- Fizik adımı ----------------------------- */
  function stepPhysics() {
    if (!run || !engine) return;
    const dt = DT;
    const st = car.st, v = car.v;
    const ch = car.chassis;
    const brake = (run.phase === 'running') ? brakePressed() : false;
    const turboBtn = (run.phase === 'running') ? turboPressed() : false;
    // TURBO tek başına da gaza basılmış sayılır (tek parmakla/fareyle kullanım).
    const gas = (run.phase === 'running') ? (gasPressed() || (turboBtn && !brake)) : false;
    const engineOn = engine !== null && run.fuel > 0;
    // TURBO: gazla çalışır; daha çok tork ve son hız, 3 kat yakıt/karbon.
    const turboOn = !!(turboBtn && gas && !brake && engineOn);
    run.turbo = turboOn;
    const turbo = C.game.turbo;
    const geom = geomOf(ch, car.comPx);
    // Zemin parçalarını aracın çevresine göre üret/temizle (ileride yol hiç bitmesin).
    Terrain.syncBodies(engine, geom.x + C.camera.lookAheadM * PPM);
    const ang = ch.angle;
    const cosA = Math.cos(ang), sinA = Math.sin(ang);
    const fwdSpeed = (ch.velocity.x * cosA + ch.velocity.y * sinA) * 60 / PPM;
    const speedM = Math.hypot(ch.velocity.x, ch.velocity.y) * 60 / PPM;
    if (speedM > run.maxSpeedM) run.maxSpeedM = speedM;

    // Yerçekimi: bulunduğumuz araziye göre (Ay'da düşük) yumuşak geçiş
    const terrKey = Terrain.terrainKeyAt(geom.x / PPM);
    const terr = C.terrains[terrKey];
    run.gravFactor = lerp(run.gravFactor, terr.gravity, 0.06);
    engine.gravity.scale = (C.gravityMS2 * PPM / 1e6) * run.gravFactor;

    // Tekerlek teması ve sürtünme
    const gapR = wheelGapM(car.wheels[0]);
    const gapF = wheelGapM(car.wheels[1]);
    car.wheels[0].gapM = gapR; car.wheels[1].gapM = gapF;
    const contactR = gapR < C.game.groundContactM, contactF = gapF < C.game.groundContactM;
    // Şasi zemine değiyorsa (karın üstü oturma) araç havada sayılmaz.
    let belly = false;
    if (engine.pairs && engine.pairs.list) {
      for (const p of engine.pairs.list) {
        if (!p.isActive) continue;
        const la = p.bodyA.label, lb = p.bodyB.label;
        if ((la === 'chassisRect' && lb === 'terrain') || (la === 'terrain' && lb === 'chassisRect')) { belly = true; break; }
      }
    }
    const grounded = contactR || contactF;
    const airborne = !belly && gapR > C.game.airGapM && gapF > C.game.airGapM;
    car.wheels[0].gapM = gapR; car.wheels[1].gapM = gapF;
    run.grounded = grounded; run.airborne = airborne; run.lastGapR = gapR; run.lastGapF = gapF;
    // Yaylı sıçrama uçuşu, ancak gerçekten yere/suya indikten sonra biter.
    if (run.springAir && !airborne && run.time - (run.springT0 || 0) > 0.15) run.springAir = false;

    const topSpeed = st.topSpeed * (turboOn ? turbo.speedMul : 1);
    const omegaCap = (topSpeed / v.wheelR) / 60;               // rad/adım
    const shareFront = clamp(st.frontShare, 0, 0.8);
    const shareRear = 1 - shareFront;
    const totalMassKg = v.mass + 2 * v.wheelMass;
    const gEff = C.gravityMS2 * run.gravFactor;
    const slopeCh = Terrain.rideSlopeAt(geom.x / PPM);
    const invL = 1 / Math.sqrt(1 + slopeCh * slopeCh);
    const tanX = invL, tanY = -slopeCh * invL;                 // +x yönünde birim teğet (y aşağı)
    const vTan = (ch.velocity.x * tanX + ch.velocity.y * tanY) * 60 / PPM; // teğet hız (m/s)
    const curveF = torqueAtSpeed(v.torqueCurve, Math.abs(vTan) / topSpeed);
    const NF = (n) => n * FORCE_K;                             // Newton → Matter kuvvet birimi
    const driveShare = [shareRear, shareFront];
    const contacts = [contactR, contactF];
    const muOf = (i) => clamp(C.terrains[Terrain.terrainKeyAt(car.wheels[i].body.position.x / PPM)].grip * st.grip, 0.05, 1.8);
    const muR = muOf(0), muF = muOf(1);
    const totalDriveN = (st.torque * curveF / v.wheelR) * (turboOn ? turbo.torqueMul : 1); // toplam çekiş kuvveti (N)
    const baseLoadN = totalMassKg * gEff * C.game.tractionLoad * (turboOn ? turbo.pushMul : 1);

    // ---- Çekiş modeli: motor kuvveti, lastik tutuşuyla sınırlıdır ----
    // Matter sürtünmesi bu küçük tekerleklerde sayısal olarak kararsız kaldığı için
    // tekerlek-zemin sürtünmesi düşük tutulur; itki ve fren burada, zemin teğeti
    // boyunca gövdeye uygulanır. Zemin türü (çim/kum/çamur/buz/kar/ay) tutuşu belirler.
    let gasEffort = 0;
    if (grounded) {
      if (gas && engineOn && !brake) {
        // Her aksın tutuş sınırı kendi zemininden gelir; 4 çeker ön aksı da devreye sokar.
        const capRear = contactR ? muR * baseLoadN * (0.58 + 0.10 * shareFront) : 0;
        const capFront = contactF ? muF * baseLoadN * (0.42 + 0.10 * shareFront) : 0;
        let effortCap = 0;
        for (let i = 0; i < 2; i++) {
          const w = car.wheels[i];
          if (!contacts[i] || driveShare[i] <= 0.02) continue;
          const capW = i === 0 ? capRear : capFront;
          const fN = Math.min(totalDriveN * driveShare[i], capW);
          effortCap += fN / Math.max(0.001, totalDriveN * driveShare[i]);
          if (fN > 1e-4) {
            // Kuvvet kütle merkezine uygulanır: enerji şahlanmaya değil ileri ivmeye gider.
            Matter.Body.applyForce(ch, ch.position, { x: NF(fN) * tanX, y: NF(fN) * tanY });
          }
        }
        gasEffort = clamp(effortCap * 0.5, 0, 1);
      } else if (brake && vTan > 0.35) {
        // Fren: tutuş oranında yavaşlatır (buzda fren mesafesi uzar)
        const muB = contactR && contactF ? 0.5 * (muR + muF) : (contactR ? muR : muF);
        const decel = C.game.brakeDecel * Math.min(1, 0.25 + muB / 0.9);
        const fN = -totalMassKg * decel;
        Matter.Body.applyForce(ch, ch.position, { x: NF(fN) * tanX, y: NF(fN) * tanY });
      } else if (brake && !gas && engineOn && vTan <= 0.35) {
        // Geri vites (düşük hızda fren = geri)
        const capRear = contactR ? muR * baseLoadN * (0.58 + 0.10 * shareFront) : 0;
        const capFront = contactF ? muF * baseLoadN * (0.42 + 0.10 * shareFront) : 0;
        for (let i = 0; i < 2; i++) {
          const w = car.wheels[i];
          if (!contacts[i] || driveShare[i] <= 0.02) continue;
          if (vTan < -topSpeed * v.reverseFactor * 0.96) continue;
          const fN = Math.min(totalDriveN * v.reverseFactor * driveShare[i], i === 0 ? capRear : capFront);
          if (fN > 1e-4) Matter.Body.applyForce(ch, ch.position, { x: -NF(fN) * tanX, y: -NF(fN) * tanY });
        }
      } else if (!gas) {
        // Gaz yok: motor freni + yuvarlanma direnci
        const fN = -clamp(vTan, -1, 1) * totalMassKg * C.game.coastDecel;
        if (Math.abs(vTan) > 0.02) Matter.Body.applyForce(ch, ch.position, { x: NF(fN) * tanX, y: NF(fN) * tanY });
      }
    }

    // ---- Tekerleklerin görsel/kinematik dönüşü ----
    // Çekişi Matter sürtünmesi üretmediği için tekerleğin açısal hızı burada,
    // yuvarlanma hızı + zemin tutuşuna bağlı patinajla belirlenir.
    for (let i = 0; i < 2; i++) {
      const w = car.wheels[i], wb = w.body;
      const inC = contacts[i];
      const driven = driveShare[i] > 0.02;
      const muW = i === 0 ? muR : muF;
      const rolling = clamp(vTan / v.wheelR / 60, -omegaCap * 1.5, omegaCap * 1.5);
      let target = wb.angularVelocity;
      if (!inC) {
        if (gas && engineOn && driven) target = Math.min(omegaCap * 1.2, wb.angularVelocity + omegaCap * 0.07);
        else if (brake) target = wb.angularVelocity * 0.93;
        else target = wb.angularVelocity * 0.996;
      } else if (gas && engineOn && !brake && driven) {
        const slip = clamp(1 - muW / 0.9, 0, 1);               // düşük tutuş → patinaj
        target = Math.min(omegaCap * (1.15), rolling + omegaCap * (0.12 + 0.80 * slip) * (0.35 + 0.65 * curveF));
      } else if (brake && (vTan > 0.35 || (!gas && !(engineOn && vTan <= 0.35)))) {
        target = 0;                                            // fren kilidi
      } else {
        target = rolling;
      }
      const k = inC ? 0.45 : 0.10;
      // Matter açısal hızı konum farkından hesaplar; bu yüzden Body.setAngularVelocity kullanılır.
      Matter.Body.setAngularVelocity(wb, wb.angularVelocity + (target - wb.angularVelocity) * k);
      if (Math.abs(wb.angularVelocity) > omegaCap * 1.6) Matter.Body.setAngularVelocity(wb, sgn(wb.angularVelocity) * omegaCap * 1.6);
    }

    // Havada: GAZ burnu kaldırır (ekran koordinatında negatif yön), FREN burnu indirir.
    // Matter'ın yay Constraint'leri şasinin dönüşünü hava ne kadar torkla zorlasak da
    // neredeyse tümüyle engellediği için hava dönüşü burada doğrudan açısal hızla
    // yönetilir; yaylar havada devre dışıdır (tekerlekler şasiye sabitlenir).
    // GAZ/FREN havada sürekli döndürür: basılı tutulursa araç takla atar. Kumanda
    // yokken burun uçuş yönüne döner; dengeleme zayıftır, inişe yatık girilebilir.
    if (airborne) {
      const spinCapS = C.game.airSpinRadPerSec * (v.airSpinMul === undefined ? 1 : v.airSpinMul) * (turboOn ? 1.25 : 1); // rad/s
      const flightAng = clamp(Math.atan2(ch.velocity.y, Math.abs(ch.velocity.x) + 0.5), -0.55, 0.55);
      // Yaylı sıçramada (springAir) hava dönüşü kilitlidir: araç karşıya düz iner.
      const hasInput = (run.phase === 'running' && engineOn && gas !== brake && !run.springAir);
      const dA = normAngle(ch.angle - (run.airLastAng === undefined ? ch.angle : run.airLastAng));
      run.airUnwrapped = (run.airUnwrapped || 0) + dA;
      run.airLastAng = ch.angle;
      const theta = run.airUnwrapped;
      const wNow = ch.angularVelocity * 60;                   // rad/s
      let wS;
      if (hasInput) {
        // GAZ: burnu kaldır (sürekli dönüş), FREN: burnu indir (sürekli dönüş)
        const wDesS = (gas ? -1 : 1) * spinCapS;
        wS = clamp(wNow + (wDesS - wNow) * G.airDamp, -spinCapS * 1.6, spinCapS * 1.6);
      } else {
        // Kumanda yokken burun uçuş yönüne hizalanır (zayıf PD dengeleme).
        const target = flightAng + TAU * Math.round((theta - flightAng) / TAU);
        const diff = target - theta;
        const gapMin = Math.min(gapR, gapF);
        const rescue = gapMin < 0.9 && ch.velocity.y > 0.02;  // inişe yakın: biraz daha çok düzelt
        const kp = rescue ? G.airRescueKp : G.airKp, kd = rescue ? G.airRescueKd : G.airKd;
        const wDesS = clamp(diff * kp - wNow * kd, -spinCapS, spinCapS);
        wS = clamp(wNow + (wDesS - wNow) * (rescue ? G.airRescueDamp : G.airDamp), -spinCapS * 1.6, spinCapS * 1.6);
      }
      Matter.Body.setAngularVelocity(ch, wS / 60);
    } else {
      run.airUnwrapped = 0; run.airLastAng = undefined;
    }
    // Aşırı hız sınırı: araç son hızının (topSpeed × speedCapFactor) üstüne çıkamaz.
    // Yaylı sıçrama uçuşunda hız sınırı uygulanmaz (yukarı fırlatma hızı korunur).
    const maxLin = Math.max(topSpeed * C.game.speedCapFactor, 2) * PPM / 60;
    const vmag = Math.hypot(ch.velocity.x, ch.velocity.y);
    if (vmag > maxLin && !run.springAir) {
      const k = maxLin / vmag;
      Matter.Body.setVelocity(ch, { x: ch.velocity.x * k, y: ch.velocity.y * k });
    }
    // Hız sınırı tekerleklere de uygulanır (patinajda aşırı dönmesin).
    for (const w of car.wheels) {
      const wb = w.body;
      if (Math.abs(wb.angularVelocity) > omegaCap * 1.6) Matter.Body.setAngularVelocity(wb, sgn(wb.angularVelocity) * omegaCap * 1.6);
    }

    // Süspansiyon yay-sönümleyici kuvvetleri (motor adımından önce)
    applySuspension();

    // Motor adımı
    Matter.Engine.update(engine, DT_MS);
    clampSuspension();
    guardUnderground();

    // ---- Telemetri (adım sonrası) ----
    run.time += DT;
    if (run.phase === 'ending') {
      run.endTimer -= DT;
      if (run.endTimer <= 0) finalizeRun();
    }
    const g2 = geomOf(ch, car.comPx);
    const xM = g2.x / PPM;
    run.distanceM = Math.max(0, xM - C.startX);
    if (run.distanceM > run.maxDistM) run.maxDistM = run.distanceM;

    // Enerji tüketimi ve emisyon (yalnızca sürüş sırasında)
    if (run.phase === 'running') {
      const fu = v.fuelUse;
      const slopeSigned = Terrain.rideSlopeAt(xM);
      const throttle = gas ? 1 : 0;
      const slopeUp = Math.max(0, slopeSigned);
      // Yakıt yalnızca gaza basılıyken azalır: gaza basmıyorken ve yokuş inerken azalmaz.
      let rate = 0;
      if (throttle) {
        rate = fu.drive + fu.speed * Math.abs(fwdSpeed) + fu.uphill * slopeUp;
      }
      rate *= st.fuelFactor; // Yeşil Verimlilik paketi
      if (turboOn) rate *= turbo.costMul; // TURBO: 3 kat yakıt; emisyon da yakıttan geldiği için 3 kat karbon
      // Elektrikli araçta rejeneratif frenleme: frenleme enerjiyi geri kazandırır.
      if (v.electric && brake && run.fuel < run.tank) {
        const regen = (0.6 + 0.4 * Math.abs(fwdSpeed)) * DT;
        run.fuel = Math.min(run.tank, run.fuel + regen);
      }
      const burn = (run.fuel > 0) ? Math.min(run.fuel, rate * DT) : 0;
      if (run.fuel > 0) {
        run.fuel -= burn;
        if (run.fuel < 0) run.fuel = 0;
        run.fuelUsed += burn;
        run.emissionGross += burn * st.emissionFactor;
      }
      run.carbonNet = Math.max(0, run.emissionGross - run.leafOffsetRaw);
      if (run.fuel <= C.game.lowFuelWarn && !run.fuelWarned) {
        run.fuelWarned = true;
        AudioSys.sfx('warn');
        pushPopup(g2.x, g2.y - 14, STRINGS.fuelLow, 'amber', 1, 1.4);
      }
      if (run.fuel <= 0) {
        pushPopup(g2.x, g2.y - 14, STRINGS.noFuel, 'orange', 1, 1.4);
        AudioSys.sfx('error');
      }
    } else if (run.fuel <= 0) {
      run.carbonNet = Math.max(0, run.emissionGross - run.leafOffsetRaw);
    }

    // Karbon uyarısı ve bitişi
    if (run.phase === 'running') {
      const ratio = run.carbonNet / Math.max(0.001, run.carbonBudgetKg);
      if (ratio >= 0.8 && !run.carbonWarned) {
        run.carbonWarned = true; AudioSys.sfx('warn');
        pushPopup(g2.x, g2.y - 26, STRINGS.carbonWarn, 'orange', 1, 1.3);
      }
      if (run.carbonNet >= run.carbonBudgetKg - 1e-9) {
        endRun('carbon');
      }
    }

    // Toplanabilirler (yalnızca sürüş sırasında)
    if (run.phase === 'running') collectPickups(g2);
    // Hendek suyu ve yaylı sıçrama (yalnızca sürüş sırasında)
    if (run.phase === 'running') {
      updateWater(g2);
      if (run.phase === 'running') checkSprings(g2, vTan, grounded);
    }

    // Havada kalma ve iniş (takla sayacı yoktur)
    run.prevAngle = ch.angle;
    if (airborne) {
      run.airTime += DT;
      run.wasAirborne = true;
    } else {
      if (run.wasAirborne) {
        // Dik/ters inişte anında bitiş yoktur: araç yere çarpar, zıplar ve
        // kendini düzeltmeye çalışır. Tamamen ters kalırsa aşağıdaki ters dönme
        // denetimi bitirir; takılan araç E ile kurtarılır.
        // İniş: dikey hıza göre toz ve sarsıntı
        const impact = Math.max(0, ch.velocity.y);
        if (impact > 0.45) {
          const power = clamp(impact / 0.35, 0.4, 3.2);
          cam.shake = Math.max(cam.shake, Math.min(5, power * 1.6));
          burst(g2.x, g2.y + 0.5 * PPM, Math.round(4 + power * 3), ['fog', 'sand', 'steel'], { speed: 1.0, dir: Math.PI, spread: Math.PI * 0.9, life: 0.4, grav: 0.03, up: 0.1, jitter: 8 });
          if (impact > 0.6) AudioSys.sfx('land');
        }
        run.wasAirborne = false;
      }
    }

    // Egzoz dumanı (elektrikli araçta duman yok; turboda kıvılcım). Emisyon faktörü
    // yükseldikçe duman koyulaşır; turbo açıkken alev rengi parçacık çıkar.
    if (run.phase === 'running') {
      run.exhaustTimer -= DT;
      if (gas && run.fuel > 0 && run.exhaustTimer <= 0) {
        run.exhaustTimer = turboOn ? 0.035 : 0.075;
        const exL0 = v.exhaustLocal || { x: -v.bodyW * 0.52, y: v.bodyH * 0.15 };
        // Egzoz ağzı: büyütülmüş araç resminde de resmin arka altına denk gelsin.
        const exGy = v.wheelDrop + v.wheelR, exS = v.artScale || 1;
        const exL = exS === 1 ? exL0 : { x: exL0.x * exS, y: exGy + (exL0.y - exGy) * exS };
        const exLocal = rot({ x: exL.x * PPM - car.comPx.x, y: exL.y * PPM - car.comPx.y }, ch.angle);
        const ex = { x: ch.position.x + exLocal.x, y: ch.position.y + exLocal.y };
        const col = v.electric ? (turboOn ? (Math.random() < 0.5 ? 'sky' : 'ice') : null)
          : (turboOn ? (Math.random() < 0.5 ? 'amber' : 'orange') : fuelSmokeColor(st));
        if (col) {
          addParticle({
            x: ex.x + (Math.random() - 0.5) * 2, y: ex.y + (Math.random() - 0.5) * 2,
            vx: -cosA * (turboOn ? 0.55 : 0.25) - Math.cos(ch.angle) * fwdSpeed * 0.02 + (Math.random() - 0.5) * 0.12,
            vy: (turboOn ? -0.12 : -0.28) - Math.random() * 0.12, life: turboOn ? 0.35 : 0.55, maxLife: turboOn ? 0.35 : 0.55,
            color: col, size: turboOn ? 2 : (Math.random() < 0.35 ? 2 : 1), grav: -0.004, drag: 0.97
          });
        }
      }
    }

    // Tavan teması / ters dönme: aracın ÜSTÜ (tavan, görsel gövdenin üst kenarı)
    // yere değerse ya da araç yerde ters kalırsa sürüş "TERS DÖNDÜ!" ile biter.
    // Dik (burun/kuyruk üstü) çarpma bitiş değildir; araç zıplayıp yön değiştirebilir.
    if (run.phase === 'running') {
      const tilt = Math.abs(normAngle(ch.angle));
      let roofHit = false;
      // Tavan teması yalnızca araç gerçekten ters/yatıkken (üst yönü aşağı
      // bakar haldeyken, ~108°'den fazla) sayılır. Dik (~90°) burun/kuyruk üstü
      // çarpmada tavan yere değmiş sayılmaz; araç zıplayıp dönebilir.
      const upDown = -Math.cos(ch.angle);            // üst vektörünün dünya +y bileşeni
      if (!airborne && upDown > 0.30) {
        for (const pt of roofSamplePoints()) {
          const pxM = clamp(pt.x / PPM, 0, C.trackLengthM);
          if (pt.y > Terrain.surfaceY(pxM) - 0.03 * PPM) { roofHit = true; break; }
        }
      }
      if (roofHit) {
        cam.shake = 6;
        burst(g2.x, g2.y, 14, ['steel', 'fog', 'orange'], { speed: 1.4, life: 0.55, grav: 0.02, up: 0.25 });
        endRun('flip');
      } else if (tilt > C.game.upsideDownRad) {
        if (airborne) run.upsideTimer = 0;
        else {
          run.upsideTimer += DT;
          if (run.upsideTimer > C.game.upsideDownStopSec) {
            cam.shake = 5;
            burst(g2.x, g2.y, 12, ['steel', 'fog', 'orange'], { speed: 1.3, life: 0.5, grav: 0.02, up: 0.2 });
            endRun('flip');
          }
        }
      } else {
        run.upsideTimer = 0;
      }
    }

    // Takılma: araç 3 saniyedir neredeyse hiç ilerleyemiyorsa (rampa tepesinde karın
    // üstü oturma, çukura sıkışma) OTOMATİK kurtarma YOK. Ekranda "Sıkıştın mı?"
    // düğmesi çıkar; oyuncu E'ye basar ya da düğmeye dokunursa araç kurtarılır.
    if (run.phase === 'running') {
      // "Aynı yerde kalma": araç son çapa noktasından 0,6 m'den fazla uzaklaşamadıysa süre işler.
      const xNowM = g2.x / PPM;
      if (run.stuckAnchor === undefined || Math.abs(xNowM - run.stuckAnchor) > 0.6) {
        run.stuckAnchor = xNowM; run.stuckTimer = 0; run.stuckPrompt = false;
      } else if (run.time > 1.2) {
        run.stuckTimer += DT;
      }
      if (run.stuckTimer >= G.stuckPromptSec && run.fuel > 0) run.stuckPrompt = true;
    }

    // Enerji bitti ve araç durdu
    if (run.phase === 'running' && run.fuel <= 0) {
      const slow = Math.hypot(ch.velocity.x, ch.velocity.y) * 60 / PPM;
      if (slow < 0.35) run.stoppedTimer += DT; else run.stoppedTimer = 0;
      if (run.stoppedTimer > 0.85) endRun('fuel');
    }

    // Bitiş çizgisi
    if (run.phase === 'running' && xM >= C.trackLengthM) endRun('finish');

    // Kamera
    const targetX = g2.x + C.camera.lookAheadM * PPM * (fwdSpeed < -1.5 ? 0.35 : 1);
    const targetY = g2.y - 0.10 * PPM;
    cam.x += (targetX - cam.x) * C.camera.followX;
    cam.y += (targetY - cam.y) * C.camera.followY;
    cam.shake *= 0.86;
    if (cam.shake < 0.15) cam.shake = 0;
  }

  /** Aracın tavan (üst) noktalarının dünya konumları (5 örnek): görsel gövdenin
   *  üst kenarı (resim varsa resim boyu × artScale), yoksa fizik gövdesinin üstü.
   *  Tavanın yere değip değmediğini anlamak için kullanılır. */
  function roofSamplePoints() {
    const ch = car.chassis, v = car.v, artS = v.artScale || 1;
    const sd = (typeof IMAGE_SPRITE_DEFS !== 'undefined') ? IMAGE_SPRITE_DEFS[v.sprite] : null;
    let xL, xR, topY;
    if (sd) {
      const restPx = (v.wheelDrop + v.wheelR) * PPM;
      // Rest: resmin altı zemin çizgisinde (geom + restPx). Üst kenarın %6 içi.
      topY = restPx - sd.h * artS * 0.94;
      xL = -sd.ox * artS * 0.88; xR = (sd.w - sd.ox) * artS * 0.88;
    } else {
      topY = -(v.bodyH * artS * 0.5) * PPM;
      xL = -v.bodyW * artS * 0.45 * PPM; xR = v.bodyW * artS * 0.45 * PPM;
    }
    const ca = Math.cos(ch.angle), sa = Math.sin(ch.angle);
    const out = [];
    for (let i = 0; i < 5; i++) {
      const lx = xL + (xR - xL) * (i / 4) - car.comPx.x;
      const ly = topY - car.comPx.y;
      out.push({ x: ch.position.x + lx * ca - ly * sa, y: ch.position.y + lx * sa + ly * ca });
    }
    return out;
  }

  /* Yolun altına kaçma önleyici (otomatik kurtarma DEĞİLDİR): bir tekerlek
   * zemin çizgisinin altına indiyse tüm araç (şasi + iki tekerlek) aynı miktar
   * yukarı kaldırılır ve aşağı hızı küçük bir sıçramaya çevrilir. Araç ileri
   * geri taşınmaz; E ile kurtarma davranışı değişmez. Yüzeyin normaline göre
   * hesaplanır; eğimli zeminde tekerleğin doğal yüksekliği (r·√(1+s²)) korunur. */
  function guardUnderground() {
    const ch = car.chassis;
    let liftPx = -Infinity;
    for (const w of car.wheels) {
      const wxM = clamp(w.body.position.x / PPM, 0, C.trackLengthM);
      const s = Terrain.rideSlopeAt(wxM);
      const need = w.body.position.y + car.wheelRpx * Math.sqrt(1 + s * s) - Terrain.surfaceY(wxM);
      if (need > liftPx) liftPx = need;
    }
    if (liftPx <= 0.03 * PPM) return;                   // 3 cm'lik doğal oturma payı
    const lift = liftPx + 0.01 * PPM;
    Matter.Body.translate(ch, { x: 0, y: -lift });
    for (const w of car.wheels) Matter.Body.translate(w.body, { x: 0, y: -lift });
    // Aşağı giden hızı sıçramaya çevir (araç yüzeye hafifçe geri zıplar)
    const up = (vel) => -Math.max(0.12, Math.abs(vel) * 0.35);
    if (ch.velocity.y > 0) Matter.Body.setVelocity(ch, { x: ch.velocity.x, y: up(ch.velocity.y) });
    for (const w of car.wheels) if (w.body.velocity.y > 0) Matter.Body.setVelocity(w.body, { x: w.body.velocity.x, y: up(w.body.velocity.y) });
  }

  /** Oyuncu E'ye basınca / ekrandaki düğmeye dokununca: aracı biraz geriden, zemine
   *  paralel ve durmuş hâlde tekrar koyar. Yalnızca "sıkıştın mı?" uyarısı varken çalışır. */
  function rescue() {
    if (!car || !run || run.phase !== 'running' || !run.stuckPrompt) return false;
    const g = geomOf(car.chassis, car.comPx);
    recoverCar(g.x / PPM);
    run.stuckTimer = 0; run.stuckPrompt = false; run.stuckAnchor = undefined;
    return true;
  }

  /** Aracı güvenli bir noktaya (5 m ızgaranın gerisindeki noktaya), zemine
   *  paralel ve durmuş hâlde koyar. Yalnızca oyuncunun E/kurtarma isteğiyle çağrılır. */
  function recoverCar(xM) {
    if (!car || !run) return;
    const v = car.v, PPM_ = PPM;
    const back0 = clamp(Math.floor((xM - 1.6) / 5) * 5, C.startX + 0.5, C.trackLengthM - 20);
    let xT = C.startX + 0.5 + Math.floor((Math.max(0, back0 - C.startX - 0.5)) / 5) * 5;
    // Hendek içine ya da yayın üstüne denk geliyorsa 5 m geriye kaydır.
    for (let tries = 0; tries < 60; tries++) {
      let bad = false;
      for (const g of Terrain.gaps) {
        const pre = g.type === 'spring' ? 5.4 : 0.8;
        if (xT > g.x0 - pre && xT < g.x1 + 1.2) { bad = true; break; }
      }
      if (!bad && !Terrain.gapAt(xT + 0.5) && !Terrain.gapAt(xT - 0.8)) break;
      xT -= 5;
      if (xT < C.startX + 0.5) { xT = C.startX + 0.5; break; }
    }
    const ang = Terrain.surfaceAngle(xT);
    const geomX = xT * PPM_;
    const geomY = Terrain.surfaceY(xT) - ((v.wheelDrop + v.wheelR) / Math.max(0.5, Math.cos(ang)) + 0.05) * PPM_;
    const ch = car.chassis;
    const off = rot(car.comPx, ang);
    Matter.Body.setAngle(ch, ang);
    Matter.Body.setPosition(ch, { x: geomX + off.x, y: geomY + off.y });
    Matter.Body.setVelocity(ch, { x: 0, y: 0 });
    Matter.Body.setAngularVelocity(ch, 0);
    for (const w of car.wheels) {
      const p = rot({ x: w.lx, y: w.ly }, ang);
      Matter.Body.setPosition(w.body, { x: geomX + p.x, y: geomY + p.y });
      Matter.Body.setVelocity(w.body, { x: 0, y: 0 });
      Matter.Body.setAngularVelocity(w.body, 0);
    }
    run.prevAngle = ang;
    run.wasAirborne = false; run.upsideTimer = 0; run.stoppedTimer = 0;
    pushPopup(geomX, geomY - 18, STRINGS.stuckRescued, 'amber', 1, 1.4);
    AudioSys.sfx('select');
  }

  /* ------------------------------ Toplanabilirler -------------------------
   * Toplama alanı araç gövdesine göre büyür: aracın görünür boyu ve yüksekliği
   * (artScale dahil) kadar, şasinin açısına göre dönen bir dikdörtgen. Böylece
   * büyük araçlar (tır) yoldaki yaprak ve benzini ıskalamaz; motosiklette alan
   * aracın kendi boyuna göre küçük kalır. */
  function pickupBox() {
    const v = car.v, s = v.artScale || 1;
    return { hx: (v.bodyW * s * 0.5 + 0.55) * PPM, hy: (v.bodyH * s * 0.5 + 0.65) * PPM };
  }
  function inPickupBox(g2, px, py, box) {
    const dx = px - g2.x, dy = py - g2.y;
    const ca = Math.cos(car.chassis.angle), sa = Math.sin(car.chassis.angle);
    const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
    return Math.abs(lx) <= box.hx && Math.abs(ly) <= box.hy;
  }
  function collectPickups(g2) {
    const box = pickupBox();
    for (const l of Terrain.leaves) {
      if (l.got) continue;
      if (inPickupBox(g2, l.x, l.y, box)) {
        l.got = true;
        run.leavesCollected += 1;
        run.leafOffsetRaw += C.leaves.carbonOffsetKg;
        run.carbonNet = Math.max(0, run.emissionGross - run.leafOffsetRaw);
        pushPopup(l.x, l.y - 6, '+1', 'leaf', 1, 0.55);
        burst(l.x, l.y, 5, ['leaf', 'leafL', 'amber', 'paper'], { speed: 0.9, life: 0.4, grav: 0.01, up: 0.15 });
        AudioSys.sfx('leaf');
      }
    }
    for (const f of Terrain.fuels) {
      if (f.got) continue;
      if (inPickupBox(g2, f.x, f.y, box)) {
        f.got = true;
        const before = run.fuel;
        run.fuel = Math.min(run.tank, run.fuel + C.fuel.pickupAmount);
        const added = Math.round(run.fuel - before);
        run.stoppedTimer = 0; run.fuelWarned = run.fuel <= C.game.lowFuelWarn && run.fuel > 0 ? run.fuelWarned : false;
        const elec = car.v.electric;
        pushPopup(f.x, f.y - 10, (elec ? STRINGS.pickupCharge : STRINGS.pickupFuel).replace('{n}', fmt(added, 0)), elec ? 'sky' : 'amber', 1, 1.0);
        burst(f.x, f.y, 8, elec ? ['sky', 'ice', 'leafL'] : ['amber', 'orange', 'cream'], { speed: 1.1, life: 0.45, grav: 0.01, up: 0.2 });
        AudioSys.sfx('fuel');
      }
    }
    // Yıldızlar (250 m, 500 m): aracın merkezi yıldızın yanından geçerken toplanır.
    for (const s of Terrain.stars) {
      if (s.got) continue;
      if (Math.abs(g2.x - s.x) <= 1.15 * PPM && Math.abs(g2.y - s.y) <= 1.9 * PPM) {
        s.got = true;
        run.starsMask |= (1 << s.index);
        pushPopup(s.x, s.y - 10, STRINGS.pickupStar, 'amber', 1, 1.0);
        burst(s.x, s.y, 10, ['amber', 'cream', 'paper'], { speed: 1.2, life: 0.5, grav: 0.01, up: 0.2 });
        AudioSys.sfx('star');
      }
    }
    // Bayrak (750 m): alınınca arazi tamamlanır; sıradaki arazi açılır.
    const fl = Terrain.flag;
    if (fl && !fl.got && Math.abs(g2.x - fl.x) <= 1.5 * PPM && Math.abs(g2.y - fl.y) <= 3.4 * PPM) {
      fl.got = true;
      run.flagGot = true;
      pushPopup(fl.x, fl.y - 0.9 * PPM, STRINGS.pickupFlag, 'leafL', 1, 1.4);
      burst(fl.x, fl.y, 16, ['leaf', 'leafL', 'amber', 'paper'], { speed: 1.6, life: 0.6, grav: 0.015, up: 0.4 });
      AudioSys.sfx('win');
      endRun('finish');
    }
  }

  /* ---------------------- Hendek suyu ve yaylı sıçrama -------------------- */
  /** Hendek suyu: yaylı hendekten karşıya geçilemezse araç suya düşer; su içinde
   *  hareket güçlü biçimde yavaşlar (otomatik kurtarma yok; E / KURTAR). */
  function updateWater(g2) {
    const xM = g2.x / PPM;
    const g = Terrain.gapAt(xM);
    let wet = false;
    if (g && g.type === 'spring') {
      const wy = Terrain.BASE_Y - g.waterElev * PPM;
      if (g2.y > wy + 0.15 * PPM) wet = true;
    }
    if (wet && !run.inWater) {
      burst(g2.x, Terrain.BASE_Y - g.waterElev * PPM, 18, ['sky', 'ice', 'paper'], { speed: 1.7, life: 0.6, grav: 0.05, up: 0.9, spread: 2.4, jitter: 10 });
      pushPopup(g2.x, g2.y - 14, STRINGS.waterSplash, 'sky', 1, 0.9);
      AudioSys.sfx('splash');
      cam.shake = Math.max(cam.shake, 3);
    }
    run.inWater = wet;
    if (!wet) return;
    const ch = car.chassis;
    Matter.Body.setVelocity(ch, { x: ch.velocity.x * 0.90, y: ch.velocity.y * 0.90 });
    Matter.Body.setAngularVelocity(ch, ch.angularVelocity * 0.92);
    for (const w of car.wheels) {
      Matter.Body.setVelocity(w.body, { x: w.body.velocity.x * 0.88, y: w.body.velocity.y * 0.88 });
    }
  }

  /** Yaylı hendeğin önündeki yay: araç yayın üstünden ileri doğru geçerken yay
   *  tetiklenir ve aracı karşı ağızın ötesindeki iniş noktasına düşecek hızla
   *  yukarı fırlatır. Uçuş boyunca hava dönüşü kilitlenir (araç düz kalır). */
  function checkSprings(g2, vTan, onGround) {
    const xM = g2.x / PPM;
    for (const g of Terrain.gaps) {
      if (g.type !== 'spring') continue;
      if (Math.abs(xM - g.padX) > 0.55) continue;
      if (g.springT >= 0 && run.time - g.springT < 0.8) continue;
      if (!onGround || vTan < 0.5) continue;
      launchFromSpring(g, vTan);
      break;
    }
  }
  function launchFromSpring(g, vTan) {
    const ch = car.chassis, v = car.v, st = car.st;
    const PPMV = PPM / 60;                      // m/s → px/adım
    const gEff = C.gravityMS2 * run.gravFactor;
    const gPx = gEff * PPM / 3600;               // px/adım² (Matter yerçekimi)
    const landX = g.x1 + C.gaps.landMarginM;
    const targetPx = (landX - g.padX) * PPM;
    const y0Px = Terrain.surfaceY(g.padX);
    const dyPx = Terrain.surfaceY(landX) - y0Px; // iniş kotu − kalkış kotu (aşağı +)
    const u = 1 - (v.airDrag.chassis || 0.004);  // her adımda hız çarpanı (Matter frictionAir)
    // Havadayken süspansiyon yayları (sarkma) şasiyi hafifçe yukarı iter: şasinin
    // etkin düşüş ivmesi tam g değil, yaklaşık 0,75 g'dir. Hesaba katılır.
    const gEffPx = gPx * 0.75;
    const topSpeed = st.topSpeed;
    let vx = clamp(Math.max(vTan + 1.5, 8.0), 8.0, Math.max(8.0, topSpeed * 1.25));  // m/s (yatay kalkış hızı)
    // Uçuş: v_n = v_{n-1}·u + gEffPx. Yatay hedefe ilk düşüşte (y ≥ dy) ulaşılacak
    // vy0 ikili aramayla bulunur (vy0 ne kadar yukarıysa menzil o kadar uzun).
    const sim = (vx0px, vy0px) => {
      let x = 0, y = 0, vx = vx0px, vy = vy0px, n = 0;
      while (n < 420) {
        vx *= u; vy = vy * u + gEffPx; x += vx; y += vy; n++;
        if (n > 4 && y >= dyPx) break;
      }
      return { x, n, landed: y >= dyPx };
    };
    let vxPx = vx * PPMV;
    for (let tries = 0; tries < 4; tries++) {
      vxPx = vx * PPMV;
      if (sim(vxPx, -60).x >= targetPx) break;
      vx = Math.min(vx * 1.12, Math.max(9.0, topSpeed * 1.6));
    }
    let lo = -60, hi = -0.5;
    if (sim(vxPx, lo).x >= targetPx) {
      for (let it = 0; it < 26; it++) {
        const mid = 0.5 * (lo + hi);
        if (sim(vxPx, mid).x >= targetPx) lo = mid; else hi = mid;
      }
      const vyPx = lo;
      Matter.Body.setVelocity(ch, { x: vx * PPMV, y: vyPx });
      Matter.Body.setAngularVelocity(ch, 0);
      for (const w of car.wheels) {
        Matter.Body.setVelocity(w.body, { x: vx * PPMV, y: vyPx });
        Matter.Body.setAngularVelocity(w.body, 0);
      }
      run.airUnwrapped = 0; run.airLastAng = undefined;
      run.springAir = true;
    } else {
      // Hesap tutmazsa (çok uç durum): en güçlü yukarı fırlatma yine de uygulanır.
      Matter.Body.setVelocity(ch, { x: vxPx, y: lo });
      Matter.Body.setAngularVelocity(ch, 0);
      for (const w of car.wheels) { Matter.Body.setVelocity(w.body, { x: vxPx, y: lo }); Matter.Body.setAngularVelocity(w.body, 0); }
      run.springAir = true;
    }
    g.springT = run.time;
    run.springT0 = run.time;
    cam.shake = Math.max(cam.shake, 3.5);
    burst(g.padX * PPM, y0Px, 10, ['amber', 'cream', 'steel'], { speed: 1.3, life: 0.4, grav: 0.02, up: 0.5, spread: 2.2 });
    AudioSys.sfx('spring');
  }

  /* --------------------------------- Bitiş -------------------------------- */
  function endRun(reason) {
    if (!run || run.phase !== 'running') return;
    run.phase = 'ending';
    run.endReason = reason;
    run.endTimer = C.game.endDelaySec;
    if (reason === 'crash' || reason === 'flip') AudioSys.sfx('crash');
    else if (reason === 'carbon') { AudioSys.sfx('carbon'); cam.shake = 3; }
    else if (reason === 'finish') AudioSys.sfx('win');
    else if (reason === 'fuel') AudioSys.sfx('error');
  }

  function finalizeRun() {
    if (!run || run.phase === 'done') return;
    run.phase = 'done';
    const prof = State.profile;
    const distanceM = Math.round(run.maxDistM * 10) / 10;
    const airInterval = Math.max(0.001, C.leaves.airBonusIntervalSec);
    const airBonusLeaves = Math.floor(run.airTime / airInterval + 1e-6) * C.leaves.airBonusPerInterval;
    const oldBest = prof.bestDistance || 0;
    const willRecord = distanceM > oldBest + 0.5;
    const recordBonusLeaves = willRecord ? C.leaves.recordBonus : 0;
    const infoScore = run.leavesCollected + airBonusLeaves + recordBonusLeaves;
    const settle = State.settleRun(infoScore, distanceM);
    // Arazi ilerlemesi: yıldızlar (250 m, 500 m) her sürüşte kaydedilir; bayrak
    // (750 m) alındıysa arazi tamamlanır ve sıradaki arazinin kilidi açılır.
    const levelKey = run.levelKey;
    const starsEarned = ((run.starsMask & 1) ? 1 : 0) + ((run.starsMask & 2) ? 1 : 0);
    const flagGot = !!run.flagGot;
    const unlockedNext = flagGot ? State.completeTerrain(levelKey, starsEarned) : (State.recordTerrainStars(levelKey, starsEarned), null);
    const starsBest = State.profile.terrainStars[levelKey] || 0;
    run.unlockedNext = unlockedNext;
    run.starsBest = starsBest;
    const report = {
      vehicleId: run.vehicleId, vehicleName: car.v.name, vehicleKind: car.v.kind, electric: car.v.electric,
      reason: run.endReason, distanceM, timeSec: run.time, maxSpeedM: run.maxSpeedM,
      leavesCollected: run.leavesCollected, airTimeSec: run.airTime,
      airBonusLeaves, recordBonusLeaves, infoScore,
      newRecord: settle.newRecord, oldBest: Math.round(oldBest * 10) / 10, totalLeaves: settle.totalLeaves,
      fuelUsed: run.fuelUsed, ecoStats: car.st, earnedLeaves: infoScore,
      levelKey, levelName: C.terrains[levelKey].name, starsEarned, starsBest, flagGot,
      unlockedNext, unlockedNextName: unlockedNext ? C.terrains[unlockedNext].name : null
    };
    run.report = report;
    run.phase = 'done';
    if (typeof Game.onFinished === 'function') Game.onFinished(report);
  }

  /* -------------------------- Çerçeve güncellemesi ------------------------- */
  function updateFrame(dtMs) {
    const dt = Math.min(dtMs, 100) / 1000;
    updateVisuals(dt, dtMs);
    if (!engine || !run) return;
    if (run.phase === 'countdown') {
      // Başlangıç geri sayımı: fizik donuk, ekranda 3-2-1-BAŞLA oynar.
      run.countdown = Math.max(0, run.countdown - dt);
      if (run.countdown <= 0) { run.phase = 'running'; run.time = 0; acc = 0; AudioSys.sfx('start'); }
      return;
    }
    if (run.phase === 'paused' || run.phase === 'done') {
      AudioSys.motorStop();
      return;
    }
    const brake = run.phase === 'running' ? brakePressed() : false;
    const gas = run.phase === 'running' ? (gasPressed() || (!!turboPressed() && !brake)) : false;
    const turbo = run.phase === 'running' && !!turboPressed() && gas && !brake && run.fuel > 0;
    acc += Math.min(dtMs, 90);
    let steps = 0;
    while (acc >= DT_MS && steps < C.maxCatchUpSteps) {
      acc -= DT_MS; steps++;
      stepPhysics();
      if (!run || run.phase === 'done') break;
    }
    if (steps >= C.maxCatchUpSteps) acc = 0;
    // Motor sesi
    const ch = car.chassis;
    const sp = Math.hypot(ch.velocity.x, ch.velocity.y) * 60 / PPM;
    AudioSys.motor(run.phase === 'running' || run.phase === 'ending', gas ? (turbo ? 1.7 : 1) : 0, (sp / Math.max(1, car.st.topSpeed)) * (turbo ? 1.3 : 1), run.fuel > 0, car.id);
  }
  function updateVisuals(dt, dtMs) {
    for (let i = gameParticles.length - 1; i >= 0; i--) {
      const p = gameParticles[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= p.drag; p.vy *= p.drag; p.life -= dt;
      if (p.life <= 0) gameParticles.splice(i, 1);
    }
    for (let i = gamePopups.length - 1; i >= 0; i--) {
      const p = gamePopups[i];
      p.y -= 0.22; p.life -= dt;
      if (p.life <= 0) gamePopups.splice(i, 1);
    }
  }

  function pause() { if (run && run.phase === 'running') { run.phase = 'paused'; AudioSys.motorStop(); return true; } return false; }
  function resume() { if (run && run.phase === 'paused') { run.phase = 'running'; acc = 0; return true; } return false; }
  function abandon() { destroyWorld(); run = null; gameParticles = []; gamePopups = []; AudioSys.motorStop(); }
  function isPaused() { return !!(run && run.phase === 'paused'); }

  /** Test ve hata ayıklama için anlık durum. */
  function debugState() {
    if (!run || !car) return { phase: 'none' };
    const ch = car.chassis;
    const g = geomOf(ch, car.comPx);
    const ca = Math.cos(ch.angle), sa = Math.sin(ch.angle);
    const travelOf = (w) => {
      const dx = w.body.position.x - ch.position.x, dy = w.body.position.y - ch.position.y;
      return (-dx * sa + dy * ca - (w.ly - car.comPx.y)) / PPM;
    };
    return {
      phase: run.phase, vehicleId: run.vehicleId, xM: g.x / PPM, distanceM: run.distanceM, maxDistM: run.maxDistM,
      maxSpeedM: run.maxSpeedM,
      speedM: Math.hypot(ch.velocity.x, ch.velocity.y) * 60 / PPM, fuel: run.fuel, grossKg: run.emissionGross,
      netKg: run.carbonNet, budgetKg: run.carbonBudgetKg, leaves: run.leavesCollected,
      airTime: run.airTime, tiltRad: normAngle(ch.angle), airborne: run.airborne, grounded: run.grounded,
      turbo: !!run.turbo, mapSeed: Terrain.seed,
      gapRearM: car.wheels[0].gapM, gapFrontM: car.wheels[1].gapM, geomY: g.y, surfaceY: Terrain.surfaceY(g.x / PPM),
      suspRearM: travelOf(car.wheels[0]), suspFrontM: travelOf(car.wheels[1]),
      endReason: run.endReason, time: run.time, bodyCount: world ? Matter.Composite.allBodies(world).length : 0, stuckPrompt: !!run.stuckPrompt,
      levelKey: run.levelKey, starsMask: run.starsMask, starsEarned: ((run.starsMask & 1) ? 1 : 0) + ((run.starsMask & 2) ? 1 : 0),
      flagGot: !!run.flagGot, inWater: !!run.inWater, springAir: !!run.springAir, unlockedNext: run.unlockedNext || null,
      report: run.report || null, playerY: ch.position.y, comY: ch.position.y, targetComY: car.geomStart.y + car.comPx.y - 0.09 * PPM
    };
  }

  return {
    startRun, updateFrame, pause, resume, abandon, isPaused, setAutoInput, setPedals, debugState, endRun, fuelSmokeColor, available, rescue,
    onFinished: null,
    get input() { return autoInput || input; },
    get run() { return run; }, get car() { return car; }, get cam() { return cam; },
    get engine() { return engine; }, get particles() { return gameParticles; }, get popups() { return gamePopups; },
    get active() { return !!(engine && run && run.phase !== 'done'); }
  };
})();


/* ==================== 09_render_world.js ==================== */
/* ============================================================================
 * 09 — RENDER WORLD (2.5D, İNCE PİKSEL): gökyüzü (karbon oranına göre kirlenen),
 * paralaks katmanlar, derinlikli yol şeridi + uçurum ön yüzü, dekorlar,
 * toplanabilirler, araç + gölgesi, parçacıklar, HUD ve pedallar.
 *
 * PİKSEL YOĞUNLUĞU: Tuval 1152×648 gerçek (ince) pikseldir = 384×216 mantıksal
 * birim × RS (renderScale = 3). Bu dosyadaki tüm çizim koordinatları İNCE
 * pikseldir (1 birim = 1 tuval pikseli); kamera, fizik ve girdi mantıksal
 * birimde kalır (çarpım RS ile yapılır). Satır/sütun döngüleri ince piksel
 * adımıyla çalıştığından zemin, dağlar, dither ve gölgeler 3× daha ince çizilir.
 * ========================================================================== */
const SCREEN_W = CONFIG.internalW, SCREEN_H = CONFIG.internalH;   // mantıksal 384×216
const RS = CONFIG.renderScale;                                     // ince piksel çarpanı (3)
const FW = SCREEN_W * RS, FH = SCREEN_H * RS;                      // ince tuval 1152×648
const PPM_G = CONFIG.PPM;                                          // mantıksal px / m
const PPM_F = PPM_G * RS;                                          // ince px / m
const ROAD_FAR = 10 * RS, ROAD_NEAR = 11 * RS;                     // 2.5D yol şeridi (ince px)
const ROAD_D = ROAD_FAR + ROAD_NEAR;                               // şerit kalınlığı (ince px)
/* Girdi ve vuru alanları MANTIKSAL birimde tutulur (sabit boyut). */
const GAME_HUD = { pauseRect: { x: 360, y: 3, w: 20, h: 19 }, turboRect: { x: 164, y: 190, w: 56, h: 18 } };

function mod(a, n) { return ((a % n) + n) % n; }

/** İnce piksel daire (satır satır yatay dolgu). */
function fillCirclePx(ctx, cx, cy, r, color) {
  ctx.fillStyle = P(color);
  cx = Math.round(cx); cy = Math.round(cy);
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const w = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
    if (w > 0) ctx.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
  }
}
/** İnce piksel çizgi; thick > 1 ise kalın uçlu fırça gibi çizer. */
function drawPixelLine(ctx, x0, y0, x1, y1, color, thick) {
  const t = Math.max(1, Math.round(thick || 1));
  const off = Math.floor((t - 1) / 2);
  ctx.fillStyle = P(color);
  const nx = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= nx; i++) {
    const tt = i / nx;
    ctx.fillRect(Math.round(x0 + (x1 - x0) * tt) - off, Math.round(y0 + (y1 - y0) * tt) - off, t, t);
  }
}

/** Gökyüzü paleti: tek palet, her zaman mavi arka plan (gece/gündüz ya da
 *  kirlilik kararması yok). */
function skyFor() {
  return Object.assign({ mood: -1, space: false }, CONFIG.fixedSky);
}

/** 2×2 Bayer sıralı geçiş (ince piksel). Satır başına yalnız gerekli noktalar çizilir. */
function ditherRect(ctx, x0, y0, w, h, colA, colB) {
  if (h <= 0 || w <= 0) return;
  const cA = P(colA), cB = P(colB);
  for (let y = 0; y < h; y++) {
    const t = (y + 0.5) / h;
    const p = y & 1;
    const thrE = p * 0.5 + 0.125, thrO = p * 0.5 + 0.625;
    const bE = t > thrE, bO = t > thrO;
    if (bE && bO) { ctx.fillStyle = cB; ctx.fillRect(x0, y0 + y, w, 1); continue; }
    ctx.fillStyle = cA; ctx.fillRect(x0, y0 + y, w, 1);
    if (!bE && !bO) continue;
    ctx.fillStyle = cB;
    const start = bE ? 0 : 1;
    for (let x = start; x < w; x += 2) ctx.fillRect(x0 + x, y0 + y, 1, 1);
  }
}

/* ------------------------- Önbellekli gökyüzü katmanları ------------------ */
const SKY_BASE_CACHE = { key: '', canvas: null };
/** Gökyüzü renk bantları + dither geçişleri (renk/ufuk değişmedikçe yeniden üretilmez). */
function getSkyBaseCanvas(sky, hzL) {
  const key = [sky.top, sky.mid, sky.low, hzL].join('|');
  if (SKY_BASE_CACHE.key === key && SKY_BASE_CACHE.canvas) return SKY_BASE_CACHE.canvas;
  const cv = (SKY_BASE_CACHE.canvas && SKY_BASE_CACHE.canvas.width === FW) ? SKY_BASE_CACHE.canvas : makeCanvas(FW, FH);
  const x = cv.getContext('2d');
  x.clearRect(0, 0, FW, FH);
  const hz = hzL * RS;
  const yA = Math.round(hz * 0.36), yB = yA + 14 * RS;
  const yC = Math.round(hz * 0.66), yD = yC + 12 * RS;
  x.fillStyle = P(sky.top); x.fillRect(0, 0, FW, yA);
  x.fillStyle = P(sky.mid); x.fillRect(0, yB, FW, Math.max(0, yC - yB));
  x.fillStyle = P(sky.low); x.fillRect(0, yD, FW, FH - yD);
  ditherRect(x, 0, yA, FW, yB - yA, sky.top, sky.mid);
  ditherRect(x, 0, yC, FW, yD - yC, sky.mid, sky.low);
  SKY_BASE_CACHE.key = key;
  SKY_BASE_CACHE.canvas = cv;
  return cv;
}

const SUN_CACHE = {};
/** Güneş diski + ince noktalı hale (renk başına bir kez üretilir, 48×48 mantıksal kutu). */
function getSunCanvas(sunCol, innerCol, haloCol) {
  const key = sunCol + '|' + innerCol + '|' + (haloCol || '-');
  if (SUN_CACHE[key]) return SUN_CACHE[key];
  const S = 48 * RS, c = S / 2;
  const cv = makeCanvas(S, S), x = cv.getContext('2d');
  if (haloCol) {
    x.fillStyle = P(haloCol);
    const R0 = 14 * RS, R1 = 21 * RS, R2 = 17 * RS;
    for (let dy = -R1; dy <= R1; dy++) {
      for (let dx = -R1; dx <= R1; dx++) {
        const d = Math.hypot(dx, dy);
        if (d < R0 || d > R1) continue;
        if (((dx + dy) & 1) === 0 && (((dx - dy) & 7) === 0 || d < R2)) x.fillRect(c + dx, c + dy, 1, 1);
      }
    }
    for (const [dx, dy] of [[-17, 0], [17, 0], [0, -17], [0, 17], [-12, -12], [12, -12], [-12, 12], [12, 12]]) {
      x.fillRect(c + dx * RS - 3, c + dy * RS - 3, 6, 6);
    }
  }
  fillCirclePx(x, c, c, 12 * RS, sunCol);
  fillCirclePx(x, c - 6, c - 6, 8 * RS, innerCol);
  fillCirclePx(x, c - 9, c - 9, 4 * RS, 'cream');
  SUN_CACHE[key] = cv;
  return cv;
}

/* Ufuk pusu şeritleri: desen yalnız renge ve ufuk yüksekliğine bağlıdır; bir kez
 * üretilip önbellekten çizilir (her karede binlerce nokta çizmeyi önler). */
const FOG_CACHE = new Map();
function fogCachePut(key, val) {
  if (FOG_CACHE.size > 8) FOG_CACHE.clear();
  FOG_CACHE.set(key, val);
  return val;
}
function getFogBand(lowCol, hzL) {
  const key = 'band|' + lowCol + '|' + hzL;
  if (FOG_CACHE.has(key)) return FOG_CACHE.get(key);
  const hz = hzL * RS, hzA = Math.max(0, Math.round(hz) - 16 * RS), hh = 16 * RS;
  const cv = makeCanvas(FW, hh), x = cv.getContext('2d');
  x.fillStyle = P(lowCol);
  for (let y = 0; y < hh; y++) {
    const t = (y + 0.5) / hh, p = (hzA + y) & 1;
    const bE = t > p * 0.5 + 0.125, bO = t > p * 0.5 + 0.625;
    if (bE && bO) x.fillRect(0, y, FW, 1);
    else if (bE || bO) {
      const start = bE ? 0 : 1;
      for (let xx = start; xx < FW; xx += 2) x.fillRect(xx, y, 1, 1);
    }
  }
  return fogCachePut(key, { cv, y: hzA });
}
function getHazeBand(lowCol, hzL) {
  const key = 'haze|' + lowCol + '|' + hzL;
  if (FOG_CACHE.has(key)) return FOG_CACHE.get(key);
  const hz = hzL * RS, top = hz - 24, hh = 54;
  const cv = makeCanvas(FW, hh), x = cv.getContext('2d');
  x.fillStyle = P(lowCol);
  for (let xx = 0; xx < FW; xx += 6) {
    x.fillRect(xx + 3, hz - 21 - top, 3, 6);
    x.fillRect(xx, hz - 12 - top, 3, 9);
    x.fillRect(xx + 3, hz + 12 - top, 3, 6);
  }
  return fogCachePut(key, { cv, y: top });
}

function drawSky(ctx, camX, camY, terrKey, ratio, tNow) {
  const W = FW, H = FH;
  const sky = skyFor();
  const hzL = Math.round(clamp(138 + (camY - 242) * 0.06, 116, 156));
  const hz = hzL * RS;
  ctx.drawImage(getSkyBaseCanvas(sky, hzL), 0, 0);

  if (sky.space) {
    // Yıldızlar (paralaks + hafif ışıldama, ince piksel)
    for (let i = 0; i < 70; i++) {
      const sx = Math.round(mod(i * 137.3 * RS + 19 * RS - camX * 0.02 * RS, W));
      const sy = Math.round(mod(i * 53.7 * RS + 7 * RS, 146 * RS) - (camY - 242) * 0.01 * RS);
      if (sy < 6 || sy > hz - 18) continue;
      const tw = Math.sin(tNow * 2.1 + i * 1.7);
      if (tw < -0.55) continue;
      ctx.fillStyle = P(tw > 0.55 || i % 11 === 0 ? 'paper' : 'fog');
      const s = i % 9 === 0 ? 3 : (i % 4 === 0 ? 2 : 1);
      ctx.fillRect(sx, sy, s, s);
    }
    // Ay diski (kraterli)
    const mx = 316 * RS, my = 35 * RS;
    fillCirclePx(ctx, mx, my, 13 * RS, 'paper');
    fillCirclePx(ctx, mx - 18, my - 12, 9, 'fog'); fillCirclePx(ctx, mx + 18, my + 15, 12, 'fog');
    fillCirclePx(ctx, mx + 6, my - 21, 6, 'ice'); fillCirclePx(ctx, mx - 15, my + 6, 6, 'fog');
    fillCirclePx(ctx, mx - 21, my - 15, 3, 'paper'); fillCirclePx(ctx, mx + 9, my + 9, 4, 'fog');
  } else {
    // Güneş (kirlilik arttıkça halesi solar)
    const sunCol = sky.sun;
    const innerCol = (sunCol === 'paper' || sunCol === 'cream') ? 'cream' : sunCol;
    const sunCv = getSunCanvas(sunCol, innerCol, sky.mood < 1 ? sunCol : null);
    ctx.drawImage(sunCv, Math.round(318 * RS - sunCv.width / 2), Math.round(36 * RS - sunCv.height / 2));
  }

  // 2.5D bulutlar: iki derinlik katmanı (uzak: küçük/yavaş, yakın: 2× büyük/hızlı)
  const cloudMain = sky.cloud, cloudShade = (sky.cloud === 'paper' || sky.cloud === 'cream') ? 'fog' : 'slate';
  for (let i = 0; i < 5; i++) {
    const cw = getCloudCanvas(i % 2, cloudMain, cloudShade);
    const px = Math.round(mod(i * 113 * RS + 31 * RS - camX * 0.05 * RS + tNow * (2.2 + i * 0.3) * RS, W + 192) - 96);
    const py = Math.round(14 * RS + ((i * 23 + 5) % 30) * RS - (camY - 242) * 0.02 * RS);
    ctx.drawImage(cw, px, py);
  }
  for (let i = 0; i < 3; i++) {
    const cw = getCloudCanvas((i + 1) % 2, cloudMain, cloudShade);
    const px = Math.round(mod(i * 167 * RS + 74 * RS - camX * 0.12 * RS + tNow * (4.6 + i * 0.7) * RS, W + 360) - 180);
    const py = Math.round(38 * RS + ((i * 31 + 12) % 20) * RS - (camY - 242) * 0.035 * RS);
    ctx.drawImage(cw, px, py, cw.width * 2, cw.height * 2);
  }
  // Uzakta süzülen kuşlar (ince kanat çırpma)
  if (!sky.space && sky.mood < 2) {
    ctx.fillStyle = P(sky.near);
    for (let i = 0; i < 3; i++) {
      const bx = Math.round(mod(40 * RS + i * 37 * RS + camX * 0.03 * RS + tNow * (5 + i) * RS, W + 90) - 45);
      const by = Math.round(50 * RS + i * 33 + Math.sin(tNow * 1.4 + i * 2) * 6 - (camY - 242) * 0.02 * RS);
      const flap = Math.sin(tNow * 6 + i * 2) > 0;
      ctx.fillRect(bx, by, 6, 3);
      ctx.fillRect(bx - 6, by - 3, 6, 3); ctx.fillRect(bx + 6, by - 3, 6, 3);
      if (flap) { ctx.fillRect(bx - 9, by - 6, 3, 3); ctx.fillRect(bx + 12, by - 6, 3, 3); }
      else { ctx.fillRect(bx - 9, by, 3, 3); ctx.fillRect(bx + 12, by, 3, 3); }
    }
  }

  // 2.5D dağlar: üç sıra, ince piksel sütunlar. Güneş sağdan vurur: sağa bakan
  // (alçalan) yamaçlar ışıklı, solu gölgeli taranır → hacimli görünüm.
  const step = 6;
  const snowy = sky.mood < 1 && !sky.space && (terrKey === 'snow' || terrKey === 'ice');
  const ridge = (o) => {
    let prevTop = null;
    const ditherEnd = Math.min(H, hz + 48);
    for (let sx = 0; sx < W; sx += step) {
      const u = camX * o.speed * RS + sx;
      const hgt = (o.base + o.amp * (0.58 * Math.abs(Math.sin(u * o.f1 + o.ph1)) + 0.42 * Math.abs(Math.sin(u * o.f2 + o.ph2)))) * RS
                + o.detail * Math.abs(Math.sin(u * o.f3 + o.ph3)) + o.detail * 0.5 * Math.sin(u * o.f3 * 2.3 + o.ph1);
      const top = Math.round(hz - hgt);
      const lit = prevTop === null || top >= prevTop;
      ctx.fillStyle = P(o.lit); ctx.fillRect(sx, top, step, H - top);
      if (!lit) {
        // Gölge yüzü: ince kesikli dama taraması (yumuşak koyu gölge)
        ctx.fillStyle = P(o.dither);
        const end = Math.min(ditherEnd, Math.min(H, top + o.shadowH));
        for (let yy = top + 3; yy < end; yy += 12) {
          const ph = ((yy / 12) | 0) & 1;
          ctx.fillRect(sx + (ph ? 0 : 3), yy, 3, 2);
          ctx.fillRect(sx + (ph ? 3 : 0), yy + 6, 3, 2);
        }
        // Alta doğru seyrelen ikinci tarama (derinlik)
        for (let yy = end; yy < ditherEnd; yy += 36) ctx.fillRect(sx + (((yy / 36) | 0) & 1 ? 0 : 3), yy, 3, 2);
      }
      // Sırt ışığı (üst kenar) — 3 ince piksel, üstünde 1 ince parlak çizgi
      ctx.fillStyle = P(o.rim || o.lit); ctx.fillRect(sx, top, step, 3);
      ctx.fillStyle = P(o.speck || o.rim || o.lit); ctx.fillRect(sx, top, step, 1);
      // Kar/buz zirveleri
      const capThr = (o.base + o.amp * 0.42) * RS;
      if (o.cap && hgt > capThr) {
        ctx.fillStyle = P(o.cap);
        ctx.fillRect(sx, top, step, 6 + Math.round((hgt - capThr) / 9));
      }
      prevTop = top;
    }
  };
  // En uzak sıra: sisli, en yavaş (açık renk, sırtında pus çizgisi)
  ridge({ speed: 0.05, base: 18, amp: 24, f1: 0.0052 / RS, f2: 0.013 / RS, ph1: 0.7, ph2: 2.6,
          detail: 9, f3: 0.021, ph3: 0.9, lit: sky.far, rim: sky.low, cap: snowy ? 'paper' : null, shadowH: 15 * RS });
  // Katmanlar arası pus: uzak dağların eteği ufuk rengine karışır (önbellekli ince dither)
  if (!sky.space) {
    const band = getFogBand(sky.low, hzL);
    ctx.drawImage(band.cv, 0, band.y);
  }
  // Orta sıra: ışıklı ve taramalı gölgeli yüzler
  ridge({ speed: 0.10, base: 8, amp: 32, f1: 0.0075 / RS, f2: 0.019 / RS, ph1: 1.3, ph2: 0.4,
          detail: 14, f3: 0.030, ph3: 2.2, lit: sky.far, dither: sky.near, rim: sky.low, cap: snowy ? 'paper' : null, shadowH: 24 * RS });
  // Yakın sıra: koyu, hafif taramalı gölgeli yüzler
  ridge({ speed: 0.22, base: 2, amp: 22, f1: 0.011 / RS, f2: 0.027 / RS, ph1: 2.1, ph2: 1.1,
          detail: 11, f3: 0.045, ph3: 0.3, lit: sky.near, dither: 'deep', rim: sky.far, speck: sky.far, shadowH: 18 * RS });
  // Ufuk pusu
  if (sky.hazy) {
    const hzBand = getHazeBand(sky.low, hzL);
    ctx.drawImage(hzBand.cv, 0, hzBand.y);
  }
}

/* ------------------------------- Dekor çizimi ----------------------------- */
/* Dekorlar ince piksel çizilir: gövde, dallar, yaprak kümeleri ve ışık/gölge
 * benekleri 3× daha ayrıntılıdır. Her (tür, boy) varyantı bir kez offscreen
 * tuvale çizilir, sonra tek drawImage ile yerleştirilir. */
const DECO_CACHE = {};
const DECO_BOX = { w: 108, h: 190, ax: 54, ay: 184 };

function drawDeco(ctx, deco, x, y) {
  const vq = Math.round((deco.v || 0) * 10) / 10;
  const key = deco.type + '|' + vq;
  let entry = DECO_CACHE[key];
  if (!entry) {
    const cv = makeCanvas(DECO_BOX.w, DECO_BOX.h);
    const c = cv.getContext('2d');
    drawDecoArt(c, DECO_BOX.ax, DECO_BOX.ay, deco.type, vq);
    entry = DECO_CACHE[key] = cv;
  }
  ctx.drawImage(entry, Math.round(x) - DECO_BOX.ax, Math.round(y) - DECO_BOX.ay);
}

/** Dekorun kendisi (offscreen tuvale bir kez çizilir). (x, y) = zeminle buluşma noktası. */
function drawDecoArt(ctx, x, y, type, v) {
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = P(c); ctx.fillRect(x + dx, y + dy, w, h); };
  switch (type) {
    case 'tree': {
      const h = (12 + Math.floor(v * 8)) * RS;
      // gövde: koyu sağ kenar + açık sol ışık + kök
      R(-3, -h, 9, h, 'brown'); R(-3, -h, 3, h, 'tan'); R(3, -h, 3, h, 'brownD');
      R(-6, -9, 15, 9, 'brownD'); R(-6, -9, 6, 3, 'brown');
      // yaprak kümeleri: koyu taban → orta → ışıklı üst-sol → parlak benekler
      fillCirclePx(ctx, x + 3, y - h - 24, 27, 'forest');
      fillCirclePx(ctx, x - 6, y - h - 33, 21, 'green');
      fillCirclePx(ctx, x - 15, y - h - 42, 11, 'leaf');
      fillCirclePx(ctx, x - 21, y - h - 45, 5, 'leafL');
      R(6, -h - 36, 6, 6, 'leaf'); R(-18, -h - 27, 6, 6, 'leaf'); R(12, -h - 18, 6, 6, 'leafL');
      R(-9, -h - 15, 6, 6, 'forest'); R(0, -h - 21, 5, 5, 'forest'); R(-24, -h - 33, 4, 4, 'leafL');
      break;
    }
    case 'pine': {
      const h = (24 + Math.floor(v * 8)) * RS;
      R(-3, -15, 9, 15, 'brown'); R(-6, -3, 15, 3, 'brownD'); R(-3, -15, 3, 15, 'tan');
      for (let i = 0; i < h; i++) {
        const half = Math.max(3, Math.floor((i / h) * 27) + 3);
        const col = (i % 15 < 3) ? 'forest' : (i > h * 0.62 ? 'green' : 'forest');
        R(-half, -h + i - 9, half * 2 + 1, 1, col);
        if (i % 9 === 0) R(-half, -h + i - 9, half, 1, 'green');           // sağ taraf gölgede
        if (i > h * 0.72 && i % 9 === 3) R(-half + 3, -h + i - 9, Math.max(3, half - 3), 1, 'leaf'); // sol ışık
      }
      R(-6, -h - 12, 12, 6, 'paper'); R(-3, -h - 6, 6, 3, 'paper'); R(3, -h - 12, 3, 6, 'fog');
      break;
    }
    case 'cactus': {
      const h = (15 + Math.floor(v * 6)) * RS;
      R(-6, -h, 15, h, 'green'); R(-6, -h, 3, h, 'forest'); R(6, -h + 6, 3, h - 6, 'forest');
      R(-21, -h + 15, 15, 9, 'green'); R(-21, -h + 3, 9, 21, 'green'); R(-21, -h + 3, 3, 21, 'forest'); R(-21, -h + 21, 15, 3, 'forest');
      R(9, -h + 24, 15, 9, 'green'); R(15, -h + 12, 9, 21, 'green'); R(21, -h + 12, 3, 21, 'forest'); R(9, -h + 30, 15, 3, 'forest');
      // dikenler + çiçek
      for (let i = -h + 12; i < -6; i += 18) { R(-9, i, 3, 3, 'leafL'); R(9, i + 9, 3, 3, 'leafL'); }
      R(-3, -h - 6, 6, 6, 'amber'); R(0, -h - 3, 3, 3, 'cream');
      break;
    }
    case 'reed': {
      const h = (12 + Math.floor(v * 6)) * RS;
      R(-12, -h, 3, h, 'green'); R(0, -h - 9, 3, h + 9, 'forest'); R(12, -h + 6, 3, h - 6, 'tan');
      R(-9, -h + 9, 3, h - 9, 'leaf'); R(6, -h - 3, 3, h + 3, 'green');
      R(-15, -h - 6, 9, 9, 'tan'); R(-3, -h - 15, 9, 9, 'brown'); R(9, -h, 9, 9, 'tan');
      R(-12, -h - 6, 3, 3, 'cream'); R(0, -h - 15, 3, 3, 'amber');
      break;
    }
    case 'ice': {
      const h = (12 + Math.floor(v * 8)) * RS;
      for (let i = 0; i < h; i++) {
        const half = Math.max(0, Math.floor((i / h) * 12));
        R(-half, -h + i, half * 2 + 1, 1, i % 9 === 0 ? 'paper' : 'ice');
        R(-half, -h + i, 1, 1, 'sky');
        if (i % 6 === 0) R(-half, -h + i, Math.max(1, half), 1, 'paper');  // buz parlaması
      }
      R(15, -18, 6, 18, 'sky'); R(15, -24, 6, 6, 'paper'); R(-24, -12, 6, 12, 'ice'); R(-24, -12, 3, 12, 'sky');
      R(6, -30, 3, 9, 'paper');
      break;
    }
    case 'rock': {
      const r = (5 + v * 2) * RS;
      fillCirclePx(ctx, x, y - 5 * RS, r, 'moon');
      R(-12, -8 * RS, 9, 6, 'fog'); R(6, -5 * RS, 9, 6, 'steel'); R(-3, -2 * RS, 6, 6, 'steel');
      R(-6, -7 * RS, 4, 4, 'paper'); R(9, -3 * RS, 3, 3, 'fog'); R(-15, -3 * RS, 6, 6, 'steel');
      break;
    }
    case 'bush': {
      fillCirclePx(ctx, x + 3, y - 9, 14, 'forest');
      fillCirclePx(ctx, x - 12, y - 6, 12, 'forest');
      fillCirclePx(ctx, x + 12, y - 6, 12, 'forest');
      fillCirclePx(ctx, x - 3, y - 15, 12, 'green');
      fillCirclePx(ctx, x - 6, y - 18, 5, 'leaf');
      R(-6, -18, 6, 6, 'leafL'); R(9, -12, 6, 6, 'leafL'); R(-15, -9, 6, 6, 'leaf'); R(3, -6, 6, 6, 'leaf');
      break;
    }
    default: break;
  }
}

/* -------------------------------- Zemin çizimi ---------------------------- */
// 2.5D görünüm: arazi yüzeyi fizik çizgisinin iki yanına yayılan bir "yol şeridi"
// (derinlik bandı) olarak çizilir; şeridin yakın kenarının altında uçurum ön yüzü
// (koyu toprak/kaya) uzanır. Şerit üzerinde tekerlek izleri ve kesik orta çizgi vardır.
// İNCE PİKSEL: sütunlar tek tek ince piksel genişliğindedir; şerit, doku ve
// katmanlar 3× daha ince adımlarla taranır. Çağıran ctx'i (ox, oy) kadar ötelemiştir.
// ÖNEMLİ: ekranın alt kenarı dünya koordinatında FH - oy'dir. Ön yüz dolgusu oraya
// kadar (ekranın altına kadar) çizilmelidir.
function drawGround(ctx, camX, camY, ox, oy) {
  const W = FW, H = FH;
  const yBot = H - (oy || 0) + 6;          // ekran alt kenarının dünya y'si (ince px)
  const yTop = -(oy || 0) - 60;            // ekran üst kenarının biraz üstü
  for (let sx = 0; sx < W; sx++) {
    const wx = sx - ox;
    const xM = wx / PPM_F;
    const key = Terrain.terrainKeyAt(xM);
    const pal = CONFIG.terrains[key];
    const gy = Math.round(Terrain.soilSurfaceY(xM) * RS);   // hendekte taban çizilir (su sonra üstüne gelir)
    const yF = gy - ROAD_FAR, yN = gy + ROAD_NEAR;
    if (yF > yBot + 12) continue;
    const cell = Math.floor(wx / 6);
    const hTop = hash01(cell, 3, 53 + key.charCodeAt(0));

    // --- 1) Yol şeridi (üst yüzey): 2.5D derinlik bandı ---
    // Uzak kenardan taşan çim püskülleri / kar pırıltısı (ince yapraklar)
    if (key === 'grass' && hTop < 0.42) {
      const tall = hTop < 0.07 ? 12 : (hTop < 0.20 ? 8 : 4);
      ctx.fillStyle = P(hTop < 0.16 ? 'leafL' : 'leaf');
      ctx.fillRect(wx, yF - tall, 1, tall);
    } else if ((key === 'snow' || key === 'ice') && hTop < 0.16) {
      ctx.fillStyle = P('paper'); ctx.fillRect(wx, yF - 3 - (hTop < 0.05 ? 3 : 0), 1, 3 + (hTop < 0.05 ? 3 : 0));
    } else if (key !== 'asphalt' && hTop < 0.46) {
      ctx.fillStyle = P(pal.topHi); ctx.fillRect(wx, yF - 3, 1, 3);   // kenar tüyü (toprak/kum/çamur)
    }
    // Şerit satırları: r = 0 uzak kenar … ROAD_D-1 yakın kenar
    const rA = Math.max(0, yTop - yF), rB = Math.min(ROAD_D, yBot - yF);
    let curCol = null, curY = 0;
    for (let r = rA; r < rB; r++) {
      let col;
      if (key === 'asphalt') {
        // Asfalt yol: koyu şerit, kesikli açık orta çizgi ve kenar şeritleri.
        if (r === 0) col = pal.topHi;
        else if (r <= 2) col = pal.top;
        else if (r >= ROAD_D - 1) col = 'ink';
        else if (r >= ROAD_D - 9) col = pal.fillAlt;
        else {
          const c = r - (ROAD_D >> 1);
          col = pal.fill;
          if (r === ROAD_D - 12 || r === ROAD_D - 13) col = mod(wx, 36) < 24 ? 'fog' : pal.fill;   // kenar şeridi
          else if ((c >= -14 && c <= -10) || (c >= 10 && c <= 14)) { if ((wx + (r >> 1)) % 2 === 0) col = pal.fillAlt; }
          else if (c >= -2 && c <= 2) col = mod(wx, 78) < 36 ? 'cream' : pal.fill;                 // orta çizgi
          else if (c >= -40 && c <= 40 && ((wx + r) % 14 === 0) && r < ROAD_D - 14) col = pal.fillAlt;
        }
      } else if (r === 0) col = pal.topHi;
      else if (r <= 2) col = pal.top;
      else if (r <= 9) col = pal.sub;
      else if (r >= ROAD_D - 1) col = 'ink';                    // yakın kenar konturu
      else if (r >= ROAD_D - 9) col = pal.fillAlt;              // yakın kenar gölgesi
      else {
        const c = r - (ROAD_D >> 1);                            // şerit merkezine göre
        col = pal.fill;
        if ((c >= -14 && c <= -10) || (c >= 10 && c <= 14)) {   // iki tekerlek izi (taralı)
          if ((wx + (r >> 1)) % 2 === 0) col = pal.fillAlt;
        } else if (c >= -3 && c <= 3) {                         // kesikli orta çizgi
          col = mod(wx, 66) < 33 ? pal.topHi : pal.fill;
        } else if (c >= -40 && c <= 40 && ((wx + r) % 14 === 0) && r < ROAD_D - 14) {
          col = pal.fillAlt;                                    // ince yatay tarama dokusu
        }
      }
      const yy = yF + r;
      if (col !== curCol) {
        if (curCol !== null) { ctx.fillStyle = P(curCol); ctx.fillRect(wx, curY, 1, yy - curY); }
        curCol = col; curY = yy;
      }
    }
    if (curCol !== null) { ctx.fillStyle = P(curCol); ctx.fillRect(wx, curY, 1, yF + rB - curY); }

    // --- 2) Ön yüz tabanı (uçurum gövdesi): yakın kenardan ekranın altına ---
    if (yN < yBot) {
      const bodyTop = Math.max(yN, yTop);
      ctx.fillStyle = P(pal.fillAlt);
      ctx.fillRect(wx, bodyTop, 1, yBot - bodyTop);
    }
  }
  // --- 2b) Ön yüz dokusu: 12 px'lik dünya hücrelerinde yatay toprak/kaya katmanları,
  // taneler ve çakıl taşları (satır satır → satır başına az sayıda çizim). ---
  {
    const cellW = 12, rowStep = 9;
    const colA = Math.floor((-ox) / cellW), colB = Math.floor((W - ox) / cellW);
    const nC = colB - colA + 1;
    const faceY = new Float32Array(nC), pals = new Array(nC);
    for (let i = 0; i < nC; i++) {
      const wx = (colA + i) * cellW;
      faceY[i] = Math.round(Terrain.soilSurfaceY(wx / PPM_F) * RS) + ROAD_NEAR;
      pals[i] = CONFIG.terrains[Terrain.terrainKeyAt(wx / PPM_F)];
    }
    for (let row = Math.ceil((yTop + 12) / rowStep) * rowStep; row < yBot; row += rowStep) {
      for (let i = 0; i < nC; i++) {
        const yN = faceY[i];
        if (row < yN + 18 || row > yBot - 3) continue;
        const wx = (colA + i) * cellW;
        const pal = pals[i];
        const h = hash01(colA + i, Math.floor(row / rowStep), 41);
        if (h < 0.14) { ctx.fillStyle = P(pal.speck); ctx.fillRect(wx + 3, row, 3, 3); }
        else if (h < 0.40) { ctx.fillStyle = P(pal.fill); ctx.fillRect(wx, row, 9, 2); }
        else if (h < 0.46) { ctx.fillStyle = P(pal.fill); ctx.fillRect(wx + 3, row + 4, 6, 2); }
        else if (h > 0.965) {
          ctx.fillStyle = P(pal.rock); ctx.fillRect(wx + 3, row, 9, 9);
          ctx.fillStyle = P(pal.speck); ctx.fillRect(wx + 3, row, 3, 3);
          ctx.fillStyle = P(pal.fill); ctx.fillRect(wx + 3, row + 9, 9, 3);
        }
      }
    }
  }
}

/* --------------------- Hendekler: su, halat köprüsü, yay ------------------ */
/** 5 köşeli yıldız (ince piksel ölçekte; HUD ve dünya için ortak). */
function drawStarPx(ctx, cx, cy, r, rot, color, outline, hi) {
  const pts = (rad, a0) => {
    const p = [];
    for (let i = 0; i < 10; i++) {
      const a = a0 + i * Math.PI / 5, rr = (i % 2 === 0) ? rad : rad * 0.44;
      p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return p;
  };
  const poly = (p, col) => {
    ctx.fillStyle = P(col); ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
    ctx.closePath(); ctx.fill();
  };
  const a0 = (rot || 0) - Math.PI / 2;
  if (outline) poly(pts(r + Math.max(2, r * 0.16), a0), outline);
  poly(pts(r, a0), color);
  if (hi !== null) { ctx.fillStyle = P(hi || 'cream'); const s = Math.max(2, Math.round(r * 0.32)); ctx.fillRect(Math.round(cx - r * 0.28), Math.round(cy - r * 0.42), s, s); }
}

/** Yol üzerindeki yıldız toplanabiliri (dünya koordinatı ince piksel). */
function drawWorldStar(ctx, s, tNow) {
  if (s.got) return;
  const x = Math.round(s.x * RS);
  const y = Math.round(s.y * RS + Math.sin(tNow * 3 + s.phase) * 5);
  const rot = Math.sin(tNow * 1.8 + s.phase) * 0.22;
  // arka ışık halkası (hafif parıltı)
  fillCirclePx(ctx, x, y, 32, 'rgba(255,200,87,0.16)');
  drawStarPx(ctx, x, y, 25, rot, 'amber', 'ink', 'cream');
  // kıvılcımlar
  const tw = Math.sin(tNow * 5 + s.phase);
  if (tw > 0.2) {
    ctx.fillStyle = P('cream');
    ctx.fillRect(x - 36, y - 22, 4, 4); ctx.fillRect(x + 32, y - 8, 3, 3); ctx.fillRect(x + 22, y + 28, 4, 4);
  }
}

/** Bayrak (750 m): dalgalanan kırmızı bayrak + direk. Alınınca bez kalkar. */
function drawWorldFlag(ctx, f, tNow) {
  const x = Math.round(f.x * RS);
  const gy = Math.round(Terrain.surfaceY(f.xM) * RS);
  const poleH = Math.round(2.2 * PPM_F);
  // taş taban + direk
  ctx.fillStyle = P('moon'); ctx.fillRect(x - 14, gy - 8, 28, 9);
  ctx.fillStyle = P('steel'); ctx.fillRect(x - 14, gy - 8, 28, 3);
  ctx.fillStyle = P('ink'); ctx.fillRect(x - 4, gy - poleH, 8, poleH);
  ctx.fillStyle = P('steel'); ctx.fillRect(x - 2, gy - poleH, 2, poleH);
  ctx.fillStyle = P('amber'); fillCirclePx(ctx, x, gy - poleH - 4, 6, 'ink'); fillCirclePx(ctx, x, gy - poleH - 4, 4, 'amber');
  if (f.got) return;                 // bayrak alındı: bez indi
  // dalgalanan bez (kırmızı + beyaz yıldız)
  const cw = 66, ch = 38, top = gy - poleH + 6;
  for (let i = 0; i < cw; i++) {
    const wv = Math.sin(tNow * 6.5 - i * 0.16) * 5 * (i / cw);
    const col = i < 5 ? 'cream' : ((i > cw - 8 && (i % 4 < 2)) ? 'maroon' : (i > 10 && i < 20 ? 'red' : 'red'));
    ctx.fillStyle = P(col);
    ctx.fillRect(x + 4 + i, Math.round(top + wv + Math.abs(i - cw / 2) * 0.04), 1, ch - Math.round(i * 0.08));
    ctx.fillStyle = P('maroon');
    ctx.fillRect(x + 4 + i, Math.round(top + wv + ch - i * 0.08 - 4), 1, 4);
  }
  drawStarPx(ctx, x + 30, Math.round(top + 16 + Math.sin(tNow * 6.5 - 26 * 0.16) * 2), 9, 0, 'paper', null, null);
}

/** Hendekler ve üstlerindeki yapılar: su, halat köprüsü, yaylı sıçrama plakası.
 *  Çağıran ctx dünya koordinatına ötelenmiştir; tüm değerler ince pikseldir. */
function drawWorldGaps(ctx, run, tNow, vx0, vx1, yBot) {
  const vis = [];
  for (const g of Terrain.gaps) {
    if (g.x1 * PPM_G < vx0 || g.x0 * PPM_G > vx1) continue;
    vis.push(g);
  }
  if (!vis.length) return;
  // 1) Su (köprünün/tahtaların arkasında kalır)
  for (const g of vis) {
    const xa = Math.round(g.x0 * PPM_F), xb = Math.round(g.x1 * PPM_F);
    const waterY = Math.round((Terrain.BASE_Y - g.waterElev * PPM_G) * RS);
    const bottom = Math.max(waterY + 20, yBot);
    ctx.fillStyle = P('teal'); ctx.fillRect(xa, waterY, xb - xa, bottom - waterY);
    // derinlik: alta doğru koyulaşan su
    ditherRect(ctx, xa, waterY + 26, xb - xa, 14, 'teal', 'blue');
    ctx.fillStyle = P('blue'); ctx.fillRect(xa, waterY + 40, xb - xa, bottom - waterY - 40);
    // yüzey çizgisi + hareketli dalgacıklar
    ctx.fillStyle = P('sky'); ctx.fillRect(xa, waterY, xb - xa, 3);
    ctx.fillStyle = P('ice'); ctx.fillRect(xa, waterY, xb - xa, 1);
    for (let wx = xa + 6; wx < xb - 8; wx += 12) {
      const ph = Math.sin(tNow * 2.8 + wx * 0.07 + g.index);
      const yy = waterY + 5 + Math.round(ph * 2.5);
      ctx.fillStyle = P(ph > 0.25 ? 'paper' : 'sky');
      ctx.fillRect(Math.round(wx + ph * 4), yy, 8, 2);
    }
    // köprü altı gölgesi
    if (g.type === 'bridge') { ctx.fillStyle = 'rgba(13,19,33,0.28)'; ctx.fillRect(xa, waterY, xb - xa, 12); }
    // hendek ağızları: koyu düşey kenar çizgileri
    const lipL = Math.round((Terrain.BASE_Y - g.eLeft * PPM_G) * RS), lipR = Math.round((Terrain.BASE_Y - g.eRight * PPM_G) * RS);
    ctx.fillStyle = P('ink');
    ctx.fillRect(xa - 2, lipL, 4, Math.max(8, waterY - lipL + 14)); ctx.fillRect(xb - 2, lipR, 4, Math.max(8, waterY - lipR + 14));
  }
  // 2) Köprüler ve yaylar
  for (const g of vis) {
    const xL = g.x0 * PPM_F, xR = g.x1 * PPM_F;
    const yL = (Terrain.BASE_Y - g.eLeft * PPM_G) * RS, yR = (Terrain.BASE_Y - g.eRight * PPM_G) * RS;
    if (g.type === 'bridge') {
      const ang = Math.atan2(yR - yL, xR - xL);
      const lenF = Math.hypot(xR - xL, yR - yL);
      // kirişler + tahtalar (tabliye düzlemi boyunca döndürülmüş)
      ctx.save();
      ctx.translate(Math.round(xL), Math.round(yL)); ctx.rotate(ang);
      ctx.fillStyle = P('brownD'); ctx.fillRect(0, 3, Math.round(lenF), 5);
      const step = 0.56 * PPM_F, plW = Math.round(step - 5);
      let i = 0;
      for (let px = 2; px + plW <= lenF - 1; px += step, i++) {
        ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(px), -3, plW, 11);
        ctx.fillStyle = P(i % 2 === 0 ? 'tan' : 'brown'); ctx.fillRect(Math.round(px) + 1, -2, plW - 2, 8);
        ctx.fillStyle = P('sand'); ctx.fillRect(Math.round(px) + 1, -2, plW - 2, 2);
        ctx.fillStyle = P('brownD'); ctx.fillRect(Math.round(px) + 1, 4, plW - 2, 2);
        if (i % 3 === 0) { ctx.fillStyle = P('brownD'); ctx.fillRect(Math.round(px) + 3, 0, 2, 2); ctx.fillRect(Math.round(px) + plW - 5, 0, 2, 2); }
      }
      ctx.restore();
      // direkler
      const poleH = Math.round(1.3 * PPM_F);
      for (const [px2, py2] of [[xL - 12, yL], [xR + 12, yR]]) {
        ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(px2) - 5, Math.round(py2) - poleH, 10, poleH + 4);
        ctx.fillStyle = P('brown'); ctx.fillRect(Math.round(px2) - 3, Math.round(py2) - poleH + 2, 5, poleH);
        ctx.fillStyle = P('tan'); ctx.fillRect(Math.round(px2) - 3, Math.round(py2) - poleH + 2, 2, poleH - 4);
        ctx.fillStyle = P('amber'); ctx.fillRect(Math.round(px2) - 5, Math.round(py2) - poleH - 5, 10, 6);
      }
      // halat korkuluk (iki direk arasında sarkan) + alt halat + dikey bağlar
      const rope = (ax, ay, bx, by, sag, col, thick, hiCol) => {
        const N = 18; let ppx = ax, ppy = ay;
        for (let k = 1; k <= N; k++) {
          const s = k / N, qx = lerp(ax, bx, s), qy = lerp(ay, by, s) + sag * 4 * s * (1 - s);
          drawPixelLine(ctx, ppx, ppy, qx, qy, col, thick);
          if (hiCol) drawPixelLine(ctx, ppx - 1, ppy - 2, qx - 1, qy - 2, hiCol, 1);
          ppx = qx; ppy = qy;
        }
      };
      const topL = { x: xL - 12, y: yL - poleH + 2 }, topR = { x: xR + 12, y: yR - poleH + 2 };
      const sag = 0.32 * PPM_F;
      for (let k = 0; k < 5; k++) {
        const s = (k + 1) / 6, tx = lerp(topL.x, topR.x, s), ty = lerp(topL.y, topR.y, s) + sag * 4 * s * (1 - s);
        drawPixelLine(ctx, tx, ty, tx, lerp(yL, yR, s) + 4, 'tan', 2);
      }
      rope(topL.x, topL.y, topR.x, topR.y, sag, 'brown', 4, 'tan');
      rope(topL.x, topL.y + 26, topR.x, topR.y + 26, sag * 0.6, 'tan', 2, 'cream');
      // gergi halatları (direkten zemine, dışa doğru)
      drawPixelLine(ctx, topL.x, topL.y, xL - 58, yL + 2, 'brown', 3); drawPixelLine(ctx, topL.x - 1, topL.y - 1, xL - 58, yL + 1, 'tan', 1);
      drawPixelLine(ctx, topR.x, topR.y, xR + 58, yR + 2, 'brown', 3); drawPixelLine(ctx, topR.x - 1, topR.y - 1, xR + 58, yR + 1, 'tan', 1);
    } else {
      // Yaylı sıçrama plakası (padX): taban + helezon yay + üst plaka
      const px = g.padX * PPM_F;
      const sy = Terrain.surfaceY(g.padX) * RS;
      const el = g.springT >= 0 ? (run ? run.time - g.springT : 0) : -1;
      const restH = 0.58 * PPM_F;
      let topH = restH;
      if (el >= 0) {
        if (el < 0.09) topH = lerp(restH, 0.09 * PPM_F, smooth(el / 0.09));      // sıkışma
        else { const e = el - 0.09; topH = restH + 1.05 * PPM_F * Math.exp(-4.2 * e) * Math.abs(Math.cos(e * 15)); } // fırlama + sönümlü salınım
      }
      const topY = sy - 5 - topH;
      // taban
      ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(px) - 32, Math.round(sy) - 7, 64, 10);
      ctx.fillStyle = P('steel'); ctx.fillRect(Math.round(px) - 28, Math.round(sy) - 5, 56, 4);
      ctx.fillStyle = P('amber'); ctx.fillRect(Math.round(px) - 24, Math.round(sy) - 5, 8, 4); ctx.fillRect(Math.round(px) + 16, Math.round(sy) - 5, 8, 4);
      // helezon yay (zikzak)
      const coils = 7, baseY = sy - 7;
      let lx = px - 22, ly = baseY;
      for (let k = 1; k <= coils * 2; k++) {
        const tx = px + ((k % 2 === 0) ? -22 : 22), ty = lerp(baseY, topY + 8, k / (coils * 2));
        drawPixelLine(ctx, lx, ly, tx, ty, 'ink', 7);
        drawPixelLine(ctx, lx, ly, tx, ty, 'steel', 4);
        drawPixelLine(ctx, lx - 1, ly - 1, tx - 1, ty - 1, 'fog', 1);
        lx = tx; ly = ty;
      }
      // üst plaka
      ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(px) - 30, Math.round(topY) - 3, 60, 13);
      ctx.fillStyle = P('amber'); ctx.fillRect(Math.round(px) - 27, Math.round(topY) - 1, 54, 8);
      ctx.fillStyle = P('cream'); ctx.fillRect(Math.round(px) - 27, Math.round(topY) - 1, 54, 2);
      ctx.fillStyle = P('red'); ctx.fillRect(Math.round(px) - 10, Math.round(topY) + 2, 20, 4);
      // yön okları (yaydan önce): yukarı bakan sarı şevronlar
      for (let k = 0; k < 3; k++) {
        const ax = Math.round(px - 92 - k * 26), ay = Math.round(sy - 6 - 6 * Math.abs(Math.sin(tNow * 4 + k * 0.9)));
        ctx.fillStyle = P(k % 2 ? 'amber' : 'cream');
        for (let s = 0; s < 5; s++) ctx.fillRect(ax - 9 + s, ay - 14 + s * 3, 18 - s * 2, 3);
      }
    }
  }
}

/* -------------------------------- Araç çizimi ----------------------------- */
/** 2.5D gölge: aracın yol şeridi üzerine düşen yumuşak gölgesi (ince piksel).
 *  Gölge aracın görsel boyuna göre (resim genişliği × artScale) yanlara yayılır,
 *  her sütunda zeminin o noktadaki yüksekliği alınır: eğimli zeminde gölge de
 *  eğimi izler. Araç havadayken gölge küçülür ve solar. */
function drawVehicleShadow(ctx, car) {
  const ch = car.chassis, v = car.v, comPx = car.comPx;
  const geom = { x: ch.position.x + Math.cos(ch.angle) * (-comPx.x) - Math.sin(ch.angle) * (-comPx.y),
                 y: ch.position.y + Math.sin(ch.angle) * (-comPx.x) + Math.cos(ch.angle) * (-comPx.y) };
  let gap = 0;
  for (const w of car.wheels) {
    const g = Terrain.surfaceY(w.body.position.x / PPM_G) - (w.body.position.y + car.wheelRpx);
    gap += Math.max(0, g);
  }
  gap = clamp(gap / Math.max(1, car.wheels.length), 0, 140);
  const k = 1 / (1 + gap / 75);
  const artS = v.artScale || 1;
  const sdef = (typeof IMAGE_SPRITE_DEFS !== 'undefined') ? IMAGE_SPRITE_DEFS[v.sprite] : null;
  // Yarı uzunluk: aracın görsel boyu (+ biraz taşkınlık); resim yoksa fizik genişliği.
  const halfL = Math.max(18 * RS, (sdef ? sdef.w * artS * 0.52 : v.bodyW * artS * PPM_G * 0.82) * (0.72 + 0.28 * k) * RS);
  const hMax = 5.8 * RS * (0.45 + 0.55 * k);       // en kalın yerde yarı yükseklik (ince px)
  const cx = geom.x * RS + (sdef ? (sdef.w * 0.5 - sdef.ox) * artS * RS : 0);
  ctx.fillStyle = 'rgba(13,19,33,' + (0.34 * (0.45 + 0.55 * k)).toFixed(3) + ')';
  const r = Math.round(halfL);
  for (let dx = -r; dx <= r; dx++) {
    const t = dx / halfL;
    const th = hMax * Math.sqrt(Math.max(0, 1 - t * t));
    if (th < 0.8) continue;
    const xFine = cx + dx;
    // Gölge zeminin eğimini izler: sütunun altındaki yol şeridi yüksekliği.
    // +16: gölge yol şeridinin (2.5D derinlik bandı) alt kısmına düşer, tekerlek
    // ve gövdenin altından taşarak görünür.
    const ySurf = Terrain.surfaceY(xFine / PPM_F) * RS + 16;
    ctx.fillRect(Math.round(xFine), Math.round(ySurf - th), 1, Math.max(1, Math.round(th * 2)));
  }
}

/* ------------------------------- Sürücü ---------------------------------- */
/* Araç resminin üstüne çizilen adam (sürücü). Gövde resimdeki camın/koltuğun
 * içinde sabit durur; KAFA boyun etrafında dönerek sallanır: hız arttıkça
 * sallanma büyür, durunca durur. Yerel koordinatlar ince pikseldir ve araç
 * merkezine (geom) göredir; resimdeki cam/koltuğa göre ayarlanmıştır. */
const DRIVER_DEFS = {
  filiz:   { x: -34, y: -26, tw: 15, th: 7,  hr: 6.5, shirt: 'orange', shirtHi: 'amber',  shirtLo: 'red',    skin: 'sand', cap: 'red',   hair: 'brownD' },
  cekirge: { x: -15, y: -8,  tw: 14, th: 12, hr: 7,   shirt: 'red',    shirtHi: 'orange', shirtLo: 'maroon', skin: 'sand', cap: 'amber', hair: 'brownD', arm: { x: 15, y: -16 } },
  katir:   { x: 7,   y: -13, tw: 12, th: 6,  hr: 5.5, shirt: 'forest', shirtHi: 'leaf',   shirtLo: 'green',  skin: 'sand', cap: null,    hair: 'brownD' },
  ayca:    { x: 11,  y: -14, tw: 11, th: 4,  hr: 4.5, shirt: 'paper',  shirtHi: 'paper',  shirtLo: 'fog',    skin: 'sand', cap: null,    hair: 'ink' }
};
const DRIVER_HEAD_CACHE = {};

/** İnce piksel yuvarlatılmış dikdörtgen (tuval üzerine 1:1). */
function fillRoundRectPx(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = P(color);
  x = Math.round(x); y = Math.round(y);
  for (let yy = 0; yy < h; yy++) {
    let inset = 0;
    const dT = r - yy - 0.5, dB = r - (h - 1 - yy) - 0.5;
    if (dT > 0) inset = Math.ceil(r - Math.sqrt(Math.max(0, r * r - dT * dT)));
    else if (dB > 0) inset = Math.ceil(r - Math.sqrt(Math.max(0, r * r - dB * dB)));
    ctx.fillRect(x + inset, y + yy, Math.max(0, w - 2 * inset), 1);
  }
}

/** Sürücü kafası (küçük tuval; boyun dibi tuvalin alt-orta noktasıdır). */
function getDriverHead(id, dd) {
  if (DRIVER_HEAD_CACHE[id]) return DRIVER_HEAD_CACHE[id];
  const r = dd.hr, pad = 3;
  const hw = Math.ceil(2 * (r + pad)), hh = Math.ceil(2 * (r + pad));
  const cv = makeCanvas(hw, hh + 2);
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  const cx = Math.round(hw / 2), cy = Math.round(hh / 2);
  // dış kontur
  fillCirclePx(x, cx, cy, r + 1.8, 'ink');
  // yüz (sağ-alt gölge, sol-üst ışık)
  fillCirclePx(x, cx, cy, r, 'tan');
  fillCirclePx(x, cx - 0.6, cy - 0.8, r - 1, dd.skin);
  fillCirclePx(x, cx - 2, cy - 2, r * 0.42, 'cream');
  // kulak
  x.fillStyle = P('ink'); x.fillRect(cx - r - 2, cy - 1, 3, 5);
  x.fillStyle = P('tan'); x.fillRect(cx - r - 1, cy, 2, 3);
  // göz + ağız
  x.fillStyle = P('ink'); x.fillRect(cx + 1, cy - 2, 2, 3);
  x.fillStyle = P('maroon'); x.fillRect(cx, cy + Math.round(r * 0.45), 4, 1);
  // saç (üst ve arka)
  x.fillStyle = P(dd.hair);
  for (let yy = -r - 1; yy <= 0; yy++) {
    const span = Math.floor(Math.sqrt(Math.max(0, (r + 1) * (r + 1) - yy * yy)));
    const keep = Math.floor(Math.sqrt(Math.max(0, r * r - yy * yy)));
    x.fillRect(cx - span, cy + yy, Math.max(0, span - keep) + 1, 1); // arka taraf
    if (yy < -r * 0.25) {
      const cut = yy < -r * 0.7 ? keep : Math.floor(keep * 0.75);
      x.fillRect(cx - cut + 1, cy + yy, Math.max(0, 2 * cut - 2), 1);
    }
  }
  // şapka (varsa)
  if (dd.cap) {
    const col = dd.cap;
    for (let yy = -r - 2; yy <= -r * 0.2; yy++) {
      const span = Math.floor(Math.sqrt(Math.max(0, (r + 2) * (r + 2) - yy * yy)));
      if (span <= 0) continue;
      x.fillStyle = P('ink'); x.fillRect(cx - span, cy + yy, span * 2 + 1, 1);
      x.fillStyle = P(col); x.fillRect(cx - span + 1, cy + yy, Math.max(0, span * 2 - 1), 1);
    }
    // siperlik (öne doğru)
    const by = cy - Math.round(r * 0.2);
    x.fillStyle = P('ink'); x.fillRect(cx + 1, by, Math.round(r * 1.15) + 2, 3);
    x.fillStyle = P(col); x.fillRect(cx + 1, by, Math.round(r * 1.15) + 1, 1);
  }
  const entry = { canvas: cv, ox: cx, oy: hh - 1 };
  DRIVER_HEAD_CACHE[id] = entry;
  return entry;
}

/** Sürücüyü çizer. tNow = zaman (sn), moving = 0..1 hareket şiddeti (hız).
 *  Koordinatlar araç yerel ince pikselidir (çağıran ctx aracın konumuna ve
 *  açısına göre ötelenmiş/döndürülmüş olmalıdır). */
function drawDriver(ctx, id, tNow, moving) {
  const dd = DRIVER_DEFS[id];
  if (!dd) return;
  const tt = tNow || 0;
  const mv = clamp(moving || 0, 0, 1);
  // Kafa sallanması: iki sinüsün bileşimi; hız arttıkça genlik artar.
  const sway = mv * (Math.sin(tt * 8.5 + 0.4) * 0.22 + Math.sin(tt * 14.3) * 0.08);
  const lean = mv * Math.sin(tt * 8.5 + 0.4) * 0.05;
  const bob = Math.round(Math.sin(tt * 15) * 0.9 * mv);
  const x = dd.x, y = dd.y + bob, tw = dd.tw, th = dd.th;
  // kol (motosiklet: gidona uzanır)
  if (dd.arm) {
    drawPixelLine(ctx, x + 4, y - th + 3, dd.arm.x, dd.arm.y, 'ink', 6);
    drawPixelLine(ctx, x + 4, y - th + 3, dd.arm.x, dd.arm.y, dd.shirt, 4);
    drawPixelLine(ctx, x + 4, y - th + 2, dd.arm.x, dd.arm.y - 1, dd.shirtHi, 1);
    fillCirclePx(ctx, dd.arm.x, dd.arm.y, 3, 'ink');
    fillCirclePx(ctx, dd.arm.x, dd.arm.y, 2, dd.skin);
  }
  // gövde (omuzlar)
  fillRoundRectPx(ctx, x - tw / 2 - 1, y - th - 1, tw + 2, th + 2, 3, 'ink');
  fillRoundRectPx(ctx, x - tw / 2, y - th, tw, th, 3, dd.shirt);
  ctx.fillStyle = P(dd.shirtLo); ctx.fillRect(Math.round(x + tw / 2 - 4), Math.round(y - th + 2), 4, Math.max(1, th - 2));
  ctx.fillStyle = P(dd.shirtHi); ctx.fillRect(Math.round(x - tw / 2 + 2), Math.round(y - th + 1), Math.max(2, Math.round(tw / 2 - 2)), 1);
  // boyun
  ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(x - 3), Math.round(y - th - 2), 6, 4);
  ctx.fillStyle = P(dd.skin); ctx.fillRect(Math.round(x - 2), Math.round(y - th - 2), 4, 3);
  // kafa: boyun etrafında döner + hafif yana kayar
  const hd = getDriverHead(id, dd);
  ctx.save();
  ctx.translate(x + Math.sin(tt * 8.5 + 0.4) * 1.6 * mv, y - th - 1);
  ctx.rotate(lean + sway);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(hd.canvas, -hd.ox, -hd.oy);
  ctx.restore();
}

function drawVehicleWorld(ctx, car, run, tNow) {
  const ch = car.chassis, v = car.v;
  const comPx = car.comPx;
  const geom = { x: ch.position.x + Math.cos(ch.angle) * (-comPx.x) - Math.sin(ch.angle) * (-comPx.y),
                 y: ch.position.y + Math.sin(ch.angle) * (-comPx.x) + Math.cos(ch.angle) * (-comPx.y) };
  // Resmi bütün araç (tekerlekleri ve motosiklette sürücüsü resimde hazır) ise
  // ayrıca süspansiyon, tekerlek ve sürücü çizilmez; görünüm resimdeki gibi kalır.
  const fullArt = !!(IMAGE_SPRITE_DEFS[v.sprite] && IMAGE_SPRITE_DEFS[v.sprite].full);
  if (!fullArt) {
    // Süspansiyon çubukları (V yayların görünümü; 3 ince piksel kalınlık)
    const halfSpread = v.suspension.spread * PPM_G / 2;
    for (const w of car.wheels) {
      for (const s of [-1, 1]) {
        const lx = w.lx + s * halfSpread - comPx.x, ly = -0.04 * PPM_G - comPx.y;
        const wx = ch.position.x + Math.cos(ch.angle) * lx - Math.sin(ch.angle) * ly;
        const wy = ch.position.y + Math.sin(ch.angle) * lx + Math.cos(ch.angle) * ly;
        drawPixelLine(ctx, wx * RS, wy * RS, w.body.position.x * RS, w.body.position.y * RS, 'ink', 3);
        drawPixelLine(ctx, wx * RS - 3, wy * RS - 3, w.body.position.x * RS - 3, w.body.position.y * RS - 3, 'slate', 1);
      }
    }
    // Tekerlekler (ince pikselli dönen kareler)
    for (const w of car.wheels) drawWheel(ctx, car.wheelRpx * RS, w.body.position.x * RS, w.body.position.y * RS, w.body.angle);
  }
  // Gövde resmi (en yakın komşu döndürme, ince piksel). Büyütme (artScale)
  // tekerlek altı zemin noktasından yapılır: araç büyür, tekerlekler yine yere basar.
  // Resimli araçta tekerlekler resimden kesilmiştir (getVehicleParts): gövdede
  // onların yeri şeffaftır (zemin görünür); yuvarlak tekerlekler aşağıda ayrı çizilir.
  const artS = v.artScale || 1;
  const sdef = IMAGE_SPRITE_DEFS[v.sprite];
  const parts = sdef && sdef.artWheel ? getVehicleParts(v.sprite, artS) : null;
  const bodyCanvas = parts ? parts.body : null;
  if (artS !== 1 && sdef) {
    drawSpriteRotated(ctx, v.sprite, geom.x * RS, geom.y * RS, ch.angle, {
      canvas: bodyCanvas, scale: artS,
      pivot: { x: sdef.ox, y: sdef.h },
      offset: { x: 0, y: (v.wheelDrop + v.wheelR) * PPM_F }
    });
  } else {
    drawSpriteRotated(ctx, v.sprite, geom.x * RS, geom.y * RS, ch.angle, { canvas: bodyCanvas });
  }
  // Tekerlekler: her biri ayrı gövde (fizik) — konumu süspansiyon hareketiyle
  // gövdeye göre değişir. Resimdeki tekerlek merkezi gövdeyle aynı çizim
  // dönüşümüyle bulunur; fizik tekerleğinin rest konumundan sapması (sarkma /
  // sıkışma) aynı ölçekle eklenir. Dönüş hızı görünen yarıçapa göre ölçeklenir.
  const aw = sdef && sdef.artWheel;
  if (aw && parts) {
    const SD = 3;                                        // resim yoğunluğu (1 kaynak px = 1 ince px)
    const spinK = (v.wheelR * PPM_F) / (aw.tireR * artS);
    const ca = Math.cos(ch.angle), sa = Math.sin(ch.angle);
    const gx = Math.round(geom.x * RS), gy = Math.round(geom.y * RS);
    const tx = Math.round(0 - sdef.ox * SD * artS);
    const ty = Math.round((v.wheelDrop + v.wheelR) * PPM_F - sdef.h * SD * artS);
    for (const w of car.wheels) {
      const isF = w.isFront;
      const wp = parts.wheels[isF ? 'front' : 'rear'];
      // Gövde resmindeki tekerlek merkezi (şasi yerel, ince px)
      const restX = tx + wp.cx * artS, restY = ty + wp.cy * artS;
      // Tekerleğin şasiye göre rest'ten sapması (fizik px → ince px)
      const dx = w.body.position.x - ch.position.x, dy = w.body.position.y - ch.position.y;
      const locX = dx * ca + dy * sa, locY = -dx * sa + dy * ca;
      const offX = (locX - (w.lx - comPx.x)) * RS * artS;
      const offY = (locY - (w.ly - comPx.y)) * RS * artS;
      const lx = restX + offX, ly = restY + offY;
      const wx = gx + ca * lx - sa * ly, wy = gy + sa * lx + ca * ly;
      drawArtWheel(ctx, wp, wx, wy, ch.angle + w.body.angle * spinK, 1);
      // Motosiklette çatal/salıncak kolu dönmemeli: şasiye bağlı kol göbekten
      // lastiğin dış kenarına kadar tekerleğin üstüne statik olarak çizilir.
      if (aw.cover) {
        const dir = isF ? aw.cover.f : aw.cover.r, rF = aw.tireR * artS;
        ctx.save();
        ctx.translate(Math.round(wx), Math.round(wy));
        ctx.rotate(ch.angle);
        drawPixelLine(ctx, 0, 0, dir[0] * rF, dir[1] * rF, 'ink', Math.max(2, Math.round(3.5 * artS)));
        drawPixelLine(ctx, 0, 0, dir[0] * rF, dir[1] * rF, 'steel', Math.max(1, Math.round(1.5 * artS)));
        fillCirclePx(ctx, 0, 0, Math.round(2 * artS), 'ink');
        fillCirclePx(ctx, 0, 0, Math.max(1, Math.round(1 * artS)), 'steel');
        ctx.restore();
      }
    }
  }
  // Sürücü (resmin üstünde; kafası giderken sallanır) — yalnız eski çizim stilinde
  if (!fullArt) {
    const spdM = Math.hypot(ch.velocity.x, ch.velocity.y) * 60 / PPM_G;
    const moving = clamp(spdM / 2.2, 0, 1);
    ctx.save();
    ctx.translate(Math.round(geom.x * RS), Math.round(geom.y * RS));
    ctx.rotate(ch.angle);
    ctx.imageSmoothingEnabled = false;
    drawDriver(ctx, car.id, tNow, moving);
    ctx.restore();
  }
  // Elektrikli araçta şarj kıvılcımı (duman yok): gövdenin üstünde ince mavi kıvılcımlar
  if (v.electric && run.fuel > 0 && (run.phase === 'running')) {
    if (Math.sin(tNow * 9) > 0.55) {
      const ca = Math.cos(ch.angle), sa = Math.sin(ch.angle);
      const sp = [[-0.45, -0.80], [-0.30, -0.90], [-0.58, -0.68]];
      ctx.fillStyle = P('sky');
      for (let i = 0; i < sp.length; i++) {
        if (Math.sin(tNow * 13 + i * 2.1) < 0.1) continue;
        // Kıvılcımlar da araç resmiyle birlikte zemin noktasından büyür.
        const gyS = (v.wheelDrop + v.wheelR) * PPM_G;
        const lx = sp[i][0] * PPM_G * artS, ly = gyS + (sp[i][1] * PPM_G - gyS) * artS;
        ctx.fillRect(Math.round((geom.x + ca * lx - sa * ly) * RS), Math.round((geom.y + sa * lx + ca * ly) * RS), 3, 6);
        ctx.fillStyle = P(i % 2 ? 'ice' : 'sky');
      }
    }
  }
}

/* ---------------------------------- HUD ----------------------------------- */
/** 10 bölmeli enerji/karbon çubuğu (ince piksel; çerçeve 3 px). */
function drawBarBlocks(ctx, x, y, w, h, ratio, color, patterned, dim) {
  const b = 3;
  ctx.fillStyle = P('paper'); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = P('ink'); ctx.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
  const innerW = w - 2 * b, innerH = h - 2 * b;
  const gap = 3;
  const bw = Math.max(6, Math.floor((innerW - 9 * gap) / 10));
  const x0 = x + b + Math.floor((innerW - (10 * bw + 9 * gap)) / 2);
  const filled = dim ? 0 : (ratio >= 0.999 ? 10 : Math.floor(clamp(ratio, 0, 1) * 10 + 1e-6));
  for (let i = 0; i < 10; i++) {
    const bx = x0 + i * (bw + gap);
    if (i < filled) {
      ctx.fillStyle = P(color); ctx.fillRect(bx, y + b, bw, innerH);
      ctx.fillStyle = P('paper'); ctx.fillRect(bx, y + b, bw, 1);        // üst ışık
      ctx.fillStyle = P('ink'); ctx.fillRect(bx + bw - 1, y + b + 1, 1, innerH - 1); // sağ gölge
      if (patterned) {
        ctx.fillStyle = P('ink');
        for (let k = 0; k < innerH; k += 6) ctx.fillRect(bx + (((k / 6) | 0) % 2 ? 3 : 0), y + b + k, 3, 2);
      }
    } else {
      ctx.fillStyle = P('deep'); ctx.fillRect(bx, y + b, bw, innerH);
      ctx.fillStyle = P('ink'); ctx.fillRect(bx, y + b, bw, 1);
    }
  }
}

function drawHUD(ctx, run, car, tNow) {
  const W = FW;
  const v = car.v;
  // Minimal üst şerit: kalın siyah blok ve çerçeveler yok; yarı saydam ince bant.
  ctx.save();
  ctx.globalAlpha = 0.68;
  ctx.fillStyle = P('ink');
  ctx.fillRect(0, 0, W, 68);
  ctx.restore();
  // --- Enerji / yakıt: ibreli gösterge (sayı yazılmaz) ---
  const fRatio = clamp(run.fuel / run.tank, 0, 1);
  const fLow = fRatio <= CONFIG.game.lowFuelWarn / 100;
  const blink = fLow && (Math.floor(tNow * 5) % 2 === 0);
  drawGauge(ctx, 38, 34, fRatio, {
    r: 31,
    color: fLow ? (blink ? 'brownD' : 'red') : (v.electric ? 'sky' : 'amber'),
    needle: fLow ? 'orange' : 'paper'
  });
  drawSpriteCentered(ctx, 'emjFuel', 84, 17);
  FONT.draw(ctx, STRINGS.hudEnergy, 106, 2, fLow ? 'orange' : 'paper');
  // --- Karbon ---
  drawSpriteCentered(ctx, 'emjRock', 344, 17);
  FONT.draw(ctx, STRINGS.hudCarbon, 364, 2, 'paper');
  const cRatio = run.carbonNet / Math.max(0.001, run.carbonBudgetKg);
  const cCol = cRatio < 0.5 ? 'leaf' : cRatio < 0.75 ? 'amber' : cRatio < 0.9 ? 'orange' : 'red';
  // İnce düz karbon çubuğu (bölmeli kalın çerçeve yok)
  const cbx = 482, cby = 14, cbw = 184, cbh = 9;
  ctx.fillStyle = P('ink'); ctx.fillRect(cbx, cby, cbw, cbh);
  ctx.fillStyle = P(cCol);
  ctx.fillRect(cbx, cby, Math.round(cbw * clamp(cRatio, 0, 1)), cbh);
  FONT.draw(ctx, fmt(run.carbonNet, 1) + '/' + fmt(run.carbonBudgetKg, 1) + ' kg', 678, 2, cCol === 'leaf' ? 'leafL' : 'cream');
  // --- Duraklat: çervesiz iki ince çizgi (vuru alanı GAME_HUD.pauseRect) ---
  ctx.fillStyle = P('paper');
  ctx.fillRect(1100, 20, 7, 28); ctx.fillRect(1113, 20, 7, 28);
  // --- İkinci satır ---
  FONT.draw(ctx, STRINGS.hudDistance + ' ' + fmt(Math.max(0, Math.floor(run.maxDistM)), 0) + ' m', 106, 34, 'paper');
  drawSpriteCentered(ctx, 'emjSprout', 374, 49);
  FONT.draw(ctx, STRINGS.hudLeaves + ' ' + fmt(run.leavesCollected, 0), 394, 34, 'leafL');
  if (run.turbo) FONT.draw(ctx, 'TURBO ×' + CONFIG.game.turbo.costMul, 884, 34, Math.floor(tNow * 8) % 2 === 0 ? 'orange' : 'amber', { align: 'right', shadow: 'brownD' });
  // --- Hız: ibreli gösterge (sayı yazılmaz) ---
  const spdM = Math.hypot(car.chassis.velocity.x, car.chassis.velocity.y) * 60 / PPM_G;
  const spdMax = (car.st.topSpeed || 6) * (CONFIG.game.turbo.speedMul || 1);
  const sRatio = clamp(spdM / spdMax, 0, 1);
  drawGauge(ctx, 1014, 34, sRatio, {
    r: 31,
    color: sRatio > 0.85 ? 'red' : sRatio > 0.65 ? 'orange' : 'sky',
    needle: 'orange'
  });
  FONT.draw(ctx, STRINGS.hudSpeed, 972, 20, 'fog', { align: 'right' });
  drawProgressBar(ctx, run);
}

/** İlerleme çubuğu: üst HUD şeridinin hemen altında, ekran boyunca uzanır.
 *  Arazinin 750 m'sine (bayrağa) kadar ilerlemeyi gösterir; 250 m ve 500 m
 *  yıldızları ile 750 m bayrağı işaretlidir. */
function drawProgressBar(ctx, run) {
  const goal = CONFIG.level.flagAtM;
  const y0 = 70, bandH = 30;
  ctx.fillStyle = 'rgba(13,19,33,0.68)'; ctx.fillRect(0, y0, FW, bandH);
  ctx.fillStyle = P('slate'); ctx.fillRect(0, y0, FW, 2);
  const xL = 26, xR = FW - 40, bw = xR - xL, by = y0 + 13, barH = 8;
  ctx.fillStyle = P('ink'); ctx.fillRect(xL - 3, by - 3, bw + 6, barH + 6);
  ctx.fillStyle = P('deep'); ctx.fillRect(xL, by, bw, barH);
  const prog = clamp((run.maxDistM || 0) / goal, 0, 1);
  const fw = Math.round(bw * prog);
  ctx.fillStyle = P('leaf'); ctx.fillRect(xL, by, fw, barH);
  ctx.fillStyle = P('leafL'); ctx.fillRect(xL, by, fw, 2);
  ctx.fillStyle = P('forest'); ctx.fillRect(xL, by + barH - 2, fw, 2);
  CONFIG.level.starAtM.forEach((m, i) => {
    const mx = xL + bw * (m / goal), got = !!(run.starsMask & (1 << i));
    drawStarPx(ctx, mx, by + barH / 2, 9, 0, got ? 'amber' : 'steel', 'ink', got ? 'cream' : null);
  });
  const fx = xR;
  ctx.fillStyle = P('ink'); ctx.fillRect(fx - 2, by - 12, 3, 24); ctx.fillRect(fx, by - 12, 17, 11);
  ctx.fillStyle = P(run.flagGot ? 'leaf' : 'red'); ctx.fillRect(fx + 1, by - 11, 14, 9);
  const px = xL + fw;
  ctx.fillStyle = P('paper');
  for (let k = 0; k < 5; k++) ctx.fillRect(Math.round(px) - 5 + k, by + barH + 3 + k, 10 - 2 * k, 1);
}

/** İnce piksel yay şeridi: merkez (cx,cy), r0..r1 yarıçap, a0..a1 açı (radyan). */
function drawArcBand(ctx, cx, cy, r0, r1, a0, a1, color) {
  if (a1 <= a0) return;
  ctx.fillStyle = P(color);
  const steps = Math.max(6, Math.ceil((a1 - a0) * r1 * 1.2));
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * i / steps, ca = Math.cos(a), sa = Math.sin(a);
    for (let rr = r0; rr <= r1; rr += 1.5) ctx.fillRect(Math.round(cx + ca * rr), Math.round(cy + sa * rr), 2, 2);
  }
}

/** İbreli gösterge (hız/yakıt): sade 270° iz yayı, renkli dolgu ve ibre.
 *  Minimal: dış halka ve çentik yok. ratio 0..1 (sol alt = 0, sağ alt = 1).
 *  Değer sayı olarak yazılmaz. */
function drawGauge(ctx, cx, cy, ratio, o) {
  const A0 = Math.PI * 0.75, SW = Math.PI * 1.5, R = o.r;
  ratio = clamp(ratio, 0, 1);
  // iz yayı + dolgu yayı
  drawArcBand(ctx, cx, cy, R - 5, R, A0, A0 + SW, 'ink');
  if (ratio > 0.002) drawArcBand(ctx, cx, cy, R - 5, R, A0, A0 + SW * ratio, o.color);
  // ibre + küçük göbek
  const a = A0 + SW * ratio, ca = Math.cos(a), sa = Math.sin(a);
  drawPixelLine(ctx, cx, cy, cx + ca * (R - 9), cy + sa * (R - 9), o.needle, 4);
  fillCirclePx(ctx, cx, cy, 4, 'paper');
  fillCirclePx(ctx, cx, cy, 2, 'ink');
}

/** Tek pedal plakası: gölge, çerçeve, gövde, lastik kaburgalar ve üst ışık (ince piksel).
 *  o.c0 = basılmamış renkleri, o.c1 = basılmış renkleri, o.anim = 0..1 yumuşak
 *  basılma oranı (plaka aşağı kayar, renkler yumuşakça geçer). */
function drawPedalPlate(ctx, x, y, w, h, o) {
  const a = clamp(o.anim === undefined ? (o.on ? 1 : 0) : o.anim, 0, 1);
  const yy = y + Math.round(6 * a);
  const c = (k) => mixHex(o.c0[k], o.c1[k], a);
  ctx.fillStyle = P('ink'); ctx.fillRect(x + 3, yy + 6, w, h);            // gölge
  ctx.fillStyle = P(c('edge')); ctx.fillRect(x, yy, w, h);                // çerçeve
  ctx.fillStyle = P(c('body')); ctx.fillRect(x + 3, yy + 3, w - 6, h - 6); // plaka
  ctx.fillStyle = P(c('rib'));                                            // kaburgalar
  const n = Math.max(2, Math.floor((h - 18) / 12));
  for (let i = 0; i < n; i++) {
    const ry = yy + 12 + i * 12;
    if (ry + 6 <= yy + h - 6) ctx.fillRect(x + 12, ry, w - 24, 6);
  }
  ctx.fillStyle = P(mixHex(c('hi'), 'paper', Math.max(0, (a - 0.55) / 0.45))); ctx.fillRect(x + 6, yy, w - 12, 3); // üst kenar
  ctx.fillStyle = P(mixHex(c('rib'), c('hi'), a)); ctx.fillRect(x + 3, yy + 3, 3, h - 6); // sol kenar
  const barW = Math.round(6 * a);
  if (barW > 0) { ctx.fillStyle = P(c('hi')); ctx.fillRect(x + 3, yy + 3, barW, h - 6); }
}

/** Pedallar: sol pedal FREN (geniş plaka), sağ pedal GAZ (uzun dar plaka).
 *  Basılıyken plaka hafif bir geçişle 6 px aşağı iner ve parlar. */
function drawPedals(ctx, run) {
  const gi = Game.input;
  const gasOn = !!gi.gas || !!gi.turbo, brakeOn = !!gi.brake, turboOn = !!gi.turbo;
  const aB = uiPedalAnim('brake', brakeOn), aG = uiPedalAnim('gas', gasOn), aT = uiPedalAnim('turbo', turboOn);
  // Sol: FREN pedalı — taban ayağı + plaka
  ctx.fillStyle = P('ink'); ctx.fillRect(75, 618, 42, 36);
  ctx.fillStyle = P('steel'); ctx.fillRect(81, 618, 30, 36);
  ctx.fillStyle = P('slate'); ctx.fillRect(81, 618, 30, 6);
  drawPedalPlate(ctx, 42, 555, 150, 66, {
    anim: aB,
    c0: { body: 'slate', edge: 'ink', rib: 'fog', hi: 'steel' },
    c1: { body: 'sky', edge: 'ink', rib: 'deep', hi: 'ice' }
  });
  FONT.draw(ctx, STRINGS.pedalBrake, 210, 579, mixHex('ice', 'sky', aB), { shadow: 'ink' });
  // Sağ: GAZ pedalı — taban ayağı + plaka
  ctx.fillStyle = P('ink'); ctx.fillRect(1065, 624, 42, 30);
  ctx.fillStyle = P('steel'); ctx.fillRect(1071, 624, 30, 30);
  ctx.fillStyle = P('slate'); ctx.fillRect(1071, 624, 30, 6);
  drawPedalPlate(ctx, 1032, 525, 66, 102, {
    anim: aG,
    c0: { body: 'deep', edge: 'ink', rib: 'amber', hi: 'steel' },
    c1: { body: 'amber', edge: 'ink', rib: 'brown', hi: 'cream' }
  });
  FONT.draw(ctx, STRINGS.pedalGas, 1014, 579, mixHex('cream', 'amber', aG), { shadow: 'ink', align: 'right' });
  // Orta: TURBO düğmesi (BOŞLUK tuşu da aynı işi yapar). Basılıyken turuncu parlar.
  const tr = GAME_HUD.turboRect;
  const tx = tr.x * RS, ty = tr.y * RS, tw = tr.w * RS, th = tr.h * RS;
  drawPedalPlate(ctx, tx, ty, tw, th, {
    anim: aT,
    c0: { body: 'deep', edge: 'ink', rib: 'slate', hi: 'steel' },
    c1: { body: 'orange', edge: 'ink', rib: 'amber', hi: 'cream' }
  });
  FONT.draw(ctx, STRINGS.pedalTurbo, tx + tw / 2, ty + 18, mixHex('amber', 'paper', aT), { align: 'center', shadow: 'ink' });
}

function drawTutorial(ctx, run) {
  if (!run || run.phase !== 'running' || run.time > CONFIG.game.introTutorialSec) return;
  const text = STRINGS.tutorial;
  const w = FONT.width(text) + 42;
  const x = Math.round((FW - w) / 2), y = 489;
  ctx.fillStyle = P('ink'); ctx.fillRect(x, y, w, 45);
  ctx.fillStyle = P('amber');
  ctx.fillRect(x, y, w, 3); ctx.fillRect(x, y + 42, w, 3); ctx.fillRect(x, y, 3, 45); ctx.fillRect(x + w - 3, y, 3, 45);
  FONT.draw(ctx, text, x + 21, y + 9, 'cream');
}

/** Sıkışma uyarısı: 3 saniye aynı yerde kalınca çıkan, tıklanabilir "KURTAR (E)" düğmesi. */
function drawStuckPrompt(ctx, run, tNow) {
  if (!run || run.phase !== 'running' || !run.stuckPrompt) return;
  const label = STRINGS.stuckPrompt;
  const w = FONT.width(label) + 84;
  const x = Math.round((FW - w) / 2), y = 324;
  const pulse = Math.floor(tNow * 2) % 2 === 0;
  // Koyu arka panel + yanıp sönen çerçeve
  ctx.fillStyle = P('ink'); ctx.fillRect(x - 12, y - 12, w + 24, 78);
  ctx.fillStyle = P(pulse ? 'amber' : 'orange');
  ctx.fillRect(x - 12, y - 12, w + 24, 3); ctx.fillRect(x - 12, y + 63, w + 24, 3);
  ctx.fillRect(x - 12, y - 12, 3, 78); ctx.fillRect(x + w + 9, y - 12, 3, 78);
  drawButton(ctx, { x, y: y + 3, w, h: 48, label, id: 'game.rescue', style: pulse ? 'amber' : 'normal' });
}

/** Başlangıç geri sayımı: ekran hafifçe kararır, 3 → 2 → 1 → BAŞLA yazısı
 *  yumuşak bir açılma/hareketle görünür. Süre bitince oyun başlar. */
function drawCountdown(ctx, run, tNow) {
  const total = CONFIG.game.countdownSec;
  const el = clamp(total - run.countdown, 0, total);
  let dark;
  if (el < 0.25) dark = 0.46 * (el / 0.25);
  else if (el < 3.0) dark = 0.46;
  else dark = 0.46 * Math.max(0, 1 - (el - 3.0) / Math.max(0.01, total - 3.0));
  ctx.fillStyle = 'rgba(13,19,33,' + dark.toFixed(3) + ')';
  ctx.fillRect(0, 0, FW, FH);
  if (dark <= 0.01) return;
  const isGo = el >= 3.0;
  const seg = isGo ? (el - 3.0) : (el - Math.floor(el));
  const label = isGo ? STRINGS.menuStart : String(Math.max(1, 3 - Math.floor(el)));
  const scale = isGo ? 4 : 5;
  const ease = 1 - Math.exp(-seg * 10);
  const alpha = clamp(seg / 0.13, 0, 1) * (isGo ? clamp((total - el) / 0.20, 0.15, 1) : 1);
  ctx.globalAlpha = alpha;
  const y = Math.round((FH - 32 * scale) / 2 - 10 * ease);
  FONT.drawBold(ctx, label, FW / 2, y, isGo ? 'leafL' : 'cream', { scale, align: 'center', shadow: 'ink' });
  ctx.globalAlpha = 1;
}

function drawEndingBanner(ctx, run) {
  if (!run || run.phase !== 'ending') return;
  const map = { crash: STRINGS.endingCrash, flip: STRINGS.endingFlip, fuel: STRINGS.endingFuel, carbon: STRINGS.endingCarbon, finish: STRINGS.endingFinish };
  const text = map[run.endReason] || '';
  const col = run.endReason === 'finish' ? 'leaf' : run.endReason === 'crash' || run.endReason === 'flip' ? 'orange' : run.endReason === 'carbon' ? 'red' : 'amber';
  const w = FONT.width(text, 2) + 84;
  const x = Math.round((FW - w) / 2), y = 276;
  ctx.fillStyle = P('ink'); ctx.fillRect(x, y, w, 78);
  ctx.fillStyle = P(col); ctx.fillRect(x, y, w, 6); ctx.fillRect(x, y + 72, w, 6); ctx.fillRect(x, y, 6, 78); ctx.fillRect(x + w - 6, y, 6, 78);
  FONT.drawBold(ctx, text, FW / 2, y + 15, col, { scale: 2, align: 'center', shadow: 'brownD' });
}

/* ------------------------------ Dünya render ------------------------------ */
function renderGame(ctx, tNow) {
  const run = Game.run, car = Game.car;
  if (!run || !car) return;
  const cam = Game.cam, camX = cam.x, camY = cam.y;
  const W = FW, H = FH;
  const ratio = run.carbonNet / Math.max(0.001, run.carbonBudgetKg);
  const terrKey = Terrain.terrainKeyAt(camX / PPM_G);
  drawSky(ctx, camX, camY, terrKey, ratio, tNow);

  const shakeX = cam.shake > 0.15 ? Math.round((Math.random() * 2 - 1) * cam.shake * RS) : 0;
  const shakeY = cam.shake > 0.15 ? Math.round((Math.random() * 2 - 1) * cam.shake * 0.7 * RS) : 0;
  const ox = Math.round(W / 2 - camX * RS) + shakeX;
  const oy = Math.round(H * CONFIG.camera.screenY - camY * RS) + shakeY;
  const vx0 = camX - W / 2 - 6, vx1 = camX + W / 2 + 6;   // dünya (mantıksal px) görünür aralık

  ctx.save();
  ctx.translate(ox, oy);
  drawGround(ctx, camX, camY, ox, oy);
  // Hendekler: su, halat köprüleri ve yaylı sıçrama plakaları (zeminin üstüne)
  drawWorldGaps(ctx, run, tNow, vx0, vx1, H - oy + 6);

  // Dekorlar (yolun uzak kenarında, arka planda)
  // DİKKAT: dünya x'i ince pikseldir = metre × PPM_F (16 × 3 = 48).
  for (const d of Terrain.decos) {
    const dx = d.xM * PPM_F;
    if (dx < (vx0 - 90) * RS || dx > (vx1 + 90) * RS) continue;
    drawDeco(ctx, d, dx, (Terrain.soilSurfaceY(d.xM) - 10 + 1) * RS);
  }

  // Bitiş kapısı (yolun uzak kenarında)
  {
    const fx = CONFIG.trackLengthM * PPM_F;
    if (fx > (vx0 - 120) * RS && fx < (vx1 + 120) * RS) {
      const fy = (Terrain.soilSurfaceY(CONFIG.trackLengthM) - 10 + 1) * RS;
      ctx.fillStyle = P('ink'); ctx.fillRect(fx - 72, fy - 198, 9, 198); ctx.fillRect(fx + 66, fy - 198, 9, 198);
      ctx.fillStyle = P('slate'); ctx.fillRect(fx - 69, fy - 198, 3, 198); ctx.fillRect(fx + 69, fy - 198, 3, 198);
      for (let i = 0; i < 17; i++) { ctx.fillStyle = P(i % 2 === 0 ? 'paper' : 'ink'); ctx.fillRect(fx - 66 + i * 8, fy - 198, 8, 12); }
      ctx.fillStyle = P('ink'); ctx.fillRect(fx - 66, fy - 180, 144, 48);
      ctx.fillStyle = P('amber'); ctx.fillRect(fx - 66, fy - 180, 144, 3); ctx.fillRect(fx - 66, fy - 135, 144, 3);
      FONT.draw(ctx, STRINGS.finishBanner, fx + 6, fy - 174, 'amber', { align: 'center' });
      for (let i = 0; i < 17; i++) { ctx.fillStyle = P(i % 2 === 0 ? 'paper' : 'ink'); ctx.fillRect(fx - 60 + i * 8, fy - 3, 8, 9); }
    }
  }

  // Toplanabilirler
  for (const f of Terrain.fuels) {
    if (f.got) continue;
    if (f.x < vx0 || f.x > vx1) continue;
    const bob = Math.round(Math.sin(tNow * 3 + f.bob) * 4.5);
    const py = Math.round((f.y - 6) * RS + bob);
    ctx.fillStyle = P('ink'); ctx.fillRect(Math.round(f.x * RS) - 21, py + 31, 42, 3);
    // Benzin/şarj noktası: HUD'daki ⛽ ikonunun aynısı (piksel benzin pompası)
    drawSprite(ctx, 'emjFuel', Math.round(f.x * RS) - 15, py);
    // Parlama ipucu (okunabilirlik)
    if (Math.sin(tNow * 5 + f.bob) > 0.7) { ctx.fillStyle = P('paper'); ctx.fillRect(Math.round(f.x * RS) + 15, py - 6, 3, 3); }
  }
  for (const l of Terrain.leaves) {
    if (l.got) continue;
    if (l.x < vx0 || l.x > vx1) continue;
    const bob = Math.round(Math.sin(tNow * 4 + l.phase) * 3.6);
    // Yol yaprağı: resimli üç yapraklı ikon (leafPickup), merkezi yaprak noktasında
    drawSpriteCentered(ctx, 'leafPickup', Math.round(l.x * RS), Math.round(l.y * RS) + bob);
  }
  // Yıldızlar (250 m, 500 m) ve bayrak (750 m)
  for (const s of Terrain.stars) {
    if (s.got) continue;
    if (s.x < vx0 || s.x > vx1) continue;
    drawWorldStar(ctx, s, tNow);
  }
  if (Terrain.flag && Terrain.flag.x >= vx0 && Terrain.flag.x <= vx1) drawWorldFlag(ctx, Terrain.flag, tNow);

  drawVehicleShadow(ctx, car);
  drawVehicleWorld(ctx, car, run, tNow);

  // Parçacıklar (ince piksel)
  for (const p of Game.particles) {
    const a = clamp(p.life / p.maxLife * 1.7, 0, 1);
    ctx.globalAlpha = a;
    ctx.fillStyle = P(p.color);
    const sz = Math.max(1, Math.round(p.size * RS));
    ctx.fillRect(Math.round(p.x * RS), Math.round(p.y * RS), sz, sz);
  }
  ctx.globalAlpha = 1;

  // Uçan yazılar
  for (const p of Game.popups) {
    const a = clamp(p.life / p.maxLife * 2.2, 0, 1);
    ctx.globalAlpha = a;
    FONT.draw(ctx, p.text, Math.round(p.x * RS), Math.round(p.y * RS), p.color, { align: 'center', scale: p.scale, shadow: 'ink' });
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Ekran efektleri ve HUD
  const lowFuel = run.fuel <= CONFIG.game.lowFuelWarn;
  if (lowFuel && run.phase === 'running' && Math.floor(tNow * 4) % 2 === 0) {
    ctx.fillStyle = P('maroon'); ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, 15, H); ctx.fillRect(W - 15, 0, 15, H);
    ctx.globalAlpha = 1;
  }
  drawHUD(ctx, run, car, tNow);
  if (run.phase !== 'ending') drawPedals(ctx, run);
  drawTutorial(ctx, run);
  drawStuckPrompt(ctx, run, tNow);
  drawEndingBanner(ctx, run);
  if (run.phase === 'countdown') drawCountdown(ctx, run, tNow);
}


/* ==================== 10_ui_core.js ==================== */
/* ============================================================================
 * 10 — UI CORE: ekran durumu, tıklama bölgeleri, piksel butonlar, boşta kalma
 * zamanlayıcısı (fuar modu), kalıcı DOM katmanı yönetimi.
 * ========================================================================== */
const UI = {
  screen: 'menu',
  params: {},
  hits: [],
  hover: { x: -1, y: -1 },
  pointerDown: { x: -1, y: -1 },
  pressedId: null,          // basılı tutulan düğmenin id'si (basılma animasyonu)
  transT: 0,                // ekran geçiş karartması (1 → 0 söner)
  modal: null,              // 'reset'
  report: null,
  reportTimer: 0,
  idleT: 0,
  pausedIdle: 0,
  garageFlash: null,
  garageFlashT: 0,
  menuT: 0,
  aboutPage: 0                // Hakkında ekranındaki sayfa (0'dan başlar)
};

/* Hafif geçiş animasyonları: düğme hover/basılma, pedal basılma. Değerler kare
 * başına hedefe doğru yumuşakça yaklaşır (ani renk/konum sıçraması olmaz). */
const UI_ANIM = { last: 0, dt: 0.016, btn: {}, pedal: { brake: 0, gas: 0, turbo: 0 } };
function uiFrameAnimBegin() {
  const now = performance.now() / 1000;
  let dt = UI_ANIM.last ? now - UI_ANIM.last : 0.016;
  if (dt < 0) dt = 0;
  if (dt > 0.06) dt = 0.06;
  UI_ANIM.last = now;
  UI_ANIM.dt = dt;
}
function uiAnimTo(key, target, speed) {
  const cur = UI_ANIM.btn[key] === undefined ? target : UI_ANIM.btn[key];
  const nx = cur + (target - cur) * Math.min(1, UI_ANIM.dt * (speed || 16));
  UI_ANIM.btn[key] = Math.abs(nx - target) < 0.003 ? target : nx;
  return UI_ANIM.btn[key];
}
function uiPedalAnim(key, on) {
  const target = on ? 1 : 0;
  const cur = UI_ANIM.pedal[key] || 0;
  const nx = cur + (target - cur) * Math.min(1, UI_ANIM.dt * (on ? 24 : 14));
  UI_ANIM.pedal[key] = Math.abs(nx - target) < 0.004 ? target : nx;
  return UI_ANIM.pedal[key];
}
/** İki renk (palet adı ya da #hex) arasında yumuşak geçiş. */
function mixHex(a, b, t) {
  const pa = P(a), pb = P(b);
  if (t <= 0) return pa;
  if (t >= 1) return pb;
  const A = (pa[0] === '#' && pa.length === 7) ? pa : '#000000';
  const B = (pb[0] === '#' && pb.length === 7) ? pb : '#000000';
  const r = Math.round(parseInt(A.slice(1, 3), 16) + (parseInt(B.slice(1, 3), 16) - parseInt(A.slice(1, 3), 16)) * t);
  const g = Math.round(parseInt(A.slice(3, 5), 16) + (parseInt(B.slice(3, 5), 16) - parseInt(A.slice(3, 5), 16)) * t);
  const bl = Math.round(parseInt(A.slice(5, 7), 16) + (parseInt(B.slice(5, 7), 16) - parseInt(A.slice(5, 7), 16)) * t);
  return '#' + [r, g, bl].map(v => v.toString(16).padStart(2, '0')).join('');
}

function uiInside(hit, x, y) { return x >= hit.x && x <= hit.x + hit.w && y >= hit.y && y <= hit.y + hit.h; }
function uiHover(hit) { return uiInside(hit, UI.hover.x, UI.hover.y); }
function uiAddHit(x, y, w, h, id, data) {
  UI.hits.push({ x, y, w, h, id: id || null, data: data || null });
}
function uiFindHit(x, y) {
  for (let i = UI.hits.length - 1; i >= 0; i--) if (uiInside(UI.hits[i], x, y)) return UI.hits[i];
  return null;
}
function uiActivity() {
  UI.idleT = 0;
  if (UI.pausedIdle !== undefined) UI.pausedIdle = 0;
  if (UI.screen === 'report') UI.reportTimer = CONFIG.game.reportIdleSec;
  if (UI.screen === 'game' && Game.isPaused && Game.isPaused()) UI.pausedIdle = 0;
}

/* Vuru alanları ve hover MANTIKSAL birimde (384×216) tutulur; çizim ince
 * piksel (1152×648) birimindedir. Bu iki yardımcı ince → mantıksal çevirir. */
function uiHoverF(r) { return uiHover({ x: r.x / RS, y: r.y / RS, w: r.w / RS, h: r.h / RS }); }
function uiAddHitF(x, y, w, h, id, data) { uiAddHit(x / RS, y / RS, w / RS, h / RS, id, data); }

/** Piksel buton çizer ve tıklama bölgesi kaydeder (koordinatlar ince piksel). */
function drawButton(ctx, o) {
  const { x, y, w, h, label } = o;
  const style = o.style || 'normal';
  const disabled = !!o.disabled;
  const hovered = !disabled && uiHoverF({ x, y, w, h });
  const hit = { x, y, w, h };
  let bg = 'deep', fg = 'paper', bd = 'paper', bd2 = 'ink';
  if (style === 'primary') { bg = 'leaf'; fg = 'ink'; bd = 'ink'; bd2 = 'forest'; }
  else if (style === 'good') { bg = 'green'; fg = 'paper'; bd = 'ink'; bd2 = 'forest'; }
  else if (style === 'danger') { bg = 'maroon'; fg = 'paper'; bd = 'orange'; bd2 = 'ink'; }
  else if (style === 'amber') { bg = 'amber'; fg = 'ink'; bd = 'ink'; bd2 = 'brown'; }
  else if (style === 'dark') { bg = 'ink'; fg = 'cream'; bd = 'steel'; bd2 = 'ink'; }
  // Hover renkleri (animasyon bu iki durum arasında yumuşak geçer)
  let hbg = bg, hfg = fg, hbd = bd, hbd2 = bd2;
  if (style === 'primary') { hbg = 'leafL'; }
  else if (style === 'danger') { hbg = 'red'; hfg = 'paper'; hbd = 'paper'; }
  else if (style === 'amber') { hbg = 'cream'; }
  else if (style === 'dark') { hbg = 'deep'; hfg = 'amber'; hbd = 'amber'; }
  else { hbg = 'amber'; hfg = 'ink'; hbd = 'ink'; }
  if (disabled) { bg = 'slate'; fg = 'steel'; bd = 'steel'; bd2 = 'ink'; hbg = bg; hfg = fg; hbd = bd; hbd2 = bd2; }
  // Hafif geçiş: hover'da 2 px yukarı kalkar ve renk yumuşakça değişir;
  // basılıyken 3 px aşağı iner.
  const key = o.id || (label + '@' + x + ',' + y);
  const pressed = !disabled && !!o.id && UI.pressedId === o.id;
  const ah = disabled ? 0 : uiAnimTo(key + '|h', hovered ? 1 : 0, 18);
  const ap = disabled ? 0 : uiAnimTo(key + '|p', pressed ? 1 : 0, 34);
  const oy = Math.round(-2 * ah + 3 * ap);
  const yy = y + oy;
  const colBg = mixHex(bg, hbg, ah), colFg = mixHex(fg, hfg, ah), colBd = mixHex(bd, hbd, ah), colBd2 = mixHex(bd2, hbd2, ah);
  const b = 3;
  ctx.fillStyle = P(colBd); ctx.fillRect(x, yy, w, h);
  ctx.fillStyle = P(colBg); ctx.fillRect(x + b, yy + b, w - 2 * b, h - 2 * b);
  // üst iç ışık + sağ/alt iç gölge (ince piksel kabartma)
  ctx.fillStyle = P(bd === hbd ? colBd : (colBd === P('ink') ? colBg : colBd)); ctx.fillRect(x + b, yy + b, w - 2 * b, 1);
  ctx.fillStyle = P(colBd2);
  ctx.fillRect(x + b, yy + h - 2 * b, w - 2 * b, b);
  ctx.fillRect(x + w - 2 * b, yy + b, b, h - 2 * b);
  const scale = o.scale || 1;
  const ty = Math.round(yy + (h - 21 * scale) / 2) - 3 * scale;
  FONT.draw(ctx, label, Math.round(x + w / 2), ty, colFg, { align: 'center', scale });
  if (!disabled) uiAddHitF(x, y, w, h, o.id, o.data);
  return hit;
}

/** Küçük kare ikon butonu (ses, müzik, CRT, geri vb.). Koordinatlar ince piksel. */
function drawIconButton(ctx, o) {
  // o: {x,y,size,id,data,active,icon:'sound'|'music'|'crt'|'back'|'pause', title}
  const s = o.size || 45;
  const hovered = uiHoverF({ x: o.x, y: o.y, w: s, h: s });
  const key = o.id || ('icon@' + o.x + ',' + o.y);
  const pressed = !!o.id && UI.pressedId === o.id;
  const ah = uiAnimTo(key + '|h', hovered ? 1 : 0, 18);
  const ap = uiAnimTo(key + '|p', pressed ? 1 : 0, 34);
  const oy = Math.round(-1 * ah + 2 * ap);
  const bx = o.x, by = o.y + oy;
  const base = o.active ? 'leaf' : 'deep', hoverCol = o.active ? 'leafL' : 'amber';
  ctx.fillStyle = P(mixHex(base, hoverCol, ah));
  ctx.fillRect(bx, by, s, s);
  ctx.fillStyle = P('ink'); ctx.fillRect(bx + 3, by + 3, s - 6, s - 6);
  ctx.fillStyle = P(mixHex(o.active ? 'leaf' : 'deep', hovered ? 'ink' : (o.active ? 'leaf' : 'deep'), ah));
  ctx.fillRect(bx + 3, by + 3, s - 6, s - 6);
  // iç ışık
  ctx.fillStyle = P(mixHex(o.active ? 'leafL' : 'slate', hovered ? 'amber' : (o.active ? 'leafL' : 'slate'), ah));
  ctx.fillRect(bx + 3, by + 3, s - 6, 1); ctx.fillRect(bx + 3, by + 3, 1, s - 6);
  const col = ah > 0.5 ? 'ink' : 'paper';
  const cx = bx + Math.floor(s / 2), cy = by + Math.floor(s / 2);
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = P(c || col); ctx.fillRect(cx + dx, cy + dy, w, h); };
  if (o.icon === 'sound') {
    R(-12, -3, 6, 9); R(-6, -6, 3, 15); R(-3, -9, 3, 21); R(3, -9, 3, 6); R(6, -6, 3, 6); R(3, 6, 3, 6); R(6, 3, 3, 6); R(9, -3, 3, 9);
    if (!o.active) { ctx.fillStyle = P('red'); ctx.fillRect(cx - 12, cy + 12, 24, 3); ctx.fillRect(cx - 9, cy - 12, 18, 3); }
  } else if (o.icon === 'music') {
    R(-9, -9, 3, 21); R(-6, -12, 6, 3); R(0, -9, 3, 3); R(3, -6, 3, 3); R(6, -12, 3, 21);
    R(-12, 9, 6, 6); R(3, 6, 6, 6);
    if (!o.active) { ctx.fillStyle = P('red'); ctx.fillRect(cx - 12, cy + 12, 24, 3); }
  } else if (o.icon === 'crt') {
    R(-15, -12, 30, 24); ctx.fillStyle = P(hovered ? 'amber' : 'deep'); ctx.fillRect(cx - 9, cy - 6, 18, 12);
    ctx.fillStyle = P(col); ctx.fillRect(cx - 9, cy - 6, 18, 3); ctx.fillRect(cx - 9, cy, 18, 3); ctx.fillRect(cx - 6, cy + 12, 12, 3);
    ctx.fillRect(cx - 3, cy + 3, 6, 3);
  } else if (o.icon === 'undo') {
    R(-12, -6, 3, 15); R(-9, -3, 3, 15); R(-6, 0, 3, 15); R(-3, 3, 3, 15); R(0, 6, 3, 15);
    R(3, -12, 3, 6); R(6, -15, 12, 3); R(6, -12, 3, 24); R(9, -12, 6, 3);
  }
  uiAddHitF(o.x, o.y, s, s, o.id, o.data);
}

/** Sağ üstteki ses / müzik / CRT düğmeleri (menü ve diğer ekranlarda; ince piksel). */
function drawSettingButtons(ctx, y = 9, right = 1140) {
  const s = 45, gap = 9;
  const items = [
    { key: 'crt', icon: 'crt', x: right - s, active: State.settings.crt, id: 'setting.crt' },
    { key: 'music', icon: 'music', x: right - s * 2 - gap, active: State.settings.music, id: 'setting.music' },
    { key: 'sound', icon: 'sound', x: right - s * 3 - gap * 2, active: State.settings.sound, id: 'setting.sound' }
  ];
  for (const it of items) drawIconButton(ctx, { x: it.x, y, size: s, icon: it.icon, active: it.active, id: it.id });
}

/** Üst bilgi çubuğu (alt ekranlar): geri düğmesi + başlık + sağ içerik (ince piksel). */
function drawHeader(ctx, title, opts = {}) {
  ctx.fillStyle = P('ink'); ctx.fillRect(0, 0, FW, 57);
  ctx.fillStyle = P('slate'); ctx.fillRect(0, 57, FW, 3);
  ctx.fillStyle = P('deep'); ctx.fillRect(0, 60, FW, 1);
  if (opts.back !== false) {
    drawButton(ctx, { x: 12, y: 6, w: 138, h: 42, label: '◄ ' + STRINGS.back, style: 'normal', id: opts.backId || 'nav.back', scale: 1 });
    FONT.draw(ctx, title, 168, 18, 'amber');
  } else {
    FONT.draw(ctx, title, 24, 18, 'amber');
  }
  if (opts.right) FONT.draw(ctx, opts.right, FW - 18, 18, opts.rightColor || 'cream', { align: 'right' });
}

/* ------------------------------ Ekran geçişi ------------------------------ */
function goScreen(name, params = {}) {
  const prev = UI.screen;
  if (typeof ConsoleUI !== 'undefined' && ConsoleUI.open) ConsoleUI.close(false);
  if (prev === 'game' && name !== 'game') {
    if (Game.active) Game.abandon();
    AudioSys.motorStop();
  }
  UI.screen = name;
  UI.params = params || {};
  UI.hits = [];
  UI.modal = null;
  UI.hover.x = -1; UI.hover.y = -1;
  UI.pressedId = null;
  UI.transT = 1;                     // hafif ekran karartmasıyla geçiş
  UI.idleT = 0; UI.pausedIdle = 0;
  if (name === 'report') {
    UI.report = params.report || UI.report;
    UI.reportTimer = CONFIG.game.reportIdleSec;
  }
  if (name === 'garage') UI.garagePreview = State.profile.selected;
  if (name === 'about') UI.aboutPage = 0;
  if (name === 'game') UI.report = null;
  if (name === 'menu') State.saveNow();
}

/** Oyunu başlat (menü / rapor / garaj / duraklat). */
function startNewRun() {
  const id = State.profile.selected;
  if (!State.profile.unlocked.includes(id)) { State.selectVehicle('filiz'); }
  UI.screen = 'game';
  UI.hits = [];
  UI.modal = null;
  UI.pressedId = null;
  UI.transT = 1;
  UI.idleT = 0; UI.pausedIdle = 0;
  // Gerçek oyunda başlangıçta 3-2-1-BAŞLA geri sayımı oynar (test araçları
  // Game.startRun'ı doğrudan geri sayımsız çağırabilir).
  if (!Game.startRun(State.profile.selected, { countdown: true })) {
    // Fizik kütüphanesi yüklenemediyse kullanıcıyı bilgilendir.
    UI.screen = 'menu';
    UI.menuError = 'Fizik kütüphanesi yüklenemedi. Dosyayı yeniden indirin.';
    return;
  }
}

/* ---------------------- Tıklama eylemleri (ortak) ------------------------- */
function handleAction(id, data) {
  if (!id) return;
  uiActivity();
  switch (id) {
    case 'setting.sound': {
      State.setSetting('sound', !State.settings.sound);
      AudioSys.setSettings(State.settings);
      AudioSys.sfx('click');
      return;
    }
    case 'setting.music': {
      State.setSetting('music', !State.settings.music);
      AudioSys.setSettings(State.settings);
      AudioSys.sfx('click');
      return;
    }
    case 'setting.crt': {
      State.setSetting('crt', !State.settings.crt);
      applyCrtSetting();
      AudioSys.sfx('click');
      return;
    }
    case 'nav.back': {
      goScreen('menu');
      AudioSys.sfx('click');
      return;
    }
    case 'menu.start': AudioSys.unlock(); startNewRun(); return;
    case 'menu.garage': goScreen('garage'); AudioSys.sfx('click'); return;
    case 'menu.about': goScreen('about'); AudioSys.sfx('click'); return;
    case 'about.next': { const pages = buildAboutPages(); UI.aboutPage = Math.min(pages.length - 1, (UI.aboutPage || 0) + 1); AudioSys.sfx('click'); return; }
    case 'about.prev': UI.aboutPage = Math.max(0, (UI.aboutPage || 0) - 1); AudioSys.sfx('click'); return;
    case 'menu.reset': UI.modal = 'reset'; AudioSys.sfx('click'); return;
    case 'menu.terrain': UI.modal = 'terrain'; AudioSys.sfx('click'); return;
    case 'terrain.close': UI.modal = null; AudioSys.sfx('click'); return;
    case 'terrain.pick': if (State.selectTerrain(data)) { UI.modal = null; AudioSys.sfx('select'); } return;
    case 'reset.yes': State.resetAll(); AudioSys.setSettings(State.settings); applyCrtSetting(); UI.modal = null; UI.garageFlash = STRINGS.resetDone; UI.garageFlashT = 1.6; UI.garagePreview = State.profile.selected; AudioSys.sfx('buy'); return;
    case 'reset.no': UI.modal = null; AudioSys.sfx('click'); return;
    case 'garage.prev': garageStep(-1); return;
    case 'garage.next': garageStep(1); return;
    case 'garage.select': garageSelect(); return;
    case 'garage.unlock': garageUnlock(); return;
    case 'garage.upgrade': garageUpgrade(data); return;
    case 'report.again': AudioSys.unlock(); startNewRun(); return;
    case 'report.garage': goScreen('garage'); AudioSys.sfx('click'); return;
    case 'game.pause': if (Game.run && Game.run.phase === 'running') { Game.pause(); UI.pausedIdle = 0; AudioSys.sfx('click'); } return;
    case 'game.rescue': Game.rescue(); return;
    case 'pause.resume': Game.resume(); AudioSys.sfx('click'); return;
    case 'pause.restart': Game.abandon(); startNewRun(); return;
    case 'pause.garage': Game.abandon(); goScreen('garage'); AudioSys.sfx('click'); return;
    case 'pause.menu': Game.abandon(); goScreen('menu'); AudioSys.sfx('click'); return;
    default: break;
  }
}


/* ==================== 11_ui_screens.js ==================== */
/* ============================================================================
 * 11 — SCREENS: menü, garaj, rapor, duraklatma ekranlarının çizimi ve eylemleri.
 * Tüm çizim İNCE PİKSEL (1152×648 = 384×216 × renderScale 3) birimindedir.
 * Vuru alanları drawButton/drawIconButton içinde mantıksal birime çevrilir.
 * ========================================================================== */

function drawPanel(ctx, x, y, w, h, opts = {}) {
  const border = opts.border || 'paper', bg = opts.bg || 'ink';
  const b = 3;
  ctx.fillStyle = P(border); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = P(bg); ctx.fillRect(x + b, y + b, w - 2 * b, h - 2 * b);
  // iç üst ışık şeridi (hacim)
  ctx.fillStyle = P(border); ctx.globalAlpha = 0.25;
  ctx.fillRect(x + b, y + b, w - 2 * b, 3); ctx.globalAlpha = 1;
  if (opts.shadow !== false) {
    ctx.fillStyle = P('ink'); ctx.fillRect(x + w - 3, y + 9, 3, h - 9); ctx.fillRect(x + 9, y + h - 3, w - 9, 3);
  }
}

/* ------------------------- Araç önizleme (menü/garaj) --------------------- */
// Animasyon (v.anim): gövde yaylanır (bob), motor titrer (shake), tekerler döner (spin).
// Benzinli/dizel araçta egzozdan minik duman pufu çıkar; elektrikli araçta gövdenin
// çevresinde mavi şarj parıltısı dolaşır. Tüm iç ölçüler İNCE pikseldir; `scale`
// parametresi eski mantıksal ölçekle aynıdır (2 = iki kat büyük önizleme).
function drawVehiclePreview(ctx, id, cx, cy, scale, angle, tNow) {
  const st = State.statsFor(id), v = st.v;
  const PPM = PPM_F;
  const an = v.anim || { bob: 1, rate: 2.4, spin: 2.2 };
  const tt = tNow || 0;
  const bob = tt ? Math.round(Math.sin(tt * an.rate) * an.bob * RS) : 0;
  const shake = tt && an.shake ? Math.round(Math.sin(tt * 37) * an.shake * RS) : 0;
  ctx.save();
  ctx.translate(Math.round(cx) + shake, Math.round(cy) + bob);
  ctx.rotate(angle || 0);
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;
  const wheelR = v.wheelR * PPM;
  const wdefs = [
    { lx: -v.wheelBase * PPM / 2, ly: v.wheelDrop * PPM },
    { lx: v.wheelBase * PPM / 2, ly: v.wheelDrop * PPM }
  ];
  const spin = tt * (an.spin || 2.2);
  // Zemin gölgesi (tekerleklerin altında, ince piksel elips)
  {
    const gy = (v.wheelDrop + v.wheelR) * PPM + 3;
    const sw = Math.max(48, v.bodyW * PPM * 0.60);
    ctx.fillStyle = 'rgba(13,19,33,0.32)';
    for (let dx = -Math.round(sw); dx <= Math.round(sw); dx++) {
      const hh = Math.sqrt(Math.max(0, 1 - (dx / sw) * (dx / sw))) * 6.6;
      if (hh > 0.6) ctx.fillRect(dx, Math.round(gy - hh), 1, Math.max(1, Math.round(hh * 2)));
    }
  }
  // Resmi bütün araç ise (tekerlekler ve motosiklette sürücü resimde hazır)
  // süspansiyon, tekerlek ve sürücü ayrıca çizilmez; görünüm resimdeki gibi kalır.
  const fullArt = !!(IMAGE_SPRITE_DEFS[v.sprite] && IMAGE_SPRITE_DEFS[v.sprite].full);
  // süspansiyon çubukları (ince V yaylar) — yalnız eski çizim stilinde
  if (!fullArt) {
    for (const w of wdefs) {
      for (const sgn of [-1, 1]) {
        const mx = w.lx + sgn * v.suspension.spread * PPM / 2, my = -0.04 * PPM;
        ctx.fillStyle = P('ink');
        const n = 14;
        for (let i = 1; i <= n; i++) ctx.fillRect(Math.round(lerp(mx, w.lx, i / n)) - 1, Math.round(lerp(my, w.ly, i / n)) - 1, 3, 3);
        ctx.fillStyle = P('slate');
        for (let i = 2; i <= n; i += 2) ctx.fillRect(Math.round(lerp(mx, w.lx, i / n)) - 1, Math.round(lerp(my, w.ly, i / n)) - 1, 1, 1);
      }
    }
  }
  // Egzoz dumanı / şarj parıltısı (aracın arkasında)
  if (tt) {
    if (v.electric) {
      for (let i = 0; i < 5; i++) {
        const a = tt * 3 + i * 1.4;
        const px = Math.cos(a) * 48, py = -6 + Math.sin(a * 1.3) * 21;
        if (Math.sin(tt * 7 + i * 2) > 0.15) { ctx.fillStyle = P(i % 2 ? 'sky' : 'ice'); ctx.fillRect(Math.round(px), Math.round(py), 3, 3); }
      }
    } else {
      const ex = v.exhaustLocal || { x: -v.bodyW * 0.52, y: v.bodyH * 0.15 };
      const col = (id === 'filiz' || id === 'katir') ? 'slate' : 'amber';
      for (let i = 0; i < 3; i++) {
        const ph = ((tt * 1.5 + i * 0.33) % 1);
        if (ph > 0.15) {
          const s = ph < 0.45 ? 6 : 3;
          ctx.fillStyle = P(col);
          ctx.fillRect(Math.round(ex.x * PPM - 9 - ph * 27), Math.round(ex.y * PPM - ph * 27 - Math.sin(tt * 6 + i * 2) * 3.6), s, s);
          if (s === 6) { ctx.fillStyle = P('fog'); ctx.fillRect(Math.round(ex.x * PPM - 9 - ph * 27), Math.round(ex.y * PPM - ph * 27 - Math.sin(tt * 6 + i * 2) * 3.6), 2, 2); }
        }
      }
    }
  }
  if (!fullArt) for (const w of wdefs) drawWheel(ctx, wheelR, w.lx, w.ly, spin);
  // Resimli araçta tekerlekler gövdeden ayrı çizilir: gövde resminde tekerlek
  // yerleri şeffaftır; yuvarlak tekerlekler (lastik + jant) rest konumunda döner.
  const sdef = IMAGE_SPRITE_DEFS[v.sprite];
  const parts = fullArt && sdef && sdef.artWheel ? getVehicleParts(v.sprite, 1) : null;
  drawSpriteCentered(ctx, v.sprite, 0, 0, parts ? { scale: 1, canvas: parts.body } : { scale: 1 });
  const aw = fullArt && sdef && sdef.artWheel;
  if (aw && parts) {
    const SD = 3;                                   // resim yoğunluğu
    const btx = -Math.round(sdef.ox * SD), bty = -Math.round(sdef.oy * SD);
    for (const f of [false, true]) {
      const wp = parts.wheels[f ? 'front' : 'rear'];
      const cxw = btx + wp.cx, cyw = bty + wp.cy;
      drawArtWheel(ctx, wp, cxw, cyw, spin, 1);
      if (aw.cover) {
        const dir = f ? aw.cover.f : aw.cover.r, rF = aw.tireR;
        drawPixelLine(ctx, cxw, cyw, cxw + dir[0] * rF, cyw + dir[1] * rF, 'ink', 4);
        drawPixelLine(ctx, cxw, cyw, cxw + dir[0] * rF, cyw + dir[1] * rF, 'steel', 2);
        fillCirclePx(ctx, cxw, cyw, 2, 'ink'); fillCirclePx(ctx, cxw, cyw, 1, 'steel');
      }
    }
  }
  // Sürücü (önizlemede de kafası sallanır) — yalnız eski çizim stilinde
  if (!fullArt) drawDriver(ctx, id, tt, tt ? 0.8 : 0);
  ctx.restore();
}

/* ----------------------------- MENÜ ARKA PLANI ---------------------------- */
// Gün batımı gökyüzü (bordo → turuncu → krem), karlı dağ sırtları, rüzgâr
// türbinleri, kuşlar, çiçekli çayır. Oyun içi mavi gökyüzünden farklıdır.
// Statik katmanlar (gökyüzü, güneş, dağlar, tepeler, zemin, dekorlar) bir kez
// offscreen tuvale çizilir; her karede yalnız ışınlar, bulutlar, kuşlar ve
// türbin kanatları hareket eder.
const MENU_STATIC = { canvas: null, groundY: 136 * RS, turbines: [] };

function getMenuStaticBackdrop() {
  if (MENU_STATIC.canvas) return MENU_STATIC;
  const W = FW, H = FH, groundY = MENU_STATIC.groundY;
  const x = makeCanvas(W, H).getContext('2d');

  // 1) Gökyüzü: bordo → turuncu → sıcak ufuk (ince dither geçişli)
  x.fillStyle = P('maroon'); x.fillRect(0, 0, W, 38 * RS);
  x.fillStyle = P('orange'); x.fillRect(0, 58 * RS, W, 36 * RS);
  x.fillStyle = P('cream'); x.fillRect(0, 120 * RS, W, groundY - 120 * RS);
  ditherRect(x, 0, 38 * RS, W, 20 * RS, 'maroon', 'orange');
  ditherRect(x, 0, 94 * RS, W, 26 * RS, 'orange', 'cream');

  // 2) Güneş diskleri (katmanlı: amber → krem → kâğıt, hafif yukarı-sol ışık)
  const sunX = 304 * RS, sunY = 62 * RS;
  fillCirclePx(x, sunX, sunY, 21 * RS, 'amber');
  fillCirclePx(x, sunX - 3, sunY - 3, 17 * RS, 'cream');
  fillCirclePx(x, sunX - 6, sunY - 6, 12 * RS, 'paper');

  // 3) Uzak karlı dağlar (iki yüzlü: ışık/gölge, ince tarama)
  const farTops = [];
  for (let sx = 0; sx < W; sx += 6) {
    const m = sx / RS;
    const h = (20 + 36 * Math.pow(Math.abs(Math.sin(m * 0.012 + 0.6)), 1.5) + 7 * Math.abs(Math.sin(m * 0.05 + 1.9))) * RS
            + 7 * Math.abs(Math.sin(sx * 0.085 + 1.1)) + 3 * Math.sin(sx * 0.21);
    farTops.push({ sx, top: Math.round(groundY - 4 * RS - h) });
  }
  const snowLine = 84 * RS;
  for (let k = 0; k < farTops.length; k++) {
    const sx = farTops[k].sx, top = farTops[k].top;
    const down = k + 1 < farTops.length && farTops[k + 1].top > top;
    x.fillStyle = P(down ? 'slate' : 'steel');
    x.fillRect(sx, top, 6, groundY - top);
    if (down) {
      x.fillStyle = P('steel');
      for (let yy = top + 15; yy < Math.min(groundY, top + 90); yy += 6) x.fillRect(sx, yy, 6, 3);
    } else {
      x.fillStyle = P('fog');
      for (let yy = top + 15; yy < Math.min(groundY, top + 72); yy += 12) x.fillRect(sx + 3, yy, 3, 3);
    }
    if (top < snowLine) {
      const cap = Math.min(21, snowLine - top + 12);
      x.fillStyle = P(down ? 'fog' : 'paper');
      x.fillRect(sx, top, 6, cap);
      x.fillStyle = P(down ? 'steel' : 'fog');
      x.fillRect(sx, top, 3, Math.min(9, cap));
    }
  }

  // 4) Orta dağlar + rüzgâr türbini kuleleri
  const midTops = [];
  for (let sx = 0; sx < W; sx += 6) {
    const m = sx / RS;
    const h = (10 + 24 * Math.pow(Math.abs(Math.sin(m * 0.021 + 2.3)), 1.25) + 4 * Math.abs(Math.sin(m * 0.06 + 0.4))) * RS
            + 5 * Math.abs(Math.sin(sx * 0.11 + 2.8));
    midTops.push(Math.round(groundY - h));
  }
  for (let k = 0; k < midTops.length; k++) {
    x.fillStyle = P('teal'); x.fillRect(k * 6, midTops[k], 6, groundY - midTops[k]);
    x.fillStyle = P('sky'); x.fillRect(k * 6, midTops[k], 6, 3);
    x.fillStyle = P('blue'); x.fillRect(k * 6, midTops[k] + 3, 3, 6);
  }
  MENU_STATIC.turbines = [];
  for (const [txL, sc] of [[46, 1], [84, 0.8], [330, 0.9], [362, 1]]) {
    const tx = txL * RS;
    const baseY = midTops[Math.min(midTops.length - 1, tx >> 1)];
    const towerH = Math.round(26 * sc * RS);
    const hubY = baseY - towerH;
    x.fillStyle = P('paper'); x.fillRect(tx, hubY, 3, towerH);
    x.fillStyle = P('fog'); x.fillRect(tx + 3, hubY, 3, towerH); x.fillRect(tx - 3, baseY - 6, 9, 6);
    x.fillStyle = P('cream'); x.fillRect(tx, hubY, 6, 6);
    MENU_STATIC.turbines.push({ x: tx + 2, hubY, sc, a0: txL * 0.37 });
  }

  // 5) Yakın yeşil tepeler (ince dither gölgeli)
  for (let sx = 0; sx < W; sx += 6) {
    const m = sx / RS;
    const h = (4 + 15 * Math.pow(Math.abs(Math.sin(m * 0.034 + 1.2)), 1.2)) * RS + 4 * Math.abs(Math.sin(sx * 0.13));
    const top = Math.round(groundY - h);
    x.fillStyle = P('forest'); x.fillRect(sx, top, 6, groundY - top);
    x.fillStyle = P('green'); x.fillRect(sx, top, 6, 3);
    x.fillStyle = P('leaf'); x.fillRect(sx + 3, top, 3, 1);
    x.fillStyle = P('deep');
    for (let yy = top + 21; yy < groundY - 6; yy += 12) x.fillRect(sx + (((yy / 12) | 0) & 1 ? 0 : 3), yy, 3, 3);
  }

  // 6) Çayır zemin + ince doku
  x.fillStyle = P('brown'); x.fillRect(0, groundY, W, H - groundY);
  x.fillStyle = P('leaf'); x.fillRect(0, groundY, W, 6);
  x.fillStyle = P('green'); x.fillRect(0, groundY + 6, W, 9);
  x.fillStyle = P('forest'); x.fillRect(0, groundY + 15, W, 3);
  x.fillStyle = P('leafL'); x.fillRect(0, groundY, W, 2);
  for (let px = 0; px < W; px += 6) {
    const h = hash01(px >> 3, 7, 11);
    if (h < 0.22) { x.fillStyle = P('brownD'); x.fillRect(px, groundY + 27 + Math.floor(h * 120), 6, 3); }
    else if (h > 0.80) { x.fillStyle = P('tan'); x.fillRect(px, groundY + 24 + Math.floor((h - 0.8) * 180), 3, 3); }
    else if (h > 0.70) { x.fillStyle = P('forest'); x.fillRect(px + 3, groundY + 9 + Math.floor((h - 0.7) * 40), 3, 3); }
  }
  // Çim tutamları (ufukta, ince)
  for (let px = 0; px < W; px += 9) {
    const h = hash01(px, 21, 5);
    if (h < 0.45) { x.fillStyle = P(h < 0.2 ? 'leafL' : 'leaf'); x.fillRect(px, groundY - (h < 0.2 ? 9 : 6), 3, (h < 0.2 ? 9 : 6)); }
  }

  // 7) Çiçekler + dekorlar (aracın arkasında)
  for (const [fxL, col] of [[20, 'amber'], [72, 'paper'], [96, 'red'], [300, 'amber'], [326, 'paper'], [369, 'red'], [140, 'paper'], [262, 'amber']]) {
    const fx = fxL * RS;
    x.fillStyle = P('green'); x.fillRect(fx, groundY - 9, 3, 9);
    x.fillStyle = P('leaf'); x.fillRect(fx - 6, groundY - 3, 6, 3); x.fillRect(fx + 3, groundY - 6, 6, 3);
    x.fillStyle = P(col); x.fillRect(fx - 6, groundY - 15, 15, 6);
    x.fillStyle = P('cream'); x.fillRect(fx - 3, groundY - 15, 6, 3); x.fillRect(fx, groundY - 18, 3, 9);
  }
  drawDeco(x, { type: 'tree', v: 0.45 }, 34 * RS, groundY + 3);
  drawDeco(x, { type: 'bush', v: 0.45 }, 76 * RS, groundY + 6);
  drawDeco(x, { type: 'pine', v: 0.6 }, 108 * RS, groundY + 3);
  drawDeco(x, { type: 'tree', v: 0.7 }, 344 * RS, groundY + 3);
  drawDeco(x, { type: 'bush', v: 0.4 }, 374 * RS, groundY + 6);

  MENU_STATIC.canvas = x.canvas;
  return MENU_STATIC;
}

function renderMenuBackdrop(ctx, tNow, groundY) {
  const W = FW, st = getMenuStaticBackdrop();
  ctx.drawImage(st.canvas, 0, 0);

  // Dönen ışınlar (ince, iki tonlu)
  const sunX = 304 * RS, sunY = 62 * RS;
  for (let i = 0; i < 12; i++) {
    const a = tNow * 0.25 + i * TAU / 12;
    const r0 = 25 * RS, r1 = (i % 2 === 0) ? 33 * RS : 29 * RS;
    drawPixelLine(ctx, sunX + Math.cos(a) * r0, sunY + Math.sin(a) * r0, sunX + Math.cos(a) * r1, sunY + Math.sin(a) * r1, i % 2 ? 'amber' : 'cream', 3);
  }

  // Süzülen bulutlar
  for (let i = 0; i < 5; i++) {
    const cw = getCloudCanvas(i % 2, 'paper', 'fog');
    const px = Math.round(mod(i * 103 * RS + 26 * RS + tNow * (3 + i * 0.5) * RS, W + 192) - 96);
    const py = (24 + ((i * 19 + 7) % 44)) * RS;
    ctx.drawImage(cw, px, py);
  }

  // Kuşlar (solda, başlığın uzağında)
  ctx.fillStyle = P('ink');
  for (let i = 0; i < 2; i++) {
    const bx = Math.round(mod(58 * RS + i * 24 * RS + tNow * (6 + i * 2) * RS, 128 * RS));
    const by = 42 * RS + i * 24 + Math.round(Math.sin(tNow * 1.3 + i * 2) * 6);
    const flap = Math.sin(tNow * 7 + i * 2) > 0;
    ctx.fillRect(bx, by, 6, 3);
    ctx.fillRect(bx - 6, by - 3, 6, 3); ctx.fillRect(bx + 6, by - 3, 6, 3);
    if (flap) { ctx.fillRect(bx - 9, by - 6, 3, 3); ctx.fillRect(bx + 12, by - 6, 3, 3); }
    else { ctx.fillRect(bx - 9, by, 3, 3); ctx.fillRect(bx + 12, by, 3, 3); }
  }

  // Rüzgâr türbini kanatları
  for (const tb of st.turbines) {
    const a0 = tNow * (1.1 + (tb.sc * 0.1)) + tb.a0;
    for (let b = 0; b < 3; b++) {
      const a = a0 + b * TAU / 3;
      drawPixelLine(ctx, tb.x, tb.hubY, tb.x + Math.cos(a) * 10 * tb.sc * RS, tb.hubY + Math.sin(a) * 10 * tb.sc * RS, 'paper', 3);
      drawPixelLine(ctx, tb.x, tb.hubY, tb.x + Math.cos(a) * 10 * tb.sc * RS - 3, tb.hubY + Math.sin(a) * 10 * tb.sc * RS - 3, 'fog', 1);
    }
    ctx.fillStyle = P('amber'); ctx.fillRect(tb.x - 3, tb.hubY - 3, 6, 6);
  }
}

/* ---------------------------------- MENÜ ---------------------------------- */
function renderMenu(ctx, tNow) {
  const W = FW, H = FH, S = STRINGS;
  const prof = State.profile;
  const st = State.statsFor(prof.selected);
  const groundY = MENU_STATIC.groundY;

  renderMenuBackdrop(ctx, tNow, groundY);

  // Havada süzülen yapraklar
  for (let i = 0; i < 5; i++) {
    const lx = ((i * 83 * RS + tNow * (9 + i * 3) * RS) % (W + 72)) - 36;
    const ly = 192 + i * 18 + Math.sin(tNow * 1.7 + i) * 9;
    drawSprite(ctx, 'leaf', Math.round(lx), Math.round(ly));
  }

  // Seçili araç (animasyonlu; tekerlekleri çayırın üstünde durur)
  drawVehiclePreview(ctx, prof.selected, 576, groundY - RS - (st.v.wheelDrop + st.v.wheelR) * CONFIG.PPM * RS * 2, 2, 0, tNow);

  // Başlık
  // 16 satırlı hücre (2×2 px): başlık 3× = 96 px hücre; alt uzantılar (Ş, ç) altyazıya değmesin.
  FONT.drawBold(ctx, S.gameTitle1, 576, 18, 'leafL', { scale: 3, align: 'center', shadow: 'forest' });
  FONT.drawBold(ctx, S.gameTitle2, 576, 84, 'cream', { scale: 3, align: 'center', shadow: 'maroon' });
  FONT.draw(ctx, S.gameSubtitle, 576, 174, 'ice', { align: 'center', shadow: 'ink' });

  // Sol üst: yaprak cüzdanı; yanında: rekor
  const walletTxt = fmtInt(prof.leaves);
  const ww = FONT.width(walletTxt) + 78;
  drawPanel(ctx, 18, 15, ww, 42, { border: 'amber', bg: 'ink', shadow: false });
  drawSprite(ctx, 'leaf', 36, 24);
  FONT.draw(ctx, walletTxt, 66, 24, 'leafL');
  const bestTxt = prof.bestDistance > 0 ? S.menuBest + ': ' + fmt(prof.bestDistance, prof.bestDistance < 100 ? 1 : 0) + ' m' : S.menuRecordNone;
  const bw = FONT.width(bestTxt) + 36;
  drawPanel(ctx, 18 + ww + 12, 15, bw, 42, { border: 'paper', bg: 'ink', shadow: false });
  FONT.draw(ctx, bestTxt, 18 + ww + 30, 24, 'cream');

  // Araç adı levhası (çayırın üstünde, aracın altında)
  const nameTxt = trUpper(st.v.name + ' · ' + st.v.kind);
  const nw = FONT.width(nameTxt) + 48;
  drawPanel(ctx, 576 - nw / 2, 423, nw, 42, { border: 'paper', bg: 'ink', shadow: false });
  FONT.draw(ctx, nameTxt, 576, 435, 'cream', { align: 'center' });

  // BAŞLA'nın solunda: HAKKINDA düğmesi
  drawButton(ctx, { x: 24, y: 480, w: 276, h: 84, label: '? ' + S.menuAbout, id: 'menu.about', style: 'normal' });
  // BAŞLA: orta-alt, büyük düğme
  drawButton(ctx, { x: 312, y: 480, w: 528, h: 84, label: '► ' + S.menuStart, id: 'menu.start', style: 'primary', scale: 2 });
  // BAŞLA'nın sağında: arazi seçici (seçilen arazi sürüş boyunca sabit kalır)
  const terrName = trUpper((CONFIG.terrains[prof.terrain] || CONFIG.terrains.grass).name);
  drawButton(ctx, { x: 852, y: 480, w: 279, h: 84, label: S.menuTerrain + ': ' + terrName, id: 'menu.terrain', style: 'amber' });

  // Alt sıra: GARAJ · SIFIRLA
  drawButton(ctx, { x: 24, y: 597, w: 390, h: 42, label: S.menuGarage, id: 'menu.garage', style: 'normal' });
  drawButton(ctx, { x: 738, y: 597, w: 390, h: 42, label: S.menuReset, id: 'menu.reset', style: 'danger' });

  drawSettingButtons(ctx, 9, 1140);

  // Ses ipucu: AudioContext henüz çalışmıyorsa ya da iki ses ayarı da kapalıysa göster.
  const audioOff = !State.settings.sound && !State.settings.music;
  const audioLocked = !AudioSys.ctx || AudioSys.ctx.state !== 'running';
  if (audioOff || audioLocked) {
    const hint = audioOff ? S.menuSoundOff : S.menuSoundHint;
    const hw = FONT.width(hint);
    ctx.fillStyle = P('ink'); ctx.fillRect(576 - hw / 2 - 18, 564, hw + 36, 30);
    FONT.draw(ctx, hint, 576, 570, audioOff || (Math.floor(tNow * 2) % 2) ? 'amber' : 'cream', { align: 'center' });
  }

  if (UI.menuError) {
    ctx.fillStyle = P('maroon'); ctx.fillRect(264, 573, 624, 42);
    FONT.draw(ctx, UI.menuError, 576, 582, 'paper', { align: 'center' });
  }

  // Arazi seçimi
  if (UI.modal === 'terrain') {
    ctx.fillStyle = P('ink'); ctx.globalAlpha = 0.82; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    uiAddHit(0, 0, SCREEN_W, SCREEN_H, null);
    drawPanel(ctx, 198, 126, 756, 396, { border: 'amber' });
    FONT.drawBold(ctx, S.terrainTitle, 576, 142, 'amber', { align: 'center' });
    // Araziler sırayla açılır: her satırda arazi adı, yıldızlar (250/500 m) ve
    // bayrak (750 m) durumu görünür. Kilitli araziler seçilemez.
    CONFIG.terrainOrder.forEach((key, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const unlocked = State.isTerrainUnlocked(key);
      const sel = prof.terrain === key;
      const stars = prof.terrainStars[key] || 0;
      const marks = unlocked ? ((stars >= 1 ? '★' : '·') + (stars >= 2 ? '★' : '·') + ' ' + (prof.terrainFlags[key] ? '✓' : '·')) : S.terrainLocked;
      drawButton(ctx, {
        x: 234 + col * 360, y: 190 + row * 52, w: 336, h: 44,
        label: trUpper(CONFIG.terrains[key].name) + '  ' + marks,
        id: unlocked ? 'terrain.pick' : null, data: key, style: sel ? 'primary' : 'normal', disabled: !unlocked
      });
    });
    FONT.draw(ctx, S.terrainLegend, 576, 404, 'fog', { align: 'center' });
    drawButton(ctx, { x: 435, y: 448, w: 282, h: 48, label: S.cancel, id: 'terrain.close', style: 'normal' });
  }

  // Sıfırlama onayı
  if (UI.modal === 'reset') {
    ctx.fillStyle = P('ink'); ctx.globalAlpha = 0.82; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    drawPanel(ctx, 210, 198, 732, 276, { border: 'amber' });
    FONT.drawBold(ctx, S.resetTitle, 576, 222, 'amber', { align: 'center' });
    FONT.draw(ctx, S.resetBody1, 576, 270, 'paper', { align: 'center' });
    FONT.draw(ctx, S.resetBody2, 576, 303, 'paper', { align: 'center' });
    drawButton(ctx, { x: 252, y: 378, w: 312, h: 54, label: S.resetYes, id: 'reset.yes', style: 'danger' });
    drawButton(ctx, { x: 588, y: 378, w: 312, h: 54, label: S.resetNo, id: 'reset.no', style: 'normal' });
  }
}

/* ---------------------------------- GARAJ --------------------------------- */
function garagePreviewId() {
  const p = State.profile;
  if (UI.garagePreview && CONFIG.vehicles[UI.garagePreview]) return UI.garagePreview;
  return p.selected;
}
function garageStep(dir) {
  const order = CONFIG.vehicleOrder;
  const cur = garagePreviewId();
  const i = order.indexOf(cur);
  const n = (i + dir + order.length) % order.length;
  UI.garagePreview = order[n];
  AudioSys.sfx('click');
}
function garageSelect() {
  const id = garagePreviewId();
  if (State.selectVehicle(id)) { UI.garageFlash = 'Seçildi'; UI.garageFlashT = 1.4; AudioSys.sfx('select'); }
  else { UI.garageFlash = STRINGS.garageLocked; UI.garageFlashT = 1.4; AudioSys.sfx('error'); }
}
function garageUnlock() {
  const id = garagePreviewId(), v = CONFIG.vehicles[id];
  if (!v) return;
  if (State.profile.unlocked.includes(id)) { garageSelect(); return; }
  if (State.unlockVehicle(id)) {
    UI.garageFlash = STRINGS.garageUnlocked + ' ' + v.name; UI.garageFlashT = 1.6;
    AudioSys.sfx('buy'); AudioSys.sfx('select');
  } else {
    UI.garageFlash = STRINGS.garageNotEnough; UI.garageFlashT = 1.6;
    AudioSys.sfx('error');
  }
}
function garageUpgrade(key) {
  const id = garagePreviewId();
  const p = State.profile;
  if (!p.unlocked.includes(id)) { AudioSys.sfx('error'); return; }
  if (State.buyUpgrade(id, key)) {
    UI.garageFlash = STRINGS.garageBought; UI.garageFlashT = 1.2;
    AudioSys.sfx('buy');
  } else {
    UI.garageFlash = STRINGS.garageNotEnough; UI.garageFlashT = 1.4;
    AudioSys.sfx('error');
  }
}

/** Yükseltme satırındaki iki etki metni (sayısal değer + yüzde). */
function upgradeLines(id, key) {
  const v = CONFIG.vehicles[id], c = CONFIG.upgrades[key];
  const st = State.statsFor(id);
  const lv = st.up[key] || 0, max = c.maxLevel, nx = lv < max ? lv + 1 : lv, isMax = lv >= max;
  const pc = (x) => fmt(x * 100, 0);
  // Not: l1 düğmenin yanında (≤22 karakter), l2 düğmenin altında (≤31 karakter) kalmalı.
  switch (key) {
    case 'motor': {
      const t0 = v.maxTorque * (1 + lv * c.torquePerLevel), t1 = v.maxTorque * (1 + nx * c.torquePerLevel);
      return {
        l1: isMax ? ('Tork ' + fmt(t0, 1) + ' N·m') : ('Tork ' + fmt(t0, 1) + '→' + fmt(t1, 1) + ' N·m'),
        l2: 'Güç+%' + pc(nx * c.torquePerLevel) + ' · Hız+%' + pc(nx * c.speedPerLevel) + ' · Emisyon+%' + pc(nx * c.emissionTradePerLevel)
      };
    }
    case 'susp': {
      const s0 = v.suspension.stiffness * (1 + lv * c.stiffnessPerLevel), s1 = v.suspension.stiffness * (1 + nx * c.stiffnessPerLevel);
      const d0 = v.suspension.damping * (1 + lv * c.dampingPerLevel), d1 = v.suspension.damping * (1 + nx * c.dampingPerLevel);
      return {
        l1: isMax ? ('Yay ' + fmt(s0, 2) + ' (%+' + pc(lv * c.stiffnessPerLevel) + ') · MAX') : ('Yay ' + fmt(s0, 2) + '→' + fmt(s1, 2) + ' (%+' + pc(nx * c.stiffnessPerLevel) + ')'),
        l2: isMax ? ('Sönüm ' + fmt(d0, 3) + ' (%+' + pc(lv * c.dampingPerLevel) + ') · MAX') : ('Sönüm ' + fmt(d0, 3) + '→' + fmt(d1, 3) + ' (%+' + pc(nx * c.dampingPerLevel) + ')')
      };
    }
    case 'tire': {
      const g0 = st.grip, g1 = v.gripBase * (1 + nx * c.gripPerLevel);
      return {
        l1: isMax ? ('Tutuş ×' + fmt(g0, 2) + ' (%+' + pc(lv * c.gripPerLevel) + ') · MAX') : ('Tutuş ×' + fmt(g0, 2) + '→×' + fmt(g1, 2) + ' (%+' + pc(nx * c.gripPerLevel) + ')'),
        l2: 'Kum/çamur/buzda az patinaj'
      };
    }
    case State.FRONT: {
      const f0 = lv * c.frontSharePerLevel, f1 = nx * c.frontSharePerLevel;
      return {
        l1: isMax ? ('Ön çeker payı %' + pc(f0)) : ('Ön çeker payı %' + pc(f0) + '→%' + pc(f1)),
        l2: 'Çamur ve yokuşta kararlılık'
      };
    }
    case 'yesil': {
      return {
        l1: isMax ? ('Yakıt −%' + pc(lv * c.fuelCutPerLevel) + ' · MAX') : ('Yakıt −%' + pc(lv * c.fuelCutPerLevel) + '→−%' + pc(nx * c.fuelCutPerLevel)),
        l2: isMax ? ('Emisyon −%' + pc(lv * c.emissionCutPerLevel) + ' · yeşil paket MAX') : ('Emisyon −%' + pc(lv * c.emissionCutPerLevel) + '→−%' + pc(nx * c.emissionCutPerLevel) + ' yeşil paket')
      };
    }
    default: return { l1: '', l2: '' };
  }
}

function renderGarage(ctx, tNow) {
  const S = STRINGS, C = CONFIG;
  const p = State.profile;
  const id = garagePreviewId();
  const st = State.statsFor(id), v = st.v;
  const unlocked = p.unlocked.includes(id);
  const selected = p.selected === id;

  drawHeader(ctx, S.garageTitle, { backId: 'nav.back' });
  const walletTxt = S.menuWallet.toUpperCase() + ': ' + fmtInt(p.leaves);
  FONT.draw(ctx, walletTxt, 1131, 18, 'leafL', { align: 'right' });
  drawSprite(ctx, 'leaf', 1131 - FONT.width(walletTxt) - 30, 21);

  /* ---- Sol: araç vitrini + bilgi ---- */
  // Vitrin kutusu (önce çerçeve, sonra iç sahne; araç en üstte)
  drawPanel(ctx, 24, 75, 516, 222, { shadow: false });
  ctx.fillStyle = P('sky'); ctx.fillRect(27, 78, 510, 216);
  ctx.fillStyle = P('ice'); ctx.fillRect(27, 78, 510, 78);
  ctx.fillStyle = P('deep'); ctx.fillRect(27, 156, 510, 138);
  // ufukta yumuşak geçiş (ince dither) + yıldız/pırıltı
  ditherRect(ctx, 27, 147, 510, 9, 'ice', 'deep');
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = P(i % 2 === 0 ? 'cream' : 'fog');
    ctx.fillRect(45 + i * 30, 93 + (i * 13) % 45, i % 3 === 0 ? 3 : 1, i % 3 === 0 ? 3 : 1);
  }
  // zemin: tekerlekler bu çizginin üstünde durur
  ctx.fillStyle = P('leaf'); ctx.fillRect(27, 282, 510, 6);
  ctx.fillStyle = P('leafL'); ctx.fillRect(27, 282, 510, 2);
  ctx.fillStyle = P('green'); ctx.fillRect(27, 288, 510, 6);
  ctx.fillStyle = P('ink'); ctx.fillRect(27, 294, 510, 3);
  // zeminde araç gölgesi (ince elips)
  ctx.fillStyle = 'rgba(13,19,33,0.30)';
  for (let dx = -110; dx <= 110; dx++) {
    const hh = Math.sqrt(Math.max(0, 1 - (dx / 110) * (dx / 110))) * 7;
    if (hh > 0.6) ctx.fillRect(276 + dx, Math.round(288 - hh), 1, Math.max(1, Math.round(hh * 2)));
  }
  const cyShow = 282 - (v.wheelDrop + v.wheelR) * CONFIG.PPM * RS * 2;
  drawVehiclePreview(ctx, id, 276, cyShow, 2, 0, tNow);
  // tür rozeti (üst çubukta, başlığın yanında) + sıra
  const badgeKey = v.badge || 'amber';
  const tag = v.kind.toUpperCase();
  const bw = FONT.width(tag) + 24;
  ctx.fillStyle = P('ink'); ctx.fillRect(264, 9, bw + 6, 39);
  ctx.fillStyle = P(badgeKey); ctx.fillRect(267, 12, bw, 33);
  ctx.fillStyle = P('paper'); ctx.fillRect(267, 12, bw, 3);
  FONT.draw(ctx, tag, 279, 18, 'ink');
  FONT.draw(ctx, (C.vehicleOrder.indexOf(id) + 1) + '/' + C.vehicleOrder.length, 528, 93, 'paper', { align: 'right', shadow: 'ink' });
  // İsim + seçim okları
  FONT.drawBold(ctx, v.name.toUpperCase(), 27, 309, unlocked ? 'amber' : 'fog');
  drawButton(ctx, { x: 414, y: 303, w: 57, h: 42, label: '◄', id: 'garage.prev', style: 'normal' });
  drawButton(ctx, { x: 483, y: 303, w: 57, h: 42, label: '►', id: 'garage.next', style: 'normal' });
  // Tür / eylem düğmesi
  FONT.draw(ctx, v.kind, 27, 357, 'fog');
  if (!unlocked) {
    const enough = p.leaves >= v.unlockCost;
    drawButton(ctx, { x: 288, y: 345, w: 252, h: 45, label: enough ? (S.garageUnlock + ' · ' + fmtInt(v.unlockCost)) : S.garageLocked + ' ' + fmtInt(v.unlockCost), id: 'garage.unlock', style: enough ? 'good' : 'normal', disabled: !enough, scale: 1 });
  } else if (selected) {
    drawButton(ctx, { x: 288, y: 345, w: 252, h: 45, label: S.garageSelected + ' ✓', disabled: true });
  } else {
    drawButton(ctx, { x: 288, y: 345, w: 252, h: 45, label: S.garageSelect, id: 'garage.select', style: 'primary' });
  }
  // Açıklama (en fazla 3 satır)
  let dl = wrapPx(v.desc, 498);
  if (dl.length > 3) { dl = dl.slice(0, 3); dl[2] = dl[2].slice(0, Math.max(0, dl[2].length - 1)) + '…'; }
  dl.forEach((line, i) => FONT.draw(ctx, line, 27, 402 + i * 27, 'paper'));

  // İstatistik çubukları
  const statRows = [
    { label: S.garageTorque, val: fmt(st.torque, 1) + ' N·m', ratio: st.torque / (v.maxTorque * 1.7), color: 'amber' },
    { label: S.garageSpeed, val: fmt(st.topSpeed, 1) + ' m/s', ratio: st.topSpeed / 12.5, color: 'sky' },
    { label: S.garageGrip, val: '×' + fmt(st.grip, 2), ratio: st.grip / 1.6, color: 'leaf' },
    { label: S.garageEmission, val: fmt(st.emissionFactor, 3) + ' kg/EB', ratio: st.emissionFactor / 0.06, color: 'orange' }
  ];
  statRows.forEach((r, i) => {
    const y = 495 + i * 30;
    FONT.draw(ctx, r.label, 27, y, 'fog');
    FONT.draw(ctx, r.val, 363, y, 'paper', { align: 'right' });
    drawBarBlocks(ctx, 372, y + 3, 162, 24, r.ratio, r.color, r.color === 'orange', false);
  });

  /* ---- Sağ: yükseltmeler ---- */
  drawPanel(ctx, 552, 69, 588, 555);
  FONT.drawBold(ctx, S.garageUpgrades, 567, 81, 'amber');
  if (UI.garageFlashT > 0 && UI.garageFlash) {
    FONT.draw(ctx, UI.garageFlash, 1128, 81, UI.garageFlash === S.garageBought || UI.garageFlash === S.garageUnlocked + ' ' + v.name || UI.garageFlash === 'Seçildi' ? 'leafL' : 'orange', { align: 'right' });
  }
  State.UPG_KEYS.forEach((key, idx) => {
    const c = C.upgrades[key];
    const y0 = 120 + idx * 96;
    ctx.fillStyle = P(idx % 2 === 0 ? 'deep' : 'ink'); ctx.fillRect(564, y0, 564, 90);
    ctx.fillStyle = P(idx % 2 === 0 ? 'slate' : 'deep'); ctx.fillRect(564, y0, 564, 3);
    ctx.fillStyle = P('slate'); ctx.fillRect(564, y0 + 90, 564, 3);
    FONT.draw(ctx, c.name, 573, y0 + 1, 'cream');
    // seviye pips (ince çerçeveli kutular)
    for (let k = 0; k < c.maxLevel; k++) {
      const px = 849 + k * 21, py = y0 + 12;
      const on = k < (st.up[key] || 0);
      ctx.fillStyle = P(on ? 'leaf' : 'slate'); ctx.fillRect(px, py, 15, 15);
      ctx.fillStyle = P(on ? 'leafL' : 'deep'); ctx.fillRect(px + 3, py + 3, 9, 9);
      if (on) { ctx.fillStyle = P('paper'); ctx.fillRect(px + 3, py + 3, 9, 2); }
    }
    const lines = upgradeLines(id, key);
    FONT.draw(ctx, lines.l1, 573, y0 + 29, 'paper');
    FONT.draw(ctx, lines.l2, 573, y0 + 57, key === 'yesil' ? 'leafL' : key === 'motor' ? 'orange' : 'fog');
    const cost = State.upgradeCost(key, st.up[key] || 0);
    const can = unlocked && cost !== null && p.leaves >= cost;
    drawButton(ctx, {
      x: 1010, y: y0 + 6, w: 118, h: 39,
      label: cost === null ? S.garageMax : '+' + fmtInt(cost),
      id: 'garage.upgrade', data: key, style: can ? 'amber' : 'normal', disabled: !can
    });
  });
}

/* -------------------------------- HAKKINDA -------------------------------- */
/* Uzun Hakkında metni, ekrana sığacak sayfalara bölünür (başlıklar ve satırlar
 * piksel yüksekliğine göre ölçülür). Sayfalar bir kez hesaplanır. */
const ABOUT_PAGES = { pages: null };
function buildAboutPages() {
  if (ABOUT_PAGES.pages) return ABOUT_PAGES.pages;
  const S = STRINGS;
  const blocks = [];
  blocks.push({ t: 'h', s: S.aboutPurposeTitle });
  blocks.push({ t: 'p', s: S.aboutPurpose });
  blocks.push({ t: 'h', s: S.aboutLearnTitle });
  for (const b of S.aboutLearn) blocks.push({ t: 'b', s: b });
  blocks.push({ t: 'h', s: S.aboutControlsTitle });
  blocks.push({ t: 'p', s: S.aboutControls });
  blocks.push({ t: 'h', s: S.aboutProjectTitle });
  blocks.push({ t: 'p', s: S.aboutProject });
  const maxW = 1044, xText = 48, top = 90, bottom = 566, lineH = 27, headH = 40, gapP = 12;
  const pages = [];
  let lines = [], y = top;
  const newPage = () => { if (lines.length) pages.push(lines); lines = []; y = top; };
  for (const b of blocks) {
    if (b.t === 'h') {
      if (y + headH + lineH > bottom) newPage();
      lines.push({ kind: 'h', text: b.s, x: xText, y });
      y += headH;
    } else {
      const wrapped = wrapPx(b.s, b.t === 'b' ? maxW - 40 : maxW);
      for (let li = 0; li < wrapped.length; li++) {
        if (y + lineH > bottom) newPage();
        lines.push({ kind: b.t, text: wrapped[li], x: b.t === 'b' ? xText + 36 : xText, y, first: li === 0 });
        y += lineH;
      }
      y += gapP;
    }
  }
  newPage();
  ABOUT_PAGES.pages = pages;
  return pages;
}

function renderAbout(ctx, tNow) {
  const S = STRINGS;
  const pages = buildAboutPages();
  const idx = clamp(UI.aboutPage || 0, 0, pages.length - 1);
  drawHeader(ctx, S.aboutTitle, {
    backId: 'nav.back',
    right: S.aboutPage.replace('{a}', fmt(idx + 1, 0)).replace('{b}', fmt(pages.length, 0))
  });
  drawPanel(ctx, 24, 70, 1104, 512, { border: 'slate', shadow: false });
  for (const ln of pages[idx]) {
    if (ln.kind === 'h') FONT.drawBold(ctx, ln.text, ln.x, ln.y, 'amber');
    else if (ln.kind === 'b') {
      if (ln.first) FONT.draw(ctx, '●', 56, ln.y, 'leaf');
      FONT.draw(ctx, ln.text, ln.x, ln.y, 'paper');
    } else FONT.draw(ctx, ln.text, ln.x, ln.y, 'paper');
  }
  // Sayfa noktaları
  const dotY = 622;
  for (let i = 0; i < pages.length; i++) {
    ctx.fillStyle = P(i === idx ? 'amber' : 'slate');
    ctx.fillRect(Math.round(576 - (pages.length * 22 - 8) / 2 + i * 22), dotY - 7, 14, 14);
  }
  if (idx > 0) drawButton(ctx, { x: 24, y: 596, w: 230, h: 42, label: S.aboutPrev, id: 'about.prev', style: 'normal' });
  if (idx < pages.length - 1) drawButton(ctx, { x: 898, y: 596, w: 230, h: 42, label: S.aboutNext, id: 'about.next', style: 'primary' });
  else drawButton(ctx, { x: 898, y: 596, w: 230, h: 42, label: S.back, id: 'nav.back', style: 'normal' });
}

/* ---------------------------------- RAPOR --------------------------------- */
function renderReport(ctx, tNow) {
  const S = STRINGS, r = UI.report;
  if (!r) { FONT.draw(ctx, 'Rapor bulunamadı.', 576, 300, 'paper', { align: 'center' }); return; }
  const reasonTxt = S.reportReasons[r.reason] || '';
  drawHeader(ctx, S.reportTitle, { back: false, right: reasonTxt, rightColor: r.reason === 'finish' ? 'leafL' : r.reason === 'carbon' ? 'orange' : 'cream' });

  // Büyük mesafe + araç
  const distTxt = fmt(r.distanceM, r.distanceM < 100 ? 1 : 0) + ' m';
  FONT.draw(ctx, distTxt, 30, 69, r.reason === 'finish' ? 'leafL' : 'paper', { scale: 2, shadow: 'deep' });
  const bigW = FONT.width(distTxt, 2);
  FONT.draw(ctx, r.vehicleName + ' · ' + r.vehicleKind, 30 + bigW + 36, 81, 'cream');
  if (r.newRecord) {
    ctx.fillStyle = P('amber'); ctx.fillRect(408, 117, 222, 36);
    ctx.fillStyle = P('cream'); ctx.fillRect(408, 117, 222, 3);
    FONT.draw(ctx, S.reportNewRecord, 519, 123, 'ink', { align: 'center' });
  } else {
    FONT.draw(ctx, S.menuBest + ': ' + fmt(r.oldBest, 0) + ' m', 408, 123, 'fog');
  }
  // Arazi sonucu: bu sürüşte alınan yıldızlar (250/500 m) ve bayrak (750 m)
  {
    const marks = '★ ' + fmt(r.starsEarned || 0, 0) + '/2  ' + (r.flagGot ? '✓ ' + S.reportFlag : '· ' + S.reportFlag) + '  (' + trUpper(r.levelName || '') + ')';
    FONT.draw(ctx, marks, 1131, 81, r.flagGot ? 'leafL' : 'amber', { align: 'right' });
  }

  // İstatistik ızgarası (emisyon satırları yok)
  const colL = 30, colR = 588;
  const left = [
    S.reportVehicle + ': ' + r.vehicleName + ' (' + r.vehicleKind + ')',
    S.reportDistance + ': ' + fmt(r.distanceM, r.distanceM < 100 ? 1 : 0) + ' m',
    S.reportTime + ': ' + fmt(r.timeSec, 1) + ' sn',
    S.reportMaxSpeed + ': ' + fmt(r.maxSpeedM, 1) + ' m/s',
    S.reportLeaves + ': ' + fmt(r.leavesCollected, 0),
    S.reportAir + ': ' + fmt(r.airTimeSec, 1) + ' sn'
  ];
  const right = [
    S.reportAirBonus + ': +' + fmt(r.airBonusLeaves, 0) + ' yaprak',
    S.reportRecordBonus + ': +' + fmt(r.recordBonusLeaves, 0) + ' yaprak',
    S.reportWallet + ': ' + fmtInt(r.totalLeaves) + ' yaprak',
    S.reportAirRate
  ];
  const y0 = 165, lh = 30;
  for (let i = 0; i < 6; i++) {
    FONT.draw(ctx, left[i], colL, y0 + i * lh, i === 5 ? 'cream' : 'paper');
    if (right[i]) FONT.draw(ctx, right[i], colR, y0 + i * lh, i === 0 ? 'leafL' : i === 3 ? 'fog' : 'paper');
  }
  // Bilgi puanı vurgulu şerit
  ctx.fillStyle = P('amber'); ctx.fillRect(573, y0 + 6 * lh - 3, 561, 39);
  ctx.fillStyle = P('cream'); ctx.fillRect(576, y0 + 6 * lh, 555, 3);
  ctx.fillStyle = P('amber'); ctx.fillRect(576, y0 + 6 * lh + 6, 555, 27);
  FONT.drawBold(ctx, S.reportInfoScore + ': ' + fmt(r.infoScore, 0) + ' yaprak', 591, y0 + 6 * lh + 3, 'ink');
  FONT.draw(ctx, '→ ' + fmtInt(r.totalLeaves), 1119, y0 + 6 * lh + 3, 'ink', { align: 'right' });

  // Hesap kutusu: hava bonusu ve bilgi puanı adım adım
  const qy = 384;
  drawPanel(ctx, 18, qy, 1116, 190, { bg: 'deep', border: 'paper' });
  FONT.drawBold(ctx, S.reportCalcTitle, 36, qy + 15, 'amber');
  const calc1 = S.reportStep1.replace('{air}', fmt(r.airTimeSec, 1)).replace('{bonus}', fmt(r.airBonusLeaves, 0));
  const calc2 = S.reportStep2.replace('{leaves}', fmt(r.leavesCollected, 0)).replace('{bonus}', fmt(r.airBonusLeaves, 0)).replace('{rec}', fmt(r.recordBonusLeaves, 0)).replace('{info}', fmt(r.infoScore, 0));
  const calc3 = S.reportStep3.replace('{total}', fmtInt(r.totalLeaves));
  [calc1, calc2, calc3].forEach((ln, i) => {
    const s = ln.length > 58 ? ln.slice(0, 57) + '…' : ln;
    FONT.draw(ctx, s, 36, qy + 51 + i * 31, i === 1 ? 'cream' : i === 2 ? 'leafL' : 'paper');
  });
  // Bayrakla açılan yeni arazi (varsa)
  if (r.unlockedNextName) {
    FONT.draw(ctx, S.terrainUnlockedReport.replace('{name}', trUpper(r.unlockedNextName)), 36, qy + 51 + 3 * 31, 'amber');
  }

  // Düğmeler
  drawButton(ctx, { x: 18, y: 600, w: 228, h: 42, label: S.reportAgain, id: 'report.again', style: 'primary' });
  drawButton(ctx, { x: 258, y: 600, w: 138, h: 42, label: S.menuGarage, id: 'report.garage', style: 'normal' });
  drawButton(ctx, { x: 408, y: 600, w: 138, h: 42, label: S.reportMenu, id: 'nav.back', style: 'normal' });
  FONT.draw(ctx, S.reportAuto.replace('{n}', fmt(Math.max(0, Math.ceil(UI.reportTimer)), 0)), 1131, 612, 'fog', { align: 'right' });
}

/* ------------------------------- DURAKLATMA ------------------------------- */
function renderPauseOverlay(ctx, tNow) {
  const S = STRINGS, W = FW, H = FH;
  ctx.fillStyle = P('ink'); ctx.globalAlpha = 0.72; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  drawPanel(ctx, 276, 126, 600, 402, { border: 'amber' });
  FONT.drawBold(ctx, S.pauseTitle, 576, 153, 'amber', { align: 'center', scale: 2 });
  ctx.fillStyle = P('slate'); ctx.fillRect(336, 219, 480, 3);
  drawButton(ctx, { x: 351, y: 234, w: 450, h: 51, label: S.pauseResume, id: 'pause.resume', style: 'primary' });
  drawButton(ctx, { x: 351, y: 297, w: 450, h: 51, label: S.pauseRestart, id: 'pause.restart', style: 'normal' });
  drawButton(ctx, { x: 351, y: 360, w: 450, h: 51, label: S.pauseGarage, id: 'pause.garage', style: 'normal' });
  drawButton(ctx, { x: 351, y: 423, w: 450, h: 51, label: S.pauseMenu, id: 'pause.menu', style: 'danger' });
  FONT.draw(ctx, S.pauseHint, 576, 489, 'fog', { align: 'center' });
}


/* ==================== 12_console.js ==================== */
/* ============================================================================
 * 12 — KONSOL: oyun içinde T tuşuyla açılan komut paneli. Panel açıkken oyun
 * duraklatılır; DOM girişi klavye ve telefon klavyesiyle çalışır.
 * Komutlar: "ekle 100" (ya da "add 100") cüzdana 100 yaprak ekler; ESC kapatır.
 * ========================================================================== */
const ConsoleUI = (() => {
  const S = STRINGS;
  const overlay = document.getElementById('overlay');
  let root = null, inputEl = null, msgEl = null;
  let open = false, pausedByConsole = false;

  function build() {
    if (root) return;
    root = document.createElement('div');
    root.className = 'kt-console';
    root.setAttribute('aria-hidden', 'true');
    const title = document.createElement('div');
    title.className = 'kt-console-title';
    title.textContent = '> ' + S.consoleTitle + '  (' + S.consoleHint + ')';
    inputEl = document.createElement('input');
    inputEl.className = 'kt-console-input';
    inputEl.type = 'text';
    inputEl.autocomplete = 'off';
    inputEl.autocapitalize = 'off';
    inputEl.spellcheck = false;
    inputEl.setAttribute('aria-label', S.consoleTitle);
    inputEl.placeholder = 'ekle 100';
    msgEl = document.createElement('div');
    msgEl.className = 'kt-console-msg';
    root.appendChild(title);
    root.appendChild(inputEl);
    root.appendChild(msgEl);
    overlay.appendChild(root);
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    inputEl.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        e.preventDefault();
        const text = inputEl.value;
        inputEl.value = '';
        runCommand(text);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    });
  }

  function setMsg(text, cls) {
    if (!msgEl) return;
    msgEl.textContent = text || '';
    msgEl.className = 'kt-console-msg' + (cls ? ' ' + cls : '');
  }

  /** Komutu çalıştırır; panelde sonuç mesajı gösterir. */
  function runCommand(raw) {
    const text = String(raw || '').trim();
    if (!text) return false;
    const parts = text.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    if (cmd === 'ekle' || cmd === 'add') {
      const n = parseLocaleNumber(parts[1]);
      if (n === null || !(n > 0)) { setMsg(S.consoleUsage, 'err'); AudioSys.sfx('error'); return false; }
      const amount = Math.min(1000000, Math.floor(n));
      const total = State.addLeaves(amount);
      setMsg(S.consoleAdded.replace('{n}', fmtInt(amount)).replace('{total}', fmtInt(total)), 'ok');
      AudioSys.sfx('leaf');
      return true;
    }
    if (cmd === 'kapat' || cmd === 'exit' || cmd === 'quit') { close(true); return true; }
    if (cmd === 'yardim' || cmd === 'yardım' || cmd === 'help') { setMsg(S.consoleUsage, ''); return true; }
    setMsg(S.consoleUnknown, 'err');
    AudioSys.sfx('error');
    return false;
  }

  function show() {
    if (open) return;
    if (UI.screen !== 'game' || !Game.run) return;
    build();
    open = true;
    pausedByConsole = false;
    if (Game.run.phase === 'running') {
      pausedByConsole = Game.pause();
      Input.resetPresses();
    }
    root.style.display = 'block';
    root.setAttribute('aria-hidden', 'false');
    setMsg('', '');
    inputEl.value = '';
    try { inputEl.focus({ preventScroll: true }); } catch (e) { inputEl.focus(); }
  }

  /** Paneli kapatır; resume=true ise yalnız konsolun duraklattığı oyunu sürdürür. */
  function close(resume) {
    if (!open) return;
    open = false;
    if (root) { root.style.display = 'none'; root.setAttribute('aria-hidden', 'true'); }
    if (inputEl) { inputEl.blur(); inputEl.value = ''; }
    if (resume !== false && pausedByConsole && UI.screen === 'game' && Game.run && Game.run.phase === 'paused') Game.resume();
    pausedByConsole = false;
  }
  function toggle() { if (open) close(true); else show(); }

  // T: oyun içinde konsolu aç/kapat. Yakalama aşamasında dinlenir ki tuş oyuna
  // (gaz/fren/turbo) gitmesin.
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (open) {
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
      return;
    }
    if (e.code !== 'KeyT' || UI.screen !== 'game' || !Game.run) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    e.preventDefault();
    e.stopPropagation();
    show();
  }, true);

  return { show, close, toggle, runCommand, get open() { return open; } };
})();


/* ==================== 13_input.js ==================== */
/* ============================================================================
 * 13 — INPUT: klavye (→ ← / D A, BOŞLUK, P/ESC, Enter), fare ve çoklu dokunmatik.
 * Oyun içinde ekranın sağ yarısı = gaz, sol yarısı = fren/geri, TURBO düğmesi =
 * gaz + turbo. Basılı tutmak gerekir; kısa dokunuş da kısa bir gaz/fren darbesi
 * verir. Sürükleyerek gaz ↔ fren ↔ turbo arasında geçilebilir.
 * Butonlar tıklama bölgeleriyle çalışır. Girdi, fizikten ayrı tutulur.
 * ========================================================================== */
const Input = (() => {
  const W = SCREEN_W, H = SCREEN_H;
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('screen');
  let keyGas = false, keyBrake = false, keyTurbo = false;
  const touch = new Map();   // pointerId → 'gas' | 'brake' | 'turbo'
  const downAt = new Map();  // pointerId → basılma zamanı (ms)
  const pulses = new Map();  // 'gas' | 'brake' | 'turbo' → bitiş zamanı (ms), kısa dokunuş darbesi
  let pulseTimer = null;

  function prunePulses(now) {
    let changed = false;
    for (const [side, until] of pulses) if (until <= now) { pulses.delete(side); changed = true; }
    return changed;
  }
  function recompute() {
    const now = performance.now();
    prunePulses(now);
    let g = false, b = false, t = false;
    for (const side of touch.values()) { if (side === 'gas') g = true; else if (side === 'turbo') t = true; else b = true; }
    for (const side of pulses.keys()) { if (side === 'gas') g = true; else if (side === 'turbo') t = true; else b = true; }
    Game.setPedals(keyGas || g, keyBrake || b, keyTurbo || t);
    // Süren darbeler için tek bir zamanlayıcı: bitince pedalları yeniden hesapla.
    if (pulseTimer) { clearTimeout(pulseTimer); pulseTimer = null; }
    if (pulses.size) {
      let soonest = Infinity;
      for (const until of pulses.values()) if (until < soonest) soonest = until;
      pulseTimer = setTimeout(() => { pulseTimer = null; recompute(); }, Math.max(10, soonest - now + 5));
    }
  }
  function resetPresses() {
    keyGas = false; keyBrake = false; keyTurbo = false;
    touch.clear(); downAt.clear(); pulses.clear();
    if (pulseTimer) { clearTimeout(pulseTimer); pulseTimer = null; }
    Game.setPedals(false, false, false);
  }
  function toInternal(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H };
  }
  function ignoreCanvas(e) {
    return !!(e.target && e.target.closest && e.target.closest('#overlay'));
  }
  /** Oyun içi pedal bölgesi: TURBO düğmesi ya da ekranın sol/sağ yarısı. */
  function pedalAt(p) {
    if (p.y <= 26) return null;
    const tr = GAME_HUD.turboRect;
    if (p.x >= tr.x - 4 && p.x <= tr.x + tr.w + 4 && p.y >= tr.y - 6 && p.y <= tr.y + tr.h + 4) return 'turbo';
    return p.x < W / 2 ? 'brake' : 'gas';
  }
  function inGame() {
    return UI.screen === 'game' && Game.run && (Game.run.phase === 'running' || Game.run.phase === 'ending');
  }

  /* ------------------------------- Fare / dokunma ------------------------- */
  function onPointerDown(e) {
    uiActivity();
    AudioSys.unlock();
    if (ignoreCanvas(e)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = toInternal(e);
    UI.hover.x = p.x; UI.hover.y = p.y;
    UI.pointerDown.x = p.x; UI.pointerDown.y = p.y;
    const hit = uiFindHit(p.x, p.y);
    if (hit) {
      UI.pressedId = hit.id || null;
      if (hit.id) handleAction(hit.id, hit.data);
      e.preventDefault();
      return;
    }
    if (inGame()) {
      const side = pedalAt(p);
      if (side) {
        touch.set(e.pointerId, side);
        downAt.set(e.pointerId, performance.now());
        recompute();
        e.preventDefault();
      }
    }
  }
  function onPointerMove(e) {
    if (ignoreCanvas(e)) return;
    const p = toInternal(e);
    if (touch.has(e.pointerId)) {
      // Basılı parmak/fare başka pedala kaydıysa yeni pedala geç.
      const side = inGame() ? pedalAt(p) : null;
      if (side && touch.get(e.pointerId) !== side) { touch.set(e.pointerId, side); recompute(); }
      return;
    }
    if (e.pointerType === 'touch') return; // dokunmatikte hover yok
    UI.hover.x = p.x; UI.hover.y = p.y;
  }
  function onPointerUp(e) {
    if (UI.pressedId !== null) UI.pressedId = null;
    if (!touch.has(e.pointerId)) return;
    const side = touch.get(e.pointerId);
    const dur = performance.now() - (downAt.get(e.pointerId) || 0);
    touch.delete(e.pointerId);
    downAt.delete(e.pointerId);
    // Kısa dokunuş: pedal 300 ms daha basılı kalsın (telefonda tek dokunuşla gaz/fren).
    if (dur < 200 && inGame() && side === pedalAt(toInternal(e))) {
      pulses.set(side, performance.now() + 300);
    }
    recompute();
  }
  function onPointerLeave() { UI.hover.x = -1; UI.hover.y = -1; }

  /* --------------------------------- Klavye ------------------------------- */
  function isTyping(e) {
    const t = e.target;
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  }
  function onKeyDown(e) {
    uiActivity();
    if (isTyping(e)) return;
    AudioSys.unlock();
    const code = e.code, key = e.key;

    // Oyun içi basılı tutulan gaz/fren
    if (UI.screen === 'game' && Game.run) {
      if (code === 'ArrowRight' || code === 'KeyD') { keyGas = true; recompute(); e.preventDefault(); return; }
      if (code === 'ArrowLeft' || code === 'KeyA') { keyBrake = true; recompute(); e.preventDefault(); return; }
      if (code === 'Space' && Game.run.phase === 'running') { keyTurbo = true; recompute(); e.preventDefault(); return; }
      if (code === 'KeyE' && Game.run.phase === 'running') { Game.rescue(); e.preventDefault(); return; }
    }
    if (e.repeat) return;

    if (key === 'Escape') {
      if (UI.modal) { UI.modal = null; return; }
      if (UI.screen === 'game' && Game.run) {
        if (Game.run.phase === 'running') { Game.pause(); UI.pausedIdle = 0; AudioSys.sfx('click'); }
        else if (Game.run.phase === 'paused') { Game.resume(); AudioSys.sfx('click'); }
        e.preventDefault(); return;
      }
      if (UI.screen === 'garage' || UI.screen === 'report' || UI.screen === 'about') { goScreen('menu'); return; }
      return;
    }
    if (UI.screen === 'game' && Game.run) {
      if (code === 'KeyP') {
        if (Game.run.phase === 'running') { Game.pause(); UI.pausedIdle = 0; AudioSys.sfx('click'); }
        else if (Game.run.phase === 'paused') { Game.resume(); AudioSys.sfx('click'); }
        e.preventDefault();
      }
      return;
    }
    if (UI.modal) return;
    if (UI.screen === 'menu' && key === 'Enter') { handleAction('menu.start'); e.preventDefault(); }
    else if (UI.screen === 'report' && key === 'Enter') { handleAction('report.again'); e.preventDefault(); }
    else if (UI.screen === 'garage') {
      if (key === 'ArrowRight') handleAction('garage.next');
      else if (key === 'ArrowLeft') handleAction('garage.prev');
    } else if (UI.screen === 'about') {
      if (key === 'ArrowRight') handleAction('about.next');
      else if (key === 'ArrowLeft') handleAction('about.prev');
    }
  }
  function onKeyUp(e) {
    const code = e.code;
    if (code === 'ArrowRight' || code === 'KeyD') { if (keyGas) { keyGas = false; recompute(); } }
    if (code === 'ArrowLeft' || code === 'KeyA') { if (keyBrake) { keyBrake = false; recompute(); } }
    if (code === 'Space') { if (keyTurbo) { keyTurbo = false; recompute(); } }
  }
  function onBlur() { resetPresses(); UI.hover.x = -1; UI.hover.y = -1; UI.pressedId = null; }

  stage.addEventListener('pointerdown', onPointerDown, { passive: false });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  stage.addEventListener('pointerleave', onPointerLeave);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  // Ses kilidi: sayfadaki ilk dokunuş/tıklama (yakalama aşamasında) AudioContext'i açar.
  document.addEventListener('pointerdown', () => AudioSys.unlock(), { capture: true, passive: true });
  window.addEventListener('pointerup', () => AudioSys.unlock(), { passive: true });
  document.addEventListener('touchend', () => AudioSys.unlock(), { capture: true, passive: true });
  document.addEventListener('click', () => AudioSys.unlock(), { capture: true, passive: true });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  document.addEventListener('visibilitychange', () => { if (document.hidden) onBlur(); });

  return { recompute, resetPresses, get keyGas() { return keyGas; }, get keyBrake() { return keyBrake; }, get keyTurbo() { return keyTurbo; } };
})();


/* ==================== 14_boot.js ==================== */
/* ============================================================================
 * 14 — BOOT: öz-test, ölçekleme, ana döngü, ekran yönlendirmesi, dışa açılan
 * test kancaları. rAF yalnızca çizer; fizik sabit adımla ilerler.
 * ========================================================================== */
/* Piksel yoğunluğu: tuval 1152×648 gerçek pikseldir (384×216 mantıksal × renderScale 3).
 * "İnce piksel" dönemi: tüm çizim kodu artık doğrudan ince piksel koordinatıyla
 * (1152×648) çalışır; ctx'e ölçek dönüşümü uygulanmaz (1 birim = 1 tuval pikseli).
 * Girdi/vuru alanı, kamera ve fizik mantıksal 384×216 biriminde kalır. */
const RENDER_SCALE = CONFIG.renderScale;
const canvasEl = document.getElementById('screen');
canvasEl.width = FW;
canvasEl.height = FH;
const ctx = canvasEl.getContext('2d');
ctx.imageSmoothingEnabled = false;
const stageEl = document.getElementById('stage');

/* ------------------------------- Öz-testler ------------------------------- */
const missingChars = findMissingFontChars(['…', '’', '“', '”', '✓', '✗', '→', '←', '−', '×']);
const spriteProblems = validateSprites();
const SelfTestResult = MathModels.runSelfTests([
  { name: STRINGS.selftestFont, pass: missingChars.length === 0, detail: missingChars.length ? ('eksik: ' + missingChars.join(' ')) : 'tamam' },
  { name: 'Sprite RLE genişlikleri', pass: spriteProblems.length === 0, detail: spriteProblems.length ? spriteProblems.join('; ') : 'tamam' }
]);
(function logSelfTest() {
  try {
    const ok = SelfTestResult.allPass;
    const head = `%c${STRINGS.selfTestHeader}: ${ok ? STRINGS.selftestOk : STRINGS.selftestBad} (${SelfTestResult.passed}/${SelfTestResult.total})`;
    console.log(head, 'font-weight:bold;font-size:13px;color:' + (ok ? '#2f8f4e' : '#d6453d'));
    for (const r of SelfTestResult.results) console.log((r.pass ? '✓' : '✗') + ' ' + r.name + (r.detail ? ' — ' + r.detail : ''));
  } catch (e) { /* konsol yoksa sessiz geç */ }
})();

/* ------------------------------ Ölçekleme -------------------------------- */
function resizeStage() {
  const aw = Math.max(1, window.innerWidth - 6);
  const ah = Math.max(1, window.innerHeight - 6);
  const s = Math.max(1, Math.min(Math.floor(aw / SCREEN_W), Math.floor(ah / SCREEN_H)));
  stageEl.style.setProperty('--s', String(s));
  UI.scale = s;
}
window.addEventListener('resize', resizeStage);
window.addEventListener('orientationchange', () => setTimeout(resizeStage, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeStage);

function applyCrtSetting() {
  stageEl.classList.toggle('crt-off', !State.settings.crt);
}

/* ------------------------- Fuar / boşta kalma yönetimi -------------------- */
function uiFrameUpdate(dtMs) {
  const dt = Math.min(dtMs, 100) / 1000;
  UI.idleT += dt;
  if (UI.garageFlashT > 0) UI.garageFlashT = Math.max(0, UI.garageFlashT - dt);
  if (UI.transT > 0) UI.transT = Math.max(0, UI.transT - dt / 0.16);   // ekran geçiş karartması söner
  if (UI.screen === 'game') {
    if (Game.run && Game.run.phase === 'paused') {
      UI.pausedIdle += dt;
      if (UI.pausedIdle > 90) { Game.abandon(); goScreen('menu'); }
    }
  } else if (UI.screen === 'report') {
    if (!UI.modal) {
      UI.reportTimer -= dt;
      if (UI.reportTimer <= 0) goScreen('menu'); // ziyaretçi bitirince kendiliğinden başa dön
    }
  } else {
    // Menü dışındaki ekranlarda uzun hareketsizlik → menü
    if (UI.idleT > CONFIG.game.otherIdleSec) {
      UI.idleT = 0;
      if (UI.screen !== 'menu') goScreen('menu');
    }
  }
}

/* ------------------------------ Ekran çizimi ------------------------------ */
function renderFrame(tNow) {
  uiFrameAnimBegin();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 1;
  ctx.fillStyle = P('ink'); ctx.fillRect(0, 0, FW, FH);
  UI.hits = [];
  switch (UI.screen) {
    case 'menu': renderMenu(ctx, tNow); break;
    case 'garage': renderGarage(ctx, tNow); break;
    case 'about': renderAbout(ctx, tNow); break;
    case 'report': renderReport(ctx, tNow); break;
    case 'game': {
      renderGame(ctx, tNow);
      if (Game.run) {
        // Konsol açıkken duraklatma menüsü çizilmez; yalnız konsol paneli görünür.
        if (Game.run.phase === 'paused') {
          if (!(typeof ConsoleUI !== 'undefined' && ConsoleUI.open)) renderPauseOverlay(ctx, tNow);
        }
        else if (Game.run.phase === 'running') {
          const pr = GAME_HUD.pauseRect;
          uiAddHit(pr.x, pr.y, pr.w, pr.h, 'game.pause');
        }
      }
      break;
    }
    default: renderMenu(ctx, tNow); break;
  }
  // Hafif ekran geçişi: yeni ekran kısa bir karartmadan açılır.
  if (UI.transT > 0) {
    const a = Math.min(1, UI.transT);
    ctx.fillStyle = 'rgba(13,19,33,' + (0.62 * a).toFixed(3) + ')';
    ctx.fillRect(0, 0, FW, FH);
  }
  ctx.globalAlpha = 1;
}

/* --------------------------------- Döngü ---------------------------------- */
let lastTs = 0, bootTime = 0;
function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dtFrame = Math.min(120, Math.max(0, ts - lastTs));
  lastTs = ts;
  bootTime += dtFrame;
  const tNow = ts / 1000;
  try {
    uiFrameUpdate(dtFrame);
    const musicPlaying = !(UI.screen === 'game' && Game.run && Game.run.phase === 'paused');
    AudioSys.updateMusic(Math.min(dtFrame, 60) / 1000, musicPlaying);
    if (UI.screen === 'game') Game.updateFrame(dtFrame);
    renderFrame(tNow);
  } catch (err) {
    // Beklenmeyen bir hata oyunu tamamen kilitlemesin; konsola yaz.
    console.error('[Karbon Tırmanışı] çalışma hatası:', err);
  }
  requestAnimationFrame(frame);
}

/* ------------------------- Başlatma ve dışa açma -------------------------- */
Game.onFinished = function (report) {
  goScreen('report', { report });
};
UI.garagePreview = State.profile.selected;
AudioSys.setSettings(State.settings);
applyCrtSetting();
resizeStage();
if (!Game.available()) {
  UI.menuError = 'Fizik kütüphanesi yüklenemedi.';
  console.error('[Karbon Tırmanışı] Matter.js bulunamadı.');
}

// Test, hata ayıklama ve öğrenci deneyleri için denetim kancası (kişisel veri yok).
window.__KT = {
  CONFIG, STRINGS, PALETTE, State, MathModels, Game, Terrain, UI, Input, AudioSys,
  goScreen, startNewRun, handleAction,
  renderFrame, renderGame, renderMenu, renderGarage, renderReport,
  validateSprites, findMissingFontChars,
  selfTest: () => SelfTestResult
};

// Araç resimleri (assets/*.png) yüklenince ilk kareyi başlat.
loadSpriteImages().then(() => requestAnimationFrame(frame));

})();