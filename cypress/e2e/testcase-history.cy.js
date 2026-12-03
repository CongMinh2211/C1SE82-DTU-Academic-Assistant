// Luồng lịch sử dùng hai hội thoại được tạo trên CSDL QA tạm, không đụng dữ liệu người dùng.
describe("Testcase lịch sử Sprint 4", () => {
  let first, second;
  before(() => {
    cy.env(["TEST_EMAIL","TEST_PASSWORD"]).then(v=>{
      cy.request({method:"POST",url:"/api/auth/sign-in/email",headers:{origin:Cypress.config("baseUrl")},body:{email:v.TEST_EMAIL,password:v.TEST_PASSWORD}});
      // UUID dùng API trình duyệt để mỗi lần chạy không va chạm.
      const chat=()=>cy.window().then(w=>cy.request({method:"POST",url:"/api/app/chat",headers:{origin:Cypress.config("baseUrl")},body:{question:"Xin chào",requestId:w.crypto.randomUUID(),useWeb:false}}));
      cy.visit("/sinh-vien");chat().then(r=>{first=r.body.id;});chat().then(r=>{second=r.body.id;});
    });
  });
  beforeEach(() => {
    cy.env(["TEST_EMAIL","TEST_PASSWORD"]).then(v=>{
      cy.request({method:"POST",url:"/api/auth/sign-in/email",headers:{origin:Cypress.config("baseUrl")},body:{email:v.TEST_EMAIL,password:v.TEST_PASSWORD}});
    });
  });
  it("TC_S4_FLOW_011: đổi tên và tìm hội thoại", () => {
    cy.visit("/sinh-vien/lich-su");cy.get(`a[href*="${first}"]`).closest(".history-record").contains("button","Đổi tên").click();
    cy.get('.dialog-actions').closest('form').find('input').clear().type("Hội thoại QA cần tìm");
    cy.contains('button[type="submit"]',"Lưu tên").click();cy.contains("Hội thoại QA cần tìm").should("be.visible");
    cy.reload();cy.get('input[placeholder="Tìm tên hoặc nội dung…"]').type("Hội thoại QA cần tìm");
    cy.get(`a[href*="${first}"]`).should("contain.text","Hội thoại QA cần tìm");
    cy.request(`/api/app/conversations/${first}`).then(r=>{expect(r.body.id).to.eq(first);expect(r.body.messages.some(m=>m.role==="user" && m.content==="Xin chào")).to.eq(true);});
    cy.get(`a[href*="${first}"]`).click();cy.location("search").should("include",first);cy.contains("Xin chào").should("be.visible");
    cy.clearCookies();cy.env(["ADMIN_EMAIL","ADMIN_PASSWORD"]).then(v=>cy.request({method:"POST",url:"/api/auth/sign-in/email",headers:{origin:Cypress.config("baseUrl")},body:{email:v.ADMIN_EMAIL,password:v.ADMIN_PASSWORD}}));
    cy.request({url:`/api/app/conversations/${first}`,failOnStatusCode:false}).its("status").should("eq",404);
  });
  it("TC_S4_UI_004: chuyển thùng rác và khôi phục", () => {
    cy.visit("/sinh-vien/lich-su");cy.get(`a[href*="${first}"]`).closest(".history-record").contains("button","Xóa").click();
    cy.contains('button[type="submit"]',"Chuyển vào thùng rác").click();cy.get(`a[href*="${first}"]`).should("not.exist");
    cy.contains("button","Thùng rác").click();cy.contains(".history-record","Hội thoại QA cần tìm").contains("button","Khôi phục").click();
    cy.contains("button","Hội thoại").click();cy.get(`a[href*="${first}"]`).should("be.visible");
    cy.request(`/api/app/conversations/${first}`).then(r=>expect(r.body.messages.some(m=>m.content==="Xin chào")).to.eq(true));
  });
  it("TC_S4_FLOW_012: hủy xóa vĩnh viễn", () => {
    cy.visit("/sinh-vien/lich-su");cy.get(`a[href*="${first}"]`).closest(".history-record").contains("button","Xóa").click();
    cy.contains('button[type="submit"]',"Chuyển vào thùng rác").click();cy.contains("button","Thùng rác").click();
    cy.intercept("DELETE",`**/api/app/conversations/${first}/permanent`).as("permanent");
    cy.contains(".history-record","Hội thoại QA cần tìm").contains("button","Xóa vĩnh viễn").click();
    cy.contains("Xóa vĩnh viễn hội thoại?").should("be.visible");cy.contains("button","Hủy").click();cy.get("@permanent.all").should("have.length",0);
    cy.reload();cy.contains("button","Thùng rác").click();cy.contains(".history-record","Hội thoại QA cần tìm").contains("button","Khôi phục").should("be.visible");
    cy.contains(".history-record","Hội thoại QA cần tìm").contains("button","Khôi phục").click();
    cy.contains("button","Hội thoại").click();cy.get(`a[href*="${first}"]`).should("be.visible");
    cy.get(`a[href*="${first}"]`).closest(".history-record").contains("button","Xóa").click();cy.contains('button[type="submit"]',"Chuyển vào thùng rác").click();
  });
  it("TC_S4_FLOW_013: chỉ xóa vĩnh viễn hội thoại đã chọn", () => {
    cy.visit("/sinh-vien/lich-su");cy.contains("button","Thùng rác").click();
    cy.contains(".history-record","Hội thoại QA cần tìm").contains("button","Xóa vĩnh viễn").click();
    cy.intercept("DELETE",`**/api/app/conversations/${first}/permanent`).as("permanent");
    cy.get('dialog[open]').contains("button","Xóa vĩnh viễn").click();cy.wait("@permanent").its("response.statusCode").should("eq",200);
    cy.contains(".history-record","Hội thoại QA cần tìm").should("not.exist");
    cy.request({url:`/api/app/conversations/${first}`,failOnStatusCode:false}).its("status").should("eq",404);
    cy.request(`/api/app/conversations/${second}`).its("status").should("eq",200);
  });
});
