// Sinh cờ thế: cho máy tự đấu ở cấp thấp, nhặt các thế có chiếu hết cưỡng bức với đúng một nước mở đầu, chấm điểm vẻ đẹp.
// node tools/build-puzzles.mjs <giây> <hạt giống> > ung-vien.jsonl
import { Game } from '../public/js/chess/game.js';
import { Engine, chooseMove } from '../public/js/ai/engine.js';
import { MateSolver } from '../public/js/chess/mate.js';
import { Position, moveTo, moveToUci, moveCaptured, movePromo, movePiece, pieceType } from '../public/js/chess/core.js';

const V = [0, 1, 3, 3, 5, 9, 0]; const secs = Number(process.argv[2] ?? 60); let seed = Number(process.argv[3] ?? 1); const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
const count = (pos) => { let n = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88) && pos.board[s]) n++; return n; };
// Đánh giá một thế: độ dài, nước mở đầu, các nét đẹp.
export function study(fen, max = 3) {
  const pos = new Position(fen); if (pos.inCheck() && pos.legalMoves().length < 2) return null; const s = new MateSolver(pos); s.limit = 250000; let n; try { n = s.length(max); if (!n) return null; const k = s.keys(n); if (k.length !== 1) return null; const m = k[0];
    const cap = moveCaptured(m) ? pieceType(moveCaptured(m)) : 0; const me = pieceType(movePiece(m)); const promo = movePromo(m); pos.make(m); const check = pos.inCheck(); const replies = pos.legalMoves(); const taken = replies.some((r) => moveTo(r) === moveTo(m)); const total = replies.length; let line = [m]; let duals = 0; if (n > 1) { let left = n - 1; const undo = []; while (left > 0) { const r = s.defend(left); pos.make(r); undo.push(1); line.push(r); const ks = s.keys(left); if (ks.length > 1) duals++; const b = ks.find((x) => moveCaptured(x) === 0) ?? ks[0]; pos.make(b); undo.push(1); line.push(b); left--; } for (const _ of undo) pos.unmake(); } pos.unmake();
    const loss = taken ? V[me] - V[cap] : 0; const pieces = count(pos); let score = 0; if (loss > 0) score += 14 + loss * 5; if (!check) score += n === 2 ? 22 : 16; if (promo && promo !== 5) score += 45; if (cap) score -= 6 + V[cap] * 2; score -= duals * 9; score -= Math.max(0, pieces - 18) * 1.6; score -= Math.max(0, 7 - pieces) * 4; score += Math.min(12, total * 1.5); if (me === 1 && !promo) score += 10; if (me === 6) score += 14; if (me === 2) score += 5; if (cap === 5) score -= 25;
    return { fen, n, key: moveToUci(m), line: line.map(moveToUci), loss, check, cap, me, promo, pieces, duals, total, score: Math.round(score) }; } catch { return null; }
}
// Tự đấu bằng chính bộ máy của trò chơi, một bên mạnh một bên yếu, để có đòn tấn công trông tự nhiên.
const engine = new Engine();
function selfplay() {
  const g = new Game(); const list = []; const strong = rnd() < 0.5 ? 0 : 1; engine.newGame(); for (let i = 0; i < 120 && !g.ended; i++) { const lv = i < 6 ? 2 : g.pos.side === strong ? 4 : rnd() < 0.5 ? 2 : 3; const r = chooseMove(engine, g.pos, lv, rnd); if (!r || !g.move(r.uci)) break; list.push(g.fen()); } return list;
}
if (process.argv[1]?.endsWith('build-puzzles.mjs')) {
  const until = Date.now() + secs * 1000; const seen = new Set(); let games = 0; while (Date.now() < until) { games++; const L = selfplay(); let last = null; for (let i = L.length - 1; i > 14; i--) { if (Date.now() > until) break; const key = L[i].split(' ').slice(0, 2).join(' '); if (seen.has(key)) continue; seen.add(key); const r = study(L[i]); if (!r) continue; if (r.score < (r.n === 1 ? 6 : 16)) continue; if (last && last.i - i < 5 && last.score >= r.score) continue; last = { i, score: r.score }; process.stdout.write(`${JSON.stringify(r)}\n`); } } process.stderr.write(`${games} ván\n`);
}
