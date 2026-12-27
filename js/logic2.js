// Rules for the second batch of games: Zebra Street, Case Closed, Crowd Hunt, Globe Chase, Juice Sort, Laser Lab. No DOM.
(() => {
const BR = globalThis.BR, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const permute = n => { const o = [], go = (a, r) => r.length ? r.forEach((x, i) => go([...a, x], [...r.slice(0, i), ...r.slice(i + 1)])) : o.push(a); go([], [...Array(n).keys()]); return o; };
const PERMS = {}; const perms = n => PERMS[n] || (PERMS[n] = permute(n));

/* ---------- Zebra Street: who lives where, with what ---------- */
const CATS = [
  { id: 'home', name: 'House', is: 'lives in', not: 'does not live in', items: [['🟥', 'red'], ['🟦', 'blue'], ['🟩', 'green'], ['🟨', 'yellow'], ['🟪', 'purple'], ['🟧', 'orange']].map(([e, w]) => ({ e, s: `The ${w} house’s owner`, p: `the ${w} house`, n: w[0].toUpperCase() + w.slice(1), c: w })) },
  { id: 'job', name: 'Person', is: 'is', not: 'is not', items: [['👩‍🍳', 'chef'], ['👩‍🚀', 'astronaut'], ['👨‍🌾', 'farmer'], ['👩‍🎨', 'painter'], ['👨‍🚒', 'firefighter'], ['🧙', 'wizard']].map(([e, w]) => ({ e, s: `The ${w}`, p: `the ${w}`, n: w[0].toUpperCase() + w.slice(1) })) },
  { id: 'pet', name: 'Pet', is: 'has', not: 'does not have', items: [['🦓', 'zebra'], ['🐱', 'cat'], ['🐢', 'turtle'], ['🦜', 'parrot'], ['🐶', 'dog'], ['🐰', 'rabbit']].map(([e, w]) => ({ e, s: `The ${w}’s owner`, p: `the ${w}`, n: w[0].toUpperCase() + w.slice(1) })) },
  { id: 'food', name: 'Snack', is: 'eats', not: 'does not eat', items: [['🍕', 'pizza'], ['🍩', 'donuts'], ['🍉', 'melon'], ['🌮', 'tacos'], ['🍓', 'berries'], ['🧀', 'cheese']].map(([e, w]) => ({ e, s: `The one who eats ${w}`, p: w, n: w[0].toUpperCase() + w.slice(1) })) },
];
const zOk = (c, pa, pb) => { switch (c.t) { case 'same': return pa === pb; case 'not': return pa !== pb; case 'next': return Math.abs(pa - pb) === 1; case 'left': return pa === pb - 1; case 'before': return pa < pb; case 'at': return pa === c.at; case 'notat': return pa !== c.at; } };
BR.zebra = {
  count(n, k, clues, cap = 2) { // pos[cat][item] = house
    const own = Array.from({ length: k }, (_, c) => perms(n).filter(p => clues.every(q => q.a[0] !== c || (q.b && q.b[0] !== c) || zOk(q, p[q.a[1]], q.b && p[q.b[1]]))));
    const order = [...Array(k).keys()].sort((a, b) => own[a].length - own[b].length), got = []; let found = 0;
    const go = d => { if (d === k) { found++; return; } const c = order[d], rel = clues.filter(q => q.b && q.a[0] !== q.b[0] && ((q.a[0] === c && got[q.b[0]]) || (q.b[0] === c && got[q.a[0]]))); for (const p of own[c]) { got[c] = p; if (rel.every(q => zOk(q, got[q.a[0]][q.a[1]], got[q.b[0]][q.b[1]]))) go(d + 1); if (found >= cap) break; } got[c] = null; };
    go(0); return found;
  },
  text(cats, q) {
    const A = cats[q.a[0]], x = A.items[q.a[1]], B = q.b && cats[q.b[0]], y = q.b && B.items[q.b[1]], low = s => s[0].toLowerCase() + s.slice(1);
    return { same: () => `${x.s} ${B.is} ${y.p}`, not: () => `${x.s} ${B.not} ${y.p}`, next: () => `${x.s} lives next door to ${low(y.s)}`, left: () => `${x.s} lives just left of ${low(y.s)}`, before: () => `${x.s} lives somewhere left of ${low(y.s)}`, at: () => `${x.s} lives in house ${q.at + 1}`, notat: () => `${x.s} does not live in house ${q.at + 1}` }[q.t]() + '.';
  },
  create(seed, level) {
    const r = BR.rng(seed), n = level <= 5 ? 3 : level <= 24 ? 4 : 5, k = level <= 13 ? 3 : 4;
    const cats = CATS.slice(0, k).map(c => ({ id: c.id, name: c.name, is: c.is, not: c.not, items: r.shuffle(c.items).slice(0, n) })), pos = cats.map(() => r.pick(perms(n))), all = [];
    for (let a = 0; a < k; a++) for (let i = 0; i < n; i++) {
      all.push({ t: 'at', a: [a, i], at: pos[a][i], w: level < 8 ? 3 : 1 }); if (level > 3) all.push({ t: 'notat', a: [a, i], at: r.pick([...Array(n).keys()].filter(h => h !== pos[a][i])), w: 1 });
      for (let b = 0; b < k; b++) for (let j = 0; j < n; j++) { if (a === b && i === j) continue; const x = pos[a][i], y = pos[b][j]; if (a < b) all.push({ t: x === y ? 'same' : 'not', a: [a, i], b: [b, j], w: x === y ? (level < 18 ? 5 : 2) : .7 }); if (Math.abs(x - y) === 1 && (a < b || (a === b && i < j))) all.push({ t: 'next', a: [a, i], b: [b, j], w: 2 }); if (x === y - 1) all.push({ t: 'left', a: [a, i], b: [b, j], w: 1.5 }); if (x < y - 1) all.push({ t: 'before', a: [a, i], b: [b, j], w: 1 }); }
    }
    const pool = all.map(c => [Math.pow(r(), 1 / c.w), c]).sort((x, y) => y[0] - x[0]).map(x => { const { w, ...c } = x[1]; return c; }); let clues = [];
    for (const c of pool) { clues.push(c); if (clues.length >= n + k - 3 && BR.zebra.count(n, k, clues) === 1) break; }
    for (const c of clues.slice()) { const less = clues.filter(x => x !== c); if (BR.zebra.count(n, k, less) === 1) clues = less; }
    return { n, k, cats, sol: pos.map(p => { const h = []; p.forEach((at, i) => { h[at] = i; }); return h; }), clues: clues.map(c => ({ ...c, text: BR.zebra.text(cats, c) })) };
  },
};

/* ---------- Case Closed: who took it, where, with what ---------- */
const CAST = [['Dottie Marsh', 'dottie'], ['Rex Button', 'rex'], ['Olive Tart', 'olive'], ['Hugo Finch', 'hugo'], ['Pearl Socks', 'pearl'], ['Gus Pickle', 'gus'], ['Ivy Brass', 'ivy'], ['Otto Plum', 'otto']];
const ROOMS = [['🍳', 'kitchen'], ['📚', 'library'], ['🌷', 'garden'], ['🛁', 'bathroom'], ['🎹', 'music room'], ['🕸️', 'attic'], ['🍷', 'cellar']], TOOLS = [['🪜', 'ladder'], ['🧲', 'magnet'], ['🪢', 'rope'], ['🎣', 'fishing rod'], ['🔑', 'spare key'], ['🥄', 'giant spoon'], ['🧹', 'broom']];
const LOOT = [['🫖', 'golden teapot'], ['👑', 'paper crown'], ['🎂', 'birthday cake'], ['🦆', 'crystal duck'], ['🏆', 'silver trophy'], ['🧦', 'lucky socks'], ['🎻', 'tiny violin']], HAIR = ['red', 'black', 'blond', 'gray', 'brown'];
BR.case = {
  worlds(n) { const P = perms(n), o = []; for (const p of P) for (const i of P) for (let c = 0; c < n; c++) o.push([p, i, c]); return o; }, // [person -> room, person -> tool, thief]
  test(q, w, who) {
    const [p, i, c] = w; let v;
    switch (q.t) { case 'room': v = p[q.s] === q.x; break; case 'notroom': v = p[q.s] !== q.x; break; case 'tool': v = i[q.s] === q.x; break; case 'nottool': v = i[q.s] !== q.x; break; case 'pair': v = i[p.indexOf(q.x)] === q.y; break; case 'notpair': v = i[p.indexOf(q.x)] !== q.y; break;
      case 'roomlook': v = q.ok[p.indexOf(q.x)]; break; case 'toollook': v = q.ok[i.indexOf(q.x)]; break; case 'stole': v = p[c] === q.x; break; case 'used': v = i[c] === q.x; break; case 'looks': v = q.ok[c]; break; }
    return q.by === undefined || !q.lies ? !!v : !!v !== (c === q.by); // a speaker lies only when guilty
  },
  create(seed, level) { for (let k = 0; ; k++) { const p = BR.case.make(seed + k * 7717 >>> 0, level); if (p.solved) return p; } },
  make(seed, level) {
    const r = BR.rng(seed), n = level <= 7 ? 3 : level <= 26 ? 4 : 5, lies = level >= 14 || (level >= 5 && level <= 7), idx = [...Array(n).keys()];
    const cast = r.shuffle(CAST).slice(0, n), hair = r.shuffle(HAIR), people = cast.map(([name, id], i) => ({ name, id, first: name.split(' ')[0], hair: hair[i % (n > 3 ? n - 1 : n)], glasses: r() < .5, hat: r() < .5 })), rooms = r.shuffle(ROOMS).slice(0, n), tools = r.shuffle(TOOLS).slice(0, n), loot = r.pick(LOOT);
    const all = BR.case.worlds(n), truth = r.pick(all), [P, I, C] = truth, say = (q, me) => { const f = i => i === me ? 'I' : people[i].first, room = i => `the ${rooms[i][1]}`, tool = i => `the ${tools[i][1]}`;
      return { room: () => `${f(q.s)} ${'was'} in ${room(q.x)}`, notroom: () => `${f(q.s)} was never in ${room(q.x)}`, tool: () => `${f(q.s)} had ${tool(q.x)}`, nottool: () => `${f(q.s)} never touched ${tool(q.x)}`, pair: () => `Whoever was in ${room(q.x)} had ${tool(q.y)}`, notpair: () => `${tool(q.y)[0].toUpperCase() + tool(q.y).slice(1)} was not in ${room(q.x)}`, roomlook: () => `Whoever was in ${room(q.x)} ${q.look}`, toollook: () => `Whoever had ${tool(q.x)} ${q.look}`, stole: () => `The ${loot[1]} was taken from ${room(q.x)}`, used: () => `The thief used ${tool(q.x)}`, looks: () => `The thief ${q.look}` }[q.t]() + '.'; };
    const looks = i => { const o = [[`has ${people[i].hair} hair`, people.map(p => p.hair === people[i].hair)], [people[i].glasses ? 'wears glasses' : 'does not wear glasses', people.map(p => p.glasses === people[i].glasses)], [people[i].hat ? 'wears a hat' : 'does not wear a hat', people.map(p => p.hat === people[i].hat)]]; return o.filter(x => x[1].some(v => !v)); };
    const other = (v, m = n) => r.pick(idx.filter(x => x !== v)), facts = (s, straight) => [straight ? { t: 'room', s, x: P[s] } : { t: 'notroom', s, x: other(P[s]) }, straight ? { t: 'tool', s, x: I[s] } : { t: 'nottool', s, x: other(I[s]) }];
    const lie = s => r.pick([{ t: 'room', s, x: other(P[s]) }, { t: 'tool', s, x: other(I[s]) }, { t: 'notroom', s, x: P[s] }, { t: 'nottool', s, x: I[s] }]);
    let words = lies ? idx.map(by => { const s = r() < .65 ? by : other(by), q = by === C ? lie(s) : r.pick(facts(s, r() < .6)); return { ...q, by, lies: true }; }) : [];
    const pool = r.shuffle(idx.flatMap(s => { const L = looks(s), a = L.length && r.pick(L), b = L.length && r.pick(L); return [...facts(s, level < 10 || r() < .3), ...facts(s, false), { t: 'pair', x: P[s], y: I[s] }, { t: 'notpair', x: P[s], y: other(I[s]) }, ...(a ? [{ t: 'roomlook', x: P[s], look: a[0], ok: a[1] }, { t: 'toollook', x: I[s], look: b[0], ok: b[1] }] : [])]; }));
    const cl = looks(C), end = r.pick([{ t: 'stole', x: P[C] }, { t: 'used', x: I[C] }, ...(cl.length ? [{ t: 'looks', look: cl[0][0], ok: cl[0][1] }] : [])]);
    const solved = qs => { let a; for (const w of all) if (qs.every(q => BR.case.test(q, w))) { const k = w[2] * 100 + w[0][w[2]] * 10 + w[1][w[2]]; if (a === undefined) a = k; else if (a !== k) return false; } return a !== undefined; };
    let left = all.filter(w => BR.case.test(end, w) && words.every(q => BR.case.test(q, w))), clues = [end]; const uniq = l => new Set(l.map(w => w[2] * 100 + w[0][w[2]] * 10 + w[1][w[2]])).size;
    for (const q of pool) { if (uniq(left) === 1) break; const next = left.filter(w => BR.case.test(q, w)); if (next.length < left.length) { clues.push(q); left = next; } }
    if (uniq(left) !== 1) for (const s of idx) for (const q of facts(s, true)) if (uniq(left) !== 1) { const next = left.filter(w => BR.case.test(q, w)); if (next.length < left.length) { clues.push(q); left = next; } }
    for (const q of clues.slice(1)) { const less = clues.filter(x => x !== q); if (solved([...less, ...words])) clues = less; }
    return { n, people, rooms, tools, loot, lies, words: words.map(q => ({ ...q, text: say(q, q.by) })), clues: r.shuffle(clues).map(q => ({ ...q, text: say(q) })), answer: { who: C, room: P[C], tool: I[C] }, solved: solved([...clues, ...words]) };
  },
};

/* ---------- Critters: used by Crowd Hunt and as the crew in Globe Chase ---------- */
const KIND = ['fox', 'cat', 'bear', 'bunny', 'duck', 'frog', 'pig', 'mouse'], HAT = ['none', 'top', 'cap', 'beanie', 'party', 'crown'], WEAR = ['plain', 'dots', 'zig', 'vest'], CLOTH = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'teal', 'orange'];
BR.critter = {
  KIND, HAT, WEAR, CLOTH,
  random: r => ({ kind: r.pick(KIND), hat: r.pick(HAT), hatc: r.pick(CLOTH), wear: r.pick(WEAR), c: r.pick(CLOTH), c2: r.pick(CLOTH), scarf: r() < .3 ? r.pick(CLOTH) : '' }),
  same: (a, b) => a.kind === b.kind && a.hat === b.hat && (a.hat === 'none' || a.hatc === b.hatc) && a.c === b.c && a.scarf === b.scarf,
  STAR: { kind: 'fox', hat: 'top', hatc: 'green', wear: 'plain', c: 'purple', c2: 'yellow', scarf: 'yellow' }, // Biscuit, who is always hiding somewhere
  words(c) { return [`is a ${c.kind}`, c.hat === 'none' ? 'wears no hat' : `wears a ${c.hatc} ${{ top: 'top hat', cap: 'cap', beanie: 'beanie', party: 'party hat', crown: 'crown' }[c.hat]}`, `wears ${c.c}`, c.scarf ? `has a ${c.scarf} scarf` : 'has no scarf']; },
};
BR.crowd = {
  THEMES: ['beach', 'market', 'snow', 'fair', 'moon'],
  create(seed, level) {
    const r = BR.rng(seed), themes = r.shuffle(BR.crowd.THEMES), C = BR.critter;
    const scenes = [0, 1, 2].map(s => {
      const cols = Math.round(8 + level * .16), rows = Math.round(13 + level * .35), cw = 52, rh = 47, w = cols * cw + 40, h = rows * rh + 110, want = [C.STAR];
      if (level > 8 || s === 2) { let c; do c = C.random(r); while (c.kind === 'fox' || c.hat === 'none'); want.push(c); }
      const near = c => { const d = { ...c }; for (const k of r.shuffle(['kind', 'hat', 'hatc', 'c', 'scarf']).slice(0, level > 25 ? 1 : 2)) { do d[k] = k === 'kind' ? r.pick(KIND) : k === 'hat' ? r.pick(HAT) : k === 'scarf' ? r.pick(['', ...CLOTH]) : r.pick(CLOTH); while (d[k] === c[k]); } return d; };
      const spots = r.shuffle([...Array(cols * rows).keys()]).slice(0, Math.floor(cols * rows * .9)), fake = clamp(.06 + level * .008, .06, .36);
      const who = spots.map((at, i) => { const y = (at / cols) | 0, x = at % cols, home = i < want.length; let c; if (home) c = { ...want[i] }; else do c = r() < fake ? near(r.pick(want)) : C.random(r); while (want.some(t => C.same(t, c))); return { x: Math.round(28 + x * cw + (y % 2 ? 24 : 0) + r() * 12), y: Math.round(100 + y * rh + r() * 14), c, flip: r() < .5, hit: home ? i : -1, bag: !home && r() < .25 ? r.pick(['balloon', 'icecream', 'flag']) : '' }; });
      // Nobody stands right in front of someone you have to find.
      for (const t of who.filter(q => q.hit >= 0)) for (const o of who) if (o !== t && o.hit < 0 && o.y > t.y && o.y - t.y < 52 && Math.abs(o.x - t.x) < 34) o.gone = true;
      return { theme: themes[s], w, h, want, who: who.filter(q => !q.gone).sort((a, b) => a.y - b.y), deco: Array.from({ length: 5 + (rows >> 1) }, () => [Math.round(r() * w), Math.round(80 + r() * (h - 120)), r.int(4)]) };
    });
    return { scenes };
  },
};

/* ---------- Globe Chase ---------- */
const TAKEN = ['the hands of a famous clock', 'a very old cheese', 'the world’s longest noodle', 'a singing statue', 'the moon’s spare key', 'a museum’s biggest diamond', 'the last page of a famous book', 'a champion pigeon'];
const CREW = ['Slick Nibbles', 'Madam Mudge', 'Count Crumbs', 'Dizzy Lint', 'Baron Bubbles', 'Tilly Tiptoe', 'Professor Snag', 'Lady Lopsided'], SEEN = ['A baker', 'A pilot', 'A taxi driver', 'A librarian', 'A street musician', 'A hotel clerk', 'A florist', 'A ferry captain', 'A museum guard', 'A newspaper seller'];
BR.globe = {
  create(seed, level) {
    const r = BR.rng(seed), W = BR.world, hops = level <= 8 ? 3 : level <= 22 ? 4 : 5, opts = level <= 6 ? 3 : 4, top = level <= 8 ? 1 : level <= 20 ? 2 : 3, C = BR.critter;
    const can = W.filter(c => c.tier <= top), late = can.filter(c => c.now), route = [r.pick(can)];
    while (route.length <= hops) { const c = r.pick(r() < .5 ? late : can); if (!route.includes(c)) route.push(c); } // half the trail goes through 2026 news
    const id = c => W.indexOf(c), crew = [], thief = {}, stops = route.slice(0, -1).map((c, i) => {
      const to = route[i + 1], old = r.shuffle(to.facts), said = (to.now ? [{ t: to.now, now: true }, ...old.map(t => ({ t }))] : old.map(t => ({ t }))).slice(0, 3), who = r.shuffle(SEEN);
      const wrong = r.shuffle(can.filter(x => x !== to && x !== c)).slice(0, opts - 1); return { at: id(c), to: id(to), opts: r.shuffle([to, ...wrong]).map(id), clues: r.shuffle(said).map((q, k) => ({ who: who[k], text: `They ${q.t}.`, now: !!q.now })) };
    });
    const size = level <= 10 ? 4 : 6, base = C.random(r); if (base.hat === 'none') base.hat = 'cap'; crew.push(base);
    while (crew.length < size) { const d = { ...base }, k = r.pick(['kind', 'hatc', 'c', 'scarf']), k2 = r.pick(['kind', 'hat', 'hatc', 'c', 'scarf']); for (const q of new Set([k, k2])) d[q] = q === 'kind' ? r.pick(KIND) : q === 'hat' ? r.pick(HAT.slice(1)) : q === 'scarf' ? r.pick(['', ...CLOTH]) : r.pick(CLOTH); if (!crew.some(x => C.words(x).join() === C.words(d).join())) crew.push(d); }
    // Hints about the thief, picked so they leave exactly one suspect.
    const say = C.words(base), hints = []; let left = crew.slice(1); for (const i of r.shuffle([0, 1, 2, 3])) { const l = left.filter(x => C.words(x)[i] === say[i]); if (l.length < left.length) { hints.push(say[i]); left = l; } }
    const names = r.shuffle(CREW), line = r.shuffle(crew.map((c, i) => ({ c, name: names[i], guilty: i === 0 })));
    return { loot: r.pick(TAKEN), stops, end: id(route[hops]), hints: hints.map(t => `The thief ${t}.`), crew: line, fair: left.length === 0 };
  },
};

/* ---------- Juice Sort: pour until every glass is one color ---------- */
BR.juice = {
  SIZE: 4,
  can(t, a, b, cap = 4) { if (a === b || !t[a].length || t[b].length >= cap) return 0; const c = t[a].at(-1); if (t[b].length && t[b].at(-1) !== c) return 0; let n = 0; while (n < t[a].length && t[a].at(-1 - n) === c) n++; return Math.min(n, cap - t[b].length); },
  done: (t, cap = 4) => t.every(g => !g.length || (g.length === cap && g.every(c => c === g[0]))),
  pour(t, a, b, cap = 4) { const n = BR.juice.can(t, a, b, cap); for (let i = 0; i < n; i++) t[b].push(t[a].pop()); return n; },
  solve(start, cap = 40000) {
    const seen = new Set(); let steps = 0; const J = BR.juice, path = [], one = g => g.every(c => c === g[0]);
    const go = t => {
      if (J.done(t)) return true; if (++steps > cap) return false; const k = t.map(g => g.join('.')).sort().join('|'); if (seen.has(k)) return false; seen.add(k); let empty = false;
      const mv = []; for (let a = 0; a < t.length; a++) { if (!t[a].length || (t[a].length === 4 && one(t[a]))) continue; empty = false; for (let b = 0; b < t.length; b++) { const n = J.can(t, a, b); if (!n) continue; if (!t[b].length) { if (empty || one(t[a])) continue; empty = true; } mv.push([a, b, (t[b].length ? 2 : 0) + (n === t[a].length ? 1 : 0)]); } }
      for (const [a, b] of mv.sort((x, y) => y[2] - x[2])) { const u = t.map(g => g.slice()); J.pour(u, a, b); path.push([a, b]); if (go(u)) return true; path.pop(); } return false;
    };
    return go(start) ? path : null;
  },
  // How often careless pouring still wins: lower means a harder deal.
  luck(start, r, tries = 60) {
    let won = 0; const J = BR.juice, one = g => g.every(c => c === g[0]); for (let k = 0; k < tries; k++) { const t = start.map(g => g.slice()); for (let s = 0; s < 120; s++) { const mv = []; t.forEach((g, a) => { if (!g.length || (g.length === 4 && one(g))) return; t.forEach((h, b) => { if (J.can(t, a, b) && !(one(g) && !h.length)) mv.push([a, b]); }); }); if (!mv.length) break; const join = mv.filter(m => t[m[1]].length); J.pour(t, ...r.pick(join.length ? join : mv)); } if (J.done(t)) won++; } return won;
  },
  create(seed, level) {
    if (level > 40) { // more colors than before, and the meanest of several deals: more deals to choose from as levels go up
      let best = null, top = 1e9; for (let k = 0; k < 2 + Math.floor((level - 41) / 2); k++) { const p = BR.juice.deal(seed + k * 7919 >>> 0, level < 48 ? 11 : 12), v = BR.juice.luck(p.t, BR.rng(seed + k)); if (v < top) { top = v; best = p; } } return best;
    }
    return BR.juice.deal(seed, clamp(3 + Math.floor(level / 5), 3, 10));
  },
  deal(seed, n) {
    const r = BR.rng(seed);
    for (;;) { const all = r.shuffle(Array.from({ length: n * 4 }, (_, i) => i % n)), t = Array.from({ length: n }, (_, i) => all.slice(i * 4, i * 4 + 4)); if (t.some(g => g.every(c => c === g[0]))) continue; t.push([], []); const path = BR.juice.solve(t); if (path) return { n, t, path }; }
  },
};

/* ---------- Laser Lab: turn mirrors so every crystal is lit ---------- */
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], SLASH = [1, 0, 3, 2], BACK = [3, 2, 1, 0]; // up right down left
BR.laser = {
  trace(p, turned) { // walks each beam; returns its corner points and the cells it passes
    const hit = new Set(), beams = [];
    for (const s of p.lamps) { const q = [[s.x, s.y, s.d]], seen = new Set(); while (q.length) { let [x, y, d] = q.pop(); const pts = [[x, y]]; for (;;) {
      x += DX[d]; y += DY[d]; if (x < 0 || y < 0 || x >= p.n || y >= p.n) { pts.push([x - DX[d] * .5, y - DY[d] * .5]); break; } const i = y * p.n + x, c = p.g[i], k = i * 4 + d; if (c === '#' || c === 'L') { pts.push([x - DX[d] * .5, y - DY[d] * .5]); break; } if (seen.has(k)) { pts.push([x, y]); break; } seen.add(k); if (c === '*') hit.add(i);
      if (c === 'M' || c === 'S') { pts.push([x, y]); const nd = (turned[i] ? BACK : SLASH)[d]; if (c === 'S') q.push([x, y, d]); d = nd; }
    } beams.push({ pts, c: s.c }); } }
    return { hit, beams };
  },
  create(seed, level) {
    const r = BR.rng(seed), n = level <= 6 ? 5 : level <= 18 ? 6 : level <= 30 ? 7 : 8, lamps = level <= 10 ? 1 : level <= 26 ? 2 : 3, bends = clamp(3 + Math.floor(level / 7), 3, 7), split = level >= 16;
    for (;;) {
      const g = Array(n * n).fill('.'), sol = {}, L = [], used = new Set(); let ok = true, splits = 0;
      for (let l = 0; l < lamps && ok; l++) {
        const side = r.int(4), a = r.int(n); let x = side === 1 ? 0 : side === 3 ? n - 1 : a, y = side === 2 ? 0 : side === 0 ? n - 1 : a, d = side, at = y * n + x; if (g[at] !== '.' || used.has(at)) { ok = false; break; } g[at] = 'L'; L.push({ x, y, d, c: l });
        let b = 0, stars = 0; for (let leg = 0; leg <= bends; leg++) {
          const run = []; let X = x + DX[d], Y = y + DY[d]; while (X >= 0 && Y >= 0 && X < n && Y < n && g[Y * n + X] === '.') { run.push([X, Y]); X += DX[d]; Y += DY[d]; } if (!run.length) break;
          const len = 1 + r.int(run.length), end = run[len - 1], i = end[1] * n + end[0], free = run.slice(0, len - 1).filter(([p, q]) => !used.has(q * n + p)); if (free.length && r() < .55) { const [p, q] = r.pick(free); g[q * n + p] = '*'; stars++; } run.slice(0, len).forEach(([p, q]) => used.add(q * n + p));
          if (leg === bends || len < 1) { if (g[i] === '.') { g[i] = '*'; stars++; } break; } if (g[i] !== '.' || [...run.slice(0, len - 1)].some(([p, q]) => q * n + p === i)) break; const back = r() < .5; g[i] = 'M'; sol[i] = back; d = (back ? BACK : SLASH)[d]; [x, y] = end; b++;
        }
        if (b < Math.min(2, bends) || !stars) ok = false;
      }
      if (!ok) continue; const p = { n, g, lamps: L };
      for (const i of r.shuffle([...Array(n * n).keys()])) { if (g[i] !== '.' || used.has(i)) continue; const q = r(); if (q < .16 + level * .003) { g[i] = 'M'; sol[i] = r() < .5; } else if (q < .24) g[i] = '#'; }
      if (split) for (const i of r.shuffle(Object.keys(sol).map(Number))) { if (splits > level / 16) break; g[i] = 'S'; const t = BR.laser.trace(p, sol), extra = t.beams.length > L.length; if (extra) splits++; else g[i] = 'M'; }
      const stars = g.map((c, i) => c === '*' ? i : -1).filter(i => i >= 0), lit = BR.laser.trace(p, sol).hit; if (stars.length < 2 || !stars.every(i => lit.has(i))) continue;
      for (let t = 0; t < 20; t++) { const start = {}; for (const i in sol) start[i] = r() < .5; if (stars.filter(i => BR.laser.trace(p, start).hit.has(i)).length <= stars.length / 3) return { ...p, start, sol, stars }; }
    }
  },
};

/* ---------- Seven Hive: drop number tiles on a honeycomb, three touching matches melt into the next number, make 7s ---------- */
const HD = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]; // the six directions, clockwise from the right
const HC7 = []; for (let r = -2; r <= 2; r++) for (let q = -2; q <= 2; q++) if (Math.abs(q + r) <= 2) HC7.push([q, r]);
const HN = HC7.map(([q, r]) => HD.map(([a, b]) => HC7.findIndex(([x, y]) => x === q + a && y === r + b)));
BR.hive = {
  cells: HC7, next: HN, WALL: 9,
  create(seed, level) {
    const r = BR.rng(seed), low = level <= 4 ? 4 : level <= 12 ? 3 : level <= 26 ? 2 : 1, need = level <= 2 ? 1 : level <= 8 ? 2 : level <= 12 ? 3 : level <= 19 ? 1 : level <= 26 ? 2 : level <= 34 ? 1 : 2;
    const walls = level <= 6 ? 0 : level <= 20 ? 1 : level <= 32 ? 2 : 3, g = Array(19).fill(0), at = r.shuffle([...Array(19).keys()].filter(i => i !== 9));
    for (let i = 0; i < walls; i++) g[at.pop()] = 9; for (let i = 0; i < 4; i++) g[at.pop()] = low + i % 2;
    return { seed, low, need, g };
  },
  start: p => ({ g: p.g.slice(), low: p.low, need: p.need, seed: p.seed, n: 0, top: p.low + 1, made: 0 }),
  // Piece number k. Same rolls on every phone; the numbers climb as you build higher ones.
  piece(st, k) { const r = BR.rng((st.seed ^ Math.imul(k + 1, 0x9E3779B1)) >>> 0); r(); const two = r() < .62, v = () => st.low + Math.floor(Math.pow(r(), 1.25) * (Math.min(st.top, 6) - st.low + 1)); return two ? [v(), v()] : [v()]; },
  spot(st, pc, i, d) { if (i < 0 || st.g[i]) return null; if (pc.length === 1) return [i]; const j = HN[i][d]; return j < 0 || st.g[j] ? null : [i, j]; },
  fits(st, pc) { return st.g.some((_, i) => HN[i].some((_, d) => BR.hive.spot(st, pc, i, d))); },
  group(g, i) { const v = g[i], q = [i], on = new Set(q); while (q.length) for (const j of HN[q.pop()]) if (j >= 0 && g[j] === v && !on.has(j)) { on.add(j); q.push(j); } return [...on]; },
  put(st, pc, spot) { // drops the piece and melts matches, lowest number first; returns each step for the screen to show
    const g = st.g, out = []; spot.forEach((c, k) => { g[c] = pc[k]; });
    for (;;) { const c = spot.filter(i => g[i] && g[i] < 7).sort((a, b) => g[a] - g[b]).find(i => BR.hive.group(g, i).length >= 3); if (c === undefined) break;
      const from = BR.hive.group(g, c), v = g[c] + 1; from.forEach(i => { g[i] = 0; }); const step = { at: c, from, v }; if (v === 7) { st.made++; step.boom = HN[c].filter(i => i >= 0 && g[i] && g[i] !== 9); step.boom.forEach(i => { g[i] = 0; }); } else { g[c] = v; st.top = Math.max(st.top, v); } step.g = g.slice(); out.push(step); if (st.made >= st.need) break; }
    st.n++; return out;
  },
  sweep(st) { const g = st.g, gone = g.map((v, i) => [v, i]).filter(([v]) => v && v !== 9).sort((a, b) => a[0] - b[0]).slice(0, 6).map(q => q[1]); gone.forEach(i => { g[i] = 0; }); return gone; }, // full board: the six lowest go
  best(st, pc) { // a simple greedy player, used by the tests to be sure every level can be finished
    let top = -1e9, mv; st.g.forEach((_, i) => { for (let d = 0; d < (pc.length > 1 ? 6 : 1); d++) { const s = BR.hive.spot(st, pc, i, d); if (!s) continue; const t = { ...st, g: st.g.slice() }; const steps = BR.hive.put(t, pc, s); let v = (t.made - st.made) * 500 + steps.reduce((a, q) => a + q.v * 4, 0) + t.g.filter(x => !x).length * 5; t.g.forEach((x, a) => { if (x && x !== 9) HN[a].forEach(b => { if (b >= 0 && t.g[b] !== 9 && t.g[b]) v += t.g[b] === x ? 4 : Math.abs(t.g[b] - x) === 1 ? 1 : -.5; }); }); if (v > top) { top = v; mv = [s, i, d]; } } }); return mv;
  },
};
})();
