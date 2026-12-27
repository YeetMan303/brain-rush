// Juice Sort past level 60: a fixed list of levels, each a step harder than the one before, and the solver behind their hints. No DOM.
// Made by tools/make-juice.js. One level a line, one letter a sip, glass after glass from the bottom up; two empty glasses are added.
(() => {
const BR = globalThis.BR, J = BR.juice, FIRST = 61;
const BANK = `
bhgkfehiegmhlljijmmiemgdleflajcfcdkcjcbgbkaakhdbdfia
hgdhmecddbjeikkggmihmdcijjfkfhalccelmiaglekfbabljafb
mjeimmggklgihekfakgdliafalbchcdabeddchjjbfckhmbfjeil
jkkdjeagckimjemadielbgcbafhbichbkhdacegmflgdlilfhmjf
hmccbadibahkfdkcaficgllammdefjgdiekbjfeilhlkjhjbeggm
adhcibhabblldjiemekfggfahgciafeledmbchjdcljkgmkmikjf
lgjfafjkmdkhckajhieifekddgajhcdgegbllbefiamcmbcbmlhi
icdhcjbgcdiljdimleeefkbmbjjbgdmfkcekhfkagilalafmhhga
imfkfkhmbbijcliailcjegbdmhgadhjmcelaehkbgdgkffecaljd
bddaaickilblkalecgaffcjlhhmfgjcjjhekmibbdgkmifemhdeg
`.trim().split('\n');
J.levels = FIRST - 1 + BANK.length;
const early = J.create;
J.create = (seed, level) => {
  if (level < FIRST) return early(seed, level);
  const s = [...BANK[Math.min(level, J.levels) - FIRST]].map(c => c.charCodeAt(0) - 97), n = Math.max(...s) + 1, cap = s.length / n;
  return { n, cap, t: [...Array.from({ length: n }, (_, i) => s.slice(i * cap, i * cap + cap)), [], []] };
};

// A way to finish from any position, or null when there is none. Looks at every position that matters, each one once.
// A glass is one number, five bits a sip, so whole shelves are quick to copy and compare.
const len = v => (36 - Math.clz32(v)) / 5 | 0, at = (v, i) => v >>> 5 * i & 31, L = new Int8Array(32), C = new Int8Array(32), R = new Int8Array(32); // sips, top color and how many of it, per glass
const look = t => { for (let i = 0; i < t.length; i++) { const v = t[i], l = L[i] = len(v), c = C[i] = l ? at(v, l - 1) : 0; let n = l ? 1 : 0; while (n < l && at(v, l - 1 - n) === c) n++; R[i] = n; } };
const move = (t, a, b, n) => { const c = C[a]; t[a] &= (1 << 5 * (L[a] - n)) - 1; for (let i = 0; i < n; i++) t[b] |= c << 5 * (L[b] + i); };
// Two glasses of the same single color always go together: it frees a glass and costs nothing. Every other pour is a real choice.
const free = t => { for (let b = 0; b < t.length; b++) if (L[b] && R[b] === L[b]) for (let a = 0; a < t.length; a++) if (a !== b && C[a] === C[b] && L[a] === R[a]) return [a, b]; return null; };
J.way = (start, cap = 4, limit = 3e5) => {
  const seen = new Set(), path = []; let looked = 0;
  const go = t => {
    const mark = path.length, back = () => { path.length = mark; return false; }; look(t); for (let m; (m = free(t));) { move(t, ...m, R[m[0]]); path.push(m); look(t); }
    if (t.every((v, i) => !v || R[i] === cap)) return true; const key = t.slice().sort((a, b) => a - b).join(); if (seen.has(key) || looked >= limit) return back(); looked++; seen.add(key);
    const mv = [], e = t.indexOf(0); for (let a = 0; a < t.length; a++) { if (!L[a] || R[a] === cap) continue; const whole = R[a] === L[a], under = whole ? 0 : at(t[a], L[a] - R[a] - 1); let q = 100 + R[a] * 4 - L[a];
      for (let b = 0; b < t.length; b++) { if (b === a || !L[b]) continue; if (C[b] === under && L[b] < cap) q += 8; if (C[b] !== C[a]) continue; q += 4; const n = Math.min(R[a], cap - L[b]); if (n) mv.push([a, b, n, whole ? n === R[a] ? 90 : 40 : (R[b] === L[b] ? 400 : n === R[a] ? 200 : 0) + R[a] + L[b]]); }
      if (e >= 0 && !whole) mv.push([a, e, R[a], q]); }
    for (const [a, b, n] of mv.sort((x, y) => y[3] - x[3])) { const u = t.slice(); look(t); move(u, a, b, n); path.push([a, b]); if (go(u)) return true; path.pop(); } return back();
  };
  return go(start.map(g => g.reduce((v, c, i) => v | c + 1 << 5 * i, 0))) ? path : null;
};
})();
