import { DEFAULT_LIST_STATE, mergeQuery, parseListState, serializeListState, type ListState } from './urlState';

describe('list URL state', () => {
  it('serialises the default state to an empty query', () => {
    expect(serializeListState(DEFAULT_LIST_STATE)).toEqual({});
  });

  it('round-trips a full state', () => {
    const state: ListState = {
      filters: {
        includeArchived: true,
        score: [5, 0, 'none'],
        text: 'касперский, 10',
        source: ['tektorg', 'click'],
        status: ['new', 'processing'],
        vendor: ['kaspersky', 'drweb'],
        deadlineFrom: '2026-12-01',
        deadlineTo: '2026-12-31',
        nmcMin: 1000,
        nmcMax: 500000.5,
      },
      sort: { key: 'nmc', dir: 'desc' },
      page: 3,
    };
    expect(parseListState(serializeListState(state))).toEqual(state);
  });

  it('survives a trip through a URL query string', () => {
    const state: ListState = { ...DEFAULT_LIST_STATE, filters: { includeArchived: true, text: 'a&b=c #1' }, page: 2 };
    const qs = new URLSearchParams(serializeListState(state)).toString();
    expect(parseListState(Object.fromEntries(new URLSearchParams(qs)))).toEqual(state);
  });

  it('ignores garbage values and falls back to defaults', () => {
    const parsed = parseListState({
      tab: 'nope',
      score: '9,x',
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
    expect(parseListState({ status: ['new', 'won'] }).filters.status).toEqual(['new']);
    expect(parseListState({})).toEqual(DEFAULT_LIST_STATE);
    expect(parseListState({ q: '' }).filters).toEqual({});
  });

  it('has no default filter: no admission filter exists, the list opens unfiltered', () => {
    expect(DEFAULT_LIST_STATE.filters).toEqual({});
    expect(serializeListState(DEFAULT_LIST_STATE)).toEqual({});
  });

  it('drops the retired tab=, admission= and quick= params for good', () => {
    const parsed = parseListState({ tab: 'review', admission: 'excluded', quick: 'burning' });
    expect(parsed.filters).toEqual({});
    expect(mergeQuery({ tab: 'review', admission: 'all', quick: 'burning', now: 'x' }, parsed)).toEqual({ now: 'x' });
  });

  it('archive=1 shows archived tenders; anything else keeps them hidden', () => {
    expect(parseListState({ archive: '1' }).filters.includeArchived).toBe(true);
    expect(parseListState({ archive: '0' }).filters.includeArchived).toBeUndefined();
    expect(parseListState({ archive: 'yes' }).filters.includeArchived).toBeUndefined();
    expect(serializeListState({ ...DEFAULT_LIST_STATE, filters: { includeArchived: true } })).toEqual({ archive: '1' });
    expect(serializeListState({ ...DEFAULT_LIST_STATE, filters: { includeArchived: false } })).toEqual({});
  });

  it('reads the new sort keys and the removed statuses are ignored', () => {
    expect(parseListState({ sort: 'vendor:asc' }).sort).toEqual({ key: 'vendor', dir: 'asc' });
    expect(parseListState({ sort: 'customer:desc' }).sort).toEqual({ key: 'customer', dir: 'desc' });
    expect(parseListState({ sort: 'source:asc' }).sort).toEqual({ key: 'source', dir: 'asc' });
    expect(parseListState({ status: 'review,archived' }).filters.status).toBeUndefined();
    expect(parseListState({ status: 'processing,excluded' }).filters.status).toEqual(['processing', 'excluded']);
  });

  it('merges list params into the current query without dropping foreign ones', () => {
    const merged = mergeQuery({ now: '2026-12-03T00:00:00Z', archive: '1', page: '4' }, { ...DEFAULT_LIST_STATE, page: 2 });
    expect(merged).toEqual({ now: '2026-12-03T00:00:00Z', page: '2' });
  });
});

describe('list state and foreign query params', () => {
  it('keeps ?reset=1 and ?now= through a state change (the page strips reset itself)', () => {
    expect(mergeQuery({ reset: '1', now: '2026-12-01' }, DEFAULT_LIST_STATE)).toEqual({ reset: '1', now: '2026-12-01' });
  });
});
