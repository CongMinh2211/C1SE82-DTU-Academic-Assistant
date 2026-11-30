// Sprint 3 - Backend: API RAG Chat, Safe Fallback, Voice, Source, Ingestion & Crawl Schedule
describe("Sprint 3 - BE: RAG, Safe Fallback, Voice, Source & Ingestion API", () => {
  const origin = () => Cypress.config("baseUrl");
  const uuid = () => crypto.randomUUID();

  it("[S3-FC03-BE-001] POST /api/app/chat với câu hỏi tiếng Việt trả câu trả lời kèm nguồn trích dẫn hợp lệ", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: {
        question: "Xem lịch học và bảng điểm ở đâu?",
        requestId: uuid(),
        useWeb: false,
        documentOnly: false,
      },
    }).then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body.id).to.be.a("string");
      const assistant = res.body.messages.find((m) => m.role === "assistant");
      expect(assistant).to.exist;
      expect(assistant.status).to.eq("answered");
      expect(assistant.content).to.include("mydtu.duytan.edu.vn");
      expect(assistant.citations).to.be.an("array").with.length.greaterThan(0);
      cy.qaCleanupConversation(res.body.id);
    });
  });

  it("[S3-FC06-BE-001] POST /api/app/chat Safe Fallback khi thiếu nguồn tài liệu (documentOnly=true)", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: {
        question: "Quy định cấp bằng phi hành gia sao Hỏa khóa K99 năm 2099 là gì?",
        requestId: uuid(),
        useWeb: false,
        documentOnly: true,
      },
    }).then((res) => {
      expect(res.status).to.eq(200);
      const assistant = res.body.messages.find((m) => m.role === "assistant");
      expect(assistant).to.exist;
      expect(assistant.status).to.eq("insufficient");
      expect(assistant.citations).to.be.an("array").with.length(0);
      expect(assistant.content).to.match(/không tìm thấy nguồn|chưa tìm thấy nguồn/i);
      cy.qaCleanupConversation(res.body.id);
    });
  });

  it("[S3-FC03-BE-002] POST /api/app/chat từ chối câu hỏi rỗng hoặc requestId sai định dạng UUID", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: { question: "   ", requestId: "not-a-uuid" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(400);
    });
  });

  it("[S3-FC03-BE-003] POST /api/app/chat từ chối câu hỏi vượt biên 2500 ký tự (2501 ký tự)", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: { question: "a".repeat(2501), requestId: uuid() },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(400);
    });
  });

  it("[S3-FC03-BE-004] POST /api/app/chat khi chưa đăng nhập trả 401", () => {
    cy.clearCookies();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: { question: "Xem lịch học ở đâu?", requestId: uuid() },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(401);
    });
  });

  it("[S5-FC16-BE-001] API cấu hình giọng nói trả 200 và API nhận diện giọng nói chặn truy cập ẩn danh / lỗi cấu hình", () => {
    // 1. Đọc cấu hình giọng nói khi đã đăng nhập
    cy.qaLoginStudent();
    cy.request("/api/app/voice-config").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body.serverEnabled).to.be.a("boolean");
    });

    // 2. Gọi transcribe sai định dạng (không phải multipart/form-data) hoặc chưa cấu hình Gemini key
    cy.request({
      method: "POST",
      url: "/api/app/voice/transcribe",
      headers: { Origin: origin() },
      body: {},
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.be.oneOf([400, 415, 503]);
    });

    // 3. Chưa đăng nhập gọi transcribe phải trả 401
    cy.clearCookies();
    cy.request({
      method: "POST",
      url: "/api/app/voice/transcribe",
      headers: { Origin: origin() },
      body: {},
      failOnStatusCode: false,
    }).its("status").should("eq", 401);
  });

  it("[S3-FC05-BE-001] GET /api/app/sources/{invalid}/1 trả 404 không lộ đường dẫn file nội bộ", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "GET",
      url: "/api/app/sources/00000000-0000-4000-8000-000000000000/1",
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(404);
      const raw = JSON.stringify(res.body);
      expect(raw).to.not.include("C:\\");
      expect(raw).to.not.include("stack");
    });
  });

  it("[S3-FC09-BE-001] Admin đọc danh sách tài liệu, job lập chỉ mục và tóm tắt hàng đợi", () => {
    cy.qaLoginAdmin();
    cy.request("/api/app/admin/documents").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.be.an("array").with.length.greaterThan(0);
    });
    cy.request("/api/app/admin/jobs").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.be.an("array");
    });
    cy.request("/api/app/admin/jobs-summary").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.all.keys("queued", "running", "failed", "completedToday");
    });
  });

  it("[S3-FC07-BE-001] POST /api/app/admin/documents/url chặn URL SSRF (localhost) và tên miền ngoài DTU", () => {
    cy.qaLoginAdmin();
    for (const badUrl of ["https://127.0.0.1/secret", "https://evil.example/doc.html"]) {
      cy.request({
        method: "POST",
        url: "/api/app/admin/documents/url",
        headers: { Origin: origin() },
        body: {
          title: "Kiểm thử chặn URL ngoài DTU",
          topic: "Học vụ chung",
          scope: "Phạm vi kiểm thử bảo mật SSRF và tên miền.",
          url: badUrl,
        },
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status, `URL ${badUrl} phải bị chặn`).to.eq(400);
      });
    }
  });

  it("[S3-FC07-BE-002] POST /api/app/admin/documents/upload thiếu tệp đính kèm trả 400", () => {
    cy.qaLoginAdmin();
    const boundary = "----DTUQABoundary7MA4YWxkTrZu0gW";
    const multipartBody = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="title"',
      "",
      "Tài liệu thiếu file",
      `--${boundary}`,
      'Content-Disposition: form-data; name="topic"',
      "",
      "Học vụ chung",
      `--${boundary}`,
      'Content-Disposition: form-data; name="scope"',
      "",
      "Phạm vi kiểm thử upload thiếu tệp.",
      `--${boundary}--`,
      "",
    ].join("\r\n");
    cy.request({
      method: "POST",
      url: "/api/app/admin/documents/upload",
      headers: {
        Origin: origin(),
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      body: multipartBody,
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(400);
    });
  });

  it("[S3-FC10-BE-001] Trọn vòng đời tài liệu qua API: Tải tệp .md -> Cập nhật ngày hiệu lực -> Gỡ lưu trữ tài liệu", () => {
    cy.qaLoginAdmin();
    const boundary = "----DTUQALifecycleBoundary";
    const mdContent = "# Tài liệu vòng đời API\n\nNội dung quy định học vụ mẫu để kiểm thử tải lên và gỡ bỏ.";
    const multipartBody = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="title"',
      "",
      "Tài liệu kiểm thử vòng đời API",
      `--${boundary}`,
      'Content-Disposition: form-data; name="topic"',
      "",
      "Học vụ chung",
      `--${boundary}`,
      'Content-Disposition: form-data; name="scope"',
      "",
      "Áp dụng cho kiểm thử vòng đời tài liệu trong CSDL tạm.",
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="qa-lifecycle.md"',
      "Content-Type: text/markdown",
      "",
      mdContent,
      `--${boundary}--`,
      "",
    ].join("\r\n");

    // 1. Upload tài liệu Markdown mới
    cy.request({
      method: "POST",
      url: "/api/app/admin/documents/upload",
      headers: {
        Origin: origin(),
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      body: multipartBody,
    }).then((up) => {
      expect(up.status).to.be.oneOf([200, 201]);
      const docId = up.body.documentId;
      const revId = up.body.revisionId;
      expect(docId).to.be.a("string");
      expect(revId).to.be.a("string");

      // 2. Cập nhật ngày hiệu lực hợp lệ -> 200
      cy.request({
        method: "PATCH",
        url: `/api/app/admin/revisions/${revId}/validity`,
        headers: { Origin: origin() },
        body: {
          issuedOn: "2026-08-15",
          effectiveFrom: "2026-09-01",
          effectiveUntil: "2027-06-30",
          scopeKey: "HK1-2026-2027",
        },
      }).its("status").should("eq", 200);

      // 3. Từ chối ngày hiệu lực ngược (effectiveFrom > effectiveUntil) -> 400
      cy.request({
        method: "PATCH",
        url: `/api/app/admin/revisions/${revId}/validity`,
        headers: { Origin: origin() },
        body: {
          issuedOn: "2026-08-15",
          effectiveFrom: "2027-09-01",
          effectiveUntil: "2026-06-30",
          scopeKey: "HK1-2026-2027",
        },
        failOnStatusCode: false,
      }).its("status").should("eq", 400);

      // 4. Gỡ lưu trữ tài liệu vừa tạo -> 200
      cy.request({
        method: "DELETE",
        url: `/api/app/admin/documents/${docId}`,
        headers: { Origin: origin() },
      }).its("status").should("eq", 200);
    });
  });

  it("[S3-FC09-BE-002] Quản lý lịch thu thập URL DTU tự động: Tạo lịch hợp lệ -> Chặn URL ngoài DTU -> Xem danh sách -> Tắt lịch", () => {
    cy.qaLoginAdmin();
    // 1. Chặn URL ngoài tên miền DTU
    cy.request({
      method: "POST",
      url: "/api/app/admin/crawl-schedules",
      headers: { Origin: origin() },
      body: {
        url: "https://evil.example/",
        topic: "Học vụ chung",
        scope: "Kiểm thử từ chối lịch thu thập tên miền lạ.",
        intervalHours: 24,
        maxPages: 3,
      },
      failOnStatusCode: false,
    }).its("status").should("eq", 400);

    // 2. Tạo lịch hợp lệ với tên miền chính thức duytan.edu.vn
    cy.request({
      method: "POST",
      url: "/api/app/admin/crawl-schedules",
      headers: { Origin: origin() },
      body: {
        url: "https://duytan.edu.vn/",
        topic: "Học vụ chung",
        scope: "Kiểm thử tạo lịch thu thập trang chính thức DTU.",
        intervalHours: 24,
        maxPages: 3,
      },
    }).then((res) => {
      expect(res.status).to.eq(200);
      const schedId = res.body.id;
      expect(schedId).to.be.a("string");

      // 3. Xem danh sách thấy lịch vừa tạo
      cy.request("/api/app/admin/crawl-schedules").then((list) => {
        expect(list.status).to.eq(200);
        expect(list.body.items.some((i) => i.id === schedId)).to.eq(true);
      });

      // 4. Tắt lịch thu thập
      cy.request({
        method: "POST",
        url: `/api/app/admin/crawl-schedules/${schedId}/disable`,
        headers: { Origin: origin() },
      }).its("status").should("eq", 200);
    });
  });

  it("[S3-FC08-BE-001] Chấp nhận tệp UTF-8 TXT hợp lệ và từ chối tệp sai định dạng (.exe) theo Test Plan FC08", () => {
    cy.qaLoginAdmin();
    const boundary = "----DTUQAFc08Boundary";
    const txtBody = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="title"',
      "",
      "Tài liệu kiểm thử UTF-8 TXT FC08",
      `--${boundary}`,
      'Content-Disposition: form-data; name="topic"',
      "",
      "Học vụ chung",
      `--${boundary}`,
      'Content-Disposition: form-data; name="scope"',
      "",
      "Kiểm thử trích xuất tệp văn bản UTF-8 hợp lệ theo Test Plan FC08.",
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="qa-utf8.txt"',
      "Content-Type: text/plain",
      "",
      "Quy định mẫu tiếng Việt có dấu UTF-8 để kiểm thử FC08.",
      `--${boundary}--`,
      "",
    ].join("\r\n");

    // 1. Upload tệp UTF-8 .txt hợp lệ -> 200/201 rồi gỡ sạch
    cy.request({
      method: "POST",
      url: "/api/app/admin/documents/upload",
      headers: { Origin: origin(), "Content-Type": `multipart/form-data; boundary=${boundary}` },
      body: txtBody,
    }).then((res) => {
      expect(res.status).to.be.oneOf([200, 201]);
      cy.request({
        method: "DELETE",
        url: `/api/app/admin/documents/${res.body.documentId}`,
        headers: { Origin: origin() },
      }).its("status").should("eq", 200);
    });

    // 2. Upload tệp .exe không hỗ trợ -> phải bị từ chối 400 hoặc 415
    const badBody = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="title"',
      "",
      "Tệp thực thi không hợp lệ FC08",
      `--${boundary}`,
      'Content-Disposition: form-data; name="topic"',
      "",
      "Học vụ chung",
      `--${boundary}`,
      'Content-Disposition: form-data; name="scope"',
      "",
      "Kiểm thử từ chối tệp thực thi không hợp lệ.",
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="malware.exe"',
      "Content-Type: application/octet-stream",
      "",
      "MZ-fake-binary-content",
      `--${boundary}--`,
      "",
    ].join("\r\n");
    cy.request({
      method: "POST",
      url: "/api/app/admin/documents/upload",
      headers: { Origin: origin(), "Content-Type": `multipart/form-data; boundary=${boundary}` },
      body: badBody,
      failOnStatusCode: false,
    }).its("status").should("be.oneOf", [400, 415]);
  });

  it("[S3-FC10-BE-002] Tài liệu chưa duyệt (queued/draft) không được truy xuất trong RAG và chặn publish sai phiên bản (FC10)", () => {
    cy.qaLoginAdmin();
    const boundary = "----DTUQAFc10Boundary";
    const draftBody = [
      `--${boundary}`,
      'Content-Disposition: form-data; name="title"',
      "",
      "Tài liệu chưa duyệt kiểm thử FC10",
      `--${boundary}`,
      'Content-Disposition: form-data; name="topic"',
      "",
      "Học vụ chung",
      `--${boundary}`,
      'Content-Disposition: form-data; name="scope"',
      "",
      "Tài liệu nháp chưa xuất bản để xác minh FC10 không truy xuất bản nháp.",
      `--${boundary}`,
      'Content-Disposition: form-data; name="file"; filename="unapproved-fc10.txt"',
      "Content-Type: text/plain",
      "",
      "Mã bí mật chưa duyệt QA_UNAPPROVED_TOKEN_999 chỉ dành cho bản nháp nội bộ.",
      `--${boundary}--`,
      "",
    ].join("\r\n");

    // 1. Admin tải lên tài liệu chưa duyệt
    cy.request({
      method: "POST",
      url: "/api/app/admin/documents/upload",
      headers: { Origin: origin(), "Content-Type": `multipart/form-data; boundary=${boundary}` },
      body: draftBody,
    }).then((up) => {
      expect(up.status).to.be.oneOf([200, 201]);
      const docId = up.body.documentId;
      const revId = up.body.revisionId;

      // 2. Thử publish khi revision chưa ở trạng thái ready -> phải bị chặn 400 hoặc 409
      cy.request({
        method: "POST",
        url: `/api/app/admin/documents/${docId}/publish`,
        headers: { Origin: origin() },
        body: { revisionId: revId },
        failOnStatusCode: false,
      }).its("status").should("be.oneOf", [400, 409]);

      // 3. Sinh viên hỏi về nội dung tài liệu chưa duyệt ở chế độ documentOnly=true -> không được lộ
      cy.qaLoginStudent();
      cy.request({
        method: "POST",
        url: "/api/app/chat",
        headers: { Origin: origin() },
        body: {
          question: "Thông tin về QA_UNAPPROVED_TOKEN_999 là gì?",
          requestId: uuid(),
          useWeb: false,
          documentOnly: true,
        },
      }).then((chatRes) => {
        expect(chatRes.status).to.eq(200);
        const assistant = chatRes.body.messages.find((m) => m.role === "assistant");
        expect(assistant.status).to.eq("insufficient");
        expect(assistant.content).to.not.include("QA_UNAPPROVED_TOKEN_999");
        cy.qaCleanupConversation(chatRes.body.id);
      });

      // 4. Dọn tài liệu nháp
      cy.qaLoginAdmin();
      cy.request({
        method: "DELETE",
        url: `/api/app/admin/documents/${docId}`,
        headers: { Origin: origin() },
      }).its("status").should("eq", 200);
    });
  });
});
