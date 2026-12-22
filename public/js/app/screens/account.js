// Tài khoản: đăng nhập, tạo tài khoản, khôi phục mật khẩu, hồ sơ người chơi, bảng xếp hạng.
import { h, fill, piece, btn, ib, choice, tabs, toast, dialog, confirmBox, copyText } from '../dom.js';
import { settings, profile, saveProfile, history, stats } from '../store.js';
import { THEMES, SETNAME, PIECE, SIDE } from '../data.js';
import { gameRow } from './replay.js';
import { nameField } from './online.js';
import { LEVEL_PIECE } from './home.js';
import { LEVELS } from '../../ai/engine.js';

let uid = 0;
const loading = (text) => h('.loading', { role: 'status' }, h('.spin'), h('p', {}, text));
const NAME_NOTE = '3 đến 20 ký tự: chữ không dấu, số, dấu chấm, gạch dưới'; const PASS_NOTE = 'Ít nhất 8 ký tự';

// Ô nhập có nhãn, ghi chú và chỗ báo lỗi. Ô mật khẩu có nút hiện chữ.
function field({ name, label, note = '', type = 'text', ...o }) {
  const id = `f${++uid}`; const inp = h('input.in', { id, name, type, 'aria-describedby': `${id}-n`, ...o }); const tip = h('small.note', { id: `${id}-n` }, note); const eye = type === 'password' && ib('eye', 'Hiện mật khẩu', () => { const on = inp.type === 'password'; inp.type = on ? 'text' : 'password'; eye.setAttribute('aria-label', on ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'); eye.title = eye.getAttribute('aria-label'); });
  return { name, inp, el: h('.f.fld', {}, h('label.lb', { for: id }, label), h('.wrap', {}, inp, eye), tip), get value() { return inp.value; }, error(t) { tip.textContent = t || note; tip.className = t ? 'err' : 'note'; inp.setAttribute('aria-invalid', t ? 'true' : 'false'); if (t) inp.focus(); } };
}
function form({ fields, submit, action, foot, check }) {
  const err = h('p.err', { role: 'alert' }); const b = btn(submit, null, { type: 'submit', cls: 'pri' });
  return h('form', { method: 'post', novalidate: true, onsubmit: async (e) => { e.preventDefault(); if (b.disabled) return; err.textContent = ''; for (const f of fields) f.error(''); const v = Object.fromEntries(fields.map((f) => [f.name, f.value])); const empty = fields.find((f) => !f.value.trim() && !f.inp.dataset.free); if (empty) { empty.error('Hãy điền ô này.'); return; } const bad = check?.(v); if (bad) { fields.find((f) => f.name === bad[0]).error(bad[1]); return; } b.disabled = true; try { await action(v); } catch (x) { const f = fields.find((y) => y.name === x.field); if (f) f.error(x.message); else err.textContent = x.message; } finally { b.disabled = false; } } }, fields.map((f) => f.el), err, b, foot);
}
const checkName = (v) => (/^[a-z0-9](?:[a-z0-9_.]{1,18})[a-z0-9]$/.test(v.trim().toLowerCase()) ? null : ['username', `Tên đăng nhập cần ${NAME_NOTE}.`]);
const checkPass = (v, k = 'password') => ([...v].length >= 8 ? null : [k, 'Mật khẩu cần ít nhất 8 ký tự.']);

// Mã khôi phục chỉ hiện đúng một lần, nên hộp này không tự đóng khi bấm ra ngoài.
const recoveryBox = (code, name, fresh) => dialog((close) => [h('h2', {}, 'Cất mã khôi phục'), h('p', {}, fresh ? `Chào ${name}, tài khoản của bạn đã sẵn sàng. ` : 'Mật khẩu mới đã có hiệu lực và đây là mã khôi phục mới. ', 'Chiếu Bí không hỏi email, nên mã này là cách duy nhất để lấy lại tài khoản khi quên mật khẩu.'), h('.code.rec', {}, h('b', {}, code), ib('copy', 'Sao chép mã khôi phục', () => copyText(code, 'Đã sao chép mã khôi phục'))), h('p.note', {}, 'Mã chỉ hiện lần này. Hãy chép vào sổ tay hoặc trình quản lý mật khẩu.'), btn('Mình đã cất mã', () => close(true), { cls: 'pri' })], { label: 'Mã khôi phục', closable: false });

// Hộp đăng nhập. Trả về true khi đã vào tài khoản.
export async function authDialog(app, first = 'vao') {
  const { net } = app; if (net?.kind !== 'server') { await needServer(app); return false; }
  const out = await dialog((close) => {
    const pane = h('.stack'); const user = (o) => field({ name: 'username', label: 'Tên đăng nhập', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', maxlength: '40', ...o });
    const forgot = () => { title.textContent = 'Lấy lại tài khoản'; bar.hidden = true; const f = [user(), field({ name: 'code', label: 'Mã khôi phục', note: '16 ký tự, bạn nhận lúc tạo tài khoản', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' }), field({ name: 'password', label: 'Mật khẩu mới', type: 'password', note: PASS_NOTE, autocomplete: 'new-password' })]; fill(pane, form({ fields: f, submit: 'Đặt mật khẩu mới', check: (v) => checkPass(v.password), action: async (v) => { const d = await net.recover(v); close({ code: d.recovery, name: d.user.name }); }, foot: h('button.lk', { type: 'button', onclick: () => draw('vao') }, 'Quay lại đăng nhập') })); f[0].inp.focus(); };
    const draw = (t) => {
      bar.hidden = false; title.textContent = t === 'vao' ? 'Đăng nhập' : 'Tạo tài khoản'; if (t === 'vao') { const f = [user(), field({ name: 'password', label: 'Mật khẩu', type: 'password', autocomplete: 'current-password' })]; fill(pane, form({ fields: f, submit: 'Đăng nhập', action: async (v) => { const d = await net.login(v); toast(`Chào ${d.user.name}`); close(true); }, foot: h('button.lk', { type: 'button', onclick: forgot }, 'Quên mật khẩu') })); return; }
      const nick = field({ name: 'name', label: 'Tên hiển thị', note: 'Tên đối thủ nhìn thấy, đổi lúc nào cũng được', value: profile.name, maxlength: '20', autocomplete: 'nickname', data: { free: '1' } });
      fill(pane, form({ fields: [user({ note: NAME_NOTE, maxlength: '20' }), nick, field({ name: 'password', label: 'Mật khẩu', type: 'password', note: PASS_NOTE, autocomplete: 'new-password' })], submit: 'Tạo tài khoản', check: (v) => checkName(v.username) ?? checkPass(v.password), action: async (v) => { const d = await net.register({ ...v, avatar: profile.avatar }); close({ code: d.recovery, name: d.user.name, fresh: true }); } }));
    };
    const title = h('h2', {}); const bar = tabs([['vao', 'Đăng nhập'], ['moi', 'Tạo tài khoản']], first, draw, 'Đăng nhập hoặc tạo tài khoản'); draw(first); return [title, bar, pane];
  }, { label: 'Tài khoản', onopen: (d) => d.querySelector('input')?.setAttribute('autofocus', '') });
  if (out?.code) await recoveryBox(out.code, out.name, out.fresh); return Boolean(out);
}
const needServer = (app) => dialog((close) => [h('h2', {}, 'Tài khoản cần máy chủ'), h('p', {}, 'Bản bạn đang mở chạy trọn trong trình duyệt nên không giữ mật khẩu. Tên, hình đại diện và các ván của bạn được lưu ngay trên máy này.'), h('p.dim', {}, 'Đăng ký, đăng nhập, bạn bè và bảng xếp hạng Elo có trong bản chạy bằng máy chủ đi kèm trò chơi.'), h('.row', {}, btn('Sửa tên và hình', () => { close(); editProfile(app); }, { cls: 'pri' }), btn('Đã hiểu', () => close()))], { label: 'Tài khoản cần máy chủ' });

// ---------- Sửa hồ sơ ----------
const ORDER = [6, 5, 4, 3, 2, 1];
const avatarGrid = (value, onchange) => choice({ legend: 'Hình đại diện', cls: 'avs', value: value.join(), onchange: (v) => { const [s, t, c] = v.split(','); onchange([s, Number(t), Number(c)]); }, options: THEMES.flatMap((s) => [0, 1].flatMap((c) => ORDER.map((t) => ({ value: [s, t, c].join(), aria: `${PIECE[t]} ${SIDE[c].toLowerCase()}, bộ ${SETNAME[s]}`, art: piece(s, t, c) })))) });
async function editProfile(app) {
  const u = app.user; let av = u?.avatar ?? profile.avatar; const ok = await dialog((close) => { const f = field({ name: 'name', label: 'Tên hiển thị', value: u?.name ?? profile.name, placeholder: 'Khách', maxlength: '20', autocomplete: 'nickname', data: { free: '1' } }); return [h('h2', {}, 'Tên và hình đại diện'), form({ fields: [f], submit: 'Lưu', action: async (v) => { const name = v.name.trim(); if (u) await app.net.saveProfile({ name, avatar: av }); saveProfile({ name: name || profile.name, avatar: av }); if (!u) { if (app.net?.kind === 'server') app.net.hello(); else app.net?.show?.(); } close(true); }, foot: null }), avatarGrid(av, (v) => { av = v; })]; }, { label: 'Tên và hình đại diện', cls: 'wide edit' });
  if (ok) { app.drawCorner(); toast('Đã lưu hồ sơ'); if (/^ho-so/.test(app.path ?? '')) app.open(app.path); }
}
const passBox = (app) => dialog((close) => [h('h2', {}, 'Đổi mật khẩu'), form({ fields: [field({ name: 'old', label: 'Mật khẩu hiện tại', type: 'password', autocomplete: 'current-password' }), field({ name: 'password', label: 'Mật khẩu mới', type: 'password', note: PASS_NOTE, autocomplete: 'new-password' })], submit: 'Đổi mật khẩu', check: (v) => checkPass(v.password), action: async (v) => { await app.net.password(v); close(); toast('Đã đổi mật khẩu. Các thiết bị khác đã bị đăng xuất.'); } })], { label: 'Đổi mật khẩu' });
const dropBox = (app) => dialog((close) => [h('h2', {}, 'Xóa tài khoản?'), h('p', {}, 'Hồ sơ, điểm Elo và danh sách bạn bè sẽ bị xóa ngay và không lấy lại được. Các ván đã đấu vẫn còn trong lịch sử của đối thủ.'), form({ fields: [field({ name: 'password', label: 'Nhập mật khẩu để xác nhận', type: 'password', autocomplete: 'current-password' })], submit: 'Xóa tài khoản', action: async (v) => { await app.net.remove(v.password); close(); toast('Đã xóa tài khoản'); app.go(''); } })], { label: 'Xóa tài khoản' });

// ---------- Hồ sơ ----------
const box = (n, t, cls = '') => h('div', { class: cls }, h('b', {}, n), h('span', {}, t));
const who = (u, sub, edit) => h('.who', {}, edit ? h('button', { type: 'button', 'aria-label': 'Đổi tên và hình đại diện', onclick: edit }, piece(...u.avatar)) : piece(...u.avatar), h('div', {}, h('h2', {}, u.name), sub.filter(Boolean).map((t) => h('p.dim', {}, t))));
const month = (t) => { const d = new Date(t); return `tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`; };
export function account(app, name) {
  const { net } = app; const server = net?.kind === 'server'; const mine = !name || name === app.user?.username; const body = h('.stack');
  const local = () => { const s = stats(); const list = history(); fill(body, who({ name: profile.name || 'Khách', avatar: profile.avatar }, ['Hồ sơ lưu trên máy này'], () => editProfile(app)), nameField(app, { label: 'Tên hiển thị' }), h('.stats', {}, box(s.total, 'Đã chơi'), box(s.win, 'Thắng'), box(s.draw, 'Hòa'), box(s.loss, 'Thua')), server ? h('.empty', {}, h('p', {}, 'Tạo tài khoản để có điểm Elo, danh sách bạn bè và giữ lịch sử ván trên mọi thiết bị.'), h('.row', {}, btn('Tạo tài khoản', () => app.auth('moi'), { cls: 'sm pri' }), btn('Đăng nhập', () => app.auth('vao'), { cls: 'sm' }))) : app.netReady && h('.empty', {}, h('p', {}, 'Tài khoản có mật khẩu, bạn bè và Elo chỉ có trong bản chạy bằng máy chủ. Bản này lưu hồ sơ trong trình duyệt.')), h('.row', {}, btn('Đổi hình đại diện', () => editProfile(app), { ic: 'user' }), btn('Thành tích với máy', () => app.go('xep-hang'), { ic: 'cup' })), h('.f', {}, h('b.lb', {}, 'Ván gần đây'), h('.items', {}, list.length ? list.slice(0, 12).map((g) => gameRow(app, g)) : h('.empty', {}, 'Chưa có ván nào. Chơi xong một ván, nó sẽ nằm ở đây.')))); };
  const load = async () => {
    if (!server || (!app.user && mine)) { if (!mine) { fill(body, h('p', {}, 'Hồ sơ người chơi khác chỉ xem được trong bản chạy bằng máy chủ.')); return; } local(); return; } if (!body.children.length) fill(body, loading('Đang tải hồ sơ'));
    let d; try { d = await net.player(name ?? app.user.username); } catch (e) { fill(body, h('p', {}, e.message), btn('Thử lại', load, { ic: 'again' })); return; } const u = d.user; const act = async (action, text) => { try { await net.friend(u.username, action); if (text) toast(text); load(); } catch (e) { toast(e.message, { warn: true }); } };
    const link = { none: () => btn('Kết bạn', () => act('add', 'Đã gửi lời mời kết bạn'), { cls: 'pri', ic: 'plus' }), sent: () => btn('Hủy lời mời kết bạn', () => act('remove')), asked: () => btn('Nhận lời kết bạn', () => act('add', 'Hai bạn đã là bạn bè'), { cls: 'pri', ic: 'check' }), friend: () => btn('Hủy kết bạn', async () => { if (await confirmBox('Hủy kết bạn?', `${u.name} sẽ không còn trong danh sách bạn bè của bạn.`, 'Hủy kết bạn', { no: 'Giữ lại' })) act('remove'); }) }[d.link];
    fill(body, who(u, [`Tên đăng nhập: ${u.username}`, u.rank ? `Hạng ${u.rank} toàn máy chủ, cao nhất ${u.peak} Elo` : 'Chưa có ván tính điểm', `Tham gia từ ${month(u.since)}`], mine ? () => editProfile(app) : null), h('.stats', {}, box(u.rating, 'Elo'), box(u.wins, 'Thắng'), box(u.draws, 'Hòa'), box(u.losses, 'Thua')), link && h('.row', {}, link()),
      h('.f', {}, h('b.lb', {}, 'Ván gần đây'), h('.items', {}, d.games.length ? d.games.map((g) => gameRow(app, g)) : h('.empty', {}, mine ? h('p', {}, 'Chưa có ván online nào.') : 'Người này chưa đấu ván online nào.', mine && btn('Chơi online', () => app.go('online'), { cls: 'sm pri' })))),
      mine && h('.row', {}, btn('Sửa tên và hình', () => editProfile(app), { ic: 'user' }), btn('Đổi mật khẩu', () => passBox(app), { ic: 'lock' }), btn('Đăng xuất', async () => { try { await net.logout(); toast('Đã đăng xuất'); app.go(''); } catch (e) { toast(e.message, { warn: true }); } }, { ic: 'exit' })), mine && h('button.lk', { type: 'button', onclick: () => dropBox(app) }, 'Xóa tài khoản'));
  };
  return { title: mine ? 'Hồ sơ' : 'Hồ sơ người chơi', cls: 'mid', back: '', strip: false, body, shown: load, onNet: (t) => { if (t === 'ready' || t === 'user') app.open(app.path); } };
}

// ---------- Xếp hạng ----------
export function ranking(app) {
  const server = app.net?.kind === 'server'; const pane = h('.stack'); let tab = server ? 'elo' : 'may';
  const versus = () => { const rows = LEVELS.map((l) => { const s = { l, w: 0, d: 0, x: 0 }; for (const g of history()) if (g.mode === 'ai' && g.level === l.id && (g.me === 0 || g.me === 1)) { if (g.result === '1/2-1/2') s.d++; else if ((g.result === '1-0') === (g.me === 0)) s.w++; else s.x++; } return s; }); const top = rows.filter((r) => r.w).at(-1);
    fill(pane, h('p.dim', {}, top ? `Bạn đã hạ tới cấp ${top.l.id}, ${top.l.name}. Số liệu tính trên 80 ván gần nhất ở máy này.` : 'Bạn chưa thắng máy ván nào. Hãy thử từ cấp Tập sự.'), h('table.tbl', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Đối thủ'), h('th.r', {}, 'Thắng'), h('th.r', {}, 'Hòa'), h('th.r', {}, 'Thua'))), h('tbody', {}, rows.map((r, i) => h('tr', { class: r.w ? 'won' : '' }, h('td', {}, piece(settings.set, LEVEL_PIECE[i], i ? 1 : 0), `${r.l.id}. ${r.l.name}`), h('td.r', {}, r.w), h('td.r', {}, r.d), h('td.r', {}, r.x))))), btn('Chơi với máy', () => app.go('may'), { cls: 'pri' })); };
  const elo = async () => {
    if (!pane.children.length) fill(pane, loading('Đang tải bảng xếp hạng')); let d; try { d = await app.net.top(); } catch (e) { if (tab === 'elo') fill(pane, h('p', {}, e.message), btn('Thử lại', elo, { ic: 'again' })); return; } if (tab !== 'elo') return; const me = app.user?.username; const row = (u, n) => h('tr', { class: u.username === me ? 'me' : '' }, h('td.r', {}, n), h('td', {}, h('button.pl', { type: 'button', onclick: () => app.go(`ho-so/${u.username}`) }, piece(...u.avatar), h('span', {}, u.name))), h('td.r', {}, h('b', {}, u.rating)), h('td.r', {}, u.wins), h('td.r.hide-m', {}, u.draws), h('td.r.hide-m', {}, u.losses));
    fill(pane, d.list.length ? h('table.tbl', {}, h('thead', {}, h('tr', {}, h('th.r', {}, 'Hạng'), h('th', {}, 'Người chơi'), h('th.r', {}, 'Elo'), h('th.r', {}, 'Thắng'), h('th.r.hide-m', {}, 'Hòa'), h('th.r.hide-m', {}, 'Thua'))), h('tbody', {}, d.list.map((u, i) => row(u, i + 1)), d.me && !d.list.some((u) => u.username === me) && row(d.me, d.me.rank))) : h('.empty', {}, h('p', {}, 'Chưa ai có tên trên bảng. Ván tính điểm đầu tiên giữa hai tài khoản sẽ mở bảng xếp hạng.'), btn('Chơi online', () => app.go('online'), { cls: 'sm pri' })), !app.user && d.list.length > 0 && h('.empty', {}, h('p', {}, 'Đăng nhập để ván đấu của bạn được tính điểm.'), h('.row', {}, btn('Tạo tài khoản', () => app.auth('moi'), { cls: 'sm pri' }), btn('Đăng nhập', () => app.auth('vao'), { cls: 'sm' }))));
  };
  const draw = () => { fill(pane); if (tab === 'elo') elo(); else versus(); };
  return { title: 'Xếp hạng', cls: 'mid', back: '', strip: false, body: [server && tabs([['elo', 'Elo online'], ['may', 'Thành tích với máy']], tab, (v) => { tab = v; draw(); }, 'Loại bảng'), pane], shown: draw, onNet: (t) => { if (t === 'ready' || t === 'user') app.open(app.path); } };
}
