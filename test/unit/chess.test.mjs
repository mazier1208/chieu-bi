import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, parsePgnMoves, WHITE } from '../../public/js/chess/game.js';

test('nhập thành: bị chặn khi Vua đi qua ô bị tấn công, mất quyền khi Xe bị ăn', () => {
  const g = new Game('r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1');
  assert.deepEqual(g.moves('e1').filter((m) => m.castle).map((m) => m.castle), ['Q']);
  const h = new Game('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  h.move('h1h8');
  assert.equal(h.fen().split(' ')[2], 'Qq');
  assert.ok(h.move('e8e7'));
  assert.equal(h.fen().split(' ')[2], 'Q');
});

test('bắt tốt qua đường: đúng ô bị ăn và không được khi lộ mặt Vua', () => {
  const g = new Game();
  for (const m of ['e4', 'a6', 'e5', 'd5']) assert.ok(g.move(m));
  const m = g.move('exd6');
  assert.equal(m.enPassant, true);
  assert.equal(m.captureSquare, 0x43);
  const pinned = new Game('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1');
  assert.equal(pinned.moves('e5').some((x) => x.enPassant), false);
});

test('phong cấp đủ 4 loại quân, mặc định phong Hậu', () => {
  const g = new Game('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.deepEqual(g.moves('a7').map((m) => m.uci).sort(), ['a7a8b', 'a7a8n', 'a7a8q', 'a7a8r']);
  assert.equal(g.move({ from: 'a7', to: 'a8' }).san, 'a8=Q');
});

test('lặp thế cờ: 3 lần được yêu cầu hòa, 5 lần tự động hòa', () => {
  const g = new Game();
  const loop = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
  for (const m of loop) g.move(m);
  assert.equal(g.drawClaim(), null);
  for (const m of loop) g.move(m);
  assert.equal(g.repetitions(), 3);
  assert.equal(g.drawClaim(), 'threefold');
  assert.equal(g.ended, null);
  for (let i = 0; i < 2; i++) for (const m of loop) g.move(m);
  assert.equal(g.ended.reason, 'fivefold');
});

test('quyền bắt tốt qua đường ảnh hưởng tới việc tính lặp thế cờ', () => {
  // Sau e4 lần đầu, Đen có thể bắt qua đường nên thế cờ khác với các lần lặp sau.
  const g = new Game('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1');
  g.move('e4');
  for (const m of ['Kd7', 'Kd2', 'Ke8', 'Ke1', 'Kd7', 'Kd2', 'Ke8', 'Ke1']) assert.ok(g.move(m), m);
  assert.equal(g.repetitions(), 2);
});

test('luật 50 nước và 75 nước', () => {
  const g = new Game('4k3/8/8/8/8/8/8/R3K3 w - - 99 80');
  assert.equal(g.drawClaim(), null);
  g.move('Ra2');
  assert.equal(g.drawClaim(), 'fifty');
  assert.ok(g.claimDraw());
  assert.equal(g.ended.reason, 'fifty');
  const h = new Game('4k3/8/8/8/8/8/8/R3K3 w - - 149 110');
  h.move('Ra2');
  assert.equal(h.ended.reason, 'seventyfive');
  // Chiếu hết ở nước thứ 75 vẫn được ưu tiên (Điều 9.6.2).
  const k = new Game('7k/8/6K1/8/8/8/8/R7 w - - 149 110');
  k.move('Ra8');
  assert.equal(k.ended.reason, 'checkmate');
});

test('không đủ quân chiếu hết', () => {
  const dead = (fen) => new Game(fen).isDeadPosition();
  assert.ok(dead('8/8/4k3/8/8/3K4/8/8 w - - 0 1'));
  assert.ok(dead('8/8/4k3/8/8/3KN3/8/8 w - - 0 1'));
  assert.ok(dead('8/8/4k3/8/8/3KB3/8/8 w - - 0 1'));
  assert.ok(dead('8/2b5/4k3/8/8/3K4/3B4/8 w - - 0 1'), 'hai Tượng cùng màu ô');
  assert.equal(dead('8/3b4/4k3/8/8/3K4/3B4/8 w - - 0 1'), false, 'hai Tượng khác màu ô');
  assert.equal(dead('8/8/4k3/8/8/3KNN2/8/8 w - - 0 1'), false);
  assert.equal(dead('8/8/4k3/8/8/3KP3/8/8 w - - 0 1'), false);
});

test('hết giờ: thua, hoặc hòa khi đối thủ không thể chiếu hết', () => {
  const g = new Game();
  g.flag(WHITE);
  assert.deepEqual([g.ended.result, g.ended.reason], ['0-1', 'timeout']);
  const h = new Game('8/8/4k3/8/8/3K1Q2/8/8 w - - 0 1');
  h.flag(WHITE);
  assert.deepEqual([h.ended.result, h.ended.reason], ['1/2-1/2', 'timeoutDraw']);
  // Đen chỉ còn Mã nhưng Trắng có Tốt: vẫn có thể bị chiếu hết nên Trắng thua.
  const k = new Game('8/8/4k1n1/8/8/3KP3/8/8 w - - 0 1');
  k.flag(WHITE);
  assert.equal(k.ended.reason, 'timeout');
});

test('ván bất hủ (Anderssen - Kieseritzky 1851) và PGN', () => {
  const pgn = `1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5
  9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2
  18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7# 1-0`;
  const g = new Game();
  for (const s of parsePgnMoves(pgn)) assert.ok(g.move(s), s);
  assert.equal(g.ended.reason, 'checkmate');
  assert.equal(g.ended.winner, WHITE);
  const out = g.pgn({ White: 'Anderssen "Adolf"' });
  assert.ok(out.includes('23. Be7# 1-0'));
  assert.ok(out.includes('[White "Anderssen \\"Adolf\\""]'));
  assert.deepEqual(Game.fromUci(g.uciList()).fen(), g.fen());
});

test('từ chối nước đi sai luật và FEN sai', () => {
  const g = new Game();
  for (const bad of ['e2e5', 'e1e2', 'Ke2', 'O-O', 'a7a6', '', 'zz']) assert.equal(g.move(bad), null, bad);
  assert.equal(g.move({ from: 'e2', to: 'e9' }), null);
  for (const bad of ['', '8/8/8/8/8/8/8/8 w - - 0 1', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1', 'P6k/8/8/8/8/8/8/K7 w - - 0 1', '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1']) {
    assert.throws(() => new Game(bad), bad);
  }
});
