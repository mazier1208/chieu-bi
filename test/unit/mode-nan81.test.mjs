import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, modeOf } from '../../public/js/modes/index.js';
import { CHAPTERS, LEVELS, PLAYABLE, nameOf } from '../../public/js/modes/nan81-data.js';
import { variantEngine } from '../../public/js/ai/variant.js';
import { chooseMove } from '../../public/js/ai/engine.js';
import { parsePgnMoves } from '../../public/js/chess/game.js';
import { WHITE, BLACK, KING, QUEEN, squareName, parseSquare } from '../../public/js/chess/core.js';

const nan = (level, fen, secret) => createGame('nan81', fen, { level, secret });
const play = (g, list) => { for (const u of list.split(' ')) assert.ok(g.move(u), `không đi được ${u} ở ${g.fen()}`); return g; };
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const snap = (g) => JSON.stringify([g.fen(), g.pos.repetitionKey(), g.pos.lo, g.pos.hi, g.pos.monkey, g.pos.due, g.pos.used, g.pos.pack(), [...g.pos.ex], g.pos.log.length, g.state().names, g.pos.half, g.pos.count, g.moves().map((m) => m.uci).sort()]);
const events = (g) => g.history.at(-1).events.map((e) => e.t);

test('đủ 9 chương, 81 màn, và màn nào chơi được thì có đủ dữ liệu', () => {
  assert.equal(modeOf('nan81').name, '81 nạn'); assert.equal(CHAPTERS.length, 9); assert.ok(CHAPTERS.every((c) => c.levels.length === 9 && new Set(c.levels).size === 9));
  assert.deepEqual(PLAYABLE, Array.from({ length: 81 }, (_, i) => i + 1)); assert.equal(nameOf(1), 'Kim Thiền bị đày'); assert.equal(nameOf(8), 'Núi Lưỡng Giới');
  for (const id of PLAYABLE) { const L = LEVELS[id]; for (const k of ['fen', 'ai', 'goal', 'task', 'story', 'quote', 'by', 'rule', 'third', 'foe']) assert.ok(L[k], `${id} ${k}`); const g = nan(id); assert.ok((L.fens ?? [L.fen]).includes(g.fen())); assert.equal(g.turn, WHITE); assert.ok(!g.inCheck()); assert.equal(g.state().names.length, Object.keys(L.names ?? {}).length); for (const x of g.state().names) assert.ok(g.pieceAt(x.sq), `${id} ${x.name}`); }
  assert.throws(() => nan(82), /Chưa có màn 82/);
});

test('màn 1: Vua Trắng về hàng 1 thì thắng, đủ 3 sao khi đi nhanh và không hoãn', () => {
  const g = nan(1); assert.deepEqual([g.state().steps, g.state().movesLeft], [7, 12]); assert.equal(g.ended, null, 'Vua đang đứng ở hàng 8 không tính là tới đích');
  play(g, 'e8f7 h3h2 f7f6 h2h1 f6f5 h1h2 f5f4 h2h1 f4f3 h1h2 f3f2 h2h3 f2f1'); assert.deepEqual(g.ended, { result: '1-0', reason: 'arrive', winner: WHITE });
  assert.deepEqual(g.stars(0), [true, true, true]); assert.deepEqual(g.stars(1), [true, false, true]); assert.ok(events(g).includes('win'));
});

test('màn 1: hết 12 nước mà chưa tới thì thua, và không bị xử hòa vì thiếu quân', () => {
  const g = nan(1); play(g, 'e8e7 h3h2 e7e8 h2h3 e8f8 h3h2 f8e8 h2h1 e8e7 h1h2 e7f7 h2h1 f7f8 h1g1 f8g8 g1h1 g8h8 h1g1 h8h7 g1h1 h7h8 h1h2');
  assert.equal(g.ended, null); assert.equal(g.state().movesLeft, 1); play(g, 'h8g8'); assert.deepEqual(g.ended, { result: '0-1', reason: 'late', winner: BLACK }); assert.deepEqual(g.stars(0), [false, false, false]);
  g.undo(); assert.equal(g.ended, null); assert.equal(g.state().movesLeft, 1);
  const r = nan(1); r.resign(WHITE); assert.equal(r.ended.winner, BLACK, 'đầu hàng là thua chứ không hòa');
});

test('màn 1: về đích đúng nước thứ 12 vẫn thắng, nhưng mất sao thử thách', () => {
  const g = nan(1, '8/8/8/8/8/8/4K3/n6k w - - 0 1'); play(g, 'e2e3 h1h2 e3d3 h2h1 d3d4 h1h2 d4e4 h2h1 e4e5 h1h2 e5d5 h2h1 d5c5 h1h2 c5c4 h2h1 c4c3 h1h2 c3d3 h2h1 d3d2 h1h2 d2d1');
  assert.equal(g.history.length, 23); assert.equal(g.ended.reason, 'arrive'); assert.deepEqual(g.stars(0), [true, true, false]);
});

test('màn 8: Ngộ Không bị trấn thì không đi, không chiếu, không ai ăn được, nhưng vẫn chắn đường', () => {
  const g = nan(8); assert.ok(g.state().sealed); assert.equal(squareName(g.state().monkey), 'd5'); assert.equal(g.moves('d5').length, 0);
  const eat = nan(8, '3r2k1/5ppp/8/3Q4/8/8/PPP5/4K3 b - - 0 1'); assert.ok(!eat.moves('d8').some((m) => m.toName === 'd5'), 'Xe Đen không ăn được'); assert.ok(!eat.moves('d8').some((m) => m.toName === 'd4'), 'cũng không đi xuyên qua');
  const open = nan(8, '6k1/6pp/8/3Q4/8/8/PPP5/4K3 b - - 0 1'); assert.ok(!open.inCheck(), 'đang bị trấn thì không chiếu'); assert.ok(open.moves('g8').some((m) => m.toName === 'f7'), 'Vua Đen vào được ô Hậu đang nhìn');
});

test('màn 8: Đường Tăng tới sát bên thì bùa rơi, hoãn lại thì bùa dán lại', () => {
  const g = nan(8); play(g, 'e1e2 h7h6 e2e3 h6h5'); const a = snap(g); assert.equal(g.state().gap, 1); play(g, 'e3e4');
  assert.ok(events(g).includes('free')); assert.ok(!g.state().sealed); play(g, 'h5h4'); assert.ok(g.moves('d5').length > 10); g.undo(); g.undo(); assert.equal(snap(g), a);
});

test('màn 8: bùa rơi mà thành chiếu thì đợi, không tự tạo ra chiếu', () => {
  const g = nan(8, '5k2/6pp/8/3Q4/8/4K3/PPP5/8 b - - 0 1'); play(g, 'f8g8 e3d4'); assert.deepEqual([g.state().sealed, g.state().waiting, g.inCheck()], [true, true, false]);
  play(g, 'g8h8'); assert.ok(!g.state().sealed, 'Vua Đen tránh ra thì bùa rơi'); assert.ok(events(g).includes('free')); assert.ok(!g.inCheck());
});

test('màn 8: chiếu hết bằng Ngộ Không được sao 3, bằng quân khác thì không', () => {
  const a = play(nan(8, '6k1/p4ppp/8/3Q4/4K3/8/PPP5/8 w - - 0 1'), 'e4d4 a7a6 d5d8'); assert.equal(a.ended.reason, 'checkmate'); assert.deepEqual(a.stars(3), [true, true, true], 'từ màn 8 bấm Hoãn không mất sao');
  const b = play(nan(8, '6k1/P4ppp/8/3Q4/3K4/8/8/8 w - - 0 1'), 'a7a8r'); assert.equal(b.ended.reason, 'checkmate'); assert.deepEqual(b.stars(0), [true, true, false]);
});

test('màn 8: Ngộ Không được thả rồi bị ăn thì mất sao 2, 6 lượt sau có phân thân', () => {
  const g = play(nan(8, '1n1r2k1/5ppp/8/3Q4/8/4K3/PPP5/8 w - - 0 1'), 'e3e4 d8d5'); assert.equal(g.pos.monkey, 127); assert.equal(g.state().clone, 6); assert.ok(events(g).includes('fall'));
  play(g, 'e4d5 h7h6 a2a3 h6h5 a3a4 h5h4'); assert.deepEqual(events(g), ['clone']);
});

test('màn 2: Vua không tự đi, qua 8 nước thì thắng, bị chiếu mà không đỡ được thì thua', () => {
  const g = nan(2); assert.ok(g.moves().every((m) => m.type !== KING)); assert.equal(g.pos.monkey, 127, 'Hậu ở đây không phải Ngộ Không');
  play(g, 'd2d3 g8h6 d3d4 h6g8 d4d5 g8h6 d5d6 h6g8 e2e3 g8h6 e3e4 h6g8 e4e5 g8h6 f2f3'); assert.equal(g.ended, null); assert.equal(g.state().movesLeft, 1); play(g, 'h6g8'); assert.deepEqual([g.ended.result, g.ended.reason], ['1-0', 'held']); assert.deepEqual(g.stars(0), [true, true, false]);
  const n = nan(2, 'r3k3/8/8/8/8/8/3P1P2/3QKB2 b - - 0 1'); play(n, 'e8d7 d1a1 a8e8'); assert.deepEqual([n.ended, n.inCheck()], [null, true]); assert.ok(n.moves().every((x) => x.toName[0] === 'e' && x.type !== KING), 'phải chặn trên cột e hoặc ăn Xe');
});

test('màn 3: bè tự trôi sau nước của Đen, ô trước bị ngắm hoặc có quân thì dừng', () => {
  const g = nan(3, '4k1n1/2p2p2/4b3/8/K7/8/1P3P2/3R1N2 w - - 0 1'); assert.ok(!g.moves('d1').some((m) => m.toName === 'd4'), 'Xe không dừng trên sông trống'); assert.ok(!g.moves('b2').some((m) => m.toName === 'b4'));
  play(g, 'f2f3 g8h6'); assert.equal(squareName(g.pos.king[WHITE]), 'b4'); assert.deepEqual(events(g), ['drift']); assert.equal(g.state().names.find((x) => x.name === 'Đứa bé').sq, parseSquare('b4'));
  play(g, 'f1g3 e6b3'); assert.deepEqual(events(g), ['stop'], 'Tượng b3 ngắm c4'); assert.ok(g.state().clear === false); play(g, 'd1c1 b3a2'); assert.equal(squareName(g.pos.king[WHITE]), 'b4');
  while (g.history.length) g.undo(); assert.equal(squareName(g.pos.king[WHITE]), 'a4');
  const w = play(nan(3, '4k1n1/8/8/8/6K1/8/8/3R4 w - - 0 1'), 'd1d2 e8e7'); assert.deepEqual([w.ended.result, w.ended.reason], ['1-0', 'arrive']);
  const late = nan(3, '6r1/3k4/8/8/K7/8/1P6/8 w - - 0 1'); assert.equal(late.state().movesLeft, 16);
});

test('màn 4: đọc thư tốn một nước, lật đúng con Mã đang bị ngắm; bắt đúng thì thắng, ăn nhầm hai người thì thua', () => {
  const g = nan(4, undefined, 1); assert.equal(g.pos.charges[0], 2); assert.equal(g.moves().filter((m) => m.power).length, 0, 'chưa ngắm con nào'); play(g, 'f2f4 a7a6'); assert.deepEqual(g.moves().filter((m) => m.power).map((m) => m.uci), ['pw:e1e5']);
  const before = g.fen().split(' ')[0]; play(g, 'pw:e1e5'); assert.equal(g.fen().split(' ')[0], before, 'quân không đổi chỗ'); assert.equal(g.turn, BLACK); assert.deepEqual(g.history.at(-1).events, [{ t: 'reveal', sq: parseSquare('e5'), bad: true }]); assert.equal(g.state().suspects[1].face, 'bad');
  play(g, 'a6a5 f4e5'); assert.deepEqual([g.ended.result, g.ended.reason], ['1-0', 'caught']); assert.deepEqual(g.stars(0), [true, true, true]);
  const c = nan(4, '2n1k1n1/p7/8/4n3/5P2/8/8/2R1K3 w - - 0 1', 2); play(c, 'f4e5 a7a6'); assert.equal(c.ended, null); assert.equal(c.history[0].events[0].t, 'wrong'); play(c, 'c1c8'); assert.deepEqual([c.ended.result, c.ended.reason], ['0-1', 'wronged']);
  const seen = new Set(Array.from({ length: 60 }, () => nan(4).start.secret)); assert.deepEqual([...seen].sort(), [0, 1, 2]);
});

test('màn 5: Hổ không ăn được quân có bạn che, không chiếu được Đường Tăng khi có người đứng sát', () => {
  const g = nan(5, '3k4/8/8/8/7r/8/3PP2P/3NK3 b - - 0 1'); assert.ok(g.moves('h4').some((m) => m.toName === 'h2'), 'Tốt lẻ thì ăn được'); const h = nan(5, '3k4/8/8/8/7r/6P1/3PP2P/3NK3 b - - 0 1'); assert.ok(h.moves('h4').some((m) => m.toName === 'h2'));
  const k = nan(5, '3k4/8/8/8/7r/7P/6P1/3NK3 b - - 0 1'); assert.ok(!k.moves('h4').some((m) => m.toName === 'h3'), 'Tốt h3 có Tốt g2 che');
  const c = play(nan(5, '3k3r/8/8/8/8/8/3P4/4K3 b - - 0 1'), 'h8h1'); assert.ok(!c.inCheck(), 'có Tốt d2 đứng sát'); const d = play(nan(5, '3k3r/8/8/8/3P4/8/8/4K3 b - - 0 1'), 'h8h1'); assert.ok(d.inCheck());
});

test('màn 6: không ai ra vành đá; thế mạng bỏ một tùy tùng để Đường Tăng sang ô an toàn', () => {
  const g = nan(6); assert.ok(g.moves().every((m) => /[b-g][2-7]/.test(m.toName))); const a = snap(g); const pw = g.moves().filter((m) => m.power); assert.ok(pw.some((m) => m.uci === 'pw:c2b3')); assert.ok(!pw.some((m) => m.toName === 'f4'), 'f4 bị Mã g6 ngắm');
  play(g, 'pw:c2b3'); assert.equal(squareName(g.pos.king[WHITE]), 'b3'); assert.equal(g.pieceAt('c2'), null); assert.equal(g.pos.charges[0], 1); assert.ok(g.state().names.every((x) => x.sq !== parseSquare('c2'))); g.undo(); assert.equal(snap(g), a);
  play(g, 'pw:c2b3 e7e6'); const last = g.moves().find((m) => m.power); play(g, last.uci); assert.equal(g.pos.charges[0], 0); assert.ok(!g.level.third.done(g));
});

test('màn 7: Lưu Bá Khâm không qua hàng 4 và không ngắm quá hàng 4', () => {
  const g = nan(7, '4k3/8/8/8/8/8/3PP3/R2NK3 w - - 0 1'); assert.deepEqual(g.moves('a1').map((m) => m.toName).sort(), ['a2', 'a3', 'a4', 'b1', 'c1']); const c = play(nan(7, '7k/8/8/8/4R3/8/8/K7 b - - 0 1'), 'h8g8 a1a2 g8f8 a2a3 f8e8'); assert.ok(!c.inCheck(), 'Vua Đen đứng trên cột e vẫn không bị chiếu');
});

test('màn 9: Bạch Long chỉ bơi trong sông, nước chẵn lặn không ai ăn được, nước lẻ thì được', () => {
  const g = play(nan(9), 'd2d3'); assert.deepEqual(g.moves('d5').map((m) => m.toName).sort(), ['b4', 'f4']); assert.ok(!g.moves('d7').some((m) => m.toName === 'd5'));
  const F = '3k4/8/8/3n4/8/2P5/4P3/3QK3 w - - 0 1'; const a = nan(9, F); assert.ok(!a.pos.dived); play(a, 'd1d5'); assert.deepEqual([a.ended.result, a.ended.reason], ['1-0', 'caught']); assert.deepEqual(a.stars(0), [true, true, true]);
  const b = play(nan(9, F), 'e2e3 d8c7'); assert.ok(b.pos.dived && b.state().dived); assert.ok(!b.moves('d1').some((m) => m.toName === 'd5'), 'đang lặn'); play(b, 'e1e2 c7c8'); assert.ok(!b.pos.dived); assert.ok(b.moves('d1').some((m) => m.toName === 'd5'));
});

test('đi ngẫu nhiên rồi lùi hết thì thế cờ, khóa băm và nước hợp lệ y như cũ; PGN đọc lại được', () => {
  const r = mulberry(81);
  for (const id of PLAYABLE) for (let k = 0; k < (id < 28 ? 25 : 5); k++) {
    const g = nan(id); const log = [snap(g)]; while (!g.ended && log.length < 50) { const l = g.moves(); g.move(l[Math.floor(r() * l.length)].uci); assert.ok(g.ended || !g.pos.attacked(g.pos.king[g.turn ^ 1], g.turn), `màn ${id}: biến cố để Vua vừa đi bị chiếu`); log.push(snap(g)); }
    const again = createGame('nan81', g.startFen, modeOf('nan81').startFrom(Object.fromEntries([...g.pgn().matchAll(/\[(\w+) "([^"]*)"\]/g)].map((x) => [x[1], x[2]])))); for (const s of parsePgnMoves(g.pgn())) assert.ok(again.move(s), s); assert.equal(snap(again), log.at(-1));
    log.pop(); while (g.history.length) { g.undo(); assert.equal(snap(g), log.pop()); }
  }
});

test('máy cấp cao biết chạy về đích ở màn 1 và biết đi thả Ngộ Không ở màn 8', () => {
  const e = variantEngine('nan81'); const r = mulberry(5); const run = (id, n) => { const g = nan(id); e.newGame(); while (!g.ended && g.history.length < n) g.move((g.turn === WHITE ? e.think(g.pos, { depth: 5 }) : chooseMove(e, g.pos, 1, r)).uci); return g; };
  const a = run(1, 40); assert.equal(a.ended.reason, 'arrive'); const b = run(8, 60); assert.ok(b.history.some((m) => m.events.some((x) => x.t === 'free'))); assert.equal(b.ended?.winner, WHITE);
});
