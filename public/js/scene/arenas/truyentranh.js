// Bối cảnh Truyện tranh: bàn cờ nằm giữa cuốn truyện mở, trời tia nắng chấm tram, bút màu khổng lồ.
import { THREE, skyMesh, motes, shaderPlane } from './kit.js';
import { Builder, seeded } from '../builder.js';
import { frameGeometry } from '../board.js';

const PI = Math.PI;
const { sin, cos } = Math;
const INK = '#0f0b1a';
const PAL = [
  { c: '#ffd21f' }, { c: '#1d1a2b' }, { c: '#ffffff' }, { c: '#ff3b5c' }, { c: '#2fb4ff' }, { c: '#ffb27a' }, { c: '#ff8fc0' }, { c: '#3ddc84' }, { c: '#fff6df' }, { c: '#8a5cff' }, { c: '#e2e8f5' }, { c: '#ff8a1f' },
];
const SKY = /* glsl */`
vec3 sky(vec3 d){
  float a = atan(d.x, -d.z); float h = d.y; vec2 c0 = vec2(a, h - .06); float r = length(c0 * vec2(.9, 1.15)); float an = atan(c0.y, c0.x);
  float ray = step(.5, fract(an * 16. / 6.28318 * 1. + uTime * .035)); vec3 c = mix(vec3(.12, .62, 1.), vec3(.36, .78, 1.), ray); c = mix(c, vec3(1., .95, .55), smoothstep(.62, .0, r) * .85);
  vec2 g = mat2(.7071, -.7071, .7071, .7071) * vec2(a * 34., h * 34.); float dt = length(fract(g) - .5); float k = smoothstep(.15, 1.15, r) * .5; c = mix(c, vec3(.06, .42, .95), (1. - smoothstep(k - .05, k + .05, dt)) * .75 * smoothstep(.0, .05, abs(h))); c = mix(c, vec3(.56, .87, 1.), smoothstep(.045, .0, abs(h)));
  return c;
}`;

const burst = (g, x, y, r1, r2, n, seed = 1) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * PI * 2; const k = (i % 2 ? r2 : r1) * (0.86 + 0.28 * Math.abs(sin(i * 12.9898 * seed))); g[i ? 'lineTo' : 'moveTo'](x + cos(a) * k, y + sin(a) * k * 0.72); } g.closePath(); };
// Vẽ hai trang truyện với các khung hành động gốc.
function pages(S) {
  const cv = document.createElement('canvas');
  cv.width = 2048 * S; cv.height = 1472 * S;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const g = cv.getContext('2d');
  const draw = () => {
    g.setTransform(S, 0, 0, S, 0, 0);
    g.fillStyle = '#fff7e2'; g.fillRect(0, 0, 2048, 1472);
    const P = (x, y, w, h, c1, c2, fn, focus = [0.5, 0.5]) => {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      const cx = x + w * focus[0]; const cy = y + h * focus[1];
      g.fillStyle = c1; g.fillRect(x, y, w, h); g.fillStyle = c2;
      for (let i = 0; i < 18; i++) { const a = (i / 18) * PI * 2; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 1200, a, a + PI / 18); g.fill(); }
      g.fillStyle = 'rgba(20,10,40,.16)'; for (let j = 0; j < h / 13; j++) for (let i = 0; i < w / 13; i++) { const r = 5.2 * Math.min(1, (j * 13) / h); g.beginPath(); g.arc(x + i * 13 + (j % 2) * 6.5, y + j * 13, r, 0, 7); g.fill(); }
      fn(x, y, w, h); g.restore();
      g.lineWidth = 9; g.strokeStyle = INK; g.strokeRect(x, y, w, h);
    };
    const word = (s, x, y, size, fill, rot = 0, star) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      if (star) { g.fillStyle = star; g.strokeStyle = INK; g.lineWidth = 9; burst(g, 0, 0, size * 1.75, size * 1.1, 13); g.fill(); g.stroke(); }
      g.font = `400 ${size}px Bangers, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * 0.2; g.strokeStyle = INK; g.strokeText(s, 0, 0); g.fillStyle = fill; g.fillText(s, 0, 0); g.restore();
    };
    const say = (s, x, y, w) => { g.save(); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, w, w * 0.42, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - w * 0.3, y + w * 0.34); g.lineTo(x - w * 0.55, y + w * 0.78); g.lineTo(x - w * 0.02, y + w * 0.4); g.fill(); g.stroke(); g.fillStyle = INK; g.font = `800 ${w * 0.24}px 'Be Vietnam Pro', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = s.split('|'); L.forEach((q, i) => g.fillText(q, x, y + (i - (L.length - 1) / 2) * w * 0.27)); g.restore(); };
    const knight = (x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 7 / s; g.beginPath(); g.moveTo(-60, 110); g.bezierCurveTo(-70, 40, -20, 20, -30, -20); g.lineTo(-70, 10); g.bezierCurveTo(-100, 20, -110, -10, -95, -25); g.lineTo(-40, -85); g.lineTo(-30, -115); g.lineTo(-10, -92); g.bezierCurveTo(60, -80, 80, 10, 70, 110); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(-38, -50, 7, 0, 7); g.fill(); g.restore(); };
    const city = (x, y, w, h, c) => { g.fillStyle = c; let px = x; let i = 0; while (px < x + w) { const bw = 40 + ((i * 37) % 50); const bh = h * (0.25 + 0.4 * Math.abs(sin(i * 2.3 + x))); g.fillRect(px, y + h - bh, bw, bh); g.fillStyle = '#ffe36e'; for (let k = 0; k < 6; k++) if ((i * 7 + k * 3) % 4) g.fillRect(px + 8 + (k % 2) * 18, y + h - bh + 12 + ((k / 2) | 0) * 24, 9, 13); g.fillStyle = c; px += bw + 4; i++; } };
    P(34, 34, 606, 420, '#ffd23f', '#ffb300', (x, y, w, h) => { city(x, y, w, h, '#5b2a86'); knight(x + 440, y + 250, 1.35, '#ffffff'); word('RẦM!', x + 190, y + 130, 122, '#ff3b5c', -0.14, '#ffffff'); }, [0.72, 0.6]);
    P(34, 478, 606, 510, '#7c5cff', '#6a45f5', (x, y, w, h) => { g.strokeStyle = '#fff'; for (let i = 0; i < 6; i++) { g.lineWidth = 16 - i * 2.4; g.beginPath(); g.moveTo(x - 20, y + 330 + i * 40); g.lineTo(x + w + 20, y + 170 + i * 52); g.stroke(); } word('XOẸT!', x + w * 0.52, y + 150, 150, '#ffe94a', -0.1); });
    P(34, 1012, 606, 426, '#34d399', '#1fb87f', (x, y) => { knight(x + 440, y + 260, 1.4, '#1d1a2b'); say('Chiếu tướng!', x + 200, y + 120, 160); });
    P(664, 34, 340, 312, '#2fb4ff', '#1b97e8', (x, y, w, h) => { city(x, y, w, h, '#0b3a75'); word('VÙ…', x + 160, y + 100, 92, '#ffffff', -0.1); });
    P(1044, 34, 340, 312, '#ff6f91', '#ff4f79', (x, y) => { say('Nước đi|tuyệt vời!', x + 172, y + 122, 140); });
    P(664, 1126, 340, 312, '#ff8a1f', '#ff7300', (x, y) => { say('Đến lượt|bạn đấy!', x + 172, y + 120, 138); });
    P(1044, 1126, 340, 312, '#8a5cff', '#7443ff', (x, y, w) => { word('BỐP!', x + w / 2, y + 160, 96, '#3dffa0', -0.12, '#ffffff'); });
    P(1408, 34, 606, 420, '#2fb4ff', '#58c6ff', (x, y, w) => { word('BÙM!', x + w / 2, y + 205, 138, '#ffd21f', 0.08, '#ff3b5c'); });
    P(1408, 478, 606, 510, '#ff8a1f', '#ff6a00', (x, y, w, h) => { city(x, y, w, h, '#5c1238'); knight(x + 400, y + 330, 1.7, '#fff'); word('HẾT CỜ!', x + 220, y + 120, 108, '#ffe94a', -0.08); }, [0.65, 0.65]);
    P(1408, 1012, 606, 426, '#ffd23f', '#ffc107', (x, y) => { knight(x + 160, y + 270, 1.35, '#ff3b5c'); say('Ăn quân|nào!', x + 420, y + 130, 150); });
    const sh = g.createLinearGradient(930, 0, 1118, 0); sh.addColorStop(0, 'rgba(60,20,60,0)'); sh.addColorStop(0.5, 'rgba(60,20,60,.5)'); sh.addColorStop(1, 'rgba(60,20,60,0)'); g.fillStyle = sh; g.fillRect(930, 0, 188, 1472);
    tex.needsUpdate = true;
  };
  draw();
  Promise.all([document.fonts?.load("400 80px 'Bangers'", 'BÙMẦẸ'), document.fonts?.load("800 40px 'Be Vietnam Pro'", 'ướđạ')]).then(draw).catch(() => {});
  return tex;
}

export default {
  id: 'truyentranh', name: 'Truyện tranh', surface: 'truyen', gloss: 0,
  frame: { palette: PAL, style: 'toon', outline: 0.02, build: (b) => { b.add(frameGeometry(4, 0.6, 0.36, 0.07), 1); } },
  labels: { color: '#ffe14a', opacity: 1, off: 0.27, font: "400 74px 'Bangers', sans-serif", size: 0.4, y: 0.016 },
  marks: { last: '#ffe100', legal: '#10c96a', select: '#38f0ff', check: '#ff1744', hint: '#3b7bff' },
  light: { sun: ['#ffffff', 3.0], pos: [-4.5, 9, 5], hemi: ['#ffffff', '#ffd9b0', 0.5], env: 0.5, spread: 10 },
  fog: null,
  post: { bloom: 0.22, threshold: 1.05, exposure: 1, tone: 0, sat: 1.06, contrast: 1.02, vignette: 0.16, grain: 0, vig: '#12063a' },
  env: [['#ffffff', 5, [0, 9, 0], [9, 0.1, 9]], ['#ffd0a0', 3, [-9, 3, 4], [0.1, 5, 7]]],
  build({ q }) {
    const group = new THREE.Group();
    const sky = skyMesh(SKY);
    group.add(sky);
    // Mặt bàn vẽ chấm tram chạy ra vô tận.
    group.add(shaderPlane(220, -1.5, `void main(){ vec2 p = vP.xz; float r = length(p); float an = atan(p.y, p.x); float ray = step(.5, fract(an * 14. / 6.28318 - uTime * .02)); vec3 c = mix(vec3(.13, .6, .98), vec3(.24, .7, 1.), ray);
      vec2 g = mat2(.7071, -.7071, .7071, .7071) * p * .9; float fw = max(length(dFdx(g)), length(dFdy(g))); float k = clamp((r - 12.) / 46., 0., 1.) * .5; float dots = 1. - smoothstep(k - fw * .7 - .02, k + fw * .7 + .02, length(fract(g) - .5)); dots = mix(dots, 3.14 * k * k, smoothstep(.3, .8, fw)); c = mix(c, vec3(.05, .34, .85), dots * .8); c = mix(c, vec3(.56, .87, 1.), smoothstep(34., 96., r)); vec2 s = vec2(p.x + 1., p.y - 1.); float sh = smoothstep(.2, -.2, max(abs(s.x) - 13.2, abs(s.y) - 9.6)); c = mix(c, vec3(.05, .2, .6), sh * .55); gl_FragColor = vec4(c, 1.); }`));
    // Cuốn truyện mở, trang giấy hơi cong.
    const W = 13; const D = 9.35;
    const page = new THREE.PlaneGeometry(W * 2, D * 2, 48, 1).rotateX(-PI / 2);
    const lift = (x) => 0.5 * Math.exp(-((Math.abs(x) - 2.2) ** 2) / 7) * Math.min(1, Math.abs(x) / 0.9) - 0.9 + 0.1 * Math.cos(x * 0.24);
    const pp = page.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setY(i, Math.min(lift(pp.getX(i)), -0.42));
    page.computeVertexNormals();
    const book = new THREE.Mesh(page, new THREE.MeshBasicMaterial({ map: pages(q > 0 ? 1 : 0.5) }));
    group.add(book);
    const shade = new THREE.Mesh(page, new THREE.ShadowMaterial({ color: '#2a1060', opacity: 0.4 }));
    shade.position.y = 0.006; shade.receiveShadow = true; group.add(shade);
    const b = new Builder();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(W - 0.1 - i * 0.02, 0.06, D * 2 + 0.05 + (i % 2) * 0.06, i % 2 ? 10 : 2, { p: [s * (W / 2 + 0.05), -1.02 - i * 0.075, 0] });
    b.box(W * 2 + 0.6, 0.12, D * 2 + 0.6, 3, { p: [0, -1.38, 0] });
    // Bút chì, bút lông, lọ mực, tẩy khổng lồ.
    const pencil = (t, c, L = 9) => b.within(t, () => { b.cyl(0.42, 0.42, L, c, { p: [0, 0, 0] }, 6).cyl(0.02, 0.42, 1.15, 5, { p: [0, L / 2 + 0.575, 0] }, 6).cyl(0.02, 0.15, 0.42, 1, { p: [0, L / 2 + 0.95, 0] }, 6).cyl(0.45, 0.45, 0.5, 10, { p: [0, -L / 2 - 0.25, 0] }, 16).cyl(0.4, 0.4, 0.55, 6, { p: [0, -L / 2 - 0.75, 0] }, 16); });
    pencil({ p: [-16.6, -1.08, -2.5], r: [PI / 2, 0, 0.12] }, 0, 10); pencil({ p: [-18.2, -1.08, 2.2], r: [PI / 2, 0, -0.2] }, 3, 8); pencil({ p: [15.8, -1.08, 5], r: [PI / 2, 0, 0.5] }, 7, 7);
    b.within({ p: [17, -1.5, -5.5] }, () => { b.cyl(1.35, 1.5, 1.9, 4, { p: [0, 0.95, 0] }, 24).cyl(0.75, 1.0, 0.5, 4, { p: [0, 2.1, 0] }, 24).cyl(0.95, 0.95, 0.5, 1, { p: [0, 2.6, 0] }, 24).box(1.7, 0.9, 0.1, 2, { p: [0, 0.95, 1.42] }, 0.04); });
    b.box(2.6, 0.9, 1.4, 6, { p: [16.4, -1.05, 0.4], r: [0, 0.5, 0] }, 0.18).box(1.5, 0.94, 1.44, 4, { p: [16.95, -1.05, 0.1], r: [0, 0.5, 0] }, 0.05);
    const props = b.mesh(PAL, { style: 'toon', outline: 0.035, ink: INK, rimPower: 0.1 });
    group.add(props);
    // Mây hoạt hình trôi quanh.
    const rnd = seeded(4);
    const clouds = [];
    for (let i = 0; i < 9; i++) {
      const c = new Builder(); const n = 5 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) c.ball(1.1 + rnd() * 1.1, 2, { p: [(k - n / 2) * 1.35, rnd() * 0.9, (rnd() - 0.5) * 1.2] }, 20);
      const m = c.mesh(PAL, { style: 'toon', outline: 0.05, ink: INK, cast: false, receive: false, rimPower: 0 });
      const a = (i / 9) * PI * 2 + 0.3; const R = 34 + rnd() * 16;
      m.position.set(cos(a) * R, 4 + rnd() * 10, sin(a) * R); m.rotation.y = -a + PI / 2; m.scale.setScalar(0.9 + rnd() * 0.8);
      clouds.push([m, a, R, 0.004 + rnd() * 0.006]); group.add(m);
    }
    group.add(motes({ count: 34, box: [34, 10, 34], center: [0, 4, 0], size: [0.06, 0.13], colors: ['#ffe14a', '#ff5c8a', '#ffffff', '#4affc3'], shape: 'star', vel: [0.1, 0.22, 0], sway: 0.5, blending: 'alpha', opacity: 0.95, hollow: 6.5 }));
    return { group, sky, update: (t) => { for (const [m, a, R, v] of clouds) { const k = a + t * v; m.position.x = cos(k) * R; m.position.z = sin(k) * R; m.rotation.y = -k + PI / 2; } } };
  },
};
