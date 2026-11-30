// Cấu hình Cypress riêng cho bộ kiểm thử QA theo Sprint 0-7 trên localhost:3000.
// Không thay đổi cypress.config.cjs gốc của dự án.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { defineConfig } = require("cypress");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require("node:fs");
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require("node:path");

const reportsDir = path.resolve(__dirname, "test-reports");
const rawResultsPath = path.join(reportsDir, "cypress-raw-results.json");
const historyPath = path.join(reportsDir, "execution-history.json");

module.exports = defineConfig({
  e2e: {
    baseUrl: process.env.CYPRESS_BASE_URL || "http://localhost:3000",
    specPattern: "cypress/e2e/qa/**/*.cy.js",
    supportFile: "cypress/support/qa-commands.js",
    screenshotsFolder: "test-reports/screenshots",
    defaultCommandTimeout: 20000,
    pageLoadTimeout: 90000,
    responseTimeout: 60000,
    video: false,
    screenshotOnRunFailure: true,
    numTestsKeptInMemory: 1,
    setupNodeEvents(on, config) {
      const host = new URL(config.baseUrl).hostname;
      if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
        throw new Error("Bộ test QA chỉ được chạy trên localhost để bảo vệ môi trường thật.");
      }

      // Task đọc mã OTP 6 chữ số mới nhất từ hộp thư Mock SMTP (dùng cho kiểm thử PB03)
      on("task", {
        readLastOtp(email) {
          const inboxPath = process.env.CYPRESS_QA_INBOX_PATH;
          if (!inboxPath || !fs.existsSync(inboxPath)) return null;
          try {
            const list = JSON.parse(fs.readFileSync(inboxPath, "utf8"));
            const target = String(email || "").toLowerCase();
            const match = [...list].reverse().find((m) => String(m.to || "").toLowerCase() === target && m.otp);
            return match ? match.otp : null;
          } catch {
            return null;
          }
        },
      });

      on("after:run", (results) => {
        fs.mkdirSync(reportsDir, { recursive: true });
        const finishedAt = new Date().toISOString();
        const runs = (results.runs || []).map((run) => ({
          spec: run.spec?.relative || run.spec?.name || "",
          stats: run.stats || {},
          tests: (run.tests || []).map((t) => {
            const fullTitle = Array.isArray(t.title) ? t.title.join(" > ") : String(t.title || "");
            const idMatch = fullTitle.match(/\[(S\d+-FC\d+-(?:FE|BE)-\d+|S\d+-DOC-(?:FE|BE)-\d+)\]/);
            const attempt = Array.isArray(t.attempts) && t.attempts.length ? t.attempts[t.attempts.length - 1] : null;
            const matchingScreenshots = (run.screenshots || [])
              .filter((s) => s.path && idMatch && s.path.includes(idMatch[1]))
              .map((s) => path.relative(__dirname, s.path).replace(/\\/g, "/"));
            return {
              testCaseId: idMatch ? idMatch[1] : null,
              title: fullTitle,
              state: t.state,
              durationMs: t.duration || attempt?.duration || 0,
              displayError: t.displayError || attempt?.error?.message || null,
              screenshots: matchingScreenshots,
            };
          }),
          screenshots: (run.screenshots || []).map((s) =>
            path.relative(__dirname, s.path).replace(/\\/g, "/")
          ),
        }));

        const payload = {
          runId: `RUN-${finishedAt.replace(/[-:.TZ]/g, "").slice(0, 14)}`,
          startedAt: results.startedTestsAt || finishedAt,
          finishedAt: results.endedTestsAt || finishedAt,
          baseUrl: config.baseUrl,
          browser: `${results.browserName || "electron"} ${results.browserVersion || ""}`.trim(),
          cypressVersion: results.cypressVersion || "",
          totals: {
            tests: results.totalTests || 0,
            passed: results.totalPassed || 0,
            failed: results.totalFailed || 0,
            pending: results.totalPending || 0,
            skipped: results.totalSkipped || 0,
            durationMs: results.totalDuration || 0,
          },
          runs,
        };

        fs.writeFileSync(rawResultsPath, JSON.stringify(payload, null, 2), "utf8");

        let history = [];
        if (fs.existsSync(historyPath)) {
          try {
            history = JSON.parse(fs.readFileSync(historyPath, "utf8"));
            if (!Array.isArray(history)) history = [];
          } catch {
            history = [];
          }
        }
        history.push(payload);
        fs.writeFileSync(historyPath, JSON.stringify(history, null, 2), "utf8");
      });

      return config;
    },
  },
});
