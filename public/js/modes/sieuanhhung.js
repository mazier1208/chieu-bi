// Giữ Thành Phố: giữ các trạm đang sáng để ghi điểm, đủ 30 điểm hoặc chiếu hết là thắng.
// Bàn cờ của chế độ nối thêm vào Position, nên người chơi, máy đánh và lúc xem lại dùng chung một bộ luật.
import {
  Position, START_FEN, WHITE, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, POWER,
  enc, parseSquare, moveCaptured, pieceType,
} from '../chess/core.js';
import { Game } from '../chess/game.js';

export const RULES = { goal: 30, step: 5, hold: 2, period: 10, black: 3 };
export const CLUSTERS = [
  { id: 'trung-tam', name: 'Trung tâm', squares: ['d4', 'e4', 'd5', 'e5'].map(parseSquare) },
  { id: 'hai-canh', name: 'Hai cánh', squares: ['b4', 'g4', 'b5', 'g5'].map(parseSquare) },
];
const CYCLE = RULES.period * CLUSTERS.length;
// Cụm sáng ở ply thứ n, đếm từ 0.
export const litAt = (n) => Math.floor(n / RULES.period) % CLUSTERS.length;

const LEAP = [49, 47, 19, 13, -49, -47, -19, -13]; // hình (3,1)
const KNIGHT_LEAP = [33, 31, 18, 14, -33, -31, -18, -14];
const SIDEWAYS = [16, 1, -16, -1];

// Khóa băm cố định cho điểm, lượt năng lực và nhịp đổi trạm.
let seed = 0x51f15e;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) | 0; };
const table = (n) => Int32Array.from({ length: n * 2 }, rand);
const Z_SCORE = table(128);
const Z_CHARGE = table(8);
const Z_PHASE = table(CYCLE);

export class CityPosition extends Position {
  constructor(fen = START_FEN, { score = [0, RULES.black], charges = [0, 0], turn = 0 } = {}) {
    super(fen);
    this.score = [...score];
    this.charges = [...charges];
    this.base = turn; // số ply đã đi trước thế cờ này
    this.stack = new Uint16Array(this.hMove.length);
    this.zState();
    this.zPhase();
  }

  get turnNo() { return this.base + this.ply; }
  get lit() { return litAt(this.turnNo); }
  // Bên vừa đi đã đủ điểm.
  get won() { return this.score[this.side ^ 1] >= RULES.goal; }

  zState() {
    const [a, b] = this.score; const [c, d] = this.charges;
    this.lo ^= Z_SCORE[a * 2] ^ Z_SCORE[(64 + b) * 2] ^ Z_CHARGE[c * 2] ^ Z_CHARGE[(4 + d) * 2];
    this.hi ^= Z_SCORE[a * 2 + 1] ^ Z_SCORE[(64 + b) * 2 + 1] ^ Z_CHARGE[c * 2 + 1] ^ Z_CHARGE[(4 + d) * 2 + 1];
  }
  zPhase() { const p = (this.turnNo % CYCLE) * 2; this.lo ^= Z_PHASE[p]; this.hi ^= Z_PHASE[p + 1]; }
  // Phần băm của nhịp đổi trạm tại ply h, để so lặp thế cờ mà không vướng đồng hồ đếm nhịp.
  phaseKey(h) { return Z_PHASE[((this.base + h) % CYCLE) * 2]; }
  save() { this.stack[this.ply] = this.score[0] | (this.score[1] << 6) | (this.charges[0] << 12) | (this.charges[1] << 14); }
  restore() { const v = this.stack[this.ply]; this.score[0] = v & 63; this.score[1] = (v >> 6) & 63; this.charges[0] = (v >> 12) & 3; this.charges[1] = (v >> 14) & 3; }

  // Số quân (Vua tính 2) của mỗi bên trên cụm trạm.
  held(cluster) {
    const n = [0, 0];
    for (const s of CLUSTERS[cluster].squares) { const p = this.board[s]; if (p) n[p >> 3] += pieceType(p) === KING ? 2 : 1; }
    return n;
  }

  make(m) {
    this.save();
    const side = this.side;
    const lit = this.lit;
    if (!super.make(m)) return false; // Position đã tự hoàn tác
    // Position đã đổi lượt và tăng ply: đổi khóa nhịp, rồi tính điểm của bên vừa đi.
    const old = ((this.turnNo - 1) % CYCLE) * 2;
    this.lo ^= Z_PHASE[old]; this.hi ^= Z_PHASE[old + 1];
    this.zPhase();
    this.zState();
    const before = this.score[side];
    const cap = moveCaptured(m) & 7;
    const at = this.held(lit);
    const now = Math.min(63, before + (cap ? (cap === PAWN ? 1 : 2) : 0) + (at[side] > at[side ^ 1] ? 1 : 0));
    this.score[side] = now;
    if (m & POWER) this.charges[side]--;
    const gain = Math.floor(Math.min(now, RULES.goal - 1) / RULES.step) - Math.floor(Math.min(before, RULES.goal - 1) / RULES.step);
    if (gain > 0) this.charges[side] = Math.min(RULES.hold, this.charges[side] + gain);
    this.zState();
    return true;
  }
  unmake() { const m = super.unmake(); this.restore(); return m; }
  makeNull() {
    this.save();
    super.makeNull();
    const old = ((this.turnNo - 1) % CYCLE) * 2;
    this.lo ^= Z_PHASE[old]; this.hi ^= Z_PHASE[old + 1];
    this.zPhase();
  }

  generate(out, n = 0, capturesOnly = false) {
    n = super.generate(out, n, capturesOnly);
    return this.charges[this.side] > 0 ? this.generatePowers(out, n, capturesOnly) : n;
  }
  generatePowers(out, n, capturesOnly) {
    const { board, list, count, side } = this;
    const them = side ^ 1;
    for (let i = 0; i < count[side]; i++) {
      const from = list[(side << 5) | i];
      const piece = board[from];
      const type = piece & 7;
      const step = (to, take) => {
        if (to & 0x88) return;
        const t = board[to];
        if (t ? take && t >> 3 === them && (t & 7) !== KING : !capturesOnly) out[n++] = enc(from, to, piece, t, 0, 0) | POWER;
      };
      if (type === KNIGHT) for (const d of LEAP) step(from + d, true);
      else if (type === QUEEN) for (const d of KNIGHT_LEAP) step(from + d, true);
      else if (type === BISHOP) for (const d of SIDEWAYS) step(from + d, false);
      else if (type === PAWN) {
        const f = side === WHITE ? 16 : -16;
        const last = side === WHITE ? 7 : 0;
        for (const k of [f - 1, f + 1]) if ((from + k) >> 4 !== last) step(from + k, false);
      } else if (type === ROOK) {
        for (const d of SIDEWAYS) {
          let to = from + d;
          while (!(to & 0x88) && !board[to]) to += d;
          if (to & 0x88) continue;
          for (to += d; !(to & 0x88); to += d) { step(to, true); if (board[to]) break; } // đã xuyên đúng 1 quân
        }
      }
    }
    return n;
  }

  // Điểm, lượt năng lực và cụm đang sáng cũng là một phần của thế cờ.
  repetitionKey() { return `${super.repetitionKey()} ${this.score} ${this.charges} ${this.lit}`; }
}

export class CityGame extends Game {
  constructor(fen = START_FEN, start) { super(fen, start); }
  get mode() { return mode.id; }
  get rulesVersion() { return mode.rulesVersion; }
  board(fen, start) { return new CityPosition(fen, start); }

  // Tình hình trạm và điểm để giao diện vẽ.
  state() {
    const { pos } = this; const lit = pos.lit; const next = (lit + 1) % CLUSTERS.length;
    return { score: [...pos.score], charges: [...pos.charges], lit, next, left: RULES.period - (pos.turnNo % RULES.period), held: pos.held(lit) };
  }
  move(input) {
    const a = this.state(); const info = super.move(input); if (!info) return null;
    const b = this.state(); const c = info.color; const events = [];
    const take = info.captured ? (info.captured === PAWN ? 1 : 2) : 0; const hold = b.score[c] - a.score[c] - take;
    if (info.power) events.push({ t: 'power', side: c, from: info.from, to: info.to });
    if (take) events.push({ t: 'score', side: c, by: take, why: 'take' });
    if (hold) events.push({ t: 'score', side: c, by: hold, why: 'hold', lit: a.lit });
    const got = b.charges[c] - a.charges[c] + (info.power ? 1 : 0); if (got > 0) events.push({ t: 'charge', side: c, by: got });
    if (a.lit !== b.lit && !this.ended) events.push({ t: 'swap', lit: b.lit });
    if (this.ended?.reason === 'points') events.push({ t: 'win', side: c });
    info.kind = info.power ? 'action' : 'move'; info.events = events; info.state = b;
    return info;
  }
  // Chiếu hết xét trước, rồi tới đủ điểm, cuối cùng là các luật hòa.
  checkAutoEnd(hasReply = this.pos.hasLegalMove()) {
    if (this.ended) return;
    if (!hasReply && this.pos.inCheck()) super.checkAutoEnd(false);
    else if (this.pos.won) this.finish(this.pos.side === WHITE ? '0-1' : '1-0', 'points');
    else super.checkAutoEnd(hasReply);
  }
  // Bên nào cũng còn thắng được bằng điểm, nên không có "không đủ quân chiếu hết".
  canMate() { return true; }
  pgn(tags = {}) { return super.pgn({ Variant: mode.name, ...tags }); }
}

const mode = {
  id: 'sieuanhhung', name: 'Giữ Thành Phố', rulesVersion: 1, secret: false, arena: 'sieuanhhung', set: 'sieuanhhung', goal: RULES.goal,
  power: { name: 'Năng lực', word: 'năng lực', icon: 'bolt', off: 'Bỏ năng lực' }, finale: { points: ['Thành phố an toàn!', `đủ ${RULES.goal} điểm`, 'orbital'] },
  about: ['Giữ các trạm đang sáng để ghi điểm.', 'Sau mỗi 10 lượt đi, trạm sáng chuyển sang chỗ khác.', 'Đủ 30 điểm hoặc chiếu hết là thắng.'],
  create: (fen, start) => new CityGame(fen, start),
};
export default mode;
