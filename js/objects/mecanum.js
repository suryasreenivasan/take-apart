// Mecanum wheel module: ten free rollers at 45 degrees, driven by a gear motor. The wheel's axle is Y.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const R = 2, DR = 1.65, N = 10, HALF = .74, Q = Math.PI / 4;

export default { build() {
  const pol = M.polished(), alu = M.aluminium(), dark = M.darkSteel(), plateM = M.brushed({ color: 0xc8cbd0, roughness: .4 });

  // Barrel-shaped, so that all ten together outline a circle of radius R
  const rad = s => R - Math.hypot(DR, s * Math.SQRT1_2);
  const rubber = M.rubber({ color: 0x25272b }), prof = [[.13, -HALF]];
  for (let i = 0; i <= 54; i++) { const s = -HALF + .02 + (2 * HALF - .04) * i / 54; prof.push([rad(s) - (i % 6 === 3 ? .018 : 0), s]); } prof.push([.13, HALF]);
  const rollers = group(), wheelR = group(), axles = group(), wheelA = group(), RL = []; rollers.add(wheelR); axles.add(wheelA);
  const rg = K.lathe(prof, { closed: true, seg: 40, chamfer: .012 }), core = K.cyl(.15, 2 * HALF + .05, .075, { seg: 28, chamfer: .015 }), coreM = M.plastic(0xd8622e, { roughness: .4 });
  const ag = K.shaft([[.06, 2.2]], -1.1, { seg: 20, chamfer: .015 }), nut = K.cyl(.12, .08, 0, { seg: 6, chamfer: .012 });
  const RM = []; let ringI, coreI; // the rollers spin one by one but are drawn in a single go
  for (let i = 0; i < N; i++) {
    for (const [w, list] of [[wheelR, 1], [wheelA, 0]]) {
      const h = group(), t = group(); h.rotation.y = i / N * TAU; t.position.x = DR; t.rotation.x = Q; h.add(t); w.add(h);
      if (list) { h.updateMatrix(); t.updateMatrix(); RM.push(h.matrix.clone().multiply(t.matrix)); RL.push(0); w.remove(h); } else { put(t, ag, pol); for (const s of [-1, 1]) put(t, nut, dark, 0, s * 1.1); }
    }
  }
  wheelR.add(ringI = K.instances(rg, rubber, RM), coreI = K.instances(core, coreM, RM));
  { const b = K.bake(wheelA); wheelA.clear(); wheelA.add(...b.children); }

  // side plates with ten tabs each; the tab holes follow the slanted axles
  const plates = group(), wheelP = group(); plates.add(wheelP);
  for (const s of [-1, 1]) {
    const shift = Math.atan2(.72, DR) * -s, pts = []; // where the axle crosses this plate
    for (let i = 0; i < 240; i++) { const a = i / 240 * TAU, k = Math.cos((a - shift) * N), r = 1.6 + .32 * K.smoothstep(k, -.35, .75); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const rh = Math.hypot(DR, .72), holes = [...K.ringOf(N, rh, shift).map(p => K.circlePath(.065, ...p)), K.circlePath(.36), ...K.ringOf(8, .56, TAU / 16).map(p => K.circlePath(.06, ...p)), ...K.ringOf(5, 1.05).map(p => K.circlePath(.25, ...p))];
    put(wheelP, K.plate(K.poly(pts, ...holes), .09, { bevel: .015, curve: 20, crease: .5 }), plateM, 0, s * .72);
  }

  const hub = group(), wheelH = group(); hub.add(wheelH); const hex = r => K.polyPath(K.ringOf(6, r));
  put(wheelH, K.plate(K.circle(.74, hex(.2), ...K.ringOf(8, .56, TAU / 16).map(p => K.circlePath(.055, ...p))), .22, { bevel: .025, curve: 48 }), M.anodised(0xc4602c), 0, -.56); put(wheelH, K.plate(K.circle(.36, hex(.2)), 1.7, { bevel: .03, curve: 40 }), M.anodised(0xc4602c), 0, -.28);
  put(wheelH, K.box(.3, .4, .02, .004), M.black({ color: 0x050505 }), .27, -.9, 0); wheelH.add(...[0, 1].map(i => { const s = K.capScrew(.05, .45, dark); s.rotation.x = Math.PI / 2; s.position.set(.28, -.98 + i * .2, .22); return s; }));
  wheelH.add(K.screws(.05, .3, dark, K.around(8, .56, .77, TAU / 16))); put(wheelH, K.plate(K.circle(.74, K.circlePath(.37), ...K.ringOf(8, .56, TAU / 16).map(p => K.circlePath(.05, ...p))), .12, { bevel: .02, curve: 48 }), M.anodised(0xc4602c), 0, .61);

  const shaft = group(), sg = group(); shaft.add(sg); put(sg, K.plate(K.poly(K.ringOf(6, .19)), 4.3, { bevel: .03, crease: .3 }), M.brushed({ color: 0xd2d4d8, roughness: .3 }), 0, -1.0);
  put(sg, K.cyl(.33, .16, .195, { chamfer: .02 }), M.black(), 0, .98); put(sg, K.cyl(.33, .16, .195, { chamfer: .02 }), M.black(), 0, -1.32);

  const bearing = group(), br = K.bearing(.2, .54, .28, 9); br.g.position.y = -1.72; bearing.add(br.g); put(br.outer, K.cyl(.64, .05, .5, { chamfer: .01 }), pol, 0, .16);

  // channel-shaped bracket with a regular hole pattern
  const frame = group(), grid = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) > 1.6) grid.push(K.circlePath(.1, i * .46, j * .46));
  const fm = M.aluminium({ color: 0xb9bdc3, roughness: .44 });
  put(frame, K.plate(K.roundRect(3.5, 3.5, .12, K.circlePath(.55), ...K.ringOf(4, .78, TAU / 8).map(p => K.circlePath(.07, ...p)), ...grid), .14, { bevel: .02, curve: 24 }), fm, 0, -1.74);
  for (const s of [-1, 1]) { const g = K.wall(K.roundRect(3.5, 1.5, .1, ...[-3, -2, -1, 0, 1, 2, 3].flatMap(i => [-.32, .2].map(y => K.circlePath(.1, i * .46, y)))), .14, { bevel: .02, curve: 24 }); put(frame, g, fm, 0, -2.42, s * 1.68); }

  const gm = group(), silver = M.steel({ color: 0xc2c5c9 }), rot = group(); gm.add(rot);
  put(gm, K.lathe([[.3, -1.86], [.98, -1.86], [.98, -3.0], [.3, -3.0]].reverse(), { closed: true, seg: 96, chamfer: .04 }), M.steel({ color: 0xa3a6ac })); put(gm, K.copies(K.cyl(.985, .02, .96, { seg: 96, chamfer: .004 }), [[0, -2.2, 0], [0, -2.65, 0]]), dark);
  put(gm, K.cyl(.9, 2.0, 0, { seg: 96, chamfer: .06 }), silver, 0, -4.02); put(gm, K.cyl(.907, .8, .89, { seg: 96, chamfer: .004 }), M.gloss(0x22252b, { roughness: .5 }), 0, -4.05); put(gm, K.cyl(.91, .04, .89, { seg: 96, chamfer: .004 }), M.gloss(0xd8622e), 0, -3.6);
  put(gm, K.cyl(.74, .5, 0, { seg: 80, chamfer: .06 }), M.plastic(0x17181b), 0, -5.26); put(gm, K.box(.5, .3, .3, .03), M.plastic(0xe8e4d8), .7, -5.2, 0); gm.add(K.screws(.06, .25, dark, K.around(4, .78, -1.9, TAU / 8)));
  put(rot, K.cyl(.3, .3, .2, { seg: 48, chamfer: .03 }), pol, 0, -1.8);
  for (const [z, c] of [[-.09, 0xb3261e], [.09, 0x15161a]]) put(gm, K.wire([[.5, -5.35, z], [.62, -5.7, z * 1.5], [.3, -6.05, z * 3], [.5, -6.5, z * 3.4]], .055), M.gloss(c, { roughness: .4 }));

  // the push on the floor runs along the roller that is touching it (the floor is towards +X here)
  const fx = group(); fx.add(K.arrow([2.14, -1.25, -1.25], [2.14, 1.25, 1.25], 0xffb35c, .035), K.arrow([2.14, 0, -.0], [2.14, 0, 1.5], 0x7fc4ff, .016), K.arrow([2.14, 0, 0], [2.14, 1.5, 0], 0x7fc4ff, .016));
  const fxS = K.spinArrow(.62); fxS.position.y = .4;
  const wheel = [wheelR, wheelA, wheelP, wheelH, sg, rot];
  return {
    wide: [0, 0, -Math.PI / 2], tall: [0, 0, -Math.PI / 2 + .9], rest: [0, 0, -Math.PI / 2], view: [.8, .35, 1], tallView: [.7, .5, 1],
    parts: [
      { id: 'rollers', obj: rollers, explode: [0, 3.3, 0], win: [0, .9], with: { axles: 1, plates: .22 }, fx, view: [.75, .3, 1] },
      { id: 'axles', obj: axles, explode: [0, 5.9, 0], with: { rollers: .2, plates: .5 }, view: [.75, .3, 1] },
      { id: 'plates', obj: plates, explode: [0, .9, 0], win: [0, .9], with: { rollers: .3 }, view: [1, .25, .6] },
      { id: 'hub', obj: hub, explode: [0, -.9, 0], win: [.05, .95], with: { shaft: .5 }, view: [-.8, .4, 1] },
      { id: 'shaft', obj: shaft, explode: [0, -2.9, 0], win: [.05, .95], with: { hub: .22 }, fx: fxS, view: [.6, .35, 1] },
      { id: 'bearing', obj: bearing, explode: [0, -4.5, 0], win: [.05, .95], view: [1, .35, .8] },
      { id: 'frame', obj: frame, explode: [0, -5.4, 0], view: [.9, .4, .9] },
      { id: 'gearmotor', obj: gm, explode: [0, -6.7, 0], view: [.8, .35, 1] },
    ],
    update(t, focus) {
      const a = -t * .7; wheel.forEach(w => { w.rotation.y = a; }); br.inner.rotation.y = a; br.cage.rotation.y = a * .4; fxS.rotation.y = a;
      // only the roller on the floor is turned by it
      const spun = new K.THREE.Matrix4(); RL.forEach((was, i) => { const g = ((a + i / N * TAU) % TAU + TAU) % TAU, near = Math.min(g, TAU - g); const y = RL[i] = focus === 'rollers' ? -t * 2.2 : near < .35 ? -t * 2 : was; spun.makeRotationY(y).premultiply(RM[i]); ringI.setMatrixAt(i, spun); coreI.setMatrixAt(i, spun); }); ringI.instanceMatrix.needsUpdate = coreI.instanceMatrix.needsUpdate = true;
    },
  };
} };
