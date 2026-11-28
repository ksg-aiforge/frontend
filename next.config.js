/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Docker image.
  output: 'standalone',
  // One build worker keeps a local build inside the memory budget; CI builds use all cores.
  ...(process.env.CI ? {} : { experimental: { cpus: 1 } }),
  // Import tabler icons one by one instead of the whole barrel. Every named import from the package
  // becomes a file path, so a type must come through `import type { ... }` (it has no file).
  // The per-icon files are ES modules; transpiling them lets webpack bundle them for the server build too
  // (Node 18, used by the Docker image, cannot require() an ES module).
  transpilePackages: ['@tabler/icons-react'],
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
  async rewrites() {
    const api = (process.env.NEXT_PUBLIC_API_URL ?? '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(api)) return [];
    const origin = api.endsWith('/api/v1') ? api.slice(0, -'/api/v1'.length) : api;
    return ['preview.pdf', 'original'].map((file) => {
      const source = `/api/v1/tenders/:id/files/:fileId/${file}`;
      return { source, destination: origin + source };
    });
  },
  async headers() {
    return [
      {
        source: '/data-mode.json',
        headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }],
      },
    ];
  },
};

module.exports = nextConfig;
