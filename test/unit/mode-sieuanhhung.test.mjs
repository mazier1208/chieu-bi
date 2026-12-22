import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, modeOf } from '../../public/js/modes/index.js';
import { litAt } from '../../public/js/modes/sieuanhhung.js';
import { Game } from '../../public/js/chess/game.js';
import { WHITE, BLACK, KING } from '../../public/js/chess/core.js';

const city = (fen, start) => createGame('sieuanhhung', fen, start);
const play = (g, list) => { for (const u of list.split(' ')) assert.ok(g.move(u), `không đi được ${u} ở ${g.fen()}`); return g; };
const powers = (g, from) => g.moves(from).filter((m) => m.power).map((m) => m.toName).sort().join(' ');
const S = (g) => g.pos.score.join('-');
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('danh mục: cờ thường trả về Game cũ, chế độ lạ báo lỗi', () => {
  assert.equal(createGame().constructor, Game);
  assert.equal(modeOf('sieuanhhung').name, 'Giữ Thành Phố');
  assert.equal(modeOf('constructor'), null);
  assert.throws(() => createGame('la'));
});

test('trạm đổi chỗ sau mỗi 10 ply', () => {
  assert.deepEqual([0, 9, 10, 19, 20, 29, 30].map(litAt), [0, 0, 1, 1, 0, 0, 1]);
  const g = city();
  assert.deepEqual([g.state().lit, g.state().left], [0, 10]);
  play(g, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8 b1c3');
  assert.deepEqual([g.state().lit, g.state().left], [0, 1]);
  const last = g.move('b8c6');
  assert.deepEqual([g.state().lit, g.state().left], [1, 10]);
  assert.ok(last.events.some((e) => e.t === 'swap' && e.lit === 1));
});

test('Đen bắt đầu với 3 điểm, giữ nhiều quân hơn trên trạm sáng thì được 1 điểm', () => {
  const g = city();
  assert.equal(S(g), '0-3');
  play(g, 'e2e4'); assert.equal(S(g), '1-3');
  play(g, 'e7e5'); assert.equal(S(g), '1-3', 'bằng quân thì không được điểm');
  play(g, 'g1f3'); assert.equal(S(g), '1-3');
  play(g, 'd7d5'); assert.equal(S(g), '1-4', 'chỉ tính điểm cho bên vừa đi');
});

test('trạm đang tắt không cho điểm, trạm vừa sáng thì có', () => {
  const g = city('4k3/8/8/8/1N6/8/8/4K3 w - - 0 1', { turn: 0 });
  play(g, 'e1e2'); assert.equal(S(g), '0-3');
  const h = city('4k3/8/8/8/1N6/8/8/4K3 w - - 0 1', { turn: 10 });
  play(h, 'e1e2'); assert.equal(S(h), '1-3');
});

test('Vua đứng trên trạm tính là 2 quân', () => {
  const g = city('4k3/8/8/4p3/4K3/8/8/8 w - - 0 1', { turn: 0 });
  assert.deepEqual(g.pos.held(0), [2, 1]);
  const h = city('4k3/8/8/4p3/8/4K3/8/8 w - - 0 1', { turn: 0 });
  play(h, 'e3e4'); assert.equal(S(h), '1-3');
});

test('ăn Tốt 1 điểm, ăn quân khác 2 điểm, bắt Tốt qua đường 1 điểm', () => {
  const pawn = play(city('4k3/8/8/8/8/1p6/8/1R2K3 w - - 0 1'), 'b1b3'); assert.equal(S(pawn), '1-3');
  const rook = play(city('4k3/8/8/8/8/1r6/8/1R2K3 w - - 0 1'), 'b1b3'); assert.equal(S(rook), '2-3');
  const ep = play(city('4k3/8/8/pP6/8/8/8/4K3 w - a6 0 1'), 'b5a6'); assert.equal(S(ep), '1-3');
  const both = play(city('4k3/8/8/3p4/8/2N5/8/4K3 w - - 0 1'), 'c3d5'); assert.equal(S(both), '2-3', 'ăn Tốt và giữ trạm');
  assert.deepEqual(both.history[0].events.map((e) => [e.t, e.by, e.why]), [['score', 1, 'take'], ['score', 1, 'hold']]);
});

test('mỗi mốc 5 điểm nạp 1 lần năng lực, giữ tối đa 2, mốc 30 không nạp', () => {
  const FEN = '4k3/8/8/8/8/1r6/8/1R2K3 w - - 0 1';
  const at = (score, charges = 0) => play(city(FEN, { score: [score, 3], charges: [charges, 0] }), 'b1b3').pos.charges[0];
  assert.equal(at(2), 0);
  assert.equal(at(3), 1);
  assert.equal(at(4), 1);
  assert.equal(at(3, 2), 2);
  assert.equal(at(24), 1);
  assert.equal(at(5), 0, 'mốc đã qua không nạp lại');
  const win = play(city(FEN, { score: [28, 3] }), 'b1b3'); assert.equal(win.pos.charges[0], 0);
});

test('Đen có mốc 5 như Trắng, tính từ 3 điểm', () => {
  const g = play(city('1r2k3/8/1R6/8/8/8/8/4K3 b - - 0 1', { turn: 1 }), 'b8b6');
  assert.equal(S(g), '0-5'); assert.deepEqual(g.pos.charges, [0, 1]);
});

test('không còn lượt năng lực thì không có nước năng lực', () => {
  const g = city(); assert.equal(g.moves().filter((m) => m.power).length, 0);
  assert.equal(g.move('pw:g1f4'), null);
  assert.equal(g.moves().length, 20);
});

test('năng lực Xe: xuyên đúng 1 quân bất kỳ, được ăn', () => {
  const g = city('4k3/8/8/2p5/8/8/2P5/2R1K3 w - - 0 1', { charges: [1, 0] });
  assert.equal(powers(g, 'c1'), 'c3 c4 c5 f1 g1 h1');
  const i = g.move('pw:c1c5');
  assert.equal(i.captured, 1); assert.equal(i.san, '*Rc1xc5'); assert.deepEqual(g.pos.charges, [0, 0]);
  assert.ok(g.pieceAt('c2'), 'quân bị xuyên không sao');
  // Hai quân liền nhau: không xuyên được quân thứ hai, nhưng ăn được nếu là quân địch.
  assert.equal(powers(city('4k3/8/8/8/2p5/2P5/2P5/2R4K w - - 0 1', { charges: [1, 0] }), 'c1'), '');
});

test('năng lực Mã nhảy (3,1), Hậu nhảy như Mã, đều được ăn', () => {
  const n = city('4k3/8/8/8/5p2/8/8/4K1N1 w - - 0 1', { charges: [1, 0] });
  assert.equal(powers(n, 'g1'), 'd2 f4 h4'); assert.equal(n.move('pw:g1f4').captured, 1);
  const q = city('4k3/8/8/3p4/8/8/2Q5/4K3 w - - 0 1', { charges: [1, 0] });
  assert.equal(powers(q, 'c2'), 'a1 a3 b4 d4 e3'); assert.equal(q.move('pw:c2c4'), null);
  assert.equal(city('4k3/8/8/8/3p4/8/2Q5/4K3 w - - 0 1', { charges: [1, 0] }).move('pw:c2d4').captured, 1);
});

test('năng lực Tượng bước 1 ô ngang dọc, không ăn; Tốt bước chéo lên ô trống, không vào hàng cuối', () => {
  const b = city('4k3/8/8/8/3p4/3B4/8/4K3 w - - 0 1', { charges: [1, 0] });
  assert.equal(powers(b, 'd3'), 'c3 d2 e3'); assert.equal(b.move('pw:d3d4'), null);
  const p = city('4k3/P7/8/8/8/2p5/3P4/4K3 w - - 0 1', { charges: [1, 0] });
  assert.equal(powers(p, 'd2'), 'e3'); assert.equal(powers(p, 'a7'), ''); assert.equal(p.move('pw:d2c3'), null);
  const black = city('4k3/3p4/8/8/8/8/p7/4K3 b - - 0 1', { charges: [0, 1], turn: 1 });
  assert.equal(powers(black, 'd7'), 'c6 e6'); assert.equal(powers(black, 'a2'), '');
});

test('Vua không có năng lực, năng lực không ăn được Vua và không để Vua mình bị chiếu', () => {
  const g = city('4k3/8/8/8/4r3/8/4B3/4K3 w - - 0 1', { charges: [2, 0] });
  assert.equal(powers(g, 'e1'), ''); assert.equal(powers(g, 'e2'), 'e3');
  assert.equal(city('8/8/8/8/5k2/8/8/K5N1 w - - 0 1', { charges: [1, 0] }).move('pw:g1f4'), null);
});

test('năng lực không tạo ra chiếu, nhưng cứu được Vua khỏi chiếu hết', () => {
  // Mã h7 với tới e8 theo hình (3,1): không phải là chiếu.
  const calm = city('4k3/7N/8/8/8/8/8/4K3 b - - 0 1', { charges: [1, 0], turn: 1 }); assert.equal(calm.inCheck(), false);
  const FEN = '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1';
  assert.equal(play(city(FEN), 'a1a8').ended.reason, 'checkmate');
  // Còn năng lực thì Mã g5 nhảy hình (3,1) về f8 chắn được.
  const saved = play(city('6k1/5ppp/8/6n1/8/8/8/R5K1 w - - 0 1', { charges: [0, 1] }), 'a1a8');
  assert.equal(saved.ended, null); assert.equal(saved.history[0].mate, false);
  assert.ok(saved.moves().length && saved.moves().every((m) => m.power)); assert.ok(saved.move('pw:g5f8'));
});

test('dùng năng lực là mất lượt đi thường', () => {
  const g = city(undefined, { charges: [1, 0] }); play(g, 'pw:g1f4'); assert.equal(g.turn, BLACK); assert.equal(g.history.length, 1);
});

test('đủ 30 điểm thì thắng; vừa đủ điểm vừa chiếu hết tính là chiếu hết', () => {
  const g = play(city('4k3/8/8/8/8/1r6/8/1R2K3 w - - 0 1', { score: [28, 3] }), 'b1b3');
  assert.deepEqual([g.ended.reason, g.ended.winner], ['points', WHITE]); assert.equal(g.move('e8e7'), null);
  assert.equal(play(city('4k3/8/8/8/8/1p6/8/1R2K3 w - - 0 1', { score: [28, 3] }), 'b1b3').ended, null);
  const mate = play(city('r5k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', { score: [28, 3] }), 'a1a8');
  assert.equal(mate.ended.reason, 'checkmate'); assert.equal(mate.pos.score[0], 30);
  const black = play(city('1r2k3/8/1R6/8/8/8/8/4K3 b - - 0 1', { score: [0, 28], turn: 1 }), 'b8b6');
  assert.deepEqual([black.ended.reason, black.ended.winner, black.ended.result], ['points', BLACK, '0-1']);
});

test('đang bị chiếu vẫn ghi điểm nếu nước đi hợp lệ', () => {
  const g = city('4r1k1/8/8/8/8/2N5/8/4K3 w - - 0 1'); assert.ok(g.inCheck()); play(g, 'c3e4'); assert.equal(S(g), '1-3');
});

test('hai Vua trơ trọi vẫn chơi tiếp vì còn thắng được bằng điểm; hết giờ và đầu hàng luôn là thua', () => {
  const g = city('4k3/8/8/8/8/8/8/4K3 w - - 0 1'); play(g, 'e1e2 e8e7'); assert.equal(g.ended, null);
  g.flag(WHITE); assert.equal(g.ended.result, '0-1');
  const h = city('4k3/8/8/8/8/8/8/4K3 w - - 0 1'); h.resign(BLACK); assert.equal(h.ended.result, '1-0');
});

test('lặp thế cờ tính cả điểm: điểm khác nhau thì không phải lặp', () => {
  const g = play(city(), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'); assert.equal(g.drawClaim(), 'threefold');
  const h = play(city(), 'e2e4 a7a6 g1f3 b8c6 f3g1 c6b8 g1f3 b8c6'); assert.equal(h.repetitions(), 1);
});

test('ký hiệu và PGN của nước năng lực đọc ngược lại được', () => {
  const g = play(city(undefined, { charges: [1, 0] }), 'pw:g1f4 e7e5'); assert.equal(g.history[0].san, '*Ng1-f4');
  assert.match(g.pgn(), /\[Variant "Giữ Thành Phố"\]/);
  const h = city(undefined, { charges: [1, 0] }); assert.ok(h.move('*Ng1-f4')); assert.equal(h.history[0].uci, 'pw:g1f4');
});

test('200 ván ngẫu nhiên: hoàn tác, chạy lại và băm luôn khớp, mỗi bên đúng 1 Vua', () => {
  const rnd = mulberry(2026); const why = {}; let used = 0;
  for (let k = 0; k < 200; k++) {
    const g = city(); const seen = [];
    const snap = () => `${g.fen()}|${g.pos.score}|${g.pos.charges}|${g.pos.lo}|${g.pos.hi}|${g.pos.turnNo}`;
    for (let i = 0; i < 240 && !g.ended; i++) {
      const list = g.moves(); assert.ok(list.length); seen.push(snap());
      const pw = list.filter((m) => m.power); const pool = pw.length && rnd() < 0.5 ? pw : list; const m = pool[Math.floor(rnd() * pool.length)];
      const info = g.move(m.uci); assert.ok(info); if (info.power) used++;
      for (const c of [WHITE, BLACK]) assert.equal(g.pieces().filter((p) => p.type === KING && p.color === c).length, 1);
      assert.ok(g.pos.charges.every((x) => x >= 0 && x <= 2)); assert.ok(!info.captured || info.captured !== KING);
    }
    const end = g.ended ?? null; const list = g.uciList(); const fin = snap();
    const r = city(); for (const u of list) assert.ok(r.move(u)); assert.deepEqual(r.ended, end); assert.equal(`${r.fen()}|${r.pos.score}|${r.pos.charges}|${r.pos.lo}|${r.pos.hi}|${r.pos.turnNo}`, fin);
    while (g.history.length) { g.undo(); assert.equal(snap(), seen.pop()); }
    why[end?.reason ?? 'dang do'] = (why[end?.reason ?? 'dang do'] ?? 0) + 1;
  }
  assert.ok(used > 200, `chỉ dùng ${used} lần năng lực`); assert.ok(why.points > 0 && why.checkmate > 0, JSON.stringify(why));
});

test('khi chưa có năng lực, danh sách nước giống hệt cờ thường', () => {
  const rnd = mulberry(7); const uci = (x) => x.moves().map((m) => m.uci).sort().join();
  for (let k = 0; k < 40; k++) { const a = new Game(); const b = city(); for (let i = 0; i < 80 && !a.ended && !b.ended; i++) { b.pos.charges.fill(0); assert.equal(uci(a), uci(b)); const l = a.moves(); const m = l[Math.floor(rnd() * l.length)].uci; a.move(m); b.move(m); } }
});

test('máy đánh: chỉ đi nước hợp lệ, thấy nước đủ điểm, biết chặn đối thủ đủ điểm', async () => {
  const { variantEngine } = await import('../../public/js/ai/variant.js'); const { chooseMove } = await import('../../public/js/ai/engine.js');
  const e = variantEngine('sieuanhhung'); const rnd = mulberry(5); const g = city();
  for (let i = 0; i < 80 && !g.ended; i++) assert.ok(g.move(chooseMove(e, g.pos, 1 + (i % 2) * 2, rnd).uci));
  // Xe ăn Xe là đủ 30 điểm, tốt hơn mọi nước khác.
  e.newGame(); assert.equal(e.think(city('4k3/8/8/8/8/1r6/8/1R2K3 w - - 0 1', { score: [28, 3] }).pos, { depth: 4, time: 1500 }).uci, 'b1b3');
  // Đen sắp ăn Mã b4 để đủ điểm nên Trắng phải cứu Mã.
  e.newGame(); const s = city('1r2k3/8/8/8/1N6/8/8/4K3 w - - 0 1', { score: [0, 28] }); const u = e.think(s.pos, { depth: 4, time: 1500 }).uci; assert.ok(u.startsWith('b4'), u);
});
