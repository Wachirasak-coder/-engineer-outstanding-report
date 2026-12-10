import type { SupabaseClient } from "@supabase/supabase-js";
import { AppData, ChapterKey, LogItem, Report, emptyData, Level } from "./types";
import { OUTLINE } from "./outline";
import { chapterText, migrateSections } from "./migrate";

const LS_KEY = "oer-demo-data-v1";

export function loadLocal(): AppData {
  if (typeof window === "undefined") return emptyData();
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return emptyData();
    const d = JSON.parse(raw) as AppData;
    return { ...emptyData(), ...d, report: migrateSections(d.report ?? {}) };
  } catch {
    return emptyData();
  }
}

/** Report with the legacy chN fields rewritten from sections, so cleared text never comes back. */
export function withChapterText(r: Report): Report {
  const out = { ...r };
  OUTLINE.forEach((c) => (out[c.key] = chapterText(r, c.key)));
  return out;
}

export function saveLocal(d: AppData) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ ...d, report: withChapterText(d.report) }));
  } catch {}
}

const n = (v: string | null | undefined) => v ?? "";

export async function loadRemote(sb: SupabaseClient, userId: string): Promise<AppData> {
  const [p, l, r] = await Promise.all([
    sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
    sb.from("work_logbook").select("*").eq("user_id", userId).order("sequence_no"),
    sb.from("outstanding_reports").select("*").eq("user_id", userId).maybeSingle(),
  ]);
  if (p.error) throw p.error;
  if (l.error) throw l.error;
  if (r.error) throw r.error;
  const d = emptyData();
  if (p.data) {
    d.profile = {
      full_name: n(p.data.full_name),
      license_number: n(p.data.license_number),
      target_level: (p.data.target_level as Level) ?? "สามัญวิศวกรไฟฟ้า",
      sub_branch: n(p.data.sub_branch) || "ไฟฟ้ากำลัง",
    };
  }
  d.logbook = (l.data ?? []).map(
    (x): LogItem => ({
      id: x.id,
      project_name: n(x.project_name), location: n(x.location), project_owner: n(x.project_owner),
      start_date: n(x.start_date), end_date: n(x.end_date), work_scopes: x.work_scopes ?? [],
      technical_specs: n(x.technical_specs), role_position: n(x.role_position),
      certifier_name: n(x.certifier_name), certifier_license: n(x.certifier_license),
      cert_date: n(x.cert_date), is_featured: !!x.is_featured,
    }),
  );
  if (r.data) {
    const raw: Partial<Report> = {
      project_title: n(r.data.project_title),
      project_location: n(r.data.project_location),
      featured_sequence: n(r.data.featured_sequence),
    };
    OUTLINE.forEach((c) => (raw[c.key as ChapterKey] = n(r.data[c.key])));
    if (r.data.sections && typeof r.data.sections === "object") raw.sections = r.data.sections as Record<string, string>;
    d.report = migrateSections(raw);
  }
  return d;
}

let knownIds = new Set<string>();
export function setKnownIds(ids: string[]) {
  knownIds = new Set(ids);
}

const dateOrNull = (s: string) => (s ? s : null);

export async function saveRemote(sb: SupabaseClient, userId: string, d: AppData) {
  const now = new Date().toISOString();
  const profile = sb.from("profiles").upsert({ id: userId, ...d.profile, updated_at: now });

  const rows = d.logbook.map((x, i) => ({
    id: x.id, user_id: userId, sequence_no: i + 1,
    project_name: x.project_name, location: x.location, project_owner: x.project_owner,
    start_date: dateOrNull(x.start_date), end_date: dateOrNull(x.end_date), work_scopes: x.work_scopes,
    technical_specs: x.technical_specs, role_position: x.role_position,
    certifier_name: x.certifier_name, certifier_license: x.certifier_license,
    cert_date: dateOrNull(x.cert_date), is_featured: x.is_featured,
  }));
  const current = new Set(d.logbook.map((x) => x.id));
  const removed = [...knownIds].filter((id) => !current.has(id));

  const res1 = await profile;
  if (res1.error) throw res1.error;
  if (removed.length) {
    const del = await sb.from("work_logbook").delete().in("id", removed);
    if (del.error) throw del.error;
  }
  if (rows.length) {
    const up = await sb.from("work_logbook").upsert(rows);
    if (up.error) throw up.error;
  }
  knownIds = current;

  const featured = d.logbook.find((x) => x.is_featured);
  const rep = await sb
    .from("outstanding_reports")
    .upsert(
      { user_id: userId, featured_logbook_id: featured?.id ?? null, ...withChapterText(d.report), updated_at: now },
      { onConflict: "user_id" },
    );
  if (rep.error) throw rep.error;
}
