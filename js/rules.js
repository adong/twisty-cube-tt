/* The cube's rules, with no graphics, so node can check them (tools/check.js). Exposes TC.
   A turn is { a: 'x' | 'y', l: -1 | 0 | 1, q: 1 | -1 }: axis, layer, quarter turn (right-hand rule).
   (The solver for a real cube also turns 'z', the front and back.)
   Players turn columns (x) and rows (y) only; that still reaches every mix, since turning all three = turning the cube.
   `path` is every turn since solved, with cancelling turns removed. Undoing its last turn always leads home, so the
   brother's tip and the CPU can never get lost. */
(function (root) {
  'use strict';
  const AX = { x: 0, y: 1, z: 2 };
  const KEYS = { up: { a: 'x', q: -1 }, down: { a: 'x', q: 1 }, left: { a: 'y', q: -1 }, right: { a: 'y', q: 1 } };

  const rot = (v, a, q) => (a === 'x' ? [v[0], -q * v[2] || 0, q * v[1] || 0] : a === 'z' ? [-q * v[1] || 0, q * v[0] || 0, v[2]] : [q * v[2] || 0, v[1], -q * v[0] || 0]);

  class Cube {
    constructor() {
      this.pieces = [];
      this.path = [];
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
        const p = [x, y, z], st = [];
        p.forEach((v, i) => { if (v) { const n = [0, 0, 0]; n[i] = v; st.push({ n, c: i * 2 + (v < 0 ? 1 : 0) }); } });
        this.pieces.push({ p, st });
      }
    }
    turn(t) {
      for (const k of this.pieces) if (k.p[AX[t.a]] === t.l) {
        k.p = rot(k.p, t.a, t.q);
        for (const s of k.st) s.n = rot(s.n, t.a, t.q);
      }
      this.remember(t);
      return this;
    }
    remember(t) {
      const P = this.path;
      for (let i = P.length - 1; i >= 0 && P[i].a === t.a; i--) if (P[i].l === t.l) {
        const q = (((P[i].q + t.q) % 4) + 4) % 4;
        if (q) P[i] = { a: t.a, l: t.l, q: q === 3 ? -1 : q }; else P.splice(i, 1);
        return;
      }
      P.push({ a: t.a, l: t.l, q: t.q });
    }
    solved() { // every side is one colour, whichever way round the cube is held
      const side = {};
      for (const k of this.pieces) for (const s of k.st) {
        const n = s.n.join();
        if (side[n] === undefined) side[n] = s.c; else if (side[n] !== s.c) return false;
      }
      return true;
    }
    next() { // the turn that brings the cube one step nearer to solved
      const t = this.path[this.path.length - 1];
      return t ? { a: t.a, l: t.l, q: t.q > 0 ? -1 : 1 } : null;
    }
  }

  const layer = (r) => Math.floor(r() * 3) - 1;
  function mix(n, r = Math.random) { // rows and columns take turns, so no turn cancels the one before
    const out = [];
    let a = r() < 0.5 ? 'x' : 'y';
    for (let i = 0; i < n; i++, a = a === 'x' ? 'y' : 'x') out.push({ a, l: layer(r), q: r() < 0.5 ? 1 : -1 });
    return out;
  }
  const move = (dir, cur) => ({ a: KEYS[dir].a, l: KEYS[dir].a === 'x' ? cur.x : cur.y, q: KEYS[dir].q });
  const dirOf = (t) => Object.keys(KEYS).find((d) => KEYS[d].a === t.a && KEYS[d].q === t.q);

  // How the CPU plays. `level` goes up when you beat NORMAL and down when it beats you.
  const SOLO = [{ id: 'EASY', n: 2 }, { id: 'MEDIUM', n: 4 }, { id: 'HARD', n: 7 }];
  const cpu = (hard, level) => (hard
    ? { n: Math.min(8, 5 + Math.floor(level / 2)), gap: Math.max(1.1, 6 * Math.pow(0.87, level)), slip: Math.max(0, 0.18 - level * 0.03) }
    : { n: 3, gap: 9, slip: 0.35 });

  root.TC = { Cube, mix, move, dirOf, SOLO, cpu };
  if (typeof module !== 'undefined') module.exports = root.TC;
})(typeof window !== 'undefined' ? window : globalThis);
