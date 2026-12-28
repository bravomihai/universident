import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Profile photos must always pass through the application's access checks.
  images: {
    localPatterns: [
      { pathname: "/branding/**", search: "" },
      { pathname: "/team/**", search: "" },
    ],
  },
  output: "standalone",
  experimental: {
    agentUpgrade: "security",
    // Avoid a Fast Refresh reload loop after restarting with a warm dev cache.
    // https://github.com/vercel/next.js/issues/100251
    turbopackFileSystemCacheForDev: false,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
