// Dữ liệu hiển thị: mô tả bối cảnh, thời gian thi đấu, ván kinh điển.
export const THEMES = ['cotrang', 'tayduky', 'truyentranh', 'sieuanhhung', 'khoi', 'neon', 'codien'];
export const ARENA = {
  codien: { name: 'Cổ điển', about: 'Thư phòng đêm, quân cẩm thạch trên bàn gỗ' },
  cotrang: { name: 'Cổ trang', about: 'Thủy đình giữa hồ sen lúc chạng vạng' },
  tayduky: { name: 'Tây Du Ký', about: 'Đỉnh núi giữa biển mây, xa có chùa và cổng trời' },
  truyentranh: { name: 'Truyện tranh', about: 'Bàn cờ nằm ngay trên trang truyện đang mở' },
  sieuanhhung: { name: 'Siêu anh hùng', about: 'Sân thượng cao nhất thành phố về đêm' },
  khoi: { name: 'Thế giới khối', about: 'Đồng cỏ xếp bằng khối vuông' },
  neon: { name: 'Neon', about: 'Lưới sáng và mặt trời tím của phòng máy xưa' },
};
export const SETNAME = { codien: 'Staunton', cotrang: 'Đại Việt', tayduky: 'Thỉnh kinh và yêu quái', truyentranh: 'Ninja và phù thủy', sieuanhhung: 'Anh hùng, ác nhân', khoi: 'Thợ mỏ, xác sống', neon: 'Khối ba chiều' };
export const PIECE = { 1: 'Tốt', 2: 'Mã', 3: 'Tượng', 4: 'Xe', 5: 'Hậu', 6: 'Vua' };
export const SIDE = ['Trắng', 'Đen'];

export const TIMES = [
  { value: 'none', label: 'Không giờ', note: 'thong thả' }, { value: '1+0', label: '1 phút', note: 'siêu chớp' }, { value: '3+2', label: '3 phút', note: '+2 giây' }, { value: '5+0', label: '5 phút', note: 'cờ chớp' },
  { value: '10+0', label: '10 phút', note: 'cờ nhanh' }, { value: '15+10', label: '15 phút', note: '+10 giây' }, { value: '30+0', label: '30 phút', note: 'cờ chậm' },
];
export const parseTime = (v) => { const m = /^(\d+)\+(\d+)$/.exec(v ?? ''); return m ? { base: m[1] * 60000, inc: m[2] * 1000 } : null; };
export const timeName = (v) => { const t = parseTime(v); return t ? `${t.base / 60000} phút${t.inc ? ` +${t.inc / 1000} giây` : ''}` : 'Không giờ'; };

// Các ván nổi tiếng trong lịch sử, dùng cho màn chào và mục xem lại.
export const FAMOUS = [
  { id: 'bat-tu', name: 'Ván cờ Bất tử', white: 'Adolf Anderssen', black: 'Lionel Kieseritzky', year: 1851, place: 'London', result: '1-0', note: 'Trắng thí cả hai xe lẫn hậu rồi chiếu hết bằng ba quân nhẹ.', san: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#' },
  { id: 'nha-hat', name: 'Ván cờ Nhà hát', white: 'Paul Morphy', black: 'Công tước Brunswick và Bá tước Isouard', year: 1858, place: 'Paris', result: '1-0', note: 'Bài học kinh điển về phát triển quân, chơi ngay trong khán phòng nhà hát.', san: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#' },
  { id: 'thuong-xanh', name: 'Ván cờ Thường xanh', white: 'Adolf Anderssen', black: 'Jean Dufresne', year: 1852, place: 'Berlin', result: '1-0', note: 'Đen chỉ còn một nước là thắng, Trắng thí hậu để chiếu hết trước.', san: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#' },
  { id: 'the-ky', name: 'Ván cờ Thế kỷ', white: 'Donald Byrne', black: 'Bobby Fischer', year: 1956, place: 'New York', result: '0-1', note: 'Fischer 13 tuổi bỏ hậu ở nước 17 rồi chiếu hết bằng xe, mã và hai tượng.', san: 'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#' },
  { id: 'kasparov', name: 'Kiệt tác Wijk aan Zee', white: 'Garry Kasparov', black: 'Veselin Topalov', year: 1999, place: 'Wijk aan Zee', result: '1-0', note: 'Kasparov thí hai xe để kéo vua đen đi dọc cả bàn cờ.', san: 'e4 d6 d4 Nf6 Nc3 g6 Be3 Bg7 Qd2 c6 f3 b5 Nge2 Nbd7 Bh6 Bxh6 Qxh6 Bb7 a3 e5 O-O-O Qe7 Kb1 a6 Nc1 O-O-O Nb3 exd4 Rxd4 c5 Rd1 Nb6 g3 Kb8 Na5 Ba8 Bh3 d5 Qf4+ Ka7 Rhe1 d4 Nd5 Nbxd5 exd5 Qd6 Rxd4 cxd4 Re7+ Kb6 Qxd4+ Kxa5 b4+ Ka4 Qc3 Qxd5 Ra7 Bb7 Rxb7 Qc4 Qxf6 Kxa3 Qxa6+ Kxb4 c3+ Kxc3 Qa1+ Kd2 Qb2+ Kd1 Bf1 Rd2 Rd7 Rxd7 Bxc4 bxc4 Qxh8 Rd3 Qa8 c3 Qa4+ Ke1 f4 f5 Kc1 Rd2 Qa7' },
];
