import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine, LEVELS, chooseMove, MATE } from '../../public/js/ai/engine.js';
import { Position } from '../../public/js/chess/core.js';
import { Game } from '../../public/js/chess/game.js';
import { openingName, bookMove } from '../../public/js/chess/openings.js';

test('máy tìm ra chiếu hết trong 1, 2 và 3 nước', () => {
  const cases = [
    ['r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1', 'h5f7', 1],
    ['r2qkb1r/pp2nppp/3p4/2pNN1B1/2BnP3/3P4/PPP2PPP/R2bK2R w KQkq - 1 1', 'd5f6', 3],
    ['1k1r4/pp1b1R2/3q2pp/4p3/2B5/4Q3/PPP2B2/2K5 b - - 0 1', 'd6d1', 5],
  ];
  for (const [fen, best, plies] of cases) {
    const r = new Engine().think(new Position(fen), { time: 3000 });
    assert.equal(r.uci, best);
    assert.equal(r.score, MATE - plies);
  }
});

test('máy không làm thay đổi thế cờ và luôn trả về nước hợp lệ ở mọi cấp', () => {
  const engine = new Engine();
  for (let level = 1; level <= LEVELS.length; level++) {
    const g = new Game('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
    const before = g.fen();
    const cfg = LEVELS[level - 1];
    const saved = cfg.time;
    if (saved) cfg.time = 120;
    const r = chooseMove(engine, g.pos, level);
    cfg.time = saved;
    assert.equal(g.fen(), before);
    assert.ok(g.move(r.uci), `cấp ${level}: ${r.uci}`);
  }
});

test('máy tránh lặp nước khi đang thắng', () => {
  const g = new Game('7k/8/8/8/8/8/3Q4/K7 w - - 0 1');
  const engine = new Engine();
  let moves = 0;
  while (!g.ended && moves++ < 60) {
    const r = engine.think(g.pos, { time: 60 });
    assert.ok(g.move(r.uci));
  }
  assert.equal(g.ended?.reason, 'checkmate');
});

test('nhận diện khai cuộc và sách khai cuộc hợp lệ', () => {
  const g = new Game();
  for (const m of ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']) g.move(m);
  assert.equal(openingName(g.uciList()), 'Phòng thủ Sicilia, biến Najdorf');
  assert.equal(openingName(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']), 'Khai cuộc Tây Ban Nha');
  assert.equal(openingName([]), '');
  assert.ok(['e2e4', 'd2d4', 'c2c4', 'g1f3', 'f2f4', 'b2b3'].includes(bookMove([])));
  assert.equal(bookMove(['a2a3', 'a7a6']), null);
});
