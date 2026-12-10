"use client";
import { useState } from "react";
import { AppData, ChapterKey, TEI_2564, isExempt } from "@/lib/types";
import { APPENDIX, Chap, OUTLINE, Sub, chapterTarget } from "@/lib/outline";
import { REFERENCE_SNIPPETS } from "@/lib/chapters";
import { estimatePages, fmtPages, reportPages, TARGET_PAGES } from "@/lib/pages";
import Guideline from "./Guideline";
import SubEditor from "./SubEditor";
import { ExemptNotice } from "./ProfileTab";

type Active = number | "app";

export default function ReportTab({ data, set }: { data: AppData; set: (fn: (d: AppData) => AppData) => void }) {
  const [active, setActive] = useState<Active>(1);
  if (isExempt(data.profile.target_level)) return <ExemptNotice />;

  const r = data.report;
  const sec = (id: string) => r.sections[id] ?? "";
  const setSec = (id: string, v: string) =>
    set((d) => ({ ...d, report: { ...d.report, sections: { ...d.report.sections, [id]: v } } }));
  const setChap = (key: ChapterKey, v: string) => set((d) => ({ ...d, report: { ...d.report, [key]: v } }));

  const chapPages = (c: Chap) =>
    c.subs.length ? c.subs.reduce((a, s) => a + estimatePages(sec(s.id)), 0) : estimatePages(r[c.key] ?? "");
  const chapFilled = (c: Chap) => (c.subs.length ? c.subs.every((s) => sec(s.id).trim()) : !!(r[c.key] ?? "").trim());
  const total = reportPages(r);

  const ch = active === "app" ? null : OUTLINE.find((c) => c.no === active)!;
  const order: Active[] = [...OUTLINE.map((c) => c.no), "app"];
  const idx = order.indexOf(active);
  const go = (a: Active) => {
    setActive(a);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const refEditor = (s: Sub) => {
    const value = sec(s.id);
    const addRef = (snippet: string) => {
      const lines = value.split("\n").filter((l) => l.trim());
      if (lines.some((l) => l.includes(snippet))) return;
      setSec(s.id, [...lines, `${lines.length + 1}. ${snippet}`].join("\n"));
    };
    return (
      <div className="mt-3 rounded-lg border border-line p-3">
        <div className="mb-2 text-xs font-medium text-ink-soft">เพิ่มเอกสารอ้างอิงด้วยการคลิก 1 ครั้ง</div>
        <div className="flex flex-wrap gap-2">
          {REFERENCE_SNIPPETS.map((snip) => {
            const has = value.includes(snip);
            return (
              <button key={snip} onClick={() => addRef(snip)} disabled={has}
                className={`rounded-full border px-3 py-1 text-xs ${snip === TEI_2564 ? "border-aqua bg-aqua-tint font-medium" : "border-line"} ${has ? "opacity-50" : "hover:bg-aqua-tint"}`}>
                {has ? "✓ " : "+ "}{snip}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
      <aside className="card h-fit p-2 lg:sticky lg:top-28">
        <div className="px-3 py-2">
          <div className="flex items-baseline justify-between text-xs text-ink-soft">
            <span>ความยาวรวมโดยประมาณ</span>
            <span className={`font-semibold ${total >= TARGET_PAGES ? "text-aqua-deep" : "text-amber-700"}`}>
              ≈ {fmtPages(total)} / {TARGET_PAGES} หน้า
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas">
            <div className={`h-full rounded-full ${total >= TARGET_PAGES ? "bg-aqua" : "bg-amber-300"}`} style={{ width: `${Math.min(total / TARGET_PAGES, 1) * 100}%` }} />
          </div>
        </div>
        <nav className="space-y-0.5">
          {OUTLINE.map((c) => {
            const done = c.auto || chapFilled(c);
            return (
              <button key={c.key} onClick={() => go(c.no)}
                className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm ${active === c.no ? "bg-aqua-tint font-medium text-ink" : "text-ink-soft hover:bg-canvas"}`}>
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${done ? "bg-aqua text-ink" : "border border-line"}`}>
                  {done ? "✓" : c.no}
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  {c.title}{c.optional ? " (ถ้ามี)" : ""}
                  <span className="block text-[11px] font-normal text-ink-soft">
                    {c.auto ? "สร้างอัตโนมัติ" : `≈ ${fmtPages(chapPages(c))} / ${fmtPages(chapterTarget(c))} หน้า`}
                    {c.subs.length > 0 && ` · ${c.subs.length} หัวข้อย่อย`}
                  </span>
                </span>
              </button>
            );
          })}
          <button onClick={() => go("app")}
            className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-sm ${active === "app" ? "bg-aqua-tint font-medium text-ink" : "text-ink-soft hover:bg-canvas"}`}>
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-line text-[11px]">+</span>
            <span className="leading-snug">ภาคผนวก<span className="block text-[11px] text-ink-soft">ไม่นับรวมในจำนวนหน้า</span></span>
          </button>
        </nav>
      </aside>

      <section className="space-y-4">
        {ch ? (
          <>
            <div className="card p-5">
              <div className="mb-1 text-lg font-semibold">
                บทที่ {ch.no} {ch.title}
                {ch.optional && <span className="ml-2 text-sm font-normal text-ink-soft">(ถ้ามี)</span>}
              </div>
              {ch.subs.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {ch.subs.map((s) => (
                    <a key={s.id} href={`#sub-${s.id}`}
                      className={`rounded-full border px-2.5 py-0.5 text-xs ${sec(s.id).trim() ? "border-aqua bg-aqua-tint text-ink" : "border-line text-ink-soft"} hover:bg-aqua-tint`}>
                      {s.id}
                    </a>
                  ))}
                </div>
              )}
              <Guideline title="บทนี้ควรเขียนอะไร" items={ch.guide} example={ch.subs.length ? undefined : ch.example} defaultOpen={!ch.subs.length} />
              {ch.auto && (
                <div className="mt-4 rounded-lg border border-dashed border-line p-6 text-sm text-ink-soft">
                  <div className="text-center">สารบัญ สารบัญรูป และสารบัญตาราง จะถูกสร้างอัตโนมัติเมื่อ Export เป็นไฟล์ Word</div>
                  <ol className="mx-auto mt-3 max-w-lg space-y-0.5 text-left">
                    {OUTLINE.filter((c) => !c.auto).map((c) => (
                      <li key={c.key}>
                        <span className="font-medium text-ink">บทที่ {c.no} {c.title}</span>
                        {c.subs.map((s) => <div key={s.id} className="pl-5">{s.id} {s.title}</div>)}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
            {!ch.auto && ch.subs.length === 0 && (
              <SubEditor
                sub={{ id: String(ch.no), title: ch.title, targetPages: ch.targetPages ?? 0, guide: ch.guide, example: ch.example }}
                value={r[ch.key] ?? ""}
                onChange={(v) => setChap(ch.key, v)}
                minRows={10}
              />
            )}
            {ch.subs.map((s) => (
              <SubEditor key={s.id} sub={s} value={sec(s.id)} onChange={(v) => setSec(s.id, v)}>
                {s.id === "12.1" ? refEditor(s) : null}
              </SubEditor>
            ))}
          </>
        ) : (
          <>
            <div className="card p-5">
              <div className="mb-1 text-lg font-semibold">ภาคผนวก</div>
              <p className="text-sm text-ink-soft">ใส่เฉพาะหัวข้อที่มีข้อมูล หัวข้อที่เว้นว่างจะไม่ถูกพิมพ์ในไฟล์ Word และไม่นับรวมในจำนวนหน้า</p>
            </div>
            {APPENDIX.map((s) => (
              <SubEditor key={s.id} sub={s} value={sec(s.id)} onChange={(v) => setSec(s.id, v)} minRows={3} />
            ))}
          </>
        )}
        <div className="flex justify-between">
          <button className="btn-ghost" disabled={idx <= 0} onClick={() => go(order[idx - 1])}>← บทก่อนหน้า</button>
          <button className="btn-primary" disabled={idx >= order.length - 1} onClick={() => go(order[idx + 1])}>บทถัดไป →</button>
        </div>
      </section>
    </div>
  );
}
