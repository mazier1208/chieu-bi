// Đồ nghề chung để dựng bối cảnh: bầu trời, hạt bay trong không khí, ánh sáng môi trường.
import * as THREE from '../../../vendor/three.js';
import { NOISE } from '../glsl.js';
import { globalUniforms } from '../piece-material.js';

export { THREE, NOISE, globalUniforms };

// frag phải định nghĩa: vec3 sky(vec3 d)
export function skyMesh(frag, uniforms = {}, radius = 180) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ...globalUniforms, ...uniforms },
    vertexShader: 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 0.)).xyz; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(vD, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uTime;\n${NOISE}\n${frag}\nvoid main(){ gl_FragColor = vec4(sky(normalize(vD)), 1.); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), mat);
  m.frustumCulled = false;
  m.renderOrder = -100;
  return m;
}

// Môi trường phản chiếu: bầu trời + các tấm đèn. panels: [màu, cường độ, vị trí, kích thước]
export function envTexture(renderer, sky, panels = [], blur = 0.03) {
  const s = new THREE.Scene();
  if (sky) { const c = sky.clone(); c.material = sky.material; c.renderOrder = -1; s.add(c); }
  for (const [color, power, p, size] of panels) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...p);
    m.lookAt(0, 0, 0);
    s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer);
  const rt = g.fromScene(s, blur, 0.1, 400);
  g.dispose();
  return rt;
}

const MOTE_SHAPES = {
  dust: 'float d = length(v); a = smoothstep(1., 0., d); a *= a * .7;',
  petal: 'vec2 q = v * vec2(1.25, 1.); q.x /= .55 + .45 * smoothstep(-1., .6, q.y); float d = length(q); a = smoothstep(1., .9, d); c *= .75 + .35 * smoothstep(.8, -.6, v.y); c = mix(c, c * .6, smoothstep(.09, 0., abs(v.x)) * .4);',
  ember: 'float d = length(v); a = exp(-d * d * 5.); c *= 1. + 2.5 * exp(-d * d * 22.);',
  pixel: 'a = 1.;',
  star: 'float an = atan(v.x, v.y); float r = length(v); float w = 1.2566371; float q = abs(mod(an + w * .5, w) - w * .5); vec2 e = r * vec2(sin(q), cos(q)); float k = e.x * .81 + e.y * .5878 * .72; a = 1. - smoothstep(.42, .455, k); float o = 1. - smoothstep(.29, .325, k); c = mix(vec3(.05, .03, .09), c, o);',
  line: 'a = smoothstep(1., .2, abs(v.x) * 5.) * smoothstep(1., .3, abs(v.y));',
  leaf: 'vec2 q = v; q.x *= 2.1 / (1.02 - q.y * q.y * .95); a = 1. - smoothstep(.85, 1., abs(q.x)); a *= step(abs(v.y), .98); c *= .8 + .3 * step(0., v.x);',
};
// Hạt trôi lơ lửng, chuyển động tính hoàn toàn trên GPU.
export function motes({ count = 80, box = [16, 8, 16], center = [0, 3, 0], size = [0.03, 0.08], colors = ['#ffffff'], shape = 'dust', vel = [0, -0.2, 0], sway = 0.6, tumble = 0, glow = 1, opacity = 1, blending = 'add', flicker = 0, seed = 1, hollow = 0 }) {
  const g = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(2, 2);
  g.index = base.index;
  g.setAttribute('position', base.attributes.position);
  const a = new Float32Array(count * 4);
  const c = new Float32Array(count * 4);
  let s = seed * 9301 + 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    a.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    col.set(colors[Math.floor(rnd() * colors.length)]).multiplyScalar(glow);
    c.set([col.r, col.g, col.b, size[0] + (size[1] - size[0]) * rnd()], i * 4);
  }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 4));
  g.instanceCount = count;
  const add = blending === 'add';
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...globalUniforms, uBox: { value: new THREE.Vector3(...box) }, uCenter: { value: new THREE.Vector3(...center) }, uVel: { value: new THREE.Vector3(...vel) }, uK: { value: new THREE.Vector4(sway, tumble, opacity, flicker) }, uHollow: { value: hollow } },
    vertexShader: `attribute vec4 aA, aC; varying vec2 v; varying vec4 vC; uniform float uTime; uniform vec3 uBox, uCenter, uVel; uniform vec4 uK; uniform float uHollow;
      void main(){ v = position.xy; float t = uTime * (.7 + aA.w * .6); vec3 p = fract(aA.xyz + uVel * t / uBox) - .5; float edge = smoothstep(.5, .42, max(max(abs(p.x), abs(p.y)), abs(p.z)));
        p = p * uBox + uCenter; p += vec3(sin(t * .9 + aA.w * 40.), sin(t * .6 + aA.x * 30.) * .4, cos(t * .7 + aA.y * 40.)) * uK.x;
        vec3 q = vec3(position.xy * aC.w, 0.); vec4 mv;
        if (uK.y > 0.) { float r = t * uK.y * (1. + aA.x) + aA.z * 6.28; float r2 = r * .7 + aA.y * 6.28; q.yz = mat2(cos(r), sin(r), -sin(r), cos(r)) * q.yz; q.xy = mat2(cos(r2), sin(r2), -sin(r2), cos(r2)) * q.xy; mv = viewMatrix * modelMatrix * vec4(p + q, 1.); }
        else { mv = viewMatrix * modelMatrix * vec4(p, 1.); mv.xyz += q; }
        vC = vec4(aC.rgb, edge * uK.z * smoothstep(uHollow * .8, uHollow + .01, length(p.xz)) * smoothstep(1. + min(aC.w, .3) * 4., 2.7 + min(aC.w, .3) * 9., -mv.z) * (1. - uK.w * (.5 + .5 * sin(t * 5. + aA.x * 50.)))); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec2 v; varying vec4 vC; void main(){ vec3 c = vC.rgb; float a = 1.; ${MOTE_SHAPES[shape]} a *= vC.a; if (a < .003) discard; gl_FragColor = vec4(c * a, a * ${add ? '0.' : '1.'}); }`,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

// Vầng sáng luôn quay về phía máy quay. lift: kéo độ sâu lại gần máy quay bấy nhiêu, để vầng sáng sát mặt nước hay mặt đất không bị cắt thành đường thẳng.
export function halos(list) {
  const g = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(2, 2);
  g.index = base.index;
  g.setAttribute('position', base.attributes.position);
  const a = new Float32Array(list.length * 4);
  const c = new Float32Array(list.length * 3);
  const l = new Float32Array(list.length);
  const col = new THREE.Color();
  list.forEach(({ p, r, color, k = 1, lift = 0 }, i) => { a.set([...p, r], i * 4); l[i] = lift; col.set(color).multiplyScalar(k); c.set([col.r, col.g, col.b], i * 3); });
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(a, 4));
  g.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 3));
  g.setAttribute('aL', new THREE.InstancedBufferAttribute(l, 1));
  g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: globalUniforms,
    vertexShader: 'attribute vec4 aA; attribute vec3 aC; attribute float aL; varying vec2 v; varying vec3 c; uniform float uTime, uNear; void main(){ v = position.xy; c = aC * (.88 + .12 * sin(uTime * 3. + aA.x * 7. + aA.z * 3.)); vec4 mv = viewMatrix * modelMatrix * vec4(aA.xyz, 1.); c *= smoothstep(uNear - .7, uNear + .9, length(mv.xyz)); mv.xy += position.xy * aA.w; gl_Position = projectionMatrix * mv; if (aL > 0.) { vec4 q = projectionMatrix * vec4(mv.xyz * max(.2, 1. - aL / length(mv.xyz)), 1.); gl_Position.z = q.z / q.w * gl_Position.w; } }',
    fragmentShader: 'varying vec2 v; varying vec3 c; void main(){ float d = length(v); float a = max(0., 1. - d); gl_FragColor = vec4(c * a * a * a, 1.); }',
  }));
  m.frustumCulled = false;
  m.renderOrder = 4;
  return m;
}

// Tấm phẳng dùng shader riêng (mặt nước, lưới neon...).
export function shaderPlane(size, y, frag, uniforms = {}, { transparent = false } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent, uniforms: { ...globalUniforms, ...uniforms },
    vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vP; uniform float uTime;\n${NOISE}\n${frag}`,
  }));
  m.position.y = y;
  return m;
}
