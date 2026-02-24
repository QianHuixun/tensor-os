import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.PLAYWRIGHT_TEST === "true" ? ".next-playwright" : ".next",
  async redirects() {
    return [
      {
        source: "/",
        destination: "/workbench/dataprepara/data-labeling",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
