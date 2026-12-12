import { describe, expect, it } from 'vitest';
import { caseStudyPanel, categoryForm, friendlyMessage, hrefField, newServiceForm } from './service';
import { emptyItem, fromApi, toApi, type FieldDef } from './serviceFields';

const paths = (r: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  r.success ? [] : r.error!.issues.map((i) => i.path.join('.'));

describe('new service form', () => {
  const ok = {
    title: 'AI Chatbots',
    slug: 'ai-chatbots',
    categoryId: '6f1c9a4e-2b7d-4c1a-9e3f-1a2b3c4d5e6f',
    shortDescription: 'Chatbots that answer from your own content.',
  };
  it('accepts the card', () => expect(paths(newServiceForm.safeParse(ok))).toEqual([]));
  it('needs a main service, a clean slug and 10+ characters', () => {
    expect(
      paths(newServiceForm.safeParse({ ...ok, categoryId: '', slug: 'AI Bots', shortDescription: 'short' })),
    ).toEqual(['slug', 'categoryId', 'shortDescription']);
  });
});

describe('category form', () => {
  const ok = {
    name: 'AI Agents',
    slug: 'ai-agents',
    tagline: 't',
    description: 'd',
    cardDescription: 'c',
    tags: [],
    icon: 'LuMessageCircle',
    color: '#5b3df5',
    imageUrl: 'https://cdn.example.com/agents.png',
    status: 'draft',
    allSites: true,
    siteIds: [],
  };
  it('accepts a full category', () => expect(paths(categoryForm.safeParse(ok))).toEqual([]));
  it('a Lucide icon name, a #rrggbb color and an https picture link', () => {
    expect(paths(categoryForm.safeParse({ ...ok, icon: 'chat', color: 'violet', imageUrl: '' }))).toEqual([
      'icon',
      'color',
      'imageUrl',
    ]);
    for (const color of ['#5b3df', '#5b3df5f', '5b3df5', 'rgb(1,2,3)'])
      expect(paths(categoryForm.safeParse({ ...ok, color }))).toEqual(['color']);
    for (const imageUrl of ['http://cdn.example.com/a.png', 'cdn.example.com/a.png', 'https://a b.png'])
      expect(paths(categoryForm.safeParse({ ...ok, imageUrl }))).toEqual(['imageUrl']);
  });
  it('only some websites: at least one ticked', () => {
    expect(paths(categoryForm.safeParse({ ...ok, allSites: false }))).toEqual(['siteIds']);
    expect(paths(categoryForm.safeParse({ ...ok, allSites: false, siteIds: ['s2'] }))).toEqual([]);
  });
});

describe('links', () => {
  it('only #anchor, /path or https://', () => {
    for (const ok of ['#contact', '/#contact', '/case-studies/velora', 'https://exprovia.com'])
      expect(hrefField.safeParse(ok).success).toBe(true);
    for (const bad of ['javascript:alert(1)', '//evil.com', 'http://x.com', 'contact', '#1x'])
      expect(hrefField.safeParse(bad).success).toBe(false);
  });
});

describe('form ↔ API', () => {
  const fields: FieldDef[] = [
    { kind: 'text', name: 'title', label: 'Title' },
    { kind: 'icon', name: 'icon', label: 'Icon', optional: true },
    { kind: 'tags', name: 'chips', label: 'Chips', max: 3 },
    { kind: 'link', name: 'cta', label: 'Button' },
    { kind: 'weeks', name: 'weeks', label: 'Weeks' },
    { kind: 'checkbox', name: 'featured', label: 'Featured' },
    {
      kind: 'group',
      name: 'card',
      label: 'Card',
      fields: [
        { kind: 'text', name: 'label', label: 'Label' },
        { kind: 'text', name: 'title', label: 'Title' },
      ],
    },
  ];

  it('null from the API becomes empty boxes, and empty boxes go back as null', () => {
    const form = fromApi(fields, {
      title: 'x',
      icon: null,
      chips: null,
      cta: null,
      weeks: null,
      featured: false,
      card: null,
    });
    expect(form).toEqual({
      title: 'x',
      icon: '',
      chips: [],
      cta: { label: '', href: '' },
      weeks: { start: '', end: '' },
      featured: false,
      card: { label: '', title: '' },
    });
    expect(toApi(fields, form)).toEqual({
      title: 'x',
      icon: '',
      chips: [],
      cta: null,
      weeks: null,
      featured: false,
      card: null,
    });
  });

  it('filled values make the API shape', () => {
    const form = fromApi(fields, {
      title: 'x',
      icon: 'LuMessageCircle',
      chips: ['a'],
      cta: { label: 'Go', href: '#contact' },
      weeks: [1, 2],
      featured: true,
      card: { label: 'L', title: 'T' },
    });
    expect(form.weeks).toEqual({ start: '1', end: '2' });
    expect(toApi(fields, form)).toEqual({
      title: 'x',
      icon: 'LuMessageCircle',
      chips: ['a'],
      cta: { label: 'Go', href: '#contact' },
      weeks: [1, 2],
      featured: true,
      card: { label: 'L', title: 'T' },
    });
  });

  it('a half-filled week pair still goes to the server, which says what is missing', () => {
    const body = toApi(fields, { ...emptyItem(fields), weeks: { start: '3', end: '' } });
    expect(body.weeks).toEqual([3, NaN]); // JSON sends NaN as null → "Enter a number"
  });

  it('hidden fields are left out, and string lists go back as strings', () => {
    const extra: FieldDef[] = [
      { kind: 'select', name: 'type', label: 'Type', options: [] },
      { kind: 'link', name: 'link', label: 'Button', showIf: (v) => v.type === 'cta' },
      {
        kind: 'list',
        name: 'items',
        label: 'Items',
        item: 'item',
        max: 5,
        strings: (p) => p.type !== 'stats',
        fields: [
          { kind: 'text', name: 'value', label: 'Number', showIf: (_i, p) => p?.type === 'stats' },
          { kind: 'text', name: 'text', label: 'Text', showIf: (_i, p) => p?.type !== 'stats' },
        ],
      },
    ];
    const checklist = fromApi(extra, { type: 'checklist', items: ['a', 'b'] });
    expect(checklist.items).toEqual([
      { value: '', text: 'a' },
      { value: '', text: 'b' },
    ]);
    expect(toApi(extra, checklist)).toEqual({ type: 'checklist', items: ['a', 'b'] });
    const stats = fromApi(extra, { type: 'stats', items: [{ value: '24/7' }] });
    expect(toApi(extra, stats)).toEqual({ type: 'stats', items: [{ value: '24/7' }] });
  });
});

describe('server messages', () => {
  it('zod words become plain words', () => {
    expect(friendlyMessage('Too small: expected string to have >=1 characters')).toBe('Fill this in');
    expect(friendlyMessage('Too big: expected string to have <=255 characters')).toBe(
      'At most 255 characters',
    );
    expect(friendlyMessage('Invalid option: expected one of "chat"|"target"')).toBe('Pick one from the list');
    expect(friendlyMessage('Use #anchor, /path or an https:// link')).toBe(
      'Use #anchor, /path or an https:// link',
    );
  });
});

describe('a keep field', () => {
  it('is not edited but goes back to the API as it came', () => {
    const fields: FieldDef[] = [
      { kind: 'icon', name: 'icon', label: 'Icon', optional: true },
      { kind: 'keep', name: 'iconUrl', label: 'Old icon link' },
    ];
    const url = 'https://res.cloudinary.com/demo/icons/chat.svg';
    expect(toApi(fields, fromApi(fields, { icon: null, iconUrl: url }))).toEqual({ icon: '', iconUrl: url });
    expect(toApi(fields, fromApi(fields, { icon: 'LuStore', iconUrl: null }))).toEqual({
      icon: 'LuStore',
      iconUrl: '',
    });
  });
});

describe('case study panel', () => {
  it('fills the panel from a case study: first 3 results, its page, panel on', () => {
    const metrics = ['30%|AI resolution rate', '84 hrs|time avoided', '95%|QA pass rate', '25 sec|reply'].map(
      (m) => ({ value: m.split('|')[0]!, label: m.split('|')[1]! }),
    );
    expect(caseStudyPanel({ slug: 'velora', headline: 'H', summary: 'S', metrics })).toEqual({
      proofEnabled: true,
      proofEyebrow: 'Case study',
      proofHeading: 'H',
      proofDescription: 'S',
      proofPoints: ['30% AI resolution rate', '84 hrs time avoided', '95% QA pass rate'],
      proofLinkLabel: 'Read the case study',
      proofLinkHref: '/case-studies/velora',
    });
  });
});
