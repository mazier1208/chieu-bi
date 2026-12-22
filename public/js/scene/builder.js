// Ghép nhiều hình khối thành một lưới duy nhất dùng chung vật liệu bảng màu (ít lệnh vẽ, nhanh trên di động).
import * as THREE from '../../vendor/three.js';
import { createPieceMaterial, createOutlineMaterial, compilePalette } from './piece-material.js';

const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();

export function place({ p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  return new THREE.Matrix4().compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)).clone();
}

export class Builder {
  constructor() { this.list = []; this.stack = [new THREE.Matrix4()]; }
  // Đổi hệ tọa độ cho mọi khối thêm vào trong fn.
  within(t, fn) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(place(t))); fn(this); this.stack.pop(); return this; }
  add(geo, mat, t = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    M4.copy(this.stack[this.stack.length - 1]).multiply(place(t));
    g.applyMatrix4(M4);
    if (M4.determinant() < 0) g = flip(g);
    const n = g.attributes.position.count;
    const ext = new Uint8Array(n * 3);
    const pos = g.attributes.position;
    const ao = t.ao;
    for (let i = 0; i < n; i++) {
      ext[i * 3] = mat;
      ext[i * 3 + 1] = ao ? Math.round(255 * Math.min(1, Math.max(0, typeof ao === 'function' ? ao(pos.getX(i), pos.getY(i), pos.getZ(i)) : ao))) : 255;
      ext[i * 3 + 2] = 127;
    }
    g.setAttribute('aExt', new THREE.BufferAttribute(ext, 3));
    this.list.push(g);
    return this;
  }
  box(w, h, d, mat, t, bevel = 0) { return this.add(bevel ? new THREE.RoundedBoxGeometry(w, h, d, 2, bevel) : new THREE.BoxGeometry(w, h, d), mat, t); }
  cyl(r0, r1, h, mat, t, n = 24, open = false) { return this.add(new THREE.CylinderGeometry(r0, r1, h, n, 1, open), mat, t); }
  ball(r, mat, t, n = 24) { return this.add(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.6)), mat, t); }
  ring(r, tube, mat, t, n = 40) { return this.add(new THREE.TorusGeometry(r, tube, 10, n), mat, t); }
  lathe(pts, mat, t, n = 48) { return this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), mat, t); }
  tube(pts, r, mat, t, n = 40) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), n, r, 8), mat, t); }
  shape(pts, depth, mat, t, bevel = 0) {
    const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    return this.add(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 12 }), mat, t);
  }
  get empty() { return !this.list.length; }
  geometry() { const g = THREE.mergeGeometries(this.list, false); this.list.forEach((x) => x.dispose()); this.list = []; g.computeBoundingSphere(); return g; }
  // Trả về Mesh (hoặc Group kèm vỏ viền nếu kiểu toon).
  mesh(palette, { style = 'pbr', outline = 0, cast = true, receive = true, high = false, rim, rimPower = 0.15, edge = 0, ao = 1, ink } = {}) {
    const geo = this.geometry();
    const material = createPieceMaterial({ palette: Array.isArray(palette) ? compilePalette(palette) : palette, style, high, rim, rimPower, edge, ao, prop: true });
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    if (outline) mesh.add(new THREE.Mesh(smoothed(geo), createOutlineMaterial({ width: outline, color: ink, fx: material.fx })));
    return mesh;
  }
}

function flip(g) {
  for (const a of Object.values(g.attributes)) {
    const { array: x, itemSize: k } = a;
    for (let i = 0; i < x.length; i += k * 3) for (let j = 0; j < k; j++) { const t = x[i + k + j]; x[i + k + j] = x[i + k * 2 + j]; x[i + k * 2 + j] = t; }
  }
  return g;
}

// Bản sao có pháp tuyến trung bình theo vị trí, dùng cho vỏ viền không bị hở góc.
export function smoothed(geo) {
  const g = geo.clone();
  const p = g.attributes.position;
  const n = new Float32Array(p.count * 3);
  const src = geo.attributes.normal;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
    let e = map.get(k);
    if (!e) map.set(k, e = { v: [0, 0, 0], seen: [], at: [] });
    e.at.push(i);
    const q = [src.getX(i), src.getY(i), src.getZ(i)];
    if (!e.seen.some((s) => s[0] * q[0] + s[1] * q[1] + s[2] * q[2] > 0.98)) { e.seen.push(q); e.v[0] += q[0]; e.v[1] += q[1]; e.v[2] += q[2]; }
  }
  for (const { v, at } of map.values()) { const l = Math.hypot(...v) || 1; for (const i of at) { n[i * 3] = v[0] / l; n[i * 3 + 1] = v[1] / l; n[i * 3 + 2] = v[2] / l; } }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

// Bộ sinh số ngẫu nhiên có hạt giống để bối cảnh luôn giống nhau.
export function seeded(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
