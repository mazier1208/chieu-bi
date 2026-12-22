// Các khối dùng lại giữa nhiều bộ quân: đầu ngựa, đường ống mềm, đế cờ.
import { sphere, ellipsoid, capsule, roundCone, union, blend, sub, ssub, at, rotX, rotZ, stretch, mirrorX, revolve, deg, clamp, mix } from '../sdf.mjs';
import { Pen } from '../model.mjs';

const { sin, cos, abs, max, min, sqrt, hypot, PI } = Math;

// Ống mềm đi qua các điểm [x, y, z, bán kính], nội suy mượt.
export function tube(pts, sub = 5, k = 0) {
  const out = [];
  const n = pts.length;
  const p = (i) => pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < sub; s++) {
    const t = s / sub;
    const t2 = t * t;
    const t3 = t2 * t;
    out.push([0, 1, 2, 3].map((c) => 0.5 * (2 * p(i)[c] + (p(i + 1)[c] - p(i - 1)[c]) * t + (2 * p(i - 1)[c] - 5 * p(i)[c] + 4 * p(i + 1)[c] - p(i + 2)[c]) * t2 + (3 * p(i)[c] - p(i - 1)[c] - 3 * p(i + 1)[c] + p(i + 2)[c]) * t3)));
  }
  out.push(pts[n - 1]);
  const segs = [];
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i];
    const b = out[i + 1];
    segs.push(roundCone(a[0], a[1], a[2], b[0], b[1], b[2], max(a[3], 0.002), max(b[3], 0.002)));
  }
  return k ? blend(k, ...segs) : union(...segs);
}

// Đầu ngựa nhìn về +z. Trả về các phần riêng để tô vật liệu khác nhau.
export function horse({ mane = 'carved', neck = 1, open = 0 } = {}) {
  const neckShape = stretch(0.8, 1, 1, tube([[0, 0.2, 0.0, 0.3], [0, 0.46, -0.07, 0.25 * neck], [0, 0.74, -0.1, 0.195 * neck], [0, 0.98, -0.05, 0.155], [0, 1.08, 0.05, 0.13]], 6));
  const chest = at(0, 0.4, 0.11, ellipsoid(0.185, 0.24, 0.17));
  const skull = at(0, 1.035, 0.1, ellipsoid(0.112, 0.125, 0.15));
  const nose = stretch(0.86, 1, 1, roundCone(0, 1.03, 0.16, 0, 0.8, 0.43, 0.118, 0.07));
  const cheek = mirrorX(at(0.035, 0.915, 0.13, ellipsoid(0.078, 0.128, 0.125)));
  const muzzle = at(0, 0.785, 0.445, ellipsoid(0.074, 0.07, 0.078));
  const jaw = stretch(0.8, 1, 1, roundCone(0, 0.85, 0.17, 0, 0.715 - open * 0.05, 0.395 - open * 0.02, 0.075, 0.045));
  const brow = mirrorX(roundCone(0.075, 1.075, 0.16, 0.088, 1.035, 0.25, 0.034, 0.02));
  const noseRidge = roundCone(0, 1.07, 0.21, 0, 0.87, 0.44, 0.035, 0.03);
  let head = blend(0.06, skull, nose, cheek, muzzle);
  head = blend(0.03, head, jaw, brow, noseRidge);
  const nostril = mirrorX(at(0.05, 0.805, 0.497, rotX(0.5, ellipsoid(0.02, 0.026, 0.02))));
  const nostrilRim = mirrorX(at(0.047, 0.805, 0.485, ellipsoid(0.03, 0.036, 0.03)));
  const mouth = mirrorX(capsule(0.02, 0.735, 0.51, 0.085, 0.79, 0.33, 0.0085 + open * 0.012));
  const socket = mirrorX(at(0.112, 1.012, 0.222, ellipsoid(0.03, 0.036, 0.046)));
  const jawLine = mirrorX(tube([[0.125, 0.99, 0.06, 0.008], [0.128, 0.87, 0.05, 0.01], [0.11, 0.79, 0.13, 0.008], [0.09, 0.775, 0.22, 0.004]], 4));
  head = ssub(0.02, blend(0.02, head, nostrilRim), nostril, mouth, socket, jawLine);
  const ear = mirrorX(at(0.062, 1.12, 0.045, rotZ(deg(-13), rotX(deg(-8), ssub(0.015,
    stretch(1, 1, 0.75, tube([[0, 0, 0, 0.04], [0.004, 0.08, 0, 0.05], [0, 0.16, 0.004, 0.03], [-0.006, 0.225, 0.01, 0.006]], 4)),
    stretch(0.8, 1, 1, tube([[0, 0.03, 0.052, 0.02], [0.002, 0.09, 0.05, 0.028], [0, 0.16, 0.034, 0.012]], 4)))))));
  const body = blend(0.07, neckShape, chest);
  let skin = blend(0.055, body, head);
  skin = blend(0.025, skin, ear);
  const eye = mirrorX(at(0.094, 1.012, 0.222, ellipsoid(0.026, 0.028, 0.034)));
  // Bờm: các lọn uốn dọc sống cổ.
  const locks = [];
  const spine = [[1.2, 0.05], [1.17, -0.05], [1.08, -0.15], [0.96, -0.225], [0.82, -0.28], [0.68, -0.31], [0.54, -0.325], [0.42, -0.325]];
  spine.forEach(([y, z], i) => {
    const t = i / (spine.length - 1);
    const len = mane === 'flame' ? 0.3 : 0.2;
    const ang = mix(1.9, 2.9, t) + (mane === 'flame' ? -0.75 : 0);
    const dy = cos(ang) * len;
    const dz = -sin(ang) * len;
    locks.push(stretch(0.72, 1, 1, tube([[0, y - 0.02, z + 0.05, 0.062], [0, y + dy * 0.35 + 0.02, z + dz * 0.45, 0.066], [0, y + dy * 0.8, z + dz * 0.85, 0.038], [0, y + dy * 1.15 - 0.01, z + dz * 1.0 + 0.01, 0.006]], 4)));
  });
  // Tóc mái trước trán.
  locks.push(stretch(0.9, 1, 1, tube([[0, 1.2, 0.07, 0.045], [0, 1.18, 0.16, 0.045], [0.0, 1.1, 0.235, 0.03], [0, 1.02, 0.27, 0.006]], 4)));
  const maneShape = union(...locks.map((l) => l));
  return { skin, eye, mane: maneShape, body };
}

// Đế cờ tiện tròn: trả về danh sách điểm cho lathe().
export function pedestal(r = 0.38, h = 0.2) {
  return new Pen(0.0001, 0).l(r - 0.012, 0).q(r, 0, r, 0.014).l(r, h * 0.26).q(r, h * 0.34, r - 0.018, h * 0.36)
    .l(r - 0.03, h * 0.4).q(r - 0.012, h * 0.62, r - 0.05, h * 0.78).q(r - 0.075, h * 0.88, r - 0.085, h * 0.92).l(r - 0.085, h).l(0.0001, h).pts;
}

export * from '../sdf.mjs';
export { Pen };

// ---- Bộ phận nhân vật tí hon ----
import { sphere as _s, ellipsoid as _e, capsule as _c, at as _at, mirrorX as _mx, blend as _b, union as _u, rotX as _rx, rotZ as _rz } from '../sdf.mjs';

// Khuôn mặt: trả về đầu và các nét vẽ (mắt, mày, miệng) để gán vật liệu riêng.
export function face(r, y, z = 0, { brow = 0.12, eye = 1, mouth = 0, wide = 0.96 } = {}) {
  const head = _b(r * 0.5, _at(0, y, z, _e(r * wide, r, r * 0.95)), _mx(_at(r * 0.42, y - r * 0.38, z + r * 0.34, _s(r * 0.42))));
  const nose = _at(0, y - r * 0.12, z + r * 0.97, _e(r * 0.1, r * 0.09, r * 0.1));
  const ears = _mx(_at(r * wide * 0.97, y - r * 0.05, z - r * 0.02, _e(r * 0.12, r * 0.22, r * 0.17)));
  const skin = _b(r * 0.12, head, nose, ears);
  const eyes = _mx(_at(r * 0.37, y + r * 0.02, z + r * 0.86, _rx(0.05, _rz(0, _e(r * 0.105 * eye, r * 0.17 * eye, r * 0.07)))));
  const brows = _mx(_c(r * 0.2, y + r * (0.3 - brow * 0.6), z + r * 0.92, r * 0.56, y + r * (0.33 + brow * 0.6), z + r * 0.77, r * 0.04));
  const lips = mouth ? _mx(_c(0, y - r * 0.5, z + r * 0.86, r * 0.13, y - r * (0.5 - mouth), z + r * 0.84, r * 0.028)) : null;
  return { skin, lines: lips ? _u(eyes, brows, lips) : _u(eyes, brows), eyes };
}

// Áo chùng: biên dạng xoay tròn [r, y], có nếp gấp mờ dần lên trên.
export function gown(pts, { folds = 0, depth = 0.02, top = 1, flat = 1, phase = 0 } = {}) {
  const base = revolve(pts);
  const y0 = pts.reduce((m, p) => min(m, p[1]), 9);
  return (x, y, z) => {
    const zz = z / flat;
    let d = base(x, y, zz);
    if (folds && d < 0.12) {
      const a = Math.atan2(zz, x);
      const t = clamp(1 - (y - y0) / (top - y0), 0, 1);
      d -= (sin(a * folds + phase + sin(a * 3 + phase) * 0.7) * 0.6 + sin(a * folds * 2.1 + 1.3) * 0.2) * depth * t * t;
    }
    return d * 0.85;
  };
}

// Cánh tay có ống tay áo: vai -> khuỷu -> bàn tay.
export function sleeve(sx, sy, sz, ex, ey, ez, hx, hy, hz, r0 = 0.06, r1 = 0.07, r2 = 0.08) {
  return tube([[sx, sy, sz, r0], [ex, ey, ez, r1], [hx, hy, hz, r2]], 5, 0.02);
}
