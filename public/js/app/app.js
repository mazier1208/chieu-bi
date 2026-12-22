// Khung ứng dụng: điều hướng, tấm biển, góc công cụ, dải chọn bối cảnh, thẻ tên chiêu.
import { h, fill, put, piece, ib, icon, tabs, toast, btn, dialog, shareTag, IN_CLAUDE } from './dom.js';
import { settings, change, onSettings, profile } from './store.js';
import { THEMES, ARENA, SETNAME, timeName } from './data.js';
import { audio } from '../audio/index.js';
import { reducedMotion } from './world.js';

const portrait = () => matchMedia('(max-aspect-ratio: 1/1)').matches;
const img = (id) => `url(${new URL(`../../assets/img/canh-${id}.webp`, import.meta.url).href})`;
// Trang trên claude.ai chỉ giữ được địa chỉ dạng #phong-MA, còn bản có máy chủ dùng #/phong/MA. Cả hai đều đọc được.
const toHash = (path) => (IN_CLAUDE ? `#${path.replaceAll('/', '-')}` : `#/${path}`);

export class App {
  constructor(world, ui) {
    this.world = world; this.ui = ui; this.routes = {}; this.match = null; this.net = null; this.user = null; this.screen = null;
    this.titleEl = h('.title', { 'aria-hidden': 'true' }, h('b'), h('span')); this.skipEl = h('.skip', { 'aria-hidden': 'true' }, 'Chạm để bỏ qua');
    this.layer = h('.layer', { style: { position: 'absolute', inset: '0' } }); put(ui, this.layer, this.titleEl, this.skipEl);
    this.motion(); world.onCinema = (on, f) => this.cinema(on, f); world.onTheme = (a, s) => this.skin(a, s);
    onSettings((p) => { if ('sound' in p || 'sfx' in p || 'music' in p) { audio.set({ on: settings.sound, sfx: settings.sfx, music: settings.music }); this.drawCorner(); } if ('calm' in p || 'finisher' in p) { this.motion(); world.calm(); } if ('quality' in p) world.stage.setQuality(settings.quality); });
    audio.set({ on: settings.sound, sfx: settings.sfx, music: settings.music }); audio.music(true);
    // Chỉ phản ứng khi địa chỉ khác màn đang mở (nút lùi, dán link); đổi địa chỉ từ go() thì đã mở rồi.
    addEventListener('hashchange', () => { const p = this.parse(); if (p !== (this.path ?? '')) this.open(p); });
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => this.fit(), 60); }); this.watch = new ResizeObserver(() => this.fit());
    addEventListener('keydown', (e) => this.key(e));
  }
  motion() { document.documentElement.classList.toggle('motion', !reducedMotion()); }
  skin(arena) { document.documentElement.dataset.skin = arena; this.drawStrip(); }

  // ---- Điều hướng ----
  parse() { let s = ''; try { s = decodeURIComponent(location.hash.slice(1)); } catch { /* đường dẫn hỏng */ } if (s[0] === '/') return s.slice(1); if (Object.hasOwn(this.routes, s)) return s; const r = Object.keys(this.routes).find((k) => k && s.startsWith(`${k}-`)); return r ? `${r}/${s.slice(r.length + 1)}` : ''; }
  go(path = '') { try { const next = toHash(path); if (location.hash !== next && !(path === '' && !location.hash)) location.hash = next; } catch { /* khung nhúng chặn đổi địa chỉ */ } return this.open(path); }
  async open(path) {
    const [name, ...rest] = path.split('/'); const make = this.routes[name] ?? this.routes['']; if (this.guard && this.guard(path) === false) { try { history.replaceState(null, '', toHash(this.path ?? '')); } catch { /* bỏ qua */ } return; }
    this.path = path; this.screen?.dispose?.(); this.screen = null; for (const d of document.querySelectorAll('dialog')) d.close();
    const token = (this.nav = {}); const s = await make(this, ...rest); if (this.nav !== token) { s?.dispose?.(); return; } if (!s) return; this.screen = s; this.render(s);
  }
  // Màn hình dạng tấm biển: { title, back, body, cls, strip, corner } hoặc dạng tự do: { free: phần tử }
  render(s) {
    this.watch.disconnect();
    if (s.free) { this.sign = null; fill(this.layer, s.free); } else {
      const first = !this.sign; const face = h('.face'); if (s.title) put(face, h('.head', {}, ib('back', 'Quay lại', () => this.go(s.back ?? '')), h('h1', {}, s.title))); put(face, h('.scroll', { class: 'swap' }, s.title ? h('.body', {}, s.body) : s.body));
      const el = this.sign ?? h('aside.sign'); el.className = `sign ${s.cls ?? ''}`; fill(el, h('i.hang.l'), h('i.hang.r'), face); this.sign = el; void el.offsetWidth; el.classList.add(first ? 'drop' : 'swing'); const strip = s.strip === false || (portrait() && !s.home) ? null : this.strip();
      fill(this.layer, el, s.strip !== false && !portrait() && strip, s.corner !== false && this.corner(), s.home && h('.m-brand', {}, h('p.mark', {}, 'Chiếu Bí'))); if (strip && portrait()) el.prepend(strip); this.watch.observe(face);
      setTimeout(() => { el.classList.remove('drop', 'swing'); }, 1600);
    }
    if (s.match === undefined && !s.stage) this.world.attract(); s.shown?.(); this.fit(true);
  }
  // Chừa chỗ cho giao diện để bàn cờ nằm đúng khoảng trống.
  fit(first) {
    const s = this.screen; if (!s) return; if (s.fit) { s.fit(); return; } const w = this.world; const p = portrait(); if (p !== this.wasPortrait) { const was = this.wasPortrait; this.wasPortrait = p; if (was !== undefined && this.sign) { this.render(s); return; } }
    const face = this.sign?.querySelector('.face')?.getBoundingClientRect(); if (!face) return; const strip = this.layer.querySelector('.strip')?.getBoundingClientRect(); if (p) w.insets({ bottom: innerHeight - (strip?.top ?? face.top) + 4, top: 50 }, first === true); else w.insets({ left: this.sign.offsetLeft + this.sign.offsetWidth, bottom: strip ? strip.height * 0.9 : 0 }, false);
  }

  // ---- Góc công cụ ----
  corner() { this.cornerEl = h('.corner'); this.drawCorner(); return this.cornerEl; }
  drawCorner() { const el = this.cornerEl; if (!el) return; const u = this.user; const t = this.tools(); fill(el, IN_CLAUDE && shareTag(h('button.rb', { type: 'button', 'aria-label': 'Chia sẻ trang', title: 'Chia sẻ trang' }, icon('link', 20))), t, this.net?.kind === 'server' && !u ? h('button.rb', { type: 'button', onclick: () => this.auth() }, icon('user', 20), h('span', {}, 'Đăng nhập')) : h('button.rb', { type: 'button', onclick: () => this.go('ho-so'), 'aria-label': 'Hồ sơ' }, piece(...(u?.avatar ?? profile.avatar)), h('span', {}, u?.name || profile.name || 'Khách'))); }
  tools() { return [h('button.rb', { type: 'button', 'aria-label': settings.sound ? 'Tắt tiếng' : 'Bật tiếng', title: settings.sound ? 'Tắt tiếng' : 'Bật tiếng', onclick: () => { change({ sound: !settings.sound }); this.redrawTools?.(); } }, icon(settings.sound ? 'sound' : 'mute', 21)), h('button.rb', { type: 'button', 'aria-label': 'Cài đặt', title: 'Cài đặt', onclick: () => this.settings() }, icon('tune', 21)), document.fullscreenEnabled && h('button.rb.full', { type: 'button', 'aria-label': 'Toàn màn hình', title: 'Toàn màn hình', onclick: () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => toast('Trình duyệt không cho phép toàn màn hình ở đây')); } }, icon('full', 20))]; }

  // ---- Dải bối cảnh và bộ quân ----
  strip() { this.stripEl = h('.strip'); this.drawStrip(true); return this.stripEl; }
  drawStrip() {
    const el = this.stripEl; if (!el) return; const { arena, set } = settings; const which = this.stripTab ?? 'canh'; const scroll = el.querySelector('.tiles')?.scrollLeft ?? 0;
    const tile = (id) => { const on = which === 'canh' ? id === arena : id === set; return h('button.tile', { type: 'button', role: 'radio', 'aria-checked': on, data: { id }, onclick: () => this.pickTheme(which, id) }, which === 'canh' ? h('.pic', { style: { 'background-image': img(id) } }) : h('.pic', { style: { background: 'linear-gradient(#5b6378,#2b2f3d)' } }, piece(id, 6, 0), piece(id, 5, 1)), h('.nm', {}, which === 'canh' ? ARENA[id].name : SETNAME[id]), this.loading === id && h('.ld', {}, h('.spin'))); };
    fill(el, h('.bar', {}, h('p.about', {}, which === 'canh' ? ARENA[arena].about : 'Ghép bộ quân bất kỳ với bối cảnh bạn thích'), tabs([['canh', 'Bối cảnh'], ['quan', 'Quân cờ']], which, (v) => { this.stripTab = v; this.drawStrip(); }, 'Chọn bối cảnh hoặc quân cờ')), h('.tiles', { role: 'radiogroup', 'aria-label': which === 'canh' ? 'Bối cảnh' : 'Bộ quân' }, THEMES.map(tile)));
    const tl = el.querySelector('.tiles'); tl.scrollLeft = scroll; if (!scroll) requestAnimationFrame(() => { const c = tl.querySelector('[aria-checked=true]'); if (c && tl.scrollWidth > tl.clientWidth) tl.scrollLeft = c.offsetLeft - 40; });
  }
  async pickTheme(which, id) {
    const linked = settings.arena === settings.set; const next = which === 'canh' ? { arena: id, set: linked ? id : settings.set } : { arena: settings.arena, set: id }; if (next.arena === settings.arena && next.set === settings.set) return;
    audio.play('tap'); this.loading = id; this.drawStrip(); const token = (this.pick = {});
    try { const ok = await this.world.theme(next.arena, next.set); if (this.pick !== token) return; if (ok) { change(next); if (this.sign) { this.sign.classList.remove('swing'); void this.sign.offsetWidth; this.sign.classList.add('swing'); } } } catch (e) { console.error(e); toast('Không tải được bối cảnh. Kiểm tra mạng rồi thử lại.', { warn: true }); }
    if (this.pick === token) { this.loading = null; this.drawStrip(); }
  }

  // ---- Thẻ tên chiêu khi kết liễu ----
  cinema(on, f) {
    if (this.world.demo) return; document.documentElement.classList.toggle('cinema', on); const [b, s] = this.titleEl.children; clearTimeout(this.ct);
    if (on && f?.name) { b.textContent = f.name; s.textContent = f.note ?? this.cineNote ?? ''; this.titleEl.classList.add('on'); this.ct = setTimeout(() => this.titleEl.classList.remove('on'), 1900); } if (!on) this.titleEl.classList.remove('on');
    this.skipEl.classList.toggle('on', on); if (this.screen?.cinema) this.screen.cinema(on); else if (this.screen?.free) { if (on) this.world.insets({}); else this.fit(); }
  }
  // ---- Mạng ----
  onNet(type, data) {
    if (type === 'user') this.user = data; if (type === 'dead') this.net = null; if (type === 'ready' || type === 'user' || type === 'dead') this.drawCorner();
    if (type === 'matched' || type === 'room') { this.entering = data.code; if (type === 'matched') audio.play('notify'); this.go(`phong/${data.code}`); return; }
    if (type === 'invited') this.invited(data); else if (type === 'sent') toast(`Đã gửi lời mời tới ${data.name}`); else if (type === 'err' && !this.screen?.onNet?.('err', data)) toast(data.message, { warn: true }); if (type !== 'err') this.screen?.onNet?.(type, data);
  }
  async invited({ code, time, from }) {
    if (this.match?.mode === 'online' && !this.match.over) return; audio.play('notify'); const ok = await dialog((close) => [h('.res.dlg', { style: { gap: '12px' } }, piece(...from.avatar), h('h2', { style: { 'font-size': 'calc(34px * var(--dsize))' } }, `${from.name} mời bạn đấu`), h('p.dim', {}, `${timeName(time)}${from.rating ? `, đối thủ ${from.rating} Elo` : ''}`), h('.row', {}, btn('Để sau', () => close(false)), btn('Vào phòng', () => close(true), { cls: 'pri', autofocus: true })))], { label: 'Lời mời đấu cờ' }); if (ok) { this.entering = code; this.go(`phong/${code}`); }
  }
  key(e) {
    if (e.defaultPrevented || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return; const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'radio'; if (typing) return;
    if (this.world.dir.active && !this.world.demo && [' ', 'Enter', 'Escape'].includes(e.key)) { e.preventDefault(); this.world.dir.skip(); return; }
    if (this.screen?.key?.(e)) { e.preventDefault(); return; } if (e.key === 'Escape' && this.screen?.back !== undefined && this.sign) { this.go(this.screen.back ?? ''); }
  }
}
export { portrait, btn };
