// Lệnh dùng chung cho bộ kiểm thử QA (tương thích Cypress 16: dùng cy.env() thay cho Cypress.env()).
const cfg = require("../../config/accounts.json");

function loadAccounts() {
  return cy
    .env(["QA_STUDENT_EMAIL", "QA_STUDENT_PASSWORD", "QA_ADMIN_EMAIL", "QA_ADMIN_PASSWORD"])
    .then((env) => ({
      student: {
        email:
          env.QA_STUDENT_EMAIL ||
          cfg.retained?.[".credentials.qa.local.json"]?.email ||
          cfg.local.student.email,
        password:
          env.QA_STUDENT_PASSWORD ||
          cfg.retained?.[".credentials.qa.local.json"]?.password ||
          cfg.local.student.password,
      },
      admin: {
        email: env.QA_ADMIN_EMAIL || cfg.local.admin.email,
        password: env.QA_ADMIN_PASSWORD || cfg.local.admin.password,
      },
    }));
}

Cypress.Commands.add("qaAccounts", () => loadAccounts());

Cypress.Commands.add("qaLoginStudent", () => {
  loadAccounts().then(({ student }) => {
    cy.session(
      `qa-student-${student.email}`,
      () => {
        cy.visit("/dang-nhap");
        cy.get('input[name="email"]').clear().type(student.email, { log: false });
        cy.get('input[name="password"]').clear().type(student.password, { log: false });
        cy.get('button[type="submit"]').click();
        cy.location("pathname", { timeout: 30000 }).should("eq", "/sinh-vien");
      },
      {
        cacheAcrossSpecs: true,
        validate() {
          cy.request({ url: "/api/app/me", failOnStatusCode: false }).its("status").should("eq", 200);
        },
      }
    );
  });
});

Cypress.Commands.add("qaLoginAdmin", () => {
  loadAccounts().then(({ admin }) => {
    cy.session(
      `qa-admin-${admin.email}`,
      () => {
        cy.visit("/dang-nhap");
        cy.get('input[name="email"]').clear().type(admin.email, { log: false });
        cy.get('input[name="password"]').clear().type(admin.password, { log: false });
        cy.get('button[type="submit"]').click();
        cy.location("pathname", { timeout: 30000 }).should("eq", "/quan-tri");
      },
      {
        cacheAcrossSpecs: true,
        validate() {
          cy.request({ url: "/api/app/me", failOnStatusCode: false }).then((res) => {
            expect(res.status).to.eq(200);
            expect(res.body.user.role).to.eq("admin");
          });
        },
      }
    );
  });
});

// Chờ trang Next.js tải xong và React gắn sự kiện (hydrate) trước khi bấm nút
Cypress.Commands.add("qaVisitHydrated", (url) => {
  cy.intercept("GET", "**/api/app/language-preferences").as("qaHydratedPrefs");
  cy.visit(url);
  cy.wait("@qaHydratedPrefs", { timeout: 20000 });
});

Cypress.Commands.add("qaCleanupConversation", (conversationId) => {
  if (!conversationId) return;
  cy.request({
    method: "DELETE",
    url: `/api/app/conversations/${conversationId}`,
    headers: { Origin: Cypress.config("baseUrl") },
    failOnStatusCode: false,
  });
  cy.request({
    method: "DELETE",
    url: `/api/app/conversations/${conversationId}/permanent`,
    headers: { Origin: Cypress.config("baseUrl") },
    failOnStatusCode: false,
  });
});
