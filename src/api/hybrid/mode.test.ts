describe('data mode and deployment marker', () => {
  const oldUrl = process.env.NEXT_PUBLIC_API_URL;
  const oldMode = process.env.NEXT_PUBLIC_DATA_MODE;

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = oldUrl;
    if (oldMode === undefined) delete process.env.NEXT_PUBLIC_DATA_MODE;
    else process.env.NEXT_PUBLIC_DATA_MODE = oldMode;
  });

  const loadMode = () => {
    let loaded!: typeof import('./mode');
    jest.isolateModules(() => {
      loaded = require('./mode');
    });
    return loaded;
  };

  it('is fixtures whenever the API URL is empty, even if a live mode was supplied', () => {
    process.env.NEXT_PUBLIC_API_URL = '   ';
    process.env.NEXT_PUBLIC_DATA_MODE = 'work-v1';
    expect(loadMode().dataMode()).toBe('fixtures');
  });

  it('defaults a configured API URL to read-v1 and accepts an explicit work-v1', () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    delete process.env.NEXT_PUBLIC_DATA_MODE;
    expect(loadMode().dataMode()).toBe('read-v1');
    process.env.NEXT_PUBLIC_DATA_MODE = 'work-v1';
    expect(loadMode().dataMode()).toBe('work-v1');
  });

  it('reads the marker from the current origin without cache', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    process.env.NEXT_PUBLIC_DATA_MODE = 'read-v1';
    const fetch = jest.fn(async () => ({ ok: true, json: async () => ({ mode: 'read-v1' }) })) as unknown as typeof global.fetch;
    global.fetch = fetch;
    await loadMode().assertCurrentMode();
    expect(fetch).toHaveBeenCalledWith(new URL('/data-mode.json', window.location.origin), expect.objectContaining({ cache: 'no-store' }));
  });

  it('bounds a marker response whose headers arrive but body never finishes', async () => {
    jest.useFakeTimers();
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    process.env.NEXT_PUBLIC_DATA_MODE = 'read-v1';
    global.fetch = jest.fn(async () => ({ ok: true, json: () => new Promise(() => undefined) })) as unknown as typeof global.fetch;
    const { assertCurrentMode, MODE_CHECK_TIMEOUT_MS } = loadMode();
    const check = assertCurrentMode();
    const rejected = expect(check).rejects.toThrow('Изменение не отправлено');
    await jest.advanceTimersByTimeAsync(MODE_CHECK_TIMEOUT_MS + 1);
    await rejected;
  });
});

describe('mode-specific local storage', () => {
  const oldUrl = process.env.NEXT_PUBLIC_API_URL;
  const oldMode = process.env.NEXT_PUBLIC_DATA_MODE;

  afterEach(() => {
    jest.resetModules();
    window.localStorage.clear();
    if (oldUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = oldUrl;
    if (oldMode === undefined) delete process.env.NEXT_PUBLIC_DATA_MODE;
    else process.env.NEXT_PUBLIC_DATA_MODE = oldMode;
  });

  const keysFor = (url: string, mode?: string) => {
    process.env.NEXT_PUBLIC_API_URL = url;
    if (mode === undefined) delete process.env.NEXT_PUBLIC_DATA_MODE;
    else process.env.NEXT_PUBLIC_DATA_MODE = mode;
    let store!: typeof import('../mock/store');
    jest.isolateModules(() => {
      store = require('../mock/store');
    });
    return store;
  };

  it('keeps legacy demo edits for fixtures and read-v1', () => {
    const fixtures = keysFor('');
    expect([fixtures.STORAGE_KEY, fixtures.DELETED_KEY, fixtures.ASPECTS_KEY]).toEqual([
      'aiforge.demo.v1',
      'aiforge.demo.deleted.v1',
      'aiforge.api.overlay.v1',
    ]);
    const read = keysFor('https://api.example.test', 'read-v1');
    expect([read.STORAGE_KEY, read.DELETED_KEY, read.ASPECTS_KEY]).toEqual([
      'aiforge.demo.v1',
      'aiforge.demo.deleted.v1',
      'aiforge.api.overlay.v1',
    ]);
  });

  it('uses a separate complete area for work-v1 and does not clear legacy edits', () => {
    window.localStorage.setItem('aiforge.demo.v1', '{"legacy":true}');
    window.localStorage.setItem('aiforge.demo.deleted.v1', '["legacy"]');
    window.localStorage.setItem('aiforge.api.overlay.v1', '{"legacy":["status"]}');
    const work = keysFor('https://api.example.test', 'work-v1');
    expect([work.STORAGE_KEY, work.DELETED_KEY, work.ASPECTS_KEY]).toEqual([
      'aiforge.work.v1',
      'aiforge.work.deleted.v1',
      'aiforge.work.overlay.v1',
    ]);
    work.resetStore();
    expect(window.localStorage.getItem('aiforge.demo.v1')).toBe('{"legacy":true}');
    expect(window.localStorage.getItem('aiforge.demo.deleted.v1')).toBe('["legacy"]');
    expect(window.localStorage.getItem('aiforge.api.overlay.v1')).toBe('{"legacy":["status"]}');
  });
});
