// Kết nối tới máy chủ Chiếu Bí: tài khoản qua HTTP, phòng đấu qua WebSocket, tự nối lại khi rớt mạng.
import { Emitter, RoomState, cleanCode } from './base.js';
import { profile } from '../app/store.js';

const url = (p) => new URL(p, document.baseURI).href;
export class ServerNet extends Emitter {
  constructor(first) { super(); this.kind = 'server'; this.user = first.user; this.online = first.online; this.room = null; this.up = false; this.playing = null; this.tries = 0; this.quickOn = null; this.pend = null; addEventListener('online', () => this.retry(true)); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.retry(true); }); }
  static async detect() { const c = new AbortController(); const t = setTimeout(() => c.abort(), 6000); try { const r = await fetch(url('api/me'), { signal: c.signal, credentials: 'same-origin' }); if (!r.ok || !/json/.test(r.headers.get('content-type') ?? '')) return null; const d = await r.json(); return d.app === 'chieu-bi' ? new ServerNet(d) : null; } catch { return null; } finally { clearTimeout(t); } }

  // ---- Tài khoản ----
  async api(method, path, body) {
    let r; try { r = await fetch(url(`api/${path}`), { method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) }); } catch { throw new Error('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
    let d = {}; try { d = await r.json(); } catch { /* không phải JSON */ } if (!r.ok) { if (r.status === 401 && this.user && !/password|delete/.test(path)) this.setUser(null); throw Object.assign(new Error(d.error ?? 'Máy chủ không phản hồi đúng. Hãy thử lại.'), { status: r.status, field: d.field }); } return d;
  }
  setUser(u) { const was = this.user?.username; this.user = u; this.emit('user', u); if (was === u?.username) return; const r = this.room; if (r && !r.gone) { this.drop(); r.emit('closed', 'Bạn vừa đổi tài khoản nên phòng cũ đã đóng.'); } this.playing = null; this.reopen(); }
  async register(o) { const d = await this.api('POST', 'register', o); this.setUser(d.user); return d; }
  async login(o) { const d = await this.api('POST', 'login', o); this.setUser(d.user); return d; }
  async recover(o) { const d = await this.api('POST', 'recover', o); this.setUser(d.user); return d; }
  async logout() { await this.api('POST', 'logout', {}); this.setUser(null); }
  async saveProfile(o) { const d = await this.api('POST', 'profile', o); this.user = d.user; this.emit('user', d.user); return d; }
  async refresh() { const d = await this.api('GET', 'me'); this.online = d.online; this.user = d.user; this.emit('user', d.user); return d.user; }
  async remove(password) { await this.api('POST', 'delete', { password }); this.setUser(null); }
  password(o) { return this.api('POST', 'password', o); }
  top() { return this.api('GET', 'top'); }
  player(name) { return this.api('GET', `u/${encodeURIComponent(name)}`); }
  async game(id) { return (await this.api('GET', `games/${encodeURIComponent(id)}`)).game; }
  async friends() { return (await this.api('GET', 'friends')).list; }
  friend(username, action = 'add') { return this.api('POST', 'friends', { username, action }); }

  // ---- Ống nối ----
  connect() {
    this.live = true; if (this.ws && this.ws.readyState <= 1) return; clearTimeout(this.timer); const u = new URL(url('ws')); u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'; let ws; try { ws = new WebSocket(u); } catch { this.later(); return; } this.ws = ws;
    ws.onopen = () => { this.tries = 0; this.up = true; this.heard = Date.now(); this.hello(); if (this.room && !this.room.gone) this.send({ t: 'join', code: this.room.code }); else if (this.quickOn) this.send({ t: 'quick', ...this.quickOn }); this.emit('up', true); clearInterval(this.beat); this.beat = setInterval(() => { if (Date.now() - this.heard > 45000) { ws.close(); return; } this.send({ t: 'ping', at: Date.now() }); }, 15000); };
    ws.onmessage = (e) => { this.heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } this.take(m); };
    ws.onclose = () => { if (this.ws !== ws) return; clearInterval(this.beat); const was = this.up; this.up = false; if (was) this.emit('up', false); if (this.wait) { const [, no] = this.wait; this.wait = null; no(new Error('Mất kết nối tới máy chủ.')); } this.later(); };
  }
  later() { clearTimeout(this.timer); this.timer = setTimeout(() => this.connect(), Math.min(15000, 600 * 1.8 ** this.tries++) * (0.8 + Math.random() * 0.4)); }
  retry(now) { if (!this.live) return; if (!this.ws || this.ws.readyState > 1) { if (now) { this.tries = 0; this.connect(); } } else if (this.up) this.send({ t: 'ping', at: Date.now() }); }
  reopen() { const w = this.ws; this.ws = null; this.hi = false; clearInterval(this.beat); w?.close(); this.up = false; this.tries = 0; this.connect(); }
  hello() { this.send({ t: 'hello', name: profile.name, avatar: profile.avatar }); }
  send(m) { if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(m)); return true; } return false; }
  // Chờ có kết nối rồi gửi, trả về phòng khi máy chủ mở xong.
  async ask(m) { if (!this.up) { this.retry(true); await new Promise((ok, no) => { const off = this.on((t, v) => { if (t === 'up' && v) { off(); clearTimeout(k); ok(); } }); const k = setTimeout(() => { off(); no(new Error('Chưa kết nối được máy chủ. Hãy thử lại sau ít giây.')); }, 8000); }); } return new Promise((ok, no) => { const k = setTimeout(() => { if (this.wait?.[1] === no) this.wait = null; no(new Error('Máy chủ trả lời quá lâu. Hãy thử lại.')); }, 8000); this.wait = [(r) => { clearTimeout(k); ok(r); }, (e) => { clearTimeout(k); no(e); }]; this.send(m); }); }

  // ---- Phòng đấu ----
  link(code) { return url(`p/${code}`); }
  create({ time, color, rated }) { this.drop(); this.quickOn = null; return this.ask({ t: 'create', time, color, rated }); }
  join(code) { const c = cleanCode(code); if (this.room?.code === c && !this.room.gone) return Promise.resolve(this.room); this.drop(); this.quickOn = null; return this.ask({ t: 'join', code: c }); }
  quick(o) { this.drop(); this.quickOn = o; this.send({ t: 'quick', ...o }); }
  unquick() { this.quickOn = null; this.send({ t: 'unquick' }); }
  invite(to) { this.send({ t: 'invite', to }); }
  drop() { if (!this.room) return; if (!this.room.gone) this.send({ t: 'leave' }); this.room.gone = true; this.room = null; }

  take(m) {
    const r = this.room; const mine = r && !r.gone;
    switch (m.t) {
      case 'hi': this.online = m.online; this.playing = m.playing; this.hi = true; this.emit('hi', m); break;
      case 'pong': this.online = m.online; this.emit('online', m.online); break;
      case 'room': {
        let room = mine && r.code === m.code ? r : null; const fresh = !room; if (fresh) { room = this.room = new RemoteRoom(this, m.code); } const { t: _t, code: _c, ...rest } = m; Object.assign(room, { ms: null, run: null, delay: 0, ...rest, at: performance.now() }); this.playing = room.status === 'playing' && room.me !== null ? room.code : null;
        if (this.wait) { const [ok] = this.wait; this.wait = null; ok(room); } else if (fresh) { const q = this.quickOn; this.quickOn = null; this.emit(q ? 'matched' : 'room', room); } room.emit('state'); break;
      }
      case 'noroom': case 'busy': { const e = Object.assign(new Error(m.text), { code: m.t, room: m.code }); if (this.wait) { const [, no] = this.wait; this.wait = null; no(e); } else if (m.t === 'noroom' && mine) { r.gone = true; r.emit('closed', 'Phòng đấu không còn trên máy chủ.'); } else this.emit('err', e); break; }
      case 'invited': this.emit('invited', m); break;
      case 'sent': this.emit('sent', m); break;
      case 'quick': this.online = m.online; break;
      case 'err': if (mine) r.emit('note', m.text); else this.emit('err', new Error(m.text)); break;
      default: if (mine) r.take(m);
    }
  }
}

class RemoteRoom extends RoomState {
  constructor(net, code) { super(code); this.net = net; this.link = net.link(code); }
  clock(m) { if (m.ms) { this.ms = m.ms; this.run = m.run; this.delay = m.delay; this.at = performance.now(); } }
  take(m) {
    switch (m.t) {
      case 'move': if (m.ply !== this.moves.length) { this.net.send({ t: 'sync' }); return; } this.moves.push(m.uci); this.offer = m.offer; this.clock(m); this.emit('move', m); break;
      case 'offer': this.offer = m.by; this.emit('offer', m); break;
      case 'end': this.status = 'ended'; this.ended = m.ended; this.elo = m.elo; this.gid = m.gid; this.offer = null; this.again = []; this.clock(m); this.net.playing = null; this.emit('end', m); break;
      case 'peer': { const { color, t: _t, again, ...p } = m; this.seats[color] = { ...this.seats[color], ...p }; if (again) this.again = again; this.emit('peer', color); break; }
      case 'again': this.again = m.list; this.emit('again', m); break;
      case 'chat': this.chat.push(m.line); this.emit('chat', m.line); break;
      case 'watchers': this.watchers = m.n; this.emit('peer', null); break;
      case 'twin': this.emit('twin'); break;
      case 'closed': this.gone = true; if (this.net.room === this) this.net.room = null; this.emit('closed', m.text); break;
      default:
    }
  }
  move(uci, ply) { if (!this.net.send({ t: 'move', uci, ply })) this.emit('note', 'Đang mất kết nối. Nước đi sẽ được kiểm tra lại khi nối được.'); }
  resign() { this.net.send({ t: 'resign' }); } offerDraw() { this.net.send({ t: 'draw' }); } claimDraw() { this.net.send({ t: 'draw', a: 'claim' }); } answerDraw(yes) { this.net.send(yes ? { t: 'draw' } : { t: 'draw', a: 'no' }); }
  rematch() { this.net.send({ t: 'again' }); } refuse() { this.net.send({ t: 'again', no: true }); } say(text) { this.net.send({ t: 'chat', text }); } emote(i) { this.net.send({ t: 'chat', emote: i }); }
  leave() { if (this.net.room === this) this.net.drop(); }
}
