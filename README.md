# Dừng hình ở ngã tư

Học sinh quan sát hai xe tại cùng một ngã tư, đổi biển báo rồi thử quyết định ai nhường đường. Bài học gồm 20 câu về đường đi học, 10 sa hình và 10 câu kiểm chứng thông tin. Sau khi hoàn thành, học sinh có thể in giấy chứng nhận có họ tên, lớp và trường.

[Mở bài học trên GitHub Pages](https://buithanhphongg.github.io/dung-hinh-nga-tu/)

## Cập nhật website

Sửa giao diện trong `public/` hoặc câu hỏi trong `questions.mjs`. Từ thư mục gốc, chạy `node build-pages.mjs`, sau đó commit cả mã nguồn và thư mục `docs/` rồi đẩy lên nhánh `main`. GitHub Pages xuất bản từ thư mục `docs/` của nhánh này.

Bản GitHub Pages chấm bài trên thiết bị của học sinh. Tiến độ được lưu trong trình duyệt đang dùng. Họ tên, lớp và trường được giữ trong tab làm bài để tạo giấy chứng nhận.

## Chạy trên máy cá nhân

Với Node.js 24, chạy `node server.mjs` rồi mở `http://127.0.0.1:4175/`. Trên Windows có thể mở `Mo-ban-thu.cmd`. Bản này chấm bài trên máy chủ Node và dùng SQLite để lưu tiến độ.
