# Kiểm thử giao diện bằng Cypress

Bộ E2E chỉ cho phép chạy trên `localhost` hoặc `127.0.0.1` để tránh thay đổi dữ liệu thật. Cần dùng cơ sở dữ liệu và tài khoản sinh viên dành riêng cho kiểm thử; không dùng tài khoản thật hoặc cơ sở dữ liệu đang sử dụng.

## Chạy kiểm thử

Trong PowerShell, mở thư mục dự án và chạy:

```powershell
npm.cmd run test:e2e:local:open
```

Lệnh này tự tạo CSDL tạm, hai tài khoản thử nghiệm và khởi động FE/BE trên cổng trống, rồi mở Cypress. Chọn **E2E Testing**, chọn trình duyệt và chạy các file `auth.cy.js`, `student.cy.js`, `admin.cy.js`, `voice.cy.js`. Giữ cửa sổ PowerShell mở khi kiểm thử; đóng Cypress để dừng server và dọn CSDL tạm. Không đăng nhập tài khoản thật vào môi trường test.

Muốn xem thao tác từng bước, chọn thêm `demo-thao-tac.cy.js`: test nhập dữ liệu giả, nhấn nút, kiểm tra API và trang kết quả; các bước được ghi rõ trong khung lệnh. Bài demo có độ trễ ngắn chỉ để dễ theo dõi.

Muốn xem kết quả test mã backend trong trình duyệt, chạy `npm.cmd run test:be:visual`. Trang kết quả cập nhật theo kết quả chạy thật, và cửa sổ PowerShell phải được giữ mở cho tới khi xem xong.

Để chạy tất cả tự động và xem kết quả ở terminal:

```powershell
npm.cmd run test:e2e:local
```

Nếu chưa cài dependencies, dùng Node.js 24 và `npm.cmd ci`. Trong bản làm việc hiện tại, script cũng nhận Cypress đã cài ở `test-results/cypress-runtime`. Nếu chạy Cypress thủ công với một server thử nghiệm độc lập, cấu hình:

```powershell
$env:CYPRESS_BASE_URL = 'http://127.0.0.1:3000'
$env:CYPRESS_TEST_EMAIL = '<email-tai-khoan-thu-nghiem>'
$env:CYPRESS_TEST_PASSWORD = '<mat-khau-tai-khoan-thu-nghiem>'
$env:CYPRESS_ADMIN_EMAIL = '<email-quan-tri-thu-nghiem>'
$env:CYPRESS_ADMIN_PASSWORD = '<mat-khau-quan-tri-thu-nghiem>'
$env:CYPRESS_ALLOW_MUTATION = 'true' # Chỉ bật khi chắc chắn đang dùng CSDL thử nghiệm riêng.
npm.cmd run test:e2e
```

Không lưu giá trị thật vào mã nguồn, Git hoặc file tài liệu. Khi chạy thủ công, thiếu tài khoản sẽ báo lỗi kèm lệnh tạo môi trường test. Không bật `CYPRESS_ALLOW_MUTATION` sẽ bỏ qua các bài gửi góp ý và tải tài liệu thật.

## Phạm vi và giới hạn

### Kịch bản hợp lệ và kịch bản lỗi

Một **kịch bản lỗi** kiểm tra hệ thống từ chối hoặc thông báo lỗi đúng cách; Cypress/Node vẫn báo **Pass** nếu kết quả thực tế đúng kỳ vọng. Test chỉ báo **Fail** khi kết quả khác kỳ vọng. Không cố ý tạo assertion sai để làm báo cáo có màu đỏ.

| Phần | Dữ liệu hợp lệ | Dữ liệu hoặc tình huống lỗi |
| --- | --- | --- |
| FE đăng nhập | Đăng nhập bằng tài khoản test trong `student.cy.js`/`admin.cy.js` | Form rỗng, sai mật khẩu, chưa đăng nhập trong `auth.cy.js` |
| FE hỏi đáp | Hiển thị câu trả lời/citation giả lập trong `student.cy.js` | API giả lập 503: báo lỗi và giữ lại câu hỏi |
| FE góp ý | Gửi góp ý vào CSDL tạm | Nội dung rỗng bị form đánh dấu không hợp lệ |
| BE HTTP | Đăng ký tài khoản tạm, lưu góp ý và đọc lại trong `BE/tests/http-service.test.ts` | Góp ý rỗng/sai số sao, sai quyền, origin không hợp lệ, câu hỏi rỗng |

Chạy riêng các ca ở bảng trên:

```powershell
npm.cmd run test:e2e:local -- --spec cypress/e2e/student.cy.js
node --import tsx --test BE/tests/http-service.test.ts
```

BE dùng server và SQLite tạm; trường hợp 503 của FE dùng response giả lập. Các lệnh này không chứng minh AI thật hay toàn bộ chức năng Admin đã được nghiệm thu.

- `auth.cy.js`: trường biểu mẫu, ẩn/hiện mật khẩu, kiểm tra bắt buộc, chuyển hướng khi chưa đăng nhập và hiển thị lỗi đăng nhập sai từ backend kiểm thử.
- `student.cy.js`: đăng nhập local, kiểm tra phân quyền, hỏi đáp và hiển thị trích dẫn bằng API giả lập, cài đặt, góp ý, FAQ, hồ sơ và lịch sử. Bài gửi góp ý thật chỉ chạy khi bật cờ ghi dữ liệu thử nghiệm.
- `admin.cy.js`: mở các trang chính của quản trị, kiểm tra biểu mẫu và tải một Markdown giả vào hàng đợi khi bật cờ ghi dữ liệu thử nghiệm.
- `voice.cy.js`: giả lập bộ tổng hợp tiếng nói để kiểm tra trạng thái phát khi chuyển trang và nút dừng; không xác nhận âm thanh thực tế.
- Bản handover đã bổ sung điều khiển giọng nói nổi; ca `voice.cy.js` chạy riêng đã đạt sau khi đồng bộ. Kết quả mỗi bản source vẫn cần kiểm tra riêng.
- Chưa kiểm thử đăng nhập Google, gọi AI/RAG và trích dẫn thật, xuất bản tài liệu sau xử lý, các thao tác chỉnh sửa quản trị, nhận diện micro hoặc âm thanh thiết bị. Không coi kết quả này là nghiệm thu toàn bộ sản phẩm.
- Ảnh khi thất bại nằm trong `cypress/screenshots/`, video trong `cypress/videos/`; các thư mục này đã bị Git bỏ qua vì có thể chứa dữ liệu giao diện.
