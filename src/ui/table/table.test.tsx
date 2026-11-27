import { growWidth } from './table';

describe('growWidth', () => {
  it('keeps the base width when nothing is spare or the column does not grow', () => {
    expect(growWidth(100, 0.2, 0)).toBe(100);
    expect(growWidth(100, 0.2, -50)).toBe(100);
    expect(growWidth(100, undefined, 300)).toBe(100);
  });
  it('adds its share of the spare room, rounded down', () => {
    expect(growWidth(100, 0.2, 165)).toBe(133);
    expect(growWidth(100, 0.5, 11)).toBe(105);
  });
  it('shares of 1 or less never take more than the spare room', () => {
    const extra = 200;
    const shares = [0.18, 0.22, 0.1];
    const total = shares.reduce((sum, g) => sum + (growWidth(0, g, extra)), 0);
    expect(total).toBeLessThanOrEqual(extra);
  });
});
