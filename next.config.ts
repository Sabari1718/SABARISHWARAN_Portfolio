import type { NextConfig } from "next";

/** Sent with every response. Public pages may be framed only by this site (the admin's live preview). */
const baseHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
];

/** The admin panel and its API: never framed, cached or indexed. */
const adminHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "Cache-Control", value: "no-store, max-age=0" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // 75 = default; 90 = the personal portrait (opening poster, hero, About), where faces need the extra detail
    qualities: [75, 90],
  },
  async redirects() {
    return [
      { source: "/projects/va-groups", destination: "/projects/circuit-pointcare", permanent: true },
      { source: "/projects/va-groups-ecommerce", destination: "/projects/circuit-pointcare", permanent: true },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: baseHeaders },
      { source: "/admin", headers: adminHeaders },
      { source: "/admin/:path*", headers: adminHeaders },
      { source: "/api/admin/:path*", headers: adminHeaders },
    ];
  },
};

export default nextConfig;
