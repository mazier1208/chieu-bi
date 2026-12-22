// Bộ tổng hợp âm thanh nhỏ gọn: âm có cao độ, tiếng ồn lọc, dây gảy. Không dùng tệp ghi âm nào.
const { random, max, min, pow, PI } = Math;

export class Synth {
  constructor(ctx, dry, wet) {
    this.ctx = ctx; this.dry = dry; this.wet = wet; this.t0 = 0; this.rate = 1; this.vol = 1; this.voices = 0; this.cache = new Map();
    const make = (brown) => { const n = ctx.sampleRate * 2; const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = random() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; };
    this.white = make(false); this.brown = make(true);
  }
  at(t, rate = 1, vol = 1) { this.t0 = t; this.rate = rate; this.vol = vol; return this; }
  // Nối vào ngõ ra khô và ngõ vang.
  route(node, send, pan) {
    let o = node;
    if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); o = p; }
    o.connect(this.dry);
    if (send && this.wet) { const g = this.ctx.createGain(); g.gain.value = send; o.connect(g); g.connect(this.wet); }
  }
  env(t, { a = 0.004, d = 0.2, g = 0.3, hold = 0 }) {
    const n = this.ctx.createGain(); const v = max(0.0001, g * this.vol); const p = n.gain;
    p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(v, t + a); if (hold) p.setValueAtTime(v, t + a + hold); p.exponentialRampToValueAtTime(0.0001, t + a + hold + d); return n;
  }
  // Âm có cao độ. f → to: trượt cao độ; fm: [tỉ lệ, độ sâu, thời gian tắt]; vib: [tốc độ, độ sâu]; lp: [từ, đến]
  tone(dt, o) {
    const { ctx } = this; const { f = 440, to, via, d = 0.2, a = 0.004, hold = 0, type = 'sine', fm, vib, lp, bp, send = 0, pan = 0, detune = 0, drive } = o;
    if (this.voices > 90) return; const t = this.t0 + dt; const len = a + hold + d + 0.02; const k = this.rate;
    const osc = ctx.createOscillator(); osc.type = type; osc.detune.value = detune; const p = osc.frequency; p.setValueAtTime(max(8, f * k), t);
    if (via) { p.exponentialRampToValueAtTime(max(8, via * k), t + len * 0.4); p.exponentialRampToValueAtTime(max(8, (to ?? f) * k), t + len); } else if (to) p.exponentialRampToValueAtTime(max(8, to * k), t + (o.glide ?? len));
    const extra = [];
    if (fm) { const m = ctx.createOscillator(); m.frequency.value = f * k * fm[0]; const g = ctx.createGain(); g.gain.setValueAtTime(f * k * fm[1], t); g.gain.exponentialRampToValueAtTime(0.01, t + (fm[2] ?? d)); m.connect(g); g.connect(p); extra.push(m); }
    if (vib) { const m = ctx.createOscillator(); m.frequency.value = vib[0]; const g = ctx.createGain(); g.gain.value = vib[1]; m.connect(g); g.connect(p); extra.push(m); }
    let n = osc;
    if (drive) { const w = ctx.createWaveShaper(); w.curve = this.curve(drive); n.connect(w); n = w; }
    if (lp || bp) { const q = ctx.createBiquadFilter(); q.type = lp ? 'lowpass' : 'bandpass'; const [x, y] = lp ?? bp; q.frequency.setValueAtTime(x, t); if (y) q.frequency.exponentialRampToValueAtTime(y, t + len); q.Q.value = o.q ?? (lp ? 0.8 : 2); n.connect(q); n = q; }
    const e = this.env(t, o); n.connect(e); this.route(e, send, pan);
    for (const s of [osc, ...extra]) { s.start(t); s.stop(t + len); }
    this.voices++; osc.onended = () => { this.voices--; e.disconnect(); };
  }
  // Tiếng ồn qua bộ lọc quét tần số.
  noise(dt, o) {
    const { ctx } = this; const { d = 0.2, a = 0.003, hold = 0, type = 'bandpass', f = 1000, to, via, q = 0.8, color = 'white', send = 0, pan = 0, speed = 1, trem } = o;
    if (this.voices > 90) return; const t = this.t0 + dt; const len = a + hold + d + 0.02; const k = pow(this.rate, 0.7);
    const s = ctx.createBufferSource(); s.buffer = color === 'brown' ? this.brown : this.white; s.loop = true; s.playbackRate.value = speed;
    const b = ctx.createBiquadFilter(); b.type = type; b.Q.value = q; const p = b.frequency; p.setValueAtTime(min(18000, f * k), t);
    if (via) { p.exponentialRampToValueAtTime(min(18000, via * k), t + len * 0.45); p.exponentialRampToValueAtTime(min(18000, (to ?? f) * k), t + len); } else if (to) p.exponentialRampToValueAtTime(min(18000, to * k), t + len);
    s.connect(b); let n = b; const extra = [];
    if (trem) { const g = ctx.createGain(); g.gain.value = 1 - trem[1] / 2; const m = ctx.createOscillator(); m.type = trem[2] ?? 'sine'; m.frequency.value = trem[0]; const mg = ctx.createGain(); mg.gain.value = trem[1] / 2; m.connect(mg); mg.connect(g.gain); n.connect(g); n = g; extra.push(m); }
    const e = this.env(t, o); n.connect(e); this.route(e, send, pan); s.start(t, random() * 1.5); s.stop(t + len); for (const m of extra) { m.start(t); m.stop(t + len); }
    this.voices++; s.onended = () => { this.voices--; e.disconnect(); };
  }
  curve(k) { let c = this.cache.get(`c${k}`); if (!c) { c = new Float32Array(257); for (let i = 0; i < 257; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * k); } this.cache.set(`c${k}`, c); } return c; }
  // Dây gảy (Karplus–Strong) dựng sẵn vào bộ đệm rồi dùng lại.
  pluckBuffer(f, dur, bright) {
    const key = `p${f.toFixed(1)}|${dur}|${bright}`; let b = this.cache.get(key); if (b) return b;
    const sr = this.ctx.sampleRate; const n = Math.floor(sr * dur); b = this.ctx.createBuffer(1, n, sr); const d = b.getChannelData(0); const N = max(2, Math.floor(sr / f)); const buf = new Float32Array(N); let l = 0; for (let i = 0; i < N; i++) { const w = random() * 2 - 1; l += (w - l) * bright; buf[i] = l; }
    const damp = 0.5 * pow(10, -3 / (f * dur * 1.15)); let j = 0; for (let i = 0; i < n; i++) { const x = buf[j]; const y = buf[(j + 1) % N]; d[i] = x; buf[j] = (x + y) * damp; j = (j + 1) % N; }
    let m = 0; for (let i = 0; i < n; i++) m = max(m, Math.abs(d[i])); const fade = sr * 0.05; for (let i = 0; i < n; i++) d[i] = (d[i] / (m || 1)) * min(1, (n - i) / fade); this.cache.set(key, b); return b;
  }
  pluck(dt, { f, d = 1.6, g = 0.3, bright = 0.5, send = 0.2, pan = 0, bend }) {
    const { ctx } = this; const t = this.t0 + dt; const s = ctx.createBufferSource(); s.buffer = this.pluckBuffer(f, d, bright); s.playbackRate.setValueAtTime(this.rate * (bend ?? 1), t); if (bend) s.playbackRate.exponentialRampToValueAtTime(this.rate, t + 0.12);
    const e = ctx.createGain(); e.gain.value = g * this.vol; s.connect(e); this.route(e, send, pan); s.start(t); this.voices++; s.onended = () => { this.voices--; e.disconnect(); };
  }
  many(n, span, fn, curve = 1) { for (let i = 0; i < n; i++) fn(span * pow(random(), curve), i, n); }
}
export const rnd = (a, b) => a + (b - a) * random();
export const TAU = 2 * PI;
