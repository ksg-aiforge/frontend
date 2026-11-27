import { call, MutationUncertainError, REQUEST_TIMEOUT_MS } from './rest';

describe('REST response timeout', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    jest.useFakeTimers();
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_API_URL;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('bounds a successful mutation response whose body never finishes', async () => {
    global.fetch = jest.fn(async () => ({ status: 200, ok: true, json: () => new Promise(() => undefined) })) as unknown as typeof fetch;
    const request = call('POST', '/tenders/x/comments', { body: { text: 'x' }, mutation: true });
    const rejected = expect(request).rejects.toBeInstanceOf(MutationUncertainError);
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS + 1);
    await rejected;
  });

  it('keeps an explicit 503 as a server error without treating it as an uncertain mutation', async () => {
    global.fetch = jest.fn(async () => ({ status: 503, ok: false, json: async () => ({ code: 'closed', message: 'closed' }) })) as unknown as typeof fetch;
    await expect(call('POST', '/tenders/x/comments', { body: { text: 'x' }, mutation: true })).rejects.toMatchObject({ status: 503, code: 'closed' });
  });
});
