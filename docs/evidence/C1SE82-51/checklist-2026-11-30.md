# C1SE82-51 — Rà soát phát hành ngày 30/11/2026

## Trạng thái quyết định

Chờ quyết định go/no-go của Minh sau khi mentor xem xét. Phiên bản Jira v1.0 vẫn Unreleased.

## Bằng chứng đã kiểm tra

| Hạng mục | Kết quả |
| --- | --- |
| Bản đang triển khai | Railway ghi nhận hai dịch vụ triển khai thành công commit c09e778b713aedc063bc8f9e21bec53bd9995376 trên nhánh main. Đây là bản đang chạy tại thời điểm rà soát, chưa xác nhận freeze hay release tag. |
| Trang demo | GET https://dtu-academic-assistant.up.railway.app/ chuyển đến trang đăng nhập, HTTP 200 ngày 30/11. |
| Kiểm thử truy xuất | Trước triển khai, hai ca retrieval-context.test.ts đạt trên bản local thay đổi tương đương. Cần chạy lại trên đúng commit release và xác thực end-to-end. |
| API lịch sử | Jira ghi nhận 14/14 assertions Postman trên Render ngày 27/11. Kết quả này thuộc môi trường và thời điểm cũ, cần kiểm tra lại Railway. |
| Hồ sơ cũ | https://github.com/CongMinh2211/C1SE82-DTU-Academic-Assistant/blob/member/minh/docs/evidence/C1SE82-51/README.md |

## Các điều kiện còn chờ

- [ ] UAT Student/Admin, hỏi đáp, trích nguồn, fallback và sign-off theo C1SE82-50.
- [ ] Kiểm tra lỗi P0/P1, rủi ro bảo mật, riêng tư, nguồn và độ chính xác trích dẫn trên bản dự kiến phát hành.
- [ ] Chạy và lưu bằng chứng Cypress, Postman, kiểm thử backend và đánh giá RAG trên đúng commit và môi trường.
- [ ] Hoàn tất runbook, kiểm tra backup/restore và diễn tập rollback theo C1SE82-49.
- [ ] Xác nhận commit và corpus, freeze phiên bản, tạo tag khi nhóm đã chốt nội dung.
- [ ] Kiểm tra demo thực tế, phân công xử lý các lỗi còn lại.
- [ ] Ghi quyết định của Minh và ý kiến mentor cùng ngày duyệt.

## Thông tin bàn giao

- Jira release: https://tranminh6464aimbot.atlassian.net/browse/C1SE82-51
- UAT: https://tranminh6464aimbot.atlassian.net/browse/C1SE82-50
- Vận hành: https://tranminh6464aimbot.atlassian.net/browse/C1SE82-49
- Commit đang chạy: https://github.com/CongMinh2211/C1SE82-DTU-Academic-Assistant-Deploy/commit/c09e778b713aedc063bc8f9e21bec53bd9995376
