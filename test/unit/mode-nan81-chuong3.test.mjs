import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../public/js/modes/index.js';
import { LEVELS } from '../../public/js/modes/nan81-data.js';
import { variantEngine } from '../../public/js/ai/variant.js';
import { WHITE, BLACK, PAWN, KNIGHT, BISHOP, QUEEN, KING, squareName, parseSquare } from '../../public/js/chess/core.js';

const nan = (level, fen, secret) => createGame('nan81', fen, { level, ...(secret === undefined ? {} : { secret }) });
const play = (g, list) => { for (const u of list.split(' ')) assert.ok(g.move(u), `không đi được ${u} ở ${g.fen()}, có: ${g.moves().map((m) => m.uci).join(' ')}`); return g; };
const last = (g) => g.history.at(-1).events; const kinds = (g) => last(g).map((e) => e.t);
const goes = (g, a) => g.moves(a).filter((m) => !m.power).map((m) => m.toName).sort();
const at = (g, s) => { const p = g.pieceAt(s); return p && [p.type, p.color]; };
const end = (g) => [g.ended?.result, g.ended?.reason];

test('chương 3: máy đánh cấp 2 ở cả 9 màn', () => { for (let id = 19; id <= 27; id++) assert.equal(LEVELS[id].ai, 2); });

test('màn 19: cây ở d4 chắn đường, đi đủ ba đảo rồi về sát cây thì thắng', () => {
  const F = '4k3/7p/8/8/8/8/8/3QK3 w - - 0 1'; const g = nan(19, F); assert.equal(g.fen(), F); assert.equal(g.pieceAt('d4'), null); assert.deepEqual(goes(g, 'd1').filter((s) => s[0] === 'd'), ['d2', 'd3'], 'không đi xuyên qua cây');
  play(g, 'd1a4'); assert.equal(g.ended, null); assert.deepEqual(kinds(g), ['isle']); play(g, 'e8e7 a4a5 e7e8 a5h5'); assert.equal(last(g)[0].n, 2); play(g, 'e8f8 h5h6 f8g8 h6d6 g8g7'); assert.equal(g.ended, null); play(g, 'd6d5'); assert.deepEqual(end(g), ['1-0', 'healed']); assert.ok(g.state().healed); assert.deepEqual(g.stars(0), [true, true, true]);
  g.undo(); assert.equal(g.ended, null); assert.deepEqual(g.state().isles.map((x) => x.done), [true, true, true]); while (g.history.length) g.undo(); assert.deepEqual(g.state().isles.map((x) => x.done), [false, false, false]);
  const b = nan(19, '3rk3/8/8/8/8/8/8/3QK3 b - - 0 1'); assert.ok(!goes(b, 'd8').includes('d4') && !goes(b, 'd8').includes('d1'));
  const d = nan(19, '4k3/8/8/8/6b1/8/8/3QK3 b - - 0 1'); play(d, 'g4d1'); assert.deepEqual(end(d), ['0-1', 'withered']);
  const l = nan(19, '4k3/8/8/8/8/8/8/3QK3 w - - 0 1'); for (let i = 0; i < 17; i++) play(l, i % 2 ? 'e2e1 e7e8' : 'e1e2 e8e7'); assert.equal(l.ended, null); play(l, 'e2e1'); assert.deepEqual(end(l), ['0-1', 'late']);
});

test('màn 20: Bạch Cốt Tinh hiện lại thành Mã rồi Hậu; Ngộ Không tự tay ăn thì đứng im đúng 2 nước', () => {
  const g = nan(20, '6k1/5ppp/3p4/8/8/8/P7/3QK3 w - - 0 1'); play(g, 'd1d6'); assert.deepEqual(kinds(g), ['slain', 'respawn']); assert.ok(last(g)[0].self); assert.deepEqual(at(g, 'h8'), [KNIGHT, BLACK]); assert.equal(g.state().names.find((x) => x.sq === g.pos.marks[0]).name, 'Bà lão'); assert.equal(g.state().lives, 2); assert.equal(g.state().chant, 2);
  play(g, 'g7g6'); assert.equal(g.moves('d6').length, 0); play(g, 'a2a3 g6g5'); assert.equal(g.moves('d6').length, 0); play(g, 'a3a4 g5g4'); assert.ok(g.moves('d6').length > 0);
  g.undo(); g.undo(); assert.equal(g.moves('d6').length, 0); while (g.history.length) g.undo(); assert.deepEqual(at(g, 'd6'), [PAWN, BLACK]); assert.equal(at(g, 'h8'), null);
  const r = play(nan(20, '6k1/5ppp/3p4/8/8/8/8/3RK3 w - - 0 1'), 'd1d6'); assert.equal(last(r)[0].self, false); assert.equal(r.state().chant, 0); play(r, 'g7g6 d6d3 g6g5 d3h3 g5g4 h3h7 f7f6 h7h8'); assert.deepEqual(at(r, 'f8'), [QUEEN, BLACK]); assert.equal(r.state().names.find((x) => x.sq === r.pos.marks[0]).name, 'Ông lão'); play(r, 'g8g7 h8f8'); assert.deepEqual(end(r), ['1-0', 'caught']); assert.deepEqual(r.stars(0), [true, true, true]);
});

test('màn 20: Ngộ Không đang bị niệm chú thì không chiếu, Vua Đen đứng trước mặt cũng được', () => {
  const g = play(nan(20, '6k1/8/3p4/8/8/8/P7/3QK3 w - - 0 1'), 'd1d6'); assert.ok(goes(g, 'g8').includes('f8')); play(g, 'g8g7'); assert.equal(g.inCheck(), false); play(g, 'a2a3 g7g6'); assert.equal(g.inCheck(), false); play(g, 'a3a4'); assert.equal(g.inCheck(), true, 'hết 2 nước thì Ngộ Không cử động lại');
});

test('màn 21: vắng Ngộ Không, cây chắn đường, quân Đen ở xa thì khuất trong sương', () => {
  const g = nan(21); assert.equal(g.pos.monkey, 127); assert.ok(!goes(g, 'c6').includes('c5')); const s = g.state(); assert.deepEqual(s.unseen.map(squareName).sort(), ['f7', 'g7', 'g8']); assert.ok(!s.dark.includes(parseSquare('c8')) && s.dark.includes(parseSquare('h8')));
  const c = nan(21, '7r/1k6/8/8/8/4K3/8/8 b - - 0 1'); play(c, 'h8g8'); assert.equal(c.history[0].hush, true); play(c, 'e3f2 g8g2'); assert.equal(c.history.at(-1).hush, undefined, 'đang chiếu thì thấy'); assert.ok(!c.unseen(parseSquare('g2')));
  const w = play(nan(21, '4k3/8/8/8/8/8/K7/8 w - - 0 1'), 'a2a1'); assert.deepEqual(end(w), ['1-0', 'arrive']); assert.deepEqual(w.stars(0), [true, true, true]); assert.deepEqual(w.state().unseen, []);
});

test('màn 22: Tốt mang thư tới hàng 8 là thắng, không phong cấp; mất Tốt là thua', () => {
  const g = nan(22, '7k/3P4/8/8/8/8/8/4K3 w - - 0 1'); g.pos.marks[0] = parseSquare('d7'); assert.deepEqual(g.moves('d7').map((m) => m.uci), ['d7d8']); play(g, 'd7d8'); assert.deepEqual(end(g), ['1-0', 'delivered']); assert.deepEqual(at(g, 'd8'), [PAWN, WHITE]); g.undo(); assert.deepEqual(at(g, 'd7'), [PAWN, WHITE]);
  const p = nan(22, '7k/P7/8/8/8/3P4/8/4K3 w - - 0 1'); assert.equal(p.moves('a7').length, 4, 'Tốt khác vẫn phong cấp');
  const l = play(nan(22, '4k3/8/8/8/8/3P4/7K/3r4 b - - 0 1'), 'd1d3'); assert.deepEqual(end(l), ['0-1', 'unsent']);
});

test('màn 23: Đường Tăng ở trong cũi, sau nước 8 Ngộ Không về d1, ăn Hoàng Bào là thắng', () => {
  const g = nan(23, '1r2k3/8/8/8/8/8/P6P/4KN2 w - - 0 1'); assert.equal(g.moves('e1').length, 0); const w = ['f1e3', 'e3f1']; const b = ['e8f8', 'f8e8']; for (let i = 0; i < 7; i++) play(g, `${w[i % 2]} ${b[i % 2]}`); assert.equal(g.state().homeIn, 1); play(g, 'e3f1 f8e8'); assert.deepEqual(kinds(g), ['home']); assert.deepEqual(at(g, 'd1'), [QUEEN, WHITE]); assert.equal(squareName(g.pos.monkey), 'd1');
  g.undo(); assert.equal(at(g, 'd1'), null); assert.equal(g.pos.monkey, 127); play(g, 'f8e8 d1b3 e8e7 b3b8'); assert.deepEqual(end(g), ['1-0', 'caught']); assert.deepEqual(g.stars(0), [true, true, true]);
  const d = nan(23, '1r1k4/8/8/8/8/8/P6P/4KN2 w - - 0 1'); const x = ['d8c8', 'c8d8']; for (let i = 0; i < 8; i++) play(d, `${w[i % 2]} ${x[i % 2]}`); assert.deepEqual(kinds(d), ['home']); assert.deepEqual(at(d, 'd1'), null, 'về d1 thì chiếu Vua Đen vừa đi, nên sang ô bên'); assert.deepEqual(at(d, 'c1'), [QUEEN, WHITE]);
});

test('màn 24: sau nước 2 Ngộ Không bị ba ngọn núi đè, ba Tốt lên hàng 5 thì thoát', () => {
  const g = nan(24, '4k3/8/8/8/PPP4r/8/8/3QK3 w - - 0 1'); play(g, 'e1e2 e8e7 e2e1 e7e8'); assert.deepEqual(kinds(g), ['crush']); assert.equal(g.moves('d1').length, 0); assert.equal(g.state().peaks, 3); play(g, 'a4a5'); assert.deepEqual(kinds(g), ['peak']); play(g, 'h4h1 e1e2'); assert.ok(!goes(g, 'h1').includes('d1'), 'không ai ăn được'); play(g, 'h1h4 b4b5 h4h3 c4c5'); assert.deepEqual(kinds(g), ['free', 'peak']); play(g, 'h3h4'); assert.ok(g.moves('d1').length > 0);
  g.undo(); g.undo(); assert.equal(g.state().sealed, true); assert.equal(g.state().peaks, 1); while (g.history.length) g.undo(); assert.equal(g.state().peaks, 3); assert.equal(g.state().sealed, false);
  const k = nan(24, '7k/8/8/8/8/8/8/3QK3 w - - 0 1'); play(k, 'e1e2 h8h7 e2e1 h7h8 e1d2'); assert.equal(k.state().sealed, true, 'Đường Tăng đứng sát không làm núi dời đi');
});

test('màn 25: hồ lô gọi Xe, Mã, Tượng, Hậu ở nước 3, 6, 9, 12; đi đúng quân bị gọi thì mất', () => {
  const F = 'r5kr/8/8/8/8/8/P7/1RNQKB2 w - - 0 1'; const g = nan(25, F); assert.deepEqual([g.state().call, g.state().callIn], [4, 2]); play(g, 'a2a3 g8g7 a3a4 g7g8'); assert.equal(g.state().callIn, 0); assert.deepEqual(g.state().called.map(squareName), ['b1']); play(g, 'b1b2'); assert.deepEqual(kinds(g), ['suck']); assert.equal(at(g, 'b2'), null); assert.equal(g.level.third.done(g), false); g.undo(); assert.equal(at(g, 'b1')[1], WHITE); play(g, 'c1b3 g8g7'); assert.equal(g.state().call, KNIGHT); assert.equal(g.state().callIn, 2);
  const b = nan(25, 'r5kr/8/8/8/3Q4/8/8/4K3 w - - 0 1'); play(b, 'd4h8 g8f7 h8a8'); assert.deepEqual(end(b), ['1-0', 'captives']); assert.deepEqual(b.stars(0), [true, true, true]);
});

test('màn 26: Bát Giới dừng ở giếng thì cõng vua, đi tối đa 2 ô, không ăn, không chiếu; về hàng 1 là thắng', () => {
  const g = nan(26, '7k/3p4/8/6R1/8/8/8/K7 w - - 0 1'); g.pos.marks[0] = parseSquare('g5'); play(g, 'g5d5'); assert.deepEqual(kinds(g), ['carry']); play(g, 'h8h7'); assert.deepEqual(goes(g, 'd5'), ['b5', 'c5', 'd3', 'd4', 'd6', 'e5', 'f5']); play(g, 'd5d3 h7h6 d3h3'.replace('d3h3', 'd3f3')); assert.equal(g.inCheck(), false); play(g, 'h6h7 f3h3'); assert.equal(g.inCheck(), false, 'đang cõng thì không chiếu'); play(g, 'h7h6 h3h1'); assert.deepEqual(end(g), ['1-0', 'rescued']); assert.deepEqual(g.stars(0), [true, true, true]);
  const l = nan(26, '6rk/8/8/8/8/8/8/K5R1 b - - 0 1'); play(l, 'g8g1'); assert.deepEqual(end(l), ['0-1', 'drowned']);
});

test('màn 27: hai Đường Tăng giống hệt nhau cho tới khi lộ mặt, dù thật ở bên nào', () => {
  for (const secret of [0, 1]) {
    const g = nan(27, undefined, secret); assert.deepEqual([at(g, 'd2'), at(g, 'e2')], [[KING, WHITE], [KING, WHITE]]); assert.equal(g.moves('d2').length + g.moves('e2').length, 0); assert.equal(g.state().king, -1);
    assert.deepEqual(g.moves().filter((m) => m.power).map((m) => m.uci).sort(), ['pw:d1d2', 'pw:d1e2']);
    const t = g.moves().filter((m) => !m.power && ['d2', 'e2'].includes(m.toName)); assert.ok(!t.some((m) => m.fromName === 'd1'), 'Ngộ Không không dám đánh'); assert.deepEqual(t.map((m) => m.uci).sort(), ['c1e2', 'f1e2']);
    const fake = secret ? 'e2' : 'd2'; play(g, `pw:d1${secret ? 'd2' : 'e2'}`); assert.deepEqual(kinds(g), ['leave', 'expose']); assert.deepEqual(at(g, fake), [BISHOP, BLACK]); assert.equal(g.state().chant, 2); assert.equal(g.state().magic, 0); play(g, 'a7a6'); assert.equal(g.moves('d1').length, 0); assert.ok(g.moves(secret ? 'd2' : 'e2').length > 0); g.undo(); g.undo(); assert.deepEqual(at(g, fake), [KING, WHITE]); assert.equal(g.state().magic, 1);
    play(g, 'f1e2'); assert.deepEqual(end(g), secret ? ['1-0', 'caught'] : ['0-1', 'mistaken']); if (secret) assert.equal(g.stars(0)[2], false); g.undo(); assert.equal(g.pieces().length, 20); assert.ok(g.pieceAt('f1'));
  }
});

test('màn 27: thầy thật bị chiếu thì kẻ giả lộ ngay, ăn được thì có sao thử thách', () => {
  const g = nan(27, '4k2r/8/8/8/8/8/3bK3/R2Q4 b - - 0 1', 0); play(g, 'h8h2'); assert.deepEqual(kinds(g), ['leave', 'expose']); assert.ok(g.inCheck()); assert.equal(last(g)[1].chant, false); play(g, 'e2f3 h2h3 f3g2 e8e7 d1d2'); assert.deepEqual(end(g), ['1-0', 'caught']); assert.deepEqual(g.stars(0), [true, true, true]);
});

test('máy đánh không làm hỏng thế cờ ở cả 9 màn', () => {
  const e = variantEngine('nan81'); for (let id = 19; id <= 27; id++) { const g = nan(id); play(g, g.moves()[0].uci); const before = [g.fen(), g.pos.lo, g.pos.hi, g.pos.ex.join()]; const r = e.think(g.pos, { depth: 3 }); assert.deepEqual([g.fen(), g.pos.lo, g.pos.hi, g.pos.ex.join()], before); assert.ok(g.move(r.uci), `${id} ${r.uci}`); }
});
