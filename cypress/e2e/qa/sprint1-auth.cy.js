// Sprint 1 - Frontend: Đăng nhập, Đăng xuất và Đăng ký tài khoản (PB01 / C1SE82-16)
describe("Sprint 1 - FE: Authentication (PB01)", () => {
  it("[S1-FC01-FE-001] Hiển thị biểu mẫu đăng nhập và chuyển đổi hiện/ẩn mật khẩu", () => {
    cy.clearCookies();
    cy.visit("/dang-nhap");
    cy.get('input[name="email"]').should("be.visible").and("have.attr", "type", "email");
    cy.get('input[name="password"]').should("be.visible").and("have.attr", "type", "password");
    // Chờ trang tải hoàn chỉnh (React hydrate) trước khi nhấn nút chuyển đổi
    cy.wait(1000);
    cy.get('button[aria-label="Hiện mật khẩu"]').click();
    cy.get('input[name="password"]').should("have.attr", "type", "text");
    cy.get('button[aria-label="Ẩn mật khẩu"]').click();
    cy.get('input[name="password"]').should("have.attr", "type", "password");
  });

  it("[S1-FC01-FE-002] Chặn gửi biểu mẫu đăng nhập khi để trống thông tin bắt buộc", () => {
    cy.clearCookies();
    cy.visit("/dang-nhap");
    cy.get('button[type="submit"]').click();
    cy.get('input[name="email"]').then(($input) => {
      expect($input[0].validity.valueMissing).to.equal(true);
    });
    cy.location("pathname").should("eq", "/dang-nhap");
  });

  it("[S1-FC01-FE-003] Hiển thị thông báo lỗi khi đăng nhập sai thông tin", () => {
    cy.clearCookies();
    cy.visit("/dang-nhap");
    cy.wait(800);
    cy.intercept("POST", "**/api/auth/sign-in/email").as("loginFail");
    cy.get('input[name="email"]').type("qa-invalid@example.test");
    cy.get('input[name="password"]').type("WrongPassword123!", { log: false });
    cy.get('button[type="submit"]').click();
    cy.wait("@loginFail").its("response.statusCode").should("be.oneOf", [400, 401]);
    cy.get('[role="alert"]').should("be.visible").and("contain.text", "Email hoặc mật khẩu");
  });

  it("[S1-FC01-FE-004] Đăng nhập thành công với tài khoản Sinh viên", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien");
    cy.location("pathname").should("eq", "/sinh-vien");
    cy.get('button[aria-label="Mở menu sinh viên"]').should("be.visible");
  });

  it("[S1-FC01-FE-005] Đăng xuất sinh viên thu hồi phiên và chuyển về /dang-nhap", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien");
    cy.get('button[aria-label="Mở menu sinh viên"]').click();
    cy.contains("#account-menu button", "Đăng xuất").click();
    cy.location("pathname", { timeout: 30000 }).should("eq", "/dang-nhap");
    // Thử quay lại trang bảo vệ sau khi đăng xuất phải bị đẩy về /dang-nhap
    cy.visit("/sinh-vien/hoi-dap");
    cy.location("pathname", { timeout: 30000 }).should("eq", "/dang-nhap");
  });

  it("[S1-FC01-FE-006] Biểu mẫu đăng ký /dang-ky kiểm tra biên độ dài mật khẩu tối thiểu 12 ký tự", () => {
    cy.clearCookies();
    cy.visit("/dang-ky");
    cy.wait(1000);
    cy.intercept("POST", "**/api/auth/sign-up/email").as("signUpAttempt");
    cy.get('input[name="name"]').type("Sinh viên QA");
    cy.get('input[name="email"]').type("qa-boundary@example.test");
    cy.get('input[name="password"]').should("have.attr", "minlength", "12");
    cy.get('input[name="password"]').type("Abcdef12345", { log: false });
    cy.get('button[type="submit"]').click();
    cy.wait("@signUpAttempt").its("response.statusCode").should("eq", 400);
    cy.get('[role="alert"]').should("be.visible").and("contain.text", "12 ký tự");
    cy.location("pathname").should("eq", "/dang-ky");
  });

  it("[S1-FC01-FE-007] Đăng ký tài khoản sinh viên mới thành công trên giao diện /dang-ky", () => {
    cy.clearCookies();
    cy.visit("/dang-ky");
    cy.wait(1000);
    cy.intercept("POST", "**/api/auth/sign-up/email").as("signUpSuccess");
    cy.get('input[name="name"]').type("Sinh viên Đăng Ký UI");
    cy.get('input[name="email"]').type("reg-ui@qa.test");
    cy.get('input[name="password"]').type("QaRegisterPass1234", { log: false });
    cy.get('button[type="submit"]').click();
    cy.wait("@signUpSuccess").its("response.statusCode").should("eq", 200);
    cy.location("pathname", { timeout: 30000 }).should("eq", "/sinh-vien");
  });

  it("[S1-FC01-FE-008] Đăng nhập thành công với tài khoản Quản trị viên", () => {
    cy.qaLoginAdmin();
    cy.visit("/quan-tri");
    cy.location("pathname").should("eq", "/quan-tri");
    cy.contains("h1", "Chào bạn, quản trị viên").should("be.visible");
  });
});
