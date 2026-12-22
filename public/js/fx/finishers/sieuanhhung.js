// Siêu anh hùng: kiếm quang, pháo quỹ đạo, cổng không gian, hố đen và thiên lôi.
import { Ghost } from '../core.js';

const { PI, sin, cos, random, min, max } = Math; const W = '#ffffff';
const embers = (c, p, o = {}) => c.fx.emit({ n: 50, at: p, ball: 0.3, cone: 1, speed: [0.3, 1.6], up: 0.6, drag: 1.2, swirl: 0.25, life: [0.6, 1.5], size: [0.012, 0.03], end: 0.2, color: [c.col, W], glow: 3.4, ...o });
const burst = (c, o = {}) => c.fx.shatter(c.v, { inner: c.col, glow: 1.6, cells: 44, ...o });
// Thay nạn nhân bằng một bản sao liền khối để kéo giãn, cắt theo độ cao mà không lệch phần tay.
const twin = (c) => { const h = new Ghost(c.v, { shadow: true }); c.fx.spawn(h.group, Infinity, null); h.group.userData.ghost = h; c.hide(c.v); return h; };

export default {
  pawn: { name: 'Song trảm quang kiếm', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 80, el: 9, d: 4, look: c.at(-0.15, 0.6) }, 0.4); c.sfx('laser', { vol: 0.5, rate: 0.7 }); c.arm(a, -0.7, 0.26, ease.out2); c.gather(c.tip(a), { n: 24, r: 0.7 }); await c.pose(a, { sy: 0.88, x: -0.12, pz: -0.18 }, 0.34, ease.out2); await c.wait(0.06);
    const tr = c.trail(a, { from: 0.35, dur: 0.16, power: 2.6 }); const P = c.at(0, c.h * 0.52);
    const pass = async (d, roll, n) => { c.sfx('slash', { rate: 1 + n * 0.15 }); fx.speed(0.5, 0.25, c.col); c.pose(a, { x: 0.35, sy: 1.02, pz: 0 }, 0.05); c.arm(a, 1.7, 0.12, ease.in2); await c.move(a, c.at(d), 0.12, ease.io2, { after: 5, fade: 0.6 }); fx.slash(P, { r: 1.05, sweep: 3.9, tail: 0.7, thick: 0.3, a: c.col, b: W, dur: 0.34, roll, face: true, power: 3 }); fx.cut(P, [0, 0, 0].map((_, i) => c.dir.toArray()[i] * 0.8 + [0, n ? -0.75 : 0.6, 0][i]), { len: 1.9, w: 0.045, a: c.col, b: W, dur: 0.5 }); c.flash(v, c.col, 0.16, 0.9); fx.shake(0.35); fx.stop(0.05); fx.chroma(0.4, 0.25); };
    await pass(0.95, 2.2, 0); c.face(a, c.yaw + PI, 0.12); c.arm(a, -0.7, 0.1); await c.pose(a, { x: -0.1, sy: 0.92 }, 0.13);
    await pass(-0.95, 0.4, 1); tr.stop(); c.pose(a, { x: 0, sy: 1 }, 0.16); c.arm(a, 0.3, 0.2); fx.desat(0.6, 0.38); await c.wait(0.3);
    c.sfx('slice'); c.sfx('boom', { vol: 0.6 }); fx.hit(P, { power: 0.55, color: c.col, stop: 0.07, flash: 0.25 }); const n = c.push(-0.5, 0.85);
    fx.slice(v, n, [c.h * 0.3, c.h * 0.58], { color: c.col, power: 5, life: 1.15, update: (g, i, k, t) => { const s = i - 1; const q = t * 1.15; g.group.position.set(c.B.x + (c.side.x * 0.35 * s - c.dir.x * 0.25 * s) * q, max(0, (i ? 0.5 * s + 0.12 : 0) * q - (i ? q * q * 0.35 : 0)), c.B.z + (c.side.z * 0.35 * s - c.dir.z * 0.25 * s) * q); g.rig.rotation.z = 0.4 * s * q; const d = max(0, (t - 0.3) / 0.8); g.fx.uDissolve.value = min(1, d); const u = g.fx.uDissolveColor.value; u.set(c.col).multiplyScalar(5); g.fx.uDissolveSoft.value = 0.16; } });
    embers(c, P, { n: 80, box: [0.5, c.h * 0.8, 0.5] }); c.sparks(P, { n: 40 }); fx.ring(c.B, { r: 1.9, a: c.col, b: W }); c.shot({ d: 3.7, az: 72 }, 0.5); await c.wait(0.62); c.arm(a, 0, 0.2); await c.settle(0.36, { hop: 0.08 });
  } },

  rook: { name: 'Pháo quỹ đạo', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 66, el: 12, d: 5, look: c.at(-0.4, 0.8) }, 0.42); if (c.dist > 2) c.move(a, c.near(1.7), 0.34, ease.io2, { arc: 0.06 });
    await c.wait(0.26); c.sfx('lock'); fx.decal(c.B, { kind: 'target', r: 1.15, life: 1.7, a: '#ff3b30', b: '#ffd0c8', power: 2, grow: 0.3 }); fx.beam(() => c.on(a, 0, a.height * 0.94, 0), c.at(0, 7), { w: 0.03, dur: 1, a: c.col, b: W, noise: 1 }); c.sfx('charge');
    // Vệ tinh khóa mục tiêu trên cao.
    const Y = 4.3; const sat = fx.prop('vetinh', { life: 1.75, update: (g, k, t) => { const e = ease.out3(min(1, t / 0.4)); g.position.copy(c.at(0, Y + (1 - e) * 2, 0)); g.rotation.set(0.12 * sin(t * 2), t * 0.7, 0.1 * cos(t * 1.7)); g.scale.setScalar(0.95); } });
    c.shot({ el: -7, d: 6, look: c.at(-0.05, 2.15), fov: 38 }, 0.42); await c.wait(0.42); for (let i = 0; i < 2; i++) { c.sfx('lock', { rate: 1.3 }); c.gather(c.at(0, Y - 0.45), { n: 26, r: 0.9, life: [0.15, 0.3] }); await c.wait(0.14); }
    v.fx.uWobble.value = 0.02; fx.beam(c.at(0, Y - 0.35), c.at(0, 0), { w: 0.02, dur: 0.2, a: '#ff3b30', b: W }); await c.wait(0.16);
    // Khai hỏa.
    c.sfx('orbital'); c.sfx('bigboom'); fx.impact(0.06, '#03101f', '#d8f6ff'); fx.hit(c.at(0, 0.5), { power: 1.1, color: c.col, stop: 0.09, flash: 0.45 });
    c.shot({ el: 7, d: 5.4, look: c.at(-0.1, 0.95), fov: 32 }, 0.28); fx.beam(c.at(0, Y - 0.35), c.at(0, 0), { w: 0.36, dur: 0.85, a: c.col, b: W, power: 1.5, noise: 2, width: (k) => (k < 0.12 ? k / 0.12 : k > 0.75 ? (1 - k) * 4 : 1 + 0.08 * sin(k * 90)), curve: (k) => (k > 0.8 ? (1 - k) * 5 : 1) }); fx.pillar(c.B, { r: 0.62, h: Y, dur: 0.95, a: c.col, b: W, power: 0.7, speed: -7 });
    fx.decal(c.B, { kind: 'scorch', r: 1.7, life: 2.4, b: c.col, hot: 1 }); fx.decal(c.B, { r: 1.7, a: c.col, hot: 1, life: 2.2 }); for (let i = 0; i < 3; i++) { fx.ring(c.B, { r: 2.2 + i * 0.6, a: c.col, b: W, power: 2 }); c.sparks(c.at(0, 0.1), { n: 26, dir: [0, 0.6, 0], cone: 1, speed: [3, 9] }); fx.shake(0.32); if (!i) fx.dissolve(v, 0.36, { color: c.col, power: 7, soft: 0.25, dir: [0, -1, 0, 0.35] }); await c.wait(0.15); }
    fx.explode(c.at(0, 0.45), { size: 1.15, a: '#ffb36a', b: '#fff0d0' }); c.sfx('boom'); fx.shake(0.5); await c.wait(0.42); sat.stop(0.25); await c.settle(0.36, { hop: 0.08 });
  } },

  knight: { name: 'Bứt phá siêu thanh', async play(c) {
    const { a, v, fx, ease } = c; const S = c.near(2.6);
    c.open({ az: 74, el: 6, d: 4.9, look: c.at(-0.9, 0.7) }, 0.4); const F = a.group.position.clone(); await c.run(0.28, (k, r) => { a.group.position.lerpVectors(F, S, k); a.group.position.y = 0.75 * 4 * r * (1 - r); }, ease.io2);
    c.sfx('charge'); c.gather(c.on(a, 0, 0.7, 0.2), { n: 60, r: 1.2, life: [0.25, 0.5] }); a.fx.uGlowPulse.value = 2.6; c.run(0.4, (k) => { a.fx.uWobble.value = 0.012 * k; }); await c.pose(a, { x: -0.34, sy: 0.88, pz: -0.22 }, 0.4, ease.out2); a.fx.uWobble.value = 0;
    c.sfx('sonic'); fx.speed(0.95, 0.35, c.col); fx.radial(0.55, 0.4, c.at(0, 0.6)); c.pose(a, { x: 0.36, sy: 1.02, pz: 0 }, 0.05);
    fx.ring(c.at(-2.4, 0.65), { r: 1, dir: c.dir, a: c.col, b: W, power: 2.4, y: 0 }); const tr = fx.trail(() => [c.on(a, 0, 0.3, -0.2), c.on(a, 0, 1.15, -0.2)], { a: c.col, b: W, dur: 0.3, power: 1.5 });
    c.move(a, c.at(1.35), 0.17, ease.linear, { after: 8, fade: 0.55 }); await c.wait(0.085); fx.ring(c.at(-1, 0.65), { r: 1.25, dir: c.dir, a: c.col, b: W, power: 2.4, y: 0 }); await c.wait(0.045);
    c.flash(v, W, 0.3, 1); fx.desat(0.75, 0.3); fx.slow(0.12, 0.26); await c.wait(0.035);
    // Tiếng nổ siêu thanh đến sau.
    c.sfx('bigboom'); c.sfx('shatter'); const P = c.at(0, 0.6); fx.impact(0.06, '#03101f', '#d8f6ff'); fx.hit(P, { power: 1.1, color: c.col, stop: 0.12, flash: 0.35 }); fx.warp(P, 1.3, 0.6); for (const r of [1.2, 2, 2.9]) fx.ring(P, { r, dir: c.dir, a: c.col, b: W, power: 2, y: 0, dur: 0.35 + r * 0.12 }); fx.ring(c.B, { r: 3, a: c.col, b: W, power: 1.8 });
    burst(c, { at: c.push(-0.5, c.h * 0.45), push: c.push(4.6), power: 2.2, up: 1.6 }); c.sparks(P, { n: 60, dir: c.push(1, 0.1), cone: 0.4, speed: [4, 12] }); fx.shell(P, { r0: 0.2, r1: 1.2, a: c.col, b: W, dur: 0.4 }); tr.stop(); a.fx.uGlowPulse.value = 1;
    c.pose(a, { x: -0.22 }, 0.2, ease.out2); c.dust(c.at(1.35), { n: 14 }); await c.wait(0.45); await c.settle(0.42, { hop: 0.5 });
  } },

  bishop: { name: 'Cổng không gian', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col; const Y = 2.75;
    c.open({ az: 58, el: 8, d: 6, fov: 34, look: c.at(-0.35, 1.3) }, 0.44); if (c.dist > 2.3) c.move(a, c.near(1.9), 0.34, ease.io2, { arc: 0.1 });
    await c.wait(0.24); c.sfx('magic'); c.arm(a, 0.45, 0.3); c.run(2.1, (k) => { a.rig.position.y = 0.16 * min(1, k * 5) + 0.03 * sin(k * 16); a.rig.rotation.y = 0.12 * sin(k * 9); });
    const sparks = (y, r = 0.72, n = 26) => fx.emit({ n, at: () => { const t = random() * 6.28; return [c.B.x + cos(t) * r, y, c.B.z + sin(t) * r]; }, cone: 1, speed: [0.5, 2.4], drag: 2, gravity: 4, life: [0.25, 0.6], size: [0.01, 0.02], stretch: 0.8, color: [C, W], shape: 'spark', glow: 4 });
    c.sfx('portal'); const life = 1.62; for (const y of [0, Y]) { fx.portal(c.at(0, y), { r: 0.84, life, a: C, b: W, open: 0.22, close: 0.16 }); sparks(y + 0.03); } fx.decal(c.B, { kind: 'circle', r: 1.25, life: life + 0.3, a: C, b: W, power: 1 }); fx.light(c.at(0, 0.6), C, 26, 1.6);
    await c.wait(0.22);
    // Hai bản sao nối nhau qua cổng: phần chìm dưới sàn chính là phần ló ra trên trời.
    const [g, g2] = [twin(c), twin(c)]; for (const x of [g, g2]) { x.fx.uCutOn.value = 1; x.fx.uCut.value.set(0, 1, 0, 0); x.fx.uCutColor.value.set(C).multiplyScalar(5); }
    const put = (p) => { const f = p % Y; g.group.position.set(c.B.x, -f, c.B.z); g.fx.uSlab.value.set(f, 9); g.group.visible = f < c.h; g2.group.position.set(c.B.x, Y - f, c.B.z); g2.fx.uSlab.value.set(-9, f); g2.group.visible = f > 0.01; for (const x of [g, g2]) x.rig.rotation.y = p * 0.9; };
    put(0); c.sfx('fallwhistle'); fx.speed(0.35, 1.1, C); let loop = 0;
    const G = 17; const T1 = Math.sqrt((2 * Y * 3) / G);
    await c.run(T1, (k, r) => { const p = 0.5 * G * (r * T1) ** 2; put(min(p, Y * 3 - 0.001)); if (Math.floor(p / Y) > loop) { loop++; if (loop < 3) { c.sfx('portal', { rate: 1.2 + loop * 0.2, vol: 0.6 }); sparks(0.05, 0.7, 16); sparks(Y, 0.7, 16); fx.shake(0.12); } } }, ease.linear);
    g.job?.stop(); fx.kill([...fx.live].find((j) => j.obj === g.group) ?? {}); fx.kill([...fx.live].find((j) => j.obj === g2.group) ?? {});
    const P = c.at(0, 0.35); c.sfx('bigboom'); c.sfx('shatter'); fx.impact(0.06, '#03101f', '#e8fbff'); fx.hit(P, { power: 1.1, color: C, stop: 0.13, flash: 0.35 }); fx.warp(P, 1, 0.5);
    burst(c, { at: [0, 0.05, 0], power: 3.2, up: 2.6 }); c.sparks(P, { n: 60, dir: [0, 0.7, 0], cone: 1, speed: [3, 10] }); fx.ring(c.B, { r: 2.9, a: C, b: W, power: 2.4 }); fx.decal(c.B, { r: 1.7, a: C, hot: 1, life: 2.2 }); embers(c, P);
    c.shot({ d: 5, el: 9, look: c.at(-0.2, 0.75) }, 0.4); c.arm(a, 0, 0.3); await c.wait(0.5); await c.settle(0.38, { hop: 0.12 });
  } },

  queen: { name: 'Hố đen tí hon', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col; const H = 1.75;
    c.open({ az: 60, el: 5, d: 5.8, fov: 34, look: c.at(-0.5, 1.1) }, 0.44); if (c.dist > 2.3) c.move(a, c.near(1.95), 0.34, ease.io2, { arc: 0.1 });
    await c.wait(0.24); c.sfx('charge'); c.arm(a, -0.35, 0.3); c.run(2.4, (k) => { a.rig.position.y = 0.22 * min(1, k * 5) + 0.03 * sin(k * 18); }); const orb = c.tip(a); c.gather(orb, { n: 44, r: 1.1, life: [0.25, 0.5] }); fx.shell(orb, { r0: 0.03, r1: 0.16, dur: 0.42, a: C, b: W, power: 2 }); await c.wait(0.36);
    // Quả cầu bay tới rồi sụp thành hố đen.
    const O = c.at(0, H); const orb1 = fx.shell(orb, { r0: 0.14, r1: 0.14, dur: 0.24, a: C, b: W, power: 3 }); c.sfx('whoosh'); await c.run(0.22, (k) => orb1.obj.position.lerpVectors(orb, O, k), ease.in2);
    c.sfx('blackhole'); fx.flash('#000000', 0.5, 0.25); const life = 1.42; fx.hole(O, { r: 1.75, life, a: C, b: W, power: 0.62 }); fx.base.uChroma = 0.22; fx.pulse('uWarp', 0.55, life, (k) => 0.4 + 0.6 * k, (f, k) => { const [x, y] = c.stage.project([O.x, O.y, O.z]); f.uWarp.value.set(x, y, 0.25 - 0.1 * k, f.uWarp.value.w); });
    // Bụi, sỏi và ánh sáng xoáy vào tâm.
    const suck = async () => { for (let i = 0; i < 12 && !c.off; i++) { fx.emit({ n: 14, at: () => { const t = random() * 6.28; const r = 0.9 + random() * 1.5; return [c.B.x + cos(t) * r, 0.05 + random() * 0.5, c.B.z + sin(t) * r]; }, to: O, life: [0.45, 0.8], size: [0.015, 0.045], end: 0.2, color: [C, W, '#8a93a8'], glow: 2, swirl: 5 }); fx.shake(0.1); await c.wait(0.1); } }; suck();
    const g = twin(c); const f = g.fx; f.uSuck.value.set(0, H, 0, 0); const h0 = c.at(0); f.uRim && 0;
    await c.run(0.42, (k) => { g.group.position.set(h0.x, 0.28 * k, h0.z); f.uSuck.value.set(0, H - 0.28 * k, 0, 0.16 * k); g.rig.rotation.y = k * 0.8; g.rig.rotation.z = 0.1 * sin(k * 9); }, ease.io2);
    c.shot({ d: 5, look: c.at(-0.3, 1.25) }, 0.8); await c.run(0.86, (k) => { f.uSuck.value.w = 0.16 + 1.15 * k; g.rig.rotation.y = 0.8 + k * 3; f.uFlash.value.set(...new c.THREE.Color(C).toArray(), 0.35 * k); }, ease.in2);
    fx.kill([...fx.live].find((j) => j.obj === g.group) ?? {}); await c.wait(0.12);
    fx.base.uChroma = 0; c.sfx('bigboom'); c.sfx('shimmer'); fx.impact(0.06, '#02040c', '#ffffff'); fx.hit(O, { power: 1, color: W, stop: 0.12, flash: 0.45 }); fx.warp(O, 1.4, 0.6);
    fx.flare(O, { r: 2.62, a: C, b: W, dur: 0.52, d: 0.45 }); for (const r of [1.4, 2.4]) fx.ring(O, { r, a: C, b: W, power: 2.4, y: 0 }); fx.ring(O, { r: 1.9, dir: c.dir, a: C, b: W, power: 1.8, y: 0 }); c.sparks(O, { n: 90, speed: [3, 10] }); embers(c, O, { n: 70 });
    c.shot({ d: 5.2, el: 8, look: c.at(-0.2, 0.85) }, 0.45); c.arm(a, 0, 0.3); await c.wait(0.42); await c.settle(0.4, { hop: 0.12 });
  } },

  king: { name: 'Thiên lôi giáng', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col; const S = c.dist > 2.2 ? c.near(1.9) : c.A.clone(); const top = 1.55;
    c.open({ az: 52, el: 3, d: 6, fov: 35, look: c.at(-0.75, 1.15) }, 0.44); if (c.dist > 2.2) c.move(a, S, 0.3, ease.io2, { arc: 0.1 });
    await c.wait(0.26); c.sfx('charge'); fx.pulse('uDesat', 0.55, 1.9, (k) => (k < 0.1 ? k * 10 : k > 0.75 ? (1 - k) * 4 : 1)); await c.pose(a, { sy: 0.82, x: 0.12 }, 0.2, ease.out2);
    // Nhảy vút lên, giơ búa hứng sét.
    c.sfx('jump'); fx.ring(S, { r: 1.4, a: C, b: W }); c.dust(S, { n: 14 }); c.shot({ el: -5, d: 6.3, look: c.at(-0.55, 1.9) }, 0.34); c.arm(a, -1.15, 0.24, ease.out2); c.pose(a, { sy: 1.05, x: -0.22 }, 0.2);
    const F = a.group.position.clone(); const P1 = c.V3(S.x, top, S.z).addScaledVector(c.dir, 0.35); await c.run(0.34, (k) => a.group.position.lerpVectors(F, P1, k), ease.out2);
    c.run(0.75, (k, r) => { a.group.position.y = top + 0.12 * sin(r * PI); }, ease.linear);
    for (let i = 0; i < 4; i++) { const t = c.tip(a, 0.85); c.sfx('thunder', { rate: 0.9 + i * 0.12, vol: 0.8 }); fx.bolt([t.x + (random() - 0.5) * 2.4, 7.5, t.z + (random() - 0.5) * 2.4], () => c.tip(a, 0.85), { dur: 0.26, w: 0.05 + i * 0.014, a: C, b: W, power: 2.4, branches: 4 }); fx.flash(C, 0.16 + 0.05 * i, 0.12); fx.light(t, C, 30, 0.3); fx.shake(0.18 + i * 0.05); c.flash(a, C, 0.2, 0.5); c.sparks(t, { n: 14 }); a.fx.uGlowPulse.value = 1.6 + i * 0.7; await c.wait(0.13); }
    c.gather(c.tip(a, 0.85), { n: 50, r: 1.3, life: [0.12, 0.26] }); await c.wait(0.16);
    // Bổ xuống như sao băng.
    c.sfx('whoosh'); fx.speed(0.9, 0.3, C); fx.radial(0.5, 0.35, c.at(0, 0.6)); const tr = c.trail(a, { from: 0.3, dur: 0.2, power: 3 }); c.arm(a, 1.35, 0.13, ease.in2); c.pose(a, { x: 0.4 }, 0.13); c.shot({ el: 8, d: 5.6, look: c.at(-0.2, 0.85) }, 0.16);
    await c.move(a, c.at(-0.72, 0.12), 0.13, ease.in2, { after: 5 }); tr.stop();
    const P = c.at(0, 0.5); c.sfx('bigboom'); c.sfx('thunder', { vol: 1.2 }); c.sfx('shatter'); fx.impact(0.08, '#03060f', '#e6fbff'); fx.hit(P, { power: 1.35, color: C, stop: 0.17, flash: 0.5 }); fx.warp(P, 1.2, 0.5);
    fx.bolt(c.at(0.2, 8, 0.3), c.at(0, 0), { dur: 0.6, w: 0.17, a: C, b: W, power: 2.6, branches: 5, jag: 0.1 }); fx.pillar(c.B, { r: 0.55, h: 7, dur: 0.55, a: C, b: W, power: 1.3 }); fx.shell(P, { r0: 0.2, r1: 1.35, a: C, b: W, dur: 0.45 });
    for (let i = 0; i < 9; i++) { const t = (i / 9) * 6.28 + random() * 0.4; const r = 1.5 + random() * 1.1; fx.bolt(c.at(0, 0.08), [c.B.x + cos(t) * r, 0.05, c.B.z + sin(t) * r], { dur: 0.5 + random() * 0.4, w: 0.034, a: C, b: W, power: 2, branches: 1, jag: 0.22 }); }
    burst(c, { at: [0, 0.1, 0], power: 4, up: 2.8, glow: 2.4 }); c.sparks(P, { n: 90, dir: [0, 0.6, 0], cone: 1, speed: [3, 11] }); fx.ring(c.B, { r: 3.4, a: C, b: W, power: 2.6 }); fx.ring(c.B, { r: 2.4, a: '#d8dde8', b: C, style: 1 }); fx.decal(c.B, { r: 2.1, a: C, hot: 1, life: 2.6 }); fx.decal(c.B, { kind: 'scorch', r: 1.5, b: C, hot: 0.8, life: 2.4 });
    await c.wait(0.2); fx.slow(0.45, 0.35); c.run(0.6, (k) => { a.fx.uGlowPulse.value = 3.6 - 2.6 * k; }); for (let i = 0; i < 4 && !c.off; i++) { const t = random() * 6.28; fx.bolt(c.at(0, 0.05), [c.B.x + cos(t) * 1.4, 0.05, c.B.z + sin(t) * 1.4], { dur: 0.22, w: 0.02, a: C, b: W, branches: 1 }); await c.wait(0.09); }
    c.arm(a, 0, 0.3); await c.settle(0.38, { hop: 0.15 });
  } },
};
void max;
