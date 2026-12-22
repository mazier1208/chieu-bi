// Đồng hồ cờ: mỗi bên một quỹ giờ, cộng giây sau mỗi nước, có thể tạm giữ khi đang diễn hoạt cảnh.
export class Clock {
  constructor({ base, inc }, { onflag, ontick } = {}) { this.base = base; this.inc = inc; this.ms = [base, base]; this.run = null; this.held = false; this.onflag = onflag; this.ontick = ontick; this.timer = setInterval(() => this.tick(), 100); }
  settle() { const now = performance.now(); if (this.at > now && !this.held) return; if (this.run !== null && !this.held) this.ms[this.run] = Math.max(0, this.ms[this.run] - (now - this.at)); this.at = now; }
  tick() { this.settle(); if (this.run !== null && !this.held && this.ms[this.run] <= 0 && !this.dead) { this.dead = true; this.onflag?.(this.run); } this.ontick?.(); }
  start(color) { this.settle(); this.run = color; this.dead = false; }
  // Bên color vừa đi xong: cộng giây rồi chuyển lượt.
  press(color) { this.settle(); if (this.run === color) this.ms[color] += this.inc; this.run = color ^ 1; }
  hold(on) { if (this.held === on) return; this.settle(); this.held = on; if (on) this.at = Math.min(this.at, performance.now()); }
  stop() { this.settle(); this.run = null; }
  // Đồng bộ với máy chủ: ms còn lại của hai bên tại thời điểm at, bên đang chạy, delay là phần giờ chưa bắt đầu trừ.
  sync(ms, run, delay = 0, at = performance.now()) { this.ms = [...ms]; this.run = run; this.dead = false; this.at = at + delay; }
  left(color) { let v = this.ms[color]; if (this.run === color && !this.held) v -= Math.max(0, performance.now() - this.at); return Math.max(0, v); }
  dispose() { clearInterval(this.timer); }
}
export function fmt(ms) { if (ms < 10000) return `0:${(Math.floor(ms / 100) / 10).toFixed(1).padStart(4, '0')}`; const s = Math.ceil(ms / 1000); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`; }
