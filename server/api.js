// Các lệnh qua HTTP: tài khoản, hồ sơ, xếp hạng, bạn bè, ván đã chơi.
import { Bad, Limit, avatar, checkPassword, cleanName, hashPassword, password, plainCode, recoveryCode, sha, token, username } from './auth.js';
import { START } from './elo.js';

const DAY = 864e5; const LIFE = 60 * DAY; const SID = 'cb_sid'; const GID = 'cb_gid';
export const cookies = (req) => Object.fromEntries(String(req.headers.cookie ?? '').split(';').map((c) => { const i = c.indexOf('='); return i < 0 ? ['', ''] : [c.slice(0, i).trim(), c.slice(i + 1).trim()]; }).filter(([k]) => k));

export function api({ db, hub, trustProxy, limits = {} }) {
  const lim = { auth: new Limit(limits.auth ?? 30, 15 * 60000), name: new Limit(limits.name ?? 12, 15 * 60000), signup: new Limit(limits.signup ?? 8, 60 * 60000), any: new Limit(limits.any ?? 300, 60000) };
  const ip = (req) => (trustProxy && (req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim())) || req.socket.remoteAddress || '?';
  const secure = (req) => Boolean(req.socket.encrypted) || (trustProxy && req.headers['x-forwarded-proto']?.split(',')[0] === 'https');
  const cookie = (req, name, value, age) => `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(age / 1000)}${secure(req) ? '; Secure' : ''}`;
  const pub = (u) => ({ username: u.username, name: u.name, avatar: u.avatar, rating: u.rating, peak: u.peak, games: u.games, wins: u.wins, draws: u.draws, losses: u.losses, since: u.created });
  const who = async (req) => { const sid = cookies(req)[SID]; return sid ? (await db.session(sha(sid), Date.now())) ?? null : null; };
  // Danh tính cho kết nối thời gian thực: tài khoản nếu đã đăng nhập, nếu không thì mã khách ngẫu nhiên trong cookie.
  const identity = async (req) => { const u = await who(req); if (u) return { id: u.id, kind: 'u', username: u.username, name: u.name, avatar: u.avatar, rating: u.rating, peak: u.peak, games: u.games }; const g = cookies(req)[GID]; if (!g || !/^[\w-]{20,64}$/.test(g)) return null; const id = `g_${sha(g)}`; return { id, kind: 'g', name: `Khách ${parseInt(sha(id).replace(/\D/g, '').slice(0, 4) || '1', 10)}`, avatar: ['cotrang', 1, 0] }; };
  const enter = async (req, res, u) => { const t = token(); const now = Date.now(); await db.addSession(sha(t), u.id, now, now + LIFE); await db.seen(u.id, now); res.setHeader('Set-Cookie', cookie(req, SID, t, LIFE)); };
  const need = async (req) => { const u = await who(req); if (!u) throw new Bad('Bạn cần đăng nhập để dùng mục này.', 401); return u; };
  const slow = (l, key, text) => { if (!l.hit(key)) throw new Bad(text ?? 'Bạn thử quá nhiều lần. Hãy đợi ít phút rồi thử lại.', 429); };

  const routes = {
    'GET /api/me': async ({ req, res }) => { const u = await who(req); if (!u && !cookies(req)[GID]) res.setHeader('Set-Cookie', cookie(req, GID, token(24), 365 * DAY)); return { app: 'chieu-bi', user: u && pub(u), online: hub.count }; },
    'POST /api/register': async ({ req, res, body }) => {
      const name = username(body.username); password(body.password, name); slow(lim.signup, ip(req), 'Mạng này vừa tạo nhiều tài khoản. Hãy thử lại sau một giờ.'); if (await db.userByName(name)) throw new Bad('Tên đăng nhập này đã có người dùng.', 409, { field: 'username' });
      const recovery = recoveryCode(); const u = { id: `u_${token(12)}`, username: name, name: cleanName(body.name) || name, avatar: avatar(body.avatar), pass: await hashPassword(body.password), recovery: sha(plainCode(recovery)), created: Date.now() }; if (!(await db.addUser(u))) throw new Bad('Tên đăng nhập này đã có người dùng.', 409, { field: 'username' });
      await enter(req, res, u); return { user: pub({ ...u, rating: START, peak: START, games: 0, wins: 0, draws: 0, losses: 0 }), recovery };
    },
    'POST /api/login': async ({ req, res, body }) => {
      const name = String(body.username ?? '').trim().toLowerCase().slice(0, 40); slow(lim.auth, ip(req)); slow(lim.name, `${name}|${ip(req)}`); const u = await db.userByName(name); const pw = typeof body.password === 'string' ? body.password.slice(0, 200) : ''; if (!(await checkPassword(pw, u?.pass))) throw new Bad('Tên đăng nhập hoặc mật khẩu không đúng.', 401);
      lim.name.clear(`${name}|${ip(req)}`); await enter(req, res, u); return { user: pub(u) };
    },
    'POST /api/logout': async ({ req, res }) => { const sid = cookies(req)[SID]; if (sid) await db.dropSession(sha(sid)); res.setHeader('Set-Cookie', cookie(req, SID, '', 0)); return {}; },
    'POST /api/recover': async ({ req, res, body }) => { const name = String(body.username ?? '').trim().toLowerCase().slice(0, 40); slow(lim.auth, ip(req)); slow(lim.name, `r|${name}|${ip(req)}`); password(body.password, name); const u = await db.userByName(name); if (!u || u.recovery !== sha(plainCode(body.code ?? ''))) throw new Bad('Tên đăng nhập hoặc mã khôi phục không đúng.', 401); const recovery = recoveryCode(); await db.setRecovery(u.id, await hashPassword(body.password), sha(plainCode(recovery))); await db.dropSessions(u.id); await enter(req, res, u); return { user: pub(u), recovery }; },
    'POST /api/profile': async ({ req, body }) => { const u = await need(req); const name = cleanName(body.name) || u.name; const av = avatar(body.avatar ?? u.avatar); await db.setProfile(u.id, name, av); return { user: pub({ ...u, name, avatar: av }) }; },
    'POST /api/password': async ({ req, body }) => { const u = await need(req); slow(lim.name, `p|${u.id}`); password(body.password, u.username); if (!(await checkPassword(String(body.old ?? '').slice(0, 200), u.pass))) throw new Bad('Mật khẩu hiện tại không đúng.', 401); await db.setPass(u.id, await hashPassword(body.password)); await db.dropSessions(u.id, sha(cookies(req)[SID])); return {}; },
    'POST /api/delete': async ({ req, res, body }) => { const u = await need(req); slow(lim.name, `d|${u.id}`); if (!(await checkPassword(String(body.password ?? '').slice(0, 200), u.pass))) throw new Bad('Mật khẩu không đúng.', 401); await db.dropUser(u.id); res.setHeader('Set-Cookie', cookie(req, SID, '', 0)); return {}; },
    'GET /api/top': async ({ req }) => { const u = await who(req); const list = (await db.top(50)).map(pub); return { list, me: u && u.games ? { ...pub(u), rank: await db.rank(u.rating) } : null }; },
    'GET /api/friends': async ({ req }) => { const u = await need(req); return { list: (await db.friends(u.id)).map((f) => ({ ...pub(f), state: f.state, online: f.state === 'friend' && hub.online(f.id), playing: f.state === 'friend' && Boolean(hub.playing(f.id)) })) }; },
    'POST /api/friends': async ({ req, body }) => {
      const u = await need(req); const name = String(body.username ?? '').trim().replace(/^@/, '').toLowerCase().slice(0, 40); const f = await db.userByName(name); if (!f) throw new Bad('Không có tài khoản nào tên này.', 404); if (f.id === u.id) throw new Bad('Đây là tài khoản của chính bạn.'); const l = await db.link(u.id, f.id);
      if (body.action === 'remove') { await db.dropLink(u.id, f.id); return { state: null }; } if (l?.state) return { state: 'friend' }; if (l && l.b === u.id) { await db.okLink(f.id, u.id); return { state: 'friend' }; } if (l) return { state: 'sent' }; if ((await db.linkCount(u.id)) >= 300) throw new Bad('Danh sách bạn bè đã đầy.'); await db.addLink(u.id, f.id, Date.now()); return { state: 'sent' };
    },
  };
  const player = async (req, name) => { const p = await db.userByName(decodeURIComponent(name).toLowerCase()); if (!p) throw new Bad('Không có tài khoản nào tên này.', 404); const me = await who(req); const l = me && me.id !== p.id ? await db.link(me.id, p.id) : null; const games = (await db.gamesOf(p.id, 40)).map((g) => brief(g, p.id)); return { user: { ...pub(p), rank: p.games ? await db.rank(p.rating) : null, online: hub.online(p.id) }, games, link: !me || me.id === p.id ? null : l ? (l.state ? 'friend' : l.a === me.id ? 'sent' : 'asked') : 'none' }; };
  const brief = (g, id) => ({ id: g.id, white: g.white, black: g.black, whiteAvatar: g.whiteAvatar, blackAvatar: g.blackAvatar, ratings: g.ratings, rated: g.rated, time: g.time, moves: g.moves, result: g.result, reason: g.reason, at: g.at, me: g.whiteId === id ? 0 : g.blackId === id ? 1 : null, diff: g.whiteId === id ? g.diffs[0] : g.blackId === id ? g.diffs[1] : null });

  const read = (req) => new Promise((ok, no) => { let n = 0; const parts = []; req.on('data', (d) => { n += d.length; if (n > 8192) { no(new Bad('Dữ liệu gửi lên quá lớn.', 413)); req.destroy(); } else parts.push(d); }); req.on('end', () => { try { const v = JSON.parse(Buffer.concat(parts).toString() || '{}'); ok(v && typeof v === 'object' && !Array.isArray(v) ? v : {}); } catch { no(new Bad('Dữ liệu gửi lên không đúng định dạng.')); } }); req.on('error', no); });
  const sameOrigin = (req) => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === (trustProxy && req.headers['x-forwarded-host']) || new URL(o).host === req.headers.host; } catch { return false; } };

  async function handle(req, res, path) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); let status = 200; let out;
    try {
      if (!lim.any.hit(ip(req))) throw new Bad('Quá nhiều yêu cầu. Hãy đợi một phút.', 429); let body = {}; const M = req.method === 'HEAD' ? 'GET' : req.method;
      if (M !== 'GET') { if (!sameOrigin(req) || !/^application\/json/.test(req.headers['content-type'] ?? '')) throw new Bad('Yêu cầu không hợp lệ.', 403); body = await read(req); }
      const f = routes[`${M} ${path}`]; const u = /^\/api\/u\/([^/]{1,60})$/.exec(path); const g = /^\/api\/games\/([\w-]{6,24})$/.exec(path);
      if (f) out = await f({ req, res, body }); else if (M === 'GET' && u) out = await player(req, u[1]); else if (M === 'GET' && g) { const x = await db.game(g[1]); if (!x) throw new Bad('Không tìm thấy ván cờ này.', 404); const me = await who(req); out = { game: brief(x, me?.id) }; } else throw new Bad('Không có mục này.', 404);
    } catch (e) { if (!(e instanceof Bad)) { if (!(e instanceof URIError)) console.error('Lỗi API', path, e); } status = e instanceof Bad ? e.status : e instanceof URIError ? 400 : 500; out = { error: e instanceof Bad ? e.message : 'Máy chủ gặp lỗi. Hãy thử lại sau.', ...e.extra }; }
    if (res.headersSent || res.destroyed) return; const s = JSON.stringify(out); res.writeHead(status, { 'Content-Length': Buffer.byteLength(s) }); res.end(req.method === 'HEAD' ? undefined : s);
  }
  return { handle, identity, sameOrigin, stop: () => Object.values(lim).forEach((l) => l.stop()) };
}
