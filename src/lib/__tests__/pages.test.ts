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
