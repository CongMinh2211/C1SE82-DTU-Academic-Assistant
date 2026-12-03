describe('Kiểm tra lại gửi góp ý và đăng xuất trong Sprint 7', () => {
  it('lưu đúng nội dung và điểm, rồi chặn lịch sử sau đăng xuất', () => {
    cy.env(['TEST_EMAIL', 'TEST_PASSWORD']).then(({ TEST_EMAIL, TEST_PASSWORD }) => {
      cy.request({ method: 'POST', url: '/api/auth/sign-in/email', headers: { origin: Cypress.config('baseUrl') }, body: { email: TEST_EMAIL, password: TEST_PASSWORD } });
    });
    cy.intercept('GET', '**/api/app/feedback*').as('loadFeedback');
    cy.intercept('POST', '**/api/app/feedback').as('saveFeedback');
    cy.visit('/sinh-vien/gop-y');
    cy.wait('@loadFeedback', { requestTimeout: 30000 });
    cy.get('button[aria-label="5 sao"]').click().should('have.attr', 'aria-pressed', 'true');
    const content = 'QA release feedback: trả lời rõ ràng.';
    cy.get('textarea[name=content]').type(content).should('have.value', content);
    cy.contains('button', 'Gửi góp ý').should('be.enabled').click();
    cy.wait('@saveFeedback', { requestTimeout: 30000 }).then(({ response }) => {
      expect(response.statusCode).to.eq(200);
      cy.request(`/api/app/feedback/${response.body.id}`).its('body').should('include', { rating: 5, content });
    });
    cy.location('pathname').should('include', '/gop-y/da-gui');
    cy.get('button[aria-label="Mở menu sinh viên"]').click();
    cy.get('#account-menu').contains('button', 'Đăng xuất').click();
    cy.location('pathname').should('eq', '/dang-nhap');
    cy.visit('/sinh-vien/lich-su');
    cy.location('pathname').should('eq', '/dang-nhap');
  });
});
