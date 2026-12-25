// Thế giới 3D dùng chung cho cả trò chơi: sân khấu, đạo diễn, đổi bối cảnh, màn chào tự diễn.
import { Stage } from '../scene/stage.js';
import { ARENAS } from '../scene/arenas/index.js';
import { PieceSet, squarePos } from '../scene/pieces.js';
import { Director } from '../fx/director.js';
import { Game } from '../chess/game.js';
import { audio } from '../audio/index.js';
import { FAMOUS } from './data.js';
import { settings } from './store.js';

const PI = Math.PI;
// Phép diễn trọn trong act, không có biến cố đi kèm trên bàn.
const DONE = ['raft', 'read', 'strike', 'swap'];
export const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const reducedMotion = () => settings.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
export const layout = (game) => game.pieces().map((p) => ({ sq: p.square, type: p.type, color: p.color }));

export class World {
  constructor(canvas, { quality = settings.quality, still = false } = {}) {
    this.canvas = canvas; this.stage = new Stage(canvas, { quality, preserve: still }); this.dir = new Director(this.stage, { sfx: (n, o) => { if (!this.mute) audio.play(n, o); } });
    if (still) this.stage.noCompile = true;
    this.dir.onCinema = (on, f) => { this.onCinema?.(on, f); audio.duck(on && !this.mute); }; this.calm(); this.portrait = innerWidth < innerHeight;
  }
  calm() { const r = reducedMotion(); this.stage.rig.reduced = r; this.dir.fx.gentle = r; this.dir.mode = this.demo ? (r ? 'off' : 'full') : r && settings.finisher === 'full' ? 'short' : settings.finisher; }
  // Tải trước mã bối cảnh và mô hình quân, để lúc đổi chỉ mất một nhịp tối màn hình.
  preload({ arena, set }) { const c = this.stage.quality; return Promise.all([ARENAS[arena].load(), PieceSet.load(set, { low: c.low, high: c.high })]); }
  async theme(arena, set, { instant = false } = {}) {
    const token = (this.ttoken = {}); const { stage } = this;
    if (stage.theme?.arena === arena && stage.theme?.set === set) return true;
    await this.preload({ arena, set }); if (this.ttoken !== token) return false;
    const smooth = !instant && stage.theme && !reducedMotion();
    if (smooth) await stage.fade(1, 0.22); if (this.ttoken !== token) return false;
    if (this.dir.active) { this.dir.skip(); await this.idle(); }
    this.dir.clear(); await stage.setTheme({ arena, set }); if (this.ttoken !== token) return false;
    audio.setTheme(arena, set); this.onTheme?.(arena, set);
    if (stage.fading) stage.fade(0, 0.45);
    clearTimeout(this.prep); this.prep = setTimeout(() => this.dir.prepare(), 600); return true;
  }
  async idle() { for (let i = 0; i < 200 && this.dir.active; i++) await wait(16); }

  // Góc nhìn mặc định của mỗi bên. top: nhìn thẳng từ trên xuống.
  view(color = 0, { top = false, instant = false, zoom } = {}) { this.portrait = innerWidth < innerHeight; this.stage.rig.view({ az: color ? PI : 0, pol: top ? 0.12 : this.portrait ? 0.56 : 0.86, zoom: zoom ?? 1, instant }); this.stage.setSide(color); }
  insets(i, instant) { this.stage.setInsets({ left: 0, right: 0, top: 0, bottom: 0, ...i }, instant); }
  set(game) { this.dir.clear(); this.stage.setPosition(layout(game)); }
  marks(m) { this.stage.marks(m); }

  // Diễn một nước đi trên bàn.
  async play(info, { mode, quick } = {}) {
    const { stage, dir } = this; const p = stage.pieceAt(info.from); if (!p) return false;
    if (mode) dir.mode = mode; else this.calm();
    if (info.act) { await this.act(info, quick); if (DONE.includes(info.act)) return true; } // phép khác diễn xong thì tới phần biến cố bên dưới
    else if (info.castle) { const row = info.to & 0x70; const rook = stage.pieceAt(row | (info.castle === 'K' ? 7 : 0)); if (quick || !rook) { await Promise.all([dir.move({ piece: p, to: info.to, quick }), rook && dir.move({ piece: rook, to: row | (info.castle === 'K' ? 5 : 3), quick })]); } else await dir.castle({ king: p, rook, kingTo: info.to, rookTo: row | (info.castle === 'K' ? 5 : 3) }); } else if (info.captured) { const v = stage.pieceAt(info.captureSquare); if (v) await dir.capture({ attacker: p, victim: v, to: info.to, mode: quick ? 'off' : dir.mode }); else await dir.move({ piece: p, to: info.to, quick }); } else await dir.move({ piece: p, to: info.to, quick, leap: info.power && info.type >= 4, fly: info.events?.some((e) => e.t === 'cloud') });
    if (info.promotion) { const q = stage.pieceAt(info.to); if (q && q.type === 1) { if (quick) { stage.removePiece(q); stage.addPiece(info.promotion, info.color, info.to); } else await dir.promote({ pawn: q, type: info.promotion }); } }
    // Quân xuất hiện thêm theo luật của chế độ.
    const list = info.events ?? []; const blown = list.filter((e) => e.t === 'blow'); if (list.some((e) => e.t === 'gust')) await this.gust(blown, quick);
    const burnt = list.filter((e) => e.t === 'burn'); if (burnt.length) await Promise.all(burnt.map((e) => this.vanish(e, quick)));
    for (const e of list) if (e.t === 'blow' || e.t === 'burn') continue; else if (e.gone) await this.vanish(e, quick); else if (e.piece) await dir.summon({ type: e.piece, color: e.side, sq: e.sq, quick }); else if (e.shift) { const k = stage.pieceAt(e.from); if (k) await dir.move({ piece: k, to: e.to, quick }); }
    return true;
  }
  // Quân rời bàn vì biến cố: cháy, chìm, bị tay áo hút lên, hoặc đổi phe.
  async vanish(e, quick) {
    const { stage, dir } = this; const p = stage.pieceAt(e.sq); if (!p) return; if (quick) { stage.removePiece(p); return; } const { fx } = dir; const [x, z] = squarePos(e.sq); const P = [x, 0, z]; p.busy = true;
    const [snd, a, b, y] = { burn: ['fire', '#ff7a1c', '#ffe08a', -0.5], sink: ['water', '#4fc3e8', '#ffffff', -1.6], suck: ['whoosh', '#e9d9ff', '#ffffff', 3.2] }[e.t] ?? ['shimmer', '#ffcf4a', '#ffffff', 0.4]; dir.sfx(snd); fx.ring(P, { r: 1.2, a, b });
    if (e.t !== 'sink') fx.pillar(P, { r: 0.42, h: 3.4, dur: 0.9, a, b, power: 1.2 });
    await stage.tl.run(e.t === 'suck' ? 0.8 : 0.6, (k) => { p.rig.position.y = y * k * k; p.rig.scale.setScalar(e.t === 'sink' ? 1 : Math.max(0.01, 1 - k * k)); p.rig.rotation.y = e.t === 'suck' ? k * 9 : 0; }); stage.removePiece(p);
  }
  // Gió ngược: bụi cát quét từ phía Đen sang, các quân lùi cùng lúc.
  async gust(list, quick) {
    const { stage, dir } = this; const go = list.map((e) => [stage.pieceAt(e.from), e.to]).filter((x) => x[0]);
    if (!quick) { dir.sfx('gust'); for (let f = 0; f < 8; f++) dir.fx.emit({ n: 14, at: [f - 3.5, 0.5, -4.2], ball: 0.45, dir: [0, 0.02, 1], cone: 0.12, speed: [5, 8], drag: 0.4, life: [0.7, 1.3], delay: [0, 0.35], size: [0.1, 0.26], end: 2.2, color: ['#e8c98a', '#c99b55', '#fff0c8'], shape: 'puff', alpha: 0.5, add: false }); await wait(320); }
    for (const [p] of go) p.busy = true; const from = go.map(([p]) => p.group.position.z);
    if (!quick) await stage.tl.run(0.45, (k) => go.forEach(([p], i) => { p.group.position.z = from[i] + k; p.rig.rotation.x = Math.sin(k * Math.PI) * 0.22; }));
    for (const [p, to] of go) { p.busy = false; p.rig.rotation.x = 0; p.place(to); }
  }
  // Phép thay nước đi: raft đặt một ô bè, read chỉ soi sáng một quân, chant niệm chú, strike đánh nhầm thầy thật, swap làm quân ở ô đi biến mất rồi Vua bay sang ô đến.
  async act(info, quick) {
    if (info.act === 'rest') { if (!quick) await wait(260); return; } if (info.act === 'trade') { await this.trade(info, quick); return; }
    const { stage, dir } = this; const { fx } = dir; const at = squarePos(info.act === 'swap' ? info.from : info.to); const P = [at[0], 0, at[1]];
    if (!quick) { dir.sfx({ read: 'shimmer', strike: 'gong' }[info.act] ?? 'chant'); if (info.act === 'strike') { const p = stage.pieceAt(info.from); if (p) p.drag = null; stage.rig.shake?.(0.4); } fx.pillar(P, { r: 0.42, h: 3.6, dur: 1, a: info.act === 'read' || info.act === 'strike' ? '#ff5a4a' : '#ffcf4a', b: '#ffffff', power: 1.2 }); fx.ring(P, { r: 1.2, a: '#ffcf4a', b: '#ffffff' }); }
    if (info.act !== 'swap') { if (!quick) await wait(450); return; }
    const p = stage.pieceAt(info.from); if (p) { p.busy = true; if (!quick) await stage.tl.run(0.5, (k) => { p.rig.scale.setScalar(Math.max(0.01, 1 - k)); p.rig.position.y = k * 1.4; }); stage.removePiece(p); }
    const k = stage.pieceAt(info.kingFrom); if (k) await dir.move({ piece: k, to: info.to, quick, fly: true });
  }
  // Hai quân Trắng đổi chỗ cho nhau.
  async trade(info, quick) {
    const { stage, dir } = this; const a = stage.pieceAt(info.from); const b = stage.pieceAt(info.to); if (!a || !b) return; a.drag = b.drag = null; const [x, z] = squarePos(info.from); const [u, v] = squarePos(info.to);
    if (!quick) { dir.sfx('shimmer'); for (const P of [[x, 0, z], [u, 0, v]]) dir.fx.ring(P, { r: 1.2, a: '#ffcf4a', b: '#ffffff' }); a.busy = b.busy = true; await stage.tl.run(0.55, (k) => { const e = k * k * (3 - 2 * k); const h = Math.sin(k * Math.PI); a.group.position.set(x + (u - x) * e, h * 0.9, z + (v - z) * e); b.group.position.set(u + (x - u) * e, h * 0.35, v + (z - v) * e); }); a.busy = b.busy = false; }
    a.place(info.to); b.place(info.from); if (!quick) dir.sfx('place');
  }
  // Sửa lại bàn nếu hình ảnh lệch với thế cờ thật.
  sync(game) { const want = game.pieces(); const s = this.stage; const same = want.length === s.pieces.length && want.every((w) => { const p = s.pieceAt(w.square); return p && p.type === w.type && p.color === w.color; }); if (!same) s.setPosition(layout(game)); return same; }

  // ---- Màn chào: tự diễn lại các ván kinh điển ----
  async attract() {
    if (this.demo) return; const token = (this.demo = {}); this.mute = true; this.calm(); const { stage } = this; const on = () => this.demo === token; let k = Math.floor(Math.random() * 3);
    const still = reducedMotion(); stage.rig.drift = still ? 0 : 0.05; this.stage.locked = false;
    this.view(0); stage.rig.view({ az: 0.62, pol: this.portrait ? 0.92 : 1.02, zoom: this.portrait ? 0.86 : 0.97 });
    while (on()) {
      const f = FAMOUS[k++ % FAMOUS.length]; const g = new Game(); const list = f.san.split(' '); const start = f.id === 'the-ky' ? 18 : f.id === 'kasparov' ? 24 : 5; for (let i = 0; i < start; i++) g.move(list[i]);
      this.set(g); this.marks({}); if (still) return; await wait(1500);
      for (let i = start; i < list.length && on(); i++) { const info = g.move(list[i]); await this.play(info, { mode: 'full' }); if (!on()) return; this.marks({ [info.from]: { last: 1 }, [info.to]: { last: 1 } }); if (info.mate) { this.marks({ [info.to]: { last: 1 } }); await this.mate(g); } else await wait(info.captured ? 850 : 520); }
      if (on()) await wait(1800); if (on()) { await stage.fade(1, 0.4); this.set(g.reset()); stage.fade(0, 0.5); }
    }
  }
  stopAttract() { if (!this.demo) return; this.demo = null; this.mute = false; this.stage.rig.drift = 0; this.dir.clear(); this.calm(); if (this.stage.fading) this.stage.fade(0, 0.3); }
  async mate(game) { const loser = game.pos.side; const king = this.stage.pieces.find((p) => p.type === 6 && p.color === loser && !p.gone); const last = game.history.at(-1); if (king) await this.dir.mate({ king, by: this.stage.pieceAt(last.to), title: 'CHIẾU BÍ!' }); }
}
