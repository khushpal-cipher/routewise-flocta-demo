/** @type {import('next').NextConfig} */
const nextConfig = {
  images: { unoptimized: true },
  trailingSlash: true,
  async redirects() {
    return [{ source: "/compare", destination: "/sessions", permanent: false }];
  },
};
export default nextConfig;
