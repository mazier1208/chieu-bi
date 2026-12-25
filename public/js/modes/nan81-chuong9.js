// Chương 9 của 81 nạn, "Đến Linh Sơn và trở về" (màn 73 đến 81). Cách viết luật tự chứa: xem đầu tệp nan81-tools.js.
import { WHITE, BLACK, PAWN, KING, POWER, moveCaptured, moveFrom, moveTo } from '../chess/core.js';
import { NONE, OP, near } from './nan81-effects.js';
import { KINGS, SQUARES, STEP, alive, at, bits, force, kind, men, on, rounds, sq, taken, whiteMoves } from './nan81-tools.js';

const THREE = [0, 1, 2]; const ARMS = [['e5', 'Gậy sắt', 'staff'], ['g5', 'Đinh ba', 'knife'], ['c5', 'Bảo trượng', 'staff']]; const OWNERS = ['Ngộ Không', 'Bát Giới', 'Sa Tăng'];
const pawnsLost = (g) => g.history.filter((m) => m.color === BLACK && m.captured === PAWN).length;
const GATE = sq('h6'); const HERO = ['', 'Tốt', 'Long Mã', 'Sa Tăng', 'Bát Giới', 'Ngộ Không'];
// Ngục: mỗi tù nhân 4 bit (loại quân, cộng 8 nếu là Ngộ Không), xếp theo thứ tự bị bắt trong p.ex[0] và p.ex[1].
const cell = (p, i) => (p.ex[i >> 3] >>> ((i & 7) * 4)) & 15; const jail = (p) => { const out = []; for (let i = 0; i < 16 && cell(p, i); i++) out.push(cell(p, i)); return out; };
const lock = (p, list) => { p.ex[0] = p.ex[1] = 0; list.slice(0, 16).forEach((v, i) => { p.ex[i >> 3] |= v << ((i & 7) * 4); }); };
const lit = (p, s) => KINGS.some((d) => { const v = p.board[s + d]; return on(s + d) && v && v >> 3 === WHITE && (v & 7) !== KING; });
const PULL = 3; const pulled = (p) => p.side === WHITE && rounds(p) > 0 && rounds(p) % PULL === 0 && alive(p, 0);
const PROOFS = ['h5', 'b5', 'a3'];
const WITNESS = ['Ngộ Không', 'Sa Tăng', 'Bát Giới']; const open = (p) => PROOFS.filter((_, i) => !(p.ex[0] >> i & 1)).map(sq); const waiting = (p) => THREE.filter((i) => !(p.ex[1] >> i & 1));
// Người thứ i còn bao xa tới lời chứng dễ lấy nhất, tính cho máy.
const reach = (p, i) => { const s = p.who(i); return Math.max(...open(p).map((t) => (p.attackersOf(t, WHITE).includes(s) ? 150 : -near(s, t) * 6))); };
const others = (p) => men(p, WHITE).filter((s) => kind(p, s) !== KING); const owing = (p) => p.ex[1] === 1;
const BOOKS = ['b5', 'd4', 'f5', 'g3', 'c3'].map(sq); const stream = (s) => s >> 4 === 3 || s >> 4 === 4; const drying = (p) => (p.ex[0] ? BOOKS.filter((_, i) => !((p.ex[1] | p.ex[2]) >> i & 1)) : []);

export const LEVELS = {
  73: {
    fen: '1nb1k1n1/ppp2ppp/8/8/8/8/PPPPPPPP/2NQKBR1 w - - 0 1', ai: 2, foe: 'Hoàng Sư tinh', hero: 'Đường Tăng', law: {}, goal: { type: 'own', moves: 26 }, task: 'Lấy lại ba món binh khí trong 26 nước', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Ba vương tử nước Ngọc Hoa xin học võ, mượn binh khí làm mẫu để rèn. Ánh sáng của chúng dụ Hoàng Sư tinh tới trộm.', quote: 'Lần sau cho mượn thì cho mượn cái cuốc thôi.', by: 'Bát Giới',
    rule: ['Ba người tay không', 'Ngộ Không, Bát Giới và Sa Tăng chỉ đi 1 ô như Vua. Gậy sắt của Ngộ Không ở e5, đinh ba của Bát Giới ở g5, bảo trượng của Sa Tăng ở c5. Ai bước vào đúng món của mình thì đi lại như cũ. Bị bắt khi còn tay không thì chạy về hàng 1, phải đi lại từ đầu. Hàng Tốt là lớp che để ba người đi lên.'],
    third: { text: 'Không mất đồ đệ nào và không mất quá 2 Tốt', done: (g) => pawnsLost(g) < 3 && !g.history.some((m) => m.color === BLACK && m.captured > PAWN), lost: (g) => pawnsLost(g) > 2 || g.history.some((m) => m.color === BLACK && m.captured > PAWN) },
    own: {
      track: ['d1', 'g1', 'f1'], late: true, called: (p, s) => OWNERS[p.idOf(s)], spec: (p, s) => { const i = p.idOf(s); return i >= 0 && !(p.ex[0] >> i & 1) ? STEP : null; }, after(p, m) { if (m.side === WHITE && m.id >= 0 && m.to === sq(ARMS[m.id][0])) p.ex[0] |= 1 << m.id; if (m.side === BLACK && m.hit >= 0 && !(p.ex[0] >> m.hit & 1) && p.homeward(m.cap & 7, { monkey: m.hit === 0, id: m.hit })) p.ex[1]++; },
      fault: (p) => (THREE.some((i) => !alive(p, i) && !(p.ex[0] >> i & 1)) ? 'lost' : ''), judge: (p) => (p.ex[0] === 7 ? 1 : 0),
      view: (p) => { const left = ARMS.map((x, i) => [...x, i]).filter((x) => !(p.ex[0] >> x[3] & 1)); return { cells: left.map(([s, , look]) => ({ sq: sq(s), look })), signs: left.map(([s, text]) => ({ sq: sq(s), text })), line: `Đã lấy lại ${bits(p.ex[0])} trên 3 món${left.length ? `. Còn ${left.map(([s, , , i]) => `${OWNERS[i]} tới ${s}`).join(', ')}` : ''}` }; },
      tell(p, was) { if (p.ex[1] > was.ex[1]) return [{ t: 'fled', snd: 'whoosh', warn: true, say: 'Bị bắt khi còn tay không! Người đó chạy thoát về hàng 1.' }]; const d = p.ex[0] & ~was.ex[0]; const i = THREE.find((x) => d >> x & 1); return i === undefined ? [] : [{ t: 'armed', snd: 'steelring', say: `${OWNERS[i]} lấy lại được ${ARMS[i][1].toLowerCase()}, từ giờ đi như cũ!` }]; },
      score: (p) => THREE.reduce((n, i) => n + (p.ex[0] >> i & 1 ? 420 : alive(p, i) ? -near(p.who(i), sq(ARMS[i][0])) * 60 : -300), 0), ends: { won: ['Lấy lại được rồi!', 'Ba món binh khí đã về tay chủ'], lost: ['Mất người rồi', 'Một người bị bắt khi còn tay không'], late: ['Hết hạn nước', 'Hoàng Sư đã mang binh khí đi mất'] },
    },
  },
  74: {
    fen: 'r2rk1n1/pp1b1bpp/8/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Hoàng Sư tinh', hero: 'Đường Tăng', law: {}, goal: { type: 'own', moves: 12 }, task: 'Ăn Hoàng Sư tinh trong 12 nước', names: { d8: 'Hoàng Sư', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'cast', name: 'Ra tay', word: 'hô ra tay', icon: 'mask', off: 'Chờ đã', tip: 'Bấm vào Hoàng Sư để hô ra tay. Mặt nạ rơi hết, rồi bạn được đi liền 3 nước.', side: WHITE },
    story: 'Ba anh em giả làm tiểu yêu và lái lợn, gánh lễ vật vào dự hội rồi cùng ra tay.', quote: 'Lợn đây, dê đây! Tiền còn thiếu, cho vào nhận nhé?', by: 'Ngộ Không',
    rule: ['Đánh úp', 'Lúc đầu cả đội cải trang: Đen không ăn được quân Trắng, Đường Tăng không bị chiếu, và bạn cũng chưa được ăn hay chiếu. Một lần trong ván, bạn hô ra tay thay nước đi rồi đi liền 3 nước, Đen đứng ngẩn ra nhìn. Riêng khi bị chiếu thì Đen vẫn được đỡ. Hô xong là mặt nạ rơi hết. Hoàng Sư là Xe d8.'],
    third: { text: 'Ăn ít nhất 3 quân trong lượt đánh úp', done: (g) => g.pos.ex[2] > 2 },
    own: {
      track: ['d8'], late: true, init(p) { p.ex[0] = 1; }, ban: (p, m) => p.ex[0] === 1 && m.cap > 0, sees: (p) => !p.ex[0], rest: (p) => p.side === BLACK && p.ex[1] > 0 && !p.inCheck(), charges: (p) => (alive(p, 0) ? p.ex[0] : 0), powers: (p) => [[p.king[WHITE], p.who(0)]], cast(p) { p.ex[0] = 0; p.ex[1] = p.ex[3] = 3; },
      after(p, m) { if (m.side === BLACK) { if (p.ex[1]) p.ex[1]--; return; } if (!m.magic && p.ex[3]) { p.ex[3]--; if (m.cap) p.ex[2]++; } }, judge: (p) => (alive(p, 0) ? 0 : 1),
      view: (p) => ({ cells: alive(p, 0) ? [{ sq: p.who(0), look: 'ring', color: '#ff5a4a' }] : [], line: `${alive(p, 0) ? `Hoàng Sư ở ${at(p.who(0))}` : 'Đã bắt được Hoàng Sư'}. ${p.ex[0] ? 'Cả đội đang cải trang' : p.ex[3] ? `Đang đánh úp, còn ${p.ex[3]} nước liền` : 'Mặt nạ đã rơi'}` }),
      tell: (p, was, info) => (info.power ? [{ t: 'ambush', snd: 'horn', say: 'Ra tay! Bạn được đi liền 3 nước.' }] : was.ex[3] === 1 && !p.ex[3] ? [{ t: 'over', snd: 'gong', warn: true, say: 'Hết lượt đánh úp, Đen đã tỉnh ra.' }] : []), score: (p) => (p.ex[0] ? 200 : 0) + p.ex[3] * 60 + (alive(p, 0) ? 0 : 900), ends: { won: ['Bắt được rồi!', 'Hội mừng đinh ba tan tành'], late: ['Hết hạn nước', 'Hoàng Sư đã chạy về với ông nội'] },
    },
  },
  75: {
    fen: 'rnbqk1nr/ppp2ppp/8/8/8/8/PPPPPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Cửu Linh Nguyên Thánh', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ngộ Không đứng ở h6 qua một nước của Đen', names: { d8: 'Cửu Linh', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Cửu Linh Nguyên Thánh là sư tử chín đầu, mỗi miệng ngoạm một người. Chỉ chủ của nó là Thái Ất Thiên Tôn gọi được nó về.', quote: 'Chín cái miệng, mà nó ngoạm nhẹ như mèo tha con.', by: 'Sa Tăng',
    rule: ['Bị ngoạm chứ chưa chết', 'Quân Trắng bị ăn thì vào ngục, chưa mất hẳn. Mỗi khi bạn ăn một quân Đen không phải Tốt, một quân trong ngục được thả về, quân bị bắt trước ra trước. Ngộ Không đứng ở h6 mà Đen không ăn được anh thì Thái Ất tới, bạn thắng. Tốt g7 đang canh đúng ô ấy.'],
    third: { text: 'Ngục trống khi thắng', done: (g) => !g.pos.ex[0] },
    own: {
      called: (p, s, v) => HERO[v & 7],
      after(p, m) { const list = jail(p); if (m.side === BLACK) { if (m.cap) lock(p, [...list, (m.cap & 7) | (m.memo === 1 ? 8 : 0)]); if (p.monkey === GATE) p.ex[2] = 1; return; } if (m.cap && (m.cap & 7) !== PAWN && list.length && p.homeward(list[0] & 7, { monkey: list[0] > 8 })) { lock(p, list.slice(1)); p.ex[3]++; } },
      before: (p, m) => (moveCaptured(m) && moveTo(m) === p.monkey ? 1 : 0), judge: (p) => p.ex[2],
      view: (p) => { const list = jail(p); return { cells: [{ sq: GATE, look: 'halo' }], signs: [{ sq: GATE, text: 'Gọi Thái Ất' }], line: `${p.monkey === NONE ? 'Ngộ Không đang ở trong ngục' : `Ngộ Không cách h6 ${near(p.monkey, GATE)} bước`}. Trong ngục: ${list.map((v) => HERO[v & 7]).join(', ') || 'không có ai'}` }; },
      tell: (p, was, info) => (p.ex[3] > was.ex[3] ? [{ t: 'freed', snd: 'lock', say: 'Ngục mở, một người được thả về hàng dưới!' }] : info.color === BLACK && info.captured ? [{ t: 'jailed', snd: 'lock', warn: true, say: `Cửu Linh ngoạm mất ${HERO[info.captured]}, đang giữ trong ngục.` }] : []),
      score: (p) => (p.ex[2] ? 3000 : 0) + (p.monkey === NONE ? 0 : p.monkey === GATE && !p.attacked(GATE, BLACK) ? 500 : -near(p.monkey, GATE) * 6) + jail(p).reduce((n, v) => n + [0, 20, 90, 90, 150, 260][v & 7], 0), ends: { won: ['Thái Ất tới rồi!', 'Sư tử chín đầu theo chủ về trời'] },
    },
  },
  76: {
    fen: 'r1q1k2r/1p3np1/8/3K4/8/8/2P2P2/2NQ1BR1 w - - 0 1', ai: 2, foe: 'Ba Phật giả', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 0 }, task: 'Đưa Đường Tăng về hàng 1', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Đêm rằm ở phủ Kim Bình, ba Phật giả hiện xuống lấy dầu đèn. Đường Tăng quỳ lạy và bị cuốn vào động tối.', quote: 'Đèn tắt cả rồi. Các con ở đâu, lên tiếng cho thầy theo.', by: 'Đường Tăng',
    rule: ['Chỉ bước vào chỗ sáng', 'Động tối đen. Mỗi quân Trắng khác là một ngọn đèn soi các ô kề nó. Đường Tăng chỉ bước được vào ô đang sáng, trừ khi bị chiếu. Các đồ đệ phải chuyền đèn, dựng lối về cho thầy.'],
    third: { text: 'Xong trong 10 nước', done: (g) => whiteMoves(g) <= 10, lost: (g) => !g.ended && whiteMoves(g) >= 10 },
    own: {
      ban: (p, m) => m.white && m.type === KING && !lit(p, m.to) && !p.inCheck(), wall: (p, s) => !lit(p, s), view: (p) => ({ cells: SQUARES.map((s) => ({ sq: s, look: lit(p, s) ? 'light' : 'dark' })), line: `Đường Tăng còn ${p.king[WHITE] >> 4} hàng nữa. Quanh ông có ${KINGS.map((d) => p.king[WHITE] + d).filter((s) => on(s) && !(p.board[s] && p.board[s] >> 3 === WHITE) && lit(p, s)).length} ô sáng` }),
      score: (p, k) => KINGS.filter((d) => d < 0 && on(k + d) && lit(p, k + d) && !p.attacked(k + d, BLACK)).length * 30,
    },
  },
  77: {
    fen: 'r2qk3/pp3ppp/8/nnn5/8/8/2PPPPP1/1NNQKBR1 w - - 0 1', ai: 2, foe: 'Ba con tê giác', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Bắt ít nhất 2 trong 3 con tê giác', names: { a5: 'Tịch Hàn', b5: 'Tịch Thử', c5: 'Tịch Trần', b1: 'Tỉnh Mộc Ngạn', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Tịch Hàn, Tịch Thử, Tịch Trần chạy ra Tây Hải. Bốn vị sao mộc xuống chặn đường.', quote: 'Chặn mặt biển lại! Đừng để chúng lặn!', by: 'Tỉnh Mộc Ngạn',
    rule: ['Đi săn', 'Lần này Đen chạy, bạn đuổi. Ba Mã Đen ở a5, b5, c5 tìm đường tới cột h, tới nơi là lặn xuống biển mất. Lượt nào Đen cũng phải cho một con tê giác chạy, trừ khi bị chiếu. Hai con thoát là thua. Ván dừng khi không còn con nào trên bàn. Hãy canh trước chỗ chúng sẽ nhảy tới.'],
    third: { text: 'Bắt cả ba con', done: (g) => g.pos.ex[0] === 3, lost: (g) => g.pos.ex[1] > 0 },
    own: {
      track: ['a5', 'b5', 'c5'], only: (p, out, n, end, caps) => (p.side === BLACK && !caps && !p.inCheck() ? force(p, out, n, end, (m) => p.idOf(moveFrom(m)) >= 0) : end), after(p, m) { if (m.hit >= 0) p.ex[0]++; if (m.side === BLACK && m.id >= 0 && (m.to & 7) === 7 && p.take(OP.LEAVE, m.to)) p.ex[1]++; }, fault: (p) => (p.ex[1] > 1 ? 'fled' : ''), judge: (p) => (p.ex[0] > 1 && !THREE.some((i) => alive(p, i)) ? 1 : 0),
      view: (p) => ({ cells: [...SQUARES.filter((s) => (s & 7) === 7).map((s) => ({ sq: s, look: 'water' })), ...THREE.filter((i) => alive(p, i)).map((i) => ({ sq: p.who(i), look: 'ring', color: '#ff5a4a' }))], line: `Bắt được ${p.ex[0]}, thoát ${p.ex[1]}, còn ${THREE.filter((i) => alive(p, i)).length} con trên bàn` }),
      tell: (p, was) => (p.ex[1] > was.ex[1] ? [{ t: 'dive', snd: 'water', warn: true, say: 'Một con tê giác lặn xuống biển mất rồi!' }] : p.ex[0] > was.ex[0] ? [{ t: 'caught', snd: 'coin', say: 'Bắt được một con tê giác!' }] : []),
      score: (p) => p.ex[0] * 500 - p.ex[1] * 700 - THREE.filter((i) => alive(p, i)).reduce((n, i) => n + (p.who(i) & 7) * 40, 0), ends: { won: ['Bắt được rồi!', 'Sừng tê được đem về phủ Kim Bình'], fled: ['Chúng lặn mất rồi', 'Hai con tê giác đã thoát ra biển'] },
    },
  },
  78: {
    fen: '3qk2r/pp3ppp/8/8/8/8/PPPPPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Thỏ Ngọc', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Thỏ Ngọc', names: { d8: 'Thỏ Ngọc', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Công chúa giả đứng trên lầu, ném tú cầu trúng ngay Đường Tăng. Nàng là Thỏ Ngọc ở cung trăng xuống báo thù cũ.', quote: 'Tú cầu trúng ai thì người đó là phò mã, dù là hòa thượng.', by: 'Công chúa giả',
    rule: ['Tú cầu kéo chân', 'Hậu Đen d8 là Thỏ Ngọc. Cứ 3 nước, nàng ném cầu. Nước kế tiếp Đường Tăng bắt buộc bước 1 ô lại gần nàng, nếu có ô an toàn. Vị trí của nàng quyết định thầy bị kéo đi đâu, nên hãy chặn sẵn hoặc lợi dụng cú kéo.'],
    third: { text: 'Đường Tăng bị kéo không quá 2 lần', done: (g) => g.pos.ex[0] < 3, lost: (g) => g.pos.ex[0] > 2 },
    own: {
      track: ['d8'], period: PULL, only(p, out, n, end, caps) { if (caps || !pulled(p)) return end; const k = p.king[WHITE]; const q = p.who(0); return force(p, out, n, end, (m) => moveFrom(m) === k && !(m & POWER) && near(moveTo(m), q) < near(k, q)); },
      before(p, m) { if (!pulled(p)) return 0; const q = p.who(0); return moveFrom(m) === p.king[WHITE] && near(moveTo(m), q) < near(moveFrom(m), q) ? 1 : 0; }, after(p, m) { if (m.memo === 1) p.ex[0]++; }, judge: (p) => (alive(p, 0) ? 0 : 1),
      view(p) { const n = PULL - (rounds(p) % PULL); return { cells: alive(p, 0) ? [{ sq: p.who(0), look: 'ring', color: pulled(p) ? '#ff5a4a' : '#ff9ad5' }] : [], line: !alive(p, 0) ? 'Đã bắt được Thỏ Ngọc' : pulled(p) ? `Tú cầu đang kéo! Đường Tăng phải bước lại gần ${at(p.who(0))} nếu có ô an toàn` : `Thỏ Ngọc ở ${at(p.who(0))}. Còn ${n} nước nữa nàng ném cầu. Đã bị kéo ${p.ex[0]} lần` }; },
      tell: (p, was, info) => (info.color === BLACK && pulled(p) ? [{ t: 'ball', snd: 'shimmer', warn: true, say: 'Tú cầu trúng Đường Tăng! Nước này ông phải bước lại gần Thỏ Ngọc nếu có ô an toàn.' }] : []), score: (p) => (alive(p, 0) ? 0 : 900) - p.ex[0] * 10, ends: { won: ['Bắt được rồi!', 'Hằng Nga xuống đón Thỏ Ngọc về trăng'] },
    },
  },
  79: {
    fen: 'r3k1nr/pp3ppp/8/8/8/8/3PPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Phủ Đồng Đài', hero: 'Đường Tăng', law: { still: true }, goal: { type: 'own', moves: 14 }, task: 'Lấy đủ ba lời chứng trong 14 nước', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Khấu viên ngoại đãi sư rất hậu rồi bị cướp giết. Người vợ giận dỗi vu cho bốn thầy trò. Cả đoàn vào ngục.', quote: 'Đừng đánh. Đánh ở đây là nhận tội.', by: 'Đường Tăng',
    rule: ['Kêu oan, không được động thủ', 'Đường Tăng bị khóa trong ngục, không đi được và cũng không ai chiếu được. Đánh người là nhận tội, nên bạn không được ăn quân nào. Đổi lại, quân nào của bạn đang được một quân khác bảo vệ thì Đen không dám bắt, và Đen không được đứng lên ô có lời chứng. Ba lời chứng nằm ở h5, b5 và a3. Ngộ Không, Sa Tăng và Bát Giới mỗi người phải tới lấy một lời, ai lấy lời nào cũng được. Mất người nào khi chưa lấy được lời chứng của người đó là thua.'],
    third: { text: 'Không mất quân nào', done: (g) => !taken(g, BLACK), lost: (g) => taken(g, BLACK) },
    own: {
      track: ['d1', 'f1', 'g1'], late: true, ban: (p, m) => (m.cap > 0 && (m.white || p.attacked(m.to, WHITE))) || (!m.white && open(p).includes(m.to)), sees: (p, f, s, by) => by === WHITE || (p.board[s] & 7) !== KING,
      after(p, m) { const i = open(p).includes(m.to) ? PROOFS.indexOf(at(m.to)) : -1; if (m.side === WHITE && i >= 0 && m.id >= 0 && !(p.ex[1] >> m.id & 1)) { p.ex[0] |= 1 << i; p.ex[1] |= 1 << m.id; } }, fault: (p) => (waiting(p).some((i) => !alive(p, i)) ? 'lost' : ''), judge: (p) => (p.ex[0] === 7 ? 1 : 0),
      view: (p) => ({ cells: open(p).map((s) => ({ sq: s, look: 'scroll' })), signs: open(p).map((s) => ({ sq: s, text: 'Lời chứng' })), plus: THREE.filter((i) => alive(p, i) && p.ex[1] >> i & 1).map((i) => [p.who(i), 'đã khai']), line: `Đã có ${bits(p.ex[0])} trên 3 lời chứng${p.ex[0] < 7 ? `. Còn ${waiting(p).map((i) => WITNESS[i]).join(', ')} chưa khai, lời chứng ở ${open(p).map(at).join(', ')}` : ''}` }),
      tell(p, was) { const i = THREE.find((x) => (p.ex[1] & ~was.ex[1]) >> x & 1); return i === undefined ? [] : [{ t: 'proof', snd: 'bell', say: `${WITNESS[i]} lấy được một lời chứng!` }]; },
      score: (p) => bits(p.ex[0]) * 420 + (p.ex[0] === 7 ? 0 : waiting(p).reduce((n, i) => n + (alive(p, i) ? reach(p, i) : -300), 0)), ends: { won: ['Được minh oan!', 'Khấu viên ngoại sống lại, cả đoàn được thả'], lost: ['Mất nhân chứng', 'Một người bị bắt trước khi lấy được lời chứng'], late: ['Hết hạn nước', 'Quan phủ đã kết án'] },
    },
  },
  80: {
    fen: 'r1b1kb2/pp3ppp/2n5/8/8/8/PPPPPPP1/1NNQKBR1 w - - 0 1', ai: 2, foe: 'Bến Lăng Vân', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { b1: 'Hành lý', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'cast', name: 'Buông bỏ', word: 'buông quân', icon: 'hand', off: 'Khoan đã', tip: 'Bấm vào một quân Trắng để cho nó rời bàn.', must: 'Đường Tăng lên một hàng mới: chọn một quân để buông.', side: WHITE },
    story: 'Phật Tiếp Dẫn chèo chiếc thuyền không đáy. Đường Tăng bước lên, nhìn xuống nước và thấy xác mình trôi qua.', quote: 'Đó là thầy đấy. Mừng cho thầy!', by: 'Ngộ Không',
    rule: ['Buông bỏ', 'Mỗi lần Đường Tăng lên một hàng chưa từng tới, Đen đứng yên một lượt và bạn phải chọn một quân Trắng khác rời khỏi bàn. Từ hàng 2 tới hàng 7 là sáu lần, nên tới nơi thì gần như chỉ còn một mình. Màn này không tính quân đã buông vào sao 2.'],
    third: { text: 'Ngộ Không ở lại tới cuối cùng', done: (g) => g.pos.monkey !== NONE, lost: (g) => g.pos.monkey === NONE },
    own: {
      rest: (p) => p.side === BLACK && p.ex[1] === 1 && !p.inCheck(), only: (p, out, n, end, caps) => (!caps && p.side === WHITE && owing(p) ? force(p, out, n, end, (m) => (m & POWER) !== 0) : end), charges: (p) => (p.side === WHITE && owing(p) ? 1 : 0), powers: (p) => others(p).map((s) => [p.king[WHITE], s]),
      cast(p, m) { if (!p.take(OP.LEAVE, m.to)) return false; p.ex[1] = 0; p.ex[2]++; return true; }, after(p, m) { const r = p.king[WHITE] >> 4; if (m.side === WHITE && !m.magic && r > p.ex[0]) { p.ex[0] = r; if (r < 7 && others(p).length) p.ex[1] = 1; } },
      view: (p) => ({ cells: owing(p) && p.side === WHITE ? others(p).map((s) => ({ sq: s, look: 'ring', color: '#ffd257' })) : [], line: owing(p) ? 'Đường Tăng lên hàng mới. Hãy chọn một quân để buông' : `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. Đã buông ${p.ex[2]} quân, còn ${others(p).length} quân bên cạnh` }),
      tell: (p, was, info) => (info.power ? [{ t: 'let', snd: 'holy', say: `${was.monkey === info.to ? 'Ngộ Không cúi chào thầy rồi rời bàn' : `Quân ở ${info.toName} rời bàn`}. Thuyền nhẹ đi một chút.` }] : p.ex[1] && !was.ex[1] ? [{ t: 'rank', snd: 'chant', say: 'Lên một hàng mới. Lượt sau bạn phải buông một quân.' }] : []), score: (p) => p.ex[2] * 260,
    },
  },
  81: {
    fen: '1NNQKBR1/8/8/8/8/8/8/r1b1k2r w - - 0 1', ai: 2, foe: 'Nạn cuối cùng', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Nhặt ít nhất 4 quyển kinh rồi về hàng 1', names: { b8: 'Thiên mã', c8: 'Long Mã', f8: 'Sa Tăng', g8: 'Bát Giới' },
    story: 'Tính ra mới có tám mươi nạn, còn thiếu một. Rùa già hỏi Đường Tăng đã hỏi giúp Phật về tuổi thọ của nó chưa. Ông đã quên. Rùa lặn xuống, kinh ướt hết.', quote: 'Mười mấy năm trước, thầy đã hứa với ta một câu.', by: 'Rùa già',
    rule: ['Đường về và lời hứa', 'Đi từ hàng 8 xuống hàng 1. Hàng 4 và 5 là sông, lúc đầu chỉ Đường Tăng xuống được vì có rùa chở. Lần đầu ông chạm hàng 5, rùa lặn, ông dạt lại hàng 6 và năm quyển kinh văng ra b5, d4, f5, g3, c3. Đen mải tránh nước nên đứng yên một lượt. Từ đó ai cũng lội được qua sông. Quân Trắng nào vào ô có kinh thì nhặt được, quân Đen vào thì kinh mất. Mất hai quyển là thua.'],
    third: { text: 'Nhặt đủ 5 quyển', done: (g) => bits(g.pos.ex[1]) === 5, lost: (g) => g.pos.ex[2] > 0 },
    own: {
      rest: (p) => p.side === BLACK && p.ex[3] === 1 && !p.inCheck(), ban: (p, m) => !p.ex[0] && stream(m.to) && !(m.white && m.type === KING && m.to >> 4 === 4), wall: (p, s) => !p.ex[0] && s >> 4 === 3,
      after(p, m) {
        if (!p.ex[0]) { if (m.side !== WHITE || p.king[WHITE] >> 4 !== 4) return; p.ex[0] = p.ex[3] = 1; const k = p.king[WHITE]; const back = SQUARES.filter((s) => s >> 4 === 5 && !p.board[s]).sort((a, b) => near(a, k) - near(b, k) || (a & 7) - (b & 7)); back.some((s) => p.hop(k, s)); for (const s of BOOKS) if (p.board[s]) p.ex[p.board[s] >> 3 === WHITE ? 1 : 2] |= 1 << BOOKS.indexOf(s); return; }
        if (m.side === BLACK) p.ex[3] = 0; const i = BOOKS.indexOf(m.to); if (i >= 0 && !((p.ex[1] | p.ex[2]) >> i & 1)) p.ex[m.side === WHITE ? 1 : 2] |= 1 << i;
      },
      fault: (p) => (bits(p.ex[2]) > 1 ? 'lost' : ''), judge: (p) => (bits(p.ex[1]) > 3 && p.king[WHITE] >> 4 === 0 && p.side === BLACK ? 1 : 0),
      view: (p) => ({ cells: [...SQUARES.filter(stream).map((s) => ({ sq: s, look: 'water' })), ...drying(p).map((s) => ({ sq: s, look: 'scroll' }))], line: !p.ex[0] ? `Rùa đang chờ ở hàng 5, Đường Tăng cách ${(p.king[WHITE] >> 4) - 4} hàng` : `Đã nhặt ${bits(p.ex[1])} quyển, mất ${bits(p.ex[2])}, còn ${drying(p).length} quyển trên bàn. Đường Tăng còn ${p.king[WHITE] >> 4} hàng nữa` }),
      tell: (p, was) => (p.ex[0] > was.ex[0] ? [{ t: 'turtle', snd: 'water', warn: true, say: 'Rùa già lặn xuống! Đường Tăng dạt lại hàng 6, năm quyển kinh văng khắp nơi.' }] : p.ex[1] !== was.ex[1] ? [{ t: 'book', snd: 'coin', say: `Nhặt được ${bits(p.ex[1])} quyển kinh rồi!` }] : p.ex[2] !== was.ex[2] ? [{ t: 'wet', snd: 'error', warn: true, say: 'Đen làm mất một quyển kinh!' }] : []),
      score: (p, k) => (p.ex[0] ? 300 : 0) - (k >> 4) * (p.ex[0] && bits(p.ex[1]) < 4 ? 4 : 45) + bits(p.ex[1]) * 260 - bits(p.ex[2]) * 240, ends: { won: ['Đủ tám mươi mốt nạn!', 'Có một quyển rách mép, vì trời đất vốn không trọn vẹn'], lost: ['Kinh trôi mất rồi', 'Hai quyển kinh đã mất'] },
    },
  },
};
