import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@mab/shared', '@mab/server'],
  allowedDevOrigins: ['127.0.0.1'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ]
  },
}

export default nextConfig
