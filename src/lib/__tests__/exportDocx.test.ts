import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Packer } from "docx";
import { buildReportDoc } from "@/lib/exportDocx";
import { emptyData } from "@/lib/types";

async function xmlOf(sections: Record<string, string>) {
  const d = emptyData();
  d.report = { ...d.report, sections: { ...d.report.sections, ...sections } };
  const buf = await Packer.toBuffer(buildReportDoc(d));
  const f = join(mkdtempSync(join(tmpdir(), "docx-")), "r.docx");
  writeFileSync(f, buf);
  const xml = execFileSync("unzip", ["-p", f, "word/document.xml"]).toString("utf8").replace(/​/g, "");
  // text only, so runs split by the writer do not matter
  const text = xml.replace(/<w:p[ >][\s\S]*?<\/w:p>/g, (p) => p.replace(/<[^>]+>/g, "") + "\n");
  return { xml, text };
}

describe("buildReportDoc", () => {
  it("numbers figures and tables across the book", async () => {
    const { text } = await xmlOf({ "4.1": "[รูป: A]", "8.3": "[ตาราง: B]\n[รูป: C]" });
    expect(text).toContain("รูปที่ 1 A");
    expect(text).toContain("ตารางที่ 1 B");
    expect(text).toContain("รูปที่ 2 C");
  });
  it("writes sub-sections as Heading2 and marks empty ones", async () => {
    const { xml, text } = await xmlOf({ "4.1": "เนื้อหา" });
    const paras = xml.match(/<w:p>[\s\S]*?<\/w:p>/g) ?? [];
    const h = paras.filter((p) => p.replace(/<[^>]+>/g, "").includes("4.1 ภาพรวมและความสำคัญของโครงการ"));
    expect(h.some((p) => p.includes('w:val="Heading2"'))).toBe(true);
    expect(text).toContain("(ยังไม่ได้กรอกข้อมูล)");
  });
  it("uses a two-level TOC and omits an empty appendix", async () => {
    const { xml, text } = await xmlOf({});
    expect(xml).toContain("\\o &quot;1-2&quot;");
    expect(text).not.toContain("ภาคผนวก");
  });
  it("prints a filled appendix", async () => {
    const { text } = await xmlOf({ "ก": "แบบ SLD" });
    expect(text).toContain("ภาคผนวก");
    expect(text).toContain("แบบ SLD");
  });
});
