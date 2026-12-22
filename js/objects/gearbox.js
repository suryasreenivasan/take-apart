// Planetary gearbox: sun 24, three planets 24, fixed ring 72. Sun in, carrier out, 4:1.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const m = .05, NS = 24, NP = 24, NR = 72, R = (NS + NP) * m / 2;

export default { build() {
  const sq = (s, h, holes = []) => K.plate(K.roundRect(s, s, .42, ...holes), h, { bevel: .035, curve: 24 });
  const corner = 1.86, holes = r => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => K.circlePath(r, x * corner, y * corner));
  const steel = M.steel(), gearSteel = M.brushed({ color: 0xc8c6c0, roughness: .34, rep: [.8, .8] });

  // ring gear, square-bodied, with cooling grooves
  const ring = group();
  const rg = K.polyPath(K.gearPoints(NR, m, { internal: true }));
  put(ring, K.plate(K.roundRect(4.5, 4.5, .42, rg, ...holes(.15)), .3, { bevel: .02, curve: 24, crease: .5 }), gearSteel, 0, .56);
  put(ring, K.plate(K.roundRect(4.5, 4.5, .42, rg, ...holes(.15)), .3, { bevel: .02, curve: 24, crease: .5 }), gearSteel, 0, -.56);
  for (let i = 0; i < 4; i++) put(ring, K.plate(K.roundRect(4.42, 4.42, .4, rg, ...holes(.15)), .17, { bevel: .015, curve: 24, crease: .5 }), gearSteel, 0, -.3 + i * .2);
  put(ring, K.plate(K.roundRect(4.26, 4.26, .36, rg, ...holes(.15)), 1.1, { bevel: 0, curve: 24, crease: .5 }), M.darkSteel({ color: 0x8b8a86 }));

  // sun gear with its hollow input shaft and clamp
  const sun = group();
  put(sun, K.gear(NS, m, 1.25, [K.circlePath(.2)]), M.brushed({ color: 0xd8c9a6, roughness: .3 }));
  put(sun, K.lathe([[.2, -.62], [.42, -.62], [.42, -.95], [.36, -.95], [.36, -1.45], [.52, -1.45], [.52, -2.05], [.2, -2.05]], { closed: true, chamfer: .025 }), steel);
  put(sun, K.box(.05, .62, .7, .01), M.black(), .5, -1.75, 0);
  const clampS = K.capScrew(.075, .35, M.darkSteel()); clampS.rotation.x = Math.PI / 2; clampS.position.set(.36, -1.75, .42); sun.add(clampS);

  // three planets
  const planets = group(), pins = group(), pl = [];
  for (let i = 0; i < 3; i++) {
    const g = group(); planets.add(g);
    put(g, K.gear(NP, m, 1.02, [K.circlePath(.3)]), gearSteel);
    put(g, K.cyl(.4, 1.1, .3), M.polished());
    put(g, K.cyl(.035, .012, 0, { seg: 20, chamfer: 0 }), M.gloss(0xd8572a), .485, .512, 0)
    // needle rollers around a hardened pin
    const n = group(), roll = group(); pins.add(n); n.add(roll);
    put(n, K.lathe([[0, -.86], [.2, -.86], [.2, .86], [0, .86]], { chamfer: .03 }), M.polished());
    put(roll, K.copies(K.lathe([[0, -.42], [.045, -.42], [.045, .42], [0, .42]], { seg: 12, chamfer: .012 }), K.around(14, .25)), M.polished({ roughness: .1 }));
    for (const s of [-1, 1]) put(n, K.cyl(.3, .03, .205, { chamfer: .006 }), M.brass(), 0, s * .54);
    pl.push({ g, n, roll });
  }

  // carrier and output shaft
  const carrier = group();
  const web = K.poly(Array.from({ length: 120 }, (_, i) => { const a = i / 120 * TAU, r = 1.42 + .14 * Math.cos(3 * a); return [Math.cos(a) * r, Math.sin(a) * r]; }),
    ...K.ringOf(3, R).map(p => K.circlePath(.2, ...p)), K.circlePath(.62));
  put(carrier, K.plate(web, .2, { bevel: .03, curve: 28 }), M.brushed({ color: 0xaeb2b8 }), 0, -.72);
  const web2 = K.poly(web.getPoints(1).map(v => [v.x, v.y]), ...K.ringOf(3, R).map(p => K.circlePath(.2, ...p)));
  put(carrier, K.plate(web2, .24, { bevel: .03, curve: 28 }), M.brushed({ color: 0xaeb2b8 }), 0, .74);
  for (const [x, , z, a] of K.around(3, 1.06, 0, TAU / 6)) put(carrier, K.box(.34, 1.3, .62, .06), M.brushed({ color: 0x9da1a8 }), x, 0, z, 0, a);
  put(carrier, K.shaft([[.86, .16], [.7, .5], [.52, .62], [.42, 1.35]], .84, { chamfer: .04 }), steel);
  put(carrier, K.box(.17, .86, .2, .05), M.darkSteel(), .4, 2.68, 0);

  // output bearing
  const br = K.bearing(.71, 1.28, .42, 11), bear = group(br.g); br.g.position.y = 1.27;

  // housings
  const cover = group();
  put(cover, sq(4.5, .32, [K.circlePath(1.29), ...holes(.17)]), M.black(), 0, .9);
  put(cover, K.lathe([[1.29, 1.02], [1.86, 1.02], [1.8, 1.5], [1.5, 1.62], [.62, 1.62], [.62, 1.5], [1.29, 1.49]], { closed: true, chamfer: .03, seg: 96 }), M.black());
  put(cover, K.cyl(.66, .1, .53, { chamfer: .02 }), M.rubber(), 0, 1.6);
  put(cover, K.copies(K.lathe([[.07, 0], [.13, 0], [.13, .02], [.07, .02]], { closed: true, seg: 24, chamfer: .005 }), K.around(4, 1.62, 1.6, TAU / 8)), steel);
  const adapter = group();
  put(adapter, sq(4.5, .5, [K.circlePath(.72), ...holes(.15)]), M.black(), 0, -.97);
  put(adapter, K.lathe([[.72, -1.8], [1.55, -1.8], [1.55, -1.22], [.72, -1.22]], { closed: true, chamfer: .04, seg: 96 }), M.black());
  put(adapter, sq(4.5, .3, [K.circlePath(.8), ...holes(.18)]), M.black(), 0, -1.94);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) put(adapter, K.box(.62, .56, .62, .1), M.black(), x * 1.12, -1.5, z * 1.12);

  const bolts = group(K.screws(.13, 1.95, M.darkSteel({ color: 0x3c3f45 }), [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [x * corner, 1.07, z * corner])));

  const fx = { sun: K.spinArrow(.95, 0xffb35c), carrier: K.spinArrow(1.75, 0xffb35c, 3.6), planets: group() };
  fx.sun.position.y = .95; fx.carrier.position.y = 1.35;
  for (let i = 0; i < 3; i++) { const a = K.spinArrow(.42, 0x7fc4ff, 4.2, .016); a.position.y = .72; a.scale.z = -1; pl[i].arrow = a; fx.planets.add(a); }

  return {
    wide: [0, 0, -Math.PI / 2], tall: [0, 0, 0], view: [.55, .42, 1], tallView: [.6, .5, 1],
    parts: [
      { id: 'adapter', obj: adapter, explode: [0, -3.7, 0], view: [-1, .5, .9] },
      { id: 'sun', obj: sun, explode: [0, -1.75, 0], win: [.1, .9], fx: fx.sun, with: { planets: .22 }, view: [.9, .45, .8] },
      { id: 'ring', obj: ring, explode: [0, -.1, 0], win: [.2, .8], with: { planets: .3, sun: .3 }, view: [.9, .35, .7] },
      { id: 'planets', obj: planets, explode: [0, 2.0, 0], win: [.1, .85], fx: fx.planets, with: { sun: 1, ring: .16 }, view: [1, .4, .55] },
      { id: 'bearings', obj: pins, explode: [0, 4.0, 0], win: [.05, .9], with: { planets: .14 }, view: [.8, .5, 1] },
      { id: 'carrier', obj: carrier, explode: [0, 6.2, 0], fx: fx.carrier, with: { planets: .3 }, view: [-.6, .5, 1] },
      { id: 'bearing', obj: bear, explode: [0, 8.3, 0], view: [1, .4, .8] },
      { id: 'cover', obj: cover, explode: [0, 9.6, 0], view: [1, .5, .8] },
      { id: 'bolts', obj: bolts, explode: [0, 11.6, 0], view: [.6, .4, 1] },
    ],
    update(t) {
      const s = t * 1.5, c = s / 4;
      sun.rotation.y = s; carrier.rotation.y = c; br.inner.rotation.y = c; br.cage.rotation.y = c * .42;
      pl.forEach((p, i) => {
        const a = c + i / 3 * TAU, x = Math.cos(a) * R, z = -Math.sin(a) * R, spin = K.mesh(NS, s, NP, a);
        p.g.position.set(x, 0, z); p.n.position.set(x, 0, z); p.arrow.position.set(x, .72, z);
        p.g.rotation.y = spin; p.roll.rotation.y = c + (spin - c) * .55; p.arrow.rotation.y = spin * .5;
      });
      fx.sun.rotation.y = s; fx.carrier.rotation.y = c;
    },
  };
} };
