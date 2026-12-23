// Vật trên bàn của chế độ Thỉnh Kinh: cổng đích ở hàng 8, hào quang của Đường Tăng, mây của Ngộ Không,
// dải báo gọi yêu ở hàng 7 và ô phân thân sắp hiện. Hiện được trên mọi bối cảnh.
import * as THREE from '../../../vendor/three.js';
import { globalUniforms } from '../piece-material.js';
import { squarePos } from '../pieces.js';
import { DROP_RANK, RULES } from '../../modes/tayduky.js';

const { sin, cos, PI } = Math;
const VERT = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const NOISE = 'float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }';
const HEAD = 'varying vec2 vU; uniform float uTime, uK, uDim; uniform vec3 uA;';
// Hàng 8: khung vàng từng ô, ánh sáng chạy ngang. uK = càng gần đích càng sáng.
const GOAL = `${HEAD} void main(){ vec2 c = vec2(fract(vU.x * 8.), vU.y) - .5; vec2 a = abs(c); float e = max(a.x, a.y); float w = fwidth(vU.y) * 1.3;
  float frame = smoothstep(.40 - w, .40, e) * (1. - smoothstep(.45, .45 + w, e)); float rim = smoothstep(.37 - w, .37, e) * (1. - smoothstep(.48, .48 + w, e));
  float run = pow(.5 + .5 * sin(vU.x * 14. - uTime * 1.7), 3.); float al = frame * (.55 + .35 * uK) + rim * .28 + (.05 + .16 * uK) * (.45 + .55 * run);
  gl_FragColor = vec4(mix(vec3(.05, .03, .01), uA * (1.1 + 1.1 * uK), clamp(frame + run * .8 * (1. - rim), 0., 1.)), clamp(al, 0., 1.) * uDim); }`;
const GATE = `${HEAD} ${NOISE} void main(){ float b = pow(1. - vU.y, 2.); float n = ns(vec2(vU.x * 26., vU.y * 3. - uTime * .7)); float s = smoothstep(0., .06, vU.x) * smoothstep(1., .94, vU.x); gl_FragColor = vec4(uA * b * (.35 + .65 * n) * (.16 + .8 * uK) * s * uDim, 1.); }`;
// Hàng 7: khói tím dâng lên khi sắp tới lượt gọi yêu.
const WARN = `${HEAD} ${NOISE} void main(){ float n = ns(vec2(vU.x * 18. + uTime * .5, vU.y * 2.5 - uTime * .6)) * ns(vec2(vU.x * 9. - uTime * .3, vU.y * 2. + uTime * .2)); float m = smoothstep(0., .22, vU.y) * smoothstep(1., .78, vU.y) * smoothstep(0., .03, vU.x) * smoothstep(1., .97, vU.x); gl_FragColor = vec4(uA, clamp(n * 2.2 * m * uK, 0., .7) * uDim); }`;
const DISC = `${HEAD} void main(){ vec2 c = vU * 2. - 1.; float r = length(c); float t = atan(c.y, c.x); float w = fwidth(r) * 1.2;
  float ring = smoothstep(.70 - w, .70, r) * (1. - smoothstep(.78, .78 + w, r)); float ray = (.5 + .5 * cos(t * 16. + uTime * .5)) * smoothstep(1., .8, r) * step(.78, r); float in1 = (1. - smoothstep(.2, .72, r)) * .22;
  float al = ring + ray * .55 + in1; gl_FragColor = vec4(uA * (.9 + .9 * ring), clamp(al, 0., 1.) * uK * uDim); }`;
const SWIRL = `${HEAD} ${NOISE} void main(){ vec2 c = vU * 2. - 1.; float r = length(c); float t = atan(c.y, c.x); float n = ns(vec2(t * 2.2 + uTime * .8 + r * 3., r * 6.)) * .6 + .4; float band = smoothstep(.52, .7, r) * (1. - smoothstep(.8, .99, r)); gl_FragColor = vec4(uA * (.85 + .4 * n), clamp(band * n * 1.25, 0., 1.) * uK * uDim); }`;
const RING = `${HEAD} void main(){ vec2 c = vU * 2. - 1.; float r = length(c); float w = fwidth(r) * 1.3; float t = fract(atan(c.y, c.x) / 6.2832 * 8. + uTime * .25); float o = smoothstep(.76 - w, .76, r) * (1. - smoothstep(.86, .86 + w, r)) * step(t, .62); float p = .5 + .5 * sin(uTime * 4.); gl_FragColor = vec4(uA * 1.3, clamp(o + (1. - smoothstep(0., .8, r)) * .3 * p, 0., 1.) * uK * uDim); }`;

// dest: hàng đích, tính từ 0. Để null thì không vẽ cổng đích.
export function create(stage, { active = () => false, dest = RULES.dest } = {}) {
  const group = new THREE.Group(); const dim = { value: 1 }; const { uTime } = globalUniforms;
  const mesh = (geo, fragmentShader, color, order, add = false) => {
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uTime, uDim: dim, uK: { value: 0 }, uA: { value: new THREE.Color(color) } }, vertexShader: VERT, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...(add ? { blending: THREE.AdditiveBlending } : { polygonOffset: true, polygonOffsetFactor: -3 }) }));
    m.renderOrder = order; m.frustumCulled = false; group.add(m); return m;
  };
  const floor = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-PI / 2); const K = (m) => m.material.uniforms.uK;
  const goal = mesh(floor(8, 1), GOAL, '#ffc83a', 2); goal.position.set(0, 0.016, 3.5 - (dest ?? 0));
  const gate = mesh(new THREE.PlaneGeometry(8, 1.1).translate(0, 0.55, 0), GATE, '#ffcf5a', 6, true); gate.position.set(0, 0.02, dest ? 3 - dest : 4); goal.visible = gate.visible = dest !== null;
  const warn = mesh(floor(8, 1), WARN, '#9a3cff', 2); warn.position.set(0, 0.018, 3.5 - DROP_RANK);
  const halo = mesh(new THREE.PlaneGeometry(1.15, 1.15), DISC, '#ffd257', 7); const base = mesh(floor(1.02, 1.02), DISC, '#ffbf2e', 3);
  const swirl = mesh(floor(1.16, 1.16), SWIRL, '#e6f4ff', 3); const spot = mesh(floor(0.96, 0.96), RING, '#ffd257', 3);
  // Mỗi lượt cưỡi mây là một cụm mây nhỏ bay quanh Ngộ Không.
  const puffs = [[0, 0, 0, 1], [0.115, -0.02, 0.01, 0.72], [-0.115, -0.025, 0, 0.66], [0.025, 0.06, -0.025, 0.7]]; const n = RULES.clouds * puffs.length;
  const sky = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 2), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#bcd8ff', emissiveIntensity: 0.45, roughness: 1 }), n); sky.frustumCulled = false; group.add(sky);
  stage.root.add(group); const M = new THREE.Matrix4(); const V = new THREE.Vector3(); const size = new Float32Array(RULES.clouds); let S = null; let king = null; let monkey = null; let hold = 0;
  const alive = (p) => p && stage.pieces.includes(p) && !p.gone; const find = (sq, type) => { const p = stage.pieceAt(sq); return p && p.type === type && p.color === 0 ? p : null; };
  const api = {
    group,
    sync(state) { S = state; king = find(state.king, 6); monkey = state.monkey >= 0 ? find(state.monkey, 5) : null; if (state.cloneAt >= 0) { const [x, z] = squarePos(state.cloneAt); spot.position.set(x, 0.02, z); } },
    play(e) { if (e.t === 'win') hold = 2.2; else if (e.t === 'step') hold = Math.max(hold, 0.35); },
    update(_, time, dt) {
      if (!S) return; const k = 1 - Math.exp(-dt * 7); if (hold > 0) hold -= dt; const near = 1 - S.steps / 7;
      const to = (m, v) => { const u = K(m); u.value += (v - u.value) * k; }; const g = hold > 0 ? 1.6 : 0.15 + near * near * 0.85; to(goal, g); to(gate, g);
      to(warn, S.dropDue ? 1 : S.next && S.next <= 3 ? 0.55 : 0); to(spot, S.clone ? 1 : 0); dim.value += ((active() ? 0 : 1) - dim.value) * k;
      if (!alive(king)) king = find(S.king, 6); if (!alive(monkey)) monkey = S.monkey >= 0 ? find(S.monkey, 5) : null;
      to(halo, king ? 1 : 0); to(base, king ? 0.75 : 0); to(swirl, monkey ? 1 : 0);
      if (king) { const p = king.group.position; V.copy(stage.camera.position).sub(p).normalize(); halo.position.set(p.x - V.x * 0.3, p.y + king.height * 0.86 - V.y * 0.3, p.z - V.z * 0.3); halo.quaternion.copy(stage.camera.quaternion); base.position.set(p.x, 0.02, p.z); }
      if (monkey) { const p = monkey.group.position; swirl.position.set(p.x, 0.022 + p.y * 0.9, p.z); sky.position.copy(p); }
      for (let c = 0; c < RULES.clouds; c++) {
        size[c] += ((monkey && c < S.clouds ? 1 : 0) - size[c]) * k; const a = time * 0.7 + (c * 2 * PI) / RULES.clouds; const r = 0.54; const y = 0.34 + 0.05 * sin(time * 1.6 + c * 2);
        puffs.forEach(([x, py, z, s], i) => { const q = size[c] * dim.value; const ca = cos(a), sa = sin(a); M.makeScale(s * q, s * q * 0.8, s * q); M.setPosition(sa * r + (x * ca + z * sa) * q, y + py * q, ca * r + (z * ca - x * sa) * q); sky.setMatrixAt(c * puffs.length + i, M); });
      }
      sky.instanceMatrix.needsUpdate = true; sky.visible = dim.value > 0.02 && size.some((s) => s > 0.01);
    },
    dispose() { const i = stage.systems.indexOf(api); if (i >= 0) stage.systems.splice(i, 1); group.removeFromParent(); group.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); m.dispose?.(); }); },
  };
  stage.systems.push(api); return api;
}
