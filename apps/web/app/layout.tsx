import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { TopNav } from "@/components/ui";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lập kế hoạch tuyến cứu hộ đa đội",
  description: "Hỗ trợ lập kế hoạch tuyến cứu hộ dựa trên dữ liệu UAV và MMAS đa mục tiêu có ràng buộc",
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <div className="topbar">
          <Link href="/" className="brand">Tuyến cứu hộ đa đội</Link>
          <TopNav />
        </div>
        <main>{children}</main>
      </body>
    </html>
  );
}
