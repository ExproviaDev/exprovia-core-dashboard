import { describe, expect, it } from 'vitest';
import { leadFilters, toLeadQuery } from './lead';

describe('leadFilters', () => {
  it('keeps valid filters', () => {
    const f = leadFilters.parse({
      status: 'NEW',
      syncStatus: 'FAILED',
      canEmail: 'yes',
      from: '2026-12-01',
      to: '2026-12-01',
    });
    expect(f).toEqual({
      status: 'NEW',
      syncStatus: 'FAILED',
      canEmail: 'yes',
      from: '2026-12-01',
      to: '2026-12-01',
    });
  });

  it('drops a hand-edited value instead of failing', () => {
    expect(leadFilters.parse({ status: 'WON', siteId: 'abc', from: '1/12/2026', canEmail: 'maybe' })).toEqual(
      {
        canEmail: undefined,
        status: undefined,
        siteId: undefined,
        from: undefined,
        to: undefined,
        syncStatus: undefined,
      },
    );
  });

  it('marks "to" when it is before "from"', () => {
    const r = leadFilters.safeParse({ from: '2026-12-02', to: '2026-12-01' });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]).toMatchObject({ path: ['to'], message: '"To" must be on or after "From"' });
  });
});

describe('toLeadQuery', () => {
  it('sends the whole "to" day, in local time, and leaves other keys alone', () => {
    const q = toLeadQuery({ from: '2026-12-01', to: '2026-12-01', page: 2 });
    expect(q.page).toBe(2);
    // whatever the time zone: from = local midnight, to = one ms before the next local midnight
    expect(new Date(q.from as string).getHours()).toBe(0);
    expect(new Date(q.from as string).getDate()).toBe(1);
    expect(new Date(q.to as string).getTime() - new Date(q.from as string).getTime()).toBe(
      24 * 3600 * 1000 - 1,
    );
    expect(toLeadQuery({ status: 'NEW' })).toEqual({
      status: 'NEW',
      from: undefined,
      to: undefined,
    });
  });
});

describe('a day that does not exist', () => {
  it('is dropped from the filters, like any hand-edited value', () => {
    const f = leadFilters.parse({ from: '2026-13-01', to: '2026-02-30' });
    expect(f.from).toBeUndefined();
    expect(f.to).toBeUndefined();
    expect(leadFilters.parse({ from: '2028-02-29' }).from).toBe('2028-02-29'); // leap day is real
  });

  it('does not throw in toLeadQuery (the table maps the raw URL through it)', () => {
    expect(() => toLeadQuery({ from: '2026-13-01', to: 'abc' })).not.toThrow();
    expect(toLeadQuery({ from: '2026-13-01', to: 'abc' })).toMatchObject({ from: undefined, to: undefined });
  });
});
