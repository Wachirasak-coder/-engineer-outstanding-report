"use client";
import { ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import type { Sub } from "@/lib/outline";
import { estimatePages, fmtPages } from "@/lib/pages";
import { TEI_2564 } from "@/lib/types";
import Guideline from "./Guideline";

export const FIG_LINE = "[รูป: ระบุคำบรรยาย]";
export const TABLE_LINE = "[ตาราง: ระบุคำบรรยาย]";

export default function SubEditor({
  sub, value, onChange, children, minRows = 6,
}: { sub: Sub; value: string; onChange: (v: string) => void; children?: ReactNode; minRows?: number }) {
  const ta = useRef<HTMLTextAreaElement>(null);

  const grow = () => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  };
  useLayoutEffect(grow, [value]);
  useEffect(() => {
    window.addEventListener("resize", grow);
    return () => window.removeEventListener("resize", grow);
  }, []);

  const insert = (text: string, ownLine = true) => {
    const el = ta.current;
    const pos = el ? el.selectionStart : value.length;
    const before = value.slice(0, pos), after = value.slice(pos);
    const pre = ownLine && before && !before.endsWith("\n") ? "\n" : "";
    const post = ownLine && !after.startsWith("\n") ? "\n" : "";
    onChange(before + pre + text + post + after);
    requestAnimationFrame(() => {
      if (!el) return;
      const p = (before + pre + text + post).length;
      el.focus();
      el.setSelectionRange(p, p);
    });
  };

  const pages = estimatePages(value);
  const target = sub.targetPages;
  const pct = target > 0 ? Math.min(pages / target, 1) * 100 : 0;
  const reached = target > 0 && pages >= target;
  const empty = !value.trim();

  return (
    <div id={`sub-${sub.id}`} className="card scroll-mt-24 p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div className="text-base font-semibold">{sub.id} {sub.title}</div>
        {target > 0 ? (
          <div className="text-xs text-ink-soft">≈ {fmtPages(pages)} / {fmtPages(target)} หน้า</div>
        ) : (
          <div className="text-xs text-ink-soft">{value.length ? `${value.length.toLocaleString()} ตัวอักษร` : "ไม่บังคับ"}</div>
        )}
      </div>
      {target > 0 && (
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-canvas">
          <div className={`h-full rounded-full transition-all ${reached ? "bg-aqua" : "bg-amber-300"}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      <Guideline items={sub.guide} example={sub.example} defaultOpen={empty} />
      <div className="mt-3 flex flex-wrap gap-2">
        {empty && <button className="btn-ghost" onClick={() => onChange(sub.example)}>ใช้ตัวอย่างเป็นโครงร่าง</button>}
        <button className="btn-ghost" onClick={() => insert(FIG_LINE)}>+ แทรกรูป</button>
        <button className="btn-ghost" onClick={() => insert(TABLE_LINE)}>+ แทรกตาราง</button>
        {!value.includes(TEI_2564) && (
          <button className="btn-ghost" onClick={() => insert(TEI_2564, false)}>แทรก “{TEI_2564}”</button>
        )}
      </div>
      {children}
      <textarea
        ref={ta}
        rows={minRows}
        className="input mt-3 resize-none overflow-hidden leading-relaxed"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="พิมพ์เนื้อหา... ขึ้นบรรทัดใหม่เพื่อแยกย่อหน้า"
      />
      <div className="mt-1 text-xs text-ink-soft">
        บรรทัด [รูป: ...] และ [ตาราง: ...] จะกลายเป็นกรอบรูป/ตารางพร้อมเลขลำดับอัตโนมัติในไฟล์ Word
      </div>
    </div>
  );
}
