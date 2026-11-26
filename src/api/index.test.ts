describe('api switch', () => {
  const OLD = process.env.NEXT_PUBLIC_API_URL;
  afterEach(() => {
    if (OLD === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = OLD;
  });

  it('uses the mock by default', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    jest.isolateModules(() => {
      const { api } = require('./index');
      const { mockApi } = require('./mock/adapter');
      expect(api).toBe(mockApi);
      expect(require('./index').isMockApi).toBe(true);
    });
  });

  it('uses the http stub when NEXT_PUBLIC_API_URL is set', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    let stub: unknown;
    let api: any;
    jest.isolateModules(() => {
      api = require('./index').api;
      stub = require('./http').httpApi;
    });
    expect(api).toBe(stub);
    jest.isolateModules(() => expect(require('./index').isMockApi).toBe(false));
    await expect(api.listTenders({ filters: {}, sort: null, page: 1, pageSize: 1 })).rejects.toThrow(
      /not implemented/,
    );
  });
});
