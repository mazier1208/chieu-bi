import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRandomGames } from './random-games.mjs';

test('ván ngẫu nhiên khớp chess.js, nhóm 3', () => {
  const r = compareRandomGames(2028, 40);
  assert.ok(r.plies > 3500 && r.mates > 0);
});
