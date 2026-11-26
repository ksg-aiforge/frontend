import { CONTENT_WIDTH, COLUMN_WIDTHS, FILTER_GAP, FILTER_WIDTHS, TITLE_MIN_WIDTH } from './layout';

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

describe('1440 px layout budget', () => {
  it('content area is the 1440 viewport minus 16 px page padding on each side', () => {
    expect(CONTENT_WIDTH).toBe(1408);
  });

  it('table columns plus the minimal title column fit the content width', () => {
    expect(sum(COLUMN_WIDTHS) + TITLE_MIN_WIDTH).toBeLessThanOrEqual(CONTENT_WIDTH);
  });

  it('all filter controls and gaps fit one row in the content width', () => {
    const n = Object.keys(FILTER_WIDTHS).length;
    expect(sum(FILTER_WIDTHS) + FILTER_GAP * (n - 1)).toBeLessThanOrEqual(CONTENT_WIDTH);
  });
});
