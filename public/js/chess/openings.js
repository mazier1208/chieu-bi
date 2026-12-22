// Tên khai cuộc và các biến chính. Vừa để hiển thị tên khai cuộc, vừa làm sách khai cuộc cho máy.
import { Game } from './game.js';

const LINES = `
Khai cuộc Tốt Vua|e4
Khai cuộc Tốt Hậu|d4
Khai cuộc Anh|c4
Khai cuộc Réti|Nf3
Khai cuộc Bird|f4
Khai cuộc Larsen|b3
Khai cuộc Ý|e4 e5 Nf3 Nc6 Bc4
Khai cuộc Ý, biến Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O
Khai cuộc Ý, biến Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+
Gambit Evans|e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4
Phòng thủ hai Mã|e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6
Phòng thủ hai Mã, đòn Gan Rán|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Na5 Bb5+ c6
Khai cuộc Tây Ban Nha|e4 e5 Nf3 Nc6 Bb5
Khai cuộc Tây Ban Nha, biến Morphy|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O
Khai cuộc Tây Ban Nha, biến Đổi quân|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6
Khai cuộc Tây Ban Nha, phòng thủ Berlin|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6
Khai cuộc Scotland|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6
Khai cuộc Scotland|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Bc5 Be3 Qf6 c3
Khai cuộc bốn Mã|e4 e5 Nf3 Nc6 Nc3 Nf6 Bb5 Bb4 O-O O-O d3 d6
Phòng thủ Petrov|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3
Phòng thủ Philidor|e4 e5 Nf3 d6 d4 Nf6 Nc3 Nbd7 Bc4 Be7
Khai cuộc Vienna|e4 e5 Nc3 Nf6 f4 d5 fxe5 Nxe4
Gambit Vua|e4 e5 f4 exf4 Nf3 g5 h4 g4 Ne5
Gambit Vua, từ chối|e4 e5 f4 Bc5 Nf3 d6 c3
Khai cuộc Tượng|e4 e5 Bc4 Nf6 d3 c6 Nf3 d5
Phòng thủ Sicilia|e4 c5
Phòng thủ Sicilia, biến Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6
Phòng thủ Sicilia, biến Rồng|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O
Phòng thủ Sicilia, biến Sveshnikov|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6
Phòng thủ Sicilia, biến Taimanov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6 Nc3 Qc7 Be3 a6
Phòng thủ Sicilia, biến Alapin|e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6
Phòng thủ Sicilia, biến Kín|e4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 d3 d6
Phòng thủ Pháp|e4 e6 d4 d5
Phòng thủ Pháp, biến Winawer|e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3
Phòng thủ Pháp, biến Tiến|e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6
Phòng thủ Pháp, biến Tarrasch|e4 e6 d4 d5 Nd2 Nf6 e5 Nfd7 Bd3 c5 c3 Nc6
Phòng thủ Pháp, biến Đổi quân|e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6
Phòng thủ Caro-Kann|e4 c6 d4 d5
Phòng thủ Caro-Kann, biến Cổ điển|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6
Phòng thủ Caro-Kann, biến Tiến|e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5
Phòng thủ Scandinavia|e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 c6
Phòng thủ Alekhine|e4 Nf6 e5 Nd5 d4 d6 Nf3 Bg4
Phòng thủ Pirc|e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O
Phòng thủ Hiện đại|e4 g6 d4 Bg7 Nc3 d6
Gambit Hậu|d4 d5 c4
Gambit Hậu, chấp nhận|d4 d5 c4 dxc4 Nf3 Nf6 e3 e6 Bxc4 c5
Gambit Hậu, từ chối|d4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3
Phòng thủ Slav|d4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5
Phòng thủ Bán Slav|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6 e3 Nbd7
Hệ thống London|d4 d5 Bf4 Nf6 e3 c5 c3 Nc6 Nd2 e6
Hệ thống London|d4 Nf6 Bf4 d5 e3 c5 c3 Nc6
Phòng thủ Ấn Độ Cổ Vua|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5
Phòng thủ Grünfeld|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7
Phòng thủ Nimzo-Ấn Độ|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O Bd3 d5 Nf3 c5
Phòng thủ Ấn Độ Cánh Hậu|d4 Nf6 c4 e6 Nf3 b6 g3 Bb7 Bg2 Be7 O-O O-O
Khai cuộc Catalan|d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O
Phòng thủ Benoni|d4 Nf6 c4 c5 d5 e6 Nc3 exd5 cxd5 d6
Gambit Benko|d4 Nf6 c4 c5 d5 b5 cxb5 a6
Phòng thủ Hà Lan|d4 f5 g3 Nf6 Bg2 e6 Nf3 Be7 O-O O-O
Tấn công Trompowsky|d4 Nf6 Bg5 e6 e4 h6
Khai cuộc Anh, biến Đối xứng|c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7
Khai cuộc Anh, biến Sicilia đảo|c4 e5 Nc3 Nf6 Nf3 Nc6 g3 d5
Tấn công Ấn Độ Cánh Vua|Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3
Khai cuộc Réti|Nf3 d5 c4 e6 g3 Nf6 Bg2
Chiếu hết kiểu Học trò|e4 e5 Qh5 Nc6 Bc4 g6
`.trim().split('\n').map((l) => { const [name, moves] = l.split('|'); return { name, san: moves.split(' ') }; });

let compiled = null;
function compile() {
  if (compiled) return compiled;
  const names = new Map();
  const book = new Map();
  for (const line of LINES) {
    const g = new Game();
    const path = [];
    for (const san of line.san) {
      const key = path.join(' ');
      const m = g.move(san);
      if (!m) throw new Error(`Sách khai cuộc sai: ${line.name} ${san}`);
      if (line.name !== 'Chiếu hết kiểu Học trò') {
        if (!book.has(key)) book.set(key, new Map());
        const node = book.get(key);
        node.set(m.uci, (node.get(m.uci) ?? 0) + 1);
      }
      path.push(m.uci);
    }
    const full = path.join(' ');
    if (!names.has(full)) names.set(full, line.name);
  }
  // Mọi tiền tố của một biến có tên riêng cũng mang tên biến gần nhất phía trên nó.
  compiled = { names, book };
  return compiled;
}

// Tên khai cuộc ứng với danh sách nước đi UCI, hoặc '' nếu chưa rõ.
export function openingName(uciList) {
  const { names } = compile();
  let best = '';
  let prefix = '';
  for (let i = 0; i < uciList.length && i < 16; i++) {
    prefix += (i ? ' ' : '') + uciList[i];
    const hit = names.get(prefix);
    if (hit) best = hit;
    else {
      // Một tên duy nhất phía dưới nhánh này thì dùng luôn tên đó.
      const below = new Set();
      for (const [k, v] of names) if (k.startsWith(`${prefix} `)) below.add(v);
      if (!below.size) break;
      if (below.size === 1) best = [...below][0];
    }
  }
  return best;
}

// Nước đi trong sách cho AI, chọn ngẫu nhiên có trọng số. Trả về UCI hoặc null.
export function bookMove(uciList, random = Math.random) {
  const node = compile().book.get(uciList.join(' '));
  if (!node) return null;
  let total = 0;
  for (const w of node.values()) total += w;
  let r = random() * total;
  for (const [uci, w] of node) { r -= w; if (r <= 0) return uci; }
  return null;
}
