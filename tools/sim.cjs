// Headless physics harness: loads the game's config/terrain/game parts in a Node vm
// with Matter.js and runs scripted drives. Usage: node tools/sim.cjs [vehicle] [seconds] [pilot]
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');

function makeCtx() {
  const noop = () => {};
  const ctx = { console };
  ctx.window = { localStorage: { getItem: () => null, setItem: noop, removeItem: noop }, addEventListener: noop, AudioContext: undefined };
  const c2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });
  ctx.document = { getElementById: () => null, createElement: () => ({ getContext: () => c2d, style: {} }), addEventListener: noop };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const load = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
  load('vendor/matter.min.js');
  ['src/00_config.js', 'src/01_util.js', 'src/02_math.js', 'src/05_audio.js', 'src/06_state.js', 'src/07_terrain.js', 'src/08_game.js'].forEach(load);
  vm.runInContext('this.__G = { CONFIG, STRINGS, State, Game, Terrain, MathModels };', ctx);
  return Object.assign(ctx, ctx.__G);
}

function pilotFn(name) {
  const turbo = /turbo/.test(name);
  if (/^gas/.test(name)) return () => ({ gas: true, brake: false, turbo });
  if (/^smart/.test(name)) {
    // gas always, brake when nose is too high in the air or when rolling backwards fast
    return (s) => {
      const tilt = s.tiltRad;
      if (s.airborne) return { gas: tilt > -0.35, brake: tilt < -0.35, turbo: false };
      return { gas: true, brake: false, turbo };
    };
  }
  if (name === 'crawl') {
    // slow: gas only when nearly upright and slow, brake otherwise
    return (s) => ({ gas: s.speedM < 3.0 && Math.abs(s.tiltRad) < 0.5, brake: s.speedM > 4.0, turbo: false });
  }
  return () => ({ gas: true, brake: false, turbo });
}

function run(vehicle, seconds, pilotName, opts = {}) {
  const ctx = makeCtx();
  const { State, Game, Terrain, CONFIG } = ctx;
  const prof = State.profile;
  if (!prof.unlocked.includes(vehicle)) prof.unlocked.push(vehicle);
  prof.selected = vehicle;
  let report = null;
  Game.onFinished = (r) => { report = r; };
  Game.startRun(vehicle, opts && opts.seed !== undefined ? { seed: opts.seed } : {});
  const pilot = pilotFn(pilotName);
  const dt = 1000 / 60;
  const steps = Math.round(seconds * 60);
  let underground = 0, maxUnder = 0, underAt = null, rescues = 0, lastX = 0, stuck = 0;
  const events = [];
  for (let i = 0; i < steps; i++) {
    const s = Game.debugState();
    if (s.phase !== 'running' && s.phase !== 'ending') break;
    const inp = pilot(s);
    Game.setAutoInput(inp);
    Game.updateFrame(dt);
    const d = Game.debugState();
    if (d.phase === 'none') break;
    // underground check: geometric center below the drawn surface
    const under = d.geomY - d.surfaceY;
    if (under > 6) {
      underground++;
      if (under > maxUnder) { maxUnder = under; underAt = { t: d.time, xM: d.xM, under, speed: d.speedM, tilt: d.tiltRad, airborne: d.airborne }; }
    }
    if (d.xM < lastX - 3) { rescues++; events.push({ t: +d.time.toFixed(2), type: 'rescue', xM: +d.xM.toFixed(1) }); }
    lastX = d.xM;
    if (d.phase === 'done') break;
  }
  const d = Game.debugState();
  return {
    vehicle, pilot: pilotName, phase: d.phase, endReason: d.endReason, time: +(d.time || 0).toFixed(1),
    mapSeed: d.mapSeed,
    maxDistM: +(d.maxDistM || 0).toFixed(1), maxSpeed: +(d.maxSpeedM || 0).toFixed(2), leaves: d.leaves,
    undergroundSteps: underground, maxUnderPx: +maxUnder.toFixed(1), underAt, rescues, events: events.slice(0, 8),
    report: report ? { reason: report.reason, dist: report.distanceM, net: +report.netKg.toFixed(2), budget: report.budgetKg, time: +report.timeSec.toFixed(1) } : null
  };
}

module.exports = { makeCtx, run };

if (require.main === module) {
  const vehicle = process.argv[2] || 'filiz';
  const seconds = Number(process.argv[3] || 120);
  const pilot = process.argv[4] || 'gas';
  console.log(JSON.stringify(run(vehicle, seconds, pilot), null, 1));
}
