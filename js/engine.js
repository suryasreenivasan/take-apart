// The viewer: explode / assemble, isolate, pick, frame the camera. Knows nothing about any one object.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/three/OrbitControls.js';
import { Studio } from './studio.js';

const V = (...a) => new THREE.Vector3(...a);
const ease = t => t * t * t * (t * (6 * t - 15) + 10);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export class Viewer {
  constructor(canvas, { reduced = false } = {}) {
    this.canvas = canvas; this.studio = new Studio(canvas); this.camera = this.studio.camera;
    this.reduced = reduced; this.motion = !reduced; this.time = 0; this.focusTime = 0;
    this.insets = { l: 0, r: 0, t: 0, b: 0 }; this.offsetGoal = { x: 0, y: 0 };
    this.controls = new OrbitControls(this.camera, canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: .07, enablePan: false, rotateSpeed: .8, zoomSpeed: .9, minPolarAngle: .12, maxPolarAngle: Math.PI - .12 });
    this.controls.addEventListener('start', () => { this.auto = false; this.wake(); });
    this.controls.addEventListener('change', () => this.wake());
    this.ray = new THREE.Raycaster(); this.awake = 0; this.slow = 0;
    this.studio.setTier('medium');
    this.loop = this.loop.bind(this);
    this.bindPointer();
    new ResizeObserver(() => { if (!canvas.clientWidth) return; this.studio.resize(); if (this.root && this.studio.w / this.studio.h < .85 !== this.isTall) this.freshView = this.auto = true; /* the screen was turned */ this.reframe(); this.wake(); }).observe(canvas);
  }

  // ---------- loading ----------
  async load(def) {
    this.unload(); this.chain = null;
    const model = def.build(); model.update?.(0, null, 0, 0);
    const root = this.root = new THREE.Group(); this.def = { ...def, ...model };
    this.parts = model.parts.map(p => {
      const { obj } = p, own = new Map(), fx = p.fx || null;
      obj.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj, true);
      if (fx) { obj.add(fx); fx.visible = false; }
      obj.traverse(o => {
        if (!o.isMesh) return;
        let isFx = false; for (let q = o; q && q !== obj; q = q.parent) if (q === fx) isFx = true;
        o.userData.fx = isFx; if (isFx) { o.renderOrder = 5; return; }
        o.castShadow = !o.material.transparent; o.receiveShadow = !o.material.transparent;
        // each part fades on its own, so it needs its own copy of every material
        if (!own.has(o.material)) { const m = o.material.clone(); m.userData = { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite }; own.set(o.material, m); }
        o.material = own.get(o.material);
      });
      root.add(obj);
      return { ...p, box, mats: [...own.values()], home: obj.position.clone(), explode: V(...p.explode), at: V(), goal: V(), op: 1, opGoal: 1, win: p.win || [0, 1] };
    });
    this.byId = Object.fromEntries(this.parts.map(p => [p.id, p]));
    this.studio.scene.add(root); this.studio.root = root; this.studio.mirror.include(root);
    this.halos = []; root.traverse(o => { if (o.isSprite && o.userData.core) this.halos.push(o); });
    this.e = this.eGoal = 0; this.focus = null; this.time = 0; this.hover = null;
    this.def.update?.(0, null, 0);
    this.pose(); this.turn(); this.place(); this.settle();
    // compile both the solid and the see-through version of each material now, not on the first click
    const { renderer, scene } = this.studio, flip = on => this.parts.forEach(p => p.mats.forEach(m => { m.transparent = on || m.userData.transparent; m.needsUpdate = true; }));
    // (a browser can stall this in a background tab, so never wait more than a few seconds)
    const both = () => { const jobs = [renderer.compileAsync(scene, this.camera)]; if (this.studio.mirrors) { renderer.setRenderTarget(this.studio.mirror.rt); jobs.push(renderer.compileAsync(scene, this.camera)); renderer.setRenderTarget(null); } return Promise.all(jobs); };
    const warm = () => Promise.race([both().catch(() => {}), new Promise(r => setTimeout(r, 3000))]);
    flip(true); await warm(); if (this.root !== root) return;
    flip(false); await warm(); if (this.root !== root) return;
    this.running = true; this.last = performance.now(); this.wake(); requestAnimationFrame(this.loop);
  }
  unload() {
    this.running = false; if (!this.root) return;
    this.studio.scene.remove(this.root); this.studio.root = null; this.studio.bloom.forget();
    this.root.traverse(o => o.geometry?.dispose()); this.parts.forEach(p => p.mats.forEach(m => m.dispose()));
    this.root = this.def = null; this.parts = [];
  }
  pose() {
    const tall = this.studio.w / this.studio.h < .85, p = (tall && this.def.tall) || this.def.wide || [0, 0, 0];
    const q = this.qOf ??= a => new THREE.Quaternion().setFromEuler(new THREE.Euler(a[0], a[1], a[2])).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a[3] || 0));
    this.qApart = q(p); this.qRest = q(this.def.rest || p); this.qOpen = q(this.def.rest || this.def.wide || p); this.isTall = tall;
  }
  // An object can rest one way up and lie down as it comes apart, to suit the shape of the screen.
  // While one part is open the object takes that part's own pose, if it has one.
  heading(e) { const f = this.focus; return f ? (f.rest ? this.qOf(f.rest) : this.qOpen) : this.qRest.clone().slerp(this.qApart, ease(e)); }
  turn() { this.root.quaternion.copy(this.heading(this.e)); }

  // ---------- state ----------
  setExplode(v) { this.eGoal = THREE.MathUtils.clamp(v, 0, 1); this.dragged = true; if (!this.focus) this.auto = true; this.place(); this.wake(); }
  playExplode(v) { this.eGoal = v; this.dragged = false; this.auto = true; this.place(); this.wake(); if (this.reduced) this.settle(); }
  setFocus(id) {
    const was = this.focus; this.focus = id ? this.byId[id] : null;
    if (was?.fx) was.fx.visible = false;
    if (this.focus?.fx) this.focus.fx.visible = true;
    this.focusTime = 0; this.auto = true; this.freshView = true; this.hover = null; this.place(); this.wake();
    if (this.reduced) this.settle();
  }
  setChain(ids) { this.chain = ids; this.place(); this.wake(); if (this.reduced) this.settle(); }
  setMotion(on) { this.motion = on; this.wake(); }
  setInsets(i) { this.insets = i; this.reframe(); }

  // Offset of one part for slider value e. Exactly zero at e = 0.
  offsetFor(p, e, out) {
    if (e <= 0) return out.set(0, 0, 0);
    const [a, b] = p.win; return out.copy(p.explode).multiplyScalar(ease(THREE.MathUtils.clamp((e - a) / (b - a), 0, 1)));
  }
  place() {
    const f = this.focus, mates = f?.with || {};
    for (const p of this.parts) {
      if (!f) { p.opGoal = this.chain && !this.chain.includes(p.id) ? .09 : 1; continue; }
      p.opGoal = p === f ? 1 : mates[p.id] || 0;
      p.goal.copy(p === f || mates[p.id] ? f.explode : p.explode);
    }
    this.reframe();
  }
  // ---------- camera ----------
  reframe() {
    if (!this.root) return;
    this.pose();
    const f = this.focus, pts = [], o = V(), q = this.heading(this.eGoal).clone();
    const all = V(); let low = Infinity, wide = 0;
    for (const p of this.parts) {
      if (f && p !== f && !(f.frame || []).includes(p.id)) continue;
      const off = f ? p.goal : this.offsetFor(p, this.eGoal, o);
      const bx = f && p.look ? { min: V(...p.look[0]), max: V(...p.look[1]) } : p.box; // a part can ask for a close-up of one area
      for (let i = 0; i < 8; i++) {
        const c = V(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).add(off).applyQuaternion(q);
        pts.push(c); all.add(c); low = Math.min(low, c.y);
      }
    }
    all.divideScalar(pts.length);
    for (const c of pts) wide = Math.max(wide, Math.hypot(c.x - all.x, c.z - all.z));
    const want = f?.view || this.def.view || [.5, .45, 1];
    let dir = this.camera.position.clone().sub(this.controls.target).normalize();
    if (!this.goal || this.freshView) dir = V(...(this.isTall && this.def.tallView && !f ? this.def.tallView : want)).normalize();
    else if (this.goal) dir = this.goal.dir.clone();
    this.freshView = false;
    const right = V(0, 1, 0).cross(dir).normalize(), up = dir.clone().cross(right);
    let x0 = Infinity, x1 = -x0, y0 = x0, y1 = -x0;
    for (const c of pts) { const x = c.dot(right), y = c.dot(up); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const { w, h } = this.studio, { l, r, t, b } = this.insets, tan = Math.tan(this.camera.fov * Math.PI / 360);
    const ty = tan * Math.max(.3, (h - t - b) / h), tx = tan * w / h * Math.max(.3, (w - l - r) / w), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = all.dot(dir);
    let dist = 0;
    for (const c of pts) dist = Math.max(dist, Math.max(Math.abs(c.dot(right) - cx) / tx, Math.abs(c.dot(up) - cy) / ty) + c.dot(dir) - cz);
    dist *= f ? 1.22 : 1.12;
    this.goal = { target: right.multiplyScalar(cx).add(up.multiplyScalar(cy)).addScaledVector(dir, cz), dir, dist, low: low - (f || this.eGoal > .02 ? .55 : .01), wide };
    this.offsetGoal = { x: (r - l) / 2, y: (b - t) / 2 };
    this.controls.minDistance = dist * .3; this.controls.maxDistance = dist * 2.4;
    this.wake();
  }
  moveCamera(dt, k = 3.2) {
    const g = this.goal, s = this.studio; if (!g) return;
    const o = s.offset; o.x = damp(o.x, this.offsetGoal.x, 5, dt); o.y = damp(o.y, this.offsetGoal.y, 5, dt); s.applyOffset();
    this.gy = this.gy === undefined ? g.low : damp(this.gy, g.low, 4, dt); this.gw = damp(this.gw || g.wide, g.wide, 4, dt);
    s.ground(this.gy, Math.max(1, this.gw), this.controls.target);
    s.key.target.position.copy(this.controls.target); const reach = Math.max(1, g.dist / 11);
    s.key.position.set(-5, 11, 7).multiplyScalar(reach).add(this.controls.target); s.key.intensity = 420 * reach * reach;
    s.key.angle = Math.min(.9, Math.atan(Math.max(g.wide * 1.35, 2) / (14 * reach)) + .06); s.key.shadow.camera.far = 14 * reach + 14;
    if (this.auto) {
      const c = this.camera, t = this.controls.target, d = c.position.clone().sub(t), len = d.length(); d.normalize();
      t.lerp(g.target, 1 - Math.exp(-k * dt)); d.lerp(g.dir, 1 - Math.exp(-k * dt)).normalize();
      c.position.copy(t).addScaledVector(d, damp(len, g.dist, k, dt));
      if (t.distanceTo(g.target) < .002 && Math.abs(len - g.dist) < .004 && d.distanceTo(g.dir) < .002) this.auto = false;
    }
    this.controls.update();
  }

  // ---------- frame ----------
  step(dt) {
    const fast = this.dragged ? 14 : 0;
    if (fast) this.e = damp(this.e, this.eGoal, fast, dt);
    else { const d = this.eGoal - this.e, v = dt / 2.6; this.e = Math.abs(d) <= v ? this.eGoal : this.e + Math.sign(d) * v; }
    if (Math.abs(this.e - this.eGoal) < .0004) this.e = this.eGoal;
    let moving = this.auto || this.e !== this.eGoal;
    for (const p of this.parts) {
      const goal = this.focus ? p.goal : this.offsetFor(p, this.e, p.goal), far = p.at.distanceTo(goal);
      if (far < .0008 || (!this.focus && !this.returning)) p.at.copy(goal); else { p.at.lerp(goal, 1 - Math.exp(-5 * dt)); moving = true; }
      p.obj.position.copy(p.home).add(p.at);
      if (Math.abs(p.op - p.opGoal) > .004) { p.op = damp(p.op, p.opGoal, 6, dt); moving = true; } else p.op = p.opGoal;
      this.fade(p);
    }
    const q = this.heading(this.e), rq = this.root.quaternion, far = rq.angleTo(q);
    if (far < .004 || (!this.focus && !this.returning)) rq.copy(q); else { rq.slerp(q, 1 - Math.exp(-5 * dt)); moving = true; }
    this.returning = this.focus ? true : this.returning && moving && (far > .004 || this.parts.some(p => p.at.distanceTo(p.goal) > .001));
    if (this.motion) this.time += dt;
    this.focusTime += this.motion ? dt : 0;
    this.def.update?.(this.time, this.focus?.id || null, this.focusTime, this.e);
    this.sparks(); this.moveCamera(dt);
    return moving;
  }
  // Sparks: real bloom where there is bloom, the painted glow where there is not.
  sparks() { const b = this.studio.blooms; for (const s of this.halos) { s.material.visible = !b; const c = s.userData.core; if (c !== true) { c.material.opacity = s.material.opacity; c.material.userData.emit = 22; } } }
  fade(p) {
    const hov = this.hover === p && !this.focus;
    p.obj.visible = p.op > .01;
    for (const m of p.mats) {
      const u = m.userData, solid = p.op > .995;
      const clear = solid ? u.transparent : true;
      if (m.transparent !== clear) { m.transparent = clear; m.needsUpdate = true; }
      m.opacity = u.opacity * p.op; m.depthWrite = u.depthWrite || !solid;
      if (m.emissive && !u.glow) { u.e ??= m.emissive.clone(); m.emissive.copy(u.e); if (hov) m.emissive.addScalar(.035); }
    }
    if (p.shadowed !== (p.op > .6)) { p.shadowed = p.op > .6; p.obj.traverse(o => { if (o.isMesh && !o.userData.fx) o.castShadow = p.shadowed && !o.material.userData.transparent; }); }
  }
  loop(now) {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    const raw = (now - this.last) / 1000; this.last = now;
    if (document.hidden) return;
    const animated = this.motion && this.def.update;
    if (this.awake <= 0 && !animated) return;
    this.awake -= raw;
    const moving = this.step(Math.min(raw, .05)); if (moving) this.awake = Math.max(this.awake, .4);
    this.studio.render(moving || animated || this.awake > .1); this.onframe?.();
    this.pace(raw);
  }
  wake() { this.awake = .8; }
  // Step quality down when frames stay slow (the user can also choose a level).
  pace(raw) {
    if (this.fixedTier || raw > .4) return;
    this.warm = (this.warm || 0) + 1; if (this.warm < 40) return;
    this.slow = this.slow * .97 + (raw > .036 ? .03 : 0);
    if (this.slow > .75) { const n = { high: 'medium', medium: 'low' }[this.studio.tier]; this.slow = 0; this.warm = 0; if (this.studio.fx && this.studio.tier !== 'low') this.studio.setFx(this.studio.fx - 1); else if (n) { this.studio.setTier(n); this.ontier?.(n); } }
  }
  // Jump to the end of every transition (reduced motion, tests, screenshots).
  settle() {
    this.e = this.eGoal; this.auto = true;
    for (const p of this.parts) { p.at.copy(this.focus ? p.goal : this.offsetFor(p, this.e, p.goal)); p.op = p.opGoal; p.obj.position.copy(p.home).add(p.at); this.fade(p); }
    this.turn(); this.sparks();
    const g = this.goal; this.controls.target.copy(g.target); this.camera.position.copy(g.target).addScaledVector(g.dir, g.dist);
    this.studio.offset.x = this.offsetGoal.x; this.studio.offset.y = this.offsetGoal.y; this.gy = g.low; this.gw = g.wide;
    this.moveCamera(0); this.auto = false; this.returning = false; this.root.updateMatrixWorld(true); this.wake();
  }

  // ---------- picking ----------
  pick(x, y) {
    const n = new THREE.Vector2(x / this.studio.w * 2 - 1, 1 - y / this.studio.h * 2);
    this.camera.updateMatrixWorld(); this.root.updateMatrixWorld(true); this.ray.setFromCamera(n, this.camera);
    for (const hit of this.ray.intersectObject(this.root, true)) {
      if (hit.object.userData.fx) continue;
      const p = this.parts.find(q => { for (let o = hit.object; o; o = o.parent) if (o === q.obj) return true; });
      if (p && p.obj.visible && p.op > .5) return p.id;
    }
    return null;
  }
  screenOf(id) {
    const p = this.byId[id], c = p.box.getCenter(V()).add(p.at).applyQuaternion(this.root.quaternion).project(this.camera);
    return [(c.x + 1) / 2 * this.studio.w, (1 - c.y) / 2 * this.studio.h];
  }
  bindPointer() {
    const c = this.canvas; let down = null, busy = false;
    const xy = ev => { const r = c.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
    c.addEventListener('pointerdown', ev => { down = [ev.clientX, ev.clientY, performance.now()]; });
    c.addEventListener('pointerup', ev => {
      if (!down || !this.root) return;
      const still = Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) < 7 && performance.now() - down[2] < 600; down = null;
      if (still) this.onpick?.(this.pick(...xy(ev)));
    });
    c.addEventListener('pointermove', ev => {
      if (ev.pointerType !== 'mouse' || busy || ev.buttons || !this.root) return;
      busy = true; setTimeout(() => {
        busy = false; if (!this.root) return;
        const id = this.focus ? null : this.pick(...xy(ev)); this.setHover(id); this.onhover?.(id, ...xy(ev));
      }, 40);
    });
    c.addEventListener('pointerleave', () => { if (this.root) { this.setHover(null); this.onhover?.(null); } });
  }
  setHover(id) { const p = id ? this.byId[id] : null; if (p !== this.hover) { this.hover = p; this.wake(); } }
}
