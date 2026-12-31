/* Draws the cubes: one see-through canvas over the whole page, each cube drawn inside its own .slot element. Exposes TC.View / TC.stage. */
(function () {
  'use strict';
  const T = THREE, V3 = T.Vector3;
  const AX = { x: new V3(1, 0, 0), y: new V3(0, 1, 0), z: new V3(0, 0, 1) };
  const COLORS = ['#e8372c', '#ff8a1f', '#ffffff', '#ffd400', '#1fae5b', '#2468e8'];
  const TILT = 0.45, YAW = -0.6;
  const canvas = document.getElementById('game');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.setScissorTest(true);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.z = 10.6;
  scene.add(new T.HemisphereLight('#ffffff', '#b9a8d8', 0.85));
  const sun = new T.DirectionalLight('#ffffff', 0.7);
  sun.position.set(2, 4, 6);
  scene.add(sun);

  function rounded(s, r, C = T.Shape) {
    const p = new C(), h = s / 2;
    p.moveTo(-h + r, -h); p.lineTo(h - r, -h); p.quadraticCurveTo(h, -h, h, -h + r); p.lineTo(h, h - r); p.quadraticCurveTo(h, h, h - r, h);
    p.lineTo(-h + r, h); p.quadraticCurveTo(-h, h, -h, h - r); p.lineTo(-h, -h + r); p.quadraticCurveTo(-h, -h, -h + r, -h);
    return p;
  }
  const stickerGeo = new T.ShapeGeometry(rounded(0.84, 0.16)), bodyGeo = new T.BoxGeometry(0.98, 0.98, 0.98);
  const bodyMat = new T.MeshStandardMaterial({ color: '#17151f', roughness: 0.5 });
  const mats = COLORS.map((c) => new T.MeshStandardMaterial({ color: c, roughness: 0.45 }));
  const blank = new T.MeshStandardMaterial({ color: '#8d8a9c', roughness: 0.6 }); // a sticker nobody has coloured yet
  const ringShape = rounded(1.02, 0.2);
  ringShape.holes.push(rounded(0.8, 0.12, T.Path));
  const ringGeo = new T.ShapeGeometry(ringShape);
  const edgeShape = rounded(1.14, 0.24); // a dark edge, so the yellow square shows on a yellow sticker
  edgeShape.holes.push(rounded(0.7, 0.1, T.Path));
  const edgeGeo = new T.ShapeGeometry(edgeShape);
  const arrowGeo = (k) => { // pointing up; k > 0 grows an outline
    const s = new T.Shape();
    [[-0.17 - k, -0.5 - k], [0.17 + k, -0.5 - k], [0.17 + k, 0.02 - k], [0.46 + k * 2.2, 0.02 - k], [0, 0.6 + k * 1.6], [-0.46 - k * 2.2, 0.02 - k], [-0.17 - k, 0.02 - k]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    return new T.ShapeGeometry(s);
  };
  // the solver's arrow: round and round on one side. Drawn turning clockwise; flipped over for the other way.
  const curved = (k) => {
    const s = new T.Shape(), R = 1.08 + k, r = 0.72 - k, a0 = 2.5 + k * 0.6, a1 = -0.75;
    s.absarc(0, 0, R, a0, a1, true); s.absarc(0, 0, r, a1, a0, false); s.closePath();
    const h = new T.Shape(), c = Math.cos(a1), n = Math.sin(a1), w = 0.44 + k * 1.9, len = 0.62 + k * 1.7, b = k;
    h.moveTo((0.9 + w) * c - b * n, (0.9 + w) * n + b * c);
    h.lineTo((0.9 - w) * c - b * n, (0.9 - w) * n + b * c);
    h.lineTo(0.9 * c + len * n, 0.9 * n - len * c);
    return new T.ShapeGeometry([s, h], 24);
  };
  const FLIP = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new V3(0, 0, -1), new V3(0, -1, 0), new V3(-1, 0, 0))); // yellow on top, orange in front, blue on the right
  const flat = (c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide });

  class View {
    constructor(slot) {
      this.slot = slot;
      this.g = new T.Group();
      this.g.visible = false;
      scene.add(this.g);
      this.ring = new T.Mesh(ringGeo, flat('#fff04a'));
      const edge = new T.Mesh(edgeGeo, flat('#14121f'));
      edge.position.z = -0.015;
      this.ring.add(edge);
      this.arrow = new T.Group();
      const back = new T.Mesh(arrowGeo(0.08), flat('#14121f')), front = new T.Mesh(arrowGeo(0), flat('#4dff88'));
      front.position.z = 0.02;
      this.arrow.add(back, front);
      this.swirl = new T.Group();
      const sb = new T.Mesh(curved(0.09), flat('#14121f')), sf = new T.Mesh(curved(0), flat('#4dff88'));
      sf.position.z = 0.03;
      this.swirl.add(sb, sf);
      this.swirl.visible = false;
      this.g.add(this.ring, this.arrow, this.swirl);
      this.flipped = false;
      this.base = new T.Quaternion();
      this.sideTip = null;          // the solver's next turn
      this.flash = null;            // pieces that can't be right
      this.cur = { x: 1, y: 1 };
      this.showRing = false;
      this.tip = null;
      this.look = { x: 0, y: 0 };   // where you are peeking
      this.eye = { x: 0, y: 0 };    // eased
      this.spin = 0;
      this.meshes = [];
      this.reset(new TC.Cube());
    }
    reset(cube) {
      this.cube = cube;
      this.anim = null;
      this.queue = [];
      this.meshes.forEach((m) => this.g.remove(m));
      this.meshes = cube.pieces.map((k) => { // built from the pieces as they are now, so a mixed cube can be copied
        const m = new T.Mesh(bodyGeo, bodyMat);
        m.position.set(...k.p);
        for (const s of k.st) {
          const f = new T.Mesh(stickerGeo, mats[s.c] || blank), n = new V3(...s.n);
          f.quaternion.setFromUnitVectors(AX.z, n);
          f.position.copy(n.multiplyScalar(0.497));
          f.userData = { s, k };
          m.add(f);
        }
        this.g.add(m);
        return m;
      });
    }
    turn(t, secs = 0.2) { // false when two turns are already waiting
      if (this.queue.length > 1) return false;
      this.queue.push({ t, secs });
      if (!this.anim) this.begin();
      return true;
    }
    begin() {
      const j = this.queue.shift();
      if (!j) return;
      const at = { x: 0, y: 1, z: 2 }[j.t.a];
      const list = this.cube.pieces.map((k, i) => (k.p[at] === j.t.l ? this.meshes[i] : null)).filter(Boolean);
      this.anim = { ...j, e: 0, list: list.map((m) => ({ m, p: m.position.clone(), q: m.quaternion.clone() })) };
      this.cube.turn(j.t); // the rules move at once; the picture catches up
    }
    repaint() { this.meshes.forEach((m) => m.children.forEach((f) => { f.material = mats[f.userData.s.c] || blank; })); }
    face(px, py) { // the sticker under a finger: { s: { n, c }, k: its piece } or null
      const b = this.box(), rc = new T.Raycaster();
      this.g.updateMatrixWorld();
      rc.setFromCamera(new T.Vector2(((px - b.x) / b.s) * 2 - 1, 1 - ((py - b.y) / b.s) * 2), cam);
      const h = rc.intersectObjects(this.meshes, true).find((o) => o.object.userData.s);
      return h ? h.object.userData : null;
    }
    get busy() { return !!this.anim; }
    update(dt, time) {
      const an = this.anim;
      if (an) {
        an.e = Math.min(1, an.e + dt / an.secs);
        const e = an.e, k = e * e * (3 - 2 * e), q = new T.Quaternion().setFromAxisAngle(AX[an.t.a], an.t.q * k * Math.PI / 2);
        for (const o of an.list) { o.m.position.copy(o.p).applyQuaternion(q); o.m.quaternion.copy(o.q).premultiply(q); }
        if (e === 1) { an.list.forEach((o) => o.m.position.round()); this.anim = null; if (this.onTurned) this.onTurned(an.t); this.begin(); }
      }
      const s = 1 - Math.exp(-9 * dt);
      this.eye.x += (this.look.x - this.eye.x) * s;
      this.eye.y += (this.look.y - this.eye.y) * s;
      this.g.rotation.set(TILT + this.eye.x, YAW + this.eye.y + this.spin * time, 0);
      this.base.slerp(this.flipped ? FLIP : new T.Quaternion(), s);
      this.g.quaternion.multiply(this.base);
      if (this.flash || this.flashed) {
        const on = 1 + (this.flash ? 0.16 * Math.sin(time * 9) : 0);
        this.meshes.forEach((m) => m.children.forEach((f) => f.scale.setScalar(this.flash && this.flash.includes(f.userData.k.p.join()) ? on : 1)));
        this.flashed = !!this.flash;
      }
      this.swirl.visible = !!this.sideTip && !this.busy;
      if (this.sideTip) {
        const t = this.sideTip, n = AX[t.a].clone().multiplyScalar(t.l), cw = t.q === -t.l;
        this.swirl.quaternion.setFromUnitVectors(AX.z, n);
        if (t.a === 'z' && t.l < 0) this.swirl.quaternion.setFromAxisAngle(AX.y, Math.PI);
        this.swirl.scale.set(cw ? 1 : -1, 1, 1);
        this.swirl.quaternion.multiply(new T.Quaternion().setFromAxisAngle(AX.z, (cw ? -1 : 1) * ((time * 0.8) % 1) * 0.9));
        this.swirl.position.copy(n.multiplyScalar(1.56));
      }
      this.ring.visible = this.showRing && !this.busy;
      this.ring.position.set(this.cur.x, this.cur.y, 1.53);
      this.arrow.visible = !!this.tip && !this.busy;
      if (this.tip) {
        const d = { up: [0, 1, 0], down: [0, -1, Math.PI], left: [-1, 0, Math.PI / 2], right: [1, 0, -Math.PI / 2] }[this.tip.dir];
        const w = ((time * 1.4) % 1) * 0.9 - 0.45;
        this.arrow.position.set((d[0] ? 0 : this.tip.t.l) + d[0] * w, (d[1] ? 0 : this.tip.t.l) + d[1] * w, 1.6);
        this.arrow.rotation.z = d[2];
      }
    }
    box() {
      const r = this.slot.getBoundingClientRect(), s = Math.min(r.width, r.height);
      return { x: r.left + (r.width - s) / 2, y: r.top + (r.height - s) / 2, s };
    }
    pick(px, py) { // what is under a finger: { x, y, side: 'front' | 'top' | 'right' | ... } or null
      const b = this.box(), rc = new T.Raycaster();
      this.g.updateMatrixWorld();
      rc.setFromCamera(new T.Vector2(((px - b.x) / b.s) * 2 - 1, 1 - ((py - b.y) / b.s) * 2), cam);
      const h = rc.intersectObjects(this.meshes, false)[0];
      if (!h) return null;
      const p = this.g.worldToLocal(h.point.clone()), c = (v) => Math.max(-1, Math.min(1, Math.round(v)));
      const m = Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
      return { x: c(p.x), y: c(p.y), side: p.z === m || p.z > m - 0.01 ? 'front' : p.y > m - 0.01 ? 'top' : p.x > m - 0.01 ? 'right' : 'back' };
    }
  }

  function draw(views) {
    const w = innerWidth, h = innerHeight, pr = Math.min(2, devicePixelRatio || 1);
    if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
    if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) renderer.setSize(w, h, false);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.clear();
    renderer.autoClear = false;
    for (const v of views) {
      const b = v.box();
      if (b.s < 4) continue;
      v.g.visible = true;
      renderer.setViewport(b.x, h - b.y - b.s, b.s, b.s);
      renderer.setScissor(b.x, h - b.y - b.s, b.s, b.s);
      renderer.render(scene, cam);
      v.g.visible = false;
    }
  }
  TC.View = View;
  TC.stage = { draw, colors: COLORS };
})();
