import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // The archives' covers come from the API, at full size: the lists only need thumbnails
    localPatterns: [
      { pathname: "/covers/**", search: "" },
      { pathname: "/shadow/**", search: "" },
      { pathname: "/api/bsides/artwork" },
      { pathname: "/api/minidiscs/artwork" },
      { pathname: "/api/towering/artwork" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
        ],
      },
    ];
  },
};

export default nextConfig;
