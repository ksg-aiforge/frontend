/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [{ source: '/', destination: '/tenders', permanent: false }];
  },
};

module.exports = nextConfig;
