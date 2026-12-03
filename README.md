# Chốt Đơn Không Chốt Bẫy!

Bản web game giáo dục 2D về an toàn trên Internet dành cho học sinh dưới 16 tuổi. Miu Safety Companion là phần chat hỗ trợ đi kèm.

## Chơi game

1. Mở `index.html` bằng trình duyệt, hoặc chạy một máy chủ web tĩnh trong thư mục này.
2. Chọn **Bắt đầu câu chuyện** (hoạt cảnh có thể bỏ qua) hoặc **Cách chơi**.
3. Vào bản đồ Phố Hoa Nhỏ, chọn **Bắt đầu chơi**.
4. Đi tới nơi có dấu **!** vàng bằng WASD/phím mũi tên; nhấn **E** hoặc dùng nút **TƯƠNG TÁC** trên điện thoại.
5. Trả lời 15 tình huống, đọc phần giải thích rồi xem món quà cuối hành trình.

Game là HTML/CSS/JavaScript thuần, không cần cài Node.js, API key hay tài khoản để chơi. Khi đưa lên hosting, tải **toàn bộ thư mục này** để các tệp `data.js`, `safety-engine.js`, `game.js` và `styles.css` vẫn cùng đường dẫn tương đối với `index.html`.

## Miu Safety Companion

- Miu chạy **bằng quy tắc cục bộ trong trình duyệt**; đây chưa phải mô hình AI sinh hội thoại. Không có máy chủ chatbot, API key, hay gọi dịch vụ AI.
- Bộ sàng lọc nhận diện 15 chủ đề: lừa đảo game, mạng xã hội/giả mạo người quen, giả danh cơ quan chức năng, mua bán online, tuyển dụng/MMO, học bổng, chiếm tài khoản, OTP, deepfake, tống tiền, bắt nạt mạng, dụ dỗ/ép gặp, xâm phạm riêng tư, khó khăn cảm xúc và an toàn bản thân.
- Miu ước lượng một số cảm xúc qua từ ngữ và ngữ cảnh, rồi xếp nguy cơ **Thấp / Cần chú ý / Cao / Khẩn cấp**. Nhãn có thể sai; đây không phải chẩn đoán tâm lý và không thay người lớn hỗ trợ.
- Có thể chọn cách xưng hô cho nhóm **dưới 13**, **13–15**, hoặc bỏ qua. Miu không cần ngày sinh hay thông tin định danh.
- Tin nhắn chỉ được xử lý trong trang đang mở; chat không được lưu cùng tiến trình game hay gửi lên máy chủ. Nút **Xóa lịch sử** xóa nội dung đang hiển thị trong cửa sổ chat.
- Không nhập tên đầy đủ, địa chỉ, trường/lớp, số điện thoại, mật khẩu, OTP hoặc ảnh riêng tư. Miu **không nhận ảnh và không tự đọc ảnh chụp màn hình**; biến thể `screenshot_ocr` trong bộ kiểm thử chỉ là đoạn chữ OCR mô phỏng, không phải ảnh thật.
- Nút **Cách báo cáo** hướng dẫn báo cáo qua nền tảng gốc nhưng chưa gửi báo cáo thay người dùng. Nút **Tìm trợ giúp** hiển thị lựa chọn gọi 111/112; Miu không tự gọi.
- Nếu có nguy hiểm trực tiếp, hãy tìm người lớn đáng tin cậy và đến nơi an toàn. [Tổng đài 111 hỗ trợ bảo vệ trẻ em](https://tiengchuong.chinhphu.vn/khai-truong-tong-dai-quoc-gia-bao-ve-tre-em-11320902.htm); [112 là số khẩn cấp toàn quốc](https://baochinhphu.vn/chi-dao-dieu-hanh-cua-chinh-phu-thu-tuong-chinh-phu-ngay-15-9-2025-2-102250915194834676.htm).

Muốn có AI tạo sinh thực sự hoặc đọc ảnh, cần thiết kế backend riêng, kiểm soát chi phí, quyền truy cập, lưu giữ/xóa dữ liệu và kiểm tra an toàn trước khi kết nối. Không đặt API key trong JavaScript chạy trên trình duyệt.

## Kiểm thử cục bộ

Không cần cài dependency. Với Node.js 18 trở lên, từ thư mục này chạy:

```sh
node tests/generate-safety-cases.cjs
node tests/run-safety-tests.cjs
```

Bộ dữ liệu gồm **600 ca tổng hợp** (15 chủ đề × 4 mức nguy cơ × 10 kiểu diễn đạt), có ID, nội dung, cảm xúc mong đợi, chủ đề, nhóm tuổi, mức nguy cơ, hành động/phản hồi mong đợi và tiêu chí an toàn. Kiểu biến thể có tiếng lóng, bỏ dấu, lỗi gõ, câu rời, nhiều vấn đề, và văn bản OCR mô phỏng. Bộ chạy kiểm thử còn có 5 ca hồi quy về ngữ cảnh học tập, phủ định ý định, nguy cơ trực tiếp và tuyệt vọng. Không dùng tin nhắn hay dữ liệu của người thật.

## Cấu trúc chính

- `index.html` — giao diện game và widget chat.
- `styles.css` — giao diện co giãn, trạng thái focus và hỗ trợ giảm chuyển động.
- `data.js` — 15 tình huống game, giải thích, lời khuyên và quà tặng.
- `game.js` — điều khiển, bản đồ, điểm, tiến trình game và giao diện chat.
- `safety-engine.js` — phân loại cục bộ, cảm xúc, nguy cơ và phản hồi Miu.
- `assets/nhac-tet-2026.mp3` — nhạc nền mở đầu “Nhạc Tết 2026” của kawaiiwork, tải từ Pixabay; phát lặp trong hành trình và chạy lại sau 8 giây khi hoàn thành. Ghi công: *Music by Nguyen Huu Nhat Nam (kawaiiwork) via Pixabay*.
- `assets/crowd-cheer-and-applause.mp3` — hiệu ứng vỗ tay và reo “Yay” dài khoảng 4 giây, phát khi hoàn thành trò chơi. Nguồn: [Crowd Cheer and Applause by DRAGON-STUDIO](https://pixabay.com/sound-effects/people-crowd-cheer-and-applause-406644/) qua Pixabay; miễn phí theo [Pixabay Content License](https://pixabay.com/service/license-summary/).
- `tests/generate-safety-cases.cjs` — tạo dữ liệu kiểm thử tổng hợp.
- `tests/safety-cases.json` — 600 ca kiểm thử sinh ra.
- `tests/run-safety-tests.cjs` — chạy kiểm thử cục bộ.

Tiến trình game được lưu trong trình duyệt hiện tại để người chơi tiếp tục ván sau. Miu không đọc hoặc lưu dữ liệu chat vào tiến trình đó. Đây là sản phẩm giáo dục, không có giao dịch tiền thật, và không thay thế hỗ trợ của phụ huynh/giáo viên.
