// Giả lập Web Speech API để kiểm tra trạng thái phát, không kiểm tra âm thanh loa thật.
describe("Giọng nói khi chuyển trang", () => {
  let email;
  let password;
  before(() => {
    cy.env(["TEST_EMAIL", "TEST_PASSWORD"]).then((values) => {
      email = values.TEST_EMAIL; password = values.TEST_PASSWORD;
      if (!email || !password) throw new Error("Chạy npm.cmd run test:e2e:local:open để tạo tài khoản kiểm thử.");
    });
  });
  beforeEach(() => {
    cy.session("test-student", () => {
      cy.visit("/dang-nhap");
      cy.get('input[name="email"]').type(email, { log: false });
      cy.get('input[name="password"]').type(password, { log: false });
      cy.get('button[type="submit"]').click();
      cy.location("pathname", { timeout: 120000 }).should("eq", "/sinh-vien");
    });
  });
  it("tiếp tục phát khi đổi trang và dừng khi nhấn nút", () => {
    // Hội thoại có nguồn giả giúp nút nghe hoạt động mà không cần gọi AI thật.
    const id = "11111111-1111-4111-8111-111111111111";
    const now = new Date().toISOString();
    const answer = { id: "22222222-2222-4222-8222-222222222222", role: "assistant", content: "Thông tin học vụ kiểm thử. [1]", status: "answered", created_at: now,
      citations: [{ id: "1", chunkId: "chunk", documentId: "doc", revisionId: "rev", title: "Nguồn kiểm thử", version: 1, page: 1, pageEnd: 1, section: "", quote: "Kiểm thử", scope: "Kiểm thử" }] };
    cy.intercept("GET", `**/api/app/conversations/${id}`, { id, title: "Kiểm thử", created_at: now, updated_at: now, messages: [answer] }).as("conversation");
    cy.intercept("GET", "**/api/app/language-preferences").as("preferences");
    // Cài stub trước khi trang tải để theo dõi speak/cancel mà không sử dụng loa.
    cy.visit(`/sinh-vien/hoi-dap?c=${id}`, { onBeforeLoad(win) {
      cy.stub(win.speechSynthesis, "getVoices").returns([{ lang: "vi-VN" }]);
      cy.stub(win.speechSynthesis, "speak").as("speak");
      cy.stub(win.speechSynthesis, "cancel").as("cancel");
      win.SpeechSynthesisUtterance = function (text) { this.text = text; };
    } });
    cy.wait("@conversation"); cy.wait("@preferences");
    cy.contains("button", "Chế độ giọng nói").click();
    cy.contains("button", "Nghe câu trả lời gần nhất").click();
    cy.get("@speak").should("have.been.calledOnce");
    cy.get('a[href="/sinh-vien/faq"]').first().click();
    cy.location("pathname", { timeout: 120000 }).should("eq", "/sinh-vien/faq");
    // Chuyển trang không hủy phát; nhấn Dừng đọc phải gọi cancel đúng một lần.
    cy.get("@cancel").should("not.have.been.called");
    cy.get(".voice-floating-control").contains("button", "Dừng đọc").click();
    cy.get("@cancel").should("have.been.calledOnce");
  });
});
