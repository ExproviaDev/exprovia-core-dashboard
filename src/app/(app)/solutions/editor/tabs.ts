import type { FieldDef } from '@/schemas/serviceFields';
import { type SolutionSectionKey } from '@/schemas/solution';
import type { SolutionEditor } from '../types';

/**
 * One tab of the solution editor, like the service editor's tabs. A tab saves, in this order:
 *   main    → PATCH /solutions/:id (columns of the solution itself)
 *   section → PUT /solutions/:id/sections/:key (eyebrow, heading, intro; empty = the website's default)
 *   lists   → PUT /solutions/:id/<path> { items } (each list whole, in order)
 * Tabs with `custom` draw their own panel (services, related, websites).
 */
export type ListDef = {
  name: string;
  path: string;
  title: string;
  field: FieldDef & { kind: 'list' };
  read: (s: SolutionEditor) => unknown;
};
export type SolutionTab = {
  key: string;
  label: string;
  group: 'Listing' | 'Page' | 'Links';
  text: string;
  main?: FieldDef[];
  section?: SolutionSectionKey;
  lists?: ListDef[];
  /** the Process tab: heading and steps only count when the default process is off */
  processSwitch?: boolean;
  /** a Google preview above the fields */
  seoPreview?: boolean;
  custom?: 'services' | 'related' | 'websites';
};

/** Section heading: all optional, the website has a default for each */
export const headFields: FieldDef[] = [
  { kind: 'text', name: 'eyebrow', label: 'Small label above the heading (optional)' },
  {
    kind: 'text',
    name: 'heading',
    label: 'Heading (optional)',
    hint: 'Empty: the website’s default heading.',
  },
  { kind: 'textarea', name: 'intro', label: 'Intro (optional)', wide: true, rows: 2 },
];

const stats = (max: number): ListDef['field'] => ({
  kind: 'list',
  name: 'items',
  label: 'Figures',
  item: 'figure',
  max,
  fields: [
    { kind: 'text', name: 'value', label: 'Big text', placeholder: '24/7' },
    { kind: 'text', name: 'label', label: 'What it means', placeholder: 'support coverage' },
  ],
});

const titleText = (item: string, max: number, label: string): ListDef['field'] => ({
  kind: 'list',
  name: 'items',
  label,
  item,
  max,
  fields: [
    { kind: 'text', name: 'title', label: 'Title', wide: true },
    { kind: 'textarea', name: 'description', label: 'Text', wide: true, rows: 2 },
  ],
});

export const TABS: SolutionTab[] = [
  {
    key: 'basic',
    label: 'Basic',
    group: 'Listing',
    text: 'The name, address and card text. “Most requested” is set per website under Mappings → Solutions.',
    main: [
      { kind: 'text', name: 'name', label: 'Name' },
      {
        kind: 'text',
        name: 'slug',
        label: 'Short name (slug)',
        mono: true,
        hint: 'The page address: /solutions/<slug>',
      },
      {
        kind: 'select',
        name: 'groupId',
        label: 'Category',
        options: [], // filled by the editor
        hint: 'A new category puts it at the end of that category.',
      },
      {
        kind: 'color',
        name: 'color',
        label: 'Color',
        hint: 'Pick one, or type a code. Empty: by its place in the category (purple, orange, green …).',
      },
      { kind: 'icon', name: 'icon', label: 'Icon (optional)', optional: true, wide: true },
      {
        kind: 'text',
        name: 'imageUrl',
        label: 'Picture link (optional)',
        mono: true,
        wide: true,
        placeholder: 'https://cdn.example.com/lead-generation.jpg',
        hint: 'For its card on the home page. A full https:// link. Empty: the website’s own picture.',
      },
      {
        kind: 'textarea',
        name: 'summary',
        label: 'Summary',
        wide: true,
        rows: 3,
        hint: 'One or two sentences for cards, menus and Google.',
      },
    ],
  },
  {
    key: 'websites',
    label: 'Websites',
    group: 'Listing',
    text: 'Which websites show this page.',
    custom: 'websites',
  },
  {
    key: 'seo',
    label: 'SEO',
    group: 'Listing',
    text: 'How the page shows in Google. Empty: the name and the summary.',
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
    ],
  },
  {
    key: 'hero',
    label: 'Hero',
    group: 'Page',
    text: 'The top of the page, with the figures in the snapshot on the right (the first 4 show).',
    main: [
      {
        kind: 'text',
        name: 'heroEyebrow',
        label: 'Small label above the heading (optional)',
        wide: true,
        hint: 'Empty: the category’s badge.',
      },
      { kind: 'text', name: 'heroHeading', label: 'Heading', wide: true },
      { kind: 'textarea', name: 'heroIntro', label: 'Intro', wide: true, rows: 3 },
      { kind: 'tags', name: 'heroHighlights', label: 'Highlights (✓ lines)', max: 6, wide: true },
    ],
    lists: [
      { name: 'stats', path: 'stats/hero', title: 'Figures', field: stats(4), read: (s) => s.heroStats },
    ],
  },
  {
    key: 'challenges',
    label: 'Challenges',
    group: 'Page',
    text: 'The problems this solution solves.',
    section: 'challenges',
    lists: [
      {
        name: 'challenges',
        path: 'challenges',
        title: 'Challenges',
        field: titleText('challenge', 9, 'Challenges'),
        read: (s) => s.challenges,
      },
    ],
  },
  {
    key: 'capabilities',
    label: 'What we build',
    group: 'Page',
    text: 'Cards with an icon, a title and a text.',
    section: 'capabilities',
    lists: [
      {
        name: 'capabilities',
        path: 'capabilities',
        title: 'Cards',
        read: (s) => s.capabilities,
        field: {
          kind: 'list',
          name: 'items',
          label: 'Cards',
          item: 'card',
          max: 12,
          fields: [
            { kind: 'icon', name: 'icon', label: 'Icon (optional)', optional: true, wide: true },
            // an old Cloudinary icon stays until an icon is picked (the website draws icon first)
            { kind: 'keep', name: 'iconUrl', label: 'Old icon link' },
            { kind: 'text', name: 'title', label: 'Title', wide: true },
            { kind: 'textarea', name: 'description', label: 'Text', wide: true, rows: 2 },
          ],
        },
      },
    ],
  },
  {
    key: 'process',
    label: 'Process',
    group: 'Page',
    text: 'How it is delivered. The default process is shared by every page that uses it.',
    processSwitch: true,
    main: [
      {
        kind: 'checkbox',
        name: 'useDefaultProcess',
        label: 'Use the default process',
        wide: true,
        hint: 'Off: this page shows its own heading and steps below.',
      },
    ],
    section: 'process',
    lists: [
      {
        name: 'steps',
        path: 'process-steps',
        title: 'Steps',
        read: (s) => s.processSteps,
        field: {
          kind: 'list',
          name: 'items',
          label: 'Steps',
          item: 'step',
          max: 8,
          fields: [
            { kind: 'text', name: 'title', label: 'Title' },
            { kind: 'text', name: 'duration', label: 'Timing (optional)', placeholder: 'Weeks 2–3' },
            { kind: 'textarea', name: 'description', label: 'Text', wide: true, rows: 2 },
          ],
        },
      },
    ],
  },
  {
    key: 'results',
    label: 'Results',
    group: 'Page',
    text: 'Outcomes as figures, with a note on where they come from.',
    section: 'results',
    main: [
      {
        kind: 'textarea',
        name: 'resultsNote',
        label: 'Note under the figures (optional)',
        wide: true,
        rows: 2,
      },
    ],
    lists: [
      { name: 'stats', path: 'stats/results', title: 'Figures', field: stats(6), read: (s) => s.resultStats },
    ],
  },
  {
    key: 'faqs',
    label: 'FAQ',
    group: 'Page',
    text: 'Questions and answers.',
    section: 'faqs',
    lists: [
      {
        name: 'faqs',
        path: 'faqs',
        title: 'Questions',
        read: (s) => s.faqs,
        field: {
          kind: 'list',
          name: 'items',
          label: 'Questions',
          item: 'question',
          max: 20,
          fields: [
            { kind: 'text', name: 'question', label: 'Question', wide: true },
            { kind: 'textarea', name: 'answer', label: 'Answer', wide: true, rows: 3 },
          ],
        },
      },
    ],
  },
  {
    key: 'cta',
    label: 'CTA',
    group: 'Page',
    text: 'The call-to-action box at the end of the page.',
    main: [
      { kind: 'text', name: 'ctaHeading', label: 'Heading', wide: true },
      { kind: 'textarea', name: 'ctaText', label: 'Text', wide: true, rows: 3 },
      {
        kind: 'text',
        name: 'ctaLabel',
        label: 'Button text (optional)',
        hint: 'Empty, with an empty link: the consultation button.',
      },
      {
        kind: 'text',
        name: 'ctaHref',
        label: 'Button link (optional)',
        mono: true,
        placeholder: '/#contact',
      },
      { kind: 'tags', name: 'ctaHighlights', label: 'Highlights (✓ lines)', max: 6, wide: true },
    ],
  },
  {
    key: 'services',
    label: 'Services',
    group: 'Links',
    text: '“Services involved”: service cards on the page, in this order. The snapshot shows the first 4.',
    custom: 'services',
  },
  {
    key: 'related',
    label: 'Related',
    group: 'Links',
    text: 'Up to 3 other solutions at the end of the page. Fewer: the website fills up from the same category.',
    custom: 'related',
  },
];

export const tabByKey = (key: string | null) => TABS.find((t) => t.key === key) ?? TABS[0]!;
