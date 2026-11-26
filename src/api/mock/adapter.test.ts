import { TenderDetailSchema, type TenderDetail } from '@/model/tender';
import { counters, isBurning } from '@/domain/counters';
import { DEFAULT_NOW } from '../clock';
import type { TenderApi } from '../types';
import { STORAGE_KEY } from './store';

type Mod = { mockApi: TenderApi };
function freshApi(): TenderApi {
  let mod!: Mod;
  jest.isolateModules(() => {
    mod = require('./adapter');
  });
  return mod.mockApi;
}

const all = { filters: {}, sort: null, page: 1, pageSize: 1000 };

async function pick(api: TenderApi, pred: (t: TenderDetail) => boolean) {
  const { items } = await api.listTenders(all);
  const hit = items.find((t) => pred(t as TenderDetail));
  if (!hit) throw new Error('no fixture matches');
  return hit;
}

describe('mock adapter', () => {
  it('lists fixtures with paging, total and counters', async () => {
    const api = freshApi();
    const full = await api.listTenders(all);
    expect(full.total).toBe(full.items.length);
    expect(full.total).toBeGreaterThan(0);
    const page = await api.listTenders({ ...all, page: 2, pageSize: 2 });
    expect(page.items).toHaveLength(Math.min(2, Math.max(0, full.total - 2)));
    expect(page.total).toBe(full.total);
    expect(full.counters).toEqual(
      expect.objectContaining({ newToday: expect.any(Number), burning: expect.any(Number) }),
    );
  });

  it('computes counters over the same admission tab as the request, ignoring other filters', async () => {
    const api = freshApi();
    const everything = await api.listTenders(all);
    for (const state of ['admitted', 'review', 'excluded'] as const) {
      const tab = everything.items.filter((t) => t.admission.state === state);
      const res = await api.listTenders({ ...all, filters: { admission: [state], quick: 'burning', text: 'zzz-no-match' } });
      expect(res.counters).toEqual(counters(tab, DEFAULT_NOW));
    }
    const review = await api.listTenders({ ...all, filters: { admission: ['review'] } });
    expect(review.counters).not.toEqual(everything.counters);
    expect(everything.counters).toEqual(counters(everything.items, DEFAULT_NOW));
  });

  it('reports updatedAt at the effective clock and every source as ok', async () => {
    const res = await freshApi().listTenders(all);
    expect(res.updatedAt).toBe(DEFAULT_NOW.toISOString());
    expect(res.sources.length).toBeGreaterThan(0);
    expect(res.sources.every((s) => s.ok)).toBe(true);
    expect(new Set(res.sources.map((s) => s.source)).size).toBe(res.sources.length);
  });

  it('summaries carry no detail fields', async () => {
    const { items } = await freshApi().listTenders(all);
    expect(items[0]).not.toHaveProperty('comments');
    expect(items[0]).not.toHaveProperty('items');
  });

  it('burning quick filter returns only burning tenders', async () => {
    const api = freshApi();
    const { items } = await api.listTenders({ ...all, filters: { quick: 'burning' } });
    expect(items.length).toBeGreaterThan(0);
    for (const t of items) expect(isBurning(t, DEFAULT_NOW)).toBe(true);
  });

  it('honours a custom clock', async () => {
    const api = freshApi();
    const later = new Date(DEFAULT_NOW.getTime() + 400 * 86_400_000);
    const { items } = await api.listTenders({ ...all, filters: { quick: 'burning' }, now: later });
    expect(items).toHaveLength(0);
  });

  it('returns null for an unknown id and throws on writes', async () => {
    const api = freshApi();
    expect(await api.getTender('nope')).toBeNull();
    await expect(api.setDecision('nope', 'go', 'x')).rejects.toThrow();
    await expect(api.setStatus('nope', 'review')).rejects.toThrow();
    await expect(api.addComment('nope', 'x', 'a')).rejects.toThrow();
  });

  it('getTender returns a valid detail', async () => {
    const api = freshApi();
    const { items } = await api.listTenders(all);
    const d = await api.getTender(items[0].id);
    expect(TenderDetailSchema.safeParse(d).success).toBe(true);
  });

  it('persists a decision across a fresh module load, with history', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    const after = await api.setDecision(t.id, 'go', 'Подходит по вендору');
    expect(after.decision).toMatchObject({ value: 'go', reason: 'Подходит по вендору' });
    expect(after.status).toBe('review');

    const again = freshApi();
    const stored = await again.getTender(t.id);
    expect(stored?.decision).toMatchObject({ value: 'go', reason: 'Подходит по вендору' });
    expect(stored?.decisionHistory.length).toBe(after.decisionHistory.length);
    expect(stored?.decisionHistory.at(-1)).toMatchObject({ value: 'go', reason: 'Подходит по вендору' });
    const listed = await again.listTenders(all);
    expect(listed.items.find((i) => i.id === t.id)?.decision?.value).toBe('go');
  });

  it('a "no" decision declines the tender', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    expect((await api.setDecision(t.id, 'no', 'Не наш вендор')).status).toBe('declined');
  });

  it('setStatus follows allowed transitions only', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    expect((await api.setStatus(t.id, 'review')).status).toBe('review');
    await expect(api.setStatus(t.id, 'won')).rejects.toThrow();
  });

  it('adds comments and keeps markup as plain text', async () => {
    const api = freshApi();
    const t = await pick(api, () => true);
    const before = (await api.getTender(t.id))!.comments.length;
    const after = await api.addComment(t.id, '<b>hi</b>', 'Юлиана');
    expect(after.comments).toHaveLength(before + 1);
    expect(after.comments.at(-1)).toMatchObject({ text: '<b>hi</b>', author: 'Юлиана' });
    await expect(api.addComment(t.id, '   ', 'a')).rejects.toThrow();
    const ids = new Set(after.comments.map((c) => c.id));
    expect(ids.size).toBe(after.comments.length);
  });

  it('falls back to fixtures on corrupt storage', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    const api = freshApi();
    const { total } = await api.listTenders(all);
    expect(total).toBeGreaterThan(0);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ x: 1 }));
    expect((await freshApi().listTenders(all)).total).toBe(total);
  });

  it('survives a throwing localStorage', async () => {
    const spy = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    await expect(api.setDecision(t.id, 'later', 'позже')).resolves.toBeDefined();
    spy.mockRestore();
    set.mockRestore();
  });

  it('resetDemo restores fixtures', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    await api.setDecision(t.id, 'no', 'нет');
    await api.resetDemo();
    expect((await api.getTender(t.id))?.decision).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect((await freshApi().getTender(t.id))?.status).toBe('new');
  });

  it('re-enriches with the effective clock, also for stored records', async () => {
    const api = freshApi();
    const id = 'tnd-07';
    const later = new Date(DEFAULT_NOW.getTime() + 2 * 86_400_000);
    const at = (await api.getTender(id))!;
    const atLater = (await api.getTender(id, later))!;
    const cond = (t: TenderDetail) => t.scoreConditions.find((c) => c.code === 'time_to_submit')?.verdict;
    expect(cond(at)).toBe('yes');
    expect(cond(atLater)).toBe('no');
    expect(atLater.scoreExplanation).not.toBe(at.scoreExplanation);
    const listed = await api.listTenders({ ...all, now: later });
    expect(listed.items.find((t) => t.id === id)?.scoreExplanation).toBe(atLater.scoreExplanation);

    await api.setDecision(id, 'later', 'позже');
    const stored = (await freshApi().getTender(id, later))!;
    expect(stored.decision?.value).toBe('later');
    expect(cond(stored)).toBe('no');
    expect(stored.scoreExplanation).toBe(atLater.scoreExplanation);
  });
});
