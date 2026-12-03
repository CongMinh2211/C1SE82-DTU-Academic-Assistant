describe('Tái kiểm tra điều kiện tên đăng ký',()=>{
 it('TC_S1_FLOW_006: kiểm tra tên một ký tự qua API',()=>{
  cy.request({method:'POST',url:'/api/auth/sign-up/email',headers:{origin:Cypress.config('baseUrl')},body:{name:'A',email:'one-letter-name@example.test',password:'password-1234'},failOnStatusCode:false}).then(r=>{
   expect(r.status,'API hiện đang tiếp nhận tên một ký tự').to.eq(200);
   cy.request('/api/app/me').then(me=>{expect(me.body.user.name).to.eq('A');expect(me.body.user.email).to.eq('one-letter-name@example.test');});
  });
 });
});
