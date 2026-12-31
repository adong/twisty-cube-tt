/* The gang as moving pictures: TC.people.show(img, id, 'win' | 'mix' | 'idle' | 'wave'), and confetti. */
(function () {
  'use strict';
  const list = Kit.roster.list, ids = list.map((c) => c.id), cache = {}, live = new Map();
  const faces = Kit.portraits(list.map((c) => ({ id: c.id, look: c.look })), { size: 176 });
  function frames(id, act) {
    const c = Kit.roster.get(id);
    const mode = act === 'win' ? Kit.roster.signature(c) : act === 'mix' ? 'give' : act;
    const key = `${id}.${mode}`;
    return cache[key] || (cache[key] = Kit.portraits.frames(c.look, { mode, count: { boxing: 4, wave: 4 }[mode] || 1, width: 360, height: 480 }));
  }
  function show(img, id, act = 'idle') {
    const f = frames(id, act);
    img.src = f[0];
    img.alt = Kit.roster.get(id).name;
    live.set(img, { f, t: 0 });
  }
  function update(dt) {
    for (const [img, a] of live) if (a.f.length > 1) { a.t += dt; const s = a.f[Math.floor(a.t / 0.24) % a.f.length]; if (img.src !== s) img.src = s; }
  }

  const cv = document.getElementById('fx'), g = cv.getContext('2d');
  let bits = [];
  function confetti() {
    for (let i = 0; i < 130; i++) bits.push({ x: Math.random() * innerWidth, y: -Math.random() * innerHeight * 0.7, v: 130 + Math.random() * 190, w: Math.random() * 6, r: Math.random() * 6, s: 7 + Math.random() * 8, c: ['#ff3d7f', '#18d4ff', '#ffd400', '#2fbf71', '#fff'][i % 5] });
  }
  function drawBits(dt) {
    if (!bits.length && !cv.dirty) return;
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
    g.clearRect(0, 0, cv.width, cv.height);
    cv.dirty = bits.length > 0;
    bits = bits.filter((b) => b.y < innerHeight + 20);
    for (const b of bits) {
      b.y += b.v * dt; b.r += b.w * dt; b.x += Math.sin(b.r) * 40 * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); g.restore();
    }
  }
  TC.people = { ids, faces, show, confetti, clear: () => { bits = []; }, name: (id) => Kit.roster.get(id).name, update: (dt) => { update(dt); drawBits(dt); } };
})();
