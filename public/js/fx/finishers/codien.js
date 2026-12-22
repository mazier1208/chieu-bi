// Cổ điển: đá cẩm thạch, vàng ròng và ánh sáng thiêng.
const GOLD = '#ffc14f'; const HOT = '#fff0c0'; const { PI, sin, cos, random } = Math;
const goldDust = (c, p, o = {}) => c.fx.emit({ n: 60, at: p, ball: 0.3, cone: 1, speed: [0.2, 0.9], up: 0.7, drag: 0.9, swirl: 0.25, life: [0.9, 1.9], size: [0.012, 0.03], end: 0.2, color: [GOLD, HOT, '#ff9d2e'], shape: 'glow', glow: 3.2, ...o });

export default {
  pawn: { name: 'Nhát đâm quyết định', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 74, el: 9, d: 3.7, look: c.at(-0.42, 0.5) }, 0.4); c.drift({ az: -6, d: -0.3 });
    c.sfx('charge'); c.gather(c.on(a, 0, a.height * 0.82, 0), { color: [GOLD, HOT], r: 0.9 });
    await c.pose(a, { sy: 0.84, x: -0.26, pz: -0.2 }, 0.36, ease.out2);
    await c.wait(0.07);
    c.sfx('whoosh'); fx.radial(0.54, 0.40, c.at(0, 0.6));
    c.pose(a, { sy: 1.08, x: 0.42, pz: 0 }, 0.1, ease.in2);
    await c.move(a, c.near(0.58), 0.1, ease.in2, { after: 4, flash: GOLD });
    const P = c.hitAt(0.55);
    fx.impact(0.06, '#1a0f05', '#fff3d0'); fx.hit(P, { power: 0.8, color: HOT, stop: 0.13 }); c.sfx('shatter'); c.sfx('hit');
    fx.shatter(v, { at: c.push(-0.2, c.h * 0.5), push: c.push(2.6), power: 1.5, up: 1.7, inner: GOLD, glow: 1.6 });
    fx.cut(P, c.push(1, 0.16), { len: 1.7, w: 0.045, a: GOLD, b: '#ffffff', dur: 0.4 });
    fx.ring(c.B, { r: 2, a: GOLD, b: HOT, style: 1 }); c.sparks(P, { n: 44, dir: c.push(1, 0.2), cone: 0.55, speed: [3, 9], color: [GOLD, HOT] }); c.dust(c.at(0, 0.3), { n: 16 });
    fx.slow(0.28, 0.45); c.shot({ d: 3.2, roll: -3, look: c.at(0.1, 0.5) }, 0.5);
    await c.pose(a, { sy: 1, x: 0.3 }, 0.3, ease.out2);
    await c.all(c.settle(0.32, { hop: 0.05 }), c.wait(0.42));
  } },

  knight: { name: 'Vó ngựa sấm sét', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 80, el: 7, d: 4.6, look: c.at(-0.7, 0.75) }, 0.42);
    c.sfx('neigh'); c.dust(c.A, { n: 10 });
    await c.pose(a, { x: -0.62, py: 0.12, pz: -0.12 }, 0.32, ease.out2);
    await c.pose(a, { x: -0.5, py: 0.06 }, 0.08);
    c.sfx('jump'); c.dust(c.A, { n: 14, speed: [1, 3] }); fx.ring(c.A, { r: 1, a: GOLD, b: HOT, power: 1.1, style: 1 });
    c.shot({ el: 1, d: 5.6, look: c.at(-0.3, 1.45) }, 0.36);
    const up = c.at(-0.12, 2.15); const F = a.group.position.clone();
    c.pose(a, { x: -0.15, py: 0, pz: 0 }, 0.4);
    await c.run(0.42, (k) => { a.group.position.lerpVectors(F, up, k); a.group.position.y = up.y * (1 - (1 - k) ** 2); }, ease.linear);
    c.pose(a, { x: 0.35 }, 0.14); c.gather(c.at(-0.1, 2.6), { color: [GOLD, HOT], r: 1.1, n: 30, life: [0.12, 0.22] });
    await c.wait(0.12);
    c.sfx('whoosh'); fx.radial(0.72, 0.35, c.at(0, 0.6)); c.shot({ el: 10, look: c.at(0, 0.45), d: 4.1 }, 0.14);
    await c.move(a, c.at(0, c.h * 0.8), 0.1, ease.in2, { after: 5, flash: GOLD });
    c.sfx('bigboom'); c.sfx('shatter');
    await c.all(c.pose(v, { sy: 0.18 }, 0.05, ease.in2), c.move(a, c.at(0, 0.1), 0.05, ease.linear));
    fx.impact(0.06, '#1a0f05', '#fff3d0'); fx.hit(c.at(0, 0.3), { power: 1.05, color: HOT, stop: 0.13 });
    v.rig.scale.set(1.4, 0.5, 1.4);
    fx.shatter(v, { at: [0, 0.35, 0], power: 3.2, up: 3.2, inner: GOLD, glow: 1.6 });
    fx.decal(c.B, { r: 1.7, a: GOLD, hot: 1, life: 2.2 }); fx.ring(c.B, { r: 2.7, a: GOLD, b: HOT, style: 1, power: 2.4 }); fx.ring(c.B, { r: 1.6, a: HOT, dur: 0.35 });
    c.dust(c.at(0, 0.1), { n: 34, speed: [1.5, 4.5] }); c.sparks(c.at(0, 0.2), { n: 50, dir: [0, 1, 0], cone: 0.9, color: [GOLD, HOT] });
    c.pose(a, { x: 0, sy: 0.82, py: 0 }, 0.05); a.group.position.y = 0;
    fx.slow(0.4, 0.35); await c.pose(a, { sy: 1 }, 0.4, ease.back);
    await c.settle(0.36);
  } },

  bishop: { name: 'Hoàng kim nhất trảm', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 88, el: 8, d: 4.3, look: c.at(-0.1, 0.66) }, 0.4);
    const S = c.near(1.5);
    if (c.dist > 1.7) { c.sfx('slide'); c.move(a, S, 0.34, ease.io2, { arc: 0.1 }); }
    await c.wait(0.36);
    c.gather(c.on(a, 0, a.height * 0.9, 0), { color: [GOLD, HOT], r: 0.8, n: 26 }); c.sfx('sword');
    await c.pose(a, { x: -0.18, sy: 0.93 }, 0.2, ease.out2);
    // Lướt xuyên qua, để lại một vệt chém.
    c.sfx('slash'); fx.radial(0.63, 0.35, c.at(0, 0.6)); c.pose(a, { x: 0.5, sy: 1.04 }, 0.06);
    const tilt = 0.62; const n = c.push(-sin(tilt) * 0.9, cos(tilt)); const mid = c.at(0, c.h * 0.52);
    await c.move(a, c.at(1.05, 0), 0.12, ease.io2, { after: 7, flash: GOLD, fade: 0.6 });
    c.v.fx.uFlash.value.set(1, 0.9, 0.6, 0);
    const D = c.push(cos(tilt), sin(tilt));
    fx.cut(mid, D, { len: 2.3, w: 0.055, a: GOLD, b: '#ffffff', dur: 0.75, power: 3.4 }); fx.chroma(0.4, 0.3); fx.flash(HOT, 0.25, 0.14);
    c.pose(a, { x: 0, sy: 1 }, 0.2, ease.out2); fx.desat(0.65, 0.5);
    await c.wait(0.42);
    // Hai nửa trượt khỏi nhau.
    c.sfx('slice'); fx.stop(0.05); fx.shake(0.3); c.sparks(mid, { n: 34, dir: D, cone: 0.35, color: [GOLD, HOT] });
    const h0 = c.h * 0.52 * n[1]; const slide = c.push(-cos(tilt), -sin(tilt));
    fx.slice(v, n, [h0], { color: GOLD, power: 3.6, life: 1.5, update: (g, i, k, t) => {
      if (i) { const s = Math.min(1, t / 0.5); const m = 0.42 * s * s; g.group.position.set(c.B.x + slide[0] * m, Math.max(0, slide[1] * m + (s >= 1 ? -((t - 0.5) ** 2) * 5 : 0) + 0.0), c.B.z + slide[2] * m); g.rig.rotation.x = 0.55 * Math.max(0, t - 0.32); }
      const d = Math.max(0, (t - 0.55) / 0.8); g.fx.uDissolve.value = Math.min(1, d); g.fx.uDissolveColor.value.setRGB(5, 2.6, 0.6); g.fx.uDissolveSoft.value = 0.14;
    } });
    await c.wait(0.5);
    c.sfx('dust'); goldDust(c, c.at(0, c.h * 0.4), { n: 90, box: [0.5, c.h * 0.8, 0.5] }); c.shot({ az: 70, d: 4, look: c.at(0.2, 0.62) }, 0.6);
    await c.wait(0.5);
    await c.settle(0.4, { hop: 0.12 });
  } },

  rook: { name: 'Thành trì giáng thế', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 72, el: 6, d: 4.8, look: c.at(-0.4, 0.7) }, 0.42);
    if (c.dist > 1.7) c.move(a, c.near(1.4), 0.32, ease.io2, { arc: 0.08 });
    await c.wait(0.3);
    c.sfx('charge'); await c.pose(a, { sy: 0.7 }, 0.2, ease.out2);
    c.sfx('launch'); const S = a.group.position.clone(); fx.ring(S, { r: 1.5, a: GOLD, b: HOT, style: 1 }); c.dust(S, { n: 22, speed: [1, 3.4] });
    c.pose(a, { sy: 1.18 }, 0.1); await c.move(a, [S.x, 6.5, S.z], 0.2, ease.in2, { after: 5, flash: GOLD });
    // Bóng đen lớn dần trên đầu nạn nhân.
    c.shot({ az: 60, el: -1, d: 4.4, look: c.at(0, 1.15), roll: 2 }, 0.3); c.sfx('fallwhistle');
    fx.shadow(c.B, { r0: 1.9, r1: 0.8, dur: 0.62 });
    c.pose(v, { x: -0.2 }, 0.2); await c.wait(0.44);
    a.group.position.set(c.B.x, 7.5, c.B.z); a.rig.rotation.set(0, 0, 0); fx.radial(0.63, 0.25, c.at(0, 0.6));
    await c.move(a, c.at(0, c.h * 0.86), 0.13, ease.in2, { after: 5, flash: GOLD });
    c.cut({ az: 64, el: 9, d: 4.7, look: c.at(0, 0.6), roll: 0 });
    c.pose(v, { sy: 0.12, x: 0 }, 0.05); await c.move(a, c.at(0, 0), 0.045, ease.linear);
    c.sfx('bigboom'); c.sfx('shatter'); fx.impact(0.07, '#1a0f05', '#fff3d0'); fx.hit(c.at(0, 0.3), { power: 1.2, color: HOT, stop: 0.15, flash: 0.5 });
    v.rig.scale.set(1.45, 0.4, 1.45); fx.shatter(v, { at: [0, 0.1, 0], power: 4.2, up: 2.2, inner: GOLD, glow: 1.2 });
    fx.decal(c.B, { r: 2.1, a: GOLD, hot: 0.9, life: 2.4 }); fx.ring(c.B, { r: 3.4, a: '#e9d6ae', b: HOT, style: 1, power: 1.8, dur: 0.75 }); fx.ring(c.B, { r: 2, a: GOLD, dur: 0.4 });
    c.dust(c.at(0, 0.1), { n: 54, speed: [2, 6], size: [0.2, 0.42] }); c.sparks(c.at(0, 0.15), { n: 40, dir: [0, 1, 0], cone: 1, color: [GOLD, HOT] });
    c.pose(a, { sy: 0.78 }, 0.04); fx.slow(0.45, 0.3); await c.pose(a, { sy: 1 }, 0.42, ease.back);
    await c.wait(0.2); await c.settle(0.2, { hop: 0 });
  } },

  queen: { name: 'Vũ điệu kim đao', async play(c) {
    const { a, v, fx, ease } = c; const N = 8;
    c.open({ az: 62, el: 16, d: 5, look: c.at(-0.25, 0.75) }, 0.45); c.drift({ az: 16 });
    if (c.dist > 2.1) c.move(a, c.near(1.75), 0.36, ease.io2, { arc: 0.1 });
    await c.wait(0.2); c.sfx('magic');
    fx.decal(c.B, { kind: 'circle', r: 1.35, life: 1.75, a: GOLD, b: HOT, power: 1.5 });
    c.run(0.9, (k) => { a.rig.position.y = 0.3 * sin(k * PI * 0.5); a.rig.rotation.y = k * PI * 2; }, ease.io2);
    // Tám thanh kim đao hiện ra quanh nạn nhân.
    const blades = []; const st = { spin: 0, r: 1.15 };
    for (let i = 0; i < N; i++) {
      const s = { i, a: (i / N) * PI * 2, fire: 0 }; const y = c.h * (0.42 + 0.3 * ((i * 3) % 4) / 3);
      s.g = fx.prop('kiemvang', { update: (g, k, t) => {
        const an = s.a + st.spin * 1.2; const e = ease.back(Math.min(1, Math.max(0, (t - i * 0.045) / 0.25))); const f = s.fire; const r = st.r * (1 - 2 * f);
        g.position.set(c.B.x + cos(an) * r, y + 0.03 * sin(t * 6 + i), c.B.z + sin(an) * r); g.scale.setScalar(Math.max(0.001, e * 0.78 * (s.gone ?? 1)));
        g.rotation.order = 'YXZ'; g.rotation.set(0, -an + PI / 2, PI / 2); g.rotation.set(PI / 2, -an - PI / 2, 0); g.fx.uFlash.value.set(1.6, 1.2, 0.5, Math.max(0, 0.8 - (t - i * 0.045) * 2.4));
      } });
      blades.push(s); if (i % 2 === 0) c.run(i * 0.045, null).then(() => c.sfx('sword', { vol: 0.4, rate: 1 + i * 0.05 }));
    }
    c.run(0.85, (k) => { st.spin = k * 1.4; st.r = 1.15 + 0.14 * k; }, ease.io2); await c.wait(0.86);
    // Lần lượt lao qua.
    const order = [0, 4, 2, 6, 1, 5, 3, 7]; fx.radial(0.36, 0.75, c.at(0, 0.6));
    for (const [n, i] of order.entries()) {
      const s = blades[i]; const an = s.a + st.spin * 1.2; c.sfx('slash', { vol: 0.7, rate: 0.9 + n * 0.05 });
      c.run(0.11, (k) => { s.fire = k; }, ease.in2).then(() => { fx.cut(c.at(0, s.g.position.y), [-cos(an), (n % 2 ? 0.12 : -0.12), -sin(an)], { len: 1.6, w: 0.03, a: GOLD, b: '#ffffff', dur: 0.4 }); c.sparks([c.B.x, s.g.position.y, c.B.z], { n: 8, dir: [-cos(an), 0.2, -sin(an)], cone: 0.4, color: [GOLD, HOT] }); c.flash(v, '#ffe9b0', 0.1, 0.32); fx.shake(0.16); c.run(0.3, (k) => { s.gone = 1 - k; }); });
      await c.wait(n > 5 ? 0.05 : 0.066);
    }
    await c.wait(0.12); c.sfx('shimmer'); fx.stop(0.08); fx.flash(HOT, 0.45, 0.35); fx.chroma(0.6, 0.4); fx.radial(0.4, 0.35, c.at(0, 0.6));
    for (const s of blades) s.g.stop(0.05);
    fx.pillar(c.B, { r: 0.55, h: 5, dur: 0.9, a: GOLD, b: HOT, power: 1.1 }); goldDust(c, c.at(0, c.h * 0.5), { n: 130, box: [0.55, c.h * 0.9, 0.55], up: 1.6, life: [0.9, 2.1] });
    fx.ring(c.B, { r: 2, a: GOLD, b: HOT }); c.shot({ az: 46, el: 10, d: 4.4 }, 0.9);
    await fx.dissolve(v, 0.62, { color: '#ffb84a', power: 4, dir: [0, 1, 0, 0.35], soft: 0.16 });
    await c.settle(0.4, { hop: 0.1 });
  } },

  king: { name: 'Thiên phán', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 48, el: 12, d: 4.6, look: c.at(-0.35, 0.85) }, 0.45); c.drift({ az: 9 });
    await c.wait(0.28); c.sfx('bell'); fx.decal(c.B, { kind: 'circle', r: 1.25, life: 2.3, a: GOLD, b: HOT, power: 1.7 }); fx.ring(c.A, { r: 1.2, a: GOLD, b: HOT, power: 1.2 });
    c.run(1.4, (k) => { a.rig.position.y = 0.16 * sin(k * PI); });
    // Vương miện hiện trên đầu nạn nhân rồi giáng xuống thành cột sáng.
    const crown = fx.prop('vuongmien', { life: 1.15, update: (g, k, t) => { const e = ease.back(Math.min(1, t / 0.3)); g.position.copy(c.at(0, c.h + 0.95 - 0.6 * ease.io2(Math.min(1, t / 0.8)))); g.rotation.y = t * 2.2; g.scale.setScalar(Math.max(0.001, e * (1.25 - 0.3 * k))); g.fx.uFlash.value.set(2, 1.5, 0.7, t < 0.3 ? 1 - t / 0.3 : k > 0.75 ? (k - 0.75) * 4 : 0); } });
    c.gather(c.at(0, c.h + 1), { n: 70, r: 1.7, color: [GOLD, HOT], life: [0.4, 0.8] });
    c.run(0.8, (k) => { v.rig.rotation.x = 0.22 * k; v.fx.uWobble.value = 0.012 * k; });
    c.shot({ el: 0, d: 5.4, look: c.at(-0.1, 1.2) }, 0.7); await c.wait(0.86);
    c.sfx('holy'); c.sfx('bigboom', { vol: 0.7 }); fx.flash(HOT, 0.5, 0.4); fx.hit(c.at(0, 1), { power: 0.7, color: HOT, stop: 0.1, flash: 0 }); crown.stop(0.02);
    fx.pillar(c.B, { r: 0.75, h: 9, dur: 1.35, a: GOLD, b: HOT, power: 2.1, speed: -4 }); fx.pillar(c.B, { r: 1.3, h: 9, dur: 1.1, a: '#ffae3d', b: HOT, power: 0.5, speed: -3 });
    fx.ring(c.B, { r: 3.1, a: GOLD, b: HOT, power: 2.2, dur: 0.8 }); fx.ring(c.B, { r: 2, a: HOT, dur: 0.4 }); c.shot({ el: 8, d: 5.2, look: c.at(-0.1, 1) }, 0.6); fx.radial(0.35, 0.6, c.at(0, 1));
    goldDust(c, c.at(0, c.h * 0.5), { n: 150, box: [0.7, c.h, 0.7], up: 3.4, drag: 0.5, life: [0.7, 1.5] });
    c.run(0.9, (k) => { v.rig.position.y = 0.9 * k; v.rig.rotation.y = k * 1.4; }, ease.in2); v.fx.uWobble.value = 0;
    await fx.dissolve(v, 0.86, { color: '#ffcf6a', power: 5, dir: [0, 1, 0, 0.4], soft: 0.2 });
    await c.wait(0.12); await c.settle(0.42, { hop: 0.12 });
  } },
};
void random;
