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
