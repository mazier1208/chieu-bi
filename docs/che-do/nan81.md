# 81 nạn (`nan81`)

Bản thử nghiệm. Đã chơi được trọn chương 1 (màn 1 đến 9). Địa chỉ: `#/81-nan`, vào thẳng một màn bằng `#/81-nan/8`.

## Luật chung

1. Người chơi luôn cầm Trắng, đấu với máy cấp 1. Mỗi màn có một mục tiêu và một luật lạ.
2. Một nước là Trắng đi rồi Đen đáp. Màn "tới hàng" tính hạn ngay sau nước cuối của Trắng; màn cầm cự và màn trôi bè tính sau khi Đen đáp.
3. Chiếu hết Vua Đen thì cũng qua màn, dù mục tiêu là gì. Đen hết nước đi ở màn cầm cự cũng tính là qua. Màn có hạn nước thì không hòa vì lặp thế.
4. Ba sao: qua màn; không mất đồ đệ (màn 1 đến 7 là không bấm Hoãn); thử thách riêng. Chơi lại thì sao cộng dồn.
5. Ngộ Không chỉ có từ màn 8. Bị ăn thì 6 lượt sau có phân thân, giống Thỉnh Kinh.
6. Qua một màn thì mở màn sau. Công tắc "Mở hết để chơi thử" nằm dưới danh sách chương 1.

## Chín màn

- **1. Kim Thiền bị đày**: Vua Trắng đi từ hàng 8 về hàng 1 trong 12 nước.
- **2. Vừa ra đời suýt bị giết**: cầm cự 8 nước. Vua không tự đi, bị chiếu thì phải chặn hoặc ăn quân chiếu.
- **3. Đầy tháng bị thả trôi sông**: sau mỗi nước của Đen, Vua tự trôi một ô sang phải trên hàng 4. Ô trước có quân hoặc bị Đen ngắm thì dừng. Tới h4 trong 16 nước. Trên ô sông trống chỉ Mã và Tượng dừng được. Kịch bản gốc cho 14 nước và Đen có thêm Tượng e6; đã bớt vì đo thấy quá khó.
- **4. Tìm cha mẹ, báo oan**: một trong ba Mã Đen là Lưu Hồng, chọn ngẫu nhiên mỗi ván. Hai lần đọc huyết thư, mỗi lần tốn một nước, lật mặt một Mã đang bị Trắng ngắm. Ăn nhầm hai người thì thua. Màn này không có nút Gợi ý.
- **5. Ra khỏi thành gặp hổ**: Xe Đen không ăn được quân đang có bạn che, không chiếu được khi có quân Trắng đứng sát Đường Tăng.
- **6. Rơi xuống hố, mất tùy tùng**: chỉ đi trong vùng b2 đến g7. Hai lần thế mạng: bỏ một Mã Trắng, Vua sang ô trống bất kỳ không bị ngắm. Cầm cự 10 nước.
- **7. Núi Song Xoa**: Xe Trắng (Lưu Bá Khâm) không đi và không ngắm quá hàng 4.
- **8. Núi Lưỡng Giới**: chiếu hết. Ngộ Không bị trấn thì không đi, không chiếu, không bị ăn, nhưng vẫn chắn đường. Đường Tăng đứng sát bên thì bùa rơi. Nếu bùa rơi mà Vua Đen bị chiếu ngay thì đợi sang lượt sau.
- **9. Khe sâu đổi ngựa**: ăn Bạch Long (Mã Đen). Nó chỉ bơi ở hàng 4 và 5, nước chẵn thì lặn, không ai ăn được.

## Chưa làm

- Giảm cấp máy khi thua 3 lần liền: cả chương đã ở cấp 1 nên chưa cần.
- Nhân vật phụ (Lưu Hồng, Hổ, Lưu Bá Khâm, Bạch Long) dùng mô hình quân có sẵn kèm nhãn tên.

## Các tệp

- `public/js/modes/nan81-data.js`: tên 81 màn, dữ liệu và lời thoại từng màn. Thêm màn mới ở đây.
- `public/js/modes/nan81.js`: luật.
- `public/js/ai/variant.js`: máy đánh (`TrialEngine`).
- `public/js/scene/markers/nan81.js`: núi đá, lá bùa, sông, bè, vành đá, ranh giới, nhãn tên.
- `public/js/app/modehud-nan81.js`, `public/js/app/screens/nan81.js`: giao diện.
- `test/unit/mode-nan81.test.mjs`: kiểm thử.

Tiến trình lưu ở `localStorage`, khóa `chieubi.nan81`. Công tắc mở hết: `chieubi.nan81Free`.
