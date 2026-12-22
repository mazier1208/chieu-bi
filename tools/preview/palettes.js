import { SETS } from '/public/js/scene/sets.js';
// Bảng màu tạm để xem trước từng bộ quân khi điêu khắc.
const cotrang = (d) => d ? [
  { c: '#1a1312', r: .2, coat: 1 }, { c: '#7d0f12', c2: '#e0a93a', r: .28, coat: .8, pat: 'brocade', ps: 1 }, { c: '#16110f', r: .22, coat: 1 }, { c: '#e8b13f', r: .26, m: 1 }, { c: '#e8b13f', r: .3, m: 1 },
  { c: '#b3161b', r: .35, coat: .6 }, { c: '#3a1410', r: .4, coat: .4 }, { c: '#cfd3da', r: .22, m: 1 }, { c: '#1b1413', c2: '#5a1512', r: .3, coat: .8, pat: 'stone', ps: .7 }, { c: '#ff4a1c', r: .2, e: 1.6 }, { c: '#8a1215', c2: '#d79a2f', r: .35, m: .3, pat: 'armor' }, { c: '#241a18', c2: '#4a2a22', r: .5, pat: 'stone' },
] : [
  { c: '#f4f1e8', r: .16, coat: 1 }, { c: '#f2efe6', c2: '#1d479e', r: .2, coat: 1, pat: 'brocade', ps: 1 }, { c: '#1f4a9e', r: .18, coat: 1 }, { c: '#e6b450', r: .26, m: 1 }, { c: '#142a5c', r: .25, coat: 1 },
  { c: '#2f6fc4', r: .25, coat: .8 }, { c: '#7a5230', r: .5 }, { c: '#dfe5ec', r: .2, m: 1 }, { c: '#f2efe6', c2: '#b9c6d8', r: .2, coat: 1, pat: 'stone', ps: .7 }, { c: '#38c7ff', r: .15, e: 1.1 }, { c: '#e9ecf0', c2: '#1d479e', r: .25, coat: .7, pat: 'armor' }, { c: '#dcd8cc', c2: '#a8aebc', r: .5, pat: 'stone' },
];
const comic = (d) => d ? [
  { c: '#b79bff', r: .7 }, { c: '#2b2340', r: .7 }, { c: '#57408c', r: .7 }, { c: '#ff2e63', r: .6 }, { c: '#120d1c', r: .5 }, { c: '#f3ecff', r: .7 }, { c: '#8f8bb0', r: .25 }, { c: '#ff2e63', r: .6 }, { c: '#1a1426', r: .6 }, { c: '#b7ff3c', r: .4, e: .5 }, { c: '#ff9f1c', r: .35 },
] : [
  { c: '#ffd9b8', r: .7 }, { c: '#fbfbff', r: .7 }, { c: '#35b6ff', r: .7 }, { c: '#ffcf1f', r: .6 }, { c: '#1d1a2b', r: .5 }, { c: '#ffffff', r: .7 }, { c: '#cfd8ea', r: .25 }, { c: '#ff8a1f', r: .6 }, { c: '#f7f7ff', r: .6 }, { c: '#22e0ff', r: .4, e: .5 }, { c: '#ffb400', r: .35 },
];
const heroes = (d) => d ? [
  { c: '#8d86a8', r: .6 }, { c: '#1b1722', r: .5, coat: .25 }, { c: '#4b1672', r: .4, coat: .5 }, { c: '#8f8a99', r: .28, m: 1, pat: 'brush' }, { c: '#0e0c12', r: .4 }, { c: '#4a0f78', r: .6 }, { c: '#7dff3a', r: .3, e: 2.2, pat: 'glow' }, { c: '#1a0e26', r: .45 }, { c: '#17141d', r: .4, m: .6 }, { c: '#2c2438', c2: '#7dff3a', r: .3, m: .75, coat: .6, pat: 'tech', ps: .8 }, { c: '#9dff5a', r: .1, e: 2.2, coat: 1 },
] : [
  { c: '#f0c4a0', r: .55 }, { c: '#1f56b8', r: .5, coat: .25 }, { c: '#d8262c', r: .4, coat: .5 }, { c: '#e9bf57', r: .25, m: 1, pat: 'brush' }, { c: '#1a2338', r: .4 }, { c: '#c81e2a', r: .6 }, { c: '#46d9ff', r: .3, e: 2.2, pat: 'glow' }, { c: '#5b2c14', r: .45 }, { c: '#dfe5ee', r: .35, m: .3 }, { c: '#eef2f8', c2: '#46d9ff', r: .28, m: .35, coat: .8, pat: 'tech', ps: .8 }, { c: '#54dcff', r: .1, e: 2.2, coat: 1 },
];
const px = (c, c2, o = {}) => ({ c, c2, r: .85, pat: 'pixel', ps: 1.375, pb: .7, ...o });
const voxel = (d) => d ? [
  px('#6d7f5a', '#4e5f45'), px('#3a1f4f', '#2a1539'), px('#8f1b2e', '#6d1022'), px('#b0803a', '#7c5320', { r: .45, m: .6 }), px('#0d0912', '#1a1322'), px('#d9d0c2', '#b3a894'), px('#4b4658', '#332f3e', { r: .4, m: .6 }), { c: '#ff4fd8', c2: '#ff9df0', r: .2, e: 1.7, pat: 'pixel', ps: 1.375 }, px('#2a2433', '#1b1622'), px('#5a1e24', '#3f1218'), px('#17111f', '#251a31'), px('#33293f', '#201828', { r: .45, m: .5 }), px('#4a3328', '#33211a'), px('#3d3448', '#2a2433'), px('#54683f', '#3f5230'), px('#2c2036', '#1e1526'),
] : [
  px('#f2c49b', '#e3ad80'), px('#2f8fe0', '#2473bd'), px('#e94b4b', '#c93838'), px('#ffce3a', '#dd9f1c', { r: .4, m: .5 }), px('#33241c', '#251811'), px('#fbf7ee', '#e4dccb'), px('#d7dee6', '#a9b4c0', { r: .35, m: .5 }), { c: '#4de3f2', c2: '#b8fbff', r: .15, e: .9, pat: 'pixel', ps: 1.375 }, px('#e6e1d8', '#cbc4b8'), px('#6fbf3c', '#569c2c'), px('#7a4a24', '#5f3818'), px('#eef2f5', '#c5d0da', { r: .35, m: .4 }), px('#a8743c', '#87592b'), px('#c9c2b6', '#ada596'), px('#eb9f83', '#dd8b70'), px('#fbf7ee', '#e4dccb'),
];
const neon = (d) => d ? [
  { c: '#1a0620', c2: '#ff2bd6', r: .12, m: .55, coat: 1, g: 1 }, { c: '#ff2bd6', r: .3, e: 3 }, { c: '#ff8a1f', r: .3, e: 2.6 }, { c: '#2a0b36', c2: '#ff2bd6', r: .1, m: .7, g: 1 }, { c: '#ffb1f2', r: .3, e: 3 },
] : [
  { c: '#062530', c2: '#1fe9ff', r: .12, m: .55, coat: 1, g: 1 }, { c: '#1fe9ff', r: .3, e: 2.6 }, { c: '#9dffb0', r: .3, e: 2.4 }, { c: '#0b3a48', c2: '#1fe9ff', r: .1, m: .7, g: 1 }, { c: '#e2fdff', r: .3, e: 2.6 },
];
export const PREVIEW = {
  tayduky: { bg: '#8fb4d8', floor: '#c3cfd9', env: '#8ea6bd', edge: .55, rimPower: .38, rim: SETS.tayduky.rim, sides: SETS.tayduky.sides },
  fx: { bg: '#241a16', sides: [[{ c: '#e8ac38', c2: '#8a5310', r: .3, m: .9, pat: 'scales', ps: 1.6 }, { c: '#ffd879', r: .22, m: 1 }, { c: '#ff5a1c', c2: '#ffb02e', r: .5, e: .35 }, { c: '#fff2a8', r: .3, e: 2.4 }, { c: '#fff6e2', r: .3 }, { c: '#5a0d0d', r: .6 }, { c: '#d8322c', r: .4, coat: .8 }], [{ c: '#e8ac38' }]] },
  neon: { style: 'holo', bg: '#0c0420', floor: '#140a2c', env: '#2a1450', envI: .8, rimPower: .1, edge: 0, sides: [neon(0), neon(1)] },
  khoi: { bg: '#8fc7f5', floor: '#7fb868', env: '#a9d4ff', envI: 1, rimPower: .12, edge: 0, sides: [voxel(0), voxel(1)] },
  classic: { sides: [
    [{ c: '#efe3cc', c2: '#b7a07a', r: .34, coat: .5, pat: 'marble', ps: 1.6, pb: .35 }, { c: '#e2b04a', r: .24, m: 1 }, { c: '#efe3cc', r: .4 }, { c: '#1f4d3a', r: .95 }, { c: '#efe3cc', r: .2, coat: 1 }],
    [{ c: '#24201f', c2: '#6b5a4a', r: .28, coat: .7, pat: 'marble', ps: 1.6, pb: .35 }, { c: '#e2b04a', r: .24, m: 1 }, { c: '#24201f', r: .4 }, { c: '#1f4d3a', r: .95 }, { c: '#24201f', r: .15, coat: 1 }],
  ] },
  truyentranh: { style: 'toon', bg: '#ffd23f', floor: '#ffe27a', exposure: 1, rim: ['#ffffff', '#ff7ad9'], rimPower: .35, sides: [comic(0), comic(1)] },
  sieuanhhung: { bg: '#1c2740', floor: '#2c3a58', env: '#3d4f78', rim: ['#7fd4ff', '#b46bff'], rimPower: .8, sides: [heroes(0), heroes(1)] },
  cotrang: { bg: '#5a4a40', floor: '#7d6a58', sides: [cotrang(0), cotrang(1)] },
};
