// Camera lens. The optical axis is Y, with the front of the lens at the top.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;

export default { build() {
  const black = M.black({ color: 0x2b2d32, roughness: .56 }), matte = M.black({ color: 0x121316, roughness: .9, metalness: .2 }), edge = M.black({ color: 0x08090a });
  // a glass element in its metal cell
  const element = (R, top, bottom, thick, tint, y, coat) => {
    const g = group();
    const m = M.glass(tint, { opacity: .3, iridescence: 1, iridescenceThicknessRange: [coat, coat], envMapIntensity: 1.5, side: K.THREE.FrontSide });
    put(g, K.lens(R, top, bottom, thick), m, 0, y);
    put(g, K.cyl(R + .012, thick * .9, R - .012, { seg: 96, chamfer: .004 }), edge, 0, y);
    return g;
  };
  const cell = (g, R, ro, h, y) => {
    put(g, K.lathe([[R - .06, -h / 2], [ro, -h / 2], [ro, h * .2], [ro - .06, h * .2], [ro - .06, h / 2], [R + .02, h / 2], [R - .06, h * .28]], { closed: true, seg: 110, chamfer: .015 }), black, 0, y);
    put(g, K.copies(K.box(.1, .02, .05, .004), K.around(3, (R + ro) / 2 - .01, y + h / 2)), M.black({ color: 0x030303 }));
  };
  const front = element(1.42, .36, -.1, .26, 0xa9b9ff, 1.62, 390); cell(front, 1.42, 1.7, .5, 1.5);
  put(front, K.cyl(1.72, .03, 1.69, { seg: 110, chamfer: .004 }), M.anodised(0xc4502a), 0, 1.52);
  const corrector = element(1.12, -.2, -.22, .5, 0xd8c7ff, .78, 300); cell(corrector, 1.12, 1.42, .4, .78);
  const rear = element(.98, .16, .3, .2, 0xb8ffd9, -1.3, 460); cell(rear, .98, 1.3, .42, -1.3);
  const fgroup = group(), slide = group(); fgroup.add(slide);
  slide.add(element(1.05, .26, .2, .16, 0xbfe0ff, -.32, 420), element(1.02, .12, -.14, .14, 0xe6c9ff, -.7, 330)); cell(slide, 1.08, 1.36, .72, -.5);
  put(slide, K.copies(K.cyl(.055, .16, 0, { seg: 24 }), K.around(3, 1.42, -.5).map(([x, y, z, a]) => [x, y, z, a, 0, Math.PI / 2])), M.brass());

  // nine-blade iris
  const iris = group(), RP = 1.16, blades = [];
  put(iris, K.lathe([[1.0, -.07], [1.42, -.07], [1.42, .1], [1.34, .1], [1.34, -.03], [1.0, -.03]], { closed: true, seg: 110, chamfer: .01 }), black, 0, .18);
  const span = 1.95, w = .3, pts = [];
  for (let i = 0; i <= 26; i++) { const a = -.12 + span * i / 26, r = RP + w * (.36 - .1 * i / 26); pts.push([Math.cos(a) * r - RP, Math.sin(a) * r]); }
  for (let i = 26; i >= 0; i--) { const a = -.12 + span * i / 26, r = RP - w * (.62 + .25 * Math.sin(Math.PI * i / 26)); pts.push([Math.cos(a) * r - RP, Math.sin(a) * r]); }
  const bg = K.plate(K.poly(pts), .012, { bevel: 0 }), bm = M.darkSteel({ color: 0x5d6168, roughness: .42, side: K.THREE.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const h = group(), b = group(), a = i / 9 * TAU; h.rotation.y = a; b.position.set(RP, .175 + (i % 9) * .0065, 0); h.add(b); iris.add(h);
    put(b, bg, bm); put(b, K.cyl(.035, .06, 0, { seg: 18, chamfer: .006 }), M.brass(), 0, .02); blades.push(b);
  }

  // barrel: outer tube with a window for the focus ring, engraved distance marks, baffled inside
  const barrel = group(), baffles = []; for (let y = -1.55; y < 1.7; y += .09) baffles.push([1.74, y + .09], [1.7, y + .045]);
  put(barrel, K.lathe([[1.74, -1.75], [1.9, -1.75], [2.0, -1.45], [2.0, -.42], [1.86, -.42], [1.86, .92], [2.0, .92], [2.0, 1.62], [1.94, 1.86], [1.76, 1.86], [1.76, 1.72], ...baffles.reverse()], { closed: true, seg: 128, chamfer: .02 }), black);
  put(barrel, K.cyl(2.006, .035, 1.99, { seg: 128, chamfer: .004 }), M.anodised(0xc4502a, { roughness: .35 }), 0, 1.4);
  const ink = M.gloss(0xe8e4da), tick = (r, y, n, a0, s, h) => K.copies(K.box(.012, h, .02, .002), Array.from({ length: n }, (_, i) => { const a = a0 + i * s; return [Math.cos(a) * r, y, -Math.sin(a) * r, a]; }));
  put(barrel, tick(2.0, -.62, 25, -2.9, .1, .12), ink); put(barrel, tick(2.0, -.66, 5, -2.9, .5 * 1.2, .2), M.gloss(0xd8572a));

  const ring = group(), rib = []; for (let i = 0; i < 180; i++) { const a = i / 180 * TAU, r = i % 2 ? 2.1 : 2.14; rib.push([Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + .02) * r, Math.sin(a + .02) * r]); }
  put(ring, K.lathe([[1.87, -.38], [2.04, -.38], [2.04, .88], [1.87, .88]], { closed: true, seg: 128, chamfer: .03 }), black);
  for (let i = 0; i < 4; i++) put(ring, K.plate(K.poly(rib, K.circlePath(2.03)), .2, { bevel: .015, curve: 90, crease: .3 }), M.rubber(), 0, -.08 + i * .235);
  put(ring, tick(2.04, -.28, 40, 0, TAU / 40, .08), ink);

  const mount = group(), steel = M.steel({ color: 0xd6d4ce, roughness: .34 });
  put(mount, K.lathe([[1.22, -2.0], [1.78, -2.0], [1.78, -1.78], [1.22, -1.78]], { closed: true, seg: 128, chamfer: .02 }), steel);
  put(mount, K.cyl(1.36, .4, 1.2, { seg: 110, chamfer: .015 }), steel, 0, -2.18);
  for (let i = 0; i < 3; i++) { const s = new K.THREE.Shape(), a = i * TAU / 3; s.absarc(0, 0, 1.52, a, a + .95, false); s.absarc(0, 0, 1.3, a + .95, a, true); put(mount, K.plate(s, .1, { bevel: .012, curve: 30 }), steel, 0, -2.3); }
  put(mount, K.copies(K.lathe([[0, 0], [.1, 0], [.1, .03], [.03, .03], [.03, .02], [0, .02]].map(([x, y]) => [x, -y]).reverse(), { seg: 24, chamfer: .004 }), K.around(4, 1.62, -2.0, .3).map(p => p)), M.darkSteel());
  const cs = new K.THREE.Shape(); cs.absarc(0, 0, 1.2, 3.3, 4.6, false); cs.absarc(0, 0, .98, 4.6, 3.3, true); put(mount, K.plate(cs, .3, { bevel: .015, curve: 40 }), M.plastic(0x141517), 0, -2.12);
  put(mount, K.copies(K.cyl(.05, .04, 0, { seg: 20, chamfer: .012 }), Array.from({ length: 9 }, (_, i) => { const a = 3.42 + i * .132; return [Math.cos(a) * 1.09, -2.28, -Math.sin(a) * 1.09]; })), M.gold());

  // light rays, drawn in the plane that faces the viewer
  const rays = (list, color, r = .012) => { const g = group(); for (const p of list) for (let i = 0; i < p.length - 1; i++) { const a = new K.THREE.Vector3(p[i][0], p[i][1], 0), b = new K.THREE.Vector3(p[i + 1][0], p[i + 1][1], 0), c = put(g, new K.THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), M.glow(color, .75)); c.position.copy(a).lerp(b, .5); c.quaternion.setFromUnitVectors(new K.THREE.Vector3(0, 1, 0), b.sub(a).normalize()); } return g; };
  const xs = [-1.1, -.6, -.2, .2, .6, 1.1], fxFront = rays(xs.map(x => [[x, 4], [x, 1.8], [x * .92, 1.4], [x * .2, -1]]), 0xffd9a0);
  const fxCorr = group(rays([-.8, .8].map(x => [[x * 1.05, 2.6], [x, .95], [x * .97, .6], [x * .72, -1.2]]), 0xff5a4a), rays([-.8, .8].map(x => [[x * 1.25, 2.6], [x, .95], [x * .97, .6], [x * .72, -1.2]]), 0x5a8cff));
  const cone = rays([-1, -.5, 0, .5, 1].map(x => [[x, 2], [x, .18], [x * .3, -1.6]]), 0xffd9a0), sensor = M.anodised(0x3a6cc8, { roughness: .2 });
  const focusRays = group(), fr = rays([-.9, -.45, 0, .45, .9].map(x => [[x, 1.2], [x, -.5]]), 0xffd9a0), fr2 = rays([-.9, -.45, 0, .45, .9].map(x => [[x, -.5], [0, -2.5]]), 0xffd9a0); focusRays.add(fr, fr2); put(focusRays, K.box(2.2, .04, 1.5, .02), sensor, 0, -2.7);
  const fxRear = rays([-.8, -.4, 0, .4, .8].map(x => [[x * .9, .2], [x, -1.2], [x * .98, -1.45], [x * 1.05, -2.6]]), 0xffd9a0); put(fxRear, K.box(2.4, .04, 1.6, .02), sensor, 0, -2.63);

  // the same light as a visible beam, narrowing where the glass bends it (the coloured rays of the corrector stay lines)
  const warmth = 0xffd9a0, beams = [[fxFront, [[.22, -1], [1.0, 1.4], [1.1, 1.8], [1.1, 4]]], [cone, [[.3, -1.6], [1, .18], [1, 2]]], [fr2, [[.02, -2.5], [.9, -.5]], [.25, .01]], [fr, [[.9, -.5], [.9, 1.2]], [.01, 1.1]], [fxRear, [[.84, -2.6], [.78, -1.45], [.8, -1.2], [.72, .2]]]].map(([g, p, soft]) => { const b = K.beam(p, warmth, .34, soft); g.add(b); return b.u; });

  return {
    wide: [0, 0, -Math.PI / 2 + .12], tall: [.2, 0, 0], view: [.8, .4, 1], tallView: [.4, .75, 1],
    parts: [
      { id: 'front', obj: front, explode: [0, 5.0, 0], fx: fxFront, view: [.35, .25, 1] },
      { id: 'corrector', obj: corrector, explode: [0, 3.9, 0], win: [.05, .95], fx: fxCorr, view: [.35, .25, 1] },
      { id: 'iris', obj: iris, explode: [0, 3.0, 0], win: [.08, .92], fx: cone, view: [1, .3, .75] },
      { id: 'focusgroup', obj: fgroup, explode: [0, 2.0, 0], win: [.1, .9], fx: focusRays, view: [.3, .22, 1] },
      { id: 'rear', obj: rear, explode: [0, 1.0, 0], win: [.12, .88], fx: fxRear, view: [.35, .25, 1] },
      { id: 'ring', obj: ring, explode: [0, -4.3, 0], win: [0, .9], with: { focusgroup: .45 }, view: [.9, .4, .9] },
      { id: 'barrel', obj: barrel, explode: [0, -2.6, 0], win: [0, .85], view: [.9, .4, .9] },
      { id: 'mount', obj: mount, explode: [0, -6.0, 0], view: [-1, .35, .8] },
    ],
    update(t, focus) {
      beams.forEach(u => { u.t.value = t; });
      const wave = .5 - .5 * Math.cos(t * .9), close = focus === 'iris' || !focus ? .08 + wave * .52 : .1;
      blades.forEach(b => { b.rotation.y = close; }); const open = Math.max(.18, 1 - close * 1.32);
      cone.scale.set(open, 1, open);
      const f = Math.sin(t * .8) * .16, moving = focus === 'focusgroup' || focus === 'ring' ? 1 : 0;
      slide.position.y = f * moving; ring.rotation.y = moving ? f * 5 : 0; fr2.position.y = f; fr.scale.y = 1; 
    },
  };
} };
