import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

// The browser only talks to this origin: every upstream feed is proxied by an
// API route, the map is bundled Natural Earth land (no tile server), and the
// third-party assets are the Google Fonts stylesheet and, only while the map's
// SAT layer is on, NASA GIBS imagery tiles (gibs.earthdata.nasa.gov, covered by
// img-src https:; CORS-enabled, read back into a canvas to spot empty days). Inline scripts stay allowed
// because Next's App Router hydration and the theme-init script in layout.tsx
// are inline (a nonce would need middleware and dynamic rendering). Dev adds
// eval and the HMR websocket.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https:",
  `connect-src 'self'${dev ? " ws: wss:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Emit a self-contained server bundle for a slim Docker runtime image
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Disable Next.js fetch cache globally — we handle our own polling intervals
  experimental: {
    // Next 16.4+ stops `next build` when an AI agent runs it on a version with a known advisory; opted out 2026-11-17 (npm audit + Dependabot already report advisories).
    agentUpgrade: false,
    serverComponentsHmrCache: false,
  },
};

export default nextConfig;
