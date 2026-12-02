describe('Ngôn ngữ giao diện theo tài khoản QA', () => {
  const origin = () => ({ origin: Cypress.config('baseUrl') });
  const cases = [
    ['TC_S5_FLOW_004', 'en', 'Settings', 'Academic chat', 'Language', 'Ask what you need'],
    ['TC_S5_FLOW_005', 'hi', 'सेटिंग्स', 'शैक्षणिक चैट', 'भाषा', 'अपना सवाल पूछें'],
    ['TC_S5_FLOW_006', 'vi', 'Cài đặt', 'Hỏi đáp học vụ', 'Ngôn ngữ', 'Hỏi điều bạn cần'],
  ];
  beforeEach(() => {
    cy.env(['TEST_EMAIL', 'TEST_PASSWORD']).then(v => cy.request({ method: 'POST', url: '/api/auth/sign-in/email', headers: origin(), body: { email: v.TEST_EMAIL, password: v.TEST_PASSWORD } }));
    cy.request({ method: 'PATCH', url: '/api/app/language-preferences', headers: origin(), body: { ui_language: 'vi', answer_language: 'auto' } });
  });
  for (const [id, lang, settings, nav, languageTab, chatTitle] of cases) {
    it(`${id}: đổi ngôn ngữ và kiểm tra trang hỏi đáp`, () => {
      cy.intercept('GET', '**/api/auth/list-accounts').as('accounts');
      cy.visit('/sinh-vien/cai-dat'); cy.wait('@accounts'); cy.contains('button', 'Ngôn ngữ').click();
      cy.intercept('PATCH', '**/api/app/language-preferences').as('save');
      if (lang === 'vi') { cy.get('.settings-feature-list select').first().should('be.enabled').select('en'); cy.wait('@save'); }
      cy.get('.settings-feature-list select').first().should('be.enabled').select(lang); cy.wait('@save').its('response.statusCode').should('eq', 200);
      cy.get('h1').should('have.text', settings); cy.intercept('GET', '**/api/auth/list-accounts').as('reloaded'); cy.reload(); cy.wait('@reloaded'); cy.get('h1').should('have.text', settings);
      cy.contains('button', languageTab).click(); cy.get('.settings-feature-list select').first().should('have.value', lang);
      cy.request('/api/app/language-preferences').its('body.ui_language').should('eq', lang);
      cy.get('a[href="/sinh-vien/hoi-dap"]').filter(':visible').first().should('contain.text', nav).click();
      cy.location('pathname').should('eq', '/sinh-vien/hoi-dap'); cy.get('h1').should('have.text', chatTitle); cy.get('textarea[required]').should('be.visible');
    });
  }
});
