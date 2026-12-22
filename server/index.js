// Máy chủ Chiếu Bí: tệp tĩnh, tài khoản và đấu trực tuyến trong cùng một tiến trình.
import http from 'node:http';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { openStore, tidyUrl } from './db.js';
import { api } from './api.js';
import { statics } from './static.js';
import { Hub } from './rooms.js';
import { explain } from './trouble.js';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'Cross-Origin-Opener-Policy': 'same-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'" };
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
// Trang trung gian cho liên kết mời, để ứng dụng nhắn tin hiện được tên trò chơi và mã phòng.
const invite = (code) => `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>Vào bàn cờ ${esc(code)}</title><meta property="og:title" content="Vào bàn cờ Chiếu Bí, mã ${esc(code)}"><meta property="og:description" content="Bấm để vào phòng và đấu cờ vua 3D ngay trên trình duyệt."><meta name="viewport" content="width=device-width"><meta http-equiv="refresh" content="0;url=/#/phong/${esc(code)}"></head><body style="background:#0c090b;color:#eee;font-family:system-ui;padding:40px"><a style="color:#f4c961" href="/#/phong/${esc(code)}">Vào phòng ${esc(code)}</a></body></html>`;

export async function createServer({ url = '', dir = `${HERE}../data`, root = `${HERE}../public`, trustProxy = false, hub: opt, limits } = {}) {
  const db = await openStore({ url, dir }); const hub = new Hub(db, opt); const web = api({ db, hub, trustProxy, limits }); const files = statics(root);
  const server = http.createServer(async (req, res) => {
    for (const k in HEADERS) res.setHeader(k, HEADERS[k]); const path = (req.url ?? '/').split('?')[0];
    try {
      if (path === '/healthz') { await db.ping(); res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; } if (path.startsWith('/api/')) { await web.handle(req, res, path); return; } if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
      const p = /^\/p\/([A-Za-z0-9-]{4,12})$/.exec(path); if (p) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }).end(invite(p[1].toUpperCase())); return; }
      if (!(await files(req, res, path))) res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Không tìm thấy trang này.');
    } catch (e) { console.error('Lỗi máy chủ', path, e); if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Máy chủ gặp lỗi.'); }
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
  server.on('upgrade', async (req, socket, head) => {
    const no = (s) => { socket.end(`HTTP/1.1 ${s}\r\nConnection: close\r\n\r\n`); }; socket.on('error', () => {});
    try { if ((req.url ?? '').split('?')[0] !== '/ws') { no('404 Not Found'); return; } if (!req.headers.origin || !web.sameOrigin(req)) { no('403 Forbidden'); return; } const who = await web.identity(req); if (!who) { no('401 Unauthorized'); return; } wss.handleUpgrade(req, socket, head, (ws) => hub.open(ws, who)); } catch (e) { console.error('Lỗi kết nối', e); no('500 Internal Server Error'); }
  });
  const sweep = setInterval(() => db.sweep(Date.now()).catch(() => {}), 6 * 36e5); sweep.unref();
  return { server, hub, db, close: async () => { clearInterval(sweep); hub.stop(); web.stop(); wss.close(); await new Promise((ok) => { server.close(ok); server.closeAllConnections(); }); await db.close(); } };
}

// Chỉ tự chạy khi được gọi thẳng. So theo đường dẫn thật để vẫn đúng khi thư mục nằm sau liên kết tượng trưng.
const direct = () => { try { return realpathSync(process.argv[1]) === fileURLToPath(import.meta.url); } catch { return false; } };
if (direct()) {
  const E = process.env; const port = Number(E.PORT) || 3000; const dir = E.DATA_DIR || fileURLToPath(new URL('../data', import.meta.url)); const url = tidyUrl(E.DATABASE_URL);
  const fail = (e) => { const why = explain(e, { port, dir, url }); console.error(why ? `Không khởi động được máy chủ.\n${why}` : e); process.exit(1); };
  const app = await createServer({ url, dir, trustProxy: E.TRUST_PROXY ? E.TRUST_PROXY !== '0' : Boolean(E.RENDER || E.FLY_APP_NAME || E.RAILWAY_ENVIRONMENT || E.K_SERVICE) }).catch(fail);
  app.server.once('error', fail); app.server.listen(port, E.HOST || '0.0.0.0', () => { console.log(`Chiếu Bí đang chạy tại http://localhost:${port} (kho dữ liệu: ${app.db.kind})`); });
  let closing = false; for (const s of ['SIGINT', 'SIGTERM']) process.on(s, async () => { if (closing) return; closing = true; console.log('Đang tắt máy chủ'); await app.close(); process.exit(0); });
}
