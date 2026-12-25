// Chương 5 của 81 nạn, "Vòng thép và tình kiếp" (màn 37 đến 45). Cách viết luật tự chứa: xem đầu tệp nan81-tools.js.
import { WHITE, BLACK, KNIGHT, BISHOP, ROOK, KING, PAWN, makePiece } from '../chess/core.js';
import { NONE, OP, near } from './nan81-effects.js';
import { KINGS, SQUARES, STEP, alive, at, bits, events, has, kind, nth, on, put, rounds, side, sq, told, whiteMoves } from './nan81-tools.js';

const ICE = SQUARES.filter((s) => s >> 4 === 3 || s >> 4 === 4);
const iceLeft = (p) => ICE.filter((s) => !has(p, 0, s)).length;
const CORNERS = [0, 1, 16, 17]; // bốn ô của giỏ, tính từ góc dưới trái
const inBasket = (p) => alive(p, 0) && CORNERS.some((d) => p.ex[0] - 1 + d === p.who(0));
const HELP = [[KNIGHT, 'Na Tra'], [BISHOP, 'Hỏa Đức'], [ROOK, 'Thủy Đức']];
const PALACES = ['a4', 'h4', 'c6', 'f6'].map(sq);
const hint = (p) => { const s = PALACES[p.secret]; return bits(p.ex[0]) < 2 ? `Tiên quan mách: cung ấy ở ${s >> 4 > 3 ? 'nửa bàn trên' : 'nửa bàn dưới'}.` : `Tiên quan mách: cung ấy ở ${(s & 7) < 4 ? 'cánh trái' : 'cánh phải'}.`; };
const NYMPH = { hop: KINGS, calm: true };
const resting = (p, i) => !(p.ex[3] >> i & 1) && p.ex[i] > 0 && p.ex[i] === rounds(p); // i: 0 Đường Tăng, 1 Bát Giới

export const LEVELS = {
  37: {
    fen: 'r1b1kb1r/pp3ppp/2n5/8/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 3, foe: 'Linh Cảm', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Linh Cảm làm tuyết rơi, đóng băng mặt sông. Đường Tăng nóng lòng đi sớm nên cả đoàn sụp xuống.', quote: 'Băng dày ba thước, thầy bảo thế. Lão Trư nghe nó kêu răng rắc.', by: 'Bát Giới',
    rule: ['Băng vỡ sau lưng', 'Hàng 4 và 5 là mặt sông đóng băng. Ô băng nào có quân rời đi thì vỡ thành nước, từ đó không ai dừng ở đó được nữa, nhưng vẫn lướt qua được. Quân Đen cũng làm vỡ băng. Nhớ chừa đường cho Đường Tăng.'],
    third: { text: 'Đường Tăng qua sông khi còn ít nhất 10 ô băng', done: (g) => g.pos.ex[2] > 10, lost: (g) => iceLeft(g.pos) < 10 && !g.pos.ex[2] },
    own: {
      ban: (p, m) => has(p, 0, m.to), wall: (p, s) => has(p, 0, s), after(p, m) { if (!m.rest && ICE.includes(m.from)) put(p, 0, m.from); if (!p.ex[2] && p.king[WHITE] >> 4 > 4) p.ex[2] = iceLeft(p) + 1; },
      view: (p) => ({ cells: ICE.map((s) => ({ sq: s, look: has(p, 0, s) ? 'water' : 'ice' })), line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. Còn ${iceLeft(p)} ô băng` }), tell: (p, was, info) => (info.from !== info.to && ICE.includes(info.from) ? [{ t: 'crack', snd: 'glass' }] : []),
      score: (p, k) => (k >> 4 < 5 ? iceLeft(p) * 9 : 150),
    },
  },
  38: {
    fen: 'r3k2r/pp3ppp/2n5/8/2b5/8/3PPPP1/2NQK1R1 w - - 0 1', ai: 3, foe: 'Linh Cảm', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Úp giỏ lên con cá vàng', names: { c4: 'Cá vàng', c1: 'Long Mã', g1: 'Bát Giới' },
    power: { act: 'cast', name: 'Kéo giỏ', word: 'kéo giỏ', icon: 'basket', off: 'Thôi kéo', tip: 'Chọn ô mới cho góc dưới trái của giỏ. Mỗi lần giỏ dời được 1 ô, theo hướng nào cũng được.', side: WHITE },
    story: 'Linh Cảm vốn là cá vàng trong ao sen của Quan Âm. Bồ Tát chưa kịp trang điểm đã đan giỏ trúc đi bắt.', quote: 'Chết thì đi, sống thì ở.', by: 'Quan Âm',
    rule: ['Kéo giỏ', 'Giỏ trúc là khung 2×2 ô, lúc đầu ở g3, h3, g4, h4. Thay một nước đi, bạn dời giỏ 1 ô theo hướng bất kỳ. Cá vàng (Tượng Đen c4) nằm trong khung là bạn thắng. Cá chỉ bơi từ hàng 3 tới hàng 6 và không ai ăn được nó. Mẹo: chiếu Vua để Đen bận đỡ, rồi kéo giỏ.'],
    third: { text: 'Dời giỏ không quá 6 lần', done: (g) => g.pos.ex[1] <= 6, lost: (g) => g.pos.ex[1] > 6 },
    own: {
      track: ['c4'], init(p) { p.ex[0] = sq('g3') + 1; }, ban: (p, m) => (m.white ? m.to === p.who(0) && Boolean(m.cap) : m.from === p.who(0) && (m.to >> 4 < 2 || m.to >> 4 > 5)), charges: (p) => Math.max(0, 20 - p.ex[1]),
      powers: (p) => KINGS.map((d) => p.ex[0] - 1 + d).filter((s) => on(s) && (s & 7) < 7 && s >> 4 < 7).map((s) => [p.king[WHITE], s]), cast(p, m) { p.ex[0] = m.to + 1; p.ex[1]++; }, judge: (p) => (inBasket(p) ? 1 : 0),
      view: (p) => ({ cells: [{ sq: p.ex[0] - 1, look: 'basket' }], line: `Cá vàng ở ${at(p.who(0))}. Đã dời giỏ ${p.ex[1]} lần` }), tell: (p, was, info) => (inBasket(p) ? [{ t: 'netted', snd: 'water' }] : info.power ? [{ t: 'pull', snd: 'whoosh' }] : []),
      score(p) { const f = p.who(0); const a = p.ex[0] - 1; let d = 9; for (const c of CORNERS) d = Math.min(d, near(a + c, f)); return -d * 42; }, ends: { won: ['Úp được rồi!', 'Cá vàng ngoan ngoãn nằm trong giỏ'] },
    },
  },
  39: {
    fen: '1nbrk1nr/ppp2ppp/3p4/8/8/8/PPPPPPP1/1R1QKBN1 w - - 0 1', ai: 3, foe: 'Thanh Ngưu tinh', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { b1: 'Bát Giới', f1: 'Sa Tăng', g1: 'Long Mã', d8: 'Thanh Ngưu' },
    story: 'Thanh Ngưu tinh có chiếc vòng trắng. Nó tung lên là gậy, đao, lửa, nước đều bay vào vòng.', quote: 'Gậy của ta đâu? Trả gậy đây!', by: 'Ngộ Không',
    rule: ['Ăn quân là mất vũ khí', 'Quân Trắng nào vừa ăn một quân Đen thì bị vòng thép thu mất vũ khí, từ đó chỉ còn đi và đánh được 1 ô như Vua. Tốt và Đường Tăng không bị ảnh hưởng. Mỗi lần ăn là một cái giá, nên để Tốt mở đường.'],
    third: { text: 'Ngộ Không còn gậy khi tới đích', done: (g) => g.pos.monkey !== NONE && !g.pos.flagged(g.pos.monkey), lost: (g) => g.pos.monkey === NONE || g.pos.flagged(g.pos.monkey) },
    own: {
      spec: (p, s) => (p.flagged(s) ? STEP : null), after(p, m) { if (m.side === WHITE && m.cap && ![PAWN, KING].includes(kind(p, m.to))) p.mark(m.to); },
      view(p) { const bare = SQUARES.filter((s) => p.board[s] && p.flagged(s)); return { plus: bare.map((s) => [s, 'tay không']), line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa${bare.length ? `. ${bare.length} người đang tay không` : ''}` }; },
      tell: (p, was, info) => (info.color === WHITE && info.captured && p.flagged(info.to) ? [{ t: 'disarm', snd: 'steelring', warn: true, say: `Vòng thép bay tới, quân ở ${info.toName} mất vũ khí! Từ giờ chỉ đi được 1 ô.` }] : []),
      score: (p) => { let v = 0; for (const s of SQUARES) if (p.board[s] && p.flagged(s)) v -= [0, 0, 110, 130, 280, 620, 0][kind(p, s)]; return v; },
    },
  },
  40: {
    fen: '1n1rkb1r/ppp2ppp/8/8/8/8/2PPPPP1/2N1KB1Q w - - 0 1', ai: 3, foe: 'Thanh Ngưu tinh', hero: 'Đường Tăng', law: {}, goal: { type: 'own', moves: 24 }, task: 'Chiếu Vua Đen 4 lần trong 24 nước', names: { d8: 'Thanh Ngưu', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Na Tra, Hỏa Đức, Thủy Đức lần lượt xuống giúp, rồi lần lượt về tay không.', quote: 'Tới sáu món binh khí, nó lấy đủ cả sáu.', by: 'Na Tra',
    rule: ['Viện binh dễ mất', 'Bát Giới đang bị bắt nên không có mặt. Sau nước 3, 6, 9 có thêm một Mã, một Tượng, một Xe tới giúp ở hàng 1. Quân Trắng nào, trừ Đường Tăng, đi tới ô trong vòng 2 ô quanh Thanh Ngưu (Xe Đen d8) thì bị vòng thép thu mất. Hãy chiếu từ xa, hoặc ăn luôn nó.'],
    third: { text: 'Không mất viện binh nào', done: (g) => [1, 2, 3].every((i) => i > g.pos.ex[1] || alive(g.pos, i)), lost: (g) => [1, 2, 3].some((i) => i <= g.pos.ex[1] && !alive(g.pos, i)) },
    own: {
      track: ['d8'], late: true,
      after(p, m) {
        if (m.side === BLACK) { const n = p.ex[1]; if (n < 3 && rounds(p) >= (n + 1) * 3 && p.homeward(makePiece(WHITE, HELP[n][0]), { id: n + 1 })) p.ex[1]++; return; }
        const ox = p.who(0); if (ox !== NONE && kind(p, m.to) !== KING && near(m.to, ox) <= 2) p.take(OP.SUCK, m.to); if (p.attacked(p.king[BLACK], WHITE)) p.ex[0]++;
      },
      called: (p, s) => HELP[p.idOf(s) - 1]?.[1], judge: (p) => (p.ex[0] >= 4 ? 1 : 0),
      view(p) { const ox = p.who(0); return { cells: ox === NONE ? [] : SQUARES.filter((s) => near(s, ox) <= 2 && s !== ox).map((s) => ({ sq: s, look: 'zone' })), line: `Đã chiếu ${Math.min(4, p.ex[0])} trên 4 lần${p.ex[1] < 3 ? `. ${HELP[p.ex[1]][1]} tới sau ${Math.max(1, (p.ex[1] + 1) * 3 - rounds(p))} nước` : ''}` }; },
      tell(p, was, info) { const out = []; if (p.ex[1] > was.ex[1]) out.push({ t: 'aid', snd: 'holy', say: `${HELP[was.ex[1]][1]} xuống giúp!` }); if (p.ex[0] > was.ex[0] && p.ex[0] < 4) out.push({ t: 'hit', snd: 'bell', say: `Chiếu lần thứ ${p.ex[0]}, còn ${4 - p.ex[0]} lần nữa.` }); if (info.color === WHITE && !p.board[info.to]) out.push({ t: 'snatched', snd: 'steelring', warn: true, say: 'Đứng gần Thanh Ngưu quá, vòng thép thu mất rồi!' }); return out; },
      score: (p) => p.ex[0] * 330 + (alive(p, 0) ? 0 : 120), ends: { won: ['Chiếu đủ bốn lần!', 'Thanh Ngưu phải lui về giữ động'] },
    },
  },
  41: {
    fen: '1nbrkbr1/pp3ppp/8/8/8/8/PPPPPPP1/2NQKBR1 w - - 0 1', ai: 3, noHint: true, foe: 'Thanh Ngưu tinh', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Tìm chủ của Thanh Ngưu rồi ăn nó', names: { d8: 'Thanh Ngưu', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Phật biết lai lịch con trâu nhưng không nói thẳng, chỉ cho mang theo mười tám hạt cát vàng. Chủ của nó là Thái Thượng Lão Quân.', quote: 'Ta nói ra thì nó mắng ta. Con cứ tới cung Đâu Suất mà hỏi.', by: 'Như Lai',
    rule: ['Đi hỏi từng cung', 'Bốn cung ở a4, h4, c6, f6, một trong số đó là cung Đâu Suất, mỗi ván mỗi khác. Ngộ Không dừng chân ở cung nào thì biết cung đó. Nhầm cung thì được một lời mách. Đúng cung thì Thanh Ngưu (Xe Đen d8) mất vòng, đứng im 2 nước và ăn được. Trước đó không ai ăn được nó. Mất Ngộ Không khi chưa tìm ra là thua.'],
    third: { text: 'Tìm đúng sau nhiều nhất 2 cung', done: (g) => g.pos.ex[1] === 1 && bits(g.pos.ex[0]) <= 2, lost: (g) => bits(g.pos.ex[0]) > 2 },
    own: {
      secrets: 4, track: ['d8'], ban: (p, m) => m.white && Boolean(m.cap) && m.to === p.who(0) && !p.ex[1],
      after(p, m) { if (m.side !== WHITE || p.ex[1]) return; const i = PALACES.indexOf(p.monkey); if (i < 0 || p.ex[0] >> i & 1) return; p.ex[0] |= 1 << i; if (i === p.secret) { p.ex[1] = 1; if (alive(p, 0)) p.hold(p.who(0), 2); } },
      judge: (p) => (alive(p, 0) ? 0 : 1), fault: (p) => (!p.ex[1] && p.monkey === NONE ? 'lost' : ''),
      view: (p) => ({ cells: PALACES.map((s) => ({ sq: s, look: 'gate' })), signs: PALACES.map((s, i) => (p.ex[0] >> i & 1 ? (i === p.secret ? { sq: s, text: 'Đâu Suất', tone: 'good' } : { sq: s, text: 'Nhầm cung', tone: 'bad' }) : { sq: s, text: 'Cung ?' })), line: p.ex[1] ? `Thanh Ngưu mất vòng rồi, ăn nó ở ${at(p.who(0))}!` : p.ex[0] ? hint(p) : 'Đưa Ngộ Không tới một trong bốn cung để hỏi' }),
      tell: (p, was) => (p.ex[0] === was.ex[0] ? [] : p.ex[1] ? [{ t: 'found', snd: 'holy', say: 'Đúng cung Đâu Suất! Thanh Ngưu mất vòng, đứng im 2 nước.' }] : [{ t: 'palace', snd: 'bell', say: `Nhầm cung rồi. ${hint(p)}` }]),
      score: (p) => (p.ex[1] ? 550 : bits(p.ex[0]) * 130 + (PALACES.some((s, i) => !(p.ex[0] >> i & 1) && p.attackersOf(s, WHITE).includes(p.monkey)) ? 70 : 0)), ends: { won: ['Bắt được trâu rồi!', 'Thái Thượng Lão Quân dắt trâu về cung'], lost: ['Mất Ngộ Không', 'Không còn ai đi hỏi lai lịch con trâu'] },
    },
  },
  42: {
    fen: 'r3kb2/1q3ppp/8/8/8/2N3P1/PPPPPPBP/3QK1R1 w - - 0 1', ai: 3, foe: 'Như Ý chân tiên', hero: 'Đường Tăng', law: {}, goal: { type: 'own', moves: 18 }, task: 'Mang nước giải cho hai người trong 18 nước', names: { b7: 'Như Ý', g1: 'Bát Giới', c3: 'Long Mã', g2: 'Sa Tăng' },
    story: 'Đường Tăng và Bát Giới uống nước sông Tử Mẫu rồi cùng có mang. Nước suối Lạc Thai thì Như Ý chân tiên giữ, chú của Hồng Hài Nhi.', quote: 'Sinh ra bằng lối nào đây, trời ơi!', by: 'Bát Giới',
    rule: ['Hai người nặng bụng', 'Đường Tăng và Bát Giới (Xe g1) đi một nước thì phải nghỉ một nước, trừ khi Đường Tăng đang bị chiếu. Ngộ Không dừng ở suối a6 thì lấy được nước, rồi tới đứng sát ai thì người đó khỏi. Chữa đủ hai người trong 18 nước là thắng. Mất Ngộ Không, hoặc mất Bát Giới khi chưa chữa, là thua.'],
    third: { text: 'Chữa xong trong 9 nước', done: (g) => whiteMoves(g) <= 9, lost: (g) => !g.ended && whiteMoves(g) >= 9 },
    own: {
      track: ['g1'], late: true, ban: (p, m) => m.white && ((m.type === KING && resting(p, 0) && !p.inCheck()) || (m.from === p.who(0) && resting(p, 1))),
      after(p, m) { if (m.side !== WHITE) return; const n = nth(p); if (kind(p, m.to) === KING && !m.rest) p.ex[0] = n; if (m.id === 0) p.ex[1] = n; const k = p.monkey; if (k === sq('a6')) p.ex[2] = 1; if (!p.ex[2] || k === NONE) return; if (near(k, p.king[WHITE]) === 1) p.ex[3] |= 1; if (alive(p, 0) && near(k, p.who(0)) === 1) p.ex[3] |= 2; },
      judge: (p) => (p.ex[3] === 3 ? 1 : 0), fault: (p) => (p.monkey === NONE || (!alive(p, 0) && !(p.ex[3] & 2)) ? 'lost' : ''),
      view: (p) => ({ cells: [{ sq: sq('a6'), look: 'water' }], signs: [{ sq: sq('a6'), text: 'Suối Lạc Thai' }], plus: [...(p.ex[3] & 1 ? [] : [[p.king[WHITE], resting(p, 0) ? 'đang nghỉ' : 'nặng bụng']]), ...(p.ex[3] & 2 || !alive(p, 0) ? [] : [[p.who(0), resting(p, 1) ? 'đang nghỉ' : 'nặng bụng']]), ...(p.ex[2] && p.monkey !== NONE ? [[p.monkey, 'có nước']] : [])], line: p.ex[2] ? `Đưa Ngộ Không tới sát ${[p.ex[3] & 1 ? '' : 'Đường Tăng', p.ex[3] & 2 ? '' : 'Bát Giới'].filter(Boolean).join(' và ')}` : 'Đưa Ngộ Không tới suối ở a6 lấy nước' }),
      tell(p, was) { const out = []; if (p.ex[2] > was.ex[2]) out.push({ t: 'fetch', snd: 'water', say: 'Lấy được nước suối rồi, mang về ngay!' }); const d = p.ex[3] & ~was.ex[3]; if (d) out.push({ t: 'cured', snd: 'bell', say: `${d === 3 ? 'Cả hai' : d === 1 ? 'Đường Tăng' : 'Bát Giới'} đã khỏi.` }); return out; },
      score: (p) => (p.ex[2] ? 380 : p.monkey !== NONE && p.attackersOf(sq('a6'), WHITE).includes(p.monkey) ? 90 : 0) + bits(p.ex[3]) * 420 - (p.ex[2] && p.monkey !== NONE && p.ex[3] < 3 ? 25 * near(p.monkey, p.ex[3] & 1 && alive(p, 0) ? p.who(0) : p.king[WHITE]) : 0), ends: { won: ['Khỏi cả hai rồi!', 'Hai thầy trò nhẹ cả người'], lost: ['Không cứu kịp', 'Không còn ai mang nước, hoặc không còn người để chữa'] },
    },
  },
  43: {
    fen: 'r2qk2r/pp3ppp/8/8/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 3, foe: 'Nước Tây Lương', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { d8: 'Nữ vương', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Nữ vương nguyện nhường ngôi để lấy Đường Tăng. Nàng không phải yêu quái, nên không ai được đánh.', quote: 'Bệ hạ, bần tăng chỉ là khách qua đường.', by: 'Đường Tăng',
    rule: ['Kẻ cản đường không được đánh', 'Hậu Đen là nữ vương. Nàng đi 1 ô mỗi nước, không ăn, không chiếu, và không ai được đánh nàng. Mỗi khi Đen đi xong mà nàng đứng sát Đường Tăng thì thêm một phần duyên. Đủ 3 phần thì ông ở lại, bạn thua.'],
    third: { text: 'Không có phần duyên nào', done: (g) => !g.pos.ex[0], lost: (g) => g.pos.ex[0] > 0 },
    own: {
      track: ['d8'], spec: (p, s) => (s === p.who(0) ? NYMPH : null), ban: (p, m) => m.white && Boolean(m.cap) && m.to === p.who(0), wall: (p, s) => s === p.who(0),
      after(p, m) { if (m.side === BLACK && alive(p, 0) && near(p.who(0), p.king[WHITE]) === 1) p.ex[0]++; }, fault: (p) => (p.ex[0] >= 3 ? 'stay' : ''),
      view: (p) => ({ plus: [[p.king[WHITE], `duyên ${p.ex[0]}/3`]], cells: alive(p, 0) ? KINGS.map((d) => p.who(0) + d).filter(on).map((s) => ({ sq: s, look: 'light' })) : [], line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. Duyên đã có ${p.ex[0]} trên 3 phần` }),
      tell: (p, was) => (p.ex[0] > was.ex[0] && p.ex[0] < 3 ? [{ t: 'fate', snd: 'twinkle', warn: true, say: `Nữ vương nắm tay áo thầy. Duyên đã ${p.ex[0]} phần, đủ 3 phần là phải ở lại.` }] : []),
      score: (p, k) => 900 - p.ex[0] * 260 + (alive(p, 0) ? Math.min(3, near(p.who(0), k)) * 25 : 0), ends: { stay: ['Thầy ở lại mất rồi', 'Đường Tăng thành quốc vương nước Tây Lương'] },
    },
  },
  44: {
    fen: 'r3k1n1/pp3ppp/3q4/8/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 3, foe: 'Bọ Cạp tinh', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Bọ Cạp', names: { d6: 'Bọ Cạp', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    power: { act: 'cast', name: 'Gọi gà gáy', word: 'gọi gà gáy', icon: 'cock', off: 'Thôi gọi', tip: 'Bấm vào Bọ Cạp để gà gáy. Nó đứng im 2 nước và mất nọc.', side: WHITE },
    story: 'Bọ Cạp tinh từng đốt cả tay Phật. Nó chỉ sợ tiếng gáy của Mão Nhật Tinh Quan, vốn là một con gà trống.', quote: 'Đau đầu quá! Cái móc gì mà độc thế!', by: 'Ngộ Không',
    rule: ['Nọc và tiếng gà', 'Hậu Đen là Bọ Cạp. Quân Trắng nào đi tới ô sát nó thì tê liệt 3 nước. Hai lần trong ván, bạn gọi gà gáy thay nước đi: nó đứng im 2 nước và mất nọc. Chỉ ăn được Bọ Cạp khi nó đang đứng im.'],
    third: { text: 'Chỉ gọi gà một lần', done: (g) => g.pos.ex[0] === 1, lost: (g) => g.pos.ex[0] < 1 },
    own: {
      track: ['d6'], init(p) { p.ex[0] = 2; }, ban: (p, m) => m.white && Boolean(m.cap) && m.to === p.who(0) && !p.held(m.to), charges: (p) => (alive(p, 0) ? p.ex[0] : 0), powers: (p) => (p.held(p.who(0)) ? [] : [[p.king[WHITE], p.who(0)]]), cast(p) { p.ex[0]--; p.hold(p.who(0), 2); },
      after(p, m) { const b = p.who(0); if (m.side === WHITE && !m.magic && b !== NONE && !p.held(b) && kind(p, m.to) !== KING && near(m.to, b) === 1) p.hold(m.to, 3); }, judge: (p) => (alive(p, 0) ? 0 : 1),
      view(p) { const b = p.who(0); return { cells: b === NONE || p.held(b) ? [] : KINGS.map((d) => b + d).filter(on).map((s) => ({ sq: s, look: 'zone' })), line: b === NONE ? 'Đã bắt được Bọ Cạp' : p.held(b) ? `Bọ Cạp đang đứng im ở ${at(b)}, ăn ngay!` : `Bọ Cạp ở ${at(b)}. Còn ${p.ex[0]} lần gọi gà` }; },
      tell: (p, was, info) => (info.power ? [{ t: 'crow', snd: 'cluck', say: 'Ò ó o! Bọ Cạp mềm nhũn, đứng im 2 nước.' }] : info.color === WHITE && p.held(info.to) ? [{ t: 'sting', snd: 'slice', warn: true, say: `Quân ở ${info.toName} trúng nọc, tê liệt 3 nước.` }] : []),
      score: (p) => (alive(p, 0) ? 0 : 500) + p.ex[0] * 45, ends: { won: ['Bắt được Bọ Cạp!', 'Gà gáy hai tiếng là nó hiện nguyên hình'] },
    },
  },
  45: {
    fen: 'r3kb2/pppppppp/2n2n2/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 3, foe: 'Bọn cướp đường', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Gặp bọn cướp đường, Ngộ Không đánh chết nhiều người. Đường Tăng niệm chú rồi đuổi anh lần nữa.', quote: 'Họ là cướp, nhưng họ là người.', by: 'Đường Tăng',
    rule: ['Giới sát', 'Cả đội chỉ được ăn tối đa 3 quân Đen. Ăn quân thứ tư thì Ngộ Không bị đuổi khỏi bàn ngay và không có phân thân thay. Hãy lách, chặn và dọa thay vì đánh.'],
    third: { text: 'Ăn không quá 1 quân', done: (g) => g.pos.ex[0] <= 1, lost: (g) => g.pos.ex[0] > 1 },
    own: {
      after(p, m) { if (m.side !== WHITE) return; if (m.cap) p.ex[0]++; if (p.ex[0] > 3 && p.monkey !== NONE) p.take(OP.LEAVE, p.monkey); if (p.ex[0] > 3) p.due = 0; },
      view: (p) => ({ line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. ${p.ex[0] > 3 ? 'Ngộ Không đã bị đuổi' : `Đã ăn ${p.ex[0]} trên 3 quân cho phép`}` }),
      tell: (p, was) => (p.ex[0] > was.ex[0] && p.ex[0] === 3 ? [{ t: 'warned', snd: 'chant', warn: true, say: 'Đã ăn đủ 3 quân. Ăn thêm quân nữa là Ngộ Không bị đuổi!' }] : was.ex[0] === 3 && p.ex[0] === 4 ? [{ t: 'exile', snd: 'chant', warn: true, say: 'Thầy niệm chú rồi đuổi Ngộ Không đi mất.' }] : []),
      score: (p) => (p.ex[0] > 3 ? -200 : -p.ex[0] * 45),
    },
  },
};
