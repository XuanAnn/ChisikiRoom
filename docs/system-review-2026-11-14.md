# Rà soát hệ thống ngày 14/11/2026

## Phạm vi đã kiểm tra

- Build TypeScript/Vite của desktop và web.
- 46 kiểm thử backend: API, xác thực/phân quyền, xử lý đồng thời, giao dịch, ranking, upload rollback và ranh giới module.
- 11 kiểm thử đơn vị desktop: routing, session, trạng thái tin nhắn, kiểm tra backend và thống kê ICE.
- 10 kiểm thử Electron: gọi nhóm ba người, chat/bản nháp, Battle hai peer, quản trị nhóm, ICE đến sớm, luyện tập, ranking, lời mời nhóm, cấu hình server và sidebar.
- 3 kiểm thử web: REST/STOMP, giao diện dùng chung, file/cuộc gọi đến, chẩn đoán kết nối và phản hồi tài liệu đến sai thứ tự.
- Script tích hợp API/STOMP: quyền truy cập, gửi đồng thời, lịch sử, file, draft và Battle.
- npm audit --omit=dev: desktop và frontend đều không ghi nhận lỗ hổng dependency production tại thời điểm kiểm tra.

## Thay đổi

- Tách vòng đời danh sách tài liệu theo phòng để không giữ danh sách/bộ lọc của phòng trước.
- Chỉ áp dụng phản hồi tải tài liệu mới nhất, bỏ phản hồi cũ và phản hồi sau khi component bị tháo.
- Hiển thị đang tải, không hiển thị “Chưa có tài liệu” khi request còn chạy hoặc bị lỗi.
- Bắt lỗi tải xuống để hiển thị thông báo thay vì tạo promise rejection không được xử lý.
- Bổ sung tên truy cập cho ô tìm kiếm và nút tải tài liệu.
- Tìm kiếm tin nhắn với chuỗi quá ngắn vô hiệu hóa request trước đó và xóa kết quả/phân trang cũ.
- Thêm kiểm thử hồi quy cho tải tài liệu không đúng thứ tự và lỗi download.

## Giới hạn và việc cần kiểm tra tiếp

Lượt đầu dùng H2 in-memory. Sau khi Docker Engine được bật, đã kiểm tra lại với PostgreSQL 17.11 trong container `chisikiroom-audit-postgres`, database thử nghiệm `chisikiroom_audit` dùng tmpfs và cổng loopback 15433. Backend thử nghiệm chạy cổng 18081; `VERIFY_API_URL` trỏ trực tiếp tới backend này. Không sử dụng volume hoặc database của người dùng.

PostgreSQL thực áp dụng thành công Flyway đến V17, không có migration thất bại. Script tích hợp đã qua các tình huống STOMP có xác thực, quyền phòng/file, mở chat đồng thời, cạnh tranh chỗ cuối cuộc gọi/trận, draft đồng thời, phân xử đáp án, ledger điểm và outbox. Bộ Electron E2E cũng được chạy lại trên backend PostgreSQL này. Môi trường thử nghiệm được dừng sau khi kiểm tra.

Media trong Electron dùng thiết bị giả. Chưa đánh giá camera/mic thật, chất lượng Internet, NAT/TURN nhiều mạng, tải lớn, AWS hoặc bản EXE phát hành. Web E2E dùng backend mock. Các kiểm tra tự động không chứng minh toàn bộ hệ thống không còn lỗi.

Build desktop vẫn cảnh báo chunk khởi động lớn hơn 500 kB. Cần đo thời gian khởi động thực tế trước khi thay đổi cách chia bundle; không tăng ngưỡng để che cảnh báo.
