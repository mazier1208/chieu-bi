// Máy đánh cho chế độ đặc biệt: dùng lại bộ tìm kiếm của cờ thường, thêm cách nhìn điểm, trạm và năng lực.
import { Engine, MATE } from './engine.js';
import { WHITE, BLACK, KING, parseSquare } from '../chess/core.js';
import { NONE, X, chanted, fireStage, isStuck, near, onRaft, statueAt } from '../modes/nan81-effects.js';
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

const VALUE = [0, 90, 300, 310, 480, 900, 0];
// 81 nạn: nhìn theo mục tiêu của màn. Đường tới đích đo bằng số bước thật, tránh các ô Đen đang ngắm.
class TrialEngine extends ModeEngine {
  constructor() { super(); this.seen = new Uint8Array(128); this.queue = new Uint8Array(64); }
  road(pos, rank) {
    const { board } = pos; const { seen, queue } = this; const k = pos.king[WHITE]; seen.fill(0); seen[k] = 1; queue[0] = k; let end = 1;
    for (let i = 0; i < end; i++) { const s = queue[i]; if (s >> 4 === rank) return seen[s] - 1; for (const d of LINES) { const t = s + d; if (t & 0x88 || seen[t] || (board[t] && board[t] >> 3 === WHITE) || pos.attacked(t, BLACK) || pos.own?.wall?.(pos, t) || (pos.statues.length && statueAt(pos, t)) || (pos.law.friend && !pos.magic && pos.law.river.includes(t >> 4) && !onRaft(pos, t))) continue; seen[t] = seen[s] + 1; queue[end++] = t; } }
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
    if (pos.laws.length || law.robe || law.letter) v += this.trouble(pos, k);
    if (pos.own?.score) v += Math.trunc(pos.own.score(pos, k)); // luật tự chứa của các màn từ chương 4
    if (pos.sealed && law.peaks) v -= 260 + 110 * pos.ex[X.PEAKS]; else if (pos.sealed) { const q = pos.monkey; v -= 480 + 40 * Math.max(Math.abs((k & 7) - (q & 7)), Math.abs((k >> 4) - (q >> 4))); }
    return super.evaluate(pos) + (pos.side === WHITE ? v : -v);
  }
  // Điểm riêng của các biến cố chương 2, dương là lợi cho Trắng.
  trouble(pos, k) {
    const { law, ex, board } = pos; const { goal } = pos.level; let v = 0;
    // Lửa sắp tới: Vua nào còn xa cột d, e thì càng nguy.
    if (law.fire) { const n = pos.turnNo >> 1; const edge = (s) => { const f = Math.min(s & 7, 7 - (s & 7)); return f >= 3 ? 0 : Math.max(0, 5 - ((f + 1) * 3 - n)) * 45; }; v += edge(pos.king[BLACK]) - edge(k); if (fireStage(n) < 3) for (let i = 0; i < pos.count[BLACK]; i++) if (Math.min(pos.list[32 + i] & 7, 7 - (pos.list[32 + i] & 7)) < 3) v += 8; }
    if (law.robe) { const s = pos.marks[0]; v += s !== NONE && board[s] >> 3 === WHITE ? 420 - near(s, k) * 45 : 0; }
    if (law.lives) v += (2 - ex[X.LIVES]) * 420 + (ex[X.MASK] ? 60 : 0);
    if (law.invite) { if (ex[X.UNTIL]) v += 350; else if (pos.monkey !== NONE) v -= pos.attackersOf(0x47, WHITE).includes(pos.monkey) ? 60 : 160; }
    if (law.weak) { const far = []; for (let i = 0; i < pos.count[WHITE]; i++) far.push(Math.max(0, goal.rank - (pos.list[i] >> 4))); far.sort((a, b) => a - b); v -= (far[0] + far[1] + (far[2] ?? 6)) * 85; if (law.weak.includes(k >> 4)) v -= 40; }
    if (law.friend) v += ex[X.JOIN] ? 300 : 0;
    if (law.statues) for (let i = 0; i < pos.count[WHITE]; i++) if (isStuck(pos, pos.list[i])) v -= VALUE[board[pos.list[i]] & 7];
    if (law.isles) { const m = pos.monkey; const seen = law.isles.filter((_, i) => ex[X.SEEN] >> i & 1).length; v += seen * 320 - (m === NONE ? 0 : seen === 3 ? (near(m, pos.blocks[0]) - 1) * 40 : 0); if (seen < 3 && law.isles.some((s, i) => !(ex[X.SEEN] >> i & 1) && pos.attackersOf(parseSquare(s), WHITE).includes(m))) v += 110; }
    if (law.bones) v += (3 - ex[X.LIVES]) * 420;
    if ((law.bones || law.twins) && chanted(pos)) v -= 90;
    if (law.letter && pos.marks[0] !== NONE) { const s = pos.marks[0]; v += [0, 0, 0, 40, 100, 200, 360, 900][s >> 4]; if (board[s + 16] >> 3 === BLACK) v -= 60; }
    if (law.peaks && ex[X.PEAKS] && !pos.sealed) v += (3 - ex[X.PEAKS]) * 40;
    if (law.gourd) v += (Number(pos.marks[0] === NONE) + Number(pos.marks[1] === NONE)) * 220;
    if (law.well && pos.marks[0] !== NONE) v += ex[X.CARRY] ? 800 - (pos.marks[0] >> 4) * 90 : pos.attackersOf(parseSquare(law.well), WHITE).includes(pos.marks[0]) ? 130 : -near(pos.marks[0], parseSquare(law.well)) * 30;
    if (law.sleeve && ex[X.OUT]) v += VALUE[ex[X.OUT] & 7] - 60;
    return v;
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
