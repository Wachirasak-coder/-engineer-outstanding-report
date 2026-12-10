import { describe, it, expect } from "vitest";
import { OUTLINE, APPENDIX } from "../outline";
import { FRONT_PAGES, TARGET_PAGES } from "../pages";
import { TEI_2564 } from "../types";

describe("OUTLINE", () => {
  it("has 12 chapters with sub-section counts per spec", () => {
    expect(OUTLINE.map((c) => c.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const counts = OUTLINE.filter((c) => c.no >= 4).map((c) => c.subs.length);
    expect(counts).toEqual([5, 5, 4, 5, 7, 5, 6, 4, 4]);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(45);
  });
  it("sub ids are unique and prefixed by chapter number", () => {
    const ids = OUTLINE.flatMap((c) => c.subs.map((s) => s.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of OUTLINE) for (const s of c.subs) expect(s.id.startsWith(`${c.no}.`)).toBe(true);
  });
  it("targets add up to at least 40 pages", () => {
    const body = OUTLINE.reduce((a, c) => a + (c.subs.length ? c.subs.reduce((x, s) => x + s.targetPages, 0) : c.targetPages ?? 0), 0);
    expect(body + FRONT_PAGES).toBeGreaterThanOrEqual(TARGET_PAGES);
  });
  it("every sub has guide >= 2 and example >= 120 chars", () => {
    for (const c of OUTLINE)
      for (const s of c.subs) {
        expect(s.guide.length, s.id).toBeGreaterThanOrEqual(2);
        expect(s.example.length, s.id).toBeGreaterThanOrEqual(120);
      }
  });
  it("12.1 example mentions the Thai installation standard", () => {
    const s = OUTLINE.find((c) => c.no === 12)!.subs.find((x) => x.id === "12.1")!;
    expect(s.example).toContain(TEI_2564);
  });
  it("appendix ก–ฉ", () => {
    expect(APPENDIX.map((a) => a.id)).toEqual(["ก", "ข", "ค", "ง", "จ", "ฉ"]);
  });
});
