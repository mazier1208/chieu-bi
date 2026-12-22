// Sân khấu: vòng lặp vẽ, bối cảnh, bàn cờ, quân cờ, máy quay và thao tác chuột / chạm.
import * as THREE from '../../vendor/three.js';
import { Post } from './post.js';
import { CameraRig } from './camera.js';
import { createBoard } from './board.js';
import { Builder } from './builder.js';
import { ARENAS } from './arenas/index.js';
import { envTexture } from './arenas/kit.js';
import { PieceSet, posSquare, squarePos } from './pieces.js';
import { SETS } from './sets.js';
import { globalUniforms, compilePalette, createPieceMaterial, createOutlineMaterial } from './piece-material.js';
import { smoothed } from './builder.js';
import { Timeline, ease } from './timeline.js';

// Mức đồ họa: 0 nhẹ, 1 vừa, 2 cao, 3 điện ảnh.
export const QUALITY = [
  { name: 'Nhẹ', ratio: 1, samples: 0, shadow: 1024, bloom: true, reflect: 0, low: true, high: false },
  { name: 'Vừa', ratio: 1.25, samples: 2, shadow: 1024, bloom: true, reflect: 0, low: true, high: false },
  { name: 'Cao', ratio: 1.6, samples: 4, shadow: 2048, bloom: true, reflect: 0.5, low: false, high: true },
  { name: 'Điện ảnh', ratio: 2, samples: 4, shadow: 4096, bloom: true, reflect: 1, low: false, high: true },
];

export function guessQuality(renderer) {
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 2 && Math.min(screen.width, screen.height) < 900);
  let gpu = '';
  try { const gl = renderer.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* bỏ qua */ }
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 0;
  if (mobile) return /Apple|Adreno \(TM\) [67]\d\d|Mali-G[67]\d|Immortalis|Xclipse/i.test(gpu) ? 1 : 0;
  if (/NVIDIA|GeForce|RTX|Radeon (RX|Pro)|Apple M\d|Arc/i.test(gpu)) return 2;
  return 1;
}

export class Stage {
  constructor(canvas, { quality = 'auto', preserve = false } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: preserve, stencil: false, depth: false });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.info.autoReset = false;
    this.auto = quality === 'auto';
    this.q = this.auto ? guessQuality(this.renderer) : quality;
    this.scene = new THREE.Scene();
    this.post = new Post(this.renderer);
    this.rig = new CameraRig();
    this.camera = this.rig.cam;
    this.tl = new Timeline();
    this.uiTl = new Timeline();
    this.time = 0;
    this.scale = 1;
    this.freeze = 0;
    this.fading = false;
    this.pieces = [];
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.pieceRoot = new THREE.Group();
    this.root.add(this.pieceRoot);
    this.sun = new THREE.DirectionalLight('#fff', 2);
    this.sun.castShadow = true;
    this.hemi = new THREE.HemisphereLight('#fff', '#000', 0.5);
    this.scene.add(this.sun, this.sun.target, this.hemi);
    this.systems = [];
    this.handlers = {};
    this.shadowDirty = true;
    this.scaleRes = 1;
    this.frames = [];
    this.applyQuality();
    this.input();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.stop(); this.handlers.lost?.(); });
    canvas.addEventListener('webglcontextrestored', () => { this.handlers.restored?.(); });
  }
  get quality() { return QUALITY[this.q]; }
  on(map) { Object.assign(this.handlers, map); }

  applyQuality() {
    const c = this.quality;
    this.post.samples = c.samples;
    this.post.bloomOn = c.bloom;
    this.post.levels = this.q === 0 ? 4 : 5;
    this.sun.shadow.mapSize.set(c.shadow, c.shadow);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.shadowDirty = true;
    this.resize(true);
  }
  async setQuality(v) {
    this.auto = v === 'auto';
    const next = this.auto ? guessQuality(this.renderer) : v;
    this.scaleRes = 1;
    if (next === this.q) { this.resize(true); return; }
    this.q = next;
    this.applyQuality();
    if (this.theme) await this.setTheme(this.theme, { force: true });
  }

  resize(force = false) {
    const w = Math.max(2, this.canvas.clientWidth);
    const h = Math.max(2, this.canvas.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, this.quality.ratio) * this.scaleRes;
    const pw = Math.max(2, Math.round(w * ratio));
    const ph = Math.max(2, Math.round(h * ratio));
    if (!force && this.px && this.px[0] === pw && this.px[1] === ph) { this.rig.resize(w, h); return; }
    this.px = [pw, ph];
    this.renderer.setSize(pw, ph, false);
    globalUniforms.uPixel.value = ratio;
    this.post.resize(pw, ph);
    this.rig.resize(w, h);
    this.mirror?.dispose();
    this.mirror = null;
  }
  setInsets(i, instant) { this.rig.setInsets(i, instant); }

  // Đổi bối cảnh và bộ quân. theme = { arena, set }
  async setTheme(theme, { force = false } = {}) {
    const old = this.theme;
    const arenaNew = force || !old || old.arena !== theme.arena;
    const setNew = force || !old || old.set !== theme.set;
    if (!arenaNew && !setNew) return;
    const token = (this.token = {});
    const c = this.quality;
    const [mod, set] = await Promise.all([arenaNew ? ARENAS[theme.arena].load() : null, setNew ? PieceSet.load(theme.set, { low: c.low, high: c.high }) : null]);
    if (this.token !== token) return;
    this.theme = { ...theme };
    if (mod) this.buildArena(mod.default);
    if (set) {
      this.set = set;
      const list = this.pieces.map((p) => [p.type, p.color, p.sq]);
      this.clearPieces();
      for (const [t, col, sq] of list) this.addPiece(t, col, sq);
    }
    this.shadowDirty = true;
    if (this.renderer.compileAsync && !this.noCompile) { try { await this.renderer.compileAsync(this.scene, this.camera); } catch { /* trình duyệt cũ */ } }
  }

  buildArena(conf) {
    if (this.arena) { this.arena.group.removeFromParent(); disposeTree(this.arena.group); this.board.group.removeFromParent(); disposeTree(this.board.group); this.env?.dispose(); }
    this.arenaConf = conf;
    const a = conf.build({ q: this.q, renderer: this.renderer });
    this.arena = a;
    this.root.add(a.group);
    const b = new Builder();
    conf.frame.build(b);
    const frame = b.mesh(conf.frame.palette, { style: conf.frame.style, outline: conf.frame.outline ?? 0, high: this.quality.high });
    this.board = createBoard({ surface: conf.surface, frame, labels: conf.labels, marks: conf.marks, gloss: conf.gloss });
    this.board.face(this.side ?? 0);
    this.root.add(this.board.group);
    const L = conf.light;
    this.sun.color.set(L.sun[0]); this.sun.intensity = L.sun[1];
    this.sun.position.set(...L.pos).multiplyScalar(1.6);
    const s = L.spread ?? 10;
    Object.assign(this.sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 40 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.025; this.sun.shadow.radius = 2.5;
    this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    this.env = envTexture(this.renderer, a.sky, conf.env);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = L.env;
    this.scene.fog = conf.fog ? new THREE.Fog(conf.fog[0], conf.fog[1], conf.fog[2]) : null;
    this.post.grade(conf.post);
    if (this.lastMarks) this.board.setMarks(this.lastMarks);
    this.handlers.arena?.(conf);
  }

  // ---- Quân cờ ----
  addPiece(type, color, sq) { const p = this.set.create(type, color); p.place(sq); this.pieces.push(p); this.pieceRoot.add(p.group); this.shadowDirty = true; return p; }
  removePiece(p) { const i = this.pieces.indexOf(p); if (i >= 0) this.pieces.splice(i, 1); p.dispose(); this.shadowDirty = true; }
  clearPieces() { for (const p of this.pieces) p.dispose(); this.pieces = []; this.shadowDirty = true; }
  pieceAt(sq) { return this.pieces.find((p) => p.sq === sq && !p.gone); }
  // Dựng đúng thế cờ; quân nào đã đúng chỗ thì giữ nguyên.
  setPosition(list) {
    const want = new Map(list.map((x) => [x.sq, x]));
    for (const p of [...this.pieces]) { const w = want.get(p.sq); if (!p.gone && w && w.type === p.type && w.color === p.color) { want.delete(p.sq); p.busy = false; p.calm(); p.place(p.sq); } else this.removePiece(p); }
    for (const w of want.values()) this.addPiece(w.type, w.color, w.sq);
  }
  marks(list) { this.lastMarks = Object.fromEntries(Object.entries(list).map(([sq, m]) => [(sq & 15) + (sq >> 4) * 8, m])); this.board?.setMarks(this.lastMarks); }
  setSide(color) { this.side = color; this.board?.face(color); }

  // ---- Vòng lặp ----
  start() { if (this.raf) return; this.last = performance.now(); const loop = (now) => { this.raf = requestAnimationFrame(loop); const dt = Math.min(0.06, (now - this.last) / 1000); this.last = now; this.adapt(dt); this.step(dt); }; this.raf = requestAnimationFrame(loop); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  // Tự hạ độ phân giải khi máy chạy chậm.
  adapt(dt) {
    if (document.hidden) return;
    const f = this.frames;
    f.push(dt);
    if (f.length < 50) return;
    const avg = f.slice(5).sort((a, b) => a - b)[Math.floor((f.length - 5) * 0.6)];
    f.length = 0;
    const min = this.q === 0 ? 0.6 : 0.7;
    if (avg > 1 / 38 && this.scaleRes > min) { this.scaleRes = Math.max(min, this.scaleRes - 0.12); this.resize(); }
    else if (avg > 1 / 26 && this.auto && this.q > 0 && !this.tl.busy) { this.slow = (this.slow ?? 0) + 1; if (this.slow > 2) { this.slow = 0; this.q -= 1; this.scaleRes = 1; this.applyQuality(); this.setTheme(this.theme, { force: true }); } }
    else if (avg < 1 / 56 && this.scaleRes < 1) { this.calmFrames = (this.calmFrames ?? 0) + 1; if (this.calmFrames > 8) { this.calmFrames = 0; this.scaleRes = Math.min(1, this.scaleRes + 0.06); this.resize(); } }
  }
  // Tọa độ màn hình 0..1 của một điểm trong cảnh.
  project(p) { const v = (this.pv ??= new THREE.Vector3()).set(p[0], p[1], p[2]).project(this.camera); return [v.x * 0.5 + 0.5, v.y * 0.5 + 0.5]; }
  step(dt, draw = true) {
    let speed = this.scale;
    if (this.freeze > 0) { this.freeze -= dt; speed = 0; } // khựng hình khi va chạm mạnh
    const sdt = dt * speed;
    this.time += sdt;
    this.real = (this.real ?? 0) + dt;
    globalUniforms.uTime.value = this.time;
    this.tl.update(sdt);
    this.uiTl.update(dt);
    for (const s of this.systems) s.update(sdt, this.time, dt);
    let moved = false;
    for (const p of this.pieces) if (p.update(sdt, this.time) || p.busy) moved = true;
    if (moved) this.shadowDirty = true;
    this.arena?.update?.(this.time, sdt);
    this.board?.update(dt);
    this.rig.update(dt, this.real);
    globalUniforms.uNear.value = Math.max(1, this.camera.position.length() - 7.4);
    this.handlers.tick?.(dt);
    if (draw && this.arena) this.draw(moved);
  }
  draw() {
    const blobs = [];
    for (const p of this.pieces) { if (!p.group.visible) continue; const y = p.group.position.y + p.rig.position.y; const k = Math.max(0, 1 - y * 0.55) * p.shadow * p.fx.uFade.value; if (k > 0.02) blobs.push([p.group.position.x + p.rig.position.x * 0, p.group.position.z, 1.02 + y * 0.5, k]); }
    this.board.setBlobs(blobs);
    this.renderer.info.reset();
    this.renderer.shadowMap.needsUpdate = this.shadowDirty || this.tl.busy;
    this.shadowDirty = false;
    if (this.quality.reflect && this.board.gloss > 0 && this.sun.shadow.map) this.reflect(); else this.board.uniforms.uReflectOn.value = 0;
    this.post.render(this.scene, this.camera, this.time);
  }
  // Phản chiếu phẳng: lật ngược các quân qua mặt bàn rồi vẽ vào ảnh nhỏ.
  reflect() {
    const r = this.renderer;
    if (!this.mirror) { const k = this.quality.reflect >= 1 ? 0.75 : 0.5; this.mirror = new THREE.WebGLRenderTarget(Math.max(2, this.px[0] * k | 0), Math.max(2, this.px[1] * k | 0), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); }
    const others = this.root.children.filter((c) => c !== this.pieceRoot && c.visible);
    for (const c of others) c.visible = false;
    const ms = this.pieces.flatMap((p) => p.meshes);
    for (const m of ms) m.receiveShadow = false;
    const { fog } = this.scene;
    this.scene.fog = null;
    this.pieceRoot.scale.y = -1;
    this.sun.position.y *= -1;
    const su = r.shadowMap.needsUpdate;
    r.shadowMap.needsUpdate = false;
    const cc = r.getClearColor(new THREE.Color()); const ca = r.getClearAlpha();
    r.setClearColor(0, 0);
    r.setRenderTarget(this.mirror);
    r.clear();
    r.render(this.scene, this.camera);
    r.setClearColor(cc, ca);
    this.pieceRoot.scale.y = 1;
    this.sun.position.y *= -1;
    this.scene.fog = fog;
    for (const m of ms) m.receiveShadow = true;
    for (const c of others) c.visible = true;
    this.pieceRoot.updateMatrixWorld(true);
    r.shadowMap.needsUpdate = su;
    const u = this.board.uniforms;
    u.tReflect.value = this.mirror.texture;
    u.uReflectRes.value.set(...this.px);
    u.uReflectOn.value = this.board.gloss;
  }
  // Làm tối / sáng toàn màn hình khi chuyển cảnh.
  async fade(to, dur = 0.35, color = '#000000') { this.fading = true; const f = this.post.fx.uFlash.value; const from = f.w; const c = new THREE.Color(color).convertLinearToSRGB(); f.set(c.r, c.g, c.b, from); await this.uiTl.run(dur, (k) => { f.w = from + (to - from) * k; }, ease.io2); if (!to) this.fading = false; }

  // ---- Thao tác ----
  ray(x, y) {
    const [w, h] = this.rig.size;
    const v = new THREE.Vector2((x / w) * 2 - 1, -(y / h) * 2 + 1);
    const rc = (this.rc ??= new THREE.Raycaster());
    rc.setFromCamera(v, this.camera);
    return rc.ray;
  }
  pick(x, y) {
    const ray = this.ray(x, y);
    const o = ray.origin;
    const d = ray.direction;
    const t = -o.y / d.y;
    const point = t > 0 ? [o.x + d.x * t, o.z + d.z * t] : null;
    const board = point ? posSquare(...point) : -1;
    let best = -1;
    let bt = Infinity;
    for (const p of this.pieces) {
      if (p.gone || !p.group.visible) continue;
      // Giao với hình trụ bao quanh quân.
      const cx = o.x - p.group.position.x; const cz = o.z - p.group.position.z; const r = 0.33;
      const a = d.x * d.x + d.z * d.z; const b = cx * d.x + cz * d.z; const c = cx * cx + cz * cz - r * r; const q = b * b - a * c;
      if (q < 0) continue;
      const tt = (-b - Math.sqrt(q)) / a; const y0 = o.y + d.y * tt; const y1 = o.y + d.y * ((-b + Math.sqrt(q)) / a); const hgt = p.height * 0.95 + p.group.position.y;
      if (tt > 0 && Math.max(y0, y1) >= 0 && Math.min(y0, y1) <= hgt && tt < bt) { bt = tt; best = p.sq; }
    }
    return { piece: best, board, point };
  }
  input() {
    const c = this.canvas;
    const ptr = new Map();
    let mode = null;
    let start = null;
    let pinch = null;
    const at = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.style.touchAction = 'none';
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      const p = at(e);
      ptr.set(e.pointerId, p);
      try { c.setPointerCapture(e.pointerId); } catch { /* con trỏ giả lập */ }
      if (ptr.size === 2) { if (mode === 'drag') this.handlers.cancel?.(); mode = 'pinch'; const [a, b] = [...ptr.values()]; pinch = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return; }
      const pick = this.pick(...p);
      start = { p, pick, moved: false, button: e.button, touch: e.pointerType === 'touch' };
      mode = e.button === 0 && this.handlers.grab?.(pick) ? 'maybe' : 'orbit';
    });
    c.addEventListener('pointermove', (e) => {
      const p = at(e);
      if (!ptr.has(e.pointerId)) { this.handlers.hover?.(this.pick(...p)); return; }
      const prev = ptr.get(e.pointerId);
      ptr.set(e.pointerId, p);
      if (mode === 'pinch' && ptr.size >= 2) {
        const [a, b] = [...ptr.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]); const mx = (a[0] + b[0]) / 2; const my = (a[1] + b[1]) / 2;
        this.rig.zoomBy(pinch[0] / Math.max(20, d)); if (!this.locked) this.rig.rotate((mx - pinch[1]) * 0.006, (my - pinch[2]) * 0.005);
        pinch = [d, mx, my];
        return;
      }
      if (!start) return;
      const far = Math.hypot(p[0] - start.p[0], p[1] - start.p[1]);
      if (!start.moved && far > (start.touch ? 9 : 5)) { start.moved = true; if (mode === 'maybe') { mode = 'drag'; this.handlers.dragStart?.(start.pick); } }
      if (!start.moved) return;
      if (mode === 'drag') this.handlers.dragMove?.(this.pick(...p));
      else if (mode === 'orbit' && !this.locked) this.rig.rotate((p[0] - prev[0]) * 0.0062, (p[1] - prev[1]) * 0.005);
    });
    const up = (e) => {
      if (!ptr.has(e.pointerId)) return;
      const p = at(e);
      ptr.delete(e.pointerId);
      if (mode === 'pinch') { if (!ptr.size) { mode = null; start = null; } return; }
      if (e.type === 'pointercancel') { if (mode === 'drag') this.handlers.cancel?.(); }
      else if (mode === 'drag') this.handlers.drop?.(this.pick(...p));
      else if (start && !start.moved) this.handlers.click?.(this.pick(...p), start.button);
      mode = null; start = null;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.rig.zoomBy(Math.exp(Math.sign(e.deltaY) * Math.min(80, Math.abs(e.deltaY)) * 0.0016)); }, { passive: false });
  }
  dispose() { this.stop(); this.observer.disconnect(); this.post.dispose(); this.renderer.dispose(); }
}

function disposeTree(o) {
  o.traverse((m) => { m.geometry?.dispose(); for (const x of [m.material].flat()) if (x) { for (const v of Object.values(x)) if (v?.isTexture) v.dispose(); for (const u of Object.values(x.uniforms ?? {})) if (u?.value?.isTexture) u.value.dispose(); x.dispose(); } });
}
export { squarePos, posSquare, SETS, compilePalette, createPieceMaterial, createOutlineMaterial, smoothed };
