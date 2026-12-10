"use client";
import { useRef, useState } from "react";
import { AppData, ChapterKey, PLACEHOLDER, TEI_2564, isExempt } from "@/lib/types";
import { CHAPTERS, REFERENCE_SNIPPETS } from "@/lib/chapters";
import Guideline from "./Guideline";
import { ExemptNotice } from "./ProfileTab";

export default function ReportTab({ data, set }: { data: AppData; set: (fn: (d: AppData) => AppData) => void }) {
  const [active, setActive] = useState<ChapterKey>("ch1_preface");
  const ta = useRef<HTMLTextAreaElement>(null);
  if (isExempt(data.profile.target_level)) return <ExemptNotice />;

  const ch = CHAPTERS.find((c) => c.key === active)!;
  const value = data.report[active];
  const setVal = (v: string) => set((d) => ({ ...d, report: { ...d.report, [active]: v } }));

  const insert = (text: string, ownLine = true) => {
    const el = ta.current;
    const pos = el ? el.selectionStart : value.length;
    const before = value.slice(0, pos), after = value.slice(pos);
    const pre = ownLine && before && !before.endsWith("\n") ? "\n" : "";
    const post = ownLine && !after.startsWith("\n") ? "\n" : "";
    const next = before + pre + text + post + after;
    setVal(next);
    requestAnimationFrame(() => {
      if (!el) return;
      const p = (before + pre + text + post).length;
      el.focus();
      el.setSelectionRange(p, p);
    });
  };
  const addRef = (s: string) => {
    const lines = value.split("\n").filter((l) => l.trim());
    if (lines.some((l) => l.includes(s))) return;
    setVal([...lines, `${lines.length + 1}. ${s}`].join("\n"));
  };

  const filled = (k: ChapterKey) => data.report[k].trim().length > 0;
  const required = CHAPTERS.filter((c) => !c.optional && !c.auto);
  const done = required.filter((c) => filled(c.key)).length;

  return (
    <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
      <aside className="card h-fit p-2 lg:sticky lg:top-20">
        <div className="px-3 py-2 text-xs text-ink-soft">กรอกแล้ว {done} / {required.length} หัวข้อ</div>
        <nav className="space-y-0.5">
          {CHAPTERS.map((c) => (
            <button
              key={c.key}
              onClick={() => setActive(c.key)}
              className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm ${active === c.key ? "bg-aqua-tint font-medium text-ink" : "text-ink-soft hover:bg-canvas"}`}
            >
              <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${c.auto || filled(c.key) ? "bg-aqua text-ink" : "border border-line"}`}>
                {c.auto || filled(c.key) ? "✓" : c.no}
              </span>
              <span className="leading-snug">{c.title}{c.optional ? " (ถ้ามี)" : ""}</span>
            </button>
          ))}
        </nav>
      </aside>

      <section className="space-y-4">
        <div className="card p-5">
          <div className="mb-3 text-lg font-semibold">
            {ch.no}. {ch.title}
            {ch.optional && <span className="ml-2 text-sm font-normal text-ink-soft">(ถ้ามี)</span>}
          </div>
          <Guideline items={ch.guide} example={ch.example} defaultOpen />
          {ch.auto ? (
            <div className="mt-4 rounded-lg border border-dashed border-line p-6 text-center text-sm text-ink-soft">
              สารบัญจะถูกสร้างอัตโนมัติจากหัวข้อ 1–12 เมื่อ Export เป็นไฟล์ Word
              <ol className="mx-auto mt-3 max-w-md list-decimal space-y-0.5 pl-6 text-left">
                {CHAPTERS.map((c) => (
                  <li key={c.key}>{c.title}</li>
                ))}
              </ol>
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-ghost" onClick={() => insert(PLACEHOLDER)}>+ แทรกกรอบรูปภาพ/ตารางประกอบ</button>
                {ch.key !== "ch12_references" && (
                  <button className="btn-ghost" onClick={() => insert(TEI_2564, false)}>แทรก “{TEI_2564}”</button>
                )}
                {!value.trim() && (
                  <button className="btn-ghost" onClick={() => setVal(ch.example)}>ใช้ตัวอย่างเป็นโครงร่าง</button>
                )}
              </div>
              {ch.key === "ch12_references" && (
                <div className="mt-3 rounded-lg border border-line p-3">
                  <div className="mb-2 text-xs font-medium text-ink-soft">เพิ่มเอกสารอ้างอิงด้วยการคลิก 1 ครั้ง</div>
                  <div className="flex flex-wrap gap-2">
                    {REFERENCE_SNIPPETS.map((s) => {
                      const has = value.includes(s);
                      return (
                        <button key={s} onClick={() => addRef(s)} disabled={has} className={`rounded-full border px-3 py-1 text-xs ${s === TEI_2564 ? "border-aqua bg-aqua-tint font-medium" : "border-line"} ${has ? "opacity-50" : "hover:bg-aqua-tint"}`}>
                          {has ? "✓ " : "+ "}
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <textarea
                ref={ta}
                className="input mt-3 min-h-[360px] leading-relaxed"
                value={value}
                onChange={(e) => setVal(e.target.value)}
                placeholder="พิมพ์เนื้อหา... ขึ้นบรรทัดใหม่เพื่อแยกย่อหน้า"
              />
              <div className="mt-1 flex justify-between text-xs text-ink-soft">
                <span>บรรทัด [พื้นที่แทรกรูปภาพ ...] จะแสดงเป็นกรอบสำหรับวางรูป/ตารางในไฟล์ Word</span>
                <span>{value.length.toLocaleString()} ตัวอักษร</span>
              </div>
            </>
          )}
        </div>
        <div className="flex justify-between">
          <button className="btn-ghost" disabled={ch.no === 1} onClick={() => setActive(CHAPTERS[ch.no - 2].key)}>← หัวข้อก่อนหน้า</button>
          <button className="btn-primary" disabled={ch.no === 12} onClick={() => setActive(CHAPTERS[ch.no].key)}>หัวข้อถัดไป →</button>
        </div>
      </section>
    </div>
  );
}
