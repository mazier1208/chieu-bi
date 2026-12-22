// Mỗi thế cờ phải hợp lệ, có đúng một nước mở đầu, và đi theo lời giải thì chiếu hết đúng số nước.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from '../../public/js/app/puzzles.js';
import { MateSolver } from '../../public/js/chess/mate.js';
import { Position, moveToUci } from '../../public/js/chess/core.js';
import { Game } from '../../public/js/chess/game.js';

test('danh sách cờ thế: mã và tên không trùng, đủ ba mức', () => {
  assert.ok(PUZZLES.length >= 30); assert.equal(new Set(PUZZLES.map((p) => p.id)).size, PUZZLES.length); assert.equal(new Set(PUZZLES.map((p) => p.name)).size, PUZZLES.length); for (const n of [1, 2, 3]) assert.ok(PUZZLES.filter((p) => p.n === n).length >= 8);
});
test('mỗi thế cờ có đúng một nước mở đầu và lời giải ngắn nhất đúng số nước', () => {
  for (const p of PUZZLES) { const s = new MateSolver(new Position(p.fen)); assert.equal(s.length(3), p.n, `${p.name}: số nước`); const keys = s.keys(p.n).map(moveToUci); assert.deepEqual(keys, [p.line.split(' ')[0]], `${p.name}: nước mở đầu`); }
});
test('đi theo lời giải thì chiếu hết', () => {
  for (const p of PUZZLES) { const g = new Game(p.fen); const L = p.line.split(' '); assert.equal(L.length, p.n * 2 - 1, p.name); for (const m of L) assert.ok(g.move(m), `${p.name}: ${m}`); assert.equal(g.ended?.reason, 'checkmate', p.name); }
});
test('đối thủ đỡ cách nào thì bộ giải vẫn thắng đúng hẹn', () => {
  for (const p of PUZZLES) { const pos = new Position(p.fen); let left = p.n; for (;;) { const s = new MateSolver(pos); const key = s.keys(left)[0]; assert.ok(key, p.name); pos.make(key); left--; if (!pos.hasLegalMove()) { assert.ok(pos.inCheck(), p.name); assert.equal(left, 0, p.name); break; } pos.make(new MateSolver(pos).defend(left)); } }
});
