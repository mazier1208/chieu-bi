// Bộ máy cờ: tìm kiếm PVS lặp sâu dần với bảng băm, bỏ lượt, giảm độ sâu nước muộn, tìm kiếm tĩnh
// và hàm lượng giá chuyển dần từ trung cuộc sang tàn cuộc.
import { Position, WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, moveTo, moveCaptured, movePromo, movePiece } from '../chess/core.js';

const INF = 32000;
export const MATE = 31000;
const MATE_ZONE = 30000;
const MAX_PLY = 96;

const MG_VALUE = [0, 82, 337, 365, 477, 1025, 0];
const EG_VALUE = [0, 94, 281, 297, 512, 936, 0];
const PHASE = [0, 0, 1, 1, 2, 4, 0];
const ORDER_VALUE = [0, 100, 320, 330, 500, 900, 20000];

// Bảng vị trí PeSTO (nhìn từ phía Trắng, hàng 8 ở trên).
const MG = {
  [PAWN]: [0, 0, 0, 0, 0, 0, 0, 0, 98, 134, 61, 95, 68, 126, 34, -11, -6, 7, 26, 31, 65, 56, 25, -20, -14, 13, 6, 21, 23, 12, 17, -23, -27, -2, -5, 12, 17, 6, 10, -25, -26, -4, -4, -10, 3, 3, 33, -12, -35, -1, -20, -23, -15, 24, 38, -22, 0, 0, 0, 0, 0, 0, 0, 0],
  [KNIGHT]: [-167, -89, -34, -49, 61, -97, -15, -107, -73, -41, 72, 36, 23, 62, 7, -17, -47, 60, 37, 65, 84, 129, 73, 44, -9, 17, 19, 53, 37, 69, 18, 22, -13, 4, 16, 13, 28, 19, 21, -8, -23, -9, 12, 10, 19, 17, 25, -16, -29, -53, -12, -3, -1, 18, -14, -19, -105, -21, -58, -33, -17, -28, -19, -23],
  [BISHOP]: [-29, 4, -82, -37, -25, -42, 7, -8, -26, 16, -18, -13, 30, 59, 18, -47, -16, 37, 43, 40, 35, 50, 37, -2, -4, 5, 19, 50, 37, 37, 7, -2, -6, 13, 13, 26, 34, 12, 10, 4, 0, 15, 15, 15, 14, 27, 18, 10, 4, 15, 16, 0, 7, 21, 33, 1, -33, -3, -14, -21, -13, -12, -39, -21],
  [ROOK]: [32, 42, 32, 51, 63, 9, 31, 43, 27, 32, 58, 62, 80, 67, 26, 44, -5, 19, 26, 36, 17, 45, 61, 16, -24, -11, 7, 26, 24, 35, -8, -20, -36, -26, -12, -1, 9, -7, 6, -23, -45, -25, -16, -17, 3, 0, -5, -33, -44, -16, -20, -9, -1, 11, -6, -71, -19, -13, 1, 17, 16, 7, -37, -26],
  [QUEEN]: [-28, 0, 29, 12, 59, 44, 43, 45, -24, -39, -5, 1, -16, 57, 28, 54, -13, -17, 7, 8, 29, 56, 47, 57, -27, -27, -16, -16, -1, 17, -2, 1, -9, -26, -9, -10, -2, -4, 3, -3, -14, 2, -11, -2, -5, 2, 14, 5, -35, -8, 11, 2, 8, 15, -3, 1, -1, -18, -9, 10, -15, -25, -31, -50],
  [KING]: [-65, 23, 16, -15, -56, -34, 2, 13, 29, -1, -20, -7, -8, -4, -38, -29, -9, 24, 2, -16, -20, 6, 22, -22, -17, -20, -12, -27, -30, -25, -14, -36, -49, -1, -27, -39, -46, -44, -33, -51, -14, -14, -22, -46, -44, -30, -15, -27, 1, 7, -8, -64, -43, -16, 9, 8, -15, 36, 12, -54, 8, -28, 24, 14],
};
const EG = {
  [PAWN]: [0, 0, 0, 0, 0, 0, 0, 0, 178, 173, 158, 134, 147, 132, 165, 187, 94, 100, 85, 67, 56, 53, 82, 84, 32, 24, 13, 5, -2, 4, 17, 17, 13, 9, -3, -7, -7, -8, 3, -1, 4, 7, -6, 1, 0, -5, -1, -8, 13, 8, 8, 10, 13, 0, 2, -7, 0, 0, 0, 0, 0, 0, 0, 0],
  [KNIGHT]: [-58, -38, -13, -28, -31, -27, -63, -99, -25, -8, -25, -2, -9, -25, -24, -52, -24, -20, 10, 9, -1, -9, -19, -41, -17, 3, 22, 22, 22, 11, 8, -18, -18, -6, 16, 25, 16, 17, 4, -18, -23, -3, -1, 15, 10, -3, -20, -22, -42, -20, -10, -5, -2, -20, -23, -44, -29, -51, -23, -15, -22, -18, -50, -64],
  [BISHOP]: [-14, -21, -11, -8, -7, -9, -17, -24, -8, -4, 7, -12, -3, -13, -4, -14, 2, -8, 0, -1, -2, 6, 0, 4, -3, 9, 12, 9, 14, 10, 3, 2, -6, 3, 13, 19, 7, 10, -3, -9, -12, -3, 8, 10, 13, 3, -7, -15, -14, -18, -7, -1, 4, -9, -15, -27, -23, -9, -23, -5, -9, -16, -5, -17],
  [ROOK]: [13, 10, 18, 15, 12, 12, 8, 5, 11, 13, 13, 11, -3, 3, 8, 3, 7, 7, 7, 5, 4, -3, -5, -3, 4, 3, 13, 1, 2, 1, -1, 2, 3, 5, 8, 4, -5, -6, -8, -11, -4, 0, -5, -1, -7, -12, -8, -16, -6, -6, 0, 2, -9, -9, -11, -3, -9, 2, 3, -1, -5, -13, 4, -20],
  [QUEEN]: [-9, 22, 22, 27, 27, 19, 10, 20, -17, 20, 32, 41, 58, 25, 30, 0, -20, 6, 9, 49, 47, 35, 19, 9, 3, 22, 24, 45, 57, 40, 57, 36, -18, 28, 19, 47, 31, 34, 39, 23, -16, -27, 15, 6, 9, 17, 10, 5, -22, -23, -30, -16, -16, -23, -36, -32, -33, -28, -22, -43, -5, -32, -20, -41],
  [KING]: [-74, -35, -18, -18, -11, 15, 4, -17, -12, 17, 14, 17, 17, 38, 23, 11, 10, 17, 23, 15, 20, 45, 44, 13, -8, 22, 24, 27, 26, 33, 26, 3, -18, -4, 21, 24, 27, 23, 9, -11, -19, -3, 11, 21, 23, 16, 7, -9, -27, -11, 4, 13, 14, 4, -5, -17, -53, -34, -21, -11, -28, -14, -24, -43],
};

// Gộp giá trị quân và vị trí thành bảng tra theo [quân << 7 | ô].
const PST_MG = new Int16Array(16 * 128);
const PST_EG = new Int16Array(16 * 128);
for (let type = PAWN; type <= KING; type++) for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
  const s = (r << 4) | f;
  const w = (7 - r) * 8 + f;
  const b = r * 8 + f;
  PST_MG[(type << 7) | s] = MG_VALUE[type] + MG[type][w];
  PST_EG[(type << 7) | s] = EG_VALUE[type] + EG[type][w];
  PST_MG[((type | 8) << 7) | s] = MG_VALUE[type] + MG[type][b];
  PST_EG[((type | 8) << 7) | s] = EG_VALUE[type] + EG[type][b];
}
const PASSED_MG = [0, 2, 4, 10, 24, 46, 80, 0];
const PASSED_EG = [0, 8, 14, 30, 58, 100, 160, 0];

const TT_BITS = 20;
const TT_SIZE = 1 << TT_BITS;
const TT_MASK = TT_SIZE - 1;
const EXACT = 1;
const LOWER = 2;
const UPPER = 3;

const LMR = new Uint8Array(64 * 64);
for (let d = 1; d < 64; d++) for (let m = 1; m < 64; m++) LMR[d * 64 + m] = Math.floor(0.6 + (Math.log(d) * Math.log(m)) / 2.2);

export class Engine {
  constructor() {
    this.ttLo = new Int32Array(TT_SIZE);
    this.ttHi = new Int32Array(TT_SIZE);
    this.ttMove = new Int32Array(TT_SIZE);
    this.ttScore = new Int16Array(TT_SIZE);
    this.ttDepth = new Int8Array(TT_SIZE);
    this.ttFlag = new Uint8Array(TT_SIZE);
    this.moves = Array.from({ length: MAX_PLY + 4 }, () => new Int32Array(256));
    this.scores = Array.from({ length: MAX_PLY + 4 }, () => new Int32Array(256));
    this.killers = new Int32Array((MAX_PLY + 4) * 2);
    this.history = new Int32Array(16 * 128);
    this.pawnFiles = [new Uint8Array(10), new Uint8Array(10)];
    this.pawnMin = [new Int8Array(10), new Int8Array(10)];
    this.pawnMax = [new Int8Array(10), new Int8Array(10)];
    this.nodes = 0;
    this.quiet = true;
  }

  newGame() {
    this.ttFlag.fill(0);
    this.ttLo.fill(0);
    this.ttHi.fill(0);
    this.history.fill(0);
  }

  // Lượng giá tĩnh theo góc nhìn của bên đến lượt, đơn vị phần trăm tốt.
  evaluate(pos) {
    const { board, list, count } = pos;
    let mg = 0;
    let eg = 0;
    let phase = 0;
    const [wf, bf] = this.pawnFiles;
    const [wMin, bMin] = this.pawnMin;
    const [wMax, bMax] = this.pawnMax;
    wf.fill(0); bf.fill(0);
    wMin.fill(8); bMin.fill(8);
    wMax.fill(-1); bMax.fill(-1);
    for (let c = 0; c < 2; c++) {
      const files = c ? bf : wf;
      const mn = c ? bMin : wMin;
      const mx = c ? bMax : wMax;
      for (let i = 0; i < count[c]; i++) {
        const s = list[(c << 5) | i];
        if ((board[s] & 7) !== PAWN) continue;
        const f = (s & 7) + 1;
        const r = s >> 4;
        files[f]++;
        if (r < mn[f]) mn[f] = r;
        if (r > mx[f]) mx[f] = r;
      }
    }
    for (let c = 0; c < 2; c++) {
      const sign = c === WHITE ? 1 : -1;
      const own = c ? bf : wf;
      const opp = c ? wf : bf;
      let m = 0;
      let e = 0;
      let bishops = 0;
      for (let i = 0; i < count[c]; i++) {
        const s = list[(c << 5) | i];
        const p = board[s];
        const type = p & 7;
        m += PST_MG[(p << 7) | s];
        e += PST_EG[(p << 7) | s];
        phase += PHASE[type];
        const f = (s & 7) + 1;
        const r = s >> 4;
        if (type === PAWN) {
          const rel = c === WHITE ? r : 7 - r;
          if (own[f] > 1) { m -= 7; e -= 12; }
          if (!own[f - 1] && !own[f + 1]) { m -= 12; e -= 10; }
          const passed = c === WHITE
            ? bMax[f] <= r && bMax[f - 1] <= r && bMax[f + 1] <= r
            : wMin[f] >= r && wMin[f - 1] >= r && wMin[f + 1] >= r;
          if (passed) { m += PASSED_MG[rel]; e += PASSED_EG[rel]; }
        } else if (type === BISHOP) {
          bishops++;
          let mob = 0;
          for (const step of [17, 15, -17, -15]) for (let t = s + step; !(t & 0x88); t += step) { mob++; if (board[t]) break; }
          m += (mob - 6) * 5; e += (mob - 6) * 5;
        } else if (type === ROOK) {
          let mob = 0;
          for (const step of [16, 1, -16, -1]) for (let t = s + step; !(t & 0x88); t += step) { mob++; if (board[t]) break; }
          m += (mob - 6) * 2; e += (mob - 6) * 4;
          if (!own[f]) { m += opp[f] ? 12 : 26; e += 8; }
        } else if (type === KING) {
          // Lá chắn Tốt trước Vua ở trung cuộc.
          const dir = c === WHITE ? 16 : -16;
          const pawn = (c << 3) | PAWN;
          let shield = 0;
          for (let k = -1; k <= 1; k++) {
            const a = s + dir + k;
            const b = a + dir;
            if (!(a & 0x88) && board[a] === pawn) shield += 12;
            else if (!(b & 0x88) && board[b] === pawn) shield += 6;
            const ff = f + k;
            if (ff >= 1 && ff <= 8 && !own[ff]) shield -= opp[ff] ? 10 : 16;
          }
          m += shield;
        }
      }
      if (bishops >= 2) { m += 24; e += 42; }
      mg += sign * m;
      eg += sign * e;
    }
    if (phase > 24) phase = 24;
    let score = (mg * phase + eg * (24 - phase)) / 24;
    // Tàn cuộc thắng thế: dồn Vua đối phương vào góc và kéo Vua mình lại gần.
    if (phase <= 6 && Math.abs(score) > 350) {
      const strong = score > 0 ? WHITE : BLACK;
      const k1 = pos.king[strong];
      const k2 = pos.king[strong ^ 1];
      const cf = Math.max(3 - (k2 & 7), (k2 & 7) - 4);
      const cr = Math.max(3 - (k2 >> 4), (k2 >> 4) - 4);
      const dist = Math.max(Math.abs((k1 & 7) - (k2 & 7)), Math.abs((k1 >> 4) - (k2 >> 4)));
      const push = (cf + cr) * 12 + (7 - dist) * 9;
      score += strong === WHITE ? push : -push;
    }
    score = Math.trunc(score) + 0;
    return (pos.side === WHITE ? score : -score) + 10;
  }

  scoreMoves(pos, list, scores, n, ttMove, ply) {
    const k1 = this.killers[ply * 2];
    const k2 = this.killers[ply * 2 + 1];
    for (let i = 0; i < n; i++) {
      const m = list[i];
      const cap = (m >> 14) & 7;
      const promo = (m >> 18) & 7;
      if (m === ttMove) scores[i] = 1e9;
      else if (cap) scores[i] = 1e7 + ORDER_VALUE[cap] * 16 - ORDER_VALUE[(m >> 24) & 7] / 8 + (promo ? ORDER_VALUE[promo] : 0);
      else if (promo) scores[i] = promo === QUEEN ? 9e6 : 1;
      else if (m === k1) scores[i] = 8e6;
      else if (m === k2) scores[i] = 7e6;
      else scores[i] = this.history[(((m >> 24) & 15) << 7) | ((m >> 7) & 127)];
    }
  }

  pick(list, scores, i, n) {
    let best = i;
    for (let j = i + 1; j < n; j++) if (scores[j] > scores[best]) best = j;
    if (best !== i) {
      const m = list[i]; list[i] = list[best]; list[best] = m;
      const s = scores[i]; scores[i] = scores[best]; scores[best] = s;
    }
    return list[i];
  }

  timeUp() {
    if (this.stop) return true;
    if (this.nodes >= this.nodeLimit || ((this.nodes & 2047) === 0 && this.canStop && performance.now() >= this.deadline)) this.stop = true;
    return this.stop;
  }

  quiesce(pos, alpha, beta, ply) {
    this.nodes++;
    if (this.timeUp()) return 0;
    if (ply >= MAX_PLY) return this.evaluate(pos);
    const inCheck = pos.inCheck();
    let best = -INF;
    if (!inCheck) {
      best = this.evaluate(pos);
      if (best >= beta) return best;
      if (best > alpha) alpha = best;
    }
    const list = this.moves[ply];
    const scores = this.scores[ply];
    const n = pos.generate(list, 0, !inCheck);
    this.scoreMoves(pos, list, scores, n, 0, ply);
    const stand = best;
    let legal = 0;
    for (let i = 0; i < n; i++) {
      const m = this.pick(list, scores, i, n);
      if (!inCheck) {
        // Cắt tỉa delta: bỏ qua nước ăn không thể kéo điểm lên tới alpha, và nước đổi lỗ rõ ràng.
        const cap = (m >> 14) & 7;
        if (!movePromo(m) && stand + EG_VALUE[cap] + 200 < alpha) continue;
        const mover = (m >> 24) & 7;
        if (ORDER_VALUE[mover] > ORDER_VALUE[cap] + 50 && !movePromo(m) && this.pawnGuards(pos, moveTo(m))) continue;
      }
      if (!pos.make(m)) continue;
      legal++;
      const score = -this.quiesce(pos, -beta, -alpha, ply + 1);
      pos.unmake();
      if (this.stop) return 0;
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    if (inCheck && !legal) return -MATE + ply;
    return best;
  }

  // Ô `s` có được Tốt đối phương bảo vệ không.
  pawnGuards(pos, s) {
    const them = pos.side ^ 1;
    const pawn = (them << 3) | PAWN;
    const d = them === WHITE ? -16 : 16;
    const a = s + d - 1;
    const b = s + d + 1;
    return (!(a & 0x88) && pos.board[a] === pawn) || (!(b & 0x88) && pos.board[b] === pawn);
  }

  isRepetition(pos) {
    const end = pos.ply - pos.half;
    for (let i = pos.ply - 2; i >= 0 && i >= end; i -= 2) if (pos.hLo[i] === pos.lo && pos.hHi[i] === pos.hi) return true;
    return false;
  }

  hasPieces(pos) {
    const c = pos.side;
    for (let i = 0; i < pos.count[c]; i++) {
      const t = pos.board[pos.list[(c << 5) | i]] & 7;
      if (t > PAWN && t < KING) return true;
    }
    return false;
  }

  search(pos, depth, alpha, beta, ply, allowNull) {
    if (ply && (pos.half >= 100 || this.isRepetition(pos))) return 0;
    const inCheck = pos.inCheck();
    if (inCheck) depth++;
    if (depth <= 0) return this.quiesce(pos, alpha, beta, ply);
    this.nodes++;
    if (this.timeUp()) return 0;
    if (ply >= MAX_PLY) return this.evaluate(pos);
    // Không thể tốt hơn chiếu hết đã tìm thấy ở gần gốc hơn.
    alpha = Math.max(alpha, -MATE + ply);
    beta = Math.min(beta, MATE - ply - 1);
    if (alpha >= beta) return alpha;

    const pv = beta - alpha > 1;
    const idx = pos.lo & TT_MASK;
    let ttMove = 0;
    if (this.ttFlag[idx] && this.ttLo[idx] === pos.lo && this.ttHi[idx] === pos.hi) {
      ttMove = this.ttMove[idx];
      if (!pv && this.ttDepth[idx] >= depth && ply) {
        let s = this.ttScore[idx];
        if (s > MATE_ZONE) s -= ply; else if (s < -MATE_ZONE) s += ply;
        const f = this.ttFlag[idx];
        if (f === EXACT || (f === LOWER && s >= beta) || (f === UPPER && s <= alpha)) return s;
      }
    }

    const stand = inCheck ? -INF : this.evaluate(pos);
    if (!pv && !inCheck && Math.abs(beta) < MATE_ZONE) {
      if (depth <= 3 && stand - 95 * depth >= beta) return stand;
      if (allowNull && depth >= 3 && stand >= beta && this.hasPieces(pos)) {
        const r = 2 + (depth >> 2) + (stand - beta > 200 ? 1 : 0);
        pos.makeNull();
        const s = -this.search(pos, depth - 1 - r, -beta, -beta + 1, ply + 1, false);
        pos.unmakeNull();
        if (this.stop) return 0;
        if (s >= beta) return s > MATE_ZONE ? beta : s;
      }
    }

    const list = this.moves[ply];
    const scores = this.scores[ply];
    const n = pos.generate(list, 0, false);
    this.scoreMoves(pos, list, scores, n, ttMove, ply);
    let best = -INF;
    let bestMove = 0;
    let flag = UPPER;
    let legal = 0;
    for (let i = 0; i < n; i++) {
      const m = this.pick(list, scores, i, n);
      const quiet = !moveCaptured(m) && !movePromo(m);
      if (!pv && !inCheck && quiet && legal > 0 && best > -MATE_ZONE) {
        if (depth <= 2 && stand + 110 * depth + 60 <= alpha) continue;
        if (depth <= 4 && legal > 5 + depth * depth * 2) continue;
      }
      if (!pos.make(m)) continue;
      legal++;
      let score;
      if (legal === 1) score = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, true);
      else {
        let r = 0;
        if (depth >= 3 && quiet && legal > 3 && !inCheck) {
          r = LMR[Math.min(63, depth) * 64 + Math.min(63, legal)];
          if (pv && r > 0) r--;
          if (scores[i] > 6e6 && r > 0) r--;
          r = Math.min(r, depth - 2);
        }
        score = -this.search(pos, depth - 1 - r, -alpha - 1, -alpha, ply + 1, true);
        if (r && score > alpha && !this.stop) score = -this.search(pos, depth - 1, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && score < beta && !this.stop) score = -this.search(pos, depth - 1, -beta, -alpha, ply + 1, true);
      }
      pos.unmake();
      if (this.stop) return 0;
      if (score > best) {
        best = score;
        bestMove = m;
        if (score > alpha) {
          alpha = score;
          flag = EXACT;
          if (ply === 0) this.rootBest = m;
        }
      }
      if (alpha >= beta) {
        flag = LOWER;
        if (quiet) {
          if (this.killers[ply * 2] !== m) {
            this.killers[ply * 2 + 1] = this.killers[ply * 2];
            this.killers[ply * 2] = m;
          }
          const h = (movePiece(m) << 7) | moveTo(m);
          this.history[h] = Math.min(6e6, this.history[h] + depth * depth * 8);
          for (let j = 0; j < i; j++) {
            const q = list[j];
            if (moveCaptured(q) || movePromo(q)) continue;
            const hq = (movePiece(q) << 7) | moveTo(q);
            this.history[hq] -= depth * depth * 2;
          }
        }
        break;
      }
    }
    if (!legal) return inCheck ? -MATE + ply : 0;
    let store = best;
    if (store > MATE_ZONE) store += ply; else if (store < -MATE_ZONE) store -= ply;
    this.ttLo[idx] = pos.lo;
    this.ttHi[idx] = pos.hi;
    this.ttMove[idx] = bestMove || ttMove;
    this.ttScore[idx] = store;
    this.ttDepth[idx] = Math.min(127, depth);
    this.ttFlag[idx] = flag;
    return best;
  }

  begin(limits) {
    this.nodes = 0;
    this.stop = false;
    this.start = performance.now();
    this.deadline = this.start + (limits.time ?? 1e9);
    this.nodeLimit = limits.nodes ?? Infinity;
    this.canStop = false;
    this.killers.fill(0);
    for (let i = 0; i < this.history.length; i++) this.history[i] >>= 2;
  }

  // Tìm nước tốt nhất. limits: {depth, time (ms), nodes}. Trả về {move, uci, score, depth, pv, nodes}.
  think(pos, limits = {}) {
    this.begin(limits);
    const maxDepth = Math.min(limits.depth ?? 64, 64);
    const legal = pos.legalMoves();
    if (!legal.length) return null;
    let result = { move: legal[0], score: 0, depth: 0 };
    let score = 0;
    for (let d = 1; d <= maxDepth; d++) {
      this.rootBest = 0;
      let window = d >= 5 ? 35 : INF;
      let a = Math.max(-INF, score - window);
      let b = Math.min(INF, score + window);
      let s;
      for (;;) {
        s = this.search(pos, d, a, b, 0, false);
        if (this.stop) break;
        if (s <= a) { window *= 3; a = window > 900 ? -INF : Math.max(-INF, s - window); }
        else if (s >= b) { window *= 3; b = window > 900 ? INF : Math.min(INF, s + window); }
        else break;
      }
      if (this.stop) {
        // Vẫn dùng được nước cải thiện đã tìm xong ở vòng dang dở.
        if (this.rootBest && legal.includes(this.rootBest)) result.move = this.rootBest;
        break;
      }
      this.canStop = true;
      score = s;
      if (this.rootBest) result = { move: this.rootBest, score, depth: d };
      const spent = performance.now() - this.start;
      if (limits.onInfo) limits.onInfo({ ...result, uci: pos.uci(result.move), nodes: this.nodes, time: spent });
      if (Math.abs(score) > MATE_ZONE && MATE - Math.abs(score) <= d) break;
      if (legal.length === 1 && !limits.depth) break;
      if (spent > (limits.time ?? Infinity) * 0.55) break;
    }
    return { ...result, uci: pos.uci(result.move), nodes: this.nodes, time: performance.now() - this.start, pv: this.pv(pos, result.move) };
  }

  // Điểm của từng nước ở gốc, dùng cho các cấp độ yếu cần chọn nước "không hoàn hảo".
  rankMoves(pos, depth, useQuiesce = true) {
    this.begin({});
    const out = [];
    for (const m of pos.legalMoves()) {
      pos.make(m);
      let s;
      if (pos.won) s = MATE - 1;
      else if (pos.half >= 100 || this.isRepetition(pos)) s = 0;
      else if (!pos.hasLegalMove()) s = pos.inCheck() ? MATE - 1 : 0;
      else if (depth <= 1) s = useQuiesce ? -this.quiesce(pos, -INF, INF, 1) : -this.evaluate(pos);
      else s = -this.search(pos, depth - 1, -INF, INF, 1, true);
      pos.unmake();
      out.push({ move: m, uci: pos.uci(m), score: s });
    }
    return out.sort((x, y) => y.score - x.score);
  }

  pv(pos, first) {
    const line = [];
    let m = first;
    while (m && line.length < 8) {
      if (!pos.legalMoves().includes(m)) break;
      line.push(pos.uci(m));
      pos.make(m);
      const idx = pos.lo & TT_MASK;
      m = this.ttFlag[idx] && this.ttLo[idx] === pos.lo && this.ttHi[idx] === pos.hi ? this.ttMove[idx] : 0;
      if (this.isRepetition(pos)) break;
    }
    for (let i = 0; i < line.length; i++) pos.unmake();
    return line;
  }
}

// Các cấp độ máy. `spread` là độ "phân tâm" khi chọn nước (phần trăm tốt), `slip` là xác suất đi nước tùy hứng.
export const LEVELS = [
  { id: 1, name: 'Tập sự', note: 'Hay bỏ quên quân, hợp với người mới học', depth: 1, quiesce: false, spread: 140, slip: 0.22 },
  { id: 2, name: 'Học trò', note: 'Biết ăn quân, chưa biết tính xa', depth: 1, quiesce: true, spread: 95, slip: 0.1 },
  { id: 3, name: 'Kỳ thủ phố', note: 'Chơi ổn, thỉnh thoảng sơ hở', depth: 2, quiesce: true, spread: 55, slip: 0.04 },
  { id: 4, name: 'Vô địch phường', note: 'Tính được vài nước, ít cho không quân', depth: 3, quiesce: true, spread: 26, slip: 0 },
  { id: 5, name: 'Cao thủ', note: 'Phạt mọi sai lầm rõ ràng', time: 350, maxDepth: 6 },
  { id: 6, name: 'Kiện tướng', note: 'Tính sâu, giỏi tàn cuộc', time: 1200 },
  { id: 7, name: 'Kỳ vương', note: 'Dốc toàn lực, nghĩ lâu hơn', time: 3500 },
];

export function chooseMove(engine, pos, level, random = Math.random) {
  const cfg = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, level - 1))];
  if (cfg.time) return engine.think(pos, { time: cfg.time, depth: cfg.maxDepth });
  const ranked = engine.rankMoves(pos, cfg.depth, cfg.quiesce);
  if (!ranked.length) return null;
  if (ranked[0].score > MATE_ZONE && random() > cfg.slip) return ranked[0];
  if (random() < cfg.slip) return ranked[Math.floor(random() * Math.min(ranked.length, 12))];
  // Cộng nhiễu vào điểm từng nước rồi lấy nước cao nhất.
  let best = ranked[0];
  let bestScore = -Infinity;
  for (const r of ranked) {
    const noise = (random() + random() - 1) * cfg.spread;
    if (r.score + noise > bestScore) { bestScore = r.score + noise; best = r; }
  }
  return best;
}

export { Position };
