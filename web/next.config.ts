import type { NextConfig } from "next";

const engine = process.env.BV_ENGINE_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  // One self-contained server for the Docker image (see Dockerfile).
  output: "standalone",
  // The chart engine (Python, Swiss Ephemeris) serves /api; the web app proxies to it.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${engine}/api/:path*` }];
  },
};

export default nextConfig;
