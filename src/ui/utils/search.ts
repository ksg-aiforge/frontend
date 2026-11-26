export interface MatchOccurrence {
  index: number;
  total: number;
}

/** Collapse whitespace + lowercase. Mirrors the PDF text-layer normalization. */
export const normalizeSearchText = (value: string): string =>
  value.toLowerCase().replace(/\s+/g, ' ').trim();

/** Drop parenthesised content (OCR annotations, codes, etc.). */
export const stripParenthesesContent = (value: string): string =>
  value.replace(/\([^)]*\)/g, ' ');
