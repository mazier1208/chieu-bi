// Biến cố của 81 nạn từ chương 2: lửa, gió, bùn nước, bè, tay áo càn khôn, ba đảo, ba ngọn núi, hồ lô... Mỗi luật là một mục trong EFFECTS:
// ban: nước nào bị cấm; after: việc xảy ra sau mỗi lượt. Việc đổi quân trên bàn đi qua p.cut, p.add, p.slide để hoãn lại được.
// Không biến cố nào được để Vua của bên vừa đi bị chiếu: gặp thì bỏ qua hoặc đợi lượt sau.
import { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, makePiece, parseSquare } from '../chess/core.js';

export const NONE = 127; // không có quân
export const near = (a, b) => Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4)));
// Các ô nhớ riêng của biến cố, chụp lại sau mỗi lượt. Từ chương 4, mỗi màn tự dùng 18 ô đầu; phần sau là quân được theo dõi, quân bị đánh dấu, quân bị khóa và quân tạm rời bàn.
export const X = { LIVES: 0, MASK: 1, JOIN: 2, UNTIL: 3, RAFT: 4, OUT: 7, DUE: 8, STATUES: 9, STUCK: 10, SUNK: 12, PEAKS: 13, SEEN: 14, CARRY: 15, TWIN: 16, STRUCK: 17, TRACK: 18, FLAG: 26, HOLD: 28, OUTS: 34, SIZE: 37 };
// Mã việc trong sổ ghi, đổi thành sự kiện cho giao diện ở modes/nan81.js.
export const OP = { BURN: 1, BLOW: 2, SINK: 3, SUCK: 4, BACK: 5, RESPAWN: 6, LEAVE: 7, JOIN: 8, HOME: 9, HOP: 10, COME: 11 };
export const FIRE = 3; export const GUST = 3; export const SLEEVE = 4; export const LOCK = 6; export const CHANT = 4; export const CALL = 3; export const AWAY = 8;
export const CALLS = [ROOK, KNIGHT, BISHOP, QUEEN]; // thứ tự hồ lô gọi tên
// Loại quân bị gọi ở nước thứ n của Trắng, 0 là không gọi.
export const callAt = (n) => (n > 0 && n % CALL === 0 ? CALLS[(n / CALL - 1) % CALLS.length] : 0);
// Ngộ Không đang bị niệm chú: không đi, không ngắm ô nào.
export const chanted = (p) => p.ex[X.UNTIL] > p.turnNo && Boolean(p.law.bones || p.law.twins);
const BY_FILE = [0, 1, 2, 3, 4, 5, 6, 7];
const all = (p, side) => Array.from(p.list.subarray(side << 5, (side << 5) + p.count[side])).sort((a, b) => a - b);

// Số cột đã cháy tính từ mỗi mép, sau n nước.
export const fireStage = (n) => Math.min(3, Math.floor(n / FIRE));
export const burning = (p, s) => { const f = s & 7; return Math.min(f, 7 - f) < fireStage(p.turnNo >> 1) && !(p.monkey !== NONE && near(s, p.monkey) <= 1); };
export const onRaft = (p, s) => p.ex[X.RAFT] === s + 1 || p.ex[X.RAFT + 1] === s + 1 || p.ex[X.RAFT + 2] === s + 1;
export const bit = (s) => ((s >> 4) << 3) | (s & 7);
export const isStuck = (p, s) => { const b = bit(s); return (p.ex[X.STUCK + (b >> 5)] >>> (b & 31) & 1) === 1; };
const setStuck = (p, s, on) => { const b = bit(s); const i = X.STUCK + (b >> 5); p.ex[i] = on ? p.ex[i] | (1 << (b & 31)) : p.ex[i] & ~(1 << (b & 31)); };
export const statueAt = (p, s) => { const i = p.statues.indexOf(s); return i >= 0 && (p.ex[X.STATUES] >> i & 1) === 1; };
export const locked = (p) => p.turnNo < p.ex[X.UNTIL];

export const EFFECTS = {
  // Lửa khép dần từ hai mép. Không ai bước vào ô đang cháy, trừ Ngộ Không.
  fire: {
    ban: (p, m) => m.from !== p.monkey && burning(p, m.to),
    after(p, m) { if (m.side === BLACK) for (const c of [BLACK, WHITE]) for (const s of all(p, c)) if ((p.board[s] & 7) !== KING && s !== p.monkey && burning(p, s)) { p.cut(OP.BURN, s); if (!p.safe()) p.undoOp(); } },
  },
  // Gió ngược: mọi quân Trắng có ô phía sau trống lùi 1 ô, tính theo bàn cờ trước khi gió thổi.
  wind: {
    after(p, m) {
      if (m.side !== BLACK || p.ex[X.UNTIL] || (p.turnNo >> 1) % GUST) return;
      const go = all(p, WHITE).filter((s) => { const t = p.board[s] & 7; return t !== KING && s >> 4 > (t === PAWN ? 1 : 0) && !p.board[s - 16]; });
      for (const s of go) { p.slide(OP.BLOW, s, s - 16); if (!p.safe()) p.undoOp(); }
    },
  },
  // Ngộ Không tới ô mời thì gió tắt, Hoàng Phong bị khóa 3 nước. Trước đó không ai ăn được hắn, nên hắn chỉ được ở hàng 5 trở lên.
  invite: {
    ban: (p, m) => (m.white ? m.cap && m.to === p.marks[0] && !p.ex[X.UNTIL] : m.from === p.marks[0] && (locked(p) || m.to >> 4 < 4)),
    after(p, m) { if (m.side === WHITE && !p.ex[X.UNTIL] && p.monkey === parseSquare(p.law.invite)) p.ex[X.UNTIL] = p.turnNo + LOCK; },
  },
  // Cải trang: Đen không nhận ra Ngộ Không cho tới khi ông ăn quân hoặc chiếu.
  disguise: {
    ban: (p, m) => !m.white && m.cap && m.to === p.monkey && p.ex[X.MASK] === 1,
    after(p, m) { if (m.side === WHITE && p.ex[X.MASK] && ((m.cap && m.to === p.monkey) || p.attackersOf(p.king[BLACK], WHITE).includes(p.monkey))) p.ex[X.MASK] = 0; },
  },
  // Bát Giới có 2 mạng: bị ăn lần đầu thì hiện lại ở hàng 8, tính từ cột h.
  lives: {
    after(p, m) {
      if (m.side !== WHITE || p.marks[0] !== NONE || p.ex[X.LIVES] < 2) return; p.ex[X.LIVES] = 1;
      for (let s = 0x77; s >= 0x70; s--) if (!p.board[s]) { p.add(OP.RESPAWN, s, makePiece(BLACK, ROOK)); if (p.safe()) { p.marks[0] = s; return; } p.undoOp(); }
    },
  },
  // Nước yếu: quân nào ở dưới nước mà lượt này không đi thì chìm. Long Mã đứng được, Vua Đen không xuống nước.
  weak: {
    ban: (p, m) => !m.white && m.type === KING && p.law.weak.includes(m.to >> 4),
    after(p, m) {
      for (const s of all(p, m.side)) {
        if (s === m.to || !p.law.weak.includes(s >> 4) || p.board[s] === makePiece(WHITE, KNIGHT)) continue;
        if ((p.board[s] & 7) === KING) { p.ex[X.SUNK] = 1; continue; } p.cut(OP.SINK, s); if (!p.safe()) p.undoOp();
      }
    },
  },
  // Đường Tăng đặt chân lên bè thì Sa Tăng (Tượng Đen) đổi phe.
  friend: {
    after(p) {
      const k = p.king[WHITE]; const s = p.marks[0]; if (p.ex[X.JOIN] || s === NONE || !onRaft(p, k)) return;
      p.cut(OP.LEAVE, s); p.add(OP.JOIN, s, makePiece(WHITE, BISHOP)); if (!p.safe()) { p.undoOp(); p.undoOp(); return; } p.ex[X.JOIN] = 1; p.marks[0] = NONE;
    },
  },
  // Bốn người đẹp đứng yên. Ai ăn thì bị khóa; Bát Giới chỉ cần còn nhìn thẳng vào một người khi hết lượt cũng bị trói.
  statues: {
    ban: (p, m) => (m.white ? isStuck(p, m.from) || (m.type === KING && statueAt(p, m.to)) : statueAt(p, m.from)),
    after(p, m) {
      if (m.side === BLACK) { if (m.cap && isStuck(p, m.to)) setStuck(p, m.to, false); return; }
      const i = p.statues.indexOf(m.to); if (m.cap && i >= 0 && p.ex[X.STATUES] >> i & 1) { p.ex[X.STATUES] &= ~(1 << i); setStuck(p, m.to, true); }
      const pig = p.marks[0]; if (pig !== NONE && !isStuck(p, pig) && p.statues.some((s) => statueAt(p, s) && p.attackersOf(s, WHITE).includes(pig))) setStuck(p, pig, true);
    },
  },
  // Tay áo càn khôn: cứ 4 nước hút quân Trắng đứng cao nhất, 3 nước sau trả về hàng 1 (Tốt về hàng 2).
  // Hút quân đó mà mở đường chiếu Vua Đen thì bỏ qua, hút quân kế tiếp.
  sleeve: {
    after(p, m) {
      if (m.side !== BLACK) return; const n = p.turnNo >> 1; const { ex } = p;
      if (ex[X.OUT] && n >= ex[X.DUE] >> 3) {
        const v = ex[X.OUT] & 15; const f = ex[X.DUE] & 7; const row = (v & 7) === PAWN ? 16 : 0;
        for (const c of [...BY_FILE].sort((a, b) => Math.abs(a - f) - Math.abs(b - f) || a - b)) { const s = row | c; if (p.board[s]) continue; p.add(OP.BACK, s, v); if (!p.safe()) { p.undoOp(); continue; } if (ex[X.OUT] & 16) p.monkey = s; ex[X.OUT] = ex[X.DUE] = 0; break; }
      }
      if (ex[X.OUT] || n % SLEEVE) return;
      for (const s of all(p, WHITE).sort((a, b) => (b >> 4) - (a >> 4) || a - b)) {
        const v = p.board[s]; if ((v & 7) === KING) continue; p.cut(OP.SUCK, s); if (!p.safe()) { p.undoOp(); continue; }
        ex[X.OUT] = v | (s === p.monkey ? 16 : 0); ex[X.DUE] = ((n + 3) << 3) | (s & 7); if (s === p.monkey) p.monkey = NONE; return;
      }
    },
  },
  // Ba đảo tiên: ghi lại đảo Ngộ Không đã ghé.
  isles: { after(p, m) { const i = p.law.isles.findIndex((s) => parseSquare(s) === p.monkey); if (m.side === WHITE && i >= 0) p.ex[X.SEEN] |= 1 << i; } },
  // Bạch Cốt Tinh: mỗi lần bị diệt lại hiện hình khác ở hàng 8, tính từ cột h. Ngộ Không tự tay ăn thì bị niệm chú 2 nước.
  bones: {
    after(p, m) {
      if (m.side !== WHITE || p.marks[0] !== NONE || !p.ex[X.LIVES]) return; p.ex[X.LIVES]--; if (m.to === p.monkey) p.ex[X.UNTIL] = p.turnNo + CHANT; if (!p.ex[X.LIVES]) return;
      const v = makePiece(BLACK, p.ex[X.LIVES] === 2 ? KNIGHT : QUEEN); for (let s = 0x77; s >= 0x70; s--) if (!p.board[s]) { p.add(OP.RESPAWN, s, v); if (p.safe()) { p.marks[0] = s; return; } p.undoOp(); }
    },
  },
  // Đường Tăng ngồi trong cũi, 8 nước sau Ngộ Không về ở d1, kẹt thì ô trống gần đó.
  cage: {
    after(p, m) {
      if (m.side !== BLACK || p.ex[X.JOIN] || p.turnNo >> 1 < AWAY) return;
      for (const s of [3, 2, 1, 5, 6, 0, 7]) if (!p.board[s]) { p.add(OP.HOME, s, makePiece(WHITE, QUEEN)); if (p.safe()) { p.monkey = s; p.ex[X.JOIN] = 1; return; } p.undoOp(); }
    },
  },
  // Ba ngọn núi đè Ngộ Không sau nước 2. Mỗi Tốt Trắng lên hàng 5 thì dời một ngọn.
  peaks: {
    after(p, m) {
      if (m.side === BLACK) { if (p.turnNo === 4 && p.monkey !== NONE) p.sealed = true; return; }
      if (p.ex[X.PEAKS] && m.to >> 4 === 4 && p.board[m.to] === makePiece(WHITE, PAWN)) p.ex[X.PEAKS]--; if (!p.ex[X.PEAKS]) p.sealed = false;
    },
  },
  // Hồ lô: nước thứ 3, 6, 9... gọi tên một loại quân, ai đi đúng loại đó thì quân ấy bị hút mất.
  gourd: {
    after(p, m) {
      if (m.side !== WHITE || (p.board[m.to] & 7) !== callAt((p.turnNo + 1) >> 1)) return;
      p.cut(OP.SUCK, m.to); if (!p.safe()) { p.undoOp(); return; } if (p.monkey === m.to) p.monkey = NONE;
    },
  },
  // Giếng: Bát Giới dừng ở đó thì cõng vua Ô Kê, từ đó đi tối đa 2 ô và không ăn quân.
  well: {
    ban: (p, m) => m.white && p.ex[X.CARRY] === 1 && m.from === p.marks[0] && (Boolean(m.cap) || near(m.from, m.to) > 2),
    after(p, m) { if (m.side === WHITE && p.marks[0] === parseSquare(p.law.well)) p.ex[X.CARRY] = 1; },
  },
  // Hai Đường Tăng: chưa rõ thật giả thì cả hai đứng im và Ngộ Không không dám đánh. Thầy thật bị chiếu thì lộ ngay.
  twins: {
    ban: (p, m) => p.ex[X.TWIN] === 1 && (m.white ? m.type === KING || (m.from === p.monkey && m.cap && m.to === p.marks[0]) : m.from === p.marks[0]),
    after(p, m) { if (p.ex[X.TWIN] && (p.marks[0] === NONE || (m.side === BLACK && p.inCheck()))) p.ex[X.TWIN] = 0; },
  },
};
