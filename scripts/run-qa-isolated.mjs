// Chạy toàn bộ bộ kiểm thử QA Cypress trên môi trường CSDL tạm cô lập + Mock SMTP.
// Đảm bảo 100% không làm thay đổi database thật hay tài liệu thật của dự án.
import { spawn } from "node:child_process";
import { randomBytes, createHash } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const root = process.cwd();
const require = createRequire(import.meta.url);
const Database = require("better-sqlite3");

const tempDir = await mkdtemp(path.join(tmpdir(), "dtu-qa-isolated-"));
const inboxPath = path.join(tempDir, "mock-smtp-inbox.json");
const children = [];
let cleaning = false;

async function cleanup() {
  if (cleaning) return;
  cleaning = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill();
  }
  await new Promise((r) => setTimeout(r, 600));
  await rm(tempDir, { recursive: true, force: true }).catch(() => {});
}
process.on("SIGINT", () => void cleanup().finally(() => process.exit(130)));
process.on("SIGTERM", () => void cleanup().finally(() => process.exit(143)));

function freePort() {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const port = s.address().port;
      s.close(() => resolve(port));
    });
  });
}

function start(args, env) {
  const child = spawn(process.execPath, args, { cwd: root, env, stdio: "inherit" });
  children.push(child);
  return child;
}

async function waitFor(url, child) {
  for (let i = 0; i < 90; i++) {
    if (child.exitCode !== null) throw new Error(`Tiến trình server kiểm thử đã dừng sớm: ${url}`);
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.status < 500) return;
    } catch {
      // Đợi server sẵn sàng
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Không kết nối được server kiểm thử: ${url}`);
}

try {
  const fePort = await freePort();
  let bePort = await freePort();
  while (bePort === fePort) bePort = await freePort();

  const origin = `http://127.0.0.1:${fePort}`;
  const backend = `http://127.0.0.1:${bePort}`;
  const studentEmail = "student@qa.test";
  const adminEmail = "admin@qa.test";
  const password = `QaPass_${randomBytes(8).toString("hex")}`;

  // Biến môi trường cô lập hoàn toàn khỏi cloud/DB thật và bật Mock SMTP cho kiểm thử OTP.
  const baseEnv = { ...process.env };
  delete baseEnv.ELECTRON_RUN_AS_NODE;

  const commonEnv = {
    ...baseEnv,
    APP_DATA_DIR: tempDir,
    QA_MOCK_SMTP_INBOX: inboxPath,
    BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
    BETTER_AUTH_URL: origin,
    DATABASE_URL: "",
    DATABASE_URL_UNPOOLED: "",
    VERCEL: "",
    VERCEL_URL: "",
    SOURCE_STORAGE: "local",
    INDEXING_MODE: "local",
    IN_PROCESS_INDEX_WORKER: "false",
    EMAIL_OTP_ENABLED: "true",
    SMTP_HOST: "mock.smtp.local",
    SMTP_PORT: "465",
    SMTP_SECURE: "true",
    SMTP_USER: "qa-sender@dtu.test",
    SMTP_PASSWORD: "mock-smtp-password",
    GOOGLE_CLIENT_ID: "qa-google-client-id",
    GOOGLE_CLIENT_SECRET: "qa-google-client-secret",
    SAVEGATE_API_KEY: "qa-dummy-key",
    OPENAI_API_KEY: "",
    GEMINI_API_KEY: "",
  };

  console.log(`\n[QA] Khởi tạo CSDL tạm tại: ${tempDir}`);

  // 1. Tạo bảng Better Auth + bảng ứng dụng trong SQLite tạm
  const migrate = start(
    [
      "--import",
      "tsx",
      "--input-type=module",
      "-e",
      "const {getAuth}=await import('./BE/auth.ts'); const {getMigrations}=await import('better-auth/db/migration'); await (await getMigrations(getAuth().options)).runMigrations(); const {db}=await import('./BE/sqlite.ts'); db().prepare('SELECT 1').get(); db().close();",
    ],
    commonEnv
  );
  const migCode = await new Promise((resolve, reject) => {
    migrate.once("error", reject);
    migrate.once("exit", (c) => resolve(c ?? 1));
  });
  if (migCode !== 0) throw new Error("Không thể khởi tạo bảng CSDL kiểm thử.");

  // 2. Nạp 1 tài liệu mẫu + 1 revision đã xuất bản + 1 chunk + 1 FAQ mẫu để các trang FAQ/Source/Health hoạt động thật
  const sourcesDir = path.join(tempDir, "sources");
  mkdirSync(sourcesDir, { recursive: true });
  const sampleMd = "# Quy chế học vụ mẫu DTU (QA)\n\nSinh viên tra cứu lịch học, bảng điểm và đăng ký học phần tại cổng chính thức MyDTU.\n";
  const samplePath = path.join(sourcesDir, "qa-sample-regulation.md");
  writeFileSync(samplePath, sampleMd, "utf8");

  const nowIso = new Date().toISOString();
  const dbConn = new Database(path.join(tempDir, "academic.sqlite"));
  try {
    dbConn
      .prepare(
        `INSERT INTO documents(id,title,topic,source_kind,source_url,original_name,scope,active_revision,deleted_at,created_at,updated_at)
         VALUES (?,?,?,?,?,?,?,?,NULL,?,?)`
      )
      .run(
        "DOC-QA-001",
        "Quy chế học vụ mẫu DTU (Dữ liệu QA)",
        "Học vụ chung",
        "upload",
        "https://duytan.edu.vn/",
        "qa-sample-regulation.md",
        "Áp dụng cho kiểm thử tự động trong môi trường cô lập.",
        "11111111-1111-4111-8111-111111111111",
        nowIso,
        nowIso
      );
    dbConn
      .prepare(
        `INSERT INTO revisions(id,document_id,version,sha256,raw_path,mime,title_snapshot,scope_snapshot,source_url,status,pages_json,chunk_count,error,created_at,published_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,NULL,?,?)`
      )
      .run(
        "11111111-1111-4111-8111-111111111111",
        "DOC-QA-001",
        1,
        createHash("sha256").update(sampleMd).digest("hex"),
        samplePath,
        "text/markdown",
        "Quy chế học vụ mẫu DTU (Dữ liệu QA)",
        "Áp dụng cho kiểm thử tự động trong môi trường cô lập.",
        "https://duytan.edu.vn/",
        "published",
        JSON.stringify([{ page: 1, text: sampleMd }]),
        1,
        nowIso,
        nowIso
      );
    dbConn
      .prepare(
        `INSERT INTO chunks(id,revision_id,document_id,page,page_end,section,text,search_text,metadata_json)
         VALUES (?,?,?,?,?,?,?,?,?)`
      )
      .run(
        "CHK-QA-001",
        "11111111-1111-4111-8111-111111111111",
        "DOC-QA-001",
        1,
        1,
        "Mục 1",
        "Sinh viên tra cứu lịch học, bảng điểm và đăng ký học phần tại cổng chính thức MyDTU (https://mydtu.duytan.edu.vn/).",
        "sinh vien tra cuu lich hoc bang diem dang ky hoc phan mydtu",
        JSON.stringify({ topic: "Học vụ chung", scope: "QA" })
      );
    dbConn
      .prepare(
        `INSERT INTO faqs(id,question,answer,topic,source_chunk,status,updated_by,updated_at)
         VALUES (?,?,?,?,?,?,?,?)`
      )
      .run(
        "22222222-2222-4222-8222-222222222222",
        "Sinh viên xem lịch học và bảng điểm ở đâu?",
        "Sinh viên đăng nhập cổng MyDTU tại https://mydtu.duytan.edu.vn/ để xem lịch học, bảng điểm và đăng ký học phần.",
        "Học vụ chung",
        "CHK-QA-001",
        "published",
        "qa-seed",
        nowIso
      );
  } finally {
    dbConn.close();
  }

  // 3. Khởi động Backend kèm Mock SMTP preload
  const be = start(
    ["--import", "./scripts/mock-smtp-preload.mjs", "--import", "tsx", "BE/server.ts"],
    { ...commonEnv, API_PORT: String(bePort), API_HOST: "127.0.0.1" }
  );
  await waitFor(`${backend}/api/public/auth-config`, be);

  // 4. Tạo 2 tài khoản test tạm (Student & Admin)
  for (const [name, email] of [
    ["Sinh viên QA", studentEmail],
    ["Quản trị QA", adminEmail],
  ]) {
    const res = await fetch(`${backend}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) throw new Error(`Không tạo được tài khoản test ${email}: HTTP ${res.status}`);
  }
  const dbAdmin = new Database(path.join(tempDir, "academic.sqlite"));
  try {
    dbAdmin.prepare("UPDATE user SET role='admin' WHERE email=?").run(adminEmail);
  } finally {
    dbAdmin.close();
  }

  // 5. Khởi động Frontend Next.js (ưu tiên bản đã build FE/.next cho tốc độ cao và ổn định)
  const hasBuild = existsSync(path.join(root, "FE/.next/BUILD_ID"));
  const feArgs = hasBuild
    ? ["node_modules/next/dist/bin/next", "start", "FE", "--hostname", "127.0.0.1", "--port", String(fePort)]
    : ["node_modules/next/dist/bin/next", "dev", "FE", "--webpack", "--hostname", "127.0.0.1", "--port", String(fePort)];
  const fe = start(feArgs, { ...commonEnv, BACKEND_INTERNAL_URL: backend });
  await waitFor(`${origin}/dang-nhap`, fe);

  console.log(`\n[QA] Môi trường kiểm thử cô lập đã sẵn sàng: FE=${origin} | BE=${backend}\n`);

  // 6. Chạy bộ test Cypress QA (truyền --open để mở cửa sổ giao diện Cypress xem chạy trực tiếp)
  const openUi = process.argv.includes("--open");
  const cypressEnv = {
    ...commonEnv,
    CYPRESS_BASE_URL: origin,
    CYPRESS_QA_STUDENT_EMAIL: studentEmail,
    CYPRESS_QA_STUDENT_PASSWORD: password,
    CYPRESS_QA_ADMIN_EMAIL: adminEmail,
    CYPRESS_QA_ADMIN_PASSWORD: password,
    CYPRESS_QA_INBOX_PATH: inboxPath,
    CYPRESS_QA_ISOLATED: "true",
  };
  const cypressArgs = openUi
    ? ["node_modules/cypress/bin/cypress", "open", "--e2e", "--config-file", "cypress.qa.config.cjs"]
    : ["node_modules/cypress/bin/cypress", "run", "--config-file", "cypress.qa.config.cjs", "--browser", "electron"];
  const cypress = start(cypressArgs, cypressEnv);
  const code = await new Promise((resolve, reject) => {
    cypress.once("error", reject);
    cypress.once("exit", (c) => resolve(c ?? 1));
  });

  if (!openUi) {
    console.log(`\n[QA] Cypress hoàn tất với exit code = ${code}. Đang xuất báo cáo Excel...\n`);
    // 7. Xuất toàn bộ 9 file Excel từ kết quả Cypress thực tế
    const gen = start(["scripts/generate-qa-excel-reports.mjs"], baseEnv);
    const genCode = await new Promise((resolve, reject) => {
      gen.once("error", reject);
      gen.once("exit", (c) => resolve(c ?? 1));
    });
    if (genCode !== 0) throw new Error("Xuất báo cáo Excel thất bại.");
  }

  process.exitCode = code;
} finally {
  await cleanup();
}
