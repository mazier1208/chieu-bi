// Bối cảnh Cổ điển: thư phòng ấm cúng, bàn bọc da xanh, tủ sách và đồng hồ cờ.
import { THREE, skyMesh, motes, halos } from './kit.js';
import { Builder, seeded } from '../builder.js';
import { frameGeometry } from '../board.js';

const PI = Math.PI;
const PAL = [
  { c: '#6b3319', c2: '#2e1409', r: 0.4, coat: 0.6, pat: 'wood', ps: 0.55 }, { c: '#d9a441', r: 0.26, m: 1, pat: 'brush' }, { c: '#2c7057', c2: '#1d5340', r: 0.78, pat: 'stone', ps: 2.4 }, { c: '#e9dcc0', r: 0.9 }, { c: '#7a1c1c', c2: '#5a1212', r: 0.6, pat: 'stone', ps: 3 },
  { c: '#1c3557', c2: '#132641', r: 0.6, pat: 'stone', ps: 3 }, { c: '#f3efe6', r: 0.18, coat: 1 }, { c: '#1f8a5a', r: 0.2, e: 0.9 }, { c: '#17120f', r: 0.5 }, { c: '#6b2f0c', r: 0.08, coat: 1 }, { c: '#2b1710', c2: '#170a06', r: 0.6, pat: 'wood', ps: 0.4 }, { c: '#8a5a22', c2: '#5f3b13', r: 0.7, pat: 'stone', ps: 3 }, { c: '#ffcf87', r: 0.4, e: 3.2 }, { c: '#31402c', c2: '#232f1f', r: 0.7, pat: 'stone', ps: 3 }, { c: '#8fb7e8', r: 0.4, e: 0.9 }, { c: '#cdbfa3', r: 0.8 },
];
const book = (b, w, h, d, m, t) => b.within(t, () => {
  b.box(w, 0.035, d, m, { p: [0, h - 0.0175, 0] }).box(w, 0.035, d, m, { p: [0, 0.0175, 0] }).box(0.05, h, d, m, { p: [-w / 2 + 0.025, h / 2, 0] }, 0.015);
  b.box(w - 0.09, h - 0.07, d - 0.08, 3, { p: [0.02, h / 2, 0] }).box(0.012, h * 0.1, d * 0.9, 1, { p: [-w / 2 - 0.002, h * 0.75, 0] }).box(0.012, h * 0.1, d * 0.9, 1, { p: [-w / 2 - 0.002, h * 0.25, 0] });
});

export default {
  id: 'codien', name: 'Cổ điển', surface: 'go', gloss: 0.55,
  frame: { palette: PAL, mat: 0, build: (b) => { b.add(frameGeometry(4, 0.62, 0.36, 0.07), 0); const g = frameGeometry(4.5, 0.02, 0.05, 0.004); b.add(g, 1, { p: [0, 0.004, 0] }); } },
  labels: { color: '#e9c98a', opacity: 0.9, off: 0.26, font: "400 54px 'Yeseva One', serif" },
  marks: { last: '#e9b84a', legal: '#7fd6a2', select: '#fff1c9', check: '#ff3a22', hint: '#5fb2ff' },
  light: { sun: ['#ffe2b5', 3.1], pos: [-5, 9, 4.5], hemi: ['#ffe2bd', '#4a2e1a', 0.75], env: 0.75, spread: 10 },
  fog: ['#120a06', 16, 60],
  post: { bloom: 0.5, threshold: 1.05, exposure: 1.02, tone: 1, sat: 1.04, contrast: 1.04, vignette: 0.42, grain: 0.022, low: [0.012, 0.004, -0.004], high: [0.012, 0.004, -0.012], vig: '#050201' },
  env: [['#ffd9a0', 11, [-7, 9, 5], [7, 0.1, 6]], ['#ffb870', 5, [9, 3, 6], [0.1, 5, 7]], ['#8fb0dc', 2.6, [6, 5, -10], [6, 6, 0.1]], ['#ffe9c8', 3, [0, 12, 0], [5, 0.1, 5]]],
  build({ q }) {
    const group = new THREE.Group();
    const sky = skyMesh('vec3 sky(vec3 d){ float h = d.y * .5 + .5; vec3 c = mix(vec3(.018, .009, .005), vec3(.07, .035, .017), smoothstep(.2, .7, h)); c += vec3(.16, .075, .025) * exp(-pow(distance(d, normalize(vec3(-.6, .35, -.7))) * 2.4, 2.)); return c; }');
    group.add(sky);
    const b = new Builder();
    // Mặt bàn tròn bọc da, viền đồng.
    b.lathe([[0, -0.36], [8.3, -0.36]], 2, {}, 96).lathe([[8.3, -0.36], [8.31, -0.345], [8.39, -0.345], [8.4, -0.36]], 1, {}, 96);
    b.lathe([[8.4, -0.36], [9.3, -0.36], [9.42, -0.39], [9.5, -0.47], [9.5, -0.6], [9.42, -0.7], [9.25, -0.74], [9.2, -0.95], [8.6, -1.0], [0, -1.0]], 0, {}, 96);
    b.lathe([[0.7, -1], [0.75, -2], [1.1, -3], [0.6, -4.4], [1.4, -5.4], [2.6, -6]], 10, {}, 32);
    b.box(80, 0.1, 80, 10, { p: [0, -6.05, 0] });
    // Chồng sách, đồng hồ cờ, đèn bàn, tách trà.
    book(b, 1.9, 0.34, 1.35, 4, { p: [-6.6, -0.36, -3.1], r: [0, 0.5, 0] }); book(b, 1.7, 0.28, 1.2, 5, { p: [-6.55, -0.02, -3.1], r: [0, 0.9, 0] }); book(b, 1.45, 0.22, 1.05, 13, { p: [-6.6, 0.26, -3.15], r: [0, 0.3, 0] });
    book(b, 1.8, 0.3, 1.3, 13, { p: [6.7, -0.36, 3.3], r: [0, 3.6, 0] }); book(b, 1.5, 0.24, 1.1, 4, { p: [6.7, -0.06, 3.3], r: [0, 4.0, 0] });
    b.within({ p: [6.55, -0.36, -0.2], r: [0, -PI / 2, 0], s: 1.15 }, () => {
      b.box(1.55, 0.78, 0.5, 0, { p: [0, 0.43, 0] }, 0.06).box(1.7, 0.08, 0.62, 0, { p: [0, 0.04, 0] }, 0.03);
      for (const s of [-1, 1]) {
        b.cyl(0.27, 0.27, 0.05, 1, { p: [s * 0.38, 0.45, 0.25], r: [PI / 2, 0, 0] }, 40).cyl(0.235, 0.235, 0.02, 6, { p: [s * 0.38, 0.45, 0.275], r: [PI / 2, 0, 0] }, 40);
        for (let i = 0; i < 12; i++) b.box(0.012, i % 3 ? 0.025 : 0.05, 0.006, 8, { p: [s * 0.38 + Math.sin((i * PI) / 6) * 0.195, 0.45 + Math.cos((i * PI) / 6) * 0.195, 0.288], r: [0, 0, (-i * PI) / 6] });
        b.box(0.016, 0.13, 0.008, 8, { p: [s * 0.38 + 0.03, 0.5, 0.292], r: [0, 0, -0.55] }).box(0.01, 0.18, 0.008, 8, { p: [s * 0.38 - 0.05, 0.52, 0.296], r: [0, 0, 0.6] }).cyl(0.02, 0.02, 0.03, 1, { p: [s * 0.38, 0.45, 0.295], r: [PI / 2, 0, 0] }, 12);
        b.cyl(0.05, 0.05, s > 0 ? 0.16 : 0.1, 1, { p: [s * 0.38, 0.88, 0] }, 16).ball(0.075, 1, { p: [s * 0.38, s > 0 ? 0.97 : 0.92, 0], s: [1, 0.6, 1] }, 16);
      }
    });
    b.within({ p: [-6.9, -0.36, 2.9] }, () => {
      b.lathe([[0, 0], [0.62, 0], [0.66, 0.05], [0.45, 0.06], [0, 0.05]], 6, {}, 40).lathe([[0, 0.07], [0.2, 0.07], [0.3, 0.12], [0.38, 0.32], [0.41, 0.46], [0.385, 0.46], [0.35, 0.3], [0, 0.2]], 6, {}, 40).cyl(0.37, 0.36, 0.01, 9, { p: [0, 0.4, 0] }, 32);
      b.ring(0.12, 0.028, 6, { p: [0.45, 0.28, 0], s: [1, 1, 1] }, 24).lathe([[0.63, 0.04], [0.655, 0.055], [0.63, 0.062]], 1, {}, 40).box(0.05, 0.012, 0.5, 1, { p: [0.42, 0.08, 0.35], r: [0, 0.7, 0] }, 0.005);
    });
    b.within({ p: [6.4, -0.36, -4.4], r: [0, -0.8, 0] }, () => {
      b.lathe([[0, 0], [0.62, 0], [0.62, 0.06], [0.5, 0.1], [0.14, 0.16], [0.08, 0.24], [0, 0.24]], 1, {}, 40).cyl(0.045, 0.045, 1.5, 1, { p: [0, 0.95, 0] }, 16).ball(0.08, 1, { p: [0, 1.75, 0] }, 16);
      b.within({ p: [0, 1.62, 0.12] }, () => { const sh = new THREE.CylinderGeometry(0.36, 0.36, 1.5, 32, 1, true, 0, PI); b.add(sh, 7, { r: [0, PI / 2 - PI / 2, PI / 2], s: [1, 1, 1.1] }); b.box(1.5, 0.03, 0.05, 1, { p: [0, -0.01, 0.39] }).box(1.3, 0.05, 0.12, 12, { p: [0, 0.1, 0.08] }); });
    });
    const table = b.mesh(PAL, { high: q > 1, rimPower: 0.05 });
    group.add(table);
    // Tủ sách bao quanh, chìm trong bóng tối ấm.
    const r = seeded(7);
    const shelf = new Builder();
    const lamps = [];
    for (let k = 0; k < 4; k++) shelf.within({ r: [0, (k * PI) / 2, 0] }, () => {
      const Z = -17;
      if (k === 1) { // cửa sổ trăng
        shelf.box(9, 11, 0.1, 14, { p: [0, 1.5, Z - 0.4] }).box(26, 1.6, 0.8, 10, { p: [0, -5.2, Z] }).box(26, 2, 0.8, 10, { p: [0, 8, Z] });
        for (const x of [-4.6, 4.6]) shelf.box(0.5, 13, 0.7, 10, { p: [x, 1.2, Z] }).box(8.5, 14, 0.6, 10, { p: [x * 1.95, 1, Z] });
        for (const x of [-1.5, 1.5]) shelf.box(0.16, 11, 0.24, 10, { p: [x, 1.5, Z - 0.2] });
        for (const y of [-1.6, 1.5, 4.6]) shelf.box(9, 0.16, 0.24, 10, { p: [0, y, Z - 0.2] });
        for (const x of [-4.7, 4.7]) for (let i = 0; i < 6; i++) shelf.cyl(0.22, 0.28, 12.4, 4, { p: [x + (i - 2.5) * 0.36 * Math.sign(x), 1.1, Z + 0.45 + (i % 2) * 0.12] }, 8);
        return;
      }
      for (let c = -2; c <= 2; c++) {
        const x0 = c * 5.2;
        shelf.box(0.3, 14, 1.5, 10, { p: [x0 - 2.6, 1, Z] });
        for (let row = 0; row < 6; row++) {
          const y = -5.6 + row * 2.2;
          shelf.box(5.2, 0.16, 1.5, 10, { p: [x0, y, Z] });
          let x = x0 - 2.35;
          while (x < x0 + 2.2) {
            if (r() < 0.07) { x += 0.5; continue; }
            const w = 0.16 + r() * 0.22; const h = 1.15 + r() * 0.65;
            shelf.box(w, h, 0.9 + r() * 0.2, [4, 5, 13, 11, 10, 15][Math.floor(r() * 6)], { p: [x + w / 2, y + 0.08 + h / 2, Z + 0.1], r: [0, 0, r() < 0.08 ? 0.12 : 0] });
            if (r() < 0.5) shelf.box(w + 0.01, 0.05, 0.5, 1, { p: [x + w / 2, y + 0.08 + h * 0.8, Z + 0.34] });
            x += w + 0.015;
          }
        }
      }
      for (const x of [-7.8, 7.8]) { shelf.ball(0.32, 12, { p: [x, 3.4, Z + 1.3] }, 16).cyl(0.05, 0.05, 0.9, 1, { p: [x, 2.8, Z + 1.2] }, 8); const a = (k * PI) / 2; const z = Z + 1.3; lamps.push({ p: [x * Math.cos(a) + z * Math.sin(a), 3.4, -x * Math.sin(a) + z * Math.cos(a)], r: 4.2, color: '#ff9a45', k: 0.55 }); }
    });
    const room = shelf.mesh(PAL, { cast: false, receive: false, rimPower: 0 });
    const K = 1.5;
    room.scale.setScalar(K); room.position.y = 6.05 * K - 6.05;
    group.add(room);
    group.add(halos([...lamps.map((l) => ({ ...l, r: l.r * K, p: [l.p[0] * K, l.p[1] * K + room.position.y, l.p[2] * K] })), { p: [6.35, 1.2, -4.3], r: 2.4, color: '#ffc36b', k: 0.4 }]));
    group.add(motes({ count: 90, box: [18, 7, 18], center: [0, 3, 0], size: [0.012, 0.035], colors: ['#ffd9a0', '#fff0d0'], vel: [0.05, -0.04, 0.03], glow: 0.9 }));
    group.add(motes({ count: 14, box: [0.5, 1.4, 0.5], center: [-6.9, 0.8, 2.9], size: [0.12, 0.28], colors: ['#ffffff'], vel: [0, 0.35, 0], sway: 0.05, glow: 0.1, opacity: 0.5 }));
    return { group, sky };
  },
};
