// Chương 4 của 81 nạn, "Lửa và nước" (màn 28 đến 36). Cách viết luật tự chứa: xem đầu tệp nan81-tools.js.
import { WHITE, BLACK, KNIGHT, BISHOP, ROOK, KING, PAWN, makePiece, enc, moveFrom, POWER } from '../chess/core.js';
import { NONE, OP, X, near } from './nan81-effects.js';
import { DIAGONAL, KNIGHTS, KINGS, SQUARES, alive, at, events, has, kind, men, nth, on, put, rounds, setOf, side, sq, told, whiteMoves } from './nan81-tools.js';

const BY_D6 = [...SQUARES].sort((a, b) => { const d = (s) => near(s, sq('d6')) * 20 + Math.abs((s & 7) - 3) + Math.abs((s >> 4) - 5); return d(a) - d(b) || a - b; });
// Quẳng Hồng Hài Nhi xuống thì Ngộ Không nhẹ lại.
const load = (p) => (p.ex[0] ? Math.max(1, 7 - Math.floor(rounds(p) / 2)) : 7);
const whirl = (p) => BY_D6.find((s) => !p.board[s] && !p.attacked(s, BLACK) && near(s, p.king[BLACK]) > 1);
const nearFire = (p, s) => KINGS.some((d) => on(s + d) && has(p, 0, s + d));
const FREED = [4, 4, 5, 5]; // nhà sư thứ i được thả khi mất Tượng thứ mấy
const monks = (p) => [0, 1, 2, 3].filter((i) => alive(p, i)).length;
const BETS = [['a4', 'Cầu mưa'], ['d4', 'Ngồi thiền'], ['h4', 'Đoán vật']];
const betOf = (s) => BETS.findIndex(([x]) => sq(x) === s);
const choosing = (p) => p.side === WHITE && !p.ex[0] && p.ex[1] !== 7 && !p.inCheck();
const DAOS = ['Hổ Lực', 'Lộc Lực', 'Dương Lực']; const HOMES = [0x71, 0x72, 0x73];
const revive = (p, i) => { const type = [ROOK, KNIGHT, BISHOP][i]; for (const s of [...SQUARES.slice(56)].sort((a, b) => Math.abs(a - HOMES[i]) - Math.abs(b - HOMES[i]) || a - b)) if (!p.board[s] && p.born(s, makePiece(BLACK, type), { id: i })) { p.ex[2]++; return; } p.ex[1] |= 1 << i; };

export const LEVELS = {
  28: {
    fen: 'r1b1kbr1/ppp2ppp/2n5/8/8/8/2PPPPP1/1R1QKBN1 w - - 0 1', ai: 2, foe: 'Hồng Hài Nhi', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { b1: 'Bát Giới', f1: 'Sa Tăng', g1: 'Long Mã' },
    power: { act: 'cast', name: 'Quẳng xuống', word: 'quẳng đứa trẻ', icon: 'weight', off: 'Cõng tiếp', tip: 'Chọn ô trống sát Ngộ Không để quẳng đứa trẻ xuống. Nó sẽ hiện thành Mã Đen ở đó.', side: WHITE },
    story: 'Một đứa trẻ bị treo trên cây kêu cứu. Đường Tăng bắt Ngộ Không cõng, dù anh biết đó là yêu.', quote: 'Chú ơi, cháu nhẹ lắm, chú cõng cháu nhé.', by: 'Hồng Hài Nhi',
    rule: ['Càng cõng càng nặng', 'Ngộ Không đang cõng đứa trẻ. Lúc đầu anh đi xa được 7 ô, cứ 2 nước lại giảm 1 ô, thấp nhất còn 1 ô. Bất cứ lúc nào bạn cũng có thể quẳng nó xuống thay một nước đi: Ngộ Không nhẹ lại, còn đứa trẻ hiện thành Mã Đen ở ô trống bạn chọn, sát bên anh.'],
    third: { text: 'Quẳng xuống rồi ăn được Hồng Hài Nhi', done: (g) => told(g, 'boy') },
    own: {
      init(p) { p.ex[0] = 1; }, ban: (p, m) => m.from === p.monkey && near(m.from, m.to) > load(p), sees: (p, f, s) => f !== p.monkey || near(f, s) <= load(p),
      charges: (p) => (p.ex[0] && p.monkey !== NONE ? 1 : 0), powers: (p) => KINGS.map((d) => p.monkey + d).filter((s) => on(s) && !p.board[s]).map((s) => [p.monkey, s]),
      cast(p, m) { if (!p.born(m.to, makePiece(BLACK, KNIGHT), { id: 0 })) return false; p.ex[0] = 0; return true; }, called: () => 'Hồng Hài Nhi',
      view: (p) => ({ plus: p.ex[0] && p.monkey !== NONE ? [[p.monkey, `cõng nặng, tối đa ${load(p)} ô`]] : [], line: p.monkey === NONE ? 'Ngộ Không không còn trên bàn' : p.ex[0] ? `Ngộ Không đang cõng, đi tối đa ${load(p)} ô` : alive(p, 0) ? `Hồng Hài Nhi đang ở ${at(p.who(0))}` : 'Hồng Hài Nhi đã bị bắt' }),
      tell: (p, was, info) => (info.power ? [{ t: 'thrown', snd: 'dig', say: 'Ngộ Không quẳng đứa trẻ xuống. Nó là Hồng Hài Nhi!' }] : was.ex[X.TRACK] && !alive(p, 0) ? [{ t: 'boy', snd: 'coin', say: 'Bắt được Hồng Hài Nhi rồi!' }] : []),
      score: (p) => (p.ex[0] ? (load(p) - 8) * 35 : 40),
    },
  },
  29: {
    fen: 'r1bqk1nr/pp3ppp/8/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Hồng Hài Nhi', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 0 }, task: 'Đưa Đường Tăng về lại hàng 1', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Một trận lốc nổi lên. Khi bụi tan, yên ngựa trống không.', quote: 'Tan đàn thôi! Lão Trư về Cao Lão Trang đây.', by: 'Bát Giới',
    rule: ['Mất Vua giữa ván', 'Sau nước 3, gió cuốn Đường Tăng tới ô trống gần d6 nhất mà không bị chiếu. Vòng tím trên bàn báo trước chỗ đó, nó đổi theo thế cờ. Ba nước đầu là để dọn đường về. Đưa ông về hàng 1 là thắng.'],
    third: { text: 'Về tới nơi trong 10 nước sau khi bị cuốn', done: (g) => whiteMoves(g) <= 13, lost: (g) => !g.ended && whiteMoves(g) >= 13 },
    own: {
      wait: (p) => !p.ex[0], after(p, m) { if (m.side !== BLACK || p.ex[0] || p.turnNo < 6) return; for (const s of BY_D6) if (!p.board[s] && !p.attacked(s, BLACK) && near(s, p.king[BLACK]) > 1 && p.hop(p.king[WHITE], s)) { p.ex[0] = 1; return; } },
      view(p) { const s = p.ex[0] ? -1 : whirl(p); const n = 3 - rounds(p); return { cells: s >= 0 ? [{ sq: s, look: 'ring', color: '#c79bff' }] : [], line: p.ex[0] ? `Đường Tăng còn ${p.king[WHITE] >> 4} hàng nữa là về tới nơi` : `Còn ${n} nước nữa gió cuốn Đường Tăng tới khoảng ${at(s)}` }; },
      tell: (p, was) => (!was.ex[0] && p.ex[0] ? [{ t: 'whirl', snd: 'gust', warn: true, say: `Gió cuốn Đường Tăng tới ${at(p.king[WHITE])}! Mau đưa thầy về hàng 1.` }] : []),
      score: (p, k) => (p.ex[0] ? 0 : p.attacked(k + 16, BLACK) ? 0 : 5),
    },
  },
  30: {
    fen: 'rnbqkb1r/ppp2ppp/8/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Hồng Hài Nhi', hero: 'Đường Tăng', law: {}, goal: { type: 'survive', moves: 14 }, task: 'Cầm cự 14 nước', names: { b8: 'Hồng Hài Nhi', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'cast', name: 'Gọi mưa', word: 'gọi mưa', icon: 'rain', off: 'Thôi gọi', tip: 'Long Vương: “Ta xin nói trước, lửa này lạ lắm, tưới vào chưa chắc đã tắt.” Bấm vào một ô lửa để gọi mưa.', side: WHITE },
    story: 'Lửa Tam Muội không sợ nước mưa. Long Vương càng tưới, lửa càng cao. Ngộ Không bị khói hun rồi nhảy xuống suối lạnh, ngất đi.', quote: 'Đại ca! Tỉnh lại đi! Lão Trư xoa bóp cho anh đây.', by: 'Bát Giới',
    rule: ['Phép có sẵn lại là bẫy', 'Năm xe lửa cháy ở a5, c5, e5, g5 và d4, không ai bước vào được trừ Hồng Hài Nhi. Ngộ Không dừng ở ô sát lửa thì ngất, tới khi có Bát Giới đứng kề mới tỉnh. Nút Gọi mưa lúc nào cũng bấm được. Có nên bấm không thì tùy bạn.'],
    third: { text: 'Không gọi mưa và Ngộ Không không ngất', done: (g) => !told(g, 'faint') && !told(g, 'pour'), lost: (g) => told(g, 'faint') || told(g, 'pour') },
    own: {
      track: ['b8', 'g1'], init(p) { for (const s of ['a5', 'c5', 'e5', 'g5', 'd4']) put(p, 0, sq(s)); }, ban: (p, m) => (has(p, 0, m.to) && m.from !== p.who(0)) || (p.ex[2] === 1 && m.from === p.monkey), sees: (p, f) => !(p.ex[2] && f === p.monkey), wall: (p, s) => has(p, 0, s),
      after(p, m) { if (p.monkey === NONE) { p.ex[2] = 0; return; } const pig = p.who(1); const by = pig !== NONE && near(pig, p.monkey) === 1; if (p.ex[2] && by) p.ex[2] = 0; else if (!p.ex[2] && !by && m.side === WHITE && m.to === p.monkey && !m.magic && nearFire(p, p.monkey)) p.ex[2] = 1; },
      charges: () => 1, powers: (p) => (p.lean ? [] : setOf(p, 0).map((s) => [p.king[WHITE], s])),
      cast(p) { for (const s of setOf(p, 0)) { const t = s + 1; if (!on(t) || has(p, 0, t) || t === p.king[WHITE] || t === p.king[BLACK]) continue; if (p.board[t] && t !== p.who(0) && !p.take(OP.BURN, t)) continue; put(p, 0, t); } return true; },
      view: (p) => ({ cells: setOf(p, 0).map((s) => ({ sq: s, look: 'fire' })), plus: p.ex[2] ? [[p.monkey, 'ngất']] : [], line: `Cầm cự thêm ${p.movesLeft} nước${p.ex[2] ? '. Ngộ Không đang ngất, đưa Bát Giới tới đứng kề' : ''}` }),
      tell(p, was, info) { const out = []; if (info.power) out.push({ t: 'pour', snd: 'fire', warn: true, say: 'Mưa đổ xuống mà lửa càng cao, mỗi ô lửa lan thêm một ô sang phải!' }); if (!was.ex[2] && p.ex[2]) out.push({ t: 'faint', snd: 'chant', warn: true, say: 'Ngộ Không bị khói hun ngất rồi! Đưa Bát Giới tới đứng kề để gọi dậy.' }); if (was.ex[2] && !p.ex[2] && p.monkey !== NONE) out.push({ t: 'wake', snd: 'monkey', say: 'Ngộ Không đã tỉnh lại.' }); return out; },
      score: (p) => (p.ex[2] ? -500 : 0),
    },
  },
  31: {
    fen: 'r1bqkb1r/ppp2ppp/8/3n4/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 2, foe: 'Hồng Hài Nhi', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Ăn hoặc vây khốn Hồng Hài Nhi', names: { d5: 'Hồng Hài Nhi', b1: 'Bát Giới', c1: 'Long Mã', f1: 'Sa Tăng' },
    power: { act: 'cast', name: 'Giăng đao', word: 'giăng đao', icon: 'knife', off: 'Thôi giăng', tip: 'Chọn một ô trống để dựng đao. Quân Đen không vào được ô đó nữa.', side: WHITE },
    story: 'Hồng Hài Nhi thấy đài sen trống thì nhảy lên ngồi. Đài sen hóa thành ba mươi sáu lưỡi đao.', quote: 'Ngồi đi con. Ngồi cho vững.', by: 'Quan Âm',
    rule: ['Giăng đao', 'Năm lần trong ván, bạn chọn một ô trống thành đao thay nước đi. Quân Đen không vào được ô đó, quân Trắng thì qua lại bình thường. Mã Đen ở d5 là Hồng Hài Nhi: ăn được nó, hoặc làm nó không còn ô nào để nhảy, là bạn thắng.'],
    third: { text: 'Thắng bằng cách vây khốn, không ăn', done: (g) => told(g, 'trap') },
    own: {
      track: ['d5'], init(p) { p.ex[2] = 5; }, ban: (p, m) => !m.white && has(p, 0, m.to), sees: (p, f, s, by) => by === WHITE || !has(p, 0, s) || s === p.king[WHITE],
      charges: (p) => p.ex[2], powers(p) { const h = p.who(0); const list = p.lean ? KNIGHTS.map((d) => h + d).filter(on) : SQUARES; return list.filter((s) => !p.board[s] && !has(p, 0, s)).map((s) => [p.king[WHITE], s]); }, cast(p, m) { put(p, 0, m.to); p.ex[2]--; },
      judge: (p) => (!alive(p, 0) || (p.side === BLACK && KNIGHTS.every((d) => { const s = p.who(0) + d; return !on(s) || has(p, 0, s) || (p.board[s] && side(p, s) === BLACK); })) ? 1 : 0),
      view: (p) => ({ cells: setOf(p, 0).map((s) => ({ sq: s, look: 'knife' })), line: alive(p, 0) ? `Hồng Hài Nhi còn ${KNIGHTS.filter((d) => { const s = p.who(0) + d; return on(s) && !has(p, 0, s) && !(p.board[s] && side(p, s) === BLACK); }).length} ô để nhảy. Bạn còn ${p.ex[2]} lần giăng đao` : 'Đã bắt được Hồng Hài Nhi' }),
      tell: (p, was, info) => (info.color === WHITE && alive(p, 0) && p.own.judge(p) ? [{ t: 'trap', snd: 'holy' }] : []),
      score(p) { const h = p.who(0); let n = 0; for (const d of KNIGHTS) { const s = h + d; if (on(s) && !has(p, 0, s) && !(p.board[s] && side(p, s) === BLACK)) n += p.attacked(s, WHITE) ? 1 : 2; } return -n * 28; },
      ends: { won: ['Bắt được rồi!', 'Hồng Hài Nhi đã theo Quan Âm làm Thiện Tài đồng tử'] },
    },
  },
  32: {
    fen: 'r1b1k1nr/pp3ppp/2n5/8/4K3/8/2P2PP1/2NQ1BR1 w - - 0 1', ai: 2, foe: 'Đà Long', hero: 'Đường Tăng', law: {}, goal: { type: 'rank', rank: 7 }, task: 'Vớt Đường Tăng lên rồi đưa tới hàng 8', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Đà Long giả làm người lái đò. Ra giữa dòng, nó dìm cả thuyền xuống đáy.', quote: 'Nước đen thế này, anh Hai đứng yên, để em xuống.', by: 'Sa Tăng',
    rule: ['Vua dưới đáy sông', 'Hàng 4 và 5 là sông Hắc Thủy. Đường Tăng chìm ở e4: không đi được, cũng không ai chiếu được. Sa Tăng hoặc Long Mã phải tới đứng kề trong 8 nước, quá hạn thì ông chết đuối. Cứu xong thì ông đi và bị chiếu như thường. Nếu vớt lên mà bị chiếu ngay thì chưa vớt được.'],
    third: { text: 'Vớt được trong 4 nước', done: (g) => g.history.slice(0, 7).some((m) => m.events.some((e) => e.t === 'saved')), lost: (g) => g.history.length > 7 && !g.history.slice(0, 7).some((m) => m.events.some((e) => e.t === 'saved')) },
    own: {
      track: ['f1', 'c1'], immune: (p, s, by) => by === BLACK && !p.ex[0] && s === p.king[WHITE], ban: (p, m) => m.white && m.type === KING && !p.ex[0],
      after(p, m) { if (m.side !== WHITE || p.ex[0]) return; const k = p.king[WHITE]; if ([0, 1].some((i) => alive(p, i) && near(p.who(i), k) === 1)) { p.ex[0] = 1; if (!p.safe()) p.ex[0] = 0; } }, fault: (p) => (!p.ex[0] && ((!alive(p, 0) && !alive(p, 1)) || (p.side === WHITE && rounds(p) >= 8)) ? 'drowned' : ''),
      view: (p) => ({ cells: SQUARES.filter((s) => s >> 4 === 3 || s >> 4 === 4).map((s) => ({ sq: s, look: 'dark' })), plus: p.ex[0] ? [] : [[p.king[WHITE], 'chìm dưới sông']], sunk: p.ex[0] ? -1 : p.king[WHITE], line: p.ex[0] ? `Đường Tăng còn ${7 - (p.king[WHITE] >> 4)} hàng nữa` : `Còn ${8 - rounds(p)} nước để Sa Tăng hoặc Long Mã tới sát Đường Tăng` }),
      tell: (p, was) => (!was.ex[0] && p.ex[0] ? [{ t: 'saved', snd: 'water', say: 'Vớt được thầy lên rồi! Từ giờ ông đi lại và bị chiếu như thường.' }] : []),
      score(p, k) { if (p.ex[0]) return 400; let d = 9; for (const i of [0, 1]) if (alive(p, i)) d = Math.min(d, near(p.who(i), k)); return -d * 40 - rounds(p) * 25; }, ends: { drowned: ['Chết đuối mất rồi', 'Không ai kịp vớt Đường Tăng lên'] },
    },
  },
  33: {
    fen: 'r1b1kb2/pp4pp/8/2PPPP2/8/2N5/6P1/3QKBR1 w - - 0 1', ai: 2, foe: 'Đạo sĩ Xa Trì', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Thả bốn nhà sư, còn sống ít nhất ba', names: { c5: 'Nhà sư', d5: 'Nhà sư', e5: 'Nhà sư', f5: 'Nhà sư', c8: 'Giám sát', f8: 'Giám sát', c3: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    story: 'Năm trăm nhà sư kéo xe gạch cho đạo sĩ. Ngộ Không đánh hai tên giám sát rồi phát cho mỗi sư một sợi lông.', quote: 'Nắm chặt sợi lông này. Ai đánh thì gọi tên ta.', by: 'Ngộ Không',
    rule: ['Người nhà bị bắt làm việc', 'Bốn Tốt ở c5, d5, e5, f5 là bốn nhà sư, đang bị khóa. Ăn Tượng Đen c8 thì c5 và d5 được thả, ăn Tượng Đen f8 thì e5 và f5 được thả. Ăn đủ hai tên giám sát mà còn ít nhất ba nhà sư là thắng. Mất hai nhà sư là thua.'],
    third: { text: 'Cứu đủ cả bốn nhà sư', done: (g) => monks(g.pos) === 4, lost: (g) => monks(g.pos) < 4 },
    own: {
      track: ['c5', 'd5', 'e5', 'f5', 'c8', 'f8'], ban: (p, m) => { if (!m.white || m.type !== PAWN) return false; const i = p.idOf(m.from); return i >= 0 && i < 4 && alive(p, FREED[i]); }, fault: (p) => (monks(p) < 3 ? 'few' : ''), judge: (p) => (!alive(p, 4) && !alive(p, 5) ? 1 : 0),
      view: (p) => ({ plus: [0, 1, 2, 3].filter((i) => alive(p, i) && !alive(p, FREED[i])).map((i) => [p.who(i), 'tự do']), line: `Còn ${monks(p)} nhà sư, ${[4, 5].filter((i) => alive(p, i)).map((i) => `giám sát ở ${at(p.who(i))}`).join(' và ') || 'không còn giám sát nào'}` }),
      tell(p, was, info) { const out = []; for (const i of [4, 5]) if (was.ex[X.TRACK + i] && !alive(p, i)) out.push({ t: 'freed', snd: 'bell', say: 'Hạ được một tên giám sát, hai nhà sư được thả!' }); for (const i of [0, 1, 2, 3]) if (was.ex[X.TRACK + i] && !alive(p, i)) out.push({ t: 'monk', snd: 'error', warn: true, say: `Mất một nhà sư ở ${info.toName}.` }); return out; },
      score: (p) => (Number(!alive(p, 4)) + Number(!alive(p, 5))) * 380 + monks(p) * 150, ends: { won: ['Thả được rồi!', 'Các nhà sư cầm sợi lông khỉ chạy về nhà'], few: ['Không cứu kịp', 'Mất hai nhà sư'] },
    },
  },
  34: {
    fen: 'r1bqk1n1/ppp2ppp/8/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Ba đạo sĩ', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Thắng 2 trong 3 lần cược', names: { c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'cast', name: 'Chọn cược', word: 'chọn cược', icon: 'dice', off: 'Khoan đã', tip: 'Chọn một ô có bảng tên: Cầu mưa, Ngồi thiền hoặc Đoán vật.', must: 'Đầu hiệp mới: chọn một cược trên bàn.', side: WHITE },
    story: 'Ba đạo sĩ thách đấu: cầu mưa, ngồi thiền trên cao, đoán vật trong rương.', quote: 'Đã cược thì cược cho lớn. Thua, ta mất đầu.', by: 'Ngộ Không',
    rule: ['Tự chọn cược', 'Ván chia làm 3 hiệp, mỗi hiệp 4 nước. Đầu hiệp bạn chọn một cược chưa dùng, Đen đứng yên lượt đó. Cầu mưa: trong hiệp ăn được ít nhất một quân. Ngồi thiền: Đường Tăng không đi và không bị chiếu suốt hiệp. Đoán vật: bạn đi loại quân nào tức là đoán Đen sẽ đáp bằng đúng loại quân đó, trúng 2 trong 4 lần là thắng.'],
    third: { text: 'Thắng cả ba lần cược', done: (g) => g.pos.ex[2] === 3, lost: (g) => g.pos.ex[5] > 0 },
    own: {
      rest: (p) => p.side === BLACK && p.ex[6] === 1, only(p, out, n, end) { if (!choosing(p)) return end; let k = n; for (let i = n; i < end; i++) if (out[i] & POWER) out[k++] = out[i]; return k; },
      charges: (p) => (p.side === WHITE && !p.ex[0] && p.ex[1] !== 7 ? 1 : 0), powers: (p) => (choosing(p) ? BETS.filter((_, i) => !(p.ex[1] >> i & 1)).map(([s]) => [p.king[WHITE], sq(s)]) : []), cast(p, m) { const i = betOf(m.to); p.ex[0] = i + 1; p.ex[1] |= 1 << i; p.ex[3] = p.ex[4] = 0; p.ex[6] = 1; },
      after(p, m) {
        const { ex } = p; if (m.rest) { ex[6] = 0; return; } if (!ex[0] || m.magic) return; const bet = ex[0];
        if (m.side === WHITE) { ex[7] = kind(p, m.to); if ((bet === 1 && m.cap) || (bet === 2 && ex[7] === KING)) ex[4]++; return; }
        if (bet === 2 && p.inCheck()) ex[4]++; if (bet === 3 && kind(p, m.to) === ex[7]) ex[4]++; if (++ex[3] < 4) return; if (bet === 1 ? ex[4] > 0 : bet === 2 ? !ex[4] : ex[4] > 1) ex[2]++; else ex[5]++; ex[0] = 0;
      },
      judge: (p) => (p.ex[5] > 1 ? -1 : p.ex[1] === 7 && !p.ex[0] ? (p.ex[2] > 1 ? 1 : -1) : 0), fault: (p) => (p.ex[5] > 1 ? 'lost' : ''),
      view(p) { const { ex } = p; const left = 4 - ex[3]; const now = ['', ex[4] ? 'Cầu mưa: đã ăn được quân' : 'Cầu mưa: chưa ăn được quân nào', ex[4] ? 'Ngồi thiền: đã hỏng' : 'Ngồi thiền: Vua đừng đi, đừng để bị chiếu', `Đoán vật: đã trúng ${ex[4]} trên 2`][ex[0]]; return { signs: p.side === WHITE && !ex[0] ? BETS.filter((_, i) => !(ex[1] >> i & 1)).map(([s, text]) => ({ sq: sq(s), text })) : [], cells: p.side === WHITE && !ex[0] ? BETS.filter((_, i) => !(ex[1] >> i & 1)).map(([s]) => ({ sq: sq(s), look: 'ring', color: '#ffd257' })) : [], line: `Thắng ${ex[2]}, thua ${ex[5]}. ${ex[0] ? `${now}, còn ${left} nước` : ex[1] === 7 ? '' : 'Chọn cược cho hiệp mới'}` }; },
      tell(p, was, info) { const { ex } = p; const out = []; if (ex[2] > was.ex[2]) out.push({ t: 'betwon', snd: 'coin', say: 'Thắng cược hiệp này!' }); if (ex[5] > was.ex[5]) out.push({ t: 'betlost', snd: 'error', warn: true, say: 'Thua cược hiệp này rồi.' }); if (info.color === BLACK && was.ex[0] === 3 && ex[4] > was.ex[4]) out.push({ t: 'guess', snd: 'bell', say: 'Đoán trúng rồi!' }); return out; },
      score(p) { const { ex } = p; return (ex[2] - ex[5]) * 500 + (ex[0] === 1 ? ex[4] && 200 : ex[0] === 2 ? (ex[4] ? -300 : 0) : ex[0] === 3 ? ex[4] * 110 : 0); }, ends: { won: ['Thắng cược rồi!', 'Ba đạo sĩ phải nhận thua'], lost: ['Thua cược', 'Ba đạo sĩ thắng hai lần cược'], late: ['Thua cược', 'Không đủ hai lần thắng'] },
    },
  },
  35: {
    fen: '1rnbk3/ppp2ppp/8/8/8/8/2PPPPP1/1R1QKBN1 w - - 0 1', ai: 2, foe: 'Ba đại tiên', hero: 'Đường Tăng', law: {}, goal: { type: 'own' }, task: 'Diệt cả ba đại tiên', names: { b8: 'Hổ Lực', c8: 'Lộc Lực', d8: 'Dương Lực', b1: 'Bát Giới', f1: 'Sa Tăng', g1: 'Long Mã' },
    story: 'Cược chặt đầu, mổ bụng, tắm vạc dầu. Ba đại tiên lần lượt mất mạng vì chính trò của mình.', quote: 'Đầu ơi, về đây!', by: 'Hổ Lực Đại Tiên',
    rule: ['Ba cách chết khác nhau', 'Ăn sai cách thì đại tiên sống lại ở hàng 8. Hổ Lực (Xe b8): quân vừa ăn phải còn đứng đó sau nước đáp của Đen. Lộc Lực (Mã c8): chỉ Ngộ Không ăn mới chết. Dương Lực (Tượng d8): Long Mã phải tự ăn, hoặc đang đứng kề chỗ đó.'],
    third: { text: 'Không đại tiên nào sống lại', done: (g) => !g.pos.ex[2], lost: (g) => g.pos.ex[2] > 0 },
    own: {
      track: ['b8', 'c8', 'd8', 'g1'], called: (p, s) => DAOS[p.idOf(s)],
      after(p, m) {
        const { ex } = p; if (m.side === BLACK) { if (!ex[0]) return; const s = ex[0] - 1; ex[0] = 0; if (m.cap && m.to === s) revive(p, 0); else ex[1] |= 1; return; }
        if (m.hit === 0) ex[0] = m.to + 1; if (m.hit === 1) { if (m.to === p.monkey) ex[1] |= 2; else revive(p, 1); } if (m.hit === 2) { if (m.id === 3 || (alive(p, 3) && near(p.who(3), m.to) === 1)) ex[1] |= 4; else revive(p, 2); }
      },
      judge: (p) => (p.ex[1] === 7 ? 1 : 0), view: (p) => ({ cells: p.ex[0] ? [{ sq: p.ex[0] - 1, look: 'ring', color: '#ff5a4a' }] : [], line: p.ex[0] ? `Đầu Hổ Lực đang tìm đường về, giữ quân ở ${at(p.ex[0] - 1)}` : `Còn ${DAOS.filter((_, i) => !(p.ex[1] >> i & 1)).join(', ') || 'không còn ai'}` }),
      tell(p, was) { const out = []; const name = (d) => DAOS.find((_, i) => d >> i & 1); const d = p.ex[1] & ~was.ex[1]; if (d) out.push({ t: 'dead', snd: 'coin', say: `${name(d)} đã chết hẳn.` }); if (p.ex[2] > was.ex[2]) out.push({ t: 'alive', snd: 'gong', warn: true, say: 'Ăn sai cách rồi, đại tiên sống lại ở hàng 8!' }); if (!was.ex[0] && p.ex[0]) out.push({ t: 'head', snd: 'whoosh', say: 'Đầu Hổ Lực rơi rồi. Giữ được quân vừa ăn qua một nước thì hắn chết hẳn.' }); return out; },
      score: (p) => [0, 1, 2].filter((i) => p.ex[1] >> i & 1).length * 700 + (p.ex[0] ? 250 : 0) - p.ex[2] * 60, ends: { won: ['Diệt cả ba rồi!', 'Hổ, hươu và dê đều hiện nguyên hình'] },
    },
  },
  36: {
    fen: 'r1bqkbnr/ppp2ppp/8/8/3P1P2/8/2P3P1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Linh Cảm', hero: 'Đường Tăng', law: {}, goal: { type: 'own', moves: 12 }, task: 'Sau 12 nước, còn ít nhất một em bé', names: { d4: 'Bé trai', f4: 'Bé gái', f8: 'Linh Cảm', c1: 'Long Mã', f1: 'Sa Tăng', g1: 'Bát Giới' },
    power: { act: 'trade', name: 'Thế thân', word: 'thế thân cho', icon: 'swap', off: 'Thôi đổi', tip: 'Chọn Ngộ Không hoặc Bát Giới, rồi chọn em bé để đổi chỗ.', side: WHITE },
    story: 'Ở Trần Gia Trang, mỗi năm phải nộp một bé trai và một bé gái cho Linh Cảm Đại Vương. Ngộ Không và Bát Giới biến thành hai đứa trẻ để thế chỗ.', quote: 'Tôi biến được mặt con bé, còn cái bụng thì chịu.', by: 'Bát Giới',
    rule: ['Thế thân', 'Hai Tốt ở d4 và f4 là hai em bé, không đi được. Tượng Đen ở f8 là Linh Cảm, khi nhắm vào em bé thì xuyên qua mọi quân cản. Hai lần trong ván, bạn đổi chỗ Ngộ Không hoặc Bát Giới với một em bé thay nước đi. Ăn được Linh Cảm cũng là một cách giữ các em.'],
    third: { text: 'Cả hai em cùng sống', done: (g) => alive(g.pos, 0) && alive(g.pos, 1), lost: (g) => !alive(g.pos, 0) || !alive(g.pos, 1) },
    own: {
      track: ['d4', 'f4', 'f8', 'g1'], trade: true, expire: 1, init(p) { p.ex[0] = 2; }, ban: (p, m) => m.white && (m.from === p.who(0) || m.from === p.who(1)), charges: (p) => p.ex[0],
      powers: (p) => [p.monkey, p.who(3)].filter((s) => s !== NONE).flatMap((a) => [0, 1].filter((i) => alive(p, i)).map((i) => [a, p.who(i)])), cast(p) { p.ex[0]--; },
      more(p, out, n) { const b = p.who(2); if (p.side !== BLACK || b === NONE) return n; for (const d of DIAGONAL) { let blocked = false; for (let s = b + d; on(s); s += d) { if (blocked && (s === p.who(0) || s === p.who(1))) out[n++] = enc(b, s, p.board[b], p.board[s], 0, 0); if (p.board[s]) blocked = true; } } return n; },
      fault: (p) => (!alive(p, 0) && !alive(p, 1) ? 'lost' : ''), judge: (p) => (!alive(p, 0) && !alive(p, 1) ? -1 : 0),
      view(p) { const b = p.who(2); const aim = b === NONE ? [] : [0, 1].filter((i) => alive(p, i) && DIAGONAL.some((d) => { for (let s = b + d; on(s); s += d) if (s === p.who(i)) return true; return false; })).map((i) => p.who(i)); return { cells: aim.map((s) => ({ sq: s, look: 'ring', color: '#ff5a4a' })), line: `Giữ các em thêm ${p.movesLeft} nước${aim.length ? `. Linh Cảm đang nhắm vào ${aim.map(at).join(', ')}` : ''}` }; },
      tell(p, was) { const out = []; for (const i of [0, 1]) if (was.ex[X.TRACK + i] && !alive(p, i)) out.push({ t: 'baby', snd: 'error', warn: true, say: `Mất ${['bé trai', 'bé gái'][i]} rồi!` }); return out; },
      score: (p) => (Number(alive(p, 0)) + Number(alive(p, 1))) * 330 + p.ex[0] * 30, ends: { won: ['Trời đã sáng!', 'Linh Cảm bỏ về sông'], lost: ['Không giữ được', 'Linh Cảm đã bắt cả hai em bé'] },
    },
  },
};
