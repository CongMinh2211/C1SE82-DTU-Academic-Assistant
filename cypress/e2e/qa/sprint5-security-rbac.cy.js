// Sprint 5 - Frontend: RBAC, Route Protection & Public Share Security - PB24 / PB25 / PB27
describe("Sprint 5 - FE: RBAC & Security", () => {
  it("[S5-FE-RBAC-001] Chặn truy cập trang sinh viên và trang quản trị khi chưa đăng nhập", () => {
    cy.clearCookies();
    cy.visit("/sinh-vien/hoi-dap");
    cy.location("pathname", { timeout: 20000 }).should("eq", "/dang-nhap");
    cy.visit("/quan-tri/tai-lieu");
    cy.location("pathname", { timeout: 20000 }).should("eq", "/dang-nhap");
  });

  it("[S5-FE-RBAC-002] Sinh viên bị chặn truy cập mọi trang trong khu vực /quan-tri/*", () => {
    cy.qaLoginStudent();
    for (const adminPath of ["/quan-tri", "/quan-tri/tai-lieu", "/quan-tri/tai-khoan", "/quan-tri/nhat-ky"]) {
      cy.visit(adminPath);
      cy.location("pathname", { timeout: 20000 }).should("not.include", "/quan-tri");
    }
  });

  it("[S5-FE-SHARE-001] Liên kết chia sẻ không tồn tại hoặc đã thu hồi hiển thị thông báo an toàn", () => {
    cy.visit("/chia-se/token-khong-ton-tai-qa-s5");
    cy.contains("h1", "Liên kết không khả dụng").should("be.visible");
    cy.contains("a", "Về trang chủ").should("be.visible");
  });
});
