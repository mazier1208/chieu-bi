// Tây Du Ký: mỗi nhân vật một chiêu riêng. Phe Trắng (đoàn thỉnh kinh) dùng tên quân, phe Đen (yêu quái) thêm đuôi _b.
import { Dragon, WHITE, loadDragon } from '../dragon.js';
import { FONTS } from './common.js';

const { PI, sin, cos, random, min, max, abs } = Math; const TAU = PI * 2;
const GOLD = '#ffcf4a'; const PALE = '#fff3c9'; const FIRE = ['#ff5a1c', '#ffa52e', '#ffe08a']; const MIST = ['#ffffff', '#eaf2ff', '#fff3e2']; const SOOT = ['#1c1214', '#3a2422', '#5a2a22'];
const clamp = (x) => min(1, max(0, x));
const cloud = (c, p, o = {}) => c.fx.emit({ n: 18, at: p, ball: 0.3, cone: 1, speed: [0.2, 1.1], drag: 2, life: [0.6, 1.3], size: [0.2, 0.42], end: 1.7, color: MIST, shape: 'smoke', alpha: 0.6, spin: 0.5, ...o });
const smoke = (c, p, o = {}) => cloud(c, p, { color: SOOT, alpha: 0.55, ...o });
const flames = (c, p, o = {}) => c.fx.emit({ n: 16, at: p, ball: 0.14, dir: [0, 1, 0], cone: 0.5, speed: [0.8, 2.4], drag: 1.6, life: [0.3, 0.75], size: [0.1, 0.24], end: 0.5, color: FIRE, shape: 'fire', glow: 1.3, spin: 1, ...o });
const petals = (c, p, o = {}) => c.fx.emit({ n: 34, at: p, ball: 0.4, cone: 1, speed: [0.4, 2], up: 0.8, drag: 1.5, gravity: 0.9, swirl: 0.4, life: [1.2, 2.4], size: [0.03, 0.06], color: ['#ffb7c9', '#ffd46e', '#fff3dc'], shape: 'petal', spin: 3, ...o });
const burst = (c, o = {}) => c.fx.shatter(c.v, { inner: c.color ? '#ff8a4a' : '#ffe2a0', glow: 0.6, cells: 44, ...o });
const boom = (c, p, o = {}) => { c.fx.impact(0.06, '#1a0c08', '#fff3d8'); c.fx.hit(p, { power: 1, color: c.col, stop: 0.12, flash: 0.35, ...o }); };
const say = (c, s, p, o = {}) => c.fx.text(s, p, { size: 1.05, font: FONTS.tayduky[0], weight: 700, color: c.color ? '#ffe2b0' : '#fff6d8', second: c.color ? '#ff6a2a' : '#f5b52e', stroke: '#3a0d08', dur: 0.9, rot: -0.05, ...o });
// Tan thành khói: nạn nhân mờ dần từ dưới lên.
const melt = (c, dur, o = {}) => c.fx.dissolve(c.v, dur, { color: '#ffe9a8', power: 3, soft: 0.16, dir: [0, 1, 0, 0.3], ...o });
// Bóng sáng của một quân, chỉnh vị trí từng khung hình.
async function shade(c, piece, life, o, update) { const { merged } = await import('../fracture.js'); const m = c.fx.mesh(merged(piece.model, true), 'ghost', { a: c.col, b: '#ffffff', power: 0.9, add: 0.75, ...o }); m.rotation.order = 'YXZ'; m.rotation.y = c.yaw; c.fx.spawn(m, life, (k, t) => update(m, k, t, m.material.uniforms.uK)); return m; }
// Bản sao thật của quân (có đủ chất liệu), dùng cho bầy yêu.
const twin = (c, life, update) => c.fx.ghost(c.a, life, (g, k, t, dt) => update(g, k, t, dt));
const near = (c, d, dur = 0.34) => (abs(c.dist - d) > 0.1 && c.dist > d ? c.move(c.a, c.near(d), dur, c.ease.io2, { arc: 0.12 }) : Promise.resolve());
let head; const dragonReady = loadDragon().then((h) => { head = h; }).catch(() => {});
// Ba loại chữ kinh bay thành vòng.
function sutra(c, n, place) { const q = new c.THREE.Quaternion(); const Y = new c.THREE.Vector3(0, 1, 0); return [1, 2, 3].map((k) => c.fx.swarm(`kinh${k}`, n, { update: (it, i, kk, t) => { const o = place(i * 3 + k - 1, n * 3, t); it.p.copy(o.p); it.s = o.s; it.q.copy(q.setFromAxisAngle(Y, o.a)); } })); }

// ================================================================ PHE TRẮNG
const F = {
  pawn: { name: 'Cổng trời giáng thương', async play(c) {
    const { a, v, fx, ease } = c; const N = c.stage.q ? 40 : 26; const T = c.THREE;
    c.open({ az: 72, el: 5, d: 5, look: c.at(-0.3, 0.95) }, 0.4); c.drift({ az: -6 }); near(c, 1.25);
    c.sfx('horn'); c.pose(a, { py: 0.06, x: -0.12 }, 0.3, ease.out2); c.arm(a, -0.35, 0.35, ease.out2); await c.wait(0.24);
    // Cổng trời mở giữa mây.
    const g = c.at(1.0, 1.72); const st = { k: 0 }; const yaw = c.yaw + PI + 0.35;
    fx.prop('congtroi', { shadow: false, life: 3.4, update: (o, k) => { o.position.copy(g); o.position.y += (1 - st.k) * 0.7; o.rotation.y = yaw; o.scale.setScalar(max(0.001, 0.56 * st.k * (k > 0.86 ? (1 - k) / 0.14 : 1))); } });
    cloud(c, g, { n: 18, ball: 0.6, size: [0.14, 0.3] }); fx.glow?.(c.at(1.1, 2.3), { r: 1.7, dur: 1.1, a: GOLD, b: PALE, power: 0.9 }); c.sfx('shimmer'); c.shot({ el: 1, look: c.at(0.1, 1.35), d: 5.8 }, 0.5); await c.run(0.45, (k) => { st.k = k; }, ease.back);
    await c.wait(0.15); c.pose(v, { x: -0.22 }, 0.25);
    // Trăm cây thương sáng rơi thành vòng vây quanh địch.
    c.cut({ az: 58, el: 60, d: 5.4, look: c.at(0, 0.5) }); c.drift({ az: 16, d: -0.5 });
    const aim = new T.Quaternion(); const up = new T.Vector3(0, 1, 0); const d = new T.Vector3();
    const spears = fx.swarm('thuongsang', N, { update: (it, i, k, t) => {
      const an = i * 2.399; const r = 0.62 + (i % 3) * 0.24; const s = 0.02 * i; const f = clamp((t - s) / 0.2); const x = c.B.x + cos(an) * r; const z = c.B.z + sin(an) * r;
      d.set(-cos(an) * 0.16, -1, -sin(an) * 0.16).normalize(); it.q.copy(aim.setFromUnitVectors(up, d)); const y = 1.12 + (1 - f * f) * 4.2; it.p.set(x + cos(an) * 0.2, y, z + sin(an) * 0.2);
      if (f >= 1 && !it.hit) { it.hit = true; if (i % 3 === 0) c.sfx('sword', { vol: 0.22, rate: 1.1 + random() * 0.6 }); c.sparks([x, 0.05, z], { n: 4, dir: [0, 1, 0], cone: 0.7, speed: [1, 3] }); fx.shake(0.06); }
      it.s = f <= 0 ? 0.001 : t > 1.55 ? max(0.001, 1 - (t - 1.55) / 0.25) : 1;
    } });
    await c.wait(0.86);
    // Cùng hai bóng thiên binh đâm một lượt.
    c.cut({ az: 80, el: 8, d: 3.9, look: c.at(-0.25, 0.62) }); c.arm(a, 1.5, 0.16, ease.out2); await c.pose(a, { pz: -0.25, x: -0.1 }, 0.18, ease.out2);
    for (const s of [-0.62, 0.62]) shade(c, a, 0.7, {}, (m, k, t, u) => { const f = ease.out3(clamp(t / 0.16)); m.position.copy(c.at(-1.35 + 0.6 * f, 0, s * (1 - 0.3 * f))); m.rotation.x = 0.3 * f; u.value = k < 0.2 ? k * 5 : 1 - (k - 0.2) / 0.8; });
    c.sfx('whoosh'); fx.radial(0.45, 0.3, c.at(0, 0.6)); c.pose(a, { pz: 0.14, x: 0.28 }, 0.08); await c.move(a, c.near(0.72), 0.09, ease.in2, { after: 3 });
    const P = c.hitAt(0.5); boom(c, P); c.sfx('hit'); c.sfx('shatter'); for (const s of [-0.35, 0, 0.35]) fx.cut(P, c.push(1, 0.02, s), { len: 1.9, w: 0.05, a: GOLD, b: '#ffffff', dur: 0.34 });
    fx.pillar(c.B, { r: 0.55, h: 6, dur: 0.7, a: GOLD, b: PALE, power: 1.5 }); fx.ring(c.B, { r: 2.2, a: GOLD, b: PALE }); burst(c, { at: c.push(-0.2, c.h * 0.5), push: c.push(2.4), power: 1.7, up: 2 }); c.sparks(P, { n: 34, dir: c.push(1, 0.2), cone: 0.6, speed: [3, 8] });
    fx.slow(0.35, 0.4); await c.wait(0.32); c.arm(a, 0, 0.26); await c.settle(0.32, { hop: 0.06 }); spears.stop(0.2);
  } },

  rook: { name: 'Vấp ngã đinh ba', async play(c) {
    const { a, v, fx, ease } = c; const arm = a.nodes.arm;
    c.open({ az: 80, el: 8, d: 4.6, look: c.at(-0.75, 0.62) }, 0.4); near(c, 1.35, 0.3); await c.wait(0.3);
    // Định bỏ chạy: quay lưng, chân líu ríu, mồ hôi văng.
    say(c, 'Chạy thôi!', c.at(-1.35, a.height + 0.35), { size: 0.85, dur: 0.75 }); const S = a.group.position.clone();
    const sweat = () => fx.emit({ n: 3, at: c.on(a, 0, a.height * 0.85, 0), cone: 0.8, dir: [0, 1, 0], speed: [1.2, 2.2], gravity: 6, life: [0.3, 0.55], size: [0.02, 0.035], color: ['#bfe6ff'], shape: 'glow', add: false });
    await c.face(a, c.yaw + PI, 0.14); let n = 0;
    await c.run(0.5, (k, r) => { a.group.position.copy(S).addScaledVector(c.dir, -0.55 * k); a.group.position.y = 0.07 * abs(sin(r * PI * 5)); a.rig.rotation.z = 0.13 * sin(r * PI * 5); const s = Math.floor(r * 5); if (s > n) { n = s; sweat(); c.dust(a.group.position, { n: 3, size: [0.1, 0.2] }); c.sfx('jump', { vol: 0.35, rate: 1.3 }); } }, ease.linear);
    // Vấp! Dừng hình giữa chừng.
    c.sfx('squash'); a.rig.rotation.z = 0; fx.star?.(c.on(a, 0, 0.12, 0.3), { r: 0.4, a: '#ffffff', b: GOLD, dur: 0.3 }); await c.pose(a, { x: 0.62, py: 0.2, pz: 0.1 }, 0.12, ease.out2); fx.stop(0.34); fx.chroma(0.5, 0.3); await c.wait(0.03);
    // Đinh ba văng lên trời.
    if (arm) arm.visible = false; const H = c.on(a, 0.25, a.height * 0.6, 0.1); const top = c.at(-0.3, 4.1); const E = c.at(0.02, c.h * 0.86 + 1.0); const fly = { k: 0 };
    const rake = fx.prop('dinhba', { update: (o) => { const k = fly.k; o.position.lerpVectors(H, E, k); o.position.y = H.y + (E.y - H.y) * k + 4 * k * (1 - k) * (top.y - 1.2); if (fly.land) { o.position.copy(c.at(0.03, fly.y, 0)); o.rotation.set(0, c.yaw + PI, 0); o.rotateX(PI + fly.w); } else { o.rotation.set(0, c.yaw + PI, 0); o.rotateX(PI * 5 * k); } o.scale.setScalar(1.35); } });
    c.sfx('whoosh'); c.run(1.02, (k) => { fly.k = k; }, ease.linear); c.pose(a, { x: 1.42, py: 0.2, pz: 0.25 }, 0.15, ease.in2).then(() => { c.sfx('dust'); c.dust(a.group.position, { n: 18 }); fx.shake(0.25); c.pose(a, { py: 0.16, sy: 0.93 }, 0.08); });
    c.shot({ el: 3, d: 6.6, look: c.at(-0.95, 1.45) }, 0.35); await c.wait(0.42); c.sfx('fallwhistle'); c.pose(v, { x: -0.3 }, 0.3); await c.wait(0.22); c.shot({ el: 9, d: 5.0, look: c.at(-0.75, 0.75) }, 0.3); await c.wait(0.4);
    // Rơi trúng đầu: coong!
    fly.land = 1; fly.w = 0; fly.y = c.h * 0.86 + 1.05; c.sfx('pot', { vol: 1.2 }); c.sfx('hit', { vol: 0.6 }); boom(c, c.at(0, c.h * 0.95), { power: 0.8, stop: 0.16 }); fx.star?.(c.at(0, c.h), { r: 1.1, a: '#ffffff', b: GOLD, points: 12, dur: 0.4 }); say(c, 'COONG!', c.at(0.2, c.h + 0.7), { size: 1.4, dur: 0.8, rot: 0.08 });
    c.run(0.55, (k, r) => { fly.w = 0.5 * sin(r * 34) * (1 - r); fly.y = c.h * 0.55 + 1.05 + 0.1 * abs(sin(r * 20)) * (1 - r); }); await c.pose(v, { sy: 0.45, x: 0 }, 0.07, ease.out2); await c.pose(v, { sy: 0.75 }, 0.16, ease.back);
    // Sao bay vòng quanh rồi địch lăn ra vỡ.
    for (let i = 0; i < 5; i++) fx.emit({ n: 1, at: () => { const t = random() * TAU; const p = c.at(0, c.h * 0.85); return [p.x + cos(t) * 0.35, p.y, p.z + sin(t) * 0.35]; }, speed: [0, 0.1], swirl: 5, life: [0.6, 0.8], size: [0.07, 0.1], color: ['#ffe14a'], shape: 'star', add: false, spin: 4 });
    await c.run(0.42, (k, r) => { v.rig.rotation.z = 0.16 * sin(r * 17); v.rig.rotation.y = r * 1.2; }); c.sfx('shatter'); burst(c, { at: [0, c.h * 0.6, 0], power: 1.7, up: 1.8 }); c.dust(c.at(0, 0.1), { n: 22 }); fx.ring(c.B, { r: 1.7, a: GOLD, b: PALE, style: 1 });
    // Bật dậy, đón lại đinh ba, làm bộ như cố ý.
    c.run(0.34, (k) => { const h = c.on(a, 0.25, a.height * 0.55, 0.1); rake.position.lerp(h, k); fly.land = 1; fly.y = c.h * 0.55 + 1.05; rake.scale.setScalar(1.35 * (1 - 0.95 * k)); }); await c.pose(a, { x: 0, py: 0, pz: 0, sy: 1 }, 0.28, ease.back); rake.stop(); if (arm) arm.visible = true; c.sfx('sparkle'); c.sparks(c.tip(a, 0.95), { n: 10 }); await c.settle(0.42, { hop: 0.3 });
  } },

  knight: { name: 'Bạch long hiện hình', async play(c) {
    const { a, v, fx, ease } = c; if (!head) await dragonReady; const WATER = ['#ffffff', '#bfe6ff', '#8fd0ff'];
    const splash = (p, o = {}) => fx.emit({ n: 26, at: p, ball: 0.2, cone: 1, speed: [1, 4], up: 1.4, drag: 1.6, gravity: 6, life: [0.4, 0.9], size: [0.025, 0.07], color: WATER, shape: 'glow', glow: 1.4, ...o });
    c.open({ az: 52, el: 6, d: 6, fov: 34, look: c.at(-0.9, 1.05) }, 0.42); c.drift({ az: 8 }); c.sfx('neigh'); await c.pose(a, { x: -0.5, py: 0.12 }, 0.3, ease.out2);
    c.flash(a, '#dff2ff', 0.4, 1); fx.pillar(a.group.position, { r: 0.5, h: 5, dur: 0.8, a: '#8fd0ff', b: '#ffffff', power: 1.4 }); splash(c.on(a, 0, 0.6, 0), { n: 50 }); cloud(c, c.on(a, 0, 0.5, 0), { n: 26, ball: 0.5 }); c.sfx('water'); await c.wait(0.12); c.hide(a);
    if (head && !c.off) {
      const D = new Dragon(head, { high: c.stage.quality.high, scale: 1.05, flash: 0.9, palette: WHITE, rim: '#dff4ff', glow: [1.3, 1.9, 2.4] }); D.group.userData.ghost = D; const L = c.dist; const H = c.h * 0.5; const s = (d, y, k) => c.at(d, y, k);
      const pts = [s(-L, 0.1, 0), s(-L - 0.1, 1.1, 0.15), s(-L - 0.7, 2.1, 0.7), s(-L - 0.4, 2.5, 2.0), s(0.9, 2.4, 2.6), s(2.5, 2.7, 1.2), s(2.4, 3.1, -0.9), s(0.9, 3.4, -2.1), s(-1.4, 3.1, -1.7), s(-2.3, 2.2, -0.5), s(-1.3, 1.1, 0), s(0, H, 0), s(1.2, 0.75, 0.1), s(2.6, 2, 0.4), s(3.6, 4.4, 0.2), s(4, 7.5, -0.4)];
      const len = D.path(pts); let best = 0; let bd = 1e9; const tmp = { p: c.V3(), t: c.V3(), up: c.V3() }; for (let i = 90; i <= 200; i++) { const x = (len * i) / 200; const q = D.at(x, tmp).p.distanceTo(c.at(0, H)); if (q < bd) { bd = q; best = x; } }
      const st = { s: 0.2, jaw: 0.1 }; const job = fx.spawn(D.group, Infinity, (k, t) => { D.update(st.s, st.jaw, t); D.fx.uFlash.value.w = max(0, 0.9 - t * 1.5); }); let last = 0;
      const mist = (k, r) => { if (r - last > 0.025 || r < last) { last = r; D.at(st.s, tmp); cloud(c, tmp.p, { n: 2, ball: 0.2, size: [0.14, 0.28], alpha: 0.42 }); splash(tmp.p, { n: 3, speed: [0.2, 1], up: 0.2 }); } };
      c.sfx('dragon', { rate: 1.25 }); c.shot({ el: 3, d: 8.2, look: c.at(-0.2, 1.75) }, 0.7); c.pose(v, { x: -0.2 }, 0.5);
      await c.run(1.25, (k, r) => { st.s = best * 0.62 * k; mist(k, r); }, ease.io2); c.sfx('dragon', { rate: 1.4 }); c.sfx('water');
      c.shot({ az: 66, el: 5, d: 5.4, look: c.at(-0.3, 0.95) }, 0.5); fx.pulse('uSpeed', 0.45, 0.8, (k) => k); last = 0; await c.run(0.62, (k, r) => { st.s = best * (0.62 + 0.38 * k); st.jaw = 0.1 + 0.9 * clamp((r - 0.5) * 2); mist(k, r); }, ease.in2);
      const P = c.at(0, H); c.sfx('bigboom'); c.sfx('shatter'); boom(c, P, { power: 1.15, color: '#bfe6ff', stop: 0.14 }); burst(c, { at: c.push(-0.4, c.h * 0.4), push: c.push(4), power: 2, up: 2.4, inner: '#bfe6ff' }); splash(P, { n: 90, speed: [2, 7] }); fx.ring(c.B, { r: 2.9, a: '#8fd0ff', b: '#ffffff', power: 2.2 }); fx.ring(c.B, { r: 2, a: '#ffffff', b: '#bfe6ff', style: 1 }); fx.shell(P, { r0: 0.3, r1: 1.3, dur: 0.5, a: '#bfe6ff', b: '#ffffff', style: 1 });
      fx.slow(0.4, 0.35); c.shot({ el: 9, d: 6.2, look: c.at(0.2, 1.1) }, 0.6); last = 0; const out = c.run(0.95, (k, r) => { st.s = best + (len + 6.6 - best) * k; st.jaw = 1 - k; mist(k, r); }, ease.in2); await c.wait(0.6);
      // Đáp xuống lại thành ngựa trắng.
      a.group.position.copy(c.at(0, 2.4)); a.rig.rotation.set(-0.35, 0, 0); a.rig.position.set(0, 0, 0); c.show(a); c.flash(a, '#ffffff', 0.4, 1); cloud(c, c.at(0, 2.9), { n: 20, ball: 0.5 }); c.sfx('neigh'); await c.move(a, c.B, 0.32, ease.in2, { after: 3, flash: '#bfe6ff' }); fx.shake(0.35); splash(c.at(0, 0.1), { n: 30 }); fx.ring(c.B, { r: 1.7, a: '#8fd0ff', b: '#ffffff' }); await out; job.stop();
    } else { c.show(a); melt(c, 0.2); await c.wait(0.2); }
    await c.settle(0.36, { hop: 0.1 });
  } },

  bishop: { name: 'Sông Lưu Sa nổi sóng', async play(c) {
    const { a, v, fx, ease } = c; const T = c.THREE; const SAND = ['#e8bd6c', '#c9954a', '#f6d99a'];
    const grit = (p, o = {}) => fx.emit({ n: 14, at: p, cone: 1, ball: 0.25, speed: [0.6, 2.4], drag: 1.8, gravity: 4, life: [0.4, 0.9], size: [0.012, 0.03], color: SAND, shape: 'glow', add: false, ...o });
    c.open({ az: 98, el: 8, d: 5, look: c.at(-0.65, 0.75) }, 0.4); near(c, 1.7); await c.wait(0.22); c.arm(a, -0.8, 0.24, ease.out2); await c.pose(a, { x: -0.16, py: 0.1 }, 0.26, ease.out2); c.arm(a, 0.35, 0.1, ease.in2); await c.pose(a, { x: 0.12, py: 0 }, 0.1, ease.in2);
    c.sfx('jingle', { vol: 0.6 }); c.sfx('sand'); c.sfx('hit', { vol: 0.6 }); fx.shake(0.4); fx.ring(a.group.position, { r: 1.8, a: SAND[0], b: PALE, style: 1 });
    // Dòng cát chảy ngang bàn: từng gò cát nối nhau cuộn qua.
    const st = { on: 0, off: 0 }; const W = 6.8;
    const geo = new T.PlaneGeometry(W, 2.5, 72, 20).rotateX(-PI / 2); const pos = geo.attributes.position; const base = pos.array.slice(); const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#d9a552', roughness: 0.95, side: T.DoubleSide })); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.rotation.y = c.yaw; mesh.position.copy(c.at(0));
    const river = fx.spawn(mesh, Infinity, (k, t) => {
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3]; const z = base[i * 3 + 2]; const f = x / W + 0.5; const bank = 1.02 + 0.14 * sin(x * 2.3 + 1) + 0.07 * sin(x * 5.1 - t * 2); const e = clamp((bank - abs(z)) / 0.55) * clamp(min(f, 1 - f) * 7) * clamp((st.on * 1.35 - f) * 6); const s = e * e * (3 - 2 * e);
        const wave = 0.13 + 0.07 * sin(x * 3.4 - t * 6 + z * 1.6) + 0.045 * sin(x * 7.3 - t * 9 - z * 3) + 0.022 * sin(x * 15 - t * 11 + z * 9); const heap = 0.34 * Math.exp(-((x / 0.62) ** 2) - (z / 0.6) ** 2) * st.on;
        pos.setY(i, -0.03 + s * (wave + heap) * (1 - st.off));
      }
      pos.needsUpdate = true; geo.computeVertexNormals();
    });
    c.run(0.75, (k) => { st.on = k; }, ease.out2); let g0 = 0; const flow = c.run(2.3, (k, r) => { if (r - g0 > 0.035) { g0 = r; grit(c.at((random() - 0.5) * 1.1, 0.25, (random() - 0.5) * 3.4), { n: 12, dir: c.push(0, 0.35, 1), cone: 0.5, speed: [1.2, 3.4] }); } });
    c.pose(v, { x: -0.18 }, 0.2); await c.wait(0.42);
    // Địch lún dần; máy quay hạ sát mặt cát.
    c.shot({ az: 92, el: 3, d: 4.1, look: c.at(-0.25, 0.68) }, 0.5); c.run(0.95, (k, r) => { v.group.position.y = -c.h * 1.12 * k; v.rig.rotation.z = 0.2 * sin(r * 15) * (1 - r * 0.6); v.rig.rotation.y = 1.4 * r; }, ease.in2); await c.wait(0.45); c.sfx('sand', { rate: 0.8 }); say(c, 'Chìm!', c.at(0.1, 1.35), { size: 1, dur: 0.7 }); await c.wait(0.52); c.hide(v);
    grit(c.at(0, 0.3), { n: 60, speed: [1, 4], up: 1 }); c.dust(c.at(0, 0.2), { n: 20, color: SAND }); fx.ring(c.at(0, 0.3), { r: 1.4, a: SAND[2], b: '#ffffff', y: 0 });
    // Chỉ còn chuỗi hạt nổi lên.
    c.sfx('shimmer'); const up = { k: 0, d: 0 }; const beads = fx.prop('chuoihat', { update: (o, k, t) => { o.position.copy(c.at(0, -0.1 + 1.05 * up.k + 0.04 * sin(t * 4))); o.rotation.set(0.5 * (1 - up.k) + 0.12 * sin(t * 2), t * 1.6, 0.1); o.scale.setScalar(max(0.001, 1.05 * (0.4 + 0.6 * up.k) * (1 - up.d))); } });
    fx.emit({ n: 40, at: c.at(0, 0.4), ball: 0.5, dir: [0, 1, 0], cone: 0.4, speed: [0.4, 1.4], drag: 1, life: [0.7, 1.4], size: [0.015, 0.035], color: [GOLD, PALE], glow: 3 }); c.shot({ el: 9, d: 4.3, look: c.at(-0.3, 0.85) }, 0.5); await c.run(0.5, (k) => { up.k = k; }, ease.back); await c.wait(0.28); await flow;
    c.run(0.3, (k) => { up.d = k; }); await c.run(0.38, (k) => { st.off = k; }, ease.in2); river.stop(); beads.stop(); c.arm(a, 0, 0.2); await c.settle(0.36, { hop: 0.2 });
  } },

  queen: { name: 'Gậy Như Ý vươn từ mây', async play(c) {
    if (c.v.model === c.v.set.models.queen_b) return threeStrikes(c);
    const { a, v, fx, ease } = c; const N = c.stage.q ? 9 : 6; const T = c.THREE;
    c.open({ az: 100, el: 7, d: 4.6, look: c.at(-0.75, 0.9) }, 0.4); near(c, 1.55); await c.wait(0.24);
    // Nhổ lông thổi ra bầy khỉ con.
    c.sfx('whoosh', { vol: 0.5 }); await c.pose(a, { x: -0.16 }, 0.16, ease.out2); c.pose(a, { x: 0.2 }, 0.14); const M = c.on(a, 0, a.height * 0.62, 0.22); fx.emit({ n: 46, at: M, dir: c.push(1, 0.25), cone: 0.45, speed: [2, 5], drag: 2.6, life: [0.35, 0.7], size: [0.012, 0.026], stretch: 1.1, color: ['#ffc46a', '#ffe9b8'], shape: 'spark', glow: 2.5 }); c.sfx('monkey');
    const Q = new T.Quaternion(); const Y = new T.Vector3(0, 1, 0); const tk = { go: 0 };
    const pack = fx.swarm('khicon', N, { shadow: true, update: (it, i, k, t) => {
      const an = (i / N) * TAU + 0.4; const s = i * 0.035; const f = clamp((t - s) / 0.42); const climb = i % 3 === 2; const r = climb ? 0.24 : 0.5; const E = [c.B.x + cos(an) * r, climb ? c.h * 0.42 : 0, c.B.z + sin(an) * r]; const go = clamp((tk.go * 1.3 - i * 0.02) / 0.5);
      it.p.set(M.x + (E[0] - M.x) * f, M.y * (1 - f) + E[1] * f + 0.75 * 4 * f * (1 - f) + (f >= 1 ? 0.045 * abs(sin(t * 13 + i * 2)) : 0), M.z + (E[2] - M.z) * f); if (go > 0) { it.p.x += cos(an) * 1.6 * go; it.p.z += sin(an) * 1.6 * go; it.p.y += 1.1 * 4 * go * (1 - go); }
      it.q.copy(Q.setFromAxisAngle(Y, Math.atan2(c.B.x - it.p.x, c.B.z - it.p.z) + 0.2 * sin(t * 12 + i) + (go > 0 ? PI : 0))); it.s = max(0.001, 0.95 * f * (go > 0.75 ? (1 - go) * 4 : 1));
    } });
    c.shot({ az: 90, el: 9, d: 4.3, look: c.at(-0.35, 0.72) }, 0.4); await c.wait(0.45); c.run(0.9, (k, r) => { v.rig.rotation.z = 0.12 * sin(r * 26); v.rig.rotation.y = 0.2 * sin(r * 19); }); c.sfx('monkey', { rate: 1.15, vol: 0.7 });
    // Ngộ Không cưỡi mây vọt lên trời.
    c.pose(a, { sy: 0.85 }, 0.1); await c.wait(0.1); c.sfx('whoosh'); c.pose(a, { sy: 1.1, x: 0 }, 0.1); cloud(c, a.group.position, { n: 22 }); c.move(a, c.at(-0.6, 8.4), 0.42, ease.in2, { after: 4, flash: GOLD }).then(() => c.hide(a)); await c.wait(0.34);
    // Gậy to bằng cột đình từ mây giáng xuống; máy quay lao theo đầu gậy.
    c.cut({ az: 66, el: -4, d: 5.2, fov: 40, look: c.at(0, 4.2) }); const st = { y: 6.6, r: 5.2, l: 10 }; const place = (o, y) => { o.position.set(c.B.x, y, c.B.z); };
    const rod = fx.prop('gay', { update: (o) => { place(o, st.y + 0.25 * st.r); o.scale.set(st.r, st.l, st.r); } }); const cap = fx.prop('daugay', { update: (o, k, t) => { place(o, st.y); o.scale.setScalar(st.r); void t; } });
    cloud(c, c.at(0, 6.6), { n: 60, ball: 1.5, size: [0.6, 1.2], life: [1.2, 2.2] }); fx.decal(c.B, { kind: 'circle', r: 1.2, life: 0.9, a: GOLD, b: PALE, power: 1.5 }); fx.shadow(c.B, { r0: 2.2, r1: 1, dur: 0.75 }); c.sfx('fallwhistle'); await c.run(0.26, (k) => { st.y = 6.6 - 1.7 * k; }, ease.out2); await c.wait(0.12);
    fx.pulse('uSpeed', 0.35, 0.9, (k) => k); c.shot({ el: 7, d: 5.2, look: c.at(0, 0.95), fov: 34 }, 0.24, ease.in2); c.run(0.2, (k) => { tk.go = k * 1.0; }); await c.run(0.22, (k) => { st.y = 4.9 + (c.h * 0.8 - 4.9) * k; }, ease.in2);
    c.pose(v, { sy: 0.06, x: 0, y: 0, z: 0 }, 0.045); await c.run(0.05, (k) => { st.y = c.h * 0.8 * (1 - k); }); c.hide(v); tk.go = 1;
    c.sfx('bigboom', { vol: 1.2 }); c.sfx('anvil', { vol: 0.6 }); boom(c, c.at(0, 0.4), { power: 1.5, stop: 0.16 }); fx.warp(c.at(0, 0.4), 1, 0.5); fx.decal(c.B, { r: 2.3, a: '#ffb04a', hot: 1, life: 2.8 }); for (let i = 0; i < 3; i++) fx.ring(c.B, { r: 2.4 + i * 0.8, a: i ? '#e8c890' : GOLD, b: PALE, style: i ? 1 : 0, power: 2, dur: 0.5 + i * 0.14 }); c.dust(c.at(0, 0.1), { n: 60, speed: [2, 6.5] }); v.rig.scale.set(1.25, 0.4, 1.25); burst(c, { at: [0, 0.05, 0], power: 4.2, up: 2 }); c.sparks(c.at(0, 0.3), { n: 60, speed: [3, 9] });
    c.shot({ el: 10, d: 6, look: c.at(-0.1, 1.1) }, 0.5); await c.wait(0.42);
    // Gậy thu nhỏ, Ngộ Không đáp xuống.
    c.sfx('shimmer'); c.run(0.36, (k) => { st.r = 5.2 * (1 - k) + 0.02; st.l = 10 * (1 - k) + 0.02; st.y = 0.9 * k; tk.go = 1.6; }, ease.io2).then(() => { rod.stop(); cap.stop(); }); pack.stop(0.3);
    await c.wait(0.16); a.group.position.copy(c.at(0, 4.6)); a.rig.rotation.set(0, 0, 0); a.rig.scale.set(1, 1, 1); c.show(a); await c.move(a, c.B, 0.3, ease.in2, { after: 3, flash: GOLD }); cloud(c, c.B, { n: 22, flat: 0.9 }); fx.shake(0.3); fx.ring(c.B, { r: 1.6, a: GOLD, b: PALE }); c.sfx('monkey', { vol: 0.6 }); a.rig.rotation.y = TAU; await c.pose(a, { y: 0, sy: 1 }, 0.3, ease.out2); await c.settle(0.24, { hop: 0 });
  } },

  king: { name: 'Kinh văn hóa sen vàng', async play(c) {
    const { a, v, fx, ease } = c; const N = c.stage.q ? 16 : 10; const S = c.dist > 1.9 ? c.near(1.7) : c.A.clone(); const st = { r: 0, go: 0, end: 0 };
    c.open({ az: 104, el: 7, d: 4.6, look: c.at(-1.0, 0.95) }, 0.45); near(c, 1.7); await c.wait(0.2);
    // Gõ tích trượng ba tiếng.
    for (let i = 0; i < 2; i++) { await c.arm(a, -0.22, 0.1, ease.out2); c.arm(a, 0, 0.07, ease.in2); await c.wait(0.07); c.sfx('jingle', { vol: 0.8, rate: 1 + i * 0.08 }); fx.ring(S, { r: 1.6 + i * 0.6, a: GOLD, b: PALE, power: 1.6 }); fx.shake(0.12); await c.wait(0.1); }
    // Ngồi thiền lơ lửng giữa bầy yêu ma vây quanh.
    c.sfx('chant'); c.run(0.6, (k) => { a.rig.position.y = 0.34 * k; }, ease.out2); fx.decal(S, { kind: 'circle', r: 1.2, life: 3.4, a: GOLD, b: PALE, power: 1.4 }); fx.pillar(S, { r: 0.55, h: 5, dur: 1.6, a: GOLD, b: PALE, power: 0.7 });
    const foe = v.model; for (let i = 0; i < 6; i++) shade(c, { model: foe }, 1.9, { a: '#8a1fff', b: '#ff4a3a', power: 0.8, add: 0.2 }, (m, k, t, u) => { const an = (i / 6) * TAU + t * 1.1; const r = 1.55 - 0.45 * clamp(t / 0.8) + (t > 1.1 ? (t - 1.1) * 3 : 0); m.position.set(S.x + cos(an) * r, 0.1 + 0.1 * sin(t * 5 + i), S.z + sin(an) * r); m.rotation.y = -an - PI / 2; m.rotation.x = 0.25; m.scale.setScalar(0.62); u.value = 0.75 * clamp(t * 3) * clamp((1.6 - t) * 2.5); });
    c.shot({ az: 98, el: 13, d: 6.2, look: c.at(-0.85, 0.95) }, 0.9); await c.wait(0.2);
    // Chữ kinh tỏa thành ba vòng rồi vây lấy địch.
    const p = c.V3(); const rings = sutra(c, N, (i, n, t) => { const lane = i % 3; const an = (i / n) * TAU * 3 + t * (lane === 1 ? -1.5 : 1.3); const r = (0.62 + lane * 0.24) * st.r; const y = 0.55 + lane * 0.42 + 0.05 * sin(t * 3 + i); const cx = S.x + (c.B.x - S.x) * st.go; const cz = S.z + (c.B.z - S.z) * st.go; const shrink = 1 - 0.55 * st.end; p.set(cx + cos(an) * r * shrink, y * (1 - 0.35 * st.end) + st.end * 0.2, cz + sin(an) * r * shrink); return { p, a: PI / 2 - an, s: max(0.001, 0.62 * min(1, st.r) * (1 - st.end)) }; });
    c.run(0.55, (k) => { st.r = 1.25 * k; }, ease.back); await c.wait(0.55); fx.shell(c.on(a, 0, 0.7, 0), { r0: 0.3, r1: 2, dur: 0.6, a: GOLD, b: PALE, power: 1.2 }); c.sfx('holy');
    await c.run(0.45, (k) => { st.go = k; }, ease.io2); c.pose(v, { x: -0.12 }, 0.2); c.flash(v, GOLD, 0.6, 0.6); await c.wait(0.15);
    // Sen vàng nở nâng địch lên, hóa thành cánh hoa.
    c.sfx('shimmer'); const lo = { k: 0, y: 0 }; const lotus = fx.prop('sen', { update: (o, k, t) => { o.position.copy(c.at(0, 0.02 + lo.y)); o.rotation.y = t * 0.7; const s = 1.05 * lo.k; o.scale.set(max(0.001, s), max(0.001, s * (1.5 - 0.5 * lo.k)), max(0.001, s)); } });
    fx.pillar(c.B, { r: 0.75, h: 7, dur: 1.5, a: GOLD, b: PALE, power: 0.42 }); c.run(0.5, (k) => { st.end = k; }); c.shot({ el: 9, az: 88, d: 7.0, look: c.at(-0.55, 1.3) }, 1.0); c.run(0.5, (k) => { lo.k = k; }, ease.back); await c.wait(0.25);
    c.run(0.95, (k) => { lo.y = 1.15 * k; v.group.position.y = 0.14 + 1.15 * k; v.rig.rotation.y = 2.4 * k; }, ease.io2); await c.wait(0.4); petals(c, c.at(0, 1), { n: 40 }); melt(c, 0.65, { color: GOLD }); fx.emit({ n: 90, at: c.at(0, 1.1), box: [0.6, 1.1, 0.6], dir: [0, 1, 0], cone: 0.4, speed: [0.5, 2], drag: 0.8, life: [0.8, 1.7], size: [0.015, 0.035], color: [GOLD, PALE], glow: 3 }); await c.wait(0.62); c.hide(v);
    petals(c, c.at(0, 1.6), { n: 70, speed: [0.8, 3] }); fx.ring(c.at(0, 1.2), { r: 2.2, a: GOLD, b: PALE, y: 0 }); c.sfx('jingle'); c.run(0.45, (k) => { lo.k = 1 - k; }, ease.in2); await c.wait(0.35); rings.forEach((r) => r.stop()); await c.settle(0.46, { hop: 0.12 }); lotus.stop();
  } },

  // ================================================================ PHE ĐEN
  pawn_b: { name: 'Rước về động', async play(c) {
    const { a, v, fx, ease } = c; const G = c.at(2.55, 0, 0);
    c.open({ az: 74, el: 9, d: 5.4, look: c.at(0.15, 0.7) }, 0.4); near(c, 1.1); c.sfx('gong'); say(c, 'Bắt lấy!', c.at(-0.7, a.height + 0.55), { size: 0.95, dur: 0.7 }); await c.wait(0.08);
    // Cửa hang trồi lên sau lưng địch.
    const cv = { k: 0 }; const cave = fx.prop('hang', { update: (o, k, t) => { o.position.copy(G); o.position.y = -1.9 * (1 - cv.k) + (cv.j ?? 0) * 0.05 * sin(t * 50); o.rotation.y = c.yaw + PI; o.scale.setScalar(1.0); } }); c.sfx('crack'); fx.shake(0.4); c.dust(G, { n: 24, color: ['#6a5048', '#3a2c2a'] }); c.run(0.45, (k) => { cv.k = k; }, ease.out3);
    // Nhảy lên lưng, gõ chùy ba cái.
    c.move(a, c.at(-0.42, c.h * 0.42), 0.2, ease.out2, { arc: 0.6 }); await c.wait(0.2);
    for (let i = 0; i < 3; i++) { await c.arm(a, -0.7, 0.06, ease.out2); await c.arm(a, 0.95, 0.05, ease.in2); c.sfx('pot', { rate: 1.1 + i * 0.16, vol: 0.8 }); fx.star?.(c.at(-0.1, c.h * 0.98), { r: 0.45 + i * 0.08, a: '#ffffff', b: '#ffb14a', dur: 0.22 }); c.pose(v, { sy: 0.9 - i * 0.05, z: (i % 2 ? 1 : -1) * 0.1 }, 0.05); fx.shake(0.16); fx.stop(0.03); }
    // Cả bầy ùa tới khiêng đi.
    const st = { k: 0, d: 0, up: 0 }; const lanes = [[-0.42, -0.5], [0.42, -0.5], [-0.42, 0.5], [0.42, 0.5]]; c.sfx('gallop', { rate: 1.3, vol: 0.7 });
    const crew = lanes.map(([s, d], i) => twin(c, Infinity, (g, k, t) => { const f = ease.out2(clamp(t / 0.32)); const from = c.at(d * 2.6 - 0.6, 0, s * 5); const to = c.at(d + st.d, 0, s); g.group.position.lerpVectors(from, to, f); g.group.position.y = 0.09 * abs(sin(t * 16 + i * 1.6)); g.group.rotation.set(0, c.yaw + (1 - f) * (s > 0 ? -1.2 : 1.2), 0.1 * sin(t * 16 + i)); g.rig.rotation.set(0, 0, 0); g.group.scale.setScalar(0.8 * clamp((2.3 - (d + st.d)) * 3)); }));
    c.move(a, c.at(-1.15, 0), 0.26, ease.io2, { arc: 0.35 }); c.arm(a, -0.5, 0.2); await c.wait(0.16);
    c.pose(v, { x: -PI / 2, z: 0, sy: 1, py: 0.62, pz: c.h * 0.42 }, 0.22, ease.back); c.sfx('launch', { vol: 0.5 }); await c.wait(0.22);
    c.shot({ az: 62, el: 11, d: 5.2, look: c.at(1.3, 0.75) }, 0.8); let b0 = 0; const march = c.run(0.9, (k, r) => { st.d = 3.1 * k; v.group.position.copy(c.at(st.d, 0.07 * abs(sin(r * 26)))); v.rig.rotation.z = 0.09 * sin(r * 26); a.group.position.copy(c.at(-1.15 + 1.5 * k, 0.09 * abs(sin(r * 24)))); a.nodes.arm.rotation.x = -0.4 + 0.5 * sin(r * 24); const s = Math.floor(r * 6); if (s > b0) { b0 = s; if (s % 2) c.sfx('gong', { vol: 0.35, rate: 1.2 + random() * 0.4 }); c.dust(c.at(st.d, 0.05), { n: 4 }); } if (3.1 * k > 2.2) { v.rig.scale.setScalar(max(0.02, 1 - (3.1 * k - 2.2) / 0.7)); } }, (t) => t * (0.6 + 0.4 * t)); await march; c.hide(v); crew.forEach((g) => g.stop());
    // Hang nhai rôm rốp rồi ném ra chiếc mũ.
    c.shot({ d: 4.4, look: c.at(1.9, 0.7) }, 0.3); cv.j = 1; for (let i = 0; i < 3; i++) { c.sfx(i % 2 ? 'crack' : 'bones', { vol: 0.8 }); fx.shake(0.22); smoke(c, c.at(2.0, 0.6), { n: 7 }); fx.emit({ n: 8, at: c.at(2.1, 0.6), dir: c.push(-1, 0.6), cone: 0.8, speed: [1, 3], gravity: 6, life: [0.4, 0.8], size: [0.02, 0.05], color: [c.vcol, '#ffffff'], shape: 'shard', add: false, spin: 6 }); await c.wait(0.09); } cv.j = 0;
    c.sfx('pop'); const hat = fx.prop('mu', { update: (o, k, t) => { const f = min(1, t / 0.6); const x = 2.1 - 1.55 * f; const y = f < 0.5 ? 0.6 + 1.0 * 4 * f * (0.5 - f) * 2 * 1.1 - 0.6 * (f / 0.5) : 0.28 * 4 * (f - 0.5) * (1 - f) * 4 * 0.5; o.position.copy(c.at(x, max(0, y) + 0.01, 0.25 * f)); o.rotation.set(0, c.yaw + t * 2 * (1 - f), 0); o.rotateX(f < 1 ? -f * TAU * 2 : 0); o.scale.setScalar(1.25); } }); await c.wait(0.32); c.sfx('pot', { vol: 0.5, rate: 1.4 }); await c.wait(0.3); c.sfx('tap');
    c.sfx('gong', { vol: 0.8 }); c.run(0.4, (k) => { cv.k = 1 - k; }, ease.in2).then(() => cave.stop()); c.dust(G, { n: 14, color: ['#6a5048', '#3a2c2a'] }); await c.wait(0.14); hat.stop(0.2); smoke(c, c.at(0.55, 0.1), { n: 6 }); c.arm(a, 0, 0.2); await c.settle(0.3, { hop: 0.16 });
  } },

  rook_b: { name: 'Vòng thép thu trời', async play(c) {
    const { a, v, fx, ease } = c; const st = { p: c.V3(), r: 0.3, rx: 0, spin: 0 }; const STEEL = '#cfe6ff';
    c.open({ az: 72, el: 7, d: 5, look: c.at(-0.6, 0.95) }, 0.4); near(c, 1.75); c.sfx('charge', { vol: 0.6 }); await c.arm(a, -0.5, 0.3, ease.out2); c.gather(c.tip(a, 0.85), { color: [STEEL, '#ffffff'], r: 0.8 }); await c.wait(0.1);
    // Ném vòng: thu sạch vũ khí của địch.
    const H = c.tip(a, 0.75); st.p.copy(H); c.arm(a, 0.9, 0.12, ease.in2); c.pose(a, { x: 0.2 }, 0.12); await c.wait(0.08); c.sfx('steelring');
    const ring = fx.prop('vong', { update: (o, k, t) => { o.position.copy(st.p); o.rotation.set(0, c.yaw + PI / 2 * (1 - st.rx), 0); o.rotateX(-st.rx * PI / 2); o.rotateZ(t * 7); o.scale.setScalar(max(0.001, st.r)); } }); if (a.nodes.arm) a.nodes.arm.visible = false;
    c.shot({ az: 80, el: 6, d: 4.1, look: c.at(-0.05, 0.85) }, 0.28); const P1 = c.at(-0.3, c.h * 0.6); const f0 = st.p.clone(); await c.run(0.26, (k) => { st.p.lerpVectors(f0, P1, k); st.r = 0.3 + 0.12 * k; }, ease.in2);
    c.sfx('hit'); c.sfx('steelring', { rate: 1.3, vol: 0.7 }); fx.hit(P1, { power: 0.6, color: STEEL, stop: 0.08 }); c.sparks(P1, { n: 30, color: [STEEL, '#ffffff'] }); if (v.nodes.arm) { v.nodes.arm.visible = false; fx.emit({ n: 26, at: c.on(v, 0.25, c.h * 0.6, 0.1), ball: 0.25, to: P1, life: [0.2, 0.42], size: [0.03, 0.06], color: [c.vcol, '#ffffff'], glow: 3 }); } c.flinch(0.35, 0.3);
    // Vòng phóng to, lơ lửng trên đầu địch; nhìn xuyên qua lòng vòng.
    const P2 = c.at(0, c.h + 0.75); await c.run(0.3, (k) => { st.p.lerpVectors(P1, P2, k); st.r = 0.42 + 0.68 * k; st.rx = k; }, ease.io2); c.cut({ az: 40, el: 74, d: 4.6, fov: 34, look: c.at(0, 0.9) }); c.drift({ az: 26, d: -0.6 });
    c.sfx('blackhole', { vol: 0.7 }); fx.portal(c.at(0, c.h + 0.72), { r: 0.98, life: 1.35, a: '#5f9ae0', b: '#bfe0ff', power: 0.7, y: 0 }); fx.warp(c.at(0, 1), 0.7, 0.9); const suck = c.run(0.95, (k, r) => { v.group.position.y = (c.h + 0.6) * k; v.rig.rotation.y = 11 * k * r; v.rig.scale.set(1 - 0.85 * k, 1 + 0.3 * sin(r * PI) - 0.5 * k, 1 - 0.85 * k); }, ease.in2);
    for (let i = 0; i < 7; i++) { fx.emit({ n: 12, at: () => { const t = random() * TAU; const r = 0.9 + random() * 0.6; return [c.B.x + cos(t) * r, 0.05 + random() * 0.4, c.B.z + sin(t) * r]; }, to: P2, swirl: 3, life: [0.3, 0.55], size: [0.02, 0.05], color: [STEEL, '#ffffff', '#c9a36a'], glow: 2 }); await c.wait(0.12); } await suck; c.hide(v);
    // Khép lại: coong!
    c.sfx('steelring', { vol: 1.3 }); c.sfx('anvil', { vol: 0.6 }); fx.impact(0.05, '#0a1020', '#eaf4ff'); fx.hit(P2, { power: 1, color: STEEL, stop: 0.12 }); c.sparks(P2, { n: 60, color: [STEEL, '#ffffff'], speed: [3, 9] }); fx.shell(P2, { r0: 0.2, r1: 1.5, dur: 0.45, a: STEEL, b: '#ffffff' }); burst(c, { at: [0, 0.3, 0], power: 1.2, up: 0.5, life: 0.5 }); await c.run(0.22, (k) => { st.r = 1.1 - 0.8 * k; }, ease.in2);
    // Đeo lại vào tay.
    c.cut({ az: 66, el: 8, d: 4.9, fov: 30, look: c.at(-0.8, 0.95) }); a.nodes.arm?.rotation.set(-0.3, 0, 0); a.rig.rotation.x = 0; const back = c.tip(a, 0.75); await c.run(0.32, (k, r) => { st.p.lerpVectors(P2, back, k); st.p.y += 0.5 * 4 * r * (1 - r); st.rx = 1 - k; }, ease.io2); ring.stop(); if (a.nodes.arm) a.nodes.arm.visible = true; c.sfx('steelring', { rate: 1.6, vol: 0.5 }); c.sparks(back, { n: 14, color: [STEEL, '#ffffff'] }); c.arm(a, 0, 0.3, ease.back); await c.wait(0.16); await c.settle(0.4, { hop: 0.3 });
  } },

  knight_b: { name: 'Năm xe Tam Muội', async play(c) {
    const { a, v, fx, ease } = c; const T = c.THREE; const N = 5;
    c.open({ az: 62, el: 6, d: 4.6, look: c.at(-0.75, 0.85) }, 0.4); near(c, 1.8); await c.wait(0.24); c.sfx('charge', { vol: 0.5 });
    // Đấm mũi hai cái rồi phun lửa thật.
    for (let i = 0; i < 2; i++) { await c.pose(a, { x: -0.16 }, 0.08, ease.out2); await c.pose(a, { x: 0.05 }, 0.06, ease.in2); smoke(c, c.on(a, 0, a.height * 0.62, 0.25), { n: 4, size: [0.08, 0.16] }); c.sfx('tap'); }
    // Năm xe lửa quay thành vòng quanh địch.
    const st = { k: 0, end: 0 }; const Q = new T.Quaternion(); const E = new T.Euler(); let puff = 0;
    const carts = fx.swarm('xelua', N, { shadow: true, update: (it, i, k, t, dt) => { const an = (i / N) * TAU + t * 3.6; const r = 2.4 - 1.2 * st.k; it.p.set(c.B.x + cos(an) * r, 0.02 + 0.03 * abs(sin(t * 20 + i)), c.B.z + sin(an) * r); it.q.copy(Q.setFromEuler(E.set(0, -an, 0))); it.s = max(0.001, 1.05 * min(1, st.k * 1.6) * (1 - st.end)); if (i === 0) puff += dt ?? 0; if (i === 0 && puff > 0.03 && st.end < 0.4) { puff = 0; for (let j = 0; j < N; j++) { const b = (j / N) * TAU + t * 3.6 - 0.22; flames(c, [c.B.x + cos(b) * r, 0.15, c.B.z + sin(b) * r], { n: 3, speed: [0.3, 1.2] }); } } } });
    c.sfx('fire'); c.run(0.6, (k) => { st.k = k; }, ease.out2); fx.light(c.at(0, 0.8), '#ff7a2a', 24, 2.2); fx.decal(c.B, { kind: 'circle', r: 1.5, life: 2.1, a: '#ff6a1c', b: '#ffe08a', power: 1.5 });
    const M = () => c.on(a, 0, a.height * 0.6, 0.28); c.pose(a, { x: 0.14 }, 0.2); let s0 = 0; const spit = c.run(0.95, (k, r) => { if (r - s0 > 0.03) { s0 = r; fx.emit({ n: 6, at: M(), dir: c.push(1, -0.12), cone: 0.12, speed: [5, 8], drag: 2.4, life: [0.3, 0.5], size: [0.09, 0.2], end: 2, color: FIRE, shape: 'fire', glow: 1.4, spin: 2, swirl: 1.5 }); } });
    await c.wait(0.42); c.cut({ az: 50, el: 66, d: 6, look: c.at(0, 0.45) }); c.drift({ az: 30, d: -0.4 }); c.run(1, (k, r) => { v.rig.rotation.y = r * 2; v.rig.rotation.z = 0.1 * sin(r * 30); }); await c.wait(0.7); await spit; c.sfx('fire', { rate: 1.2 });
    // Lửa khép lại như búp sen.
    const lo = { k: 0, h: 0 }; const n = 10; const bud = fx.swarm('canhlua', n, { update: (it, i, k, t) => { const an = (i / n) * TAU + t * 0.8 + (i % 2) * 0.12; const r = (i % 2 ? 0.98 : 0.8) * (1 - 0.45 * lo.k); it.p.set(c.B.x + cos(an) * r, 0, c.B.z + sin(an) * r); it.q.copy(Q.setFromEuler(E.set(-1.15 + 1.5 * lo.k + 0.04 * sin(t * 16 + i), PI / 2 - an, 0, 'YXZ'))); it.q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), PI)); E.order = 'XYZ'; it.s = max(0.001, lo.h * (1.02 + 0.08 * sin(t * 18 + i * 2))); } });
    c.run(0.2, (k) => { lo.h = k; }); c.shot({ el: 24, az: 62, d: 5.4, look: c.at(0, 0.75) }, 0.55); await c.run(0.5, (k) => { lo.k = k; }, ease.io2); fx.shake(0.3); c.sfx('launch'); v.fx.uFlash.value.set(2.2, 0.8, 0.15, 0.9); await c.wait(0.16);
    // Nở bung.
    c.sfx('bigboom'); boom(c, c.at(0, 0.6), { power: 1.25, color: '#ffb14a' }); burst(c, { at: [0, c.h * 0.4, 0], power: 2.1, up: 2.6, inner: '#ff7a1c', glow: 1.6 }); flames(c, c.at(0, 0.5), { n: 70, ball: 0.5, cone: 1, speed: [1.5, 5], size: [0.16, 0.38], life: [0.4, 1] }); c.sparks(c.at(0, 0.6), { n: 60, color: FIRE, speed: [2, 8] }); fx.decal(c.B, { kind: 'scorch', r: 1.7, life: 3, a: '#ff6a1c', hot: 1 }); fx.ring(c.B, { r: 2.6, a: '#ff7a2a', b: '#ffe08a', power: 2.2 }); smoke(c, c.at(0, 0.6), { n: 26, ball: 0.5 });
    c.run(0.3, (k) => { lo.k = 1 - 1.2 * k; lo.h = 1 - k; st.end = k; }); fx.slow(0.45, 0.35); await c.wait(0.45); bud.stop(); carts.stop(); await c.settle(0.42, { hop: 0.25 });
  } },

  bishop_b: { name: 'Quạt ba tiêu ba lượt', async play(c) {
    const { a, v, fx, ease } = c; const LEAF = ['#8fe07a', '#d8ffc4', '#ffffff'];
    const swing = async (k = 1) => { await c.arm(a, -0.55, 0.16, ease.out2, 0, -0.35); c.pose(a, { x: -0.08 }, 0.12); c.sfx('gust', { rate: 0.95 + k * 0.08 }); c.arm(a, 1.05, 0.13, ease.in2, 0, 0.3); await c.pose(a, { x: 0.16 }, 0.12, ease.in2); const p = c.on(a, 0.1, a.height * 0.62, 0.5); fx.slash(p, { r: 1.0 + k * 0.25, yaw: c.yaw + PI / 2, sweep: 2.6, a: LEAF[0], b: '#ffffff', dur: 0.32, power: 1.8 }); fx.emit({ n: 40, at: p, ball: 0.35, dir: c.push(1, 0.08), cone: 0.22, speed: [5, 10], drag: 1.6, life: [0.3, 0.6], size: [0.012, 0.024], stretch: 1.6, color: LEAF, shape: 'spark', glow: 1.8 }); fx.warp(c.at(-0.4, 0.8), 0.6, 0.35); };
    c.open({ az: 70, el: 7, d: 5, look: c.at(-0.65, 0.85) }, 0.4); c.drift({ az: -5 }); near(c, 1.75); await c.wait(0.26);
    // Lượt một: lửa quanh địch tắt ngấm.
    let on = true; let s0 = 0; const blaze = c.run(1.1, (k, r) => { if (on && r - s0 > 0.028) { s0 = r; const t = random() * TAU; flames(c, [c.B.x + cos(t) * 0.5, 0.05, c.B.z + sin(t) * 0.5], { n: 4 }); } }, ease.linear); c.sfx('fire', { vol: 0.6 }); fx.light(c.at(0, 0.6), '#ff7a2a', 12, 0.7); say(c, 'Một!', c.at(-1.5, a.height + 0.45), { size: 0.8, dur: 0.6 }); await swing(0); on = false; smoke(c, c.at(0.2, 0.4), { n: 24, dir: c.push(1, 0.3), cone: 0.4, speed: [1.5, 4], color: ['#d9d6d2', '#8a8684'] }); c.flinch(0.35, 0.3); await c.wait(0.16);
    // Lượt hai: gió lốc nhấc địch lên.
    say(c, 'Hai!', c.at(-1.5, a.height + 0.45), { size: 0.95, dur: 0.6 }); await swing(1); const tw = { on: 1, h: 0 }; let w0 = 0; const whirl = c.run(1.15, (k, r) => { if (tw.on && r - w0 > 0.022) { w0 = r; const t = random() * TAU; const y = random() * 1.9; const q = 0.3 + y * 0.3; fx.emit({ n: 5, at: [c.B.x + cos(t) * q, y, c.B.z + sin(t) * q], speed: [0.1, 0.4], up: 1, swirl: 7, drag: 0.4, life: [0.35, 0.6], size: [0.05, 0.13], color: ['#ffffff', '#dfe8df', '#bfe0b4'], shape: 'smoke', alpha: 0.42 }); } }, ease.linear);
    c.sfx('gust', { rate: 0.8 }); fx.ring(c.B, { r: 1.5, a: LEAF[0], b: '#ffffff', style: 1 }); c.shot({ el: 3, d: 5.6, look: c.at(-0.45, 1.15) }, 0.5); await c.run(0.6, (k) => { v.group.position.y = 0.95 * k; v.rig.rotation.y = 9 * k; v.rig.rotation.z = 0.3 * sin(k * 14); }, ease.io2);
    // Lượt ba: mưa xuống, địch bay thành chấm nhỏ cuối trời.
    say(c, 'Ba!', c.at(-1.5, a.height + 0.45), { size: 1.25, dur: 0.7 }); await swing(2.2); tw.on = 0; fx.impact(0.05, '#0c1a10', '#f2ffe8'); fx.hit(c.at(-0.2, 1.3), { power: 0.9, color: LEAF[0], stop: 0.1 }); c.sfx('launch'); c.sfx('fallwhistle', { rate: 1.3, vol: 0.7 }); fx.pulse('uSpeed', 0.5, 0.8, (k) => 1 - k);
    const F0 = v.group.position.clone(); const far = c.at(13, 4.3, 0.3); const FY = v.rig.rotation.y; c.shot({ az: 24, el: 5, d: 6.4, fov: 36, look: c.at(1.2, 1.7) }, 0.55, ease.out2);
    const fly = c.run(0.95, (k, r) => { v.group.position.lerpVectors(F0, far, k); v.rig.rotation.set(r * 17, FY, r * 9); v.group.scale.setScalar(max(0.02, 1 - 0.9 * k)); if (r > s0) { s0 = r + 0.04; cloud(c, v.group.position, { n: 2, size: [0.12, 0.26] }); } }, ease.out2); s0 = 0;
    fx.emit({ n: 150, at: c.at(0, 4.2), box: [7, 1, 7], dir: [0, -1, 0], cone: 0.03, speed: [7, 10], life: [0.5, 0.7], delay: [0, 0.8], size: [0.008, 0.014], stretch: 2.2, color: ['#bfe0ff', '#ffffff'], shape: 'spark', glow: 1.2 }); c.sfx('water', { vol: 0.5 }); await fly; c.hide(v); fx.flare?.(far, { r: 1.5, dur: 0.5, a: '#ffffff', b: LEAF[1], power: 2.4 }); fx.star?.(far, { r: 0.7, a: '#ffffff', b: LEAF[1], points: 4, dur: 0.45 }); c.sfx('sparkle'); await c.wait(0.42); await whirl; await blaze;
    c.shot({ az: 60, el: 11, d: 5, fov: 30, look: c.at(-0.4, 0.8) }, 0.35); c.arm(a, 0, 0.35); await c.wait(0.12); await c.settle(0.42, { hop: 0.12 });
  } },

  queen_b: { name: 'Ba lần đổi mặt', async play(c) {
    const { a, v, fx, ease } = c; const GH = '#b6ffd0'; const N = 11; const T = c.THREE; const S = c.dist > 1.6 ? c.near(1.35) : c.A.clone();
    c.open({ az: 136, el: 5, d: 3.5, fov: 30, look: c.at(-1.25, 1.05) }, 0.4); near(c, 1.35); await c.wait(0.36);
    // Ba khuôn mặt hiền lành thay nhau, mặt nào cũng cười.
    const face = c.V3().copy(S).addScaledVector(c.dir, 0.24); const fy = a.height * 0.72; const cam = () => Math.atan2(c.stage.camera.position.x - face.x, c.stage.camera.position.z - face.z); const words = ['Mời thí chủ…', 'Thương già…', 'Con ta đâu?'];
    for (let i = 0; i < 3; i++) {
      smoke(c, [face.x, fy, face.z], { n: 12, ball: 0.16, size: [0.12, 0.26], color: ['#f0e6ff', '#cfe8dc', '#ffffff'], alpha: 0.7 }); c.sfx(i ? 'whoosh' : 'magic', { vol: 0.6 }); const born = { drop: 0 }; const y0 = cam(); const m = fx.prop(`matna${i}`, { update: (o, k, t) => { const s = 0.95 * ease.back(clamp(t / 0.14)); o.position.set(face.x, fy + 0.02 * sin(t * 3) - born.drop * born.drop * 1.3, face.z); o.rotation.set(0, y0, 0); o.rotateZ(0.07 * sin(t * 5) + born.drop * 1.3); o.rotateX(born.drop * 0.8); o.scale.setScalar(max(0.001, s)); } });
      say(c, words[i], [face.x, fy + 0.62, face.z], { size: 0.62, dur: 0.6, rot: 0 }); c.shot({ az: 134 - i * 5, d: 3.3 - i * 0.2 }, 0.3); await c.wait(i === 2 ? 0.34 : 0.4); c.run(0.45, (k) => { born.drop = k; }, ease.in2).then(() => { m.stop(); c.sfx('bones', { vol: 0.5 }); }); await c.wait(0.06);
    }
    // Lộ nguyên hình: xương mọc quanh địch.
    c.sfx('bones', { vol: 1.1 }); c.sfx('crack'); c.flash(a, '#eafff2', 0.4, 1); fx.chroma(0.7, 0.4); a.nodes.arm && c.arm(a, -0.5, 0.2); c.cut({ az: 66, el: 8, d: 4.5, look: c.at(-0.1, 0.8) }); fx.decal(c.B, { kind: 'ink', r: 1.5, a: '#120a16', life: 2.8 }); fx.decal(c.B, { kind: 'circle', r: 1.3, a: GH, b: '#ffffff', life: 2, power: 1.1 }); fx.shake(0.5);
    const st = { k: 0, sq: 0, dn: 0 }; const Q = new T.Quaternion(); const E = new T.Euler(0, 0, 0, 'YXZ'); const ribs = fx.swarm('gaixuong', N, { shadow: true, update: (it, i, k, t) => { const an = (i / N) * TAU; const f = ease.back(clamp((st.k * 1.5 - (i % 4) * 0.12))); const r = 0.78 - 0.24 * st.sq; it.p.set(c.B.x + cos(an) * r, -1.5 * (1 - f) - 1.6 * st.dn, c.B.z + sin(an) * r); it.q.copy(Q.setFromEuler(E.set(-0.12 + 0.24 * st.sq + 0.02 * sin(t * 20 + i), -an - PI / 2, 0))); it.s = f <= 0 ? 0.001 : 0.95 + 0.12 * sin(i * 7); } });
    smoke(c, c.at(0, 0.2), { n: 20 }); c.pose(v, { x: 0 }, 0.1); await c.run(0.4, (k) => { st.k = k; }, ease.out2); await c.wait(0.12);
    // Tay xương từ dưới đất kéo xuống.
    const hands = fx.swarm('taxuong', 6, { update: (it, i, k, t) => { const an = (i / 6) * TAU + 0.3; const f = ease.back(clamp((t - i * 0.03) / 0.22)); it.p.set(c.B.x + cos(an) * (0.4 - 0.08 * f), -0.55 + 1.05 * f * (0.75 + 0.35 * (i % 2)) - 1.9 * st.dn, c.B.z + sin(an) * (0.4 - 0.08 * f)); it.q.copy(Q.setFromEuler(E.set(-0.3 + 0.12 * sin(t * 22 + i), -an - PI / 2 , 0))); it.s = 0.95; } });
    c.sfx('bones'); c.pose(v, { sy: 0.94 }, 0.1); await c.wait(0.26); c.shot({ el: 12, d: 3.9, look: c.at(0, 0.5) }, 0.5); c.sfx('portal', { vol: 0.7, rate: 0.7 }); c.arm(a, 0.6, 0.3); c.run(0.5, (k) => { st.sq = k; }); let g0 = 0;
    await c.run(0.8, (k, r) => { st.dn = k; v.group.position.y = -(c.h + 0.35) * k; v.rig.rotation.z = 0.1 * sin(r * 34); v.rig.rotation.y = 0.3 * sin(r * 20); if (r - g0 > 0.05) { g0 = r; fx.emit({ n: 6, at: c.at(0, 0.05), ball: 0.4, dir: [0, 1, 0], cone: 0.5, speed: [0.6, 2], life: [0.4, 0.9], size: [0.02, 0.05], color: [GH, '#ffffff'], glow: 2.4 }); } }, ease.in2); c.hide(v); ribs.stop(); hands.stop();
    c.sfx('bigboom', { vol: 0.7 }); boom(c, c.at(0, 0.2), { power: 0.9, color: GH }); fx.ring(c.B, { r: 2.2, a: GH, b: '#ffffff', power: 1.8 }); smoke(c, c.at(0, 0.2), { n: 30, speed: [0.6, 2.6] }); fx.emit({ n: 26, at: c.at(0, 0.2), ball: 0.2, cone: 1, dir: [0, 1, 0], speed: [2, 4.6], gravity: 8, life: [0.6, 1.1], size: [0.03, 0.07], color: ['#efe5cb', '#cbb98c'], shape: 'shard', add: false, spin: 7 }); await c.wait(0.42); c.arm(a, 0, 0.3); await c.settle(0.42, { hop: 0.1 });
  } },

  king_b: { name: 'Bạch ngưu ba lần hiện hình', async play(c) {
    const { a, v, fx, ease } = c; const S = c.dist > 2.2 ? c.near(2.1) : c.A.clone();
    c.open({ az: 112, el: 8, d: 5.2, look: c.at(-1.1, 1.0) }, 0.45); near(c, 2.1); await c.wait(0.34);
    // Mỗi lần đổi hình một to.
    for (const [i, s] of [1.28, 1.6].entries()) { c.sfx(i ? 'bull' : 'charge', { rate: 1.1 - i * 0.12, vol: 0.9 }); smoke(c, c.on(a, 0, 0.4, 0), { n: 22, ball: 0.5 }); c.flash(a, '#ff8a4a', 0.35, 1); c.shot({ el: 6 - i * 3, d: 5.4 + i * 0.7, look: c.at(-0.95, 1.05 + i * 0.25) }, 0.3); await c.pose(a, { s, x: -0.1 }, 0.22, ease.back); fx.shake(0.35 + i * 0.2); c.sfx('drum', { rate: 0.9 - i * 0.1 }); fx.ring(S, { r: 1.6 + i * 0.6, a: '#ff5a24', b: '#ffd08a', style: 1 }); fx.decal(S, { r: 0.9 + i * 0.4, a: '#ff6a1c', hot: 0.8, life: 2.4 }); await c.wait(0.16); }
    // Lần cuối: hiện chân tướng trâu trắng khổng lồ.
    smoke(c, c.on(a, 0, 0.6, 0), { n: 50, ball: 0.8, size: [0.35, 0.7], life: [0.8, 1.5] }); fx.flash('#ffe2c0', 0.5, 0.25); c.sfx('bull', { vol: 1.2, rate: 0.85 }); c.hide(a); const st = { p: S.clone().addScaledVector(c.dir, -0.35), s: 0.3, x: 0, y: 0, b: 0, out: 0 };
    const bull = fx.prop('trautrang', { update: (o, k, t) => { o.position.copy(st.p); o.position.y += st.y + abs(sin(st.b)) * 0.12; o.rotation.set(0, c.yaw, 0); o.rotateX(st.x + 0.07 * sin(st.b * 2)); o.scale.setScalar(max(0.001, st.s * (1 - st.out) * (1 + 0.012 * sin(t * 5)))); } });
    c.shot({ az: 108, el: 3, d: 7.2, look: c.at(-1.05, 1.2) }, 0.35); await c.run(0.36, (k) => { st.s = 0.3 + 0.86 * k; }, ease.back); fx.shake(0.7); c.pose(v, { x: -0.25, sy: 0.92 }, 0.3);
    // Giậm chân, phì khói rồi chồm lên.
    for (let i = 0; i < 2; i++) { await c.run(0.14, (k, r) => { st.x = -0.12 * sin(r * PI); }); c.sfx('drum', { rate: 0.8 }); c.dust(st.p, { n: 14, speed: [1, 3] }); fx.shake(0.3); smoke(c, [st.p.x + c.dir.x * 2, 1.5, st.p.z + c.dir.z * 2], { n: 8, dir: c.push(1, -0.2), cone: 0.4, speed: [1, 2.6], color: ['#ffffff', '#e8dcd0'] }); await c.wait(0.08); }
    c.sfx('bull', { rate: 1 }); await c.run(0.34, (k) => { st.x = -0.62 * k; st.y = 0.55 * k; }, ease.out2); await c.wait(0.08); const P0 = st.p.clone(); const P1 = c.at(-1.15); c.pose(v, { sy: 0.1 }, 0.16, ease.in3); await c.run(0.16, (k) => { st.p.lerpVectors(P0, P1, k); st.x = -0.62 + 0.74 * k; st.y = 0.55 * (1 - k); }, ease.in2);
    c.sfx('bigboom', { vol: 1.3 }); c.sfx('crack'); boom(c, c.at(0, 0.3), { power: 1.5, stop: 0.17, color: '#ffb14a' }); fx.warp(c.at(0, 0.3), 1, 0.5); fx.decal(c.B, { r: 2.6, a: '#ff6a1c', hot: 1, life: 3 }); for (let i = 0; i < 3; i++) fx.ring(c.B, { r: 2.4 + i * 0.7, a: i ? '#d8a070' : '#ff7a2a', b: '#ffe08a', style: i ? 1 : 0, power: 2, dur: 0.5 + i * 0.12 }); v.rig.scale.set(1.25, 0.4, 1.25); burst(c, { at: [0, 0.1, 0], push: c.push(3), power: 3.2, up: 2.8 }); c.dust(c.at(0, 0.1), { n: 60, speed: [2, 6] }); c.sparks(c.at(0, 0.3), { n: 50, color: FIRE, speed: [3, 9] });
    for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU + 0.3; const P = [c.B.x + cos(t) * 1.15, 0, c.B.z + sin(t) * 1.15]; fx.prop('coc', { life: 1.2, palette: [{ c: '#5b4a45', c2: '#2c2223', r: 0.9, pat: 'stone', ps: 0.8 }, { c: '#6d5850', r: 0.9 }], update: (o, k, tt) => { const e = ease.back(min(1, tt / 0.12)); const q = k > 0.65 ? (k - 0.65) / 0.35 : 0; o.position.set(P[0], (e - 1) * 0.5 - q * 0.7, P[2]); o.scale.setScalar(0.42 + 0.12 * (i % 2)); o.rotation.set(sin(t) * 0.45, i, -cos(t) * 0.45); } }); }
    c.shot({ el: 9, d: 7, look: c.at(-0.6, 1.05) }, 0.6); fx.slow(0.4, 0.4); c.run(0.12, (k) => { st.x = 0.12 * (1 - k); }); await c.wait(0.62);
    // Thu hình về Ngưu Ma Vương.
    smoke(c, c.at(-0.9, 0.9), { n: 46, ball: 0.8, size: [0.35, 0.7] }); c.sfx('whoosh'); await c.run(0.2, (k) => { st.out = k; }, ease.in2); bull.stop(); a.group.position.copy(c.near(0.8)); a.rig.scale.setScalar(1.3); a.rig.rotation.set(0, 0, 0); c.show(a); c.flash(a, '#ff8a4a', 0.3, 1); await c.settle(0.44, { hop: 0.2 });
  } },

  // Chiếu hết: Trắng thắng thì bàn tay mây úp xuống; Đen thắng thì hang động khép lại quanh Vua thua.
  async mate(c, king) {
    const { fx, ease, tl } = c; const { x, z } = king.group.position; const at = (y) => [x, y, z]; const H = king.height;
    if (!c.color) {
      const st = { y: 6.5, f: 0 }; c.sfx('gust'); c.sfx('holy', { vol: 0.6 }); cloud(c, at(4.4), { n: 40, ball: 1.4, size: [0.5, 1.1], life: [1, 1.9] }); fx.shadow(at(0), { r0: 2.4, r1: 1.4, dur: 0.95 });
      const yaw = c.stage.rig.shot.on > 0.5 ? Math.atan2(c.stage.camera.position.x - x, c.stage.camera.position.z - z) + 0.35 : king.yaw; const hand = fx.prop('bantay', { shadow: false, update: (o, k, t) => { o.position.set(x - sin(yaw) * 0.35, st.y, z - cos(yaw) * 0.35); o.rotation.set(0.06 * sin(t * 2), yaw, 0); o.scale.setScalar(1.25 * (1 + 0.25 * st.f)); } });
      c.shot({ el: 5, d: 6.4, look: [x, 1.7, z] }, 0.5); await tl.run(0.6, (k) => { st.y = 6.5 - 3.4 * k; }, ease.out2); await c.wait(0.12); c.sfx('whoosh'); await tl.run(0.2, (k) => { st.y = 3.1 + (H * 0.8 - 3.1) * k; king.rig.scale.set(1 + 0.1 * k, 1 - 0.3 * k, 1 + 0.1 * k); }, ease.in2);
      c.sfx('bigboom'); fx.impact(0.05, '#1a0c08', '#fff3d8'); fx.hit(at(0.5), { power: 1.1, color: GOLD, stop: 0.12 }); fx.ring(at(0), { r: 3, a: GOLD, b: PALE, power: 2 }); fx.ring(at(0), { r: 2.2, a: '#ffffff', b: '#e4efff', style: 1 }); cloud(c, at(0.4), { n: 50, flat: 0.9, speed: [1.5, 5], size: [0.25, 0.5] }); fx.decal(at(0), { r: 1.6, a: '#ffb04a', hot: 0.8, life: 4 }); await c.wait(0.3);
      const d = hand.fx; d.uDissolveColor.value.setRGB(3, 2.3, 1.2); d.uDissolveSoft.value = 0.2; tl.run(0.55, (k) => { st.f = k; st.y = H * 0.8 + 0.7 * k; d.uDissolve.value = max(0.001, k); }).then(() => hand.stop()); cloud(c, at(1.5), { n: 34, ball: 1.1, size: [0.4, 0.8] }); await tl.run(0.25, (k) => { king.rig.scale.set(1.1 - 0.1 * k, 0.7 + 0.3 * k, 1.1 - 0.1 * k); }, ease.back);
    } else {
      const N = 14; const st = { k: 0, c: 0, o: 0 }; const T = c.THREE; const Q = new T.Quaternion(); const E = new T.Euler(); c.sfx('crack'); c.sfx('bull', { rate: 0.8, vol: 0.7 }); fx.shake(0.5);
      const wall = fx.swarm('coc', N, { shadow: true, palette: [{ c: '#5b4a45', c2: '#2c2223', r: 0.9, pat: 'stone', ps: 0.8 }, { c: '#7a4a34', r: 0.9 }], update: (it, i) => { const an = (i / N) * TAU; const f = ease.out2(clamp(st.k * 1.6 - (i % 5) * 0.12)); const r = 1.3 - 0.72 * st.c + 0.9 * st.o; it.p.set(x + cos(an) * r, -1.7 * (1 - f) - 2.2 * st.o, z + sin(an) * r); it.q.copy(Q.setFromEuler(E.set(-sin(an) * (0.1 + 0.42 * st.c), i * 1.3, cos(an) * (0.1 + 0.42 * st.c)))); it.s = 1.15 + 0.35 * abs(sin(i * 2.7)); } });
      c.dust(at(0.1), { n: 40, speed: [1, 3.4], color: ['#6a5048', '#3a2c2a'] }); c.shot({ el: 14, d: 5.8, look: [x, 0.9, z] }, 0.5); await tl.run(0.6, (k) => { st.k = k; }); for (let i = 0; i < 2; i++) { c.sfx('drum', { rate: 0.8 }); fx.shake(0.3); await c.wait(0.12); }
      c.sfx('launch'); await tl.run(0.36, (k) => { st.c = k; }, ease.in2); c.sfx('bigboom'); fx.impact(0.05, '#1a0c08', '#ffd8b0'); fx.hit(at(0.8), { power: 1.1, color: '#ff7a2a', stop: 0.12 }); flames(c, at(0.3), { n: 40, ball: 0.6, cone: 1, speed: [1, 3.4] }); smoke(c, at(0.8), { n: 40, ball: 0.8, size: [0.3, 0.6] }); await c.wait(0.32); tl.run(0.5, (k) => { st.o = k; }, ease.in2).then(() => wall.stop()); c.sfx('crack'); await c.wait(0.25);
    }
  },
};

// Ngộ Không gặp Bạch Cốt Tinh: ba lần giơ gậy, ba lớp mặt nạ rơi, lần cuối hiện nguyên hình.
async function threeStrikes(c) {
  const { a, v, fx, ease } = c; const fy = c.h * 0.72; const GH = '#b6ffd0'; const words = ['Yêu quái!', 'Còn dám!', 'Hiện hình!'];
  c.open({ az: 74, el: 6, d: 4.4, look: c.at(-0.4, 0.95) }, 0.4); near(c, 1.3); await c.wait(0.3);
  for (let i = 0; i < 3; i++) {
    const st = { d: 0 }; const y0 = c.yaw + PI; cloud(c, c.at(-0.2, fy), { n: 8, ball: 0.14, size: [0.1, 0.22] }); const m = fx.prop(`matna${i}`, { update: (o, k, t) => { o.position.copy(c.at(-0.24 - st.d * 0.5, fy - 1.1 * st.d * st.d + 0.35 * st.d, st.d * (i % 2 ? 0.45 : -0.45))); if (o.position.y < 0.12) o.position.y = 0.12; o.rotation.set(0, y0, 0); o.rotateX(-st.d * 1.5); o.rotateZ(st.d * 2); o.scale.setScalar(0.95 * ease.back(clamp(t / 0.12))); } });
    c.shot({ az: 58 + i * 9, d: 4 - i * 0.2, look: c.at(-0.3, 0.98) }, 0.2); await c.arm(a, -1.1 - i * 0.15, 0.22, ease.out2); c.pose(a, { x: -0.14, py: 0.06 }, 0.12); say(c, words[i], c.at(-1.2, a.height + 0.55), { size: 0.8 + i * 0.15, dur: 0.55 }); await c.wait(0.12); c.sfx('whoosh'); c.pose(a, { x: 0.22, py: 0 }, 0.09, ease.in2); await c.arm(a, 0.95, 0.09, ease.in2);
    c.sfx('hit'); c.sfx('bones', { vol: 0.8 }); const P = c.at(-0.2, fy); fx.hit(P, { power: 0.5 + i * 0.25, color: GOLD, stop: 0.08 + i * 0.03 }); c.sparks(P, { n: 24 }); fx.cut(P, c.push(0.4, -1), { len: 1.3, w: 0.05, a: GOLD, b: '#ffffff', dur: 0.26 }); c.flinch(0.25 + i * 0.1, 0.22); c.flash(v, '#ffffff', 0.14, 0.6); c.run(0.6, (k) => { st.d = k; }, ease.linear).then(() => m.stop(0.2)); await c.wait(0.16);
  }
  // Nguyên hình bộ xương: gậy phóng to quét ngang.
  c.sfx('monkey'); c.flash(v, GH, 0.6, 1); smoke(c, c.at(0, 0.6), { n: 20 }); await c.arm(a, -1.3, 0.2, ease.out2); if (a.nodes.arm) a.nodes.arm.visible = false; const H = c.on(a, 0.2, a.height * 0.55, 0.1); const st = { a: -1.5, l: 1.2, r: 1 }; const pose = (o, d) => { o.position.copy(H); o.rotation.set(0, c.yaw, 0); o.rotateX(st.a); o.translateY(d); };
  const rod = fx.prop('gay', { update: (o) => { pose(o, 0); o.scale.set(st.r, st.l, st.r); } }); const cap = fx.prop('daugay', { update: (o) => { pose(o, st.l - 0.05 * st.r); o.scale.setScalar(st.r); } }); c.shot({ az: 80, el: 10, d: 6, look: c.at(-0.2, 1.3) }, 0.3); c.sfx('charge', { vol: 0.6 }); await c.run(0.32, (k) => { st.l = 1.2 + 1.6 * k; st.r = 1 + 3 * k; st.a = -1.5 + 1.25 * k; }, ease.out2);
  c.sfx('whoosh'); fx.radial(0.5, 0.3, c.at(0, 0.8)); await c.run(0.13, (k) => { st.a = -0.25 + 1.85 * k; }, ease.in2); const P = c.at(0, 0.5); c.sfx('bigboom'); c.sfx('shatter'); c.sfx('bones'); boom(c, P, { power: 1.4, stop: 0.16 }); burst(c, { at: c.push(-0.2, c.h * 0.6), push: c.push(3), power: 2.4, up: 2, inner: '#eee3c8', cells: 60 }); fx.decal(c.B, { r: 2, a: '#ffb04a', hot: 1, life: 2.6 }); fx.ring(c.B, { r: 2.8, a: GOLD, b: PALE, power: 2.2 }); fx.emit({ n: 50, at: P, ball: 0.3, cone: 1, speed: [2, 6], up: 1.5, gravity: 7, life: [0.6, 1.3], size: [0.03, 0.08], color: ['#efe5cb', '#cbb98c', '#ffffff'], shape: 'shard', add: false, spin: 7 }); fx.emit({ n: 40, at: P, ball: 0.4, dir: [0, 1, 0], cone: 0.4, speed: [0.6, 2.4], life: [0.8, 1.6], size: [0.04, 0.09], color: [GH, '#ffffff'], glow: 1.8 });
  fx.slow(0.4, 0.4); await c.wait(0.4); await c.run(0.26, (k) => { st.l = 2.8 - 1.6 * k; st.r = 4 - 3 * k; st.a = 1.6 - 1.6 * k; }, ease.io2); rod.stop(); cap.stop(); if (a.nodes.arm) { a.nodes.arm.visible = true; } c.arm(a, 0, 0.2); await c.settle(0.4, { hop: 0.45 });
}

export default F;
