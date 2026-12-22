import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { Position } from '../../public/js/chess/core.js';
import { Game } from '../../public/js/chess/game.js';

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Chơi `games` ván ngẫu nhiên và so từng nước với chess.js: nước đi, SAN, FEN, chiếu hết, hết nước đi.
export function compareRandomGames(seed, games) {
  const rnd = mulberry(seed);
  let plies = 0;
  let mates = 0;
  let stalemates = 0;
  let dead = 0;
  for (let g = 0; g < games; g++) {
    const ref = new Chess();
    const mine = new Game();
    for (let i = 0; i < 260; i++) {
      const a = ref.moves({ verbose: true });
      const b = mine.pos.legalMoves();
      assert.equal(b.length, a.length, ref.fen());
      if (!a.length) break;
      const pick = a[Math.floor(rnd() * a.length)];
      ref.move(pick);
      const done = mine.move({ from: pick.from, to: pick.to, promotion: pick.promotion });
      assert.ok(done, `${pick.san} ${pick.before}`);
      assert.equal(done.san, pick.san);
      assert.equal(done.after.split(' ').slice(0, 3).join(' '), ref.fen().split(' ').slice(0, 3).join(' '));
      assert.equal(done.after.split(' ').slice(4).join(' '), ref.fen().split(' ').slice(4).join(' '));
      assert.equal(mine.inCheck(), ref.inCheck());
      plies++;
      if (ref.isCheckmate()) { assert.equal(mine.ended.reason, 'checkmate'); mates++; break; }
      if (ref.isStalemate()) { assert.equal(mine.ended.reason, 'stalemate'); stalemates++; break; }
      if (ref.isInsufficientMaterial()) { assert.equal(mine.ended?.reason, 'insufficient'); dead++; break; }
      if (mine.ended) { assert.ok(['fivefold', 'seventyfive'].includes(mine.ended.reason), `${mine.ended.reason} ${ref.fen()}`); break; }
    }
    // Hoàn tác toàn bộ phải quay về thế ban đầu.
    while (mine.undo());
    assert.equal(mine.fen(), new Position().fen());
  }
  return { plies, mates, stalemates, dead };
}
