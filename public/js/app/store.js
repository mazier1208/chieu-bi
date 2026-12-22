// Lưu cài đặt, hồ sơ khách và lịch sử ván cờ trong trình duyệt. Tự chuyển sang bộ nhớ tạm khi bị chặn.
const KEY = 'chieubi.';
const mem = new Map();
export function load(k, d) { try { const v = localStorage.getItem(KEY + k); if (v !== null) return JSON.parse(v); } catch { /* bị chặn */ } return mem.has(k) ? mem.get(k) : d; }
export function save(k, v) { mem.set(k, v); try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch { /* bị chặn hoặc hết chỗ */ } }

const DEFAULTS = { arena: 'cotrang', set: 'cotrang', quality: 'auto', finisher: 'full', calm: false, sound: true, sfx: 0.8, music: 0.45, hints: true, premove: true, ai: { level: 3, color: 0, time: 'none' }, local: { time: 'none', flip: true, a: '', b: '' }, online: { time: '5+0', color: 'random', rated: true } };
export const settings = { ...DEFAULTS, ...load('settings', {}) };
const subs = new Set();
export function change(patch) { Object.assign(settings, patch); save('settings', settings); for (const f of subs) f(patch); }
export const onSettings = (f) => { subs.add(f); return () => subs.delete(f); };

const pick = (a) => a[Math.floor(Math.random() * a.length)];
// Lần đầu mở, mỗi máy được một hình đại diện ngẫu nhiên để hai người bạn không trông giống nhau.
export const profile = { name: '', avatar: [pick(['cotrang', 'tayduky', 'truyentranh', 'sieuanhhung', 'khoi', 'codien']), pick([1, 2, 3, 5, 6]), pick([0, 1])], ...load('profile', {}) }; if (!load('profile', null)) save('profile', profile);
export function saveProfile(p) { Object.assign(profile, p); save('profile', profile); }

// Lịch sử ván đã chơi trên máy này: { id, at, mode, white, black, me, result, reason, moves, time, level }
export const history = () => load('games', []);
export function addGame(g) { const list = history(); const id = `m${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`; list.unshift({ id, at: Date.now(), ...g }); save('games', list.slice(0, 80)); return id; }
export const removeGame = (id) => save('games', history().filter((g) => g.id !== id));

// Thống kê thắng, hòa, thua theo từng cấp máy, chỉ tính cờ thường.
export function stats() { const s = { win: 0, draw: 0, loss: 0, total: 0, best: 0 }; for (const g of history()) { if (g.variant || (g.me !== 0 && g.me !== 1)) continue; s.total++; if (g.result === '1/2-1/2') s.draw++; else if ((g.result === '1-0') === (g.me === 0)) { s.win++; if (g.mode === 'ai' && g.level > s.best) s.best = g.level; } else s.loss++; } return s; }
