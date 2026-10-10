import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
globalThis.window = undefined;
for (const f of ['src/core.js', 'src/num.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
const N = QM.num; const ok = (name, got, want, tol) => console.log((Math.abs(got - want) <= tol ? 'PASS ' : 'FAIL ') + name, got.toFixed(6), 'want', want.toFixed(6));
// infinite well [0, 1]: E_n = n^2 pi^2 / 2
let bs = N.boundStates({ V: () => 0, xmin: 0, xmax: 1, n: 800, count: 4 });
bs.E.forEach((E, i) => ok('well E' + (i + 1), E, (i + 1) ** 2 * Math.PI ** 2 / 2, 2e-3 * (i + 1) ** 2));
ok('well norm', N.trapz(bs.psi[0].map(v => v * v), bs.dx), 1, 1e-3);
ok('well sign', bs.psi[1][100], Math.SQRT2 * Math.sin(2 * Math.PI * bs.x[100]), 1e-3);
// harmonic oscillator: E_n = n + 1/2
bs = N.boundStates({ V: x => x * x / 2, xmin: -10, xmax: 10, n: 1200, count: 5 });
bs.E.forEach((E, i) => ok('HO E' + i, E, i + 0.5, 2e-3));
// delta barrier: T = 1/(1 + alpha^2/(2E))
let s = N.scatter({ Vleft: 0, deltas: [{ x: 0, alpha: 1 }] }, 0.8);
ok('delta T', s.T, 1 / (1 + 1 / (2 * 0.8)), 1e-9); ok('delta R+T', s.R + s.T, 1, 1e-9);
// rectangular barrier V0=1, width a=2, E=0.6: T = 1/(1 + V0^2 sinh^2(κa)/(4E(V0-E)))
const V0 = 1, a = 2, E = 0.6, kap = Math.sqrt(2 * (V0 - E));
s = N.scatter({ Vleft: 0, steps: [{ x: 0, V: V0 }, { x: a, V: 0 }] }, E);
ok('barrier T', s.T, 1 / (1 + V0 ** 2 * Math.sinh(kap * a) ** 2 / (4 * E * (V0 - E))), 1e-9); ok('barrier R+T', s.R + s.T, 1, 1e-9);
// step up V0=1 at E=1.5: T = 4 k1 k2/(k1+k2)^2
s = N.scatter({ Vleft: 0, steps: [{ x: 0, V: 1 }] }, 1.5); const k1 = Math.sqrt(3), k2 = Math.sqrt(1);
ok('step T', s.T, 4 * k1 * k2 / (k1 + k2) ** 2, 1e-9);
// psi continuity across barrier edge
const pa = s.psi(-1e-9), pb = s.psi(1e-9); ok('psi continuity', Math.hypot(pa.re - pb.re, pa.im - pb.im), 0, 1e-6);
// TDSE free packet: norm conserved, <x> moves at k0, sigma spreads as sqrt(s0^2 + (t/(2 s0))^2)
const T = new N.TDSE({ n: 2048, xmin: -100, xmax: 100, dt: 0.01, absorb: 0 }); T.gaussian(-20, 2, 2);
T.step(500); ok('TDSE norm', T.norm(), 1, 1e-9); ok('TDSE <x>', T.expX(), -20 + 2 * 5, 1e-3);
ok('TDSE sigma', T.sigmaX(), Math.sqrt(4 + (5 / 4) ** 2), 1e-3); ok('TDSE <p>', T.momentum().meanP, 2, 1e-6);
ok('TDSE energy', T.energy(), 2 + 1 / (8 * 4), 1e-6);
// HO coherent state in TDSE oscillates: <x>(t) = x0 cos t
const H = new N.TDSE({ n: 1024, xmin: -20, xmax: 20, dt: 0.005, absorb: 0, V: x => x * x / 2 }); H.gaussian(3, Math.SQRT1_2, 0);
H.step(Math.round(Math.PI / 0.005)); ok('coherent <x>(pi)', H.expX(), -3, 2e-3); ok('coherent width', H.sigmaX(), Math.SQRT1_2, 2e-3);
// Ylm normalization & hydrogen radial normalization
let sum = 0; const nt = 200, np = 200;
for (let i = 0; i < nt; i++) for (let j = 0; j < np; j++) { const th = (i + 0.5) * Math.PI / nt, ph = (j + 0.5) * 2 * Math.PI / np; const y = N.Ylm(3, -2, th, ph); sum += (y.re ** 2 + y.im ** 2) * Math.sin(th) * (Math.PI / nt) * (2 * Math.PI / np); }
ok('Y3,-2 norm', sum, 1, 1e-3);
ok('R32 norm', N.simpson(r => N.hydrogenR(3, 2, r) ** 2 * r * r, 0, 80, 4000), 1, 1e-6);
ok('R21 norm', N.simpson(r => N.hydrogenR(2, 1, r) ** 2 * r * r, 0, 60, 4000), 1, 1e-6);
ok('R10(0)', N.hydrogenR(1, 0, 0), 2, 1e-12);
ok('hoPsi3 norm', N.simpson(x => N.hoPsi(3, x) ** 2, -10, 10, 2000), 1, 1e-8);
// spin precession: start +z, rotate about x by pi/2 -> -y
const sp = N.spin.evolve(N.spin.up(), { x: 1, y: 0, z: 0 }, Math.PI / 2); const b = N.spin.bloch(sp);
ok('spin bloch y', b.y, -1, 1e-9);
// eigHerm on sigma_y
const eh = N.eigHerm([[0, 0], [0, 0]], [[0, -1], [1, 0]]); ok('eigHerm sigma_y low', eh.values[0], -1, 1e-9); ok('eigHerm sigma_y high', eh.values[1], 1, 1e-9);
// shooting: HO ground state energy 0.5 => tail small; 0.6 => blows up
const sh1 = N.shoot({ V: x => x * x / 2, xmin: -6, xmax: 6, E: 0.5, n: 2000 }), sh2 = N.shoot({ V: x => x * x / 2, xmin: -6, xmax: 6, E: 0.6, n: 2000 });
console.log('shoot tail ratio E=0.5 vs 0.6:', Math.abs(sh1.psi[1999] / Math.max(...sh1.psi)).toExponential(2), Math.abs(sh2.psi[1999] / Math.max(...sh2.psi)).toExponential(2));
