// Các chất liệu hiệu ứng: vòng xung kích, cột sáng, tia, vệt chém, vết nứt, cổng, hố đen, vỏ năng lượng.
import * as THREE from '../../vendor/three.js';
import { NOISE } from '../scene/glsl.js';
import { globalUniforms } from '../scene/piece-material.js';

const V = 'varying vec2 v; varying vec3 vN, vV, vP; void main(){ v = uv * 2. - 1.; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
const H = `varying vec2 v; varying vec3 vN, vV, vP; uniform float uTime, uK, uSeed, uPower, uAdd; uniform vec3 uA, uB; uniform vec4 uP;\n${NOISE}\nvoid out4(vec3 c, float a){ if (a < .003) discard; gl_FragColor = vec4(c * a * uPower, a * (1. - uAdd)); }\n`;
const protos = {};
function def(name, frag, { vert = V, side = THREE.DoubleSide, depthTest = true, add = 1 } = {}) {
  protos[name] = () => new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: H + frag, transparent: true, depthWrite: false, depthTest, side,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uTime: globalUniforms.uTime, uK: { value: 0 }, uSeed: { value: Math.random() * 10 }, uPower: { value: 1 }, uAdd: { value: add }, uA: { value: new THREE.Color('#ffffff') }, uB: { value: new THREE.Color('#ffffff') }, uP: { value: new THREE.Vector4() } },
  });
}
export const MATERIALS = protos;

// uP.x: 0 mịn, 1 khói bụi, 2 truyện tranh, 3 điểm ảnh
def('ring', `void main(){
  vec2 q = v; if (uP.x > 2.5) q = floor(q * 26. + .5) / 26.; float r = uP.x > 2.5 ? max(abs(q.x), abs(q.y)) : length(q); float an = atan(q.y, q.x); float R = uK * .93; float w = mix(.3, .06, uK);
  float a, h; if (uP.x > 1.5 && uP.x < 2.5) { a = step(abs(r - R + w * .3), w * .5); h = step(abs(r - R + w * .3), w * .28); vec3 c = mix(uB, uA, h); out4(c, a * step(uK, .98)); return; }
  float n = fbm2(vec2(an * 4. + uSeed * 7., r * 5. - uTime * 1.5)); float d = r - R + (uP.x > .5 && uP.x < 1.5 ? (n - .5) * .22 : 0.); a = smoothstep(w, 0., abs(d + w * .5)) ; a *= a; float inside = smoothstep(R, 0., r) * .0 + smoothstep(w * 2.5, 0., max(R - r, 0.)) * step(r, R) * .35;
  a = (a + inside) * (1. - uK) * (.55 + .8 * n); out4(mix(uA, uB, smoothstep(0., .5, a)), a * smoothstep(1., .92, r)); }`);
def('glow', 'void main(){ float r = length(v); float a = (uP.x > .5 ? smoothstep(1., .2, r) : pow(max(0., 1. - r), 2.4)) * uK; out4(mix(uA, uB, a), a); }');
// Loá sáng chữ thập: uP = (xoay, tia dọc, tia chéo)
def('flare', `float ray(vec2 q, float l, float w){ q = abs(q); return pow(max(0., 1. - q.x / l), 2.2) * exp(-q.y * w * (1. + q.x * 1.5)); }
void main(){ float c = cos(uP.x), s = sin(uP.x); vec2 q = mat2(c, s, -s, c) * v; float r = length(v); vec2 d = mat2(.707, .707, -.707, .707) * q; float k = max(uK, 0.); float core = exp(-r * r * mix(160., 44., k)); float hz = ray(q, .98, 70.); float vt = ray(q.yx, .98 * uP.y, 70.) * step(.01, uP.y); float dg = (ray(d, .5, 90.) + ray(d.yx, .5, 90.)) * uP.z; float ha = pow(max(0., 1. - r), 4.) * .28; float a = clamp(core * 1.4 + hz + vt + dg + ha, 0., 1.) * k; out4(mix(uA, uB, clamp(core * 1.5 + (hz + vt) * .7, 0., 1.)), a); }`);
def('pillar', `void main(){ float y = v.y * .5 + .5; float d = abs(dot(normalize(vN), normalize(vV))); float soft = smoothstep(0., .4, d); float an = v.x * 3.14159; float n = fbm2(vec2(sin(an) * 2.5 + uSeed, y * uP.y * .6 - uTime * uP.x)); float st = pow(vnoise2(vec2(an * 5. + uSeed * 9., y * .7 - uTime * uP.x * .6)), 2.2); float rim = pow(1. - d, 1.4);
  float a = soft * (.07 + .5 * rim + .75 * st + .3 * n * rim) * smoothstep(1., .3, y) * smoothstep(0., .02, y); out4(mix(uA, uB, clamp(st * 1.2 + rim * .4, 0., 1.)), clamp(a, 0., 1.) * uK * .62); }`);
// Dải thẳng luôn quay mặt về máy quay: uP.x = kiểu (0 năng lượng, 1 mực, 2 phẳng), thon hai đầu theo uP.y
const BEAM_V = `varying vec2 v; varying vec3 vN, vV, vP; uniform vec3 uFrom, uTo; uniform float uWidth, uTime, uSeed; void main(){ v = position.xy; vP = position; vec4 a = viewMatrix * vec4(uFrom, 1.), b = viewMatrix * vec4(uTo, 1.); vec4 p = mix(a, b, v.y * .5 + .5); vec3 d = normalize(b.xyz - a.xyz); vec3 s = normalize(cross(d, normalize(p.xyz))); p.xyz += s * v.x * uWidth; vN = s; vV = -p.xyz; gl_Position = projectionMatrix * p; }`;
def('beam', `void main(){ float y = v.y * .5 + .5; float tp = mix(1., pow(sin(3.14159 * y), .7), uP.y); float x = abs(v.x) / max(tp, .001); if (x > 1.) discard; float n = fbm2(vec2(y * uP.z * 3. - uTime * 9., v.x * 2. + uSeed));
  if (uP.x > 1.5) { out4(mix(uB, uA, step(x, .55)), 1.); return; }
  if (uP.x > .5) { float s = vnoise2(vec2(v.x * 9. + uSeed, y * 2.)); out4(uA, smoothstep(.95, .75, x + (s - .5) * .7) * step(.24, s) * uK); return; }
  float core = smoothstep(.34, .1, x); float halo = pow(1. - x, 2.6); float a = clamp(core + halo * (.5 + .7 * n), 0., 1.); out4(uA * halo * (.7 + n) + uB * core * 1.6, a * uK); }`, { vert: BEAM_V });
// Vệt chém cong: uP = (góc quét, độ dài đuôi, độ dày, kiểu 0 sáng | 1 mực | 2 truyện tranh | 3 điểm ảnh)
def('slash', `void main(){ vec2 q = v; if (uP.w > 2.5) q = (floor(q * 30.) + .5) / 30.; float r = length(q); float th = atan(q.y, q.x); float s = (th + uP.x * .5) / uP.x; if (s < 0. || s > 1.) discard; float h = uK * (1. + uP.y); float prof = pow(max(sin(3.14159 * s), 0.), .75); float w = uP.z * prof; float inner = .95 - w;
  float hd = smoothstep(h, h - .03, s); float tl = clamp((s - h + uP.y) / uP.y, 0., 1.); float x = clamp((r - inner) / max(w, .001), 0., 1.); if (r > .95 || r < inner) discard; float n = fbm2(vec2(r * 16. + uSeed * 9., s * 1.6 + uSeed)); float fine = vnoise2(vec2(r * 60. + uSeed, s * 2.));
  if (uP.w > .5 && uP.w < 1.5) { float dry = step(.3 + (1. - tl) * .55, n * .6 + fine * .5 + x * .25); out4(uA, hd * dry * smoothstep(0., .12, x)); return; }
  if (uP.w > 1.5 && uP.w < 2.5) { if (tl < .25 + (1. - x) * .5) discard; out4(mix(uB, uA, step(.34, x) * step(x, .9)), hd); return; }
  if (uP.w > 2.5) { out4(mix(uA, uB, step(.55, x)), hd * step(.35, tl)); return; }
  float a = hd * tl * tl * pow(x, 1.3) * (.45 + .85 * n); float rim = smoothstep(.8, 1., x) * tl; out4(uA * a * 1.4 + uB * rim * 2.2, clamp(a + rim, 0., 1.) * hd); }`);
// Dấu trên mặt bàn: uP.x = 0 nứt, 1 cháy xém, 2 vết mực, 3 trận đồ phép, 4 hồng tâm ngắm bắn, 5 ô vuông điểm ảnh
def('decal', `
vec3 voro(vec2 p){ vec2 n = floor(p), f = fract(p); float a = 9., b = 9.; float id = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j); vec2 o = vec2(hash21(n + g + uSeed), hash21(n + g + 31.7 + uSeed)); float d = length(g + o - f); if (d < a) { b = a; a = d; id = hash21(n + g); } else if (d < b) b = d; } return vec3(a, b, id); }
float seg(float x, float w){ float f = fwidth(x) * 1.2; return smoothstep(w + f, w, abs(x)); }
void main(){ float r = length(v); float an = atan(v.y, v.x); int m = int(uP.x + .5);
  if (m == 0) { float grow = smoothstep(uP.y * 1.15, uP.y * 1.15 - .25, r + (fbm2(vec2(an * 2., uSeed)) - .5) * .5); vec3 q = voro(v * mix(2.6, 4.4, uP.z) + fbm2(v * 3. + uSeed) * .5); float e = q.y - q.x; float c = smoothstep(.075, .015, e) * grow; float hot = smoothstep(.2, .0, e) * grow; vec3 col = mix(vec3(.02), uA * 3., uP.w); float a = c * .85 * uK; gl_FragColor = vec4(col * a + uA * hot * uP.w * uK * .6, a * (1. - uP.w * .6)); if (gl_FragColor.a + gl_FragColor.r + gl_FragColor.g + gl_FragColor.b < .004) discard; return; }
  if (m == 1) { float n = fbm2(v * 3. + uSeed); float a = smoothstep(.95, .2, r + (n - .5) * .7); gl_FragColor = vec4(uB * smoothstep(.5, .9, n) * a * uP.w * 2. * uK, a * .75 * uK); return; }
  if (m == 2) { float n = vnoise2(vec2(an * 2.5 + uSeed, uSeed * 3.)) * .45 + vnoise2(vec2(an * 8. + uSeed * 4., 1.)) * .25; float a = smoothstep(.04, -.02, r - (.32 + n * .7) * uP.y); vec2 q = v * 7. + uSeed; float dots = smoothstep(.3, .22, length(fract(q) - .5) + hash21(floor(q)) * .35) * step(.35, r) * step(r, .95 * uP.y); out4(uA, max(a, dots) * uK); return; }
  if (m == 3) { float t = uTime * .8; vec2 q = mat2(cos(t), sin(t), -sin(t), cos(t)) * v; vec2 q2 = mat2(cos(-t * 1.6), sin(-t * 1.6), -sin(-t * 1.6), cos(-t * 1.6)) * v; float g = seg(r - .94, .012) + seg(r - .8, .008) + seg(r - .5, .01) + seg(r - .2, .008); float a2 = atan(q.y, q.x); for (int k = 0; k < 2; k++) { float o = float(k) * 1.0472; float b = mod(a2 + o, 2.0944) - 1.0472; g += seg(r * cos(b) - .4, .009) * step(r, .81); }
    float a3 = atan(q2.y, q2.x); float cell = floor(a3 * 24. / 6.28318); vec2 f = vec2(fract(a3 * 24. / 6.28318), (r - .815) / .11); if (f.y > 0. && f.y < 1.) { vec2 h = floor(vec2(f.x * 4., f.y * 4.)); g += step(.45, hash21(h + cell * 7.)) * step(.12, f.x) * step(f.x, .88) * .8; } g += (1. - smoothstep(.0, .95, r)) * .22; float show = smoothstep(uP.y + .05, uP.y - .05, r) ; out4(mix(uA, uB, clamp(g - .4, 0., 1.)), clamp(g, 0., 1.) * uK * show); return; }
  if (m == 4) { float t = uTime * 2.; float g = seg(r - .9 * uP.y, .014) + seg(r - .62 * uP.y, .01) * step(.25, fract(an * 4. / 6.28318 + t * .2)) + seg(r - .3 * uP.y, .012); float ax = min(abs(v.x), abs(v.y)); g += smoothstep(.014, .006, ax) * step(.38 * uP.y, r) * step(r, uP.y); float br = fract(an * 3. / 6.28318 - t * .12); g += step(abs(r - .76 * uP.y), .03) * step(.2, br) * step(br, .42); g += (1. - smoothstep(0., .9, r)) * .12; out4(mix(uA, uB, step(.9, g)), clamp(g, 0., 1.) * uK * (.75 + .25 * sin(uTime * 30.))); return; }
  vec2 q = floor(v * 9.); float rr = max(abs(q.x + .5), abs(q.y + .5)) / 9.; float a = step(rr, uP.y) * step(.25 + rr * .6, hash21(q + uSeed) + .25); out4(mix(uA, uB, hash21(q + 9. + uSeed)), a * uK); }`, { add: 0 });
def('portal', `void main(){ float r = length(v); float an = atan(v.y, v.x); float R = uK * .9; float sw = fbm2(vec2(an * 1.6 + r * 8. - uTime * 2.4, r * 6. - uTime * 1.2)); float sw2 = fbm2(vec2(-an * 2. + r * 5. + uTime * 3., r * 3.)); float inside = smoothstep(R, R - .05, r); float rim = exp(-pow((r - R + .02 - sw * .06) * 17., 2.)); float out1 = exp(-max(r - R, 0.) * 13.) * step(R, r) * step(.01, uK);
  vec3 c = mix(vec3(.005, .0, .02), uA * .45, smoothstep(.35, .8, sw) * (r / max(R, .01))) + uA * pow(sw2, 4.) * 2.; c += vec3(1.) * step(.985, hash21(floor((v * 28.) + vec2(sw * 3., -uTime * 4.)))) * inside; vec3 col = c * inside + (uA * 1.6 + uB * sw * 2.) * rim * 2. + uA * out1 * .8; float a = clamp(inside + rim + out1 * .5, 0., 1.) * smoothstep(1., .93, r); if (a < .004) discard; gl_FragColor = vec4(col * uPower * smoothstep(1., .93, r), a); }`, { add: 0 });
def('hole', `void main(){ float r = length(v); float R = .3 * uK; vec2 q = v; q.y = q.y * 3.4 + q.x * .5; float d = length(q); float an = atan(q.y, q.x); float sw = fbm2(vec2(an * 2. + 9. / (d + .2) - uTime * 5., d * 4. - uTime * 2.)); float disk = smoothstep(.95, .35, d) * smoothstep(R * .9, R * 1.5, d) * uK; float ph = exp(-pow((r - R * 1.12) * 34., 2.)); float halo = exp(-max(r - R, 0.) * 7.) * smoothstep(1., .5, r); float core = smoothstep(R, R - .025, r); float front = step(q.y, 0.);
  float dk = disk * (.3 + 1.6 * sw); vec3 c = uA * halo * .55 * uK + (uB * 1.6) * ph + mix(uA, uB, sw) * dk * 2.2 * (1. - core * (1. - front)); float a = clamp(core + halo * .25 * uK + dk * .5 + ph, 0., 1.); c = mix(c, mix(uA, uB, sw) * dk * 2.2 * front, core); if (a < .004) discard; gl_FragColor = vec4(c * uPower, a * .98); }`, { add: 0 });
// Vỏ cầu năng lượng / quả cầu nổ: uP.x = kiểu (0 năng lượng, 1 lửa, 2 truyện tranh), uP.y = ngưỡng tan
def('shell', `void main(){ vec3 n = normalize(vP); float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 2.); float a = fbm(n * 2.6 + uSeed + vec3(0., -uTime * .8, 0.)); if (uP.x > 1.5) { if (a < uP.y) discard; out4(mix(uA, uB, step(.5, f + a * .4)), 1.); return; }
  float cut = smoothstep(uP.y - .02, uP.y + .12, a); float ed = smoothstep(uP.y + .16, uP.y, a) * cut; if (uP.x > .5) { vec3 c = mix(vec3(1.7, .35, .04), vec3(2.6, 1.7, .6), smoothstep(.35, .7, a)); c = mix(c, vec3(.1, .02, .01), uP.y * smoothstep(.5, .2, a) * .8); out4(c * uA + ed * uB * 2., cut); return; }
  out4(uA * (f * 1.8 + .18) + uB * ed * 1.8, clamp((f + .12 + ed) * cut, 0., 1.) * uK); }`);
// Dư ảnh: vỏ sáng theo viền của quân.
def('ghost', 'void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.5); if (uP.x > .5) { out4(uA, uK * .75); return; } out4(mix(uA, uB, f * f), uK * (.16 + .95 * f)); }', { side: THREE.FrontSide, add: .55 });
def('trail', 'void main(){ float a = pow(v.x * .5 + .5, 1.6); float e = 1. - abs(v.y); float n = fbm2(vec2(v.x * 3. + uSeed, v.y * 7. + uSeed)); if (uP.x > .5) { out4(uA, step(.35, a * e + n * .4)); return; } out4(mix(uA, uB, a * smoothstep(.4, 1., v.y * .5 + .5)), a * (.35 + .65 * smoothstep(.0, 1., v.y * .5 + .5)) * (.5 + .7 * n) * uK); }');
const BOLT_V = 'attribute vec4 aD; varying vec2 v; varying vec3 vN, vV, vP; void main(){ v = vec2(aD.w > 0. ? 1. : -1., 0.); vP = position; vec4 p = viewMatrix * vec4(position, 1.); vec3 d = mat3(viewMatrix) * aD.xyz; vec3 s = cross(normalize(d + 1e-5), normalize(p.xyz)); p.xyz += normalize(s + 1e-5) * aD.w; vN = s; vV = -p.xyz; gl_Position = projectionMatrix * p; }';
def('bolt', 'void main(){ float x = abs(v.x); float core = smoothstep(.35, .12, x); float a = clamp(core + pow(1. - x, 3.) * .7, 0., 1.); if (uP.x > .5) { a = step(x, .8); core = step(x, .45); } out4(uA * a * 1.4 + uB * core * 3., a * uK); }', { vert: BOLT_V });
// Ngôi sao / mảng nổ phẳng kiểu truyện tranh, quay mặt về máy quay. uP = (số cánh, độ sâu, lớp trong, xoay)
const FACE_V = 'varying vec2 v; varying vec3 vN, vV, vP; uniform vec4 uP; void main(){ v = uv * 2. - 1.; vP = position; vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.); vec4 mv = modelViewMatrix * vec4(0., 0., 0., 1.); float c = cos(uP.w), n = sin(uP.w); mv.xy += mat2(c, n, -n, c) * (position.xy * s.xy); vN = vec3(0., 0., 1.); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
def('burst', `void main(){ float an = atan(v.y, v.x); float r = length(v); float k = floor(an / 6.28318 * uP.x); float f = abs(fract(an / 6.28318 * uP.x) - .5) * 2.; float R = mix(1. - uP.y, 1., f) * (.78 + .22 * hash11(k + uSeed * 13.)); float d = r - R * .95; float aa = fwidth(r); if (d > 0.) discard; vec3 c = mix(vec3(.03, .02, .06), uB, smoothstep(-.05, -.05 - aa, d)); c = mix(c, uA, smoothstep(0., -aa, r - R * uP.z)); vec2 g = fract(gl_FragCoord.xy / 6.) - .5; c = mix(c, c * .82, step(length(g), .3) * step(uP.z * R, r)); out4(c, 1.); }`, { vert: FACE_V, add: 0 });
def('hole2d', 'void main(){ out4(uA, uK); }', { vert: FACE_V, add: 0 });

export const beamUniforms = () => ({ uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uWidth: { value: 0.1 } });
export function makeMaterial(name, { a = '#ffffff', b = '#ffffff', power = 1, add, p, k = 0 } = {}) {
  const m = protos[name]();
  const u = m.uniforms;
  if (name === 'beam') Object.assign(u, beamUniforms());
  u.uA.value.set(a); u.uB.value.set(b); u.uPower.value = power; u.uK.value = k;
  if (add !== undefined) u.uAdd.value = add;
  if (p) u.uP.value.set(...p);
  return m;
}
