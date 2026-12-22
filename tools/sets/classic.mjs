// Bộ Cổ điển: dáng Staunton thi đấu, tiện tròn sắc nét, Mã chạm tay.
import { Pen, horse, sphere, box, ssub, at, rotZ, polar, deg, extrude, revolve } from './common.mjs';

export const materials = { body: 0, trim: 1, base: 2, felt: 3, eye: 4 };
const M = materials;

// Chân đế Staunton: nhiều gờ, bán kính r.
const foot = (r) => new Pen(0.0001, 0).l(r * 0.96, 0).q(r, 0, r, 0.018).l(r, 0.055).q(r, 0.078, r * 0.965, 0.08).l(r * 0.94, 0.084)
  .q(r * 0.985, 0.105, r * 0.95, 0.135).q(r * 0.9, 0.165, r * 0.82, 0.175).l(r * 0.8, 0.183);

function stem(r, waist, yTop, rTop) {
  const p = foot(r);
  p.q(r * 0.8, 0.205, r * 0.72, 0.215).c(r * 0.5, 0.245, waist * 1.02, 0.36, waist, 0.36 + (yTop - 0.36) * 0.55, 18).q(waist, yTop - 0.03, rTop, yTop, 8);
  return p;
}
// Cổ đai nhiều tầng dưới đầu quân.
function collar(p, y, r) {
  return p.l(r, y).bead(0.03, 0.012).l(r * 0.86, y + 0.034).q(r * 0.8, y + 0.045, r * 0.74, y + 0.05).l(r * 0.74, y + 0.056).bead(0.022, 0.012).l(r * 0.66, y + 0.08);
}
const felt = { lathe: [[0.0001, -0.004], [0.3, -0.004], [0.3, 0.004]], mat: M.felt, segs: 32 };

const pawnBody = collar(stem(0.31, 0.098, 0.6, 0.115), 0.6, 0.19).q(0.1, 0.69, 0.112, 0.705, 5).c(0.215, 0.75, 0.215, 0.95, 0.0001, 0.955, 24);

const rookBody = collar(stem(0.36, 0.165, 0.68, 0.19), 0.68, 0.26).q(0.165, 0.78, 0.175, 0.83, 6);
const rookHead = ssub(0.006,
  revolve([[0, 0.8], [0.172, 0.8], ...new Pen(0.175, 0.83).q(0.185, 0.9, 0.235, 0.915, 8).l(0.243, 0.925).l(0.243, 1.06).l(0.185, 1.06).l(0.178, 0.99).pts, [0, 0.985]]),
  polar(6, at(0.21, 1.055, 0, box(0.09, 0.055, 0.035, 0.004)), 0.26));

const bishopBody = collar(stem(0.35, 0.108, 0.82, 0.125), 0.82, 0.215).q(0.115, 0.915, 0.12, 0.93, 5);
const mitre = revolve([[0, 0.9], [0.11, 0.9], ...new Pen(0.11, 0.92).c(0.215, 0.98, 0.2, 1.13, 0.05, 1.29, 22).pts, [0, 1.31]]);
const bishopHead = ssub(0.008, mitre, at(0.095, 1.17, 0, rotZ(deg(-32), box(0.013, 0.14, 0.3, 0.004))));

const queenBody = collar(stem(0.38, 0.122, 0.98, 0.14), 0.98, 0.238).q(0.115, 1.075, 0.118, 1.09, 5);
const queenHead = ssub(0.01,
  revolve([[0, 1.06], [0.105, 1.06], ...new Pen(0.115, 1.085).c(0.13, 1.17, 0.17, 1.23, 0.222, 1.3, 16).pts, [0.205, 1.325], [0.17, 1.315], [0.12, 1.33], [0, 1.4]]),
  polar(9, at(0.228, 1.335, 0, sphere(0.047))));

const kingBody = collar(stem(0.4, 0.132, 1.06, 0.15), 1.06, 0.252).q(0.12, 1.155, 0.125, 1.17, 5);
const kingHead = revolve([[0, 1.14], [0.11, 1.14], ...new Pen(0.12, 1.165).c(0.135, 1.26, 0.165, 1.33, 0.205, 1.4, 16).pts, ...new Pen(0.207, 1.42).q(0.19, 1.44, 0.15, 1.455, 6).c(0.1, 1.475, 0.06, 1.485, 0.042, 1.51, 8).pts, [0, 1.52]]);
const cross = extrude([[-0.026, 0], [0.026, 0], [0.018, 0.075], [0.075, 0.068], [0.075, 0.122], [0.018, 0.115], [0.026, 0.19], [-0.026, 0.19], [-0.018, 0.115], [-0.075, 0.122], [-0.075, 0.068], [-0.018, 0.075]], 0.024, 0.006);

const h = horse();
const knightFoot = foot(0.355).q(0.28, 0.21, 0.272, 0.225, 6).l(0.0001, 0.235);

export const models = {
  pawn: { nodes: { body: { parts: [{ lathe: pawnBody.pts, mat: M.body }, felt] } } },
  rook: { nodes: { body: { parts: [{ lathe: rookBody.pts, mat: M.body }, { f: rookHead, mat: M.body, h: 0.0115, err: 0.0009 }, felt] } } },
  knight: { nodes: { body: { parts: [
    { lathe: knightFoot.pts, mat: M.body },
    { f: h.skin, mat: M.body, h: 0.0155, err: 0.0013, box: [-0.5, 0.18, -0.6, 0.5, 1.5, 0.7] },
    { f: h.mane, mat: M.body, h: 0.014, err: 0.0013 },
    { f: h.eye, mat: M.eye, h: 0.01 }, felt] } } },
  bishop: { nodes: { body: { parts: [{ lathe: bishopBody.pts, mat: M.body }, { f: bishopHead, mat: M.body, h: 0.013, err: 0.0009 }, { f: at(0, 1.325, 0, sphere(0.04)), mat: M.trim, h: 0.012 }, felt] } } },
  queen: { nodes: { body: { parts: [{ lathe: queenBody.pts, mat: M.body }, { f: queenHead, mat: M.body, h: 0.0125, err: 0.0009 }, { f: at(0, 1.43, 0, sphere(0.045)), mat: M.trim, h: 0.012 }, felt] } } },
  king: { nodes: { body: { parts: [{ lathe: kingBody.pts, mat: M.body }, { f: kingHead, mat: M.body, h: 0.013, err: 0.0009 }, { f: at(0, 1.505, 0, cross), mat: M.trim, h: 0.01, err: 0.0008 }, felt] } } },
};
