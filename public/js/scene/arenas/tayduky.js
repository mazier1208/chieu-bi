// Bối cảnh Tây Du Ký: đỉnh núi giữa biển mây lúc nắng xiên, xa có Nam Thiên Môn, chùa trên vách đá, đàn hạc lượn.
import { THREE, NOISE, globalUniforms, skyMesh, motes, halos } from './kit.js';
import { Builder, seeded } from '../builder.js';
import { frameGeometry } from '../board.js';
import { roof } from './cotrang.js';

const PI = Math.PI;
const { sin, cos, max, min, hypot } = Math;
const M = { lac: 0, gold: 1, rock: 2, rock2: 3, marble: 4, moss: 5, red: 6, tile: 7, trunk: 8, pine: 9, glow: 10, white: 11, trim: 12, dark: 13 };
const PAL = [
  { c: '#8f1a14', c2: '#5c0c0b', r: 0.3, coat: 0.9, pat: 'wood', ps: 0.7 }, { c: '#efb94a', r: 0.27, m: 1, pat: 'brush' }, { c: '#8d8478', c2: '#5e574f', r: 0.92, pat: 'stone', ps: 0.35 }, { c: '#a89a86', c2: '#746a5e', r: 0.9, pat: 'stone', ps: 0.2 }, { c: '#efe7d6', c2: '#cbbd9f', r: 0.55, pat: 'marble', ps: 0.5 },
  { c: '#6f8a45', c2: '#46622f', r: 0.95, pat: 'stone', ps: 0.6 }, { c: '#b8261c', r: 0.5, coat: 0.3 }, { c: '#e2a02c', c2: '#a86612', r: 0.4, m: 0.45, pat: 'scales', ps: 1.2 }, { c: '#5b3d28', c2: '#3a2416', r: 0.9, pat: 'wood', ps: 1.6 }, { c: '#3f6b3a', c2: '#254a2b', r: 0.95, pat: 'stone', ps: 1.2 },
  { c: '#ffdf8a', r: 0.6, e: 1.5 }, { c: '#fff8ea', r: 0.7 }, { c: '#2e6b73', r: 0.5 }, { c: '#33231c', r: 0.8 },
];

export const SKY = /* glsl */`
uniform vec3 uSunD;
vec3 sky(vec3 d){
  float h = max(d.y, 0.); vec3 c = mix(vec3(1.3, .68, .34), vec3(1.02, .62, .62), smoothstep(0., .13, h)); c = mix(c, vec3(.4, .56, .92), smoothstep(.1, .4, h)); c = mix(c, vec3(.07, .26, .62), smoothstep(.2, .95, h));
  float sd = max(dot(d, uSunD), 0.); c += vec3(1., .55, .22) * (pow(sd, 5.) * .32 + pow(sd, 40.) * .4) + vec3(1., .9, .65) * smoothstep(.9975, .9985, sd) * 2.2;
  vec2 q = d.xz / (d.y + .16); float n = fbm2(q * .8 + uTime * .006); float w = fbm2(q * 2.6 + n * 1.6 + vec2(uTime * .012, 0.)); float cl = smoothstep(.46, .82, n * .62 + w * .46) * smoothstep(.03, .22, h);
  c = mix(c, mix(vec3(.95, .74, .62), vec3(1.05, 1., .94), smoothstep(.35, .8, w)) + vec3(.35, .2, .06) * pow(sd, 6.), cl * .7);
  // Núi xa nhiều lớp chìm trong sương.
  vec2 rg = normalize(d.xz + 1e-5);
  for (int i = 0; i < 3; i++) { float f = float(i); float r = fbm(vec3(rg * (3.4 + f * 1.9) + f * 7.3, f * 2.)); float peak = pow(r, 2.1) * (.44 - f * .1) - f * .012; float m = smoothstep(peak + .004, peak - .004, d.y); vec3 mc = mix(vec3(.74, .58, .72), vec3(.2, .34, .54), f / 2.); mc = mix(mc, vec3(1., .8, .62), smoothstep(peak, -.02, d.y) * (.9 - f * .12)); c = mix(c, mc, m * (.75 + .12 * f)); }
  c = mix(c, vec3(1.02, .82, .72), smoothstep(.03, -.012, d.y) * .94);
  return c;
}`;

// Biển mây: lưới gợn sóng, tô sáng theo độ dốc rồi hòa vào chân trời.
function cloudSea(q, uSunD) {
  const seg = [70, 110, 170, 220][q];
  const g = new THREE.PlaneGeometry(260, 260, seg, seg).rotateX(-PI / 2);
  // Dồn lưới về gần giữa để mây gần có nhiều chi tiết hơn.
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); const z = p.getZ(i); const r = max(Math.abs(x), Math.abs(z)) / 130; const k = 0.28 + 0.72 * r * r; p.setX(i, x * k); p.setZ(i, z * k); }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { ...globalUniforms, uSunD },
    vertexShader: `varying vec3 vP, vN; varying float vH; uniform float uTime;\n${NOISE}\nfloat bil(vec2 p){ return 1. - abs(2. * vnoise2(p) - 1.); }\nfloat rise(vec2 q){ vec2 p = q * .085 + vec2(uTime * .012, uTime * .005); float h = pow(bil(p), 1.3) * .55 + bil(p * 2.1 + 4.) * .3 + bil(p * 4.3 - uTime * .01) * .15; return mix(h, .35, smoothstep(70., 125., length(q))); }
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); float r = length(w.xz); float h = rise(w.xz); float e = max(.7, r * .03); vN = normalize(vec3((rise(w.xz - vec2(e, 0.)) - rise(w.xz + vec2(e, 0.))) * 6.6, 2. * e, (rise(w.xz - vec2(0., e)) - rise(w.xz + vec2(0., e))) * 6.6)); w.y += h * 6.6 - 1.6 * smoothstep(17., 9., r); vH = h; vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP, vN; varying float vH; uniform float uTime;\n${NOISE}\n${SKY}
      void main(){ vec3 n = normalize(vN); float dist = length(vP - cameraPosition); float det = fbm2(vP.xz * .55 + vec2(uTime * .03, 0.)); n = normalize(n + vec3(det - .5, 0., fbm2(vP.xz * .55 + 9.) - .5) * .9);
        vec3 L = normalize(vec3(uSunD.x, uSunD.y + .35, uSunD.z)); float l = clamp(dot(n, L) * .55 + .5, 0., 1.); float deep = smoothstep(.12, .8, vH + (det - .5) * .35);
        float k = clamp(l * .8 + deep * .75 - .42, 0., 1.); vec3 c = mix(vec3(.2, .3, .56), vec3(.86, .56, .5), smoothstep(0., .5, k)); c = mix(c, vec3(1.5, 1.22, .98), smoothstep(.38, .95, k)); c += vec3(1., .62, .3) * pow(max(dot(normalize(vP - cameraPosition), uSunD), 0.), 6.) * .3;
        vec3 v = normalize(vP - cameraPosition); c = mix(c, sky(normalize(vec3(v.x, .02, v.z))), smoothstep(40., 118., dist) * .92); gl_FragColor = vec4(c, 1.); }`,
  }));
  m.position.y = -8.4; m.frustumCulled = false; m.renderOrder = -50;
  return m;
}
// Cụm mây bồng bềnh luôn quay về phía máy quay.
function puffs(list, uSunD) {
  const g = new THREE.InstancedBufferGeometry(); const b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.setAttribute('position', b.attributes.position);
  const a = new Float32Array(list.length * 4); const e = new Float32Array(list.length * 2); list.forEach(([x, y, z, r, k = 1], i) => { a.set([x, y, z, r], i * 4); e.set([k, i * 3.7], i * 2); });
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('aE', new THREE.InstancedBufferAttribute(e, 2)); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...globalUniforms, uSunD },
    vertexShader: 'attribute vec4 aA; attribute vec2 aE; varying vec2 v; varying vec2 vE; varying float vN; uniform float uTime, uNear; void main(){ v = position.xy; vE = aE; vec3 c = aA.xyz + vec3(sin(uTime * .05 + aE.y) * 1.6, sin(uTime * .11 + aE.y) * .16, cos(uTime * .04 + aE.y) * 1.2); vec4 mv = viewMatrix * modelMatrix * vec4(c, 1.); vN = smoothstep(max(2.5, uNear), max(2.5, uNear) + 7., -mv.z); mv.xy += position.xy * aA.w * vec2(1.7, .8); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `varying vec2 v; varying vec2 vE; varying float vN; uniform float uTime; ${NOISE}\nvoid main(){ float d = length(v * vec2(1., 1.1)); vec2 p = v * 1.9 + vE.y; float n = fbm2(p + uTime * .02); float n2 = fbm2(p * 2.4 + n - uTime * .03); float a = smoothstep(1., .15, d + (.5 - n) * .9) * smoothstep(.2, .62, n * .7 + n2 * .45); a *= vE.x * vN * smoothstep(1., .75, length(v)); if (a < .01) discard; float l = clamp(.55 + v.y * .5 + (n2 - .5) * .9, 0., 1.); gl_FragColor = vec4(mix(vec3(.62, .58, .74), vec3(1.4, 1.16, .96), l), a); }`,
  }));
  m.frustumCulled = false; m.renderOrder = 3; return m;
}

// Trụ núi đá: thân nhiều gờ dọc, đỉnh phủ rêu và thông.
function peak(b, rnd, { p, r, h, top = 0.35, pines = 5, flat = 0 }) {
  const A = 56; const R = 26; const s0 = rnd() * 9; const pos = [[], []];
  const at = (i, j) => {
    const a = (i / A) * PI * 2; const v = j / R; const body = v < 0.82 ? 1 - v * (1 - top) * 0.75 : (1 - 0.82 * (1 - top) * 0.75) * (flat ? 1 - 0.12 * ((v - 0.82) / 0.18) ** 2 : Math.sqrt(max(0, 1 - ((v - 0.82) / 0.185) ** 2)));
    const ridge = 0.13 * sin(a * 3 + s0) + 0.1 * (1 - 2 * Math.abs(sin(a * 4 + s0 * 2.3 + v * 1.6))) + 0.05 * (1 - 2 * Math.abs(sin(a * 8 + s0 * 3 - v * 2))) + 0.045 * sin(v * 15 + s0 + a * 2) + 0.02 * sin(v * 41 + a * 3); const q = r * body * (1 + ridge);
    return [p[0] + cos(a) * q + 0.13 * r * sin(v * 3 + s0), p[1] + (v < 0.82 ? v / 0.82 * 0.9 : 0.9 + ((v - 0.82) / 0.18) * (flat ? 0.015 : 0.1)) * h + (flat ? 0 : 0.02 * h * sin(a * 3 + s0) * v), p[2] + sin(a) * q];
  };
  const nor = [[], []];
  const nrm = (i, j) => { const q = at(i, j); const u = at(i + 0.5, j).map((v, k) => v - q[k]); const w = at(i, min(R, j + 0.5)).map((v, k) => v - q[k]); const n = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]]; const l = hypot(...n); return l > 1e-6 ? n.map((v) => v / l) : [0, 1, 0]; };
  const tri = (x, y, z, m) => { const u = [y[0] - x[0], y[1] - x[1], y[2] - x[2]]; const w = [z[0] - x[0], z[1] - x[1], z[2] - x[2]]; const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...n) || 1; const k = n[1] / l > 0.5 - (x[1] > p[1] + h * 0.8 ? 0.28 : 0) ? 1 : 0; pos[k].push(...x, ...y, ...z); if (m) nor[k].push(...m.flat()); else for (let i = 0; i < 3; i++) nor[k].push(0, 1, 0); };
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = at(i, j); const c = at(i + 1, j); const d = at(i + 1, j + 1); const e = at(i, j + 1); const na = nrm(i, j); const nc = nrm(i + 1, j); const nd = nrm(i + 1, j + 1); const ne = nrm(i, j + 1); tri(a, d, c, [na, nd, nc]); tri(a, e, d, [na, ne, nd]); }
  if (flat) { const c = [0, 0, 0]; for (let i = 0; i < A; i++) { const e = at(i, R); for (let k = 0; k < 3; k++) c[k] += e[k] / A; } for (let i = 0; i < A; i++) tri(at(i, R), c, at(i + 1, R)); }
  pos.forEach((q, k) => { if (!q.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor[k], 3)); b.add(g, k ? M.moss : M.rock2); });
  for (let i = 0; i < pines; i++) { const a = rnd() * PI * 2; const v = flat ? 0.99 : i % 3 === 2 ? 0.5 + rnd() * 0.3 : 0.86 + rnd() * 0.1; const [x, y, z] = at((a / (PI * 2)) * A, v * R); const s = (0.35 + rnd() * 0.35) * (h > 16 ? 1.5 : 1); pine(b, [x, y - 0.1, z], s, rnd); }
}
// Thông núi: thân nghiêng, tán xếp từng tầng dẹt.
const blob = new THREE.IcosahedronGeometry(1, 1);
function pine(b, [x, y, z], s, rnd) {
  const a = rnd() * 6; const dx = cos(a) * 0.5; const dz = sin(a) * 0.5;
  b.within({ p: [x, y, z], s }, () => { b.tube([[0, 0, 0], [dx * 0.4, 0.9, dz * 0.4], [dx * 1.1, 1.8, dz * 1.1]], 0.1, M.trunk, {}, 4); for (let i = 0; i < 4; i++) { const t = i / 3; b.add(blob, M.pine, { p: [dx * (0.4 + t * 0.8) + (rnd() - 0.5) * 0.9 * (1 - t), 0.85 + t * 1.15, dz * (0.4 + t * 0.8) + (rnd() - 0.5) * 0.9 * (1 - t)], s: [1.05 - t * 0.45, 0.2, 0.95 - t * 0.4], r: [0, rnd() * 6, 0] }); } });
}
// Nam Thiên Môn: năm gian, mái chồng, cột son, biển vàng.
function gate(b, t) {
  b.within(t, () => {
    b.box(17, 1.1, 5, M.marble, { p: [0, 0.2, 0] }, 0.1).box(19, 0.7, 6.4, M.marble, { p: [0, -0.5, 0] }, 0.1);
    for (const [x, hh] of [[-7, 6.2], [-3.1, 8.4], [3.1, 8.4], [7, 6.2]]) for (const z of [-1.2, 1.2]) { b.cyl(0.42, 0.46, hh, M.red, { p: [x, 0.7 + hh / 2, z] }, 16).cyl(0.62, 0.7, 0.5, M.marble, { p: [x, 1, z] }, 16).cyl(0.48, 0.48, 0.4, M.gold, { p: [x, 0.5 + hh, z] }, 16); for (let k = 0; k < 9; k++) b.ring(0.45, 0.07, M.gold, { p: [x, 1.8 + k * (hh - 2) / 9, z], r: [PI / 2 + 0.45, 0, k * 0.7] }, 14); }
    for (const s of [-1, 1]) { b.box(4.5, 0.7, 2.9, M.red, { p: [s * 5.1, 6.7, 0] }).box(4.7, 0.16, 3.1, M.gold, { p: [s * 5.1, 7.08, 0] }).box(4.7, 0.16, 3.1, M.gold, { p: [s * 5.1, 6.32, 0] }); roof(b, 2.4, 1.5, { p: [s * 5.3, 7.1, 0], s: [1.35, 1, 1] }, M.tile); }
    b.box(7.6, 1, 3.1, M.red, { p: [0, 9.1, 0] }).box(7.8, 0.18, 3.3, M.gold, { p: [0, 9.65, 0] }).box(7.8, 0.18, 3.3, M.gold, { p: [0, 8.55, 0] });
    roof(b, 3.1, 1.6, { p: [0, 9.7, 0], s: [1.7, 1, 1] }, M.tile); b.box(6.4, 1.2, 2.4, M.trim, { p: [0, 11.2, 0] }); for (let k = -3; k <= 3; k++) b.box(0.55, 0.7, 2.5, M.glow, { p: [k * 0.86, 11.2, 0] }); roof(b, 2.6, 2.1, { p: [0, 11.8, 0], s: [1.7, 1, 1] }, M.tile);
    for (const z of [-1.7, 1.7]) b.box(2.9, 1.15, 0.16, M.trim, { p: [0, 9.1, z] }).box(3.1, 0.12, 0.2, M.gold, { p: [0, 9.7, z] }).box(3.1, 0.12, 0.2, M.gold, { p: [0, 8.5, z] });
    b.lathe([[0, 0], [0.5, 0.1], [0.24, 0.5], [0.36, 0.8], [0.06, 1.6], [0, 1.7]], M.gold, { p: [0, 13.8, 0] }, 12);
  });
}
// Chùa: điện hai tầng mái và tháp chín tầng bên cạnh.
function temple(b, t) {
  b.within(t, () => {
    b.box(8.4, 0.9, 6.4, M.marble, { p: [0, 0.2, 0] }, 0.08); b.box(6.4, 2.5, 4.4, M.red, { p: [0, 1.8, 0] });
    for (const z of [-2.7, 2.7]) for (let k = 0; k < 6; k++) b.cyl(0.17, 0.18, 2.6, M.red, { p: [-3.4 + k * 1.36, 1.85, z] }, 10); for (const z of [-2.24, 2.24]) for (let k = -2; k <= 2; k++) b.box(0.8, 1.6, 0.08, M.glow, { p: [k * 1.2, 1.7, z] });
    roof(b, 3.5, 1.4, { p: [0, 3.05, 0], s: [1.32, 1, 1] }, M.tile); b.box(4.6, 1.2, 2.9, M.red, { p: [0, 4.3, 0] }); for (const z of [-1.48, 1.48]) for (let k = -1; k <= 1; k++) b.box(0.9, 0.6, 0.06, M.glow, { p: [k * 1.3, 4.3, z] }); roof(b, 2.6, 2, { p: [0, 4.85, 0], s: [1.4, 1, 1] }, M.tile);
    b.within({ p: [6.6, -0.2, -0.8] }, () => { let y = 0; for (let i = 0; i < 7; i++) { const w = 1.45 - i * 0.14; const h = 1.35 - i * 0.07; b.cyl(w * 0.8, w * 0.82, h, M.white, { p: [0, y + h / 2, 0] }, 8); b.box(0.5, h * 0.55, w * 1.6, M.glow, { p: [0, y + h * 0.48, 0] }); y += h; roof(b, w * 1.25, 0.5, { p: [0, y - 0.05, 0] }, M.tile); y += 0.26; } b.lathe([[0, 0], [0.3, 0], [0.16, 0.4], [0.24, 0.7], [0.05, 1.7], [0, 1.8]], M.gold, { p: [0, y + 0.1, 0] }, 10); });
  });
}
// Hoa văn mây cuộn khắc trên mặt đài đá.
function terraceTexture(size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, size, size); g.translate(size / 2, size / 2); g.scale(size / 2, size / 2); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  const circle = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }; const around = (n, r, fn) => { for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * PI * 2); g.translate(0, -r); fn(i); g.restore(); } };
  for (const r of [0.6, 0.612, 0.7, 0.706, 0.9, 0.908, 0.975, 0.985]) circle(r, 0.004);
  const curl = (x, y, r, s) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40; const a = t * PI * 3.4; const q = r * (1 - t * 0.88); g[i ? 'lineTo' : 'moveTo'](x + s * cos(a + PI) * q, y - sin(a) * q); } g.stroke(); };
  around(18, 0.8, () => { g.lineWidth = 0.0065; curl(-0.052, 0.012, 0.05, 1); curl(0.052, 0.012, 0.05, -1); curl(0, -0.034, 0.038, 1); g.beginPath(); g.moveTo(-0.13, 0.06); g.quadraticCurveTo(0, 0.09, 0.13, 0.06); g.stroke(); });
  around(48, 0.655, () => { g.lineWidth = 0.005; g.beginPath(); g.moveTo(-0.034, 0.03); g.quadraticCurveTo(-0.03, -0.012, 0, -0.03); g.quadraticCurveTo(0.03, -0.012, 0.034, 0.03); g.stroke(); });
  around(90, 0.94, (i) => { g.lineWidth = 0.004; g.beginPath(); g.moveTo(-0.02, i % 2 ? 0.018 : -0.018); g.lineTo(0.02, i % 2 ? -0.018 : 0.018); g.stroke(); });
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t;
}
// Đàn hạc: mỗi con là hai cánh vỗ và thân mảnh, tính trên GPU.
function cranes(n) {
  const v = [[0, 0, 0.55, 0], [-0.07, 0, -0.1, 0], [0.07, 0, -0.1, 0], [-0.05, 0, -0.1, 0], [0.05, 0, -0.1, 0], [0, 0, -0.85, 2]]; for (const s of [-1, 1]) v.push([0, 0, 0.2, 0], [0, 0, -0.12, 0], [s * 0.55, 0, 0.12, 1], [0, 0, -0.12, 0], [s * 0.5, 0, -0.16, 1], [s * 0.55, 0, 0.12, 1], [s * 0.55, 0, 0.12, 1], [s * 0.5, 0, -0.16, 1], [s * 1.2, 0, -0.2, 3]);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap((q) => q.slice(0, 3)), 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(v.map((q) => q[3]), 1)); g.setAttribute('aI', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)); g.instanceCount = n;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: globalUniforms,
    vertexShader: 'attribute float aW, aI; uniform float uTime; varying float vW; void main(){ vW = aW; float g = floor(aI / 5.); float k = mod(aI, 5.); float a = uTime * .05 * (g > .5 ? -1. : 1.) + g * 2.4 - k * .075; float R = 26. + g * 9. + abs(k - 2.) * 1.3; vec3 c = vec3(sin(a) * R, 7.5 + g * 2.5 + sin(uTime * .5 + aI) * .3 + k * .2, cos(a) * R); float s = g > .5 ? -1. : 1.; float ya = a + s * 1.5708; vec3 p = position; float fl = sin(uTime * 3.4 + aI * 1.3); p.y += (aW > .5 && aW < 1.5 ? .16 : aW > 2.5 ? .62 : 0.) * fl; p.x *= 1. - .12 * abs(fl); p *= 1.15; p.xz = mat2(cos(ya), -sin(ya), sin(ya), cos(ya)) * p.xz; gl_Position = projectionMatrix * viewMatrix * vec4(c + p, 1.); }',
    fragmentShader: 'varying float vW; void main(){ gl_FragColor = vec4(mix(vec3(1., .97, .92), vec3(.12, .1, .12), smoothstep(1.7, 2.4, vW)), 1.); }' }));
  m.frustumCulled = false; return m;
}

export default {
  id: 'tayduky', name: 'Tây Du Ký', surface: 'may', gloss: 0.45,
  frame: { palette: PAL, build: (b) => {
    b.add(frameGeometry(4, 0.62, 0.34, 0.06), M.lac); b.add(frameGeometry(4.56, 0.02, 0.05, 0.004), M.gold, { p: [0, 0.002, 0] });
    // Bốn góc nạm mây cuộn vàng.
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.within({ p: [x * 4.34, 0.012, z * 4.34] }, () => { b.cyl(0.21, 0.23, 0.03, M.gold, {}, 24).ball(0.075, M.gold, { p: [0, 0.03, 0], s: [1, 0.6, 1] }, 12); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; b.ball(0.055, M.gold, { p: [cos(a) * 0.13, 0.018, sin(a) * 0.13], s: [1, 0.55, 1] }, 10); } });
  } },
  labels: { color: '#ffd98a', opacity: 0.95, off: 0.27, font: "700 60px 'Charm', serif", size: 0.36 },
  marks: { last: '#ffb52e', legal: '#7dffc0', select: '#fff2c0', check: '#ff2412', hint: '#6fc8ff' },
  light: { sun: ['#ffe2b4', 3.1], pos: [-6, 8, 4], hemi: ['#bcd4ee', '#a07a58', 0.75], env: 0.62, spread: 11 },
  fog: ['#e2a884', 38, 170],
  post: { bloom: 0.42, threshold: 1.05, exposure: 0.95, tone: 1, sat: 1.24, contrast: 1.06, vignette: 0.24, grain: 0.012, low: [0.0, 0.002, 0.012], high: [0.016, 0.008, -0.01], vig: '#2a1a1c' },
  env: [['#ffe2b4', 8, [-6, 9, 4], [6, 0.1, 5]], ['#cfe4ff', 3, [8, 7, -4], [6, 4, 0.1]], ['#ffcf9a', 3, [-9, 2.5, -4], [0.1, 3, 6]]],
  build({ q }) {
    const group = new THREE.Group(); const rnd = seeded(77);
    const uSunD = { value: new THREE.Vector3(-0.52, 0.26, -0.82).normalize() };
    const sky = skyMesh(SKY, { uSunD }); group.add(sky, cloudSea(q, uSunD));

    // Đài đá khắc mây đặt trên đỉnh núi bằng.
    const map = terraceTexture(q > 1 ? 2048 : 1024);
    const top = new THREE.Mesh(new THREE.CircleGeometry(7.5, 96).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map, roughness: 0.75, bumpMap: map, bumpScale: -1.6 }));
    top.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'float mk = texture2D(map, vMapUv).r; diffuseColor.rgb = mix(vec3(.6, .53, .43), vec3(.78, .5, .16), mk);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mk * .7;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.8, .36, mk);'); };
    top.position.y = -0.34; top.receiveShadow = true; group.add(top);
    const b = new Builder();
    b.lathe([[7.5, -0.34], [7.68, -0.39], [7.72, -0.52], [7.55, -0.62], [7.45, -0.66], [7.45, -1.05], [7.62, -1.1], [7.9, -1.16], [7.95, -1.32], [9.1, -1.34], [9.2, -1.42], [9.2, -1.78], [10.4, -1.8]], M.marble, {}, 96);
    b.ring(7.7, 0.045, M.gold, { p: [0, -0.46, 0], r: [PI / 2, 0, 0] }, 96).ring(9.19, 0.04, M.gold, { p: [0, -1.5, 0], r: [PI / 2, 0, 0] }, 96);
    for (let i = 0; i < 40; i++) b.within({ r: [0, (i / 40) * PI * 2, 0] }, () => b.shape([[-0.42, 0], [-0.5, 0.2], [-0.2, 0.36], [0, 0.42], [0.2, 0.36], [0.5, 0.2], [0.42, 0]], 0.09, i % 2 ? M.marble : M.trim, { p: [0, -1.12, 7.42], r: [0.12, 0, 0] }, 0.03));
    // Vách đá quanh đài, chìm dần vào mây.
    peak(b, rnd, { p: [0, -14.4, 0], r: 13.6, h: 13.8, top: 0.72, pines: 0, flat: 1 });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * PI * 2 + rnd() * 0.3; const r = 10.2 + rnd() * 1.1; const s = 0.35 + rnd() * 0.65; b.add(new THREE.DodecahedronGeometry(1, 0), rnd() < 0.5 ? M.rock : M.rock2, { p: [cos(a) * r, -1.75, sin(a) * r], s: [s * 1.2, s * (0.7 + rnd() * 0.7), s], r: [rnd(), rnd() * 6, rnd()] }); if (rnd() < 0.7) b.add(blob, M.pine, { p: [cos(a + 0.16) * r, -1.7, sin(a + 0.16) * r], s: [0.5, 0.26, 0.45] }); }
    // Trụ đèn đá bốn góc.
    const glows = [];
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; const x = sin(a) * 8.55; const z = cos(a) * 8.55; b.within({ p: [x, -1.34, z], r: [0, a, 0] }, () => { b.cyl(0.34, 0.42, 0.22, M.marble, { p: [0, 0.1, 0] }, 8).cyl(0.13, 0.17, 0.9, M.marble, { p: [0, 0.6, 0] }, 8).cyl(0.36, 0.2, 0.2, M.marble, { p: [0, 1.12, 0] }, 8).cyl(0.2, 0.2, 0.36, M.glow, { p: [0, 1.4, 0] }, 8); for (let k = 0; k < 4; k++) b.box(0.07, 0.38, 0.07, M.marble, { p: [cos(k * PI / 2 + PI / 4) * 0.25, 1.4, sin(k * PI / 2 + PI / 4) * 0.25] }); b.cyl(0.1, 0.5, 0.26, M.trim, { p: [0, 1.7, 0] }, 8).ball(0.1, M.gold, { p: [0, 1.88, 0] }, 10); }); glows.push({ p: [x, 0.08, z], r: 1.1, color: '#ffb45a', k: 0.28 }); }
    // Hai cây thông già uốn mình bên vách.
    const old = (x, z, s, turn) => b.within({ p: [x, -2, z], r: [0, turn, 0], s }, () => {
      b.tube([[0, -0.6, 0], [0.25, 0.9, 0.1], [-0.35, 1.9, 0], [0.2, 2.9, 0.2], [1.3, 3.5, 0.25]], 0.24, M.trunk, {}, 14); b.tube([[-0.25, 1.8, 0], [-1.2, 2.3, -0.3], [-2.1, 2.35, -0.2]], 0.12, M.trunk, {}, 8); b.tube([[0.1, 2.7, 0.2], [-0.4, 3.5, 0.7], [-0.8, 3.9, 0.8]], 0.11, M.trunk, {}, 8);
      for (const [px, py, pz, w] of [[-2.1, 2.55, -0.2, 1.05], [-1.3, 2.75, -0.4, 0.8], [1.5, 3.7, 0.25, 1.25], [0.5, 3.75, -0.2, 0.9], [2.3, 3.45, 0.5, 0.75], [-0.85, 4.1, 0.85, 1.0], [0, 4.45, 0.4, 0.75]]) for (let k = 0; k < 5; k++) b.add(blob, M.pine, { p: [px + (rnd() - 0.5) * w, py + (rnd() - 0.5) * 0.22, pz + (rnd() - 0.5) * w], s: [w * (0.45 + rnd() * 0.25), 0.17 + rnd() * 0.07, w * (0.42 + rnd() * 0.25)], r: [0, rnd() * 6, 0] });
    });
    old(-9.9, -6.9, 1.15, 0.5); old(9.9, 6.9, 1.15, 0.5 + PI);
    group.add(b.mesh(PAL, { rimPower: 0.14, rim: '#ffe2b8', high: q > 1 }));

    // Núi quanh bàn, cổng trời và chùa ở cả hai đầu để bên nào ngồi cũng thấy.
    const far = new Builder(); const side = () => {
      peak(far, rnd, { p: [-24, -14, -36], r: 7.6, h: 15, top: 0.75, pines: 6, flat: 1 }); temple(far, { p: [-24, 1.05, -36], r: [0, 0.5, 0], s: 1.05 });
      gate(far, { p: [14, -1.6, -58], r: [0, -0.22, 0], s: 1.15 });
      for (const [x, z, r, h] of [[-9, -46, 3.4, 15], [-39, -24, 4.4, 19], [31, -31, 4.2, 17], [38, -13, 3.6, 13], [-36, -5, 3.2, 11], [27, -21, 2.4, 9.5], [-5, -62, 4.2, 20]]) peak(far, rnd, { p: [x, -10, z], r, h, pines: q > 0 ? 5 : 2 });
    };
    side(); far.within({ r: [0, PI, 0] }, side);
    group.add(far.mesh(PAL, { cast: false, receive: false, rimPower: 0.4, rim: '#ffd2a0' }));
    for (const s of [-1, 1]) { glows.push({ p: [s * -15, 6, s * 56], r: 17, color: '#ffc46a', k: 0.34 }, { p: [s * -15, 12, s * 56], r: 8, color: '#ffe2a0', k: 0.3 }, { p: [s * 24, 6.5, s * 33], r: 8, color: '#ffb060', k: 0.18 }); }
    group.add(halos(glows));
    const list = []; for (const s of [-1, 1]) list.push([s * 14, -3.4, s * -54, 9], [s * 21, -2.8, s * -52, 6.5], [s * 7, -3.4, s * -52, 6.5], [s * -26, -1.8, s * -29, 6], [s * -17, -2.6, s * -31, 5.5], [s * 30, 0.5, s * -25, 6], [s * -34, 1, s * -14, 5.5], [s * 13, -3.8, s * -15, 5, 0.8], [s * -13.5, -3.9, s * -10, 4.6, 0.8]);
    for (const [x, z, r] of [[-9, -46, 3.4], [-39, -24, 4.4], [31, -31, 4.2], [38, -13, 3.6], [-36, -5, 3.2], [27, -21, 2.4], [-5, -62, 4.2]]) for (const s of [-1, 1]) list.push([s * x * 0.95, -5.4, s * z * 0.95, r * 1.7]);
    group.add(puffs(q > 0 ? list : list.filter((_, i) => i % 9 < 6), uSunD));
    group.add(cranes(10));
    group.add(motes({ count: q > 0 ? 70 : 34, box: [26, 10, 26], center: [0, 2.6, 0], size: [0.04, 0.075], colors: ['#ffc2d0', '#ff9db8', '#ffe2e6'], shape: 'petal', vel: [0.5, -0.3, 0.24], sway: 0.8, tumble: 1.4, blending: 'alpha', glow: 0.85 }));
    group.add(motes({ count: 34, box: [22, 6, 22], center: [0, 1.6, 0], size: [0.03, 0.06], colors: ['#ffe9a8', '#ffd27a'], shape: 'ember', vel: [0.08, 0.1, -0.06], sway: 1.2, glow: 1.2, flicker: 0.8, seed: 5 }));
    void min;
    return { group, sky };
  },
};
