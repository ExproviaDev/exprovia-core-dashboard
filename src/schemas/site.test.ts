import { describe, expect, it } from 'vitest';
import { slugify } from './common';
import { siteForm, toSiteBody } from './site';

const ok = {
  name: 'Exprovia Cloud',
  slug: 'exprovia-cloud',
  allowedOrigins: ['https://cloud.example.com'],
  revalidationUrl: '',
  aiSystemPrompt: '',
  isActive: true,
};

const errorPaths = (v: unknown) => {
  const r = siteForm.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('siteForm', () => {
  it('accepts a valid site and lowercases origins', () => {
    const r = siteForm.parse({
      ...ok,
      allowedOrigins: ['HTTPS://Cloud.Example.com', 'http://localhost:3000'],
    });
    expect(r.allowedOrigins).toEqual(['https://cloud.example.com', 'http://localhost:3000']);
  });

  it('marks the bad origin by its index', () => {
    expect(errorPaths({ ...ok, allowedOrigins: ['https://a.com', 'https://b.com/'] })).toEqual([
      'allowedOrigins.1',
    ]);
    expect(errorPaths({ ...ok, allowedOrigins: ['https://a.com/path'] })).toEqual(['allowedOrigins.0']);
    expect(errorPaths({ ...ok, allowedOrigins: ['*'] })).toEqual(['allowedOrigins.0']);
  });

  it('needs at least one origin', () => {
    expect(errorPaths({ ...ok, allowedOrigins: [] })).toEqual(['allowedOrigins']);
  });

  it('only takes http(s) revalidation URLs', () => {
    expect(errorPaths({ ...ok, revalidationUrl: 'https://site.com/api/revalidate' })).toEqual([]);
    expect(errorPaths({ ...ok, revalidationUrl: 'javascript:alert(1)' })).toEqual(['revalidationUrl']);
    expect(errorPaths({ ...ok, revalidationUrl: 'ftp://site.com' })).toEqual(['revalidationUrl']);
    expect(errorPaths({ ...ok, revalidationUrl: 'https://' })).toEqual(['revalidationUrl']);
    // our message, not zod's "expected ''"
    const r = siteForm.safeParse({ ...ok, revalidationUrl: 'javascript:alert(1)' });
    expect(r.error?.issues[0]?.message).toBe('Must start with http:// or https://');
  });

  it('rejects a bad slug', () => {
    expect(errorPaths({ ...ok, slug: 'Bad Slug' })).toEqual(['slug']);
    expect(errorPaths({ ...ok, slug: 'a--b' })).toEqual(['slug']);
  });
});

describe('toSiteBody', () => {
  it('sends an empty revalidation URL as null', () => {
    expect(toSiteBody({ revalidationUrl: '' })).toEqual({ revalidationUrl: null });
  });
  it('leaves other fields alone', () => {
    expect(toSiteBody({ name: 'X Site' })).toEqual({ name: 'X Site' });
  });
});

describe('slugify', () => {
  it('turns a name into a slug', () => {
    expect(slugify('  My Cloud Site! ')).toBe('my-cloud-site');
    expect(slugify('Café & Co')).toBe('cafe-co');
    expect(slugify('a'.repeat(120))).toHaveLength(100);
  });
});
