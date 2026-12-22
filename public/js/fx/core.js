// Bộ máy hiệu ứng: quản lý mọi vật thể tạm thời, hạt, ánh chớp, rung lắc, làm chậm thời gian.
import * as THREE from '../../vendor/three.js';
import { Particles } from './particles.js';
import { merged, fracture, samplePoints } from './fracture.js';
import { makeMaterial, MATERIALS } from './materials.js';
import { createPieceMaterial, createOutlineMaterial, compilePalette } from '../scene/piece-material.js';
import { Builder, smoothed } from '../scene/builder.js';
import { ease } from '../scene/timeline.js';
import { PROPS } from './props.js';

const { PI, sin, cos, max, min, random } = Math;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const arr = (p) => (Array.isArray(p) ? p : [p.x, p.y, p.z]);
export const vec = (p) => (Array.isArray(p) ? new THREE.Vector3(...p) : p.clone());
const _s = new THREE.Vector3();
const G = {
  quad: new THREE.PlaneGeometry(2, 2),
  ground: new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2),
  tube: new THREE.CylinderGeometry(1, 1, 1, 44, 1, true).translate(0, 0.5, 0),
  ball: new THREE.IcosahedronGeometry(1, 14),
  strip: (() => { const g = new THREE.PlaneGeometry(2, 2, 1, 28); return g; })(),
  cube: new THREE.BoxGeometry(1, 1, 1),
};

// Bản sao hình ảnh của một quân cờ để cắt, làm vỡ, làm dư ảnh... mà không đụng tới quân thật.
export class Ghost {
  constructor(piece, { low = false, shards = 0, shadow = false, flash, fade = 1 } = {}) {
    const { set } = piece;
    const { conf } = set;
    const nodes = set.models[piece.name];
    this.piece = piece;
    this.mat = createPieceMaterial({ palette: set.palettes[piece.color], style: conf.style, rim: conf.rim[piece.color], rimPower: conf.rimPower, edge: conf.edge, high: set.high, shards: shards > 0 });
    this.fx = this.mat.fx;
    const geo = shards ? fracture(nodes, shards) : merged(nodes, low);
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.group = new THREE.Group();
    this.rig = new THREE.Group();
    this.group.add(this.rig);
    this.rig.add(this.mesh);
    if (conf.outline && !shards) { this.line = createOutlineMaterial({ width: conf.outline, fx: this.fx }); this.mesh.add(new THREE.Mesh(geo, this.line)); }
    this.copy(piece);
    if (flash) this.fx.uFlash.value.set(...new THREE.Color(flash).toArray(), 1);
    this.fx.uFade.value = fade;
  }
  copy(p) { for (const k of ['group', 'rig']) { this[k].position.copy(p[k].position); this[k].quaternion.copy(p[k].quaternion); this[k].scale.copy(p[k].scale); } this.group.visible = true; }
  // Đổi vectơ thế giới sang hệ cục bộ của quân.
  toLocal(v) { const q = this.group.quaternion.clone().multiply(this.rig.quaternion).invert(); return vec(v).applyQuaternion(q); }
  dispose() { this.group.removeFromParent(); this.mat.dispose(); this.line?.dispose(); }
}

export class Fx {
  constructor(stage) {
    this.stage = stage;
    this.root = new THREE.Group();
    stage.root.add(this.root);
    this.particles = new Particles(stage.q === 0 ? 2600 : 6000);
    this.root.add(this.particles.mesh);
    this.lamp = new THREE.PointLight('#ffffff', 0, 14, 1.5);
    stage.scene.add(this.lamp);
    this.live = new Set();
    this.env = [];
    this.gentle = false;
    this.slowT = 0;
    this.pace = 1;
    this.base = {};
    this.texts = new Map();
  }
  get off() { return this.stage.tl.fast; }
  get density() { return [0.45, 0.7, 1, 1.25][this.stage.q]; }

  // ---- Vòng đời ----
  spawn(obj, life, update, { end, keep } = {}) {
    if (this.off) { if (!keep) dispose(obj); return { obj, stop() {}, dead: true }; }
    this.root.add(obj);
    const j = { obj, t: 0, life, update, end, stop: (fade) => { if (fade) { j.life = min(j.life, j.t + fade); } else this.kill(j); } };
    this.live.add(j);
    update?.(0, 0, 0);
    return j;
  }
  kill(j) { if (!this.live.delete(j)) return; j.dead = true; j.end?.(); j.obj.removeFromParent(); dispose(j.obj); }
  update(sdt, time, dt) {
    this.particles.update(sdt);
    for (const j of [...this.live]) { j.t += sdt; const k = j.life === Infinity ? 0 : min(1, j.t / j.life); j.update?.(k, j.t, sdt); if (k >= 1) this.kill(j); }
    if (this.lampT > 0) { this.lampT -= sdt; this.lamp.intensity = this.lampP * max(0, this.lampT / this.lampD) ** 1.5; } else this.lamp.intensity = 0;
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.stage.scale = this.pace; }
    this.screen(dt);
  }
  clear() {
    for (const j of [...this.live]) this.kill(j);
    this.particles.clear();
    this.env = [];
    this.lampT = 0; this.lamp.intensity = 0;
    this.slowT = 0; this.stage.scale = this.pace; this.stage.freeze = 0;
    this.stage.rig.trauma = 0;
    this.screen(0);
  }

  // ---- Màn hình ----
  pulse(name, peak, dur, curve = (k) => (1 - k) ** 2, extra) { if (this.off) return; this.env.push({ name, peak, dur, t: 0, curve, extra }); }
  screen(dt) {
    const f = this.stage.post.fx;
    const top = { uChroma: 0, uRadial: 0, uSpeed: 0, uImpact: 0, uDesat: 0, uWarp: 0, uFlash: 0 };
    for (const e of this.env) { e.t += dt; const k = min(1, e.t / e.dur); const v = e.peak * e.curve(k); if (v > top[e.name]) { top[e.name] = v; e.extra?.(f, k); } }
    this.env = this.env.filter((e) => e.t < e.dur);
    for (const n of ['uChroma', 'uRadial', 'uSpeed', 'uImpact', 'uDesat']) f[n].value = max(top[n], this.base[n] ?? 0);
    f.uWarp.value.w = top.uWarp;
    if (!this.stage.fading) f.uFlash.value.w = top.uFlash;
  }
  focus(p) { const [x, y] = this.stage.project(arr(p)); this.stage.post.fx.uFocus.value.set(x, y); }
  flash(color = '#ffffff', a = 0.8, dur = 0.25) { const c = new THREE.Color(color).convertLinearToSRGB(); this.pulse('uFlash', a * (this.gentle ? 0.25 : 1), dur, (k) => 1 - k, (f) => { f.uFlash.value.x = c.r; f.uFlash.value.y = c.g; f.uFlash.value.z = c.b; }); }
  impact(dur = 0.07, a = '#000000', b = '#ffffff') { if (this.gentle) return; const f = this.stage.post.fx; f.uImpactA.value.set(a).convertLinearToSRGB(); f.uImpactB.value.set(b).convertLinearToSRGB(); this.pulse('uImpact', 1, dur, () => 1); }
  speed(v = 0.6, dur = 0.4, color = '#ffffff') { this.stage.post.fx.uSpeedColor.value.set(color).convertLinearToSRGB(); this.pulse('uSpeed', v, dur, (k) => 1 - k * k); }
  chroma(v = 0.6, dur = 0.4) { this.pulse('uChroma', v, dur); }
  radial(v = 0.6, dur = 0.4, at) { if (at) this.focus(at); this.pulse('uRadial', v, dur); }
  desat(v = 0.8, dur = 0.5) { this.pulse('uDesat', v, dur, (k) => (k < 0.8 ? 1 : (1 - k) * 5)); }
  warp(at, power = 1, dur = 0.6) { const [x, y] = this.stage.project(arr(at)); this.pulse('uWarp', power, dur, (k) => (1 - k), (f, k) => { f.uWarp.value.x = x; f.uWarp.value.y = y; f.uWarp.value.z = k * 0.95; }); }
  shake(v = 0.5) { if (!this.off && !this.gentle) this.stage.rig.shake(v); }
  stop(sec = 0.07) { if (!this.off) this.stage.freeze = max(this.stage.freeze ?? 0, sec / this.pace); }
  slow(scale = 0.3, dur = 0.5) { if (this.off) return; this.stage.scale = scale * this.pace; this.slowT = dur / this.pace; }
  light(at, color = '#ffffff', power = 30, dur = 0.4) { if (this.off) return; this.lamp.position.set(...arr(at)); this.lamp.position.y += 0.45; this.lamp.color.set(color); this.lampP = power * 0.42; this.lampT = this.lampD = dur; }
  // Gộp các phản hồi khi va chạm: khựng hình, rung, chớp sáng.
  hit(at, { power = 0.6, color = '#ffffff', stop = 0.07, flash = 0.35, chroma = 0.5 } = {}) { this.stop(stop); this.shake(power); if (flash) this.flash(color, flash, 0.16); if (chroma) this.chroma(chroma, 0.35); this.light(at, color, 26 * power + 8, 0.35); }

  emit(o) { if (this.off) return; this.particles.emit({ ...o, at: typeof o.at === 'function' ? o.at : arr(o.at), to: o.to ? arr(o.to) : undefined, dir: o.dir ? arr(o.dir) : undefined, n: max(1, (o.n ?? 1) * (o.n > 3 ? this.density : 1)) }); }

  // ---- Hình cơ bản ----
  mesh(geo, name, conf) { const m = new THREE.Mesh(geo, makeMaterial(name, conf)); m.renderOrder = 10; m.frustumCulled = false; m.userData.fx = true; return m; }
  ring(at, { r = 1.7, dur = 0.55, a = '#ffffff', b = '#ffffff', power = 2, style = 0, y = 0.03, add, dir } = {}) {
    const m = this.mesh(G.ground, 'ring', { a, b, power, p: [style, 0, 0, 0], add: add ?? (style === 2 ? 0 : 1) });
    m.position.set(...arr(at)); m.position.y += y; m.scale.setScalar(r); if (dir) m.quaternion.setFromUnitVectors(V3(0, 1, 0), vec(dir).normalize());
    return this.spawn(m, dur, (k) => { m.material.uniforms.uK.value = ease.out3(k); });
  }
  glow(at, { r = 1, dur = 0.5, a = '#ffffff', b, power = 2, flat = true, curve = (k) => (1 - k) ** 2 } = {}) {
    const m = this.mesh(flat ? G.ground : G.quad, 'glow', { a, b: b ?? a, power });
    m.position.set(...arr(at)); if (flat) m.position.y += 0.025; m.scale.setScalar(r);
    return this.spawn(m, dur, (k) => { m.material.uniforms.uK.value = curve(k); if (!flat) m.quaternion.copy(this.stage.camera.quaternion); });
  }
  // Loá sáng điện ảnh: lõi trắng với tia ngang dài và tia dọc ngắn.
  flare(at, { r = 1.4, dur = 0.4, a = '#ffffff', b = '#ffffff', power = 2.2, turn = 0, v = 0.55, d = 0.5 } = {}) {
    const m = this.mesh(G.quad, 'flare', { a, b, power, p: [turn, v, d, 0] }); m.renderOrder = 16; const p = vec(at);
    return this.spawn(m, dur, (k) => { m.position.copy(p); m.quaternion.copy(this.stage.camera.quaternion); m.scale.setScalar(r * (0.75 + 0.35 * ease.out3(k))); m.material.uniforms.uK.value = min(1, k * 12) * (1 - k) ** 1.7; });
  }
  // Bóng đen lan dưới đất báo hiệu vật nặng sắp rơi.
  shadow(at, { r0 = 1.6, r1 = 0.7, dur = 0.6, alpha = 0.75 } = {}) {
    const m = this.mesh(G.ground, 'glow', { a: '#000000', b: '#000000', add: 0, p: [1, 0, 0, 0] });
    m.position.set(...arr(at)); m.position.y += 0.02; m.renderOrder = 5;
    return this.spawn(m, dur, (k) => { m.material.uniforms.uK.value = alpha * k; m.scale.setScalar(r0 + (r1 - r0) * k); });
  }
  pillar(at, { r = 0.5, h = 6, dur = 1, a = '#ffffff', b = '#ffffff', power = 2.4, speed = 2.2, density = 7, grow = 0.18, r1 } = {}) {
    const g = new THREE.Group();
    const parts = [1, 0.55].map((s, i) => { const m = this.mesh(G.tube, 'pillar', { a: i ? b : a, b, power: power * (i ? 1.3 : 0.8), p: [speed * (1 + i * 0.6), density, 0, 0] }); m.userData.s = s; g.add(m); return m; });
    g.position.set(...arr(at));
    return this.spawn(g, dur, (k, t) => { const open = ease.out3(min(1, t / grow)); const env = min(1, t / grow) * (k > 0.7 ? 1 - ((k - 0.7) / 0.3) ** 2 : 1); const w = (r + ((r1 ?? r) - r) * k) * open * (k > 0.8 ? 1 - (k - 0.8) * 3 : 1); for (const m of parts) { m.material.uniforms.uK.value = env; m.scale.set(w * m.userData.s, h, w * m.userData.s); } });
  }
  beam(from, to, { w = 0.12, dur = 0.4, a = '#ffffff', b = '#ffffff', power = 2.4, style = 0, taper = 0, noise = 3, curve = (k) => 1 - k * k, width, add } = {}) {
    const m = this.mesh(G.strip, 'beam', { a, b, power, p: [style, taper, noise, 0], add: add ?? (style ? 0 : 1) });
    const u = m.material.uniforms;
    return this.spawn(m, dur, (k, t) => { u.uFrom.value.set(...arr(typeof from === 'function' ? from(k, t) : from)); u.uTo.value.set(...arr(typeof to === 'function' ? to(k, t) : to)); u.uK.value = curve(k); u.uWidth.value = w * (width ? width(k, t) : 1); });
  }
  // Nhát chém thẳng xuyên qua điểm at theo hướng dir.
  cut(at, dir, { len = 2.4, w = 0.05, dur = 0.35, a = '#ffffff', b = '#ffffff', power = 3, style = 0 } = {}) {
    const c = vec(at); const d = vec(dir).normalize().multiplyScalar(len);
    return this.beam((k) => c.clone().addScaledVector(d, -min(1, 1)).toArray(), (k) => c.clone().addScaledVector(d, min(1, k * 7) * 2 - 1).toArray(), { w, dur, a, b, power, style, taper: 1, noise: 2, width: (k) => (k < 0.2 ? 1 : 1 - (k - 0.2) / 0.8) });
  }
  slash(at, { r = 1, yaw, pitch = 0, roll = 0, sweep = 4.2, tail = 0.6, thick = 0.5, style = 0, dur = 0.3, a = '#ffffff', b = '#ffffff', power = 2.6, face = false, add } = {}) {
    const m = this.mesh(G.quad, 'slash', { a, b, power, p: [sweep, tail, thick, style], add: add ?? (style ? 0 : 1) });
    m.position.set(...arr(at)); m.scale.setScalar(r);
    if (face) { m.quaternion.copy(this.stage.camera.quaternion); m.rotateX(pitch); m.rotateY(yaw ?? 0); m.rotateZ(roll); } else { m.rotation.order = 'YXZ'; m.rotation.set(pitch, yaw ?? 0, roll); }
    return this.spawn(m, dur, (k) => { m.material.uniforms.uK.value = ease.out2(k); });
  }
  decal(at, { r = 1, kind = 'crack', life = 1.6, a = '#ffb04a', b = '#ffffff', power = 1, hot = 0, grow = 0.16, out = 0.5, detail = 0.4, y = 0.012, turn = random() * 6 } = {}) {
    const id = { crack: 0, scorch: 1, ink: 2, circle: 3, target: 4, pixel: 5 }[kind];
    const m = this.mesh(G.ground, 'decal', { a, b, power, p: [id, 0, detail, hot], add: id >= 3 ? 1 : 0 });
    m.position.set(...arr(at)); m.position.y += y; m.scale.setScalar(r); m.rotation.y = turn; m.renderOrder = 6;
    const u = m.material.uniforms;
    return this.spawn(m, life, (k, t) => { u.uP.value.y = ease.out3(min(1, t / grow)); u.uK.value = min(1, (life - t) / out); u.uP.value.w = hot * max(0, 1 - t / (life * 0.75)); });
  }
  portal(at, { r = 0.75, life = 1.6, a = '#46a0ff', b = '#ffffff', power = 1.6, open = 0.25, close = 0.25, y = 0.02, look } = {}) {
    const m = this.mesh(look ? G.quad : G.ground, 'portal', { a, b, power });
    m.position.set(...arr(at)); m.position.y += y; m.scale.setScalar(r); if (look) m.lookAt(...arr(look));
    return this.spawn(m, life, (k, t) => { m.material.uniforms.uK.value = ease.out3(min(1, t / open)) * min(1, max(0, (life - t) / close)); });
  }
  hole(at, { r = 1.4, life = 1.2, a = '#7a4dff', b = '#ffffff', power = 1.8, curve = (k) => (k < 0.2 ? ease.back(k / 0.2) : k > 0.88 ? 1 - (k - 0.88) / 0.12 : 1) } = {}) {
    const m = this.mesh(G.quad, 'hole', { a, b, power }); m.renderOrder = 14; const p = vec(at);
    return this.spawn(m, life, (k) => { m.position.copy(p); m.quaternion.copy(this.stage.camera.quaternion); m.scale.setScalar(r); m.material.uniforms.uK.value = max(0, curve(k)); });
  }
  shell(at, { r0 = 0.2, r1 = 1, dur = 0.5, a = '#ffffff', b = '#ffffff', power = 1.6, style = 0, curve = ease.out3, cut = 0.75, sy = 1, add } = {}) {
    const m = this.mesh(G.ball, 'shell', { a, b, power, p: [style, 0, 0, 0], add: add ?? (style === 0 ? 1 : style === 1 ? 0.35 : 0), k: 1 });
    m.position.set(...arr(at));
    return this.spawn(m, dur, (k) => { const s = r0 + (r1 - r0) * curve(k); m.scale.set(s, s * sy, s); m.material.uniforms.uP.value.y = k * cut; m.material.uniforms.uK.value = 1 - k ** 3; });
  }
  star(at, { r = 0.9, points = 11, depth = 0.42, inner = 0.62, a = '#ffffff', b = '#ffd21f', dur = 0.35, turn = random() * 6, spin = 0.6, curve } = {}) {
    const m = this.mesh(G.quad, 'burst', { a, b, p: [points, depth, inner, turn] }); m.position.set(...arr(at)); m.renderOrder = 16;
    return this.spawn(m, dur, (k, t) => { m.scale.setScalar(max(0.001, r * (curve ? curve(k) : k < 0.25 ? ease.back(k / 0.25) : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1))); m.material.uniforms.uP.value.w = turn + t * spin; });
  }
  // Tia sét gấp khúc, đổi hình liên tục.
  bolt(from, to, { dur = 0.45, w = 0.06, a = '#7fc4ff', b = '#ffffff', power = 2, jag = 0.16, branches = 3, style = 0, step = 0.045 } = {}) {
    const N = 13; const lines = 1 + branches; const g = new THREE.BufferGeometry();
    const pos = new Float32Array(lines * N * 6); const dir = new Float32Array(lines * N * 8); const idx = [];
    for (let l = 0; l < lines; l++) for (let i = 0; i < N - 1; i++) { const o = (l * N + i) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(dir, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, makeMaterial('bolt', { a, b, power, p: [style, 0, 0, 0] })); m.frustumCulled = false; m.renderOrder = 15; m.userData.own = true;
    const path = (p, q, amp) => { const pts = []; const side = V3().subVectors(q, p); const len = side.length(); for (let i = 0; i < N; i++) { const t = i / (N - 1); const e = sin(t * PI) ** 0.6; const v = p.clone().lerp(q, t); if (style) { v.x += (random() - 0.5) * amp * len * e * 1.6; v.z += (random() - 0.5) * amp * len * e; } else { v.x += (random() - 0.5) * amp * len * e; v.y += (random() - 0.5) * amp * len * e * 0.5; v.z += (random() - 0.5) * amp * len * e; } pts.push(v); } return pts; };
    const put = (l, pts, w0, w1) => pts.forEach((p, i) => { const q = pts[min(N - 1, i + 1)]; const o = pts[max(0, i - 1)]; const d = V3().subVectors(q, o); const k = (l * N + i) * 2; const ww = w0 + (w1 - w0) * (i / (N - 1)); for (const s of [0, 1]) { pos.set([p.x, p.y, p.z], (k + s) * 3); dir.set([d.x, d.y, d.z, s ? ww : -ww], (k + s) * 4); } });
    let next = 0;
    return this.spawn(m, dur, (k, t) => {
      if (t >= next) { next = t + step; const A = vec(typeof from === 'function' ? from() : from); const B = vec(typeof to === 'function' ? to() : to); const main = path(A, B, jag); put(0, main, w, w * 0.7); const L = A.distanceTo(B); for (let l = 1; l < lines; l++) { const s = main[2 + Math.floor(random() * (N - 5))]; const e = s.clone().add(V3((random() - 0.5) * L * 0.5, -random() * L * 0.28, (random() - 0.5) * L * 0.5)); put(l, path(s, e, jag * 1.2), w * 0.5, 0.004); } g.attributes.position.needsUpdate = true; g.attributes.aD.needsUpdate = true; }
      m.material.uniforms.uK.value = (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4) * (0.75 + 0.25 * Math.sign(sin(t * 70)));
    });
  }
  // Vệt đuôi kéo theo hai điểm chuyển động (mũi kiếm, đầu búa...). get() -> [gốc, mũi]
  trail(get, { dur = 0.22, a = '#ffffff', b = '#ffffff', power = 1.8, style = 0, life = 6, N = 22 } = {}) {
    const g = new THREE.BufferGeometry(); const pos = new Float32Array(N * 6); const uv = new Float32Array(N * 4); const idx = [];
    for (let i = 0; i < N - 1; i++) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, makeMaterial('trail', { a, b, power, p: [style, 0, 0, 0], add: style ? 0 : 1, k: 1 })); m.frustumCulled = false; m.renderOrder = 12; m.userData.own = true;
    const hist = []; let on = true;
    const j = this.spawn(m, life, (k, t) => {
      if (on) { const [p, q] = get(); hist.push([arr(p).slice(), arr(q).slice(), t]); }
      while (hist.length > 1 && t - hist[0][2] > dur) hist.shift();
      if (!on && hist.length < 2) { this.kill(j); return; }
      for (let i = 0; i < N; i++) { const f = (i / (N - 1)) * max(0, hist.length - 1); const a0 = hist[Math.floor(f)]; const a1 = hist[min(hist.length - 1, Math.floor(f) + 1)]; if (!a0) continue; const e = f % 1; const age = 1 - (t - (a0[2] + (a1[2] - a0[2]) * e)) / dur; for (let c = 0; c < 3; c++) { pos[i * 6 + c] = a0[0][c] + (a1[0][c] - a0[0][c]) * e; pos[i * 6 + 3 + c] = a0[1][c] + (a1[1][c] - a0[1][c]) * e; } uv[i * 4] = uv[i * 4 + 2] = max(0, age); uv[i * 4 + 1] = 0; uv[i * 4 + 3] = 1; }
      g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true;
    });
    return { stop: () => { on = false; }, job: j };
  }
  // Chữ bật lên giữa trận.
  text(str, at, { size = 1, color = '#ffe14a', stroke = '#15101f', font = "'Bangers', 'Be Vietnam Pro', sans-serif", weight = 400, dur = 1, rise = 0.25, rot = -0.08, glow, second, star, starColor = '#ff3b5c', pop = true } = {}) {
    if (this.off) return null;
    const key = [str, color, stroke, font, weight, glow, second, star, starColor].join('|');
    let tex = this.texts.get(key);
    if (!tex) { tex = drawText(str, { color, stroke, font, weight, glow, second, star, starColor }); this.texts.set(key, tex); }
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, transparent: true, fog: false, rotation: rot }));
    m.userData.shared = true; m.renderOrder = 60;
    const p = vec(at); const cam = this.stage.camera; const tall = cam.position.distanceTo(p) * Math.tan((cam.fov * PI) / 360) * 2; const asp = tex.image.width / tex.image.height; const h = min(size * 0.12 * tall, (tall * cam.aspect * 0.92) / asp); // không rộng quá khung hình
    return this.spawn(m, dur, (k, t) => { const s = h * (pop ? (t < 0.16 ? ease.back(t / 0.16) * (1 + 0.25 * (1 - t / 0.16)) : 1) : 1) * (k > 0.85 ? 1 - (k - 0.85) * 2 : 1); m.scale.set(s * asp, s, 1); m.position.copy(p); m.position.y += rise * ease.out2(k); this.inView(m.position, h * asp * 0.5, h * 0.5); m.material.rotation = rot + (pop && t < 0.3 ? sin(t * 60) * 0.05 * (1 - t / 0.3) : 0); m.material.opacity = k > 0.85 ? (1 - k) / 0.15 : 1; });
  }

  // Giữ một điểm nằm trọn trong khung hình (chừa hai dải đen điện ảnh).
  inView(p, hw = 0, hh = 0) {
    const cam = this.stage.camera; cam.updateMatrixWorld(); p.applyMatrix4(cam.matrixWorldInverse);
    const y = Math.tan((cam.fov * PI) / 360) * -p.z; const ly = max(0, y * 0.84 - hh); const lx = max(0, y * cam.aspect * 0.97 - hw);
    p.y = max(-ly, min(ly, p.y)); p.x = max(-lx, min(lx, p.x)); return p.applyMatrix4(cam.matrixWorld);
  }

  // ---- Đạo cụ dựng sẵn ----
  prop(name, { life = Infinity, update, style, palette, shadow = true, end } = {}) {
    const def = PROPS[name];
    const st = style ?? def.style ?? 'pbr';
    def.cache ??= {};
    if (!def.geo) { const b = new Builder(); def.build(b, THREE); def.geo = b.geometry(); }
    const pal = palette ? (palette.uPal ? palette : (def.cache[JSON.stringify(palette)] ??= compilePalette(palette))) : (def.pal ??= compilePalette(def.palette));
    const mat = createPieceMaterial({ palette: pal, style: st, high: this.stage.quality.high, rim: def.rim ?? '#ffffff', rimPower: def.rimPower ?? 0.3, edge: 0 });
    const m = new THREE.Mesh(def.geo, mat);
    m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; m.userData.sharedGeo = true;
    if (st === 'toon') { def.soft ??= smoothed(def.geo); const o = new THREE.Mesh(def.soft, createOutlineMaterial({ width: def.outline ?? 0.02, fx: mat.fx })); o.userData.sharedGeo = true; m.add(o); }
    const g = new THREE.Group(); g.add(m);
    g.fx = mat.fx; g.mesh = m;
    const j = this.spawn(g, life, update ? (k, t, dt) => update(g, k, t, dt) : null, { end });
    g.job = j; g.stop = (f) => j.stop(f);
    return g;
  }

  // Tấm nhãn có chữ để dán lên đạo cụ.
  label(str, w, h, { bg = '#fff6d8', color = '#1a1626', font = "'Bangers', sans-serif", border = '#1a1626' } = {}) {
    const key = `label|${str}|${bg}|${color}|${font}`; let t = this.texts.get(key);
    if (!t) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round((512 * h) / w); const g = cv.getContext('2d'); g.fillStyle = border; g.fillRect(0, 0, 512, cv.height); g.fillStyle = bg; g.fillRect(14, 14, 484, cv.height - 28); g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; let z = cv.height * 0.8; g.font = `${z}px ${font}`; const mw = g.measureText(str).width; if (mw > 440) { z *= 440 / mw; g.font = `${z}px ${font}`; } g.fillText(str, 256, cv.height * 0.54); t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; this.texts.set(key, t); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide })); m.userData.own = true; return m;
  }
  // Bầy đạo cụ giống nhau (kiếm, mảnh...) vẽ bằng một lệnh. update(item, i, k, t, dt) chỉnh p / q / s của từng món.
  swarm(name, n, { life = Infinity, update, palette, style, end, shadow = false } = {}) {
    const g = this.prop(name, { life, palette, style, end, shadow });
    const src = g.mesh; const im = new THREE.InstancedMesh(src.geometry, src.material, n);
    im.frustumCulled = false; im.castShadow = shadow; im.userData.sharedGeo = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.remove(src); g.add(im); g.mesh = im;
    const items = Array.from({ length: n }, (_, i) => ({ i, p: V3(), q: new THREE.Quaternion(), s: 1 })); const mt = new THREE.Matrix4(); const sc = V3();
    const step = (k, t, dt) => { items.forEach((it) => { update(it, it.i, k, t, dt); mt.compose(it.p, it.q, sc.setScalar(max(0.0001, it.s))); im.setMatrixAt(it.i, mt); }); im.instanceMatrix.needsUpdate = true; };
    if (!g.job.dead) { g.job.update = step; step(0, 0, 0); }
    g.items = items;
    return g;
  }

  // ---- Tác động lên quân cờ ----
  ghost(piece, life = Infinity, update, opt) {
    const h = new Ghost(piece, opt);
    const j = this.spawn(h.group, life, update ? (k, t, dt) => update(h, k, t, dt) : null);
    h.group.userData.ghost = h; h.job = j; h.stop = (f) => j.stop(f);
    if (this.off) h.dispose();
    return h;
  }
  // Dư ảnh mờ dần để lại sau chuyển động nhanh.
after(piece, { dur = 0.3, flash = '#ffffff', fade = 0.5, grow = 0 } = {}) {
    if (this.off || !piece.group.visible) return;
    const flat = piece.set.conf.style === 'toon' ? 1 : 0;
    const m = this.mesh(merged(piece.set.models[piece.name], true), 'ghost', { a: flash, b: '#ffffff', power: 1.5, p: [flat, 0, 0, 0], add: flat ? 0.1 : 0.55 });
    m.renderOrder = 4; piece.rig.updateWorldMatrix(true, false); m.matrixAutoUpdate = false; m.matrix.copy(piece.rig.matrixWorld);
    this.spawn(m, dur, (k) => { m.material.uniforms.uK.value = fade * 1.5 * (1 - k); if (grow) { m.matrix.copy(piece.rig.matrixWorld); m.matrix.scale(_s.setScalar(1 + grow * k)); } });
  }
  // Vỡ thành mảnh. at: độ cao điểm va chạm; push: hướng văng.
  shatter(piece, { at = [0, 0.6, 0], power = 1.6, push = [0, 0, 0], up = 1.6, gravity = 7.5, cells = 44, inner = '#ffcf8a', glow = 0.6, wave = 0, rand = 0, life = 1.7, shrink = 0.35, flash } = {}) {
    piece.group.visible = false; piece.shadow = 0;
    const L = piece.group.position;
    const h = this.ghost(piece, life, (g, k, t) => {
      g.fx.uShard.value.x = t; g.fx.uInner.value.w = glow * max(0, 1 - t / 0.55) ** 2;
      if (k > 1 - shrink) g.fx.uPuff.value = ease.in2((k - 1 + shrink) / shrink);
      if (flash) g.fx.uFlash.value.w = max(0, 0.9 - t * 7);
    }, { shards: cells, flash });
    if (this.off) return h;
    const p = h.toLocal(V3(...push)); const o = h.toLocal(V3(at[0], at[1], at[2]));
    h.fx.uShard.value.set(0, gravity, wave, rand); h.fx.uShardAt.value.set(o.x, o.y, o.z, power); h.fx.uShardPush.value.set(p.x, p.y, p.z, up);
    const c = new THREE.Color(inner); h.fx.uInner.value.set(c.r, c.g, c.b, glow);
    void L;
    return h;
  }
  // Cắt thành lát. normal, offsets trong hệ thế giới tính từ chân quân. Trả về danh sách bản sao từng lát.
  slice(piece, normal, offsets, { color = '#ffffff', power = 3, jag = 0, life = Infinity, update } = {}) {
    piece.group.visible = false; piece.shadow = 0;
    const cuts = [-9, ...offsets, 9];
    const list = [];
    for (let i = 0; i < cuts.length - 1; i++) {
      const h = this.ghost(piece, life, update ? (g, k, t, dt) => update(g, i, k, t, dt) : null, { shadow: false });
      if (this.off) { list.push(h); continue; }
      const n = h.toLocal(V3(...arr(normal)).normalize()); const c = new THREE.Color(color).multiplyScalar(power);
      h.fx.uCut.value.set(n.x, n.y, n.z, jag); h.fx.uSlab.value.set(cuts[i], cuts[i + 1]); h.fx.uCutOn.value = 1; h.fx.uCutColor.value.copy(c);
      list.push(h);
    }
    return list;
  }
  // Tan biến theo hướng. dir: [x,y,z,độ mạnh] (cục bộ, dương = phần đó tan sau).
  dissolve(piece, dur = 0.8, { color = '#ffb04a', power = 3.5, soft = 0.1, dir = [0, 0, 0, 0], curve = ease.linear } = {}) {
    const f = piece.fx; const c = new THREE.Color(color).multiplyScalar(power);
    f.uDissolveColor.value.copy(c); f.uDissolveSoft.value = soft; f.uDissolveDir.value.set(...dir);
    return this.stage.tl.run(dur, (k) => { f.uDissolve.value = max(0.0001, k); piece.shadow = 1 - k; }, curve);
  }
  // Biến quân thành đám khối vuông có vật lý đơn giản.
  cubes(piece, { n = 80, size = 0.1, glow = 0, jitter = 0.35, color, life = 2.2, gravity = 9, bounce = 0.35, init, tick, shrink = 0.25, round = true } = {}) {
    piece.group.visible = false; piece.shadow = 0;
    if (this.off) return null;
    n = Math.round(n * min(1, this.density + 0.2));
    const pts = samplePoints(piece.set.models[piece.name], n, size * 0.45);
    const pal = piece.set.palettes[piece.color];
    const mat = glow ? new THREE.MeshBasicMaterial() : new THREE.MeshStandardMaterial({ roughness: 0.8 });
    const im = new THREE.InstancedMesh(G.cube, mat, n);
    im.castShadow = !glow; im.receiveShadow = true; im.frustumCulled = false; im.userData.sharedGeo = true;
    const M = piece.rig.matrixWorld; piece.rig.updateWorldMatrix(true, false);
    const items = pts.map(({ p, m }, i) => { const w = V3(...p).applyMatrix4(M); const s = size * (1 - jitter * random()); const c = color ? new THREE.Color(color) : (pal.uExtra.value[m].w > 0.5 ? pal.uPal2 : pal.uPal).value[m].clone(); if (glow) c.multiplyScalar(glow); im.setColorAt(i, c); return { p: w, h: w.clone(), v: V3(), r: new THREE.Quaternion(), w: V3((random() - 0.5) * 12, (random() - 0.5) * 12, (random() - 0.5) * 12), s, i, rest: false, on: true }; });
    items.forEach((it) => init?.(it, items));
    const mt = new THREE.Matrix4(); const sc = V3(); const dq = new THREE.Quaternion();
    return this.spawn(im, life, (k, t, dt) => {
      for (const it of items) {
        if (tick) tick(it, k, t, dt);
        if (it.on && dt) {
          it.v.y -= gravity * dt; it.p.addScaledVector(it.v, dt);
          if (gravity > 0 && it.p.y < it.s / 2 && it.v.y < 0) { it.p.y = it.s / 2; it.v.y *= -bounce; it.v.x *= 0.6; it.v.z *= 0.6; it.w.multiplyScalar(0.5); if (Math.abs(it.v.y) < 0.5) { it.v.y = 0; if (round) it.w.set(0, 0, 0); } }
          const l = it.w.length(); if (l > 0.01) { dq.setFromAxisAngle(sc.copy(it.w).divideScalar(l), l * dt); it.r.premultiply(dq); }
        }
        const s = it.s * (k > 1 - shrink ? 1 - (k - 1 + shrink) / shrink : 1) * (it.k ?? 1);
        mt.compose(it.p, it.r, sc.setScalar(max(0.0001, s))); im.setMatrixAt(it.i, mt);
      }
      im.instanceMatrix.needsUpdate = true;
    });
  }
  // Nổ tổng hợp theo phong cách.
  explode(at, { size = 1, style = 'fire', a = '#ffb04a', b = '#fff3c4', dark = '#2a2326' } = {}) {
    const p = arr(at); const s = size;
    if (style === 'comic') {
      this.star(p, { r: 1.15 * s, a: '#ffffff', b: a, dur: 0.42, points: 13 });
      this.emit({ n: 16, at: p, ball: 0.25 * s, cone: 1, speed: [1.6 * s, 3.4 * s], drag: 3.4, life: [0.5, 0.95], size: [0.16 * s, 0.34 * s], end: 0.15, color: ['#ffffff', a, '#ff7a1f', '#ffe14a'], shape: 'puff', add: false, spin: 1 });
      this.ring([p[0], 0, p[2]], { r: 2 * s, style: 2, a: '#ffffff', b: a, power: 1, dur: 0.4 });
      return;
    }
    if (style === 'pixel') {
      this.shell(p, { r0: 0.2, r1: 0.9 * s, dur: 0.3, a, b, power: 2 });
      this.emit({ n: 46, at: p, ball: 0.3 * s, cone: 1, speed: [1.5 * s, 5 * s], drag: 3, life: [0.35, 0.8], size: [0.07 * s, 0.17 * s], end: 0.2, color: ['#ffffff', '#ffd84a', '#ff8a2a', '#ff4a2a'], shape: 'square', glow: 1.6, add: 0.4 });
      this.emit({ n: 26, at: p, ball: 0.4 * s, cone: 1, speed: [0.6, 1.8 * s], up: 0.9, drag: 1.6, life: [0.8, 1.5], size: [0.12 * s, 0.24 * s], end: 0.5, color: ['#6a6a70', '#8c8c92', '#4c4c52'], shape: 'square', add: false, alpha: 0.9 });
      this.ring([p[0], 0, p[2]], { r: 2.1 * s, style: 3, a, b, power: 1.6, dur: 0.45 });
      return;
    }
    this.shell(p, { r0: 0.15 * s, r1: 0.95 * s, dur: 0.42, a, b, power: 1.5, style: 1 });
    this.emit({ n: 26, at: p, ball: 0.25 * s, cone: 1, speed: [0.8 * s, 3 * s], up: 0.8, drag: 3.2, life: [0.45, 0.95], size: [0.2 * s, 0.42 * s], end: 1.5, color: [a, b], shape: 'fire', glow: 1.1, spin: 1.2, add: 0.65 });
    this.emit({ n: 40, at: p, cone: 1, speed: [3 * s, 8 * s], drag: 1.6, gravity: 6, life: [0.35, 0.9], size: [0.014, 0.03], stretch: 0.9, color: [a, b], shape: 'spark', glow: 4 });
    this.emit({ n: 16, at: p, ball: 0.3 * s, cone: 1, speed: [0.4, 1.3 * s], up: 0.8, drag: 1.4, life: [0.9, 1.7], size: [0.25 * s, 0.5 * s], end: 2, color: [dark, '#4a4044'], shape: 'smoke', alpha: 0.6, spin: 0.6, add: false });
    this.ring([p[0], 0, p[2]], { r: 2.2 * s, style: 1, a, b, power: 1.8 });
  }

  // Biên dịch sẵn mọi shader để lần đầu ra chiêu không bị khựng.
  warm() {
    const g = new THREE.Group();
    this.warmed ??= Object.keys(MATERIALS).map((n) => new THREE.Mesh(G.quad, makeMaterial(n)));
    for (const m of this.warmed) { if (m.material.uniforms.uK) m.material.uniforms.uK.value = 0; g.add(m); }
    return g;
  }
}

function drawText(str, { color, stroke, font, weight, glow, second, star, starColor }) {
  const S = 150; const cv = document.createElement('canvas'); const g = cv.getContext('2d');
  const f = `${weight} ${S}px ${font}`; g.font = f; const w = g.measureText(str).width; const pad = star ? 150 : 60;
  cv.width = Math.ceil(w + pad * 2); cv.height = Math.ceil(S * 1.45 + (star ? 170 : 40));
  g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const x = cv.width / 2; const y = cv.height / 2 + S * 0.04;
  if (star) { g.fillStyle = starColor; g.strokeStyle = stroke; g.lineWidth = 12; g.beginPath(); for (let i = 0; i < 30; i++) { const a = (i / 30) * PI * 2; const k = i % 2 ? 0.7 : 0.98 - 0.12 * Math.abs(sin(i * 5.3)); g[i ? 'lineTo' : 'moveTo'](x + cos(a) * (cv.width / 2 - 8) * k, cv.height / 2 + sin(a) * (cv.height / 2 - 8) * k); } g.closePath(); g.fill(); g.stroke(); }
  if (glow) { g.shadowColor = glow; g.shadowBlur = 34; }
  if (stroke) { g.lineWidth = 26; g.strokeStyle = stroke; g.strokeText(str, x, y); }
  g.shadowBlur = 0;
  if (second) { const gr = g.createLinearGradient(0, y - S * 0.5, 0, y + S * 0.5); gr.addColorStop(0.2, color); gr.addColorStop(0.9, second); g.fillStyle = gr; } else g.fillStyle = color;
  g.fillText(str, x, y);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function dispose(o) {
  o.traverse((m) => {
    if (m.userData.ghost) m.userData.ghost.dispose();
    if (m.isInstancedMesh) m.dispose();
    if (m.userData.own) m.geometry?.dispose();
    for (const x of [m.material].flat()) x?.dispose();
  });
}
