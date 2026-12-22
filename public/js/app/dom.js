// Tiện ích dựng giao diện: tạo phần tử, ảnh quân cờ, nhóm chọn, hộp thoại, thông báo.
import { icon, glyph } from './art.js';

export const $ = (s, el = document) => el.querySelector(s);
export function h(sel, props, ...kids) {
  const parts = sel.split(/(?=[.#])/); const el = document.createElement(/^[.#]/.test(parts[0]) ? 'div' : parts.shift());
  for (const r of parts) { if (r[0] === '.') el.classList.add(r.slice(1)); else el.id = r.slice(1); }
  if (props !== undefined && props !== null && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props ?? {})) {
    if (v === undefined || v === null) continue;
    if (k.startsWith('aria-')) { el.setAttribute(k, String(v)); continue; }
    if (v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className += ` ${v}`; else if (k === 'style') { for (const [a, b] of Object.entries(v)) el.style.setProperty(a, b); } else if (k === 'data') Object.assign(el.dataset, v);
    else if (k in el && !k.includes('-') && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v === true ? '' : v);
  }
  put(el, kids); return el;
}
export function put(el, ...kids) { for (const k of kids.flat(Infinity)) if (k !== null && k !== undefined && k !== false && k !== '') el.append(k.nodeType ? k : String(k)); return el; }
// Thay nội dung mà không làm rơi tiêu điểm bàn phím: nút vẽ lại cùng tên (hoặc cùng vị trí nếu cụm nút giữ nguyên số lượng) nhận lại tiêu điểm.
const FOCUS = 'button, input, select, textarea, a[href]'; const nameOf = (b) => b.getAttribute('aria-label') || b.textContent;
export function fill(el, ...kids) {
  const now = document.activeElement; const on = now && now !== el && el.contains(now) ? now : null; const was = on ? [...el.querySelectorAll(FOCUS)] : []; const name = on && nameOf(on);
  el.replaceChildren(); put(el, kids); if (!on || document.activeElement === on) return el;
  const all = [...el.querySelectorAll(FOCUS)]; const next = on.isConnected ? on : all.find((b) => b.tagName === on.tagName && nameOf(b) === name) ?? (all.length === was.length ? all[was.indexOf(on)] : null); next?.focus({ preventScroll: true }); return el;
}

// Ảnh quân cờ 3D. type 1..6, color 0/1
export const piece = (set, type, color = 0, cls = '') => h('i', { class: `pc ${cls}`, data: { set }, 'aria-hidden': 'true', style: { 'background-position': `${(type - 1) * 20}% ${color * 100}%` } });
export const btn = (label, onclick, { cls = '', ic, ...o } = {}) => h('button', { type: 'button', class: `btn ${cls}`, onclick, ...o }, ic && icon(ic, 20), label);
export const ib = (ic, label, onclick, o = {}) => h('button.ib', { type: 'button', 'aria-label': label, title: label, onclick, ...o }, icon(ic));

let uid = 0;
// Nhóm nút chọn một. options: [{ value, label, note, art }]
export function choice({ legend, options, value, onchange, n, cls = '', hideLegend }) {
  const name = `c${++uid}`;
  return h('fieldset.f', {}, legend && h('legend', { class: hideLegend ? 'sr' : '' }, legend), h('div', { class: `opts ${cls}`, style: { '--n': n ?? options.length } }, options.map((o) => h('label.opt', {}, h('input', { type: 'radio', name, value: String(o.value), checked: o.value === value, 'aria-label': o.aria ?? undefined, onchange: () => onchange(o.value) }), h('span', {}, o.art, o.label, o.note && h('small', {}, o.note))))));
}
export function toggle({ label, note, value, onchange }) { return h('label.sw', {}, h('input', { type: 'checkbox', role: 'switch', checked: value, onchange: (e) => onchange(e.target.checked) }), h('b', {}, label), note && h('small', {}, note), h('i', { 'aria-hidden': 'true' })); }
export function slider({ label, value, onchange, oninput }) {
  const out = h('span.num.dim', {}, `${Math.round(value * 100)}%`);
  const inp = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(value * 100)), 'aria-label': label, style: { '--v': `${value * 100}%` }, oninput: () => { const v = inp.value / 100; inp.style.setProperty('--v', `${v * 100}%`); out.textContent = `${inp.value}%`; oninput?.(v); }, onchange: () => onchange?.(inp.value / 100) });
  return h('.rg', {}, h('b.lb', {}, label), out, inp);
}
export function tabs(list, value, onchange, label) {
  const el = h('.tabs', { role: 'tablist', 'aria-label': label });
  const set = (v) => { for (const b of el.children) { const on = b.dataset.v === v; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; } };
  put(el, list.map(([v, t]) => h('button', { type: 'button', role: 'tab', data: { v }, onclick: () => { set(v); onchange(v); }, onkeydown: (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const a = [...el.children]; const b = a[(a.indexOf(e.currentTarget) + d + a.length) % a.length]; b.focus(); b.click(); } }, t))); set(value); return el;
}

// ---- Thông báo và hộp thoại ----
export function toast(text, { warn = false, ms = 3200 } = {}) {
  const box = $('#toasts'); const top = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body; if (box.parentNode !== top) top.append(box); const t = h('.toast', { class: warn ? 'warn' : '' }, text); while (box.children.length > 2) box.firstChild.remove(); box.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
}
export function say(text) { const s = $('#say'); s.textContent = ''; setTimeout(() => { s.textContent = text; }, 30); }

// Mở hộp thoại. build(close) trả về các phần tử; promise trả về giá trị truyền cho close().
export function dialog(build, { cls = '', closable = true, label, onopen } = {}) {
  return new Promise((done) => {
    const d = h('dialog', { class: cls, 'aria-label': label }); let out;
    const close = (v) => { out = v; d.close(); };
    d.addEventListener('close', () => { const box = $('#toasts'); if (d.contains(box)) document.body.append(box); d.remove(); done(out); });
    d.addEventListener('cancel', (e) => { if (!closable) e.preventDefault(); });
    if (closable) d.addEventListener('pointerdown', (e) => { if (e.target === d) close(); });
    const body = h('.dlg', { tabindex: '-1' }); put(d, h('.face', {}, closable && ib('close', 'Đóng', () => close(), { class: 'x' }), body)); put(body, build(close, d));
    $('#ui').append(d); d.close_ = close; d.showModal(); onopen?.(d); (d.querySelector('[autofocus]') ?? body).focus({ preventScroll: true });
  });
}
export const confirmBox = (title, text, yes, { no = 'Để sau', danger = false } = {}) => dialog((close) => [h('h2', {}, title), text && h('p.dim', {}, text), h('.row', {}, btn(no, () => close(false)), btn(yes, () => close(true), { cls: danger ? 'pri' : 'pri', autofocus: true }))], { label: title }).then(Boolean);

export async function copyText(text, done = 'Đã sao chép') {
  try { await navigator.clipboard.writeText(text); toast(done); return true; } catch { /* thử cách cũ */ }
  // Trang http trong mạng nhà không có clipboard. Hộp thoại đang mở khóa mọi thứ bên ngoài nó, nên ô tạm phải nằm trong hộp đó mới chọn được chữ.
  const back = document.activeElement; const ring = Boolean(back?.matches(':focus-visible')); const t = h('textarea', { style: { position: 'fixed', top: '0', left: '0', opacity: '0', 'font-size': '16px' }, readonly: true }); t.value = text; ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body).append(t); t.focus({ preventScroll: true }); t.select(); t.setSelectionRange(0, t.value.length); let ok = false; try { ok = document.activeElement === t && t.selectionEnd === t.value.length && document.execCommand('copy'); } catch { /* không hỗ trợ */ } t.remove(); back?.focus?.({ preventScroll: true, focusVisible: ring });
  if (ok) toast(done); else dialog(() => [h('h2', {}, 'Sao chép thủ công'), h('textarea.in', { rows: '6', readonly: true }, text)], { label: 'Sao chép' });
  return ok;
}
export { icon, glyph };
// Đang chạy trên trang artifact của Claude. Thẻ claude-share bọc quanh một nút để nút đó mở bảng Chia sẻ của trang, và tự ẩn khi không dùng được.
export const IN_CLAUDE = Boolean(globalThis.claude?.use);
export const shareTag = (button) => h('claude-share', { hidden: true }, button);
