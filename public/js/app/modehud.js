// Khung giao diện riêng của chế độ trong ván: chọn khung theo chế độ, và bảng điểm của Giữ Thành Phố.
import { h, fill, btn, ib, icon, dialog, toast, say } from './dom.js';
import { glyph } from './art.js';
import { SIDE } from './data.js';
import { settings } from './store.js';
import { SETS } from '../scene/sets.js';
import { squarePos } from '../scene/pieces.js';
import { audio } from '../audio/index.js';
import { CLUSTERS, RULES } from '../modes/sieuanhhung.js';
import { journeyPanel, journeyScore, lawBody } from './modehud-tayduky.js';
import { trialPanel } from './modehud-nan81.js';

const at = (c) => CLUSTERS[c].squares.map((s) => 'abcdefgh'[s & 7] + ((s >> 4) + 1)).join(', ');
const POWERS = [[4, 'Xe', 'Trượt xuyên qua đúng 1 quân, được ăn quân'], [2, 'Mã', 'Nhảy xa hơn: 3 ô rồi rẽ 1 ô, được ăn quân'], [5, 'Hậu', 'Nhảy một nước như Mã, được ăn quân'], [3, 'Tượng', 'Bước 1 ô ngang hoặc dọc vào ô trống'], [1, 'Tốt', 'Bước chéo lên 1 ô trống, không vào hàng cuối']];
export const powerList = () => h('ul.powers', {}, POWERS.map(([t, n, text]) => h('li', {}, glyph(t, 0, 26), h('b', {}, n), h('span', {}, text))));
const cityLaw = () => [
  h('h3', {}, 'Ghi điểm'), h('p', {}, `Cuối lượt của bạn, nếu bạn có nhiều quân hơn địch trên 4 trạm đang sáng thì được 1 điểm. Vua tính là 2 quân. Ăn Tốt được 1 điểm, ăn quân khác được 2 điểm. Đen bắt đầu với ${RULES.black} điểm vì đi sau.`),
  h('h3', {}, 'Trạm'), h('p', {}, `Trung tâm là ${at(0)}. Hai cánh là ${at(1)}. Trắng đi rồi Đen đi tính là 2 lượt, cứ ${RULES.period} lượt thì đổi cụm.`),
  h('h3', {}, 'Năng lực'), h('p', {}, `Mỗi khi điểm chạm 5, 10, 15, 20, 25 bạn có thêm 1 lượt năng lực, giữ tối đa ${RULES.hold}. Dùng năng lực thay cho nước đi thường. Vua không có năng lực.`), powerList(), h('p', {}, 'Năng lực không tạo ra chiếu, nhưng dùng được để thoát chiếu.')];
const LAWS = { sieuanhhung: cityLaw, tayduky: lawBody };
export const rulesDialog = (rules, { ok = 'Đã hiểu' } = {}) => dialog((close) => [h('h2', {}, rules.name), h('.citylaw.txt', {}, h('ol', {}, rules.about.map((t) => h('li', {}, t))), LAWS[rules.id]()), btn(ok, () => close(), { cls: 'pri', autofocus: true })], { label: `Luật ${rules.name}`, cls: 'wide' });

export const modePanel = (app, m) => (m.rules.id === 'nan81' ? trialPanel(app, m) : m.rules.id === 'tayduky' ? journeyPanel(app, m, () => rulesDialog(m.rules)) : cityPanel(app, m));
function cityPanel(app, m) {
  const fx = () => (SETS[settings.set] ?? SETS.sieuanhhung).fx; const rows = [0, 1].map((c) => {
    const num = h('b.num'); const fillEl = h('i'); const bolts = h('.bolts'); const bar = h('.bar', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': RULES.goal, 'aria-label': `Điểm của ${SIDE[c]}` }, fillEl, Array.from({ length: RULES.goal / RULES.step - 1 }, (_, i) => h('s', { style: { left: `${((i + 1) * 100 * RULES.step) / RULES.goal}%` } })));
    return { el: h('.side', { style: { '--c': fx()[c] } }, h('span', {}, SIDE[c]), bar, num, bolts), num, fill: fillEl, bolts, bar };
  });
  const name = h('b'); const left = h('small'); const pips = h('.pips', { 'aria-hidden': 'true' }, Array.from({ length: RULES.period }, () => h('i'))); const why = h('p.why', { 'aria-live': 'polite' }); const box = h('.sides');
  const el = h('.face.city', { 'aria-label': m.rules.name }, h('.top', {}, h('div', {}, name, left), ib('book', 'Xem luật', () => rulesDialog(m.rules))), pips, box, why); let told = false;
  const draw = (s, info) => {
    name.textContent = `${CLUSTERS[s.lit].name} đang sáng`; const over = m.over && m.live; left.textContent = over ? 'Ván đã kết thúc' : `${s.left} lượt nữa chuyển sang ${CLUSTERS[s.next].name.toLowerCase()}`; el.classList.toggle('soon', s.left <= 3 && !over); [...pips.children].forEach((p, i) => p.classList.toggle('on', i < s.left));
    fill(box, [m.side ^ 1, m.side].map((c) => rows[c].el));
    rows.forEach((r, c) => { r.el.style.setProperty('--c', fx()[c]); r.num.textContent = s.score[c]; r.fill.style.width = `${Math.min(100, (s.score[c] * 100) / RULES.goal)}%`; r.bar.setAttribute('aria-valuenow', Math.min(RULES.goal, s.score[c])); r.el.classList.toggle('hold', s.held[c] > s.held[c ^ 1]); fill(r.bolts, Array.from({ length: RULES.hold }, (_, i) => { const b = icon('bolt', 17); if (i < s.charges[c]) b.classList.add('on'); return b; })); r.bolts.setAttribute('aria-label', `${s.charges[c]} lượt năng lực`); });
    const last = info ?? (m.viewGame ?? m.game).history.at(-1); const pts = last?.events.filter((e) => e.t === 'score') ?? []; const sum = pts.reduce((a, e) => a + e.by, 0);
    why.textContent = !last ? 'Đông quân hơn trên trạm sáng: +1 mỗi lượt' : sum ? `${SIDE[last.color]} +${sum}: ${pts.map((e) => (e.why === 'take' ? `ăn quân ${e.by}` : 'giữ trạm 1')).join(', ')}` : `${SIDE[last.color]} chưa ghi điểm lượt này`;
  };
  // Số điểm bay lên từ ô vừa ghi điểm.
  const pop = (info) => {
    const sum = info.events.filter((e) => e.t === 'score').reduce((a, e) => a + e.by, 0); if (!sum || document.hidden) return; const st = m.world.stage; const [x, z] = squarePos(info.to); const [u, v] = st.project([x, 1.5, z]); const p = h('.pop.num', { 'aria-hidden': 'true', style: { left: `${u * 100}%`, top: `${(1 - v) * 100}%`, '--c': fx()[info.color] } }, `+${sum}`); hudEl().append(p); setTimeout(() => p.remove(), 1300);
    const r = rows[info.color].el; r.classList.remove('up'); void r.offsetWidth; r.classList.add('up');
  };
  const hudEl = () => el.closest('.hud') ?? document.getElementById('ui'); const now = () => draw((m.viewGame ?? m.game).state());
  const off = m.on((t, d) => {
    if (t === 'shown') {
      if (!m.live) return; draw(d.state, d); pop(d); for (const e of d.events) {
        if (e.t === 'charge') { audio.play('magic', { vol: 0.5 }); if (!told && m.mine(e.side)) { told = true; toast('Bạn có 1 lượt năng lực. Bấm nút Năng lực để dùng.', { ms: 5200 }); } }
        else if (e.t === 'swap' && !m.game.ended) { audio.play('scan', { vol: 0.8 }); toast(`${CLUSTERS[e.lit].name} đã sáng: ${at(e.lit)}`); say(`${CLUSTERS[e.lit].name} đã sáng`); }
      }
    } else if (t === 'rescue') toast('Hết nước đi thường. Chỉ còn năng lực cứu được bạn.', { ms: 5200 }); else if ((t === 'state' || t === 'idle') && !m.running) now();
  });
  now(); return { el, draw: now, dispose: off };
}
// Tỉ số cuối ván cho hộp kết quả.
export const finalScore = (m) => { if (m.rules.id === 'tayduky') return journeyScore(m); const [a, b] = m.game.pos.score; return h('p.final.num', { 'aria-label': `Trắng ${a} điểm, Đen ${b} điểm` }, h('span', {}, SIDE[0]), h('b', {}, a), h('b', {}, b), h('span', {}, SIDE[1])); };
