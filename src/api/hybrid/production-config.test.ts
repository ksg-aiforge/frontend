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
