(() => {
const BR = globalThis.BR, { h, btn, svg } = BR.ui, app = document.getElementById('app'), LEVELS = 40, many = g => g.levels || LEVELS; // a game can have more levels than the rest
let saved = {}; try { saved = JSON.parse(localStorage.getItem('brainrush') || '{}') || {}; } catch {}
const S = { stars: {}, name: '', sound: true, ...saved }, save = () => { try { localStorage.setItem('brainrush', JSON.stringify(S)); } catch {} };
const seedOf = s => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; };
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0], clock = ms => { const s = Math.max(0, ms) / 1000; return s < 60 ? s.toFixed(1) + 's' : `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`; };
const total = () => Object.values(S.stars).reduce((a, g) => a + Object.values(g).reduce((x, y) => x + y, 0), 0);

/* sound */
let ac; const tone = (f, t, d, type = 'triangle', v = .12) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t + d); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + d); };
BR.audio = () => { if (!S.sound) return null; try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
const SFX = { tick: [[620, 0, .05]], place: [[330, 0, .08], [500, .04, .08]], good: [[660, 0, .1], [880, .07, .14]], bad: [[200, 0, .16, 'square', .05]], snip: [[1200, 0, .04], [700, .03, .06]], beep: [[440, 0, .1]], go: [[880, 0, .25]], win: [[523, 0, .14], [659, .1, .14], [784, .2, .14], [1047, .3, .35]], lose: [[392, 0, .2], [294, .18, .35]] };
const sfx = n => { if (!S.sound) return; try { ac = ac || new AudioContext(); if (ac.state === 'suspended') ac.resume(); SFX[n].forEach(a => tone(...a)); if (n === 'win' || n === 'bad') navigator.vibrate?.(n === 'win' ? [40, 40, 80] : 30); } catch {} };

/* background music: two songs, one after the other, everywhere in the game. Phones only allow it after a first touch. */
const SONGS = ['music/puzzle-1.mp3', 'music/puzzle-2.mp3']; let song = null, at = Math.random() * 2 | 0;
S.music = S.music ?? S.sound;
const playMusic = () => { if (!S.music || document.hidden) return song?.pause(); if (!song) { song = new Audio(); song.volume = .32; song.onended = () => { song.src = SONGS[at = (at + 1) % SONGS.length]; song.play().catch(() => {}); }; song.src = SONGS[at]; } if (song.paused) song.play().catch(() => {}); };
for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (S.music && (!song || song.paused)) playMusic(); }, true);
document.addEventListener('visibilitychange', () => { if (song) playMusic(); });
BR.music = { rate(v) { if (song) song.playbackRate = v; }, get el() { return song; } };

/* screens: leave() tears down the current one, and the phone's Back button returns home */
let leave = null, quit = null;
const screen = (name, cls = '') => { leave?.(); leave = null; app.textContent = ''; app.className = name + ' ' + cls; app.style.removeProperty('--g'); document.querySelector('.sheet')?.remove(); if (name === 'home') { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } else if (location.hash !== '#' + name) location.hash = name; scrollTo(0, 0); return app; };
addEventListener('hashchange', () => { const n = location.hash.slice(1); if (n === app.className.split(' ')[0]) return; quit?.(); quit = null; home(); });
const head = (title, back) => { const t = h('header'); const b = btn('', 'back', back); b.setAttribute('aria-label', 'Back'); b.append(svg('<svg viewBox="0 0 24 24"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>')); t.append(b, h('h1', '', title)); return t; };
const star = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="m12 2 3 7 7.4.6-5.6 4.9 1.7 7.3L12 17.9l-6.5 3.9 1.7-7.3L1.600 9.600 9 9z"/></svg>`;
const stars = n => { const d = h('span', 'stars'); d.innerHTML = [1, 2, 3].map(i => star(i <= n)).join(''); d.setAttribute('aria-label', `${n} of 3 stars`); return d; };
const sheet = (...kids) => { document.querySelector('.sheet')?.remove(); const s = h('div', 'sheet'), b = h('div', 'card'); b.append(...kids); s.append(b); document.body.append(s); b.querySelector('button')?.focus({ preventScroll: true }); return s; };
const unsheet = () => document.querySelector('.sheet')?.remove();
const confetti = () => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const box = h('div', 'pop'), cs = Object.values(BR.marbleColors); for (let i = 0; i < 34; i++) { const b = h('i', 'bead'); b.style.cssText = `--c:${cs[i % cs.length]};left:${Math.random() * 100}%;animation-delay:${Math.random() * .5}s;animation-duration:${1.3 + Math.random()}s`; box.append(b); } document.body.append(box); setTimeout(() => box.remove(), 3200); };

/* one round of any game: countdown, clock, puzzle. Everything else is built from this. */
function round(el, { game, seed, level, solo, note, link, onProgress, onEnd }) {
  let stop = false, hinter, clean, t0, raf, bg, n = 3, tm, score = 0, prog = 0, puzzle = game.create(seed, level);
  const time = h('output', 'clock', game.timed ? clock(game.timed * 1000) : '0.0s'), stage = h('div', 'stage'), cd = h('div', 'count');
  el.append(stage); stage.append(cd); cd.append(h('p', '', game.how), h('strong', '', '3')); if (note) cd.prepend(h('h2', '', note));
  const end = r => { if (stop) return; stop = true; cancelAnimationFrame(raf); clearInterval(bg); const t = Math.round(performance.now() - t0); time.textContent = game.timed ? 'Time!' : clock(t); stage.classList.add('done'); onEnd({ t: game.timed ? game.timed * 1000 : t, s: score, p: prog, puzzle, ...r }); };
  const tick = () => { const t = performance.now() - t0; time.textContent = game.timed ? clock(game.timed * 1000 - t) : clock(t); if (game.timed && t >= game.timed * 1000) return end({ ok: true }); raf = requestAnimationFrame(tick); };
  const go = () => { sfx('go'); cd.remove(); t0 = performance.now(); const tell = () => onProgress?.({ p: prog, s: score }); clean = game.mount(stage, puzzle, { level, solo, sfx, link, hint: f => { hinter = f; }, progress: p => { if (!stop && p !== prog) { prog = p; tell(); } }, score: s => { if (!stop) { score = s; tell(); } }, win: () => { prog = 1; end({ ok: true }); }, fail: why => end({ ok: false, why }) }); tick(); if (game.timed) bg = setInterval(() => !stop && performance.now() - t0 >= game.timed * 1000 && end({ ok: true }), 500); };
  const count = () => { if (n === 0) return go(); cd.querySelector('strong').textContent = n--; sfx('beep'); tm = setTimeout(count, 800); };
  count();
  return { time, puzzle, hint() { // costs time, but only when there is something to show
    if (stop || !t0 || !hinter) return ''; const cost = game.timed ? 5000 : 10000; if (game.timed && performance.now() - t0 > game.timed * 1000 - cost - 1000) return 'Too late for a hint. Keep going!'; t0 -= cost; const say = hinter(); if (!say) t0 += cost; return say || ''; }, giveUp: () => t0 && end({ ok: false, why: 'You gave up this one' }), stop() { stop = true; clearTimeout(tm); clearInterval(bg); cancelAnimationFrame(raf); clean?.(); } };
}

/* home */
let trayAt = 0, prefer = null; // prefer: the game picked for a duel

function home() {
  const el = screen('home'); quit = null; prefer = null;
  const top = h('div', 'hero'), kase = btn('', 'case', () => { trayAt++; fill(); sfx('place'); }), lid = h('div', 'lid'), tray = h('div', 'mtray'); kase.setAttribute('aria-label', 'Shuffle the marbles');
  lid.append(h('h1', '', 'Brain Rush'), h('p', '', 'Twenty puzzles. Fastest brain wins.')); kase.append(lid, h('div', 'hinge'), tray);
  const fill = () => { const s = BR.banks.marble[(trayAt * 7 + 3) % BR.banks.marble.length]; tray.textContent = ''; [...s].forEach((c, i) => { const d = h('div', 'mcell'), b = h('i', 'bead'); b.style.setProperty('--c', BR.marbleColors[c]); b.style.animationDelay = (i % 11 + (i / 11 | 0)) * 18 + 'ms'; d.append(b); tray.append(d); }); }; fill();
  top.append(kase); el.append(top);
  const duel = h('section', 'jcard'), dg = BR.game('stack'), art = h('div', 'jart'), db = h('div', 'jgo'); art.innerHTML = dg.icon; const dt = h('div'); dt.append(h('h2', '', 'Jelly Stack duel'), h('p', '', 'Two tanks, side by side. Pop rows, send goo, free your stars first.'));
  db.append(...[['Online', () => online()], ['Same screen', () => setup('pass')], ['Computer', () => setup('bot')]].map(([a, f], i) => btn(a, 'b' + (i ? '' : ' main'), () => { prefer = 'stack'; f(); }))); duel.append(art, dt, db); el.append(duel);
  const vs = h('section', 'vs'); vs.append(h('h2', '', 'Race someone'));
  const row = h('div', 'vsrow'); row.append(...[['Play online', 'Phone against phone', 'online'], ['Same phone', 'Take turns, best time wins', 'pass'], ['Versus computer', 'Three skill levels', 'bot']].map(([a, b, m]) => { const x = btn('', 'mode ' + m, () => m === 'online' ? online() : setup(m)); x.append(h('b', '', a), h('span', '', b)); return x; })); vs.append(row); el.append(vs);
  const gs = h('section', 'games'), t = h('div', 'ghead'), sc = h('span', 'total', `${total()}`); sc.prepend(svg(star(true))); t.append(h('h2', '', 'Play the levels'), sc);
  const grid = h('div', 'ggames'); BR.games.forEach(g => { const b = btn('', 'game', () => levels(g)), st = S.stars[g.id] || {}, i = h('div', 'gicon'); b.style.setProperty('--g', g.color); i.innerHTML = g.icon; const w = h('div'); w.append(h('b', '', g.name), h('span', '', g.tag), h('em', '', `Level ${Math.min(many(g), Object.keys(st).length + 1)}`)); b.append(i, w); grid.append(b); });
  const snd = btn(`Sound: ${S.sound ? 'on' : 'off'}`, 'b', () => { S.sound = !S.sound; save(); snd.textContent = `Sound: ${S.sound ? 'on' : 'off'}`; sfx('good'); });
  const mus = btn(`Music: ${S.music ? 'on' : 'off'}`, 'b', () => { S.music = !S.music; save(); mus.textContent = `Music: ${S.music ? 'on' : 'off'}`; playMusic(); }), both = h('div', 'bar'); both.append(mus, snd);
  gs.append(t, grid, both); el.append(gs);
}

/* solo levels */
function levels(g) {
  const el = screen('levels'), st = S.stars[g.id] || {}, next = Object.keys(st).length + 1; el.style.setProperty('--g', g.color);
  const grid = h('div', 'lgrid'); for (let l = 1; l <= many(g); l++) { const b = btn('', 'lv' + (l === next ? ' next' : ''), () => solo(g, l)); b.disabled = l > next; b.append(h('b', '', l), stars(st[l] || 0)); b.setAttribute('aria-label', `Level ${l}`); grid.append(b); }
  el.append(head(g.name, home), h('p', 'how', g.how), grid); el.querySelector('.next')?.scrollIntoView({ block: 'center' });
}
function solo(g, l, tryNo = 0) {
  const el = screen('play', 'g-' + g.id); el.style.setProperty('--g', g.color);
  const top = head(`Level ${l}`, () => levels(g)); el.append(top);
  // Word guesses change after a loss (the answer was shown); every other level stays the same so it can be mastered.
  const r = round(el, { game: g, level: l, solo: true, seed: seedOf(`${g.id}:${l}` + (g.id === 'guess' ? `:${rnd()}` : '')), onEnd: x => {
    const target = x.puzzle.target, ok = g.timed ? x.s >= target : x.ok, par = g.par(l) * 1000, got = !ok ? 0 : g.timed ? (x.s >= target * 1.6 ? 3 : x.s >= target * 1.25 ? 2 : 1) : x.t <= par ? 3 : x.t <= par * 2 ? 2 : 1;
    if (ok) { const st = S.stars[g.id] = S.stars[g.id] || {}; st[l] = Math.max(st[l] || 0, got); save(); }
    setTimeout(() => { if (app.className.split(' ')[0] !== 'play' || !el.contains(top)) return; sfx(ok ? 'win' : 'lose'); if (ok) confetti();
      const more = ok && l < many(g), kids = [h('h2', '', ok ? 'Solved!' : x.why || 'So close'), stars(got), h('p', '', g.timed ? `${x.s} points. The goal was ${target}.` : ok ? `Your time: ${clock(x.t)}. Three stars: under ${clock(par)}.` : 'Have another go.')];
      if (x.puzzle.common) { const miss = x.puzzle.common.filter(w => ![...document.querySelectorAll('.wlist span')].some(s => s.textContent === w)).sort((a, b) => b.length - a.length).slice(0, 8); if (miss.length) kids.push(h('p', 'small', 'You could also have made: ' + miss.join(', '))); }
      kids.push(more ? btn('Next level', 'b main', () => solo(g, l + 1)) : btn(ok ? 'All levels' : 'Try again', 'b main', () => ok ? levels(g) : solo(g, l)), btn(ok ? 'Play it again' : 'All levels', 'b', () => ok ? solo(g, l) : levels(g))); sheet(...kids); }, ok ? 900 : 500);
  } });
  const bulb = btn('', 'hintb', () => { const t = r.hint(); if (t) { sfx('tick'); tell(t); } }); bulb.setAttribute('aria-label', `Hint, costs ${g.timed ? 5 : 10} seconds`); bulb.append(svg('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2z" fill="#ffd21f" stroke="#16181c" stroke-width="1.800"/><path d="M9 20h6M10.500 22.500h3" stroke="#16181c" stroke-width="2" stroke-linecap="round"/></svg>'), h('small', '', g.timed ? '−5 s' : '+10 s'));
  let bye; const tell = t => { top.querySelector('.hintsay')?.remove(); clearTimeout(bye); const s = h('p', 'hintsay', t); s.setAttribute('role', 'status'); top.append(s); bye = setTimeout(() => s.remove(), 7000); };
  top.append(bulb, r.time); leave = () => { r.stop(); unsheet(); };
}

/* choosing a match */
const DIFF = [['Easy', 3], ['Medium', 12], ['Hard', 25]];
const pickMatch = (el, extra = []) => {
  const c = { gs: new Set(prefer ? [prefer] : BR.games.map(g => g.id)), d: 0, n: 3 };
  const chips = (label, opts, get, set) => { const f = h('fieldset'); f.append(h('legend', '', label)); const d = h('div', 'chips'), bs = opts.map(([t, v]) => { const b = btn(t, 'chip', () => { set(v); paint(); }); d.append(b); return [b, v]; }), paint = () => bs.forEach(([b, v]) => { b.classList.toggle('on', get(v)); b.setAttribute('aria-pressed', get(v)); }); paint(); f.append(d); return f; };
  extra.forEach(x => el.append(chips(...x)));
  el.append(chips('Difficulty', DIFF.map((d, i) => [d[0], i]), v => c.d === v, v => c.d = v), chips('Rounds', [['1', 1], ['3', 3], ['5', 5], ['7', 7]], v => c.n === v, v => c.n = v),
    chips('Games in the mix', [['All', '*'], ...BR.games.map(g => [g.name, g.id])], v => v === '*' ? c.gs.size === BR.games.length : c.gs.size < BR.games.length && c.gs.has(v), v => { if (v === '*') return c.gs = new Set(BR.games.map(g => g.id)); if (c.gs.size === BR.games.length) c.gs = new Set([v]); else if (c.gs.has(v) && c.gs.size > 1) c.gs.delete(v); else c.gs.add(v); }));
  return () => { let bag = [], out = []; const src = [...c.gs]; while (out.length < c.n) { if (!bag.length) bag = BR.rng(rnd()).shuffle(src); out.push(bag.pop()); } return { id: rnd().toString(36), seed: rnd(), gs: out, lvl: DIFF[c.d][1] }; };
};
const nameBox = (label, id, val, on) => { const l = h('label', 'name', label), i = h('input'); i.id = id; i.maxLength = 14; i.value = val; i.autocomplete = 'off'; i.placeholder = 'Type a name'; i.oninput = () => on(i.value.trim()); l.append(i); return l; };
function setup(mode) {
  const el = screen('setup'), form = h('div', 'form'); let skill = 1, other = S.other || '';
  el.append(head(mode === 'bot' ? 'Versus computer' : 'Same phone', home), form);
  form.append(nameBox(mode === 'bot' ? 'Your name' : 'Player 1', 'p1', S.name, v => { S.name = v; save(); }));
  if (mode === 'pass') form.append(nameBox('Player 2', 'p2', other, v => { S.other = other = v; save(); }));
  const get = pickMatch(form, mode === 'bot' ? [['Computer skill', [['Easy', 0], ['Normal', 1], ['Expert', 2]], v => skill === v, v => skill = v]] : []);
  form.append(btn('Start match', 'b main big', () => { const m = get(); if (mode === 'pass') return pass(m, [S.name || 'Player 1', other || 'Player 2']); const c = BR.net.bot(skill); c.set({ name: S.name || 'You', host: true }); match(c); c.set({ m: { ...m, n: 0, wins: {} } }); }));
}

/* same phone: both players get the identical puzzle, one after the other */
function pass(m, names) {
  const wins = [0, 0]; let n = 0;
  const next = () => {
    const g = BR.game(m.gs[n]), order = n % 2 ? [1, 0] : [0, 1], got = [];
    const turn = k => {
      const who = order[k], el = screen('play', 'g-' + g.id + ' hand'); el.style.setProperty('--g', g.color); let r;
      const top = head(`${names[who]}: ${g.name}`, home), ready = h('div', 'ready'); el.append(top, ready);
      ready.append(h('h2', '', `Hand the phone to ${names[who]}`), h('p', '', k ? `${names[order[0]]} ${got[order[0]].ok ? g.timed ? `scored ${got[order[0]].s}` : `took ${clock(got[order[0]].t)}` : 'didn’t solve it'}. Same puzzle, so no peeking.` : `Round ${n + 1} of ${m.gs.length}. ${names[order[1]]}, look away!`),
        btn('I’m ready', 'b main big', () => { ready.remove(); app.classList.remove('hand'); const q = btn('Give up', 'b quit', () => r.giveUp()); r = round(el, { game: g, seed: m.seed + n * 7919 >>> 0, level: m.lvl, onEnd: x => { got[who] = x; q.remove(); sfx(x.ok ? 'win' : 'lose'); setTimeout(() => leave && el.contains(top) && (k ? result() : turn(1)), 1100); } }); top.append(r.time); el.append(q); }));
      leave = () => { r?.stop(); unsheet(); };
    };
    const result = () => {
      const w = BR.judge(g, [0, 1].map(i => ({ id: i, r: got[i].ok ? { t: got[i].t, s: got[i].s } : { out: true } })), 1e9); if (w != null) wins[w]++;
      const last = ++n === m.gs.length, champ = wins[0] === wins[1] ? null : wins[0] > wins[1] ? 0 : 1; if (last ? champ !== null : w != null) confetti();
      const rows = h('div', 'scores'); [0, 1].forEach(i => rows.append(line(names[i], got[i].ok ? g.timed ? `${got[i].s} points` : clock(got[i].t) : g.duel ? 'Beaten' : 'Not solved', wins[i], i === w)));
      sheet(h('h2', '', last ? champ === null ? 'The match is a draw' : `${names[champ]} wins the match!` : w == null ? 'Nobody takes this round' : `${names[w]} takes the round!`), rows, btn(last ? 'Rematch' : 'Next round', 'b main', () => { unsheet(); last ? pass({ ...m, seed: rnd() }, names) : next(); }), btn('Home', 'b', home));
    };
    if (!g.mountTwo) return turn(0);
    const el = screen('play', 'g-' + g.id + ' hand two'); el.style.setProperty('--g', g.color); let r, won = 0; const top = head(g.name, home), ready = h('div', 'ready'), big = el.clientWidth >= 600; el.append(top, ready);
    ready.append(h('h2', '', `Round ${n + 1} of ${m.gs.length}`), h('p', '', big ? `${names[0]}: A and D move, W turns, S drops. ${names[1]}: use the arrow keys.` : `Put the phone flat between you. ${names[0]} plays this end, ${names[1]} plays the far end.`), btn('We’re ready', 'b main big', () => { ready.remove(); app.classList.remove('hand');
      r = round(el, { game: { ...g, mount: (s, p, api) => g.mountTwo(s, p, { ...api, names, finish: w => { won = w; api.win(); } }) }, seed: m.seed + n * 7919 >>> 0, level: m.lvl, onEnd: x => { got[won] = x; got[1 - won] = { ok: false }; sfx('win'); setTimeout(() => leave && el.contains(top) && result(), 1300); } }); top.append(r.time); }));
    leave = () => { r?.stop(); unsheet(); };
  };
  next();
}
const line = (name, val, wins, won) => { const d = h('div', 'line' + (won ? ' won' : '')); d.append(h('b', '', name), h('span', '', val), h('strong', '', wins)); return d; };

/* online: make or join a room */
function online(msg, invited = '') {
  const el = screen('online'), form = h('div', 'form'), note = h('p', 'note', msg || ''); note.setAttribute('role', 'status'); let code = invited;
  el.append(head('Play online', home), form);
  const start = async host => {
    if (!S.name) { note.textContent = 'Type your name first'; return document.getElementById('me').focus(); }
    if (!host && code.length !== 4) { note.textContent = 'A room code has four letters'; return; }
    let c = host ? BR.net.code() : code; note.textContent = 'Connecting…'; form.querySelectorAll('button').forEach(b => b.disabled = true);
    let conn; try { conn = await BR.net.open(c, host).catch(e => { if (!e.taken) throw e; return BR.net.open(c = BR.net.code(), host); }); } catch (e) { form.querySelectorAll('button').forEach(b => b.disabled = false); note.textContent = e.message || 'Couldn’t connect. Try again.'; return; }
    if (!el.contains(form)) return conn.close();
    conn.set({ name: S.name, host: host || null }); lobby(conn, c, host);
  };
  const l = h('label', 'name', 'Room code'), i = h('input', 'code'); i.id = 'code'; i.maxLength = 4; i.value = code; i.autocomplete = 'off'; i.setAttribute('autocapitalize', 'characters'); i.placeholder = 'ABCD'; i.oninput = () => { i.value = code = i.value.toUpperCase().replace(/[^A-Z]/g, ''); }; i.onkeydown = e => { if (e.key === 'Enter') start(false); }; l.append(i);
  const a = h('div', 'panel'), b = h('div', 'panel'); a.append(h('h2', '', 'Start a room'), h('p', '', 'You get a four letter code to share. Up to six can play.'), btn('Make a room', 'b main', () => start(true))); b.append(h('h2', '', 'Join a room'), l, btn('Join', 'b main', () => start(false)));
  form.append(nameBox('Your name', 'me', S.name, v => { S.name = v; save(); }), ...(invited ? [b, a] : [a, b]), note);
}
function lobby(conn, code, host) {
  const el = screen('lobby'), form = h('div', 'form'), who = h('div', 'who'), info = h('p', 'note'); let go, started = false, seen = host; const t0 = Date.now();
  const out = m => { conn.close(); quit = null; m ? online(m) : home(); };
  el.append(head('Room', () => out()), form); form.append(h('p', 'big-code', code), who, info);
  const site = globalThis.claude ? '' : location.protocol === 'file:' ? BR.SITE : location.origin + location.pathname;
  if (host && site) {
    const url = `${site}?room=${code}`, b = btn('Send invite link', 'b main', async () => {
      try { if (navigator.share) return await navigator.share({ title: 'Brain Rush', text: `Race me in Brain Rush! Room ${code}`, url }); await navigator.clipboard.writeText(url); b.textContent = 'Link copied'; } catch (e) { if (e.name !== 'AbortError') { const i = h('input'); i.readOnly = true; i.value = url; b.replaceWith(i); i.select(); } }
    }); form.append(b);
  }
  if (host) { const get = pickMatch(form); go = btn('Start match', 'b main big', () => conn.set({ m: { ...get(), n: 0, wins: {} } })); form.append(go); }
  const paint = () => {
    if (started) return; const ps = conn.peers(), hs = ps.find(p => p.s.host); if (hs) seen = true; who.textContent = ''; ps.forEach(p => who.append(h('span', 'pill', String(p.s.name).slice(0, 14) + (p.me ? ' (you)' : ''))));
    info.textContent = host ? ps.length > 1 ? 'Everyone here? Start when you’re ready.' : 'Share the code above, then wait for your friend.' : hs ? `Waiting for ${String(hs.s.name).slice(0, 14)} to start` : 'Looking for the room…'; if (go) go.disabled = ps.length < 2;
    if (!hs && seen) return out('The host left the room.'); if (!hs && Date.now() - t0 > 9000) return out('No room has that code. Check it and try again.');
    if (hs?.s.m && !hs.s.m.over) { started = true; match(conn, code, host); }
  };
  conn.on(paint); conn.lost = () => out('The connection dropped.'); const iv = setInterval(paint, 1000); paint();
  if (!started) { quit = () => conn.close(); leave = () => { started = true; clearInterval(iv); }; } else clearInterval(iv);
}

/* a match, in a real room or against the computer. The host's state says which round it is and who won. */
function match(conn, code, host = true) {
  let key = '', cur = null, ended = '', first = 0, alive = true, nextAt = 0, bars = null;
  const hostP = () => conn.peers().find(p => p.s.host), nm = p => p.me ? 'You' : String(p.s.name).slice(0, 16);
  const bye = m => { if (!alive) return; alive = false; clearInterval(iv); conn.close(); quit = null; m && code ? online(m) : home(); };
  const begin = (m, k) => {
    const g = BR.game(m.gs[m.n]); if (!g) return; key = k; first = 0; nextAt = 0; conn.stop?.(); const el = screen('play', 'g-' + g.id + ' versus'); el.style.setProperty('--g', g.color);
    const top = head(g.name, () => bye()); bars = h('div', 'bars'); el.append(top, bars); let last = 0, tm, r = { k, p: 0, s: 0 }; const wait = g.duel ? 110 : 200; conn.set({ r });
    const push = () => { last = Date.now(); tm = null; conn.set({ r: { ...r } }); };
    const soon = () => { if (!tm) tm = setTimeout(push, Math.max(0, wait - (Date.now() - last))); };
    const q = btn('Give up this round', 'b quit', () => cur.giveUp());
    cur = round(el, { game: g, seed: (m.seed + m.n * 7919) >>> 0, level: m.lvl, note: `Round ${m.n + 1} of ${m.gs.length}`, onProgress: x => { r.p = Math.round(x.p * 100) / 100; r.s = x.s; soon(); }, link: { rivals: () => conn.peers().filter(p => !p.me).map(p => { const q = p.s.r?.k === k ? p.s.r : {}; return { id: p.id, name: nm(p), v: q.v, hits: Math.max(0, Math.min(999, Math.floor(+q.a?.[conn.me] || 0))), out: !!q.out }; }), send: x => { Object.assign(r, x); soon(); } }, onEnd: x => { clearTimeout(tm); q.remove(); r = { k, ...(r.v && { v: r.v, a: r.a }), p: x.ok ? 1 : r.p, s: x.s, ...(x.ok ? { t: x.t } : { out: true }) }; push(); if (!x.ok) el.append(h('p', 'info', `${x.why}. Waiting for the others…`)); } });
    top.append(cur.time); el.append(q); const mine = cur; leave = () => { clearTimeout(tm); mine.stop(); }; if (conn.play) setTimeout(() => alive && key === k && conn.play(k, g, m.lvl, mine.puzzle), 2400);
  };
  const show = m => {
    ended = key; cur?.stop(); conn.stop?.(); const ps = conn.peers(), g = BR.game(m.gs[m.n]), w = ps.find(p => p.id === m.end.w), mine = w?.me, rows = h('div', 'scores');
    ps.slice().sort((a, b) => (m.wins[b.id] || 0) - (m.wins[a.id] || 0)).forEach(p => { const r = p.s.r?.k === key ? p.s.r : {}; rows.append(line(nm(p), g.timed ? `${+r.s || 0} points` : r.t != null ? clock(+r.t) : g.duel && r.out ? 'Stacked over' : `${Math.round((+r.p || 0) * 100)}% done`, m.wins[p.id] || 0, p.id === m.end.w)); });
    const best = Math.max(0, ...ps.map(p => m.wins[p.id] || 0)), tops = ps.filter(p => (m.wins[p.id] || 0) === best), champ = best && tops.length === 1 ? tops[0] : null, good = m.over ? champ?.me : mine;
    sfx(good ? 'win' : 'lose'); if (good) confetti();
    const kids = [h('h2', '', m.over ? champ ? champ.me ? 'You win the match!' : `${nm(champ)} wins the match` : 'The match is a draw' : w ? mine ? 'You take the round!' : `${nm(w)} ${g.duel ? 'takes the round' : g.timed ? 'scored more' : 'was faster'}` : 'Nobody takes this round'), rows];
    if (m.over) { if (host) kids.push(btn('Rematch', 'b main', () => { const { end, over, ...o } = m; conn.set({ m: { ...o, id: rnd().toString(36), seed: rnd(), n: 0, wins: {} } }); })); else kids.push(h('p', 'small', 'The host can start a rematch.')); kids.push(btn('Leave', 'b', () => bye())); } else kids.push(h('p', 'small', 'Next round in a moment…'));
    sheet(...kids);
  };
  const run = () => {
    if (!alive) return; const H = hostP(); if (!H) return bye('The host left the match.'); const m = H.s.m; if (!m || !Array.isArray(m.gs)) return; const k = `${m.id}-${m.n}`;
    if (k !== key) { unsheet(); begin(m, k); }
    const ps = conn.peers(); if (bars) { bars.textContent = ''; ps.slice(0, 6).forEach(p => { const r = p.s.r?.k === key ? p.s.r : {}, d = h('div', 'pb' + (p.me ? ' me' : '')), t = h('div', 'pt'), f = h('i'); f.style.width = Math.max(0, Math.min(100, (+r.p || 0) * 100)) + '%'; t.append(f); d.append(h('span', '', nm(p)), t, h('b', '', m.wins?.[p.id] || 0)); bars.append(d); }); }
    if (m.end && ended !== key) show({ wins: {}, ...m });
    if (!host) return;
    if (!conn.local && !m.over && ps.length < 2) return bye('Everyone else left the match.');
    if (!m.end) { const g = BR.game(m.gs[m.n]), rs = ps.map(p => ({ id: p.id, r: p.s.r?.k === key ? p.s.r : null })); if (!first && rs.some(x => x.r?.t != null)) first = Date.now(); const w = BR.judge(g, rs, first ? Date.now() - first : 0); if (w !== undefined) { const wins = { ...m.wins }; if (w !== null) wins[w] = (wins[w] || 0) + 1; nextAt = Date.now() + 5000; conn.set({ m: { ...m, wins, end: { w }, over: m.n === m.gs.length - 1 } }); } }
    else if (!m.over && nextAt && Date.now() > nextAt) { nextAt = 0; const { end, ...o } = m; conn.set({ m: { ...o, n: m.n + 1 } }); }
  };
  let busy = false; const safe = () => { if (busy) return; busy = true; try { run(); } finally { busy = false; } }; // conn.set calls back at once
  conn.on(safe); conn.lost = () => bye('The connection dropped.'); quit = () => { alive = false; clearInterval(iv); conn.close(); }; const iv = setInterval(safe, 250); safe();
}

// Android's Back button: true when it was handled here, false on the home screen so the app can close.
BR.back = () => { if (app.className.startsWith('home')) return false; quit?.(); quit = null; home(); return true; };
home();
const invite = new URLSearchParams(location.search).get('room')?.toUpperCase();
if (/^[A-Z]{4}$/.test(invite || '') && !globalThis.claude) { history.replaceState(null, '', location.pathname); online(`You’re invited to room ${invite}. Add your name and tap Join.`, invite); }
if (location.protocol === 'https:' && !globalThis.claude) navigator.serviceWorker?.register('sw.js').catch(() => {});
})();
