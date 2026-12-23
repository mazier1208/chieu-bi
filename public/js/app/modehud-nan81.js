// Khung giao diện của chế độ 81 nạn trong ván: nhiệm vụ, hạn nước, lá bùa và ba sao đang giữ được.
import { h, fill, btn, ib, icon, dialog, toast, say } from './dom.js';
import { squareName } from '../chess/core.js';
import { CHAPTERS, chapterOf, nameOf } from '../modes/nan81-data.js';
import { audio } from '../audio/index.js';

export const starRow = (got = [], size = 18) => h('span.stars', { role: 'img', 'aria-label': `${got.filter(Boolean).length} trên 3 sao` }, [0, 1, 2].map((i) => { const s = icon('star', size); if (got[i]) s.classList.add('on'); return s; }));
// Điều kiện của từng sao, viết cho người chơi.
export const wishes = (id, L) => [L.task, id < 8 ? 'Không bấm Hoãn' : 'Không mất đồ đệ nào', L.third.text];
export const wishList = (id, L, got = []) => h('ul.wish', {}, wishes(id, L).map((t, i) => h('li', { class: got[i] ? 'on' : '' }, icon('star', 19), h('span', {}, t))));
// Lời kể đầu màn: truyện, câu thoại, luật lạ và ba sao.
export const taleDialog = (id, L, { ok = 'Bắt đầu', got } = {}) => dialog((close) => [h('.tale', {}, h('h2', {}, h('small', {}, `Chương ${chapterOf(id)}: ${CHAPTERS[chapterOf(id) - 1].name}`), `${id}. ${nameOf(id)}`), h('p', {}, L.story), h('blockquote', {}, `“${L.quote}” `, h('small', {}, `(${L.by})`)), h('p.law', {}, h('b', {}, `${L.rule[0]}. `), L.rule[1]), wishList(id, L, got)), btn(ok, () => close(), { cls: 'pri big', autofocus: true })], { label: `Màn ${id}: ${nameOf(id)}` });

export function trialPanel(app, m) {
  const { level: L } = m.game; const id = m.game.start.level; const walk = L.goal.type === 'rank' || L.goal.type === 'drift'; const unit = L.goal.type === 'drift' ? 'ô' : 'hàng'; let told = false; let armed = false;
  const note = h('small'); const road = walk ? h('.road', { role: 'img' }, Array.from({ length: 8 }, () => h('i'))) : null; const list = h('ul.wish'); const why = h('p.why', { 'aria-live': 'polite' });
  const el = h('.face.city.trial', { 'aria-label': `Màn ${id}` }, h('.top', {}, h('div', {}, h('b', {}, `${id}. ${nameOf(id)}`), note), ib('book', 'Xem lại luật của màn', () => taleDialog(id, L, { ok: 'Chơi tiếp' }))), road, list, why);
  const draw = (s) => {
    const over = m.over && m.live; const won = m.game.ended?.winner === 0; const g = m.viewGame ?? m.game;
    note.textContent = over ? (won ? 'Đã qua màn' : 'Màn đã kết thúc') : s.movesLeft >= 0 ? `Còn ${s.movesLeft} nước` : L.task; el.classList.toggle('soon', !over && s.movesLeft >= 0 && s.movesLeft <= 3);
    if (road) { [...road.children].forEach((x, i) => { x.className = i === 7 - s.steps ? 'at' : i < 7 - s.steps ? 'on' : ''; }); road.setAttribute('aria-label', `${L.hero} còn ${s.steps} ${unit} nữa`); }
    // Sao nào đã chắc chắn mất thì gạch đi.
    const lost = [over && !won, id < 8 ? m.undos > 0 : g.history.some((x) => x.color === 1 && x.captured > 1), L.third.lost?.(g) || (over && !L.third.done(g))]; fill(list, wishes(id, L).map((t, i) => h('li', { class: lost[i] ? 'off' : over ? 'on' : '' }, icon('star', 15), h('span', {}, t))));
    why.textContent = status(s) || (s.waiting ? 'Bùa chưa rơi vì Ngộ Không đang nhìn thẳng Vua Đen' : s.sealed ? (s.gap === 1 ? 'Thêm 1 bước nữa là chạm được lá bùa' : `Đường Tăng còn cách lá bùa ${s.gap} bước`) : s.clone ? `Phân thân về ${s.cloneAt >= 0 ? squareName(s.cloneAt) : 'hàng 1'} sau ${s.clone} lượt` : s.monkey >= 0 ? `Ngộ Không ở ${squareName(s.monkey)}` : 'Ngộ Không không còn trên bàn');
  };
  // Một dòng tình hình, tùy luật của màn.
  const status = (s) => {
    if (L.law.drift) return !s.steps ? 'Bè đã tới bến' : `Bè còn ${s.steps} ô. ${s.clear ? 'Ô trước đang trống, bè sẽ trôi tiếp' : 'Ô trước đang bị chặn, bè sẽ dừng'}`;
    if (walk) return s.steps ? `${L.hero} còn ${s.steps} hàng nữa` : `${L.hero} đã tới nơi`;
    if (L.goal.type === 'survive') return s.movesLeft ? `Cầm cự thêm ${s.movesLeft} nước${L.law.letters ? `, còn ${s.magic} lần thế mạng` : ''}` : 'Đã cầm cự đủ nước';
    if (L.law.dive) return s.target < 0 ? 'Đã thu phục Bạch Long' : s.dived ? `Nước chẵn: Bạch Long đang lặn ở ${squareName(s.target)}` : `Nước lẻ: Bạch Long nổi ở ${squareName(s.target)}, ăn được`;
    if (s.suspects.length) return s.wronged ? 'Đã ăn nhầm 1 người. Nhầm lần nữa là thua' : s.magic ? `Còn ${s.magic} lần đọc huyết thư` : 'Đã hết lượt đọc thư';
    return '';
  };
  const now = () => draw((m.viewGame ?? m.game).state());
  const off = m.on((t, d) => {
    if (t === 'shown') {
      if (!m.live) return; draw(d.state); for (const e of d.events) {
        if (e.t === 'free') { audio.play('bigboom', { vol: 0.8 }); audio.play('monkey'); toast(`${L.by}: “${L.quote}”`, { ms: 5200 }); say('Bùa đã rơi, Ngộ Không được tự do'); }
        else if (e.t === 'reveal') { audio.play(e.bad ? 'gong' : 'bell', { vol: 0.7 }); const text = e.bad ? `Mã ở ${squareName(e.sq)} chính là Lưu Hồng!` : `Mã ở ${squareName(e.sq)} vô tội, đừng ăn.`; toast(text, { ms: 4600 }); say(text); }
        else if (e.t === 'wrong') { audio.play('error'); toast('Ăn nhầm người vô tội rồi!', { warn: true, ms: 4200 }); }
        else if (e.t === 'stop' && !m.over) toast('Bè phải dừng lại chờ.');
        else if (e.t === 'swap') toast(`${L.by}: “${L.quote}”`, { ms: 4600 });
        else if (e.t === 'fall') toast('Ngộ Không bị ăn. 6 lượt nữa phân thân sẽ hiện ra ở hàng 1.', { ms: 4600 });
        else if (e.t === 'clone') toast(`Phân thân khỉ hiện ra ở ${squareName(e.sq)}`);
      }
    } else if (t === 'rescue') toast(`Hết nước đi thường. Chỉ còn ${m.power.name} cứu được.`, { ms: 5200 }); else if ((t === 'state' || t === 'idle') && !m.running) { now(); if (m.armed && !armed) { told = true; toast(m.power.tip, { ms: 4600 }); } armed = m.armed; if (m.power && !told && t === 'state' && m.canArm) { told = true; toast(`Bấm ${m.power.name} để dùng thay một nước đi.`, { ms: 4600 }); } }
  });
  now(); return { el, draw: now, dispose: off };
}
