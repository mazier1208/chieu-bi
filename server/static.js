// Phục vụ tệp tĩnh: nén brotli/gzip, ETag, chặn đường dẫn ra ngoài thư mục.
import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { brotliCompress, gzip, constants } from 'node:zlib';
import { promisify } from 'node:util';
import { extname, join, resolve, sep } from 'node:path';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
const br = promisify(brotliCompress); const gz = promisify(gzip); const PACK = /^(text|application\/(json|manifest)|image\/svg)/;

export function statics(root) {
  const base = resolve(root); const cache = new Map();
  const load = async (file) => {
    const s = await stat(file); if (!s.isFile()) return null; const hit = cache.get(file); if (hit && hit.m === s.mtimeMs && hit.size === s.size) return hit;
    const body = await readFile(file); const type = TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream'; const e = { m: s.mtimeMs, size: s.size, body, type, tag: createHash('sha1').update(body).digest('base64url').slice(0, 20), packed: {} }; cache.set(file, e); return e;
  };
  const pack = (e, how) => (e.packed[how] ??= how === 'br' ? br(e.body, { params: { [constants.BROTLI_PARAM_QUALITY]: e.body.length > 5e5 ? 5 : 9, [constants.BROTLI_PARAM_SIZE_HINT]: e.body.length } }) : gz(e.body, { level: 7 }));
  return async (req, res, path) => {
    let p; try { p = decodeURIComponent(path); } catch { return false; } if (p.includes('\0')) return false; if (p.endsWith('/')) p += 'index.html'; const file = join(base, p); if (!file.startsWith(base + sep) || /(^|[\\/])\./.test(p)) return false;
    let e; try { e = await load(file); } catch { return false; } if (!e) return false; const heavy = /^(font|image)\//.test(e.type) || p.startsWith('/assets/') || p.startsWith('/vendor/');
    res.setHeader('ETag', `"${e.tag}"`); res.setHeader('Cache-Control', heavy ? 'public, max-age=86400, stale-while-revalidate=604800' : 'no-cache'); res.setHeader('Vary', 'Accept-Encoding'); if (req.headers['if-none-match']?.includes(e.tag)) { res.writeHead(304).end(); return true; }
    let { body } = e; const ok = String(req.headers['accept-encoding'] ?? ''); const how = PACK.test(e.type) && body.length > 900 ? (/\bbr\b/.test(ok) ? 'br' : /\bgzip\b/.test(ok) ? 'gzip' : '') : ''; if (how) { body = await pack(e, how); res.setHeader('Content-Encoding', how); }
    res.writeHead(200, { 'Content-Type': e.type, 'Content-Length': body.length }); res.end(req.method === 'HEAD' ? undefined : body); return true;
  };
}
