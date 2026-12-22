// Vật liệu cho quân cờ: một shader duy nhất, màu lấy từ bảng màu theo từng đỉnh.
// Hỗ trợ kiểu 'pbr' (chân thực), 'toon' (truyện tranh) và 'holo' (ảnh ba chiều neon),
// kèm sẵn các tham số hiệu ứng: tan biến, lóe sáng, cắt đôi, bị hút, mờ dần.
import * as THREE from '../../vendor/three.js';
import { NOISE } from './glsl.js';

export const PATTERN = { none: 0, brocade: 1, armor: 2, marble: 3, wood: 4, stone: 5, tech: 6, weave: 7, scales: 8, brush: 9, pixel: 10, glow: 11, tiger: 12, kasaya: 13 };
const SLOTS = 18;

export const globalUniforms = { uTime: { value: 0 }, uPixel: { value: 1 }, uNear: { value: 0 } };

// Đổi bảng màu dạng {c, c2, r, m, e, coat, pat, ps, pb, g} thành mảng uniform (g: phát sáng bằng màu phụ c2).
export function compilePalette(list) {
  const col = [];
  const col2 = [];
  const prop = [];
  const extra = [];
  for (let i = 0; i < SLOTS; i++) {
    const p = list[i] ?? list[0];
    col.push(new THREE.Color(p.c));
    col2.push(new THREE.Color(p.c2 ?? p.c));
    prop.push(new THREE.Vector4(p.r ?? 0.6, p.m ?? 0, p.e ?? 0, p.coat ?? 0));
    extra.push(new THREE.Vector4(PATTERN[p.pat ?? 'none'] ?? 0, p.ps ?? 1, p.pb ?? 0.5, p.g ? 1 : 0));
  }
  return { uPal: { value: col }, uPal2: { value: col2 }, uProp: { value: prop }, uExtra: { value: extra } };
}

const VERT_PARS = /* glsl */`
attribute vec3 aExt;
flat varying float vMat;
varying float vAo; varying float vCurv; varying vec3 vObj; varying vec3 vObjN; varying vec3 vWorld;
uniform vec4 uSuck; uniform float uGlitch; uniform float uTime; uniform float uPuff; uniform float uWobble;
float vh(float p){ return fract(sin(p * 91.3458) * 47453.5453); }
#ifdef SHARDS
  attribute vec4 aCell, aAx; attribute float aIn; varying float vIn; uniform vec4 uShard, uShardAt, uShardPush;
#endif
`;
// Mỗi mảnh vỡ bay theo quỹ đạo tính sẵn: nổ khỏi tâm, rơi, nảy trên bàn rồi nằm yên.
const SHARD_VERT = /* glsl */`
#ifdef SHARDS
  vIn = aIn; float shAge = max(0., uShard.x - length(aCell.xyz - uShardAt.xyz) * uShard.z - aCell.w * uShard.w); vec3 shC = aCell.xyz; float shRest = aAx.w * .75;
  vec3 shD = aCell.xyz - uShardAt.xyz; shD = normalize(shD + (aAx.xyz * .35)); vec3 shV = shD * uShardAt.w * (.55 + .9 * aCell.w) / (.6 + aAx.w * 3.) + uShardPush.xyz * (.7 + .6 * aCell.w); shV.y += uShardPush.w * (.15 + 1.5 * pow(fract(aCell.w * 7.7), 1.6));
  float G = uShard.y; float a0 = shAge; float spinT = shAge;
  if (G > 0.) { for (int b = 0; b < 3; b++) { float h = max(shC.y - shRest, 0.); float th = (shV.y + sqrt(max(shV.y * shV.y + 2. * G * h, 0.))) / G; if (a0 < th) { shC += shV * a0; shC.y -= .5 * G * a0 * a0; a0 = 0.; break; } shC += shV * th; shC.y = shRest; a0 -= th; shV.y = abs(shV.y - G * th) * .32; shV.xz *= .5; spinT = shAge - a0 + a0 * .3; if (b == 2) spinT = shAge - a0; } }
  else shC += shV * a0;
  float shA = min(spinT, 1.6) * (3. + 9. * fract(aCell.w * 13.1)); float cs = cos(shA), sn = sin(shA); vec3 k = normalize(aAx.xyz + 1e-4);
  mat3 shR = mat3(cs) + (1. - cs) * outerProduct(k, k) + sn * mat3(0., k.z, -k.y, -k.z, 0., k.x, k.y, -k.x, 0.);
  objectNormal = shR * objectNormal;
#endif
`;
const VERT_MAIN = /* glsl */`
vMat = aExt.x; vAo = aExt.y / 255.; vCurv = aExt.z / 127.5 - 1.; vObj = position; vObjN = normal;
#ifdef SHARDS
  transformed = shC + shR * (transformed - aCell.xyz) * (1. - clamp(uPuff, 0., 1.));
#else
transformed += normal * uPuff;
#endif
if (uWobble > 0.) { transformed.xz += vec2(sin(uTime * 38. + position.y * 9.), cos(uTime * 31. + position.y * 8.)) * uWobble * position.y; }
if (uGlitch > 0.) {
  float band = floor((position.y + floor(uTime * 22.) * .37) * 11.);
  float h = vh(band + floor(uTime * 26.));
  transformed.x += (h - .5) * uGlitch * step(.45, vh(band * 1.7 + floor(uTime * 19.)));
  transformed.z += (vh(band * 3.1) - .5) * uGlitch * .5 * step(.7, h);
}
if (uSuck.w > 0.) {
  // Kéo dài và hút các đỉnh về tâm (tọa độ cục bộ của quân).
  vec3 d = uSuck.xyz - transformed; float l = length(d);
  float k = clamp(uSuck.w * 1.6 - l * .32, 0., 1.); k = k * k * (3. - 2. * k);
  float sw = k * 5.; mat2 R = mat2(cos(sw), sin(sw), -sin(sw), cos(sw));
  vec3 q = -d * (1. - k); q.xz = R * q.xz; transformed = uSuck.xyz + q;
}
`;
const FRAG_PARS = /* glsl */`
#ifdef SHARDS
  varying float vIn; uniform vec4 uInner;
#endif
flat varying float vMat;
varying float vAo; varying float vCurv; varying vec3 vObj; varying vec3 vObjN; varying vec3 vWorld;
uniform vec3 uPal[${SLOTS}]; uniform vec3 uPal2[${SLOTS}]; uniform vec4 uProp[${SLOTS}]; uniform vec4 uExtra[${SLOTS}];
uniform float uTime, uDissolve, uDissolveSoft, uFade, uCutOn, uEdge, uAoK, uGlowPulse, uPixel, uNear, uScenery;
uniform vec2 uSlab; uniform vec3 uDissolveColor, uCutColor, uInk; uniform vec4 uFlash, uRim, uCut, uDissolveDir; uniform vec4 uSelect;
${NOISE}
float gRough, gMetal, gEmit, gCoat, gBump; vec3 gBase, gGlow; float gEdgeGlow;
vec3 aoBounce(float ao, vec3 alb){ vec3 a = 2.0404 * alb - .3324, b = -4.7951 * alb + .6417, c = 2.7552 * alb + .6903; return max(vec3(ao), ((ao * a + b) * ao + c) * ao); }
void surface(){
  int id = int(vMat + .5);
  vec4 pr = uProp[id]; vec4 ex = uExtra[id];
  gBase = uPal[id]; vec3 c2 = uPal2[id];
  gRough = pr.x; gMetal = pr.y; gEmit = pr.z; gCoat = pr.w; gBump = 0.; gGlow = ex.w > .5 ? c2 : gBase;
  int pat = int(ex.x + .5); vec3 p = vObj * ex.y; float ang = atan(vObj.z, vObj.x);
  if (pat == 1) { // gấm thêu: hoa văn tròn lặp quanh thân áo
    float r = max(length(vObj.xz), .08); vec2 g = vec2(ang * floor(r * 18. * ex.y + 3.) / 6.2832, vObj.y * 5.2 * ex.y);
    float row = floor(g.y); g.x += .5 * mod(row, 2.); vec2 f = fract(g) - .5; float d = length(f); float a = atan(f.y, f.x);
    float m = smoothstep(.05, .0, abs(d - .3) - .025) + smoothstep(.04, .0, d - .13 - .06 * cos(a * 5.));
    m += smoothstep(.03, 0., abs(abs(f.x) + abs(f.y) - .48) - .012);
    m = clamp(m, 0., 1.); gBase = mix(gBase, c2, m); gMetal = mix(gMetal, .85, m); gRough = mix(gRough, .34, m); gBump = m * .35;
  } else if (pat == 2) { // giáp vảy
    float r = max(length(vObj.xz), .06); vec2 g = vec2(ang * floor(r * 26. * ex.y + 4.) / 6.2832, vObj.y * 11. * ex.y);
    float row = floor(g.y); g.x += .5 * mod(row, 2.); vec2 f = fract(g) - vec2(.5, .0);
    float d = length(f * vec2(1.05, .85) - vec2(0., .42)); float m = smoothstep(.62, .52, d) * smoothstep(0., .1, f.y);
    gBase = mix(c2, gBase, .35 + .65 * m); gRough = mix(.75, gRough, m); gBump = m * (1. - f.y) * 1.2;
  } else if (pat == 3) { // vân đá cẩm thạch
    float v = fbm(p * 2.2 + 1.7 * fbm(p * 3.1)); float k = pow(1. - abs(2. * v - 1.), 9.);
    float v2 = pow(1. - abs(2. * fbm(p * 5.3 + 4.) - 1.), 14.); float m = clamp(k * .85 + v2 * .35, 0., 1.);
    gBase = mix(gBase * (.93 + .12 * fbm(p * 1.4)), c2, m * ex.z * 1.6);
  } else if (pat == 4) { // vân gỗ
    float w = length(p.xz + .25 * vec2(vnoise(p * 1.3), vnoise(p * 1.3 + 9.))) * 9. + fbm(p * vec3(2., .5, 2.)) * 2.;
    float m = smoothstep(.15, .95, fract(w)) * (.6 + .4 * vnoise(p * vec3(60., 3., 60.)));
    gBase = mix(gBase, c2, m * .8); gRough += .1 * m;
  } else if (pat == 5) { // đá, gốm nung
    float n = fbm(p * 9.); gBase = mix(gBase, c2, smoothstep(.35, .75, n) * .7); gBump = n * .5; gRough += .1 * (n - .5);
  } else if (pat == 6) { // mạch năng lượng công nghệ
    vec3 q = abs(fract(p * 3.2) - .5); float l = min(min(abs(q.x - .5), abs(q.y - .5)), abs(q.z - .5));
    float m = smoothstep(.035, .012, l); gBase = mix(gBase, gBase * .45, m); gBump = -m * .6;
    float run = smoothstep(.75, 1., sin(p.y * 7. - uTime * 3. + hash31(floor(p * 3.2)) * 6.)); gGlow = c2; gEmit += m * run * 2.2;
  } else if (pat == 7) { // vải dệt
    float w = sin(ang * 90.) * sin(vObj.y * 120.); gBump = w * .1; gBase *= .94 + .06 * w;
  } else if (pat == 8) { // vảy rồng
    vec2 g = vec2(ang * 7. / 3.1416, p.y * 7.); g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - vec2(.5, 0.);
    float m = smoothstep(.6, .45, length(f - vec2(0., .4))); gBase = mix(c2, gBase, m); gBump = m * .8;
  } else if (pat == 9) { // kim loại chải xước, xỉn màu
    float n = vnoise(p * vec3(3., 70., 3.)); gRough = clamp(gRough + (n - .5) * .22, .05, 1.); gBase *= .88 + .2 * fbm(p * 4.); 
  } else if (pat == 10) { // điểm ảnh
    float n = hash31(floor(vObj * 16. * ex.y + .001 - vObjN * .02)); gBase = mix(gBase, c2, floor(n * 4.) / 4. * ex.z);
  } else if (pat == 12) { // da hổ: vằn đen gãy khúc quấn ngang
    float w = p.y * 15. + sin(ang * 4. + p.y * 5.) * .7 + fbm(p * 7.) * 1.5; float s = abs(fract(w) - .5) * 2.; float m = smoothstep(.5, .64, s - .42 * smoothstep(.4, .0, vnoise(vec3(ang * 4.5, p.y * 7., 1.))));
    gBase = mix(mix(gBase, vec3(1., .93, .78), smoothstep(.55, .9, vnoise(p * 3.)) * .35), c2, m); gBump = m * .15;
  } else if (pat == 13) { // cà sa: các ô vải chắp viền chỉ vàng
    vec2 g = vec2(ang * 9. / 3.1416 * ex.y, vObj.y * 8.5 * ex.y); g.y += .5 * mod(floor(g.x), 2.); vec2 f = abs(fract(g) - .5); float e = max(f.x, f.y); float m = smoothstep(.435, .46, e);
    gBase = mix(gBase * (.86 + .24 * hash21(floor(g))), c2, m); gMetal = mix(gMetal, .9, m); gRough = mix(gRough, .32, m); gBump = m * .5;
  } else if (pat == 11) { // khối phát sáng nhịp nhàng
    gEmit *= .82 + .18 * sin(uTime * 2.4 + vObj.y * 5.);
  }
  float hi = smoothstep(.12, .75, vCurv), lo = smoothstep(-.08, -.6, vCurv);
  gBase = mix(gBase, min(gBase * 1.5 + .035, vec3(1.)), hi * uEdge); gBase *= 1. - lo * .45 * uEdge;
  gRough = clamp(gRough - hi * .1 * uEdge + lo * .15, .04, 1.); gEdgeGlow = hi;
}
float bayer(vec2 c){ ivec2 q = ivec2(mod(c, 4.)); int i = q.x + q.y * 4; int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i]) + .5) / 16.; }
`;
// Đạo cụ cao đứng chắn giữa ống kính và bàn cờ thì tan dần theo lưới chấm.
const NEAR = 'if (uScenery > .5) { float nk = mix(1., smoothstep(uNear - .7, uNear + .7, length(vWorld - cameraPosition)), smoothstep(.1, .8, vWorld.y)); if (nk < 1. && nk <= bayer(gl_FragCoord.xy)) discard; }';
const FRAG_DISCARD = /* glsl */`
surface();
float fxEdge = 0.;
if (uFade < 1.) { if (uFade <= bayer(gl_FragCoord.xy)) discard; }
${NEAR}
if (uCutOn != 0.) { float d = dot(uCut.xyz, vObj) + uCut.w * sin(dot(vObj, vec3(17., 9., 13.))); if (d < uSlab.x || d > uSlab.y) discard; fxEdge += smoothstep(.06, .0, min(d - uSlab.x, uSlab.y - d)) * uCutOn; }
float dissolveGlow = 0.;
if (uDissolve > 0.) {
  float n = fbm(vObj * 6.5) * .62 + .2 * vnoise(vObj * 26.) + dot(uDissolveDir.xyz, vObj) * uDissolveDir.w;
  float t = uDissolve * 1.35 - .18; if (n < t) discard; dissolveGlow = 1. - smoothstep(0., uDissolveSoft, n - t);
}
diffuseColor.rgb = gBase;
`;

export function createPieceMaterial({ palette, style = 'pbr', rim = '#ffffff', rimPower = 0.5, edge = 0.6, ao = 1, high = true, ink = '#101018', prop = false, shards = false }) {
  const Base = high && style === 'pbr' ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const mat = new Base({ roughness: 0.6, metalness: 0 });
  if (Base === THREE.MeshPhysicalMaterial) { mat.clearcoat = 1; mat.clearcoatRoughness = 0.12; }
  const rc = new THREE.Color(rim);
  mat.fx = {
    uDissolve: { value: 0 }, uDissolveSoft: { value: 0.09 }, uDissolveColor: { value: new THREE.Color(4, 1.6, 0.3) }, uDissolveDir: { value: new THREE.Vector4(0, 0, 0, 0) },
    uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uFade: { value: 1 },
    uCut: { value: new THREE.Vector4(0, 1, 0, 0) }, uCutOn: { value: 0 }, uSlab: { value: new THREE.Vector2(-9, 9) }, uCutColor: { value: new THREE.Color(0, 0, 0) },
    uShard: { value: new THREE.Vector4(0, 9, 0, 0) }, uShardAt: { value: new THREE.Vector4(0, 0.6, 0, 1) }, uShardPush: { value: new THREE.Vector4(0, 0, 0, 1) }, uInner: { value: new THREE.Vector4(1, 0.8, 0.5, 0) },
    uSelect: { value: new THREE.Vector4(1, 1, 1, 0) }, uSuck: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGlitch: { value: 0 }, uPuff: { value: 0 }, uWobble: { value: 0 },
    uRim: { value: new THREE.Vector4(rc.r, rc.g, rc.b, rimPower) }, uEdge: { value: edge }, uAoK: { value: ao },
    uInk: { value: new THREE.Color(ink) }, uGlowPulse: { value: 1 }, uScenery: { value: prop ? 1 : 0 },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, palette, mat.fx, globalUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${SHARD_VERT}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`)
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.)).xyz;');
    let f = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', FRAG_DISCARD)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (gBump != 0.) { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1); vec2 dh = vec2(dFdx(gBump), dFdy(gBump)) * .006; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(abs(det) * normal - clamp(g, -abs(det) * .8, abs(det) * .8)); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gGlow * gEmit * uGlowPulse;')
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat = gCoat;
        #endif`)
      .replace('#include <aomap_fragment>', `
        float aoV = mix(1., vAo, uAoK); vec3 aoC = aoBounce(aoV, diffuseColor.rgb);
        reflectedLight.indirectDiffuse *= aoC; reflectedLight.directDiffuse *= mix(vec3(1.), aoC, .55);
        reflectedLight.indirectSpecular *= mix(aoV * aoV, 1., .15); reflectedLight.directSpecular *= mix(aoV, 1., .5);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= mix(aoV * aoV, 1., .2);
        #endif`);
    const lighting = {
      pbr: '',
      toon: `
        vec3 alb = max(diffuseColor.rgb, vec3(.001)); float la = dot(alb, vec3(.333));
        float lit = dot(reflectedLight.directDiffuse, vec3(.333)) / la * mix(.55, 1., vAo);
        float up = .5 + .5 * normal.y; float tone = smoothstep(.16, .2, lit) * .5 + smoothstep(.52, .56, lit) * .5;
        vec2 hp = mat2(.7071, -.7071, .7071, .7071) * gl_FragCoord.xy / (5.5 * uPixel); vec2 hc = fract(hp) - .5;
        float shade = clamp(.62 - lit * 1.1, 0., 1.); float dotm = 1. - smoothstep(-.06, .06, length(hc) - sqrt(shade) * .62);
        vec3 shadowC = alb * mix(vec3(.36, .3, .55), vec3(.6), .25);
        vec3 toon = mix(shadowC, alb, .35 + .65 * tone); toon = mix(toon, toon * vec3(.55, .5, .72), dotm * (1. - tone) * .75);
        toon += alb * .16 * step(.78, up) * tone;
        float sp = dot(reflectedLight.directSpecular, vec3(.333)); toon += vec3(1.) * smoothstep(.35, .5, sp) * (1. - gRough) * .8;
        float fr = 1. - saturate(dot(normal, normalize(vViewPosition))); toon += uRim.rgb * uRim.w * smoothstep(.62, .68, fr) * (.35 + .65 * tone);
        toon *= mix(.72, 1., smoothstep(.2, .5, vAo)); outgoingLight = toon + totalEmissiveRadiance;`,
      holo: `
        float fr = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.2);
        float scan = .75 + .25 * sin(vWorld.y * 150. - uTime * 6.); float sweep = smoothstep(.94, 1., sin(vWorld.y * 2.2 - uTime * 1.5));
        vec3 neon = gGlow; outgoingLight = outgoingLight * .55 + neon * (fr * 1.5 + gEdgeGlow * 1.3 * uEdge + sweep * .35) * scan;`,
    }[style];
    f = f.replace('#include <opaque_fragment>', `
        ${lighting}
        ${style === 'pbr' ? `float rimF = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.2);
        outgoingLight += uRim.rgb * uRim.w * rimF * (.35 + .65 * saturate(normal.y * .5 + .6)) * mix(.4, 1., vAo);` : ''}
        outgoingLight += uSelect.rgb * uSelect.w * (.22 + .9 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.));
        outgoingLight = mix(outgoingLight, uFlash.rgb, uFlash.w);
        outgoingLight += uDissolveColor * dissolveGlow + uCutColor * fxEdge;
        #ifdef SHARDS
          outgoingLight = mix(outgoingLight, gBase * .55 + uInner.rgb * uInner.w, vIn * .8);
        #endif
        if (!gl_FrontFacing && (uCutOn != 0. || uDissolve > 0.)) outgoingLight = mix(gBase * .25, max(uCutColor, uDissolveColor * .35), .55);
        #include <opaque_fragment>`);
    sh.fragmentShader = f;
  };
  if (shards) { mat.defines = { ...mat.defines, SHARDS: 1 }; mat.side = THREE.DoubleSide; }
  mat.customProgramCacheKey = () => `piece-${style}-${high ? 1 : 0}-${shards ? 1 : 0}`;
  return mat;
}

// Vỏ viền mực cho phong cách truyện tranh: mặt sau phồng theo pháp tuyến.
export function createOutlineMaterial({ color = '#0c0a14', width = 0.012, fx = null } = {}) {
  const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  const u = fx ?? { uFade: { value: 1 }, uDissolve: { value: 0 }, uDissolveDir: { value: new THREE.Vector4() }, uCut: { value: new THREE.Vector4() }, uSlab: { value: new THREE.Vector2(-9, 9) }, uCutOn: { value: 0 }, uPuff: { value: 0 }, uSuck: { value: new THREE.Vector4() }, uGlitch: { value: 0 }, uWobble: { value: 0 }, uScenery: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, globalUniforms, { uWidth: { value: width } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}\nuniform float uWidth;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`)
      .replace('#include <project_vertex>', `
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 nv = normalize(normalMatrix * normal);
        mvPosition.xyz += nv * uWidth * clamp(-mvPosition.z * .11, .6, 1.6); gl_Position = projectionMatrix * mvPosition; vWorld = (modelMatrix * vec4(transformed, 1.)).xyz;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj, vWorld; uniform float uFade, uDissolve, uCutOn, uNear, uScenery; uniform vec2 uSlab; uniform vec4 uCut, uDissolveDir;\n${NOISE}\nfloat bayer(vec2 c){ ivec2 q = ivec2(mod(c, 4.)); int i = q.x + q.y * 4; int m[16] = int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5); return (float(m[i]) + .5) / 16.; }`)
      .replace('#include <color_fragment>', `
        if (uFade < 1. && uFade <= bayer(gl_FragCoord.xy)) discard;
        ${NEAR}
        if (uCutOn != 0.) { float d = dot(uCut.xyz, vObj) + uCut.w * sin(dot(vObj, vec3(17., 9., 13.))); if (d < uSlab.x || d > uSlab.y) discard; }
        if (uDissolve > 0.) { float n = fbm(vObj * 6.5) * .62 + .2 * vnoise(vObj * 26.) + dot(uDissolveDir.xyz, vObj) * uDissolveDir.w; if (n < uDissolve * 1.35 - .18) discard; }`);
  };
  mat.customProgramCacheKey = () => 'piece-outline';
  return mat;
}
