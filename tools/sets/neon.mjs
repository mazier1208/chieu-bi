// Bộ Neon: kỳ quân thủy tinh đa diện viền sáng, đầu quân lơ lửng và tự xoay (node "spin").
import { Poly, ring, xform } from './common-poly.mjs';

export const materials = { body: 0, edge: 1, accent: 2, glass: 3, core: 4 };
const M = materials;
const { PI, cos, sin } = Math;
const poly = (w) => new Poly(M, w);
const N = 6;
const stand = (p, r) => p
  .loft([ring(N, r, 0.0), ring(N, r, 0.07)])
  .loft([ring(N, r - 0.05, 0.085), ring(N, r - 0.08, 0.135)], { edge: M.accent, w: 0.008 })
  .loft([ring(N, r - 0.1, 0.15), ring(N, r - 0.13, 0.19)]);
const octa = (p, r, y, h, o, n = 4) => { const mid = ring(n, r, y, { rot: PI / 4 }); for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.face([mid[i], [0, y + h, 0], mid[j]].reverse(), o); p.face([mid[j], [0, y - h, 0], mid[i]].reverse(), o); } return p; };
const spike = (p, base, tip, o) => { const k = base.length; for (let i = 0; i < k; i++) p.face([base[i], base[(i + 1) % k], tip], o); p.face([...base].reverse(), o); return p; };
const around = (parts, cy) => ({ pivot: [0, cy, 0], parts });

// ---- Tốt ----
const pawn = { nodes: {
  body: { parts: stand(poly(0.011), 0.33).loft([ring(N, 0.17, 0.2), ring(N, 0.09, 0.42), ring(N, 0.075, 0.55)]).loft([ring(N, 0.135, 0.57), ring(N, 0.135, 0.6)], { edge: M.accent, w: 0.008 }).parts() },
  spin: around(octa(octa(poly(0.011), 0.155, 0.8, 0.19, {}, 5), 0.06, 0.8, 0.075, { body: M.core, edge: M.core }).parts(), 0.8),
} };

// ---- Xe ----
const rk = stand(poly(0.012), 0.38).loft([ring(N, 0.22, 0.2), ring(N, 0.15, 0.38), ring(N, 0.145, 0.72), ring(N, 0.23, 0.86), ring(N, 0.23, 0.92)]);
for (const y of [0.45, 0.55, 0.65]) rk.loft([ring(N, 0.158, y), ring(N, 0.158, y + 0.022)], { body: M.accent, edge: M.accent, w: 0.004 });
for (let i = 0; i < N; i++) {
  const a = (i * 2 * PI) / N; const b = a + (2 * PI) / N;
  const P = (t, r, y) => { const x = cos(a) * (1 - t) + cos(b) * t; const z = sin(a) * (1 - t) + sin(b) * t; return [x * r, y, z * r]; };
  rk.loft([0.94, 1.1].map((y) => [P(0.22, 0.24, y), P(0.22, 0.17, y), P(0.78, 0.17, y), P(0.78, 0.24, y)]), { w: 0.01 });
}
const rook = { nodes: { body: { parts: rk.parts() }, spin: around(octa(poly(0.009), 0.085, 1.16, 0.13, { body: M.core, edge: M.accent }, 4).parts(), 1.16) } };

// ---- Mã: kỳ lân neon ----
const kn = stand(poly(0.011), 0.36);
const neck = (y, f, b, w) => [[w * 0.45, y, f], [w, y, f * 0.45 + b * 0.55 + 0.06], [w * 0.55, y, b], [-w * 0.55, y, b], [-w, y, f * 0.45 + b * 0.55 + 0.06], [-w * 0.45, y, f]].reverse();
kn.loft([neck(0.2, 0.21, -0.22, 0.2), neck(0.42, 0.2, -0.25, 0.165), neck(0.64, 0.115, -0.245, 0.125), neck(0.86, 0.07, -0.2, 0.105), neck(1.02, 0.09, -0.12, 0.09)]);
// Đầu: các vòng cắt vuông góc trục từ gáy tới mõm.
const headRing = (y, z, up, dn, w) => { const c = 0.82; const s = 0.57; const at = (x, v) => [x, y + v * c, z + v * s]; return [at(w * 0.5, up), at(w, up * 0.25), at(w * 0.62, -dn), at(-w * 0.62, -dn), at(-w, up * 0.25), at(-w * 0.5, up)]; };
kn.loft([headRing(1.045, -0.04, 0.105, 0.11, 0.085), headRing(0.985, 0.085, 0.13, 0.14, 0.108), headRing(0.895, 0.235, 0.088, 0.1, 0.08), headRing(0.82, 0.365, 0.066, 0.07, 0.064), headRing(0.795, 0.41, 0.045, 0.052, 0.052)]);
for (const s of [1, -1]) {
  const ear = [[s * 0.035, 1.12, -0.03], [s * 0.085, 1.1, -0.045], [s * 0.055, 1.1, -0.09]];
  spike(kn, s > 0 ? ear.reverse() : ear, [s * 0.075, 1.27, -0.07], { w: 0.008 });
  const e = [[s * 0.1, 1.035, 0.115], [s * 0.1, 1.005, 0.17], [s * 0.106, 0.99, 0.12]];
  kn.face(s > 0 ? e : e.reverse(), { body: M.core, edge: M.core });
  kn.face(s > 0 ? e.map((q) => [q[0] + 0.004, q[1], q[2]]).reverse() : e.map((q) => [q[0] - 0.004, q[1], q[2]]).reverse(), { body: M.core, edge: M.core });
}
for (let i = 0; i < 6; i++) {
  const t = i / 5; const y = 1.12 - t * 0.72; const z = -0.09 - Math.sin(t * 2.3 + 0.25) * 0.145; const L = 0.13 + 0.05 * Math.sin(t * PI);
  spike(kn, [[0.022, y, z + 0.02], [0, y + 0.055, z + 0.02], [-0.022, y, z + 0.02], [0, y - 0.075, z + 0.02]], [0, y - 0.035, z - L], { body: M.glass, edge: M.accent, w: 0.007 });
}
const horn = [0, 1, 2].map((i) => { const a = (i * 2 * PI) / 3; return [cos(a) * 0.036, 1.1 + sin(a) * 0.022, 0.085 + sin(a) * 0.032]; });
spike(kn, horn, [0, 1.38, 0.3], { body: M.core, edge: M.core });
const knight = { nodes: { body: { parts: kn.parts() } } };

// ---- Tượng ----
const bp = stand(poly(0.011), 0.35).loft([ring(N, 0.185, 0.2), ring(N, 0.1, 0.45), ring(N, 0.075, 0.74)]).loft([ring(N, 0.15, 0.76), ring(N, 0.15, 0.79)], { edge: M.accent, w: 0.008 });
const bh = poly(0.0115);
const lens = (y0, y1, dz) => { const q = (n, r, y) => ring(n, r, y); return [[0.03, 0], [0.12, 0.3], [0.13, 0.5], [0.075, 0.78], [0.012, 1]].map(([r, t]) => q(N, r, y0 + (y1 - y0) * t)).map((r) => r.map(([x, y, z]) => [x, y, z + dz])); };
// Đầu quả trám bị chém chéo thành hai nửa so le.
bh.loft(lens(0.84, 1.3, 0));
bh.loft(xform([ring(4, 0.2, -0.004), ring(4, 0.2, 0.004)], ([x, y, z]) => { const c = cos(0.75); const s = sin(0.75); return [x, 1.08 + y * c + z * s, z * c - y * s]; }), { body: M.accent, edge: M.accent });
const bishop = { nodes: { body: { parts: bp.parts() }, spin: around(bh.parts(), 1.07) } };

// ---- Hậu ----
const qb = stand(poly(0.012), 0.37).loft([ring(N, 0.2, 0.2), ring(N, 0.105, 0.5), ring(N, 0.085, 0.86), ring(N, 0.17, 1.03)]).loft([ring(N, 0.165, 0.89), ring(N, 0.165, 0.92)], { edge: M.accent, w: 0.008 });
const qs = poly(0.0095);
for (let i = 0; i < 6; i++) {
  const a = (i * 2 * PI) / 6; const P = (r, da, y) => [cos(a + da) * r, y, sin(a + da) * r];
  spike(qs, [P(0.2, 0.17, 1.09), P(0.155, 0, 1.09), P(0.2, -0.17, 1.09), P(0.235, 0, 1.09)].reverse(), P(0.27, 0, 1.34), {});
  spike(qs, [P(0.2, 0.17, 1.085), P(0.235, 0, 1.085), P(0.2, -0.17, 1.085), P(0.155, 0, 1.085)].reverse(), P(0.17, 0, 1.0), { edge: M.accent });
}
const queen = { nodes: { body: { parts: qb.parts() }, spin: around(octa(qs, 0.105, 1.22, 0.125, { body: M.core, edge: M.edge }, 6).parts(), 1.2) } };

// ---- Vua ----
const kb = stand(poly(0.012), 0.4).loft([ring(N, 0.215, 0.2), ring(N, 0.12, 0.5), ring(N, 0.1, 0.92), ring(N, 0.19, 1.08), ring(N, 0.15, 1.18)]).loft([ring(N, 0.18, 0.95), ring(N, 0.18, 0.98)], { edge: M.accent, w: 0.008 });
for (const y of [0.56, 0.66, 0.76]) kb.loft([ring(N, 0.128, y), ring(N, 0.126, y + 0.02)], { body: M.accent, edge: M.accent, w: 0.004 });
const ks = poly(0.011);
const T = 0.036;
const slab = (pts) => { const f = pts.map(([x, y]) => [x, y, T]); const b = pts.map(([x, y]) => [x, y, -T]); ks.face(f, {}); ks.face([...b].reverse(), {}); for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; ks.face([f[i], b[i], b[j], f[j]], {}); } };
// Thập tự vát cạnh gồm năm mảnh kính.
const cy = 1.42;
slab([[0, 0.05], [-0.05, 0], [0, -0.05], [0.05, 0]].map(([x, y]) => [x, cy + y]));
for (let q = 0; q < 4; q++) { const c = cos((q * PI) / 2); const s = sin((q * PI) / 2); const L = q === 3 ? 0.21 : 0.17; slab([[0.012, 0.062], [0.05, 0.1], [0.05, L], [-0.05, L], [-0.05, 0.1], [-0.012, 0.062]].map(([x, y]) => [x * c - y * s, cy + x * s + y * c])); }
const king = { nodes: { body: { parts: kb.parts() }, spin: around(ks.parts(), cy) } };

export const models = { pawn, rook, knight, bishop, queen, king };
