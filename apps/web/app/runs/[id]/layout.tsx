import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";

/** Bản tĩnh cần biết trước mọi lần chạy; bản chạy cùng API thì dựng trang khi có người mở. */
export function generateStaticParams(): { id: string }[] {
  const index = join(process.cwd(), "public", "data", "runs", "index.json");
  if (process.env.RESCUE_STATIC !== "1" || !existsSync(index)) return [];
  return (JSON.parse(readFileSync(index, "utf8")) as { id: string }[]).map(({ id }) => ({ id }));
}

export default function RunLayout({ children }: { children: ReactNode }) {
  return children;
}
