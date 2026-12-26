// The photo studio: renderer, softbox environment (generated in code), lights and floor.
import * as THREE from 'three';
import { GRADE, Mirror, Bloom } from './effects.js';

export const TIERS = {
  high: { dpr: 1.75, shadow: 2048, env: .025, mirror: .5, every: 1 },
  medium: { dpr: 1.25, shadow: 1024, env: .03, mirror: .34, every: 3 }, // the mirror is redrawn every third frame while things move
  low: { dpr: .85, shadow: 0, env: .04, mirror: 0 },
};

function softboxes() {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 p; void main(){ float h = smoothstep(-.35, 1., p.y); gl_FragColor = vec4(mix(vec3(.035,.036,.04), vec3(.26,.27,.3), h), 1.); }',
  }));
  s.add(room);
  // [width, height, position, colour, power]
  const panels = [
    [9, 5, [0, 11, 1], 0xffffff, 9],
    [2.2, 11, [-11, 3, 4], 0xfff1df, 11],
    [1.4, 11, [11, 2.5, 1], 0xdfe9ff, 10],
    [10, 1.1, [0, 4, -12], 0xcfe0ff, 9],
    [9, 4, [4, 5, 11], 0xfff4e6, 4.5],
    [12, .5, [0, -2.5, 11], 0xffd9b0, 1.6],
  ];
  for (const [w, h, p, c, k] of panels) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...p); m.lookAt(0, 0, 0); s.add(m);
  }
  return s;
}

export class Studio {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.toneMapping = GRADE; r.toneMappingExposure = 1.02;
    r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, .1, 120);
    const key = this.key = new THREE.SpotLight(0xfff2e2, 420, 0, .5, .7, 2);
    key.position.set(-5, 11, 7); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 7;
    key.shadow.camera.near = 4; key.shadow.camera.far = 30;
    const rim = new THREE.DirectionalLight(0xbcd2ff, 1.1); rim.position.set(6, 4, -8);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .4, color: 0x000000 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true;
    // soft pool of darkness under the object, so it sits in the room even without shadow maps
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.5, 'rgba(0,0,0,.25)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.pool.rotation.x = -Math.PI / 2; this.pool.renderOrder = -1;
    const fill = new THREE.DirectionalLight(0xfff6ea, .9); fill.position.set(4, 3, 9);
    for (const l of [key, rim, fill]) l.layers.enable(1); // layer 1 is what the floor mirrors
    this.scene.add(key, key.target, rim, fill, this.floor, this.pool);
    this.mirror = new Mirror(); this.bloom = new Bloom(); this.scene.add(this.mirror.mesh, this.bloom.mesh);
    this.fx = 2; this.frame = 0; // 2: mirror and bloom, 1: bloom only, 0: neither
    this.offset = { x: 0, y: 0 };
  }
  // Effects go first when a machine is slow; sharpness and shadows go after.
  setFx(n) { this.fx = n; this.resize(); }
  get mirrors() { return this.fx > 1 && !!TIERS[this.tier].mirror; }
  get blooms() { return this.fx > 0 && this.tier !== 'low'; }
  setTier(name) {
    const t = TIERS[this.tier = name], r = this.renderer;
    r.shadowMap.enabled = !!t.shadow; this.key.castShadow = !!t.shadow; this.floor.visible = !!t.shadow;
    if (t.shadow) { this.key.shadow.mapSize.setScalar(t.shadow); this.key.shadow.map?.dispose(); this.key.shadow.map = null; }
    if (!this.scene.environment) {
      const pm = new THREE.PMREMGenerator(r); this.scene.environment = pm.fromScene(softboxes(), t.env).texture; pm.dispose();
    }
    this.scene.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
    this.resize();
  }
  resize() {
    const c = this.renderer.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TIERS[this.tier].dpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.applyOffset();
    const c2 = this.renderer.domElement, k = TIERS[this.tier].mirror; if (this.mirrors) this.mirror.resize(c2.width * k, c2.height * k); if (this.blooms) this.bloom.resize(c2.width, c2.height);
    this.mirror.mesh.visible = this.mirrors; if (!this.blooms) this.bloom.mesh.visible = false;
  }
  applyOffset() { this.camera.setViewOffset(this.w, this.h, this.offset.x, this.offset.y, this.w, this.h); }
  ground(y, radius, mid = this.key.target.position) {
    this.mirror.ground(y, radius, mid);
    this.floor.position.y = y; this.pool.position.y = y + .004; this.pool.scale.setScalar(radius * 2.7);
  }
  // `root` is the object; `moving` allows the mirror to skip frames, a still picture always gets a fresh one.
  render(moving = false, root = this.root) {
    const r = this.renderer, extra = [this.floor, this.pool, this.mirror.mesh, this.bloom.mesh], auto = r.shadowMap.autoUpdate; this.frame++;
    if (root) {
      const mirror = this.mirrors && !(moving && this.frame % TIERS[this.tier].every); r.shadowMap.autoUpdate = false;
      if (mirror) this.mirror.mesh.visible = this.mirror.draw(r, this.scene, this.camera);
      if (this.blooms) this.bloom.draw(r, this.scene, this.camera, root, extra);
      r.shadowMap.autoUpdate = auto;
    }
    r.render(this.scene, this.camera);
  }
}
