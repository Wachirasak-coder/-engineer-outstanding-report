"use client";
import { useState } from "react";

export default function Guideline({ title = "แนวทางการกรอกข้อมูลและตัวอย่าง (Guideline)", items, example, defaultOpen = false }: { title?: string; items: string[]; example?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="guide">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm font-medium text-aqua-deep">
        <span>💡 {title}</span>
        <span className={`transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <div className="space-y-2 px-4 pb-3 text-sm text-ink-soft">
          <ul className="list-disc space-y-1 pl-5">
            {items.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
          {example && (
            <div className="rounded-md bg-white/70 px-3 py-2 whitespace-pre-line">
              <span className="font-medium text-ink">ตัวอย่าง: </span>
              {example}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
