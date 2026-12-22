// Rồng vàng: đầu điêu khắc sẵn, thân ghép từ hàng chục đốt có vây lửa, uốn lượn theo đường cong bất kỳ.
import * as THREE from '../../vendor/three.js';
import { loadModels } from '../scene/models.js';
import { createPieceMaterial, compilePalette } from '../scene/piece-material.js';
import { Builder } from '../scene/builder.js';

const { PI, sin, cos, min, max } = Math;
const N = 46; const GAP = 0.135; const SAMPLES = 260;
const PAL = [{ c: '#f0b23a', c2: '#8a4d10', r: 0.28, m: 0.92 }, { c: '#ffd879', r: 0.2, m: 1 }, { c: '#ff5a1c', c2: '#ffb02e', r: 0.5, e: 0.55 }, { c: '#fff2a8', r: 0.3, e: 3 }, { c: '#fff6e2', r: 0.3 }, { c: '#5a0d0d', r: 0.6 }, { c: '#d8322c', r: 0.4, coat: 0.8 }, { c: '#fff0c4', r: 0.35, m: 0.5 }];
// Rồng trắng: Bạch Long Mã hiện nguyên hình.
export const WHITE = [{ c: '#f4fbff', c2: '#a9cfea', r: 0.3, m: 0.25 }, { c: '#dff2ff', r: 0.25, m: 0.5 }, { c: '#8fd0ff', c2: '#e8f8ff', r: 0.45, e: 0.45 }, { c: '#fff2a8', r: 0.3, e: 3 }, { c: '#ffffff', r: 0.3 }, { c: '#8a2430', r: 0.6 }, { c: '#e2555a', r: 0.4, coat: 0.8 }, { c: '#fff8e6', r: 0.35, m: 0.3 }];
let shared;

function parts() {
  if (shared) return shared;
  const b = new Builder();
  // Một đốt thân: vành vảy xòe về sau, bụng sáng, vây lưng hình lửa.
  b.lathe([[0.1, -0.12], [0.165, -0.1], [0.178, -0.055], [0.15, 0.04], [0.13, 0.11], [0.09, 0.13]], 0, { r: [PI / 2, 0, 0], s: [1, 1, 1.06] }, 18);
  for (let i = 0; i < 9; i++) { const a = -2.1 + (i / 8) * 4.2; b.within({ r: [0, 0, -a] }, () => b.shape([[-0.052, 0], [-0.044, 0.05], [0, 0.085], [0.044, 0.05], [0.052, 0]], 0.012, i % 2 ? 1 : 0, { p: [0, 0.155, 0.02], r: [-PI / 2 + 0.24, 0, 0] })); }
  b.box(0.16, 0.05, 0.12, 7, { p: [0, -0.165, 0] }, 0.02);
  b.shape([[0.08, 0], [0.02, 0.075], [-0.05, 0.13], [-0.16, 0.24], [-0.12, 0.11], [-0.14, 0.05], [-0.08, 0]], 0.02, 2, { p: [0.01, 0.15, 0], r: [0, -PI / 2, 0] }, 0.004);
  const seg = b.geometry();
  // Cặp chân có vuốt.
  for (const s of [-1, 1]) b.within({ s: [s, 1, 1] }, () => {
    b.tube([[0.12, -0.04, 0], [0.26, -0.08, 0.05], [0.36, -0.24, 0.02], [0.36, -0.36, 0.14]], 0.05, 0, {}, 14); b.ball(0.085, 0, { p: [0.2, -0.05, 0.02] }, 12); b.ball(0.055, 0, { p: [0.36, -0.37, 0.16] }, 10);
    for (const [x, z] of [[-0.05, 0.1], [0, 0.13], [0.05, 0.1], [0, -0.06]]) b.tube([[0.36, -0.37, 0.16], [0.36 + x, -0.37, 0.16 + z], [0.36 + x * 1.5, -0.45, 0.16 + z * 1.5]], 0.018, 1, {}, 8);
    b.shape([[0, 0], [0.05, 0.1], [-0.02, 0.24], [-0.07, 0.1]], 0.014, 2, { p: [0.3, -0.12, -0.03], r: [0.9, PI / 2, 0] });
  });
  const legs = b.geometry();
  for (const [a, l] of [[0, 0.62], [0.5, 0.46], [-0.5, 0.46], [0.95, 0.3], [-0.95, 0.3]]) b.within({ r: [a, 0, 0] }, () => b.shape([[0, 0.07], [l * 0.5, 0.09], [l, 0], [l * 0.45, -0.06], [0, -0.07]], 0.02, 2, { p: [0.01, 0, 0], r: [0, PI / 2, 0] }, 0.004));
  const tail = b.geometry();
  return (shared = { seg, legs, tail });
}

export async function loadDragon() { return (await loadModels(new URL('../../assets/models/fx.json', import.meta.url).href)).dragon; }

export class Dragon {
  constructor(head, { high = false, scale = 1.1, flash = 0, palette = PAL, rim = '#ffd27a', glow = [2.2, 1.5, 0.6] } = {}) {
    const { seg, legs, tail } = parts();
    this.k = scale;
    this.group = new THREE.Group();
    this.mat = createPieceMaterial({ palette: compilePalette(palette), high, rim, rimPower: 1.1, edge: 0.6 });
    this.fx = this.mat.fx; this.fx.uFlash.value.set(...glow, flash);
    const add = (geo, parent = this.group) => { const m = new THREE.Mesh(geo, this.mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.sharedGeo = true; parent.add(m); return m; };
    this.head = new THREE.Group(); this.group.add(this.head);
    const lod = high ? 'high' : 'low';
    add(head.body[lod], this.head); this.jaw = add(head.arm[lod], this.head); this.jaw.position.fromArray(head.arm.pivot);
    this.body = new THREE.InstancedMesh(seg, this.mat, N); this.body.frustumCulled = false; this.body.castShadow = true; this.group.add(this.body);
    this.legs = [add(legs), add(legs)]; this.tail = add(tail);
  }
  // Lập bảng khung tọa độ dọc theo đường bay (không xoắn).
  path(points) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => (Array.isArray(p) ? new THREE.Vector3(...p) : p)), false, 'centripetal');
    this.len = curve.getLength(); this.frames = [];
    let up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i <= SAMPLES; i++) { const u = i / SAMPLES; const p = curve.getPointAt(u); const t = curve.getTangentAt(u); const r = new THREE.Vector3().crossVectors(up, t).normalize(); up = new THREE.Vector3().crossVectors(t, r).normalize().lerp(new THREE.Vector3(0, 1, 0), 0.04).normalize(); this.frames.push({ p, t, up: up.clone() }); }
    return this.len;
  }
  at(s, out) {
    const x = (s / this.len) * SAMPLES; const i = max(0, min(SAMPLES - 1, Math.floor(x))); const f = min(1, max(0, x - i)); const a = this.frames[i]; const b = this.frames[i + 1];
    out.p.lerpVectors(a.p, b.p, f); if (s > this.len) out.p.addScaledVector(b.t, s - this.len); if (s < 0) out.p.addScaledVector(a.t, s);
    out.t.lerpVectors(a.t, b.t, f); out.up.lerpVectors(a.up, b.up, f); return out;
  }
  // s: quãng đường đầu rồng đã đi; jaw: độ há miệng 0..1
  update(s, jaw = 0, t = 0) {
    const o = (this.tmp ??= { p: new THREE.Vector3(), t: new THREE.Vector3(), up: new THREE.Vector3(), r: new THREE.Vector3(), m: new THREE.Matrix4(), sc: new THREE.Vector3() });
    const put = (d, k, obj) => { this.at(d, o); o.r.crossVectors(o.up, o.t).normalize(); o.up.crossVectors(o.t, o.r); o.m.makeBasis(o.r, o.up, o.t).setPosition(o.p).scale(o.sc.setScalar(max(0.0001, k * this.k))); if (obj) { obj.matrixAutoUpdate = false; obj.matrix.copy(o.m); obj.matrixWorldNeedsUpdate = true; } return o.m; };
    const show = (d) => min(1, max(0, d / 0.4)); // phần thân chưa chui ra khỏi mây thì ẩn
    put(s, show(s + 0.5), this.head);
    this.jaw.rotation.x = 0.1 + jaw * 0.62;
    for (let i = 0; i < N; i++) { const u = i / (N - 1); const d = s - (0.26 + i * GAP) * this.k; const r = u < 0.3 ? 0.86 + 0.3 * sin((u / 0.3) * PI * 0.5) : 1.16 * (1 - ((u - 0.3) / 0.7) ** 1.35 * 0.8); this.body.setMatrixAt(i, put(d, r * show(d))); }
    this.body.instanceMatrix.needsUpdate = true;
    [9, 25].forEach((i, n) => { const d = s - (0.26 + i * GAP) * this.k; put(d, show(d) * (n ? 0.85 : 1), this.legs[n]); this.legs[n].matrix.multiply(new THREE.Matrix4().makeRotationX(0.35 * sin(t * 9 + n * 2))); });
    const d = s - (0.26 + N * GAP) * this.k; put(d, show(d), this.tail); this.tail.matrix.multiply(new THREE.Matrix4().makeRotationY(PI));
    void cos;
  }
  dispose() { this.group.removeFromParent(); this.mat.dispose(); this.body.dispose(); }
}
