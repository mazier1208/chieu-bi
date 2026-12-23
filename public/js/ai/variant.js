// Máy đánh cho chế độ đặc biệt: dùng lại bộ tìm kiếm của cờ thường, thêm cách nhìn điểm, trạm và năng lực.
import { Engine, MATE } from './engine.js';
import { WHITE, BLACK, KING } from '../chess/core.js';
import { CLUSTERS, RULES } from '../modes/sieuanhhung.js';

const { period } = RULES;
// Giá trị của điểm (phần trăm tốt): càng gần đích, mỗi điểm càng quý.
const WORTH = Int32Array.from({ length: 64 }, (_, s) => 22 * s + 3 * Math.max(0, s - 18) ** 2);

// Chế độ đặc biệt có nhiều nước hơn cờ thường và có cách thắng riêng (pos.won).
class ModeEngine extends Engine {
  constructor() { super(); this.moves = this.moves.map(() => new Int32Array(512)); this.scores = this.scores.map(() => new Int32Array(512)); }
  quiesce(pos, alpha, beta, ply) { return pos.won ? -MATE + ply : super.quiesce(pos, alpha, beta, ply); }
  search(pos, depth, alpha, beta, ply, allowNull) { return ply && pos.won ? -MATE + ply : super.search(pos, depth, alpha, beta, ply, allowNull); }
}

class CityEngine extends ModeEngine {
  evaluate(pos) {
    if (pos.won) return -MATE + 90;
    const { score, charges, board, lit } = pos; const left = period - (pos.turnNo % period); const next = (lit + 1) % CLUSTERS.length;
    let v = WORTH[score[0]] - WORTH[score[1]] + (charges[0] - charges[1]) * 25;
    // Trạm đang sáng đáng giá theo số ply còn lại, trạm sắp sáng thì ngược lại.
    const now = 8 + Math.min(left, 6) * 2; const soon = left <= 5 ? 14 - left * 2 : 2;
    for (const [c, w] of [[lit, now], [next, soon]]) for (const s of CLUSTERS[c].squares) { const p = board[s]; if (p) v += (p >> 3 === WHITE ? w : -w) * ((p & 7) === KING ? 2 : 1); }
    return super.evaluate(pos) + (pos.side === WHITE ? v : -v);
  }
  // Băm có cả nhịp đổi trạm; khi so lặp thế cờ thì bỏ nhịp ra, chỉ cần cùng cụm đang sáng.
  isRepetition(pos) {
    const end = pos.ply - pos.half; const key = pos.lo ^ pos.phaseKey(pos.ply); const { lit } = pos;
    for (let i = pos.ply - 2; i >= 0 && i >= end; i -= 2) if ((pos.hLo[i] ^ pos.phaseKey(i)) === key && Math.floor((pos.base + i) / period) % CLUSTERS.length === lit) return true;
    return false;
  }
}

// Thỉnh Kinh: Đường Tăng càng lên cao càng quý, nhất là khi Đen đã cạn quân; mây và phân thân cũng có giá.
const CLIMB = [0, 6, 18, 42, 84, 150, 250, 0];
const LINES = [16, 1, -16, -1, 17, 15, -17, -15];
const FORCE = [0, 0, 3, 3, 5, 9, 0];
class JourneyEngine extends ModeEngine {
  evaluate(pos) {
    if (pos.won) return -MATE + 90;
    const { board, list, count, king } = pos; const k = king[WHITE]; const r = k >> 4; let force = 0;
    for (let i = 0; i < count[BLACK]; i++) force += FORCE[board[list[(BLACK << 5) | i]] & 7];
    let v = (CLIMB[r] * (44 - Math.min(31, force))) / 44;
    // Từ hàng 5 trở lên, mỗi ô phía trước đi được là một lối tới đích.
    if (r >= 4 && r < 7) for (let s = k + 15; s <= k + 17; s++) if (!(s & 0x88) && !(board[s] && board[s] >> 3 === WHITE) && !pos.attacked(s, BLACK)) v += 14 + (r - 4) * 12;
    v += pos.clouds * 38 + (pos.due ? 270 : 0) + (pos.used ? 0 : 80);
    return super.evaluate(pos) + (pos.side === WHITE ? Math.trunc(v) : -Math.trunc(v));
  }
  // Trắng tới lượt mà bước được ngay lên hàng 8 thì đã thắng.
  arrives(pos) {
    if (pos.side !== WHITE) return false; const { board } = pos; const k = pos.king[WHITE]; if (k >> 4 !== 6) return false;
    const p = board[k]; board[k] = 0; let ok = false;
    for (let s = k + 15; s <= k + 17 && !ok; s++) ok = !(s & 0x88) && !(board[s] && board[s] >> 3 === WHITE) && !pos.attacked(s, BLACK);
    board[k] = p; return ok;
  }
  quiesce(pos, alpha, beta, ply) { return this.arrives(pos) ? MATE - ply - 1 : super.quiesce(pos, alpha, beta, ply); }
  search(pos, depth, alpha, beta, ply, allowNull) { return ply && this.arrives(pos) ? MATE - ply - 1 : super.search(pos, depth, alpha, beta, ply, allowNull); }
  // Khi so lặp thế cờ thì bỏ nhịp gọi yêu ra khỏi khóa băm.
  isRepetition(pos) {
    const end = pos.ply - pos.half; const key = pos.lo ^ pos.beatKey(pos.ply);
    for (let i = pos.ply - 2; i >= 0 && i >= end; i -= 2) if ((pos.hLo[i] ^ pos.beatKey(i)) === key) return true;
    return false;
  }
  think(pos, limits) { pos.lean = true; try { return super.think(pos, limits); } finally { pos.lean = false; } }
  rankMoves(pos, depth, quiet) { pos.lean = true; try { return super.rankMoves(pos, depth, quiet); } finally { pos.lean = false; } }
}

// 81 nạn: nhìn theo mục tiêu của màn. Đường tới đích đo bằng số bước thật, tránh các ô Đen đang ngắm.
class TrialEngine extends ModeEngine {
  constructor() { super(); this.seen = new Uint8Array(128); this.queue = new Uint8Array(64); }
  road(pos, rank) {
    const { board } = pos; const { seen, queue } = this; const k = pos.king[WHITE]; seen.fill(0); seen[k] = 1; queue[0] = k; let end = 1;
    for (let i = 0; i < end; i++) { const s = queue[i]; if (s >> 4 === rank) return seen[s] - 1; for (const d of LINES) { const t = s + d; if (t & 0x88 || seen[t] || (board[t] && board[t] >> 3 === WHITE) || pos.attacked(t, BLACK)) continue; seen[t] = seen[s] + 1; queue[end++] = t; } }
    return 14;
  }
  // Điểm khi màn đã ngã ngũ, nhìn từ bên tới lượt.
  verdict(pos, margin) { const o = pos.outcome; return o && ((o > 0) === (pos.side === WHITE) ? MATE - margin : -MATE + margin); }
  evaluate(pos) {
    const end = this.verdict(pos, 90); if (end) return end; const { goal, law } = pos.level; const { board } = pos; const k = pos.king[WHITE]; let v = pos.due ? 270 : 0;
    if (goal.type === 'rank') { const n = this.road(pos, goal.rank); v -= n * 90; if (goal.moves && n > pos.movesLeft) v -= 500; }
    if (goal.type === 'drift') { v -= (goal.at - k) * 70; for (let s = k + 1; s <= goal.at; s++) if (board[s] || pos.attacked(s, BLACK)) v -= s === k + 1 ? 45 : 14; }
    // Càng ít ô nước an toàn thì Bạch Long càng dễ bị bắt.
    if (law.dive) { const s = pos.marks[0]; for (const d of [0, 14, 18, -14, -18]) { const t = s + d; if (!(t & 0x88) && law.river.includes(t >> 4) && (!d || !board[t]) && !pos.attacked(t, WHITE)) v -= 45; } }
    if (pos.sealed) { const q = pos.monkey; v -= 480 + 40 * Math.max(Math.abs((k & 7) - (q & 7)), Math.abs((k >> 4) - (q >> 4))); }
    return super.evaluate(pos) + (pos.side === WHITE ? v : -v);
  }
  quiesce(pos, alpha, beta, ply) { return this.verdict(pos, ply) || super.quiesce(pos, alpha, beta, ply); }
  search(pos, depth, alpha, beta, ply, allowNull) { return (ply && this.verdict(pos, ply)) || super.search(pos, depth, alpha, beta, ply, allowNull); }
  isRepetition(pos) {
    if (pos.level.goal.moves) return false; const end = pos.ply - pos.half; const key = pos.lo ^ pos.clockKey(pos.ply);
    for (let i = pos.ply - 2; i >= 0 && i >= end; i -= 2) if ((pos.hLo[i] ^ pos.clockKey(i)) === key) return true;
    return false;
  }
}

const ENGINES = { sieuanhhung: CityEngine, tayduky: JourneyEngine, nan81: TrialEngine };
export const variantEngine = (id) => new ENGINES[id]();
