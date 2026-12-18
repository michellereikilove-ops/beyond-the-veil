import type { NextConfig } from "next";

const engine = process.env.BV_ENGINE_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // The chart engine (Python, Swiss Ephemeris) serves /api; the web app proxies to it.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${engine}/api/:path*` }];
  },
};

export default nextConfig;
