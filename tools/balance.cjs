// Dört aracı parkurda baştan sona dener (Node vm + Matter, hızlı).
// Kullanım: node tools/balance.cjs [seeds=1,2,3] [pilot=smart] [maxSec=420]
const { makeCtx } = require('./sim.cjs');

function pilotFn(name) {
  if (name === 'plain') return () => ({ gas: true, brake: false, turbo: false });
  if (name === 'neutral') return (s) => s.airborne ? { gas: false, brake: false, turbo: false } : { gas: true, brake: false, turbo: false };
  if (name === 'late') return (s) => (s.airborne && s.tiltRad < -0.85) ? { gas: false, brake: true, turbo: false } : { gas: true, brake: false, turbo: false };
  // smart: yerde tam gaz; havada burun çok kalkıksa fren (burnu indir), değilse gaz.
  return (s) => {
    if (s.airborne) return { gas: s.tiltRad > -0.32, brake: s.tiltRad <= -0.32, turbo: false };
    return { gas: true, brake: false, turbo: false };
  };
}

function runOne(vehicle, seed, pilotName, maxSec) {
  const ctx = makeCtx();
  const { State, Game, Terrain, CONFIG } = ctx;
  const prof = State.profile;
  if (!prof.unlocked.includes(vehicle)) prof.unlocked.push(vehicle);
  prof.selected = vehicle;
  let report = null;
  Game.onFinished = (r) => { report = r; };
  Game.startRun(vehicle, { seed });
  // Parkuru baştan sona sürebilmek için karbon tavanını kapat (yalnız test).
  if (global.__NO_CARBON_CAP !== false) Game.run.carbonBudgetKg = 1e9;
  const pilot = pilotFn(pilotName);
  const dt = 1000 / 60;
  const steps = Math.round(maxSec * 60);
  let stuckEvents = [], slowSpots = [], lastX = 0, slowT = 0, slowX = 0, stuckT = 0, stuckX = 0;
  let maxSlope = 0, maxAir = 0, airT = 0, flips = 0, lastTilt = 0, airStart = 0;
  let slowMinSpeed = 0, reasons = [];
  for (let i = 0; i < steps; i++) {
    const s = Game.debugState();
    if (s.phase !== 'running' && s.phase !== 'ending') break;
    Game.setAutoInput(pilot(s));
    Game.updateFrame(dt);
    const d = Game.debugState();
    if (d.phase === 'none') break;
    const slope = Math.abs(Terrain.slopeElevAt(d.xM));
    if (slope > maxSlope) maxSlope = slope;
    if (d.airborne) { airT += dt / 1000; if (airT > maxAir) maxAir = airT; }
    else airT = 0;
    // yerde gaz varken 1 sn boyunca 0,6 m/s altında kalınan yerler
    if (d.phase === 'running' && !d.airborne && d.speedM < 0.6) {
      if (slowT === 0) { slowX = d.xM; slowMinSpeed = d.speedM; }
      slowT += dt / 1000;
      if (slowT > 1.0 && slowT - dt / 1000 <= 1.0) slowSpots.push({ xM: +slowX.toFixed(1), slope: +Terrain.slopeElevAt(slowX).toFixed(2), terr: Terrain.terrainKeyAt(slowX) });
    } else slowT = 0;
    if (d.stuckPrompt) {
      if (stuckT === 0) stuckX = d.xM;
      stuckT += dt / 1000;
      if (stuckT > 0.2 && stuckT - dt / 1000 <= 0.2) stuckEvents.push({ xM: +stuckX.toFixed(1), slope: +Terrain.slopeElevAt(stuckX).toFixed(2), terr: Terrain.terrainKeyAt(stuckX) });
    } else stuckT = 0;
    lastX = d.xM;
    if (d.phase === 'done') break;
  }
  const d = Game.debugState();
  return {
    vehicle, seed, pilot: pilotName, reason: d.endReason, dist: +(d.maxDistM || 0).toFixed(1), time: +(d.time || 0).toFixed(1),
    maxSpeed: +(d.maxSpeedM || 0).toFixed(1), maxSlope: +maxSlope.toFixed(2), maxAir: +maxAir.toFixed(2),
    stuckAt: stuckEvents.slice(0, 4), slowAt: slowSpots.slice(0, 6),
    fuelLeft: +(d.fuel || 0).toFixed(0), netKg: +(d.netKg || 0).toFixed(2),
    pickGot: Terrain.fuels.filter(f => f.got).length, pickPassed: Terrain.fuels.filter(f => f.xM <= (d.maxDistM || 0) + 4).length, pickTotal: Terrain.fuels.length
  };
}

const seeds = (process.argv[2] || '20260507,1,2,3').split(',').map(Number);
const pilot = process.argv[3] || 'smart';
const maxSec = Number(process.argv[4] || 420);
if (process.argv[5] === 'cap') global.__NO_CARBON_CAP = false;
const vehicles = ['filiz', 'cekirge', 'katir', 'ayca'];
for (const seed of seeds) {
  for (const v of vehicles) {
    const r = runOne(v, seed, pilot, maxSec);
    console.log(JSON.stringify(r));
  }
}
