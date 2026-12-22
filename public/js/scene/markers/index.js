// Vật trên bàn theo chế độ chơi. Mỗi tệp xuất create(stage) → { sync, play, update, dispose }.
import * as sieuanhhung from './sieuanhhung.js';

const MARKERS = { sieuanhhung };
export const createMarkers = (id, stage, opts) => MARKERS[id]?.create(stage, opts) ?? null;
