// Works out the next good step for the Hint button, from wherever the player is now. No screen code here.
(() => {
const BR = globalThis.BR;
BR.hints = {
  // Rope Drop: when to cut which rope. Tries many plans and keeps the one that forgives the worst timing.
  rope(L) {
    const R = BR.rope, r = BR.rng(77), t0 = performance.now(), win = (pl, d) => { const s = R.start(L); for (let i = 0; i < 960 && s.state === 'play'; i++) { for (const [k, t] of pl) if (s.t >= t + d) s.ropes[k].cut = true; R.step(L, s); } return s.state === 'won'; };
    let best = null, top = -1; for (let k = 0; k < 6000 && (top < 0 || k < 500); k++) { if (performance.now() - t0 > (top < 0 ? 2500 : 350)) break; const pl = r.shuffle(L.ropes.map((_, i) => i)).slice(0, 1 + r.int(L.ropes.length)).map(i => [i, .7 + r() * 3.1]).sort((a, b) => a[1] - b[1]); if (!win(pl, 0)) continue; let n = 0; for (const d of [.03, .06, .1, .15, .2]) { if (!win(pl, d) || !win(pl, -d)) break; n++; } if (n > top) { top = n; best = pl; if (n === 5) break; } } return best;
  },
  car(cars, pos) { const now = cars.map((c, i) => ({ ...c, [c.v ? 'y' : 'x']: pos[i] })), m = BR.cars.solve(now, 3e5); return m && m.length ? [cars.findIndex(c => c.id === m[0][0]), m[0][1]] : null; },
  // Mahjong: a pair that still leaves a way to clear everything, or null at a dead end.
  tile(links, on, face, tries = 400) {
    const T = BR.tiles, r = BR.rng(5), t0 = performance.now(); for (let k = 0; k < tries && performance.now() - t0 < 250; k++) { const o = on.slice(); let first = null; for (;;) { const ps = T.pairs(links, o, face); if (!ps.length) break; const all = f => o.filter((v, i) => v && face[i] === f).length, safe = ps.find(([a]) => { const n = ps.filter(([c]) => face[c] === face[a]).length, m = all(face[a]); return m === 2 || (m === 4 && n === 6); }), p = safe || r.pick(ps); first = first || p; o[p[0]] = o[p[1]] = false; } if (!o.some(Boolean)) return first; } return null;
  },
  bake(st) { const B = BR.bake; let top = -1, best = null; for (const [a, b] of B.moves(st)) { const c = { ...st, g: st.g.map(q => ({ ...q })) }; B.swap(c, a, b); const q = B.clear(c, 1, [b, a]), v = q ? q.points + q.made.length * 40 : 0; if (v > top) { top = v; best = [a, b]; } } return best; },
  // Juice Sort: remembers a whole way home, so hints taken one after another always finish.
  juice(t, known, cap = 4) { const key = q => q.map(g => g.join()).join('|'); if (!known.has(key(t))) { const path = BR.juice.way(t, cap, known.dead ??= new Set()); if (!path) return null; const q = t.map(g => g.slice()); for (const m of path) { known.set(key(q), m); BR.juice.pour(q, ...m, cap); } } return known.get(key(t)); },
  // Case Closed: everything the clues prove. facts: [person, column], with rooms first and then tools.
  facts(p) { const all = BR.case.worlds(p.n).filter(w => [...p.clues, ...p.words].every(q => BR.case.test(q, w))), out = [], can = new Set(); for (const w of all) for (let i = 0; i < p.n; i++) { can.add(i + ',' + w[0][i]); can.add(i + ',' + (p.n + w[1][i])); } for (let i = 0; i < p.n; i++) for (const o of [0, p.n]) { const j = [...Array(p.n).keys()].filter(q => can.has(i + ',' + (o + q))); if (j.length === 1) out.push([i, o + j[0]]); } return { can, sure: out.sort((a, b) => (a[0] === p.answer.who) - (b[0] === p.answer.who)) }; },
  laser(p, turned) { const seen = []; BR.laser.trace(p, p.sol).beams.forEach(b => b.pts.forEach(([x, y]) => { const i = y * p.n + x; if (Number.isInteger(x) && Number.isInteger(y) && p.sol[i] !== undefined) seen.push(i); })); const off = i => !!turned[i] !== !!p.sol[i], i = seen.find(off) ?? Object.keys(p.sol).map(Number).find(off); return i ?? -1; },
};
})();
