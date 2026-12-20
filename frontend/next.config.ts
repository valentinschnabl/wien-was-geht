import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// The browser fetches events from the NestJS API directly
const apiOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000").origin;
  } catch {
    return "http://localhost:3000";
  }
})();

// CSP without nonces (see the Next.js CSP guide): nonces would force dynamic
// rendering on every request and rule out page caching. 'unsafe-inline' is
// needed for Next's inline bootstrap scripts; the policy still blocks external
// scripts, framing, plugins and <base> hijacking, and limits where data can go.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Event images come from many third-party hosts; map tiles from Esri
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' ${apiOrigin}${isDev ? " ws: http://localhost:*" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Geolocation is used for distances on our own page only
  {
    key: "Permissions-Policy",
    value: "geolocation=(self), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  // Don't advertise the framework in an x-powered-by header
  poweredByHeader: false,
  images: {
    // The site does not use next/image; switching the Image Optimization API off
    // removes /_next/image as an attack surface (several past Next.js advisories
    // were SSRF/RCE issues in the optimizer).
    unoptimized: true,
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  // English used to be "?lang=en" on the German URLs; it now has its own /en pages
  async redirects() {
    const hasLangEn = [{ type: "query" as const, key: "lang", value: "en" }];
    return [
      { source: "/", has: hasLangEn, destination: "/en", permanent: true },
      {
        source: "/:path((?!en$|en/|_next/|api/).+)",
        has: hasLangEn,
        destination: "/en/:path",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
