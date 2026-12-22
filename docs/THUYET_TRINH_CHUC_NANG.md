# Thuyết trình chức năng ChisikiRoom

## Lời giới thiệu

Kính thưa thầy cô, sau đây em xin giới thiệu các chức năng của ChisikiRoom. Đây là ứng dụng hỗ trợ học tập theo nhóm, kết hợp nhắn tin, gọi video, luyện tập trắc nghiệm và thi đấu kiến thức. Người dùng có thể trao đổi bài học và ôn tập ngay trong cùng một ứng dụng.

## Các chức năng chính

1. **Tài khoản và kết bạn:** Người dùng đăng ký, đăng nhập, cập nhật hồ sơ và gửi lời mời kết bạn. Sau khi chấp nhận kết bạn, hai người có thể mở cuộc trò chuyện riêng.
2. **Chat cá nhân và chat nhóm:** Người dùng gửi tin nhắn, xem lịch sử trao đổi và chia sẻ tài liệu trong hội thoại. Ứng dụng hỗ trợ trả lời, sửa, xóa, ghim, thả cảm xúc và tìm kiếm tin nhắn để việc trao đổi bài học thuận tiện hơn.
3. **Gọi thoại và gọi video:** Người dùng có thể gửi lời mời gọi, chấp nhận hoặc từ chối cuộc gọi. Cuộc gọi nhóm hiện hỗ trợ tối đa bốn người. Trong khi trao đổi, mỗi người có thể bật hoặc tắt microphone và camera theo nhu cầu.
4. **Quản lý bộ câu hỏi:** Người dùng tạo và chỉnh sửa bộ câu hỏi trắc nghiệm, gồm nội dung câu hỏi, các lựa chọn, đáp án đúng và lời giải thích. Một bộ câu hỏi có thể dùng cho cả luyện tập và Battle.
5. **Luyện tập cá nhân:** Người học chọn bộ câu hỏi, làm bài và nộp bài để xem kết quả. Ứng dụng lưu tiến độ, lịch sử luyện tập và hỗ trợ luyện lại câu sai, giúp người học biết phần kiến thức cần ôn thêm.
6. **Battle:** Đây là chức năng thi đấu trắc nghiệm theo thời gian thực. Người chơi vào phòng chờ, xác nhận sẵn sàng và trả lời các vòng câu hỏi có giới hạn thời gian. Máy chủ kiểm tra đáp án, tính điểm và cập nhật kết quả cho những người tham gia. Camera trong Battle là tùy chọn.
7. **Thi đấu xếp hạng:** Người chơi có thể ghép cặp thi đấu một đối một theo mức N5 hoặc N4. Hệ thống lưu lịch sử đối đầu và cập nhật rating sau trận xếp hạng. Điểm trả lời trong Battle và rating là hai giá trị khác nhau; luyện tập và Battle thường không làm tăng rating.

## Các chức năng nổi bật

**Trợ lý AI:** Người dùng có thể hỏi kiến thức, nhờ giải thích ngữ pháp, từ vựng hoặc tìm hiểu cách sử dụng ứng dụng. Sau khi nộp bài luyện tập, AI hỗ trợ giải thích đáp án. Đặc biệt, khi Battle kết thúc, AI đánh giá dựa trên những lựa chọn đã lưu của chính người chơi, chỉ ra câu đúng, câu sai và gợi ý nội dung cần ôn tập. AI bổ sung phần nhận xét, không thay đổi điểm hay kết quả đã được máy chủ chấm.

**Ứng dụng quản trị máy chủ:** Người quản trị có thể quan sát các client đang kết nối, địa chỉ IP, phòng đang tham gia và hoạt động gọi hoặc Battle. Giao diện cho phép chọn máy chủ Local, LAN hoặc AWS để giám sát. Các máy muốn tương tác với nhau cần kết nối cùng một backend.

## Chuyển sang phần trình diễn

Trong phần trình diễn, em sẽ bắt đầu từ đăng nhập, mở một cuộc trò chuyện và gửi tin nhắn. Tiếp theo là gọi video để minh họa việc trao đổi trực tiếp. Sau đó, em sẽ mở một bộ câu hỏi, thực hiện luyện tập và tổ chức một trận Battle. Cuối cùng, em sẽ giới thiệu phần AI đánh giá sau trận và giao diện quản trị để thấy được hoạt động của người dùng từ phía máy chủ.
