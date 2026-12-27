// Jelly Stack on screen: drawing, touch and keys, sound and music, and the live view of the other tank.
(() => {
const BR = globalThis.BR, { h, btn } = BR.ui, S = BR.stack, { W, H, TOP, PIECES, ROCK, STAR, GOO, Tank } = S;
const tall = () => document.documentElement.clientHeight; // innerHeight can grow with the content on phones
const COL = [['#ff4f9a', '#ffa3cb', '#c21f68'], ['#8be836', '#d2ff9c', '#4da512'], ['#2fd3ff', '#aeefff', '#0b8fc0'], ['#ffd21f', '#fff0a0', '#d39a00'], ['#ff8a1f', '#ffc78c', '#c75a00'], ['#b57bff', '#e0c8ff', '#7a3fd0'], ['#ff5a55', '#ffb0a8', '#bf2222'], ['#2ee6a8', '#a9ffe0', '#0d9f70'], ['#7570ad', '#a19ddb', '#4a4680'], ['#7570ad', '#a19ddb', '#4a4680'], ['#8a9b2c', '#c3d35c', '#56631a']];
const U = 1, R = 2, D = 4, L = 8, still = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- drawing ---- */
const starPath = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .5 : r; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); };
const blob = (x, px, py, s, m, k, now) => {
  const [c, hi, lo] = COL[k], i = s * .045, l = m & L ? 0 : i, r = m & R ? 0 : i, u = m & U ? 0 : i, d = m & D ? 0 : i, q = k < ROCK ? s * .34 : k === GOO ? s * .2 : s * .14, over = .6; // over hides hairlines between joined cells
  const rr = [m & (U | L) ? 0 : q, m & (U | R) ? 0 : q, m & (D | R) ? 0 : q, m & (D | L) ? 0 : q], X = px + l, Y = py + u, w = s - l - r + (m & R ? over : 0), ht = s - u - d + (m & D ? over : 0);
  x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, ht, rr); x.fill();
  if (!(m & D)) { x.fillStyle = lo; x.beginPath(); x.roundRect(X, py + s * .8, w, s * .2 - d, [0, 0, rr[2] * .55, rr[3] * .55]); x.fill(); }
  if (!(m & U)) { x.fillStyle = hi; x.beginPath(); x.roundRect(px + (m & L ? 0 : s * .2), py + s * .12, s * (1 - (m & L ? 0 : .2) - (m & R ? 0 : .2)), s * .13, s * .065); x.fill(); }
  if (k === GOO) { x.fillStyle = hi; for (const [a, b, z] of [[.32, .5, .08], [.68, .62, .06]]) { x.beginPath(); x.arc(px + a * s, py + b * s, z * s, 0, 7); x.fill(); } }
  if (k === ROCK) { x.fillStyle = lo; for (const [a, b] of [[.3, .45], [.66, .6]]) x.fillRect(px + a * s, py + b * s, s * .1, s * .1); }
  if (k === STAR) { const z = s * (.36 + .035 * Math.sin(now / 260 + px)); x.fillStyle = '#2b2160'; x.beginPath(); x.arc(px + s / 2, py + s / 2, s * .42, 0, 7); x.fill(); x.fillStyle = '#ffd21f'; starPath(x, px + s / 2, py + s * .52, z); x.fill(); x.fillStyle = '#fff8c9'; starPath(x, px + s / 2, py + s * .5, z * .45); x.fill(); }
};
const eyes = (x, px, py, s, lookX, lookY, now, id, mood) => {
  const cx = px + s / 2, cy = py + s * .5, shut = mood !== 'wow' && (now + id * 997) % 3600 < 130, d = Math.hypot(lookX - cx, lookY - cy) || 1, ox = (lookX - cx) / d * s * .055, oy = (lookY - cy) / d * s * .055, r = s * (mood === 'wow' ? .175 : .15);
  for (const e of [-1, 1]) { const ex = cx + e * s * .19; if (shut) { x.fillStyle = '#1d1440'; x.fillRect(ex - r * .8, cy - 1, r * 1.6, Math.max(1.5, s * .06)); continue; } x.fillStyle = '#fff'; x.beginPath(); x.arc(ex, cy, r, 0, 7); x.fill(); x.fillStyle = '#1d1440'; x.beginPath(); x.arc(ex + ox, cy + oy, r * .55, 0, 7); x.fill(); }
  if (mood && s > 14) { x.fillStyle = '#1d1440'; x.beginPath(); if (mood === 'wow') x.arc(cx, cy + s * .25, s * .06, 0, 7); else x.ellipse(cx, cy + s * .26, s * .11, s * .04, 0, 0, 7); x.fill(); }
};
class View {
  constructor() { this.cv = h('canvas', 'jcv'); this.x = this.cv.getContext('2d'); this.parts = []; this.words = []; this.kick = 0; this.size(20); }
  size(s) { if (s === this.s) return; this.s = s; const d = Math.min(3, devicePixelRatio || 1); this.cv.width = W * s * d; this.cv.height = H * s * d; this.cv.style.width = W * s + 'px'; this.cv.style.height = H * s + 'px'; this.x.setTransform(d, 0, 0, d, 0, 0); }
  burst(cx, cy, col, n, big = 1) { if (still.matches) return; for (let i = 0; i < n && this.parts.length < 220; i++) { const a = Math.random() * 7, v = (.05 + Math.random() * .16) * big; this.parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .1, c: col, t: 0, z: .08 + Math.random() * .13, star: col === '#ffd21f' }); } }
  word(t, y, big) { this.words.push({ t, y, at: performance.now(), big }); if (this.words.length > 4) this.words.shift(); }
  draw(t, dt, live, over) {
    const { x, s } = this, now = performance.now(), pw = W * s, ph = H * s, c = t.cur, top = t.g.findIndex(Boolean), danger = top >= 0 && top < (TOP + 3) * W; x.save();
    x.fillStyle = '#1a1244'; x.fillRect(0, 0, pw, ph); x.fillStyle = '#231a58'; for (let i = 0; i < W; i += 2) x.fillRect(i * s, 0, s, ph);
    if (danger && live) { x.fillStyle = `rgba(255,60,80,${.16 + .12 * Math.sin(now / 130)})`; x.fillRect(0, 0, pw, 3 * s); }
    this.kick *= Math.pow(.985, dt); if (live) x.translate(0, this.kick * s);
    const cs = c && PIECES[c.k][c.r], lx = c ? (c.x + cs.w / 2) * s : pw / 2, ly = c ? (c.y - TOP + cs.h / 2) * s : -s;
    if (c && live) { // where it will land
      const y = t.landY(), [col] = COL[c.k]; x.globalAlpha = .1; x.fillStyle = col; x.fillRect(c.x * s, Math.max(0, (c.y - TOP + cs.h) * s), cs.w * s, Math.max(0, (y - c.y) * s)); x.globalAlpha = 1; x.strokeStyle = col; x.lineWidth = Math.max(1.5, s * .08);
      for (const q of cs.cells) { const X = (c.x + q.x) * s, Y = (y + q.y - TOP) * s, i = s * .1; x.globalAlpha = .28; x.fillStyle = col; x.fillRect(X, Y, s, s); x.globalAlpha = 1; x.beginPath(); if (!(q.m & U)) { x.moveTo(X + (q.m & L ? 0 : i), Y + i); x.lineTo(X + s - (q.m & R ? 0 : i), Y + i); } if (!(q.m & D)) { x.moveTo(X + (q.m & L ? 0 : i), Y + s - i); x.lineTo(X + s - (q.m & R ? 0 : i), Y + s - i); } if (!(q.m & L)) { x.moveTo(X + i, Y + (q.m & U ? 0 : i)); x.lineTo(X + i, Y + s - (q.m & D ? 0 : i)); } if (!(q.m & R)) { x.moveTo(X + s - i, Y + (q.m & U ? 0 : i)); x.lineTo(X + s - i, Y + s - (q.m & D ? 0 : i)); } x.stroke(); }
    }
    const gone = t.phase === 'pop' ? 1 - t.wait / 260 : 0, faces = [];
    t.g.forEach((q, i) => {
      if (!q) return; const cx = i % W, cy = (i / W | 0) - TOP; if (q.o) { const v = dt * .021 + (live ? 0 : 9); q.o = Math.abs(q.o) <= v ? 0 : q.o - Math.sign(q.o) * v; }
      const px = cx * s, py = (cy - (q.o || 0)) * s; if (py < -s) return; x.save();
      if (q.b) { q.b.s = q.b.s || now; const a = now - q.b.s; if (a < 480 && !q.o && !still.matches) { const w = Math.exp(-a / 150) * Math.cos(a / 42), bx = q.b.x * s, by = (q.b.y - TOP) * s; x.translate(bx, by); x.scale(1 + .13 * w, 1 - .2 * w); x.translate(-bx, -by); } }
      if (gone && t.popping.includes(cy + TOP)) { const z = gone < .35 ? 1 + gone * .5 : Math.max(0, 1.18 * (1 - (gone - .35) / .65)); x.translate(px + s / 2, py + s / 2); x.scale(z, z); x.translate(-px - s / 2, -py - s / 2); blob(x, px, py, s, q.k < ROCK ? 0 : q.m, q.k, now); x.globalAlpha = Math.max(0, .85 - Math.abs(gone - .3) * 2); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(px, py, s, s, s * .3); x.fill(); }
      else { blob(x, px, py, s, q.m, q.k, now); if (q.e) faces.push([px, py, i, q]); }
      x.restore();
    });
    for (const [px, py, i] of faces) eyes(x, px, py, s, lx, ly, now, i, danger ? 'worry' : t.phase === 'pop' ? 'wow' : '');
    if (c) { const f = live && !t.grounded ? Math.min(.95, t.fallT / t.gap()) : 0; for (const q of cs.cells) blob(x, (c.x + q.x) * s, (c.y + q.y - TOP + f * .999) * s, s, q.m, c.k, now); const e = cs.cells[cs.eye]; eyes(x, (c.x + e.x) * s, (c.y + e.y - TOP + f) * s, s, lx, ph * 2, now, 1, 'wow'); }
    for (const p of this.parts) { p.t += dt; p.vy += .00055 * dt; p.x += p.vx * dt * s / 28; p.y += p.vy * dt * s / 28; x.globalAlpha = Math.max(0, 1 - p.t / 750); x.fillStyle = p.c; if (p.star) { starPath(x, p.x, p.y, p.z * s * 1.7); x.fill(); } else { x.beginPath(); x.arc(p.x, p.y, p.z * s, 0, 7); x.fill(); } } this.parts = this.parts.filter(p => p.t < 750); x.globalAlpha = 1;
    x.textAlign = 'center'; x.lineJoin = 'round';
    for (const w of this.words) { const a = (now - w.at) / 1000; if (a > 1.1) continue; const z = Math.min(s * (w.big ? 1.25 : .85), pw / (w.t.length * .62)) * (a < .12 ? .5 + a * 5 : 1.1 - Math.min(.1, a - .12)); x.globalAlpha = Math.min(1, (1.1 - a) * 3); x.font = `400 ${z}px "Titan One","Arial Black",sans-serif`; x.lineWidth = z * .28; x.strokeStyle = '#1a1244'; const Y = Math.max(s * 1.4, w.y * s - a * s * 1.3); x.strokeText(w.t, pw / 2, Y); x.fillStyle = w.big ? '#ffd21f' : '#fff'; x.fillText(w.t, pw / 2, Y); } x.globalAlpha = 1; x.restore();
    if (over) { x.fillStyle = '#1a1244b8'; x.fillRect(0, 0, pw, ph); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `400 ${s * 1.5}px "Titan One","Arial Black",sans-serif`; x.fillText(over, pw / 2, ph / 2); }
  }
}
const drawNext = (cv, t, s) => {
  const d = Math.min(3, devicePixelRatio || 1), w = 4 * s, ht = 5.6 * s; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(ht * d); cv.style.width = w + 'px'; cv.style.height = ht + 'px'; }
  const x = cv.getContext('2d'), now = performance.now(); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, ht);
  t.queue.slice(0, 2).forEach((k, i) => { const p = PIECES[k][0], z = i ? s * .72 : s, ox = (w - p.w * z) / 2, oy = (i ? 3.3 * s : .4 * s) + (2 - p.h) * z / 2; p.cells.forEach(q => blob(x, ox + q.x * z, oy + q.y * z, z, q.m, k, now)); const e = p.cells[p.eye]; eyes(x, ox + e.x * z, oy + e.y * z, z, w / 2, ht, now, i + 5, ''); });
};

/* ---- sound: a small synth ---- */
const note = (ac, f, t, d, type, v, to) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); };
const snd = (n, a = 1) => { const ac = BR.audio?.(); if (!ac) return; const t = ac.currentTime, N = (...p) => note(ac, ...p);
  if (n === 'move') N(420, t, .04, 'triangle', .05); if (n === 'turn') N(380, t, .09, 'triangle', .09, 640);
  if (n === 'land') N(170, t, .13, 'sine', .22, 60); if (n === 'slam') { N(230, t, .18, 'sine', .32, 45); N(90, t, .08, 'square', .04); }
  if (n === 'pop') [0, 4, 7, 12].slice(0, 1 + Math.min(3, a)).forEach((s, i) => N(392 * 2 ** ((s + (a - 1) * 2) / 12), t + i * .055, .16, 'triangle', .15, 560 * 2 ** ((s + (a - 1) * 2) / 12)));
  if (n === 'star') [784, 988, 1319].forEach((f, i) => N(f, t + .05 + i * .07, .2, 'sine', .13)); if (n === 'attack') N(300, t, .28, 'sawtooth', .07, 1300); if (n === 'goo') { N(120, t, .35, 'sawtooth', .1, 55); N(200, t + .05, .25, 'sine', .15, 80); }
  if (n === 'warn') { N(620, t, .09, 'square', .04); N(520, t + .11, .12, 'square', .04); } if (n === 'stage') [523, 659, 784, 1047].forEach((f, i) => N(f, t + i * .08, .2, 'triangle', .14)); };
// The background songs speed up a little as the tank gets full.
const music = () => { let was = 1; const set = v => { v = Math.round(v * 20) / 20; if (v !== was) BR.music?.rate(was = v); }; return { heat: v => set(1 + v * .15), stop: () => set(1) }; };

/* ---- controls ---- */
const IC = { left: 'M15 4 7 12l8 8', right: 'm9 4 8 8-8 8', turn: 'M19 12a7 7 0 1 1-2.2-5.100M17 2v5h-5', drop: 'M12 3v11m-6-5 6 6 6-6M5 20h14' }, SAY = { left: 'Left', right: 'Right', turn: 'Turn', drop: 'Drop' };
const pad = (act, order) => { const d = h('div', 'jpad'); d.append(...order.map(a => {
  const b = btn('', 'jb ' + a); b.setAttribute('aria-label', SAY[a]); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[a]}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`; let t; const stop = () => clearTimeout(t);
  b.addEventListener('pointerdown', e => { e.preventDefault(); stop(); act(a); if (a === 'left' || a === 'right') { const again = () => { if (!b.isConnected) return; act(a); t = setTimeout(again, 55); }; t = setTimeout(again, 190); } }); b.onclick = e => { if (!e.detail) act(a); }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop); return b; })); return d; };
const swipe = (el, view, act, turned) => { // tap turns, sideways slides, flick down drops
  let p = null; el.addEventListener('pointerdown', e => { if (p) return; p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), moved: false }; try { el.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
  const k = turned ? -1 : 1; el.addEventListener('pointermove', e => { if (!p || e.pointerId !== p.id) return; const s = view.s * .95; let g = 0; while ((e.clientX - p.x) * k > s && g++ < 8) { act('right'); p.x += s * k; p.moved = true; } while ((e.clientX - p.x) * k < -s && g++ < 16) { act('left'); p.x -= s * k; p.moved = true; } if (performance.now() - p.t > 200) while ((e.clientY - p.y) * k > s && g++ < 24) { act('soft'); p.y += s * k; p.moved = true; } });
  const end = e => { if (!p || e.pointerId !== p.id) return; const dt = performance.now() - p.t, dx = (e.clientX - p.x0) * k, dy = (e.clientY - p.y0) * k, q = p; p = null; if (e.type !== 'pointerup') return; if (dt < 280 && dy > 34 && dy > Math.abs(dx) * 1.3) act('drop'); else if (!q.moved && Math.hypot(dx, dy) < 14) act('turn'); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
};

const CHEER = ['', '', 'Double!', 'Triple!', 'MEGA POP!'];
// One player's tank: rules, picture, sound and buttons together.
const seat = (p, stages, hooks, loud = 1) => {
  const v = new View(), box = h('div', 'jtank'), meter = h('i', 'jmeter'); box.append(v.cv, meter); let warned = 0;
  const t = new Tank(p, (e, d) => {
    if (e === 'move' || e === 'turn') snd(e); if (e === 'land') { snd(d.fell > 3 ? 'slam' : 'land'); if (!still.matches) v.kick = Math.min(.45, .08 + d.fell * .035); for (let i = 0; i < d.w * 2; i++) v.burst((d.x + i / 2 + .25) * v.s, (d.y - TOP) * v.s, COL[d.k][1], 1, .5); }
    if (e === 'pop') { snd('pop', d.rows.length + d.wave - 1); for (const y of d.rows) for (let x = 0; x < W; x++) v.burst((x + .5) * v.s, (y - TOP + .5) * v.s, COL[t.g[y * W + x].k][0], 3); const y = d.rows[0] - TOP; if (d.rows.length > 1) v.word(CHEER[Math.min(4, d.rows.length)], y, true); if (d.wave > 1) v.word(`Chain x${d.wave}!`, y + 1.3, true); }
    if (e === 'star') { snd('star'); v.burst(W / 2 * v.s, (H - 2) * v.s, '#ffd21f', 14, 1.7); } if (e === 'stage') { snd('stage'); v.word(`Tank ${d}`, 6, true); } if (e === 'attack' && hooks.solo !== true) { snd('attack'); v.word(`${d} goo sent!`, 3); } if (e === 'block') v.word('Blocked!', 4); if (e === 'rise') { snd('goo'); v.kick = still.matches ? 0 : .5; }
    hooks.on?.(e, d);
  }, stages);
  return { t, v, box, act: a => t.act(a), hit(n) { t.incoming += n; snd('warn'); }, meter() { meter.style.height = Math.min(100, t.incoming / H * 100) + '%'; meter.classList.toggle('on', t.incoming > 0); }, full() { const i = t.g.findIndex(Boolean); return i < 0 ? 0 : Math.max(0, 1 - ((i / W | 0) - TOP) / 9); } };
};
// Runs the clock even when the page is in the background; draws only when it is in front.
const loop = step => { let last = performance.now(), raf, dead = false; const go = draw => { if (dead) return; const now = performance.now(), ms = Math.min(1500, now - last); last = now; step(ms, draw); }, f = () => { go(true); raf = requestAnimationFrame(f); }, iv = setInterval(() => { if (performance.now() - last > 45) go(false); }, 40); f(); return () => { dead = true; clearInterval(iv); cancelAnimationFrame(raf); }; };
const run = (t, ms) => { for (let q = ms; q > 0; q -= 20) t.tick(Math.min(20, q)); };
const starline = (el, s, n) => { const k = `${s}/${n}`; if (el.dataset.k !== k) { el.dataset.k = k; el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3 7 7.400.600-5.600 4.900 1.700 7.300L12 17.900l-6.500 3.900 1.700-7.300L1.600 9.600 9 9z"/></svg>${k}`; } };

const jelly = {
  id: 'stack', name: 'Jelly Stack', tag: 'Stack, pop, free the stars', color: '#4b2bd6', duel: true, par: l => 40 + l * 3,
  how: 'Fill a row to pop it. Pop every star to finish. In a duel, popping two or more rows at once sends goo to your rival. Don’t stack over the top!',
  icon: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 38a7 7 0 0 1 7-7h11V20a7 7 0 0 1 7-7h6a7 7 0 0 1 7 7v31H15a7 7 0 0 1-7-7z" transform="translate(-2 3)" fill="#ff4f9a"/><path d="M50 54V31a5 5 0 0 1 10 0v18a5 5 0 0 1-5 5z" fill="#2fd3ff"/><circle cx="27" cy="43" r="4.500" fill="#fff"/><circle cx="36" cy="43" r="4.500" fill="#fff"/><circle cx="28" cy="44" r="2.200" fill="#1d1440"/><circle cx="37" cy="44" r="2.200" fill="#1d1440"/><path d="m13 5 2.700 6 6.300.600-4.700 4.200 1.400 6.200-5.700-3.300L7.300 22l1.400-6.200L4 11.600 10.300 11z" fill="#ffd21f"/></svg>`,
  create: S.create, bot: (p, skill, put, hits) => S.bot(p, skill, put, hits),
  mount(el, p, api) {
    const link = api.link, side = h('div', 'jside'), nx = h('canvas', 'jnext'), score = h('div', 'jstars'), foes = h('div', 'jfoes'), wrap = h('div', 'jwrap'), seen = {}, views = new Map(); let over = false, sent = {}, turn = 0, lastSent = 0, lastRead = 0;
    const fly = n => { const to = foes.querySelector('canvas'); if (!to || still.matches) return; const a = me.v.cv.getBoundingClientRect(), b = to.getBoundingClientRect(); for (let i = 0; i < Math.min(5, n + 1); i++) { const g = h('i', 'jglob'); g.style.left = a.left + a.width / 2 + 'px'; g.style.top = a.top + a.height * .55 + 'px'; document.body.append(g); g.animate([{ transform: 'scale(.4)' }, { transform: `translate(${(b.left + b.width / 2 - a.left - a.width / 2) * .5}px,${-70 - i * 14}px) scale(1.300)`, offset: .5 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height * .8 - a.top - a.height * .55}px) scale(.6)` }], { duration: 480 + i * 60, easing: 'ease-in' }).onfinish = () => g.remove(); } };
    const me = seat(p, link ? 3 : p.solo, { solo: !link, on(e, d) {
      if (e === 'attack' && link) { const f = link.rivals().filter(r => !r.out); if (f.length) { const r = f[turn++ % f.length]; sent = { ...sent, [r.id]: (sent[r.id] || 0) + d }; fly(d); } }
      if (e === 'star') api.progress(me.t.stars / me.t.total);
      if (e === 'won' || e === 'out') { over = true; push(); tune.stop(); e === 'won' ? api.win() : api.fail('Stacked over the top'); }
    } });
    const push = () => { lastSent = performance.now(); link?.send({ v: me.t.view(), a: sent }); }, tune = music();
    const act = a => { if (!over) { hold = 0; me.act(a); } }; let aim = null, hold = 0; // a hint stops the clock on the falling piece until you touch it
    api.hint(() => { const t = me.t, c = t.cur; if (over || !c || t.phase !== 'play') return ''; const b = S.choices(t)[0]; if (!b) return ''; aim = { n: t.n, r: b.r, x: b.x }; hold = performance.now() + 5000; const same = r => JSON.stringify(PIECES[c.k][r].cells) === JSON.stringify(PIECES[c.k][b.r].cells); let k = 0; while (k < 3 && !same((c.r + k) % 4)) k++; return `${k ? `Turn it ${k === 1 ? 'once' : k + ' times'}, then drop` : 'Drop'} it on the white outline.`; });
    const drawAim = () => { const t = me.t, c = t.cur; if (!aim || !c || aim.n !== t.n) return; const q = PIECES[c.k][aim.r], x = me.v.x, s = me.v.s; let y = Math.max(0, TOP - q.h); if (t.hits(c.k, aim.r, aim.x, y)) return; while (!t.hits(c.k, aim.r, aim.x, y + 1)) y++; x.save(); x.lineWidth = Math.max(2.5, s * .13); x.strokeStyle = '#fff'; x.fillStyle = `rgba(255,255,255,${.28 + .12 * Math.sin(performance.now() / 160)})`; for (const e of q.cells) { x.beginPath(); x.roundRect((aim.x + e.x) * s + 2, (y + e.y - TOP) * s + 2, s - 4, s - 4, s * .22); x.fill(); x.stroke(); } x.restore(); };
    side.append(h('b', 'jlab', 'Next'), nx, score, foes); wrap.append(me.box, side); el.append(wrap, pad(act, ['left', 'turn', 'drop', 'right'])); swipe(me.box, me.v, act);
    const fit = () => { const n = link ? link.rivals().length : 0, vw = el.clientWidth, wide = vw >= 600, av = tall() - 100 - 74 - (link ? 48 : 0); let sw = wide ? 120 : Math.max(78, Math.min(104, vw * .27)), s; if (wide && n === 1) s = Math.floor(Math.min((vw - 120 - 34) / 16, (av - 26) / H)); else s = Math.floor(Math.min((vw - sw - 14) / W, av / H)); s = Math.max(13, Math.min(38, s)); me.v.size(s); wrap.classList.toggle('wide', wide && n === 1); me.foe = wide && n === 1 ? s : n > 1 ? Math.floor((sw - 6) / 2 / W) : Math.floor(sw / W); me.nx = Math.min(24, sw / 4.4); }; fit();
    const key = e => { const a = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ArrowDown: 'soft', ' ': 'drop', a: 'left', d: 'right', w: 'turn', s: 'soft' }[e.key]; if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (e.repeat && (a === 'drop' || a === 'turn')) return; act(a); }; addEventListener('keydown', key); addEventListener('resize', fit);
    const readFoes = () => {
      const rs = link.rivals().slice(0, 5); if (rs.length !== views.size) { foes.textContent = ''; views.clear(); }
      for (const r of rs) {
        let f = views.get(r.id); if (!f) { const box = h('div', 'jfoe'), v = new View(), st = h('span', 'jstars'); box.append(h('b', '', r.name), v.cv, st); foes.append(box); views.set(r.id, f = { v, st }); fit(); }
        if (r.hits > (seen[r.id] || 0)) { const n = Math.min(12, r.hits - (seen[r.id] || 0)); seen[r.id] = r.hits; if (!over) me.hit(n); } f.out = r.out; f.v.size(me.foe); if (r.v !== f.raw) { f.raw = r.v; f.t = S.readView(r.v) || f.t; }
      }
    };
    const stop = loop((ms, draw) => {
      if (!over && performance.now() > hold) run(me.t, ms); const now = performance.now(); if (link && now - lastRead > 90) { lastRead = now; readFoes(); } if (link && !over && now - lastSent > 120) push(); if (!draw) return;
      me.v.draw(me.t, ms, true, me.t.phase === 'out' ? 'Splat!' : me.t.phase === 'won' ? 'Done!' : ''); drawAim(); me.meter(); tune.heat(me.full()); drawNext(nx, me.t, me.nx); starline(score, me.t.stars, me.t.total); for (const f of views.values()) if (f.t) { f.v.draw(f.t, ms, false, f.out ? 'Splat!' : ''); starline(f.st, f.t.stars, f.t.total); }
    });
    return () => { over = true; stop(); tune.stop(); removeEventListener('keydown', key); removeEventListener('resize', fit); document.querySelectorAll('.jglob').forEach(g => g.remove()); };
  },
  // Two people on one screen: face to face across a phone, or side by side on a big screen with a keyboard.
  mountTwo(el, p, api) {
    let over = false; const wide = el.clientWidth >= 600, tune = music(), wrap = h('div', 'jduo' + (wide ? ' wide' : '')), end = w => { if (over) return; over = true; tune.stop(); api.finish(w); };
    const seats = [0, 1].map(i => { const s = seat(p, 3, { on(e, d) { if (e === 'attack') seats[1 - i].hit(d); if (e === 'won') end(i); if (e === 'out') end(1 - i); } }), half = h('div', 'jhalf' + (i && !wide ? ' turned' : '')), st = h('div', 'jstars'), nx = h('canvas', 'jnext'), act = a => { if (!over) s.act(a); }; s.st = st; s.nx = nx; const l = h('div', 'jcol'), r = h('div', 'jcol'); l.append(h('b', 'jlab', api.names[i]), st, pad(act, ['turn', 'left'])); r.append(nx, pad(act, ['drop', 'right'])); half.append(l, s.box, r); swipe(s.box, s.v, act, i && !wide); return Object.assign(s, { half, act2: act }); });
    wrap.append(...(wide ? seats : seats.slice().reverse()).map(s => s.half)); el.append(wrap);
    const fit = () => { const c = Math.floor(wide ? Math.min((el.clientWidth / 2 - 180) / W, (tall() - 130) / H) : Math.min((el.clientWidth - 150) / W, (tall() - 112) / 2 / H)); seats.forEach(s => s.v.size(Math.max(10, Math.min(38, c)))); }; fit(); addEventListener('resize', fit);
    const K = [{ a: 'left', d: 'right', w: 'turn', s: 'drop' }, { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', ArrowDown: 'drop' }], key = e => K.forEach((k, i) => { const a = k[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (a) { e.preventDefault(); if (!e.repeat || a === 'left' || a === 'right') seats[i].act2(a); } }); addEventListener('keydown', key);
    const stop = loop((ms, draw) => { if (!over) seats.forEach(s => { if (!over) run(s.t, ms); }); if (draw) seats.forEach(s => { s.v.draw(s.t, ms, true, s.t.phase === 'out' ? 'Splat!' : s.t.phase === 'won' ? 'Done!' : ''); s.meter(); drawNext(s.nx, s.t, wide ? 18 : 13); starline(s.st, s.t.stars, s.t.total); }); tune.heat(Math.max(...seats.map(s => s.full()))); });
    return () => { over = true; stop(); tune.stop(); removeEventListener('keydown', key); removeEventListener('resize', fit); };
  },
};
BR.games.unshift(jelly);
})();
