// Automatic watch: 21,600 beats an hour. watch-sim.js decides every angle; this file only draws the parts.
import * as K from '../kit.js';
import { N, MOD, AT, SPRING, TOOTH, STONES, createSim } from './watch-sim.js';
const { M, put, group, TAU } = K;
const P = (x, a, r) => [x[0] + Math.cos(a) * r, x[1] + Math.sin(a) * r], deg = Math.PI / 180;
const { C, B, T, F, E, FK, BAL, W, R1, R2, CW, MW, LINE, RE } = AT;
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
  put(centre, K.gear(N.centrePinion, MOD.barrel, .2), pol, 0, .13); put(centre, spoked(N.centre, MOD.centre, .045, .16), gilt, 0, .4); arbor(centre, -.72, .68, .05);
  // centre seconds: a second wheel on the third arbor turns a small pinion whose pin runs down through the hollow centre arbor
  const sweep = wheel(C); train.add(sweep); put(sweep, K.gear(N.sweepPinion, MOD.sweep, .07), pol, 0, .77); put(sweep, K.shaft([[.018, 1.7], [.03, .1]], -.92, { seg: 16, chamfer: .004 }), pol);
  put(third, K.gear(N.thirdPinion, MOD.centre, .14), pol, 0, .4); put(third, spoked(N.third, MOD.third, .04, .13), gilt, 0, .62); put(third, spoked(N.third, MOD.sweep, .035, .13), gilt, 0, .77); arbor(third, -.08, .95);
  put(fourth, K.gear(N.fourthPinion, MOD.third, .12), pol, 0, .62); put(fourth, spoked(N.fourth, MOD.fourth, .04, .13), gilt, 0, .22); arbor(fourth, -.08, .95);

  // --- barrel and mainspring ---
  const barrel = group(), drum = group(); barrel.add(drum); drum.position.set(...at(B, 0));
  put(drum, K.gear(N.barrel, MOD.barrel, .09, [], { bevel: .01 }), gilt, 0, .1);
  put(drum, K.cyl(1.07, .2, 1.0, { seg: 96, chamfer: .012 }), gilt, 0, .21);
  // the mainspring: inner end on the arbor, outer end pressed on the wall. Wound, it hugs the arbor; run down, it lies on the wall.
  const CN = 520, main = K.ribbon(CN, .15); put(drum, main.g, M.polished({ color: 0xaeb9cf, roughness: .24, side: K.THREE.DoubleSide }), 0, .225);
  const coil = wound => { const turns = 5.5 + wound, tight = wound / SPRING.usable; main.set(i => { const k = i / CN; return [k * turns * TAU, .2 + .78 * (tight * (k < .86 ? k * .72 : .62 + (k - .86) / .14 * .38) + (1 - tight) * Math.pow(k, .42)), .011]; }); };
  const axle = group(); axle.position.copy(drum.position); barrel.add(axle); put(axle, K.shaft([[.06, .1], [.2, .3], [.1, .82]], -.08, { seg: 32 }), pol);

  // --- escapement ---
  const escape = group(), ew = wheel(E); escape.add(ew);
  const tooth = []; // club teeth that lean the way the wheel turns
  for (let i = 0; i < N.escape; i++) { const a = i / N.escape * TAU, c = Math.cos(a), s = Math.sin(a); tooth.push(...[...TOOTH].reverse().map(([x, y]) => [x * c - y * s, x * s + y * c])); }
  const eh = [0, 1, 2, 3].map(i => K.circlePath(.075, ...P(C, i * TAU / 4 + .3, .18)));
  put(ew, K.plate(K.poly(tooth, ...eh), .05, { bevel: .006, crease: .4 }), pol, 0, .5); put(ew, K.gear(N.escapePinion, MOD.fourth, .16), pol, 0, .22); arbor(ew, -.08, .95, .03);

  const fork = group(), lever = group(); fork.add(lever); lever.position.set(...at(FK, 0));
  const D = LINE, back = D + Math.PI, lp = r => [Math.cos(D) * r, Math.sin(D) * r];
  const bar = (a, b, w0, w1) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2; return K.poly([P(a, t, w0), P(a, t + Math.PI, w0), P(b, t + Math.PI, w1), P(b, t, w1)]); };
  for (const st of STONES) {
    const back2 = [(st[2][0] + st[3][0]) / 2, (st[2][1] + st[3][1]) / 2], mid = [st[0][0] * .3 + back2[0] * .7, st[0][1] * .3 + back2[1] * .7], up = Math.atan2(st[0][1] - st[3][1], st[0][0] - st[3][0]);
    put(lever, K.plate(bar([0, 0], mid, .055, .04), .045, { bevel: .008 }), pol, 0, .5);
    put(lever, K.plate(bar(P(back2, up, -.012), P(back2, up, .075), .043, .038), .05, { bevel: .006 }), pol, 0, .5); // the slot that grips the ruby
    put(lever, K.plate(K.poly(st), .062, { bevel: .003 }), ruby, 0, .5);
  }
  put(lever, K.plate(bar([0, 0], lp(.42), .045, .026), .05, { bevel: .008 }), pol, 0, .5);
  for (const s of [-1, 1]) put(lever, K.plate(bar(P(lp(.4), D + Math.PI / 2, s * .022), P(lp(.53), D + Math.PI / 2, s * .06), .02, .012), .05, { bevel: .005 }), pol, 0, .5);
  put(lever, K.cyl(.075, .07, 0, { seg: 28 }), pol, 0, .5); arbor(lever, -.02, .95, .025);

  // --- balance wheel and hairspring ---
  const balance = group(), bw = wheel(BAL); balance.add(bw);
  put(bw, K.cyl(.95, .11, .84, { seg: 120, chamfer: .014 }), gilt, 0, .86);
  for (let i = 0; i < 3; i++) put(bw, K.box(.88, .05, .07, .012), gilt, Math.cos(i * TAU / 3) * .43, .86, -Math.sin(i * TAU / 3) * .43, 0, i * TAU / 3);
  put(bw, K.copies(K.shaft([[.028, .05], [.045, .05]], 0, { seg: 18, chamfer: .008 }), K.around(12, .94, .86, .26).map(([x, y, z, a]) => [x, y, z, a, 0, -Math.PI / 2])), gilt);
  arbor(bw, .3, 1.3, .04); put(bw, K.cyl(.13, .04, 0, { seg: 40 }), pol, 0, .62); put(bw, K.cyl(.09, .07, 0, { seg: 28 }), pol, 0, 1.0);
  put(bw, K.cyl(.02, .16, 0, { seg: 16, chamfer: .004 }), ruby, Math.cos(back) * .1, .53, -Math.sin(back) * .1);
  const hair = group(); hair.position.set(...at(BAL, 1.02)); balance.add(hair);
  const HN = 640, turns = 9, hairs = K.ribbon(HN, .07); put(hair, hairs.g, blue);
  // The inner end turns with the balance, the outer end is pinned: the coils breathe in and out.
  const breathe = th => hairs.set(i => { const k = i / HN; return [back + k * turns * TAU + th * (1 - k), .09 + .56 * k * (1 + .1 * Math.sin(Math.PI * k) * -Math.sign(th) * Math.min(1, Math.abs(th) / 4)), .012]; });
  breathe(0); coil(4);

  // --- plates ---
  const plate = group(), R0 = 3;
  put(plate, K.plate(K.circle(R0, ...[C].map(p => K.circlePath(.1, ...p))), .3, { bevel: .03, curve: 90 }), plateMat('perlage', [.55, .55]), 0, -.17);
  put(plate, K.cyl(R0 + .1, .1, R0 - .1, { seg: 128 }), M.steel({ color: 0xcfcdc8 }), 0, -.26);
  for (const p of [T, F, E, FK]) jewel(plate, p, 0); jewel(plate, BAL, .02, .13); put(plate, K.cyl(1.14, .02, 1.1, { seg: 90, chamfer: .004 }), gilt, ...at(B, -.012));
  const posts = [P(C, 95 * deg, 2.6), P(C, 215 * deg, 2.55), P(C, 20 * deg, 2.55)];
  for (const p of posts) put(plate, K.cyl(.2, .94, 0, { seg: 40 }), M.steel({ color: 0xcfcdc8 }), ...at(p, .45));
  const cockFoot = P(BAL, -45 * deg, 1.28); put(plate, K.cyl(.24, 1.1, 0, { seg: 40 }), M.steel({ color: 0xcfcdc8 }), ...at(cockFoot, .53));

  // --- bridges: a big one over the train, a small cock over the balance ---
  const bridge = group(), Rb = 2.86, Rc = 1.12, ab = Math.atan2(BAL[1], BAL[0]), out = [];
  for (let i = 0; i <= 90; i++) out.push(P(C, ab + .62 + (TAU - 1.24) * i / 90, Rb));
  for (let i = 0; i <= 40; i++) out.push(P(BAL, ab - 80 * deg - 200 * deg * i / 40, Rc)); // room for the balance to swing
  const win = (p, r) => K.circlePath(r, ...p);
  const stripes = plateMat('stripes', [1.4, 1.4], { color: 0xc6c3bc });
  put(bridge, K.plate(K.poly(out, win(P(T, 95 * deg, .32), .28), win(P(C, -110 * deg, .5), .3), win(P(F, 30 * deg, .42), .2), win([-2.5, 0], .22)), .16, { bevel: .03, curve: 40, crease: .5 }), stripes, 0, 1.0);
  for (const p of [C, T, F, E]) { if (Math.hypot(p[0] - BAL[0], p[1] - BAL[1]) > Rc + .1) jewel(bridge, p, 1.07, p === C ? .13 : .1); }
  for (const p of posts) screw(bridge, p, 1.11, .14);
  const cock = K.poly([P(cockFoot, 45 * deg, .34), P(cockFoot, 0, .36), P(cockFoot, -45 * deg, .36), P(cockFoot, -90 * deg, .36), P(cockFoot, -135 * deg, .34), P(BAL, -160 * deg, .26), P(BAL, 170 * deg, .27), P(BAL, 135 * deg, .28), P(BAL, 100 * deg, .27), P(BAL, 70 * deg, .26)]);
  put(bridge, K.plate(cock, .16, { bevel: .03, crease: .7 }), stripes, 0, 1.36); jewel(bridge, BAL, 1.43, .12); screw(bridge, cockFoot, 1.47, .15);

  // --- winding work: two reversing wheels, a reduction wheel and the ratchet wheel ---
  const flatSteel = () => M.steel({ color: 0xd8d6d0, roughness: .34 }), red = M.anodised(0x9c4a86, { roughness: .36 });
  const wind = group(), ratchet = wheel(B), redu = wheel(W), rev = [wheel(R1), wheel(R2)], pin = [wheel(R1), wheel(R2)]; wind.add(ratchet, redu, ...rev, ...pin);
  put(ratchet, K.gear(N.ratchet, MOD.ratchet, .08, [], { bevel: .012 }), flatSteel(), 0, 1.18); screw(ratchet, C, 1.24, .16);
  put(redu, spoked(N.reduction, MOD.reduction, .05, .16), gilt, 0, 1.3); put(redu, K.gear(N.reductionPinion, MOD.ratchet, .1), pol, 0, 1.19); arbor(redu, 1.06, 1.58);
  for (let i = 0; i < 2; i++) {
    put(rev[i], K.gear(N.reverser, MOD.rotor, .06, [K.circlePath(.37), ...[0, 1, 2, 3, 4, 5].map(k => K.circlePath(.055, ...P(C, k * TAU / 6, .45)))], { bevel: .006 }), red, 0, 1.43);
    put(pin[i], K.gear(N.reverserPinion, MOD.reduction, .1), pol, 0, 1.3); put(pin[i], K.gear(10, .042, .05), pol, 0, 1.43); arbor(pin[i], 1.06, 1.58);
    for (const s of [0, 1]) { const c = P(C, s * Math.PI + .5, .335), l = put(rev[i], K.plate(K.poly([[-.03, -.03], [.13, -.075], [.15, -.05], [.03, .04]]), .045, { bevel: .006 }), flatSteel(), ...at(c, 1.43)); l.rotation.y = s * Math.PI + 2.35; }
  }
  // the click: a sprung catch that lets the ratchet wheel turn one way only
  const cp = P(B, 80 * deg, 1.12); put(wind, K.plate(K.poly([P(cp, 0, .09), P(cp, 90 * deg, .09), P(cp, 170 * deg, .1), P(B, 98 * deg, .9), P(B, 95 * deg, .87), P(cp, -90 * deg, .09)]), .07, { bevel: .01 }), blue, 0, 1.18); screw(wind, cp, 1.24, .07);

  // --- keyless works: crown, stem, winding pinion, sliding pinion, crown wheel ---
  const keyless = group(), crownW = wheel(CW), stem = group(); keyless.add(crownW, stem); stem.position.set(CW[0], .72, 0); stem.rotation.z = Math.PI / 2;
  put(crownW, K.gear(N.crownWheel, MOD.ratchet, .08, [], { bevel: .012 }), flatSteel(), 0, 1.18); screw(crownW, C, 1.24, .1);
  put(crownW, K.copies(K.box(.09, .09, .045, .008), K.around(N.crownWheel, .21, 1.11)), flatSteel());
  const rib = (n, m, h) => K.plate(K.poly(K.gearPoints(n, m, {}), K.circlePath(.05)), h, { bevel: .012, crease: .5 });
  put(stem, K.shaft([[.03, .3], [.05, .5], [.085, 1.1]], -.6, { seg: 28 }), pol); put(stem, rib(16, .042, .13), flatSteel(), 0, .25); put(stem, rib(12, .034, .22), flatSteel(), 0, -.06); put(stem, K.cyl(.13, .05, .05), flatSteel(), 0, -.06);
  const crownMat = M.brushed({ roughness: .3 }); put(stem, K.plate(K.poly(K.gearPoints(30, .034, {})), .36, { bevel: .05, crease: .5 }), crownMat, 0, 1.86); put(stem, K.cyl(.45, .42, 0, { chamfer: .07 }), crownMat, 0, 1.87); put(stem, K.cyl(.26, .3, 0), crownMat, 0, 1.58);
  const yoke = put(keyless, K.plate(K.poly([[-2.0, -.62], [-1.85, -.66], [-1.9, -.3], [-2.02, -.12], [-2.12, -.12], [-2.04, -.34]]), .05, { bevel: .008 }), blue, 0, .72);

  // --- rotor: a half disc with a heavy rim, on a ball bearing ---
  const rotor = group(), swing = group(), autoB = group(); rotor.add(swing, autoB);
  const sector = (r0, r1, a0, a1, n = 60) => { const p = []; for (let i = 0; i <= n; i++) p.push(P(C, a0 + (a1 - a0) * i / n, r1)); for (let i = n; i >= 0; i--) p.push(P(C, a0 + (a1 - a0) * i / n, r0)); return p; };
  const rotMat = plateMat('stripes', [1.1, 1.1], { color: 0xc9c6bf });
  put(swing, K.plate(K.poly(sector(.42, 2.42, -92 * deg, 92 * deg), ...[-56, 0, 56].map(a => K.polyPath(sector(1.95, 2.12, (a - 21) * deg, (a + 21) * deg, 20)))), .07, { bevel: .015, crease: .5 }), rotMat, 0, 1.76);
  put(swing, K.plate(K.poly(sector(2.34, 2.92, -93 * deg, 93 * deg)), .3, { bevel: .03, crease: .5 }), M.brushed({ color: 0x9b958c, roughness: .4 }), 0, 1.74);
  const bear = K.bearing(.17, .44, .1, 7); bear.g.position.y = 1.76; swing.add(bear.outer); bear.outer.position.y = bear.cage.position.y = bear.inner.position.y = 1.76; rotor.add(bear.cage); autoB.add(bear.inner);
  put(swing, K.gear(N.rotor, MOD.rotor, .12, [K.circlePath(.1)]), pol, 0, 1.43); put(swing, K.cyl(.36, .025, .1), pol, 0, 1.685); put(swing, K.cyl(.19, .2, .1), pol, 0, 1.58); put(autoB, K.cyl(.09, .72, 0, { seg: 24 }), pol, 0, 1.42); screw(autoB, C, 1.83, .15);

  // --- motion works, under the dial: cannon pinion, minute wheel, hour wheel ---
  const motion = group(), cannon = wheel(C), minuteW = wheel(MW), hourW = wheel(C); motion.add(cannon, minuteW, hourW);
  put(cannon, K.gear(N.cannon, MOD.cannon, .1, [K.circlePath(.055)]), pol, 0, -.41); put(cannon, K.cyl(.085, .5, .055, { seg: 28, chamfer: .004 }), pol, 0, -.62);
  put(minuteW, spoked(N.minute, MOD.cannon, .05, .13, 4), gilt, 0, -.41); put(minuteW, K.gear(N.minutePinion, MOD.minute, .1), pol, 0, -.51); put(minuteW, K.cyl(.035, .3, 0, { seg: 18 }), pol, 0, -.42);
  put(hourW, K.gear(N.hour, MOD.minute, .05, [K.circlePath(.095), ...[0, 1, 2, 3].map(i => K.circlePath(.09, ...P(C, i * TAU / 4, .28)))]), gilt, 0, -.52); put(hourW, K.cyl(.125, .26, .095, { seg: 32, chamfer: .004 }), gilt, 0, -.65);

  // --- dial and hands, facing the other way ---
  const face = group(), rays = [1 / 6, 1 / 6], dial = M.gloss(0x2a4a92, { finish: 'sunray', rep: rays, bump: 1.1, map: K.tex.sunray(rays), metalness: .55, roughness: .42 }), DY = -.2;
  put(face, K.plate(K.circle(2.96, K.circlePath(.14)), .07, { bevel: .015, curve: 90 }), dial, 0, -.42 + DY);
  put(face, K.copies(K.box(.42, .05, .07, .012), K.around(12, 2.48, -.47 + DY).filter((_, i) => i % 3)), pol); put(face, K.copies(K.box(.55, .06, .14, .015), K.around(4, 2.42, -.475 + DY)), pol);
  put(face, K.copies(K.box(.1, .012, .018, .003), K.around(60, 2.82, -.459 + DY)), M.gloss(0xe8e6df));
  const hand = (len, w, y, m = pol) => { const g = group(); put(g, K.plate(K.poly([[-.35, -w * .5], [-.35, w * .5], [0, w], [len * .7, w * .75], [len, .012], [len, -.012], [len * .7, -w * .75], [0, -w]], K.circlePath(w * .6)), .03, { bevel: .008 }), m, 0, y); put(g, K.cyl(Math.max(w * 1.5, .07), .045, w * .8, { seg: 28, chamfer: .004 }), m, 0, y); face.add(g); return g; };
  const hh = hand(1.45, .1, -.54 + DY), mh = hand(2.3, .075, -.6 + DY), sh = hand(2.5, .022, -.67 + DY, M.gloss(0xd8572a));

  // --- case: band, lugs and front crystal; the back is its own part ---
  const casing = group(), caseMat = () => M.brushed({ color: 0xc8cace, roughness: .34 });
  put(casing, K.lathe([[3.2, -1.02], [3.02, -1.02], [3.02, -1.22], [3.3, -1.26], [3.72, -.86], [3.78, -.5], [3.78, 1.55], [3.62, 1.82], [3.2, 1.82]], { closed: true, seg: 128, chamfer: .03 }), caseMat());
  const lug = K.wall(K.poly([[-.62, -.55], [-.1, -.5], [.45, -.22], [.95, .3], [1.22, .95], [1.2, 1.2], [1.0, 1.24], [.7, 1.0], [.2, .95], [-.62, 1.0]]), .62, { bevel: .09, crease: .7 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(casing, lug, caseMat(), sx * 1.72, .3, sz * 3.35, 0, -sz * Math.PI / 2, 0);
  put(casing, K.lathe([[0, -1.2], [2.6, -1.18], [3.02, -1.1], [3.02, -1.02], [0, -1.08]], { seg: 96, chamfer: .01 }), M.glass(0xdfe8ff, { opacity: .1 }));
  const rear = group(); put(rear, K.lathe([[2.75, 1.98], [3.3, 1.98], [3.5, 2.06], [3.5, 2.2], [3.2, 2.3], [2.75, 2.24]].map(([r, y]) => [r, y - .12]), { closed: true, seg: 128, chamfer: .02 }), caseMat());
  put(rear, K.cyl(2.76, .07, 0, { seg: 96, chamfer: .01 }), M.glass(0xdfe8ff, { opacity: .1 }), 0, 1.99); put(rear, K.copies(K.box(.16, .12, .2, .02), K.around(6, 3.38, 2.11)), M.darkSteel());

  const fx = { barrel: K.spinArrow(1.3, 0xffb35c, 3.2) }; fx.barrel.position.set(...at(B, .5));
  // ---------- one simulation moves everything ----------
  const sim = createSim(), noon = Math.PI / 2, START = [10, 9.6]; let last = 0, wasWound = -1, follow = false, glowAt = 0, lastFocus = null;
  const chain = [['Rotor', swing], ['Reversing wheels', ...rev, ...pin], ['Reduction wheel', redu], ['Ratchet wheel', ratchet], ['Mainspring and barrel', barrel], ['Centre wheel', centre], ['Third wheel', third], ['Fourth wheel', fourth],
    ['Escape wheel', ew], ['Pallet fork', lever], ['Balance', bw, hair], ['Motion works', motion, sweep], ['Hands', hh, mh, sh]];
  chain.forEach(([, ...objs]) => { const own = new Map(); objs.forEach(o => o.traverse(m => { if (m.isMesh) { if (!own.has(m.material)) own.set(m.material, m.material.clone()); m.material = own.get(m.material); } })); });
  const lamp = new K.THREE.Color(0xff8a1e), slowParts = ['escape', 'fork', 'balance'];
  const api = {
    sim, chain: chain.map(c => c[0]), slow: null, slowed: false, now: -1, // slow: null lets each part choose
    follow(on) { follow = on; face.children.forEach(m => { if (m.isMesh) m.visible = !on; }); /* only the hands stay, so they show from behind */ glowAt = 0; this.now = -1; },
    solid: ['rotor', 'winding', 'barrel', 'train', 'escape', 'fork', 'balance', 'motion', 'dial'],
  };
  const draw = () => {
    const s = sim; swing.rotation.y = s.rotor - Math.PI / 2; /* the heavy side hangs down */ bear.cage.rotation.y = s.rotor * .62;
    rev[0].rotation.y = s.reverser1; rev[1].rotation.y = s.reverser2; pin[0].rotation.y = s.pinion1; pin[1].rotation.y = s.pinion2; redu.rotation.y = s.reduction; ratchet.rotation.y = axle.rotation.y = s.ratchetAngle; crownW.rotation.y = s.crownWheel;
    drum.rotation.y = s.barrel; centre.rotation.y = cannon.rotation.y = s.centre; third.rotation.y = s.third; fourth.rotation.y = s.fourth; sweep.rotation.y = s.sweep; ew.rotation.y = s.escape;
    lever.rotation.y = s.fork; bw.rotation.y = s.balance; breathe(s.balance); minuteW.rotation.y = s.minute; hourW.rotation.y = s.hour;
    if (Math.abs(s.wound - wasWound) > .01) coil(wasWound = s.wound);
    // each hand is pressed on to its own wheel, so it only adds the time the watch was set to
    mh.rotation.y = noon + START[1] / 60 * TAU + s.centre - s.start.centre; hh.rotation.y = noon + (START[0] + START[1] / 60) / 12 * TAU + s.hour - s.start.hour; sh.rotation.y = noon + START[1] % 1 * TAU + s.sweep - s.start.sweep;
  };
  draw();
  return {
    api, wide: [.0, 0, -Math.PI / 2 + .35, Math.PI / 2], tall: [.35, 0, 0, Math.PI / 2], view: [.5, .4, 1], tallView: [.35, .7, 1],
    parts: [
      { id: 'case', obj: casing, explode: [0, -5.6, 0], view: [-1, .3, .7] },
      { id: 'dial', obj: face, explode: [0, -3.7, 0], view: [-1, .12, .5] },
      { id: 'motion', obj: motion, explode: [0, -2.4, -3.3], win: [.05, .95], view: [-1, .3, .6], with: { train: .12 } },
      { id: 'plate', obj: plate, explode: [0, -1.2, 0], win: [.1, .9], view: [1, .5, .7] },
      { id: 'keyless', obj: keyless, explode: [-2.6, 0, 0], win: [.1, .8], with: { winding: .25 }, view: [1, .5, .8] },
      { id: 'barrel', obj: barrel, explode: [0, 1.2, 0], win: [.1, .85], fx: fx.barrel, with: { train: .25 }, view: [1, .35, .6] },
      { id: 'train', obj: train, explode: [0, 2.5, 0], win: [.1, .85], with: { barrel: .2, escape: .3 }, view: [1, .4, .7] },
      { id: 'escape', obj: escape, explode: [0, 3.6, 0], win: [.05, .9], with: { fork: 1, train: .12 }, frame: ['fork'], view: [1, .28, .35] },
      { id: 'fork', obj: fork, explode: [0, 4.4, 0], win: [.05, .9], with: { escape: 1, balance: .14 }, frame: ['escape'], view: [1, .28, .35] },
      { id: 'balance', obj: balance, explode: [0, 5.5, 0], with: { fork: .5, escape: .3 }, view: [1, .4, .6] },
      { id: 'bridge', obj: bridge, explode: [0, 7.4, 0], view: [1, .45, .7] },
      { id: 'winding', obj: wind, explode: [0, 8.9, 0], with: { rotor: .1, barrel: .15 }, view: [1, .35, .5] },
      { id: 'rotor', obj: rotor, explode: [0, 10.4, 0], with: { winding: .35 }, view: [1, .4, .6] },
      { id: 'back', obj: rear, explode: [0, 12.2, 0], view: [1, .4, .7] },
    ],
    update(t, focus) {
      const dt = Math.max(0, t - last); last = t;
      if (focus !== lastFocus) { lastFocus = focus; if (api.slow === false) api.slow = null; }
      api.slowed = api.slow ?? slowParts.includes(focus); const want = api.slowed ? 1 / 12 : 1; sim.rate += (want - sim.rate) * (1 - Math.exp(-6 * dt)); if (Math.abs(want - sim.rate) < .001) sim.rate = want;
      if (dt) sim.step(dt);
      draw();
      if (!follow && api.lit) { chain.forEach(([, ...o]) => o.forEach(q => q.traverse(m => m.isMesh && m.material.emissive?.setScalar(0)))); api.lit = false; }
      if (follow) {
        glowAt += dt / .9; const at = glowAt % (chain.length + 2); api.lit = true; api.now = dt || glowAt ? Math.min(chain.length - 1, Math.floor(at)) : -1;
        chain.forEach(([, ...o], i) => { const k = glowAt ? K.clamp(at - i + .25, 0, 1) * (i === api.now ? 1 : .35) : .5; o.forEach(q => q.traverse(m => { if (m.isMesh && m.material.emissive) m.material.emissive.copy(lamp).multiplyScalar(k * .8); })); });
      }
    },
  };
} };
