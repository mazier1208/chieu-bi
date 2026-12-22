// Dựng mô hình hoàn chỉnh từ các phần SDF / tiện tròn / hình có sẵn: tạo lưới, giản lược, nướng AO + độ cong, đóng gói.
import { MeshoptSimplifier } from 'meshoptimizer';
import { meshSdf, gradient, revolve, union } from './sdf.mjs';

await MeshoptSimplifier.ready;
MeshoptSimplifier.useExperimentalFeatures = true;
const { hypot, abs, min, max, cos, sin, PI, round } = Math;

// ---- Khối tiện tròn sắc nét ----
// path: danh sách điểm [r, y] theo đường bao ngoài từ dưới lên. Góc gấp hơn `crease` độ sẽ giữ cạnh sắc.
export function lathe(path, { segs = 56, crease = 28, squash } = {}) {
  const pts = path.filter((p, i) => i === 0 || hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) > 1e-5);
  const segN = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const dr = pts[i + 1][0] - pts[i][0];
    const dy = pts[i + 1][1] - pts[i][1];
    const l = hypot(dr, dy);
    segN.push([dy / l, -dr / l]);
  }
  const rings = [];
  const limit = cos((crease * PI) / 180);
  for (let i = 0; i < pts.length; i++) {
    const a = segN[i - 1];
    const b = segN[i];
    if (!a) rings.push([pts[i], b, 'start']);
    else if (!b) rings.push([pts[i], a, 'end']);
    else if (a[0] * b[0] + a[1] * b[1] < limit) { rings.push([pts[i], a, 'end']); rings.push([pts[i], b, 'start']); }
    else { const l = hypot(a[0] + b[0], a[1] + b[1]); rings.push([pts[i], [(a[0] + b[0]) / l, (a[1] + b[1]) / l], 'mid']); }
  }
  const positions = [];
  const normals = [];
  const indices = [];
  for (const [p, n] of rings) for (let s = 0; s <= segs; s++) {
    const t = (s / segs) * PI * 2;
    positions.push(p[0] * cos(t), p[1], p[0] * sin(t));
    normals.push(n[0] * cos(t), n[1], n[0] * sin(t));
  }
  const w = segs + 1;
  for (let r = 0; r < rings.length - 1; r++) {
    if (rings[r][2] === 'end' && rings[r + 1][2] === 'start' && rings[r][0] === rings[r + 1][0]) continue;
    for (let s = 0; s < segs; s++) {
      const a = r * w + s;
      const b = a + w;
      if (rings[r][0][0] > 1e-6) indices.push(a, b, a + 1);
      if (rings[r + 1][0][0] > 1e-6) indices.push(a + 1, b, b + 1);
    }
  }
  const closed = [...path];
  if (closed[closed.length - 1][0] > 1e-6) closed.push([0, closed[closed.length - 1][1]]);
  if (closed[0][0] > 1e-6) closed.unshift([0, closed[0][1]]);
  const mesh = { positions: new Float32Array(positions), normals: new Float32Array(normals), indices: new Uint32Array(indices), fixed: true };
  if (squash) mesh.squash = squash;
  return { mesh, f: revolve(closed) };
}

// Bút vẽ biên dạng: đường thẳng + cung bezier, trả về danh sách điểm.
export class Pen {
  constructor(r, y) { this.p = [[r, y]]; }
  get last() { return this.p[this.p.length - 1]; }
  l(r, y) { this.p.push([r, y]); return this; }
  // Bezier bậc hai qua điểm điều khiển.
  q(cr, cy, r, y, n = 10) {
    const [r0, y0] = this.last;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      this.p.push([u * u * r0 + 2 * u * t * cr + t * t * r, u * u * y0 + 2 * u * t * cy + t * t * y]);
    }
    return this;
  }
  c(ar, ay, br, by, r, y, n = 14) {
    const [r0, y0] = this.last;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      this.p.push([w[0] * r0 + w[1] * ar + w[2] * br + w[3] * r, w[0] * y0 + w[1] * ay + w[2] * by + w[3] * y]);
    }
    return this;
  }
  // Gờ tròn (bán nguyệt) phồng ra, từ điểm hiện tại lên cao thêm h.
  bead(h, out = h / 2, n = 10) {
    const [r0, y0] = this.last;
    for (let i = 1; i <= n; i++) { const a = -PI / 2 + (PI * i) / n; this.p.push([r0 + cos(a) * out, y0 + h / 2 + (sin(a) * h) / 2]); }
    return this;
  }
  get pts() { return this.p; }
}

// Hình có sẵn của three.js (đã biến đổi) thành phần của mô hình.
export function fromGeometry(geo, matrix) {
  const g = geo.clone();
  if (matrix) g.applyMatrix4(matrix);
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  const indices = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  return { positions: new Float32Array(g.attributes.position.array), normals: new Float32Array(g.attributes.normal.array), indices, fixed: true };
}

function simplify(mesh, normals, error, ratio = 0) {
  const target = Math.floor((mesh.indices.length * ratio) / 3) * 3;
  const [idx] = MeshoptSimplifier.simplifyWithAttributes(
    mesh.indices, mesh.positions, 3, normals, 3, [0.35, 0.35, 0.35], null, target, error, ['ErrorAbsolute'],
  );
  return idx;
}

function compact(idx, ...attrs) {
  const map = new Map();
  const out = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) {
    let v = map.get(idx[i]);
    if (v === undefined) { v = map.size; map.set(idx[i], v); }
    out[i] = v;
  }
  const res = attrs.map(([a, n]) => {
    const b = new Float32Array(map.size * n);
    for (const [from, to] of map) for (let k = 0; k < n; k++) b[to * n + k] = a[from * n + k];
    return b;
  });
  return [out, ...res];
}

// Hướng lấy mẫu bán cầu, phân bố đều.
const DIRS = Array.from({ length: 26 }, (_, i) => {
  const y = 1 - (i + 0.5) / 26;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.399963;
  return [r * cos(a), y, r * sin(a)];
});

function occlusion(f, p, n, reach, ground) {
  const up = abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let tx = up[1] * n[2] - up[2] * n[1];
  let ty = up[2] * n[0] - up[0] * n[2];
  let tz = up[0] * n[1] - up[1] * n[0];
  const tl = hypot(tx, ty, tz);
  tx /= tl; ty /= tl; tz /= tl;
  const bx = n[1] * tz - n[2] * ty;
  const by = n[2] * tx - n[0] * tz;
  const bz = n[0] * ty - n[1] * tx;
  let open = 0;
  let total = 0;
  for (const [a, c, b] of DIRS) {
    const dx = tx * a + n[0] * c + bx * b;
    const dy = ty * a + n[1] * c + by * b;
    const dz = tz * a + n[2] * c + bz * b;
    let t = 0.02;
    let light = 1;
    for (let s = 0; s < 10 && t < reach; s++) {
      const y = p[1] + n[1] * 0.006 + dy * t;
      let d = f(p[0] + n[0] * 0.006 + dx * t, y, p[2] + n[2] * 0.006 + dz * t);
      if (ground) d = min(d, y);
      if (d < 0.004) { light = min(light, t / reach); break; }
      light = min(light, 0.35 + (d / t) * 3);
      t += max(d, 0.02) * 1.1;
    }
    open += min(1, light) * c;
    total += c;
  }
  return open / total;
}

const EDGE = 0.022;
function curvature(f, p) {
  const c = f(p[0], p[1], p[2]);
  const s = f(p[0] + EDGE, p[1], p[2]) + f(p[0] - EDGE, p[1], p[2]) + f(p[0], p[1] + EDGE, p[2]) + f(p[0], p[1] - EDGE, p[2]) + f(p[0], p[1], p[2] + EDGE) + f(p[0], p[1], p[2] - EDGE);
  return (s - 6 * c) / EDGE;
}

/*
 * spec = { nodes: { body: {parts}, arm: {pivot, parts} }, ground = true, reach = 0.5 }
 * part = { f, mat, h, err }                 SDF -> lưới
 *      | { lathe: [[r,y]...], mat, segs }   khối tiện
 *      | { geo: {positions, normals, indices}, f?, occ?, mat }   occ: chỉ dùng để tính bóng tiếp xúc
 */
export function buildModel(name, spec, log = () => {}) {
  const all = [];
  for (const node of Object.values(spec.nodes)) for (const part of node.parts) {
    if (part.lathe) { const l = lathe(part.lathe, part); part.geo = l.mesh; part.f = part.f ?? l.f; if (part.move) part.f = shifted(part.f, part.move); }
    if (part.f && part.occlude !== false) all.push(part.f);
    if (part.occ) all.push(part.occ);
  }
  const whole = all.length ? union(...all) : () => 9;
  const nodes = {};
  let tris = 0;
  let lowTris = 0;
  for (const [nodeName, node] of Object.entries(spec.nodes)) {
    const P = []; const N = []; const M = []; const A = []; const C = []; const I = []; const L = [];
    let base = 0;
    for (const part of node.parts) {
      let positions;
      let normals;
      let indices;
      let low;
      if (part.geo) {
        ({ positions, normals, indices } = part.geo);
        if (part.move) positions = positions.map((v, i) => v + part.move[i % 3]);
        low = indices;
        if (indices.length > 600 && part.simplify !== false && !part.occ && !part.flat) low = simplify({ positions, indices }, normals, 0.012);
      } else {
        const raw = meshSdf(part.f, part.h ?? 0.02, part.box);
        const nr = new Float32Array(raw.positions.length);
        for (let i = 0; i < raw.positions.length; i += 3) nr.set(gradient(part.f, raw.positions[i], raw.positions[i + 1], raw.positions[i + 2], (part.h ?? 0.02) * 0.35), i);
        const idx = simplify(raw, nr, (part.err ?? 0.0016) * 1.5);
        [indices, positions, normals] = compact(idx, [raw.positions, 3], [nr, 3]);
        low = simplify({ positions, indices }, normals, (part.err ?? 0.0016) * 1.5 * (part.low ?? 6));
      }
      const n = positions.length / 3;
      for (let i = 0; i < n; i++) {
        const p = [positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]];
        const nn = [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
        A.push(occlusion(whole, p, nn, spec.reach ?? 0.5, spec.ground !== false));
        C.push(part.f ? curvature(part.f, p) : 0);
        M.push(part.mat);
        const piv = node.pivot ?? [0, 0, 0];
        P.push(p[0] - piv[0], p[1] - piv[1], p[2] - piv[2]);
        N.push(...nn);
      }
      for (const i of indices) I.push(i + base);
      for (const i of low) L.push(i + base);
      base += n;
    }
    tris += I.length / 3;
    lowTris += L.length / 3;
    nodes[nodeName] = pack({ P, N, M, A, C, I, L, pivot: node.pivot ?? [0, 0, 0] });
  }
  log(`${name}: ${tris} tam giác (thấp ${lowTris})`);
  return { nodes, tris, lowTris };
}

const shifted = (f, [a, b, c]) => (x, y, z) => f(x - a, y - b, z - c);
const b64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');

// Lượng tử hóa: vị trí 16 bit, pháp tuyến 8 bit, AO và độ cong 8 bit.
function pack({ P, N, M, A, C, I, L, pivot }) {
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { lo[i % 3] = min(lo[i % 3], P[i]); hi[i % 3] = max(hi[i % 3], P[i]); }
  const size = [0, 1, 2].map((k) => max(hi[k] - lo[k], 1e-6));
  const n = P.length / 3;
  const pos = new Uint16Array(n * 3);
  const nor = new Int8Array(n * 3);
  const ext = new Uint8Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    pos[i] = round(((P[i] - lo[i % 3]) / size[i % 3]) * 65535);
    nor[i] = round(max(-1, min(1, N[i])) * 127);
  }
  for (let i = 0; i < n; i++) {
    ext[i * 3] = M[i];
    ext[i * 3 + 1] = round(max(0, min(1, A[i])) * 255);
    ext[i * 3 + 2] = round(max(0, min(1, C[i] * 0.5 + 0.5)) * 255);
  }
  const Idx = n > 65535 ? Uint32Array : Uint16Array;
  const r = (v) => Math.round(v * 1e5) / 1e5;
  return { n, lo: lo.map(r), size: size.map(r), pivot, wide: n > 65535, pos: b64(pos), nor: b64(nor), ext: b64(ext), idx: b64(Idx.from(I)), low: b64(Idx.from(L)) };
}
