// Dòng thời gian điều khiển hoạt cảnh: chờ và chuyển động theo đồng hồ của sân khấu, có thể tua nhanh.
export const ease = {
  linear: (t) => t,
  in2: (t) => t * t, out2: (t) => 1 - (1 - t) ** 2, io2: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  in3: (t) => t ** 3, out3: (t) => 1 - (1 - t) ** 3, io3: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  in5: (t) => t ** 5, out5: (t) => 1 - (1 - t) ** 5,
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, inBack: (t) => 2.7 * t ** 3 - 1.7 * t * t,
  elastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  bounce: (t) => { const n = 7.5625; const d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
  arc: (t) => 4 * t * (1 - t),
};

export class Timeline {
  constructor() { this.jobs = new Set(); this.fast = false; }
  // Chạy fn(tiến độ 0..1) trong dur giây.
  run(dur, fn, curve = ease.linear) {
    if (this.fast || dur <= 0) { fn?.(curve(1), 1); return Promise.resolve(); }
    return new Promise((done) => { fn?.(curve(0), 0); this.jobs.add({ t: 0, dur, fn, curve, done }); });
  }
  wait(dur) { return this.run(dur, null); }
  update(dt) {
    for (const j of [...this.jobs]) {
      j.t += dt;
      const k = this.fast ? 1 : Math.min(1, j.t / j.dur);
      j.fn?.(j.curve(k), k);
      if (k >= 1) { this.jobs.delete(j); j.done(); }
    }
  }
  // Tua hết các chuyển động đang chờ; các bước kế tiếp cũng hoàn tất ngay cho tới khi gọi resume().
  skip() { this.fast = true; this.update(0); }
  resume() { this.fast = false; }
  get busy() { return this.jobs.size > 0; }
}
