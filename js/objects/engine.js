// Single-cylinder four-stroke engine, cut open. The crankshaft axis is Z; the piston moves along Y.
import * as K from '../kit.js';
const { M, put, group, TAU } = K;
const r = .6, L = 2.0, BORE = .86, HEAD = 3.24, VX = .5, CAMY = 4.98, BASE = .18, LIFT = .22;

export default { build() {
  const cast = M.cast(), red = () => M.gloss(0x8a2218, { roughness: .42, clearcoat: .5 }), pol = M.polished(), forged = M.cast({ color: 0x9a9ca0, roughness: .5, metalness: 1, bump: .5 });

  // --- cylinder with fins, and the crankcase below it ---
  const block = group(), prof = [[BORE + .015, 1.08], [1.3, 1.08], [1.3, 1.3]];
  for (let y = 1.36; y < 3.05; y += .2) prof.push([1.12, y], [1.12, y + .08], [1.62, y + .1], [1.62, y + .15], [1.12, y + .17]);
  prof.push([1.35, 3.12], [1.35, 3.22], [BORE + .015, 3.22]);
  const cylinder = K.cutaway(prof, TAU * .72, cast, red(), { seg: 90, chamfer: .012 }); cylinder.rotation.y = -TAU * .11; block.add(cylinder);
  put(block, K.lathe([[BORE + .012, 1.08], [BORE + .012, 3.22]].reverse(), { arc: TAU * .72, seg: 90 }), M.brushed({ color: 0xd9dadd, roughness: .25, side: K.THREE.DoubleSide }), 0, 0, 0, 0, -TAU * .11);
  const cc = K.cutaway([[1.28, -.72], [1.44, -.72], [1.44, .72], [1.28, .72]], TAU * .77, cast, red(), { seg: 100, chamfer: .02 }); cc.rotation.set(Math.PI / 2, 0, 0); cc.children.forEach(c => { c.rotation.y += -TAU * .635; }); block.add(cc);
  put(block, K.wall(K.circle(1.44, K.circlePath(.24)), .14, { bevel: .02, curve: 60 }), cast, 0, 0, -.72); put(block, K.cyl(.42, .3, .24, { chamfer: .03 }), cast, 0, 0, -.86, Math.PI / 2);
  for (const x of [-1, 1]) put(block, K.box(.5, .3, 1.3, .06), cast, x * 1.35, -1.12, 0);

  // --- piston ---
  const piston = group(), pg = group(); piston.add(pg);
  const ringY = [.5, .4, .3], pp = [[.7, -.42], [.84, -.42], [.84, .24]];
  for (const y of [...ringY].reverse()) pp.push([.84, y - .03], [.78, y - .03], [.78, y + .02], [.84, y + .02]);
  pp.push([.84, .6], [.6, .6], [.5, .57], [0, .56]);
  put(pg, K.lathe([[0, .38], [.68, .34], [.7, -.42], ...pp.slice(1)], { seg: 96, chamfer: .012 }), M.aluminium({ color: 0xd8d9dc, roughness: .4 }));
  for (const y of ringY) put(pg, K.cyl(.858, .044, .79, { seg: 96, chamfer: .006 }), M.darkSteel({ color: 0x3c3f45, roughness: .3 }), 0, y - .005);
  put(pg, K.cyl(.17, 1.5, .1, { chamfer: .015 }), pol, 0, 0, 0, Math.PI / 2);
  for (const z of [-1, 1]) put(pg, K.cyl(.25, .1, .17, { chamfer: .02 }), M.aluminium(), 0, 0, z * .79, Math.PI / 2);

  // --- connecting rod: pivots about the piston pin ---
  const rod = group(), rg = group(); rod.add(rg);
  const beam = K.poly([[-.2, -.2], [-.27, -L + .42], [.27, -L + .42], [.2, -.2]]);
  put(rg, K.wall(beam, .12, { bevel: .03 }), forged); for (const s of [-1, 1]) for (const x of [-1, 1]) put(rg, K.wall(K.poly([[x * .2, -.22], [x * .27, -L + .44], [x * .2, -L + .44], [x * .13, -.22]]), .3, { bevel: .02 }), forged);
  put(rg, K.cyl(.29, .4, .18, { chamfer: .03 }), forged, 0, 0, 0, Math.PI / 2); put(rg, K.cyl(.182, .41, .165, { chamfer: .005 }), M.bronze(), 0, 0, 0, Math.PI / 2);
  put(rg, K.cyl(.46, .38, .33, { chamfer: .03 }), forged, 0, -L, 0, Math.PI / 2); put(rg, K.cyl(.335, .39, .3, { chamfer: .005 }), M.bronze({ color: 0xb8a58a }), 0, -L, 0, Math.PI / 2);
  for (const x of [-1, 1]) { put(rg, K.box(.2, .5, .34, .04), forged, x * .47, -L, 0); put(rg, K.cyl(.075, .12, 0, { seg: 6, chamfer: .01 }), M.darkSteel(), x * .47, -L - .3, 0); put(rg, K.cyl(.055, .7, 0, { seg: 20 }), M.darkSteel(), x * .47, -L, 0); }
  put(rg, K.box(1.18, .012, .36, .002), M.black({ color: 0x0a0a0b }), 0, -L, 0);

  // --- crankshaft and flywheel ---
  const crank = group(), cg = group(); crank.add(cg);
  const lobe = new K.THREE.Shape(); lobe.moveTo(-.34, r + .05); lobe.absarc(0, r, .34, Math.PI, 0, true); lobe.lineTo(.5, -.1); lobe.absarc(0, 0, 1.12, -.35, -Math.PI + .35, true); lobe.lineTo(-.5, -.1); lobe.closePath();
  for (const z of [-1, 1]) put(cg, K.wall(lobe, .24, { bevel: .035, curve: 40 }), forged, 0, 0, z * .36);
  put(cg, K.cyl(.3, .5, 0, { chamfer: .01 }), pol, 0, r, 0, Math.PI / 2);
  put(cg, K.shaft([[.24, .9], [.18, .5]], .46, { chamfer: .02 }), pol, 0, 0, 0, Math.PI / 2); put(cg, K.shaft([[.24, .7], [.17, .7]], .46, { chamfer: .02 }), pol, 0, 0, 0, -Math.PI / 2);
  const holes = K.ringOf(6, .78).map(p => K.circlePath(.17, ...p)); put(cg, K.wall(K.circle(1.25, ...holes, K.circlePath(.17)), .2, { bevel: .03, curve: 60 }), M.steel({ color: 0xa9adb3 }), 0, 0, -1.5); put(cg, K.cyl(1.3, .26, 1.05, { chamfer: .03, seg: 110 }), M.steel({ color: 0xa9adb3 }), 0, 0, -1.5, Math.PI / 2);

  // --- head, cut through the middle so the ports show ---
  const head = group(), mir = p => p.map(([x, y]) => [-x, y]).reverse(), y0 = HEAD, top = 4.34;
  const low = [[-1.55, y0], [-.86, y0], [-.86, y0 + .1], [-1.0, y0 + .3], [-1.2, y0 + .38], [-1.55, y0 + .4]], up = [[-1.55, y0 + .84], [-1.1, y0 + .82], [-.78, y0 + .7], [-VX - .06, y0 + .58], [-VX - .06, top], [-1.55, top]];
  const mid = [[-.15, y0], [.15, y0], [.17, y0 + .14], [.3, y0 + .4], [VX - .06, y0 + .58], [VX - .06, top], [-VX + .06, top], [-VX + .06, y0 + .58], [-.3, y0 + .4], [-.17, y0 + .14]];
  for (const p of [low, up, mid, mir(low), mir(up)]) { put(head, K.wall(K.poly(p), .6, { bevel: .01 }), cast, 0, 0, -.32); put(head, K.wall(K.poly(p), .015, { bevel: 0 }), red(), 0, 0, -.012); }
  put(head, K.box(3.1, top - y0, .62, .05), cast, 0, (y0 + top) / 2, -.9);
  for (let i = 0; i < 4; i++) for (const x of [-1, 1]) put(head, K.box(.24, .06, 1.1, .015), cast, x * 1.62, 3.4 + i * .27 + (i > 0 && i < 3 ? 0 : 0), -.66);
  for (const x of [-1.2, 1.2]) put(head, K.cyl(.12, .1, 0, { seg: 6, chamfer: .015 }), M.darkSteel(), x, top + .05, -.85);

  // --- valves, springs, cams ---
  const valves = group(), cams = group(), V = [], C = [];
  const vMat = [M.polished({ color: 0xc9d3e6 }), M.polished({ color: 0xcdb295, roughness: .3 })];
  const lobePts = Array.from({ length: 120 }, (_, i) => { const a = i / 120 * TAU, d = Math.min(a, TAU - a), q = d < Math.PI / 3 ? LIFT * Math.cos(d * 1.5) ** 2 : 0; return [Math.cos(a) * (BASE + q), Math.sin(a) * (BASE + q)]; });
  const push = ang => { let m = 0; const c = Math.cos(ang), s = Math.sin(ang); for (const [x, y] of lobePts) m = Math.max(m, -(x * s + y * c)); return m - BASE; };
  [-1, 1].forEach((s, i) => {
    const v = group(); valves.add(v); v.position.x = s * VX;
    put(v, K.lathe([[0, HEAD - .02], [.3, HEAD - .02], [.34, HEAD + .02], [.34, HEAD + .05], [.2, HEAD + .12], [.1, HEAD + .24], [.05, HEAD + .42], [.05, 4.72], [0, 4.72]], { seg: 56, chamfer: .008 }), vMat[i]);
    put(v, K.cyl(.21, .07, .05, { seg: 40, chamfer: .012 }), M.steel(), 0, 4.68); put(v, K.cyl(.17, .08, 0, { seg: 40, chamfer: .015 }), pol, 0, 4.76);
    const sp = put(valves, K.spring(.15, .022, 6, .34, { seg: 20 }), M.polished({ color: 0x9fb4d8 }), s * VX, 4.345); V.push({ v, sp });
    const c = group(); c.position.set(s * VX, CAMY, 0); cams.add(c);
    put(c, K.shaft([[.1, .7], [.13, .14], [.1, .62], [.13, .14], [.1, .3]], -1.25, { seg: 40, chamfer: .012 }), M.steel({ color: 0xc4c7cb }), 0, 0, 0, Math.PI / 2);
    put(c, K.wall(K.poly(lobePts), .24, { bevel: .015, crease: .4 }), pol);
    put(c, K.wall(K.poly(K.gearPoints(24, .032)), .1, { bevel: .006, crease: .5 }), M.steel({ color: 0x9da1a7 }), 0, 0, -1.2); C.push(c);
  });

  // --- spark plug ---
  const plug = group(), ceramic = M.gloss(0xd9d6cc, { roughness: .22 }), th = [[.12, 3.36]];
  for (let y = 3.38; y < 3.98; y += .05) th.push([.13, y], [.108, y + .025]);
  put(plug, K.lathe([[0, 3.32], [.1, 3.32], ...th, [.13, 4.0], [.13, 4.05], [0, 4.05]], { seg: 32, chamfer: 0 }), M.steel({ color: 0xc8c8c4 }));
  put(plug, K.cyl(.2, .22, 0, { seg: 6, chamfer: .02 }), M.steel({ color: 0xd4d2cc }), 0, 4.45); put(plug, K.shaft([[.13, .4]], 4.04, { seg: 32 }), M.steel());
  put(plug, K.lathe([[0, 4.55], [.13, 4.55], [.12, 4.72], [.1, 4.78], [.12, 4.82], [.1, 4.88], [.115, 4.92], [.095, 4.98], [.1, 5.3], [0, 5.3]], { seg: 40, chamfer: .012 }), ceramic); put(plug, K.shaft([[.05, .06], [.075, .16]], 5.3, { seg: 24 }), pol);
  put(plug, K.lathe([[0, 3.24], [.045, 3.24], [.05, 3.34], [0, 3.34]], { seg: 24 }), ceramic); put(plug, K.shaft([[.02, .08]], 3.18, { seg: 16 }), pol);
  put(plug, K.wire([[.09, 3.33, 0], [.09, 3.2, 0], [.08, 3.14, 0], [.03, 3.13, 0], [-.02, 3.13, 0]], .02, { seg: 24 }), M.steel());
  const spark = K.halo(.9, 0xa9d2ff); spark.position.set(0, 3.155, .03); const fxPlug = group(spark);

  // burning gas in the cylinder, coloured by stroke
  const gasOf = () => put(group(), new K.THREE.CylinderGeometry(BORE - .02, BORE - .02, 1, 48), M.glow(0xffffff, .3)), gas = [gasOf(), gasOf(), gasOf()], fxOf = i => { const g = group(); g.add(gas[i]); return g; };
  const COL = [0x4f9dff, 0xa06bff, 0xff7a2a, 0x8a8f98].map(c => new K.THREE.Color(c)), fxGas = [0, 1, 2].map(fxOf);

  return {
    rest: [0, 0, 0], wide: [0, 0, 0], view: [.5, .28, 1],
    parts: [
      { id: 'block', obj: block, explode: [-3.7, .7, 0], with: { piston: 1, rod: 1, crank: .3 }, fx: fxGas[0], view: [.15, .25, 1] },
      { id: 'piston', obj: piston, explode: [0, .6, 0], win: [.15, 1], with: { block: .16, rod: .5 }, frame: ['block'], fx: fxGas[1], view: [.4, .3, 1] },
      { id: 'rod', obj: rod, explode: [2.5, -.15, 0], win: [.1, .95], with: { piston: .22, crank: .16 }, view: [.35, .2, 1] },
      { id: 'crank', obj: crank, explode: [0, -.75, 0], with: { rod: .5, piston: .2 }, view: [.65, .3, 1] },
      { id: 'head', obj: head, explode: [3.9, .2, 0], win: [.05, .9], with: { valves: 1 }, frame: ['valves'], fx: fxGas[2], view: [.2, .15, 1] },
      { id: 'valves', obj: valves, explode: [0, 1.3, 0], win: [.1, .9], with: { cams: .7, head: .14 }, frame: ['cams'], view: [.35, .15, 1] },
      { id: 'cams', obj: cams, explode: [0, 1.95, 0], with: { valves: 1 }, frame: ['valves'], view: [.6, .2, 1] },
      { id: 'plug', obj: plug, explode: [-1.5, 1.4, 0], win: [0, .9], fx: fxPlug, view: [.4, .15, 1] },
    ],
    update(t) {
      const th = t * 2.1 + .5, cyc = ((th / TAU) % 2) * 2, stroke = Math.floor(cyc) % 4; // 0 intake, 1 compression, 2 power, 3 exhaust
      const px = Math.sin(th) * r, py = Math.cos(th) * r, pin = py + Math.sqrt(L * L - px * px);
      cg.rotation.z = -th; pg.position.y = pin; rg.position.y = pin; rg.rotation.z = Math.asin(px / L);
      // each lobe points straight down in the middle of its own stroke; cams run at half crank speed
      [[0, .5], [1, 3.5]].forEach(([i, centre]) => {
        const ang = -(cyc - centre) * Math.PI / 4 - Math.PI / 2; C[i].rotation.z = ang; const d = Math.max(0, push(ang));
        V[i].v.position.y = -d; V[i].sp.scale.y = 1 - d / .34;
      });
      const crown = pin + .6, h = Math.max(.02, HEAD - .02 - crown), col = COL[stroke], frac = cyc % 1;
      const a = stroke === 2 ? .75 * (1 - frac * .75) : stroke === 1 ? .16 + .22 * frac : .16;
      gas.forEach(g => { g.scale.y = h; g.position.y = crown + h / 2; g.material.color.copy(col); g.material.opacity = a; g.material.userData.emit = stroke === 2 ? 1.2 : 0; }); // only burning gas gives off light
      spark.material.opacity = cyc > 1.93 && cyc < 2.08 ? 1 : 0;
    },
  };
} };
