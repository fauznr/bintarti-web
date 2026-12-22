import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "eehktxhhpsdffpwlxghm.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://unpkg.com https://va.vercel-scripts.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://eehktxhhpsdffpwlxghm.supabase.co https://unpkg.com https://api.qrserver.com; media-src 'self' data: blob: https://eehktxhhpsdffpwlxghm.supabase.co https://cdn.pixabay.com https:; connect-src 'self' https://eehktxhhpsdffpwlxghm.supabase.co wss://eehktxhhpsdffpwlxghm.supabase.co; frame-src 'self' https://www.google.com https://maps.google.com https://www.youtube.com https://challenges.cloudflare.com; worker-src 'self';"
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload"
          },
          {
            key: "X-Frame-Options",
            value: "DENY"
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff"
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin"
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=(), geolocation=()"
          }
        ]
      }
    ];
  },
  async rewrites() {
    return [
      {
        source: '/:id',
        destination: '/sandbox-tema/:id',
      },
    ];
  }
};

export default nextConfig;
