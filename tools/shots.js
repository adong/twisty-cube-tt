/* Jumps to a screen for screenshots: shot('one' | 'two' | 'mix' | 'solo' | 'cpu' | 'duo' | 'win' | 'lost') */
window.shot = function (s) {
  localStorage.setItem('claudeGames.muted', '1');
  const g = window.game, $ = (i) => document.getElementById(i), key = (c) => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: c })); };
  const play = () => { for (let i = 0; i < 100 && g.info().screen !== 'play'; i++) g.step(0.1); };
  g.G.manual = true; g.home(); $('toasts').textContent = '';
  if (s === 'title') { g.step(0.5); return; }
  if (s === 'paint' || s === 'steps' || s === 'fixed') {
    $('goMy').click(); $('myRandom').click();
    if (s === 'paint') { TC.my.stickers().forEach((o, i) => { if (o.k.st.length > 1 && i % 3) o.s.c = -1; }); g.views.my.repaint(); document.querySelector('.paint').click(); } else $('mySolve').click();
    if (s === 'fixed') for (let i = 0; i < 60 && g.info().screen !== 'win'; i++) { $('myNext').click(); g.step(1); }
    $('toasts').textContent = ''; g.step(1.5); return;
  }
  key(s === 'two' || s === 'duo' ? 'Digit2' : 'Digit1');
  if (s === 'mix') { $('goEasy').click(); g.step(0.9); return; }
  if (s === 'solo' || s === 'win') { $('goSolo').click(); play(); }
  if (s === 'cpu' || s === 'lost') { $('goEasy').click(); play(); }
  if (s === 'duo') { key('Enter'); play(); }
  if (s === 'solo') { $('toasts').textContent = ''; g.step(5); key('KeyT'); g.step(0.7); }
  if (s === 'win') for (let r = 0; r < 3; r++) { play(); while (!g.info().over) { key('KeyT'); key({ up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' }[document.querySelector('.tip').dataset.dir]); g.step(4); } g.step(1.3); }
  if (s === 'lost') for (let i = 0; i < 4000 && g.info().screen !== 'win'; i++) g.step(0.2);
  if (s === 'win' || s === 'lost') $('toasts').textContent = '';
  g.step(1.5);
};
/* Visits every screen in 中文 and lists any English left: await zhCheck() */
window.zhCheck = async function () {
  const wait = () => new Promise((r) => setTimeout(r, 60)), left = new Set(), was = Kit.lang.get();
  Kit.lang.set('zh');
  for (const s of ['title', 'one', 'two', 'mix', 'solo', 'cpu', 'duo', 'win', 'lost', 'paint', 'steps', 'fixed']) {
    shot(s); await wait();
    if (s === 'duo') { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT' })); await wait(); }
    Kit.lang.untranslated().forEach((t) => left.add(`${s}: ${t}`));
  }
  Kit.help.open(); await wait(); Kit.lang.untranslated().forEach((t) => left.add(`help: ${t}`)); Kit.help.close();
  Kit.lang.set(was);
  return [...left];
};
