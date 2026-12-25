// 81 nạn: mỗi màn là một thế cờ ngắn có mục tiêu và một luật lạ. Người chơi luôn cầm Trắng.
// Dựng trên luật Thỉnh Kinh (Ngộ Không, phân thân). Mọi luật lạ nằm trong chính nước đi, nên hoãn, xem lại và máy đánh dùng chung.
import {
  WHITE, BLACK, PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING, POWER,
  enc, makePiece, parseSquare, moveFrom, moveTo, moveCaptured, movePiece, movePromo, moveFlags, FLAG_EP,
} from '../chess/core.js';
import { Game, REASONS } from '../chess/game.js';
import { JourneyPosition, JourneyGame } from './tayduky.js';
import { LEVELS } from './nan81-data.js';
import { AWAY, CALL, CHANT, EFFECTS, FIRE, GUST, NONE, OP, SLEEVE, X, bit, burning, callAt, chanted, fireStage, isStuck, locked, near, onRaft, statueAt } from './nan81-effects.js';

export const ROCK = 7; // khối chắn trên bàn (cây, đá): không thuộc bên nào, không nằm trong danh sách quân
const LATE = ['rank', 'heal', 'haul']; // hạn nước tính ngay sau nước cuối của Trắng
const PASS = 256; // cộng vào ô để phân biệt với 0 trong ngăn xếp
// Trộn một số nguyên thành khóa băm 32 bit.
const mix = (x, salt) => { let t = Math.imul(x ^ salt, 0x9e3779b1); t = Math.imul(t ^ (t >>> 15), 0x85ebca77); return (t ^ (t >>> 13)) | 0; };
const inPit = (s) => { const f = s & 7; const r = s >> 4; return f > 0 && f < 7 && r > 0 && r < 7; };
const AROUND = [16, 1, -16, -1, 17, 15, -17, -15];
const HOMES = [3, 2, 5, 1, 6, 0, 7, 4]; // thứ tự ô hàng 1 để đón quân trở về
const HERO = ['', 'Tốt', 'Long Mã', 'Sa Tăng', 'Bát Giới', 'Ngộ Không'];

export class TrialPosition extends JourneyPosition {
  // secret: con Mã nào là kẻ cần bắt, tính theo thứ tự trong law.suspects. own: luật tự chứa của các màn từ chương 4, xem đầu tệp nan81-tools.js.
  constructor(fen, { level, secret = 0, turn = 0 }) {
    const L = LEVELS[level]; super(fen, { imps: 0, clouds: 0, turn });
    const n = this.hMove.length; const { law } = L; this.level = L; this.law = law; this.own = L.own ?? null; this.secret = law.twins ? 0 : secret; this.plain = false;
    if (Number(level) < 8 || law.alone) this.monkey = NONE; // chưa gặp Ngộ Không, hoặc anh vắng mặt
    this.blocks = (law.blocks ?? []).map(parseSquare).filter((s) => !this.board[s]); for (const s of this.blocks) this.board[s] = ROCK;
    this.sealed = Boolean(law.sealed); this.magic = law.letters ?? 0; this.known = 0; const marks = law.twins ? [law.twins[secret]] : law.suspects ?? law.marks; this.marks = [0, 1, 2].map((i) => (marks?.[i] ? parseSquare(marks[i]) : NONE));
    this.sTrial = new Int32Array(n); this.sDrift = new Uint8Array(n); this.sGone = new Uint16Array(n);
    // Biến cố: ô nhớ riêng, sổ ghi việc đổi quân, và ngăn xếp để hoãn.
    this.laws = Object.keys(EFFECTS).filter((k) => law[k]).map((k) => EFFECTS[k]); this.bans = this.laws.filter((x) => x.ban); this.statues = (law.statues ?? []).map(parseSquare);
    this.ex = new Int32Array(X.SIZE); this.sEx = this.laws.length || this.own ? new Int32Array(n * X.SIZE) : null; this.log = []; this.sLog = new Int32Array(n);
    this.picky = Boolean(law.tiger || law.border !== undefined || law.statues || law.invite || law.bones || law.twins || law.well);
    this.ex[X.PEAKS] = law.peaks ?? 0; this.ex[X.TWIN] = law.twins ? 1 : 0; this.ex[X.LIVES] = law.bones?.length ?? law.lives ?? 0; this.ex[X.MASK] = law.disguise ? 1 : 0; this.ex[X.STATUES] = (1 << this.statues.length) - 1;
    if (this.own) { this.sLo = new Int32Array(n); this.sHi = new Int32Array(n); this.sTrade = new Int32Array(n); this.memo = null; (this.own.track ?? []).forEach((s, i) => { if (this.board[parseSquare(s)]) this.ex[X.TRACK + i] = parseSquare(s) + 1; }); this.own.init?.(this); }
    this.zTrial(); this.zClock(this.turnNo); if (this.sEx) this.zEx();
  }

  // ---- Đổi quân trên bàn theo biến cố, có ghi sổ: mã việc, ô, ô đến, quân ----
  cut(code, s) { this.log.push(code, s, s, this.lift(s)); }
  // ---- Dùng cho luật tự chứa (own) ----
  // Quân được theo dõi thứ i đang ở đâu.
  who(i) { const v = this.ex[X.TRACK + i]; return v ? v - 1 : NONE; }
  idOf(s) { for (let i = 0; i < 8; i++) if (this.ex[X.TRACK + i] === s + 1) return i; return -1; }
  flagged(s) { const b = bit(s); return (this.ex[X.FLAG + (b >> 5)] >>> (b & 31) & 1) === 1; }
  mark(s, on = true) { const b = bit(s); const i = X.FLAG + (b >> 5); this.ex[i] = on ? this.ex[i] | (1 << (b & 31)) : this.ex[i] & ~(1 << (b & 31)); }
  // Khóa quân ở ô s trong n nước của bên nó: không đi và không ngắm ô nào.
  hold(s, n) { const { ex } = this; let k = X.HOLD; for (let i = X.HOLD; i < X.OUTS; i++) { if ((ex[i] & 255) === s + 1) { k = i; break; } if (!ex[i]) k = i; } ex[k] = (s + 1) | ((this.turnNo + 2 * n) << 8); }
  heldFor(s) { for (let i = X.HOLD; i < X.OUTS; i++) if ((this.ex[i] & 255) === s + 1) return Math.max(0, Math.ceil(((this.ex[i] >> 8) - this.turnNo) / 2)); return 0; }
  held(s) { for (let i = X.HOLD; i < X.OUTS; i++) if ((this.ex[i] & 255) === s + 1 && this.ex[i] >> 8 > this.turnNo) return true; return false; }
  free(s) { for (let i = X.HOLD; i < X.OUTS; i++) if ((this.ex[i] & 255) === s + 1) this.ex[i] = 0; }
  // Mọi điều đang ghi về quân ở ô a dời theo nó sang ô b; quân mất thì xóa.
  forget(s) { const i = this.idOf(s); if (i >= 0) this.ex[X.TRACK + i] = 0; this.mark(s, false); this.free(s); return i; }
  follow(a, b) { if (a === b) return; const i = this.idOf(a); if (i >= 0) this.ex[X.TRACK + i] = b + 1; const f = this.flagged(a); this.mark(a, false); this.mark(b, f); for (let k = X.HOLD; k < X.OUTS; k++) if ((this.ex[k] & 255) === a + 1) this.ex[k] = (this.ex[k] & ~255) | (b + 1); }
  // Thử một việc đổi quân; để lộ Vua của bên vừa đi thì trả lại như cũ.
  attempt(run) { const n = this.log.length; const { monkey } = this; const ex = this.ex.slice(); run(); if (this.safe()) return true; while (this.log.length > n) this.undoOp(); this.monkey = monkey; this.ex.set(ex); return false; }
  take(code, s) { return this.attempt(() => { this.cut(code, s); if (this.monkey === s) this.monkey = NONE; this.forget(s); }); }
  hop(a, b) { return this.attempt(() => { this.slide(OP.HOP, a, b); this.follow(a, b); }); }
  born(s, piece, { monkey = false, id = -1 } = {}) { return this.attempt(() => { this.add(OP.COME, s, piece); if (monkey) this.monkey = s; if (id >= 0) this.ex[X.TRACK + id] = s + 1; }); }
  // Quân Trắng rời bàn n nước rồi về hàng 1.
  away(s, n) { const slot = [0, 1, 2].map((i) => X.OUTS + i).find((i) => !this.ex[i]); if (slot === undefined) return false; const v = this.board[s] | (s === this.monkey ? 16 : 0) | ((this.idOf(s) + 1) << 5) | (((this.turnNo >> 1) + n) << 9); if (!this.take(OP.LEAVE, s)) return false; this.ex[slot] = v; return true; }
  comeBack() { for (let i = X.OUTS; i < X.OUTS + 3; i++) { const v = this.ex[i]; if (v && this.turnNo >> 1 >= v >> 9 && this.homeward(v & 15, { monkey: Boolean(v & 16), id: ((v >> 5) & 15) - 1 })) this.ex[i] = 0; } }
  homeward(piece, who) { for (const f of HOMES) { const s = ((piece & 7) === PAWN ? 16 : 0) | f; if (!this.board[s] && this.born(s, piece, who)) return true; } return false; }
  // Đổi chỗ hai quân Trắng trước khi tính nước đi.
  trade(a, b) { this.zEx(); this.zState(this.turnNo); const x = this.lift(a); const y = this.lift(b); this.put(a, y); this.put(b, x); this.monkey = this.monkey === a ? b : this.monkey === b ? a : this.monkey; const [i, j, f, g] = [this.idOf(a), this.idOf(b), this.flagged(a), this.flagged(b)]; if (i >= 0) this.ex[X.TRACK + i] = b + 1; if (j >= 0) this.ex[X.TRACK + j] = a + 1; this.mark(a, g); this.mark(b, f); this.zEx(); this.zState(this.turnNo); }
  // Quân có cách đi riêng: hop là các bước nhảy, ride là các hướng lướt (tối đa max ô, xuyên qua ô mà through cho phép), calm là không ăn quân.
  *paths(s, spec) {
    for (const d of spec.hop ?? []) if (!((s + d) & 0x88)) yield s + d;
    for (const d of spec.ride ?? []) for (let t = s + d, n = 1; !(t & 0x88) && n <= (spec.max ?? 7); t += d, n++) { yield t; if (this.board[t] && !spec.through?.(this, t)) break; }
  }
  odd(side) { const out = []; for (let i = 0; i < this.count[side]; i++) { const s = this.list[(side << 5) | i]; const spec = this.own.spec(this, s); if (spec) out.push([s, spec]); } return out; }
  stroll(out, n, k, capturesOnly) {
    const odd = this.odd(this.side); if (!odd.length) return k; const from = new Set(odd.map((x) => x[0])); let e = n; for (let i = n; i < k; i++) if (!from.has(moveFrom(out[i]))) out[e++] = out[i];
    for (const [s, spec] of odd) for (const t of this.paths(s, spec)) { const v = this.board[t]; if (v === ROCK ? !spec.through?.(this, t) : v ? v >> 3 === this.side || spec.calm : capturesOnly) continue; const m = enc(s, t, this.board[s], v === ROCK ? 0 : v, 0, 0); if (v === ROCK || !this.banned(m)) out[e++] = m; }
    return e;
  }
  spied(s, by) { if (this.own.immune?.(this, s, by)) return []; const { own } = this; const out = super.attackersOf(s, by).filter((f) => !this.held(f) && !own.spec?.(this, f) && (own.sees?.(this, f, s, by) ?? true)); if (own.spec) for (const [f, spec] of this.odd(by)) if (!spec.calm && !this.held(f) && (own.sees?.(this, f, s, by) ?? true)) for (const t of this.paths(f, spec)) if (t === s) { out.push(f); break; } return out; }

  add(code, s, piece) { this.put(s, piece); this.log.push(code, s, s, piece); }
  slide(code, a, b) { this.shift(a, b); if (this.monkey === a) this.monkey = b; this.log.push(code, a, b, this.board[b]); }
  undoOp() {
    const [code, a, b, piece] = this.log.splice(-4); if (code === OP.BLOW || code === OP.HOP) { this.shift(b, a); if (this.monkey === b) this.monkey = a; }
    else if (code === OP.BACK || code === OP.RESPAWN || code === OP.JOIN || code === OP.HOME || code === OP.COME) this.lift(a); else this.put(a, piece);
  }
  // Vua của bên vừa đi có an toàn không.
  safe() { return !this.attacked(this.king[this.side ^ 1], this.side); }
  effects(side, from, to, cap) {
    const now = this.turnNo; const m = { side, from, to, cap }; const n = this.log.length; this.zEx(); this.zState(now);
    for (const x of this.laws) x.after?.(this, m); this.zEx(); this.zState(now); if (this.log.length > n) this.stir();
  }
  // Bàn cờ vừa bị biến cố đổi: đếm lại luật 50 nước, và Tốt vừa đi hai ô mà mất thì không còn gì để bắt qua đường.
  stir() { this.half = 0; if (this.ep >= 0 && !this.epUsable(this.ep, this.side)) this.ep = -1; }
  // Như effects nhưng cho luật tự chứa. Trả về false khi phép không dùng được ở đó.
  ownEffects(side, from, to, cap, at, magic) {
    const { own, ex } = this; const now = this.turnNo; const n = this.log.length; const m = { side, from, to, cap, magic, hit: -1, id: -1, rest: !magic && from === to, memo: this.memo }; this.zEx(); this.zState(now);
    for (let i = X.HOLD; i < X.OUTS; i++) if (ex[i] && ex[i] >> 8 <= now) ex[i] = 0;
    if (cap) m.hit = this.forget(at); if (!magic) { this.follow(from, to); m.id = this.idOf(to); }
    const ok = !magic || own.cast?.(this, m) !== false; if (ok) own.after?.(this, m); this.zEx(); this.zState(now); if (this.log.length > n) this.stir(); return ok && this.safe();
  }

  // ---- Mục tiêu ----
  // 1: Trắng xong nhiệm vụ, -1: Trắng hỏng nhiệm vụ, 0: chưa ngã ngũ. Chiếu hết xét riêng.
  get outcome() {
    const { goal } = this.level; const k = this.king[WHITE]; const { side } = this;
    if (this.fault) return -1; if (this.own?.wait?.(this)) return 0; if (this.own?.judge) { const o = this.own.judge(this); if (o) return o; if (goal.type === 'own') return goal.moves && this.movesLeft === 0 && side === (this.own.late ? BLACK : WHITE) ? this.own.expire ?? -1 : 0; }
    if (goal.type === 'rank') { if (k >> 4 === goal.rank && side === BLACK) return 1; return goal.moves && side === BLACK && this.movesLeft === 0 ? -1 : 0; }
    if (goal.type === 'drift') return k === goal.at ? 1 : side === WHITE && this.movesLeft === 0 ? -1 : 0;
    if (goal.type === 'letter') return this.marks[0] !== NONE && this.marks[0] >> 4 === 7 ? 1 : 0;
    if (goal.type === 'both') return this.marks[0] === NONE && this.marks[1] === NONE ? 1 : 0;
    if (goal.type === 'haul' || goal.type === 'heal') { if (side === BLACK && (goal.type === 'haul' ? this.ex[X.CARRY] && this.marks[0] >> 4 === 0 : this.ex[X.SEEN] === 7 && near(this.monkey, this.blocks[0]) === 1)) return 1; return side === BLACK && this.movesLeft === 0 ? -1 : 0; }
    if (goal.type === 'bring') { const s = this.marks[0]; return s !== NONE && this.board[s] >> 3 === WHITE && near(s, k) <= 1 ? 1 : 0; }
    if (goal.type === 'cross') return this.crossed >= goal.need ? 1 : 0;
    if (goal.type === 'survive' && this.law.fire && side === WHITE && burning(this, this.king[BLACK])) return 1;
    if (goal.type === 'survive') return side === WHITE && this.movesLeft === 0 && !(this.inCheck() && !this.hasLegalMove()) ? 1 : 0;
    if (goal.type === 'catch') { if (this.marks[this.secret] === NONE) return 1; return this.wronged >= 2 ? -1 : 0; }
    return 0;
  }
  // Trắng hỏng nhiệm vụ vì luật riêng của màn, trả về lý do.
  get fault() {
    const { law, ex, side } = this; if (this.own) return this.own.fault?.(this) || ''; if (law.letter && this.marks[0] === NONE) return 'unsent'; if (!this.laws.length) return '';
    if (law.twins && ex[X.STRUCK]) return 'mistaken'; if (law.well && this.marks[0] === NONE) return 'drowned'; if (law.isles && this.monkey === NONE) return 'withered';
    if (law.fire && side === WHITE && burning(this, this.king[WHITE])) return 'burnt';
    if (law.weak && (ex[X.SUNK] || this.count[WHITE] < this.level.goal.need)) return ex[X.SUNK] ? 'sunk' : 'few';
    if (law.friend && !ex[X.JOIN] && this.marks[0] === NONE) return 'friend';
    return law.invite && !ex[X.UNTIL] && this.monkey === NONE ? 'uninvited' : '';
  }
  // Số quân Trắng đã sang bờ bên kia.
  get crossed() { let n = 0; for (let i = 0; i < this.count[WHITE]; i++) if (this.list[i] >> 4 >= this.level.goal.rank) n++; return n; }
  // Bên vừa đi đã thắng theo mục tiêu.
  get won() { const o = this.outcome; return o !== 0 && (o > 0) === (this.side === BLACK); }
  // Số nước còn lại, -1 là không có hạn. Màn trôi bè và cầm cự tính xong khi Đen đã đáp.
  get movesLeft() { const { moves, type } = this.level.goal; return moves ? Math.max(0, moves - (LATE.includes(type) || this.own?.late ? Math.ceil(this.turnNo / 2) : this.turnNo >> 1)) : -1; }
  // Số người vô tội đã bị ăn nhầm.
  get wronged() { const { suspects } = this.law; return suspects ? suspects.filter((_, i) => i !== this.secret && this.marks[i] === NONE).length : 0; }
  // Bạch Long đang lặn: các nước chẵn.
  get dived() { return Boolean(this.law.dive) && ((this.turnNo >> 1) & 1) === 1; }
  get charges() { return [this.own ? this.own.charges?.(this) ?? 0 : this.magic, 0]; }

  // ---- Băm ----
  pack() { const [a, b, c] = this.marks; return (this.sealed ? 1 : 0) | (this.magic << 1) | (this.known << 3) | (a << 6) | (b << 13) | (c << 20); }
  unpack(v) { this.sealed = Boolean(v & 1); this.magic = (v >> 1) & 3; this.known = (v >> 3) & 7; this.marks[0] = (v >> 6) & 127; this.marks[1] = (v >> 13) & 127; this.marks[2] = (v >> 20) & 127; }
  zTrial() { const v = this.pack(); this.lo ^= mix(v, 0x51a7e3); this.hi ^= mix(v, 0x2c1b3c6d); }
  zEx() { let a = 0; let b = 0; for (let i = 0; i < X.SIZE; i++) { const v = this.ex[i]; if (v) { a ^= mix(v, 0x11d3 + i * 7919); b ^= mix(v, 0x6b43a9 + i * 104729); } } this.lo ^= a; this.hi ^= b; }
  beatOf(n) { return this.own?.period && !this.level.goal.moves ? (n % (this.own.period * 2)) + 1 : this.law.gourd ? (n % (CALL * 8)) + 1 : this.law.cage ? Math.min(n, AWAY * 2) + 1 : this.law.peaks ? Math.min(n, 4) + 1 : this.law.wind ? (n % (GUST * 2)) + 1 : this.level.goal.moves ? Math.min(n, 127) + 1 : this.law.dive ? ((n >> 1) & 1) + 1 : 0; }
  // Phần băm của nhịp nước tại ply h, để so lặp thế cờ mà không vướng đồng hồ.
  clockKey(h) { return mix(this.beatOf(this.base + h), 0x7f4a7c15); }
  zClock(n) { this.lo ^= mix(this.beatOf(n), 0x7f4a7c15); this.hi ^= mix(this.beatOf(n), 0x1656667b); }

  // ---- Tầm ngắm ----
  // Ngộ Không bị trấn vẫn chắn đường nhưng không ngắm ô nào: đưa quân về cuối danh sách rồi tạm bớt đi một.
  hidden(run) {
    const { list, index, count, monkey } = this; const last = count[WHITE] - 1; const i = index[monkey]; const other = list[last]; list[i] = other; index[other] = i; list[last] = monkey; index[monkey] = last;
    count[WHITE] = last; try { return run(); } finally { count[WHITE] = last + 1; }
  }
  // Có quân Trắng nào khác Vua đứng sát ô s không.
  escorted(s) { return AROUND.some((d) => { const p = this.board[s + d]; return !((s + d) & 0x88) && p && p >> 3 === WHITE && (p & 7) !== KING; }); }
  // Lưu Bá Khâm: Xe Trắng ở trong ranh giới.
  guide(from) { return this.law.border !== undefined && this.board[from] === makePiece(WHITE, ROOK) && from >> 4 <= this.law.border; }
  reaches(from, s, by) {
    if (by === WHITE ? (from === this.monkey && chanted(this)) || (this.law.well && this.ex[X.CARRY] && from === this.marks[0]) : this.law.twins && this.ex[X.TWIN] && from === this.marks[0]) return false;
    if (this.statues.length && (by === WHITE ? isStuck(this, from) : statueAt(this, from))) return false;
    if (by === BLACK && this.law.invite && from === this.marks[0] && locked(this)) return false;
    if (by === WHITE) return !(this.guide(from) && s >> 4 > this.law.border);
    return !(this.law.tiger && this.board[from] === makePiece(BLACK, ROOK) && this.escorted(s));
  }
  attacked(s, by) {
    if (this.own) return this.own.immune?.(this, s, by) ? false : this.own.spec ? this.spied(s, by).length > 0 : super.attacked(s, by) && this.spied(s, by).length > 0;
    if (this.sealed && by === WHITE) return this.hidden(() => super.attacked(s, by));
    return super.attacked(s, by) && (!this.picky || this.attackersOf(s, by).length > 0);
  }
  attackersOf(s, by) { if (this.own) return this.spied(s, by); if (this.sealed && by === WHITE) return this.hidden(() => super.attackersOf(s, by)); return super.attackersOf(s, by).filter((f) => this.reaches(f, s, by)); }

  // ---- Sinh nước ----
  // Nước cờ thường nhưng luật của màn cấm.
  banned(m) {
    const { law, marks } = this; const from = moveFrom(m); const to = moveTo(m); const p = movePiece(m); const type = p & 7; const cap = moveCaptured(m); const white = p >> 3 === WHITE;
    if (this.board[to] === ROCK || (white && from === this.monkey && chanted(this))) return true;
    if (law.still && white && type === KING) return true; if (this.own) return this.held(from) || (cap & 7) === KING || Boolean(this.own.ban?.(this, { from, to, cap, type, white, m }));
    if (law.pit && !inPit(to)) return true;
    if (this.bans.length) { const x = { from, to, cap, type, white }; for (const e of this.bans) if (e.ban(this, x)) return true; }
    if (law.river?.includes(to >> 4) && !onRaft(this, to) && !cap && type !== KNIGHT && type !== BISHOP) return true;
    if (law.dive && (white ? cap && to === marks[0] && this.dived : from === marks[0] && !law.river.includes(to >> 4))) return true;
    if (law.tiger && !white && type === ROOK && cap && this.attacked(to, WHITE)) return true;
    if (white && to >> 4 > law.border && this.guide(from)) return true;
    return this.sealed && !white && to === this.monkey;
  }
  generate(out, n = 0, capturesOnly = false) {
    if (this.own) {
      const { own, side } = this; const k0 = this.king[side]; if (own.rest?.(this)) { out[n] = enc(k0, k0, this.board[k0], 0, 0, 0); return n + 1; } const end = super.generate(out, n, capturesOnly);
      let k = n; for (let i = n; i < end; i++) if (!this.banned(out[i])) out[k++] = out[i]; if (own.spec) k = this.stroll(out, n, k, capturesOnly); if (own.more) k = own.more(this, out, k, capturesOnly);
      if (side === WHITE && !capturesOnly && own.powers && own.charges(this) > 0) for (const [a, b] of own.powers(this)) out[k++] = enc(a, b, this.board[a], 0, 0, 0) | POWER; return own.only ? own.only(this, out, n, k, capturesOnly) : k;
    }
    const end = this.sealed && this.side === WHITE ? this.hidden(() => super.generate(out, n, capturesOnly)) : super.generate(out, n, capturesOnly);
    let k = n; for (let i = n; i < end; i++) if (!this.banned(out[i])) out[k++] = out[i];
    if (this.law.letter && this.side === WHITE) k = this.deliver(out, n, k);
    if (this.law.twins && this.ex[X.TWIN] && this.side === WHITE && !capturesOnly) { const t = this.king[WHITE]; for (const s of this.attackersOf(t, WHITE)) if (s !== this.monkey) out[k++] = enc(s, t, this.board[s], makePiece(BLACK, BISHOP), 0, 0); }
    return this.magic && this.side === WHITE && !capturesOnly ? this.generateMagic(out, k) : k;
  }
  // Tốt mang thư tới hàng 8 thì trao thư, không phong cấp.
  deliver(out, n, end) { let k = n; for (let i = n; i < end; i++) { const m = out[i]; if (movePromo(m) && moveFrom(m) === this.marks[0]) { if (movePromo(m) === QUEEN) out[k++] = m & ~(7 << 18); } else out[k++] = m; } return k; }
  // Nước đánh nhầm vào Đường Tăng thật khi chưa rõ thật giả: không ai đi đâu cả, chỉ là thua.
  strikes(m) { return Boolean(this.law.twins) && this.side === WHITE && !(m & POWER) && moveTo(m) === this.king[WHITE]; }
  // Pháp thuật thay nước đi. Đọc thư: từ Vua tới con Mã đang bị ngắm. Thế mạng: từ tùy tùng tới ô Vua sẽ sang.
  generateMagic(out, n) {
    const { board, law, monkey } = this;
    if (law.twins) { if (this.ex[X.TWIN] && monkey !== NONE) for (const s of [this.king[WHITE], this.marks[0]]) out[n++] = enc(monkey, s, board[monkey], 0, 0, 0) | POWER; return n; }
    if (law.friend) { const k = this.king[WHITE]; for (const r of law.river) for (let f = 0; f < 8; f++) { const s = (r << 4) | f; if (!board[s] && !onRaft(this, s) && (!this.lean || near(k, s) <= 2)) out[n++] = enc(k, s, board[k], 0, 0, 0) | POWER; } return n; }
    if (law.suspects) { const k = this.king[WHITE]; this.marks.forEach((s, i) => { if (s !== NONE && !(this.known >> i & 1) && this.attacked(s, WHITE)) out[n++] = enc(k, s, board[k], 0, 0, 0) | POWER; }); return n; }
    const knight = makePiece(WHITE, KNIGHT); for (let f = 0; f < 120; f++) if (!(f & 0x88) && board[f] === knight) for (let s = 0; s < 120; s++) if (inPit(s) && !(s & 0x88) && !board[s]) out[n++] = enc(f, s, knight, 0, 0, 0) | POWER;
    return n;
  }

  // ---- Đi và lùi ----
  make(m) {
    const h = this.ply; const { side, law } = this; const k = this.king[WHITE]; const magic = m & POWER; const from = moveFrom(m); const to = moveTo(m); let move = m;
    this.sTrial[h] = this.pack(); this.sDrift[h] = 0; this.sGone[h] = 0; this.sLog[h] = this.log.length; if (this.sEx) this.sEx.set(this.ex, h * X.SIZE);
    const { own } = this; if (own) {
      this.sLo[h] = this.lo; this.sHi[h] = this.hi; this.sTrade[h] = 0; this.memo = magic ? null : own.before?.(this, m) ?? null; if (magic) { if (own.trade) { this.trade(from, to); this.sTrade[h] = 1 | (from << 1) | (to << 8); } const kk = this.king[WHITE]; move = enc(kk, kk, this.board[kk], 0, 0, 0); }
      const memo = this.memo; if (!super.make(move)) return false; this.memo = memo; const now = this.turnNo; this.zClock(now - 1); this.zClock(now); const cap = magic ? 0 : moveCaptured(m); if (!this.ownEffects(side, from, to, cap, cap && (moveFlags(m) & FLAG_EP) ? to + (side === WHITE ? -16 : 16) : to, magic)) { this.unmake(); return false; } own.paint?.(this); return true;
    }
    const struck = this.strikes(m); if (struck) move = enc(k, k, this.board[k], 0, 0, 0);
    if (magic) { if (law.suspects || law.friend || law.twins) move = enc(k, k, this.board[k], 0, 0, 0); else { this.lift(from); this.sGone[h] = from + PASS; move = enc(k, to, this.board[k], 0, 0, 0); } }
    if (!super.make(move)) return false; // Position đã tự hoàn tác
    const now = this.turnNo; this.zTrial(); this.zClock(now - 1); this.zClock(now);
    if (magic) { this.magic--; if (law.friend) { this.zEx(); this.ex[X.RAFT + this.magic] = to + 1; this.zEx(); } else if (law.twins) { this.zEx(); this.ex[X.TWIN] = 0; this.ex[X.UNTIL] = now + CHANT; this.zEx(); } else if (law.suspects) this.known |= 1 << this.marks.indexOf(to); }
    else if (struck) { this.zEx(); this.ex[X.STRUCK] = 1; this.zEx(); } else for (let i = 0; i < 3; i++) { if (this.marks[i] === from) this.marks[i] = to; else if (this.marks[i] === to && moveCaptured(m) && !law.robe) this.marks[i] = NONE; }
    if (this.sealed && !law.peaks && near(this.king[WHITE], this.monkey) === 1) { this.sealed = false; if (this.attacked(this.king[BLACK], WHITE)) this.sealed = true; } // bùa rơi mà thành chiếu thì đợi sang ply sau
    if (law.drift && side === BLACK && this.driftTo(k) >= 0) this.sDrift[h] = 1;
    if (this.sEx) this.effects(side, from, to, magic || struck ? 0 : moveCaptured(m));
    this.zTrial(); return true;
  }
  // Bè trôi 1 ô sang phải. Ô trước có quân, bị Đen ngắm, hoặc trôi xong thành chiếu Vua Đen thì đứng yên và trả về -1.
  driftTo(k) {
    const s = k + 1; if (k === this.level.goal.at || s & 0x88 || this.board[s]) return -1; this.shift(k, s);
    if (this.attacked(s, BLACK) || this.attacked(this.king[BLACK], WHITE)) { this.shift(s, k); return -1; } return s;
  }
  unmake() {
    const h = this.ply - 1; while (this.log.length > this.sLog[h]) this.undoOp(); if (this.sDrift[h]) { const k = this.king[WHITE]; this.shift(k, k - 1); this.sDrift[h] = 0; }
    const m = super.unmake(); if (this.sGone[h]) { this.put(this.sGone[h] - PASS, makePiece(WHITE, KNIGHT)); this.sGone[h] = 0; }
    if (this.own) { const t = this.sTrade[h]; if (t) { this.trade((t >> 1) & 127, t >> 8); this.sTrade[h] = 0; } this.lo = this.sLo[h]; this.hi = this.sHi[h]; }
    if (this.sEx) this.ex.set(this.sEx.subarray(h * X.SIZE, (h + 1) * X.SIZE)); this.own?.paint?.(this); this.unpack(this.sTrial[h]); return m; // khóa băm đã được trả về cùng ngăn xếp
  }
  makeNull() { this.sDrift[this.ply] = 0; this.sLog[this.ply] = this.log.length; super.makeNull(); this.zClock(this.turnNo - 1); this.zClock(this.turnNo); }
  // Khối chắn không phải quân cờ nên không ghi vào FEN.
  fen() { const rocks = []; for (let s = 0; s < 120; s++) if (!(s & 0x88) && this.board[s] === ROCK) { rocks.push(s); this.board[s] = 0; } try { return super.fen(); } finally { for (const s of rocks) this.board[s] = ROCK; } }
  repetitionKey() { return `${super.repetitionKey()} ${this.pack()} ${this.law.wind || this.law.gourd || this.own?.period ? this.beatOf(this.turnNo) : ''} ${this.ex.join()}`; }
}

export class TrialGame extends JourneyGame {
  constructor(fen, start) {
    const L = LEVELS[start?.level]; if (!L) throw new Error(`Chưa có màn ${start?.level}`); const n = L.own?.secrets ?? (L.law.suspects ?? L.law.twins)?.length ?? 0; const next = { level: Number(start.level) };
    // Kẻ cần bắt được chọn lúc vào ván và lưu cùng ván, để hoãn và xem lại luôn ra kết quả cũ.
    if (n > 1) next.secret = Number.isInteger(start.secret) && start.secret >= 0 && start.secret < n ? start.secret : Math.floor(Math.random() * n);
    super(fen ?? L.fens?.[next.secret] ?? L.fen, next);
  }
  get mode() { return mode.id; }
  get rulesVersion() { return mode.rulesVersion; }
  get level() { return LEVELS[this.start.level]; }
  get power() { return this.level.power ?? null; }
  board(fen, start) { return new TrialPosition(fen, start); }
  // Bàn cờ như người chơi thấy: bỏ khối chắn, kẻ giả chưa lộ mặt thì mang hình Vua Trắng.
  masks(s) { return Boolean(this.pos.law.twins) && this.pos.ex[X.TWIN] === 1 && s === this.pos.marks[0]; }
  pieces() { return super.pieces().filter((x) => x.type !== ROCK).map((x) => (this.masks(x.square) ? { ...x, type: KING, color: WHITE } : x)); }
  pieceAt(square) { const s = typeof square === 'string' ? parseSquare(square) : square; const x = super.pieceAt(s); return !x || x.type === ROCK ? null : this.masks(s) ? { type: KING, color: WHITE } : x; }
  // Quân Đen đang khuất trong sương: không ở trong vòng 2 ô quanh quân Trắng nào và cũng không chiếu.
  unseen(s) {
    const p = this.pos; if (!p.law.fog || this.ended || p.board[s] >> 3 !== BLACK) return false;
    for (let i = 0; i < p.count[WHITE]; i++) if (near(p.list[i], s) <= 2) return false; return !p.attackersOf(p.king[WHITE], BLACK).includes(s);
  }
  // Nhãn tên đi theo quân: lấy ô lúc đầu rồi dời theo lịch sử.
  names() {
    let list = Object.entries(this.level.names ?? {}).map(([s, name]) => ({ sq: parseSquare(s), name }));
    for (const m of this.history) {
      if (m.act === 'swap') { list = list.filter((x) => x.sq !== m.from); continue; }
      if (m.act === 'trade') for (const x of list) x.sq = x.sq === m.from ? m.to : x.sq === m.to ? m.from : x.sq;
      if (!m.act) { list = list.filter((x) => x.sq !== m.captureSquare); for (const x of list) if (x.sq === m.from) x.sq = m.to; }
      for (const e of m.events ?? []) if (e.shift) for (const x of list) if (x.sq === e.from) x.sq = e.to;
      for (const e of m.events ?? []) if (e.gone && (e.t !== 'leave' || this.pos.own)) list = list.filter((x) => x.sq !== e.sq); else if (e.name) list.push({ sq: e.sq, name: e.name });
    }
    return list;
  }
  state() {
    const p = this.pos; const { goal } = p.level; const k = p.king[WHITE]; const steps = goal.type === 'rank' ? Math.abs((k >> 4) - goal.rank) : goal.type === 'drift' ? goal.at - k : 0; const next = p.law.drift && k !== goal.at ? k + 1 : -1;
    return {
      ...super.state(), steps, clouds: 0, sealed: p.sealed, waiting: p.sealed && near(k, p.monkey) === 1, gap: p.sealed ? near(k, p.monkey) - 1 : 0, movesLeft: p.movesLeft, magic: p.magic, dived: p.dived, wronged: p.wronged,
      next, clear: next >= 0 && !p.board[next] && !p.attacked(next, BLACK), names: this.names(),
      suspects: p.law.suspects?.length > 1 ? p.marks.map((sq, i) => ({ sq: sq === NONE ? -1 : sq, face: !(p.known >> i & 1) ? 'hidden' : i === p.secret ? 'bad' : 'good' })) : [],
      target: (p.law.dive || p.law.lives || p.law.bones || p.law.invite || p.law.cage) && p.marks[0] !== NONE ? p.marks[0] : -1, ...this.extras(),
    };
  }
  // Phần tình hình riêng của các biến cố.
  extras() {
    const p = this.pos; const { law, ex } = p; if (p.own && !law.fog) return this.ownState(); if (!p.laws.length && !law.robe && !law.fog) return {}; const n = p.turnNo >> 1; const out = {}; const every = []; for (let s = 0; s < 120; s++) if (!(s & 0x88)) every.push(s);
    if (law.isles) { out.isles = law.isles.map((s, i) => ({ sq: parseSquare(s), done: (ex[X.SEEN] >> i & 1) === 1 })); out.healed = ex[X.SEEN] === 7 && near(p.monkey, p.blocks[0]) === 1; }
    if (law.bones) out.lives = p.marks[0] === NONE ? 0 : ex[X.LIVES];
    if (law.bones || law.twins) { out.chant = chanted(p) ? Math.ceil((ex[X.UNTIL] - p.turnNo) / 2) : 0; out.stuck = out.chant ? [p.monkey] : []; }
    if (law.cage) { out.home = ex[X.JOIN] === 1; out.homeIn = Math.max(0, AWAY - n); }
    if (law.peaks) { out.peaks = ex[X.PEAKS]; out.peaksIn = Math.max(0, 2 - n); }
    if (law.gourd) { const w = (p.turnNo >> 1) + 1; const due = (CALL - (w % CALL)) % CALL; out.call = callAt(w + due); out.callIn = due; out.called = this.pieces().filter((x) => x.color === WHITE && x.type === out.call).map((x) => x.square); }
    if (law.well) { out.well = ex[X.CARRY] ? -1 : parseSquare(law.well); out.carry = ex[X.CARRY] ? p.marks[0] : -1; }
    if (law.twins) { out.twins = ex[X.TWIN] === 1; if (out.twins) out.king = -1; }
    if (law.fog) { out.dark = this.ended ? [] : every.filter((s) => { for (let i = 0; i < p.count[WHITE]; i++) if (near(p.list[i], s) <= 2) return false; return true; }); out.unseen = every.filter((s) => this.unseen(s)); }
    if (law.fire) { const k = fireStage(n); out.fire = every.filter((s) => burning(p, s)); out.fireIn = k < 3 ? (k + 1) * FIRE - n : 0; out.fireNext = k < 3 ? every.filter((s) => Math.min(s & 7, 7 - (s & 7)) === k) : []; }
    if (law.wind) { out.gustIn = ex[X.UNTIL] ? 0 : GUST - (n % GUST); }
    if (law.invite) { out.invite = ex[X.UNTIL] ? -1 : parseSquare(law.invite); out.lock = Math.max(0, Math.ceil((ex[X.UNTIL] - p.turnNo) / 2)); }
    if (law.robe) { out.robe = p.marks[0]; out.mine = p.board[p.marks[0]] >> 3 === WHITE; }
    if (law.disguise) { out.masked = ex[X.MASK] === 1; out.lives = p.marks[0] === NONE ? 0 : ex[X.LIVES]; }
    if (law.weak) { out.crossed = p.crossed; out.need = p.level.goal.need; out.wet = every.filter((s) => law.weak.includes(s >> 4) && p.board[s] && p.board[s] !== makePiece(WHITE, KNIGHT) && p.board[s] >> 3 === WHITE); }
    if (law.friend) { out.rafts = [0, 1, 2].map((i) => ex[X.RAFT + i] - 1).filter((s) => s >= 0); out.joined = ex[X.JOIN] === 1; }
    if (law.statues) { out.statues = p.statues.filter((s) => statueAt(p, s)); out.stuck = every.filter((s) => isStuck(p, s)); }
    if (law.sleeve) { out.sleeveIn = SLEEVE - (n % SLEEVE); out.out = ex[X.OUT] & 7; out.backIn = ex[X.OUT] ? Math.max(1, (ex[X.DUE] >> 3) - n) : 0; const top = ex[X.OUT] && out.backIn > out.sleeveIn ? null : this.pieces().filter((x) => x.color === WHITE && x.type !== KING).sort((a, b) => (b.square >> 4) - (a.square >> 4) || a.square - b.square)[0]; out.top = top ? top.square : -1; }
    return out;
  }
  // Tình hình của màn có luật tự chứa. cells: ô có vật (lửa, băng, tơ...), signs: bảng tên cắm ở ô, plus: chữ thêm vào nhãn quân, line: dòng tình hình ở khung nhiệm vụ.
  ownState() {
    const p = this.pos; const out = { cells: [], signs: [], plus: [], stuck: [], line: '', ...(p.own.view?.(p, this) ?? {}) };
    for (let s = 0; s < 120; s++) if (!(s & 0x88) && p.board[s] && p.held(s)) { out.stuck.push(s); out.plus.push([s, `đứng im ${p.heldFor(s)} nước`]); } return out;
  }
  // Đổi sổ ghi của lượt vừa rồi thành sự kiện cho giao diện.
  happened() {
    const p = this.pos; const out = []; const L = p.log;
    for (let i = p.sLog[p.ply - 1]; i < L.length; i += 4) {
      const [code, sq, to, v] = L.slice(i, i + 4); const e = { sq, side: v >> 3, type: v & 7, board: true };
      if (code === OP.BLOW) out.push({ ...e, t: 'blow', shift: true, from: sq, to }); else if (code === OP.HOP) out.push({ ...e, t: 'hop', shift: true, from: sq, to }); else if (code === OP.COME) out.push({ ...e, t: 'come', piece: v & 7, ...(p.own.called?.(p, sq, v) ? { name: p.own.called(p, sq, v) } : v >> 3 === WHITE && (v & 7) > PAWN ? { name: HERO[v & 7] } : {}) }); else if (code === OP.BACK || code === OP.RESPAWN || code === OP.JOIN || code === OP.HOME) out.push({ ...e, piece: v & 7, t: { [OP.BACK]: 'back', [OP.RESPAWN]: 'respawn', [OP.JOIN]: 'join', [OP.HOME]: 'home' }[code], ...(code === OP.RESPAWN ? { name: p.law.bones ? p.law.bones[3 - p.ex[X.LIVES]] : 'Bát Giới' } : {}) });
      else out.push({ ...e, gone: true, t: { [OP.BURN]: 'burn', [OP.SINK]: 'sink', [OP.SUCK]: 'suck', [OP.LEAVE]: 'leave' }[code] });
    }
    return out;
  }
  // Vì sao tay áo không hút quân cao nhất: hút nó thì lộ đường chiếu Vua Đen (check), hoặc Đen vừa ăn nó (eaten).
  passed(was, info) {
    const got = this.happened().find((e) => e.t === 'suck'); if (!got) return []; const rank = (s) => s - 2 * (s & 0x70); // hàng cao trước, rồi cột trái
    const over = this.pieces().filter((x) => x.color === WHITE && x.type !== KING && rank(x.square) < rank(got.sq)).sort((a, b) => rank(a.square) - rank(b.square))[0];
    if (over) return [{ t: 'pass', sq: over.square, to: got.sq, type: over.type, why: 'check' }];
    return info.captured && info.captureSquare === was.top ? [{ t: 'pass', sq: was.top, to: got.sq, type: info.captured, why: 'eaten' }] : [];
  }
  // Các đổi thay không động tới quân trên bàn.
  turned(was, info) {
    const p = this.pos; const { law, ex } = p; const out = []; const white = info.color === WHITE; if (p.own) return p.own.tell?.(p, was, info, this) ?? [];
    if (law.wind && !white && !was.ex[X.UNTIL] && (p.turnNo >> 1) % GUST === 0) out.push({ t: 'gust' });
    if (law.fire && !white && fireStage(p.turnNo >> 1) > fireStage((p.turnNo >> 1) - 1)) out.push({ t: 'flare', n: fireStage(p.turnNo >> 1) });
    if (law.robe && info.captured && was.marks[0] === info.to) out.push({ t: white ? 'take' : 'steal', sq: info.to });
    if (was.ex[X.MASK] && !ex[X.MASK]) out.push({ t: 'unmask', sq: p.monkey, hit: was.marks[0] === info.to && Boolean(info.captured) });
    if (law.sleeve && !white) out.push(...this.passed(was, info));
    if (law.isles && ex[X.SEEN] !== was.ex[X.SEEN]) out.push({ t: 'isle', sq: p.monkey, n: law.isles.filter((_, i) => ex[X.SEEN] >> i & 1).length });
    if (law.bones && ex[X.LIVES] < was.ex[X.LIVES]) out.push({ t: 'slain', sq: info.to, self: ex[X.UNTIL] > was.ex[X.UNTIL], n: 3 - ex[X.LIVES] });
    if (law.peaks && !was.sealed && p.sealed) out.push({ t: 'crush', sq: p.monkey });
    if (law.peaks && ex[X.PEAKS] < was.ex[X.PEAKS]) out.push({ t: 'peak', n: ex[X.PEAKS] });
    if (law.well && ex[X.CARRY] && !was.ex[X.CARRY]) out.push({ t: 'carry', sq: p.marks[0] });
    if (law.twins && was.ex[X.TWIN] && !ex[X.TWIN] && p.marks[0] !== NONE) { const sq = p.marks[0]; out.push({ t: 'leave', sq, side: WHITE, type: KING, gone: true, board: true }, { t: 'expose', sq, side: BLACK, piece: BISHOP, board: true, chant: info.act === 'chant' }); }
    if (law.invite && !was.ex[X.UNTIL] && ex[X.UNTIL]) out.push({ t: 'invite', sq: p.monkey });
    if (law.invite && was.ex[X.UNTIL] && ex[X.UNTIL] === p.turnNo && p.marks[0] !== NONE) out.push({ t: 'loose', sq: p.marks[0] });
    if (info.act === 'raft') out.push({ t: 'raft', sq: info.to });
    if (law.statues) for (let s = 0; s < 120; s++) if (!(s & 0x88) && isStuck(p, s)) { const old = isStuck(was, s); if (!old) out.push({ t: 'tied', sq: s, pig: s === p.marks[0] }); }
    return out;
  }
  describe(m) { const info = super.describe(m); if (info.power) { info.act = this.power.act; info.kingFrom = this.pos.king[WHITE]; } else if (info.from === info.to) info.act = 'rest'; return info; }
  move(input) {
    const p = this.pos; const was = { top: p.law.sleeve ? this.state().top : -1, sealed: p.sealed, king: p.king[WHITE], monkey: p.monkey, marks: [...p.marks], ex: p.ex.slice() }; const m = this.findMove(input); const struck = Boolean(m) && p.strikes(m); const info = super.move(input); if (!info) return null; const add = []; const s = info.state;
    if (struck) { info.act = 'strike'; info.captured = 0; } if (info.color === BLACK && !info.captured && this.unseen(info.to)) info.hush = true;
    if (was.sealed && !p.sealed) add.push({ t: 'free', side: WHITE, sq: p.monkey });
    if (info.act === 'read') add.push({ t: 'reveal', sq: info.to, bad: was.marks.indexOf(info.to) === p.secret });
    if (info.act === 'swap') add.push({ t: 'swap', sq: info.from, to: info.to });
    if (p.law.suspects?.length > 1 && info.captured && was.marks.includes(info.to) && was.marks.indexOf(info.to) !== p.secret) add.push({ t: 'wrong', sq: info.to, n: s.wronged });
    if (p.law.drift && info.color === BLACK) add.push(p.king[WHITE] !== was.king ? { t: 'drift', shift: true, from: was.king, to: p.king[WHITE] } : { t: 'stop', sq: was.king });
    info.events = [...add, ...this.turned(was, info), ...info.events.filter((e) => e.t !== 'cloud'), ...this.happened()]; info.state = this.state(); return info;
  }
  checkAutoEnd(hasReply = this.pos.hasLegalMove()) {
    if (this.ended) return; const { goal } = this.level; const o = this.pos.outcome; const mate = !hasReply && this.pos.inCheck();
    if (mate && !(o && (['own', 'catch', 'letter', 'both', 'haul', 'heal'].includes(goal.type) || this.pos.fault))) Game.prototype.checkAutoEnd.call(this, false);
    else if (o && this.pos.own) { const key = `n${this.start.level}.${o > 0 ? 'won' : this.pos.fault || 'late'}`; this.finish(o > 0 ? '1-0' : '0-1', key in REASONS ? key : o > 0 ? (goal.type === 'survive' ? 'held' : 'arrive') : 'late'); }
    else if (o) this.finish(o > 0 ? '1-0' : '0-1', o > 0 ? { survive: this.pos.movesLeft ? 'scorched' : 'held', catch: 'caught', bring: 'brought', cross: 'crossed', heal: 'healed', letter: 'delivered', both: 'captives', haul: 'rescued' }[goal.type] ?? 'arrive' : this.pos.fault || (goal.type === 'catch' ? 'wronged' : 'late'));
    else if (!hasReply && goal.type === 'survive' && this.turn === BLACK) this.finish('1-0', 'held'); // Đen hết nước đi thì không còn hại được ai
    else if (!hasReply || !goal.moves) Game.prototype.checkAutoEnd.call(this, hasReply); // màn có hạn nước thì không xử hòa vì lặp thế
  }
  // Màn có mục tiêu riêng thì không cần đủ quân chiếu hết. Màn chiếu hết thì tính như cờ thường, thêm phân thân sắp về.
  canMate(color) { return this.level.goal.type !== 'mate' || (color === WHITE && this.pos.due > 0) || Game.prototype.canMate.call(this, color); }
  // Ba sao: qua màn; không mất đồ đệ (màn 1 đến 7 là không bấm Hoãn); thử thách riêng.
  stars(undos = 0) {
    if (this.ended?.winner !== WHITE) return [false, false, false];
    const lost = this.history.some((m) => m.color === BLACK && m.captured >= KNIGHT && m.captured <= QUEEN) || this.history.some((m) => m.events.some((e) => (e.t === 'burn' || e.t === 'sink' || (e.t === 'suck' && this.pos.own)) && e.side === WHITE && e.type >= KNIGHT)); return [true, this.start.level < 8 ? !undos : !lost, this.thirdDone()];
  }
  // Từ chương 2, thắng bằng chiếu hết thì vẫn qua màn nhưng không tính sao thử thách.
  thirdDone() { return Boolean(this.level.third.done(this)) && !(this.start.level > 9 && this.level.goal.type !== 'mate' && this.ended?.reason === 'checkmate'); }
  pgn(tags = {}) { const { level, secret } = this.start; return Game.prototype.pgn.call(this, { Variant: mode.name, Level: level, ...(secret === undefined ? {} : { Secret: secret }), ...tags }); }
}

const mode = {
  id: 'nan81', name: '81 nạn', rulesVersion: 3, secret: false, solo: true, arena: 'tayduky', set: 'tayduky', power: null,
  // Phần tử thứ tư là true thì câu ghi chú đã đủ chủ ngữ.
  finale: { arrive: ['Đã tới nơi!', 'Nhiệm vụ hoàn thành', 'holy', true], late: ['Hết hạn nước', 'Chưa kịp tới đích', 'gong', true], held: ['Trời đã sáng!', 'Cầm cự thành công', 'holy', true], caught: ['Bắt được rồi!', 'Nhiệm vụ hoàn thành', 'holy', true], wronged: ['Ăn nhầm người', 'Cả hai người vô tội đều đã chết', 'gong', true],
    brought: ['Lấy lại được rồi!', 'Cà sa đã về tay Đường Tăng', 'holy', true], crossed: ['Đã qua sông!', 'Ba người đã sang bờ bên kia', 'holy', true], scorched: ['Gậy ông đập lưng ông', 'Vua Đen bị chính ngọn lửa của mình thiêu', 'holy', true],
    burnt: ['Lửa bén tới nơi', 'Đường Tăng không kịp chạy', 'gong', true], sunk: ['Chìm mất rồi', 'Đường Tăng dừng lại giữa dòng nước yếu', 'gong', true], few: ['Không đủ người', 'Còn lại ít hơn ba quân', 'gong', true], friend: ['Đánh nhầm người nhà', 'Đó là Sa Tăng', 'gong', true], uninvited: ['Mất Ngộ Không', 'Không còn ai mời được Linh Cát', 'gong', true],
    healed: ['Cây sống lại rồi!', 'Nước cam lộ đã tưới xuống gốc nhân sâm', 'holy', true], withered: ['Mất Ngộ Không', 'Không còn ai đi tìm thuốc cứu cây', 'gong', true], delivered: ['Thư đã tới nơi!', 'Nước Bảo Tượng biết công chúa còn sống', 'holy', true], unsent: ['Mất lá thư', 'Tốt mang thư đã bị ăn', 'gong', true],
    captives: ['Bắt được cả hai!', 'Kim Giác và Ngân Giác đã bị thu phục', 'holy', true], rescued: ['Cứu được rồi!', 'Bát Giới đã cõng vua Ô Kê về tới nơi', 'holy', true], drowned: ['Mất Bát Giới', 'Không còn ai cõng được nhà vua', 'gong', true], mistaken: ['Đánh nhầm thầy rồi!', 'Đó là Đường Tăng thật', 'gong', true] }, about: [],
  create: (fen, start) => new TrialGame(fen, start),
  // Đọc lại số màn và kẻ cần bắt từ thẻ PGN.
  startFrom: (tags) => ({ level: Number(tags.Level), secret: tags.Secret === undefined ? undefined : Number(tags.Secret) }),
};
// Lời kết riêng của từng màn: ends[mã] = [chữ lớn, câu ghi chú].
for (const [id, L] of Object.entries(LEVELS)) for (const [k, [title, note]] of Object.entries(L.own?.ends ?? {})) { REASONS[`n${id}.${k}`] = note; mode.finale[`n${id}.${k}`] = [title, note, k === 'won' ? 'holy' : 'gong', true]; }
export default mode;
