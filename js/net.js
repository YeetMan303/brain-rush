// Rooms. Every player keeps one small state object; everyone in the room always sees the latest copy of each.
// That makes a dropped message harmless. Three ways to connect, same shape:
//   - Claude link: the platform's live rooms.   - Page served by server/server.js (http): that server, over WebSocket.
//   - Public site (https) and the installed app: phone to phone with PeerJS. The host's phone passes states around;
//     PeerJS's free public server is only used to find each other (and to relay when a network blocks direct links).
// conn: { me, set(patch), peers() -> [{ id, me, s }], on(fn), close() }
(() => {
const BR = globalThis.BR;
BR.SERVER = ''; // set to e.g. 'wss://your-server.example/ws' to use a hosted copy of server/server.js instead of PeerJS
const noServer = location.protocol !== 'http:' || /[?&]p2p/.test(location.search);
const direct = () => !BR.SERVER && noServer;
const say = (c, m) => { try { if (c.open) c.send(m); } catch {} };
const tidy = s => { if (!s || typeof s !== 'object' || Array.isArray(s) || JSON.stringify(s).length > 8192) return null; const { host, m, ...rest } = s; return rest; }; // only the host may run the match
function p2p(code, host) {
  const ID = 'brainrush-v1-' + code.toLowerCase(), MAX = 6, QUIET = 14000, subs = new Set(), mine = {}, all = new Map(); // id -> { s, c, at }
  return new Promise((ok, no) => {
    const peer = host ? new Peer(ID) : new Peer(); let me = null, opened = false, closed = false, link = null, heard = Date.now(), lastDial = 0, view = [];
    const fire = () => subs.forEach(f => f()), list = () => [{ id: me, s: mine }, ...[...all].map(([id, p]) => ({ id, s: p.s }))];
    const share = () => { const peers = list(); for (const p of all.values()) say(p.c, { peers }); };
    const push = () => host ? share() : link && say(link, { s: mine });
    const done = () => { if (closed) return; closed = true; clearInterval(iv); clearTimeout(late); removeEventListener('pagehide', bye); document.removeEventListener('visibilitychange', wake); peer.destroy(); };
    const bye = () => { if (host) for (const p of all.values()) say(p.c, { end: 1 }); else if (link) say(link, { bye: 1 }); setTimeout(done, 150); };
    const conn = { get me() { return me; }, set(p) { for (const k in p) if (p[k] === null) delete mine[k]; else mine[k] = p[k]; push(); fire(); },
      peers: () => (host ? list() : [{ id: me, s: mine }, ...view.filter(p => p.id !== me)]).map(p => ({ id: p.id, me: p.id === me, s: p.id === me ? { ...mine } : p.s })).filter(p => p.s.name), on: f => subs.add(f), close: bye };
    const fail = m => { if (opened) return; opened = true; done(); no(new Error(m)); };
    const late = setTimeout(() => fail(host ? 'Couldn’t set up a room. Check your internet and try again.' : 'Couldn’t reach that room. Check the code, and that the host still has the game open.'), 20000);
    const start = () => { if (!opened) { opened = true; clearTimeout(late); ok(conn); } };
    const dial = () => {
      if (closed || peer.disconnected) return; lastDial = Date.now(); const old = link, c = link = peer.connect(ID, { reliable: true, serialization: 'json' }); old?.close();
      c.on('open', () => say(c, { s: mine }));
      c.on('data', d => { if (c !== link || !d) return; heard = Date.now(); if (d.full) return fail('That room is full.'); if (d.end) { done(); return conn.lost?.(); } if (Array.isArray(d.peers)) { view = d.peers.filter(p => p && typeof p.id === 'string' && p.s && typeof p.s === 'object').slice(0, MAX); start(); fire(); } });
    };
    peer.on('open', id => { me = id; host ? start() : link || dial(); });
    if (host) peer.on('connection', c => {
      c.on('open', () => { if (!all.has(c.peer) && all.size >= MAX - 1) { say(c, { full: 1 }); return setTimeout(() => c.close(), 500); } const o = all.get(c.peer); all.set(c.peer, { s: o?.s || {}, c, at: Date.now() }); if (o && o.c !== c) o.c.close(); share(); });
      c.on('data', d => { const p = all.get(c.peer); if (!p || p.c !== c || !d) return; p.at = Date.now(); if (d.bye) all.delete(c.peer); else { const s = tidy(d.s); if (!s) return; p.s = s; } share(); fire(); });
    });
    peer.on('disconnected', () => { if (!closed) setTimeout(() => !closed && peer.disconnected && !peer.destroyed && peer.reconnect(), 1500); });
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && !opened) { opened = true; done(); const x = new Error('That room code is taken. Try again.'); x.taken = true; return no(x); }
      if (e.type === 'peer-unavailable') return fail('No room has that code. Check it and try again.');
      if (e.type === 'browser-incompatible') return fail('This browser can’t play online. Try Chrome or Safari.');
    });
    // Heartbeat: drops people who vanished, and redials after a phone wakes up or switches networks.
    let beat = Date.now();
    const iv = setInterval(() => {
      const now = Date.now(), slept = now - beat > 8000; beat = now; if (slept) { heard = now; for (const p of all.values()) p.at = now; if (!host && opened) dial(); }
      push(); if (!opened) return;
      if (host) { let gone = false; for (const [id, p] of all) if (now - p.at > QUIET) { p.c.close(); all.delete(id); gone = true; } if (gone) { share(); fire(); } }
      else if (now - heard > 30000) { done(); conn.lost?.(); } else if (now - heard > 7000 && now - lastDial > 6000) dial();
    }, 2500);
    const wake = () => { if (!document.hidden && !closed && peer.disconnected && !peer.destroyed) peer.reconnect(); };
    addEventListener('pagehide', bye); document.addEventListener('visibilitychange', wake);
  });
}
BR.SITE = 'https://yeetman303.github.io/brain-rush/'; // where invite links from the installed app point
const CODE = 'BCDFGHJKLMNPQRSTVWXZ';
BR.net = {
  code: () => Array.from({ length: 4 }, () => CODE[Math.floor(Math.random() * CODE.length)]).join(''),
  async open(code, host) {
    if (globalThis.claude?.use) {
      const room = await Promise.race([claude.use('room'), new Promise(r => setTimeout(() => r(null), 12000))]);
      if (!room) throw new Error('Online play isn’t available in this view. Sign in to Claude and open the link again.');
      const r = await room.join('br-' + code.toLowerCase()); const subs = new Set();
      const list = () => r.peers().filter(p => p.kind === 'viewer' && p.presence.name).map(p => ({ id: p.peer, me: p.sameTab, s: p.presence }));
      r.onPeers(() => subs.forEach(f => f()), () => conn.lost?.());
      const conn = { get me() { return r.peers().find(p => p.sameTab)?.peer; }, set: patch => r.presence(patch).catch(() => {}), peers: list, on: f => subs.add(f), close: () => r.leave().catch(() => {}) };
      return conn;
    }
    if (direct()) return p2p(code, host);
    const url = BR.SERVER || (location.protocol.startsWith('http') ? location.origin.replace(/^http/, 'ws') + '/ws' : '');
    if (!url) throw new Error('Online play needs the game server. Start it on the PC, then type the address it shows.');
    return new Promise((ok, no) => {
      let ws, me = null, all = [], mine = {}, closed = false, opened = false, tries = 0; const subs = new Set(), id = crypto.getRandomValues(new Uint32Array(2)).join('-');
      const conn = { get me() { return me; }, set(p) { for (const k in p) if (p[k] === null) delete mine[k]; else mine[k] = p[k]; all = all.filter(x => !x.me).concat({ id: me, me: true, s: { ...mine } }); push(); subs.forEach(f => f()); }, peers: () => all.filter(x => x.s.name), on: f => subs.add(f), close() { closed = true; ws.close(); } };
      const push = () => ws.readyState === 1 && ws.send(JSON.stringify({ s: mine }));
      const dial = () => {
        ws = new WebSocket(`${url}?room=${encodeURIComponent(code)}&id=${id}`);
        ws.onmessage = e => { const m = JSON.parse(e.data); me = m.me; all = m.peers.map(p => p.id === me ? { id: me, me: true, s: { ...mine } } : { id: p.id, me: false, s: p.s }); tries = 0; if (!opened) { opened = true; ok(conn); } subs.forEach(f => f()); };
        ws.onopen = push;
        ws.onclose = () => { if (closed) return; if (!opened) return no(new Error('Couldn’t reach the game server. Check that it is running and you are on the same Wi-Fi.')); if (++tries > 8) return conn.lost?.(); setTimeout(dial, 700); };
      };
      dial();
    });
  },
  // The computer player sits in a pretend room, so versus-computer runs the same match code as online.
  bot(skill) {
    const subs = new Set(), a = { id: 'me', me: true, s: {} }, b = { id: 'bot', me: false, s: { name: { 0: 'Easy computer', 1: 'Computer', 2: 'Expert computer' }[skill] } }; let tm, halt;
    const quiet = () => { clearInterval(tm); halt?.(); halt = null; };
    const set = (o, p) => { for (const k in p) if (p[k] === null) delete o.s[k]; else o.s[k] = p[k]; subs.forEach(f => f()); };
    return { me: 'me', local: true, set: p => set(a, p), peers: () => [a, b], on: f => subs.add(f), close: quiet, stop: quiet,
      play(k, game, level, puzzle) {
        quiet(); if (game.bot) { halt = game.bot(puzzle, skill, r => set(b, { r: { k, ...r } }), () => a.s.r?.k === k ? +a.s.r.a?.bot || 0 : 0); return; } const t0 = performance.now(), need = game.par(level) * [1.9, 1.15, 0.65][skill] * (0.8 + Math.random() * 0.45) * 1000, goal = Math.round((puzzle.target || 0) * [0.55, 1, 1.45][skill] * (0.8 + Math.random() * 0.4));
        set(b, { r: { k, p: 0, s: 0 } });
        tm = setInterval(() => {
          const t = performance.now() - t0, q = Math.min(1, t / need), p = Math.floor(q * 8) / 8;
          if (game.timed) { const over = t >= game.timed * 1000; set(b, { r: { k, p, s: Math.round(goal * p), ...(over && { t: game.timed * 1000 }) } }); if (over) clearInterval(tm); }
          else { set(b, { r: { k, p: q === 1 ? 1 : p, ...(q === 1 && { t: Math.round(need) }) } }); if (q === 1) clearInterval(tm); }
        }, 400);
      } };
  },
};
// Who won? Runs on the host. rs: [{ id, r }] for this round. Returns undefined while undecided, null for a draw, else an id.
BR.judge = (game, rs, sinceFirst) => {
  if (game.duel && rs.length > 1) { const up = rs.filter(x => !x.r?.out); if (up.length === 1 && up[0].r?.t == null) return up[0].id; } // last one standing
  const fin = rs.filter(x => x.r?.t != null), done = rs.every(x => x.r && (x.r.t != null || x.r.out));
  if (!fin.length) return done ? null : undefined;
  if (!done && sinceFirst < (game.timed ? 5000 : 1000)) return undefined;
  const v = x => game.timed ? -(x.r.s || 0) : x.r.t; fin.sort((a, b) => v(a) - v(b));
  return fin[1] && v(fin[0]) === v(fin[1]) ? null : fin[0].id;
};
})();
