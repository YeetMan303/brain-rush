// Builds js/banks.js. Usage: node tools/make-banks.js <folder with the two unpacked word packages>
const fs = require('fs'), path = require('path');
require('../js/logic.js');
const BR = globalThis.BR, r = BR.rng(77), dir = process.argv[2];
const B = {};

/* words */
const J = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const bad = /^(anal|anus|arse|bitch|boob|boobs|butch|chink|cock|cocks|coon|coons|crap|cum|cums|cunt|cunts|damn|dick|dicks|dike|dyke|dykes|fag|fags|fuck|fucks|gook|gooks|homo|homos|kike|kikes|negro|nigga|paki|pakis|penis|piss|poof|poofs|porn|prick|pussy|queer|rape|raped|raper|rapes|semen|sex|sexed|sexes|sexy|shit|shits|slut|sluts|spic|spics|sperm|tit|tits|titty|turd|turds|twat|twats|vulva|wank|wanks|wetback|whore|wop|wops|darky|abo|abos|jew|jews|goy|goys|yid|yids|lez|lezzy|dago|dagos|gyp|gyps|spick|bimbo|nazi|nazis|kill|kills)$/;
const all = J('an-array-of-english-words-2.0.0/package/index.json').filter(w => /^[a-z]{3,5}$/.test(w) && !bad.test(w));
const D = new Set(all), tier = n => J(`wordlist-english-1.2.1/package/english-words-${n}.json`).concat(J(`wordlist-english-1.2.1/package/american-words-${n}.json`)).filter(w => D.has(w));
const t1 = tier(10), t2 = tier(20), t3 = tier(35), common = new Set([...t1, ...t2, ...t3]);
B.dict = all.join(' '); B.common = [...common].join(' ');
const five = a => r.shuffle([...new Set(a)].filter(w => w.length === 5 && !(w.endsWith('s') && !w.endsWith('ss')) && !w.endsWith('ed')));
B.answers = [...five(t1), ...five(t2), ...five(t3)];
const seen = new Set();
B.racks = [...common].filter(w => w.length === 5 && new Set(w).size === 5).map(w => { const k = [...w].sort().join(''); if (seen.has(k)) return null; seen.add(k); return [w, [...common].filter(x => BR.words.canMake(x, w)).length]; })
  .filter(x => x && x[1] >= 9).sort((a, b) => b[1] - a[1]).map(x => x[0]);
console.log('words', all.length, 'common', common.size, 'answers', B.answers.length, 'racks', B.racks.length);

/* marble solutions */
const { W, H, PIECES, orients } = BR.marble, OR = Object.fromEntries(Object.entries(PIECES).map(([k, c]) => [k, orients(c)]));
function solve() {
  const g = Array(55).fill(''); let steps = 0; const order = r.shuffle(Object.keys(PIECES));
  const go = used => {
    if (++steps > 200000) return false;
    let i = -1; for (let x = 0; x < W && i < 0; x++) for (let y = 0; y < H; y++) if (!g[y * W + x]) { i = y * W + x; break; }
    if (i < 0) return true;
    const vis = new Set(); // any sealed gap must still be fillable
    for (let s = 0; s < 55; s++) if (!g[s] && !vis.has(s)) { let q = [s], n = 0; vis.add(s); while (q.length) { const c = q.pop(); n++; const x = c % W, y = (c / W) | 0; for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (a >= 0 && b >= 0 && a < W && b < H) { const k = b * W + a; if (!g[k] && !vis.has(k)) { vis.add(k); q.push(k); } } } if (n < 3) return false; }
    const X = i % W, Y = (i / W) | 0;
    for (const id of order) if (!used.includes(id)) for (const o of r.shuffle(OR[id])) {
      const f = o.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])[0], cs = o.map(([x, y]) => [x - f[0] + X, y - f[1] + Y]);
      if (cs.some(([x, y]) => x < 0 || y < 0 || x >= W || y >= H || g[y * W + x])) continue;
      cs.forEach(([x, y]) => g[y * W + x] = id); if (go(used + id)) return true; cs.forEach(([x, y]) => g[y * W + x] = '');
    }
    return false;
  };
  return go('') ? g.join('') : null;
}
const sols = new Set(); while (sols.size < 160) { const s = solve(); if (s) sols.add(s); }
B.marble = [...sols]; console.log('marble', B.marble.length);

/* cars: fill a board, walk everything reachable, keep the position furthest from escaping */
function hardest(cars) {
  const n = cars.length, xi = cars.findIndex(c => c.id === 'X'), start = cars.map(c => c.v ? c.y : c.x), idx = new Map([[start.join(''), 0]]), st = [start], adj = [];
  for (let a = 0; a < st.length; a++) {
    if (st.length > 9000) return null;
    const p = st[a], g = new Uint8Array(36), out = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < cars[i].len; k++) g[cars[i].v ? (p[i] + k) * 6 + cars[i].x : cars[i].y * 6 + p[i] + k] = 1;
    for (let i = 0; i < n; i++) { const c = cars[i], at = t => g[c.v ? t * 6 + c.x : c.y * 6 + t]; for (const d of [-1, 1]) for (let t = p[i] + d; t >= 0 && t + c.len <= 6 && !at(d < 0 ? t : t + c.len - 1); t += d) { const q = p.slice(); q[i] = t; const k = q.join(''); let j = idx.get(k); if (j === undefined) { j = st.length; idx.set(k, j); st.push(q); } out.push(j); } }
    adj.push(out);
  }
  const dist = Array(st.length).fill(-1); let q = []; st.forEach((p, i) => { if (p[xi] === 4) { dist[i] = 0; q.push(i); } });
  if (!q.length) return null; let far = q[0];
  while (q.length) { const nq = []; for (const a of q) for (const b of adj[a]) if (dist[b] < 0) { dist[b] = dist[a] + 1; nq.push(b); far = b; } q = nq; }
  // hand back a few depths so there are easy boards as well as the hardest one
  return [far, ...[3, 5, 8, 12].map(d => dist.indexOf(d)).filter(i => i >= 0)].map(i => ({ d: dist[i], p: st[i] }));
}
const buckets = {}, t0 = Date.now();
while (Date.now() - t0 < 100000) {
  const g = Array(36).fill('.'), cars = [{ id: 'X', v: false, len: 2, x: r.int(3), y: 2 }]; g[12 + cars[0].x] = g[13 + cars[0].x] = 'X';
  const want = 7 + r.int(7);
  for (let t = 0; t < 120 && cars.length < want; t++) {
    const len = r() < 0.7 ? 2 : 3, v = r() < 0.55, x = r.int(v ? 6 : 7 - len), y = r.int(v ? 7 - len : 6); if (!v && y === 2) continue;
    const c = [...Array(len).keys()].map(k => v ? (y + k) * 6 + x : y * 6 + x + k); if (c.some(i => g[i] !== '.')) continue;
    const id = 'ABCDEFGHIJKLMN'[cars.length - 1]; c.forEach(i => g[i] = id); cars.push({ id, v, len, x, y });
  }
  for (const h of hardest(cars) || []) {
    if (h.d < 2) continue;
    const s = Array(36).fill('.'); cars.forEach((c, i) => { for (let k = 0; k < c.len; k++) s[c.v ? (h.p[i] + k) * 6 + c.x : c.y * 6 + h.p[i] + k] = c.id; });
    const b = buckets[h.d] = buckets[h.d] || new Set(); if (b.size < 8) b.add(s.join(''));
  }
}
B.cars = []; for (const d of Object.keys(buckets).map(Number).sort((a, b) => a - b)) for (const s of buckets[d]) B.cars.push([s, d]);
console.log('cars', B.cars.length, 'moves', B.cars[0][1], '-', B.cars.at(-1)[1]);

/* rope drops: random rooms, kept only if random cutting wins sometimes but not always */
const R = BR.rope, ropes = [], over = (a, b, m) => a[0] < b[0] + b[2] + m && b[0] < a[0] + a[2] + m && a[1] < b[1] + b[3] + m && b[1] < a[1] + a[3] + m;
const play = (L, plan) => { const s = R.start(L); for (let f = 0; f < 960 && s.state === 'play'; f++) { for (const [i, t] of plan) if (!s.ropes[i].cut && s.t >= t) s.ropes[i].cut = true; R.step(L, s); } return s.state; };
const t1r = Date.now();
while (ropes.length < 220 && Date.now() - t1r < 100000) {
  const hard = r(), n = 1 + r.int(hard < 0.3 ? 2 : 4), ball = [70 + r.int(220), 130 + r.int(110)], L = { ball, ropes: [], basket: [50 + r.int(260), 420, hard > 0.6 && r() < 0.5 ? 30 + r.int(35) : 0], walls: [], spikes: [] };
  if (L.basket[0] - L.basket[2] < 45 || L.basket[0] + L.basket[2] > 315) continue;
  for (let k = 0; k < n; k++) { const x = 30 + Math.round((300 / n) * (k + r())), y = 35 + r.int(70); L.ropes.push([x, y, Math.ceil(Math.hypot(ball[0] - x, ball[1] - y) * (1 + r() * 0.08))]); }
  if (L.ropes.some((a, i) => L.ropes.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 45))) continue;
  const boxes = [[ball[0] - 20, ball[1] - 20, 40, 40], [L.basket[0] - 45 - L.basket[2], 375, 90 + 2 * L.basket[2], 100]];
  const put = (arr, k) => { for (let i = 0; i < k; i++) { const b = [r.int(280), 260 + r.int(90), 50 + r.int(70), 14]; if (b[0] + b[2] <= 360 && !boxes.some(q => over(b, q, 14))) { arr.push(b); boxes.push(b); } } };
  put(L.walls, hard > 0.25 ? r.int(3) : 0); put(L.spikes, hard > 0.45 ? r.int(3) : 0);
  if (play(L, []) === 'lost') continue;
  let w = 0; const N = 300; for (let k = 0; k < N; k++) if (play(L, r.shuffle([...Array(n).keys()]).slice(0, 1 + r.int(n)).map(i => [i, r() * 4])) === 'won') w++;
  if (w >= 6) ropes.push([w / N, L]);
}
ropes.sort((a, b) => b[0] - a[0]); B.rope = ropes.map(x => x[1]);
console.log('rope', B.rope.length, 'random win rate', ropes[0][0], '-', ropes.at(-1)[0]);

fs.writeFileSync(path.join(__dirname, '../js/banks.js'), '// Made by tools/make-banks.js. Word data: an-array-of-english-words (MIT) and wordlist-english / SCOWL (see CREDITS.txt).\nglobalThis.BR = globalThis.BR || {};\nBR.banks = ' + JSON.stringify(B) + ';\n');
