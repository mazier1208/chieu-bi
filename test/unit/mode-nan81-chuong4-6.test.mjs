import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../public/js/modes/index.js';
import { LEVELS } from '../../public/js/modes/nan81-data.js';
import { WHITE, BLACK, PAWN, KNIGHT, ROOK, QUEEN, KING, squareName, parseSquare } from '../../public/js/chess/core.js';

const nan = (level, fen, secret) => createGame('nan81', fen && `${fen} 0 1`, { level, ...(secret === undefined ? {} : { secret }) });
const play = (g, list) => { for (const u of list.split(' ')) assert.ok(g.move(u), `không đi được ${u} ở ${g.fen()}, có: ${g.moves().map((m) => m.uci).join(' ')}`); return g; };
const kinds = (g) => g.history.at(-1).events.map((e) => e.t); const goes = (g, a) => g.moves(a).filter((m) => !m.power).map((m) => m.toName).sort();
const at = (g, s) => { const p = g.pieceAt(s); return p && [p.type, p.color]; }; const end = (g) => [g.ended?.result, g.ended?.reason]; const S = parseSquare; const looks = (g, k) => g.state().cells.filter((c) => c.look === k).map((c) => squareName(c.sq)).sort();
const back = (g) => { while (g.history.length) g.undo(); return g; };

test('chương 4 đến 7 đánh cấp 3, chương 8 và 9 cấp 4', () => { for (let id = 28; id <= 81; id++) assert.equal(LEVELS[id].ai, id < 64 ? 3 : 4, `màn ${id}`); });

test('màn 28: cõng càng lâu đi càng ngắn, quẳng xuống thì thành Mã Đen', () => {
  const g = nan(28, '4k3/p7/8/8/8/8/P7/3QK3 w - -'); assert.ok(goes(g, 'd1').includes('d8')); play(g, 'a2a3 a7a6 a3a4 a6a5'); assert.ok(!goes(g, 'd1').includes('d8') && goes(g, 'd1').includes('d7')); const t = g.moves().find((m) => m.power); play(g, t.uci); assert.deepEqual(at(g, t.toName), [KNIGHT, BLACK]);
});

test('màn 29: sau nước 3 gió cuốn Đường Tăng lên gần d6', () => {
  const g = play(nan(29, '7k/8/8/8/8/8/P7/3QK3 w - -'), 'a2a3 h8h7 a3a4 h7h8 a4a5 h8h7'); assert.ok(kinds(g).includes('whirl')); assert.deepEqual(at(g, 'd6'), [KING, WHITE]); g.undo(); assert.deepEqual(at(g, 'e1'), [KING, WHITE]);
});

test('màn 30: Ngộ Không dừng sát lửa thì ngất', () => { const g = play(nan(30, '1n2k3/8/8/8/8/8/P7/3QK3 w - -'), 'd1a4'); assert.ok(kinds(g).includes('faint')); play(g, 'e8e7'); assert.equal(g.moves('a4').length, 0); });

test('màn 31: đao chặn Đen, Hồng Hài Nhi hết ô nhảy thì thắng', () => {
  const h = nan(31, '4k3/8/8/3n4/8/8/8/3QK3 w - -'); const t = h.moves().find((m) => m.power && m.toName === 'c7'); play(h, `${t.uci}`); assert.ok(!goes(h, 'd5').includes('c7')); play(h, 'e8e7 d1d5'); assert.deepEqual(end(h), ['1-0', 'n31.won']);
});

test('màn 32: Đường Tăng chìm thì đứng im tới khi có người vớt, quá hạn thì chết đuối', () => {
  const g = nan(32, '7k/8/8/8/4K3/8/8/2N2B2 w - -'); assert.equal(g.moves('e4').length, 0); play(g, 'c1d3'); assert.ok(kinds(g).includes('saved')); play(g, 'h8h7'); assert.ok(g.moves('e4').length > 0);
  const d = nan(32, '7k/7p/8/8/4K3/8/P7/2N2B2 w - -'); for (let i = 0; i < 8 && !d.ended; i++) play(d, i % 2 ? 'b3a1 g8h8' : i ? 'a1b3 h8g8' : 'c1b3 h8g8'); assert.deepEqual(end(d), ['0-1', 'n32.drowned']);
});

test('màn 33: ăn Tượng c8 thì hai nhà sư bên trái được thả', () => { const g = nan(33, '2b1kb2/8/8/2PPPP2/8/8/8/2Q1K3 w - -'); g.pos.monkey = S('c1'); assert.equal(g.moves('c5').length, 0); const h = nan(33, '2b1kb2/8/8/2PPPP2/8/8/8/3QK1R1 w - -'); play(h, 'g1g8 e8e7 g8f8 e7d7'); assert.ok(h.moves('e5').length > 0 && h.moves('c5').length === 0); });

test('màn 34: đầu hiệp phải chọn cược, Đen đứng yên lượt đó', () => { const g = nan(34); assert.ok(g.moves().every((m) => m.power)); assert.equal(g.moves().length, 3); play(g, g.moves()[0].uci); assert.deepEqual(g.moves().map((m) => m.uci), ['e8e8']); play(g, 'e8e8'); assert.equal(g.history.at(-1).act, 'rest'); assert.ok(g.moves().every((m) => !m.power)); back(g); assert.equal(g.moves().length, 3); });

test('màn 35: Hổ Lực chỉ chết hẳn khi quân vừa ăn còn đứng đó', () => { const g = play(nan(35, '1r2k3/8/8/8/8/8/8/1Q2K3 w - -'), 'b1b8'); assert.ok(kinds(g).includes('head')); play(g, 'e8e7'); assert.ok(kinds(g).includes('dead')); });

test('màn 36: em bé không đi được, thế thân đổi chỗ hai quân', () => { const g = nan(36); assert.equal(g.moves('d4').length, 0); const t = g.moves().find((m) => m.power && m.fromName === 'd1' && m.toName === 'd4'); play(g, t.uci); assert.deepEqual(at(g, 'd4'), [QUEEN, WHITE]); assert.deepEqual(at(g, 'd1'), [PAWN, WHITE]); assert.equal(g.pos.monkey, S('d4')); assert.equal(g.state().names.find((n) => n.name === 'Bé trai').sq, S('d1')); g.undo(); assert.deepEqual(at(g, 'd1'), [QUEEN, WHITE]); });

test('màn 37: ô băng vỡ khi quân rời đi, không ai dừng lại được nữa', () => { const g = play(nan(37, '4k3/8/8/8/8/8/8/3QK3 w - -'), 'd1d4 e8e7 d4d1 e7e8'); assert.ok(!goes(g, 'd1').includes('d4') && goes(g, 'd1').includes('d5')); });

test('màn 38: kéo giỏ trùm lên cá vàng thì thắng, không ai ăn được cá', () => { const g = nan(38, '4k3/p7/8/8/2b5/8/8/2Q1K3 w - -'); g.pos.monkey = S('c1'); assert.ok(!goes(g, 'c1').includes('c4')); assert.equal(looks(g, 'basket').length, 1); const h = nan(38); while (!h.ended && h.history.length < 30) { const pull = h.turn === WHITE && h.moves().filter((m) => m.power); const m = pull ? pull.sort((a, b) => Math.abs((a.to & 7) - 2) - Math.abs((b.to & 7) - 2))[0] : h.moves().find((x) => x.type === PAWN); if (!m) break; h.move(m.uci); } assert.equal(h.ended?.reason, 'n38.won'); });

test('màn 39: ăn quân xong thì chỉ còn đi 1 ô', () => { const g = play(nan(39, '4k3/8/8/3p4/8/8/8/3QK3 w - -'), 'd1d5 e8e7'); assert.ok(goes(g, 'd5').every((s) => Math.abs(s.charCodeAt(0) - 100) <= 1 && Math.abs(s[1] - 5) <= 1)); });

test('màn 40: viện binh tới sau nước 3, đến gần Thanh Ngưu thì bị thu', () => { const g = nan(40, '3r2k1/8/8/8/8/8/P7/2N1K2Q w - -'); play(g, 'a2a3 g8g7 a3a4 g7g8 a4a5 g8g7'); assert.ok(kinds(g).includes('come')); play(g, 'h1b7'); assert.equal(at(g, 'b7'), null); });

test('màn 41: chưa tìm đúng cung thì không ăn được Thanh Ngưu', () => { const F = '3rk3/8/8/8/8/8/8/3QK3 w - -'; const g = nan(41, F, 0); assert.ok(!goes(g, 'd1').includes('d8')); const t = [0, 1, 2, 3].map((s) => play(nan(41, F, s), 'd1a4 e8e7')); assert.equal(t.filter((x) => x.pos.held(S('d8'))).length <= 1 && t.filter((x) => goes(x, 'a4').includes('a5')).length === 4, true); });

test('màn 42: người nặng bụng đi một nước phải nghỉ một nước', () => { const g = play(nan(42, '4k3/7p/8/8/8/8/P7/3QK1R1 w - -'), 'g1g2 h7h6'); assert.equal(g.moves('g2').length, 0); play(g, 'a2a3 h6h5'); assert.ok(g.moves('g2').length > 0); });

test('màn 43: nữ vương đi 1 ô, không ăn, không chiếu, đứng sát thì thêm duyên', () => { const g = nan(43, '3qk3/8/8/8/8/8/3P4/3QK3 b - -'); assert.ok(goes(g, 'd8').every((s) => ['c8', 'c7', 'd7', 'e7'].includes(s))); const n = nan(43, '3q3k/3K4/8/8/8/8/P7/8 w - -'); assert.equal(n.inCheck(), false); });

test('màn 44: đứng sát Bọ Cạp thì tê, gọi gà mới ăn được', () => { const g = nan(44, '7k/8/3q4/8/8/8/P7/3QK3 w - -'); assert.ok(!goes(g, 'd1').includes('d6')); const t = g.moves().find((m) => m.power); play(g, t.uci); play(g, 'h8h7'); assert.ok(goes(g, 'd1').includes('d6')); play(g, 'd1d6'); assert.deepEqual(end(g), ['1-0', 'n44.won']); });

test('màn 45: ăn quân thứ tư thì Ngộ Không bị đuổi', () => { const g = nan(45, '7k/8/8/1pppp3/8/8/8/1Q2K3 w - -'); g.pos.monkey = S('b1'); play(g, 'b1b5 h8g8 b5c5 g8h8 c5d5 h8g7'); assert.ok(at(g, 'd5')); play(g, 'd5e5'); assert.equal(at(g, 'e5'), null); });

test('màn 46: Lục Nhĩ đi đối xứng với Ngộ Không và không tự đi', () => { const g = nan(46, '3q3k/8/8/8/8/8/8/3QK3 w - -'); play(g, 'd1a4'); assert.deepEqual(at(g, 'a5'), [QUEEN, BLACK]); assert.equal(g.moves('a5').length, 0); g.undo(); assert.deepEqual(at(g, 'd8'), [QUEEN, BLACK]); });

test('màn 47: cột a, c, e, g cháy ở nước lẻ, các cột kia ở nước chẵn', () => { const g = nan(47, '7k/8/8/8/8/8/8/3QK3 w - -'); assert.ok(!goes(g, 'd1').includes('g4') && goes(g, 'd1').includes('d4')); assert.deepEqual(looks(g, 'fire').length, 8); });

test('màn 48: cứ 4 nước Thiết Phiến quạt, lần đầu có Định Phong đan nên đứng vững', () => { const g = nan(48, '2b4k/8/8/8/8/8/P7/3QK3 w - -'); play(g, 'a2a3 h8g8 a3a4 g8h8 a4a5 h8g8 a5a6 g8h8'); assert.deepEqual(at(g, 'd1'), [QUEEN, WHITE]); assert.ok(g.history.some((m) => m.events.some((e) => e.t === 'stand'))); });

test('màn 49: Vua Đen mượn cách đi của Mã', () => { const g = nan(49, '8/8/8/3k4/8/8/8/3QK3 b - -'); assert.equal(g.inCheck(), true); assert.ok(goes(g, 'd5').includes('b4') && goes(g, 'd5').includes('f6')); });

test('màn 50: quét tháp đúng thứ tự, chưa đủ bốn tầng thì lên hàng 8 cũng chưa thắng', () => { const g = play(nan(50, '7k/8/8/8/8/8/3K4/8 w - -'), 'd2d3'); assert.ok(kinds(g).includes('swept')); play(g, 'h8h7'); const h = play(nan(50, 'k7/4K3/8/8/8/8/8/3Q4 w - -'), 'e7e8'); assert.equal(h.ended, null); });

test('màn 51: Cửu Đầu Trùng bị ăn thì hiện lại thành Xe, rồi thành Mã', () => { const g = play(nan(51, '7k/3q4/8/8/8/8/8/1N1QK3 w - -'), 'd1d7'); assert.equal(g.pieces().filter((x) => x.color === BLACK && x.type === ROOK).length, 1); g.undo(); assert.deepEqual(at(g, 'd7'), [QUEEN, BLACK]); const l = play(nan(51, '1r5k/3q4/8/8/8/8/8/1N2K3 b - -'), 'b8b1'); assert.deepEqual(end(l), ['0-1', 'n51.lost']); });

test('màn 52: đi khác loại quân Đen vừa đi là lạc vần', () => { const g = play(nan(52, '4k3/7p/8/8/8/8/P7/3QK3 w - -'), 'a2a3 h7h6 d1d2'); assert.ok(kinds(g).includes('offkey')); g.undo(); play(g, 'a3a4'); assert.ok(!kinds(g).includes('offkey')); });

test('màn 53: vào cổng giả là thua, Ngộ Không nhìn tới cổng nào thì cổng đó lộ', () => { const r = Array.from({ length: 8 }, (_, s) => play(nan(53, '8/3K4/8/k7/8/8/8/7Q w - -', s), 'd7d8')); assert.equal(r.filter((g) => g.ended.reason === 'n53.won').length, 1); assert.equal(r.filter((g) => g.ended.reason === 'n53.fake').length, 7); });

test('màn 54: cứ 4 nước túi vải nuốt quân Trắng ở vùng đông nhất, trừ Đường Tăng', () => { const g = nan(54, '3r3k/8/8/8/8/8/PPP5/4K3 w - -'); play(g, 'e1e2 h8g8 e2e1 g8h8 e1e2 h8g8 e2e1 g8h8'); assert.equal(g.pieces().filter((x) => x.color === WHITE).length, 1); assert.equal(back(g).pieces().length, 6); });
