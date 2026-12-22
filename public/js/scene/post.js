// Hậu kỳ HDR: cảnh -> khử răng cưa MSAA -> bloom nhiều tầng -> chỉnh màu + hiệu ứng điện ảnh.
import * as THREE from '../../vendor/three.js';

const VERT = /* glsl */`varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

const PREFILTER = /* glsl */`
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uThreshold;
vec3 s(vec2 o){ vec3 c = min(texture2D(tSrc, vUv + o * uTexel).rgb, vec3(24.)); float l = max(c.r, max(c.g, c.b)); float k = max(l - uThreshold, 0.); k = k * k / (k + .35); return c * k / max(l, 1e-4); }
float w(vec3 c){ return 1. / (1. + max(c.r, max(c.g, c.b))); }
void main(){ vec3 a = s(vec2(-1., -1.)), b = s(vec2(1., -1.)), c = s(vec2(-1., 1.)), d = s(vec2(1., 1.)); float wa = w(a), wb = w(b), wc = w(c), wd = w(d); gl_FragColor = vec4((a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd), 1.); }`;
const DOWN = /* glsl */`
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel;
void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 4.; c += texture2D(tSrc, vUv + uTexel * vec2(-1., -1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1., -1.)).rgb + texture2D(tSrc, vUv + uTexel * vec2(-1., 1.)).rgb + texture2D(tSrc, vUv + uTexel).rgb; gl_FragColor = vec4(c / 8., 1.); }`;
const UP = /* glsl */`
varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uGain;
void main(){ vec2 t = uTexel; vec3 c = texture2D(tSrc, vUv + vec2(-2., 0.) * t).rgb + texture2D(tSrc, vUv + vec2(2., 0.) * t).rgb + texture2D(tSrc, vUv + vec2(0., 2.) * t).rgb + texture2D(tSrc, vUv + vec2(0., -2.) * t).rgb;
c += 2. * (texture2D(tSrc, vUv + t).rgb + texture2D(tSrc, vUv - t).rgb + texture2D(tSrc, vUv + vec2(1., -1.) * t).rgb + texture2D(tSrc, vUv + vec2(-1., 1.) * t).rgb); gl_FragColor = vec4(c / 12. * uGain, 1.); }`;

const FINAL = /* glsl */`
varying vec2 vUv; uniform sampler2D tScene, tBloom; uniform vec2 uRes; uniform float uTime;
uniform float uBloom, uExposure, uTone, uSat, uContrast, uVignette, uGrain, uScan, uChroma, uRadial, uSpeed, uImpact, uDesat, uBars; uniform vec3 uTintLow, uTintHigh, uVigColor, uSpeedColor, uImpactA, uImpactB; uniform vec4 uFlash, uWarp; uniform vec2 uFocus;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 aces(vec3 x){ const mat3 A = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777); const mat3 B = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602); x = A * x; vec3 a = x * (x + .0245786) - .000090537; vec3 b = x * (.983729 * x + .4329510) + .238081; return clamp(B * (a / b), 0., 1.); }
vec3 soft(vec3 x){ return mix(x, 1. - exp(-(x - .75) * 1.4) * .25, step(.75, x)); }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 take(vec2 uv){ return texture2D(tScene, uv).rgb; }
void main(){
  vec2 uv = vUv; float asp = uRes.x / uRes.y; vec2 cf = (uv - uFocus) * vec2(asp, 1.);
  if (uWarp.w != 0.) { vec2 d = (uv - uWarp.xy) * vec2(asp, 1.); float l = length(d); float x = (l - uWarp.z) / .09; float k = exp(-x * x) * uWarp.w; uv -= normalize(d + 1e-5) / vec2(asp, 1.) * k * .05; }
  vec3 col;
  if (uRadial > .001) { col = vec3(0.); float j = h21(gl_FragCoord.xy + uTime); for (int i = 0; i < 10; i++) { float s = (float(i) + j) / 10.; vec2 q = mix(uv, uFocus, s * uRadial * .28); col += take(q); } col /= 10.; }
  else col = take(uv);
  float ch = uChroma + length(cf) * uChroma * 1.5;
  if (uChroma > .001) { vec2 o = (uv - uFocus) * ch * .03; col.r = take(uv + o).r; col.b = take(uv - o).b; }
  col += texture2D(tBloom, uv).rgb * uBloom;
  col *= uExposure;
  col = uTone > .5 ? aces(col * 1.35) : soft(col);
  col = srgb(clamp(col, 0., 1.));
  float lum = dot(col, vec3(.2126, .7152, .0722));
  col = mix(vec3(lum), col, uSat * (1. - uDesat));
  col = (col - .5) * uContrast + .5;
  col += uTintLow * (1. - smoothstep(0., .6, lum)) + uTintHigh * smoothstep(.4, 1., lum);
  float v = smoothstep(.25, 1.15, length((vUv - .5) * vec2(mix(1., asp, .45), 1.)) * 1.25);
  col = mix(col, uVigColor, v * uVignette);
  if (uSpeed > .001) {
    float a = atan(cf.y, cf.x); float l = length(cf); float t = floor(uTime * 18.);
    float n = h21(vec2(floor(a * 26.), t)) * .6 + h21(vec2(floor(a * 61. + 7.), t + 3.)) * .4;
    float r0 = mix(.75, .28, uSpeed) + h21(vec2(floor(a * 61.), t + 9.)) * .2; float m = step(.6 - uSpeed * .12, n) * smoothstep(r0, r0 + .22, l);
    col = mix(col, uSpeedColor, m * min(uSpeed * 1.4, 1.));
  }
  if (uImpact > .001) { float k = smoothstep(.36, .42, lum + (h21(floor(gl_FragCoord.xy / 3.)) - .5) * .12); col = mix(col, mix(uImpactA, uImpactB, k), uImpact); }
  if (uScan > .001) { col *= 1. - uScan * (.5 + .5 * sin(gl_FragCoord.y * 2.1)) * .5; }
  col += (h21(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * uGrain;
  col = mix(col, uFlash.rgb, uFlash.a);
  if (uBars > .001) { float b = uBars * .105; col *= step(b, vUv.y) * step(vUv.y, 1. - b); }
  gl_FragColor = vec4(col, 1.);
}`;

const mat = (fragmentShader, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
const u = (value) => ({ value });

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(g);
    this.quad.frustumCulled = false;
    this.pass = new THREE.Scene();
    this.pass.add(this.quad);
    this.pre = mat(PREFILTER, { tSrc: u(null), uTexel: u(new THREE.Vector2()), uThreshold: u(1) });
    this.down = mat(DOWN, { tSrc: u(null), uTexel: u(new THREE.Vector2()) });
    this.up = mat(UP, { tSrc: u(null), uTexel: u(new THREE.Vector2()), uGain: u(1) }, { blending: THREE.AdditiveBlending, transparent: true });
    this.final = mat(FINAL, {
      tScene: u(null), tBloom: u(null), uRes: u(new THREE.Vector2()), uTime: u(0),
      uBloom: u(0.5), uExposure: u(1), uTone: u(1), uSat: u(1), uContrast: u(1), uVignette: u(0.35), uGrain: u(0.02), uScan: u(0), uChroma: u(0), uRadial: u(0), uSpeed: u(0), uImpact: u(0), uDesat: u(0), uBars: u(0),
      uTintLow: u(new THREE.Color(0, 0, 0)), uTintHigh: u(new THREE.Color(0, 0, 0)), uVigColor: u(new THREE.Color(0, 0, 0)), uSpeedColor: u(new THREE.Color(1, 1, 1)), uImpactA: u(new THREE.Color(0, 0, 0)), uImpactB: u(new THREE.Color(1, 1, 1)),
      uFlash: u(new THREE.Vector4(1, 1, 1, 0)), uWarp: u(new THREE.Vector4(0.5, 0.5, 0, 0)), uFocus: u(new THREE.Vector2(0.5, 0.5)),
    });
    this.fx = this.final.uniforms;
    this.samples = 4;
    this.levels = 5;
    this.bloomOn = true;
    this.targets = null;
    this.size = [0, 0];
  }

  // Thông số màu cố định của bối cảnh.
  grade({ bloom = 0.5, threshold = 1, exposure = 1, tone = 1, sat = 1, contrast = 1, vignette = 0.35, grain = 0.02, scan = 0, low = [0, 0, 0], high = [0, 0, 0], vig = '#000000' } = {}) {
    const f = this.fx;
    Object.assign(this, { baseBloom: bloom });
    f.uBloom.value = bloom; f.uExposure.value = exposure; f.uTone.value = tone; f.uSat.value = sat; f.uContrast.value = contrast; f.uVignette.value = vignette; f.uGrain.value = grain; f.uScan.value = scan;
    f.uTintLow.value.setRGB(...low, THREE.LinearSRGBColorSpace); f.uTintHigh.value.setRGB(...high, THREE.LinearSRGBColorSpace);
    f.uVigColor.value.set(vig).convertLinearToSRGB();
    this.pre.uniforms.uThreshold.value = threshold;
  }

  resize(w, h) {
    if (this.targets && this.size[0] === w && this.size[1] === h && this.targets.samples === this.samples) return;
    this.dispose();
    this.size = [w, h];
    const opt = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    const scene = new THREE.WebGLRenderTarget(w, h, { ...opt, samples: this.samples, depthBuffer: true });
    const mips = [];
    let mw = w;
    let mh = h;
    for (let i = 0; i < this.levels; i++) { mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1); mips.push(new THREE.WebGLRenderTarget(mw, mh, { ...opt, depthBuffer: false })); }
    this.targets = { scene, mips, samples: this.samples };
    this.fx.uRes.value.set(w, h);
  }

  dispose() { if (this.targets) { this.targets.scene.dispose(); for (const m of this.targets.mips) m.dispose(); this.targets = null; } }

  draw(material, target, clear = true) {
    this.quad.material = material;
    this.r.setRenderTarget(target);
    const auto = this.r.autoClear;
    this.r.autoClear = clear;
    this.r.render(this.pass, this.cam);
    this.r.autoClear = auto;
  }

  render(scene, camera, time) {
    const { scene: rt, mips } = this.targets;
    this.r.setRenderTarget(rt);
    this.r.render(scene, camera);
    if (this.bloomOn) {
      let src = rt;
      mips.forEach((m, i) => {
        const p = i ? this.down : this.pre;
        p.uniforms.tSrc.value = src.texture;
        p.uniforms.uTexel.value.set(1 / src.width, 1 / src.height);
        this.draw(p, m);
        src = m;
      });
      for (let i = mips.length - 1; i > 0; i--) {
        this.up.uniforms.tSrc.value = mips[i].texture;
        this.up.uniforms.uTexel.value.set(0.5 / mips[i].width, 0.5 / mips[i].height);
        this.up.uniforms.uGain.value = 0.85;
        this.draw(this.up, mips[i - 1], false);
      }
    }
    this.fx.tScene.value = rt.texture;
    this.fx.tBloom.value = this.bloomOn ? mips[0].texture : null;
    this.fx.uTime.value = time % 1000;
    this.draw(this.final, null);
  }
}
