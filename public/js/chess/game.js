// Ván cờ hoàn chỉnh theo Luật cờ vua FIDE: lịch sử, ký hiệu SAN, kết thúc ván, xin hòa, PGN.
import {
  Position, START_FEN, WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING,
  FLAG_CASTLE, FLAG_EP, POWER, TYPE_LETTERS,
  fileOf, rankOf, squareName, parseSquare, pieceType, pieceColor,
  moveFrom, moveTo, moveCaptured, movePromo, moveFlags, movePiece,
} from './core.js';

export const REASONS = {
  checkmate: 'Chiếu hết',
  resign: 'Đầu hàng',
  timeout: 'Hết giờ',
  abandon: 'Rời trận',
  stalemate: 'Hết nước đi',
  insufficient: 'Không đủ quân chiếu hết',
  threefold: 'Lặp lại thế cờ 3 lần',
  fivefold: 'Lặp lại thế cờ 5 lần',
  fifty: 'Luật 50 nước',
  seventyfive: 'Luật 75 nước',
  agreement: 'Hai bên đồng ý hòa',
  timeoutDraw: 'Hết giờ nhưng đối thủ không đủ quân chiếu hết',
  aborted: 'Ván cờ bị hủy',
  points: 'Đủ 30 điểm',
  arrive: 'Đường Tăng tới đích',
  late: 'Hết hạn nước',
  held: 'Cầm cự đủ nước',
  caught: 'Bắt đúng kẻ cần bắt',
  wronged: 'Ăn nhầm cả hai người vô tội',
  brought: 'Đã lấy lại cà sa',
  crossed: 'Đủ quân qua sông',
  scorched: 'Vua Đen bị lửa thiêu',
  burnt: 'Đường Tăng bị lửa bén tới',
  sunk: 'Đường Tăng bị chìm',
  few: 'Không còn đủ 3 quân để qua sông',
  friend: 'Lỡ ăn mất Sa Tăng',
  uninvited: 'Mất Ngộ Không nên không mời được Linh Cát',
  healed: 'Cứu sống cây nhân sâm',
  withered: 'Mất Ngộ Không, cây không cứu được',
  delivered: 'Lá thư đã tới nước Bảo Tượng',
  unsent: 'Mất Tốt mang thư',
  captives: 'Bắt được cả Kim Giác và Ngân Giác',
  rescued: 'Cứu được vua nước Ô Kê',
  drowned: 'Mất Bát Giới, không ai cõng được nhà vua',
  mistaken: 'Đánh nhầm Đường Tăng thật',
};

const isLightSquare = (s) => ((fileOf(s) + rankOf(s)) & 1) === 1;

export class Game {
  constructor(fen = START_FEN, start) {
    this.start = start;
    this.reset(fen);
  }

  // Chế độ đặc biệt thay bàn cờ ở đây để thêm luật riêng; start là điểm và lượt lúc bắt đầu.
  board(fen) { return new Position(fen); }

  reset(fen = START_FEN) {
    this.startFen = fen;
    this.pos = this.board(fen, this.start);
    this.history = [];
    this.keys = [this.pos.repetitionKey()];
    this.ended = null;
    return this;
  }

  get turn() { return this.pos.side; }
  get turnChar() { return this.pos.side === WHITE ? 'w' : 'b'; }
  fen() { return this.pos.fen(); }

  // Quân trên ô, dạng {type, color} hoặc null.
  pieceAt(square) {
    const s = typeof square === 'string' ? parseSquare(square) : square;
    const p = this.pos.board[s];
    return p ? { type: pieceType(p), color: pieceColor(p) } : null;
  }

  pieces() {
    const out = [];
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) continue;
      const p = this.pos.board[s];
      if (p) out.push({ square: s, name: squareName(s), type: pieceType(p), color: pieceColor(p) });
    }
    return out;
  }

  // Danh sách nước hợp lệ dạng đối tượng dễ dùng. Có thể lọc theo ô xuất phát.
  moves(from) {
    const f = from == null ? -1 : typeof from === 'string' ? parseSquare(from) : from;
    const list = this.ended ? [] : this.pos.legalMoves();
    return list.filter((m) => f < 0 || moveFrom(m) === f).map((m) => this.describe(m));
  }

  // Mô tả một nước sắp đi ở thế cờ hiện tại.
  describe(m) { return describe(m, this.pos.uci(m)); }

  inCheck() { return this.pos.inCheck(); }

  findMove(input) {
    const legal = this.pos.legalMoves();
    if (typeof input === 'number') return legal.find((m) => m === input) ?? 0;
    if (typeof input === 'string') {
      const uci = legal.find((m) => this.pos.uci(m) === input);
      if (uci) return uci;
      const clean = cleanSan(input);
      return legal.find((m) => cleanSan(toSan(this.pos, m, legal)) === clean) ?? 0;
    }
    const from = typeof input.from === 'string' ? parseSquare(input.from) : input.from;
    const to = typeof input.to === 'string' ? parseSquare(input.to) : input.to;
    const promo = normalizePromo(input.promotion);
    const found = legal.filter((m) => moveFrom(m) === from && moveTo(m) === to && Boolean(m & POWER) === Boolean(input.power));
    if (!found.length) return 0;
    if (found.length === 1 && !movePromo(found[0])) return found[0];
    return found.find((m) => movePromo(m) === (promo || QUEEN)) ?? 0;
  }

  // Thực hiện nước đi. Nhận {from, to, promotion}, UCI ("e2e4") hoặc SAN ("Nf3"). Trả về mô tả nước đi hoặc null.
  move(input) {
    if (this.ended) return null;
    const m = this.findMove(input);
    if (!m) return null;
    const legal = this.pos.legalMoves();
    let san = toSan(this.pos, m, legal);
    const info = this.describe(m);
    info.before = this.pos.fen();
    this.pos.make(m);
    info.check = this.pos.inCheck();
    const replies = this.pos.hasLegalMove();
    info.mate = info.check && !replies;
    san += info.mate ? '#' : info.check ? '+' : '';
    info.san = san;
    info.after = this.pos.fen();
    this.history.push(info);
    this.keys.push(this.pos.repetitionKey());
    this.checkAutoEnd(replies);
    return info;
  }

  undo() {
    const last = this.history.pop();
    if (!last) return null;
    this.pos.unmake();
    this.keys.pop();
    this.ended = null;
    return last;
  }

  repetitions() {
    const k = this.keys[this.keys.length - 1];
    let n = 0;
    for (const x of this.keys) if (x === k) n++;
    return n;
  }

  // Các trường hợp ván cờ tự động kết thúc (Điều 5.1, 5.2, 9.6).
  checkAutoEnd(hasReply = this.pos.hasLegalMove()) {
    if (this.ended) return;
    const side = this.pos.side;
    if (!hasReply) {
      if (this.pos.inCheck()) this.finish(side === WHITE ? '0-1' : '1-0', 'checkmate');
      else this.finish('1/2-1/2', 'stalemate');
    } else if (this.isDeadPosition()) this.finish('1/2-1/2', 'insufficient');
    else if (this.repetitions() >= 5) this.finish('1/2-1/2', 'fivefold');
    else if (this.pos.half >= 150) this.finish('1/2-1/2', 'seventyfive');
  }

  // Người đến lượt có quyền yêu cầu hòa (Điều 9.2 và 9.3) không. Trả về 'threefold' | 'fifty' | null.
  drawClaim() {
    if (this.ended) return null;
    if (this.repetitions() >= 3) return 'threefold';
    if (this.pos.half >= 100) return 'fifty';
    return null;
  }

  claimDraw() {
    const reason = this.drawClaim();
    if (!reason) return false;
    this.finish('1/2-1/2', reason);
    return true;
  }

  agreeDraw() { this.finish('1/2-1/2', 'agreement'); }

  resign(color, reason = 'resign') {
    // Điều 5.1.2: bên kia không thể chiếu hết bằng bất kỳ chuỗi nước hợp lệ nào thì ván cờ hòa.
    if (!this.canMate(color ^ 1)) this.finish('1/2-1/2', 'insufficient');
    else this.finish(color === WHITE ? '0-1' : '1-0', reason);
  }

  // Điều 6.9: hết giờ thì thua, trừ khi đối thủ không thể chiếu hết.
  flag(color) {
    if (!this.canMate(color ^ 1)) this.finish('1/2-1/2', 'timeoutDraw');
    else this.finish(color === WHITE ? '0-1' : '1-0', 'timeout');
  }

  finish(result, reason) {
    if (this.ended) return;
    this.ended = { result, reason, winner: result === '1-0' ? WHITE : result === '0-1' ? BLACK : null };
  }

  material(color) {
    const c = [0, 0, 0, 0, 0, 0, 0];
    let light = 0;
    let dark = 0;
    for (const p of this.pieces()) {
      if (p.color !== color) continue;
      c[p.type]++;
      if (p.type === BISHOP) isLightSquare(p.square) ? light++ : dark++;
    }
    return { counts: c, light, dark };
  }

  // Bên `color` có còn khả năng chiếu hết theo lý thuyết không.
  canMate(color) {
    const me = this.material(color);
    const op = this.material(color ^ 1);
    if (me.counts[PAWN] || me.counts[ROOK] || me.counts[QUEEN]) return true;
    if (me.counts[KNIGHT]) {
      const mine = me.counts[KNIGHT] + me.counts[BISHOP];
      return mine > 1 || op.counts[PAWN] + op.counts[KNIGHT] + op.counts[BISHOP] + op.counts[ROOK] > 0;
    }
    if (me.counts[BISHOP]) {
      const sameColour = me.light + op.light === 0 || me.dark + op.dark === 0;
      const others = me.counts[PAWN] + op.counts[PAWN] + me.counts[KNIGHT] + op.counts[KNIGHT];
      return !sameColour || others > 0;
    }
    return false;
  }

  isDeadPosition() { return !this.canMate(WHITE) && !this.canMate(BLACK); }

  // Quân đã bị ăn của mỗi màu, xếp theo giá trị tăng dần.
  captured() {
    const out = [[], []];
    for (const h of this.history) if (h.captured) out[h.color ^ 1].push(h.captured);
    out[0].sort((a, b) => a - b);
    out[1].sort((a, b) => a - b);
    return out;
  }

  pgn(tags = {}) {
    const result = this.ended ? this.ended.result : '*';
    const head = {
      Event: 'Chiếu Bí', Site: '?', Date: '????.??.??', Round: '-', White: '?', Black: '?', ...tags, Result: result,
    };
    if (this.startFen !== START_FEN) { head.SetUp = '1'; head.FEN = this.startFen; }
    let out = '';
    for (const [k, v] of Object.entries(head)) out += `[${k} "${String(v).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]\n`;
    const parts = this.startFen.split(' ');
    let num = parseInt(parts[5] ?? '1', 10) || 1;
    let white = parts[1] === 'w';
    const tokens = [];
    this.history.forEach((h, i) => {
      if (white) tokens.push(`${num}.`);
      else if (i === 0) tokens.push(`${num}...`);
      tokens.push(h.san);
      if (!white) num++;
      white = !white;
    });
    tokens.push(result);
    let line = '';
    out += '\n';
    for (const t of tokens) {
      if (line.length + t.length + 1 > 80) { out += `${line}\n`; line = t; } else line += (line ? ' ' : '') + t;
    }
    return `${out}${line}\n`;
  }

  // Danh sách nước đi dạng UCI, dùng để lưu và đồng bộ.
  uciList() { return this.history.map((h) => h.uci); }

  static fromUci(list, fen = START_FEN) {
    const g = new Game(fen);
    for (const u of list) if (!g.move(u)) throw new Error(`Nước đi không hợp lệ: ${u}`);
    return g;
  }
}

function describe(m, uci) {
  const flags = moveFlags(m);
  const piece = movePiece(m);
  const to = moveTo(m);
  const color = pieceColor(piece);
  const info = {
    code: m,
    uci,
    from: moveFrom(m),
    to,
    fromName: squareName(moveFrom(m)),
    toName: squareName(to),
    type: pieceType(piece),
    color,
    captured: moveCaptured(m) ? pieceType(moveCaptured(m)) : 0,
    promotion: movePromo(m),
    castle: flags & FLAG_CASTLE ? (to > moveFrom(m) ? 'K' : 'Q') : '',
    enPassant: Boolean(flags & FLAG_EP),
    power: Boolean(m & POWER),
  };
  // Ô thật sự có quân bị ăn (khác ô đến khi bắt tốt qua đường).
  info.captureSquare = info.captured ? (info.enPassant ? (color === WHITE ? to - 16 : to + 16) : to) : -1;
  return info;
}

function normalizePromo(p) {
  if (!p) return 0;
  if (typeof p === 'number') return p;
  return { q: QUEEN, r: ROOK, b: BISHOP, n: KNIGHT }[String(p).toLowerCase()] ?? 0;
}

const cleanSan = (s) => s.replace(/[+#?!=]/g, '').replace(/0/g, 'O').trim();

// Ký hiệu đại số rút gọn (Phụ lục C của Luật FIDE), chưa gồm dấu + hoặc #.
export function toSan(pos, m, legal = pos.legalMoves()) { return sanOf(pos, m, legal) + (pos.uci(m).match(/@\w+/)?.[0] ?? ''); }
function sanOf(pos, m, legal) {
  const flags = moveFlags(m);
  const from = moveFrom(m);
  const to = moveTo(m);
  if (flags & FLAG_CASTLE) return to > from ? 'O-O' : 'O-O-O';
  const type = pieceType(movePiece(m));
  const capture = moveCaptured(m) ? 'x' : '';
  // Nước bằng năng lực ghi đủ ô đi và ô đến, có dấu * ở đầu.
  if (m & POWER) return `*${type === PAWN ? '' : TYPE_LETTERS[type]}${squareName(from)}${capture || '-'}${squareName(to)}`;
  if (type === PAWN) {
    const promo = movePromo(m) ? `=${TYPE_LETTERS[movePromo(m)]}` : '';
    return (capture ? 'abcdefgh'[fileOf(from)] + capture : '') + squareName(to) + promo;
  }
  let dis = '';
  if (type !== KING) {
    const rivals = legal.filter((x) => x !== m && moveTo(x) === to && movePiece(x) === movePiece(m) && moveFrom(x) !== from && !(x & POWER));
    if (rivals.length) {
      const sameFile = rivals.some((x) => fileOf(moveFrom(x)) === fileOf(from));
      const sameRank = rivals.some((x) => rankOf(moveFrom(x)) === rankOf(from));
      if (!sameFile) dis = 'abcdefgh'[fileOf(from)];
      else if (!sameRank) dis = String(rankOf(from) + 1);
      else dis = squareName(from);
    }
  }
  return TYPE_LETTERS[type] + dis + capture + squareName(to);
}

// Đọc phần nước đi của PGN thành danh sách SAN (bỏ chú thích, biến phụ, số thứ tự).
export function parsePgnMoves(pgn) {
  let body = pgn.replace(/^\s*\[[^\]]*\]\s*$/gm, ' ');
  body = body.replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ').replace(/\$\d+/g, ' ');
  let prev;
  do { prev = body; body = body.replace(/\([^()]*\)/g, ' '); } while (body !== prev);
  return body.split(/\s+/).map((t) => t.replace(/^\d+\.+/, '')).filter((t) => t && !/^(\d+\.*|1-0|0-1|1\/2-1\/2|\*)$/.test(t));
}

export { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, START_FEN, squareName, parseSquare, fileOf, rankOf };
