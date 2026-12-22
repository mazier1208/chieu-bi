// Chụp trang xem trước: node tools/preview/shot.mjs <đầu ra.png> "<query>" [rộng] [cao] [đường dẫn trang]
import { createRequire } from 'node:module';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const root = new URL('../../', import.meta.url).pathname;
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', css: 'text/css', svg: 'image/svg+xml' };
const srv = http.createServer(async (q, s) => { try { const p = decodeURIComponent(q.url.split('?')[0]); const b = await readFile(root + (p.endsWith('/') ? `${p}index.html` : p)); s.writeHead(200, { 'content-type': TYPES[p.endsWith('/') ? 'html' : p.split('.').pop()] ?? 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); } });
await new Promise((ok) => srv.listen(0, ok));
const jobs = []; const a = process.argv.slice(2);
for (let i = 0; i < a.length; i += 4) jobs.push({ out: a[i], query: a[i + 1] ?? '', w: Number(a[i + 2] ?? 1200), h: Number(a[i + 3] ?? 700) });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(jobs.map(async (j) => {
  const p = await b.newPage({ viewport: { width: j.w, height: j.h } });
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 1500))); p.on('pageerror', (e) => console.log('LỖI', e.message));
  await p.goto(`http://localhost:${srv.address().port}/tools/preview/${process.env.PAGE ?? ""}?${j.query}`);
  await p.waitForFunction('window.ready', null, { timeout: Number(process.env.WAIT ?? 50) * 1000 }).catch((e) => console.log('quá giờ', j.query));
  await p.screenshot({ path: j.out }); await p.close();
}));
await b.close(); srv.close();
