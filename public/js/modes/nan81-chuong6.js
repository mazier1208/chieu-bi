// Chương 6 của 81 nạn, "Thật giả khó phân" (màn 46 đến 54). Cách viết luật tự chứa: xem đầu tệp nan81-tools.js.
import { WHITE, BLACK, KNIGHT, ROOK, KING, makePiece, moveFrom, movePiece } from '../chess/core.js';
import { NONE, OP, near } from './nan81-effects.js';
import { CROSS, DIAGONAL, KINGS, KNIGHTS, SQUARES, alive, at, bits, events, fell, has, kind, men, nth, on, put, rounds, side, sq, told, whiteMoves } from './nan81-tools.js';

const TYPES = ['', 'Tốt', 'Mã', 'Tượng', 'Xe', 'Hậu', 'Vua'];
const HEAT = SQUARES.filter((s) => s >> 4 === 3 || s >> 4 === 4); const isHot = (s, n) => HEAT.includes(s) && (s & 1) === ((n - 1) & 1); // nước lẻ cháy cột a, c, e, g
const beat = (p) => rounds(p) + 1; const CORNERS = [0x00, 0x07, 0x70, 0x77]; const FAN = 4;
const far = (p) => CORNERS.filter((s) => !p.board[s]).sort((a, b) => Math.hypot((b & 7) - (p.monkey & 7), (b >> 4) - (p.monkey >> 4)) - Math.hypot((a & 7) - (p.monkey & 7), (a >> 4) - (p.monkey >> 4)) || a - b);
const FORMS = [['Mã', { hop: [...KINGS, ...KNIGHTS] }], ['Tượng', { hop: CROSS, ride: DIAGONAL }], ['Xe', { hop: DIAGONAL, ride: CROSS }]]; const formOf = (p) => Math.floor(rounds(p) / 3) % 3;
const DUST = ['d3', 'f4', 'c5', 'e6'].map(sq);
const BAG = 4; const CENTRES = SQUARES.filter((s) => (s & 7) % 7 && (s >> 4) % 7);
const inBag = (p, c) => men(p, WHITE).filter((s) => near(s, c) <= 1 && kind(p, s) !== KING);
const thickest = (p) => CENTRES.reduce((best, c) => { const n = inBag(p, c).length; return n > best[1] ? [c, n] : best; }, [CENTRES[0], -1])[0];

export const LEVELS = {
  46: {
    fen: 'r2qkb2/2pppp2/8/8/8/8/2PPPP2/2BQK2R w - - 0 1', ai: 3, foe: 'Lục Nhĩ', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Lục Nhĩ', names: { d8: 'Lục Nhĩ', c1: 'Sa Tăng', h1: 'Bát Giới' },
    story: 'Hai Ngộ Không đánh nhau từ trần gian lên trời, xuống âm phủ. Không ai phân biệt được, trừ Phật Tổ.', quote: 'Ta mới là Tôn Ngộ Không!', by: 'cả hai cùng nói',
    rule: ['Bóng trong gương', 'Hậu Đen là Lục Nhĩ. Mỗi khi Ngộ Không đi, Lục Nhĩ lập tức đi nước đối xứng qua giữa bàn: Ngộ Không đi d1 đến a4 thì nó đi d8 đến a5. Đường bị chặn hoặc ô tới có quân thì nó đứng yên. Ngoài ra nó không tự đi, không đánh ai. Hãy dẫn nó vào chỗ quân khác đang chờ.'],
    third: { text: 'Lục Nhĩ bị quân khác Ngộ Không ăn', done: (g) => told(g, 'ape', (e) => !e.self) },
    own: {
      track: ['d8'], ban: (p, m) => !m.white && m.from === p.who(0), sees: (p, f) => f !== p.who(0), judge: (p) => (alive(p, 0) ? 0 : 1),
      after(p, m) {
        const q = p.who(0); if (m.side !== WHITE || q === NONE || m.to !== p.monkey || m.rest) return; const df = (m.to & 7) - (m.from & 7); const dr = (m.to >> 4) - (m.from >> 4); const f = (q & 7) + df; const r = (q >> 4) - dr; if (f < 0 || f > 7 || r < 0 || r > 7) return;
        const t = (r << 4) | f; const n = Math.max(Math.abs(df), Math.abs(dr)); const d = (t - q) / n; for (let i = 1; i <= n; i++) if (p.board[q + d * i]) return; p.hop(q, t);
      },
      view: (p) => ({ cells: alive(p, 0) ? [{ sq: p.who(0), look: 'ring', color: '#c79bff' }] : [], line: alive(p, 0) ? `Lục Nhĩ đang ở ${at(p.who(0))}, bắt chước từng nước của Ngộ Không` : 'Đã bắt được Lục Nhĩ' }), tell: (p, was, info) => (alive(p, 0) || !was.ex[18] ? [] : [{ t: 'ape', self: info.to === p.monkey, snd: 'gong' }]),
      score: (p) => (alive(p, 0) ? (p.attacked(p.who(0), WHITE) ? 40 : 0) + 900 : 900), ends: { won: ['Lộ mặt rồi!', 'Phật Tổ úp bát vàng lên Lục Nhĩ'] },
    },
  },
  47: {
    fen: 'r1bqk2r/pp3ppp/8/8/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 3, foe: 'Hỏa Diệm Sơn', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Tám trăm dặm lửa, bốn mùa đều nóng. Lửa này do chính Ngộ Không đạp đổ lò Lão Quân năm xưa.', quote: 'Hóa ra món nợ này là của con.', by: 'Ngộ Không',
    rule: ['Lửa theo nhịp', 'Hàng 4 và 5 là núi lửa. Ở nước lẻ, các cột a, c, e, g cháy; ở nước chẵn, các cột b, d, f, h cháy. Cột đang tắt thì vào được, nhưng nước kế tiếp nó cháy lại nên phải rời đi ngay, không thì bị thiêu. Đường Tăng băng qua bằng những bước chéo hoặc sang ngang đúng nhịp. Vua Đen không vào vùng lửa.'],
    third: { text: 'Không quân Trắng nào bị cháy', done: (g) => !fell(g, 'burn', WHITE), lost: (g) => fell(g, 'burn', WHITE) > 0 },
    own: {
      period: 1, ban: (p, m) => HEAT.includes(m.to) && (isHot(m.to, beat(p)) || (!m.white && m.type === KING)),
      after(p, m) { const n = ((p.turnNo - 1) >> 1) + 1; for (const s of men(p, m.side)) if (isHot(s, n)) { if (kind(p, s) !== KING) p.take(OP.BURN, s); else if (m.side === WHITE) p.ex[0] = 1; } }, fault: (p) => (p.ex[0] ? 'burnt' : ''),
      view(p) { const n = beat(p); const mine = men(p, WHITE).filter((s) => isHot(s, n)); return { cells: HEAT.map((s) => ({ sq: s, look: isHot(s, n) ? 'fire' : 'ember' })), plus: mine.map((s) => [s, 'chạy ngay!']), line: mine.length ? `Nước này phải rời lửa: ${mine.map(at).join(', ')}` : `Nước này cháy cột ${n & 1 ? 'a, c, e, g' : 'b, d, f, h'}. Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa` }; },
      ends: { burnt: ['Lửa bén tới nơi', 'Đường Tăng không kịp rời núi lửa'] },
    },
  },
  48: {
    fen: 'r1bqkbnr/ppp3pp/8/8/8/8/2PPPPP1/3QKBR1 w - - 0 1', ai: 3, foe: 'Thiết Phiến', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Lấy được quạt Ba Tiêu thật', names: { c8: 'Thiết Phiến', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Thiết Phiến Công chúa giận vì chuyện Hồng Hài Nhi nên quạt Ngộ Không bay xa năm vạn dặm. Lần đầu mượn được lại là quạt giả.', quote: 'Tẩu tẩu, cho mượn quạt một chút thôi mà!', by: 'Ngộ Không',
    rule: ['Mượn quạt hai lần', 'Tượng Đen c8 là Thiết Phiến. Cứ 4 nước, bà quạt Ngộ Không bay tới góc bàn trống xa nhất. Viên Định Phong đan giúp anh đứng vững ở lần quạt đầu tiên. Lần đầu Ngộ Không tới đứng sát bà thì được quạt giả, hàng 4 bốc lửa 2 nước và thiêu quân Trắng ở đó. Đi ra rồi tới sát lần nữa mới được quạt thật. Ăn bà ta cũng lấy được quạt.'],
    third: { text: 'Không ăn Thiết Phiến, không mất quân vì quạt giả', done: (g) => alive(g.pos, 0) && !events(g, 'burn'), lost: (g) => !alive(g.pos, 0) || events(g, 'burn') > 0 },
    own: {
      track: ['c8'], period: 4, init(p) { p.ex[0] = 1; }, ban: (p, m) => p.ex[2] > p.turnNo && m.to >> 4 === 3, wall: (p, s) => p.ex[2] > p.turnNo && s >> 4 === 3,
      after(p, m) {
        const b = p.who(0); if (m.side === WHITE) { if (b !== NONE && m.to === p.monkey && !m.rest && near(m.to, b) === 1 && near(m.from, b) > 1) { p.ex[1]++; if (p.ex[1] === 1) p.ex[2] = p.turnNo + 4; } if (p.ex[2] > p.turnNo) for (const s of men(p, WHITE)) if (s >> 4 === 3 && kind(p, s) !== KING) p.take(OP.BURN, s); return; }
        if (rounds(p) % FAN || b === NONE || p.monkey === NONE) return; if (p.ex[0]) { p.ex[0] = 0; return; } for (const s of far(p)) if (p.hop(p.monkey, s)) return;
      },
      judge: (p) => (p.ex[1] >= 2 || !alive(p, 0) ? 1 : 0),
      view(p) { const n = FAN - (rounds(p) % FAN); const b = p.who(0); return { cells: [...(p.ex[2] > p.turnNo ? SQUARES.filter((s) => s >> 4 === 3).map((s) => ({ sq: s, look: 'fire' })) : []), ...(b === NONE ? [] : KINGS.map((d) => b + d).filter((s) => on(s) && !(p.ex[2] > p.turnNo && s >> 4 === 3)).map((s) => ({ sq: s, look: 'light' })))], line: `${p.ex[1] ? 'Mới có quạt giả, mượn lại lần nữa' : 'Đưa Ngộ Không tới sát Thiết Phiến'}. Quạt sau ${n} nước${p.ex[0] ? ', lần này có Định Phong đan' : ''}` }; },
      tell(p, was) { const out = []; if (p.ex[1] === 1 && !was.ex[1]) out.push({ t: 'fake', snd: 'fire', warn: true, say: 'Quạt giả! Càng quạt lửa càng cao, hàng 4 cháy 2 nước.' }); if (was.ex[0] && !p.ex[0]) out.push({ t: 'stand', snd: 'gust', say: 'Thiết Phiến quạt một cái, nhờ Định Phong đan Ngộ Không vẫn đứng vững.' }); else if (was.monkey !== p.monkey && CORNERS.includes(p.monkey) && !(p.turnNo & 1) && rounds(p) % FAN === 0) out.push({ t: 'fanned', snd: 'gust', warn: true, say: `Ngộ Không bị quạt bay tới ${at(p.monkey)}!` }); return out; },
      score: (p) => p.ex[1] * 420 + (p.monkey !== NONE && alive(p, 0) ? -near(p.monkey, p.who(0)) * 16 : 0), ends: { won: ['Có quạt thật rồi!', 'Quạt bốn mươi chín cái, lửa tắt hẳn'] },
    },
  },
  49: {
    fen: 'r1b1kb2/ppp2ppp/8/8/8/8/PPPPPPP1/1RNQKB2 w - - 0 1', ai: 3, foe: 'Ngưu Ma Vương', hero: 'Đường Tăng', law: {}, goal: { type: 'mate' }, task: 'Chiếu hết Ngưu Ma Vương', names: { e8: 'Ngưu Ma Vương', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Ngưu Ma Vương và Ngộ Không đấu phép biến hóa, cuối cùng hiện nguyên hình trâu trắng khổng lồ.', quote: 'Hiền đệ, năm trăm năm trước ta từng kết nghĩa.', by: 'Ngưu Ma Vương',
    rule: ['Vua Đen biết biến hình', 'Ngoài cách đi thường, Vua Đen mượn thêm cách đi của Mã, rồi Tượng, rồi Xe, cứ 3 nước lại đổi dạng. Nó cũng chiếu và ăn quân theo dạng đó. Khung nhiệm vụ báo dạng hiện tại và dạng kế tiếp. Hãy chọn lúc nó ở dạng dễ nhốt để chiếu hết.'],
    third: { text: 'Chiếu hết khi nó đang ở dạng Xe', done: (g) => g.ended?.reason === 'checkmate' && formOf(g.pos) === 2 },
    own: {
      period: 9, spec: (p, s) => (p.board[s] === makePiece(BLACK, KING) ? FORMS[formOf(p)][1] : null),
      view(p) { const n = 3 - (rounds(p) % 3); const f = formOf(p); return { plus: [[p.king[BLACK], `dạng ${FORMS[f][0]}`]], line: `Vua Đen đang ở dạng ${FORMS[f][0]}, ${n} nước nữa đổi sang dạng ${FORMS[(f + 1) % 3][0]}` }; },
      tell: (p, was, info) => (info.color === BLACK && rounds(p) % 3 === 0 ? [{ t: 'morph', snd: 'bull', say: `Ngưu Ma Vương biến sang dạng ${FORMS[formOf(p)][0]}.` }] : []),
    },
  },
  50: {
    fen: '3k4/1p4p1/2b2b2/8/8/8/2PP1P2/3QK3 w - - 0 1', ai: 3, foe: 'Tiểu yêu canh tháp', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Quét 4 tầng tháp rồi tới hàng 8', names: { c6: 'Tiểu yêu', f6: 'Tiểu yêu' },
    story: 'Sư chùa Kim Quang bị oan vì mất báu vật. Đường Tăng cầm chổi quét từng tầng tháp để tìm sự thật.', quote: 'Còn ba tầng nữa. Để thầy tự quét.', by: 'Đường Tăng',
    rule: ['Đường Tăng phải tự làm', 'Bốn ô bụi ở d3, f4, c5, e6 là bốn tầng tháp. Chỉ Đường Tăng quét được, bằng cách bước vào từng ô theo thứ tự từ dưới lên. Quét đủ bốn tầng rồi lên hàng 8 là thắng. Hai Tượng Đen là hai tiểu yêu canh tháp.'],
    third: { text: 'Bắt sống cả hai tiểu yêu', done: (g) => !alive(g.pos, 0) && !alive(g.pos, 1) },
    own: {
      track: ['c6', 'f6'], wait: (p) => p.ex[0] < 4, after(p, m) { if (m.side === WHITE && p.ex[0] < 4 && p.king[WHITE] === DUST[p.ex[0]]) p.ex[0]++; },
      view: (p) => ({ cells: DUST.map((s, i) => ({ sq: s, look: i < p.ex[0] ? 'light' : 'dust' })), signs: DUST.map((s, i) => ({ sq: s, text: i < p.ex[0] ? 'Sạch' : `Tầng ${i + 1}`, tone: i < p.ex[0] ? 'good' : '' })), line: p.ex[0] < 4 ? `Đã quét ${p.ex[0]} trên 4 tầng, tầng kế tiếp ở ${at(DUST[p.ex[0]])}` : `Sạch cả tháp rồi, còn ${7 - (p.king[WHITE] >> 4)} hàng nữa` }),
      tell: (p, was) => (p.ex[0] > was.ex[0] ? [{ t: 'swept', snd: 'dust', say: p.ex[0] < 4 ? `Quét xong tầng ${p.ex[0]}, còn ${4 - p.ex[0]} tầng.` : 'Quét xong cả tháp! Giờ lên đỉnh, hàng 8.' }] : []),
      score: (p, k) => (p.ex[0] < 4 ? p.ex[0] * 300 - near(k, DUST[p.ex[0]]) * 60 : 1500),
    },
  },
  51: {
    fen: '4kb1r/pp1q2pp/8/8/8/2N5/PPPPPPP1/1N1QKBR1 w - - 0 1', ai: 3, foe: 'Cửu Đầu Trùng', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Hạ Cửu Đầu Trùng ba lần', names: { d7: 'Cửu Đầu Trùng', b1: 'Hạo Thiên', c3: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Báu vật nằm dưới đầm Bích Ba, trong tay con rể long vương. Nhị Lang Thần đi săn ngang qua, chó Hạo Thiên cắn đứt một cái đầu của nó.', quote: 'Nhị Lang huynh, cho mượn con chó một lát!', by: 'Ngộ Không',
    rule: ['Đòn cuối có chủ', 'Hậu Đen là Cửu Đầu Trùng, có 3 mạng. Bị ăn lần đầu nó hiện lại ở hàng 8 thành Xe, lần sau thành Mã. Ở mạng cuối, chỉ chó Hạo Thiên (Mã Trắng b1) cắn được nó. Mất Hạo Thiên là thua.'],
    third: { text: 'Hạ xong trong 18 nước', done: (g) => whiteMoves(g) <= 18, lost: (g) => !g.ended && whiteMoves(g) >= 18 },
    own: {
      track: ['d7', 'b1'], init(p) { p.ex[0] = 3; }, ban: (p, m) => m.white && Boolean(m.cap) && m.to === p.who(0) && p.ex[0] === 1 && m.from !== p.who(1), called: () => 'Cửu Đầu Trùng',
      after(p, m) { if (m.hit !== 0) return; p.ex[0]--; if (!p.ex[0]) return; const v = makePiece(BLACK, p.ex[0] === 2 ? ROOK : KNIGHT); for (let s = 0x77; s >= 0x70; s--) if (!p.board[s] && p.born(s, v, { id: 0 })) return; }, judge: (p) => (p.ex[0] ? 0 : 1), fault: (p) => (p.ex[0] && !alive(p, 1) ? 'lost' : ''),
      view: (p) => ({ plus: alive(p, 0) ? [[p.who(0), `${p.ex[0]} mạng`]] : [], line: p.ex[0] ? `Cửu Đầu Trùng còn ${p.ex[0]} mạng, ở ${at(p.who(0))}.${p.ex[0] === 1 ? ' Chỉ Hạo Thiên cắn được nó' : ' Giữ lấy Hạo Thiên'}` : 'Đã hạ được Cửu Đầu Trùng' }),
      tell: (p, was) => (p.ex[0] < was.ex[0] && p.ex[0] ? [{ t: 'head', snd: 'slice', say: p.ex[0] === 2 ? 'Rụng một mảng đầu! Nó hiện lại thành Xe Đen.' : 'Chỉ còn một mạng! Nó hiện lại thành Mã Đen, giờ phải để Hạo Thiên cắn.' }] : []),
      score: (p) => (3 - p.ex[0]) * 520 + (p.ex[0] === 1 && alive(p, 0) && alive(p, 1) ? -near(p.who(0), p.who(1)) * 25 : 0) + (alive(p, 1) ? 150 : 0), ends: { won: ['Lấy lại báu vật!', 'Hạo Thiên cắn đứt đầu cuối, tháp Kim Quang lại sáng'], lost: ['Mất Hạo Thiên', 'Không còn ai cắn được cái đầu cuối'] },
    },
  },
  52: {
    fen: 'r1b1kbnr/ppp2ppp/8/8/8/8/PPP2PPP/1RNQKB2 w - - 0 1', ai: 3, foe: 'Bốn ông lão cây', hero: 'Đường Tăng', law: {}, goal: { type: 'survive', moves: 12 }, task: 'Cầm cự 12 nước mà không lạc vần 3 lần', names: { b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    story: 'Bốn ông lão là cây thành tinh mời Đường Tăng họa thơ dưới trăng. Hạnh Tiên thì muốn giữ ông lại.', quote: 'Trăng sáng thế này, xin thánh tăng nối cho một câu.', by: 'Thập Bát Công',
    rule: ['Họa vần', 'Đen vừa đi loại quân nào thì bạn nên đi đúng loại quân đó. Đi loại khác là lạc vần, 3 lần là thua. Nếu loại đó không còn nước nào hợp lệ thì được đi tự do. Nước đầu tiên không tính vần. Hãy nghĩ xem ăn nốt loại quân nào của Đen thì dễ thở hơn.'],
    third: { text: 'Không lạc vần lần nào', done: (g) => !g.pos.ex[1], lost: (g) => g.pos.ex[1] > 0 },
    own: {
      before(p, m) { return p.side === WHITE && p.ex[0] && (movePiece(m) & 7) !== p.ex[0] && p.own.rhyme(p); },
      // Loại quân Đen vừa đi: Trắng còn nước hợp lệ nào không. Nhớ lại theo khóa băm vì máy hỏi rất nhiều lần.
      rhyme(p) { if (p.asked?.lo === p.lo && p.asked.hi === p.hi) return p.asked.yes; const { lo, hi } = p; const want = p.ex[0]; const list = []; const n = p.generate(list); let yes = false; for (let i = 0; i < n && !yes; i++) if ((movePiece(list[i]) & 7) === want && p.make(list[i])) { p.unmake(); yes = true; } p.asked = { lo, hi, yes }; return yes; },
      after(p, m) { if (m.side === WHITE) { if (m.memo) p.ex[1]++; } else p.ex[0] = kind(p, m.to); }, fault: (p) => (p.ex[1] >= 3 ? 'offkey' : ''),
      view(p) { const t = p.ex[0]; const go = p.side === WHITE && t && p.own.rhyme(p); return { cells: go ? men(p, WHITE).filter((s) => kind(p, s) === t).map((s) => ({ sq: s, look: 'ring', color: '#6dff9a' })) : [], line: `${!t ? 'Nước đầu đi tự do' : go ? `Vần này là ${TYPES[t]}` : p.side === WHITE ? `Không đi được ${TYPES[t]} nào, được đi tự do` : ''}. Lạc vần ${p.ex[1]} trên 3, cầm cự thêm ${p.movesLeft} nước` }; },
      tell: (p, was) => (p.ex[1] > was.ex[1] && p.ex[1] < 3 ? [{ t: 'offkey', snd: 'error', warn: true, say: `Lạc vần rồi! Đã lạc ${p.ex[1]} lần, 3 lần là thua.` }] : []), score: (p) => -p.ex[1] * 230, ends: { won: ['Trời sáng rồi!', 'Các ông lão biến lại thành cây'], offkey: ['Lạc vần ba lần', 'Đường Tăng phải ở lại rừng gai'] },
    },
  },
  53: {
    fen: '1rb1k1r1/1pp2pp1/8/8/8/8/PPPPPPP1/2NQKBR1 w - - 0 1', ai: 3, noHint: true, foe: 'Hoàng Mi', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng vào đúng cổng ở hàng 8', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Thấy chữ Lôi Âm, Đường Tăng vội quỳ lạy. Phật trên đài là Hoàng Mi giả dạng, và Ngộ Không bị úp trong chũm chọe vàng.', quote: 'Thầy ơi, khoan lạy! Chùa này có thêm chữ Tiểu.', by: 'Ngộ Không',
    rule: ['Bảy cổng giả', 'Hàng 8 có tám cổng, chỉ một cổng thật, mỗi ván mỗi khác. Đường Tăng vào cổng giả là thua. Sau mỗi nước của bạn, Ngộ Không nhìn thẳng tới cổng nào mà không bị cản thì cổng đó lộ thật giả. Cứ lộ thêm 2 cổng giả thì chũm chọe úp xuống, Ngộ Không đứng im 2 nước.'],
    third: { text: 'Tìm ra cổng thật khi mới lộ nhiều nhất 4 cổng', done: (g) => g.pos.ex[2] > 0 && g.pos.ex[2] <= 4, lost: (g) => !g.pos.ex[2] && bits(g.pos.ex[0]) > 4 },
    own: {
      secrets: 8,
      after(p, m) { const k = p.monkey; if (m.side !== WHITE || k === NONE || p.held(k)) return; const old = p.ex[0]; for (let f = 0; f < 8; f++) if (k === (0x70 | f) || p.attackersOf(0x70 | f, WHITE).includes(k)) p.ex[0] |= 1 << f; if (p.ex[0] === old) return; const real = 1 << p.secret; if (p.ex[0] & real && !(old & real)) p.ex[2] = bits(p.ex[0]); if (bits(p.ex[0] & ~real) >> 1 > bits(old & ~real) >> 1) p.hold(k, 2); },
      fault: (p) => (p.king[WHITE] >> 4 === 7 && (p.king[WHITE] & 7) !== p.secret ? 'fake' : ''),
      view: (p) => ({ cells: [0, 1, 2, 3, 4, 5, 6, 7].map((f) => ({ sq: 0x70 | f, look: 'gate' })), signs: [0, 1, 2, 3, 4, 5, 6, 7].map((f) => ({ sq: 0x70 | f, text: p.ex[0] >> f & 1 ? (f === p.secret ? 'Thật' : 'Giả') : '?', tone: p.ex[0] >> f & 1 ? (f === p.secret ? 'good' : 'bad') : '' })), line: p.ex[2] ? `Cổng thật ở ${at(0x70 | p.secret)}. Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa` : `Đã lộ ${bits(p.ex[0])} cổng giả, cho Ngộ Không nhìn thẳng tới các cổng còn lại` }),
      tell(p, was) { const out = []; if (!was.ex[2] && p.ex[2]) out.push({ t: 'real', snd: 'holy', say: `Cổng ở ${at(0x70 | p.secret)} là cổng thật!` }); else if (p.ex[0] !== was.ex[0]) out.push({ t: 'sham', snd: 'bell', say: 'Lộ thêm cổng giả.' }); if (p.monkey !== NONE && p.held(p.monkey) && p.ex[0] !== was.ex[0]) out.push({ t: 'cymbal', snd: 'gong', warn: true, say: 'Chũm chọe vàng úp xuống! Ngộ Không đứng im 2 nước.' }); return out; },
      score: (p) => (p.ex[2] ? 260 : bits(p.ex[0]) * 25), ends: { won: ['Đúng cổng rồi!', 'Đường Tăng vào được cổng thật'], fake: ['Nhầm cổng rồi', 'Sau cánh cổng là Hoàng Mi'] },
    },
  },
  54: {
    fen: '2brkb2/ppp2ppp/8/8/8/8/PPPPPPP1/1NNQKBR1 w - - 0 1', ai: 3, foe: 'Hoàng Mi', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn Hoàng Mi', names: { d8: 'Hoàng Mi', b1: 'Thiên binh', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Túi vải của Hoàng Mi gom sạch thiên binh. Phật Di Lặc trồng một ruộng dưa để lừa nó.', quote: 'Túi đó là của ta. Nó chỉ là đứa giữ khánh.', by: 'Di Lặc',
    rule: ['Túi gom cả vùng', 'Cứ 4 nước, túi vải nuốt mọi quân Trắng trong một vùng 3×3, trừ Đường Tăng. Vùng đó hiện sọc đỏ trước 1 nước, luôn là chỗ đông quân Trắng nhất lúc ấy. Hãy đứng thưa ra. Hoàng Mi là Xe Đen d8, ăn được nó là thắng.'],
    third: { text: 'Túi nuốt không quá 2 quân', done: (g) => g.pos.ex[1] <= 2, lost: (g) => g.pos.ex[1] > 2 },
    own: {
      track: ['d8'], period: BAG, judge: (p) => (alive(p, 0) ? 0 : 1),
      after(p, m) { if (m.side !== BLACK) return; const n = rounds(p) % BAG; if (n === BAG - 1) p.ex[0] = thickest(p) + 1; else if (!n && p.ex[0]) { for (const s of inBag(p, p.ex[0] - 1)) if (p.take(OP.SUCK, s)) p.ex[1]++; p.ex[0] = 0; } },
      view: (p) => ({ cells: p.ex[0] ? SQUARES.filter((s) => near(s, p.ex[0] - 1) <= 1).map((s) => ({ sq: s, look: 'zone' })) : [], line: p.ex[0] ? `Hết nước này túi úp xuống vùng sọc đỏ quanh ${at(p.ex[0] - 1)}!` : `Túi mở sau ${BAG - (rounds(p) % BAG)} nước. Đã bị nuốt ${p.ex[1]} quân` }),
      tell(p, was) { if (p.ex[1] > was.ex[1]) return [{ t: 'bagged', snd: 'gust', warn: true, say: `Túi vải nuốt ${p.ex[1] - was.ex[1]} quân!` }]; return p.ex[0] && !was.ex[0] ? [{ t: 'aimed', snd: 'whoosh', warn: true, say: 'Túi vải đang mở miệng. Mau rời vùng sọc đỏ!' }] : was.ex[0] && !p.ex[0] ? [{ t: 'empty', snd: 'gust', say: 'Túi vải nuốt hụt.' }] : []; },
      score: (p) => (p.ex[0] ? -inBag(p, p.ex[0] - 1).reduce((n, s) => n + [0, 90, 300, 310, 480, 900, 0][kind(p, s)], 0) * 0.8 : -Math.max(0, inBag(p, thickest(p)).length - 2) * 14), ends: { won: ['Bắt được Hoàng Mi!', 'Phật Di Lặc thu lại túi vải'] },
    },
  },
};
