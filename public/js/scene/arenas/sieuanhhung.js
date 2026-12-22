// Bối cảnh Siêu anh hùng: sân đáp trên nóc nhà chọc trời giữa siêu đô thị đêm, đèn pha, xe bay và khe nứt không gian.
import { THREE, NOISE, skyMesh, motes, halos, globalUniforms } from './kit.js';
import { Builder, seeded } from '../builder.js';
import { frameGeometry } from '../board.js';

const PI = Math.PI;
const { sin, cos } = Math;
const PAL = [
  { c: '#2a3550', c2: '#2fd0ff', r: 0.36, m: 0.7, coat: 0.4, pat: 'tech', ps: 0.35 }, { c: '#8fa0bd', r: 0.32, m: 0.9, pat: 'brush' }, { c: '#141a2b', r: 0.5, m: 0.5 }, { c: '#2fd0ff', r: 0.4, e: 2.6 }, { c: '#ff3ea5', r: 0.4, e: 2.4 }, { c: '#ffb13b', r: 0.4, e: 2.4 }, { c: '#39445f', c2: '#28314a', r: 0.75, m: 0.3, pat: 'stone', ps: 0.8 }, { c: '#e8c04a', r: 0.5, m: 0.4 }, { c: '#0b0f1b', r: 0.7 },
];
const SKY = /* glsl */`
vec3 sky(vec3 d){
  float h = d.y; vec3 c = mix(vec3(.075, .045, .17), vec3(.012, .02, .085), smoothstep(-.05, .4, h)); c = mix(c, vec3(.004, .006, .03), smoothstep(.35, 1., h)); c += vec3(.42, .13, .3) * exp(-abs(h) * 8.) * .5;
  float a = atan(d.x, d.z); vec2 rg = normalize(d.xz + 1e-5); float cl = fbm(vec3(rg * 2.4 + uTime * .012, h * 7.) + fbm(vec3(rg * 4.5, h * 11.))); c += mix(vec3(.26, .08, .34), vec3(.06, .2, .48), cl) * smoothstep(.45, .9, cl) * smoothstep(.75, .05, h) * .42;
  vec2 sp = vec2(a * 60., h * 80.); c += vec3(.8, .9, 1.) * step(.988, hash21(floor(sp))) * smoothstep(.5, .1, length(fract(sp) - .5)) * smoothstep(.1, .5, h);
  // Khe nứt không gian phát sáng.
  for (int i = 0; i < 2; i++) { vec3 k = i == 0 ? normalize(vec3(.25, .42, -1.)) : normalize(vec3(-.3, .4, 1.)); vec3 u = normalize(cross(k, vec3(0., 1., 0.))), v = cross(u, k); vec2 q = vec2(dot(d, u), dot(d, v)) / max(dot(d, k), .001); if (dot(d, k) < 0.) continue;
    q = mat2(.94, .34, -.34, .94) * q; float r = length(q * vec2(.55, 1.5)); float an = atan(q.y, q.x); float sw = fbm2(vec2(an * 2. + r * 9. - uTime * .35, r * 7. - uTime * .25)); float ring = exp(-pow((r - .3 - sw * .1) * 9., 2.)); float core = smoothstep(.34, .02, r + sw * .12);
    vec3 pc = i == 0 ? vec3(.25, .75, 1.) : vec3(.85, .3, 1.); c = mix(c, pc * .22 + vec3(.02, .0, .06), core * .85); c += pc * ring * (.8 + 1.6 * sw) + pc * exp(-r * 4.2) * .5 + vec3(1.) * core * pow(sw, 5.) * 2.; }
  return c;
}`;

const WINDOWS = /* glsl */`
  vec3 q = vLocal; vec3 n = abs(vN); vec2 uv = n.x > .5 ? q.zy : q.xy; vec2 g = uv / vec2(.62, .78); vec2 fw = fwidth(g); float far = smoothstep(.22, .75, max(fw.x, fw.y)); vec2 id = floor(g); vec2 f = fract(g); float rnd = hash21(id + vSeed * 91.); float lit = step(.52, rnd) * step(n.y, .5);
  vec2 e0 = max(fw, vec2(.02)); float w = smoothstep(.16 - e0.x * .5, .16 + e0.x * .5, f.x) * smoothstep(.84 + e0.x * .5, .84 - e0.x * .5, f.x) * smoothstep(.24 - e0.y * .5, .24 + e0.y * .5, f.y) * smoothstep(.86 + e0.y * .5, .86 - e0.y * .5, f.y); vec3 wc = mix(vec3(1., .72, .36), vec3(.42, .78, 1.), step(.6, hash21(id * 1.7 + vSeed * 13.))); wc = mix(wc, vec3(1., .3, .75), step(.965, hash21(id + 3.)));
  float fl = step(.02, hash21(id + floor(uTime * .35 + rnd * 7.))); float band = step(.94, hash11(id.y + vSeed * 57.)); c = vec3(.016, .02, .045) * (1. + n.x * .6); c += mix(wc * lit * w * fl * (.35 + .9 * hash21(id + 7.)), vec3(.2, .19, .2) * step(n.y, .5) * (.5 + fract(vSeed * 5.1)), far) + vec3(.12, .7, 1.) * band * w * .7 * (1. - far);
  c += mix(vec3(.1, .6, 1.), vec3(1., .2, .6), step(.5, fract(vSeed * 7.3))) * smoothstep(.25, .0, abs(vTop - .15)) * step(n.y, .5) * 1.3 * step(.45, fract(vSeed * 3.7)); if (vN.y > .5) c = vec3(.02, .025, .05);`;

export default {
  id: 'sieuanhhung', name: 'Siêu anh hùng', surface: 'thep', gloss: 0.7,
  frame: { palette: PAL, build: (b) => {
    b.add(frameGeometry(4, 0.62, 0.36, 0.09), 2); b.add(frameGeometry(4.55, 0.025, 0.05, 0.004), 3, { p: [0, 0.004, 0] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.within({ p: [x * 4.34, -0.02, z * 4.34], r: [0, PI / 4, 0] }, () => { b.cyl(0.24, 0.3, 0.12, 1, {}, 6).cyl(0.11, 0.11, 0.14, 3, {}, 12); });
  } },
  labels: { color: '#8fe3ff', opacity: 1, off: 0.27, font: "700 62px 'Saira Condensed', sans-serif", glow: 1.3 },
  marks: { last: '#ffb13b', legal: '#38f2c0', select: '#8feaff', check: '#ff2a4a', hint: '#7d8bff' },
  light: { sun: ['#cfdcff', 2.5], pos: [-5, 9, 4], hemi: ['#6f86ff', '#4a1850', 0.7], env: 0.95, spread: 10 },
  fog: null,
  post: { bloom: 0.8, threshold: 0.95, exposure: 1.08, tone: 1, sat: 1.12, contrast: 1.06, vignette: 0.5, grain: 0.02, low: [0.0, 0.004, 0.02], high: [0.0, 0.006, 0.014], vig: '#02030c' },
  env: [['#dfe8ff', 9, [-5, 9, 4], [6, 0.1, 6]], ['#3fd0ff', 8, [9, 2.5, -2], [0.1, 4, 8]], ['#ff4fb0', 6, [-9, 2, -3], [0.1, 3.4, 8]], ['#ffc36b', 3, [2, 2, 10], [7, 2, 0.1]]],
  build({ q }) {
    const group = new THREE.Group();
    const sky = skyMesh(SKY);
    group.add(sky);
    const b = new Builder();
    // Sân đáp bát giác.
    b.cyl(8.6, 8.6, 0.3, 0, { p: [0, -0.52, 0], r: [0, PI / 8, 0] }, 8).cyl(9.3, 8.7, 0.35, 2, { p: [0, -0.84, 0], r: [0, PI / 8, 0] }, 8).cyl(8.4, 6.4, 1.2, 6, { p: [0, -1.6, 0], r: [0, PI / 8, 0] }, 8);
    b.ring(7.55, 0.05, 3, { p: [0, -0.37, 0], r: [PI / 2, 0, 0], s: [1, 1, 0.5] }, 96).ring(6.75, 0.022, 5, { p: [0, -0.37, 0], r: [PI / 2, 0, 0], s: [1, 1, 0.5] }, 96);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; b.within({ r: [0, a, 0] }, () => { if (i % 3 === 0) b.box(0.5, 0.02, 0.16, 7, { p: [0, -0.362, 7.15] }); b.cyl(0.07, 0.09, 0.07, 5, { p: [0, -0.34, 7.95] }, 10); }); }
    for (let i = 0; i < 8; i++) b.within({ r: [0, (i * PI) / 4 + PI / 8, 0] }, () => {
      b.box(0.5, 0.7, 0.9, 1, { p: [0, -0.62, 9.0] }, 0.08).box(0.12, 0.3, 0.95, 3, { p: [0, -0.55, 9.03] });
      if (i % 2 === 0) b.box(0.24, 2.4, 0.24, 2, { p: [0, 0.4, 9.1], r: [-0.28, 0, 0] }, 0.05).box(0.1, 1.9, 0.06, i % 4 ? 4 : 3, { p: [0, 0.5, 8.92], r: [-0.28, 0, 0] });
    });
    // Thân tháp bên dưới và vài khối kỹ thuật.
    for (let k = 0; k < 7; k++) b.cyl(6.3 - (k % 2) * 0.3, 6.3 - (k % 2) * 0.3, 6.5, k % 2 ? 2 : 6, { p: [0, -5.4 - k * 6.5, 0], r: [0, PI / 8, 0] }, 8).cyl(6.5, 6.5, 0.2, k % 2 ? 3 : 4, { p: [0, -2.3 - k * 6.5, 0], r: [0, PI / 8, 0] }, 8);
    const rnd = seeded(11);
    group.add(b.mesh(PAL, { high: q > 1, rimPower: 0.25, rim: '#5fb8ff' }));

    // Thành phố: nhà cao tầng vẽ một lần bằng instancing.
    const N = q > 0 ? 520 : 260;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.ShaderMaterial({
      uniforms: globalUniforms,
      vertexShader: 'attribute float aSeed; varying vec3 vLocal, vN, vW; varying float vSeed, vTop; void main(){ vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vLocal = position * s; vTop = (.5 - position.y) * s.y; vN = normal; vSeed = aSeed; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vLocal, vN, vW; varying float vSeed, vTop; uniform float uTime;\n${NOISE}\nvoid main(){ vec3 c; ${WINDOWS} float d = length(vW - cameraPosition); float fg = 1. - exp(-pow(d * .0098, 1.7)); float low = smoothstep(-14., -58., vW.y); vec3 fog = mix(vec3(.06, .04, .14), vec3(.24, .08, .22), low); c = mix(c, fog, clamp(fg + low * .35, 0., 1.)); gl_FragColor = vec4(c, 1.); }`,
    });
    const city = new THREE.InstancedMesh(geo, mat, N);
    const seeds = new Float32Array(N);
    const m = new THREE.Matrix4();
    let i = 0;
    const lights = [];
    while (i < N) {
      const gx = Math.round((rnd() - 0.5) * 34) * 6.4; const gz = Math.round((rnd() - 0.5) * 34) * 6.4; const r = Math.hypot(gx, gz);
      if (r < 15 || r > 112) continue;
      const w = 3 + rnd() * 1.7; const d = 3 + rnd() * 1.7;
      const h = 22 + rnd() * 24 + (r > 34 ? rnd() ** 3 * 46 : 0);
      m.makeScale(w, h, d); m.setPosition(gx + (rnd() - 0.5) * 0.8, -60 + h / 2, gz + (rnd() - 0.5) * 0.8);
      city.setMatrixAt(i, m); seeds[i] = rnd();
      if (h > 50) lights.push({ p: [gx, -60 + h + 0.5, gz], r: 1.8, color: rnd() < 0.5 ? '#ff3040' : '#46c8ff', k: 0.9 });
      i++;
    }
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    city.frustumCulled = false;
    group.add(city);
    // Đường phố và dòng xe phía dưới.
    const street = new THREE.Mesh(new THREE.PlaneGeometry(300, 300).rotateX(-PI / 2), new THREE.ShaderMaterial({
      uniforms: globalUniforms, vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vW; uniform float uTime;\n${NOISE}\nfloat lane(float along, float across, float s){ float id = floor(across / 6.4 + .5); float a = abs(across - id * 6.4); float seg = along * .42 + uTime * s * (.6 + hash11(id) * .8); float car = smoothstep(.72, 1., hash11(floor(seg) + id * 31.)) * smoothstep(.5, .1, abs(fract(seg) - .5)); return car * smoothstep(.5, .1, abs(a - .45)); }
        void main(){ vec2 p = vW.xz + 3.2; vec3 c = vec3(.05, .025, .07); c += vec3(1., .75, .42) * (lane(p.x, p.y, 1.) + lane(p.y, p.x, 1.2)) * 2.4 + vec3(1., .16, .2) * (lane(p.x + 40., p.y, -1.1) + lane(p.y + 70., p.x, -.9)) * 2.; float d = length(vW - cameraPosition); c = mix(c, vec3(.27, .09, .24), 1. - exp(-pow(d * .0085, 2.))); gl_FragColor = vec4(c, 1.); }`,
    }));
    street.position.y = -60;
    group.add(street);

    // Đèn pha quét trời.
    const beams = [];
    for (const [x, z, c] of [[-26, -34, '#6fd4ff'], [30, -28, '#c79bff'], [28, 34, '#6fd4ff'], [-32, 27, '#ff8fcf']]) {
      const g = new THREE.CylinderGeometry(4.2, 0.35, 60, 24, 1, true).translate(0, 30, 0);
      const bm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(c) } }, vertexShader: 'varying float vH; varying vec3 vN, vV; void main(){ vH = position.y / 60.; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying float vH; varying vec3 vN, vV; uniform vec3 uC; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(uC * f * pow(1. - vH, 1.7) * .32, 1.); }' }));
      bm.position.set(x, -20, z); beams.push(bm); group.add(bm);
    }
    // Xe bay để lại vệt sáng.
    const ships = [];
    const sg = new THREE.PlaneGeometry(1, 1);
    for (let k = 0; k < (q > 0 ? 16 : 8); k++) {
      const s = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(['#5fdcff', '#ff5ab0', '#ffc35a'][k % 3]) } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 v; uniform vec3 uC; void main(){ float w = smoothstep(.5, 0., abs(v.y - .5)); float a = pow(v.x, 3.) * w; gl_FragColor = vec4(uC * a * 2.2 + vec3(1.) * smoothstep(.96, 1., v.x) * w * 3., 1.); }' }));
      const L = 3 + rnd() * 4; s.scale.set(L, 0.13, 1); ships.push([s, 22 + rnd() * 40, -16 + rnd() * 18, rnd() * 7, (0.05 + rnd() * 0.07) * (k % 2 ? 1 : -1)]); group.add(s);
    }
    group.add(halos(lights));
    group.add(motes({ count: 70, box: [18, 9, 18], center: [0, 3, 0], size: [0.018, 0.045], colors: ['#6fe0ff', '#ff9ad6', '#ffffff'], shape: 'ember', vel: [0.12, 0.3, 0.05], sway: 0.5, glow: 1.4 }));
    group.add(motes({ count: 26, box: [70, 5, 70], center: [0, -13, 0], size: [5, 11], colors: ['#4a2a6a', '#2a3f7a'], vel: [0.6, 0, 0.3], sway: 1, glow: 0.32 }));
    return { group, sky, update: (t) => {
      beams.forEach((bm, k) => { bm.rotation.set(sin(t * 0.23 + k * 1.9) * 0.45, 0, cos(t * 0.19 + k * 2.3) * 0.45); });
      for (const [s, R, y, a0, v] of ships) { const a = a0 + t * v; s.position.set(cos(a) * R, y + sin(a * 3) * 1.2, sin(a) * R); s.rotation.set(0, -a + (v > 0 ? -PI / 2 : PI / 2), 0); }
    } };
  },
};
