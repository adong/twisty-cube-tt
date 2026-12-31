/* Plays every mode with real key and pointer events. In the page: await playTest()   (playTest({ mirror: true }) must fail) */
window.playTest = async function ({ mirror = false } = {}) {
  localStorage.setItem('claudeGames.muted', '1');
  const g = window.game, log = [], ok = (c, m) => { if (!c) throw new Error('FAIL ' + m); log.push(m); };
  const ev = (t, c) => window.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true, cancelable: true }));
  const key = (c) => { ev('keydown', c); ev('keyup', c); };
  const SETS = [{ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', hold: 'Space' }, { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', hold: 'Enter' }];
  const flip = { left: 'right', right: 'left', up: 'down', down: 'up' };
  const until = (f, m, max = 200) => { for (let t = 0; t < max; t += 0.1) { if (f()) return; g.step(0.1); } throw new Error('TIMEOUT ' + m); };
  const best = ['best', 'level', 'who', 'who2'].map((k) => [k, localStorage.getItem('twistyCube.' + k)]);
  // one right turn for player n: walk the yellow square there (hold + direction), then turn
  function solveStep(n, set) {
    const t = g.info().next[n], dir = TC.dirOf(t), K = SETS[set], ax = t.a, steps = t.l - g.info().cur[n][ax];
    ev('keydown', K.hold);
    for (let i = 0; i < Math.abs(steps); i++) key(K[ax === 'x' ? (steps > 0 ? 'right' : 'left') : (steps > 0 ? 'up' : 'down')]);
    ev('keyup', K.hold);
    if (g.info().cur[n][ax] !== t.l) throw new Error('FAIL the yellow square went the wrong way');
    key(K[mirror ? flip[dir] : dir]);
    g.step(0.3);
  }
  const solve = (n, set) => { let c = 0; while (!g.info().over) { if (c++ > 40) throw new Error('FAIL not solved after 40 turns'); solveStep(n, set); } return c; };
  try {
    g.step(0.1); g.home();
    // solo, with WASD then arrows then the brother's tips
    key('Digit1'); ok(g.info().screen === 'one', '1 opens one player');
    document.getElementById('goSolo').click();
    for (let r = 0; r < 3; r++) {
      until(() => g.info().screen === 'play', 'mixing');
      const i = g.info();
      ok(i.round === r && i.t < 0.2, `cube ${r + 1} starts at 0:00`);
      ok(i.mixer !== i.who, 'the mixer is not the player');
      if (r < 2) solve(0, r); else {
        let c = 0;
        while (!g.info().over) { if (c++ > 20) throw new Error('FAIL the tips do not finish'); key('KeyT'); const b = document.querySelector('#pad0 .tip'); if (!b) throw new Error('FAIL no tip shown'); key(SETS[0][mirror ? flip[b.dataset.dir] : b.dataset.dir]); g.step(0.3); }
      }
      until(() => g.info().screen !== 'play', 'next cube');
    }
    ok(g.info().screen === 'win' && g.G.times.length === 3, 'solo: 3 cubes, 3 times');
    // CPU: win, then lose by doing nothing; the mixer is never the CPU you race
    for (const [btn, win] of [['goEasy', true], ['goNormal', true], ['goNormal', false], ['goEasy', false]]) {
      g.home(); key('Digit1'); document.getElementById(btn).click();
      until(() => g.info().screen === 'play', 'mixing');
      const i = g.info();
      ok(i.mixer !== i.foe && i.mixer !== i.who && i.foe !== i.who, `${btn}: ${i.mixer} mixed, ${i.foe} races`);
      const same = JSON.stringify(g.sides[0].v.cube.pieces) === JSON.stringify(g.sides[1].v.cube.pieces);
      ok(same, 'both cubes start the same');
      if (win) solve(0, 0);
      until(() => g.info().screen === 'win', 'the race ends', 600);
      ok(g.info().wins[win ? 0 : 1] === 1, `${btn}: ${win ? 'I can win' : 'the CPU can finish'} (${g.info().t.toFixed(0)}s)`);
    }
    // two players: only your own keys move your cube, and each side can win
    for (const n of [0, 1]) {
      g.home(); key('Digit2'); key('Enter');
      until(() => g.info().screen === 'play', 'mixing');
      const other = JSON.stringify(g.sides[1 - n].v.cube.pieces);
      solve(n, n);
      ok(JSON.stringify(g.sides[1 - n].v.cube.pieces) === other, `player ${n + 1}'s keys leave the other cube alone`);
      until(() => g.info().screen === 'win', 'win');
      ok(g.info().wins[n] === 1, `player ${n + 1} wins`);
    }
    // swipes: what you drag is what moves
    g.home(); key('Digit1'); document.getElementById('goSolo').click(); until(() => g.info().screen === 'play', 'mixing');
    const v = g.sides[0].v, b = v.box(), slot = v.slot;
    let hit = null;
    for (let y = 0.3; y < 0.75 && !hit; y += 0.02) for (let x = 0.2; x < 0.7 && !hit; x += 0.02) { const p = v.pick(b.x + b.s * x, b.y + b.s * y); if (p && p.side === 'front' && p.x === 0 && p.y === 0) hit = [b.x + b.s * x, b.y + b.s * y]; }
    const pe = (t, x, y) => slot.dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x, clientY: y, bubbles: true, cancelable: true }));
    const turn = []; const o = v.turn; v.turn = function (t, s) { turn.push(t); return o.call(this, t, s); };
    for (const [dx, dy] of [[90, 0], [0, -90]]) { pe('pointerdown', ...hit); pe('pointermove', hit[0] + dx, hit[1] + dy); pe('pointerup', hit[0] + dx, hit[1] + dy); g.step(0.4); }
    delete v.turn;
    ok(turn.length === 2 && TC.dirOf(turn[0]) === 'right' && TC.dirOf(turn[1]) === 'up' && turn[0].l === 0, 'swipes turn the right row and column');
    // the picture and the rules agree
    ok(v.cube.pieces.every((k, i) => k.p.every((c, j) => Math.abs(v.meshes[i].position.toArray()[j] - c) < 1e-6)), 'the picture matches the rules');
    // pause stops the clock
    key('KeyP'); const t0 = g.info().t; g.step(2); ok(g.info().t === t0, 'pause stops the clock'); key('KeyP'); g.step(1); ok(g.info().t > t0, 'and it goes on again');
    g.home();
    return { pass: true, checks: log.length, log: log.filter((l) => /mixed|can|wins|3 times/.test(l)) };
  } catch (e) { return { pass: false, error: e.message, after: log.slice(-3) }; } finally {
    best.forEach(([k, v]) => (v === null ? localStorage.removeItem('twistyCube.' + k) : localStorage.setItem('twistyCube.' + k, v)));
    g.live();
  }
};
