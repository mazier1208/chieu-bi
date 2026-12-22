// Truyện tranh: khói bông, chữ nổ, sao xẹt và những pha hài hước.
const { PI, sin, cos, random, min, max } = Math;
const RED = '#ff2e55'; const YEL = '#ffd21f'; const SKY = '#2fc8ff';
const puff = (c, p, o = {}) => c.fx.emit({ n: 12, at: p, ball: 0.22, cone: 1, speed: [0.8, 2.2], drag: 4.2, up: 0.2, life: [0.3, 0.65], size: [0.12, 0.26], end: 0.15, color: ['#ffffff', '#f0ecff', '#d9d2f5'], shape: 'puff', add: false, ...o });
const stars = (c, p, o = {}) => c.fx.emit({ n: 16, at: p, cone: 1, speed: [2, 5], drag: 2.6, gravity: 5, up: 1, life: [0.5, 1], size: [0.06, 0.13], end: 0.3, color: [YEL, '#ffffff', SKY, RED], shape: 'star', add: false, spin: 5, ...o });
const pop = (c, str, p, o = {}) => c.fx.text(str, p, { size: 2.1, color: '#fff14a', second: '#ffb400', stroke: '#15101f', star: true, starColor: RED, dur: 0.95, rot: -0.12 + random() * 0.08, ...o });
const splat = (c, o = {}) => c.fx.shatter(c.v, { inner: '#ffffff', glow: 0.5, cells: 44, ...o });

export default {
  pawn: { name: 'Ẩn thân trảm', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 78, el: 9, d: 4.1, look: c.at(-0.2, 0.66) }, 0.38);
    await c.pose(a, { sy: 0.86 }, 0.24, ease.out2); await c.wait(0.1);
    c.sfx('pop'); puff(c, c.on(a, 0, 0.4, 0), { n: 18 }); c.hide(a); await c.wait(0.16);
    // Chớp hiện ba phía, mỗi lần một nhát.
    const spots = [[-0.35, 0.95, 0.85, 0.5], [0.3, 0.8, -0.9, -0.45], [-0.75, 0.15, -0.1, 1.2]];
    for (const [i, [d, y, s, r]] of spots.entries()) {
      const P = c.at(d, y, s); a.group.position.copy(P); a.rig.rotation.set(0.25, 0, 0); a.rig.scale.set(1, 1, 1); a.group.rotation.y = Math.atan2(c.B.x - P.x, c.B.z - P.z); c.show(a); puff(c, P, { n: 6, size: [0.08, 0.16] });
      c.sfx('slash', { rate: 1 + i * 0.12 }); c.arm(a, -1.4, 0.02).then(() => c.arm(a, 1.6, 0.08, ease.in2));
      c.move(a, c.at(-d * 0.35, max(0.1, y * 0.4), -s * 0.75), 0.13, ease.in2, { after: 3, flash: '#ffffff', fade: 0.45 });
      await c.wait(0.05); fx.slash(c.at(0, c.h * 0.55), { r: 0.95, sweep: 3.6, tail: 0.75, thick: 0.34, style: 2, a: '#ffffff', b: i === 2 ? RED : SKY, dur: 0.26, roll: r * 2, face: true });
      c.flash(v, '#ffffff', 0.09, 0.9); c.flinch(0.16, 0.12); fx.shake(0.28); fx.stop(0.035); c.sfx('hit', { vol: 0.5 }); await c.wait(0.09); puff(c, a.group.position, { n: 6, size: [0.08, 0.16] }); c.hide(a); await c.wait(0.045);
    }
    // Đáp xuống sau lưng, tra kiếm vào vỏ.
    const D = c.at(1.0); a.group.position.copy(D); a.group.rotation.y = c.yaw; a.rig.rotation.set(0.18, 0, 0); a.rig.scale.set(1.06, 0.86, 1.06); a.nodes.arm?.rotation.set(0.9, 0, 0); c.show(a); puff(c, D, { n: 12, flat: 1 }); c.sfx('sword');
    c.shot({ az: 84, d: 3.8, look: c.at(0.3, 0.6) }, 0.2); await c.wait(0.26);
    fx.impact(0.11, '#20063a', '#ff4d70'); c.sfx('slice'); fx.cut(c.at(0, c.h * 0.5), c.push(0.9, 0.42), { len: 2, w: 0.09, a: '#ffffff', b: '#ffffff', style: 2, dur: 0.3 }); fx.stop(0.11); fx.shake(0.45);
    pop(c, 'XOẸT!', c.at(0.1, c.h + 0.45)); const n = [c.push(-0.42)[0], 0.9, c.push(-0.42)[2]];
    fx.slice(v, n, [c.h * 0.3, c.h * 0.58], { color: '#ffffff', power: 1.6, life: 0.85, update: (g, i, k, t) => { const s = i - 1; const q = max(0, t - 0.08); g.group.position.set(c.B.x + (c.side.x * s * 0.5 + c.dir.x * 0.1 * s) * q * 2, max(-0.05, (i ? 0.55 : 0) * q * 2 - q * q * 5 * (i ? 0.8 : 0)), c.B.z + (c.side.z * s * 0.5 + c.dir.z * 0.1 * s) * q * 2); g.rig.rotation.z = s * q * 1.3; if (k > 0.62) g.rig.scale.setScalar(max(0.01, 1 - (k - 0.62) / 0.38)); } });
    c.run(0.5, null).then(() => { if (!c.off) { puff(c, c.at(0, 0.4), { n: 26, ball: 0.4 }); stars(c, c.at(0, 0.5), { n: 14 }); c.sfx('pop'); } });
    c.arm(a, 0, 0.3); await c.pose(a, { x: 0, s: 1 }, 0.5); await c.settle(0.36, { hop: 0.3 });
  } },

  rook: { name: 'Mưa tên lửa', async play(c) {
    const { a, v, fx, ease } = c; const T = c.THREE;
    c.open({ az: 62, el: 10, d: 5, look: c.at(-0.65, 0.85) }, 0.42);
    if (c.dist > 2.5) c.move(a, c.near(2.1), 0.36, ease.io2, { arc: 0.08 }); else c.sfx('robot');
    await c.wait(0.34); c.sfx('robot'); c.arm(a, -1.5, 0.22, ease.back); await c.pose(a, { sy: 0.88, x: -0.08 }, 0.22, ease.out2);
    const N = 6; const hits = []; const up = new T.Vector3(0, 1, 0);
    for (let i = 0; i < N; i++) {
      const F = c.on(a, (i % 2 ? 0.2 : -0.2), a.height * 0.82, -0.05); const s = (i % 2 ? 1 : -1) * (0.5 + 0.35 * random()); const G = i === N - 1 ? c.at(0, c.h * 0.5) : c.at(-0.15 + random() * 0.3, c.h * (0.25 + 0.5 * random()), (random() - 0.5) * 0.3); const C1 = F.clone().add(c.V3(c.side.x * s - c.dir.x * 0.25, 1.35 + random() * 0.4, c.side.z * s - c.dir.z * 0.25)); const C2 = c.at(-0.7, 2.2 + random() * 0.3, s * 1.1); const curve = new T.CubicBezierCurve3(F, C1, C2, G);
      c.sfx('launch', { rate: 1 + i * 0.06, vol: 0.6 }); puff(c, F, { n: 5, size: [0.07, 0.13] }); a.rig.rotation.x = -0.14; c.pose(a, { x: -0.05 }, 0.07);
      const big = i === N - 1; const dur = 0.62 + i * 0.015; let last = 0;
      fx.prop('tenlua', { life: dur, update: (g, k, t) => { const e = k * (0.55 + 0.45 * k); curve.getPoint(e, g.position); const d = curve.getTangent(e).normalize(); g.quaternion.setFromUnitVectors(up, d); g.rotateY(t * 9); g.scale.setScalar((big ? 1.25 : 0.85) * min(1, t / 0.07 + 0.2)); if (t - last > 0.028) { last = t; fx.emit({ n: 1, at: g.position.clone().addScaledVector(d, -0.2), life: 0.42, size: [0.05, 0.09], end: 0.3, color: ['#ffffff', '#ffd9a0'], shape: 'puff', add: false }); } } });
      hits.push(c.run(dur, null).then(() => { if (c.off) return; if (!big) { c.sfx('boom', { vol: 0.55, rate: 1.1 + i * 0.05 }); fx.explode(G, { style: 'comic', size: 0.5, a: i % 2 ? '#ff7a1f' : YEL }); fx.shake(0.28); c.flash(v, '#ff9a3c', 0.12, 0.7); } }));
      await c.wait(0.075);
    }
    await hits[N - 1]; const P = c.at(0, c.h * 0.5); fx.impact(0.09, '#2a0a12', '#ffd21f'); c.sfx('bigboom'); fx.hit(P, { power: 1.15, color: '#ffcf6a', stop: 0.13, flash: 0.3 });
    fx.explode(P, { style: 'comic', size: 1.35, a: YEL }); pop(c, 'BÙM!', c.at(0, c.h + 0.55), { size: 2.2 }); puff(c, P, { n: 26, speed: [1.5, 4.5], size: [0.2, 0.42], life: [0.5, 1.1], color: ['#ffffff', '#ffe2a8', '#ff9a4a', '#5a4b63'] });
    splat(c, { at: c.push(-0.3, 0.3), push: c.push(1.6), power: 2.6, up: 3.2, inner: '#ff8a2a', glow: 1 }); stars(c, P, { n: 18 }); fx.decal(c.B, { kind: 'scorch', r: 1.35, life: 1.9, b: '#ff7a1f', hot: 0.4 });
    c.shot({ d: 4.3, look: c.at(-0.2, 0.75) }, 0.3); await c.wait(0.45); c.arm(a, 0, 0.25); await c.pose(a, { sy: 1.04, x: 0 }, 0.16); await c.settle(0.4, { hop: 0.2 });
  } },

  knight: { name: 'Húc bay lên màn hình', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 66, el: 8, d: 4.7, look: c.at(-0.8, 0.7) }, 0.4); const S = c.near(2.5);
    const F = a.group.position.clone(); await c.run(0.28, (k, r) => { a.group.position.lerpVectors(F, S, k); a.group.position.y = 0.7 * 4 * r * (1 - r); }, ease.io2); puff(c, S, { n: 8, flat: 1 });
    for (let i = 0; i < 2; i++) { c.sfx('dust'); puff(c, c.on(a, 0, 0.05, -0.35), { n: 6, dir: c.push(-1, 0.4), cone: 0.4, speed: [1.5, 3] }); await c.pose(a, { x: 0.16, pz: -0.14 }, 0.07); await c.pose(a, { x: 0.05, pz: 0 }, 0.07); }
    await c.pose(a, { x: -0.3, sy: 0.88, pz: -0.25 }, 0.18, ease.out2); c.sfx('whoosh'); fx.speed(0.9, 0.32); c.pose(a, { x: 0.5, sy: 1.08, pz: 0 }, 0.07);
    await c.move(a, c.near(0.66), 0.14, ease.in2, { after: 5, flash: '#ffffff', tick: () => puff(c, a.group.position, { n: 2, size: [0.08, 0.16] }) });
    const P = c.hitAt(0.5); fx.impact(0.08, '#20063a', '#ffffff'); c.sfx('hit'); c.sfx('boom'); fx.hit(P, { power: 1, color: '#ffffff', stop: 0.14, flash: 0.25 }); fx.star(P, { r: 0.95, a: '#ffffff', b: YEL, points: 13 }); pop(c, 'RẦM!', c.at(-0.3, c.h + 0.5), { size: 1.6, dur: 0.6 }); stars(c, P, { n: 12 }); fx.ring(c.B, { r: 1.9, style: 2, a: '#ffffff', b: SKY, power: 1, dur: 0.35 });
    // Nạn nhân bay thẳng vào ống kính rồi trượt xuống.
    const V0 = v.group.position.clone(); const y0 = v.group.rotation.y;
    if (c.full) {
      const cam = c.stage.camera; const f = c.V3(0, 0, -1).applyQuaternion(cam.quaternion); const u = c.V3(0, 1, 0).applyQuaternion(cam.quaternion); const E = cam.position.clone().addScaledVector(f, 1.55).addScaledVector(u, -c.h * 0.42); const face = Math.atan2(cam.position.x - E.x, cam.position.z - E.z);
      const q0 = v.rig.quaternion.clone(); await c.run(0.3, (k, r) => { v.group.position.lerpVectors(V0, E, k); v.group.position.y += 0.5 * sin(r * PI); v.rig.rotation.set(r * PI * 4, 0, sin(r * PI) * 0.5); v.group.rotation.y = y0 + (face - y0) * k; }, ease.in2); void q0;
      v.rig.rotation.set(0, 0, 0.16); v.rig.scale.set(1.25, 1.12, 0.32); c.sfx('squash'); c.sfx('glass'); fx.shake(0.9); fx.stop(0.09); fx.flash('#ffffff', 0.5, 0.16);
      const lens = fx.mesh(new c.THREE.PlaneGeometry(2, 2), 'decal', { a: '#ffffff', b: '#ffffff', p: [0, 1, 0.9, 0.55], add: 0, power: 1 }); lens.userData.own = true; lens.material.depthTest = false; lens.renderOrder = 40; fx.spawn(lens, 1.05, (k) => { lens.position.copy(cam.position).addScaledVector(f, 1.3); lens.quaternion.copy(cam.quaternion); lens.scale.setScalar(0.42); lens.material.uniforms.uK.value = 0.85 * (k > 0.8 ? (1 - k) * 5 : 1); lens.material.uniforms.uP.value.y = min(1, 0.55 + k * 2); });
      c.arm(v, 2.2, 0.1); await c.wait(0.42); c.sfx('slide'); const E2 = v.group.position.clone(); await c.run(0.5, (k) => { v.group.position.copy(E2).addScaledVector(u, -1.7 * k); v.rig.rotation.z = 0.16 + 0.25 * k; }, ease.in2); c.hide(v);
    } else { await c.run(0.5, (k, r) => { v.group.position.set(V0.x + c.dir.x * 4 * k, 1.2 * 4 * r * (1 - r), V0.z + c.dir.z * 4 * k); v.rig.rotation.x = -r * 12; v.rig.scale.setScalar(1 - 0.8 * r); }); puff(c, v.group.position, { n: 12 }); c.hide(v); }
    c.pose(a, { x: -0.1, sy: 1 }, 0.2); await c.settle(0.36, { hop: 0.35 });
  } },

  bishop: { name: 'Đe trăm tấn', async play(c) {
    const { a, v, fx, ease } = c; const T = c.THREE;
    c.open({ az: 70, el: 9, d: 5, look: c.at(-0.45, 0.85) }, 0.42);
    if (c.dist > 2.2) c.move(a, c.near(1.8), 0.34, ease.io2, { arc: 0.1 });
    await c.wait(0.3); c.sfx('magic'); c.arm(a, -0.7, 0.18, ease.out2); await c.pose(a, { x: -0.12 }, 0.2); c.arm(a, 0.85, 0.12, ease.in2); c.gather(c.tip(a), { n: 20, r: 0.6, shape: 'star', add: false, size: [0.04, 0.08], color: [YEL, SKY, '#ffffff'] });
    c.shot({ el: 3, d: 5.5, look: c.at(-0.25, 1.3) }, 0.3); await c.wait(0.12);
    const top = c.at(0, 2.75); c.sfx('pop'); puff(c, top, { n: 22, ball: 0.5, size: [0.2, 0.36] }); fx.shadow(c.B, { r0: 1.8, r1: 1.05, dur: 1.0, alpha: 0.6 });
    const st = { y: 2.35, sq: 0, w: 0, k: 1 };
    const an = fx.prop('de', { update: (g, k, t) => { g.position.set(c.B.x, st.y + (st.y > 2 ? 0.05 * sin(t * 12) : 0), c.B.z); g.rotation.set(0, c.yaw + PI / 2 + (c.sgn > 0 ? 0 : PI), st.w); g.scale.set(0.95 * (1 + st.sq * 0.18) * st.k, 0.95 * (1 - st.sq * 0.22) * st.k, 0.95 * (1 + st.sq * 0.18) * st.k); } });
    for (const s of [1, -1]) { const lb = fx.label('100 TẤN', 0.62, 0.2); lb.position.set(0.02, 0.645, s * 0.262); if (s < 0) lb.rotation.y = PI; an.add(lb); }
    c.pose(v, { x: -0.22 }, 0.2); await c.wait(0.5); v.fx.uWobble.value = 0.02; await c.wait(0.12);
    c.sfx('fallwhistle'); await c.run(0.17, (k) => { st.y = 2.35 + (c.h * 0.92 - 2.35) * k; }, ease.in2); v.fx.uWobble.value = 0;
    c.pose(v, { sy: 0.055, x: 0 }, 0.045); await c.run(0.045, (k) => { st.y = c.h * 0.92 * (1 - k) + 0.06; });
    c.sfx('anvil'); c.sfx('squash'); fx.impact(0.09, '#20063a', '#ffffff'); fx.hit(c.at(0, 0.4), { power: 1.2, color: '#ffffff', stop: 0.15, flash: 0.25 }); v.rig.scale.set(1.75, 0.06, 1.75); v.rig.position.y = 0.01;
    c.shot({ el: 9, d: 4.8, look: c.at(-0.2, 0.7) }, 0.12); pop(c, 'BẸP!', c.at(0, 1.45), { size: 2 }); puff(c, c.at(0, 0.1), { n: 26, flat: 1, speed: [2, 5], size: [0.16, 0.32] }); fx.ring(c.B, { r: 2.5, style: 2, a: '#ffffff', b: YEL, power: 1, dur: 0.4 }); fx.decal(c.B, { r: 1.5, life: 2.2 }); stars(c, c.at(0, 0.4), { n: 12 });
    c.run(0.3, (k) => { st.sq = (1 - k) * cos(k * 16); }); await c.wait(0.5);
    // Đe biến mất, nạn nhân mỏng như tờ giấy bay đi.
    c.sfx('pop'); puff(c, c.at(0, 0.5), { n: 22, ball: 0.5, size: [0.2, 0.34] }); c.run(0.09, (k) => { st.k = max(0.01, 1 - k); }).then(() => an.stop()); await c.wait(0.12);
    const V = v.group.position.clone(); c.sfx('whoosh', { vol: 0.4 }); await c.run(0.62, (k, r) => { v.group.position.set(V.x + c.dir.x * 1.6 * k, 1.5 * k + 0.12 * sin(r * 16), V.z + c.dir.z * 1.6 * k); v.rig.rotation.set(sin(r * 13) * 0.7, r * 3, cos(r * 11) * 0.6); v.rig.scale.set(1.75 * (1 - 0.55 * r), 0.06, 1.75 * (1 - 0.55 * r)); }, ease.out2);
    puff(c, v.group.position, { n: 12 }); c.sfx('pop'); c.hide(v); c.arm(a, 0, 0.3); await c.settle(0.38, { hop: 0.22 });
  } },

  queen: { name: 'Cầu vồng ngôi sao', async play(c) {
    const { a, v, fx, ease } = c; const RB = ['#ff4d6d', '#ff9a3c', '#ffe14a', '#5ee07a', '#3fb8ff', '#a56bff'];
    c.open({ az: 74, el: 9, d: 4.9, look: c.at(-0.75, 0.85) }, 0.42); if (c.dist > 2.4) c.move(a, c.near(2), 0.36, ease.io2, { arc: 0.12 });
    await c.wait(0.24); c.sfx('magic'); c.pose(a, { y: PI * 2, py: 0.28 }, 0.55, ease.io2); await c.arm(a, -0.5, 0.3, ease.out2); const tip0 = c.tip(a);
    c.gather(tip0, { n: 40, r: 1, shape: 'star', add: false, size: [0.04, 0.1], color: RB, life: [0.25, 0.5] }); fx.star(tip0, { r: 0.4, points: 5, depth: 0.5, a: '#ffffff', b: YEL, dur: 0.55, spin: 6 }); await c.wait(0.32); a.rig.rotation.y = 0;
    await c.arm(a, 0.95, 0.1, ease.in2); c.sfx('laser'); c.sfx('shimmer'); fx.shake(0.35); fx.speed(0.5, 0.6, '#ffffff');
    // Sáu dải cầu vồng song song uốn nhẹ.
    const H = c.h * 0.52; const from = () => c.tip(a); const t0 = c.stage.time; const beams = RB.map((col, i) => fx.beam((k, t) => { const p = from(); p.y += (2.5 - i) * 0.03; return p; }, (k, t) => { const g = min(1, t / 0.1); const p = from(); const q = c.at(1.9, H + (2.5 - i) * 0.105 + 0.03 * sin(t * 20 + i)); return p.lerp(q, g); }, { w: 0.062, dur: 0.95, a: col, b: col, style: 2, add: 0, power: 1.1, width: (k) => (k > 0.8 ? (1 - k) * 5 : 1) })); void t0; void beams;
    c.run(0.8, null); const loop = async () => { for (let i = 0; i < 9; i++) { if (c.off) return; stars(c, c.at(0, H), { n: 5, dir: c.push(1, 0.3), cone: 0.8, color: RB }); fx.emit({ n: 3, at: c.at(-0.9 + random() * 1.4, H, (random() - 0.5) * 0.4), speed: 0.3, life: 0.5, size: [0.05, 0.1], color: ['#ffffff'], shape: 'star', add: false, spin: 4 }); await c.wait(0.08); } }; loop();
    v.fx.uFlash.value.set(1, 1, 1, 0); c.sfx('charge'); await c.run(0.62, (k) => { v.fx.uFlash.value.w = 0.25 + 0.7 * k; v.fx.uWobble.value = 0.02 + 0.03 * k; v.rig.position.y = 0.32 * k; v.rig.scale.setScalar(1 + 0.14 * k + 0.04 * sin(k * 50)); });
    c.sfx('sparkle'); c.sfx('pop'); fx.stop(0.08); fx.hit(c.at(0, H), { power: 0.7, color: '#ffffff', stop: 0.08, flash: 0.4 }); c.hide(v); fx.star(c.at(0, H + 0.2), { r: 1.35, points: 16, a: '#ffffff', b: '#ff8fd0', dur: 0.4 }); pop(c, 'LẤP LÁNH!', c.at(0, c.h + 0.5), { size: 1.5, color: '#ffffff', second: '#ffd0f0', starColor: '#ff5fb8' });
    stars(c, c.at(0, H + 0.2), { n: 70, ball: 0.3, speed: [1.5, 6], color: RB, life: [0.7, 1.5], size: [0.06, 0.15] }); puff(c, c.at(0, H), { n: 14, color: ['#ffd0f0', '#ffffff', '#d5f1ff'] }); fx.ring(c.at(0, H), { r: 1.9, style: 2, a: '#ffffff', b: '#ff8fd0', power: 1, y: 0 });
    c.shot({ d: 4.4, look: c.at(-0.4, 0.8) }, 0.4); c.arm(a, 0, 0.35); await c.wait(0.42); await c.settle(0.42, { hop: 0.2 });
  } },

  king: { name: 'Bay màu', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 64, el: 8, d: 5.2, look: c.at(-0.4, 0.95) }, 0.44); await c.wait(0.22);
    // Rút ra cây búa khổng lồ.
    const st = { ang: -0.4, k: 0.01, lift: 0 }; const piv = c.at(-c.dist + 0.1, 0.55, 0);
    c.sfx('pop'); puff(c, c.at(-c.dist, 1.6), { n: 16, size: [0.16, 0.3] });
    const ham = fx.prop('buahoat', { update: (g) => { g.position.copy(piv); g.position.y += st.lift; g.rotation.order = 'YXZ'; g.rotation.set(0, c.yaw + st.ang, 0); g.rotateX(st.tilt ?? 0.35); g.scale.setScalar(st.k * 0.86); } });
    c.pose(a, { y: -0.5 }, 0.3); await c.run(0.24, (k) => { st.k = max(0.01, k); st.tilt = 0.2 - 0.35 * k; }, ease.back);
    c.sfx('charge'); c.shot({ d: 5.5, look: c.at(-0.5, 1.05) }, 0.4); c.pose(a, { y: -1.35, sy: 0.92 }, 0.36, ease.out2); await c.run(0.42, (k) => { st.ang = -0.4 - 1.75 * k; st.tilt = -0.15 + 1.45 * k; }, ease.out2); await c.wait(0.08);
    // Vung ngang như đánh bóng chày.
    c.sfx('whoosh'); fx.speed(0.7, 0.3); c.pose(a, { y: 0.4, sy: 1.04 }, 0.13); const tr = fx.trail(() => { const o = ham.localToWorld(c.V3(0, 1.3, 0)); const p = ham.localToWorld(c.V3(0, 2.1, 0)); return [o, p]; }, { a: '#ffffff', b: '#ffffff', style: 1, dur: 0.12 });
    await c.run(0.12, (k) => { st.ang = -2.15 + 2.1 * k; }, ease.in2);
    const P = c.at(0, 0.62); fx.impact(0.1, '#20063a', '#ffd21f'); c.sfx('hit'); c.sfx('bigboom'); fx.hit(P, { power: 1.2, color: '#ffffff', stop: 0.17, flash: 0.25 }); fx.star(P, { r: 1.2, a: '#ffffff', b: YEL, points: 14, dur: 0.4 }); stars(c, P, { n: 20 }); v.rig.scale.set(1.2, 0.8, 1.2);
    c.run(0.2, (k) => { st.ang = -0.05 + 1.5 * k; }, ease.out3); tr.stop();
    // Bay vút lên trời thành một đốm sao.
    const back = c.at(0).sub(c.stage.camera.position).setY(0).normalize(); const E = c.at(0).addScaledVector(back, 26); E.y = 15.5; const V0 = v.group.position.clone(); c.sfx('launch');
    c.shot({ el: 1, d: 5.9, look: c.at(0.1, 1.9) }, 0.45); let last = 0;
    await c.run(0.72, (k, r) => { v.group.position.lerpVectors(V0, E, k); v.rig.rotation.set(-r * 20, r * 9, 0); v.rig.scale.setScalar(1 - 0.5 * r); if (r - last > 0.05 && r < 0.75) { last = r; puff(c, v.group.position, { n: 2, size: [0.1 + r * 0.6, 0.18 + r], speed: 0.2 }); } }, ease.linear);
    c.hide(v); const tw = E.clone(); c.sfx('twinkle'); fx.star(tw, { r: 2.6, points: 4, depth: 0.82, inner: 0.7, a: '#ffffff', b: '#fff6b0', dur: 0.5, turn: 0, spin: 2.4 }); fx.glow(tw, { r: 4, flat: false, a: '#fff6b0', dur: 0.5 });
    pop(c, 'BAY MÀU!', c.at(0, 1.75), { size: 1.8, dur: 1 }); await c.wait(0.42); c.sfx('pop'); puff(c, ham.localToWorld(c.V3(0, 1.4, 0)), { n: 14, size: [0.16, 0.3] }); ham.stop(); c.shot({ el: 9, d: 5, look: c.at(-0.2, 0.8) }, 0.35); await c.wait(0.12); await c.settle(0.42, { hop: 0.2 });
  } },
};
