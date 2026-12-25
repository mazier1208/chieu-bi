// Chương 8 của 81 nạn, "Lòng người và lòng yêu" (màn 64 đến 72). Cách viết luật tự chứa: xem đầu tệp nan81-tools.js.
import { WHITE, BLACK, PAWN, ROOK, QUEEN, KING, makePiece, moveCaptured, moveFrom } from '../chess/core.js';
import { NONE, OP, X, near } from './nan81-effects.js';
import { KINGS, alive, at, bits, force, kind, men, on, rounds, sq, taken } from './nan81-tools.js';

const TANG = makePiece(WHITE, KING); const HALOS = ['c4', 'e5', 'g4'].map(sq); const SIX = [0, 1, 2, 3, 4, 5];
const beside = (p, s) => KINGS.map((d) => s + d).filter((t) => on(t) && p.board[t]);
const cages = (p) => SIX.filter((i) => alive(p, i)); const missing = (p) => 6 - bits(p.ex[0]) - cages(p).length;
const TRAP = 8; const night = (p) => rounds(p) % 6 > 2;
const HOLES = ['b3', 'b6', 'g6', 'g3'].map(sq);
const shy = (p) => (p.monkey === NONE ? [] : beside(p, p.monkey).filter((s) => p.board[s] >> 3 === BLACK && kind(p, s) !== KING && !p.flagged(s)));
const METERS = ['Núi gạo', 'Núi bột', 'Khóa vàng'];

export const LEVELS = {
  64: {
    fen: 'r1bqk2r/pppp1ppp/8/8/8/8/PPPPPPP1/2NQKBR1 w - - 0 1', ai: 4, foe: 'Đại bàng', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Dụ đại bàng ăn mồi trên một ô hào quang', names: { d8: 'Đại bàng', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Như Lai tự mình tới. Đại bàng thấy miếng thịt tươi trên đầu Phật, sà xuống và bị giữ lại.', quote: 'Theo ta, ngươi khỏi phải đi săn nữa.', by: 'Như Lai',
    rule: ['Kẻ tham buộc phải ăn', 'Hậu Đen d8 là đại bàng. Hễ nó ăn được quân nào thì Đen bắt buộc phải cho nó ăn. Ba ô hào quang là c4, e5, g4. Nó ăn mồi trên một ô đó là bạn thắng. Không ai ăn được đại bàng, còn nó thì không chiếu Đường Tăng.'],
    third: { text: 'Mất không quá 2 quân làm mồi', done: (g) => g.history.filter((m) => m.color === BLACK && m.captured).length < 3, lost: (g) => g.history.filter((m) => m.color === BLACK && m.captured).length > 2 },
    own: {
      track: ['d8'], ban: (p, m) => m.white && m.cap && m.to === p.who(0), sees: (p, f, s) => f !== p.who(0) || p.board[s] !== TANG, only: (p, out, n, end) => (p.side === BLACK ? force(p, out, n, end, (m) => moveCaptured(m) && moveFrom(m) === p.who(0)) : end), after(p, m) { if (m.side === BLACK && m.id === 0 && m.cap && HALOS.includes(m.to)) p.ex[0] = 1; }, judge: (p) => p.ex[0],
      view(p) { const e = p.who(0); return { cells: [...HALOS.map((s) => ({ sq: s, look: 'halo' })), ...(e === NONE ? [] : [{ sq: e, look: 'ring', color: '#ff5a4a' }])], line: p.ex[0] ? 'Đại bàng đã sà xuống và bị giữ lại' : `Đại bàng ở ${at(e)}. Đặt mồi lên c4, e5 hoặc g4, ngay tầm nó` }; },
      score(p) { const e = p.who(0); if (p.ex[0]) return 3000; let v = 0; for (const s of HALOS) if (p.board[s] && p.board[s] >> 3 === WHITE) v += e !== NONE && p.attackersOf(s, BLACK).includes(e) ? 260 : 60; return v; }, ends: { won: ['Giữ được rồi!', 'Đại bàng theo Như Lai về Linh Sơn'] },
    },
  },
  65: {
    fen: '2brk1n1/8/2P3P1/P3P3/1P5P/8/5PP1/2NQKBR1 w - - 0 1', ai: 4, foe: 'Quốc trượng', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Đưa ít nhất 4 trong 6 em nhỏ đi', names: { a5: 'Lồng', b4: 'Lồng', c6: 'Lồng', e5: 'Lồng', g6: 'Lồng', h4: 'Lồng', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'cast', name: 'Gió cuốn lồng', word: 'gọi gió cuốn lồng', icon: 'basket', off: 'Khoan đã', tip: 'Bấm vào một lồng đang kề Ngộ Không. Mọi lồng kề anh đều được đưa đi cùng lúc.', side: WHITE },
    story: 'Trước mỗi nhà treo một lồng ngỗng, trong lồng là một đứa trẻ. Vua cần tim của chúng làm thuốc. Đêm đó gió lớn cuốn hết lồng đi.', quote: 'Thổ địa, mang bọn trẻ đi thật xa. Cho chúng ăn quả, đừng để chúng khóc.', by: 'Ngộ Không',
    rule: ['Giải cứu dưới mắt địch', 'Sáu Tốt ở a5, b4, c6, e5, g6, h4 là sáu lồng, không đi được. Ngộ Không đứng kề lồng nào thì bạn được dùng một nước để đưa mọi lồng đang kề đi. Chọn chỗ đứng cứu được hai em một lần. Mất 3 em là thua. Ván dừng khi không còn lồng nào trên bàn.'],
    third: { text: 'Cứu cả sáu em', done: (g) => bits(g.pos.ex[0]) === 6, lost: (g) => missing(g.pos) > 0 },
    own: {
      track: ['a5', 'b4', 'c6', 'e5', 'g6', 'h4'], ban: (p, m) => m.white && p.idOf(m.from) >= 0, charges: (p) => p.own.powers(p).length, powers: (p) => (p.monkey === NONE ? [] : beside(p, p.monkey).filter((s) => p.idOf(s) >= 0).slice(0, p.lean ? 1 : 8).map((s) => [p.monkey, s])),
      cast(p) { for (const i of cages(p)) if (near(p.monkey, p.who(i)) === 1 && p.take(OP.LEAVE, p.who(i))) p.ex[0] |= 1 << i; }, fault: (p) => (missing(p) > 2 ? 'lost' : ''), judge: (p) => (!cages(p).length && bits(p.ex[0]) > 3 ? 1 : 0),
      view(p) { const k = p.monkey === NONE ? [] : cages(p).filter((i) => near(p.monkey, p.who(i)) === 1); return { cells: cages(p).map((i) => ({ sq: p.who(i), look: 'ring', color: k.includes(i) ? '#6dff9a' : '#ffd257' })), line: `Đã đưa ${bits(p.ex[0])} em đi, mất ${missing(p)} em, còn ${cages(p).length} lồng${k.length ? `. Gọi gió bây giờ cứu được ${k.length} em` : ''}` }; },
      tell(p, was) { const n = bits(p.ex[0]) - bits(was.ex[0]); if (n) return [{ t: 'saved', snd: 'gust', say: `Gió cuốn ${n} lồng đi thật xa!` }]; return SIX.some((i) => was.ex[X.TRACK + i] && !alive(p, i)) ? [{ t: 'child', snd: 'error', warn: true, say: 'Mất một em nhỏ rồi!' }] : []; },
      score(p) { let v = bits(p.ex[0]) * 330 - missing(p) * 200; if (p.monkey !== NONE) for (const i of cages(p)) v -= near(p.monkey, p.who(i)) * 8; return v; }, ends: { won: ['Đưa bọn trẻ đi rồi!', 'Sáng ra, trước cửa mọi nhà không còn cái lồng nào'], lost: ['Không cứu kịp', 'Mất ba em nhỏ'] },
    },
  },
  66: {
    fen: 'r1bqk1n1/ppp2ppp/8/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 4, foe: 'Quốc trượng', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Quốc trượng và Mỹ hậu', names: { c8: 'Quốc trượng', d8: 'Mỹ hậu', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'trade', name: 'Đổi mặt', word: 'đổi mặt với', icon: 'mask', off: 'Thôi đổi', tip: 'Chọn Đường Tăng rồi chọn Ngộ Không để hai người đổi chỗ. Đang bị chiếu cũng đổi được.', side: WHITE },
    story: 'Quốc trượng đòi tim Đường Tăng. Ngộ Không đổi mặt với thầy, vào điện tự mổ bụng cho cả triều xem.', quote: 'Tim đỏ, tim trắng, tim vàng. Bệ hạ cần tim nào?', by: 'Ngộ Không',
    rule: ['Đổi mặt', 'Ba lần trong ván, bạn đổi chỗ Đường Tăng và Ngộ Không thay nước đi, kể cả khi đang bị chiếu. Đen vây Vua xong thì thấy Ngộ Không đứng ngay giữa vòng vây. Quốc trượng là Tượng c8, Mỹ hậu là Hậu d8. Ăn cả hai là thắng.'],
    third: { text: 'Ăn một trong hai ngay sau khi đổi chỗ', done: (g) => g.pos.ex[2] === 1 },
    own: {
      track: ['c8', 'd8'], trade: true, init(p) { p.ex[0] = 3; }, charges: (p) => (p.monkey === NONE ? 0 : p.ex[0]), powers: (p) => (p.monkey === NONE ? [] : [[p.king[WHITE], p.monkey]]), cast(p) { p.ex[0]--; p.ex[1] = p.turnNo; }, after(p, m) { if (m.hit >= 0 && p.ex[1] && p.turnNo - p.ex[1] === 2) p.ex[2] = 1; }, judge: (p) => (alive(p, 0) || alive(p, 1) ? 0 : 1),
      view: (p) => ({ cells: [0, 1].filter((i) => alive(p, i)).map((i) => ({ sq: p.who(i), look: 'ring', color: '#ff5a4a' })), line: `Còn ${['Quốc trượng', 'Mỹ hậu'].filter((_, i) => alive(p, i)).map((x) => `${x} ở ${at(p.who(x === 'Mỹ hậu' ? 1 : 0))}`).join(', ') || 'không còn ai'}. Còn đổi mặt được ${p.ex[0]} lần` }),
      tell(p, was, info) { if (info.power) return [{ t: 'face', snd: 'magic', say: 'Đường Tăng và Ngộ Không đổi mặt cho nhau!' }]; const i = [0, 1].find((x) => was.ex[X.TRACK + x] && !alive(p, x)); return i === undefined ? [] : [{ t: 'caught', snd: 'coin', say: `Bắt được ${['Quốc trượng', 'Mỹ hậu'][i]}!` }]; },
      score: (p) => (Number(!alive(p, 0)) + Number(!alive(p, 1))) * 260 + p.ex[0] * 45, ends: { won: ['Lộ mặt rồi!', 'Con hươu trắng và con cáo hiện nguyên hình'] },
    },
  },
  67: {
    fen: 'r1b1k1n1/pp3ppp/8/8/2R5/8/PPPP1PP1/1NNQKB2 w - - 0 1', ai: 4, foe: 'Rừng tùng đen', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { c4: 'Cô gái', b1: 'Thiên mã', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Một cô gái bị trói vào gốc cây. Ngộ Không biết đó là yêu, nhưng Đường Tăng vẫn đòi cứu.', quote: 'Cứu một mạng người hơn xây bảy tòa tháp.', by: 'Đường Tăng',
    rule: ['Đồng đội sẽ trở mặt', 'Xe Trắng ở c4 là cô gái vừa được cứu, bạn điều khiển được. Sau nước 8, cô biến thành Xe Đen ngay tại chỗ đang đứng. Hãy tận dụng cô, rồi để cô ở nơi vô hại hoặc ở chỗ ăn được ngay.'],
    third: { text: 'Ăn cô ngay nước sau khi cô trở mặt', done: (g) => g.pos.ex[1] === 1, lost: (g) => !g.pos.ex[1] && (!alive(g.pos, 0) || (g.pos.ex[0] > 0 && g.pos.turnNo > g.pos.ex[0] + 1)) },
    own: {
      track: ['c4'], period: 9, called: () => 'Chuột tinh',
      after(p, m) { if (m.hit === 0 && p.ex[0] && p.turnNo === p.ex[0] + 1) p.ex[1] = 1; const s = p.who(0); if (m.side !== BLACK || p.ex[0] || s === NONE || rounds(p) < TRAP) return; if (p.attempt(() => { p.cut(OP.LEAVE, s); p.add(OP.COME, s, makePiece(BLACK, ROOK)); })) p.ex[0] = p.turnNo; },
      view(p) { const s = p.who(0); return { cells: s === NONE ? [] : [{ sq: s, look: 'ring', color: p.ex[0] ? '#ff5a4a' : '#ffd257' }], line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. ${s === NONE ? 'Cô gái không còn trên bàn' : p.ex[0] ? `Chuột tinh đang ở ${at(s)}` : rounds(p) >= TRAP ? 'Cô gái sắp trở mặt' : `Cô gái trở mặt sau ${TRAP - rounds(p)} nước nữa`}` }; },
      tell: (p, was) => (p.ex[0] && !was.ex[0] ? [{ t: 'turned', snd: 'gong', warn: true, say: `Cô gái ở ${at(p.who(0))} trở mặt, thành Xe Đen!` }] : p.ex[1] > was.ex[1] ? [{ t: 'paid', snd: 'coin', say: 'Ăn được chuột tinh ngay khi nó vừa lộ mặt!' }] : []),
      score(p) { const s = p.who(0); if (s === NONE || p.ex[0]) return 0; const t = Math.min(rounds(p), 8); return -30 * t - (t > 5 && !p.attacked(s, WHITE) ? 160 : 0); },
    },
  },
  68: {
    fen: '1r1qk1nr/6pp/8/8/8/8/1PPPPPP1/2NQKBR1 w - - 0 1', ai: 4, foe: 'Chuột tinh', hero: 'Đường Tăng', law: { still: true }, goal: { type: 'survive', moves: 12 }, task: 'Cầm cự 12 nước, còn ít nhất 3 nhà sư', names: { d8: 'Chuột tinh', b2: 'Nhà sư', c2: 'Nhà sư', d2: 'Nhà sư', e2: 'Nhà sư', f2: 'Nhà sư', g2: 'Nhà sư', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Đường Tăng ốm ba ngày ở chùa Trấn Hải. Mỗi đêm lại có nhà sư trẻ mất tích, chỉ còn mũ và giày.', quote: 'Thầy ốm vì năm xưa nghe giảng, thầy giẫm rơi một hạt gạo.', by: 'Ngộ Không',
    rule: ['Ngày và đêm', 'Đường Tăng nằm yên, không đi được. Sáu Tốt là sáu nhà sư. Hậu Đen d8 là chuột tinh. Ba nước ban ngày nó ngủ, không đi và không ăn. Ba nước ban đêm nó mới thức. Ban ngày là lúc dựng bẫy hoặc tới tận nơi bắt nó. Còn dưới 3 nhà sư là thua.'],
    third: { text: 'Không mất nhà sư nào', done: (g) => SIX.every((i) => alive(g.pos, i)), lost: (g) => SIX.some((i) => !alive(g.pos, i)) },
    own: {
      track: ['b2', 'c2', 'd2', 'e2', 'f2', 'g2', 'd8'], ban: (p, m) => !m.white && m.from === p.who(6) && !night(p), sees: (p, f) => f !== p.who(6) || night(p), fault: (p) => (cages(p).length < 3 ? 'few' : ''),
      view: (p) => ({ cells: alive(p, 6) ? [{ sq: p.who(6), look: 'ring', color: night(p) ? '#ff5a4a' : '#7d8cff' }] : [], line: `Còn ${p.movesLeft} nước nữa trời sáng hẳn, còn ${cages(p).length} nhà sư. ${!alive(p, 6) ? 'Chuột tinh đã bị bắt' : night(p) ? `Đang đêm, chuột tinh thức thêm ${6 - (rounds(p) % 6)} nước` : `Đang ngày, chuột tinh ngủ thêm ${3 - (rounds(p) % 6)} nước`}` }),
      tell(p, was, info) { const out = []; if (info.color === BLACK && rounds(p) % 3 === 0 && alive(p, 6) && p.movesLeft) out.push(night(p) ? { t: 'night', snd: 'gong', warn: true, say: 'Trời tối rồi, chuột tinh thức dậy!' } : { t: 'day', snd: 'cluck', say: 'Gà gáy sáng, chuột tinh đi ngủ.' }); if (SIX.some((i) => was.ex[X.TRACK + i] && !alive(p, i))) out.push({ t: 'monk', snd: 'error', warn: true, say: 'Mất một nhà sư, chỉ còn mũ và giày.' }); return out; },
      score: (p) => cages(p).length * 130, ends: { won: ['Trời sáng rồi!', 'Đường Tăng khỏi ốm, cả đoàn đi tiếp'], few: ['Không giữ được', 'Còn chưa tới ba nhà sư'] },
    },
  },
  69: {
    fen: 'r3k1r1/pp1q1ppp/8/8/8/8/PPPPPPP1/1NNQKBR1 w - - 0 1', ai: 4, foe: 'Chuột tinh', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn chuột tinh hai lần', names: { d7: 'Chuột tinh', b1: 'Thiên mã', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Động sâu ba trăm dặm, trăm ngả. Ngộ Không đánh trúng, nhìn lại chỉ thấy một chiếc hài thêu.', quote: 'Lại là chiếc hài! Còn chân thì đi đâu rồi?', by: 'Ngộ Không',
    rule: ['Hố nối hố', 'Bốn hố ở b3, b6, g6, g3. Quân nào dừng ở một hố thì hiện ra ở hố kế tiếp theo chiều b3, b6, g6, g3 rồi về b3, nếu hố đó trống. Hậu Đen d7 là chuột tinh, có 2 mạng: ăn lần đầu chỉ được chiếc hài, nó hiện lại ở một hố trống.'],
    third: { text: 'Đòn cuối bằng quân vừa chui ra từ hố', done: (g) => g.pos.ex[2] === 1 },
    own: {
      track: ['d7'], called: () => 'Chuột tinh', judge: (p) => (p.ex[0] > 1 ? 1 : 0),
      after(p, m) {
        if (m.rest || m.magic) return; if (m.hit === 0) { p.ex[0]++; if (p.ex[0] > 1 && p.flagged(m.to)) p.ex[2] = 1; } p.mark(m.to, false); const i = HOLES.indexOf(m.to); const next = HOLES[(i + 1) % 4]; if (i >= 0 && !p.board[next] && p.hop(m.to, next)) p.mark(next);
        if (p.ex[0] === 1 && !alive(p, 0)) for (const s of [HOLES[2], HOLES[1], HOLES[3], HOLES[0]]) if (!p.board[s] && !p.attacked(s, WHITE) && p.born(s, makePiece(BLACK, QUEEN), { id: 0 })) return;
        if (p.ex[0] === 1 && !alive(p, 0)) for (const s of HOLES) if (!p.board[s] && p.born(s, makePiece(BLACK, QUEEN), { id: 0 })) return;
      },
      view: (p) => ({ cells: HOLES.map((s) => ({ sq: s, look: 'hole' })), plus: alive(p, 0) ? [[p.who(0), `${2 - p.ex[0]} mạng`]] : [], line: p.ex[0] > 1 ? 'Đã bắt được chuột tinh' : `Chuột tinh ${alive(p, 0) ? `ở ${at(p.who(0))}` : 'đang trốn dưới hố'}, còn ${2 - p.ex[0]} mạng` }),
      tell: (p, was, info) => (p.ex[0] === 1 && !was.ex[0] ? [{ t: 'shoe', snd: 'whoosh', say: 'Chỉ còn lại chiếc hài thêu! Chuột tinh chui ra từ một cái hố khác.' }] : HOLES.includes(info.to) && p.log.length > p.sLog[p.ply - 1] ? [{ t: 'hole', snd: 'dig' }] : []),
      score: (p) => p.ex[0] * 950, ends: { won: ['Bắt được rồi!', 'Bài vị nhà Lý Thiên Vương nằm ngay trong động'] },
    },
  },
  70: {
    fen: 'r1b1kbn1/pp4pp/8/8/8/8/PPPPPPP1/2NQKBR1 w - - 0 1', ai: 4, foe: 'Nước Diệt Pháp', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8, đừng để mất 4 quân', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'cast', name: 'Cạo đầu', word: 'cạo đầu', icon: 'razor', off: 'Cất dao', tip: 'Bấm vào một quân Đen đang kề Ngộ Không. Mọi quân Đen kề anh, trừ Vua, đều bị cạo trọc.', side: WHITE },
    story: 'Vua thề giết đủ một vạn nhà sư, còn thiếu đúng bốn. Đêm ấy Ngộ Không cạo trọc đầu cả triều đình.', quote: 'Sáng mai xem ai còn dám giết người trọc đầu.', by: 'Ngộ Không',
    rule: ['Cạo đầu', 'Ba lần trong ván, Ngộ Không cạo đầu mọi quân Đen đang kề, trừ Vua, thay nước đi. Quân đã trọc vẫn đi được nhưng không ăn và không chiếu nữa. Bạn mất quân thứ tư thì lời thề đủ một vạn, và bạn thua.'],
    third: { text: 'Một lần cạo được ít nhất 3 quân', done: (g) => g.pos.ex[2] >= 3 },
    own: {
      init(p) { p.ex[0] = 3; }, ban: (p, m) => !m.white && m.cap && p.flagged(m.from), sees: (p, f, s, by) => by === WHITE || !p.flagged(f), charges: (p) => (shy(p).length ? p.ex[0] : 0), powers: (p) => shy(p).slice(0, p.lean ? 1 : 8).map((s) => [p.monkey, s]),
      cast(p) { const list = shy(p); for (const s of list) p.mark(s); p.ex[0]--; p.ex[2] = Math.max(p.ex[2], list.length); }, after(p, m) { if (m.side === BLACK && m.cap) p.ex[1]++; }, fault: (p) => (p.ex[1] > 3 ? 'vow' : ''),
      view(p) { const bald = men(p, BLACK).filter((s) => p.flagged(s)); return { cells: bald.map((s) => ({ sq: s, look: 'ring', color: '#ffe9b0' })), plus: bald.map((s) => [s, 'trọc']), line: `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa. Đã mất ${p.ex[1]} trên 4 quân, còn cạo được ${p.ex[0]} lần` }; },
      tell: (p, was, info) => (info.power ? [{ t: 'shave', snd: 'slice', say: `Ngộ Không cạo trọc ${bits(p.ex[X.FLAG]) + bits(p.ex[X.FLAG + 1]) - bits(was.ex[X.FLAG]) - bits(was.ex[X.FLAG + 1])} quân Đen!` }] : p.ex[1] === 3 && was.ex[1] === 2 ? [{ t: 'three', snd: 'gong', warn: true, say: 'Đã mất 3 quân. Mất thêm một quân nữa là thua!' }] : []),
      score: (p) => men(p, BLACK).filter((s) => p.flagged(s)).reduce((n, s) => n + [0, 40, 150, 150, 240, 420][kind(p, s)], 0) - [0, 60, 160, 320, 900][Math.min(4, p.ex[1])] + p.ex[0] * 40, ends: { vow: ['Đủ một vạn rồi', 'Bạn đã mất quân thứ tư'] },
    },
  },
  71: {
    fen: '1r1qk2r/ppp2ppp/8/1n1b2n1/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 4, foe: 'Nam Sơn đại vương', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Nam Sơn đại vương', names: { b8: 'Nam Sơn', b5: 'Kẻ giả', d5: 'Kẻ giả', g5: 'Kẻ giả', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Báo tinh cho ba tiểu yêu giả làm mình, dụ ba đồ đệ đi ba ngả, rồi mới ra tay bắt thầy.', quote: 'Mỗi đứa đuổi một con. Thế ai ở lại với thầy?', by: 'Ngộ Không',
    rule: ['Điệu hổ ly sơn', 'Ba quân Đen ở b5, d5, g5 là ba kẻ giả, ăn rất dễ. Đồ đệ nào ăn một kẻ giả thì bị lạc, rời bàn 4 nước rồi mới về hàng 1. Tốt và Đường Tăng ăn thì không sao. Nam Sơn đại vương là Xe b8.'],
    third: { text: 'Không đồ đệ nào bị lạc', done: (g) => !g.pos.ex[0], lost: (g) => g.pos.ex[0] > 0 },
    own: {
      track: ['b5', 'd5', 'g5', 'b8'], judge: (p) => (alive(p, 3) ? 0 : 1), after(p, m) { if (m.side === WHITE && m.hit >= 0 && m.hit < 3 && kind(p, m.to) !== PAWN && kind(p, m.to) !== KING && p.away(m.to, 4)) p.ex[0]++; if (m.side === BLACK) p.comeBack(); },
      view(p) { const out = [0, 1, 2].map((i) => p.ex[X.OUTS + i]).filter(Boolean); return { cells: [...[0, 1, 2].filter((i) => alive(p, i)).map((i) => ({ sq: p.who(i), look: 'ring', color: '#c9a2ff' })), ...(alive(p, 3) ? [{ sq: p.who(3), look: 'ring', color: '#ff5a4a' }] : [])], line: `${alive(p, 3) ? `Nam Sơn ở ${at(p.who(3))}` : 'Đã bắt được Nam Sơn'}${out.length ? `. ${out.length} đồ đệ đang lạc, người sớm nhất về sau ${Math.max(1, Math.min(...out.map((v) => v >> 9)) - rounds(p))} nước` : '. Chưa ai bị lạc'}` }; },
      tell: (p, was) => (p.ex[0] > was.ex[0] ? [{ t: 'lured', snd: 'whoosh', warn: true, say: 'Đó là kẻ giả! Đồ đệ vừa ăn nó bị lạc 4 nước.' }] : []),
      score: (p) => [0, 1, 2].reduce((n, i) => { const v = p.ex[X.OUTS + i]; return n + (v ? [0, 0, 300, 310, 470, 850][v & 7] : 0); }, 0) + (alive(p, 3) ? 0 : 900), ends: { won: ['Bắt được rồi!', 'Nam Sơn đại vương chỉ là một con báo gấm'] },
    },
  },
  72: {
    fen: 'r1b1kbn1/pppppp2/8/8/8/8/2PPPPPP/2NQKBR1 w - - 0 1', ai: 4, foe: 'Quận Phụng Tiên', hero: 'Đường Tăng', law: {}, goal: { type: 'own', moves: 18 }, task: 'Hạ ba thước đo về 0 trong 18 nước', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Quận hầu từng xô đổ bàn cúng. Trên trời có núi gạo cho gà mổ, núi bột cho chó liếm, và khóa vàng cho đèn đốt. Khi nào hết cả ba thì mới có mưa.', quote: 'Đừng đánh ai cả. Lần này phải làm việc thiện.', by: 'Ngộ Không',
    rule: ['Tích thiện', 'Ba thước đo đều bắt đầu ở 5. Núi gạo giảm 1 mỗi nước bạn không ăn quân. Núi bột giảm 1 mỗi khi một Tốt của bạn tiến lên. Khóa vàng giảm 1 mỗi khi Đường Tăng bước đi. Bạn ăn một quân thì cả ba tăng 1. Vừa giữ mạng, vừa nhường nhịn.'],
    third: { text: 'Không ăn quân nào', done: (g) => !taken(g, WHITE), lost: (g) => taken(g, WHITE) },
    own: {
      late: true, init(p) { p.ex[0] = p.ex[1] = p.ex[2] = 5; }, after(p, m) { if (m.side !== WHITE) return; const { ex } = p; const k = kind(p, m.to); if (m.cap) { ex[0]++; ex[1]++; ex[2]++; return; } ex[0] = Math.max(0, ex[0] - 1); if (k === PAWN) ex[1] = Math.max(0, ex[1] - 1); if (k === KING) ex[2] = Math.max(0, ex[2] - 1); },
      judge: (p) => (p.ex[0] + p.ex[1] + p.ex[2] ? 0 : 1), view: (p) => ({ line: METERS.map((x, i) => `${x} ${p.ex[i]}`).join(', ') }), tell: (p, was) => { const i = [0, 1, 2].find((x) => was.ex[x] && !p.ex[x]); return i !== undefined ? [{ t: 'melt', snd: 'twinkle', say: `${METERS[i]} đã hết!` }] : p.ex[0] > was.ex[0] ? [{ t: 'sin', snd: 'error', warn: true, say: 'Bạn vừa ăn quân, cả ba thước đo tăng 1.' }] : []; },
      score: (p) => -p.ex[0] * 40 - (p.ex[1] + p.ex[2]) * 120, ends: { won: ['Mưa rồi!', 'Quận Phụng Tiên hết hạn hán'], late: ['Trời vẫn nắng', 'Chưa hết ba thước đo'] },
    },
  },
};
