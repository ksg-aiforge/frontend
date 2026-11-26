import { priorityOf } from './priority';

describe('priorityOf', () => {
  it.each([
    [5, 'high'],
    [4, 'high'],
    [3, 'medium'],
    [2, 'low'],
    [0, 'low'],
    [null, 'pending'],
  ] as const)('%s -> %s', (score, expected) => expect(priorityOf(score)).toBe(expected));
});
