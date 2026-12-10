"use client";
import { useState } from "react";
import { AppData, LogItem, MIN_WORKS, WORK_SCOPES, durationText, emptyLog, isExempt, thaiDate } from "@/lib/types";
import { LOG_GUIDE } from "@/lib/chapters";
import { sampleLogbook } from "@/lib/sample";
import Guideline from "./Guideline";

type Setter = (fn: (d: AppData) => AppData) => void;

export default function LogbookTab({ data, set }: { data: AppData; set: Setter }) {
  const list = data.logbook;
  const exempt = isExempt(data.profile.target_level);
  const [openId, setOpenId] = useState<string | null>(null);
  const count = list.length;
  const ok = count >= MIN_WORKS;
  const pct = Math.min(100, (count / MIN_WORKS) * 100);

  const setList = (fn: (l: LogItem[]) => LogItem[]) => set((d) => ({ ...d, logbook: fn(d.logbook) }));
  const add = () => {
    const x = emptyLog();
    setList((l) => [...l, x]);
    setOpenId(x.id);
  };
  const update = (id: string, patch: Partial<LogItem>) =>
    setList((l) =>
      l.map((x) => {
        if (patch.is_featured && x.id !== id) return { ...x, is_featured: false };
        return x.id === id ? { ...x, ...patch } : x;
      }),
    );
  const remove = (id: string) => {
    if (confirm("ต้องการลบผลงานนี้หรือไม่?")) setList((l) => l.filter((x) => x.id !== id));
  };
  const move = (i: number, dir: -1 | 1) =>
    setList((l) => {
      const j = i + dir;
      if (j < 0 || j >= l.length) return l;
      const c = [...l];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const loadSample = () => {
    if (list.length && !confirm("เพิ่มข้อมูลตัวอย่าง 10 งานต่อท้ายรายการเดิม?")) return;
    setList((l) => [...l, ...sampleLogbook().map((x) => (l.some((y) => y.is_featured) ? { ...x, is_featured: false } : x))]);
  };

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-base font-semibold">บัญชีแสดงปริมาณและคุณภาพผลงาน</div>
            <div className="text-sm text-ink-soft">ต้องมีอย่างน้อย {MIN_WORKS} งาน</div>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${ok ? "bg-aqua text-ink" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>
            {count} / {MIN_WORKS} งาน {ok ? "✓ ครบตามเกณฑ์" : ""}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full transition-all ${ok ? "bg-aqua" : "bg-amber-400"}`} style={{ width: `${pct}%` }} />
        </div>
        {!ok && <p className="mt-2 text-sm text-amber-700">ยังขาดอีก {MIN_WORKS - count} งาน จึงจะครบตามเกณฑ์ขั้นต่ำ</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="btn-primary" onClick={add}>+ เพิ่มประวัติผลงาน</button>
          <button className="btn-ghost" onClick={loadSample}>โหลดข้อมูลตัวอย่าง 10 งาน</button>
        </div>
      </div>

      <Guideline
        items={[
          "เรียงผลงานตามลำดับเวลา (เก่า → ใหม่) ระบบใส่ลำดับที่ให้อัตโนมัติ ใช้ปุ่ม ↑ ↓ เพื่อจัดลำดับ",
          "แต่ละงานต้องแสดงขนาดงานและข้อมูลทางเทคนิคที่วัดได้ (kV, kVA, MW, A) และบทบาทของผู้ขออย่างชัดเจน",
          "ลักษณะงานตามกฎกระทรวง: ออกแบบและคำนวณ / ควบคุมการสร้างหรือผลิต / พิจารณาตรวจสอบ / อำนวยการใช้",
          "ผู้รับรองผลงานต้องเป็นผู้ได้รับใบอนุญาตระดับไม่ต่ำกว่าระดับที่ขอเลื่อน และรู้เห็นการทำงานจริง",
          exempt ? "ระดับภาคีวิศวกรพิเศษไฟฟ้า ไม่ต้องเลือกผลงานดีเด่น" : "ทำเครื่องหมาย \"ผลงานดีเด่น\" 1 งาน เพื่อใช้จัดทำรายงานผลงานวิศวกรรมดีเด่น",
        ]}
      />

      {list.length === 0 && <div className="card p-10 text-center text-ink-soft">ยังไม่มีผลงาน กด “+ เพิ่มประวัติผลงาน” เพื่อเริ่มต้น</div>}

      <div className="space-y-3">
        {list.map((x, i) => (
          <div key={x.id} className={`card ${x.is_featured && !exempt ? "border-aqua" : ""}`}>
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-aqua-tint text-sm font-semibold text-aqua-deep">{i + 1}</div>
              <button className="min-w-0 flex-1 text-left" onClick={() => setOpenId(openId === x.id ? null : x.id)}>
                <div className="truncate font-medium">{x.project_name || <span className="text-slate-400">(ยังไม่ระบุชื่อโครงการ)</span>}</div>
                <div className="truncate text-xs text-ink-soft">
                  {thaiDate(x.start_date)} – {thaiDate(x.end_date)} {durationText(x.start_date, x.end_date) && `· ${durationText(x.start_date, x.end_date)}`} {x.work_scopes.length > 0 && `· ${x.work_scopes.join(", ")}`}
                </div>
              </button>
              {x.is_featured && !exempt && <span className="hidden rounded-full bg-aqua px-2 py-0.5 text-xs font-medium sm:inline">ผลงานดีเด่น</span>}
              <div className="flex shrink-0 gap-1">
                <button className="btn-ghost px-2 py-1" title="เลื่อนขึ้น" onClick={() => move(i, -1)} disabled={i === 0}>↑</button>
                <button className="btn-ghost px-2 py-1" title="เลื่อนลง" onClick={() => move(i, 1)} disabled={i === list.length - 1}>↓</button>
                <button className="btn-ghost px-2 py-1" onClick={() => setOpenId(openId === x.id ? null : x.id)}>{openId === x.id ? "ปิด" : "แก้ไข"}</button>
                <button className="btn-danger px-2 py-1" onClick={() => remove(x.id)}>ลบ</button>
              </div>
            </div>
            {openId === x.id && <LogForm x={x} seq={i + 1} exempt={exempt} update={(p) => update(x.id, p)} />}
          </div>
        ))}
      </div>
      {list.length > 0 && (
        <button className="btn-primary w-full py-3" onClick={add}>+ เพิ่มประวัติผลงาน</button>
      )}
    </div>
  );
}

function LogForm({ x, seq, exempt, update }: { x: LogItem; seq: number; exempt: boolean; update: (p: Partial<LogItem>) => void }) {
  const field = (k: keyof LogItem, label: string, guide?: string, ph?: string, area = false) => (
    <div className={area ? "md:col-span-2" : ""}>
      <label className="label">{label}</label>
      {area ? (
        <textarea className="input min-h-[84px]" value={x[k] as string} placeholder={ph} onChange={(e) => update({ [k]: e.target.value } as Partial<LogItem>)} />
      ) : (
        <input className="input" value={x[k] as string} placeholder={ph} onChange={(e) => update({ [k]: e.target.value } as Partial<LogItem>)} />
      )}
      {guide && <p className="hint">{guide}</p>}
    </div>
  );
  return (
    <div className="grid gap-4 border-t border-line p-4 md:grid-cols-2">
      <div className="md:col-span-2 text-sm text-ink-soft">ลำดับที่ {seq} (กำหนดอัตโนมัติ)</div>
      {field("project_name", "ชื่อโครงการ", LOG_GUIDE.project_name, "", true)}
      {field("location", "สถานที่ตั้ง", LOG_GUIDE.location)}
      {field("project_owner", "เจ้าของโครงการ", LOG_GUIDE.project_owner)}
      <div>
        <label className="label">วันเริ่มปฏิบัติงาน</label>
        <input type="date" className="input" value={x.start_date} onChange={(e) => update({ start_date: e.target.value })} />
      </div>
      <div>
        <label className="label">วันสิ้นสุด</label>
        <input type="date" className="input" value={x.end_date} onChange={(e) => update({ end_date: e.target.value })} />
        <p className="hint">{durationText(x.start_date, x.end_date) ? `ระยะเวลา: ${durationText(x.start_date, x.end_date)}` : LOG_GUIDE.dates}</p>
      </div>
      <div className="md:col-span-2">
        <label className="label">ลักษณะงานที่ปฏิบัติ</label>
        <div className="flex flex-wrap gap-2">
          {WORK_SCOPES.map((s) => {
            const on = x.work_scopes.includes(s);
            return (
              <label key={s} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${on ? "border-aqua bg-aqua-tint" : "border-line"}`}>
                <input type="checkbox" className="accent-aqua-hover" checked={on} onChange={() => update({ work_scopes: on ? x.work_scopes.filter((y) => y !== s) : [...x.work_scopes, s] })} />
                {s}
              </label>
            );
          })}
        </div>
        <p className="hint">{LOG_GUIDE.work_scopes}</p>
      </div>
      {field("technical_specs", "ขอบเขตและรายละเอียดทางเทคนิค", LOG_GUIDE.technical_specs, "เช่น ระบบ 22 kV, หม้อแปลง 2 × 2,000 kVA, MDB 3,200 A", true)}
      {field("role_position", "ตำแหน่งและหน้าที่ความรับผิดชอบ", LOG_GUIDE.role_position, "", true)}
      {field("certifier_name", "ชื่อ-สกุล ผู้รับรองผลงาน", LOG_GUIDE.certifier)}
      {field("certifier_license", "ระดับและเลขทะเบียนใบอนุญาตผู้รับรอง", "", "เช่น สามัญวิศวกรไฟฟ้า สฟ. 12345")}
      <div>
        <label className="label">วันที่รับรอง</label>
        <input type="date" className="input" value={x.cert_date} onChange={(e) => update({ cert_date: e.target.value })} />
      </div>
      <div className="flex items-end">
        <label className={`flex items-center gap-2 text-sm ${exempt ? "cursor-not-allowed text-slate-400" : "cursor-pointer"}`}>
          <input type="checkbox" className="accent-aqua-hover" disabled={exempt} checked={x.is_featured && !exempt} onChange={(e) => update({ is_featured: e.target.checked })} />
          เลือกเป็นผลงานดีเด่น (ลำดับที่ {seq})
        </label>
      </div>
      {!exempt && <p className="hint md:col-span-2">{LOG_GUIDE.is_featured}</p>}
    </div>
  );
}
