// Đạo cụ điêu khắc cho chiêu kết liễu: đầu rồng vàng (hàm dưới tách riêng để há miệng).
import { ellipsoid, sphere, roundCone, union, blend, ssub, at, rotX, mirrorX, tube, displace, box, deg, stretch } from './common.mjs';

export const materials = { scale: 0, gold: 1, mane: 2, eye: 3, tooth: 4, mouth: 5, tongue: 6 };
const M = materials;
const { sin, cos, atan2, abs, max } = Math;

const skull = at(0, 0.06, 0.0, ellipsoid(0.2, 0.185, 0.27));
const snout = stretch(1.12, 0.92, 1, roundCone(0, 0.02, 0.14, 0, 0.0, 0.55, 0.16, 0.112));
const nose = at(0, 0.055, 0.6, ellipsoid(0.128, 0.078, 0.095));
const bridge = tube([[0, 0.2, 0.12, 0.05], [0, 0.155, 0.3, 0.042], [0, 0.125, 0.46, 0.04], [0, 0.13, 0.58, 0.045]], 5, 0.02);
const lip = mirrorX(tube([[0.05, -0.045, 0.69, 0.03], [0.115, -0.035, 0.6, 0.034], [0.135, -0.055, 0.46, 0.03], [0.165, -0.03, 0.32, 0.032], [0.175, -0.065, 0.16, 0.034], [0.19, -0.01, 0.02, 0.03], [0.21, 0.05, -0.1, 0.012]], 5, 0.01));
const nostril = mirrorX(at(0.06, 0.085, 0.665, rotX(0.5, ellipsoid(0.026, 0.02, 0.032))));
const nostrilCurl = mirrorX(tube([[0.03, 0.12, 0.64, 0.02], [0.075, 0.14, 0.62, 0.026], [0.112, 0.105, 0.61, 0.024], [0.105, 0.065, 0.645, 0.018]], 4, 0.01));
const socket = mirrorX(at(0.15, 0.125, 0.205, ellipsoid(0.05, 0.05, 0.062)));
const roof = at(0, -0.17, 0.42, box(0.105, 0.1, 0.34, 0.05));
const neck = at(0, 0.02, -0.24, ellipsoid(0.175, 0.17, 0.2));
let head = blend(0.06, skull, snout, nose, neck);
head = blend(0.025, head, bridge, lip, nostrilCurl);
head = ssub(0.02, head, nostril, socket);
head = ssub(0.03, head, roof);
// Vảy nhỏ sau trán.
const scaled = displace(head, (x, y, z) => (z < 0.1 ? 0.006 * abs(sin(atan2(x, y) * 9 + (Math.floor(z * 16) % 2) * 1.57)) * abs(sin(z * 50)) * Math.min(1, (0.1 - z) * 8) : 0), 0.8);

const eye = mirrorX(at(0.142, 0.122, 0.21, sphere(0.043)));
const brow = mirrorX(tube([[0.05, 0.17, 0.3, 0.02], [0.115, 0.205, 0.25, 0.036], [0.185, 0.215, 0.15, 0.036], [0.235, 0.25, 0.02, 0.026], [0.27, 0.33, -0.1, 0.006]], 6, 0.01));
const antler = mirrorX(union(
  tube([[0.085, 0.2, -0.02, 0.042], [0.13, 0.36, -0.14, 0.037], [0.2, 0.5, -0.3, 0.031], [0.2, 0.66, -0.47, 0.022], [0.15, 0.78, -0.6, 0.005]], 6),
  tube([[0.145, 0.39, -0.17, 0.028], [0.235, 0.47, -0.15, 0.022], [0.28, 0.6, -0.12, 0.005]], 5),
  tube([[0.2, 0.55, -0.35, 0.024], [0.29, 0.62, -0.42, 0.018], [0.33, 0.73, -0.46, 0.004]], 5)));
const whisker = mirrorX(tube([[0.09, 0.02, 0.63, 0.02], [0.2, 0.03, 0.68, 0.017], [0.32, 0.1, 0.6, 0.014], [0.42, 0.21, 0.42, 0.012], [0.5, 0.18, 0.2, 0.01], [0.6, 0.23, -0.02, 0.008], [0.7, 0.34, -0.2, 0.003]], 6));
// Bờm lửa: các lọn xoáy tỏa từ má và gáy về sau.
const locks = [];
for (let i = 0; i < 9; i++) {
  const a = deg(-118 + i * 29.5); const s = sin(a); const c = cos(a); const L = 0.34 + 0.12 * abs(Math.sin(i * 2.3));
  locks.push(tube([[s * 0.17, 0.05 + c * 0.16, -0.14, 0.055], [s * 0.27, 0.05 + c * 0.26, -0.26, 0.062], [s * (0.31 + L * 0.2), 0.05 + c * (0.3 + L * 0.2), -0.26 - L * 0.55, 0.042], [s * (0.27 + L * 0.35), 0.07 + c * (0.26 + L * 0.35), -0.28 - L, 0.006]], 5));
}
for (const s of [0, 1, 2]) locks.push(mirrorX(tube([[0.17, -0.02 - s * 0.05, 0.08 - s * 0.05, 0.034], [0.25, -0.06 - s * 0.06, -0.02 - s * 0.06, 0.036], [0.33, -0.03 - s * 0.07, -0.16 - s * 0.07, 0.022], [0.37, 0.05 - s * 0.06, -0.26 - s * 0.07, 0.004]], 5)));
const mane = union(...locks);
const fang = (x, z, l, r = 0.02) => tube([[x, -0.055, z, r], [x * 1.02, -0.055 - l * 0.6, z + 0.012, r * 0.72], [x * 0.96, -0.055 - l, z - 0.004, 0.003]], 4);
const teeth = mirrorX(union(fang(0.085, 0.62, 0.13, 0.024), fang(0.035, 0.665, 0.06, 0.016), fang(0.11, 0.52, 0.055, 0.015), fang(0.118, 0.44, 0.05, 0.015), fang(0.13, 0.35, 0.05, 0.015), fang(0.14, 0.26, 0.045, 0.014)));
const palate = at(0, -0.045, 0.36, ellipsoid(0.1, 0.02, 0.28));

// Hàm dưới (tọa độ tính từ khớp hàm).
const J = [0, -0.07, 0.08];
const jawBone = blend(0.05, stretch(1.1, 0.8, 1, roundCone(0, -0.07, 0.0, 0, -0.085, 0.45, 0.12, 0.078)), at(0, -0.05, 0.48, ellipsoid(0.085, 0.045, 0.06)));
const jaw = ssub(0.02, jawBone, at(0, 0.02, 0.26, box(0.075, 0.055, 0.3, 0.04)));
const jawTeeth = mirrorX(union(...[[0.068, 0.5, 0.1, 0.019], [0.028, 0.525, 0.05, 0.014], [0.092, 0.4, 0.045, 0.014], [0.1, 0.31, 0.045, 0.014], [0.108, 0.22, 0.04, 0.013]].map(([x, z, l, r]) => tube([[x, -0.055, z, r], [x * 1.04, -0.055 + l * 0.6, z + 0.01, r * 0.7], [x, -0.055 + l, z, 0.003]], 4))));
const tongue = tube([[0, -0.045, 0.05, 0.05], [0, -0.03, 0.22, 0.046], [0, 0.0, 0.4, 0.036], [0, 0.0, 0.52, 0.02], [0, -0.03, 0.6, 0.004]], 5);
const beard = [];
for (const [x, z, l] of [[0, 0.44, 0.3], [0.045, 0.36, 0.26], [-0.045, 0.36, 0.26], [0.075, 0.22, 0.24], [-0.075, 0.22, 0.24], [0, 0.26, 0.3]]) beard.push(tube([[x, -0.13, z, 0.034], [x * 1.4, -0.13 - l * 0.4, z - 0.03, 0.036], [x * 1.7, -0.13 - l * 0.8, z - 0.12, 0.02], [x * 1.4, -0.13 - l, z - 0.2, 0.003]], 5));

export const models = {
  dragon: { ground: false, reach: 0.3, nodes: {
    body: { parts: [{ f: scaled, mat: M.scale, h: 0.014 }, { f: brow, mat: M.gold, h: 0.014 }, { f: antler, mat: M.gold, h: 0.014 }, { f: whisker, mat: M.gold, h: 0.011 }, { f: mane, mat: M.mane, h: 0.015 }, { f: eye, mat: M.eye, h: 0.014 }, { f: teeth, mat: M.tooth, h: 0.01 }, { f: palate, mat: M.mouth, h: 0.02 }] },
    arm: { pivot: J, parts: [[jaw, M.scale, 0.014], [jawTeeth, M.tooth, 0.01], [tongue, M.tongue, 0.014], [union(...beard), M.mane, 0.014]].map(([f, mat, h]) => ({ f: at(...J, f), mat, h })) },
  } },
};
