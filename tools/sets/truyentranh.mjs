// Bộ Truyện tranh: nhân vật manga tí hon, khối lớn dứt khoát để lên nét mực và chấm tram đẹp.
// Tốt = ninja, Xe = người máy pháo đài, Mã = ngựa hoang, Tượng = pháp sư, Hậu = nữ chiến binh phép thuật, Vua = vua râu xồm.
import { Pen, horse, tube, gown, sphere, ellipsoid, box, cyl, torus, capsule, roundCone, union, blend, ssub, inter, at, rotX, rotY, rotZ, mirrorX, deg, extrude, stretch, grow, displace } from './common.mjs';

const { abs, max, min, sin, cos, hypot, atan2, PI } = Math;
export const materials = { skin: 0, main: 1, second: 2, accent: 3, dark: 4, white: 5, metal: 6, hair: 7, base: 8, glow: 9, trim: 10 };
const M = materials;
const BASE_H = 0.15;
const base = (r) => [
  { lathe: new Pen(0.0001, 0).l(r - 0.012, 0).q(r, 0, r, 0.014).l(r, 0.075).q(r, 0.09, r - 0.015, 0.09).l(r - 0.04, 0.09).l(0.0001, 0.09).pts, mat: M.base, segs: 56 },
  { lathe: [[0.0001, 0.085], [r - 0.055, 0.085], [r - 0.055, BASE_H - 0.012], [r - 0.067, BASE_H], [0.0001, BASE_H]], mat: M.accent, segs: 56 },
];
// Mắt to kiểu manga: tròng trắng, con ngươi, đốm sáng.
function mangaFace(r, y, z = 0, { size = 1, angry = 0.1, mouth = 'smile' } = {}) {
  const skin = blend(r * 0.4, at(0, y, z, ellipsoid(r * 0.98, r, r * 0.95)), mirrorX(at(r * 0.42, y - r * 0.4, z + r * 0.35, sphere(r * 0.4))));
  const ex = r * 0.39;
  const on = (dx, dy, dz, f) => mirrorX(at(ex + dx, y - r * 0.05 + dy, z + r * 0.83 + dz, rotY(deg(-20), f)));
  const white = on(0, 0, 0, ellipsoid(r * 0.235 * size, r * 0.33 * size, r * 0.11));
  const iris = on(-r * 0.03, -r * 0.03, r * 0.05, ellipsoid(r * 0.15 * size, r * 0.235 * size, r * 0.09));
  const shine = union(at(ex + r * 0.02, y + r * 0.07, z + r * 0.965, sphere(r * 0.062)), at(-ex + r * 0.05, y + r * 0.07, z + r * 0.965, sphere(r * 0.062)));
  const brows = mirrorX(capsule(r * 0.18, y + r * (0.42 - angry), z + r * 0.9, r * 0.66, y + r * (0.42 + angry), z + r * 0.72, r * 0.055));
  const lips = mouth === 'smile' ? mirrorX(tube([[0, y - r * 0.6, z + r * 0.83, r * 0.035], [r * 0.12, y - r * 0.57, z + r * 0.82, r * 0.032], [r * 0.22, y - r * 0.48, z + r * 0.8, r * 0.015]], 3)) : capsule(-r * 0.12, y - r * 0.56, z + r * 0.83, r * 0.12, y - r * 0.56, z + r * 0.83, r * 0.035);
  const ears = mirrorX(at(r * 0.98, y - r * 0.05, z, ellipsoid(r * 0.13, r * 0.22, r * 0.17)));
  return { skin: blend(r * 0.1, skin, ears), white, iris, shine, brows, lips };
}
const facing = (F, extra = []) => [
  { f: F.skin, mat: M.skin, h: 0.0125 }, { f: F.white, mat: M.white, h: 0.0085 }, { f: F.iris, mat: M.dark, h: 0.0075 }, { f: F.shine, mat: M.white, h: 0.0055 }, ...extra,
];
const star = (n, r1, r2) => Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + (i * PI) / n; const r = i % 2 ? r2 : r1; return [cos(a) * r, sin(a) * r]; });

// ---- Tốt: ninja ----
const nf = mangaFace(0.2, 0.64, 0, { size: 1.02, angry: 0.12 });
const nBody = blend(0.05, at(0, 0.31, 0, ellipsoid(0.15, 0.17, 0.125)), mirrorX(roundCone(0.075, 0.26, 0, 0.095, 0.185, 0.02, 0.075, 0.06)));
const hood = ssub(0.02, at(0, 0.645, -0.012, ellipsoid(0.222, 0.222, 0.212)), at(0, 0.635, 0.21, ellipsoid(0.165, 0.092, 0.12)));
const pawn = { nodes: {
  body: { parts: [
    ...base(0.33),
    { f: nBody, mat: M.main, h: 0.013 },
    { f: at(0, 0.29, 0, stretch(1, 1.4, 0.85, torus(0.145, 0.021))), mat: M.accent, h: 0.012 },
    { f: mirrorX(at(0.1, 0.172, 0.05, ellipsoid(0.066, 0.036, 0.09))), mat: M.dark, h: 0.012 },
    ...facing(nf, [{ f: nf.brows, mat: M.dark, h: 0.007 }]),
    { f: hood, mat: M.main, h: 0.0125 },
    { f: inter(at(0, 0.755, -0.01, rotX(deg(6), cyl(0.215, 0.034, 0.01))), grow(at(0, 0.645, -0.012, ellipsoid(0.222, 0.222, 0.212)), 0.014)), mat: M.accent, h: 0.0115 },
    { f: at(0, 0.765, 0.185, rotX(deg(-32), box(0.082, 0.036, 0.014, 0.01))), mat: M.metal, h: 0.009 },
    { f: union(tube([[0.02, 0.75, -0.2, 0.026], [0.06, 0.74, -0.29, 0.03], [0.1, 0.66, -0.36, 0.028], [0.13, 0.62, -0.42, 0.008]], 4), tube([[-0.01, 0.75, -0.2, 0.024], [-0.01, 0.69, -0.28, 0.028], [0.01, 0.58, -0.33, 0.026], [0.03, 0.52, -0.38, 0.008]], 4)), mat: M.accent, h: 0.0115 },
    { f: tube([[-0.13, 0.4, 0.02, 0.052], [-0.21, 0.35, 0.05, 0.052], [-0.17, 0.33, 0.14, 0.05]], 4), mat: M.main, h: 0.012 },
    { f: at(-0.165, 0.335, 0.155, sphere(0.052)), mat: M.skin, h: 0.0115 },
    { f: at(0.02, 0.44, -0.155, rotZ(deg(42), union(at(0, -0.05, 0, box(0.022, 0.24, 0.017, 0.01))))), mat: M.dark, h: 0.0105 },
    { f: at(0.02, 0.44, -0.155, rotZ(deg(42), union(at(0, 0.27, 0, box(0.017, 0.075, 0.017, 0.012)), at(0, 0.198, 0, rotY(0, cyl(0.042, 0.009, 0.006)))))), mat: M.trim, h: 0.0095 },
  ] },
  arm: { pivot: [0.13, 0.4, 0.02], parts: [
    { f: tube([[0.13, 0.4, 0.02, 0.052], [0.225, 0.4, 0.05, 0.052], [0.25, 0.48, 0.13, 0.048]], 4), mat: M.main, h: 0.012 },
    { f: at(0.252, 0.505, 0.15, sphere(0.054)), mat: M.skin, h: 0.0115 },
    { f: at(0.255, 0.6, 0.19, rotX(deg(18), extrude(star(4, 0.115, 0.032), 0.011, 0.004))), mat: M.metal, h: 0.0075, err: 0.0009 },
  ] },
} };

// ---- Xe: người máy pháo đài ----
const bot = at(0, 0.42, 0, box(0.19, 0.185, 0.16, 0.045));
const rHead = ssub(0.008, at(0, 0.8, 0, box(0.2, 0.16, 0.18, 0.03)), at(0, 0.985, 0, box(0.13, 0.06, 0.3, 0.008)), at(0, 0.985, 0, box(0.3, 0.06, 0.085, 0.008)), at(0, 0.82, 0.18, box(0.15, 0.058, 0.05, 0.03)));
const rook = { nodes: {
  body: { parts: [
    ...base(0.37),
    { f: bot, mat: M.main, h: 0.0125 },
    { f: mirrorX(union(at(0.105, 0.225, 0.01, box(0.066, 0.07, 0.085, 0.03)), at(0.11, 0.17, 0.035, box(0.078, 0.032, 0.115, 0.024)))), mat: M.second, h: 0.0125 },
    { f: at(0, 0.62, 0, cyl(0.09, 0.05, 0.01)), mat: M.metal, h: 0.012 },
    { f: rHead, mat: M.main, h: 0.0115, err: 0.0013 },
    { f: at(0, 0.82, 0.135, box(0.145, 0.052, 0.018, 0.012)), mat: M.dark, h: 0.01 },
    { f: mirrorX(at(0.062, 0.82, 0.158, rotZ(deg(-10), box(0.043, 0.026, 0.012, 0.01)))), mat: M.glow, h: 0.0075 },
    { f: union(at(0, 0.46, 0.16, rotX(deg(90), cyl(0.082, 0.018, 0.01)))), mat: M.metal, h: 0.0105 },
    { f: at(0, 0.46, 0.172, rotX(deg(90), extrude([[0, 0]], 0.01))), mat: M.glow, h: 0.009, skip: true },
    { f: at(0, 0.46, 0.178, stretch(1, 1, 0.4, sphere(0.055))), mat: M.glow, h: 0.009 },
    { f: mirrorX(union(at(0.225, 0.52, 0, sphere(0.078)))), mat: M.accent, h: 0.0115 },
    { f: mirrorX(at(0.215, 0.79, 0, rotZ(deg(90), cyl(0.05, 0.025, 0.012)))), mat: M.accent, h: 0.0105 },
    { f: union(at(-0.265, 0.4, 0.05, rotX(deg(60), cyl(0.07, 0.11, 0.025))), at(-0.27, 0.34, 0.16, box(0.062, 0.062, 0.062, 0.03))), mat: M.second, h: 0.0115 },
    { f: union(at(0.12, 1.0, -0.1, capsule(0, 0, 0, 0, 0.12, 0, 0.012)), at(0.12, 1.14, -0.1, sphere(0.032))), mat: M.accent, h: 0.0095 },
    ...[-1, 1].flatMap((k) => [{ f: union(at(k * 0.14, 0.565, 0.155, sphere(0.018)), at(k * 0.14, 0.29, 0.155, sphere(0.018))), mat: M.metal, h: 0.0085 }]),
  ].filter((p) => !p.skip) },
  arm: { pivot: [0.225, 0.52, 0], parts: [
    { f: at(0.268, 0.42, 0.08, rotX(deg(80), union(cyl(0.075, 0.12, 0.02), at(0, 0.14, 0, ssub(0.008, cyl(0.092, 0.045, 0.014), at(0, 0.03, 0, cyl(0.058, 0.05))))))), mat: M.second, h: 0.0115 },
    { f: at(0.268, 0.435, 0.2, rotX(deg(80), cyl(0.056, 0.012, 0.004))), mat: M.glow, h: 0.0095 },
  ] },
} };

// ---- Mã: ngựa hoang bờm lửa ----
const h = horse({ mane: 'flame', neck: 1.06, open: 0.9 });
const knight = { nodes: { body: { parts: [
  ...base(0.35),
  { f: h.skin, mat: M.main, h: 0.0155, err: 0.0015, box: [-0.5, 0.13, -0.6, 0.5, 1.5, 0.7] },
  { f: h.mane, mat: M.hair, h: 0.0135, err: 0.0014 },
  { f: mirrorX(at(0.098, 1.016, 0.232, ellipsoid(0.034, 0.047, 0.05))), mat: M.white, h: 0.0085 },
  { f: mirrorX(at(0.115, 1.01, 0.25, ellipsoid(0.024, 0.033, 0.03))), mat: M.dark, h: 0.007 },
  { f: at(0, 0.42, 0, stretch(0.92, 1.25, 1, torus(0.245, 0.03))), mat: M.accent, h: 0.012 },
  { f: at(0, 0.38, 0.272, rotX(deg(8), extrude(star(5, 0.088, 0.04), 0.02, 0.006))), mat: M.trim, h: 0.0085 },
] } } };

// ---- Tượng: pháp sư mũ nhọn ----
const wf = mangaFace(0.155, 0.745, 0.01, { size: 0.9, angry: 0.02 });
const wRobe = gown([[0, 0.15], [0.27, 0.15], [0.275, 0.18], [0.225, 0.32], [0.175, 0.47], [0.145, 0.57], [0.08, 0.64], [0, 0.65]], { folds: 8, depth: 0.022, top: 0.5, flat: 0.92 });
const wHat = union(
  at(0, 0.835, -0.005, rotX(deg(-7), displace(cyl(0.285, 0.014, 0.012), (x, y, z) => 0.0, 1))),
  tube([[0, 0.83, -0.01, 0.165], [0.005, 0.95, -0.02, 0.125], [0.02, 1.08, -0.045, 0.085], [0.05, 1.2, -0.09, 0.05], [0.115, 1.285, -0.12, 0.024], [0.175, 1.27, -0.12, 0.012]], 6),
);
const wBeard = blend(0.03, tube([[0, 0.655, 0.12, 0.085], [0, 0.53, 0.165, 0.08], [0.01, 0.4, 0.2, 0.05], [0.0, 0.3, 0.225, 0.012]], 5), mirrorX(tube([[0.02, 0.69, 0.165, 0.03], [0.1, 0.67, 0.15, 0.034], [0.155, 0.61, 0.11, 0.01]], 4)));
const bishop = { nodes: {
  body: { parts: [
    ...base(0.35),
    { f: wRobe, mat: M.main, h: 0.0135 },
    { f: at(0, 0.44, 0, stretch(1, 1.3, 0.92, torus(0.185, 0.018))), mat: M.trim, h: 0.0115 },
    { f: tube([[-0.125, 0.57, 0, 0.062], [-0.215, 0.47, 0.06, 0.075], [-0.165, 0.42, 0.165, 0.085]], 5), mat: M.main, h: 0.0125 },
    { f: at(-0.15, 0.425, 0.215, sphere(0.05)), mat: M.skin, h: 0.0115 },
    ...facing(wf, [{ f: at(0, 0.7, 0.165, sphere(0.036)), mat: M.skin, h: 0.009 }]),
    { f: mirrorX(tube([[0.03, 0.8, 0.155, 0.018], [0.075, 0.822, 0.14, 0.021], [0.13, 0.81, 0.1, 0.006]], 3)), mat: M.hair, h: 0.0085 },
    { f: wBeard, mat: M.hair, h: 0.0125 },
    { f: wHat, mat: M.main, h: 0.013, err: 0.0015 },
    { f: at(0, 0.862, -0.012, rotX(deg(-7), stretch(1, 1.5, 1, torus(0.163, 0.018)))), mat: M.accent, h: 0.0115 },
    { f: at(0, 0.872, 0.155, rotX(deg(-14), extrude(star(5, 0.06, 0.028), 0.014, 0.004))), mat: M.trim, h: 0.0075 },
    { f: at(0.185, 1.23, -0.12, sphere(0.034)), mat: M.trim, h: 0.0095 },
  ] },
  arm: { pivot: [0.125, 0.57, 0], parts: [
    { f: tube([[0.125, 0.57, 0, 0.062], [0.21, 0.5, 0.06, 0.075], [0.24, 0.5, 0.15, 0.08]], 5), mat: M.main, h: 0.0125 },
    { f: at(0.255, 0.505, 0.21, sphere(0.05)), mat: M.skin, h: 0.0115 },
    { f: tube([[0.26, 0.17, 0.22, 0.016], [0.255, 0.5, 0.22, 0.018], [0.262, 0.86, 0.22, 0.02], [0.225, 0.95, 0.22, 0.021], [0.25, 1.04, 0.22, 0.02], [0.32, 1.04, 0.22, 0.016], [0.335, 0.97, 0.22, 0.008]], 5), mat: M.second, h: 0.0095 },
    { f: at(0.285, 0.975, 0.22, extrude(star(5, 0.062, 0.03), 0.02, 0.006)), mat: M.glow, h: 0.0075 },
  ] },
} };

// ---- Hậu: nữ chiến binh phép thuật ----
const gf = mangaFace(0.175, 0.93, 0, { size: 1.12, angry: 0.03 });
const dress = gown([[0, 0.36], [0.26, 0.355], [0.272, 0.375], [0.2, 0.46], [0.115, 0.555], [0.1, 0.6], [0.122, 0.68], [0.1, 0.74], [0.05, 0.765], [0, 0.77]], { folds: 9, depth: 0.045, top: 0.56, flat: 0.95 });
const petti = gown([[0, 0.32], [0.232, 0.325], [0.24, 0.345], [0.17, 0.44], [0.1, 0.5], [0, 0.51]], { folds: 9, depth: 0.05, top: 0.5, phase: 1.5 });
const tails = mirrorX(union(tube([[0.17, 1.03, -0.04, 0.05], [0.29, 1.05, -0.08, 0.085], [0.37, 0.9, -0.1, 0.09], [0.37, 0.7, -0.08, 0.075], [0.31, 0.56, -0.05, 0.05], [0.345, 0.46, -0.04, 0.01]], 6), tube([[0.33, 0.75, -0.08, 0.05], [0.42, 0.62, -0.08, 0.04], [0.45, 0.53, -0.06, 0.008]], 4)));
const hairCap = blend(0.02, ssub(0.02, at(0, 0.965, -0.03, ellipsoid(0.197, 0.19, 0.188)), at(0, 0.865, 0.17, ellipsoid(0.165, 0.135, 0.15))), mirrorX(tube([[0.03, 1.12, 0.1, 0.05], [0.1, 1.06, 0.15, 0.045], [0.165, 0.95, 0.12, 0.034], [0.175, 0.84, 0.1, 0.008]], 5)), tube([[-0.02, 1.13, 0.09, 0.045], [-0.045, 1.06, 0.165, 0.038], [-0.02, 0.995, 0.18, 0.008]], 4));
const crown = (y, r, hgt, n, t = 0.012) => (x, yy, z) => {
  const a = atan2(z, x);
  const rr = hypot(x, z) - r - (yy - y) * 0.22;
  const top = y + hgt * (0.45 + 0.55 * abs(cos((a * n) / 2)) ** 1.6);
  return max(abs(rr) - t, (yy - top) * 0.6, y - yy);
};
const queen = { nodes: {
  body: { parts: [
    ...base(0.37),
    { f: petti, mat: M.white, h: 0.0135 }, { f: dress, mat: M.main, h: 0.013 },
    { f: mirrorX(roundCone(0.062, 0.36, 0.01, 0.07, 0.24, 0.02, 0.05, 0.043)), mat: M.skin, h: 0.012 },
    { f: mirrorX(union(roundCone(0.07, 0.26, 0.02, 0.075, 0.18, 0.02, 0.054, 0.052), at(0.078, 0.172, 0.055, ellipsoid(0.055, 0.034, 0.085)))), mat: M.accent, h: 0.012 },
    { f: union(mirrorX(at(0.062, 0.715, 0.12, rotZ(deg(22), ellipsoid(0.062, 0.04, 0.024)))), mirrorX(at(0.105, 0.57, -0.13, rotZ(deg(28), ellipsoid(0.12, 0.066, 0.03))))), mat: M.accent, h: 0.0105 },
    { f: union(at(0, 0.715, 0.138, sphere(0.032))), mat: M.glow, h: 0.0085 },
    { f: tube([[-0.105, 0.72, 0, 0.042], [-0.2, 0.62, 0.03, 0.038], [-0.17, 0.52, 0.1, 0.036]], 5), mat: M.skin, h: 0.011 },
    { f: mirrorX(at(0.118, 0.73, 0, sphere(0.06))), mat: M.main, h: 0.0115 },
    { f: at(-0.167, 0.505, 0.112, sphere(0.046)), mat: M.white, h: 0.0105 },
    ...facing(gf, [{ f: gf.lips, mat: M.accent, h: 0.0055 }]),
    { f: hairCap, mat: M.hair, h: 0.0125 }, { f: tails, mat: M.hair, h: 0.0135, err: 0.0015 },
    { f: mirrorX(at(0.2, 1.045, -0.05, ellipsoid(0.04, 0.055, 0.055))), mat: M.accent, h: 0.0105 },
    { f: at(0, 0, -0.03, crown(1.12, 0.108, 0.15, 5)), mat: M.trim, h: 0.0085, err: 0.001, box: [-0.25, 1.05, -0.25, 0.25, 1.35, 0.25] },
    { f: union(at(0, 1.175, 0.098, sphere(0.022)), ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 2 * PI; return at(cos(a) * 0.142, 1.285, sin(a) * 0.142 - 0.03, sphere(0.02)); })), mat: M.glow, h: 0.0075 },
  ] },
  arm: { pivot: [0.105, 0.72, 0], parts: [
    { f: tube([[0.105, 0.72, 0, 0.042], [0.215, 0.7, 0.04, 0.038], [0.27, 0.77, 0.12, 0.036]], 5), mat: M.skin, h: 0.011 },
    { f: at(0.275, 0.785, 0.14, sphere(0.046)), mat: M.white, h: 0.0105 },
    { f: capsule(0.27, 0.55, 0.12, 0.29, 1.08, 0.185, 0.0155), mat: M.white, h: 0.0095 },
    { f: at(0.296, 1.19, 0.2, rotX(deg(8), union(extrude(star(5, 0.105, 0.048), 0.022, 0.008)))), mat: M.glow, h: 0.0085 },
    { f: at(0.296, 1.19, 0.2, rotX(deg(98), torus(0.12, 0.0135))), mat: M.trim, h: 0.0085 },
    { f: mirrorX(at(0, 0, 0, sphere(0.001))), mat: M.trim, h: 0.01, skip: true },
  ].filter((p) => !p.skip) },
} };

// ---- Vua: ông vua râu xồm ----
const bf = mangaFace(0.175, 0.96, 0.02, { size: 0.82, angry: 0.14 });
const kBody = blend(0.06, at(0, 0.47, 0, ellipsoid(0.24, 0.24, 0.19)), at(0, 0.7, 0, ellipsoid(0.23, 0.13, 0.155)));
const kLegs = mirrorX(roundCone(0.1, 0.32, 0, 0.115, 0.22, 0.01, 0.1, 0.085));
const kBeard = blend(0.03, at(0, 0.855, 0.13, ellipsoid(0.165, 0.12, 0.09)), tube([[0, 0.83, 0.15, 0.115], [0, 0.7, 0.205, 0.085], [0.015, 0.585, 0.225, 0.014]], 5), mirrorX(tube([[0.07, 0.83, 0.15, 0.07], [0.105, 0.72, 0.185, 0.05], [0.12, 0.64, 0.19, 0.01]], 4)), mirrorX(tube([[0.015, 0.905, 0.2, 0.036], [0.1, 0.905, 0.185, 0.04], [0.19, 0.955, 0.12, 0.01]], 4)));
const cape = inter(gown([[0, 0.17], [0.37, 0.17], [0.375, 0.19], [0.33, 0.4], [0.29, 0.62], [0.255, 0.78], [0.1, 0.86], [0, 0.86]], { folds: 7, depth: 0.045, top: 0.8, flat: 0.9 }), (x, y, z) => -(gown([[0, 0.1], [0.335, 0.1], [0.295, 0.4], [0.255, 0.62], [0.22, 0.77], [0.08, 0.83], [0, 0.83]], { flat: 0.9 })(x, y, z)), (x, y, z) => z + 0.02 - max(0, y - 0.62) * 0.3);
const king = { nodes: {
  body: { parts: [
    ...base(0.39),
    { f: kBody, mat: M.main, h: 0.0145 }, { f: kLegs, mat: M.dark, h: 0.0135 },
    { f: mirrorX(at(0.12, 0.176, 0.055, ellipsoid(0.085, 0.045, 0.12))), mat: M.second, h: 0.0125 },
    { f: at(0, 0.405, 0, stretch(1, 1.35, 0.82, torus(0.237, 0.027))), mat: M.dark, h: 0.0125 },
    { f: at(0, 0.405, 0.205, box(0.064, 0.05, 0.018, 0.014)), mat: M.trim, h: 0.0095 },
    { f: cape, mat: M.accent, h: 0.0145, err: 0.0016 },
    { f: displace(at(0, 0.795, -0.01, stretch(1, 0.72, 0.82, torus(0.19, 0.068))), (x, y, z) => 0.009 * sin(x * 60) * sin(y * 60) * sin(z * 60), 0.85), mat: M.white, h: 0.0125, err: 0.0018 },
    { f: tube([[-0.23, 0.72, 0, 0.078], [-0.36, 0.58, 0.02, 0.072], [-0.255, 0.47, 0.12, 0.062]], 5), mat: M.main, h: 0.0125 },
    { f: at(-0.23, 0.46, 0.145, sphere(0.07)), mat: M.skin, h: 0.0125 },
    ...facing(bf, [{ f: at(0, 0.925, 0.21, ellipsoid(0.042, 0.036, 0.036)), mat: M.skin, h: 0.0095 }]),
    { f: mirrorX(tube([[0.03, 1.015, 0.185, 0.024], [0.085, 1.05, 0.165, 0.028], [0.15, 1.04, 0.115, 0.008]], 3)), mat: M.hair, h: 0.0095 },
    { f: kBeard, mat: M.hair, h: 0.0125 },
    { f: at(0, 1.0, -0.04, ellipsoid(0.186, 0.165, 0.165)), mat: M.hair, h: 0.0135 },
    { f: at(0, 0, 0.0, crown(1.085, 0.155, 0.2, 5, 0.017)), mat: M.trim, h: 0.0095, err: 0.0011, box: [-0.3, 1.0, -0.3, 0.3, 1.4, 0.3] },
    { f: at(0, 1.13, 0, ellipsoid(0.15, 0.1, 0.15)), mat: M.accent, h: 0.0125 },
    { f: union(at(0, 1.15, 0.172, sphere(0.027)), ...[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * 2 * PI; return at(cos(a) * 0.2, 1.305, sin(a) * 0.2, sphere(0.026)); })), mat: M.glow, h: 0.0085 },
  ] },
  arm: { pivot: [0.23, 0.72, 0], parts: [
    { f: tube([[0.23, 0.72, 0, 0.078], [0.35, 0.62, 0.06, 0.072], [0.36, 0.62, 0.17, 0.064]], 5), mat: M.main, h: 0.0125 },
    { f: at(0.36, 0.625, 0.205, sphere(0.072)), mat: M.skin, h: 0.0125 },
    // Búa khổng lồ.
    { f: capsule(0.36, 0.3, 0.22, 0.36, 1.08, 0.22, 0.021), mat: M.second, h: 0.0105 },
    { f: at(0.36, 1.13, 0.22, rotX(deg(0), box(0.1, 0.095, 0.155, 0.028))), mat: M.metal, h: 0.0115 },
    { f: at(0.36, 1.13, 0.22, union(at(0, 0, 0.135, box(0.112, 0.107, 0.026, 0.018)), at(0, 0, -0.135, box(0.112, 0.107, 0.026, 0.018)))), mat: M.trim, h: 0.0105 },
  ] },
} };

export const models = { pawn, rook, knight, bishop, queen, king };
