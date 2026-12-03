# Kết quả Cypress trên source handover

Ngày chạy: 26/11/2026. Trình duyệt Chrome headless, FE/BE local và CSDL thử nghiệm tạm.

| Nhóm | Kết quả | Ghi chú |
| --- | --- | --- |
| `auth.cy.js` | 5/5 đạt | Đăng nhập sai gọi backend thử nghiệm thật. |
| `admin.cy.js` | 11/11 đạt | Bao gồm tải Markdown vào hàng đợi thử nghiệm. |
| `student.cy.js` | 8/8 đạt | Câu trả lời và citation trong một bài là API giả lập. |
| `voice.cy.js` | 0/1 đạt | Bản handover gọi `speechSynthesis.cancel` khi rời trang; chưa có điều khiển đọc liên tục đã làm trong bản `voice-deploy`. |

Log: `test-results/cypress-handover-auth.log`, `test-results/cypress-handover-pages.log`, `test-results/cypress-handover-voice.log`. Các log và ảnh lỗi không đưa vào Git.

Các kết quả này không chứng minh Google OAuth, AI/RAG thật, chất lượng nguồn, xuất bản sau lập chỉ mục hoặc âm thanh thực tế hoạt động.
