// Cờ thế: danh sách thế cờ và màn giải. Nước đi được kiểm tra bằng bộ giải, đối thủ luôn chọn nước đỡ lì nhất.
import { h, fill, btn, icon } from '../dom.js';
import { load, save, profile } from '../store.js';
import { PIECE, SIDE } from '../data.js';
import { Match } from '../match.js';
import { PUZZLES } from '../puzzles.js';
import { MateSolver } from '../../chess/mate.js';
import { Position, moveToUci } from '../../chess/core.js';
import { hud, boardKeys } from './play.js';
import { wait } from '../world.js';
import { audio } from '../../audio/index.js';

const done = () => load('puzzles', {}); const need = (n) => `chiếu hết sau ${n} nước`; const next = (from = -1) => { const s = done(); for (let k = 1; k <= PUZZLES.length; k++) { const i = (from + k + PUZZLES.length) % PUZZLES.length; if (!s[PUZZLES[i].id]) return i; } return -1; };
export function puzzles(app, no) {
  if (no) { const i = Number(no) - 1; if (PUZZLES[i]) return solve(app, i); } const s = done(); const solved = PUZZLES.filter((p) => s[p.id]).length; const n = next();
  const group = (len, title) => h('section.f', {}, h('b.lb', {}, title), h('.pzs', {}, PUZZLES.map((p, i) => [p, i]).filter(([p]) => p.n === len).map(([p, i]) => { const ok = s[p.id]; return h('button.num', { type: 'button', class: ok ? 'ok' : '', 'aria-label': `Thế số ${i + 1}${ok ? `, đã giải: ${p.name}` : ''}`, title: ok ? p.name : '', onclick: () => app.go(`co-the/${i + 1}`) }, ok ? icon('check', 20) : i + 1); })));
  return { title: 'Cờ thế', cls: 'half', back: '', body: [h('p', {}, 'Tìm đường chiếu hết ngắn nhất. Mỗi thế chỉ có một nước mở đầu đúng.'), h('.prog', { role: 'img', 'aria-label': `Đã giải ${solved} trên ${PUZZLES.length} thế` }, h('i', { style: { width: `${(solved / PUZZLES.length) * 100}%` } })), h('p.note', {}, solved ? `Đã giải ${solved} trên ${PUZZLES.length} thế.` : `${PUZZLES.length} thế, từ dễ tới khó.`), btn(n < 0 ? 'Giải lại từ đầu' : solved ? `Giải tiếp thế số ${n + 1}` : 'Bắt đầu', () => app.go(`co-the/${n < 0 ? 1 : n + 1}`), { cls: 'pri big' }), group(1, 'Chiếu hết ngay'), group(2, 'Chiếu hết sau 2 nước'), group(3, 'Chiếu hết sau 3 nước')] };
}

function solve(app, i) {
  const p = PUZZLES[i]; const pos = new Position(p.fen); const side = pos.side; let tries = 0; let hints = 0; let ok = false; let gone = false; const text = h('p', {}); const row = h('.row', { hidden: true }); const panel = h('.face.offer.brief', { role: 'status' }, text, row);
  const tell = (t, cls = '') => { text.textContent = t; text.className = cls; ui?.fit(); }; const intro = `${SIDE[side]} đi trước, ${need(p.n)}.`;
  const m = new Match(app.world, { mode: 'puzzle', me: side, fen: p.fen, view: side, players: [0, 1].map((c) => ({ name: c === side ? profile.name || 'Bạn' : 'Đối thủ', kind: c === side ? 'human' : 'remote' })), net: { move: (uci, n) => judge(uci, n) } }); m.title = `Thế số ${i + 1}`; m.sub = `${SIDE[side]} ${need(p.n)}`; app.match = m;
  const win = () => { ok = true; const s = done(); const was = s[p.id]; if (!was || was.tries > tries) { s[p.id] = { at: Date.now(), tries, hints }; save('puzzles', s); } const n = next(i); fill(row, btn(n < 0 ? 'Về danh sách' : 'Thế tiếp theo', () => app.go(n < 0 ? 'co-the' : `co-the/${n + 1}`), { cls: 'sm pri' }), btn('Giải lại', () => app.open(app.path), { cls: 'sm' })); row.hidden = false; tell(`${p.name}. ${tries ? `Giải được sau ${tries + 1} lần thử.` : hints ? 'Giải được có gợi ý.' : 'Giải đúng ngay lần đầu.'}`, 'good'); ui.all(); };
  // left: số nước bên tấn công còn được đi, tính cả nước vừa đi.
  const judge = async (uci, n) => {
    const left = p.n - n / 2; const last = m.game.history.at(-1); m.locked = true; if (last.mate) { await m.idle(); if (!gone) win(); return; }
    const s = new MateSolver(new Position(last.before)); const code = s.pos.legalMoves().find((x) => moveToUci(x) === uci); const good = left > 1 && s.wins(code, left); await m.idle(); if (gone) return;
    if (good) { s.pos.make(code); const r = s.defend(left - 1); tell(`Đúng rồi, còn ${left - 1} nước nữa.`, 'good'); audio.play('chat'); await wait(420); if (gone) return; m.commit(moveToUci(r)); await m.idle(); m.locked = false; return; }
    tries++; audio.play('error'); tell(left > 1 ? 'Chưa đúng, đối thủ thoát được. Thử nước khác.' : 'Nước này chưa chiếu hết. Thử nước khác.', 'bad'); await wait(700); if (gone) return; await m.undo(); m.locked = false;
  };
  const hint = () => { if (ok || m.locked || !m.live) return; const s = new MateSolver(m.game.pos); const left = p.n - m.game.history.length / 2; const k = left === p.n ? s.pos.legalMoves().find((x) => moveToUci(x) === p.line.slice(0, p.line.indexOf(' ') < 0 ? undefined : p.line.indexOf(' '))) : s.keys(left)[0]; const mv = m.game.moves().find((x) => x.uci === moveToUci(k)); hints++; if (hints % 2) { m.select(mv.from); tell(`Hãy nhìn vào ${PIECE[mv.type].toLowerCase()} ở ${mv.fromName}.`); } else { m.hinted = mv; m.sel = -1; m.paint(); tell(`${PIECE[mv.type]} ${mv.fromName} đến ${mv.toName}.`); } };
  const restart = async () => { if (m.locked && !ok) return; m.locked = true; ok = false; row.hidden = true; for (let k = m.game.history.length; k > 0 && !gone; k--) await m.undo(); if (gone) return; m.locked = false; tell(intro); ui.all(); };
  const ui = hud(app, m, { leave: () => app.go('co-the'), extra: { top: panel, acts: (act) => [act('hint', 'Gợi ý', hint, { disabled: ok }), act('undo', 'Làm lại', restart, { disabled: !m.game.history.length }), act('next', 'Thế khác', () => app.go(`co-the/${((i + 1) % PUZZLES.length) + 1}`))] } }); tell(intro);
  return { free: ui.el, match: m, stage: true, back: 'co-the', fit: ui.fit, shown: () => { ui.fit(); m.start(); }, key: (e) => boardKeys(m, e), dispose: () => { gone = true; ui.dispose(); m.dispose(); app.match = null; document.documentElement.classList.remove('cinema'); } };
}
