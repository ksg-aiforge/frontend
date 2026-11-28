import { TenderDetailSchema, type TenderDetail } from '@/model/tender';
import type { Filters } from '@/domain/filters';
import { DEFAULT_NOW } from '../clock';
import type { TenderApi } from '../types';
import { DELETED_KEY, STORAGE_KEY, upgradeLegacyRecord } from './store';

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
  it('counts the same filtered fixtures independently of list paging', async () => {
    const api = freshApi();
    const filters: Filters = { status: ['new'] };
    const page = await api.listTenders({ ...all, filters });
    expect(await api.countTenders(filters, DEFAULT_NOW)).toBe(page.items.length);
    expect(await api.countTenders({ text: 'нет такой заявки' }, DEFAULT_NOW)).toBe(0);
  });

  it('lists fixtures with cursor paging', async () => {
    const api = freshApi();
    const full = await api.listTenders(all);
    expect(full.items.length).toBeGreaterThan(0);
    const page = await api.listTenders({ ...all, page: 2, pageSize: 2 });
    expect(page.items).toHaveLength(Math.min(2, Math.max(0, full.items.length - 2)));
    expect(page.nextPageToken).toBe('mock:3');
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

  it('honours a custom clock', async () => {
    const api = freshApi();
    const later = new Date(DEFAULT_NOW.getTime() + 400 * 86_400_000);
    const { items } = await api.listTenders({ ...all, filters: { status: ['new', 'quote_ready'], includeArchived: true }, now: later });
    // 400 days on, every deadline is long past: a tender nobody worked on is robot-excluded, not «new».
    expect(items.filter((t) => t.status === 'new')).toHaveLength(0);
  });

  it('returns null for an unknown id and throws on writes', async () => {
    const api = freshApi();
    expect(await api.getTender('nope')).toBeNull();
    await expect(api.setDecision('nope', 'go', 'x')).rejects.toThrow();
    await expect(api.setStatus('nope', 'quote_ready')).rejects.toThrow();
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
    // Without a saved КП a «go» keeps the tender new.
    expect(after.status).toBe('new');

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
    // A КП must be saved first: the manager cannot pick «КП готово» for a tender without one.
    await expect(api.setStatus(t.id, 'quote_ready')).rejects.toThrow();
    await expect(api.setStatus(t.id, 'won')).rejects.toThrow();
    await expect(api.setStatus(t.id, 'processing')).rejects.toThrow();
    expect((await api.setStatus(t.id, 'declined')).status).toBe('declined');
    expect((await api.setStatus(t.id, 'new')).status).toBe('new');
  });

  it('saving a КП makes a new tender «КП готово», and then quote_ready is no longer an edit but the current status', async () => {
    const api = freshApi();
    const t = (await api.getTender('tnd-07'))!;
    expect(t.status).toBe('new');
    await api.saveProposal(t.id, { ...t.proposal.system, payment: 'postpay', deliveryDate: '2026-12-20', validUntil: '2026-12-31' });
    expect((await api.getTender(t.id))!.status).toBe('quote_ready');
  });

  it('upgrades a round-2 record (status review / archived, no archived flag) instead of dropping it', async () => {
    const t = await pick(freshApi(), (x) => x.status === 'new');
    const full = (await freshApi().getTender(t.id))!;
    const { archived: _a, ...old } = full;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        [t.id]: {
          ...old,
          status: 'review',
          comments: [{ id: 'c1', author: 'Юлиана', at: '2026-11-30T10:00:00+03:00', text: 'сохранённый комментарий' }],
          decision: { value: 'later', reason: 'позже', at: '2026-11-30T10:00:00+03:00', by: 'Юлиана' },
        },
      }),
    );
    const d = (await freshApi().getTender(t.id))!;
    expect(d.status).toBe('new');
    expect(d.archived).toBe(false);
    expect(d.comments.map((c) => c.text)).toEqual(['сохранённый комментарий']);
    // An old plain comment becomes a feed entry of kind `comment`.
    expect(d.comments[0]).toMatchObject({ id: 'c1', kind: 'comment', authorName: 'Юлиана', createdAt: '2026-11-30T10:00:00+03:00' });
    expect(d.decision?.value).toBe('later');
    expect(d.proposal.saved).toBeNull();
    expect(upgradeLegacyRecord({ ...old, status: 'archived' })).toMatchObject({ status: 'excluded', archived: false });
    const row = { id: 'r', sku: 'S', name: 'n', qty: 1, priceRub: 5, vatRate: 0 };
    const withVat = upgradeLegacyRecord({ ...old, proposal: { system: { rows: [row] }, saved: { rows: [row] } } }) as any;
    expect(withVat.proposal.system.rows[0].vatRate).toBe(22);
    expect(withVat.proposal.saved.rows[0].vatRate).toBe(22);

  });

  it('adds comments and keeps markup as plain text', async () => {
    const api = freshApi();
    const t = await pick(api, () => true);
    const before = (await api.getTender(t.id))!.comments.length;
    const after = await api.addComment(t.id, '<b>hi</b>', 'Юлиана');
    expect(after.comments).toHaveLength(before + 1);
    expect(after.comments.at(-1)).toMatchObject({ kind: 'comment', text: '<b>hi</b>', authorName: 'Юлиана' });
    await expect(api.addComment(t.id, '   ', 'a')).rejects.toThrow();
    const ids = new Set(after.comments.map((c) => c.id));
    expect(ids.size).toBe(after.comments.length);
  });

  it('falls back to fixtures on corrupt storage', async () => {
    window.localStorage.setItem(STORAGE_KEY, '{not json');
    const api = freshApi();
    const { items } = await api.listTenders(all);
    expect(items.length).toBeGreaterThan(0);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ x: 1 }));
    expect((await freshApi().listTenders(all)).items).toHaveLength(items.length);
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

  it('migrates a round-1 record on read: keeps status, decision and comments, adds the new fields', async () => {
    const t = await pick(freshApi(), (x) => x.status === 'new');
    const full = (await freshApi().getTender(t.id))!;
    const {
      proposal: _p,
      commentsCount: _c,
      offerRub: _o,
      ...legacy
    } = {
      ...full,
      status: 'declined' as const,
      decision: { value: 'later' as const, reason: 'позже', at: '2026-11-01T10:00:00+03:00', by: 'Юлиана' },
      decisionHistory: [{ value: 'later' as const, reason: 'позже', at: '2026-11-01T10:00:00+03:00', by: 'Юлиана' }],
      comments: [{ id: 'old-1', author: 'Юлиана', at: '2026-11-01T10:00:00+03:00', text: 'старый комментарий' }],
    };
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        [t.id]: {
          ...legacy,
          quoteDraft: { lines: [{ name: 'Старая строка', qty: 2, priceRub: 100 }], totalRub: 200, createdAt: '2026-11-01T10:00:00+03:00' },
        },
      }),
    );
    const api = freshApi();
    const d = (await api.getTender(t.id))!;
    expect(d.status).toBe('declined');
    expect(d.decision?.value).toBe('later');
    expect(d.comments.map((c) => c.text)).toEqual(['старый комментарий']);
    expect(d.commentsCount).toBe(1);
    expect(d.offerRub).toBeNull();
    expect(d.proposal.saved).toBeNull();
    expect(upgradeLegacyRecord({ ...legacy, quoteDraft: { lines: [{ name: 'Старая строка', qty: 2, priceRub: 100 }], totalRub: 200, createdAt: 'x' } })).toMatchObject({
      proposal: { system: { rows: [{ name: 'Старая строка', qty: 2, priceRub: 100 }] } },
    });
    // The next write keeps the migrated data.
    await api.addComment(t.id, 'новый', 'a');
    const again = (await freshApi().getTender(t.id))!;
    expect(again.status).toBe('declined');
    expect(again.comments).toHaveLength(2);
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

  describe('comments, proposal and catalogue', () => {
    const draftOf = (d: TenderDetail) => ({
      rows: [{ id: 'r1', sku: 'KL4863RAPFS', name: 'Kaspersky', qty: 2, priceRub: 3290, vatRate: 22 as const }],
      payment: 'prepay' as const,
      deliveryDate: '2026-12-20',
      validUntil: d.deadlineAt.slice(0, 10),
    });

    it('lists summaries with commentsCount and offerRub', async () => {
      const { items } = await freshApi().listTenders(all);
      for (const t of items) {
        expect(typeof t.commentsCount).toBe('number');
        expect(t).toHaveProperty('offerRub', null);
      }
      expect(items[0]).not.toHaveProperty('proposal');
    });

    it('listComments follows addComment and the summary count', async () => {
      const api = freshApi();
      const t = await pick(api, () => true);
      const before = await api.listComments(t.id);
      expect(before).toHaveLength(t.commentsCount);
      await api.addComment(t.id, 'hello', 'Юлиана');
      const after = await api.listComments(t.id);
      expect(after.at(-1)).toMatchObject({ text: 'hello' });
      const listed = (await api.listTenders(all)).items.find((x) => x.id === t.id)!;
      expect(listed.commentsCount).toBe(before.length + 1);
      expect((await api.getTender(t.id))!.commentsCount).toBe(before.length + 1);
    });

    it('getProposal returns the system proposal with nothing saved', async () => {
      const api = freshApi();
      const p = await api.getProposal('tnd-07');
      expect(p.saved).toBeNull();
      expect(p.system.rows[0]).toMatchObject({ sku: 'KL4863RAPFS', vatRate: 22 });
      expect(p.system.rows.length).toBeGreaterThan(0);
    });

    it('maps the fixture quoteDraft into the system proposal', async () => {
      const p = await freshApi().getProposal('tnd-11');
      expect(p.saved).toBeNull();
      expect(p.system.rows).toEqual([
        expect.objectContaining({ sku: 'KL4863RAPFS', name: 'Kaspersky Endpoint Security для бизнеса Стандартный', qty: 50, priceRub: 3290, vatRate: 22 }),
      ]);
    });

    it('saveProposal stores the draft, sets savedAt, offerRub and survives a reload from localStorage', async () => {
      const api = freshApi();
      const t = (await api.getTender('tnd-07'))!;
      const p = await api.saveProposal(t.id, draftOf(t));
      expect(p.saved).toMatchObject({ payment: 'prepay', rows: [expect.objectContaining({ qty: 2 })] });
      expect(p.saved?.savedAt).toBe(DEFAULT_NOW.toISOString());
      expect(p.system).toEqual(t.proposal.system);

      const listed = (await api.listTenders(all)).items.find((x) => x.id === t.id)!;
      expect(listed.offerRub).toBe(6580);

      const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY)!) as Record<string, unknown>;
      expect(TenderDetailSchema.safeParse(raw[t.id]).success).toBe(true);
      const again = freshApi();
      const reloaded = (await again.getTender(t.id))!;
      expect(reloaded.proposal.saved).toEqual(p.saved);
      expect(reloaded.proposal.system).toEqual(t.proposal.system);
      expect(reloaded.offerRub).toBe(6580);
      expect((await again.listTenders(all)).items.find((x) => x.id === t.id)?.offerRub).toBe(6580);
    });

    it('keeps the saved proposal through decisions and comments', async () => {
      const api = freshApi();
      const t = (await api.getTender('tnd-07'))!;
      await api.saveProposal(t.id, draftOf(t));
      await api.addComment(t.id, 'x', 'a');
      const d = await api.setDecision(t.id, 'go', 'ok');
      expect(d.proposal.saved).not.toBeNull();
      expect(d.status).toBe('quote_ready');
    });

    it('rejects an incomplete or malformed draft and unknown ids', async () => {
      const api = freshApi();
      const t = (await api.getTender('tnd-07'))!;
      await expect(api.saveProposal(t.id, { ...draftOf(t), payment: null })).rejects.toThrow();
      await expect(api.saveProposal(t.id, { ...draftOf(t), rows: [] })).rejects.toThrow();
      await expect(api.saveProposal(t.id, { ...draftOf(t), rows: [{ id: 'r', sku: '', name: 'x', qty: 1, priceRub: 1, vatRate: 5 as never }] })).rejects.toThrow();
      await expect(api.saveProposal('nope', draftOf(t))).rejects.toThrow();
      await expect(api.getProposal('nope')).rejects.toThrow();
      await expect(api.listComments('nope')).rejects.toThrow();
      expect((await api.getProposal(t.id)).saved).toBeNull();
    });

    it('resetDemo drops the saved proposal', async () => {
      const api = freshApi();
      const t = (await api.getTender('tnd-07'))!;
      await api.saveProposal(t.id, draftOf(t));
      await api.resetDemo();
      expect((await api.getProposal(t.id)).saved).toBeNull();
    });

    it('listCatalog returns the mock catalogue; every price includes 22 % VAT', async () => {
      const cat = await freshApi().listCatalog();
      expect(cat.length).toBeGreaterThanOrEqual(20);
      expect(new Set(cat.map((c) => c.sku)).size).toBe(cat.length);
      expect(cat.every((c) => c.vatRate === 22)).toBe(true);
    });

    it('every fixture catalogue match exists in the catalogue at the same price', async () => {
      const api = freshApi();
      const cat = new Map((await api.listCatalog()).map((c) => [c.sku, c]));
      const { items } = await api.listTenders(all);
      for (const s of items) {
        for (const it of (await api.getTender(s.id))!.items) {
          if (it.catalogMatch) expect(cat.get(it.catalogMatch.sku)?.priceRub).toBe(it.catalogMatch.priceRub);
        }
      }
    });
  });
});

describe('archive and statuses of the fixtures', () => {
  it('hides archived tenders by default and shows them with includeArchived', async () => {
    const api = freshApi();
    const hidden = await api.listTenders(all);
    const shown = await api.listTenders({ ...all, filters: { includeArchived: true } });
    expect(hidden.items.every((t) => !t.archived)).toBe(true);
    const extra = shown.items.filter((t) => t.archived);
    expect(extra.length).toBeGreaterThan(0);
    expect(shown.items).toHaveLength(hidden.items.length + extra.length);
    // 30 days after the deadline at the demo clock (tnd-02: 19.10, tnd-03: 17.11 is only 15 days old).
    expect(extra.map((t) => t.id)).toContain('tnd-02');
    expect(hidden.items.map((t) => t.id)).toContain('tnd-03');
  });

  it('the archived flag follows the clock', async () => {
    const api = freshApi();
    const later = new Date(DEFAULT_NOW.getTime() + 20 * 86_400_000);
    expect((await api.getTender('tnd-03', DEFAULT_NOW))!.archived).toBe(false);
    expect((await api.getTender('tnd-03', later))!.archived).toBe(true);
  });

  it('knows only the new statuses: robot-excluded tenders are «excluded», one fixture is «processing»', async () => {
    const { items } = await freshApi().listTenders({ ...all, filters: { includeArchived: true } });
    const statuses = new Set<string>(items.map((t) => t.status));
    expect(statuses.has('review')).toBe(false);
    expect(statuses.has('archived')).toBe(false);
    expect(statuses.has('processing')).toBe(true);
    expect(statuses.has('excluded')).toBe(true);
    expect(items.find((t) => t.status === 'processing')!.score).toBeNull();
  });
});

describe('deleteTender', () => {
  it('removes the tender from the list and the card', async () => {
    const api = freshApi();
    const before = await api.listTenders(all);
    const victim = before.items[0];
    await api.deleteTender(victim.id);
    const after = await api.listTenders(all);
    expect(after.items).toHaveLength(before.items.length - 1);
    expect(after.items.map((t) => t.id)).not.toContain(victim.id);
    expect(await api.getTender(victim.id)).toBeNull();
  });

  it('persists across a fresh module load and is undone by resetDemo', async () => {
    const api = freshApi();
    const victim = (await api.listTenders(all)).items[0];
    await api.deleteTender(victim.id);
    expect(window.localStorage.getItem(DELETED_KEY)).toContain(victim.id);
    const again = freshApi();
    expect(await again.getTender(victim.id)).toBeNull();
    expect((await again.listTenders(all)).items.map((t) => t.id)).not.toContain(victim.id);
    await again.resetDemo();
    expect(window.localStorage.getItem(DELETED_KEY)).toBeNull();
    expect((await freshApi().getTender(victim.id))?.id).toBe(victim.id);
  });

  it('drops the saved changes of the deleted tender, and rejects an unknown or already deleted id', async () => {
    const api = freshApi();
    const t = (await api.listTenders(all)).items[0];
    await api.addComment(t.id, 'x', 'a');
    await api.deleteTender(t.id);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')).not.toHaveProperty(t.id);
    await expect(api.deleteTender(t.id)).rejects.toThrow();
    await expect(api.deleteTender('nope')).rejects.toThrow();
  });
});

describe('feed of comments and status changes', () => {
  const last = (d: TenderDetail) => d.comments[d.comments.length - 1];

  it('setStatus appends a status_change entry with from, to, author and the comment', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    const before = (await api.getTender(t.id))!.comments.length;
    const d = await api.setStatus(t.id, 'excluded', { comment: '  не наш профиль ', author: 'Менеджер' });
    expect(d.comments).toHaveLength(before + 1);
    expect(d.commentsCount).toBe(before + 1);
    expect(last(d)).toMatchObject({ kind: 'status_change', authorName: 'Менеджер', fromStatus: 'new', toStatus: 'excluded', text: 'не наш профиль' });
    expect(Number.isNaN(Date.parse(last(d).createdAt))).toBe(false);
    expect(TenderDetailSchema.safeParse(d).success).toBe(true);
  });

  it('an empty comment still creates the entry; the author defaults to the current user', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    const d = await api.setStatus(t.id, 'declined');
    expect(last(d)).toMatchObject({ kind: 'status_change', authorName: 'Менеджер', fromStatus: 'new', toStatus: 'declined', text: '' });
  });

  it('a rejected transition creates no entry', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    const before = (await api.getTender(t.id))!.comments.length;
    await expect(api.setStatus(t.id, 'won', { comment: 'x' })).rejects.toThrow();
    expect((await api.getTender(t.id))!.comments).toHaveLength(before);
  });

  it('saving a КП writes the system entry «new → quote_ready», without a dialog', async () => {
    const api = freshApi();
    const t = (await api.getTender('tnd-07'))!;
    await api.saveProposal(t.id, { ...t.proposal.system, payment: 'postpay', deliveryDate: '2026-12-20', validUntil: '2026-12-31' });
    expect(last((await api.getTender(t.id))!)).toMatchObject({ kind: 'status_change', authorName: 'Система', fromStatus: 'new', toStatus: 'quote_ready', text: '' });
  });

  it('listComments returns the feed oldest first: new entries go to the end', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    await api.addComment(t.id, 'первый', 'Менеджер');
    await api.setStatus(t.id, 'excluded', { comment: 'второй' });
    await api.addComment(t.id, 'третий', 'Менеджер');
    expect((await api.listComments(t.id)).slice(-3).map((e) => e.text)).toEqual(['первый', 'второй', 'третий']);
  });

  it('updateComment edits the text and sets editedAt; a comment cannot be emptied, a status comment can', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    const c = last(await api.addComment(t.id, 'было', 'Менеджер'));
    const s = last(await api.setStatus(t.id, 'excluded', { comment: 'причина' }));
    const d = await api.updateComment(t.id, c.id, ' стало ');
    expect(d.comments.find((e) => e.id === c.id)).toMatchObject({ text: 'стало', kind: 'comment' });
    expect(d.comments.find((e) => e.id === c.id)?.editedAt).toBeDefined();
    expect(d.comments.find((e) => e.id === s.id)?.editedAt).toBeUndefined();
    await expect(api.updateComment(t.id, c.id, '   ')).rejects.toThrow();
    const cleared = await api.updateComment(t.id, s.id, '');
    expect(cleared.comments.find((e) => e.id === s.id)).toMatchObject({ kind: 'status_change', text: '', fromStatus: 'new', toStatus: 'excluded' });
    await expect(api.updateComment(t.id, 'nope', 'x')).rejects.toThrow();
  });

  it('deleteComment removes a comment and the count follows; a status change cannot be deleted', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    const base = (await api.getTender(t.id))!.comments.length;
    const c = last(await api.addComment(t.id, 'удалить', 'Менеджер'));
    const s = last(await api.setStatus(t.id, 'excluded'));
    expect((await api.getTender(t.id))!.commentsCount).toBe(base + 2);
    await expect(api.deleteComment(t.id, s.id)).rejects.toThrow();
    const d = await api.deleteComment(t.id, c.id);
    expect(d.comments.map((e) => e.id)).not.toContain(c.id);
    expect(d.comments.map((e) => e.id)).toContain(s.id);
    expect(d.commentsCount).toBe(base + 1);
    expect((await api.listTenders(all)).items.find((x) => x.id === t.id)?.commentsCount).toBe(base + 1);
    await expect(api.deleteComment(t.id, c.id)).rejects.toThrow();
  });

  it('survives a reload from localStorage (edited entries included)', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.status === 'new');
    await api.setStatus(t.id, 'excluded', { comment: 'причина' });
    const s = last((await api.getTender(t.id))!);
    await api.updateComment(t.id, s.id, 'новая причина');
    const again = (await freshApi().getTender(t.id))!;
    expect(last(again)).toMatchObject({ kind: 'status_change', text: 'новая причина' });
    expect(last(again).editedAt).toBeDefined();
  });

  it('upgrades stored plain comments {author, at} to kind comment and keeps current entries as they are', async () => {
    const api0 = freshApi();
    const t = await pick(api0, (x) => x.status === 'new');
    const full = (await api0.getTender(t.id))!;
    const entry = { id: 'e2', kind: 'status_change', authorName: 'Менеджер', createdAt: '2026-11-30T11:00:00+03:00', text: '', fromStatus: 'new', toStatus: 'excluded' };
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ [t.id]: { ...full, comments: [{ id: 'e1', author: 'Юлиана', at: '2026-11-30T10:00:00+03:00', text: 'старый' }, entry] } }),
    );
    const d = (await freshApi().getTender(t.id))!;
    expect(d.comments).toEqual([
      { id: 'e1', kind: 'comment', authorName: 'Юлиана', createdAt: '2026-11-30T10:00:00+03:00', text: 'старый' },
      entry,
    ]);
    expect(d.commentsCount).toBe(2);
  });

  it('stamps new entries with the demo clock, so they come after the fixture entries', async () => {
    const api = freshApi();
    const t = await pick(api, (x) => x.commentsCount > 0);
    const before = (await api.getTender(t.id))!.comments.map((c) => Date.parse(c.createdAt));
    const after = await api.addComment(t.id, 'новый', 'Менеджер');
    const stamped = Date.parse(last(after).createdAt);
    expect(stamped).toBeGreaterThan(Math.max(...before));
    expect(stamped).toBeGreaterThanOrEqual(DEFAULT_NOW.getTime());
    const s = await api.setStatus(t.id, 'excluded', {}, DEFAULT_NOW);
    expect(Date.parse(last(s).createdAt)).toBeGreaterThanOrEqual(stamped);
    const edited = await api.updateComment(t.id, last(after).id, 'правка');
    expect(Date.parse(edited.comments.find((c) => c.id === last(after).id)!.editedAt!)).toBeGreaterThanOrEqual(DEFAULT_NOW.getTime());
  });

  it('one stored entry without an author or a date is repaired, the saved tender is not dropped', async () => {
    const api0 = freshApi();
    const t = await pick(api0, (x) => x.status === 'new');
    const full = (await api0.getTender(t.id))!;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        [t.id]: {
          ...full,
          status: 'excluded',
          comments: [
            { id: 'bad-old', text: 'без автора и даты' },
            { id: 'bad-new', kind: 'comment', text: 'тоже' },
          ],
        },
      }),
    );
    const d = (await freshApi().getTender(t.id))!;
    expect(d.status).toBe('excluded');
    expect(d.comments).toEqual([
      { id: 'bad-old', kind: 'comment', authorName: 'Менеджер', createdAt: DEFAULT_NOW.toISOString(), text: 'без автора и даты' },
      { id: 'bad-new', kind: 'comment', authorName: 'Менеджер', createdAt: DEFAULT_NOW.toISOString(), text: 'тоже' },
    ]);
  });
});
