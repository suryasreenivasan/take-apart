// Tactile mechanical key switch. One unit is about 4 mm, so full travel is 1 unit.
import * as K from '../kit.js';
const { M, put, group } = K;
const TRAVEL = .95;

export default { build() {
  const nylon = M.plastic(0x22242a, { roughness: .5 }), coral = M.plastic(0xe2683c, { roughness: .42 }), gold = M.gold({ roughness: .26 });

  const cap = group(), cm = M.plastic(0x6d6a63, { roughness: .64, bump: .9, rep: [3.2, 3.2] });
  put(cap, K.loft([[4.02, 4.02, .3, .02], [4.12, 4.12, .3, .0], [4.44, 4.44, .32, 0], [4.5, 4.5, .36, .06], [4.3, 4.3, .42, .7], [3.72, 3.78, .5, 1.75], [3.42, 3.5, .52, 2.12], [3.24, 3.32, .52, 2.2], [3.02, 3.1, .5, 2.19], [2.2, 2.3, .7, 2.13], [1.2, 1.3, .6, 2.09], [.3, .3, .15, 2.08]], { capStart: false }), cm);
  put(cap, K.loft([[.3, .3, .1, 1.8], [2.9, 2.9, .4, 1.8], [3.95, 3.95, .3, .3], [4.12, 4.12, .3, 0]], { capEnd: false }), M.plastic(0x5c5a54, { side: K.THREE.DoubleSide }));
  const cross = (w, l) => [[w, l], [w, w], [l, w], [l, -w], [w, -w], [w, -l], [-w, -l], [-w, -w], [-l, -w], [-l, w], [-w, w], [-w, l]];
  put(cap, K.plate(K.circle(.72, K.polyPath(cross(.15, .52))), .5, { bevel: .02 }), M.plastic(0x5c5a54), 0, 1.55);

  const stem = group();
  put(stem, K.plate(K.poly(cross(.14, .5)), .56, { bevel: .03 }), coral, 0, 1.5);
  put(stem, K.box(1.75, .16, 1.35, .05), coral, 0, 1.18); put(stem, K.loft([[1.62, 1.25, .1, .42], [1.72, 1.32, .1, .5], [1.72, 1.32, .1, 1.14]]), coral);
  put(stem, K.shaft([[.17, 1.1]], -.62, { seg: 32, chamfer: .05 }), coral);
  for (const s of [-1, 1]) { put(stem, K.box(.2, .8, .22, .05), coral, .98, .72, s * .42); put(stem, K.cyl(.13, .22, 0, { seg: 28, chamfer: .03 }), coral, 1.06, .5, s * .42, Math.PI / 2); }

  const top = group(), clear = M.clear(0xc3d4e6, .3, { side: K.THREE.DoubleSide });
  const hole = K.polyPath([[-.95, -.75], [.95, -.75], [.95, .75], [-.95, .75]]);
  put(top, K.loft([[3.5, 3.5, .14, 0], [3.5, 3.5, .14, .22], [3.28, 3.28, .16, .26], [2.78, 2.86, .2, 1.2]], { capStart: false, capEnd: false }), clear);
  put(top, K.plate(K.roundRect(2.8, 2.88, .2, hole), .12, { bevel: .025 }), clear, 0, 1.2);
  put(top, K.plate(K.roundRect(3.9, 3.9, .16, K.polyPath([[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]])), .14, { bevel: .03 }), clear, 0, .05);
  put(top, K.lathe([[.3, 0], [.38, 0], [.38, .3], [.3, .3]], { closed: true, seg: 36, chamfer: .015 }), clear, 0, 1.0, 1.1);

  const spring = group(), coil = put(spring, K.spring(.4, .034, 11, 1.62, { seg: 26 }), M.polished({ roughness: .2 }), 0, -1.06);

  const leaf = group(), flex = group(); leaf.add(flex); flex.position.set(1.32, -1.0, 0);
  const strip = (pts, w, z) => { const s = pts.map(p => p), back = pts.map(([x, y]) => [x + .035, y]).reverse(), g = K.plate(K.poly([...s, ...back]), w, { bevel: .006, crease: .9 }); g.rotateX(Math.PI / 2); g.translate(0, 0, z); return g; };
  put(flex, strip([[0, 0], [0, .55], [-.06, .95], [-.16, 1.35], [-.12, 1.6], [.0, 1.78]], .3, -.42), gold); put(flex, strip([[0, 0], [0, .55], [-.06, .95], [-.16, 1.35], [-.12, 1.6], [.0, 1.78]], .3, .42), gold); put(flex, strip([[0, 0], [0, .55]], 1.1, 0), gold);
  put(flex, strip([[.01, .5], [.03, 1.15]], .24, 0), gold); put(flex, K.ball(.07), gold, .075, 1.08, 0);
  put(leaf, strip([[1.52, -1.0], [1.52, .3], [1.5, .55]], .62, 0), M.gold({ color: 0xd8a05a, roughness: .3 })); put(leaf, K.ball(.07), gold, 1.51, .08, 0);
  put(leaf, K.box(.09, 1.05, .22, .02), M.gold({ color: 0xd8a05a }), 1.0, -1.9, -.62); put(leaf, K.box(.09, 1.05, .22, .02), M.gold({ color: 0xd8a05a }), -.72, -1.9, -1.02);
  put(leaf, strip([[1.0, -1.42], [1.0, -1.38], [1.52, -1.02], [1.52, -1.06]], .22, -.4), gold);
  put(leaf, K.box(2.1, .05, .1, .01), gold, .28, -1.4, -1.02);

  const base = group();
  const cav = K.polyPath([[-1.5, -1.5], [1.62, -1.5], [1.62, 1.5], [-1.5, 1.5]]);
  put(base, K.plate(K.roundRect(3.5, 3.5, .14, cav), 1.2, { bevel: .03 }), nylon, 0, -.65); put(base, K.box(3.44, .22, 3.44, .08), nylon, 0, -1.3);
  put(base, K.plate(K.roundRect(3.9, 3.9, .16, cav), .14, { bevel: .03 }), nylon, 0, -.1);
  put(base, K.lathe([[.21, -1.2], [.33, -1.2], [.33, -.55], [.21, -.55]], { closed: true, seg: 40, chamfer: .02 }), nylon); put(base, K.shaft([[.5, .75]], -2.15, { chamfer: .08, seg: 48 }), nylon);
  for (const x of [-1.27, 1.27]) put(base, K.shaft([[.2, .5]], -1.9, { chamfer: .05, seg: 32 }), nylon, x);
  for (const x of [-1.77, 1.77]) for (const z of [-1.1, 1.1]) put(base, K.box(.1, .5, .5, .04), nylon, x, -.5, z);

  const board = group(), hole2 = [[0, 0, .53], [-1.27, 0, .22], [1.27, 0, .22], [1.0, .62, .13], [-.72, 1.02, .13]].map(([x, y, r]) => K.circlePath(r, x, y));
  put(board, K.plate(K.roundRect(5.4, 5.4, .2, ...hole2), .2, { bevel: .015 }), M.gloss(0x0d3b30, { roughness: .38, clearcoat: .4 }), 0, -1.56);
  const cu = M.gold({ color: 0xd9a441, roughness: .3 }), track = M.gloss(0x1b6a55);
  for (const [x, z] of [[1.0, -.62], [-.72, -1.02]]) for (const y of [-1.452, -1.668]) put(board, K.cyl(.24, .012, .13, { seg: 32, chamfer: .002 }), cu, x, y, z);
  for (const [x, z, l, r] of [[1.75, -.62, 1.3, 0], [2.4, .4, 2.0, 1], [-1.6, -1.02, 1.5, 0], [-2.35, .6, 3.2, 1], [-1.2, 2.2, 2.3, 0], [1.4, 2.2, 1.9, 0], [.6, -2.2, 3.6, 0]]) put(board, K.box(l, .012, .07, .003), track, x, -1.455, z, 0, r * Math.PI / 2);
  put(board, K.box(.42, .16, .34, .03), M.gloss(0xf1efe6), 0, -1.38, 1.18); const led = put(board, K.box(.26, .05, .2, .02), new K.THREE.MeshBasicMaterial({ color: 0x4a2a12 }), 0, -1.3, 1.18); led.material.userData.led = 1;
  put(board, K.box(.7, .16, .7, .02), M.plastic(0x15161a), 1.9, -1.39, 1.75); put(board, K.copies(K.box(.05, .03, .16, .005), [-.24, -.08, .08, .24].flatMap(x => [[1.9 + x, -1.44, 1.33], [1.9 + x, -1.44, 2.17]])), M.polished());
  const glow = group(); const halo = K.halo(3.2, 0xffa85c, { lamp: true }); halo.position.set(0, -1.15, 1.18); glow.add(halo);
  const spark = group(), sp = K.halo(1, 0xffd08a); sp.position.set(1.46, .08, 0); spark.add(sp);

  // a press: down, a short hold, and back up
  const press = t => { const c = (t % 2.6) / 2.6; return c < .28 ? K.smoothstep(c, .06, .28) : c < .46 ? 1 : 1 - K.smoothstep(c, .46, .72); };
  return {
    rest: [0, 0, 0], wide: [.1, 0, -Math.PI / 2 + .14], tall: [0, 0, 0], view: [.7, .5, 1], tallView: [.7, .45, 1],
    parts: [
      { id: 'cap', obj: cap, explode: [0, 7.4, 0], with: { stem: 1, spring: .4 }, view: [.75, .35, 1] },
      { id: 'stem', obj: stem, explode: [0, 4.9, 0], win: [.05, .95], with: { leaf: 1 }, frame: ['leaf'], view: [.35, .3, 1] },
      { id: 'top', obj: top, explode: [0, 2.7, 0], win: [.1, .9], with: { stem: .9 }, view: [.75, .5, 1] },
      { id: 'spring', obj: spring, explode: [0, 1.3, 0], win: [.1, .9], with: { stem: .35 }, frame: ['stem'], view: [.6, .3, 1] },
      { id: 'leaf', obj: leaf, explode: [0, -1.0, 0], win: [.1, .9], with: { stem: .55 }, fx: spark, view: [.25, .22, 1] },
      { id: 'base', obj: base, explode: [0, -4.2, 0], win: [.05, .95], with: { spring: 1, stem: .4 }, view: [.7, .65, 1] },
      { id: 'board', obj: board, explode: [0, -6.4, 0], with: { leaf: .8 }, fx: glow, view: [.7, .6, 1] },
    ],
    update(t, focus) {
      const p = press(t), y = -p * TRAVEL, on = p > .5 ? 1 : 0;
      cap.children.forEach(c => { c.position.y = (c.userData.y ??= c.position.y) + y; }); stem.children.forEach(c => { c.position.y = (c.userData.y ??= c.position.y) + y; });
      coil.scale.y = 1 - p * TRAVEL / 1.62;
      // the bump on the stem's leg holds the leaf open until half way down
      flex.rotation.z = p < .5 ? .1 * (1 - K.smoothstep(p, .3, .5)) - .02 * Math.sin(Math.min(1, p / .3) * Math.PI) * -1 : -.0;
      sp.material.opacity = on * .9; halo.material.opacity = on * .8; led.material.color.setHex(on ? 0xffc27a : 0x4a2a12); led.material.userData.emit = on * 14;
    },
  };
} };
