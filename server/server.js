// Serves the game and runs its rooms. No packages needed: node server/server.js  (PORT to change the port)
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), PORT = +process.env.PORT || 7780, MAX = 6, LIMIT = 8192;
const OPEN = /^\/(index\.html|style\.css|sw\.js|manifest\.webmanifest|js\/[\w.-]+\.js|icons\/[\w-]+\.(svg|png)|music\/[\w-]+\.mp3)$/; // only the game's own files
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const rooms = new Map(); // code -> Map(id -> { id, sock, s, gone })

const server = http.createServer((q, r) => {
  let p = q.url.split('?')[0]; if (p === '/') p = '/index.html';
  if (q.method !== 'GET' || !OPEN.test(p)) { r.writeHead(404); return r.end('Not found'); }
  fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); return r.end('Not found'); } r.writeHead(200, { 'Content-Type': TYPE[path.extname(p)], 'Cache-Control': 'no-cache' }); r.end(d); });
});
const frame = s => { const b = Buffer.from(s), n = b.length, h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : null; if (h) return Buffer.concat([h, b]); const l = Buffer.alloc(10); l[0] = 0x81; l[1] = 127; l.writeBigUInt64BE(BigInt(n), 2); return Buffer.concat([l, b]); };
const tell = room => { const peers = [...room.values()].map(p => ({ id: p.id, s: p.s })); for (const p of room.values()) if (p.sock && !p.sock.destroyed) p.sock.write(frame(JSON.stringify({ me: p.id, peers }))); };

server.on('upgrade', (q, sock) => {
  const u = new URL(q.url, 'http://x'), code = u.searchParams.get('room') || '', secret = u.searchParams.get('id') || '', key = q.headers['sec-websocket-key'];
  if (u.pathname !== '/ws' || !/^[A-Z]{4}$/.test(code) || !/^[\w-]{4,40}$/.test(secret) || !key) return sock.destroy();
  let room = rooms.get(code); const old = room?.get(secret);
  if (!old && room && room.size >= MAX) return sock.destroy();
  if (!room) rooms.set(code, room = new Map());
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  const me = old || { id: crypto.randomBytes(5).toString('hex'), s: {} }; clearTimeout(me.gone); old?.sock?.destroy(); me.sock = sock; room.set(secret, me); sock.setNoDelay(true); sock.alive = true; tell(room);
  let buf = Buffer.alloc(0);
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return; const op = buf[0] & 15; let n = buf[1] & 127, o = 2;
      if (!(buf[1] & 128) || n === 127) return sock.destroy(); if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } if (n > LIMIT) return sock.destroy(); if (buf.length < o + 4 + n) return;
      const m = buf.subarray(o, o + 4), body = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= m[i & 3]; buf = buf.subarray(o + 4 + n); sock.alive = true;
      if (op === 8) { sock.end(Buffer.from([0x88, 0])); return drop(true); }
      if (op === 1) try { const s = JSON.parse(body).s; if (s && typeof s === 'object' && !Array.isArray(s)) { me.s = s; tell(room); } } catch {}
    }
  });
  let dropped = false;
  // A closed page leaves at once; a lost signal gets a few seconds to come back.
  const drop = now => { if (dropped || me.sock !== sock) return; dropped = true; const out = () => { if (room.get(secret) !== me || me.sock !== sock) return; room.delete(secret); room.size ? tell(room) : rooms.delete(code); }; now ? out() : me.gone = setTimeout(out, 6000); };
  sock.on('close', () => drop(false)); sock.on('error', () => sock.destroy());
});
setInterval(() => { for (const r of rooms.values()) for (const p of r.values()) if (p.sock && !p.sock.destroyed) { if (!p.sock.alive) p.sock.destroy(); else { p.sock.alive = false; p.sock.write(Buffer.from([0x89, 0])); } } }, 15000).unref();
server.listen(PORT, () => {
  console.log('\n  Brain Rush is running. On a phone on the same Wi-Fi, open one of these:\n');
  for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`    http://${a.address}:${PORT}`);
  console.log(`\n  On this PC: http://localhost:${PORT}\n  Keep this window open while you play.\n`);
});
