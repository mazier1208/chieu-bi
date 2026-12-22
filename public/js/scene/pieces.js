// Quân cờ trên bàn: tạo từ mô hình, đặt vị trí, kéo thả, chuyển động nhàn rỗi.
import * as THREE from '../../vendor/three.js';
import { loadModels } from './models.js';
import { createPieceMaterial, compilePalette, createOutlineMaterial } from './piece-material.js';
import { SETS, TYPE_NAMES } from './sets.js';

export const squarePos = (sq) => [(sq & 15) - 3.5, 3.5 - (sq >> 4)];
export const posSquare = (x, z) => { const f = Math.floor(x + 4); const r = Math.floor(4 - z); return f >= 0 && f < 8 && r >= 0 && r < 8 ? (r << 4) | f : -1; };

export class PieceSet {
  static async load(id, { low = false, high = true } = {}) {
    const conf = SETS[id];
    const models = await loadModels(new URL(`../../assets/models/${conf.model}.json`, import.meta.url).href);
    return new PieceSet(id, conf, models, low, high);
  }
  constructor(id, conf, models, low, high) {
    Object.assign(this, { id, conf, models, low, high });
    this.palettes = conf.sides.map(compilePalette);
  }
  // Bộ quân nào có hình riêng cho phe Đen thì đặt thêm mô hình tên '<quân>_b'.
  model(name, color) { return (color ? this.models[`${name}_b`] : null) ?? this.models[name]; }
  create(type, color) { return new Piece(this, type, color); }
}

let serial = 0;
export class Piece {
  constructor(set, type, color) {
    Object.assign(this, { set, type, color, sq: -1, id: ++serial, name: TYPE_NAMES[type] });
    const { conf } = set;
    this.model = set.model(this.name, color);
    this.height = ((color ? conf.heightsB : null) ?? conf.heights)[this.name];
    this.mat = createPieceMaterial({ palette: set.palettes[color], style: conf.style, rim: conf.rim[color], rimPower: conf.rimPower, edge: conf.edge, high: set.high });
    this.fx = this.mat.fx;
    this.group = new THREE.Group();
    this.rig = new THREE.Group();
    this.group.add(this.rig);
    this.nodes = {};
    this.meshes = [];
    this.yaw = color ? 0 : Math.PI;
    if (this.name === 'knight') this.yaw += color ? conf.turn?.[1] ?? 0.95 : -(conf.turn?.[0] ?? 0.95);
    const lineMat = conf.outline ? createOutlineMaterial({ width: conf.outline, fx: this.fx }) : null;
    for (const [node, d] of Object.entries(this.model)) {
      const mesh = new THREE.Mesh(set.low ? d.low : d.high, this.mat);
      mesh.position.fromArray(d.pivot);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.userData.piece = this;
      this.nodes[node] = mesh;
      this.meshes.push(mesh);
      this.rig.add(mesh);
      if (lineMat) { const o = new THREE.Mesh(mesh.geometry, lineMat); o.userData.outline = true; mesh.add(o); }
    }
    this.lineMat = lineMat;
    this.home = [0, 0];
    this.lift = 0;
    this.liftGoal = 0;
    this.drag = null;
    this.vel = [0, 0];
    this.shadow = 1;
    this.phase = Math.random() * 6;
    this.group.rotation.y = this.yaw;
  }
  place(sq) { this.sq = sq; this.home = squarePos(sq); this.group.position.set(this.home[0], 0, this.home[1]); return this; }
  // Trả mọi biến đổi hiệu ứng về bình thường.
  calm() {
    this.rig.position.set(0, 0, 0); this.rig.rotation.set(0, 0, 0); this.rig.scale.set(1, 1, 1); this.group.scale.set(1, 1, 1); this.group.rotation.set(0, this.yaw, 0); this.group.visible = true; this.shadow = 1;
    if (this.nodes.arm) { this.nodes.arm.rotation.set(0, 0, 0); this.nodes.arm.visible = true; }
    const f = this.fx;
    f.uDissolve.value = 0; f.uFlash.value.w = 0; f.uFade.value = 1; f.uCutOn.value = 0; f.uSuck.value.w = 0; f.uGlitch.value = 0; f.uPuff.value = 0; f.uWobble.value = 0; f.uGlowPulse.value = 1; f.uSelect.value.w = 0;
  }
  update(dt, t) {
    if (this.busy) return false;
    const g = this.group;
    let moved = false;
    const k = 1 - Math.exp(-dt * 18);
    const goal = this.drag ?? this.home;
    const dx = goal[0] - g.position.x;
    const dz = goal[1] - g.position.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.0005) { g.position.x += dx * k; g.position.z += dz * k; moved = true; }
    const lift = this.drag ? 0.42 : this.liftGoal;
    if (Math.abs(lift - this.lift) > 0.001) { this.lift += (lift - this.lift) * k; moved = true; }
    const tiltX = this.drag ? Math.max(-0.4, Math.min(0.4, dz * 0.7)) : 0;
    const tiltZ = this.drag ? Math.max(-0.4, Math.min(0.4, -dx * 0.7)) : 0;
    this.vel[0] += (tiltX - this.vel[0]) * k * 0.6;
    this.vel[1] += (tiltZ - this.vel[1]) * k * 0.6;
    const bob = this.lift > 0.02 ? Math.sin(t * 3) * 0.02 : 0;
    g.position.y = this.lift + bob;
    if (bob || Math.abs(this.vel[0]) + Math.abs(this.vel[1]) > 0.001) moved = true;
    g.rotation.set(this.vel[0], this.yaw, this.vel[1], 'XYZ');
    if (this.nodes.spin) { this.nodes.spin.rotation.y = t * 0.6 + this.phase; this.nodes.spin.position.y = this.model.spin.pivot[1] + Math.sin(t * 1.6 + this.phase) * 0.018; }
    return moved;
  }
  dispose() { this.group.removeFromParent(); this.mat.dispose(); this.lineMat?.dispose(); }
}
