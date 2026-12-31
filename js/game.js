/* The game: start -> (1 player: solo or CPU | 2 players: who) -> a random CPU mixes the cube -> play -> win. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const P = TC.people, S = Kit.sound, name = P.name;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('twistyCube.' + k)); localStorage.setItem('twistyCube.' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } return null; };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const KEYSETS = [
    { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' },
    { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' },
  ];
  const HOLD = [['Space', 'KeyF'], ['Enter', 'ShiftRight']];   // hold: move the yellow square
  const PEEK = [['KeyQ', 'KeyE'], ['KeyK', 'KeyL']];         // hold: look at the other sides

  const views = { title: new TC.View($('titleSlot')), mix: new TC.View($('mixSlot')), a: new TC.View($('slot0')), b: new TC.View($('slot1')), win: new TC.View($('winSlot')), my: new TC.View($('mySlot')) };
  TC.mix(4, () => 0.3).forEach((t) => views.title.cube.turn(t));
  views.title.reset(views.title.cube);
  views.title.spin = 0.7;
  views.win.spin = 0.9;

  const G = { screen: 'title', time: 0, t: 0, who: store('who') || 'teddy', who2: store('who2') || 'tommy', choice: 0, mixPick: 0, paused: false, wins: [0, 0] };
  if (!P.ids.includes(G.who)) G.who = 'teddy';
  if (!P.ids.includes(G.who2) || G.who2 === G.who) G.who2 = P.ids.find((i) => i !== G.who);
  const held = new Set();

  // ---------- screens ----------
  function show(s) {
    G.screen = s;
    for (const id of ['title', 'one', 'two', 'mixing', 'play', 'win', 'solver']) $(id).classList.toggle('gone', id !== s);
    $('pauseBtn').classList.toggle('gone', s !== 'play');
    if (s !== 'play') $('tint').classList.add('gone');
    held.clear();
  }
  function toast(text, cls = '') {
    const d = el('div', 'toast ' + cls);
    d.textContent = text;
    $('toasts').append(d);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => d.remove(), 2600);
  }
  function home() {
    setPause(false);
    P.clear();
    $('buddy').classList.remove('in');
    show('title');
    S.music('title');
    pickWho(G.who);
  }
  function pickWho(id) {
    G.who = id;
    if (G.who2 === id) G.who2 = P.ids.find((i) => i !== id);
    store('who', id);
    [...$('cards').children].forEach((c) => c.classList.toggle('on', c.dataset.id === id));
  }
  P.ids.forEach((id) => {
    const b = el('button', 'card', `<img alt="" draggable="false" src="${P.faces[id]}"><span>${name(id)}</span>`);
    b.dataset.id = id;
    b.setAttribute('aria-label', name(id));
    b.onclick = () => { S.click(); pickWho(id); };
    $('cards').append(b);
  });

  // one player: 0 solo, 1 CPU easy, 2 CPU normal
  const choices = [$('goSolo'), $('goEasy'), $('goNormal')];
  const focusOne = (i) => { G.choice = (i + 3) % 3; choices.forEach((c, k) => c.classList.toggle('on', k === G.choice)); };
  function openOne() { S.click(); show('one'); P.show($('oneMe'), G.who); P.show($('oneCpu'), pick(P.ids.filter((i) => i !== G.who))); focusOne(G.choice); }
  const goOne = (i) => { focusOne(i); S.powerup(); G.wins = [0, 0]; if (i === 0) startSolo(); else startRace('cpu', i === 2); };
  choices.forEach((c, i) => { c.onclick = () => goOne(i); });

  function openTwo() { S.click(); show('two'); drawTwo(); }
  function drawTwo() {
    P.show($('p1Body'), G.who); P.show($('p2Body'), G.who2);
    $('p1Name').textContent = name(G.who); $('p2Name').textContent = name(G.who2);
    [...$('mixSize').children].forEach((b, i) => b.classList.toggle('on', i === G.mixPick));
  }
  function cycle(n, d) {
    const other = n ? G.who : G.who2, ids = P.ids.filter((i) => i !== other), now = n ? G.who2 : G.who;
    const id = ids[(ids.indexOf(now) + d + ids.length) % ids.length];
    if (n) { G.who2 = id; store('who2', id); } else pickWho(id);
    S.click(); drawTwo();
  }
  [['p1Prev', 0, -1], ['p1Next', 0, 1], ['p2Prev', 1, -1], ['p2Next', 1, 1]].forEach(([id, n, d]) => { $(id).onclick = () => cycle(n, d); });
  const setMix = (i) => { G.mixPick = (i + 3) % 3; S.click(); drawTwo(); };
  [...$('mixSize').children].forEach((b, i) => { b.onclick = () => setMix(i); });
  const goTwo = () => { S.powerup(); G.wins = [0, 0]; startRace('two'); };
  $('goTwo').onclick = goTwo;

  // ---------- starting a game ----------
  function startSolo() { G.mode = 'solo'; G.round = 0; G.times = []; mixUp(); }
  function startRace(mode, hard) {
    G.mode = mode;
    G.round = 0;
    if (mode === 'cpu') { G.hard = !!hard; G.cpu = TC.cpu(G.hard, store('level') || 0); G.foe = pick(P.ids.filter((i) => i !== G.who && i !== Kit.roster.buddyFor(G.who))); }
    else G.foe = G.who2;
    mixUp();
  }
  function mixUp() {
    const race = G.mode !== 'solo', busy = [G.who, race && G.foe];
    G.mixer = pick(P.ids.filter((i) => !busy.includes(i))); // never a player, never the CPU you race
    const n = G.mode === 'solo' ? TC.SOLO[G.round].n : G.mode === 'cpu' ? G.cpu.n : TC.SOLO[G.mixPick].n;
    G.turns = TC.mix(n);
    G.t = 0;
    P.clear();
    show('mixing');
    S.music('play');
    $('mixTitle').textContent = `${name(G.mixer)} IS MIXING IT!`;
    P.show($('mixBody'), G.mixer, 'mix');
    P.show($('mixMe'), G.who, 'wave');
    $('mixFoe').classList.toggle('gone', !race);
    if (race) P.show($('mixFoe'), G.foe, 'wave');
    views.mix.reset(new TC.Cube());
    G.left = G.turns.slice();
  }
  const copyCube = () => { const c = new TC.Cube(); G.turns.forEach((t) => c.turn(t)); return c; };

  const sides = [{ v: views.a, n: 0 }, { v: views.b, n: 1 }];
  function begin() {
    const race = G.mode !== 'solo';
    show('play');
    $('play').className = `screen ${G.mode}`;
    $('side1').classList.toggle('gone', !race);
    $('tint').classList.toggle('gone', !race);
    $('steps').classList.toggle('gone', race);
    G.t = 0; G.over = false; G.wait = 1.1 + Math.random(); G.tips = 0; G.greet = 0;
    sides.forEach((s) => {
      s.on = s.n === 0 || race;
      s.cpu = s.n === 1 && G.mode === 'cpu';
      s.who = s.n ? G.foe : G.who;
      s.moveMode = false; s.turns = 0;
      if (!s.on) return;
      s.v.reset(copyCube());
      Object.assign(s.v, { cur: { x: 1, y: 1 }, showRing: !s.cpu, tip: null, look: { x: 0, y: 0 } });
      s.v.onTurned = () => turned(s);
      $('face' + s.n).src = P.faces[s.who];
      $('name' + s.n).textContent = s.cpu ? `${name(s.who)} · CPU` : name(s.who);
      $('pad' + s.n).classList.toggle('gone', s.cpu);
      lightKeys(s);
    });
    $('mixedFace').src = P.faces[G.mixer];
    if (!race) TC.SOLO.forEach((c, i) => { const d = $('steps').children[i]; d.className = `step ${i === G.round ? 'on' : i > G.round ? 'later' : ''}`; d.textContent = i < G.round ? `✅ ${c.id} ${clock(G.times[i])}` : i > G.round ? `🔒 ${c.id}` : c.id; });
    const duo = G.mode === 'two';
    $('callFace').classList.toggle('gone', duo);
    $('callFive').classList.toggle('gone', !duo);
    if (!duo) $('callFace').src = P.faces[Kit.roster.buddyFor(G.who)];
    $('callBtn').title = duo ? 'High five! (T)' : 'Call your brother (T)';
    S.board();
    toast('GO!', 'go');
    if (matchMedia('(pointer: coarse)').matches) toast('SWIPE THE CUBE TO TURN IT!', 'small');
  }

  // ---------- turning ----------
  function press(s, dir, moving) {
    if (G.screen !== 'play' || G.over || G.paused || s.cpu || !s.on) return;
    const c = s.v.cur;
    if (moving) {
      const d = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }[dir];
      s.v.cur = { x: Math.max(-1, Math.min(1, c.x + d[0])), y: Math.max(-1, Math.min(1, c.y + d[1])) };
      S.click();
    } else if (s.v.turn(TC.move(dir, c))) { S.swipe(); s.turns++; s.v.tip = null; lightKeys(s); }
  }
  function turned(s) {
    if (G.over || G.screen !== 'play') return;
    S.land();
    if (s.v.cube.solved()) solved(s);
  }
  function lightKeys(s, dir) { $('pad' + s.n).querySelectorAll('[data-dir]').forEach((b) => b.classList.toggle('tip', b.dataset.dir === dir)); }

  function solved(s) {
    G.over = true;
    s.v.queue.length = 0;
    sides.forEach((o) => { o.v.tip = null; o.v.showRing = false; lightKeys(o); });
    S.coin(6);
    G.after = 1.1;
    G.winner = s;
    if (G.mode === 'solo') {
      G.times[G.round] = G.t;
      toast(G.round < 2 ? `${TC.SOLO[G.round].id} DONE! ${clock(G.t)}` : 'ALL 3 DONE!', 'go');
    } else toast(`${name(s.who)} DID IT!`, 'go');
  }
  function finish() {
    if (G.mode === 'solo' && G.round < 2) { G.round++; mixUp(); return; }
    const s = G.winner, lost = s.cpu, solo = G.mode === 'solo';
    show('win');
    views.win.reset(new TC.Cube());
    P.show($('winBody'), s.who, 'win');
    $('winBody').classList.toggle('jump', !lost);
    $('winTitle').textContent = lost ? `${name(s.who)} WAS FASTER!` : solo ? `YOU DID IT, ${name(s.who)}!` : `${name(s.who)} WINS!`;
    const box = $('winInfo');
    box.textContent = '';
    const row = (t, cls = 'step') => { const d = el('div', cls); d.textContent = t; box.append(d); };
    if (solo) {
      const sum = G.times.reduce((a, b) => a + Math.floor(b), 0), best = store('best');
      TC.SOLO.forEach((c, i) => row(`${c.id} ${clock(G.times[i])}`));
      row(clock(sum), 'total');
      if (best === null || sum < best) { store('best', sum); row('NEW BEST TIME!', 'note'); } else row(`BEST ${clock(best)}`, 'note');
    } else {
      G.wins[s.n]++;
      row(clock(G.t), 'total');
      row(`${name(G.who)} ${G.wins[0]} : ${G.wins[1]} ${name(G.foe)}`);
      if (G.mode === 'cpu' && G.hard) {
        const l = store('level') || 0;
        store('level', Math.max(0, l + (lost ? -1 : 1)));
        if (!lost) row('THE CPU GETS HARDER!', 'note');
      }
      if (lost) row('SO CLOSE! TRY AGAIN!', 'note');
    }
    if (lost) S.music('over'); else { P.confetti(); S.powerup(); S.music('title'); }
  }
  const again = () => { S.click(); if (G.mode === 'solver') TC.my.open(); else if (G.mode === 'solo') startSolo(); else startRace(G.mode, G.hard); };

  // ---------- your brother ----------
  const TREATS = ['🍦', '💧', '🧃', '🍪', '🍉', '🍌'];
  function call() {
    if (G.screen !== 'play' || G.over || G.paused) return;
    const bid = Kit.roster.buddyFor(G.who), img = $('buddyImg'), box = $('buddy');
    if (G.mode === 'two') { toast('HIGH FIVE! 🙌', 'go'); S.punch(); P.confetti(); return; }
    const c = Kit.roster.get(bid);
    P.show(img, bid, 'win');
    box.style.setProperty('--k', c.buddyScale);
    $('treat').textContent = pick(TREATS);
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    G.greet = 2.6;
    G.tips++;
    S.coin(2);
    const s = sides[0];
    if (s.v.busy) { G.tipSoon = true; return; }
    tip();
  }
  function tip() {
    G.tipSoon = false;
    const s = sides[0], t = s.v.cube.next();
    if (!t) return;
    const dir = TC.dirOf(t);
    s.v.cur = { ...s.v.cur, [t.a]: t.l };
    s.v.tip = { t, dir };
    lightKeys(s, dir);
    toast(`${name(Kit.roster.buddyFor(G.who))} SAYS: TURN IT ${dir.toUpperCase()}!`, 'small');
  }

  // ---------- the CPU ----------
  function cpuPlay(dt) {
    const s = sides[1];
    if (!s.cpu || G.over || s.v.busy) return;
    if ((G.wait -= dt) > 0) return;
    G.wait = G.cpu.gap * (0.75 + Math.random() * 0.5);
    G.slipped = !G.slipped && Math.random() < G.cpu.slip; // never two mistakes in a row
    s.v.turn(G.slipped ? pick(TC.mix(2)) : s.v.cube.next(), 0.4);
    s.turns++;
  }

  // ---------- the clock ----------
  function setPause(on) {
    if (on && G.screen !== 'play') return;
    if (on !== G.paused && G.screen === 'play') S.music(on ? 'pause' : 'play');
    G.paused = on;
    $('pause').classList.toggle('gone', !on);
    held.clear();
  }
  function peek(s) {
    const back = PEEK[s.n].map((k) => held.has(k) || (G.mode === 'solo' || G.mode === 'cpu' ? held.has(PEEK[1 - s.n][PEEK[s.n].indexOf(k)]) : false));
    if (s.drag && s.drag.look) return;
    s.v.look = back[0] ? { x: 0, y: Math.PI } : back[1] ? { x: -1.1, y: 0 } : { x: 0, y: 0 };
  }
  function tick(dt) {
    P.update(dt);
    if (G.paused) return;
    G.time += dt;
    if (G.screen === 'mixing') {
      G.t += dt;
      if (G.t > 0.7 && !views.mix.busy) {
        const t = G.left.shift();
        if (t) { views.mix.turn(t, 0.34); S.swipe(); } else if ((G.rest = (G.rest || 0) + dt) > 0.5) { G.rest = 0; begin(); }
      }
    } else if (G.screen === 'play') {
      if (!G.over) G.t += dt;
      cpuPlay(dt);
      sides.forEach((s) => { if (s.on && !s.cpu) peek(s); });
      if (G.tipSoon && !sides[0].v.busy && !G.over) tip();
      const c = clock(G.t);
      if ($('timer').textContent !== c) $('timer').textContent = c;
      if (G.over && (G.after -= dt) <= 0) finish();
    }
    if (G.greet > 0 && ((G.greet -= dt) <= 0 || G.screen !== 'play')) { G.greet = 0; $('buddy').classList.remove('in'); }
    onScreen().forEach((v) => v.update(dt, G.time));
  }
  const onScreen = () => ({ title: [views.title], mixing: [views.mix], play: sides.filter((s) => s.on).map((s) => s.v), win: [views.win], solver: [views.my] }[G.screen] || []);

  // ---------- keys ----------
  const wake = () => { S.init(); if (!G.woke) { G.woke = true; S.music(G.screen === 'play' ? 'play' : 'title'); } };
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.code;
    const mine = KEYSETS.some((m) => m[k]) || ['Space', 'Enter'].includes(k);
    if (mine) e.preventDefault();
    if (e.repeat) return;
    wake();
    held.add(k);
    if (k === 'KeyM') { S.toggleMute(); return; }
    if (G.screen === 'play' && (k === 'KeyP' || k === 'Escape')) { setPause(!G.paused); return; }
    if (G.paused) { if (k === 'Enter' || k === 'Space') setPause(false); return; }
    const dir = KEYSETS[0][k] || KEYSETS[1][k], go = k === 'Enter' || k === 'Space', dx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0, dy = dir === 'down' ? 1 : dir === 'up' ? -1 : 0;
    switch (G.screen) {
      case 'title':
        if (dx) { S.click(); pickWho(P.ids[(P.ids.indexOf(G.who) + dx + P.ids.length) % P.ids.length]); }
        if (go || k === 'Digit1') openOne();
        if (k === 'Digit2') openTwo();
        if (k === 'Digit3') TC.my.open();
        break;
      case 'one':
        if (dx) { S.click(); focusOne(G.choice + dx); }
        if (go) goOne(G.choice);
        if (k === 'Escape') home();
        break;
      case 'two':
        if (dx) cycle(KEYSETS[0][k] ? 0 : 1, dx);
        if (dy) setMix(G.mixPick + dy);
        if (go) goTwo();
        if (k === 'Escape') home();
        break;
      case 'solver':
        TC.my.key(k, dir, go);
        break;
      case 'mixing':
        if (k === 'Escape') home();
        break;
      case 'play':
        if (k === 'KeyT') call();
        if (dir) {
          const set = KEYSETS[0][k] ? 0 : 1, one = G.mode !== 'two', s = sides[one ? 0 : set];
          const hold = one ? [...HOLD[0], ...HOLD[1]] : HOLD[set];
          press(s, dir, s.moveMode || hold.some((h) => held.has(h)));
          const b = $('pad' + s.n).querySelector(`[data-dir=${dir}]`);
          b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 160);
        }
        break;
      case 'win':
        if (go) again();
        if (k === 'Escape') home();
        break;
    }
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => { held.clear(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { setPause(true); S.suspend(); } else if (G.woke) S.resume(); });
  addEventListener('pointerdown', wake, true);

  // ---------- fingers and the mouse ----------
  sides.forEach((s) => {
    const slot = s.v.slot, pad = $('pad' + s.n);
    pad.querySelectorAll('[data-dir]').forEach((b) => { b.onclick = (e) => { e.currentTarget.blur(); press(s, b.dataset.dir, s.moveMode); }; });
    pad.querySelector('.hold').onclick = (e) => { s.moveMode = !s.moveMode; e.currentTarget.classList.toggle('on', s.moveMode); e.currentTarget.blur(); S.click(); };
    slot.addEventListener('pointerdown', (e) => {
      if (G.paused || G.over || s.cpu) return;
      e.preventDefault();
      try { slot.setPointerCapture(e.pointerId); } catch (x) { /* made-up test pointers */ }
      const hit = s.v.pick(e.clientX, e.clientY);
      s.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, hit, look: !hit };
    });
    slot.addEventListener('pointermove', (e) => {
      const d = s.drag;
      if (!d || d.id !== e.pointerId || d.done) return;
      const x = e.clientX - d.x, y = e.clientY - d.y, size = s.v.box().s;
      if (d.look) { s.v.look = { x: (y / size) * 4, y: (x / size) * 5 }; return; }
      if (Math.hypot(x, y) < size * 0.07) return;
      d.done = true;
      const side = Math.abs(x) > Math.abs(y);
      // the front turns both ways; the right side turns rows and the top turns columns
      if (d.hit.side === 'back' || (d.hit.side === 'right' && !side) || (d.hit.side === 'top' && side)) return;
      s.v.cur = d.hit.side === 'front' ? { x: d.hit.x, y: d.hit.y } : side ? { ...s.v.cur, y: d.hit.y } : { ...s.v.cur, x: d.hit.x };
      press(s, side ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'), false);
    });
    const up = (e) => {
      const d = s.drag;
      if (!d || d.id !== e.pointerId) return;
      if (e.type === 'pointerup' && !d.done && d.hit && d.hit.side === 'front') { s.v.cur = { x: d.hit.x, y: d.hit.y }; S.click(); }
      s.drag = null;
    };
    slot.addEventListener('pointerup', up);
    slot.addEventListener('pointercancel', up);
  });
  $('goOne').onclick = openOne;
  $('goTwoSign').onclick = openTwo;
  document.querySelectorAll('.homeBtn').forEach((b) => { b.onclick = () => { S.click(); home(); }; });
  $('callBtn').onclick = (e) => { e.currentTarget.blur(); call(); };
  $('pauseBtn').onclick = (e) => { e.currentTarget.blur(); setPause(true); };
  $('pResume').onclick = () => setPause(false);
  $('pAgain').onclick = () => { setPause(false); again(); };
  $('againBtn').onclick = again;

  TC.app = { $, G, S, P, show, home, toast, el, name, view: views.my };

  // ---------- go ----------
  $('logo').textContent = window.TC_TITLE.toUpperCase();
  home();
  let last = performance.now();
  const frame = () => { const now = performance.now(), dt = Math.min(1, Math.max(0, (now - last) / 1000)); last = now; if (!G.manual) tick(dt); TC.stage.draw(onScreen()); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  $('loading').remove();

  // for tests: step(secs) moves the clock by hand
  window.game = {
    G, sides, views, home,
    step(secs) { G.manual = true; for (let t = 0; t < secs - 1e-6; t += 1 / 60) tick(1 / 60); TC.stage.draw(onScreen()); },
    live() { G.manual = false; },
    info: () => ({ screen: G.screen, mode: G.mode, round: G.round, t: G.t, who: G.who, foe: G.foe, mixer: G.mixer, over: G.over, paused: G.paused, next: sides.map((s) => s.on && s.v.cube.next()), cur: sides.map((s) => s.v.cur), wins: G.wins }),
  };
})();
