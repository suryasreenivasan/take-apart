// Mechanical watch movement: 18,000 beats an hour, real tooth counts, a working lever escapement.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const P = (x, a, r) => [x[0] + Math.cos(a) * r, x[1] + Math.sin(a) * r], deg = Math.PI / 180;
// Pivot positions in the plane of the plate (x, y up the page; y = -z in the scene)
const C = [0, 0], B = P(C, 150 * deg, 1.38), T = P(C, 60 * deg, .9), F = P(T, -20 * deg, .765), E = P(F, -95 * deg, .726);
const LINE = -100 * deg, RE = .42, FK = P(E, LINE, RE / Math.cos(30 * deg)), BAL = P(FK, LINE, .62);
const at = (p, y) => [p[0], y, -p[1]];

export default { build() {
  const gilt = M.gold({ color: 0xd9b468, roughness: .3 }), pol = M.polished(), ruby = M.ruby(), blue = M.polished({ color: 0x1c2f8c, roughness: .2 });
  const plateMat = (finish, rep, o) => M.polished({ color: 0xb9b6af, roughness: .62, ...o, map: K.tex[finish](rep), roughnessMap: K.tex[finish](rep), bumpMap: K.tex[finish](rep), bumpScale: .3 });
  const jewel = (g, p, y, r = .1) => { put(g, K.lathe([[.025, -.03], [r, -.03], [r, .03], [.05, .03]], { closed: true, seg: 32, chamfer: .012 }), ruby, ...at(p, y)); put(g, K.cyl(r + .035, .05, r, { seg: 36, chamfer: .01 }), gilt, ...at(p, y)); };
  const screw = (g, p, y, r = .1, m = blue) => { const s = group(); put(s, K.cyl(r, .07, 0, { seg: 32, chamfer: .015 }), m); put(s, K.box(r * 1.8, .02, r * .28, .003), M.black({ color: 0x050608 }), 0, .03, 0); s.position.set(...at(p, y)); s.rotation.y = p[0] * 7; g.add(s); };
  const spoked = (n, m, h, hub, spokes = 5) => {
    const R = n * m / 2, ro = R - m * 2.6, w = .05 * R + .012, holes = [];
    for (let i = 0; i < spokes; i++) {
      const a = i / spokes * TAU, b = a + TAU / spokes, d0 = Math.asin(w / hub), d1 = Math.asin(w / ro), pts = [];
      for (let k = 0; k <= 4; k++) pts.push(P(C, a + d0 + (b - a - 2 * d0) * k / 4, hub));
      for (let k = 12; k >= 0; k--) pts.push(P(C, a + d1 + (b - a - 2 * d1) * k / 12, ro));
      holes.push(K.polyPath(pts));
    }
    return K.gear(n, m, h, holes, { bevel: .006 });
  };
  const arbor = (g, y0, y1, r = .035) => put(g, K.shaft([[r * .5, .06], [r, y1 - y0 - .12], [r * .5, .06]], y0, { seg: 20, chamfer: .006 }), pol);

  // --- gear train ---
  const train = group(), wheel = (p) => { const g = group(); g.position.set(...at(p, 0)); return g; };
  const centre = wheel(C), third = wheel(T), fourth = wheel(F); train.add(centre, third, fourth);
  put(centre, K.gear(12, .03, .2), pol, 0, .13); put(centre, spoked(80, .02, .045, .16), gilt, 0, .4); arbor(centre, -.2, .8, .05);
  put(third, K.gear(10, .02, .14), pol, 0, .4); put(third, spoked(75, .018, .04, .13), gilt, 0, .62); arbor(third, -.08, .8);
  put(fourth, K.gear(10, .018, .12), pol, 0, .62); put(fourth, spoked(80, .0165, .04, .13), gilt, 0, .22); arbor(fourth, -.08, .8);

  // --- barrel and mainspring ---
  const barrel = group(), drum = group(); barrel.add(drum); drum.position.set(...at(B, 0));
  put(drum, K.gear(80, .03, .09, [], { bevel: .01 }), gilt, 0, .1);
  put(drum, K.cyl(1.07, .2, 1.0, { seg: 96, chamfer: .012 }), gilt, 0, .21);
  const coil = Array.from({ length: 420 }, (_, i) => { const k = i / 419, a = k * 9 * TAU, r = .22 + .74 * Math.pow(k, .8); return [Math.cos(a) * r, Math.sin(a) * r]; });
  const strip = K.poly([...coil.map(p => p), ...coil.map(([x, y]) => { const l = Math.hypot(x, y); return [x * (1 - .022 / l), y * (1 - .022 / l)]; }).reverse()]);
  put(drum, K.plate(strip, .15, { bevel: 0, crease: .8 }), M.polished({ color: 0xaeb9cf, roughness: .24 }), 0, .225);
  put(drum, K.shaft([[.06, .1], [.2, .3], [.1, .44]], -.08, { seg: 32 }), pol);

  // --- escapement ---
  const escape = group(), ew = wheel(E); escape.add(ew);
  const tooth = []; // club teeth that lean forward
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; tooth.push(P(C, a - .21, .3), P(C, a - .07, .315), P(C, a + .0, RE * .985), P(C, a + .075, RE), P(C, a + .035, RE * .9), P(C, a + .06, .305)); }
  const eh = [0, 1, 2, 3].map(i => K.circlePath(.075, ...P(C, i * TAU / 4 + .3, .18)));
  put(ew, K.plate(K.poly(tooth, ...eh), .05, { bevel: .006, crease: .4 }), pol, 0, .5); put(ew, K.gear(8, .0165, .16), pol, 0, .22); arbor(ew, -.08, .8, .03);

  const fork = group(), lever = group(); fork.add(lever); lever.position.set(...at(FK, 0));
  const D = LINE, back = D + Math.PI, lp = r => [Math.cos(D) * r, Math.sin(D) * r];
  const armTip = s => { const q = P(E, LINE + s * 30 * deg, RE + .015); return [q[0] - FK[0], q[1] - FK[1]]; }, bar = (a, b, w0, w1) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; return K.poly([P(a, t, w0), P(a, t + Math.PI, w0), P(b, t + Math.PI, w1), P(b, t, w1)]); };
  for (const s of [-1, 1]) {
    const q = armTip(s), dir = Math.atan2(q[1], q[0]);
    put(lever, K.plate(bar([0, 0], P(q, dir, .02), .055, .038), .05, { bevel: .008 }), pol, 0, .5);
    const j = put(lever, K.box(.055, .06, .15, .006), ruby, ...at(P(q, back + Math.PI, .015), .5)); j.rotation.y = back + s * .16 + Math.PI / 2;
  }
  put(lever, K.plate(bar([0, 0], lp(.42), .045, .026), .05, { bevel: .008 }), pol, 0, .5);
  for (const s of [-1, 1]) put(lever, K.plate(bar(P(lp(.4), D + Math.PI / 2, s * .022), P(lp(.53), D + Math.PI / 2, s * .06), .02, .012), .05, { bevel: .005 }), pol, 0, .5);
  put(lever, K.cyl(.075, .07, 0, { seg: 28 }), pol, 0, .5); arbor(lever, .2, .74, .025);

  // --- balance wheel and hairspring ---
  const balance = group(), bw = wheel(BAL); balance.add(bw);
  put(bw, K.cyl(.95, .11, .84, { seg: 120, chamfer: .014 }), gilt, 0, .86);
  for (let i = 0; i < 3; i++) put(bw, K.box(.88, .05, .07, .012), gilt, Math.cos(i * TAU / 3) * .43, .86, -Math.sin(i * TAU / 3) * .43, 0, i * TAU / 3);
  put(bw, K.copies(K.shaft([[.028, .05], [.045, .05]], 0, { seg: 18, chamfer: .008 }), K.around(12, .94, .86, .26).map(([x, y, z, a]) => [x, y, z, a, 0, -Math.PI / 2])), gilt);
  arbor(bw, .3, 1.3, .04); put(bw, K.cyl(.13, .04, 0, { seg: 40 }), pol, 0, .62); put(bw, K.cyl(.09, .07, 0, { seg: 28 }), pol, 0, 1.0);
  put(bw, K.cyl(.02, .16, 0, { seg: 16, chamfer: .004 }), ruby, Math.cos(back) * .1, .53, -Math.sin(back) * .1);
  const hair = group(); hair.position.set(...at(BAL, 1.02)); balance.add(hair);
  const hairMat = blue, turns = 9; let hairMesh = put(hair, new K.THREE.BufferGeometry(), hairMat);
  const HN = 640, hp = new Float32Array((HN + 1) * 4 * 3), hi = [];
  for (let i = 0; i < HN; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; hi.push(a, b, a + 4, b, b + 4, a + 4); }
  hairMesh.geometry.setAttribute('position', new K.THREE.BufferAttribute(hp, 3)); hairMesh.geometry.setAttribute('normal', new K.THREE.BufferAttribute(new Float32Array(hp.length), 3)); hairMesh.geometry.setIndex(hi);
  // The inner end turns with the balance, the outer end is pinned: coils breathe in and out.
  const breathe = th => {
    for (let i = 0; i <= HN; i++) {
      const k = i / HN, a = back + k * turns * TAU + th * (1 - k), r = .09 + .56 * k * (1 + .1 * Math.sin(Math.PI * k) * -Math.sign(th) * Math.min(1, Math.abs(th) / 4));
      const c = Math.cos(a), s = -Math.sin(a), n = hairMesh.geometry.attributes.normal.array;
      [[r, .035], [r + .012, .035], [r + .012, -.035], [r, -.035]].forEach(([q, y], j) => { const o = (i * 4 + j) * 3; hp[o] = c * q; hp[o + 1] = y; hp[o + 2] = s * q; const f = j === 1 || j === 2 ? .8 : -.8; n[o] = c * f; n[o + 1] = y > 0 ? .6 : -.6; n[o + 2] = s * f; });
    }
    hairMesh.geometry.attributes.position.needsUpdate = hairMesh.geometry.attributes.normal.needsUpdate = true;
  };
  breathe(0); hairMesh.geometry.computeBoundingSphere();

  // --- plates ---
  const plate = group(), R0 = 3;
  put(plate, K.plate(K.circle(R0, ...[C].map(p => K.circlePath(.1, ...p))), .3, { bevel: .03, curve: 90 }), plateMat('perlage', [.55, .55]), 0, -.17);
  put(plate, K.cyl(R0 + .1, .1, R0 - .1, { seg: 128 }), M.steel({ color: 0xcfcdc8 }), 0, -.26);
  for (const p of [T, F, E, FK]) jewel(plate, p, 0); jewel(plate, BAL, .02, .13); put(plate, K.cyl(1.14, .02, 1.1, { seg: 90, chamfer: .004 }), gilt, ...at(B, -.012));
  const posts = [P(C, 95 * deg, 2.6), P(C, 215 * deg, 2.55), P(C, 20 * deg, 2.55)];
  for (const p of posts) put(plate, K.cyl(.2, .8, 0, { seg: 40 }), M.steel({ color: 0xcfcdc8 }), ...at(p, .38));
  const cockFoot = P(BAL, -45 * deg, 1.28); put(plate, K.cyl(.24, 1.1, 0, { seg: 40 }), M.steel({ color: 0xcfcdc8 }), ...at(cockFoot, .53));

  // --- bridges: a big one over the train, a small cock over the balance ---
  const bridge = group(), Rb = 2.86, Rc = 1.12, ab = Math.atan2(BAL[1], BAL[0]), out = [];
  for (let i = 0; i <= 90; i++) out.push(P(C, ab + .62 + (TAU - 1.24) * i / 90, Rb));
  for (let i = 0; i <= 40; i++) out.push(P(BAL, ab - 80 * deg - 200 * deg * i / 40, Rc)); // room for the balance to swing
  const win = (p, r) => K.circlePath(r, ...p);
  const stripes = plateMat('stripes', [1.4, 1.4], { color: 0xc6c3bc });
  put(bridge, K.plate(K.poly(out, win(P(T, 95 * deg, .32), .28), win(P(C, -110 * deg, .5), .3), win(P(F, 30 * deg, .42), .2)), .16, { bevel: .03, curve: 40, crease: .5 }), stripes, 0, .86);
  for (const p of [C, T, F, E]) { if (Math.hypot(p[0] - BAL[0], p[1] - BAL[1]) > Rc + .1) jewel(bridge, p, .93, p === C ? .13 : .1); }
  for (const p of posts) screw(bridge, p, .97, .14);
  const cock = K.poly([P(cockFoot, 45 * deg, .34), P(cockFoot, 0, .36), P(cockFoot, -45 * deg, .36), P(cockFoot, -90 * deg, .36), P(cockFoot, -135 * deg, .34), P(BAL, -160 * deg, .26), P(BAL, 170 * deg, .27), P(BAL, 135 * deg, .28), P(BAL, 100 * deg, .27), P(BAL, 70 * deg, .26)]);
  put(bridge, K.plate(cock, .16, { bevel: .03, crease: .7 }), stripes, 0, 1.36); jewel(bridge, BAL, 1.43, .12); screw(bridge, cockFoot, 1.47, .15);

  // --- winding work: ratchet wheel, crown wheel, stem and crown ---
  const wind = group(), ratchet = wheel(B), crownP = P(B, 185 * deg, .98), crownW = wheel(crownP); wind.add(ratchet, crownW);
  put(ratchet, K.gear(44, .032, .08, [], { bevel: .012 }), M.steel({ color: 0xd8d6d0, roughness: .34 }), 0, 1.0); put(ratchet, K.cyl(.16, .08, 0, { seg: 40 }), pol, 0, 1.06); screw(ratchet, [0, 0], 1.12, .11);
  put(crownW, K.gear(17, .032, .08, [], { bevel: .012 }), M.steel({ color: 0xd8d6d0, roughness: .34 }), 0, 1.0); screw(crownW, [0, 0], 1.06, .09);
  const stem = group(); stem.position.set(-3.0, .62, -crownP[1]); stem.rotation.z = Math.PI / 2; wind.add(stem);
  put(stem, K.shaft([[.05, .5], [.09, .3], [.06, .35]], -.8, { seg: 28 }), pol);
  put(stem, K.plate(K.poly(K.gearPoints(28, .036, {})), .3, { bevel: .04, crease: .5 }), M.gold({ color: 0xd9b468 }), 0, .5); put(stem, K.cyl(.4, .36, 0, { chamfer: .06 }), M.gold({ color: 0xd9b468 }), 0, .5);

  // --- dial and hands, facing the other way ---
  const face = group(), dial = M.gloss(0x24407e, { metalness: .55, roughness: .36 });
  put(face, K.plate(K.circle(2.96, K.circlePath(.09)), .07, { bevel: .015, curve: 90 }), dial, 0, -.42);
  put(face, K.copies(K.box(.42, .05, .07, .012), K.around(12, 2.48, -.47).filter((_, i) => i % 3)), pol); put(face, K.copies(K.box(.55, .06, .14, .015), K.around(4, 2.42, -.475)), pol);
  put(face, K.copies(K.box(.1, .012, .018, .003), K.around(60, 2.82, -.459)), M.gloss(0xe8e6df));
  const hand = (len, w, y, m = pol) => { const g = group(); put(g, K.plate(K.poly([[-.35, -w * .5], [-.35, w * .5], [0, w], [len * .7, w * .75], [len, .012], [len, -.012], [len * .7, -w * .75], [0, -w]]), .03, { bevel: .008 }), m, 0, y); put(g, K.cyl(w * 1.5, .045, 0, { seg: 28 }), m, 0, y); face.add(g); return g; };
  const hh = hand(1.45, .1, -.53), mh = hand(2.3, .075, -.58), sh = hand(2.5, .022, -.63, M.gloss(0xd8572a));
  put(face, K.shaft([[.05, .3]], -.66, { seg: 24 }), pol);

  const fx = { barrel: K.spinArrow(1.3, 0xffb35c, 3.2) }; fx.barrel.position.set(...at(B, .5));
  const BEATS = 1.6; // beats per second on screen; the real one makes five
  return {
    wide: [.0, 0, -Math.PI / 2 + .35, Math.PI / 2], tall: [.35, 0, 0, Math.PI / 2], view: [.5, .4, 1], tallView: [.35, .7, 1],
    parts: [
      { id: 'dial', obj: face, explode: [0, -2.9, 0], view: [-1, .12, .5], frame: [] },
      { id: 'plate', obj: plate, explode: [0, -1.2, 0], win: [.1, .9], view: [1, .5, .7] },
      { id: 'barrel', obj: barrel, explode: [0, 1.2, 0], win: [.1, .85], fx: fx.barrel, with: { train: .25 }, view: [1, .35, .6] },
      { id: 'train', obj: train, explode: [0, 2.6, 0], win: [.1, .85], with: { barrel: .2, escape: .3 }, view: [1, .4, .7] },
      { id: 'escape', obj: escape, explode: [0, 3.7, 0], win: [.05, .9], with: { fork: 1, train: .12 }, frame: ['fork'], view: [1, .28, .35] },
      { id: 'fork', obj: fork, explode: [0, 4.5, 0], win: [.05, .9], with: { escape: 1, balance: .14 }, frame: ['escape'], view: [1, .28, .35] },
      { id: 'balance', obj: balance, explode: [0, 5.7, 0], with: { fork: .5, escape: .3 }, view: [1, .4, .6] },
      { id: 'bridge', obj: bridge, explode: [0, 8.0, 0], view: [1, .45, .7] },
      { id: 'winding', obj: wind, explode: [0, 9.6, 0], with: { barrel: .3 }, view: [1, .5, .8] },
    ],
    update(t, focus) {
      const n = t * BEATS + .5, k = Math.floor(n), f = n - k, th = Math.sin(Math.PI * n) * 3.4;
      // just after the balance swings through the middle, the fork flips and one tooth escapes
      const go = K.smoothstep(f, 0, .09), beat = k - 1 + go, sgn = k % 2 ? 1 : -1;
      bw.rotation.y = th; breathe(th);
      lever.rotation.y = -sgn * .085 * (2 * go - 1);
      const step = 12 * deg, eAng = LINE + 30 * deg + beat * step;
      ew.rotation.y = eAng; const f4 = -beat * step / 10;
      fourth.rotation.y = f4; third.rotation.y = -f4 / 7.5; centre.rotation.y = f4 / 60; drum.rotation.y = -f4 / 400;
      if (focus === 'barrel') { drum.rotation.y = -t * .12; centre.rotation.y = K.mesh(80, drum.rotation.y, 12, 150 * deg - Math.PI); third.rotation.y = -centre.rotation.y * 8; }
      if (focus === 'train') { const c = t * .05; centre.rotation.y = c; third.rotation.y = -c * 8; fourth.rotation.y = c * 60; drum.rotation.y = -c * .15; ew.rotation.y = -c * 600; }
      const w = focus === 'winding' ? t * 1.2 : 0; stem.rotation.x = 0; stem.children.forEach(c => c.rotation.y = w * 1.4); crownW.rotation.y = w; ratchet.rotation.y = -w * 17 / 44;
      const noon = Math.PI / 2, min = 9 + t * .01; // twelve o'clock points to -z, three o'clock to the crown
      mh.rotation.y = noon + min / 60 * TAU; hh.rotation.y = noon + (10 + min / 60) / 12 * TAU; sh.rotation.y = noon + (35 + beat / 5) / 60 * TAU;
    },
  };
} };
