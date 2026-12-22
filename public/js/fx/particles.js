// Bể hạt: hàng nghìn hạt vẽ bằng một lệnh, chuyển động tính hoàn toàn trên GPU từ thời điểm sinh ra.
import * as THREE from '../../vendor/three.js';
import { NOISE } from '../scene/glsl.js';

export const SHAPE = { glow: 0, spark: 1, smoke: 2, petal: 3, ink: 4, square: 5, star: 6, ring: 7, puff: 8, shard: 9, leaf: 10, rune: 11, fire: 12, coin: 13, cross: 14, drop: 15 };
const TUMBLE = new Set([3, 9, 10, 13]);
const STRIDE = 24;
const rnd = Math.random;
const range = (v) => (Array.isArray(v) ? v[0] + (v[1] - v[0]) * rnd() : v);

const VERT = /* glsl */`
attribute vec4 aP, aV, aC, aS, aT, aE; varying vec2 v; varying vec4 vC; varying vec4 vK; varying float vAdd, vY; uniform float uNow, uFloor;
void main(){
  float age = uNow - aP.w; float k = age / aV.w;
  if (age < 0. || k >= 1. || aV.w <= 0.) { gl_Position = vec4(0., 0., -2., 1.); return; }
  float seed = aT.w; vec3 p, vel;
  if (aE.z > .5) { // tụ về một điểm theo đường xoắn
    float e = k * k * (1.6 - .6 * k); vec3 a = aP.xyz - aV.xyz; float an = e * aE.y; float c = cos(an), s = sin(an); a.xz = mat2(c, s, -s, c) * a.xz; p = aV.xyz + a * (1. - e); vel = -a * (1. + k * 3.);
  } else {
    float d = aS.w; float f = d > .001 ? (1. - exp(-d * age)) / d : age; float g = aS.z; p = aP.xyz + aV.xyz * f; vel = aV.xyz * exp(-d * age);
    if (d > .001 && g > 0.) { float vt = g / d; p.y -= vt * (age - f); vel.y -= vt * (1. - exp(-d * age)); } else { p.y -= .5 * g * age * age; vel.y -= g * age; }
    if (aE.y != 0.) p += vec3(sin(age * 3. + seed * 40.), cos(age * 2.3 + seed * 30.) * .5, cos(age * 2.7 + seed * 50.)) * aE.y * min(age, 1.5);
    if (g > 0. && p.y < uFloor + .015) { p.y = uFloor + .015 + seed * .01; vel = vec3(0.); }
  }
  float gk = 1. - pow(1. - k, 2.5); float size = mix(aS.x, aS.y, gk) * smoothstep(0., .06, k) ;
  vec4 mv = viewMatrix * vec4(p, 1.); vec2 q = position.xy; vec2 o; v = q;
  if (aT.z > 0.) { vec2 vv = (viewMatrix * vec4(vel, 0.)).xy; float l = length(vv); vec2 dir = l > .001 ? vv / l : vec2(0., 1.); float len = size * (1. + aT.z * min(l, 14.)); o = dir * q.y * len + vec2(dir.y, -dir.x) * q.x * size; }
  else { float r = seed * 6.283 + aT.y * age; float c = cos(r), s = sin(r); o = mat2(c, s, -s, c) * (q * size); if (aE.w > .5) { float t2 = age * (2. + abs(aT.y)) + seed * 9.; vec2 ax = vec2(cos(seed * 20.), sin(seed * 20.)); o -= ax * dot(o, ax) * (1. - abs(cos(t2))); } }
  mv.xy += o; gl_Position = projectionMatrix * mv; vY = (dot(vec3(viewMatrix[1]), mv.xyz - viewMatrix[3].xyz) - uFloor) / max(size * .55, .02); vC = aC; vK = vec4(k, aT.x, seed, age); vAdd = aE.x;
}`;
const FRAG = /* glsl */`
varying vec2 v; varying vec4 vC; varying vec4 vK; varying float vAdd, vY;
${NOISE}
void main(){
  float k = vK.x; int sh = int(vK.y + .5); float seed = vK.z; vec3 c = vC.rgb; float a = 1.; float fade = smoothstep(1., .55, k); float r = length(v);
  if (sh == 0) { a = pow(max(0., 1. - r), 2.2) * fade; c *= 1. + 1.5 * smoothstep(.5, 0., r); }
  else if (sh == 1) { float w = max(0., 1. - abs(v.x)); a = w * w * smoothstep(1., .1, abs(v.y)) * fade; c *= 1. + 2. * smoothstep(.55, 1., w); }
  else if (sh == 2) { vec2 q = v * 1.35 + seed * 19.; float n = fbm2(q * 1.6 + vec2(0., -vK.w * .35)); float d = r + (n - .5) * .9; a = smoothstep(.95, .25, d) * fade * (1. - k * .35); c *= .55 + .75 * n + .25 * (v.y * .5 + .5); }
  else if (sh == 3) { vec2 q = v * vec2(1.25, 1.); q.x /= .55 + .45 * smoothstep(-1., .6, q.y); float d = length(q); a = smoothstep(1., .88, d) * fade; c *= .72 + .4 * smoothstep(.8, -.6, v.y); c = mix(c, c * .6, smoothstep(.1, 0., abs(v.x)) * .5); }
  else if (sh == 4) { float an = atan(v.y, v.x); float n = vnoise2(vec2(an * 2.2 + seed * 40., seed * 9.)) * .5 + vnoise2(vec2(an * 6. + seed * 70., 3.)) * .3; a = smoothstep(.03, -.03, r - .35 - n * .6) * smoothstep(1., .8, k); }
  else if (sh == 5) { a = smoothstep(1., .85, k); float e = max(abs(v.x), abs(v.y)); c *= .8 + .35 * step(e, .72); }
  else if (sh == 6) { float an = atan(v.x, v.y); float w = 1.2566371; float q = abs(mod(an + w * .5, w) - w * .5); vec2 e = r * vec2(sin(q), cos(q)); float g = e.x * .81 + e.y * .4232; float aa = fwidth(g); a = smoothstep(.42 + aa, .42 - aa, g) * smoothstep(1., .85, k); c = mix(vec3(.03, .02, .06), c, smoothstep(.31 + aa, .31 - aa, g)); }
  else if (sh == 7) { float w = mix(.28, .04, k); a = smoothstep(w, 0., abs(r - .9 + w)) * fade; }
  else if (sh == 8) { float d = r - .56; for (int i = 0; i < 6; i++) { float t = float(i) * 1.0472 + seed * 6.283; d = min(d, length(v - .5 * vec2(cos(t), sin(t))) - (.3 + .14 * fract(seed * 7. + float(i) * .618))); } float aa = fwidth(d); a = smoothstep(aa, -aa, d) * step(k, .92); float shade = step(0., length(v - vec2(-.22, .28)) - .68); vec2 g = fract(gl_FragCoord.xy / 5.) - .5; c = mix(c, c * .74, shade * step(length(g), .36)); c = mix(vec3(.03, .02, .06), c, smoothstep(-.09 + aa, -.09 - aa, d)); }
  else if (sh == 9) { vec2 q = v; q.x += .3 * (seed - .5); float d = max(abs(q.x) * 1.3 + q.y * .75, -q.y * 1.1); a = smoothstep(.72, .68, d) * smoothstep(1., .8, k); c *= .55 + .9 * step(q.x * (seed - .3) * 3. + q.y * .6, .05) ; }
  else if (sh == 10) { vec2 q = v; q.x *= 2.1 / (1.02 - q.y * q.y * .95); a = (1. - smoothstep(.85, 1., abs(q.x))) * step(abs(v.y), .98) * fade; c *= .8 + .3 * step(0., v.x); }
  else if (sh == 11) { vec2 g = floor((v * .5 + .5) * vec2(4., 5.)); vec2 f = fract((v * .5 + .5) * vec2(4., 5.)) - .5; float on = step(.42, hash21(g + floor(seed * 90.))); g.x = min(g.x, 3. - g.x); float s = min(abs(f.x), abs(f.y)); a = on * smoothstep(.3, .1, s) * smoothstep(1., .7, r) * fade * 1.4; }
  else if (sh == 12) { vec2 q = v; float n = fbm2(q * 1.7 + vec2(seed * 30., -vK.w * 2.2 + seed * 9.)); float d = r * 1.05 + (n - .5) * 1.1 + k * .55; a = smoothstep(.85, .2, d); float h = clamp((.95 - d) * 1.3 - k * .5, 0., 1.); c = mix(vec3(.22, .02, .0), mix(vec3(1.5, .32, .03), vec3(2.6, 1.75, .7), smoothstep(.4, .95, h)), smoothstep(.02, .45, h)) * vC.rgb; a *= smoothstep(1., .5, k); }
  else if (sh == 13) { a = smoothstep(1., .94, r) * smoothstep(1., .9, k); c = mix(c * .55, c, smoothstep(.98, .8, r)); c = mix(c, c * 1.5, step(abs(v.x), .18) * step(abs(v.y), .5)); }
  else if (sh == 14) { float d = min(max(abs(v.x) - .9, abs(v.y) - .16), max(abs(v.y) - .9, abs(v.x) - .16)); a = step(d, 0.) * fade; }
  else { float d = length(vec2(v.x * (1.4 + .8 * v.y), v.y)); a = smoothstep(.9, .7, d) * fade; c *= .8 + .6 * smoothstep(.3, .0, length(v - vec2(-.2, -.2))); }
  if (sh == 2 || sh == 12 || sh == 0) a *= smoothstep(0., 1., vY); // không để lộ đường cắt với mặt bàn
  a *= vC.a; if (a < .004) discard;
  gl_FragColor = vec4(c * a, a * (1. - vAdd));
}`;

export class Particles {
  constructor(max = 5000) {
    this.max = max;
    this.next = 0;
    this.now = 0;
    this.until = 0;
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(2, 2);
    g.index = base.index;
    g.setAttribute('position', base.attributes.position);
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(max * STRIDE), STRIDE);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    ['aP', 'aV', 'aC', 'aS', 'aT', 'aE'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uNow: { value: 0 }, uFloor: { value: 0 } } });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    this.mesh.visible = false;
    this.col = new THREE.Color();
    this.colors = new Map();
    this.lo = Infinity; this.hi = -1;
  }
  color(c) { let v = this.colors.get(c); if (!v) { this.col.set(c); this.colors.set(c, v = [this.col.r, this.col.g, this.col.b]); } return v; }
  /*
   * o = { n, at:[x,y,z] | (i)=>[x,y,z], box:[x,y,z] | ball:r, dir:[x,y,z], cone:0..1, speed, up, life, size, end, color:[...], glow, alpha,
   *       add, gravity, drag, shape, spin, stretch, swirl, delay, to:[x,y,z] }
   */
  emit(o) {
    const n = Math.round(o.n ?? 1);
    const a = this.buf.array;
    const shape = SHAPE[o.shape ?? 'glow'];
    const cols = o.color ? (Array.isArray(o.color) ? o.color : [o.color]) : ['#ffffff'];
    for (let i = 0; i < n; i++) {
      const id = this.next;
      this.next = (this.next + 1) % this.max;
      const at = typeof o.at === 'function' ? o.at(i, n) : o.at;
      let [x, y, z] = at;
      if (o.box) { x += (rnd() - 0.5) * o.box[0]; y += (rnd() - 0.5) * o.box[1]; z += (rnd() - 0.5) * o.box[2]; }
      // Hướng ngẫu nhiên đều trên mặt cầu, bẻ dần về dir theo cone (1 = mọi hướng, 0 = thẳng một hướng).
      const u = rnd() * 2 - 1; const th = rnd() * 6.2832; const s = Math.sqrt(1 - u * u);
      let dx = s * Math.cos(th); let dy = u; let dz = s * Math.sin(th);
      if (o.ball) { const r = o.ball * Math.cbrt(rnd()); x += dx * r; y += dy * r; z += dz * r; }
      if (o.flat) dy *= 1 - o.flat;
      if (o.dir) { const c = o.cone ?? 0.3; dx = o.dir[0] + (dx - 0) * c; dy = o.dir[1] + dy * c; dz = o.dir[2] + dz * c; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; }
      const sp = range(o.speed ?? 0);
      const life = range(o.life ?? 0.8);
      const birth = this.now + range(o.delay ?? 0);
      const c = this.color(cols[Math.floor(rnd() * cols.length)]);
      const g = o.glow ?? 1;
      const size = range(o.size ?? 0.05);
      const k = id * STRIDE;
      a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = birth;
      if (o.to) { a[k + 4] = o.to[0]; a[k + 5] = o.to[1]; a[k + 6] = o.to[2]; } else { a[k + 4] = dx * sp; a[k + 5] = dy * sp + range(o.up ?? 0); a[k + 6] = dz * sp; }
      a[k + 7] = life;
      a[k + 8] = c[0] * g; a[k + 9] = c[1] * g; a[k + 10] = c[2] * g; a[k + 11] = o.alpha ?? 1;
      a[k + 12] = size; a[k + 13] = size * (o.end ?? 1); a[k + 14] = o.gravity ?? 0; a[k + 15] = o.drag ?? 0;
      a[k + 16] = shape; a[k + 17] = o.spin ? (rnd() < 0.5 ? -1 : 1) * range(o.spin) : 0; a[k + 18] = o.stretch ?? 0; a[k + 19] = rnd();
      a[k + 20] = o.add === false ? 0 : (o.add ?? (shape < 2 || shape === 7 || shape === 11 || shape === 12 || shape === 14 ? 1 : 0)); a[k + 21] = o.swirl ?? 0; a[k + 22] = o.to ? 1 : 0; a[k + 23] = TUMBLE.has(shape) ? 1 : 0;
      this.until = Math.max(this.until, birth + life);
      this.lo = Math.min(this.lo, id); this.hi = Math.max(this.hi, id);
      this.mesh.geometry.instanceCount = Math.max(this.mesh.geometry.instanceCount, id + 1);
    }
  }
  update(dt) {
    this.now += dt;
    this.mat.uniforms.uNow.value = this.now;
    this.mesh.visible = this.now < this.until;
    if (this.hi >= 0) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(this.lo * STRIDE, (this.hi - this.lo + 1) * STRIDE); this.buf.needsUpdate = true; this.lo = Infinity; this.hi = -1; }
    // Đặt lại đồng hồ khi rảnh để số thực không mất độ chính xác.
    if (!this.mesh.visible && this.now > 300) { this.now = 0; this.until = 0; this.next = 0; this.buf.array.fill(0); this.mesh.geometry.instanceCount = 0; this.buf.clearUpdateRanges(); this.buf.needsUpdate = true; }
  }
  clear() { this.buf.array.fill(0); this.buf.clearUpdateRanges(); this.buf.needsUpdate = true; this.until = this.now; this.mesh.geometry.instanceCount = 0; this.next = 0; this.lo = Infinity; this.hi = -1; }
}
