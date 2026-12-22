// Phòng đấu trực tuyến. Máy chủ giữ luật cờ, đồng hồ và kết quả; trình duyệt chỉ gửi ý định.
import { Game } from '../public/js/chess/game.js';
import { Limit, avatar, cleanName, code, sha, token } from './auth.js';
import { change } from './elo.js';

export const TIMES = ['1+0', '3+2', '5+0', '10+0', '15+10', '30+0', 'none'];
const EMOTES = 12; const now = () => Date.now();
const clock = (time) => { const m = /^(\d+)\+(\d+)$/.exec(time); return m ? [m[1] * 60000, m[2] * 1000] : null; };

class Room {
  constructor(hub, { time, rated, want, host }) {
    Object.assign(this, { hub, time, rated, want, host, code: null, status: 'waiting', round: 0, watchers: new Set(), chat: [], born: now(), touched: now() });
    this.seats = [host, null]; this.fresh();
  }
  fresh() { this.game = new Game(); const c = clock(this.time); this.ms = c ? [c[0], c[0]] : null; this.inc = c?.[1] ?? 0; this.run = null; this.since = 0; this.offer = null; this.offerAt = [-99, -99]; this.elo = null; this.gid = null; this.again = new Set(); this.started = 0; }
  color(id) { const i = this.seats.findIndex((p) => p?.id === id); return i < 0 ? null : i; }
  left(c) { return Math.max(0, this.ms[c] - (this.run === c ? Math.max(0, now() - this.since) : 0)); }
  conns() { return [...this.seats.flatMap((p) => (p ? [...p.conns] : [])), ...this.watchers]; }
  send(msg, except) { const s = JSON.stringify(msg); for (const c of this.conns()) if (c !== except) c.raw(s); }
  clockState() { return this.ms ? { ms: [this.left(0), this.left(1)], run: this.run, delay: this.run === null ? 0 : Math.max(0, this.since - now()) } : {}; }
  peer(p) { return p && { name: p.name, avatar: p.avatar, rating: p.rating, username: p.username, online: p.conns.size > 0, away: p.conns.size || this.status !== 'playing' ? 0 : Math.max(0, Math.ceil((p.gone + this.grace - now()) / 1000)) }; }
  get grace() { return this.ms ? this.hub.opt.grace : this.hub.opt.slowGrace; }
  state(conn) {
    const me = this.color(conn.who.id); const e = this.game.ended;
    return { t: 'room', code: this.code, round: this.round, time: this.time, rated: this.rated, status: this.status, want: this.want, host: this.host.id === conn.who.id, me: this.status === 'waiting' ? (this.host.id === conn.who.id ? 0 : me === null ? null : 1) : me, seats: this.seats.map((p) => this.peer(p)), moves: this.game.uciList(), ...this.clockState(), offer: this.offer, ended: e, elo: this.elo, gid: this.gid, again: [...this.again], watchers: this.watchers.size, chat: this.chat };
  }
  sync() { for (const c of this.conns()) c.send(this.state(c)); }

  // ---- Vào và rời phòng ----
  attach(conn) {
    this.touched = now(); const { who } = conn; if (conn.room && conn.room !== this) conn.room.detach(conn); conn.room = this; let c = this.color(who.id);
    if (c === null && this.status === 'waiting' && !this.seats[1]) { this.seats[1] = { ...who, conns: new Set() }; c = 1; }
    if (c === null) { this.watchers.add(conn); conn.send(this.state(conn)); this.send({ t: 'watchers', n: this.watchers.size }); return; }
    const p = this.seats[c]; const back = p.conns.size === 0; const twin = p.conns.size > 0 && !p.conns.has(conn); p.conns.add(conn); p.gone = 0;
    if (this.status === 'waiting' && this.seats[1] && this.seats.every((x) => x.conns.size)) { this.begin(true); return; }
    conn.send(this.state(conn)); if (twin && this.status === 'waiting') conn.send({ t: 'twin' }); if (back) this.send({ t: 'peer', color: c, ...this.peer(p) }, conn); this.arm();
  }
  detach(conn, leaving) {
    if (conn.room === this) conn.room = null; if (this.watchers.delete(conn)) { this.send({ t: 'watchers', n: this.watchers.size }); return; }
    const c = this.color(conn.who.id); if (c === null) return; const p = this.seats[c]; p.conns.delete(conn); if (p.conns.size) return; p.gone = now();
    if (this.status === 'waiting') { if (leaving) { if (p.id === this.host.id) { this.close('Chủ phòng đã đóng phòng này.'); return; } this.seats[1] = null; } this.sync(); } else { if (this.status === 'ended') this.again.delete(c); this.send({ t: 'peer', color: c, ...this.peer(p), again: [...this.again] }); }
    if (this.status === 'ended' && !this.conns().length) { this.close(''); return; } this.arm();
  }
  close(text) { this.send({ t: 'closed', text }); for (const c of this.conns()) c.room = null; this.gone = true; clearTimeout(this.timer); this.hub.rooms.delete(this.code); }

  // ---- Diễn biến ván ----
  begin(pick) {
    if (pick) { const w = this.want === 'random' ? Math.round(Math.random()) : this.want; if (this.seats[w]?.id !== this.host.id) this.seats.reverse(); } if (this.round) this.fresh(); this.round++; this.status = 'playing'; this.started = this.touched = now();
    if (this.rated && !this.seats.every((p) => p.kind === 'u')) this.rated = false; this.sync(); this.arm();
  }
  move(conn, uci, ply) {
    const c = this.color(conn.who.id); const g = this.game; if (this.status !== 'playing' || c === null) return; if (typeof uci !== 'string' || g.turn !== c || ply !== g.history.length) { conn.send(this.state(conn)); return; }
    this.touched = now(); const spent = this.run === c ? Math.max(0, now() - this.since - Math.min(500, conn.rtt)) : 0; if (this.ms && this.run === c && spent >= this.ms[c]) { this.check(); return; }
    const info = g.move(uci); if (!info) { conn.send({ t: 'err', text: 'Nước đi không hợp lệ.' }); conn.send(this.state(conn)); return; }
    if (this.ms) { this.ms[c] = Math.min(this.ms[c], this.ms[c] - spent) + (this.run === c ? this.inc : 0); this.run = g.ended ? null : c ^ 1; this.since = now() + (info.captured ? this.hub.opt.cine : 0); }
    if (this.offer === (c ^ 1)) this.offer = null; this.send({ t: 'move', uci, ply, offer: this.offer, ...this.clockState() }); if (g.ended) this.end(); else this.arm();
  }
  draw(conn, act) {
    const c = this.color(conn.who.id); const g = this.game; if (this.status !== 'playing' || c === null) return;
    if (act === 'claim') { if (g.turn === c && g.claimDraw()) this.end(); else conn.send({ t: 'err', text: 'Chưa đủ điều kiện để đòi hòa.' }); return; }
    if (act === 'no') { if (this.offer === (c ^ 1)) { this.offer = null; this.send({ t: 'offer', by: null, no: c }); } return; }
    if (this.offer === (c ^ 1)) { g.agreeDraw(); this.end(); return; } if (this.offer === c) return;
    if (g.history.length < 2) { conn.send({ t: 'err', text: 'Hãy đi ít nhất một nước rồi xin hòa.' }); return; } if (g.history.length - this.offerAt[c] < 10) { conn.send({ t: 'err', text: 'Bạn vừa xin hòa, hãy chờ thêm vài nước.' }); return; }
    this.offer = c; this.offerAt[c] = g.history.length; this.send({ t: 'offer', by: c });
  }
  resign(conn) { const c = this.color(conn.who.id); if (this.status !== 'playing' || c === null) return; if (this.game.history.length < 2) this.game.finish('*', 'aborted'); else this.game.resign(c); this.end(); }
  end() {
    this.status = 'ended'; clearTimeout(this.timer); if (this.ms && this.run !== null) { this.ms = [this.left(0), this.left(1)]; this.run = null; } this.offer = null; this.touched = now(); const g = this.game; const e = g.ended; const real = e.reason !== 'aborted'; let p = this.seats;
    if (real) {
      const score = e.winner === null ? 0.5 : e.winner === 0 ? 1 : 0; let diff = [undefined, undefined]; if (this.rated) { diff = change(p[0], p[1], score); this.elo = p.map((x, i) => ({ now: x.rating + diff[i], diff: diff[i] })); }
      this.gid = token(9); const row = { id: this.gid, rated: this.rated, time: this.time, moves: g.uciList(), result: e.result, reason: e.reason, at: now() };
      p = p.map((x, i) => ({ id: x.kind === 'u' ? x.id : null, name: x.name, avatar: x.avatar, rating: x.rating, diff: diff[i], score: i ? 1 - score : score }));
      if (p[0].id || p[1].id) this.hub.db.addGame(row, p).catch((err) => console.error('Không lưu được ván cờ:', err.message)); else this.gid = null;
      if (this.rated) this.seats.forEach((x, i) => this.hub.rate(x.id, diff[i], i ? 1 - score : score));
    }
    this.send({ t: 'end', ended: e, elo: this.elo, gid: this.gid, ...this.clockState() }); this.arm();
  }
  rematch(conn, no) { const c = this.color(conn.who.id); if (this.status !== 'ended' || c === null) return; if (no) { this.again.clear(); this.send({ t: 'again', list: [], no: c }); return; } if (!this.seats[c ^ 1].conns.size) { conn.send({ t: 'err', text: 'Đối thủ đã rời phòng.' }); return; } this.again.add(c); if (this.again.size === 2) { this.seats.reverse(); this.begin(false); } else this.send({ t: 'again', list: [...this.again] }); }
  talk(conn, m) {
    const c = this.color(conn.who.id); if (c === null || !conn.chat.hit('c')) { if (c !== null) conn.send({ t: 'err', text: 'Bạn nhắn hơi nhanh, chờ một chút nhé.' }); return; }
    const line = { c, name: conn.who.name }; if (Number.isInteger(m.emote) && m.emote >= 0 && m.emote < EMOTES) line.emote = m.emote; else { line.text = cleanName(m.text, 140); if (!line.text) return; } this.chat.push(line); if (this.chat.length > 30) this.chat.shift(); this.send({ t: 'chat', line });
  }

  // ---- Hẹn giờ: hết giờ, bỏ đi quá lâu, không đi nước đầu, phòng bỏ trống ----
  arm() {
    clearTimeout(this.timer); if (this.gone) return; const at = [this.touched + (this.status === 'waiting' ? this.hub.opt.idle : this.status === 'ended' ? this.hub.opt.idle / 3 : 864e5)];
    if (this.status === 'playing') { if (this.ms && this.run !== null) at.push(this.since + this.ms[this.run] + this.hub.opt.slack); if (this.game.history.length === 0) at.push(this.started + this.hub.opt.first); for (const p of this.seats) if (p.gone) at.push(p.gone + this.grace); }
    this.timer = setTimeout(() => this.check(), Math.max(20, Math.min(...at) - now() + 5)); this.timer.unref?.();
  }
  check() {
    if (this.gone) return; const t = now(); const g = this.game;
    if (this.status === 'playing') {
      if (this.ms && this.run !== null && t - this.since >= this.ms[this.run]) { const c = this.run; this.ms[c] = 0; this.run = null; g.flag(c); this.end(); return; }
      const off = this.seats.map((p, i) => [p, i]).filter(([p]) => p.gone && t - p.gone >= this.grace).sort((a, b) => a[0].gone - b[0].gone)[0]; if (off) { if (g.history.length < 2) g.finish('*', 'aborted'); else g.resign(off[1], 'abandon'); this.end(); return; }
      if (g.history.length === 0 && t - this.started >= this.hub.opt.first) { g.finish('*', 'aborted'); this.end(); return; } if (t - this.touched >= 864e5) { this.close('Phòng đã đóng vì quá lâu không có nước đi.'); return; }
    } else { const limit = this.status === 'waiting' ? this.hub.opt.idle : this.hub.opt.idle / 3; if (t - this.touched >= limit || (this.status === 'ended' && !this.conns().length)) { this.close('Phòng đã đóng vì để trống quá lâu.'); return; } }
    this.arm();
  }
}

class Conn {
  constructor(hub, ws, who) { this.hub = hub; this.ws = ws; this.who = who; this.room = null; this.rtt = 0; this.alive = true; this.chat = new Limit(5, 8000); this.rate = new Limit(60, 10000); }
  raw(s) { if (this.ws.readyState === 1 && this.ws.bufferedAmount < 1e6) this.ws.send(s); }
  send(m) { this.raw(JSON.stringify(m)); }
}

export class Hub {
  constructor(db, opt = {}) {
    this.db = db; this.opt = { grace: 60000, slowGrace: 300000, first: 90000, idle: 45 * 60000, cine: 2600, slack: 350, beat: 20000, ...opt }; this.rooms = new Map(); this.people = new Map(); this.seeks = [];
    this.pulse = setInterval(() => this.beat(), this.opt.beat); this.pulse.unref(); this.pair = setInterval(() => this.match(), 1500); this.pair.unref();
  }
  stop() { clearInterval(this.pulse); clearInterval(this.pair); for (const r of this.rooms.values()) clearTimeout(r.timer); for (const set of this.people.values()) for (const c of set) c.ws.close(1001, 'Máy chủ khởi động lại'); }
  online(id) { return this.people.has(id); }
  get count() { return this.people.size; }
  beat() { for (const set of this.people.values()) for (const c of set) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; c.pingAt = now(); try { c.ws.ping(); } catch { /* đã đóng */ } } }

  // who: { id, kind: 'u' | 'g', name, avatar, username?, rating?, games?, peak? }
  open(ws, who) {
    const conn = new Conn(this, ws, who); let set = this.people.get(who.id); if (!set) this.people.set(who.id, (set = new Set())); if (set.size >= 8) { ws.close(1008, 'Quá nhiều tab'); return; } set.add(conn);
    ws.on('pong', () => { conn.alive = true; conn.rtt = now() - conn.pingAt; }); ws.on('error', () => {});
    ws.on('message', (data, binary) => { conn.alive = true; if (binary || !conn.rate.hit('m')) { if (!binary) conn.send({ t: 'err', text: 'Bạn thao tác quá nhanh.' }); return; } let m; try { m = JSON.parse(data); } catch { return; } if (!m || typeof m !== 'object' || typeof m.t !== 'string') return; try { this.handle(conn, m); } catch (e) { console.error('Lỗi khi xử lý', m.t, e); conn.send({ t: 'err', text: 'Máy chủ gặp lỗi khi xử lý thao tác này.' }); } });
    ws.on('close', () => { conn.chat.stop(); conn.rate.stop(); this.unseek(conn); conn.room?.detach(conn); set.delete(conn); if (!set.size && this.people.get(who.id) === set) this.people.delete(who.id); });
    conn.pingAt = now(); ws.ping(); conn.send({ t: 'hi', id: sha(who.id).slice(0, 10), name: who.name, online: this.count, playing: this.playing(who.id)?.code ?? null });
  }
  playing(id) { for (const r of this.rooms.values()) if (r.status === 'playing' && r.color(id) !== null) return r; return null; }
  // Cập nhật điểm trong bộ nhớ cho người đang kết nối, để ván sau dùng số mới.
  rate(id, diff, score) { const touch = (w) => { w.rating += diff; w.peak = Math.max(w.peak, w.rating); w.games++; if (score === 1) w.wins = (w.wins ?? 0) + 1; }; const done = new Set(); for (const c of this.people.get(id) ?? []) if (!done.has(c.who)) { done.add(c.who); touch(c.who); } for (const r of this.rooms.values()) for (const p of r.seats) if (p?.id === id && !done.has(p)) { done.add(p); touch(p); } }

  handle(conn, m) {
    const room = conn.room;
    switch (m.t) {
      case 'hello': if (conn.who.kind === 'g') { conn.who.name = cleanName(m.name) || conn.who.name; conn.who.avatar = avatar(m.avatar); } break;
      case 'ping': conn.send({ t: 'pong', at: m.at, online: this.count }); break;
      case 'create': this.create(conn, m); break;
      case 'join': { const key = String(m.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''); const r = this.rooms.get(key); if (!r) { conn.send({ t: 'noroom', code: key.slice(0, 12), text: 'Không có phòng nào mang mã này. Phòng có thể đã đóng.' }); return; } this.unseek(conn); r.attach(conn); break; }
      case 'leave': this.unseek(conn); room?.detach(conn, true); break;
      case 'quick': this.seek(conn, m); break;
      case 'unquick': this.unseek(conn); break;
      case 'move': room?.move(conn, m.uci, m.ply); break;
      case 'draw': room?.draw(conn, m.a); break;
      case 'resign': room?.resign(conn); break;
      case 'again': room?.rematch(conn, m.no === true); break;
      case 'chat': room?.talk(conn, m); break;
      case 'sync': if (room) conn.send(room.state(conn)); break;
      case 'invite': this.invite(conn, m); break;
      default:
    }
  }
  make(host, o) { const r = new Room(this, { ...o, host }); let c; do c = code(6); while (this.rooms.has(c)); r.code = c; this.rooms.set(c, r); return r; }
  busy(conn) { const r = this.playing(conn.who.id); if (r) conn.send({ t: 'busy', code: r.code, text: 'Bạn đang có ván chưa xong.' }); return Boolean(r); }
  create(conn, m) {
    if (this.busy(conn)) return; this.unseek(conn); if (this.rooms.size > 5000) { conn.send({ t: 'err', text: 'Máy chủ đang quá đông, hãy thử lại sau ít phút.' }); return; }
    for (const r of [...this.rooms.values()]) if (r.status === 'waiting' && r.host.id === conn.who.id) r.close('Bạn đã mở phòng khác.');
    const r = this.make({ ...conn.who, conns: new Set() }, { time: TIMES.includes(m.time) ? m.time : '5+0', rated: Boolean(m.rated) && conn.who.kind === 'u', want: m.color === 0 || m.color === 1 ? m.color : 'random' }); r.attach(conn); r.arm();
  }
  // ---- Tìm đối thủ nhanh ----
  seek(conn, m) { if (this.busy(conn)) return; this.unseek(conn); if (conn.room) conn.room.detach(conn, true); this.seeks.push({ conn, at: now(), time: TIMES.includes(m.time) ? m.time : '5+0', rated: Boolean(m.rated) && conn.who.kind === 'u' }); conn.send({ t: 'quick', on: true, online: this.count }); this.match(); }
  unseek(conn) { const i = this.seeks.findIndex((s) => s.conn === conn); if (i >= 0) this.seeks.splice(i, 1); }
  match() {
    for (let i = 0; i < this.seeks.length; i++) for (let j = i + 1; j < this.seeks.length; j++) {
      const [a, b] = [this.seeks[i], this.seeks[j]]; if (a.time !== b.time || a.rated !== b.rated || a.conn.who.id === b.conn.who.id) continue; const wait = (now() - a.at) / 1000; if (a.rated && Math.abs(a.conn.who.rating - b.conn.who.rating) > 150 + wait * 20) continue;
      this.seeks.splice(j, 1); this.seeks.splice(i, 1); const r = this.make({ ...a.conn.who, conns: new Set() }, { time: a.time, rated: a.rated, want: 'random' }); r.quick = true; r.seats[0].conns.add(a.conn); a.conn.room = r; r.attach(b.conn); this.match(); return;
    }
  }
  async invite(conn, m) { const r = conn.room; if (!r || r.status !== 'waiting' || conn.who.kind !== 'u' || typeof m.to !== 'string') return; const u = await this.db.userByName(m.to.toLowerCase()); const l = u && await this.db.link(conn.who.id, u.id); if (!l?.state) { conn.send({ t: 'err', text: 'Chỉ mời được người đã kết bạn.' }); return; } const set = this.people.get(u.id); if (!set) { conn.send({ t: 'err', text: `${u.name} đang không trực tuyến.` }); return; } for (const c of set) c.send({ t: 'invited', code: r.code, time: r.time, from: { name: conn.who.name, avatar: conn.who.avatar, rating: conn.who.rating } }); conn.send({ t: 'sent', name: u.name }); }
}
