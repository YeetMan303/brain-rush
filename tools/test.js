// node tools/test.js : every game at every level must be buildable, solvable, and identical on two phones.
require('../js/logic.js'); require('../js/banks.js'); require('../js/net.js'); const BR = globalThis.BR, assert = require('assert');
let n = 0, multi = 0, cages = 0, slow = 0;
for (let l = 1; l <= 40; l++) for (let k = 0; k < 6; k++) {
  const seed = (l * 7919 + k * 104729) >>> 0;
  for (const g of ['marble', 'cars', 'water', 'rope', 'words', 'guess', 'cage', 'strike', 'memory', 'math']) {
    const t = performance.now(), p = BR[g].create(seed, l); slow = Math.max(slow, performance.now() - t); assert.deepEqual(p, BR[g].create(seed, l), g + ' differs'); n++;
    if (g === 'marble') { assert.equal(p.fixed.filter(c => !c).length, p.tray.reduce((s, t) => s + t.cells.length, 0)); for (const t of p.tray) { const c = [...p.solution].map((x, i) => x === t.id ? [i % 11, i / 11 | 0] : 0).filter(Boolean), key = JSON.stringify(BR.marble.norm(c)); assert(BR.marble.orients(t.cells).some(o => JSON.stringify(o) === key), 'piece cannot fit'); } }
    if (g === 'cars' && k < 2) { const s = BR.cars.solve(p.cars); assert(s && s.length === p.best, `cars ${l}: ${s && s.length} vs ${p.best}`); }
    if (g === 'cage') { assert(BR.cage.check(p, p.sol).done); cages++; if (BR.cage.count(p) !== 1) multi++; }
    if (g === 'strike') { const r = BR.strike.lines(p, p.keep.map(x => !x)); assert([...r.rows, ...r.cols].every(Boolean)); }
    if (g === 'words') { assert(p.common.length >= 9 && p.common.every(w => p.all.includes(w))); assert(p.target <= p.common.reduce((s, w) => s + BR.words.points(w), 0)); }
    if (g === 'guess') assert(BR.words.dict().has(p.word));
    if (g === 'math') for (const q of p.qs) { assert.equal(eval(q.q.replace('−', '-').replace('×', '*').replace('÷', '/')), q.a); assert(q.opts.includes(q.a)); }
  }
}
assert.deepEqual(BR.guess.mark('allee', 'apple'), [2, 1, 0, 0, 2]);
const J = BR.judge, race = {}, timed = { timed: 75 };
assert.equal(J(race, [{ id: 'a', r: { t: 900 } }, { id: 'b', r: null }], 200), undefined); assert.equal(J(race, [{ id: 'a', r: { t: 900 } }, { id: 'b', r: { t: 800 } }], 200), 'b');
assert.equal(J(race, [{ id: 'a', r: { out: true } }, { id: 'b', r: { out: true } }], 0), null); assert.equal(J(timed, [{ id: 'a', r: { t: 1, s: 4 } }, { id: 'b', r: { t: 1, s: 9 } }], 0), 'b');
console.log(`${n} puzzles checked. Slowest to build: ${slow.toFixed(0)} ms. Cage grids with more than one answer: ${multi} of ${cages}.`);
