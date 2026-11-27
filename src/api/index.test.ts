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

  it('uses the hybrid adapter when NEXT_PUBLIC_API_URL is set', () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    jest.isolateModules(() => {
      const { api, isMockApi } = require('./index');
      expect(api).toBe(require('./hybrid/adapter').hybridApi);
      expect(isMockApi).toBe(false);
    });
  });
});
