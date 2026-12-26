// Studio effects: one colour grade, a softly mirrored floor, and bloom around things that really give off light.
// Everything is drawn into small off-screen pictures, so the object itself keeps its full sharpness.
import * as THREE from 'three';

// ---------- grade ----------
// Sits in three's "custom tone mapping" slot, so the grade happens while each surface is drawn and needs no extra pass.
// Slightly cool shadows, slightly warm highlights, a touch of colour. Mid-tones, and so the colours of the parts, stay put.
const slot = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
if (!THREE.ShaderChunk.tonemapping_pars_fragment.includes(slot)) console.error('Grade: this three.js has no custom tone mapping slot');
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(slot, `vec3 CustomToneMapping( vec3 color ) {
  color = ACESFilmicToneMapping( color );
  float l = dot( color, vec3( .2126, .7152, .0722 ) );
  color = mix( vec3( l ), color, 1.05 );
  color += vec3( -.0035, .0, .006 ) * ( 1. - smoothstep( .0, .22, l ) ) * smoothstep( .0, .02, l );
  color += vec3( .012, .003, -.014 ) * smoothstep( .45, .95, l );
  return saturate( color );
}`);
export const GRADE = THREE.CustomToneMapping;

const quadV = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }';
const blank = new THREE.MeshBasicMaterial({ visible: false }), black = new THREE.MeshBasicMaterial({ color: 0, side: THREE.DoubleSide });
const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });

// ---------- mirrored floor ----------
// The scene is drawn once more from below the floor. The floor then blurs that picture and lets it fade, both by how high
// above the floor the mirrored point really is, so a part is crisp where it nearly touches and melts away further up.
export class Mirror {
  constructor() {
    this.rt = target({ depthBuffer: true, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
    this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.camera = new THREE.PerspectiveCamera(); this.camera.matrixAutoUpdate = false; this.camera.layers.set(1); this.flip = new THREE.Matrix4();
    this.soft = target(); // the blurred picture the floor shows
    const u = this.u = { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, back: { value: new THREE.Matrix4() }, gy: { value: 0 }, reach: { value: 1 }, zoom: { value: .1 }, size: { value: new THREE.Vector2(4, 4) } };
    // Blurring happens in the small picture, once per mirror frame, so the full-size floor needs a single lookup.
    this.blur = new THREE.ShaderMaterial({ uniforms: u, vertexShader: quadV, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
      fragmentShader: `uniform sampler2D tC, tD; uniform mat4 back; uniform float gy, reach, zoom; uniform vec2 size; varying vec2 v;
        float height(vec2 uv) { vec4 p = back * vec4(vec3(uv, texture2D(tD, uv).r) * 2. - 1., 1.); return max(0., p.y / p.w - gy); }
        vec2 spot(float i, float n) { float a = i * 2.39996; return vec2(cos(a), sin(a)) * sqrt((i + .5) / n); }
        void main() {
          vec2 ratio = vec2(size.y / size.x, 1.); float sum = 0., h = 0.; gl_FragColor = vec4(0.);
          for (float i = 0.; i < 8.; i++) { // how high above the floor is what we see here?
            vec2 at = v + spot(i, 8.) * ratio * zoom * reach * .1; float a = texture2D(tC, at).a;
            if (a > .02) { float y = height(at), k = a * exp(-y / reach * 1.5); h += y * k; sum += k; }
          }
          if (sum < .001) return;
          h /= sum;
          float r = zoom * (.02 * reach + h * .1), lod = max(0., log2(r * size.y * .5)); vec4 c = vec4(0.);
          for (float i = 0.; i < 12.; i++) { vec4 t = textureLod(tC, v + spot(i, 12.) * ratio * r, lod); c += vec4(min(t.rgb, vec3(3.) * t.a), t.a); }
          gl_FragColor = c / 12. * exp(-h / reach);
        }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.blur); this.quad.frustumCulled = false; this.room = new THREE.Scene(); this.room.add(this.quad); this.eye = new THREE.Camera();
    const f = this.f = { t: { value: this.soft.texture }, toMirror: { value: new THREE.Matrix4() }, mid: { value: new THREE.Vector3() }, wide: { value: 1 } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: f, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `uniform mat4 toMirror; varying vec4 q; varying vec3 w;
        void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; q = toMirror * p; gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: `uniform sampler2D t; uniform float wide; uniform vec3 mid; varying vec4 q; varying vec3 w;
        void main() {
          vec4 c = texture2D(t, q.xy / q.w); if (c.a < .004) discard;
          float graze = 1. - abs(normalize(cameraPosition - w).y), k = c.a * (1. - smoothstep(.55, 1., length(w.xz - mid.xz) / wide)) * mix(.2, .62, graze * graze);
          gl_FragColor = vec4(c.rgb / c.a, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor = vec4(gl_FragColor.rgb * k, k * .7);
        }`,
    }));
    this.mesh.rotation.x = -Math.PI / 2; this.mesh.renderOrder = -.5; this.mesh.raycast = () => {};
  }
  resize(w, h) { this.rt.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); this.soft.setSize(this.rt.width, this.rt.height); this.u.size.value.set(this.rt.width, this.rt.height); }
  ground(y, radius, mid) {
    this.y = y; this.mesh.position.set(mid.x, y + .006, mid.z); this.mesh.scale.setScalar(radius * 4.4); this.f.wide.value = radius * 2.2; this.f.mid.value.copy(mid); this.u.reach.value = radius * .42;
  }
  // Chooses what the floor shows: solid pieces, but not specks that the blur would swallow, nor arrows and light rays.
  include(root) {
    root.updateMatrixWorld(true); const s = new THREE.Sphere(), all = []; let big = 0;
    root.traverse(o => { if (!o.isMesh || o.userData.fx) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s.copy(o.boundingSphere || o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); all.push([o, s.radius]); big = Math.max(big, s.radius); });
    for (const [o, r] of all) if (r > big * .09) o.layers.enable(1); else o.layers.disable(1);
  }
  // Returns false when the floor is seen from below.
  draw(renderer, scene, cam) {
    cam.updateMatrixWorld(); if (cam.matrixWorld.elements[13] < this.y + .02) return false;
    const c = this.camera, y = this.y;
    // looking from the mirrored eye with the picture turned upside down keeps every triangle facing the right way
    this.flip.set(1, 0, 0, 0, 0, -1, 0, 2 * y, 0, 0, 1, 0, 0, 0, 0, 1);
    c.matrixWorld.multiplyMatrices(this.flip, cam.matrixWorld).multiply(FLIPY); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.multiplyMatrices(FLIPY, cam.projectionMatrix).multiply(FLIPY); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.matrixWorldAutoUpdate = false;
    this.f.toMirror.value.copy(HALF).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.u.back.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); this.u.gy.value = y;
    this.u.zoom.value = cam.projectionMatrix.elements[5] * .5 / Math.max(.1, cam.position.distanceTo(this.mesh.position));
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(this.soft); renderer.render(this.room, this.eye); renderer.setRenderTarget(null);
    return true;
  }
}
const FLIPY = new THREE.Matrix4().makeScale(1, -1, 1), HALF = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);

// ---------- bloom ----------
// How much light a material gives off right now; a lamp that is out, or a cold wire, gives none.
const power = m => { if (!(m.userData.emit > 0)) return 0; const c = m.emissive || m.color; return m.userData.emit * (m.transparent ? m.opacity : 1) * Math.max(c.r, c.g, c.b); };
// Only a material with userData.emit > 0 glows: a lamp, a spark, burning gas, a hot wire. Shiny metal never does.
export class Bloom {
  constructor() {
    this.src = target({ depthBuffer: true }); this.a = [target(), target()]; this.b = [target(), target()]; this.on = false; this.swap = new Map();
    this.blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: quadV, depthTest: false, depthWrite: false, toneMapped: false,
      fragmentShader: `uniform sampler2D t; uniform vec2 d; varying vec2 v; void main() { vec4 c = vec4(0.); float s = 0.;
        for (float i = -6.; i <= 6.; i++) { float k = exp(-i * i / 14.); c += texture2D(t, v + d * i) * k; s += k; } gl_FragColor = c / s; }` });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.blur); this.quad.frustumCulled = false; this.room = new THREE.Scene(); this.room.add(this.quad); this.eye = new THREE.Camera();
    // added over the finished picture, light on light
    this.mesh = new THREE.Mesh(this.quad.geometry, new THREE.ShaderMaterial({ uniforms: { n: { value: this.b[0].texture }, f: { value: this.b[1].texture } }, vertexShader: quadV, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      fragmentShader: `uniform sampler2D n, f; varying vec2 v; void main() { vec3 c = texture2D(n, v).rgb * .75 + texture2D(f, v).rgb * 1.1; c = 1. - exp(-c); if (max(c.r, max(c.g, c.b)) < .002) discard; gl_FragColor = vec4(c, 0.); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 999; this.mesh.visible = false; this.mesh.raycast = () => {};
  }
  resize(w, h) {
    const s = (t, k) => t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
    s(this.src, 4); [this.a, this.b].forEach(p => { s(p[0], 4); s(p[1], 12); });
  }
  glow(m) { // the light a mesh gives off now
    const k = m.material.userData.emit * (m.material.transparent ? m.material.opacity : 1), c = (this.swap.get(m) || this.swap.set(m, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })).get(m));
    c.depthTest = m.material.depthTest; c.color.copy(m.material.emissive || m.material.color).multiplyScalar(k); return c;
  }
  forget() { this.swap.forEach(m => m.dispose()); this.swap.clear(); }
  draw(renderer, scene, cam, root, hide) {
    const all = [], was = hide.map(o => o.visible); let lit = false;
    root.traverseVisible(o => { if (!o.isMesh && !o.isSprite && !o.isLine) return; all.push(o, o.material); lit ||= o.isMesh && power(o.material) > .01; });
    this.mesh.visible = lit; if (!lit) return false;
    for (let i = 0; i < all.length; i += 2) { const o = all[i], m = all[i + 1]; o.material = o.isMesh && power(m) > .01 ? this.glow(o) : m.transparent || !o.isMesh ? blank : black; }
    hide.forEach(o => { o.visible = false; });
    renderer.setRenderTarget(this.src); renderer.clear(); renderer.render(scene, cam);
    for (let i = 0; i < all.length; i += 2) all[i].material = all[i + 1];
    hide.forEach((o, i) => { o.visible = was[i]; }); this.mesh.visible = true;
    let from = this.src;
    for (const i of [0, 1]) for (const [to, x, y] of [[this.a[i], 1, 0], [this.b[i], 0, 1]]) {
      this.quad.material = this.blur; this.blur.uniforms.t.value = from.texture; this.blur.uniforms.d.value.set(x / to.width, y / to.height).multiplyScalar(i ? 1.3 : 1.1);
      renderer.setRenderTarget(to); renderer.render(this.room, this.eye); from = to;
    }
    renderer.setRenderTarget(null); return true;
  }
}
