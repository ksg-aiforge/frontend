import {
  COLUMN_WIDTH,
  LEFT_MIN,
  PANEL_PAD,
  SIDEBAR_WIDTH,
  tableMinWidth,
  panelHardMin,
  panelPreferred,
  rightPanelWidth,
} from './layout';

describe('КП table layout', () => {
  it('fits the widest values: sku of 11 characters, qty of 3 digits, 9 999 999,99 and 99 999 999,99', () => {
    // Onest 13.5 px: a digit about 8 px, a capital 9 px, a space or a comma 4 px; cell padding 8 + 8.
    const text = (s: string) => [...s].reduce((w, c) => w + (/\d/.test(c) ? 8 : /[A-Z]/.test(c) ? 9 : 4), 16);
    expect(COLUMN_WIDTH.sku).toBeGreaterThanOrEqual(text('KL4863RAPFS'));
    expect(COLUMN_WIDTH.qty).toBeGreaterThanOrEqual(text('999'));
    expect(COLUMN_WIDTH.price).toBeGreaterThanOrEqual(text('9 999 999,99'));
    expect(COLUMN_WIDTH.sum).toBeGreaterThanOrEqual(text('99 999 999,99'));
    expect(COLUMN_WIDTH.vat).toBeGreaterThanOrEqual(text('18 032 786,88')); // VAT of 99 999 999,99
  });

  it('the table minimum is the grip, the fixed columns and the name minimum', () => {
    const fixed = COLUMN_WIDTH.grip + COLUMN_WIDTH.sku + COLUMN_WIDTH.qty + COLUMN_WIDTH.price + COLUMN_WIDTH.sum + COLUMN_WIDTH.vat + COLUMN_WIDTH.remove;
    expect(tableMinWidth()).toBe(fixed + COLUMN_WIDTH.nameMin);
    expect(tableMinWidth(180)).toBe(fixed + 180);
  });

  it('the panel needs the table plus its padding on both sides', () => {
    expect(panelHardMin()).toBe(tableMinWidth() + 2 * PANEL_PAD);
    expect(panelPreferred()).toBe(tableMinWidth(COLUMN_WIDTH.namePreferred) + 2 * PANEL_PAD);
    expect(panelPreferred()).toBeGreaterThan(panelHardMin());
  });

  it('gives the right half at least its minimum, and the left half about 360 px at 1280 and 1440 with the sidebar open', () => {
    for (const window of [1280, 1440]) {
      const total = window - SIDEBAR_WIDTH;
      const right = rightPanelWidth(total);
      expect(right).toBeGreaterThanOrEqual(panelHardMin());
      expect(total - right).toBeGreaterThanOrEqual(LEFT_MIN - 20);
    }
  });

  it('keeps the halves equal on a wide screen', () => {
    expect(rightPanelWidth(1680)).toBe(840);
    expect(rightPanelWidth(1200)).toBe(panelPreferred()); // half of 1200 is below the preferred width
  });

  it('never gives the right half less than its minimum, even in a narrow window', () => {
    expect(rightPanelWidth(900)).toBe(panelHardMin());
  });
});
