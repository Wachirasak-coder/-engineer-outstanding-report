import {
  AlignmentType, BorderStyle, Document, Footer, HeadingLevel, IRunOptions, LineRuleType, Packer,
  PageNumber, PageOrientation, Paragraph, ShadingType, Table, TableCell, TableOfContents,
  TableLayoutType, TableRow, TextRun, VerticalAlign, WidthType,
} from "docx";
import { saveAs } from "file-saver";
import { AppData, WORK_SCOPES, durationText, thaiDate, TEI_2564 } from "./types";
import { APPENDIX, OUTLINE } from "./outline";
import { FIG_RE, LEGACY_PLACEHOLDER_RE, TABLE_RE } from "./pages";

/** ฟอนต์ไทย: ต้องกำหนด cs (Complex Script) ทุกครั้ง ไม่เช่นนั้น Word จะใช้ฟอนต์อื่นกับภาษาไทย */
const FONT_NAME = "TH Sarabun New";
const F = { name: FONT_NAME, ascii: FONT_NAME, hAnsi: FONT_NAME, cs: FONT_NAME, eastAsia: FONT_NAME };
const LINE = { line: 276, lineRule: LineRuleType.AUTO }; // 1.15 เท่า: สระบน/ล่างไม่ถูกตัด

/** แทรก Zero-Width Space ระหว่างคำไทย ให้ Word ตัดบรรทัดได้เต็มบรรทัด */
function zw(text: string): string {
  try {
    const Seg = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
    if (!Seg) return text;
    const seg = new Seg("th", { granularity: "word" });
    const out: string[] = [];
    let prevThai = false;
    for (const s of seg.segment(text)) {
      const isThai = /[฀-๿]/.test(s.segment);
      if (isThai && prevThai) out.push("​");
      out.push(s.segment);
      prevThai = isThai;
    }
    return out.join("");
  } catch {
    return text;
  }
}

/** pt → half-points */
const pt = (n: number) => n * 2;

function run(text: string, o: Partial<IRunOptions> & { size?: number } = {}) {
  const size = pt(o.size ?? 16);
  return new TextRun({
    ...o,
    text: zw(text),
    font: F,
    size,
    sizeComplexScript: size,
    boldComplexScript: o.bold,
    language: { value: "en-US", bidirectional: "th-TH" },
  } as IRunOptions);
}

function para(text: string, o: { size?: number; bold?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; indent?: boolean; after?: number; before?: number } = {}) {
  return new Paragraph({
    alignment: o.align ?? AlignmentType.LEFT,
    spacing: { ...LINE, after: o.after ?? 80, before: o.before ?? 0 },
    indent: o.indent ? { firstLine: 720 } : undefined,
    children: [run(text, { size: o.size, bold: o.bold })],
  });
}

type Block = Paragraph | Table;
/** Running figure/table numbers across the whole report */
type Counter = { fig: number; tab: number };

const AQUA = "85C4CC";
const CONTENT_W = 11906 - 1700 - 1440;

function caption(text: string) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { ...LINE, before: 60, after: 160 },
    children: [run(text, { size: 16, bold: true })],
  });
}

function figureBlock(n: number, cap: string): Block[] {
  const b = { style: BorderStyle.DASHED, size: 8, color: "68B0B9", space: 6 };
  const box = new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext: true,
    spacing: { ...LINE, before: 200, after: 0 },
    border: { top: b, bottom: b, left: b, right: b },
    shading: { type: ShadingType.CLEAR, color: "auto", fill: "F0F8F9" },
    children: [new TextRun({ break: 3 }), run(`[ วางรูปที่ ${n} ที่นี่ ]`, { size: 14, color: "2F6F78" }), new TextRun({ break: 3 })],
  });
  return [box, caption(`รูปที่ ${n} ${cap}`)];
}

function tableBlock(n: number, cap: string): Block[] {
  const border = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const w = Math.floor(CONTENT_W / 4);
  const cell = (head: boolean) =>
    new TableCell({
      borders,
      width: { size: w, type: WidthType.DXA },
      shading: head ? { type: ShadingType.CLEAR, color: "auto", fill: AQUA } : undefined,
      children: [new Paragraph({ spacing: LINE, children: [run("", { size: 15, bold: head })] })],
    });
  const cap1 = new Paragraph({
    alignment: AlignmentType.LEFT,
    keepNext: true,
    spacing: { ...LINE, before: 200, after: 60 },
    children: [run(`ตารางที่ ${n} ${cap}`, { size: 16, bold: true })],
  });
  const table = new Table({
    width: { size: w * 4, type: WidthType.DXA },
    columnWidths: [w, w, w, w],
    layout: TableLayoutType.FIXED,
    rows: [0, 1, 2, 3].map((i) => new TableRow({ tableHeader: i === 0, children: [0, 1, 2, 3].map(() => cell(i === 0)) })),
  });
  return [cap1, table, para("", { after: 120 })];
}

function bodyParagraphs(text: string, c: Counter): Block[] {
  const lines = (text || "").split(/\r?\n/);
  const out: Block[] = [];
  for (const l of lines) {
    if (!l.trim()) continue;
    const fig = l.match(FIG_RE);
    const tab = l.match(TABLE_RE);
    if (fig) out.push(...figureBlock(++c.fig, fig[1].trim() || "ระบุคำบรรยาย"));
    else if (tab) out.push(...tableBlock(++c.tab, tab[1].trim() || "ระบุคำบรรยาย"));
    else if (LEGACY_PLACEHOLDER_RE.test(l)) out.push(...figureBlock(++c.fig, "ระบุคำบรรยาย"));
    else out.push(para(l, { indent: !/^\s*(\d+[\.\)]|[-•])/.test(l) }));
  }
  if (!out.length) out.push(para("(ยังไม่ได้กรอกข้อมูล)", { size: 16 }));
  return out;
}

const defaultStyles = {
  default: {
    document: { run: { font: F, size: pt(16), sizeComplexScript: pt(16) }, paragraph: { spacing: LINE } },
    heading1: {
      run: { font: F, size: pt(18), sizeComplexScript: pt(18), bold: true, boldComplexScript: true, color: "0F172A" },
      paragraph: { spacing: { ...LINE, before: 120, after: 200 } },
    },
    heading2: {
      run: { font: F, size: pt(16), sizeComplexScript: pt(16), bold: true, boldComplexScript: true, color: "0F172A" },
      paragraph: { spacing: { ...LINE, before: 240, after: 120 }, keepNext: true },
    },
  },
};

const footer = () =>
  new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ children: [PageNumber.CURRENT], font: F, size: pt(14), sizeComplexScript: pt(14) })],
      }),
    ],
  });

const safeName = (s: string) => (s || "ไม่ระบุชื่อ").replace(/[\\/:*?"<>|]/g, "").trim();

/* ======================= บัญชีแสดงปริมาณและคุณภาพผลงาน ======================= */
export async function exportLogbook(d: AppData) {
  const { profile, logbook } = d;
  const border = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const cellP = (t: string, o: { bold?: boolean; center?: boolean; size?: number } = {}) =>
    t.split("\n").map(
      (line) =>
        new Paragraph({
          alignment: o.center ? AlignmentType.CENTER : AlignmentType.LEFT,
          spacing: { line: 240, lineRule: LineRuleType.AUTO },
          children: [run(line, { bold: o.bold, size: o.size ?? 15 })],
        }),
    );
  // widths (dxa) รวม ~ 15,398 (A4 แนวนอน ขอบ 0.5")
  const W = [600, 3000, 1500, 900, 900, 900, 900, 2800, 1900, 1998];
  const cell = (t: string, i: number, o: { bold?: boolean; center?: boolean; rowSpan?: number; columnSpan?: number; shade?: boolean } = {}) =>
    new TableCell({
      borders,
      rowSpan: o.rowSpan,
      columnSpan: o.columnSpan,
      verticalAlign: VerticalAlign.CENTER,
      width: { size: o.columnSpan ? W.slice(i, i + o.columnSpan).reduce((a, b) => a + b, 0) : W[i], type: WidthType.DXA },
      shading: o.shade ? { type: ShadingType.CLEAR, color: "auto", fill: "E6F3F5" } : undefined,
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      children: cellP(t, { bold: o.bold, center: o.center, size: o.bold ? 16 : 15 }),
    });

  const head1 = new TableRow({
    tableHeader: true,
    children: [
      cell("ลำดับที่", 0, { bold: true, center: true, rowSpan: 2, shade: true }),
      cell("ชื่อโครงการ / สถานที่ตั้ง / เจ้าของโครงการ", 1, { bold: true, center: true, rowSpan: 2, shade: true }),
      cell("ระยะเวลาปฏิบัติงาน", 2, { bold: true, center: true, rowSpan: 2, shade: true }),
      cell("ลักษณะงานที่ปฏิบัติ", 3, { bold: true, center: true, columnSpan: 4, shade: true }),
      cell("ขอบเขตและรายละเอียดทางเทคนิค", 7, { bold: true, center: true, rowSpan: 2, shade: true }),
      cell("ตำแหน่งและหน้าที่ความรับผิดชอบ", 8, { bold: true, center: true, rowSpan: 2, shade: true }),
      cell("ผู้รับรองผลงาน", 9, { bold: true, center: true, rowSpan: 2, shade: true }),
    ],
  });
  const head2 = new TableRow({
    tableHeader: true,
    children: ["ออกแบบ\nและคำนวณ", "ควบคุม\nการสร้าง\nหรือผลิต", "พิจารณา\nตรวจสอบ", "อำนวย\nการใช้"].map((t, k) =>
      cell(t, 3 + k, { bold: true, center: true, shade: true }),
    ),
  });
  const rows = logbook.map(
    (x, i) =>
      new TableRow({
        cantSplit: true,
        children: [
          cell(String(i + 1) + (x.is_featured ? "\n(ดีเด่น)" : ""), 0, { center: true }),
          cell([x.project_name, x.location && `สถานที่: ${x.location}`, x.project_owner && `เจ้าของ: ${x.project_owner}`].filter(Boolean).join("\n"), 1),
          cell(`${thaiDate(x.start_date)}\nถึง ${thaiDate(x.end_date)}\n(${durationText(x.start_date, x.end_date) || "-"})`, 2, { center: true }),
          ...WORK_SCOPES.map((s, k) => cell(x.work_scopes.includes(s) ? "☑" : "☐", 3 + k, { center: true })),
          cell(x.technical_specs || "-", 7),
          cell(x.role_position || "-", 8),
          cell([x.certifier_name, x.certifier_license, x.cert_date && `วันที่ ${thaiDate(x.cert_date)}`].filter(Boolean).join("\n") || "-", 9),
        ],
      }),
  );

  const sig = (label: string, name: string, extra: string) =>
    new TableCell({
      borders: { top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }, right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" } },
      width: { size: 7699, type: WidthType.DXA },
      children: [
        para("ลงชื่อ ...................................................... " + label, { align: AlignmentType.CENTER, size: 16, before: 400 }),
        para(`( ${name || "......................................................"} )`, { align: AlignmentType.CENTER, size: 16 }),
        para(extra, { align: AlignmentType.CENTER, size: 16 }),
        para("วันที่ ........ / ........ / ........", { align: AlignmentType.CENTER, size: 16 }),
      ],
    });

  const doc = new Document({
    creator: profile.full_name || "Engineer",
    title: "บัญชีแสดงปริมาณและคุณภาพผลงาน",
    styles: defaultStyles,
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE, width: 11906, height: 16838 },
            margin: { top: 720, bottom: 720, left: 720, right: 720 },
          },
        },
        footers: { default: footer() },
        children: [
          para("บัญชีแสดงปริมาณและคุณภาพผลงาน", { align: AlignmentType.CENTER, size: 20, bold: true, after: 40 }),
          para(`ประกอบการขอเลื่อนระดับเป็น ${profile.target_level}  สาขาวิศวกรรมไฟฟ้า แขนง${profile.sub_branch}`, { align: AlignmentType.CENTER, size: 16, after: 40 }),
          para(`ชื่อผู้ขอรับใบอนุญาต ${profile.full_name || "................................"}    เลขทะเบียนสมาชิกสภาวิศวกร ${profile.license_number || "................"}    จำนวนผลงาน ${logbook.length} งาน`, { align: AlignmentType.CENTER, size: 16, after: 160 }),
          new Table({ width: { size: 15398, type: WidthType.DXA }, layout: TableLayoutType.FIXED, columnWidths: W, rows: [head1, head2, ...rows] }),
          para("ข้าพเจ้าขอรับรองว่าข้อความข้างต้นเป็นความจริงทุกประการ", { size: 16, before: 240 }),
          new Table({
            width: { size: 15398, type: WidthType.DXA },
            columnWidths: [7699, 7699],
            rows: [
              new TableRow({
                children: [
                  sig("ผู้ขอรับใบอนุญาต", profile.full_name, `เลขทะเบียน ${profile.license_number || "................"}`),
                  sig("ผู้รับรองผลงาน", "", "ระดับ/เลขทะเบียนใบอนุญาต ................................"),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  saveAs(blob, `บัญชีแสดงผลงาน_${safeName(profile.full_name)}.docx`);
}

/* ======================= รายงานผลงานวิศวกรรมดีเด่น ======================= */
export function buildReportDoc(d: AppData): Document {
  const { profile, report } = d;
  const cover: Paragraph[] = [
    para("รายงานผลงานวิศวกรรมดีเด่น", { align: AlignmentType.CENTER, size: 28, bold: true, before: 1800, after: 600 }),
    para("ชื่อโครงการ", { align: AlignmentType.CENTER, size: 18, bold: true }),
    para(report.project_title || "(ระบุชื่อโครงการ)", { align: AlignmentType.CENTER, size: 18 }),
    para(report.project_location ? `สถานที่ตั้ง/ปฏิบัติงาน ${report.project_location}` : "", { align: AlignmentType.CENTER, size: 16, after: 300 }),
    para(`ผลงานดีเด่นลำดับที่ ${report.featured_sequence || "...."} ในบัญชีแสดงปริมาณและคุณภาพผลงาน`, { align: AlignmentType.CENTER, size: 16, after: 900 }),
    para("เพื่อใช้ประกอบการพิจารณาเลื่อนระดับ", { align: AlignmentType.CENTER, size: 18, bold: true }),
    para(profile.target_level, { align: AlignmentType.CENTER, size: 18 }),
    para(`สาขาวิศวกรรมไฟฟ้า แขนง${profile.sub_branch}`, { align: AlignmentType.CENTER, size: 18, after: 900 }),
    para("โดย", { align: AlignmentType.CENTER, size: 18, bold: true }),
    para(profile.full_name || "(ชื่อ-สกุล)", { align: AlignmentType.CENTER, size: 18 }),
    para(`เลขทะเบียนสมาชิกสภาวิศวกร ${profile.license_number || "...................."}`, { align: AlignmentType.CENTER, size: 18 }),
  ];

  const sec = (id: string) => report.sections?.[id] ?? "";
  const h1 = (text: string) =>
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      pageBreakBefore: true,
      spacing: { ...LINE, after: 200 },
      children: [run(text, { size: 18, bold: true })],
    });
  const h2 = (text: string) =>
    new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(text, { size: 16, bold: true })] });

  const counter: Counter = { fig: 0, tab: 0 };
  const body: (Block | TableOfContents)[] = [];
  for (const ch of OUTLINE) {
    const own = report[ch.key] ?? "";
    if (ch.optional && !own.trim()) continue;
    body.push(h1(`${ch.no}. ${ch.title}`));
    if (ch.auto) {
      body.push(new TableOfContents("สารบัญ", { hyperlink: true, headingStyleRange: "1-2" }));
      body.push(para("หมายเหตุ: หากเลขหน้าไม่แสดง ให้คลิกขวาที่สารบัญแล้วเลือก Update Field (หรือกด F9)", { size: 14 }));
      continue;
    }
    if (!ch.subs.length) {
      body.push(...bodyParagraphs(own, counter));
      continue;
    }
    const hasTei = ch.key === "ch12_references" && ch.subs.some((s) => sec(s.id).includes(TEI_2564));
    for (const s of ch.subs) {
      let content = sec(s.id);
      if (ch.key === "ch12_references" && s.id === "12.1" && !hasTei) content = `${TEI_2564}\n${content}`;
      body.push(h2(`${s.id} ${s.title}`), ...bodyParagraphs(content, counter));
    }
  }
  const apps = APPENDIX.filter((a) => sec(a.id).trim());
  if (apps.length) {
    body.push(h1("ภาคผนวก"));
    for (const a of apps) body.push(h2(`ภาคผนวก ${a.id} ${a.title}`), ...bodyParagraphs(sec(a.id), counter));
  }

  const doc = new Document({
    creator: profile.full_name || "Engineer",
    title: "รายงานผลงานวิศวกรรมดีเด่น",
    features: { updateFields: true },
    styles: defaultStyles,
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1700, right: 1440 } } },
        children: cover,
      },
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1700, right: 1440 }, pageNumbers: { start: 1 } } },
        footers: { default: footer() },
        children: body as Paragraph[],
      },
    ],
  });
  return doc;
}

export async function exportReport(d: AppData) {
  const blob = await Packer.toBlob(buildReportDoc(d));
  saveAs(blob, `รายงานผลงานวิศวกรรมดีเด่น_${safeName(d.profile.full_name)}.docx`);
}

