# Giữ Thành Phố (`sieuanhhung`)

Bản thử nghiệm. Bối cảnh mặc định là Siêu anh hùng, nhưng chơi được trên mọi bối cảnh.

## Luật cho người chơi

1. Có hai cụm trạm: **Trung tâm** d4, e4, d5, e5 và **Hai cánh** b4, g4, b5, g5. Mỗi lúc chỉ một cụm sáng, bắt đầu từ Trung tâm. Cứ 10 lượt đi (5 của Trắng, 5 của Đen) thì đổi cụm.
2. Cuối lượt của mình, bên nào có nhiều quân hơn địch trên trạm sáng được 1 điểm. Vua tính là 2 quân.
3. Ăn Tốt được 1 điểm, ăn quân khác được 2 điểm. Đen bắt đầu với 3 điểm.
4. Mỗi khi chạm 5, 10, 15, 20, 25 điểm thì được thêm 1 lượt năng lực, giữ tối đa 2.
5. Đủ 30 điểm trước hoặc chiếu hết là thắng. Cùng lúc cả hai thì tính là chiếu hết.

Dùng năng lực thay cho nước đi thường:

| Quân | Năng lực |
| --- | --- |
| Xe | Trượt xuyên qua đúng 1 quân, được ăn quân |
| Mã | Nhảy 3 ô rồi rẽ 1 ô, được ăn quân |
| Hậu | Nhảy một nước như Mã, được ăn quân |
| Tượng | Bước 1 ô ngang hoặc dọc vào ô trống |
| Tốt | Bước chéo lên 1 ô trống, không vào hàng cuối |
| Vua | Không có |

Năng lực không tạo ra chiếu, không ăn được Vua, và không được để Vua mình bị chiếu. Dùng được để thoát chiếu.

## Các tệp

- Luật: `public/js/modes/sieuanhhung.js`, các con số nằm trong `RULES`
- Máy đánh: `public/js/ai/variant.js`
- Trạm trên bàn: `public/js/scene/markers/sieuanhhung.js`
- Bảng điểm và hộp luật: `public/js/app/modehud.js`, màn vào ván: `public/js/app/screens/modes.js`
- Kiểm thử: `test/unit/mode-sieuanhhung.test.mjs`

## Chưa có

Chơi online, đổi phe cho ván xếp hạng, và chiêu kết liễu riêng của chế độ.
