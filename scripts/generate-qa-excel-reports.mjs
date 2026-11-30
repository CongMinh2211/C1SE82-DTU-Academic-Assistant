// Xuất bộ file Test Case Excel chuẩn theo Test Plan v1.1 (C1SE82_DTU_Academic_Assistant_Test_Plan_v1.1.docx).
// Tên file: Sprint_0_Test_Case.xlsx ... Sprint_7_Test_Case.xlsx (mỗi file có sheet 'Test Report') + Manual_Automation_Comparison.xlsx.
import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";

const root = process.cwd();
const catalogPath = path.join(root, "cypress/e2e/qa/test-catalog.json");
const rawResultsPath = path.join(root, "test-reports/cypress-raw-results.json");
const historyPath = path.join(root, "test-reports/execution-history.json");
const excelDir = path.join(root, "test-reports/excel");

// Khớp lịch trình Table 10 & Table 2 trong C1SE82_DTU_Academic_Assistant_Test_Plan_v1.1.docx
const SPRINT_INFO = {
  "Sprint 0": {
    file: "Sprint_0_Test_Case.xlsx",
    title: "Sprint 0 - Project Planning",
    dates: "07/09/2026 - 14/09/2026",
    owner: "Scrum Team (Minh Tran Cong, Duyen Pham Hoang Duyen)",
    scope: "Project Planning & Governance (C1SE82-12, PB31 - Tài liệu, không có chức năng phần mềm)",
  },
  "Sprint 1": {
    file: "Sprint_1_Test_Case.xlsx",
    title: "Sprint 1 - Requirements and scope",
    dates: "14/09/2026 - 18/09/2026",
    owner: "QA + team (Duyen Pham Hoang Duyen)",
    scope: "FC01: Authentication and session (Đăng ký, đăng nhập, đăng xuất, phiên làm việc, biên mật khẩu 12 ký tự)",
  },
  "Sprint 2": {
    file: "Sprint_2_Test_Case.xlsx",
    title: "Sprint 2 - UI, database and fixtures",
    dates: "19/09/2026 - 25/09/2026",
    owner: "QA + FE/BE (Duyen Pham Hoang Duyen)",
    scope: "FC15 (UI/Navigation), FC16 (Homepage layout), FC04 & FC09 (CSDL, Healthcheck & Fixtures)",
  },
  "Sprint 3": {
    file: "Sprint_3_Test_Case.xlsx",
    title: "Sprint 3 - Chat, RAG, citations, ingestion",
    dates: "19/10/2026 - 24/10/2026",
    owner: "QA + BE/AI (Duyen Pham Hoang Duyen)",
    scope: "FC03 (Student chat), FC05 (Answer citation), FC06 (Safe fallback), FC07 (Upload), FC08 (Extraction/TXT), FC09 (Indexing), FC10 (Approval/Publishing), FC15 (Responsive 320-1366px)",
  },
  "Sprint 4": {
    file: "Sprint_4_Test_Case.xlsx",
    title: "Sprint 4 - Feature and integration checks",
    dates: "25/10/2026 - 07/11/2026",
    owner: "QA + team (Duyen Pham Hoang Duyen)",
    scope: "FC01 (OAuth/OTP/Profile/Change Password), FC11 (FAQ), FC12 (Feedback), FC13 (Conversation History & Share), FC14 (Admin Dashboard/Analytics/Users/Audit), FC15 & FC16 (Settings/Language)",
  },
  "Sprint 5": {
    file: "Sprint_5_Test_Case.xlsx",
    title: "Sprint 5 - Pilot, current UI and AI quality",
    dates: "08/11/2026 - 21/11/2026",
    owner: "QA + FE/BE/AI (Duyen Pham Hoang Duyen)",
    scope: "FC02 (Role-based authorization & Security), FC06 (Prompt Injection & Safe fallback), FC13 (Privacy/Isolation), FC16 (Speech/Voice input & playback verified in Sprint 5)",
  },
  "Sprint 6": {
    file: "Sprint_6_Test_Case.xlsx",
    title: "Sprint 6 - Regression, security, UAT, deployment",
    dates: "22/11/2026 - 28/11/2026",
    owner: "QA + team (Duyen Pham Hoang Duyen)",
    scope: "FC15 (Acceptance UAT end-to-end Student/Admin flows, Error handling 404/405 & Cloud Deployment/Rollback checklist)",
  },
  "Sprint 7": {
    file: "Sprint_7_Test_Case.xlsx",
    title: "Sprint 7 - Final evidence and sign-off",
    dates: "29/11/2026 - 05/12/2026",
    owner: "QA + team / Mentor MSc. Trung Dang Ngoc",
    scope: "Final Report, Technical Report, Slides, Reflection & Mentor Sign-off (C1SE82-21/26/31/35 - Tài liệu)",
  },
};

const FC_NAMES = {
  FC01: "Authentication and session",
  FC02: "Role-based authorization",
  FC03: "Student chat",
  FC04: "RAG retrieval",
  FC05: "Answer citation",
  FC06: "Safe fallback",
  FC07: "Document upload",
  FC08: "Document extraction and chunking",
  FC09: "Embedding and indexing job",
  FC10: "Document approval and publishing",
  FC11: "FAQ search and management",
  FC12: "Feedback submission and review",
  FC13: "Conversation history",
  FC14: "Admin dashboard and audit",
  FC15: "Responsive UI and integration",
  FC16: "Current homepage and speech input",
  DOC: "Documentation & Project Governance",
};

function cleanText(val) {
  return String(val ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
}

function escXml(val) {
  return cleanText(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colLetter(idx) {
  let n = idx + 1;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function statusStyle(status) {
  switch (String(status || "").trim()) {
    case "Pass":
    case "Match":
    case "Đạt (>= 80%)":
      return 5;
    case "Fail":
    case "Mismatch":
    case "Chưa đạt (< 80%)":
      return 6;
    case "Blocked":
    case "Pending":
      return 7;
    case "Not Run":
    case "N/A":
      return 8;
    default:
      return 11;
  }
}

function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="0.0%"/>
  </numFmts>
  <fonts count="8">
    <font><sz val="10"/><color rgb="FF1F2937"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1F4E78"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1E4620"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF990000"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF7F6000"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF5F6368"/><name val="Calibri"/></font>
  </fonts>
  <fills count="10">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4E78"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF16365C"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEAF1FB"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9EAD3"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF4CCCC"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE8EAED"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9E2F3"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD0D7DE"/></left>
      <right style="thin"><color rgb="FFD0D7DE"/></right>
      <top style="thin"><color rgb="FFD0D7DE"/></top>
      <bottom style="thin"><color rgb="FFD0D7DE"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="13">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"><alignment wrapText="1" vertical="top"/></xf>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="5" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="6" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="7" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="3" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="9" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function renderCell(ref, cell) {
  if (cell === null || cell === undefined) return `<c r="${ref}" s="3"/>`;
  if (typeof cell === "object" && cell.formula) {
    const s = cell.style ?? 9;
    const isStr = cell.resultType === "str";
    const tAttr = isStr ? ' t="str"' : "";
    const vTag = cell.value !== undefined && cell.value !== null ? `<v>${escXml(cell.value)}</v>` : "";
    return `<c r="${ref}" s="${s}"${tAttr}><f>${escXml(cell.formula)}</f>${vTag}</c>`;
  }
  if (typeof cell === "object" && "value" in cell) {
    const s = cell.style ?? 3;
    if (typeof cell.value === "number") {
      return `<c r="${ref}" s="${s}"><v>${cell.value}</v></c>`;
    }
    return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${escXml(cell.value)}</t></is></c>`;
  }
  if (typeof cell === "number") {
    return `<c r="${ref}" s="9"><v>${cell}</v></c>`;
  }
  return `<c r="${ref}" s="3" t="inlineStr"><is><t xml:space="preserve">${escXml(cell)}</t></is></c>`;
}

function estimateRowHeight(cells, colWidths) {
  let maxLines = 1;
  cells.forEach((cell, idx) => {
    const raw = typeof cell === "object" && cell !== null ? String(cell.value ?? "") : String(cell ?? "");
    const width = Math.max(10, (colWidths[idx] || 18) - 2);
    const lines = raw.split("\n").reduce((sum, part) => sum + Math.max(1, Math.ceil(part.length / width)), 0);
    if (lines > maxLines) maxLines = lines;
  });
  return Math.min(180, Math.max(20, maxLines * 15 + 6));
}

function buildWorksheetXml({ rows, colWidths, freezeRow = 1, autoFilterRef = null, merges = [], hasDrawing = false }) {
  const colsXml = `<cols>${colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join("")}</cols>`;

  const sheetViewXml = freezeRow > 0
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRow}" topLeftCell="A${freezeRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : `<sheetViews><sheetView workbookViewId="0"/></sheetViews>`;

  const rowsXml = rows
    .map((rowObj, rIdx) => {
      const rNum = rIdx + 1;
      const cells = Array.isArray(rowObj) ? rowObj : rowObj.cells;
      const ht = Array.isArray(rowObj) ? estimateRowHeight(cells, colWidths) : (rowObj.height || estimateRowHeight(cells, colWidths));
      const cellsXml = cells.map((c, cIdx) => renderCell(`${colLetter(cIdx)}${rNum}`, c)).join("");
      return `<row r="${rNum}" ht="${ht}" customHeight="1">${cellsXml}</row>`;
    })
    .join("");

  const filterXml = autoFilterRef ? `<autoFilter ref="${autoFilterRef}"/>` : "";
  const mergeXml = merges.length
    ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>`
    : "";
  const drawingXml = hasDrawing ? `<drawing r:id="rId1"/>` : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  ${sheetViewXml}
  <sheetFormatPr defaultRowHeight="20"/>
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
  ${filterXml}
  ${mergeXml}
  ${drawingXml}
</worksheet>`;
}

function buildBarChartXml(title, sheetName, catRange, valRange, categories = [], values = []) {
  const strCacheXml = categories.length
    ? `<c:strCache><c:ptCount val="${categories.length}"/>${categories
        .map((c, i) => `<c:pt idx="${i}"><c:v>${escXml(c)}</c:v></c:pt>`)
        .join("")}</c:strCache>`
    : "";
  const numCacheXml = values.length
    ? `<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${values.length}"/>${values
        .map((v, i) => `<c:pt idx="${i}"><c:v>${Number(v) || 0}</c:v></c:pt>`)
        .join("")}</c:numCache>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:roundedCorners val="0"/>
  <c:chart>
    <c:title>
      <c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="vi-VN" sz="1200" b="1"><a:solidFill><a:srgbClr val="1F4E78"/></a:solidFill></a:rPr><a:t>${escXml(title)}</a:t></a:r></a:p></c:rich></c:tx>
      <c:overlay val="0"/>
    </c:title>
    <c:autoTitleDeleted val="0"/>
    <c:plotArea>
      <c:layout/>
      <c:barChart>
        <c:barDir val="col"/>
        <c:grouping val="clustered"/>
        <c:varyColors val="1"/>
        <c:ser>
          <c:idx val="0"/>
          <c:order val="0"/>
          <c:tx><c:v>Số lượng Test Case</c:v></c:tx>
          <c:dPt><c:idx val="0"/><c:spPr><a:solidFill><a:srgbClr val="38761D"/></a:solidFill></c:spPr></c:dPt>
          <c:dPt><c:idx val="1"/><c:spPr><a:solidFill><a:srgbClr val="CC0000"/></a:solidFill></c:spPr></c:dPt>
          <c:dPt><c:idx val="2"/><c:spPr><a:solidFill><a:srgbClr val="E69138"/></a:solidFill></c:spPr></c:dPt>
          <c:dPt><c:idx val="3"/><c:spPr><a:solidFill><a:srgbClr val="80868B"/></a:solidFill></c:spPr></c:dPt>
          <c:dLbls><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls>
          <c:cat><c:strRef><c:f>'${sheetName}'!${catRange}</c:f>${strCacheXml}</c:strRef></c:cat>
          <c:val><c:numRef><c:f>'${sheetName}'!${valRange}</c:f>${numCacheXml}</c:numRef></c:val>
        </c:ser>
        <c:axId val="11111111"/>
        <c:axId val="22222222"/>
      </c:barChart>
      <c:catAx>
        <c:axId val="11111111"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="b"/>
        <c:tickLblPos val="nextTo"/>
        <c:crossAx val="22222222"/>
        <c:crosses val="autoZero"/>
        <c:auto val="1"/>
        <c:lblAlgn val="ctr"/>
        <c:lblOffset val="100"/>
      </c:catAx>
      <c:valAx>
        <c:axId val="22222222"/>
        <c:scaling><c:orientation val="minMax"/></c:scaling>
        <c:delete val="0"/>
        <c:axPos val="l"/>
        <c:majorGridlines/>
        <c:tickLblPos val="nextTo"/>
        <c:crossAx val="11111111"/>
        <c:crosses val="autoZero"/>
        <c:crossBetween val="between"/>
      </c:valAx>
    </c:plotArea>
    <c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend>
    <c:plotVisOnly val="1"/>
  </c:chart>
</c:chartSpace>`;
}

function buildDrawingXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  <xdr:twoCellAnchor>
    <xdr:from><xdr:col>3</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>3</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
    <xdr:to><xdr:col>9</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>19</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
    <xdr:graphicFrame macro="">
      <xdr:nvGraphicFramePr>
        <xdr:cNvPr id="2" name="Test Report Chart"/>
        <xdr:cNvGraphicFramePr/>
      </xdr:nvGraphicFramePr>
      <xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>
      <a:graphic>
        <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart">
          <c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId1"/>
        </a:graphicData>
      </a:graphic>
    </xdr:graphicFrame>
    <xdr:clientData/>
  </xdr:twoCellAnchor>
</xdr:wsDr>`;
}

async function writeWorkbook(filePath, sheets, chartConfig = null) {
  const zip = new JSZip();

  const contentTypesOverrides = [
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>`,
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>`,
    ...sheets.map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    ),
  ];
  if (chartConfig) {
    contentTypesOverrides.push(
      `<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`,
      `<Override PartName="/xl/charts/chart1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`
    );
  }

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${contentTypesOverrides.join("\n  ")}
</Types>`
  );

  zip.file(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  zip.file(
    "xl/workbook.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${sheets.map((s, i) => `<sheet name="${escXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("\n    ")}
  </sheets>
</workbook>`
  );

  zip.file(
    "xl/_rels/workbook.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join("\n  ")}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  zip.file("xl/styles.xml", buildStylesXml());
  sheets.forEach((sheet, idx) => zip.file(`xl/worksheets/sheet${idx + 1}.xml`, sheet.xml));

  if (chartConfig) {
    zip.file(
      "xl/worksheets/_rels/sheet1.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>
</Relationships>`
    );
    zip.file("xl/drawings/drawing1.xml", buildDrawingXml());
    zip.file(
      "xl/drawings/_rels/drawing1.xml.rels",
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart1.xml"/>
</Relationships>`
    );
    zip.file(
      "xl/charts/chart1.xml",
      buildBarChartXml(
        chartConfig.title,
        chartConfig.sheetName,
        chartConfig.catRange,
        chartConfig.valRange,
        chartConfig.categories,
        chartConfig.values
      )
    );
  }

  const buffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buffer);
}

// --- Merge Catalog with Real Cypress Results ---
const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
if (!fs.existsSync(rawResultsPath)) {
  throw new Error(`Chưa tìm thấy file kết quả Cypress: ${rawResultsPath}. Hãy chạy Cypress trước!`);
}
const latestRun = JSON.parse(fs.readFileSync(rawResultsPath, "utf8"));
const history = fs.existsSync(historyPath) ? JSON.parse(fs.readFileSync(historyPath, "utf8")) : [latestRun];

const executedMap = new Map();
for (const run of latestRun.runs || []) {
  for (const t of run.tests || []) {
    if (t.testCaseId) executedMap.set(t.testCaseId, { ...t, spec: run.spec });
  }
}

const executionDateStr = new Date(latestRun.finishedAt || Date.now()).toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
const envStr = `${latestRun.baseUrl || "http://localhost:3000"} | ${latestRun.browser || "Electron"} | Cypress ${latestRun.cypressVersion || ""}`.trim();

const bugsBySprint = {};
const enriched = catalog.map((item) => {
  const exec = executedMap.get(item.testCaseId);
  if (!item.automatable) {
    return {
      ...item,
      status: item.manualStatus || "Not Run",
      actualResult: item.manualActualResult || "Chưa thực thi kiểm thử tự động.",
      executionDate: executionDateStr,
      evidence: item.manualEvidence || "N/A",
      bugId: "",
    };
  }
  if (!exec) {
    return {
      ...item,
      status: "Not Run",
      actualResult: "Chưa thực thi trong phiên chạy Cypress gần nhất.",
      executionDate: "",
      evidence: "",
      bugId: "",
    };
  }
  if (exec.state === "passed") {
    return {
      ...item,
      status: "Pass",
      actualResult: `Thực thi thành công bằng Cypress trong ${(exec.durationMs / 1000).toFixed(2)}s; tất cả điều kiện kiểm thử đạt kỳ vọng.`,
      executionDate: executionDateStr,
      evidence: `${exec.spec} (${exec.durationMs}ms) [${latestRun.runId}]`,
      bugId: "",
    };
  }
  if (exec.state === "failed") {
    const sprintNum = item.sprint.replace("Sprint ", "");
    bugsBySprint[item.sprint] = (bugsBySprint[item.sprint] || 0) + 1;
    const bugId = `BUG-S${sprintNum}-${item.functionId}-${String(bugsBySprint[item.sprint]).padStart(2, "0")}`;
    const errText = (exec.displayError || "Test failed").trim().slice(0, 1200);
    const evidence = exec.screenshots?.length
      ? `${exec.spec} | Screenshot: ${exec.screenshots.join(", ")}`
      : `${exec.spec} [${latestRun.runId}]`;
    return {
      ...item,
      status: "Fail",
      actualResult: `THẤT BẠI (${(exec.durationMs / 1000).toFixed(2)}s): ${errText}`,
      executionDate: executionDateStr,
      evidence,
      bugId,
    };
  }
  return {
    ...item,
    status: exec.state === "pending" ? "Blocked" : "Not Run",
    actualResult: `Cypress state: ${exec.state}`,
    executionDate: executionDateStr,
    evidence: `${exec.spec} [${latestRun.runId}]`,
    bugId: "",
  };
});

// 19 cột chi tiết chuẩn khớp Test Plan v1.1 (cột Status là cột O - chỉ số 14)
const TC_HEADERS = [
  "Test Case ID",
  "Function ID (Test Plan)",
  "Sprint",
  "Module",
  "Jira Issue",
  "Test Type (FE/BE)",
  "Test Level (Test Plan 3.1)",
  "Test Scenario",
  "Test Description",
  "Preconditions",
  "Test Steps",
  "Test Data",
  "Expected Result",
  "Actual Result",
  "Status",
  "Priority",
  "Execution Date",
  "Evidence",
  "Bug ID",
];
const TC_WIDTHS = [18, 12, 11, 26, 20, 12, 22, 34, 38, 26, 40, 26, 36, 40, 12, 11, 19, 34, 18];

function buildTestCaseRows(items) {
  const rows = [{ cells: TC_HEADERS.map((h) => ({ value: h, style: 1 })), height: 30 }];
  for (const tc of items) {
    rows.push([
      { value: tc.testCaseId, style: 11 },
      { value: tc.functionId, style: 11 },
      { value: tc.sprint, style: 11 },
      { value: tc.module, style: 3 },
      { value: tc.jiraIssue, style: 3 },
      { value: tc.testType, style: 11 },
      { value: tc.testLevel || "Functional", style: 3 },
      { value: tc.testScenario, style: 3 },
      { value: tc.testDescription, style: 3 },
      { value: tc.preconditions, style: 3 },
      { value: tc.testSteps, style: 3 },
      { value: tc.testData, style: 3 },
      { value: tc.expectedResult, style: 3 },
      { value: tc.actualResult, style: 3 },
      { value: tc.status, style: statusStyle(tc.status) },
      { value: tc.priority, style: 11 },
      { value: tc.executionDate, style: 11 },
      { value: tc.evidence, style: 3 },
      { value: tc.bugId, style: 11 },
    ]);
  }
  return rows;
}

const BUG_HEADERS = [
  "Bug ID",
  "Function ID",
  "Sprint",
  "Module",
  "Related Test Case ID",
  "Bug Title",
  "Description",
  "Steps to Reproduce",
  "Expected Result",
  "Actual Result",
  "Severity",
  "Priority",
  "Status",
  "Screenshot/Evidence",
];
const BUG_WIDTHS = [18, 12, 11, 24, 18, 34, 38, 40, 34, 40, 12, 12, 12, 36];

const HIST_HEADERS = [
  "Run ID",
  "Execution Time",
  "Sprint",
  "Environment",
  "Browser",
  "Total Executed",
  "Pass",
  "Fail",
  "Errors / Evidence",
];
const HIST_WIDTHS = [20, 22, 12, 30, 20, 14, 10, 10, 48];

fs.mkdirSync(excelDir, { recursive: true });
const reportSummary = [];

for (const sprintName of Object.keys(SPRINT_INFO)) {
  const info = SPRINT_INFO[sprintName];
  const sprintItems = enriched.filter((c) => c.sprint === sprintName);
  const feItems = sprintItems.filter((c) => c.testType === "FE");
  const beItems = sprintItems.filter((c) => c.testType === "BE");
  const bugs = sprintItems.filter((c) => c.status === "Fail");

  const total = sprintItems.length;
  const passCount = sprintItems.filter((c) => c.status === "Pass").length;
  const failCount = sprintItems.filter((c) => c.status === "Fail").length;
  const blockedCount = sprintItems.filter((c) => c.status === "Blocked").length;
  const notRunCount = sprintItems.filter((c) => c.status === "Not Run").length;
  const passRate = total ? passCount / total : 0;
  const failRate = total ? failCount / total : 0;
  const executedCount = passCount + failCount;
  const thresholdLabel = executedCount === 0 ? "N/A" : passRate >= 0.8 ? "Đạt (>= 80%)" : "Chưa đạt (< 80%)";

  // Sheet 1: Test Report (khớp Test Plan v1.1 + có công thức tự tính tổng & phân rã theo FC01-FC16)
  // Lưu ý: Status ở sheet Frontend/Backend Test Cases nằm ở cột O!
  const reportRows = [
    { cells: [{ value: `TEST REPORT — ${info.title.toUpperCase()}`, style: 2 }, { value: "", style: 2 }, { value: "", style: 2 }], height: 32 },
    { cells: [{ value: "Dự án: DTU Academic Assistant (CMU-SE 450 - C1SE.82) | Đối chiếu: C1SE82_DTU_Academic_Assistant_Test_Plan_v1.1.docx", style: 12 }, { value: "", style: 12 }, { value: "", style: 12 }], height: 22 },
    { cells: [{ value: "", style: 0 }], height: 10 },
    { cells: [{ value: "Chỉ số Test Report", style: 1 }, { value: "Giá trị", style: 1 }, { value: "Ghi chú / Đối chiếu Test Plan v1.1", style: 1 }], height: 26 },
    [
      { value: "Tổng số Test Case", style: 4 },
      { formula: "COUNTA('Frontend Test Cases'!A2:A500)+COUNTA('Backend Test Cases'!A2:A500)", value: total, style: 9 },
      { value: `FE: ${feItems.length} | BE: ${beItems.length}`, style: 3 },
    ],
    [
      { value: "Tổng số Pass", style: 5 },
      { formula: `COUNTIF('Frontend Test Cases'!O2:O500,"Pass")+COUNTIF('Backend Test Cases'!O2:O500,"Pass")`, value: passCount, style: 9 },
      { value: "Đạt điều kiện Pass mục 3.4 Test Plan", style: 3 },
    ],
    [
      { value: "Tổng số Fail", style: 6 },
      { formula: `COUNTIF('Frontend Test Cases'!O2:O500,"Fail")+COUNTIF('Backend Test Cases'!O2:O500,"Fail")`, value: failCount, style: 9 },
      { value: failCount > 0 ? "Xem chi tiết lỗi và bằng chứng tại sheet Bug Report" : "Không có lỗi Fail", style: 3 },
    ],
    [
      { value: "Tổng số Blocked", style: 7 },
      { formula: `COUNTIF('Frontend Test Cases'!O2:O500,"Blocked")+COUNTIF('Backend Test Cases'!O2:O500,"Blocked")`, value: blockedCount, style: 9 },
      { value: blockedCount > 0 ? "Bị chặn do dịch vụ ngoài (Google OAuth thật)" : "Không có ca Blocked", style: 3 },
    ],
    [
      { value: "Tổng số Not Run", style: 8 },
      { formula: `COUNTIF('Frontend Test Cases'!O2:O500,"Not Run")+COUNTIF('Backend Test Cases'!O2:O500,"Not Run")`, value: notRunCount, style: 9 },
      { value: notRunCount > 0 ? "Hạng mục tài liệu/vận hành ngoài phạm vi Cypress" : "Đã thực thi hết ca tự động", style: 3 },
    ],
    [
      { value: "Pass Rate", style: 4 },
      { formula: "IF(B5=0,0,B6/B5)", value: passRate, style: 10 },
      { value: "Tỷ lệ Pass trên tổng số Test Case", style: 3 },
    ],
    [
      { value: "Fail Rate", style: 4 },
      { formula: "IF(B5=0,0,B7/B5)", value: failRate, style: 10 },
      { value: "Tỷ lệ Fail trên tổng số Test Case", style: 3 },
    ],
    [
      { value: "Đánh giá ngưỡng nghiệm thu (>= 80%)", style: 4 },
      {
        formula: `IF((B6+B7)=0,"N/A",IF(B10>=0.8,"Đạt (>= 80%)","Chưa đạt (< 80%)"))`,
        value: thresholdLabel,
        resultType: "str",
        style: statusStyle(thresholdLabel),
      },
      { value: "Ngưỡng Acceptance Thresholds mục 3.1.5 Test Plan", style: 3 },
    ],
    [{ value: "Lịch trình Sprint (Table 10)", style: 4 }, { value: info.dates, style: 3 }, { value: info.owner, style: 3 }],
    [{ value: "Người kiểm thử / Mentor duyệt", style: 4 }, { value: "Duyen Pham Hoang Duyen", style: 3 }, { value: "Mentor: MSc. Trung Dang Ngoc | SM: Minh Tran Cong", style: 3 }],
    [{ value: "Ngày kiểm thử", style: 4 }, { value: executionDateStr, style: 3 }, { value: `Run ID: ${latestRun.runId}`, style: 3 }],
    [{ value: "Môi trường kiểm thử", style: 4 }, { value: envStr, style: 3 }, { value: "CSDL tạm cô lập + Mock SMTP (mục 1.2 Test Plan)", style: 3 }],
    [{ value: "Phạm vi chức năng (Table 2)", style: 4 }, { value: info.scope, style: 3 }, { value: "", style: 3 }],
    { cells: [{ value: "", style: 0 }], height: 12 },
    // Bảng tổng hợp chi tiết theo Function ID (FC01-FC16) của Sprint này
    { cells: [{ value: "PHÂN RÃ KẾT QUẢ THEO FUNCTION ID (TEST PLAN TABLE 2)", style: 12 }, { value: "", style: 12 }, { value: "", style: 12 }, { value: "", style: 12 }, { value: "", style: 12 }, { value: "", style: 12 }, { value: "", style: 12 }], height: 24 },
    {
      cells: [
        { value: "Function ID", style: 1 },
        { value: "Tên chức năng (Test Plan Table 2)", style: 1 },
        { value: "Tổng TC", style: 1 },
        { value: "Pass", style: 1 },
        { value: "Fail", style: 1 },
        { value: "Blocked", style: 1 },
        { value: "Not Run", style: 1 },
      ],
      height: 26,
    },
  ];

  const sprintFcs = [...new Set(sprintItems.map((i) => i.functionId))].sort();
  for (const fc of sprintFcs) {
    const fcItems = sprintItems.filter((i) => i.functionId === fc);
    const fcTotal = fcItems.length;
    const fcPass = fcItems.filter((i) => i.status === "Pass").length;
    const fcFail = fcItems.filter((i) => i.status === "Fail").length;
    const fcBlocked = fcItems.filter((i) => i.status === "Blocked").length;
    const fcNotRun = fcItems.filter((i) => i.status === "Not Run").length;
    reportRows.push([
      { value: fc, style: 11 },
      { value: FC_NAMES[fc] || fc, style: 3 },
      { formula: `COUNTIF('Frontend Test Cases'!B2:B500,"${fc}")+COUNTIF('Backend Test Cases'!B2:B500,"${fc}")`, value: fcTotal, style: 9 },
      { formula: `COUNTIFS('Frontend Test Cases'!B2:B500,"${fc}",'Frontend Test Cases'!O2:O500,"Pass")+COUNTIFS('Backend Test Cases'!B2:B500,"${fc}",'Backend Test Cases'!O2:O500,"Pass")`, value: fcPass, style: fcPass > 0 ? 5 : 9 },
      { formula: `COUNTIFS('Frontend Test Cases'!B2:B500,"${fc}",'Frontend Test Cases'!O2:O500,"Fail")+COUNTIFS('Backend Test Cases'!B2:B500,"${fc}",'Backend Test Cases'!O2:O500,"Fail")`, value: fcFail, style: fcFail > 0 ? 6 : 9 },
      { formula: `COUNTIFS('Frontend Test Cases'!B2:B500,"${fc}",'Frontend Test Cases'!O2:O500,"Blocked")+COUNTIFS('Backend Test Cases'!B2:B500,"${fc}",'Backend Test Cases'!O2:O500,"Blocked")`, value: fcBlocked, style: fcBlocked > 0 ? 7 : 9 },
      { formula: `COUNTIFS('Frontend Test Cases'!B2:B500,"${fc}",'Frontend Test Cases'!O2:O500,"Not Run")+COUNTIFS('Backend Test Cases'!B2:B500,"${fc}",'Backend Test Cases'!O2:O500,"Not Run")`, value: fcNotRun, style: fcNotRun > 0 ? 8 : 9 },
    ]);
  }

  const feRows = buildTestCaseRows(feItems);
  const beRows = buildTestCaseRows(beItems);

  const bugRows = [{ cells: BUG_HEADERS.map((h) => ({ value: h, style: 1 })), height: 28 }];
  for (const b of bugs) {
    bugRows.push([
      { value: b.bugId, style: 6 },
      { value: b.functionId, style: 11 },
      { value: b.sprint, style: 11 },
      { value: b.module, style: 3 },
      { value: b.testCaseId, style: 11 },
      { value: `[${b.functionId}] ${b.testScenario}`, style: 3 },
      { value: b.testDescription, style: 3 },
      { value: b.testSteps, style: 3 },
      { value: b.expectedResult, style: 3 },
      { value: b.actualResult, style: 3 },
      { value: b.priority === "Critical" ? "High" : "Medium", style: 11 },
      { value: b.priority, style: 11 },
      { value: "Open", style: 6 },
      { value: b.evidence, style: 3 },
    ]);
  }

  const histRows = [{ cells: HIST_HEADERS.map((h) => ({ value: h, style: 1 })), height: 28 }];
  const sprintIds = new Set(sprintItems.map((i) => i.testCaseId));
  for (const hRun of history) {
    const matched = [];
    for (const r of hRun.runs || []) {
      for (const t of r.tests || []) {
        if (t.testCaseId && sprintIds.has(t.testCaseId)) matched.push({ ...t, spec: r.spec });
      }
    }
    if (matched.length === 0 && history.length > 1 && hRun.runId !== latestRun.runId) {
      // Giữ lịch sử cũ các lần chạy trước kể cả khi dùng định dạng ID cũ trước khi chuẩn hóa FC
      const oldPrefix = `S${sprintName.replace("Sprint ", "")}-`;
      for (const r of hRun.runs || []) {
        for (const t of r.tests || []) {
          if (t.testCaseId && t.testCaseId.startsWith(oldPrefix)) matched.push({ ...t, spec: r.spec });
        }
      }
    }
    const hPass = matched.filter((t) => t.state === "passed").length;
    const hFail = matched.filter((t) => t.state === "failed").length;
    const errNotes = matched
      .filter((t) => t.state === "failed")
      .map((t) => `${t.testCaseId}: ${(t.displayError || "").split("\n")[0]}`)
      .join(" | ");
    const note =
      matched.length === 0
        ? "Không có test case Cypress tự động trong Sprint này (hạng mục tài liệu/thủ công)."
        : errNotes || `Toàn bộ ${matched.length} ca tự động chạy xong. Spec: ${[...new Set(matched.map((m) => m.spec))].join(", ")}`;
    histRows.push([
      { value: hRun.runId || "RUN", style: 11 },
      { value: new Date(hRun.finishedAt || Date.now()).toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }), style: 11 },
      { value: sprintName, style: 11 },
      { value: hRun.baseUrl || "http://localhost:3000", style: 3 },
      { value: hRun.browser || "Electron", style: 11 },
      { value: matched.length, style: 9 },
      { value: hPass, style: hPass > 0 ? 5 : 9 },
      { value: hFail, style: hFail > 0 ? 6 : 9 },
      { value: note, style: 3 },
    ]);
  }

  const outFile = path.join(excelDir, info.file);
  await writeWorkbook(
    outFile,
    [
      {
        name: "Test Report",
        xml: buildWorksheetXml({
          rows: reportRows,
          colWidths: [28, 34, 48, 12, 12, 12, 12, 12, 12, 12],
          freezeRow: 4,
          merges: ["A1:C1", "A2:C2", "A19:G19"],
          hasDrawing: true,
        }),
      },
      {
        name: "Frontend Test Cases",
        xml: buildWorksheetXml({
          rows: feRows,
          colWidths: TC_WIDTHS,
          freezeRow: 1,
          autoFilterRef: `A1:S${Math.max(1, feRows.length)}`,
        }),
      },
      {
        name: "Backend Test Cases",
        xml: buildWorksheetXml({
          rows: beRows,
          colWidths: TC_WIDTHS,
          freezeRow: 1,
          autoFilterRef: `A1:S${Math.max(1, beRows.length)}`,
        }),
      },
      {
        name: "Bug Report",
        xml: buildWorksheetXml({
          rows: bugRows,
          colWidths: BUG_WIDTHS,
          freezeRow: 1,
          autoFilterRef: `A1:N${Math.max(1, bugRows.length)}`,
        }),
      },
      {
        name: "Test Execution History",
        xml: buildWorksheetXml({
          rows: histRows,
          colWidths: HIST_WIDTHS,
          freezeRow: 1,
          autoFilterRef: `A1:I${Math.max(1, histRows.length)}`,
        }),
      },
    ],
    {
      title: `Test Report — ${sprintName}`,
      sheetName: "Test Report",
      catRange: "$A$6:$A$9",
      valRange: "$B$6:$B$9",
      categories: ["Pass", "Fail", "Blocked", "Not Run"],
      values: [passCount, failCount, blockedCount, notRunCount],
    }
  );

  reportSummary.push({
    sprint: sprintName,
    file: path.relative(root, outFile).replace(/\\/g, "/"),
    fe: feItems.length,
    be: beItems.length,
    total,
    pass: passCount,
    fail: failCount,
    blocked: blockedCount,
    notRun: notRunCount,
  });
}

// --- Generate Manual_Automation_Comparison.xlsx (khớp ID FC01-FC16) ---
const compHeaders = [
  "Sprint",
  "Function ID",
  "Module",
  "Test Case ID",
  "Expected Result",
  "Manual Result",
  "Automation Result",
  "Comparison",
  "Notes",
];
const compWidths = [12, 12, 26, 18, 42, 18, 18, 16, 44];
const compRows = [{ cells: compHeaders.map((h) => ({ value: h, style: 1 })), height: 28 }];

enriched.forEach((tc, idx) => {
  const r = idx + 2;
  const formula = `IF(OR(TRIM(F${r})="",TRIM(G${r})=""),"Pending",IF(UPPER(TRIM(F${r}))=UPPER(TRIM(G${r})),"Match","Mismatch"))`;
  compRows.push([
    { value: tc.sprint, style: 11 },
    { value: tc.functionId, style: 11 },
    { value: tc.module, style: 3 },
    { value: tc.testCaseId, style: 11 },
    { value: tc.expectedResult, style: 3 },
    { value: "", style: 11 }, // Để trống Manual Result cho người dùng tự kiểm thử thủ công và nhập
    { value: tc.status, style: statusStyle(tc.status) },
    { formula, value: "Pending", resultType: "str", style: 7 },
    { value: tc.actualResult, style: 3 },
  ]);
});

const compSummaryRows = [
  { cells: [{ value: "TỔNG HỢP ĐỐI CHIẾU KIỂM THỬ THỦ CÔNG & TỰ ĐỘNG (TEST PLAN v1.1)", style: 2 }, { value: "", style: 2 }], height: 30 },
  { cells: [{ value: "Hướng dẫn: Nhập Pass / Fail / Blocked vào cột 'Manual Result' (cột F); cột 'Comparison' (cột H) sẽ tự động cập nhật Match / Mismatch / Pending.", style: 12 }, { value: "", style: 12 }], height: 28 },
  { cells: [{ value: "", style: 0 }], height: 10 },
  { cells: [{ value: "Trạng thái đối chiếu", style: 1 }, { value: "Số lượng", style: 1 }], height: 26 },
  [{ value: "Tổng số Test Case", style: 4 }, { formula: "COUNTA('Manual vs Automation'!D2:D500)", value: enriched.length, style: 9 }],
  [{ value: "Match (Khớp kết quả)", style: 5 }, { formula: `COUNTIF('Manual vs Automation'!H2:H500,"Match")`, value: 0, style: 9 }],
  [{ value: "Mismatch (Lệch kết quả)", style: 6 }, { formula: `COUNTIF('Manual vs Automation'!H2:H500,"Mismatch")`, value: 0, style: 9 }],
  [{ value: "Pending (Chờ nhập Manual)", style: 7 }, { formula: `COUNTIF('Manual vs Automation'!H2:H500,"Pending")`, value: enriched.length, style: 9 }],
];

const compFile = path.join(excelDir, "Manual_Automation_Comparison.xlsx");
await writeWorkbook(compFile, [
  {
    name: "Manual vs Automation",
    xml: buildWorksheetXml({
      rows: compRows,
      colWidths: compWidths,
      freezeRow: 1,
      autoFilterRef: `A1:I${compRows.length}`,
    }),
  },
  {
    name: "Comparison Summary",
    xml: buildWorksheetXml({
      rows: compSummaryRows,
      colWidths: [34, 18],
      freezeRow: 4,
      merges: ["A1:B1", "A2:B2"],
    }),
  },
]);

console.log(
  JSON.stringify(
    {
      runId: latestRun.runId,
      executionDate: executionDateStr,
      environment: envStr,
      sprints: reportSummary,
      comparisonFile: path.relative(root, compFile).replace(/\\/g, "/"),
      bugs: enriched
        .filter((c) => c.status === "Fail")
        .map((b) => ({
          bugId: b.bugId,
          functionId: b.functionId,
          testCaseId: b.testCaseId,
          sprint: b.sprint,
          module: b.module,
          actualResult: b.actualResult,
          evidence: b.evidence,
        })),
    },
    null,
    2
  )
);
