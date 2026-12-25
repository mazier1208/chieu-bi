// Biểu tượng giao diện và hình quân cờ phẳng, tự vẽ bằng SVG.
const NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7', plus: 'M12 5v14M5 12h14',
  sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', mute: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
  tune: 'M4 7h9M17.5 7H20M4 17h2.5M11 17h9M15.2 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM8.8 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', flip: 'M4 8h14l-3.5-3.5M20 16H6l3.5 3.5', undo: 'M9 14L4 9l5-5M4 9h9.5a5.5 5.5 0 0 1 0 11H11',
  hint: 'M9.3 18h5.4M10 21h4M12 3a6 6 0 0 0-3.7 10.7c.7.6 1 1.3 1 2.2v.1h5.4v-.1c0-.9.300-1.6 1-2.2A6 6 0 0 0 12 3z', flag: 'M5.5 21V4M5.5 4.5c5-3 8 2.5 13.5-.5v9c-5.5 3-8.5-2.5-13.5.500',
  draw: 'M5 9h14M5 15h14', top: 'M4.5 4.5h15v15h-15zM4.5 12h15M12 4.5v15', cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5', list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
  play: 'M8 5l11 7-11 7z', pause: 'M8.5 5v14M15.5 5v14', first: 'M18 6l-7 6 7 6M7 6v12', prev: 'M15 6l-7 6 7 6', next: 'M9 6l7 6-7 6', last: 'M6 6l7 6-7 6M17 6v12',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6', cup: 'M7.5 4h9v5.5a4.5 4.5 0 0 1-9 0zM7.5 5.5H4c0 3 1.2 5 3.7 5M16.5 5.5H20c0 3-1.2 5-3.7 5M12 14v3.5M8.5 20.5h7c0-2-1.3-3-3.5-3s-3.5 1-3.5 3z',
  book: 'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5v13', copy: 'M9 9h11v11H9zM5.5 15H4V4h11v1.5', link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  chat: 'M4 5h16v11H10.5L6 20v-4H4z', eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  chant: 'M4.5 13a7.5 4.5 0 0 0 15 0 7.5 4.5 0 0 0-15 0M8.5 9.3C8.5 6 10 4.5 12 4.5s3.5 1.5 3.5 4.8M12 4.5V2.5',
  rain: 'M7 14h10.3a3.4 3.4 0 0 0 .5-6.7A5.5 5.5 0 0 0 7.2 6.5 3.8 3.8 0 0 0 7 14zM8 17l-1.2 3.5M12.5 17l-1.2 3.5M17 17l-1.2 3.5',
  weight: 'M7 9h10l2.500 11h-15zM12 9a2.700 2.700 0 1 0 0-5.400A2.700 2.700 0 0 0 12 9z', knife: 'M12 3l3 9v3H9v-3zM7.500 15h9M12 15v6', dice: 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01', swap: 'M4 8h13l-3.500-3.500M20 16H7l3.500 3.500', basket: 'M4 10h16l-2 10H6zM7.500 10a4.500 5.500 0 0 1 9 0M9.500 13v4M14.500 13v4', cock: 'M6 20c0-6 2-9 6-9V7a3 3 0 0 1 6 0l2 1.500-2 1V14c0 4-3 6-6 6zM13 4.500l1.500-2 1.500 1.500L17.500 3M6 20H4c-.5-4 1-7 3-8', needle: 'M19 5L8 16M19 5a1.500 1.500 0 0 0-2-1.500M8 16l-4 4M4 13c2 0 3 1 3 3s2 3 4 3 3-2 5-2', bell: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 21h4M12 5V3', hand: 'M8 13V6.500a1.500 1.500 0 0 1 3 0V11V5a1.500 1.500 0 0 1 3 0v6V6.500a1.500 1.500 0 0 1 3 0V15c0 4-2 6-5.500 6S7 19 5.500 16L4 13.500c1-1.300 2.500-1 4 .500', razor: 'M4 15L15 4l4 4L8 19zM8 19l-3 2M12 11l3 3', mask: 'M5 6c4-2 10-2 14 0 0 8-2 13-7 14-5-1-7-6-7-14zM8.500 11h2M13.500 11h2M9.500 15.500c1.500 1 3.500 1 5 0', drop: 'M12 3.500c4 5 6 8 6 10.700a6 6 0 0 1-12 0c0-2.700 2-5.700 6-10.700z', fan: 'M12 20L4 9c4-5 12-5 16 0zM12 20V5.500M12 20L8 6.300M12 20l4-13.700',
  raft: 'M4 7h16M4 12h16M4 17h16M8 5v14M16 5v14',
  letter: 'M4 6h16v12H4zM4 6.5l8 6.5 8-6.5', heart: 'M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.4 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  star: 'M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.8l6-.8z',
  cloud: 'M7 18.5h10.3a3.7 3.7 0 0 0 .6-7.3A6 6 0 0 0 6.6 9.9 4.4 4.4 0 0 0 7 18.5z', home: 'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z', again: 'M20 11a8 8 0 1 0-2.3 6M20 5v6h-6', exit: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9', dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01', bolt: 'M13 3L5 14h6l-1 7 8-11h-6z', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
};
export function icon(name, size = 22) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICONS[name] ?? ''); s.append(p); return s;
}

// Hình quân cờ phẳng, khung 40×40.
const BASE = 'M9.5 33.2h21v3.3h-21z';
export const GLYPH = {
  1: 'M20 8.5a5.3 5.3 0 0 0-3.3 9.4c-2.3.800-3.5 2-3.5 3.4h3.5c-.3 4-1.9 7-4.7 9.7v1h16v-1c-2.8-2.7-4.4-5.7-4.7-9.7h3.5c0-1.4-1.2-2.6-3.5-3.4A5.3 5.3 0 0 0 20 8.5z',
  2: 'M12.6 32c-.2-6.3 5.5-8.6 6.2-12.6-1.7 1.5-3.7 2-5 3.2-1.1 1.1-2.5 1.4-3.6.400-1-.9-1-2.3-.2-3.4 2-2.7 2.9-5.3 4.9-7.7L14.5 6.5l4.5 2.9c7.2.200 11.5 6 11.5 14 0 3.1-.6 5.9-1 8.6z',
  3: 'M20 4.8a2.1 2.1 0 0 0-1.2 3.8c-4.3 3.3-6.3 7-6.3 10.2 0 2.7 1.2 4.5 3.1 5.7-.5 2.7-1.6 4.5-3.6 5.9V32h16v-1.6c-2-1.4-3.1-3.2-3.6-5.9 1.9-1.2 3.1-3 3.1-5.7 0-1.5-.4-3-1.2-4.6l-5 5.6-1.7-1.5 5.3-6a21 21 0 0 0-3.7-3.7A2.1 2.1 0 0 0 20 4.8z',
  4: 'M10.8 7.5h4.3v3.2h2.8V7.5h4.2v3.2h2.8V7.5h4.3v7.6l-3.2 2.7v9.7l3.2 3V32H10.8v-1.5l3.2-3v-9.7l-3.2-2.7z',
  5: 'M20 5a2.2 2.2 0 0 1 1.1 4.1l3.2 7.7 4.3-5.6a2.1 2.1 0 1 1 1.9 1.1L27.7 24.5c-.4 2.2 0 4 1.2 5.9V32H11.1v-1.6c1.2-1.9 1.6-3.7 1.2-5.9L9.5 12.3a2.1 2.1 0 1 1 1.9-1.1l4.3 5.6 3.2-7.7A2.2 2.2 0 0 1 20 5z',
  6: 'M18.7 3.2h2.6v2.7H24v2.6h-2.7v3.2c4.7-1.3 9.5 1 9.5 5.8 0 3.7-2.8 6.4-4.1 8.9-.7 1.4-.6 2.7.400 4V32H12.9v-1.6c1-1.3 1.1-2.6.400-4-1.3-2.5-4.1-5.2-4.1-8.9 0-4.8 4.8-7.1 9.5-5.8V8.5H16V5.9h2.7z',
};
export function glyph(type, color, size = 20) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '6 1 28 38'); s.setAttribute('width', size * 0.74); s.setAttribute('height', size); s.setAttribute('class', `gl ${color ? 'b' : 'w'}`); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', GLYPH[type] + BASE); s.append(p);
  if (type === 2) { const e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', 18.2); e.setAttribute('cy', 14.4); e.setAttribute('r', 1.3); e.setAttribute('class', 'e'); s.append(e); }
  return s;
}
// Bàn cờ phẳng nhỏ cho phần luật chơi và cờ thế. fen: chỉ phần quân; marks: { e4: 'dot' | 'hit' | 'from' | 'to' | 'bad' }
export function miniBoard(fen, marks = {}, { side = 0, label } = {}) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 320 320'); s.setAttribute('class', 'mini'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', label ?? 'Bàn cờ minh họa');
  const add = (tag, a, cls) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (cls) e.setAttribute('class', cls); s.append(e); return e; };
  const pos = (f, r) => (side ? [(7 - f) * 40, r * 40] : [f * 40, (7 - r) * 40]);
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const [x, y] = pos(f, r); add('rect', { x, y, width: 40, height: 40 }, (f + r) % 2 ? 'l' : 'd'); }
  const sq = (n) => pos(n.charCodeAt(0) - 97, Number(n[1]) - 1);
  for (const [n, k] of Object.entries(marks)) { const [x, y] = sq(n); if (k === 'from' || k === 'to' || k === 'bad') add('rect', { x, y, width: 40, height: 40 }, `m-${k}`); }
  const T = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
  fen.split(' ')[0].split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) { f += Number(ch); continue; } const [x, y] = pos(f, 7 - i); const low = ch.toLowerCase(); const g = add('g', { transform: `translate(${x} ${y})` }, `gl ${ch === low ? 'b' : 'w'}`); const p = document.createElementNS(NS, 'path'); p.setAttribute('d', GLYPH[T[low]] + BASE); g.append(p); if (low === 'n') { const e = document.createElementNS(NS, 'circle'); e.setAttribute('cx', 18.2); e.setAttribute('cy', 14.4); e.setAttribute('r', 1.3); e.setAttribute('class', 'e'); g.append(e); } f++; } });
  for (const [n, k] of Object.entries(marks)) { const [x, y] = sq(n); if (k === 'dot') add('circle', { cx: x + 20, cy: y + 20, r: 6.5 }, 'm-dot'); else if (k === 'hit') add('circle', { cx: x + 20, cy: y + 20, r: 16.5 }, 'm-hit'); }
  return s;
}
