import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../../public/js/modes/index.js';
import { WHITE, BLACK, KNIGHT, BISHOP, QUEEN, ROOK, squareName, parseSquare } from '../../public/js/chess/core.js';

const nan = (level, fen) => createGame('nan81', fen, { level });
const play = (g, list) => { for (const u of list.split(' ')) assert.ok(g.move(u), `không đi được ${u} ở ${g.fen()}, có: ${g.moves().map((m) => m.uci).join(' ')}`); return g; };
const last = (g) => g.history.at(-1).events; const kinds = (g) => last(g).map((e) => e.t);
const goes = (g, a) => g.moves(a).filter((m) => !m.power).map((m) => m.toName).sort();
const at = (g, s) => { const p = g.pieceAt(s); return p && [p.type, p.color]; };
const end = (g) => [g.ended?.result, g.ended?.reason];

test('màn 10: lửa thiêu cột a và h sau nước 3, không ai bước vào được, ô sát Ngộ Không không cháy', () => {
  const g = nan(10, 'n3k3/7p/8/8/8/7N/8/B2QK3 w - - 0 1'); assert.equal(g.state().fireIn, 3); play(g, 'e1e2 e8e7 e2e1 e7e8 e1e2 e8e7');
  assert.deepEqual(last(g).filter((e) => e.t === 'burn').map((e) => squareName(e.sq)).sort(), ['a1', 'a8', 'h3', 'h7']); assert.equal(g.pieces().length, 3); assert.equal(g.state().fire.length, 16);
  g.undo(); assert.equal(g.pieces().length, 7); assert.deepEqual(at(g, 'a8'), [KNIGHT, BLACK]);
  const s = nan(10, '4k3/8/8/8/8/N7/1Q6/4K3 w - - 0 1'); play(s, 'e1e2 e8e7 e2e1 e7e8 e1e2 e8e7'); assert.deepEqual(at(s, 'a3'), [KNIGHT, WHITE], 'Mã đứng sát Ngộ Không thì thoát'); play(s, 'b2e5 e7d7'); assert.equal(at(s, 'a3'), null, 'Ngộ Không đi xa thì cháy'); assert.deepEqual(s.stars(0), [false, false, false]);
  const b = nan(10, '4k3/8/8/8/8/8/1P6/3QK3 w - - 0 1'); play(b, 'b2b3 e8e7 b3b4 e7e8 b4b5 e8e7'); assert.ok(!b.moves('b5').some((m) => m.toName[0] === 'a'));
});

test('màn 10: Vua Đen kẹt trong lửa thì thắng, Đường Tăng kẹt trong lửa thì thua', () => {
  const g = nan(10, 'k7/8/8/8/8/8/8/3QK3 w - - 0 1'); play(g, 'e1e2 a8a7 e2e1 a7a8 e1e2 a8a7'); assert.deepEqual(end(g), ['1-0', 'scorched']);
  const w = nan(10, '4k3/8/8/8/8/8/8/3Q3K w - - 0 1'); play(w, 'h1h2 e8e7 h2h1 e7e8 h1h2 e8e7'); assert.deepEqual(end(w), ['0-1', 'burnt']);
});

test('màn 11: ai ăn quân mang cà sa thì mang tiếp, về sát Đường Tăng là thắng', () => {
  const g = nan(11, '1nk5/8/8/3r4/8/8/8/3QK3 w - - 0 1'); g.pos.marks[0] = parseSquare('d5'); play(g, 'd1d5'); assert.deepEqual(kinds(g), ['take']); assert.ok(g.state().mine); assert.equal(g.ended, null); play(g, 'c8c7 d5d2'); assert.deepEqual(end(g), ['1-0', 'brought']); assert.deepEqual(g.stars(0), [true, true, true]);
  const s = nan(11); play(s, 'd1b3 a7a6 b3b7 c8b7'); assert.equal(s.state().mine, false); assert.equal(squareName(s.state().robe), 'd8');
  const t = nan(11, '1nkr4/8/8/8/8/8/3PPP2/3RK3 w - - 0 1'); play(t, 'd2d4 b8c6 d4d5 c6e5 d5d6 e5c6 d6d7 c8b7 e2e3 c6e5'); assert.equal(squareName(t.state().robe), 'd8');
  const u = nan(11, '2kr4/8/8/6B1/8/8/8/4K3 w - - 0 1'); play(u, 'g5d8 c8d8'); assert.deepEqual(kinds(u), ['steal']); assert.equal(u.state().mine, false); assert.equal(u.level.third.done(u), false);
});

test('màn 12: Ngộ Không cải trang thì Đen không ăn được, Bát Giới bị ăn thì hiện lại ở h8', () => {
  const g = nan(12, '1r2k3/8/8/8/1Q6/8/8/4K3 b - - 0 1'); assert.ok(!goes(g, 'b8').includes('b4')); assert.ok(g.state().masked);
  const h = nan(12, '1r2k3/8/8/8/1Q6/8/8/4K3 w - - 0 1'); play(h, 'b4b8'); assert.deepEqual(kinds(h), ['unmask', 'respawn']); assert.ok(last(h)[0].hit); assert.deepEqual(at(h, 'h8'), [ROOK, BLACK]); assert.equal(h.state().lives, 1); assert.equal(h.state().names[0].sq, parseSquare('h8'));
  h.undo(); assert.equal(at(h, 'h8'), null); assert.equal(h.state().lives, 2); play(h, 'b4b8 e8e7 b8h8'); assert.deepEqual(end(h), ['1-0', 'caught']); assert.deepEqual(h.stars(0), [true, true, true]);
  const mate = play(nan(12, '1r4k1/5ppp/8/8/8/8/8/3QK3 w - - 0 1'), 'd1d8 b8d8'); assert.equal(mate.ended, null); const back = play(nan(12, '6k1/1r3ppp/8/8/8/8/8/3QK3 w - - 0 1'), 'd1d8'); assert.equal(back.ended.reason, 'checkmate'); assert.deepEqual(back.stars(0), [true, true, false], 'chiếu hết thì không tính sao thử thách');
  const c = nan(12); play(c, 'd1d3 g8f6 d3e3'); assert.deepEqual(kinds(c), ['unmask'], 'chiếu cũng lộ mặt');
});

test('màn 13: gió đẩy lùi mọi quân Trắng có ô sau trống, trừ Đường Tăng; Tốt không xuống hàng 1', () => {
  const g = nan(13, '4k3/8/8/8/3P4/8/P2N1Q2/4K3 w - - 0 1'); play(g, 'f2f3 e8e7 f3f2 e7e8 f2f3 e8e7'); assert.ok(kinds(g).includes('gust'));
  assert.deepEqual(['a2', 'd3', 'd1', 'f2', 'e1'].map((s) => at(g, s)?.[1]), [0, 0, 0, 0, 0]); assert.equal(squareName(g.pos.monkey), 'f2'); assert.equal(g.state().gustIn, 3); g.undo(); assert.equal(squareName(g.pos.monkey), 'f3'); assert.ok(at(g, 'd4'));
  const w = nan(13, '4k3/8/8/8/3R4/3P4/3P4/4K3 w - - 0 1'); play(w, 'e1e2 e8e7 e2e1 e7e8 e1e2 e8e7'); assert.ok(at(w, 'd4') && at(w, 'd3') && at(w, 'd2'), 'tựa lưng vào nhau thì đứng vững');
});

test('màn 14: Hoàng Phong chưa ăn được cho tới khi Ngộ Không tới h5; bị khóa đúng 3 nước', () => {
  const g = nan(14, '3qk3/8/8/8/8/8/P4Q2/4K2R w - - 0 1'); assert.equal(squareName(g.state().invite), 'h5'); play(g, 'f2d2'); assert.deepEqual(goes(g, 'd8').filter((s) => s[1] < 5), [], 'không xuống quá hàng 5'); play(g, 'e8f8'); assert.ok(!goes(g, 'd2').includes('d8'));
  const i = nan(14, '3q2k1/8/8/8/8/8/P6Q/4K3 w - - 0 1'); play(i, 'h2h5'); assert.deepEqual(kinds(i), ['invite']); assert.equal(i.state().lock, 3); assert.equal(i.moves('d8').length, 0);
  play(i, 'g8g7 a2a3 g7g8 a3a4 g8g7'); assert.equal(i.moves('d8').length, 0); assert.equal(i.state().gustIn, 0); assert.ok(!kinds(i).includes('gust')); play(i, 'h5h1'); assert.equal(i.history.length, 7);
  const j = play(nan(14, '3q2k1/8/8/8/8/8/P6Q/4K3 w - - 0 1'), 'h2h5 g8g7 h5d5 g7g6 d5d8'); assert.deepEqual(end(j), ['1-0', 'caught']); assert.ok(j.stars(0)[2]);
  const l = play(nan(14, '3q2k1/8/8/8/8/8/P6Q/4K3 w - - 0 1'), 'h2h5 g8g7 a2a3 g7g8 a3a4 g8g7 e1e2'); assert.ok(kinds(l).includes('loose')); assert.ok(l.moves('d8').length > 0);
  const m = nan(14, '3q2k1/8/8/6p1/7Q/8/P7/4K3 b - - 0 1'); play(m, 'g5h4'); assert.deepEqual(end(m), ['0-1', 'uninvited']);
});

test('màn 18: tay áo hút quân kế tiếp thì báo lý do, do lộ đường chiếu hoặc do quân cao nhất vừa bị ăn', () => {
  const g = nan(18, '3k4/8/8/8/3P4/3Q4/8/4K3 w - - 0 1'); play(g, 'e1e2 d8d7 e2e1 d7d8 e1e2 d8d7 e2e1 d7d8'); assert.deepEqual(kinds(g), ['pass', 'suck']);
  assert.deepEqual([squareName(last(g)[0].sq), squareName(last(g)[0].to), last(g)[0].why], ['d4', 'd3', 'check']); assert.ok(at(g, 'd4')); assert.equal(at(g, 'd3'), null); g.undo(); assert.deepEqual(at(g, 'd3'), [QUEEN, WHITE]);
  const x = nan(18, '2k5/8/8/7r/6P1/3Q4/8/4K3 w - - 0 1'); play(x, 'e1e2 c8b8 e2e1 b8a8 e1e2 a8b8 e2e1 h5h4'); assert.deepEqual(kinds(x), ['suck'], 'hút đúng quân cao nhất thì không báo');
  const y = nan(18, '2k5/8/8/6r1/6P1/3Q4/8/4K3 w - - 0 1'); play(y, 'e1e2 c8b8 e2e1 b8a8 e1e2 a8b8 e2e1 g5g4'); assert.equal(last(y)[0].why, 'eaten'); assert.equal(squareName(last(y)[0].sq), 'g4'); assert.equal(squareName(last(y)[0].to), 'd3');
});

test('màn 15: quân dưới nước không đi tiếp thì chìm, trừ Long Mã; đủ 3 quân ở hàng 6 thì thắng', () => {
  const g = nan(15, '3k4/8/8/8/8/2PN4/3QK3/6R1 w - - 0 1'); play(g, 'c3c4 d8d7'); assert.deepEqual(g.state().wet, [parseSquare('c4')]); play(g, 'd3e5 d7c7'); assert.equal(at(g, 'c4'), null); assert.deepEqual(at(g, 'e5'), [KNIGHT, WHITE]); play(g, 'g1g2 c7c8'); assert.ok(at(g, 'e5'), 'Long Mã đứng được'); assert.equal(g.level.third.done(g), false);
  const k = nan(15, '2k5/8/8/8/8/4K3/3Q4/2N3R1 w - - 0 1'); play(k, 'e3e4 c8b7 c1b3'); assert.deepEqual(end(k), ['0-1', 'sunk']);
  const w = nan(15, '1k6/8/P5P1/8/8/8/3QK3/6R1 w - - 0 1'); play(w, 'd2h6'); assert.deepEqual(end(w), ['1-0', 'crossed']); assert.deepEqual(w.stars(0), [true, true, true]);
  const f = nan(15, '3k4/8/8/8/8/8/7r/2N1K1R1 b - - 0 1'); play(f, 'h2h1 c1d3 h1g1'); assert.deepEqual(end(f), ['0-1', 'few']);
});

test('màn 16: đặt bè thay nước đi, Đường Tăng lên bè thì Sa Tăng đổi phe; ăn Sa Tăng thì thua', () => {
  const g = nan(16, '2k5/8/8/3b4/8/4K3/8/3Q4 w - - 0 1'); assert.ok(!goes(g, 'e3').includes('e4') && !goes(g, 'e3').includes('f4')); assert.equal(g.moves().filter((m) => m.power).length, 15); play(g, 'pw:e3f4'); assert.deepEqual(kinds(g), ['raft']); assert.equal(g.state().magic, 2); assert.equal(at(g, 'f4'), null); assert.equal(g.turn, BLACK);
  play(g, 'c8b8 e3f4'); assert.deepEqual(kinds(g).filter((x) => x !== 'step'), ['leave', 'join']); assert.deepEqual(at(g, 'd5'), [BISHOP, WHITE]); assert.ok(g.state().joined); assert.equal(g.state().names[0]?.sq, parseSquare('d5')); play(g, 'b8c8'); g.undo(); g.undo(); assert.deepEqual(at(g, 'd5'), [BISHOP, BLACK]);
  const e = play(nan(16, '2k5/8/8/3b4/8/8/8/3QK3 w - - 0 1'), 'd1d5'); assert.deepEqual(end(e), ['0-1', 'friend']);
});

test('màn 17: bốn người đứng yên và không đánh ai; ăn thì bị trói; Bát Giới nhìn thẳng thì bị trói', () => {
  const g = nan(17); for (const s of ['b7', 'g7', 'b5', 'g5']) assert.equal(g.state().statues.includes(parseSquare(s)), true); play(g, 'c2c3'); assert.deepEqual(last(g).filter((e) => e.t === 'tied').map((e) => [squareName(e.sq), e.pig]), [['b1', true]]); assert.equal(g.moves('b5').length, 0); play(g, 'e7e6'); assert.equal(g.moves('b1').length, 0); assert.equal(g.level.third.done(g), false); g.undo(); g.undo(); assert.deepEqual(g.state().stuck, []);
  const o = play(nan(17), 'b1a1'); assert.deepEqual(o.state().stuck, []); assert.ok(o.level.third.done(o)); const n = play(nan(17, 'r3k3/1b2p1b1/8/1n4n1/8/8/8/3QK3 w - - 0 1'), 'd1b3 e7e6 b3b5'); assert.ok(kinds(n).includes('tied')); assert.ok(!n.inCheck(), 'bị trói rồi thì không chiếu được'); assert.equal(n.state().statues.length, 3);
  const c = nan(17, '4k3/1b4b1/8/1n4n1/2K5/8/8/7R w - - 0 1'); assert.ok(goes(c, 'c4').includes('d6') === false); assert.ok(!goes(c, 'c4').includes('b5')); assert.ok(goes(c, 'c4').includes('d4'), 'không ai trong bốn người canh ô nào');
});

test('màn 18: tay áo hút quân Trắng đứng cao nhất ở nước 4, trả về hàng 1 ở nước 7', () => {
  const g = nan(18, '4k3/8/8/3Q4/8/1P6/8/4K1R1 w - - 0 1'); play(g, 'g1g2 e8e7 g2g1 e7e8 g1g2 e8e7'); assert.equal(squareName(g.state().top), 'd5'); assert.equal(g.state().sleeveIn, 1); play(g, 'g2g1 e7e8'); assert.deepEqual(last(g).filter((e) => e.t === 'suck').map((e) => [squareName(e.sq), e.type]), [['d5', QUEEN]]); assert.equal(g.state().monkey, -1); assert.equal(g.state().clone, 0); assert.equal(g.level.third.done(g), false);
  play(g, 'g1g2 e8e7 g2g1 e7e8 g1g2 e8e7'); assert.deepEqual(last(g).filter((e) => e.t === 'back').map((e) => squareName(e.sq)), ['d1']); assert.equal(squareName(g.state().monkey), 'd1'); assert.equal(g.pos.ex[7], 0); g.undo(); assert.equal(g.state().monkey, -1);
  const p = nan(18, '4k3/8/8/8/1P6/8/8/3QK1R1 w - - 0 1'); play(p, 'g1g2 e8e7 g2g1 e7e8 g1g2 e8e7 g2g1 e7e8 g1g2 e8e7 g2g1 e7e8 g1g2 e8e7'); assert.deepEqual(at(p, 'b2'), [1, WHITE], 'Tốt trở lại hàng 2');
});
