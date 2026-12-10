import { describe, it, expect } from "vitest";
import { estimatePages, countMedia, CHARS_PER_PAGE } from "../pages";

describe("estimatePages", () => {
  it("text only", () => {
    expect(estimatePages("ก".repeat(CHARS_PER_PAGE))).toBeCloseTo(1);
  });
  it("media lines count as media, not characters", () => {
    const t = "[รูป: SLD]\n[ตาราง: โหลด]";
    expect(countMedia(t)).toEqual({ figures: 1, tables: 1 });
    expect(estimatePages(t)).toBeCloseTo(0.65);
  });
  it("legacy placeholder counts as a figure", () => {
    expect(countMedia("[พื้นที่แทรกรูปภาพ / ตารางเปรียบเทียบ: ระบุคำอธิบาย]")).toEqual({ figures: 1, tables: 0 });
  });
  it("empty", () => {
    expect(estimatePages("")).toBe(0);
  });
});

import { reportPages, FRONT_PAGES } from "../pages";
import { emptyReport } from "../types";

describe("reportPages", () => {
  it("empty report = front pages + default reference", () => {
    const r = emptyReport();
    expect(reportPages(r)).toBeCloseTo(FRONT_PAGES + estimatePages(r.sections["12.1"]), 5);
  });
  it("appendix is not counted, chapter 1 is", () => {
    const r = emptyReport();
    const base = reportPages(r);
    const t = "ก".repeat(CHARS_PER_PAGE);
    expect(reportPages({ ...r, sections: { ...r.sections, "ก": t } })).toBeCloseTo(base, 5);
    expect(reportPages({ ...r, ch1_preface: t })).toBeCloseTo(base + 1, 5);
  });
});
