// 3.5-inch hard disk drive, lying flat. One unit is about 25 mm.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const S = [-.85, 0], PV = [1.75, -.75], RP = 1.8, L = 2.2, D = Math.hypot(PV[0] - S[0], PV[1] - S[1]), A0 = Math.atan2(S[1] - PV[1], S[0] - PV[0]);
const armAngle = r => A0 - Math.acos((D * D + L * L - r * r) / (2 * D * L)); // arm angle that puts the head at radius r

export default { build() {
  const alu = M.aluminium({ color: 0xc3c6ca, roughness: .44 }), cast = M.cast({ color: 0xa2a6ab, roughness: .6, bump: .7 }), pol = M.polished(), gold = M.gold({ roughness: .3 });
  const at = (p, y) => [p[0], y, -p[1]], W = 5.8, H = 4.0;
  const corners = [[-2.7, 1.8], [-2.7, -1.8], [2.7, 1.8], [2.7, -1.8], [.35, 1.86], [.35, -1.86]];

  // base with a machined pocket
  const base = group(), pk = []; for (let i = 0; i <= 70; i++) { const a = .9 + (TAU - 1.8) * i / 70; pk.push([S[0] + Math.cos(a) * 1.88, S[1] + Math.sin(a) * 1.88]); }
  pk.push([.62, -1.72], [2.46, -1.72], [2.7, -1.5], [2.7, 1.5], [2.46, 1.72], [.62, 1.72]);
  put(base, K.plate(K.roundRect(W, H, .14, K.polyPath(pk)), .86, { bevel: .03, curve: 24 }), cast, 0, .5); put(base, K.box(W - .02, .16, H - .02, .05), cast, 0, .06, 0);
  put(base, K.cyl(1.84, .02, .62, { seg: 110, chamfer: .005 }), alu, ...at(S, .15)); put(base, K.cyl(.3, .12, 0, { seg: 50 }), alu, ...at(PV, .19));
  put(base, K.copies(K.cyl(.09, .012, 0, { seg: 24, chamfer: .002 }), corners.map(p => at(p, .933))), M.black({ color: 0x050505 }));
  const filter = group(); put(filter, K.box(.5, .4, .16, .03), M.plastic(0xd9dadb, { roughness: .9 }), 1.1, .4, 1.5, 0, .5); put(filter, K.box(.62, .3, .5, .05), M.plastic(0x22242a), 2.35, .32, -1.35); base.add(filter);

  // platters, spacer and clamp
  const platters = group(), pg = group(); pg.position.set(...at(S, 0)); platters.add(pg);
  const mirror = new K.THREE.MeshPhysicalMaterial({ color: 0xcfd3dc, metalness: 1, roughness: .055, clearcoat: .6, clearcoatRoughness: .03 });
  for (const y of [.4, .64]) put(pg, K.cyl(RP, .035, .5, { seg: 160, chamfer: .008 }), mirror, 0, y);
  put(pg, K.cyl(.62, .2, .5, { chamfer: .01 }), alu, 0, .52); put(pg, K.lathe([[.2, .66], [.66, .66], [.66, .7], [.56, .74], [.2, .74]], { closed: true, seg: 90 }), alu);
  put(pg, K.copies(K.cyl(.055, .04, 0, { seg: 24 }), K.around(6, .42, .755)), M.darkSteel()); put(pg, K.copies(K.cyl(.03, .01, 0, { seg: 6, chamfer: 0 }), K.around(6, .42, .777)), M.black({ color: 0x050505 }));

  const spindle = group(), sg = group(); sg.position.set(...at(S, 0)); spindle.add(sg);
  const rotor = group(); sg.add(rotor); put(rotor, K.lathe([[.1, .3], [.49, .3], [.49, .66], [.1, .66]], { closed: true, seg: 80, chamfer: .02 }), alu); put(rotor, K.lathe([[.5, .27], [.6, .27], [.6, .34], [.5, .34]], { closed: true, seg: 80 }), alu);
  put(rotor, K.copies(K.cyl(.035, .012, 0, { seg: 20, chamfer: 0 }), K.around(6, .42, .665)), M.black({ color: 0x08080a })); put(rotor, K.cyl(.1, .2, 0, { seg: 40, chamfer: .02 }), pol, 0, .62);
  const stator = group(); sg.add(stator); put(stator, K.cyl(.62, .05, .1, { chamfer: .012 }), cast, 0, -.03);
  put(stator, K.copies(K.box(.26, .1, .07, .01), K.around(9, .31, .16)), M.brushed({ color: 0x8b8e94 })); put(stator, K.copies(K.merge([0, 1, 2, 3, 4].map(i => { const g = new K.THREE.TorusGeometry(.068, .015, 8, 20); g.scale(1, 1.15, 1); g.rotateY(Math.PI / 2); g.translate(-.07 + i * .035, 0, 0); return g; })), K.around(9, .33, .16)), M.enamelWire());

  // arm, heads and coil share one pivot
  const pivoted = () => { const g = group(), p = group(); p.position.set(...at(PV, 0)); g.add(p); return [g, p]; };
  const [arm, ag] = pivoted(), [heads, hg] = pivoted(), [vcm, vg] = pivoted();
  const finger = K.poly([[-.1, -.27], [.3, -.26], [1.55, -.1], [1.62, -.06], [1.62, .06], [1.55, .1], [.3, .26], [-.1, .27]], K.polyPath([[.42, -.13], [.42, .13], [1.0, .075], [1.0, -.075]]), K.circlePath(.05, 1.42, 0));
  const armM = M.aluminium({ color: 0xd4d6da, roughness: .4 });
  for (const y of [.28, .52, .76]) put(ag, K.plate(finger, .06, { bevel: .01 }), armM, 0, y);
  put(ag, K.plate(K.roundRect(.72, .62, .2, K.circlePath(.17)), .62, { bevel: .03 }), armM, 0, .52); put(ag, K.cyl(.165, .72, .06, { chamfer: .02 }), pol, 0, .52); put(ag, K.cyl(.05, .1, 0, { seg: 6, chamfer: .005 }), M.darkSteel(), 0, .86);
  put(ag, K.box(.5, .3, .02, .005), M.gloss(0x9c5a1e), .1, .5, .33); put(ag, K.wire([[.3, .5, .34], [.6, .5, .5], [.55, .5, .95], [.2, .5, 1.05]], .012), M.gloss(0x9c5a1e));
  for (const [y, up] of [[.3, 1], [.5, -1], [.54, 1], [.74, -1]]) {
    const s = group(); s.position.set(1.52, y, 0); hg.add(s);
    put(s, K.plate(K.poly([[-.06, -.085], [.12, -.075], [.62, -.025], [.7, -.022], [.7, .022], [.62, .025], [.12, .075], [-.06, .085]]), .012, { bevel: 0 }), M.polished({ roughness: .25 }), 0, up * .02, 0, 0, 0, up * .055);
    put(s, K.box(.085, .022, .07, .004), M.cast({ color: 0x2a2b2f, metalness: .4 }), .68, up * .063); put(s, K.wire([[-.05, up * .03, .06], [.3, up * .045, .045], [.64, up * .066, .02]], .005, { seg: 20, sides: 5 }), gold);
  }
  // fan-shaped coil, wound flat, between two magnet plates
  const fan = (ri, ro, a) => [...Array.from({ length: 9 }, (_, i) => { const t = Math.PI - a + 2 * a * i / 8; return [Math.cos(t) * ro, Math.sin(t) * ro]; }), ...Array.from({ length: 9 }, (_, i) => { const t = Math.PI + a - 2 * a * i / 8; return [Math.cos(t) * ri, Math.sin(t) * ri]; })];
  const turns = []; for (let k = 0; k < 9; k++) for (const y of [-.03, .03]) turns.push(K.wire(fan(.5 + k * .02, 1.12 - k * .024, .5 - k * .03).map(([x, z]) => [x, y, z]), .014, { seg: 90, sides: 6, closed: true }));
  const coilM = M.enamelWire(); put(vg, K.merge(turns), coilM, 0, .52); for (const s of [-1, 1]) put(vg, K.box(.34, .1, .06, .015), armM, -.44, .52, s * .2, 0, s * .25);
  const magA = armAngle(1.25) + Math.PI, sec = (ri, ro, a, b) => { const s = new K.THREE.Shape(); s.absarc(0, 0, ro, a, b, false); s.absarc(0, 0, ri, b, a, true); return s; };
  for (const y of [.36, .68]) for (const [k, c] of [[-1, 0xb9bcc2], [1, 0xa9adb5]]) put(vcm, K.plate(sec(.48, 1.12, magA + (k < 0 ? -.62 : .01), magA + (k < 0 ? -.01 : .62)), .07, { bevel: .012, curve: 24 }), M.polished({ color: c, roughness: .22 }), ...at(PV, y));
  for (const y of [.28, .77]) put(vcm, K.plate(sec(.4, 1.2, magA - .72, magA + .72), .07, { bevel: .015, curve: 28 }), M.brushed({ color: 0xb0b4ba, roughness: .4 }), ...at(PV, y));

  const cover = group(), lid = M.brushed({ color: 0xc9ccd1, roughness: .42, rep: [.4, .4] });
  put(cover, K.plate(K.roundRect(W, H, .14), .07, { bevel: .02 }), lid, 0, .97);
  put(cover, K.plate(K.poly(pk.map(([x, y]) => [x * .97, y * .95])), .05, { bevel: .02, crease: .9 }), lid, 0, 1.02); put(cover, K.cyl(1.2, .012, 1.16, { seg: 120, chamfer: .003 }), M.steel(), ...at(S, 1.05)); put(cover, K.cyl(.34, .014, 0, { seg: 60, chamfer: .004 }), M.steel(), ...at(S, 1.05));
  put(cover, K.plate(K.roundRect(1.5, 2.3, .08), .008, { bevel: 0 }), M.plastic(0xc9c8c2, { roughness: .8 }), 1.75, 1.05, -.15); put(cover, K.copies(K.box(1.1, .004, .035, .001), Array.from({ length: 7 }, (_, i) => [1.7, 1.057, -.95 + i * .16])), M.plastic(0x55565a)); put(cover, K.copies(K.box(.02, .004, .34, .001), Array.from({ length: 26 }, (_, i) => [1.18 + i * .042 + (i % 3) * .008, 1.057, .55])), M.plastic(0x222326));
  put(cover, K.cyl(.035, .02, .015, { seg: 24, chamfer: .002 }), M.black({ color: 0x050505 }), .2, 1.05, 1.25);
  put(cover, K.copies(K.shaft([[.045, .5], [.1, .05]], -.5, { seg: 28, chamfer: .01 }), corners.map(p => at(p, 1.01))), M.darkSteel({ color: 0x7b7f86 })); put(cover, K.copies(K.cyl(.045, .01, 0, { seg: 6, chamfer: 0 }), corners.map(p => at(p, 1.062))), M.black({ color: 0x050505 }));

  const board = group(), tracks = K.tex.tracks([.3, .3]), pcb = M.gloss(0x13427a, { finish: 'tracks', rep: [.3, .3], bump: 1.4, map: tracks, roughness: .46, clearcoat: .3 });
  put(board, K.plate(K.poly([[-2.8, -1.9], [2.2, -1.9], [2.2, -.6], [1.4, .2], [1.4, 1.9], [-2.8, 1.9]], K.circlePath(.68, ...S)), .06, { bevel: .008, curve: 40 }), pcb, 0, -.16);
  const chip = (x, z, w, d, h = .09) => { put(board, K.box(w, h, d, .012), M.plastic(0x17181b, { roughness: .5 }), x, -.19 - h / 2, z); put(board, K.copies(K.box(.02, .02, d + .12, .004), Array.from({ length: Math.round(w / .055) }, (_, i) => [x - w / 2 + .035 + i * .055, -.2, z])), pol); };
  chip(.55, 1.1, .7, .7); chip(.6, -1.2, .5, .34); chip(-2.1, 1.35, .44, .6); chip(1.6, 1.3, .4, .3); put(board, K.copies(K.box(.09, .05, .05, .008), Array.from({ length: 34 }, (_, i) => [-2.4 + (i * .61 % 4.2), -.21, (i * .83 % 3.4) - 1.7]).filter(([x, , z]) => Math.hypot(x - S[0], z) > .8 && !(x > 1.3 && z < .7))), M.plastic(0xb99a6a));
  put(board, K.box(.3, .24, 2.0, .03), M.plastic(0x101114), -2.78, -.1, -.6); put(board, K.copies(K.box(.16, .012, .05, .003), Array.from({ length: 22 }, (_, i) => [-2.86, .025, -1.5 + i * .083])), gold);

  const track = r => { const g = group(); put(g, K.copies(K.box(.02, .006, .07, .001), K.around(110, r, 0).filter((_, i) => (i * 7 % 5) > 1 && i % 11)), M.glow(0x6fc4ff, .9)); return g; };
  const fxP = group(), tr = [.95, 1.2, 1.45, 1.66].map(track); tr.forEach(t => { t.position.set(...at(S, .664)); fxP.add(t); });
  const fxH = group(), ht = track(1.25); ht.position.set(...at(S, .664)); fxH.add(ht);
  const swing = group(), sw = K.spinArrow(1.75, 0xffb35c, .55, .02); swing.position.set(...at(PV, 1.0)); swing.add(sw);

  return {
    rest: [0, .35, 0], wide: [.12, .5, 0], view: [.35, .75, 1], tallView: [.4, .7, 1],
    parts: [
      { id: 'cover', obj: cover, explode: [0, 5.4, 0], view: [.3, .8, 1] },
      { id: 'platters', obj: platters, explode: [-.9, 2.7, 0], win: [.1, .95], fx: fxP, view: [.3, .6, 1] },
      { id: 'heads', obj: heads, explode: [1.1, 3.0, 0], win: [.1, .95], with: { platters: .3, arm: .4 }, fx: fxH, view: [.1, .35, 1] },
      { id: 'arm', obj: arm, explode: [1.1, 2.0, 0], win: [.15, .95], with: { heads: 1, platters: .4, voicecoil: .3 }, frame: ['heads'], view: [.3, .7, 1] },
      { id: 'voicecoil', obj: vcm, explode: [1.6, 1.0, 0], win: [.15, .9], with: { arm: .6, heads: .6 }, fx: swing, frame: ['arm'], view: [.5, .55, 1] },
      { id: 'spindle', obj: spindle, explode: [-.9, 1.35, 0], win: [.2, .9], view: [.3, .5, 1] },
      { id: 'base', obj: base, explode: [0, -.6, 0], win: [.1, .9], view: [.3, .9, 1] },
      { id: 'board', obj: board, explode: [0, -2.4, 0], rest: [Math.PI, 0, 0], view: [.25, 1.1, 1] },
    ],
    update(t) {
      const a = -t * 2.4; pg.rotation.y = a; rotor.rotation.y = a; tr.forEach(q => q.rotation.y = a); ht.rotation.y = a;
      // seek: hold a track, then jump to the next one
      const goals = [1.55, .95, 1.35, 1.1, 1.62, 1.2], n = t / .95, i = Math.floor(n), f = K.smoothstep(n - i, .62, .92), r = K.lerp(goals[i % 6], goals[(i + 1) % 6], f), ang = armAngle(r);
      for (const g of [ag, hg]) g.rotation.y = ang; vg.rotation.y = ang; ht.scale.set(r / 1.25, 1, r / 1.25);
      swing.rotation.y = ang - .27;
    },
  };
} };
