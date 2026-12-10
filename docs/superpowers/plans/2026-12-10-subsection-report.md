# Sub-section Report Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** แตกรายงานผลงานดีเด่นเป็น 45 หัวข้อย่อย มี Guideline/ตัวอย่าง/เป้าความยาวต่อช่อง และตัวนับ "≈ xx / 40 หน้า" พร้อม export Word แบบ Heading 2 และเลขรูป/ตารางอัตโนมัติ

**Architecture:** โครงหัวข้อและตัวอย่างเป็นข้อมูลคงที่ใน `src/lib/outline.ts`; ข้อความผู้ใช้เก็บใน `Report.sections: Record<string,string>` (key = "4.1") บันทึกลงคอลัมน์ใหม่ `outstanding_reports.sections jsonb`; ฟังก์ชันบริสุทธิ์ `estimatePages` และ `migrateSections` มี unit test ด้วย vitest

**Tech Stack:** Next.js 15, TypeScript, Supabase, docx 9, vitest (เพิ่มใหม่ dev dep)

**Spec:** `docs/superpowers/specs/2026-12-10-subsection-report-design.md`

## Global Constraints
- เลขบทตาม 12 หัวข้อสภาวิศวกร: 1 คำนำ, 2 กิตติกรรมประกาศ (ถ้ามี), 3 สารบัญ (อัตโนมัติ), 4–12 มีหัวข้อย่อยตามตารางข้อ 3 ของ spec; ภาคผนวก ก–ฉ ไม่บังคับ ไม่นับเป้า
- เป้ารวม 40 หน้า; ประมาณหน้า = ตัวอักษร/2300 + รูป×0.35 + ตาราง×0.3 + 3 (ปก+สารบัญ); แสดงด้วย "≈"
- คำว่า "มาตรฐานการติดตั้งทางไฟฟ้าสำหรับประเทศไทย พ.ศ. 2564" ตรงตัวอักษร; ค่าเริ่มต้นของ 12.1
- Word: TH Sarabun New ทุก run (ascii/hAnsi/cs/eastAsia), H1 18pt หนา, H2 16pt หนา, เนื้อหา 16pt, บรรทัด 1.15, ZWSP ภาษาไทย, ชิดซ้าย
- ภาคีวิศวกรพิเศษไฟฟ้า: ซ่อนรายงานทั้งหมดเหมือนเดิม
- สี: Aqua #85C4CC / hover #68B0B9 / tint #F0F8F9

## Review Focus
1. ผู้ใช้เดิมที่มีข้อความใน `ch4_introduction` ฯลฯ → หลังอัปเดตต้องเห็นข้อความเดิมในหัวข้อย่อยแรกของบท (test: `migrateSections` ใน Task 2)
2. ย้ายข้อมูลแล้ว reload ซ้ำ ข้อความต้องไม่ถูกคัดลอกซ้ำเข้าหัวข้อย่อยแรก (test: migrate idempotent ใน Task 2)
3. ข้อความที่มีบรรทัด `[รูป: ...]`, `[ตาราง: ...]` และแบบเดิม `[พื้นที่แทรกรูปภาพ ...]` ต้องนับหน้าและ export ถูก (test ใน Task 1 และ Task 4)
4. localStorage เก่าที่ไม่มี `sections` ต้องโหลดได้ไม่ error (test: `migrateSections` รับ report ที่ไม่มี sections ใน Task 2)
5. เลขรูป/ตารางต้องรันต่อเนื่องทั้งเล่ม ข้ามบท (test ใน Task 4)

---

### Task 1: โครงหัวข้อ + ตัวอย่าง + ตัวประมาณหน้า

**Files:**
- Create: `src/lib/outline.ts`, `src/lib/pages.ts`, `src/lib/__tests__/outline.test.ts`, `src/lib/__tests__/pages.test.ts`, `vitest.config.ts`
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`)

**Interfaces:**
- Produces: `interface Sub { id: string; title: string; targetPages: number; guide: string[]; example: string }`, `interface Chap { no: number; key: ChapterKey; title: string; optional?: boolean; auto?: boolean; appendix?: boolean; subs: Sub[]; guide: string[]; example: string }`, `OUTLINE: Chap[]`, `APPENDIX: Sub[]` (ids "ก".."ฉ"); `estimatePages(text: string): number`, `countMedia(text: string): { figures: number; tables: number }`, `CHARS_PER_PAGE = 2300`, `FRONT_PAGES = 3`, `TARGET_PAGES = 40`, `FIG_RE`, `TABLE_RE`, `LEGACY_PLACEHOLDER_RE`

- [ ] **Step 1: tests** — `outline.test.ts`: ทุก chapter 4–12 มี subs ตามจำนวน 5,5,4,5,7,5,6,4,4 (รวม 45); id ไม่ซ้ำและขึ้นต้นด้วยเลขบท; sum targetPages ของบท 4–12 + 1 + 0.5 + FRONT_PAGES ≥ 40; ทุก sub มี guide ≥2 ข้อ และ example ≥ 120 ตัวอักษร; example ของ "12.1" มีสตริง TEI_2564. `pages.test.ts`: `estimatePages("ก".repeat(2300)) === 1`; ข้อความ `"[รูป: SLD]\n[ตาราง: โหลด]"` → `countMedia` = {figures:1,tables:1} และ estimatePages ≈ 0.65 (บรรทัด media ไม่นับตัวอักษร); บรรทัด `[พื้นที่แทรกรูปภาพ / ตาราง...]` นับเป็นรูป
- [ ] **Step 2:** `npm test` → FAIL (module not found)
- [ ] **Step 3:** เขียน `outline.ts` (หัวข้อย่อยและเป้าหน้าตาม spec ข้อ 3; ตัวอย่างงานไฟฟ้าหลายประเภท 1–2 ย่อหน้าต่อหัวข้อ สำนวนธรรมชาติ) และ `pages.ts`
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** commit `feat: sub-section outline, examples and page estimator`

### Task 2: โมเดลข้อมูล + ย้ายข้อมูลเดิม + DB

**Files:**
- Modify: `src/lib/types.ts` (`Report.sections: Record<string,string>`; `emptyReport()` ใส่ `sections: {"12.1": "1. " + TEI_2564 + " วิศวกรรมสถานแห่งประเทศไทยฯ (วสท.)"}`), `src/lib/store.ts`, `supabase/schema.sql`
- Create: `src/lib/migrate.ts`, `src/lib/__tests__/migrate.test.ts`

**Interfaces:**
- Consumes: `OUTLINE`
- Produces: `migrateSections(r: Partial<Report>): Report` — คืน Report ที่มี sections ครบ; `chapterText(r: Report, key: ChapterKey): string` — รวมข้อความหัวข้อย่อยของบท (คั่นด้วยหัวข้อ) ใช้เขียนกลับคอลัมน์ chN

- [ ] **Step 1: tests** — report ไม่มี sections + `ch4_introduction:"เดิม"` → `sections["4.1"]==="เดิม"`; เรียก `migrateSections` ซ้ำบนผลลัพธ์ → `sections["4.1"]` ยัง `"เดิม"` (ไม่ซ้ำ); ถ้า sections ของบท 4 มีค่าอยู่แล้ว ไม่แตะ; `ch12_references` ค่าเดิม → ไปที่ "12.1"; input `{}` ไม่ throw
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** implement; ใน `loadRemote`/`loadLocal` ผ่าน `migrateSections`; `saveRemote` ส่ง `sections` และเขียน `chN_*` = `chapterText(...)`
- [ ] **Step 4:** apply migration `alter table public.outstanding_reports add column if not exists sections jsonb not null default '{}'::jsonb;` (Supabase MCP) + เพิ่มใน schema.sql
- [ ] **Step 5:** `npm test` + `npx tsc --noEmit` → PASS; commit `feat: sections data model with legacy migration`

### Task 3: หน้าจอแก้ไขแบบหัวข้อย่อย + ตัวนับหน้า

**Files:**
- Modify: `src/components/ReportTab.tsx` (เขียนใหม่), `src/components/App.tsx` (ตัวนับหน้าบนหัว)
- Create: `src/components/SubEditor.tsx`

**Interfaces:**
- Consumes: `OUTLINE`, `APPENDIX`, `estimatePages`, `countMedia`, `Report.sections`
- Produces: `<SubEditor sub={Sub} value={string} onChange={(v:string)=>void} />`; `reportPages(r: Report): number` (ใน `pages.ts`: FRONT_PAGES + ch1 + ch2 + ทุก sections ยกเว้นภาคผนวก)

- [ ] **Step 1: test** (`pages.test.ts`) — `reportPages(emptyReport())` = FRONT_PAGES + estimate ของค่าเริ่มต้น 12.1; ภาคผนวกไม่ถูกนับ
- [ ] **Step 2:** implement UI: เมนูบทซ้ายแสดง "≈x/y หน้า" ต่อบท; บทที่เลือกแสดง SubEditor เรียงกัน; Guideline เปิดเมื่อช่องว่าง; ปุ่ม "ใช้ตัวอย่างเป็นโครงร่าง" (เฉพาะช่องว่าง), "+ แทรกรูป" (`[รูป: ระบุคำบรรยาย]`), "+ แทรกตาราง" (`[ตาราง: ระบุคำบรรยาย]`), แทรก TEI_2564; textarea ขยายตามเนื้อหา; แถบความยาวต่อช่อง; ปุ่ม 1-click อ้างอิงอยู่ที่ 12.1; บทภาคผนวกท้ายเมนู
- [ ] **Step 3:** หัวแอปแสดง "≈ xx / 40 หน้า" (ส้ม < 40, Aqua ≥ 40) เมื่อไม่ใช่ภาคี
- [ ] **Step 4:** `npm test`, `npx next build` → PASS; Playwright screenshot บท 8 (โหมดยังไม่ล็อกอิน) ตรวจด้วยตา
- [ ] **Step 5:** commit `feat: sub-section report editor with page counter`

### Task 4: Export Word แบบหัวข้อย่อย

**Files:**
- Modify: `src/lib/exportDocx.ts`
- Create: `src/lib/__tests__/exportDocx.test.ts`

**Interfaces:**
- Consumes: `OUTLINE`, `APPENDIX`, `FIG_RE`, `TABLE_RE`, `LEGACY_PLACEHOLDER_RE`
- Produces: `buildReportDoc(d: AppData): Document` (แยกจาก `exportReport` ที่ save) 

- [ ] **Step 1: test** — สร้าง doc จาก sections `{"4.1":"[รูป: A]","8.3":"[ตาราง: B]\n[รูป: C]"}` → `Packer.toBuffer`, unzip `word/document.xml` (ใช้ `jszip` ที่มากับ docx) มี "รูปที่ 1 A", "ตารางที่ 1 B", "รูปที่ 2 C"; มี "4.1 ภาพรวมและความสำคัญของโครงการ" ใน style Heading2; หัวข้อย่อยว่างมี "(ยังไม่ได้กรอกข้อมูล)"; TOC ระดับ "1-2"; ภาคผนวกที่ว่างไม่ปรากฏ
- [ ] **Step 2:** `npm test` → FAIL
- [ ] **Step 3:** implement: H2 ต่อหัวข้อย่อย, ตัวนับรูป/ตารางทั้งเล่ม, ตาราง = caption + ตารางเปล่า 4×4 หัวสี Aqua, รูป = กรอบเส้นประ + caption ใต้กรอบ
- [ ] **Step 4:** `npm test` → PASS; export ไฟล์ตัวอย่างเต็ม (ทุกช่องใส่ example) → LibreOffice → PDF ตรวจจำนวนหน้าเทียบ `reportPages`; ถ้าคลาดเกิน 20% ปรับ `CHARS_PER_PAGE` แล้วรันเทสต์ใหม่
- [ ] **Step 5:** commit `feat: export sub-sections with numbered figures and tables`

### Task 5: Deploy
- [ ] push `main`, `create_deployment` (gitSource github Wachirasak-coder/-engineer-outstanding-report ref main, target production), รอ READY, `web_fetch_vercel_url` หน้าแรก 200
