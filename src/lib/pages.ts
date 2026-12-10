import type { Report } from "./types";
import { ALL_SUBS } from "./outline";
/** ประมาณจำนวนหน้า A4 (TH Sarabun New 16pt, บรรทัด 1.15) */
export const CHARS_PER_PAGE = 1100; // calibrated: LibreOffice render, Laksaman (metric-compatible), A4, margins 3/2.54 cm
export const FIG_PAGES = 0.35;
export const TABLE_PAGES = 0.3;
export const FRONT_PAGES = 3; // ปก + สารบัญ
export const TARGET_PAGES = 40;

export const FIG_RE = /^\s*\[รูป:\s*(.*?)\]\s*$/;
export const TABLE_RE = /^\s*\[ตาราง:\s*(.*?)\]\s*$/;
export const LEGACY_PLACEHOLDER_RE = /^\s*\[พื้นที่แทรก.*\]\s*$/;

export function countMedia(text: string): { figures: number; tables: number } {
  let figures = 0, tables = 0;
  for (const l of (text || "").split(/\r?\n/)) {
    if (FIG_RE.test(l) || LEGACY_PLACEHOLDER_RE.test(l)) figures++;
    else if (TABLE_RE.test(l)) tables++;
  }
  return { figures, tables };
}

export function estimatePages(text: string): number {
  if (!text) return 0;
  let chars = 0;
  for (const l of text.split(/\r?\n/)) {
    if (FIG_RE.test(l) || TABLE_RE.test(l) || LEGACY_PLACEHOLDER_RE.test(l)) continue;
    chars += l.trim().length;
  }
  const { figures, tables } = countMedia(text);
  return chars / CHARS_PER_PAGE + figures * FIG_PAGES + tables * TABLE_PAGES;
}

export const fmtPages = (n: number) => (n < 10 ? n.toFixed(1) : Math.round(n).toString());

/** หน้ารวมของรายงาน: ส่วนหน้า + บทที่ 1–2 + ทุกหัวข้อย่อยของบท 4–12 (ไม่นับภาคผนวก) */
export function reportPages(r: Report): number {
  let p = FRONT_PAGES + estimatePages(r.ch1_preface ?? "") + estimatePages(r.ch2_acknowledgement ?? "");
  for (const s of ALL_SUBS) p += estimatePages(r.sections?.[s.id] ?? "");
  return p;
}
