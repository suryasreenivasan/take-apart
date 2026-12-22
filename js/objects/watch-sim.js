// One simulation for the whole automatic watch. No drawing here, only numbers, so it can be tested alone.
// Speeds are never typed in: every one follows from the tooth counts in N and the swing of the balance.
// Angles are in radians, anticlockwise seen from the back of the watch (so clockwise seen from the dial).
const TAU = Math.PI * 2, deg = Math.PI / 180;
export const N = {
  rotor: 12, reverser: 30, reverserPinion: 8, reduction: 56, reductionPinion: 8, ratchet: 56, crownWheel: 17,
  barrel: 80, centrePinion: 12, centre: 80, thirdPinion: 10, third: 75, fourthPinion: 10, fourth: 84, escapePinion: 7, escape: 15,
  sweepPinion: 10, cannon: 12, minute: 36, minutePinion: 10, hour: 40,
};
export const BEAT = { perSecond: 6, amplitude: 280 * deg, lift: 50 * deg, roller: .1, reach: .62 };
export const SPRING = { usable: 6.3 }; // turns of the barrel from fully wound to stopped
// Module (tooth size) of each meshing pair: fixes the wheel sizes and how far apart they sit.
export const MOD = { barrel: .03, centre: .02, third: .018, fourth: .0165, rotor: .04, reduction: .026, ratchet: .032, cannon: .025 };
MOD.minute = MOD.cannon * (N.cannon + N.minute) / (N.minutePinion + N.hour); MOD.sweep = MOD.centre * (N.centre + N.thirdPinion) / (N.third + N.sweepPinion);

const P = (p, a, r) => [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r], gap = (a, b, m) => (a + b) * m / 2;
const meet = (a, ra, b, rb, side) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), k = (ra * ra - rb * rb + d * d) / (2 * d), h = side * Math.sqrt(ra * ra - k * k); return [a[0] + (dx * k - dy * h) / d, a[1] + (dy * k + dx * h) / d]; };
// Where every arbor stands on the plate.
export const AT = (() => {
  const C = [0, 0], B = P(C, 150 * deg, gap(N.barrel, N.centrePinion, MOD.barrel)), T = P(C, 60 * deg, gap(N.centre, N.thirdPinion, MOD.centre));
  const F = P(T, -20 * deg, gap(N.third, N.fourthPinion, MOD.third)), E = P(F, -95 * deg, gap(N.fourth, N.escapePinion, MOD.fourth));
  const LINE = -100 * deg, RE = .42, FK = P(E, LINE, RE / Math.cos(30 * deg)), BAL = P(FK, LINE, BEAT.reach);
  const W = P(B, -20 * deg, gap(N.reductionPinion, N.ratchet, MOD.ratchet)), rw = gap(N.reverserPinion, N.reduction, MOD.reduction);
  const R1 = meet(C, gap(N.rotor, N.reverser, MOD.rotor), W, rw, -1), R2 = meet(W, rw, R1, N.reverser * MOD.rotor, 1);
  const cw = gap(N.ratchet, N.crownWheel, MOD.ratchet), CW = [B[0] - Math.sqrt(cw * cw - B[1] * B[1]), 0], MW = P(C, 200 * deg, gap(N.cannon, N.minute, MOD.cannon));
  return { C, B, T, F, E, FK, BAL, W, R1, R2, CW, MW, LINE, RE };
})();
const dir = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
// Angle of gear B so that its teeth fall between those of gear A. Its speed is always -Na / Nb of A's.
const mesh = (Na, ta, Nb, phi) => phi + Math.PI + (Na * (phi - ta) - Math.PI) / Nb;
// How far the fork is pushed over by the ruby pin at balance angle a (the pin works like one tooth of a gear).
const push = a => Math.atan2(BEAT.roller * Math.sin(a), BEAT.reach - BEAT.roller * Math.cos(a)), BANK = push(BEAT.lift / 2);
// The escapement's touching shapes, from the wheel centre. A tooth leads with its tip; each ruby has a face that
// stops the tooth, then a sloped end that the tooth pushes on. Depths follow from how far the fork swings.
const TOOTH_LEAD = .075, UNLOCK = .2, LETGO = .92, RE = AT.RE, arm = RE * Math.tan(30 * deg), travel = 2 * arm * Math.sin(BANK);
export const TOOTH = [[.21, .3], [.07, .315], [0, RE * .985], [-TOOTH_LEAD, RE], [-.035, RE * .9], [-.06, .305]].map(([a, r]) => [Math.cos(a) * r, Math.sin(a) * r]);
export const STONES = [1, -1].map(side => { // corner that locks, corner that lets go, then the back end; relative to the fork's own arbor
  const th = AT.LINE + side * 30 * deg, wide = 2 * Math.PI / N.escape / 2 * .86 - TOOTH_LEAD, lock = P(AT.E, th, RE + travel / 2 - UNLOCK * travel), go = P(AT.E, th - wide, RE + travel / 2 - LETGO * travel);
  const out = th - .1, far = q => P(q, out, .13); return [lock, go, far(go), far(lock)].map(q => [q[0] - AT.FK[0], q[1] - AT.FK[1]]);
});
const spin = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
// How deep a point sits inside a convex outline (negative = outside).
const inside = (q, p) => { let area = 0, d = Infinity; const c = p.map((a, i) => { const b = p[(i + 1) % p.length]; area += a[0] * b[1] - b[0] * a[1]; return ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]); }); for (const v of c) d = Math.min(d, v * Math.sign(area)); return d; };
// Deepest overlap between any tooth tip and either ruby, for given wheel and fork angles.
export function overlap(escape, fork) {
  let most = -1; const st = STONES.map(p => p.map(q => { const v = spin(q, fork); return [v[0] + AT.FK[0] - AT.E[0], v[1] + AT.FK[1] - AT.E[1]]; }));
  for (let k = 0; k < N.escape; k++) for (const c of [2, 3]) { const q = spin(TOOTH[c], escape + k * TAU / N.escape); for (const p of st) most = Math.max(most, inside(q, p)); }
  return most;
}
const wheelAt = beats => AT.LINE - 30 * deg + TOOTH_LEAD - beats * TAU / (2 * N.escape);
// How far the wheel can turn (in half teeth) before a tooth meets a ruby, for each position of the fork: solved once from the shapes.
const FREE = [1, -1].map(up => { let was = 0; return Array.from({ length: 121 }, (_, i) => { const p = i / 120, fork = -up * BANK * (2 * p - 1), k = up > 0 ? -1 : 0; if (p < UNLOCK) return 0; let g = was; while (g < 1 && overlap(wheelAt(k + g + .005), fork) < .001) g += .005; return was = Math.min(1, g); }); });
const free = (up, p) => { const f = FREE[up > 0 ? 0 : 1], x = p * 120, i = Math.min(119, Math.floor(x)); return p >= 1 ? 1 : f[i] + (f[i + 1] - f[i]) * (x - i); };
// A wrist never moves evenly, so the rotor swings by a mix of slow waves.
export const swing = t => 2.7 * Math.sin(t * .95) + 1.6 * Math.sin(t * .41) + .5 * Math.sin(t * 2.3);

export function createSim() {
  const s = { time: 0, seconds: 0, wrist: 0, wound: 4, rotor: 0, slip: 0, ratchet: 0, driving: 0, rate: 1, stopped: false };
  let r1 = 0, r2 = 0, pinion = 0;
  s.step = dt => {
    dt *= s.rate; s.time += dt;
    // --- winding: rotor to spring ---
    s.wrist += dt; const now = swing(s.wrist), d = now - s.rotor; s.rotor = now;
    const spin = -d * N.rotor / N.reverser; r1 += spin; r2 -= spin; // the two reversers mesh, so one always turns the winding way
    s.driving = Math.abs(d) < 1e-7 ? 0 : spin < 0 ? 1 : 2;
    pinion -= Math.abs(spin); // each clutch only grips in the negative direction
    const turn = Math.abs(spin) * N.reverserPinion / N.reduction * N.reductionPinion / N.ratchet; s.ratchet -= turn;
    s.wound += turn / TAU;
    if (s.wound > SPRING.usable) { s.slip += s.wound - SPRING.usable; s.wound = SPRING.usable; } // the bridle slides
    // --- time: spring to escapement ---
    s.stopped = s.wound <= 0; if (!s.stopped) s.seconds += dt;
    s.solve();
    const used = Math.abs(s.barrel - s.barrelWas) / TAU; s.barrelWas = s.barrel; s.wound = Math.max(0, s.wound - used);
  };
  s.solve = () => {
    const n = s.seconds * BEAT.perSecond + .5, k = Math.round(n), up = k % 2 ? -1 : 1;
    s.balance = BEAT.amplitude * Math.sin(Math.PI * n);
    const a = Math.min(BEAT.lift / 2, Math.max(-BEAT.lift / 2, up * s.balance)); // swing through the middle, always seen as minus to plus
    const over = push(a) / BANK; s.fork = -up * BANK * over;
    // first unlock, then the tooth slides along the ruby and pushes, then it drops on to the other ruby
    const p = (over + 1) / 2, go = Math.min(free(up, p), p < UNLOCK ? 0 : p < LETGO ? (p - UNLOCK) / (LETGO - UNLOCK) * .86 : .86 + (p - LETGO) / (1 - LETGO) * .14);
    s.phase = p <= 0 || p >= 1 ? 'locked' : p < UNLOCK ? 'unlock' : p < LETGO ? 'impulse' : 'drop';
    s.beats = k - 1 + go;
    s.escape = wheelAt(s.beats);
    s.fourth = mesh(N.escapePinion, s.escape, N.fourth, dir(AT.E, AT.F));
    s.third = mesh(N.fourthPinion, s.fourth, N.third, dir(AT.F, AT.T));
    s.centre = mesh(N.thirdPinion, s.third, N.centre, dir(AT.T, AT.C));
    s.barrel = mesh(N.centrePinion, s.centre, N.barrel, dir(AT.C, AT.B));
    s.sweep = mesh(N.third, s.third, N.sweepPinion, dir(AT.T, AT.C));
    s.minute = mesh(N.cannon, s.centre, N.minute, dir(AT.C, AT.MW));
    s.hour = mesh(N.minutePinion, s.minute, N.hour, dir(AT.MW, AT.C));
    // winding side
    s.ratchetAngle = s.ratchet; s.reduction = mesh(N.ratchet, s.ratchet, N.reductionPinion, dir(AT.B, AT.W));
    s.crownWheel = mesh(N.ratchet, s.ratchet, N.crownWheel, dir(AT.B, AT.CW));
    s.pinion1 = mesh(N.reduction, s.reduction, N.reverserPinion, dir(AT.W, AT.R1)); s.pinion2 = mesh(N.reduction, s.reduction, N.reverserPinion, dir(AT.W, AT.R2));
    s.reverser1 = mesh(N.rotor, s.rotor, N.reverser, dir(AT.C, AT.R1)); s.reverser2 = mesh(N.reverser, s.reverser1, N.reverser, dir(AT.R1, AT.R2));
  };
  s.solve(); s.barrelWas = s.barrel; s.start = { sweep: s.sweep, centre: s.centre, hour: s.hour };
  return s;
}
