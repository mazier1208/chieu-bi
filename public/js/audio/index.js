// Bộ trộn âm thanh của trò chơi: hiệu ứng, nhạc nền, độ vang và âm lượng.
import { Synth } from './synth.js';
import { SFX, PLACE } from './sfx.js';
import { Music } from './music.js';

function impulse(ctx, len = 1.9) {
  const n = Math.floor(ctx.sampleRate * len); const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const k = i / n; const w = (Math.random() * 2 - 1) * (1 - k) ** 3.1; l += (w - l) * (0.75 - 0.6 * k); d[i] = l * (i < 300 ? i / 300 : 1); } }
  return b;
}
export function buildGraph(ctx) {
  const master = ctx.createDynamicsCompressor(); master.threshold.value = -13; master.knee.value = 14; master.ratio.value = 7; master.attack.value = 0.003; master.release.value = 0.22;
  const out = ctx.createGain(); out.gain.value = 0.9; master.connect(out); out.connect(ctx.destination);
  const bus = (g) => { const dry = ctx.createGain(); dry.gain.value = g; dry.connect(master); const wet = ctx.createGain(); wet.gain.value = 0.55; const rev = ctx.createConvolver(); rev.buffer = impulse(ctx); wet.connect(rev); rev.connect(dry); return { dry, wet }; };
  return { out, sfx: bus(0.8), music: bus(0.5) };
}

class Audio {
  constructor() { this.volume = { sfx: 0.8, music: 0.45 }; this.on = true; this.theme = 'codien'; this.wantMusic = false; this.last = new Map(); }
  // Trình duyệt chỉ cho phát tiếng sau khi người dùng chạm vào trang.
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && this.on) this.ctx.resume().catch(() => {}); return; }
    const C = window.AudioContext ?? window.webkitAudioContext; if (!C) return;
    try { this.ctx = new C({ latencyHint: 'interactive' }); } catch { return; }
    this.graph = buildGraph(this.ctx); this.s = new Synth(this.ctx, this.graph.sfx.dry, this.graph.sfx.wet); this.m = new Music(new Synth(this.ctx, this.graph.music.dry, this.graph.music.wet)); this.apply(0.01); if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); this.sync();
  }
  apply(dur = 0.12) { if (!this.ctx) return; const t = this.ctx.currentTime; const set = (p, v) => p.setTargetAtTime(v, t, dur); set(this.graph.out.gain, this.on ? 0.9 : 0); set(this.graph.sfx.dry.gain, this.volume.sfx ** 1.5); set(this.graph.music.dry.gain, this.volume.music ** 1.5 * (this.ducked ? 0.35 : 1)); }
  set({ on, sfx, music }) { if (on !== undefined) this.on = on; if (sfx !== undefined) this.volume.sfx = sfx; if (music !== undefined) this.volume.music = music; this.apply(); this.sync(); if (this.ctx && this.on) this.ctx.resume().catch(() => {}); }
  setTheme(arena, set) { this.theme = arena; this.set3d = set ?? arena; this.sync(); }
  music(want) { this.wantMusic = want; this.sync(); }
  sync() { if (!this.m) return; if (this.wantMusic && this.on && this.volume.music > 0.01 && !document.hidden) this.m.play(this.theme); else this.m.stop(); }
  // Hạ nhạc nền khi đang diễn chiêu.
  duck(v) { this.ducked = v; this.apply(v ? 0.08 : 0.5); }
  play(name, { vol = 1, rate = 1 } = {}) {
    if (!this.ctx || !this.on || this.volume.sfx < 0.01 || this.ctx.state !== 'running' || document.hidden) return;
    const f = name === 'place' ? PLACE[this.set3d] ?? PLACE.codien : SFX[name]; if (!f) return;
    const now = this.ctx.currentTime; if (now - (this.last.get(name) ?? -1) < 0.018) return; this.last.set(name, now);
    try { f(this.s.at(now + 0.004, rate * (1 + (Math.random() - 0.5) * 0.05), vol)); } catch (e) { console.warn('âm thanh', name, e); }
  }
}
export const audio = new Audio();
document.addEventListener?.('visibilitychange', () => { audio.sync(); });
