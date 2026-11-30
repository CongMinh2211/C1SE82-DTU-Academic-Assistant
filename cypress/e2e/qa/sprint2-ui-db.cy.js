// Sprint 2 - Frontend: UI Shell & Figma Alignment - PB33 / C1SE82-9
describe("Sprint 2 - FE: UI Shell & Figma Alignment (PB33)", () => {
  it("[S2-FC16-FE-001] Trang chủ sinh viên /sinh-vien hiển thị đúng các khu vực thiết kế Figma", () => {
    cy.qaLoginStudent();
    cy.viewport(1366, 768);
    cy.visit("/sinh-vien");
    cy.get(".student-hero").should("be.visible");
    cy.get("#home-question").should("be.visible");
    cy.get(".topic-grid .topic-card").should("have.length", 4);
    cy.get("footer.student-contact-footer").should("be.visible").and("contain.text", "Ban Đào tạo");
  });

  it("[S2-FC15-FE-001] Thanh điều hướng Sidebar Sinh viên đủ 7 mục và điều hướng chính xác", () => {
    cy.qaLoginStudent();
    cy.viewport(1366, 768);
    cy.visit("/sinh-vien");
    const labels = [
      "Trang chủ",
      "Hỏi đáp học vụ",
      "FAQ & thủ tục",
      "Lịch sử hỏi đáp",
      "Gửi góp ý",
      "Tài khoản",
      "Cài đặt",
    ];
    labels.forEach((label) => {
      cy.get("#main-navigation").contains("a", label).should("be.visible");
    });
    cy.get("#main-navigation").contains("a", "FAQ & thủ tục").click();
    cy.location("pathname").should("eq", "/sinh-vien/faq");
  });

  it("[S2-FC15-FE-002] Thanh điều hướng Sidebar Quản trị đủ 8 mục và điều hướng chính xác", () => {
    cy.qaLoginAdmin();
    cy.viewport(1366, 768);
    cy.visit("/quan-tri");
    const labels = [
      "Tổng quan",
      "Tài liệu & nguồn",
      "Xử lý tài liệu",
      "Quản lý FAQ",
      "Phản hồi",
      "Thống kê",
      "Lịch sử & nhật ký",
      "Tài khoản",
    ];
    labels.forEach((label) => {
      cy.get("#main-navigation").contains("a", label).should("be.visible");
    });
    cy.get("#main-navigation").contains("a", "Tài liệu & nguồn").click();
    cy.location("pathname").should("eq", "/quan-tri/tai-lieu");
  });

  it("[S2-FC15-FE-003] Hiển thị trang 404 thân thiện khi truy cập đường dẫn không tồn tại", () => {
    cy.request({ url: "/trang-khong-ton-tai-qa-s2", failOnStatusCode: false }).then((res) => {
      expect(res.status).to.eq(404);
    });
    cy.visit("/trang-khong-ton-tai-qa-s2", { failOnStatusCode: false });
    cy.contains("h1", "Không tìm thấy trang").should("be.visible");
    cy.contains("a", "Về trang chủ").should("be.visible");
  });
});
