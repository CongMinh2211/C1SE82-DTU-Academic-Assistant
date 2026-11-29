// Sprint 3 - Frontend: Hỏi đáp RAG, Chế độ giọng nói, Nguồn, Nhập tài liệu & Responsive
describe("Sprint 3 - FE: RAG Chat, Voice, Source, Ingestion & Responsive", () => {
  it("[S3-FE-CHAT-001] Gửi câu hỏi học vụ tiếng Việt trên giao diện và nhận câu trả lời kèm nguồn DTU", () => {
    cy.qaLoginStudent();
    let createdConversationId = null;
    cy.intercept("POST", "**/api/app/chat").as("chatReq");
    cy.qaVisitHydrated("/sinh-vien/hoi-dap");
    cy.get("textarea[required]").type("Xem lịch học và bảng điểm ở đâu?");
    cy.get('button[type="submit"]').should("not.be.disabled").click();
    cy.wait("@chatReq", { timeout: 30000 }).then(({ response }) => {
      expect(response.statusCode).to.eq(200);
      createdConversationId = response.body?.id || null;
      expect(createdConversationId).to.be.a("string");
    });
    cy.contains("mydtu.duytan.edu.vn", { timeout: 15000 }).should("be.visible");
    cy.contains("Cổng MyDTU").should("be.visible");
    cy.then(() => {
      if (createdConversationId) cy.qaCleanupConversation(createdConversationId);
    });
  });

  it("[S3-FE-CHAT-002] Chặn gửi câu hỏi trống trên giao diện hỏi đáp", () => {
    cy.qaLoginStudent();
    cy.visit("/sinh-vien/hoi-dap");
    cy.get("textarea[required]").should("exist").and("have.value", "").then(($el) => {
      expect($el[0].validity.valueMissing).to.equal(true);
    });
  });

  it("[S3-FE-VOICE-001] Bật Chế độ giọng nói, đọc câu trả lời, giữ phát khi đổi trang và dừng khi bấm Dừng đọc", () => {
    cy.qaLoginStudent();
    // Gửi câu hỏi ở chế độ documentOnly=true để khớp FAQ đã duyệt từ tài liệu DOC-QA-001 (Voice Mode chỉ đọc câu trả lời từ tài liệu đã duyệt)
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: Cypress.config("baseUrl") },
      body: {
        question: "Sinh viên xem lịch học và bảng điểm ở đâu?",
        requestId: crypto.randomUUID(),
        useWeb: false,
        documentOnly: true,
      },
    }).then((res) => {
      expect(res.status).to.eq(200);
      const cid = res.body.id;

      cy.intercept("GET", `**/api/app/conversations/${cid}`).as("voiceConv");
      cy.intercept("GET", "**/api/app/language-preferences").as("voicePrefs");
      // Giả lập Web Speech API (loa trình duyệt) để theo dõi lệnh speak/cancel
      cy.visit(`/sinh-vien/hoi-dap?c=${cid}`, {
        onBeforeLoad(win) {
          cy.stub(win.speechSynthesis, "getVoices").returns([{ lang: "vi-VN" }]);
          cy.stub(win.speechSynthesis, "speak").as("speak");
          cy.stub(win.speechSynthesis, "cancel").as("cancel");
          win.SpeechSynthesisUtterance = function (text) {
            this.text = text;
          };
        },
      });
      cy.wait("@voiceConv");
      cy.wait("@voicePrefs");
      cy.contains("button", "Chế độ giọng nói").click();
      cy.contains("button", "Nghe câu trả lời gần nhất").should("not.be.disabled").click();
      cy.get("@speak").should("have.been.calledOnce");

      // Chuyển sang trang FAQ: giọng đọc vẫn tiếp tục, chưa gọi cancel
      cy.get('a[href="/sinh-vien/faq"]').first().click();
      cy.location("pathname", { timeout: 20000 }).should("eq", "/sinh-vien/faq");
      cy.get("@cancel").should("not.have.been.called");

      // Nhấn Dừng đọc trên thanh điều khiển nổi -> phải gọi cancel đúng 1 lần
      cy.get(".voice-floating-control").contains("button", "Dừng đọc").click();
      cy.get("@cancel").should("have.been.calledOnce");

      cy.qaCleanupConversation(cid);
    });
  });

  it("[S3-FE-SOURCE-001] Mở /sinh-vien/nguon thiếu tham số hiển thị thông báo hướng dẫn an toàn", () => {
    cy.qaLoginStudent();
    cy.visit("/sinh-vien/nguon");
    cy.contains("h1", "Chi tiết nguồn trích dẫn").should("be.visible");
    cy.contains("Mở nguồn từ câu trả lời hoặc FAQ đã xuất bản.").should("be.visible");
  });

  it("[S3-FE-SOURCE-002] Mở chi tiết nguồn tài liệu từ một FAQ đã xuất bản", () => {
    cy.qaLoginStudent();
    cy.qaVisitHydrated("/sinh-vien/faq");
    cy.get(".faq-item .faq-question").first().click();
    cy.contains("a", "Kiểm tra nguồn").first().click();
    cy.location("pathname").should("eq", "/sinh-vien/nguon");
    cy.location("search").should("include", "faq=");
    cy.get(".source-reading-card").should("be.visible");
    cy.get(".source-reading-card h2").invoke("text").should("not.be.empty");
  });

  it("[S3-FE-INGEST-001] Quản trị viên mở màn hình Tài liệu, Thêm nguồn (File & URL DTU) và Theo dõi lập chỉ mục", () => {
    cy.qaLoginAdmin();
    cy.visit("/quan-tri/tai-lieu");
    cy.contains("h1", "Tài liệu & nguồn học vụ").should("be.visible");

    cy.qaVisitHydrated("/quan-tri/tai-lieu/them");
    cy.contains("h1", "Thêm nguồn tài liệu").should("be.visible");
    cy.get('input[type="file"]').should("have.attr", "accept").and("include", ".md").and("include", ".pdf");
    cy.contains("button", "Thu thập từ URL DTU").click();
    cy.get('input[type="url"]').first().should("be.visible");

    cy.visit("/quan-tri/xu-ly-tai-lieu");
    cy.contains("h1", "Theo dõi xử lý tài liệu").should("be.visible");
  });

  it("[S3-FE-INGEST-002] Từ chối URL không thuộc tên miền chính thức DTU trên form thêm nguồn", () => {
    cy.qaLoginAdmin();
    cy.intercept("POST", "**/api/app/admin/documents/url").as("addUrl");
    cy.qaVisitHydrated("/quan-tri/tai-lieu/them");
    cy.contains("button", "Thu thập từ URL DTU").click();
    cy.get('input[name="title"]').first().type("Tài liệu kiểm thử URL ngoài DTU");
    cy.get('textarea[name="scope"]').first().type("Phạm vi kiểm thử URL không hợp lệ ngoài DTU.");
    cy.get('input[type="url"]').first().type("https://evil.example/fake.html");
    cy.get('button[type="submit"]').first().click();
    cy.wait("@addUrl").its("response.statusCode").should("eq", 400);
    cy.get('[role="alert"]').should("be.visible");
  });

  it("[S3-FE-INGEST-003] Quản trị viên tải tệp Markdown (.md) mới lên hàng đợi lập chỉ mục thành công", () => {
    cy.qaLoginAdmin();
    cy.intercept("POST", "**/api/app/admin/documents/upload").as("uploadMd");
    cy.qaVisitHydrated("/quan-tri/tai-lieu/them");
    cy.get('input[name="title"]').first().type("Hướng dẫn học vụ QA Markdown");
    cy.get('textarea[name="scope"]').first().type("Áp dụng cho kiểm thử tải tệp tự động trong môi trường cô lập.");
    cy.get('input[name="file"]').selectFile({
      contents: Cypress.Buffer.from("# Hướng dẫn học vụ QA\n\nNội dung kiểm thử tải lên tệp Markdown hợp lệ."),
      fileName: "qa-upload-fe.md",
      mimeType: "text/markdown",
    });
    cy.contains('button[type="submit"]', "Lưu và lập chỉ mục").click();
    cy.wait("@uploadMd").its("response.statusCode").should("be.oneOf", [200, 201]);
    cy.location("pathname", { timeout: 20000 }).should("include", "/quan-tri/");
  });

  it("[S3-FE-UX-001] Kiểm tra giao diện sinh viên Responsive ở các mốc 320px, 768px và 1366px không tràn ngang", () => {
    cy.qaLoginStudent();
    for (const [w, h] of [
      [320, 568],
      [768, 1024],
      [1366, 768],
    ]) {
      cy.viewport(w, h);
      cy.visit("/sinh-vien/hoi-dap");
      cy.get("textarea[required]").should("be.visible");
      cy.window().then((win) => {
        const docEl = win.document.documentElement;
        expect(docEl.scrollWidth, `Tràn ngang tại ${w}x${h}`).to.be.at.most(docEl.clientWidth + 1);
      });
      if (w === 320) {
        cy.get('button[aria-label="Mở điều hướng"]').should("be.visible");
      }
    }
  });

  it("[S3-FE-UX-002] Kiểm tra hỗ trợ Accessibility: skip-link và vùng nội dung chính #main-content", () => {
    cy.qaLoginStudent();
    cy.viewport(1366, 768);
    cy.visit("/sinh-vien/hoi-dap");
    cy.get("a.skip-link")
      .should("have.attr", "href", "#main-content")
      .focus()
      .should("have.focus");
    cy.get("main#main-content").should("exist").and("have.attr", "tabindex", "-1");
  });
});
