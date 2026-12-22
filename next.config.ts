import type { NextConfig } from "next";
import { CITY_SLUG_ALIASES } from "./src/lib/cities";

const isDev = process.env.NODE_ENV === "development";

/**
 * Allows the resources the site loads: Next.js inline bootstrap scripts, Google Maps
 * (scripts, tiles, places), Supabase-hosted listing photos and videos, OpenStreetMap
 * tiles in the owner pin picker, and Google Maps embeds.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://maps.googleapis.com https://maps.gstatic.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.googleusercontent.com https://tile.openstreetmap.org",
  "font-src 'self' data: https://fonts.gstatic.com",
  `connect-src 'self'${isDev ? " ws: wss:" : ""} https://*.supabase.co https://*.googleapis.com https://*.gstatic.com https://*.google.com`,
  "media-src 'self' blob: https://*.supabase.co",
  "frame-src 'self' https://www.google.com https://maps.google.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return [
      ...Object.entries(CITY_SLUG_ALIASES).flatMap(([alias, slug]) => [
        { source: `/pgs/${alias}`, destination: `/pgs/${slug}`, permanent: true },
        { source: `/pgs/${alias}/:area`, destination: `/pgs/${slug}/:area`, permanent: true },
      ]),
      { source: "/register", destination: "/signup", permanent: false },
      {
        source: "/blog/findpggurugrambydailycommute",
        destination: "/blog/find-pg-gurugram-by-daily-commute",
        permanent: true,
      },
      {
        source: "/blog/md/findpggurugrambydailycommute",
        destination: "/blog/md/find-pg-gurugram-by-daily-commute",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
