import { describe, expect, it } from "vitest";
import { chapterText, migrateSections } from "@/lib/migrate";
import { emptyReport, TEI_2564 } from "@/lib/types";

describe("migrateSections", () => {
  it("moves legacy chapter text into the first sub-section", () => {
    const r = migrateSections({ ch4_introduction: "เดิม" });
    expect(r.sections["4.1"]).toBe("เดิม");
  });
  it("is idempotent", () => {
    const once = migrateSections({ ch4_introduction: "เดิม" });
    const twice = migrateSections({ ...once, ch4_introduction: chapterText(once, "ch4_introduction") });
    expect(twice.sections["4.1"]).toBe("เดิม");
    expect(Object.values(twice.sections).join("")).not.toContain("4.1 ภาพรวม");
  });
  it("does not touch a chapter that already has sections", () => {
    const r = migrateSections({ ch4_introduction: "เดิม", sections: { "4.2": "ใหม่" } });
    expect(r.sections["4.1"]).toBeUndefined();
    expect(r.sections["4.2"]).toBe("ใหม่");
  });
  it("moves legacy references into 12.1", () => {
    const r = migrateSections({ ch12_references: "1. อ้างอิงเดิม" });
    expect(r.sections["12.1"]).toBe("1. อ้างอิงเดิม");
  });
  it("accepts an empty object", () => {
    expect(() => migrateSections({})).not.toThrow();
    expect(migrateSections({}).sections["12.1"]).toContain(TEI_2564);
  });
  it("chapterText is empty when every sub is empty", () => {
    expect(chapterText(emptyReport(), "ch4_introduction")).toBe("");
  });
  it("chapterText joins subs with their headings", () => {
    const r = migrateSections({ sections: { "4.1": "ก", "4.3": "ค" } });
    const t = chapterText(r, "ch4_introduction");
    expect(t).toContain("4.1 ภาพรวมและความสำคัญของโครงการ\nก");
    expect(t).toContain("\nค");
  });
});

import { withChapterText } from "@/lib/store";
describe("cleared text stays cleared", () => {
  it("legacy text does not come back after the user empties the chapter", () => {
    const r = migrateSections({ ch4_introduction: "เดิม", ch12_references: "อ้างอิงเดิม" });
    const cleared = { ...r, sections: { ...r.sections, "4.1": "", "12.1": "" } };
    const reloaded = migrateSections(JSON.parse(JSON.stringify(withChapterText(cleared))));
    expect(reloaded.sections["4.1"]).toBe("");
    expect(reloaded.sections["12.1"]).toBe("");
  });
});
