describe('Kiểm thử ngôn ngữ theo tài khoản',()=>{
 it('TC_S5_UI_002: giao diện tiếng Anh còn sau tải lại',()=>{
  cy.env(['TEST_EMAIL','TEST_PASSWORD']).then(v=>cy.request({method:'POST',url:'/api/auth/sign-in/email',headers:{origin:Cypress.config('baseUrl')},body:{email:v.TEST_EMAIL,password:v.TEST_PASSWORD}}));
  cy.visit('/sinh-vien/cai-dat');cy.contains('button','Ngôn ngữ').click();cy.intercept('PATCH','**/api/app/language-preferences').as('save');
  cy.get('.settings-feature-list select').first().should('be.enabled').select('en');cy.wait('@save').its('response.statusCode').should('eq',200);cy.get('h1').should('have.text','Settings');
  cy.reload();cy.get('h1',{timeout:30000}).should('have.text','Settings');cy.contains('button','Language').click();cy.get('.settings-feature-list select').first().should('have.value','en');cy.request('/api/app/language-preferences').its('body.ui_language').should('eq','en');
 });
});
