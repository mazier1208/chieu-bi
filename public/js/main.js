// Khởi động Chiếu Bí.
import { World } from './app/world.js';
import { App } from './app/app.js';
import { settings } from './app/store.js';
import { audio } from './audio/index.js';
import { toast } from './app/dom.js';
import { home, vsAI, local, special } from './app/screens/home.js';
import { startLocal } from './app/screens/play.js';
import { load } from './app/store.js';
import { settingsDialog } from './app/screens/settings.js';

const row = [...document.querySelectorAll('.load-row i')]; let lit = 0;
const progress = (n, text) => { while (lit < n && row[lit]) row[lit++].classList.add('on'); if (text) document.getElementById('load-text').textContent = text; };
const fail = (text) => { document.getElementById('load-text').textContent = text; document.querySelector('.load-row').remove(); };
const page = (file, name) => async (app, ...a) => (await import(`./app/screens/${file}.js`))[name](app, ...a);

async function boot() {
  document.documentElement.dataset.skin = settings.arena; progress(2); const q = new URLSearchParams(location.search);
  // Dò mạng song song với lúc tải bàn cờ, để link mời mở ra là vào phòng được ngay.
  const found = q.has('offline') ? null : import('./net/index.js').then(async (m) => ({ m, net: await m.detect() })).catch((e) => { console.warn('chế độ ngoại tuyến', e); return null; });
  let world; try { world = new World(document.getElementById('view'), { still: q.has('still'), quality: q.has('q') ? Number(q.get('q')) : settings.quality }); } catch (e) { console.error(e); fail('Trình duyệt này không bật được đồ họa 3D (WebGL 2). Hãy bật tăng tốc phần cứng hoặc mở bằng Chrome, Edge, Safari hay Firefox bản mới.'); return; }
  progress(3, 'Đang mời quân cờ ra sân'); const app = new App(world, document.getElementById('ui')); globalThis.chieubi = app;
  Object.assign(app.routes, { '': home, may: vsAI, doi: local, mode: special, 'giu-thanh-pho': page('modes', 'city'), 'thinh-kinh': page('modes', 'journey'), '81-nan': page('nan81', 'trials'), luat: page('rules', 'rules'), 'ket-lieu': page('gallery', 'gallery'), 'xem-lai': page('replay', 'library'), xem: page('replay', 'replay'), online: page('online', 'online'), phong: page('online', 'room'), 'ho-so': page('account', 'account'), 'xep-hang': page('account', 'ranking'), 'co-the': page('puzzles', 'puzzles'), van: (a) => { const c = load('current', null); if (a.pending) { const p = a.pending; a.pending = null; return startLocal(a, p); } if (c) return startLocal(a, c); a.go(''); return null; } });
  app.play = (cfg) => { app.pending = cfg; app.go('van'); }; app.settings = () => settingsDialog(app); app.auth = async (tab) => (await import('./app/screens/account.js')).authDialog(app, tab);
  try { const tick = setInterval(() => progress(Math.min(7, lit + 1)), 380); await world.theme(settings.arena, settings.set, { instant: true }); clearInterval(tick); } catch (e) { console.error(e); if (settings.arena !== 'codien') { try { await world.theme('codien', 'codien', { instant: true }); } catch { fail('Không tải được bàn cờ. Kiểm tra mạng rồi tải lại trang.'); return; } } else { fail('Không tải được bàn cờ. Kiểm tra mạng rồi tải lại trang.'); return; } }
  progress(8); for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, () => audio.unlock(), { capture: true, passive: true });
  document.addEventListener('click', (e) => { if (e.target.closest?.('button, label.opt, label.sw') && !e.target.closest('.pick-silent')) audio.play('tap', { vol: 0.8 }); });
  world.stage.on({ lost: () => toast('Đồ họa bị gián đoạn, đang khôi phục', { warn: true }), restored: () => location.reload() });
  if (!q.has('still')) world.stage.start(); await app.open(app.parse()); found?.then((r) => r && r.m.attach(app, r.net)); await Promise.race([document.fonts?.ready, new Promise((ok) => setTimeout(ok, 1500))]); document.getElementById('load').classList.add('off'); globalThis.ready = true;
}
boot();
