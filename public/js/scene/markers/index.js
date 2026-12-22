// Vật trên bàn theo chế độ chơi. Mỗi tệp xuất create(stage) → { sync, play, update, dispose }.
import * as sieuanhhung from './sieuanhhung.js';
import * as tayduky from './tayduky.js';

const MARKERS = { sieuanhhung, tayduky };
export const createMarkers = (id, stage, opts) => MARKERS[id]?.create(stage, opts) ?? null;
