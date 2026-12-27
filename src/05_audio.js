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
const AUDIO_FILES = { music: 'assets/music.mp3' };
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
