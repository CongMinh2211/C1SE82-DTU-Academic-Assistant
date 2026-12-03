describe('Kiểm thử responsive trên dữ liệu QA', () => {
  const headers = () => ({ origin: Cypress.config('baseUrl') });
  const login = role => cy.env(role === 'admin' ? ['ADMIN_EMAIL','ADMIN_PASSWORD'] : ['TEST_EMAIL','TEST_PASSWORD']).then(v => cy.session(`responsive-${role}`, () => cy.request({method:'POST',url:'/api/auth/sign-in/email',headers:headers(),body:{email:role === 'admin' ? v.ADMIN_EMAIL : v.TEST_EMAIL,password:role === 'admin' ? v.ADMIN_PASSWORD : v.TEST_PASSWORD}})));
  it('TC_S5_M013: trang chủ tại năm kích thước và thao tác bàn phím', () => {
    login('student');
    const results = [];
    cy.intercept('POST','**/api/app/chat').as('chat');
    for (const width of [1366,768,430,375,320]) {
      cy.viewport(width,768); cy.visit('/sinh-vien');
      cy.get('#home-question').should('be.visible'); cy.get('.question-composer button[type=submit]').should('be.visible');
      cy.get('#home-question').focus().should('be.focused'); cy.get('body').type('{esc}');
      cy.document().then(doc => results.push({width, scroll:doc.documentElement.scrollWidth, client:doc.documentElement.clientWidth}));
      cy.screenshot(`home-${width}`);
    }
    cy.get('@chat.all').should('have.length',0);
    cy.then(() => { cy.log(JSON.stringify(results)); expect(results.filter(x => x.scroll > x.client), JSON.stringify(results)).to.deep.equal([]); });
  });
  it('TC_S6_FLOW_009: điều hướng sinh viên trên ba kích thước mobile', () => {
    login('student'); const results=[];
    for (const width of [320,375,430]) {
      cy.viewport(width,768); cy.visit('/sinh-vien/hoi-dap');
      cy.get('.mobile-menu').should('be.visible').should('have.attr','aria-expanded','false');
      cy.get('.sidebar').should('not.have.class','sidebar-open'); cy.get('.mobile-menu').click().should('have.attr','aria-expanded','true');
      cy.get('body').type('{esc}'); cy.get('.mobile-menu').should('have.attr','aria-expanded','false').should('be.focused');
      cy.document().then(doc=>results.push({width,scroll:doc.documentElement.scrollWidth,client:doc.documentElement.clientWidth})); cy.screenshot(`chat-${width}`);
    }
    cy.then(()=>expect(results.filter(x=>x.scroll>x.client),JSON.stringify(results)).to.deep.equal([]));
  });
  it('TC_S6_FLOW_010: tài khoản quản trị ở ba kích thước mobile', () => {
    login('admin'); const results=[];
    for (const width of [320,375,430]) {
      cy.viewport(width,768); cy.visit('/quan-tri/tai-khoan');
      cy.get('.user-record').first().should('be.visible').within(()=>{cy.contains('Quản trị kiểm thử').should('be.visible');cy.get('button').first().should('be.visible');});
      cy.document().then(doc=>results.push({width,scroll:doc.documentElement.scrollWidth,client:doc.documentElement.clientWidth}));cy.screenshot(`admin-${width}`);
    }
    cy.then(()=>expect(results.filter(x=>x.scroll>x.client),JSON.stringify(results)).to.deep.equal([]));
  });
});
