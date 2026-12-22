// Khung giao diện của chế độ Thỉnh Kinh: quãng đường của Đường Tăng, lượt mây, Tiểu yêu, thanh chọn ô gọi yêu.
import { h, fill, btn, ib, icon, toast, say } from './dom.js';
import { glyph } from './art.js';
import { squareName } from '../chess/core.js';
import { RULES } from '../modes/tayduky.js';
import { audio } from '../audio/index.js';

export const lawBody = () => [
  h('h3', {}, 'Đường Tăng và Ngộ Không'), h('p', {}, 'Đường Tăng là Vua Trắng, có hào quang vàng. Ngộ Không là Hậu Trắng ở d1, có mây bay quanh. Hậu phong cấp không phải Ngộ Không.'),
  h('h3', {}, 'Cân đẩu vân'), h('p', {}, `Ngộ Không có ${RULES.clouds} lượt cả ván, dùng thay nước đi thường để bay tới bất kỳ ô trống nào. Không ăn quân, không được chiếu Vua Đen, và Đường Tăng phải an toàn sau khi bay.`),
  h('h3', {}, 'Phân thân khỉ'), h('p', {}, `Ngộ Không bị ăn thì ${RULES.clone} lượt sau một Mã Trắng hiện ra ở d1. Nếu d1 có quân, Mã hiện ở ô trống đầu tiên trong c1, e1, b1, f1, a1, g1, h1. Chỉ một lần, và các lượt mây còn lại mất hết.`),
  h('h3', {}, 'Yêu quái chặn đường'), h('p', {}, `Ở lượt thứ 12, 24, 36, 48, Đen đi xong thì chọn 1 ô trống ở hàng 7 để gọi Tiểu yêu. Tiểu yêu đi như Tốt Đen. Không được gọi vào ô chiếu ngay Đường Tăng. Hàng 7 hết chỗ thì lần đó mất. Trắng đi rồi Đen đi tính là 2 lượt.`),
  h('h3', {}, 'Thắng thua'), h('p', {}, 'Trắng thắng khi Đường Tăng bước lên hàng 8, hoặc khi chiếu hết. Đen chỉ thắng bằng chiếu hết. Hết nước đi, lặp thế cờ 3 lần hoặc 50 nước thì hòa như cờ thường.'),
  h('h3', {}, 'Chia yêu'), h('p', {}, `Hai người chơi với nhau thì một người chọn số Tiểu yêu từ 0 tới ${RULES.maxImps}, người kia chọn cầm Trắng hay Đen.`)];

export function journeyPanel(app, m, openRules) {
  const name = h('b'); const note = h('small'); const road = h('.road', { role: 'img' }, Array.from({ length: 8 }, () => h('i'))); const clouds = h('.bag'); const imps = h('.bag'); const why = h('p.why', { 'aria-live': 'polite' });
  const el = h('.face.city.jour', { 'aria-label': m.rules.name }, h('.top', {}, h('div', {}, name, note), ib('book', 'Xem luật', openRules)), road, h('.kits', {}, clouds, imps), why); let told = false; let warned = false;
  const bar = h('.face.dropbar', { role: 'group', 'aria-label': 'Chọn ô gọi Tiểu yêu' }); bar.hidden = true;
  const hudEl = () => el.closest('.hud') ?? document.getElementById('ui');
  const drawBar = () => {
    const d = m.dropping; const was = bar.hidden; bar.hidden = !d; if (!d) return; if (!bar.isConnected) hudEl().append(bar);
    fill(bar, h('b', {}, 'Chọn ô gọi Tiểu yêu'), h('.sqs', {}, [...d.squares.keys()].sort((a, b) => (m.side ? b - a : a - b)).map((s) => h('button', { type: 'button', onclick: () => m.dropAt(s) }, glyph(1, 1, 20), squareName(s)))), btn('Đi nước khác', () => m.cancelDrop(), { cls: 'sm' })); if (was) say('Chọn ô ở hàng 7 để gọi Tiểu yêu');
  };
  const draw = (s) => {
    const over = m.over && m.live; const rank = 7 - s.steps; name.textContent = over && m.game.ended.reason === 'arrive' ? 'Đường Tăng đã tới đích' : s.steps ? `Đường Tăng còn ${s.steps} hàng` : 'Đường Tăng đã tới đích';
    note.textContent = over ? 'Ván đã kết thúc' : s.dropDue ? 'Nước này Đen gọi Tiểu yêu' : s.left ? `${s.next} lượt nữa có Tiểu yêu` : 'Không còn Tiểu yêu nào'; el.classList.toggle('soon', !over && (s.dropDue || (s.next > 0 && s.next <= 3)));
    [...road.children].forEach((x, i) => { x.className = i === rank ? 'at' : i < rank ? 'on' : ''; }); road.setAttribute('aria-label', `Đường Tăng ở hàng ${rank + 1} trên 8`);
    fill(clouds, h('span', {}, 'Mây'), Array.from({ length: RULES.clouds }, (_, i) => { const c = icon('cloud', 20); if (i < s.clouds) c.classList.add('on'); return c; })); clouds.setAttribute('aria-label', `Còn ${s.clouds} lượt cân đẩu vân`);
    fill(imps, h('span', {}, 'Yêu'), s.imps ? Array.from({ length: s.imps }, (_, i) => { const g = glyph(1, 1, s.imps > 5 ? 17 : 20); if (i < s.left) g.classList.add('on'); return g; }) : h('span', {}, 'không có')); imps.setAttribute('aria-label', `Còn ${s.left} Tiểu yêu chưa gọi`);
    const last = (m.viewGame ?? m.game).history.at(-1); const ev = (t) => last?.events.find((e) => e.t === t);
    why.textContent = s.clone ? `Phân thân về ${s.cloneAt >= 0 ? squareName(s.cloneAt) : 'hàng 1'} sau ${s.clone} lượt` : ev('clone') ? `Phân thân đã hiện ở ${squareName(ev('clone').sq)}` : ev('imp') ? `Tiểu yêu đã hiện ở ${squareName(ev('imp').sq)}` : s.monkey >= 0 ? (s.clouds ? `Ngộ Không ở ${squareName(s.monkey)}, còn ${s.clouds} lượt bay` : `Ngộ Không ở ${squareName(s.monkey)}, đã hết mây`) : 'Ngộ Không không còn trên bàn';
    if (s.dropDue && !warned && m.live && !m.over && m.mode !== 'view' && m.mine(1)) { warned = true; toast('Nước này được gọi Tiểu yêu: đi xong, chọn 1 ô sáng ở hàng 7.', { ms: 3800 }); } drawBar();
  };
  const now = () => draw((m.viewGame ?? m.game).state());
  const off = m.on((t, d) => {
    if (t === 'shown') {
      if (!m.live) return; draw(d.state); for (const e of d.events) {
        if (e.t === 'fall') { toast(d.state.clone ? `Ngộ Không bị ăn. ${RULES.clone} lượt nữa phân thân sẽ hiện ra.` : 'Ngộ Không bị ăn.', { ms: 4600 }); say('Ngộ Không bị ăn'); }
        else if (e.t === 'clone') { toast(`Phân thân khỉ hiện ra ở ${squareName(e.sq)}`); say(`Phân thân hiện ở ${squareName(e.sq)}`); }
        else if (e.t === 'imp') say(`Tiểu yêu hiện ở ${squareName(e.sq)}`);
        else if (e.t === 'step' && e.steps === 1 && !m.over) { audio.play('bell', { vol: 0.6 }); toast('Đường Tăng chỉ còn 1 hàng nữa là tới đích!'); }
      }
    } else if (t === 'rescue') toast('Hết nước đi thường. Ngộ Không phải cưỡi mây về cứu.', { ms: 5200 }); else if (t === 'drop') drawBar(); else if ((t === 'state' || t === 'idle') && !m.running) { now(); if (m.armed) told = true; if (!told && t === 'state' && m.canArm && m.game.history.length >= 2) { told = true; toast('Bấm Cân đẩu vân để Ngộ Không bay tới ô trống bất kỳ.', { ms: 5200 }); } }
  });
  now(); return { el, draw: now, dispose: () => { off(); bar.remove(); } };
}
export const journeyScore = (m) => { const s = m.game.state(); const H = m.game.history; return h('p.dim', {}, m.game.ended.reason === 'arrive' ? `Dùng ${H.filter((x) => x.power).length} lượt mây, gặp ${H.filter((x) => x.drop >= 0).length} Tiểu yêu` : `Đường Tăng dừng ở hàng ${8 - s.steps}, cách đích ${s.steps} hàng`); };
