"use client";
import { AppData, LEVELS, Level, SUB_BRANCHES, isExempt } from "@/lib/types";
import Guideline from "./Guideline";

export default function ProfileTab({ data, set }: { data: AppData; set: (fn: (d: AppData) => AppData) => void }) {
  const p = data.profile, r = data.report;
  const exempt = isExempt(p.target_level);
  const up = (k: keyof AppData["profile"], v: string) => set((d) => ({ ...d, profile: { ...d.profile, [k]: v } }));
  const upR = (k: "project_title" | "project_location" | "featured_sequence", v: string) => set((d) => ({ ...d, report: { ...d.report, [k]: v } }));
  const featured = data.logbook.findIndex((x) => x.is_featured);

  return (
    <div className="space-y-5">
      <Guideline
        defaultOpen
        title="แนวทางการกรอกข้อมูลผู้ขอ"
        items={[
          "กรอกชื่อ-สกุล และเลขทะเบียนสมาชิกสภาวิศวกรให้ตรงกับใบอนุญาตปัจจุบัน",
          "เลือกระดับที่ขอเลื่อน: สามัญวิศวกรไฟฟ้า / วุฒิวิศวกรไฟฟ้า ต้องจัดทำบัญชีแสดงผลงาน (≥ 10 งาน) และรายงานผลงานวิศวกรรมดีเด่น",
          "ภาคีวิศวกรพิเศษไฟฟ้า: จัดทำเฉพาะบัญชีแสดงปริมาณและคุณภาพผลงาน ไม่ต้องจัดทำคำแถลงความสามารถ/รายงานผลงานวิศวกรรมดีเด่น",
          "ชื่อโครงการเด่น ควรตรงกับงานที่ทำเครื่องหมาย \"ผลงานดีเด่น\" ในบัญชีแสดงผลงาน",
        ]}
      />
      <div className="card grid gap-4 p-5 md:grid-cols-2">
        <div>
          <label className="label">ชื่อ-สกุล ผู้ขอรับใบอนุญาต</label>
          <input className="input" value={p.full_name} onChange={(e) => up("full_name", e.target.value)} placeholder="นาย/นาง/นางสาว ชื่อ นามสกุล" />
        </div>
        <div>
          <label className="label">เลขทะเบียนสมาชิกสภาวิศวกร</label>
          <input className="input" value={p.license_number} onChange={(e) => up("license_number", e.target.value)} placeholder="เช่น ภฟ. 12345" />
        </div>
        <div>
          <label className="label">ระดับที่ขอเลื่อน</label>
          <div className="grid gap-2">
            {LEVELS.map((l) => (
              <label key={l} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${p.target_level === l ? "border-aqua bg-aqua-tint" : "border-line"}`}>
                <input type="radio" className="accent-aqua-hover" checked={p.target_level === l} onChange={() => up("target_level", l as Level)} />
                {l}
              </label>
            ))}
          </div>
        </div>
        <div>
          <label className="label">สาขา / แขนง</label>
          <div className="mb-2 rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink-soft">สาขาวิศวกรรมไฟฟ้า</div>
          <select className="input" value={p.sub_branch} onChange={(e) => up("sub_branch", e.target.value)}>
            {SUB_BRANCHES.map((s) => (
              <option key={s} value={s}>แขนง{s}</option>
            ))}
          </select>
        </div>
      </div>

      {exempt ? (
        <ExemptNotice />
      ) : (
        <div className="card grid gap-4 p-5 md:grid-cols-2">
          <div className="md:col-span-2 text-sm font-semibold text-ink">ข้อมูลปกรายงานผลงานวิศวกรรมดีเด่น</div>
          <div className="md:col-span-2">
            <label className="label">ชื่อโครงการเด่นที่นำเสนอ</label>
            <input className="input" value={r.project_title} onChange={(e) => upR("project_title", e.target.value)} placeholder="ระบุชื่อโครงการที่รับผิดชอบ" />
          </div>
          <div>
            <label className="label">สถานที่ตั้ง / สถานที่ปฏิบัติงาน</label>
            <input className="input" value={r.project_location} onChange={(e) => upR("project_location", e.target.value)} />
          </div>
          <div>
            <label className="label">ผลงานดีเด่นลำดับที่ (ในบัญชีแสดงผลงาน)</label>
            <input className="input" value={r.featured_sequence} onChange={(e) => upR("featured_sequence", e.target.value)} placeholder={featured >= 0 ? `แนะนำ: ${featured + 1}` : "เช่น 3"} />
            <p className="hint">ระบุลำดับและหน้าที่ปรากฏในบัญชีแสดงผลงาน</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function ExemptNotice() {
  return (
    <div className="guide px-4 py-3 text-sm text-ink">
      ระดับภาคีวิศวกรพิเศษไฟฟ้า: จัดทำเฉพาะบัญชีแสดงปริมาณและคุณภาพผลงาน (ไม่ต้องจัดทำคำแถลงความสามารถ/รายงานผลงานวิศวกรรมดีเด่น)
    </div>
  );
}
