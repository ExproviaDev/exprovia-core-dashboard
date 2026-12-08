import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Docker: .next/standalone has its own server.js + only the node_modules it needs
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
