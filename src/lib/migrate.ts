import { OUTLINE } from "./outline";
import { ChapterKey, Report, emptyReport } from "./types";

/** Returns a full Report whose `sections` hold the text. Legacy chapter text (from before
 *  sub-sections existed) moves into the chapter's first sub-section, only when that chapter
 *  has no sub-section text yet, so running it again changes nothing. */
export function migrateSections(r: Partial<Report>): Report {
  const base = emptyReport();
  const hadSections = !!r.sections && typeof r.sections === "object";
  const sections: Record<string, string> = hadSections ? { ...r.sections } : {};
  for (const c of OUTLINE) {
    if (!c.subs.length) continue;
    const legacy = (r[c.key] ?? "").trim();
    const hasAny = c.subs.some((s) => (sections[s.id] ?? "").trim());
    if (legacy && !hasAny) sections[c.subs[0].id] = legacy;
  }
  if (!hadSections && !(sections["12.1"] ?? "").trim()) sections["12.1"] = base.sections["12.1"];
  return { ...base, ...r, sections };
}

/** All sub-sections of a chapter as plain text with their headings, for the legacy chN columns. */
export function chapterText(r: Report, key: ChapterKey): string {
  const c = OUTLINE.find((x) => x.key === key);
  if (!c) return "";
  if (!c.subs.length) return r[key] ?? "";
  const parts = c.subs
    .filter((s) => (r.sections[s.id] ?? "").trim())
    .map((s) => `${s.id} ${s.title}\n${r.sections[s.id].trim()}`);
  return parts.join("\n\n");
}
