// Web Worker chạy bộ máy cờ, để việc tính toán không làm khựng hình ảnh 3D.
import { Engine, LEVELS, chooseMove } from './engine.js';
import { START_FEN } from '../chess/core.js';
import { Game } from '../chess/game.js';
import { bookMove } from '../chess/openings.js';

const engine = new Engine();

// Dựng lại thế cờ kèm lịch sử để máy nhận biết lặp thế cờ.
function rebuild(startFen, uciList) {
  const game = new Game(startFen || START_FEN);
  for (const u of uciList) if (!game.move(u)) throw new Error(`Nước đi không hợp lệ: ${u}`);
  return game.pos;
}

self.onmessage = (e) => {
  const { id, type } = e.data;
  try {
    if (type === 'new') { engine.newGame(); self.postMessage({ id, ok: true }); return; }
    const { startFen, moves = [], level = 3, time } = e.data;
    const pos = rebuild(startFen, moves);
    if (type === 'move') {
      const standard = !startFen || startFen === START_FEN;
      const cfg = LEVELS[level - 1];
      const useBook = standard && moves.length < (cfg.time ? 12 : 4);
      const fromBook = useBook ? bookMove(moves) : null;
      if (fromBook) { self.postMessage({ id, uci: fromBook, book: true }); return; }
      const r = chooseMove(engine, pos, level);
      self.postMessage({ id, uci: r?.uci ?? null, score: r?.score ?? 0, depth: r?.depth ?? 0 });
    } else if (type === 'analyse') {
      const r = engine.think(pos, { time: time ?? 700 });
      const white = pos.side === 0 ? 1 : -1;
      self.postMessage({ id, uci: r?.uci ?? null, pv: r?.pv ?? [], depth: r?.depth ?? 0, score: (r?.score ?? 0) * white });
    }
  } catch (err) {
    self.postMessage({ id, error: String(err?.message ?? err) });
  }
};

self.postMessage({ ready: true });
