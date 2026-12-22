// The photo studio: renderer, softbox environment (generated in code), lights and floor.
import * as THREE from 'three';

export const TIERS = {
  high: { dpr: 1.75, shadow: 2048, env: .025 },
  medium: { dpr: 1.25, shadow: 1024, env: .03 },
  low: { dpr: .85, shadow: 0, env: .04 },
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
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.02;
    r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(28, 1, .1, 120);
    const key = this.key = new THREE.SpotLight(0xfff2e2, 420, 0, .5, .7, 2);
    key.position.set(-5, 11, 7); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
    key.shadow.camera.near = 4; key.shadow.camera.far = 30;
    const rim = new THREE.DirectionalLight(0xbcd2ff, 1.1); rim.position.set(6, 4, -8);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .5, color: 0x000000 }));
    this.floor.rotation.x = -Math.PI / 2; this.floor.receiveShadow = true;
    // soft pool of darkness under the object, so it sits in the room even without shadow maps
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, 'rgba(0,0,0,.62)'); q.addColorStop(.5, 'rgba(0,0,0,.25)'); q.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    this.pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    this.pool.rotation.x = -Math.PI / 2; this.pool.renderOrder = -1;
    const fill = new THREE.DirectionalLight(0xfff6ea, .9); fill.position.set(4, 3, 9);
    this.scene.add(key, key.target, rim, fill, this.floor, this.pool);
    this.offset = { x: 0, y: 0 };
  }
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
  }
  applyOffset() { this.camera.setViewOffset(this.w, this.h, this.offset.x, this.offset.y, this.w, this.h); }
  ground(y, radius) {
    this.floor.position.y = y; this.pool.position.y = y + .004; this.pool.scale.setScalar(radius * 2.7);
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
