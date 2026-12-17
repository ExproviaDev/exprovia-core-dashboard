import { describe, expect, it } from 'vitest';
import {
  ENTITY_TYPES,
  featuredLabel,
  featuredLimit,
  hasFeatured,
  hasHomeSwitch,
  HOME_LIMIT,
  limitToast,
  notLiveToast,
  offlineLabel,
  move,
  optionLabel,
  readType,
  searchesHere,
  SOURCE,
  TYPE_LABEL,
} from './order';

describe('move', () => {
  it('moves one item up or down', () => {
    expect(move(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b']);
    expect(move(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
  });

  it('leaves the list as it is for a move past either end', () => {
    expect(move(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(move(['a', 'b'], 1, 2)).toEqual(['a', 'b']);
  });
});

describe('readType and optionLabel', () => {
  it('falls back to services for a wrong ?entityType=', () => {
    expect(readType('LOCATION')).toBe('SERVICE'); // city pages are out for now
    expect(readType('SERVICE_CATEGORY')).toBe('SERVICE_CATEGORY');
    expect(readType('SOLUTION_GROUP')).toBe('SOLUTION_GROUP');
    expect(readType('SOLUTION')).toBe('SOLUTION');
    expect(readType('PAGE')).toBe('SERVICE');
    expect(readType(null)).toBe('SERVICE');
  });

  it('reads a main service by its name', () => {
    expect(optionLabel({ id: '1', name: 'AI Agents', slug: 'ai-agents' })).toEqual({
      title: 'AI Agents',
      slug: 'ai-agents',
    });
  });
});

describe('solutions in Mappings', () => {
  it('every type has a label and a source list', () => {
    for (const t of ENTITY_TYPES) {
      expect(TYPE_LABEL[t]).toBeTruthy();
      expect(SOURCE[t]).toMatch(/^\//);
    }
    expect(TYPE_LABEL.SOLUTION_GROUP).toBe('Solution categories');
    expect(SOURCE.SOLUTION).toBe('/solutions');
    expect(TYPE_LABEL.REVIEW).toBe('Reviews');
    expect(SOURCE.REVIEW).toBe('/reviews');
    expect(featuredLabel('REVIEW')).toBe('On the home page');
    expect(featuredLimit('REVIEW')).toBe(6);
    expect(featuredLimit('SERVICE')).toBeNull();
    expect(featuredLimit('SERVICE_CATEGORY')).toBe(6);
    expect(featuredLimit('WORK')).toBe(4);
    expect(limitToast('WORK', 'featured').message).toContain('At most 4 projects');
    expect(limitToast('SERVICE_CATEGORY', 'featured').message).toMatch(/At most 6 service categories/);
  });

  it('work: ordered here, with the home page switch (at most 4)', () => {
    expect(TYPE_LABEL.WORK).toBe('Work');
    expect(SOURCE.WORK).toBe('/work');
    expect(hasFeatured('WORK')).toBe(true);
    expect(featuredLabel('WORK')).toBe('On the home page');
    expect(hasFeatured('CASE_STUDY')).toBe(true);
    expect(optionLabel({ id: '1', client: 'Acme', headline: 'A new store', slug: 'acme' })).toEqual({
      title: 'Acme: A new store',
      slug: 'acme',
    });
  });

  it('insights: 1 Editor’s pick and 6 on the home page, each with its own message', () => {
    expect(featuredLimit('INSIGHT')).toBe(1);
    expect(HOME_LIMIT).toBe(6);
    expect(hasHomeSwitch('INSIGHT')).toBe(true);
    expect(hasHomeSwitch('REVIEW')).toBe(false);
    expect(limitToast('INSIGHT', 'featured').message).toMatch(/Only 1 article can be the Editor’s pick/);
    expect(limitToast('INSIGHT', 'home').message).toMatch(/At most 6 articles can be on the home page/);
    expect(limitToast('REVIEW', 'featured').message).toMatch(/At most 6 reviews/);
    expect(notLiveToast('INSIGHT', 'home').message).toMatch(/Only live articles can be on the home page/);
    expect(notLiveToast('INSIGHT', 'featured').message).toMatch(
      /Only live articles can be the Editor’s pick/,
    );
  });

  it('every list: a draft or archived item cannot be switched on, and the toast says it in its own words', () => {
    expect(notLiveToast('SERVICE_CATEGORY', 'featured')).toEqual({
      title: 'This service category is not live',
      message:
        'Only live service categories can be featured. Put it live in its editor first, then turn this on.',
    });
    expect(notLiveToast('REVIEW', 'featured').message).toMatch(
      /^Only live reviews can be on the home page\./,
    );
    expect(notLiveToast('SOLUTION_GROUP', 'featured').message).toMatch(
      /^Only live solution categories can be on the home page\./,
    );
    expect(notLiveToast('SOLUTION', 'featured').message).toMatch(
      /^Only live solutions can be Most requested\./,
    );
    expect(notLiveToast('SERVICE', 'featured').message).toMatch(/^Only live services can be featured\./);
    expect(offlineLabel('draft')).toBe('Draft');
    expect(offlineLabel('archived')).toBe('Archived');
    expect(offlineLabel('published')).toBeNull();
    expect(offlineLabel(null)).toBeNull();
  });

  it('groups: searched in the picker, Featured = on the home page; solutions: Featured = Most requested', () => {
    expect(searchesHere('SOLUTION_GROUP')).toBe(true);
    expect(searchesHere('SOLUTION')).toBe(false);
    expect(featuredLabel('SOLUTION_GROUP')).toBe('On the home page');
    expect(featuredLabel('SOLUTION')).toBe('Most requested');
    expect(featuredLabel('SERVICE')).toBe('Featured');
    expect(featuredLabel('INSIGHT')).toBe('Editor’s pick');
  });

  it('reads a solution by its name', () => {
    expect(optionLabel({ id: '1', name: 'E-commerce & Retail', slug: 'ecommerce-retail' })).toEqual({
      title: 'E-commerce & Retail',
      slug: 'ecommerce-retail',
    });
  });
});
