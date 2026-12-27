// Multi-seed drive benchmark. Usage: node tools/bench.cjs [pilots] [seconds]
// e.g. node tools/bench.cjs gas,smart,smartturbo 150
const { run } = require('./sim.cjs');
const vehicles = ['filiz', 'cekirge', 'katir', 'ayca'];
const pilots = process.argv[2] ? process.argv[2].split(',') : ['gas', 'smart', 'smartturbo'];
const secs = Number(process.argv[3] || 150);
const seeds = [11, 22, 33, 44, 55];
for (const v of vehicles) {
  for (const p of pilots) {
    const rows = seeds.map((s) => run(v, secs, p, { seed: s }));
    const reasons = {};
    for (const r of rows) reasons[r.endReason || 'run'] = (reasons[r.endReason || 'run'] || 0) + 1;
    const avg = (f) => (rows.reduce((a, r) => a + f(r), 0) / rows.length).toFixed(1);
    console.log(
      v.padEnd(8), p.padEnd(11),
      'dist', avg((r) => r.maxDistM).padStart(6),
      't', avg((r) => r.time).padStart(5),
      'vmax', avg((r) => r.maxSpeed).padStart(4),
      'reasons', JSON.stringify(reasons),
      'under', rows.reduce((a, r) => a + r.undergroundSteps, 0),
      'rescue', rows.reduce((a, r) => a + r.rescues, 0),
      'detail', rows.map((r) => (r.endReason || 'run') + '@' + r.maxDistM).join(' ')
    );
  }
}
