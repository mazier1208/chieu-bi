// Kho dữ liệu. Mặc định dùng SQLite có sẵn trong Node; đặt DATABASE_URL để dùng PostgreSQL.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL, avatar TEXT NOT NULL, pass TEXT NOT NULL, recovery TEXT NOT NULL, created BIGINT NOT NULL, seen BIGINT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 1200, peak INTEGER NOT NULL DEFAULT 1200, games INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, draws INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created BIGINT NOT NULL, expires BIGINT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, white TEXT, black TEXT, white_name TEXT NOT NULL, black_name TEXT NOT NULL, white_avatar TEXT, black_avatar TEXT, white_rating INTEGER, black_rating INTEGER, white_diff INTEGER, black_diff INTEGER,
    rated INTEGER NOT NULL, time TEXT NOT NULL, moves TEXT NOT NULL, result TEXT NOT NULL, reason TEXT NOT NULL, ended BIGINT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS friends (a TEXT NOT NULL, b TEXT NOT NULL, state INTEGER NOT NULL, created BIGINT NOT NULL, PRIMARY KEY (a, b))`,
  'CREATE INDEX IF NOT EXISTS i_users_rating ON users (rating DESC)', 'CREATE INDEX IF NOT EXISTS i_sessions_user ON sessions (user_id)', 'CREATE INDEX IF NOT EXISTS i_games_white ON games (white, ended DESC)', 'CREATE INDEX IF NOT EXISTS i_games_black ON games (black, ended DESC)', 'CREATE INDEX IF NOT EXISTS i_friends_b ON friends (b)',
];

// Hai bộ nối cùng một giao diện: all(sql, tham số) và tx([[sql, tham số], …]) chạy trọn trong một giao dịch.
async function sqlite(dir) {
  const { DatabaseSync } = await import('node:sqlite'); mkdirSync(dir, { recursive: true }); const db = new DatabaseSync(join(dir, 'chieubi.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 4000; PRAGMA synchronous = NORMAL;');
  const cache = new Map(); const all = (sql, args = []) => { let s = cache.get(sql); if (!s) cache.set(sql, (s = db.prepare(sql.replace(/\$(\d+)/g, '?$1')))); return s.all(...args); };
  return { kind: 'sqlite', all: async (sql, args) => all(sql, args), tx: async (jobs) => { db.exec('BEGIN IMMEDIATE'); try { const out = jobs.map(([s, a]) => all(s, a)); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; } }, close: async () => db.close() };
}
// Địa chỉ nằm ngoài máy này và mạng nội bộ. Tên không có dấu chấm là tên trong mạng của Docker hoặc Render.
export const faraway = (host = '') => host.includes('.') && !/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\/)|\.(internal|local|localhost)$/.test(host);
// Nhận cả khi dán nguyên lệnh của Neon (psql 'postgresql://…'), dòng DATABASE_URL=… hoặc chuỗi còn dấu nháy.
export const tidyUrl = (s = '') => { let t = s.trim().replace(/^(?:export\s+)?DATABASE_URL\s*=\s*/i, '').replace(/^psql\s+/i, '').trim(); const q = /^(['"])([\s\S]*)\1$/.exec(t); if (q) t = q[2].trim(); return t; };
async function postgres(url) {
  if (!/^(postgres(ql)?:\/\/|socket:|\/)/i.test(url)) throw Object.assign(new Error('DATABASE_URL viết sai dạng'), { code: 'ERR_INVALID_URL' });
  let pg; try { pg = (await import('pg')).default; } catch { throw new Error('Đã đặt DATABASE_URL nhưng chưa có gói pg. Chạy: npm install pg'); }
  // sslmode=require trong pg hiện nghĩa là kiểm tra cả chứng chỉ. Ghi rõ ra để giữ mức chặt này ở các bản pg sau và khỏi hiện cảnh báo dài.
  if (!/[?&]uselibpqcompat=true/.test(url)) url = url.replace(/([?&]sslmode=)(?:prefer|require|verify-ca)(?=&|$)/, '$1verify-full');
  pg.types.setTypeParser(20, Number); const pool = new pg.Pool({ connectionString: url, max: 8, connectionTimeoutMillis: 15000 }); pool.on('error', (e) => console.error('PostgreSQL:', e.message));
  const first = await pool.connect(); const plain = !first.connection?.stream?.encrypted; first.release(); if (plain && faraway(first.host)) console.warn(`Cảnh báo: dữ liệu gửi tới PostgreSQL (${first.host}) chưa được mã hóa. Hãy thêm ${url.includes('?') ? '&' : '?'}sslmode=require vào cuối DATABASE_URL.`);
  return { kind: 'postgres', all: async (sql, args) => (await pool.query(sql, args)).rows, tx: async (jobs) => { const c = await pool.connect(); try { await c.query('BEGIN'); const out = []; for (const [s, a] of jobs) out.push((await c.query(s, a)).rows); await c.query('COMMIT'); return out; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } }, close: () => pool.end() };
}

const user = (r) => r && { ...r, avatar: JSON.parse(r.avatar) };
const game = (r) => r && { id: r.id, white: r.white_name, black: r.black_name, whiteId: r.white, blackId: r.black, whiteAvatar: r.white_avatar && JSON.parse(r.white_avatar), blackAvatar: r.black_avatar && JSON.parse(r.black_avatar), ratings: [r.white_rating, r.black_rating], diffs: [r.white_diff, r.black_diff], rated: Boolean(r.rated), time: r.time, moves: r.moves ? r.moves.split(' ') : [], result: r.result, reason: r.reason, at: r.ended };

export async function openStore({ url, dir }) {
  const db = url ? await postgres(url) : await sqlite(dir); for (const t of TABLES) await db.all(t); const one = async (sql, args) => (await db.all(sql, args))[0];
  return {
    kind: db.kind, close: () => db.close(), ping: () => one('SELECT 1 AS ok'),
    // Tài khoản
    userById: async (id) => user(await one('SELECT * FROM users WHERE id = $1', [id])), userByName: async (n) => user(await one('SELECT * FROM users WHERE username = $1', [n])),
    addUser: async (u) => (await db.all('INSERT INTO users (id, username, name, avatar, pass, recovery, created, seen) VALUES ($1, $2, $3, $4, $5, $6, $7, $7) ON CONFLICT (username) DO NOTHING RETURNING id', [u.id, u.username, u.name, JSON.stringify(u.avatar), u.pass, u.recovery, u.created])).length > 0,
    setProfile: (id, name, avatar) => db.all('UPDATE users SET name = $2, avatar = $3 WHERE id = $1', [id, name, JSON.stringify(avatar)]),
    setPass: (id, pass) => db.all('UPDATE users SET pass = $2 WHERE id = $1', [id, pass]), setRecovery: (id, pass, recovery) => db.all('UPDATE users SET pass = $2, recovery = $3 WHERE id = $1', [id, pass, recovery]), seen: (id, at) => db.all('UPDATE users SET seen = $2 WHERE id = $1', [id, at]),
    // Xóa tài khoản: giữ lại ván cờ cho đối thủ nhưng gỡ tên và liên kết.
    dropUser: (id) => db.tx([['UPDATE games SET white = NULL, white_name = $2, white_avatar = NULL WHERE white = $1', [id, 'Tài khoản đã xóa']], ['UPDATE games SET black = NULL, black_name = $2, black_avatar = NULL WHERE black = $1', [id, 'Tài khoản đã xóa']], ['DELETE FROM friends WHERE a = $1 OR b = $1', [id]], ['DELETE FROM sessions WHERE user_id = $1', [id]], ['DELETE FROM users WHERE id = $1', [id]]]),
    top: async (n) => (await db.all('SELECT * FROM users WHERE games > 0 ORDER BY rating DESC, games DESC, username LIMIT $1', [n])).map(user), rank: async (rating) => (await one('SELECT COUNT(*) AS n FROM users WHERE games > 0 AND rating > $1', [rating])).n + 1,
    // Phiên đăng nhập
    addSession: (hash, id, at, expires) => db.all('INSERT INTO sessions (hash, user_id, created, expires) VALUES ($1, $2, $3, $4)', [hash, id, at, expires]), session: async (hash, now) => user(await one('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.hash = $1 AND s.expires > $2', [hash, now])),
    dropSession: (hash) => db.all('DELETE FROM sessions WHERE hash = $1', [hash]), dropSessions: (id, keep = '') => db.all('DELETE FROM sessions WHERE user_id = $1 AND hash <> $2', [id, keep]), sweep: (now) => db.all('DELETE FROM sessions WHERE expires <= $1', [now]),
    // Ván cờ. p: [trắng, đen] = { id?, name, avatar, rating?, diff?, score }
    addGame: (g, p) => db.tx([
      ['INSERT INTO games (id, white, black, white_name, black_name, white_avatar, black_avatar, white_rating, black_rating, white_diff, black_diff, rated, time, moves, result, reason, ended) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)', [g.id, p[0].id ?? null, p[1].id ?? null, p[0].name, p[1].name, JSON.stringify(p[0].avatar), JSON.stringify(p[1].avatar), p[0].rating ?? null, p[1].rating ?? null, p[0].diff ?? null, p[1].diff ?? null, g.rated ? 1 : 0, g.time, g.moves.join(' '), g.result, g.reason, g.at]],
      ...(g.rated ? p.map((x) => ['UPDATE users SET rating = rating + $2, peak = CASE WHEN rating + $2 > peak THEN rating + $2 ELSE peak END, games = games + 1, wins = wins + $3, draws = draws + $4, losses = losses + $5 WHERE id = $1', [x.id, x.diff, x.score === 1 ? 1 : 0, x.score === 0.5 ? 1 : 0, x.score === 0 ? 1 : 0]]) : []),
    ]),
    game: async (id) => game(await one('SELECT * FROM games WHERE id = $1', [id])), gamesOf: async (id, n) => (await db.all('SELECT * FROM games WHERE white = $1 OR black = $1 ORDER BY ended DESC LIMIT $2', [id, n])).map(game),
    // Bạn bè: state 0 là lời mời từ a gửi b, 1 là đã kết bạn.
    friends: async (id) => (await db.all('SELECT u.*, f.state AS f_state, f.a AS f_a FROM friends f JOIN users u ON u.id = CASE WHEN f.a = $1 THEN f.b ELSE f.a END WHERE f.a = $1 OR f.b = $1 ORDER BY u.name', [id])).map((r) => ({ ...user(r), state: r.f_state ? 'friend' : r.f_a === id ? 'sent' : 'asked' })),
    link: async (a, b) => one('SELECT * FROM friends WHERE (a = $1 AND b = $2) OR (a = $2 AND b = $1)', [a, b]), addLink: (a, b, at) => db.all('INSERT INTO friends (a, b, state, created) VALUES ($1, $2, 0, $3) ON CONFLICT DO NOTHING', [a, b, at]), okLink: (a, b) => db.all('UPDATE friends SET state = 1 WHERE a = $1 AND b = $2', [a, b]), dropLink: (a, b) => db.all('DELETE FROM friends WHERE (a = $1 AND b = $2) OR (a = $2 AND b = $1)', [a, b]), linkCount: async (id) => (await one('SELECT COUNT(*) AS n FROM friends WHERE a = $1 OR b = $1', [id])).n,
  };
}
