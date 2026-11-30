// Sprint 6 - Frontend: UAT End-to-End Smoke Journeys - PB30 / C1SE82-50
describe("Sprint 6 - FE: UAT End-to-End Smoke", () => {
  it("[S6-FC15-FE-001] Luồng UAT Sinh viên xuyên suốt: Trang chủ -> Gửi câu hỏi từ thanh hỏi nhanh -> Hỏi đáp -> FAQ -> Lịch sử", () => {
    cy.qaLoginStudent();
    let createdCid = null;
    cy.intercept("POST", "**/api/app/chat").as("uatChat");
    cy.viewport(1366, 768);
    cy.qaVisitHydrated("/sinh-vien");
    cy.get("#home-question").type("Xem lịch học ở đâu?");
    cy.get('form.question-composer button[type="submit"]').click();
    cy.location("pathname", { timeout: 20000 }).should("eq", "/sinh-vien/hoi-dap");
    cy.wait("@uatChat", { timeout: 30000 }).then(({ response }) => {
      expect(response.statusCode).to.eq(200);
      createdCid = response.body?.id || null;
    });
    cy.contains("mydtu.duytan.edu.vn", { timeout: 15000 }).should("be.visible");
    cy.get("#main-navigation").contains("a", "FAQ & thủ tục").click();
    cy.location("pathname").should("eq", "/sinh-vien/faq");
    cy.get("#main-navigation").contains("a", "Lịch sử hỏi đáp").click();
    cy.location("pathname").should("eq", "/sinh-vien/lich-su");
    cy.then(() => {
      if (createdCid) cy.qaCleanupConversation(createdCid);
    });
  });

  it("[S6-FC15-FE-002] Luồng UAT Quản trị viên: Tổng quan -> Tài liệu -> Nhật ký -> Chuyển đổi xem giao diện sinh viên", () => {
    cy.qaLoginAdmin();
    cy.viewport(1366, 768);
    cy.qaVisitHydrated("/quan-tri");
    cy.contains("h1", "Chào bạn, quản trị viên").should("be.visible");
    cy.get("#main-navigation").contains("a", "Tài liệu & nguồn").click();
    cy.location("pathname").should("eq", "/quan-tri/tai-lieu");
    cy.get("#main-navigation").contains("a", "Lịch sử & nhật ký").click();
    cy.location("pathname").should("eq", "/quan-tri/nhat-ky");
    cy.get('button[aria-label="Mở menu quản trị viên"]').click();
    cy.contains("#account-menu a", "Xem giao diện sinh viên").click();
    cy.location("pathname", { timeout: 20000 }).should("eq", "/sinh-vien");
  });
});
