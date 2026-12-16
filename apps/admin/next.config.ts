import path from 'node:path';
import type { NextConfig } from 'next';
import { buildSecurityHeaders } from '@promo/supabase/security';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  transpilePackages: [
    '@promo/shared-types',
    '@promo/shared-ui',
    '@promo/supabase',
    '@promo/validations',
  ],
  outputFileTracingRoot: path.join(__dirname, '../..'),
  turbopack: {
    root: path.join(__dirname, '../..'),
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: buildSecurityHeaders(),
      },
    ];
  },
};

export default nextConfig;
