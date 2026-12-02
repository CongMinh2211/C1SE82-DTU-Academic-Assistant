// Kiểm tra form đăng nhập và bảo vệ trang khi chưa có phiên hợp lệ.
// Các request dùng backend thử nghiệm; không kiểm tra Google OAuth.
describe("Đăng nhập và bảo vệ trang", () => {
  // Xóa cookie để ca trước không ảnh hưởng trạng thái đăng nhập của ca sau.
  beforeEach(() => { cy.clearCookies(); });

  it("hiển thị form và chuyển đổi trạng thái mật khẩu", () => {
    cy.visit("/dang-nhap");
    cy.get('input[name="email"]').should("have.attr", "type", "email");
    cy.get('input[name="password"]').should("have.attr", "type", "password");
    cy.get('button[aria-label="Hiện mật khẩu"]').click();
    cy.get('input[name="password"]').should("have.attr", "type", "text");
    cy.get('button[aria-label="Ẩn mật khẩu"]').click();
    cy.get('input[name="password"]').should("have.attr", "type", "password");
  });

  it("chặn gửi form trống", () => {
    cy.visit("/dang-nhap");
    cy.get('button[type="submit"]').click();
    // Kiểm tra xác thực required của trình duyệt qua thuộc tính valueMissing.
    cy.get('input[name="email"]').then(($input) => {
      expect($input[0].validity.valueMissing).to.equal(true);
    });
    cy.location("pathname").should("eq", "/dang-nhap");
  });

  it("không cho truy cập trang sinh viên khi chưa đăng nhập", () => {
    cy.visit("/sinh-vien/hoi-dap");
    cy.location("pathname").should("eq", "/dang-nhap");
  });

  it("không cho truy cập trang quản trị khi chưa đăng nhập", () => {
    cy.visit("/quan-tri/tai-lieu");
    cy.location("pathname").should("eq", "/dang-nhap");
  });

  it("hiển thị lỗi cho thông tin đăng nhập sai", () => {
    cy.visit("/dang-nhap");
    // Theo dõi request thật, không thay thế response bằng dữ liệu giả.
    cy.intercept("POST", "**/api/auth/sign-in/email").as("login");
    cy.get('input[name="email"]').type("invalid@example.test");
    cy.get('input[name="password"]').type("invalid-password", { log: false });
    cy.get('button[type="submit"]').click();
    cy.wait("@login").its("response.statusCode").should("be.oneOf", [400, 401]);
    cy.get('[role="alert"]').should("contain.text", "Email hoặc mật khẩu");
  });
});
