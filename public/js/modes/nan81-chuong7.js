// Chương 7 của 81 nạn, "Sư Đà Lĩnh" (màn 55 đến 63). Cách viết luật tự chứa: xem đầu tệp nan81-tools.js.
import { WHITE, BLACK, PAWN, ROOK, QUEEN, KING, makePiece } from '../chess/core.js';
import { NONE, OP, X, near } from './nan81-effects.js';
import { CROSS, KINGS, SQUARES, alive, at, bits, events, has, kind, men, on, put, ray, rounds, setOf, sq, told, whiteMoves } from './nan81-tools.js';

const ROCK = 7; // khối chắn, trùng với modes/nan81.js
const MUD = SQUARES.filter((s) => s >> 4 > 1 && s >> 4 < 6); const mudAt = (s) => ((s >> 4) - 2) * 8 + (s & 7); const inMud = (s) => s >> 4 > 1 && s >> 4 < 6; const clean = (p, s) => (p.ex[0] >>> mudAt(s) & 1) === 1;
const PIG = { ride: CROSS, through: (p, s) => p.board[s] === ROCK };
// Từ hàng 1, 2 còn lối đi bộ nào sang hàng 7, 8 không.
const open = (p) => { const seen = new Set(SQUARES.filter((s) => s >> 4 === 1)); for (const s of seen) for (const d of KINGS) { const t = s + d; if (on(t) && t >> 4 > 6 - 1 && !inMud(t)) return true; if (on(t) && inMud(t) && clean(p, t)) seen.add(t); } return false; };
const HERBS = [['b7', 'Đại hoàng'], ['f7', 'Ba đậu'], ['d7', 'Nhọ nồi']];
const sick = (p, i) => alive(p, i) && !(p.ex[0] >> i & 1); const PATIENTS = [0, 1, 2, 3];
const RINGS = ['lửa', 'khói', 'cát']; const EVERY = 3;
const gazed = (p, s) => p.ex[0] <= p.turnNo && alive(p, 0) && near(p.who(0), s) <= 3 && ray(p, p.who(0), s);
const frozen = (p, s) => kind(p, s) !== KING && kind(p, s) !== PAWN && gazed(p, s);
const dark = (s) => (((s & 7) + (s >> 4)) & 1) === 0;
const POT = ['d4', 'e4', 'd5', 'e5'].map(sq); const EXITS = ['a4', 'a5', 'h4', 'h5'].map(sq);

export const LEVELS = {
  55: {
    fen: 'r2qk2r/8/8/8/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 3, foe: 'Con trăn lớn', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { d8: 'Con trăn', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Tám trăm dặm hồng chín rụng thối lấp kín đường núi. Bát Giới hiện hình heo lớn, ăn no rồi ủi thông lối đi.', quote: 'Nấu cho Lão Trư hai thạch gạo, rồi đứng xa ra!', by: 'Bát Giới',
    rule: ['Bát Giới mở đường', 'Hàng 3 tới hàng 6 ngập hồng thối. Không quân nào dừng ở đó hay đi thẳng xuyên qua được, trừ Bát Giới (Xe b1). Bát Giới đi tới đâu thì mọi ô vừa qua sạch tới đó, từ đó ai cũng đi được, kể cả Đen. Mất Bát Giới khi chưa thông đường là thua.'],
    third: { text: 'Ăn được con trăn (Hậu Đen)', done: (g) => !alive(g.pos, 1) },
    own: {
      track: ['b1', 'd8'], spec: (p, s) => (s === p.who(0) ? PIG : null), init(p) { p.own.paint(p); }, paint(p) { for (const s of MUD) { if (clean(p, s)) { if (p.board[s] === ROCK) p.board[s] = 0; } else if (!p.board[s]) p.board[s] = ROCK; } },
      after(p, m) { if (m.id === 0 && !m.magic) { const d = Math.sign((m.to >> 4) - (m.from >> 4)) * 16 + Math.sign((m.to & 7) - (m.from & 7)); for (let s = m.from + d; ; s += d) { if (inMud(s)) p.ex[0] |= 1 << mudAt(s); if (s === m.to) break; } } p.own.paint(p); }, fault: (p) => (!alive(p, 0) && !open(p) ? 'stuck' : ''),
      view: (p) => ({ cells: MUD.filter((s) => !clean(p, s)).map((s) => ({ sq: s, look: 'mud' })), line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. ${open(p) ? 'Đã thông một lối qua núi' : 'Chưa có lối nào thông'}` }),
      tell: (p, was) => (p.ex[0] !== was.ex[0] ? [{ t: 'plough', snd: 'dig' }] : []), score: (p) => { let best = 0; for (let f = 0; f < 8; f++) { let n = 0; for (let r = 2; r < 6; r++) if (clean(p, (r << 4) | f)) n++; best = Math.max(best, n); } return best * 70 + (open(p) ? 260 : 0) + (alive(p, 0) ? 150 : 0); }, ends: { stuck: ['Hết đường rồi', 'Không còn ai ủi được đống hồng thối'] },
    },
  },
  56: {
    fen: 'r1b1k2r/1p1p1p2/2n2n2/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 3, foe: 'Nước Chu Tử', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Lấy ba vị thuốc đúng thứ tự', names: { b7: 'Đại hoàng', f7: 'Ba đậu', d7: 'Nhọ nồi', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Ngộ Không bắt mạch cho vua bằng ba sợi tơ treo, rồi trộn đại hoàng, ba đậu và nhọ nồi thành thuốc.', quote: 'Bệnh này tên là chim đôi lạc bạn.', by: 'Ngộ Không',
    rule: ['Ăn đúng thứ tự', 'Ba Tốt Đen đứng yên là ba vị thuốc. Phải ăn theo đúng thứ tự: đại hoàng ở b7, ba đậu ở f7, nhọ nồi ở d7. Ăn sai thì các vị đã lấy hiện lại, bắt đầu từ đầu. Vị nào có quân đang đứng ở chỗ cũ thì đợi quân đó đi rồi mới hiện.'],
    third: { text: 'Lấy đủ trong 12 nước', done: (g) => whiteMoves(g) <= 12, lost: (g) => !g.ended && whiteMoves(g) >= 12 },
    own: {
      track: ['b7', 'f7', 'd7'], ban: (p, m) => !m.white && [0, 1, 2].includes(p.idOf(m.from)), called: (p, s) => HERBS[p.idOf(s)]?.[1], judge: (p) => (p.ex[0] === 3 ? 1 : 0),
      after(p, m) { if (m.hit >= 0) { if (m.hit === p.ex[0]) p.ex[0]++; else { p.ex[1] |= 1 << m.hit; for (let i = 0; i < p.ex[0]; i++) p.ex[1] |= 1 << i; p.ex[0] = 0; p.ex[2]++; } } for (const i of [0, 1, 2]) if (p.ex[1] >> i & 1 && !p.board[sq(HERBS[i][0])] && p.born(sq(HERBS[i][0]), makePiece(BLACK, PAWN), { id: i })) p.ex[1] &= ~(1 << i); },
      view: (p) => ({ cells: p.ex[0] < 3 ? [{ sq: sq(HERBS[p.ex[0]][0]), look: 'ring', color: '#6dff9a' }] : [], line: p.ex[0] < 3 ? `Vị kế tiếp: ${HERBS[p.ex[0]][1].toLowerCase()} ở ${HERBS[p.ex[0]][0]}. Đã có ${p.ex[0]} trên 3 vị` : 'Đủ ba vị thuốc rồi' }),
      tell: (p, was) => (p.ex[2] > was.ex[2] ? [{ t: 'spoiled', snd: 'error', warn: true, say: 'Sai thứ tự rồi! Các vị thuốc hiện lại, bắt đầu từ đại hoàng.' }] : p.ex[0] > was.ex[0] && p.ex[0] < 3 ? [{ t: 'herb', snd: 'coin', say: `Có ${HERBS[p.ex[0] - 1][1].toLowerCase()} rồi. Kế tiếp là ${HERBS[p.ex[0]][1].toLowerCase()} ở ${HERBS[p.ex[0]][0]}.` }] : []),
      score: (p) => p.ex[0] * 420 - p.ex[2] * 80, ends: { won: ['Đủ thuốc rồi!', 'Vua Chu Tử uống xong thì khỏi bệnh'] },
    },
  },
  57: {
    fen: 'r1b1kbnr/pp3ppp/8/8/2P2P2/1P4P1/8/2NQKBR1 w - - 0 1', ai: 3, foe: 'Bệnh tật', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Chữa khỏi ít nhất 3 người bệnh', names: { b3: 'Người bệnh', g3: 'Người bệnh', c4: 'Người bệnh', f4: 'Người bệnh', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Vua uống thuốc thì khỏi. Lần này là những người còn đang chờ thuốc ngoài cổng thành.', quote: 'Từng người một. Ai nặng thì trước.', by: 'Ngộ Không',
    rule: ['Chọn cứu ai trước', 'Bốn Tốt ở b3, g3, c4, f4 đang bệnh, không đi được. Ngộ Không đứng sát ai đủ 2 nước liền thì người đó khỏi. Cứ 4 nước, người chưa khỏi đứng đầu danh sách sẽ mất, theo thứ tự b3, g3, c4, f4. Bị Đen ăn cũng là mất. Chữa được 3 người là qua màn, ván dừng khi không còn ai bệnh.'],
    third: { text: 'Cứu cả bốn người', done: (g) => g.pos.ex[0] === 15, lost: (g) => PATIENTS.some((i) => !alive(g.pos, i) && !(g.pos.ex[0] >> i & 1)) },
    own: {
      track: ['b3', 'g3', 'c4', 'f4'], ban: (p, m) => { const i = m.white ? p.idOf(m.from) : -1; return i >= 0 && sick(p, i); },
      after(p, m) { if (m.side === WHITE) { for (const i of PATIENTS) { if (!sick(p, i)) continue; const n = p.monkey !== NONE && near(p.monkey, p.who(i)) === 1 ? p.ex[i + 1] + 1 : 0; p.ex[i + 1] = n; if (n >= 2) p.ex[0] |= 1 << i; } return; } if (rounds(p) % 4) return; const i = PATIENTS.find((x) => sick(p, x)); if (i !== undefined) p.take(OP.LEAVE, p.who(i)); },
      fault: (p) => (bits(p.ex[0]) + PATIENTS.filter((i) => sick(p, i)).length < 3 ? 'lost' : ''), judge: (p) => (bits(p.ex[0]) >= 3 && !PATIENTS.some((i) => sick(p, i)) ? 1 : 0),
      view(p) { const first = PATIENTS.find((x) => sick(p, x)); return { plus: PATIENTS.filter((i) => alive(p, i)).map((i) => [p.who(i), p.ex[0] >> i & 1 ? 'đã khỏi' : p.ex[i + 1] ? 'sắp khỏi' : '']).filter((x) => x[1]), cells: first === undefined ? [] : [{ sq: p.who(first), look: 'ring', color: '#ff5a4a' }], line: first === undefined ? `Đã chữa khỏi ${bits(p.ex[0])} người` : `Đã khỏi ${bits(p.ex[0])} người. Người ở ${at(p.who(first))} chỉ còn chờ được ${4 - (rounds(p) % 4)} nước` }; },
      tell(p, was, info) { const out = []; const d = p.ex[0] & ~was.ex[0]; if (d) out.push({ t: 'healed', snd: 'bell', say: `Chữa khỏi ${bits(d)} người!` }); if (PATIENTS.some((i) => was.ex[X.TRACK + i] && !alive(p, i) && !(p.ex[0] >> i & 1))) out.push({ t: 'died', snd: 'gong', warn: true, say: 'Một người bệnh không qua khỏi.' }); return out; },
      score: (p) => bits(p.ex[0]) * 420 + PATIENTS.filter((i) => sick(p, i)).reduce((n, i) => n + 80 + p.ex[i + 1] * 150 - (p.monkey === NONE ? 0 : near(p.monkey, p.who(i)) * 10), 0), ends: { won: ['Khỏi bệnh rồi!', 'Người bệnh tự đi được về nhà'], lost: ['Không cứu kịp', 'Hai người bệnh đã mất'] },
    },
  },
  58: {
    fen: 'r1brkbn1/ppp2ppp/8/8/8/8/PPPPPP2/1RNQKB2 w - - 0 1', ai: 3, foe: 'Tái Thái Tuế', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Tái Thái Tuế', names: { d8: 'Tái Thái Tuế', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    power: { act: 'cast', name: 'Chuông vàng', word: 'tráo hoặc rung chuông', icon: 'bell', off: 'Khoan đã', tip: 'Bấm vào Tái Thái Tuế. Chưa tráo thì Ngộ Không tráo chuông, tráo rồi thì rung cho nó đứng im 2 nước.', side: WHITE },
    story: 'Yêu quái có ba chuông vàng phun lửa, khói và cát. Ngộ Không hóa con ruồi, tráo ba chuông giả vào.', quote: 'Chuông của ngươi là chuông cái, của ta là chuông đực!', by: 'Ngộ Không',
    rule: ['Tráo chuông', 'Tái Thái Tuế là Xe Đen d8. Cứ 3 nước nó rung một chuông theo vòng, có báo trước. Lửa: thiêu Tốt trên cột của Ngộ Không, cột đó cháy thêm 1 nước. Khói: Ngộ Không đứng im 1 nước. Cát: quân Trắng nào có ô sau trống thì lùi 1 ô. Ngộ Không đứng sát nó thì dùng được một nước để tráo. Từ đó chuông về tay bạn, rung được 3 lần, mỗi lần nó đứng im 2 nước.'],
    third: { text: 'Tráo chuông trước lần rung thứ ba', done: (g) => g.pos.ex[0] === 1 && g.pos.ex[5] <= 2, lost: (g) => !g.pos.ex[0] && g.pos.ex[4] > 2 },
    own: {
      track: ['d8'], period: 9, ban: (p, m) => p.ex[3] > p.turnNo && (m.to & 7) === p.ex[2] - 1, wall: (p, s) => p.ex[3] > p.turnNo && (s & 7) === p.ex[2] - 1, judge: (p) => (alive(p, 0) ? 0 : 1),
      charges: (p) => (!alive(p, 0) ? 0 : p.ex[0] ? p.ex[1] : 1), powers: (p) => (p.held(p.who(0)) || (!p.ex[0] && (p.monkey === NONE || p.held(p.monkey) || near(p.monkey, p.who(0)) !== 1)) ? [] : [[p.ex[0] ? p.king[WHITE] : p.monkey, p.who(0)]]),
      cast(p) { if (p.ex[0]) { p.ex[1]--; p.hold(p.who(0), 2); } else { p.ex[0] = 1; p.ex[1] = 3; p.ex[5] = p.ex[4]; } },
      after(p, m) {
        const n = rounds(p); if (m.side !== BLACK || n % EVERY || p.ex[0] || !alive(p, 0)) return; const k = p.ex[4]++ % 3;
        if (k === 0 && p.monkey !== NONE) { const f = p.monkey & 7; p.ex[2] = f + 1; p.ex[3] = p.turnNo + 2; for (let r = 0; r < 8; r++) if (kind(p, (r << 4) | f) === PAWN) p.take(OP.BURN, (r << 4) | f); }
        if (k === 1 && p.monkey !== NONE) p.hold(p.monkey, 1); if (k === 2) for (const s of men(p, WHITE)) if (kind(p, s) !== KING && s >> 4 > (kind(p, s) === PAWN ? 1 : 0) && !p.board[s - 16]) p.hop(s, s - 16);
      },
      view: (p) => ({ cells: p.ex[3] > p.turnNo ? SQUARES.filter((s) => (s & 7) === p.ex[2] - 1).map((s) => ({ sq: s, look: 'fire' })) : [], line: !alive(p, 0) ? 'Đã bắt được Tái Thái Tuế' : p.ex[0] ? `Chuông đã về tay bạn, còn rung được ${p.ex[1]} lần${p.held(p.who(0)) ? '. Nó đang đứng im, ăn ngay!' : ''}` : `Còn ${EVERY - (rounds(p) % EVERY)} nước nữa nó rung chuông ${RINGS[p.ex[4] % 3]}` }),
      tell(p, was, info) { if (info.power) return [p.ex[0] && !was.ex[0] ? { t: 'stolen', snd: 'monkey', say: 'Tráo được chuông rồi! Từ giờ bạn rung được 3 lần.' } : { t: 'rung', snd: 'bell', say: 'Bạn rung chuông, Tái Thái Tuế đứng im 2 nước.' }]; if (p.ex[4] === was.ex[4]) return []; const k = was.ex[4] % 3; return [{ t: 'ring', snd: k === 0 ? 'fire' : k === 1 ? 'dust' : 'sand', warn: true, say: ['Chuông lửa! Cột của Ngộ Không bốc cháy.', 'Chuông khói! Ngộ Không cay mắt, đứng im 1 nước.', 'Chuông cát! Quân Trắng bị đẩy lùi.'][k] }]; },
      score: (p) => (p.ex[0] ? 220 + p.ex[1] * 60 : p.monkey !== NONE && alive(p, 0) ? -near(p.monkey, p.who(0)) * 14 : 0), ends: { won: ['Bắt được rồi!', 'Hoàng hậu được đưa về nước Chu Tử'] },
    },
  },
  59: {
    fen: 'r1b1k2r/1ppppppp/8/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 3, foe: 'Bảy nàng nhện', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Đường Tăng tự đi xin cơm, lạc vào động Bàn Tơ của bảy nàng nhện.', quote: 'Hôm nay để thầy đi. Lần nào cũng các con vất vả.', by: 'Đường Tăng',
    rule: ['Tơ giăng sau lưng', 'Bảy Tốt Đen là bảy nàng nhện. Mỗi khi một nàng đi, ô nàng vừa rời dính tơ. Quân Trắng dừng ở ô có tơ thì đứng im 2 nước, riêng Đường Tăng 1 nước, rồi tơ đứt. Nhện càng tiến, lưới càng dày.'],
    third: { text: 'Đường Tăng không vướng tơ', done: (g) => !g.pos.ex[2], lost: (g) => g.pos.ex[2] > 0 },
    own: {
      after(p, m) { if (m.rest || m.magic) return; if (m.side === BLACK) { if (kind(p, m.to) === PAWN) put(p, 0, m.from); return; } if (!has(p, 0, m.to)) return; put(p, 0, m.to, false); const k = kind(p, m.to) === KING; if (k) p.ex[2]++; p.hold(m.to, k ? 1 : 2); },
      view: (p) => ({ cells: setOf(p, 0).map((s) => ({ sq: s, look: 'web' })), line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. Trên bàn có ${setOf(p, 0).length} mạng tơ` }), tell: (p, was, info) => (info.color === WHITE && p.held(info.to) ? [{ t: 'webbed', snd: 'lock', warn: true, say: `Vướng tơ ở ${info.toName}, đứng im ${p.heldFor(info.to)} nước.` }] : []),
      score(p) { let v = 0; for (const s of men(p, WHITE)) if (p.held(s)) v -= kind(p, s) === KING ? 120 : 90; return v; },
    },
  },
  60: {
    fen: 'r3k3/pp3ppp/8/3q4/8/8/PPPPPPPP/1RNQKBN1 w - - 0 1', ai: 3, foe: 'Đa Mục quái', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Đa Mục quái', names: { d5: 'Đa Mục', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Thiên mã' },
    power: { act: 'cast', name: 'Kim thêu', word: 'phóng kim thêu', icon: 'needle', off: 'Cất kim', tip: 'Bấm vào Đa Mục để phóng kim. Kim quang tắt 2 nước.', side: WHITE },
    story: 'Đạo sĩ ở Hoàng Hoa quán cởi áo, nghìn con mắt bên sườn tỏa kim quang. Chỉ cây kim thêu của Tỳ Lam Bà phá được.', quote: 'Kim này không phải sắt, không phải vàng, luyện trong mắt con trai ta.', by: 'Tỳ Lam Bà',
    rule: ['Bị nhìn là đứng hình', 'Hậu Đen là Đa Mục. Quân Trắng nào đang bị nó nhìn thẳng tới trong vòng 3 ô thì không đi và không đánh được, trừ Đường Tăng và các Tốt. Chen quân khác vào giữa để che mắt nó, hoặc đánh từ chỗ nó không nhìn thấy, như Mã. Một lần trong ván, bạn phóng kim thêu thay nước đi để tắt kim quang 2 nước.'],
    third: { text: 'Không dùng kim thêu', done: (g) => g.pos.ex[1] === 1, lost: (g) => !g.pos.ex[1] },
    own: {
      track: ['d5'], init(p) { p.ex[1] = 1; }, ban: (p, m) => m.white && frozen(p, m.from), sees: (p, f, s, by) => by === BLACK || !frozen(p, f), judge: (p) => (alive(p, 0) ? 0 : 1),
      charges: (p) => (alive(p, 0) ? p.ex[1] : 0), powers: (p) => [[p.king[WHITE], p.who(0)]], cast(p) { p.ex[1] = 0; p.ex[0] = p.turnNo + 4; },
      view(p) { const seen = men(p, WHITE).filter((s) => frozen(p, s)); return { cells: seen.map((s) => ({ sq: s, look: 'ring', color: '#ffd257' })), plus: seen.map((s) => [s, 'bị nhìn']), line: !alive(p, 0) ? 'Đã bắt được Đa Mục' : p.ex[0] > p.turnNo ? `Kim quang đang tắt, còn ${Math.ceil((p.ex[0] - p.turnNo) / 2)} nước. Đa Mục ở ${at(p.who(0))}` : `Đa Mục ở ${at(p.who(0))} đang ghìm ${seen.length} quân${p.ex[1] ? '. Còn 1 cây kim' : ''}` }; },
      tell: (p, was, info) => (info.power ? [{ t: 'needle', snd: 'laser', say: 'Kim thêu bay tới, nghìn con mắt nhắm lại 2 nước!' }] : []), score: (p) => p.ex[1] * 90 - men(p, WHITE).filter((s) => frozen(p, s)).length * 14, ends: { won: ['Bắt được rồi!', 'Đa Mục hiện nguyên hình con rết lớn'] },
    },
  },
  61: {
    fen: 'r2qk2r/pppppppp/pppppppp/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 3, foe: 'Yêu binh Sư Đà', hero: 'Đường Tăng', law: {}, goal: { type: 'own', moves: 14 }, task: 'Loại 10 Tốt Đen trong 14 nước', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Núi Sư Đà có bốn vạn tám nghìn yêu binh. Ngộ Không giả làm tiểu yêu đi tuần, kể chuyện mình cho chúng nghe tới khi chúng bỏ chạy.', quote: 'Các ngươi biết Tôn Ngộ Không ăn tiểu yêu theo kiểu gì không?', by: 'Ngộ Không',
    rule: ['Dọa cho chạy', 'Đen có 16 Tốt. Sau mỗi nước của bạn, mọi Tốt Đen đứng sát Ngộ Không mà không được Xe hay Vua của nó bảo vệ thì bỏ chạy khỏi bàn. Tốt bị ăn cũng được tính. Hãy tìm chỗ đứng dọa được nhiều nhất mà không bị ăn.'],
    third: { text: 'Một lần dọa chạy ít nhất 4 con', done: (g) => g.pos.ex[1] >= 4 },
    own: {
      late: true, after(p, m) { if (m.side !== WHITE) return; if ((m.cap & 7) === PAWN) p.ex[0]++; if (p.monkey === NONE) return; let n = 0; const list = KINGS.map((d) => p.monkey + d).filter((s) => on(s) && p.board[s] === makePiece(BLACK, PAWN) && !p.attackersOf(s, BLACK).some((f) => kind(p, f) === ROOK || kind(p, f) === KING)); for (const s of list) if (p.take(OP.LEAVE, s)) n++; p.ex[0] += n; p.ex[1] = Math.max(p.ex[1], n); p.ex[2] = n; },
      judge: (p) => (p.ex[0] >= 10 ? 1 : 0), view: (p) => ({ cells: p.monkey === NONE ? [] : KINGS.map((d) => p.monkey + d).filter(on).map((s) => ({ sq: s, look: 'light' })), line: `Đã loại ${Math.min(10, p.ex[0])} trên 10 Tốt Đen` }),
      tell: (p, was, info) => (info.color === WHITE && p.ex[2] ? [{ t: 'scare', snd: 'monkey', say: `Ngộ Không kể chuyện, ${p.ex[2]} tiểu yêu bỏ chạy!` }] : []), score: (p) => p.ex[0] * 130, ends: { won: ['Yêu binh tan rồi!', 'Quá nửa đám tiểu yêu đã bỏ chạy'] },
    },
  },
  62: {
    fen: 'r3k1qr/ppp2ppp/8/8/8/8/PPPPPPPP/1NNQKBR1 w - - 0 1', ai: 3, foe: 'Ba ma vương', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Hạ cả ba ma vương', names: { a8: 'Sư xanh', h8: 'Voi trắng', g8: 'Đại bàng', b1: 'Thiên mã', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Sư xanh há miệng nuốt mười vạn thiên binh. Voi trắng cuốn vòi. Đại bàng vỗ một cái bay chín vạn dặm.', quote: 'Nuốt ta vào thì dễ. Mời ta ra mới khó.', by: 'Ngộ Không',
    rule: ['Mỗi ma một điểm yếu', 'Sư xanh (Xe a8) chỉ ăn được khi đứng ở ô đậm. Voi trắng (Xe h8) chỉ ăn được khi đứng ở ô nhạt. Đại bàng (Hậu g8) chỉ ăn được ngay sau khi nó vừa bay, tức nước liền trước của Đen là nước của nó. Con nào vừa ăn quân thì no căng, ăn lại được ngay dù đứng ở đâu. Vòng xanh báo con nào đang ăn được.'],
    third: { text: 'Hạ Đại bàng cuối cùng', done: (g) => g.pos.ex[1] === 3, lost: (g) => !alive(g.pos, 2) && (alive(g.pos, 0) || alive(g.pos, 1)) },
    own: {
      track: ['a8', 'h8', 'g8'], weak: (p, i) => alive(p, i) && (p.ex[2] === i + 1 || (i === 0 ? dark(p.who(0)) : i === 1 ? !dark(p.who(1)) : p.ex[0] === 1)), ban: (p, m) => { if (!m.white || !m.cap) return false; const i = p.idOf(m.to); return i >= 0 && !p.own.weak(p, i); },
      after(p, m) { if (m.side === BLACK) { p.ex[0] = m.id === 2 ? 1 : 0; p.ex[2] = m.cap ? m.id + 1 : 0; } else if (m.hit >= 0) p.ex[1] = m.hit + 1; }, judge: (p) => ([0, 1, 2].some((i) => alive(p, i)) ? 0 : 1),
      view: (p) => ({ cells: [0, 1, 2].filter((i) => alive(p, i)).map((i) => ({ sq: p.who(i), look: 'ring', color: p.own.weak(p, i) ? '#6dff9a' : '#ff5a4a' })), line: `Còn ${['Sư xanh', 'Voi trắng', 'Đại bàng'].filter((_, i) => alive(p, i)).join(', ') || 'không còn ma nào'}. Ăn được lúc này: ${['Sư xanh', 'Voi trắng', 'Đại bàng'].filter((_, i) => p.own.weak(p, i)).join(', ') || 'chưa có'}` }),
      tell(p, was) { const i = [0, 1, 2].find((x) => was.ex[X.TRACK + x] && !alive(p, x)); return i === undefined ? [] : [{ t: 'slain', snd: 'coin', say: `Hạ được ${['Sư xanh', 'Voi trắng', 'Đại bàng'][i]}!` }]; },
      score: (p) => [0, 1, 2].reduce((n, i) => n + (alive(p, i) ? (p.own.weak(p, i) && p.attacked(p.who(i), WHITE) ? 60 : 0) : 420), 0), ends: { won: ['Hạ cả ba rồi!', 'Văn Thù, Phổ Hiền và Như Lai tới thu lại ba con vật'] },
    },
  },
  63: {
    fen: '1rb1k1r1/1p2n1p1/8/2PN1P2/2QKBR2/8/8/1n2r2b w - - 0 1', ai: 3, foe: 'Thành Sư Đà', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Đưa Đường Tăng ra một trong bốn cổng', names: { d5: 'Long Mã', e4: 'Sa Tăng', f4: 'Bát Giới' },
    story: 'Thành Sư Đà từ vua tới dân đều là yêu. Cả đoàn bị bắt, đưa vào lồng hấp chờ canh năm.', quote: 'Tầng dưới cùng nóng nhất, để Lão Trư nằm trên.', by: 'Bát Giới',
    rule: ['Bị vây từ hai phía', 'Đội của bạn ở giữa bàn, Đen ở cả trên lẫn dưới. Đường Tăng tới một trong bốn cổng a4, a5, h4, h5 là thắng. Bốn ô d4, e4, d5, e5 là lồng hấp: quân Trắng ở yên trong đó quá 3 nước liền thì mất, Đường Tăng ở quá 3 nước thì thua.'],
    third: { text: 'Thoát trong 12 nước', done: (g) => whiteMoves(g) <= 12, lost: (g) => !g.ended && whiteMoves(g) >= 12 },
    own: {
      track: ['d5', 'e4', 'f4'], judge: (p) => (EXITS.includes(p.king[WHITE]) && p.side === BLACK ? 1 : 0), fault: (p) => (p.ex[4] ? 'steamed' : ''),
      after(p, m) { if (m.side !== WHITE) return; POT.forEach((s, i) => { const v = p.board[s]; if (!v || v >> 3 !== WHITE) { p.ex[i] = 0; return; } p.ex[i] = m.to === s && m.from !== s ? 0 : p.ex[i] + 1; if (p.ex[i] <= 3) return; if (kind(p, s) === KING) p.ex[4] = 1; else if (p.take(OP.BURN, s)) p.ex[i] = 0; }); },
      view: (p) => ({ cells: [...POT.map((s) => ({ sq: s, look: 'ember' })), ...EXITS.map((s) => ({ sq: s, look: 'gate' }))], signs: EXITS.map((s) => ({ sq: s, text: 'Cổng' })), plus: POT.filter((s) => p.board[s] && p.board[s] >> 3 === WHITE).map((s) => [s, `hấp ${p.ex[POT.indexOf(s)]}/3`]), line: `Đường Tăng cách cổng gần nhất ${Math.min(...EXITS.map((s) => near(s, p.king[WHITE])))} bước` }),
      tell: (p, was) => (POT.some((s, i) => p.ex[i] === 3 && was.ex[i] === 2) ? [{ t: 'hot', snd: 'fire', warn: true, say: 'Có người ở trong lồng hấp đã 3 nước, nước sau phải ra ngay!' }] : []), score: (p, k) => 500 - Math.min(...EXITS.map((s) => near(s, k) * 70 + (p.attacked(s, BLACK) ? 60 : 0))), ends: { won: ['Thoát rồi!', 'Cả đoàn ra được khỏi thành Sư Đà'], steamed: ['Chín mất rồi', 'Đường Tăng ở trong lồng hấp quá lâu'] },
    },
  },
};
