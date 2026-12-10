export const LEVELS = ["สามัญวิศวกรไฟฟ้า", "วุฒิวิศวกรไฟฟ้า", "ภาคีวิศวกรพิเศษไฟฟ้า"] as const;
export type Level = (typeof LEVELS)[number];
export const EXEMPT_LEVEL: Level = "ภาคีวิศวกรพิเศษไฟฟ้า";
export const isExempt = (l: Level) => l === EXEMPT_LEVEL;

export const SUB_BRANCHES = ["ไฟฟ้ากำลัง", "ไฟฟ้าสื่อสาร"] as const;

export const WORK_SCOPES = ["ออกแบบและคำนวณ", "ควบคุมการสร้างหรือผลิต", "พิจารณาตรวจสอบ", "อำนวยการใช้"] as const;

export const MIN_WORKS = 10;
export const TEI_2564 = "มาตรฐานการติดตั้งทางไฟฟ้าสำหรับประเทศไทย พ.ศ. 2564";
export const PLACEHOLDER = "[พื้นที่แทรกรูปภาพ / ตารางเปรียบเทียบ: ระบุคำอธิบาย]";

export interface Profile {
  full_name: string;
  license_number: string;
  target_level: Level;
  sub_branch: string;
}

export interface LogItem {
  id: string;
  project_name: string;
  location: string;
  project_owner: string;
  start_date: string;
  end_date: string;
  work_scopes: string[];
  technical_specs: string;
  role_position: string;
  certifier_name: string;
  certifier_license: string;
  cert_date: string;
  is_featured: boolean;
}

export type ChapterKey =
  | "ch1_preface" | "ch2_acknowledgement" | "ch3_toc" | "ch4_introduction" | "ch5_scope" | "ch6_objectives"
  | "ch7_investigation" | "ch8_principles" | "ch9_results" | "ch10_evaluation" | "ch11_conclusion" | "ch12_references";

export interface Report extends Record<ChapterKey, string> {
  project_title: string;
  project_location: string;
  featured_sequence: string;
  /** Text per sub-section id ("4.1", "12.3") and appendix id ("ก"). */
  sections: Record<string, string>;
}

export interface AppData {
  profile: Profile;
  logbook: LogItem[];
  report: Report;
}

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });

export const emptyLog = (): LogItem => ({
  id: uid(), project_name: "", location: "", project_owner: "", start_date: "", end_date: "",
  work_scopes: [], technical_specs: "", role_position: "", certifier_name: "", certifier_license: "",
  cert_date: "", is_featured: false,
});

export const emptyReport = (): Report => ({
  project_title: "", project_location: "", featured_sequence: "",
  ch1_preface: "", ch2_acknowledgement: "", ch3_toc: "", ch4_introduction: "", ch5_scope: "",
  ch6_objectives: "", ch7_investigation: "", ch8_principles: "", ch9_results: "", ch10_evaluation: "",
  ch11_conclusion: "",
  ch12_references: "",
  sections: { "12.1": `1. สภาวิศวกร. ${TEI_2564}. วิศวกรรมสถานแห่งประเทศไทย ในพระบรมราชูปถัมภ์ (วสท.)` },
});

export const emptyData = (): AppData => ({
  profile: { full_name: "", license_number: "", target_level: "สามัญวิศวกรไฟฟ้า", sub_branch: "ไฟฟ้ากำลัง" },
  logbook: [],
  report: emptyReport(),
});

/** ระยะเวลาปฏิบัติงาน เป็น "x ปี y เดือน" */
export function durationText(start: string, end: string): string {
  if (!start || !end) return "";
  const s = new Date(start), e = new Date(end);
  if (isNaN(+s) || isNaN(+e) || e < s) return "";
  let months = (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth());
  if (e.getDate() >= s.getDate()) months += 1;
  const y = Math.floor(months / 12), m = months % 12;
  return [y ? `${y} ปี` : "", m ? `${m} เดือน` : ""].filter(Boolean).join(" ") || "ไม่ถึง 1 เดือน";
}

const TH_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
export function thaiDate(d: string): string {
  if (!d) return "-";
  const x = new Date(d);
  if (isNaN(+x)) return d;
  return `${x.getDate()} ${TH_MONTHS[x.getMonth()]} ${x.getFullYear() + 543}`;
}
