# รายงานผลงานวิศวกรรมดีเด่น · สาขาวิศวกรรมไฟฟ้า

Web App สำหรับจัดทำ **บัญชีแสดงปริมาณและคุณภาพผลงาน** (≥ 10 งาน) และ **รายงานผลงานวิศวกรรมดีเด่น** 12 หัวข้อ ตามที่สภาวิศวกรเสนอแนะ เพื่อเลื่อนระดับ สามัญวิศวกรไฟฟ้า / วุฒิวิศวกรไฟฟ้า / ภาคีวิศวกรพิเศษไฟฟ้า พร้อม Export Word (TH Sarabun New)

- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Supabase (`engineer-logbook`) + Google OAuth + RLS
- Export `.docx` ด้วย `docx` (ฟอนต์ไทย Complex Script ครบทุก run)
- ภาคีวิศวกรพิเศษไฟฟ้า: ซ่อนรายงานผลงานดีเด่น/คำแถลงความสามารถ อัตโนมัติ
- โหมดทดลองใช้งานโดยไม่ต้องล็อกอิน (บันทึกใน localStorage)

## ติดตั้ง

```bash
npm install
cp .env.example .env.local   # ใส่ URL และ anon/publishable key ของ Supabase
npm run dev
```

## ฐานข้อมูล

รัน `supabase/schema.sql` ใน Supabase SQL Editor (ตาราง `profiles`, `work_logbook`, `outstanding_reports` พร้อม RLS)

## Google Login

1. Google Cloud Console → Credentials → OAuth Client ID (Web) → Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
2. Supabase → Authentication → Sign In / Providers → Google → ใส่ Client ID / Secret → Enable
3. Supabase → Authentication → URL Configuration → Redirect URLs เพิ่ม `https://<your-app>.vercel.app/auth/callback` และ `http://localhost:3000/auth/callback`

## Deploy

```bash
git init && git add . && git commit -m "init"
git remote add origin https://github.com/<user>/engineer-outstanding-report.git
git push -u origin main
npx vercel --prod   # ตั้ง env NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
```
