// Danh mục chiêu kết liễu, tải theo bộ quân khi cần.
const LOAD = {
  codien: () => import('./codien.js'), cotrang: () => import('./cotrang.js'), truyentranh: () => import('./truyentranh.js'),
  tayduky: () => import('./tayduky.js'), sieuanhhung: () => import('./sieuanhhung.js'), khoi: () => import('./khoi.js'), neon: () => import('./neon.js'),
};
export const FINISHERS = {};
export async function loadFinishers(id) { if (!FINISHERS[id]) FINISHERS[id] = (await LOAD[id]()).default; return FINISHERS[id]; }
export const loadAll = () => Promise.all(Object.keys(LOAD).map(loadFinishers));
// Bộ có hai phe khác nhau đặt tên chiêu phe Đen là <quân>_b.
export const finisherOf = (set, name, color) => (color ? FINISHERS[set]?.[`${name}_b`] : null) ?? FINISHERS[set]?.[name];
