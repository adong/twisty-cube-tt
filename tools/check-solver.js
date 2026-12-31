#!/usr/bin/env node
/* Checks the real-cube solver: node tools/check-solver.js   (--sabotage must make it fail) */
require('../js/rules.js');
const S = require('../js/solver.js'), sab = process.argv.includes('--sabotage');
const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } };
let t = Date.now();
ok(S.solve(new TC.Cube()).length === 0, 'a solved cube needs no turns');
const boot = Date.now() - t;
let max = 0, sum = 0, slow = 0;
const N = 150;
for (let i = 0; i < N; i++) {
  const c = S.random();
  t = Date.now();
  const w = S.solve(c);
  slow = Math.max(slow, Date.now() - t);
  ok(w, 'found a way');
  if (sab && i === 9) w.pop();
  w.forEach((m) => c.turn(m));
  ok(c.solved(), 'the turns solve it');
  max = Math.max(max, w.length); sum += w.length;
}
// one-turn cubes take one turn
for (let f = 0; f < 6; f++) ok(S.solve(new TC.Cube().turn(S.quarter(f))).length === 1, 'one turn away = one turn');
// cubes that can't be real are refused
const st = (c, p) => c.pieces.find((k) => k.p.join() === p.join()).st;
for (let i = 0; i < 200; i++) {
  let c = S.random(), a = st(c, [1, 1, 1]); [a[0].c, a[1].c, a[2].c] = [a[1].c, a[2].c, a[0].c]; ok(!S.read(c).ok, 'a twisted corner'); ok(S.solve(c) === null, 'no answer for it');
  c = S.random(); a = st(c, [0, 1, 1]); [a[0].c, a[1].c] = [a[1].c, a[0].c]; ok(S.read(c).why === 'twist', 'a flipped edge');
  c = S.random(); a = st(c, [0, 1, 1]); a[0].c = a[1].c; ok(S.read(c).bad.some((p) => p.join() === '0,1,1'), 'two of one colour on a piece is pointed out');
}
console.log(`all passed. ${N} cubes: ${(sum / N).toFixed(1)} quarter turns on average, ${max} at most; tables ${boot} ms, slowest solve ${slow} ms`);
