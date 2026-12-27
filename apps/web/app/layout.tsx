import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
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
          <nav aria-label="Chính">
            <Link href="/">Lần chạy</Link><Link href="/uav">Ảnh UAV</Link><Link href="/report">Thực nghiệm</Link>
          </nav>
        </div>
        <main>{children}</main>
      </body>
    </html>
  );
}
