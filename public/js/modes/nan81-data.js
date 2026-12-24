// Kịch bản của chế độ 81 nạn: tên chín chương, tên 81 màn và dữ liệu của những màn đã chơi được.
// Thêm màn mới: điền vào LEVELS.
// goal: rank (Vua tới hàng), drift (Vua trôi tới ô), survive (cầm cự), catch (ăn quân được đánh dấu), mate (chiếu hết), bring (mang vật về sát Vua), cross (đủ quân qua sông); moves là hạn nước.
// law: các luật lạ mà modes/nan81.js và modes/nan81-effects.js hiểu; marks là ô lúc đầu của quân được theo dõi. names: nhãn tên trên đầu quân, theo ô lúc đầu. third: sao thử thách (done: đã đạt, lost: chắc chắn không đạt nữa).
import { WHITE, BLACK, KNIGHT, ROOK, QUEEN } from '../chess/core.js';

export const CHAPTERS = [
  { name: 'Kiếp trước và lên đường', levels: ['Kim Thiền bị đày', 'Vừa ra đời suýt bị giết', 'Đầy tháng bị thả trôi sông', 'Tìm cha mẹ, báo oan', 'Ra khỏi thành gặp hổ', 'Rơi xuống hố, mất tùy tùng', 'Núi Song Xoa', 'Núi Lưỡng Giới', 'Khe sâu đổi ngựa'] },
  { name: 'Thu nhận đồ đệ', levels: ['Đêm bị lửa đốt', 'Mất áo cà sa', 'Thu phục Bát Giới', 'Yêu quái Hoàng Phong cản đường', 'Cầu Linh Cát Bồ Tát', 'Khó qua sông Lưu Sa', 'Thu nhận Sa Tăng', 'Tứ Thánh hiển hóa', 'Quán Ngũ Trang'] },
  { name: 'Thầy trò nghi ngờ nhau', levels: ['Khó cứu sống cây nhân sâm', 'Đuổi Ngộ Không', 'Lạc nhau ở rừng Hắc Tùng', 'Đưa thư đến nước Bảo Tượng', 'Đường Tăng hóa hổ ở điện Kim Loan', 'Gặp ma ở núi Bình Đỉnh', 'Bị treo ở động Liên Hoa', 'Cứu vua nước Ô Kê', 'Bị ma giả dạng'] },
  { name: 'Lửa và nước', levels: ['Gặp yêu quái ở Hiệu Sơn', 'Gió cuốn mất thánh tăng', 'Ngộ Không bị hại', 'Mời Bồ Tát hàng yêu', 'Chìm ở sông Hắc Thủy', 'Sư bị bắt kéo xe ở nước Xa Trì', 'Đánh cược thắng thua', 'Trừ đạo sĩ, chấn hưng nhà Phật', 'Gặp sông lớn chắn đường'] },
  { name: 'Vòng thép và tình kiếp', levels: ['Rơi xuống sông Thông Thiên', 'Quan Âm giỏ cá hiện thân', 'Gặp quái ở núi Kim Đâu', 'Thần tiên khắp trời khó hàng phục', 'Hỏi Phật về gốc gác yêu quái', 'Uống nước bị trúng độc', 'Nước Tây Lương giữ lại kết hôn', 'Chịu khổ ở động Tỳ Bà', 'Lại đuổi Ngộ Không'] },
  { name: 'Thật giả khó phân', levels: ['Khó phân biệt khỉ thật giả', 'Hỏa Diệm Sơn chắn đường', 'Mượn quạt Ba Tiêu', 'Bắt trói Ngưu Ma Vương', 'Quét tháp ở nước Tế Trại', 'Lấy lại báu vật, cứu sư', 'Ngâm thơ ở rừng gai', 'Gặp nạn ở Tiểu Lôi Âm', 'Các thiên thần bị vây khốn'] },
  { name: 'Sư Đà Lĩnh', levels: ['Đường uế Hi Thị cản lối', 'Chữa bệnh ở nước Chu Tử', 'Cứu người bệnh tật', 'Hàng yêu, cứu hoàng hậu', 'Bị thất tình mê hoặc', 'Bị quái nhiều mắt làm hại', 'Sư Đà chắn đường', 'Ba ma đầu chia ba sắc', 'Gặp nạn trong thành'] },
  { name: 'Lòng người và lòng yêu', levels: ['Mời Phật thu ma', 'Cứu trẻ em ở nước Tỳ Khưu', 'Phân biệt thật và tà', 'Cứu yêu quái ở rừng tùng', 'Ốm nằm trong phòng chùa', 'Bị nhốt ở động Không Đáy', 'Khó qua nước Diệt Pháp', 'Gặp ma ở núi Ẩn Vụ', 'Cầu mưa ở quận Phụng Tiên'] },
  { name: 'Đến Linh Sơn và trở về', levels: ['Mất binh khí', 'Yêu quái mở hội mừng đinh ba', 'Gặp nạn ở núi Trúc Tiết', 'Chịu khổ ở động Huyền Anh', 'Đuổi bắt tê giác', 'Nước Thiên Trúc kén rể', 'Bị giam ở phủ Đồng Đài', 'Thoát xác ở bến Lăng Vân', 'Rùa già ở sông Thông Thiên'] },
];
export const TOTAL = 81;
export const nameOf = (id) => CHAPTERS[Math.floor((id - 1) / 9)].levels[(id - 1) % 9];
export const chapterOf = (id) => Math.floor((id - 1) / 9) + 1;

const whiteMoves = (g) => g.history.filter((m) => m.color === WHITE).length;
const events = (g, t) => g.history.reduce((n, m) => n + m.events.filter((e) => e.t === t).length, 0);
const taken = (g, by, type = 0) => g.history.some((m) => m.color === by && m.captured && (!type || m.captured === type));
const checkedAbove = (g) => g.history.some((m) => m.color === BLACK && m.check && m.state.king >> 4 >= 4);
const fell = (g, t, color) => g.history.reduce((n, m) => n + m.events.filter((e) => e.t === t && e.side === color).length, 0);
const count = (g, color, type) => g.pieces().filter((p) => p.color === color && p.type === type).length;

const pigTied = (g) => g.history.some((m) => m.events.some((e) => e.t === 'tied' && e.pig));
const monkeySucked = (g) => g.history.some((m) => m.events.some((e) => e.t === 'suck' && e.type === QUEEN));

export const LEVELS = {
  1: {
    fen: '4K3/8/8/8/2n5/7k/8/8 w - - 0 1', ai: 1, foe: 'Lính canh trời', hero: 'Kim Thiền', law: {},
    goal: { type: 'rank', rank: 0, moves: 12 }, task: 'Đưa Kim Thiền về hàng 1 trong 12 nước',
    story: 'Kim Thiền Tử, đồ đệ thứ hai của Phật Tổ, lơ đãng khi nghe giảng nên bị đày xuống trần.',
    quote: 'Con chỉ chợp mắt một lát, mà đường về dài mười kiếp.', by: 'Kim Thiền',
    rule: ['Đi ngược', 'Bạn chỉ có Vua, và phải đi từ hàng 8 xuống hàng 1. Mã Đen canh đường, Vua không được bước vào ô nó đang ngắm.'],
    third: { text: 'Tới nơi trong 8 nước', done: (g) => whiteMoves(g) <= 8, lost: (g) => !g.ended && whiteMoves(g) >= 8 },
  },
  2: {
    fen: 'rn2k1n1/8/8/8/8/8/3PPP2/3QKB2 w - - 0 1', ai: 1, foe: 'Lưu Hồng', hero: 'Đứa bé', law: { still: true },
    goal: { type: 'survive', moves: 8 }, task: 'Giữ đứa bé sống qua 8 nước', names: { e1: 'Đứa bé', d1: 'Ân Ôn Kiều', a8: 'Lưu Hồng' },
    story: 'Lưu Hồng giết cha, chiếm chức, rồi muốn giết luôn đứa bé mới sinh. Mẹ là Ân Ôn Kiều tìm cách giữ con.',
    quote: 'Đợi đến sáng mai. Chỉ một đêm nữa thôi.', by: 'Ân Ôn Kiều',
    rule: ['Đứa bé chưa biết đi', 'Vua không tự đi được. Bị chiếu thì phải chặn đường hoặc ăn quân đang chiếu. Hậu ở màn này là người mẹ.'],
    third: { text: 'Ăn được Lưu Hồng (Xe Đen)', done: (g) => taken(g, WHITE, ROOK) },
  },
  3: {
    fen: '4k1n1/2p2p2/8/8/K7/8/1P3P2/3R1N2 w - - 0 1', ai: 1, foe: 'Sóng dữ', hero: 'Chiếc bè', law: { still: true, drift: true, river: [3] },
    goal: { type: 'drift', at: 0x37, moves: 16 }, task: 'Để bè trôi tới h4 trong 16 nước', names: { a4: 'Đứa bé', d1: 'Dân chài', f1: 'Dân chài' },
    story: 'Người mẹ đặt con lên tấm ván cùng bức huyết thư rồi thả xuôi dòng. Sư Pháp Minh ở chùa Kim Sơn sẽ vớt được đứa bé.',
    quote: 'Nước ơi, đưa con ta tới nơi có tiếng chuông.', by: 'Ân Ôn Kiều',
    rule: ['Tấm ván trôi', 'Hàng 4 là sông. Bạn không điều khiển Vua: sau mỗi nước, bè tự trôi 1 ô sang phải. Ô trước có quân hoặc đang bị Đen ngắm thì bè dừng lại chờ. Hãy dùng Xe, Mã và Tốt dọn đường. Chỉ Mã và Tượng dừng được trên mặt sông trống.'],
    third: { text: 'Bè không phải dừng quá 2 lần', done: (g) => events(g, 'stop') <= 2, lost: (g) => events(g, 'stop') > 2 },
  },
  4: {
    fen: '2n1k1n1/ppp2ppp/8/4n3/8/8/PPP2PPP/R3KB1R w - - 0 1', ai: 1, foe: 'Phủ Giang Châu', hero: 'Giang Lưu', law: { suspects: ['c8', 'e5', 'g8'], letters: 2 },
    goal: { type: 'catch' }, task: 'Ăn đúng Lưu Hồng', names: { e1: 'Giang Lưu' }, noHint: true, power: { act: 'read', name: 'Huyết thư', word: 'đọc huyết thư', icon: 'letter', off: 'Cất thư', tip: 'Chọn Mã Đen đang sáng tím để đọc tên nó.', side: WHITE },
    story: 'Mười tám tuổi, Giang Lưu cầm huyết thư đi tìm mẹ. Ông ngoại là thừa tướng Ân Khai Sơn đem quân tới, nhưng Lưu Hồng lẫn giữa đám quan lại.',
    quote: 'Máu mẹ viết tên hắn. Con chỉ cần đọc cho đúng.', by: 'Giang Lưu',
    rule: ['Huyết thư', 'Ba Mã Đen giống hệt nhau, một con là Lưu Hồng. Hai lần trong ván, thay cho nước đi, bạn đọc thư để lật mặt một Mã đang bị quân mình ngắm. Ăn nhầm cả hai người vô tội thì thua.'],
    third: { text: 'Không ăn nhầm ai', done: (g) => !events(g, 'wrong'), lost: (g) => events(g, 'wrong') > 0 },
  },
  5: {
    fen: '3k3r/3pp3/8/8/8/8/3PP1P1/3NK3 w - - 0 1', ai: 1, foe: 'Rừng đêm', hero: 'Đường Tăng', law: { tiger: true },
    goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { h8: 'Hổ' },
    story: 'Vừa rời Trường An, thầy trò đi trong đêm và lọt vào vùng của hổ.',
    quote: 'Đi sát vào nhau. Hổ chỉ vồ kẻ đi lẻ.', by: 'người theo hầu',
    rule: ['Hổ sợ đông', 'Xe Đen là hổ. Nó không ăn được quân Trắng nào đang được quân khác bảo vệ, và không chiếu được Đường Tăng khi có quân Trắng đứng sát bên thầy.'],
    third: { text: 'Không mất quân nào', done: (g) => !taken(g, BLACK), lost: (g) => taken(g, BLACK) },
  },
  6: {
    fen: '8/2r1k1b1/6n1/8/8/3K4/2N1N3/8 w - - 0 1', ai: 1, foe: 'Ba yêu dưới hố', hero: 'Đường Tăng', law: { pit: true, letters: 2 },
    goal: { type: 'survive', moves: 10 }, task: 'Sống sót qua 10 nước', names: { c7: 'Hổ', g7: 'Gấu', g6: 'Trâu', c2: 'Tùy tùng', e2: 'Tùy tùng' }, power: { act: 'swap', name: 'Thế mạng', word: 'thế mạng', icon: 'heart', off: 'Thôi', tip: 'Chọn tùy tùng ở lại, rồi chọn ô tím cho Đường Tăng.', side: WHITE },
    story: 'Cả đoàn sập hố. Dần tướng quân, Hùng Sơn Quân và Đặc Xử Sĩ ăn thịt hai người theo hầu. Thái Bạch Kim Tinh tới cứu lúc trời sáng.',
    quote: 'Hai người ấy đi theo ta, mà ta không giữ nổi họ.', by: 'Đường Tăng',
    rule: ['Thế mạng', 'Hố là vùng từ b2 tới g7, vành ngoài là đá, không ai ra được. Hai lần trong ván, thay cho nước đi, bạn bỏ một tùy tùng khỏi bàn để Đường Tăng sang một ô trống bất kỳ không bị ngắm. Bấm Thế mạng, chọn tùy tùng, rồi chọn ô.'],
    third: { text: 'Còn sống ít nhất một tùy tùng', done: (g) => count(g, WHITE, KNIGHT) > 0, lost: (g) => !count(g, WHITE, KNIGHT) },
  },
  7: {
    fen: '4k3/2p2p2/1b6/6n1/8/8/3PP3/R2NK3 w - - 0 1', ai: 1, foe: 'Thú núi Song Xoa', hero: 'Đường Tăng', law: { border: 3 },
    goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { a1: 'Lưu Bá Khâm' },
    story: 'Thợ săn Lưu Bá Khâm cứu Đường Tăng khỏi thú dữ và đưa tới chân núi. Qua ranh giới thì ông không đi tiếp được.',
    quote: 'Bên kia không phải đất của tôi. Thầy phải tự đi thôi.', by: 'Lưu Bá Khâm',
    rule: ['Người đưa đường có ranh giới', 'Xe Trắng là Lưu Bá Khâm. Ông không qua khỏi hàng 4, tầm đánh cũng dừng ở hàng 4. Hãy dùng ông dọn nửa bàn dưới, nửa còn lại Đường Tăng phải tự đi.'],
    third: { text: 'Không bị chiếu lần nào ở nửa bàn trên', done: (g) => !checkedAbove(g), lost: checkedAbove },
  },
  8: {
    fen: '1n3rk1/5ppp/8/3Q4/8/8/PPP5/4K3 w - - 0 1', ai: 1, foe: 'Yêu quái giữ núi', hero: 'Đường Tăng', law: { sealed: true },
    goal: { type: 'mate' }, task: 'Chiếu hết Vua Đen',
    story: 'Dưới chân núi có con khỉ đá bị đè năm trăm năm, chờ người gỡ lá bùa sáu chữ.',
    quote: 'Sư phụ! Sao giờ này thầy mới tới?', by: 'Ngộ Không',
    rule: ['Gỡ bùa', 'Ngộ Không (Hậu ở d5) bị núi đè: không đi được, không chiếu được, cũng không ai ăn được. Đưa Đường Tăng đến ô sát bên thì bùa rơi, núi nổ và Ngộ Không đi lại như Hậu thường.'],
    third: { text: 'Chiếu hết bằng chính Ngộ Không', done: (g) => g.history.at(-1)?.to === g.pos.monkey },
  },
  9: {
    fen: '3k4/2pp1pp1/8/3n4/8/8/2PPP3/3QK3 w - - 0 1', ai: 1, foe: 'Khe Ưng Sầu', hero: 'Đường Tăng', law: { river: [3, 4], suspects: ['d5'], dive: true },
    goal: { type: 'catch' }, task: 'Ăn Bạch Long để thu phục', names: { d5: 'Bạch Long' }, reward: 'Bạch Long Mã sẽ vào đội từ màn 10.',
    story: 'Rồng trắng ở Khe Ưng Sầu nuốt mất ngựa của Đường Tăng rồi trốn dưới nước.',
    quote: 'Trả ngựa đây! Không trả thì ta khuấy cạn cái khe này.', by: 'Ngộ Không',
    rule: ['Trùm lặn', 'Hàng 4 và 5 là sông, chỉ Mã và Tượng dừng được trên ô sông trống. Mã Đen là Bạch Long, chỉ bơi trong sông. Nước chẵn nó lặn, không ai ăn được. Nước lẻ nó nổi lên: phải canh đúng nhịp.'],
    third: { text: 'Thu phục trong 9 nước', done: (g) => whiteMoves(g) <= 9, lost: (g) => !g.ended && whiteMoves(g) >= 9 },
  },
  10: {
    fen: '1n1rk1n1/1pp2pp1/8/8/8/8/1PP2PP1/3QKN2 w - - 0 1', ai: 2, foe: 'Kim Trì trưởng lão', hero: 'Đường Tăng', law: { fire: true },
    goal: { type: 'survive', moves: 10 }, task: 'Sống sót qua 10 nước trong đám cháy',
    story: 'Sư già Kim Trì ở Quan Âm viện mê tấm cà sa nên sai người phóng hỏa. Ngộ Không mượn lồng tránh lửa che cho thầy, rồi thổi gió cho lửa cháy ngược.',
    quote: 'Thầy cứ ngủ. Nhà này cháy, chỗ thầy nằm thì không.', by: 'Ngộ Không',
    rule: ['Lửa khép dần', 'Cột a và h cháy sau nước 3, cột b và g sau nước 6, cột c và f sau nước 9. Quân hai bên còn đứng ở đó đều bị thiêu, không ai bước vào được. Ngộ Không không sợ lửa, và ô sát Ngộ Không thì không cháy. Đường Tăng bị lửa bén tới là thua, Vua Đen bị lửa bén tới là bạn thắng.'],
    third: { text: 'Ít nhất 3 quân Đen bị lửa thiêu', done: (g) => fell(g, 'burn', BLACK) >= 3 },
  },
  11: {
    fen: '1nkr4/ppp2p2/8/8/4b3/8/3PPP2/3QK1N1 w - - 0 1', ai: 2, foe: 'Hắc Hùng tinh', hero: 'Đường Tăng', law: { robe: true, marks: ['d8'] },
    goal: { type: 'bring' }, task: 'Mang cà sa về sát Đường Tăng',
    story: 'Trong lúc cháy, Hắc Hùng tinh ở núi Hắc Phong tiện tay cuỗm mất cà sa.',
    quote: 'Chữa cháy thì không chữa, lại đi hôi của!', by: 'Ngộ Không',
    rule: ['Vật mang theo', 'Quân có nhãn Cà sa (lúc đầu là Xe Đen ở d8) đang khoác áo. Ai ăn quân đó thì mang áo tiếp. Đưa quân Trắng đang mang cà sa về đứng sát Đường Tăng là thắng. Nếu Đen ăn lại quân đó thì áo lại đổi chủ.'],
    third: { text: 'Cà sa không bị cướp lại lần nào', done: (g) => !events(g, 'steal'), lost: (g) => events(g, 'steal') > 0 },
  },
  12: {
    fen: '1r2k1n1/1pp2pp1/8/8/8/8/2P2PP1/1N1QK3 w - - 0 1', ai: 2, foe: 'Cao Lão Trang', hero: 'Đường Tăng', law: { disguise: true, lives: 2, marks: ['b8'] },
    goal: { type: 'catch' }, task: 'Ăn Bát Giới hai lần', names: { b8: 'Bát Giới' }, reward: 'Bát Giới vào đội từ màn 13.',
    story: 'Ở Cao Lão Trang, Ngộ Không giả làm cô Thúy Lan ngồi trong phòng chờ chàng rể mặt heo.',
    quote: 'Mình à, sao hôm nay tay mình nặng thế?', by: 'Trư Cương Liệp',
    rule: ['Cải trang', 'Đen không được ăn Ngộ Không cho tới khi Ngộ Không ăn quân hoặc chiếu lần đầu. Hãy xếp xong thế trận rồi mới lộ mặt. Xe Đen là Bát Giới, có 2 mạng: bị ăn lần đầu thì hiện lại ở góc h8.'],
    third: { text: 'Lộ mặt bằng cú ăn đúng Bát Giới', done: (g) => g.history.some((m) => m.events.some((e) => e.t === 'unmask' && e.hit)), lost: (g) => g.history.some((m) => m.events.some((e) => e.t === 'unmask' && !e.hit)) },
  },
  13: {
    fen: 'r1b1kbn1/ppp2ppp/8/8/8/8/2PPPPP1/2NQK1R1 w - - 0 1', ai: 2, foe: 'Hoàng Phong quái', hero: 'Đường Tăng', law: { wind: true },
    goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { g1: 'Bát Giới' },
    story: 'Hoàng Phong quái thổi Tam Muội thần phong, trời đất tối sầm, Ngộ Không cay xè cả mắt.',
    quote: 'Gió này không phải gió trời!', by: 'Ngộ Không',
    rule: ['Gió ngược', 'Cứ 3 nước, gió đẩy mọi quân Trắng lùi 1 ô nếu ô phía sau đang trống. Đường Tăng không bị đẩy, Tốt không lùi xuống hàng 1. Quân tựa lưng vào nhau thì đứng vững.'],
    third: { text: 'Tới đích trước cơn gió thứ 8', done: (g) => events(g, 'gust') < 8, lost: (g) => events(g, 'gust') >= 8 },
  },
  14: {
    fen: '1k1q3r/1pp2ppp/5n2/8/8/8/2PPPPP1/2N1KQ1R w - - 0 1', ai: 2, foe: 'Hoàng Phong quái', hero: 'Đường Tăng', law: { wind: true, invite: 'h5', marks: ['d8'] },
    goal: { type: 'catch' }, task: 'Ăn Hoàng Phong quái', names: { d8: 'Hoàng Phong', h1: 'Bát Giới' },
    story: 'Chỉ Linh Cát Bồ Tát có Định Phong đan và gậy Phi Long trị được con chuột lông vàng này.',
    quote: 'Nó ăn vụng dầu đèn của Phật. Ta biết nó từ lâu.', by: 'Linh Cát',
    rule: ['Mời người giúp', 'Hậu Đen là Hoàng Phong, chỉ quanh quẩn từ hàng 5 trở lên. Lúc đầu không ai ăn được hắn, và gió vẫn thổi 3 nước một lần. Đưa Ngộ Không (Hậu Trắng) tới h5 để mời Linh Cát: gió tắt hẳn, Hoàng Phong đứng im 3 nước và từ đó ăn được. Mất Ngộ Không trước khi mời được thì thua.'],
    third: { text: 'Ăn Hoàng Phong khi nó còn đứng im', done: (g) => !events(g, 'loose'), lost: (g) => events(g, 'loose') > 0 },
  },
  15: {
    fen: 'r2k3r/ppp2ppp/3b4/8/8/2PP1P2/3QK1P1/2N3R1 w - - 0 1', ai: 2, foe: 'Sông Lưu Sa', hero: 'Đường Tăng', law: { weak: [3, 4] },
    goal: { type: 'cross', rank: 5, need: 3 }, task: 'Đưa 3 quân lên hàng 6 trở lên', names: { g1: 'Bát Giới', c1: 'Long Mã' },
    story: 'Sông rộng tám trăm dặm, lông ngỗng cũng chìm. Dưới đáy có kẻ đeo chuỗi chín đầu lâu.',
    quote: 'Lão Trư đánh dưới nước, còn anh thì đứng trên bờ mà ngó!', by: 'Bát Giới',
    rule: ['Nước yếu', 'Hàng 4 và 5 là nước yếu. Quân nào xuống nước thì lượt sau của bên mình phải đi tiếp chính quân đó, không thì nó chìm. Chỉ Long Mã đứng yên dưới nước được. Đường Tăng chìm là thua. Cần 3 quân Trắng cùng có mặt ở hàng 6 trở lên, tính cả Tốt và Đường Tăng.'],
    third: { text: 'Không quân nào của bạn bị chìm', done: (g) => !fell(g, 'sink', WHITE), lost: (g) => fell(g, 'sink', WHITE) > 0 },
  },
  16: {
    fen: 'r1k3n1/pp3ppr/8/3b4/8/8/2PP1PP1/2NQK1R1 w - - 0 1', ai: 2, foe: 'Bờ Lưu Sa', hero: 'Đường Tăng', law: { river: [3, 4], friend: true, letters: 3, marks: ['d5'] },
    goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { d5: 'Sa Tăng', g1: 'Bát Giới' }, reward: 'Sa Tăng vào đội từ màn 17.', power: { act: 'raft', name: 'Ghép bè', word: 'ghép bè', icon: 'raft', off: 'Cất bè', tip: 'Chọn một ô sông đang sáng tím để đặt bè.', side: WHITE },
    story: 'Mộc Tra gọi tên Ngộ Tịnh. Chín đầu lâu kết thành bè, Đường Tăng bước qua sông mà chân không ướt.',
    quote: 'Đệ tử chờ người thỉnh kinh, vậy mà suýt đánh nhầm.', by: 'Sa Tăng',
    rule: ['Ghép bè', 'Hàng 4 và 5 là sông, chỉ Mã và Tượng dừng được trên ô sông trống. Ba lần trong ván, thay cho nước đi, bạn đặt một ô bè, quân nào cũng đứng được trên bè. Khi Đường Tăng bước lên bè lần đầu, Sa Tăng (Tượng Đen) về phe bạn. Lỡ ăn Sa Tăng thì thua.'],
    third: { text: 'Chỉ dùng 2 ô bè', done: (g) => events(g, 'raft') <= 2, lost: (g) => events(g, 'raft') > 2 },
  },
  17: {
    fen: 'r3k2r/1bp1p1b1/8/1n4n1/8/8/2PPPPP1/1RNQKB2 w - - 0 1', ai: 2, foe: 'Nhà mẹ góa', hero: 'Đường Tăng', law: { statues: ['b7', 'g7', 'b5', 'g5'], marks: ['b1'] },
    goal: { type: 'rank', rank: 7 }, task: 'Đưa Đường Tăng lên hàng 8', names: { b7: 'Mẹ góa', g7: 'Chân Chân', b5: 'Ái Ái', g5: 'Liên Liên', b1: 'Bát Giới' },
    story: 'Bốn vị Bồ Tát hóa thành bà mẹ góa và ba cô con gái để thử lòng. Chỉ Bát Giới xin ở lại làm rể.',
    quote: 'Mẹ ơi, trói chặt quá! Con không cưới nữa!', by: 'Bát Giới',
    rule: ['Mồi không được ăn', 'Bốn người ở b7, g7, b5, g5 đứng yên và không đánh ai. Quân Trắng nào ăn một người thì bị trói tới hết màn: không đi, không đánh được nữa. Riêng Bát Giới (Xe b1) yếu lòng: hết lượt của bạn mà còn nhìn thẳng vào một người là bị trói luôn. Ngay lúc này anh ta đang nhìn cô ở b5.'],
    third: { text: 'Bát Giới không bị trói', done: (g) => !pigTied(g), lost: pigTied },
  },
  18: {
    fen: '4k1nr/pp3ppp/2n5/8/8/8/2PPPPP1/2NQKBR1 w - - 0 1', ai: 2, foe: 'Trấn Nguyên Tử', hero: 'Đường Tăng', law: { sleeve: true },
    goal: { type: 'rank', rank: 7, moves: 32 }, task: 'Đưa Đường Tăng lên hàng 8 trong 32 nước', names: { g1: 'Bát Giới', f1: 'Sa Tăng' },
    story: 'Ba anh em ăn trộm quả nhân sâm rồi xô đổ cây. Trấn Nguyên Tử chỉ phất tay áo là gói gọn cả đoàn.',
    quote: 'Chạy đi. Chạy xa bao nhiêu cũng vẫn nằm trong tay áo ta.', by: 'Trấn Nguyên Tử',
    rule: ['Tay áo càn khôn', 'Cứ 4 nước, tay áo hút quân Trắng đang đứng cao nhất, trừ Đường Tăng. Bằng nhau thì hút quân ở cột trái hơn. Quân bị hút trở lại hàng 1 sau 3 nước, Tốt thì về hàng 2. Hãy cho một quân ít quan trọng lên trước để hứng.'],
    third: { text: 'Ngộ Không không bị hút lần nào', done: (g) => !monkeySucked(g), lost: monkeySucked },
  },
};
export const PLAYABLE = Object.keys(LEVELS).map(Number);
