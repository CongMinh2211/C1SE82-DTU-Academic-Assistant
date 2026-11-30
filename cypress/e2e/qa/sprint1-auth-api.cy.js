// Sprint 1 - Backend: API Xác thực (Đăng nhập, Đăng ký, Phiên, Đăng xuất) - PB01 / C1SE82-16
describe("Sprint 1 - BE: Auth API (PB01)", () => {
  const origin = () => Cypress.config("baseUrl");
  let studentCookie = "";

  it("[S1-FC01-BE-001] POST /api/auth/sign-in/email đăng nhập hợp lệ trả 200 và phiên cookie", () => {
    cy.clearCookies();
    cy.qaAccounts().then(({ student }) => {
      cy.request({
        method: "POST",
        url: "/api/auth/sign-in/email",
        headers: { Origin: origin() },
        body: { email: student.email, password: student.password },
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body.user.email).to.eq(student.email);
        expect(res.body.user.role).to.eq("user");
        const setCookie = res.headers["set-cookie"];
        expect(setCookie).to.exist;
        studentCookie = Array.isArray(setCookie)
          ? setCookie.map((c) => c.split(";")[0]).join("; ")
          : String(setCookie).split(";")[0];
      });
    });
  });

  it("[S1-FC01-BE-002] POST /api/auth/sign-in/email sai mật khẩu trả 401", () => {
    cy.request({
      method: "POST",
      url: "/api/auth/sign-in/email",
      headers: { Origin: origin() },
      body: { email: "qa-wrong@example.test", password: "WrongPassword12345" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.be.oneOf([400, 401]);
      expect(res.body?.token).to.be.undefined;
    });
  });

  it("[S1-FC01-BE-003] POST /api/auth/sign-in/email thiếu trường bắt buộc trả 400", () => {
    cy.request({
      method: "POST",
      url: "/api/auth/sign-in/email",
      headers: { Origin: origin() },
      body: {},
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(400);
    });
  });

  it("[S1-FC01-BE-004] POST /api/auth/sign-up/email mật khẩu 11 ký tự (< 12) trả 400", () => {
    cy.request({
      method: "POST",
      url: "/api/auth/sign-up/email",
      headers: { Origin: origin() },
      body: { name: "QA Boundary", email: "qa-b11@example.test", password: "12345678901" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(400);
    });
  });

  it("[S1-FC01-BE-005] API đăng ký tạo tài khoản mới thành công (200) và chặn đăng ký trùng email", () => {
    // Bước 1: Tạo tài khoản mới với mật khẩu đủ 16 ký tự
    cy.request({
      method: "POST",
      url: "/api/auth/sign-up/email",
      headers: { Origin: origin() },
      body: { name: "Sinh viên Đăng Ký API", email: "reg-api@qa.test", password: "QaApiRegister1234" },
    }).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body.user.email).to.eq("reg-api@qa.test");
      expect(res.body.user.role).to.eq("user");
    });

    // Bước 2: Đăng ký lặp lại cùng email phải bị từ chối
    cy.request({
      method: "POST",
      url: "/api/auth/sign-up/email",
      headers: { Origin: origin() },
      body: { name: "Trùng Email", email: "reg-api@qa.test", password: "QaApiRegister1234" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.be.oneOf([400, 409, 422]);
    });
  });

  it("[S1-FC01-BE-006] GET /api/app/me khi chưa đăng nhập trả 401", () => {
    cy.clearCookies();
    cy.request({
      method: "GET",
      url: "/api/app/me",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(401);
    });
  });

  it("[S1-FC01-BE-007] GET /api/app/me sau đăng nhập trả 200 và đúng hồ sơ người dùng", () => {
    expect(studentCookie, "Cần cookie phiên từ S1-FC01-BE-001").to.be.a("string").and.not.be.empty;
    cy.qaAccounts().then(({ student }) => {
      cy.request({
        method: "GET",
        url: "/api/app/me",
        headers: { Cookie: studentCookie },
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body.user.email).to.eq(student.email);
        expect(res.body.user.role).to.eq("user");
        expect(res.body).to.have.property("canResetPassword");
      });
    });
  });

  it("[S1-FC01-BE-008] POST /api/auth/sign-out thu hồi phiên làm việc trên server", () => {
    expect(studentCookie, "Cần cookie phiên từ S1-FC01-BE-001").to.be.a("string").and.not.be.empty;
    cy.request({
      method: "POST",
      url: "/api/auth/sign-out",
      headers: { Origin: origin(), Cookie: studentCookie },
      body: {},
    }).then((res) => {
      expect(res.status).to.eq(200);
    });
    cy.request({
      method: "GET",
      url: "/api/app/me",
      headers: { Cookie: studentCookie },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(401);
    });
  });
});
