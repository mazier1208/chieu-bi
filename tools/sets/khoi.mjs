// Bộ Thế giới khối: Vương quốc Thạch Anh đấu Vương quốc Hắc Diện. Mọi thứ dựng từ khối vuông.
import { Vox, voxParts, pivot } from './common-vox.mjs';

export const materials = { skin: 0, cloth: 1, cloth2: 2, gold: 3, dark: 4, white: 5, steel: 6, gem: 7, stone: 8, turf: 9, hair: 10, armor: 11, wood: 12, stone2: 13, blush: 14, coat: 15 };
const M = materials;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

const stone = (x, y, z) => (hash(x, y, z) > 0.62 ? M.stone2 : M.stone);
// Đế: hai lớp đá và một lớp cỏ (hoặc đất cháy) lởm chởm.
const base = (v, r) => {
  v.slab(r, 0, 1, stone, 2).slab(r, 1, 1, M.gold, 2).slab(r - 1, 1, 2, M.turf, 2);
  for (let i = -r + 2; i < r - 2; i++) for (const [x, z] of [[i, r - 1], [i, -r], [r - 1, i], [-r, i]]) if (hash(x, 3, z) > 0.55) v.set(x, 1, z, M.turf);
  return v;
};
const face = (v, y, { brow = M.hair, z = 3, eye = M.dark, blush = true, mouth = 'smile' } = {}) => {
  v.s(1, y + 3, z, 2, 2, 1, M.white).s(1, y + 3, z, 1, 2, 1, eye).s(1, y + 5, z, 3, 1, 1, brow);
  if (blush) v.s(3, y + 2, z, 1, 1, 1, M.blush);
  if (mouth === 'smile') v.b(-1, y + 1, z, 2, 1, 1, M.dark);
  return v;
};

// ---- Tốt: thợ mỏ gan dạ ----
const pawnBody = base(new Vox(), 7);
pawnBody.s(0, 3, -2, 3, 1, 5, M.dark).s(0, 4, -2, 3, 2, 4, M.cloth2);
pawnBody.b(-4, 6, -2, 8, 5, 4, M.cloth).b(-4, 6, -2, 8, 1, 4, M.wood).b(-1, 6, 2, 2, 1, 1, M.gold).s(1, 7, 2, 1, 4, 1, M.wood);
pawnBody.b(-4, 11, -4, 8, 7, 8, M.skin);
face(pawnBody, 10.5 | 0);
pawnBody.b(-5, 16, -5, 10, 1, 10, M.armor).b(-4, 17, -4, 8, 2, 8, M.armor).b(-3, 19, -3, 6, 1, 6, M.armor).b(-1, 17, 4, 2, 2, 1, M.gold).b(-1, 17, 5, 2, 2, 1, M.gem).b(-1, 20, -3, 2, 1, 6, M.gold);
pawnBody.b(-7, 7, -2, 3, 4, 4, M.cloth).b(-7, 5, -2, 3, 2, 4, M.skin);
const pawnArm = new Vox().b(4, 8, -2, 3, 3, 6, M.cloth).b(4, 8, 4, 3, 3, 2, M.skin);
pawnArm.b(5, 4, 4, 1, 14, 1, M.wood).b(5, 17, 1, 1, 1, 7, M.steel).b(5, 16, -1, 1, 1, 3, M.steel).b(5, 16, 7, 1, 1, 3, M.steel).b(5, 15, -2, 1, 1, 1, M.steel).b(5, 15, 10, 1, 1, 1, M.steel).b(5, 18, 3, 1, 1, 3, M.steel);

// ---- Xe: lâu đài nhỏ ----
const rook = base(new Vox(), 8);
const wall = (x, y, z) => { const row = Math.floor(y / 2); const col = Math.floor((x + z + 40 + (row % 2) * 2) / 4); return hash(col, row, x > 0 === z > 0 ? 1 : 2) > 0.6 ? M.stone2 : M.stone; };
rook.b(-6, 3, -6, 12, 2, 12, M.stone2).b(-5, 5, -5, 10, 13, 10, wall).s(4, 5, 4, 2, 13, 2, M.stone2).s(4, 5, -6, 2, 13, 2, M.stone2);
rook.b(-2, 5, 5, 4, 5, 1, M.wood).b(-1, 10, 5, 2, 1, 1, M.wood).b(-3, 5, 5, 1, 6, 1, M.stone2).b(2, 5, 5, 1, 6, 1, M.stone2).b(-2, 11, 5, 4, 1, 1, M.stone2).b(1, 7, 6, 1, 1, 1, M.gold);
rook.b(-1, 13, 4, 2, 3, 1, M.gem).b(-1, 13, -5, 2, 3, 1, M.gem).s(4, 9, -1, 1, 4, 2, M.gem);
for (const [x, y, z] of [[-5, 7, -3], [-5, 8, -3], [-5, 7, -4], [4, 14, 2], [4, 15, 2], [4, 14, 3], [-3, 6, -5], [-2, 6, -5], [-3, 7, -5]]) rook.set(x, y, z, M.gem);
rook.b(-6, 18, -6, 12, 1, 12, M.gold).b(-7, 19, -7, 14, 2, 14, stone);
for (const a of [-7, -3, 1, 5]) for (const b of [-7, 5]) rook.b(a, 21, b, 2, 3, 2, M.stone).b(b, 21, a, 2, 3, 2, M.stone);
rook.b(-5, 20, -5, 10, 1, 10, M.wood).b(-1, 21, -1, 2, 1, 2, M.gold).b(0, 21, 0, 1, 12, 1, M.wood).b(1, 28, 0, 6, 4, 1, M.cloth).b(3, 29, 0, 2, 2, 1, M.gold).b(7, 28, 0, 1, 1, 1, M.cloth).b(7, 31, 0, 1, 1, 1, M.cloth).set(0, 33, 0, M.gold);
rook.s(3, 13, 5, 1, 2, 1, M.wood).s(3, 15, 5, 1, 1, 1, M.gem);

// ---- Mã: chiến mã khối ----
const knight = base(new Vox(), 8);
knight.b(-5, 3, -6, 10, 6, 11, M.cloth2).b(-5, 3, -6, 10, 1, 11, M.gold).b(-5, 8, -6, 10, 1, 11, M.gold);
for (let i = -5; i < 5; i += 2) knight.set(i, 6, 4, M.gold).set(i, 5, 4, M.gold);
knight.b(-1, 5, 5, 2, 2, 1, M.gem).b(-2, 4, 5, 4, 4, 1, (x, y) => (x === -2 || x === 1 || y === 4 || y === 7 ? M.gold : M.gem));
knight.b(-4, 9, -6, 8, 3, 9, M.coat).b(-4, 12, -6, 8, 3, 8, M.coat).b(-3, 15, -6, 6, 3, 8, M.coat).b(-3, 18, -5, 6, 3, 7, M.coat);
knight.b(-3, 18, -4, 6, 6, 9, M.coat).b(-3, 17, 3, 6, 6, 4, M.coat).b(-3, 16, 6, 6, 5, 4, M.stone2).b(-3, 16, 6, 6, 1, 4, M.coat);
knight.s(1, 19, 9, 1, 1, 1, M.dark).b(-3, 17, 7, 6, 1, 3, M.blush);
knight.s(2, 21, 2, 1, 2, 2, M.dark).s(2, 22, 3, 1, 1, 1, M.white).s(2, 23, 1, 1, 1, 4, M.hair);
knight.s(1, 24, -3, 2, 2, 2, M.coat).s(1, 26, -3, 1, 1, 2, M.coat).s(1, 24, -1, 1, 2, 1, M.blush);
for (let y = 9; y < 25; y++) knight.b(-1, y, y < 15 ? -8 : -7, 2, 1, 2 + (y % 2), M.hair);
knight.b(-1, 24, -5, 2, 2, 5, M.hair).b(-1, 23, 0, 2, 1, 4, M.hair).b(-1, 24, 0, 2, 1, 2, M.hair);
knight.b(-4, 19, 5, 8, 1, 1, M.gold).b(-4, 16, 5, 1, 7, 1, M.gold).b(3, 16, 5, 1, 7, 1, M.gold).b(-4, 22, 5, 8, 1, 1, M.gold).s(3, 19, -3, 1, 1, 8, M.gold).b(-1, 22, 4, 2, 1, 4, M.gold).b(-1, 23, 4, 2, 2, 1, M.gem);
knight.b(-5, 13, -4, 10, 1, 7, M.gold).s(4, 12, -1, 1, 1, 1, M.gem);

// ---- Tượng: thầy pháp ----
const bishopBody = base(new Vox(), 7);
bishopBody.b(-5, 3, -4, 10, 4, 8, M.cloth).b(-5, 3, -4, 10, 1, 8, M.gold).b(-4, 7, -3, 8, 6, 6, M.cloth).b(-1, 4, 3, 2, 3, 1, M.white).b(-1, 7, 2, 2, 6, 1, M.white).b(-4, 8, -3, 8, 1, 6, M.gold).b(-1, 8, 3, 2, 1, 1, M.gem);
bishopBody.b(-4, 13, -4, 8, 7, 8, M.skin);
face(bishopBody, 13, { brow: M.white, mouth: '' });
bishopBody.b(-3, 14, 4, 6, 1, 1, M.white).b(-3, 9, 3, 6, 5, 2, M.white).b(-2, 7, 3, 4, 2, 2, M.white).b(-1, 6, 3, 2, 1, 1, M.white).b(-1, 15, 4, 2, 1, 1, M.blush).s(4, 12, -1, 1, 5, 3, M.white);
bishopBody.b(-6, 19, -6, 12, 1, 12, M.cloth2).b(-4, 20, -4, 8, 2, 8, M.gold).b(-4, 21, -4, 8, 2, 8, M.cloth2).b(-3, 23, -4, 6, 3, 6, M.cloth2).b(-2, 26, -5, 4, 3, 4, M.cloth2).b(-1, 29, -6, 2, 2, 2, M.cloth2).b(-1, 30, -8, 2, 1, 3, M.gem);
bishopBody.b(-1, 21, 4, 2, 2, 1, M.gem).s(2, 24, 2, 1, 1, 1, M.gem).set(0, 27, -1, M.gold);
bishopBody.b(-8, 8, -2, 4, 5, 4, M.cloth).b(-8, 7, -1, 3, 1, 3, M.skin).b(-8, 8, -2, 4, 1, 4, M.gold).b(-8, 4, 0, 3, 3, 3, M.gem).b(-7, 7, 1, 1, 1, 1, M.wood);
const bishopArm = new Vox().b(4, 9, -2, 4, 4, 6, M.cloth).b(4, 9, 3, 4, 4, 1, M.gold).b(5, 9, 4, 3, 3, 2, M.skin).b(6, 3, 5, 1, 19, 1, M.wood).b(5, 21, 4, 3, 1, 3, M.gold).b(5, 22, 4, 3, 3, 3, M.gem).b(6, 25, 5, 1, 1, 1, M.gem).s(0, 0, 0, 0, 0, 0, M.gem).b(4, 23, 5, 1, 1, 1, M.gold).b(8, 23, 5, 1, 1, 1, M.gold).b(6, 23, 3, 1, 1, 1, M.gold).b(6, 23, 7, 1, 1, 1, M.gold);

// ---- Hậu: nữ hoàng pha lê ----
const queenBody = base(new Vox(), 8);
queenBody.slab(7, 3, 2, M.cloth, 2).slab(6, 5, 2, M.cloth2, 2).slab(5, 7, 3, M.cloth, 1).slab(4, 10, 2, M.cloth2, 1).slab(7, 3, 1, M.gold, 2);
for (let i = -5; i < 6; i += 3) queenBody.b(i, 5, 6, 1, 1, 1, M.gem).b(i, 5, -7, 1, 1, 1, M.gem);
queenBody.b(-3, 12, -2, 6, 1, 4, M.gold).b(-3, 13, -2, 6, 4, 4, M.cloth).b(-1, 14, 2, 2, 2, 1, M.gem).b(-4, 15, -2, 8, 2, 4, M.gold).b(-2, 17, -1, 4, 1, 3, M.skin);
queenBody.b(-4, 18, -4, 8, 7, 8, M.skin);
face(queenBody, 18, { brow: M.hair });
queenBody.b(-1, 19, 3, 2, 1, 1, M.blush).s(3, 21, 3, 1, 3, 1, M.dark).s(3, 21, 3, 1, 2, 1, M.white).s(2, 21, 3, 1, 2, 1, M.dark).s(1, 21, 3, 1, 2, 1, M.skin).s(3, 23, 3, 1, 1, 1, M.dark);
queenBody.b(-5, 13, -6, 10, 13, 3, M.hair).b(-4, 10, -6, 8, 3, 2, M.hair).b(-5, 24, -5, 10, 2, 9, M.hair).s(4, 16, -4, 1, 9, 6, M.hair).s(2, 24, 4, 3, 1, 1, M.hair).s(4, 18, 2, 1, 6, 2, M.hair);
queenBody.b(-5, 26, -5, 10, 1, 9, M.gold).b(-3, 26, -3, 6, 1, 5, M.hair).s(4, 27, 3, 1, 2, 1, M.gold).s(4, 27, -5, 1, 2, 1, M.gold).b(-1, 27, 3, 2, 3, 1, M.gold).b(-1, 28, 4, 2, 1, 1, M.gem).b(-1, 30, 3, 2, 1, 1, M.gem).b(-1, 27, -5, 2, 2, 1, M.gold).s(4, 27, -1, 1, 2, 2, M.gold).s(4, 29, 3, 1, 1, 1, M.gem).s(4, 29, -5, 1, 1, 1, M.gem).s(4, 29, -1, 1, 1, 1, M.gem);
queenBody.b(-6, 13, -2, 2, 4, 3, M.cloth2).b(-7, 10, -1, 2, 4, 3, M.skin).b(-6, 9, 1, 2, 2, 4, M.skin);
const queenArm = new Vox().b(4, 13, -2, 3, 4, 3, M.cloth2).b(5, 13, 0, 2, 3, 6, M.skin).b(5, 8, 5, 1, 16, 1, M.gold).b(4, 24, 4, 3, 1, 3, M.gold).b(4, 25, 5, 3, 3, 1, M.gem).b(5, 28, 5, 1, 1, 1, M.gem).b(5, 25, 4, 1, 3, 3, M.gem).b(3, 26, 5, 1, 1, 1, M.gem).b(7, 26, 5, 1, 1, 1, M.gem);

// ---- Vua: đức vua đại khối ----
const kingBody = base(new Vox(), 9);
kingBody.s(0, 3, -3, 4, 2, 7, M.armor).s(0, 5, -3, 4, 3, 5, M.steel).s(0, 6, 2, 4, 1, 1, M.gold);
kingBody.b(-5, 8, -3, 10, 9, 6, M.armor).b(-5, 8, -3, 10, 2, 6, M.wood).b(-2, 8, 3, 4, 2, 1, M.gold).b(-1, 11, 3, 2, 4, 1, M.gold).b(-2, 12, 3, 4, 2, 1, M.gold).b(-1, 12, 4, 2, 2, 1, M.gem).b(-5, 15, -3, 10, 1, 6, M.gold);
kingBody.b(-6, 4, -5, 12, 13, 1, M.cloth2).b(-7, 3, -6, 14, 3, 1, M.cloth2).b(-7, 3, -6, 14, 1, 1, M.white).b(-6, 16, -5, 12, 2, 9, M.white);
for (let i = -6; i < 6; i += 3) kingBody.set(i, 17, 3, M.dark).set(i + 1, 16, -5, M.dark);
kingBody.b(-4, 18, -4, 8, 8, 8, M.skin);
face(kingBody, 19, { brow: M.hair, mouth: '' });
kingBody.b(-4, 17, 3, 8, 4, 2, M.hair).b(-3, 14, 3, 6, 3, 2, M.hair).b(-2, 13, 3, 4, 1, 1, M.hair).b(-1, 20, 4, 2, 1, 1, M.dark).b(-1, 21, 4, 2, 2, 1, M.blush).b(-5, 18, -5, 10, 7, 3, M.hair).s(4, 18, -4, 1, 6, 5, M.hair).b(-3, 21, 4, 6, 1, 1, (x) => (x === -1 || x === 0 ? M.blush : M.hair));
kingBody.b(-5, 25, -5, 10, 3, 10, M.gold).b(-4, 27, -4, 8, 1, 8, M.cloth2).b(-3, 28, -3, 6, 1, 6, M.cloth2);
for (const [x, z] of [[-5, -5], [-5, 4], [4, -5], [4, 4]]) kingBody.b(x, 28, z, 1, 3, 1, M.gold).set(x, 31, z, M.gem);
for (const [x, z, w, d] of [[-1, 4, 2, 1], [-1, -5, 2, 1], [-5, -1, 1, 2], [4, -1, 1, 2]]) kingBody.b(x, 28, z, w, 2, d, M.gold).b(x, 30, z, w, 1, d, M.gem);
kingBody.b(-1, 26, 5, 2, 1, 1, M.gem).s(3, 26, 5, 1, 1, 1, M.gem).b(-1, 29, -1, 2, 3, 2, M.gold).b(-2, 31, -1, 4, 1, 2, M.gold).b(-1, 32, -1, 2, 2, 2, M.gold);
kingBody.b(-9, 13, -3, 5, 4, 6, M.gold).b(-9, 9, -2, 4, 4, 4, M.armor).b(-9, 7, -2, 4, 2, 4, M.steel).s(0, 0, 0, 0, 0, 0, M.gold);
const kingArm = new Vox().b(4, 13, -3, 5, 4, 6, M.gold).b(5, 11, -1, 4, 4, 6, M.armor).b(5, 11, 5, 4, 4, 2, M.steel);
kingArm.b(6, 6, 5, 2, 9, 1, M.wood).b(6, 5, 5, 2, 1, 1, M.gem).b(4, 15, 5, 6, 2, 1, M.gold).b(5, 17, 5, 4, 14, 1, M.gem).b(5, 17, 5, 1, 13, 1, M.steel).b(8, 17, 5, 1, 13, 1, M.steel).b(6, 31, 5, 2, 1, 1, M.steel).b(6, 32, 5, 1, 1, 1, M.steel);

const one = (v) => ({ parts: voxParts(v) });
const arm = (v, p) => ({ pivot: pivot(...p), parts: voxParts(v) });
export const models = {
  pawn: { nodes: { body: one(pawnBody), arm: arm(pawnArm, [5, 10, 0]) } },
  rook: { nodes: { body: one(rook) } },
  knight: { nodes: { body: one(knight) } },
  bishop: { nodes: { body: one(bishopBody), arm: arm(bishopArm, [6, 12, 0]) } },
  queen: { nodes: { body: one(queenBody), arm: arm(queenArm, [5, 16, 0]) } },
  king: { nodes: { body: one(kingBody), arm: arm(kingArm, [6, 15, 0]) } },
};
