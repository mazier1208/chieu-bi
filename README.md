# Chiếu Bí

Cờ vua 3D chạy trên trình duyệt. Mỗi lần ăn quân là một màn kết liễu dựng riêng cho quân và bối cảnh đó.

- **Bảy bối cảnh**: Cổ trang, Tây Du Ký, Truyện tranh, Siêu anh hùng, Thế giới khối, Neon, Cổ điển. Bối cảnh và bộ quân chọn riêng, ghép tùy ý.
- **48 chiêu kết liễu** (6 chiêu mỗi bộ, riêng Tây Du Ký 12 chiêu vì hai phe đánh khác nhau) và màn chiếu hết riêng. Có thể chọn đầy đủ, ngắn hoặc tắt.
- **Cách chơi**: với máy (7 cấp), online với bạn bè bằng link hoặc mã phòng, tìm đối thủ, hai người một máy, 36 thế cờ chiếu hết.
- **Tài khoản**: đăng ký, đăng nhập, mã khôi phục, hồ sơ, bạn bè, Elo, bảng xếp hạng, lịch sử ván.
- **Luật FIDE**: nhập thành, bắt tốt qua đường, phong cấp, chiếu hết, hết nước đi, lặp thế 3 và 5 lần, luật 50 và 75 nước, không đủ quân, hết giờ.

## Chạy trên máy của bạn

Cần [Node.js](https://nodejs.org) 22.13 trở lên.

```bash
npm install
npm start
```

Mở <http://localhost:3000>. Dữ liệu tài khoản nằm trong `data/chieubi.db` (SQLite), chép tệp này là sao lưu xong.

## Chơi với bạn bè

| Bạn bè ở đâu | Cách làm |
|---|---|
| Cùng Wi-Fi | Gửi địa chỉ `http://<IP máy bạn>:3000`. Xem IP bằng `ipconfig` (Windows) hoặc `ipconfig getifaddr en0` (Mac). |
| Ở xa, chơi tạm | Cài [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/) rồi chạy `cloudflared tunnel --url http://localhost:3000`, gửi địa chỉ `https` nó in ra. |
| Ở xa, chơi lâu dài | Đưa lên máy chủ như phần dưới. |

Trong trò chơi: **Chơi online**, chọn thời gian, **Tạo phòng**, rồi gửi link mời. Người nhận mở link là vào phòng, không bắt buộc có tài khoản. Ván chỉ tính Elo khi cả hai đã đăng nhập.

## Đưa lên mạng

**Docker** (máy chủ riêng, giữ dữ liệu trong ổ `chieubi`):

```bash
docker build -t chieu-bi .
docker run -d -p 3000:3000 -v chieubi:/data --name chieu-bi chieu-bi
```

**Render**: đẩy mã lên GitHub, vào Render chọn New > Blueprint, trỏ tới kho mã. Tệp `render.yaml` đã có sẵn cấu hình. Không cần điền gì để chạy. Gói miễn phí xóa đĩa mỗi lần khởi động lại, nên muốn giữ tài khoản và Elo thì tạo một PostgreSQL (Neon, Supabase hoặc Render), rồi thêm biến `DATABASE_URL` trong mục **Environment** của dịch vụ. Chuỗi này chứa mật khẩu, đừng đưa lên GitHub.

Khi đặt sau proxy riêng (Nginx, Caddy, cloudflared), hãy chuyển tiếp cả WebSocket ở `/ws` và đặt `TRUST_PROXY=1` để máy chủ nhận đúng địa chỉ người chơi và bật cookie bảo mật. Không đặt thì cả nhóm bị tính chung một địa chỉ, dễ chạm giới hạn 8 tài khoản mới mỗi giờ.

Nếu máy chủ không khởi động được, nó in lý do và cách sửa bằng tiếng Việt, ví dụ khi cổng đang bận hay PostgreSQL đòi mã hóa. Supabase dùng chứng chỉ riêng, nên cần thêm `sslrootcert` hoặc `uselibpqcompat=true` như lời nhắc đó.

| Biến môi trường | Mặc định | Ý nghĩa |
|---|---|---|
| `PORT` | `3000` | Cổng |
| `HOST` | `0.0.0.0` | Địa chỉ lắng nghe |
| `DATA_DIR` | `./data` | Thư mục chứa SQLite |
| `DATABASE_URL` | trống | Chuỗi kết nối PostgreSQL, có thì dùng thay SQLite |
| `TRUST_PROXY` | tự nhận trên Render, Fly, Railway, Cloud Run | `1` nếu đứng sau proxy bạn tin cậy |

Máy chủ chạy một tiến trình và giữ các phòng đang đấu trong bộ nhớ. Khởi động lại máy chủ sẽ hủy các ván đang dở, còn tài khoản, Elo và ván đã xong thì không mất.

## Tài khoản và dữ liệu cá nhân

- Chỉ lưu tên đăng nhập, tên hiển thị, hình đại diện, Elo, bạn bè và các ván đã đấu. Không hỏi email hay số điện thoại.
- Mật khẩu được băm bằng scrypt với muối riêng. Phiên đăng nhập nằm trong cookie `HttpOnly`, máy chủ chỉ giữ bản băm.
- Mã khôi phục hiện một lần lúc tạo tài khoản. Quên mật khẩu mà mất cả mã thì không lấy lại được tài khoản.
- Xóa tài khoản trong Hồ sơ là xóa ngay khỏi cơ sở dữ liệu. Ván đã đấu vẫn còn trong lịch sử của đối thủ.
- Ván với máy, cờ thế và cài đặt chỉ lưu trong trình duyệt.

## Phím tắt

| Phím | Tác dụng |
|---|---|
| Mũi tên trên bàn cờ, `Enter` | Chọn ô và đi quân |
| `←` `→` | Xem lại từng nước |
| `Space`, `Enter`, `Esc` hoặc chạm | Bỏ qua màn kết liễu |
| N | Bật hoặc tắt năng lực (Giữ Thành Phố), cân đẩu vân (Thỉnh Kinh) |

## Dành cho người sửa mã

```
public/            Trò chơi, chạy thẳng không cần bước build
  js/chess/        Luật cờ, khai cuộc, bộ giải chiếu hết (dùng chung với máy chủ)
  js/ai/           Máy đánh cờ, chạy trong Web Worker
  js/scene/        Bàn cờ, quân cờ, ánh sáng, bảy bối cảnh
  js/fx/           Đạo diễn, hạt, vỡ vụn và 48 chiêu kết liễu
  js/audio/        Nhạc và hiệu ứng tổng hợp bằng WebAudio
  js/app/          Giao diện và các màn hình
  js/net/          Kết nối online
server/            Máy chủ: tệp tĩnh, tài khoản, phòng đấu, cơ sở dữ liệu
tools/             Công cụ dựng mô hình quân cờ, ảnh nhỏ, cờ thế
test/unit/         Kiểm thử
```

```bash
npm test                 # luật cờ (có perft), máy đánh, máy chủ
npm run build:models     # dựng lại mô hình quân cờ sau khi sửa tools/sets
```

Muốn chạy kiểm thử máy chủ trên PostgreSQL, đặt `TEST_DATABASE_URL` trỏ tới một cơ sở dữ liệu trống.

## Bản quyền

Mã nguồn theo giấy phép MIT. Nhân vật, mô hình, hình ảnh và âm thanh đều được làm riêng cho trò chơi này; phần Siêu anh hùng và Thế giới khối chỉ lấy cảm hứng từ thể loại, không dùng nhân vật hay thương hiệu có sẵn. Three.js theo giấy phép MIT, các phông chữ theo giấy phép SIL Open Font License.
