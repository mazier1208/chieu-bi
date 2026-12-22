// Bộ Tây Du Ký: tạo hình gốc dựa trên lời tả trong truyện của Ngô Thừa Ân. Mỗi phe một dàn nhân vật riêng ('<quân>_b' là phe Đen).
// Trắng: Thiên binh, Trư Bát Giới, Bạch Long Mã, Sa Tăng, Tôn Ngộ Không, Đường Tăng.
// Đen: Tiểu yêu, Thanh Ngưu tinh, Hồng Hài Nhi, Thiết Phiến Công chúa, Bạch Cốt Tinh, Ngưu Ma Vương.
import { Pen, horse, tube, face, gown, sphere, ellipsoid, box, cyl, cone, torus, capsule, roundCone, union, blend, sub, ssub, inter, at, rotX, rotY, rotZ, mirrorX, polar, deg, extrude, inflate, spline, stretch, revolve, grow, displace, clamp, mix, smoothstep } from './common.mjs';

const { abs, max, min, sin, cos, hypot, atan2, PI } = Math;
// Hai phe dùng hai bảng màu khác nhau nên cùng một số có thể là hai chất liệu.
const W = { skin: 0, robe: 1, white: 2, gold: 3, ink: 4, red: 5, wood: 6, steel: 7, base: 8, glow: 9, armor: 10, fur: 11, tiger: 12, pig: 13, blue: 14, pearl: 15, kasaya: 16, hair: 17 };
const K = { hide: 0, robe: 1, black: 2, gold: 3, ink: 4, red: 5, wood: 6, steel: 7, base: 8, ember: 9, armor: 10, bone: 11, silk: 12, skin: 13, teal: 14, leaf: 15, iron: 16, imp: 17 };
export const materials = Object.fromEntries([...Object.entries(W).map(([k, v]) => [`w_${k}`, v]), ...Object.entries(K).map(([k, v]) => [`k_${k}`, v])]);

const BASE_H = 0.17;
// Lớp ôm sát bề mặt `f`, dày từ `a` đến `b`, chỉ trong vùng `mask`.
const wrap = (f, mask, a, b) => (x, y, z) => { const m = mask(x, y, z); if (m > 0.06) return m; const d = f(x, y, z); return max(m, d - b, a - d); };
const not = (f) => (x, y, z) => -f(x, y, z);
const limb = (pts, k = 0) => tube(pts, 5, k);
const petal = (w, h) => spline([[0, 0], [w * 0.75, h * 0.18], [w, h * 0.45], [w * 0.55, h * 0.8], [0, h], [-w * 0.55, h * 0.8], [-w, h * 0.45], [-w * 0.75, h * 0.18]], 5, true);
const flame = (h, r, bend = 0.3) => tube([[0, 0, 0, r * 0.7], [bend * 0.05, h * 0.3, 0, r], [-bend * 0.08, h * 0.65, 0, r * 0.55], [bend * 0.12, h, 0, 0.002]], 4);

// ---- Đế: Trắng đứng trên vành mây, Đen đứng trên đá núi nứt lửa ----
const slab = (r) => new Pen(0.0001, 0).l(r - 0.01, 0).q(r, 0, r, 0.012).l(r, 0.045).q(r, 0.06, r - 0.02, 0.062).l(r - 0.05, 0.066).l(r - 0.055, 0.14).l(r - 0.03, 0.146).q(r - 0.018, 0.158, r - 0.03, BASE_H).l(0.0001, BASE_H).pts;
const puffs = (r) => { const n = Math.round(r * 30); return blend(0.022, polar(n, at(r - 0.03, 0.088, 0, stretch(0.8, 0.85, 1.1, sphere(0.045)))), polar(n, at(r - 0.04, 0.12, 0, sphere(0.03)), PI / n)); };
const cloudBase = (r) => [
  { lathe: slab(r), mat: W.base, segs: 64 }, { f: puffs(r), mat: W.pearl, h: 0.0145, err: 0.0014, low: 2.4 },
  { f: at(0, BASE_H - 0.008, 0, torus(r - 0.03, 0.0095)), mat: W.gold, h: 0.0085, err: 0.0014 },
];
const crags = (r, n = 11) => union(...Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + sin(i * 9.1) * 0.12; const s = 0.7 + 0.45 * abs(sin(i * 5.7 + 1)); return at(cos(a) * (r - 0.055), 0.04, sin(a) * (r - 0.055), rotY(-a, rotZ(deg(-13 + 12 * sin(i * 3.3)), box(0.05, 0.075 * s + 0.02, 0.075, 0.012)))); }));
const rockBase = (r) => [
  { lathe: new Pen(0.0001, 0).l(r - 0.01, 0).l(r, 0.02).l(r - 0.01, 0.05).l(r - 0.07, 0.07).l(r - 0.07, 0.13).l(r - 0.03, 0.14).l(r - 0.035, BASE_H).l(0.0001, BASE_H).pts, mat: K.base, segs: 40 },
  { f: crags(r), mat: K.base, h: 0.0135, err: 0.0014 }, { f: at(0, 0.1, 0, torus(r - 0.075, 0.02)), mat: K.ember, h: 0.0125, err: 0.002 },
];
// Xe đứng trên bệ vuông có lỗ châu mai để nhìn là biết quân Xe.
const fort = (m, trim, glow) => {
  const w = 0.315; const wall = at(0, 0.085, 0, box(w, 0.085, w, 0.012));
  const teeth = union(...[-1, -1 / 3, 1 / 3, 1].flatMap((k) => [at(k * (w - 0.045), 0.195, w - 0.028, box(0.042, 0.035, 0.026, 0.006)), at(k * (w - 0.045), 0.195, -w + 0.028, box(0.042, 0.035, 0.026, 0.006)), at(w - 0.028, 0.195, k * (w - 0.045), box(0.026, 0.035, 0.042, 0.006)), at(-w + 0.028, 0.195, k * (w - 0.045), box(0.026, 0.035, 0.042, 0.006))]));
  const joints = union(at(0, 0.075, 0, box(0.5, 0.0045, 0.5)), ...[-0.2, 0, 0.2].map((k) => union(at(k, 0.035, 0, box(0.0045, 0.04, 0.5)), at(0, 0.035, k, box(0.5, 0.04, 0.0045)))), ...[-0.1, 0.1].map((k) => union(at(k, 0.115, 0, box(0.0045, 0.04, 0.5)), at(0, 0.115, k, box(0.5, 0.04, 0.0045)))));
  return [{ f: union(sub(wall, inter(joints, not(box(w - 0.008, 1, w - 0.008)))), teeth), mat: m, h: 0.0125, err: 0.0012 }, { f: sub(at(0, 0.155, 0, box(w + 0.006, 0.0095, w + 0.006, 0.004)), box(w - 0.03, 1, w - 0.03)), mat: trim, h: 0.0095, err: 0.0012 }, ...(glow !== undefined ? [{ f: sub(at(0, 0.012, 0, box(w + 0.006, 0.012, w + 0.006, 0.004)), box(w - 0.02, 1, w - 0.02)), mat: glow, h: 0.0115 }] : [])];
};
const kingBase = (parts, r, m, trim) => [...parts, { lathe: new Pen(0.0001, BASE_H - 0.004).l(r - 0.07, BASE_H - 0.004).l(r - 0.07, BASE_H + 0.03).q(r - 0.075, BASE_H + 0.045, r - 0.09, BASE_H + 0.045).l(0.0001, BASE_H + 0.045).pts, mat: m, segs: 56 }, { f: at(0, BASE_H + 0.02, 0, torus(r - 0.07, 0.009)), mat: trim, h: 0.0085, err: 0.0014 }];

// ---------------------------------------------------------------- PHE TRẮNG

// ---- Tốt: Thiên binh cầm thương ----
const tf = face(0.125, 0.68, 0.005, { brow: 0.14, mouth: 0.03 });
const tTunic = gown([[0, 0.17], [0.19, 0.17], [0.2, 0.19], [0.168, 0.3], [0.135, 0.4], [0.14, 0.48], [0.125, 0.555], [0.06, 0.6], [0, 0.6]], { folds: 9, depth: 0.018, top: 0.42, flat: 0.86 });
const tHelm = ssub(0.012, at(0, 0.725, -0.008, ellipsoid(0.148, 0.14, 0.145)), at(0, 0.655, 0.12, box(0.092, 0.092, 0.12, 0.04)));
// Dải lụa bay của nhà trời: vòng qua sau đầu, hai đuôi lượn xuống hai bên.
const flat = (k, pts) => stretch(1, 1, k, tube(pts.map(([x, y, z, q]) => [x, y, z / k, q]), 6));
const ribbon = (s) => union(flat(0.36, [[0, 0.985, -0.17, 0.03], [0.12 * s, 0.965, -0.165, 0.03], [0.2 * s, 0.86, -0.13, 0.027], [0.2 * s, 0.73, -0.08, 0.024], [0.155 * s, 0.62, -0.03, 0.02]]), flat(0.36, [[0.15 * s, 0.6, -0.05, 0.02], [0.235 * s, 0.53, -0.12, 0.03], [0.225 * s, 0.42, -0.17, 0.032], [0.29 * s, 0.32, -0.2, 0.026], [0.275 * s, 0.24, -0.21, 0.004]]));
const pawn = { nodes: {
  body: { parts: [
    ...cloudBase(0.33),
    { f: tTunic, mat: W.white, h: 0.013 },
    { f: inter(grow(tTunic, 0.013), at(0, 0.5, 0, box(0.3, 0.09, 0.3, 0.02))), mat: W.armor, h: 0.0125 },
    { f: wrap(tTunic, at(0, 0.32, 0, (x, y, z) => max(abs(y) - 0.09, 0.055 - abs(x))), 0.002, 0.018), mat: W.armor, h: 0.0125 },
    { f: union(at(0, 0.408, 0, stretch(1, 1, 0.88, torus(0.143, 0.019))), at(0, 0.41, 0.135, sphere(0.032)), mirrorX(at(0.058, 0.52, 0.112, sphere(0.024)))), mat: W.gold, h: 0.0105 },
    { f: mirrorX(at(0.072, 0.188, 0.155, ellipsoid(0.048, 0.032, 0.07))), mat: W.ink, h: 0.013 },
    { f: tf.skin, mat: W.skin, h: 0.0125 }, { f: tf.lines, mat: W.ink, h: 0.0065 },
    { f: tHelm, mat: W.gold, h: 0.011, err: 0.0012 },
    { f: union(mirrorX(at(0.14, 0.76, 0.0, rotZ(deg(-24), rotY(deg(65), extrude(petal(0.045, 0.16), 0.01, 0.004))))), at(0, 0.8, 0.115, rotX(deg(-26), extrude(petal(0.034, 0.09), 0.012, 0.004)))), mat: W.robe, h: 0.008 },
    { f: union(at(0, 0.875, -0.01, sphere(0.026)), tube([[0, 0.88, -0.01, 0.014], [0, 0.96, -0.03, 0.036], [0, 0.98, -0.1, 0.03], [0, 0.92, -0.16, 0.006]], 5)), mat: W.red, h: 0.01 },
    { f: stretch(1, 1, 1, union(ribbon(1), ribbon(-1))), mat: W.robe, h: 0.0115, err: 0.0014 },
    { f: limb([[-0.115, 0.55, 0, 0.05], [-0.2, 0.46, 0.04, 0.052], [-0.16, 0.42, 0.13, 0.042]]), mat: W.white, h: 0.0125 },
    { f: at(-0.155, 0.42, 0.155, sphere(0.036)), mat: W.skin, h: 0.0105 },
    { f: mirrorX(at(0.13, 0.565, 0, rotZ(deg(-22), ellipsoid(0.066, 0.042, 0.075)))), mat: W.gold, h: 0.0105 },
  ] },
  arm: { pivot: [0.125, 0.55, 0], parts: [
    { f: limb([[0.115, 0.55, 0, 0.05], [0.205, 0.48, 0.03, 0.052], [0.24, 0.48, 0.13, 0.042]]), mat: W.white, h: 0.0125 },
    { f: at(0.245, 0.485, 0.16, sphere(0.038)), mat: W.skin, h: 0.01 },
    { f: capsule(0.25, 0.18, 0.165, 0.25, 0.98, 0.165, 0.0125), mat: W.wood, h: 0.009, err: 0.001 },
    { f: at(0.25, 1.06, 0.165, stretch(1, 1, 0.4, extrude(spline([[0, 0.12], [0.03, 0.03], [0.036, -0.03], [0.012, -0.075], [-0.012, -0.075], [-0.036, -0.03], [-0.03, 0.03]], 4, true), 0.014, 0.004))), mat: W.steel, h: 0.0065, err: 0.0008, box: [0.15, 0.95, 0.1, 0.35, 1.25, 0.24] },
    { f: at(0.25, 0.975, 0.165, cyl(0.02, 0.018, 0.006)), mat: W.gold, h: 0.008 },
    { f: at(0.25, 0.925, 0.165, ellipsoid(0.034, 0.04, 0.034)), mat: W.red, h: 0.0095 },
  ] },
} };

// ---- Xe: Trư Bát Giới, bụng phệ, tai lớn, đinh ba chín răng ----
const zBelly = blend(0.06, at(0, 0.5, 0.045, ellipsoid(0.228, 0.2, 0.2)), at(0, 0.7, 0, ellipsoid(0.185, 0.13, 0.135)));
const zOpen = at(0, 0.56, 0.2, ellipsoid(0.135, 0.235, 0.2));
const zHead = blend(0.05, at(0, 0.945, 0.01, ellipsoid(0.158, 0.146, 0.142)), mirrorX(at(0.085, 0.885, 0.07, sphere(0.078))), at(0, 0.82, 0.03, ellipsoid(0.12, 0.06, 0.1)));
const zSnout = at(0, 0.92, 0.185, rotX(deg(84), cone(-0.07, 0.076, 0.05, 0.062, 0.02)));
const zEar = mirrorX(at(0.115, 1.03, 0.0, rotZ(deg(-62), rotX(deg(12), rotY(deg(-18), inflate(petal(0.085, 0.245), 0.026, 0.05))))));
const rook = { nodes: {
  body: { parts: [
    ...fort(W.base, W.gold),
    { f: mirrorX(roundCone(0.095, 0.4, 0.0, 0.115, 0.24, 0.01, 0.095, 0.07)), mat: W.white, h: 0.014 },
    { f: mirrorX(at(0.12, 0.205, 0.055, ellipsoid(0.062, 0.042, 0.095))), mat: W.ink, h: 0.0125 },
    { f: zBelly, mat: W.pig, h: 0.0145, err: 0.0014 },
    { f: wrap(zBelly, (x, y, z) => max(-zOpen(x, y, z), 0.31 - y), -0.01, 0.024), mat: W.robe, h: 0.013, err: 0.0014 },
    { f: wrap(zBelly, (x, y, z) => max(abs(zOpen(x, y, z)) - 0.017, 0.31 - y, -z), 0.004, 0.034), mat: W.white, h: 0.011, err: 0.0013 },
    { f: union(at(0, 0.375, 0.03, rotX(deg(8), stretch(1.06, 1, 1, torus(0.192, 0.024)))), tube([[0.05, 0.37, 0.225, 0.02], [0.075, 0.3, 0.245, 0.024], [0.06, 0.24, 0.24, 0.01]], 5)), mat: W.red, h: 0.0115 },
    { f: at(0, 0.49, 0.246, sphere(0.014)), mat: W.ink, h: 0.0065 },
    { f: ssub(0.012, union(zHead, zSnout), mirrorX(at(0.026, 0.925, 0.245, ellipsoid(0.013, 0.019, 0.02)))), mat: W.pig, h: 0.0125, err: 0.0012 },
    { f: zEar, mat: W.pig, h: 0.0115, err: 0.0013 },
    { f: union(mirrorX(at(0.066, 0.985, 0.14, rotZ(deg(14), ellipsoid(0.02, 0.016, 0.014)))), mirrorX(capsule(0.035, 1.02, 0.142, 0.105, 1.028, 0.118, 0.0095)), mirrorX(tube([[0, 0.834, 0.175, 0.008], [0.05, 0.832, 0.165, 0.008], [0.105, 0.868, 0.125, 0.006]], 4))), mat: W.ink, h: 0.0062 },
    { f: mirrorX(tube([[0.05, 0.84, 0.17, 0.012], [0.062, 0.875, 0.195, 0.009], [0.062, 0.9, 0.2, 0.002]], 4)), mat: W.white, h: 0.0065 },
    { f: union(at(0, 1.055, -0.025, blend(0.03, ellipsoid(0.115, 0.075, 0.115), at(0, 0.055, -0.01, ellipsoid(0.066, 0.045, 0.066))))), mat: W.ink, h: 0.0115 },
    { f: union(at(0, 1.062, -0.022, rotX(deg(-6), torus(0.117, 0.0125))), at(0, 1.155, -0.035, sphere(0.021))), mat: W.gold, h: 0.0085 },
    { f: union(...Array.from({ length: 13 }, (_, i) => { const a = deg(-100 + (i / 12) * 200); return at(sin(a) * 0.15, 0.765 - 0.055 * cos(a), 0.02 + cos(a) * 0.135, sphere(0.02)); })), mat: W.wood, h: 0.009 },
    { f: limb([[-0.165, 0.735, 0, 0.068], [-0.27, 0.6, 0.03, 0.066], [-0.215, 0.49, 0.13, 0.056]]), mat: W.robe, h: 0.0125 },
    { f: at(-0.2, 0.478, 0.17, sphere(0.047)), mat: W.pig, h: 0.0105 },
  ] },
  arm: { pivot: [0.165, 0.735, 0], parts: [
    { f: limb([[0.165, 0.735, 0, 0.068], [0.27, 0.66, 0.04, 0.066], [0.295, 0.63, 0.13, 0.055]]), mat: W.robe, h: 0.0125 },
    { f: at(0.3, 0.63, 0.17, sphere(0.047)), mat: W.pig, h: 0.0105 },
    { f: capsule(0.305, 0.2, 0.175, 0.305, 1.2, 0.175, 0.0165), mat: W.wood, h: 0.0095, err: 0.001 },
    { f: union(at(0.305, 1.215, 0.175, rotZ(PI / 2, cyl(0.026, 0.165, 0.008))), at(0.305, 1.225, 0.175, sphere(0.038)), at(0.305, 1.14, 0.175, cyl(0.026, 0.022, 0.006))), mat: W.gold, h: 0.0085, err: 0.001 },
    { f: union(...Array.from({ length: 9 }, (_, i) => { const x = 0.305 + (i - 4) * 0.037; return tube([[x, 1.205, 0.19, 0.012], [x, 1.195, 0.25, 0.0115], [x, 1.14, 0.292, 0.0085], [x, 1.095, 0.3, 0.002]], 4); })), mat: W.steel, h: 0.0068, err: 0.0009 },
  ] },
} };

// ---- Mã: Bạch Long Mã, bờm sóng, sừng và râu rồng ----
const lh = horse({ neck: 1.02 });
const wave = (y, z, s, ang, x = 0) => at(x, y, z, rotX(ang, stretch(0.62, 1, 1, tube([[0, -0.03, 0.03, 0.05 * s], [0, 0.06 * s, -0.05 * s, 0.062 * s], [0, 0.13 * s, -0.15 * s, 0.056 * s], [0, 0.12 * s, -0.265 * s, 0.044 * s], [0, 0.035 * s, -0.3 * s, 0.033 * s], [0, -0.01 * s, -0.245 * s, 0.024 * s], [0, 0.03 * s, -0.205 * s, 0.013 * s]], 6))));
const waves = union(wave(1.17, 0.03, 0.78, deg(18), 0.012), wave(1.09, -0.08, 0.92, deg(2), -0.02), wave(0.95, -0.15, 1.02, deg(-8), 0.022), wave(0.78, -0.2, 1.05, deg(-14), -0.022), wave(0.6, -0.23, 1.0, deg(-18), 0.018), wave(0.43, -0.23, 0.85, deg(-20), -0.012), stretch(0.8, 1, 1, tube([[0, 1.19, 0.07, 0.045], [0, 1.2, 0.17, 0.04], [0, 1.13, 0.245, 0.028], [0, 1.07, 0.245, 0.012]], 4)));
const antler = mirrorX(union(tube([[0.055, 1.14, 0.08, 0.024], [0.095, 1.26, 0.05, 0.021], [0.13, 1.38, -0.02, 0.016], [0.12, 1.47, -0.11, 0.004]], 5), tube([[0.1, 1.27, 0.045, 0.017], [0.14, 1.34, 0.085, 0.013], [0.145, 1.41, 0.09, 0.003]], 4), tube([[0.127, 1.36, -0.005, 0.013], [0.17, 1.42, -0.02, 0.009], [0.175, 1.47, -0.03, 0.002]], 4)));
const knight = { nodes: { body: { parts: [
  ...cloudBase(0.355),
  { f: lh.skin, mat: W.base, h: 0.0155, err: 0.0014, box: [-0.5, 0.16, -0.6, 0.5, 1.5, 0.7] },
  { f: waves, mat: W.pearl, h: 0.0125, err: 0.0013, box: [-0.3, 0.2, -0.8, 0.3, 1.5, 0.5] },
  { f: lh.eye, mat: W.ink, h: 0.009 }, { f: antler, mat: W.gold, h: 0.0095, err: 0.0011 },
  { f: wrap(lh.body, at(0, 0.33, 0.1, rotX(deg(-14), box(0.4, 0.15, 0.4, 0.01))), 0, 0.02), mat: W.armor, h: 0.013, err: 0.0014, box: [-0.4, 0.1, -0.5, 0.4, 0.75, 0.5] },
  { f: wrap(lh.body, union(at(0, 0.49, 0.02, rotX(deg(-14), box(0.4, 0.02, 0.4))), at(0, 0.19, 0.02, box(0.4, 0.02, 0.4))), 0, 0.03), mat: W.gold, h: 0.0105, err: 0.0014, box: [-0.4, 0.1, -0.5, 0.4, 0.75, 0.5] },
  { f: wrap(lh.skin, union(at(0, 0.86, 0.345, rotX(deg(48), box(0.3, 0.012, 0.3))), at(0, 1.02, 0.1, rotX(deg(-28), box(0.3, 0.3, 0.012)))), -0.02, 0.013), mat: W.red, h: 0.0095, err: 0.0013, box: [-0.3, 0.6, -0.3, 0.3, 1.35, 0.6] },
  { f: union(mirrorX(at(0.123, 0.94, 0.235, sphere(0.024))), at(0, 0.49, 0.3, sphere(0.05)), at(0, 1.075, 0.262, ellipsoid(0.034, 0.046, 0.018))), mat: W.gold, h: 0.0095 },
  { f: at(0, 0.49, 0.335, sphere(0.032)), mat: W.glow, h: 0.0085 },
  { f: mirrorX(tube([[0.06, 0.815, 0.47, 0.0115], [0.11, 0.8, 0.52, 0.0105], [0.165, 0.71, 0.5, 0.009], [0.155, 0.58, 0.46, 0.008], [0.21, 0.48, 0.45, 0.0065], [0.25, 0.5, 0.43, 0.002]], 6)), mat: W.gold, h: 0.0068, err: 0.001 },
] } } };

// ---- Tượng: Sa Tăng, râu quai nón, chuỗi hạt lớn, trượng lưỡi liềm ----
const sF = face(0.125, 1.03, 0.0, { brow: 0.26, eye: 0.9, wide: 0.97 });
const sGown = gown([[0, 0.17], [0.27, 0.17], [0.28, 0.19], [0.235, 0.34], [0.19, 0.5], [0.165, 0.62], [0.172, 0.74], [0.18, 0.83], [0.14, 0.9], [0.06, 0.94], [0, 0.95]], { folds: 10, depth: 0.026, top: 0.62, flat: 0.88 });
const sVest = inter(grow(sGown, 0.014), at(0, 0.56, 0, box(0.4, 0.33, 0.4, 0.02)), (x, y, z) => (z > 0 ? 0.045 + max(0, 0.75 - y) * 0.12 - abs(x) : -1));
const sHair = union(mirrorX(union(...[0, 1, 2, 3, 4].map((i) => { const a = i / 4; return tube([[0.11 - a * 0.05, 1.03 + a * 0.02, -0.01 - a * 0.08, 0.042], [0.165 - a * 0.055, 1.05 + a * 0.045, -0.035 - a * 0.105, 0.032], [0.215 - a * 0.09, 1.12 + a * 0.05 + 0.02 * sin(i * 2.3), -0.06 - a * 0.12, 0.003]], 5); }))), mirrorX(tube([[0.11, 1.03, -0.03, 0.035], [0.14, 0.95, -0.05, 0.035], [0.165, 0.89, -0.05, 0.004]], 4)), at(0, 1.02, -0.09, ellipsoid(0.105, 0.09, 0.055)));
const sBeard = blend(0.015, mirrorX(tube([[0.12, 1.02, 0.03, 0.018], [0.115, 0.955, 0.065, 0.03], [0.07, 0.915, 0.095, 0.034], [0, 0.9, 0.11, 0.036]], 5)), ...[-0.075, -0.035, 0, 0.035, 0.075].map((x) => tube([[x, 0.925, 0.1 - abs(x) * 0.35, 0.028], [x * 1.12, 0.865, 0.125 - abs(x) * 0.3, 0.02], [x * 1.05, 0.8 + abs(x) * 0.55, 0.135 - abs(x) * 0.3, 0.003]], 4)), mirrorX(tube([[0.008, 0.99, 0.128, 0.012], [0.05, 0.975, 0.124, 0.013], [0.085, 0.94, 0.11, 0.004]], 4)));
const crescent = (cx, cy, cz) => at(cx, cy, cz, inter(rotX(PI / 2, cyl(0.12, 0.011, 0.003)), not(at(0, 0.062, 0, rotX(PI / 2, cyl(0.108, 0.1))))));
const bishop = { nodes: {
  body: { parts: [
    ...cloudBase(0.36),
    { f: sGown, mat: W.white, h: 0.0145, err: 0.0014 }, { f: sVest, mat: W.robe, h: 0.0135, err: 0.0014 },
    { f: union(at(0, 0.6, 0, stretch(1, 1.3, 0.88, torus(0.172, 0.02))), tube([[0.02, 0.6, 0.165, 0.018], [0.03, 0.47, 0.19, 0.022], [0.02, 0.33, 0.225, 0.02], [0.03, 0.27, 0.24, 0.006]], 5)), mat: W.red, h: 0.011 },
    { f: sF.skin, mat: W.blue, h: 0.012 }, { f: sF.lines, mat: W.ink, h: 0.0062 },
    { f: sHair, mat: W.hair, h: 0.0105, err: 0.0012 }, { f: sBeard, mat: W.hair, h: 0.0095, err: 0.0011 },
    { f: union(at(0, 1.085, 0, rotX(deg(-7), torus(0.12, 0.0135))), at(0, 1.1, 0.12, rotX(deg(90), torus(0.02, 0.0085)))), mat: W.gold, h: 0.0085 },
    { f: mirrorX(at(0.128, 0.965, 0, torus(0.026, 0.0065))), mat: W.gold, h: 0.006 },
    { f: union(...Array.from({ length: 15 }, (_, i) => { const a = deg(-158 + (i / 14) * 316); const f = 0.5 + 0.5 * cos(a); return at(sin(a) * (0.13 + 0.03 * f), 0.905 - 0.205 * f ** 1.15, cos(a) * 0.115 + 0.055 * f, sphere(0.0335)); })), mat: W.wood, h: 0.0105 },
    { f: at(0, 0.655, 0.198, sphere(0.024)), mat: W.glow, h: 0.0085 },
    { f: limb([[-0.155, 0.84, 0, 0.06], [-0.255, 0.7, 0.05, 0.068], [-0.15, 0.62, 0.17, 0.068]]), mat: W.white, h: 0.0125 },
    { f: at(-0.115, 0.625, 0.205, ellipsoid(0.045, 0.035, 0.04)), mat: W.blue, h: 0.0105 },
  ] },
  arm: { pivot: [0.155, 0.84, 0], parts: [
    { f: limb([[0.155, 0.84, 0, 0.06], [0.255, 0.74, 0.04, 0.066], [0.27, 0.72, 0.14, 0.064]]), mat: W.white, h: 0.0125 },
    { f: at(0.275, 0.725, 0.185, sphere(0.042)), mat: W.blue, h: 0.01 },
    { f: capsule(0.28, 0.24, 0.19, 0.28, 1.28, 0.19, 0.0155), mat: W.wood, h: 0.0095, err: 0.001 },
    { f: union(at(0.28, 1.29, 0.19, cyl(0.026, 0.03, 0.008)), at(0.28, 0.3, 0.19, cyl(0.024, 0.02, 0.006)), at(0.28, 1.22, 0.19, sphere(0.024))), mat: W.gold, h: 0.0085 },
    { f: union(crescent(0.28, 1.415, 0.19), at(0.28, 0.225, 0.19, extrude([[-0.03, 0.05], [0.03, 0.05], [0.052, -0.03], [0.03, -0.05], [-0.03, -0.05], [-0.052, -0.03]], 0.009, 0.002))), mat: W.steel, h: 0.0068, err: 0.0008, box: [0.1, 0.12, 0.13, 0.46, 1.6, 0.25] },
  ] },
} };

// ---- Hậu: Tôn Ngộ Không đứng trên mây, che tay nhìn xa, gậy Như Ý ----
const mCloud = blend(0.05, at(0, 0.2, 0, ellipsoid(0.23, 0.06, 0.19)), at(0.16, 0.22, 0.05, sphere(0.075)), at(-0.17, 0.225, 0.03, sphere(0.085)), at(0.02, 0.225, 0.13, sphere(0.075)), at(-0.08, 0.215, 0.15, sphere(0.06)), at(0.1, 0.235, -0.12, sphere(0.08)), at(-0.09, 0.23, -0.13, sphere(0.075)), tube([[-0.18, 0.21, -0.08, 0.06], [-0.27, 0.235, -0.14, 0.045], [-0.31, 0.29, -0.14, 0.03], [-0.275, 0.31, -0.13, 0.014]], 5));
const mTorso = blend(0.045, at(0, 0.795, 0, ellipsoid(0.125, 0.075, 0.085)), at(0, 0.71, 0.005, ellipsoid(0.108, 0.1, 0.085)), at(0, 0.6, 0, ellipsoid(0.095, 0.07, 0.08)));
const mSkirt = gown([[0, 0.395], [0.185, 0.395], [0.192, 0.41], [0.156, 0.52], [0.112, 0.6], [0.092, 0.63], [0, 0.63]], { folds: 6, depth: 0.018, top: 0.58, flat: 0.92 });
const mFur = blend(0.03, at(0, 1.02, -0.012, ellipsoid(0.134, 0.134, 0.124)), mirrorX(tube([[0.1, 1.0, 0.035, 0.05], [0.135, 0.935, 0.03, 0.036], [0.165, 0.885, 0.01, 0.004]], 4)), mirrorX(tube([[0.1, 1.05, 0.0, 0.045], [0.16, 1.035, -0.02, 0.03], [0.2, 1.05, -0.03, 0.004]], 4)), tube([[0, 1.12, 0, 0.05], [0.0, 1.19, -0.01, 0.034], [0.015, 1.24, -0.03, 0.004]], 4));
const mFace = blend(0.02, mirrorX(at(0.045, 1.022, 0.078, ellipsoid(0.056, 0.06, 0.05))), at(0, 0.955, 0.094, ellipsoid(0.066, 0.052, 0.058)), at(0, 0.985, 0.135, ellipsoid(0.02, 0.014, 0.014)));
const feather = mirrorX(tube([[0.055, 1.13, 0.045, 0.012], [0.09, 1.27, 0.02, 0.0165], [0.17, 1.42, -0.06, 0.0185], [0.29, 1.5, -0.17, 0.0175], [0.4, 1.46, -0.27, 0.013], [0.455, 1.36, -0.33, 0.003]], 7));
const queen = { nodes: {
  body: { parts: [
    ...cloudBase(0.385),
    { f: mCloud, mat: W.pearl, h: 0.0145, err: 0.0016 },
    { f: union(limb([[0.055, 0.53, 0, 0.066], [0.075, 0.41, 0.03, 0.057], [0.065, 0.31, 0.005, 0.046]]), limb([[-0.06, 0.52, 0.0, 0.066], [-0.185, 0.505, 0.085, 0.058], [-0.15, 0.4, 0.07, 0.044]])), mat: W.white, h: 0.0125 },
    { f: union(blend(0.02, roundCone(0.065, 0.325, 0.003, 0.065, 0.275, 0.005, 0.052, 0.048), at(0.068, 0.262, 0.045, ellipsoid(0.045, 0.028, 0.075))), blend(0.02, roundCone(-0.148, 0.405, 0.07, -0.125, 0.335, 0.055, 0.05, 0.045), at(-0.12, 0.312, 0.095, rotX(deg(24), ellipsoid(0.043, 0.027, 0.073))))), mat: W.ink, h: 0.0115 },
    { f: mSkirt, mat: W.tiger, h: 0.0125, err: 0.0013 },
    { f: mTorso, mat: W.robe, h: 0.0125 },
    { f: union(wrap(mTorso, (x, y, z) => max(abs(abs(x) - 0.012 - (y - 0.62) * 0.3) - 0.013, 0.63 - y, 0.02 - z), 0, 0.014), at(0, 0.858, 0, stretch(1, 0.8, 0.9, torus(0.075, 0.022)))), mat: W.white, h: 0.0095 },
    { f: union(at(0, 0.622, 0, stretch(1.05, 1.3, 0.92, torus(0.097, 0.019))), tube([[0.03, 0.62, 0.095, 0.016], [0.06, 0.52, 0.155, 0.02], [0.05, 0.42, 0.18, 0.018], [0.075, 0.36, 0.18, 0.004]], 5), tube([[0.05, 0.86, -0.06, 0.028], [0.1, 0.84, -0.15, 0.036], [0.21, 0.88, -0.25, 0.034], [0.26, 0.82, -0.34, 0.03], [0.35, 0.85, -0.4, 0.006]], 6)), mat: W.red, h: 0.011 },
    { f: union(mFur, mirrorX(at(0.0, 0, 0, sphere(0.0001)))), mat: W.fur, h: 0.0115, err: 0.0012 },
    { f: tube([[0, 0.5, -0.1, 0.022], [-0.08, 0.44, -0.2, 0.022], [-0.2, 0.5, -0.27, 0.021], [-0.24, 0.63, -0.25, 0.02], [-0.18, 0.7, -0.22, 0.019], [-0.13, 0.65, -0.22, 0.01]], 6), mat: W.fur, h: 0.0105 },
    { f: union(mFace, mirrorX(at(0.138, 1.015, 0.0, ellipsoid(0.02, 0.046, 0.038)))), mat: W.skin, h: 0.0095 },
    { f: mirrorX(at(0.043, 1.027, 0.123, rotZ(deg(12), ellipsoid(0.022, 0.0175, 0.013)))), mat: W.glow, h: 0.006 },
    { f: union(mirrorX(at(0.042, 1.026, 0.134, sphere(0.0085))), mirrorX(capsule(0.016, 1.052, 0.122, 0.08, 1.075, 0.105, 0.0085)), mirrorX(tube([[0, 0.93, 0.15, 0.006], [0.028, 0.932, 0.145, 0.006], [0.05, 0.952, 0.13, 0.004]], 4)), mirrorX(at(0.009, 0.987, 0.147, sphere(0.0045)))), mat: W.ink, h: 0.0052 },
    { f: union(at(0, 1.085, 0, rotX(deg(-10), stretch(1, 1, 0.95, torus(0.126, 0.0145)))), mirrorX(at(0.02, 1.128, 0.113, rotX(deg(80), torus(0.017, 0.008)))), mirrorX(at(0.055, 1.13, 0.045, sphere(0.02)))), mat: W.gold, h: 0.0082 },
    { f: feather, mat: W.red, h: 0.0095, err: 0.0011 },
    { f: limb([[-0.115, 0.805, 0, 0.047], [-0.255, 0.82, 0.06, 0.043], [-0.21, 0.96, 0.14, 0.036]]), mat: W.robe, h: 0.0115 },
    { f: union(at(-0.205, 0.975, 0.145, sphere(0.034)), at(-0.13, 1.092, 0.165, rotY(deg(20), rotZ(deg(-8), ellipsoid(0.07, 0.016, 0.036)))), capsule(-0.2, 0.98, 0.145, -0.17, 1.075, 0.155, 0.027)), mat: W.fur, h: 0.0095 },
  ] },
  arm: { pivot: [0.12, 0.8, 0], parts: [
    { f: limb([[0.115, 0.805, 0, 0.047], [0.235, 0.7, 0.03, 0.044], [0.265, 0.69, 0.12, 0.037]]), mat: W.robe, h: 0.0115 },
    { f: at(0.272, 0.692, 0.155, sphere(0.038)), mat: W.fur, h: 0.0095 },
    { f: capsule(0.278, 0.27, 0.16, 0.278, 1.33, 0.16, 0.0195), mat: W.red, h: 0.0105, err: 0.0011 },
    { f: union(...[0.315, 1.285].map((y) => at(0.278, y, 0.16, cyl(0.0255, 0.062, 0.008))), ...[0.4, 1.2].map((y) => at(0.278, y, 0.16, torus(0.021, 0.006)))), mat: W.gold, h: 0.0085, err: 0.001 },
  ] },
} };

// ---- Vua: Đường Tăng, mũ năm cánh, áo cà sa, tích trượng ----
const dF = face(0.133, 1.115, 0.0, { brow: -0.075, eye: 0.88, mouth: 0.045, wide: 0.94 });
const dGown = gown([[0, 0.21], [0.3, 0.21], [0.31, 0.23], [0.262, 0.38], [0.212, 0.54], [0.18, 0.68], [0.178, 0.8], [0.19, 0.9], [0.15, 0.97], [0.062, 1.01], [0, 1.02]], { folds: 12, depth: 0.024, top: 0.66, flat: 0.88 });
// Cà sa quấn chéo: hở vai phải (bên cầm trượng), tà dài phía sau.
const dRobe = inter(grow(dGown, 0.02), at(0, 0.64, 0, box(0.5, 0.36, 0.5, 0.02)), (x, y, z) => (z > -0.04 ? (y - 0.79 + x * 0.95) * 0.7 : (y - 0.98) * 0.9), (x, y, z) => (z > 0 ? 0.3 - y - x * 0.25 : 0.28 - y));
const dEdge = inter(grow(dGown, 0.031), (x, y, z) => (z > -0.04 ? abs(y - 0.79 + x * 0.95) * 0.7 - 0.016 : 1), at(0, 0.7, 0.1, box(0.4, 0.29, 0.25)));
const leaf = (a) => rotY(a, at(0, 1.195, 0.125, rotX(deg(9), inflate(petal(0.052, 0.175), 0.017, 0.03))));
const crownLeaves = union(...[-104, -52, 0, 52, 104].map((a) => leaf(deg(a))));
const staffRing = at(0.29, 1.5, 0.2, union(tube(spline([[0, -0.085], [0.085, -0.03], [0.1, 0.045], [0.045, 0.1], [0, 0.065], [-0.045, 0.1], [-0.1, 0.045], [-0.085, -0.03]], 3, true).concat([[0, -0.085]]).map(([x, y]) => [x, y, 0, 0.0125]), 2)));
const king = { nodes: {
  body: { parts: [
    ...kingBase(cloudBase(0.4), 0.4, W.base, W.gold),
    { f: dGown, mat: W.robe, h: 0.0145, err: 0.0014 }, { f: dRobe, mat: W.kasaya, h: 0.0135, err: 0.0014 }, { f: dEdge, mat: W.gold, h: 0.0105, err: 0.0013 },
    { f: at(0, 0.985, 0, stretch(1, 0.9, 0.9, torus(0.095, 0.026))), mat: W.white, h: 0.0105 },
    { f: dF.skin, mat: W.skin, h: 0.012 }, { f: dF.lines, mat: W.ink, h: 0.0062 },
    { f: at(0, 1.123, 0.129, sphere(0.0105)), mat: W.red, h: 0.0055 },
    { f: at(0, 1.21, -0.008, ellipsoid(0.127, 0.1, 0.122)), mat: W.red, h: 0.0125 },
    { f: union(crownLeaves, at(0, 1.198, 0, torus(0.133, 0.0155)), at(0, 1.315, -0.008, sphere(0.023)), cone(1.325, 0.014, 1.4, 0.003)), mat: W.gold, h: 0.0088, err: 0.001 },
    { f: union(...[-104, -52, 0, 52, 104].map((a) => rotY(deg(a), at(0, 1.262, 0.152, rotX(deg(9), ellipsoid(0.017, 0.03, 0.011)))))), mat: W.glow, h: 0.0068 },
    { f: mirrorX(tube([[0.132, 1.195, -0.02, 0.012], [0.16, 1.09, -0.025, 0.0145], [0.158, 0.97, 0.01, 0.0155], [0.18, 0.86, 0.05, 0.015], [0.19, 0.77, 0.07, 0.003]], 6)), mat: W.gold, h: 0.0095 },
    { f: limb([[-0.16, 0.91, 0, 0.066], [-0.255, 0.77, 0.06, 0.08], [-0.1, 0.735, 0.185, 0.085]]), mat: W.robe, h: 0.013 },
    { f: union(at(-0.045, 0.83, 0.245, rotX(deg(-12), rotZ(deg(-6), ellipsoid(0.021, 0.07, 0.035)))), at(-0.06, 0.765, 0.225, sphere(0.034))), mat: W.skin, h: 0.0095 },
    { f: union(...Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2; return at(-0.055 + sin(a) * 0.045, 0.7 - cos(a) * 0.075, 0.275 + 0.012 * cos(a), sphere(0.0145)); })), mat: W.wood, h: 0.0075 },
  ] },
  arm: { pivot: [0.16, 0.91, 0], parts: [
    { f: limb([[0.16, 0.91, 0, 0.066], [0.265, 0.81, 0.05, 0.075], [0.28, 0.79, 0.15, 0.076]]), mat: W.robe, h: 0.0125 },
    { f: at(0.288, 0.795, 0.2, sphere(0.04)), mat: W.skin, h: 0.0095 },
    { f: capsule(0.29, 0.24, 0.2, 0.29, 1.4, 0.2, 0.0145), mat: W.wood, h: 0.0092, err: 0.001 },
    { f: union(staffRing, at(0.29, 1.4, 0.2, sphere(0.028)), at(0.29, 1.34, 0.2, cyl(0.021, 0.016, 0.006)), at(0.29, 1.52, 0.2, capsule(0, -0.1, 0, 0, 0.04, 0, 0.0095)), at(0.29, 1.59, 0.2, sphere(0.02)), cone(1.6, 0.012, 1.68, 0.002), at(0.29, 0.25, 0.2, cyl(0.02, 0.025, 0.006))), mat: W.gold, h: 0.0072, err: 0.0009, box: [0.1, 0.15, 0.1, 0.45, 1.75, 0.3] },
    { f: union(...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => at(0.29 + s * (0.088 + i * 0.006 - i * i * 0.012), 1.435 + i * 0.045, 0.2, rotY(deg(70), at(0, -0.026, 0, rotX(PI / 2, torus(0.027, 0.0055)))))))), mat: W.steel, h: 0.0055, err: 0.0009 },
  ] },
} };
// Chóp nhọn của tích trượng phải nằm ngay trên trục gậy.
king.nodes.arm.parts[3].f = union(staffRing, at(0.29, 1.4, 0.2, sphere(0.028)), at(0.29, 1.34, 0.2, cyl(0.021, 0.016, 0.006)), capsule(0.29, 1.4, 0.2, 0.29, 1.57, 0.2, 0.0095), at(0.29, 1.59, 0.2, sphere(0.021)), at(0.29, 0, 0.2, cone(1.6, 0.013, 1.69, 0.002)), at(0.29, 0.25, 0.2, cyl(0.02, 0.025, 0.006)));

// ---------------------------------------------------------------- PHE ĐEN

// ---- Tốt: Tiểu yêu cầm chùy gỗ ----
const iHead = blend(0.05, at(0, 0.64, 0.02, ellipsoid(0.17, 0.142, 0.15)), at(0, 0.575, 0.05, ellipsoid(0.13, 0.075, 0.115)), at(0, 0.64, 0.175, ellipsoid(0.034, 0.028, 0.032)));
const iMouth = tube([[-0.105, 0.6, 0.12, 0.007], [-0.06, 0.562, 0.16, 0.02], [0, 0.552, 0.172, 0.024], [0.06, 0.562, 0.16, 0.02], [0.105, 0.6, 0.12, 0.007]], 5);
const pawn_b = { nodes: {
  body: { parts: [
    ...rockBase(0.33),
    { f: blend(0.03, at(0, 0.385, 0.01, ellipsoid(0.142, 0.13, 0.13)), mirrorX(roundCone(0.07, 0.3, 0, 0.09, 0.2, 0.02, 0.062, 0.045)), mirrorX(at(0.095, 0.188, 0.06, ellipsoid(0.05, 0.028, 0.08)))), mat: K.imp, h: 0.0135 },
    { f: ssub(0.01, iHead, iMouth), mat: K.imp, h: 0.0122, err: 0.0012 },
    { f: mirrorX(at(0.14, 0.655, 0.0, rotZ(deg(-68), rotY(deg(-24), inflate(petal(0.052, 0.2), 0.022, 0.035))))), mat: K.imp, h: 0.0105, err: 0.0012 },
    { f: grow(iMouth, -0.004), mat: K.ink, h: 0.0095 },
    { f: union(mirrorX(at(0.062, 0.578, 0.168, cone(-0.022, 0.0125, 0.03, 0.002))), mirrorX(at(0.026, 0.574, 0.183, rotX(PI, cone(-0.012, 0.0105, 0.02, 0.002)))), mirrorX(tube([[0.075, 0.745, 0.03, 0.034], [0.105, 0.81, 0.025, 0.025], [0.1, 0.875, 0.05, 0.003]], 5))), mat: K.bone, h: 0.0072 },
    { f: mirrorX(at(0.066, 0.665, 0.147, rotZ(deg(16), ellipsoid(0.031, 0.027, 0.017)))), mat: K.ember, h: 0.0068 },
    { f: union(mirrorX(at(0.062, 0.662, 0.162, sphere(0.0095))), mirrorX(capsule(0.022, 0.688, 0.162, 0.108, 0.722, 0.118, 0.0125))), mat: K.ink, h: 0.0062 },
    { f: tube([[0, 0.77, 0.0, 0.03], [0.005, 0.84, -0.02, 0.028], [-0.01, 0.89, -0.05, 0.003]], 4), mat: K.ink, h: 0.0098 },
    { f: gown([[0, 0.24], [0.155, 0.24], [0.165, 0.255], [0.148, 0.33], [0.135, 0.37], [0, 0.37]], { folds: 7, depth: 0.03, top: 0.34, flat: 0.92 }), mat: K.black, h: 0.0118 },
    { f: union(at(0, 0.352, 0, stretch(1, 1.2, 0.94, torus(0.141, 0.016))), tube([[-0.1, 0.495, 0.055, 0.02], [0, 0.44, 0.125, 0.021], [0.1, 0.37, 0.1, 0.02]], 5)), mat: K.red, h: 0.0105 },
    { f: at(0, 0.352, 0.137, sphere(0.027)), mat: K.bone, h: 0.0085 },
    { f: limb([[-0.115, 0.465, 0, 0.042], [-0.215, 0.41, 0.03, 0.036], [-0.2, 0.33, 0.12, 0.034]]), mat: K.imp, h: 0.0112 },
    { f: at(-0.198, 0.318, 0.145, sphere(0.041)), mat: K.imp, h: 0.0105 },
  ] },
  arm: { pivot: [0.115, 0.465, 0], parts: [
    { f: union(limb([[0.115, 0.465, 0, 0.042], [0.205, 0.425, 0.05, 0.037], [0.235, 0.46, 0.14, 0.034]]), at(0.238, 0.468, 0.16, sphere(0.042))), mat: K.imp, h: 0.0105 },
    { f: displace(roundCone(0.24, 0.38, 0.165, 0.262, 0.86, 0.12, 0.022, 0.064), (x, y, z) => 0.0045 * sin(y * 46 + sin(atan2(z - 0.14, x - 0.25) * 3) * 1.4), 0.9), mat: K.wood, h: 0.0105, err: 0.0012 },
    { f: union(...[[0.32, 0.86, 0.13], [0.205, 0.87, 0.1], [0.265, 0.84, 0.185], [0.26, 0.92, 0.09], [0.3, 0.77, 0.085], [0.21, 0.78, 0.165], [0.31, 0.79, 0.17], [0.255, 0.79, 0.06]].map(([x, y, z]) => at(x, y, z, sphere(0.0185)))), mat: K.iron, h: 0.0082 },
  ] },
} };

// ---- Đầu trâu dùng chung cho Thanh Ngưu và Ngưu Ma Vương ----
function ox(y, z, s) {
  const t = (f) => at(0, y, z, stretch(s, s, s, f));
  const head = blend(0.045, ellipsoid(0.132, 0.125, 0.125), mirrorX(at(0.075, 0.06, 0.055, ellipsoid(0.055, 0.035, 0.05))), stretch(1.12, 1, 1, roundCone(0, -0.01, 0.06, 0, -0.095, 0.2, 0.096, 0.07)), at(0, -0.135, 0.13, ellipsoid(0.075, 0.045, 0.085)));
  const holes = union(mirrorX(at(0.042, -0.08, 0.262, rotY(deg(24), ellipsoid(0.021, 0.026, 0.026)))), mirrorX(tube([[0, -0.142, 0.268, 0.007], [0.05, -0.138, 0.235, 0.008], [0.09, -0.112, 0.17, 0.006]], 4)));
  return {
    skin: t(union(ssub(0.012, head, holes), mirrorX(at(0.125, 0.035, -0.005, rotZ(deg(-88), rotY(deg(-25), inflate(petal(0.045, 0.16), 0.022, 0.035))))))),
    ring: t(at(0, -0.128, 0.272, rotX(deg(74), torus(0.036, 0.0095)))),
    eyes: t(mirrorX(at(0.079, 0.032, 0.112, rotZ(deg(20), ellipsoid(0.024, 0.0155, 0.015))))),
    lines: t(union(mirrorX(at(0.077, 0.03, 0.124, sphere(0.0075))), mirrorX(capsule(0.028, 0.045, 0.128, 0.115, 0.082, 0.088, 0.0135)))),
  };
}

// ---- Xe: Thanh Ngưu tinh, một sừng, vòng thép thu bảo vật ----
const gx = ox(0.985, 0.04, 1);
const gBody = blend(0.06, at(0, 0.74, 0, ellipsoid(0.222, 0.125, 0.145)), at(0, 0.61, 0.02, ellipsoid(0.19, 0.16, 0.155)), at(0, 0.47, 0, ellipsoid(0.165, 0.1, 0.135)));
const rook_b = { nodes: {
  body: { parts: [
    ...fort(K.base, K.gold, K.ember),
    { f: mirrorX(roundCone(0.095, 0.44, 0, 0.125, 0.24, 0.01, 0.092, 0.064)), mat: K.teal, h: 0.0135 },
    { f: mirrorX(ssub(0.01, at(0.128, 0.205, 0.025, cone(-0.04, 0.08, 0.045, 0.062, 0.014)), at(0.128, 0.19, 0.11, box(0.008, 0.06, 0.05)))), mat: K.ink, h: 0.0115 },
    { f: gBody, mat: K.teal, h: 0.0145 },
    { f: wrap(gBody, (x, y, z) => max(abs(y - 0.655) - 0.105, abs(x) - 0.17), -0.01, 0.02), mat: K.armor, h: 0.0125, err: 0.0013 },
    { f: gown([[0, 0.3], [0.225, 0.3], [0.232, 0.315], [0.205, 0.42], [0.18, 0.5], [0, 0.5]], { folds: 9, depth: 0.03, top: 0.46, flat: 0.9 }), mat: K.robe, h: 0.0125, err: 0.0013 },
    { f: union(at(0, 0.5, 0, stretch(1, 1.2, 0.88, torus(0.183, 0.023))), at(0, 0.505, 0.158, rotX(PI / 2, cyl(0.045, 0.014, 0.006))), mirrorX(at(0.215, 0.8, 0, rotZ(deg(-28), ellipsoid(0.092, 0.05, 0.1))))), mat: K.gold, h: 0.0108 },
    { f: gx.skin, mat: K.teal, h: 0.0122, err: 0.0012 }, { f: gx.ring, mat: K.gold, h: 0.0075 }, { f: gx.eyes, mat: K.ember, h: 0.0062 }, { f: gx.lines, mat: K.ink, h: 0.0062 },
    { f: displace(tube([[0, 1.075, 0.075, 0.056], [0, 1.19, 0.095, 0.048], [0, 1.31, 0.075, 0.036], [0, 1.42, 0.085, 0.022], [0, 1.5, 0.14, 0.003]], 6), (x, y) => 0.003 * sin(y * 150) * smoothstep(1.36, 1.15, y), 0.9), mat: K.bone, h: 0.0098, err: 0.0011 },
    { f: union(at(0, 1.09, 0.06, torus(0.055, 0.0125)), at(0, 0, 0, sphere(0.0001))), mat: K.gold, h: 0.0085 },
    { f: union(tube([[0, 1.09, -0.05, 0.05], [0, 1.03, -0.13, 0.062], [0, 0.9, -0.17, 0.055], [0, 0.78, -0.185, 0.01]], 5)), mat: K.ink, h: 0.0118 },
    { f: limb([[-0.2, 0.77, 0, 0.072], [-0.32, 0.65, 0.03, 0.064], [-0.23, 0.53, 0.12, 0.055]]), mat: K.teal, h: 0.0125 },
    { f: union(at(-0.2, 0.515, 0.145, sphere(0.052))), mat: K.teal, h: 0.0112 },
    { f: at(-0.262, 0.572, 0.086, rotZ(deg(38), rotX(deg(-32), cyl(0.066, 0.034, 0.01)))), mat: K.gold, h: 0.0102 },
  ] },
  arm: { pivot: [0.2, 0.77, 0], parts: [
    { f: limb([[0.2, 0.77, 0, 0.072], [0.32, 0.79, 0.06, 0.063], [0.315, 0.93, 0.15, 0.052]]), mat: K.teal, h: 0.0122 },
    { f: at(0.313, 0.96, 0.17, sphere(0.05)), mat: K.teal, h: 0.0108 },
    { f: at(0.318, 0.875, 0.118, rotX(deg(32), cyl(0.066, 0.03, 0.01))), mat: K.gold, h: 0.0102 },
    { f: at(0.31, 1.125, 0.185, rotX(PI / 2, torus(0.15, 0.0235))), mat: K.steel, h: 0.0088, err: 0.0009 },
    { f: at(0.31, 1.125, 0.185, rotX(PI / 2, polar(8, at(0.15, 0, 0, rotX(PI / 2, rotZ(0, torus(0.0225, 0.0075))))))), mat: K.gold, h: 0.0072 },
  ] },
} };

// ---- Mã: Hồng Hài Nhi đứng trên xe lửa, thương nhọn ----
const hF = face(0.14, 0.955, 0.0, { brow: 0.2, eye: 1.15, mouth: 0.07, wide: 1.0 });
const wheel = rotZ(PI / 2, union(torus(0.128, 0.021), cyl(0.036, 0.034, 0.01), polar(8, capsule(0.03, 0, 0, 0.125, 0, 0, 0.0095))));
const tongues = (n, R, h, r) => union(...Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + 0.2; return rotX(a, at(0, R, 0, rotX(deg(-46), rotY(PI / 2, flame(h * (0.8 + 0.4 * abs(sin(i * 2.7))), r, 0.4))))); }));
const knight_b = { nodes: {
  body: { parts: [
    ...rockBase(0.355),
    { f: mirrorX(at(0.225, 0.315, 0.0, wheel)), mat: K.gold, h: 0.0095, err: 0.0011 },
    { f: mirrorX(at(0.225, 0.315, 0.0, tongues(9, 0.128, 0.115, 0.03))), mat: K.ember, h: 0.0105, err: 0.0015 },
    { f: union(at(0, 0.33, 0, box(0.165, 0.028, 0.18, 0.014)), at(0, 0.42, 0.165, box(0.14, 0.075, 0.014, 0.01)), at(0, 0.315, 0, rotZ(PI / 2, cyl(0.018, 0.24)))), mat: K.robe, h: 0.0115 },
    { f: union(at(0, 0.498, 0.165, rotZ(PI / 2, cyl(0.018, 0.148, 0.008))), at(0, 0.425, 0.182, rotX(PI / 2, torus(0.038, 0.0105))), mirrorX(at(0.14, 0.42, 0.168, cyl(0.016, 0.078, 0.004)))), mat: K.gold, h: 0.0088 },
    { f: union(...[-0.09, -0.03, 0.04, 0.1].map((x, i) => at(x, 0.3, -0.19, rotX(deg(-40), flame(0.24 + 0.05 * sin(i * 2), 0.042, 0.5))))), mat: K.ember, h: 0.011, err: 0.0015 },
    { f: union(mirrorX(limb([[0.05, 0.53, 0, 0.056], [0.07, 0.45, 0.02, 0.048], [0.065, 0.385, 0, 0.038]])), mirrorX(at(0.067, 0.372, 0.03, ellipsoid(0.038, 0.022, 0.062))), at(0, 0.7, 0, blend(0.04, ellipsoid(0.105, 0.075, 0.08), at(0, -0.08, 0.01, ellipsoid(0.1, 0.085, 0.085))))), mat: K.skin, h: 0.0118 },
    { f: gown([[0, 0.46], [0.15, 0.46], [0.156, 0.475], [0.128, 0.55], [0.102, 0.61], [0, 0.61]], { folds: 7, depth: 0.026, top: 0.58, flat: 0.92 }), mat: K.robe, h: 0.0115 },
    { f: inter(grow(at(0, 0.7, 0, blend(0.04, ellipsoid(0.105, 0.075, 0.08), at(0, -0.08, 0.01, ellipsoid(0.1, 0.085, 0.085)))), 0.012), (x, y, z) => max(-z, abs(x) - 0.03 - max(0, 0.77 - y) * 0.62, y - 0.768)), mat: K.red, h: 0.0098 },
    { f: union(at(0, 0.6, 0, stretch(1, 1.2, 0.9, torus(0.106, 0.0155))), at(0, 0.8, 0.012, rotX(deg(14), torus(0.083, 0.0145))), at(0, 0.665, 0.108, rotX(deg(86), torus(0.024, 0.0068)))), mat: K.gold, h: 0.0082 },
    { f: tube([[-0.1, 0.61, -0.05, 0.02], [-0.2, 0.68, -0.14, 0.03], [-0.29, 0.86, -0.2, 0.032], [-0.22, 1.02, -0.27, 0.028], [-0.27, 1.14, -0.33, 0.005]], 6), mat: K.red, h: 0.011 },
    { f: hF.skin, mat: K.skin, h: 0.0122 }, { f: hF.lines, mat: K.ink, h: 0.0062 },
    { f: union(ssub(0.018, at(0, 0.99, -0.022, ellipsoid(0.15, 0.137, 0.142)), at(0, 0.92, 0.12, ellipsoid(0.125, 0.12, 0.12))), mirrorX(at(0.115, 1.115, -0.02, sphere(0.058))), mirrorX(tube([[0.125, 1.02, 0.045, 0.022], [0.142, 0.965, 0.04, 0.003]], 4)), at(0, 1.075, 0.105, ellipsoid(0.042, 0.04, 0.03))), mat: K.ink, h: 0.0115 },
    { f: mirrorX(at(0.095, 1.07, -0.018, rotZ(deg(-36), torus(0.044, 0.0135)))), mat: K.red, h: 0.0085 },
    { f: at(0, 1.005, 0.136, rotX(deg(-8), stretch(1, 1, 0.6, flame(0.06, 0.019, 0.1)))), mat: K.ember, h: 0.0062 },
    { f: limb([[-0.1, 0.735, 0, 0.04], [-0.205, 0.67, 0.02, 0.035], [-0.165, 0.6, 0.11, 0.03]]), mat: K.skin, h: 0.0105 },
    { f: at(-0.158, 0.592, 0.128, sphere(0.034)), mat: K.skin, h: 0.0095 },
    { f: at(-0.18, 0.628, 0.075, rotX(deg(58), rotZ(deg(-28), torus(0.036, 0.0105)))), mat: K.gold, h: 0.0075 },
  ] },
  arm: { pivot: [0.1, 0.735, 0], parts: [
    { f: union(limb([[0.1, 0.735, 0, 0.04], [0.205, 0.69, 0.03, 0.035], [0.225, 0.72, 0.12, 0.03]]), at(0.228, 0.728, 0.145, sphere(0.034))), mat: K.skin, h: 0.0102 },
    { f: at(0.22, 0.712, 0.09, rotX(deg(76), torus(0.036, 0.0105))), mat: K.gold, h: 0.0075 },
    { f: capsule(0.232, 0.37, 0.15, 0.232, 1.24, 0.15, 0.0125), mat: K.red, h: 0.009, err: 0.001 },
    { f: union(at(0.232, 1.32, 0.15, extrude(spline([[0, 0.14], [0.026, 0.05], [0.042, 0], [0.018, -0.045], [0.01, -0.085], [-0.01, -0.085], [-0.018, -0.045], [-0.042, 0], [-0.026, 0.05]], 4, true), 0.0095, 0.003))), mat: K.steel, h: 0.0065, err: 0.0008, box: [0.12, 1.18, 0.1, 0.34, 1.52, 0.2] },
    { f: at(0.232, 1.215, 0.15, union(...[0, 1, 2, 3, 4].map((i) => rotY(i * 1.257, at(0.018, 0, 0, rotZ(deg(-38), flame(0.13, 0.021, 0.4))))))), mat: K.ember, h: 0.0085, err: 0.0013 },
  ] },
} };

// ---- Tượng: Thiết Phiến Công chúa, quạt ba tiêu ----
const cF = face(0.12, 1.045, 0.0, { brow: 0.045, eye: 0.98, mouth: 0.045, wide: 0.92 });
const cGown = gown([[0, 0.17], [0.285, 0.17], [0.296, 0.19], [0.24, 0.33], [0.18, 0.48], [0.127, 0.63], [0.112, 0.7], [0.132, 0.8], [0.125, 0.87], [0.055, 0.935], [0, 0.95]], { folds: 13, depth: 0.026, top: 0.68, flat: 0.9 });
const cCoat = inter(gown([[0, 0.23], [0.285, 0.23], [0.29, 0.245], [0.24, 0.36], [0.192, 0.49], [0.146, 0.63], [0.13, 0.7], [0.15, 0.8], [0.142, 0.875], [0.08, 0.93], [0, 0.93]], { folds: 8, depth: 0.022, top: 0.68, flat: 0.9, phase: 1 }), (x, y, z) => (z > 0 ? 0.045 + max(0, 0.66 - y) * 0.3 - abs(x) : -1));
const leafFan = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * PI * 2; const k = i % 2 && abs(cos(t)) < 0.93 ? 0.93 : 1; return [sin(t) * 0.185 * k * (1 - 0.18 * cos(t) - 0.12 * cos(2 * t)), cos(t) * 0.29 * k]; });
const fanAt = (f) => at(0.265, 1.115, 0.15, rotZ(deg(-13), rotY(deg(10), f)));
const bishop_b = { nodes: {
  body: { parts: [
    ...rockBase(0.36),
    { f: cGown, mat: K.robe, h: 0.0142, err: 0.0014 }, { f: cCoat, mat: K.black, h: 0.0132, err: 0.0013 },
    { f: union(at(0, 0.69, 0, stretch(1, 1.3, 0.9, torus(0.132, 0.0165))), at(0, 0.69, 0.124, ellipsoid(0.03, 0.036, 0.014)), at(0, 0.9, 0.0, stretch(1, 0.7, 0.92, torus(0.092, 0.019)))), mat: K.gold, h: 0.0092 },
    { f: tube([[0, 0.665, 0.138, 0.015], [0.01, 0.53, 0.175, 0.02], [-0.005, 0.37, 0.235, 0.023], [0.005, 0.27, 0.285, 0.006]], 5), mat: K.red, h: 0.0102 },
    { f: cF.skin, mat: K.skin, h: 0.0112 }, { f: cF.lines, mat: K.ink, h: 0.0058 },
    { f: union(at(0, 1.004, 0.1165, ellipsoid(0.017, 0.0075, 0.006)), at(0, 1.1, 0.108, sphere(0.0085))), mat: K.red, h: 0.0048 },
    { f: blend(0.02, ssub(0.02, at(0, 1.08, -0.03, ellipsoid(0.134, 0.125, 0.122)), at(0, 1.01, 0.11, ellipsoid(0.103, 0.1, 0.095))), at(0, 0.98, -0.105, ellipsoid(0.075, 0.1, 0.045)), at(0, 1.2, -0.04, ellipsoid(0.062, 0.05, 0.055)), mirrorX(at(0.062, 1.255, -0.045, rotZ(deg(-24), rotX(PI / 2, stretch(0.72, 1, 1, torus(0.062, 0.021))))))), mat: K.ink, h: 0.0112, err: 0.0012 },
    { f: union(at(0, 1.155, 0.03, rotX(deg(-16), torus(0.098, 0.0125))), at(0, 1.195, 0.09, rotX(deg(-18), extrude(petal(0.026, 0.1), 0.008, 0.003))), mirrorX(at(0.05, 1.18, 0.075, rotZ(deg(-28), rotX(deg(-14), extrude(petal(0.02, 0.075), 0.007, 0.003))))), mirrorX(tube([[0.11, 1.155, -0.02, 0.008], [0.165, 1.165, -0.02, 0.0085], [0.185, 1.12, -0.02, 0.006], [0.187, 1.07, -0.02, 0.009]], 4)), mirrorX(at(0.114, 0.985, 0.02, ellipsoid(0.01, 0.024, 0.01)))), mat: K.gold, h: 0.0072, err: 0.0009 },
    { f: limb([[-0.108, 0.84, 0, 0.052], [-0.225, 0.74, 0.03, 0.058], [-0.15, 0.68, 0.125, 0.07]]), mat: K.robe, h: 0.0118 },
    { f: tube([[-0.18, 0.7, 0.085, 0.055], [-0.21, 0.57, 0.07, 0.052], [-0.22, 0.45, 0.05, 0.016]], 5), mat: K.robe, h: 0.0118 },
    { f: at(-0.125, 0.69, 0.17, ellipsoid(0.034, 0.028, 0.034)), mat: K.skin, h: 0.009 },
    { f: mirrorX(tube([[0.12, 0.89, -0.07, 0.016], [0.22, 0.76, -0.13, 0.026], [0.27, 0.55, -0.17, 0.028], [0.32, 0.36, -0.2, 0.006]], 6)), mat: K.red, h: 0.0105 },
  ] },
  arm: { pivot: [0.108, 0.84, 0], parts: [
    { f: limb([[0.108, 0.84, 0, 0.052], [0.21, 0.74, 0.05, 0.056], [0.22, 0.77, 0.115, 0.05]]), mat: K.robe, h: 0.0115 },
    { f: at(0.222, 0.79, 0.148, sphere(0.034)), mat: K.skin, h: 0.009 },
    { f: fanAt(inter(extrude(leafFan, 0.03), (x, y, z) => abs(z - 0.05 * (x * x) * 18 * 0.35 - 0.004 * sin(y * 72 + abs(x) * 60)) - 0.0075)), mat: K.leaf, h: 0.0085, err: 0.001 },
    { f: union(fanAt(union(capsule(0, -0.38, 0, 0, 0.23, 0.0, 0.0125), mirrorX(union(...[-0.17, -0.08, 0.01, 0.1].map((y) => capsule(0, y, 0.004, 0.115 - abs(y) * 0.16, y + 0.075, 0.012, 0.0055)))))), fanAt(at(0, -0.4, 0, sphere(0.021)))), mat: K.gold, h: 0.0072, err: 0.0009 },
    { f: fanAt(tube([[0, -0.4, 0.0, 0.009], [0.012, -0.47, 0.012, 0.02], [0.0, -0.55, 0.01, 0.005]], 4)), mat: K.red, h: 0.008 },
  ] },
} };

// ---- Hậu: Bạch Cốt Tinh, áo lụa, tay xương, vành xương sườn sau lưng ----
const bF = face(0.12, 1.06, 0.0, { brow: 0.16, eye: 1.0, mouth: 0.02, wide: 0.89 });
const bGown = gown([[0, 0.17], [0.31, 0.17], [0.322, 0.19], [0.262, 0.31], [0.19, 0.46], [0.127, 0.62], [0.108, 0.7], [0.128, 0.8], [0.122, 0.875], [0.052, 0.945], [0, 0.96]], { folds: 15, depth: 0.03, top: 0.68, flat: 0.92 });
const bCoat = inter(gown([[0, 0.17], [0.335, 0.17], [0.34, 0.19], [0.282, 0.32], [0.208, 0.47], [0.146, 0.62], [0.126, 0.7], [0.146, 0.8], [0.14, 0.88], [0.09, 0.935], [0, 0.94]], { folds: 9, depth: 0.026, top: 0.7, flat: 0.92, phase: 2 }), (x, y, z) => (z > 0 ? 0.052 + max(0, 0.7 - y) * 0.36 - abs(x) : -1));
const boneHand = (x, y, z, rx, rz, s = 1) => at(x, y, z, rotZ(rz, rotX(rx, stretch(s, s, s, union(ellipsoid(0.026, 0.03, 0.015), capsule(-0.012, -0.03, 0, -0.012, -0.12, 0, 0.0095), capsule(0.012, -0.03, 0, 0.012, -0.12, 0, 0.0095), ...[-0.024, -0.008, 0.008, 0.024].map((d, i) => tube([[d, 0.02, 0, 0.0095], [d * 1.7, 0.062, 0.004, 0.0068], [d * 1.9, 0.07, 0.005, 0.0095], [d * 2.1, 0.108 - abs(i - 1.5) * 0.006, 0.018, 0.0062], [d * 2.15, 0.145 - abs(i - 1.5) * 0.008, 0.042, 0.0015]], 3)), tube([[0.026, -0.006, 0.0, 0.009], [0.058, 0.026, 0.014, 0.007], [0.066, 0.062, 0.03, 0.0015]], 3))))));
const ribs = mirrorX(union(...[0, 1, 2, 3].map((i) => tube([[0.012, 0.9 + i * 0.075, -0.13 - i * 0.012, 0.019], [0.12 + i * 0.012, 0.965 + i * 0.09, -0.19 - i * 0.01, 0.0175], [0.23 - i * 0.012, 1.07 + i * 0.105, -0.15 - i * 0.012, 0.0145], [0.252 - i * 0.03, 1.2 + i * 0.11, -0.075 - i * 0.015, 0.003]], 5))));
const skull = (x, y, z, s) => at(x, y, z, stretch(s, s, s, ssub(0.05, blend(0.2, ellipsoid(0.8, 0.8, 0.85), at(0, -0.62, 0.3, box(0.42, 0.34, 0.4, 0.15))), mirrorX(at(0.33, -0.14, 0.78, sphere(0.25))), at(0, -0.45, 0.85, sphere(0.12)), ...[-0.22, 0, 0.22].map((d) => at(d, -0.88, 0.72, box(0.03, 0.18, 0.1))))));
const queen_b = { nodes: {
  body: { parts: [
    ...rockBase(0.385),
    { f: bGown, mat: K.silk, h: 0.0145, err: 0.0014 }, { f: bCoat, mat: K.robe, h: 0.0135, err: 0.0014 },
    { f: union(at(0, 0.69, 0, stretch(1, 1.4, 0.92, torus(0.13, 0.0165))), tube([[-0.03, 0.66, 0.13, 0.014], [-0.045, 0.5, 0.185, 0.019], [-0.03, 0.34, 0.26, 0.02], [-0.045, 0.24, 0.31, 0.005]], 5)), mat: K.black, h: 0.0102 },
    { f: union(ribs, capsule(0, 0.8, -0.13, 0, 1.17, -0.165, 0.021), ...[0, 1, 2, 3].map((i) => at(0, 0.9 + i * 0.075, -0.135 - i * 0.011, ellipsoid(0.032, 0.02, 0.026)))), mat: K.bone, h: 0.0088, err: 0.0011 },
    { f: union(skull(0, 0.695, 0.142, 0.043), skull(0, 1.262, 0.055, 0.05), ...[[0.23, 0.2, 0.23, 0.055], [-0.27, 0.195, 0.17, 0.05]].map((q) => skull(...q))), mat: K.bone, h: 0.0072, err: 0.0011 },
    { f: bF.skin, mat: K.silk, h: 0.0112 }, { f: union(bF.lines, at(0, 1.016, 0.1155, ellipsoid(0.02, 0.0075, 0.006))), mat: K.ink, h: 0.0056 },
    { f: mirrorX(at(0.0445, 1.0625, 0.1125, sphere(0.0088))), mat: K.ember, h: 0.0045 },
    { f: mirrorX(tube([[0.06, 1.035, 0.106, 0.0062], [0.068, 1.0, 0.1, 0.0052], [0.066, 0.965, 0.095, 0.0015]], 4)), mat: K.red, h: 0.0045 },
    { f: blend(0.02, ssub(0.02, at(0, 1.1, -0.03, ellipsoid(0.136, 0.132, 0.125)), at(0, 1.02, 0.115, ellipsoid(0.098, 0.115, 0.1))), at(0, 1.235, -0.015, ellipsoid(0.07, 0.05, 0.06)), mirrorX(tube([[0.105, 1.08, 0.03, 0.036], [0.14, 0.96, 0.045, 0.031], [0.135, 0.82, 0.085, 0.025], [0.155, 0.68, 0.11, 0.02], [0.15, 0.58, 0.13, 0.003]], 6)), mirrorX(tube([[0.05, 1.1, -0.1, 0.07], [0.09, 0.9, -0.16, 0.062], [0.12, 0.68, -0.21, 0.05], [0.17, 0.48, -0.27, 0.036], [0.2, 0.34, -0.32, 0.004]], 6))), mat: K.ink, h: 0.0115, err: 0.0012 },
    { f: union(at(0, 1.195, 0.0, rotX(deg(-14), torus(0.088, 0.0115))), mirrorX(tube([[0.05, 1.225, 0.02, 0.0085], [0.13, 1.27, 0.03, 0.0085], [0.19, 1.25, 0.03, 0.002]], 4))), mat: K.gold, h: 0.0075 },
    { f: blend(0.02, limb([[-0.105, 0.855, 0, 0.05], [-0.23, 0.76, 0.05, 0.058], [-0.265, 0.69, 0.15, 0.066]]), tube([[-0.255, 0.7, 0.13, 0.055], [-0.29, 0.58, 0.12, 0.058], [-0.31, 0.46, 0.1, 0.014]], 5)), mat: K.robe, h: 0.0118 },
    { f: boneHand(-0.275, 0.7, 0.25, deg(64), deg(12), 1.05), mat: K.bone, h: 0.0062, err: 0.0009 },
  ] },
  arm: { pivot: [0.105, 0.855, 0], parts: [
    { f: blend(0.02, limb([[0.105, 0.855, 0, 0.05], [0.235, 0.84, 0.04, 0.056], [0.275, 0.94, 0.1, 0.06]]), tube([[0.26, 0.9, 0.08, 0.052], [0.295, 0.77, 0.06, 0.06], [0.315, 0.62, 0.04, 0.014]], 5)), mat: K.robe, h: 0.0118 },
    { f: boneHand(0.285, 1.08, 0.14, deg(18), deg(-6), 1.12), mat: K.bone, h: 0.0062, err: 0.0009 },
  ] },
} };

// ---- Vua: Ngưu Ma Vương, sừng lớn, côn sắt, áo choàng ----
const nx = ox(1.165, 0.045, 1.04);
const nBody = blend(0.06, at(0, 0.885, 0, ellipsoid(0.235, 0.125, 0.15)), at(0, 0.745, 0.015, ellipsoid(0.195, 0.165, 0.155)), at(0, 0.6, 0, ellipsoid(0.17, 0.1, 0.14)));
const nSkirt = gown([[0, 0.21], [0.3, 0.21], [0.31, 0.23], [0.262, 0.38], [0.215, 0.52], [0.185, 0.62], [0, 0.62]], { folds: 11, depth: 0.028, top: 0.58, flat: 0.9 });
const nCape = (x, y, z) => { const t = clamp((0.99 - y) / 0.78, 0, 1); const w = mix(0.215, 0.36, t); const zz = -0.13 - 0.2 * t ** 1.2 + 0.055 * (x / w) ** 2 + 0.02 * sin(x * 26 + t * 3) * (0.3 + t); return max(abs(z - zz) * 0.72 - 0.0125, abs(x) - w, y - 0.985 - 0.02 * cos(x * 8), 0.225 + 0.014 * sin(x * 31) - y); };
const nHorn = mirrorX(displace(tube([[0.075, 1.27, 0.01, 0.06], [0.19, 1.31, 0.0, 0.062], [0.32, 1.36, 0.0, 0.052], [0.405, 1.48, 0.015, 0.038], [0.4, 1.61, 0.05, 0.022], [0.35, 1.7, 0.09, 0.003]], 7), (x, y) => 0.003 * sin(hypot(x - 0.1, y - 1.7) * 135) * smoothstep(1.52, 1.4, y), 0.9));
const king_b = { nodes: {
  body: { parts: [
    ...kingBase(rockBase(0.4), 0.4, K.base, K.gold),
    { f: nSkirt, mat: K.robe, h: 0.0142, err: 0.0014 },
    { f: wrap(nSkirt, (x, y, z) => max(abs(y - 0.49) - 0.12, 0.075 - abs(x)), 0.002, 0.022), mat: K.armor, h: 0.0128, err: 0.0014 },
    { f: nBody, mat: K.hide, h: 0.0145 },
    { f: wrap(nBody, (x, y, z) => max(abs(y - 0.8) - 0.125, abs(x) - 0.185), -0.01, 0.021), mat: K.armor, h: 0.0125, err: 0.0013 },
    { f: union(at(0, 0.62, 0, stretch(1, 1.3, 0.88, torus(0.197, 0.024))), mirrorX(at(0.23, 0.955, 0, rotZ(deg(-26), ellipsoid(0.1, 0.055, 0.112)))), mirrorX(at(0.075, 0.83, 0.142, rotX(deg(82), torus(0.05, 0.0115)))), at(0, 0.62, 0.178, rotX(PI / 2, cyl(0.055, 0.016, 0.007)))), mat: K.gold, h: 0.0112 },
    { f: mirrorX(union(...[[0.2, 1.0, 0.04, -12], [0.27, 0.985, 0.0, -36], [0.235, 0.995, -0.06, -24]].map(([x, y, z, a]) => at(x, y, z, rotZ(deg(a), cone(0, 0.022, 0.075, 0.002)))))), mat: K.bone, h: 0.0085 },
    { f: at(0, 0.62, 0.195, sphere(0.028)), mat: K.ember, h: 0.0082 },
    { f: nCape, mat: K.red, h: 0.0132, err: 0.0014, box: [-0.5, 0.18, -0.5, 0.5, 1.05, 0.1] },
    { f: nx.skin, mat: K.hide, h: 0.0125, err: 0.0012 }, { f: nx.ring, mat: K.gold, h: 0.0075 }, { f: nx.eyes, mat: K.ember, h: 0.0062 }, { f: nx.lines, mat: K.ink, h: 0.0062 },
    { f: nHorn, mat: K.bone, h: 0.0102, err: 0.0011 },
    { f: mirrorX(union(at(0.105, 1.28, 0.008, rotZ(deg(70), torus(0.062, 0.0145))), at(0.402, 1.555, 0.033, rotX(deg(14), torus(0.032, 0.0105))))), mat: K.gold, h: 0.0088 },
    { f: blend(0.02, tube([[0, 1.275, 0.07, 0.046], [0, 1.31, 0.0, 0.06], [0, 1.25, -0.1, 0.078], [0, 1.1, -0.17, 0.08], [0, 0.95, -0.2, 0.05]], 5), tube([[0.02, 1.29, 0.09, 0.03], [-0.01, 1.245, 0.145, 0.022], [0.012, 1.2, 0.16, 0.003]], 4), tube([[0, 1.02, 0.165, 0.034], [0, 0.965, 0.19, 0.03], [0, 0.89, 0.195, 0.004]], 4)), mat: K.ink, h: 0.0115 },
    { f: limb([[-0.215, 0.915, 0, 0.074], [-0.335, 0.785, 0.03, 0.068], [-0.245, 0.67, 0.135, 0.058]]), mat: K.hide, h: 0.0125 },
    { f: at(-0.215, 0.652, 0.16, sphere(0.055)), mat: K.hide, h: 0.0112 },
    { f: at(-0.278, 0.712, 0.095, rotZ(deg(38), rotX(deg(-34), cyl(0.071, 0.042, 0.012)))), mat: K.gold, h: 0.0102 },
  ] },
  arm: { pivot: [0.215, 0.915, 0], parts: [
    { f: limb([[0.215, 0.915, 0, 0.074], [0.33, 0.82, 0.05, 0.067], [0.33, 0.8, 0.155, 0.056]]), mat: K.hide, h: 0.0122 },
    { f: at(0.33, 0.805, 0.195, sphere(0.055)), mat: K.hide, h: 0.0108 },
    { f: at(0.331, 0.806, 0.115, rotX(deg(82), cyl(0.07, 0.036, 0.012))), mat: K.gold, h: 0.0102 },
    { f: capsule(0.335, 0.25, 0.2, 0.335, 1.3, 0.2, 0.0275), mat: K.iron, h: 0.0115, err: 0.0011 },
    { f: union(...[0.3, 1.25].map((y) => at(0.335, y, 0.2, cyl(0.039, 0.055, 0.01))), at(0.335, 1.32, 0.2, sphere(0.034)), ...[0.42, 0.62, 1.0, 1.12].map((y) => at(0.335, y, 0.2, torus(0.0285, 0.0075)))), mat: K.gold, h: 0.0092, err: 0.001 },
  ] },
} };

export const models = { pawn, rook, knight, bishop, queen, king, pawn_b, rook_b, knight_b, bishop_b, queen_b, king_b };
