// Chơi online: mời bạn bằng mã phòng, tìm đối thủ, phòng chờ, ván đấu trực tuyến, trò chuyện, đấu lại.
import { h, fill, put, piece, btn, ib, icon, toggle, tabs, toast, copyText, shareTag, IN_CLAUDE } from '../dom.js';
import { settings, change, profile, saveProfile, addGame } from '../store.js';
import { TIMES, SIDE, timeName } from '../data.js';
import { Match } from '../match.js';
import { EMOTES, cleanCode } from '../../net/base.js';
import { hud, resultDialog, boardKeys } from './play.js';
import { colorChoice, timeChoice } from './home.js';
import { audio } from '../../audio/index.js';
import { wait } from '../world.js';

const loading = (text) => h('.loading', { role: 'status' }, h('.spin'), h('p', {}, text));
const enter = (app, code) => { app.entering = code; app.go(`phong/${code}`); };
const show = (app, s) => { app.screen = s; app.render(s); };

// Ô đặt tên cho khách chưa có tài khoản.
export function nameField(app, { label = 'Tên của bạn trong ván', focus = false } = {}) {
  let t; const keep = (v) => { saveProfile({ name: v.trim().slice(0, 20) }); app.drawCorner(); clearTimeout(t); t = setTimeout(() => (app.net?.kind === 'server' ? app.net.hello() : app.net?.show?.()), 400); };
  return h('label.f', {}, h('span.lb', {}, label), h('input.in', { value: profile.name, placeholder: 'Khách', maxlength: '20', autocomplete: 'nickname', autofocus: focus, oninput: (e) => keep(e.target.value) }));
}
const noServer = (app) => ({ title: 'Chơi online', cls: 'half', back: '', body: [h('p', {}, IN_CLAUDE ? 'Chưa nối được vào phòng chung của trang này.' : 'Trang này đang chạy dưới dạng tệp tĩnh nên chưa có máy chủ để nối hai người chơi với nhau.'), h('p.dim', {}, IN_CLAUDE ? 'Chơi online ở đây cần đăng nhập Claude và được chủ trang mời đích danh. Mở bằng link công khai thì chỉ chơi được với máy, hai người một máy và cờ thế.' : 'Muốn chơi online, hãy chạy máy chủ đi kèm trò chơi (npm start) rồi mở địa chỉ nó in ra. Hướng dẫn nằm trong tệp README.'), h('.row', {}, btn('Chơi với máy', () => app.go('may'), { cls: 'pri' }), btn('Hai người một máy', () => app.go('doi')))], onNet: () => app.open(app.path) });

// ---------- Màn chọn cách chơi ----------
export function online(app) {
  const o = { tab: 'ban', ...settings.online }; const keep = () => change({ online: { ...o } }); const pane = h('.stack'); const root = h('.stack'); let find = null; let timer = 0; const count = h('span'); const crowd = h('.items'); let friends = null;
  const drawCount = () => { const n = app.net?.online ?? 1; count.textContent = n > 1 ? `${n} người đang trực tuyến` : 'Hiện chỉ có bạn trực tuyến'; };
  const make = async (b, then) => { b.disabled = true; try { const r = await app.net.create({ time: o.time, color: o.color, rated: o.rated && Boolean(app.user) }); then?.(r); enter(app, r.code); } catch (e) { b.disabled = false; failure(app, e); } };
  const codeForm = () => { const inp = h('input.in.codein', { placeholder: 'Mã 6 ký tự', maxlength: '8', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Mã phòng', oninput: () => { inp.value = cleanCode(inp.value); } }); return h('form.f', { onsubmit: (e) => { e.preventDefault(); const c = cleanCode(inp.value); if (c.length < 6) { toast('Mã phòng gồm 6 chữ và số'); inp.focus(); return; } enter(app, c); } }, h('b.lb', {}, 'Vào phòng của bạn bè'), h('.join', {}, inp, btn('Vào phòng', null, { type: 'submit' }))); };
  const rated = () => (app.user ? toggle({ label: 'Tính điểm Elo', note: 'Cả hai bên phải đăng nhập', value: o.rated, onchange: (v) => { o.rated = v; keep(); } }) : null);

  // Mời bạn: tạo phòng, nhập mã, danh sách bạn bè hoặc người đang mở cùng trang.
  const withFriend = () => {
    const peers = app.net.kind === 'room'; const go = btn('Tạo phòng', () => make(go), { cls: 'pri big' }); friends = null;
    if (!peers && app.user) friends = friendsBox(app, { act: (f, b) => make(b, () => app.net.invite(f.username)) }); if (peers) drawCrowd();
    fill(pane, app.user ? null : nameField(app), timeChoice(o.time, (v) => { o.time = v; keep(); }), colorChoice(o.color, (v) => { o.color = v; keep(); }), peers ? null : rated(), go, codeForm(), peers ? h('.f', {}, h('b.lb', {}, 'Đang mở trang này cùng bạn'), crowd, h('p.note', {}, 'Muốn đấu với bạn bè, hãy mời đích danh họ vào trang này rồi gửi mã phòng. Người chỉ có link công khai chưa vào phòng được.'), shareTag(btn('Mời bạn bè vào trang', null, { ic: 'link' }))) : friends ? friends.el : signup(app));
  };
  const drawCrowd = () => { const list = app.net?.people ?? []; fill(crowd, list.length ? list.slice(0, 20).map((p) => h('.it', {}, piece(...p.avatar), h('span', {}, h('b', {}, p.name), h('small', {}, p.mine ? 'Tab khác của bạn' : p.busy ? 'Đang trong ván' : 'Đang rảnh')), p.busy ? h('span') : (() => { const b = btn('Thách đấu', () => make(b, () => app.net.invite(p.key)), { cls: 'sm' }); return b; })())) : h('.empty', {}, 'Chưa có ai khác. Khi bạn bè mở trang này, tên họ sẽ hiện ở đây.')); };
  // Tìm đối thủ: chọn thời gian rồi chờ máy chủ ghép.
  const withAnyone = () => { friends = null; fill(pane, app.user ? null : nameField(app), timeChoice(o.time, (v) => { o.time = v; keep(); }), rated(), btn('Tìm đối thủ', () => search(), { cls: 'pri big' }), h('p.note', {}, count, app.user ? '. Máy chủ ưu tiên người có Elo gần bạn.' : '. Đăng nhập để ván đấu được tính điểm.')); };
  const search = () => { find = Date.now(); app.net.quick({ time: o.time, rated: o.rated && Boolean(app.user) }); clearInterval(timer); timer = setInterval(drawFind, 1000); draw(); };
  const stop = () => { clearInterval(timer); if (find === null) return; find = null; app.net?.unquick?.(); };
  const clock = h('b.big-num'); const tip = h('.empty', { hidden: true }, h('p', {}, 'Chưa có ai chọn cùng thời gian này. Bạn có thể đấu với máy, hoặc tạo phòng rồi gửi mã cho bạn bè.'), h('.row', {}, btn('Chơi với máy', () => app.go('may'), { cls: 'sm' }), btn('Tạo phòng mời bạn', () => { stop(); o.tab = 'ban'; keep(); draw(); }, { cls: 'sm' })));
  const drawFind = () => { const s = Math.floor((Date.now() - find) / 1000); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; tip.hidden = s < 20; };
  const draw = () => {
    if (!app.netReady) { fill(root, loading('Đang kết nối')); return; } const net = app.net; if (!net) return; drawCount();
    if (find !== null) { drawFind(); fill(root, h('.seek', { role: 'status' }, h('.spin'), h('div', {}, h('b', {}, 'Đang tìm đối thủ'), h('p.dim', {}, `Ván ${timeName(o.time).toLowerCase()}. `, count)), clock), btn('Hủy tìm', () => { stop(); draw(); }), tip); return; }
    fill(root, net.playing && h('button.it.resume', { type: 'button', onclick: () => enter(app, net.playing) }, icon('play', 26), h('span', {}, h('b', {}, 'Quay lại ván đang chơi'), h('small', {}, `Phòng ${net.playing}, đồng hồ vẫn chạy`)), null), net.kind === 'server' && tabs([['ban', 'Với bạn bè'], ['nhanh', 'Tìm đối thủ']], o.tab, (v) => { o.tab = v; keep(); v === 'ban' ? withFriend() : withAnyone(); }, 'Cách chơi online'), pane);
    if (net.kind === 'room' || o.tab === 'ban') withFriend(); else withAnyone();
  };
  if (app.netReady && !app.net) return noServer(app); draw();
  return { title: 'Chơi online', cls: 'half', back: '', body: root, dispose: stop, onNet: (t) => { if (t === 'ready' && !app.net) { app.open(app.path); return; } if (t === 'ready' || t === 'user' || t === 'hi') { if (find === null) draw(); } else if (t === 'online' || t === 'people') { drawCount(); drawCrowd(); } else if (t === 'up') { if (find === null) return; toast(app.net.up ? 'Đã nối lại, tiếp tục tìm' : 'Mất kết nối, đang nối lại', { warn: !app.net.up }); } } };
}
const signup = (app) => h('.empty', {}, h('p', {}, 'Có tài khoản, bạn lưu được danh sách bạn bè, điểm Elo và lịch sử ván trên mọi thiết bị.'), h('.row', {}, btn('Tạo tài khoản', () => app.auth('moi'), { cls: 'sm pri' }), btn('Đăng nhập', () => app.auth('vao'), { cls: 'sm' })));
function failure(app, e) { if (e.code === 'busy' && e.room) { toast('Bạn đang có ván chưa xong, mình đưa bạn quay lại đó'); enter(app, e.room); } else toast(e.message, { warn: true }); }

// Danh sách bạn bè dùng ở màn online và phòng chờ. act(f, nút): bấm mời một người đang trực tuyến.
export function friendsBox(app, { act, onlyOnline = false } = {}) {
  const list = h('.items'); let all = null; const inp = h('input.in', { placeholder: 'Tên đăng nhập của bạn bè', maxlength: '21', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Tên đăng nhập của bạn bè' });
  const send = async (name, action) => { try { const { state } = await app.net.friend(name, action); if (action !== 'remove') toast(state === 'friend' ? 'Hai bạn đã là bạn bè' : 'Đã gửi lời mời kết bạn'); await load(); return true; } catch (e) { toast(e.message, { warn: true }); return false; } };
  const row = (f) => { const b = f.state === 'friend' ? (f.online && !f.playing ? btn('Mời', () => act(f, b), { cls: 'sm pri' }) : h('span')) : f.state === 'asked' ? h('.pair', {}, btn('Nhận', () => send(f.username), { cls: 'sm pri' }), ib('close', 'Bỏ qua lời mời', () => send(f.username, 'remove'))) : h('small', {}, 'Đang chờ'); return h('.it', {}, piece(...f.avatar), h('button', { type: 'button', onclick: () => app.go(`ho-so/${f.username}`) }, h('b', {}, f.name), h('small', {}, f.state === 'asked' ? 'muốn kết bạn với bạn' : f.state === 'sent' ? 'chưa trả lời lời mời' : f.playing ? 'Đang trong ván' : f.online ? 'Đang trực tuyến' : `${f.rating} Elo, vắng mặt`)), b); };
  const draw = () => { const a = (all ?? []).filter((f) => !onlyOnline || (f.state === 'friend' && f.online)); const w = (f) => (f.state === 'asked' ? 0 : f.state === 'friend' && f.online ? 1 : f.state === 'friend' ? 2 : 3); a.sort((x, y) => w(x) - w(y) || x.name.localeCompare(y.name, 'vi')); fill(list, all === null ? loading('Đang tải bạn bè') : a.length ? a.map(row) : h('.empty', {}, onlyOnline ? 'Chưa có bạn bè nào đang trực tuyến.' : 'Nhập tên đăng nhập của bạn bè ở trên để kết bạn.')); };
  const load = async () => { try { all = await app.net.friends(); } catch { all ??= []; } draw(); }; draw(); load();
  const el = h('.f', {}, h('b.lb', {}, onlyOnline ? 'Mời bạn bè đang trực tuyến' : 'Bạn bè'), !onlyOnline && h('form.join', { onsubmit: async (e) => { e.preventDefault(); if (inp.value.trim() && await send(inp.value.trim())) inp.value = ''; } }, inp, btn('Kết bạn', null, { type: 'submit' })), list); return { el, load };
}

// ---------- Vào phòng ----------
export async function room(app, raw) {
  const code = cleanCode(raw); const { net } = app; const skip = app.entering === code; app.entering = null; if (!code) { app.go('online'); return null; } const again = (types) => (t) => { if (types.includes(t)) app.open(app.path); };
  if (!app.netReady) return { title: `Phòng ${code}`, cls: 'half', back: 'online', body: loading('Đang kết nối'), onNet: again(['ready']) }; if (!net) return noServer(app);
  if (net.room?.code === code && !net.room.gone) return seated(app, net.room);
  if (net.kind === 'server' && !net.hi) return { title: `Phòng ${code}`, cls: 'half', back: 'online', body: loading('Đang nối tới máy chủ'), onNet: again(['hi']) };
  if (!skip && net.playing !== code && !net.mine?.(code)) return gate(app, code);
  const job = net.join(code).then((r) => [r], (e) => [null, e]); const quick = await Promise.race([job, wait(450)]); if (quick) return quick[0] ? seated(app, quick[0]) : refused(app, code, quick[1]);
  let left = false; const s = { title: `Phòng ${code}`, cls: 'half', back: 'online', body: loading('Đang vào phòng'), shown: () => { job.then(([r, e]) => { if (left) { r?.leave(); return; } if (r) { left = true; app.open(app.path); } else show(app, refused(app, code, e)); }); }, dispose: () => { left = true; } }; return s;
}
const seated = (app, r) => (r.status === 'waiting' ? lobby(app, r) : table(app, r));
function gate(app, code) { const guest = !app.user; return { title: 'Bạn được mời đấu', cls: 'half', back: 'online', strip: true, body: [h('p', {}, 'Ván bắt đầu ngay khi bạn vào phòng, nên hãy sẵn sàng rồi bấm.'), h('.code', {}, h('b', {}, code)), guest && nameField(app), btn('Vào phòng', () => enter(app, code), { cls: 'pri big' }), guest && app.net.kind === 'server' && h('button.lk', { type: 'button', onclick: () => app.auth('vao') }, icon('user', 18), 'Đăng nhập trước để ván được tính điểm')], onNet: (t) => { if (t === 'user') app.open(app.path); } }; }
function refused(app, code, e) { const busy = e.code === 'busy' && e.room; return { title: busy ? 'Bạn đang có ván dở' : 'Không vào được phòng', cls: 'half', back: 'online', body: [h('p', {}, busy ? 'Hãy đánh xong hoặc đầu hàng ván cũ trước khi vào phòng mới.' : e.message), h('.row', {}, busy ? btn('Quay lại ván đang chơi', () => enter(app, e.room), { cls: 'pri' }) : btn('Thử lại', () => enter(app, code), { cls: 'pri', ic: 'again' }), btn('Tạo phòng khác', () => app.go('online')))] }; }

// ---------- Phòng chờ ----------
function lobby(app, r) {
  const { net } = app; const server = net.kind === 'server'; let stay = false; let twin = false; const seats = h('.seats'); const hint = h('p.note', { role: 'status' }); const people = h('.items'); const friends = server && app.user && r.host ? friendsBox(app, { onlyOnline: true, act: (f, b) => { b.disabled = true; net.invite(f.username); } }) : null;
  const seat = (p, empty) => h('.seat', { class: p ? '' : 'none' }, p?.avatar ? piece(...p.avatar) : piece(settings.set, 1, 1), h('b', {}, p?.name ?? empty), h('small', {}, p ? (p.rating ? `${p.rating} Elo` : p.online === false ? 'Mất kết nối' : 'Sẵn sàng') : 'Đang chờ'));
  const crowd = () => { if (server || !r.host) return; const list = (net.people ?? []).filter((p) => !p.busy); fill(people, list.slice(0, 12).map((p) => { const b = btn('Mời', () => { net.invite(p.key); b.disabled = true; }, { cls: 'sm pri' }); return h('.it', {}, piece(...p.avatar), h('span', {}, h('b', {}, p.name), h('small', {}, p.mine ? 'Tab khác của bạn' : 'Đang mở trang này')), b); })); };
  const draw = () => { const [a, b] = r.seats; fill(seats, seat(a, 'Chủ phòng'), h('span.vs', {}, 'gặp'), seat(b, 'Đối thủ')); hint.textContent = twin ? 'Bạn đang mở phòng này ở hai tab. Muốn tự thử một mình, hãy mở link trong cửa sổ ẩn danh.' : !net.up && server ? 'Mất kết nối, đang nối lại.' : r.host ? 'Ván bắt đầu ngay khi đối thủ vào phòng. Đừng đóng trang này.' : a && a.online === false ? 'Chủ phòng vừa mất kết nối. Ván sẽ bắt đầu khi họ quay lại.' : 'Đang chờ chủ phòng.'; crowd(); }; draw();
  const off = r.on((t, d) => { if (t === 'state') { if (r.status !== 'waiting') { stay = true; audio.play('notify'); app.open(app.path); } else draw(); } else if (t === 'peer') draw(); else if (t === 'twin') { twin = true; draw(); } else if (t === 'note') toast(d); else if (t === 'closed') { stay = true; if (d) toast(d); app.go('online'); } });
  const link = r.link; const share = async () => { try { await navigator.share({ title: 'Chiếu Bí', text: `Vào đấu cờ với mình, phòng ${r.code}`, url: link }); } catch (e) { if (e.name !== 'AbortError') copyText(link, 'Đã sao chép link mời'); } };
  return { title: 'Phòng chờ', cls: 'half', back: 'online', body: [seats, h('p.sum', {}, `${timeName(r.time)}, ${r.rated ? 'tính điểm Elo' : 'giao hữu'}${r.host ? `, bạn cầm ${r.want === 'random' ? 'quân ngẫu nhiên' : `quân ${SIDE[r.want].toLowerCase()}`}` : ''}`), h('.code', {}, h('b', { 'aria-label': `Mã phòng ${[...r.code].join(' ')}` }, r.code), ib('copy', 'Sao chép mã phòng', () => copyText(r.code, 'Đã sao chép mã phòng'))), link && h('.row', {}, btn('Sao chép link mời', () => copyText(link, 'Đã sao chép link mời'), { cls: 'pri', ic: 'link' }), typeof navigator.share === 'function' && btn('Chia sẻ', share)), !server && shareTag(btn('Chia sẻ phòng này', null, { cls: 'pri', ic: 'link' })), h('p.dim', {}, link ? 'Gửi link này cho bạn bè. Họ mở link là vào thẳng phòng, không cần tài khoản.' : 'Bạn bè mở trang này, chọn Chơi online rồi nhập mã. Liên kết sao chép trong bảng Chia sẻ dẫn thẳng vào phòng, miễn là họ đã được mời đích danh.'), hint, friends?.el, !server && r.host && people, btn('Đóng phòng', () => app.go('online'), { ic: 'close' })], onNet: (t) => { if (t === 'people') crowd(); if (t === 'up') draw(); }, dispose: () => { off(); if (!stay) r.leave(); } };
}

// ---------- Ván đấu ----------
function table(app, r) {
  const { net } = app; const { me, round } = r; let stay = false; let saved = r.status === 'ended'; let resent = -1; let unread = 0; let box = null; let gone = false; const until = [0, 0];
  const who = (c) => { const s = r.seats[c] ?? {}; return { name: s.name ?? 'Đối thủ', avatar: s.avatar, rating: s.rating, online: s.online, away: s.away }; };
  const m = new Match(app.world, { mode: 'online', me, time: r.time, moves: r.moves, players: [0, 1].map((c) => ({ ...who(c), kind: c === me ? 'human' : 'remote' })), net: { move: (u, n) => r.move(u, n), resign: () => r.resign(), offerDraw: () => { r.offerDraw(); return 'sent'; }, claimDraw: () => r.claimDraw() } });
  m.at = Date.now(); const sub = () => { m.sub = `${timeName(r.time)}, ${r.rated ? 'tính điểm' : 'giao hữu'}${r.watchers ? `, ${r.watchers} người xem` : ''}`; }; sub(); app.match = m; const reopen = () => { if (gone) return; stay = true; app.open(app.path); };

  // Đồng bộ đồng hồ, tình trạng kết nối, lời xin hòa.
  const tick = () => { if (m.clock && r.ms) m.clock.sync(r.ms, r.status === 'playing' ? r.run : null, r.delay, r.at); };
  const peers = () => { for (const c of [0, 1]) { const s = who(c); if (s.online === false && s.away) until[c] = Date.now() + s.away * 1000; if (s.online !== false) until[c] = 0; Object.assign(m.players[c], s); } sub(); m.emit('state'); if (r.status === 'ended') rematch(); };
  const beat = setInterval(() => { let hit = false; for (const c of [0, 1]) if (until[c] && !m.over) { m.players[c].away = Math.max(0, Math.ceil((until[c] - Date.now()) / 1000)); hit = true; } if (hit) m.emit('state'); }, 1000);
  const ask = h('.face.offer.ask', { hidden: true, role: 'alertdialog', 'aria-label': 'Lời đề nghị của đối thủ' }); const panel = (text, yes, no) => { fill(ask, h('b', {}, text), h('.row', {}, btn(yes[0], () => { ask.hidden = true; yes[1](); }, { cls: 'sm pri' }), btn(no[0], () => { ask.hidden = true; no[1](); }, { cls: 'sm' }))); ask.hidden = false; chat.hidden = true; ui.fit(); };
  const offers = () => { if (me === null) return; if (r.status === 'playing' && r.offer === (me ^ 1)) { if (ask.hidden) { audio.play('notify'); panel(`${m.players[me ^ 1].name} xin hòa`, ['Đồng ý hòa', () => r.answerDraw(true)], ['Từ chối', () => r.answerDraw(false)]); } } else if (r.status === 'playing') ask.hidden = true; };
  // Đấu lại: nút trong hộp kết quả và lời mời khi hộp đã đóng.
  const rematch = () => { if (me === null) return; const mineAsk = r.again.includes(me); const theirs = r.again.includes(me ^ 1); const here = r.rival?.online !== false; if (box?.isConnected) { box.disabled = !here || mineAsk; box.lastChild.textContent = !here ? 'Đối thủ đã rời phòng' : mineAsk ? 'Đang chờ đối thủ' : theirs ? 'Đồng ý đấu lại' : 'Đấu lại'; ask.hidden = true; } else if (theirs && !mineAsk && here) { if (ask.hidden) panel(`${m.players[me ^ 1].name} muốn đấu lại`, ['Đấu lại', () => r.rematch()], ['Thôi', () => r.refuse()]); } else ask.hidden = true; };
  const again = () => { if (r.rival?.online === false) { toast('Đối thủ đã rời phòng'); return; } r.rematch(); if (!box?.isConnected && !r.again.includes(me ^ 1)) toast('Đã mời đấu lại, chờ đối thủ trả lời'); };

  // So thế cờ với phía bên kia sau khi nối lại hoặc khi lệch nhau.
  const follow = () => {
    if (r.status === 'waiting' || r.round !== round || r.me !== me) { reopen(); return; } const a = m.game.uciList(); const b = r.moves; for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) { reopen(); return; }
    if (b.length > a.length) { for (let i = a.length; i < b.length; i++) if (!m.commit(b[i], { quick: b.length - i > 1 })) { reopen(); return; } } else if (a.length === b.length + 1 && r.status === 'playing' && m.game.history.at(-1).color === me && resent !== a.length) { resent = a.length; r.move(a.at(-1), b.length); return; } else if (a.length > b.length) { reopen(); return; }
    tick(); peers(); offers(); over();
  };
  const over = () => { if (r.status !== 'ended' || !r.ended) return; ask.hidden = true; if (r.moves.length !== m.game.history.length) { reopen(); return; } if (!m.game.ended) { m.game.finish(r.ended.result, r.ended.reason); m.endNow(); } };

  // Trò chuyện
  const log = h('.log', { role: 'log', tabindex: '0', 'aria-label': 'Tin nhắn' }); const line = (l) => { log.querySelector('.none')?.remove(); log.append(h('p', {}, h('b', {}, `${l.c === me ? 'Bạn' : l.name}: `), l.emote === undefined ? l.text : EMOTES[l.emote])); log.scrollTop = 1e6; }; const inp = h('input.in', { maxlength: '140', placeholder: 'Nhắn cho đối thủ', autocomplete: 'off', enterkeyhint: 'send', 'aria-label': 'Tin nhắn' });
  const chat = h('.face.offer.chatbox', { hidden: true }, log, h('.emo', {}, EMOTES.map((t, i) => h('button', { type: 'button', onclick: () => { r.emote(i); if (matchMedia('(max-aspect-ratio: 1/1)').matches) talk(false); } }, t))), h('form.join', { onsubmit: (e) => { e.preventDefault(); const t = inp.value.trim(); if (t) { r.say(t); inp.value = ''; } } }, inp, btn('Gửi', null, { type: 'submit', cls: 'pri' }))); if (r.chat.length) r.chat.forEach(line); else log.append(h('p.none.dim', {}, 'Gửi một câu chào cho đối thủ.'));
  const talk = (on = chat.hidden) => { chat.hidden = !on; if (on) { unread = 0; ask.hidden = true; log.scrollTop = 1e6; if (!matchMedia('(pointer: coarse)').matches) inp.focus(); } else { offers(); if (r.status === 'ended') rematch(); } ui.all(); };
  const bubbles = [null, null]; const bubble = (l) => { if (l.c === null || l.c === undefined) return; bubbles[l.c]?.remove(); const at = ui.plates[l.c].el.getBoundingClientRect(); const p = matchMedia('(max-aspect-ratio: 1/1)').matches; const b = bubbles[l.c] = h('.bubble', { style: p ? { right: '14px', ...(at.top < innerHeight / 2 ? { top: `${at.bottom + 6}px` } : { bottom: `${innerHeight - at.top + 6}px` }) } : { right: `${innerWidth - at.left + 12}px`, top: `${at.top + 14}px` } }, l.emote === undefined ? l.text : EMOTES[l.emote]); ui.el.append(b); setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 250); }, 4200); };

  const bar = h('.netbar', { role: 'status', hidden: true }, h('.spin'), h('span', {}, 'Mất kết nối, đang nối lại'));
  const ui = hud(app, m, { onend: { again }, leave: () => app.go(m.over || me === null ? 'online' : ''), extra: { mid: [ask, chat], acts: (act) => [me !== null && act('chat', 'Trò chuyện', () => talk(), { class: `${unread ? 'new' : ''} ${chat.hidden ? '' : 'on'}`, 'aria-expanded': !chat.hidden })] } }); put(ui.el, bar);
  const finish = async () => { for (let i = 0; i < 25 && r.status !== 'ended'; i++) await wait(100); if (gone) return; const e = m.game.ended; if (!saved && e.reason !== 'aborted' && e.result !== '*') { saved = true; addGame({ mode: 'online', white: m.players[0].name, black: m.players[1].name, me, result: e.result, reason: e.reason, moves: m.game.uciList(), time: r.time }); if (app.user && r.elo) net.refresh?.().catch(() => {}); } resultDialog(app, m, { elo: r.elo?.[me], stay: true, again: me === null ? null : again, bind: (b) => { box = b; } }); rematch(); };
  m.on((t) => { if (t === 'end') finish(); });

  const off = r.on((t, d) => {
    if (gone) return;
    if (t === 'move') { const n = m.game.history.length; if (d.ply === n) { if (!m.commit(d.uci)) { reopen(); return; } if (document.hidden) audio.play('notify'); } else if (d.ply !== n - 1 || m.game.history[d.ply]?.uci !== d.uci) { follow(); return; } resent = -1; tick(); offers(); }
    else if (t === 'state') follow(); else if (t === 'peer') peers(); else if (t === 'end') { tick(); over(); rematch(); }
    else if (t === 'offer') { offers(); if (d.by === me) toast('Đã xin hòa, chờ đối thủ trả lời'); else if (d.by === null && d.no !== undefined && d.no !== me) toast('Đối thủ muốn chơi tiếp, chưa đồng ý hòa'); }
    else if (t === 'again') { if (d.no !== undefined && d.no !== me) toast('Đối thủ không đấu lại'); else if (d.list?.includes(me ^ 1) && !d.list.includes(me)) audio.play('notify'); rematch(); }
    else if (t === 'chat') { line(d); if (d.c !== me) { audio.play('chat'); if (chat.hidden) { unread++; bubble(d); ui.all(); } } else if (chat.hidden) bubble(d); }
    else if (t === 'note') toast(d); else if (t === 'closed') { if (!m.over) { m.game.finish('*', 'aborted'); m.endNow(); } if (d) toast(d, { ms: 5000 }); if (r.rival) { r.rival.online = false; peers(); } }
  });
  // Rời ván đang chơi thì hỏi lại; đi chỗ khác trong lúc chơi vẫn quay lại được.
  let sure = false; app.guard = (path) => { if (sure || stay || gone || m.over || me === null || path === app.path) return true; leaveBox(app, r, m).then((v) => { if (!v || gone) return; sure = true; if (v === 'resign') r.resign(); app.go(path); }); return false; };
  tick(); return {
    free: ui.el, match: m, stage: true, fit: ui.fit, shown: () => { ui.fit(); m.start(); peers(); offers(); if (r.status === 'ended') over(); }, key: (e) => { if (e.key === 'Escape' && !chat.hidden) { talk(false); return true; } return boardKeys(m, e); },
    onNet: (t) => { if (t === 'up') bar.hidden = net.up; }, dispose: () => { gone = true; clearInterval(beat); off(); app.guard = null; ui.dispose(); m.dispose(); app.match = null; document.documentElement.classList.remove('cinema'); if (!stay) r.leave(); },
  };
}
async function leaveBox(app, r, m) { const { dialog } = await import('../dom.js'); const early = m.game.history.length < 2; const secs = r.ms ? 'một phút' : app.net.kind === 'server' ? 'năm phút' : 'ba phút'; return dialog((close) => [h('h2', {}, 'Rời ván đang chơi?'), h('p.dim', {}, early ? 'Ván mới bắt đầu nên rời đi lúc này sẽ hủy ván, không ai bị tính thua.' : `Đồng hồ vẫn chạy. Bạn có ${secs} để quay lại từ mục Chơi online, quá hạn sẽ bị xử thua.`), h('.row', {}, btn('Ở lại', () => close(null), { cls: 'pri', autofocus: true }), btn('Rời tạm', () => close('away')), btn(early ? 'Hủy ván' : 'Đầu hàng và rời', () => close('resign'), { ic: 'flag' }))], { label: 'Rời ván đang chơi' }); }
export { TIMES };
