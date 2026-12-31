/* Solves any real 3 x 3 cube, usually in 19-23 turns (Kociemba's two-phase method, written from scratch for this game).
   TC.solver.read(cube)  -> { ok, state } or { ok: false, why: 'pieces' | 'twist', bad: [positions] }
   TC.solver.solve(cube) -> quarter turns [{ a, l, q, face }], or null if it isn't a real cube
   TC.solver.warm()      -> builds the lookup tables in small bites (about a second in all) while the kids are colouring.
   Phase 1 gets every piece the right way up and the middle edges into the middle; phase 2 finishes with half turns of the
   sides. All the move tables are read off TC.Cube itself, so the solver and the picture can't disagree. */
(function (root) {
  'use strict';
  const TC = root.TC;
  const FACES = [['U', 'y', 1], ['R', 'x', 1], ['F', 'z', 1], ['D', 'y', -1], ['L', 'x', -1], ['B', 'z', -1]];
  const quarter = (f) => ({ a: FACES[f][1], l: FACES[f][2], q: FACES[f][2] > 0 ? -1 : 1 }); // clockwise, seen from outside
  const CP = [[1, 1, 1], [-1, 1, 1], [-1, 1, -1], [1, 1, -1], [1, -1, 1], [-1, -1, 1], [-1, -1, -1], [1, -1, -1]];
  const EP = [[1, 1, 0], [0, 1, 1], [-1, 1, 0], [0, 1, -1], [1, -1, 0], [0, -1, 1], [-1, -1, 0], [0, -1, -1], [1, 0, 1], [-1, 0, 1], [-1, 0, -1], [1, 0, -1]];
  // the order a piece's colours are read in: top/bottom first, then clockwise
  const cAxes = (p) => (p[0] * p[1] * p[2] > 0 ? [1, 0, 2] : [1, 2, 0]);
  const eAxes = (p) => (p[1] ? [1, p[0] ? 0 : 2] : [2, 0]);
  const colour = (p, a) => a * 2 + (p[a] < 0 ? 1 : 0);
  const CC = CP.map((p) => cAxes(p).map((a) => colour(p, a))), EC = EP.map((p) => eAxes(p).map((a) => colour(p, a)));

  function read(cube) {
    const at = new Map(cube.pieces.map((k) => [k.p.join(), k]));
    const s = { cp: [], co: [], ep: [], eo: [] }, bad = [];
    const one = (P, axes, C, perm, ori) => {
      const where = {};
      P.forEach((p, i) => {
        const k = at.get(p.join()), got = axes(p).map((a) => k.st.find((t) => t.n[a]).c), n = got.length;
        let j = -1, o = 0;
        for (let q = 0; q < n && j < 0; q++) { j = C.findIndex((c) => c.every((v, m) => v === got[(m + q) % n])); o = q; }
        perm.push(j); ori.push(o);
        if (j < 0) bad.push(p); else (where[j] = where[j] || []).push(p);
      });
      for (const l of Object.values(where)) if (l.length > 1) bad.push(...l);
    };
    one(CP, cAxes, CC, s.cp, s.co);
    one(EP, eAxes, EC, s.ep, s.eo);
    if (bad.length) return { ok: false, why: 'pieces', bad };
    const sum = (a) => a.reduce((x, y) => x + y, 0), odd = (a) => { let n = 0; a.forEach((v, i) => { for (let j = 0; j < i; j++) if (a[j] > v) n++; }); return n % 2; };
    if (sum(s.co) % 3 || sum(s.eo) % 2 || odd(s.cp) !== odd(s.ep)) return { ok: false, why: 'twist', bad: [] };
    return { ok: true, state: s };
  }
  const mul = (s, m) => ({ cp: m.cp.map((j) => s.cp[j]), co: m.cp.map((j, i) => (s.co[j] + m.co[i]) % 3), ep: m.ep.map((j) => s.ep[j]), eo: m.ep.map((j, i) => (s.eo[j] + m.eo[i]) % 2) });

  // numbers for parts of the cube
  const rank = (a, n, off = 0) => { let r = 0; for (let i = 0; i < n; i++) { let c = 0; for (let j = i + 1; j < n; j++) if (a[off + j] < a[off + i]) c++; r = r * (n - i) + c; } return r; };
  const unrank = (r, n) => { const d = []; for (let i = n - 1; i >= 0; i--) { d[i] = r % (n - i); r = (r - d[i]) / (n - i); } const left = Array.from({ length: n }, (_, i) => i); return d.map((k) => left.splice(k, 1)[0]); };
  const SETS = [], SET_ID = new Int16Array(4096).fill(-1);
  for (let b = 0; b < 4096; b++) { let c = 0; for (let i = 0; i < 12; i++) c += (b >> i) & 1; if (c === 4) { SET_ID[b] = SETS.length; SETS.push(b); } }
  const twist = (s) => { let r = 0; for (let i = 0; i < 7; i++) r = r * 3 + s.co[i]; return r; };
  const flip = (s) => { let r = 0; for (let i = 0; i < 11; i++) r = r * 2 + s.eo[i]; return r; };
  const slice = (s) => { let b = 0; for (let i = 0; i < 12; i++) if (s.ep[i] > 7) b |= 1 << i; return SET_ID[b]; };
  const HOME = 0xf00;

  // moves 0..17: face * 3 + (quarter, half, three quarters)
  const M = [];
  for (let f = 0; f < 6; f++) for (let n = 1; n < 4; n++) { const c = new TC.Cube(); for (let i = 0; i < n; i++) c.turn(quarter(f)); M.push(read(c).state); }
  const P2 = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16]; // U and D any way, the others only half turns

  const T = {};
  const bites = [
    () => { T.tw = table(2187, M, (v) => { const co = []; let t = 0; for (let i = 6; i >= 0; i--) { co[i] = v % 3; t += co[i]; v = (v - co[i]) / 3; } co[7] = (3 - (t % 3)) % 3; return { co }; }, (s, m) => twist({ co: m.cp.map((j, i) => (s.co[j] + m.co[i]) % 3) })); },
    () => { T.fl = table(2048, M, (v) => { const eo = []; let t = 0; for (let i = 10; i >= 0; i--) { eo[i] = v & 1; t += eo[i]; v >>= 1; } eo[11] = t & 1; return { eo }; }, (s, m) => flip({ eo: m.ep.map((j, i) => (s.eo[j] + m.eo[i]) % 2) })); },
    () => { T.sl = table(495, M, (v) => ({ ep: Array.from({ length: 12 }, (_, i) => ((SETS[v] >> i) & 1 ? 8 : 0)) }), (s, m) => slice({ ep: m.ep.map((j) => s.ep[j]) })); },
    () => { T.cp = table(40320, P2.map((i) => M[i]), (v) => unrank(v, 8), (s, m) => rank(m.cp.map((j) => s[j]), 8)); },
    () => { T.ep = table(40320, P2.map((i) => M[i]), (v) => unrank(v, 8), (s, m) => { const o = []; for (let i = 0; i < 8; i++) o.push(s[m.ep[i]]); return rank(o, 8); }); },
    () => { T.sp = table(24, P2.map((i) => M[i]), (v) => unrank(v, 4), (s, m) => { const o = []; for (let i = 8; i < 12; i++) o.push(s[m.ep[i] - 8]); return rank(o, 4); }); },
    () => { T.d1 = depths(T.tw, T.sl, 495, 18, SET_ID[HOME]); },
    () => { T.d2 = depths(T.fl, T.sl, 495, 18, SET_ID[HOME]); },
    () => { T.d3 = depths(T.cp, T.sp, 24, 10, 0); },
    () => { T.d4 = depths(T.ep, T.sp, 24, 10, 0); T.ready = true; },
  ];
  function table(n, moves, make, next) {
    const k = moves.length, t = new Uint16Array(n * k);
    for (let v = 0; v < n; v++) { const s = make(v); for (let m = 0; m < k; m++) t[v * k + m] = next(s, moves[m]); }
    return t;
  }
  function depths(A, B, nb, k, goal) { // how far every pair (a, b) is from home, by spreading out from home
    const na = A.length / k, d = new Int8Array(na * nb).fill(-1), q = new Int32Array(na * nb);
    let end = 1;
    q[0] = goal; d[goal] = 0;
    for (let i = 0; i < end; i++) {
      const v = q[i], a = Math.floor(v / nb), b = v - a * nb;
      for (let m = 0; m < k; m++) { const w = A[a * k + m] * nb + B[b * k + m]; if (d[w] < 0) { d[w] = d[v] + 1; q[end++] = w; } }
    }
    return d;
  }
  let done = 0, warming = false;
  const bite = () => { if (done < bites.length) bites[done++](); return done < bites.length; };
  function warm() { if (warming) return; warming = true; const go = () => { if (bite()) setTimeout(go, 30); }; setTimeout(go, 30); }

  // never the same side twice running, and opposite sides in one order only
  const skip = (f, last) => f === last || f + 3 === last;

  function solve(cube, { target = 21, ms = 700 } = {}) {
    const r = read(cube);
    if (!r.ok) return null;
    while (bite());
    const s0 = r.state, start = Date.now(), one = [], two = [];
    let best = null, nodes = 0, stop = false;

    function phase2(cp, ep, sp, left, last) {
      if (!cp && !ep && !sp) return true;
      if (Math.max(T.d3[cp * 24 + sp], T.d4[ep * 24 + sp]) > left) return false;
      for (let i = 0; i < 10; i++) {
        const f = Math.floor(P2[i] / 3);
        if (skip(f, last)) continue;
        two.push(P2[i]);
        if (phase2(T.cp[cp * 10 + i], T.ep[ep * 10 + i], T.sp[sp * 10 + i], left - 1, f)) return true;
        two.pop();
      }
      return false;
    }
    function reached() {
      let s = s0;
      for (const m of one) s = mul(s, M[m]);
      const cp = rank(s.cp, 8), ep = rank(s.ep, 8), sp = rank(s.ep.slice(8).map((v) => v - 8), 4);
      const max = Math.min(10, best ? best.length - 1 - one.length : 18 - Math.min(8, one.length));
      const last = one.length ? Math.floor(one[one.length - 1] / 3) : -9;
      for (let d = Math.max(T.d3[cp * 24 + sp], T.d4[ep * 24 + sp]); d <= max; d++) {
        two.length = 0;
        if (phase2(cp, ep, sp, d, last)) { best = one.concat(two); if (best.length <= target && one.length > 6) stop = true; return; }
      }
    }
    function phase1(tw, fl, sl, left, last) {
      if (stop || (best && (++nodes & 1023) === 0 && Date.now() - start > ms && (stop = true))) return;
      if (!left) { if (!tw && !fl && sl === SET_ID[HOME]) reached(); return; }
      for (let m = 0; m < 18 && !stop; m++) {
        const f = Math.floor(m / 3);
        if (skip(f, last)) continue;
        const a = T.tw[tw * 18 + m], b = T.fl[fl * 18 + m], c = T.sl[sl * 18 + m];
        if (Math.max(T.d1[a * 495 + c], T.d2[b * 495 + c]) > left - 1) continue;
        one.push(m);
        phase1(a, b, c, left - 1, f);
        one.pop();
      }
    }
    for (let d = 0; d < 21 && !stop && !(best && d >= best.length); d++) phase1(twist(s0), flip(s0), slice(s0), d, -9);
    if (!best) return null;
    return best.flatMap((m) => { // one quarter turn at a time: easier to follow than half turns
      const f = Math.floor(m / 3), t = quarter(f), n = m % 3, face = FACES[f][0];
      return n === 2 ? [{ ...t, q: -t.q, face }] : Array.from({ length: n + 1 }, () => ({ ...t, face }));
    });
  }

  function random(r = Math.random) { // any mix of the six sides
    const c = new TC.Cube();
    for (let i = 0; i < 40; i++) c.turn(quarter(Math.floor(r() * 6)));
    c.path = [];
    return c;
  }
  TC.solver = { read, solve, warm, random, quarter };
  if (typeof module !== 'undefined') module.exports = TC.solver;
})(typeof window !== 'undefined' ? window : globalThis);
