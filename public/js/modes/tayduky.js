// Thỉnh Kinh: Trắng đưa Đường Tăng (Vua) tới hàng 8, Đen gọi thêm Tiểu yêu chặn đường và tìm cách chiếu hết.
// Mọi biến cố (gọi yêu, phân thân) nằm trong chính nước đi, nên hoãn, xem lại và máy đánh dùng chung một bộ luật.
import {
  Position, START_FEN, WHITE, BLACK, PAWN, KNIGHT, BISHOP, QUEEN, KING, POWER,
  enc, makePiece, parseSquare, squareName, moveFrom, moveTo, moveCaptured, movePromo,
} from '../chess/core.js';
import { Game } from '../chess/game.js';

export const RULES = { clouds: 3, clone: 6, every: 12, imps: 4, maxImps: 8, dest: 7 };
export const CLONE_ORDER = ['d1', 'c1', 'e1', 'b1', 'f1', 'a1', 'g1', 'h1'].map(parseSquare);
export const DROP_RANK = 6;
const NONE = 127; // không có Ngộ Không trên bàn
const LINES = [16, 1, -16, -1, 17, 15, -17, -15];
const DROP = 29; // 3 bit cao nhất của nước đi: cột đặt Tiểu yêu

// Khóa băm cố định cho Ngộ Không, lượt cưỡi mây, phân thân đang chờ và nhịp gọi yêu.
let seed = 0x7d0c91;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) | 0; };
const table = (n) => Int32Array.from({ length: n * 2 }, rand);
const Z_MONKEY = table(128);
const Z_CLOUD = table(4);
const Z_WAIT = table(16);
const Z_BEAT = table(RULES.every + 1);

const clampImps = (n) => (Number.isInteger(n) && n >= 0 && n <= RULES.maxImps ? n : RULES.imps);

export class JourneyPosition extends Position {
  // start: imps số Tiểu yêu cả ván, turn số ply đã đi trước, clouds, monkey ô của Ngộ Không
  constructor(fen = START_FEN, { imps, turn = 0, clouds = RULES.clouds, monkey } = {}) {
    super(fen);
    this.imps = clampImps(imps);
    this.base = turn;
    this.monkey = monkey ? parseSquare(monkey) : this.findMonkey();
    this.clouds = this.monkey === NONE ? 0 : clouds;
    this.due = 0; // ply mà phân thân xuất hiện, 0 là không chờ
    this.used = 0;
    this.lean = false; // máy đánh bật lên để bớt nước thừa khi tính sâu
    this.extra = new Int32Array(256);
    const n = this.hMove.length;
    this.sState = new Int32Array(n);
    this.sDue = new Int32Array(n);
    this.sSpawn = new Int16Array(n);
    this.zState(this.turnNo);
  }
  get limit() { return 24; }
  get turnNo() { return this.base + this.ply; }
  // Đường Tăng đã tới đích.
  get won() { return this.king[WHITE] >> 4 === RULES.dest && this.side === BLACK; }
  get charges() { return [this.clouds, 0]; }
  // Ngộ Không là quân Hậu có từ đầu ván: ở d1, hoặc quân Hậu Trắng duy nhất của thế cờ cho sẵn.
  findMonkey() {
    const q = makePiece(WHITE, QUEEN); const d1 = CLONE_ORDER[0]; if (this.board[d1] === q) return d1;
    let at = NONE; for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.board[s] === q) { if (at !== NONE) return NONE; at = s; }
    return at;
  }

  // ---- Nhịp gọi yêu ----
  // Số lần gọi yêu đã qua khi đi được n ply.
  waves(n = this.turnNo) { return Math.min(this.imps, Math.floor(n / RULES.every)); }
  // Nước sắp đi của Đen là nước kèm gọi Tiểu yêu.
  get dropDue() { const n = this.turnNo + 1; return this.side === BLACK && n % RULES.every === 0 && n / RULES.every <= this.imps; }
  // Ô s trống sau nước m, và Tiểu yêu ở đó không chiếu Đường Tăng.
  canDrop(m, s) {
    if (moveTo(m) === s || (this.board[s] && moveFrom(m) !== s)) return false;
    const k = this.king[WHITE]; return k !== s - 15 && k !== s - 17;
  }
  // Ô đặt Tiểu yêu đi kèm nước m, hoặc -1.
  dropOf(m) { if (!this.dropDue) return -1; const s = (DROP_RANK << 4) | (m >>> DROP); return this.canDrop(m, s) ? s : -1; }

  // ---- Băm ----
  toggle(t, i) { this.lo ^= t[i * 2]; this.hi ^= t[i * 2 + 1]; }
  beat(n) { return n < this.imps * RULES.every ? n % RULES.every : RULES.every; }
  zState(n) {
    this.toggle(Z_MONKEY, this.monkey);
    this.toggle(Z_CLOUD, this.clouds);
    this.toggle(Z_WAIT, this.due ? Math.max(1, Math.min(15, this.due - n + 1)) : 0);
    this.toggle(Z_BEAT, this.beat(n));
  }
  // Phần băm của nhịp gọi yêu tại ply h, để so lặp thế cờ mà không vướng đồng hồ đếm nhịp.
  beatKey(h) { return Z_BEAT[this.beat(this.base + h) * 2]; }

  // ---- Đi và lùi ----
  make(m) {
    const h = this.ply; const { side } = this; const drop = this.dropOf(m); const from = moveFrom(m); const to = moveTo(m);
    this.sState[h] = this.monkey | (this.clouds << 7) | (this.used << 9);
    this.sDue[h] = this.due;
    this.sSpawn[h] = 0;
    if (!super.make(m)) return false; // Position đã tự hoàn tác
    // Cân đẩu vân không được để Vua Đen bị chiếu, kể cả chiếu mở.
    if (m & POWER && side === WHITE && this.attacked(this.king[BLACK], WHITE)) { this.unmake(); return false; }
    const now = this.turnNo;
    this.zState(now - 1);
    if (m & POWER && side === WHITE) this.clouds--;
    if (from === this.monkey) this.monkey = to;
    else if (to === this.monkey && moveCaptured(m)) { this.monkey = NONE; this.clouds = 0; if (!this.used) { this.used = 1; this.due = now + RULES.clone; } }
    let clone = -1;
    if (this.due && now >= this.due) {
      clone = CLONE_ORDER.find((s) => !this.board[s]) ?? -1;
      if (clone >= 0) {
        this.put(clone, makePiece(WHITE, KNIGHT));
        // Đen vừa đi xong mà bị chiếu ngay thì hoãn sang ply sau.
        if (side === BLACK && this.attacked(this.king[BLACK], WHITE)) { this.lift(clone); clone = -1; } else this.due = 0;
      }
    }
    if (drop >= 0) this.put(drop, makePiece(BLACK, PAWN));
    if (clone >= 0 || drop >= 0) { this.half = 0; this.sSpawn[h] = (clone + 1) | ((drop + 1) << 8); }
    this.zState(now);
    return true;
  }
  unmake() {
    const h = this.ply - 1; const spawn = this.sSpawn[h];
    if (spawn) { if (spawn >> 8) this.lift((spawn >> 8) - 1); if (spawn & 255) this.lift((spawn & 255) - 1); this.sSpawn[h] = 0; }
    const m = super.unmake(); const v = this.sState[h];
    this.monkey = v & 127; this.clouds = (v >> 7) & 3; this.used = (v >> 9) & 1; this.due = this.sDue[h];
    return m;
  }
  makeNull() { this.sSpawn[this.ply] = 0; super.makeNull(); this.zState(this.turnNo - 1); this.zState(this.turnNo); }
  // Quân vừa xuất hiện ở ply gần nhất.
  get spawned() { const v = this.ply ? this.sSpawn[this.ply - 1] : 0; return { clone: (v & 255) - 1, drop: (v >> 8) - 1 }; }

  // ---- Sinh nước ----
  generate(out, n = 0, capturesOnly = false) {
    const n0 = n; n = super.generate(out, n, capturesOnly);
    if (this.side === WHITE) return this.clouds > 0 && !capturesOnly ? this.generateFlights(out, n) : n;
    return this.dropDue ? this.generateDrops(out, n0, n, capturesOnly) : n;
  }
  generateFlights(out, n) {
    const { board, monkey } = this; const piece = board[monkey]; const skip = this.lean ? new Set() : null;
    // Khi tính sâu, ô tới được bằng nước thường thì không cần tốn mây.
    if (skip) for (const d of LINES) for (let s = monkey + d; !(s & 0x88) && !board[s]; s += d) skip.add(s);
    for (let s = 0; s < 120; s++) if (!(s & 0x88) && !board[s] && !skip?.has(s)) out[n++] = enc(monkey, s, piece, 0, 0, 0) | POWER;
    return n;
  }
  // Mỗi nước của Đen nhân với các ô gọi yêu được. Không còn ô nào thì giữ nguyên nước, lần gọi yêu đó mất.
  generateDrops(out, n0, end, capturesOnly) {
    const { extra } = this; const count = end - n0; for (let i = 0; i < count; i++) extra[i] = out[n0 + i];
    const max = !this.lean ? 8 : capturesOnly ? 1 : 3; const kf = this.king[WHITE] & 7;
    const files = [0, 1, 2, 3, 4, 5, 6, 7]; if (this.lean) files.sort((a, b) => Math.abs(a - kf) - Math.abs(b - kf) || a - b);
    let n = n0;
    for (let i = 0; i < count; i++) {
      const m = extra[i]; let k = 0;
      for (const f of files) if (k < max && this.canDrop(m, (DROP_RANK << 4) | f)) { out[n++] = m | (f << DROP); k++; }
      if (!k) out[n++] = m;
    }
    return n;
  }
  uci(m) { const s = super.uci(m); const d = this.dropOf(m); return d < 0 ? s : `${s}@${squareName(d)}`; }

  // Ngộ Không, lượt cưỡi mây, phân thân đang chờ và quyền gọi yêu cũng là một phần của thế cờ.
  repetitionKey() { return `${super.repetitionKey()} ${this.monkey} ${this.clouds} ${this.due ? this.due - this.turnNo : '-'} ${this.dropDue ? 'y' : '-'}`; }
}

export class JourneyGame extends Game {
  constructor(fen = START_FEN, start) { super(fen, start); }
  get mode() { return mode.id; }
  get rulesVersion() { return mode.rulesVersion; }
  board(fen, start) { return new JourneyPosition(fen, start); }

  // Tình hình đường đi, mây, yêu quái để giao diện vẽ.
  state() {
    const p = this.pos; const n = p.turnNo; const came = p.waves(); const left = p.imps - came;
    return {
      king: p.king[WHITE], steps: RULES.dest - (p.king[WHITE] >> 4), monkey: p.monkey === NONE ? -1 : p.monkey, clouds: p.clouds,
      clone: p.due ? Math.max(1, p.due - n) : 0, cloneAt: p.due ? CLONE_ORDER.find((s) => !p.board[s]) ?? -1 : -1,
      imps: p.imps, came, left, next: left ? RULES.every - (n % RULES.every) : 0, dropDue: p.dropDue,
    };
  }
  describe(m) { const info = super.describe(m); info.drop = this.pos.dropOf(m); return info; }
  // Nhận thêm { drop } là ô gọi yêu, bỏ trống thì lấy ô hợp lệ đầu tiên.
  findMove(input) {
    if (!input || typeof input !== 'object') return super.findMove(input);
    const sq = (x) => (typeof x === 'string' ? parseSquare(x) : x); const from = sq(input.from); const to = sq(input.to); const drop = sq(input.drop) ?? -1;
    const promo = typeof input.promotion === 'number' ? input.promotion : { r: 4, b: BISHOP, n: KNIGHT }[String(input.promotion ?? 'q').toLowerCase()] ?? QUEEN;
    return this.pos.legalMoves().find((m) => moveFrom(m) === from && moveTo(m) === to && Boolean(m & POWER && this.turn === WHITE) === Boolean(input.power) && (!movePromo(m) || movePromo(m) === (promo || QUEEN)) && (drop < 0 || this.pos.dropOf(m) === drop)) ?? 0;
  }
  move(input) {
    const a = this.state(); const info = super.move(input); if (!info) return null;
    const b = this.state(); const { clone, drop } = this.pos.spawned; const events = [];
    if (info.power) events.push({ t: 'cloud', side: WHITE, from: info.from, to: info.to });
    if (info.to === a.monkey && info.captured) events.push({ t: 'fall', sq: info.to });
    if (clone >= 0) events.push({ t: 'clone', side: WHITE, sq: clone, piece: KNIGHT });
    if (drop >= 0) events.push({ t: 'imp', side: BLACK, sq: drop, piece: PAWN, n: b.came });
    if (info.type === KING && info.color === WHITE && b.steps < a.steps) events.push({ t: 'step', steps: b.steps });
    if (this.ended?.reason === 'arrive') events.push({ t: 'win', side: WHITE, sq: info.to });
    info.kind = info.power ? 'action' : 'move'; info.events = events; info.state = b;
    return info;
  }
  // Chiếu hết xét trước, rồi tới Đường Tăng tới đích, cuối cùng là các luật hòa.
  checkAutoEnd(hasReply = this.pos.hasLegalMove()) {
    if (this.ended) return;
    if (!hasReply && this.pos.inCheck()) super.checkAutoEnd(false);
    else if (this.pos.won) this.finish('1-0', 'arrive');
    else super.checkAutoEnd(hasReply);
  }
  // Trắng luôn còn đường tới đích. Đen còn yêu chưa gọi thì vẫn chiếu hết được.
  canMate(color) { return color === WHITE || this.pos.waves() < this.pos.imps || super.canMate(color); }
  pgn(tags = {}) { return super.pgn({ Variant: mode.name, Imps: this.pos.imps, ...tags }); }
}

const mode = {
  id: 'tayduky', name: 'Thỉnh Kinh', rulesVersion: 1, secret: false, arena: 'cotrang', set: 'cotrang',
  power: { name: 'Cân đẩu vân', word: 'cưỡi mây', icon: 'cloud', off: 'Thôi bay', side: WHITE }, finale: { arrive: ['Đã tới đích!', 'đưa Đường Tăng tới hàng 8', 'holy'] },
  about: ['Trắng đưa Đường Tăng tới hàng 8 là thắng.', 'Đen chặn lại và chiếu hết.', 'Ngộ Không có 3 lần cưỡi mây bay tới bất kỳ ô trống nào.'],
  create: (fen, start) => new JourneyGame(fen, start),
  // Đọc lại số Tiểu yêu từ thẻ PGN.
  startFrom: (tags) => ({ imps: clampImps(Number(tags.Imps ?? NaN)) }),
};
export default mode;
