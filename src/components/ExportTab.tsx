"use client";
import { useState } from "react";
import { AppData, MIN_WORKS, isExempt } from "@/lib/types";
import { OUTLINE } from "@/lib/outline";
import { fmtPages, reportPages, TARGET_PAGES } from "@/lib/pages";
import { ExemptNotice } from "./ProfileTab";

export default function ExportTab({ data }: { data: AppData }) {
  const [busy, setBusy] = useState<string | null>(null);
  const exempt = isExempt(data.profile.target_level);
  const n = data.logbook.length;
  const r = data.report;
  const missing = OUTLINE.filter((c) => !c.optional && !c.auto).flatMap((c) =>
    c.subs.length ? c.subs.filter((s) => !(r.sections[s.id] ?? "").trim()).map((s) => s.id) : (r[c.key] ?? "").trim() ? [] : [String(c.no)],
  );
  const pages = reportPages(r);

  const run = async (kind: "log" | "rep") => {
    setBusy(kind);
    try {
      const m = await import("@/lib/exportDocx");
      if (kind === "log") await m.exportLogbook(data);
      else await m.exportReport(data);
    } catch (e) {
      alert("Export ไม่สำเร็จ: " + (e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="text-base font-semibold">Export บัญชีแสดงปริมาณและคุณภาพผลงาน (.docx)</div>
        <p className="mt-1 text-sm text-ink-soft">A4 แนวนอน · ตาราง TH Sarabun New 15–16 pt · ช่องเลือกลักษณะงาน 4 ประเภท · ช่องลงนามผู้ขอและผู้รับรอง</p>
        <div className={`mt-3 text-sm ${n >= MIN_WORKS ? "text-aqua-deep" : "text-amber-700"}`}>
          {n >= MIN_WORKS ? `✓ มีผลงาน ${n} งาน ครบตามเกณฑ์` : `⚠ มีผลงาน ${n} งาน ยังไม่ครบ ${MIN_WORKS} งาน (Export ได้แต่ยังไม่ครบเกณฑ์)`}
        </div>
        <button className="btn-primary mt-4" disabled={busy !== null || n === 0} onClick={() => run("log")}>
          {busy === "log" ? "กำลังสร้างไฟล์..." : "⬇ Export บัญชีแสดงผลงาน (.docx)"}
        </button>
      </div>

      {exempt ? (
        <ExemptNotice />
      ) : (
        <div className="card p-5">
          <div className="text-base font-semibold">Export รายงานผลงานวิศวกรรมดีเด่น (.docx)</div>
          <p className="mt-1 text-sm text-ink-soft">A4 แนวตั้ง · หัวข้อ 18/16 pt ตัวหนา เนื้อหา 16 pt · หน้าปก · สารบัญ 2 ระดับอัตโนมัติ · 12 บท 45 หัวข้อย่อย · รูป/ตารางมีเลขลำดับอัตโนมัติ</p>
          {missing.length > 0 ? (
            <div className="mt-3 text-sm text-amber-700">⚠ ยังไม่ได้กรอก {missing.length} หัวข้อ: {missing.join(", ")}</div>
          ) : (
            <div className="mt-3 text-sm text-aqua-deep">✓ กรอกครบทุกหัวข้อแล้ว</div>
          )}
          <div className={`mt-1 text-sm ${pages >= TARGET_PAGES ? "text-aqua-deep" : "text-amber-700"}`}>
            {pages >= TARGET_PAGES ? "✓" : "⚠"} ความยาวโดยประมาณ ≈ {fmtPages(pages)} หน้า (เป้าหมาย ≥ {TARGET_PAGES} หน้า ไม่รวมภาคผนวก)
          </div>
          <button className="btn-primary mt-4" disabled={busy !== null} onClick={() => run("rep")}>
            {busy === "rep" ? "กำลังสร้างไฟล์..." : "⬇ Export รายงานผลงานวิศวกรรมดีเด่น (.docx)"}
          </button>
        </div>
      )}

      <div className="guide px-4 py-3 text-sm text-ink-soft">
        ไฟล์ Word ใช้ฟอนต์ TH Sarabun New (ต้องติดตั้งฟอนต์นี้ในเครื่อง) · เมื่อเปิดไฟล์รายงาน Word อาจถามให้อัปเดตฟิลด์ ให้ตอบ “Yes” เพื่อสร้างเลขหน้าสารบัญ
      </div>
    </div>
  );
}
