// Bộ Siêu anh hùng: nhân vật gốc, giáp công nghệ và năng lượng phát sáng.
// Tốt = vệ binh, Xe = tháp chỉ huy, Mã = thiên mã cơ giáp, Tượng = huyền sư, Hậu = nữ thần ánh sáng, Vua = chiến vương.
import { Pen, horse, tube, face, gown, sphere, ellipsoid, box, cyl, cone, torus, capsule, roundCone, union, blend, ssub, at, rotX, rotY, rotZ, mirrorX, mirrorZ, polar, deg, extrude, stretch, revolve, grow, clamp, mix, smoothstep } from './common.mjs';

const { abs, max, min, sin, cos, hypot, atan2, PI } = Math;
export const materials = { skin: 0, suit: 1, suit2: 2, metal: 3, dark: 4, cape: 5, energy: 6, hair: 7, base: 8, plate: 9, visor: 10 };
const M = materials;
const BASE_H = 0.16;
const base = (r) => [
  { lathe: new Pen(0.0001, 0).l(r - 0.03, 0).l(r, 0.03).l(r, 0.062).l(r - 0.022, 0.072).l(r - 0.022, 0.086).l(r, 0.096).l(r - 0.03, 0.135).l(r - 0.06, 0.135).l(r - 0.07, BASE_H).l(0.0001, BASE_H).pts, mat: M.base, segs: 48 },
  { lathe: [[r - 0.02, 0.071], [r - 0.006, 0.075], [r - 0.006, 0.083], [r - 0.02, 0.087]], mat: M.energy, segs: 48 },
  { f: polar(6, at(r - 0.016, 0.079, 0, box(0.022, 0.03, 0.05, 0.006))), mat: M.metal, h: 0.011 },
];
const wrap = (f, mask, a, b) => (x, y, z) => { const m = mask(x, y, z); if (m > 0.06) return m; const d = f(x, y, z); return max(m, d - b, a - d); };

// Thân hình anh hùng: vai rộng, eo thon.
function hero({ y = 0.16, s = 1, shoulder = 0.17, chest = 0.15, waist = 0.095, legs = true, spread = 0.085 } = {}) {
  const Y = (v) => y + v * s;
  const torso = blend(0.05 * s, at(0, Y(0.5), 0, ellipsoid(shoulder * s, 0.1 * s, 0.11 * s)), at(0, Y(0.42), 0.012 * s, ellipsoid(chest * s, 0.1 * s, 0.112 * s)), at(0, Y(0.29), 0, ellipsoid(waist * s, 0.12 * s, 0.085 * s)));
  const hips = at(0, Y(0.215), 0, ellipsoid(0.118 * s, 0.075 * s, 0.095 * s));
  const leg = mirrorX(union(roundCone(0.062 * s, Y(0.21), 0, spread * s, Y(0.095), 0.012 * s, 0.062 * s, 0.05 * s)));
  const boot = mirrorX(blend(0.02 * s, roundCone(spread * s, Y(0.115), 0.008 * s, (spread + 0.006) * s, Y(0.035), 0.008 * s, 0.056 * s, 0.05 * s), at((spread + 0.01) * s, Y(0.022), 0.04 * s, ellipsoid(0.05 * s, 0.03 * s, 0.078 * s))));
  return { Y, torso: legs ? blend(0.03 * s, torso, hips, leg) : blend(0.03 * s, torso, hips), boot };
}

// ---- Tốt: vệ binh ----
const p = hero({ s: 0.98, shoulder: 0.145, chest: 0.13, waist: 0.1 });
const helm = ssub(0.008, at(0, 0.8, 0, blend(0.05, ellipsoid(0.142, 0.15, 0.15), at(0, -0.075, 0.03, ellipsoid(0.105, 0.075, 0.115)))),
  at(0, 0.815, 0.14, box(0.098, 0.026, 0.05, 0.02)), at(0, 0.755, 0.15, box(0.017, 0.075, 0.05, 0.008)), mirrorX(at(0.15, 0.79, 0.0, rotZ(deg(90), cyl(0.05, 0.022)))));
const pawn = { nodes: {
  body: { parts: [
    ...base(0.33),
    { f: p.torso, mat: M.suit, h: 0.013 }, { f: grow(p.boot, 0.007), mat: M.plate, h: 0.012 },
    { f: wrap(p.torso, at(0, 0.6, 0, box(0.2, 0.085, 0.2, 0.04)), 0, 0.017), mat: M.plate, h: 0.0115 },
    { f: at(0, 0.375, 0, stretch(1.12, 1.2, 0.95, torus(0.1, 0.018))), mat: M.metal, h: 0.0105 },
    { f: helm, mat: M.plate, h: 0.011 },
    { f: at(0, 0.8, 0, ellipsoid(0.128, 0.13, 0.139)), mat: M.visor, h: 0.013 },
    { f: union(mirrorX(at(0.143, 0.79, 0, rotZ(deg(90), cyl(0.04, 0.014, 0.006)))), at(0, 0.945, -0.02, rotX(deg(-8), box(0.0135, 0.035, 0.105, 0.012)))), mat: M.metal, h: 0.0095 },
    { f: mirrorX(at(0.165, 0.66, 0, rotZ(deg(-18), ellipsoid(0.078, 0.06, 0.082)))), mat: M.plate, h: 0.0115 },
    { f: at(0, 0.605, 0.125, rotX(deg(90), cyl(0.03, 0.016, 0.006))), mat: M.energy, h: 0.0085 },
    { f: tube([[-0.155, 0.63, 0, 0.042], [-0.21, 0.5, 0.01, 0.041], [-0.185, 0.4, 0.075, 0.038]], 5), mat: M.suit, h: 0.0115 },
    { f: at(-0.182, 0.385, 0.092, ellipsoid(0.045, 0.045, 0.05)), mat: M.plate, h: 0.0105 },
    { f: union(mirrorX(at(0.055, 0.57, -0.145, union(cyl(0.041, 0.095, 0.02), at(0, -0.115, 0, cone(-0.02, 0.036, 0.03, 0.022)))))), mat: M.metal, h: 0.0105 },
    { f: mirrorX(at(0.055, 0.435, -0.145, cyl(0.024, 0.008, 0.003))), mat: M.energy, h: 0.0085 },
  ] },
  arm: { pivot: [0.155, 0.63, 0], parts: [
    { f: tube([[0.155, 0.63, 0, 0.042], [0.225, 0.53, 0.03, 0.041], [0.215, 0.52, 0.13, 0.038]], 5), mat: M.suit, h: 0.0115 },
    { f: at(0.214, 0.52, 0.15, ellipsoid(0.044, 0.045, 0.045)), mat: M.plate, h: 0.0105 },
    { f: union(capsule(0.214, 0.42, 0.155, 0.214, 0.63, 0.155, 0.0165), at(0.214, 0.63, 0.155, cyl(0.027, 0.014, 0.006)), at(0.214, 0.42, 0.155, sphere(0.024))), mat: M.metal, h: 0.0085 },
    { f: capsule(0.214, 0.65, 0.155, 0.214, 0.98, 0.155, 0.0145), mat: M.energy, h: 0.0085 },
  ] },
} };

// ---- Xe: tháp chỉ huy ----
const taper = (y0, w0, y1, w1, r) => (x, y, z) => { const t = clamp((y - y0) / (y1 - y0), 0, 1); const w = mix(w0, w1, t ** 0.8); const qx = abs(x) - w + r; const qz = abs(z) - w + r; const d2 = hypot(max(qx, 0), max(qz, 0)) + min(max(qx, qz), 0) - r; const dy = max(y0 - y, y - y1); return max(d2, dy) * 0.9; };
const tower = taper(0.15, 0.225, 0.88, 0.13, 0.06);
const strips = union(...[-1, 0, 1].map((k) => mirrorX(at(0, 0.5, k * 0.052, box(0.4, 0.28, 0.0095)))), ...[-1, 0, 1].map((k) => mirrorZ(at(k * 0.052, 0.5, 0, box(0.0095, 0.28, 0.4)))));
const rook = { nodes: { body: { parts: [
  ...base(0.38),
  { f: ssub(0.004, tower, strips), mat: M.plate, h: 0.0115, err: 0.0012 },
  { f: taper(0.16, 0.206, 0.87, 0.114, 0.05), mat: M.energy, h: 0.02 },
  { f: union(at(0, 0.36, 0, box(0.215, 0.012, 0.215, 0.006)), at(0, 0.62, 0, box(0.172, 0.011, 0.172, 0.006)), mirrorX(mirrorZ(at(0.17, 0.27, 0.17, rotY(deg(45), box(0.03, 0.13, 0.055, 0.01)))))), mat: M.metal, h: 0.0105 },
  // Sân đáp dạng khiên với lỗ châu mai.
  { f: ssub(0.006, revolve([[0, 0.86], [0.13, 0.86], [0.235, 0.93], [0.25, 0.945], [0.25, 1.05], [0.2, 1.05], [0.195, 0.985], [0, 0.98]]), polar(6, at(0.23, 1.045, 0, box(0.08, 0.05, 0.034, 0.005)))), mat: M.plate, h: 0.0115, err: 0.0011 },
  { f: at(0, 0.952, 0, torus(0.25, 0.0125)), mat: M.energy, h: 0.0095 },
  { f: polar(6, at(0.247, 1.0, 0, box(0.016, 0.028, 0.052, 0.006)), PI / 6), mat: M.metal, h: 0.0095 },
  { f: union(at(0, 1.0, 0, cyl(0.075, 0.025, 0.008)), polar(3, tube([[0.07, 1.01, 0, 0.016], [0.095, 1.09, 0, 0.0145], [0.05, 1.2, 0, 0.012], [0.02, 1.235, 0, 0.012]], 4))), mat: M.metal, h: 0.0095 },
  { f: at(0, 1.1, 0, sphere(0.056)), mat: M.energy, h: 0.0095 },
  { f: capsule(0, 1.23, 0, 0, 1.3, 0, 0.0085), mat: M.metal, h: 0.007 },
] } } };

// ---- Mã: thiên mã cơ giáp ----
const h = horse({ mane: 'flame', neck: 0.98 });
const seams = union(at(0, 0.6, 0.0, rotX(deg(-16), box(0.6, 0.006, 0.6))), at(0, 0.8, -0.05, rotX(deg(-8), box(0.6, 0.0055, 0.6))), at(0, 0.97, 0.21, rotX(deg(50), box(0.6, 0.0055, 0.6))), mirrorX(at(0.09, 0.95, 0.08, rotX(deg(-30), box(0.02, 0.14, 0.006)))));
const wing = mirrorX(union(...[0, 1, 2, 3].map((i) => {
  const a = deg(16 + i * 25);
  const L = 0.36 - i * 0.035;
  return at(0.175, 0.44 + i * 0.012, -0.12, rotY(deg(28), rotX(deg(-24), rotZ(a - PI / 2 + deg(60), at(0, L / 2, 0, stretch(1, 1, 0.34, (x, y, z) => { const t = clamp((y + L / 2) / L, 0, 1); return hypot(x, z) - (0.043 * (1 - t) ** 0.6 + 0.003) * smoothstep(-0.03, 0.06, y + L / 2); }))))));
})));
const knight = { nodes: { body: { parts: [
  ...base(0.355),
  { f: ssub(0.007, h.skin, seams), mat: M.plate, h: 0.0145, err: 0.0013, box: [-0.5, 0.14, -0.6, 0.5, 1.5, 0.7] },
  { f: grow(h.skin, -0.014), mat: M.dark, h: 0.022, err: 0.003, box: [-0.5, 0.14, -0.6, 0.5, 1.5, 0.7] },
  { f: h.mane, mat: M.energy, h: 0.0135, err: 0.0015 },
  { f: mirrorX(at(0.096, 1.01, 0.23, rotX(deg(-25), ellipsoid(0.024, 0.018, 0.045)))), mat: M.visor, h: 0.0075 },
  { f: wrap(h.skin, union(at(0, 1.03, 0.28, rotX(deg(50), box(0.052, 0.013, 0.2, 0.01)))), -0.01, 0.02), mat: M.metal, h: 0.0095, box: [-0.2, 0.7, 0, 0.2, 1.3, 0.6] },
  { f: at(0, 0.4, 0, stretch(0.92, 1.2, 1, torus(0.25, 0.026))), mat: M.metal, h: 0.011 },
  { f: at(0, 0.41, 0.272, rotX(deg(80), cyl(0.05, 0.022, 0.008))), mat: M.metal, h: 0.0095 },
  { f: at(0, 0.413, 0.29, stretch(1, 1, 0.5, sphere(0.034))), mat: M.energy, h: 0.0085 },
  { f: wing, mat: M.metal, h: 0.0095, err: 0.0013, box: [-0.75, 0.2, -0.75, 0.75, 1.1, 0.3] },
] } } };

// ---- Tượng: huyền sư lơ lửng ----
const sFace = at(0, 0.985, 0.0, ellipsoid(0.105, 0.125, 0.108));
const robeS = gown([[0, 0.27], [0.055, 0.29], [0.115, 0.38], [0.15, 0.5], [0.112, 0.63], [0.14, 0.76], [0.12, 0.84], [0.05, 0.89], [0, 0.9]], { folds: 7, depth: 0.03, top: 0.62, flat: 0.85 });
const cloakOuter = gown([[0, 0.2], [0.25, 0.2], [0.272, 0.35], [0.26, 0.52], [0.235, 0.7], [0.215, 0.82], [0.12, 0.9], [0, 0.9]], { folds: 6, depth: 0.05, top: 0.85, flat: 0.86, phase: 0.6 });
const cloakInner = gown([[0, 0.1], [0.215, 0.1], [0.238, 0.35], [0.226, 0.52], [0.2, 0.7], [0.18, 0.8], [0.1, 0.87], [0, 0.875]], { folds: 6, depth: 0.05, top: 0.85, flat: 0.86, phase: 0.6 });
const cloak = (x, y, z) => { const o = cloakOuter(x, y, z); if (o > 0.05) return o; return max(o, -cloakInner(x, y, z), z - 0.02 - max(0, 0.85 - y) * 0.06, (0.262 + 0.016 * cos(atan2(x, z) * 9) - y) * 0.8); };
const hoodS = ssub(0.02, blend(0.04, at(0, 1.0, -0.02, ellipsoid(0.155, 0.17, 0.155)), tube([[0, 1.1, -0.04, 0.1], [0, 1.2, -0.08, 0.055], [0, 1.27, -0.12, 0.012]], 4)), at(0, 0.97, 0.13, ellipsoid(0.102, 0.135, 0.13)), at(0, 0.98, 0.0, ellipsoid(0.12, 0.14, 0.12)));
const collarS = (x, y, z) => { const a = atan2(x, -z); const r = hypot(x, z * 1.05); const R = 0.12 + (y - 0.84) * 0.62; const top = 1.1 - 0.12 * cos(a * 2) * 0.5 - 0.1 * (abs(a) / PI) ** 2; return max(abs(r - R) - 0.0095, 0.82 - y, (y - top) * 0.7, (abs(a) - 2.35) * 0.12); };
const glyph = (R) => {
  const tri = Array.from({ length: 3 }, (_, i) => { const a = PI / 2 + (i * 2 * PI) / 3; return [cos(a) * R * 0.78, sin(a) * R * 0.78]; });
  const edge = (a, b) => capsule(a[0], a[1], 0, b[0], b[1], 0, 0.0058);
  return union(rotX(PI / 2, union(torus(R, 0.0078), torus(R * 0.8, 0.0055), torus(R * 0.3, 0.0062))), ...tri.map((q, i) => edge(q, tri[(i + 1) % 3])), rotZ(PI, union(...tri.map((q, i) => edge(q, tri[(i + 1) % 3])))), rotX(PI / 2, polar(12, at(R * 0.9, 0, 0, sphere(0.0095)))));
};
const bishop = { nodes: {
  body: { parts: [
    ...base(0.35),
    { f: robeS, mat: M.suit, h: 0.0135 },
    { f: cloak, mat: M.cape, h: 0.0135, err: 0.0015 },
    { f: collarS, mat: M.cape, h: 0.0105, err: 0.0013, box: [-0.35, 0.75, -0.35, 0.35, 1.25, 0.35] },
    { f: hoodS, mat: M.suit2, h: 0.0115 }, { f: sFace, mat: M.dark, h: 0.013 },
    { f: mirrorX(at(0.04, 0.99, 0.101, rotZ(deg(16), ellipsoid(0.023, 0.0115, 0.012)))), mat: M.energy, h: 0.0062 },
    { f: union(at(0, 0.62, 0, stretch(1, 1.4, 0.85, torus(0.12, 0.017))), at(0, 0.855, 0.108, rotX(deg(70), torus(0.032, 0.0095)))), mat: M.metal, h: 0.0095 },
    { f: at(0, 0.853, 0.112, sphere(0.022)), mat: M.energy, h: 0.0075 },
    { f: tube([[-0.13, 0.8, 0, 0.052], [-0.235, 0.7, 0.06, 0.055], [-0.225, 0.68, 0.17, 0.062]], 5), mat: M.suit, h: 0.0115 },
    { f: at(-0.222, 0.685, 0.215, sphere(0.04)), mat: M.skin, h: 0.0095 },
    { f: at(0, 0.18, 0, stretch(1, 0.5, 1, torus(0.15, 0.0125))), mat: M.energy, h: 0.0095 },
    { f: union(tube([[0.1, 0.19, 0.04, 0.006], [0.02, 0.24, 0.11, 0.0125], [-0.085, 0.29, 0.04, 0.0115], [-0.05, 0.33, -0.06, 0.004]], 5), tube([[-0.1, 0.19, -0.04, 0.006], [-0.02, 0.24, -0.11, 0.0125], [0.085, 0.29, -0.04, 0.0115], [0.05, 0.33, 0.06, 0.004]], 5)), mat: M.energy, h: 0.0085 },
    { f: at(-0.222, 0.7, 0.275, rotY(deg(-14), glyph(0.105))), mat: M.energy, h: 0.0068, err: 0.0011, box: [-0.4, 0.5, 0.15, -0.05, 0.9, 0.4] },
  ] },
  arm: { pivot: [0.13, 0.8, 0], parts: [
    { f: tube([[0.13, 0.8, 0, 0.052], [0.23, 0.76, 0.06, 0.055], [0.245, 0.83, 0.16, 0.06]], 5), mat: M.suit, h: 0.0115 },
    { f: at(0.245, 0.86, 0.195, sphere(0.04)), mat: M.skin, h: 0.0095 },
    { f: at(0.245, 0.88, 0.25, rotY(deg(12), rotX(deg(-10), glyph(0.13)))), mat: M.energy, h: 0.0068, err: 0.0011, box: [0.05, 0.65, 0.1, 0.45, 1.1, 0.4] },
  ] },
} };

// ---- Hậu: nữ thần ánh sáng ----
const g = hero({ y: 0.2, s: 1.18, shoulder: 0.118, chest: 0.108, waist: 0.072, spread: 0.062 });
const gFace = face(0.12, 1.02, 0.005, { brow: 0.08, eye: 1.05, mouth: 0.05, wide: 0.93 });
const gHair = blend(0.03, ssub(0.02, at(0, 1.045, -0.025, ellipsoid(0.139, 0.137, 0.134)), at(0, 0.975, 0.12, ellipsoid(0.105, 0.095, 0.1))),
  tube([[0, 1.09, -0.08, 0.09], [0.045, 0.99, -0.17, 0.085], [0.11, 0.84, -0.21, 0.075], [0.15, 0.68, -0.23, 0.055], [0.22, 0.58, -0.23, 0.012]], 6),
  tube([[-0.05, 1.05, -0.08, 0.07], [-0.055, 0.92, -0.155, 0.065], [-0.02, 0.76, -0.2, 0.05], [0.04, 0.63, -0.225, 0.01]], 6),
  mirrorX(tube([[0.05, 1.16, 0.045, 0.04], [0.115, 1.08, 0.065, 0.034], [0.13, 0.97, 0.045, 0.026], [0.115, 0.88, 0.05, 0.006]], 5)));
const capeQ = (x, y, z) => { const t = clamp((0.86 - y) / 0.68, 0, 1); const w = mix(0.115, 0.3, t); const zz = -0.1 - 0.17 * t ** 1.3 + 0.02 * sin(x * 24 + t * 4) * t; return max(abs(z - zz) * 0.8 - 0.0105, abs(x - 0.03 * t) - w, y - 0.86, 0.19 - y); };
const starShape = (r1, r2, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + (i * PI) / n; const r = i % 2 ? r2 : r1; return [cos(a) * r, sin(a) * r]; });
const queen = { nodes: {
  body: { parts: [
    ...base(0.365),
    { f: g.torso, mat: M.suit, h: 0.0125 }, { f: grow(g.boot, 0.008), mat: M.plate, h: 0.0115 },
    { f: wrap(g.torso, at(0, 0.775, 0, box(0.25, 0.07, 0.25, 0.03)), -0.012, 0.016), mat: M.suit2, h: 0.0105 },
    { f: at(0, 0.485, 0, stretch(1.12, 1.2, 0.9, torus(0.115, 0.0155))), mat: M.metal, h: 0.0095 },
    { f: at(0, 0.755, 0.12, rotX(deg(-6), extrude(starShape(0.058, 0.02, 4), 0.012, 0.003))), mat: M.energy, h: 0.0068 },
    { f: capeQ, mat: M.cape, h: 0.012, err: 0.0014, box: [-0.5, 0.1, -0.5, 0.5, 1, 0.1] },
    { f: at(0, 0.21, 0, stretch(1, 0.6, 1, torus(0.17, 0.0105))), mat: M.energy, h: 0.0095 },
    { f: mirrorX(at(0.135, 0.805, 0, rotZ(deg(-25), ellipsoid(0.06, 0.04, 0.062)))), mat: M.metal, h: 0.0095 },
    { f: tube([[-0.12, 0.795, 0, 0.036], [-0.215, 0.675, -0.01, 0.034], [-0.15, 0.55, 0.055, 0.032]], 5), mat: M.skin, h: 0.0105 },
    { f: tube([[-0.19, 0.635, 0.005, 0.042], [-0.15, 0.55, 0.055, 0.041]], 3), mat: M.plate, h: 0.0105 },
    { f: at(-0.138, 0.533, 0.07, sphere(0.04)), mat: M.skin, h: 0.0095 },
    { f: gFace.skin, mat: M.skin, h: 0.011 }, { f: gFace.lines, mat: M.dark, h: 0.0058 },
    { f: gHair, mat: M.hair, h: 0.0115 },
    { f: union(at(0, 1.1, 0.01, rotX(deg(-14), stretch(1, 1.2, 1, torus(0.133, 0.011)))), at(0, 1.165, 0.118, rotX(deg(-18), extrude([[0, 0.078], [0.034, 0.0], [0.085, 0.034], [0.055, -0.034], [-0.055, -0.034], [-0.085, 0.034], [-0.034, 0]], 0.0095, 0.003)))), mat: M.metal, h: 0.0072, err: 0.001 },
    { f: at(0, 1.158, 0.132, sphere(0.018)), mat: M.energy, h: 0.0068 },
  ] },
  arm: { pivot: [0.12, 0.795, 0], parts: [
    { f: tube([[0.12, 0.795, 0, 0.036], [0.215, 0.87, 0.02, 0.034], [0.225, 1.05, 0.055, 0.032]], 5), mat: M.skin, h: 0.0105 },
    { f: tube([[0.222, 0.95, 0.036, 0.042], [0.226, 1.05, 0.055, 0.041]], 3), mat: M.plate, h: 0.0105 },
    { f: at(0.227, 1.085, 0.062, sphere(0.043)), mat: M.skin, h: 0.0095 },
    { f: at(0.23, 1.22, 0.075, sphere(0.062)), mat: M.energy, h: 0.0105 },
    { f: at(0.23, 1.22, 0.075, union(rotX(deg(20), rotZ(deg(24), torus(0.1, 0.0068))), rotX(deg(-50), rotZ(deg(-20), torus(0.1, 0.0068))))), mat: M.energy, h: 0.0066, err: 0.0012 },
  ] },
} };

// ---- Vua: chiến vương giáp nặng ----
const k = hero({ y: 0.155, s: 1.4, shoulder: 0.172, chest: 0.155, waist: 0.112, spread: 0.088 });
const kHelm = ssub(0.007, at(0, 1.155, 0.0, blend(0.045, ellipsoid(0.13, 0.142, 0.138), at(0, -0.082, 0.032, ellipsoid(0.1, 0.066, 0.105)))),
  mirrorX(at(0.052, 1.165, 0.128, rotZ(deg(14), box(0.038, 0.0145, 0.04, 0.008)))), at(0, 1.09, 0.14, box(0.0075, 0.045, 0.04)), mirrorX(at(0.045, 1.075, 0.13, rotZ(deg(-20), box(0.006, 0.03, 0.04)))));
const horns = union(mirrorX(tube([[0.1, 1.22, 0.0, 0.032], [0.175, 1.29, 0.0, 0.029], [0.2, 1.41, 0.02, 0.018], [0.185, 1.5, 0.045, 0.004]], 6)), at(0, 1.29, 0.075, rotX(deg(-12), extrude([[-0.028, -0.06], [0.028, -0.06], [0.034, 0.03], [0, 0.155], [-0.034, 0.03]], 0.0125, 0.004))), mirrorX(at(0.072, 1.27, 0.055, rotY(deg(40), rotX(deg(-10), extrude([[-0.02, -0.05], [0.02, -0.05], [0.022, 0.02], [0, 0.095], [-0.022, 0.02]], 0.011, 0.004))))));
const kCape = (x, y, z) => { const t = clamp((0.94 - y) / 0.76, 0, 1); const w = mix(0.2, 0.33, t); const zz = -0.15 - 0.17 * t ** 1.2 + 0.028 * cos(x * 19) * t; return max(abs(z - zz) * 0.8 - 0.012, abs(x) - w, y - 0.95, 0.17 - y + 0.02 * cos(x * 40)); };
const king = { nodes: {
  body: { parts: [
    ...base(0.395),
    { f: k.torso, mat: M.dark, h: 0.0145 }, { f: grow(k.boot, 0.006), mat: M.plate, h: 0.0125 },
    { f: ssub(0.006, wrap(k.torso, at(0, 0.81, 0, box(0.26, 0.125, 0.26, 0.05)), 0, 0.03), at(0, 0.7, 0, box(0.007, 0.35, 0.4))), mat: M.plate, h: 0.0115, err: 0.0013 },
    { f: ssub(0.005, wrap(k.torso, at(0, 0.585, 0, box(0.2, 0.082, 0.2, 0.02)), 0, 0.017), at(0, 0.61, 0, box(0.4, 0.006, 0.4)), at(0, 0.56, 0, box(0.4, 0.006, 0.4))), mat: M.metal, h: 0.0108, err: 0.0013 },
    { f: at(0, 0.485, 0, stretch(1.15, 1.35, 0.9, torus(0.148, 0.023))), mat: M.metal, h: 0.0115 },
    { f: at(0, 0.485, 0.152, box(0.044, 0.034, 0.018, 0.01)), mat: M.energy, h: 0.0085 },
    { f: mirrorX(blend(0.012, at(0.255, 0.905, 0, rotZ(deg(-22), ellipsoid(0.115, 0.078, 0.118))), at(0.27, 0.845, 0, rotZ(deg(-30), ellipsoid(0.1, 0.05, 0.105))))), mat: M.plate, h: 0.0125 },
    { f: mirrorX(at(0.262, 0.945, 0, rotZ(deg(-22), torus(0.066, 0.0115)))), mat: M.metal, h: 0.0095 },
    { f: at(0, 0.825, 0.212, rotX(deg(86), torus(0.056, 0.0145))), mat: M.metal, h: 0.0088 },
    { f: at(0, 0.825, 0.207, stretch(1, 1, 0.5, sphere(0.048))), mat: M.energy, h: 0.0088 },
    { f: kCape, mat: M.cape, h: 0.0125, err: 0.0015, box: [-0.6, 0.1, -0.6, 0.6, 1.1, 0.1] },
    { f: tube([[-0.24, 0.87, 0, 0.066], [-0.335, 0.7, 0.01, 0.066], [-0.285, 0.545, 0.09, 0.058]], 5), mat: M.dark, h: 0.0125 },
    { f: tube([[-0.328, 0.68, 0.02, 0.078], [-0.29, 0.565, 0.082, 0.071]], 4), mat: M.plate, h: 0.0115 },
    { f: at(-0.278, 0.515, 0.108, blend(0.02, box(0.05, 0.05, 0.055, 0.03), at(0, 0.02, 0.02, sphere(0.045)))), mat: M.metal, h: 0.0108 },
    { f: kHelm, mat: M.plate, h: 0.0108 }, { f: at(0, 1.155, 0, ellipsoid(0.117, 0.125, 0.126)), mat: M.energy, h: 0.0135 },
    { f: horns, mat: M.metal, h: 0.0092, err: 0.0012 },
  ] },
  arm: { pivot: [0.24, 0.87, 0], parts: [
    { f: tube([[0.24, 0.87, 0, 0.066], [0.345, 0.73, 0.05, 0.066], [0.34, 0.7, 0.17, 0.058]], 5), mat: M.dark, h: 0.0125 },
    { f: tube([[0.345, 0.72, 0.07, 0.078], [0.341, 0.702, 0.155, 0.07]], 4), mat: M.plate, h: 0.0115 },
    { f: at(0.34, 0.7, 0.21, box(0.052, 0.055, 0.052, 0.03)), mat: M.metal, h: 0.0108 },
    { f: union(capsule(0.34, 0.36, 0.215, 0.34, 1.18, 0.215, 0.0205), at(0.34, 0.35, 0.215, sphere(0.034))), mat: M.dark, h: 0.0098 },
    { f: ssub(0.005, at(0.34, 1.24, 0.215, union(box(0.075, 0.07, 0.17, 0.014), mirrorZ(at(0, 0, 0.145, box(0.092, 0.088, 0.034, 0.012))))), at(0.34, 1.24, 0.215, box(0.2, 0.012, 0.09)), at(0.34, 1.24, 0.215, box(0.012, 0.2, 0.09))), mat: M.metal, h: 0.0105, err: 0.0012 },
    { f: at(0.34, 1.24, 0.215, box(0.064, 0.06, 0.1, 0.01)), mat: M.energy, h: 0.012 },
  ] },
} };

export const models = { pawn, rook, knight, bishop, queen, king };
