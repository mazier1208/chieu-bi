# Thỉnh Kinh (`tayduky`)

Bản thử nghiệm. Bối cảnh và bộ quân mặc định là Cổ trang, nhưng chơi được trên mọi bối cảnh.

## Luật cho người chơi

1. Vua Trắng là **Đường Tăng**, Hậu Trắng có từ đầu ván là **Ngộ Không**. Hậu phong cấp không phải Ngộ Không.
2. Trắng thắng khi Đường Tăng bước lên hàng 8 bằng một nước hợp lệ, hoặc khi chiếu hết. Đen chỉ thắng bằng chiếu hết.
3. **Cân đẩu vân**: 3 lượt cả ván, dùng thay nước đi thường. Ngộ Không bay tới bất kỳ ô trống nào, không ăn quân, không được chiếu Vua Đen, và Đường Tăng phải an toàn.
4. **Phân thân khỉ**: Ngộ Không bị ăn thì 6 lượt sau có một Mã Trắng hiện ở d1. Nếu d1 có quân thì lấy ô trống đầu tiên trong c1, e1, b1, f1, a1, g1, h1. Chỉ một lần, và các lượt mây còn lại mất hết.
5. **Yêu quái chặn đường**: ở lượt 12, 24, 36, 48, Đen đi xong thì chọn 1 ô trống ở hàng 7 để gọi Tiểu yêu, đi như Tốt Đen. Hàng 7 hết chỗ thì lần đó mất.
6. **Chia yêu**: hai người chơi với nhau thì một người chọn số Tiểu yêu (0 tới 8, mặc định 4), người kia chọn cầm Trắng hay Đen.

"Lượt" ở đây là ply: Trắng đi rồi Đen đi tính là 2.

## Những chỗ luật gốc chưa nói rõ, đã chọn như sau

- Không được gọi Tiểu yêu vào ô chiếu ngay Đường Tăng, theo luật chung "năng lực không tạo ra chiếu".
- Phân thân tới giờ hiện mà sẽ chiếu Vua Đen ngay sau nước của Đen thì hoãn sang ply sau.
- Cùng một nước vừa chiếu hết vừa tới đích thì ghi là chiếu hết.
- Trắng luôn còn đường tới đích nên không có hòa "không đủ quân chiếu hết".

## Cách ghi nước đi

- Cân đẩu vân: `pw:d1h5` trong danh sách nước, `*Qd1-h5` trong PGN.
- Nước có gọi yêu mang luôn ô gọi: `c6b8@g7`, trong PGN là `Nb8@g7`. Nhờ vậy hoãn, xem lại và gửi qua mạng không cần thêm loại lượt mới.
- Số Tiểu yêu nằm ở thẻ PGN `Imps`, và ở `start: { imps }` khi tạo ván.

## Các tệp

- Luật: `public/js/modes/tayduky.js`, các con số nằm trong `RULES`
- Máy đánh: `public/js/ai/variant.js`
- Vật trên bàn: `public/js/scene/markers/tayduky.js`
- Bảng thông tin và hộp luật: `public/js/app/modehud-tayduky.js`, màn vào ván: `public/js/app/screens/modes.js`
- Kiểm thử: `test/unit/mode-tayduky.test.mjs`

## Chưa có

Bộ quân, bối cảnh và chiêu kết liễu riêng theo Tây du ký, chơi online, trận hai ván đổi bên.
