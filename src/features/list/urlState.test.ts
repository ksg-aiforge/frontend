import { DEFAULT_LIST_STATE, mergeQuery, parseListState, serializeListState, type ListState } from './urlState';

describe('list URL state', () => {
  it('serialises the default state to an empty query', () => {
    expect(serializeListState(DEFAULT_LIST_STATE)).toEqual({});
  });

  it('round-trips a full state', () => {
    const state: ListState = {
      tab: 'review',
      filters: {
        text: 'касперский, 10',
        source: ['tektorg', 'click'],
        status: ['new'],
        vendor: ['kaspersky'],
        deadlineFrom: '2026-12-01',
        deadlineTo: '2026-12-31',
        nmcMin: 1000,
        nmcMax: 500000.5,
        quick: 'burning',
      },
      sort: { key: 'nmc', dir: 'desc' },
      page: 3,
    };
    expect(parseListState(serializeListState(state))).toEqual(state);
  });

  it('survives a trip through a URL query string', () => {
    const state: ListState = { ...DEFAULT_LIST_STATE, tab: 'excluded', filters: { text: 'a&b=c #1' }, page: 2 };
    const qs = new URLSearchParams(serializeListState(state)).toString();
    expect(parseListState(Object.fromEntries(new URLSearchParams(qs)))).toEqual(state);
  });

  it('ignores garbage values and falls back to defaults', () => {
    const parsed = parseListState({
      tab: 'nope',
      source: 'tektorg,evil,click',
      status: ['bad'],
      vendor: 'zzz',
      quick: 'later',
      sort: 'hack:up',
      page: '-4',
      from: 'tomorrow',
      to: '2026-13-45x',
      min: 'abc',
      max: '-1',
    });
    expect(parsed).toEqual({
      ...DEFAULT_LIST_STATE,
      filters: { source: ['tektorg', 'click'] },
    });
    expect(parseListState({ page: '2.5' }).page).toBe(1);
    expect(parseListState({ page: '7' }).page).toBe(7);
    expect(parseListState({ sort: 'title:asc' }).sort).toEqual({ key: 'title', dir: 'asc' });
  });

  it('takes the first value of repeated params and tolerates empty input', () => {
    expect(parseListState({ tab: ['review', 'excluded'] }).tab).toBe('review');
    expect(parseListState({})).toEqual(DEFAULT_LIST_STATE);
    expect(parseListState({ q: '' }).filters).toEqual({});
  });

  it('merges list params into the current query without dropping foreign ones', () => {
    const merged = mergeQuery({ now: '2026-12-03T00:00:00Z', tab: 'review', page: '4' }, { ...DEFAULT_LIST_STATE, page: 2 });
    expect(merged).toEqual({ now: '2026-12-03T00:00:00Z', page: '2' });
  });
});
