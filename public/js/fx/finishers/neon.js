// Neon: cắt laser, lồng lượng tử, quét xoá dữ liệu và cú K.O. dừng thời gian.
import { Ghost } from '../core.js';

const { PI, sin, cos, random, min, max } = Math; const W = '#ffffff';
const FONT = "'Chakra Petch', sans-serif";
const pix = (c, p, o = {}) => c.fx.emit({ n: 40, at: p, ball: 0.2, cone: 1, speed: [0.6, 3], drag: 2, life: [0.4, 1.1], size: [0.015, 0.04], end: 0.3, color: [c.col, c.vcol, W], shape: 'square', glow: 2.4, add: 1, ...o });
const glitch = (c, p, dur = 0.2, k = 0.35) => { if (c.off) return; c.run(dur, (t) => { p.fx.uGlitch.value = k * (1 - t); }); };
const say = (c, str, p, o = {}) => c.fx.text(str, p, { size: 1.5, font: FONT, weight: 700, color: W, second: c.col, stroke: '#0b0218', glow: c.col, dur: 0.95, rot: 0, rise: 0.12, ...o });
const twin = (c) => { const h = new Ghost(c.v, { shadow: false }); h.job = c.fx.spawn(h.group, Infinity, null); h.group.userData.ghost = h; c.hide(c.v); return h; };
// Vỡ thành khối phát sáng lơ lửng.
const voxels = (c, { power = 1.6, up = 0.6, gravity = -0.7, push = [0, 0, 0], ...o } = {}) => c.fx.cubes(c.v, { n: 100, size: 0.075, glow: 2.2, color: c.vcol, life: 1.35, gravity, shrink: 0.55, init: (it) => { it.v.set(it.p.x - c.B.x, 0, it.p.z - c.B.z).normalize().multiplyScalar(power * (0.3 + random() * 0.8)); it.v.y = (random() - 0.2) * up * 2; it.v.x += push[0]; it.v.y += push[1]; it.v.z += push[2]; it.w.multiplyScalar(0.35); }, ...o });

export default {
  pawn: { name: 'Lát cắt laser', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col;
    c.open({ az: 74, el: 9, d: 4.1, look: c.at(-0.25, 0.62) }, 0.38); c.sfx('charge'); c.pose(a, { sy: 0.9 }, 0.2); c.gather(c.on(a, 0, a.height * 0.75, 0), { n: 26, shape: 'square', r: 0.7, size: [0.015, 0.03] }); if (c.dist > 1.7) c.move(a, c.near(1.35), 0.3, ease.io2, { arc: 0.05 }); await c.wait(0.36);
    const N = 5; const ys = Array.from({ length: N }, (_, i) => c.h * (0.14 + (i / (N - 1)) * 0.68)); c.pose(a, { sy: 1.04 }, 0.08);
    // Năm tia laser quét ngang nối tiếp nhau.
    for (let i = 0; i < N; i++) { const y = ys[N - 1 - i]; const s = i % 2 ? 1 : -1; const O = c.on(a, 0, a.height * 0.72, 0.1); c.sfx('laser', { rate: 0.9 + i * 0.1, vol: 0.7 }); fx.beam(O, (k) => c.at(0.9, y, s * (1 - k * 2.4) * 0.95), { w: 0.05, dur: 0.17, a: C, b: W, power: 3.2, noise: 1, curve: (k) => (k > 0.8 ? (1 - k) * 5 : 1) }); fx.cut(c.at(0, y), c.push(0, 0, s), { len: 0.95, w: 0.035, a: C, b: W, dur: 0.6, power: 4 }); c.sparks(c.at(-0.2, y), { n: 8, dir: c.push(-1, 0.2), cone: 0.7 }); c.flash(v, C, 0.08, 0.5); glitch(c, v, 0.1, 0.2); fx.shake(0.1); await c.wait(0.075); }
    await c.wait(0.2); c.sfx('glitch'); c.sfx('slice'); fx.hit(c.at(0, 0.5), { power: 0.5, color: C, stop: 0.08, flash: 0.2, chroma: 1 });
    fx.slice(v, [0, 1, 0], ys.slice(0, N), { color: C, power: 6, life: 1.05, update: (g, i, k, t) => { const s = i % 2 ? 1 : -1; const e = ease.out3(min(1, t / 0.35)); const q = max(0, t - 0.36); g.group.position.set(c.B.x + c.side.x * s * 0.2 * e, i * 0.05 * e + q * (0.35 + i * 0.24), c.B.z + c.side.z * s * 0.2 * e); g.rig.rotation.y = s * q * 0.8; g.fx.uGlitch.value = q > 0 ? 0.12 : 0.03; const f = g.fx; f.uDissolve.value = min(1, q / 0.62); f.uDissolveColor.value.set(C).multiplyScalar(6); f.uDissolveSoft.value = 0.2; } });
    pix(c, c.at(0, 0.6), { n: 70, box: [0.6, c.h, 0.6], dir: [0, 1, 0], cone: 0.4, speed: [0.3, 1.8], delay: [0.3, 0.7] }); fx.ring(c.B, { r: 1.7, style: 3, a: C, b: W }); c.pose(a, { sy: 1 }, 0.2); await c.wait(0.72); await c.settle(0.34, { hop: 0.08 });
  } },

  rook: { name: 'Lồng lượng tử', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col; const pal = [{ c: C, r: 0.3, e: 3.4 }];
    c.open({ az: 62, el: 11, d: 5, look: c.at(-0.35, 0.8) }, 0.42); if (c.dist > 2.2) c.move(a, c.near(1.8), 0.34, ease.io2, { arc: 0.06 }); await c.wait(0.26); c.sfx('lock'); fx.decal(c.B, { kind: 'target', r: 1.1, life: 1.5, a: C, b: W, power: 1.6 });
    const Y = 0.72; const cages = [1.9, 1.45].map((s0, i) => ({ s: 0.01, s0, i })); const st = { t: 0, h: 1.3 };
    for (const g0 of cages) g0.g = fx.prop('khung', { palette: pal, shadow: false, update: (g, k, t) => { g.position.copy(c.at(0, Y)); const s = g0.i ? -1 : 1; g.rotation.set(st.t * 0.7 * s, st.t * 1.3 * s, st.t * 0.4); g.scale.set(g0.s, g0.s * st.h, g0.s); } });
    c.sfx('charge'); fx.beam(() => c.on(a, 0, a.height * 0.85, 0), c.at(0, Y), { w: 0.035, dur: 1.15, a: C, b: W, noise: 2, curve: () => 1 }); await c.run(0.32, (k) => { for (const g of cages) g.s = max(0.01, g.s0 * k); st.t = k * 0.5; }, ease.back);
    const g = twin(c); g.fx.uWobble.value = 0.02; c.sfx('glitch'); const rays = async () => { for (let i = 0; i < 9 && !c.off; i++) { const p = () => c.at((random() - 0.5) * cages[1].s, Y + (random() - 0.5) * cages[1].s, (random() - 0.5) * cages[1].s); fx.bolt(p(), p(), { style: 1, dur: 0.12, w: 0.018, a: C, b: W, branches: 0, jag: 0.2 }); await c.wait(0.08); } }; rays();
    // Siết từng nấc.
    const steps = [0.72, 0.46, 0.16]; let from = 1; for (const [i, to] of steps.entries()) { c.sfx('lock', { rate: 1 + i * 0.25 }); fx.shake(0.18 + i * 0.12); fx.chroma(0.4, 0.2); const f = from; await c.run(0.2, (k) => { const s = f + (to - f) * k; cages[0].s = 1.9 * s; cages[1].s = 1.45 * s; st.h = 1 + 0.3 * s; st.t += 0.05; g.rig.scale.set(min(1, s * 1.25), min(1, s * 1.05), min(1, s * 1.25)); g.rig.position.y = Y * (1 - min(1, s * 1.05)); g.rig.rotation.y += 0.09; g.fx.uGlitch.value = 0.06 + 0.2 * (1 - s); g.fx.uFlash.value.set(1.5, 1.5, 1.5, 0.6 * (1 - s)); }, ease.in2); from = to; await c.wait(0.07); }
    await c.run(0.12, (k) => { for (const q of cages) q.s = max(0.01, 0.3 * (1 - k)); g.rig.scale.setScalar(max(0.01, 0.18 * (1 - k))); }, ease.in2); g.job.stop(); cages.forEach((q) => q.g.stop()); await c.wait(0.09);
    const P = c.at(0, Y); c.sfx('bigboom'); fx.impact(0.06, '#0b0218', W); fx.hit(P, { power: 1, color: C, stop: 0.1, flash: 0.4, chroma: 1 }); fx.warp(P, 1.3, 0.55); fx.flare(P, { r: 1.93, a: C, b: W, dur: 0.45, d: 0.45 }); for (const d of [undefined, c.dir, c.side]) fx.ring(P, { r: 1.9, style: 3, a: C, b: W, y: 0, dir: d, power: 1.8 }); pix(c, P, { n: 110, speed: [1.5, 6] }); c.sparks(P, { n: 40 });
    await c.wait(0.42); await c.settle(0.36, { hop: 0.08 });
  } },

  knight: { name: 'Sừng plasma', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col;
    c.open({ az: 66, el: 7, d: 4.9, look: c.at(-0.75, 0.8) }, 0.42); if (c.dist > 2.7 || c.dist < 1.5) await c.move(a, c.near(2.1), 0.3, ease.io2, { arc: 0.7 }); else await c.wait(0.2);
    const horn = () => c.on(a, 0, a.height * 0.98, 0.34); c.sfx('charge'); c.pose(a, { x: 0.38, pz: -0.12 }, 0.32, ease.out2); a.fx.uGlowPulse.value = 2; c.gather(horn(), { n: 60, r: 1, shape: 'square', size: [0.015, 0.035], life: [0.2, 0.5], swirl: 5 }); fx.shell(horn(), { r0: 0.03, r1: 0.17, dur: 0.46, a: C, b: W, power: 2.2, cut: 0.2 }); a.fx.uWobble.value = 0.006; await c.wait(0.44); a.fx.uWobble.value = 0;
    // Tia plasma xuyên thủng từ trán.
    const H = c.at(0, c.h * 0.58); c.sfx('laser', { rate: 0.7 }); c.sfx('orbital', { vol: 0.6 }); fx.impact(0.05, '#0b0218', W); fx.shake(0.6); fx.speed(0.6, 0.5, C); fx.radial(0.35, 0.5, H); c.pose(a, { pz: -0.28 }, 0.06); const far = c.at(3.6, c.h * 0.46);
    fx.beam(horn, (k, t) => horn().lerp(far, min(1, t / 0.07)), { w: 0.19, dur: 0.72, a: C, b: W, power: 2.6, noise: 3, width: (k, t) => 0.85 + 0.2 * sin(t * 80), curve: (k) => (k > 0.75 ? (1 - k) * 4 : 1) }); for (const d of [-0.9, -0.45, 0.5]) fx.ring(c.at(d, c.h * 0.55), { r: 0.55, dir: c.dir, a: C, b: W, y: 0, power: 2, dur: 0.6 });
    c.flash(v, C, 0.5, 0.7); c.pose(v, { x: -0.22, pz: -0.16 }, 0.12, ease.out2); glitch(c, v, 0.7, 0.3); const lit = async () => { for (let i = 0; i < 7 && !c.off; i++) { c.sparks(H, { n: 12, dir: c.push(1, 0.2), cone: 0.6, speed: [2, 8] }); pix(c, H, { n: 12, dir: c.push(1, 0.2), cone: 0.7 }); fx.shake(0.16); await c.wait(0.08); } }; lit();
    await c.wait(0.16); await fx.dissolve(v, 0.5, { color: C, power: 7, soft: 0.22, dir: [0, 0, -0.5, 1.2] }); v.fx.uDissolve.value = 0; voxels(c, { power: 0.9, push: c.push(1.5, 0.3) }); c.sfx('shimmer'); fx.ring(c.B, { r: 1.9, style: 3, a: C, b: W }); fx.warp(H, 0.9, 0.4);
    c.run(0.4, (k) => { a.fx.uGlowPulse.value = 2 - k; }); await c.pose(a, { x: -0.16, pz: 0 }, 0.24, ease.out2); await c.settle(0.42, { hop: 0.5 });
  } },

  bishop: { name: 'Quét xoá dữ liệu', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col; const pal = [{ c: C, r: 0.3, e: 3.4 }]; const top = c.h + 0.18;
    c.open({ az: 60, el: 10, d: 4.9, look: c.at(-0.3, 0.85) }, 0.42); if (c.dist > 2.3) c.move(a, c.near(1.9), 0.34, ease.io2, { arc: 0.06 }); await c.wait(0.26); c.sfx('lock'); fx.decal(c.B, { kind: 'pixel', r: 1, life: 1.9, a: C, b: W, power: 1.4 });
    const st = { y: top, k: 0.01 }; const frame = fx.prop('khung', { palette: pal, shadow: false, update: (g) => { g.position.copy(c.at(0, st.y)); g.rotation.y = c.yaw; g.scale.set(1.15 * st.k, 0.06, 1.15 * st.k); } }); const sheet = fx.mesh(new c.THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), 'glow', { a: C, b: W, power: 1.1 }); sheet.userData.own = true; sheet.material.uniforms.uP.value.x = 1; fx.spawn(sheet, 2.2, () => { sheet.position.copy(c.at(0, st.y)); sheet.scale.setScalar(0.8 * st.k); sheet.material.uniforms.uK.value = 0.5 * st.k; });
    for (const s of [-1, 1]) fx.beam(() => c.on(a, 0, a.height * 0.8, 0.1), () => c.at(-0.55, st.y, s * 0.56), { w: 0.022, dur: 1.55, a: C, b: W, noise: 1, curve: (k) => (k > 0.9 ? (1 - k) * 10 : 1) });
    await c.run(0.2, (k) => { st.k = max(0.01, k); }, ease.back); c.sfx('scan');
    const g = twin(c); g.fx.uCutOn.value = 1; g.fx.uCut.value.set(0, 1, 0, 0); g.fx.uCutColor.value.set(W).multiplyScalar(3); g.fx.uSlab.value.set(-9, 9); let lt = -1;
    c.drift({ az: -9 }); await c.run(1.12, (k, r) => { st.y = top * (1 - k) + 0.02; g.fx.uSlab.value.y = st.y; g.fx.uGlitch.value = 0.05 + 0.08 * (Math.sin(r * 60) > 0.6 ? 1 : 0); if (r - lt > 0.035) { lt = r; fx.emit({ n: 7, at: c.at(0, st.y), box: [0.55, 0.03, 0.55], dir: [0, 1, 0], cone: 0.12, speed: [0.5, 1.7], life: [0.5, 1.1], size: [0.018, 0.045], end: 0.4, color: [c.vcol, W, C], shape: 'square', glow: 2.4 }); fx.emit({ n: 1, at: c.at(0, st.y), box: [0.6, 0, 0.6], dir: [0, 1, 0], cone: 0.05, speed: [0.5, 1], life: [0.7, 1.1], size: [0.06, 0.1], color: [C, W], shape: 'rune', glow: 2 }); } }, ease.io2);
    g.job.stop(); c.sfx('ko', { vol: 0.5, rate: 1.4 }); fx.hit(c.B, { power: 0.45, color: C, stop: 0.05, flash: 0.22, chroma: 0.9 }); fx.ring(c.B, { r: 2.1, style: 3, a: C, b: W, power: 2 }); pix(c, c.at(0, 0.1), { n: 60, dir: [0, 1, 0], cone: 0.5 }); say(c, 'ĐÃ XOÁ', c.at(0, 0.85), { size: 1.5, dur: 0.9 }); c.run(0.2, (k) => { st.k = max(0.01, 1 - k); }).then(() => frame.stop());
    await c.wait(0.5); await c.settle(0.36, { hop: 0.08 });
  } },

  queen: { name: 'Lục giác tử quang', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col; const T = c.THREE; const N = 6; const pal = [{ c: C, r: 0.2, e: 2.8 }, { c: '#0a1c26', c2: C, r: 0.1, m: 0.7, g: 1 }];
    c.open({ az: 52, el: 13, d: 5.6, fov: 34, look: c.at(-0.3, 0.85) }, 0.44); c.drift({ az: 10 }); if (c.dist > 2.6) c.move(a, c.near(2.2), 0.34, ease.io2, { arc: 0.06 }); await c.wait(0.22); c.sfx('magic'); c.arm(a, -0.4, 0.3); c.run(2.3, (k) => { a.rig.position.y = 0.18 * min(1, k * 5) * min(1, (1 - k) * 6 + 0.001); });
    // Sáu mảnh tinh thể bay ra lập trận lục giác quanh nạn nhân.
    const S = c.on(a, 0, a.height * 0.7, 0); const st = { spin: 0, r: 1.35, aim: 0, k: 1, y: 0.95 }; const up = new T.Vector3(0, 1, 0); const d = new T.Vector3(); const pos = (i, o = c.V3()) => { const t = (i / N) * PI * 2 + st.spin; return o.set(c.B.x + cos(t) * st.r, st.y + 0.16 * sin(t * 2 + st.spin), c.B.z + sin(t) * st.r); };
    const sh = fx.swarm('manh', N, { palette: pal, update: (it, i, k, t) => { const e = ease.out3(min(1, max(0, (t - i * 0.05) / 0.42))); const g = pos(i); it.p.lerpVectors(S, g, e); it.p.y += 0.7 * sin(e * PI); d.set(c.B.x, st.y, c.B.z).sub(it.p).normalize(); it.q.setFromUnitVectors(up, st.aim > 0.01 ? d.lerp(up, 1 - st.aim).normalize() : up); it.s = max(0.001, e * 1.25 * st.k); } });
    for (let i = 0; i < N; i++) { c.sfx('sparkle', { rate: 1 + i * 0.12, vol: 0.4 }); await c.wait(0.06); } c.run(1.5, (k) => { st.spin = k * k * 7; }); await c.wait(0.22); c.run(0.2, (k) => { st.aim = k; }); await c.wait(0.16);
    // Laser đan thành ngôi sao sáu cánh xuyên qua nạn nhân.
    c.sfx('laser'); c.sfx('charge'); for (let i = 0; i < N; i++) { fx.beam(() => pos(i), () => pos((i + 2) % N), { w: 0.045, dur: 0.72, a: C, b: W, power: 2.6, noise: 2, curve: (k) => (k > 0.85 ? (1 - k) * 6.6 : 1) }); fx.beam(() => pos(i), () => c.at(0, st.y), { w: 0.06, dur: 0.72, a: c.vcol, b: W, power: 2, noise: 3, curve: (k) => (k > 0.85 ? (1 - k) * 6.6 : 1) }); } fx.decal(c.B, { kind: 'circle', r: 1.6, life: 1.4, a: C, b: W, power: 1.8 });
    const g = twin(c); g.fx.uFlash.value.set(1.4, 1.4, 1.6, 0); const buzz = async () => { for (let i = 0; i < 7 && !c.off; i++) { c.sparks(c.at(0, st.y), { n: 10 }); fx.shake(0.14); await c.wait(0.09); } }; buzz(); await c.run(0.66, (k) => { g.fx.uGlitch.value = 0.08 + 0.2 * k; g.fx.uFlash.value.w = 0.85 * k; g.group.position.y = 0.22 * k; g.fx.uWobble.value = 0.03 * k; });
    c.sfx('whoosh'); await c.run(0.13, (k) => { st.r = 1.35 * (1 - 0.9 * k); }, ease.in2); g.job.stop(); st.k = 0; const P = c.at(0, st.y); c.sfx('bigboom'); c.sfx('shimmer'); fx.impact(0.07, '#0b0218', W); fx.hit(P, { power: 1.1, color: C, stop: 0.13, flash: 0.45, chroma: 1 }); fx.warp(P, 1.3, 0.6);
    fx.flare(P, { r: 2.36, a: C, b: W, dur: 0.49, d: 0.9 }); for (const r of [1.5, 2.6]) fx.ring(c.B, { r, style: 3, a: r < 2 ? c.vcol : C, b: W, power: 2 }); voxels(c, { power: 3, up: 1.6, gravity: 0.6 }); pix(c, P, { n: 120, speed: [2, 7] }); sh.stop(); c.shot({ d: 5, look: c.at(-0.2, 0.75) }, 0.4); c.arm(a, 0, 0.3); await c.wait(0.52); await c.settle(0.4, { hop: 0.1 });
  } },

  king: { name: 'K.O.', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col;
    c.open({ az: 70, el: 8, d: 5, look: c.at(-0.3, 0.85) }, 0.42); await c.wait(0.2); c.sfx('charge'); a.fx.uGlowPulse.value = 2; await c.pose(a, { sy: 0.88, x: -0.1 }, 0.24, ease.out2);
    // Thời gian ngừng trôi: màn hình mất màu, chỉ còn vua di chuyển.
    c.sfx('timestop'); fx.impact(0.06, '#0b0218', C); fx.warp(c.at(-c.dist, 0.8), 1.4, 0.5); fx.pulse('uDesat', 0.85, 1.25, (k) => (k > 0.92 ? (1 - k) * 12 : 1)); fx.base.uChroma = 0.18; const hits = [[-0.75, 0, 0.72], [0.1, 0.95, 0.5], [0.8, 0, 0.62], [-0.1, -0.95, 0.42], [-0.62, 0.3, 0.8]];
    for (const [i, [d, s, y]] of hits.entries()) {
      const D = c.at(d, i === 1 || i === 3 ? 0.25 : 0, s); fx.after(a, { flash: C, dur: 0.34, fade: 0.8 }); glitch(c, a, 0.12, 0.5); a.group.position.copy(D); a.group.rotation.y = Math.atan2(c.B.x - D.x, c.B.z - D.z); a.rig.rotation.set(0.42, 0, 0); a.rig.position.set(0, 0, 0.1); a.rig.scale.set(1, 1.02, 1); fx.after(a, { flash: C, dur: 0.22, fade: 0.8, grow: 0.12 }); c.pose(a, { x: -0.08, pz: -0.05 }, 0.09, ease.out2);
      const P = c.at(d * 0.25, c.h * y, s * 0.25); c.sfx('hit', { rate: 0.9 + i * 0.12 }); c.sfx('glitch', { vol: 0.4 }); fx.ring(P, { r: 0.62, dir: D.clone().sub(c.B).setY(0.3), style: 3, a: C, b: W, y: 0, dur: 0.7, power: 2 }); fx.flare(P, { r: 0.88, a: C, b: W, dur: 0.26, d: 0.45 }); pix(c, P, { n: 16, life: [0.8, 1.3], speed: [0.4, 1.4] }); v.rig.rotation.set(-0.1 * (i % 2 ? -1 : 1), 0, 0.12 * (i % 2 ? 1 : -1)); c.flash(v, W, 0.09, 0.8); fx.shake(0.24); fx.stop(0.03); say(c, `${i + 1} HIT`, c.at(-0.2, c.h + 0.2, 0.5), { size: 0.85, dur: 0.16 }); await c.wait(0.125);
    }
    // Cú móc cuối hất tung rồi thời gian chạy lại.
    const U = c.near(0.68); fx.after(a, { flash: C, dur: 0.3, fade: 0.8 }); a.group.position.copy(U); a.group.rotation.y = c.yaw; a.rig.rotation.set(0.35, 0, 0); a.rig.scale.set(1.12, 0.8, 1.12); await c.wait(0.12); c.arm(a, -1.6, 0.1); fx.base.uChroma = 0; c.pose(a, { x: -0.3, sy: 1.12, py: 0.3 }, 0.09, ease.out2);
    const P = c.at(0, 0.7); c.sfx('bigboom'); c.sfx('ko'); fx.impact(0.09, '#0b0218', W); fx.hit(P, { power: 1.3, color: C, stop: 0.18, flash: 0.4, chroma: 1 }); fx.slash(P, { r: 1.2, face: true, roll: 1.2, sweep: 3.6, tail: 0.8, thick: 0.35, style: 3, a: C, b: W, dur: 0.35 }); fx.beam(c.at(0, 0), c.at(0.2, 3.4), { w: 0.14, dur: 0.4, a: C, b: W }); c.shot({ el: 2, d: 5.6, look: c.at(-0.05, 1.35) }, 0.3); fx.slow(0.35, 0.55);
    await c.run(0.34, (k, r) => { v.group.position.copy(c.at(0.45 * r, 1.25 * k)); v.rig.rotation.set(-r * 2.4, 0, r * 0.6); }, ease.out2);
    say(c, 'K.O.', c.at(0, 1.75), { size: 3.4, dur: 1.15, second: C, rise: 0.05 }); glitch(c, v, 0.3, 0.6); fx.warp(v.group.position, 1.2, 0.5); c.sfx('shatter'); fx.flash(C, 0.35, 0.25); const Q = v.group.position.clone(); voxels(c, { power: 1.6, up: 1.6, gravity: 1.4 }); pix(c, Q, { n: 120, speed: [1.5, 6] }); fx.ring(Q, { r: 2, style: 3, a: C, b: W, y: 0.4, power: 2 }); fx.ring(c.B, { r: 2.6, style: 3, a: C, b: W, power: 1.6 }); fx.shake(0.5);
    c.run(0.4, (k) => { a.fx.uGlowPulse.value = 2 - k; }); c.pose(a, { x: 0, py: 0, s: 1 }, 0.3); c.arm(a, 0, 0.4); await c.wait(0.62); c.shot({ el: 9, d: 5, look: c.at(-0.1, 0.8) }, 0.3); await c.settle(0.36, { hop: 0.1 });
  } },
};
