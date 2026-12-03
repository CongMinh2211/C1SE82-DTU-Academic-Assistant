// Cypress loads this configuration as CommonJS.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { defineConfig } = require("cypress");

module.exports = defineConfig({
  e2e: {
    // Script cục bộ truyền cổng tạm; nếu chạy riêng thì dùng localhost:3000.
    baseUrl: process.env.CYPRESS_BASE_URL || "http://127.0.0.1:3000",
    specPattern: "cypress/e2e/**/*.cy.js",
    supportFile: false,
    defaultCommandTimeout: 30000,
    pageLoadTimeout: 120000,
    responseTimeout: 60000,
    // Chặn chạy nhầm vào hệ thống thật vì một số ca tạo góp ý và tải tài liệu.
    setupNodeEvents(_on, config) {
      const host = new URL(config.baseUrl).hostname;
      if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
        throw new Error("Bộ test chỉ chạy trên localhost để bảo vệ dữ liệu thật.");
      }
      return config;
    },
  },
  // Không ghi video; Cypress vẫn chụp ảnh khi một ca thất bại.
  video: false,
  // Chế độ mở giao diện mặc định giữ 50 test trong RAM; chỉ giữ test mới nhất.
  numTestsKeptInMemory: 1,
  screenshotOnRunFailure: true,
});
