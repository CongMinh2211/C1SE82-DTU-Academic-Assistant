// Sprint 4 - Backend: Auth Config, OTP (Mock SMTP), Profile, Preferences, History CRUD, FAQ, Feedback, Admin Users & Audit APIs
describe("Sprint 4 - BE: Feature Complete APIs", () => {
  const origin = () => Cypress.config("baseUrl");
  const uuid = () => crypto.randomUUID();

  let historyTestCid = null;
  afterEach(() => {
    if (historyTestCid) {
      const cid = historyTestCid;
      historyTestCid = null;
      cy.qaCleanupConversation(cid);
    }
  });

  it("[S4-BE-AUTH-001] GET /api/public/auth-config trả trạng thái bật Google/OTP và không lộ secret", () => {
    cy.request("/api/public/auth-config").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.all.keys("googleEnabled", "otpEnabled");
      expect(res.body.googleEnabled).to.be.a("boolean");
      expect(res.body.otpEnabled).to.be.a("boolean");
    });
  });

  it("[S4-BE-OTP-001] POST /api/auth/email-otp/send-verification-otp bị khóa 404 theo PB03", () => {
    cy.request({
      method: "POST",
      url: "/api/auth/email-otp/send-verification-otp",
      headers: { Origin: origin() },
      body: { email: "qa@example.test", type: "email-verification" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.eq(404);
    });
  });

  it("[S4-BE-OTP-002] POST /api/auth/email-otp/check-verification-otp từ chối mã OTP không hợp lệ", () => {
    cy.request({
      method: "POST",
      url: "/api/auth/email-otp/check-verification-otp",
      headers: { Origin: origin() },
      body: { email: "qa-nonexistent@example.test", type: "forget-password", otp: "000000" },
      failOnStatusCode: false,
    }).then((res) => {
      expect(res.status).to.be.oneOf([400, 404]);
    });
  });

  it("[S4-BE-OTP-003] Khôi phục mật khẩu bằng Email OTP trọn 3 bước (Mock SMTP): Nhận mã 6 số -> Xác minh -> Đổi mật khẩu -> Chặn dùng lại mã", () => {
    const email = "reg-api@qa.test";
    const newPassword = "QaOtpResetPass2026!";

    // Bước 1: Yêu cầu gửi mã OTP qua Mock SMTP
    cy.request({
      method: "POST",
      url: "/api/auth/email-otp/request-password-reset",
      headers: { Origin: origin() },
      body: { email },
    }).its("status").should("eq", 200);

    // Bước 2: Đọc mã OTP 6 chữ số từ hộp thư Mock SMTP
    cy.task("readLastOtp", email).then((otp) => {
      expect(otp, "Phải nhận được mã OTP 6 chữ số từ Mock SMTP").to.match(/^\d{6}$/);

      // Bước 3: Xác minh mã OTP -> 200
      cy.request({
        method: "POST",
        url: "/api/auth/email-otp/check-verification-otp",
        headers: { Origin: origin() },
        body: { email, type: "forget-password", otp },
      }).its("status").should("eq", 200);

      // Bước 4: Đặt mật khẩu mới bằng mã OTP -> 200
      cy.request({
        method: "POST",
        url: "/api/auth/email-otp/reset-password",
        headers: { Origin: origin() },
        body: { email, otp, password: newPassword },
      }).its("status").should("eq", 200);

      // Bước 5: Mã OTP chỉ dùng 1 lần — thử dùng lại phải bị từ chối
      cy.request({
        method: "POST",
        url: "/api/auth/email-otp/reset-password",
        headers: { Origin: origin() },
        body: { email, otp, password: "AnotherPassword2026!" },
        failOnStatusCode: false,
      }).its("status").should("not.eq", 200);

      // Bước 6: Đăng nhập thành công với mật khẩu mới
      cy.request({
        method: "POST",
        url: "/api/auth/sign-in/email",
        headers: { Origin: origin() },
        body: { email, password: newPassword },
      }).its("status").should("eq", 200);
    });
  });

  it("[S4-BE-PROFILE-001] POST /api/app/me cập nhật hồ sơ sinh viên thành công và khôi phục lại giá trị ban đầu", () => {
    cy.qaLoginStudent();
    cy.request("/api/app/me").then((initial) => {
      expect(initial.status).to.eq(200);
      const u = initial.body.user;
      const original = {
        name: u.name,
        studentCode: u.studentCode || "",
        cohort: u.cohort || "",
        major: u.major || "",
      };
      cy.request({
        method: "POST",
        url: "/api/app/me",
        headers: { Origin: origin() },
        body: { ...original, major: "Kiểm thử QA tạm thời" },
      }).then((upd) => {
        expect(upd.status).to.eq(200);
        expect(upd.body).to.deep.equal({ ok: true });
      });
      cy.request("/api/app/me").then((after) => {
        expect(after.body.user.major).to.eq("Kiểm thử QA tạm thời");
      });
      cy.request({
        method: "POST",
        url: "/api/app/me",
        headers: { Origin: origin() },
        body: original,
      }).its("status").should("eq", 200);
    });
  });

  it("[S4-BE-PROFILE-002] POST /api/app/me từ chối họ tên 1 ký tự (< 2) hoặc khóa vượt quá 5 ký tự", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/me",
      headers: { Origin: origin() },
      body: { name: "A", studentCode: "", cohort: "", major: "" },
      failOnStatusCode: false,
    }).its("status").should("eq", 400);

    cy.request({
      method: "POST",
      url: "/api/app/me",
      headers: { Origin: origin() },
      body: { name: "Sinh viên hợp lệ", studentCode: "", cohort: "K29999", major: "" },
      failOnStatusCode: false,
    }).its("status").should("eq", 400);
  });

  it("[S4-BE-SETTINGS-001] GET/PATCH /api/app/language-preferences & notification-preferences hoạt động đúng và từ chối ngôn ngữ ngoài danh sách", () => {
    cy.qaLoginStudent();
    cy.request("/api/app/language-preferences").then((orig) => {
      expect(orig.status).to.eq(200);
      const restore = {
        ui_language: orig.body.ui_language || "vi",
        answer_language: orig.body.answer_language || "auto",
      };
      cy.request({
        method: "PATCH",
        url: "/api/app/language-preferences",
        headers: { Origin: origin() },
        body: { ui_language: "en", answer_language: "vi" },
      }).then((res) => {
        expect(res.status).to.eq(200);
        expect(res.body).to.deep.equal({ ui_language: "en", answer_language: "vi" });
      });
      cy.request({
        method: "PATCH",
        url: "/api/app/language-preferences",
        headers: { Origin: origin() },
        body: { ui_language: "fr", answer_language: "auto" },
        failOnStatusCode: false,
      }).its("status").should("eq", 400);
      cy.request({
        method: "PATCH",
        url: "/api/app/language-preferences",
        headers: { Origin: origin() },
        body: restore,
      }).its("status").should("eq", 200);
    });
    cy.request("/api/app/notification-preferences").its("status").should("eq", 200);
  });

  it("[S4-BE-HISTORY-001] Vòng đời đầy đủ hội thoại: Tạo -> Đổi tên -> Chia sẻ -> Đọc public -> Tắt chia sẻ -> Thùng rác -> Khôi phục -> Xóa vĩnh viễn", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: {
        question: "Xem lịch học ở đâu?",
        requestId: uuid(),
        useWeb: false,
        documentOnly: false,
      },
    }).then((created) => {
      expect(created.status).to.eq(200);
      const cid = created.body.id;
      historyTestCid = cid;

      // Đổi tên
      cy.request({
        method: "PATCH",
        url: `/api/app/conversations/${cid}`,
        headers: { Origin: origin() },
        body: { title: "Hội thoại QA vòng đời" },
      }).its("status").should("eq", 200);

      // Tạo chia sẻ & đọc public
      cy.request({
        method: "POST",
        url: `/api/app/conversations/${cid}/share`,
        headers: { Origin: origin() },
      }).then((shared) => {
        expect(shared.status).to.eq(200);
        const token = shared.body.token;
        expect(token).to.be.a("string").and.not.be.empty;

        cy.request(`/api/public/shares/${token}`).then((pub) => {
          expect(pub.status).to.eq(200);
          expect(pub.body.title).to.eq("Hội thoại QA vòng đời");
        });

        // Thu hồi chia sẻ: chuẩn REST phải trả 404 khi gọi lại token đã thu hồi
        cy.request({
          method: "DELETE",
          url: `/api/app/conversations/${cid}/share`,
          headers: { Origin: origin() },
        }).its("status").should("eq", 200);

        cy.request({ url: `/api/public/shares/${token}`, failOnStatusCode: false })
          .its("status")
          .should("eq", 404);
      });

      // Xóa mềm -> khôi phục -> xóa vĩnh viễn
      cy.request({
        method: "DELETE",
        url: `/api/app/conversations/${cid}`,
        headers: { Origin: origin() },
      }).its("status").should("eq", 200);

      cy.request({
        method: "PATCH",
        url: `/api/app/conversations/${cid}`,
        headers: { Origin: origin() },
        body: { restore: true },
      }).its("status").should("eq", 200);

      cy.qaCleanupConversation(cid);
      historyTestCid = null;
    });
  });

  it("[S4-BE-HISTORY-002] Sinh viên chuyển toàn bộ hội thoại vào thùng rác qua DELETE /api/app/conversations/all", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: { question: "Xem lịch học ở đâu?", requestId: uuid(), useWeb: false, documentOnly: false },
    }).its("status").should("eq", 200);

    cy.request({
      method: "DELETE",
      url: "/api/app/conversations/all",
      headers: { Origin: origin() },
    }).its("status").should("eq", 200);

    cy.request("/api/app/conversations").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.be.an("array").with.length(0);
    });
  });

  it("[S4-BE-FAQ-001] Chặn xuất bản FAQ không có nguồn active; bản nháp không lộ ra API sinh viên; dọn sạch bản nháp", () => {
    cy.qaLoginAdmin();
    cy.request({
      method: "POST",
      url: "/api/app/admin/faqs",
      headers: { Origin: origin() },
      body: {
        question: "Câu hỏi QA xuất bản không nguồn?",
        answer: "Câu trả lời kiểm thử không có nguồn trích dẫn.",
        topic: "Học vụ chung",
        sourceChunk: null,
        status: "published",
      },
      failOnStatusCode: false,
    }).its("status").should("eq", 400);

    cy.request({
      method: "POST",
      url: "/api/app/admin/faqs",
      headers: { Origin: origin() },
      body: {
        question: "Câu hỏi QA bản nháp tạm thời?",
        answer: "Nội dung bản nháp kiểm thử tự động sẽ được dọn sạch.",
        topic: "Học vụ chung",
        sourceChunk: null,
        status: "draft",
      },
    }).then((draftRes) => {
      expect(draftRes.status).to.eq(200);
      const draftId = draftRes.body.id;

      cy.request("/api/app/faqs").then((pubFaqs) => {
        expect(pubFaqs.status).to.eq(200);
        expect(pubFaqs.body.find((f) => f.id === draftId)).to.be.undefined;
      });

      cy.request({
        method: "DELETE",
        url: `/api/app/admin/faqs/${draftId}`,
        headers: { Origin: origin() },
      }).its("status").should("eq", 200);
    });
  });

  it("[S4-BE-FEEDBACK-001] POST /api/app/feedback từ chối rating ngoài biên (0, 6), nội dung < 5 ký tự và messageId không tồn tại", () => {
    cy.qaLoginStudent();
    cy.request("/api/app/feedback").its("status").should("eq", 200);

    for (const [label, body, expectedStatus] of [
      ["rating=0", { rating: 0, category: "Nội dung câu trả lời", content: "Nội dung hợp lệ" }, 400],
      ["rating=6", { rating: 6, category: "Nội dung câu trả lời", content: "Nội dung hợp lệ" }, 400],
      ["content quá ngắn", { rating: 5, category: "Nội dung câu trả lời", content: "1234" }, 400],
      [
        "messageId không tồn tại",
        {
          messageId: "00000000-0000-4000-8000-000000000000",
          rating: 5,
          category: "Nội dung câu trả lời",
          content: "Nội dung góp ý hợp lệ đủ độ dài",
        },
        404,
      ],
    ]) {
      cy.request({
        method: "POST",
        url: "/api/app/feedback",
        headers: { Origin: origin() },
        body,
        failOnStatusCode: false,
      }).then((res) => {
        expect(res.status, label).to.eq(expectedStatus);
      });
    }
  });

  it("[S4-BE-FEEDBACK-002] Gửi góp ý mới qua API và đọc lại đúng bản ghi vừa tạo", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/feedback",
      headers: { Origin: origin() },
      body: {
        rating: 5,
        category: "Nội dung câu trả lời",
        content: "Góp ý API kiểm thử thành công trên môi trường cô lập.",
      },
    }).then((res) => {
      expect(res.status).to.eq(200);
      const fbId = res.body.id;
      expect(fbId).to.be.a("string");

      cy.request(`/api/app/feedback/${fbId}`).then((detail) => {
        expect(detail.status).to.eq(200);
        expect(detail.body.rating).to.eq(5);
        expect(detail.body.status).to.eq("pending");
      });
    });
  });

  it("[S4-BE-ADMIN-FEEDBACK-001] API quản trị xử lý góp ý chặn nội dung quá ngắn (< 5 ký tự) và duyệt thành công sang trạng thái resolved", () => {
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/feedback",
      headers: { Origin: origin() },
      body: {
        rating: 4,
        category: "Nguồn trích dẫn",
        content: "Góp ý chờ quản trị viên duyệt qua API.",
      },
    }).then((created) => {
      const fbId = created.body.id;
      cy.qaLoginAdmin();

      // Nội dung xử lý 3 ký tự (< 5) phải bị chặn 400
      cy.request({
        method: "POST",
        url: `/api/app/admin/feedback/${fbId}`,
        headers: { Origin: origin() },
        body: { resolution: "abc" },
        failOnStatusCode: false,
      }).its("status").should("eq", 400);

      // Nội dung xử lý hợp lệ -> 200 và chuyển sang resolved
      cy.request({
        method: "POST",
        url: `/api/app/admin/feedback/${fbId}`,
        headers: { Origin: origin() },
        body: { resolution: "Đã kiểm tra nguồn và xử lý phản hồi đầy đủ." },
      }).its("status").should("eq", 200);

      cy.request("/api/app/admin/feedback").then((list) => {
        const found = list.body.find((f) => f.id === fbId);
        expect(found).to.exist;
        expect(found.status).to.eq("resolved");
      });
    });
  });

  it("[S4-BE-ADMIN-001] GET /api/app/admin/analytics hỗ trợ days=7/30/90 và từ chối giá trị ngoài biên days=15", () => {
    cy.qaLoginAdmin();
    for (const days of [7, 30, 90]) {
      cy.request(`/api/app/admin/analytics?days=${days}`).its("status").should("eq", 200);
    }
    cy.request({
      url: "/api/app/admin/analytics?days=15",
      failOnStatusCode: false,
    }).its("status").should("eq", 400);
  });

  it("[S4-BE-ADMIN-002] GET /api/app/admin/users và /api/app/admin/audit trả dữ liệu phân trang và không lộ secret/password", () => {
    cy.qaLoginAdmin();
    cy.request("/api/app/admin/users?page=1").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body.items).to.be.an("array").with.length.greaterThan(0);
      const text = JSON.stringify(res.body);
      expect(text).to.not.include("password");
      expect(text).to.not.include("BETTER_AUTH_SECRET");
    });
    cy.request("/api/app/admin/audit").then((res) => {
      expect(res.status).to.eq(200);
      expect(res.body).to.have.all.keys("events", "traces");
      const text = JSON.stringify(res.body);
      expect(text).to.not.include("BETTER_AUTH_SECRET");
      expect(text).to.not.include("SMTP_PASSWORD");
    });
  });

  it("[S4-BE-ADMIN-USERS-001] Trọn vòng đời quản lý tài khoản qua API: Cập nhật tên -> Chặn xóa khi chưa khóa (409) -> Khóa -> Mở khóa -> Khóa lại -> Xóa vĩnh viễn", () => {
    cy.qaLoginAdmin();
    cy.request("/api/app/admin/users?page=1&q=reg-api@qa.test").then((res) => {
      expect(res.status).to.eq(200);
      const target = res.body.items.find((u) => u.email === "reg-api@qa.test");
      expect(target, "Phải tìm thấy tài khoản phụ reg-api@qa.test").to.exist;

      // 1. Cập nhật tên tài khoản sinh viên -> 200
      cy.request({
        method: "POST",
        url: `/api/app/admin/users/${target.id}/update`,
        headers: { Origin: origin() },
        body: { name: "Sinh viên Đã Cập Nhật", email: target.email, role: "user" },
      }).its("status").should("eq", 200);

      // 2. Xóa khi tài khoản CHƯA bị khóa -> phải bị chặn 409
      cy.request({
        method: "POST",
        url: `/api/app/admin/users/${target.id}/delete`,
        headers: { Origin: origin() },
        failOnStatusCode: false,
      }).its("status").should("eq", 409);

      // 3. Khóa tài khoản -> 200
      cy.request({
        method: "POST",
        url: "/api/auth/admin/ban-user",
        headers: { Origin: origin() },
        body: { userId: target.id, banReason: "Kiểm thử khóa tài khoản" },
      }).its("status").should("eq", 200);

      // 4. Mở khóa -> 200
      cy.request({
        method: "POST",
        url: "/api/auth/admin/unban-user",
        headers: { Origin: origin() },
        body: { userId: target.id },
      }).its("status").should("eq", 200);

      // 5. Khóa lại rồi xóa vĩnh viễn (tài khoản chưa có lịch sử/dữ liệu) -> 200
      cy.request({
        method: "POST",
        url: "/api/auth/admin/ban-user",
        headers: { Origin: origin() },
        body: { userId: target.id, banReason: "Khóa để kiểm thử xóa tài khoản" },
      }).its("status").should("eq", 200);

      cy.request({
        method: "POST",
        url: `/api/app/admin/users/${target.id}/delete`,
        headers: { Origin: origin() },
      }).its("status").should("eq", 200);
    });
  });

  it("[S4-BE-ADMIN-AUDIT-001] Quản trị viên xem chi tiết câu trả lời sinh viên qua API Audit và hệ thống tự ghi nhật ký truy cập", () => {
    // 1. Sinh viên đặt 1 câu hỏi để có bản ghi trace đang hoạt động
    cy.qaLoginStudent();
    cy.request({
      method: "POST",
      url: "/api/app/chat",
      headers: { Origin: origin() },
      body: { question: "Xem lịch học ở đâu?", requestId: uuid(), useWeb: false, documentOnly: false },
    }).then((chatRes) => {
      expect(chatRes.status).to.eq(200);
      const cid = chatRes.body.id;

      // 2. Admin lấy trace của hội thoại vừa tạo và mở xem chi tiết câu trả lời
      cy.qaLoginAdmin();
      cy.request("/api/app/admin/audit").then((auditRes) => {
        const trace = auditRes.body.traces.find((t) => t.conversation_id === cid);
        expect(trace, "Phải có trace cho lượt hỏi vừa tạo").to.exist;

        cy.request({
          method: "POST",
          url: `/api/app/admin/audit/${trace.id}/answer`,
          headers: { Origin: origin() },
        }).then((ans) => {
          expect(ans.status).to.eq(200);
          expect(ans.body.answer).to.include("mydtu.duytan.edu.vn");
          expect(ans.body.citations).to.be.an("array").with.length.greaterThan(0);
        });

        // 3. Kiểm tra bảng audit đã ghi nhận hành động xem câu trả lời
        cy.request("/api/app/admin/audit").then((auditAfter) => {
          const viewed = auditAfter.body.events.find(
            (e) => e.action === "question.answer_viewed" && e.entity_id === trace.id
          );
          expect(viewed, "Phải ghi nhật ký question.answer_viewed").to.exist;
        });
      });
    });
  });
});
