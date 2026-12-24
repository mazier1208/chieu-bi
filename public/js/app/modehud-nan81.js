// Khung giao diện của chế độ 81 nạn trong ván: nhiệm vụ, hạn nước, lá bùa và ba sao đang giữ được.
import { h, fill, btn, ib, icon, dialog, toast, say } from './dom.js';
import { squareName } from '../chess/core.js';
import { CHAPTERS, chapterOf, nameOf } from '../modes/nan81-data.js';
import { audio } from '../audio/index.js';

export const starRow = (got = [], size = 18) => h('span.stars', { role: 'img', 'aria-label': `${got.filter(Boolean).length} trên 3 sao` }, [0, 1, 2].map((i) => { const s = icon('star', size); if (got[i]) s.classList.add('on'); return s; }));
// Điều kiện của từng sao, viết cho người chơi.
export const wishes = (id, L) => [L.task, id < 8 ? 'Không bấm Hoãn' : 'Không mất đồ đệ nào', id < 10 ? L.third.text : `${L.third.text} (chiếu hết thì không tính)`];
export const wishList = (id, L, got = []) => h('ul.wish', {}, wishes(id, L).map((t, i) => h('li', { class: got[i] ? 'on' : '' }, icon('star', 19), h('span', {}, t))));
// Lời kể đầu màn: truyện, câu thoại, luật lạ và ba sao.
export const taleDialog = (id, L, { ok = 'Bắt đầu', got } = {}) => dialog((close) => [h('.tale', {}, h('h2', {}, h('small', {}, `Chương ${chapterOf(id)}: ${CHAPTERS[chapterOf(id) - 1].name}`), `${id}. ${nameOf(id)}`), h('p', {}, L.story), h('blockquote', {}, `“${L.quote}” `, h('small', {}, `(${L.by})`)), h('p.law', {}, h('b', {}, `${L.rule[0]}. `), L.rule[1]), wishList(id, L, got)), btn(ok, () => close(), { cls: 'pri big', autofocus: true })], { label: `Màn ${id}: ${nameOf(id)}` });

const REAL = ['', 'Tốt', 'Long Mã', 'Sa Tăng', 'Bát Giới', 'Ngộ Không'];
export function trialPanel(app, m) {
  const { level: L } = m.game; const id = m.game.start.level; const walk = L.goal.type === 'rank' || L.goal.type === 'drift'; const unit = L.goal.type === 'drift' ? 'ô' : 'hàng'; let told = false; let armed = false;
  const note = h('small'); const road = walk ? h('.road', { role: 'img' }, Array.from({ length: 8 }, () => h('i'))) : null; const list = h('ul.wish'); const why = h('p.why', { 'aria-live': 'polite' });
  const el = h('.face.city.trial', { 'aria-label': `Màn ${id}` }, h('.top', {}, h('div', {}, h('b', {}, `${id}. ${nameOf(id)}`), note), ib('book', 'Xem lại luật của màn', () => taleDialog(id, L, { ok: 'Chơi tiếp' }))), road, list, why);
  const draw = (s) => {
    const over = m.over && m.live; const won = m.game.ended?.winner === 0; const g = m.viewGame ?? m.game;
    note.textContent = over ? (won ? 'Đã qua màn' : 'Màn đã kết thúc') : s.movesLeft >= 0 ? `Còn ${s.movesLeft} nước` : L.task; el.classList.toggle('soon', !over && s.movesLeft >= 0 && s.movesLeft <= 3);
    if (road) { [...road.children].forEach((x, i) => { x.className = i === 7 - s.steps ? 'at' : i < 7 - s.steps ? 'on' : ''; }); road.setAttribute('aria-label', `${L.hero} còn ${s.steps} ${unit} nữa`); }
    // Sao nào đã chắc chắn mất thì gạch đi.
    const lost = [over && !won, id < 8 ? m.undos > 0 : g.history.some((x) => x.color === 1 && x.captured > 1), L.third.lost?.(g) || (over && !m.game.thirdDone())]; fill(list, wishes(id, L).map((t, i) => h('li', { class: lost[i] ? 'off' : over ? 'on' : '' }, icon('star', 15), h('span', {}, t))));
    why.textContent = status(s) || (s.waiting ? 'Bùa chưa rơi vì Ngộ Không đang nhìn thẳng Vua Đen' : s.sealed ? (s.gap === 1 ? 'Thêm 1 bước nữa là chạm được lá bùa' : `Đường Tăng còn cách lá bùa ${s.gap} bước`) : s.clone ? `Phân thân về ${s.cloneAt >= 0 ? squareName(s.cloneAt) : 'hàng 1'} sau ${s.clone} lượt` : s.monkey >= 0 ? `Ngộ Không ở ${squareName(s.monkey)}` : 'Ngộ Không không còn trên bàn');
  };
  // Một dòng tình hình, tùy luật của màn.
  const status = (s) => {
    if (L.law.drift) return !s.steps ? 'Bè đã tới bến' : `Bè còn ${s.steps} ô. ${s.clear ? 'Ô trước đang trống, bè sẽ trôi tiếp' : 'Ô trước đang bị chặn, bè sẽ dừng'}`;
    const go = walk ? (s.steps ? `${L.hero} còn ${s.steps} ${unit} nữa` : `${L.hero} đã tới nơi`) : '';
    if (L.law.fire) return s.fireIn ? `${['Cột a và h', 'Cột b và g', 'Cột c và f'][s.fireNext[0] & 7]} bén lửa sau ${s.fireIn} nước` : 'Chỉ còn cột d và e chưa cháy';
    if (L.law.robe) return s.mine ? `Quân mình đang giữ cà sa ở ${squareName(s.robe)}, đưa về sát Đường Tăng` : `Cà sa đang ở ${squareName(s.robe)}, trong tay Đen`;
    if (L.law.lives) return `${s.masked ? 'Ngộ Không đang cải trang, Đen không ăn được' : 'Ngộ Không đã lộ mặt'}. Bát Giới còn ${s.lives} mạng`;
    if (L.law.invite) return s.invite >= 0 ? `Đưa Ngộ Không tới ${squareName(s.invite)}. Gió thổi sau ${s.gustIn} nước` : s.target < 0 ? 'Đã bắt được Hoàng Phong' : s.lock ? `Hoàng Phong đứng im thêm ${s.lock} nước, ăn ngay!` : 'Hoàng Phong đã cử động lại, vẫn ăn được';
    if (L.law.wind) return `${go}. Gió thổi sau ${s.gustIn} nước`;
    if (L.law.weak) return s.wet.length ? `Lượt này phải đi quân ở ${s.wet.map(squareName).join(', ')}, không thì chìm` : `Đã có ${s.crossed} trên ${s.need} quân ở bờ bên kia`;
    if (L.law.friend) return `${go}. ${s.joined ? 'Sa Tăng đã về phe mình' : 'Đừng ăn Sa Tăng'}, còn ${s.magic} ô bè`;
    if (L.law.statues) return `${go}${s.stuck.length ? `. Đang bị trói: ${s.stuck.map(squareName).join(', ')}` : ''}`;
    if (L.law.sleeve) return `${go}. Tay áo phất sau ${s.sleeveIn} nước${s.out ? `, ${REAL[s.out]} về sau ${s.backIn} nước` : s.top >= 0 ? `, sẽ hút quân ở ${squareName(s.top)}` : ''}`;
    if (walk) return go;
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
        else if (e.t === 'flare') { audio.play('fire', { vol: 0.8 }); const dead = d.events.filter((x) => x.t === 'burn'); toast(`Lửa lan tới ${['cột a và h', 'cột b và g', 'cột c và f'][e.n - 1]}${dead.length ? `, thiêu ${dead.length} quân` : ''}.`, { ms: 4200 }); say('Lửa lan tới'); }
        else if (e.t === 'take') { audio.play('coin'); toast('Lấy được cà sa rồi, mang về sát Đường Tăng!', { ms: 4200 }); }
        else if (e.t === 'steal') { audio.play('error'); toast('Cà sa bị cướp lại rồi!', { warn: true, ms: 4200 }); }
        else if (e.t === 'unmask') { audio.play('monkey'); toast('Ngộ Không đã lộ mặt, từ giờ Đen ăn được ông.', { ms: 4600 }); }
        else if (e.t === 'respawn') toast(`Bát Giới còn 1 mạng, hiện lại ở ${squareName(e.sq)}.`, { ms: 4600 });
        else if (e.t === 'gust') toast(d.events.some((x) => x.t === 'blow') ? 'Gió nổi lên, quân Trắng bị đẩy lùi!' : 'Gió nổi lên nhưng không đẩy được ai.', { ms: 3600 });
        else if (e.t === 'invite') { audio.play('holy'); toast(`${L.by}: “${L.quote}”`, { ms: 5200 }); say('Gió đã tắt, Hoàng Phong đứng im 3 nước'); }
        else if (e.t === 'loose') toast('Hoàng Phong cử động lại được rồi.', { warn: true, ms: 4200 });
        else if (e.t === 'sink') { if (e.side === 0) toast(`${REAL[e.type]} của bạn chìm mất rồi.`, { warn: true, ms: 4200 }); }
        else if (e.t === 'join') { audio.play('holy'); toast(`${L.by}: “${L.quote}”`, { ms: 5200 }); say('Sa Tăng về phe Trắng'); }
        else if (e.t === 'tied') { audio.play('lock'); toast(e.pig ? `${L.by}: “${L.quote}”` : `Quân ở ${squareName(e.sq)} bị trói tới hết màn.`, { warn: true, ms: 4600 }); }
        else if (e.t === 'suck') { audio.play('gust'); toast(`${REAL[e.type]} bị hút vào tay áo, 3 nước nữa mới về.`, { ms: 4600 }); }
        else if (e.t === 'back') toast(`${REAL[e.type]} đã trở lại ở ${squareName(e.sq)}.`, { ms: 3600 });
        else if (e.t === 'fall') toast('Ngộ Không bị ăn. 6 lượt nữa phân thân sẽ hiện ra ở hàng 1.', { ms: 4600 });
        else if (e.t === 'clone') toast(`Phân thân khỉ hiện ra ở ${squareName(e.sq)}`);
      }
    } else if (t === 'rescue') toast(`Hết nước đi thường. Chỉ còn ${m.power.name} cứu được.`, { ms: 5200 }); else if ((t === 'state' || t === 'idle') && !m.running) { now(); if (m.armed && !armed) { told = true; toast(m.power.tip, { ms: 4600 }); } armed = m.armed; if (m.power && !told && t === 'state' && m.canArm) { told = true; toast(`Bấm ${m.power.name} để dùng thay một nước đi.`, { ms: 4600 }); } }
  });
  now(); return { el, draw: now, dispose: off };
}
