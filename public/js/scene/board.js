// Bàn cờ: mặt bàn vẽ bằng shader theo từng bối cảnh, ô gợi ý phát sáng, khung và tọa độ.
import * as THREE from '../../vendor/three.js';
import { NOISE } from './glsl.js';
import { Builder } from './builder.js';
import { globalUniforms } from './piece-material.js';

// Mỗi kiểu mặt bàn: hàm GLSL nhận p (tọa độ 0..8), f (vị trí trong ô 0..1), id ô, tối hay sáng.
const SURFACES = {
  go: /* glsl */`
    vec2 q = dark > .5 ? f.xy : f.yx; vec2 o = cell * 7.31; float w = fbm2(vec2(q.x * 2.2 + o.x, q.y * 11. + o.y)); float g = sin((q.x * .6 + w * 1.7 + q.y * .3) * 26.) * .5 + .5;
    float fine = vnoise2(vec2(q.x * 14. + o.y, q.y * 210.)); s.c = dark > .5 ? mix(vec3(.105, .043, .02), vec3(.23, .105, .048), g * .65 + fine * .25) : mix(vec3(.52, .32, .155), vec3(.74, .52, .29), g * .6 + fine * .3);
    s.c *= .88 + .24 * hash21(cell + 3.); s.r = .32 + fine * .12; s.coat = .9; s.h = -fine * .12;
    float e = min(min(f.x, f.y), min(1. - f.x, 1. - f.y)); float ln = 1. - smoothstep(.009, .015, e); s.c = mix(s.c, vec3(.8, .55, .22), ln); s.m = ln; s.r = mix(s.r, .28, ln);`,
  ngoc: /* glsl */`
    float n = fbm2(p * 2.6 + cell * 5.); vec2 c = f - .5; float e = max(abs(c.x), abs(c.y)); float d = length(c); float a = atan(c.y, c.x);
    if (dark > .5) { s.c = mix(vec3(.012, .085, .07), vec3(.035, .19, .15), n * 1.1); s.r = .22; } else { s.c = mix(vec3(.6, .43, .22), vec3(.78, .62, .38), n); s.r = .42; }
    float petal = smoothstep(.02, .0, abs(d - .2 - .055 * cos(a * 8.)) - .006) + smoothstep(.016, 0., abs(d - .1 - .02 * cos(a * 4.)) - .005);
    vec2 k = abs(c); float corner = smoothstep(.014, 0., abs(max(k.x, k.y) - .4) - .005) * step(.27, min(k.x, k.y)) + smoothstep(.014, 0., abs(length(k - .4) - .1) - .005) * step(e, .4);
    float mo = clamp(petal * .55 + corner, 0., 1.); s.h = -mo * .5; s.c = mix(s.c, dark > .5 ? vec3(.75, .5, .16) : vec3(.42, .25, .1), mo * (dark > .5 ? .75 : .45)); s.m = mo * (dark > .5 ? .8 : 0.);
    float ln = smoothstep(.478, .488, e); s.c = mix(s.c, vec3(.72, .47, .15), ln); s.m = max(s.m, ln); s.r = mix(s.r, .3, ln); s.coat = .55;`,
  may: /* glsl */`
    float n = fbm2(p * 2.2 + cell * 3.7); vec2 c = f - .5; float e = max(abs(c.x), abs(c.y)); vec2 k = abs(c);
    if (dark > .5) { s.c = mix(vec3(.02, .115, .15), vec3(.06, .235, .27), n * 1.1); s.r = .26; } else { s.c = mix(vec3(.66, .47, .27), vec3(.84, .67, .45), n); s.r = .46; }
    // Mây cuộn: hai vòng xoắn chụm vào nhau ở giữa ô.
    vec2 q = vec2(abs(c.x) - .105, c.y + .02); float d = length(q); float a = atan(q.y, q.x) / 6.28318; float sp = abs(fract(d * 13. - a + .5) - .5) / 13.; float mo = smoothstep(.016, .006, sp) * smoothstep(.13, .112, d);
    vec2 q2 = vec2(c.x, c.y - .125); float d2 = length(q2); mo = max(mo, smoothstep(.011, .004, abs(d2 - .062)) * smoothstep(-.06, -.04, q2.y)); mo = max(mo, smoothstep(.011, .004, abs(c.y + .165 - .22 * c.x * c.x)) * smoothstep(.25, .22, abs(c.x)));
    mo = max(mo, smoothstep(.011, .004, abs(max(k.x, k.y) - .41)) * smoothstep(.29, .31, min(k.x, k.y))); mo *= .85; s.h = -mo * .5; s.c = mix(s.c, dark > .5 ? vec3(.85, .6, .22) : vec3(.5, .28, .1), mo * (dark > .5 ? .6 : .42)); s.m = mo * (dark > .5 ? .8 : 0.);
    float ln = smoothstep(.478, .488, e); s.c = mix(s.c, vec3(.78, .52, .18), ln); s.m = max(s.m, ln); s.r = mix(s.r, .3, ln); s.coat = .5;`,
  truyen: /* glsl */`
    s.c = dark > .5 ? vec3(1., .42, .12) : vec3(1., .93, .76); vec2 c = f - .5; float e = max(abs(c.x), abs(c.y));
    vec2 hp = mat2(.7071, -.7071, .7071, .7071) * p * 11.; float r = .5 * smoothstep(1.35, .1, f.y + f.x * .35); float dt = 1. - smoothstep(r - .06, r + .06, length(fract(hp) - .5)); s.c = mix(s.c, dark > .5 ? vec3(.86, .2, .06) : vec3(1., .76, .42), dt * .75);
    s.c = mix(s.c, vec3(1.), smoothstep(.02, 0., abs(f.x + f.y - 1.72) - .035) * step(.6, f.y) * step(.6, f.x) * .7);
    s.c = mix(s.c, vec3(.035, .025, .06), smoothstep(.468, .476, e)); s.r = 1.; s.flat_ = 1.;`,
  thep: /* glsl */`
    vec2 c = f - .5; float e = max(abs(c.x), abs(c.y)); float br = vnoise2(vec2(p.x * 3., p.y * 160.)); vec2 k = abs(c); float cut = max(e, (k.x + k.y) * .72);
    s.c = dark > .5 ? vec3(.045, .075, .16) : vec3(.42, .5, .62); s.m = dark > .5 ? .6 : .85; s.r = dark > .5 ? .34 : .3 + br * .18; s.c *= .9 + .2 * br;
    if (dark > .5) { vec2 h = p * vec2(8., 9.24); vec2 ha = mod(h, vec2(1., 1.732)) - vec2(.5, .866), hb = mod(h - vec2(.5, .866), vec2(1., 1.732)) - vec2(.5, .866); vec2 hh = dot(ha, ha) < dot(hb, hb) ? ha : hb; hh = abs(hh); float hd = max(hh.x, dot(hh, vec2(.5, .866))); float hl = smoothstep(.43, .47, hd); s.c = mix(s.c, vec3(.02, .035, .08), hl); s.h = -hl * .5; }
    else { float pl = smoothstep(.0, .012, abs(cut - .36) - .004); s.c *= mix(.55, 1., pl); s.h = -(1. - pl) * .5; }
    float seam = smoothstep(.482, .49, e); float run = .55 + .45 * sin((p.x + p.y) * 2.2 - uTime * 2.4); s.e = vec3(.1, .75, 1.) * seam * (.7 + 1.6 * run * run); s.c *= 1. - seam; float bolt = 1. - smoothstep(.018, .026, length(k - .42)); s.c = mix(s.c, vec3(.75, .8, .9), bolt * .7); s.coat = .3;`,
  khoi: /* glsl */`
    vec2 px = floor(f * 16.); float n = hash21(px + cell * 17.); float row = floor(px.y / 4.); float ln = step(px.y - row * 4., .5); float jx = floor(hash21(vec2(row, cell.x * 3. + cell.y)) * 12.) + 2.; float jn = step(abs(px.x - jx), .5) * (1. - ln);
    s.c = dark > .5 ? mix(vec3(.2, .098, .045), vec3(.29, .155, .075), floor(n * 4.) / 4.) : mix(vec3(.64, .5, .28), vec3(.79, .65, .4), floor(n * 4.) / 4.); s.c *= 1. - .38 * max(ln, jn);
    vec2 b = min(px, 15. - px); s.c *= min(b.x, b.y) < .5 ? .72 : 1.; s.r = .9; s.flat_ = .25;`,
  luoi: /* glsl */`
    vec2 c = f - .5; float e = max(abs(c.x), abs(c.y)); s.c = dark > .5 ? vec3(.006, .004, .02) : vec3(.05, .025, .13); s.r = .12; s.m = .4; s.coat = 1.;
    float ln = smoothstep(.462, .5, e); vec3 col = mix(vec3(.12, .5, 1.), vec3(1., .12, .75), clamp(p.y / 8., 0., 1.)); s.e = col * (pow(ln, 3.) * 2.4 + smoothstep(.485, .495, e) * 1.6);
    if (dark < .5) { vec2 g = abs(fract(f * 6.) - .5); float dt = smoothstep(.13, .05, length(g)); s.e += col * dt * .16; float sw = smoothstep(.96, 1., sin((p.x - p.y) * .5 + uTime * .8)); s.e += col * sw * .12; }`,
};

const FRAG_PARS = (kind) => /* glsl */`
varying vec3 vWp; uniform float uHover, uTime, uReflectOn, uDim; uniform sampler2D tMark, tMark2, tReflect; uniform vec2 uReflectRes; uniform vec3 uCLast, uCLegal, uCSel, uCCheck, uCHint, uCPower; uniform float uPixel;
${NOISE}
struct Surf { vec3 c; float r; float m; float coat; vec3 e; float h; float flat_; };
Surf gS;
Surf surf(vec2 p){ Surf s; s.c = vec3(.5); s.r = .5; s.m = 0.; s.coat = 0.; s.e = vec3(0.); s.h = 0.; s.flat_ = 0.; vec2 cell = clamp(floor(p), 0., 7.); vec2 f = p - cell; float dark = 1. - mod(cell.x + cell.y, 2.); ${SURFACES[kind]} return s; }
void marks(vec2 p, inout Surf s){
  vec2 cell = clamp(floor(p), 0., 7.); vec2 f = p - cell; vec2 c = f - .5; float e = max(abs(c.x), abs(c.y)); float d = length(c); vec4 m = texture2D(tMark, (cell + .5) / 8.); vec4 m2 = texture2D(tMark2, (cell + .5) / 8.); float pulse = .5 + .5 * sin(uTime * 4.);
  float border = smoothstep(.4, .5, e); float inn = 1. - smoothstep(.485, .5, e);
  if (cell.x + 16. * cell.y == uHover) {
    vec3 blue = vec3(.075, .58, 1.);
    s.c = mix(s.c, blue, .24 * inn);
    s.e += blue * (.08 + .85 * smoothstep(.42, .47, e)) * inn;
  }
  s.c = mix(s.c, uCLast, m.r * (.28 + .35 * border) * inn); s.e += uCLast * m.r * (.05 + .5 * border * border) * inn * (1. - s.flat_);
  s.c = mix(s.c, vec3(1., .72, .08), m.b * .4 * inn); s.e += vec3(1., .72, .08) * m.b * (smoothstep(.38, .47, e) * inn * (1.1 + .5 * pulse) + .1) * (1. - s.flat_ * .75);
  float dotm = 1. - smoothstep(.125, .15, d); float halo = exp(-d * d * 26.); float isDot = smoothstep(0., .5, m.g) * (1. - smoothstep(.55, .9, m.g)); float isCap = smoothstep(.55, 1., m.g);
  s.c = mix(s.c, vec3(.1, .85, .32), isDot * dotm); s.e += vec3(.1, .85, .32) * isDot * (dotm * .9 + halo * .45 * (1. - s.flat_)) * (.8 + .2 * pulse);
  float rg = smoothstep(.035, .0, abs(d - .43 + .012 * pulse) - .022); s.c = mix(s.c, vec3(1., .075, .04), isCap * rg); s.e += vec3(1., .075, .04) * isCap * (rg * 1.2 + smoothstep(.5, .3, d) * .16 * (1. - s.flat_));
  s.c = mix(s.c, uCCheck, m.a * .75 * exp(-d * d * 3.5)); s.e += uCCheck * m.a * exp(-d * d * (5. - 2. * pulse)) * (1.1 + .8 * pulse) * (1. - s.flat_ * .5);
  s.c = mix(s.c, uCHint, m2.r * (.35 + .4 * border) * inn); s.e += uCHint * m2.r * (.2 + border) * inn * (.7 + .5 * pulse);
  float pDot = smoothstep(0., .5, m2.b) * (1. - smoothstep(.55, .9, m2.b)); float pCap = smoothstep(.55, 1., m2.b); float edge = smoothstep(.37, .41, e) * (1. - smoothstep(.45, .47, e));
  s.c = mix(s.c, uCPower, max(pDot * dotm, pCap * rg)); s.e += uCPower * (pDot * (dotm * 1.1 + halo * .6 * (1. - s.flat_)) + pCap * (rg * 1.4 + smoothstep(.5, .3, d) * .2 * (1. - s.flat_))) * (.8 + .2 * pulse);
  s.c = mix(s.c, uCPower, m2.a * max(edge * .8, .22) * inn); s.e += uCPower * m2.a * (edge * (.6 + .5 * pulse) + .08) * inn * (1. - s.flat_ * .5);
  s.c = mix(s.c, uCSel, m2.g * .22 * inn); s.e += uCSel * m2.g * (.12 + border * .5) * inn * (1. - s.flat_ * .7);
}`;

export function createBoard({ surface, frame, labels, marks = {}, gloss = 0.5 }) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(8, 8, 1, 1).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.08 });
  const tex = () => { const t = new THREE.DataTexture(new Uint8Array(256), 8, 8, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
  const t1 = tex();
  const t2 = tex();
  const col = (v, k = 1) => ({ value: new THREE.Color(v).multiplyScalar(k) });
  const uniforms = {
    ...globalUniforms, uHover: { value: -1 }, tMark: { value: t1 }, tMark2: { value: t2 }, tReflect: { value: null }, uReflectOn: { value: 0 }, uReflectRes: { value: new THREE.Vector2(1, 1) }, uDim: { value: 0 },
    uCLast: col(marks.last ?? '#ffd24a'), uCLegal: col(marks.legal ?? '#4fe0a0'), uCSel: col(marks.select ?? '#ffffff'), uCCheck: col(marks.check ?? '#ff2a1a'), uCHint: col(marks.hint ?? '#4aa8ff'), uCPower: col(marks.power ?? '#a63dff'),
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS(surface)}`)
      .replace('#include <color_fragment>', 'vec2 bp = vec2(vWp.x + 4., 4. - vWp.z); gS = surf(bp); marks(bp, gS); diffuseColor.rgb = gS.c;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gS.r, .05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gS.m;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); vec2 dh = vec2(dFdx(gS.h), dFdy(gS.h)) * .012; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); normal = normalize(abs(det) * normal - clamp(g, -abs(det) * .7, abs(det) * .7)); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gS.e;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat = gS.coat;')
      .replace('#include <opaque_fragment>', `
        if (gS.flat_ > 0.) { float sh = dot(reflectedLight.directDiffuse, vec3(.333)) / max(dot(gS.c, vec3(.333)), .001); vec3 fl = gS.c * mix(vec3(.62, .55, .8), vec3(1.), smoothstep(.1, .34, sh)); outgoingLight = mix(outgoingLight, fl + totalEmissiveRadiance * .6, gS.flat_); }
        if (uReflectOn > 0.) { vec2 ruv = gl_FragCoord.xy / uReflectRes + (vec2(vnoise2(bp * 90.), vnoise2(bp * 90. + 31.)) - .5) * .004 * gS.r + gS.h * .002;
          vec4 rf = vec4(0.); for (int i = 0; i < 5; i++) { float a = float(i) * 2.4; rf += textureLod(tReflect, ruv + vec2(cos(a), sin(a)) * .0011 * float(i) * (1. + gS.r * 3.), 1. + gS.r * 3.) * .2; }
          float fr = .06 + .94 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 4.); float k = uReflectOn * clamp(fr + .1, 0., 1.) * mix(1., .35, gS.r) * (1. - gS.flat_); outgoingLight = mix(outgoingLight, rf.rgb / max(rf.a, .001), clamp(rf.a * k, 0., .85)); }
        outgoingLight *= 1. - uDim;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `board-${surface}`;
  const plane = new THREE.Mesh(geo, mat);
  plane.receiveShadow = true;
  group.add(plane);
  if (frame) group.add(frame);

  // Tọa độ a-h, 1-8 trên khung, luôn quay về phía người chơi.
  const label = createLabels(labels ?? {});
  group.add(label.mesh);

  // Bóng tiếp xúc dưới chân quân.
  const blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, uniforms: { uK: { value: 0.55 } },
    vertexShader: 'varying vec2 v; varying float k; void main(){ v = uv - .5; k = instanceMatrix[1][1]; vec4 p = modelViewMatrix * instanceMatrix * vec4(position.x, 0., position.z, 1.); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 v; varying float k; uniform float uK; void main(){ float d = length(v) * 2.; float a = smoothstep(1., .45, d); gl_FragColor = vec4(0., 0., 0., a * a * uK * k); }',
  }), 40);
  blob.frustumCulled = false;
  blob.position.y = 0.004;
  blob.count = 0;
  blob.renderOrder = 1;
  group.add(blob);

  const now = new Float32Array(64 * 8);
  const goal = new Float32Array(64 * 8);
  const M = new THREE.Matrix4();
  return {
    group, plane, uniforms, blob, gloss,
    // marks: { ô(0..63 = cột + hàng*8): { last, legal(0.5|1), select, check, hint, mark, power(0.5|1), can } }
    setMarks(list) {
      goal.fill(0);
      for (const [sq, m] of Object.entries(list)) {
        const o = sq * 8;
        goal[o] = m.last ? 1 : 0; goal[o + 1] = m.legal ?? 0; goal[o + 2] = m.select ? 1 : 0; goal[o + 3] = m.check ? 1 : 0; goal[o + 4] = m.hint ? 1 : 0; goal[o + 5] = m.mark ? 1 : 0; goal[o + 6] = m.power ?? 0; goal[o + 7] = m.can ? 1 : 0;
      }
      this.dirty = true;
    },
    dirty: false,
    setBlobs(list) {
      blob.count = Math.min(list.length, 40);
      for (let i = 0; i < blob.count; i++) { const [x, z, r, k] = list[i]; M.makeScale(r, k, r); M.setPosition(x, 0, z); blob.setMatrixAt(i, M); }
      blob.instanceMatrix.needsUpdate = true;
    },
    update(dt) {
      if (!this.dirty) return false;
      let moving = false;
      const k = 1 - Math.exp(-dt * 16);
      for (let i = 0; i < now.length; i++) { const d = goal[i] - now[i]; if (Math.abs(d) > 0.004) { now[i] += d * k; moving = true; } else now[i] = goal[i]; }
      for (let s = 0; s < 64; s++) for (let c = 0; c < 4; c++) { t1.image.data[s * 4 + c] = now[s * 8 + c] * 255; t2.image.data[s * 4 + c] = now[s * 8 + 4 + c] * 255; }
      t1.needsUpdate = t2.needsUpdate = true;
      this.dirty = moving;
      return true;
    },
    face(color) { label.face(color); },
  };
}

function createLabels({ color = '#e8d9b8', font = "600 60px 'Be Vietnam Pro', sans-serif", y = 0.012, off = 0.27, opacity = 0.85, size = 0.34, glow = 1 }) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => { g.clearRect(0, 0, 1024, 128); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; [...'abcdefgh', ...'12345678'].forEach((c, i) => g.fillText(c, i * 64 + 32, 66)); tex.needsUpdate = true; };
  draw();
  document.fonts?.load(font).then(draw).catch(() => {});
  const mat = new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(color).multiplyScalar(glow), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const quads = 32;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(quads * 12);
  const uv = new Float32Array(quads * 8);
  const idx = [];
  for (let i = 0; i < quads; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  const face = (color_) => {
    const s = color_ ? -1 : 1; // người chơi Đen nhìn từ phía đối diện
    let n = 0;
    const put = (ch, x, z) => {
      const h = size / 2;
      const u0 = ch / 16; const u1 = (ch + 1) / 16;
      // Chữ nằm trên mặt phẳng, đáy chữ hướng về phía người chơi.
      [[-1, 1, u0, 0], [1, 1, u1, 0], [1, -1, u1, 1], [-1, -1, u0, 1]].forEach(([a, b, uu, vv], k) => { pos.set([x + a * h * s * 0.5, 0, z + b * h * s], (n * 4 + k) * 3); uv.set([uu, vv], (n * 4 + k) * 2); });
      n++;
    };
    for (let i = 0; i < 8; i++) { put(i, i - 3.5, 4 + off); put(i, i - 3.5, -4 - off); put(8 + i, -4 - off, 3.5 - i); put(8 + i, 4 + off, 3.5 - i); }
    geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true;
  };
  face(0);
  return { mesh, face, material: mat };
}

// Khung vuông vát cạnh quanh bàn cờ.
export function frameGeometry(inner = 4, width = 0.56, height = 0.36, bevel = 0.06) {
  const o = inner + width - bevel;
  const i = inner + 0.004;
  const sq = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(sq(o));
  const hole = new THREE.Path(sq(i + bevel).reverse());
  shape.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(shape, { depth: height - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -(height - bevel) + 0.006, 0);
  return g;
}
export { Builder };
