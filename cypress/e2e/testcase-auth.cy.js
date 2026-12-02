// Thử đăng ký/đăng nhập với dữ liệu giả trên CSDL tạm do test:e2e:local tạo.
describe("Testcase xác thực Sprint 1", () => {
  beforeEach(() => { cy.clearCookies(); });
  const fill = (name, email, password) => {
    if (name !== null) cy.get('input[name="name"]').type(name);
    if (email !== null) cy.get('input[name="email"]').type(email);
    if (password !== null) cy.get('input[name="password"]').type(password, { log: false });
  };
  const assertUserCount = (email, count) => {
    cy.clearCookies();
    cy.env(["ADMIN_EMAIL","ADMIN_PASSWORD"]).then((v) => {
      cy.request({method:"POST",url:"/api/auth/sign-in/email",headers:{origin:Cypress.config("baseUrl")},body:{email:v.ADMIN_EMAIL,password:v.ADMIN_PASSWORD}}).its("status").should("eq",200);
      cy.request(`/api/app/admin/users?q=${encodeURIComponent(email)}`).then((r) => {
        expect(r.body.items.filter((u)=>u.email===email)).to.have.length(count);
      });
    });
  };
  for (const [id,name,email,password,field,property] of [
    ["TC_S1_FLOW_005", null, "name@example.test", "password-1234", "name", "valueMissing"],
    ["TC_S1_FLOW_006", "A", "name@example.test", "password-1234", "name", "tooShort"],
    ["TC_S1_FLOW_007", "Sinh viên QA", null, "password-1234", "email", "valueMissing"],
    ["TC_S1_FLOW_008", "Sinh viên QA", "email-khong-hop-le", "password-1234", "email", "typeMismatch"],
    ["TC_S1_FLOW_009", "Sinh viên QA", "name@example.test", null, "password", "valueMissing"],
  ]) {
    it(`${id}: từ chối dữ liệu đăng ký không hợp lệ`, () => {
      cy.visit("/dang-ky");
      cy.intercept("POST", "**/api/auth/sign-up/email").as("signup");
      fill(name,email,password); cy.get('button[type="submit"]').click();
      cy.get(`input[name="${field}"]`).then(($input) => expect($input[0].validity[property]).to.equal(true));
      cy.get("@signup.all").should("have.length",0);
      cy.location("pathname").should("eq","/dang-ky");
      cy.request({url:"/api/app/me",failOnStatusCode:false}).its("status").should("eq",401);
    });
  }
  it("TC_S1_UI_002: từ chối mật khẩu dưới 12 ký tự", () => {
    cy.visit("/dang-ky"); cy.intercept("POST","**/api/auth/sign-up/email").as("signup");
    fill("Sinh viên QA","short-password@example.test","12345678901"); cy.get('button[type="submit"]').click();
    // Chromium/Cypress có thể cho request đi; điều quan trọng là không tạo tài khoản/phiên và báo lỗi.
    cy.wait("@signup").its("response.statusCode").should("be.oneOf",[400,422]);
    cy.get('[role="alert"]').should("contain.text","mật khẩu từ 12 ký tự");
    cy.request({url:"/api/app/me",failOnStatusCode:false}).its("status").should("eq",401);
    assertUserCount("short-password@example.test",0);
  });
  it("TC_S1_UI_001: tạo tài khoản và giữ phiên sau khi tải lại", () => {
    const email=`signup-${Date.now()}@example.test`;
    cy.visit("/dang-ky"); cy.intercept("POST", "**/api/auth/sign-up/email").as("signup");
    fill("Sinh viên QA",email,"password-1234"); cy.get('button[type="submit"]').click();
    cy.wait("@signup").its("response.statusCode").should("eq",200);
    cy.location("pathname",{timeout:120000}).should("eq","/sinh-vien");
    cy.reload(); cy.request("/api/app/me").then((r)=>{expect(r.body.user.email).to.eq(email);expect(r.body.user.role).to.eq("user");});
    assertUserCount(email,1);
  });
  it("TC_S1_UI_003: email trùng không tạo phiên mới", () => {
    cy.env(["TEST_EMAIL"]).then(({TEST_EMAIL})=>{
      cy.visit("/dang-ky"); cy.intercept("POST", "**/api/auth/sign-up/email").as("signup");
      fill("Sinh viên QA",TEST_EMAIL,"password-1234"); cy.get('button[type="submit"]').click();
      cy.wait("@signup").its("response.statusCode").should("be.oneOf",[400,409,422]);
      cy.get('[role="alert"]').should("be.visible");
      cy.request({url:"/api/app/me",failOnStatusCode:false}).its("status").should("eq",401);
      assertUserCount(TEST_EMAIL,1);
    });
  });
  it("TC_S1_UI_007: liên kết đặt lại không có token bị từ chối", () => {
    cy.visit("/dat-lai-mat-khau"); cy.get('input[name="password"]').type("password-1234",{log:false});
    cy.get('button[type="submit"]').click(); cy.get('[role="alert"]').should("contain.text","Liên kết không hợp lệ");
    cy.location("pathname").should("eq","/dat-lai-mat-khau");
    cy.request({url:"/api/app/me",failOnStatusCode:false}).its("status").should("eq",401);
  });
  for (const [id,email,password,field,property] of [
    ["TC_S1_FLOW_001",null,"password-1234","email","valueMissing"],
    ["TC_S1_FLOW_002","invalid-email","password-1234","email","typeMismatch"],
    ["TC_S1_FLOW_003","student@example.test",null,"password","valueMissing"],
  ]) {
    it(`${id}: từ chối dữ liệu đăng nhập không hợp lệ`, () => {
      cy.visit("/dang-nhap"); cy.intercept("POST","**/api/auth/sign-in/email").as("signin");
      if(email) cy.get('input[name="email"]').type(email);
      if(password) cy.get('input[name="password"]').type(password,{log:false});
      cy.get('button[type="submit"]').click();
      cy.get(`input[name="${field}"]`).then(($input)=>expect($input[0].validity[property]).to.eq(true));
      cy.get("@signin.all").should("have.length",0);
      cy.request({url:"/api/app/me",failOnStatusCode:false}).its("status").should("eq",401);
    });
  }
  it("TC_S1_FLOW_004: email chưa đăng ký bị từ chối", () => {
    cy.visit("/dang-nhap"); cy.intercept("POST","**/api/auth/sign-in/email").as("signin");
    cy.get('input[name="email"]').type("unknown@example.test"); cy.get('input[name="password"]').type("password-1234",{log:false});
    cy.get('button[type="submit"]').click(); cy.wait("@signin").its("response.statusCode").should("be.oneOf",[400,401]);
    cy.get('[role="alert"]').should("contain.text","Email hoặc mật khẩu");
    cy.request({url:"/api/app/me",failOnStatusCode:false}).its("status").should("eq",401);
  });
  for (const [id,role] of [["TC_S1_UI_004","student"],["TC_S1_UI_005","admin"]]) {
    it(`${id}: đăng nhập và kiểm tra vai trò`, () => {
      cy.env(["TEST_EMAIL","TEST_PASSWORD","ADMIN_EMAIL","ADMIN_PASSWORD"]).then((v)=>{
        const email=role==="admin"?v.ADMIN_EMAIL:v.TEST_EMAIL;
        cy.visit("/dang-nhap"); cy.get('input[name="email"]').type(email,{log:false});
        cy.get('input[name="password"]').type(role==="admin"?v.ADMIN_PASSWORD:v.TEST_PASSWORD,{log:false});
        cy.get('button[type="submit"]').click();
        cy.location("pathname",{timeout:120000}).should("eq",role==="admin"?"/quan-tri":"/sinh-vien");
        cy.reload(); cy.request("/api/app/me").then(r=>{expect(r.body.user.email).to.eq(email);expect(r.body.user.role).to.eq(role==="admin"?"admin":"user");});
      });
    });
  }
});
