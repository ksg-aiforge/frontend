/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image.
  output: 'standalone',
  async redirects() {
    return [{ source: '/', destination: '/tenders', permanent: false }];
  },
};

module.exports = nextConfig;
