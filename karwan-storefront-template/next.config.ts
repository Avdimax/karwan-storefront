import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // HTTPS-only for a year once deployed. Production builds only, so local http dev is unaffected;
  // browsers ignore this header on plain-http responses anyway. No includeSubDomains/preload until
  // every subdomain of the real domain is known to serve HTTPS.
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }]
    : []),
  {
    // Report-Only until the policy is verified against real traffic.
    key: "Content-Security-Policy-Report-Only",
    value: [
      "default-src 'self'",
      "img-src 'self' data: blob: https://m.media-amazon.com https://images-na.ssl-images-amazon.com https://ae01.alicdn.com https://ae-pic-a1.aliexpress-media.com https://*.alicdn.com https://i.ebayimg.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      "m.media-amazon.com",
      "images-na.ssl-images-amazon.com",
      "ae01.alicdn.com",
      "ae-pic-a1.aliexpress-media.com",
      "*.alicdn.com",
      "i.ebayimg.com",
    ].map((hostname) => ({ protocol: "https" as const, hostname })),
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  reactStrictMode: false,
};

export default nextConfig;
