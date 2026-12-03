import { describe, expect, it } from 'vitest';
import { caseStudyForm, toCaseStudyBody, type CaseStudyForm } from './caseStudy';
import { emptySeo } from './common';

const good: CaseStudyForm = {
  slug: 'acme-cloud-move',
  clientName: 'Acme',
  title: 'Moving Acme to the cloud',
  summary: 'How we moved a shop to the cloud in six weeks.',
  fullContentHtml: '',
  coverImage: '',
  metrics: [{ label: 'Faster pages', value: '3x' }],
  customSeo: false,
  seoMetadata: emptySeo,
};
const issues = (v: unknown) =>
  caseStudyForm.safeParse(v).error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? [];

describe('caseStudyForm', () => {
  it('accepts a case study with empty content and no cover image', () => {
    expect(issues(good)).toEqual([]);
  });

  it('only takes http(s) cover images', () => {
    expect(issues({ ...good, coverImage: 'javascript:alert(1)' })).toEqual([
      'coverImage: Must start with http:// or https://',
    ]);
    expect(issues({ ...good, coverImage: 'https://cdn.example.com/a.png' })).toEqual([]);
  });

  it('points at the empty part of a metric row', () => {
    expect(issues({ ...good, metrics: [{ label: 'Speed', value: ' ' }] })).toEqual([
      'metrics.0.value: Enter a value',
    ]);
  });

  it('allows at most 12 metrics', () => {
    const metrics = Array.from({ length: 13 }, (_, i) => ({ label: `M${i}`, value: '1' }));
    expect(issues({ ...good, metrics })).toEqual(['metrics: At most 12 results']);
  });
});

describe('toCaseStudyBody', () => {
  it('sends null for an empty cover image and for SEO when the switch is off', () => {
    const body = toCaseStudyBody(good);
    expect(body).toMatchObject({ coverImage: null, seoMetadata: null });
    expect(body).not.toHaveProperty('customSeo');
  });
});
