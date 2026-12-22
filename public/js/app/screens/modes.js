// Màn vào chế độ Giữ Thành Phố: ba câu luật, chọn đối thủ, cấp máy, màu quân và thời gian.
import { h, fill, btn, choice, piece } from '../dom.js';
import { miniBoard } from '../art.js';
import { settings, change, profile } from '../store.js';
import { MODES } from '../../modes/index.js';
import { LEVELS } from '../../ai/engine.js';
import { rulesDialog } from '../modehud.js';
import { LEVEL_PIECE, colorChoice, timeChoice } from './home.js';

const KEEP = { who: 'ai', level: 3, color: 0, time: 'none' };
export function city(app) {
  const mode = MODES.sieuanhhung; const o = { ...KEEP, ...settings.city }; const put = () => change({ city: { ...o } }); const box = h('.f', { style: { gap: '18px' } });
  // Lần đầu mở trong phiên thì đưa về bối cảnh của chế độ; sau đó người chơi đổi gì cũng giữ nguyên.
  if (!app.cityDressed) { app.cityDressed = true; if (settings.arena !== mode.arena || settings.set !== mode.set) app.world.theme(mode.arena, mode.set).then((ok) => { if (ok) { change({ arena: mode.arena, set: mode.set }); app.drawStrip(); if (app.path === 'giu-thanh-pho') draw(); } }).catch(() => {}); }
  const level = () => { const l = LEVELS[o.level - 1]; return [h('b', {}, l.name), h('p.dim', {}, `Cấp ${l.id}. ${l.note}.`)]; };
  const draw = () => { const info = h('.lvlinfo', { 'aria-live': 'polite' }, level()); fill(box, o.who === 'ai' && [h('div', {}, choice({ legend: 'Cấp máy', cls: 'lvl', value: o.level, n: 7, onchange: (v) => { o.level = v; fill(info, level()); put(); }, options: LEVELS.map((l, i) => ({ value: l.id, aria: `Cấp ${l.id}: ${l.name}`, art: piece(settings.set, LEVEL_PIECE[i], i === 0 ? 0 : 1) })) }), h('div', { style: { height: '10px' } }), info), colorChoice(o.color, (v) => { o.color = v; put(); })], timeChoice(o.time, (v) => { o.time = v; put(); })); };
  const start = () => {
    const base = { variant: mode.id, time: o.time }; if (o.who !== 'ai') { const l = settings.local; app.play({ ...base, mode: 'local', me: null, flip: l.flip, players: [{ name: l.a.trim() || 'Người chơi 1', kind: 'human' }, { name: l.b.trim() || 'Người chơi 2', kind: 'human' }] }); return; }
    const me = o.color === 'random' ? (Math.random() < 0.5 ? 0 : 1) : o.color; const l = LEVELS[o.level - 1]; const you = { name: app.user?.name || profile.name || 'Bạn', avatar: app.user?.avatar ?? profile.avatar, kind: 'human' }; const ai = { name: l.name, kind: 'ai', level: l.id, note: `Máy cấp ${l.id}` }; app.play({ ...base, mode: 'ai', me, players: me ? [ai, you] : [you, ai] });
  };
  draw(); const marks = Object.fromEntries([...['d4', 'e4', 'd5', 'e5'].map((s) => [s, 'from']), ...['b4', 'g4', 'b5', 'g5'].map((s) => [s, 'dot'])]);
  return { title: mode.name, cls: 'half', back: '', body: [h('.cityhead', {}, miniBoard('8/8/8/8/8/8/8/8', marks, { label: 'Vị trí các trạm: trung tâm d4, e4, d5, e5 và hai cánh b4, g4, b5, g5' }), h('div', {}, h('ol', {}, mode.about.map((t) => h('li', {}, t))), btn('Xem đủ luật', () => rulesDialog(mode), { cls: 'sm', ic: 'book' }))),
    choice({ legend: 'Chơi với', value: o.who, n: 2, onchange: (v) => { o.who = v; put(); draw(); }, options: [{ value: 'ai', label: 'Máy' }, { value: 'local', label: 'Hai người một máy' }] }), box, btn('Vào ván', start, { cls: 'pri big' })] };
}
