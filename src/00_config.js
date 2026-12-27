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
