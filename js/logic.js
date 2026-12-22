// Puzzle rules and generators. No DOM here, so Node can run it too (tools/ and tests).
// Everything is driven by a seed, so every phone in a match builds the same puzzle.
(() => {
const BR = globalThis.BR = globalThis.BR || {};

BR.rng = seed => {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n);
  f.pick = a => a[f.int(a.length)];
  f.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = f.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return f;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Slot in an easy-to-hard bank for a level, with some spread so the same level differs by seed.
const bankPick = (bank, level, r) => {
  const c = clamp((level - 1) / 39, 0, 1) * (bank.length - 1);
  return bank[clamp(Math.round(c + (r() - 0.5) * 6), 0, bank.length - 1)];
};

/* ---------- Marble Fit ---------- */
const W = 11, H = 5;
const PIECES = {
  A: [[0,0],[0,1],[0,2],[1,2]], B: [[0,0],[1,0],[0,1],[1,1],[0,2]], C: [[0,0],[0,1],[0,2],[0,3],[1,3]],
  D: [[0,0],[0,1],[0,2],[0,3],[1,1]], E: [[0,0],[0,1],[1,1],[1,2],[1,3]], F: [[0,0],[0,1],[1,1]],
  G: [[0,0],[0,1],[0,2],[1,2],[2,2]], H: [[0,0],[0,1],[1,1],[1,2],[2,2]], I: [[0,0],[0,1],[1,1],[2,1],[2,0]],
  J: [[0,0],[0,1],[0,2],[0,3]], K: [[0,0],[1,0],[0,1],[1,1]], L: [[1,0],[0,1],[1,1],[2,1],[1,2]],
};
const norm = c => { const mx = Math.min(...c.map(p => p[0])), my = Math.min(...c.map(p => p[1])); return c.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const rot = c => norm(c.map(([x, y]) => [-y, x]));
const flip = c => norm(c.map(([x, y]) => [-x, y]));
const orients = c => { const out = new Map(); let p = norm(c); for (let f = 0; f < 2; f++) { for (let i = 0; i < 4; i++) { out.set(JSON.stringify(p), p); p = rot(p); } p = flip(p); } return [...out.values()]; };
BR.marble = {
  W, H, PIECES, norm, rot, flip, orients,
  create(seed, level) {
    const r = BR.rng(seed);
    let s = r.pick(BR.banks.marble);
    if (r() < 0.5) s = s.match(/.{11}/g).map(x => [...x].reverse().join('')).join('');
    if (r() < 0.5) s = s.match(/.{11}/g).reverse().join('');
    const n = clamp(2 + Math.floor(level * 0.3), 2, 12);
    // Lift out a touching cluster of pieces: gaps that touch are what makes it a puzzle.
    const out = [r.pick([...new Set(s)])];
    while (out.length < n) {
      const near = new Set();
      for (let i = 0; i < 55; i++) if (out.includes(s[i])) for (const j of nb(i)) if (!out.includes(s[j])) near.add(s[j]);
      out.push(r.pick([...near].sort()));
    }
    const tray = out.sort().map(id => { let c = r.pick(orients(PIECES[id])); return { id, cells: c }; });
    return { fixed: [...s].map(c => out.includes(c) ? '' : c), tray: r.shuffle(tray), solution: s };
  },
};
const nb = i => { const x = i % W, y = (i / W) | 0, o = []; if (x) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (y) o.push(i - W); if (y < H - 1) o.push(i + W); return o; };

/* ---------- Car Jam: 36-char board, X is your car, exit on the right of its row ---------- */
BR.cars = {
  parse(s) {
    const m = {};
    [...s].forEach((c, i) => { if (c !== '.') (m[c] = m[c] || []).push(i); });
    return Object.keys(m).sort().map(id => { const a = m[id], v = a[1] - a[0] === 6; return { id, v, len: a.length, x: a[0] % 6, y: (a[0] / 6) | 0 }; });
  },
  // Breadth-first solve; one slide of any length is one move. Returns the list of moves or null.
  solve(cars, cap = 60000) {
    const n = cars.length, key = p => p.join(''), xi = cars.findIndex(c => c.id === 'X');
    const start = cars.map(c => c.v ? c.y : c.x), seen = new Map([[key(start), null]]);
    let q = [start];
    while (q.length) {
      const nq = [];
      for (const p of q) {
        const g = new Uint8Array(36);
        for (let i = 0; i < n; i++) { const c = cars[i]; for (let k = 0; k < c.len; k++) g[c.v ? (p[i] + k) * 6 + c.x : c.y * 6 + p[i] + k] = 1; }
        for (let i = 0; i < n; i++) {
          const c = cars[i], at = t => g[c.v ? t * 6 + c.x : c.y * 6 + t];
          for (const d of [-1, 1]) for (let t = p[i] + d; t >= 0 && t + c.len <= 6 && !at(d < 0 ? t : t + c.len - 1); t += d) {
            const np = p.slice(); np[i] = t; const k = key(np);
            if (seen.has(k)) continue;
            seen.set(k, { prev: key(p), i, t });
            if (i === xi && t === 4) { const path = []; let kk = k; while (seen.get(kk)) { const e = seen.get(kk); path.push([cars[e.i].id, e.t]); kk = e.prev; } return path.reverse(); }
            nq.push(np);
          }
        }
        if (seen.size > cap) return null;
      }
      q = nq;
    }
    return null;
  },
  create(seed, level) {
    const r = BR.rng(seed); let [s, best] = bankPick(BR.banks.cars, level, r);
    if (r() < 0.5) s = s.match(/.{6}/g).reverse().join('');
    return { cars: BR.cars.parse(s), best };
  },
};

/* ---------- Word games ---------- */
const canMake = (w, rack) => { const a = [...rack]; for (const c of w) { const i = a.indexOf(c); if (i < 0) return false; a.splice(i, 1); } return true; };
let dict;
BR.words = {
  dict: () => dict || (dict = new Set(BR.banks.dict.split(' '))),
  canMake,
  create(seed, level) {
    const r = BR.rng(seed), racks = BR.banks.racks;
    // Racks are sorted from most findable words to fewest.
    const c = clamp((level - 1) / 39, 0, 1) * (racks.length - 40), rack = racks[Math.floor(c) + r.int(40)];
    const all = [...BR.words.dict()].filter(w => canMake(w, rack));
    const common = all.filter(w => BR.words.common().has(w));
    let letters = r.shuffle([...rack]); if (letters.join('') === rack) letters.reverse();
    const max = common.reduce((s, w) => s + BR.words.points(w), 0);
    return { letters, all, common, target: clamp(Math.round(max * clamp(0.3 + level * 0.01, 0.3, 0.65)), 3, 40) };
  },
  common: () => BR.words._c || (BR.words._c = new Set(BR.banks.common.split(' '))),
  points: w => ({ 3: 1, 4: 2, 5: 5 })[w.length] || 0,
};
BR.guess = {
  create(seed, level) {
    const r = BR.rng(seed), a = BR.banks.answers, tier = clamp(level / 40, 0.12, 1), n = Math.floor(a.length * tier);
    const word = a[r.int(n)], give = level <= 3 ? 2 : level <= 8 ? 1 : 0;
    return { word, given: r.shuffle([0, 1, 2, 3, 4]).slice(0, give) };
  },
  mark(g, w) {
    const res = Array(5).fill(0), left = {};
    for (let i = 0; i < 5; i++) if (g[i] === w[i]) res[i] = 2; else left[w[i]] = (left[w[i]] || 0) + 1;
    for (let i = 0; i < 5; i++) if (!res[i] && left[g[i]]) { res[i] = 1; left[g[i]]--; }
    return res;
  },
};

/* ---------- Cage Numbers: 1..n once per row and column, cages add up ---------- */
BR.cage = {
  create(seed, level) {
    const r = BR.rng(seed), n = level <= 3 ? 3 : level <= 12 ? 4 : level <= 26 ? 5 : 6;
    let best;
    for (let t = 0; t < 40; t++) {
      const rows = r.shuffle([...Array(n).keys()]), cols = r.shuffle([...Array(n).keys()]), sym = r.shuffle([...Array(n).keys()]);
      const sol = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) sol.push(sym[(rows[y] + cols[x]) % n] + 1);
      const cageOf = Array(n * n).fill(-1), cages = [];
      for (const i of r.shuffle([...Array(n * n).keys()])) {
        if (cageOf[i] >= 0) continue;
        const cells = [i]; cageOf[i] = cages.length;
        const want = r() < 0.12 ? 1 : 2 + r.int(level > 8 ? 3 : 2);
        while (cells.length < want) {
          const opt = [];
          for (const c of cells) { const x = c % n, y = (c / n) | 0; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && b >= 0 && a < n && b < n && cageOf[b * n + a] < 0) opt.push(b * n + a); }
          if (!opt.length) break;
          const c = r.pick(opt); cageOf[c] = cages.length; cells.push(c);
        }
        cages.push({ cells: cells.sort((a, b) => a - b), sum: cells.reduce((s, c) => s + sol[c], 0) });
      }
      const p = { n, cages, cageOf, sol };
      best = best || p;
      if (BR.cage.count(p) === 1) return p;
    }
    return best;
  },
  count(p, cap = 60000) { // number of solutions, stopping at 2
    const { n, cages, cageOf } = p, g = Array(n * n).fill(0), row = Array(n).fill(0), col = Array(n).fill(0), left = cages.map(c => c.sum), rem = cages.map(c => c.cells.length);
    let found = 0, steps = 0;
    const go = i => {
      if (found > 1 || ++steps > cap) return;
      if (i === n * n) { found++; return; }
      const x = i % n, y = (i / n) | 0, c = cageOf[i];
      for (let v = 1; v <= n; v++) {
        const b = 1 << v; if (row[y] & b || col[x] & b) continue;
        const l = left[c] - v, m = rem[c] - 1; if (m === 0 ? l !== 0 : l < m || l > m * n) continue;
        row[y] |= b; col[x] |= b; left[c] = l; rem[c] = m; go(i + 1); row[y] ^= b; col[x] ^= b; left[c] = l + v; rem[c] = m + 1;
      }
    };
    go(0); return steps > cap ? 2 : found;
  },
  // Cells that break a rule, and whether the board is complete and right.
  check(p, g) {
    const { n, cages } = p, bad = new Set();
    for (let i = 0; i < n * n; i++) for (let j = i + 1; j < n * n; j++) if (g[i] && g[i] === g[j] && (i % n === j % n || ((i / n) | 0) === ((j / n) | 0))) { bad.add(i); bad.add(j); }
    for (const c of cages) { const s = c.cells.reduce((a, i) => a + g[i], 0), full = c.cells.every(i => g[i]); if (s > c.sum || (full && s !== c.sum)) c.cells.forEach(i => bad.add(i)); }
    return { bad, done: g.every(Boolean) && !bad.size };
  },
};

/* ---------- Sum Strike: strike out numbers until every line adds up ---------- */
BR.strike = {
  create(seed, level) {
    const r = BR.rng(seed), n = level <= 3 ? 3 : level <= 10 ? 4 : level <= 20 ? 5 : level <= 32 ? 6 : 7;
    const g = Array.from({ length: n * n }, () => 1 + r.int(9));
    const keep = g.map(() => r() < 0.6);
    for (let k = 0; k < n; k++) { // every line keeps something and strikes something
      const row = [...Array(n).keys()].map(x => k * n + x);
      if (!row.some(i => keep[i])) keep[r.pick(row)] = true;
      if (row.every(i => keep[i])) keep[r.pick(row)] = false;
    }
    const sum = f => g.reduce((s, v, i) => s + (keep[i] && f(i) ? v : 0), 0);
    return { n, g, keep, rows: [...Array(n).keys()].map(y => sum(i => ((i / n) | 0) === y)), cols: [...Array(n).keys()].map(x => sum(i => i % n === x)) };
  },
  lines(p, struck) {
    const { n, g } = p, s = f => g.reduce((a, v, i) => a + (!struck[i] && f(i) ? v : 0), 0);
    return { rows: p.rows.map((t, y) => s(i => ((i / n) | 0) === y) === t), cols: p.cols.map((t, x) => s(i => i % n === x) === t) };
  },
};

/* ---------- Water Works: which tank fills first? ---------- */
BR.water = {
  // Tank (r,i) can drain left to (r+1,i) and right to (r+1,i+1). Water leaves by the lowest open spout.
  net(r, rows, plug) {
    const t = [];
    for (let y = 0; y < rows; y++) t.push(Array.from({ length: y + 1 }, () => {
      const last = y === rows - 1; if (last) return { l: null, r: null };
      const hs = r.shuffle([0.2, 0.45, 0.7]);
      return { l: r() < 0.93 ? { h: hs[0], plug: r() < plug } : null, r: r() < 0.93 ? { h: hs[1], plug: r() < plug } : null };
    }));
    return t;
  },
  trace(t) {
    const path = [[0, 0]]; let y = 0, i = 0;
    for (;;) {
      const c = t[y][i], o = [];
      if (c.l && !c.l.plug) o.push([c.l.h, i]); if (c.r && !c.r.plug) o.push([c.r.h, i + 1]);
      if (!o.length) return path;
      o.sort((a, b) => a[0] - b[0]); y++; i = o[0][1]; path.push([y, i]);
    }
  },
  create(seed, level) {
    const r = BR.rng(seed), rows = level <= 4 ? 3 : level <= 14 ? 4 : 5, out = [], count = 3 + Math.min(4, Math.floor(level / 8));
    while (out.length < count) { const t = BR.water.net(r, rows, clamp(0.2 + level * 0.008, 0.2, 0.42)), path = BR.water.trace(t); if (path.length >= Math.min(rows, 3)) out.push({ t, path }); }
    return { rounds: out };
  },
};

/* ---------- Rope Drop: fixed-step physics in a 360 x 480 world ---------- */
BR.rope = {
  R: 15, DT: 1 / 120,
  start: L => ({ x: L.ball[0], y: L.ball[1], vx: 0, vy: 0, t: 0, still: 0, ropes: L.ropes.map(r => ({ x: r[0], y: r[1], len: r[2], cut: false })), state: 'play' }),
  basketX: (L, t) => L.basket[0] + (L.basket[2] ? Math.sin(t * 1.6) * L.basket[2] : 0),
  step(L, s) {
    if (s.state !== 'play') return;
    const dt = BR.rope.DT, R = BR.rope.R, py = s.y; s.t += dt;
    s.vy += 900 * dt; s.vx *= 0.9995; s.x += s.vx * dt; s.y += s.vy * dt;
    for (let k = 0; k < 3; k++) for (const r of s.ropes) if (!r.cut) {
      const dx = s.x - r.x, dy = s.y - r.y, d = Math.hypot(dx, dy);
      if (d > r.len) { const nx = dx / d, ny = dy / d; s.x = r.x + nx * r.len; s.y = r.y + ny * r.len; const v = s.vx * nx + s.vy * ny; if (v > 0) { s.vx -= v * nx; s.vy -= v * ny; } }
    }
    const hit = b => { const cx = clamp(s.x, b[0], b[0] + b[2]), cy = clamp(s.y, b[1], b[1] + b[3]), dx = s.x - cx, dy = s.y - cy, d = Math.hypot(dx, dy); return d < R ? [dx, dy, d, cx, cy] : null; };
    for (const b of L.spikes || []) if (hit(b)) { s.state = 'lost'; return; }
    for (const b of L.walls || []) { const h = hit(b); if (h && h[2] > 0) { const nx = h[0] / h[2], ny = h[1] / h[2], v = s.vx * nx + s.vy * ny; s.x = h[3] + nx * R; s.y = h[4] + ny * R; if (v < 0) { s.vx -= 1.45 * v * nx; s.vy -= 1.45 * v * ny; } } }
    const by = L.basket[1];
    if (py < by && s.y >= by && Math.abs(s.x - BR.rope.basketX(L, s.t)) < 27) { s.state = 'won'; return; }
    s.still = s.ropes.every(r => r.cut) && Math.hypot(s.vx, s.vy) < 12 ? s.still + dt : 0;
    if (s.y > 520 || s.x < -40 || s.x > 400 || s.still > 0.6) s.state = 'lost';
  },
  create(seed, level) { return bankPick(BR.banks.rope, level, BR.rng(seed)); },
};

/* ---------- Memory Flash ---------- */
BR.memory = {
  create(seed, level) {
    const r = BR.rng(seed), rounds = [];
    for (let k = 0; k < 4; k++) {
      const n = level <= 4 ? 3 : level <= 14 ? 4 : level <= 28 ? 5 : 6;
      const c = clamp(3 + Math.floor(level / 4) + (k >> 1), 3, Math.floor(n * n * 0.45));
      rounds.push({ n, on: r.shuffle([...Array(n * n).keys()]).slice(0, c).sort((a, b) => a - b) });
    }
    return { rounds, show: clamp(1500 - level * 15, 800, 1500) };
  },
};

/* ---------- Quick Math ---------- */
BR.math = {
  create(seed, level) {
    const r = BR.rng(seed), qs = [], top = 8 + level * 2;
    for (let k = 0; k < 10; k++) {
      const op = r.int(level < 4 ? 2 : level < 14 ? 3 : 4); let q, a;
      if (op === 0) { const x = 2 + r.int(top), y = 2 + r.int(top); q = `${x} + ${y}`; a = x + y; }
      else if (op === 1) { const x = 2 + r.int(top), y = 1 + r.int(top); q = `${x + y} − ${y}`; a = x; }
      else if (op === 2) { const m = clamp(4 + (level >> 2), 4, 12), x = 2 + r.int(m), y = 2 + r.int(m); q = `${x} × ${y}`; a = x * y; if (level > 18 && r() < 0.5) { const z = 1 + r.int(12); q += ` + ${z}`; a += z; } }
      else { const x = 2 + r.int(10), y = 2 + r.int(10); q = `${x * y} ÷ ${y}`; a = x; }
      const opts = new Set([a]); while (opts.size < 4) { const o = a + r.pick([-10, -3, -2, -1, 1, 2, 3, 10]); if (o >= 0) opts.add(o); }
      qs.push({ q, a, opts: r.shuffle([...opts]) });
    }
    return { qs };
  },
};

/* ---------- Mahjong Tiles: pairs of free tiles come off a stack ----------
   Positions are in half tiles: { x, y, z }. Each layer sits half a tile in from the one below. */
BR.tiles = {
  FACES: 20,
  links(pos) { // for each tile: what lies on top of it, and its left and right neighbours
    return pos.map(a => {
      const o = { up: [], l: [], r: [] };
      pos.forEach((b, j) => {
        if (b.z === a.z + 1 && Math.abs(b.x - a.x) < 2 && Math.abs(b.y - a.y) < 2) o.up.push(j);
        if (b.z === a.z && Math.abs(b.y - a.y) < 2) { if (b.x === a.x - 2) o.l.push(j); if (b.x === a.x + 2) o.r.push(j); }
      });
      return o;
    });
  },
  free: (links, on, i) => on[i] && !links[i].up.some(j => on[j]) && (!links[i].l.some(j => on[j]) || !links[i].r.some(j => on[j])),
  pairs(links, on, face) {
    const f = on.map((_, i) => i).filter(i => BR.tiles.free(links, on, i)), out = [];
    f.forEach((a, k) => f.slice(k + 1).forEach(b => { if (face[a] === face[b]) out.push([a, b]); }));
    return out;
  },
  // Deals faces (a list with one entry per pair) by taking the stack apart, so the deal can always be cleared.
  // Returns { face, order } or null when this shape cannot be taken apart in pairs.
  deal(r, links, on, faces) {
    const deck = r.shuffle(faces);
    for (let t = 0; t < 60; t++) {
      const left = on.slice(), face = Array(on.length).fill(-1), order = [];
      for (const f of deck) {
        const fr = left.map((_, i) => i).filter(i => BR.tiles.free(links, left, i)); if (fr.length < 2) break;
        const [a, b] = r.shuffle(fr); left[a] = left[b] = false; face[a] = face[b] = f; order.push([a, b]);
      }
      if (order.length === deck.length) return { face, order };
    }
    return null;
  },
  shape(r, w, layers, want) {
    for (let hh = 3; hh <= 8; hh++) {
      let pos = []; for (let z = 0; z < layers; z++) for (let y = 0; y < hh - z; y++) for (let x = 0; x < w - z; x++) pos.push({ x: x * 2 + z, y: y * 2 + z, z });
      if (pos.length < want) continue;
      const covered = a => pos.some(b => b.z === a.z + 1 && Math.abs(b.x - a.x) < 2 && Math.abs(b.y - a.y) < 2);
      while (pos.length > want) { // nibble uncovered tiles off in mirrored pairs
        const c = pos.filter(a => !covered(a)), a = r.pick(c), mx = 2 * (w - 1) - a.x;
        pos = pos.filter(b => !(b.z === a.z && b.y === a.y && (b.x === a.x || (b.x === mx && pos.length > want + 1))));
      }
      return pos;
    }
  },
  create(seed, level) {
    const r = BR.rng(seed), want = 2 * Math.round(8 + level * 0.7), w = level <= 4 ? 4 : level <= 12 ? 5 : level <= 24 ? 6 : 7, layers = level <= 6 ? 2 : level <= 20 ? 3 : 4;
    for (;;) {
      const pos = BR.tiles.shape(r, w, layers, want), links = BR.tiles.links(pos), kinds = clamp(Math.round(want / 4), 6, BR.tiles.FACES);
      const set = r.shuffle([...Array(BR.tiles.FACES).keys()]).slice(0, kinds), faces = Array.from({ length: pos.length / 2 }, (_, i) => set[i % kinds]);
      const d = BR.tiles.deal(r, links, pos.map(() => true), faces);
      if (d) return { pos, links, face: d.face, order: d.order };
    }
  },
};

/* ---------- Cakes & Pies: swap neighbours to line up three or more ----------
   A cell is { id, k: kind, s: '' | 'row' | 'col' | 'burst' | 'party' }. Party cakes have kind -1. */
BR.bake = {
  W: 7, H: 8,
  create(seed, level) {
    const kinds = level <= 6 ? 5 : level <= 24 ? 6 : 7;
    return { kinds, seed, target: Math.round((BR.bake.BASE[kinds] * (0.42 + level * 0.012)) / 50) * 50 };
  },
  BASE: { 5: 3400, 6: 2200, 7: 1600 }, // what a steady player scores in 60 s, measured by simulation
  // Each column has its own supply, so two phones that make the same moves see the same cakes.
  start(p) {
    const { W, H } = BR.bake, r = BR.rng(p.seed), st = { kinds: p.kinds, id: 0, g: [], feed: Array.from({ length: W }, (_, x) => BR.rng((p.seed ^ Math.imul(x + 1, 0x9E3779B1)) >>> 0)), mix: BR.rng(p.seed + 1 >>> 0) };
    do { st.g = []; for (let i = 0; i < W * H; i++) { const x = i % W, no = []; if (x > 1 && st.g[i - 1].k === st.g[i - 2].k) no.push(st.g[i - 1].k); if (i >= 2 * W && st.g[i - W].k === st.g[i - 2 * W].k) no.push(st.g[i - W].k); let k; do k = r.int(p.kinds); while (no.includes(k)); st.g.push({ id: st.id++, k, s: '' }); } } while (!BR.bake.moves(st).length);
    return st;
  },
  near: (a, b) => { const W = BR.bake.W; return (Math.abs(a - b) === W) || (Math.abs(a - b) === 1 && (a / W | 0) === (b / W | 0)); },
  runs(g) {
    const { W, H } = BR.bake, out = [];
    const scan = (n, at, len, d) => { for (let l = 0; l < n; l++) for (let s = 0; s < len;) { const k = g[at(l, s)].k; let e = s + 1; while (e < len && g[at(l, e)].k === k) e++; if (k >= 0 && e - s >= 3) out.push({ d, k, c: Array.from({ length: e - s }, (_, i) => at(l, s + i)) }); s = e; } };
    scan(H, (y, x) => y * W + x, W, 'h'); scan(W, (x, y) => y * W + x, H, 'v');
    return out;
  },
  swap(st, a, b) { [st.g[a], st.g[b]] = [st.g[b], st.g[a]]; },
  // Would swapping a and b do anything?
  legal(st, a, b) {
    const g = st.g; if (!BR.bake.near(a, b)) return false;
    if (g[a].k < 0 || g[b].k < 0 || (g[a].s && g[b].s)) return true;
    BR.bake.swap(st, a, b); const { W, H } = BR.bake;
    const ok = [a, b].some(i => { const k = g[i].k, x = i % W, y = i / W | 0, run = (dx, dy) => { let n = 1; for (const s of [-1, 1]) for (let q = 1; ; q++) { const X = x + dx * q * s, Y = y + dy * q * s; if (X < 0 || Y < 0 || X >= W || Y >= H || g[Y * W + X].k !== k) break; n++; } return n; }; return run(1, 0) > 2 || run(0, 1) > 2; });
    BR.bake.swap(st, a, b); return ok;
  },
  moves(st) {
    const { W, H } = BR.bake, out = [];
    for (let i = 0; i < W * H; i++) { if (i % W < W - 1 && BR.bake.legal(st, i, i + 1)) out.push([i, i + 1]); if (i < W * (H - 1) && BR.bake.legal(st, i, i + W)) out.push([i, i + W]); }
    return out;
  },
  // Clears one wave. at: the two cells just swapped (first wave only). wave: 1, 2, 3... for the chain bonus.
  // Returns null when nothing is left to clear, else { gone: [index], made: [index], points }.
  clear(st, wave, at) {
    const { W, H } = BR.bake, g = st.g, gone = new Set(), q = [], made = new Map();
    const hit = i => { if (!gone.has(i)) { gone.add(i); q.push(i); } };
    const line = (i, d) => { if (d === 'row') for (let x = 0; x < W; x++) hit((i / W | 0) * W + x); else for (let y = 0; y < H; y++) hit(y * W + i % W); };
    const kind = k => g.forEach((c, i) => { if (c && c.k === k) hit(i); });
    const spent = new Set();
    if (at) {
      const [a, b] = at, A = g[a], B = g[b];
      if (A.k < 0 && B.k < 0) { spent.add(a).add(b); g.forEach((_, i) => hit(i)); }
      else if (A.k < 0 || B.k < 0) { const p = A.k < 0 ? a : b, o = p === a ? b : a; spent.add(p); hit(p); if (g[o].s) g.forEach((c, i) => { if (c.k === g[o].k && !c.s) c.s = g[o].s; }); kind(g[o].k); }
      else if (A.s && B.s) { spent.add(a).add(b); hit(a); hit(b); const n = [A.s, B.s].filter(s => s === 'burst').length, x = b % W, y = b / W | 0; if (!n) { line(b, 'row'); line(b, 'col'); } else for (let i = 0; i < W * H; i++) { const dx = Math.abs(i % W - x), dy = Math.abs((i / W | 0) - y); if (n === 2 ? dx < 3 && dy < 3 : dx < 2 || dy < 2) hit(i); } }
    }
    // Runs that cross count as one group; big groups leave a special cake behind.
    const groups = []; for (const r of BR.bake.runs(g)) { const t = groups.filter(o => o.c.some(i => r.c.includes(i))), n = { c: [...new Set([...t.flatMap(o => o.c), ...r.c])], runs: [...t.flatMap(o => o.runs), r] }; t.forEach(o => groups.splice(groups.indexOf(o), 1)); groups.push(n); }
    for (const o of groups) {
      const long = Math.max(...o.runs.map(r => r.c.length)), s = long >= 5 ? 'party' : new Set(o.runs.map(r => r.d)).size > 1 ? 'burst' : long === 4 ? (o.runs[0].d === 'h' ? 'col' : 'row') : '';
      if (s) made.set(at?.find(i => o.c.includes(i)) ?? o.c[o.c.length >> 1], { k: s === 'party' ? -1 : o.runs[0].k, s });
      o.c.forEach(hit);
    }
    if (!gone.size) return null;
    while (q.length) {
      const i = q.pop(), c = g[i]; if (!c.s || spent.has(i)) continue; spent.add(i);
      if (c.s === 'row' || c.s === 'col') line(i, c.s);
      else if (c.s === 'burst') { const x = i % W, y = i / W | 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H) hit((y + dy) * W + x + dx); }
      else { const n = Array(st.kinds).fill(0); g.forEach((o, j) => { if (o.k >= 0 && !gone.has(j)) n[o.k]++; }); kind(n.indexOf(Math.max(...n))); }
    }
    for (const i of gone) g[i] = null;
    for (const [i, c] of made) g[i] = { id: st.id++, ...c };
    return { gone: [...gone], made: [...made.keys()], points: gone.size * 10 * wave };
  },
  // Drops everything into the gaps. Returns the new cells as { id, from: rows above the board }.
  fall(st) {
    const { W, H } = BR.bake, fresh = [];
    for (let x = 0; x < W; x++) {
      const col = []; for (let y = H - 1; y >= 0; y--) if (st.g[y * W + x]) col.push(st.g[y * W + x]);
      let n = 0; while (col.length < H) { const c = { id: st.id++, k: st.feed[x].int(st.kinds), s: '' }; col.push(c); fresh.push({ id: c.id, from: ++n }); }
      col.forEach((c, i) => { st.g[(H - 1 - i) * W + x] = c; });
    }
    return fresh;
  },
  // No move left: rearrange what is there until there is one and nothing is already lined up.
  mixUp(st) { let n = 0; do { st.g = st.mix.shuffle(st.g); if (++n > 200) st.g.forEach(c => { if (!c.s) c.k = st.mix.int(st.kinds); }); } while (BR.bake.runs(st.g).length || !BR.bake.moves(st).length); },
};
})();
