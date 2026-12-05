import { describe, expect, it } from 'vitest';
import { revalidateForm, toPaths } from './revalidation';

const SITE = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const issues = (v: unknown) => revalidateForm.safeParse(v).error?.issues.map((i) => i.message) ?? [];

describe('revalidateForm', () => {
  it('accepts paths, *, and an empty box', () => {
    expect(issues({ siteId: SITE, paths: '/services\n  /locations/dhaka  \n\n*' })).toEqual([]);
    expect(issues({ siteId: SITE, paths: '' })).toEqual([]);
  });

  it('marks a line without a leading slash, and a missing website', () => {
    expect(issues({ siteId: SITE, paths: '/ok\nabc' })).toEqual([
      'Every line must start with / (or be just * for the whole website)',
    ]);
    expect(issues({ siteId: '', paths: '' })).toEqual(['Pick a website']);
  });

  it('limits the number and length of paths like the backend', () => {
    const many = Array.from({ length: 201 }, (_, i) => `/p${i}`).join('\n');
    expect(issues({ siteId: SITE, paths: many })).toEqual(['At most 200 paths at once']);
    expect(issues({ siteId: SITE, paths: '/' + 'a'.repeat(300) })).toEqual([
      'A path can be at most 300 characters',
    ]);
  });
});

describe('toPaths', () => {
  it('sends nothing for an empty box (= whole website), and each path once', () => {
    expect(toPaths(' \n ')).toEqual({});
    expect(toPaths('/a\n/b\n/a')).toEqual({ paths: ['/a', '/b'] });
  });
});
