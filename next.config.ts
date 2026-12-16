import type { NextConfig } from "next";
import "./src/env.config";

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  redirects: () =>
    Promise.resolve([
      {
        source: "/feed",
        destination: "/",
        permanent: true,
      },
    ]),
  experimental: {
    authInterrupts: true,
  },
};

export default nextConfig;
