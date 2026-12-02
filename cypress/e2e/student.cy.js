// Các luồng sinh viên dùng tài khoản thử nghiệm và dữ liệu cục bộ.
describe("Các trang sinh viên với tài khoản kiểm thử", () => {
  let email;
  let password;

  // Lấy thông tin do script cấp; không đặt tài khoản thật trong source.
  before(function () {
    cy.env(["TEST_EMAIL", "TEST_PASSWORD"]).then((values) => {
      email = values.TEST_EMAIL;
      password = values.TEST_PASSWORD;
      if (!email || !password) throw new Error("Thiếu tài khoản test. Chạy npm.cmd run test:e2e:local:open để tự tạo môi trường kiểm thử.");
    });
  });

  beforeEach(() => {
    // Lưu phiên đăng nhập để dùng lại giữa các ca.
    cy.session("test-student", () => {
      cy.visit("/dang-nhap");
      cy.get('input[name="email"]').type(email, { log: false });
      cy.get('input[name="password"]').type(password, { log: false });
      cy.get('button[type="submit"]').click();
      cy.location("pathname", { timeout: 120000 }).should("eq", "/sinh-vien");
    });
  });

  it("mở trang hỏi đáp và không gửi câu hỏi trống", () => {
    cy.visit("/sinh-vien/hoi-dap");
    cy.contains("Hỏi điều bạn cần").should("be.visible");
    cy.get("textarea[required]").should("exist").and("have.value", "");
  });

  it("không cho sinh viên truy cập chức năng quản trị", () => {
    cy.visit("/quan-tri/tai-lieu");
    cy.location("pathname").should("not.include", "/quan-tri");
  });

  it("ca lỗi: API hỏi đáp 503 hiển thị lỗi và giữ lại câu hỏi", () => {
    // Giả lập BE tạm thời không sẵn sàng; ca đạt khi UI xử lý lỗi đúng.
    cy.intercept("POST", "**/api/app/chat", {
      statusCode: 503, body: { error: "Dịch vụ tạm thời không khả dụng." },
    }).as("chatUnavailable");
    cy.visit("/sinh-vien/hoi-dap");
    cy.get("textarea[required]").type("Điều kiện tốt nghiệp là gì?");
    cy.get('button[type="submit"]').click();
    cy.wait("@chatUnavailable").its("response.statusCode").should("eq", 503);
    cy.get('[role="alert"]').should("contain.text", "Dịch vụ tạm thời không khả dụng.");
    cy.get("textarea[required]").should("have.value", "Điều kiện tốt nghiệp là gì?");
    cy.get('.answer-bubble').should('not.exist');
  });

  it("ca lỗi: không gửi góp ý trống", () => {
    cy.visit("/sinh-vien/gop-y");
    cy.get('textarea[name="content"]').should("have.value", "").then(($input) => {
      expect($input[0].validity.valueMissing).to.equal(true);
    });
  });

  it("hiển thị câu trả lời và trích dẫn từ API giả lập", () => {
    // Hội thoại và citation là dữ liệu giả để kiểm tra UI; không gọi AI/RAG thật.
    const conversationId = "11111111-1111-4111-8111-111111111111";
    const now = new Date().toISOString();
    const conversation = { id: conversationId, title: "Câu hỏi kiểm thử", created_at: now, updated_at: now, messages: [
      { id: "question", role: "user", content: "Học phí thế nào?", status: "answered", citations: [], created_at: now },
      { id: "22222222-2222-4222-8222-222222222222", role: "assistant", content: "Đây là nội dung kiểm thử. [1]", status: "answered", created_at: now,
        citations: [{ id: "1", chunkId: "chunk", documentId: "doc", revisionId: "rev", title: "Nguồn kiểm thử DTU", version: 1, page: 1, pageEnd: 1, section: "", quote: "Nội dung kiểm thử", scope: "Kiểm thử", url: "https://duytan.edu.vn/" }] },
    ] };
    // Hai request trả cùng hội thoại giả để màn hình và trang chi tiết nhất quán.
    cy.intercept("POST", "**/api/app/chat", { statusCode: 200, body: conversation }).as("chat");
    cy.intercept("GET", `**/api/app/conversations/${conversationId}`, { statusCode: 200, body: conversation });
    cy.intercept("GET", "**/api/app/language-preferences").as("preferences");
    cy.visit("/sinh-vien/hoi-dap");
    cy.wait("@preferences");
    cy.get("textarea[required]").type("Học phí thế nào?");
    cy.get('button[type="submit"]').click();
    cy.wait("@chat");
    cy.contains("Đây là nội dung kiểm thử.").should("be.visible");
    cy.contains("Nguồn kiểm thử DTU").should("be.visible");
  });

  it("mở cài đặt và thay đổi kích thước chữ trên thiết bị", () => {
    cy.intercept("GET", "**/api/app/language-preferences").as("preferences");
    cy.visit("/sinh-vien/cai-dat");
    cy.wait("@preferences");
    cy.contains("button", "Giao diện").click();
    cy.get('select[aria-label="Kích thước chữ"]').select("large").should("have.value", "large");
    // Kiểm tra tùy chọn cỡ chữ vẫn được áp dụng sau khi tải lại.
    cy.reload();
    cy.wait("@preferences");
    cy.get("html").should("have.attr", "data-text-size", "large");
    cy.contains("button", "Giao diện").click();
    cy.get('select[aria-label="Kích thước chữ"]').should("have.value", "large").select("normal");
  });

  it("mở trang góp ý và chọn số sao", () => {
    cy.intercept("GET", "**/api/app/feedback*").as("feedback");
    cy.visit("/sinh-vien/gop-y");
    cy.wait("@feedback");
    cy.get('button[aria-label="5 sao"]').click().should("have.attr", "aria-pressed", "true");
    cy.get('textarea[name="content"]').should("have.attr", "required");
  });

  it("mở lịch sử hỏi đáp", () => {
    cy.visit("/sinh-vien/lich-su");
    cy.location("pathname").should("eq", "/sinh-vien/lich-su");
    cy.contains(/Lịch sử/i).should("be.visible");
  });

  it("mở FAQ và hồ sơ cá nhân", () => {
    cy.visit("/sinh-vien/faq");
    cy.contains("h1", "FAQ & thủ tục sinh viên").should("be.visible");
    cy.visit("/sinh-vien/tai-khoan");
    cy.contains("h1", "Thông tin tài khoản").should("be.visible");
  });

  it("gửi góp ý vào cơ sở dữ liệu kiểm thử", function () {
    // Góp ý tạo bản ghi mới; chỉ chạy khi được phép ghi vào CSDL thử nghiệm.
    cy.env(["ALLOW_MUTATION"]).then(({ ALLOW_MUTATION }) => { if (ALLOW_MUTATION !== true && ALLOW_MUTATION !== "true") this.skip(); });
    cy.intercept("GET", "**/api/app/feedback*").as("feedback");
    cy.intercept("POST", "**/api/app/feedback").as("submitFeedback");
    cy.visit("/sinh-vien/gop-y");
    cy.wait("@feedback");
    cy.get('button[aria-label="5 sao"]').click();
    cy.get('textarea[name="content"]').type("Góp ý giả lập trong môi trường kiểm thử.");
    cy.get('button[type="submit"]').click();
    cy.wait("@submitFeedback").its("response.statusCode").should("be.oneOf", [200, 201]);
    cy.location("pathname").should("eq", "/sinh-vien/gop-y/da-gui");
  });
});
