// 81 nạn: danh sách chín chương và màn chơi từng nạn. Tiến trình lưu trong trình duyệt.
import { h, piece, btn, dialog, toggle, icon, toast } from '../dom.js';
import { settings, change, load, save, profile } from '../store.js';
import { Match } from '../match.js';
import { REASONS } from '../../chess/game.js';
import { MODES } from '../../modes/index.js';
import { CHAPTERS, LEVELS, PLAYABLE, TOTAL, chapterOf, nameOf } from '../../modes/nan81-data.js';
import { taleDialog, wishList, starRow } from '../modehud-nan81.js';
import { hud, boardKeys } from './play.js';

const KEY = 'nan81'; const mode = MODES.nan81;
const done = () => load(KEY, {}); const starsOf = (id) => done()[id]?.stars ?? [];
const after = (id) => PLAYABLE.find((x) => x > id);
// Qua màn này thì mở màn sau. Công tắc "mở hết" dành cho lúc chơi thử.
const FREE = 'nan81Free'; const open = (id) => load(FREE, false) || Boolean(done()[id]) || PLAYABLE.filter((x) => x < id).every((x) => done()[x]);
// Lần đầu mở trong phiên thì đưa về bối cảnh Tây Du Ký; sau đó người chơi đổi gì cũng giữ nguyên.
async function dress(app) {
  if (app.nanDressed) return; app.nanDressed = true; if (settings.arena === mode.arena && settings.set === mode.set) return;
  try { if (await app.world.theme(mode.arena, mode.set)) { change({ arena: mode.arena, set: mode.set }); app.drawStrip(); } } catch (e) { console.warn('không tải được bối cảnh', e); }
}
export async function trials(app, no) { const id = Number(no); if (LEVELS[id]) { if (open(id)) return play(app, id); toast('Màn này chưa mở. Hãy qua màn trước.'); } await dress(app); return map(app); }

function map(app) {
  const s = done(); const total = Object.values(s).reduce((a, x) => a + x.stars.filter(Boolean).length, 0); const go = (id) => app.go(`81-nan/${id}`);
  const row = (id) => h('button', { type: 'button', disabled: !open(id), onclick: () => go(id) }, h('span.no', {}, id), h('span', {}, h('b', {}, nameOf(id)), h('small', {}, LEVELS[id].task)), open(id) ? starRow(s[id]?.stars) : icon('lock', 20));
  const cell = (id) => (LEVELS[id] ? h('button.num', { type: 'button', disabled: !open(id), class: s[id] ? 'ok' : '', 'aria-label': `Màn ${id}: ${nameOf(id)}`, title: nameOf(id), onclick: () => go(id) }, id) : h('span.num', { title: `${nameOf(id)} (chưa làm)` }, id));
  return { title: '81 nạn', cls: 'half', back: 'mode', body: [h('p', {}, 'Theo chân thầy trò Đường Tăng qua 81 nạn. Mỗi màn là một thế cờ ngắn với một luật lạ, bạn luôn cầm Trắng.'),
    h('section.f', {}, h('p.note', {}, `Bạn đang có ${total} trên ${PLAYABLE.length * 3} sao. Đã làm ${PLAYABLE.length} trên ${TOTAL} màn.`), toggle({ label: 'Mở hết để chơi thử', note: 'Vào thẳng màn nào cũng được', value: load(FREE, false), onchange: (v) => { save(FREE, v); app.open(app.path); } })),
    CHAPTERS.map((c, k) => k * 9 + 1 in LEVELS && h('section.f', {}, h('b.lb', {}, `Chương ${k + 1}: ${c.name}`), h('.lvls', {}, PLAYABLE.filter((id) => chapterOf(id) === k + 1).map(row)))),
    CHAPTERS.map((c, k) => !(k * 9 + 1 in LEVELS) && h('section.f.chap', {}, h('b.lb', {}, `Chương ${k + 1}: ${c.name}`), h('.pzs', {}, c.levels.map((_, i) => cell(k * 9 + i + 1)))))] };
}

async function play(app, id) {
  await dress(app); const L = LEVELS[id]; const you = { name: app.user?.name || profile.name || 'Bạn', avatar: [mode.set, 6, 0], kind: 'human' };
  const m = new Match(app.world, { mode: 'ai', variant: mode.id, start: { level: id }, me: 0, time: 'none', players: [you, { name: L.foe, kind: 'ai', level: L.ai, note: `Máy cấp ${L.ai}` }] }); m.title = `Màn ${id}`; m.undos = 0; app.match = m; let gone = false;
  const again = () => app.open(app.path); const undo = m.undo.bind(m); m.undo = () => { if (m.canUndo) m.undos++; return undo(); };
  const ui = hud(app, m, { onend: { again }, leave: () => app.go('81-nan') });
  const result = () => {
    const win = m.game.ended.winner === 0; const got = m.game.stars(m.undos); const nth = after(id); const n = Math.ceil(m.game.history.length / 2);
    if (win) { const s = done(); const was = s[id]; s[id] = { stars: got.map((x, i) => x || Boolean(was?.stars[i])), best: Math.min(n, was?.best ?? Infinity), at: Date.now() }; save(KEY, s); }
    dialog((close) => { const to = (f) => () => { close(); f(); }; return [h('.res.dlg', { style: { padding: 0 } }, win ? starRow(got, 46) : piece(settings.set, 6, m.game.ended.winner ?? 0), h('h2', {}, win ? 'Qua nạn' : m.game.ended.winner === null ? 'Hòa cờ' : 'Chưa qua nạn'), h('p.dim', {}, win ? `${nameOf(id)}, sau ${n} nước${L.reward ? `. ${L.reward}` : ''}` : `${REASONS[m.game.ended.reason] ?? ''}. ${m.game.ended.winner === null ? 'Hòa thì phải chơi lại.' : 'Thử lại nhé.'}`), wishList(id, L, got),
      h('.row', {}, win && nth && btn(`Màn ${nth}: ${nameOf(nth)}`, to(() => app.go(`81-nan/${nth}`)), { cls: 'pri', autofocus: true }), btn('Chơi lại', to(again), { cls: win && nth ? '' : 'pri', ic: 'again', autofocus: !(win && nth) })), h('.row', {}, btn('Xem lại ván', to(() => m.step(-999)), { ic: 'eye' }), btn('Danh sách màn', to(() => app.go('81-nan')), { ic: 'list' })))]; }, { label: win ? 'Qua nạn' : 'Chưa qua nạn' });
  };
  m.on((t) => { if (t === 'end') result(); });
  return { free: ui.el, match: m, stage: true, back: '81-nan', fit: ui.fit, shown: () => { ui.fit(); taleDialog(id, L, { got: starsOf(id) }).then(() => { if (!gone) m.start(); }); }, key: (e) => boardKeys(m, e), dispose: () => { gone = true; ui.dispose(); m.dispose(); app.match = null; document.documentElement.classList.remove('cinema'); } };
}
