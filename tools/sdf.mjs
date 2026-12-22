// Bộ công cụ điêu khắc bằng hàm khoảng cách có dấu (SDF).
// Mỗi hình là một hàm (x, y, z) => khoảng cách; ghép hình bằng union / smin / sub..., rồi chuyển thành lưới tam giác.

const { min, max, abs, sqrt, sin, cos, hypot, atan2, PI, floor } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
export const deg = (d) => (d * PI) / 180;

// ---- Hình cơ bản ----
export const sphere = (r) => (x, y, z) => sqrt(x * x + y * y + z * z) - r;
export const ellipsoid = (a, b, c) => (x, y, z) => {
  const k0 = sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
  const k1 = sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (c * c)) ** 2);
  return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
export const box = (hx, hy, hz, r = 0) => (x, y, z) => {
  const qx = abs(x) - hx + r;
  const qy = abs(y) - hy + r;
  const qz = abs(z) - hz + r;
  const ax = max(qx, 0);
  const ay = max(qy, 0);
  const az = max(qz, 0);
  return sqrt(ax * ax + ay * ay + az * az) + min(max(qx, max(qy, qz)), 0) - r;
};
// Trụ đứng: bán kính r, nửa chiều cao h, bo góc rd.
export const cyl = (r, h, rd = 0) => (x, y, z) => {
  const dx = sqrt(x * x + z * z) - r + rd;
  const dy = abs(y) - h + rd;
  const ax = max(dx, 0);
  const ay = max(dy, 0);
  return min(max(dx, dy), 0) + sqrt(ax * ax + ay * ay) - rd;
};
export const capsule = (ax, ay, az, bx, by, bz, r) => {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  return (x, y, z) => {
    const px = x - ax;
    const py = y - ay;
    const pz = z - az;
    const h = clamp((px * dx + py * dy + pz * dz) / l2, 0, 1);
    return hypot(px - dx * h, py - dy * h, pz - dz * h) - r;
  };
};
// Nón bo tròn nối hai điểm, bán kính đổi dần r1 -> r2.
export const roundCone = (ax, ay, az, bx, by, bz, r1, r2) => {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const l2 = dx * dx + dy * dy + dz * dz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  return (x, y, z) => {
    const px = x - ax;
    const py = y - ay;
    const pz = z - az;
    const yy = px * dx + py * dy + pz * dz;
    const zz = yy - l2;
    const qx = px * l2 - dx * yy;
    const qy = py * l2 - dy * yy;
    const qz = pz * l2 - dz * yy;
    const x2 = qx * qx + qy * qy + qz * qz;
    const y2 = yy * yy * l2;
    const z2 = zz * zz * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(zz) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(yy) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1;
    return (sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
  };
};
// Nón cụt đứng từ y0 (bán kính r0) tới y1 (bán kính r1), bo cạnh rd.
export const cone = (y0, r0, y1, r1, rd = 0) => {
  const h = (y1 - y0) / 2;
  const cy = (y0 + y1) / 2;
  const a = r0 - rd;
  const b = r1 - rd;
  const hh = h - rd;
  const k2x = b - a;
  const k2y = 2 * hh;
  const kk = k2x * k2x + k2y * k2y;
  return (x, yy, z) => {
    const qx = sqrt(x * x + z * z);
    const qy = yy - cy;
    const cax = qx - min(qx, qy < 0 ? a : b);
    const cay = abs(qy) - hh;
    const t = clamp(((b - qx) * k2x + (hh - qy) * k2y) / kk, 0, 1);
    const cbx = qx - b + k2x * t;
    const cby = qy - hh + k2y * t;
    const s = cbx < 0 && cay < 0 ? -1 : 1;
    return s * sqrt(min(cax * cax + cay * cay, cbx * cbx + cby * cby)) - rd;
  };
};
export const torus = (R, r) => (x, y, z) => hypot(hypot(x, z) - R, y) - r;
export const plane = (nx, ny, nz, d) => (x, y, z) => x * nx + y * ny + z * nz + d;

// Khoảng cách có dấu tới đa giác 2D.
export function polygon(pts) {
  const n = pts.length;
  const vx = Float64Array.from(pts, (p) => p[0]);
  const vy = Float64Array.from(pts, (p) => p[1]);
  return (px, py) => {
    let d = (px - vx[0]) ** 2 + (py - vy[0]) ** 2;
    let s = 1;
    for (let i = 0, j = n - 1; i < n; j = i, i++) {
      const ex = vx[j] - vx[i];
      const ey = vy[j] - vy[i];
      const wx = px - vx[i];
      const wy = py - vy[i];
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
      const bx = wx - ex * t;
      const by = wy - ey * t;
      const dd = bx * bx + by * by;
      if (dd < d) d = dd;
      const c1 = py >= vy[i];
      const c2 = py < vy[j];
      const c3 = ex * wy > ey * wx;
      if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * sqrt(d);
  };
}
// Đường cong Catmull-Rom qua các điểm, dùng để vẽ biên dạng mềm.
export function spline(pts, sub = 6, closed = false) {
  const out = [];
  const n = pts.length;
  const at = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
// Xoay tròn đa giác [bán kính, y] quanh trục đứng.
export const revolve = (pts, rd = 0) => {
  const p = polygon(pts);
  return (x, y, z) => p(sqrt(x * x + z * z), y) - rd;
};
// Đùn đa giác [x, y] theo trục z, nửa dày h.
export const extrude = (pts, h, rd = 0) => {
  const p = polygon(pts);
  return (x, y, z) => {
    const dx = p(x, y) + rd;
    const dy = abs(z) - h + rd;
    return min(max(dx, dy), 0) + hypot(max(dx, 0), max(dy, 0)) - rd;
  };
};
// "Bơm phồng" đa giác 2D: dày ở giữa, mỏng dần ra mép (dạng chạm khắc).
export const inflate = (pts, h, soft = 0.12) => {
  const p = polygon(pts);
  return (x, y, z) => {
    const d = p(x, y);
    if (d > 0) return hypot(d, max(abs(z) - 0.01, 0));
    const t = clamp(-d / soft, 0, 1);
    const half = h * sqrt(1 - (1 - t) * (1 - t));
    return max(d, (abs(z) - half) * 0.6);
  };
};

// ---- Phép ghép ----
export const union = (...f) => {
  if (f.length === 1) return f[0];
  if (f.length === 2) { const [a, b] = f; return (x, y, z) => min(a(x, y, z), b(x, y, z)); }
  return (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z); if (e < d) d = e; } return d; };
};
const smin2 = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
// Hợp mềm: các khối hòa vào nhau với bán kính k.
export const blend = (k, ...f) => (x, y, z) => {
  let d = f[0](x, y, z);
  for (let i = 1; i < f.length; i++) d = smin2(d, f[i](x, y, z), k);
  return d;
};
export const sub = (a, ...b) => (x, y, z) => { let d = a(x, y, z); for (const f of b) d = max(d, -f(x, y, z)); return d; };
export const ssub = (k, a, ...b) => (x, y, z) => { let d = a(x, y, z); for (const f of b) d = -smin2(-d, f(x, y, z), k); return d; };
export const inter = (...f) => (x, y, z) => { let d = -1e9; for (const g of f) d = max(d, g(x, y, z)); return d; };
export const sinter = (k, a, b) => (x, y, z) => -smin2(-a(x, y, z), -b(x, y, z), k);
export const shell = (f, t) => (x, y, z) => abs(f(x, y, z)) - t;
export const grow = (f, r) => (x, y, z) => f(x, y, z) - r;

// ---- Biến đổi ----
export const at = (tx, ty, tz, f) => (x, y, z) => f(x - tx, y - ty, z - tz);
export const rotX = (a, f) => { const c = cos(a); const s = sin(a); return (x, y, z) => f(x, c * y + s * z, c * z - s * y); };
export const rotY = (a, f) => { const c = cos(a); const s = sin(a); return (x, y, z) => f(c * x - s * z, y, s * x + c * z); };
export const rotZ = (a, f) => { const c = cos(a); const s = sin(a); return (x, y, z) => f(c * x + s * y, c * y - s * x, z); };
export const scale = (k, f) => (x, y, z) => f(x / k, y / k, z / k) * k;
export const stretch = (sx, sy, sz, f) => { const k = min(sx, sy, sz); return (x, y, z) => f(x / sx, y / sy, z / sz) * k; };
export const mirrorX = (f) => (x, y, z) => f(abs(x), y, z);
export const mirrorZ = (f) => (x, y, z) => f(x, y, abs(z));
// Lặp n lần quanh trục đứng.
export const polar = (n, f, phase = 0) => {
  const step = (2 * PI) / n;
  return (x, y, z) => {
    const a = atan2(z, x) + phase;
    const r = sqrt(x * x + z * z);
    const t = a - step * floor(a / step + 0.5);
    return f(r * cos(t), y, r * sin(t));
  };
};
// Cộng thêm chi tiết bề mặt: g(x, y, z) dương là lồi ra.
export const displace = (f, g, safe = 1) => (x, y, z) => (f(x, y, z) - g(x, y, z)) * safe;
export const warp = (f, g, safe = 1) => (x, y, z) => { const p = g(x, y, z); return f(p[0], p[1], p[2]) * safe; };
export const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export { clamp, mix };

// ---- Chuyển SDF thành lưới (surface nets, có chiếu đỉnh về đúng bề mặt) ----
function bounds(f, box) {
  // Dò thô để tìm vùng có vật thể.
  const [x0, y0, z0, x1, y1, z1] = box;
  const n = 36;
  const sx = (x1 - x0) / n;
  const sy = (y1 - y0) / n;
  const sz = (z1 - z0) / n;
  const reach = hypot(sx, sy, sz) * 0.75;
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) for (let k = 0; k <= n; k++) {
    const x = x0 + i * sx;
    const y = y0 + j * sy;
    const z = z0 + k * sz;
    if (f(x, y, z) < reach) {
      b[0] = min(b[0], x); b[1] = min(b[1], y); b[2] = min(b[2], z);
      b[3] = max(b[3], x); b[4] = max(b[4], y); b[5] = max(b[5], z);
    }
  }
  if (!Number.isFinite(b[0])) throw new Error('SDF không có vật thể trong vùng dò');
  return [b[0] - sx, b[1] - sy, b[2] - sz, b[3] + sx, b[4] + sy, b[5] + sz];
}

export function gradient(f, x, y, z, e = 0.002) {
  const gx = f(x + e, y, z) - f(x - e, y, z);
  const gy = f(x, y + e, z) - f(x, y - e, z);
  const gz = f(x, y, z + e) - f(x, y, z - e);
  const l = hypot(gx, gy, gz) || 1;
  return [gx / l, gy / l, gz / l];
}

export function meshSdf(f, h, box = [-1.6, -0.6, -1.6, 1.6, 3.2, 1.6]) {
  const b = bounds(f, box);
  const nx = Math.ceil((b[3] - b[0]) / h) + 2;
  const ny = Math.ceil((b[4] - b[1]) / h) + 2;
  const nz = Math.ceil((b[5] - b[2]) / h) + 2;
  const val = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  // Tính theo khối 6x6x6: khối nào nằm xa bề mặt thì chỉ cần biết dấu.
  const B = 6;
  const reach = h * B * 0.5 * 1.7321 * 1.6;
  for (let k0 = 0; k0 < nz; k0 += B) for (let j0 = 0; j0 < ny; j0 += B) for (let i0 = 0; i0 < nx; i0 += B) {
    const c = f(b[0] + (i0 + (B - 1) / 2) * h, b[1] + (j0 + (B - 1) / 2) * h, b[2] + (k0 + (B - 1) / 2) * h);
    const far = abs(c) > reach;
    const k1 = min(k0 + B, nz);
    const j1 = min(j0 + B, ny);
    const i1 = min(i0 + B, nx);
    for (let k = k0; k < k1; k++) for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      val[id(i, j, k)] = far ? c : f(b[0] + i * h, b[1] + j * h, b[2] + k * h);
    }
  }
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const corners = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = id(i, j, k);
    if (abs(val[o]) > h * 3) continue;
    let mask = 0;
    const v = corners.map(([a, c, d], q) => { const w = val[id(i + a, j + c, k + d)]; if (w < 0) mask |= 1 << q; return w; });
    if (mask === 0 || mask === 255) continue;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let n = 0;
    for (const [p, q] of edges) {
      if (((mask >> p) & 1) === ((mask >> q) & 1)) continue;
      const t = v[p] / (v[p] - v[q]);
      sx += mix(corners[p][0], corners[q][0], t);
      sy += mix(corners[p][1], corners[q][1], t);
      sz += mix(corners[p][2], corners[q][2], t);
      n++;
    }
    let x = b[0] + (i + sx / n) * h;
    let y = b[1] + (j + sy / n) * h;
    let z = b[2] + (k + sz / n) * h;
    // Chiếu về bề mặt, giới hạn trong ô để lưới không tự cắt.
    const ox = x;
    const oy = y;
    const oz = z;
    for (let it = 0; it < 3; it++) {
      const d = f(x, y, z);
      if (abs(d) < h * 0.01) break;
      const g = gradient(f, x, y, z, h * 0.25);
      x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    }
    x = clamp(x, ox - h * 0.6, ox + h * 0.6);
    y = clamp(y, oy - h * 0.6, oy + h * 0.6);
    z = clamp(z, oz - h * 0.6, oz + h * 0.6);
    cell[id(i, j, k)] = pos.length / 3;
    pos.push(x, y, z);
  }
  const idx = [];
  const quad = (a, c, d, e, flip) => { if (a < 0 || c < 0 || d < 0 || e < 0) return; flip ? idx.push(a, d, c, a, e, d) : idx.push(a, c, d, a, d, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v0 = val[id(i, j, k)] < 0;
    if (v0 !== val[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !v0);
    if (v0 !== val[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !v0);
    if (v0 !== val[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !v0);
  }
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx) };
}
