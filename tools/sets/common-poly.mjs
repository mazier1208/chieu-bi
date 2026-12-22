// Dựng khối đa diện sắc cạnh: mỗi mặt gồm lõi kính và viền phát sáng.
const { hypot, cos, sin, PI, min } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Poly {
  constructor(mats, w = 0.012) { this.mats = mats; this.w = w; this.out = new Map(); }
  bucket(m) { if (!this.out.has(m)) this.out.set(m, { positions: [], normals: [], indices: [] }); return this.out.get(m); }
  tri(m, a, b, c, n) { const o = this.bucket(m); const i = o.positions.length / 3; o.positions.push(...a, ...b, ...c); o.normals.push(...n, ...n, ...n); o.indices.push(i, i + 1, i + 2); }
  // Mặt lồi, đỉnh theo chiều ngược kim đồng hồ khi nhìn từ ngoài. lines: các cạnh có viền sáng (mặc định tất cả).
  face(pts, { body = this.mats.body, edge = this.mats.edge, w = this.w, lines } = {}) {
    pts = pts.filter((p, i) => hypot(...sub(p, pts[(i + 1) % pts.length])) > 1e-5);
    const k = pts.length;
    if (k < 3) return this;
    let n = [0, 0, 0];
    for (let i = 1; i < k - 1; i++) { const c = cross(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])); n = [n[0] + c[0], n[1] + c[1], n[2] + c[2]]; }
    n = norm(n);
    const mid = pts.reduce((s, p) => [s[0] + p[0] / k, s[1] + p[1] / k, s[2] + p[2] / k], [0, 0, 0]);
    let inr = Infinity;
    const dirs = pts.map((p, i) => { const e = norm(sub(pts[(i + 1) % k], p)); const m = norm(cross(n, e)); inr = min(inr, Math.abs(dot(sub(mid, p), m))); return m; });
    const ww = min(w, inr * 0.6);
    const on = (i) => (lines ? lines[i % k] !== 0 : true);
    // Đỉnh thụt vào: giao của hai cạnh đã dời.
    const inner = pts.map((p, i) => {
      const j = (i + k - 1) % k;
      const a = dirs[j]; const b = dirs[i];
      const da = on(j) ? ww : 0; const db = on(i) ? ww : 0;
      const c = dot(a, b);
      const det = 1 - c * c;
      if (det < 1e-4) return [p[0] + b[0] * db, p[1] + b[1] * db, p[2] + b[2] * db];
      const u = (da - db * c) / det; const v = (db - da * c) / det;
      return [p[0] + a[0] * u + b[0] * v, p[1] + a[1] * u + b[1] * v, p[2] + a[2] * u + b[2] * v];
    });
    for (let i = 1; i < k - 1; i++) this.tri(body, inner[0], inner[i], inner[i + 1], n);
    for (let i = 0; i < k; i++) if (on(i)) { const j = (i + 1) % k; this.tri(edge, pts[i], pts[j], inner[j], n); this.tri(edge, pts[i], inner[j], inner[i], n); }
    return this;
  }
  // Nối các vòng đỉnh (mỗi vòng cùng số điểm, đi ngược kim đồng hồ khi nhìn từ trên xuống... tức từ +y).
  loft(rings, { caps = true, ...o } = {}) {
    for (let r = 0; r < rings.length - 1; r++) { const a = rings[r]; const b = rings[r + 1]; const k = a.length; for (let i = 0; i < k; i++) { const j = (i + 1) % k; this.face([a[i], b[i], b[j], a[j]].reverse(), o); } }
    if (caps) { this.face([...rings[0]].reverse(), o); this.face(rings[rings.length - 1], o); }
    return this;
  }
  parts() { return [...this.out].map(([mat, o]) => ({ mat, flat: true, geo: { positions: new Float32Array(o.positions), normals: new Float32Array(o.normals), indices: new Uint32Array(o.indices) } })); }
}
// Vòng n cạnh bán kính r ở độ cao y (nhìn từ trên: ngược chiều kim đồng hồ).
export const ring = (n, r, y, { rot = 0, cx = 0, cz = 0, sx = 1, sz = 1 } = {}) => Array.from({ length: n }, (_, i) => { const a = rot - ((i * 2 * PI) / n); return [cx + cos(a) * r * sx, y, cz + sin(a) * r * sz]; });
export const xform = (rings, f) => rings.map((r) => r.map(f));
