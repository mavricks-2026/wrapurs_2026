/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ] },
      ...["/admin/:path*", "/account/:path*", "/order/:path*", "/checkout", "/cart", "/wishlist", "/login", "/register"]
        .map(source => ({ source, headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] })),
    ];
  },
  // Silence the "multiple lockfiles" warning when a parent folder has a lockfile.
  outputFileTracingRoot: process.cwd(),
  images: {
    // Local design assets live in /public/images. Remote patterns are here
    // so you can later point straight at Cloudinary / S3 without code changes.
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
  experimental: {
    optimizePackageImports: ["framer-motion"],
  },
};

export default nextConfig;
