import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // The site does not use next/image; switching the Image Optimization API off
    // removes /_next/image as an attack surface (several past Next.js advisories
    // were SSRF/RCE issues in the optimizer).
    unoptimized: true,
  },
};

export default nextConfig;
