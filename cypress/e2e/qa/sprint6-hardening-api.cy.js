// Sprint 6 - Backend: Hardening & Error Handling API - PB29 / PB30
describe("Sprint 6 - BE: Hardening & Error Handling API", () => {
  it("[S6-FC15-BE-001] Endpoint không tồn tại (/api/app/khong-ton-tai-qa) trả 404 JSON chuẩn, không lộ stack trace", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "GET",
      url: "/api/app/khong-ton-tai-qa",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(404);
      expect(res.body).to.have.property("error");
      expect(JSON.stringify(res.body)).to.not.include("stack");
    });
  });

  it("[S6-FC15-BE-002] HTTP Method không hỗ trợ (PUT /api/health) trả 405 Method Not Allowed", () => {
    cy.request({
      method: "PUT",
      url: "/api/health",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(405);
    });
  });
});
