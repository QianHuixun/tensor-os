import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.PLAYWRIGHT_TEST === "true" ? ".next-playwright" : ".next",
  async redirects() {
    return [
      {
        source: "/",
        destination: "/workbench/concept",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
