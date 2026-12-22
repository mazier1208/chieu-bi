// Danh mục chiêu kết liễu, tải theo bộ quân khi cần.
const LOAD = {
  codien: () => import('./codien.js'), cotrang: () => import('./cotrang.js'), truyentranh: () => import('./truyentranh.js'),
  sieuanhhung: () => import('./sieuanhhung.js'), khoi: () => import('./khoi.js'), neon: () => import('./neon.js'),
};
export const FINISHERS = {};
export async function loadFinishers(id) { if (!FINISHERS[id]) FINISHERS[id] = (await LOAD[id]()).default; return FINISHERS[id]; }
export const loadAll = () => Promise.all(Object.keys(LOAD).map(loadFinishers));
