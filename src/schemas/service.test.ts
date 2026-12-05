import { describe, expect, it } from 'vitest';
import { seoFields } from './common';
import { serviceForm, toServiceBody } from './service';

const ok = {
  slug: 'cloud-architecture',
  title: 'Cloud',
  shortDescription: 'At least ten chars',
  fullContentHtml: '<p>x</p>',
  iconName: '',
  seoMetadata: { metaTitle: 'T', metaDescription: 'D', keywords: [], ogImage: '' },
};
const errorPaths = (v: unknown) => {
  const r = serviceForm.safeParse(v);
  return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
};

describe('service form', () => {
  it('accepts a valid service', () => expect(errorPaths(ok)).toEqual([]));

  it('rejects a slug with spaces and a 9-character description', () => {
    expect(errorPaths({ ...ok, slug: 'Data Eng' })).toEqual(['slug']);
    expect(errorPaths({ ...ok, shortDescription: '123456789' })).toEqual(['shortDescription']);
  });

  it('needs content and the two Google fields', () => {
    expect(
      errorPaths({ ...ok, fullContentHtml: '  ', seoMetadata: { ...ok.seoMetadata, metaTitle: '' } }),
    ).toEqual(['fullContentHtml', 'seoMetadata.metaTitle']);
  });

  it('sends empty icon as null and drops empty ogImage', () => {
    const body = toServiceBody(ok);
    expect(body.iconName).toBeNull();
    expect(body.seoMetadata?.ogImage).toBeUndefined();
  });

  it('PATCH body only has what was passed in', () => {
    expect(toServiceBody({ title: 'New' })).toEqual({ title: 'New' });
  });
});

describe('seo fields', () => {
  const seo = ok.seoMetadata;
  it('only takes http(s) share images, with our own message', () => {
    expect(seoFields.safeParse({ ...seo, ogImage: 'https://cdn.example.com/a.jpg' }).success).toBe(true);
    const bad = seoFields.safeParse({ ...seo, ogImage: 'javascript:alert(1)' });
    expect(bad.error?.issues[0]?.message).toBe('Must start with http:// or https://');
  });
  it('limits keywords to 30', () => {
    const many = Array.from({ length: 31 }, (_, i) => `k${i}`);
    expect(seoFields.safeParse({ ...seo, keywords: many }).success).toBe(false);
  });
});
