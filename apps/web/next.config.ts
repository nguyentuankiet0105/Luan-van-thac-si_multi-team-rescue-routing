import type { NextConfig } from "next";

const api = process.env.RESCUE_API ?? "http://localhost:8000";

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: __dirname,
  rewrites: async () => [{ source: "/api/:path*", destination: `${api}/api/:path*` }],
};

export default config;
