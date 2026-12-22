// Màn diễn dùng chung cho mọi bộ quân: chạm bàn, phong cấp, chiếu bí. Mỗi bối cảnh có chất riêng.
import * as THREE from '../../../vendor/three.js';
import { FINISHERS } from './index.js';

const { PI, sin, cos } = Math;
export const FONTS = {
  codien: ["'Yeseva One', serif", 400], cotrang: ["'Charm', serif", 700], tayduky: ["'Charm', serif", 700], truyentranh: ["'Bangers', 'Be Vietnam Pro', sans-serif", 400],
  sieuanhhung: ["'Saira Condensed', sans-serif", 800], khoi: ["'Handjet', sans-serif", 800], neon: ["'Chakra Petch', sans-serif", 700],
};

export function landing(fx, p, [x, , z], k = 1) {
  const col = p.set.conf.fx[p.color]; const at = [x, 0.03, z];
  switch (p.set.id) {
    case 'truyentranh': fx.emit({ n: 5 + 6 * k, at, ball: 0.1, flat: 1, speed: [0.8, 1.6 * k + 0.6], drag: 4, life: [0.25, 0.5], size: [0.05, 0.1 + 0.05 * k], end: 0.2, color: ['#ffffff', '#e8e4ff'], shape: 'puff', add: false }); break;
    case 'khoi': fx.emit({ n: 6 + 8 * k, at, ball: 0.15, flat: 0.8, speed: [0.7, 1.8], up: 0.7, gravity: 6, drag: 1.5, life: [0.3, 0.6], size: [0.025, 0.05], color: ['#d9d2c2', '#b6ad9b', '#8fbf5a'], shape: 'square', add: false }); break;
    case 'neon': fx.ring(at, { r: 0.6 + 0.5 * k, style: 3, a: col, b: '#ffffff', dur: 0.4, power: 1.4 }); break;
    case 'sieuanhhung': fx.ring(at, { r: 0.6 + 0.5 * k, a: col, b: '#ffffff', dur: 0.4, power: 1.1 }); if (k > 0.8) fx.emit({ n: 10, at, flat: 1, cone: 1, speed: [1, 2.6], drag: 3, life: [0.2, 0.4], size: [0.01, 0.018], stretch: 0.9, color: [col], shape: 'spark', glow: 3 }); break;
    case 'tayduky': fx.emit({ n: 5 + 6 * k, at, ball: 0.12, flat: 0.95, speed: [0.4, 1.1 * k + 0.3], up: 0.12, drag: 3.6, life: [0.5, 1.1], size: [0.09, 0.18], end: 2, color: p.color ? ['#3a2624', '#6a3a2a'] : ['#ffffff', '#e4efff'], shape: 'smoke', alpha: p.color ? 0.32 : 0.45, spin: 0.5 }); if (p.color) fx.emit({ n: 4 + 5 * k, at, flat: 1, cone: 0.6, speed: [0.4, 1.4], up: 0.6, drag: 1.4, life: [0.4, 0.9], size: [0.01, 0.022], color: ['#ff7a2a', '#ffc46a'], glow: 3 }); break;
    default: fx.emit({ n: 5 + 6 * k, at, ball: 0.12, flat: 0.95, speed: [0.5, 1.2 * k + 0.4], up: 0.08, drag: 3.6, life: [0.5, 1], size: [0.08, 0.16], end: 2, color: ['#d8c6a2', '#b9a681'], shape: 'smoke', alpha: 0.28, spin: 0.5 });
  }
}

export async function promotePlay({ stage, fx, tl, ease, pawn, type, sfx, quick, c: ctx }) {
  if (quick) return null;
  const { color, sq } = pawn; const { id } = pawn.set; const col = pawn.set.conf.fx[color]; const c = new THREE.Color(col).multiplyScalar(1.6);
  const { x, z } = pawn.group.position; const P = [x, 0, z];
  if (ctx?.full) { ctx.open({ az: 34, el: 12, d: 5, fov: 32, look: [x, 0.95, z] }, 0.45); ctx.drift({ az: 9 }); await tl.wait(0.2); }
  sfx('promo');
  if (id === 'khoi') fx.decal(P, { kind: 'pixel', r: 0.9, life: 1.7, a: col, b: '#ffffff', power: 1.6 }); else fx.decal(P, { kind: id === 'truyentranh' || id === 'codien' ? 'circle' : 'circle', r: 0.95, life: 1.9, a: col, b: '#ffffff', power: 1.7 });
  fx.pillar(P, { r: 0.42, h: 5, dur: 1.45, a: col, b: '#ffffff', power: 1.5 });
  fx.emit({ n: 60, at: (i) => { const a = i * 2.4; const r = 0.25 + 0.35 * Math.random(); return [x + cos(a) * r, 0.05, z + sin(a) * r]; }, dir: [0, 1, 0], cone: 0.05, speed: [1.2, 3], drag: 0.6, life: [0.6, 1.2], delay: [0, 0.7], size: [0.015, 0.035], end: 0.2, color: [col, '#ffffff'], shape: id === 'khoi' || id === 'neon' ? 'square' : id === 'truyentranh' ? 'star' : 'glow', glow: 3, swirl: 0.12 });
  pawn.fx.uFlash.value.set(c.r, c.g, c.b, 0);
  await tl.run(0.55, (k) => { pawn.rig.position.y = 0.55 * k; pawn.rig.rotation.y = k * k * 8; pawn.fx.uFlash.value.w = k * k; pawn.rig.scale.setScalar(1 - 0.25 * k); }, ease.in2);
  stage.removePiece(pawn);
  const q = stage.addPiece(type, color, sq); q.busy = true; ctx?.star(q);
  q.fx.uFlash.value.set(c.r, c.g, c.b, 1);
  fx.flash(col, 0.28, 0.3); fx.ring(P, { r: 1.7, a: col, b: '#ffffff', style: id === 'khoi' || id === 'neon' ? 3 : id === 'truyentranh' ? 2 : 0 }); fx.light([x, 1.2, z], col, 26, 0.7);
  fx.emit({ n: 34, at: [x, 0.9, z], ball: 0.2, cone: 1, speed: [1.5, 4], drag: 2.2, gravity: 3, life: [0.4, 1], size: [0.02, 0.045], color: [col, '#ffffff', '#ffe9a8'], shape: id === 'truyentranh' ? 'star' : id === 'khoi' ? 'square' : 'glow', glow: 2.4, spin: 3 });
  await tl.run(0.62, (k) => { q.rig.position.y = 0.55 * (1 - k); q.rig.rotation.y = (1 - k) * -7; q.rig.scale.setScalar(0.35 + 0.65 * k); q.fx.uFlash.value.w = 1 - k; }, ease.out3);
  sfx('place'); landing(fx, q, P, 1); if (ctx?.full) await tl.wait(0.25);
  return q;
}

// Tìm hướng ngã không vướng quân nào và chỗ đặt máy nhìn rõ vương miện chạm bàn.
function fallPlan(c, king) {
  const { stage } = c; const { x, z } = king.group.position; const H = king.height; const others = [...stage.pieces].filter((p) => p !== king && !p.disposed).map((p) => p.group.position); let best = null;
  const near = (px, pz, dx, dz, len) => { const u = Math.max(0, Math.min(len, (px - x) * dx + (pz - z) * dz)); return Math.hypot(x + dx * u - px, z + dz * u - pz); };
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * PI * 2; const d = [sin(t), cos(t)]; let clear = 0.8; for (const g of others) clear = Math.min(clear, near(g.x, g.z, d[0], d[1], H));
    const out = Math.max(Math.abs(x + d[0] * H), Math.abs(z + d[1] * H)) - 4; const base = clear * 5 - Math.max(0, out) * 2.5;
    for (const s of [1, -1]) {
      const cam = t + s * 1.12; const e = [sin(cam), cos(cam)]; let turn = (cam - stage.rig.az) % (PI * 2); if (turn > PI) turn -= PI * 2; if (turn < -PI) turn += PI * 2; let block = 0; for (const g of others) if (near(g.x, g.z, e[0], e[1], 4.2) < 0.55) block++;
      const score = base - Math.abs(turn) * 0.45 - block * 0.35; if (!best || score > best.score) best = { score, dir: d, cam };
    }
  }
  return best;
}

export async function matePlay(c, king, title) {
  const { fx, ease, tl } = c; const { id } = king.set; const [font, weight] = FONTS[id]; const col = c.col; const { x, z } = king.group.position; const H = king.height;
  const plan = fallPlan(c, king); c.open({ az: ((plan.cam - c.yaw - PI) * 180) / PI, el: 9, d: 4.4, fov: 30, look: [x, H * 0.55, z] }, 0.7); c.drift({ az: -5, d: -0.18 });
  fx.pulse('uDesat', 0.75, 2.1, (k) => (k < 0.15 ? k / 0.15 : k > 0.75 ? (1 - k) * 4 : 1));
  c.sfx('heartbeat');
  await tl.run(0.75, (k) => { king.fx.uWobble.value = 0.018 * k; });
  c.sfx('crack');
  fx.decal([x, 0, z], { kind: id === 'neon' || id === 'khoi' ? 'pixel' : 'crack', r: 1.15, life: 4.5, a: col, hot: id === 'truyentranh' ? 0 : 0.9, power: 1.2 });
  c.flash(king, '#ffffff', 0.25, 0.8); fx.shake(0.35);
  await tl.run(0.35, (k) => { king.fx.uWobble.value = 0.018 + 0.03 * k; });
  // Bộ có màn chiếu hết riêng (bàn tay mây, hang đá khép) diễn trước khi Vua đổ.
  await FINISHERS[id]?.mate?.(c, king, plan);
  king.fx.uWobble.value = 0;
  // Đổ gục quanh mép đế, về phía trống trải nhất.
  const R = 0.36; const end = 1.68; const [dirX, dirZ] = plan.dir; const ry = king.group.rotation.y; const lx = dirX * cos(ry) - dirZ * sin(ry); const lz = dirX * sin(ry) + dirZ * cos(ry); const axis = new THREE.Vector3(lz, 0, -lx);
  const lay = (t) => { king.rig.quaternion.setFromAxisAngle(axis, t); const m = R * (1 - cos(t)); king.rig.position.set(lx * m, R * sin(t), lz * m); };
  c.focus = [king.group.position, { x: x + dirX * H * 0.85, z: z + dirZ * H * 0.85 }];
  c.shot({ el: 19, d: 4.5, look: [x + dirX * H * 0.42, 0.42, z + dirZ * H * 0.42] }, 0.9);
  c.sfx('fall');
  fx.slow(0.45, 0.55);
  await tl.run(0.62, (k) => lay(end * k), ease.in3);
  fx.slowT = 0; c.stage.scale = fx.pace;
  const at = [x + dirX * H * 0.75, 0.05, z + dirZ * H * 0.75];
  fx.stop(0.09); fx.shake(0.75); c.sfx('mate');
  fx.flash('#ffffff', 0.4, 0.3);
  if (id === 'truyentranh') { fx.star([at[0], 0.4, at[2]], { r: 1.2, a: '#ffffff', b: col, points: 14, dur: 0.5 }); fx.emit({ n: 18, at, ball: 0.3, flat: 0.9, speed: [1, 3], drag: 3, life: [0.4, 0.8], size: [0.12, 0.26], end: 0.2, color: ['#ffffff', '#f1ecff'], shape: 'puff', add: false }); } else if (id === 'khoi') fx.emit({ n: 50, at, box: [1.2, 0.1, 0.8], cone: 1, speed: [1, 3], up: 1.5, gravity: 8, life: [0.5, 1.1], size: [0.03, 0.07], color: ['#d9d2c2', '#a59c8a'], shape: 'square', add: false }); else { c.dust(at, { n: 26, speed: [0.8, 3] }); fx.ring([at[0], 0, at[2]], { r: 1.9, style: id === 'neon' ? 3 : 1, a: col, b: '#ffffff', power: 1.6 }); }
  tl.run(0.34, (k, raw) => lay(end - 0.13 * 4 * raw * (1 - raw)));
  const colors = { codien: ['#ffcf6a', '#fff1c4', '#e2a93a'], cotrang: ['#ffb7c9', '#ff8fae', '#ffd46e'], tayduky: c.color ? ['#ff6a2a', '#ffb14a', '#c21a1c'] : ['#ffd46e', '#ffb7c9', '#fff6dc'], truyentranh: ['#ff3b5c', '#ffd21f', '#2fc8ff', '#ffffff', '#7be34a'], sieuanhhung: [col, '#ffffff', '#ffd46e'], khoi: ['#ffd84a', '#ff5a5a', '#5ad1ff', '#7be34a'], neon: ['#1fe9ff', '#ff2bd6', '#ffffff'] }[id];
  fx.emit({ n: 130, at: [x, 3.6, z], box: [4, 1.4, 4], speed: [0.1, 0.4], gravity: 1.6, drag: 1.6, swirl: 0.35, life: [2, 3.4], delay: [0, 0.7], size: [0.03, 0.06], color: colors, shape: { codien: 'shard', cotrang: 'petal', tayduky: 'petal', truyentranh: 'star', sieuanhhung: 'shard', khoi: 'square', neon: 'square' }[id], glow: id === 'neon' ? 2 : 1.1, spin: 4, add: false });
  const palette = { codien: ['#ffe7a6', '#d89a2c', '#1c120a'], cotrang: ['#fff2d0', '#f0b83e', '#5a0d12'], tayduky: c.color ? ['#ffe2b0', '#ff6a2a', '#1c0808'] : ['#fff6d8', '#f5b52e', '#6a1410'], truyentranh: ['#fff14a', '#ffb400', '#15101f'], sieuanhhung: ['#ffffff', '#ffcf5a', '#0b1530'], khoi: ['#ffffff', '#ffe14a', '#2b2320'], neon: ['#ffffff', c.col, '#0b0218'] }[id];
  fx.text(title, [x + dirX * 0.4, H + 0.35, z + dirZ * 0.4], { size: 1.75, font, weight, color: palette[0], second: palette[1], stroke: palette[2], glow: id === 'neon' || id === 'sieuanhhung' ? c.col : undefined, dur: 2.1, rot: id === 'truyentranh' ? -0.09 : 0, rise: 0.12, star: id === 'truyentranh', starColor: '#ff2e55' });
  await c.wait(1.7);
}
