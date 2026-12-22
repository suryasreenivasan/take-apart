// Small quadcopter. Y is up, the camera looks towards +Z.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const MX = 2.05, MZ = 1.75, PR = 1.42, SPOTS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

// Twisted three-blade propeller. dir = +1 turns counter-clockwise seen from above.
function propeller(dir) {
  const blades = [];
  for (let b = 0; b < 3; b++) {
    const rings = [];
    for (let i = 0; i <= 26; i++) {
      const k = i / 26, r = .13 + (PR - .13) * k, chord = (.15 + .3 * Math.sin(Math.PI * Math.min(1, k * 1.12 + .1)) ** 1.1) * (k > .9 ? Math.sqrt(Math.max(.03, (1 - k) / .1)) : 1), tw = (.62 - .4 * k) * dir, ring = [];
      for (let j = 0; j < 18; j++) { const t = j / 18 * TAU, x = Math.cos(t) * chord / 2 + chord * .08, y = Math.sin(t) * .02 * (1.5 - k) + .035 * (1 - (2 * x / chord) ** 2) * (1 - k * .5) - .01; ring.push([r, y * Math.cos(tw) - x * Math.sin(tw) * -1, (x * Math.cos(tw) + y * Math.sin(tw)) * 1]); }
      rings.push(ring);
    }
    blades.push(K.skin(rings, { crease: 1.2 }).rotateY(b / 3 * TAU));
  }
  return K.merge(blades);
}

export default { build() {
  const carbon = M.carbon({ rep: [1.6, 1.6] }), dark = M.darkSteel(), pol = M.polished(), alu = M.aluminium(), orange = M.anodised(0xd8622e);
  const each = f => SPOTS.forEach(([sx, sz], i) => f(sx * MX, sz * MZ, i, sx, sz));

  // --- frame: lower plate with four arms, upper plate, standoffs, legs ---
  const frame = group(), out = [], w = .2;
  for (const [sx, sz] of SPOTS) { // walk round the X shape, arm by arm
    const c = [sx * MX, -sz * MZ], a = Math.atan2(c[1], c[0]), n = [-Math.sin(a), Math.cos(a)], root = [Math.cos(a) * 1.0, Math.sin(a) * 1.0]; out.push({ a, pts: [[root[0] - n[0] * w * 1.5, root[1] - n[1] * w * 1.5], ...Array.from({ length: 15 }, (_, i) => { const t = a - 1.9 + 3.8 * i / 14; return [c[0] + Math.cos(t) * .36, c[1] + Math.sin(t) * .36]; }), [root[0] + n[0] * w * 1.5, root[1] + n[1] * w * 1.5]] });
  }
  out.sort((p, q) => p.a - q.a); const X = out.flatMap(o => o.pts);
  put(frame, K.plate(K.poly(X, ...SPOTS.map(([sx, sz]) => K.circlePath(.1, sx * MX, -sz * MZ)), K.polyPath([[-.3, -.5], [.3, -.5], [.3, .5], [-.3, .5]])), .11, { bevel: .015, crease: .5 }), carbon);
  put(frame, K.plate(K.roundRect(1.05, 2.5, .2, K.polyPath([[-.28, -.7], [.28, -.7], [.28, -.1], [-.28, -.1]]), K.polyPath([[-.28, .2], [.28, .2], [.28, .8], [-.28, .8]])), .08, { bevel: .012 }), carbon, 0, .78);
  const posts = [[.42, 1.05], [-.42, 1.05], [.42, -1.05], [-.42, -1.05]]; put(frame, K.copies(K.cyl(.065, .7, 0, { seg: 6, chamfer: .01 }), posts.map(([x, z]) => [x, .4, z])), orange); frame.add(K.screws(.04, .1, dark, posts.map(([x, z]) => [x, .82, z])));
  each((x, z) => { put(frame, K.shaft([[.05, .14], [.09, .62]], -.76, { chamfer: .03, seg: 28 }), M.rubber(), x, 0, z); });

  const motors = group(), bells = [], arrows = group();
  each((x, z, i) => {
    const m = group(); m.position.set(x, .06, z); motors.add(m); const bell = group(); m.add(bell); bells.push(bell);
    put(m, K.cyl(.3, .06, .08, { chamfer: .015 }), alu, 0, .03); put(m, K.cyl(.12, .3, .06, { chamfer: .01 }), alu, 0, .2);
    put(m, K.copies(K.box(.13, .22, .055, .01), K.around(9, .175, .2)), M.brushed({ color: 0x8b8e94 })); put(m, K.copies(K.merge([0, 1, 2, 3].map(k => { const g = new K.THREE.TorusGeometry(.075, .014, 6, 18); g.scale(.62, 1.5, 1); g.rotateY(Math.PI / 2); g.translate(-.045 + k * .03, 0, 0); return g; })), K.around(9, .185, .2)), M.enamelWire());
    put(bell, K.cyl(.335, .25, .305, { chamfer: .012, seg: 80 }), M.steel({ color: 0x9fa3a9 }), 0, .21); put(bell, K.copies(K.box(.025, .22, .12, .004), K.around(14, .292, .21)), M.polished({ color: 0xc8ccd6 }));
    const s = new K.THREE.Shape(); s.absarc(0, 0, .335, 0, TAU, false); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .12, b = a + TAU / 6 - .24, h = new K.THREE.Path(); h.absarc(0, 0, .28, a, b, false); h.absarc(0, 0, .14, b, a, true); s.holes.push(h); }
    put(bell, K.plate(s, .05, { bevel: .012, curve: 40 }), orange, 0, .36); put(bell, K.shaft([[.05, .36], [.045, .1]], .1, { seg: 24, chamfer: .01 }), pol);
    const ar = K.spinArrow(.52, i % 2 ? 0x7fc4ff : 0xffb35c, 4.4, .02); ar.scale.z = i % 2 ? -1 : 1; ar.position.set(x, .3, z); arrows.add(ar);
  });

  const props = group(), spin = [], gA = propeller(1), gB = propeller(-1), pm = M.clear(0x2b2e34, .93, { side: K.THREE.DoubleSide, roughness: .3 }), po = M.clear(0xc9561f, .93, { side: K.THREE.DoubleSide, roughness: .3 }), wash = group();
  each((x, z, i, sx, sz) => {
    const p = group(); p.position.set(x, .53, z); props.add(p); spin.push(p); const m = sz > 0 ? po : pm;
    put(p, i % 2 ? gB : gA, m); put(p, K.cyl(.15, .13, .05, { chamfer: .02, seg: 48 }), m); put(p, K.cyl(.1, .07, 0, { seg: 6, chamfer: .012 }), alu, 0, .1); put(p, K.ball(.06), alu, 0, .14);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; wash.add(K.arrow([x + Math.cos(a) * .8, .2, z + Math.sin(a) * .8], [x + Math.cos(a) * .8, -.9, z + Math.sin(a) * .8], 0x7fc4ff, .015)); }
    wash.add(K.arrow([x, .8, z], [x, 1.7, z], 0xffb35c, .03));
  });

  // --- electronics ---
  const pcbM = c => M.gloss(c, { roughness: .42, clearcoat: .3 }), gold = M.gold({ roughness: .3 }), chipM = M.plastic(0x141518, { roughness: .45 });
  const stack = (g, y, c) => { put(g, K.plate(K.roundRect(.92, .92, .1, ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => K.circlePath(.05, a * .37, b * .37))), .04, { bevel: .005 }), pcbM(c), 0, y); put(g, K.copies(K.cyl(.075, .045, .05, { seg: 24, chamfer: .003 }), [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * .37, y, b * .37])), gold); };
  const fc = group(), board = group(); fc.add(board); stack(board, .52, 0x14161b);
  const chip = (g, x, y, z, s, d = s) => { put(g, K.box(s, .035, d, .006), chipM, x, y, z); put(g, K.copies(K.box(.012, .01, d + .04, .002), Array.from({ length: Math.floor(s / .028) }, (_, i) => [x - s / 2 + .016 + i * .028, y - .012, z])), pol); };
  chip(board, 0, .557, .04, .26); chip(board, -.24, .555, -.24, .1); chip(board, .22, .555, .26, .14, .1); put(board, K.box(.1, .03, .1, .004), M.gloss(0xd8622e), .24, .555, -.2);
  put(board, K.copies(K.box(.035, .02, .018, .003), Array.from({ length: 26 }, (_, i) => [-.3 + (i * .37 % .6), .55, -.34 + (i * .29 % .68)]).filter(([x, , z]) => Math.abs(x) > .17 || Math.abs(z - .04) > .17)), M.plastic(0xb79668)); put(board, K.box(.2, .07, .14, .015), pol, 0, .57, -.42);
  const led = K.halo(.22, 0x6dff9a); led.position.set(-.3, .56, .3); const fxC = group(led); for (const [rx, rz, c] of [[0, 0, 0xffb35c], [Math.PI / 2, 0, 0x7fc4ff], [0, Math.PI / 2, 0x9dff9a]]) { const a = K.spinArrow(.6, c, 1.9, .009); const h = group(a); h.position.y = .52; h.rotation.set(rx, 0, rz); fxC.add(h); }
  const esc = group(); stack(esc, .28, 0x10213d); put(esc, K.copies(K.box(.1, .03, .085, .006), [...Array(24)].map((_, i) => { const s = i >> 2 & 1 ? 1 : -1, r = i >> 3; return [s * (.2 + (i & 1) * .12), .315, -.26 + r * .2 + (i >> 1 & 1) * .1 - .02]; })), chipM); put(esc, K.copies(K.box(.07, .014, .05, .004), [...Array(12)].map((_, i) => [(i % 2 ? 1 : -1) * .43, .305, -.25 + (i >> 1) * .1])), gold); put(esc, K.cyl(.09, .26, 0, { seg: 40, chamfer: .02 }), M.gloss(0x1c3f7a), .1, .32, -.58, Math.PI / 2);
  for (const [s, c] of [[-1, 0xb3261e], [1, 0x15161a]]) put(esc, K.wire([[s * .08, .3, -.42], [s * .1, .3, -.8], [s * .14, .12, -1.2], [s * .1, -.12, -1.55]], .04), M.gloss(c, { roughness: .4 }));
  each((x, z, i, sx, sz) => { for (let k = -1; k <= 1; k++) put(esc, K.wire([[sx * .43, .31, sz * .2 + k * .06], [sx * .7, .16, sz * .58 + k * .05], [sx * MX * .9, .1, sz * MZ * .89 + k * .04]], .018, { seg: 40, sides: 7 }), M.gloss([0x2a2b2f, 0x3a3b40, 0x1c1d20][k + 1], { roughness: .4 })); });

  const canopy = group(), cm = M.gloss(0x3a4048, { roughness: .34, clearcoat: .9, side: K.THREE.DoubleSide });
  put(canopy, K.loft([[1.16, 2.72, .3, .3], [1.24, 2.8, .36, .34], [1.26, 2.82, .4, .6], [1.16, 2.6, .42, .88, 0, -.04], [.86, 2.05, .4, 1.1, 0, -.12], [.5, 1.4, .24, 1.2, 0, -.16], [.1, .8, .05, 1.215, 0, -.18]], { capStart: false, crease: .9 }), cm);
  for (const s of [-1, 1]) put(canopy, K.copies(K.box(.02, .035, .3, .008), [0, 1, 2].map(i => [s * (.632 - i * .012), .5 + i * .085, -.62])), M.black({ color: 0x07080a })); put(canopy, K.box(.08, .02, 1.3, .008), M.gloss(0xd8622e), 0, 1.205, -.14); put(canopy, K.copies(K.cyl(.05, .02, 0, { seg: 28, chamfer: .006 }), [[.633, .42, .9, 0, 0, Math.PI / 2], [-.633, .42, .9, 0, 0, Math.PI / 2]]), dark);

  const battery = group(); put(battery, K.box(.96, .62, 2.1, .09, 5), M.plastic(0x23262c, { roughness: .4 }), 0, -.4); put(battery, K.box(.972, .4, 1.2, .06), M.gloss(0x2d5fa6, { roughness: .42 }), 0, -.4, .1); put(battery, K.box(.98, .06, 1.2, .02), M.gloss(0xd8622e), 0, -.3, .1);
  for (const z of [-.55, .6]) put(battery, K.plate(K.roundRect(1.05, .72, .1, K.polyPath([[-.49, -.32], [.49, -.32], [.49, .32], [-.49, .32]])), .22, { bevel: .01 }).rotateX(Math.PI / 2), M.rubber(), 0, -.4, z);
  for (const [s, c] of [[-1, 0xb3261e], [1, 0x15161a]]) put(battery, K.wire([[s * .15, -.35, -1.04], [s * .16, -.33, -1.3], [s * .1, -.2, -1.5], [s * .07, -.14, -1.62]], .05), M.gloss(c, { roughness: .4 })); put(battery, K.box(.3, .16, .3, .03), M.plastic(0xd9b13a), 0, -.13, -1.72);

  const cam = group(), tilt = group(); tilt.position.set(0, .42, 1.38); cam.add(tilt); put(tilt, K.box(.52, .5, .4, .06, 4), M.black(), 0, 0, 0); put(tilt, K.lathe([[.1, .18], [.21, .18], [.21, .4], [.16, .46], [.1, .4]], { closed: true, seg: 64, chamfer: .015 }), M.black(), 0, 0, 0, Math.PI / 2); put(tilt, K.lens(.155, .06, 0, .04), M.glass(0x9fb4ff, { opacity: .55, iridescence: 1, side: K.THREE.FrontSide }), 0, 0, .4, Math.PI / 2); put(tilt, K.cyl(.15, .02), M.black({ color: 0x030304 }), 0, 0, .3, Math.PI / 2);
  for (const s of [-1, 1]) { put(cam, K.plate(K.roundRect(.62, .5, .1, K.circlePath(.05, .12, 0)), .05, { bevel: .01 }).rotateZ(Math.PI / 2), orange, s * .3, .42, 1.28); put(cam, K.cyl(.065, .05, 0, { seg: 6, chamfer: .01 }), dark, s * .345, .42, 1.38, 0, 0, Math.PI / 2); } put(cam, K.wire([[0, .3, 1.2], [.06, .3, .95], [0, .45, .7]], .03), M.gloss(0x2a2b2f));
  const cone = group(); { const g = new K.THREE.ConeGeometry(.5, .95, 4, 1, true); g.rotateY(Math.PI / 4); g.translate(0, -.475, 0); g.rotateX(-Math.PI / 2); put(cone, g, M.glow(0x7fc4ff, .09, { side: K.THREE.DoubleSide }), 0, 0, .42); } const fxCam = group(), aim = group(cone); aim.position.copy(tilt.position); fxCam.add(aim);

  return {
    rest: [0, .35, 0], wide: [0, .45, 0], view: [.3, .5, 1], tallView: [.35, .55, 1],
    parts: [
      { id: 'props', obj: props, explode: [0, 1.9, 0], fx: wash, with: { motors: .35 }, view: [.3, .55, 1] },
      { id: 'motors', obj: motors, explode: [0, 1.0, 0], win: [.05, .9], fx: arrows, look: [[1.45, 0, 1.2], [2.65, .6, 2.3]], view: [.3, .7, 1] },
      { id: 'canopy', obj: canopy, explode: [0, 3.5, 0], view: [.7, .5, 1] },
      { id: 'controller', obj: fc, explode: [0, 2.3, 0], win: [.1, .95], fx: fxC, view: [.4, .75, 1] },
      { id: 'esc', obj: esc, explode: [0, 1.1, 0], win: [.15, .95], with: { motors: .25 }, view: [.3, .8, 1] },
      { id: 'frame', obj: frame, explode: [0, -.3, 0], win: [.1, .9], view: [.4, .7, 1] },
      { id: 'battery', obj: battery, explode: [0, -1.4, 0], view: [.9, .4, .7] },
      { id: 'camera', obj: cam, explode: [0, .3, 2.0], win: [0, .9], fx: fxCam, view: [.8, .3, 1] },
    ],
    update(t, focus) {
      const v = focus === 'motors' ? 2.4 : focus === 'props' ? 5 : 7; spin.forEach((p, i) => { const a = t * v * (i % 2 ? -1 : 1); p.rotation.y = a; bells[i].rotation.y = a; arrows.children[i].rotation.y = a * .5; });
      const lean = focus === 'controller' ? 1 : 0; board.rotation.set(Math.sin(t * 1.3) * .12 * lean, 0, Math.sin(t * 1.9 + 1) * .12 * lean);
      led.material.opacity = Math.sin(t * 6) > 0 ? .9 : .1; tilt.rotation.x = -.25 + (focus === 'camera' ? Math.sin(t * .9) * .3 : 0); aim.rotation.x = tilt.rotation.x;
    },
  };
} };
