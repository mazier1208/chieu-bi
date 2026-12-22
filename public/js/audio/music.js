// Nhạc nền tự sinh: mỗi bối cảnh một nhịp, một thang âm và một dàn nhạc cụ riêng, chơi mãi không lặp y hệt.
import { rnd } from './synth.js';

const N = (m) => 440 * 2 ** ((m - 69) / 12);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const near = (scale, m) => scale.reduce((b, x) => (Math.abs(x - m) < Math.abs(b - m) ? x : b), scale[0]);
const range = (pcs, lo, hi) => { const o = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12)) o.push(m); return o; };

// Nhạc cụ
const pad = (s, t, notes, d, g, o = {}) => { for (const m of notes) for (const q of [-6, 7]) s.tone(t, { f: N(m), d: d * 0.55, a: d * 0.35, hold: d * 0.2, g: g / notes.length, type: 'sawtooth', detune: q, lp: [o.lp ?? 700, (o.lp ?? 700) * 0.7], send: 0.5, ...o.tone }); };
const keys = (s, t, m, g, d = 1.9) => { const f = N(m); s.tone(t, { f, d, g, a: 0.003, fm: [2, 0.8, 0.12], send: 0.35 }); s.tone(t, { f: f * 2, d: d * 0.5, g: g * 0.28, a: 0.002, send: 0.3 }); s.tone(t, { f: f * 3.01, d: d * 0.22, g: g * 0.1, a: 0.002 }); };
const kick = (s, t, g) => s.tone(t, { f: 120, to: 42, d: 0.22, g, a: 0.002, glide: 0.09 });
const hat = (s, t, g, d = 0.03) => s.noise(t, { d, g, f: 8200, type: 'highpass', a: 0.001 });
const snare = (s, t, g, d = 0.13) => { s.noise(t, { d, g, f: 1900, q: 0.5, a: 0.001, send: 0.35 }); s.tone(t, { f: 210, to: 150, d: 0.08, g: g * 0.6 }); };
const flute = (s, t, m, d, g, from) => { const f = N(m); s.tone(t, { f: from ? N(from) : f, to: from ? f : undefined, glide: 0.09, d: d * 0.4, a: 0.09, hold: d * 0.55, g, vib: [5.2, f * 0.007], send: 0.6 }); s.tone(t, { f: f * 2, d: d * 0.4, a: 0.1, hold: d * 0.5, g: g * 0.16, send: 0.5 }); s.noise(t, { d: d * 0.4, a: 0.05, hold: d * 0.45, g: g * 0.13, f: f * 2.2, q: 2.4, send: 0.4 }); };

const line = (state, scale, lo, hi, leap = 0.2) => { const list = scale.filter((m) => m >= lo && m <= hi); let i = list.indexOf(near(list, state.m ?? (lo + hi) / 2)); i += Math.random() < leap ? pick([-3, 3, 2, -2]) : pick([-1, 1, 1, -1, 0]); i = Math.max(0, Math.min(list.length - 1, i)); state.m = list[i]; return list[i]; };

// Mỗi bài: bpm, số bước mỗi ô nhịp, play(s, giờ, bước, ô nhịp, dài một bước, trạng thái)
export const SONGS = {
  codien: { bpm: 76, steps: 6, div: 2, gain: 0.85,
    chords: [[53, 57, 60, 64], [50, 57, 60, 65], [46, 53, 58, 62], [48, 55, 58, 62], [45, 52, 57, 60], [50, 57, 62, 65], [43, 50, 58, 62], [48, 52, 58, 64]],
    play(s, t, i, bar, L, st) { const c = this.chords[bar % 8]; const seq = [c[0], c[1], c[2], c[3], c[2], c[1]]; keys(s, t + rnd(0, 0.012), seq[i], i ? 0.055 : 0.1, i ? 1.3 : 2.4); if (bar % 16 > 1 && ((i === 0 && Math.random() < 0.85) || (i === 3 && Math.random() < 0.5) || (i === 5 && Math.random() < 0.28))) { const sc = range([0, 2, 4, 5, 7, 9, 10], 69, 86); const m = i === 0 ? near(range(c.map((x) => x % 12), 69, 84), st.m ?? 76) : line(st, sc, 69, 86); st.m = m; keys(s, t + 0.015, m, 0.085, 2.1); } if (i === 0 && bar % 2 === 0) pad(s, t, [c[1], c[2] + 12], L * 12, 0.03, { lp: 520 }); } },

  cotrang: { bpm: 66, steps: 8, div: 2, gain: 1,
    roots: [50, 50, 55, 57, 50, 53, 55, 50],
    play(s, t, i, bar, L, st) { const sc = range([2, 5, 7, 9, 0], 50, 88); const r = this.roots[bar % 8]; if (i === 0) { s.pluck(t, { f: N(r - 12), d: 2.6, g: 0.24, bright: 0.25, send: 0.35 }); if (bar % 4 === 0) s.tone(t, { f: 88, to: 58, d: 0.9, g: 0.2, a: 0.004, send: 0.4 }); } if (i === 4) s.pluck(t, { f: N(r), d: 2, g: 0.13, bright: 0.35, send: 0.3 });
      const play = [1, 0, 0.5, 0.25, 0.55, 0.2, 0.6, 0.3][i]; if (Math.random() < play * 0.8) { const m = line(st, sc, 62, 84, 0.25); s.pluck(t + rnd(0, 0.01), { f: N(m), d: 2, g: rnd(0.12, 0.19), bright: 0.62, send: 0.4, pan: 0.2, bend: Math.random() < 0.28 ? 0.944 : undefined }); if (Math.random() < 0.1) s.pluck(t + L * 0.5, { f: N(near(sc, m + 3)), d: 1.6, g: 0.1, bright: 0.6, send: 0.4 }); }
      if (bar % 8 === 7 && i === 6) for (let k = 0; k < 9; k++) s.pluck(t + k * 0.055, { f: N(sc[Math.min(sc.length - 1, 6 + k)]), d: 1.5, g: 0.055 + k * 0.006, bright: 0.7, send: 0.5 });
      if (bar % 8 >= 2 && bar % 8 < 6 && (i === 0 || (i === 4 && Math.random() < 0.6))) { const old = st.fl; st.fl = line({ m: st.fl ?? 74 }, sc, 69, 81, 0.3); flute(s, t, st.fl, L * (i ? 3 : 3.8), 0.075, Math.random() < 0.5 ? old : undefined); } if (i === 2 && bar % 2) s.noise(t, { d: 0.05, g: 0.04, f: 2400, q: 6, send: 0.5 }); } },

  // Đường xa: nhịp vó ngựa thong thả, mõ gỗ, chuông chùa, sáo và đàn gảy.
  tayduky: { bpm: 88, steps: 8, div: 2, gain: 0.95,
    roots: [43, 43, 48, 50, 45, 40, 48, 50],
    play(s, t, i, bar, L, st) { const sc = range([7, 9, 11, 2, 4], 50, 90); const r = this.roots[bar % 8]; const hot = bar % 16 >= 8; if (i === 0) { s.pluck(t, { f: N(r), d: 2.2, g: 0.22, bright: 0.3, send: 0.3 }); if (bar % 8 === 0) { s.tone(t, { f: 196, d: 4.2, g: 0.085, a: 0.003, fm: [1.41, 1.6, 0.2], send: 0.7 }); s.tone(t, { f: 392.6, d: 2.6, g: 0.03, a: 0.003, send: 0.7 }); } if (bar % 4 === 0) pad(s, t, [r + 12, r + 19, r + 24], L * 26, 0.05, { lp: 620 }); } if (i === 3 || i === 6) s.pluck(t, { f: N(r + (i === 3 ? 7 : 12)), d: 1.4, g: 0.1, bright: 0.4, send: 0.25 });
      if (hot && [0, 2, 3, 4, 6, 7].includes(i)) s.noise(t, { d: 0.035, g: i % 4 ? 0.028 : 0.05, f: i % 4 === 3 ? 900 : 1250, q: 7, send: 0.3 }); else if (!hot && i === 4) s.noise(t, { d: 0.05, g: 0.045, f: 760, q: 9, send: 0.45 }); if (hot && i === 0) s.tone(t, { f: 96, to: 60, d: 0.5, g: 0.17, a: 0.003, send: 0.35 });
      if (bar % 8 > 0 && Math.random() < [0.75, 0.2, 0.45, 0.3, 0.6, 0.2, 0.5, 0.3][i] * (hot ? 0.95 : 0.6)) { const m = line(st, sc, 64, 86, 0.24); s.pluck(t + rnd(0, 0.01), { f: N(m), d: 1.5, g: rnd(0.1, 0.16), bright: 0.68, send: 0.35, pan: -0.2 }); }
      if (bar % 8 >= 2 && bar % 8 < 7 && (i === 0 || (i === 5 && Math.random() < 0.5))) { const old = st.fl; st.fl = line({ m: st.fl ?? 76 }, sc, 69, 83, 0.3); flute(s, t, st.fl, L * (i ? 2.6 : 4.4), 0.07, Math.random() < 0.4 ? old : undefined); } } },

  truyentranh: { bpm: 112, steps: 8, div: 2, gain: 0.8, swing: 0.16,
    chords: [[48, 52, 55, 57], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53], [48, 52, 55, 58], [53, 57, 60, 62], [50, 53, 57, 60], [43, 47, 53, 57]],
    play(s, t, i, bar, L, st) { const c = this.chords[bar % 8]; const walk = [c[0], null, c[1], null, c[2], null, c[1] + (bar % 2 ? 1 : -1), null][i]; if (walk) { s.tone(t, { f: N(walk - 12), d: 0.26, g: 0.24, type: 'triangle', lp: [900, 300] }); s.noise(t, { d: 0.02, g: 0.03, f: 1200 }); } if (i % 2) for (const m of c.slice(1)) s.pluck(t, { f: N(m + 12), d: 0.32, g: 0.05, bright: 0.5, send: 0.1 }); hat(s, t, i % 2 ? 0.035 : 0.018); if (i === 2 || i === 6) s.noise(t, { d: 0.05, g: 0.1, f: 1700, q: 1.8, send: 0.15 }); if (i === 0) kick(s, t, 0.16);
      if (bar % 8 > 1 && Math.random() < [0.6, 0.35, 0.4, 0.5, 0.35, 0.3, 0.5, 0.2][i]) { const m = i % 4 ? line(st, range([0, 2, 4, 7, 9, 3], 67, 86), 67, 86, 0.3) : near(range(c.map((x) => x % 12), 67, 86), st.m ?? 76); st.m = m; s.tone(t, { f: N(m), d: 0.42, g: 0.075, a: 0.002, fm: [4, 0.5, 0.05], vib: [6, 4], send: 0.25 }); } } },

  sieuanhhung: { bpm: 104, steps: 8, div: 2, gain: 0.85,
    chords: [[38, 50, 53, 57], [38, 50, 53, 57], [34, 46, 50, 53], [36, 48, 52, 55], [38, 50, 53, 57], [41, 48, 53, 57], [43, 46, 50, 55], [45, 49, 52, 57]],
    play(s, t, i, bar, L) { const c = this.chords[bar % 8]; const os = [0, 0, 2, 0, 1, 0, 2, 3][i]; const hot = bar % 16 >= 8; s.tone(t, { f: N(c[Math.max(1, os)] - (os ? 0 : 12)), d: 0.13, a: 0.008, g: i % 2 ? 0.05 : 0.085, type: 'sawtooth', lp: [hot ? 1500 : 850, 320], send: 0.2 }); if (i === 0) { pad(s, t, [c[1], c[2], c[3]], L * 8, hot ? 0.13 : 0.085, { lp: hot ? 1100 : 620 }); s.tone(t, { f: N(c[0]), d: L * 6, a: 0.04, g: 0.1, type: 'triangle', lp: [420] }); } if ([0, 3, 6].includes(i)) s.tone(t, { f: i ? 104 : 88, to: 46, d: 0.36, g: i ? 0.13 : 0.24, a: 0.003, glide: 0.12, send: 0.35 }); if (hot && (i === 2 || i === 5)) s.noise(t, { d: 0.06, g: 0.045, f: 3200, q: 0.8, send: 0.4 });
      if (hot && bar % 2 === 0 && (i === 0 || i === 4)) s.tone(t, { f: N(c[i ? 3 : 2] + 12), d: L * 2, a: 0.06, hold: L, g: 0.05, type: 'sawtooth', lp: [1900, 900], vib: [5, 3], send: 0.6 }); } },

  khoi: { bpm: 80, steps: 8, div: 2, gain: 1,
    chords: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59], [40, 47, 55, 59], [45, 52, 55, 60], [50, 53, 57, 60], [43, 50, 53, 59]],
    play(s, t, i, bar, L, st) { const c = this.chords[bar % 8]; if (i === 0) { keys(s, t, c[0], 0.09, 3); pad(s, t, [c[1], c[2], c[3]], L * 8, 0.05, { lp: 780, tone: { type: 'triangle' } }); } if (i % 2 === 0 && bar % 8 > 0) keys(s, t + rnd(0, 0.01), c[[1, 2, 3, 2][i / 2]] + 12, 0.045, 1.8);
      if (bar % 8 > 1 && Math.random() < [0.65, 0.12, 0.4, 0.2, 0.5, 0.15, 0.35, 0.2][i]) { const m = i ? line(st, range([0, 2, 4, 7, 9, 11], 72, 91), 72, 91, 0.22) : near(range(c.map((x) => x % 12), 72, 91), st.m ?? 79); st.m = m; for (const k of [0, 1, 2]) s.tone(t + k * L * 1.5, { f: N(m), d: 0.34, a: 0.004, g: 0.042 * 0.42 ** k, type: 'square', lp: [2100, 900], send: 0.25, pan: k % 2 ? 0.35 : -0.25 }); } } },

  neon: { bpm: 98, steps: 16, div: 4, gain: 0.8,
    chords: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 53, 57, 60], [50, 57, 62, 65], [40, 56, 59, 64]],
    play(s, t, i, bar, L) { const c = this.chords[bar % 8]; const sweep = 900 + 700 * Math.sin(bar * 0.45 + i * 0.03); if (i % 2 === 0) s.tone(t, { f: N(c[0] - 12), d: 0.12, a: 0.004, g: 0.17, type: 'sawtooth', lp: [620, 190] }); const arp = [0, 1, 2, 3, 2, 1, 3, 2][i % 8]; const m = c[Math.max(1, arp)] + (i % 8 > 3 ? 12 : 0) + 12; for (const k of [0, 1]) s.tone(t + k * L * 3, { f: N(m), d: 0.13, a: 0.003, g: 0.04 * (k ? 0.4 : 1), type: 'sawtooth', lp: [sweep * 1.8, sweep * 0.6], send: 0.25, pan: k ? 0.4 : -0.25 });
      if (i === 0) pad(s, t, c.slice(1), L * 16, 0.085, { lp: 980 }); if (bar % 16 > 1) { if (i % 8 === 0 || i === 10) kick(s, t, 0.27); if (i === 4 || i === 12) snare(s, t, 0.085, 0.17); if (i % 4 === 2) hat(s, t, 0.026, 0.05); } if (bar % 8 > 3 && (i === 0 || i === 6 || i === 11)) s.tone(t, { f: N(c[i ? (i === 6 ? 3 : 2) : 2] + 24), d: 0.55, a: 0.01, g: 0.038, type: 'square', lp: [2400, 900], vib: [5.5, 7], send: 0.55 }); } },
};

export class Music {
  constructor(synth) { this.s = synth; this.song = null; this.timer = 0; }
  play(id) { if (this.id === id && this.timer) return; this.stop(); const song = SONGS[id]; if (!song) return; this.id = id; this.song = song; this.i = 0; this.bar = 0; this.st = {}; this.next = this.s.ctx.currentTime + 0.12; this.timer = setInterval(() => this.pump(), 90); this.pump(); }
  stop() { clearInterval(this.timer); this.timer = 0; this.id = null; }
  pump(until = this.s.ctx.currentTime + 0.32) {
    const { s, song } = this; const L = 60 / song.bpm / song.div; const now = s.ctx.currentTime; if (this.next < now - 0.5) this.next = now + 0.05;
    while (this.next < until) { const sw = song.swing && this.i % 2 ? L * song.swing : 0; s.at(this.next + sw, 1, song.gain); song.play(s, 0, this.i, this.bar, L, this.st); this.next += L; if (++this.i >= song.steps) { this.i = 0; this.bar++; } }
  }
}
