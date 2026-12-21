import type { NextConfig } from 'next';
import redirectsData from './src/data/redirects.json';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
  async redirects() {
    return (redirectsData as Array<{ source: string; destination: string; permanent: boolean }>)
      .filter((r) => r.source && r.destination && !r.source.includes('%'))
      .map((r) => ({
        source: r.source,
        destination: r.destination,
        permanent: r.permanent ?? true,
      }));
  },
};

export default nextConfig;
