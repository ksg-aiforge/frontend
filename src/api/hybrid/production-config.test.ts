describe('production deployment marker', () => {
  it('is served without caches so stale tabs see the current same-origin release', async () => {
    const config = require('../../../next.config.js');
    const headers = await config.headers();
    expect(headers).toContainEqual({
      source: '/data-mode.json',
      headers: [{ key: 'Cache-Control', value: 'no-store, max-age=0' }],
    });
  });
});

describe('tender file routes', () => {
  const previous = process.env.NEXT_PUBLIC_API_URL;
  afterEach(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = previous;
  });

  it.each(['https://api.example.test', 'https://api.example.test/api/v1/'])(
    'routes only the downloadable tender files to %s',
    async (api) => {
      process.env.NEXT_PUBLIC_API_URL = api;
      const config = require('../../../next.config.js');
      expect(await config.rewrites()).toEqual([
        {
          source: '/api/v1/tenders/:id/files/:fileId/preview.pdf',
          destination: 'https://api.example.test/api/v1/tenders/:id/files/:fileId/preview.pdf',
        },
        {
          source: '/api/v1/tenders/:id/files/:fileId/original',
          destination: 'https://api.example.test/api/v1/tenders/:id/files/:fileId/original',
        },
      ]);
    },
  );

  it('leaves an already same-origin API alone', async () => {
    process.env.NEXT_PUBLIC_API_URL = '/api/v1';
    const config = require('../../../next.config.js');
    expect(await config.rewrites()).toEqual([]);
  });
});
