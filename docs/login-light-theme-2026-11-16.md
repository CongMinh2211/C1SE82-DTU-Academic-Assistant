# Trang xác thực luôn dùng giao diện sáng — 16/11/2026

## Thay đổi

`FE/components/app-provider.tsx` nhận diện ba route đăng nhập, đăng ký và đặt lại mật khẩu bằng `routes`. Effect giao diện áp dụng theme light và cỡ chữ normal trên các route này; khi chuyển sang vùng làm việc, effect đọc lại lựa chọn theo tài khoản như trước. Không ghi đè lựa chọn lưu trong localStorage.

Nguyên nhân: theme system của khách áp dụng chế độ tối lên body, chữ, input và nút outline trong khi login-card vẫn trắng, gây tương phản kém.

## Kiểm chứng

- `node --import tsx --test FE/tests/appearance.test.ts`: 2/2 đạt.
- `docker compose build app`: đạt; Next.js production build và TypeScript đạt.
- `docker compose up -d --no-deps app`: cập nhật riêng container giao diện đang phục vụ cổng 3000.
- Chrome mở `http://127.0.0.1:3000/dang-nhap` trước và sau cập nhật trong cùng phiên: trước là theme dark; sau reload là light. Nền body đổi từ rgb(14,23,37) sang rgb(245,247,251); input và nút outline trắng rgb(255,255,255); tiêu đề đổi sang chữ đậm rgb(23,45,77). Đã xem ảnh giao diện sau sửa.
- ESLint riêng file báo lỗi `react-hooks/set-state-in-effect` tại effect tải ngôn ngữ. Lỗi này đã được xác nhận trước khi sửa và vẫn tồn tại sau sửa; không thuộc phần chỉnh giao diện sáng. Có cảnh báo cấu hình `no-html-link-for-pages` về đường dẫn pages ở root.

## Giới hạn

Không chạy lại toàn bộ test/đăng nhập thật, OAuth hoặc gửi email. Kiểm tra trình duyệt ở trang đăng nhập; đăng ký/khôi phục dùng cùng guard nhưng chưa thao tác hết luồng. Việc khôi phục theme tài khoản dựa trên giữ nguyên nhánh cài đặt hiện có và các test appearance; chưa thử đăng xuất/đăng nhập bằng tài khoản thật.
