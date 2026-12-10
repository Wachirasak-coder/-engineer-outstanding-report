"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { AppData, MIN_WORKS, emptyData, isExempt } from "@/lib/types";
import { loadLocal, loadRemote, saveLocal, saveRemote, setKnownIds } from "@/lib/store";
import ProfileTab from "./ProfileTab";
import LogbookTab from "./LogbookTab";
import ReportTab from "./ReportTab";
import ExportTab from "./ExportTab";

type Tab = "profile" | "logbook" | "report" | "export";
type Mode = "loading" | "signedOut" | "demo" | "cloud";
type SaveState = "idle" | "saving" | "saved" | "error";

export default function App() {
  const sb = useMemo(() => createClient(), []);
  const [mode, setMode] = useState<Mode>("loading");
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<AppData>(emptyData());
  const [tab, setTab] = useState<Tab>("profile");
  const [save, setSave] = useState<SaveState>("idle");
  const [err, setErr] = useState<string | null>(null);
  const ready = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startCloud = useCallback(
    async (u: User) => {
      if (!sb) return;
      setUser(u);
      try {
        const d = await loadRemote(sb, u.id);
        setKnownIds(d.logbook.map((x) => x.id));
        if (!d.profile.full_name && u.user_metadata?.full_name) d.profile.full_name = u.user_metadata.full_name;
        ready.current = false;
        setData(d);
        setMode("cloud");
      } catch (e) {
        setErr("โหลดข้อมูลจากฐานข้อมูลไม่สำเร็จ: " + (e as Error).message);
        setMode("cloud");
      }
    },
    [sb],
  );

  useEffect(() => {
    if (typeof window !== "undefined" && new URLSearchParams(location.search).get("auth_error")) {
      setErr("เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่");
      history.replaceState(null, "", "/");
    }
    if (!sb) {
      setMode("signedOut");
      return;
    }
    sb.auth.getUser().then(({ data: { user } }) => (user ? startCloud(user) : setMode("signedOut")));
    const { data: sub } = sb.auth.onAuthStateChange((ev, session) => {
      if (ev === "SIGNED_OUT") {
        setUser(null);
        setMode("signedOut");
      }
      if (ev === "SIGNED_IN" && session?.user) startCloud(session.user);
    });
    return () => sub.subscription.unsubscribe();
  }, [sb, startCloud]);

  // autosave
  useEffect(() => {
    if (mode !== "cloud" && mode !== "demo") return;
    if (!ready.current) {
      ready.current = true;
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    setSave("saving");
    timer.current = setTimeout(async () => {
      try {
        if (mode === "demo") saveLocal(data);
        else if (sb && user) await saveRemote(sb, user.id, data);
        setSave("saved");
      } catch (e) {
        setSave("error");
        setErr("บันทึกไม่สำเร็จ: " + (e as Error).message);
      }
    }, 900);
  }, [data, mode, sb, user]);

  const signIn = async () => {
    if (!sb) return;
    await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback` } });
  };
  const signOut = async () => {
    if (mode === "demo") {
      setMode("signedOut");
      return;
    }
    await sb?.auth.signOut();
  };
  const startDemo = () => {
    ready.current = false;
    setData(loadLocal());
    setMode("demo");
  };

  const set = (fn: (d: AppData) => AppData) => setData(fn);
  const exempt = isExempt(data.profile.target_level);

  if (mode === "loading") return <div className="flex min-h-screen items-center justify-center text-ink-soft">กำลังโหลด...</div>;
  if (mode === "signedOut") return <Landing onGoogle={sb ? signIn : undefined} onDemo={startDemo} err={err} />;

  const tabs: { id: Tab; label: string; hidden?: boolean; badge?: string }[] = [
    { id: "profile", label: "ข้อมูลผู้ขอ" },
    { id: "logbook", label: "บัญชีแสดงผลงาน", badge: `${data.logbook.length}/${MIN_WORKS}` },
    { id: "report", label: "รายงานผลงานดีเด่น", hidden: exempt },
    { id: "export", label: "Export Word" },
  ];
  const current = exempt && tab === "report" ? "logbook" : tab;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <div className="h-7 w-7 rounded-md bg-aqua" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-semibold leading-tight">รายงานผลงานวิศวกรรมดีเด่น</div>
            <div className="truncate text-xs text-ink-soft">สาขาวิศวกรรมไฟฟ้า · {data.profile.target_level}</div>
          </div>
          <span className="hidden text-xs text-ink-soft sm:inline">
            {save === "saving" ? "กำลังบันทึก..." : save === "saved" ? (mode === "demo" ? "บันทึกในเครื่องแล้ว" : "บันทึกแล้ว ✓") : save === "error" ? "บันทึกไม่สำเร็จ" : ""}
          </span>
          {mode === "demo" ? (
            <span className="rounded-full border border-line px-2 py-0.5 text-xs text-ink-soft">โหมดทดลอง</span>
          ) : (
            <span className="hidden max-w-[180px] truncate text-xs text-ink-soft md:inline">{user?.email}</span>
          )}
          <button className="btn-ghost px-3 py-1.5" onClick={signOut}>{mode === "demo" ? "ออก" : "ออกจากระบบ"}</button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {tabs.filter((t) => !t.hidden).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${current === t.id ? "border-aqua font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
            >
              {t.label}
              {t.badge && (
                <span className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] ${data.logbook.length >= MIN_WORKS ? "bg-aqua text-ink" : "bg-amber-50 text-amber-700"}`}>{t.badge}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {err && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
            <span>{err}</span>
            <button onClick={() => setErr(null)}>✕</button>
          </div>
        )}
        {mode === "demo" && (
          <div className="guide mb-4 px-4 py-2 text-sm text-ink-soft">โหมดทดลอง: ข้อมูลถูกบันทึกในเบราว์เซอร์นี้เท่านั้น เข้าสู่ระบบด้วย Google เพื่อบันทึกลงฐานข้อมูล</div>
        )}
        {current === "profile" && <ProfileTab data={data} set={set} />}
        {current === "logbook" && <LogbookTab data={data} set={set} />}
        {current === "report" && <ReportTab data={data} set={set} />}
        {current === "export" && <ExportTab data={data} />}
      </main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 pt-2 text-center text-xs text-ink-soft">
        อ้างอิงหัวข้อรายงานตามที่สภาวิศวกรเสนอแนะ · มาตรฐานการติดตั้งทางไฟฟ้าสำหรับประเทศไทย พ.ศ. 2564
      </footer>
    </div>
  );
}

function Landing({ onGoogle, onDemo, err }: { onGoogle?: () => void; onDemo: () => void; err: string | null }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="card p-8">
          <div className="mb-6 h-10 w-10 rounded-lg bg-aqua" />
          <h1 className="text-2xl font-semibold leading-snug">รายงานผลงานวิศวกรรมดีเด่น</h1>
          <p className="mt-1 text-ink-soft">และบัญชีแสดงปริมาณและคุณภาพผลงาน สาขาวิศวกรรมไฟฟ้า</p>
          <ul className="mt-5 space-y-1.5 text-sm text-ink-soft">
            <li>• สามัญวิศวกรไฟฟ้า / วุฒิวิศวกรไฟฟ้า / ภาคีวิศวกรพิเศษไฟฟ้า</li>
            <li>• บัญชีแสดงผลงาน ≥ 10 งาน พร้อม Guideline ทุกช่อง</li>
            <li>• รายงาน 12 หัวข้อ ตามที่สภาวิศวกรเสนอแนะ</li>
            <li>• Export Word ฟอนต์ TH Sarabun New</li>
          </ul>
          {err && <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
          <div className="mt-6 space-y-2">
            {onGoogle && (
              <button className="btn w-full border border-line bg-white py-2.5 text-ink hover:bg-aqua-tint" onClick={onGoogle}>
                <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
                  <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
                  <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
                  <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
                  <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
                </svg>
                เข้าสู่ระบบด้วย Google
              </button>
            )}
            <button className="btn-ghost w-full py-2.5" onClick={onDemo}>ทดลองใช้งาน (บันทึกในเครื่อง)</button>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-ink-soft">มาตรฐานการติดตั้งทางไฟฟ้าสำหรับประเทศไทย พ.ศ. 2564</p>
      </div>
    </div>
  );
}
