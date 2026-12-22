import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, modeOf } from '../../public/js/modes/index.js';
import { JourneyPosition } from '../../public/js/modes/tayduky.js';
import { parsePgnMoves } from '../../public/js/chess/game.js';
import { WHITE, BLACK, KING, PAWN, KNIGHT, QUEEN, squareName, parseSquare } from '../../public/js/chess/core.js';

const jour = (fen, start) => createGame('tayduky', fen, start);
const play = (g, list) => { for (const u of list.split(' ')) assert.ok(g.move(u), `không đi được ${u} ở ${g.fen()}`); return g; };
const flights = (g) => g.moves().filter((m) => m.power).map((m) => m.toName);
const at = (g, s) => { const p = g.pieceAt(s); return p ? `${p.color ? 'b' : 'w'}${' PNBRQK'[p.type]}` : ''; };
const mulberry = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const snap = (g) => JSON.stringify([g.fen(), g.pos.repetitionKey(), g.pos.lo, g.pos.hi, g.pos.monkey, g.pos.clouds, g.pos.due, g.pos.used, g.pos.half]);

test('có trong danh mục, ván mới có 3 lượt cưỡi mây và 4 Tiểu yêu', () => {
  assert.equal(modeOf('tayduky').name, 'Thỉnh Kinh'); assert.equal(modeOf('tayduky').about.length, 3);
  const s = jour().state(); assert.deepEqual([s.clouds, s.imps, s.left, s.next, s.steps, squareName(s.monkey)], [3, 4, 4, 12, 7, 'd1']);
});

test('Đường Tăng tới hàng 8 bằng nước hợp lệ thì Trắng thắng', () => {
  const g = play(jour('8/4K3/8/8/8/8/k7/8 w - - 0 1'), 'e7e8');
  assert.deepEqual(g.ended, { result: '1-0', reason: 'arrive', winner: WHITE }); assert.equal(g.history[0].events.at(-1).t, 'win');
  const take = play(jour('3r4/4K3/8/8/8/8/k7/8 w - - 0 1'), 'e7d8'); assert.equal(take.ended.reason, 'arrive');
});

test('ô đích đang bị ngắm thì không vào được, quân khác tới hàng 8 không tính', () => {
  assert.equal(jour('r7/4K3/8/8/8/8/k7/8 w - - 0 1').move('e7e8'), null);
  const g = play(jour('8/R7/8/4K3/8/8/1k6/8 w - - 0 1'), 'a7a8'); assert.equal(g.ended, null);
  const b = play(jour('8/8/8/4K3/8/8/k7/8 b - - 0 1'), 'a2a1'); assert.equal(b.ended, null, 'Vua Đen ở hàng 1 không tính');
});

test('chiếu hết vẫn thắng cho cả hai bên', () => {
  const g = play(jour(undefined, { clouds: 0 }), 'f2f3 e7e5 g2g4 d8h4'); assert.deepEqual([g.ended.reason, g.ended.winner], ['checkmate', BLACK]);
  const saved = play(jour(), 'f2f3 e7e5 g2g4 d8h4'); assert.equal(saved.ended, null, 'còn mây thì Ngộ Không bay về đỡ'); assert.deepEqual(flights(saved).sort(), ['f2', 'g3']);
  const w = play(jour('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1'), 'a1a8'); assert.deepEqual([w.ended.reason, w.ended.winner], ['checkmate', WHITE]);
});

test('Cân đẩu vân: bay tới mọi ô trống, tốn lượt mây, không ăn quân', () => {
  const g = jour(); const to = flights(g); assert.ok(to.length >= 20 && to.includes('a3') && to.includes('h6'));
  assert.ok(!to.some((s) => g.pieceAt(s)), 'không bay vào ô có quân');
  const m = g.move({ from: 'd1', to: 'h5', power: true }); assert.deepEqual([m.uci, m.san, m.kind], ['pw:d1h5', '*Qd1-h5', 'action']);
  assert.deepEqual([g.pos.clouds, squareName(g.pos.monkey), g.turn], [2, 'h5', BLACK]);
  play(g, 'a7a6 pw:h5b4 a6a5 pw:b4h3 b7b6'); assert.equal(g.pos.clouds, 0); assert.equal(flights(g).length, 0, 'hết mây');
});

test('Cân đẩu vân không được chiếu Vua Đen', () => {
  const g = jour('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1'); const to = flights(g);
  for (const s of ['e4', 'a8', 'h5', 'b5', 'd7', 'f8']) assert.ok(!to.includes(s), s); assert.ok(to.includes('g4') && to.includes('c4'));
  assert.ok(g.moves('a1').some((m) => !m.power && m.toName === 'a8'), 'nước thường vẫn chiếu được');
});

test('Cân đẩu vân phải giữ Đường Tăng an toàn, và cứu được Đường Tăng khi bị chiếu', () => {
  const pin = jour('4r1k1/8/8/8/8/8/4Q3/4K3 w - - 0 1'); assert.ok(flights(pin).every((s) => s[0] === 'e'), 'bị ghim thì chỉ bay dọc cột e');
  const g = play(jour('6k1/8/8/7Q/8/8/PP5r/K7 b - - 0 1', { turn: 1 }), 'h2h1'); assert.ok(g.inCheck()); assert.deepEqual(flights(g).sort(), ['b1', 'c1', 'd1', 'e1', 'f1'], 'g1 chiếu Vua Đen nên không được');
});

test('Hậu phong cấp không phải Ngộ Không', () => {
  const g = play(jour('7k/P7/8/8/8/8/8/3QK3 w - - 0 1', { turn: 0 }), 'a7a8q'); assert.equal(squareName(g.pos.monkey), 'd1');
  play(g, 'h8h7'); assert.ok(g.moves('d1').some((m) => m.power)); assert.ok(!g.moves('a8').some((m) => m.power));
  const alone = play(jour('7k/P7/8/8/8/8/8/4K3 w - - 0 1'), 'a7a8r h8h7'); assert.equal(alone.pos.clouds, 0); assert.equal(flights(alone).length, 0);
});

test('Ngộ Không bị ăn: 6 ply sau có Mã ở d1, mất hết lượt mây', () => {
  const g = play(jour('4k3/8/8/3q4/8/8/8/3QK3 b - - 0 1', { turn: 1 }), 'd5d1 e1d1'); assert.equal(g.pos.clouds, 0); assert.equal(g.state().clone, 5);
  play(g, 'e8e7 d1e1 e7e8 e1f1'); assert.equal(at(g, 'd1'), ''); const m = g.move('e8e7'); assert.equal(at(g, 'd1'), 'wN'); assert.ok(m.events.some((e) => e.t === 'clone' && e.sq === parseSquare('d1')));
  assert.equal(g.state().clone, 0); g.undo(); assert.equal(at(g, 'd1'), ''); assert.equal(g.state().clone, 1);
});

test('d1 có quân thì phân thân hiện ở ô trống tiếp theo, và chỉ một lần', () => {
  const g = play(jour('4k3/8/8/3q4/8/8/8/3QK3 b - - 0 1', { turn: 1, imps: 0 }), 'd5d1 e1d1 e8e7 d1e1 e7e8 e1d1 e8e7'); assert.equal(at(g, 'd1'), 'wK'); assert.equal(at(g, 'c1'), 'wN');
  play(g, 'd1e1 e7e8 e1f1 e8e7 f1e1 e7e8 e1f1 e8e7'); assert.equal(g.pieces().filter((p) => p.type === KNIGHT).length, 1); assert.equal(g.state().clone, 0);
});

test('phân thân mà chiếu Vua Đen ngay sau lượt Đen thì hoãn 1 ply', () => {
  const p = new JourneyPosition('8/8/8/8/3k4/8/8/6K1 b - - 0 1', { imps: 0, turn: 7 }); p.due = 8; p.used = 1;
  const m = p.legalMoves().find((x) => p.uci(x) === 'd4e3'); p.make(m); assert.equal(p.board[parseSquare('d1')], 0, 'hoãn'); assert.ok(p.due);
  const k = p.legalMoves().find((x) => p.uci(x) === 'g1h1'); p.make(k); assert.equal(p.board[parseSquare('d1')], KNIGHT, 'hiện ở ply sau'); assert.ok(p.inCheck(), 'lúc này tới lượt Đen nên chiếu bình thường');
});

const TO12 = 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8 b1c3 b8c6 c3b1';
test('ply 12: Đen phải chọn 1 ô trống ở hàng 7 ngay trong nước đi', () => {
  const h = play(jour('rnbqkbnr/pp1ppp1p/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), TO12); const list = h.moves().filter((m) => m.uci.startsWith('c6b8')); assert.deepEqual(list.map((m) => m.uci).sort(), ['c6b8@c7', 'c6b8@g7']);
  assert.equal(h.move('c6b8'), null, 'thiếu ô gọi yêu thì không đi được'); const m = h.move('c6b8@g7'); assert.equal(m.san, 'Nb8@g7'); assert.equal(at(h, 'g7'), 'bP'); assert.equal(h.turn, WHITE, 'không tốn lượt');
  assert.deepEqual([h.state().came, h.state().left, h.state().next], [1, 3, 12]); h.undo(); assert.equal(at(h, 'g7'), ''); assert.ok(h.state().dropDue);
});

test('hàng 7 đầy thì lần gọi yêu đó mất, nước đi vẫn bình thường', () => {
  const g = play(jour(), TO12); const m = g.moves().find((x) => x.uci === 'c6b8'); assert.ok(m); assert.equal(m.drop, -1); g.move('c6b8'); assert.equal(g.pieces().length, 32); assert.equal(g.state().left, 3);
  const h = play(jour(), TO12); assert.ok(h.move('e7e5@e7'), 'ô vừa rời đi cũng dùng được'); assert.equal(at(h, 'e7'), 'bP'); assert.equal(at(h, 'e5'), 'bP');
});

test('Tiểu yêu không được đặt chiếu Đường Tăng, và đi như Tốt Đen', () => {
  const g = jour('k7/8/3K4/8/8/8/8/8 b - - 0 1', { turn: 11 }); const files = g.moves().filter((m) => m.uci.startsWith('a8b8')).map((m) => m.uci.slice(5)); assert.deepEqual(files.sort(), ['a7', 'b7', 'd7', 'f7', 'g7', 'h7']);
  g.move('a8b8@h7'); play(g, 'd6d5'); assert.ok(g.moves('h7').some((m) => m.toName === 'h5'), 'đi 2 ô ở nước đầu'); assert.ok(g.moves('h7').some((m) => m.toName === 'h6'));
});

test('đủ số Tiểu yêu thì thôi, chọn 0 thì không có con nào', () => {
  const none = jour(undefined, { imps: 0 }); play(none, TO12); assert.equal(none.state().dropDue, false); assert.equal(none.state().next, 0);
  const g = jour('k7/8/8/8/8/8/8/K7 w - - 0 1', { imps: 2 }); const r = mulberry(5); let n = 0; while (n < 40 && !g.ended) { const l = g.moves().filter((m) => m.type === KING && m.toName[1] !== '7' && m.toName[1] !== '8' || m.color === BLACK && m.type === KING); g.move(l[Math.floor(r() * l.length)].uci); n++; }
  assert.equal(g.history.flatMap((h) => h.events).filter((e) => e.t === 'imp').length, 2);
  for (const bad of [-1, 9, 2.5, 'x', undefined]) assert.equal(jour(undefined, { imps: bad }).pos.imps, 4);
});

test('Đen có thể có hơn 16 quân, tối đa 8 Tiểu yêu', () => {
  const g = jour(undefined, { imps: 8 }); const r = mulberry(11); let most = 0;
  for (let i = 0; i < 97 && !g.ended; i++) { const l = g.moves().filter((m) => !m.captured && !(m.type === KING)); g.move((l.length ? l : g.moves())[Math.floor(r() * (l.length || g.moves().length))].uci); most = Math.max(most, g.pieces().filter((p) => p.color === BLACK).length); }
  assert.ok(most > 16, `nhiều nhất ${most}`);
  assert.throws(() => createGame('', 'nnnnknnn/nnnnnnnn/n7/8/8/8/8/4K3 w - - 0 1'), /Quá nhiều quân/);
});

test('hòa: hết nước đi, lặp thế cờ; ván chỉ còn hai Vua vẫn chơi tiếp', () => {
  const g = jour('8/8/4k3/8/8/8/8/4K3 w - - 0 1', { imps: 0 }); play(g, 'e1e2'); assert.equal(g.ended, null);
  assert.equal(g.canMate(WHITE), true); assert.equal(g.canMate(BLACK), false); assert.equal(jour('8/8/4k3/8/8/8/8/4K3 w - - 0 1').canMate(BLACK), true);
  const s = play(jour('8/8/8/8/8/3Q2K1/7p/7k w - - 0 1', { imps: 0 }), 'd3f1'); assert.equal(s.ended.reason, 'checkmate');
  const st = play(jour('k7/8/2K5/8/8/8/8/1R6 w - - 0 1', { imps: 0, monkey: undefined }), 'b1b7'); assert.equal(st.ended?.reason, 'stalemate');
  const rep = play(jour(undefined, { imps: 0 }), 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'); assert.equal(rep.drawClaim(), 'threefold');
  const flew = play(jour(undefined, { imps: 0 }), 'pw:d1d3 g8f6 d3b3 f6g8 b3d3 g8f6'); assert.equal(flew.repetitions(), 2);
});

test('PGN và danh sách nước mở lại đúng ván, kể cả số Tiểu yêu', () => {
  const g = play(jour('rnbqkbnr/pp1ppp1p/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', { imps: 6 }), `${TO12} c6b8@c7 pw:d1a4 e7e5`); const text = g.pgn(); assert.match(text, /\[Variant "Thỉnh Kinh"\]/); assert.match(text, /\[Imps "6"\]/);
  const h = jour(g.startFen, modeOf('tayduky').startFrom({ Imps: '6' })); for (const s of parsePgnMoves(text)) assert.ok(h.move(s), s); assert.equal(snap(h), snap(g));
});

for (const part of [0, 1, 2, 3]) test(`50 ván ngẫu nhiên, phần ${part + 1}: đúng 1 Vua mỗi bên, hoãn về đúng thế cũ, xem lại ra đúng ván`, () => {
  const seen = { clone: 0, imp: 0, cloud: 0, arrive: 0 };
  for (let k = part * 50; k < part * 50 + 50; k++) {
    const r = mulberry(1000 + k); const start = { imps: k % 9 }; const g = jour(undefined, start); const marks = [snap(g)];
    while (!g.ended && g.history.length < 90) {
      const raw = g.pos.legalMoves(); let l = raw; if (r() < 0.35) { const cap = raw.filter((m) => (m >> 14) & 15); if (cap.length) l = cap; } else if (g.turn === WHITE && r() < 0.35) { const up = raw.filter((m) => ((m >> 24) & 7) === KING && ((m >> 7) & 127) >> 4 > (m & 127) >> 4); if (up.length) l = up; }
      const m = l[Math.floor(r() * l.length)]; const info = g.move(g.pos.uci(m)); assert.ok(info); marks.push(snap(g)); for (const e of info.events) if (e.t in seen) seen[e.t]++;
      for (const c of [WHITE, BLACK]) { let n = 0; for (let s = 0; s < 120; s++) if (!(s & 0x88) && g.pos.board[s] === (c << 3 | KING)) n++; assert.equal(n, 1); }
      assert.ok(!g.pos.attacked(g.pos.king[g.turn ^ 1], g.turn), 'bên vừa đi không được bị chiếu'); if (info.power) assert.equal(info.check, false);
      if (g.pos.monkey !== 127) assert.equal(g.pos.board[g.pos.monkey], QUEEN); assert.equal(g.pos.count[0] + g.pos.count[1], g.pieces().length);
    }
    if (g.ended?.reason === 'arrive') seen.arrive++;
    const again = jour(undefined, start); for (const u of g.uciList()) again.move(u); assert.equal(snap(again), snap(g));
    while (g.history.length) { assert.equal(snap(g), marks[g.history.length]); g.undo(); } assert.equal(snap(g), marks[0]);
  }
  for (const k in seen) assert.ok(seen[k] > 0, `chưa gặp ${k}`);
});
test('Tiểu yêu là Tốt thường, bị ăn được', () => { const g = jour('k7/8/3K4/8/8/8/8/6R1 b - - 0 1', { turn: 11 }); play(g, 'a8b8@g7 g1g7'); assert.equal(g.history.at(-1).captured, PAWN); });

test('máy đánh: bước tới đích khi có thể, chặn khi cầm Đen, luôn trả về nước hợp lệ', async () => {
  const { variantEngine } = await import('../../public/js/ai/variant.js'); const { chooseMove } = await import('../../public/js/ai/engine.js'); const e = variantEngine('tayduky');
  const win = jour('8/3K4/8/8/8/8/k5r1/8 w - - 0 1', { imps: 0 }); assert.ok(e.think(win.pos, { depth: 3 }).score > 30000); win.move(e.think(win.pos, { depth: 3 }).uci); assert.equal(win.ended.reason, 'arrive');
  const guard = jour('7k/8/3K4/8/8/8/8/r7 b - - 0 1', { imps: 0 }); const r = e.think(guard.pos, { depth: 5 }); guard.move(r.uci); assert.ok(!guard.moves().some((m) => m.type === KING && m.toName[1] === '8'));
  const rnd = mulberry(3); for (const level of [1, 2, 3, 4]) { const g = jour(); while (!g.ended && g.history.length < 30) { const m = chooseMove(e, g.pos, level, rnd); assert.ok(g.move(m.uci), m.uci); assert.equal(g.pos.lean, false); } assert.ok(g.history[11]?.uci); }
});
test('máy đánh: nước bớt đi khi tính sâu vẫn nằm trong nước hợp lệ', () => {
  const r = mulberry(21); for (let k = 0; k < 12; k++) { const g = jour(undefined, { imps: 8 }); for (let i = 0; i < 40 && !g.ended; i++) { const all = new Set(g.pos.legalMoves()); g.pos.lean = true; const some = g.pos.legalMoves(); g.pos.lean = false; assert.ok(some.every((m) => all.has(m))); assert.equal(some.length > 0, all.size > 0); const l = [...all]; g.move(g.pos.uci(l[Math.floor(r() * l.length)])); } }
});
