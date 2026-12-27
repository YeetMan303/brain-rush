// node tools/make-juice.js [seconds] : deals thousands of shelves, keeps the ones that can be finished, measures how hard
// each one is, and picks levels 61 to 180 so every level is harder than the last. Prints the lines for BANK in js/juice.js.
// Hardness is exact, not sampled: the chance that a careful player finishes without undo. That player always joins matching colors onto a
// one-color glass, otherwise pours onto a matching color four times in five, and otherwise uses an empty glass or empties a one-color one.
const { Worker, isMainThread, workerData, parentPort } = require('worker_threads');
require('../js/logic.js'); require('../js/logic2.js'); require('../js/juice.js'); const BR = globalThis.BR, J = BR.juice;
const one = g => g.length && g.every(c => c === g[0]), run = g => { let n = 1; while (n < g.length && g.at(-1 - n) === g.at(-1)) n++; return n; };
function odds(start, cap, limit = 6e5) {
  const memo = new Map(); let over = false;
  const go = t => {
    for (let hit = true; hit;) { hit = false; for (let a = 0; a < t.length && !hit; a++) for (let b = 0; b < a && !hit; b++) if (one(t[a]) && one(t[b]) && t[a][0] === t[b][0]) { t = t.slice(); t[b] = t[b].concat(t[a]); t[a] = []; hit = true; } }
    if (J.done(t, cap)) return 1; t = t.filter(g => !(g.length === cap && one(g))); const key = t.map(g => String.fromCharCode(...g.map(c => c + 48))).sort().join(); if (memo.has(key)) return memo.get(key); if (over || memo.size > limit) { over = true; return 0; }
    const sure = [], join = [], rest = [], e = t.findIndex(g => !g.length); t.forEach((g, a) => { if (!g.length) return; const n = run(g), whole = n === g.length; t.forEach((q, b) => { if (a !== b && q.length && q.at(-1) === g.at(-1) && q.length + n <= cap) (whole ? rest : one(q) ? sure : join).push([a, b, n]); }); if (e >= 0 && !whole) rest.push([a, e, n]); });
    const mean = ms => ms.reduce((p, [a, b, n]) => { const u = t.slice(); u[b] = u[b].concat(u[a].slice(-n)); u[a] = u[a].slice(0, -n); return p + go(u); }, 0) / ms.length, good = sure.length ? sure : join;
    const p = good.length ? rest.length ? .8 * mean(good) + .2 * mean(rest) : mean(good) : rest.length ? mean(rest) : 0; memo.set(key, p); return p;
  };
  const p = go(start.map(g => g.slice())); return over ? 0 : p;
}
const shape = l => l <= 75 ? [13, 4] : l <= 95 ? [14, 4] : l <= 115 ? [15, 4] : l <= 160 ? [16, 4] : [16, 5]; // drinks, sips a glass
const aim = l => l <= 160 ? 2 + (l - 61) * 4 / 99 : 6.4 + (l - 161) * 3.4 / 19; // 2 means one careful try in a hundred, 6 one in a million
if (require.main !== module && isMainThread) module.exports = { odds };
else if (isMainThread) {
  const secs = +process.argv[2] || 20, jobs = [[13, 4, secs], [14, 4, secs * 2], [15, 4, secs * 4], ...[1, 2, 3].flatMap(() => [[16, 4, secs * 6], [16, 5, secs * 6]])].map((j, i) => [...j, i]).sort((a, b) => b[2] - a[2]), pool = {}; let left = jobs.length;
  const next = () => { const j = jobs.shift(); if (j) new Worker(__filename, { workerData: j }).on('message', m => { (pool[j[0] + 'x' + j[1]] ??= []).push(...m); next(); if (!--left) pick(); }); }; for (let i = 0; i < 4; i++) next();
  const pick = () => { let last = 0; for (let l = 61; l <= 180; l++) { const [n, cap] = shape(l), b = pool[n + 'x' + cap].filter(x => x.d > last).sort((x, y) => Math.abs(x.d - aim(l)) - Math.abs(y.d - aim(l)))[0]; if (!b) throw Error('Nothing hard enough for level ' + l + '. Give it more seconds.'); last = b.d; console.error(l, n, cap, b.d.toFixed(2), aim(l).toFixed(2)); console.log(b.t.flat().map(c => String.fromCharCode(97 + c)).join('')); } };
} else {
  const [n, cap, secs, id] = workerData, r = BR.rng(6100 + id * 977), out = [], t0 = Date.now();
  while (Date.now() - t0 < secs * 1000) { const all = r.shuffle(Array.from({ length: n * cap }, (_, i) => i % n)), t = Array.from({ length: n }, (_, i) => all.slice(i * cap, i * cap + cap)), full = [...t, [], []]; if (t.some(one) || !J.way(full, cap)) continue; const p = odds(full, cap); if (p) out.push({ t, d: -Math.log10(p) }); }
  parentPort.postMessage(out);
}
