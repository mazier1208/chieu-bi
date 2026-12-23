// Sảnh chính và các màn chuẩn bị ván: với máy, hai người một máy.
import { h, piece, btn, icon, choice, toggle } from '../dom.js';
import { settings, change, load, profile } from '../store.js';
import { TIMES, SIDE } from '../data.js';
import { LEVELS } from '../../ai/engine.js';
import { modeOf } from '../../modes/index.js';

export const LEVEL_PIECE = [1, 1, 2, 3, 4, 5, 6];
export function home(app) {
  const s = settings.set; const cur = load('current', null);
  const item = (type, color, title, note, path) => h('button', { type: 'button', onclick: () => app.go(path) }, piece(s, type, color), h('div', {}, h('b', {}, title), h('span', {}, note)));
  const body = () => [h('.brand', {}, h('h1.mark', {}, 'Chiếu Bí'), h('p', {}, 'Cờ vua luật quốc tế, mỗi lần ăn quân là một màn kết liễu.')),
    h('nav.menu', { 'aria-label': 'Chọn cách chơi' }, app.net?.playing && item(6, 1, 'Quay lại ván online', `Phòng ${app.net.playing}, đồng hồ vẫn chạy`, `phong/${app.net.playing}`), cur && item(6, 0, modeOf(cur.variant) ? `Chơi tiếp ${modeOf(cur.variant).name}` : 'Chơi tiếp ván dở', cur.mode === 'ai' ? `Với ${cur.players[cur.me ^ 1].name}, nước ${Math.floor(cur.moves.length / 2) + 1}` : `Hai người một máy, nước ${Math.floor(cur.moves.length / 2) + 1}`, 'van'), item(4, 1, 'Chơi với máy', 'Bảy cấp, từ Tập sự tới Kỳ vương', 'may'), item(2, 0, 'Chơi online', 'Tìm đối thủ hoặc gửi mã phòng cho bạn', 'online'), item(3, 0, 'Chơi offline', 'Hai người một máy, thay phiên đi', 'doi'), item(1, 0, 'Mode', 'Ba chế độ chơi đặc biệt', 'mode'), item(5, 1, 'Cờ thế', 'Tìm nước chiếu hết trong thế cờ cho sẵn', 'co-the'), item(5, 0, 'Phòng kết liễu', 'Xem đủ 48 chiêu của bảy bộ quân', 'ket-lieu')),
    h('.foot', {}, h('button', { type: 'button', onclick: () => app.go('xem-lai') }, icon('eye', 18), 'Ván kinh điển'), h('button', { type: 'button', onclick: () => app.go('xep-hang') }, icon('cup', 18), 'Xếp hạng'), h('button', { type: 'button', onclick: () => app.go('luat') }, icon('book', 18), 'Luật chơi'))];
  let had = app.net?.playing ?? null; return { home: true, cls: 'home', body: body(), onNet: (t) => { const now = app.net?.playing ?? null; if (t === 'hi' && now !== had) { had = now; app.open(app.path); } } };
}

// Màn Mode: chọn một trong các chế độ chơi đặc biệt.
const SPECIAL = [
  { path: 'giu-thanh-pho', name: 'Giữ Thành Phố', note: 'Giữ trạm sáng, đủ 30 điểm là thắng', pic: 'mode-giu-thanh-pho' },
  { path: 'thinh-kinh', name: 'Thỉnh Kinh', note: 'Đưa Đường Tăng tới hàng 8, né Tiểu yêu', pic: 'mode-thinh-kinh' },
  { path: '81-nan', name: '81 nạn', note: 'Đi từng nạn theo truyện, mỗi màn một luật lạ', pic: 'mode-81-nan' },
];
const pic = (name) => `url(${new URL(`../../../assets/img/${name}.webp`, import.meta.url).href})`;
export function special(app) {
  return { title: 'Mode', cls: 'modes', back: '', body: [h('nav.modelist', { 'aria-label': 'Chọn chế độ chơi đặc biệt' }, SPECIAL.map((m) => h('button', { type: 'button', onclick: () => app.go(m.path) }, h('.pic', {}, h('i', { style: { 'background-image': pic(m.pic) } }), h('b', {}, m.name)), h('span', {}, m.note))))] };
}

const colorChoice = (v, on) => choice({ legend: 'Bạn cầm quân', value: v, n: 3, onchange: on, options: [{ value: 0, label: SIDE[0], art: piece(settings.set, 6, 0) }, { value: 'random', label: 'Ngẫu nhiên', art: h('span', { style: { display: 'flex' } }, piece(settings.set, 6, 0, 'half'), piece(settings.set, 6, 1, 'half')) }, { value: 1, label: SIDE[1], art: piece(settings.set, 6, 1) }] });
const timeChoice = (v, on, list = TIMES) => choice({ legend: 'Thời gian mỗi bên', cls: 'time', value: v, n: 4, onchange: on, options: list });
export { colorChoice, timeChoice };

export function vsAI(app) {
  const o = { ...settings.ai }; const info = h('.lvlinfo', { 'aria-live': 'polite' }); const put = () => { change({ ai: { ...o } }); }; const show = () => { const l = LEVELS[o.level - 1]; info.replaceChildren(h('b', {}, l.name), h('p.dim', {}, `Cấp ${l.id}. ${l.note}.`)); }; show();
  return { title: 'Chơi với máy', cls: 'half', back: '', body: [
    h('div', {}, choice({ legend: 'Đối thủ', cls: 'lvl', value: o.level, n: 7, onchange: (v) => { o.level = v; show(); put(); }, options: LEVELS.map((l, i) => ({ value: l.id, aria: `Cấp ${l.id}: ${l.name}`, art: piece(settings.set, LEVEL_PIECE[i], i === 0 ? 0 : 1) })) }), h('div', { style: { height: '10px' } }), info),
    colorChoice(o.color, (v) => { o.color = v; put(); }), timeChoice(o.time, (v) => { o.time = v; put(); }),
    btn('Vào ván', () => { const me = o.color === 'random' ? (Math.random() < 0.5 ? 0 : 1) : o.color; const l = LEVELS[o.level - 1]; const you = { name: app.user?.name || profile.name || 'Bạn', avatar: app.user?.avatar ?? profile.avatar, kind: 'human' }; const ai = { name: l.name, kind: 'ai', level: l.id, note: `Máy cấp ${l.id}` }; app.play({ mode: 'ai', me, time: o.time, players: me ? [ai, you] : [you, ai] }); }, { cls: 'pri big' })] };
}

export function local(app) {
  const o = { ...settings.local }; const put = () => change({ local: { ...o } }); const name = (k, label, ph) => h('label.f', {}, h('span.lb', {}, label), h('input.in', { value: o[k], placeholder: ph, maxlength: '20', autocomplete: 'off', oninput: (e) => { o[k] = e.target.value; put(); } }));
  return { title: 'Chơi offline', cls: 'half', back: '', body: [h('.opts', { style: { '--n': 2, gap: '12px' } }, name('a', 'Bên trắng', 'Người chơi 1'), name('b', 'Bên đen', 'Người chơi 2')), timeChoice(o.time, (v) => { o.time = v; put(); }), toggle({ label: 'Xoay bàn theo lượt đi', note: 'Tắt nếu hai người ngồi đối diện nhau', value: o.flip, onchange: (v) => { o.flip = v; put(); } }), btn('Vào ván', () => app.play({ mode: 'local', me: null, time: o.time, flip: o.flip, players: [{ name: o.a.trim() || 'Người chơi 1', kind: 'human' }, { name: o.b.trim() || 'Người chơi 2', kind: 'human' }] }), { cls: 'pri big' })] };
}
