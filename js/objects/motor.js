// Brushed DC motor with a five-arm rotor. The shaft runs along Y, with the output end at the top.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const N = 5;

export default { build() {
  const steel = M.steel(), pol = M.polished(), zinc = M.brushed({ color: 0xb4b8be, roughness: .4 });
  const sector = (ri, ro, a, b, o = 0) => { const s = new K.THREE.Shape(); s.absarc(0, 0, ro, a, b, false); s.absarc(0, 0, ri, b, a, true); return s; };

  // case, with two cooling windows
  const can = group();
  put(can, K.lathe([[1.62, -1.5], [1.74, -1.5], [1.74, 1.42], [1.66, 1.5], [1.3, 1.5], [1.3, 1.42], [1.58, 1.4], [1.62, 1.34]], { closed: true, seg: 128, chamfer: .03 }), zinc);
  put(can, K.cyl(1.76, .16, 1.73, { seg: 128, chamfer: .012 }), zinc, 0, -1.4); put(can, K.box(.03, 1.9, .02, .005), M.darkSteel(), 0, .1, 1.742);
  put(can, K.cyl(1.752, .5, 1.735, { seg: 128, chamfer: .004 }), M.gloss(0x20242c, { roughness: .5 }), 0, .55); put(can, K.cyl(1.756, .03, 1.735, { seg: 128, chamfer: .003 }), M.gloss(0xc4502a), 0, .22);

  const magnets = group(), ferrite = M.cast({ color: 0x4a4c52, metalness: .3, roughness: .7 });
  [[0, 0xb23a2c], [Math.PI, 0x2f5fae]].forEach(([a, c]) => {
    put(magnets, K.plate(sector(1.3, 1.6, a - 1.12, a + 1.12), 2.1, { bevel: .03, curve: 60 }), ferrite);
    put(magnets, K.plate(sector(1.285, 1.31, a - 1.05, a + 1.05), 2.0, { bevel: 0, curve: 60 }), M.gloss(c, { roughness: .5, clearcoat: .3 }));
  });
  put(magnets, K.wire([[-.0, -.8, 1.52], [.0, -.2, 1.55], [0, .5, 1.55], [0, .9, 1.52]], .03), pol);

  // rotor
  const core = group(), cr = group(); core.add(cr);
  const pts = [], arm = .17, tip = 1.24, hub = .42;
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, c = Math.cos(a), s = Math.sin(a), P = (x, y) => pts.push([x * c - y * s, x * s + y * c]);
    P(hub, -arm); P(.98, -arm); P(1.04, -.5); for (let k = 0; k <= 10; k++) { const b = -.5 + k * .1; P(Math.cos(b) * tip, Math.sin(b) * tip); } P(1.04, .5); P(.98, arm); P(hub, arm);
  }
  const lam = K.plate(K.poly(pts, K.circlePath(.17)), .072, { bevel: .008, crease: .4 }); put(cr, K.copies(lam, Array.from({ length: 22 }, (_, i) => [0, -.84 + i * .08, 0])), M.brushed({ color: 0x9a9da2, roughness: .42 }));
  put(cr, K.shaft([[.12, .5], [.17, 3.4], [.13, 1.35]], -2.2, { chamfer: .02, seg: 48 }), pol); put(cr, K.box(.05, .5, .22, .01), M.darkSteel(), .115, 2.7, 0);

  const coils = group(), wr = group(), loops = []; coils.add(wr);
  for (let k = 0; k < 9; k++) for (let j = 0; j < 2; j++) {
    const x = .5 + k * .052, w = arm + .045 + j * .05, h = .93 + j * .05, q = .06, p = [];
    for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 3; i++) { const a = (a0 + i / 3) * Math.PI / 2; p.push([x + j * .02, sy * (h - q) + Math.sin(a) * q, sx * (w - q) + Math.cos(a) * q]); }
    loops.push(K.wire(p, .026, { seg: 40, sides: 6, closed: true }));
  }
  const coilGeo = K.merge(loops), coilM = []; for (let i = 0; i < N; i++) { const m = M.enamelWire(); coilM.push(m); put(wr, coilGeo, m, 0, 0, 0, 0, i / N * TAU); }

  const comm = group(), kr = group(); comm.add(kr); put(kr, K.cyl(.36, .62, .18, { chamfer: .02 }), M.plastic(0x2a1712, { roughness: .4 }), 0, -1.36);
  for (let i = 0; i < N; i++) {
    const a = (i + .5) / N * TAU; put(kr, K.plate(sector(.34, .46, a - .58, a + .58), .56, { bevel: .015, curve: 24 }), M.copper({ roughness: .24 }), 0, -1.38);
    put(kr, K.box(.2, .05, .12, .015), M.copper(), Math.cos(a) * .5, -1.08, -Math.sin(a) * .5, 0, a); put(kr, K.ball(.05), pol, Math.cos(a) * .57, -1.05, -Math.sin(a) * .57);
  }

  const brushes = group(), sp = [], fxB = group();
  for (const s of [-1, 1]) {
    put(brushes, K.box(.34, .3, .3, .02), M.cast({ color: 0x2b2c2f, metalness: .4, roughness: .6 }), s * .64, -1.38, 0); put(brushes, K.box(.5, .035, .42, .01), M.brass(), s * .95, -1.2, 0); put(brushes, K.box(.5, .035, .42, .01), M.brass(), s * .95, -1.56, 0); for (const z of [-1, 1]) put(brushes, K.box(.5, .34, .035, .01), M.brass(), s * .95, -1.38, z * .195);
    const g = K.spring(.09, .016, 6, .42, { seg: 18 }); g.rotateZ(-Math.PI / 2 * s); put(brushes, g, pol, s * .81, -1.38, 0); put(brushes, K.box(.04, .36, .42, .01), M.brass(), s * 1.22, -1.38, 0);
    put(brushes, K.wire([[s * .72, -1.52, .05], [s * .9, -1.72, .12], [s * 1.15, -1.78, .1], [s * 1.2, -1.6, 0]], .022), M.copper());
    const h = K.halo(.5, 0x9fc8ff); h.position.set(s * .47, -1.38, .1); fxB.add(h); sp.push(h);
  }

  const back = group(), ny = M.plastic(0x1f2126, { roughness: .46 });
  put(back, K.plate(K.circle(1.72, K.circlePath(.3), ...K.ringOf(4, 1.12, TAU / 8).map(p => K.circlePath(.2, ...p))), .16, { bevel: .03, curve: 80 }), ny, 0, -1.98); put(back, K.cyl(1.6, .34, 1.48, { seg: 110, chamfer: .02 }), ny, 0, -1.76); put(back, K.cyl(.42, .4, .3, { chamfer: .03 }), ny, 0, -2.14); put(back, K.cyl(.3, .36, .125, { chamfer: .02 }), M.bronze(), 0, -2.14);
  for (const s of [-1, 1]) { put(back, K.wall(K.roundRect(.3, .7, .05, K.circlePath(.07, 0, -.18)), .05, { bevel: .01 }), M.gold({ color: 0xd8b065, roughness: .3 }), s * 1.0, -2.38, 0); put(back, K.box(.44, .14, .2, .03), ny, s * 1.0, -2.08, 0); }

  const front = group(), br = K.bearing(.135, .44, .24, 8); br.g.position.y = 1.72; front.add(br.g);
  put(front, K.lathe([[.45, 1.52], [1.72, 1.52], [1.72, 1.62], [1.6, 1.68], [.72, 1.7], [.66, 1.9], [.45, 1.9], [.45, 1.84]], { closed: true, seg: 128, chamfer: .025 }), M.aluminium({ roughness: .42 }));
  front.add(K.screws(.07, .3, M.darkSteel(), K.around(3, 1.2, 1.69, .4))); put(front, K.copies(K.cyl(.1, .012, .06, { seg: 28, chamfer: .003 }), K.around(3, 1.0, 1.7, .4 + TAU / 6)), steel);

  // straight field lines from north to south, and the turning force on the coils
  const fxField = group(), fa = []; for (const z of [-.7, -.23, .23, .7]) for (const y of [-.55, .55]) { const a = K.arrow([1.12, y, z], [-1.0, y, z], 0xffb35c, .016); fxField.add(a); }
  const fxRet = group(); for (const s of [-1, 1]) for (const y of [-.7, 0, .7]) { const p = Array.from({ length: 30 }, (_, i) => { const a = .5 + i / 29 * 2.14; return [Math.cos(a) * 1.9 * -1, y, Math.sin(a) * 1.9 * s]; }); put(fxRet, K.wire(p, .016), M.glow(0xffb35c, .85)); const c = put(fxRet, new K.THREE.ConeGeometry(.06, .16, 14), M.glow(0xffb35c, .85), p[29][0], y, p[29][2]); c.quaternion.setFromUnitVectors(new K.THREE.Vector3(0, 1, 0), new K.THREE.Vector3(...p[29]).sub(new K.THREE.Vector3(...p[28])).normalize()); }
  const spin = K.spinArrow(1.5); spin.position.y = 1.15; const hot = new K.THREE.Color(0xff5a14); void fa;

  return {
    wide: [0, 0, -Math.PI / 2], tall: [0, 0, 0], view: [.6, .42, 1], tallView: [.6, .45, 1],
    parts: [
      { id: 'front', obj: front, explode: [0, 7.4, 0], view: [1, .4, .8] },
      { id: 'can', obj: can, explode: [0, 4.3, 0], win: [0, .9], with: { magnets: .3 }, fx: fxRet, view: [.8, .5, 1] },
      { id: 'magnets', obj: magnets, explode: [0, 1.6, 0], win: [.05, .95], fx: fxField, with: { core: .18 }, view: [1, .45, .6] },
      { id: 'core', obj: core, explode: [0, -1.8, 0], win: [.1, .9], view: [.7, .4, 1] },
      { id: 'coils', obj: coils, explode: [0, -4.3, 0], win: [.05, .95], with: { core: .45, magnets: .16 }, fx: spin, view: [1, .4, .7] },
      { id: 'commutator', obj: comm, explode: [0, -5.2, 0], win: [.05, .95], with: { brushes: 1, coils: .3 }, frame: ['brushes'], view: [.75, .35, 1] },
      { id: 'brushes', obj: brushes, explode: [0, -6.6, 0], with: { commutator: 1 }, fx: fxB, view: [-.4, .5, 1] },
      { id: 'back', obj: back, explode: [0, -7.7, 0], with: { brushes: .4 }, view: [-1, .4, .8] },
    ],
    update(t, focus) {
      const a = t * (focus === 'coils' || focus === 'commutator' || focus === 'brushes' ? .9 : 1.8);
      for (const g of [cr, wr, kr]) g.rotation.y = a; br.inner.rotation.y = a; br.cage.rotation.y = a * .38; spin.rotation.y = a;
      // coils glow while they carry current; each one switches off as it lines up with a magnet
      coilM.forEach((_, i) => { const m = wr.children[i].material; m.userData.glow = 1; m.userData.emit = .4; const q = Math.abs(Math.sin(a + i / N * TAU)); m.emissive.copy(hot).multiplyScalar(focus === 'coils' || focus === 'commutator' ? K.smoothstep(q, .25, .6) * .55 : 0); });
      sp.forEach((s, i) => { s.material.opacity = Math.max(0, Math.sin(a * N + i * 2.6 + Math.sin(t * 31)) - .55) * 1.8; });
    },
  };
} };
