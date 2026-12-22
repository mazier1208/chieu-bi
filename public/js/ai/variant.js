// Máy đánh cho chế độ đặc biệt: dùng lại bộ tìm kiếm của cờ thường, thêm cách nhìn điểm, trạm và năng lực.
import { Engine, MATE } from './engine.js';
import { WHITE, KING } from '../chess/core.js';
import { CLUSTERS, RULES } from '../modes/sieuanhhung.js';

const { period } = RULES;
// Giá trị của điểm (phần trăm tốt): càng gần đích, mỗi điểm càng quý.
const WORTH = Int32Array.from({ length: 64 }, (_, s) => 22 * s + 3 * Math.max(0, s - 18) ** 2);

class CityEngine extends Engine {
  constructor() { super(); this.moves = this.moves.map(() => new Int32Array(512)); this.scores = this.scores.map(() => new Int32Array(512)); }
  evaluate(pos) {
    if (pos.won) return -MATE + 90;
    const { score, charges, board, lit } = pos; const left = period - (pos.turnNo % period); const next = (lit + 1) % CLUSTERS.length;
    let v = WORTH[score[0]] - WORTH[score[1]] + (charges[0] - charges[1]) * 25;
    // Trạm đang sáng đáng giá theo số ply còn lại, trạm sắp sáng thì ngược lại.
    const now = 8 + Math.min(left, 6) * 2; const soon = left <= 5 ? 14 - left * 2 : 2;
    for (const [c, w] of [[lit, now], [next, soon]]) for (const s of CLUSTERS[c].squares) { const p = board[s]; if (p) v += (p >> 3 === WHITE ? w : -w) * ((p & 7) === KING ? 2 : 1); }
    return super.evaluate(pos) + (pos.side === WHITE ? v : -v);
  }
  quiesce(pos, alpha, beta, ply) { return pos.won ? -MATE + ply : super.quiesce(pos, alpha, beta, ply); }
  search(pos, depth, alpha, beta, ply, allowNull) { return ply && pos.won ? -MATE + ply : super.search(pos, depth, alpha, beta, ply, allowNull); }
  // Băm có cả nhịp đổi trạm; khi so lặp thế cờ thì bỏ nhịp ra, chỉ cần cùng cụm đang sáng.
  isRepetition(pos) {
    const end = pos.ply - pos.half; const key = pos.lo ^ pos.phaseKey(pos.ply); const { lit } = pos;
    for (let i = pos.ply - 2; i >= 0 && i >= end; i -= 2) if ((pos.hLo[i] ^ pos.phaseKey(i)) === key && Math.floor((pos.base + i) / period) % CLUSTERS.length === lit) return true;
    return false;
  }
}

const ENGINES = { sieuanhhung: CityEngine };
export const variantEngine = (id) => new ENGINES[id]();
