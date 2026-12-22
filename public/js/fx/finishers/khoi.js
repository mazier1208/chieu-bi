// Thế giới khối: đào đập, thuốc nổ, xu vàng, thuốc hoá gà và thanh kiếm khổng lồ.
const { PI, sin, cos, random, min, max, floor } = Math; const W = '#ffffff';
const FONT = "'Handjet', sans-serif"; const DIRT = ['#8c8c92', '#6a6a70', '#b7b0a2'];
const bits = (c, p, o = {}) => c.fx.emit({ n: 16, at: p, ball: 0.1, cone: 1, speed: [1, 3.2], up: 1, gravity: 9, life: [0.4, 0.9], size: [0.022, 0.05], color: DIRT, shape: 'square', add: false, ...o });
const say = (c, str, p, o = {}) => c.fx.text(str, p, { size: 1.5, font: FONT, weight: 800, color: W, second: '#ffe14a', stroke: '#2b2320', dur: 0.8, rot: 0, rise: 0.5, ...o });
// Nổ thành khối rồi văng ra khỏi điểm o.
const pop = (c, { o = [0, 0.3, 0], power = 3, up = 2.4, push = [0, 0, 0], ...x } = {}) => c.fx.cubes(c.v, { n: 96, size: 0.115, life: 1.7, init: (it) => { const d = it.p.clone().sub(c.V3(c.B.x + o[0], o[1], c.B.z + o[2])); const l = d.length() || 1; it.v.copy(d).multiplyScalar((power * (0.55 + 0.7 * random())) / (0.35 + l)); it.v.y += up * (0.5 + random() * 0.8); it.v.x += push[0]; it.v.y += push[1]; it.v.z += push[2]; }, ...x });
const palOf = (c) => { const p = c.v.set.palettes[c.v.color].uPal.value; return [1, 2, 8, 10].map((i) => `#${p[i].getHexString()}`); };

export default {
  pawn: { name: 'Đào tận gốc', async play(c) {
    const { a, v, fx, ease } = c; const cols = palOf(c).concat(DIRT);
    c.open({ az: 72, el: 13, d: 4, look: c.at(-0.32, 0.58) }, 0.38); c.drift({ az: -7 }); await c.move(a, c.near(0.86), 0.3, ease.io2, { arc: 0.22 });
    // Vết nứt lớn dần theo từng nhát cuốc.
    for (let i = 0; i < 4; i++) {
      const last = i === 3; c.pose(a, { x: -0.14 }, 0.1); await c.arm(a, -1.35, 0.1, ease.out2); c.pose(a, { x: 0.24 }, 0.06); await c.arm(a, 0.95, 0.065, ease.in2);
      const P = c.hitAt(0.62 - i * 0.12, -0.24); c.sfx('dig', { rate: 0.9 + i * 0.1 }); bits(c, P, { n: 14 + i * 5, color: cols, dir: c.push(-0.5, 0.6), cone: 0.8 }); c.flash(v, W, 0.12, 0.7); fx.shake(0.14 + i * 0.06); fx.stop(0.03); if (last) break;
      v.rig.scale.set(1.08, 0.9, 1.08); c.pose(v, { s: 1 - i * 0.02, y: (i % 2 ? 0.07 : -0.07) }, 0.09); fx.decal(c.B, { kind: 'pixel', r: 0.7 + i * 0.14, life: 1.1, a: '#3a3029', b: '#8c8c92', power: 0.6 });
    }
    c.sfx('pop'); c.sfx('crack'); fx.hit(c.at(0, 0.5), { power: 0.6, color: W, stop: 0.09, flash: 0.22, chroma: 0.2 });
    // Khối vụn nảy lên rồi bị hút về phía người đào.
    const to = c.V3(); pop(c, { o: [0, 0.1, 0], power: 1.4, up: 3, life: 1.25, shrink: 0.06, tick: (it, k, t) => { const s = 0.42 + (it.i % 13) * 0.022; if (t > s) { it.on = false; it.h2 ??= it.p.clone(); const q = min(1, (t - s) / 0.26); to.copy(a.group.position); to.y += 0.55; it.p.lerpVectors(it.h2, to, q * q); it.k = 1 - q * 0.75; if (q >= 1) it.k = 0.0001; } } });
    c.arm(a, 0.1, 0.2); c.pose(a, { x: 0 }, 0.2); await c.wait(0.52);
    for (let i = 0; i < 3; i++) { c.sfx('pop', { rate: 1.3 + i * 0.2, vol: 0.5 }); say(c, '+1', c.on(a, (i - 1) * 0.22, a.height + 0.15, 0), { size: 1.35, dur: 0.6, second: '#d6ffb0' }); fx.emit({ n: 5, at: c.on(a, 0, 0.7, 0), ball: 0.3, up: 0.8, life: 0.5, size: [0.03, 0.05], color: ['#b9ff6a', '#7be34a'], shape: 'square' }); await c.wait(0.11); }
    await c.settle(0.32, { hop: 0.3 });
  } },

  rook: { name: 'Khối nổ', async play(c) {
    const { a, v, fx, ease } = c;
    c.open({ az: 62, el: 13, d: 5, look: c.at(-0.45, 0.8) }, 0.42); if (c.dist > 2.4) c.move(a, c.near(2), 0.34, ease.io2, { arc: 0.2 }); await c.wait(0.28);
    c.sfx('fuse'); await c.pose(a, { sy: 0.8 }, 0.14, ease.out2); c.pose(a, { sy: 1.12 }, 0.1, ease.out2); const F = c.on(a, 0, a.height, 0); const G = c.at(0, c.h); const st = { p: F.clone(), r: 0, w: 0, k: 0.3 };
    const box = fx.prop('tnt', { update: (g, k, t) => { g.position.copy(st.p); g.rotation.set(0, c.yaw + st.r * 0.5, st.r); g.scale.setScalar(st.k * (1 + 0.14 * st.w)); g.fx.uFlash.value.set(1, 1, 1, st.w > 0.5 ? 0.85 : 0); if (random() < 0.8) fx.emit({ n: 2, at: g.localToWorld(c.V3(0, 0.75, 0)), cone: 1, speed: [0.4, 1.4], up: 0.6, gravity: 3, life: [0.2, 0.45], size: [0.02, 0.04], color: ['#ffd84a', '#ff8a2a', W], shape: 'square', glow: 2.5 }); } });
    c.sfx('launch', { vol: 0.5 }); await c.run(0.42, (k, r) => { st.p.lerpVectors(F, G, r); st.p.y += 1.15 * 4 * r * (1 - r); st.r = -r * PI * 2; st.k = min(0.92, 0.3 + r * 2); }, ease.linear); st.r = 0; c.pose(a, { sy: 1 }, 0.16);
    c.sfx('place'); v.rig.scale.set(1.14, 0.82, 1.14); c.pose(v, { s: 1 }, 0.14); bits(c, G, { n: 8 }); fx.shake(0.15); c.shot({ d: 4.4, look: c.at(-0.2, 0.95) }, 0.5);
    for (let i = 0; i < 4; i++) { st.w = 1; c.sfx('fuse', { rate: 1 + i * 0.25, vol: 0.8 }); if (i > 1) c.flash(v, W, 0.1, 0.8); await c.wait(0.1 - i * 0.014); st.w = 0; await c.wait(0.095 - i * 0.016); }
    box.stop(); const P = c.at(0, 0.7); c.sfx('bigboom'); fx.impact(0.06, '#2b1408', '#fff3c4'); fx.hit(P, { power: 1.35, color: '#ffd98a', stop: 0.13, flash: 0.5 }); fx.explode(P, { style: 'pixel', size: 1.35, a: '#ffd84a', b: W });
    pop(c, { o: [0, 0.6, 0], power: 4.4, up: 3.4 }); bits(c, P, { n: 60, speed: [2, 7], up: 2, size: [0.03, 0.07] }); fx.decal(c.B, { kind: 'scorch', r: 1.7, life: 2.4, b: '#ff8a2a', hot: 0.8 }); fx.decal(c.B, { kind: 'pixel', r: 1.7, life: 1.4, a: '#ff8a2a', b: '#ffd84a', power: 1.2 });
    c.shot({ d: 5.4, look: c.at(-0.2, 0.8) }, 0.35); c.pose(a, { x: -0.18 }, 0.14, ease.out2); await c.wait(0.62); await c.settle(0.4, { hop: 0.45 });
  } },

  knight: { name: 'Giậm đầu ăn xu', async play(c) {
    const { a, v, fx, ease } = c; const cols = palOf(c);
    c.open({ az: 70, el: 9, d: 5.2, look: c.at(-0.6, 0.95) }, 0.42); if (c.dist > 2.6) await c.move(a, c.near(2.1), 0.3, ease.io2, { arc: 0.45 }); await c.pose(a, { sy: 0.7 }, 0.16, ease.out2);
    const jump = async (f, t, h, d) => { c.sfx('jump'); c.pose(a, { sy: 1.12 }, 0.07); const A0 = f.clone(); await c.run(d, (k, r) => { a.group.position.set(A0.x + (t.x - A0.x) * r, A0.y + (t.y - A0.y) * r + h * 4 * r * (1 - r), A0.z + (t.z - A0.z) * r); a.rig.rotation.x = 0.25 * (r - 0.5) * 2; }, ease.linear); a.rig.scale.set(1.18, 0.72, 1.18); c.pose(a, { s: 1 }, 0.12); };
    const coin = (i) => { const s = (i % 3 - 1) * 0.55; const o = { q: 0 }; void o; fx.prop('xu', { life: 0.85, shadow: false, update: (g, k, t) => { const y = 0.9 + 3.6 * t - 4.6 * t * t; g.position.copy(c.at(0.1 * i, y + 0.35, s * t * 1.4)); g.rotation.y = t * 16; g.scale.setScalar((i === 0 ? 1.25 : 0.95) * (k > 0.8 ? (1 - k) * 5 : 1)); } }); };
    const stomp = (n, sy) => { const y = c.h * sy; c.sfx('squash'); c.sfx('coin', { rate: 1 + n * 0.12 }); fx.stop(0.06); fx.shake(0.45); v.rig.scale.set(1 / Math.sqrt(sy) * 1.05, sy, 1 / Math.sqrt(sy) * 1.05); bits(c, c.at(0, y), { n: 18, color: cols, flat: 0.6 }); fx.ring(c.at(0, y), { r: 1.4, style: 3, a: '#ffd84a', b: W, power: 1.5, dur: 0.35 }); fx.star(c.at(0, y + 0.1), { r: 0.6, points: 8, a: W, b: '#ffd84a', dur: 0.22 }); };
    await jump(a.group.position, c.at(0, c.h * 0.92), 0.95, 0.42); stomp(0, 0.42); coin(0); say(c, '+100', c.at(0, 1.7, -0.3), { size: 1.35 });
    await jump(c.at(0, c.h * 0.42), c.at(0, c.h * 0.2), 0.75, 0.36); stomp(1, 0.09); fx.hit(c.at(0, 0.2), { power: 0.8, color: '#fff3c4', stop: 0.08, flash: 0.25 }); for (let i = 0; i < 7; i++) coin(i); say(c, '+800', c.at(0, 1.9, 0.2), { size: 1.7, second: '#ffb52a', dur: 0.95 });
    fx.emit({ n: 26, at: c.at(0, 0.3), cone: 1, speed: [1.5, 4], up: 2, gravity: 7, life: [0.6, 1.1], size: [0.05, 0.08], color: ['#ffd84a', '#ffb52a'], shape: 'coin', spin: 6 }); fx.decal(c.B, { kind: 'pixel', r: 1.3, life: 1.2, a: '#ffd84a', b: W, power: 1.2 });
    const A0 = a.group.position.clone(); const E = c.near(0.95); c.pose(a, { sy: 1.1 }, 0.08); await c.run(0.32, (k, r) => { a.group.position.set(A0.x + (E.x - A0.x) * r, A0.y * (1 - r) + 0.75 * 4 * r * (1 - r), A0.z + (E.z - A0.z) * r); a.rig.rotation.x = 0; a.rig.rotation.y = r * PI * 2; }, ease.linear); a.rig.rotation.y = 0;
    v.rig.scale.set(1, 0.2, 1); pop(c, { o: [0, -0.2, 0], power: 1.2, up: 2.6, life: 1 }); c.sfx('pop'); c.pose(a, { s: 1 }, 0.1); await c.wait(0.3); await c.settle(0.32, { hop: 0.5 });
  } },

  bishop: { name: 'Thuốc hoá gà', async play(c) {
    const { a, v, fx, ease } = c; const PU = ['#ff5ad0', '#d83cff', '#8a3cff', '#ffb0f0'];
    c.open({ az: 66, el: 12, d: 4.9, look: c.at(-0.5, 0.8) }, 0.42); if (c.dist > 2.4) c.move(a, c.near(2), 0.34, ease.io2, { arc: 0.2 }); await c.wait(0.26);
    c.arm(a, -0.8, 0.18, ease.out2); await c.pose(a, { x: -0.16 }, 0.2); c.arm(a, 0.7, 0.12); c.pose(a, { x: 0.14 }, 0.12); const F = c.tip(a, 0.8); const G = c.at(0, c.h * 0.7); c.sfx('whoosh');
    const pot = fx.prop('binhthuoc', { update: (g, k, t) => { g.rotation.set(t * 11, c.yaw, t * 5); } }); await c.run(0.4, (k, r) => { pot.position.lerpVectors(F, G, r); pot.position.y += 0.75 * 4 * r * (1 - r); if (random() < 0.7) fx.emit({ n: 1, at: pot.position, speed: 0.3, life: 0.5, size: [0.03, 0.05], end: 0.3, color: PU, shape: 'square', glow: 1.5 }); }, ease.linear); pot.stop();
    c.sfx('glass'); c.sfx('magic'); bits(c, G, { n: 16, color: ['#d9f2ff', '#a9d8f2'], size: [0.02, 0.035] }); fx.emit({ n: 60, at: G, ball: 0.3, cone: 1, speed: [0.6, 2.4], up: 0.6, drag: 2.4, life: [0.5, 1.2], size: [0.04, 0.1], end: 0.3, color: PU, shape: 'square', glow: 1.5, add: 0.4 }); fx.flash('#ff8ae8', 0.25, 0.25); fx.light(G, '#ff5ad0', 24, 0.6); fx.shake(0.25);
    v.fx.uFlash.value.set(1.3, 0.4, 1.2, 0); await c.run(0.55, (k) => { v.fx.uFlash.value.w = 0.75 * k; v.fx.uWobble.value = 0.05 * k; const s = 1 + 0.16 * sin(k * 34) * k; v.rig.scale.set(s, 2 - s, s); });
    c.sfx('pop'); c.hide(v); fx.shell(c.at(0, 0.5), { r0: 0.3, r1: 0.95, dur: 0.25, a: '#ffd0f8', b: W, power: 1.2, style: 2 }); fx.emit({ n: 44, at: c.at(0, 0.5), ball: 0.4, cone: 1, speed: [0.6, 2.2], up: 0.5, drag: 2.8, life: [0.5, 1.1], size: [0.12, 0.24], end: 0.2, color: ['#ffffff', '#ffd9f6', '#e9c2ff'], shape: 'square', add: false });
    // Một con gà ngơ ngác.
    const st = { x: 0, s: 0, y: 0, ry: c.yaw + PI, k: 0.01, wob: 0 }; const hen = fx.prop('ga', { update: (g) => { g.position.copy(c.at(st.x, st.y, st.s)); g.rotation.set(0, st.ry, st.wob); g.scale.setScalar(st.k * 1.25); } });
    c.shot({ d: 4, el: 9, look: c.at(-0.05, 0.5) }, 0.35); await c.run(0.22, (k) => { st.k = max(0.01, k); }, ease.back); c.sfx('cluck'); say(c, '?', c.at(0, 1.15), { size: 1.6, second: W, dur: 0.7 });
    for (const d of [0.7, -1.3, 0.6]) { const r0 = st.ry; await c.run(0.11, (k) => { st.ry = r0 + d * k; }); await c.wait(0.05); } c.sfx('cluck', { rate: 1.3 }); await c.run(0.1, (k, r) => { st.y = 0.3 * 4 * r * (1 - r); });
    // Chạy tán loạn khỏi bàn cờ.
    const pathS = 0.55; const side = c.sgn > 0 ? 1 : -1; let lt = 0; c.arm(a, 0, 0.3); c.pose(a, { x: 0 }, 0.3); c.run(0.75, null).then(() => c.sfx('cluck', { rate: 1.5 })); c.shot({ d: 5, look: c.at(0.2, 0.6) }, 0.6);
    await c.run(0.95, (k, r) => { const x0 = st.x; const s0 = st.s; st.x = 3.4 * r * r + 0.3 * r; st.s = side * pathS * sin(r * 13) * (1 - r * 0.4); const dx = st.x - x0; const ds = st.s - s0; if (dx || ds) st.ry = Math.atan2(c.dir.x * dx + c.side.x * ds, c.dir.z * dx + c.side.z * ds); st.y = Math.abs(sin(r * 38)) * 0.13; st.wob = sin(r * 38) * 0.22; if (r - lt > 0.06) { lt = r; fx.emit({ n: 3, at: hen.position, ball: 0.1, up: 0.7, speed: [0.2, 0.8], gravity: 1.2, drag: 2, life: [0.6, 1.1], size: [0.03, 0.05], color: [W, '#e6decd'], shape: 'square', add: false, swirl: 0.3 }); } if (r > 0.86) st.k = 1 - (r - 0.86) / 0.15; }, ease.linear);
    const E = hen.position.clone(); hen.stop(); c.sfx('pop'); fx.emit({ n: 16, at: E, ball: 0.15, cone: 1, speed: [0.5, 1.4], drag: 3, life: [0.4, 0.8], size: [0.05, 0.12], end: 0.2, color: [W, '#e6decd'], shape: 'square', add: false }); await c.settle(0.36, { hop: 0.35 });
  } },

  queen: { name: 'Sấm sét tro tàn', async play(c) {
    const { a, v, fx, ease } = c; const C = c.col;
    c.open({ az: 58, el: 9, d: 5.6, fov: 34, look: c.at(-0.55, 1.05) }, 0.44); if (c.dist > 2.4) c.move(a, c.near(2), 0.34, ease.io2, { arc: 0.2 }); await c.wait(0.26);
    c.sfx('charge'); c.arm(a, -0.4, 0.26, ease.out2); c.gather(c.tip(a), { n: 40, shape: 'square', r: 1, color: [C, W], size: [0.02, 0.045] }); fx.pulse('uDesat', 0.45, 1.6, (k) => (k < 0.12 ? k * 8 : k > 0.8 ? (1 - k) * 5 : 1)); fx.decal(c.B, { kind: 'pixel', r: 1.1, life: 1.7, a: C, b: W, power: 1.5 }); await c.wait(0.4);
    // Mây khối đen kéo tới.
    fx.emit({ n: 54, at: c.at(0, 2.75), box: [2.4, 0.35, 2], speed: [0, 0.12], life: [1.5, 1.9], size: [0.2, 0.36], end: 1.1, color: ['#3b3b46', '#52525e', '#2b2b34'], shape: 'square', add: false, alpha: 0.95 });
    await c.wait(0.12); v.fx.uFlash.value.set(0.03, 0.03, 0.04, 0);
    for (let i = 0; i < 3; i++) { c.arm(a, 0.35, 0.06).then(() => c.arm(a, -0.4, 0.14)); const T = c.at(0, c.h * 0.9); c.sfx('thunder', { rate: 0.9 + i * 0.15 }); fx.bolt(c.at((random() - 0.5) * 0.8, 2.7, (random() - 0.5) * 0.8), T, { style: 1, dur: 0.24, w: 0.075 + i * 0.02, a: C, b: W, power: 2, branches: 2, jag: 0.3 }); fx.flash(C, 0.2, 0.14); fx.light(T, C, 34, 0.25); c.flash(v, W, 0.14, 1); fx.shake(0.35 + 0.12 * i); fx.stop(0.05); fx.ring(c.B, { r: 1.4 + i * 0.4, style: 3, a: C, b: W, power: 1.7, dur: 0.35 }); bits(c, T, { n: 14, color: [C, W, '#5a5a62'] }); c.flinch(0.14, 0.12); await c.wait(0.17); v.fx.uFlash.value.set(0.03, 0.03, 0.04, 0.3 * (i + 1)); }
    // Hoá than rồi rã thành tro bay theo gió.
    await c.wait(0.16); c.sfx('crack'); c.sfx('dust'); fx.shake(0.2); const wx = c.push(1.5, 0, 0.5);
    c.fx.cubes(v, { n: 120, size: 0.105, life: 1.6, shrink: 0.5, gravity: 7, bounce: 0.1, color: '#4b4b52', init: (it) => { it.t0 = (1 - it.p.y / c.h) * 0 + (it.p.y / c.h) * 0.36 + random() * 0.1; it.on = false; it.w.multiplyScalar(0.4); }, tick: (it, k, t, dt) => { if (t < it.t0) return; if (!it.on) { it.on = true; it.v.set((random() - 0.5) * 0.7, 0.2, (random() - 0.5) * 0.7); } if (t > it.t0 + 0.35) { it.v.x += wx[0] * dt * 2.4; it.v.z += wx[2] * dt * 2.4; it.v.y += 6.4 * dt; } } });
    fx.emit({ n: 60, at: c.at(0, 0.5), box: [0.7, c.h, 0.7], dir: c.push(1, 0.25, 0.3), cone: 0.4, speed: [0.5, 1.8], life: [0.9, 1.7], delay: [0.1, 0.6], size: [0.02, 0.05], end: 0.3, color: ['#7a7a82', '#5a5a62', '#a5a5ad'], shape: 'square', add: false });
    c.arm(a, 0, 0.3); await c.wait(0.72); await c.settle(0.38, { hop: 0.35 });
  } },

  king: { name: 'Nhát chém chí mạng', async play(c) {
    const { a, v, fx, ease } = c; const THREE = c.THREE;
    c.open({ az: 62, el: 7, d: 5.8, fov: 34, look: c.at(-0.5, 1.15) }, 0.44); await c.wait(0.24); c.sfx('charge'); await c.arm(a, -2.2, 0.28, ease.out2);
    // Thanh kiếm khối khổng lồ hiện ra trên đầu vua.
    const piv = c.at(-1.35, 0.35); const st = { ang: -0.25, k: 0.01, y: 0.75 }; const n = c.stage.scene; void n;
    const sw = fx.prop('kiemkhoi', { update: (g) => { g.position.set(piv.x, piv.y + st.y, piv.z); g.rotation.order = 'YXZ'; g.rotation.set(st.ang, c.yaw, 0); g.rotateY(PI / 2); g.scale.setScalar(st.k); } });
    c.gather(c.on(a, 0, a.height + 0.5, 0), { n: 50, r: 1.6, shape: 'square', color: ['#7ff0ff', W], size: [0.025, 0.06] }); c.sfx('magic'); c.shot({ el: 3, d: 6.2, look: c.at(-0.55, 1.4) }, 0.3); await c.run(0.32, (k) => { st.k = max(0.01, k * 0.95); st.ang = -0.25 - 0.45 * k; }, ease.back); fx.glow(sw.localToWorld(c.V3(0, 1.2, 0)), { r: 1.4, flat: false, a: '#7ff0ff', dur: 0.4 }); await c.wait(0.16);
    c.sfx('whoosh'); fx.speed(0.7, 0.25, '#bff4ff'); c.arm(a, 0.6, 0.11, ease.in2); c.pose(a, { x: 0.22 }, 0.11); const tr = fx.trail(() => [sw.localToWorld(c.V3(0, 0.6, 0)), sw.localToWorld(c.V3(0, 1.95, 0))], { a: '#7ff0ff', b: W, dur: 0.16, power: 1.6 });
    await c.run(0.12, (k) => { st.ang = -0.7 + 2.22 * k; st.y = 0.75 - 0.7 * k; }, ease.in2);
    const P = c.at(0, 0.6); c.sfx('slice'); c.sfx('bigboom'); fx.impact(0.09, '#1b0f3a', '#ffe14a'); fx.hit(P, { power: 1.25, color: '#d8fbff', stop: 0.18, flash: 0.35 }); fx.slash(P, { r: 1.35, yaw: c.yaw - PI / 2, sweep: 3.4, tail: 0.7, thick: 0.4, style: 3, a: '#7ff0ff', b: W, dur: 0.3, roll: 0.4 }); fx.ring(c.B, { r: 2.4, style: 3, a: '#7ff0ff', b: W, power: 1.8 }); fx.decal(c.B, { kind: 'pixel', r: 1.8, life: 1.6, a: '#7ff0ff', b: W, power: 1.4 }); bits(c, c.at(0, 0.05), { n: 40, speed: [2, 6], up: 1.6 }); tr.stop();
    say(c, '-9999', c.at(0.3, c.h + 0.35), { size: 2.1, color: '#ff5a5a', second: '#ff2a2a', stroke: '#3a0a0a', dur: 1.05, rise: 0.6 }); say(c, 'CHÍ MẠNG!', c.at(0, c.h + 0.95), { size: 1.35, dur: 1.05, rise: 0.4 });
    // Tách làm đôi theo chiều dọc, đổ sang hai bên rồi rã khối.
    const halves = fx.slice(v, c.push(0, 0, 1), [0], { color: '#bff4ff', power: 2.5, life: 0.72, update: (g, i, k, t) => { const s = i ? 1 : -1; const q = ease.in2(min(1, t / 0.6)); g.group.position.set(c.B.x + c.side.x * s * (0.1 + 0.3 * q), 0, c.B.z + c.side.z * s * (0.1 + 0.3 * q)); const ax = c.dir; g.group.quaternion.setFromAxisAngle(ax, -s * 1.35 * q).multiply(new THREE.Quaternion().setFromAxisAngle(c.V3(0, 1, 0), v.group.rotation.y)); } }); void halves;
    await c.wait(0.46); c.run(0.16, (k) => { st.k = max(0.01, 0.95 * (1 - k)); }).then(() => sw.stop()); fx.emit({ n: 24, at: sw.localToWorld(c.V3(0, 1, 0)), ball: 0.5, cone: 1, speed: [0.5, 1.5], life: [0.4, 0.8], size: [0.03, 0.06], color: ['#7ff0ff', W], shape: 'square', glow: 1.6 }); await c.wait(0.2);
    c.sfx('pop'); for (const s of [-1, 1]) fx.emit({ n: 40, at: c.at(0, 0.3, s * 0.75), box: [0.7, 0.4, 0.7], cone: 1, speed: [0.8, 2.6], up: 1.8, gravity: 9, life: [0.6, 1.1], size: [0.04, 0.075], color: palOf(c), shape: 'square', add: false }); fx.shake(0.2);
    c.shot({ el: 9, d: 5.2, look: c.at(-0.2, 0.8) }, 0.3); c.arm(a, 0, 0.25); await c.wait(0.24); await c.settle(0.38, { hop: 0.4 });
  } },
};
void floor;
