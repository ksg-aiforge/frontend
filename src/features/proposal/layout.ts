/**
 * Widths of the КП table and of the right half of the card (px). The table never scrolls sideways:
 * every column but the name has a fixed width that fits its widest value, and the right half is at
 * least as wide as the table plus its padding; the left half gives the room up (down to LEFT_MIN).
 */
export const COLUMN_WIDTH = {
  grip: 22,
  /** An article of 11 characters (KL4863RAPFS) in Onest 13.5 px. */
  sku: 116,
  /** Flexible: the minimum keeps the name readable with an ellipsis, the preferred width shows most names. */
  nameMin: 116,
  namePreferred: 180,
  /** Three digits. */
  qty: 64,
  /** 9 999 999,99 */
  price: 100,
  /** 99 999 999,99 */
  sum: 108,
  /** VAT of the largest sum: 18 032 786,88 */
  vat: 108,
  /** Delete icon (32 px button) and its room. */
  remove: 36,
} as const;

/** Padding of the right half on each side. */
export const PANEL_PAD = 12;
/** The left half (Обзор, Документы, Комментарии) is never narrower than about this. */
export const LEFT_MIN = 360;
/** Expanded sidebar of the app shell. */
export const SIDEBAR_WIDTH = 240;

export const tableMinWidth = (name: number = COLUMN_WIDTH.nameMin): number =>
  COLUMN_WIDTH.grip +
  COLUMN_WIDTH.sku +
  name +
  COLUMN_WIDTH.qty +
  COLUMN_WIDTH.price +
  COLUMN_WIDTH.sum +
  COLUMN_WIDTH.vat +
  COLUMN_WIDTH.remove;

/** The right half is never narrower than this. */
export const panelHardMin = (): number => tableMinWidth() + 2 * PANEL_PAD;
/** The width at which the name column has its preferred width. */
export const panelPreferred = (): number => tableMinWidth(COLUMN_WIDTH.namePreferred) + 2 * PANEL_PAD;

/**
 * Width of the right half for a card `total` px wide: half of it when that is enough, otherwise the
 * preferred width, shrinking toward the hard minimum while the left half would drop under LEFT_MIN.
 * The stylesheet states the same rule as `clamp(hardMin, 100% - LEFT_MIN, preferred)` on a flex item.
 */
export const rightPanelWidth = (total: number): number => {
  const min = Math.min(panelPreferred(), Math.max(panelHardMin(), total - LEFT_MIN));
  return Math.max(total / 2, min);
};
