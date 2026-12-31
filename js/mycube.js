/* SOLVE MY CUBE: colour a real cube (3 sides, flip, the other 3), then follow the arrows. Needs game.js (TC.app) and solver.js. */
(function () {
  'use strict';
  const { $, G, S, P, show, home, toast, el, name, view } = TC.app;
  // colour numbers are the game's own (js/rules.js): 0 red, 1 orange, 2 white, 3 yellow, 4 green, 5 blue
  const NAMES = ['Red', 'Orange', 'White', 'Yellow', 'Green', 'Blue'], ORDER = [2, 3, 0, 1, 4, 5];
  const SIDE = { R: 0, L: 1, U: 2, D: 3, F: 4, B: 5 };
  const LOOK = { U: { x: 0.4, y: 0 }, D: { x: -1.25, y: 0 }, R: { x: 0, y: -0.4 }, L: { x: 0, y: 1.6 }, F: { x: 0, y: 0.15 }, B: { x: 0, y: Math.PI } }; // swing the side to turn round to the front
  let cube = null, pick = 2, turns = null, at = 0, drag = null, nudged = false;

  const stickers = () => cube.pieces.flatMap((k) => k.st.map((s) => ({ s, k })));
  const centre = (k) => k.st.length === 1;
  const left = (c) => 9 - stickers().filter((o) => o.s.c === c).length;
  const blanks = (list = stickers()) => list.filter((o) => o.s.c < 0).length;
  const showing = () => stickers().filter((o) => (o.s.n[0] + o.s.n[1] + o.s.n[2] > 0) !== view.flipped); // the 3 sides you can see

  function clean() {
    cube = new TC.Cube();
    stickers().forEach((o) => { if (!centre(o.k)) o.s.c = -1; });
    load();
  }
  function load() { view.reset(cube); view.flash = null; view.sideTip = null; view.flipped = false; nudged = false; }

  const palette = ORDER.map((c, i) => {
    const b = el('button', 'paint');
    b.style.setProperty('--c', TC.stage.colors[c]);
    b.setAttribute('aria-label', NAMES[c]);
    b.title = NAMES[c];
    b.onclick = () => { pick = c; S.click(); draw(); };
    $('palette').append(b);
    return { b, c, i };
  });

  function open() {
    S.click();
    TC.solver.warm();
    G.mode = 'solver';
    if (!cube || G.solvedMine) { G.solvedMine = false; clean(); }
    edit();
    show('solver');
  }
  function edit() { // back to colouring, with the colours as they were
    if (turns) { cube = turns.before; load(); }
    turns = null;
    view.look = { x: 0, y: 0 };
    draw();
  }
  function draw() {
    const steps = !!turns, ready = !steps && !blanks();
    $('paintBar').classList.toggle('gone', steps);
    $('stepBar').classList.toggle('gone', !steps);
    if (steps) {
      const t = turns.list[at];
      $('myHead').textContent = `TURN THE ${NAMES[SIDE[t.face]].toUpperCase()} SIDE`;
      $('mySub').textContent = 'Hold your cube: white on top, green in front';
      $('myCount').textContent = `${at + 1}/${turns.list.length}`;
      $('myBack').disabled = at === 0;
      view.sideTip = t;
      view.look = LOOK[t.face] || { x: 0, y: 0 };
      return;
    }
    $('myHead').textContent = 'COLOUR YOUR CUBE!';
    $('mySub').textContent = view.flipped ? 'Now turn it over: yellow on top, orange in front' : 'White on top, green in front';
    palette.forEach(({ b, c }) => { const n = left(c); b.textContent = n; b.classList.toggle('on', c === pick); b.classList.toggle('full', !n); });
    $('mySolve').classList.toggle('ready', ready);
    $('myFlip').classList.toggle('now', !ready && !blanks(showing()));
  }
  function paint(o) {
    if (centre(o.k)) { S.click(); toast('THE MIDDLE ONES STAY!', 'small'); return; }
    view.flash = null;
    if (o.s.c === pick) o.s.c = -1; // tap again to rub it out
    else {
      if (!left(pick)) { toast(`ALL 9 ${NAMES[pick].toUpperCase()} ONES ARE USED!`, 'small'); return; }
      o.s.c = pick;
    }
    S.land();
    view.repaint();
    if (!blanks()) { toast('ALL COLOURED!', 'go'); S.coin(4); } else if (!nudged && !view.flipped && !blanks(showing())) { nudged = true; toast('NOW FLIP IT!', 'go'); S.coin(2); }
    draw();
  }
  function flip() { view.flipped = !view.flipped; S.swipe(); draw(); }
  function random() { S.powerup(); cube = TC.solver.random(); load(); draw(); }

  function solve() {
    if (blanks()) { S.bump(); toast('COLOUR ALL 6 SIDES FIRST!', 'small'); if (!blanks(showing())) flip(); return; }
    const r = TC.solver.read(cube);
    if (!r.ok) {
      S.bump();
      view.flash = r.bad.map((p) => p.join());
      if (r.bad.length) { const seen = (sign) => r.bad.some((p) => p.some((v) => v === sign)); view.flipped = view.flipped ? seen(-1) : !seen(1); }
      toast(r.why === 'pieces' ? 'CHECK THE WIGGLY PIECES!' : 'SOMETHING IS MIXED UP. CHECK THE COLOURS!', 'small');
      draw();
      return;
    }
    const list = TC.solver.solve(cube);
    if (!list.length) { toast('YOUR CUBE IS ALREADY SOLVED!', 'go'); P.confetti(); return; }
    const before = new TC.Cube();
    before.pieces = cube.pieces.map((k) => ({ p: k.p.slice(), st: k.st.map((s) => ({ n: s.n.slice(), c: s.c })) }));
    turns = { list, before };
    at = 0;
    view.flipped = false;
    S.powerup();
    draw();
  }
  function next() {
    if (!turns || view.busy) return;
    const t = turns.list[at];
    view.sideTip = null;
    view.turn(t, 0.45);
    S.swipe();
    view.onTurned = () => {
      view.onTurned = null;
      S.land();
      if (++at < turns.list.length) draw(); else done();
    };
  }
  function back() {
    if (!turns || view.busy || !at) return;
    at--;
    const t = turns.list[at];
    view.sideTip = null;
    view.look = LOOK[t.face] || { x: 0, y: 0 };
    view.turn({ ...t, q: -t.q }, 0.3);
    S.swipe();
    view.onTurned = () => { view.onTurned = null; draw(); };
  }
  function done() {
    const n = turns.list.length;
    turns = null;
    G.solvedMine = true;
    show('win');
    P.show($('winBody'), G.who, 'win');
    $('winBody').classList.add('jump');
    $('winTitle').textContent = `${name(G.who)} FIXED IT!`;
    $('winInfo').textContent = '';
    const d = el('div', 'total');
    d.textContent = `${n} TURNS`;
    $('winInfo').append(d);
    P.confetti();
    S.powerup();
  }

  // tap a sticker to colour it; drag to look around
  const slot = $('mySlot');
  slot.addEventListener('pointerdown', (e) => { e.preventDefault(); try { slot.setPointerCapture(e.pointerId); } catch (x) { /* made-up test pointers */ } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, look: view.look }; });
  slot.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const x = e.clientX - drag.x, y = e.clientY - drag.y, s = view.box().s;
    if (!drag.far && Math.hypot(x, y) < 12) return;
    drag.far = true;
    view.look = { x: drag.look.x + (y / s) * 3, y: drag.look.y + (x / s) * 4 };
  });
  const up = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    if (d.far) { view.look = d.look; if (turns) draw(); return; }
    if (e.type !== 'pointerup' || turns) return;
    const o = view.face(e.clientX, e.clientY);
    if (o) paint(o);
  };
  slot.addEventListener('pointerup', up);
  slot.addEventListener('pointercancel', up);

  const tap = (id, f) => { $(id).onclick = (e) => { e.currentTarget.blur(); f(); }; };
  tap('goMy', open); tap('myFlip', flip); tap('mySolve', solve); tap('myNext', next); tap('myBack', back);
  tap('myClear', () => { S.click(); clean(); draw(); }); tap('myRandom', random); tap('myEdit', () => { S.click(); edit(); });

  function key(k, dir, go) {
    if (k === 'Escape') { home(); return; }
    if (turns) { if (go || dir === 'right') next(); else if (dir === 'left') back(); return; }
    const n = /^Digit([1-6])$/.exec(k);
    if (n) palette[n[1] - 1].b.click();
    else if (k === 'Space') flip(); else if (k === 'Enter') solve();
  }
  TC.my = { open, key, info: () => ({ turns: turns && turns.list, at, blanks: cube ? blanks() : null, cube }), stickers };
})();
