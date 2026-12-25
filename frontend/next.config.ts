import type { NextConfig } from "next";

// Di Vercel, /api/* diarahkan ke service FastAPI oleh vercel.json.
// Rewrite ini hanya untuk pengembangan lokal.
const nextConfig: NextConfig = {
  async rewrites() {
    if (process.env.VERCEL) return [];
    const backend = process.env.BACKEND_URL ?? "http://127.0.0.1:8000";
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
};

export default nextConfig;
