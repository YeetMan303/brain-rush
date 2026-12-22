// The ten games. Each one: { id, name, tag, how, color, icon, par(level), create(seed, level), mount(el, puzzle, api) -> cleanup }
// api: progress(0..1), win(), fail(message), score(n), sfx(name), solo
(() => {
const BR = globalThis.BR;
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const btn = (txt, cls, fn) => { const b = h('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
const svg = s => { const t = document.createElement('div'); t.innerHTML = s; return t.firstElementChild; };
const MC = { A: '#f58220', B: '#e0242b', C: '#1f4fd8', D: '#f59bb8', E: '#17885a', F: '#f7f7f2', G: '#56b9ea', H: '#e23a92', I: '#ffd21f', J: '#7b3fa6', K: '#7ed348', L: '#9aa3ad' };
BR.marbleColors = MC;
const ic = b => `<svg viewBox="0 0 64 64" aria-hidden="true">${b}</svg>`;
const ball = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><ellipse cx="${x - r * .3}" cy="${y - r * .38}" rx="${r * .34}" ry="${r * .24}" fill="#fff" opacity=".75"/>`;
// Drag helper: one handler for finger and mouse.
const drag = (el, { start, move, end }) => {
  let id = null;
  el.addEventListener('pointerdown', e => { if (id !== null || start(e) === false) return; id = e.pointerId; try { el.setPointerCapture(id); } catch {} e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, e => { if (e.pointerId === id) { id = null; end(e); } });
};

const marble = {
  id: 'marble', name: 'Marble Fit', tag: 'Fill the tray', color: '#1f4fd8', par: l => 25 + l * 7,
  how: 'Drag every marble piece into the tray so no holes are left. Tap a piece to turn it, or use Flip.',
  icon: ic([[12,14,'I'],[32,14,'I'],[52,14,'B'],[12,33,'K'],[32,33,'I'],[52,33,'B'],[12,52,'K'],[32,52,'G'],[52,52,'G']].map(([x, y, c]) => ball(x, y, 9, MC[c])).join('')),
  create: BR.marble.create,
  mount(el, p, api) {
    const { W, H, rot, flip, norm } = BR.marble, g = p.fixed.slice();
    const board = h('div', 'mtray'), tray = h('div', 'mpieces'), bar = h('div', 'bar');
    const cells = g.map((c, i) => { const d = h('div', 'mcell'); if (c) d.append(bead(c)); board.append(d); return d; });
    function bead(c) { const b = h('i', 'bead'); b.style.setProperty('--c', MC[c]); return b; }
    const pcs = p.tray.map(t => ({ id: t.id, cells: norm(t.cells), at: null, el: h('div', 'mpiece') })); let sel = null, ghost = null;
    const draw = pc => {
      pc.el.textContent = ''; const w = Math.max(...pc.cells.map(c => c[0])) + 1, ht = Math.max(...pc.cells.map(c => c[1])) + 1;
      pc.el.style.setProperty('--w', w); pc.el.style.setProperty('--h', ht);
      for (const [x, y] of pc.cells) { const b = bead(pc.id); b.style.left = `calc(var(--s) * ${x})`; b.style.top = `calc(var(--s) * ${y})`; pc.el.append(b); }
      pc.el.classList.toggle('sel', pc === sel); pc.el.hidden = !!pc.at;
    };
    const paint = () => { cells.forEach((d, i) => { d.classList.remove('hint'); if (!p.fixed[i]) { d.textContent = ''; if (g[i]) d.append(bead(g[i])); } }); pcs.forEach(draw); api.progress(pcs.filter(x => x.at).length / pcs.length); };
    const pick = pc => { sel = pc; pcs.forEach(draw); };
    const lift = pc => { g.forEach((c, i) => { if (c === pc.id && !p.fixed[i]) g[i] = ''; }); pc.at = null; };
    let cur = null, off, moved, sx, sy, from;
    const spot = e => { // which cells would the held piece land on?
      const r = board.getBoundingClientRect(), s = cells[1].getBoundingClientRect().left - cells[0].getBoundingClientRect().left, c0 = cells[0].getBoundingClientRect();
      const gx = Math.round((e.clientX - off[0] * s - c0.left) / s), gy = Math.round((e.clientY - off[1] * s - lift_(e) - c0.top) / s);
      const at = cur.cells.map(([x, y]) => [x + gx, y + gy]);
      return at.every(([x, y]) => x >= 0 && y >= 0 && x < W && y < H && !g[y * W + x]) ? at.map(([x, y]) => y * W + x) : null;
    };
    const lift_ = e => e.pointerType === 'touch' ? 56 : 0; // keep the piece visible above a finger
    const begin = (pc, e) => { cur = pc; from = pc.at; moved = false; sx = e.clientX; sy = e.clientY; off = [(Math.max(...pc.cells.map(c => c[0])) + 1) / 2, (Math.max(...pc.cells.map(c => c[1])) + 1) / 2]; };
    drag(el, {
      start(e) {
        const t = e.target.closest('.mpiece'), c = e.target.closest('.mcell');
        if (t) { begin(pcs.find(x => x.el === t), e); return; }
        if (c) { const i = cells.indexOf(c); if (g[i] && !p.fixed[i]) { begin(pcs.find(x => x.id === g[i]), e); return; } }
        return false;
      },
      move(e) {
        if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 7) return;
        if (!moved) { moved = true; sel = cur; if (cur.at) lift(cur); paint(); cur.el.style.visibility = 'hidden'; ghost = cur.el.cloneNode(true); ghost.className = 'mpiece ghost'; ghost.hidden = false; ghost.style.visibility = ''; ghost.style.setProperty('--s', cells[1].getBoundingClientRect().left - cells[0].getBoundingClientRect().left + 'px'); document.body.append(ghost); }
        const s = parseFloat(ghost.style.getPropertyValue('--s'));
        ghost.style.transform = `translate(${e.clientX - off[0] * s}px, ${e.clientY - off[1] * s - lift_(e)}px)`;
        cells.forEach(d => d.classList.remove('hint')); (spot(e) || []).forEach(i => cells[i].classList.add('hint'));
      },
      end(e) {
        const pc = cur; if (ghost) { ghost.remove(); ghost = null; } pc.el.style.visibility = '';
        if (!moved) { if (from) { lift(pc); sel = pc; } else if (sel === pc) { pc.cells = rot(pc.cells); api.sfx('tick'); } else sel = pc; paint(); return; }
        const at = e.type === 'pointerup' && spot(e);
        if (at) { at.forEach(i => g[i] = pc.id); pc.at = at; sel = null; api.sfx('place'); }
        paint(); if (g.every(Boolean)) api.win();
      },
    });
    const turn = f => () => { if (!sel) sel = pcs.find(x => !x.at); if (sel && !sel.at) { sel.cells = f(sel.cells); api.sfx('tick'); paint(); } };
    bar.append(btn('Turn', 'b', turn(rot)), btn('Flip', 'b', turn(flip)), btn('Clear', 'b', () => { pcs.forEach(x => x.at && lift(x)); paint(); }));
    pcs.forEach(x => tray.append(x.el)); el.append(board, bar, tray); paint();
    return () => ghost && ghost.remove();
  },
};

const carCol = ['#ffd21f', '#1f4fd8', '#17885a', '#f58220', '#7b3fa6', '#56b9ea', '#e23a92', '#7ed348', '#f7f7f2', '#9aa3ad', '#b0672c', '#0f8f96', '#f59bb8', '#5a6470'];
const carArt = (c, v, len, me) => {
  const L = len * 60 - 8, body = `<rect x="4" y="6" width="${L}" height="48" rx="${len === 3 ? 7 : 14}" fill="${c}"/><rect x="4" y="38" width="${L}" height="16" rx="8" fill="#000" opacity=".16"/>` +
    (len === 3 ? `<rect x="10" y="12" width="${L - 52}" height="36" rx="4" fill="#fff" opacity=".28"/><rect x="${L - 32}" y="11" width="13" height="38" rx="5" fill="#16202b"/>`
      : `<rect x="${L * .24}" y="11" width="${L * .5}" height="38" rx="9" fill="#16202b"/><rect x="${L * .36}" y="12" width="${L * .25}" height="36" rx="5" fill="${c}"/>`) +
    `<rect x="${L - 3}" y="11" width="6" height="9" rx="3" fill="#fff8c9"/><rect x="${L - 3}" y="40" width="6" height="9" rx="3" fill="#fff8c9"/>` + (me ? `<path d="M${L * .4} 30h14m-6-6 6 6-6 6" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : '');
  return v ? `<svg viewBox="0 0 60 ${len * 60}"><g transform="translate(60 0) rotate(90)">${body}</g></svg>` : `<svg viewBox="0 0 ${len * 60} 60">${body}</svg>`;
};
const cars = {
  id: 'cars', name: 'Car Jam', tag: 'Get the red car out', color: '#e0242b', par: l => 15 + l * 5,
  how: 'Slide cars and trucks along their lane. Clear a path and drive the red car out the right side.',
  icon: ic(`<g transform="translate(2 14) scale(.5 .6)">${carArt('#fff', false, 2).replace(/<\/?svg[^>]*>/g, '')}</g><path d="M8 58h48" stroke="#fff" stroke-width="4" stroke-dasharray="9 7"/>`),
  create: BR.cars.create,
  mount(el, p, api) {
    const pos = p.cars.map(c => c.v ? c.y : c.x), first = pos.slice(), hist = [], lot = h('div', 'lot'), info = h('p', 'info');
    const xi = p.cars.findIndex(c => c.id === 'X'); let won = false;
    const exit = h('div', 'exit', 'Exit'); exit.style.top = p.cars[xi].y / 6 * 100 + '%'; lot.append(exit);
    const els = p.cars.map((c, i) => { const d = h('div', 'car'); d.append(svg(carArt(i === xi ? '#e0242b' : carCol[i % carCol.length], c.v, c.len, i === xi))); d.style.width = (c.v ? 1 : c.len) / 6 * 100 + '%'; d.style.height = (c.v ? c.len : 1) / 6 * 100 + '%'; lot.append(d); return d; });
    const put = (i, t) => { const c = p.cars[i]; els[i].style.left = (c.v ? c.x : t) / 6 * 100 + '%'; els[i].style.top = (c.v ? t : c.y) / 6 * 100 + '%'; };
    const paint = () => { pos.forEach((t, i) => put(i, t)); info.textContent = `Moves: ${hist.length}  ·  Best possible: ${p.best}`; api.progress(Math.min(0.95, hist.length / (p.best * 1.6))); };
    const room = i => { const c = p.cars[i], occ = new Set(); p.cars.forEach((o, j) => { if (j !== i) for (let k = 0; k < o.len; k++) occ.add(o.v ? (pos[j] + k) * 6 + o.x : o.y * 6 + pos[j] + k); }); const f = t => occ.has(c.v ? t * 6 + c.x : c.y * 6 + t); let a = pos[i], b = pos[i]; while (a > 0 && !f(a - 1)) a--; while (b + c.len < 6 && !f(b + c.len)) b++; return [a, b]; };
    let i, s, lim, t;
    drag(lot, {
      start(e) { const d = e.target.closest('.car'); if (!d || won) return false; i = els.indexOf(d); s = p.cars[i].v ? e.clientY : e.clientX; lim = room(i); t = pos[i]; d.classList.add('held'); },
      move(e) { t = Math.max(lim[0], Math.min(lim[1], pos[i] + ((p.cars[i].v ? e.clientY : e.clientX) - s) / (lot.clientWidth / 6))); put(i, t); },
      end() { els[i].classList.remove('held'); const n = Math.round(t); if (n !== pos[i]) { hist.push([i, pos[i]]); pos[i] = n; api.sfx('place'); } paint(); if (pos[xi] === 4) { won = true; els[xi].style.left = '110%'; api.win(); } },
    });
    const bar = h('div', 'bar'); bar.append(btn('Undo', 'b', () => { const m = !won && hist.pop(); if (m) { pos[m[0]] = m[1]; paint(); } }), btn('Start over', 'b', () => { if (!won) { hist.length = 0; first.forEach((v, k) => pos[k] = v); paint(); } }));
    const wrap = h('div', 'lotwrap'); wrap.append(lot); el.append(wrap, info, bar); paint();
  },
};

const water = {
  id: 'water', name: 'Water Works', tag: 'Which tank fills first?', color: '#0f8f96', par: l => 14 + l * 1.4,
  how: 'Water pours into the top tank and leaves by its lowest open pipe. A red plug blocks a pipe. Tap the tank that fills to the top first.',
  icon: ic('<path d="M32 6c10 14 18 22 18 34a18 18 0 0 1-36 0C14 28 22 20 32 6z" fill="#fff"/><path d="M22 40a10 10 0 0 0 9 10" stroke="#56b9ea" stroke-width="5" fill="none" stroke-linecap="round"/>'),
  create: BR.water.create,
  mount(el, p, api) {
    let k = 0, busy = false, timers = []; const info = h('p', 'info'), box = h('div', 'waterbox'); el.append(info, box);
    const later = (f, ms) => timers.push(setTimeout(f, ms));
    const show = () => {
      const { t, path } = p.rounds[k], n = t.length, PX = 72, PY = 92, W = PX * n + 8, TW = 44, TH = 52, cx = (y, i) => W / 2 + (i - y / 2) * PX, ty = y => 26 + y * PY;
      let pipes = '', tanks = '';
      t.forEach((row, y) => row.forEach((c, i) => {
        const x = cx(y, i), top = ty(y);
        for (const [s, d] of [[c.l, -1], [c.r, 1]]) if (s) {
          const oy = top + TH - 6 - s.h * TH * .85, ex = x + d * 30, wall = x + d * TW / 2, dest = ty(y + 1) + 8, path_ = `M${wall} ${oy}H${ex}V${dest}`;
          pipes += `<path d="${path_}" class="pipe"/><path d="${path_}" class="pin"/><path d="${path_}" class="pw" data-e="${y},${i},${d}" pathLength="1"/>`;
          if (s.plug) pipes += `<rect x="${ex - 8}" y="${oy + 7}" width="16" height="8" rx="2" fill="#e0242b" stroke="#fff" stroke-width="1.5"/>`;
        }
        tanks += `<g class="tank" data-t="${y},${i}" role="button" tabindex="0" aria-label="Tank ${y * (y + 1) / 2 + i + 1}"><rect x="${x - TW / 2 - 4}" y="${top - 4}" width="${TW + 8}" height="${TH + 8}" fill="transparent"/><clipPath id="c${y}${i}"><rect x="${x - TW / 2}" y="${top}" width="${TW}" height="${TH}" rx="6"/></clipPath><rect x="${x - TW / 2}" y="${top}" width="${TW}" height="${TH}" rx="6" fill="#fff"/><g clip-path="url(#c${y}${i})"><rect class="lvl" data-l="${y},${i}" x="${x - TW / 2}" y="${top}" width="${TW}" height="${TH}"/></g><path d="M${x - TW / 2} ${top}v${TH - 6}q0 6 6 6h${TW - 12}q6 0 6-6V${top}" class="glass"/><text x="${x}" y="${top + 33}">${y * (y + 1) / 2 + i + 1}</text></g>`;
      }));
      box.textContent = ''; const s = svg(`<svg viewBox="0 0 ${W} ${ty(n - 1) + TH + 10}" style="max-width:${n * 105}px"><path d="M${W / 2} 0v28" stroke="#2f9be0" stroke-width="7"/>${pipes}${tanks}</svg>`); box.append(s);
      info.textContent = `Tank set ${k + 1} of ${p.rounds.length}`;
      const pour = done => { // play the real flow, tank by tank
        path.forEach(([y, i], j) => {
          const next = path[j + 1], c = t[y][i], lvl = s.querySelector(`[data-l="${y},${i}"]`), out = next && (next[1] === i ? c.l : c.r);
          later(() => { lvl.style.transform = `translateY(${out ? (1 - (6 / TH + out.h * .85)) * TH : 3}px)`; }, j * 420);
          if (next) later(() => s.querySelector(`[data-e="${y},${i},${next[1] === i ? -1 : 1}"]`).classList.add('on'), j * 420 + 260);
        });
        later(done, path.length * 420 + 350);
      };
      const guess = g => {
        if (busy) return; busy = true; const [y, i] = path[path.length - 1], ok = g.dataset.t === `${y},${i}`;
        g.classList.add(ok ? 'yes' : 'no'); api.sfx(ok ? 'good' : 'bad'); info.textContent = ok ? 'Right! Watch it fill.' : 'Not that one. Watch, then try a new set.';
        if (ok && k === p.rounds.length - 1) { pour(() => {}); api.progress(1); return api.win(); }
        pour(() => { busy = false; if (ok) { k++; api.progress(k / p.rounds.length); show(); } else { later(() => { p.rounds[k] = BR.water.create((p.redo = (p.redo || 9) * 31 + k) >>> 0, api.level).rounds[0]; show(); }, 500); } });
      };
      s.querySelectorAll('.tank').forEach(g => { g.onclick = () => guess(g); g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); guess(g); } }; });
    };
    show(); return () => timers.forEach(clearTimeout);
  },
};

const rope = {
  id: 'rope', name: 'Rope Drop', tag: 'Cut it at the right time', color: '#17885a', par: l => 10 + l * 1.5,
  how: 'Swipe across a rope to cut it. Drop the marble into the basket and keep it off the red spikes.',
  icon: ic('<path d="M32 2v26" stroke="#fff" stroke-width="4"/>' + ball(32, 32, 10, '#ffd21f') + '<path d="M14 46h36l-5 14H19z" fill="#fff"/>'),
  create: BR.rope.create,
  mount(el, L, api) {
    const R = BR.rope, cv = h('canvas', 'rope'), info = h('p', 'info', 'Swipe a rope to cut it'), c = cv.getContext('2d'); let s = R.start(L), raf, last = 0, acc = 0, tries = 1, trail = null, dead = 0, won = false;
    const reset = () => { if (!won) { s = R.start(L); dead = 0; tries++; info.textContent = `Try ${tries}`; api.progress(0); } };
    const bar = h('div', 'bar'); bar.append(btn('Try again', 'b', reset)); el.append(cv, info, bar);
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 360 / r.width, (e.clientY - r.top) * 480 / r.height]; };
    const cross = (a, b, p, q) => { const d = (o, m, n) => (m[0] - o[0]) * (n[1] - o[1]) - (m[1] - o[1]) * (n[0] - o[0]); return d(a, b, p) * d(a, b, q) < 0 && d(p, q, a) * d(p, q, b) < 0; };
    const cut = (a, b) => s.ropes.forEach(r => { if (!r.cut && cross(a, b, [r.x, r.y], [s.x, s.y])) { r.cut = true; r.gone = s.t; api.sfx('snip'); api.progress(0.8 * s.ropes.filter(x => x.cut).length / s.ropes.length); } });
    drag(cv, { start(e) { trail = [at(e)]; }, move(e) { const p = at(e); cut(trail[trail.length - 1], p); trail.push(p); if (trail.length > 10) trail.shift(); }, end() { trail = null; } });
    const rr = (b, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(b[0], b[1], b[2], b[3], 5); c.fill(); };
    const draw = () => {
      const k = Math.min(3, devicePixelRatio || 1) * cv.clientWidth / 360; if (cv.width !== Math.round(360 * k)) { cv.width = Math.round(360 * k); cv.height = Math.round(480 * k); }
      c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#d9f2e4'; c.fillRect(0, 0, 360, 480);
      c.fillStyle = '#bfe6d0'; c.beginPath(); c.ellipse(80, 490, 190, 90, 0, 0, 7); c.ellipse(320, 495, 160, 120, 0, 0, 7); c.fill();
      c.fillStyle = '#8a5a2b'; c.fillRect(0, 0, 360, 18); c.fillStyle = '#6f4620'; c.fillRect(0, 14, 360, 4);
      (L.walls || []).forEach(b => { rr(b, '#8a5a2b'); rr([b[0], b[1], b[2], 5], '#b98246'); });
      (L.spikes || []).forEach(b => { c.fillStyle = '#e0242b'; const n = Math.round(b[2] / 12), w = b[2] / n; c.beginPath(); for (let i = 0; i < n; i++) { c.moveTo(b[0] + i * w, b[1] + 8); c.lineTo(b[0] + (i + .5) * w, b[1] - 3); c.lineTo(b[0] + (i + 1) * w, b[1] + 8); } c.fill(); rr([b[0], b[1] + 6, b[2], 8], '#a3141a'); });
      const bx = R.basketX(L, s.t), by = L.basket[1];
      c.lineWidth = 5; c.lineCap = 'round'; for (const r of s.ropes) {
        c.strokeStyle = '#c98f3d'; c.beginPath(); c.moveTo(r.x, r.y);
        if (r.cut) { const u = (s.t - r.gone) * 4; if (u < 1) { c.globalAlpha = 1 - u; c.lineTo(r.x + (s.x - r.x) * .4, r.y + (s.y - r.y) * .4 + u * 40); c.stroke(); c.globalAlpha = 1; } }
        else { const sag = Math.max(0, r.len - Math.hypot(s.x - r.x, s.y - r.y)); c.quadraticCurveTo((r.x + s.x) / 2, (r.y + s.y) / 2 + sag * 1.5, s.x, s.y); c.stroke(); }
        c.fillStyle = '#16202b'; c.beginPath(); c.arc(r.x, r.y, 8, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(r.x - 2, r.y - 2, 2.5, 0, 7); c.fill();
      }
      const y = won ? by + 12 : s.y, x = won ? bx : s.x, gr = c.createRadialGradient(x - 5, y - 6, 2, x, y, 16); gr.addColorStop(0, '#fff6c2'); gr.addColorStop(.35, '#ffd21f'); gr.addColorStop(1, '#d99a00'); c.fillStyle = gr; c.beginPath(); c.arc(x, y, R.R, 0, 7); c.fill();
      c.fillStyle = '#16202b'; c.beginPath(); c.arc(x - 5, y - 1, 2, 0, 7); c.arc(x + 5, y - 1, 2, 0, 7); c.fill(); c.lineWidth = 2; c.strokeStyle = '#16202b'; c.beginPath(); c.arc(x, y + 3, 4, .2, 2.9); c.stroke();
      c.fillStyle = '#1f4fd8'; c.beginPath(); c.moveTo(bx - 34, by); c.lineTo(bx + 34, by); c.lineTo(bx + 25, by + 40); c.lineTo(bx - 25, by + 40); c.fill(); rr([bx - 37, by - 5, 74, 10], '#4a76f0');
      if (trail && trail.length > 1) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); trail.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.stroke(); }
    };
    const loop = now => {
      raf = requestAnimationFrame(loop); acc += Math.min(0.05, (now - (last || now)) / 1000); last = now;
      while (acc >= R.DT) { acc -= R.DT; R.step(L, s); }
      if (s.state === 'won' && !won) { won = true; api.win(); }
      if (s.state === 'lost' && !dead) { dead = now; info.textContent = 'Missed it!'; api.sfx('bad'); }
      if (dead && now - dead > 650) reset();
      draw();
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  },
};

const words = {
  id: 'words', name: 'Word Forge', tag: 'Five letters, many words', color: '#f58220', timed: 75, par: () => 75,
  how: 'Make as many words as you can from the five letters before time runs out. Three letters score 1, four score 2, all five score 5.',
  icon: ic('<rect x="6" y="8" width="24" height="24" rx="5" fill="#fff"/><rect x="34" y="20" width="24" height="24" rx="5" fill="#fff"/><rect x="10" y="36" width="20" height="20" rx="5" fill="#fff" opacity=".6"/><path d="M13 27l5-14 5 14m-8-4h6M41 26v12h8" stroke="#c45a00" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  create: BR.words.create,
  mount(el, p, api) {
    let cur = [], pts = 0; const found = new Set(), all = new Set(p.all), order = [0, 1, 2, 3, 4];
    const goal = h('p', 'info'), line = h('div', 'wline'), msg = h('p', 'wmsg'), rack = h('div', 'rack'), list = h('div', 'wlist'), bar = h('div', 'bar');
    const say = (t, ok) => { msg.textContent = t; msg.className = 'wmsg ' + (ok ? 'ok' : 'no'); };
    const paint = () => { line.textContent = cur.map(i => p.letters[i]).join('').toUpperCase() || ' '; tiles.forEach((b, i) => { b.disabled = cur.includes(i); b.style.order = order.indexOf(i); }); goal.textContent = `${pts} points` + (api.solo ? `  ·  Goal: ${p.target}` : ''); };
    const tiles = p.letters.map((c, i) => btn(c.toUpperCase(), 'tile', () => { cur.push(i); api.sfx('tick'); paint(); })); rack.append(...tiles);
    const enter = () => {
      const w = cur.map(i => p.letters[i]).join(''); cur = [];
      if (w.length < 3) say('Three letters or more'); else if (found.has(w)) say(`You already have ${w.toUpperCase()}`); else if (!all.has(w)) { say(`${w.toUpperCase()} isn’t in the list`); api.sfx('bad'); }
      else { found.add(w); const v = BR.words.points(w); pts += v; say(`${w.toUpperCase()}  +${v}`, true); list.prepend(h('span', '', w)); api.sfx('good'); api.score(pts); api.progress(Math.min(1, pts / p.target)); }
      paint();
    };
    const del = () => { cur.pop(); paint(); };
    bar.append(btn('Delete', 'b', del), btn('Shuffle', 'b', () => { order.sort(() => Math.random() - .5); paint(); }), btn('Enter', 'b main', enter));
    const key = e => { if (e.ctrlKey || e.metaKey) return; if (e.key === 'Enter') { e.preventDefault(); enter(); } else if (e.key === 'Backspace') del(); else { const i = p.letters.findIndex((c, j) => c === e.key.toLowerCase() && !cur.includes(j)); if (i >= 0) { cur.push(i); paint(); } } };
    addEventListener('keydown', key); el.append(goal, line, msg, rack, bar, list); paint(); api.score(0);
    return () => removeEventListener('keydown', key);
  },
};

const guess = {
  id: 'guess', name: 'Five Guess', tag: 'Find the hidden word', color: '#7b3fa6', par: l => 60 + l,
  how: 'You get five guesses at a five letter word. Green is the right letter in the right place. Yellow is in the word but somewhere else.',
  icon: ic(['#7ed348', '#fff', '#ffd21f', '#fff', '#7ed348', '#7ed348', '#7ed348', '#7ed348', '#7ed348'].map((c, i) => `<rect x="${5 + i % 3 * 19}" y="${5 + (i / 3 | 0) * 19}" width="16" height="16" rx="3.5" fill="${c}"/>`).join('')),
  create: BR.guess.create,
  mount(el, p, api) {
    const grid = h('div', 'ggrid'), msg = h('p', 'info', p.given.length ? 'The letters shown are in the right place' : 'Five guesses. Good luck.'), kb = h('div', 'kb'), keys = {}, state = {}; let row = 0, cur = '', over = false, best = 0;
    const rows = Array.from({ length: 5 }, () => { const r = h('div', 'grow'), c = Array.from({ length: 5 }, () => h('div', 'gcell')); r.append(...c); grid.append(r); return c; });
    const paint = () => { if (row < 5) rows[row].forEach((d, i) => { const ghost = !cur[i] && p.given.includes(i); d.textContent = (cur[i] || (ghost ? p.word[i] : '')).toUpperCase(); d.className = 'gcell' + (cur[i] ? ' on' : '') + (ghost ? ' given' : ''); }); };
    const press = k => {
      if (over) return;
      if (k === 'Del') cur = cur.slice(0, -1);
      else if (k === 'Enter') {
        if (cur.length < 5) msg.textContent = 'Not enough letters';
        else if (!BR.words.dict().has(cur)) { msg.textContent = 'That word isn’t in the list'; api.sfx('bad'); grid.children[row].animate?.([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], 160); }
        else {
          const m = BR.guess.mark(cur, p.word), g = cur; m.forEach((v, i) => { rows[row][i].className = 'gcell m' + v; rows[row][i].textContent = g[i].toUpperCase(); state[g[i]] = Math.max(state[g[i]] ?? 0, v); keys[g[i]].className = 'key m' + state[g[i]]; });
          best = Math.max(best, m.filter(v => v === 2).length); row++; cur = ''; msg.textContent = `${5 - row} ${5 - row === 1 ? 'guess' : 'guesses'} left`; api.progress(best / 5); api.sfx('place');
          if (g === p.word) { over = true; msg.textContent = 'Got it!'; return api.win(); }
          if (row === 5) { over = true; msg.textContent = `The word was ${p.word.toUpperCase()}`; return api.fail(`The word was ${p.word.toUpperCase()}`); }
        }
      } else if (cur.length < 5) cur += k;
      paint();
    };
    for (const r of ['qwertyuiop', 'asdfghjkl', '>zxcvbnm<']) { const d = h('div', 'krow'); for (const c of r) { const k = c === '>' ? 'Enter' : c === '<' ? 'Del' : c, b = btn(k.length > 1 ? k : k.toUpperCase(), 'key' + (k.length > 1 ? ' wide' : ''), () => press(k)); keys[c] = b; d.append(b); } kb.append(d); }
    const key = e => { if (e.ctrlKey || e.metaKey) return; if (e.key === 'Enter') { e.preventDefault(); press('Enter'); } else if (e.key === 'Backspace') press('Del'); else if (/^[a-z]$/i.test(e.key)) press(e.key.toLowerCase()); };
    addEventListener('keydown', key); el.append(grid, msg, kb); paint(); return () => removeEventListener('keydown', key);
  },
};

const cage = {
  id: 'cage', name: 'Cage Numbers', tag: 'Sudoku with sums', color: '#e23a92', par: l => l <= 3 ? 30 : l <= 12 ? 70 : l <= 26 ? 160 : 300,
  how: 'Use each number once in every row and column. The numbers in each colored cage must add up to its small total.',
  icon: ic('<rect x="6" y="6" width="52" height="52" rx="7" fill="#fff"/><path d="M32 6v26h26M6 32h26v26" stroke="#e23a92" stroke-width="4" fill="none"/><path d="M16 14v11M40 41h8l-5 10M41 16h7v4h-7v5h7" stroke="#e23a92" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
  create: BR.cage.create,
  mount(el, p, api) {
    const n = p.n, g = Array(n * n).fill(0), grid = h('div', 'cgrid'), pad = h('div', 'pad'), tint = ['#ffe58a', '#bfe3f7', '#cdeeb0', '#fbd0de', '#dccbea']; let sel = 0, over = false; grid.style.setProperty('--n', n);
    const col = []; p.cages.forEach((c, k) => { const near = new Set(); c.cells.forEach(i => [[i - n, i >= n], [i + n, i < n * n - n], [i - 1, i % n], [i + 1, i % n < n - 1]].forEach(([j, ok]) => { if (ok && p.cageOf[j] < k) near.add(col[p.cageOf[j]]); })); col[k] = tint.find(t => !near.has(t)) || tint[k % 5]; });
    const cells = g.map((_, i) => { const b = btn('', 'ccell', () => { sel = i; paint(); }), c = p.cages[p.cageOf[i]], v = h('b'), y = (i / n) | 0, x = i % n, same = (j, ok) => ok && p.cageOf[j] === p.cageOf[i]; b.style.background = col[p.cageOf[i]]; b.style.borderWidth = [same(i - n, y) ? 0 : 2, same(i + 1, x < n - 1) ? 0 : 2, same(i + n, y < n - 1) ? 0 : 2, same(i - 1, x) ? 0 : 2].map(q => q + 'px').join(' '); if (c.cells[0] === i) b.append(h('small', '', c.sum)); b.append(v); b.setAttribute('aria-label', `Row ${y + 1}, column ${x + 1}, cage total ${c.sum}`); return b; });
    const paint = () => { const { bad, done } = BR.cage.check(p, g); cells.forEach((b, i) => { b.querySelector('b').textContent = g[i] || ''; b.classList.toggle('sel', i === sel); b.classList.toggle('bad', bad.has(i) && !!g[i]); }); api.progress(Math.max(0, g.filter(Boolean).length - bad.size) / (n * n)); if (done && !over) { over = true; api.win(); } };
    const set = v => { if (over) return; g[sel] = g[sel] === v ? 0 : v; api.sfx('tick'); paint(); };
    for (let v = 1; v <= n; v++) pad.append(btn(v, 'b num', () => set(v))); pad.append(btn('Erase', 'b', () => set(0)));
    const key = e => { const d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { sel = (sel + d + n * n) % (n * n); e.preventDefault(); paint(); } else if (+e.key >= 1 && +e.key <= n) set(+e.key); else if (e.key === 'Backspace') set(0); };
    addEventListener('keydown', key); grid.append(...cells); el.append(grid, pad); paint(); return () => removeEventListener('keydown', key);
  },
};

const strike = {
  id: 'strike', name: 'Sum Strike', tag: 'Cross out the extras', color: '#b0672c', par: l => l <= 3 ? 20 : l <= 10 ? 45 : l <= 20 ? 90 : l <= 32 ? 160 : 260,
  how: 'Tap numbers to strike them out. What is left in each row and column must add up to the total at the edge.',
  icon: ic('<path d="M10 24h10v8H10v9h10M30 24v17M44 24h9v17h-9m9-9h-7" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 50 60 14" stroke="#ffd21f" stroke-width="6" stroke-linecap="round"/>'),
  create: BR.strike.create,
  mount(el, p, api) {
    const n = p.n, st = p.g.map(() => false), grid = h('div', 'sgrid'); let over = false; grid.style.setProperty('--n', n + 1);
    const rows = [], cols = [], cells = [];
    const paint = () => { const l = BR.strike.lines(p, st); rows.forEach((d, i) => d.classList.toggle('ok', l.rows[i])); cols.forEach((d, i) => d.classList.toggle('ok', l.cols[i])); cells.forEach((b, i) => { b.classList.toggle('out', st[i]); b.setAttribute('aria-pressed', st[i]); }); const ok = [...l.rows, ...l.cols].filter(Boolean).length; api.progress(ok / (2 * n)); if (ok === 2 * n && !over) { over = true; api.win(); } };
    for (let y = 0; y < n; y++) { for (let x = 0; x < n; x++) { const i = y * n + x, b = btn(p.g[i], 'scell', () => { if (over) return; st[i] = !st[i]; api.sfx('tick'); paint(); }); cells.push(b); grid.append(b); } rows.push(h('div', 'stot', p.rows[y])); grid.append(rows[y]); }
    for (let x = 0; x < n; x++) { cols.push(h('div', 'stot', p.cols[x])); grid.append(cols[x]); }
    const bar = h('div', 'bar'); bar.append(btn('Clear', 'b', () => { if (!over) { st.fill(false); paint(); } })); el.append(grid, h('p', 'info', 'A total turns green when its line is right'), bar); paint();
  },
};

const memory = {
  id: 'memory', name: 'Memory Flash', tag: 'See it, then repeat it', color: '#5a6470', par: l => 18 + l,
  how: 'Watch which tiles light up. When they go dark, tap the same ones.',
  icon: ic([1, 0, 1, 0, 1, 0, 0, 1, 1].map((v, i) => `<rect x="${6 + i % 3 * 19}" y="${6 + (i / 3 | 0) * 19}" width="15" height="15" rx="4" fill="${v ? '#ffd21f' : '#fff'}" opacity="${v ? 1 : .45}"/>`).join('')),
  create: BR.memory.create,
  mount(el, p, api) {
    let k = 0, tm, hit, open; const info = h('p', 'info'), grid = h('div', 'mgrid'); el.append(info, grid);
    const round = () => {
      const { n, on } = p.rounds[k]; hit = new Set(); open = false; grid.textContent = ''; grid.style.setProperty('--n', n); info.textContent = `Pattern ${k + 1} of ${p.rounds.length}. Watch…`;
      const t = Array.from({ length: n * n }, (_, i) => { const b = btn('', 'mt', () => {
        if (!open || hit.has(i)) return;
        if (on.includes(i)) { hit.add(i); b.classList.add('lit'); api.sfx('tick'); api.progress((k + hit.size / on.length) / p.rounds.length); if (hit.size === on.length) { open = false; if (++k === p.rounds.length) return api.win(); api.sfx('good'); info.textContent = 'Nice!'; tm = setTimeout(round, 500); } }
        else { open = false; b.classList.add('miss'); api.sfx('bad'); info.textContent = 'Not that one. Look again.'; api.progress(k / p.rounds.length); tm = setTimeout(round, 800); }
      }); b.setAttribute('aria-label', `Tile ${i + 1}`); return b; }); grid.append(...t);
      tm = setTimeout(() => { on.forEach(i => t[i].classList.add('lit')); tm = setTimeout(() => { on.forEach(i => t[i].classList.remove('lit')); open = true; info.textContent = `Now tap the ${on.length} tiles`; }, p.show); }, 350);
    };
    round(); return () => clearTimeout(tm);
  },
};

const math = {
  id: 'math', name: 'Quick Math', tag: 'Ten fast answers', color: '#16202b', par: l => 22 + l * .8,
  how: 'Answer ten sums as fast as you can. A wrong answer freezes you for two seconds.',
  icon: ic('<path d="M10 20h18M19 11v18M38 20h16M12 40l14 14m0-14L12 54M38 43h16M38 52h16" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>'),
  create: BR.math.create,
  mount(el, p, api) {
    let k = 0, tm; const info = h('p', 'info'), q = h('div', 'q'), o = h('div', 'opts'); el.append(info, q, o);
    const show = () => { const c = p.qs[k]; info.textContent = `${k + 1} of ${p.qs.length}`; q.textContent = c.q; o.textContent = ''; o.append(...c.opts.map(v => { const b = btn(v, 'opt', () => { if (v === c.a) { k++; api.sfx('good'); api.progress(k / p.qs.length); if (k === p.qs.length) { [...o.children].forEach(x => x.disabled = true); return api.win(); } show(); } else { b.classList.add('no'); api.sfx('bad'); info.textContent = 'Frozen for two seconds'; [...o.children].forEach(x => x.disabled = true); tm = setTimeout(() => { info.textContent = `${k + 1} of ${p.qs.length}`; [...o.children].forEach(x => x.disabled = x === b); }, 2000); } }); return b; })); };
    show(); return () => clearTimeout(tm);
  },
};

BR.games = [marble, cars, water, rope, words, guess, cage, strike, memory, math];
BR.game = id => BR.games.find(g => g.id === id);
BR.ui = { h, btn, svg };
})();
