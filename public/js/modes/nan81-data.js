// Kịch bản của chế độ 81 nạn: tên chín chương, tên 81 màn và dữ liệu của những màn đã chơi được.
// Thêm màn mới: điền vào LEVELS.
// goal: rank (Vua tới hàng), drift (Vua trôi tới ô), survive (cầm cự), catch (ăn quân được đánh dấu), mate (chiếu hết); moves là hạn nước.
// law: các luật lạ mà modes/nan81.js hiểu. names: nhãn tên trên đầu quân, theo ô lúc đầu. third: sao thử thách (done: đã đạt, lost: chắc chắn không đạt nữa).
import { WHITE, BLACK, KNIGHT, ROOK } from '../chess/core.js';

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
const count = (g, color, type) => g.pieces().filter((p) => p.color === color && p.type === type).length;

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
};
export const PLAYABLE = Object.keys(LEVELS).map(Number);
