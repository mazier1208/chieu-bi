// Màn vào các chế độ đặc biệt: ba câu luật, chọn đối thủ, cấp máy, màu quân, thời gian và phần riêng của từng chế độ.
import { h, fill, btn, choice, piece } from '../dom.js';
import { miniBoard } from '../art.js';
import { settings, change, profile } from '../store.js';
import { MODES } from '../../modes/index.js';
import { LEVELS } from '../../ai/engine.js';
import { rulesDialog } from '../modehud.js';
import { LEVEL_PIECE, colorChoice, timeChoice } from './home.js';

const KEEP = { who: 'ai', level: 3, color: 0, time: 'none' };
const sq = (list, k) => list.split(' ').map((s) => [s, k]);
// key: tên trong cài đặt; path: địa chỉ trang; board, marks, alt: bàn cờ minh họa; more(o, put): phần chọn riêng; start(o): lựa chọn đưa vào luật.
export const city = (app) => setup(app, MODES.sieuanhhung, { key: 'city', path: 'giu-thanh-pho', marks: [...sq('d4 e4 d5 e5', 'from'), ...sq('b4 g4 b5 g5', 'dot')], alt: 'Vị trí các trạm: trung tâm d4, e4, d5, e5 và hai cánh b4, g4, b5, g5' });
export const journey = (app) => setup(app, MODES.tayduky, {
  key: 'journey', path: 'thinh-kinh', board: '8/pppppppp/8/8/8/8/8/3QK3', marks: [...sq('a8 b8 c8 d8 e8 f8 g8 h8', 'from'), ...sq('e2 e3 e4 e5 e6', 'dot')], alt: 'Đường Tăng ở e1 phải lên tới hàng 8, Tiểu yêu hiện ở hàng 7',
  start: (o) => ({ imps: o.imps ?? 4 }),
  more: (o, put) => h('div', {}, choice({ legend: 'Số Tiểu yêu Đen được gọi', cls: 'imps', value: o.imps ?? 4, n: 9, onchange: (v) => { o.imps = v; put(); }, options: Array.from({ length: 9 }, (_, i) => ({ value: i, label: String(i) })) }), h('p.dim', {}, o.who === 'ai' ? 'Càng nhiều yêu thì Đen càng dễ thắng. Mặc định là 4.' : 'Chia yêu cho công bằng: một người chọn số Tiểu yêu, người kia chọn cầm Trắng hay Đen.')),
});
function setup(app, mode, page) {
  const o = { ...KEEP, ...settings[page.key] }; const put = () => change({ [page.key]: { ...o } }); const dressed = `${page.key}Dressed`; const box = h('.f', { style: { gap: '18px' } });
  // Lần đầu mở trong phiên thì đưa về bối cảnh của chế độ; sau đó người chơi đổi gì cũng giữ nguyên.
  if (!app[dressed]) { app[dressed] = true; if (settings.arena !== mode.arena || settings.set !== mode.set) app.world.theme(mode.arena, mode.set).then((ok) => { if (ok) { change({ arena: mode.arena, set: mode.set }); app.drawStrip(); if (app.path === page.path) draw(); } }).catch(() => {}); }
  const level = () => { const l = LEVELS[o.level - 1]; return [h('b', {}, l.name), h('p.dim', {}, `Cấp ${l.id}. ${l.note}.`)]; };
  const draw = () => { const info = h('.lvlinfo', { 'aria-live': 'polite' }, level()); fill(box, page.more?.(o, put), o.who === 'ai' && [h('div', {}, choice({ legend: 'Cấp máy', cls: 'lvl', value: o.level, n: 7, onchange: (v) => { o.level = v; fill(info, level()); put(); }, options: LEVELS.map((l, i) => ({ value: l.id, aria: `Cấp ${l.id}: ${l.name}`, art: piece(settings.set, LEVEL_PIECE[i], i === 0 ? 0 : 1) })) }), h('div', { style: { height: '10px' } }), info), colorChoice(o.color, (v) => { o.color = v; put(); })], timeChoice(o.time, (v) => { o.time = v; put(); })); };
  const start = () => {
    const base = { variant: mode.id, start: page.start?.(o), time: o.time }; if (o.who !== 'ai') { const l = settings.local; app.play({ ...base, mode: 'local', me: null, flip: l.flip, players: [{ name: l.a.trim() || 'Người chơi 1', kind: 'human' }, { name: l.b.trim() || 'Người chơi 2', kind: 'human' }] }); return; }
    const me = o.color === 'random' ? (Math.random() < 0.5 ? 0 : 1) : o.color; const l = LEVELS[o.level - 1]; const you = { name: app.user?.name || profile.name || 'Bạn', avatar: app.user?.avatar ?? profile.avatar, kind: 'human' }; const ai = { name: l.name, kind: 'ai', level: l.id, note: `Máy cấp ${l.id}` }; app.play({ ...base, mode: 'ai', me, players: me ? [ai, you] : [you, ai] });
  };
  draw();
  return { title: mode.name, cls: 'half', back: 'mode', body: [h('.cityhead', {}, miniBoard(page.board ?? '8/8/8/8/8/8/8/8', Object.fromEntries(page.marks), { label: page.alt }), h('div', {}, h('ol', {}, mode.about.map((t) => h('li', {}, t))), btn('Xem đủ luật', () => rulesDialog(mode), { cls: 'sm', ic: 'book' }))),
    choice({ legend: 'Chơi với', value: o.who, n: 2, onchange: (v) => { o.who = v; put(); draw(); }, options: [{ value: 'ai', label: 'Máy' }, { value: 'local', label: 'Hai người một máy' }] }), box, btn('Vào ván', start, { cls: 'pri big' })] };
}
