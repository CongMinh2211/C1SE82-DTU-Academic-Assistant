// Sprint 4 - Frontend: OAuth/OTP UI, Hồ sơ, Đổi mật khẩu, Cài đặt, Ngôn ngữ, Lịch sử, FAQ, Góp ý & Quản trị
describe("Sprint 4 - FE: Feature Complete Screens", () => {
  it("[S4-FE-AUTH-001] Trang đăng nhập hiển thị nút Google OAuth và mở form khôi phục mật khẩu bằng OTP", () => {
    cy.clearCookies();
    cy.visit("/dang-nhap");
    cy.wait(1000);
    cy.contains("button", "Đăng nhập với Google").should("be.visible").and("not.be.disabled");
    cy.contains("button", "Quên mật khẩu?").click();
    cy.contains("h2", "Đặt lại mật khẩu").should("be.visible");
    cy.contains("mã xác minh 6 chữ số").should("be.visible");
    cy.contains('button[type="submit"]', "Gửi mã").should("be.visible");
  });

  it("[S4-FE-PROFILE-001] Trang hồ sơ /sinh-vien/tai-khoan hiển thị đúng thông tin và mở/đóng chế độ chỉnh sửa", () => {
    cy.qaLoginStudent();
    cy.qaAccounts().then(({ student }) => {
      cy.qaVisitHydrated("/sinh-vien/tai-khoan");
      cy.contains("h1", "Thông tin tài khoản").should("be.visible");
      cy.contains(student.email).should("be.visible");
      cy.contains("button", "Chỉnh sửa hồ sơ").click();
      cy.get('input[name="name"]').should("be.visible").and("have.attr", "required");
      cy.get('input[name="studentCode"]').should("be.visible").and("have.attr", "maxlength", "32");
      cy.get('input[name="cohort"]').should("be.visible").and("have.attr", "maxlength", "5");
      cy.get('input[name="major"]').should("be.visible").and("have.attr", "maxlength", "160");
    });
  });

  it("[S4-FE-SETTINGS-001] Thay đổi kích thước chữ trong /sinh-vien/cai-dat giữ nguyên sau reload và khôi phục", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien/cai-dat");
    cy.contains("button", "Giao diện").click();
    cy.get('select[aria-label="Kích thước chữ"]').select("large").should("have.value", "large");
    cy.intercept("GET", "**/api/app/language-preferences").as("prefsReload");
    cy.reload();
    cy.wait("@prefsReload");
    cy.get("html").should("have.attr", "data-text-size", "large");
    cy.contains("button", "Giao diện").click();
    cy.get('select[aria-label="Kích thước chữ"]').should("have.value", "large").select("normal");
  });

  it("[S4-FE-LANG-001] Đổi ngôn ngữ giao diện trực tiếp trên UI sang Tiếng Anh và khôi phục về Tiếng Việt", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien/cai-dat");
    cy.contains("button", "Ngôn ngữ").click();
    cy.get("select.settings-select").first().should("not.be.disabled").select("en");
    cy.contains("h1", "Settings", { timeout: 15000 }).should("be.visible");
    // Khôi phục lại Tiếng Việt bằng chính ô chọn ngôn ngữ đầu tiên
    cy.get("select.settings-select").first().select("vi");
    cy.contains("h1", "Cài đặt", { timeout: 15000 }).should("be.visible");
  });

  it("[S4-FE-HISTORY-001] Trang /sinh-vien/lich-su hỗ trợ chuyển đổi Hội thoại / Thùng rác và tìm kiếm", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien/lich-su");
    cy.contains("h1", "Lịch sử hỏi đáp").should("be.visible");
    cy.contains("button", "Hội thoại").should("have.attr", "aria-pressed", "true");
    cy.contains("button", "Thùng rác").click();
    cy.contains("button", "Thùng rác").should("have.attr", "aria-pressed", "true");
    cy.contains("button", "Hội thoại").click();
    cy.contains("button", "Hội thoại").should("have.attr", "aria-pressed", "true");
    cy.get('input[type="search"]').should("be.visible").type("học phí");
  });

  it("[S4-FE-FAQ-001] Trang /sinh-vien/faq hiển thị FAQ đã xuất bản, mở rộng nội dung và lọc tìm kiếm", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien/faq");
    cy.contains("h1", "FAQ & thủ tục sinh viên").should("be.visible");
    cy.get(".faq-item").should("have.length.greaterThan", 0);
    cy.get(".faq-item .faq-question").first().click();
    cy.get(".faq-answer").should("be.visible");
    cy.get('input[type="search"]').type("zzzz-khong-ton-tai-qa");
    cy.contains("Chưa có FAQ đã xuất bản cho bộ lọc này").should("be.visible");
  });

  it("[S4-FE-FEEDBACK-001] Trang /sinh-vien/gop-y kiểm tra bắt buộc chọn số sao và nội dung góp ý", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien/gop-y");
    cy.contains("h1", "Góp ý để trợ lý tốt hơn").should("be.visible");
    cy.get('textarea[name="content"]').should("have.attr", "required");
    cy.get('textarea[name="content"]').type("Kiểm tra validation chưa chọn sao.");
    cy.get('button[type="submit"]').click();
    cy.contains("Vui lòng chọn mức đánh giá.").should("be.visible");
    cy.get('button[aria-label="5 sao"]').click().should("have.attr", "aria-pressed", "true");
  });

  it("[S4-FE-FEEDBACK-002] Sinh viên gửi góp ý mới thành công trên giao diện và chuyển tới trang xác nhận Đã gửi", () => {
    cy.qaLoginStudent();
    cy.intercept("POST", "**/api/app/feedback").as("submitFeedback");
    cy.qaVisitHydrated("/sinh-vien/gop-y");
    cy.get('button[aria-label="5 sao"]').click();
    cy.get('textarea[name="content"]').type("Góp ý tự động kiểm thử luồng sinh viên gửi phản hồi.");
    cy.get('button[type="submit"]').click();
    cy.wait("@submitFeedback").its("response.statusCode").should("be.oneOf", [200, 201]);
    cy.location("pathname", { timeout: 20000 }).should("eq", "/sinh-vien/gop-y/da-gui");
  });

  it("[S4-FE-PROFILE-002] Đổi mật khẩu ứng dụng và xem danh sách phiên đăng nhập trong /sinh-vien/cai-dat", () => {
    // Đặt ở cuối nhóm test Sinh viên để việc đổi mật khẩu (thu hồi phiên khác) không ảnh hưởng các ca sinh viên kế tiếp
    cy.qaLoginStudent();
    cy.qaAccounts().then(({ student }) => {
      const tempPass = "QaTempPassword2026!";
      cy.qaVisitHydrated("/sinh-vien/cai-dat");
      // 1. Đổi mật khẩu trên tab Tài khoản
      cy.get('input[name="current"]').should("be.visible").type(student.password, { log: false });
      cy.get('input[name="new"]').type(tempPass, { log: false });
      cy.get('input[name="confirm"]').type(tempPass, { log: false });
      cy.contains('button[type="submit"]', "Lưu mật khẩu mới").click();
      cy.contains("Đã đổi mật khẩu").should("be.visible");

      // Khôi phục lại mật khẩu ban đầu
      cy.get('input[name="current"]').type(tempPass, { log: false });
      cy.get('input[name="new"]').type(student.password, { log: false });
      cy.get('input[name="confirm"]').type(student.password, { log: false });
      cy.contains('button[type="submit"]', "Lưu mật khẩu mới").click();
      cy.contains("Đã đổi mật khẩu").should("be.visible");

      // 2. Chuyển sang tab Bảo mật kiểm tra danh sách phiên đang hoạt động
      cy.contains("button", "Bảo mật").click();
      cy.contains("h2", "Bảo mật và phiên đăng nhập").should("be.visible");
      cy.get(".settings-session-list li").should("have.length.at.least", 1);
    });
  });

  it("[S4-FE-ADMIN-001] Quản trị viên mở đầy đủ 7 màn hình quản trị Sprint 4 không lỗi", () => {
    cy.qaLoginAdmin();
    const screens = [
      ["/quan-tri", "Chào bạn, quản trị viên"],
      ["/quan-tri/thong-ke", "Thống kê sử dụng"],
      ["/quan-tri/faq", "Câu hỏi thường gặp"],
      ["/quan-tri/faq/bien-soan", "Biên soạn câu hỏi thường gặp"],
      ["/quan-tri/phan-hoi", "Phản hồi từ sinh viên"],
      ["/quan-tri/tai-khoan", "Quản lý tài khoản"],
      ["/quan-tri/nhat-ky", "Lịch sử & nhật ký hoạt động"],
    ];
    for (const [url, heading] of screens) {
      cy.visit(url);
      cy.contains("h1", heading).should("be.visible");
    }
  });

  it("[S4-FE-ADMIN-FEEDBACK-001] Quản trị viên xem góp ý chờ xử lý và lưu kết quả xử lý trên /quan-tri/phan-hoi", () => {
    cy.qaLoginAdmin();
    cy.intercept("POST", "**/api/app/admin/feedback/*").as("resolveFb");
    cy.qaVisitHydrated("/quan-tri/phan-hoi");
    cy.get('textarea[name="resolution"]').should("be.visible").type("Đã tiếp nhận và cập nhật tài liệu hướng dẫn theo góp ý.");
    cy.contains('button[type="submit"]', "Lưu và đánh dấu đã xử lý").click();
    cy.wait("@resolveFb").its("response.statusCode").should("eq", 200);
    cy.contains("button", "Đã xử lý").click();
    // Chọn mục phản hồi vừa được gửi từ giao diện FE để kiểm tra kết quả xử lý
    cy.contains("button.record", "Góp ý tự động kiểm thử").click();
    cy.contains("Đã tiếp nhận và cập nhật tài liệu hướng dẫn theo góp ý.").should("be.visible");
  });

  it("[S4-FE-ADMIN-USERS-001] Quản trị viên tìm kiếm, khóa và mở khóa tài khoản sinh viên trên giao diện /quan-tri/tai-khoan", () => {
    cy.qaLoginAdmin();
    cy.qaVisitHydrated("/quan-tri/tai-khoan");
    cy.get('input[type="search"]').type("reg-ui@qa.test");
    cy.contains(".user-record", "reg-ui@qa.test", { timeout: 15000 }).as("targetRow");
    // Khóa tài khoản qua hộp thoại xác nhận
    cy.get("@targetRow").contains("button", "Tạm khóa").click();
    cy.contains("button.btn-primary", "Tạm khóa").click();
    cy.contains(".user-record", "reg-ui@qa.test").should("contain.text", "Đang khóa");
    // Mở khóa lại
    cy.contains(".user-record", "reg-ui@qa.test").contains("button", "Mở khóa").click();
    cy.contains("button.btn-primary", "Mở khóa").click();
    cy.contains(".user-record", "reg-ui@qa.test").should("contain.text", "Hoạt động");
  });
});
