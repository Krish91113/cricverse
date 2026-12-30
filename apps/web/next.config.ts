import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@cricverse/shared-types', '@cricverse/game-rules'],
  reactStrictMode: true,
};

export default nextConfig;
