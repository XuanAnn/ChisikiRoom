# Quản trị server ChisikiRoom

Trang quản trị chạy trực tiếp trên Spring Boot, độc lập với desktop/frontend. Không cần build React.

## Khởi chạy

1. Tạo khóa ngẫu nhiên từ 32 đến 256 ký tự và đặt `CHISIKI_ADMIN_KEY` trong môi trường backend hoặc `.env` khi chạy bằng script gốc. Không commit khóa thật.
2. Khởi động lại backend bằng `npm run backend` (hoặc dịch vụ systemd trên EC2).
3. Mở `http://IP-SERVER:8080/admin.html` trong LAN hoặc `https://TEN-MIEN-API/admin.html` khi triển khai HTTPS.
4. Nhập khóa quản trị. Khóa chỉ nằm trong bộ nhớ trang, không lưu localStorage/cookie và không gửi qua URL. Dùng HTTPS khi truy cập qua Internet.

PowerShell tại máy phát triển, tạo khóa và chạy backend trong cùng terminal:

```powershell
$env:CHISIKI_ADMIN_KEY = [Convert]::ToHexString([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
$env:CHISIKI_ADMIN_KEY
npm run backend
```

Nếu PowerShell/.NET cũ không hỗ trợ các hàm trên, có thể tạo khóa bằng `openssl rand -hex 32` hoặc công cụ quản lý mật khẩu.

## Chức năng

- Xem tối đa 1.000 người dùng mới nhất, tên, email, IP và thời điểm request xác thực gần nhất; tìm theo tên/email/IP.
- Thu hồi toàn bộ phiên đăng nhập của một người dùng. Request xác thực tiếp theo bị từ chối; không xóa tài khoản, tin nhắn hoặc dữ liệu học tập. Không tuyên bố đã đóng ngay transport WebSocket hiện hữu.
- Xem tối đa 200 cuộc gọi ACTIVE và 200 trận WAITING/IN_PROGRESS, người tham gia, IP, trạng thái và điểm Battle.
- Nhật ký tối đa 500 sự kiện phát qua STOMP sau commit: thời điểm, người thao tác, IP gửi, người nhận/IP, loại sự kiện; nội dung chat tối đa 1.000 ký tự và loại signaling. Không lưu token, mật khẩu hoặc payload SDP/ICE.
- Tự cập nhật mỗi 3 giây; ngắt kết nối sẽ xóa dữ liệu đang hiển thị.

## Ý nghĩa dữ liệu

IP là địa chỉ server quan sát từ request đã xác thực, không có port. Có thể là IP NAT dùng chung, IP VPN hoặc proxy, không nhất thiết là IP LAN của thiết bị. Giá trị gần nhất được giữ tối đa 5.000 người dùng trong bộ nhớ. Chưa phát request xác thực sau khi server khởi động sẽ hiện “Chưa ghi nhận”. Hoạt động gần đây không đồng nghĩa đang online.

Nhật ký chỉ bắt đầu từ lúc chạy phiên bản này, giữ trong RAM và mất khi restart. Người nhận là đối tượng được server phát sự kiện (có thể gồm chính người gửi), không phải xác nhận đã đọc/nhận. Sự kiện từ worker hiển thị Server. Media WebRTC P2P/TURN không đi qua backend nên trang không xem được video hay từng gói UDP.

## Nginx / EC2

Nginx cần chuyển `/admin.html`, `/admin.js`, `/admin.css` và `/api/admin/` tới backend. Cấu hình reverse proxy API chuyển toàn bộ đường dẫn thì không cần thêm route. Kiểm tra cấu hình thực tế trước khi dùng.

Mặc định bỏ qua `X-Forwarded-For`. Nếu Nginx cùng máy kết nối backend qua loopback, đặt `CHISIKI_ADMIN_TRUSTED_PROXIES=127.0.0.1,0:0:0:0:0:0:0:1,::1`. Nginx phải dùng `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`. Chỉ tin địa chỉ proxy mình quản lý; firewall backend giới hạn truy cập phù hợp. Bộ giải địa chỉ lấy hop cuối do Nginx thêm, không lấy IP đầu client có thể tự khai. Không bật tin proxy cho toàn bộ subnet người dùng.

Không đặt khóa trong cấu hình desktop hoặc mã JavaScript. Chưa cấu hình khóa đủ dài thì mọi API quản trị trả 403. Trang và API không tự tạo user quản trị trong database.

# Client đang kết nối

## Địa chỉ IP server

Giao diện người dùng sau đăng nhập và đầu trang quản trị hiển thị địa chỉ kết nối cùng các IP IPv4 nội bộ đang hoạt động trên máy chạy backend. Máy nhiều card mạng có thể có nhiều IP. Để hiển thị IP public của EC2 sau NAT, đặt `CHISIKI_PUBLIC_IP` bằng public/Elastic IP thực tế trong `.env` trên EC2, rồi restart dịch vụ. Khi EC2 đổi IP public, cần cập nhật biến này. Không suy ra IP public từ địa chỉ proxy hoặc header client tự gửi.

## Ứng dụng server độc lập

- Chạy từ mã nguồn: build backend bằng Maven rồi chạy `npm run server`. Electron tự khởi động Java backend và hiển thị giám sát.
- Đóng gói Windows: `npm run package:server`. File portable nằm trong `release/server/ChisikiRoom-Server-0.9.0-Windows-x64.exe`.
- Máy chạy cần Java 21 trở lên và PostgreSQL đang hoạt động. App không tự cài Java hoặc khởi động Docker.
- Đặt `.env` cạnh file exe với thông tin database. Nếu chưa có, app tạo file mẫu và thông báo để nhập cấu hình trước khi mở lại. Không gửi file `.env` cho người khác. Backend jar được đóng gói, cấu hình và khóa thật không được đóng gói.
- Khi app server sở hữu backend, thoát app sẽ dừng backend đó. App từ chối khởi động khi cổng đã có tiến trình khác sử dụng. Nhật ký được lưu trong `backend.log` ở thư mục dữ liệu `ChisikiRoom-Server` của người dùng Windows.
- Menu Máy chủ vẫn cho chuyển quan sát LAN/AWS; việc chuyển màn hình quan sát không di chuyển dữ liệu hoặc dừng backend local đang do app quản lý.

Trong cửa sổ giám sát, chọn menu **Máy chủ → Quan sát Local / LAN / AWS**. Mục **Cấu hình LAN / AWS** cho nhập địa chỉ backend và khóa quản trị một lần. AWS yêu cầu HTTPS. Khóa được mã hóa bằng Electron safeStorage của hệ điều hành và lưu riêng theo cấu hình; không lưu khóa dạng văn bản rõ. Nếu hệ điều hành không có kho mã hóa an toàn, ứng dụng từ chối lưu. Có mục xóa cấu hình đã lưu. Mỗi lần mở ứng dụng mặc định quan sát Local; chọn lại LAN/AWS sẽ tự dùng khóa đã lưu.

Chạy `npm run backend` để tự mở cửa sổ **ChisikiRoom Server** bằng Electron. Cửa sổ chờ backend sẵn sàng rồi tự kết nối bảng giám sát; không cần mở trình duyệt hay nhập khóa. Nếu `.env` chưa có khóa quản trị, lệnh chạy tạo khóa tạm trong bộ nhớ cho backend và cửa sổ server. Khóa này không được ghi vào file hay URL.

Đặt `CHISIKI_SERVER_UI=0` để chạy backend không có cửa sổ, chẳng hạn trên máy chủ headless. Đóng cửa sổ giám sát không dừng backend; dừng backend bằng Ctrl+C trong terminal. Tính năng tự mở áp dụng cho `npm run backend`, không áp dụng khi chạy Java trực tiếp từ IDE.

Mở `/admin.html` trên backend và nhập `CHISIKI_ADMIN_KEY`. Khóa phải dài ít nhất 32 ký tự, cấu hình trong `.env`, rồi khởi động lại backend bằng `npm run backend`. Không chia sẻ khóa cho client hoặc đưa vào Git.

Bảng client hiển thị tài khoản, IP không có port, màn hình hiện tại, phòng đang xem và thời gian cập nhật. Desktop bản mới gửi heartbeat mỗi 15 giây; server loại client khỏi danh sách khi quá 75 giây không cập nhật. Trang quản trị tự làm mới mỗi 3 giây.

Mỗi cửa sổ desktop có mã client riêng để phân biệt khi nhiều client cùng IP. Phòng đang xem khác danh sách nhóm đã tham gia. Hoạt động cuộc gọi/Battle được ghép theo tài khoản, có thể đang chạy trong cửa sổ khác của cùng người dùng. Bản desktop cũ chưa gửi heartbeat sẽ không xuất hiện. Server xác định IP và kiểm tra quyền truy cập phòng trước khi ghi nhận trạng thái.
