/** @jest-environment node */
import { mockApi } from './adapter';

describe('mock adapter without window', () => {
  it('lists fixtures and keeps writes in memory', async () => {
    expect(typeof window).toBe('undefined');
    const all = { filters: {}, sort: null, page: 1, pageSize: 1000 };
    const { items, total } = await mockApi.listTenders(all);
    expect(total).toBeGreaterThan(0);
    const t = items.find((x) => x.status === 'new')!;
    const after = await mockApi.setDecision(t.id, 'later', 'позже');
    expect(after.decision?.value).toBe('later');
    await mockApi.resetDemo();
    expect((await mockApi.getTender(t.id))?.decision).toBeNull();
  });
});
