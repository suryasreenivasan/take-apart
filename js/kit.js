// Modelling kit: every object on the site is built from these helpers.
// Convention: things that spin or stack do so along the Y axis.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/three/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/three/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
export { THREE, TAU };

// ---------- procedural textures ----------
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
const texCache = new Map();
export function canvasTexture(key, w, h, draw, { srgb = false, repeat = [1, 1] } = {}) {
  const id = key + repeat;
  if (texCache.has(id)) return texCache.get(id);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h, rng(7));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(id, t);
  return t;
}
const gray = v => `rgb(${v | 0},${v | 0},${v | 0})`;
const TEX = {
  // fine concentric tool marks: constant around u, varying along v
  turned: r => canvasTexture('turned', 64, 512, (g, w, h, R) => {
    for (let y = 0; y < h; y++) { g.fillStyle = gray(150 + R() * 80); g.fillRect(0, y, w, 1); }
  }, { repeat: r }),
  brushed: r => canvasTexture('brushed', 512, 512, (g, w, h, R) => {
    g.fillStyle = gray(185); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '70,70,70'},${R() * .16})`;
      const x = R() * w, y = R() * h, l = 60 + R() * 300; g.fillRect(x, y, l, 1); g.fillRect(x - w, y, l, 1);
    }
  }, { repeat: r }),
  grain: r => canvasTexture('grain', 256, 256, (g, w, h, R) => {
    const d = g.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4) { const v = 150 + R() * 100; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0);
  }, { repeat: r }),
  leather: r => canvasTexture('leather', 512, 512, (g, w, h, R) => {
    g.fillStyle = gray(90); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const x = R() * w, y = R() * h, s = 3 + R() * 6;
      for (const [ox, oy] of [[0, 0], [w, 0], [0, h], [-w, 0], [0, -h]]) {
        const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, s);
        q.addColorStop(0, 'rgba(235,235,235,.6)'); q.addColorStop(1, 'rgba(60,60,60,0)');
        g.fillStyle = q; g.fillRect(x + ox - s, y + oy - s, 2 * s, 2 * s);
      }
    }
  }, { repeat: r }),
  // watchmaking finishes: striped bridges and overlapping polished spots
  stripes: r => canvasTexture('stripes', 256, 256, (g, w, h, R) => {
    for (let x = 0; x < w; x++) { const k = (x % 64) / 64; for (let y = 0; y < h; y += 4) { g.fillStyle = gray(178 + k * 50 + R() * 20); g.fillRect(x, y, 1, 4); } }
  }, { repeat: r }),
  perlage: r => canvasTexture('perlage', 256, 256, (g, w) => {
    g.fillStyle = gray(150); g.fillRect(0, 0, w, w); const s = 32;
    for (let j = -1; j <= 9; j++) for (let i = -1; i <= 9; i++) for (let k = 14; k > 0; k -= 2) { g.beginPath(); g.arc(i * s + (j % 2 ? s / 2 : 0), j * s * .999, k * 1.35, 0, TAU); g.fillStyle = gray(k % 4 ? 214 : 168); g.fill(); }
  }, { repeat: r }),
  weave: r => canvasTexture('weave', 128, 128, (g, w) => {
    const n = 8, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const warp = ((i + j) % 4) < 2;
      const q = warp ? g.createLinearGradient(i * s, 0, (i + 1) * s, 0) : g.createLinearGradient(0, j * s, 0, (j + 1) * s);
      q.addColorStop(0, '#0b0c0e'); q.addColorStop(.5, warp ? '#3b3e44' : '#23252a'); q.addColorStop(1, '#0b0c0e');
      g.fillStyle = q; g.fillRect(i * s, j * s, s, s);
    }
  }, { srgb: true, repeat: r }),
  // copper tracks and vias under the lacquer of a circuit board
  tracks: r => canvasTexture('tracks', 1024, 1024, (g, w, h, R) => {
    g.fillStyle = gray(206); g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; const s = 16, at = k => Math.floor(k / s) * s + s / 2;
    for (let i = 0; i < 46; i++) { // small bundles that run straight, step over at 45 degrees and run on
      const n = 1 + Math.floor(R() * 5), flip = R() > .5, x = at(R() * w), y = at(R() * h), a = at(60 + R() * 260), b = at(R() * 120) * (R() > .5 ? 1 : -1), c = at(40 + R() * 200);
      for (let k = 0; k < n; k++) for (const [ox, oy] of [[0, 0], [w, 0], [0, h], [-w, 0], [0, -h]]) {
        const P = [[x, y + k * s], [x + a, y + k * s], [x + a + Math.abs(b), y + k * s + b], [x + a + Math.abs(b) + c, y + k * s + b]].map(([u, v]) => (flip ? [v + ox, u + oy] : [u + ox, v + oy]));
        g.strokeStyle = gray(255); g.lineWidth = 6; g.beginPath(); P.forEach(p => g.lineTo(...p)); g.stroke();
        for (const p of [P[0], P[3]]) { g.fillStyle = gray(255); g.beginPath(); g.arc(...p, 8, 0, TAU); g.fill(); g.fillStyle = gray(96); g.beginPath(); g.arc(...p, 3.2, 0, TAU); g.fill(); }
      }
    }
  }, { repeat: r }),
  // dial brushed outwards from the centre; made for a flat plate, centred on the texture
  sunray: r => { const t = canvasTexture('sunray', 1024, 1024, (g, w, h, R) => {
    g.fillStyle = gray(222); g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2);
    for (let i = 0; i < 2600; i++) { const a = R() * TAU, d = .0012 + R() * .004; g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '150,150,150'},${.1 + R() * .3})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - d) * w, Math.sin(a - d) * w); g.lineTo(Math.cos(a + d) * w, Math.sin(a + d) * w); g.fill(); }
  }, { repeat: r }); t.offset.set(.5, .5); return t; },
  mesh: r => canvasTexture('mesh', 64, 64, (g, w) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = '#000';
    for (const [x, y] of [[16, 16], [48, 48], [48, 16], [16, 48]]) { g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); }
  }, { repeat: r }),
};
export const tex = TEX;

// ---------- materials ----------
// `finish` picks the micro-surface; the same map drives roughness and a faint bump.
function mat(color, metalness, roughness, finish, o = {}) {
  const { rep = [1, 1], bump = .6, clearcoat, ...rest } = o;
  const P = { color, metalness, roughness, ...rest };
  if (finish) { const t = TEX[finish](rep); P.roughnessMap = t; P.bumpMap = t; P.bumpScale = bump; }
  if (clearcoat) return new THREE.MeshPhysicalMaterial({ ...P, clearcoat, clearcoatRoughness: .12 });
  return new THREE.MeshStandardMaterial(P);
}
export const M = {
  polished: o => mat(0xd4d7db, 1, .16, null, o),
  steel: o => mat(0xb9bdc4, 1, .42, 'turned', { bump: .35, ...o }),
  brushed: o => mat(0xc3c6cb, 1, .46, 'brushed', { bump: .3, ...o }),
  darkSteel: o => mat(0x55595f, 1, .44, 'turned', { bump: .3, ...o }),
  cast: o => mat(0x8f9399, .92, .74, 'grain', { rep: [5, 5], bump: 1.1, ...o }),
  aluminium: o => mat(0xcfd2d6, 1, .5, 'grain', { rep: [6, 6], bump: .35, ...o }),
  black: o => mat(0x3b3e45, .72, .5, 'grain', { rep: [6, 6], bump: .4, ...o }),
  anodised: (color, o) => mat(color, .85, .5, 'grain', { rep: [6, 6], bump: .35, ...o }),
  brass: o => mat(0xd0a548, 1, .34, 'turned', { bump: .25, ...o }),
  gold: o => mat(0xe6b450, 1, .2, null, o),
  bronze: o => mat(0xa8703a, 1, .42, 'turned', { bump: .3, ...o }),
  copper: o => mat(0xc9713f, 1, .3, null, o),
  enamelWire: o => mat(0xb4501f, .75, .28, null, { clearcoat: .8, ...o }),
  plastic: (color, o) => mat(color, 0, .55, 'grain', { rep: [4, 4], bump: .35, ...o }),
  gloss: (color, { finish = null, ...o } = {}) => mat(color, 0, .28, finish, { clearcoat: .7, ...o }),
  rubber: o => mat(0x141517, 0, .92, 'grain', { rep: [3, 3], bump: .8, ...o }),
  leather: (color, o) => mat(color, 0, .78, 'leather', { rep: [2, 2], bump: 2.2, ...o }),
  carbon: o => mat(0xffffff, .25, .42, null, { map: TEX.weave(o?.rep || [4, 4]), clearcoat: .8, ...o, rep: undefined }),
  ruby: o => mat(0xc4123f, .1, .08, null, { clearcoat: 1, emissive: 0x3a0010, ...o }),
  glass: (tint = 0xbfd4ff, o) => new THREE.MeshPhysicalMaterial({
    color: tint, metalness: 0, roughness: .03, transparent: true, opacity: .2, clearcoat: 1, clearcoatRoughness: .02,
    iridescence: .55, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420], specularIntensity: 1, side: THREE.DoubleSide, ...o }),
  clear: (color, opacity = .35, o) => new THREE.MeshPhysicalMaterial({
    color, metalness: 0, roughness: .14, transparent: true, opacity, clearcoat: .9, clearcoatRoughness: .08, ...o }),
  glow: (color, opacity = 1, o) => new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, ...o }),
};

// ---------- geometry ----------
const smooth = (g, a = .55) => toCreasedNormals(g, a);

// Revolve [r, y] points. Corners get a small chamfer that catches the light, and stay crisp.
export function lathe(points, { seg = 72, chamfer = .015, closed = false, arc = TAU } = {}) {
  let p = points.map(q => new THREE.Vector2(...q));
  const n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n];
    if (!closed && (i === 0 || i === n - 1)) { out.push(b); continue; }
    const u = a.clone().sub(b), v = c.clone().sub(b), lu = u.length(), lv = v.length();
    const turn = Math.abs(Math.PI - Math.acos(THREE.MathUtils.clamp(u.dot(v) / (lu * lv || 1), -1, 1)));
    if (turn < .45 || !chamfer) { out.push(b); continue; }
    const k = Math.min(chamfer, lu * .4, lv * .4);
    out.push(b.clone().addScaledVector(u, k / lu), b.clone().addScaledVector(v, k / lv));
  }
  if (closed) out.push(out[0].clone());
  const pos = [], nor = [], uv = [], idx = [];
  // shared normals where the profile is nearly straight, split normals at corners
  const segN = out.slice(1).map((b, i) => { const a = out[i]; return new THREE.Vector2(b.y - a.y, a.x - b.x).normalize(); });
  let s = 0;
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i], b = out[i + 1], len = a.distanceTo(b); if (len < 1e-7) continue;
    const m = segN.length, prev = segN[closed ? (i - 1 + m) % m : i - 1], next = segN[closed ? (i + 1) % m : i + 1];
    const na = prev && prev.dot(segN[i]) > .9 ? prev.clone().add(segN[i]).normalize() : segN[i];
    const nb = next && next.dot(segN[i]) > .9 ? next.clone().add(segN[i]).normalize() : segN[i];
    const base = pos.length / 3;
    for (let j = 0; j <= seg; j++) {
      const t = j / seg * arc, c = Math.cos(t), d = -Math.sin(t);
      pos.push(a.x * c, a.y, a.x * d, b.x * c, b.y, b.x * d);
      nor.push(na.x * c, na.y, na.x * d, nb.x * c, nb.y, nb.x * d);
      uv.push(j / seg, s, j / seg, s + len);
      if (j < seg) { const q = base + j * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
    s += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
// Solid (ri = 0) or hollow cylinder, centred on y.
export const cyl = (ro, h, ri = 0, o) => ri
  ? lathe([[ri, -h / 2], [ro, -h / 2], [ro, h / 2], [ri, h / 2]], { closed: true, ...o })
  : lathe([[0, -h / 2], [ro, -h / 2], [ro, h / 2], [0, h / 2]], o);
// Stepped shaft from [radius, length] pairs, starting at y0.
export function shaft(steps, y0 = 0, o) {
  const p = [[0, y0]]; let y = y0;
  for (const [r, l] of steps) { p.push([r, y]); y += l; p.push([r, y]); }
  p.push([0, y]);
  return lathe(p, o);
}
export const box = (w, h, d, r = .03, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r, s = 20) => new THREE.SphereGeometry(r, s, Math.ceil(s * .7));

// Extrude a flat shape, lying in the XZ plane, centred on y.
export function plate(shape, h, { bevel = .02, curve = 14, crease } = {}) {
  const b = Math.min(bevel, h * .3);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: curve });
  g.translate(0, 0, -(h - 2 * b) / 2); g.rotateX(-Math.PI / 2);
  const q = smooth(g, crease), P = q.attributes.position, N = q.attributes.normal;
  for (let i = 0; i < P.count; i += 3) { // keep the two faces perfectly flat, so the bevel does not bleed into them
    const y = P.getY(i); if (Math.abs(y - P.getY(i + 1)) > 1e-6 || Math.abs(y - P.getY(i + 2)) > 1e-6) continue;
    for (let k = 0; k < 3; k++) N.setXYZ(i + k, 0, Math.sign(y), 0);
  }
  return q;
}
export const circlePath = (r, x = 0, y = 0) => new THREE.Path().absarc(x, y, r, 0, TAU, true);
export function circle(r, ...holes) { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU, false); s.holes.push(...holes); return s; }
export function roundRect(w, h, r, ...holes) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  s.holes.push(...holes); return s;
}
export const poly = (pts, ...holes) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); s.holes.push(...holes); return s; };
export const polyPath = pts => new THREE.Path(pts.map(p => new THREE.Vector2(...p)));
export const ringOf = (n, r, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + i / n * TAU) * r, Math.sin(a0 + i / n * TAU) * r]);

// Involute tooth outline (20 degree pressure angle). A tooth is centred on angle 0.
export function gearPoints(N, m, { internal = false, pa = Math.PI / 9, slack = .03, add = 1, ded = 1.25 } = {}) {
  const rp = N * m / 2, rb = rp * Math.cos(pa), ra = rp + m * (internal ? ded : add), rf = rp - m * (internal ? add : ded);
  const inv = a => Math.tan(a) - a, half = Math.PI / (2 * N) + (internal ? 1 : -1) * slack / N * 2;
  const at = r => half + inv(pa) - (r > rb ? inv(Math.acos(rb / r)) : 0);
  const rs = [rf, ...Array.from({ length: 6 }, (_, i) => { const r0 = Math.max(rb, rf + m * .15); return r0 + (ra - r0) * i / 5; })];
  const pts = [];
  for (let i = 0; i < N; i++) {
    const c = i / N * TAU;
    for (const r of rs) pts.push([r, c - at(Math.max(r, rs[1])) - (r === rf ? .12 / N : 0)]);
    for (const r of [...rs].reverse()) pts.push([r, c + at(Math.max(r, rs[1])) + (r === rf ? .12 / N : 0)]);
  }
  return pts.map(([r, a]) => [Math.cos(a) * r, Math.sin(a) * r]);
}
export const gear = (N, m, h, holes = [], o = {}) => plate(poly(gearPoints(N, m, o), ...holes), h, { bevel: m * .12, curve: 24, crease: .5, ...o });
// Rotation of gear B (Nb teeth, sitting in direction phi from A) that meshes with A turned by ta.
export const mesh = (Na, ta, Nb, phi) => phi + Math.PI + (Na * (phi - ta) - Math.PI) / Nb;

export function wire(points, r, { seg = 80, sides = 10, closed = false } = {}) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), closed), seg, r, sides, closed);
}
export function spring(R, r, turns, h, { seg = 22, sides = 10, R2 = R } = {}) {
  class Helix extends THREE.Curve {
    getPoint(t, v = new THREE.Vector3()) {
      const a = t * turns * TAU, q = turns > 3 ? THREE.MathUtils.clamp((t * turns - .8) / (turns - 1.6), 0, 1) : t;
      const flat = turns > 3 ? r * 2 * (Math.min(t * turns, .8) + Math.max(0, t * turns - turns + .8)) : 0, k = R + (R2 - R) * t;
      return v.set(Math.cos(a) * k, turns > 3 ? flat + q * (h - r * 3.2) : t * h, Math.sin(a) * k);
    }
  }
  return new THREE.TubeGeometry(new Helix(), Math.ceil(seg * turns), r, sides, false);
}
// Skin rounded rectangles [width, depth, corner, y] into one smooth body (hollow parts just list the inside too).
export function loft(sections, { n = 24, crease = .7, capStart = true, capEnd = true } = {}) {
  const rings = sections.map(([w, d, r, y, x = 0, z = 0]) => {
    const p = []; r = Math.min(r, w / 2, d / 2);
    for (const [sx, sz, a0] of [[1, -1, 0], [-1, -1, 1], [-1, 1, 2], [1, 1, 3]]) for (let i = 0; i < n; i++) {
      const a = (a0 + i / (n - 1)) * Math.PI / 2; p.push([x + sx * (w / 2 - r) + Math.cos(a) * r, y, z + sz * (d / 2 - r) - Math.sin(a) * r]);
    }
    return p;
  });
  return skin(rings, { crease, capStart, capEnd });
}
// Stretch a surface over a list of closed outlines that all have the same number of points.
export function skin(rings, { crease = .7, capStart = true, capEnd = true } = {}) {
  const pos = [], uv = [], k = rings[0].length, tri = (...v) => v.forEach(q => { pos.push(...q); uv.push(q[0] + q[1] * .3, q[2] + q[1]); });
  for (let s = 0; s < rings.length - 1; s++) for (let i = 0; i < k; i++) { const j = (i + 1) % k, a = rings[s], b = rings[s + 1]; tri(a[i], a[j], b[i]); tri(b[i], a[j], b[j]); }
  const cap = (r, flip) => { const c = r.reduce((q, v) => [q[0] + v[0] / k, q[1] + v[1] / k, q[2] + v[2] / k], [0, 0, 0]); for (let i = 0; i < k; i++) { const j = (i + 1) % k; flip ? tri(c, r[j], r[i]) : tri(c, r[i], r[j]); } };
  if (capStart) cap(rings[0], true); if (capEnd) cap(rings.at(-1), false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return smooth(g, crease);
}
// The same plate standing up: drawn in XY, with its thickness along Z.
export const wall = (shape, d, o) => plate(shape, d, o).rotateX(Math.PI / 2);
// A closed profile revolved only part of the way, with its two cut faces painted (museum cutaway style).
export function cutaway(profile, arc, body, paint, o) {
  const g = group(), s = new THREE.ShapeGeometry(poly(profile)), p = paint; put(g, lathe(profile, { closed: true, arc, ...o }), body);
  p.side = THREE.DoubleSide; put(g, s, p); put(g, s, p, 0, 0, 0, 0, arc); return g;
}
// Lens blank: radius, height of the top and bottom curves (negative = hollow), edge thickness.
export function lens(R, top, bottom, edge, o) {
  const N = 14, sag = (h, r) => h * (1 - (r / R) ** 2), p = [];
  for (let i = 0; i <= N; i++) { const r = R * i / N; p.push([r, -edge / 2 - sag(bottom, r)]); }
  for (let i = N; i >= 0; i--) { const r = R * i / N; p.push([r, edge / 2 + sag(top, r)]); }
  return lathe(p, { seg: 96, chamfer: .015, ...o });
}
const clean = g => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); return q; };
export const merge = list => mergeGeometries(list.map(clean));
// Copies of one geometry at [x, y, z, ry, rx, rz] placements, merged into a single draw call.
export function copies(g, places) {
  const o = new THREE.Object3D();
  return merge(places.map(([x, y, z, ry = 0, rx = 0, rz = 0]) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.updateMatrix(); return clean(g).applyMatrix4(o.matrix);
  }));
}
export const around = (n, r, y = 0, a0 = 0, spin = true) => Array.from({ length: n }, (_, i) => {
  const a = a0 + i / n * TAU; return [Math.cos(a) * r, y, -Math.sin(a) * r, spin ? a : 0];
});

// ---------- scene assembly ----------
// Meshes inside a group that never move against each other, merged into one draw per material.
export function bake(g) {
  const by = new Map(), out = group(); g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert();
  g.traverse(m => { if (m.isMesh) (by.get(m.material) || by.set(m.material, []).get(m.material)).push(clean(m.geometry).applyMatrix4(m.matrixWorld.clone().premultiply(inv))); });
  by.forEach((list, m) => put(out, merge(list), m)); return out;
}
// Many copies of one geometry that do move on their own, still a single draw. Move them with setMatrixAt.
export function instances(geo, material, matrices) {
  const o = new THREE.InstancedMesh(geo, material, matrices.length), v = new THREE.Vector3(), P = geo.attributes.position; o.boundingBox = new THREE.Box3();
  matrices.forEach((m, i) => { o.setMatrixAt(i, m); for (let k = 0; k < P.count; k++) o.boundingBox.expandByPoint(v.fromBufferAttribute(P, k).applyMatrix4(m)); });
  o.boundingSphere = o.boundingBox.getBoundingSphere(new THREE.Sphere()); return o;
}
export const group = (...kids) => { const g = new THREE.Group(); kids.length && g.add(...kids); return g; };
export function put(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, material); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); parent.add(o); return o;
}
// Hex-socket cap screw; the head sits on y = 0, the thread points down.
export function capScrew(r, len, material) {
  const g = group(), hr = r * 1.65, hh = r * 1.7, hex = ringOf(6, r * .95);
  put(g, plate(circle(hr, polyPath(hex)), hh * .55, { bevel: r * .14, curve: 20 }), material, 0, hh * .725);
  put(g, cyl(hr, hh * .5, 0, { seg: 32, chamfer: .005 }), material, 0, hh * .25);
  const pitch = r * .34, p = [[0, 0]];
  for (let y = 0; y > -len + pitch; y -= pitch) p.push([r * .84, y], [r, y - pitch / 2]);
  p.push([r * .7, -len], [0, -len]);
  put(g, lathe(p.reverse(), { seg: 20, chamfer: 0 }), material);
  return g;
}
export function screws(r, len, material, places) {
  const proto = capScrew(r, len, material), g = group();
  put(g, copies(merge(proto.children.map(c => { c.updateMatrix(); return clean(c.geometry).applyMatrix4(c.matrix); })), places), material);
  return g;
}
// Deep-groove ball bearing. Returns { g, inner, cage } so the object can spin it properly.
export function bearing(ri, ro, w, n = 9, { shield = false } = {}) {
  const g = group(), t = ro - ri, rm = (ri + ro) / 2, br = t * .27, S = M.polished({ roughness: .2 });
  const outer = group(), inner = group(), cage = group(); g.add(outer, inner, cage);
  const arcP = (from, to, k) => Array.from({ length: 7 }, (_, i) => { const a = from + (to - from) * i / 6; return [rm + Math.cos(a) * br * 1.04 * k, Math.sin(a) * br * 1.04]; });
  put(outer, lathe([[ro - t * .24, -w / 2], [ro, -w / 2], [ro, w / 2], [ro - t * .24, w / 2], ...arcP(.85, -.85, 1)], { closed: true, chamfer: t * .05 }), S);
  put(inner, lathe([[ri, -w / 2], [ri + t * .24, -w / 2], ...arcP(-.85, .85, -1), [ri + t * .24, w / 2], [ri, w / 2]], { closed: true, chamfer: t * .05 }), S);
  put(cage, copies(ball(br), around(n, rm)), M.polished({ roughness: .06 }));
  put(cage, cyl(rm + t * .06, w * .3, rm - t * .06, { chamfer: .004 }), M.brass({ roughness: .4 }));
  if (shield) for (const s of [-1, 1]) put(outer, cyl(ro - t * .2, w * .04, ri + t * .27, { chamfer: .003 }), M.darkSteel(), 0, s * w * .42);
  return { g, inner, outer, cage };
}
// A point of light: a small bright core that blooms, with a painted glow for when bloom is off.
// `lamp` means something else in the model already is the light source, so no core is needed.
export function halo(size, color, { lamp = false, core = .035 } = {}) {
  const map = canvasTexture('halo', 128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.18, 'rgba(255,255,255,.55)'); q.addColorStop(.5, 'rgba(255,255,255,.12)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); s.isMesh = false; s.userData.core = lamp || put(s, ball(core / size, 14), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false, depthTest: false })); return s;
}
// A visible beam of light: a soft solid of revolution from [radius, y] points. It is bright where the light has the
// longest way through it and fades at its rim, like a beam in slightly dusty air. The caller moves the dust with `u.t`.
export function beam(points, color, strength = .3, soft = [.25, 1.1]) {
  const y = points.map(p => p[1]), m = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, s: { value: strength }, t: { value: 0 }, ends: { value: new THREE.Vector2(Math.min(...y), Math.max(...y)) }, soft: { value: new THREE.Vector2(...soft) } },
    transparent: true, depthWrite: false, toneMapped: false, // adds light and covers nothing, also over the page behind the canvas
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec3 n, e, p; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -q.xyz; p = position; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform vec3 c; uniform float s, t; uniform vec2 ends, soft; varying vec3 n, e, p;
      float h(vec3 q) { return fract(sin(dot(q, vec3(12.99, 78.23, 37.72))) * 43758.5); }
      float dust(vec3 q) { vec3 i = floor(q), f = fract(q); f *= f * (3. - 2. * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
      void main() {
        float through = clamp(dot(normalize(n), normalize(e)), 0., 1.), d = .72 + .56 * dust(p * 2.6 + vec3(t * .12, -t * .2, t * .07));
        float fade = smoothstep(ends.x - .01, ends.x + soft.x, p.y) * (1. - smoothstep(ends.y - soft.y, ends.y + .01, p.y));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * s * through * through * d * fade, 0.);
      }` });
  const o = new THREE.Mesh(lathe(points, { seg: 48, chamfer: 0 }), m); o.u = m.uniforms; return o;
}
// A flat strip wound in the XZ plane that can change shape every frame. set(i => [angle, radius, thickness]).
export function ribbon(n, h) {
  const g = new THREE.BufferGeometry(), p = new Float32Array((n + 1) * 12), q = new Float32Array(p.length), idx = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, b, a + 4, b, b + 4, a + 4); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setIndex(idx);
  return { g, set(f) {
    for (let i = 0; i <= n; i++) {
      const [a, r, w] = f(i), c = Math.cos(a), s = -Math.sin(a);
      for (let j = 0; j < 4; j++) { const o = (i * 4 + j) * 3, out = j === 1 || j === 2, up = j < 2, R = out ? r + w : r, d = out ? .8 : -.8; p[o] = c * R; p[o + 1] = up ? h / 2 : -h / 2; p[o + 2] = s * R; q[o] = c * d; q[o + 1] = up ? .6 : -.6; q[o + 2] = s * d; }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; if (!g.boundingSphere) g.computeBoundingSphere();
  } };
}
// Curved arrow that shows a direction of rotation about y.
export function spinArrow(r, color = 0xffb35c, sweep = 4.4, thick = .022) {
  const g = group(), m = M.glow(color, .85), pts = Array.from({ length: 40 }, (_, i) => { const a = i / 39 * sweep; return [Math.cos(a) * r, 0, -Math.sin(a) * r]; });
  put(g, wire(pts, thick, { seg: 80, sides: 8 }), m);
  const c = put(g, new THREE.ConeGeometry(thick * 3.6, thick * 10, 16), m, Math.cos(sweep) * r, 0, -Math.sin(sweep) * r);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-Math.sin(sweep), 0, -Math.cos(sweep)));
  return g;
}
export function arrow(from, to, color = 0xffb35c, thick = .022) {
  const g = group(), m = M.glow(color, .85), a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), l = d.length();
  put(g, new THREE.CylinderGeometry(thick, thick, l, 8), m, 0, l / 2);
  put(g, new THREE.ConeGeometry(thick * 3.6, thick * 10, 16), m, 0, l);
  g.position.copy(a); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return g;
}
export const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smoothstep = THREE.MathUtils.smoothstep;
