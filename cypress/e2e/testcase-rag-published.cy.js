// Dựng nguồn QA thật, lập chỉ mục/publish, sau đó hỏi trên giao diện và mở citation.
describe("Testcase hỏi đáp có nguồn Sprint 3", () => {
  let revisionId, chunkId;
  const waitReady=(id,n=100)=>cy.request("/api/app/admin/jobs").then(r=>{
    const job=r.body.find(j=>j.revision_id===id);expect(job).to.exist;
    if(job.status==="failed")throw new Error(`Lập chỉ mục lỗi: ${job.error}`);
    if(job.status==="done")return;
    if(n<=0)throw new Error("Hết thời gian đợi worker");cy.wait(1000,{log:false});return waitReady(id,n-1);
  });
  before(()=>{
    cy.env(["ADMIN_EMAIL","ADMIN_PASSWORD"]).then(v=>cy.request({method:"POST",url:"/api/auth/sign-in/email",headers:{origin:Cypress.config("baseUrl")},body:{email:v.ADMIN_EMAIL,password:v.ADMIN_PASSWORD}}));
    cy.visit("/quan-tri/tai-lieu/them");cy.intercept("POST","**/api/app/admin/documents/upload").as("upload");
    cy.get('input[name="title"]').type("Nguồn học vụ QA đã duyệt");cy.get('textarea[name="scope"]').type("Phạm vi dữ liệu thử nghiệm QA cục bộ.");
    cy.get('input[name="issuedOn"]').type("2020-01-01");cy.get('input[name="effectiveFrom"]').type("2020-01-01");
    cy.get('input[name="effectiveUntil"]').type("2099-12-31");cy.get('input[name="scopeKey"]').type("qa-rag");
    cy.get('input[name="file"]').selectFile("cypress/fixtures/qa-document.md");cy.contains('button[type="submit"]',"Lưu và lập chỉ mục").click();
    cy.wait("@upload",{timeout:120000}).then(({response})=>{
      expect(response.statusCode).to.eq(200);revisionId=response.body.revisionId;const docId=response.body.documentId;
      waitReady(revisionId);cy.request(`/api/app/admin/revision/${revisionId}`).then(r=>{expect(r.body.chunks.length).to.be.greaterThan(0);chunkId=r.body.chunks[0].id;});
      cy.then(()=>cy.request({method:"POST",url:`/api/app/admin/documents/${docId}/publish`,headers:{origin:Cypress.config("baseUrl")},body:{revisionId}}));
      cy.then(()=>cy.request({method:"POST",url:"/api/app/admin/faqs",headers:{origin:Cypress.config("baseUrl")},body:{question:"Thông tin học vụ kiểm thử là gì?",answer:"Tai lieu kiem thu nghiep vu hoc vu.",topic:"Học vụ",status:"published",sourceChunk:chunkId}}));
    });
  });
  beforeEach(()=>cy.env(["TEST_EMAIL","TEST_PASSWORD"]).then(v=>cy.request({method:"POST",url:"/api/auth/sign-in/email",headers:{origin:Cypress.config("baseUrl")},body:{email:v.TEST_EMAIL,password:v.TEST_PASSWORD}})));
  it("TC_S3_UI_001: hỏi FAQ có nguồn và mở đúng trích dẫn",()=>{
    cy.intercept("POST","**/api/app/chat").as("chat");cy.visit("/sinh-vien/hoi-dap");
    cy.get('input[type="checkbox"]').uncheck();cy.get("textarea[required]").type("Thông tin học vụ kiểm thử là gì?");
    cy.get('button[type="submit"]').click();cy.wait("@chat",{timeout:120000}).then(({response})=>{
      expect(response.statusCode).to.eq(200);const a=response.body.messages.find(m=>m.role==="assistant");
      expect(a.content).to.include("Tai lieu kiem thu nghiep vu hoc vu");expect(a.citations).to.have.length(1);
      expect(a.citations[0].revisionId).to.eq(revisionId);expect(a.citations[0].chunkId).to.eq(chunkId);
      expect(a.citations[0].scope).to.eq("Phạm vi dữ liệu thử nghiệm QA cục bộ.");expect(a.citations[0].page).to.eq(1);
    });
    cy.contains("Tai lieu kiem thu nghiep vu hoc vu.").should("be.visible");
    cy.get("a.inline-citation").first().click();cy.location("pathname").should("eq","/sinh-vien/nguon");
    cy.contains("Tai lieu kiem thu nghiep vu hoc vu",{timeout:30000}).should("be.visible");
  });
  it("TC_S3_UI_002: không bịa khi không có nguồn",()=>{
    cy.intercept("POST","**/api/app/chat").as("chat");cy.visit("/sinh-vien/hoi-dap");cy.get('input[type="checkbox"]').uncheck();
    cy.get("textarea[required]").type("Quy định học vụ mã QA-987654 có nội dung gì?");cy.get('button[type="submit"]').click();
    cy.wait("@chat",{timeout:120000}).then(({response})=>{expect(response.statusCode).to.eq(200);const a=response.body.messages.find(m=>m.role==="assistant");
      if(a.status==="error") throw new Error(`Hỏi không nguồn trả trạng thái error: ${a.content}`);
      expect(a.status).to.be.oneOf(["insufficient","needs_detail"]);expect(a.citations).to.have.length(0);expect(a.content).to.match(/chưa|không|thông tin|cụ thể/i);
      expect(a.content).not.to.include("987654");
    });
    cy.get(".citation-card").should("not.exist");cy.contains(/chưa tìm thấy|không đủ|cần làm rõ|thêm thông tin/i).should("be.visible");
  });
});
