import type { NextConfig } from 'next';

const config: NextConfig = {
  turbopack: { root: __dirname },
  async redirects() {
    return [
      { source: '/board', destination: '/app/board.html', permanent: false },
      { source: '/play', destination: '/app/board.html', permanent: false },
    ];
  },
};
export default config;
