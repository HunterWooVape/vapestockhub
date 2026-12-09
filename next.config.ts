import type { NextConfig } from "next";
import { LEGACY_INVENTORY_BASE_PATH, WHOLESALE_BASE_PATH } from "./src/lib/routes";

const nextConfig: NextConfig = {
  reactCompiler: true,
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: LEGACY_INVENTORY_BASE_PATH,
        destination: WHOLESALE_BASE_PATH,
        permanent: true,
      },
      {
        source: `${LEGACY_INVENTORY_BASE_PATH}/:slug`,
        destination: `${WHOLESALE_BASE_PATH}/:slug`,
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
        ],
      },
    ]
  },
};

export default nextConfig;
