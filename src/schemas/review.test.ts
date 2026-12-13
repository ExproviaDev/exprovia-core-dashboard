import { describe, expect, it } from 'vitest';
import { reviewForm, toReviewBody, type ReviewForm } from './review';

const ok: ReviewForm = {
  name: 'Demo Client',
  slug: 'demo-client',
  project: '',
  quote: 'Great work.',
  rating: 5,
  avatarUrl: '',
  tone: '',
  allSites: true,
  siteIds: [],
};
const paths = (v: unknown) => {
  const r = reviewForm.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('review form', () => {
  it('accepts a review; empty optional boxes go as null', () => {
    expect(paths(ok)).toEqual([]);
    expect(toReviewBody(ok)).toEqual({
      name: 'Demo Client',
      slug: 'demo-client',
      project: null,
      quote: 'Great work.',
      rating: 5,
      avatarUrl: null,
      tone: null,
    });
  });
  it('1 to 5 whole stars', () => {
    for (const rating of [0, 6, 4.5]) expect(paths({ ...ok, rating })).toEqual(['rating']);
  });
  it('a photo is an https:// link or a /path', () => {
    expect(paths({ ...ok, avatarUrl: 'https://res.cloudinary.com/x/a.png' })).toEqual([]);
    expect(paths({ ...ok, avatarUrl: '/images/a.png' })).toEqual([]);
    for (const avatarUrl of ['http://x.example/a.png', '//evil.example/a', 'javascript:alert(1)'])
      expect(paths({ ...ok, avatarUrl })).toEqual(['avatarUrl']);
  });
  it('only some websites: at least one ticked', () => {
    expect(paths({ ...ok, allSites: false })).toEqual(['siteIds']);
    expect(paths({ ...ok, allSites: false, siteIds: ['x'] })).toEqual([]);
  });
});
