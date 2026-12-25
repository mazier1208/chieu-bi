import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../public/js/modes/index.js';
import { variantEngine } from '../../public/js/ai/variant.js';
import { chooseMove } from '../../public/js/ai/engine.js';
import { WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, squareName, parseSquare } from '../../public/js/chess/core.js';

const nan = (level, fen) => createGame('nan81', fen && `${fen} 0 1`, { level });
const play = (g, list) => { for (const u of list.split(' ')) assert.ok(g.move(u), `không đi được ${u} ở ${g.fen()}, có: ${g.moves().map((m) => m.uci).join(' ')}`); return g; };
const kinds = (g) => g.history.at(-1).events.map((e) => e.t); const goes = (g, a) => g.moves(a).filter((m) => !m.power).map((m) => m.toName).sort(); const cast = (g, to) => { const m = g.moves().find((x) => x.power && (!to || x.toName === to)); assert.ok(m, `không có phép ở ${g.fen()}`); return play(g, m.uci); };
const at = (g, s) => { const p = g.pieceAt(s); return p && [p.type, p.color]; }; const end = (g) => [g.ended?.result, g.ended?.reason]; const S = parseSquare; const looks = (g, k) => g.state().cells.filter((c) => c.look === k).map((c) => squareName(c.sq)).sort();
const back = (g) => { while (g.history.length) g.undo(); return g; };

test('màn 55: chỉ Bát Giới ủi được đống hồng, ô đã sạch thì ai cũng đi được', () => {
  const g = nan(55, '7k/8/8/8/8/8/8/1R1QK3 w - -'); assert.deepEqual(goes(g, 'd1').filter((s) => s[0] === 'd'), ['d2']); assert.ok(goes(g, 'b1').includes('b8')); play(g, 'b1b7 h8g8'); assert.equal(looks(g, 'mud').length, 28); play(g, 'd1b1 g8h8'); assert.ok(goes(g, 'b1').includes('b6')); assert.equal(looks(back(g), 'mud').length, 32);
  const l = play(nan(55, '1r5k/8/8/8/8/8/8/3QK3 w - -'), 'e1e2'); assert.deepEqual(end(l), ['0-1', 'n55.stuck'], 'không có Bát Giới, chưa thông đường');
});

test('màn 56: ăn thuốc sai thứ tự thì phải lấy lại từ đầu', () => {
  const g = nan(56, '7k/1p1p1p2/8/8/8/8/8/3QK3 w - -'); play(g, 'd1d7 h8g8'); assert.equal(at(g, 'd7')[0], QUEEN); play(g, 'd7d1'); assert.deepEqual(at(g, 'd7'), [PAWN, BLACK]); play(g, 'g8h8 d1b3 h8g7 b3b7 g7h8 b7b3 h8g7 b3f7'); assert.equal(g.pos.ex[0], 2); play(g, 'g7h6 f7f1 h6g6 f1b5 g6g7 b5d7'); assert.deepEqual(end(g), ['1-0', 'n56.won']);
});

test('màn 57: đứng sát 2 nước thì khỏi, sau 4 nước người đầu danh sách mất', () => {
  const g = nan(57, '7k/7p/8/8/2P2P2/1P4P1/8/3QK3 w - -'); assert.equal(g.moves('b3').length, 0); play(g, 'd1c2 h8g8 e1e2'); assert.ok(kinds(g).includes('healed')); play(g, 'g8h8'); assert.ok(g.moves('b3').length > 0);
  const l = nan(57, '7k/7p/8/8/2P2P2/1P4P1/8/3QK3 w - -'); for (let i = 0; i < 4; i++) play(l, i % 2 ? 'e1f1 g8h8' : i ? 'f1e1 h8g8' : 'd1e2 h8g8'); assert.equal(at(l, 'b3'), null); assert.equal(l.ended, null);
});

test('màn 58: đứng sát thì tráo được chuông, rung thì Tái Thái Tuế đứng im', () => { const g = nan(58, '3r3k/7p/3p4/8/8/8/8/2N1K2Q w - -'); g.pos.monkey = S('h1'); play(g, 'h1b7 h8g8 b7c7 g8h8'); cast(g, 'd8'); assert.ok(kinds(g).includes('stolen')); play(g, 'h7h6'); cast(g, 'd8'); assert.equal(g.pos.charges[0], 2); assert.equal(g.moves('d8').length, 0); });

test('màn 59: nhện đi thì để lại tơ, quân Trắng vướng vào thì đứng im', () => { const g = play(nan(59, '4k3/1p6/8/8/8/8/8/3QK3 w - -'), 'd1d2 b7b5 d2d3 b5b4'); assert.deepEqual(looks(g, 'web'), ['b5', 'b7']); play(g, 'd3b5'); assert.ok(kinds(g).includes('webbed')); play(g, 'e8f8'); assert.equal(g.moves('b5').length, 0); });

test('màn 60: quân đang bị Đa Mục nhìn thì không đi được, phóng kim thì hết', () => { const g = nan(60, '7k/8/8/3q4/8/3R4/8/2N1K3 w - -'); assert.equal(g.moves('d3').length, 0); assert.ok(g.moves('c1').length > 0); cast(g, 'd5'); play(g, 'h8g8'); assert.ok(goes(g, 'd3').includes('d5')); play(g, 'd3d5'); assert.deepEqual(end(g), ['1-0', 'n60.won']); });

test('màn 61: Tốt Đen đứng sát Ngộ Không mà không được Xe hay Vua bảo vệ thì bỏ chạy', () => { const g = play(nan(61, '7k/8/2ppp3/3p4/8/8/8/3QK3 w - -'), 'd1d4'); assert.ok(kinds(g).includes('scare')); assert.equal(g.pos.ex[0], 1); assert.equal(at(g, 'd5'), null); });

test('màn 62: mỗi ma vương chỉ ăn được khi lộ điểm yếu', () => { const g = nan(62, 'r3k3/8/8/8/8/8/7P/R3K3 w - -'); assert.ok(!goes(g, 'a1').includes('a8'), 'a8 là ô nhạt'); play(g, 'h2h3 a8a7'); assert.ok(goes(g, 'a1').includes('a7')); play(g, 'a1a7'); assert.deepEqual(end(g), ['1-0', 'n62.won']); });

test('màn 63: tới cổng là thắng, ở trong lồng hấp quá 3 nước là thua', () => { const g = play(nan(63, '4k3/8/8/1K6/8/8/8/3Q4 w - -'), 'b5a5'); assert.deepEqual(end(g), ['1-0', 'n63.won']); const l = nan(63, 'k7/8/8/8/3K4/8/7P/3Q4 w - -'); play(l, 'h2h3 a8b8 h3h4 b8a8 h4h5 a8b8'); assert.equal(l.ended, null); play(l, 'h5h6'); assert.deepEqual(end(l), ['0-1', 'n63.steamed']); });

test('màn 64: đại bàng buộc phải ăn, ăn trên ô hào quang thì thắng', () => {
  const g = play(nan(64, '3qk3/8/8/8/8/8/3P2P1/4K3 w - -'), 'g2g3'); assert.deepEqual(g.moves().map((m) => m.uci), ['d8d2']); play(g, 'd8d2'); assert.equal(g.inCheck(), false, 'nó không chiếu Đường Tăng'); assert.ok(!goes(g, 'e1').includes('d2'));
  const h = nan(64, '3qk3/8/8/8/3P4/8/6P1/4K3 w - -'); play(h, 'g2g4 d8d4 e1e2'); assert.deepEqual(h.moves().map((m) => m.uci), ['d4g4']); play(h, 'd4g4'); assert.deepEqual(end(h), ['1-0', 'n64.won']);
});

test('màn 65: gió cuốn mọi lồng đang kề Ngộ Không', () => { const g = nan(65, '7k/8/2P3P1/P3P3/1P5P/8/8/3QK3 w - -'); assert.equal(g.moves('b4').length, 0); play(g, 'd1d3 h8g8 d3b5 g8g7'); cast(g); assert.equal(g.pos.ex[0], 7, 'ba em cùng lúc'); assert.equal(at(g, 'a5'), null); back(g); assert.deepEqual(at(g, 'a5'), [PAWN, WHITE]); });

test('màn 66: đổi mặt được cả khi đang bị chiếu', () => { const g = nan(66, '2b1k2r/8/8/8/8/8/P7/3QK3 b - -'); play(g, 'h8h1'); assert.ok(g.inCheck()); cast(g, 'd1'); assert.deepEqual(at(g, 'd1'), [KING, WHITE]); assert.deepEqual(at(g, 'e1'), [QUEEN, WHITE]); assert.equal(g.pos.monkey, S('e1')); g.undo(); assert.deepEqual(at(g, 'e1'), [KING, WHITE]); });

test('màn 67: sau nước 8 cô gái thành Xe Đen', () => { const g = nan(67, '7k/7p/8/8/2R5/8/8/2N1K3 w - -'); for (let i = 0; i < 8; i++) { assert.deepEqual(at(g, 'c4'), [ROOK, WHITE]); play(g, i % 2 ? 'b3c1 g8h8' : 'c1b3 h8g8'); } assert.deepEqual(at(g, 'c4'), [ROOK, BLACK]); assert.ok(kinds(g).includes('turned')); assert.equal(g.state().names.find((n) => n.sq === S('c4')).name, 'Chuột tinh'); });

test('màn 68: ban ngày chuột tinh ngủ, ban đêm mới đi', () => { const g = nan(68); assert.equal(g.moves('e1').length, 0); play(g, 'c1b3'); assert.equal(g.moves('d8').length, 0); play(g, 'g7g6 b3c1 g6g5 c1b3 g5g4'); assert.ok(kinds(g).includes('night')); play(g, 'b3c1'); assert.ok(g.moves('d8').length > 0); });

test('màn 69: dừng ở hố thì sang hố kế tiếp, chuột tinh có 2 mạng', () => { const g = play(nan(69, '4k3/3q4/8/8/8/8/8/3QK3 w - -'), 'd1b3'); assert.deepEqual(at(g, 'b6'), [QUEEN, WHITE]); assert.equal(g.pos.monkey, S('b6')); g.undo(); play(g, 'd1d7'); assert.equal(g.ended, null); assert.equal(g.pieces().filter((x) => x.color === BLACK && x.type === QUEEN).length, 1); assert.equal(g.pos.ex[0], 1); });

test('màn 70: quân bị cạo trọc không ăn và không chiếu nữa; mất quân thứ tư là thua', () => { const g = nan(70, '7k/3r4/2n5/3Q4/8/8/P7/4K3 w - -'); g.pos.monkey = S('d5'); cast(g, 'c6'); assert.equal(g.pos.flagged(S('c6')), true); assert.equal(g.pos.flagged(S('d7')), false); assert.ok(goes(g, 'c6').length > 0); play(g, 'c6d4 a2a3'); assert.ok(goes(g, 'd4').every((s) => !at(g, s))); });

test('màn 71: đồ đệ ăn kẻ giả thì lạc 4 nước rồi về hàng 1, Tốt ăn thì không', () => { const g = play(nan(71, '1r5k/7p/8/3b4/8/8/P7/3QK3 w - -'), 'd1d5'); assert.equal(at(g, 'd5'), null); assert.equal(g.pos.monkey, 127); play(g, 'h8g8 a2a3 g8h8 a3a4 h8g8'); assert.equal(g.pos.monkey, 127); play(g, 'a4a5 g8h8'); assert.ok(g.pos.monkey !== 127 && g.pos.monkey >> 4 === 0); const p = play(nan(71, '1r5k/8/8/3b4/4P3/8/8/4K3 w - -'), 'e4d5'); assert.deepEqual(at(p, 'd5'), [PAWN, WHITE]); });

test('màn 72: ba thước đo giảm theo việc làm, ăn quân thì tăng', () => { const g = play(nan(72, '4k3/8/8/8/5p2/8/4P1P1/4K3 w - -'), 'g2g3'); assert.deepEqual([...g.pos.ex.slice(0, 3)], [4, 4, 5]); play(g, 'e8e7 e1d2'); assert.deepEqual([...g.pos.ex.slice(0, 3)], [3, 4, 4]); play(g, 'e7e8 g3f4'); assert.deepEqual([...g.pos.ex.slice(0, 3)], [4, 5, 5]); });

test('màn 73: tay không thì đi 1 ô, lấy lại binh khí thì đi như cũ, bị bắt thì chạy về hàng 1', () => { const h = nan(73, 'k7/p7/8/8/8/8/8/3QKBR1 w - -'); assert.ok(goes(h, 'd1').every((s) => Math.abs(s.charCodeAt(0) - 100) < 2 && s[1] < 3)); play(h, 'd1d2 a8b8 d2d3 b8a8 d3d4 a8b8 d4e5'); assert.ok(kinds(h).includes('armed')); play(h, 'b8a8'); assert.ok(goes(h, 'e5').includes('a5')); const l = play(nan(73, '3r3k/7p/8/8/8/8/8/3QKBR1 b - -'), 'd8d1'); assert.ok(kinds(l).includes('fled')); assert.ok(l.pos.monkey !== 127); });

test('màn 74: cải trang thì hai bên không ăn nhau; hô ra tay thì đi liền 3 nước', () => { const g = nan(74, '3rk3/7p/8/8/8/8/8/2N1K1Q1 w - -'); g.pos.monkey = S('g1'); assert.equal(g.moves().filter((m) => m.captured).length, 0); cast(g, 'd8'); for (const u of ['c1b3', 'b3a5', 'a5b7']) { assert.deepEqual(g.moves().map((m) => m.uci), ['e8e8']); play(g, `e8e8 ${u}`); } assert.ok(g.moves().length > 1); });

test('màn 75: quân bị bắt vào ngục, ăn quân Đen không phải Tốt thì được thả', () => { const g = play(nan(75, '3r3k/8/8/8/8/3R4/8/1Q2K3 b - -'), 'd8d3'); assert.equal(g.pos.ex[0], ROOK); play(g, 'b1d3'); assert.equal(g.pos.ex[0], 0); assert.equal(g.pieces().filter((x) => x.color === WHITE && x.type === ROOK).length, 1); const w = nan(75, '6k1/8/8/8/8/7Q/8/4K3 w - -'); w.pos.monkey = S('h3'); play(w, 'h3h6'); assert.equal(w.ended, null); play(w, 'g8f7'); assert.deepEqual(end(w), ['1-0', 'n75.won']); });

test('màn 76: Đường Tăng chỉ bước vào ô kề quân Trắng khác', () => { const g = nan(76, 'k7/8/8/3K4/8/2N5/8/8 w - -'); assert.deepEqual(goes(g, 'd5'), ['c4', 'd4']); });

test('màn 77: Đen phải cho tê giác chạy, tới cột h thì thoát', () => { const g = nan(77, '7k/8/8/n7/8/8/8/3QK3 b - -'); assert.ok(g.moves().every((m) => m.fromName === 'a5')); const r = nan(77); assert.ok(play(r, 'c2c3').moves().every((m) => ['a5', 'b5', 'c5'].includes(m.fromName))); });

test('màn 78: sau mỗi 3 nước Đường Tăng phải bước lại gần Thỏ Ngọc', () => { const g = play(nan(78, '3q3k/7p/8/8/8/8/P7/6K1 w - -'), 'a2a3 h8g8 a3a4 g8h8 a4a5 h8g8'); assert.ok(kinds(g).includes('ball')); assert.ok(g.moves().every((m) => m.fromName === 'g1' && m.toName[1] === '2')); play(g, g.moves()[0].uci); assert.equal(g.pos.ex[0], 1); });

test('màn 79: không được ăn quân, mỗi người lấy một lời chứng', () => { const g = nan(79, '3k4/7p/8/3p4/8/8/8/3QKBR1 w - -'); assert.equal(g.moves('e1').length, 0); assert.ok(!goes(g, 'd1').includes('d5')); play(g, 'd1h5 d8c8 f1b5 c8d8 g1g3 d8c8 g3a3'); assert.deepEqual(end(g), ['1-0', 'n79.won']); });

test('màn 80: lên hàng mới thì Đen đứng yên và phải buông một quân', () => { const g = play(nan(80, '7k/7p/8/8/8/8/8/1N1QK3 w - -'), 'e1e2'); assert.deepEqual(g.moves().map((m) => m.uci), ['h8h8']); play(g, 'h8h8'); assert.ok(g.moves().every((m) => m.power)); cast(g, 'b1'); assert.equal(at(g, 'b1'), null); play(g, 'h8g8 e2e1 g8h8 e1e2'); assert.ok(g.moves().length > 1, 'hàng cũ thì không phải buông'); });

test('màn 81: chạm hàng 5 thì dạt lại hàng 6, năm quyển kinh văng ra, đủ 4 quyển mới về được', () => {
  const g = nan(81, '8/8/4K3/8/8/1N6/8/7k w - -'); assert.ok(!goes(g, 'b3').includes('d4')); play(g, 'e6e5'); assert.equal(g.pos.king[WHITE] >> 4, 5); assert.equal(looks(g, 'scroll').length, 5); assert.deepEqual(g.moves().map((m) => m.uci), ['h1h1']); play(g, 'h1h1 b3d4'); assert.ok(kinds(g).includes('book')); assert.equal(looks(g, 'scroll').length, 4); back(g); assert.equal(looks(g, 'scroll').length, 0);
});

test('máy cấp cao cầm Trắng tự qua được các màn có phép lạ', () => {
  const run = (id) => { const e = variantEngine('nan81'); const g = nan(id); while (!g.ended && g.history.length < 60) g.move(chooseMove(e, g.pos, g.turn === WHITE ? 4 : 1).uci); return g; };
  for (const id of [38, 57, 61, 64, 74, 79]) { let g; for (let k = 0; k < 4 && g?.ended?.winner !== WHITE; k++) g = run(id); assert.equal(g.ended?.winner, WHITE, `màn ${id}`); }
});
