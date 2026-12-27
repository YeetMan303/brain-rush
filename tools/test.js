// node tools/test.js : every game at every level must be buildable, solvable, and identical on two phones.
globalThis.location = globalThis.location || { protocol: 'http:', search: '' }; // net.js reads it
require('../js/logic.js'); require('../js/banks.js'); require('../js/net.js'); require('../js/stack.js'); require('../js/world.js'); require('../js/logic2.js'); require('../js/juice.js'); require('../js/hints.js'); const BR = globalThis.BR, assert = require('assert');
const part = process.argv[2]; // node tools/test.js 1, 2 or 3 runs one section, so they can run side by side
let n = 0, multi = 0, cages = 0, slow = 0;
if (!part || part === '1') for (let l = 1; l <= 40; l++) for (let k = 0; k < 6; k++) {
  const seed = (l * 7919 + k * 104729) >>> 0;
  for (const g of ['marble', 'cars', 'tiles', 'bake', 'water', 'rope', 'words', 'guess', 'cage', 'strike', 'memory', 'math']) {
    const t = performance.now(), p = BR[g].create(seed, l); slow = Math.max(slow, performance.now() - t); assert.deepEqual(p, BR[g].create(seed, l), g + ' differs'); n++;
    if (g === 'marble') { assert.equal(p.fixed.filter(c => !c).length, p.tray.reduce((s, t) => s + t.cells.length, 0)); for (const t of p.tray) { const c = [...p.solution].map((x, i) => x === t.id ? [i % 11, i / 11 | 0] : 0).filter(Boolean), key = JSON.stringify(BR.marble.norm(c)); assert(BR.marble.orients(t.cells).some(o => JSON.stringify(o) === key), 'piece cannot fit'); } }
    if (g === 'cars' && k < 2) { const s = BR.cars.solve(p.cars); assert(s && s.length === p.best, `cars ${l}: ${s && s.length} vs ${p.best}`); }
    if (g === 'tiles') { const on = p.pos.map(() => true); for (const [a, b] of p.order) { assert(p.face[a] === p.face[b] && BR.tiles.free(p.links, on, a) && BR.tiles.free(p.links, on, b), 'tile pair not free'); on[a] = on[b] = false; } assert(!on.some(Boolean)); assert(p.pos.every((a, i) => p.pos.every((b, j) => i === j || a.z !== b.z || Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1)), 'tiles overlap'); }
    if (g === 'bake') { // two phones making the same moves must see the same board all the way through
      const go = () => { const B = BR.bake, st = B.start(p), r = BR.rng(seed); let pts = 0; assert(!B.runs(st.g).length); for (let t = 0; t < 25; t++) { const m = B.moves(st); if (!m.length) { B.mixUp(st); continue; } const [a, b] = r.pick(m); B.swap(st, a, b); let w = 0, x, at = [b, a]; while ((x = B.clear(st, ++w, at))) { at = null; pts += x.points; B.fall(st); assert(st.g.length === 56 && st.g.every(Boolean) && new Set(st.g.map(c => c.id)).size === 56); } assert(w > 1, 'legal move did nothing'); } return [pts, st.g]; };
      assert.deepEqual(go(), go()); }
    if (g === 'cage') { assert(BR.cage.check(p, p.sol).done); cages++; if (BR.cage.count(p) !== 1) multi++; }
    if (g === 'strike') { const r = BR.strike.lines(p, p.keep.map(x => !x)); assert([...r.rows, ...r.cols].every(Boolean)); }
    if (g === 'words') { assert(p.common.length >= 9 && p.common.every(w => p.all.includes(w))); assert(p.target <= p.common.reduce((s, w) => s + BR.words.points(w), 0)); }
    if (g === 'guess') assert(BR.words.dict().has(p.word));
    if (g === 'math') for (const q of p.qs) { assert.equal(eval(q.q.replace('−', '-').replace('×', '*').replace('÷', '/')), q.a); assert(q.opts.includes(q.a)); }
  }
}
assert.deepEqual(BR.guess.mark('allee', 'apple'), [2, 1, 0, 0, 2]);
// special cakes: 4 in a row, 5 in a row, a crossing, and a party cake swap
{ const B = BR.bake, mk = (cells) => { const st = B.start({ seed: 1, kinds: 7 }); st.g = st.g.map((_, i) => ({ id: i, k: (i % 7 + 2 * (i / 7 | 0)) % 5 + 1, s: '' })); for (const [i, k, s = ''] of cells) st.g[i] = { id: i, k, s }; st.id = 99; return st; };
  let st = mk([[0, 0], [1, 0], [2, 0], [3, 0]]), x = B.clear(st, 1, [2, 9]); assert.equal(x.points, 40); assert.deepEqual([st.g[2].k, st.g[2].s], [0, 'col']);
  st = mk([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]); B.clear(st, 1, [2, 9]); assert.equal(st.g[2].s, 'party');
  st = mk([[0, 0], [1, 0], [2, 0], [7, 0], [14, 0]]); B.clear(st, 1, [0, 7]); assert.equal(st.g[0].s, 'burst');
  st = mk([[0, -1, 'party']]); const k = st.g[1].k, n = st.g.filter(c => c.k === k).length; x = B.clear(st, 1, [0, 1]); assert(x.gone.length === n + 1);
  st = mk([[21, 0, 'row'], [22, 0], [23, 0]]); assert(B.clear(st, 1).gone.length === 7);
  st = mk([[21, 0, 'row'], [22, 0, 'col']]); assert(B.legal(st, 21, 22)); assert(B.clear(st, 1, [22, 21]).gone.length === 14); }
const J = BR.judge, race = {}, timed = { timed: 75 };
assert.equal(J(race, [{ id: 'a', r: { t: 900 } }, { id: 'b', r: null }], 200), undefined); assert.equal(J(race, [{ id: 'a', r: { t: 900 } }, { id: 'b', r: { t: 800 } }], 200), 'b');
assert.equal(J(race, [{ id: 'a', r: { out: true } }, { id: 'b', r: { out: true } }], 0), null); assert.equal(J(timed, [{ id: 'a', r: { t: 1, s: 4 } }, { id: 'b', r: { t: 1, s: 9 } }], 0), 'b');
// the second batch: one answer each, always finishable, same on both phones
if (!part || part === '2') for (let l = 1; l <= 40; l++) for (let k = 0; k < 6; k++) { const seed = l * 6151 + k * 3571;
  for (const g of ['zebra', 'case', 'crowd', 'globe', 'juice', 'laser', 'hive']) { const p = BR[g].create(seed, l); if (k < 2) assert.deepEqual(p, BR[g].create(seed, l), g + ' differs'); n++;
    if (g === 'zebra') { assert.equal(BR.zebra.count(p.n, p.k, p.clues), 1); const pos = p.sol.map(h => h.reduce((o, i, at) => (o[i] = at, o), [])); for (const c of p.clues) { const a = pos[c.a[0]][c.a[1]], b = c.b && pos[c.b[0]][c.b[1]]; assert({ same: a === b, not: a !== b, next: Math.abs(a - b) === 1, left: a === b - 1, before: a < b, at: a === c.at, notat: a !== c.at }[c.t], c.text); } }
    if (g === 'case') { const all = BR.case.worlds(p.n).filter(w => [...p.clues, ...p.words].every(q => BR.case.test(q, w))), a = p.answer; assert(all.length && all.every(w => w[2] === a.who && w[0][w[2]] === a.room && w[1][w[2]] === a.tool), 'case has two answers'); }
    if (g === 'crowd') for (const s of p.scenes) s.want.forEach((c, i) => { const m = s.who.filter(q => BR.critter.same(q.c, c)); assert(m.length === 1 && m[0].hit === i && m[0].x < s.w - 10 && m[0].y < s.h, 'crowd target'); });
    if (g === 'globe') { assert(p.fair && p.crew.filter(c => c.guilty).length === 1); for (const s of p.stops) assert(s.opts.includes(s.to) && new Set(s.opts).size === s.opts.length && !s.opts.includes(s.at) && s.clues.length === 3); const g = p.crew.find(c => c.guilty); assert.equal(p.crew.filter(c => p.hints.every(t => BR.critter.words(c.c).some(w => t === `The thief ${w}.`))).length, 1); assert(g); }
    if (g === 'hive') { const H = BR.hive, st = H.start(p); let t = 0; while (st.made < st.need && t++ < 600) { const pc = H.piece(st, st.n); if (!H.fits(st, pc)) { assert(H.sweep(st).length); continue; } const s = H.best(st, pc)[0]; assert(s.every(i => !st.g[i])); H.put(st, pc, s); assert(st.g.every((v, i) => (v === 9) === (p.g[i] === 9) && v !== 7 && v !== 8)); } assert(st.made >= st.need, 'hive level not finished'); }
    if (g === 'juice') { const t = p.t.map(q => q.slice()); for (const [a, b] of p.path) assert(BR.juice.pour(t, a, b) > 0); assert(BR.juice.done(t)); }
    if (g === 'laser') { const lit = m => p.stars.filter(i => BR.laser.trace(p, m).hit.has(i)).length; assert(lit(p.sol) === p.stars.length && lit(p.start) < p.stars.length); } } }
// hints: following them one after another must always finish the level
if (!part || part === '3') for (let l = 1; l <= 40; l += 3) { const s = l * 613, H = BR.hints;
  { const p = BR.cars.create(s, l), pos = p.cars.map(c => c.v ? c.y : c.x), x = p.cars.findIndex(c => c.id === 'X'); let k = 0; while (pos[x] !== 4) { const m = H.car(p.cars, pos); assert(m && ++k < 99, 'car hint'); pos[m[0]] = m[1]; } }
  { const p = BR.juice.create(s, l), t = p.t.map(g => g.slice()), known = new Map(); let k = 0; while (!BR.juice.done(t)) { const m = H.juice(t, known); assert(m && ++k < 300, 'juice hint'); BR.juice.pour(t, ...m); } }
  { const p = BR.tiles.create(s, l), on = p.pos.map(() => true); while (on.some(Boolean)) { const m = H.tile(p.links, on, p.face); assert(m, 'tile hint'); m.forEach(i => { on[i] = false; }); } }
  { const p = BR.laser.create(s, l), t = { ...p.start }; let k = 0; while (!p.stars.every(i => BR.laser.trace(p, t).hit.has(i))) { const i = H.laser(p, t); assert(i >= 0 && ++k < 99, 'laser hint'); t[i] = !t[i]; } }
  { const p = BR.case.create(s, l), f = H.facts(p).sure, a = p.answer; for (const j of [a.room, p.n + a.tool]) assert(f.some(q => q[0] === a.who && q[1] === j), 'case hint'); }
  assert(H.rope(BR.rope.create(s, l)), 'rope hint'); n++; }
// Juice Sort goes on to level 60: every deal can be finished, by its own answer and by hints
if (!part || part === '3') for (let l = 41; l <= 60; l++) for (let k = 0; k < 4; k++) { const s = l * 887 + k * 31, J = BR.juice, p = J.create(s, l), t = p.t.map(g => g.slice()), u = p.t.map(g => g.slice()), known = new Map(); n++; if (!k) assert.deepEqual(p, J.create(s, l)); assert(p.n === (l < 48 ? 11 : 12) && p.t.length === p.n + 2); for (let c = 0; c < p.n; c++) assert(p.t.flat().filter(q => q === c).length === 4); for (const [a, b] of p.path) assert(J.pour(t, a, b) > 0); assert(J.done(t)); let q = 0; while (!J.done(u)) { const m = BR.hints.juice(u, known); assert(m && ++q < 300, 'juice hint'); J.pour(u, ...m); } }
// Juice Sort past level 60 is a fixed list: right number of sips, no two alike, finishable by its own answer, by hints, and by hints after wandering off
if (!part || part === '3') { const J = BR.juice, seen = new Set(); let worst = 0;
  for (let l = 61; l <= J.levels; l++) { const p = J.create(1, l), cap = p.cap, copy = () => p.t.map(g => g.slice()), r = BR.rng(l); n++; assert.deepEqual(p, J.create(2, l)); assert(p.t.length === p.n + 2 && p.t.every(g => !g.length || g.length === cap)); for (let c = 0; c < p.n; c++) assert.equal(p.t.flat().filter(q => q === c).length, cap);
    const names = [], same = p.t.flat().map(c => (names.includes(c) || names.push(c), names.indexOf(c))).join(); assert(!seen.has(same)); seen.add(same);
    const t = copy(); for (const [a, b] of J.way(t, cap)) assert(J.pour(t, a, b, cap) > 0); assert(J.done(t, cap), 'juice level ' + l);
    for (let k = 0; k < 6; k++) { let u = copy(), q = 0, past = []; const known = new Map(); for (let s = 0; s < k * 6; s++) { const m = []; u.forEach((_, a) => u.forEach((_, b) => { if (J.can(u, a, b, cap)) m.push([a, b]); })); if (!m.length) break; past.push(u.map(g => g.slice())); J.pour(u, ...r.pick(m), cap); }
      while (!J.done(u, cap)) { const t0 = performance.now(), m = BR.hints.juice(u, known, cap); worst = Math.max(worst, performance.now() - t0); if (!m) { assert(past.length, 'juice hint stuck'); u = past.pop(); continue; } assert(++q < 400, 'juice hint'); assert(J.pour(u, ...m, cap) > 0); } } }
  console.log(`Juice Sort 61 to ${J.levels}: slowest single hint ${worst.toFixed(0)} ms.`); }
// Jelly Stack: same tank on both phones, the computer can finish it, and a rival's view survives the trip
if (!part || part === '3') { const S = BR.stack; let won = 0, runs = 0, chains = 0;
  for (let l = 1; l <= 40; l += 3) for (let k = 0; k < 3; k++) { const seed = l * 77 + k, p = S.create(seed, l); assert.deepEqual(p, S.create(seed, l)); n++;
    const go = (x = 0) => { const r = BR.rng(seed + x); let c = 0; const t = new S.Tank(p, (e, d) => { if (e === 'pop' && d.wave > 1) c++; }, p.solo), d = S.driver(t, S.PACE[2], r); while (t.time < 4e5 && t.phase !== 'won' && t.phase !== 'out') { d(20); t.tick(20); for (const i in t.g) if (t.g[i]) { const m = t.g[i].m; assert((!(m & 2) || t.g[+i + 1]?.m & 8) && (!(m & 4) || t.g[+i + 8]?.m & 1), 'jelly joined to nothing'); } } return [t.phase, t.time, t.stars, c, t]; };
    const a = go(), b = go(); assert.deepEqual(a.slice(0, 4), b.slice(0, 4)); runs++; chains += a[3]; if (Array.from({ length: 24 }, (_, x) => x).some(x => (x ? go(x) : a)[0] === 'won')) won++; const v = a[4].view(), r = S.readView(JSON.parse(JSON.stringify(v))); for (let i = 24; i < 136; i++) assert.equal(r.g[i]?.k, a[4].g[i]?.k); assert(JSON.stringify(v).length < 600); }
  assert(won === runs, 'levels nobody could finish: ' + won + '/' + runs); assert(chains > 5); assert.equal(S.readView({ b: 'x' }), null); assert(S.readView({ b: '..'.repeat(112), c: [99, 9, 9, 9] }).cur === null);
  const D = { duel: true }; assert.equal(BR.judge(D, [{ id: 'a', r: { out: true } }, { id: 'b', r: { p: 0 } }], 0), 'b'); assert.equal(BR.judge(D, [{ id: 'a', r: { p: 0 } }, { id: 'b', r: null }], 0), undefined); }
console.log(`${n} puzzles checked. Slowest to build: ${slow.toFixed(0)} ms. Cage grids with more than one answer: ${multi} of ${cages}.`);
