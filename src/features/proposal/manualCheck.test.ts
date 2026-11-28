import { ru } from '@/i18n/ru';
import { manualCheckText } from './manualCheck';

const row = { id: 'r1', sku: 'KL-A', name: 'Альфа', qty: 1, priceRub: 10, vatRate: 22 as const };

describe('manualCheckText', () => {
  it('returns nothing for rows without the mark', () => {
    expect(manualCheckText(undefined, row)).toBeNull();
    expect(manualCheckText(row, row)).toBeNull();
    expect(manualCheckText({ ...row, manualCheck: false }, row)).toBeNull();
  });

  it('returns the note, or the fallback when it is empty', () => {
    expect(manualCheckText({ ...row, manualCheck: true, manualCheckNote: 'Проверить гарантию' }, row)).toBe('Проверить гарантию');
    expect(manualCheckText({ ...row, manualCheck: true, manualCheckNote: null }, row)).toBe(ru.proposal.manualCheckFallback);
    expect(manualCheckText({ ...row, manualCheck: true }, row)).toBe(ru.proposal.manualCheckFallback);
  });

  it('drops the mark once the manager changes the article of the row', () => {
    const flagged = { ...row, manualCheck: true, manualCheckNote: 'Проверить гарантию' };
    expect(manualCheckText(flagged, { ...row, sku: 'KL-B' })).toBeNull();
    expect(manualCheckText(flagged, { ...row, sku: 'kl-a' })).toBe('Проверить гарантию');
  });
});
