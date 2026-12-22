// Cổ trang: gốm men lam, sơn son thếp vàng, trống đồng, kiếm khí và rồng vàng Đại Việt.
import { Dragon, loadDragon } from '../dragon.js';

const { PI, sin, cos, random, min, max } = Math;
const PETAL = ['#ffb7c9', '#ff8fae', '#ffd9e2']; const INK = '#0d0c14'; const GOLD = '#ffc14f';
const petals = (c, p, o = {}) => c.fx.emit({ n: 40, at: p, ball: 0.4, cone: 1, speed: [0.5, 2.6], up: 0.8, drag: 1.5, gravity: 1.1, swirl: 0.4, life: [1.2, 2.4], size: [0.03, 0.06], color: PETAL, shape: 'petal', spin: 3, ...o });
const ink = (c, p, o = {}) => c.fx.emit({ n: 14, at: p, cone: 1, speed: [1, 4], drag: 3, gravity: 5, life: [0.35, 0.8], size: [0.02, 0.07], color: [INK], shape: 'ink', alpha: 0.95, ...o });
const burst = (c, o = {}) => c.fx.shatter(c.v, { inner: '#fff1dc', glow: 0.5, cells: 44, ...o });
let head; const dragonReady = loadDragon().then((h) => { head = h; }).catch(() => {});

export default {
  pawn: { name: 'Tam liên thương', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 82, el: 8, d: 3.5, look: c.at(-0.42, 0.56) }, 0.4); c.drift({ az: -8 });
    c.sfx('sword'); await c.all(c.arm(a, 1.52, 0.3, ease.back), c.pose(a, { x: -0.1, pz: -0.26, sy: 0.93 }, 0.36, ease.out2));
    const tr = c.trail(a, { from: 0.8, dur: 0.14, power: 2.2 });
    for (const [i, y] of [0.7, 0.36, 0.54].entries()) {
      c.sfx('slash', { rate: 1.1 + i * 0.12 }); c.arm(a, 1.52 + (0.54 - y) * 0.55, 0.05);
      c.pose(a, { pz: 0.3, x: 0.16 }, 0.055, ease.in2); await c.wait(0.055);
      const P = c.at(-0.1, c.h * y); const s = (i - 1) * 0.1;
      fx.beam(c.at(-1.1, c.h * y - s, s), c.at(1.25, c.h * y + s, -s), { w: 0.1, a: INK, style: 1, dur: 0.32 }); fx.cut(P, c.push(1, s * 0.4), { len: 1.1, w: 0.03, a: c.col, b: '#ffffff', dur: 0.24 });
      c.sparks(P, { n: 10, dir: c.push(1, 0.2), cone: 0.6 }); ink(c, c.at(0.2, c.h * y), { n: 7, dir: c.push(1, 0.3), cone: 0.5 }); c.flash(v, '#ffffff', 0.1, 0.5); c.flinch(0.2, 0.12); fx.shake(0.22); fx.stop(0.03); c.sfx('hit', { vol: 0.5 });
      await c.pose(a, { pz: -0.2, x: -0.08 }, 0.08, ease.out2);
    }
    await c.pose(a, { pz: -0.42, x: -0.2, sy: 0.88 }, 0.15, ease.out2);
    c.sfx('whoosh'); fx.radial(0.5, 0.3, c.at(0, 0.6)); c.pose(a, { pz: 0.12, x: 0.3, sy: 1.05 }, 0.07);
    await c.move(a, c.near(0.72), 0.08, ease.in2, { after: 3 }); tr.stop();
    const P = c.hitAt(0.52); fx.impact(0.06, '#140b08', '#fff6e4'); fx.hit(P, { power: 0.8, color: c.col, stop: 0.12, flash: 0.3 }); c.sfx('shatter');
    fx.cut(P, c.push(1, 0.05), { len: 2.2, w: 0.06, a: c.col, b: '#ffffff', dur: 0.4 }); fx.decal(c.at(0.35), { kind: 'ink', r: 1.25, a: INK, life: 1.9 }); ink(c, P, { n: 22, dir: c.push(1, 0.4), cone: 0.7, speed: [2, 6] });
    burst(c, { at: c.push(-0.2, c.h * 0.5), push: c.push(2.8), power: 1.6, up: 1.8 }); c.sparks(P, { n: 34, dir: c.push(1, 0.2), cone: 0.5, speed: [3, 9] }); petals(c, c.at(0.2, 0.7), { n: 16 });
    fx.slow(0.3, 0.42); c.shot({ d: 3.1, roll: -3 }, 0.4); await c.wait(0.24); await c.arm(a, 0, 0.24); await c.settle(0.3, { hop: 0.05 });
  } },

  rook: { name: 'Trống đồng trấn quốc', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 64, el: 10, d: 5, look: c.at(-0.35, 0.8) }, 0.42);
    if (c.dist > 1.9) c.move(a, c.near(1.6), 0.34, ease.io2, { arc: 0.08 });
    await c.wait(0.26); c.sfx('charge'); c.gather(c.on(a, 0, a.height * 0.95, 0), { color: [GOLD, '#fff0c0'], r: 1 });
    fx.decal(c.B, { kind: 'circle', r: 1.15, life: 1.2, a: GOLD, b: '#fff3c9', power: 1.2 }); fx.shadow(c.B, { r0: 2, r1: 0.95, dur: 0.78 });
    c.pose(a, { sy: 1.08 }, 0.2); c.shot({ el: 2, d: 5.4, look: c.at(-0.2, 1.35) }, 0.4); c.pose(v, { x: -0.18 }, 0.3); c.sfx('fallwhistle');
    await c.wait(0.42);
    const st = { y: 6.4, land: 0, q: 0 };
    const drum = fx.prop('trongdong', { update: (g, k, t) => { g.position.set(c.B.x, st.y, c.B.z); g.rotation.set(st.q * 0.05 * sin(t * 40), t * (st.land ? 0 : 3), 0); g.scale.set(0.98 * (1 + st.land * 0.12), 0.98 * (1 - st.land * 0.16), 0.98 * (1 + st.land * 0.12)); } });
    await c.run(0.26, (k) => { st.y = 6.4 + (c.h * 0.8 - 6.4) * k; }, ease.in2);
    c.cut({ az: 60, el: 11, d: 5.1, look: c.at(-0.1, 0.55) }); c.pose(v, { sy: 0.12, x: 0 }, 0.05); await c.run(0.05, (k) => { st.y = c.h * 0.8 * (1 - k); });
    c.sfx('drum', { vol: 1.2 }); c.sfx('bigboom'); fx.impact(0.06, '#140b08', '#fff0d0'); fx.hit(c.at(0, 0.5), { power: 1.2, color: GOLD, stop: 0.14 });
    v.rig.scale.set(1.3, 0.35, 1.3); burst(c, { at: [0, 0.1, 0], power: 4.6, up: 2.2 }); fx.decal(c.B, { r: 2, a: GOLD, hot: 0.7, life: 2.6 }); c.dust(c.at(0, 0.1), { n: 46, speed: [2, 6] });
    c.run(0.35, (k) => { st.land = (1 - k) * cos(k * 14); });
    // Ba hồi trống vang.
    for (let i = 0; i < 3; i++) { if (i) c.sfx('drum', { rate: 1 + i * 0.12 }); fx.ring(c.at(0, 0.88), { r: 2.8 + i * 0.5, a: GOLD, b: '#fff1c4', power: 2, dur: 0.6, y: 0 }); fx.ring(c.B, { r: 3 + i * 0.6, a: '#d8b27a', b: GOLD, style: 1, power: 1.1, dur: 0.7 }); fx.warp(c.at(0, 0.8), 0.7, 0.45); fx.shake(0.35 - i * 0.07); st.q = 1; c.run(0.16, (k) => { st.q = 1 - k; }); await c.wait(0.2); }
    const col = drum.fx.uDissolveColor.value; col.setRGB(5, 2.8, 0.7); drum.fx.uDissolveSoft.value = 0.16; drum.fx.uDissolveDir.value.set(0, 1, 0, 0.3); c.sfx('shimmer');
    fx.emit({ n: 70, at: c.at(0, 0.45), box: [1.2, 0.9, 1.2], dir: [0, 1, 0], cone: 0.3, speed: [0.4, 1.6], drag: 0.7, life: [0.7, 1.5], size: [0.015, 0.035], end: 0.2, color: [GOLD, '#fff0c0'], glow: 3 });
    await c.run(0.5, (k) => { drum.fx.uDissolve.value = max(0.001, k); }); drum.stop(); await c.settle(0.36, { hop: 0.25 });
  } },

  knight: { name: 'Thiết kỵ xung trận', async play(c) {
    const { a, v, fx, ease } = c; const M = v.group.position;
    const S = c.near(3.4); const F = a.group.position.clone();
    c.open({ az: 58, el: 6, d: 5, look: c.at(-1.3, 0.7) }, 0.45); c.sfx('neigh');
    c.run(0.34, (k, r) => { a.group.position.lerpVectors(F, S, k); a.group.position.y = 0.8 * 4 * r * (1 - r); }, ease.io2); await c.wait(0.34);
    c.dust(S, { n: 12 }); c.sfx('gallop'); await c.pose(a, { x: -0.55, py: 0.1 }, 0.24, ease.out2);
    // Đoàn kỵ mã bóng ma xông lên cùng.
    const run = { d: 0 }; const L = 6.2; const alive = { k: 0 };
    const lanes = [[-0.75, 0.55], [0.75, 0.7], [-1.35, 1.25], [1.35, 1.4], [-0.35, 1.7], [0.45, 2.1]];
    const { merged } = await import('../fracture.js');
    lanes.forEach(([s, back], i) => { const m = fx.mesh(merged(a.set.models.knight, true), 'ghost', { a: c.col, b: '#dff2ff', power: 0.8, add: 0.8 }); fx.spawn(m, 3, (k, t) => { const d = run.d - back; m.position.copy(S).addScaledVector(c.dir, d).addScaledVector(c.side, s); m.position.y = Math.abs(sin(t * 15 + i * 1.7)) * 0.2; m.rotation.set(0.14 + 0.2 * cos(t * 15 + i * 1.7), c.yaw, 0, 'YXZ'); m.scale.setScalar(1.05); m.material.uniforms.uK.value = alive.k * 0.85 * min(1, max(0, 1 - (d - 4.4) / 1.4)); }); });
    c.run(0.25, (k) => { alive.k = k; }); c.follow(a, 0.62, 5); fx.pulse('uSpeed', 0.35, 0.8, (k) => 1 - k * k);
    let hit = false; const T0 = c.stage.time; let puff = 0;
    c.pose(a, { x: 0.12, py: 0 }, 0.14);
    await c.run(0.86, (k) => {
      run.d = L * k; a.group.position.copy(S).addScaledVector(c.dir, min(run.d, 5.05)); const t = c.stage.time - T0; a.group.position.y = Math.abs(sin(t * 15)) * 0.2 * (k < 0.8 ? 1 : (1 - k) * 5); a.rig.rotation.x = 0.1 + 0.2 * cos(t * 15);
      if (t > puff) { puff = t + 0.05; c.dust(a.group.position, { n: 4, size: [0.16, 0.3] }); }
      if (!hit && run.d > 2.78) { hit = true; const P = c.hitAt(0.5); c.sfx('hit'); c.sfx('shatter'); fx.impact(0.06, '#140b08', '#fff6e4'); fx.hit(P, { power: 1, color: c.col, stop: 0.12 }); burst(c, { at: c.push(-0.3, c.h * 0.35), push: c.push(4.2), power: 1.7, up: 2.6 }); c.sparks(P, { n: 40, dir: c.push(1, 0.35), cone: 0.6, speed: [3, 9] }); fx.ring(c.B, { r: 2.4, a: c.col, b: '#ffffff', style: 1 }); fx.decal(c.B, { r: 1.4, a: c.col, hot: 0.5, life: 1.8 }); fx.slow(0.35, 0.4); }
    }, (t) => t * t * (1.7 - 0.7 * t));
    void M; petals(c, c.at(0.6, 0.6), { n: 26 }); c.run(0.3, (k) => { alive.k = 1 - k; }); c.sfx('neigh', { vol: 0.6 });
    await c.pose(a, { x: -0.4, py: 0.06 }, 0.2, ease.out2); await c.settle(0.42, { hop: 0.55 });
  } },

  bishop: { name: 'Voi chiến lay thành', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 74, el: 7, d: 4.8, look: c.at(-0.8, 0.75) }, 0.42);
    const S = c.near(max(1.9, min(c.dist, 2.2))); if (a.group.position.distanceTo(S) > 0.1) c.move(a, S, 0.36, ease.io2, { arc: 0.08 });
    await c.wait(0.32); c.sfx('elephant'); fx.ring(c.on(a, 0, 0.75, 0.35), { r: 1.2, a: '#ffffff', b: c.col, power: 0.9, y: 0 });
    await c.pose(a, { x: -0.58, py: 0.16, pz: -0.1 }, 0.36, ease.out2); await c.wait(0.08);
    await c.pose(a, { x: 0.12, py: 0, pz: 0 }, 0.09, ease.in3);
    c.sfx('bigboom'); fx.shake(0.75); fx.stop(0.05); c.dust(c.on(a, 0, 0.05, 0.3), { n: 26, speed: [1.5, 4] }); fx.ring(S, { r: 1.9, a: '#d9b98a', b: c.col, style: 1 }); fx.decal(S, { r: 1.2, a: '#ffb35c', hot: 0.6, life: 2 });
    // Cọc đá trồi lên chạy về phía địch.
    const n = 5; const gap = (S.distanceTo(c.B) - 0.25) / n;
    for (let i = 0; i < n; i++) {
      const big = i === n - 1; const d = -S.distanceTo(c.B) + gap * (i + 1) + (big ? 0.2 : 0); const P = c.at(d, 0, big ? 0 : (i % 2 ? 0.16 : -0.16)); const sc = big ? 1.15 : 0.45 + i * 0.12;
      fx.prop('coc', { life: 1.5, update: (g, k, t) => { const e = ease.back(min(1, t / 0.12)); const o = k > 0.7 ? (k - 0.7) / 0.3 : 0; g.position.set(P.x, (e - 1) * sc - o * sc * 1.1, P.z); g.scale.setScalar(sc); g.rotation.set(0.25, c.yaw + i, 0); } });
      c.dust(P, { n: 8 }); c.sfx('crack', { rate: 0.9 + i * 0.1 }); fx.shake(0.15); if (!big) await c.wait(0.055);
    }
    fx.decal(c.B, { r: 1.3, a: '#ffb35c', hot: 0.6, life: 2 }); c.sfx('launch'); c.flash(v, '#ffffff', 0.15, 0.6);
    c.shot({ el: 1, d: 5.2, look: c.at(-0.3, 1.25) }, 0.3);
    const up = c.run(0.62, (k, r) => { v.group.position.copy(c.at(0.1 * r, 2.35 * 4 * r * (1 - r) * (r < 0.5 ? 1 : 1))); v.rig.rotation.x = -r * 7; });
    await c.wait(0.3); c.pose(a, { x: -0.25, sy: 0.9 }, 0.14); await c.wait(0.12);
    c.sfx('whoosh'); fx.radial(0.45, 0.3, c.at(0, 0.8)); c.pose(a, { x: 0.45, sy: 1.06 }, 0.12); await c.move(a, c.near(0.62), 0.14, ease.in2, { after: 4 });
    await up; const P = c.at(0, 0.75); v.group.position.copy(c.at(0, 0.15)); fx.impact(0.06, '#140b08', '#fff6e4'); fx.hit(P, { power: 1.05, color: c.col, stop: 0.13 }); c.sfx('hit'); c.sfx('shatter');
    burst(c, { at: c.push(-0.4, 0.2), push: c.push(4.4), power: 2, up: 2.6 }); c.sparks(P, { n: 40, dir: c.push(1, 0.3), cone: 0.6, speed: [3, 9] }); fx.ring(c.B, { r: 2.4, a: c.col, b: '#ffffff', style: 1 });
    c.pose(a, { x: -0.3, sy: 1 }, 0.16, ease.out2); fx.slow(0.4, 0.35); c.sfx('elephant', { vol: 0.6 }); await c.wait(0.4); await c.settle(0.36, { hop: 0.06 });
  } },

  queen: { name: 'Vạn kiếm quy tông', async play(c) {
    const { a, v, fx, ease } = c; const N = c.stage.q ? 26 : 18; const T = c.THREE;
    c.open({ az: 40, el: 6, d: 5.6, fov: 33, look: c.at(-0.7, 1.05) }, 0.45); c.drift({ az: 9 });
    if (c.dist > 2.4) c.move(a, c.near(2), 0.36, ease.io2, { arc: 0.1 }); const S = c.dist > 2.4 ? c.near(2) : c.A.clone();
    await c.wait(0.18); c.sfx('magic'); c.arm(a, -1.1, 0.4, ease.out2);
    c.run(0.7, (k) => { a.rig.position.y = 0.42 * k; }, ease.out2); fx.decal(S, { kind: 'circle', r: 1, life: 2.2, a: c.col, b: '#ffffff', power: 1.3 }); petals(c, c.on(a, 0, 0.6, 0), { n: 24, to: undefined });
    // Kiếm trận xòe như đuôi công sau lưng hậu rồi trút xuống.
    const up = new T.Vector3(0, 1, 0); const aim = new T.Quaternion(); const d = new T.Vector3(); const go = { t: -1 };
    const goals = Array.from({ length: N }, (_, i) => { const r = i < 5 ? 0.12 : 0.35 + 0.75 * random(); const an = random() * 6.28; return c.V3(c.B.x + cos(an) * r, 0.02, c.B.z + sin(an) * r); });
    const swords = fx.swarm('kiemta', N, { update: (it, i, k, t) => {
      const row = i % 2; const m = N / 2; const f = (Math.floor(i / 2) - (m - 1) / 2) / ((m - 1) / 2); const an = f * 1.55; const R = 1.05 + row * 0.55;
      const e = ease.back(min(1, max(0, (t - i * 0.022) / 0.32))); const home = c.V3().copy(S).addScaledVector(c.dir, -0.5 - row * 0.12).addScaledVector(c.side, sin(an) * R); home.y = 1.05 + cos(an) * R + 0.03 * sin(t * 4 + i);
      const g = goals[i]; const start = 0.05 + ((i * 7) % N) * 0.026; const f2 = go.t < 0 ? 0 : min(1, max(0, (go.t - start) / 0.17));
      if (f2 <= 0) { const rise = go.t < 0 ? 0 : min(1, go.t / 0.18); it.p.copy(home); it.p.y += rise * 0.35; d.set(sin(an) * c.side.x, cos(an), sin(an) * c.side.z); const q2 = new T.Quaternion().setFromUnitVectors(up, d.normalize()); d.copy(g).sub(home).normalize(); aim.setFromUnitVectors(up, d); it.q.copy(q2).slerp(aim, ease.io2(rise)); it.s = max(0.001, e * 0.8); } else {
        const s0 = it.from ??= it.p.clone(); const kk = f2 * f2; it.p.lerpVectors(s0, g, kk); d.copy(g).sub(s0).normalize(); it.q.setFromUnitVectors(up, d); it.p.addScaledVector(d, -0.72); 
        if (f2 >= 1 && !it.hit) { it.hit = true; c.sfx('sword', { vol: 0.35, rate: 0.8 + random() * 0.5 }); c.sparks(g, { n: 7, dir: [0, 1, 0], cone: 0.8, speed: [1, 4] }); c.dust(g, { n: 2 }); fx.shake(0.09); if (i < 9) { c.flash(v, '#ffffff', 0.08, 0.35); fx.cut(c.at(0, c.h * (0.3 + 0.5 * random())), arr(d), { len: 1, w: 0.03, a: c.col, b: '#ffffff', dur: 0.25 }); } }
        if (go.t > 1.15) it.s = max(0.001, 0.8 * (1 - (go.t - 1.15) / 0.3));
      }
    } });
    const arr = c.arr; swords.fx.uFlash.value.set(1.4, 1.8, 2.4, 0.9); c.run(0.6, (k) => { swords.fx.uFlash.value.w = 0.9 * (1 - k); });
    for (let i = 0; i < 6; i++) { c.sfx('sword', { vol: 0.3, rate: 1 + i * 0.09 }); await c.wait(0.12); }
    c.arm(a, 0.7, 0.16, ease.in2); c.sfx('whoosh'); c.shot({ az: 62, el: 9, d: 5.4, look: c.at(-0.45, 0.8) }, 0.35); fx.pulse('uSpeed', 0.4, 0.8, (k) => 1 - k);
    c.run(1.5, (k) => { go.t = k * 1.5; }); await c.wait(0.95);
    c.sfx('shimmer'); c.sfx('shatter'); fx.stop(0.1); fx.flash('#ffffff', 0.45, 0.3); fx.chroma(0.6, 0.4); fx.warp(c.at(0, 0.6), 1, 0.5); fx.ring(c.B, { r: 2.6, a: c.col, b: '#ffffff', power: 2.4 }); fx.ring(c.B, { r: 1.8, a: '#ffb7c9', style: 1 });
    burst(c, { at: [0, c.h * 0.5, 0], power: 2.2, up: 2.4, life: 1.3 }); petals(c, c.at(0, 0.7), { n: 110, speed: [1, 4.2], up: 1.3 }); c.shot({ az: 72, d: 4.7, look: c.at(-0.2, 0.75) }, 0.6); fx.slow(0.45, 0.4);
    await c.wait(0.5); c.arm(a, 0, 0.3); await c.settle(0.44, { hop: 0.12 }); swords.stop(0.1);
  } },

  king: { name: 'Kim long giáng thế', async play(c) {
    const { a, v, fx, ease } = c; if (!head) await dragonReady;
    c.open({ az: 46, el: 5, d: 6.1, fov: 35, look: c.at(-0.55, 1.2) }, 0.5); c.drift({ az: 5 });
    await c.wait(0.2); c.sfx('dragon'); c.pose(a, { x: -0.1 }, 0.3); fx.decal(c.A, { kind: 'circle', r: 1.15, life: 2.6, a: GOLD, b: '#fff3c9', power: 1.5 }); fx.pillar(c.A, { r: 0.5, h: 6, dur: 1, a: GOLD, b: '#fff3c9', power: 0.8 });
    // Mây vàng cuộn ở nơi rồng xuất hiện.
    const cloud = c.at(-3.3, 2.9, 1.3); fx.emit({ n: 46, at: cloud, ball: 0.8, cone: 1, speed: [0.1, 0.7], drag: 1, life: [1.2, 2.2], size: [0.4, 0.85], end: 1.3, color: ['#ffdf9a', '#f3b75a', '#fff1cf'], shape: 'smoke', alpha: 0.5, spin: 0.6 });
    if (head && !c.off) {
      const D = new Dragon(head, { high: c.stage.quality.high, scale: 1.0, flash: 0.9 }); D.group.userData.ghost = D;
      const H = c.h * 0.5; const s = (d, y, k) => c.at(d - c.dist * 0, y, k); const A0 = -c.dist;
      const pts = [cloud, s(A0 - 1.2, 2.5, 0.2), s(A0 - 0.2, 1.5, -1.05), s(A0 + 0.75, 1.1, -0.35), s(A0 + 0.35, 1.75, 0.85), s(A0 - 0.6, 2.6, 0.3), s(A0 + 0.3, 3.25, -0.4), s(-0.55, 2.75, -0.15), s(-0.08, 1.6, 0), s(0.12, H, 0), s(0.95, 0.42, 0.1), s(2.1, 1.2, 0.5), s(3.1, 3, 0.2), s(3.6, 5.2, -0.6), s(3.4, 7.5, -1)];
      const len = D.path(pts); let best = 0; let bd = 1e9; const tmp = { p: c.V3(), t: c.V3(), up: c.V3() }; for (let i = 0; i <= 200; i++) { const x = (len * i) / 200; const q = D.at(x, tmp).p.distanceTo(c.at(0.12, H)); if (q < bd) { bd = q; best = x; } }
      const st = { s: 0, jaw: 0.15 }; const job = fx.spawn(D.group, Infinity, (k, t) => { D.update(st.s, st.jaw, t); D.fx.uFlash.value.w = max(0, 0.9 - t * 1.4); });
      const fire = (n = 3) => { D.at(st.s, tmp); fx.emit({ n, at: tmp.p, ball: 0.25, cone: 1, speed: [0.1, 0.6], drag: 1, life: [0.4, 0.9], size: [0.02, 0.045], color: [GOLD, '#fff3c9'], glow: 3 }); };
      c.run(1.15, null).then(() => { c.sfx('dragon', { rate: 1.15 }); });
      await c.run(1.5, (k) => { st.s = (best - 0.5) * k; st.jaw = 0.15 + 0.85 * max(0, (k - 0.72) / 0.28); fire(); }, (t) => 0.35 * t + 0.65 * t ** 2.2);
      // Đớp trúng nạn nhân.
      c.sfx('bigboom'); c.sfx('fire'); fx.impact(0.07, '#2a1000', '#fff0b8'); fx.hit(c.at(0, H), { power: 1.15, color: '#ffd98a', stop: 0.15, flash: 0.5 }); fx.radial(0.5, 0.45, c.at(0, 0.6));
      fx.shell(c.at(0, H), { r0: 0.3, r1: 1.25, dur: 0.55, a: '#ffdf9a', b: '#ffffff', power: 1.3, style: 1 }); fx.ring(c.B, { r: 3, a: GOLD, b: '#fff3c9', power: 2.6 }); fx.decal(c.B, { r: 1.9, a: '#ff9d2e', hot: 1, life: 2.4 });
      fx.emit({ n: 60, at: c.at(0, 0.5), ball: 0.4, cone: 1, speed: [1, 4], up: 1.4, drag: 2.2, life: [0.5, 1.2], size: [0.16, 0.36], end: 1.3, color: [GOLD, '#ffe7a8'], shape: 'fire', spin: 1, glow: 1.1 }); c.sparks(c.at(0, 0.5), { n: 60, color: [GOLD, '#fff3c9'], speed: [3, 9] });
      fx.dissolve(v, 0.55, { color: '#ffb23a', power: 5, dir: [0, 1, 0, 0.25], soft: 0.2 }); st.jaw = 0.3; c.shot({ az: 58, el: 9, d: 6, look: c.at(0.2, 1.15) }, 0.8);
      const left = len - best; c.run(1.55, (k) => { st.s = best - 0.5 + (left + 3.5) * k; fire(2); }, (t) => t ** 1.25).then(() => job.stop());
      await c.wait(0.95);
    } else await fx.dissolve(v, 0.5);
    petals(c, c.at(0, 1.2), { n: 20, color: [GOLD, '#ffe7a8'] }); await c.settle(0.5, { hop: 0.1 }); await c.wait(0.12);
  } },
};
void PI;
