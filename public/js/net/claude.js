// Đấu online ngay trên trang artifact của Claude. Trang không có máy chủ riêng: mỗi người công bố trạng thái đầy đủ của mình
// (presence), người còn lại tự kiểm tra từng nước bằng luật cờ rồi mới áp dụng.
import { Emitter, RoomState, cleanCode, newCode, EMOTES } from './base.js';
import { Game } from '../chess/game.js';
import { profile } from '../app/store.js';
import { parseTime, THEMES, TIMES } from '../app/data.js';

const txt = (v, n) => (typeof v === 'string' ? [...v.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '')].slice(0, n).join('').trim() : '');
const face = (v) => (Array.isArray(v) && THEMES.includes(v[0]) && [1, 2, 3, 4, 5, 6].includes(v[1]) && (v[2] === 0 || v[2] === 1) ? [v[0], v[1], v[2]] : ['cotrang', 1, 0]);
const timeOk = (v) => (TIMES.some((t) => t.value === v) ? v : 'none');
// Nén danh sách nước đi: mỗi ô một ký tự, thêm một dấu nếu phong cấp. 500 nước chỉ tốn khoảng 1 KB.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; const UP = { q: '!', r: '*', b: '(', n: ')' }; const DOWN = Object.fromEntries(Object.entries(UP).map(([a, b]) => [b, a]));
const sq = (s) => A[(s.charCodeAt(1) - 49) * 8 + s.charCodeAt(0) - 97]; const un = (c) => { const i = A.indexOf(c); return 'abcdefgh'[i & 7] + ((i >> 3) + 1); };
export const pack = (list) => list.map((u) => sq(u) + sq(u.slice(2)) + (UP[u[4]] ?? '')).join('');
export const unpack = (s) => (typeof s === 'string' ? [...s.slice(0, 2400).matchAll(/([\w-])([\w-])([!*()]?)/g)].map((m) => un(m[1]) + un(m[2]) + (DOWN[m[3]] ?? '')) : []);
// Mã của tab này: giữ qua lần tải lại nhưng khác nhau giữa hai tab.
const memo = new Map(); const keep = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(`chieubi.${k}`)) ?? memo.get(k); } catch { return memo.get(k); } }, set: (k, v) => { memo.set(k, v); try { sessionStorage.setItem(`chieubi.${k}`, JSON.stringify(v)); } catch { /* bị chặn */ } } };

export class ClaudeNet extends Emitter {
  constructor(api) { super(); this.api = api; this.kind = 'room'; this.user = null; this.online = 1; this.people = []; this.room = null; this.playing = null; this.up = false; this.seen = new Set(); this.id = keep.get('tab') ?? newCode(12); keep.set('tab', this.id); }
  static async detect() { try { const api = await globalThis.claude.use('room'); return api ? new ClaudeNet(api) : null; } catch { return null; } }
  connect() {
    const dead = () => { if (this.dead) return; this.dead = true; this.up = false; this.emit('dead'); };
    this.api.onConnection((c) => { this.up = c; this.emit('up', c); }, dead); this.api.onPeers(({ peers }) => this.crowd(peers), dead); this.show();
  }
  get me() { return this.api.peers().find((p) => p.sameTab)?.peer; }
  // Trạng thái ở sảnh chung: tên, hình, đang rảnh hay bận, lời thách đấu gửi cho ai.
  show(ask = this.asking ?? null) { this.asking = ask; const r = this.room; return this.api.presence({ v: 1, n: profile.name || 'Khách', a: profile.avatar, st: r && !r.gone ? (r.status === 'playing' ? 'play' : 'wait') : 'free', ask }).catch(() => {}); }
  crowd(peers) {
    const here = peers.filter((p) => p.kind === 'viewer'); this.online = Math.max(1, here.length); this.people = here.filter((p) => !p.sameTab && p.presence?.v === 1).map((p) => ({ key: p.peer, name: txt(p.presence.n, 20) || 'Khách', avatar: face(p.presence.a), busy: p.presence.st === 'play', mine: p.isMe }));
    const me = this.me; for (const p of here) { const a = p.presence?.ask; if (p.sameTab || !a || a.to !== me) continue; const code = cleanCode(a.code); const id = `${p.peer}:${code}`; if (code.length !== 6 || this.seen.has(id)) continue; this.seen.add(id); if (this.room?.status === 'playing') continue; this.emit('invited', { code, time: timeOk(a.tm), from: { name: txt(p.presence.n, 20) || 'Khách', avatar: face(p.presence.a) } }); } this.emit('people');
  }
  async enter(code) { for (let i = 0; i < 40 && !this.up && !this.dead; i++) await new Promise((ok) => setTimeout(ok, 200)); if (!this.up) throw new Error(this.dead ? 'Trang này không nối được với người chơi khác.' : 'Chưa kết nối được. Hãy thử lại sau ít giây.'); return (this.table = new Table(this, code)); }
  link() { return null; }
  // Tab này từng ngồi trong phòng (tải lại trang giữa ván) thì vào thẳng, không hỏi lại.
  mine(code) { const s = keep.get(`room.${code}`); return Boolean(s && s.id === this.id && !s.ended); }
  async create({ time, color }) { this.drop(); const code = newCode(); const ch = await this.enter(code); const r = this.room = new PeerRoom(this, code, ch, { host: true, time: timeOk(time), want: color }); r.open(); this.show(null); return r; }
  async join(v) {
    const code = cleanCode(v); if (this.room?.code === code && !this.room.gone) return this.room; if (code.length !== 6) throw new Error('Mã phòng gồm 6 chữ và số.'); this.drop(); const ch = await this.enter(code); const r = this.room = new PeerRoom(this, code, ch, {}); r.open(); this.show(null);
    if (!r.host) { const ok = await r.found(6500); if (!ok) { r.leave(); throw Object.assign(new Error('Không thấy ai trong phòng này. Kiểm tra lại mã, và nhờ chủ phòng mở lại trang.'), { code: 'noroom' }); } } return r;
  }
  invite(key) { const r = this.room; if (r) { this.show({ to: key, code: r.code, tm: r.time }); this.emit('sent', { name: this.people.find((p) => p.key === key)?.name ?? '' }); } }
  drop() { const r = this.room; if (!r) return; this.room = null; this.playing = r.status === 'playing' && r.me !== null ? r.code : null; r.shut(); this.show(null); }
}

// Bàn đấu đi trên kênh chung của trang: mỗi người để trạng thái ván của mình trong khóa `r` kèm mã phòng, ai cùng mã thì đọc của nhau.
// Kênh còn có phòng riêng (`join`) nhưng không phải trang nào cũng được cấp, nên trò chơi không dựa vào đó.
class Table {
  constructor(net, code) { this.net = net; this.api = net.api; this.code = code; this.snap = []; this.memo = new Map(); this.offs = new Set(); }
  presence(state) { return this.net.table === this ? this.api.presence({ r: { ...state, c: this.code } }) : Promise.resolve(); }
  peers() {
    const src = this.api.peers(); if (src === this.src) return this.snap; this.src = src; const memo = new Map();
    for (const p of src) { const r = p.presence?.r; if (r?.c !== this.code) continue; const old = this.memo.get(p.peer); memo.set(p.peer, old?.presence === r ? old : { ...p, presence: r }); }
    this.memo = memo; const now = [...memo.values()]; if (now.length !== this.snap.length || now.some((p, i) => p !== this.snap[i])) this.snap = now; return this.snap;
  }
  onPeers(fn, dead) { let last = null; const off = this.api.onPeers(() => { const peers = this.peers(); if (peers !== last) fn({ peers: (last = peers) }); }, dead); this.offs.add(off); return () => { this.offs.delete(off); off(); }; }
  async leave() { for (const f of this.offs) f(); this.offs.clear(); if (this.net.table === this) { this.net.table = null; await this.api.presence({ r: null }); } }
}

const AWAY = 60; const CINE = 2600;
class PeerRoom extends RoomState {
  constructor(net, code, ch, { host = false, time = 'none', want = 'random' }) {
    super(code); Object.assign(this, { net, ch, host, time, want, id: net.id, hostId: host ? net.id : null, w: null, b: null, k: 0, joined: Date.now(), talk: [], n: 0, heard: {}, goneAt: {}, mine: { o: null, y: null, x: null, z: 0, e: null } });
    const s = keep.get(`room.${code}`); if (s && s.id === this.id) { Object.assign(this, { host: s.host, hostId: s.hostId, time: s.time, want: s.want, w: s.w, b: s.b, k: s.k, joined: s.joined, back: true }); if (s.k) { this.setup(); for (const u of s.moves) this.push(u); this.ms = s.ms; this.run = s.run; this.at = performance.now(); if (s.ended) this.finish(s.ended, true); this.mine = s.mine; } }
  }
  open() { this.listen(); this.timer = setInterval(() => this.tick(), 400); this.publish(); }
  listen() { for (const f of this.off ?? []) f(); this.off = [this.ch.onPeers(({ peers }) => this.hear((this.snap = peers)), () => this.lost())]; }
  // Lỗi tới được đây luôn là lỗi cuối (mất quyền, trang bị thu hồi). Rớt mạng thường thì kênh tự nối lại, không gọi hàm này.
  lost() { if (this.gone) return; this.gone = true; clearInterval(this.timer); if (this.net.room === this) this.net.room = null; this.emit('closed', 'Kết nối của phòng đã bị ngắt.'); }
  shut() { if (this.gone) return; this.gone = true; clearInterval(this.timer); for (const f of this.off ?? []) f(); this.ch.leave().catch(() => {}); }
  leave() { if (this.net.room === this) this.net.drop(); else this.shut(); }
  save() { keep.set(`room.${this.code}`, { id: this.id, host: this.host, hostId: this.hostId, time: this.time, want: this.want, w: this.w, b: this.b, k: this.k, joined: this.joined, moves: this.moves, ms: this.ms && [this.left(0), this.left(1)], run: this.run, ended: this.ended, mine: this.mine }); }
  publish() {
    this.save(); const g = this.k ? { k: this.k, w: this.w, b: this.b, m: pack(this.moves), c: this.ms && [Math.round(this.left(0)), Math.round(this.left(1))], ...this.mine } : null;
    const s = { v: 1, id: this.id, n: profile.name || 'Khách', a: profile.avatar, j: this.joined, h: this.host ? { tm: this.time, w: this.want } : null, g, t: this.talk };
    if (new Blob([JSON.stringify(s)]).size > 3700) s.t = []; // kênh chỉ nhận tối đa 4 KB: ván rất dài thì bỏ lời trò chuyện để giữ nước đi
    return this.ch.presence(s).catch(() => {});
  }
  found(ms) { return new Promise((ok) => { const t0 = Date.now(); const f = () => { if (this.hostId || this.gone) ok(Boolean(this.hostId)); else if (Date.now() - t0 > ms) ok(false); else setTimeout(f, 120); }; f(); }); }

  // ---- Nghe những người trong phòng ----
  hear(peers) {
    if (this.gone) return; const all = new Map(); for (const p of peers) { const q = p.presence; if (p.sameTab || q?.v !== 1 || typeof q.id !== 'string' || q.id === this.id) continue; const was = all.get(q.id); if (!was || p.updatedAt > was.updatedAt) all.set(q.id, { ...q, updatedAt: p.updatedAt }); } this.all = all;
    if (!this.host) { const h = [...all.values()].filter((q) => q.h).sort((a, b) => a.j - b.j)[0]; if (h && (!this.hostId || h.id === this.hostId)) { this.hostId = h.id; this.time = timeOk(h.h.tm); this.want = h.h.w === 0 || h.h.w === 1 ? h.h.w : 'random'; if (h.g && Number.isInteger(h.g.k) && h.g.k > this.k) this.adopt(h.g); } }
    else if (!this.k) { const g = [...all.values()].filter((q) => !q.h && Number.isFinite(q.j)).sort((a, b) => a.j - b.j)[0]; if (g) { const white = this.want === 'random' ? Math.random() < 0.5 : this.want === 0; this.start(1, white ? this.id : g.id, white ? g.id : this.id); return; } }
    this.places(); if (this.k) this.follow(); for (const q of all.values()) this.gossip(q); if (!this.k) this.emit('state');
  }
  // Ghế ngồi và tình trạng kết nối của hai bên.
  places() {
    const one = (id) => { if (!id) return null; if (id === this.id) return { name: profile.name || 'Bạn', avatar: profile.avatar, online: true, away: 0 }; const q = this.all?.get(id); const old = this.known?.[id]; if (q) { delete this.goneAt[id]; return (this.known ??= {})[id] = { name: txt(q.n, 20) || 'Khách', avatar: face(q.a), online: true, away: 0 }; } this.goneAt[id] ??= Date.now(); const lim = this.away; return { ...(old ?? { name: 'Đối thủ', avatar: ['cotrang', 1, 1] }), online: false, away: this.status === 'playing' ? Math.max(0, Math.ceil(lim - (Date.now() - this.goneAt[id]) / 1000)) : 0 }; };
    if (this.k) this.seats = [one(this.w), one(this.b)]; else { const g = [...(this.all?.values() ?? [])].filter((q) => !q.h)[0]; this.seats = this.host ? [one(this.id), g ? one(g.id) : null] : [one(this.hostId), one(this.id)]; this.me = this.host ? 0 : 1; }
    this.watchers = this.k ? [...(this.all?.keys() ?? [])].filter((id) => id !== this.w && id !== this.b).length : 0; const sig = JSON.stringify([this.seats, this.watchers]); if (sig !== this.sig) { this.sig = sig; this.emit('peer', null); }
  }
  get away() { return this.ms ? AWAY : AWAY * 3; }

  // ---- Bắt đầu và đi quân ----
  setup() { this.game = new Game(); this.moves = []; this.status = 'playing'; this.round = this.k; this.me = this.id === this.w ? 0 : this.id === this.b ? 1 : null; this.ended = null; this.offer = null; this.again = []; const t = parseTime(this.time); this.ms = t ? [t.base, t.base] : null; this.inc = t?.inc ?? 0; this.run = null; this.delay = 0; this.at = performance.now(); this.began = Date.now(); }
  start(k, w, b) { Object.assign(this, { k, w, b }); this.mine = { o: null, y: null, x: null, z: 0, e: null }; this.setup(); this.publish(); this.places(); this.net.playing = this.me === null ? null : this.code; this.net.show(null); this.emit('state'); }
  adopt(g) { if (typeof g.w !== 'string' || typeof g.b !== 'string') return; const fresh = !this.k; this.start(g.k, g.w, g.b); if (fresh) this.recover = true; }
  left(c) { return Math.max(0, this.ms[c] - (this.run === c ? Math.max(0, performance.now() - this.at - this.delay) : 0)); }
  push(uci) { const i = this.game.move(uci); if (!i) return null; this.moves.push(uci); return i; }
  // Ghi giờ sau một nước. own: giờ còn lại do chính người đi báo.
  tock(c, info, own) { if (!this.ms) return; const now = this.left(c); const inc = this.run === c ? this.inc : 0; const v = [this.left(0), this.left(1)]; v[c] = own === undefined ? now + inc : Math.max(0, Math.min(own, now + inc + 1500)); this.ms = v; this.run = this.game.ended ? null : c ^ 1; this.delay = info.captured ? CINE : 0; this.at = performance.now(); }
  move(uci, ply) { if (this.status !== 'playing' || this.me === null || ply !== this.moves.length || this.game.turn !== this.me) return; const c = this.me; const i = this.push(uci); if (!i) return; this.tock(c, i); if (this.offer === (c ^ 1)) this.offer = null; this.publish(); this.emit('move', { uci, ply, offer: this.offer }); if (this.game.ended) this.finish(this.game.ended); }
  follow() {
    for (const [id, c] of [[this.w, 0], [this.b, 1]]) {
      const q = this.all?.get(id); const g = q?.g; if (!g || g.k !== this.k || id === this.id) continue; const list = unpack(g.m);
      if (this.status === 'playing' && list.length > this.moves.length && this.moves.every((u, i) => u === list[i])) for (let i = this.moves.length; i < list.length; i++) { const who = i % 2; if (this.me !== null && who === this.me && !this.recover) break; const info = this.push(list[i]); if (!info) break; this.tock(who, info, Array.isArray(g.c) && who === c && i === list.length - 1 && Number.isFinite(g.c[c]) ? g.c[c] : undefined); this.offer = null; this.emit('move', { uci: list[i], ply: i, offer: null }); if (this.game.ended) { this.finish(this.game.ended); break; } }
      if (this.me !== null && c !== this.me) this.recover = false; if (this.me === null) { if (Array.isArray(g.e) && this.status === 'playing' && ['1-0', '0-1', '1/2-1/2', '*'].includes(g.e[0])) this.finish({ result: g.e[0], reason: txt(g.e[1], 20), winner: g.e[0] === '1-0' ? 0 : g.e[0] === '0-1' ? 1 : null }); continue; }
      this.deal(g, c);
    }
  }
  // Xin hòa, đầu hàng, hết giờ, đấu lại: chỉ nhận những điều người kia được quyền quyết định.
  deal(g, c) {
    if (this.status === 'playing') {
      if (Number.isInteger(g.o) && g.o !== this.heard.o && this.moves.length - g.o <= 1) { this.heard.o = g.o; this.offer = c; this.emit('offer', { by: c }); } if (this.offer === this.me && g.x !== null && g.x === this.mine.o) { this.offer = null; this.mine.o = null; this.emit('offer', { by: null, no: c }); this.publish(); }
      const e = g.e; if (Array.isArray(e) && (e[0] === '1-0' || e[0] === '0-1' ? /^(resign|timeout|abandon)$/ : e[0] === '*' ? /^aborted$/ : e[0] === '1/2-1/2' ? /^(agreement|threefold|fifty|insufficient|timeoutDraw)$/ : /^$/).test(e[1])) { const lose = e[0] === '1-0' ? 1 : e[0] === '0-1' ? 0 : null; const r = e[1]; const claim = this.game.drawClaim(); const ok = r === 'resign' ? lose === c : r === 'timeout' || r === 'timeoutDraw' ? Boolean(this.ms) && (lose === c || this.left(this.me) < 1500) : r === 'agreement' ? this.mine.o !== null && g.y === this.mine.o : r === 'abandon' || r === 'aborted' ? this.back || lose === c || this.moves.length < 2 : r === 'insufficient' ? true : r === claim; if (ok) this.finish({ result: String(e[0]), reason: r, winner: lose === null ? null : lose ^ 1 }); }
    } else if (this.status === 'ended') { const want = [0, 1].filter((x) => (x === this.me ? this.mine.z : x === c ? g.z : 0) === this.k + 1); if (want.join() !== this.again.join()) { const no = this.again.includes(this.me) && this.mine.z === 0; this.again = want; this.emit('again', { list: want, no: no ? c : undefined }); } if (this.host && want.length === 2) this.start(this.k + 1, this.b, this.w); }
  }
  finish(e, quiet) { if (this.status === 'ended') return; if (this.ms) this.ms = [this.left(0), this.left(1)]; this.run = null; this.status = 'ended'; this.ended = e; this.offer = null; if (!this.game.ended) this.game.finish(e.result, e.reason); this.net.playing = null; if (quiet) return; this.save(); this.emit('end', { ended: e }); }
  declare(fn) { if (this.status !== 'playing' || this.me === null) return; fn(this.game); const e = this.game.ended; if (!e) return; this.mine.e = [e.result, e.reason]; this.finish(e); this.publish(); }
  resign() { this.declare((g) => (this.moves.length < 2 ? g.finish('*', 'aborted') : g.resign(this.me))); }
  claimDraw() { this.declare((g) => { if (g.turn === this.me) g.claimDraw(); }); }
  offerDraw() { if (this.status !== 'playing' || this.offer === this.me) return; if (this.offer !== null) { this.answerDraw(true); return; } if (this.moves.length < 2) { this.emit('note', 'Hãy đi ít nhất một nước rồi xin hòa.'); return; } this.mine.o = this.moves.length; this.offer = this.me; this.publish(); this.emit('offer', { by: this.me }); }
  answerDraw(yes) { if (this.offer === null || this.offer === this.me) return; const o = this.heard.o; if (yes) { this.mine.y = o; this.declare((g) => g.agreeDraw()); } else { this.mine.x = o; this.offer = null; this.publish(); this.emit('offer', { by: null, no: this.me }); } }
  rematch() { if (this.status !== 'ended' || this.me === null) return; if (!this.rival?.online) { this.emit('note', 'Đối thủ đã rời phòng.'); return; } this.mine.z = this.k + 1; this.publish(); this.again = [...new Set([...this.again, this.me])]; this.emit('again', { list: this.again }); this.follow(); }
  refuse() { this.mine.z = 0; this.again = []; this.publish(); }

  // ---- Trò chuyện: giữ ba tin mới nhất trong trạng thái ----
  speak(v) { const now = Date.now(); if (now - (this.spoke ?? 0) < 700) return; this.spoke = now; this.talk = [...this.talk.slice(-2), [++this.n + this.joined % 1e6, v]]; const line = { c: this.me, name: profile.name || 'Bạn', ...(typeof v === 'number' ? { emote: v } : { text: v }) }; this.chat.push(line); this.publish(); this.emit('chat', line); }
  say(text) { const t = txt(text, 140); if (t) this.speak(t); }
  emote(i) { this.speak(i); }
  gossip(q) { const c = q.id === this.w ? 0 : q.id === this.b ? 1 : null; if (c === null || !Array.isArray(q.t)) return; const last = this.heard[q.id]; const list = q.t.filter((x) => Array.isArray(x) && Number.isFinite(x[0])); const top = Math.max(0, ...list.map((x) => x[0])); this.heard[q.id] = Math.max(last ?? 0, top); if (last === undefined && this.back) return; for (const [n, v] of list) { if (n <= (last ?? 0)) continue; const line = { c, name: txt(q.n, 20) || 'Khách', ...(Number.isInteger(v) && EMOTES[v] ? { emote: v } : { text: txt(v, 140) }) }; if (line.text === '') continue; this.chat.push(line); this.emit('chat', line); } }

  // onPeers chỉ báo khi tab đang hiện, nên mỗi nhịp tự đọc lại một lần để không bỏ sót nước của đối thủ lúc tab bị ẩn.
  tick() {
    if (this.gone) return; const seen = this.ch.peers(); if (seen !== this.snap) { this.hear((this.snap = seen)); if (this.gone) return; } if (!this.k) { if (!this.host && this.hostId && this.all && !this.all.has(this.hostId)) { this.goneAt.host ??= Date.now(); if (Date.now() - this.goneAt.host > 12000) { this.leave(); this.emit('closed', 'Chủ phòng đã rời đi.'); } } else delete this.goneAt.host; return; }
    this.places(); if (this.status !== 'playing' || this.me === null || !this.net.up) return; const op = this.me ^ 1; const oid = op ? this.b : this.w;
    if (this.ms && this.run === this.me && this.left(this.me) <= 0) { this.declare((g) => g.flag(this.me)); return; } if (document.hidden) return; if (this.ms && this.run === op && performance.now() - this.at - this.delay > this.ms[op] + 5000) { this.declare((g) => g.flag(op)); return; }
    if (this.goneAt[oid] && Date.now() - this.goneAt[oid] > this.away * 1000) this.declare((g) => (this.moves.length < 2 ? g.finish('*', 'aborted') : g.resign(op, 'abandon')));
  }
}
