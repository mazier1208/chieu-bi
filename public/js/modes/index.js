// Danh mục chế độ chơi đặc biệt. Cờ thường không nằm ở đây và vẫn dùng thẳng lớp Game.
import { Game } from '../chess/game.js';
import sieuanhhung from './sieuanhhung.js';
import tayduky from './tayduky.js';
import nan81 from './nan81.js';

export const MODES = { sieuanhhung, tayduky, nan81 };
export const modeOf = (id) => (Object.hasOwn(MODES, id ?? '') ? MODES[id] : null);
// id trống là cờ thường. Chế độ lạ thì báo lỗi, không âm thầm đổi thành cờ thường.
export function createGame(id, fen, start) {
  if (!id) return new Game(fen);
  const m = modeOf(id); if (!m) throw new Error(`Không có chế độ chơi: ${id}`);
  return m.create(fen, start);
}
