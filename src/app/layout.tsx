import type { Metadata } from "next";
import { Sarabun } from "next/font/google";
import "./globals.css";

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

export const metadata: Metadata = {
  title: "รายงานผลงานวิศวกรรมดีเด่น | สาขาวิศวกรรมไฟฟ้า",
  description: "จัดทำบัญชีแสดงปริมาณและคุณภาพผลงาน และรายงานผลงานวิศวกรรมดีเด่น สำหรับเลื่อนระดับใบอนุญาตวิศวกรไฟฟ้า พร้อม Export Word",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={sarabun.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
