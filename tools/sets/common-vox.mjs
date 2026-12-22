// Dựng mô hình khối vuông: đặt khối theo tọa độ nguyên rồi gộp mặt cùng vật liệu.
export const U = 1 / 22;

export class Vox {
  constructor() { this.c = new Map(); }
  static key(x, y, z) { return (x + 64) + (y + 16) * 128 + (z + 64) * 16384; }
  get(x, y, z) { return this.c.get(Vox.key(x, y, z)); }
  set(x, y, z, m) { const k = Vox.key(x, y, z); if (m === null) this.c.delete(k); else this.c.set(k, m); return this; }
  // Khối hộp từ góc (x, y, z), kích thước (w, h, d). m có thể là hàm (x, y, z) => vật liệu.
  b(x, y, z, w, h, d, m) {
    for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, z + k, typeof m === 'function' ? m(x + i, y + j, z + k) : m);
    return this;
  }
  // Như trên nhưng đối xứng trái - phải.
  s(x, y, z, w, h, d, m) { return this.b(x, y, z, w, h, d, m).b(-x - w, y, z, w, h, d, m); }
  // Tấm vuông vát góc.
  slab(r, y, h, m, cut = 1) {
    for (let k = -r; k < r; k++) for (let i = -r; i < r; i++) {
      const a = Math.min(i + r, r - 1 - i);
      const b = Math.min(k + r, r - 1 - k);
      if (a + b >= cut) for (let j = 0; j < h; j++) this.set(i, y + j, k, typeof m === 'function' ? m(i, y + j, k) : m);
    }
    return this;
  }
  cells() { return [...this.c].map(([k, m]) => [(k % 128) - 64, (Math.floor(k / 128) % 128) - 16, Math.floor(k / 16384) - 64, m]); }
}

// Trường khoảng cách thô của các khối, dùng để nướng bóng tiếp xúc.
function field(cells) {
  const set = new Set(cells.map(([x, y, z]) => Vox.key(x, y, z)));
  const lo = [0, 1, 2].map((a) => Math.min(...cells.map((c) => c[a])) - 9);
  const n = [0, 1, 2].map((a) => Math.max(...cells.map((c) => c[a])) + 10 - lo[a]);
  const g = new Float32Array(n[0] * n[1] * n[2]).fill(9);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) if (set.has(Vox.key(i + lo[0], j + lo[1], k + lo[2]))) g[at(i, j, k)] = 0;
  // Lan truyền khoảng cách theo hai lượt.
  const near = [];
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j || k) near.push([i, j, k, Math.hypot(i, j, k)]);
  for (let pass = 0; pass < 9; pass++) for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    let v = g[at(i, j, k)];
    if (v) { for (const [a, b, c, w] of near) v = Math.min(v, g[at(i + a, j + b, k + c)] + w); g[at(i, j, k)] = v; }
  }
  return (x, y, z) => {
    const i = Math.floor(x / U) - lo[0];
    const j = Math.floor(y / U) - lo[1];
    const k = Math.floor(z / U) - lo[2];
    if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) return 0.3;
    const v = g[at(i, j, k)];
    return v === 0 ? 0 : Math.max((v - 0.62) * U, 0.006);
  };
}

const AXES = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
// Trả về danh sách phần (mỗi vật liệu một phần) cho buildModel.
export function voxParts(v, { tile = 3 } = {}) {
  const cells = v.cells();
  const byMat = new Map();
  for (const [a, b, c] of AXES) for (const dir of [1, -1]) {
    const slices = new Map();
    for (const cell of cells) {
      const q = [cell[0], cell[1], cell[2]];
      q[a] += dir;
      if (v.get(...q) !== undefined || (a === 1 && dir < 0 && cell[1] === 0)) continue;
      const s = cell[a];
      if (!slices.has(s)) slices.set(s, new Map());
      slices.get(s).set(cell[b] * 1000 + cell[c], [cell[b], cell[c], cell[3]]);
    }
    for (const [s, mask] of slices) {
      for (const key of [...mask.keys()].sort((x, y) => x - y)) {
        const start = mask.get(key);
        if (!start) continue;
        const [i, j, m] = start;
        let w = 1;
        while (w < tile && mask.get((i + w) * 1000 + j)?.[2] === m) w++;
        let h = 1;
        grow: while (h < tile) { for (let t = 0; t < w; t++) if (mask.get((i + t) * 1000 + j + h)?.[2] !== m) break grow; h++; }
        for (let t = 0; t < w; t++) for (let r = 0; r < h; r++) mask.delete((i + t) * 1000 + j + r);
        if (!byMat.has(m)) byMat.set(m, { positions: [], normals: [], indices: [] });
        const o = byMat.get(m);
        const base = o.positions.length / 3;
        for (const [di, dj] of [[0, 0], [w, 0], [w, h], [0, h]]) {
          const p = [0, 0, 0];
          p[a] = s + (dir > 0 ? 1 : 0); p[b] = i + di; p[c] = j + dj;
          o.positions.push(p[0] * U, p[1] * U, p[2] * U);
          const nn = [0, 0, 0];
          nn[a] = dir;
          o.normals.push(...nn);
        }
        if (dir > 0) o.indices.push(base, base + 1, base + 2, base, base + 2, base + 3); else o.indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
      }
    }
  }
  const occ = field(cells);
  return [...byMat].map(([mat, o], i) => ({ mat, flat: true, ...(i ? {} : { occ }), geo: { positions: new Float32Array(o.positions), normals: new Float32Array(o.normals), indices: new Uint32Array(o.indices) } }));
}
export const pivot = (x, y, z) => [x * U, y * U, z * U];
