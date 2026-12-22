// Tải phông chữ (giấy phép OFL) từ Google Fonts về public/assets/fonts và sinh css/fonts.css.
import { writeFileSync, mkdirSync } from 'node:fs';

const FAMILIES = [
  ['Be Vietnam Pro', 'Be+Vietnam+Pro:wght@400;500;600;700;800'],
  ['Phudu', 'Phudu:wght@300..900'],
  ['Charm', 'Charm:wght@400;700'],
  ['Bangers', 'Bangers'],
  ['Saira Condensed', 'Saira+Condensed:wght@500;700;800'],
  ['Handjet', 'Handjet:wght@400..800'],
  ['Chakra Petch', 'Chakra+Petch:wght@500;600;700'],
  ['Yeseva One', 'Yeseva+One'],
];
const KEEP = ['vietnamese', 'latin', 'latin-ext'];
const dir = new URL('../public/assets/fonts/', import.meta.url);
mkdirSync(dir, { recursive: true });
let css = '/* Phông chữ giấy phép SIL OFL, sinh bởi tools/fetch-fonts.mjs */\n';
let total = 0;
for (const [name, query] of FAMILIES) {
  const res = await fetch(`https://fonts.googleapis.com/css2?family=${query}&display=swap`, { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36' } });
  if (!res.ok) { console.error(name, res.status); continue; }
  const text = await res.text();
  const seen = new Map();
  for (const m of text.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)) {
    if (!KEEP.includes(m[1])) continue;
    const url = m[2].match(/url\((https:[^)]+)\)/)[1];
    if (!seen.has(url)) {
      const file = `${name.toLowerCase().replace(/ /g, '-')}-${m[1]}-${seen.size}.woff2`;
      const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
      writeFileSync(new URL(file, dir), buf);
      total += buf.length;
      seen.set(url, file);
    }
    css += m[2].replace(/url\(https:[^)]+\)/, `url(../assets/fonts/${seen.get(url)})`).replace(/\s+/g, ' ') + '\n';
  }
  console.log(name, [...seen.values()].length, 'tệp');
}
writeFileSync(new URL('../public/css/fonts.css', import.meta.url), css);
console.log('tổng', (total / 1024).toFixed(0), 'KB');
