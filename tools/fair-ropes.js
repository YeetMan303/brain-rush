// Keeps only Rope Drop rooms with a cut plan that still works when every cut is 60 ms early or late, and sorts by how forgiving they are.
// Run after make-banks.js: node tools/fair-ropes.js
const fs = require('fs'), f = require('path').join(__dirname, '../js/banks.js'); require('../js/logic.js'); require(f);
const BR = globalThis.BR, R = BR.rope, r = BR.rng(9);
const win = (L, pl, d) => { const s = R.start(L); for (let i = 0; i < 960 && s.state === 'play'; i++) { for (const [k, t] of pl) if (s.t >= t + d) s.ropes[k].cut = true; R.step(L, s); } return s.state === 'won'; };
const rated = BR.banks.rope.map(L => { let ok = 0; const N = 700; for (let k = 0; k < N; k++) { const pl = r.shuffle(L.ropes.map((_, i) => i)).slice(0, 1 + r.int(L.ropes.length)).map(i => [i, 0.4 + r() * 3.4]); if (win(L, pl, 0) && win(L, pl, -0.06) && win(L, pl, 0.06)) ok++; } return [ok / N, L]; });
const keep = rated.filter(x => x[0] >= 0.006).sort((a, b) => b[0] - a[0]); console.log(`kept ${keep.length} of ${rated.length}, chance by luck ${keep[0][0].toFixed(2)} to ${keep.at(-1)[0].toFixed(3)}`);
BR.banks.rope = keep.map(x => x[1]); const src = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, src.slice(0, src.indexOf('BR.banks = ')) + 'BR.banks = ' + JSON.stringify(BR.banks) + ';\n');
