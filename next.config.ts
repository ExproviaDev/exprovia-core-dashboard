import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Docker: .next/standalone has its own server.js + only the node_modules it needs
  output: 'standalone',
  cacheComponents: true,
  partialPrefetching: true,
  // The admin must never load inside another site's frame (clickjacking): CSP for current
  // browsers, X-Frame-Options for older ones
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
};

export default nextConfig;
