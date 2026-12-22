// Bộ giải chiếu hết cưỡng bức, dùng cho mục cờ thế: kiểm tra nước giải và chọn nước đỡ lì nhất.
import { moveFrom, moveTo, moveCaptured, movePromo } from './core.js';

// Bên đang đi có chiếu hết được trong tối đa n nước của mình không, dù đối thủ đỡ thế nào.
export class MateSolver {
  constructor(pos) { this.pos = pos; this.memo = new Map(); this.nodes = 0; this.limit = Infinity; this.reply = []; }
  key(n) { return `${this.pos.repetitionKey()}/${n}`; }
  order(list, n) { const p = this.pos; const s = []; for (const m of list) { p.make(m); const c = p.inCheck(); p.unmake(); s.push([c ? 0 : n > 1 ? 1 : 2, m]); } return s.sort((a, b) => a[0] - b[0]); }
  attack(n) {
    if (++this.nodes > this.limit) throw new Error('quá nhiều thế cờ'); const p = this.pos;
    if (n === 1) { for (const m of p.legalMoves()) { p.make(m); const ok = p.inCheck() && !p.hasLegalMove(); p.unmake(); if (ok) return true; } return false; }
    const k = this.key(n); const seen = this.memo.get(k); if (seen !== undefined) return seen; if (this.attack(n - 1)) { this.memo.set(k, true); return true; }
    let ok = false; for (const [, m] of this.order(p.legalMoves(), n)) { if (this.wins(m, n)) { ok = true; break; } } this.memo.set(k, ok); return ok;
  }
  // Sau nước m, còn n − 1 nước nữa thì có chắc chắn chiếu hết không.
  wins(m, n) {
    const p = this.pos; p.make(m); const list = p.legalMoves(); let ok = true;
    if (!list.length) ok = p.inCheck(); else if (n < 2) ok = false; else { const h = this.reply[n]; list.sort((a, b) => (b === h) - (a === h) || (moveCaptured(b) ? 1 : 0) - (moveCaptured(a) ? 1 : 0)); for (const r of list) { p.make(r); const w = this.attack(n - 1); p.unmake(); if (!w) { ok = false; this.reply[n] = r; break; } } }
    p.unmake(); return ok;
  }
  // Mọi nước đầu giữ được chiếu hết trong n nước.
  keys(n) { return this.pos.legalMoves().filter((m) => this.wins(m, n)); }
  // Số nước tối thiểu để chiếu hết, 0 nếu không có trong giới hạn.
  length(max) { for (let n = 1; n <= max; n++) if (this.attack(n)) return n; return 0; }
  // Nước đỡ kéo dài lâu nhất của bên bị chiếu; ưu tiên ăn quân khi ngang nhau.
  defend(n) {
    const p = this.pos; let best = 0; let score = -1; for (const r of p.legalMoves()) { p.make(r); let d = 0; for (let k = 1; k <= n; k++) if (this.attack(k)) { d = k; break; } if (!d) d = n + 1; p.unmake(); const s = d * 100 + (moveCaptured(r) ? 10 : 0) + (movePromo(r) ? 1 : 0); if (s > score) { score = s; best = r; } } return best;
  }
}
export { moveFrom, moveTo };
