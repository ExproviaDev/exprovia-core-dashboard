import type { FieldDef } from '@/schemas/serviceFields';
import type { InsightEditor } from '../types';

/**
 * One tab of the article editor, like the solution editor's tabs. A tab saves, in this order:
 *   main  → PATCH /insights/:id (columns of the article itself)
 *   lists → PUT /insights/:id/<path> { items } (each list whole, in order)
 * Tabs with `custom` draw their own panel (body, related, websites).
 */
export type ListDef = {
  name: string;
  path: string;
  title: string;
  field: FieldDef & { kind: 'list' };
  read: (a: InsightEditor) => unknown;
};
export type InsightTab = {
  key: string;
  label: string;
  group: 'Article' | 'Page' | 'Listing';
  text: string;
  main?: FieldDef[];
  lists?: ListDef[];
  /** Basic: the worked-out read time and the "Content changed" button */
  basicExtras?: boolean;
  /** Cover: a big preview of the picture */
  coverPreview?: boolean;
  /** SEO: a Google preview above the fields */
  seoPreview?: boolean;
  custom?: 'body' | 'related' | 'websites';
};

export const TABS: InsightTab[] = [
  {
    key: 'basic',
    label: 'Basic',
    group: 'Article',
    text: 'Title, address, card text and category. The website that shows the article is its author.',
    basicExtras: true,
    main: [
      { kind: 'text', name: 'title', label: 'Title', wide: true },
      {
        kind: 'text',
        name: 'slug',
        label: 'Short name (slug)',
        mono: true,
        hint: 'The page address: /insights/<slug>',
      },
      { kind: 'select', name: 'categoryId', label: 'Category', options: [] /* filled by the editor */ },
      {
        kind: 'textarea',
        name: 'excerpt',
        label: 'Excerpt',
        wide: true,
        rows: 3,
        hint: 'One or two sentences under the title, on cards and on Google.',
      },
      {
        kind: 'color',
        name: 'color',
        label: 'Color',
        hint: 'Pick one, or type a code. Empty: its category’s colour.',
      },
      {
        kind: 'text',
        name: 'publishedAt',
        label: 'Publish date (optional)',
        mono: true,
        placeholder: '2026-12-08',
        hint: 'Newest first on the website. Empty: the day you put it live.',
      },
      {
        kind: 'number',
        name: 'readMinutes',
        label: 'Read time in minutes (optional)',
        placeholder: 'Auto',
        hint: 'Empty: worked out from the body (200 words a minute).',
      },
    ],
  },
  {
    key: 'cover',
    label: 'Cover',
    group: 'Article',
    text: 'The big picture at the top of the article and on its card. Needed before it can go live.',
    coverPreview: true,
    main: [
      {
        kind: 'text',
        name: 'coverUrl',
        label: 'Picture link',
        mono: true,
        wide: true,
        placeholder: 'https://res.cloudinary.com/…/cover.webp',
        hint: 'A Cloudinary picture: .webp, .png, .jpg or .svg.',
      },
      {
        kind: 'text',
        name: 'coverAlt',
        label: 'Alt text',
        wide: true,
        hint: 'What the picture shows, for screen readers and Google.',
      },
    ],
  },
  {
    key: 'takeaways',
    label: 'Key takeaways',
    group: 'Article',
    text: 'Short points in a box at the top of the article. Empty: no box.',
    main: [
      {
        kind: 'list',
        name: 'takeaways',
        label: 'Takeaways',
        item: 'takeaway',
        max: 8,
        strings: () => true,
        fields: [{ kind: 'textarea', name: 'text', label: 'Text', wide: true, rows: 2 }],
      },
    ],
  },
  {
    key: 'body',
    label: 'Body',
    group: 'Article',
    text: 'The article itself, block by block. Saved as a whole.',
    custom: 'body',
  },
  {
    key: 'faqs',
    label: 'FAQ',
    group: 'Page',
    text: 'Questions and answers at the end of the article. Empty: no FAQ.',
    lists: [
      {
        name: 'faqs',
        path: 'faqs',
        title: 'Questions',
        read: (a) => a.faqs,
        field: {
          kind: 'list',
          name: 'items',
          label: 'Questions',
          item: 'question',
          max: 15,
          fields: [
            { kind: 'text', name: 'question', label: 'Question', wide: true },
            { kind: 'inline', name: 'answer', label: 'Answer', wide: true, rows: 3 },
          ],
        },
      },
    ],
  },
  {
    key: 'cta',
    label: 'CTA',
    group: 'Page',
    text: 'The call-to-action box at the end. All empty: the website’s usual CTA shows.',
    main: [
      { kind: 'text', name: 'ctaHeading', label: 'Heading (optional)', wide: true },
      { kind: 'textarea', name: 'ctaText', label: 'Text (optional)', wide: true, rows: 3 },
      {
        kind: 'text',
        name: 'ctaLabel',
        label: 'Button text (optional)',
        hint: 'Fill both the text and the link, or neither.',
      },
      {
        kind: 'text',
        name: 'ctaHref',
        label: 'Button link (optional)',
        mono: true,
        placeholder: '/#contact',
        hint: '#anchor, /path or an https:// link.',
      },
    ],
  },
  {
    key: 'related',
    label: 'Related',
    group: 'Page',
    text: 'Up to 3 other articles at the end. A draft, or one a website does not show, is left out there.',
    custom: 'related',
  },
  {
    key: 'seo',
    label: 'SEO',
    group: 'Listing',
    text: 'How the article shows in Google. Empty: the title and the excerpt.',
    seoPreview: true,
    main: [
      {
        kind: 'text',
        name: 'seoTitle',
        label: 'Title on Google (optional)',
        wide: true,
        hint: 'Best under 60 characters.',
      },
      {
        kind: 'textarea',
        name: 'seoDescription',
        label: 'Description on Google (optional)',
        wide: true,
        rows: 3,
        hint: 'Best around 150 characters. At most 320.',
      },
      { kind: 'text', name: 'focusKeyword', label: 'Focus keyword (optional)', wide: true },
      { kind: 'tags', name: 'keywords', label: 'Keywords (optional)', max: 30, wide: true },
    ],
  },
  {
    key: 'websites',
    label: 'Websites',
    group: 'Listing',
    text: 'Which websites show this article.',
    custom: 'websites',
  },
];

export const tabByKey = (key: string | null) => TABS.find((t) => t.key === key) ?? TABS[0]!;
