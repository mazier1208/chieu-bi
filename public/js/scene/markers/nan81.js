// Vật trên bàn của chế độ 81 nạn: hào quang và cổng đích mượn của Thỉnh Kinh, thêm nhãn tên và vật riêng của từng màn
// (núi đá và lá bùa, sông, bè, vành đá, ranh giới, lửa, dây trói, tay áo, rừng cây và sương, cây nhân sâm, cũi, giếng).
import * as THREE from '../../../vendor/three.js';
import { globalUniforms } from '../piece-material.js';
import { squarePos } from '../pieces.js';
import { parseSquare } from '../../chess/core.js';
import { seeded } from '../builder.js';
import * as journey from './tayduky.js';

const BURST = 1.5;
// Khối đá xếp quanh ô: [x, z, bán kính, độ cao]. Phía sau cao hơn, chừa mặt trước để thấy Ngộ Không.
const ROCKS = [[-0.36, -0.22, 0.3, 0.34], [0.36, -0.2, 0.31, 0.36], [0, -0.36, 0.34, 0.55], [-0.2, -0.36, 0.27, 0.92], [0.22, -0.34, 0.26, 0.86], [0.02, -0.4, 0.22, 1.24], [-0.39, 0.16, 0.24, 0.17], [0.39, 0.18, 0.23, 0.16], [-0.16, 0.36, 0.2, 0.12], [0.18, 0.37, 0.19, 0.11], [0.01, 0.4, 0.15, 0.08], [-0.4, -0.05, 0.22, 0.62], [0.41, -0.03, 0.21, 0.6]];
const PLAIN = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const NOISE = 'float hs(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + 1.), f.x), f.y); }';
// Mặt sông chảy sang phải, hai mép có bọt.
const WATER = `varying vec2 vU; uniform float uTime, uRows, uDim, uMud; ${NOISE} void main(){ vec2 p = vec2(vU.x * 8. - uTime * .55, vU.y * uRows); float a = ns(p * vec2(1.6, 4.) + ns(p * 3. + uTime * .3) * 1.4); float b = ns(p * vec2(3.4, 9.) - vec2(uTime * .5, 0.));
  float line = smoothstep(.62, .78, a * .6 + b * .5); float e = min(vU.y, 1. - vU.y) * uRows; float foam = smoothstep(.1 + .06 * b, .02, e); vec3 col = mix(vec3(.02, .2, .36), vec3(.07, .46, .62), a) + line * .35 + foam * .5; col = mix(col, mix(vec3(.16, .11, .05), vec3(.52, .4, .2), a) + line * .16 + foam * .3, uMud);
  vec2 c = abs(fract(vec2(vU.x * 8., vU.y * uRows)) - .5); float grid = smoothstep(.47, .5, max(c.x, c.y)); gl_FragColor = vec4(col + grid * .12, (.8 + foam * .15) * uDim); }`;
const RING = 'varying vec2 vU; uniform float uTime, uDim; uniform vec3 uA; void main(){ vec2 c = vU * 2. - 1.; float r = length(c); float w = fwidth(r) * 1.3; float o = smoothstep(.72 - w, .72, r) * (1. - smoothstep(.86, .86 + w, r)); gl_FragColor = vec4(uA * 1.3, clamp(o + (1. - smoothstep(0., .8, r)) * (.2 + .2 * sin(uTime * 4.)), 0., 1.) * uDim); }';
const LINE = 'varying vec2 vU; uniform float uTime, uDim; void main(){ float d = abs(vU.y - .5) * 2.; float run = .7 + .3 * sin(vU.x * 60. - uTime * 3.); gl_FragColor = vec4(1., .42, .2, pow(1. - d, 1.6) * run * uDim); }';

// Ngọn lửa đứng và nền than hồng của một ô đang cháy; ô sắp cháy chỉ có nền.
const FLAME = `varying vec2 vU; uniform float uTime, uDim; ${NOISE} void main(){ float x = vU.x * 2. - 1.; float n = ns(vec2(vU.x * 4., vU.y * 3. - uTime * 2.6)) * .6 + ns(vec2(vU.x * 9., vU.y * 6. - uTime * 4.)) * .4; float body = 1. - smoothstep(.25, 1., abs(x) + vU.y * .75 + (n - .5) * .9); vec3 col = mix(vec3(1.3, .22, .03), vec3(1.5, 1.1, .35), smoothstep(.2, .9, body)); gl_FragColor = vec4(col, body * smoothstep(0., .08, vU.y) * uDim); }`;
const EMBER = `varying vec2 vU; uniform float uTime, uDim, uHot; ${NOISE} void main(){ float n = ns(vU * 5. + vec2(uTime * .2, -uTime * .5)); vec2 c = abs(vU - .5); float e = 1. - smoothstep(.42, .5, max(c.x, c.y)); float a = uHot > .5 ? .5 + .45 * n : (.1 + .22 * n) * (.65 + .35 * sin(uTime * 4.)); gl_FragColor = vec4(mix(vec3(.55, .07, .01), vec3(1.2, .5, .08), n), a * e * uDim); }`;

// Nền ô của các màn từ chương 4. Mỗi kiểu là một đoạn tính màu c và độ mờ a; p là vị trí trong ô, từ -1 tới 1.
const TILES = {
  dark: 'float n = ns(vec2(vW.x * 1.6 - uTime * .35, vW.y * 4.) + ns(vW * 3.) * 1.2); c = mix(vec3(.01, .02, .04), vec3(.07, .16, .22), n) + smoothstep(.72, .8, n) * .18; a = .88;',
  water: 'float n = ns(vW * 4. + uTime * .5); c = mix(vec3(.02, .16, .3), vec3(.1, .5, .66), n) + smoothstep(.7, .85, n) * .4; a = 1. - smoothstep(.86 + .1 * ns(p * 5. + vW), 1., max(abs(p.x), abs(p.y)));',
  ice: 'float n = ns(vW * 2.2); float k = abs(ns(vW * 5. + 7.) - .5); c = mix(vec3(.55, .78, .92), vec3(.9, .97, 1.), n) + (1. - smoothstep(0., .03, k)) * .35; a = .78;',
  mud: 'float n = ns(vW * 3.) * .6 + ns(vW * 9.) * .4; c = mix(vec3(.22, .08, .02), vec3(.72, .3, .06), n) + smoothstep(.72, .8, n) * vec3(.3, .16, .05); a = .93;',
  web: 'float r = length(p); float t = atan(p.y, p.x); float ray = 1. - smoothstep(.0, .06 / max(r, .12), abs(fract(t * 1.27324) - .5) * 1.0); float w = r + .05 * cos(t * 8.); float ring = 1. - smoothstep(.0, .07, abs(fract(w * 4.) - .5)); c = vec3(.95, .97, 1.); a = max(ray * .75, ring * .8) * (1. - smoothstep(.86, .98, r));',
  dust: 'float n = ns(p * 3. + vW * 2. + uTime * .08) * .6 + ns(p * 8.) * .4; c = mix(vec3(.35, .32, .28), vec3(.74, .7, .62), n); a = smoothstep(.95, .35, length(p) + (n - .5) * .6) * .85;',
  light: 'float n = .85 + .15 * sin(uTime * 2. + vW.x * 3.); c = vec3(1.2, .92, .5) * n; a = .34 * (1. - smoothstep(.75, 1., max(abs(p.x), abs(p.y))));',
  hole: 'float r = length(p); float t = atan(p.y, p.x) + uTime * .8 + r * 3.; c = mix(vec3(.01, .0, .03), vec3(.6, .25, .9), smoothstep(.5, .82, r) * (.55 + .45 * sin(t * 3.))); a = 1. - smoothstep(.86, .92, r);',
  gate: 'float m = max(abs(p.x), abs(p.y)); c = mix(vec3(1., .7, .2), vec3(1.4, 1.1, .5), .5 + .5 * sin(uTime * 2. + vW.x * 2.)); a = smoothstep(.74, .8, m) * (1. - smoothstep(.93, .97, m)) + .16;',
  zone: 'float s = smoothstep(.42, .5, abs(fract((p.x + p.y) * 1.5 - uTime * .5) - .5)); c = vec3(1., .28, .2); a = .2 + .34 * s;',
  halo: 'float r = length(p); c = vec3(1.4, 1.05, .4); a = (1. - smoothstep(.2, .95, r)) * (.5 + .16 * sin(uTime * 3.)) + smoothstep(.76, .82, r) * (1. - smoothstep(.88, .94, r));',
};
const TILE_VS = 'varying vec2 vU; varying vec2 vW; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }';
const tileShader = (k) => `varying vec2 vU; varying vec2 vW; uniform float uTime, uDim; ${NOISE} void main(){ vec2 p = vU * 2. - 1.; vec3 c = vec3(1.); float a = 1.; ${TILES[k]} gl_FragColor = vec4(c, a * uDim); }`;

// Đá méo ngẫu nhiên nhưng luôn giống nhau với cùng hạt giống.
function boulder(s, r) {
  const geo = new THREE.IcosahedronGeometry(s, 1); const p = geo.attributes.position; const seen = new Map();
  for (let k = 0; k < p.count; k++) { const key = [p.getX(k), p.getY(k), p.getZ(k)].map((v) => v.toFixed(3)).join(); if (!seen.has(key)) seen.set(key, 0.82 + r() * 0.34); const f = seen.get(key); p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 1.12, p.getZ(k) * f); }
  geo.computeVertexNormals(); return geo;
}
function paper() {
  const c = document.createElement('canvas'); c.width = 96; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f6cf4a'; g.fillRect(0, 0, 96, 256); g.strokeStyle = '#b3261a'; g.lineWidth = 6; g.strokeRect(7, 7, 82, 242);
  g.fillStyle = '#b3261a'; g.font = "600 36px 'Noto Serif SC', 'Microsoft YaHei', 'PingFang SC', serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; [...'唵嘛呢叭咪吽'].forEach((x, i) => g.fillText(x, 48, 33 + i * 38));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Nhãn chữ luôn quay về phía người xem.
function tag(text, { bg = 'rgba(8, 32, 40, .86)', ink = '#fff3d6', line = '#e9bd62' } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d'); const font = "600 40px 'Be Vietnam Pro', system-ui, sans-serif"; g.font = font; const w = Math.max(64, Math.ceil(g.measureText(text).width) + 40); c.width = w; c.height = 64;
  g.font = font; g.fillStyle = bg; g.strokeStyle = line; g.lineWidth = 4; g.beginPath(); g.roundRect(3, 3, w - 6, 58, 28); g.fill(); g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 34);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.scale.set((0.27 * w) / 64, 0.27, 1); s.renderOrder = 30; return s;
}
const ISLES = ['Bồng Lai', 'Phương Trượng', 'Doanh Châu'];
const FACES = { hidden: ['?', { bg: 'rgba(70, 20, 90, .9)', line: '#d9a0ff' }], good: ['Vô tội', { bg: 'rgba(16, 84, 46, .92)', line: '#8ff0ae' }], bad: ['Lưu Hồng', { bg: 'rgba(130, 18, 18, .94)', line: '#ffb39e' }] };

export function create(stage, { active = () => false, level } = {}) {
  const { law, goal } = level; const base = journey.create(stage, { active, dest: goal.type === 'rank' ? goal.rank : null }); const group = new THREE.Group(); stage.root.add(group);
  const dim = { value: 1 }; const { uTime } = globalUniforms; const parts = []; let S = null; let time = 0; const own = []; const keep = (x) => { own.push(x); return x; };
  const cut = (geo, fragmentShader, extra = {}, order = 2) => { const m = new THREE.Mesh(geo, keep(new THREE.ShaderMaterial({ uniforms: { uTime, uDim: dim, ...extra }, vertexShader: PLAIN, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide }))); m.renderOrder = order; group.add(m); return m; };
  const flat = (w, d, fragmentShader, extra = {}, order = 2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), keep(new THREE.ShaderMaterial({ uniforms: { uTime, uDim: dim, ...extra }, vertexShader: PLAIN, fragmentShader, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))); m.renderOrder = order; group.add(m); return m; };
  const wet = law.river ?? law.weak; if (wet) { const n = wet.length; const m = flat(8, n, WATER, { uRows: { value: n }, uMud: { value: law.weak ? 1 : 0 } }, 1); m.position.set(0, 0.012, 3.5 - (wet[0] + wet[n - 1]) / 2); }
  if (law.border !== undefined) flat(8, 0.22, LINE).position.set(0, 0.02, 3 - law.border);
  if (law.pit) parts.push(rim(group, keep));
  if (law.drift) parts.push(raft(stage, group, keep, flat, goal));
  if (law.dive) parts.push(diver(stage));
  if (law.fog) parts.push(mist(stage, group, keep));
  if (law.blocks) parts.push(trees(stage, group, keep, law));
  if (law.cage) parts.push(cage(stage, group, keep));
  if (law.well) parts.push(pit(group, keep, law));
  if (level.own) parts.push(stuff(stage, group, keep, cut, flat, dim), ropes(stage, group, keep));
  if (law.sealed || law.peaks) parts.push(mountain(stage, group, keep));
  if (law.fire) parts.push(blaze(group, keep, cut, flat));
  if (law.friend) parts.push(planks(group, keep));
  if (law.statues || law.bones || law.twins) parts.push(ropes(stage, group, keep));
  if (law.invite || law.sleeve || law.weak || law.statues || law.isles || law.gourd || law.well) parts.push(rings(flat));
  // Bảng tên cắm ở ô, không theo quân nào.
  const signs = [...(law.isles ?? []).map((sq, i) => [sq, ISLES[i]]), ...(law.well ? [[law.well, 'Giếng']] : [])].map(([sq, text]) => { const el = tag(text, { bg: 'rgba(16, 60, 84, .9)', line: '#9fe3ff' }); const [x, z] = squarePos(parseSquare(sq)); el.position.set(x, 0.2, z + 0.34); el.scale.multiplyScalar(0.82); group.add(el); own.push(el.material.map, el.material); return el; });
  // Nhãn tên: tạo lại khi danh sách đổi, rồi bám theo quân đang đứng ở ô đó.
  let tags = []; let shown = ''; const drop = () => { for (const t of tags) { t.el.removeFromParent(); t.el.material.map.dispose(); t.el.material.dispose(); } tags = []; };
  const retag = () => {
    // Chữ thêm vào nhãn: vật đang mang, lớp cải trang, số mạng, dây trói.
    const own = new Map(S.names.map((x) => [x.sq, x.name])); const plus = (sq, text) => { if (sq >= 0 && sq < 120) own.set(sq, own.has(sq) ? `${own.get(sq)} · ${text}` : text); };
    if (S.robe !== undefined) plus(S.robe, 'Cà sa'); if (S.masked) plus(S.monkey, 'Thúy Lan'); if (S.lives) plus(S.target, `${S.lives} mạng`); if (S.lock) plus(S.target, 'đứng im'); if (!S.plus) for (const s of S.stuck ?? []) plus(s, S.chant ? 'đau đầu' : 'bị trói');
    for (const [s, text] of S.plus ?? []) plus(s, text);
    if (S.sealed && S.peaks) plus(S.monkey, `${S.peaks} ngọn núi`); if (S.carry >= 0) plus(S.carry, 'cõng vua');
    const list = [...[...own].map(([sq, text]) => ({ sq, text, look: sq === S.robe ? { bg: 'rgba(130, 18, 18, .94)', line: '#ffd257' } : undefined })), ...S.suspects.filter((x) => x.sq >= 0).map((x) => ({ sq: x.sq, text: FACES[x.face][0], look: FACES[x.face][1] }))]; const key = JSON.stringify(list); if (key === shown && tags.every((t) => stage.pieces.includes(t.p))) return; shown = key; drop();
    for (const x of list) { const p = stage.pieceAt(x.sq); if (!p) continue; const el = tag(x.text, x.look); group.add(el); tags.push({ el, p }); }
  };
  const api = {
    group,
    sync(state, at) { S = state; base.sync({ ...state, next: 0, monkey: state.sealed ? -1 : state.monkey }, at); for (const x of parts) x.sync?.(state); retag(); },
    play(e) { base.play(e); for (const x of parts) x.play?.(e); },
    update(sdt, t, dt) {
      time += dt; if (!S) return; dim.value += ((active() ? 0 : 1) - dim.value) * (1 - Math.exp(-dt * 8)); for (const el of signs) el.material.opacity = dim.value; for (const x of parts) x.update?.(dt, time);
      for (const { el, p } of tags) { el.visible = stage.pieces.includes(p) && !p.gone && p.group.visible; const g = p.group.position; el.position.set(g.x, g.y + p.rig.position.y + p.height + 0.2, g.z); el.material.opacity = dim.value; }
    },
    dispose() { drop(); base.dispose(); for (const x of parts) x.dispose?.(); const i = stage.systems.indexOf(api); if (i >= 0) stage.systems.splice(i, 1); group.removeFromParent(); group.traverse((m) => { m.geometry?.dispose(); m.dispose?.(); }); for (const x of own) x.dispose(); },
  };
  stage.systems.push(api); return api;
}

// Vành đá quanh hố: 28 ô ngoài, phía trước thấp để không che bàn.
function rim(group, keep) {
  const r = seeded(6); const mats = ['#857d71', '#6f675c', '#978d7e'].map((color) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.96, flatShading: true })));
  for (let s = 0; s < 120; s++) { if (s & 0x88) continue; const f = s & 7; const k = s >> 4; if (f > 0 && f < 7 && k > 0 && k < 7) continue; const [x, z] = squarePos(s); const tall = k === 7 ? 1.5 : k === 0 ? 0.55 : 0.95;
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(boulder(0.26 + r() * 0.13, r), mats[Math.floor(r() * 3)]); m.position.set(x + (r() - 0.5) * 0.5, 0.06 + r() * 0.12, z + (r() - 0.5) * 0.5); m.scale.y = tall * (0.8 + r() * 0.5); m.rotation.y = r() * 6; m.castShadow = m.receiveShadow = true; group.add(m); } }
  return {};
}
// Vật trên ô của các màn từ chương 4, vẽ theo danh sách cells và signs của tình hình ván.
function stuff(stage, group, keep, cut, flat, dim) {
  const pools = {}; const mats = {}; let S = null; let signs = []; let shown = ''; const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); const blade = keep(new THREE.MeshStandardMaterial({ color: '#e6eef5', metalness: 0.9, roughness: 0.25 })); const grip = keep(new THREE.MeshStandardMaterial({ color: '#ffb3c9', roughness: 0.6 })); const page = keep(new THREE.MeshStandardMaterial({ color: '#f5e3b3', roughness: 0.8 })); const wood = keep(new THREE.MeshStandardMaterial({ color: '#7b2f22', roughness: 0.7 })); const bamboo = keep(new THREE.MeshStandardMaterial({ color: '#d7b45a', roughness: 0.75 }));
  const mesh = (g, geo, m, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; g.add(o); return o; };
  // Mỗi kiểu vật: hàm dựng một bản, gốc ở tâm ô.
  const make = {
    ring: () => { const m = flat(0.94, 0.94, RING, { uA: { value: new THREE.Color('#ffd257') } }, 3); return { m, set: (c) => m.material.uniforms.uA.value.set(c.color ?? '#ffd257'), y: 0.024 }; },
    ember: () => ({ m: flat(1, 1, EMBER, { uHot: { value: 0 } }, 2), y: 0.018 }),
    fire: () => { const g = new THREE.Group(); group.add(g); const f = flat(1, 1, EMBER, { uHot: { value: 1 } }, 2); f.position.y = 0.018; g.add(f); [0.6, 2.2].forEach((r, i) => { const m = cut(new THREE.PlaneGeometry(0.92, 0.95).translate(0, 0.47, 0), FLAME, {}, 8); m.position.set(i ? 0.14 : -0.12, 0.01, i ? -0.12 : 0.14); m.rotation.y = r; g.add(m); }); return { m: g, y: 0 }; },
    knife: () => { const g = new THREE.Group(); group.add(g); for (let i = 0; i < 9; i++) mesh(g, new THREE.ConeGeometry(0.055, 0.42, 4), blade, ((i % 3) - 1) * 0.28, 0.21, (Math.floor(i / 3) - 1) * 0.28); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; mesh(g, new THREE.ConeGeometry(0.1, 0.22, 5), grip, Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42, 0, 0); } return { m: g, y: 0 }; },
    scroll: () => { const g = new THREE.Group(); group.add(g); mesh(g, new THREE.CylinderGeometry(0.11, 0.11, 0.5, 14), page, 0, 0.13, 0, 0, Math.PI / 2); for (const x of [-0.3, 0.3]) mesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), wood, x, 0.13, 0, 0, Math.PI / 2); return { m: g, y: 0, spin: true }; },
    basket: () => { const g = new THREE.Group(); group.add(g); for (const z of [-1, 1]) for (let i = 0; i < 2; i++) { mesh(g, new THREE.CylinderGeometry(0.035, 0.035, 2, 8), bamboo, 0, 0.1 + i * 0.22, z, 0, Math.PI / 2); mesh(g, new THREE.CylinderGeometry(0.035, 0.035, 2, 8), bamboo, z, 0.1 + i * 0.22, 0, Math.PI / 2); } for (let i = 0; i < 9; i++) for (const z of [-1, 1]) { mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), bamboo, -1 + i * 0.25, 0.2, z); mesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.42, 6), bamboo, z, 0.2, -1 + i * 0.25); } return { m: g, y: 0, dx: 0.5, dz: -0.5 }; },
    staff: () => { const g = new THREE.Group(); group.add(g); mesh(g, new THREE.CylinderGeometry(0.045, 0.045, 0.9, 10), wood, 0, 0.5, 0, 0, 0.35); for (const y of [0.08, 0.92]) mesh(g, new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10), bamboo, (0.5 - y) * 0.36, y, 0, 0, 0.35); return { m: g, y: 0, spin: true }; },
  };
  const tile = (k) => { mats[k] ??= keep(new THREE.ShaderMaterial({ uniforms: { uTime: globalUniforms.uTime, uDim: dim }, vertexShader: TILE_VS, fragmentShader: tileShader(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); const m = new THREE.Mesh(plane, mats[k]); m.renderOrder = 1; group.add(m); return { m, y: 0.014 }; };
  const clear = () => { for (const el of signs) { el.removeFromParent(); el.material.map.dispose(); el.material.dispose(); } signs = []; };
  return {
    sync(s) {
      S = s; const n = {}; let key = '';
      for (const c of s.cells ?? []) { const pool = (pools[c.look] ??= []); const i = (n[c.look] = (n[c.look] ?? 0) + 1) - 1; const x = (pool[i] ??= make[c.look] ? make[c.look]() : tile(c.look)); const [px, pz] = squarePos(c.sq); x.m.position.set(px + (x.dx ?? 0), x.y, pz + (x.dz ?? 0)); x.m.visible = true; x.set?.(c); key += c.look[0] + c.sq; }
      for (const k in pools) for (let i = n[k] ?? 0; i < pools[k].length; i++) pools[k][i].m.visible = false; if (key !== this.key) { this.key = key; stage.shadowDirty = true; }
      const want = JSON.stringify(s.signs ?? []); if (want === shown) return; shown = want; clear(); for (const { sq, text, tone } of s.signs ?? []) { const el = tag(text, tone === 'bad' ? { bg: 'rgba(130, 18, 18, .94)', line: '#ffb39e' } : tone === 'good' ? { bg: 'rgba(16, 84, 46, .92)', line: '#8ff0ae' } : { bg: 'rgba(16, 60, 84, .9)', line: '#9fe3ff' }); const [x, z] = squarePos(sq); el.position.set(x, 0.2, z + 0.34); el.scale.multiplyScalar(0.82); group.add(el); signs.push(el); }
    },
    update(dt, t) { for (const el of signs) el.material.opacity = dim.value; for (const k of ['scroll', 'staff']) for (const x of pools[k] ?? []) if (x.m.visible) { x.m.rotation.y = t * 0.9; x.m.position.y = 0.05 + Math.sin(t * 2) * 0.04; } const p = S?.sunk >= 0 && stage.pieceAt(S.sunk); if (p && !p.busy) p.rig.position.y = -0.62 + Math.sin(t * 1.6) * 0.03; else for (const q of stage.pieces) if (!q.busy && q.type === 6 && q.color === 0 && q.rig.position.y < -0.3) q.rig.position.y = 0; },
    dispose() { clear(); plane.dispose(); },
  };
}
// Lửa: 48 ô ở ba cột mỗi mép, ô nào cháy thì hiện, ô sắp cháy thì ửng đỏ.
function blaze(group, keep, cut, flat) {
  const cells = []; for (let s = 0; s < 120; s++) { const f = s & 7; if (s & 0x88 || Math.min(f, 7 - f) > 2) continue; const [x, z] = squarePos(s); const floor = flat(1, 1, EMBER, { uHot: { value: 0 } }, 2); floor.position.set(x, 0.016, z);
    const up = [0.6, 2.2].map((r, i) => { const m = cut(new THREE.PlaneGeometry(0.92, 0.95).translate(0, 0.47, 0), FLAME, {}, 8); m.position.set(x + (i ? 0.14 : -0.12), 0.01, z + (i ? -0.12 : 0.14)); m.rotation.y = r + s; return m; }); cells.push({ s, floor, up }); }
  return { sync(S) { const hot = new Set(S.fire); const soon = new Set(S.fireNext); for (const c of cells) { const on = hot.has(c.s); c.floor.visible = on || soon.has(c.s); c.floor.material.uniforms.uHot.value = on ? 1 : 0; for (const m of c.up) m.visible = on; } } };
}
// Sương rừng: hai lớp mây trên những ô không ai nhìn tới, và quân Đen khuất trong đó thì không vẽ.
const MIST = `varying vec2 vU; uniform float uTime, uK; uniform sampler2D uMask; ${NOISE} void main(){ float n = ns(vU * 7. + vec2(uTime * .12, uK * 3.)) * .6 + ns(vU * 15. - vec2(uTime * .17, uTime * .06)) * .4; float a = smoothstep(.25, .8, texture2D(uMask, vU).r + (n - .5) * .35); gl_FragColor = vec4(mix(vec3(.2, .27, .29), vec3(.62, .7, .7), n), a * (uK > .5 ? .34 + .3 * n : .78)); }`;
function mist(stage, group, keep) {
  const data = new Uint8Array(64); const mask = keep(new THREE.DataTexture(data, 8, 8, THREE.RedFormat)); mask.minFilter = mask.magFilter = THREE.LinearFilter; mask.unpackAlignment = 1; mask.needsUpdate = true; let S = null;
  for (const k of [0, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), keep(new THREE.ShaderMaterial({ uniforms: { uTime: globalUniforms.uTime, uMask: { value: mask }, uK: { value: k } }, vertexShader: PLAIN, fragmentShader: MIST, transparent: true, depthWrite: false }))); m.position.y = k ? 0.42 : 0.03; m.renderOrder = 4 + k * 4; group.add(m); }
  return {
    sync(s) { S = s; data.fill(0); for (const q of s.dark) data[(q >> 4) * 8 + (q & 7)] = 255; mask.needsUpdate = true; },
    update() { if (S) for (const p of stage.pieces) { const on = p.color === 0 || !S.unseen.includes(p.sq); if (p.group.visible !== on) { p.group.visible = on; stage.shadowDirty = true; } } },
    dispose() { for (const p of stage.pieces) p.group.visible = true; },
  };
}
// Cây chắn đường. Màn cây nhân sâm: cây trơ cành, cứu được thì ra lá và quả.
function trees(stage, group, keep, law) {
  const r = seeded(21); const mat = (color, more) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.95, flatShading: true, ...more })); const bark = mat(law.isles ? '#7d6a55' : '#5a4230'); const leaf = mat(law.isles ? '#58b04a' : '#2f5a3a'); const fruit = mat('#ffd9a0', { emissive: '#a5662a', emissiveIntensity: 0.5 }); const crown = new THREE.Group();
  const add = (geo, m, x, y, z, to = group) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  for (const name of law.blocks) {
    const [x, z] = squarePos(parseSquare(name));
    if (!law.isles) { add(new THREE.CylinderGeometry(0.07, 0.11, 0.4, 7), bark, x, 0.2, z); for (let i = 0; i < 3; i++) { const o = add(new THREE.ConeGeometry(0.4 - i * 0.1, 0.46, 8), leaf, x, 0.45 + i * 0.25, z); o.rotation.y = r() * 6; } continue; }
    add(new THREE.CylinderGeometry(0.08, 0.17, 0.75, 7), bark, x, 0.37, z);
    for (let i = 0; i < 7; i++) { const a = i * 0.9; const n = 0.34 + r() * 0.14; const o = add(new THREE.CylinderGeometry(0.015, 0.045, n, 5).translate(0, n / 2, 0), bark, x, 0.5 + (i % 3) * 0.12, z); o.rotation.set(Math.sin(a) * 0.95, 0, Math.cos(a) * 0.95); }
    for (let i = 0; i < 8; i++) { const a = i * 0.8; add(boulder(0.2 + r() * 0.07, r), leaf, x + Math.sin(a) * 0.25, 0.85 + (i % 3) * 0.13, z + Math.cos(a) * 0.25, crown); add(new THREE.SphereGeometry(0.05, 8, 6), fruit, x + Math.sin(a + 0.4) * 0.42, 0.78 + (i % 2) * 0.2, z + Math.cos(a + 0.4) * 0.42, crown); }
  }
  crown.visible = false; group.add(crown); return { sync(S) { if (crown.visible !== Boolean(S.healed)) { crown.visible = Boolean(S.healed); stage.shadowDirty = true; } } };
}
// Cũi gỗ quanh Đường Tăng hóa hổ.
function cage(stage, group, keep) {
  const wood = keep(new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.85 })); const box = new THREE.Group(); const add = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = true; box.add(m); };
  for (const y of [0.05, 1.12]) for (const s of [-0.42, 0.42]) { add(0.92, 0.07, 0.07, 0, y, s); add(0.07, 0.07, 0.92, s, y, 0); }
  for (let i = 0; i < 5; i++) { const v = -0.42 + i * 0.21; for (const s of [-0.42, 0.42]) { add(0.035, 1.08, 0.035, v, 0.58, s); if (i % 4) add(0.035, 1.08, 0.035, s, 0.58, v); } }
  group.add(box); return { update() { const k = stage.pieces.find((p) => p.type === 6 && p.color === 0); if (k) box.position.set(k.group.position.x, 0, k.group.position.z); } };
}
// Miệng giếng đá thấp, quân đứng lên được.
function pit(group, keep, law) {
  const r = seeded(26); const stone = keep(new THREE.MeshStandardMaterial({ color: '#8d877b', roughness: 0.95, flatShading: true })); const deep = keep(new THREE.MeshBasicMaterial({ color: '#06222e' })); const [x, z] = squarePos(parseSquare(law.well));
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; const m = new THREE.Mesh(boulder(0.11, r), stone); m.position.set(x + Math.cos(a) * 0.38, 0.05, z + Math.sin(a) * 0.38); m.castShadow = m.receiveShadow = true; group.add(m); }
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.33, 28).rotateX(-Math.PI / 2), deep); hole.position.set(x, 0.02, z); group.add(hole); return {};
}
// Ba ô bè người chơi đặt lên sông.
function planks(group, keep) {
  const wood = keep(new THREE.MeshStandardMaterial({ color: '#a8743f', roughness: 0.85 })); const skull = keep(new THREE.MeshStandardMaterial({ color: '#f1ead6', roughness: 0.7 }));
  const beds = [0, 1, 2].map(() => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.05, 0.135), wood); m.position.set(0, 0.03, -0.4 + i * 0.16); m.receiveShadow = true; g.add(m); } for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skull); m.position.set(x, 0.08, z); g.add(m); } g.visible = false; group.add(g); return g; });
  return { sync(S) { beds.forEach((g, i) => { g.visible = i < S.rafts.length; if (g.visible) { const [x, z] = squarePos(S.rafts[i]); g.position.set(x, 0.01, z); } }); } };
}
// Dây trói quanh quân đã sa bẫy.
function ropes(stage, group, keep) {
  const mat = keep(new THREE.MeshStandardMaterial({ color: '#e0b36a', roughness: 0.8 })); const pool = Array.from({ length: 8 }, () => { const g = new THREE.Group(); [0.3, 0.42, 0.54].forEach((y, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.31 - i * 0.02, 0.028, 8, 28).rotateX(Math.PI / 2 + (i - 1) * 0.16), mat); m.position.y = y; m.castShadow = true; g.add(m); }); g.visible = false; group.add(g); return g; }); let S = null;
  return { sync(s) { S = s; }, update() { pool.forEach((g, i) => { const p = i < (S?.stuck.length ?? 0) && stage.pieceAt(S.stuck[i]); g.visible = Boolean(p); if (p) g.position.copy(p.group.position); }); } };
}
// Vòng sáng báo ô: ô mời Linh Cát, quân sắp bị tay áo hút, quân sắp chìm, bốn người đẹp.
function rings(flat) {
  const pool = Array.from({ length: 8 }, () => flat(0.94, 0.94, RING, { uA: { value: new THREE.Color('#ffd257') } }, 3));
  return { sync(S) { const at = [...(S.invite >= 0 ? [[S.invite, '#ffd257']] : []), ...(S.top >= 0 ? [[S.top, S.sleeveIn === 1 ? '#ff5a4a' : '#c79bff']] : []), ...(S.isles ?? []).map((x) => [x.sq, x.done ? '#6dff9a' : '#7fd0ff']), ...(S.callIn === 0 ? S.called.map((s) => [s, '#ff5a4a']) : []), ...(S.well >= 0 ? [[S.well, '#7fd0ff']] : []), ...(S.wet ?? []).map((s) => [s, '#ff5a4a']), ...(S.statues ?? []).map((s) => [s, '#ff8fd0'])]; pool.forEach((m, i) => { m.visible = i < at.length; if (!m.visible) return; const [x, z] = squarePos(at[i][0]); m.position.set(x, 0.024, z); m.material.uniforms.uA.value.set(at[i][1]); }); } };
}
// Bè gỗ dưới chân Vua, vòng báo ô sắp trôi tới (xanh: trôi được, đỏ: bị chặn) và vòng vàng ở bến.
function raft(stage, group, keep, flat, goal) {
  const wood = keep(new THREE.MeshStandardMaterial({ color: '#9a6a3a', roughness: 0.85 })); const rope = keep(new THREE.MeshStandardMaterial({ color: '#e2c58c', roughness: 0.9 })); const bed = new THREE.Group();
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 1.02 - (i % 2) * 0.1, 10).rotateZ(Math.PI / 2), wood); m.position.set(0, 0.05, -0.38 + i * 0.19); m.castShadow = m.receiveShadow = true; bed.add(m); }
  for (const x of [-0.34, 0.34]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.96), rope); m.position.set(x, 0.14, 0); bed.add(m); } group.add(bed);
  const next = flat(0.94, 0.94, RING, { uA: { value: new THREE.Color('#6dff9a') } }, 3); const port = flat(0.94, 0.94, RING, { uA: { value: new THREE.Color('#ffd257') } }, 3); const [px, pz] = squarePos(goal.at); port.position.set(px, 0.02, pz); let S = null;
  return {
    sync(s) { S = s; next.visible = s.next >= 0; if (s.next >= 0) { const [x, z] = squarePos(s.next); next.position.set(x, 0.024, z); next.material.uniforms.uA.value.set(s.clear ? '#6dff9a' : '#ff5a4a'); } port.visible = s.next !== goal.at && s.steps > 0; },
    update(dt, t) { const k = S && stage.pieces.find((p) => p.type === 6 && p.color === 0); if (!k) return; const g = k.group.position; bed.position.set(g.x, 0.01 + Math.sin(t * 1.8) * 0.012, g.z); bed.rotation.z = Math.sin(t * 1.3) * 0.02; if (!k.busy) k.rig.position.y = 0.12 + Math.sin(t * 1.8) * 0.012; },
  };
}
// Bạch Long lặn: quân chìm xuống, chỉ còn ló đầu.
function diver(stage) {
  let S = null; let deep = 0;
  return { sync(s) { S = s; }, update(dt) { const p = S?.target >= 0 && stage.pieceAt(S.target); if (!p) return; deep += ((S.dived ? 1 : 0) - deep) * (1 - Math.exp(-dt * 5)); if (!p.busy && p.type === 2) p.rig.position.y = -0.95 * deep; } };
}
// Núi đè Ngộ Không và lá bùa. Bùa rơi thì đá văng ra bốn phía, lá bùa bay lên rồi tan.
function mountain(stage, parent, keep) {
  const r = seeded(8); const group = new THREE.Group(); group.visible = false; parent.add(group); const stone = keep(new THREE.MeshStandardMaterial({ color: '#8a8378', roughness: 0.95, flatShading: true, transparent: true })); const moss = keep(new THREE.MeshStandardMaterial({ color: '#6f8a4e', roughness: 1, flatShading: true, transparent: true }));
  const rocks = ROCKS.map(([x, z, s, y], i) => { const m = new THREE.Mesh(boulder(s, r), i % 4 === 3 ? moss : stone); m.castShadow = m.receiveShadow = true; m.userData.home = new THREE.Vector3(x, y, z); m.userData.turn = r() * 6; group.add(m); return m; });
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.62), keep(new THREE.MeshBasicMaterial({ map: keep(paper()), side: THREE.DoubleSide, transparent: true }))); group.add(seal); let burst = 0;
  const rest = () => { for (const m of rocks) { m.position.copy(m.userData.home); m.rotation.set(m.userData.turn, m.userData.turn * 2, 0); m.scale.setScalar(1); } stone.opacity = moss.opacity = seal.material.opacity = 1; seal.position.set(0, 0.52, 0.47); seal.rotation.set(-0.2, 0, 0); };
  return {
    sync(state) { if (state.sealed) { burst = 0; rest(); seal.visible = !state.peaks; rocks.forEach((m, i) => { m.visible = !state.peaks || i % 3 < state.peaks; }); const [x, z] = squarePos(state.monkey); group.position.set(x, 0, z); } if (group.visible !== state.sealed) stage.shadowDirty = true; group.visible = state.sealed; },
    play(e) { if (e.t !== 'free') return; rest(); for (const m of rocks) m.visible = true; burst = BURST; group.visible = true; stage.rig.shake?.(0.8); },
    update(dt, time) {
      if (!group.visible) return; if (burst <= 0) { seal.rotation.z = Math.sin(time * 1.7) * 0.05; return; }
      burst -= dt; const t = BURST - Math.max(0, burst); const fade = Math.max(0, 1 - t / BURST);
      for (const m of rocks) { const { home } = m.userData; const d = Math.hypot(home.x, home.z) || 1; m.position.set(home.x + (home.x / d) * t * 2.6, Math.max(0.05, home.y + t * 3.4 - t * t * 5), home.z + (home.z / d) * t * 2.6); m.rotation.x += dt * 5; m.rotation.z += dt * 4; m.scale.setScalar(0.35 + 0.65 * fade); }
      stone.opacity = moss.opacity = Math.min(1, fade * 2); seal.position.set(Math.sin(t * 4) * 0.2, 0.52 + t * 1.5, 0.47); seal.rotation.z = t * 3; seal.material.opacity = fade; stage.shadowDirty = true; if (burst <= 0) group.visible = false;
    },
  };
}
