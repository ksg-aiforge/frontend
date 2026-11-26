/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image.
  output: 'standalone',
  // Keep the build inside the session memory budget.
  experimental: { cpus: 1 },
  // Import tabler icons one by one instead of the whole barrel.
  modularizeImports: {
    '@tabler/icons-react': {
      transform: '@tabler/icons-react/dist/esm/icons/{{member}}',
    },
  },
  webpack: (config) => {
    // pdfjs-dist optionally requires the native `canvas`; the browser build does not need it.
    config.resolve.alias.canvas = false;
    // Static Onest fonts for the КП pdf: imported as URLs, fetched on click.
    config.module.rules.push({ test: /\.ttf$/, type: 'asset/resource' });
    return config;
  },
  async redirects() {
    return [{ source: '/', destination: '/tenders', permanent: false }];
  },
};

module.exports = nextConfig;
