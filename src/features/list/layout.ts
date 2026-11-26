/** Width budget at a 1440 px viewport: 1440 minus 16 px page padding on each side. */
export const CONTENT_WIDTH = 1408;

/** Fixed column widths in px; the title column takes the remainder (never below TITLE_MIN_WIDTH). */
export const COLUMN_WIDTHS = {
  score: 76,
  source: 96,
  customer: 150,
  nmc: 100,
  deadline: 150,
  status: 96,
  vendors: 150,
  risks: 150,
  recommendation: 110,
} as const;
export const TITLE_MIN_WIDTH = 230;

export const FILTER_GAP = 8;
/** Minimal (flex-basis) widths in px; the search field grows into the free space. */
export const FILTER_WIDTHS = {
  text: 220,
  source: 120,
  status: 120,
  deadlineFrom: 128,
  deadlineTo: 128,
  nmcMin: 100,
  nmcMax: 100,
  vendor: 120,
} as const;
