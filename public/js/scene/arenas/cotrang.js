// Bối cảnh Cổ trang: bàn cờ đặt trên trống đồng giữa hồ sen đêm trăng, đèn lồng, tháp chùa và núi mực.
import { THREE, skyMesh, motes, halos, shaderPlane } from './kit.js';
import { Builder, seeded } from '../builder.js';
import { frameGeometry } from '../board.js';

const PI = Math.PI;
const { sin, cos } = Math;
const PAL = [
  { c: '#5e0f12', c2: '#3a070a', r: 0.28, coat: 0.9, pat: 'wood', ps: 0.7 }, { c: '#e0a93c', r: 0.28, m: 1, pat: 'brush' }, { c: '#5d7a63', c2: '#8a6a35', r: 0.5, m: 0.8, pat: 'stone', ps: 1.1 }, { c: '#6f7683', c2: '#4d5462', r: 0.85, pat: 'stone', ps: 0.7 }, { c: '#596070', c2: '#3b4150', r: 0.9, pat: 'stone', ps: 0.9 },
  { c: '#ff3b1f', c2: '#ffb04a', r: 0.6, e: 1.5 }, { c: '#ffb648', r: 0.6, e: 1.9 }, { c: '#2f1a14', c2: '#1a0d0a', r: 0.8, pat: 'wood', ps: 1.6 }, { c: '#23684a', c2: '#174a35', r: 0.5, pat: 'none' }, { c: '#ff9fc0', r: 0.6, e: 0.12 }, { c: '#ffe9a8', r: 0.5, e: 2.6 },
  { c: '#1a2233', c2: '#10151f', r: 0.7, pat: 'scales', ps: 1.2 }, { c: '#7d1518', r: 0.5 }, { c: '#ff6fa5', r: 0.6, e: 0.7 }, { c: '#3fa7ff', r: 0.6, e: 1.2 }, { c: '#b56bff', r: 0.6, e: 1.2 },
];

export const SKY = /* glsl */`
uniform vec3 uMoon;
vec3 sky(vec3 d){
  float h = max(d.y, 0.); vec3 c = mix(vec3(.36, .17, .19), vec3(.075, .085, .2), smoothstep(0., .3, h)); c = mix(c, vec3(.012, .02, .07), smoothstep(.2, .95, h));
  float md = acos(clamp(dot(d, uMoon), -1., 1.)); float disc = smoothstep(.128, .124, md); vec2 mp = (d - uMoon * dot(d, uMoon)).xy * 9.; float crater = fbm2(mp + 4.);
  c += vec3(1., .82, .55) * (disc * (1.05 + .5 * crater) + .5 * exp(-md * 6.) + .22 * exp(-md * 2.2));
  vec2 sp = vec2(atan(d.x, d.z) * 46., d.y * 60.); float st = step(.985, hash21(floor(sp))); c += vec3(.9, .92, 1.) * st * smoothstep(.5, .1, length(fract(sp) - .5)) * smoothstep(.12, .5, h) * (1. - disc) * (.6 + .4 * sin(uTime * 2. + hash21(floor(sp)) * 90.));
  vec2 rg = normalize(d.xz + 1e-5); float cl = fbm(vec3(rg * 3.2 + uTime * .008, d.y * 13.)); c += vec3(.5, .28, .28) * smoothstep(.52, .85, cl) * smoothstep(.34, .06, h) * .55;
  // Núi mực nhiều lớp, càng xa càng nhạt trong sương.
  for (int i = 0; i < 4; i++) { float f = float(i); float s = 2.1 + f * 1.25; float r = fbm(vec3(rg * s * 1.15 + f * 9.7, f * 3.)); float peak = pow(r, 1.6) * (.42 - f * .068) - f * .012 + .015; float m = smoothstep(peak + .003, peak - .003, d.y); vec3 mc = mix(vec3(.27, .16, .21), vec3(.02, .032, .06), f / 3.); mc = mix(mc, vec3(.42, .24, .26), smoothstep(peak, -.02, d.y) * (.75 - f * .16)); c = mix(c, mc, m); }
  return c;
}`;

// Mặt trống đồng: vẽ hoa văn (mặt trời, răng cưa, vòng tròn, chim Lạc, người chèo thuyền) lên canvas.
function drumTexture(size) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2); g.scale(size / 2, size / 2);
  g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const circle = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  const around = (n, r, fn) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * PI * 2); g.translate(0, -r); fn(i); g.restore(); } };
  for (const r of [0.56, 0.575, 0.64, 0.65, 0.7, 0.708, 0.83, 0.838, 0.885, 0.893, 0.945, 0.955, 0.985]) circle(r, 0.0035);
  around(16, 0, () => { g.beginPath(); g.moveTo(-0.05, -0.1); g.lineTo(0, -0.5); g.lineTo(0.05, -0.1); g.fill(); });
  around(120, 0.607, () => { g.lineWidth = 0.004; g.beginPath(); g.arc(0, 0, 0.0105, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 0.003, 0, 7); g.fill(); });
  around(150, 0.675, (i) => { g.lineWidth = 0.004; g.beginPath(); g.moveTo(-0.012, i % 2 ? 0.018 : -0.018); g.lineTo(0.012, i % 2 ? -0.018 : 0.018); g.stroke(); });
  // Chim Lạc bay ngược chiều kim đồng hồ.
  around(16, 0.77, () => {
    // Mỏ dài, mào, cổ cong, cánh xòe có vân lông, đuôi rẻ quạt.
    g.beginPath(); g.moveTo(-0.135, 0.006); g.quadraticCurveTo(-0.1, -0.008, -0.078, -0.012); g.quadraticCurveTo(-0.066, -0.026, -0.052, -0.016); g.quadraticCurveTo(-0.034, 0.002, -0.012, -0.006); g.quadraticCurveTo(0.03, -0.014, 0.058, -0.004); g.lineTo(0.128, -0.026); g.lineTo(0.118, -0.012); g.lineTo(0.134, -0.008); g.lineTo(0.12, 0.002); g.lineTo(0.134, 0.012); g.lineTo(0.112, 0.014); g.lineTo(0.052, 0.012); g.quadraticCurveTo(0.01, 0.022, -0.022, 0.014); g.quadraticCurveTo(-0.045, 0.01, -0.06, -0.002); g.quadraticCurveTo(-0.09, 0.002, -0.135, 0.006); g.fill();
    g.lineWidth = 0.0045;
    for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-0.014 + k * 0.009, -0.004); g.quadraticCurveTo(0.004 + k * 0.012, -0.036 + k * 0.002, 0.05 + k * 0.004, -0.054 + k * 0.005); g.stroke(); g.beginPath(); g.moveTo(-0.018 + k * 0.009, 0.014); g.quadraticCurveTo(-0.006 + k * 0.011, 0.034, 0.03 + k * 0.004, 0.05 - k * 0.004); g.stroke(); }
    g.beginPath(); g.moveTo(-0.066, -0.018); g.quadraticCurveTo(-0.05, -0.05, -0.012, -0.046); g.stroke(); g.beginPath(); g.moveTo(-0.062, -0.016); g.quadraticCurveTo(-0.046, -0.038, -0.018, -0.034); g.stroke();
    g.fillStyle = '#000'; g.beginPath(); g.arc(-0.068, -0.012, 0.004, 0, 7); g.fill(); g.fillStyle = '#fff';
  });
  around(180, 0.861, () => { g.lineWidth = 0.004; g.beginPath(); g.moveTo(0, -0.017); g.lineTo(0, 0.017); g.stroke(); });
  around(96, 0.92, () => { g.beginPath(); g.moveTo(-0.024, 0.022); g.lineTo(0, -0.022); g.lineTo(0.024, 0.022); g.fill(); });
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = 8;
  return t;
}

const lantern = (b, t, mat = 5, s = 1) => b.within({ ...t, s }, () => {
  b.lathe([[0.1, -0.36], [0.26, -0.28], [0.36, -0.1], [0.36, 0.1], [0.26, 0.28], [0.1, 0.36]], mat, {}, 12).cyl(0.13, 0.13, 0.06, 1, { p: [0, 0.37, 0] }, 12).cyl(0.13, 0.13, 0.06, 1, { p: [0, -0.37, 0] }, 12);
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; b.box(0.016, 0.5, 0.016, 12, { p: [cos(a) * 0.35, 0, sin(a) * 0.35] }); }
  b.cyl(0.035, 0.05, 0.34, 12, { p: [0, -0.58, 0] }, 8).cyl(0.01, 0.01, 0.3, 1, { p: [0, 0.52, 0] }, 6);
});
// Mái cong: bốn góc hếch lên.
export const roof = (b, w, h, t, mat = 11) => {
  const n = 12; const pos = []; const idx = [];
  const P = (u, v) => { const k = 1 - v; const r = w * (k * (0.72 + 0.28 * k)) + 0.12 * w * (1 - k); const x = u; const lift = Math.abs(u) ** 5 * 0.24 * w * k ** 2; return [x * r, h * v ** 1.45 + lift, r]; };
  for (let s = 0; s < 4; s++) { const a = (s * PI) / 2; for (let j = 0; j <= 6; j++) for (let i = 0; i <= n; i++) { const [x, y, z] = P((i / n) * 2 - 1, j / 6); pos.push(x * cos(a) + z * sin(a), y, -x * sin(a) + z * cos(a)); } const o = s * 7 * (n + 1); for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const q = o + j * (n + 1) + i; idx.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  b.add(g, mat, t);
  const under = g.clone(); under.scale(0.985, 0.9, 0.985); const ix = under.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } under.computeVertexNormals();
  b.add(under, mat === 11 ? 12 : 6, { ...t, p: [t.p[0], t.p[1] - 0.05 * h, t.p[2]] });
};
const pagoda = (b, t) => b.within(t, () => {
  b.cyl(9, 10, 1.6, 3, { p: [0, 0.4, 0] }, 8).cyl(7.6, 8, 1, 3, { p: [0, 1.6, 0] }, 8);
  let y = 2.1;
  for (let i = 0; i < 6; i++) {
    const w = 4.1 - i * 0.48; const h = 2.3 - i * 0.13;
    b.box(w * 1.5, h, w * 1.5, 7, { p: [0, y + h / 2, 0] });
    for (let s = 0; s < 4; s++) b.within({ r: [0, (s * PI) / 2, 0] }, () => { for (const x of [-0.42, 0, 0.42]) b.box(w * 0.3, h * 0.6, 0.06, 6, { p: [x * w, y + h * 0.48, w * 0.76] }); for (const x of [-0.72, -0.21, 0.21, 0.72]) b.cyl(0.09, 0.09, h, 12, { p: [x * w, y + h / 2, w * 0.8] }, 8); });
    y += h;
    roof(b, w * 1.42, 1.5, { p: [0, y - 0.15, 0] });
    for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.ball(0.2, 5, { p: [x * w * 1.36, y + 0.05, z * w * 1.36] }, 8);
    y += 0.75;
  }
  b.lathe([[0, 0], [0.5, 0], [0.3, 0.5], [0.42, 0.9], [0.16, 1.4], [0.26, 1.7], [0.05, 2.9], [0, 3]], 1, { p: [0, y + 0.3, 0] }, 12);
});
const lotus = (b, t, mat, core = 10, n = 8, open = 0.9) => b.within(t, () => {
  const petal = new THREE.SphereGeometry(1, 8, 6);
  for (const [k, count, tilt, len] of [[0, n, open, 0.42], [1, n - 2, open * 0.55, 0.36]]) for (let i = 0; i < count; i++) { const a = (i / count) * PI * 2 + k * 0.4; b.within({ r: [0, a, 0] }, () => b.within({ r: [tilt, 0, 0] }, () => b.add(petal, mat, { p: [0, len * 0.55, 0], s: [0.13, len * 0.62, 0.045] }))); }
  b.ball(0.11, core, { p: [0, 0.16, 0] }, 10);
});

export default {
  id: 'cotrang', name: 'Cổ trang', surface: 'ngoc', gloss: 0.6,
  frame: { palette: PAL, build: (b) => {
    b.add(frameGeometry(4, 0.62, 0.34, 0.06), 0); b.add(frameGeometry(4.56, 0.02, 0.05, 0.004), 1, { p: [0, 0.002, 0] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.within({ p: [x * 4.36, 0.012, z * 4.36] }, () => { b.cyl(0.2, 0.22, 0.03, 1, {}, 8).lathe([[0, 0.09], [0.07, 0.075], [0.13, 0.03], [0.15, 0.01]], 1, {}, 16); });
  } },
  labels: { color: '#f2c766', opacity: 0.95, off: 0.27, font: "700 60px 'Charm', serif", size: 0.36 },
  marks: { last: '#ffb52e', legal: '#7af0b8', select: '#ffe9a8', check: '#ff2412', hint: '#6fb8ff' },
  light: { sun: ['#ffd9a6', 2.7], pos: [-5.5, 8.5, 3.5], hemi: ['#a99bc8', '#6a3a24', 0.5], env: 0.7, spread: 11 },
  fog: ['#4a2a33', 34, 120],
  post: { bloom: 0.72, threshold: 1.0, exposure: 1.06, tone: 1, sat: 1.1, contrast: 1.04, vignette: 0.5, grain: 0.018, low: [0.006, 0.0, 0.016], high: [0.018, 0.008, -0.01], vig: '#07040c' },
  env: [['#ffd6a0', 9, [-6, 9, 4], [6, 0.1, 5]], ['#ff7a3c', 6, [9, 2.5, 3], [0.1, 4, 6]], ['#a9b4ff', 2.6, [3, 8, -9], [7, 4, 0.1]], ['#ff9a55', 5, [-9, 2.5, -4], [0.1, 3, 6]]],
  build({ q }) {
    const group = new THREE.Group();
    const uMoon = { value: new THREE.Vector3(-0.34, 0.4, -0.85).normalize() };
    const sky = skyMesh(SKY, { uMoon });
    group.add(sky);
    // Mặt hồ phản chiếu bầu trời.
    group.add(shaderPlane(260, -3.3, `${SKY}
      void main(){ vec2 p = vP.xz; float t = uTime; vec3 v = normalize(vP - cameraPosition); float dist = length(vP - cameraPosition);
        float e = .02 + dist * .0012; vec2 o = vec2(${q > 0 ? 'fbm2(p * .9 + t * .18) - fbm2(p * .9 + vec2(.35, 0.) + t * .18), fbm2(p * .9 + t * .18) - fbm2(p * .9 + vec2(0., .35) + t * .18)' : 'sin(p.x * 2. + t) * .06, cos(p.y * 2.3 + t * .8) * .06'}); float rr = length(p); float rip = sin(rr * 3.2 - t * 1.6) * exp(-abs(rr - 14.) * .12) * .02;
        vec3 n = normalize(vec3(o.x * .32 + p.x / max(rr, 1.) * rip, 1., o.y * .32 + p.y / max(rr, 1.) * rip)); vec3 r = reflect(v, n); r.y = abs(r.y); vec3 c = sky(normalize(r)); float fr = .1 + .9 * pow(1. - max(dot(-v, n), 0.), 3.);
        vec3 deep = mix(vec3(.012, .035, .05), vec3(.02, .06, .075), fbm2(p * .25)); c = deep + c * fr * .95; c += vec3(1., .5, .2) * .16 * exp(-abs(rr - 13.) * .35) * (.6 + .4 * sin(p.x * 6. + o.x * 30.));
        c = mix(c, vec3(.17, .085, .11), smoothstep(30., 125., dist)); gl_FragColor = vec4(c, 1.); }`, { uMoon }));

    // Trống đồng Đông Sơn làm bệ.
    const drumMap = drumTexture(q > 1 ? 2048 : 1024);
    const top = new THREE.Mesh(new THREE.CircleGeometry(7.5, 96).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: drumMap, roughness: 0.42, metalness: 0.9, bumpMap: drumMap, bumpScale: 1.4 }));
    top.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'float mk = texture2D(map, vMapUv).r; diffuseColor.rgb = mix(vec3(.11, .1, .06), vec3(.86, .55, .19), mk);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.62, .3, texture2D(map, vMapUv).r);'); };
    top.position.y = -0.34; top.receiveShadow = true;
    group.add(top);
    const b = new Builder();
    b.lathe([[7.5, -0.34], [7.66, -0.38], [7.72, -0.5], [7.66, -0.62], [7.5, -0.7], [7.55, -0.85], [7.35, -1.2], [6.7, -1.55], [6.45, -1.75], [6.45, -2.25], [6.6, -2.45], [7.1, -2.75]], 2, {}, 96);
    for (const [r0, y] of [[7.6, -0.74], [6.52, -1.7], [6.52, -1.95], [6.55, -2.3]]) b.ring(r0, 0.035, 1, { p: [0, y, 0], r: [PI / 2, 0, 0] }, 96);
    for (let i = 0; i < 48; i++) { const a = (i / 48) * PI * 2; b.within({ r: [0, a, 0] }, () => b.shape([[-0.09, 0], [0, 0.32], [0.09, 0]], 0.03, 1, { p: [0, -1.22, 7.18], r: [-0.32, 0, 0] })); }
    // Đài đá bát giác, lan can búp sen, bậc xuống nước.
    b.cyl(12.2, 12.4, 0.5, 3, { p: [0, -2.98, 0], r: [0, PI / 8, 0] }, 8).cyl(13, 13.3, 0.6, 4, { p: [0, -3.4, 0], r: [0, PI / 8, 0] }, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + PI / 8;
      b.within({ r: [0, a, 0], p: [0, -2.73, 0] }, () => {
        b.box(0.42, 1.05, 0.42, 3, { p: [0, 0.52, 11.55] }, 0.04).box(0.54, 0.1, 0.54, 4, { p: [0, 1.08, 11.55] }).lathe([[0, 0], [0.12, 0], [0.24, 0.16], [0.2, 0.36], [0, 0.56]], 3, { p: [0, 1.12, 11.55] }, 12);
      });
      if (i % 2) continue;
      b.within({ r: [0, a + PI / 8, 0], p: [0, -2.73, 0] }, () => { const L = 7.9; b.box(L, 0.14, 0.2, 3, { p: [0, 0.86, 10.7] }, 0.03).box(L, 0.1, 0.14, 4, { p: [0, 0.2, 10.7] }); for (let k = -5; k <= 5; k++) b.lathe([[0.05, 0], [0.09, 0.12], [0.05, 0.3], [0.08, 0.5], [0.05, 0.66]], 3, { p: [k * 0.7, 0.2, 10.7] }, 8); });
    }
    // Cột son treo dây đèn lồng Hội An.
    const glows = [];
    const cols = [];
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; const p = [sin(a) * 12.1, 0, cos(a) * 12.1]; cols.push(p); b.cyl(0.17, 0.2, 7.2, 12, { p: [p[0], 0.8, p[2]] }, 14).cyl(0.3, 0.36, 0.5, 3, { p: [p[0], -2.6, p[2]] }, 14).cyl(0.2, 0.2, 0.18, 1, { p: [p[0], 3.9, p[2]] }, 14).ball(0.24, 1, { p: [p[0], 4.6, p[2]] }, 12); }
    const LM = [5, 6, 13, 5, 14, 6, 15];
    const LC = { 5: '#ff5a2c', 6: '#ffb04a', 13: '#ff6fa5', 14: '#4faaff', 15: '#b56bff' };
    cols.forEach((p, i) => {
      const n = cols[(i + 1) % 4];
      const at = (t) => [p[0] + (n[0] - p[0]) * t, 4.25 - sin(t * PI) * 1.05, p[2] + (n[2] - p[2]) * t];
      b.tube(Array.from({ length: 9 }, (_, k) => at(k / 8)), 0.018, 7, {}, 24);
      for (let k = 1; k <= 7; k++) { const q3 = at(k / 8); const m = LM[(k * 3 + i * 2) % 7]; lantern(b, { p: [q3[0], q3[1] - 0.66, q3[2]] }, m, 0.86); glows.push({ p: [q3[0], q3[1] - 0.66, q3[2]], r: 1.5, color: LC[m], k: 0.5 }); }
    });
    // Đào nở hai bên.
    const rnd = seeded(23);
    const buds = [];
    const tree = (x, z, s, turn) => b.within({ p: [x, -2.7, z], r: [0, turn, 0], s }, () => {
      const branch = (a, dir, len, r, depth) => {
        const e = [a[0] + dir[0] * len, a[1] + dir[1] * len, a[2] + dir[2] * len];
        const mid = [(a[0] + e[0]) / 2 + (rnd() - 0.5) * len * 0.3, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2 + (rnd() - 0.5) * len * 0.3];
        b.tube([a, mid, e], r, 7, {}, 5);
        if (depth < 1) { for (let k = 0; k < 13; k++) { const f = rnd(); buds.push([x, z, s, turn, a[0] + (e[0] - a[0]) * f + (rnd() - 0.5) * 0.5, a[1] + (e[1] - a[1]) * f + (rnd() - 0.5) * 0.5, a[2] + (e[2] - a[2]) * f + (rnd() - 0.5) * 0.5]); } return; }
        for (let k = 0; k < 3; k++) { const u = rnd() * PI * 2; const d = [dir[0] * 0.55 + cos(u) * 0.75, dir[1] * 0.6 + 0.25, dir[2] * 0.55 + sin(u) * 0.75]; const l = Math.hypot(...d); branch(e, d.map((v) => v / l), len * (0.68 + rnd() * 0.15), r * 0.62, depth - 1); }
      };
      branch([0, 0, 0], [0.18, 0.95, 0.1], 1.7, 0.2, 3);
    });
    tree(-10, -7.6, 1.15, 0.4); tree(10.2, 7.4, 1.05, 2.2);
    const scene = b.mesh(PAL, { rimPower: 0.12, rim: '#8fa8ff', high: q > 1 });
    group.add(scene);
    const petals = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), new THREE.MeshStandardMaterial({ color: '#ffb3cc', roughness: 0.7, emissive: '#ff5f93', emissiveIntensity: 0.16 }), buds.length);
    const m = new THREE.Matrix4(); const qn = new THREE.Quaternion(); const cc = new THREE.Color();
    buds.forEach(([x, z, s, turn, px, py, pz], i) => { const wx = px * cos(turn) + pz * sin(turn); const wz = -px * sin(turn) + pz * cos(turn); qn.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, 0)); const k = 0.7 + rnd() * 1.1; m.compose(new THREE.Vector3(x + wx * s, -2.7 + py * s, z + wz * s), qn, new THREE.Vector3(k, k * 0.7, k)); petals.setMatrixAt(i, m); petals.setColorAt(i, cc.setHSL(0.94 + rnd() * 0.03, 0.9, 0.72 + rnd() * 0.18)); });
    petals.castShadow = q > 1;
    group.add(petals);

    // Lá sen, hoa sen, hoa đăng thả trôi.
    const w = new Builder();
    const pads = new THREE.CircleGeometry(1, 20, 0.25, PI * 2 - 0.5).rotateX(-PI / 2);
    for (let i = 0; i < 90; i++) { const a = rnd() * PI * 2; const r = 14.6 + rnd() ** 1.6 * 22; const s = 0.45 + rnd() * 0.75; w.add(pads, 8, { p: [cos(a) * r, -3.26 + rnd() * 0.02, sin(a) * r], r: [0, rnd() * 6, 0], s }); if (rnd() < 0.3) lotus(w, { p: [cos(a) * r + 0.2, -3.2, sin(a) * r], s: 1.1 + rnd() * 0.5 }, 9, 10); }
    for (let i = 0; i < 26; i++) { const a = rnd() * PI * 2; const r = 15 + rnd() * 20; const p = [cos(a) * r, -3.18, sin(a) * r]; lotus(w, { p, s: 1.25 }, rnd() < 0.5 ? 13 : 6, 10, 7, 1.05); glows.push({ p: [p[0], -2.95, p[2]], r: 2.1, color: rnd() < 0.5 ? '#ff7a4a' : '#ffb04a', k: 0.55, lift: 6 }); }
    const float = w.mesh(PAL, { cast: false, receive: false, rimPower: 0.1, rim: '#8fa8ff' });
    group.add(float);
    // Tháp chùa hai đầu hồ.
    const far = new Builder();
    pagoda(far, { p: [15, -3.4, -52], s: 1.15 }); pagoda(far, { p: [-17, -3.4, 54], s: 1.15 });
    group.add(far.mesh(PAL, { cast: false, receive: false, rimPower: 0.35, rim: '#c06a5a' }));
    for (const [x, z] of [[15, -52], [-17, 54]]) for (let i = 0; i < 6; i++) glows.push({ p: [x, 1 + i * 3.1, z], r: 7 - i * 0.6, color: '#ff8a3c', k: 0.22 });
    group.add(halos(glows));
    group.add(motes({ count: q > 0 ? 130 : 60, box: [26, 11, 26], center: [0, 2.6, 0], size: [0.045, 0.085], colors: ['#ffb8cf', '#ff8fb3', '#ffd6e2'], shape: 'petal', vel: [0.35, -0.42, 0.2], sway: 0.8, tumble: 1.4, blending: 'alpha', glow: 0.8 }));
    group.add(motes({ count: 40, box: [40, 6, 40], center: [0, 0.4, 0], size: [0.05, 0.1], colors: ['#d8ff7a', '#ffe27a'], shape: 'ember', vel: [0.1, 0.05, -0.08], sway: 1.6, glow: 1.6, flicker: 0.9, seed: 5 }));
    return { group, sky, update: (t) => { float.position.y = sin(t * 0.7) * 0.03; } };
  },
};
