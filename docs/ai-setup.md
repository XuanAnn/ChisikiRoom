# Trợ lý học tập và giải thích đáp án

Thêm vào `.env` tại thư mục gốc (không commit khóa thật):

```env
GROQ_API_KEY=your-server-side-key
GROQ_MODEL=openai/gpt-oss-20b
```

Khởi động backend bằng `npm run backend` để nạp biến môi trường. Nếu chạy bằng IDE, cấu hình các biến trên trong môi trường của tiến trình Java. Khóa chỉ nằm trên máy chủ, không đưa vào Electron hoặc mã frontend.

- Mở **Trợ lý AI** ở thanh tiêu đề không gian học tập để hỏi bài. Hội thoại chỉ giữ trong bộ nhớ cửa sổ, tối đa 12 lượt được gửi mỗi yêu cầu.
- Bài luyện tập chỉ có **AI giải thích** sau khi nộp bài.
- Battle chỉ giải thích vòng đã đóng, còn đang hiển thị. Backend kiểm tra lại quyền truy cập và trạng thái; không nhận đáp án đúng do client cung cấp.
- Màn hình kết quả trận đã kết thúc có **AI đánh giá trận đấu**. Backend lấy đáp án đã lưu của chính người chơi, tổng hợp các vòng đã diễn ra và yêu cầu AI nhận xét câu sai, câu đúng, kiến thức cần ôn. Câu chưa trả lời được phân biệt với đáp án sai; trận hủy không có đánh giá.
- Nội dung yêu cầu được gửi đến Groq bằng Responses API với `store: false`. Không tự gửi tài liệu, lịch sử chat nhóm hoặc hồ sơ người dùng.
- AI không sửa đáp án hay điểm số. Nội dung trả lời có thể sai và cần đối chiếu với tài liệu học.
- Lỗi hết hạn mức cần kiểm tra ở Groq Console. Hạn mức phụ thuộc tài khoản và model.

Hiện backend giới hạn hai yêu cầu AI đồng thời cho toàn máy chủ và có timeout 45 giây. Cần bổ sung hạn mức theo người dùng và ngân sách trước khi triển khai rộng rãi.
