// Sprint 2 - Backend: Database & Health Check - PB21 / C1SE82-8 / C1SE82-14
describe("Sprint 2 - BE: Database & Health (PB21)", () => {
  it("[S2-FC09-BE-001] GET /api/health xác nhận kết nối CSDL và tài liệu active sẵn sàng", () => {
    cy.request("/api/health").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.deep.equal({ status: "ready" });
      expect(String(res.headers["cache-control"] || "")).to.include("no-store");
    });
  });

  it("[S2-FC04-BE-001] Kiểm tra dữ liệu kho tri thức trong CSDL qua GET /api/app/admin/stats", () => {
    cy.qaLoginAdmin();
    cy.request("/api/app/admin/stats").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body.documents).to.be.greaterThan(0);
      expect(res.body.published).to.be.greaterThan(0);
      expect(res.body.chunks).to.be.greaterThan(0);
      expect(res.body.users).to.be.at.least(2);
    });
  });
});
