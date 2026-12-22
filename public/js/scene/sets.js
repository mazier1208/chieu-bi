// Các bộ quân: mô hình, kiểu tô, bảng màu hai bên và phong cách kết liễu.
const px = (c, c2, o = {}) => ({ c, c2, r: 0.85, pat: 'pixel', ps: 1.375, pb: 0.7, ...o });

export const SETS = {
  codien: {
    name: 'Staunton', model: 'classic', style: 'pbr', rim: ['#fff1d6', '#ffcf9a'], rimPower: 0.25, edge: 0.6,
    heights: { pawn: 0.95, rook: 1.02, knight: 1.2, bishop: 1.32, queen: 1.55, king: 1.75 },
    fx: ['#ffd58a', '#ffb45a'],
    sides: [
      [{ c: '#efe3cc', c2: '#b7a07a', r: 0.34, coat: 0.5, pat: 'marble', ps: 1.6, pb: 0.35 }, { c: '#e2b04a', r: 0.24, m: 1 }, { c: '#efe3cc', r: 0.4 }, { c: '#1f4d3a', r: 0.95 }, { c: '#efe3cc', r: 0.2, coat: 1 }],
      [{ c: '#24201f', c2: '#6b5a4a', r: 0.28, coat: 0.7, pat: 'marble', ps: 1.6, pb: 0.35 }, { c: '#e2b04a', r: 0.24, m: 1 }, { c: '#24201f', r: 0.4 }, { c: '#1f4d3a', r: 0.95 }, { c: '#24201f', r: 0.15, coat: 1 }],
    ],
  },
  cotrang: {
    name: 'Triều đình Đại Việt', model: 'cotrang', style: 'pbr', rim: ['#cfe2ff', '#ff9a5a'], rimPower: 0.3, edge: 0.6,
    heights: { pawn: 1.02, rook: 1.25, knight: 1.32, bishop: 1.5, queen: 1.55, king: 1.6 },
    fx: ['#7fc4ff', '#ffb13b'],
    sides: [
      [
        { c: '#f4f1e8', r: 0.16, coat: 1 }, { c: '#f2efe6', c2: '#1d479e', r: 0.2, coat: 1, pat: 'brocade' }, { c: '#1f4a9e', r: 0.18, coat: 1 }, { c: '#e6b450', r: 0.26, m: 1 }, { c: '#142a5c', r: 0.25, coat: 1 },
        { c: '#2f6fc4', r: 0.25, coat: 0.8 }, { c: '#7a5230', r: 0.5 }, { c: '#dfe5ec', r: 0.2, m: 1 }, { c: '#f2efe6', c2: '#b9c6d8', r: 0.2, coat: 1, pat: 'stone', ps: 0.7 }, { c: '#38c7ff', r: 0.15, e: 1.1 }, { c: '#e9ecf0', c2: '#1d479e', r: 0.25, coat: 0.7, pat: 'armor' }, { c: '#dcd8cc', c2: '#a8aebc', r: 0.5, pat: 'stone' },
      ],
      [
        { c: '#1a1312', r: 0.2, coat: 1 }, { c: '#7d0f12', c2: '#e0a93a', r: 0.28, coat: 0.8, pat: 'brocade' }, { c: '#16110f', r: 0.22, coat: 1 }, { c: '#e8b13f', r: 0.26, m: 1 }, { c: '#e8b13f', r: 0.3, m: 1 },
        { c: '#b3161b', r: 0.35, coat: 0.6 }, { c: '#3a1410', r: 0.4, coat: 0.4 }, { c: '#cfd3da', r: 0.22, m: 1 }, { c: '#1b1413', c2: '#5a1512', r: 0.3, coat: 0.8, pat: 'stone', ps: 0.7 }, { c: '#ff4a1c', r: 0.2, e: 1.6 }, { c: '#8a1215', c2: '#d79a2f', r: 0.35, m: 0.3, pat: 'armor' }, { c: '#241a18', c2: '#4a2a22', r: 0.5, pat: 'stone' },
      ],
    ],
  },
  tayduky: {
    name: 'Đoàn thỉnh kinh và yêu quái', model: 'tayduky', style: 'pbr', rim: ['#fff0c0', '#ff8a4a'], rimPower: 0.38, edge: 0.55, turn: [0.95, 0.4],
    // Hai phe là hai dàn nhân vật khác nhau nên chiều cao cũng khác (heightsB: phe Đen).
    heights: { pawn: 1.1, rook: 1.28, knight: 1.45, bishop: 1.5, queen: 1.5, king: 1.68 }, heightsB: { pawn: 0.95, rook: 1.5, knight: 1.45, bishop: 1.42, queen: 1.45, king: 1.7 },
    fx: ['#ffcf4a', '#ff5a24'],
    sides: [
      [
        { c: '#f3c8a2', r: 0.55 }, { c: '#ee9c1c', r: 0.55 }, { c: '#f7f2e8', r: 0.6 }, { c: '#eab548', r: 0.25, m: 1 }, { c: '#2b1a14', r: 0.4, coat: 0.3 }, { c: '#cf2a1c', r: 0.5 },
        { c: '#6b4022', r: 0.4, coat: 0.4 }, { c: '#e2e8ef', r: 0.2, m: 1 }, { c: '#f8f4ea', c2: '#d9cba8', r: 0.32, coat: 0.6, pat: 'marble', ps: 1.4, pb: 0.3 }, { c: '#ffc93a', r: 0.3, e: 1.5 }, { c: '#fff3d0', c2: '#d8962a', r: 0.32, m: 0.35, pat: 'armor' }, { c: '#c9782a', c2: '#f0b050', r: 0.75, pat: 'stone', ps: 1.6 },
        { c: '#f2a12c', c2: '#1f120b', r: 0.7, pat: 'tiger' }, { c: '#eda896', r: 0.5, coat: 0.2 }, { c: '#7f9fb0', r: 0.6 }, { c: '#eaf6ff', c2: '#a9d6f2', r: 0.45, coat: 0.4, pat: 'stone', ps: 0.35 }, { c: '#c0281c', c2: '#f4c452', r: 0.5, pat: 'kasaya' }, { c: '#8f3116', c2: '#d9602a', r: 0.6, pat: 'stone', ps: 1.4 },
      ],
      [
        { c: '#7d3b29', c2: '#4d2119', r: 0.6, pat: 'stone', ps: 0.9 }, { c: '#8e1117', c2: '#d6912e', r: 0.42, coat: 0.3, pat: 'brocade' }, { c: '#201719', r: 0.5, coat: 0.3 }, { c: '#d99a32', r: 0.28, m: 1 }, { c: '#140d0e', r: 0.38, coat: 0.5 }, { c: '#cf1d1c', r: 0.48 },
        { c: '#7a4a28', c2: '#4a2a16', r: 0.6, pat: 'wood', ps: 1.4 }, { c: '#cdd5de', r: 0.18, m: 1 }, { c: '#2c2224', c2: '#573026', r: 0.75, pat: 'stone', ps: 0.8 }, { c: '#ff6a1c', r: 0.4, e: 2.1, pat: 'glow' }, { c: '#3a1b1a', c2: '#c17c2e', r: 0.35, m: 0.4, pat: 'armor' }, { c: '#eee3c8', c2: '#bfa878', r: 0.5, pat: 'stone', ps: 0.8 },
        { c: '#ecdcd4', r: 0.32, coat: 0.45 }, { c: '#f5d3bb', r: 0.55 }, { c: '#3d7276', c2: '#23494f', r: 0.55, pat: 'stone', ps: 0.9 }, { c: '#5aa53c', c2: '#2f7029', r: 0.5, coat: 0.3, pat: 'stone', ps: 0.5 }, { c: '#4b4d57', r: 0.36, m: 0.9, pat: 'brush' }, { c: '#c2603a', c2: '#8a3a24', r: 0.6, pat: 'stone', ps: 0.9 },
      ],
    ],
  },
  truyentranh: {
    name: 'Biệt đội truyện tranh', model: 'truyentranh', style: 'toon', outline: 0.014, rim: ['#ffffff', '#ff7ad9'], rimPower: 0.35, edge: 0.6,
    heights: { pawn: 1.0, rook: 1.2, knight: 1.35, bishop: 1.5, queen: 1.5, king: 1.6 },
    fx: ['#2fc8ff', '#c06bff'],
    sides: [
      [
        { c: '#ffd9b8', r: 0.7 }, { c: '#fbfbff', r: 0.7 }, { c: '#35b6ff', r: 0.7 }, { c: '#ffcf1f', r: 0.6 }, { c: '#1d1a2b', r: 0.5 }, { c: '#ffffff', r: 0.7 }, { c: '#cfd8ea', r: 0.25 }, { c: '#ff8a1f', r: 0.6 }, { c: '#f7f7ff', r: 0.6 }, { c: '#22e0ff', r: 0.4, e: 0.5 }, { c: '#ffb400', r: 0.35 },
      ],
      [
        { c: '#b79bff', r: 0.7 }, { c: '#2b2340', r: 0.7 }, { c: '#57408c', r: 0.7 }, { c: '#ff2e63', r: 0.6 }, { c: '#120d1c', r: 0.5 }, { c: '#f3ecff', r: 0.7 }, { c: '#8f8bb0', r: 0.25 }, { c: '#ff2e63', r: 0.6 }, { c: '#1a1426', r: 0.6 }, { c: '#b7ff3c', r: 0.4, e: 0.5 }, { c: '#ff9f1c', r: 0.35 },
      ],
    ],
  },
  sieuanhhung: {
    name: 'Liên minh Tinh Hà', model: 'sieuanhhung', style: 'pbr', rim: ['#7fd4ff', '#b46bff'], rimPower: 0.75, edge: 0.6,
    heights: { pawn: 1.0, rook: 1.3, knight: 1.35, bishop: 1.3, queen: 1.35, king: 1.65 },
    fx: ['#46d9ff', '#8dff3a'],
    sides: [
      [
        { c: '#f0c4a0', r: 0.55 }, { c: '#1f56b8', r: 0.5, coat: 0.25 }, { c: '#d8262c', r: 0.4, coat: 0.5 }, { c: '#e9bf57', r: 0.25, m: 1, pat: 'brush' }, { c: '#1a2338', r: 0.4 }, { c: '#c81e2a', r: 0.6 }, { c: '#46d9ff', r: 0.3, e: 2.2, pat: 'glow' }, { c: '#5b2c14', r: 0.45 }, { c: '#dfe5ee', r: 0.35, m: 0.3 }, { c: '#eef2f8', c2: '#46d9ff', r: 0.28, m: 0.35, coat: 0.8, pat: 'tech', ps: 0.8 }, { c: '#54dcff', r: 0.1, e: 2.2, coat: 1 },
      ],
      [
        { c: '#8d86a8', r: 0.6 }, { c: '#1f1a2a', r: 0.5, coat: 0.25 }, { c: '#5a1c88', r: 0.4, coat: 0.5 }, { c: '#8f8a99', r: 0.28, m: 1, pat: 'brush' }, { c: '#0e0c12', r: 0.4 }, { c: '#55148a', r: 0.6 }, { c: '#7dff3a', r: 0.3, e: 2.2, pat: 'glow' }, { c: '#1a0e26', r: 0.45 }, { c: '#1d1926', r: 0.4, m: 0.6 }, { c: '#352b48', c2: '#7dff3a', r: 0.3, m: 0.7, coat: 0.6, pat: 'tech', ps: 0.8 }, { c: '#9dff5a', r: 0.1, e: 2.2, coat: 1 },
      ],
    ],
  },
  khoi: {
    name: 'Vương quốc khối vuông', model: 'khoi', style: 'pbr', rim: ['#ffffff', '#ff8af0'], rimPower: 0.12, edge: 0,
    heights: { pawn: 0.95, rook: 1.5, knight: 1.2, bishop: 1.4, queen: 1.4, king: 1.55 },
    fx: ['#7ff0ff', '#ff6ae0'],
    sides: [
      [
        px('#f2c49b', '#e3ad80'), px('#2f8fe0', '#2473bd'), px('#e94b4b', '#c93838'), px('#ffce3a', '#dd9f1c', { r: 0.4, m: 0.5 }), px('#33241c', '#251811'), px('#fbf7ee', '#e4dccb'), px('#d7dee6', '#a9b4c0', { r: 0.35, m: 0.5 }), { c: '#4de3f2', c2: '#b8fbff', r: 0.15, e: 0.9, pat: 'pixel', ps: 1.375 },
        px('#e6e1d8', '#cbc4b8'), px('#6fbf3c', '#569c2c'), px('#7a4a24', '#5f3818'), px('#eef2f5', '#c5d0da', { r: 0.35, m: 0.4 }), px('#a8743c', '#87592b'), px('#c9c2b6', '#ada596'), px('#eb9f83', '#dd8b70'), px('#fbf7ee', '#e4dccb'),
      ],
      [
        px('#6d7f5a', '#4e5f45'), px('#3a1f4f', '#2a1539'), px('#8f1b2e', '#6d1022'), px('#b0803a', '#7c5320', { r: 0.45, m: 0.6 }), px('#0d0912', '#1a1322'), px('#d9d0c2', '#b3a894'), px('#4b4658', '#332f3e', { r: 0.4, m: 0.6 }), { c: '#ff4fd8', c2: '#ff9df0', r: 0.2, e: 1.7, pat: 'pixel', ps: 1.375 },
        px('#2a2433', '#1b1622'), px('#5a1e24', '#3f1218'), px('#17111f', '#251a31'), px('#33293f', '#201828', { r: 0.45, m: 0.5 }), px('#4a3328', '#33211a'), px('#3d3448', '#2a2433'), px('#54683f', '#3f5230'), px('#2c2036', '#1e1526'),
      ],
    ],
  },
  neon: {
    name: 'Thực thể ánh sáng', model: 'neon', style: 'holo', rim: ['#1fe9ff', '#ff2bd6'], rimPower: 0.1, edge: 0,
    heights: { pawn: 1.0, rook: 1.28, knight: 1.35, bishop: 1.32, queen: 1.35, king: 1.62 },
    fx: ['#1fe9ff', '#ff2bd6'],
    sides: [
      [{ c: '#062530', c2: '#1fe9ff', r: 0.12, m: 0.55, coat: 1, g: 1 }, { c: '#1fe9ff', r: 0.3, e: 2.0 }, { c: '#7dffcf', r: 0.3, e: 1.8 }, { c: '#0b3a48', c2: '#1fe9ff', r: 0.1, m: 0.7, g: 1 }, { c: '#d8fcff', r: 0.3, e: 2.2 }],
      [{ c: '#1a0620', c2: '#ff2bd6', r: 0.12, m: 0.55, coat: 1, g: 1 }, { c: '#ff2bd6', r: 0.3, e: 2.2 }, { c: '#ff9a2f', r: 0.3, e: 2.0 }, { c: '#2a0b36', c2: '#ff2bd6', r: 0.1, m: 0.7, g: 1 }, { c: '#ffb1f2', r: 0.3, e: 2.4 }],
    ],
  },
};

export const TYPE_NAMES = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
