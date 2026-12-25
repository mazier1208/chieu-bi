// Đồ nghề chung cho dữ liệu và luật của 81 nạn.
//
// Luật tự chứa (own) của một màn, dùng từ chương 4. p là thế cờ (TrialPosition), p.ex[0..17] là ô nhớ riêng của màn, tự hoãn lại được.
//   track: các ô lúc đầu của quân cần theo dõi, sau đó p.who(i) là chỗ quân thứ i đang đứng (NONE nếu đã mất).
//   init(p); ban(p, m): cấm nước; more(p, out, n): thêm nước; only(p, out, n, end): chỉ giữ lại vài nước; rest(p): bên tới lượt chỉ được đứng yên.
//   spec(p, s): cách đi riêng của quân ở ô s; sees(p, từ, tới, bên): quân có ngắm được ô đó không; immune(p, ô, bên): ô không ai ngắm được; wall(p, ô): Đường Tăng không bước vào được.
//   before(p, m): ghi nhớ trước nước đi, đọc lại ở m.memo; after(p, m): việc xảy ra sau mỗi lượt, m.hit và m.id là số thứ tự quân theo dõi vừa bị ăn và vừa đi.
//   powers(p), charges(p), cast(p, m): phép thay nước đi; trade: phép là đổi chỗ hai quân Trắng.
//   wait(p): chưa xét mục tiêu; judge(p): 1 qua màn, -1 hỏng; fault(p): mã lý do hỏng; expire: kết quả khi hết hạn nước; late: hạn tính ngay sau nước của Trắng.
//   view(p, g): phần vẽ và dòng tình hình; tell(p, was, info): lời báo; score(p, k): điểm cho máy, dương là lợi cho Trắng; ends: lời kết.
// Mọi việc đổi quân đi qua p.take, p.hop, p.born, p.away; chúng tự bỏ qua khi làm lộ Vua của bên vừa đi.
import { WHITE, BLACK, KNIGHT, QUEEN, parseSquare, squareName } from '../chess/core.js';
import { NONE, bit } from './nan81-effects.js';

export const sq = parseSquare; export const nameOfSq = squareName;
export const SQUARES = Array.from({ length: 64 }, (_, i) => ((i >> 3) << 4) | (i & 7));
export const KINGS = [16, 1, -16, -1, 17, 15, -17, -15]; export const KNIGHTS = [33, 31, 18, 14, -33, -31, -18, -14]; export const CROSS = [16, 1, -16, -1]; export const DIAGONAL = [17, 15, -17, -15];
export const on = (s) => !(s & 0x88);
export const side = (p, s) => p.board[s] >> 3; export const kind = (p, s) => p.board[s] & 7;
export const men = (p, color) => Array.from(p.list.subarray(color << 5, (color << 5) + p.count[color])).sort((a, b) => a - b);
// Tập ô cất trong hai ô nhớ liền nhau p.ex[i], p.ex[i + 1].
export const has = (p, i, s) => { const b = bit(s); return (p.ex[i + (b >> 5)] >>> (b & 31) & 1) === 1; };
export const put = (p, i, s, yes = true) => { const b = bit(s); const k = i + (b >> 5); p.ex[k] = yes ? p.ex[k] | (1 << (b & 31)) : p.ex[k] & ~(1 << (b & 31)); };
export const setOf = (p, i) => SQUARES.filter((s) => has(p, i, s));
export const rounds = (p) => p.turnNo >> 1; // số nước đã xong cả hai bên
export const nth = (p) => (p.turnNo + 1) >> 1; // nước thứ mấy của Trắng, tính ngay sau khi Trắng đi
export const alive = (p, i) => p.who(i) !== NONE;
export const at = (s) => (s === NONE || s < 0 ? '' : squareName(s));
export const told = (g, t, test = () => true) => g.history.some((m) => m.events.some((e) => e.t === t && test(e, m)));
// Cách đi 1 ô như Vua.
export const STEP = { hop: KINGS };

export const whiteMoves = (g) => g.history.filter((m) => m.color === WHITE).length;
export const events = (g, t) => g.history.reduce((n, m) => n + m.events.filter((e) => e.t === t).length, 0);
export const taken = (g, by, type = 0) => g.history.some((m) => m.color === by && m.captured && (!type || m.captured === type));
export const checkedAbove = (g) => g.history.some((m) => m.color === BLACK && m.check && m.state.king >> 4 >= 4);
export const fell = (g, t, color) => g.history.reduce((n, m) => n + m.events.filter((e) => e.t === t && e.side === color).length, 0);
export const count = (g, color, type) => g.pieces().filter((p) => p.color === color && p.type === type).length;

export const checked = (g) => g.history.some((m) => m.color === BLACK && m.check);
export const slainBySelf = (g) => g.history.reduce((n, m) => n + m.events.filter((e) => e.t === 'slain' && e.self).length, 0);
// Long Mã (Mã Trắng) bị ăn trước lúc Ngộ Không về.
export const horseLost = (g) => { for (const m of g.history) { if (m.color === BLACK && m.captured === KNIGHT) return true; if (m.events.some((e) => e.t === 'home')) return false; } return false; };
export const pigTied = (g) => g.history.some((m) => m.events.some((e) => e.t === 'tied' && e.pig));
export const monkeySucked = (g) => g.history.some((m) => m.events.some((e) => e.t === 'suck' && e.type === QUEEN));
// Từ a nhìn thẳng tới b như Hậu: cùng hàng, cột hoặc đường chéo và không bị cản.
export const ray = (p, a, b) => { const df = (b & 7) - (a & 7); const dr = (b >> 4) - (a >> 4); if ((!df && !dr) || (df && dr && Math.abs(df) !== Math.abs(dr))) return false; const d = Math.sign(dr) * 16 + Math.sign(df); for (let s = a + d; s !== b; s += d) if (p.board[s]) return false; return true; };
export const bits = (n) => n.toString(2).replaceAll('0', '').length;
// Nước m có hợp lệ không (không để hở Vua). Dùng trong only.
export const legal = (p, m) => { if (!p.make(m)) return false; p.unmake(); return true; };
// Giữ lại các nước hợp lệ thỏa test; không còn nước nào thì trả lại nguyên danh sách.
export const force = (p, out, n, end, test) => { const list = []; for (let i = n; i < end; i++) if (test(out[i]) && legal(p, out[i])) list.push(out[i]); if (!list.length) return end; list.forEach((m, i) => { out[n + i] = m; }); return n + list.length; };
