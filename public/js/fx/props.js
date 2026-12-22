// Đạo cụ cho các pha kết liễu, dựng từ hình khối cơ bản. Mỗi món: build(b) + bảng màu + kiểu tô.
// Quy ước: vũ khí có lưỡi hướng +y, gốc tọa độ ở chuôi (hoặc tâm vật nếu là vật ném).
import { TAYDUKY } from './props-tayduky.js';

const { PI, sin, cos } = Math;
const TAU = PI * 2;
const px = (c, c2, o = {}) => ({ c, c2, r: 0.85, pat: 'pixel', ps: 1.375, pb: 0.7, ...o });

// Lưỡi kiếm hai mặt vát: mặt cắt hình thoi, thon dần về mũi.
function blade(THREE, w, t, h, tip = 0.22, fuller = 0) {
  const rows = [[0, 1], [h - tip, 0.86], [h - tip * 0.35, 0.5], [h, 0.001]];
  const pos = [];
  const ring = ([y, k]) => [[w * k, y, 0], [0, y, t * (k > 0.01 ? Math.max(k, 0.5) : 0) - fuller * k], [-w * k, y, 0], [0, y, -t * (k > 0.01 ? Math.max(k, 0.5) : 0) + fuller * k]];
  for (let i = 0; i < rows.length - 1; i++) { const a = ring(rows[i]); const b = ring(rows[i + 1]); for (let j = 0; j < 4; j++) { const n = (j + 1) % 4; pos.push(...a[j], ...a[n], ...b[n], ...a[j], ...b[n], ...b[j]); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  // Đảm bảo pháp tuyến hướng ra ngoài.
  g.computeVertexNormals();
  const n = g.attributes.normal; const p = g.attributes.position;
  let out = 0; for (let i = 0; i < p.count; i++) out += n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i);
  if (out < 0) { const a = p.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const q = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = q; } g.computeVertexNormals(); }
  return g;
}

// Ghép mô hình khối vuông từ các lớp ký tự: rows[y][x], mỗi ký tự là một màu.
function voxels(b, rows, size, map, { depth = 1, z = 0 } = {}) {
  const h = rows.length; const w = Math.max(...rows.map((r) => r.length));
  rows.forEach((r, j) => { [...r].forEach((ch, i) => { if (ch === ' ' || ch === '.') return; b.box(size, size, size * depth, map[ch], { p: [(i - (w - 1) / 2) * size, (h - 1 - j) * size + size / 2, z] }); }); });
}

export const PROPS = {
  ...TAYDUKY,
  // ---- Cổ điển ----
  kiemvang: {
    palette: [{ c: '#ffd46e', r: 0.18, m: 1 }, { c: '#fff4cf', r: 0.1, m: 1, e: 0.25 }, { c: '#7a1f1f', r: 0.35, coat: 1 }], rim: '#fff0c0', rimPower: 0.8,
    build(b, T) { b.add(blade(T, 0.055, 0.018, 1.15, 0.3), 1, { p: [0, 0.1, 0] }); b.box(0.34, 0.045, 0.05, 0, { p: [0, 0.09, 0] }, 0.018); b.ball(0.034, 0, { p: [0.17, 0.09, 0] }); b.ball(0.034, 0, { p: [-0.17, 0.09, 0] }); b.cyl(0.022, 0.026, 0.2, 2, { p: [0, -0.02, 0] }, 12); b.ball(0.04, 0, { p: [0, -0.14, 0] }); },
  },
  vuongmien: {
    palette: [{ c: '#ffcf5a', r: 0.18, m: 1 }, { c: '#ff3b3b', r: 0.1, coat: 1, e: 0.35 }, { c: '#fff1c8', r: 0.15, m: 1 }], rim: '#fff0c0', rimPower: 1,
    build(b) { b.cyl(0.3, 0.28, 0.12, 0, {}, 40, true); b.ring(0.3, 0.022, 2, { p: [0, 0.06, 0], r: [PI / 2, 0, 0] }); b.ring(0.28, 0.022, 2, { p: [0, -0.06, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; b.within({ r: [0, a, 0] }, () => { b.shape([[-0.075, 0], [0.075, 0], [0, 0.22]], 0.02, 0, { p: [0, 0.05, 0.29], r: [0.08, 0, 0] }, 0.005); b.ball(0.03, i % 2 ? 1 : 2, { p: [0, 0.29, 0.315] }, 12); b.ball(0.026, 1, { p: [0, 0, 0.3] }, 10); }); } },
  },
  // ---- Cổ trang ----
  kiemta: {
    palette: [{ c: '#dfeaf5', r: 0.12, m: 1 }, { c: '#e6b450', r: 0.24, m: 1 }, { c: '#16243f', r: 0.3, coat: 1 }, { c: '#c8232c', r: 0.7 }], rim: '#bfe4ff', rimPower: 1.1,
    build(b, T) { b.add(blade(T, 0.036, 0.012, 1.0, 0.2), 0, { p: [0, 0.08, 0] }); b.lathe([[0, 0.04], [0.05, 0.05], [0.075, 0.075], [0.03, 0.1], [0, 0.1]], 1, { s: [1.5, 1, 0.7] }, 20); b.cyl(0.02, 0.022, 0.2, 2, { p: [0, -0.05, 0] }, 10); b.ball(0.034, 1, { p: [0, -0.16, 0] }, 14); b.tube([[0, -0.17, 0], [0.01, -0.24, 0.015], [-0.01, -0.33, 0], [0.012, -0.42, 0.012]], 0.009, 3, {}, 14); b.cyl(0.006, 0.022, 0.12, 3, { p: [0.012, -0.48, 0.012] }, 10); },
  },
  trongdong: {
    palette: [{ c: '#c08a3e', c2: '#4f7f63', r: 0.34, m: 0.9, pat: 'stone', ps: 0.5 }, { c: '#e6b45a', r: 0.28, m: 1 }, { c: '#7c5a2a', r: 0.5, m: 0.8 }], rim: '#ffd9a0', rimPower: 0.5,
    build(b) {
      b.lathe([[0, 0.9], [0.66, 0.9], [0.7, 0.885], [0.71, 0.84], [0.66, 0.8], [0.68, 0.72], [0.66, 0.6], [0.52, 0.5], [0.47, 0.42], [0.47, 0.24], [0.54, 0.1], [0.64, 0.02], [0.65, 0], [0.6, 0], [0.5, 0.05], [0, 0.05]], 0, {}, 64);
      // Mặt trống: ngôi sao nhiều cánh và các vành hoa văn.
      const star = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; const r = i % 2 ? 0.07 : 0.19; star.push([cos(a) * r, sin(a) * r]); }
      b.shape(star, 0.012, 1, { p: [0, 0.9, 0], r: [-PI / 2, 0, 0] }, 0.004);
      for (const [r, t] of [[0.24, 0.007], [0.27, 0.004], [0.36, 0.005], [0.46, 0.008], [0.5, 0.004], [0.58, 0.006], [0.63, 0.004]]) b.ring(r, t, 1, { p: [0, 0.902, 0], r: [PI / 2, 0, 0] }, 72);
      for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; b.ball(0.012, 1, { p: [cos(a) * 0.32, 0.903, sin(a) * 0.32] }, 8); b.box(0.018, 0.008, 0.045, 1, { p: [cos(a) * 0.54, 0.903, sin(a) * 0.54], r: [0, -a + 0.5, 0] }); }
      // Chim Lạc bay ngược chiều kim đồng hồ.
      for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; b.within({ r: [0, -a, 0] }, () => b.shape([[-0.07, -0.004], [-0.025, 0.008], [-0.03, 0.04], [0.005, 0.012], [0.03, 0.014], [0.08, 0.004], [0.03, -0.006], [0, -0.012], [-0.035, -0.035], [-0.028, -0.012]], 0.008, 1, { p: [0.41, 0.902, 0], r: [-PI / 2, 0, PI / 2] })); }
      for (const [y, r] of [[0.68, 0.685], [0.62, 0.672], [0.4, 0.476], [0.28, 0.474], [0.08, 0.565]]) b.ring(r, 0.007, 1, { p: [0, y, 0], r: [PI / 2, 0, 0] }, 64);
      for (const a of [0.4, 1.0, 0.4 + PI, 1.0 + PI]) b.ring(0.07, 0.017, 2, { p: [cos(a) * 0.6, 0.52, sin(a) * 0.6], r: [0, -a, 0] }, 20);
    },
  },
  giao: {
    palette: [{ c: '#dfe5ec', r: 0.16, m: 1 }, { c: '#6a3a20', r: 0.45, coat: 0.5 }, { c: '#e6b450', r: 0.25, m: 1 }, { c: '#c8232c', r: 0.7 }], rim: '#ffffff', rimPower: 0.6,
    build(b, T) { b.cyl(0.016, 0.018, 1.2, 1, { p: [0, 0.6, 0] }, 10); b.add(blade(T, 0.05, 0.018, 0.34, 0.24), 0, { p: [0, 1.2, 0] }); b.ball(0.03, 2, { p: [0, 1.2, 0] }, 12); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.cyl(0.004, 0.016, 0.16, 3, { p: [cos(a) * 0.03, 1.09, sin(a) * 0.03], r: [sin(a) * 0.35, 0, -cos(a) * 0.35] }, 6); } },
  },
  coc: {
    palette: [{ c: '#8b7a66', c2: '#5a4c3e', r: 0.85, pat: 'stone', ps: 0.8 }, { c: '#a89680', c2: '#6f5f4e', r: 0.8, pat: 'stone', ps: 0.8 }], rimPower: 0.2,
    build(b, T) { const cone = (r, h, n, t, m) => { const g = new T.ConeGeometry(r, h, n, 3); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.sin(p.getX(i) * 91 + p.getY(i) * 47 + p.getZ(i) * 63) * 0.05; p.setXYZ(i, p.getX(i) * (1 + k * 2), p.getY(i), p.getZ(i) * (1 - k * 2)); } const f = g.toNonIndexed(); f.computeVertexNormals(); b.add(f, m, t); }; cone(0.2, 0.9, 6, { p: [0, 0.4, 0] }, 0); cone(0.13, 0.6, 5, { p: [0.17, 0.24, 0.05], r: [0.1, 0.4, -0.35] }, 1); cone(0.12, 0.5, 5, { p: [-0.16, 0.2, -0.03], r: [-0.1, 1, 0.4] }, 0); cone(0.1, 0.4, 5, { p: [0.02, 0.15, 0.18], r: [0.45, 0, 0] }, 1); },
  },
  // ---- Truyện tranh ----
  phitieu: {
    style: 'toon', outline: 0.012, palette: [{ c: '#cfd8ea', r: 0.25 }, { c: '#8fa0bd', r: 0.3 }], rimPower: 0.2,
    build(b) { const pts = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const r = i % 2 ? 0.055 : 0.17; pts.push([cos(a) * r, sin(a) * r]); } b.shape(pts, 0.018, 0, { p: [0, 0, -0.009] }, 0.006); b.ring(0.03, 0.012, 1, { p: [0, 0, 0] }, 16); },
  },
  tenlua: {
    style: 'toon', outline: 0.014, palette: [{ c: '#ff3b5c', r: 0.4 }, { c: '#f7f7ff', r: 0.4 }, { c: '#ffcf1f', r: 0.4 }, { c: '#39405c', r: 0.5 }], rimPower: 0.2,
    build(b) { b.cyl(0.075, 0.075, 0.26, 1, {}, 18); b.lathe([[0.075, 0.13], [0.072, 0.17], [0.05, 0.235], [0, 0.29]], 0, {}, 18); b.ring(0.076, 0.012, 2, { p: [0, 0.11, 0], r: [PI / 2, 0, 0] }, 20); b.cyl(0.05, 0.07, 0.06, 3, { p: [0, -0.15, 0] }, 14); for (let i = 0; i < 4; i++) b.within({ r: [0, (i * PI) / 2, 0] }, () => b.shape([[0.06, 0.02], [0.17, -0.12], [0.17, -0.18], [0.06, -0.11]], 0.018, 0, { p: [0, 0, -0.009] }, 0.004)); b.ball(0.03, 3, { p: [0, 0.04, 0.066], s: [1, 1, 0.5] }, 12); },
  },
  de: {
    style: 'toon', outline: 0.022, palette: [{ c: '#525a73', r: 0.35 }, { c: '#3b4157', r: 0.5 }, { c: '#8a94b3', r: 0.3 }], rimPower: 0.3,
    build(b) {
      b.box(1.0, 0.13, 0.66, 1, { p: [0, 0.065, 0] }, 0.04);
      const side = [[-0.34, 0.12], [0.34, 0.12], [0.2, 0.24], [0.17, 0.4], [0.24, 0.5], [0.44, 0.54], [0.44, 0.78], [-0.4, 0.78], [-0.44, 0.7], [-0.84, 0.72], [-0.6, 0.56], [-0.26, 0.5], [-0.17, 0.4], [-0.2, 0.24]];
      b.shape(side, 0.44, 0, { p: [0, 0, -0.22] }, 0.03); b.box(0.86, 0.06, 0.52, 2, { p: [0.02, 0.8, 0] }, 0.02);
    },
  },
  buahoat: {
    style: 'toon', outline: 0.024, palette: [{ c: '#ff4d6d', r: 0.4 }, { c: '#ffcf1f', r: 0.4 }, { c: '#c98a4b', r: 0.6 }, { c: '#ffffff', r: 0.5 }], rimPower: 0.25,
    build(b) { b.cyl(0.05, 0.06, 1.7, 2, { p: [0, 0.75, 0] }, 14); b.ball(0.085, 1, { p: [0, -0.13, 0] }, 16); b.within({ p: [0, 1.75, 0], r: [PI / 2, 0, 0] }, () => { b.lathe([[0, -0.62], [0.34, -0.62], [0.42, -0.57], [0.43, -0.4], [0.38, -0.3], [0.37, 0.3], [0.43, 0.4], [0.42, 0.57], [0.34, 0.62], [0, 0.62]], 0, {}, 36); for (const y of [-0.36, 0.36]) b.ring(0.415, 0.045, 1, { p: [0, y, 0], r: [PI / 2, 0, 0] }, 36); for (const s of [-1, 1]) { const st = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + PI / 2; const r = i % 2 ? 0.1 : 0.24; st.push([cos(a) * r, sin(a) * r]); } b.shape(st, 0.02, 3, { p: [0, s * 0.615 + (s < 0 ? 0 : 0), 0], r: [s < 0 ? PI / 2 : -PI / 2, 0, 0] }); } }); },
  },
  // ---- Siêu anh hùng ----
  vetinh: {
    palette: [{ c: '#dfe6f0', r: 0.3, m: 0.6 }, { c: '#123a78', c2: '#46d9ff', r: 0.25, m: 0.6, pat: 'tech', ps: 0.7 }, { c: '#e9bf57', r: 0.25, m: 1 }, { c: '#9ff0ff', r: 0.2, e: 3 }], rim: '#9fe6ff', rimPower: 0.8,
    build(b) { b.cyl(0.2, 0.26, 0.4, 0, {}, 12); b.cyl(0.13, 0.2, 0.14, 2, { p: [0, -0.26, 0] }, 24); b.cyl(0.1, 0.1, 0.02, 3, { p: [0, -0.335, 0] }, 24); for (const s of [-1, 1]) { b.box(0.16, 0.03, 0.03, 2, { p: [s * 0.32, 0, 0] }); b.box(0.62, 0.02, 0.34, 1, { p: [s * 0.7, 0, 0], r: [0.25, 0, 0] }); } b.lathe([[0, 0.24], [0.1, 0.26], [0.17, 0.33], [0.165, 0.335], [0.09, 0.275], [0, 0.262]], 0, {}, 24); b.cyl(0.008, 0.008, 0.18, 2, { p: [0, 0.34, 0] }, 6); },
  },
  // ---- Thế giới khối ----
  tnt: {
    palette: [px('#d8402f', '#b8301f'), px('#f7f3ea', '#ddd5c4'), px('#2a2320', '#191412'), px('#e8c37a', '#cba057')], rimPower: 0.1,
    build(b) {
      b.box(0.62, 0.62, 0.62, 0, { p: [0, 0.31, 0] }); b.box(0.636, 0.2, 0.636, 1, { p: [0, 0.31, 0] });
      const T1 = ['XXX', '.X.', '.X.', '.X.', '.X.']; const N1 = ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X']; const u = 0.032;
      for (let f = 0; f < 4; f++) b.within({ r: [0, (f * PI) / 2, 0] }, () => { let x = -0.17; for (const g of [T1, N1, T1]) { g.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'X') b.box(u, u, 0.012, 2, { p: [x + i * u, 0.31 + (2 - j) * u, 0.322] }); })); x += (g[0].length + 1) * u; } });
      b.box(0.05, 0.12, 0.05, 3, { p: [0, 0.68, 0] });
    },
  },
  xu: {
    palette: [px('#ffd84a', '#ffb52a', { r: 0.35, m: 0.6, e: 0.12 }), px('#e89a1a', '#c97c10', { r: 0.4, m: 0.6 })], rim: '#fff6c8', rimPower: 0.6,
    build(b) { voxels(b, ['..XXX..', '.XXOXX.', 'XXXOXXX', 'XXXOXXX', 'XXXOXXX', '.XXOXX.', '..XXX..'], 0.045, { X: 0, O: 1 }, { depth: 1.6 }); },
  },
  binhthuoc: {
    palette: [px('#ff5ad0', '#d83cff', { r: 0.12, e: 0.8 }), px('#d9f2ff', '#a9d8f2', { r: 0.1 }), px('#b07a42', '#8a5a2c')], rim: '#ffd0ff', rimPower: 0.8,
    build(b) { voxels(b, ['..CC..', '..GG..', '..GG..', '.GPPG.', 'GPPPPG', 'GPPPPG', '.GPPG.'], 0.05, { C: 2, G: 1, P: 0 }, { depth: 1 }); voxels(b, ['..GG..', '.GPPG.', 'GPPPPG', 'GPPPPG', '.GGGG.'], 0.05, { G: 1, P: 0 }, { depth: 1, z: 0.05 }); voxels(b, ['..GG..', '.GPPG.', 'GPPPPG', 'GPPPPG', '.GGGG.'], 0.05, { G: 1, P: 0 }, { depth: 1, z: -0.05 }); },
  },
  ga: {
    palette: [px('#fbf7ee', '#e6decd'), px('#ffb52a', '#e8921a'), px('#e23a3a', '#c02828'), px('#1c1720', '#120e16')], rimPower: 0.15,
    build(b) {
      const u = 0.055; const at = (x, y, z, w, h, d, m) => b.box(w * u, h * u, d * u, m, { p: [x * u, y * u, z * u] });
      at(0, 4.5, 0, 4, 4, 6, 0); at(0, 8, 2.6, 3, 5, 3, 0); at(0, 8.6, 4.7, 2, 1, 1.4, 1); at(0, 7.3, 4.3, 1, 1.4, 1, 2); at(0, 11, 2.6, 1, 1, 2.4, 2); at(0, 6, -3.6, 2, 3, 1.4, 0);
      for (const s of [-1, 1]) { at(s * 1.55, 9, 3.4, 0.3, 1, 1, 3); at(s * 2.4, 4.8, -0.2, 0.9, 3, 4.4, 0); at(s * 1, 1.4, 0, 0.8, 2.6, 0.8, 1); at(s * 1, 0.25, 0.6, 1.6, 0.5, 2, 1); }
    },
  },
  kiemkhoi: {
    palette: [px('#7ff0ff', '#4fc8e8', { r: 0.2, m: 0.4, e: 0.45 }), px('#e8fdff', '#bff4ff', { r: 0.2, m: 0.3, e: 0.6 }), px('#ffce3a', '#dd9f1c', { r: 0.35, m: 0.6 }), px('#7a4a24', '#5f3818'), px('#2f8fa8', '#23708a')], rim: '#d8fbff', rimPower: 0.7,
    build(b) { voxels(b, ['...X...', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..XWX..', '..DWD..', 'GGGGGGG', 'G.GBG.G', '...B...', '...B...', '...B...', '..GGG..'], 0.1, { X: 0, W: 1, G: 2, B: 3, D: 4 }, { depth: 1.5 }); },
  },
  khoida: {
    palette: [px('#8d8d92', '#6f6f75'), px('#a7a7ad', '#8d8d92')], rimPower: 0.05,
    build(b) { b.box(0.5, 0.5, 0.5, 0, {}); },
  },
  // ---- Neon ----
  khung: {
    style: 'holo', palette: [{ c: '#ffffff', r: 0.3, e: 3 }], rimPower: 0,
    build(b) { const t = 0.016; for (const a of [-0.5, 0.5]) for (const c of [-0.5, 0.5]) { b.box(1 + t, t, t, 0, { p: [0, a, c] }); b.box(t, 1 + t, t, 0, { p: [a, 0, c] }); b.box(t, t, 1 + t, 0, { p: [a, c, 0] }); } for (const a of [-0.5, 0.5]) for (const c of [-0.5, 0.5]) for (const d of [-0.5, 0.5]) b.box(0.05, 0.05, 0.05, 0, { p: [a, c, d] }); },
  },
  manh: {
    style: 'holo', palette: [{ c: '#ffffff', r: 0.2, e: 2.4 }, { c: '#0a1c26', c2: '#ffffff', r: 0.1, m: 0.7, g: 1 }], rimPower: 0.2,
    build(b, T) { b.add(new T.OctahedronGeometry(0.1), 0, { s: [0.55, 1.9, 0.55] }); b.add(new T.OctahedronGeometry(0.13), 1, { p: [0, -0.03, 0], s: [0.7, 0.9, 0.7] }); },
  },
};
