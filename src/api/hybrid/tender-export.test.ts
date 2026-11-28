import { fetchTendersXlsx } from './adapter';

const MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const URL = 'https://api.example.test';
const COLS = ['score', 'title', 'vendors', 'customer', 'source', 'deadline', 'nmc', 'offer', 'status'];
const originalFetch = global.fetch;
const originalURL = process.env.NEXT_PUBLIC_API_URL;

function response(blob: Blob, disposition = 'attachment; filename="zayavki-2026-11-28.xlsx"') {
  return {
    status: 200,
    ok: true,
    headers: new Headers({ 'Content-Type': blob.type, 'Content-Disposition': disposition }),
    blob: async () => blob,
  } as Response;
}

beforeEach(() => {
  process.env.NEXT_PUBLIC_API_URL = URL;
  jest.useFakeTimers();
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalURL === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = originalURL;
  jest.useRealTimers();
});

it('downloads a server XLSX with the active list query after the list timeout', async () => {
  const blob = new Blob(['workbook'], { type: MIME });
  const fetchMock = jest.fn(() => new Promise<Response>((resolve) => setTimeout(() => resolve(response(blob)), 3800)));
  global.fetch = fetchMock;
  const request = fetchTendersXlsx({
    filters: { text: '  закупка +  ', source: ['rts', 'sber'], status: ['new'], includeArchived: true, nmcMin: 0 },
    sort: { key: 'vendor', dir: 'desc' },
  }, COLS);
  await jest.advanceTimersByTimeAsync(3800);
  await expect(request).resolves.toEqual({ blob, fileName: 'zayavki-2026-11-28.xlsx' });

  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = (fetchMock as jest.Mock).mock.calls[0];
  const parsed = new globalThis.URL(url);
  expect(parsed.origin + parsed.pathname).toBe(URL + '/api/v1/tenders/export.xlsx');
  expect(Array.from(parsed.searchParams)).toEqual([
    ['q', 'закупка +'], ['source', 'rts'], ['source', 'sber'], ['status', 'new'], ['nmcMin', '0'],
    ['includeArchived', 'true'], ['hideUnmatchedProducts', 'true'], ['sort', 'vendor:desc'], ['columns', COLS.join(',')],
  ]);
  expect(options.headers['X-User-Name']).toBeDefined();
});

it.each([400, 501, 503])('rejects HTTP %s without downloading fixtures', async (status) => {
  global.fetch = jest.fn(async () => ({ status, ok: false })) as unknown as typeof fetch;
  await expect(fetchTendersXlsx({ filters: {}, sort: null }, COLS)).rejects.toMatchObject({ status });
});

it('rejects a successful response with the wrong media type', async () => {
  global.fetch = jest.fn(async () => response(new Blob(['error'], { type: 'text/html' })));
  await expect(fetchTendersXlsx({ filters: {}, sort: null }, COLS)).rejects.toThrow();
});

it('rejects a stalled body when the export deadline expires', async () => {
  global.fetch = jest.fn(async () => ({
    ...response(new Blob([], { type: MIME })),
    blob: () => new Promise(() => undefined),
  })) as unknown as typeof fetch;
  const request = expect(fetchTendersXlsx({ filters: {}, sort: null }, COLS)).rejects.toThrow();
  await jest.advanceTimersByTimeAsync(60001);
  await request;
});

it('does not use a misleading attachment file name', async () => {
  global.fetch = jest.fn(async () => response(new Blob(['xlsx'], { type: MIME }), 'attachment; filename="../file.exe"'));
  await expect(fetchTendersXlsx({ filters: {}, sort: null }, COLS)).resolves.toMatchObject({ fileName: undefined });
});
