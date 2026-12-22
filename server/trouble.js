// Đổi lỗi lúc khởi động thành lời dễ hiểu kèm cách sửa. Trả về null nếu là lỗi lạ, khi đó in nguyên lỗi gốc.
const SELF_SIGNED = ['SELF_SIGNED_CERT_IN_CHAIN', 'DEPTH_ZERO_SELF_SIGNED_CERT', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY'];
const OFFLINE = ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'EHOSTUNREACH', 'ENETUNREACH', 'ECONNRESET'];
const add = (url, param) => `thêm ${url.includes('?') ? '&' : '?'}${param} vào cuối DATABASE_URL`;

export function explain(e, { port = 3000, dir = 'data', url = '' } = {}) {
  const code = e?.code ?? ''; const text = String(e?.message ?? '');
  if (code === 'EADDRINUSE') return `Cổng ${port} đang có chương trình khác dùng (có thể trò chơi đã chạy sẵn).\nTắt chương trình đó, hoặc đổi cổng: PORT=${port + 1} npm start (PowerShell: $env:PORT=${port + 1}; npm start)`;
  if (code === 'EACCES' && e.syscall === 'listen') return `Hệ điều hành không cho dùng cổng ${port}. Hãy chọn cổng từ 1024 trở lên, ví dụ PORT=3000.`;
  if (code === 'ERR_UNKNOWN_BUILTIN_MODULE') return `Cần Node.js 22.13 trở lên, máy đang dùng ${process.version}. Tải bản mới tại https://nodejs.org rồi chạy lại.`;
  if (!url) return ['EACCES', 'EPERM', 'EROFS', 'ENOSPC', 'ENOTDIR', 'EEXIST'].includes(code) || (code === 'ERR_SQLITE_ERROR' && /open|readonly|disk/i.test(text)) ? `Không ghi được dữ liệu vào thư mục ${dir} (${text}).\nKiểm tra quyền ghi và dung lượng đĩa, hoặc đặt DATA_DIR sang thư mục khác.` : null;
  if (SELF_SIGNED.includes(code)) return `PostgreSQL dùng chứng chỉ riêng nên không xác minh được.\nCách chắc nhất: tải chứng chỉ của nhà cung cấp, rồi ${add(url, 'sslrootcert=/đường/dẫn/ca.crt')}.\nCách nhanh: ${add(url, 'uselibpqcompat=true')} (vẫn mã hóa nhưng không kiểm tra chứng chỉ).`;
  if (code === '28P01') return 'PostgreSQL từ chối: sai tên hoặc mật khẩu trong DATABASE_URL. Ký tự đặc biệt trong mật khẩu phải viết dạng %xx.';
  if (/no encryption|SSL\/TLS required|SSL connection is required|SSL off/i.test(text)) return `PostgreSQL đòi kết nối mã hóa. Hãy ${add(url, 'sslmode=require')}.`;
  if (/does not support SSL/i.test(text)) return 'PostgreSQL này không bật mã hóa. Hãy bỏ sslmode khỏi DATABASE_URL, hoặc bật SSL ở máy chủ dữ liệu.';
  if (code === '28000') return `PostgreSQL không cho tài khoản này kết nối (${text}).`;
  if (code === '3D000') return 'Cơ sở dữ liệu ghi trong DATABASE_URL chưa có. Hãy tạo nó trước, hoặc sửa lại tên.';
  if (code === '42501') return 'Tài khoản PostgreSQL trong DATABASE_URL không có quyền tạo bảng.';
  if (OFFLINE.includes(code) || /timeout/i.test(text)) return `Không nối được tới PostgreSQL (${code || text}). Kiểm tra địa chỉ và cổng trong DATABASE_URL.`;
  if (code === 'ERR_INVALID_URL') return 'DATABASE_URL viết sai dạng. Mẫu đúng: postgresql://tên:mật-khẩu@địa-chỉ:5432/tên-cơ-sở-dữ-liệu\nChưa có PostgreSQL thì để trống biến này, trò chơi vẫn chạy nhưng tài khoản có thể mất khi máy chủ khởi động lại.';
  return null;
}
