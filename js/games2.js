// Screens for Zebra Street, Case Closed, Crowd Hunt, Globe Chase, Juice Sort and Laser Lab. Same shape as games.js.
(() => {
const BR = globalThis.BR, { h, btn, glow } = BR.ui, ic = b => `<svg viewBox="0 0 64 64" aria-hidden="true">${b}</svg>`, tall = () => document.documentElement.clientHeight, calm = matchMedia('(prefers-reduced-motion: reduce)');
const HEX = { red: '#e0242b', blue: '#2563f0', green: '#1fa04b', yellow: '#ffd21f', purple: '#8b46d6', pink: '#ff6fae', teal: '#12a5ab', orange: '#ff8a1f' };
const canvas = (cv, w, ht) => { const d = Math.min(2.5, devicePixelRatio || 1); cv.width = w * d; cv.height = ht * d; cv.style.width = w + 'px'; cv.style.height = ht + 'px'; const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return x; };
const lock = (el, ms, done) => { el.classList.add('locked'); return setTimeout(() => { el.classList.remove('locked'); done?.(); }, ms); };
const clueList = (cls, list) => { const u = h('div', 'clues ' + cls); u.append(...list.map(([a, t]) => { const b = btn('', 'clue', () => { b.classList.toggle('used'); b.setAttribute('aria-pressed', b.classList.contains('used')); }); const i = h('i'); i.append(...[a].flat()); b.append(i, h('span', '', t)); return b; })); return u; };

/* ---------- Zebra Street ---------- */
const zebra = {
  id: 'zebra', name: 'Zebra Street', tag: 'Who lives where?', color: '#0f7f86', par: l => 50 + l * 9,
  how: 'Work out who lives in each house and what they have. Pick a box, then place a picture or rule it out. Tap a clue once you’ve used it.',
  icon: ic('<path d="M4 30 18 16l14 14v24H4z" fill="#ff8a1f"/><path d="M32 30l14-14 14 14v24H32z" fill="#ffd21f"/><path d="M13 54V40h10v14M41 54V40h10v14" fill="#16181c"/><path d="M24 12c4-6 14-6 17 1l3 8-6 3-5-5-7 3z" fill="#fff"/><path d="M29 8l1 8M35 8l-1 9M40 12l-4 6" stroke="#16181c" stroke-width="2.500"/>'),
  create: BR.zebra.create,
  mount(el, p, api) {
    const { n, k, cats, sol } = p, out = cats.map(() => Array.from({ length: n }, () => new Set())), past = []; let sel = [0, 0], placing = true, warned = false, done = false;
    // What each box can still be, after everything you ruled out and everything already settled in its row.
    const left = c => { const o = out[c].map(s => [...Array(n).keys()].filter(i => !s.has(i))); for (let go = true; go;) { go = false; o.forEach((a, x) => { if (a.length === 1) o.forEach((b, y) => { if (y !== x && b.includes(a[0]) && b.length > 0) { o[y] = b.filter(i => i !== a[0]); go = true; } }); }); } return o; };
    const grid = h('div', 'zgrid'), pad = h('div', 'zpad'), bar = h('div', 'bar'), note = h('p', 'info zinfo'); grid.style.setProperty('--n', n); pad.style.setProperty('--n', n);
    grid.classList.toggle('five', n === 5); const pic = it => { if (!it.c) return h('span', '', it.e); const s = h('span', 'hs'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500 1.500 11H4v11.500h16V11h2.500z" fill="${HEX[it.c]}" stroke="#16181c" stroke-width="1.600" stroke-linejoin="round"/><path d="M9.500 22v-7h5v7z" fill="#fff"/></svg>`; return s; };
    const heads = Array.from({ length: n }, (_, i) => h('b', 'zno', i + 1)), cells = cats.map((c, ci) => Array.from({ length: n }, (_, x) => btn('', 'zc', () => { sel = [ci, x]; api.sfx('tick'); paint(); }))); grid.append(...heads, ...cells.flat());
    const save = () => past.push(out.map(r => r.map(s => new Set(s))));
    const tap = i => { if (done) return; const [c, x] = sel, now = left(c); save(); if (placing) { const was = now[x].length === 1 && now[x][0] === i; out[c][x] = new Set(was ? [] : [...Array(n).keys()].filter(q => q !== i)); if (!was) out[c].forEach((s, y) => { if (y !== x) { if (s.size === n - 1 && !s.has(i)) out[c][y] = new Set([i]); } }); } else { const s = out[c][x]; s.has(i) ? s.delete(i) : s.add(i); } api.sfx('place'); paint(); check(); };
    const check = () => { const all = cats.map((_, c) => left(c)), set = all.flat().filter(a => a.length === 1).length; api.progress(set / (n * k)); if (set < n * k) { warned = false; return; } if (all.every((r, c) => r.every((a, x) => a[0] === sol[c][x]))) { done = true; api.win(); } else if (!warned) { warned = true; note.textContent = 'Something doesn’t match the clues'; api.sfx('bad'); } };
    const paint = () => {
      cats.forEach((cat, c) => { const o = left(c); cells[c].forEach((b, x) => { const a = o[x]; b.className = 'zc' + (sel[0] === c && sel[1] === x ? ' sel' : '') + (a.length === 1 ? ' set' : a.length ? '' : ' none'); b.textContent = ''; b.setAttribute('aria-label', `${cat.name}, house ${x + 1}: ${a.length === 1 ? cat.items[a[0]].n : a.length + ' left'}`); if (a.length) a.forEach(i => b.append(pic(cat.items[i]))); else b.append(h('span', '', '!')); }); });
      const [c, x] = sel, a = left(c)[x]; pad.textContent = ''; cats[c].items.forEach((it, i) => { const b = btn('', 'zo' + (a.includes(i) ? a.length === 1 ? ' on' : '' : ' off'), () => tap(i)); b.append(pic(it), h('small', '', it.n)); pad.append(b); }); note.textContent = `${c ? cats[c].name : 'Color'} of house ${x + 1}`; undo.disabled = !past.length; mode.forEach((b, i) => { b.classList.toggle('on', placing === !i); b.setAttribute('aria-pressed', placing === !i); });
    };
    const mode = ['Place', 'Rule out'].map((t, i) => btn(t, 'chip', () => { placing = !i; paint(); })), undo = btn('Undo', 'chip', () => { const o = past.pop(); if (o) { o.forEach((r, c) => { out[c] = r; }); warned = false; paint(); check(); } });
    api.hint(() => {
      if (done) return ''; const bad = []; sol.forEach((r, c) => r.forEach((i, x) => { if (out[c][x].has(i)) bad.push([c, x, i]); }));
      if (bad.length) { save(); bad.forEach(([c, x, i]) => out[c][x].delete(i)); sel = bad[0].slice(0, 2); warned = false; paint(); glow(bad.map(([c, x]) => cells[c][x])); check(); return 'Something here was wrong, so I put it back.'; }
      const o = cats.map((_, c) => left(c)), open = o.map((r, c) => [r.filter(a => a.length > 1).length, c]).filter(a => a[0]).sort((a, b) => a[0] - b[0])[0]; if (!open) return ''; const c = open[1], x = o[c].findIndex(a => a.length > 1), i = sol[c][x]; save(); out[c][x] = new Set([...Array(n).keys()].filter(q => q !== i)); sel = [c, x]; paint(); glow(cells[c][x]); check(); return `${c ? cats[c].name : 'Color'} of house ${x + 1}: ${cats[c].items[i].n}.`;
    });
    const S = { same: '=', not: '≠', next: '↔', left: '→', before: '⇢', at: '#', notat: '≠' }, e = q => pic(cats[q[0]].items[q[1]]);
    bar.append(...mode, undo); el.append(grid, note, pad, bar, clueList('zclues', p.clues.map(q => [[e(q.a), S[q.t], q.b ? e(q.b) : String(q.at + 1)], q.text]))); paint();
  },
};

/* ---------- Case Closed ---------- */
const HC = { red: '#c8401f', black: '#26222b', blond: '#f2c14e', gray: '#aab0ba', brown: '#7a4a2a' }, SKIN = ['#ffd9b8', '#e8b48a', '#b97a50', '#8a5536', '#f3c9a5'];
const face = (q, i) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 64c0-14 10-19 24-19s24 5 24 19z" fill="${Object.values(HEX)[(i * 3 + 1) % 8]}"/><path d="M12 34c-3-26 43-26 40 0l-2 12H14z" fill="${HC[q.hair]}"/><ellipse cx="32" cy="33" rx="15" ry="17" fill="${SKIN[i % 5]}"/><path d="M16 27c4-12 28-12 32 0-8-4-20-5-32 0z" fill="${HC[q.hair]}"/>${q.hat ? '<path d="M8 21h48v5H8zM17 4h30v18H17z" fill="#16181c"/><path d="M17 16h30v4H17z" fill="#e0242b"/>' : ''}<circle cx="26" cy="34" r="2.200" fill="#16181c"/><circle cx="38" cy="34" r="2.200" fill="#16181c"/>${q.glasses ? '<g fill="#ffffff55" stroke="#16181c" stroke-width="2.200"><circle cx="25.500" cy="34" r="6"/><circle cx="38.500" cy="34" r="6"/><path d="M31.500 33h1"/></g>' : ''}<path d="M27 43q5 3 10 0" stroke="#16181c" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
const sleuth = {
  id: 'case', name: 'Case Closed', tag: 'Catch the sneaky thief', color: '#8a2f4a', par: l => 45 + l * 7,
  how: 'Something is missing! Use the clues to work out who took it, where, and with what. Then make the arrest. Three wrong arrests and the thief gets away.',
  icon: ic('<path d="M10 27h44l-6-5C47 9 17 9 16 22z" fill="#c98b4a"/><path d="M17 20h30v5H17z" fill="#16181c"/><circle cx="30" cy="41" r="13" fill="#d6f1ff" stroke="#16181c" stroke-width="5"/><path d="m40 51 11 10" stroke="#16181c" stroke-width="7" stroke-linecap="round"/><path d="M24 38a7 7 0 0 1 7-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  create: BR.case.create,
  mount(el, p, api) {
    const { n, people, rooms, tools } = p, pick = [-1, -1, -1]; let strikes = 0, tm, done = false;
    const top = h('p', 'cq', `Who took the ${p.loot[1]}? ${p.loot[0]}`), cast = h('div', 'cast'); cast.style.setProperty('--n', n);
    people.forEach((q, i) => { const d = h('div', 'who1'); d.innerHTML = face(q, i); d.append(h('b', '', q.first), h('small', '', q.hair)); cast.append(d); });
    const notes = h('div', 'cnote'); notes.style.setProperty('--n', n * 2); const heads = [...rooms, ...tools], marks = people.map(() => Array(n * 2).fill(0)), cell = [];
    notes.append(h('b')); heads.forEach((q, i) => { const b = h('b', i === n ? 'gap' : ''); b.append(h('span', '', q[0]), h('small', '', q[1].split(' ').at(-1))); notes.append(b); });
    const paint = () => cell.forEach((r, i) => r.forEach((b, j) => { const base = j < n ? 0 : n, yes = m => m === 2, off = !yes(marks[i][j]) && (marks[i].slice(base, base + n).some(yes) || marks.some(q => yes(q[j]))), m = marks[i][j]; b.textContent = m === 2 ? '✓' : m === 1 || off ? '✕' : ''; b.className = 'cb' + (m === 2 ? ' yes' : m === 1 ? ' no' : off ? ' auto' : '') + (j === n ? ' gap' : ''); b.setAttribute('aria-label', `${people[i].first}, ${heads[j][1]}: ${m === 2 ? 'yes' : m === 1 || off ? 'no' : 'unknown'}`); }));
    people.forEach((q, i) => { notes.append(h('b', 'nm', q.first)); cell.push(heads.map((_, j) => btn('', 'cb', () => { marks[i][j] = (marks[i][j] + 1) % 3; api.sfx('tick'); paint(); }))); notes.append(...cell[i]); }); paint();
    const chips = [], box = h('div', 'arrest'), opts = [['Who?', people.map(q => q.first)], ['Where?', rooms.map(q => q[0] + ' ' + q[1])], ['With what?', tools.map(q => q[0] + ' ' + q[1])]], go = btn('Make the arrest', 'b main', () => {
      if (done || pick.includes(-1)) return; const a = p.answer; if (pick[0] === a.who && pick[1] === a.room && pick[2] === a.tool) { done = true; api.progress(1); return api.win(); }
      strikes++; api.sfx('bad'); if (strikes === 3) { done = true; return api.fail('The thief got away'); } go.textContent = `Not quite. ${3 - strikes} ${strikes === 2 ? 'try' : 'tries'} left`; tm = lock(box, 5000, () => { go.textContent = 'Make the arrest'; });
    });
    opts.forEach(([t, l], r) => { const d = h('div', 'chips'), bs = l.map((x, i) => btn(x, 'chip', () => { pick[r] = i; bs.forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i); }); go.disabled = pick.includes(-1); api.progress(pick.filter(q => q >= 0).length * .2); })); chips.push(bs); d.append(...bs); box.append(h('b', '', t), d); }); go.disabled = true; box.append(go);
    let know; api.hint(() => {
      if (done) return ''; know = know || BR.hints.facts(p); const what = (i, j) => `${people[i].first} ${j < n ? 'was in' : 'had'} the ${heads[j][1]}`;
      for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) if (marks[i][j] === 2 && !know.can.has(i + ',' + j)) { marks[i][j] = 1; paint(); show(cell[i][j]); return `That can’t be right. ${what(i, j).replace(' was in ', ' wasn’t in ').replace(' had ', ' didn’t have ')}.`; }
      const f = know.sure.find(([i, j]) => marks[i][j] !== 2); if (f) { marks[f[0]][f[1]] = 2; paint(); show(cell[f[0]][f[1]]); return what(...f) + '.'; }
      const a = [p.answer.who, p.answer.room, p.answer.tool], k = pick.findIndex((v, i) => v !== a[i]); if (k >= 0) { chips[k][a[k]].click(); show(chips[k][a[k]]); return ['The thief is ' + people[a[0]].first, 'It happened in the ' + rooms[a[1]][1], 'They used the ' + tools[a[2]][1]][k] + '.'; } show(go); return 'You’ve got it. Make the arrest!';
    }); const show = e => { glow(e); e.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); };
    const list = clueList('', [...p.clues.map(q => ['🔎', q.text]), ...p.words.map(q => ['💬', `${people[q.by].first}: “${q.text}”`])]);
    el.append(top, cast, list, ...(p.lies ? [h('p', 'info lie', 'The thief is lying. Everyone else tells the truth.')] : []), notes, box); return () => clearTimeout(tm);
  },
};

/* ---------- Critters, drawn standing with their feet at 0,0 and about 58 tall ---------- */
const FUR = { fox: ['#f07a24', '#fff'], cat: ['#8d93a3', '#e9ebf0'], bear: ['#8a5a36', '#d9b38c'], bunny: ['#f2ece6', '#ffc9d6'], duck: ['#ffd84a', '#ff8a1f'], frog: ['#5fbf4a', '#d8f5c0'], pig: ['#ffa9bd', '#ff7f9d'], mouse: ['#b9a79a', '#ffc9d6'] };
const critter = (x, c, px, py, s = 1, flip = false, bag = '') => {
  const [f, f2] = FUR[c.kind], o = '#231b2e', C = HEX[c.c], el = (a, b, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(a, b, rx, ry, 0, 0, 7); x.fill(); }, tri = (col, ...q) => { x.fillStyle = col; x.beginPath(); x.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) x.lineTo(q[i], q[i + 1]); x.closePath(); x.fill(); };
  x.save(); x.translate(px, py); x.scale(flip ? -s : s, s); el(0, 0, 13, 4, '#0003');
  if (bag) { x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(14, -16); x.lineTo(17, -34); x.stroke(); if (bag === 'balloon') el(18, -42, 7, 9, HEX[c.c2]); else if (bag === 'icecream') { tri('#e0a050', 12, -22, 20, -22, 16, -12); el(16, -25, 5, 5, '#ffd3e4'); } else tri(HEX[c.c2], 17, -36, 30, -31, 16, -26); }
  if (c.kind === 'fox') { x.fillStyle = f; x.beginPath(); x.ellipse(-14, -9, 9, 5, -.7, 0, 7); x.fill(); el(-19, -14, 3.500, 3, '#fff'); }
  x.fillStyle = o; x.fillRect(-7, -6, 5, 6); x.fillRect(2, -6, 5, 6); x.fillStyle = C; x.beginPath(); x.roundRect(-11, -25, 22, 21, [7, 7, 5, 5]); x.fill(); el(-12, -15, 3.500, 6, C); el(12, -15, 3.500, 6, C); el(-12, -9, 3, 3, f); el(12, -9, 3, 3, f);
  const c2 = HEX[c.c2]; if (c.wear === 'dots') for (const [a, b] of [[-5, -18], [4, -14], [-3, -9], [7, -20]]) el(a, b, 1.900, 1.900, c2); if (c.wear === 'zig') { x.strokeStyle = c2; x.lineWidth = 2.500; x.beginPath(); x.moveTo(-10, -12); for (let i = 0; i < 5; i++) x.lineTo(-6 + i * 4, i % 2 ? -12 : -16); x.stroke(); } if (c.wear === 'vest') { x.fillStyle = c2; x.fillRect(-10, -23, 6, 18); x.fillRect(4, -23, 6, 18); }
  const ear = c.kind; if (ear === 'fox' || ear === 'cat') { tri(f, -13, -36, -11, -52, -2, -45); tri(f, 13, -36, 11, -52, 2, -45); tri(f2, -10, -42, -10, -48, -6, -45); tri(f2, 10, -42, 10, -48, 6, -45); } if (ear === 'bear' || ear === 'mouse') { const r = ear === 'mouse' ? 7 : 4.500; for (const e of [-1, 1]) { el(e * 11, -46, r, r, f); el(e * 11, -46, r * .55, r * .55, f2); } } if (ear === 'bunny') for (const e of [-1, 1]) { el(e * 6, -54, 3.800, 11, f); el(e * 6, -54, 1.800, 7.500, f2); } if (ear === 'pig') { tri(f2, -12, -44, -11, -51, -4, -47); tri(f2, 12, -44, 11, -51, 4, -47); } if (ear === 'frog') for (const e of [-1, 1]) { el(e * 7, -47, 5, 5, f); el(e * 7, -48, 3, 3, '#fff'); el(e * 7, -48, 1.500, 1.500, o); }
  el(0, -36, 14, 12, f); if (ear === 'fox') { el(-6, -32, 7, 6, '#fff'); el(6, -32, 7, 6, '#fff'); } if (ear === 'cat' || ear === 'bear') el(0, -32, 6.500, 5, f2); if (ear === 'duck') { x.fillStyle = f2; x.beginPath(); x.ellipse(0, -32, 7.500, 3.500, 0, 0, 7); x.fill(); } else if (ear === 'pig') { el(0, -32, 5.500, 4, f2); el(-2, -32, 1, 1.400, o); el(2, -32, 1, 1.400, o); } else if (ear === 'frog') { x.strokeStyle = o; x.lineWidth = 1.500; x.beginPath(); x.arc(0, -36, 7, .4, 2.700); x.stroke(); } else el(0, -34, 2.300, 1.800, o);
  if (ear !== 'frog') { el(-5.500, -38, 1.800, 2.300, o); el(5.500, -38, 1.800, 2.300, o); }
  if (c.scarf) { x.fillStyle = HEX[c.scarf]; x.beginPath(); x.roundRect(-10, -27, 20, 5.500, 2.700); x.fill(); x.fillRect(4, -24, 5, 11); }
  if (c.hat !== 'none') { const H = HEX[c.hatc]; if (c.hat === 'top') { x.fillStyle = H; x.fillRect(-13, -49, 26, 4); x.fillRect(-8, -65, 16, 17); x.fillStyle = o; x.fillRect(-8, -53, 16, 3); } if (c.hat === 'cap') { x.fillStyle = H; x.beginPath(); x.arc(0, -45, 11, Math.PI, 0); x.fill(); x.fillRect(0, -47, 19, 3.500); } if (c.hat === 'beanie') { x.fillStyle = H; x.beginPath(); x.arc(0, -44, 12, Math.PI, 0); x.fill(); x.fillStyle = '#ffffffaa'; x.fillRect(-12, -47, 24, 4); el(0, -57, 3.500, 3.500, '#fff'); } if (c.hat === 'party') { tri(H, -9, -45, 9, -45, 0, -66); el(0, -66, 3, 3, '#fff'); el(-2, -51, 1.600, 1.600, '#fff'); el(3, -54, 1.600, 1.600, '#fff'); } if (c.hat === 'crown') tri(H, -10, -45, -11, -58, -5, -52, 0, -60, 5, -52, 11, -58, 10, -45); }
  x.restore();
};
BR.drawCritter = critter;
const portrait = (c, s = 54) => { const cv = h('canvas', 'por'), x = canvas(cv, s, s * 1.300); critter(x, c, s / 2, s * 1.220, s / 58); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', BR.critter.words(c).join(', ')); return cv; };
const GROUND = { beach: ['#f6dc9a', '#ecca78'], market: ['#cfd8c4', '#bccab0'], snow: ['#e9f3fb', '#d3e5f3'], fair: ['#a9dc8a', '#93cc74'], moon: ['#5b5a86', '#4d4c76'] };
const scenery = (x, s) => {
  const [a, b] = GROUND[s.theme], el = (p, q, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(p, q, rx, ry, 0, 0, 7); x.fill(); }; x.fillStyle = a; x.fillRect(0, 0, s.w, s.h); for (let y = 20; y < s.h; y += 62) for (let q = (y / 62 | 0) % 2 * 60; q < s.w; q += 120) el(q, y, 34, 9, b);
  if (s.theme === 'beach') { x.fillStyle = '#45bfe6'; x.fillRect(0, 0, s.w, 52); for (let q = 0; q < s.w; q += 44) el(q + 22, 52, 24, 7, '#fff'); } if (s.theme === 'moon') for (let q = 0; q < s.w; q += 47) el(q * 7 % s.w, 12 + q * 3 % 36, 1.800, 1.800, '#fff'); if (s.theme === 'snow') for (let q = 20; q < s.w; q += 80) { x.fillStyle = '#2f8a5b'; x.beginPath(); x.moveTo(q, 4); x.lineTo(q + 22, 54); x.lineTo(q - 22, 54); x.fill(); } if (s.theme === 'market' || s.theme === 'fair') for (let q = 0; q < s.w; q += 24) { x.fillStyle = (q / 24) % 2 ? '#fff' : s.theme === 'fair' ? '#ff6fae' : '#12a5ab'; x.beginPath(); x.moveTo(q, 0); x.lineTo(q + 24, 0); x.lineTo(q + 12, 38); x.fill(); }
};
const deco = (x, t, [px, py, k]) => { const el = (a, b, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(px + a, py + b, rx, ry, 0, 0, 7); x.fill(); }, col = Object.values(HEX)[k * 2];
  if (t === 'beach') { x.fillStyle = '#fff'; x.fillRect(px - 1.500, py - 46, 3, 46); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#fff' : col; x.beginPath(); x.moveTo(px, py - 58); x.arc(px, py - 34, 30, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); x.fill(); } } else if (t === 'moon') { el(0, 0, 20, 7, '#3f3e63'); el(0, -3, 14, 4, '#33325a'); } else if (t === 'snow') { el(0, -10, 14, 13, '#fff'); el(0, -30, 10, 10, '#fff'); el(-3, -32, 1.500, 1.500, '#231b2e'); el(3, -32, 1.500, 1.500, '#231b2e'); el(0, -28, 2, 2, '#ff8a1f'); } else { x.fillStyle = '#8a5a36'; x.fillRect(px - 22, py - 20, 44, 20); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#fff' : col; x.fillRect(px - 26 + i * 13, py - 46, 13, 12); } x.fillStyle = '#6b4427'; x.fillRect(px - 24, py - 40, 3, 40); x.fillRect(px + 21, py - 40, 3, 40); for (let i = 0; i < 4; i++) el(-14 + i * 9, -23, 4.500, 4.500, Object.values(HEX)[(k + i) % 8]); } };
const crowd = {
  id: 'crowd', name: 'Crowd Hunt', tag: 'Where is Biscuit hiding?', color: '#d9541e', par: l => 30 + l * 2,
  how: 'Biscuit the fox is hiding in three busy crowds: green top hat, purple coat, yellow scarf. Drag to look around and tap when you spot everyone on the list.',
  icon: ic('<path d="M10 30 12 8l14 10h12L52 8l2 22c0 14-9 24-22 24S10 44 10 30z" fill="#fff"/><path d="M14 28l3-13 10 8h10l10-8 3 13-9 2H23z" fill="#f07a24"/><circle cx="23" cy="34" r="3" fill="#16181c"/><circle cx="41" cy="34" r="3" fill="#16181c"/><circle cx="32" cy="42" r="4" fill="#16181c"/><path d="M12 11h40v5H12zM20-6h24v18H20z" fill="#1fa04b" transform="translate(0 6)"/>'),
  create: BR.crowd.create,
  mount(el, p, api) {
    const list = h('div', 'wanted'), view = h('div', 'hunt'), msg = h('p', 'info'), total = p.scenes.reduce((s, q) => s + q.want.length, 0); let n = 0, got = 0, found, tm, dead = false; el.append(list, view, msg);
    api.hint(() => { const s = p.scenes[n]; if (dead || !s || view.classList.contains('locked')) return ''; const t = s.who.find(q => q.hit >= 0 && !found.has(q.hit)); if (!t) return ''; view.querySelector('.hzone')?.remove(); const z = h('i', 'hzone'), x = Math.max(80, Math.min(s.w - 80, t.x + (t.x * 7 + t.y | 0) % 61 - 30)), y = Math.max(80, Math.min(s.h - 80, t.y - 28 + (t.x + t.y * 5 | 0) % 51 - 25)); z.style.left = x + 'px'; z.style.top = y + 'px'; view.append(z); view.scrollTo({ left: x - view.clientWidth / 2, top: y - view.clientHeight / 2, behavior: calm.matches ? 'auto' : 'smooth' }); return `${t.hit ? 'The other one' : 'Biscuit'} is inside the circle.`; });
    const open = () => {
      const s = p.scenes[n], cv = h('canvas'); found = new Set(); view.textContent = ''; view.append(cv); view.style.height = Math.max(240, Math.min(620, tall() - 270)) + 'px'; const x = canvas(cv, s.w, s.h); scenery(x, s); const all = [...s.who.map(q => [q.y, () => critter(x, q.c, q.x, q.y, 1, q.flip, q.bag)]), ...s.deco.map(d => [d[1], () => deco(x, s.theme, d)]).filter(d => !s.who.some(q => q.hit >= 0 && d[0] > q.y && d[0] - q.y < 70 && s.deco.some(e => e[1] === d[0] && Math.abs(e[0] - q.x) < 50)))].sort((a, b) => a[0] - b[0]); all.forEach(d => d[1]());
      view.scrollLeft = (s.w - view.clientWidth) / 2; view.scrollTop = 0; msg.textContent = `Crowd ${n + 1} of ${p.scenes.length}`; list.textContent = ''; s.want.forEach((c, i) => { const d = h('div', 'want'); d.append(portrait(c, 40), h('b', '', i ? 'This one too' : 'Biscuit')); list.append(d); });
      cv.onclick = e => {
        if (view.classList.contains('locked') || dead) return; const r = cv.getBoundingClientRect(), X = e.clientX - r.left, Y = e.clientY - r.top, over = q => Math.abs(X - q.x) < 17 && Y < q.y + 5 && Y > q.y - 62, t = s.who.filter(q => q.hit >= 0 && !found.has(q.hit) && over(q)).at(-1);
        const ring = h('i', 'ring ' + (t ? 'yes' : 'no')); ring.style.left = (t ? t.x : X) + 'px'; ring.style.top = (t ? t.y - 30 : Y) + 'px'; view.append(ring);
        if (!t) { if (s.who.some(q => q.hit >= 0 && found.has(q.hit) && over(q))) return ring.remove(); api.sfx('bad'); msg.textContent = 'Not them! Wait two seconds…'; tm = lock(view, 2000, () => { ring.remove(); msg.textContent = `Crowd ${n + 1} of ${p.scenes.length}`; }); return; }
        found.add(t.hit); view.querySelector('.hzone')?.remove(); got++; list.children[t.hit].classList.add('ok'); api.sfx('good'); api.progress(got / total); if (found.size === s.want.length) { n++; if (n === p.scenes.length) return api.win(); tm = lock(view, 800, () => !dead && open()); }
      };
    }; open(); return () => { dead = true; clearTimeout(tm); };
  },
};

/* ---------- Globe Chase ---------- */
const globe = {
  id: 'globe', name: 'Globe Chase', tag: 'World trivia on the run', color: '#1f4fd8', par: l => 40 + l * 2,
  how: 'A thief is racing around the world. Question the locals, work out which country they mean, and fly there. At the last stop, pick the thief out of the crew.',
  icon: ic('<circle cx="30" cy="34" r="24" fill="#7fd1ff"/><path d="M14 22c8-8 14-2 12 4s-8 4-6 10-6 6-10 0 0-10 4-14zM34 30c6-4 16-2 18 4-2 10-8 16-14 18-4-6 2-10-2-14s-4-6-2-8z" fill="#3fae4a"/><path d="M34 20 58 4l-8 24-6-7z" fill="#fff"/><path d="M44 21 58 4" stroke="#1f4fd8" stroke-width="2"/>'),
  create: BR.globe.create,
  mount(el, p, api) {
    const W = BR.world, cv = h('canvas', 'gmap'), title = h('p', 'gcity'), spy = h('div', 'gsay'), hints = h('div', 'ghint'), go = h('div', 'gopts'), w = Math.min(520, el.clientWidth), ht = Math.round(w * .42), x = canvas(cv, w, ht); let n = 0, tm, raf, dead = false, plane = null, asked; const steps = p.stops.length + 1;
    const at = i => [(W[i].lon + 180) / 360 * w, (78 - W[i].lat) / 134 * ht], bend = (a, b, t) => { const m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - Math.abs(a[0] - b[0]) * .18 - 8]; return [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * m[k] + t * t * b[k]); };
    const draw = () => {
      x.fillStyle = '#0f2a6b'; x.fillRect(0, 0, w, ht); x.strokeStyle = '#ffffff1c'; x.lineWidth = 1; for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(i * w / 12, 0); x.lineTo(i * w / 12, ht); x.stroke(); } for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(0, i * ht / 5); x.lineTo(w, i * ht / 5); x.stroke(); }
      W.forEach((_, i) => { const [a, b] = at(i); x.fillStyle = '#7fd1ff'; x.beginPath(); x.arc(a, b, 2.200, 0, 7); x.fill(); }); const been = [...p.stops.slice(0, n + 1).map(s => s.at), ...(n >= p.stops.length ? [p.end] : [])];
      x.strokeStyle = '#ffd21f'; x.lineWidth = 2.500; x.setLineDash([5, 4]); for (let i = 1; i < been.length; i++) { const a = at(been[i - 1]), b = at(been[i]); x.beginPath(); x.moveTo(...a); for (let t = .05; t < 1.010; t += .05) x.lineTo(...bend(a, b, t)); x.stroke(); } x.setLineDash([]); been.forEach((i, k) => { const [a, b] = at(i); x.fillStyle = k === been.length - 1 ? '#e0242b' : '#ffd21f'; x.beginPath(); x.arc(a, b, k === been.length - 1 ? 6 : 4, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.500; x.stroke(); });
      if (plane) { const a = at(plane.a), b = at(plane.b), t = plane.t, [X, Y] = bend(a, b, t), [Z, V] = bend(a, b, Math.min(1, t + .02)); x.save(); x.translate(X, Y); x.rotate(Math.atan2(V - Y, Z - X)); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(11, 0); x.lineTo(-7, -8); x.lineTo(-3, 0); x.lineTo(-7, 8); x.fill(); x.restore(); }
    };
    const fly = (a, b, ms, then) => { const t0 = performance.now(); plane = { a, b, t: 0 }; const f = () => { if (dead) return; plane.t = Math.min(1, (performance.now() - t0) / ms); draw(); if (plane.t < 1 && !calm.matches) raf = requestAnimationFrame(f); }; f(); clearTimeout(tm); tm = setTimeout(() => { if (dead) return; cancelAnimationFrame(raf); plane = null; then(); }, ms); };
    api.hint(() => { if (dead || plane || go.classList.contains('locked')) return ''; const s = p.stops[n], bs = [...go.children], ok = b => s ? s.opts[bs.indexOf(b)] === s.to : p.crew[bs.indexOf(b)].guilty, no = bs.filter(b => !b.disabled && !ok(b)), name = b => (s ? b.firstChild : b.lastChild).textContent; if (!no.length) { const b = bs.find(ok); glow(b); return s ? `Fly to ${name(b)}.` : `It was ${name(b)}!`; } no[0].disabled = true; return s ? `It isn’t ${name(no[0])}.` : `${name(no[0])} doesn’t fit the notes.`; });
    const stop = () => {
      const s = p.stops[n]; draw(); go.className = 'gopts'; go.textContent = ''; spy.textContent = ''; asked = 0;
      if (!s) { const c = W[p.end]; title.textContent = `${c.city}, ${c.name}. You caught up! Who did it?`; api.progress((steps - 1) / steps); spy.remove(); go.className = 'gopts crew'; p.crew.forEach(q => { const b = btn('', 'suspect', () => { if (go.classList.contains('locked')) return; if (q.guilty) { api.progress(1); return api.win(); } api.sfx('bad'); b.disabled = true; title.textContent = `${q.name} has an alibi. Look at the notes again.`; tm = lock(go, 5000); }); b.append(portrait(q.c, 52), h('b', '', q.name)); go.append(b); }); return; }
      const c = W[s.at]; title.textContent = n ? `${c.city}, ${c.name}` : `${c.city}, ${c.name}. Someone stole ${p.loot}!`;
      s.clues.forEach((q, i) => { const b = btn('', 'ask' + (i ? '' : ' open'), () => { b.classList.add('open'); b.lastChild.textContent = `“${q.text}”`; api.sfx('tick'); }); b.append(h('b', '', q.who), h('span', '', i ? 'Tap to ask' : `“${q.text}”`)); spy.append(b); });
      s.opts.forEach(i => { const b = btn('', 'dest', () => { if (go.classList.contains('locked')) return; go.classList.add('locked'); api.sfx('place');
        fly(s.at, i, 650, () => { if (i === s.to) { api.sfx('good'); const t = p.hints.slice(Math.floor(n * p.hints.length / p.stops.length), Math.floor((n + 1) * p.hints.length / p.stops.length)); n++; t.forEach(q => hints.append(h('span', '', q))); api.progress(n / steps); stop(); } else { api.sfx('bad'); b.disabled = true; title.textContent = `Nobody in ${W[i].city} has seen them. Flying back…`; fly(i, s.at, 3500, () => { title.textContent = `${c.city}, ${c.name}`; draw(); go.classList.remove('locked'); }); } }); }); b.append(h('b', '', W[i].name), h('span', '', W[i].city)); go.append(b); });
    };
    el.append(cv, title, spy, go, hints); hints.append(h('b', '', 'Notes on the thief')); stop(); return () => { dead = true; clearTimeout(tm); cancelAnimationFrame(raf); };
  },
};

/* ---------- Juice Sort ---------- */
const JC = [['#e0242b', '#ff7d7d'], ['#ffd21f', '#fff0a0'], ['#1fa04b', '#7ee09a'], ['#2563f0', '#8fb5ff'], ['#ff8a1f', '#ffc78c'], ['#8b46d6', '#cfa6ff'], ['#ff8fc0', '#ffd3e6'], ['#12b8c4', '#a0f2f7'], ['#7a4a2a', '#c99870'], ['#f3f3ee', '#ffffff'], ['#23262e', '#737a8c'], ['#a9ee3f', '#e0ffab'], ['#e0242b', '#ffffff', 'stripe'], ['#16245c', '#ffffff', 'dot'], ['#23262e', '#ffd21f', 'stripe'], ['#0b5a38', '#c8ff5a', 'dot']]; // the last four have a pattern, so sixteen drinks stay easy to tell apart
const juice = {
  id: 'juice', levels: BR.juice.levels, name: 'Juice Sort', tag: 'One flavor per glass', color: '#c21f78', par: l => 20 + l * 4,
  how: 'Tap a glass, then tap where to pour. Juice only pours onto the same color or into an empty glass. Fill every glass with just one color.',
  icon: ic('<path d="M8 12h20l-3 44H11z" fill="#fff5"/><path d="M9 24h18l-1 12H10z" fill="#ffd21f"/><path d="M10 36h16l-1 19H11z" fill="#ff8a1f"/><path d="M36 12h20l-3 44H39z" fill="#fff5"/><path d="M37 20h18l-2 35H39z" fill="#7ee09a"/><path d="M8 12h20l-3 44H11zM36 12h20l-3 44H39z" fill="none" stroke="#fff" stroke-width="3.500" stroke-linejoin="round"/><path d="m46 26 8-22" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
  create: BR.juice.create,
  mount(el, p, api) {
    const J = BR.juice, cap = p.cap || 4; let t = p.t.map(g => g.slice()), sel = -1, past = []; const shelf = h('div', 'shelf'), bar = h('div', 'bar'), info = h('p', 'info'); const rows = t.length > 14 ? 3 : 2; shelf.style.setProperty('--n', Math.ceil(t.length / rows)); shelf.style.setProperty('--sip', 92 / cap + '%'); shelf.classList.toggle('three', rows === 3);
    const gs = t.map((_, i) => { const b = btn('', 'glass', () => tap(i)); b.append(...Array.from({ length: cap }, () => h('i'))); shelf.append(b); return b; }), full = g => g.length === cap && g.every(c => c === g[0]);
    const paint = () => { gs.forEach((b, i) => { b.classList.toggle('sel', i === sel); b.classList.toggle('full', full(t[i])); b.setAttribute('aria-label', `Glass ${i + 1}, ${t[i].length} of ${cap} full`); [...b.children].forEach((s, k) => { const c = t[i][k]; s.className = c === undefined ? '' : 'in' + (t[i][k + 1] === undefined ? ' top' : '') + (JC[c]?.[2] ? ' ' + JC[c][2] : ''); if (c !== undefined) { s.style.setProperty('--c', JC[c][0]); s.style.setProperty('--l', JC[c][1]); } }); }); const n = t.filter(full).length; info.textContent = `${n} of ${p.n} glasses done`; api.progress(n / p.n); undo.disabled = again.disabled = !past.length; };
    const tap = i => { if (sel < 0) { if (t[i].length && !full(t[i])) { sel = i; api.sfx('tick'); } } else if (sel === i) sel = -1; else if (J.can(t, sel, i, cap)) { past.push(t.map(g => g.slice())); J.pour(t, sel, i, cap); sel = -1; api.sfx(full(t[i]) ? 'good' : 'place'); if (J.done(t, cap)) { paint(); return api.win(); } } else { sel = t[i].length && !full(t[i]) ? i : -1; api.sfx('bad'); } paint(); };
    const known = new Map(); api.hint(() => { if (J.done(t, cap)) return ''; let m, back = 0; while (!(m = BR.hints.juice(t, known, cap)) && past.length) { t = past.pop(); back++; } if (!m) return ''; sel = m[0]; paint(); glow(gs[m[1]]); return (back ? `Dead end, so I took back ${back} ${back === 1 ? 'pour' : 'pours'}. ` : '') + 'Pour the lifted glass into the glowing one.'; });
    const undo = btn('Undo', 'b', () => { t = past.pop(); sel = -1; paint(); }), again = btn('Start over', 'b', () => { t = p.t.map(g => g.slice()); past = []; sel = -1; paint(); }); bar.append(undo, again); el.append(info, shelf, bar); paint();
  },
};

/* ---------- Laser Lab ---------- */
const BEAM = ['#ff3b5c', '#35e0ff', '#ffe14a'];
const laser = {
  id: 'laser', name: 'Laser Lab', tag: 'Bounce the light', color: '#2b2350', par: l => 15 + l * 2,
  how: 'Tap a mirror to turn it. Bounce the lasers until every crystal glows. Striped glass mirrors split the light in two.',
  icon: ic('<path d="M4 46h30V16h26" fill="none" stroke="#ff3b5c" stroke-width="5"/><path d="m24 56 20-20M24 26 44 6" stroke="#d6f1ff" stroke-width="6" stroke-linecap="round"/><path d="m54 6 8 10-8 10-8-10z" fill="#7ee09a"/><rect x="0" y="38" width="14" height="16" rx="4" fill="#fff"/>'),
  create: BR.laser.create,
  mount(el, p, api) {
    const n = p.n, turned = { ...p.start }, s = Math.floor(Math.min(el.clientWidth - 12, 460, tall() - 230) / n), cv = h('canvas', 'lab'), x = canvas(cv, s * n, s * n), info = h('p', 'info'), ang = {}; let raf, mark = null, over = false; for (const i in turned) ang[i] = turned[i] ? 1 : 0;
    const el2 = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    const draw = () => {
      const { hit, beams } = BR.laser.trace(p, turned), now = performance.now(); x.fillStyle = '#15102e'; x.fillRect(0, 0, s * n, s * n); x.fillStyle = '#211a42'; for (let i = 0; i < n * n; i++) { x.beginPath(); x.roundRect(i % n * s + 2, (i / n | 0) * s + 2, s - 4, s - 4, s * .14); x.fill(); }
      x.lineCap = x.lineJoin = 'round'; for (const b of beams) for (const [w, a, c] of [[s * .3, .16, BEAM[b.c]], [s * .15, .45, BEAM[b.c]], [s * .055, 1, '#fff']]) { x.globalAlpha = a; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); b.pts.forEach(([a1, b1], i) => x[i ? 'lineTo' : 'moveTo']((a1 + .5) * s, (b1 + .5) * s)); x.stroke(); } x.globalAlpha = 1;
      p.g.forEach((c, i) => { const cx = (i % n + .5) * s, cy = ((i / n | 0) + .5) * s; if (c === '#') { x.fillStyle = '#6a6390'; x.beginPath(); x.roundRect(cx - s * .4, cy - s * .4, s * .8, s * .8, s * .12); x.fill(); x.fillStyle = '#847cae'; x.fillRect(cx - s * .28, cy - s * .28, s * .56, s * .12); }
        if (c === '*') { const on = hit.has(i), r = s * (on ? .33 + .02 * Math.sin(now / 160) : .28); if (on) el2(cx, cy, s * .44, '#7ee09a55'); x.fillStyle = on ? '#7effa8' : '#4c4676'; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r * .8, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r * .8, cy); x.fill(); x.fillStyle = on ? '#fff' : '#6d66a0'; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx, cy); x.lineTo(cx - r * .8, cy); x.fill(); }
        if (c === 'M' || c === 'S') { x.save(); x.translate(cx, cy); x.rotate(-Math.PI / 4 + ang[i] * Math.PI / 2); x.lineWidth = s * .2; x.strokeStyle = '#0c0820'; x.beginPath(); x.moveTo(-s * .36, 0); x.lineTo(s * .36, 0); x.stroke(); x.lineWidth = s * .12; x.strokeStyle = c === 'S' ? '#c39bff' : '#d6f1ff'; if (c === 'S') x.setLineDash([s * .1, s * .15]); x.stroke(); x.restore(); } });
      for (const l of p.lamps) { const cx = (l.x + .5) * s, cy = (l.y + .5) * s; x.save(); x.translate(cx, cy); x.rotate(l.d * Math.PI / 2); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(-s * .3, -s * .2, s * .6, s * .56, s * .12); x.fill(); x.fillStyle = BEAM[l.c]; x.beginPath(); x.roundRect(-s * .14, -s * .42, s * .28, s * .4, s * .06); x.fill(); x.restore(); }
      if (mark && now < mark.t) { x.strokeStyle = '#ffd21f'; x.lineWidth = s * .08; x.beginPath(); x.arc((mark.i % n + .5) * s, ((mark.i / n | 0) + .5) * s, s * (.5 + .04 * Math.sin(now / 120)), 0, 7); x.stroke(); }
      return hit;
    };
    const loop = () => { for (const i in ang) { const t = turned[i] ? 1 : 0; ang[i] = calm.matches || Math.abs(ang[i] - t) < .04 ? t : ang[i] + (t - ang[i]) * .35; } draw(); raf = requestAnimationFrame(loop); };
    const tell = () => { const hit = BR.laser.trace(p, turned).hit, k = p.stars.filter(i => hit.has(i)).length; info.textContent = `${k} of ${p.stars.length} crystals lit`; api.progress(k / p.stars.length); return k === p.stars.length; };
    api.hint(() => { const i = over ? -1 : BR.hints.laser(p, turned); if (i < 0) return ''; turned[i] = !turned[i]; mark = { i, t: performance.now() + 5000 }; if (tell()) { over = true; api.win(); } return 'This mirror needed a turn.'; });
    cv.onclick = e => { const r = cv.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / r.height * n) * n + Math.floor((e.clientX - r.left) / r.width * n); if (over || turned[i] === undefined) return; turned[i] = !turned[i]; api.sfx('tick'); if (tell()) { over = true; api.sfx('good'); api.win(); } };
    el.append(info, cv); tell(); loop(); return () => cancelAnimationFrame(raf);
  },
};
/* ---------- Seven Hive ---------- */
const HCOL = ['', '#3f7bff', '#17b5a6', '#4fc13f', '#ffd21f', '#ff8a1f', '#f0356b', '#ffffff'], HINK = v => v === 1 || v === 6 ? '#fff' : '#16181c', hexPts = (x, y, s) => Array.from({ length: 6 }, (_, i) => `${(x + s * Math.sin(i * Math.PI / 3)).toFixed(2)},${(y - s * Math.cos(i * Math.PI / 3)).toFixed(2)}`).join(' ');
const hexTile = (x, y, v, s = 9.1, cls = '') => `<g class="hx ${cls}"><polygon points="${hexPts(x, y + 1, s)}" fill="#0005"/><polygon points="${hexPts(x, y, s)}" fill="${HCOL[v]}"/><polygon points="${hexPts(x, y - .5, s * .8)}" fill="#fff" opacity=".2"/><text x="${x}" y="${y + 3.7}" fill="${HINK(v)}">${v}</text></g>`;
const HXY = ([q, r]) => [17.32 * (q + r / 2), 15 * r];
const hive = {
  id: 'hive', name: 'Seven Hive', tag: 'Match numbers, make 7', color: '#c77700', par: l => Math.round(20 + l * 2.3),
  how: 'Drag number tiles onto the honeycomb. Three or more matching numbers that touch melt into the next number up. Keep going until you make a 7! Tap a pair to turn it.',
  icon: ic(`<g transform="translate(32 32) scale(1.45)" font-family="Titan One,sans-serif" font-size="11" text-anchor="middle">${hexTile(-9, -7, 5)}${hexTile(9, -7, 6)}${hexTile(0, 9, 7, 10.5)}</g>`),
  create: BR.hive.create,
  mount(el, p, api) {
    const H = BR.hive, st = H.start(p), pos = H.cells.map(HXY), svg = (cls, box) => { const d = h('div', cls); d.innerHTML = `<svg viewBox="${box}" aria-hidden="true"></svg>`; return d; };
    const goal = h('p', 'info'), board = svg('hvboard', '-46 -43 92 88'), tray = h('div', 'hvtray'), now = svg('hvnow', '-23 -21 46 42'), nxt = svg('hvnext', '-23 -21 46 42'), msg = h('p', 'wmsg ok'), S = board.firstChild; let pc = H.piece(st, 0), dir = 0, busy = false, dead = false, ghost = null, spot = null, from = null, goalAt = null; const wait = ms => new Promise(r => setTimeout(r, ms));
    now.setAttribute('role', 'button'); now.setAttribute('aria-label', 'Your tiles. Drag to the board, tap to turn.');
    const shape = (a, d) => { if (a.length === 1) return [[0, 0]]; const [x, y] = HXY([[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]][d]); return [[-x / 2, -y / 2], [x / 2, y / 2]]; };
    const paint = (g = st.g, hot = [], cls = '') => { S.innerHTML = g.map((v, i) => { const [x, y] = pos[i]; if (v === 9) return `<polygon points="${hexPts(x, y, 9.1)}" fill="#6b4a2c"/><path d="M${x - 4} ${y - 4}l8 8m0-8l-8 8" stroke="#a97c4e" stroke-width="2.500" stroke-linecap="round"/>`; return `<polygon points="${hexPts(x, y, 9.1)}" fill="#463018"/>` + (v ? hexTile(x, y, v, 9.1, hot.includes(i) ? cls : '') : ''); }).join('') + (spot && !busy ? spot.map((i, k) => `<polygon points="${hexPts(...pos[i], 8.6)}" fill="${HCOL[pc[k]]}" opacity=".6" stroke="#fff" stroke-width="1.500"/>`).join('') : '') + (goalAt && !busy ? goalAt.map((i, k) => `<g class="hvgoal"><polygon points="${hexPts(...pos[i], 8)}" fill="none" stroke="#fff" stroke-width="2.200"/><text x="${pos[i][0]}" y="${pos[i][1] + 3.7}">${pc[k]}</text></g>`).join('') : ''); };
    const say = () => { goal.textContent = p.need > 1 ? `Sevens made: ${st.made} of ${p.need}` : 'Make a 7 to win'; api.progress(Math.min(1, (st.made + (st.made < p.need ? Math.max(0, Math.max(...st.g.filter(v => v !== 9)) - p.low - 1) / (7 - p.low) : 0)) / p.need)); };
    const show = () => { const a = shape(pc, dir); now.firstChild.innerHTML = a.map(([x, y], k) => hexTile(x, y, pc[k])).join(''); const n = H.piece(st, st.n + 1); nxt.firstChild.innerHTML = shape(n, 0).map(([x, y], k) => hexTile(x, y, n[k])).join(''); now.classList.toggle('two', pc.length > 1); };
    const drop = async s => {
      busy = true; spot = goalAt = null; const g = st.g.slice(); s.forEach((c, k) => { g[c] = pc[k]; }); const steps = H.put(st, pc, s); api.sfx('place'); paint(g, s, 'born'); now.style.visibility = 'hidden'; let cur = g; if (steps.length) await wait(170);
      for (const [k, q] of steps.entries()) { if (dead) return; paint(cur, q.from, 'melt'); await wait(190); if (dead) return; cur = q.g; api.sfx(q.v === 7 || k ? 'good' : 'snip'); if (q.v === 7) { const t = q.g.slice(); t[q.at] = 7; q.boom.forEach(i => { t[i] = 0; }); paint(t, [q.at], 'seven'); msg.textContent = 'Seven!'; await wait(420); } else { paint(cur, [q.at], 'born'); msg.textContent = k ? `Chain of ${k + 1}!` : ''; await wait(150); } }
      if (dead) return; if (!steps.length) msg.textContent = ''; say(); if (st.made >= p.need) return api.win(); pc = H.piece(st, st.n);
      while (!H.fits(st, pc)) { msg.textContent = 'Hive full! Clearing the lowest tiles…'; api.sfx('bad'); await wait(2500); if (dead) return; H.sweep(st); paint(); say(); }
      busy = false; now.style.visibility = ''; show(); paint(st.g, steps.length ? [] : s);
    };
    const aim = e => { // the lifted tiles float above the finger so you can see where they land
      const r = board.getBoundingClientRect(), u = r.width / 92, a = shape(pc, dir), X = e.clientX, Y = e.clientY - (e.pointerType === 'mouse' ? 0 : 62); ghost.style.left = X + 'px'; ghost.style.top = Y + 'px';
      const x = (X - r.left) / u - 46 + a[0][0], y = (Y - r.top) / u - 43 + a[0][1]; let b = -1, d = 9.5; pos.forEach(([p1, q1], i) => { const t = Math.hypot(p1 - x, q1 - y); if (t < d) { d = t; b = i; } }); const s = H.spot(st, pc, b, dir); if (String(s) !== String(spot)) { spot = s; paint(); if (s) api.sfx('tick'); }
    };
    api.hint(() => { if (busy || dead || ghost || st.made >= p.need) return ''; const b = H.best(st, pc); if (!b) return ''; goalAt = b[0]; dir = b[2]; show(); paint(); return pc.length > 1 ? 'I turned the pair. Drop it on the white outlines.' : 'Drop your tile on the white outline.'; });
    const lift = () => { ghost?.remove(); ghost = null; now.classList.remove('up'); };
    let id = null; now.addEventListener('pointerdown', e => { if (id !== null || busy || dead) return; id = e.pointerId; from = [e.clientX, e.clientY]; try { now.setPointerCapture(id); } catch {} e.preventDefault(); });
    now.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (!ghost) { if (Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) return; ghost = h('div', 'hvghost'); ghost.innerHTML = now.innerHTML; ghost.style.width = board.clientWidth / 92 * 46 + 'px'; el.append(ghost); now.classList.add('up'); } aim(e); });
    for (const t of ['pointerup', 'pointercancel']) now.addEventListener(t, e => { if (e.pointerId !== id) return; id = null; if (!ghost) { if (t === 'pointerup' && pc.length > 1 && !busy) { dir = (dir + 1) % 6; api.sfx('tick'); show(); } return; } lift(); const s = spot; spot = null; if (s && t === 'pointerup' && !el.classList.contains('done')) drop(s); else paint(); });
    const side = h('div', 'hvside'); side.append(h('b', '', 'Next'), nxt); tray.append(now, side); el.append(goal, board, msg, tray); paint(); show(); say(); return () => { dead = true; lift(); };
  },
};
BR.games.splice(5, 0, hive, zebra, sleuth, crowd, globe, juice, laser);
})();
