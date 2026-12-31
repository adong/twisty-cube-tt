#!/usr/bin/env node
/* Checks the cube's rules: node tools/check.js   (--sabotage turn | path  must make it fail) */
const TC = require('../js/rules.js');
const bad = process.argv[process.argv.indexOf('--sabotage') + 1];
if (process.argv.includes('--sabotage')) {
  if (bad === 'path') TC.Cube.prototype.next = function () { const t = this.path[this.path.length - 1]; return t && { ...t, q: 1 }; };
  if (bad === 'turn') { const o = TC.Cube.prototype.turn; TC.Cube.prototype.turn = function (t) { return o.call(this, { ...t, l: t.l || 1 }); }; }
}
let n = 0;
const ok = (c, m) => { n++; if (!c) { console.error('FAIL', m); process.exit(1); } };
const all = [];
for (const a of ['x', 'y']) for (const l of [-1, 0, 1]) for (const q of [1, -1]) all.push({ a, l, q });
const colours = (c) => { const k = {}; c.pieces.forEach((p) => p.st.forEach((s) => { k[s.c] = (k[s.c] || 0) + 1; })); return Object.values(k).join(); };
const front = (c, x, y) => c.pieces.find((p) => p.p.join() === [x, y, 1].join()).st.find((s) => s.n[2] === 1).c;
const at = (c, p, i) => c.pieces.find((k) => k.p.join() === p.join()).st.find((s) => s.n[i]).c;

for (const t of all) { // a quarter turn mixes it, four bring it back
  const c = new TC.Cube();
  c.turn(t); ok(!c.solved(), 'one turn unsolves'); c.turn(t).turn(t).turn(t); ok(c.solved() && !c.path.length, 'four turns = none');
}
// the keys go the way they say: the front's colour moves up / down / right / left
{ const F = 4, up = new TC.Cube().turn(TC.move('up', { x: 1, y: 0 })); ok(at(up, [1, 1, 0], 1) === F && at(up, [0, 1, 0], 1) !== F, 'W sends its own column up');
  ok(at(new TC.Cube().turn(TC.move('down', { x: 0, y: 1 })), [0, -1, 0], 1) === F, 'S sends its column down');
  const r = new TC.Cube().turn(TC.move('right', { x: 0, y: 1 })); ok(at(r, [1, 1, 0], 0) === F && at(r, [1, 0, 0], 0) !== F, 'D sends its own row right');
  ok(at(new TC.Cube().turn(TC.move('left', { x: 0, y: -1 })), [-1, -1, 0], 0) === F, 'A sends its row left'); }
{ const c = new TC.Cube(); for (const l of [-1, 0, 1]) c.turn({ a: 'y', l, q: 1 }); ok(c.solved() && front(c, 0, 0) !== 4, 'a cube turned round is still solved'); }

for (let i = 0; i < 3000; i++) { // mix, play any old turns, then follow the tips home
  const c = new TC.Cube();
  TC.mix(2 + (i % 7)).forEach((t) => c.turn(t));
  ok(!c.solved(), 'a mix is never solved already');
  for (let k = 0; k < i % 12; k++) c.turn(all[Math.floor(Math.random() * 12)]);
  let left = c.path.reduce((s, t) => s + Math.abs(t.q), 0);
  while (c.path.length) { c.turn(c.next()); const now = c.path.reduce((s, t) => s + Math.abs(t.q), 0); ok(now === left - 1, 'every tip is one turn nearer'); left = now; }
  ok(c.solved(), 'the tips solve it');
  ok(colours(c) === '9,9,9,9,9,9', 'nine of each colour');
}
const within = (c, d) => c.solved() || (d > 0 && all.some((t) => { const k = Object.assign(new TC.Cube(), { pieces: c.pieces.map((p) => ({ p: p.p, st: p.st.map((s) => ({ ...s })) })), path: [] }); return within(k.turn(t), d - 1); }));
for (let i = 0; i < 40; i++) { const c = new TC.Cube(); TC.mix(2).forEach((t) => c.turn(t)); ok(!within(c, 1), 'EASY really needs 2 turns'); }
for (let l = 0; l < 12; l++) { const a = TC.cpu(true, l), b = TC.cpu(true, l + 1); ok(b.gap <= a.gap && b.slip <= a.slip && b.n >= a.n, 'NORMAL only gets harder'); }
ok(TC.cpu(true, 0).gap < TC.cpu(false, 0).gap, 'NORMAL is faster than EASY');
console.log(`all ${n} checks passed`);
