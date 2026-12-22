// Web Worker chạy bộ máy cờ, để việc tính toán không làm khựng hình ảnh 3D.
import { Engine, LEVELS, chooseMove } from './engine.js';
import { START_FEN } from '../chess/core.js';
import { createGame } from '../modes/index.js';
import { variantEngine } from './variant.js';
import { bookMove } from '../chess/openings.js';

const engines = new Map();
// Mỗi chế độ một bộ máy riêng, chỉ tạo khi cần.
function engineFor(variant) { const k = variant ?? ''; if (!engines.has(k)) engines.set(k, k ? variantEngine(k) : new Engine()); return engines.get(k); }

// Dựng lại thế cờ kèm lịch sử để máy nhận biết lặp thế cờ.
function rebuild(startFen, uciList, variant, start) {
  const game = createGame(variant, startFen || START_FEN, start);
  for (const u of uciList) if (!game.move(u)) throw new Error(`Nước đi không hợp lệ: ${u}`);
  return game.pos;
}

self.onmessage = (e) => {
  const { id, type } = e.data;
  try {
    const { startFen, moves = [], level = 3, time, variant, start } = e.data;
    const engine = engineFor(variant);
    if (type === 'new') { engine.newGame(); self.postMessage({ id, ok: true }); return; }
    const pos = rebuild(startFen, moves, variant, start);
    if (type === 'move') {
      const standard = !variant && (!startFen || startFen === START_FEN);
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
