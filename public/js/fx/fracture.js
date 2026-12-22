// Gộp các phần của quân thành một lưới và chẻ thành mảnh có độ dày. Kết quả được nhớ lại theo từng loại quân.
import * as THREE from '../../vendor/three.js';

const cache = new WeakMap();
const slot = (nodes) => { let c = cache.get(nodes); if (!c) cache.set(nodes, c = {}); return c; };

// Gộp mọi node (thân, tay, đầu xoay) về một hệ tọa độ của quân. Bỏ qua node ẩn.
export function merged(nodes, low = false) {
  const c = slot(nodes);
  const key = low ? 'low' : 'high';
  if (c[key]) return c[key];
  const list = Object.values(nodes).map((d) => {
    const g = low ? d.low : d.high;
    const [x, y, z] = d.pivot;
    const src = g.attributes.position;
    const p = new Float32Array(src.array);
    for (let i = 0; i < p.length; i += 3) { p[i] += x; p[i + 1] += y; p[i + 2] += z; }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.BufferAttribute(p, 3));
    o.setAttribute('normal', g.attributes.normal);
    o.setAttribute('aExt', g.attributes.aExt);
    o.setIndex(g.index.array instanceof Uint32Array ? g.index : new THREE.BufferAttribute(new Uint32Array(g.index.array), 1));
    return o;
  });
  return (c[key] = list.length > 1 ? THREE.mergeGeometries(list, false) : list[0]);
}

const hash = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

// Chẻ lưới giản lược thành `cells` mảnh, mỗi mảnh có mặt ngoài, mặt trong và vách.
export function fracture(nodes, cells = 44, thick = 0.085) {
  const c = slot(nodes);
  const key = `f${cells}`;
  if (c[key]) return c[key];
  const g = merged(nodes, true);
  const P = g.attributes.position.array;
  const N = g.attributes.normal;
  const E = g.attributes.aExt.array;
  const I = g.index.array;
  const T = I.length / 3;
  // Gộp đỉnh trùng vị trí để tìm cạnh chung.
  const ids = new Map();
  const vid = new Int32Array(P.length / 3);
  for (let i = 0; i < vid.length; i++) { const k = `${Math.round(P[i * 3] * 4000)},${Math.round(P[i * 3 + 1] * 4000)},${Math.round(P[i * 3 + 2] * 4000)}`; let v = ids.get(k); if (v === undefined) ids.set(k, v = ids.size); vid[i] = v; }
  const cen = new Float32Array(T * 3);
  for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) cen[t * 3 + k] = (P[I[t * 3] * 3 + k] + P[I[t * 3 + 1] * 3 + k] + P[I[t * 3 + 2] * 3 + k]) / 3;
  // Rải hạt giống xa nhau nhất có thể, hơi lệch để vết vỡ tự nhiên.
  const seeds = [];
  const far = new Float32Array(T).fill(1e9);
  let pick = Math.floor(hash(T) * T);
  for (let s = 0; s < cells; s++) {
    const q = [cen[pick * 3] + (hash(s, 1) - 0.5) * 0.08, cen[pick * 3 + 1] + (hash(s, 2) - 0.5) * 0.08, cen[pick * 3 + 2] + (hash(s, 3) - 0.5) * 0.08];
    seeds.push(q);
    let best = -1;
    for (let t = 0; t < T; t++) { const d = (cen[t * 3] - q[0]) ** 2 + (cen[t * 3 + 1] - q[1]) ** 2 + (cen[t * 3 + 2] - q[2]) ** 2; if (d < far[t]) far[t] = d; const w = far[t] * (0.6 + 0.4 * hash(t, s)); if (w > best) { best = w; pick = t; } }
  }
  const cell = new Int16Array(T);
  const sum = seeds.map(() => [0, 0, 0, 0]);
  for (let t = 0; t < T; t++) {
    const x = cen[t * 3]; const y = cen[t * 3 + 1]; const z = cen[t * 3 + 2];
    let b = 1e9;
    seeds.forEach((q, i) => { const d = (x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2 + Math.sin(x * 31 + i) * Math.sin(y * 27 + i * 2) * 0.004; if (d < b) { b = d; cell[t] = i; } });
    const s = sum[cell[t]]; s[0] += x; s[1] += y; s[2] += z; s[3]++;
  }
  const mid = sum.map((s, i) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : seeds[i]));
  const rad = new Float32Array(cells);
  for (let t = 0; t < T; t++) { const m = mid[cell[t]]; const d = Math.hypot(cen[t * 3] - m[0], cen[t * 3 + 1] - m[1], cen[t * 3 + 2] - m[2]); if (d > rad[cell[t]]) rad[cell[t]] = d; }
  // Tâm mảnh lùi vào trong một chút cho đúng trọng tâm khối đặc.
  const edge = new Map();
  const ek = (a, b) => (a < b ? a * 1048576 + b : b * 1048576 + a);
  for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) { const k = ek(vid[I[t * 3 + e]], vid[I[t * 3 + ((e + 1) % 3)]]); const v = edge.get(k); if (v === undefined) edge.set(k, cell[t]); else if (v !== cell[t]) edge.set(k, -1); }
  const pos = []; const nor = []; const ext = []; const ce = []; const ax = []; const inn = [];
  const put = (x, y, z, nx, ny, nz, m, ao, i, inside) => { pos.push(x, y, z); nor.push(nx, ny, nz); ext.push(m, ao, 127); const q = mid[i]; ce.push(q[0], q[1], q[2], hash(i, 7)); ax.push(hash(i, 8) * 2 - 1, hash(i, 9) * 2 - 1, hash(i, 10) * 2 - 1, Math.max(0.03, rad[i])); inn.push(inside); };
  const v3 = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2], N.getX(i), N.getY(i), N.getZ(i), E[i * 3], E[i * 3 + 1]];
  for (let t = 0; t < T; t++) {
    const i = cell[t];
    const V = [v3(I[t * 3]), v3(I[t * 3 + 1]), v3(I[t * 3 + 2])];
    const Q = V.map((v) => { const th = thick * (0.7 + 0.6 * hash(Math.round(v[0] * 60 + v[1] * 97 + v[2] * 31), 4)); return [v[0] - v[3] * th, v[1] - v[4] * th, v[2] - v[5] * th]; });
    for (const v of V) put(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7], i, 0);
    for (const k of [0, 2, 1]) put(...Q[k], -V[k][3], -V[k][4], -V[k][5], V[k][6], 150, i, 1);
    for (let e = 0; e < 3; e++) {
      const f = (e + 1) % 3;
      if (edge.get(ek(vid[I[t * 3 + e]], vid[I[t * 3 + f]])) !== -1) continue;
      const a = V[e]; const b = V[f]; const a2 = Q[e]; const b2 = Q[f];
      const ux = b[0] - a[0]; const uy = b[1] - a[1]; const uz = b[2] - a[2]; const wx = a2[0] - a[0]; const wy = a2[1] - a[1]; const wz = a2[2] - a[2];
      let nx = wy * uz - wz * uy; let ny = wz * ux - wx * uz; let nz = wx * uy - wy * ux; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (const q of [a, a2, b, b, a2, b2]) put(q[0], q[1], q[2], nx, ny, nz, a[6], 190, i, 1);
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  o.setAttribute('aExt', new THREE.BufferAttribute(new Uint8Array(ext), 3));
  o.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(ce), 4));
  o.setAttribute('aAx', new THREE.BufferAttribute(new Float32Array(ax), 4));
  o.setAttribute('aIn', new THREE.BufferAttribute(new Float32Array(inn), 1));
  return (c[key] = o);
}

// Lấy n điểm trên bề mặt quân kèm chỉ số vật liệu (để biến quân thành khối vuông, hạt sáng...).
export function samplePoints(nodes, n = 90, inset = 0.05) {
  const c = slot(nodes);
  const key = `s${n}`;
  if (c[key]) return c[key];
  const g = merged(nodes, true);
  const P = g.attributes.position.array; const N = g.attributes.normal; const E = g.attributes.aExt.array; const I = g.index.array;
  const T = I.length / 3;
  const acc = new Float32Array(T);
  let total = 0;
  const e = (i, k) => P[i * 3 + k];
  for (let t = 0; t < T; t++) { const [a, b, d] = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]]; const u = [0, 1, 2].map((k) => e(b, k) - e(a, k)); const v = [0, 1, 2].map((k) => e(d, k) - e(a, k)); total += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); acc[t] = total; }
  const out = [];
  for (let i = 0; i < n; i++) {
    const r = ((i + hash(i, 1)) / n) * total;
    let lo = 0; let hi = T - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (acc[m] < r) lo = m + 1; else hi = m; }
    let u = hash(i, 2); let v = hash(i, 3); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [a, b, d] = [I[lo * 3], I[lo * 3 + 1], I[lo * 3 + 2]];
    const w = 1 - u - v;
    out.push({ p: [0, 1, 2].map((k) => e(a, k) * w + e(b, k) * u + e(d, k) * v - [N.getX(a), N.getY(a), N.getZ(a)][k] * inset), m: E[a * 3] });
  }
  return (c[key] = out);
}
