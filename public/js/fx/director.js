// Đạo diễn: dàn cảnh, đặt máy quay và chạy màn kết liễu khi ăn quân, cùng các nước đi thường, nhập thành, phong cấp, chiếu bí.
import * as THREE from '../../vendor/three.js';
import { ease } from '../scene/timeline.js';
import { squarePos } from '../scene/pieces.js';
import { Fx, V3, vec, arr } from './core.js';
import { FINISHERS, loadFinishers } from './finishers/index.js';
import { matePlay, promotePlay, landing } from './finishers/common.js';

const { PI, sin, cos, atan2, abs, max, min, hypot, exp } = Math;
const RAD = PI / 180;
const turnTo = (from, to) => { let d = (to - from) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return from + d; };

export class Director {
  constructor(stage, { sfx } = {}) {
    this.stage = stage;
    this.fx = new Fx(stage);
    stage.systems.push(this.fx, this);
    this.sfx = sfx ?? (() => {});
    this.mode = 'full';
    this.shotState = null;
    this.vel = {};
    this.stars = [];
    this.onCinema = null;
    this.busy = false;
  }

  // Nạp trước mã, vật liệu và lưới vỡ của bộ quân để lúc ra chiêu không bị khựng.
  async prepare() {
    const { stage } = this;
    const { set } = stage;
    if (!set) return;
    await loadFinishers(set.id);
    if (this.ready === set || !set.models.pawn) return;
    this.ready = set;
    const { fracture, samplePoints, merged } = await import('./fracture.js');
    const jobs = Object.values(set.models).flatMap((n) => [() => fracture(n, 44), () => merged(n, false), () => samplePoints(n, 80, 0.045)]);
    for (const j of jobs) { await new Promise((ok) => setTimeout(ok, 8)); if (this.ready !== set) return; if (!this.busy) j(); }
    if (stage.noCompile || !stage.renderer.compileAsync) return;
    const g = this.fx.warm();
    try { await stage.renderer.compileAsync(g, stage.camera, stage.scene); } catch { /* máy không hỗ trợ biên dịch nền */ }
  }

  get active() { return this.busy; }
  skip() { if (this.busy && !this.stage.tl.fast) { this.skipped = true; this.stage.tl.skip(); } }

  update(sdt, time, dt) {
    const { stage } = this;
    const { rig } = stage;
    const s = this.shotState;
    for (const f of this.followers ?? []) f(sdt);
    if (s) {
      for (const k of ['az', 'el', 'd', 'roll', 'fov']) if (this.vel[k]) s[k] += this.vel[k] * sdt;
      const [w, h] = rig.size;
      const i = rig.insetsNow;
      const asp = max(120, w - i.left - i.right) / h;
      // Khung càng hẹp thì máy quay càng nhích về sau lưng quân tấn công và cao thêm một chút: hai quân xếp theo chiều sâu thay vì dàn ngang.
      const n = min(1, max(0, (1.45 - asp) / 0.9));
      const turn = (s.az + this.c.bias) * RAD;
      const a = this.c.yaw + PI + this.c.sgn * (turn - (this.c.focus ? 0 : n * 0.36 * sin(2 * turn)));
      const e = (s.el + (s.el < 40 ? n * 7 : 0)) * RAD;
      const { x, back } = this.frame(s, a, e, asp, sdt);
      const look = rig.shot.look.set(s.look.x + cos(a) * x, s.look.y, s.look.z - sin(a) * x);
      const d = s.d * (asp < 1 ? 1 + (1 - asp) * 0.8 : 1) + back;
      rig.shot.pos.set(look.x + sin(a) * cos(e) * d, max(0.14, look.y + sin(e) * d), look.z + cos(a) * cos(e) * d);
      rig.shot.fov = s.fov;
      rig.shot.roll = s.roll * this.c.sgn * RAD;
      stage.post.fx.uBars.value = rig.shot.on * (asp < 1 ? 0.5 : 0.72);
    } else if (stage.post.fx.uBars.value) stage.post.fx.uBars.value = 0;
    this.clearView(dt);
    for (const p of this.stars) if (p.nodes.spin && p.spinning) p.nodes.spin.rotation.y += sdt * 0.6;
  }
  // Các cảnh được dàn cho khung ngang. Ở khung hẹp, canh lại giữa hai quân và lùi máy vừa đủ để ai có mặt trong bố cục gốc thì không bị cắt.
  frame(s, a, e, asp, dt) {
    const m = min(1, max(0, (1.45 - asp) / 0.3));
    if (!m) return { x: 0, back: 0 };
    const ty = Math.tan(s.fov * RAD * 0.5);
    const d = s.d * (asp < 1 ? 1 + (1 - asp) * 0.8 : 1);
    let lo = 0; let hi = 0; const seen = [];
    const spot = (p) => (p && !p.disposed && p.group.visible ? p.group.position : null);
    // Quân bị ăn tan biến rồi thì vẫn giữ ô của nó trong khung để thấy trọn cú nổ.
    for (const g of this.c.focus ?? [spot(this.c.a), this.c.v && (spot(this.c.v) ?? this.c.B)]) {
      if (!g) continue;
      const dx = g.x - s.look.x; const dz = g.z - s.look.z;
      const x = dx * cos(a) - dz * sin(a);
      const deep = -(dx * sin(a) + dz * cos(a)) * cos(e);
      const k = min(1, max(0, (1.12 - abs(x) / (ty * 1.45 * max(0.5, s.d + deep))) / 0.25));
      if (!k) continue;
      lo = min(lo, (x - 0.46) * k); hi = max(hi, (x + 0.46) * k); seen.push([k, d + deep]);
    }
    let back = 0;
    for (const [k, z] of seen) back = max(back, k * ((hi - lo) / 2 / (ty * asp * 0.93) - z));
    const goal = [m * (lo + hi) * 0.5, m * min(back, s.d * 1.9)];
    const f = (this.crop ??= { x: goal[0], back: goal[1] });
    f.x += (goal[0] - f.x) * (1 - exp(-dt * 7));
    f.back += (goal[1] - f.back) * (1 - exp(-dt * (goal[1] > f.back ? 9 : 2.5)));
    return f;
  }
  // Quân nào chắn ống kính thì mờ đi.
  clearView(dt) {
    const { stage } = this;
    const on = this.shotState && stage.rig.shot.on > 0.3;
    if (!on && !this.hidden) return;
    const cam = stage.camera.position;
    const k = 1 - exp(-dt * 14);
    let left = 0;
    const targets = on ? this.stars.filter((p) => !p.disposed).map((p) => p.group.position).concat(this.c.B) : [];
    for (const p of stage.pieces) {
      if (this.stars.includes(p)) continue;
      const g = p.group.position;
      let hide = false;
      for (const t of targets) {
        const dx = t.x - cam.x; const dz = t.z - cam.z; const l2 = dx * dx + dz * dz;
        const u = ((g.x - cam.x) * dx + (g.z - cam.z) * dz) / l2;
        if (u < -0.05 || u > 0.95) continue;
        const off = hypot(cam.x + dx * u - g.x, cam.z + dz * u - g.z);
        if (hypot(g.x - cam.x, g.z - cam.z) < 1.7 && off < 1.5) { hide = true; break; }
        // Độ cao của tia nhìn khi đi qua quân này.
        const y = cam.y + (0.5 - cam.y) * u;
        if (off < 0.5 + 0.46 * u && y < p.height + 0.55) { hide = true; break; }
      }
      const f = p.fx.uFade;
      const goal = hide ? 0 : 1;
      if (f.value !== goal) { f.value += (goal - f.value) * k; if (abs(f.value - goal) < 0.02) f.value = goal; for (const m of p.meshes) m.castShadow = f.value > 0.5; stage.shadowDirty = true; }
      if (f.value < 1) left++;
    }
    this.hidden = left > 0;
  }

  // ---- Ngữ cảnh cho các màn trình diễn ----
  context(a, v, to, mode) {
    const { stage, fx } = this;
    const { tl } = stage;
    const A = V3(squarePos(a.sq)[0], 0, squarePos(a.sq)[1]);
    const T = V3(squarePos(to)[0], 0, squarePos(to)[1]);
    const B = v ? V3(v.group.position.x, 0, v.group.position.z) : T.clone();
    if (v) { const [x, z] = squarePos(v.sq); B.set(x, 0, z); }
    const dir = B.clone().sub(A); const dist = dir.length() || 1;
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, a.color ? 1 : -1);
    dir.normalize();
    const yaw = atan2(dir.x, dir.z);
    const side = V3(cos(yaw), 0, -sin(yaw));
    const full = mode === 'full';
    const self = this;
    const q = V3();
    const c = {
      a, v, A, B, T, dir, side, yaw, dist, stage, fx, tl, ease, full, mode, sgn: 1, bias: 0, V3, vec, arr, THREE,
      h: v?.height ?? 1, ah: a.height, color: a.color,
      col: a.set.conf.fx[a.color], vcol: (v ?? a).set.conf.fx[(v ?? a).color],
      get off() { return tl.fast; },
      run: (d, f, e) => tl.run(d, f, e),
      wait: (d) => tl.wait(d),
      all: (...p) => Promise.all(p),
      sfx: (n, o) => { if (!tl.fast) self.sfx(n, o); },
      // Điểm tính từ nạn nhân: d dọc hướng đánh (âm = phía người đánh), y cao, s ngang.
      at: (d = 0, y = 0, s = 0) => V3(B.x + dir.x * d + side.x * s, y, B.z + dir.z * d + side.z * s),
      near: (d) => V3(B.x - dir.x * d, 0, B.z - dir.z * d),
      push: (d, y = 0, s = 0) => [dir.x * d + side.x * s, y, dir.z * d + side.z * s],
      hitAt: (k = 0.55, d = -0.18) => V3(B.x + dir.x * d, (v?.height ?? 1) * k, B.z + dir.z * d),
      // Một điểm gắn trên quân (tọa độ cục bộ) đổi sang thế giới.
      on: (p, x, y, z, node) => { const o = node ? p.nodes[node] ?? p.rig : p.rig; o.updateWorldMatrix(true, false); return q.set(x, y, z).applyMatrix4(o.matrixWorld).clone(); },
      // Mũi vũ khí ở tay quân (đỉnh của phần tay) và vệt sáng kéo theo nó.
      tip(p, k = 1) { const n = p.set.models[p.name].arm; if (!n) return c.on(p, 0, p.height * 0.7, 0.3); const b = n.low.boundingBox; return c.on(p, (b.min.x + b.max.x) / 2, b.min.y + (b.max.y - b.min.y) * k, (b.min.z + b.max.z) / 2, 'arm'); },
      trail: (p, o = {}) => fx.trail(() => [c.tip(p, o.from ?? 0.55), c.tip(p, 1)], { a: c.col, b: '#ffffff', ...o }),
      face: (p, y, dur = 0.2, curve = ease.io2) => { const f = p.group.rotation.y; const t = turnTo(f, y); return tl.run(dur, (k) => { p.group.rotation.y = f + (t - f) * k; }, curve); },
      move(p, dst, dur, curve = ease.io2, { arc = 0, after = 0, flash, fade = 0.5, lean = 0, tick } = {}) {
        const f = p.group.position.clone(); const t = vec(dst); let last = 0;
        const r0 = p.rig.rotation.x;
        return tl.run(dur, (k, raw) => {
          p.group.position.lerpVectors(f, t, k);
          p.group.position.y = f.y + (t.y - f.y) * k + arc * 4 * raw * (1 - raw);
          if (lean) p.rig.rotation.x = r0 + lean * sin(raw * PI);
          if (after && raw - last >= 1 / after && raw < 1) { last = raw; fx.after(p, { flash: flash ?? c.col, fade, dur: 0.28 }); }
          tick?.(k, raw);
        }, curve);
      },
      // Xoay / dời / co giãn phần thân quân (r: nghiêng tới, z: nghiêng ngang).
      pose(p, o, dur, curve = ease.io2) {
        const g = p.rig; const f = { x: g.rotation.x, y: g.rotation.y, z: g.rotation.z, px: g.position.x, py: g.position.y, pz: g.position.z, sx: g.scale.x, sy: g.scale.y, sz: g.scale.z };
        const t = { ...f, ...o };
        if (o.s !== undefined) { t.sx = t.sy = t.sz = o.s; }
        if (o.sy !== undefined && o.sx === undefined) t.sx = t.sz = 1 / Math.sqrt(max(0.05, o.sy));
        return tl.run(dur, (k) => { g.rotation.set(f.x + (t.x - f.x) * k, f.y + (t.y - f.y) * k, f.z + (t.z - f.z) * k); g.position.set(f.px + (t.px - f.px) * k, f.py + (t.py - f.py) * k, f.pz + (t.pz - f.pz) * k); g.scale.set(f.sx + (t.sx - f.sx) * k, f.sy + (t.sy - f.sy) * k, f.sz + (t.sz - f.sz) * k); }, curve);
      },
      arm(p, x, dur, curve = ease.io2, y = 0, z = 0) { const m = p.nodes.arm; if (!m) return tl.wait(dur); const f = [m.rotation.x, m.rotation.y, m.rotation.z]; return tl.run(dur, (k) => m.rotation.set(f[0] + (x - f[0]) * k, f[1] + (y - f[1]) * k, f[2] + (z - f[2]) * k), curve); },
      // Nạn nhân giật lùi khi trúng đòn rồi đứng lại.
      flinch(k = 0.25, dur = 0.22) { return tl.run(dur, (t) => { v.rig.rotation.x = -k * sin(t * PI); v.rig.position.z = -k * 0.35 * sin(t * PI); }); },
      flash(p, color = '#ffffff', dur = 0.18, power = 1) { if (tl.fast) return; const col = new THREE.Color(color); const w = power > 0.75 ? 1 : 0; p.fx.uSelect.value.set(col.r, col.g, col.b, 0); if (w) p.fx.uFlash.value.set(col.r, col.g, col.b, 1); tl.run(dur, (k) => { p.fx.uSelect.value.w = 2.4 * power * (1 - k) ** 1.5; if (w) p.fx.uFlash.value.w = max(0, 1 - k * 2.5); }); },
      star: (p) => self.stars.push(p),
      hide(p) { p.group.visible = false; p.shadow = 0; },
      show(p) { p.group.visible = true; p.shadow = 1; },
      // Tia sáng nhỏ, bụi, mảnh vụn thường dùng.
      sparks: (p, o = {}) => fx.emit({ n: 26, at: p, cone: 1, speed: [2, 6], drag: 2.4, gravity: 7, life: [0.25, 0.7], size: [0.012, 0.026], stretch: 0.9, color: [c.col, '#ffffff'], shape: 'spark', glow: 4, ...o }),
      dust: (p, o = {}) => fx.emit({ n: 18, at: p, ball: 0.15, flat: 0.85, speed: [0.8, 2.4], up: 0.25, drag: 3.2, life: [0.6, 1.3], size: [0.14, 0.32], end: 2.1, color: ['#cbb893', '#a8977a'], shape: 'smoke', alpha: 0.5, spin: 0.6, ...o }),
      gather: (p, o = {}) => fx.emit({ n: 40, at: (i) => { const t = Math.random() * 6.28; const u = Math.random() * 2 - 1; const r = (o.r ?? 1) * (0.7 + 0.5 * Math.random()); const s = Math.sqrt(1 - u * u); const [x, y, z] = arr(p); return [x + cos(t) * s * r, max(0.05, y + u * r), z + sin(t) * s * r]; }, to: p, life: [0.3, 0.6], size: [0.02, 0.05], end: 0.3, color: [c.col, '#ffffff'], shape: 'glow', glow: 3, swirl: 2.5, ...o }),
      // ---- Máy quay ----
      open(o = {}, dur = 0.42) {
        if (!full) return Promise.resolve();
        self.vel = {}; self.crop = null;
        self.shotState = { az: 68, el: 14, d: 4.4, fov: 30, roll: 0, look: c.at(-0.35, 0.62), ...o };
        self.shotState.look = vec(self.shotState.look);
        self.update(0, 0, 0);
        const { shot } = stage.rig; const f = shot.on;
        return tl.run(dur, (k) => { shot.on = f + (1 - f) * k; }, ease.io3);
      },
      cut(o) { if (!full || !self.shotState) return; self.vel = {}; self.crop = null; Object.assign(self.shotState, o); if (o.look) self.shotState.look = vec(o.look); stage.rig.shot.on = 1; },
      shot(o, dur = 0.4, curve = ease.io2) {
        const s = self.shotState;
        if (!full || !s) return Promise.resolve();
        self.vel = {};
        const f = { ...s, look: s.look.clone() }; const L = o.look ? vec(o.look) : null;
        const keys = ['az', 'el', 'd', 'fov', 'roll'].filter((k) => o[k] !== undefined);
        return tl.run(dur, (k) => { for (const n of keys) s[n] = f[n] + (o[n] - f[n]) * k; if (L) s.look.lerpVectors(f.look, L, k); }, curve);
      },
      drift(o) { if (full) self.vel = o; },
      follow(p, y = 0.6, stiff = 8) { if (!full) return { stop() {} }; const j = { on: true }; const step = (dt) => { if (!j.on || !self.shotState) return; const k = 1 - exp(-dt * stiff); self.shotState.look.lerp(q.set(p.group.position.x, p.group.position.y + y, p.group.position.z), k); }; self.followers.push(step); j.stop = () => { j.on = false; self.followers = self.followers.filter((x) => x !== step); }; return j; },
      // Quân thắng về chỗ mới.
      async settle(dur = 0.34, { hop = 0.18 } = {}) {
        const g = a.group.position.clone(); const y0 = a.group.rotation.y; const y1 = turnTo(y0, a.yaw);
        a.group.visible = true; a.shadow = 1;
        const far = hypot(g.x - T.x, g.z - T.z) > 0.03;
        const r = a.rig; const R = [r.rotation.x, r.rotation.y, r.rotation.z, r.position.x, r.position.y, r.position.z]; const S = [r.scale.x, r.scale.y, r.scale.z]; const m = a.nodes.arm; const ar = m ? [m.rotation.x, m.rotation.y, m.rotation.z] : null;
        await tl.run(dur, (k, raw) => {
          a.group.position.lerpVectors(g, T, k); a.group.position.y = g.y * (1 - k) + (far ? hop * 4 * raw * (1 - raw) : 0);
          a.group.rotation.y = y0 + (y1 - y0) * k;
          r.rotation.set(R[0] * (1 - k), R[1] * (1 - k), R[2] * (1 - k)); r.position.set(R[3] * (1 - k), R[4] * (1 - k), R[5] * (1 - k)); r.scale.set(S[0] + (1 - S[0]) * k, S[1] + (1 - S[1]) * k, S[2] + (1 - S[2]) * k);
          if (m) m.rotation.set(ar[0] * (1 - k), ar[1] * (1 - k), ar[2] * (1 - k));
        }, ease.io2);
        if (far) c.sfx('place');
      },
    };
    return c;
  }

  // Chọn phía đặt máy: ít bị che nhất và gần góc nhìn hiện tại nhất.
  chooseSide(c) {
    const { stage } = this;
    const cur = stage.rig.az;
    let best = Infinity;
    for (const sgn of [1, -1]) for (const bias of [0, -22, 24]) {
      const w = c.yaw + PI + sgn * (68 + bias) * RAD;
      const cam = [c.B.x + sin(w) * 5, c.B.z + cos(w) * 5];
      let cost = abs(turnTo(0, w - cur)) * 0.9 + abs(bias) * 0.012;
      for (const p of stage.pieces) {
        if (p === c.a || p === c.v) continue;
        const g = p.group.position; const dx = cam[0] - c.B.x; const dz = cam[1] - c.B.z; const u = ((g.x - c.B.x) * dx + (g.z - c.B.z) * dz) / 25;
        if (u > 0.05 && u < 1 && hypot(c.B.x + dx * u - g.x, c.B.z + dz * u - g.z) < 0.6) cost += 0.45;
      }
      if (cost < best) { best = cost; c.sgn = sgn; c.bias = bias; }
    }
  }

  // Ăn quân. onHit được gọi khi quân bị ăn đã biến mất.
  async capture({ attacker: a, victim: v, to, mode = this.mode, force }) {
    const { stage, fx } = this;
    const { tl, rig } = stage;
    this.busy = true;
    this.skipped = false;
    this.token = null;
    this.followers = [];
    const c = (this.c = this.context(a, v, to, mode));
    this.stars = [a, v];
    for (const p of this.stars) { p.busy = true; p.drag = null; p.lift = p.liftGoal = 0; p.spinning = false; }
    this.chooseSide(c);
    await loadFinishers(a.set.id);
    const f = (force ? FINISHERS[force[0]]?.[force[1]] : null) ?? FINISHERS[a.set.id]?.[a.name];
    fx.pace = mode === 'short' ? 1.75 : 1;
    stage.scale = fx.pace;
    if (mode === 'full') this.onCinema?.(true, f);
    try {
      this.ready0(c);
      if (mode === 'off' || !f) await this.plain(c); else await f.play(c);
    } catch (e) { console.error('Lỗi màn kết liễu', e); }
    // Dọn sân khấu.
    this.followers = [];
    stage.removePiece(v); v.disposed = true;
    a.sq = to; a.calm(); a.place(to); a.busy = false;
    if (this.skipped) { fx.clear(); tl.resume(); }
    fx.pace = 1; if (fx.slowT <= 0) stage.scale = 1; else fx.slowT = min(fx.slowT, 0.05);
    this.stars = [];
    if (mode === 'full') this.onCinema?.(false, f);
    const { shot } = rig;
    if (shot.on > 0 && !this.skipped) { this.release(0.55); await stage.uiTl.wait(0.2); } else { shot.on = 0; this.shotState = null; }
    this.busy = false;
  }
  // Trả máy quay về góc của người chơi; bị hủy nếu cảnh mới bắt đầu trước khi lùi xong.
  release(dur) {
    const { rig, uiTl } = this.stage; const { shot } = rig; const s0 = shot.on; const token = (this.token = {});
    this.back = uiTl.run(dur, (k) => { if (this.token !== token) return; shot.on = s0 * (1 - k); if (k >= 1) this.shotState = null; }, ease.io3);
    return this.back;
  }
  // Đưa hai quân về tư thế đối mặt.
  ready0(c) {
    const { a, v } = c;
    const { tl } = this.stage;
    const f = a.group.position.clone();
    if (f.distanceTo(c.A) > 0.02) tl.run(0.16, (k) => a.group.position.lerpVectors(f, c.A, k), ease.io2);
    a.rig.rotation.set(0, 0, 0);
    a.group.rotation.set(0, a.group.rotation.y, 0);
    v.group.rotation.set(0, v.group.rotation.y, 0);
    v.group.position.copy(c.B);
    for (const p of [a, v]) { const s = p.nodes.spin; if (s) { const y = s.rotation.y % (PI / 2); const h = s.position.y; const h1 = p.set.models[p.name].spin.pivot[1]; tl.run(0.18, (k) => { s.rotation.y = y * (1 - k); s.position.y = h + (h1 - h) * k; }); } }
    c.face(a, c.yaw, 0.2);
    c.face(v, c.yaw + PI, 0.26);
  }
  async plain(c) {
    c.sfx('whoosh', { vol: 0.5 });
    this.fx.dissolve(c.v, 0.32, { color: c.col, power: 2.5 });
    await c.all(c.move(c.a, c.T, 0.3, ease.io2, { arc: 0.12 }), c.face(c.a, c.a.yaw, 0.3));
    c.sfx('place');
  }

  // Nước đi thường.
  async move({ piece: p, to, color, quick = false, castle = false, leap = false, fly = false }) {
    const { stage } = this;
    const { tl } = stage;
    const [x, z] = squarePos(to);
    const g = p.group;
    const f = [g.position.x, g.position.y, g.position.z];
    const dist = hypot(x - f[0], z - f[2]);
    p.drag = null; p.liftGoal = 0;
    if (dist < 0.05 && f[1] < 0.05) { p.place(to); this.sfx('place'); return; }
    p.busy = true;
    const dropped = dist < 0.75 && f[1] > 0.12;
    const hop = p.name === 'knight' || castle || leap;
    const dur = quick ? 0.12 : dropped ? 0.13 : fly ? 0.85 + dist * 0.03 : min(0.52, 0.24 + dist * 0.05) * (hop ? 1.15 : 1);
    if (!quick && !dropped) this.sfx(fly ? 'whoosh' : hop ? 'jump' : 'slide', { vol: fly ? 0.8 : 0.5 });
    const high = fly ? 2.3 : castle || leap ? 1.7 : 1.15; const puff = (o) => this.fx.emit({ ball: 0.16, speed: [0.1, 0.5], drag: 2, life: [0.45, 0.95], size: [0.1, 0.2], end: 1.9, color: ['#ffffff', '#fff3d2', '#dcebff'], shape: 'puff', add: false, ...o });
    if (fly && !quick) { puff({ n: 16, at: [f[0], 0.1, f[2]], flat: 0.9, speed: [0.5, 1.4] }); this.fx.ring([f[0], 0, f[2]], { r: 1.1, a: '#ffe29a', b: '#ffffff' }); }
    const yaw = p.yaw; const toward = atan2(x - f[0], z - f[2]);
    const lean = [sin(toward - yaw), cos(toward - yaw)];
    await tl.run(dur, (k, raw) => {
      g.position.set(f[0] + (x - f[0]) * k, f[1] * (1 - k) + (dropped ? 0 : (hop ? high : 0.13) * 4 * raw * (1 - raw)), f[2] + (z - f[2]) * k);
      const s = dropped ? 0 : sin(raw * PI) * cos(raw * PI * 0.5) * (hop ? 0.42 : 0.2);
      p.rig.rotation.set(lean[1] * s, fly ? raw * PI * 2 : 0, -lean[0] * s);
      if (fly && !quick && raw > 0.04 && raw < 0.94) puff({ n: 3, ball: 0.3, at: [g.position.x, g.position.y - 0.02, g.position.z] });
    }, dropped ? ease.in2 : ease.io2);
    p.busy = false; p.calm(); p.place(to);
    p.rig.scale.set(1.05, 0.92, 1.05); tl.run(0.16, (k) => p.rig.scale.set(1.05 - 0.05 * k, 0.92 + 0.08 * k, 1.05 - 0.05 * k), ease.out2);
    this.sfx('place');
    if (!quick) landing(this.fx, p, [x, 0, z], hop ? 1 : 0.4);
  }
  // Quân xuất hiện giữa ván: bên Đen trồi lên trong khói tím, bên Trắng đáp xuống trong mây vàng.
  async summon({ type, color, sq, quick = false }) {
    const { stage, fx } = this; const { tl } = stage; if (stage.pieceAt(sq)) return; const p = stage.addPiece(type, color, sq); if (quick) return;
    const [x, z] = squarePos(sq); const P = [x, 0, z]; const f = p.fx.uFlash.value; p.busy = true; const a = color ? '#8f35ff' : '#ffcf4a'; const c = new THREE.Color(a).multiplyScalar(1.5); f.set(c.r, c.g, c.b, 1);
    this.sfx(color ? 'portal' : 'shimmer'); if (color) fx.portal(P, { r: 0.62, life: 1.15, a, b: '#ffd6ff' }); else fx.pillar(P, { r: 0.4, h: 4, dur: 1.1, a, b: '#ffffff', power: 1.3 });
    fx.emit({ n: 26, at: [x, color ? 0.1 : 0.5, z], ball: 0.25, up: color ? 0.9 : 0.2, speed: [0.3, 1.1], drag: 1.8, life: [0.6, 1.2], delay: [0, 0.35], size: [0.1, 0.24], end: 1.9, color: color ? ['#5a1d9c', '#2a1038', '#8f35ff'] : ['#ffffff', '#fff0c4', '#ffe08a'], shape: 'puff', alpha: 0.75, add: false });
    await tl.run(0.62, (k) => { p.rig.scale.setScalar(0.15 + 0.85 * k); p.rig.position.y = color ? -0.25 * (1 - k) : 1.7 * (1 - k); p.rig.rotation.y = (1 - k) * (color ? 3 : -7); f.w = 1 - k; }, ease.out3);
    p.busy = false; p.calm(); p.place(sq); this.sfx('place'); landing(fx, p, P, 0.8); fx.ring(P, { r: 1.2, a, b: '#ffffff' });
  }
  // Vua đi hai ô, xe nhảy qua đầu vua.
  async castle({ king, rook, kingTo, rookTo }) { this.sfx('castle'); await Promise.all([this.move({ piece: king, to: kingTo }), this.move({ piece: rook, to: rookTo, castle: true })]); }

  // Phong cấp: tốt tan trong cột sáng, quân mới hiện ra.
  async promote({ pawn, type }) {
    const { stage } = this;
    const { tl, rig } = stage;
    this.busy = true; this.skipped = false;
    this.token = null; this.followers = [];
    pawn.busy = true; pawn.drag = null; pawn.lift = pawn.liftGoal = 0; this.stars = [pawn];
    const full = this.mode === 'full';
    const c = (this.c = this.context(pawn, null, pawn.sq, full ? 'full' : 'short'));
    c.yaw = pawn.yaw; c.sgn = turnTo(0, rig.az - pawn.yaw - PI) >= 0 ? 1 : -1;
    if (full) this.onCinema?.(true, null);
    let q;
    try { q = await promotePlay({ stage, fx: this.fx, tl, ease, pawn, type, c, sfx: (n, o) => { if (!tl.fast) this.sfx(n, o); }, quick: this.mode === 'off' }); } catch (e) { console.error(e); }
    if (!q) { const { color, sq } = pawn; stage.removePiece(pawn); q = stage.addPiece(type, color, sq); }
    q.calm(); q.busy = false;
    if (full) this.onCinema?.(false, null);
    if (this.skipped) { this.fx.clear(); tl.resume(); rig.shot.on = 0; this.shotState = null; } else if (rig.shot.on > 0) { this.release(0.55); await stage.uiTl.wait(0.2); }
    this.stars = [];
    this.busy = false;
    return q;
  }

  // Chiếu bí: máy quay lia tới vua thua, vua lung lay rồi gục ngã.
  async mate({ king, by, title = 'CHIẾU BÍ!' }) {
    const { stage } = this;
    const { tl, rig } = stage;
    if (this.back) await this.back;
    this.busy = true; this.skipped = false;
    this.token = null;
    this.followers = [];
    king.busy = true; this.stars = [king]; king.spinning = false;
    const full = this.mode !== 'off';
    const from = by ?? king;
    const c = (this.c = this.context(from === king ? king : by, king, king.sq, full ? 'full' : 'off'));
    // Quay vào mặt vua, chếch về phía người xem.
    c.yaw = king.yaw; c.sgn = turnTo(0, stage.rig.az - king.yaw) >= 0 ? -1 : 1; c.bias = 0; c.focus = [king.group.position];
    this.onCinema?.(true, null);
    try { await matePlay(c, king, title); } catch (e) { console.error(e); }
    if (this.skipped) { this.fx.clear(); tl.resume(); }
    king.busy = true; // vua nằm yên trên bàn
    this.onCinema?.(false, null);
    if (this.skipped) { rig.shot.on = 0; this.shotState = null; } else await this.release(0.9);
    this.stars = [];
    this.busy = false;
  }

  clear() { this.token = null; this.fx.clear(); this.fx.pace = 1; this.stage.scale = 1; this.stage.tl.skip(); this.stage.tl.resume(); this.shotState = null; this.stage.rig.shot.on = 0; this.busy = false; this.stars = []; for (const p of this.stage.pieces) { p.fx.uFade.value = 1; for (const m of p.meshes) m.castShadow = true; } this.hidden = false; }
}
