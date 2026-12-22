// Bối cảnh Thế giới khối: hòn đảo bay dựng bằng khối vuông, thác nước, cây cối và mặt trời vuông.
import { THREE, skyMesh, motes, halos, globalUniforms, NOISE } from './kit.js';
import { Builder, seeded } from '../builder.js';

const PI = Math.PI;
const px = (c, c2, o = {}) => ({ c, c2, r: 0.95, pat: 'pixel', ps: 0.5, pb: 0.7, ...o });
const PAL = [
  px('#6fbf3c', '#559b29'), px('#8a5f3a', '#6f4a2b'), px('#8d8f94', '#74767c'), px('#e6d49a', '#d2be80'), px('#3f8f2f', '#2f7022'), px('#6b4a2a', '#523619'), px('#ffffff', '#e6f0ff', { e: 0.18 }), px('#e8e4da', '#cfc9bb'), px('#ff5a4a', '#d93d30'), px('#ffd84a', '#f0b920'), { c: '#ffb43a', r: 0.5, e: 2.4 }, px('#b98a50', '#976c39', { ps: 1 }), px('#58d8ff', '#3bb4e6', { e: 0.5 }), px('#ff9fd0', '#f07fb8'), px('#a7a9ae', '#8c8e94', { ps: 1 }), px('#2f7a28', '#25611f'),
];
const SKY = /* glsl */`
vec3 sky(vec3 d){
  float h = d.y; vec3 c = mix(vec3(.2, .52, .95), vec3(.07, .33, .88), smoothstep(-.05, .3, h)); c = mix(c, vec3(.03, .16, .62), smoothstep(.25, .95, h)); c = mix(c, vec3(.3, .62, .96), smoothstep(-.02, -.5, h));
  for (int i = 0; i < 2; i++) { vec3 k = i == 0 ? normalize(vec3(-.42, .36, -.85)) : normalize(vec3(.5, .4, .8)); vec3 u = normalize(cross(k, vec3(0., 1., 0.))), v = cross(u, k); vec2 q = vec2(dot(d, u), dot(d, v)); if (dot(d, k) > 0. && i == 0) { q = floor(q * 90. + .5) / 90.; float m = max(abs(q.x), abs(q.y)); c = mix(c, vec3(1.6, 1.4, .85), step(m, .072)); c = mix(c, vec3(1.9, 1.8, 1.3), step(m, .05)); c += vec3(.4, .3, .1) * smoothstep(.5, .07, m); } }
  return c;
}`;

export default {
  id: 'khoi', name: 'Thế giới khối', surface: 'khoi', gloss: 0,
  frame: { palette: PAL, build: (b) => { const S = 0.6; for (let i = -7; i <= 7; i++) for (const [x, z] of [[i * S + 0, 4.3], [i * S, -4.3], [4.3, i * S], [-4.3, i * S]]) { if (Math.abs(i) === 7 && Math.abs(z) < 4.3) continue; const c = Math.abs(i) === 7; b.box(S, c ? 0.62 : 0.5, S, c ? 9 : 14, { p: [x + (c ? Math.sign(x) * 0.1 : 0), c ? -0.2 : -0.24, z] }); } } },
  labels: { color: '#fff7df', opacity: 1, off: 0.29, font: "700 74px 'Handjet', monospace", size: 0.44, y: 0.016 },
  marks: { last: '#ffd23a', legal: '#3dff7a', select: '#ffffff', check: '#ff3020', hint: '#3f8bff' },
  light: { sun: ['#fff1cf', 3.3], pos: [-5, 9, 4], hemi: ['#a8d8ff', '#8a9a5a', 0.75], env: 0.6, spread: 12 },
  fog: ['#8cc8fb', 44, 170],
  post: { bloom: 0.32, threshold: 1.15, exposure: 0.92, tone: 1, sat: 1.16, contrast: 1.03, vignette: 0.2, grain: 0, vig: '#0a2a5a' },
  env: [['#ffffff', 7, [-4, 9, 3], [6, 0.1, 6]], ['#ffe9b0', 4, [9, 4, 3], [0.1, 5, 6]]],
  build({ q }) {
    const group = new THREE.Group();
    const sky = skyMesh(SKY);
    group.add(sky);
    const rnd = seeded(31);
    const n2 = (x, z, s) => { const f = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 17) * 43758.5; return v - Math.floor(v); }; const xi = Math.floor(x); const zi = Math.floor(z); const u = x - xi; const v = z - zi; const a = u * u * (3 - 2 * u); const c = v * v * (3 - 2 * v); return (f(xi, zi) * (1 - a) + f(xi + 1, zi) * a) * (1 - c) + (f(xi, zi + 1) * (1 - a) + f(xi + 1, zi + 1) * a) * c; };
    const B = 1; // cạnh khối địa hình
    const R = 15;
    const height = new Map();
    const b = new Builder();
    const water = [];
    const key = (x, z) => x * 100 + z;
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) {
      const r = Math.hypot(x, z) + n2(x * 0.35, z * 0.35, 3) * 4 - 2;
      if (r > R - 0.5) continue;
      const core = Math.max(Math.abs(x), Math.abs(z));
      let h = core <= 6 ? 0 : Math.round((n2(x * 0.22, z * 0.22, 1) - 0.32) * 5.2 * Math.min(1, (core - 6) / 4));
      const river = Math.abs(x - 9 - Math.sin(z * 0.35) * 1.3) < 1.2 && core > 6;
      if (river) h = -1;
      height.set(key(x, z), h);
      const y = -0.52 + h * 0.5;
      const depth = Math.max(1, Math.round((R - r) * 0.62 + n2(x * 0.6, z * 0.6, 9) * 3.2));
      const top = river ? 3 : h >= 2 ? 2 : r > R - 2.2 && n2(x, z, 5) > 0.6 ? 3 : 0;
      if (river) water.push([x, -0.52 - 0.18, z]);
      b.box(B, 0.32, B, top, { p: [x, y - 0.16, z] });
      b.box(B, 0.9, B, top === 3 ? 3 : 1, { p: [x, y - 0.32 - 0.45, z] });
      if (r > R - 6.5 || depth > 1) b.box(B, depth, B, 2, { p: [x, y - 1.22 - depth / 2, z] });
    }
    const ground = (x, z) => -0.52 + (height.get(key(x, z)) ?? 0) * 0.5;
    const free = (x, z) => height.has(key(x, z)) && height.get(key(x, z)) >= 0 && Math.max(Math.abs(x), Math.abs(z)) > 7;
    const tree = (x, z, pink) => { const y = ground(x, z); const H = 2 + Math.floor(rnd() * 2); const L = pink ? 13 : rnd() < 0.5 ? 4 : 15; b.box(0.55, H, 0.55, 5, { p: [x, y + H / 2, z] }); b.box(2.6, 0.9, 2.6, L, { p: [x, y + H + 0.1, z] }).box(1.9, 0.8, 1.9, L, { p: [x + 0.05, y + H + 0.9, z] }).box(1.0, 0.6, 1.0, L, { p: [x, y + H + 1.55, z] }).box(0.7, 0.7, 0.7, L, { p: [x + 1.35, y + H - 0.1, z + 0.6] }).box(0.7, 0.7, 0.7, L, { p: [x - 1.2, y + H + 0.3, z - 0.9] }); };
    for (const [x, z, p] of [[-11, -8, 0], [-9, -11, 1], [-12, 3, 1], [-10, 9, 0], [4, -12, 0], [11, -9, 1], [12, 9, 0], [-3, 12, 1], [5, 12, 0], [-12, -3, 0]]) if (free(x, z)) tree(x, z, p);
    for (let i = 0; i < 90; i++) { const x = Math.round((rnd() - 0.5) * 28); const z = Math.round((rnd() - 0.5) * 28); if (!free(x, z) || height.get(key(x, z)) > 1) continue; const y = ground(x, z); const c = [8, 9, 13, 6][Math.floor(rnd() * 4)]; const ox = (rnd() - 0.5) * 0.6; const oz = (rnd() - 0.5) * 0.6; if (rnd() < 0.55) b.box(0.07, 0.3, 0.07, 4, { p: [x + ox, y + 0.15, z + oz] }).box(0.22, 0.2, 0.22, c, { p: [x + ox, y + 0.38, z + oz] }); else b.box(0.09, 0.32, 0.09, 4, { p: [x + ox, y + 0.16, z + oz] }).box(0.09, 0.22, 0.09, 4, { p: [x + ox + 0.14, y + 0.11, z + oz] }); }
    // Đèn đuốc, rương báu, nhà nhỏ, cừu khối.
    const glows = [];
    for (const [x, z] of [[-6.6, -6.6], [6.6, -6.6], [-6.6, 6.6], [6.6, 6.6]]) { b.box(0.4, 0.9, 0.4, 7, { p: [x, -0.1, z] }).box(0.55, 0.14, 0.55, 14, { p: [x, 0.4, z] }).box(0.34, 0.42, 0.34, 10, { p: [x, 0.68, z] }).box(0.55, 0.14, 0.55, 14, { p: [x, 0.96, z] }); glows.push({ p: [x, 0.68, z], r: 1.8, color: '#ffb040', k: 0.45 }); }
    b.within({ p: [-9, ground(-9, 0), 0], r: [0, 0.5, 0] }, () => { b.box(1.1, 0.7, 0.8, 11, { p: [0, 0.35, 0] }).box(1.14, 0.16, 0.84, 5, { p: [0, 0.5, 0] }).box(0.2, 0.26, 0.1, 9, { p: [0, 0.46, 0.44] }); });
    const sheep = [];
    for (const [x, z, a] of [[-9, 5, 1], [8, 11, 2.4], [-7, -9, 4], [7, -9, 5.4]]) { const s = new Builder(); s.box(0.8, 0.62, 1.15, 6, { p: [0, 0.68, 0] }).box(0.5, 0.5, 0.46, 7, { p: [0, 0.98, 0.72] }).box(0.56, 0.22, 0.4, 6, { p: [0, 1.22, 0.66] }).box(0.08, 0.1, 0.04, 5, { p: [-0.14, 1.0, 0.96] }).box(0.08, 0.1, 0.04, 5, { p: [0.14, 1.0, 0.96] }); for (const u of [-0.24, 0.24]) for (const v of [-0.36, 0.36]) s.box(0.18, 0.4, 0.18, 7, { p: [u, 0.2, v] }); const m = s.mesh(PAL, { rimPower: 0 }); m.position.set(x, ground(x, z), z); m.rotation.y = a; sheep.push([m, a, x, z]); group.add(m); }
    // Các đảo nhỏ và núi xa.
    for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2 + rnd() * 0.4; const r = 34 + rnd() * 34; const cx = Math.cos(a) * r; const cz = Math.sin(a) * r; const cy = -9 + rnd() * 12; const s = 2 + Math.floor(rnd() * 3); for (let x = -s; x <= s; x++) for (let z = -s; z <= s; z++) { const d = Math.hypot(x, z); if (d > s + 0.2) continue; const dp = (s - d + 1) * (1.5 + rnd()); b.box(2, 0.6, 2, 0, { p: [cx + x * 2, cy, cz + z * 2] }).box(2, dp, 2, d < s - 1 ? 2 : 1, { p: [cx + x * 2, cy - 0.3 - dp / 2, cz + z * 2] }); } b.box(1, 4, 1, 5, { p: [cx, cy + 2, cz] }).box(4.4, 2, 4.4, i % 3 ? 4 : 13, { p: [cx, cy + 4.6, cz] }).box(2.6, 1.4, 2.6, i % 3 ? 4 : 13, { p: [cx, cy + 6.2, cz] }); }
    group.add(b.mesh(PAL, { rimPower: 0 }));
    // Nước chảy và thác đổ khỏi mép đảo.
    const wm = new THREE.ShaderMaterial({ transparent: true, uniforms: globalUniforms, vertexShader: 'varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `varying vec3 vW, vN; uniform float uTime;\n${NOISE}\nvoid main(){ vec2 p = vN.y > .5 ? vW.xz + vec2(0., uTime * .7) : vec2(vW.x + vW.z, vW.y + uTime * 3.2); float n = hash21(floor(p * 8.)); float s = step(.78, vnoise2(floor(p * 8.) * vec2(.35, .12))); vec3 c = mix(vec3(.16, .5, .92), vec3(.3, .68, 1.), floor(n * 3.) / 3.); c = mix(c, vec3(.9, .98, 1.), s * .55); gl_FragColor = vec4(c, .86 * smoothstep(-15., -5., vW.y)); }` });
    const falls = [];
    for (const [x, , z] of water) for (const dz of [-1, 1]) if (!height.has(key(x, z + dz))) falls.push([x, z + dz * 0.62]);
    const wi = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), wm, water.length + falls.length);
    const m = new THREE.Matrix4();
    water.forEach(([x, y, z], i) => { m.makeScale(1, 0.3, 1); m.setPosition(x, y + 0.42, z); wi.setMatrixAt(i, m); });
    falls.forEach(([x, z], i) => { m.makeScale(1, 14, 0.24); m.setPosition(x, -7.42, z); wi.setMatrixAt(water.length + i, m); });
    wi.frustumCulled = false;
    group.add(wi);
    // Mây khối.
    const clouds = [];
    for (let i = 0; i < 11; i++) { const c = new Builder(); const n = 4 + Math.floor(rnd() * 4); for (let k = 0; k < n; k++) c.box(3 + Math.floor(rnd() * 3), 1.1, 2 + Math.floor(rnd() * 3), 6, { p: [Math.floor((rnd() - 0.5) * 7), k % 3 === 0 ? 1.1 : 0, Math.floor((rnd() - 0.5) * 4)] }); const o = c.mesh(PAL, { cast: false, receive: false, rimPower: 0 }); const a = (i / 11) * PI * 2; const r = 30 + rnd() * 26; o.position.set(Math.cos(a) * r, i % 3 === 0 ? -9 - rnd() * 4 : 7 + rnd() * 11, Math.sin(a) * r); clouds.push([o, o.position.x, 0.25 + rnd() * 0.3]); group.add(o); }
    group.add(halos(glows));
    group.add(motes({ count: 50, box: [24, 8, 24], center: [0, 2.5, 0], size: [0.028, 0.05], colors: ['#ffffff', '#ffe98a', '#ffc4e4'], shape: 'pixel', vel: [0.25, 0.12, 0.1], sway: 0.5, blending: 'alpha', opacity: 0.85 }));
    if (q === 0) wi.count = water.length;
    return { group, sky, update: (t) => {
      for (const [o, x0, v] of clouds) o.position.x = ((x0 + t * v + 60) % 120) - 60;
      sheep.forEach(([o, a], i) => { const k = (t * 0.5 + i * 1.7) % 6; o.rotation.y = a + Math.sin(t * 0.3 + i) * 0.5; o.rotation.x = k < 1 ? Math.sin(k * PI) * 0.12 : 0; });
    } };
  },
};
