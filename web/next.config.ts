import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  transpilePackages: ['@store/shared'],
  turbopack: {
    root: path.resolve(__dirname, '..'),
  },
  experimental: {
    // Keep production builds memory-bounded on small VPS instances
    cpus: 1,
    memoryBasedWorkersCount: true,
    webpackMemoryOptimizations: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost', port: '4000' },
      { protocol: 'http', hostname: '127.0.0.1', port: '4000' },
      { protocol: 'https', hostname: '**' },
    ],
  },
};

export default nextConfig;
