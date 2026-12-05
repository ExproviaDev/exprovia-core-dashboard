import { describe, expect, it } from 'vitest';
import { emptySeo } from './common';
import { locationForm, toLocationBody, type LocationForm } from './location';

const good: LocationForm = {
  serviceId: '11111111-1111-4111-8111-111111111111',
  citySlug: 'dhaka',
  cityName: 'Dhaka',
  countryCode: 'bd',
  localizedTitle: 'Cloud Architecture in Dhaka',
  localizedContentHtml: '<p>Hello Dhaka</p>',
  schemaJson: '{}',
  customSeo: false,
  seoMetadata: emptySeo,
};
const issues = (v: unknown) =>
  locationForm.safeParse(v).error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? [];

describe('locationForm', () => {
  it('accepts a good location with the SEO switch off and empty SEO', () => {
    expect(issues(good)).toEqual([]);
  });

  it('needs a service', () => {
    expect(issues({ ...good, serviceId: '' })).toEqual(['serviceId: Pick a service']);
  });

  it('only takes a JSON object for schemaJson', () => {
    for (const bad of ['[1,2]', '{broken', 'null', '"text"'])
      expect(issues({ ...good, schemaJson: bad })[0]).toMatch(/^schemaJson: Must be a JSON object/);
  });

  it('checks SEO only when the switch is on, together with other errors', () => {
    const v = { ...good, cityName: 'D', customSeo: true };
    expect(issues(v)).toEqual([
      'cityName: City name needs at least 2 letters',
      'seoMetadata.metaTitle: Enter a title for Google',
      'seoMetadata.metaDescription: Enter a short description for Google',
    ]);
  });
});

describe('toLocationBody', () => {
  it('uppercases the country, parses JSON and sends null SEO when the switch is off', () => {
    const body = toLocationBody({ ...good, schemaJson: '{"@type":"Service"}' });
    expect(body).toMatchObject({ countryCode: 'BD', schemaJson: { '@type': 'Service' }, seoMetadata: null });
    expect(body).not.toHaveProperty('customSeo');
  });

  it('sends cleaned SEO when the switch is on', () => {
    const seo = { metaTitle: ' Dhaka ', metaDescription: 'Cloud in Dhaka', keywords: ['cloud'], ogImage: '' };
    expect(toLocationBody({ ...good, customSeo: true, seoMetadata: seo }).seoMetadata).toEqual({
      metaTitle: 'Dhaka',
      metaDescription: 'Cloud in Dhaka',
      keywords: ['cloud'],
      ogImage: undefined,
    });
  });
});
