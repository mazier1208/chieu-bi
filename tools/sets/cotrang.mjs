// Bộ Cổ trang Đại Việt: gốm men lam Bát Tràng đấu với sơn mài son son thếp vàng.
// Tốt = lính nón dấu, Xe = lầu Khuê Văn, Mã = chiến mã, Tượng = voi chiến, Hậu = Hoàng hậu, Vua = Hoàng đế.
import { Pen, horse, tube, face, gown, sleeve, sphere, ellipsoid, box, cyl, cone, torus, capsule, roundCone, union, blend, sub, ssub, inter, at, rotX, rotY, rotZ, mirrorX, mirrorZ, polar, deg, extrude, stretch, revolve, grow, displace, clamp, smoothstep, sinter } from './common.mjs';

const { abs, max, min, sin, cos, hypot, sqrt, atan2, PI } = Math;
export const materials = { skin: 0, robe: 1, robe2: 2, gold: 3, ink: 4, accent: 5, wood: 6, steel: 7, base: 8, gem: 9, armor: 10, stone: 11 };
const M = materials;

// Đế: bệ đá có vành cánh sen.
const BASE_H = 0.17;
function lotusBase(r) {
  const petals = polar(16, at(r - 0.03, 0.105, 0, rotZ(deg(-20), ellipsoid(0.034, 0.052, 0.062))));
  return [
    { lathe: new Pen(0.0001, 0).l(r - 0.01, 0).q(r, 0, r, 0.012).l(r, 0.04).q(r, 0.055, r - 0.02, 0.058).l(r - 0.045, 0.062).l(r - 0.05, 0.14).l(r - 0.03, 0.145).q(r - 0.016, 0.158, r - 0.03, BASE_H).l(0.0001, BASE_H).pts, mat: M.base, segs: 64 },
    { f: petals, mat: M.gold, h: 0.0125, err: 0.0016 },
  ];
}

// Mái cong bốn góc: cao độ mái là hàm của khoảng cách tới tâm, góc mái vểnh lên.
function roof(y0, w, rise, lift, t = 0.018) {
  return (x, y, z) => {
    const ax = abs(x);
    const az = abs(z);
    const m = max(ax, az);
    const c = min(ax, az) / max(m, 0.001);
    const u = clamp(m / w, 0, 1);
    const top = y0 + rise * (1 - u) ** 1.55 + lift * c ** 5 * u ** 3;
    const along = az > ax ? x : z;
    const ridge = 0.0045 * cos(along * 150) * smoothstep(0.05, 0.25, u);
    const d = (abs(y - top + t * 0.6) - t - ridge) * 0.62;
    const corner = 0.011 - abs(ax - az) * 0.7;
    const hip = max((abs(y - top - 0.008) - 0.014) * 0.6, -corner);
    return max(min(d, hip), (m - w - 0.045 * c ** 4) * 0.8);
  };
}

// ---- Tốt: lính nón dấu cầm giáo ----
const pf = face(0.15, 0.635, 0.01, { brow: 0.18, mouth: 0.03 });
const pTunic = gown([[0, 0.17], [0.21, 0.17], [0.215, 0.2], [0.185, 0.3], [0.15, 0.4], [0.155, 0.47], [0.13, 0.54], [0.07, 0.58], [0, 0.59]], { folds: 9, depth: 0.02, top: 0.42, flat: 0.86 });
const hat = revolve([[0, 0.755], [0.13, 0.72], [0.255, 0.682], [0.262, 0.69], [0.2, 0.735], [0.12, 0.8], [0.05, 0.865], [0.012, 0.905], [0, 0.91]]);
const pawn = { nodes: {
  body: { parts: [
    ...lotusBase(0.33),
    { f: pTunic, mat: M.robe, h: 0.013 },
    { f: inter(grow(pTunic, 0.012), at(0, 0.45, 0, box(0.3, 0.065, 0.3, 0.02))), mat: M.armor, h: 0.013 },
    { f: at(0, 0.375, 0, stretch(1, 1, 0.88, torus(0.158, 0.02))), mat: M.accent, h: 0.012 },
    { f: at(0, 0.372, 0.155, box(0.035, 0.028, 0.014, 0.008)), mat: M.gold, h: 0.008 },
    { f: mirrorX(at(0.075, 0.185, 0.17, ellipsoid(0.05, 0.034, 0.075))), mat: M.ink, h: 0.013 },
    { f: pf.skin, mat: M.skin, h: 0.013 }, { f: pf.lines, mat: M.ink, h: 0.007 },
    { f: hat, mat: M.robe2, h: 0.0115, err: 0.001 },
    { f: at(0, 0.692, 0, torus(0.252, 0.0095)), mat: M.gold, h: 0.008, err: 0.0012 },
    { f: union(at(0, 0.915, 0, sphere(0.026)), cone(0.925, 0.012, 0.985, 0.002)), mat: M.gold, h: 0.0075 },
    { f: tube([[0, 0.93, 0, 0.012], [0.02, 0.95, -0.05, 0.02], [0.03, 0.9, -0.11, 0.022], [0.03, 0.82, -0.15, 0.006]], 4), mat: M.accent, h: 0.009 },
    { f: sleeve(-0.12, 0.51, 0, -0.2, 0.43, 0.05, -0.17, 0.4, 0.14, 0.055, 0.06, 0.05), mat: M.robe, h: 0.013 },
    { f: at(-0.175, 0.4, 0.2, rotX(deg(90), rotZ(deg(8), union(sinter(0.02, cyl(0.15, 0.03, 0.01), at(0, -0.1, 0, sphere(0.18))), at(0, 0.02, 0, torus(0.143, 0.012)))))), mat: M.robe2, h: 0.0115 },
    { f: at(-0.178, 0.402, 0.235, ellipsoid(0.045, 0.045, 0.03)), mat: M.gold, h: 0.009 },
  ] },
  arm: { pivot: [0.13, 0.51, 0], parts: [
    { f: sleeve(0.12, 0.51, 0, 0.205, 0.45, 0.03, 0.235, 0.47, 0.13, 0.055, 0.058, 0.048), mat: M.robe, h: 0.013 },
    { f: at(0.24, 0.475, 0.165, sphere(0.04)), mat: M.skin, h: 0.01 },
    { f: capsule(0.24, 0.18, 0.17, 0.24, 1.0, 0.17, 0.0125), mat: M.wood, h: 0.009, err: 0.001 },
    { f: at(0.24, 1.08, 0.17, stretch(1, 1, 0.38, (x, y, z) => hypot(x, z) - 0.034 * clamp((0.085 - y) / 0.13, 0, 1) * smoothstep(-0.095, -0.03, y))), mat: M.steel, h: 0.0065, err: 0.0008, box: [0.15, 0.95, 0.1, 0.33, 1.2, 0.24] },
    { f: union(at(0.24, 0.985, 0.17, cyl(0.02, 0.018, 0.006)), at(0.24, 0.95, 0.17, ellipsoid(0.032, 0.036, 0.032))), mat: M.accent, h: 0.009 },
  ] },
} };

// ---- Xe: lầu gác Khuê Văn ----
const slab = (y, w, h, r = 0.008) => at(0, y, 0, box(w, h, w, r));
const pillars = mirrorX(mirrorZ(at(0.155, 0.36, 0.155, box(0.052, 0.19, 0.052, 0.006))));
const chamber = at(0, 0.715, 0, box(0.165, 0.105, 0.165, 0.006));
const sunWindow = (f) => union(at(0, 0.72, 0, rotX(deg(90), f)), at(0, 0.72, 0, rotZ(deg(90), f)));
const rook = { nodes: { body: { parts: [
  ...lotusBase(0.38),
  { f: union(slab(0.185, 0.25, 0.018), pillars), mat: M.stone, h: 0.0125 },
  { f: mirrorX(mirrorZ(at(0.155, 0.36, 0.155, box(0.034, 0.12, 0.056, 0.004)))), mat: M.robe2, h: 0.0125 },
  { f: union(slab(0.57, 0.235, 0.022), slab(0.605, 0.21, 0.014)), mat: M.gold, h: 0.0115, err: 0.001 },
  { f: ssub(0.004, chamber, sunWindow(cyl(0.078, 0.3))), mat: M.accent, h: 0.0115 },
  { f: at(0, 0.715, 0, box(0.1, 0.09, 0.1, 0.01)), mat: M.gem, h: 0.02 },
  { f: sunWindow(union(torus(0.08, 0.0115), polar(8, box(0.075, 0.172, 0.0055)))), mat: M.gold, h: 0.0085, err: 0.0012, box: [-0.2, 0.6, -0.2, 0.2, 0.84, 0.2] },
  { f: mirrorX(mirrorZ(at(0.168, 0.715, 0.168, cyl(0.02, 0.11, 0.004)))), mat: M.robe, h: 0.01 },
  { f: roof(0.825, 0.3, 0.1, 0.055), mat: M.robe2, h: 0.0095, err: 0.0011, box: [-0.4, 0.75, -0.4, 0.4, 1.05, 0.4] },
  { f: at(0, 0.945, 0, box(0.105, 0.045, 0.105, 0.005)), mat: M.accent, h: 0.0115 },
  { f: roof(0.99, 0.205, 0.13, 0.045, 0.015), mat: M.robe2, h: 0.0085, err: 0.0011, box: [-0.3, 0.92, -0.3, 0.3, 1.2, 0.3] },
  { f: union(at(0, 1.125, 0, sphere(0.034)), at(0, 1.175, 0, sphere(0.024)), cone(1.19, 0.012, 1.245, 0.002)), mat: M.gold, h: 0.0085 },
] } } };

// ---- Mã: chiến mã giáp trụ ----
const h = horse({ mane: 'flame' });
// Lớp ôm sát bề mặt `f`, dày từ `a` đến `b`, chỉ trong vùng `mask` (tính mặt nạ trước cho nhanh).
const wrap = (f, mask, a, b) => (x, y, z) => { const m = mask(x, y, z); if (m > 0.06) return m; const d = f(x, y, z); return max(m, d - b, a - d); };
const strap = (mask) => wrap(h.skin, mask, -0.02, 0.014);
const plate = wrap(h.body, at(0, 0.36, 0.1, rotX(deg(-14), box(0.4, 0.17, 0.4, 0.01))), 0, 0.022);
const band = (y, z, a, w) => at(0, y, z, rotX(a, box(0.3, w, 0.4)));
const bridle = strap(union(at(0, 0.86, 0.345, rotX(deg(48), box(0.3, 0.013, 0.3))), at(0, 1.02, 0.1, rotX(deg(-28), box(0.3, 0.3, 0.013)))));
const knight = { nodes: { body: { parts: [
  ...lotusBase(0.355),
  { f: h.skin, mat: M.skin, h: 0.0155, err: 0.0014, box: [-0.5, 0.16, -0.6, 0.5, 1.5, 0.7] },
  { f: h.mane, mat: M.accent, h: 0.014, err: 0.0013 },
  { f: h.eye, mat: M.gem, h: 0.01 },
  { f: plate, mat: M.armor, h: 0.013, err: 0.0014, box: [-0.4, 0.1, -0.5, 0.4, 0.75, 0.5] },
  { f: wrap(h.body, union(band(0.53, 0.02, deg(-14), 0.018), band(0.2, 0.08, deg(-14), 0.018)), 0, 0.032), mat: M.gold, h: 0.0105, err: 0.0014, box: [-0.4, 0.1, -0.5, 0.4, 0.75, 0.5] },
  { f: bridle, mat: M.gold, h: 0.0095, err: 0.0013, box: [-0.3, 0.6, -0.3, 0.3, 1.35, 0.6] },
  { f: union(mirrorX(at(0.125, 0.94, 0.235, sphere(0.024))), at(0, 1.075, 0.265, ellipsoid(0.04, 0.055, 0.02)), at(0, 0.5, 0.31, sphere(0.045)), mirrorX(at(0.13, 0.485, 0.255, sphere(0.034)))), mat: M.gold, h: 0.0095 },
  { f: union(tube([[0, 1.22, 0.1, 0.02], [0, 1.34, 0.1, 0.045], [0, 1.4, 0.0, 0.035], [0, 1.36, -0.1, 0.008]], 4)), mat: M.accent, h: 0.011 },
  { f: at(0, 1.215, 0.105, sphere(0.032)), mat: M.gold, h: 0.009 },
] } } };

// ---- Tượng: voi chiến mang lọng ----
const eBody = at(0, 0.5, -0.07, ellipsoid(0.215, 0.205, 0.27));
const eLegs = mirrorX(union(roundCone(0.115, 0.42, 0.09, 0.125, 0.215, 0.1, 0.095, 0.075), roundCone(0.115, 0.42, -0.22, 0.125, 0.215, -0.225, 0.1, 0.078)));
const eHead = blend(0.05, at(0, 0.655, 0.215, ellipsoid(0.155, 0.17, 0.15)), mirrorX(at(0.062, 0.765, 0.215, sphere(0.085))), mirrorX(at(0.09, 0.61, 0.28, sphere(0.075))));
const trunk = displace(tube([[0, 0.68, 0.32, 0.09], [0, 0.55, 0.42, 0.072], [0, 0.4, 0.455, 0.056], [0, 0.285, 0.47, 0.044], [0, 0.235, 0.53, 0.036], [0, 0.265, 0.595, 0.031], [0, 0.325, 0.605, 0.028]], 6), (x, y, z) => 0.0028 * sin((y - z * 0.6) * 105) * smoothstep(0.62, 0.5, y), 0.9);
const ear = mirrorX(at(0.205, 0.69, 0.155, rotY(deg(32), rotZ(deg(-10), blend(0.05, ellipsoid(0.125, 0.15, 0.022), at(0.02, -0.075, 0, ellipsoid(0.075, 0.1, 0.02)))))));
const elephant = blend(0.03, blend(0.06, eBody, eLegs), blend(0.045, eHead, trunk));
const rug = inter(grow(eBody, 0.026), (x, y, z) => -grow(eBody, 0.0)(x, y, z), at(0, 0.62, -0.1, box(0.5, 0.21, 0.135, 0.02)));
const canopy = revolve([[0, 1.155], [0.09, 1.13], [0.2, 1.06], [0.205, 1.03], [0.215, 1.03], [0.222, 1.065], [0.12, 1.165], [0.05, 1.215], [0, 1.225]]);
const bishop = { nodes: { body: { parts: [
  ...lotusBase(0.36),
  { f: elephant, mat: M.skin, h: 0.0145, err: 0.0014 },
  { f: ear, mat: M.skin, h: 0.012, err: 0.0013 },
  { f: mirrorX(at(0.132, 0.7, 0.315, sphere(0.019))), mat: M.ink, h: 0.0065 },
  { f: mirrorX(tube([[0.085, 0.57, 0.36, 0.027], [0.1, 0.5, 0.45, 0.023], [0.1, 0.485, 0.54, 0.016], [0.092, 0.52, 0.61, 0.005]], 5)), mat: M.gold, h: 0.0095 },
  { f: mirrorX(polar(1, union(...[-0.05, 0, 0.05].map((d) => at(0.125 + d, 0.195, 0.175 - abs(d) * 0.3, sphere(0.02)))))), mat: M.gold, h: 0.009 },
  { f: rug, mat: M.robe, h: 0.0125, err: 0.0014 },
  { f: inter(grow(eBody, 0.034), (x, y, z) => -grow(eBody, 0.01)(x, y, z), at(0, 0.62, -0.1, sub(box(0.5, 0.22, 0.148, 0.02), box(0.6, 0.18, 0.112, 0.02)))), mat: M.gold, h: 0.0105, err: 0.0013 },
  { f: at(0, 0.735, -0.1, ssub(0.01, box(0.115, 0.055, 0.105, 0.02), at(0, 0.045, 0, box(0.085, 0.05, 0.075, 0.015)))), mat: M.accent, h: 0.0115 },
  { f: capsule(0, 0.72, -0.1, 0, 1.16, -0.1, 0.0125), mat: M.wood, h: 0.009 },
  { f: at(0, 0, -0.1, canopy), mat: M.robe2, h: 0.0115, err: 0.0011 },
  { f: at(0, 0, -0.1, union(at(0, 1.032, 0, torus(0.212, 0.011)), at(0, 1.245, 0, sphere(0.03)), cone(1.26, 0.014, 1.33, 0.002), polar(12, at(0.212, 0.995, 0, capsule(0, 0, 0, 0, 0.035, 0, 0.009))))), mat: M.gold, h: 0.0085, err: 0.0012 },
  { f: at(0, 0.775, 0.33, ellipsoid(0.05, 0.062, 0.018)), mat: M.gold, h: 0.0085 },
  { f: at(0, 0.777, 0.349, sphere(0.02)), mat: M.gem, h: 0.0075 },
] } } };

// ---- Hậu: Hoàng hậu đội mũ phượng ----
const qf = face(0.128, 0.985, 0.0, { brow: 0.02, eye: 0.95, mouth: 0.05, wide: 0.92 });
const qGown = gown([[0, 0.17], [0.3, 0.17], [0.31, 0.19], [0.255, 0.32], [0.19, 0.46], [0.138, 0.6], [0.122, 0.68], [0.142, 0.77], [0.125, 0.84], [0.06, 0.885], [0.05, 0.93], [0, 0.93]], { folds: 14, depth: 0.026, top: 0.66, flat: 0.92 });
const qOver = inter(gown([[0, 0.24], [0.292, 0.24], [0.296, 0.255], [0.255, 0.345], [0.205, 0.46], [0.158, 0.6], [0.14, 0.68], [0.158, 0.77], [0.142, 0.845], [0.08, 0.88], [0, 0.88]], { folds: 8, depth: 0.02, top: 0.66, flat: 0.92, phase: 1 }), (x, y, z) => 0.052 + max(0, 0.6 - y) * 0.24 - (z > 0 ? abs(x) : 1));
const qSleeves = mirrorX(blend(0.03, tube([[0.115, 0.815, 0, 0.055], [0.185, 0.7, 0.05, 0.07], [0.13, 0.655, 0.17, 0.075]], 5), tube([[0.165, 0.66, 0.11, 0.05], [0.18, 0.54, 0.1, 0.05], [0.185, 0.43, 0.085, 0.018]], 5)));
const crown = union(
  ...[0, 1, 2, 3].map((i) => at(0, 1.062 + i * 0.024, -0.015 - i * 0.008, rotX(deg(-9), torus(0.128 + i * 0.013, 0.0165)))),
  at(0, 1.075, -0.01, ellipsoid(0.13, 0.09, 0.125)),
);
const phoenix = union(
  tube([[0, 1.13, 0.13, 0.026], [0, 1.2, 0.15, 0.021], [0, 1.265, 0.125, 0.015], [0, 1.29, 0.155, 0.013], [0, 1.28, 0.185, 0.003]], 4),
  mirrorX(union(...[0, 1, 2, 3].map((i) => tube([[0.012, 1.14, 0.12, 0.016], [0.05 + i * 0.018, 1.22 - i * 0.022, 0.09 - i * 0.02, 0.019], [0.085 + i * 0.028, 1.3 - i * 0.045, 0.05 - i * 0.035, 0.004]], 4)))),
  ...[-1, 0, 1].map((k) => tube([[0, 1.13, -0.05, 0.02], [k * 0.05, 1.29, -0.075, 0.021], [k * 0.095, 1.42 - abs(k) * 0.05, -0.03, 0.022], [k * 0.12, 1.465 - abs(k) * 0.06, 0.02, 0.004]], 5)),
);
const queen = { nodes: {
  body: { parts: [
    ...lotusBase(0.385),
    { f: qGown, mat: M.robe2, h: 0.0145, err: 0.0014 },
    { f: qOver, mat: M.robe, h: 0.0135, err: 0.0013 },
    { f: qSleeves, mat: M.robe, h: 0.0125, err: 0.0013 },
    { f: at(0, 0.665, 0, stretch(1, 1, 0.92, torus(0.148, 0.018))), mat: M.gold, h: 0.0105 },
    { f: union(at(0, 0.655, 0.148, ellipsoid(0.032, 0.036, 0.014)), at(0, 0.85, 0, stretch(1, 0.7, 0.92, torus(0.105, 0.022)))), mat: M.gold, h: 0.0095 },
    { f: tube([[0.018, 0.63, 0.158, 0.015], [0.026, 0.5, 0.195, 0.02], [0.02, 0.35, 0.265, 0.024], [0.03, 0.25, 0.31, 0.008]], 5), mat: M.accent, h: 0.0105 },
    { f: mirrorX(at(0.045, 0.668, 0.205, sphere(0.034))), mat: M.skin, h: 0.0095 },
    { f: qf.skin, mat: M.skin, h: 0.0115 }, { f: qf.lines, mat: M.ink, h: 0.006 },
    { f: blend(0.03, at(0, 1.015, -0.035, ellipsoid(0.137, 0.115, 0.115)), at(0, 0.94, -0.105, ellipsoid(0.07, 0.085, 0.045))), mat: M.ink, h: 0.0125 },
    { f: crown, mat: M.robe, h: 0.0095, err: 0.0012 },
    { f: phoenix, mat: M.gold, h: 0.0085, err: 0.0011 },
    { f: union(at(0, 1.115, 0.152, sphere(0.021)), mirrorX(at(0.128, 0.93, 0.03, ellipsoid(0.013, 0.026, 0.013)))), mat: M.gem, h: 0.0075 },
  ] },
  arm: { pivot: [0, 0.67, 0.2], parts: [
    // Quạt nan mở trước ngực.
    { f: at(0, 0.69, 0.235, rotX(deg(-12), inter(extrude(Array.from({ length: 23 }, (_, i) => { const a = deg(18 + (i / 22) * 144); const r = 0.19 + 0.006 * (i % 2); return [cos(a) * r, sin(a) * r]; }).concat([[-0.018, 0], [0.018, 0]]), 0.0065), (x, y, z) => abs(z - 0.0035 * sin(atan2(y, x) * 40)) - 0.006))), mat: M.accent, h: 0.0075, err: 0.0009 },
    { f: at(0, 0.69, 0.238, rotX(deg(-12), union(sphere(0.017), ...Array.from({ length: 7 }, (_, i) => { const a = deg(24 + i * 22); return capsule(0, 0, 0, cos(a) * 0.105, sin(a) * 0.105, 0, 0.0055); })))), mat: M.gold, h: 0.0065, err: 0.0009 },
  ] },
} };

// ---- Vua: Hoàng đế đội mũ miện, chống gươm báu ----
const kf = face(0.138, 1.065, 0.0, { brow: 0.22, eye: 0.9, wide: 0.95 });
const kGown = gown([[0, 0.17], [0.315, 0.17], [0.325, 0.19], [0.275, 0.34], [0.225, 0.5], [0.185, 0.63], [0.178, 0.72], [0.205, 0.83], [0.185, 0.91], [0.075, 0.965], [0.055, 1.0], [0, 1.0]], { folds: 11, depth: 0.024, top: 0.62, flat: 0.88 });
const kCape = inter(gown([[0, 0.2], [0.355, 0.2], [0.365, 0.215], [0.31, 0.4], [0.262, 0.6], [0.245, 0.8], [0.235, 0.92], [0.15, 0.975], [0, 0.985]], { folds: 9, depth: 0.03, top: 0.8, flat: 0.92, phase: 2 }), (x, y, z) => -(gown([[0, 0.1], [0.335, 0.1], [0.285, 0.4], [0.237, 0.6], [0.22, 0.8], [0.21, 0.92], [0.13, 0.95], [0, 0.96]], { flat: 0.92 })(x, y, z)), (x, y, z) => z - 0.03 + max(0, 0.75 - y) * 0.09);
const kArms = mirrorX(tube([[0.17, 0.885, 0, 0.068], [0.245, 0.745, 0.055, 0.074], [0.17, 0.675, 0.17, 0.08], [0.085, 0.675, 0.215, 0.06]], 6));
const pearls = (z) => union(...[-2, -1, 0, 1, 2].map((i) => union(...[0, 1, 2, 3, 4].map((j) => at(i * 0.042, 1.262 - j * 0.03, z, sphere(0.0115))))));
const mian = union(at(0, 1.3, 0.012, rotX(deg(4), box(0.128, 0.013, 0.215, 0.008))));
const beard = union(tube([[0, 0.985, 0.115, 0.03], [0, 0.9, 0.165, 0.036], [0, 0.8, 0.2, 0.006]], 5), mirrorX(tube([[0.02, 1.022, 0.137, 0.013], [0.065, 1.0, 0.13, 0.013], [0.085, 0.945, 0.125, 0.003]], 4)));
const king = { nodes: {
  body: { parts: [
    ...lotusBase(0.4),
    { f: kGown, mat: M.robe, h: 0.0145, err: 0.0014 },
    { f: kCape, mat: M.accent, h: 0.0145, err: 0.0014 },
    { f: kArms, mat: M.robe, h: 0.0135, err: 0.0014 },
    { f: union(at(0, 0.665, 0, stretch(1, 1.25, 0.9, torus(0.188, 0.021))), at(0, 0.665, 0.172, box(0.05, 0.038, 0.016, 0.01))), mat: M.gold, h: 0.0115 },
    { f: mirrorX(at(0.2, 0.92, 0, rotZ(deg(-28), ellipsoid(0.085, 0.036, 0.1)))), mat: M.gold, h: 0.0115 },
    { f: inter(grow(kGown, 0.011), extrude([[-0.062, 0.18], [0.062, 0.18], [0.045, 0.64], [-0.045, 0.64]], 0.5), (x, y, z) => -z), mat: M.robe2, h: 0.0125 },
    { f: at(0, 0.8, 0.165, rotX(deg(80), torus(0.05, 0.0115))), mat: M.gold, h: 0.0085 },
    { f: kf.skin, mat: M.skin, h: 0.0125 }, { f: kf.lines, mat: M.ink, h: 0.0065 },
    { f: beard, mat: M.ink, h: 0.0095 },
    { f: at(0, 1.135, -0.012, blend(0.02, ellipsoid(0.141, 0.1, 0.139), at(0, 0.07, -0.02, cyl(0.088, 0.075, 0.02)))), mat: M.ink, h: 0.0125 },
    { f: union(at(0, 1.13, 0, torus(0.135, 0.018)), mian, at(0, 1.33, 0, sphere(0.024)), cone(1.34, 0.013, 1.42, 0.002), capsule(-0.17, 1.215, -0.02, 0.17, 1.215, -0.02, 0.011)), mat: M.gold, h: 0.0095, err: 0.0012 },
    { f: union(pearls(0.215), pearls(-0.19)), mat: M.gem, h: 0.0068, err: 0.0014 },
    { f: at(0, 1.135, 0.142, ellipsoid(0.026, 0.034, 0.016)), mat: M.gem, h: 0.0075 },
  ] },
  arm: { pivot: [0, 0.68, 0.25], parts: [
    { f: mirrorX(at(0.03, 0.69, 0.258, sphere(0.046))), mat: M.skin, h: 0.0115 },
    { f: union(capsule(0, 0.68, 0.262, 0, 0.83, 0.262, 0.0155), at(0, 0.855, 0.262, sphere(0.029)), at(0, 0.645, 0.262, box(0.075, 0.0155, 0.022, 0.01)), mirrorX(at(0.075, 0.653, 0.262, sphere(0.02)))), mat: M.gold, h: 0.0085, err: 0.001 },
    { f: at(0, 0.4, 0.262, inter(box(0.032, 0.235, 0.0125, 0.002), (x, y, z) => abs(x) * 0.35 + abs(z) - 0.0125, (x, y, z) => (abs(x) - 0.031 - (y + 0.2) * 0.9) * 0.7)), mat: M.steel, h: 0.0065, err: 0.0007 },
  ] },
} };

export const models = { pawn, rook, knight, bishop, queen, king };
