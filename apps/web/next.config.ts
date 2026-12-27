import type { NextConfig } from "next";

// Hai chế độ: mặc định chạy cùng API; RESCUE_STATIC=1 xuất web tĩnh, dữ liệu nằm sẵn trong public/data.
const isStatic = process.env.RESCUE_STATIC === "1";
const api = process.env.RESCUE_API ?? "http://localhost:8000";
const basePath = isStatic ? (process.env.RESCUE_BASE_PATH ?? "") : "";

const config: NextConfig = {
  outputFileTracingRoot: __dirname,
  env: { NEXT_PUBLIC_STATIC: isStatic ? "1" : "", NEXT_PUBLIC_BASE_PATH: basePath },
  ...(isStatic
    ? { output: "export", basePath, trailingSlash: true }
    : {
        output: "standalone",
        rewrites: async () => [{ source: "/api/:path*", destination: `${api}/api/:path*` }],
      }),
};

export default config;
