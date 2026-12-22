// Bảng hiệu ứng âm thanh. Mỗi mục là một công thức chơi trên Synth.
import { rnd } from './synth.js';

const ping = (s, t, f, d, g, o = {}) => s.tone(t, { f, d, g, a: 0.002, send: 0.35, ...o });
const metal = (s, t, f, ratios, d, g, o = {}) => ratios.forEach((r, i) => s.tone(t, { f: f * r, d: d / (1 + i * 0.55), g: g / (1 + i * 0.7), a: 0.001, send: 0.3, detune: rnd(-8, 8), ...o }));
const thump = (s, t, f, to, d, g, o = {}) => s.tone(t, { f, to, d, g, a: 0.002, glide: d * 0.6, ...o });

// Tiếng đặt quân theo chất liệu của từng bộ.
export const PLACE = {
  codien: (s) => { thump(s, 0, 230, 120, 0.09, 0.5); s.noise(0, { d: 0.035, g: 0.32, f: 2300, q: 0.9 }); s.tone(0.004, { f: 640, d: 0.05, g: 0.1, type: 'triangle' }); },
  cotrang: (s) => { thump(s, 0, 260, 150, 0.08, 0.36); ping(s, 0, 1480, 0.16, 0.1, { send: 0.2 }); ping(s, 0.002, 2310, 0.1, 0.05); s.noise(0, { d: 0.03, g: 0.22, f: 3000 }); },
  tayduky: (s) => { thump(s, 0, 240, 130, 0.09, 0.4); metal(s, 0.005, 1180, [1, 1.5, 2.4], 0.34, 0.05); s.noise(0, { d: 0.04, g: 0.2, f: 2400 }); },
  truyentranh: (s) => { s.tone(0, { f: 300, to: 560, d: 0.07, g: 0.3 }); s.noise(0, { d: 0.05, g: 0.2, f: 1200, q: 1.4 }); },
  sieuanhhung: (s) => { thump(s, 0, 170, 70, 0.12, 0.42); metal(s, 0, 860, [1, 1.51, 2.63], 0.16, 0.08); s.noise(0, { d: 0.04, g: 0.2, f: 4200 }); },
  khoi: (s) => { s.noise(0, { d: 0.07, g: 0.42, f: 620, q: 1.1 }); s.tone(0, { f: 190, to: 110, d: 0.07, g: 0.2, type: 'square', lp: [900, 300] }); },
  neon: (s) => { s.tone(0, { f: 520, to: 260, d: 0.11, g: 0.16, type: 'sawtooth', lp: [3200, 500], send: 0.3 }); s.tone(0, { f: 110, d: 0.1, g: 0.32 }); },
};

export const SFX = {
  // ---- Bàn cờ ----
  slide: (s) => s.noise(0, { d: 0.17, a: 0.03, g: 0.1, f: 700, to: 420, q: 0.7 }),
  castle: (s) => { s.noise(0, { d: 0.32, a: 0.04, g: 0.14, f: 420, to: 260, color: 'brown', type: 'lowpass' }); thump(s, 0.34, 160, 70, 0.16, 0.4); },
  jump: (s) => { s.tone(0, { f: 230, to: 520, d: 0.14, g: 0.16, type: 'triangle' }); s.noise(0, { d: 0.12, a: 0.02, g: 0.07, f: 900, to: 1800 }); },
  check: (s) => { ping(s, 0, 740, 0.2, 0.2, { type: 'triangle' }); ping(s, 0.1, 988, 0.34, 0.22, { type: 'triangle' }); },
  promo: (s) => { [523, 659, 784, 1047, 1319].forEach((f, i) => { ping(s, i * 0.075, f, 0.5, 0.15, { type: 'triangle' }); ping(s, i * 0.075, f * 2, 0.3, 0.05); }); s.noise(0.1, { d: 0.9, a: 0.3, g: 0.06, f: 3000, to: 8000 }); },
  mate: (s) => { SFX.bigboom(s); [110, 164.8, 220, 261.6, 329.6].forEach((f) => s.tone(0.05, { f, d: 2.2, a: 0.02, g: 0.11, type: 'sawtooth', lp: [2200, 300], send: 0.5, detune: rnd(-7, 7) })); },
  heartbeat: (s) => { for (const t of [0, 0.2, 0.62, 0.8]) thump(s, t, 72, 42, 0.17, t % 0.62 < 0.1 ? 0.75 : 0.5); },
  fall: (s) => { s.noise(0, { d: 0.45, a: 0.15, g: 0.1, f: 300, to: 700, color: 'brown', type: 'lowpass' }); },
  // ---- Va chạm ----
  whoosh: (s) => s.noise(0, { d: 0.22, a: 0.07, g: 0.26, f: 420, via: 2100, to: 600, q: 1.1 }),
  slash: (s) => { s.noise(0, { d: 0.15, a: 0.025, g: 0.34, f: 1100, via: 5600, to: 2300, q: 1.3 }); metal(s, 0.03, 2950, [1, 1.41, 1.93], 0.22, 0.035); },
  slice: (s) => { s.noise(0, { d: 0.13, a: 0.006, g: 0.32, f: 6200, to: 2600, q: 0.9 }); s.tone(0, { f: 2600, to: 780, d: 0.13, g: 0.08, type: 'sawtooth', lp: [6000, 1500] }); metal(s, 0.02, 3400, [1, 1.37], 0.35, 0.03); },
  hit: (s) => { thump(s, 0, 185, 58, 0.15, 0.75, { drive: 2 }); s.noise(0, { d: 0.08, g: 0.45, f: 1500, to: 500, q: 0.6 }); },
  crack: (s) => { thump(s, 0, 140, 60, 0.12, 0.35); s.many(9, 0.17, (t) => s.noise(t, { d: rnd(0.012, 0.04), a: 0.001, g: rnd(0.12, 0.4), f: rnd(1600, 5200), q: 2 }), 1.4); },
  shatter: (s) => { s.noise(0, { d: 0.18, g: 0.3, f: 3800, type: 'highpass' }); s.many(20, 0.5, (t) => ping(s, t, rnd(1900, 6400), rnd(0.05, 0.22), rnd(0.02, 0.07), { pan: rnd(-0.6, 0.6) }), 2.2); s.many(6, 0.4, (t) => s.noise(0.1 + t, { d: 0.03, g: 0.12, f: rnd(900, 2600), q: 3 })); },
  glass: (s) => { s.noise(0, { d: 0.07, g: 0.22, f: 5200, type: 'highpass' }); s.many(14, 0.32, (t) => ping(s, t, rnd(2600, 7200), rnd(0.06, 0.2), rnd(0.03, 0.08), { pan: rnd(-0.5, 0.5) }), 2); },
  boom: (s) => { thump(s, 0, 118, 34, 0.62, 0.85, { drive: 1.6 }); s.noise(0, { d: 0.62, g: 0.62, f: 1300, to: 90, type: 'lowpass', color: 'brown', send: 0.25 }); s.noise(0, { d: 0.07, g: 0.35, f: 2100 }); },
  bigboom: (s) => { thump(s, 0, 132, 27, 1.05, 1, { drive: 2.2 }); thump(s, 0.01, 66, 24, 1.4, 0.55); s.noise(0, { d: 1.25, g: 0.85, f: 2300, to: 60, type: 'lowpass', color: 'brown', send: 0.5 }); s.noise(0, { d: 0.12, g: 0.5, f: 1700, q: 0.5 }); s.many(7, 0.7, (t) => s.noise(0.15 + t, { d: 0.05, g: rnd(0.04, 0.12), f: rnd(500, 1900), q: 2 })); },
  squash: (s) => { s.tone(0, { f: 520, to: 82, d: 0.2, g: 0.36, type: 'triangle' }); s.noise(0, { d: 0.12, g: 0.24, f: 760, to: 260, q: 1.6 }); },
  anvil: (s) => { metal(s, 0, 430, [1, 2.41, 3.87, 5.13, 6.8], 1.3, 0.24); thump(s, 0, 150, 44, 0.35, 0.8); s.noise(0, { d: 0.05, g: 0.45, f: 3500 }); },
  dust: (s) => s.noise(0, { d: 0.7, a: 0.05, g: 0.16, f: 1600, to: 380, q: 0.5 }),
  // ---- Cổ trang ----
  sword: (s) => { s.noise(0, { d: 0.32, a: 0.02, g: 0.15, f: 2600, to: 7600, q: 1.6 }); metal(s, 0.02, 2140, [1, 1.47, 1.93, 2.62], 0.75, 0.075); },
  drum: (s) => { thump(s, 0, 156, 58, 0.6, 0.9); s.noise(0, { d: 0.1, g: 0.3, f: 320, q: 0.8 }); metal(s, 0, 262, [1, 1.59, 2.3], 0.4, 0.07); },
  bell: (s) => metal(s, 0, 196, [1, 2, 2.76, 3.0, 5.4, 8.1], 3.4, 0.24, { send: 0.6 }),
  gallop: (s) => { for (let i = 0; i < 3; i++) [0, 0.085, 0.19].forEach((q, j) => { const t = i * 0.3 + q; thump(s, t, j === 2 ? 150 : 190, 70, 0.08, 0.42); s.noise(t, { d: 0.04, g: 0.2, f: 900, q: 1.2 }); }); },
  neigh: (s) => { s.tone(0, { f: 760, via: 1180, to: 430, d: 0.72, a: 0.05, g: 0.17, type: 'sawtooth', vib: [15, 90], bp: [1500, 1000], q: 1.4, send: 0.3 }); s.noise(0.05, { d: 0.6, a: 0.08, g: 0.07, f: 2400, trem: [15, 0.9] }); },
  elephant: (s) => { for (const x of [1, 1.503]) s.tone(0, { f: 300 * x, via: 560 * x, to: 350 * x, d: 0.85, a: 0.06, g: 0.17, type: 'sawtooth', vib: [24, 20], drive: 3, bp: [980, 760], q: 1.1, send: 0.35 }); s.noise(0, { d: 0.7, a: 0.07, g: 0.09, f: 1600 }); },
  dragon: (s) => { for (const x of [1, 0.505, 1.49]) s.tone(0, { f: 98 * x, via: 150 * x, to: 62 * x, d: 1.35, a: 0.13, g: 0.24, type: 'sawtooth', vib: [27, 14], drive: 4, lp: [1500, 340], send: 0.45 }); s.noise(0, { d: 1.3, a: 0.15, g: 0.34, f: 620, via: 1050, to: 260, q: 0.9, trem: [27, 0.7], send: 0.3 }); },
  holy: (s) => { [523.3, 659.3, 784, 1046.5].forEach((f, i) => { s.tone(i * 0.03, { f, d: 1.3, a: 0.16, g: 0.075, type: 'triangle', vib: [5, 4], send: 0.6 }); s.tone(i * 0.03, { f: f * 1.003, d: 1.3, a: 0.16, g: 0.05, send: 0.6 }); }); s.noise(0, { d: 1.2, a: 0.3, g: 0.035, f: 6200 }); },
  fire: (s) => { s.noise(0, { d: 0.95, a: 0.07, g: 0.42, f: 520, via: 1300, to: 300, q: 0.5, trem: [13, 0.6] }); s.noise(0, { d: 0.9, a: 0.1, g: 0.3, f: 220, type: 'lowpass', color: 'brown' }); },
  // ---- Tây Du Ký ----
  monkey: (s) => { [0, 0.12, 0.22, 0.31, 0.39, 0.52].forEach((t, i) => s.tone(t, { f: 620 + i * 60, via: 1250 + i * 90, to: 700, d: 0.1, a: 0.008, g: 0.16, type: 'sawtooth', bp: [1700, 1300], q: 1.6, vib: [30, 40], send: 0.25 })); s.tone(0.62, { f: 700, via: 1700, to: 520, d: 0.45, a: 0.04, g: 0.17, type: 'sawtooth', bp: [1900, 1100], q: 1.5, vib: [18, 90], send: 0.4 }); },
  chant: (s) => { for (const [t, f] of [[0, 110], [0.38, 110], [0.76, 123.5], [1.14, 110], [1.52, 98]]) for (const x of [1, 1.5, 2.01, 3]) s.tone(t, { f: f * x, d: 0.5, a: 0.09, g: 0.13 / x, type: 'sawtooth', lp: [900, 420], vib: [4.5, 6], send: 0.55, detune: rnd(-6, 6) }); for (let i = 0; i < 5; i++) thump(s, i * 0.38, 620, 540, 0.07, 0.18); },
  jingle: (s) => { for (let i = 0; i < 7; i++) metal(s, i * 0.05 + rnd(0, 0.02), rnd(2600, 4200), [1, 1.52, 2.3], 0.4, 0.05); metal(s, 0, 392, [1, 2.02, 2.8, 4.1], 1.6, 0.13, { send: 0.55 }); },
  water: (s) => { s.noise(0, { d: 1.3, a: 0.25, g: 0.42, f: 420, via: 1900, to: 320, q: 0.5, send: 0.35 }); s.noise(0.1, { d: 1.1, a: 0.3, g: 0.12, f: 5200, type: 'highpass' }); s.many(12, 0.9, (t) => s.tone(0.2 + t, { f: rnd(420, 900), to: rnd(900, 1700), d: 0.06, g: 0.04 })); },
  sand: (s) => { s.noise(0, { d: 1.7, a: 0.3, hold: 0.4, g: 0.3, f: 2600, to: 1500, q: 0.4, trem: [7, 0.35] }); s.noise(0, { d: 1.6, a: 0.3, g: 0.26, f: 240, type: 'lowpass', color: 'brown' }); },
  pot: (s) => { s.tone(0, { f: 250, to: 150, d: 0.3, g: 0.5, type: 'triangle', send: 0.3 }); metal(s, 0, 540, [1, 1.7, 2.6], 0.45, 0.16); s.noise(0, { d: 0.05, g: 0.35, f: 900 }); s.tone(0.18, { f: 270, to: 190, d: 0.14, g: 0.2, type: 'triangle' }); s.tone(0.3, { f: 290, to: 210, d: 0.09, g: 0.12, type: 'triangle' }); },
  horn: (s) => { for (const x of [1, 1.5, 2.005, 3]) s.tone(0, { f: 146 * x, via: 176 * x, to: 172 * x, d: 1.2, a: 0.14, g: 0.17 / x, type: 'sawtooth', lp: [600, 1500], vib: [5, 7], send: 0.55 }); s.noise(0, { d: 1, a: 0.12, g: 0.03, f: 1500 }); },
  gong: (s) => { metal(s, 0, 148, [1, 1.48, 2.09, 2.56, 3.4, 4.2], 2.4, 0.3, { send: 0.5 }); s.noise(0, { d: 0.4, a: 0.01, g: 0.13, f: 2200, to: 700, q: 0.6 }); thump(s, 0, 130, 60, 0.3, 0.4); },
  bones: (s) => { s.many(12, 0.5, (t) => { const f = rnd(700, 1900); s.tone(t, { f, to: f * 0.8, d: 0.05, a: 0.001, g: rnd(0.08, 0.2), type: 'triangle', send: 0.25 }); s.noise(t, { d: 0.015, g: 0.12, f: rnd(1800, 4000), q: 3 }); }, 0.8); },
  steelring: (s) => { metal(s, 0, 880, [1, 1.504, 2.01, 2.99, 4.2], 2.2, 0.13, { send: 0.6, vib: [6, 8] }); s.noise(0, { d: 0.35, a: 0.05, g: 0.16, f: 1400, via: 4800, to: 1600, q: 2 }); },
  gust: (s) => { s.noise(0, { d: 1.0, a: 0.16, g: 0.55, f: 320, via: 1500, to: 260, q: 0.9, trem: [6, 0.3], send: 0.3 }); s.noise(0.05, { d: 0.8, a: 0.2, g: 0.16, f: 2600, via: 4600, to: 1800, q: 2.4 }); },
  bull: (s) => { for (const x of [1, 1.498, 0.5]) s.tone(0, { f: 92 * x, via: 138 * x, to: 74 * x, d: 1.25, a: 0.12, g: 0.24, type: 'sawtooth', vib: [21, 9], drive: 3.5, bp: [620, 420], q: 0.8, send: 0.4 }); s.noise(0, { d: 1.1, a: 0.12, g: 0.16, f: 500, to: 240, q: 0.8, trem: [21, 0.6] }); },
  // ---- Phép thuật ----
  magic: (s) => { [587, 740, 880, 1175, 1480].forEach((f, i) => ping(s, i * 0.045, f, 0.42, 0.085, { vib: [7, 5] })); s.noise(0, { d: 0.55, a: 0.18, g: 0.07, f: 1900, to: 6800, q: 1.4 }); },
  shimmer: (s) => s.many(13, 0.7, (t) => ping(s, t, 1046 * [1, 1.125, 1.25, 1.5, 1.667, 2, 2.25][Math.floor(Math.random() * 7)], rnd(0.25, 0.7), rnd(0.02, 0.05), { send: 0.6, pan: rnd(-0.7, 0.7) })),
  sparkle: (s) => [1568, 2093, 2637].forEach((f, i) => ping(s, i * 0.05, f, 0.28, 0.07)),
  twinkle: (s) => [1319, 1760, 2093, 2637, 3136].forEach((f, i) => ping(s, i * 0.06, f, 0.26, 0.075, { type: 'triangle' })),
  portal: (s) => { s.tone(0, { f: 92, via: 240, to: 130, d: 0.75, a: 0.09, g: 0.3, type: 'sawtooth', vib: [11, 24], lp: [900, 380], send: 0.4 }); s.noise(0, { d: 0.8, a: 0.13, g: 0.16, f: 480, via: 1900, to: 700, q: 3.4, trem: [9, 0.6], send: 0.3 }); },
  blackhole: (s) => { s.tone(0, { f: 128, to: 29, d: 1.35, a: 0.12, g: 0.6, drive: 1.6 }); s.noise(0, { d: 1.35, a: 0.6, g: 0.3, f: 240, to: 2700, q: 2, send: 0.4 }); s.tone(0.2, { f: 1900, to: 160, d: 1.05, a: 0.4, g: 0.05, send: 0.5 }); },
  timestop: (s) => { s.tone(0, { f: 1300, to: 42, d: 0.62, g: 0.24, type: 'sawtooth', lp: [5200, 200], send: 0.5 }); thump(s, 0.02, 92, 30, 0.7, 0.6); for (let i = 0; i < 3; i++) s.noise(0.2 + i * 0.16, { d: 0.02, g: 0.12, f: 3600, q: 4 }); },
  // ---- Truyện tranh ----
  pop: (s) => { s.tone(0, { f: 330, to: 980, d: 0.065, g: 0.32 }); s.noise(0, { d: 0.025, g: 0.16, f: 2100 }); },
  fallwhistle: (s) => s.tone(0, { f: 1880, to: 460, d: 0.85, a: 0.03, g: 0.11, vib: [7, 22], send: 0.25 }),
  launch: (s) => { s.noise(0, { d: 0.7, a: 0.05, g: 0.45, f: 380, via: 1750, to: 700, q: 0.6 }); thump(s, 0, 96, 48, 0.42, 0.45); },
  robot: (s) => [440, 660, 550, 880].forEach((f, i) => s.tone(i * 0.075, { f, d: 0.06, g: 0.1, type: 'square', lp: [2600] })),
  cluck: (s) => { for (const [t, f] of [[0, 520], [0.13, 610], [0.25, 820]]) s.tone(t, { f, via: f * 1.7, to: f * 0.8, d: 0.08, a: 0.006, g: 0.2, type: 'sawtooth', bp: [1500, 1100], q: 1.8 }); },
  // ---- Công nghệ ----
  laser: (s) => { s.tone(0, { f: 2100, to: 190, d: 0.24, g: 0.17, type: 'sawtooth', lp: [6500, 700], send: 0.25 }); s.tone(0, { f: 1050, to: 95, d: 0.24, g: 0.14, type: 'square', lp: [2600, 400] }); s.noise(0, { d: 0.09, g: 0.12, f: 5200 }); },
  charge: (s) => { s.tone(0, { f: 96, to: 780, d: 0.12, hold: 0.42, a: 0.1, glide: 0.62, g: 0.13, type: 'sawtooth', lp: [500, 4200], send: 0.25 }); s.tone(0, { f: 192, to: 1570, d: 0.12, hold: 0.42, a: 0.16, glide: 0.62, g: 0.05 }); s.noise(0, { d: 0.1, hold: 0.35, a: 0.25, g: 0.09, f: 700, to: 5600, q: 1.6 }); },
  lock: (s) => { for (const t of [0, 0.095]) s.tone(t, { f: 1320, d: 0.05, g: 0.11, type: 'square', lp: [3800] }); },
  scan: (s) => { s.tone(0, { f: 640, to: 1500, d: 0.95, a: 0.06, g: 0.06, type: 'triangle', vib: [18, 50], send: 0.3 }); s.noise(0, { d: 0.95, a: 0.1, g: 0.09, f: 1100, to: 3300, q: 5, trem: [22, 0.8, 'square'] }); },
  orbital: (s) => { for (const x of [1, 1.006, 0.5]) s.tone(0, { f: 74 * x, d: 0.75, hold: 0.3, a: 0.015, g: 0.26, type: 'sawtooth', drive: 3, lp: [2900, 260], send: 0.35 }); s.noise(0, { d: 0.9, a: 0.01, g: 0.36, f: 1900, to: 420, q: 0.6, trem: [31, 0.5] }); },
  sonic: (s) => { s.noise(0, { d: 0.34, a: 0.012, g: 0.55, f: 5200, to: 260, q: 0.7, send: 0.4 }); thump(s, 0.03, 150, 34, 0.55, 0.85, { drive: 2 }); },
  glitch: (s) => s.many(11, 0.24, (t) => s.tone(t, { f: rnd(160, 3300), d: rnd(0.008, 0.035), g: rnd(0.04, 0.12), type: 'square', lp: [4200], pan: rnd(-0.6, 0.6) })),
  thunder: (s) => { s.noise(0, { d: 0.09, g: 0.75, f: 2700, type: 'highpass', q: 0.4 }); s.noise(0.01, { d: 1.05, g: 0.8, f: 900, to: 70, type: 'lowpass', color: 'brown', trem: [17, 0.55], send: 0.5 }); s.many(6, 0.3, (t) => s.noise(t, { d: 0.05, g: rnd(0.1, 0.36), f: rnd(900, 3800), q: 0.9 })); },
  // ---- Thế giới khối ----
  coin: (s) => { s.tone(0, { f: 1047, d: 0.06, g: 0.1, type: 'square', lp: [5200] }); s.tone(0.065, { f: 1568, d: 0.32, g: 0.11, type: 'square', lp: [5200, 2600] }); },
  dig: (s) => { s.noise(0, { d: 0.075, g: 0.5, f: 520, q: 0.9 }); s.noise(0.01, { d: 0.05, g: 0.22, f: 1900, q: 1.6 }); thump(s, 0, 130, 72, 0.07, 0.3); },
  fuse: (s) => s.noise(0, { d: 0.17, g: 0.13, f: 5600, type: 'highpass', trem: [38, 0.8, 'square'] }),
  ko: (s) => { SFX.boom(s); [196, 294, 392, 587].forEach((f) => s.tone(0.03, { f, d: 1.1, a: 0.006, g: 0.1, type: 'sawtooth', lp: [5200, 500], send: 0.45, detune: rnd(-9, 9) })); },
  // ---- Giao diện ----
  tap: (s) => { s.tone(0, { f: 660, to: 520, d: 0.035, g: 0.09, type: 'triangle' }); s.noise(0, { d: 0.012, g: 0.06, f: 3200 }); },
  open: (s) => { s.tone(0, { f: 392, to: 523, d: 0.11, g: 0.07, type: 'triangle', send: 0.2 }); },
  close: (s) => { s.tone(0, { f: 494, to: 349, d: 0.1, g: 0.06, type: 'triangle', send: 0.2 }); },
  start: (s) => { [294, 440, 587, 880].forEach((f, i) => ping(s, i * 0.07, f, 0.7, 0.13, { type: 'triangle' })); thump(s, 0, 110, 55, 0.3, 0.4); },
  win: (s) => { [523, 659, 784, 1047].forEach((f, i) => { ping(s, i * 0.12, f, 0.9, 0.15, { type: 'triangle' }); ping(s, i * 0.12, f / 2, 0.9, 0.08, { type: 'triangle' }); }); [1047, 1319, 1568].forEach((f) => ping(s, 0.5, f, 1.6, 0.08)); },
  lose: (s) => [440, 415, 349, 262].forEach((f, i) => { ping(s, i * 0.19, f, 0.85, 0.13, { type: 'triangle' }); ping(s, i * 0.19, f / 2, 0.8, 0.09); }),
  draw: (s) => [440, 554, 494].forEach((f, i) => ping(s, i * 0.16, f, 0.7, 0.12, { type: 'triangle' })),
  tick: (s) => s.noise(0, { d: 0.018, g: 0.16, f: 3300, q: 5 }),
  low: (s) => { for (const t of [0, 0.14]) ping(s, t, 880, 0.1, 0.16, { type: 'square', lp: [2400], send: 0.1 }); },
  notify: (s) => { ping(s, 0, 784, 0.25, 0.13, { type: 'triangle' }); ping(s, 0.09, 1175, 0.4, 0.12, { type: 'triangle' }); },
  error: (s) => { s.tone(0, { f: 190, to: 150, d: 0.16, g: 0.13, type: 'square', lp: [900] }); },
  chat: (s) => { s.tone(0, { f: 620, to: 840, d: 0.07, g: 0.12 }); },
};
