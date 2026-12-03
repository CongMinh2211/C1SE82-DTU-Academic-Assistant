// Các biên độ dài thật trên form và API, chỉ dùng người dùng QA tạm.
describe("Biên đầu vào đăng ký Sprint 1", () => {
  beforeEach(() => cy.clearCookies());
  for (const [id,name,password] of [
    ["TC_S1_FLOW_010","Sinh viên QA","A1234567890!"],
    ["TC_S1_FLOW_011","Sinh viên QA","A".repeat(127)+"!"],
    ["TC_S1_FLOW_012","A".repeat(100),"password-1234"],
  ]) {
    it(`${id}: kiểm tra giá trị tại biên`, () => {
      const email=`boundary-${id.toLowerCase()}-${Date.now()}@example.test`;
      cy.visit("/dang-ky"); cy.intercept("POST","**/api/auth/sign-up/email").as("signup");
      cy.get('input[name="name"]').type(name,{delay:0});cy.get('input[name="email"]').type(email,{delay:0});
      cy.get('input[name="password"]').type(password,{delay:0,log:false});cy.get('button[type="submit"]').click();
      cy.wait("@signup").its("response.statusCode").should("eq",200);
      cy.location("pathname",{timeout:120000}).should("eq","/sinh-vien");
      cy.request("/api/app/me").then(r=>{expect(r.body.user.email).to.eq(email);expect(r.body.user.name).to.eq(name);expect(r.body.user.role).to.eq("user");});
      cy.clearCookies(); cy.visit("/dang-nhap");
      cy.get('input[name="email"]').type(email,{log:false});cy.get('input[name="password"]').type(password,{delay:0,log:false});
      cy.get('button[type="submit"]').click();cy.location("pathname",{timeout:120000}).should("eq","/sinh-vien");
      cy.request("/api/app/me").its("body.user.email").should("eq",email);
      cy.clearCookies();cy.env(["ADMIN_EMAIL","ADMIN_PASSWORD"]).then(v=>{
        cy.request({method:"POST",url:"/api/auth/sign-in/email",headers:{origin:Cypress.config("baseUrl")},body:{email:v.ADMIN_EMAIL,password:v.ADMIN_PASSWORD}});
        cy.request(`/api/app/admin/users?q=${encodeURIComponent(email)}`).then(r=>expect(r.body.items.filter(u=>u.email===email)).to.have.length(1));
      });
    });
  }
});
