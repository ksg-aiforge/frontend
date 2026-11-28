import type { FeedEntry, TenderDetail } from '@/model/tender';
import { DEFAULT_NOW, resetServerClock, serverNow } from '../clock';
import { mockApi } from '../mock/adapter';
import { getAspects } from '../mock/store';
import { hybridApi, lastFallbacks, sameProposal } from './adapter';
import { ApiError, MutationUncertainError, MutationUnconfirmedError } from './rest';

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response> | never;
const json = (status: number, body?: unknown) => ({ status, ok: status >= 200 && status < 300, json: async () => body }) as unknown as Response;

let handler: Handler;
let markerHandler: Handler;
const calls: { method: string; url: URL; init: RequestInit }[] = [];
const markerCalls: { url: URL; init: RequestInit }[] = [];

const toSummary = (d: TenderDetail) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { items, files, comments, decisionHistory, proposal, ...summary } = d;
  return summary;
};

let server: TenderDetail;
const list = (...rows: TenderDetail[]) => json(200, { items: rows.map(toSummary), total: rows.length, updatedAt: '2026-12-02T06:00:00Z', sources: [{ source: 'tektorg', ok: true }] });

beforeEach(async () => {
  process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
  window.localStorage.clear();
  await mockApi.resetDemo();
  calls.length = 0;
  markerCalls.length = 0;
  const base = (await mockApi.getTender('tnd-12'))!;
  server = { ...base, id: 'srv-1', comments: [], commentsCount: 0 };
  handler = (url, init) => {
    if (url.pathname === '/api/v1/tenders/srv-1/comments' && init.method === 'GET') return json(200, { items: [] });
    if (url.pathname === '/api/v1/tenders/srv-1') return json(200, server);
    return json(501, { code: 'not_implemented', message: 'later' });
  };
  markerHandler = () => json(200, { mode: 'read-v1' });
  global.fetch = jest.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    if (url.pathname === '/data-mode.json') {
      markerCalls.push({ url, init });
      return markerHandler(url, init);
    }
    calls.push({ method: init.method ?? 'GET', url, init });
    return handler(url, init);
  }) as unknown as typeof fetch;
});

afterEach(() => {
  delete process.env.NEXT_PUBLIC_API_URL;
  jest.useRealTimers();
  resetServerClock();
});

const status = (d: TenderDetail | null) => d?.status;

describe('hybrid adapter: server clock (F-7)', () => {
  beforeEach(() => resetServerClock());

  it('takes now from the list answer; the app clock is server time plus elapsed time', async () => {
    const t0 = Date.now();
    handler = () => json(200, { items: [], total: 0, updatedAt: '2026-12-02T06:00:00Z', sources: [], now: '2030-01-01T00:00:00Z' });
    await hybridApi.listTenders({ filters: {}, sort: null, page: 1, pageSize: 10 });
    const at = serverNow();
    expect(at).not.toBeNull();
    // The browser clock is ~now; the server says 2030-01-01: the app clock follows the server, not the browser.
    expect(Math.abs(at!.getTime() - Date.parse('2030-01-01T00:00:00Z'))).toBeLessThan(Date.now() - t0 + 2000);
    expect(serverNow(Date.now() + 60_000)!.getTime() - at!.getTime()).toBeGreaterThanOrEqual(59_000);
  });

  it('takes now from the detail answer', async () => {
    handler = () => json(200, { ...server, now: '2031-05-05T12:00:00Z' });
    await hybridApi.getTender('srv-1');
    expect(Math.abs(serverNow()!.getTime() - Date.parse('2031-05-05T12:00:00Z'))).toBeLessThan(2000);
  });

  it('without now in the answers the snapshot clock stays (no offset), and the list still loads', async () => {
    handler = (url) => (url.pathname.endsWith('/srv-1') ? json(200, server) : list(server));
    const r = await hybridApi.listTenders({ filters: {}, sort: null, page: 1, pageSize: 10 });
    expect(r.items).toHaveLength(1);
    await hybridApi.getTender('srv-1');
    expect(serverNow()).toBeNull();
  });

  it('a failed live list read does not set the server clock', async () => {
    await expect(hybridApi.listTenders({ filters: {}, sort: null, page: 1, pageSize: 10 }))
      .rejects.toMatchObject({ reason: 'not_implemented' });
    expect(serverNow()).toBeNull();
  });
});

describe('hybrid adapter', () => {
  it('reads comments without requesting the tender detail', async () => {
    const entry = {
      id: 'comment-1', kind: 'comment', authorName: 'Менеджер', createdAt: '2026-12-02T06:00:00Z', text: 'Проверить лицензию',
    };
    handler = (url) => url.pathname === '/api/v1/tenders/srv-1/comments'
      ? json(200, { items: [entry] })
      : json(404, {});
    await expect(hybridApi.listComments('srv-1')).resolves.toEqual([entry]);
    expect(calls.map((c) => c.url.pathname)).toEqual(['/api/v1/tenders/srv-1/comments']);
  });

  it('does not save a comment locally when the live endpoint is unavailable', async () => {
    await expect(hybridApi.addComment('srv-1', 'Проверить лицензию', 'Менеджер'))
      .rejects.toMatchObject({ reason: 'not_implemented' });
    expect(getAspects('srv-1')).toEqual([]);
  });

  it('reads from the server and sends the author in X-User-Name (URL-encoded)', async () => {
    const d = await hybridApi.getTender('srv-1');
    expect(d?.id).toBe('srv-1');
    expect(calls[0].url.href).toBe('https://api.example.test/api/v1/tenders/srv-1');
    expect((calls[0].init.headers as Record<string, string>)['X-User-Name']).toBe(encodeURIComponent('Менеджер'));
  });

  it('keeps /api/v1 from the configured URL once', async () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test/api/v1/';
    await hybridApi.getTender('srv-1');
    expect(calls[0].url.href).toBe('https://api.example.test/api/v1/tenders/srv-1');
  });

  it('501 on one method falls back to the mock for that method only; the others keep using the server', async () => {
    const d = await hybridApi.setStatus('srv-1', 'excluded', { comment: 'не наш', expectedStatus: 'new' });
    expect(calls.map((c) => `${c.method} ${c.url.pathname}`)).toEqual([
      'GET /api/v1/tenders/srv-1',
      'POST /api/v1/tenders/srv-1/status',
      'GET /api/v1/tenders/srv-1',
    ]);
    expect(JSON.parse(calls[1].init.body as string)).toEqual({ status: 'excluded', comment: 'не наш', expectedStatus: 'new' });
    expect(d.status).toBe('excluded');
    expect(d.comments.at(-1)).toMatchObject({ kind: 'status_change', fromStatus: 'new', toStatus: 'excluded', text: 'не наш', authorName: 'Менеджер' });
    expect(lastFallbacks().at(-1)).toMatchObject({ method: 'setStatus', reason: 'not_implemented' });

    // The read still asks the server and shows the overlay on top.
    calls.length = 0;
    const again = await hybridApi.getTender('srv-1');
    expect(calls).toHaveLength(1);
    expect(status(again)).toBe('excluded');
    expect(again?.commentsCount).toBe(1);
    expect(await hybridApi.listComments('srv-1')).toHaveLength(1);
  });

  it('reports a lost comment response without a local overlay', async () => {
    handler = (url, init) => {
      if (init.method === 'POST') throw new TypeError('Failed to fetch');
      return json(200, server);
    };
    await expect(hybridApi.addComment('srv-1', 'привет', 'Менеджер')).rejects.toMatchObject({ reason: 'network' });
    expect(lastFallbacks().at(-1)?.method).not.toBe('addComment');
    expect(getAspects('srv-1')).toEqual([]);
  });

  it('does not send a mutation when the same-origin deployment marker changed', async () => {
    markerHandler = () => json(200, { mode: 'work-v1' });
    await expect(hybridApi.addComment('srv-1', 'не отправлять', 'Менеджер')).rejects.toThrow('Перезагрузите страницу');
    expect(markerCalls).toHaveLength(1);
    expect(calls).toHaveLength(0);
  });

  it('does not send a mutation when the deployment marker is unavailable', async () => {
    markerHandler = () => json(503, { code: 'unavailable' });
    await expect(hybridApi.addComment('srv-1', 'не отправлять', 'Менеджер')).rejects.toThrow('Изменение не отправлено');
    expect(calls).toHaveLength(0);
  });

  it('verifies an invalid successful mutation shape by a direct GET', async () => {
    const committed = {
      ...server,
      status: 'excluded' as const,
      comments: [{ id: 'status-1', kind: 'status_change' as const, authorName: 'Менеджер', createdAt: '2026-12-02T06:00:00Z', text: '', fromStatus: 'new' as const, toStatus: 'excluded' as const }],
      commentsCount: 1,
    };
    handler = (_url, init) => {
      if (init.method === 'POST') {
        server = committed;
        return json(200, { id: 'broken' });
      }
      return json(200, server);
    };
    await expect(hybridApi.setStatus('srv-1', 'excluded', {})).resolves.toMatchObject({ status: 'excluded' });
    expect(calls.map((c) => c.method)).toEqual(['GET', 'POST', 'GET']);
    expect(getAspects('srv-1')).toEqual([]);
  });

  it('verifies a truncated successful mutation body by a direct GET', async () => {
    const committed = {
      ...server,
      status: 'excluded' as const,
      comments: [{ id: 'status-1', kind: 'status_change' as const, authorName: 'Менеджер', createdAt: '2026-12-02T06:00:00Z', text: '', fromStatus: 'new' as const, toStatus: 'excluded' as const }],
      commentsCount: 1,
    };
    handler = (_url, init) => {
      if (init.method === 'POST') {
        server = committed;
        return { status: 200, ok: true, json: async () => { throw new SyntaxError('truncated'); } } as unknown as Response;
      }
      return json(200, server);
    };
    await expect(hybridApi.setStatus('srv-1', 'excluded', {})).resolves.toMatchObject({ status: 'excluded' });
    expect(calls.map((c) => c.method)).toEqual(['GET', 'POST', 'GET']);
  });

  it('does not confirm a lost POST based on an identical comment from another browser', async () => {
    const items: FeedEntry[] = [];
    handler = (url, init) => {
      if (init.method === 'POST') {
        items.push({ id: 'other-browser', kind: 'comment', authorName: 'Менеджер', createdAt: '2026-12-02T06:00:00Z', text: 'одинаковый' });
        server = { ...server, commentsCount: 1 };
        throw new TypeError('connection lost');
      }
      return url.pathname.endsWith('/comments') ? json(200, { items }) : json(200, server);
    };

    await expect(hybridApi.addComment('srv-1', 'одинаковый', 'Менеджер')).rejects.toBeInstanceOf(MutationUncertainError);
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
    expect(getAspects('srv-1')).toEqual([]);
  });

  it('treats an invalid success response as an uncertain comment write', async () => {
    handler = () => json(200, { unexpected: true });
    await expect(hybridApi.addComment('srv-1', 'комментарий', 'Менеджер'))
      .rejects.toMatchObject({ reason: 'invalid' });
    expect(calls.map((c) => `${c.method} ${c.url.pathname}`)).toEqual(['POST /api/v1/tenders/srv-1/comments']);
    expect(getAspects('srv-1')).toEqual([]);
  });

  it('a pre-existing target status cannot confirm a new command after its response is lost', async () => {
    server = { ...server, status: 'excluded' };
    handler = (_url, init) => {
      if (init.method === 'POST') throw new TypeError('connection lost');
      return json(200, server);
    };
    await expect(hybridApi.setStatus('srv-1', 'excluded', { expectedStatus: 'new' })).rejects.toBeInstanceOf(MutationUnconfirmedError);
    expect(calls.filter((call) => call.method === 'POST')).toHaveLength(1);
  });

  it('reports an uncertain comment write when the POST times out', async () => {
    jest.useFakeTimers();
    handler = (url, init) => {
      if (init.method !== 'POST') return json(200, server);
      return new Promise((_, reject) => init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))) as never;
    };
    const p = hybridApi.addComment('srv-1', 'медленно', 'Менеджер');
    const rejected = expect(p).rejects.toMatchObject({ reason: 'timeout' });
    await jest.advanceTimersByTimeAsync(3100);
    await rejected;
    expect(lastFallbacks().at(-1)?.method).not.toBe('addComment');
  });

  it('a server answer that says no (409) is an error, not a fallback, and leaves no overlay', async () => {
    handler = (url, init) => (init.method === 'POST' ? json(409, { code: 'status_conflict', message: 'moved' }) : json(200, server));
    await expect(hybridApi.setStatus('srv-1', 'excluded', {})).rejects.toBeInstanceOf(ApiError);
    expect(getAspects('srv-1')).toEqual([]);
  });

  it('a server success wins and drops the overlay of what it wrote', async () => {
    await hybridApi.setStatus('srv-1', 'excluded', { comment: 'локально' });
    expect(getAspects('srv-1').sort()).toEqual(['comments', 'status']);
    const serverNow: TenderDetail = { ...server, status: 'declined', comments: [{ id: 's1', kind: 'status_change', authorName: 'Менеджер', createdAt: '2026-12-02T06:00:00Z', text: '', fromStatus: 'new', toStatus: 'declined' }], commentsCount: 1 };
    handler = (url, init) => (init.method === 'POST' ? json(200, serverNow) : json(200, server));
    const d = await hybridApi.setStatus('srv-1', 'declined', {});
    expect(d.status).toBe('declined');
    expect(d.comments.map((c) => c.id)).toEqual(['s1']);
    expect(getAspects('srv-1')).toEqual([]);
    // Reads now show the server alone.
    handler = () => json(200, serverNow);
    expect(status(await hybridApi.getTender('srv-1'))).toBe('declined');
  });

  it('keeps local status changes alongside comments saved on the server', async () => {
    const status = await hybridApi.setStatus('srv-1', 'excluded', {});
    const statusId = status.comments[0].id;
    const items: FeedEntry[] = [];
    handler = (url, init) => {
      if (init.method === 'POST' && url.pathname.endsWith('/comments')) {
        items.push({ id: 's2', kind: 'comment', authorName: 'Менеджер', createdAt: '2026-12-03T06:00:00Z', text: 'x' });
        server = { ...server, commentsCount: 1 };
        return json(200, server);
      }
      return url.pathname.endsWith('/comments') ? json(200, { items }) : json(200, server);
    };
    await expect(hybridApi.addComment('srv-1', 'x', 'Менеджер')).resolves.toMatchObject({ status: 'excluded', commentsCount: 2 });
    await expect(hybridApi.getTender('srv-1')).resolves.toMatchObject({ status: 'excluded', commentsCount: 2 });
    expect((await hybridApi.listComments('srv-1')).map((entry) => entry.id)).toEqual([statusId, 's2']);
    expect(getAspects('srv-1').sort()).toEqual(['comments', 'status']);
  });

  it('saveProposal and the feed rules work on a server tender through the overlay', async () => {
    const draft = { ...server.proposal.system, payment: 'prepay' as const, deliveryDate: '2026-12-20', validUntil: '2026-12-31' };
    const p = await hybridApi.saveProposal('srv-1', draft, DEFAULT_NOW);
    expect(p.saved?.savedAt).toBe(DEFAULT_NOW.toISOString());
    const d = (await hybridApi.getTender('srv-1'))!;
    expect(d.status).toBe('quote_ready');
    expect(d.offerRub).toBeGreaterThan(0);
    expect(d.comments.at(-1)).toMatchObject({ authorName: 'Система', toStatus: 'quote_ready' });
    // «КП готово» → «Подана» now passes the rule that needs a saved КП.
    expect((await hybridApi.setStatus('srv-1', 'submitted', {})).status).toBe('submitted');
  });

  it('does not send manualCheck/manualCheckNote in the saveProposal body', async () => {
    const rows = [{ id: 'r1', sku: 'A', name: 'Альфа', qty: 1, priceRub: 10, vatRate: 22 as const, manualCheck: true, manualCheckNote: 'проверить' }];
    const draft = { ...server.proposal.system, rows, payment: 'prepay' as const, deliveryDate: '2026-12-20', validUntil: '2026-12-31' };
    const base = handler;
    handler = (url, init) => {
      if (url.pathname === '/api/v1/tenders/srv-1/proposal' && init.method === 'PUT') {
        return json(200, { system: draft, saved: { ...draft, savedAt: DEFAULT_NOW.toISOString() } });
      }
      return base(url, init);
    };
    await hybridApi.saveProposal('srv-1', draft, DEFAULT_NOW);
    const put = calls.find((c) => c.method === 'PUT');
    expect(put).toBeDefined();
    const body = JSON.parse(String(put!.init.body));
    expect(body.rows).toEqual([{ id: 'r1', sku: 'A', name: 'Альфа', qty: 1, priceRub: 10, vatRate: 22 }]);
    expect(JSON.stringify(body)).not.toContain('manualCheck');
  });

  it('edits a local status note and keeps its status change undeletable', async () => {
    const changed = await hybridApi.setStatus('srv-1', 'excluded', {});
    const [entry] = changed.comments;
    const edited = await hybridApi.updateComment('srv-1', entry.id, 'правка');
    expect(edited.comments[0]).toMatchObject({ text: 'правка' });
    await expect(hybridApi.deleteComment('srv-1', entry.id)).rejects.toThrow();
    expect((await hybridApi.getTender('srv-1'))?.commentsCount).toBe(1);
  });

  it('getTender: 404 is null; a malformed live answer is an error; a deleted tender stays null', async () => {
    handler = () => json(404, { code: 'not_found', message: 'no' });
    expect(await hybridApi.getTender('srv-1')).toBeNull();
    handler = (url) => (url.pathname.endsWith('/srv-1') ? json(200, { id: 'srv-1' }) : json(501));
    await expect(hybridApi.getTender('srv-1')).rejects.toMatchObject({ reason: 'invalid' });
    handler = () => json(200, server);
    await hybridApi.deleteTender('srv-1'); // DELETE falls to the mock? the handler answers 200 (server success)
    expect(await hybridApi.getTender('srv-1')).toBeNull();
  });

  it.each([
    ['501', () => json(501, { code: 'not_implemented' }), 'not_implemented'],
    ['network failure', () => { throw new TypeError('Failed to fetch'); }, 'network'],
    [
      'invalid JSON',
      () => ({ status: 200, ok: true, json: async () => { throw new SyntaxError('truncated'); } }) as unknown as Response,
      'invalid',
    ],
    ['invalid schema', () => json(200, { id: 'srv-1' }), 'invalid'],
  ])('getTender surfaces %s without fixture fallback', async (_case, response, reason) => {
    handler = response;
    await expect(hybridApi.getTender('srv-1')).rejects.toMatchObject({ reason });
    expect(calls).toHaveLength(1);
  });

  it('getTender surfaces a timeout without fixture fallback', async () => {
    jest.useFakeTimers();
    handler = () => new Promise<Response>(() => undefined);
    const request = hybridApi.getTender('srv-1');
    const rejected = expect(request).rejects.toMatchObject({ reason: 'timeout' });
    await jest.advanceTimersByTimeAsync(3001);
    await rejected;
    expect(calls).toHaveLength(1);
  });
});

describe('hybrid list', () => {
  const rows = async () => {
    const base = (await mockApi.getTender('tnd-12'))!;
    return ['a', 'b', 'c'].map((s) => ({ ...base, id: `srv-${s}`, comments: [] as TenderDetail['comments'], commentsCount: 0 }));
  };

  it('counts the current filters without list paging or sorting parameters', async () => {
    handler = () => json(200, { total: 137 });

    await expect(hybridApi.countTenders({
      text: ' kaspersky ',
      status: ['new', 'excluded'],
      source: ['tektorg'],
      score: [5, 'none'],
      vendor: ['kaspersky'],
      deadlineFrom: '2026-12-01',
      deadlineTo: '2026-12-31',
      nmcMin: 1000,
      nmcMax: 9000,
      includeArchived: true,
    })).resolves.toBe(137);

    const u = calls[0].url;
    expect(u.pathname).toBe('/api/v1/tenders/count');
    expect(u.searchParams.getAll('status')).toEqual(['new', 'excluded']);
    expect(u.searchParams.getAll('score')).toEqual(['5', 'none']);
    expect(u.searchParams.get('q')).toBe('kaspersky');
    expect(u.searchParams.get('includeArchived')).toBe('true');
    expect(u.searchParams.get('hideUnmatchedProducts')).toBe('true');
    expect([u.searchParams.get('sort'), u.searchParams.get('page'), u.searchParams.get('pageSize'), u.searchParams.get('pageToken')])
      .toEqual([null, null, null, null]);
  });

  it('rejects an invalid count instead of inventing a total', async () => {
    handler = () => json(200, { total: -1 });
    await expect(hybridApi.countTenders({})).rejects.toMatchObject({ reason: 'invalid' });
  });

  it('accepts B2B-Center tenders and source status from the live API', async () => {
    const base = (await mockApi.getTender('tnd-12'))!;
    handler = () => json(200, {
      items: [{
        ...toSummary(base),
        id: 'b2b-1',
        listings: [{ source: 'b2bcenter', number: 'B2B-1', url: 'https://example.test/b2bcenter/B2B-1' }],
      }],
      updatedAt: '2026-12-02T06:00:00Z',
      sources: [{ source: 'b2bcenter', ok: true }],
    });

    const result = await hybridApi.listTenders({ filters: {}, sort: null, page: 1, pageSize: 50 });

    expect(result.items[0].listings[0].source).toBe('b2bcenter');
    expect(result.sources).toEqual([{ source: 'b2bcenter', ok: true }]);
    expect(result).not.toHaveProperty('total');
  });

  it('sends the unconfirmed software option to the page and the count', async () => {
    handler = (url) => url.pathname.endsWith('/count')
      ? json(200, { total: 0 })
      : json(200, { items: [], updatedAt: '2026-12-02T06:00:00Z', sources: [] });
    const filters = { includeUnconfirmedSoftware: true };
    await hybridApi.listTenders({ filters, sort: null, page: 1, pageSize: 50 });
    await hybridApi.countTenders(filters);
    expect(calls.map(({ url }) => url.searchParams.get('includeUnconfirmedSoftware'))).toEqual(['true', 'true']);
  });

  it('passes the query through (repeated values, sort key:dir) and returns the server page as is', async () => {
    const r = await rows();
    handler = () => json(200, {
      items: r.map(toSummary), total: r.length, updatedAt: '2026-12-02T06:00:00Z',
      sources: [{ source: 'tektorg', ok: true }], nextPageToken: 'next-cursor',
    });
    const res = await hybridApi.listTenders({
      filters: { text: ' kaspersky ', status: ['new', 'excluded'], source: ['tektorg'], score: [5, 'none'], vendor: ['kaspersky'], deadlineFrom: '2026-12-01', deadlineTo: '2026-12-31', nmcMin: 1000, nmcMax: 9000, includeArchived: true },
      sort: { key: 'offer', dir: 'desc' },
      page: 2,
      pageSize: 50,
      pageToken: 'current-cursor',
    });
    const u = calls[0].url;
    expect(u.pathname).toBe('/api/v1/tenders');
    expect(u.searchParams.getAll('status')).toEqual(['new', 'excluded']);
    expect(u.searchParams.getAll('score')).toEqual(['5', 'none']);
    expect(u.searchParams.get('q')).toBe('kaspersky');
    expect(u.searchParams.get('sort')).toBe('offer:desc');
    expect(u.searchParams.get('includeArchived')).toBe('true');
    expect(u.searchParams.get('hideUnmatchedProducts')).toBe('true');
    expect(u.searchParams.get('pageToken')).toBe('current-cursor');
    expect([u.searchParams.get('page'), u.searchParams.get('pageSize'), u.searchParams.get('nmcMin'), u.searchParams.get('deadlineTo')]).toEqual(['2', '50', '1000', '2026-12-31']);
    // The server filtered: rows that do not match the filters are not removed here.
    expect(res.items.map((t) => t.id)).toEqual(['srv-a', 'srv-b', 'srv-c']);
    expect(res.total).toBe(3);
    expect(res.nextPageToken).toBe('next-cursor');
  });

  it('adds the local status entry to the server count when the list has no total', async () => {
    const r = await rows();
    r[1].commentsCount = 1;
    handler = (url, init) => {
      if (url.pathname === '/api/v1/tenders' && init.method === 'GET') {
        return json(200, { items: r.map(toSummary), updatedAt: '2026-12-02T06:00:00Z', sources: [] });
      }
      const m = /tenders\/(srv-[abc])$/.exec(url.pathname);
      return m && init.method === 'GET' ? json(200, r.find((x) => x.id === m[1])) : json(501, {});
    };
    await hybridApi.setStatus('srv-b', 'excluded', {});
    await hybridApi.deleteTender('srv-c');
    const res = await hybridApi.listTenders({ filters: {}, sort: null, page: 1, pageSize: 50 });
    expect(res.items.map((t) => [t.id, t.status, t.commentsCount])).toEqual([
      ['srv-a', 'new', 0],
      ['srv-b', 'excluded', 2],
    ]);
    expect(res.total).toBeUndefined();
  });

  it.each([
    ['501', () => json(501, { code: 'not_implemented' }), 'not_implemented'],
    ['network failure', () => { throw new TypeError('Failed to fetch'); }, 'network'],
    [
      'invalid JSON',
      () => ({ status: 200, ok: true, json: async () => { throw new SyntaxError('truncated'); } }) as unknown as Response,
      'invalid',
    ],
    ['invalid schema', () => json(200, { items: [{ id: 'fixture-shaped' }] }), 'invalid'],
  ])('listTenders surfaces %s without fixture fallback', async (_case, response, reason) => {
    handler = response;
    await expect(hybridApi.listTenders({ filters: {}, sort: null, page: 1, pageSize: 50 }))
      .rejects.toMatchObject({ reason });
    expect(calls).toHaveLength(1);
  });

  it('listTenders surfaces a timeout without fixture fallback', async () => {
    jest.useFakeTimers();
    handler = () => new Promise<Response>(() => undefined);
    const request = hybridApi.listTenders({ filters: {}, sort: null, page: 1, pageSize: 50 });
    const rejected = expect(request).rejects.toMatchObject({ reason: 'timeout' });
    await jest.advanceTimersByTimeAsync(3001);
    await rejected;
    expect(calls).toHaveLength(1);
  });

  it('the catalogue and reset stay on the mock', async () => {
    expect((await hybridApi.listCatalog()).length).toBeGreaterThan(0);
    expect(calls).toHaveLength(0);
  });
});

describe('sameProposal', () => {
  it('confirms a saved proposal whose rows came back without the read-only manual-check hints', () => {
    const rows = [{ id: 'r1', sku: 'A', name: 'Альфа', qty: 1, priceRub: 10, vatRate: 22 as const }];
    const draft = { rows: [{ ...rows[0], manualCheck: true, manualCheckNote: 'проверить' }], payment: 'prepay' as const, deliveryDate: null, validUntil: null };
    const saved = { rows, payment: 'prepay' as const, deliveryDate: null, validUntil: null, savedAt: '2026-12-01T00:00:00Z' };
    expect(sameProposal(saved, draft)).toBe(true);
    expect(sameProposal(saved, { ...draft, rows: [{ ...draft.rows[0], qty: 2 }] })).toBe(false);
  });

  it('also confirms rows that the server returns with the hints', () => {
    const row = { id: 'r1', sku: 'A', name: 'Альфа', qty: 1, priceRub: 10, vatRate: 22 as const, manualCheck: true, manualCheckNote: 'проверить' };
    const draft = { rows: [row], payment: null, deliveryDate: null, validUntil: null };
    expect(sameProposal({ ...draft, savedAt: '2026-12-01T00:00:00Z' }, draft)).toBe(true);
  });
});
