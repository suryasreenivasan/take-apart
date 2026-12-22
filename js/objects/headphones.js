// Wireless over-ear headphones. One ear cup comes apart outwards along X; inside a cup, local +Y points away from the head.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const CX = 1.55, CH = 2.65, CD = 2.2;

export default { build() {
  const shellM = M.plastic(0x4a5058, { roughness: .46, metalness: .25 }), dark = M.plastic(0x1d1f23, { roughness: .6 }), metal = M.brushed({ color: 0xc6c3bc, roughness: .36 }), skinM = M.leather(0x2b2724), accent = M.anodised(0xc06a3a, { roughness: .36 }), pol = M.polished();
  // an empty cup-shaped holder on the wearer's left (+X) or right side
  const holder = (side = 1) => { const g = group(), c = group(); c.rotation.z = -side * Math.PI / 2; c.position.x = side * CX; g.add(c); return [g, c]; };
  const oval = (k, y, w = CH, d = CD) => [w * k, d * k, d * k * .5, y];
  const cushionOf = c => {
    const rings = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU, q = Math.cos(a), k = Math.sin(a); rings.push([CH - .52 + q * .46, CD - .52 + q * .46, (CD - .52 + q * .46) / 2, -.29 + Math.sign(k) * Math.abs(k) ** .7 * .27]); }
    put(c, K.loft(rings, { capStart: false, capEnd: false, crease: 1.6, n: 30 }), skinM);
    const seam = []; for (let i = 0; i < 80; i++) { const a = i / 80 * TAU; seam.push([Math.cos(a) * (CH / 2 - .035) * (1 - .0), -.05, Math.sin(a) * (CD / 2 - .035)]); } put(c, K.wire(seam, .018, { seg: 160, sides: 6, closed: true }), M.leather(0x161412));
    put(c, K.plate(K.roundRect(CH - .7, CD - .7, (CD - .7) / 2), .02, { bevel: 0 }), M.plastic(0x26282c, { alphaMap: K.tex.mesh([14, 14]), alphaTest: .5, roughness: .9, side: K.THREE.DoubleSide }), 0, -.1);
  };
  const shellOf = (c, open) => {
    put(c, K.loft([...(open ? [oval(.955, .86), oval(.965, .4), oval(.965, .1)] : []), oval(1, .08), oval(1.005, .14), oval(1.0, .62), oval(.95, .86), oval(.84, 1.0), oval(.72, 1.045), oval(.7, 1.03), oval(.4, 1.045), oval(.02, 1.05)], { capStart: false, crease: .55, n: 30 }), open ? Object.assign(shellM.clone(), { side: K.THREE.DoubleSide }) : shellM);
    put(c, K.loft([oval(1.012, .3), oval(1.018, .32), oval(1.018, .36), oval(1.012, .38)], { capStart: false, capEnd: false, n: 30 }), accent);
    for (const a of [-.5, 0, .5]) put(c, K.cyl(.035, .02, .015, { seg: 20, chamfer: .003 }), pol, Math.cos(a + Math.PI) * 1.02, .985, Math.sin(a + Math.PI) * .85);
    put(c, K.box(.42, .05, .12, .04), dark, .3, .5, CD / 2 - .035);
  };

  const [cushion, c1] = holder(); cushionOf(c1);
  const [baffle, c2] = holder();
  const vents = [...K.ringOf(14, .82)].map(([x, y]) => K.circlePath(.045, x * 1.12, y * .98)); put(c2, K.plate(K.roundRect(CH * .95, CD * .95, CD * .475, K.circlePath(.62), ...vents), .09, { bevel: .015, curve: 40 }), dark, 0, .06);
  put(c2, K.cyl(.72, .1, .62, { chamfer: .015 }), dark, 0, .14); c2.add(K.screws(.035, .12, M.darkSteel(), [[1.1, .11, .3], [1.1, .11, -.3], [-1.1, .11, .3], [-1.1, .11, -.3]])); put(c2, K.copies(K.cyl(.05, .01, 0, { seg: 20, chamfer: .002 }), K.around(14, .95, .108).filter((_, i) => i % 3 === 0).map(([x, y, z]) => [x * 1.05, y, z])), M.plastic(0xb9b4a6));

  // --- diaphragm: dome, half-roll surround with fine ribs, voice coil ---
  const [diaphragm, c3] = holder(), cone = group(); c3.add(cone); cone.position.y = .12;
  const film = M.clear(0xe7c48c, .62, { side: K.THREE.DoubleSide, roughness: .22, metalness: .1 }), dp = []; for (let i = 0; i <= 16; i++) { const r = .26 * i / 16; dp.push([r, -.1 * (1 - (r / .26) ** 2)]); } for (let i = 1; i <= 18; i++) { const k = i / 18; dp.push([.26 + .3 * k, -.055 * Math.sin(Math.PI * k)]); }
  put(cone, K.lathe(dp, { seg: 96 }), film); put(cone, K.copies(K.box(.24, .006, .006, .001), K.around(36, .41, -.055).map(([x, y, z, a]) => [x, y, z, a + .5])), M.clear(0xfff0d0, .5)); put(cone, K.cyl(.6, .02, .55, { chamfer: .004 }), M.brass({ roughness: .4 }), 0, .0);
  const turns = []; for (let i = 0; i < 9; i++) { const g = new K.THREE.TorusGeometry(.262, .0085, 6, 70); g.rotateX(Math.PI / 2); g.translate(0, .03 + i * .017, 0); turns.push(g); } put(cone, K.merge(turns), M.enamelWire()); put(cone, K.cyl(.255, .19, .25, { chamfer: .001 }), M.clear(0xd6a35c, .8), 0, .09); put(cone, K.wire([[.26, .03, 0], [.4, .06, .05], [.58, .04, .04]], .006), M.copper());

  const [driver, c4] = holder(), fxD = group();
  const sp = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * TAU, h = new K.THREE.Path(); h.absarc(0, 0, .5, a + .1, a + .92, false); h.absarc(0, 0, .37, a + .92, a + .1, true); return h; });
  put(c4, K.plate(K.circle(.6, K.circlePath(.31), ...sp), .06, { bevel: .01, curve: 50 }), dark, 0, .2); put(c4, K.lathe([[.29, .2], [.36, .2], [.36, .5], [0, .5], [0, .44], [.29, .44]], { seg: 80, chamfer: .015, closed: true }), M.steel({ color: 0xb4b7bc }));
  put(c4, K.cyl(.235, .15, 0, { seg: 72, chamfer: .012 }), M.polished({ color: 0xbfc4d0, roughness: .22 }), 0, .355); put(c4, K.cyl(.24, .045, 0, { seg: 72, chamfer: .01 }), M.steel(), 0, .255); put(c4, K.cyl(.12, .012, 0, { seg: 40, chamfer: .003 }), M.gloss(0xc06a3a), 0, .505); put(c4, K.box(.2, .02, .12, .005), M.gloss(0x1d5a3c), .47, .245, 0); put(c4, K.copies(K.ball(.025, 12), [[.44, .262, .03], [.44, .262, -.03]]), pol);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, h = group(K.arrow([.12, .1, 0], [.42, .1, 0], 0xffb35c, .009)); h.rotation.y = a; fxD.add(h); } const fd = group(fxD); fd.rotation.z = -Math.PI / 2; fd.position.x = CX;

  const [board, c5] = holder(); put(c5, K.plate(K.roundRect(1.9, 1.5, .5), .045, { bevel: .006 }), M.gloss(0x0f3a2c, { roughness: .4, clearcoat: .3 }), 0, .6);
  put(c5, K.box(1.05, .2, .95, .05), M.plastic(0xa9acb2, { roughness: .42, metalness: .4 }), .32, .73, 0); put(c5, K.box(1.06, .06, .4, .01), M.gloss(0x2d5fa6, { roughness: .5 }), .32, .81, 0); for (const [z, c] of [[-.07, 0xb3261e], [.07, 0x15161a]]) put(c5, K.wire([[-.2, .75, z], [-.34, .77, z * 1.2], [-.42, .65, z * 1.6]], .02), M.gloss(c));
  const chip = (x, z, s) => { put(c5, K.box(s, .05, s, .008), M.plastic(0x141518, { roughness: .45 }), x, .648, z); put(c5, K.copies(K.box(.014, .012, s + .06, .002), Array.from({ length: Math.floor(s / .034) }, (_, i) => [x - s / 2 + .02 + i * .034, .63, z])), pol); }; chip(-.55, .32, .28); chip(-.52, -.3, .2); chip(-.78, 0, .14); put(c5, K.copies(K.box(.05, .03, .028, .004), Array.from({ length: 22 }, (_, i) => [-.88 + (i * .17 % .6), .635, -.6 + (i * .41 % 1.2)]).filter(([x, , z]) => Math.hypot(Math.max(0, -x - .45), Math.max(0, Math.abs(z) - .25)) < .42)), M.plastic(0xb79668)); put(c5, K.copies(K.cyl(.05, .05, 0, { seg: 24, chamfer: .006 }), [[-.86, .65, .32], [-.86, .65, -.32]]), M.gold());

  const [shell, c6] = holder(); shellOf(c6, true);

  const yoke = group(), yokeOf = (g, s) => {
    const x = s * (CX + .36), t = new K.THREE.TorusGeometry(1.42, .065, 16, 90, Math.PI); t.scale(CD / CH + .05, 1, 1.6); put(g, t, metal, x, 0, 0, 0, Math.PI / 2);
    for (const z of [-1, 1]) { put(g, K.cyl(.09, .2, 0, { seg: 32, chamfer: .015 }), pol, x, 0, z * 1.2, Math.PI / 2); put(g, K.cyl(.13, .09, 0, { seg: 36, chamfer: .02 }), metal, x, 0, z * 1.25, Math.PI / 2); }
    const bar = group(); g.add(bar); put(bar, K.box(.07, 1.17, .34, .03), metal, x, 1.865, 0); put(bar, K.copies(K.box(.08, .012, .2, .002), Array.from({ length: 9 }, (_, i) => [x, 1.72 + i * .07, 0])), M.darkSteel()); return bar;
  }; const bar = yokeOf(yoke, 1);

  // --- headband swept along an arch ---
  const band = group(), sweep = (r, th, d, a0, a1, bulge = 0) => { const rings = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = a0 + (a1 - a0) * k, end = Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, k))) * 7 + .35), t = th * (1 + bulge * Math.sin(Math.PI * k)) * Math.min(1, end + .2), w = d * Math.min(1, .72 + .28 * end), ring = []; for (let j = 0; j < 28; j++) { const q = j / 28 * TAU, u = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** .55 * t / 2, v = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** .55 * w / 2; ring.push([Math.cos(a) * (r + u), 1.95 + Math.sin(a) * (r + u) * .92, v]); } rings.push(ring); } return K.skin(rings, { crease: 1.2 }); };
  const X = CX + .36; put(band, sweep(X, .17, .66, -.12, Math.PI + .12), shellM); put(band, sweep(X - .16, .2, .6, .45, Math.PI - .45, .5), skinM); put(band, sweep(X + .085, .035, .4, .5, Math.PI - .5), M.leather(0x37312d));
  for (const s of [-1, 1]) { put(band, K.box(.23, .1, .5, .03), accent, s * X * .995, 1.78, 0); put(band, K.cyl(.05, .02, 0, { seg: 24, chamfer: .004 }), pol, s * (X + .09), 1.98, 0, 0, 0, Math.PI / 2); }

  const [left, c7] = holder(-1); cushionOf(c7); shellOf(c7, false); yokeOf(left, -1);

  // sound rings travelling towards the ear
  const waves = group(), wv = Array.from({ length: 4 }, () => { const m = put(waves, new K.THREE.TorusGeometry(.55, .012, 8, 90), M.glow(0x7fc4ff, .8)); m.rotation.y = Math.PI / 2; return m; });
  return {
    rest: [0, -.35, 0], wide: [0, -.3, 0], tall: [0, 0, -Math.PI / 2 + .1], view: [.25, .28, 1], tallView: [.5, .4, 1],
    parts: [
      { id: 'cushion', obj: cushion, explode: [1.5, 0, 0], win: [0, .9], view: [-1.1, .3, .8] },
      { id: 'baffle', obj: baffle, explode: [2.6, 0, 0], win: [0, .92], with: { diaphragm: .5 }, view: [-1.1, .25, .6] },
      { id: 'diaphragm', obj: diaphragm, explode: [3.5, 0, 0], win: [0, .94], fx: waves, with: { driver: .25 }, view: [-.6, .3, 1] },
      { id: 'driver', obj: driver, explode: [4.3, 0, 0], win: [0, .96], fx: fd, with: { diaphragm: .4 }, view: [-.8, .3, 1] },
      { id: 'board', obj: board, explode: [5.2, 0, 0], win: [0, .98], view: [1, .3, .8] },
      { id: 'shell', obj: shell, explode: [6.6, 0, 0], view: [1, .3, .9] },
      { id: 'yoke', obj: yoke, explode: [.4, 1.3, 0], win: [.1, 1], with: { shell: .4 }, view: [.9, .3, 1] },
      { id: 'headband', obj: band, explode: [-.5, 1.9, 0], view: [.5, .35, 1] },
      { id: 'left', obj: left, explode: [-1.6, -.1, 0], win: [.1, 1], view: [-.8, .3, 1] },
    ],
    update(t, focus) {
      const play = focus === 'diaphragm' || focus === 'driver' ? 1 : .25, beat = Math.sin(t * 9) * (.6 + .4 * Math.sin(t * 1.7));
      cone.position.y = .12 + beat * .045 * play;
      wv.forEach((m, i) => { const k = ((t * .55 + i / 4) % 1); m.position.x = CX - .1 - k * 1.7; m.scale.setScalar(.7 + k * 1.1); m.material.opacity = .8 * (1 - k) * Math.min(1, k * 6); });
      bar.position.y = focus === 'yoke' ? (.5 - .5 * Math.cos(t * 1.2)) * .12 : 0;
    },
  };
} };
