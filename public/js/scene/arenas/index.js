// Danh mục bối cảnh, chỉ tải mã khi cần.
export const ARENAS = {
  codien: { name: 'Cổ điển', load: () => import('./codien.js') },
  cotrang: { name: 'Cổ trang', load: () => import('./cotrang.js') },
  tayduky: { name: 'Tây Du Ký', load: () => import('./tayduky.js') },
  truyentranh: { name: 'Truyện tranh', load: () => import('./truyentranh.js') },
  sieuanhhung: { name: 'Siêu anh hùng', load: () => import('./sieuanhhung.js') },
  khoi: { name: 'Thế giới khối', load: () => import('./khoi.js') },
  neon: { name: 'Neon', load: () => import('./neon.js') },
};
