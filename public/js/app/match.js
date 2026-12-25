// Một ván đang chơi: luật, lượt đi, đồng hồ, máy đánh, thao tác trên bàn và hàng đợi hoạt cảnh.
import { createGame, modeOf } from '../modes/index.js';
import { createMarkers } from '../scene/markers/index.js';
import { Position, WHITE, BLACK, moveFrom, moveTo, squareName, moveToUci } from '../chess/core.js';
import { openingName } from '../chess/openings.js';
import { audio } from '../audio/index.js';
import { Clock } from './clock.js';
import { PIECE, SIDE, parseTime } from './data.js';
import { settings } from './store.js';
import { say } from './dom.js';
import { layout, wait, reducedMotion } from './world.js';
import { squarePos } from '../scene/pieces.js';

// Máy đánh cờ chạy ở luồng riêng.
class Brain {
  constructor() { this.jobs = new Map(); this.n = 0; }
  boot() { if (this.w) return; this.w = new Worker(new URL('../ai/worker.js', import.meta.url), { type: 'module' }); this.w.onmessage = ({ data }) => { const j = this.jobs.get(data.id); if (j) { this.jobs.delete(data.id); data.error ? j[1](new Error(data.error)) : j[0](data); } }; this.w.onerror = (e) => { for (const [, no] of this.jobs.values()) no(new Error(e.message || 'Máy cờ gặp lỗi')); this.jobs.clear(); this.w?.terminate(); this.w = null; }; }
  ask(msg) { this.boot(); const id = ++this.n; return new Promise((ok, no) => { this.jobs.set(id, [ok, no]); this.w.postMessage({ id, ...msg }); }); }
  stop() { if (!this.jobs.size) return; this.w?.terminate(); this.w = null; this.jobs.clear(); }
}
export const brain = new Brain();

export class Match {
  // players: [{ name, avatar, kind: 'human'|'ai'|'remote', level, rating }]; me: 0 | 1 | null (cả hai cùng máy)
  constructor(world, { mode, players, me = null, time = 'none', fen, moves = [], flip = false, net = null, view, puzzle, variant = null, start }) {
    Object.assign(this, { world, mode, players, me, time, net, flip, puzzle, variant, rules: modeOf(variant), armed: false, dropping: null }); this.game = createGame(variant, fen, start); for (const m of moves) this.game.move(m);
    this.listeners = new Set(); this.queue = []; this.sel = -1; this.cursor = -1; this.pre = null; this.ply = null; this.done = false; this.side = view ?? me ?? WHITE; this.top = false;
    const t = parseTime(time); this.clock = t && mode !== 'view' ? new Clock(t, { onflag: (c) => this.flagged(c), ontick: () => this.emit('clock') }) : null;
    world.stopAttract(); world.set(this.game); world.view(this.side); if (this.rules) { this.title = this.rules.name; this.props = createMarkers(variant, world.stage, { active: () => world.dir.active, level: this.game.level }); this.drawProps(); } this.paint(); world.stage.on(this.input()); world.stage.locked = false;
  }
  on(f) { this.listeners.add(f); return () => this.listeners.delete(f); }
  emit(type, data) { for (const f of [...this.listeners]) f(type, data); }
  get turn() { return this.game.turn; }
  get live() { return this.ply === null; }
  get over() { return Boolean(this.game.ended); }
  mine(color) { return this.players[color]?.kind === 'human' && (this.me === null || this.me === color); }
  get myTurn() { return !this.over && this.mine(this.turn); }
  get canPre() { return settings.premove && this.mode === 'online' && this.me !== null && !this.over && this.turn !== this.me; }
  start() { this.emit('state'); audio.play('start'); if (this.clock && this.mode !== 'online') this.clockHold = true; this.think(); }

  // ---- Đi quân ----
  // Đang bật năng lực thì chỉ xét nước năng lực, còn lại chỉ xét nước thường.
  legalFrom(sq) { return this.game.moves(sq).filter((m) => m.power === this.armed); }
  // Số lượt năng lực của bên đang được điều khiển ở máy này.
  get charges() { return this.rules ? this.game.pos.charges[this.me ?? this.turn] : 0; }
  // Năng lực của ván: có chế độ mỗi màn một năng lực khác nhau.
  get power() { return this.game.power ?? this.rules?.power ?? null; }
  get canArm() { return this.myTurn && this.live && this.charges > 0 && (!this.game.power || this.game.moves().some((m) => m.power)); }
  arm(on = !this.armed) { if (on && !this.canArm) return false; this.cancelDrop(true); this.armed = on; this.hinted = null; if (on && this.power.side !== undefined) { const o = [...new Set(this.legalFrom().map((m) => m.from))]; if (o.length === 1) this.sel = o[0]; } if (this.sel >= 0 && !this.legalFrom(this.sel).length) this.sel = -1; audio.play(on ? 'charge' : 'tap', { vol: 0.6 }); this.paint(); this.emit('state'); return true; }
  // Hết nước thường nhưng năng lực còn cứu được: bật sẵn để người chơi không tưởng là đã thua.
  rescue() { if (this.armed || !this.canArm || this.game.moves().some((m) => !m.power)) return; if (this.arm(true)) this.emit('rescue'); }
  drawProps() { const g = this.viewGame ?? this.game; this.props?.sync(g.state(), (sq) => g.pieceAt(sq)); }
  // Người chơi trên máy này chọn đi from → to.
  async attempt(from, to) {
    this.cancelDrop(true);
    if (this.canPre) { this.pre = { from, to }; this.sel = -1; this.paint(); audio.play('tap'); return true; }
    if (!this.myTurn || !this.live) return false;
    const list = this.legalFrom(from).filter((m) => m.to === to); if (!list.length) return false;
    let m = list[0];
    if (list.some((x) => x.promotion !== m.promotion)) { const p = this.world.stage.pieceAt(from); if (p) { p.drag = null; p.liftGoal = 0; } const t = await this.askPromo?.(this.turn, to); m = list.find((x) => x.promotion === t); if (!m || !this.myTurn) { this.sel = -1; this.paint(); return false; } }
    if (m.drop >= 0) return this.askDrop(m, list.filter((x) => x.promotion === m.promotion));
    this.play(m.uci); return true;
  }
  // Nước kèm gọi Tiểu yêu: quân đứng chờ ở ô đến, người chơi chọn thêm 1 ô ở hàng 7 rồi mới tính là đi.
  askDrop(m, list) {
    const squares = new Map(list.map((x) => [x.drop, x.uci])); if (squares.size === 1) { this.play(m.uci); return true; }
    this.dropping = { from: m.from, to: m.to, squares }; this.sel = -1; this.hinted = null; const p = this.world.stage.pieceAt(m.from); if (p) p.drag = squarePos(m.to); audio.play('portal', { vol: 0.5 }); this.paint(); this.emit('drop'); return true;
  }
  dropAt(sq) { const uci = this.dropping?.squares.get(sq); if (!uci) return false; this.dropping = null; this.cursor = -1; this.emit('drop'); this.play(uci); return true; }
  cancelDrop(quiet) { const d = this.dropping; if (!d) return false; this.dropping = null; const p = this.world.stage.pieceAt(d.from); if (p) p.drag = null; if (!quiet) { audio.play('tap'); this.paint(); } this.emit('drop'); return true; }
  // Nước của chính mình: đi ngay trên bàn rồi mới báo cho phía bên kia.
  play(uci) { const n = this.game.history.length; const c = this.turn; if (!this.commit(uci)) return; if (this.net) { if (this.clock && n) this.clock.press(c); this.net.move(uci, n); } }
  commit(uci, { quick = false, silent = false } = {}) {
    this.cancelDrop(true); const info = this.game.move(uci); if (!info) return null;
    if (!this.live) this.toLive();
    this.sel = -1; this.armed = false; if (this.clock && this.mode !== 'online') { if (this.game.history.length === 1) this.clock.start(info.color ^ 1); else this.clock.press(info.color); this.clock.hold(true); }
    if (this.game.ended) this.clock?.stop();
    this.push(() => this.show(info, quick)); if (!silent) this.speak(info); this.emit('move', info); this.emit('state'); if (!this.over) this.think(); return info;
  }
  push(job) { this.queue.push(job); if (!this.running) this.pump(); }
  async pump() { this.running = true; while (this.queue.length && !this.dead) { const j = this.queue.shift(); try { await j(); } catch (e) { console.error(e); } } this.running = false; if (this.dead) return; this.clock?.hold(false); this.emit('idle'); for (const f of this.idlers?.splice(0) ?? []) f(); this.tryPre(); this.rescue(); }
  idle() { return this.running ? new Promise((ok) => { (this.idlers ??= []).push(ok); }) : Promise.resolve(); }
  async show(info, quick) {
    const { world, game } = this; const behind = this.queue.length > 0; const hurry = quick || behind || document.hidden; this.world.marks(info.hush && !game.ended ? {} : { [info.from]: { last: 1 }, [info.to]: { last: 1 } });
    await world.play(info, { quick: hurry }); if (this.dead) return; if (!behind) { world.sync(game); this.paint(); this.drawProps(); }
    if (this.rules) { for (const e of info.events) this.props?.play(e); this.emit('shown', info); }
    if (info.mate) { this.paint(); if (!hurry && settings.finisher !== 'off') await world.mate(game); else audio.play('mate'); } else if (info.check && !behind) audio.play('check');
    const last = this.rules?.finale[game.ended?.reason]; if (last && !behind && !hurry && settings.finisher !== 'off') { audio.play(last[2]); world.onCinema?.(true, { name: last[0], note: last[3] ? last[1] : `${SIDE[info.color]} ${last[1]}` }); await wait(reducedMotion() ? 900 : 2000); world.onCinema?.(false, null); }
    if (this.dead) return; if (game.ended && !behind) await this.finish(); else if (!behind && this.flip && !this.over && this.mode === 'local') { await wait(260); if (!this.dead) { this.side = this.turn; world.view(this.side, { top: this.top }); } }
  }
  speak(i) { if (i.act === 'rest') { say(`${SIDE[i.color]} đứng yên`); return; } if (i.hush && !this.over) { say(`${SIDE[i.color]} đi trong sương${i.check ? ', chiếu' : ''}`); return; } const q = i.act === 'cast' ? `ô ${i.toName}` : i.castle ? (i.castle === 'K' ? 'nhập thành cánh vua' : 'nhập thành cánh hậu') : `${PIECE[i.type]} ${i.fromName} ${i.captured ? `ăn ${PIECE[i.captured]} ở` : 'đến'} ${i.toName}${i.promotion ? `, phong ${PIECE[i.promotion]}` : ''}`; say(`${SIDE[i.color]}: ${i.power ? `${this.power.word}, ` : ''}${q}${i.mate ? ', chiếu hết' : i.check ? ', chiếu' : ''}`); }

  // ---- Máy ----
  async think() {
    const p = this.players[this.turn]; if (this.over || p?.kind !== 'ai') return; const n = this.game.history.length; this.thinking = true; this.emit('state'); const t0 = performance.now();
    try {
      const r = await brain.ask({ type: 'move', startFen: this.game.startFen, moves: this.game.uciList(), level: p.level, variant: this.variant, start: this.game.start });
      if (this.dead || this.game.history.length !== n || this.over) return; await this.idle(); const pause = 420 + Math.random() * 380 - (performance.now() - t0); if (pause > 0) await wait(pause);
      if (this.dead || this.game.history.length !== n || this.over) return; this.thinking = false; if (r.uci) this.commit(r.uci);
    } catch (e) { if (this.dead) return; this.thinking = false; this.emit('error', e); }
  }
  async hint() { if (!this.myTurn || !this.live || this.hinting) return null; this.hinting = true; this.emit('state'); const n = this.game.history.length; try { const r = await brain.ask({ type: 'analyse', startFen: this.game.startFen, moves: this.game.uciList(), time: 900, variant: this.variant, start: this.game.start }); if (this.game.history.length !== n || !r.uci) return null; const m = this.game.moves().find((x) => x.uci === r.uci); if (m && this.rules) this.armed = m.power; this.hinted = m; this.sel = -1; this.paint(); return m; } finally { this.hinting = false; this.emit('state'); } }

  // ---- Hoãn, xin hòa, đầu hàng ----
  get canUndo() { return (this.mode === 'ai' || this.mode === 'local' || this.mode === 'puzzle') && this.game.history.length > (this.mode === 'ai' && this.me === BLACK ? 1 : 0) && !this.world.dir.active; }
  async undo() {
    if (!this.canUndo) return; this.cancelDrop(true); brain.stop(); this.thinking = false; this.queue.length = 0; this.world.dir.clear(); if (!this.live) this.toLive(true); const n = this.mode === 'ai' ? (this.game.turn === this.me ? 2 : 1) : 1; const was = this.done; this.done = false; this.result = null;
    this.world.set(this.game); for (let i = 0; i < n && this.game.history.length; i++) { const m = this.game.undo(); const { stage, dir } = this.world; if (m.act || m.events?.some((e) => e.shift || e.board)) { stage.setPosition(layout(this.game)); continue; } for (const e of m.events ?? []) if (e.piece) { const x = stage.pieceAt(e.sq); if (x) stage.removePiece(x); } const p = stage.pieceAt(m.to); if (!p) continue; if (m.promotion) { stage.removePiece(p); stage.addPiece(1, m.color, m.to); } const q = stage.pieceAt(m.to); const jobs = [dir.move({ piece: q, to: m.from, quick: true })]; if (m.castle) { const row = m.to & 0x70; const r = stage.pieceAt(row | (m.castle === 'K' ? 5 : 3)); if (r) jobs.push(dir.move({ piece: r, to: row | (m.castle === 'K' ? 7 : 0), quick: true })); } await Promise.all(jobs); if (this.dead) return; if (m.captured) stage.addPiece(m.captured, m.color ^ 1, m.captureSquare); }
    this.world.sync(this.game); this.sel = -1; this.hinted = null; this.armed = false; this.drawProps(); if (this.clock) { this.clock.dead = false; if (this.game.history.length) this.clock.start(this.turn); else this.clock.stop(); } this.paint(); this.emit('state'); if (was) this.emit('reopen'); this.think();
  }
  resign() { const c = this.me ?? this.turn; if (this.net) { this.net.resign(); return; } brain.stop(); this.game.resign(c); this.endNow(); }
  claimDraw() { if (this.net) { this.net.claimDraw(); return true; } if (!this.game.claimDraw()) return false; this.endNow(); return true; }
  // Xin hòa với máy: máy nhận nếu thế cờ không có lợi cho nó.
  async offerDraw() {
    if (this.net) { this.net.offerDraw(); return 'sent'; } if (this.game.drawClaim()) { this.claimDraw(); return 'yes'; } if (this.mode === 'local') { this.game.agreeDraw(); this.endNow(); return 'yes'; }
    if (this.game.history.length < 20) return 'early'; const r = await brain.ask({ type: 'analyse', startFen: this.game.startFen, moves: this.game.uciList(), time: 350, variant: this.variant, start: this.game.start }); if (this.over || this.dead) return 'no'; const ai = this.me ^ 1; const s = ai === WHITE ? r.score : -r.score; if (s < 25) { this.game.agreeDraw(); this.endNow(); return 'yes'; } return 'no';
  }
  flagged(c) { if (this.over || this.mode === 'online') return; brain.stop(); this.game.flag(c); this.endNow(); }
  endNow() { this.cancelDrop(true); this.clock?.stop(); this.pre = null; this.sel = -1; this.emit('state'); this.push(() => this.finish()); }
  async finish() { if (this.done) return; this.done = true; this.thinking = false; this.paint(); const e = this.game.ended; const r = this.me === null ? 'win' : e.winner === null ? 'draw' : e.winner === this.me ? 'win' : 'lose'; audio.play(e.winner === null ? 'draw' : r); this.emit('state'); await wait(reducedMotion() ? 100 : 350); if (!this.dead) this.emit('end', e); }

  // ---- Xem lại các nước đã đi ----
  goto(ply) {
    const n = this.game.history.length; if (ply >= n) { this.toLive(); return; } this.cancelDrop(true); this.ply = Math.max(0, ply); this.sel = -1; this.armed = false; const g = this.viewGame = createGame(this.variant, this.game.startFen, this.game.start); for (let i = 0; i < this.ply; i++) g.move(this.game.history[i].uci);
    if (!this.running) { this.world.dir.clear(); this.world.stage.setPosition(layout(g)); } audio.play('slide', { vol: 0.5 }); this.paint(); this.drawProps(); this.emit('state');
  }
  toLive(quiet) { if (this.live) return; this.ply = null; this.viewGame = null; if (this.running) return; const g = this.game; this.world.stage.setPosition(layout(g)); this.paint(); this.drawProps(); if (!quiet) this.emit('state'); }
  step(d) { const n = this.game.history.length; const at = this.ply ?? n; const to = Math.max(0, Math.min(n, at + d)); if (to === at) return; if (to === n) { this.toLive(); audio.play('slide', { vol: 0.5 }); } else this.goto(to); }

  // ---- Đánh dấu trên bàn ----
  paint() {
    const g = this.viewGame ?? this.game; const m = {}; const put = (sq, k, v = 1) => { (m[sq] ??= {})[k] = v; }; const last = g.history.at(-1); if (last && !(last.hush && !g.ended)) { put(last.from, 'last'); put(last.to, 'last'); }
    if (g.inCheck()) { const k = g.pieces().find((p) => p.type === 6 && p.color === g.turn); if (k) put(k.square, 'check'); }
    if (this.dropping) { const d = this.dropping; put(d.from, 'last'); put(d.to, 'select'); for (const s of d.squares.keys()) put(s, 'power', 0.5); } else if (this.live) { if (this.sel >= 0) { put(this.sel, 'select'); if (settings.hints && !this.canPre) for (const x of this.legalFrom(this.sel)) put(x.to, this.armed ? 'power' : 'legal', (x.captured || g.pieceAt(x.to)) && !g.unseen?.(x.to) ? 1 : 0.5); } else if (this.armed) for (const x of this.legalFrom()) put(x.from, 'can'); if (this.pre) { put(this.pre.from, 'hint'); put(this.pre.to, 'hint'); } if (this.hinted && !this.over) { put(this.hinted.from, 'hint'); put(this.hinted.to, 'hint'); if (this.hinted.drop >= 0) put(this.hinted.drop, 'power', 0.5); } }
    if (this.cursor >= 0) put(this.cursor, 'mark'); this.world.marks(m); if (!this.live || this.over) this.hinted = null;
  }
  own(sq) { const p = sq >= 0 ? this.game.pieceAt(sq) : null; if (!p || !this.live) return false; if (this.myTurn) return p.color === this.turn; return this.canPre && p.color === this.me; }
  tryPre() { if (!this.pre || !this.myTurn || this.over) return; const { from, to } = this.pre; this.pre = null; const list = this.legalFrom(from).filter((m) => m.to === to); if (list.length) { const m = list.find((x) => x.promotion === 5) ?? list[0]; this.play(m.uci); } else this.paint(); }
  select(sq) { this.sel = sq; this.pre = null; if (this.hinted) this.hinted = null; this.paint(); if (sq >= 0) audio.play('tap', { vol: 0.7 }); }
  target({ board }) {
    if (board < 0 || board === this.sel) return -1;
    return this.canPre || this.legalFrom(this.sel).some((m) => m.to === board) ? board : -1;
  }
  input() {
    const { stage, dir } = this.world; let drag = null; let was = -1;
    const selectable = ({ board }) => this.own(board) ? board : -1;
    const lift = (p, on) => { if (p && !p.busy) p.liftGoal = on ? 0.32 : 0; };
    return {
      grab: (k) => { if (dir.active || this.locked || this.dropping) return false; const s = selectable(k); if (s < 0) return false; was = this.sel; this.grabbed = s; return true; },
      hover: (k) => { const t = this.dropping ? this.dropping.squares.has(k.board) : !dir.active && (selectable(k) >= 0 || (this.sel >= 0 && this.target(k) >= 0)); stage.canvas.style.cursor = t ? 'pointer' : ''; },
      click: (k, b) => {
        if (dir.active) { dir.skip(); return; } if (b === 2) { this.select(-1); return; } if (this.locked || this.over && this.live) { return; }
        if (this.cursor >= 0) this.cursor = -1;
        if (this.dropping) { if (!this.dropAt(k.board)) this.cancelDrop(); return; }
        if (this.sel >= 0) { const t = this.target(k); if (t >= 0) { const f = this.sel; this.attempt(f, t); return; } }
        const s = selectable(k); this.select(s === was && s === this.sel ? -1 : s); was = -1;
      },
      dragStart: () => { if (dir.active) return; drag = stage.pieceAt(this.grabbed); this.select(this.grabbed); lift(drag, true); stage.canvas.style.cursor = 'grabbing'; },
      dragMove: (k) => { if (drag && !drag.busy && k.point) { const [x, z] = k.point; drag.drag = [Math.max(-4.8, Math.min(4.8, x)), Math.max(-4.8, Math.min(4.8, z))]; stage.shadowDirty = true; } },
      drop: (k) => { const p = drag; drag = null; stage.canvas.style.cursor = ''; if (!p) return; lift(p, false); const t = this.target(k); const from = this.sel; if (t >= 0) { if (this.canPre) p.drag = null; else p.group.position.y = 0.3; this.attempt(from, t).then((ok) => { if (!ok) p.drag = null; }); } else { p.drag = null; if (k.board !== from && k.board >= 0) audio.play('error', { vol: 0.6 }); this.paint(); } },
      cancel: () => { if (drag) { drag.drag = null; lift(drag, false); drag = null; } this.select(-1); },
      tick: () => {},
    };
  }
  // Bàn phím: mũi tên dời ô chọn theo hướng nhìn, Enter để chọn hoặc đi.
  key(e) {
    const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d) { const s = this.side ? -1 : 1; if (this.cursor < 0) this.cursor = this.sel >= 0 ? this.sel : this.side ? 0x74 : 0x04; else { const f = Math.max(0, Math.min(7, (this.cursor & 7) + d[0] * s)); const r = Math.max(0, Math.min(7, (this.cursor >> 4) + d[1] * s)); this.cursor = r * 16 + f; } const p = this.game.pieceAt(this.cursor); say(`${squareName(this.cursor)}${p ? `, ${PIECE[p.type]} ${SIDE[p.color].toLowerCase()}` : ''}`); this.paint(); return true; }
    if ((e.key === 'Enter' || e.key === ' ') && this.cursor >= 0) { const c = this.cursor; if (this.dropping) { if (!this.dropAt(c)) audio.play('error', { vol: 0.6 }); return true; } if (this.sel >= 0 && (this.canPre || this.legalFrom(this.sel).some((m) => m.to === c))) this.attempt(this.sel, c); else this.select(this.own(c) && this.sel !== c ? c : -1); return true; }
    if (e.key === 'Escape') { if (this.cancelDrop()) return true; if (this.armed && this.sel < 0) { this.arm(false); return true; } if (this.sel < 0 && this.cursor < 0 && !this.pre) return false; this.cursor = -1; this.select(-1); return true; }
    return false;
  }
  setView({ top = this.top, side = this.side } = {}) { this.top = top; this.side = side; this.world.view(side, { top }); }
  get opening() { return !this.rules && this.game.startFen.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w') ? openingName(this.game.uciList()) : null; }
  dispose() { this.dead = true; this.props?.dispose(); this.clock?.dispose(); brain.stop(); this.queue.length = 0; this.world.dir.clear(); this.world.stage.on({ grab: null, hover: null, click: null, dragStart: null, dragMove: null, drop: null, cancel: null, tick: null }); this.world.stage.canvas.style.cursor = ''; this.world.marks({}); this.listeners.clear(); }
}
export { Position, moveFrom, moveTo, moveToUci };
