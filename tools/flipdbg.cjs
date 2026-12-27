// Air / landing stats for a pilot. Usage: node tools/flipdbg.cjs [pilot] [vehicle]
const { makeCtx } = require('./sim.cjs');
const pilotName = process.argv[2] || 'gas';
const vehicles = process.argv[3] ? [process.argv[3]] : ['filiz', 'cekirge', 'katir', 'ayca'];
function pilot(name) {
  const turbo = /turbo/.test(name);
  if (/^gas/.test(name)) return () => ({ gas: true, brake: false, turbo });
  if (/^brakeair/.test(name)) return (s) => (s.airborne ? { gas: false, brake: true } : { gas: true, brake: false });
  if (/^smart/.test(name)) return (s) => (s.airborne ? { gas: s.tiltRad > -0.35, brake: s.tiltRad < -0.35 } : { gas: true, brake: false, turbo });
  return () => ({ gas: true, brake: false, turbo });
}
for (const v of vehicles) {
  for (const seed of [11, 22, 33]) {
    const ctx = makeCtx();
    const { State, Game } = ctx;
    const prof = State.profile;
    if (!prof.unlocked.includes(v)) prof.unlocked.push(v);
    prof.selected = v;
    Game.startRun(v, { seed });
    const p = pilot(pilotName);
    let airT = 0, maxTiltAir = 0, maxTilt = 0, lands = 0, hardTiltLand = 0, airEvents = 0, wasAir = false, maxJump = 0, airStart = 0;
    let report = null;
    let d = Game.debugState();
    for (let i = 0; i < 150 * 60; i++) {
      d = Game.debugState();
      if (d.phase !== 'running' && d.phase !== 'ending') break;
      Game.setAutoInput(p(d));
      Game.updateFrame(1000 / 60);
      d = Game.debugState();
      const tilt = Math.abs(d.tiltRad);
      if (tilt > maxTilt) maxTilt = tilt;
      if (d.airborne) {
        airT += 1 / 60;
        if (!wasAir) { airEvents++; airStart = d.time; }
        if (tilt > maxTiltAir) maxTiltAir = tilt;
      } else if (wasAir) {
        lands++;
        const air = d.time - airStart;
        if (air > maxJump) maxJump = air;
        if (tilt > 0.6) hardTiltLand++;
      }
      wasAir = d.airborne;
      if (d.phase === 'done') break;
    }
    console.log(v.padEnd(8), 'seed', seed, 'end', (d.endReason || d.phase).padEnd(7), 'dist', String(d.maxDistM.toFixed(0)).padStart(4),
      'vmax', d.maxSpeedM.toFixed(1), 'airT', airT.toFixed(1), 'jumps', airEvents, 'longest', maxJump.toFixed(2),
      'maxTiltAir', maxTiltAir.toFixed(2), 'maxTilt', maxTilt.toFixed(2), 'lands', lands, 'tiltLand>0.6', hardTiltLand);
  }
}
