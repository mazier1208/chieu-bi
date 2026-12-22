// Phòng kết liễu: chọn bộ quân, xem từng chiêu trên sân khấu.
import { h, fill, piece, tabs, choice, toast } from '../dom.js';
import { settings } from '../store.js';
import { SETNAME, PIECE, THEMES } from '../data.js';
import { finisherOf, loadFinishers } from '../../fx/finishers/index.js';
import { TYPE_NAMES } from '../../scene/sets.js';
import { wait, reducedMotion } from '../world.js';
import { parseSquare } from '../../chess/core.js';
import { portrait } from '../app.js';

const FROM = { 1: 'e4', 2: 'c3', 3: 'b3', 4: 'd2', 5: 'g2', 6: 'd4' };
const PREY = { 1: 6, 2: 4, 3: 2, 4: 3, 5: 5, 6: 5 };
const THEIR = 'd5';
export async function gallery(app) {
  const { world } = app; let set = settings.set; let color = 0; let now = 0; let token = null; let dead = false; await loadFinishers(set); const list = h('.gal');
  // Bày một thế cờ thưa quanh hai quân chính; bên đen ra chiêu thì lật ngược bàn.
  const at = (s) => parseSquare(color ? s[0] + (9 - s[1]) : s);
  const scene = async (t) => {
    await world.idle(); world.dir.clear(); const list = [{ sq: at(FROM[t]), type: t, color }, { sq: at(THEIR), type: PREY[t], color: color ^ 1 }];
    for (const s of ['a2', 'b2', 'f2', 'h2']) list.push({ sq: at(s), type: 1, color }); for (const s of ['a7', 'b7', 'f7', 'g7', 'h7']) list.push({ sq: at(s), type: 1, color: color ^ 1 });
    list.push({ sq: at('a1'), type: 4, color }, { sq: at('a8'), type: 4, color: color ^ 1 }, { sq: at('g8'), type: 6, color: color ^ 1 }); if (t !== 6) list.push({ sq: at('g1'), type: 6, color });
    world.stage.setPosition(list); return { a: world.stage.pieceAt(at(FROM[t])), v: world.stage.pieceAt(at(THEIR)) };
  };
  const play = async (t) => {
    const mine = (token = {}); now = t; draw(); if (world.dir.active) world.dir.skip(); await world.idle(); if (token !== mine || dead) return; if (settings.arena !== set || settings.set !== set) { await app.pickTheme('canh', set); if (settings.set !== set) await app.pickTheme('quan', set); }
    if (token !== mine || dead) return; const { a, v } = await scene(t); world.marks({ [a.sq]: { last: 1 }, [v.sq]: { last: 1 } }); world.view(color); await wait(420); if (token !== mine || dead) return; app.cineNote = `${PIECE[t]} kết liễu ${PIECE[PREY[t]].toLowerCase()}`; await world.dir.capture({ attacker: a, victim: v, to: v.sq, mode: reducedMotion() ? 'short' : 'full' }); if (token !== mine || dead) return; now = 0; draw();
  };
  const draw = () => fill(list, [1, 2, 3, 4, 5, 6].map((t) => h('button', { type: 'button', 'aria-current': now === t ? 'true' : null, onclick: () => play(t) }, piece(set, t, color), h('div', {}, h('b', {}, finisherOf(set, TYPE_NAMES[t], color)?.name ?? ''), h('small', {}, `${PIECE[t]}, bộ ${SETNAME[set]}`))))); draw();
  const body = [h('.tabs-wrap', {}, choice({ legend: 'Bộ quân', hideLegend: true, value: set, n: 3, onchange: async (v) => { set = v; await loadFinishers(v); draw(); play([5, 6, 2][Math.floor(Math.random() * 3)]); }, options: THEMES.map((id) => ({ value: id, label: SETNAME[id] })) })), tabs([['0', 'Bên trắng'], ['1', 'Bên đen']], '0', (v) => { color = Number(v); draw(); play(5); }, 'Bên ra chiêu'), list, h('p.note', {}, 'Mỗi loại quân có một chiêu riêng. Trong ván, chạm vào màn hình hoặc bấm phím cách để bỏ qua.')];
  return { title: 'Phòng kết liễu', cls: 'half', back: '', strip: false, stage: true, body, cinema: (on) => { if (!portrait()) return; if (on) world.insets({}); else app.fit(); }, shown: () => { world.stopAttract(); world.stage.on({ grab: null, hover: null, click: () => { if (world.dir.active) world.dir.skip(); } }); world.stage.setPosition([]); play(6).catch((e) => { console.error(e); toast('Không diễn được chiêu này', { warn: true }); }); }, dispose: () => { dead = true; token = null; world.dir.clear(); world.stage.on({ click: null }); document.documentElement.classList.remove('cinema'); app.titleEl.classList.remove('on'); app.skipEl.classList.remove('on'); } };
}
