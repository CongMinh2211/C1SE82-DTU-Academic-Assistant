// Mock SMTP dành riêng cho môi trường kiểm thử QA cô lập.
// Chặn việc gửi email ra Internet và lưu nội dung email (kèm mã OTP 6 chữ số) vào file JSON tạm.
import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";

const inboxPath = process.env.QA_MOCK_SMTP_INBOX || path.join(process.env.APP_DATA_DIR || ".", "mock-smtp-inbox.json");

nodemailer.createTransport = (() => ({
  async sendMail(mail) {
    const text = String(mail?.text || "");
    const otpMatch = text.match(/\b(\d{6})\b/);
    let list = [];
    if (fs.existsSync(inboxPath)) {
      try {
        list = JSON.parse(fs.readFileSync(inboxPath, "utf8"));
        if (!Array.isArray(list)) list = [];
      } catch {
        list = [];
      }
    }
    list.push({
      to: String(mail?.to || ""),
      subject: String(mail?.subject || ""),
      text,
      otp: otpMatch ? otpMatch[1] : null,
      sentAt: new Date().toISOString(),
    });
    fs.mkdirSync(path.dirname(inboxPath), { recursive: true });
    fs.writeFileSync(inboxPath, JSON.stringify(list, null, 2), "utf8");
    return { messageId: `mock-${Date.now()}` };
  },
  close() {},
}));
