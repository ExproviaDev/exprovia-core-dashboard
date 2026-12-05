import { describe, expect, it } from 'vitest';
import { revalidateForm, toTags } from './revalidation';

const SITE = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const issues = (v: unknown) => revalidateForm.safeParse(v).error?.issues.map((i) => i.message) ?? [];

describe('revalidateForm', () => {
  it('accepts tags and an empty box', () => {
    expect(
      issues({ siteId: SITE, tags: 'service-pages\n  service-page:ai-chatbots  \n\nbootstrap' }),
    ).toEqual([]);
    expect(issues({ siteId: SITE, tags: '' })).toEqual([]);
  });

  it('marks a path or an upper-case line, and a missing website', () => {
    for (const bad of ['/services', 'Service-Pages', '*'])
      expect(issues({ siteId: SITE, tags: `bootstrap\n${bad}` })).toEqual([
        'Use lowercase letters, numbers, - or : on each line, e.g. service-page:ai-chatbots',
      ]);
    expect(issues({ siteId: '', tags: '' })).toEqual(['Pick a website']);
  });

  it('at most 50 tags, like the backend', () => {
    const many = Array.from({ length: 51 }, (_, i) => `tag-${i}`).join('\n');
    expect(issues({ siteId: SITE, tags: many })).toEqual(['At most 50 tags at once']);
  });
});

describe('toTags', () => {
  it('sends nothing for an empty box (= whole website), and each tag once', () => {
    expect(toTags(' \n ')).toEqual({});
    expect(toTags('a\nb\na')).toEqual({ tags: ['a', 'b'] });
  });
});
