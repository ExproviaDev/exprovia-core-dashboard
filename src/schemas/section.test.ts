import { describe, expect, it } from 'vitest';
import { isMegaMenu, megaMenuForm, menuPath, sectionForm } from './section';

const issues = (schema: typeof megaMenuForm | typeof sectionForm, v: unknown) =>
  schema.safeParse(v).error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? [];

describe('megaMenuForm', () => {
  it('accepts columns of links', () => {
    const v = { columns: [{ title: 'Services', items: [{ label: 'Cloud', slug: '/services/cloud' }] }] };
    expect(issues(megaMenuForm, v)).toEqual([]);
  });

  it('marks a link without a leading slash', () => {
    const v = { columns: [{ title: 'Services', items: [{ label: 'Cloud', slug: 'services/cloud' }] }] };
    expect(issues(megaMenuForm, v)).toEqual([
      'columns.0.items.0.slug: Must start with /, e.g. /services/cloud',
    ]);
  });
});

describe('sectionForm', () => {
  const good = {
    sectionType: 'HOMEPAGE',
    sectionKey: 'hero',
    content: '{"title":"Hi"}',
    displayOrder: 0,
    isActive: true,
  };

  it('accepts JSON objects and lists', () => {
    expect(issues(sectionForm, good)).toEqual([]);
    expect(issues(sectionForm, { ...good, content: '[1, 2]' })).toEqual([]);
  });

  it('rejects broken JSON, a bad key and an empty order', () => {
    expect(
      issues(sectionForm, { ...good, content: '{nope', sectionKey: '1hero', displayOrder: NaN }),
    ).toEqual([
      'sectionKey: Start with a letter, then letters, numbers, _ or -',
      'content: Must be JSON: an object {…} or a list […]',
      'displayOrder: Enter a whole number, 0 or more',
    ]);
  });
});

describe('helpers', () => {
  it('knows the mega menu', () => {
    expect(isMegaMenu({ sectionType: 'NAVIGATION', sectionKey: 'megaMenu' })).toBe(true);
    expect(isMegaMenu({ sectionType: 'HOMEPAGE', sectionKey: 'megaMenu' })).toBe(false);
  });

  it('maps server paths onto the menu form', () => {
    expect(menuPath('content.0.items.1.slug')).toBe('columns.0.items.1.slug');
  });
});
