// Kiểm thử máy chủ thật qua HTTP và WebSocket. Đặt TEST_DATABASE_URL để chạy trên PostgreSQL.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer as createNet } from 'node:net';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { createServer } from '../../server/index.js';
import { change } from '../../server/elo.js';
import { faraway, openStore, tidyUrl } from '../../server/db.js';
import { explain } from '../../server/trouble.js';

const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); }); let n = 0; const uniq = (p) => `${p}${process.pid.toString(36)}${(++n).toString(36)}x`;
async function boot(opt = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'chieubi-')); const app = await createServer({ url: process.env.TEST_DATABASE_URL, dir, ...opt }); await new Promise((ok) => { app.server.listen(0, '127.0.0.1', ok); }); const port = app.server.address().port; const base = `http://127.0.0.1:${port}`;
  return { app, base, port, stop: async () => { await app.close(); await rm(dir, { recursive: true, force: true }); } };
}
class Client {
  constructor(s) { this.s = s; this.jar = {}; this.log = []; this.waits = []; }
  get cookie() { return Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '); }
  async call(method, path, body, headers = {}) {
    const r = await fetch(this.s.base + path, { method, headers: { cookie: this.cookie, ...(body ? { 'content-type': 'application/json', origin: this.s.base } : {}), ...headers }, body: body && JSON.stringify(body) });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); const v = kv.slice(i + 1); if (v) this.jar[kv.slice(0, i)] = v; else delete this.jar[kv.slice(0, i)]; } return { status: r.status, ...(await r.json()) };
  }
  get(p) { return this.call('GET', p); } post(p, b = {}, h) { return this.call('POST', p, b, h); }
  async open(name) { if (!this.cookie) await this.get('/api/me'); this.ws = new WebSocket(`ws://127.0.0.1:${this.s.port}/ws`, { headers: { cookie: this.cookie, origin: this.s.base } }); this.ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'room') this.room = m; this.log.push(m); this.waits = this.waits.filter((w) => !w(m)); }); await new Promise((ok, no) => { this.ws.on('open', ok); this.ws.on('error', no); }); await this.next('hi'); if (name) this.send({ t: 'hello', name }); return this; }
  send(m) { this.ws.send(JSON.stringify(m)); }
  // Đợi tin nhắn đầu tiên khớp (kể cả tin đã nhận mà chưa ai lấy).
  next(t, f = () => true, ms = 3000) { const ok = (m) => m.t === t && f(m); const i = this.log.findIndex(ok); if (i >= 0) return Promise.resolve(this.log.splice(i, 1)[0]); return new Promise((yes, no) => { const timer = setTimeout(() => no(new Error(`không thấy tin "${t}", đã nhận: ${this.log.map((x) => x.t)}`)), ms); this.waits.push((m) => { if (!ok(m)) return false; clearTimeout(timer); this.log.splice(this.log.indexOf(m), 1); yes(m); return true; }); }); }
  async shut() { if (this.ws && this.ws.readyState <= 1) { const p = new Promise((ok) => { this.ws.on('close', ok); }); this.ws.close(); await p; } }
}
const signup = async (s, name = uniq('ky')) => { const c = new Client(s); const r = await c.post('/api/register', { username: name, password: 'con ngua chay 9', name: `Bạn ${name}` }); assert.equal(r.status, 200, r.error); c.name = name; c.recovery = r.recovery; return c; };
// Mở phòng, trả về [trắng, đen] theo màu thật.
async function table(s, a, b, o = {}) { a.send({ t: 'create', time: '5+0', color: 0, ...o }); const { code } = await a.next('room'); b.send({ t: 'join', code }); const [x] = await Promise.all([a.next('room', (m) => m.status === 'playing'), b.next('room', (m) => m.status === 'playing')]); return { code, w: x.me === 0 ? a : b, k: x.me === 0 ? b : a, room: s.app.hub.rooms.get(code) }; }
async function play(w, k, list, from = 0) { for (let i = 0; i < list.length; i++) { const c = (from + i) % 2 ? k : w; c.send({ t: 'move', uci: list[i], ply: from + i }); await Promise.all([w.next('move', (m) => m.ply === from + i), k.next('move', (m) => m.ply === from + i)]); } }
const MATE = ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'];

test('Elo theo quy định của FIDE', () => {
  const a = { rating: 1200, games: 0, peak: 1200 }; assert.deepEqual(change(a, a, 1), [20, -20]); assert.deepEqual(change(a, a, 0.5), [0, 0]);
  assert.deepEqual(change({ rating: 2000, games: 50, peak: 2000 }, { rating: 1200, games: 3, peak: 1200 }, 1), [2, -4]); assert.deepEqual(change({ rating: 2450, games: 200, peak: 2460 }, { rating: 2450, games: 200, peak: 2390 }, 0), [-5, 10]);
});

test('Tài khoản: đăng ký, đăng nhập, khôi phục, đổi mật khẩu, xóa', async (t) => {
  const s = await boot(); t.after(s.stop); const c = new Client(s); const name = uniq('minh');
  assert.equal((await c.get('/api/me')).user, null);
  for (const [b, st] of [[{ username: 'ab', password: 'dai du roi 1' }, 400], [{ username: 'có dấu', password: 'dai du roi 1' }, 400], [{ username: name, password: 'ngan' }, 400], [{ username: name, password: '12345678' }, 400], [{ username: name, password: name }, 400]]) assert.equal((await c.post('/api/register', b)).status, st);
  const r = await c.post('/api/register', { username: name.toUpperCase(), password: 'mat khau dai', name: '  Minh\u202e   Khôi <b>  ', avatar: ['neon', 5, 1] }); assert.equal(r.status, 200); assert.equal(r.user.username, name); assert.equal(r.user.name, 'Minh Khôi <b>'); assert.deepEqual(r.user.avatar, ['neon', 5, 1]); assert.equal(r.user.rating, 1200); assert.match(r.recovery, /^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
  assert.equal((await c.get('/api/me')).user.username, name); assert.equal((await new Client(s).post('/api/register', { username: name, password: 'mat khau khac' })).status, 409);
  const row = await s.app.db.userByName(name); assert.ok(!JSON.stringify(row).includes('mat khau dai')); assert.ok(!JSON.stringify(row).includes(r.recovery)); assert.match(row.pass, /^s1\$32768\$8\$3\$/);
  const d = new Client(s); assert.equal((await d.post('/api/login', { username: name, password: 'sai mat khau' })).status, 401); assert.equal((await d.post('/api/login', { username: 'khongco', password: 'x' })).status, 401); assert.equal((await d.post('/api/login', { username: ` ${name} `, password: 'mat khau dai' })).status, 200);
  assert.equal((await d.post('/api/password', { old: 'sai', password: 'mat khau moi' })).status, 401); assert.equal((await d.post('/api/password', { old: 'mat khau dai', password: 'mat khau moi' })).status, 200); assert.equal((await c.get('/api/me')).user, null, 'phiên ở máy khác phải bị đóng'); assert.equal((await d.get('/api/me')).user.username, name);
  const e = new Client(s); assert.equal((await e.post('/api/recover', { username: name, code: 'AAAA-BBBB-CCCC-DDDD', password: 'mat khau ba' })).status, 401); const q = await e.post('/api/recover', { username: name, code: r.recovery.toLowerCase().replaceAll('-', ' '), password: 'mat khau ba' }); assert.equal(q.status, 200); assert.notEqual(q.recovery, r.recovery); assert.equal((await d.get('/api/me')).user, null); assert.equal((await new Client(s).post('/api/recover', { username: name, code: r.recovery, password: 'mat khau bon' })).status, 401, 'mã cũ chỉ dùng một lần');
  const p = await e.post('/api/profile', { name: 'Tên Mới', avatar: ['khoi', 9, 1] }); assert.equal(p.user.name, 'Tên Mới'); assert.deepEqual(p.user.avatar, ['cotrang', 1, 0]); assert.equal((await e.post('/api/logout')).status, 200); assert.equal((await e.get('/api/me')).user, null);
  await e.post('/api/login', { username: name, password: 'mat khau ba' }); assert.equal((await e.post('/api/delete', { password: 'sai' })).status, 401); assert.equal((await e.post('/api/delete', { password: 'mat khau ba' })).status, 200); assert.equal(await s.app.db.userByName(name), undefined); assert.equal((await e.get('/api/me')).user, null);
});

test('Chặn nguồn lạ, thiếu cookie, dữ liệu hỏng và thử mật khẩu quá nhiều', async (t) => {
  const s = await boot({ limits: { name: 3 } }); t.after(s.stop); const c = await signup(s);
  assert.equal((await c.post('/api/logout', {}, { origin: 'https://keke.example' })).status, 403); assert.equal((await c.call('POST', '/api/logout', { a: 1 }, { 'content-type': 'text/plain' })).status, 403); assert.ok((await c.get('/api/me')).user);
  const big = await fetch(`${s.base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'a'.repeat(9000) }) }).then((r) => r.status, () => 413); assert.equal(big, 413); assert.equal((await fetch(`${s.base}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{hỏng' })).status, 400);
  const fail = (h) => new Promise((ok) => { const w = new WebSocket(`ws://127.0.0.1:${s.port}/ws`, { headers: h }); w.on('unexpected-response', (_, r) => ok(r.statusCode)); w.on('open', () => ok('mở')); w.on('error', () => {}); }); assert.equal(await fail({ cookie: c.cookie, origin: 'https://keke.example' }), 403); assert.equal(await fail({ cookie: c.cookie }), 403); assert.equal(await fail({ origin: s.base }), 401);
  const d = new Client(s); const st = []; for (let i = 0; i < 5; i++) st.push((await d.post('/api/login', { username: c.name, password: 'sai sai sai' })).status); assert.deepEqual(st, [401, 401, 401, 429, 429]);
  for (const p of ['/../package.json', '/%2e%2e/package.json', '/.env', '/js/../../server/db.js', '/api/khongco']) assert.equal((await fetch(s.base + p)).status, 404, p); assert.match(await (await fetch(`${s.base}/p/abc234`)).text(), /#\/phong\/ABC234/);
});

test('Hai khách đấu theo mã phòng, chiếu hết rồi đấu lại đổi màu', async (t) => {
  const s = await boot(); t.after(s.stop); const a = await new Client(s).open('An'); const b = await new Client(s).open('Bình'); t.after(() => Promise.all([a.shut(), b.shut()]));
  a.send({ t: 'create', time: '3+2', color: 0, rated: true }); const r0 = await a.next('room'); assert.equal(r0.status, 'waiting'); assert.match(r0.code, /^[A-Z2-9]{6}$/); assert.equal(r0.host, true);
  b.send({ t: 'join', code: `${r0.code.slice(0, 3).toLowerCase()} ${r0.code.slice(3)}` }); const ra = await a.next('room', (m) => m.status === 'playing'); const rb = await b.next('room', (m) => m.status === 'playing'); assert.equal(ra.me, 0); assert.equal(rb.me, 1); assert.equal(rb.rated, false, 'khách không tính điểm'); assert.deepEqual(rb.seats.map((x) => x.name), ['An', 'Bình']); assert.equal(rb.run, null);
  b.send({ t: 'move', uci: 'e7e5', ply: 0 }); assert.equal((await b.next('room')).moves.length, 0, 'đi sai lượt thì gửi lại thế cờ'); a.send({ t: 'move', uci: 'e2e5', ply: 0 }); await a.next('err'); await a.next('room');
  a.send({ t: 'move', uci: 'e2e4', ply: 0 }); const m = await b.next('move'); assert.equal(m.uci, 'e2e4'); assert.equal(m.run, 1); assert.deepEqual(m.ms, [180000, 180000]); await a.next('move'); a.send({ t: 'move', uci: 'e2e4', ply: 0 }); assert.deepEqual((await a.next('room')).moves, ['e2e4']);
  await wait(60); await play(a, b, MATE.slice(1), 1); const e = await b.next('end'); assert.deepEqual(e.ended, { result: '1-0', reason: 'checkmate', winner: 0 }); assert.equal(e.gid, null); assert.equal(e.run, null); assert.ok(e.ms[1] > 180000 && e.ms[1] < 188000);
  b.send({ t: 'chat', text: '  hay\u0000 lắm  ' }); assert.deepEqual((await a.next('chat')).line, { c: 1, name: 'Bình', text: 'hay lắm' }); a.send({ t: 'chat', emote: 3 }); assert.equal((await b.next('chat', (x) => x.line.c === 0)).line.emote, 3);
  b.send({ t: 'again' }); assert.deepEqual((await a.next('again')).list, [1]); a.send({ t: 'again' }); const r2 = await a.next('room', (x) => x.round === 2); assert.equal(r2.me, 1); assert.equal(r2.moves.length, 0); assert.deepEqual(r2.ms, [180000, 180000]);
});

test('Ván tính điểm giữa hai tài khoản được lưu và cập nhật Elo', async (t) => {
  const s = await boot(); t.after(s.stop); const a = await signup(s); const b = await signup(s); await a.open(); await b.open(); t.after(() => Promise.all([a.shut(), b.shut()]));
  const { w, k } = await table(s, a, b, { rated: true }); await play(w, k, MATE); const e = await w.next('end'); assert.deepEqual(e.elo, [{ now: 1220, diff: 20 }, { now: 1180, diff: -20 }]); assert.ok(e.gid); await wait(80);
  const p = await k.get(`/api/u/${w.name}`); assert.equal(p.user.rating, 1220); assert.equal(p.user.wins, 1); assert.equal(p.games[0].id, e.gid); assert.equal(p.games[0].me, 0); assert.equal(p.games[0].diff, 20); assert.deepEqual(p.games[0].moves, MATE); assert.equal(p.link, 'none'); const g = await k.get(`/api/games/${e.gid}`); assert.equal(g.game.me, 1); assert.equal(g.game.reason, 'checkmate');
  const top = await k.get('/api/top'); const i = top.list.findIndex((x) => x.username === w.name); const j = top.list.findIndex((x) => x.username === k.name); assert.ok(i >= 0 && j > i); assert.equal(top.me.username, k.name); assert.ok(!JSON.stringify(top).includes('pass'));
  w.send({ t: 'again' }); k.send({ t: 'again' }); const r = await w.next('room', (m) => m.round === 2); assert.equal(r.me, 1); assert.deepEqual(r.seats.map((x) => x.rating), [1180, 1220]); k.send({ t: 'resign' }); assert.equal((await w.next('end')).ended.reason, 'aborted', 'chưa đi nước nào thì hủy, không tính điểm'); await wait(50); assert.equal((await w.get('/api/me')).user.games, 1);
});

test('Mất kết nối rồi vào lại, bỏ đi quá lâu thì thua', async (t) => {
  const s = await boot({ hub: { grace: 500 } }); t.after(s.stop); const a = await new Client(s).open('An'); const b = await new Client(s).open('Bình'); const { w, k, code } = await table(s, a, b); await play(w, k, ['e2e4', 'e7e5', 'g1f3']); await k.shut(); const off = await w.next('peer'); assert.equal(off.online, false); assert.equal(off.away, 1);
  await k.open(); assert.equal(k.log.length, 0); k.send({ t: 'join', code }); const r = await k.next('room'); assert.equal(r.me, 1); assert.deepEqual(r.moves, ['e2e4', 'e7e5', 'g1f3']); assert.equal((await w.next('peer')).online, true); await play(w, k, ['b8c6'], 3); await wait(600); assert.equal(s.app.hub.rooms.get(code).status, 'playing'); await k.shut(); const e = await w.next('end'); assert.deepEqual(e.ended, { result: '1-0', reason: 'abandon', winner: 0 }); await w.shut(); await wait(30); assert.equal(s.app.hub.rooms.size, 0, 'phòng trống phải được dọn');
});

test('Đồng hồ: hết giờ, giữ giờ khi ăn quân, đối thủ không đủ quân thì hòa', async (t) => {
  const s = await boot({ hub: { cine: 400, slack: 20 } }); t.after(s.stop); const a = await new Client(s).open('An'); const b = await new Client(s).open('Bình'); t.after(() => Promise.all([a.shut(), b.shut()])); const x = await table(s, a, b); await play(x.w, x.k, ['e2e4', 'd7d5']); x.w.send({ t: 'move', uci: 'e4d5', ply: 2 }); const m = await x.k.next('move', (q) => q.ply === 2); assert.ok(m.delay > 300 && m.delay <= 400, `delay ${m.delay}`); assert.equal(m.ms[1], x.room.ms[1]);
  x.room.ms[1] = 150; x.room.arm(); const t0 = Date.now(); const e = await x.k.next('end'); assert.ok(Date.now() - t0 > 380, 'phần giữ giờ không bị trừ'); assert.deepEqual(e.ended, { result: '1-0', reason: 'timeout', winner: 0 }); assert.equal(e.ms[1], 0);
  x.w.send({ t: 'again' }); x.k.send({ t: 'again' }); await x.k.next('room', (q) => q.round === 2); x.w.log = []; await play(x.k, x.w, ['e2e4', 'e7e5']); x.room.game.reset('8/8/4k3/8/8/4K3/4R3/8 w - - 0 1'); x.room.ms = [60, 5000]; x.room.run = 0; x.room.since = Date.now(); x.room.arm(); assert.equal((await x.w.next('end')).ended.reason, 'timeoutDraw');
});

test('Xin hòa: từ chối, đồng ý, đòi hòa khi lặp thế ba lần', async (t) => {
  const s = await boot(); t.after(s.stop); const a = await new Client(s).open('An'); const b = await new Client(s).open('Bình'); t.after(() => Promise.all([a.shut(), b.shut()])); const { w, k } = await table(s, a, b); w.send({ t: 'draw' }); await w.next('err'); await play(w, k, ['g1f3', 'g8f6']); w.send({ t: 'draw' }); assert.equal((await k.next('offer')).by, 0); k.send({ t: 'draw', a: 'no' }); assert.equal((await w.next('offer', (m) => m.by === null)).no, 1); w.send({ t: 'draw' }); await w.next('err');
  k.send({ t: 'draw' }); assert.equal((await w.next('offer', (m) => m.by === 1)).by, 1); w.send({ t: 'move', uci: 'f3g1', ply: 2 }); assert.equal((await k.next('move', (m) => m.ply === 2)).offer, null, 'đi quân là từ chối'); await w.next('move', (m) => m.ply === 2); w.send({ t: 'draw', a: 'claim' }); await w.next('err'); await play(w, k, ['f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'], 3); w.send({ t: 'draw', a: 'claim' }); assert.deepEqual((await k.next('end')).ended, { result: '1/2-1/2', reason: 'threefold', winner: null });
  w.send({ t: 'again' }); k.send({ t: 'again' }); await w.next('room', (m) => m.round === 2); w.log = []; await play(k, w, ['e2e4', 'e7e5']); w.send({ t: 'draw' }); await k.next('offer', (m) => m.by === 1); k.send({ t: 'draw' }); assert.equal((await w.next('end')).ended.reason, 'agreement');
});

test('Phòng chờ, người xem, hai tab cùng một người, chủ phòng rời đi', async (t) => {
  const s = await boot(); t.after(s.stop); const [a, b, c] = await Promise.all(['An', 'Bình', 'Chi'].map((x) => new Client(s).open(x))); t.after(() => Promise.all([a, b, c].map((x) => x.shut())));
  a.send({ t: 'join', code: 'ZZZZZZ' }); await a.next('noroom'); a.send({ t: 'create', time: 'none', color: 1 }); const { code } = await a.next('room'); const a2 = new Client(s); a2.jar = a.jar; await a2.open(); a2.send({ t: 'join', code }); await a2.next('twin'); await a2.shut(); await a.shut();
  b.send({ t: 'join', code }); const wb = await b.next('room'); assert.equal(wb.status, 'waiting'); assert.equal(wb.seats[0].online, false); await a.open('An'); a.send({ t: 'join', code }); const ra = await a.next('room', (m) => m.status === 'playing'); assert.equal(ra.me, 1); assert.equal(ra.ms, undefined); await b.next('room', (m) => m.status === 'playing');
  c.send({ t: 'join', code }); const rc = await c.next('room'); assert.equal(rc.me, null); assert.equal(rc.watchers, 1); c.send({ t: 'move', uci: 'e2e4', ply: 0 }); c.send({ t: 'resign' }); c.send({ t: 'chat', text: 'xin chào' }); await play(b, a, ['e2e4']); await c.next('move'); assert.equal(s.app.hub.rooms.get(code).game.history.length, 1); a.send({ t: 'create', time: '5+0' }); assert.equal((await a.next('busy')).code, code);
  c.send({ t: 'create', time: '1+0', color: 'random' }); const r2 = await c.next('room', (m) => m.status === 'waiting'); c.send({ t: 'leave' }); await wait(40); assert.equal(s.app.hub.rooms.has(r2.code), false); a.log = []; a.send({ t: 'chat', text: 'x'.repeat(500) }); assert.equal((await a.next('chat')).line.text.length, 140); for (let i = 0; i < 8; i++) a.send({ t: 'chat', text: `tin ${i}` }); await a.next('err');
});

test('Tìm đối thủ nhanh ghép đúng thời gian và khoảng điểm', async (t) => {
  const s = await boot(); t.after(s.stop); const [a, b, c] = await Promise.all(['An', 'Bình', 'Chi'].map((x) => new Client(s).open(x))); const u = await signup(s); const v = await signup(s); await u.open(); await v.open(); for (const set of s.app.hub.people.values()) for (const c of set) if (c.who.username === v.name) c.who.rating = 1900; t.after(() => Promise.all([a, b, c, u, v].map((x) => x.shut())));
  a.send({ t: 'quick', time: '1+0' }); await a.next('quick'); b.send({ t: 'quick', time: '5+0' }); await b.next('quick'); await wait(50); assert.equal(s.app.hub.rooms.size, 0); c.send({ t: 'quick', time: '5+0' }); const r = await b.next('room'); assert.equal(r.status, 'playing'); assert.equal((await c.next('room')).code, r.code);
  a.send({ t: 'unquick' }); u.send({ t: 'quick', time: '10+0', rated: true }); v.send({ t: 'quick', time: '10+0', rated: true }); await v.next('quick'); await wait(60); assert.equal(s.app.hub.seeks.length, 2, 'chênh 700 điểm thì chưa ghép ngay'); s.app.hub.seeks[0].at -= 40000; assert.equal((await u.next('room')).rated, true);
});

test('Bạn bè: gửi lời mời, chấp nhận, mời vào phòng', async (t) => {
  const s = await boot(); t.after(s.stop); const a = await signup(s); const b = await signup(s); assert.equal((await new Client(s).get('/api/friends')).status, 401); assert.equal((await a.post('/api/friends', { username: 'khongtontai' })).status, 404); assert.equal((await a.post('/api/friends', { username: a.name })).status, 400);
  assert.equal((await a.post('/api/friends', { username: `@${b.name}` })).state, 'sent'); assert.equal((await b.get('/api/friends')).list[0].state, 'asked'); await a.open(); await b.open(); t.after(() => Promise.all([a.shut(), b.shut()])); a.send({ t: 'create', time: '5+0' }); const { code } = await a.next('room'); a.send({ t: 'invite', to: b.name }); await a.next('err'); assert.equal((await b.post('/api/friends', { username: a.name })).state, 'friend'); const f = (await a.get('/api/friends')).list[0]; assert.equal(f.state, 'friend'); assert.equal(f.online, true);
  a.send({ t: 'invite', to: b.name }); const inv = await b.next('invited'); assert.equal(inv.code, code); assert.equal((await a.next('sent')).name, `Bạn ${b.name}`.slice(0, 20)); assert.equal((await b.post('/api/friends', { username: a.name, action: 'remove' })).state, null); assert.equal((await a.get('/api/friends')).list.length, 0);
});
test('Lỗi khởi động được giải thích bằng lời dễ hiểu', () => {
  const err = (code, message = '', more) => Object.assign(new Error(message), { code, ...more }); const url = 'postgres://a:b@db.example.com/x'; const say = (e, o) => explain(e, { url, ...o }) ?? '';
  assert.match(explain(err('EADDRINUSE'), { port: 3000 }), /Cổng 3000 .*\n.*PORT=3001/); assert.match(explain(err('ERR_UNKNOWN_BUILTIN_MODULE')), /Node\.js 22\.13/); assert.match(explain(err('EACCES', 'mkdir'), { dir: '/x' }), /thư mục \/x/); assert.match(explain(err('EACCES', '', { syscall: 'listen' }), { port: 80 }), /cổng 80/);
  assert.match(say(err('28000', 'no pg_hba.conf entry for host "1.2.3.4", no encryption')), /thêm \?sslmode=require/); assert.match(say(err('SELF_SIGNED_CERT_IN_CHAIN'), { url: `${url}?sslmode=require` }), /thêm &uselibpqcompat=true/); assert.match(say(err('28P01')), /mật khẩu/); assert.match(say(err('3D000')), /chưa có/); assert.match(say(err('ENOTFOUND')), /địa chỉ và cổng/);
  assert.equal(explain(new TypeError('lỗi lạ')), null); assert.equal(say(new TypeError('lỗi lạ')), '');
  for (const h of ['db.example.com', '8.8.8.8']) assert.equal(faraway(h), true, h); for (const h of ['localhost', '127.0.0.1', '10.0.0.5', '172.17.0.1', '192.168.1.9', 'dpg-abc-a', 'db', 'pg.railway.internal', '/var/run/postgresql', undefined]) assert.equal(faraway(h), false, h);
});
test('Chạy từ dòng lệnh: báo cổng bận, chạy được qua liên kết tượng trưng', async (t) => {
  const s = await boot(); const dir = await mkdtemp(join(tmpdir(), 'chieubi-')); t.after(async () => { await s.stop(); await rm(dir, { recursive: true, force: true }); }); const root = fileURLToPath(new URL('../..', import.meta.url)); await symlink(root, join(dir, 'link'), 'junction');
  const run = (port) => { const env = { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: join(dir, 'data') }; delete env.DATABASE_URL; delete env.NODE_TEST_CONTEXT; const p = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(dir, 'link', 'server', 'index.js')], { env }); p.text = ''; for (const o of [p.stdout, p.stderr]) o.on('data', (d) => { p.text += d; }); p.end = new Promise((ok) => { p.on('close', ok); }); return p; };
  const busy = run(s.port); assert.equal(await busy.end, 1); assert.match(busy.text, /Cổng \d+ đang có chương trình khác dùng/);
  const free = await new Promise((ok) => { const x = createNet().listen(0, '127.0.0.1', () => { const { port } = x.address(); x.close(() => ok(port)); }); }); const p = run(free); for (let i = 0; i < 100 && !p.text.includes('đang chạy'); i++) await wait(50); assert.match(p.text, /đang chạy/); assert.equal((await fetch(`http://127.0.0.1:${free}/healthz`)).status, 200);
  p.kill('SIGTERM'); const code = await p.end; if (process.platform !== 'win32') { assert.equal(code, 0); assert.match(p.text, /Đang tắt/); }
});

test('DATABASE_URL: nhận các kiểu dán thường gặp, báo rõ khi sai dạng', async () => {
  const u = 'postgresql://a:b%27c@ep-x.neon.tech/db?sslmode=require&channel_binding=require';
  for (const s of [u, ` ${u}\n`, `'${u}'`, `"${u}"`, `psql '${u}'`, `psql ${u}`, `DATABASE_URL=${u}`, `export DATABASE_URL="${u}"`]) assert.equal(tidyUrl(s), u, s);
  for (const s of [undefined, '', '  ', "''", 'DATABASE_URL=']) assert.equal(tidyUrl(s), '');
  await assert.rejects(openStore({ url: 'khong', dir: '' }), (e) => /viết sai dạng[\s\S]*để trống/.test(explain(e, { url: 'khong' })));
});
