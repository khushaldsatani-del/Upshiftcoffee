/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // no Next.js dev badge (the round "N" in the corner) while developing
  devIndicators: false,
  // three.js ships modern ESM; let Next compile it for consistent builds
  transpilePackages: ['three'],
  async headers() {
    return [
      {
        // 3D models rarely change: cache them hard
        source: '/models/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ]
  },
}

export default nextConfig
