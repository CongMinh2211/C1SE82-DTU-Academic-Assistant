// Các thao tác sinh viên theo testcase, dùng backend và tài khoản QA thật.
describe("Testcase sinh viên Sprint 2, 3 và 5", () => {
  beforeEach(() => {
    cy.env(["TEST_EMAIL","TEST_PASSWORD"]).then((v) => {
      cy.session("student-case",() => {
        cy.visit("/dang-nhap"); cy.get('input[name="email"]').type(v.TEST_EMAIL,{log:false});
        cy.get('input[name="password"]').type(v.TEST_PASSWORD,{log:false});
        cy.get('button[type="submit"]').click(); cy.location("pathname",{timeout:120000}).should("eq","/sinh-vien");
      });
    });
  });
  it("TC_S2_UI_002: chọn chủ đề học phí ở trang chủ", () => {
    cy.visit("/sinh-vien"); cy.get('.topic-grid a').contains("Học phí").click();
    cy.location("pathname").should("eq","/sinh-vien/faq");
    cy.location("search").then((q)=>expect(new URLSearchParams(q).get("chu-de")).to.eq("Học phí"));
    cy.contains("Chưa có FAQ đã xuất bản").should("be.visible");
  });
  it("TC_S5_FLOW_007: mở đóng voice giữ bản nháp và không gửi chat", () => {
    cy.intercept("POST","**/api/app/chat").as("chat"); cy.visit("/sinh-vien/hoi-dap");
    cy.get("textarea[required]").type("Bản nháp thử nghiệm");
    cy.contains("button","Chế độ giọng nói").click(); cy.contains("button","Chế độ giọng nói").click();
    cy.get("textarea[required]").should("have.value","Bản nháp thử nghiệm").type(" tiếp").should("have.value","Bản nháp thử nghiệm tiếp");
    cy.get("@chat.all").should("have.length",0);
  });
  it("TC_S3_UI_003: ô hỏi giới hạn 2500 ký tự", () => {
    cy.intercept("POST","**/api/app/chat").as("chat");cy.visit("/sinh-vien/hoi-dap");
    cy.get("textarea[required]").should("have.attr","maxlength","2500").type("x".repeat(2501),{delay:0});
    cy.get("textarea[required]").invoke("val").should("have.length",2500);cy.get("@chat.all").should("have.length",0);
  });
});
