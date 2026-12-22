// Hộp cài đặt, mở được ở mọi nơi kể cả trong ván.
import { h, dialog, choice, toggle, slider, btn } from '../dom.js';
import { settings, change } from '../store.js';
import { audio } from '../../audio/index.js';
import { QUALITY } from '../../scene/stage.js';

export function settingsDialog(app) {
  return dialog((close) => [h('h2', {}, 'Cài đặt'),
    choice({ legend: 'Chất lượng hình ảnh', value: settings.quality, n: 5, onchange: (v) => change({ quality: v }), options: [{ value: 'auto', label: 'Tự động' }, ...QUALITY.map((q, i) => ({ value: i, label: q.name }))] }),
    choice({ legend: 'Màn kết liễu khi ăn quân', value: settings.finisher, n: 3, onchange: (v) => change({ finisher: v }), options: [{ value: 'full', label: 'Đầy đủ', note: 'có máy quay' }, { value: 'short', label: 'Ngắn', note: 'giữ góc nhìn' }, { value: 'off', label: 'Tắt', note: 'chỉ đi quân' }] }),
    h('.f', { style: { gap: '14px' } }, slider({ label: 'Âm thanh', value: settings.sfx, oninput: (v) => audio.set({ sfx: v }), onchange: (v) => { change({ sfx: v, sound: v > 0 || settings.sound }); audio.play('place'); } }), slider({ label: 'Nhạc nền', value: settings.music, oninput: (v) => audio.set({ music: v }), onchange: (v) => change({ music: v }) })),
    h('.f', { style: { gap: '4px' } }, toggle({ label: 'Hiện các ô đi được', note: 'Khi chọn một quân', value: settings.hints, onchange: (v) => { change({ hints: v }); app.match?.paint(); } }), toggle({ label: 'Đi trước khi tới lượt', note: 'Chỉ khi chơi online: nước đi được thực hiện ngay lúc tới lượt bạn', value: settings.premove, onchange: (v) => change({ premove: v }) }), toggle({ label: 'Giảm chuyển động', note: 'Không rung màn hình, không chớp sáng mạnh', value: settings.calm, onchange: (v) => change({ calm: v }) })),
    btn('Xong', () => close(), { cls: 'pri' })], { label: 'Cài đặt', cls: 'wide' });
}
