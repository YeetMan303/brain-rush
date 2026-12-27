// Jelly Stack rules: levels, the falling-jelly engine and the computer rival. No DOM, so Node can test it.
// Jellies drop into a tank. A full row pops, whatever is left loose falls, and that can set off a chain.
// Pop the rows that hold stars to finish. In a duel, big pops send goo rows to the other tank.
(() => {
const BR = globalThis.BR;
const W = 8, H = 14, TOP = 3, ROWS = H + TOP, U = 1, R = 2, D = 4, L = 8, ROCK = 8, STAR = 9, GOO = 10;
const BASE = [ // our own set, two to five cells
  [[0,0],[1,0]], [[0,0],[1,0],[2,0]], [[0,0],[0,1],[1,1]], [[0,0],[1,0],[0,1],[1,1]],
  [[1,0],[0,1],[1,1],[2,1]], [[0,0],[0,1],[1,1],[2,1]], [[2,0],[0,1],[1,1],[2,1]], [[0,0],[2,0],[0,1],[1,1],[2,1]],
];
const PIECES = BASE.map(b => { let c = BR.marble.norm(b); return [0, 1, 2, 3].map(() => {
  const has = (x, y) => c.some(p => p[0] === x && p[1] === y), w = Math.max(...c.map(p => p[0])) + 1, h = Math.max(...c.map(p => p[1])) + 1;
  const o = { w, h, cells: c.map(([x, y]) => ({ x, y, m: (has(x, y - 1) && U) | (has(x + 1, y) && R) | (has(x, y + 1) && D) | (has(x - 1, y) && L) })) };
  o.eye = o.cells.map((p, i) => [Math.abs(p.x - (w - 1) / 2) + p.y * .6, i]).sort((a, b) => a[0] - b[0])[0][1]; c = BR.marble.rot(c); return o; }); });

// Groups of joined cells. Each group moves as one.
const groups = g => {
  const of = Array(g.length).fill(-1), out = [];
  for (let i = 0; i < g.length; i++) if (g[i] && of[i] < 0) {
    const c = [i], n = out.length; of[i] = n;
    for (let q = 0; q < c.length; q++) { const j = c[q], m = g[j].m; for (const [b, d] of [[U, -W], [R, 1], [D, W], [L, -1]]) if (m & b && of[j + d] < 0) { of[j + d] = n; c.push(j + d); } }
    out.push(c);
  }
  return { of, out };
};
// Everything not resting on the floor, or on something that is, falls. Returns how far the longest fall was.
const settle = g => {
  let far = 0;
  for (;;) {
    const { of, out } = groups(g), held = out.map(c => c.some(i => i >= (ROWS - 1) * W)); let more = true;
    while (more) { more = false; out.forEach((c, n) => { if (!held[n] && c.some(i => of[i + W] >= 0 && of[i + W] !== n && held[of[i + W]])) held[n] = more = true; }); }
    const loose = out.filter((_, n) => !held[n]).flat().sort((a, b) => b - a); if (!loose.length) return far;
    for (const i of loose) { g[i + W] = g[i]; g[i] = null; g[i + W].o = (g[i + W].o || 0) + 1; } far++;
  }
};
const fullRows = g => { const o = []; for (let y = 0; y < ROWS; y++) { let n = 0; for (let x = 0; x < W; x++) if (g[y * W + x]) n++; if (n === W) o.push(y); } return o; };
const rockRow = (gaps, kind) => { const r = Array.from({ length: W }, (_, x) => gaps.includes(x) ? null : { k: kind, m: 0 }); r.forEach((c, x) => { if (c) c.m = (r[x - 1] && L) | (r[x + 1] && R); }); return r; };

class Tank {
  constructor(p, on, stages = 3) { // stages: how many of the level's three tanks must be cleared
    this.p = p; this.stage = 0; this.stages = p.stages.slice(0, stages); this.on = on || (() => {}); this.bag = BR.rng(p.seed); this.goo = BR.rng(p.seed ^ 0x5bd1e995); this.queue = []; this.g = this.load(0);
    this.stars = 0; this.total = this.stages.reduce((s, q) => s + q.stars, 0); this.time = 0; this.phase = 'play'; this.wait = 0; this.incoming = 0; this.streak = 0; this.pops = 0; this.popping = []; this.cur = null; this.n = 0; this.spawn();
  }
  load(i) { return Array(TOP * W).fill(null).concat(this.stages[i].rows.flat().map(c => c && { ...c })); }
  static cells(c) { return PIECES[c.k][c.r].cells; }
  hits(k, r, x, y) { return PIECES[k][r].cells.some(c => { const X = x + c.x, Y = y + c.y; return X < 0 || X >= W || Y >= ROWS || (Y >= 0 && this.g[Y * W + X]); }); }
  fill() { while (this.queue.length < 4) this.queue.push(...this.bag.shuffle([0, 1, 2, 3, 4, 5, 6, 7])); }
  spawn() {
    this.fill(); const k = this.queue.shift(), s = PIECES[k][0], x = (W - s.w) >> 1; let y = TOP - s.h + 1; if (this.hits(k, 0, x, y)) y--;
    this.fill(); this.n++; if (this.hits(k, 0, x, y)) return this.lose(); this.cur = { k, r: 0, x, y }; this.fallT = 0; this.lockT = 0; this.nudges = 0; this.phase = 'play'; this.on('spawn');
  }
  lose() { this.cur = null; this.phase = 'out'; this.on('out'); }
  gap() { return Math.max(110, 850 - this.p.level * 11) * Math.pow(0.93, this.time / 15000); }
  get grounded() { const c = this.cur; return this.hits(c.k, c.r, c.x, c.y + 1); }
  landY() { const c = this.cur; let y = c.y; while (!this.hits(c.k, c.r, c.x, y + 1)) y++; return y; }
  act(a) {
    const c = this.cur; if (!c || this.phase !== 'play') return false;
    const go = (r, x, y) => { if (this.hits(c.k, r, x, y)) return false; c.r = r; c.x = x; c.y = y; if (this.lockT && this.nudges < 12) { this.lockT = 0; this.nudges++; } return true; };
    if (a === 'left' || a === 'right') return go(c.r, c.x + (a === 'left' ? -1 : 1), c.y) && (this.on('move'), true);
    if (a === 'turn') {
      const A = PIECES[c.k][c.r], r = (c.r + 1) % 4, B = PIECES[c.k][r], x = c.x + Math.trunc((A.w - B.w) / 2), y = c.y + Math.trunc((A.h - B.h) / 2);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, -2]]) if (go(r, x + dx, y + dy)) { this.on('turn'); return true; }
      return false;
    }
    if (a === 'soft') { if (!go(c.r, c.x, c.y + 1)) return false; this.fallT = 0; return true; }
    if (a === 'drop') { const y = this.landY(), from = c.y; c.y = y; this.lock(y - from); return true; }
  }
  lock(fell = 0) {
    const c = this.cur, s = PIECES[c.k][c.r], id = { t: 0, x: c.x + s.w / 2, y: c.y + s.h };
    s.cells.forEach((q, i) => { this.g[(c.y + q.y) * W + c.x + q.x] = { k: c.k, m: q.m, e: i === s.eye, b: id }; });
    this.cur = null; this.on('land', { fell, x: c.x, w: s.w, y: c.y + s.h, k: c.k }); this.rows = 0; this.resolve(1);
  }
  resolve(wave) {
    const f = fullRows(this.g);
    if (f.length) { this.popping = f; this.wave = wave; this.rows += f.length; this.phase = 'pop'; this.wait = 260; this.on('pop', { rows: f, wave }); return; }
    if (this.rows) {
      this.streak++; const n = this.rows; let hit = (n < 4 ? n - 1 : n) + (this.wave - 1) + (this.streak > 2 ? 1 : 0); this.pops += n; this.rows = 0;
      const block = Math.min(hit, this.incoming); this.incoming -= block; hit -= block; if (block) this.on('block', block); if (hit) this.on('attack', hit);
    } else { this.streak = 0; if (this.incoming) return this.rise(); }
    this.ready();
  }
  ready() { if (this.g.slice(0, TOP * W).some(Boolean)) return this.lose(); this.spawn(); }
  rise() {
    const n = Math.min(3, this.incoming); this.incoming -= n; const x = this.goo.int(W); if (this.g.slice(0, n * W).some(Boolean)) return this.lose();
    for (let i = 0; i < n; i++) this.g = this.g.slice(W).concat(rockRow([x, (x + 1) % W], GOO)); this.g.forEach(c => { if (c) c.o = -n; }); this.phase = 'rise'; this.wait = 240; this.on('rise', n);
  }
  pop() {
    const g = this.g; let got = 0;
    for (const y of this.popping) for (let x = 0; x < W; x++) { const i = y * W + x, c = g[i]; if (c.k === STAR) got++; if (c.m & U && g[i - W]) g[i - W].m &= ~D; if (c.m & D && g[i + W]) g[i + W].m &= ~U; g[i] = null; }
    this.popping = []; this.stars += got; if (got) this.on('star', got);
    if (this.stars >= this.total) { settle(g); this.phase = 'won'; return this.on('won'); }
    if (!g.some(c => c && c.k === STAR)) { settle(g); this.phase = 'next'; this.wait = 650; this.streak = 0; return this.on('stage', this.stage + 2); }
    for (const c of groups(g).out) if (g[c[0]].k < ROCK && c.length > 1 && !c.some(i => g[i].e)) g[c[0]].e = true; // a cut jelly grows new eyes
    this.phase = 'fall'; this.wait = settle(g) ? 230 : 60;
  }
  tick(ms) {
    if (this.phase === 'out' || this.phase === 'won') return; this.time += ms;
    if (this.phase === 'play') {
      if (this.grounded) { this.lockT += ms; if (this.lockT >= 480) this.lock(); return; }
      this.fallT += ms; while (this.cur && this.fallT >= this.gap()) { this.fallT -= this.gap(); if (!this.grounded) this.cur.y++; else break; } return;
    }
    if ((this.wait -= ms) > 0) return;
    if (this.phase === 'pop') this.pop(); else if (this.phase === 'fall') this.resolve(this.wave + 1); else if (this.phase === 'rise') this.ready(); else if (this.phase === 'next') { this.g = this.load(++this.stage); this.g.forEach(c => { if (c) c.o = -8; }); this.phase = 'rise'; this.wait = 450; this.on('refill'); }
  }
  // Small enough to send several times a second: two characters a cell.
  view() { let b = ''; for (let i = TOP * W; i < ROWS * W; i++) { const c = this.g[i]; b += c ? String.fromCharCode((c.e ? 65 : 97) + c.k) + c.m.toString(16) : '..'; } const c = this.cur; return { b, c: c ? [c.k, c.r, c.x, c.y] : 0, s: this.stars, n: this.total, i: this.incoming }; }
}
// The other player's phone sends views; anything odd in one is ignored.
const readView = v => {
  if (!v || typeof v.b !== 'string' || v.b.length !== W * H * 2) return null; const g = Array(ROWS * W).fill(null);
  for (let i = 0; i < W * H; i++) { const a = v.b.charCodeAt(i * 2), e = a < 97, k = a - (e ? 65 : 97), m = parseInt(v.b[i * 2 + 1], 16); if (v.b[i * 2] !== '.' && k >= 0 && k <= GOO && m >= 0) g[i + TOP * W] = { k, m, e }; }
  const c = Array.isArray(v.c) && v.c.every(Number.isInteger) && PIECES[v.c[0]]?.[v.c[1]] && v.c[2] >= -2 && v.c[2] < W && v.c[3] >= -4 && v.c[3] < ROWS ? { k: v.c[0], r: v.c[1], x: v.c[2], y: v.c[3] } : null;
  return { g, cur: c, stars: Math.max(0, Math.min(99, +v.s || 0)), total: Math.max(1, Math.min(99, +v.n || 1)), incoming: Math.max(0, Math.min(14, +v.i || 0)), popping: [] };
};

/* The computer looks at every straight drop and scores the tank it leaves behind. */
const choices = t => {
  const c = t.cur, out = [], seen = new Set();
  for (let r = 0; r < 4; r++) {
    const s = PIECES[c.k][r], key = JSON.stringify(s.cells); if (seen.has(key)) continue; seen.add(key);
    for (let x = 0; x + s.w <= W; x++) {
      let y = Math.max(0, TOP - s.h); if (t.hits(c.k, r, x, y)) continue; while (!t.hits(c.k, r, x, y + 1)) y++;
      const g = t.g.map(q => q ? q.k === STAR ? 2 : 1 : 0); s.cells.forEach(q => { g[(y + q.y) * W + x + q.x] = 1; });
      let score = 0, kept = []; for (let j = 0; j < ROWS; j++) { const row = g.slice(j * W, j * W + W); if (row.every(Boolean)) score += 3 + 5 * row.filter(q => q === 2).length; else kept.push(row); }
      while (kept.length < ROWS) kept.unshift(Array(W).fill(0));
      let prev = -1; for (let i = 0; i < W; i++) { let top = ROWS, cover = 0; for (let j = 0; j < ROWS; j++) { if (kept[j][i]) { if (top === ROWS) top = j; cover++; } else if (top < ROWS) score -= 3.2 + Math.min(cover, 4) * .5; } const h = ROWS - top; score -= h * .5 + (h > 9 ? (h - 9) * 4 : 0); if (prev >= 0) score -= Math.abs(prev - h) * .35; prev = h; }
      out.push({ r, x, score });
    }
  }
  return out.sort((a, b) => b.score - a.score);
};
// Plays one tank. pace: [thinking ms, ms per move, chance of a sloppy choice]
const PACE = [[1700, 480, .28], [1200, 320, .1], [550, 160, .02]];
const driver = (t, pace, rand = Math.random) => {
  let n = 0, want = null, wait = 0;
  return ms => {
    if (!t.cur || t.phase !== 'play') return; if (n !== t.n) { n = t.n; const c = choices(t); want = c.length ? c[rand() < pace[2] ? Math.floor(rand() * Math.min(6, c.length)) : 0] : { r: 0, x: t.cur.x }; want.tries = 0; wait = pace[0] * (.7 + rand() * .6); }
    if ((wait -= ms) > 0) return; wait += pace[1]; if (wait < 0) wait = 0; const c = t.cur;
    if (++want.tries > 16) return t.act('drop'); if (c.r !== want.r) { if (!t.act('turn')) t.act('drop'); } else if (c.x !== want.x) { if (!t.act(c.x < want.x ? 'right' : 'left')) t.act('drop'); } else t.act('drop');
  };
};
BR.stack = {
  W, H, TOP, ROWS, ROCK, STAR, GOO, PIECES, Tank, readView, driver, choices, PACE, settle,
  create(seed, level) {
    const r = BR.rng(seed), n = Math.min(7, 3 + Math.floor((level + 3) * .13)), stars = n + Math.floor(level / 14);
    const one = () => { for (;;) {
      const rows = Array.from({ length: H }, (_, y) => {
        if (y < H - n) return Array(W).fill(null); const w = level < 8 ? 2 : 1 + r.int(2), x = r.int(W - w + 1), gaps = Array.from({ length: w }, (_, i) => x + i);
        if (level > 15 && r() < .3) gaps.push(r.int(W)); return rockRow(gaps, ROCK);
      });
      const spots = i => rows[i].map((c, x) => c && c.k === ROCK ? [i, x] : 0).filter(Boolean);
      for (let s = 0; s < stars; s++) { const [y, x] = r.pick(spots(H - 1 - s % n)); rows[y][x].k = STAR; }
      if (!settle(Array(TOP * W).fill(null).concat(rows.flat().map(c => c && { ...c })))) return { rows, stars }; // nothing may fall before the first move
    } };
    return { stages: [one(), one(), one()], solo: level < 6 ? 1 : level < 18 ? 2 : 3, seed: r.int(2 ** 31), level };
  },
  // A rival for one round. put(state) publishes it, hits() is all the goo sent at it so far. Returns a stop function.
  bot(p, skill, put, hits) {
    let sent = 0, got = 0, over = false, last = performance.now(), at = 0;
    const t = new Tank(p, (e, d) => { if (e === 'attack') sent += d; }), drive = driver(t, PACE[skill]);
    const iv = setInterval(() => {
      const now = performance.now(), ms = Math.min(1000, now - last); last = now; const h = hits(); if (h > got) { t.incoming += h - got; got = h; }
      for (let q = ms; q > 0; q -= 40) { drive(Math.min(40, q)); t.tick(Math.min(40, q)); } over = t.phase === 'out' || t.phase === 'won';
      if (now - at > 110 || over) { at = now; put({ p: t.stars / t.total, s: 0, v: t.view(), a: { me: sent }, ...(t.phase === 'won' ? { t: Math.round(t.time) } : t.phase === 'out' ? { out: true } : {}) }); } if (over) clearInterval(iv);
    }, 40);
    return () => clearInterval(iv);
  },
};
})();
