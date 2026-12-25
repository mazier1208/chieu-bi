// Màn hình trong ván: hai thẻ người chơi, danh sách nước đi, nút thao tác, kết quả.
import { h, fill, put, piece, btn, ib, icon, glyph, dialog, confirmBox, toast, copyText } from '../dom.js';
import { settings, save, addGame, profile } from '../store.js';
import { Match, brain } from '../match.js';
import { PIECE, SIDE, timeName } from '../data.js';
import { fmt } from '../clock.js';
import { REASONS } from '../../chess/game.js';
import { portrait } from '../app.js';
import { audio } from '../../audio/index.js';
import { LEVEL_PIECE } from './home.js';
import { modePanel, finalScore } from '../modehud.js';

const VAL = [0, 1, 3, 3, 5, 9, 0];
export const avatarOf = (p, color) => (p.avatar ? piece(...p.avatar) : piece(settings.set, p.kind === 'ai' ? LEVEL_PIECE[p.level - 1] : 6, color));

function plate(app, m, color) {
  const p = m.players[color]; const st = h('.st'); const clk = h('.clk'); const taken = h('.taken'); const dot = p.kind === 'remote' ? h('i.dot') : null;
  const el = h('.face.plate', { 'aria-label': `${SIDE[color]}: ${p.name}` }, h('.av', {}, avatarOf(p, color)), h('.nm', {}, dot, h('span', {}, p.name), p.rating ? h('small.dim.num', {}, p.rating) : null), st, m.clock ? clk : null, taken);
  const time = () => { if (!m.clock) return; const ms = m.clock.left(color); const t = fmt(ms); if (t !== clk.textContent) clk.textContent = t; const low = ms < 20000 && !m.over; clk.classList.toggle('low', low && m.turn === color); if (low && m.turn === color && (m.me === null || m.me === color)) { const s = Math.ceil(ms / 1000); if (s !== el.sec) { if (el.sec === 21 || (s === 20 && el.sec === undefined)) audio.play('low'); if (s <= 10) audio.play('tick'); el.sec = s; } } };
  const update = () => {
    const g = m.viewGame ?? m.game; const on = !m.over && m.turn === color; el.classList.toggle('on', on); let text = p.note ?? SIDE[color]; let hot = false;
    if (on && m.game.history.length + 1) { if (p.kind === 'ai') { text = m.thinking ? 'Đang nghĩ' : 'Tới lượt máy'; hot = true; } else if (m.mode !== 'view') { text = m.me === null ? 'Tới lượt đi' : color === m.me ? 'Tới lượt bạn' : 'Đang suy nghĩ'; hot = true; } if (m.game.inCheck()) text = `Vua bị chiếu, ${text.toLowerCase()}`; }
    if (m.over && m.mode !== 'view') { const w = m.game.ended.winner; text = m.game.ended.reason === 'aborted' ? 'Ván bị hủy' : w === null ? 'Hòa' : w === color ? 'Thắng' : 'Thua'; } if (p.online === false && !m.over) { text = p.away ? `Mất kết nối, còn ${p.away} giây` : 'Mất kết nối'; hot = false; } st.textContent = text; st.classList.toggle('hot', hot); dot?.classList.toggle('off', p.online === false);
    const cap = g.captured(); const mine = cap[color ^ 1]; const sum = (c) => g.pieces().filter((q) => q.color === c).reduce((a, q) => a + VAL[q.type], 0); const diff = sum(color) - sum(color ^ 1); fill(taken, mine.map((t, i) => { const s = glyph(t, color ^ 1, 21); if (i && mine[i - 1] !== t) s.classList.add('gap'); return s; }), diff > 0 && h('em', {}, `+${diff}`)); time();
  };
  return { el, update, time, st };
}

function moveList(m) {
  const op = h('.op'); const list = h('.ml.scroll', { role: 'group', 'aria-label': 'Danh sách nước đi' }); const rib = h('.ribbon', { role: 'group', 'aria-label': 'Nước đi' }); const nb = [['first', 'Về đầu ván', -999], ['prev', 'Lùi một nước', -1], ['next', 'Tới một nước', 1], ['last', 'Về nước mới nhất', 999]].map(([ic, l, d]) => h('button', { type: 'button', 'aria-label': l, title: l, onclick: () => m.step(d) }, icon(ic, 20)));
  const el = h('.face.moves', {}, op, list, h('.nav', {}, nb));
  // Nước Đen đi trong sương thì chỉ hiện dấu hỏi cho tới khi hết ván.
  const cell = (i, x) => { if (x.act === 'rest') return h('button.num', { type: 'button', 'aria-label': `Nước ${i + 1}: đứng yên`, data: { i: i + 1 }, onclick: () => m.goto(i + 1) }, '…'); if (x.hush && !m.over) return h('button.num', { type: 'button', 'aria-label': `Nước ${i + 1}: Đen đi trong sương`, data: { i: i + 1 }, onclick: () => m.goto(i + 1) }, '?'); const [text, imp] = x.san.split('@'); const san = x.power ? [icon(m.power.icon, 14), x.type > 1 && glyph(x.type, x.color, 17), text.replace(/^\*[NBRQ]?/, '')] : /^[NBRQK]/.test(text) ? [glyph({ N: 2, B: 3, R: 4, Q: 5, K: 6 }[text[0]], x.color, 17), text.slice(1)] : [text]; if (imp) san.push(h('span.imp', { title: `Gọi Tiểu yêu ở ${imp.slice(0, 2)}` }, glyph(1, 1, 14), imp)); return h('button.num', { type: 'button', 'aria-label': `Nước ${i + 1}: ${x.san}`, data: { i: i + 1 }, onclick: () => m.goto(i + 1) }, san); };
  const update = () => {
    const H = m.game.history; const n = H.length; if (list.n !== n || list.last !== H.at(-1)?.uci || list.sub !== m.sub || list.over !== m.over) {
      list.n = n; list.over = m.over; list.last = H.at(-1)?.uci; list.sub = m.sub; const black = H[0]?.color === 1; const rows = []; const rr = []; H.forEach((x, i) => { const k = i + (black ? 1 : 0); if (k % 2 === 0) { rows.push(h('i', {}, k / 2 + 1)); rr.push(h('i', {}, `${k / 2 + 1}.`)); } else if (i === 0) { rows.push(h('i', {}, 1), h('span', {}, '…')); rr.push(h('i', {}, '1…')); } rows.push(cell(i, x)); rr.push(cell(i, x)); });
      fill(list, n ? rows : h('p.none', {}, m.mode === 'puzzle' ? 'Nước giải sẽ hiện ở đây.' : 'Chưa có nước nào. Bên trắng đi trước.')); fill(rib, rr); fill(op, m.title ?? (m.opening || (n ? 'Khai cuộc tự do' : 'Bắt đầu ván')), h('small', {}, m.sub ?? (m.clock ? timeName(m.time) : 'Không tính giờ')));
    }
    const at = m.ply ?? n; for (const box of [list, rib]) { box.querySelector('[aria-current]')?.removeAttribute('aria-current'); const c = box.querySelector(`[data-i="${at}"]`); if (c) { c.setAttribute('aria-current', 'true'); if (box === rib) box.scrollLeft = c.offsetLeft - box.clientWidth + c.offsetWidth + 24; else { const t = c.offsetTop - box.offsetTop; if (t < box.scrollTop + 8 || t + 34 > box.scrollTop + box.clientHeight) box.scrollTop = t - box.clientHeight / 2; } } }
    nb[0].disabled = nb[1].disabled = at === 0; nb[2].disabled = nb[3].disabled = at === n;
  };
  return { el, rib, update };
}

export const promoDialog = (color) => dialog((close) => [h('h2', {}, 'Phong cấp tốt'), h('.promo', {}, [5, 2, 4, 3].map((t, i) => h('button', { type: 'button', autofocus: i === 0, onclick: () => close(t) }, piece(settings.set, t, color), PIECE[t])))], { label: 'Chọn quân phong cấp' });

// Dựng HUD cho một ván. opts: { actions(m) → nút riêng, extra: phần tử thêm vào cột, onend }
export function hud(app, m, { onend, extra, leave } = {}) {
  const plates = [plate(app, m, 0), plate(app, m, 1)]; const ml = moveList(m); const panel = m.rules ? modePanel(app, m) : null; const acts = h('.acts'); const box = h('.face.actbox', {}, acts); const col = h('.col'); const live = btn('Về nước hiện tại', () => m.toLive(), { cls: 'pri back-live', ic: 'last' }); live.hidden = true;
  const tools = h('.leave.corner', { style: { right: 'auto' } }); const drawTools = () => fill(tools, h('button.rb', { type: 'button', onclick: () => (leave ? leave() : app.go('')) }, icon('exit', 20), h('span', { style: { display: 'inline' } }, m.mode === 'view' || m.mode === 'puzzle' ? 'Thoát' : 'Rời ván')), app.tools()); app.redrawTools = drawTools; drawTools();
  const bare = m.mode === 'puzzle'; const order = () => { const top = m.side ^ 1; const [a, b] = [plates[top].el, plates[top ^ 1].el]; a.classList.add('opp'); a.classList.remove('me'); b.classList.add('me'); b.classList.remove('opp'); if (bare) fill(col, extra?.top, ml.el, extra?.mid, box); else fill(col, a, panel?.el, extra?.top, ml.el, extra?.mid, b, box); };
  const act = (ic, label, fn, o = {}) => h('button', { type: 'button', title: label, onclick: fn, ...o }, icon(ic, 21), label);
  const flip = () => { m.setView({ side: m.side ^ 1 }); m.manualFlip = true; order(); };
  const seated = () => m.mode !== 'online' || m.me !== null;
  const drawActs = () => {
    const over = m.over; const a = []; const view = act(m.top ? 'cube' : 'top', m.top ? 'Nhìn 3D' : 'Nhìn từ trên', () => { m.setView({ top: !m.top }); drawActs(); });
    const pw = m.power; if (panel && pw && m.mode !== 'view' && !over && (m.me === null || (pw.side ?? m.me) === m.me)) a.push(act(pw.icon, m.armed ? pw.off : `${pw.name} ${m.charges}`, () => m.arm(), { disabled: !m.canArm, class: m.armed ? 'pw on' : m.canArm ? 'pw' : '', 'aria-pressed': m.armed }));
    if (m.mode === 'view' || m.mode === 'puzzle') a.push(...(extra?.acts?.(act) ?? []), act('flip', 'Xoay bàn', flip), view);
    else {
      if (m.mode !== 'online') a.push(act('undo', 'Hoãn', () => m.undo(), { disabled: !m.canUndo })); if (m.mode === 'ai' && !m.game.level?.noHint) a.push(act('hint', m.hinting ? 'Đang tìm' : 'Gợi ý', async () => { const x = await m.hint(); if (x) toast(x.act === 'trade' ? `Thử đổi chỗ quân ở ${x.fromName} với ${x.toName}` : x.act === 'cast' ? `Thử ${m.power.word} ở ${x.toName}` : `Thử ${x.power ? `${m.power.word} ` : ''}${PIECE[x.type]} ${x.fromName} đến ${x.toName}`); }, { disabled: !m.myTurn || m.hinting })); a.push(act('flip', 'Xoay bàn', flip, { class: m.mode === 'online' ? '' : 'extra' }), view);
      if (m.mode === 'online') a.push(...(extra?.acts?.(act) ?? [])); const seat = m.mode !== 'online' || m.me !== null;
      if (!over) { const claim = m.game.drawClaim(); if (seat && !m.rules?.solo) a.push(act('draw', claim ? 'Đòi hòa' : m.mode === 'local' ? 'Đồng ý hòa' : 'Xin hòa', () => askDraw(), { class: 'extra' }), act('flag', 'Đầu hàng', () => askResign(), { class: 'extra' })); else if (seat) a.push(act('flag', 'Đầu hàng', () => askResign(), { class: 'extra' })); } else a.push(seat && act('again', 'Đấu lại', () => onend?.again?.(), { class: 'extra' }), act('copy', 'Chép PGN', () => copyPgn(m), { class: 'extra' }));
      a.push(act('list', 'Thêm', () => more(), { class: 'more-only' }));
    }
    const shown = a.filter((b) => b && !b.classList.contains('more-only')).length; acts.style.setProperty('--n', shown > 5 ? 3 : shown); fill(acts, a);
  };
  const askDraw = async () => { const claim = m.game.drawClaim(); if (claim) { m.claimDraw(); return; } if (m.mode === 'local') { if (await confirmBox('Hai bên đồng ý hòa?', 'Ván cờ sẽ kết thúc với kết quả hòa.', 'Hòa', { no: 'Chơi tiếp' })) m.offerDraw(); return; } const r = await m.offerDraw(); if (r === 'no') toast('Máy từ chối hòa, nó thấy còn cơ hội'); else if (r === 'early') toast('Còn sớm quá, hãy chơi ít nhất 10 nước rồi xin hòa'); };
  const askResign = async () => { if (m.mode === 'online' && m.game.history.length < 2) { if (await confirmBox('Hủy ván này?', 'Ván mới bắt đầu nên không ai bị tính thua.', 'Hủy ván', { no: 'Chơi tiếp' })) m.resign(); return; } const who = m.me === null ? SIDE[m.turn] : 'Bạn'; if (await confirmBox('Đầu hàng?', `${who} sẽ thua ván này.`, 'Đầu hàng', { no: 'Chơi tiếp' })) m.resign(); };
  const more = () => dialog((close) => { const go = (f) => () => { close(); setTimeout(f, 30); }; return [h('h2', {}, 'Tùy chọn'), h('.items', {}, btn('Xoay bàn', go(flip), { ic: 'flip' }), btn('Xem các nước đã đi', go(() => { ml.el.classList.toggle('show'); ml.update(); }), { ic: 'list' }), !m.over && seated() && !m.rules?.solo && btn(m.game.drawClaim() ? 'Đòi hòa' : m.mode === 'local' ? 'Đồng ý hòa' : 'Xin hòa', go(askDraw), { ic: 'draw' }), !m.over && seated() && btn('Đầu hàng', go(askResign), { ic: 'flag' }), m.over && seated() && btn('Đấu lại', go(() => onend?.again?.()), { ic: 'again' }), btn('Chép PGN', go(() => copyPgn(m)), { ic: 'copy' }))]; }, { label: 'Tùy chọn' });
  const all = () => { plates[0].update(); plates[1].update(); ml.update(); live.hidden = m.live || m.mode === 'view'; drawActs(); }; let side = m.side;
  m.on((t, d) => { if (t === 'clock') { plates[0].time(); plates[1].time(); return; } if (t === 'move') { const i = d; app.cineNote = i.captured ? `${PIECE[i.type]} ăn ${PIECE[i.captured].toLowerCase()} ở ${i.toName}` : ''; } if (side !== m.side) { side = m.side; order(); panel?.draw(); } all(); if (t === 'error') toast('Máy cờ gặp lỗi. Bấm Hoãn để thử lại.', { warn: true }); if (t === 'idle' && m.side !== side) { side = m.side; order(); } });
  m.askPromo = (c) => promoDialog(c); order(); all();
  const el = h('.hud', {}, tools, col, ml.rib, live);
  const fit = () => { const W = app.world; if (portrait() && bare) W.insets({ top: tools.getBoundingClientRect().bottom + 4, bottom: innerHeight - (extra?.top ?? box).getBoundingClientRect().top + 4 }); else if (portrait()) { const a = plates[m.side ^ 1].el.getBoundingClientRect(); const b = plates[m.side].el.getBoundingClientRect(); W.insets({ top: (panel?.el.getBoundingClientRect() ?? a).bottom + 2, bottom: innerHeight - b.top + 2 }); } else { const r = col.getBoundingClientRect(); W.insets({ right: innerWidth - r.left + 4, top: 6, bottom: 6 }); } const p = innerWidth < innerHeight; if (p !== W.portrait) W.view(m.side, { top: m.top }); };
  return { el, fit, all, order, plates, ml, askDraw, askResign, dispose: () => { app.redrawTools = null; panel?.dispose(); } };
}
export const pgnOf = (m) => m.game.pgn({ White: m.players[0].name, Black: m.players[1].name, Date: new Date(m.at ?? Date.now()).toISOString().slice(0, 10).replace(/-/g, '.') });
export const copyPgn = (m) => copyText(pgnOf(m), 'Đã chép PGN của ván cờ');

// Hộp kết quả cuối ván.
export function resultDialog(app, m, { again, elo, againLabel = 'Đấu lại', bind, extra, stay } = {}) {
  const e = m.game.ended; const w = e.winner; const me = m.me; const none = !m.game.history.length; const off = e.reason === 'aborted'; const title = off ? 'Ván bị hủy' : w === null ? 'Hòa cờ' : me === null ? `${SIDE[w]} thắng` : w === me ? 'Bạn thắng' : 'Bạn thua'; const show = w ?? me ?? 0;
  return dialog((close) => [h('.res.dlg', { style: { padding: 0 } }, piece(settings.set, w === null ? 6 : 6, show), h('h2', {}, title), h('p.dim', {}, off ? 'Ván chưa kịp vào cuộc nên không ai bị tính thua.' : `${REASONS[e.reason] ?? ''}${none ? '' : `, sau ${Math.ceil(m.game.history.length / 2)} nước`}`), m.rules && !off && finalScore(m), elo && h('.elo', {}, h('b', {}, elo.now), h('span', { class: elo.diff >= 0 ? 'good' : 'bad' }, `${elo.diff >= 0 ? '+' : ''}${elo.diff} Elo`)),
    h('.row', {}, again && (() => { const b = btn(againLabel, () => { if (!stay) close(); again(); }, { cls: 'pri', ic: 'again', autofocus: true }); bind?.(b); return b; })(), !none && btn('Xem lại ván', () => { close(); m.step(-999); }, { ic: 'eye' })), h('.row', {}, !none && btn('Chép PGN', () => copyPgn(m), { ic: 'copy' }), btn('Về sảnh', () => { close(); app.go(''); }, { ic: 'home' })), extra?.(close))], { label: title });
}

// Ván với máy hoặc hai người một máy.
export function startLocal(app, cfg) {
  const m = new Match(app.world, cfg); app.match = m; m.cfg = cfg; m.at = Date.now(); if (cfg.clocks && m.clock) { m.clock.ms = [...cfg.clocks]; if (m.game.history.length && !m.over) m.clock.start(m.turn); }
  const again = () => app.play({ ...cfg, moves: [], clocks: null, ...(cfg.mode === 'ai' && cfg.swap !== false ? { me: cfg.me ^ 1, players: [cfg.players[1], cfg.players[0]] } : {}) }); let saved = false;
  const keep = () => { if (m.over || !m.game.history.length) save('current', null); else save('current', { mode: cfg.mode, variant: cfg.variant, start: cfg.start, me: cfg.me, time: cfg.time, flip: cfg.flip, players: cfg.players, moves: m.game.uciList(), clocks: m.clock ? [m.clock.left(0), m.clock.left(1)] : null }); };
  const ui = hud(app, m, { onend: { again } }); m.on((t) => { if (t === 'state') keep(); if (t === 'reopen') saved = false; if (t === 'end') { if (!saved) { saved = true; m.gid = addGame({ mode: cfg.mode, variant: cfg.variant, start: cfg.start, white: cfg.players[0].name, black: cfg.players[1].name, me: cfg.me, level: cfg.players.find((p) => p.kind === 'ai')?.level, result: m.game.ended.result, reason: m.game.ended.reason, moves: m.game.uciList(), time: cfg.time }); app.report?.(m); } resultDialog(app, m, { again }); } });
  return { free: ui.el, match: m, stage: true, fit: ui.fit, shown: () => { ui.fit(); m.start(); }, key: (e) => boardKeys(m, e), dispose: () => { keep(); ui.dispose(); m.dispose(); app.match = null; document.documentElement.classList.remove('cinema'); } };
}
// Phím trên bàn cờ. Enter và phím cách chỉ dành cho bàn cờ khi tiêu điểm không nằm ở nút nào khác.
export function boardKeys(m, e) {
  const el = document.activeElement; const free = !el || el === document.body; const press = e.key === 'Enter' || e.key === ' ';
  if (el?.id === 'view' || free && m.cursor >= 0 && (press || e.key === 'Escape')) return m.key(e); if (press) return false;
  if (m.rules && (e.key === 'n' || e.key === 'N')) { m.arm(); return true; } if (e.key === 'ArrowLeft') { m.step(-1); return true; } if (e.key === 'ArrowRight') { m.step(1); return true; } if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { document.getElementById('view').focus(); return m.key(e); } if (e.key === 'Escape' && (m.sel >= 0 || m.pre)) return m.key(e); return false;
}
export { brain, put, ib, profile };
