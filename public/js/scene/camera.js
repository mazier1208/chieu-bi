// Máy quay: xoay quanh bàn cờ có quán tính, tự canh khoảng cách vừa khung hình, và lớp "cảnh quay" cho pha kết liễu.
import * as THREE from '../../vendor/three.js';

const { sin, cos, PI, max, min, abs, exp } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const V = () => new THREE.Vector3();
const FIT = [];
for (const x of [-4.62, 4.62]) for (const z of [-4.62, 4.62]) FIT.push(new THREE.Vector3(x, 0, z), new THREE.Vector3(x * 0.86, 1.25, z * 0.86));

export class CameraRig {
  constructor() {
    this.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 260);
    this.az = 0; this.pol = 0.86; this.zoom = 1;
    this.goal = { az: 0, pol: 0.86, zoom: 1 };
    this.home = { az: 0, pol: 0.86, zoom: 1 };
    this.look = new THREE.Vector3(0, 0.1, 0);
    this.lookGoal = this.look.clone();
    this.fitDist = 14;
    this.size = [1, 1];
    this.insets = { left: 0, right: 0, top: 0, bottom: 0 };
    this.insetsNow = { left: 0, right: 0, top: 0, bottom: 0 };
    this.trauma = 0;
    this.shot = { on: 0, pos: V(), look: V(), fov: 32, roll: 0 };
    this.top = 0;
    this.limits = { pol: [0.12, 1.42], zoom: [0.42, 1.5] };
    this.drift = 0;
    this.reduced = false;
    this.p = V(); this.l = V(); this.q = V();
  }
  resize(w, h) { this.size = [w, h]; this.refit(); }
  setInsets(i, instant) { Object.assign(this.insets, i); if (instant) Object.assign(this.insetsNow, this.insets); this.refit(); }
  // Khoảng cách nhỏ nhất để cả bàn cờ nằm gọn trong vùng trống.
  refit() {
    const [w, h] = this.size;
    const i = this.insets;
    const free = [max(120, w - i.left - i.right) / w, max(120, h - i.top - i.bottom) / h];
    const aspect = w / h;
    const portrait = (free[0] * w) / (free[1] * h) < 0.8;
    this.fov = portrait ? 40 : 30;
    const ty = Math.tan((this.fov * PI) / 360);
    const { pol } = this.goal;
    const dir = V().set(0, cos(pol), sin(pol));
    const up = V().set(0, sin(pol), -cos(pol));
    // Góc xấu nhất khi xoay ngang được xét ở vị trí hiện tại của người chơi.
    const a = ((this.goal.az % (PI / 2)) + PI / 2) % (PI / 2);
    const rot = min(a, PI / 2 - a) > 0.6 ? 0.78 : 0;
    let lo = 4;
    let hi = 60;
    for (let k = 0; k < 18; k++) {
      const d = (lo + hi) / 2;
      let ok = true;
      for (const f of FIT) {
        const x = f.x * cos(rot) + f.z * sin(rot);
        const z = -f.x * sin(rot) + f.z * cos(rot);
        const q = V().set(x, f.y, z).sub(this.lookGoal);
        const depth = d - q.dot(dir);
        if (depth < 0.5 || abs(x / (depth * ty * aspect)) > free[0] * 0.985 || abs(q.dot(up) / (depth * ty)) > free[1] * 0.97) { ok = false; break; }
      }
      if (ok) hi = d; else lo = d;
    }
    this.fitDist = hi;
  }
  rotate(dx, dy) { this.goal.az -= dx; this.goal.pol = clamp(this.goal.pol - dy, ...this.limits.pol); this.refit(); }
  zoomBy(k) { this.goal.zoom = clamp(this.goal.zoom * k, ...this.limits.zoom); }
  view({ az, pol, zoom = 1, instant = false } = {}) {
    if (az !== undefined) { const turn = 2 * PI; let d = (az - this.goal.az) % turn; if (d > PI) d -= turn; if (d < -PI) d += turn; this.goal.az += d; }
    if (pol !== undefined) this.goal.pol = pol;
    this.goal.zoom = zoom;
    this.refit();
    if (instant) { this.az = this.goal.az; this.pol = this.goal.pol; this.zoom = this.goal.zoom; this.dist = this.fitDist * this.zoom; }
  }
  shake(v) { if (!this.reduced) this.trauma = min(1.2, this.trauma + v); }
  update(dt, t) {
    const k = 1 - exp(-dt * 7);
    this.goal.az += this.drift * dt;
    this.az += (this.goal.az - this.az) * k;
    this.pol += (this.goal.pol - this.pol) * k;
    this.zoom += (this.goal.zoom - this.zoom) * k;
    this.look.lerp(this.lookGoal, k);
    const target = this.fitDist * this.zoom;
    this.dist = this.dist ? this.dist + (target - this.dist) * k : target;
    for (const s of ['left', 'right', 'top', 'bottom']) this.insetsNow[s] += (this.insets[s] - this.insetsNow[s]) * k;
    const c = this.cam;
    this.p.set(sin(this.az) * sin(this.pol), cos(this.pol), cos(this.az) * sin(this.pol)).multiplyScalar(this.dist).add(this.look);
    this.l.copy(this.look);
    const s = this.shot;
    let fov = this.fov ?? 30;
    if (s.on > 0) {
      const e = s.on;
      // Đi theo cung cong để máy quay không xuyên qua quân cờ.
      const lift = sin(e * PI) * 0.6;
      this.p.lerp(s.pos, e); this.p.y += lift;
      this.l.lerp(s.look, e);
      fov += (s.fov - fov) * e;
    }
    c.up.set(0, 1, 0);
    if (this.pol < 0.2 && s.on < 0.5) c.up.set(-sin(this.az), 0, -cos(this.az));
    c.position.copy(this.p);
    c.lookAt(this.l);
    if (s.on > 0 && s.roll) c.rotateZ(s.roll * s.on);
    if (this.trauma > 0) {
      const a = this.trauma * this.trauma;
      const n = (o) => sin(t * 61 + o * 17.3) * 0.6 + sin(t * 97.7 + o * 7.1) * 0.4;
      c.position.x += n(1) * a * 0.16; c.position.y += n(2) * a * 0.16; c.rotateZ(n(3) * a * 0.03);
      c.rotateX(n(4) * a * 0.012);
      this.trauma = max(0, this.trauma - dt * 1.7);
    }
    const [w, h] = this.size;
    const i = this.insetsNow;
    c.fov = fov;
    c.aspect = w / h;
    const ox = (i.left - i.right) / 2;
    const oy = (i.top - i.bottom) / 2;
    if (abs(ox) + abs(oy) > 0.5) c.setViewOffset(w, h, -ox, -oy, w, h); else c.clearViewOffset();
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
}
