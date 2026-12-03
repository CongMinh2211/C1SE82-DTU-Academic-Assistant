describe('Quyền riêng tư và ngữ cảnh góp ý',()=>{
 const headers=()=>({origin:Cypress.config('baseUrl')});
 const signin=(email,password)=>cy.request({method:'POST',url:'/api/auth/sign-in/email',headers:headers(),body:{email,password}});
 it('TC_S4_FLOW_014 TC_S4_M001 TC_S6_UI_001: hai sinh viên và quản trị',()=>{
  let admin,student,conversationId,answerId,answerText,feedbackId;const question='Xin chào';
  cy.env(['ADMIN_EMAIL','ADMIN_PASSWORD','TEST_EMAIL','TEST_PASSWORD']).then(v=>{admin={email:v.ADMIN_EMAIL,password:v.ADMIN_PASSWORD};student={email:v.TEST_EMAIL,password:v.TEST_PASSWORD};});
  cy.then(()=>signin(student.email,student.password));cy.visit('/sinh-vien/hoi-dap');cy.intercept('POST','**/api/app/chat').as('chat');
  cy.get('input[type=checkbox]').uncheck();cy.get('textarea[required]').type(question);cy.get('button[type=submit]').click();
  cy.wait('@chat',{timeout:120000}).then(r=>{expect(r.response.statusCode).to.eq(200);conversationId=r.response.body.id;const answer=r.response.body.messages.find(m=>m.role==='assistant');expect(answer).to.exist;expect(answer.content).to.be.a('string').and.not.be.empty;answerId=answer.id;answerText=answer.content;});
  cy.contains('a','Đánh giá / Góp ý').filter(':visible').last().click();cy.location('search').should('include','message=').then(q=>expect(new URLSearchParams(q).get('message')).to.eq(answerId));
  cy.then(()=>cy.get('section[aria-label="Câu hỏi và câu trả lời được góp ý"]').should('contain.text',question).and('contain.text',answerText));cy.get('button[aria-label="4 sao"]').click();cy.get('textarea[name=content]').type('QA góp ý gắn đúng câu trả lời.');cy.intercept('POST','**/api/app/feedback').as('feedback');cy.contains('button','Gửi góp ý').click();
  cy.wait('@feedback').then(r=>{expect(r.response.statusCode).to.eq(200);feedbackId=r.response.body.id;});
  cy.clearCookies();cy.request({method:'POST',url:'/api/auth/sign-up/email',headers:headers(),body:{name:'Sinh viên QA B',email:'student-b-context@example.test',password:'password-1234'}}).its('status').should('eq',200);
  cy.then(()=>cy.request({url:`/api/app/conversations/${conversationId}`,failOnStatusCode:false})).then(r=>{expect(r.status).to.eq(404);expect(JSON.stringify(r.body)).not.to.include(question);expect(JSON.stringify(r.body)).not.to.include(answerText);});
  cy.then(()=>cy.request({method:'POST',url:'/api/app/feedback',headers:headers(),body:{messageId:answerId,rating:4,category:'Nội dung câu trả lời',content:'QA thử gắn trái phép.'},failOnStatusCode:false})).its('status').should('be.oneOf',[400,403,404]);
  cy.then(()=>signin(admin.email,admin.password));cy.visit('/quan-tri/phan-hoi');cy.contains('.record','QA góp ý gắn đúng câu trả lời.').click();cy.contains('Câu hỏi: Xin chào').should('be.visible');cy.then(()=>cy.get('details.feedback-answer').should('contain.text',answerText));
  cy.request('/api/app/admin/feedback').then(r=>{const records=r.body.filter(f=>f.id===feedbackId);expect(records).to.have.length(1);expect(records[0].message_id).to.eq(answerId);expect(records[0].question).to.eq(question);expect(records[0].answer_content).to.eq(answerText);expect(r.body.some(f=>f.content==='QA thử gắn trái phép.')).to.eq(false);});
  cy.get('textarea[name=resolution]').type('Đã kiểm tra nội dung QA.');cy.contains('button','Lưu và đánh dấu đã xử lý').click();cy.contains('button','Đã xử lý').click();cy.contains('.record','QA góp ý gắn đúng câu trả lời.').should('be.visible');
  cy.request('/api/app/admin/feedback').then(r=>{const f=r.body.find(x=>x.id===feedbackId);expect(f.status).to.eq('resolved');expect(f.resolution).to.eq('Đã kiểm tra nội dung QA.');});
  cy.then(()=>signin(student.email,student.password));cy.then(()=>cy.request(`/api/app/conversations/${conversationId}`)).then(r=>expect(r.body.messages.some(m=>m.id===answerId)).to.eq(true));
 });
});
