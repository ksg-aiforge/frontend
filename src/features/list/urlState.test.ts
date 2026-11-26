import { DEFAULT_LIST_STATE, mergeQuery, parseListState, serializeListState, type ListState } from './urlState';

describe('list URL state', () => {
  it('serialises the default state to an empty query', () => {
    expect(serializeListState(DEFAULT_LIST_STATE)).toEqual({});
  });

  it('round-trips a full state', () => {
    const state: ListState = {
      filters: {
        admission: ['review', 'excluded'],
        score: [5, 0, 'none'],
        text: 'касперский, 10',
        source: ['tektorg', 'click'],
        status: ['new'],
        vendor: ['kaspersky'],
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
    const state: ListState = { ...DEFAULT_LIST_STATE, filters: { admission: ['excluded'], text: 'a&b=c #1' }, page: 2 };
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
      filters: { admission: ['admitted'], source: ['tektorg', 'click'] },
    });
    expect(parseListState({ page: '2.5' }).page).toBe(1);
    expect(parseListState({ page: '7' }).page).toBe(7);
    expect(parseListState({ sort: 'title:asc' }).sort).toEqual({ key: 'title', dir: 'asc' });
  });

  it('takes the first value of repeated params and tolerates empty input', () => {
    expect(parseListState({ admission: ['review', 'excluded'] }).filters.admission).toEqual(['review']);
    expect(parseListState({})).toEqual(DEFAULT_LIST_STATE);
    expect(parseListState({ q: '' }).filters).toEqual({ admission: ['admitted'] });
  });

  it('maps the legacy tab= to the admission filter', () => {
    expect(parseListState({ tab: 'review' }).filters.admission).toEqual(['review']);
    expect(parseListState({ tab: 'excluded' }).filters.admission).toEqual(['excluded']);
    expect(parseListState({ tab: 'admitted' }).filters.admission).toEqual(['admitted']);
    expect(parseListState({ tab: ['review', 'excluded'] }).filters.admission).toEqual(['review']);
  });

  it('prefers admission= over the legacy tab=', () => {
    expect(parseListState({ admission: 'excluded', tab: 'review' }).filters.admission).toEqual(['excluded']);
  });

  it('drops the legacy quick= and writes tab links back as admission=', () => {
    const parsed = parseListState({ tab: 'review', quick: 'burning' });
    expect(parsed.filters).toEqual({ admission: ['review'] });
    expect(parsed.filters).not.toHaveProperty('quick');
    const merged = mergeQuery({ tab: 'review', quick: 'burning', now: 'x' }, parsed);
    expect(merged).toEqual({ now: 'x', admission: 'review' });
  });

  it('admission=all is «Все»: no admission filter, and it round-trips', () => {
    const state = parseListState({ admission: 'all' });
    expect(state.filters.admission).toBeUndefined();
    expect(serializeListState(state)).toEqual({ admission: 'all' });
    expect(parseListState(serializeListState(state))).toEqual(state);
  });

  it('serialises the default admission to nothing and keeps score', () => {
    expect(serializeListState({ ...DEFAULT_LIST_STATE, filters: { admission: ['admitted'], score: [3, 'none'] } })).toEqual({ score: '3,none' });
  });

  it('merges list params into the current query without dropping foreign ones', () => {
    const merged = mergeQuery({ now: '2026-12-03T00:00:00Z', admission: 'review', page: '4' }, { ...DEFAULT_LIST_STATE, page: 2 });
    expect(merged).toEqual({ now: '2026-12-03T00:00:00Z', page: '2' });
  });
});

describe('list state and foreign query params', () => {
  it('keeps ?reset=1 and ?now= through a state change (the page strips reset itself)', () => {
    expect(mergeQuery({ reset: '1', now: '2026-12-01' }, DEFAULT_LIST_STATE)).toEqual({ reset: '1', now: '2026-12-01' });
  });
  it('keeps «Все» (no admission) as admission=all and the default as no param', () => {
    expect(serializeListState({ ...DEFAULT_LIST_STATE, filters: {} })).toEqual({ admission: 'all' });
    expect(serializeListState(DEFAULT_LIST_STATE)).toEqual({});
  });
});
