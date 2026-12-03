// Kiểm tra tùy chọn trên trình duyệt và API bằng tài khoản QA riêng.
describe("Testcase cài đặt Sprint 5", () => {
  beforeEach(() => {
    cy.env(["TEST_EMAIL","TEST_PASSWORD"]).then((v) => {
      cy.session("settings-student", () => {
        cy.visit("/dang-nhap"); cy.get('input[name="email"]').type(v.TEST_EMAIL,{log:false});
        cy.get('input[name="password"]').type(v.TEST_PASSWORD,{log:false});
        cy.get('button[type="submit"]').click(); cy.location("pathname",{timeout:120000}).should("eq","/sinh-vien");
      });
    });
  });
  for (const [id,value] of [["TC_S5_FLOW_001","dark"],["TC_S5_FLOW_002","system"],["TC_S5_FLOW_003","light"]]) {
    it(`${id}: giữ chế độ ${value} sau tải lại`, () => {
      cy.visit("/sinh-vien/cai-dat"); cy.contains("button","Giao diện").click();
      cy.get('select[aria-label="Chế độ hiển thị"]').select(value).should("have.value",value);
      cy.reload(); cy.contains("button","Giao diện").click();
      cy.get('select[aria-label="Chế độ hiển thị"]').should("have.value",value);
    });
  }
  for (const [id,value] of [["TC_S5_FLOW_004","en"],["TC_S5_FLOW_005","hi"],["TC_S5_FLOW_006","vi"]]) {
    it(`${id}: lưu ngôn ngữ ${value} và đọc lại từ API`, () => {
      cy.visit("/sinh-vien/cai-dat"); cy.contains("button","Ngôn ngữ").click();
      cy.intercept("PATCH","**/api/app/language-preferences").as("saveLanguage");
      if (value === "vi") { cy.get(".settings-feature-list select").first().should("be.enabled").select("en"); cy.wait("@saveLanguage"); }
      cy.get(".settings-feature-list select").first().should("be.enabled").select(value);
      cy.wait("@saveLanguage").its("response.statusCode").should("eq",200);
      cy.reload(); cy.request("/api/app/language-preferences").its("body.ui_language").should("eq",value);
      // Giữ ngôn ngữ Việt cho các ca sau, bằng chính API của tài khoản QA.
      cy.request({method:"PATCH",url:"/api/app/language-preferences",headers:{origin:Cypress.config("baseUrl")},body:{ui_language:"vi",answer_language:"auto"}});
    });
  }
});
