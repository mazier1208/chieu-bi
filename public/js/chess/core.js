// Lõi bàn cờ: biểu diễn 0x88, sinh nước đi, thực hiện / hoàn tác nước đi, băm Zobrist.
// Dùng chung cho giao diện, AI (Web Worker) và máy chủ, nên không phụ thuộc gì vào DOM hay Node.

export const WHITE = 0;
export const BLACK = 1;

export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// Quân trắng: 1..6, quân đen: 9..14 (bit 3 là màu).
export const pieceColor = (p) => p >> 3;
export const pieceType = (p) => p & 7;
export const makePiece = (color, type) => (color << 3) | type;

const PIECE_CHARS = '.PNBRQK..pnbrqk';
export const pieceToChar = (p) => PIECE_CHARS[p];
export const TYPE_LETTERS = ['', 'P', 'N', 'B', 'R', 'Q', 'K'];
const CHAR_TO_PIECE = {};
for (let i = 1; i < PIECE_CHARS.length; i++) if (PIECE_CHARS[i] !== '.') CHAR_TO_PIECE[PIECE_CHARS[i]] = i;

// Ô 0x88: rank * 16 + file, a1 = 0, h8 = 119.
export const sq = (file, rank) => (rank << 4) | file;
export const fileOf = (s) => s & 7;
export const rankOf = (s) => s >> 4;
export const squareName = (s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
export function parseSquare(name) {
  const f = name.charCodeAt(0) - 97;
  const r = name.charCodeAt(1) - 49;
  if (name.length !== 2 || f < 0 || f > 7 || r < 0 || r > 7) return -1;
  return (r << 4) | f;
}

// Nước đi gói trong một số nguyên:
// bit 0-6 ô đi, 7-13 ô đến, 14-17 quân bị ăn, 18-20 loại quân phong cấp, 21-23 cờ, 24-27 quân di chuyển.
export const FLAG_EP = 1;
export const FLAG_CASTLE = 2;
export const FLAG_DOUBLE = 4;
export const moveFrom = (m) => m & 127;
export const moveTo = (m) => (m >> 7) & 127;
export const moveCaptured = (m) => (m >> 14) & 15;
export const movePromo = (m) => (m >> 18) & 7;
export const moveFlags = (m) => (m >> 21) & 7;
export const movePiece = (m) => (m >> 24) & 15;
// Bit 28: nước đi bằng năng lực của một chế độ đặc biệt. Cờ thường không bao giờ bật bit này.
export const POWER = 1 << 28;
export const enc = (from, to, piece, captured, promo, flags) =>
  from | (to << 7) | (captured << 14) | (promo << 18) | (flags << 21) | (piece << 24);

export const CASTLE_WK = 1;
export const CASTLE_WQ = 2;
export const CASTLE_BK = 4;
export const CASTLE_BQ = 8;

const KNIGHT_STEPS = [33, 31, 18, 14, -33, -31, -18, -14];
const BISHOP_STEPS = [17, 15, -17, -15];
const ROOK_STEPS = [16, 1, -16, -1];
const KING_STEPS = [17, 16, 15, 1, -17, -16, -15, -1];

// Bảng tra nhanh: với hiệu hai ô (cộng 119), những loại quân nào có thể tấn công theo hướng đó, và bước đi.
const ATTACKS = new Uint8Array(239);
const RAYS = new Int8Array(239);
for (const s of KNIGHT_STEPS) ATTACKS[s + 119] |= 1 << KNIGHT;
for (const s of KING_STEPS) ATTACKS[s + 119] |= 1 << KING;
for (const s of BISHOP_STEPS) for (let i = 1; i < 8; i++) {
  ATTACKS[s * i + 119] |= (1 << BISHOP) | (1 << QUEEN);
  RAYS[s * i + 119] = s;
}
for (const s of ROOK_STEPS) for (let i = 1; i < 8; i++) {
  ATTACKS[s * i + 119] |= (1 << ROOK) | (1 << QUEEN);
  RAYS[s * i + 119] = s;
}

// Quyền nhập thành bị mất khi có quân rời hoặc đến các ô này.
const CASTLE_MASK = new Uint8Array(128).fill(15);
CASTLE_MASK[0x00] = 15 & ~CASTLE_WQ;
CASTLE_MASK[0x04] = 15 & ~(CASTLE_WK | CASTLE_WQ);
CASTLE_MASK[0x07] = 15 & ~CASTLE_WK;
CASTLE_MASK[0x70] = 15 & ~CASTLE_BQ;
CASTLE_MASK[0x74] = 15 & ~(CASTLE_BK | CASTLE_BQ);
CASTLE_MASK[0x77] = 15 & ~CASTLE_BK;

// Zobrist với bộ sinh ngẫu nhiên cố định để kết quả luôn lặp lại được.
let seed = 0x9e3779b9;
function rand32() {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return (t ^ (t >>> 14)) | 0;
}
export const Z_LO = new Int32Array(16 * 128);
export const Z_HI = new Int32Array(16 * 128);
for (let i = 0; i < Z_LO.length; i++) { Z_LO[i] = rand32(); Z_HI[i] = rand32(); }
export const Z_SIDE_LO = rand32();
export const Z_SIDE_HI = rand32();
const Z_CASTLE_LO = new Int32Array(16);
const Z_CASTLE_HI = new Int32Array(16);
for (let i = 0; i < 16; i++) { Z_CASTLE_LO[i] = rand32(); Z_CASTLE_HI[i] = rand32(); }
const Z_EP_LO = new Int32Array(8);
const Z_EP_HI = new Int32Array(8);
for (let i = 0; i < 8; i++) { Z_EP_LO[i] = rand32(); Z_EP_HI[i] = rand32(); }

const MAX_PLY = 2048;

export class Position {
  constructor(fen = START_FEN) {
    this.board = new Uint8Array(128);
    // Danh sách quân theo màu: list[color * 32 + i] = ô, index[ô] = i. Chừa dư chỗ cho chế độ có quân xuất hiện thêm.
    this.list = new Uint8Array(64);
    this.index = new Uint8Array(128);
    this.count = new Uint8Array(2);
    this.king = new Uint8Array(2);
    this.side = WHITE;
    this.castling = 0;
    this.ep = -1;
    this.half = 0;
    this.full = 1;
    this.lo = 0;
    this.hi = 0;
    this.ply = 0;
    // Ngăn xếp hoàn tác.
    this.hMove = new Int32Array(MAX_PLY);
    this.hCastling = new Uint8Array(MAX_PLY);
    this.hEp = new Int8Array(MAX_PLY);
    this.hHalf = new Uint16Array(MAX_PLY);
    this.hLo = new Int32Array(MAX_PLY);
    this.hHi = new Int32Array(MAX_PLY);
    this.load(fen);
  }

  clear() {
    this.board.fill(0);
    this.list.fill(0);
    this.index.fill(0);
    this.count.fill(0);
    this.king.fill(255);
    this.side = WHITE;
    this.castling = 0;
    this.ep = -1;
    this.half = 0;
    this.full = 1;
    this.lo = 0;
    this.hi = 0;
    this.ply = 0;
  }

  put(s, piece) {
    const c = piece >> 3;
    this.board[s] = piece;
    const i = this.count[c]++;
    this.list[(c << 5) | i] = s;
    this.index[s] = i;
    if ((piece & 7) === KING) this.king[c] = s;
    this.lo ^= Z_LO[(piece << 7) | s];
    this.hi ^= Z_HI[(piece << 7) | s];
  }

  lift(s) {
    const piece = this.board[s];
    const c = piece >> 3;
    this.board[s] = 0;
    const i = this.index[s];
    const last = --this.count[c];
    const moved = this.list[(c << 5) | last];
    this.list[(c << 5) | i] = moved;
    this.index[moved] = i;
    this.lo ^= Z_LO[(piece << 7) | s];
    this.hi ^= Z_HI[(piece << 7) | s];
    return piece;
  }

  shift(from, to) {
    const piece = this.board[from];
    const c = piece >> 3;
    const i = this.index[from];
    this.board[from] = 0;
    this.board[to] = piece;
    this.list[(c << 5) | i] = to;
    this.index[to] = i;
    if ((piece & 7) === KING) this.king[c] = to;
    const a = (piece << 7) | from;
    const b = (piece << 7) | to;
    this.lo ^= Z_LO[a] ^ Z_LO[b];
    this.hi ^= Z_HI[a] ^ Z_HI[b];
  }

  // Nạp thế cờ từ FEN. Ném lỗi nếu FEN sai hoặc thế cờ không hợp lệ.
  load(fen) {
    const parts = String(fen).trim().split(/\s+/);
    if (parts.length < 4) throw new Error('FEN thiếu trường dữ liệu');
    const rows = parts[0].split('/');
    if (rows.length !== 8) throw new Error('FEN phải có 8 hàng');
    this.clear();
    for (let r = 0; r < 8; r++) {
      let f = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') { f += ch.charCodeAt(0) - 48; continue; }
        const piece = CHAR_TO_PIECE[ch];
        if (!piece || f > 7) throw new Error('FEN có ký tự quân cờ không hợp lệ');
        if ((piece & 7) === PAWN && (r === 0 || r === 7)) throw new Error('Tốt không thể ở hàng cuối');
        if (this.count[piece >> 3] >= this.limit) throw new Error('Quá nhiều quân');
        if ((piece & 7) === KING && this.king[piece >> 3] !== 255) throw new Error('Mỗi bên chỉ có một Vua');
        this.put(sq(f, 7 - r), piece);
        f++;
      }
      if (f !== 8) throw new Error('Mỗi hàng của FEN phải đủ 8 ô');
    }
    if (this.king[0] === 255 || this.king[1] === 255) throw new Error('Mỗi bên phải có đúng một Vua');
    if (parts[1] !== 'w' && parts[1] !== 'b') throw new Error('FEN sai lượt đi');
    this.side = parts[1] === 'w' ? WHITE : BLACK;
    let cr = 0;
    if (parts[2] !== '-') {
      if (!/^[KQkq]{1,4}$/.test(parts[2])) throw new Error('FEN sai quyền nhập thành');
      if (parts[2].includes('K')) cr |= CASTLE_WK;
      if (parts[2].includes('Q')) cr |= CASTLE_WQ;
      if (parts[2].includes('k')) cr |= CASTLE_BK;
      if (parts[2].includes('q')) cr |= CASTLE_BQ;
    }
    // Bỏ quyền nhập thành không khớp với vị trí Vua và Xe.
    const b = this.board;
    if (b[0x04] !== 6 || b[0x07] !== 4) cr &= ~CASTLE_WK;
    if (b[0x04] !== 6 || b[0x00] !== 4) cr &= ~CASTLE_WQ;
    if (b[0x74] !== 14 || b[0x77] !== 12) cr &= ~CASTLE_BK;
    if (b[0x74] !== 14 || b[0x70] !== 12) cr &= ~CASTLE_BQ;
    this.castling = cr;
    if (parts[3] !== '-') {
      const e = parseSquare(parts[3]);
      if (e < 0) throw new Error('FEN sai ô bắt tốt qua đường');
      if (this.epUsable(e, this.side)) this.ep = e;
    }
    this.half = Math.max(0, parseInt(parts[4] ?? '0', 10) || 0);
    this.full = Math.max(1, parseInt(parts[5] ?? '1', 10) || 1);
    if (this.side === BLACK) { this.lo ^= Z_SIDE_LO; this.hi ^= Z_SIDE_HI; }
    this.lo ^= Z_CASTLE_LO[cr];
    this.hi ^= Z_CASTLE_HI[cr];
    if (this.ep >= 0) { this.lo ^= Z_EP_LO[this.ep & 7]; this.hi ^= Z_EP_HI[this.ep & 7]; }
    if (this.attacked(this.king[this.side ^ 1], this.side)) throw new Error('Bên vừa đi đang để Vua bị chiếu');
    return this;
  }

  fen() {
    let out = '';
    for (let r = 7; r >= 0; r--) {
      let empty = 0;
      for (let f = 0; f < 8; f++) {
        const p = this.board[(r << 4) | f];
        if (!p) { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        out += PIECE_CHARS[p];
      }
      if (empty) out += empty;
      if (r) out += '/';
    }
    const c = this.castling;
    const cr = (c & 1 ? 'K' : '') + (c & 2 ? 'Q' : '') + (c & 4 ? 'k' : '') + (c & 8 ? 'q' : '');
    return `${out} ${this.side ? 'b' : 'w'} ${cr || '-'} ${this.ep >= 0 ? squareName(this.ep) : '-'} ${this.half} ${this.full}`;
  }

  // Có tốt nào của `side` đứng cạnh để bắt qua đường tại ô `e` không (giả hợp lệ).
  epUsable(e, side) {
    const r = e >> 4;
    if (r !== (side === WHITE ? 5 : 2)) return false;
    const pawn = makePiece(side, PAWN);
    const victimSq = side === WHITE ? e - 16 : e + 16;
    if (this.board[e] || this.board[victimSq] !== makePiece(side ^ 1, PAWN)) return false;
    const a = victimSq - 1;
    const c = victimSq + 1;
    return (!(a & 0x88) && this.board[a] === pawn) || (!(c & 0x88) && this.board[c] === pawn);
  }

  // Ô `s` có bị bên `by` tấn công không.
  attacked(s, by) {
    const { board, list, count } = this;
    const base = by << 5;
    for (let i = count[by] - 1; i >= 0; i--) {
      const from = list[base | i];
      const d = s - from + 119;
      const mask = ATTACKS[d];
      const type = board[from] & 7;
      if (type === PAWN) {
        const diff = s - from;
        if (by === WHITE ? (diff === 15 || diff === 17) : (diff === -15 || diff === -17)) return true;
        continue;
      }
      if (!(mask & (1 << type))) continue;
      if (type === KNIGHT || type === KING) return true;
      const step = RAYS[d];
      let t = from + step;
      while (t !== s && !board[t]) t += step;
      if (t === s) return true;
    }
    return false;
  }

  // Liệt kê các ô đang tấn công ô `s` của bên `by`.
  attackersOf(s, by) {
    const out = [];
    const { board, list, count } = this;
    for (let i = 0; i < count[by]; i++) {
      const from = list[(by << 5) | i];
      const type = board[from] & 7;
      const diff = s - from;
      if (type === PAWN) {
        if (by === WHITE ? (diff === 15 || diff === 17) : (diff === -15 || diff === -17)) out.push(from);
        continue;
      }
      if (!(ATTACKS[diff + 119] & (1 << type))) continue;
      if (type === KNIGHT || type === KING) { out.push(from); continue; }
      const step = RAYS[diff + 119];
      let t = from + step;
      while (t !== s && !board[t]) t += step;
      if (t === s) out.push(from);
    }
    return out;
  }

  inCheck(side = this.side) {
    return this.attacked(this.king[side], side ^ 1);
  }

  // Sinh nước đi giả hợp lệ vào mảng `out` từ vị trí `n`, trả về vị trí cuối.
  // capturesOnly: chỉ sinh nước ăn quân và phong Hậu (cho tìm kiếm tĩnh của AI).
  generate(out, n = 0, capturesOnly = false) {
    const { board, list, count, side } = this;
    const them = side ^ 1;
    const base = side << 5;
    const fwd = side === WHITE ? 16 : -16;
    const startRank = side === WHITE ? 1 : 6;
    const promoRank = side === WHITE ? 7 : 0;
    for (let i = 0; i < count[side]; i++) {
      const from = list[base | i];
      const piece = board[from];
      const type = piece & 7;
      if (type === PAWN) {
        let to = from + fwd;
        if (!board[to]) {
          if (to >> 4 === promoRank) {
            out[n++] = enc(from, to, piece, 0, QUEEN, 0);
            if (!capturesOnly) {
              out[n++] = enc(from, to, piece, 0, KNIGHT, 0);
              out[n++] = enc(from, to, piece, 0, ROOK, 0);
              out[n++] = enc(from, to, piece, 0, BISHOP, 0);
            }
          } else if (!capturesOnly) {
            out[n++] = enc(from, to, piece, 0, 0, 0);
            if (from >> 4 === startRank && !board[to + fwd]) out[n++] = enc(from, to + fwd, piece, 0, 0, FLAG_DOUBLE);
          }
        }
        for (let k = -1; k <= 1; k += 2) {
          to = from + fwd + k;
          if (to & 0x88) continue;
          const target = board[to];
          if (target) {
            if (target >> 3 !== them) continue;
            if (to >> 4 === promoRank) {
              out[n++] = enc(from, to, piece, target, QUEEN, 0);
              if (!capturesOnly) {
                out[n++] = enc(from, to, piece, target, KNIGHT, 0);
                out[n++] = enc(from, to, piece, target, ROOK, 0);
                out[n++] = enc(from, to, piece, target, BISHOP, 0);
              }
            } else out[n++] = enc(from, to, piece, target, 0, 0);
          } else if (to === this.ep) {
            out[n++] = enc(from, to, piece, makePiece(them, PAWN), 0, FLAG_EP);
          }
        }
        continue;
      }
      if (type === KNIGHT || type === KING) {
        const steps = type === KNIGHT ? KNIGHT_STEPS : KING_STEPS;
        for (let k = 0; k < 8; k++) {
          const to = from + steps[k];
          if (to & 0x88) continue;
          const target = board[to];
          if (target) {
            if (target >> 3 === them) out[n++] = enc(from, to, piece, target, 0, 0);
          } else if (!capturesOnly) out[n++] = enc(from, to, piece, 0, 0, 0);
        }
        if (type === KING && !capturesOnly && this.castling) n = this.generateCastling(out, n, from, piece);
        continue;
      }
      if (type !== ROOK) for (let k = 0; k < 4; k++) {
        const step = BISHOP_STEPS[k];
        for (let to = from + step; !(to & 0x88); to += step) {
          const target = board[to];
          if (target) {
            if (target >> 3 === them) out[n++] = enc(from, to, piece, target, 0, 0);
            break;
          }
          if (!capturesOnly) out[n++] = enc(from, to, piece, 0, 0, 0);
        }
      }
      if (type !== BISHOP) for (let k = 0; k < 4; k++) {
        const step = ROOK_STEPS[k];
        for (let to = from + step; !(to & 0x88); to += step) {
          const target = board[to];
          if (target) {
            if (target >> 3 === them) out[n++] = enc(from, to, piece, target, 0, 0);
            break;
          }
          if (!capturesOnly) out[n++] = enc(from, to, piece, 0, 0, 0);
        }
      }
    }
    return n;
  }

  // Điều 3.8.2 Luật FIDE: Vua không đang bị chiếu, không đi qua hay đến ô bị tấn công, giữa Vua và Xe trống.
  generateCastling(out, n, from, piece) {
    const { board, side } = this;
    const them = side ^ 1;
    const kRight = side === WHITE ? CASTLE_WK : CASTLE_BK;
    const qRight = side === WHITE ? CASTLE_WQ : CASTLE_BQ;
    if (!(this.castling & (kRight | qRight))) return n;
    if (this.attacked(from, them)) return n;
    if (this.castling & kRight && !board[from + 1] && !board[from + 2] && !this.attacked(from + 1, them)) {
      out[n++] = enc(from, from + 2, piece, 0, 0, FLAG_CASTLE);
    }
    if (this.castling & qRight && !board[from - 1] && !board[from - 2] && !board[from - 3] && !this.attacked(from - 1, them)) {
      out[n++] = enc(from, from - 2, piece, 0, 0, FLAG_CASTLE);
    }
    return n;
  }

  // Số quân tối đa mỗi bên khi đọc FEN.
  get limit() { return 16; }
  // Tên nước đi để lưu và gửi đi. Chế độ đặc biệt có thể nối thêm phần của mình.
  uci(m) { return moveToUci(m); }

  // Thực hiện nước đi. Trả về false (và tự hoàn tác) nếu để Vua mình bị chiếu.
  make(m) {
    const h = this.ply++;
    this.hMove[h] = m;
    this.hCastling[h] = this.castling;
    this.hEp[h] = this.ep;
    this.hHalf[h] = this.half;
    this.hLo[h] = this.lo;
    this.hHi[h] = this.hi;
    const from = m & 127;
    const to = (m >> 7) & 127;
    const captured = (m >> 14) & 15;
    const promo = (m >> 18) & 7;
    const flags = (m >> 21) & 7;
    const side = this.side;
    const piece = this.board[from];
    if (this.ep >= 0) {
      this.lo ^= Z_EP_LO[this.ep & 7];
      this.hi ^= Z_EP_HI[this.ep & 7];
      this.ep = -1;
    }
    if (captured) this.lift(flags & FLAG_EP ? (side === WHITE ? to - 16 : to + 16) : to);
    if (promo) {
      this.lift(from);
      this.put(to, makePiece(side, promo));
    } else {
      this.shift(from, to);
      if (flags & FLAG_CASTLE) {
        if (to > from) this.shift(from + 3, from + 1);
        else this.shift(from - 4, from - 1);
      }
    }
    const cr = this.castling & CASTLE_MASK[from] & CASTLE_MASK[to];
    if (cr !== this.castling) {
      this.lo ^= Z_CASTLE_LO[this.castling] ^ Z_CASTLE_LO[cr];
      this.hi ^= Z_CASTLE_HI[this.castling] ^ Z_CASTLE_HI[cr];
      this.castling = cr;
    }
    this.half = captured || (piece & 7) === PAWN ? 0 : this.half + 1;
    if (side === BLACK) this.full++;
    this.side = side ^ 1;
    this.lo ^= Z_SIDE_LO;
    this.hi ^= Z_SIDE_HI;
    if (flags & FLAG_DOUBLE) {
      const e = (from + to) >> 1;
      if (this.epUsable(e, side ^ 1)) {
        this.ep = e;
        this.lo ^= Z_EP_LO[e & 7];
        this.hi ^= Z_EP_HI[e & 7];
      }
    }
    if (this.attacked(this.king[side], side ^ 1)) {
      this.unmake();
      return false;
    }
    return true;
  }

  unmake() {
    const h = --this.ply;
    const m = this.hMove[h];
    const from = m & 127;
    const to = (m >> 7) & 127;
    const captured = (m >> 14) & 15;
    const promo = (m >> 18) & 7;
    const flags = (m >> 21) & 7;
    const side = this.side ^ 1;
    if (promo) {
      this.lift(to);
      this.put(from, makePiece(side, PAWN));
    } else {
      this.shift(to, from);
      if (flags & FLAG_CASTLE) {
        if (to > from) this.shift(from + 1, from + 3);
        else this.shift(from - 1, from - 4);
      }
    }
    if (captured) this.put(flags & FLAG_EP ? (side === WHITE ? to - 16 : to + 16) : to, captured);
    this.side = side;
    if (side === BLACK) this.full--;
    this.castling = this.hCastling[h];
    this.ep = this.hEp[h];
    this.half = this.hHalf[h];
    this.lo = this.hLo[h];
    this.hi = this.hHi[h];
    return m;
  }

  // Nước "bỏ lượt" dùng trong tìm kiếm của AI.
  makeNull() {
    const h = this.ply++;
    this.hMove[h] = 0;
    this.hCastling[h] = this.castling;
    this.hEp[h] = this.ep;
    this.hHalf[h] = this.half;
    this.hLo[h] = this.lo;
    this.hHi[h] = this.hi;
    if (this.ep >= 0) {
      this.lo ^= Z_EP_LO[this.ep & 7];
      this.hi ^= Z_EP_HI[this.ep & 7];
      this.ep = -1;
    }
    this.half++;
    this.side ^= 1;
    this.lo ^= Z_SIDE_LO;
    this.hi ^= Z_SIDE_HI;
  }

  unmakeNull() {
    const h = --this.ply;
    this.side ^= 1;
    this.ep = this.hEp[h];
    this.half = this.hHalf[h];
    this.lo = this.hLo[h];
    this.hi = this.hHi[h];
  }

  // Toàn bộ nước đi hợp lệ.
  legalMoves() {
    const out = [];
    const n = this.generate(out, 0, false);
    const legal = [];
    for (let i = 0; i < n; i++) if (this.make(out[i])) { this.unmake(); legal.push(out[i]); }
    return legal;
  }

  hasLegalMove() {
    const out = [];
    const n = this.generate(out, 0, false);
    for (let i = 0; i < n; i++) if (this.make(out[i])) { this.unmake(); return true; }
    return false;
  }

  perft(depth) {
    if (depth === 0) return 1;
    const out = [];
    const n = this.generate(out, 0, false);
    let nodes = 0;
    for (let i = 0; i < n; i++) {
      if (!this.make(out[i])) continue;
      nodes += depth === 1 ? 1 : this.perft(depth - 1);
      this.unmake();
    }
    return nodes;
  }

  // Khóa thế cờ để đếm lặp lại theo Điều 9.2.3: chỉ tính quyền bắt tốt qua đường khi thực sự bắt được hợp lệ.
  repetitionKey() {
    const f = this.fen().split(' ');
    let ep = '-';
    if (this.ep >= 0) {
      const legal = this.legalMoves().some((m) => moveFlags(m) & FLAG_EP);
      if (legal) ep = f[3];
    }
    return `${f[0]} ${f[1]} ${f[2]} ${ep}`;
  }
}

export const moveToUci = (m) =>
  (m & POWER ? 'pw:' : '') + squareName(moveFrom(m)) + squareName(moveTo(m)) + (movePromo(m) ? TYPE_LETTERS[movePromo(m)].toLowerCase() : '');
