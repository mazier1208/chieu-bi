// Trạm năng lượng của chế độ Giữ Thành Phố: khung sáng trên ô và màn sáng thấp quanh ô. Hiện được trên mọi bối cảnh.
import * as THREE from '../../../vendor/three.js';
import { globalUniforms } from '../piece-material.js';
import { squarePos } from '../pieces.js';
import { SETS } from '../sets.js';
import { CLUSTERS } from '../../modes/sieuanhhung.js';

const FREE = new THREE.Color('#ffcf3f');
const REST = new THREE.Color('#93a4c8');
const WIN = 1.6;
const VERT = `attribute vec3 aCol; attribute vec4 aSt; varying vec3 vC; varying vec4 vS; varying vec3 vP; void main(){ vC = aCol; vS = aSt; vP = position; vec3 p = position; p.y *= HIGH; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.); }`;
// aSt: x = đang sáng, y = sắp sáng, z = chớp, w = có quân đứng
const FLOOR = `varying vec3 vC, vP; varying vec4 vS; uniform float uTime, uDimmed; void main(){
  vec2 c = vP.xz; vec2 a = abs(c); float e = max(a.x, a.y); float n = min(a.x, a.y); float w = fwidth(e) * 1.2;
  float frame = smoothstep(.385 - w, .385, e) * (1. - smoothstep(.45, .45 + w, e)); float corner = frame * smoothstep(.2 - w, .2, n);
  float run = .5 + .5 * sin(atan(c.y, c.x) * 4. - uTime * 2.6); float blink = .5 + .5 * sin(uTime * 7.);
  float lit = frame * (.75 + .25 * run) + smoothstep(.1, .5, e) * (1. - smoothstep(.45, .47, e)) * (.14 + .12 * vS.w);
  float al = max(lit * vS.x, corner * (1. - vS.x) * mix(.34, .35 + .65 * blink, vS.y)); al = min(1., al + vS.z * (1. - smoothstep(.3, .5, e)) * .6);
  vec3 col = mix(vC, vec3(1., .74, .3), vS.y * (1. - vS.x)); 
  // Viền tối hai bên khung để trạm nổi rõ cả trên ô màu sáng.
  float rim = (smoothstep(.355 - w, .355, e) * (1. - smoothstep(.385 - w, .385, e)) + smoothstep(.45, .45 + w, e) * (1. - smoothstep(.475, .475 + w, e))) * vS.x * .7;
  gl_FragColor = vec4(mix(col * (1. + .7 * vS.x + 1.6 * vS.z), vec3(.02, .025, .06), rim * (1. - al)), max(al, rim) * uDimmed); }`;
const WALL = `varying vec3 vC, vP; varying vec4 vS; uniform float uTime, uDimmed; void main(){ float h = clamp(vP.y, 0., 1.); float s = .8 + .2 * sin(uTime * 2.2 + (vP.x + vP.z) * 9. - h * 6.); gl_FragColor = vec4(vC * pow(1. - h, 2.2) * vS.x * (.2 + .34 * vS.w + 1.5 * vS.z) * s * uDimmed, 1.); }`;

export function create(stage, { active = () => false } = {}) {
  const cells = CLUSTERS.flatMap((c, k) => c.squares.map((sq) => ({ sq, k, on: 0, soon: 0, flash: 0, held: 0, color: FREE.clone(), goal: { on: 0, soon: 0, held: 0, color: FREE.clone() } })));
  const group = new THREE.Group(); const uniforms = { ...globalUniforms, uDimmed: { value: 1 } }; const n = cells.length;
  const col = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); const st = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); const M = new THREE.Matrix4();
  const make = (geo, fragmentShader, high, extra) => {
    geo.setAttribute('aCol', col); geo.setAttribute('aSt', st);
    const m = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT.replace('HIGH', high), fragmentShader, transparent: true, depthWrite: false, ...extra }), n);
    cells.forEach((c, i) => { const [x, z] = squarePos(c.sq); M.makeTranslation(x, 0.016, z); m.setMatrixAt(i, M); }); m.frustumCulled = false; group.add(m); return m;
  };
  make(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), FLOOR, '1.', { polygonOffset: true, polygonOffsetFactor: -3 }).renderOrder = 2;
  const box = new THREE.CylinderGeometry(0.66, 0.6, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);
  make(box, WALL, '(.28 + .34 * aSt.w + 2.6 * aSt.z)', { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }).renderOrder = 6;
  stage.root.add(group); let hold = 0; let holdColor = null;
  const hue = (side) => new THREE.Color((SETS[stage.theme?.set] ?? SETS.sieuanhhung).fx[side]);
  const api = {
    group,
    // state: kết quả state() của ván, at(sq) → quân trên ô
    sync(state, at) { for (const c of cells) { const p = at(c.sq); const g = c.goal; g.on = c.k === state.lit ? 1 : 0; g.soon = c.k === state.next && state.left <= 3 ? 1 : 0; g.held = p && g.on ? 1 : 0; g.color.copy(!g.on ? REST : p ? hue(p.color) : FREE); } },
    play(e) {
      if (e.t === 'score' && e.why === 'hold') { for (const c of cells) if (c.goal.held && c.goal.color.equals(hue(e.side))) c.flash = 0.7; }
      else if (e.t === 'swap') { for (const c of cells) if (c.k === e.lit) c.flash = 1; }
      else if (e.t === 'win') { hold = WIN; holdColor = hue(e.side); for (const c of cells) c.flash = 1.3; }
    },
    update(_, __, dt) {
      const k = 1 - Math.exp(-dt * 7); if (hold > 0) hold -= dt;
      cells.forEach((c, i) => {
        const g = c.goal; const on = hold > 0 ? 1 : g.on; c.on += (on - c.on) * k; c.soon += (g.soon - c.soon) * k; c.held += (g.held - c.held) * k; c.flash = hold > 0 ? c.flash : Math.max(0, c.flash - dt * 1.1); c.color.lerp(hold > 0 ? holdColor : g.color, k);
        col.setXYZ(i, c.color.r, c.color.g, c.color.b); st.setXYZW(i, c.on, c.soon, c.flash * c.flash, c.held);
      });
      col.needsUpdate = st.needsUpdate = true; const u = uniforms.uDimmed; u.value += ((active() ? 0.3 : 1) - u.value) * k; // nhường sân cho màn kết liễu
    },
    dispose() { const i = stage.systems.indexOf(api); if (i >= 0) stage.systems.splice(i, 1); group.removeFromParent(); group.traverse((m) => { m.geometry?.dispose(); m.material?.dispose(); m.dispose?.(); }); },
  };
  stage.systems.push(api); return api;
}
