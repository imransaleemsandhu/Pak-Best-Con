import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const s3Public = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL) : null;
// Vercel Blob public stores are served from <store-id>.public.blob.vercel-storage.com.
const BLOB_HOST = "*.public.blob.vercel-storage.com";

/**
 * Content Security Policy. Next.js injects inline bootstrap scripts, so 'unsafe-inline' is required for
 * script-src unless every page is rendered dynamically with nonces (documented trade-off in SECURITY_MODEL.md).
 */
const TURNSTILE = "https://challenges.cloudflare.com";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${TURNSTILE}${isDev ? " 'unsafe-eval'" : ""}`,
  `frame-src ${TURNSTILE}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://${BLOB_HOST}${s3Public ? ` ${s3Public.origin}` : ""}`,
  "font-src 'self'",
  `connect-src 'self' ${TURNSTILE}${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  // Default ".next". NEXT_DIST_DIR lets a second local server (e.g. E2E with EMAIL_PROVIDER=outbox) run beside the
  // everyday dev server without sharing its build directory or lock.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  // Server Function argument logging would print passwords and personal data to the terminal — keep it off.
  logging: { serverFunctions: false },
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 480, 640, 768, 1024, 1280, 1600, 1920],
    imageSizes: [64, 96, 128, 192, 256, 384],
    localPatterns: [{ pathname: "/images/**" }, { pathname: "/uploads/**" }],
    remotePatterns: [
      { protocol: "https", hostname: BLOB_HOST, pathname: "/**" },
      ...(s3Public ? [{ protocol: s3Public.protocol.replace(":", "") as "https" | "http", hostname: s3Public.hostname, pathname: "/**" }] : []),
    ],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  serverExternalPackages: ["@node-rs/argon2", "sharp"],
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
    // Keep the build within the memory available on modest machines.
    cpus: 2,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
    ];
  },
};

export default nextConfig;
