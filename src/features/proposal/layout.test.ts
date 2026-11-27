import {
  COLUMN_WIDTH,
  LEFT_MIN,
  PANEL_PAD,
  SCROLLBAR,
  SIDEBAR_WIDTH,
  tableMinWidth,
  panelHardMin,
  panelPreferred,
  rightPanelWidth,
} from './layout';

describe('КП table layout', () => {
  it('fits the widest values and the headers: sku of 11 characters, qty of 3 digits, 9 999 999,99, 999 999 999,99', () => {
    // Text widths in px measured in the browser (Onest 13.5 px); the cell adds 8 px of padding on each side.
    const cell = (text: number) => text + 16;
    expect(COLUMN_WIDTH.sku).toBeGreaterThanOrEqual(cell(93)); // KL4863RAPFS
    expect(COLUMN_WIDTH.qty).toBeGreaterThanOrEqual(cell(52)); // the header «КОЛ-ВО» is wider than «999» (25)
    expect(COLUMN_WIDTH.price).toBeGreaterThanOrEqual(cell(93)); // 9 999 999,99
    expect(COLUMN_WIDTH.sum).toBeGreaterThanOrEqual(cell(111)); // 999 999 999,99
    expect(COLUMN_WIDTH.vat).toBeGreaterThanOrEqual(cell(111)); // 180 327 868,85, the VAT of 999 999 999,99
    expect(COLUMN_WIDTH.nameMin).toBeGreaterThanOrEqual(cell(108)); // the header «НАИМЕНОВАНИЕ»
  });

  it('the table minimum is the grip, the fixed columns and the name minimum', () => {
    const fixed = COLUMN_WIDTH.grip + COLUMN_WIDTH.sku + COLUMN_WIDTH.qty + COLUMN_WIDTH.price + COLUMN_WIDTH.sum + COLUMN_WIDTH.vat + COLUMN_WIDTH.remove;
    expect(tableMinWidth()).toBe(fixed + COLUMN_WIDTH.nameMin);
    expect(tableMinWidth(180)).toBe(fixed + 180);
  });

  it('the panel needs the table, its padding on both sides and room for a vertical scrollbar', () => {
    expect(panelHardMin()).toBe(tableMinWidth() + 2 * PANEL_PAD + SCROLLBAR);
    expect(panelPreferred()).toBe(tableMinWidth(COLUMN_WIDTH.namePreferred) + 2 * PANEL_PAD + SCROLLBAR);
    expect(panelPreferred()).toBeGreaterThan(panelHardMin());
  });

  it('gives the right half at least its minimum, and the left half about 290-360 px at 1280 and 1440 with the sidebar open', () => {
    for (const window of [1280, 1440]) {
      const total = window - SIDEBAR_WIDTH;
      const right = rightPanelWidth(total);
      expect(right).toBeGreaterThanOrEqual(panelHardMin());
      expect(total - right).toBeGreaterThanOrEqual(LEFT_MIN - 80);
    }
  });

  it('never overflows: at 1280 with the sidebar open the right half fits whole next to a left half that has no floor', () => {
    const total = 1280 - SIDEBAR_WIDTH;
    const right = rightPanelWidth(total);
    expect(right).toBeLessThanOrEqual(total);
    expect(total - right).toBeGreaterThanOrEqual(0);
    expect(right).toBeGreaterThanOrEqual(panelHardMin());
  });

  it('keeps the halves equal on a wide screen', () => {
    expect(rightPanelWidth(1680)).toBe(840);
    expect(rightPanelWidth(1200)).toBe(panelPreferred()); // half of 1200 is below the preferred width
  });

  it('never gives the right half less than its minimum, even in a narrow window', () => {
    expect(rightPanelWidth(900)).toBe(panelHardMin());
  });
});
