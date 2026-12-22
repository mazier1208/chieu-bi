// Bối cảnh Neon: đường chân trời synthwave, mặt trời kẻ sọc, núi lưới và nền kính tối phản chiếu.
import { THREE, skyMesh, motes, shaderPlane, globalUniforms, NOISE } from './kit.js';
import { Builder } from '../builder.js';
import { frameGeometry } from '../board.js';

const PI = Math.PI;
const PAL = [{ c: '#0b0620', c2: '#7a3cff', r: 0.16, m: 0.6, coat: 1 }, { c: '#ff2bd6', r: 0.3, e: 2.6 }, { c: '#1fe9ff', r: 0.3, e: 2.4 }, { c: '#8a4bff', r: 0.3, e: 2.2 }, { c: '#160a3a', r: 0.3, m: 0.5 }];
const SKY = /* glsl */`
vec3 sun(vec3 d, vec3 k){ if (dot(d, k) < 0.) return vec3(0.); vec3 u = normalize(cross(k, vec3(0., 1., 0.))), v = cross(u, k); vec2 q = vec2(dot(d, u), dot(d, v)); float r = length(q); float R = .3; float y = (q.y + R) / (2. * R);
  float gap = mix(.0, .62, smoothstep(.62, .0, y)); float s = step(gap, fract(y * 13. - uTime * .12)); float disc = smoothstep(R, R - .003, r) * mix(1., s, step(y, .62)); vec3 c = mix(vec3(1., .1, .55), vec3(1., .78, .18), smoothstep(.12, .9, y)); c *= .92; return c * disc + vec3(.8, .08, .45) * exp(-max(r - R, 0.) * 9.) * .3 * (1. - disc * .6); }
vec3 sky(vec3 d){
  float h = d.y; vec3 c = mix(vec3(.17, .02, .24), vec3(.03, .012, .12), smoothstep(-.02, .34, h)); c = mix(c, vec3(.008, .004, .04), smoothstep(.25, .9, h)); c += vec3(.75, .07, .5) * exp(-abs(h) * 16.) * .38;
  float a = atan(d.x, d.z); vec2 sp = vec2(a * 70., h * 90.); float st = step(.986, hash21(floor(sp))); c += vec3(.8, .85, 1.) * st * smoothstep(.45, .05, length(fract(sp) - .5)) * smoothstep(.02, .4, h) * (.5 + .5 * sin(uTime * 3. + hash21(floor(sp)) * 60.));
  c += sun(d, normalize(vec3(0., .2, -1.))) + sun(d, normalize(vec3(0., .2, 1.)));
  float cl = fbm(vec3(normalize(d.xz + 1e-5) * 4.5, h * 40. + uTime * .02)); c = mix(c, vec3(.5, .06, .45), smoothstep(.55, .8, cl) * smoothstep(.3, .02, h) * .35); return c;
}`;

export default {
  id: 'neon', name: 'Neon', surface: 'luoi', gloss: 1,
  frame: { palette: PAL, build: (b) => { b.add(frameGeometry(4, 0.6, 0.34, 0.07), 0); b.add(frameGeometry(4.0, 0.022, 0.05, 0.004), 2, { p: [0, 0.006, 0] }); b.add(frameGeometry(4.56, 0.03, 0.05, 0.004), 1, { p: [0, 0.002, 0] }); b.add(frameGeometry(4.56, 0.036, 0.04, 0.004), 1, { p: [0, -0.31, 0] }); } },
  labels: { color: '#9df6ff', opacity: 1, off: 0.28, font: "600 58px 'Chakra Petch', sans-serif", glow: 1.5 },
  marks: { last: '#ff9a2f', legal: '#3dffb5', select: '#ffffff', check: '#ff1a4f', hint: '#6f8bff' },
  light: { sun: ['#c9b8ff', 1.5], pos: [-4, 9, 4], hemi: ['#5a3cff', '#ff2bd6', 0.5], env: 0.9, spread: 10 },
  fog: null,
  post: { bloom: 1.0, threshold: 0.85, exposure: 1.05, tone: 1, sat: 1.15, contrast: 1.05, vignette: 0.45, grain: 0.02, scan: 0.1, low: [0.008, 0.0, 0.03], high: [0.0, 0.0, 0.0], vig: '#04010f' },
  env: [['#ff3fc8', 9, [-8, 3, -4], [0.2, 3, 9]], ['#2fe6ff', 9, [8, 3, 4], [0.2, 3, 9]], ['#cdbcff', 6, [0, 10, 0], [5, 0.1, 5]]],
  build({ q }) {
    const group = new THREE.Group();
    const sky = skyMesh(SKY);
    group.add(sky);
    group.add(shaderPlane(320, -1.7, `${SKY}
      float line(float x, float w){ float f = abs(fract(x - .5) - .5); float d = fwidth(x); return smoothstep(w + d, w, f) * clamp(1. / (1. + d * 7.), 0., 1.); }
      void main(){ vec2 p = vP.xz; vec3 v = normalize(vP - cameraPosition); float dist = length(vP - cameraPosition); vec3 r = v; r.y = abs(r.y) + .001; float fr = .08 + .92 * pow(1. - abs(v.y), 3.); vec3 c = vec3(.012, .006, .035) + sky(normalize(r)) * fr * .34;
        vec2 g = p * .42 + vec2(0., uTime * .22); float l = max(line(g.x, .012), line(g.y, .012)); float big = max(line(g.x * .25, .006), line(g.y * .25, .006)); vec3 gc = mix(vec3(.1, .75, 1.), vec3(1., .1, .75), smoothstep(6., 42., length(p))); c += gc * (l * 1.5 + big * 1.4) * exp(-dist * .008);
        float rr = length(p); float w = fract(uTime * .09); float pulse = smoothstep(.9, 0., abs(rr - w * 70.)) * (1. - w); c += gc * pulse * (.25 + l * 1.8); float sq = max(abs(p.x), abs(p.y)); c += mix(vec3(1., .1, .7), vec3(.1, .8, 1.), .5 + .5 * sin(atan(p.y, p.x) * 2.)) * exp(-max(sq - 4.6, 0.) * 1.1) * .34;
        c = mix(c, vec3(.3, .035, .33), smoothstep(60., 150., dist) * .9); gl_FragColor = vec4(c, 1.); }`));
    // Dãy núi khung dây.
    const seg = q > 0 ? 96 : 56;
    const mg = new THREE.PlaneGeometry(2, 1, seg * 2, 14);
    const mm = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: globalUniforms, vertexShader: `varying vec2 vG; varying float vH, vD; ${NOISE} void main(){ float a = position.x * 3.14159; float rr = 46. + (position.y + .5) * 60.; vec3 p = vec3(sin(a) * rr, 0., cos(a) * rr); float side = pow(abs(sin(a)), 1.3); float h = pow(fbm2(vec2(a * 9., rr * .07)), 1.5) * 44. * smoothstep(46., 74., rr) * (.12 + .88 * side); p.y = h - 1.8; vG = vec2(a * 30.5577, rr * .24); vH = h; vec4 mv = modelViewMatrix * vec4(p, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`, fragmentShader: 'varying vec2 vG; varying float vH, vD; void main(){ vec2 f = abs(fract(vG - .5) - .5) / fwidth(vG); float l = 1. - smoothstep(.6, 1.6, min(f.x, f.y)); vec3 c = vec3(.02, .006, .05); c += mix(vec3(.12, .5, 1.), vec3(1., .15, .8), smoothstep(0., 20., vH)) * l * 1.3; c = mix(c, vec3(.24, .03, .3), smoothstep(50., 170., vD) * .7); gl_FragColor = vec4(c, 1.); }' });
    const mt = new THREE.Mesh(mg, mm); mt.frustumCulled = false; group.add(mt);
    const b = new Builder();
    b.box(9.9, 0.16, 9.9, 0, { p: [0, -0.46, 0] }, 0.04).box(10.6, 0.14, 10.6, 4, { p: [0, -0.62, 0] }, 0.04).box(9.0, 0.7, 9.0, 0, { p: [0, -1.05, 0] }).box(11.6, 0.12, 11.6, 0, { p: [0, -1.5, 0] }, 0.04);
    for (const [r, y, m] of [[4.97, -0.46, 3], [5.32, -0.62, 2], [5.82, -1.5, 1]]) for (let s = 0; s < 4; s++) b.within({ r: [0, (s * PI) / 2, 0] }, () => b.box(r * 2, 0.035, 0.035, m, { p: [0, y, r] }));
    group.add(b.mesh(PAL, { rimPower: 0.1, high: q > 1 }));
    // Kim tự tháp và vòng xoay lơ lửng.
    const wire = (geo, color, k = 1.6) => { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })); const s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#08031a', transparent: true, opacity: 0.75 })); s.scale.setScalar(0.985); const g = new THREE.Group(); g.add(s, l); return g; };
    const spin = [];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + 0.31; const r = 13 + (i % 3) * 5; const g = wire(i % 2 ? new THREE.ConeGeometry(1.1, 1.7, 4) : new THREE.OctahedronGeometry(0.95), ['#1fe9ff', '#ff2bd6', '#ff9a2f', '#8a4bff'][i % 4]); g.position.set(Math.sin(a) * r, 0.6 + (i % 4) * 1.1, Math.cos(a) * r); spin.push([g, g.position.y, 0.2 + (i % 3) * 0.12]); group.add(g); }
    const rings = [];
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(9.6 + i * 1.5, 0.028, 6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(['#1fe9ff', '#ff2bd6', '#8a4bff'][i]).multiplyScalar(2) })); m.rotation.x = PI / 2; m.position.y = -1.3 + i * 0.25; rings.push(m); group.add(m); }
    group.add(motes({ count: 90, box: [26, 10, 26], center: [0, 3, 0], size: [0.012, 0.03], colors: ['#1fe9ff', '#ff2bd6', '#ffffff', '#ff9a2f'], shape: 'pixel', vel: [0, 0.4, 0], sway: 0.15, glow: 1.6 }));
    return { group, sky, update: (t) => { spin.forEach(([g, y, v], i) => { g.rotation.y = t * v; g.position.y = y + Math.sin(t * 0.8 + i) * 0.3; }); rings.forEach((r, i) => { r.rotation.z = t * 0.12 * (i % 2 ? -1 : 1) + i; }); } };
  },
};
