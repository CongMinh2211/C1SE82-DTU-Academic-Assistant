describe('Kiểm thử giao diện theo tài khoản trên thiết bị QA', () => {
  const headers = () => ({ origin: Cypress.config('baseUrl') });
  const login = (role) => cy.env(role === 'student' ? ['TEST_EMAIL', 'TEST_PASSWORD'] : ['ADMIN_EMAIL', 'ADMIN_PASSWORD']).then(v => cy.request({ method: 'POST', url: '/api/auth/sign-in/email', headers: headers(), body: { email: role === 'student' ? v.TEST_EMAIL : v.ADMIN_EMAIL, password: role === 'student' ? v.TEST_PASSWORD : v.ADMIN_PASSWORD } }));
  const openAppearance = () => { cy.intercept('GET','**/api/auth/list-accounts').as('loadedAccounts'); cy.visit('/sinh-vien/cai-dat'); cy.wait('@loadedAccounts'); cy.wait(1000); cy.contains('button', 'Giao diện').click(); };
  const reloadAppearance = () => { cy.intercept('GET','**/api/auth/list-accounts').as('reloadedAccounts'); cy.reload(); cy.wait('@reloadedAccounts'); cy.contains('button','Giao diện').click(); };
  const signout = () => cy.request({method:'POST', url:'/api/auth/sign-out', headers:headers(), body:{}});
  beforeEach(() => { login('student'); });
  for (const [id, mode] of [['TC_S5_FLOW_001','dark'], ['TC_S5_FLOW_002','system'], ['TC_S5_FLOW_003','light']]) {
    it(`${id}: áp dụng màu, tải lại và bảo vệ lựa chọn tài khoản khác`, () => {
      openAppearance();
      cy.get('select[aria-label="Chế độ hiển thị"]').select(mode);
      cy.window().then(w => { const expected = mode === 'system' ? (w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode; cy.get('html').should('have.attr','data-theme',expected); });
      reloadAppearance(); cy.get('select[aria-label="Chế độ hiển thị"]').should('have.value',mode);
      cy.window().then(w => { const expected = mode === 'system' ? (w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : mode; cy.get('html').should('have.attr','data-theme',expected); });
      signout(); login('admin'); openAppearance(); cy.get('select[aria-label="Chế độ hiển thị"]').should('have.value','system');
      signout(); login('student'); openAppearance(); cy.get('select[aria-label="Chế độ hiển thị"]').should('have.value',mode).select('light'); cy.get('html').should('have.attr','data-theme','light');
    });
  }
  it('TC_CY_STUDENT_004: cỡ chữ lớn, tải lại và khôi phục bình thường', () => {
    openAppearance(); cy.get('select[aria-label="Kích thước chữ"]').select('large'); cy.get('html').should('have.attr','data-text-size','large');
    reloadAppearance(); cy.get('select[aria-label="Kích thước chữ"]').should('have.value','large').select('normal'); cy.get('html').should('have.attr','data-text-size','normal');
  });
});
