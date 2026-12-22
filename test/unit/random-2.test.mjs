import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRandomGames } from './random-games.mjs';

test('ván ngẫu nhiên khớp chess.js, nhóm 2', () => {
  const r = compareRandomGames(2027, 40);
  assert.ok(r.plies > 3500 && r.mates > 0);
});
