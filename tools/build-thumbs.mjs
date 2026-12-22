// Sinh ảnh nhỏ cho giao diện: node tools/build-thumbs.mjs [quan|canh|het] [bộ,bộ] (cần Playwright và Python Pillow).
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import http from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const root = new URL('../', import.meta.url).pathname; const out = `${root}public/assets/img/`;
const T = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', woff2: 'font/woff2' };
const srv = http.createServer(async (q, s) => { try { const p = decodeURIComponent(q.url.split('?')[0]); const b = await readFile(root + p); s.writeHead(200, { 'content-type': T[p.split('.').pop()] ?? 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); } });
await new Promise((ok) => srv.listen(0, ok));
const [what, only] = process.argv.slice(2); const SETS = ['codien', 'cotrang', 'tayduky', 'truyentranh', 'sieuanhhung', 'khoi', 'neon'].filter((s) => !only || only.split(',').includes(s)); const dir = await mkdtemp(join(tmpdir(), 'cb-'));
const webp = (src, dst, size, quality) => execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]);w,h=int(sys.argv[3]),int(sys.argv[4]);im=im.resize((w,h),Image.LANCZOS) if im.size!=(w,h) else im;im.save(sys.argv[2],"WEBP",quality=int(sys.argv[5]),method=6)', src, dst, String(size[0]), String(size[1]), String(quality)]);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const run = async (list, fn) => { const q = [...list]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await fn(q.shift()); })); };
if (what !== 'canh') await run(SETS, async (id) => { const p = await b.newPage(); p.on('pageerror', (e) => console.log(id, e.message)); await p.goto(`http://localhost:${srv.address().port}/tools/preview/sprites.html?set=${id}`); await p.waitForFunction('window.ready', null, { timeout: 50000 }); const d = await p.evaluate('window.png'); await writeFile(`${dir}/${id}.png`, Buffer.from(d.split(',')[1], 'base64')); webp(`${dir}/${id}.png`, `${out}quan-${id}.webp`, [768, 294], 88); await p.close(); });
if (what !== 'quan') await run(SETS, async (id) => { const p = await b.newPage({ viewport: { width: 960, height: 600 } }); p.on('pageerror', (e) => console.log(id, e.message)); await p.goto(`http://localhost:${srv.address().port}/tools/preview/stage.html?arena=${id}&set=${id}&q=1&az=34&pol=68&zoom=.6&ly=.55&moves=e2e4%20e7e5%20g1f3%20b8c6%20f1c4%20f8c5%20d2d3%20g8f6`); await p.waitForFunction('window.ready', null, { timeout: 55000 }); await p.screenshot({ path: `${dir}/c-${id}.png` }); webp(`${dir}/c-${id}.png`, `${out}canh-${id}.webp`, [640, 400], 80); await p.close(); });
await b.close(); srv.close(); await rm(dir, { recursive: true });
