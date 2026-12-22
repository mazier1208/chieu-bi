// Mật khẩu, mã khôi phục, phiên đăng nhập và kiểm tra dữ liệu người dùng gửi lên.
import { scrypt, randomBytes, createHash, timingSafeEqual, randomInt } from 'node:crypto';

// scrypt với N = 2^15, r = 8, p = 3 (mức OWASP khuyến nghị, dùng khoảng 32 MB). Chỉ băm hai mật khẩu cùng lúc để máy nhỏ không hết bộ nhớ.
const N = 2 ** 15; const R = 8; const P = 3; let busy = 0; const line = [];
async function derive(pw, salt, n = N, r = R, p = P) {
  if (busy >= 2) await new Promise((ok) => { line.push(ok); }); busy++;
  try { return await new Promise((ok, no) => { scrypt(pw.normalize('NFKC'), salt, 32, { N: n, r, p, maxmem: 160 * n * r }, (e, k) => (e ? no(e) : ok(k))); }); } finally { busy--; line.shift()?.(); }
}
export async function hashPassword(pw) { const salt = randomBytes(16); return `s1$${N}$${R}$${P}$${salt.toString('base64url')}$${(await derive(pw, salt)).toString('base64url')}`; }
const DUMMY = `s1$${N}$${R}$${P}$${Buffer.alloc(16).toString('base64url')}$${Buffer.alloc(32).toString('base64url')}`;
// Luôn tính băm kể cả khi tài khoản không tồn tại, để thời gian trả lời không tiết lộ tên nào đã đăng ký.
export async function checkPassword(pw, stored) { const [, n, r, p, salt, key] = (stored ?? DUMMY).split('$'); const want = Buffer.from(key, 'base64url'); const got = await derive(pw, Buffer.from(salt, 'base64url'), Number(n), Number(r), Number(p)); return timingSafeEqual(got, want) && Boolean(stored); }

export const sha = (v) => createHash('sha256').update(v).digest('base64url');
export const token = (n = 32) => randomBytes(n).toString('base64url');
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const code = (n) => Array.from({ length: n }, () => ABC[randomInt(ABC.length)]).join('');
export const recoveryCode = () => [code(4), code(4), code(4), code(4)].join('-');
export const plainCode = (v) => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '');

export class Bad extends Error { constructor(message, status = 400, extra) { super(message); this.status = status; this.extra = extra; } }
export const cleanName = (v, max = 20) => (typeof v === 'string' ? [...v.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim() : '');
export function username(v) { const s = typeof v === 'string' ? v.trim().toLowerCase() : ''; if (!/^[a-z0-9](?:[a-z0-9_.]{1,18})[a-z0-9]$/.test(s)) throw new Bad('Tên đăng nhập dài 3 đến 20 ký tự, chỉ gồm chữ không dấu, số, dấu chấm và gạch dưới.'); return s; }
const WEAK = new Set(['12345678', '123456789', '1234567890', '87654321', 'password', 'password1', 'matkhau1', 'matkhau123', 'qwertyui', 'qwerty123', '11111111', '88888888', '00000000', 'abc12345', 'abcd1234', 'iloveyou', 'chieubi1', 'chieubi123']);
export function password(v, name = '') { if (typeof v !== 'string' || v.length < 8) throw new Bad('Mật khẩu cần ít nhất 8 ký tự.'); if (v.length > 128) throw new Bad('Mật khẩu dài tối đa 128 ký tự.'); if (WEAK.has(v.toLowerCase()) || v.toLowerCase() === name || /^(.)\1+$/.test(v)) throw new Bad('Mật khẩu này quá dễ đoán, hãy chọn mật khẩu khác.'); return v; }
const SETS = new Set(['codien', 'cotrang', 'tayduky', 'truyentranh', 'sieuanhhung', 'khoi', 'neon']);
export const avatar = (v) => (Array.isArray(v) && SETS.has(v[0]) && Number.isInteger(v[1]) && v[1] >= 1 && v[1] <= 6 && (v[2] === 0 || v[2] === 1) ? [v[0], v[1], v[2]] : ['cotrang', 1, 0]);

// Hạn mức theo khóa: tối đa n lượt trong mỗi khoảng ms.
export class Limit {
  constructor(n, ms) { this.n = n; this.ms = ms; this.map = new Map(); this.timer = setInterval(() => { const now = Date.now(); for (const [k, v] of this.map) if (v.until <= now) this.map.delete(k); }, ms); this.timer.unref(); }
  hit(key, cost = 1) { const now = Date.now(); let v = this.map.get(key); if (!v || v.until <= now) this.map.set(key, (v = { left: this.n, until: now + this.ms })); if (v.left < cost) return false; v.left -= cost; return true; }
  clear(key) { this.map.delete(key); }
  stop() { clearInterval(this.timer); }
}
