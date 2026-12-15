import type { FieldDef } from '@/schemas/serviceFields';
import {
  EXTRA_AFTER,
  EXTRA_SECTION_TYPES,
  EXTRA_TYPE_LABEL,
  MEDIA_TYPES,
  SECTION_BACKGROUNDS,
  type ExtraSectionType,
} from '@/schemas/service';
import type { SectionKey, ServiceEditor } from '../types';

/**
 * One tab of the service editor. A tab saves up to three things, in this order:
 *   main    → PATCH /services/:id (columns of the service itself)
 *   section → PUT /services/:id/sections/:key (heading, intro, on/off)
 *   list    → PUT /services/:id/<path> { items } (the whole list, in order)
 */
export type EditorTab = {
  key: string;
  label: string;
  group: 'Listing' | 'Page top' | 'Page sections' | 'Page extras';
  text: string;
  main?: FieldDef[];
  section?: { key: SectionKey; extra?: FieldDef[]; headingOptional?: boolean };
  list?: { path: string; field: FieldDef & { kind: 'list' }; read: (s: ServiceEditor) => unknown };
};

const opts = (values: readonly string[], label: (v: string) => string = (v) => v) =>
  values.map((value) => ({ value, label: label(value) }));

// ───────── Reused pieces ─────────

const iconCard = (withExamples: boolean): FieldDef[] => [
  { kind: 'icon', name: 'icon', label: 'Icon' },
  { kind: 'text', name: 'title', label: 'Title' },
  { kind: 'textarea', name: 'description', label: 'Text', wide: true, rows: 3 },
  ...(withExamples
    ? [{ kind: 'tags', name: 'examples', label: 'Examples (chips)', max: 12, wide: true } as FieldDef]
    : []),
];

const sectionHead = (extra: FieldDef[] = []): FieldDef[] => [
  {
    kind: 'checkbox',
    name: 'enabled',
    label: 'Show this section on the page',
    wide: true,
    hint: 'Off hides it without losing what is written here.',
  },
  { kind: 'text', name: 'eyebrow', label: 'Small label above the heading (optional)' },
  { kind: 'text', name: 'navLabel', label: 'Name in the page menu (optional)' },
  { kind: 'text', name: 'heading', label: 'Heading', wide: true },
  { kind: 'textarea', name: 'intro', label: 'Intro (optional)', wide: true, rows: 3 },
  ...extra,
];
export const headFields = (tab: EditorTab) => sectionHead(tab.section?.extra);

const note: FieldDef = {
  kind: 'textarea',
  name: 'note',
  label: 'Note under the section (optional)',
  wide: true,
  rows: 2,
};

// ───────── Extra sections: the item fields depend on the block type ─────────

const typeOf = (v?: Record<string, unknown>) => (v?.type ?? '') as ExtraSectionType;
const only =
  (...types: ExtraSectionType[]) =>
  (_item: Record<string, unknown>, parent?: Record<string, unknown>) =>
    types.includes(typeOf(parent));
const onlySelf =
  (...types: ExtraSectionType[]) =>
  (item: Record<string, unknown>) =>
    types.includes(typeOf(item));

const extraItemFields: FieldDef[] = [
  { kind: 'icon', name: 'icon', label: 'Icon (optional)', optional: true, showIf: only('cards') },
  { kind: 'text', name: 'title', label: 'Title', showIf: only('cards') },
  { kind: 'textarea', name: 'description', label: 'Text', wide: true, rows: 2, showIf: only('cards') },
  { kind: 'tags', name: 'tags', label: 'Chips (optional)', max: 8, wide: true, showIf: only('cards') },
  { kind: 'text', name: 'value', label: 'Number', placeholder: '24/7', showIf: only('stats') },
  { kind: 'text', name: 'label', label: 'What it means', showIf: only('stats') },
  { kind: 'textarea', name: 'before', label: 'Before', rows: 2, showIf: only('comparison') },
  { kind: 'textarea', name: 'after', label: 'After', rows: 2, showIf: only('comparison') },
  {
    kind: 'textarea',
    name: 'text',
    label: 'Text',
    wide: true,
    rows: 2,
    showIf: only('checklist', 'text', 'cta'),
  },
];

// ───────── The tabs ─────────

export const TABS: EditorTab[] = [
  {
    key: 'card',
    label: 'Listing card',
    group: 'Listing',
    text: 'The card in its service category block on the home page and /services, and in the menu.',
    main: [
      { kind: 'text', name: 'title', label: 'Name' },
      {
        kind: 'text',
        name: 'slug',
        label: 'Short name (slug)',
        mono: true,
        hint: 'The page address: /services/<slug>',
      },
      { kind: 'select', name: 'categoryId', label: 'Category', options: [] }, // options filled by the editor
      { kind: 'icon', name: 'iconName', label: 'Icon (optional)', optional: true },
      {
        kind: 'textarea',
        name: 'shortDescription',
        label: 'Card text',
        wide: true,
        rows: 3,
        hint: '10 to 500 characters.',
      },
      { kind: 'tags', name: 'cardPoints', label: 'Points on the card (✓ chips)', max: 6, wide: true },
    ],
  },
  {
    // no fields: the editor shows WebsitesPanel for this tab
    key: 'websites',
    label: 'Websites',
    group: 'Listing',
    text: 'Which websites show this service.',
  },
  {
    key: 'seo',
    label: 'Google & button',
    group: 'Listing',
    text: 'How the page shows in Google and when shared, and the main “book a call” button.',
    main: [
      { kind: 'text', name: 'metaTitle', label: 'Title in Google', wide: true },
      {
        kind: 'textarea',
        name: 'metaDescription',
        label: 'Description in Google',
        wide: true,
        rows: 3,
        hint: '120–160 characters reads best.',
      },
      {
        kind: 'text',
        name: 'ogImage',
        label: 'Share image (optional)',
        placeholder: 'https://…',
        mono: true,
        wide: true,
      },
      { kind: 'tags', name: 'keywords', label: 'Keywords (optional)', max: 30, wide: true },
      { kind: 'text', name: 'ctaLabel', label: 'Main button text', placeholder: 'Book a free consultation' },
      { kind: 'text', name: 'ctaHref', label: 'Main button link', placeholder: '/#contact', mono: true },
    ],
  },
  {
    key: 'hero',
    label: 'Hero',
    group: 'Page top',
    text: 'The top of the page.',
    main: [
      { kind: 'text', name: 'heroEyebrow', label: 'Small label above the heading (optional)', wide: true },
      { kind: 'text', name: 'heroHeading', label: 'Heading', wide: true },
      { kind: 'textarea', name: 'heroIntro', label: 'Intro', wide: true, rows: 4 },
      {
        kind: 'text',
        name: 'heroPrimaryLabel',
        label: 'First button text (optional)',
        hint: 'Empty: the main button is used.',
      },
      { kind: 'text', name: 'heroPrimaryHref', label: 'First button link', mono: true },
      { kind: 'text', name: 'heroSecondaryLabel', label: 'Second button text (optional)' },
      { kind: 'text', name: 'heroSecondaryHref', label: 'Second button link', mono: true },
      { kind: 'tags', name: 'heroHighlights', label: 'Highlights (✓ lines)', max: 10, wide: true },
      {
        kind: 'select',
        name: 'heroMediaType',
        label: 'Picture or video (optional)',
        optional: true,
        options: opts(MEDIA_TYPES, (v) => (v === 'image' ? 'Picture' : 'Video')),
        hint: 'Picture: shown beside the hero. Video: the website shows it once it can play videos.',
      },
      {
        kind: 'text',
        name: 'heroMediaUrl',
        label: 'Picture or video link',
        mono: true,
        placeholder: 'https://…',
      },
      {
        kind: 'text',
        name: 'heroMediaAlt',
        label: 'What the picture or video shows (optional)',
        placeholder: 'e.g. A chatbot answering a customer on WhatsApp',
        hint: 'Read out to blind visitors and used by Google. Empty: the hero heading is used.',
      },
      {
        kind: 'text',
        name: 'heroMediaPoster',
        label: 'Video cover picture (optional)',
        mono: true,
        placeholder: 'https://…',
      },
    ],
  },
  {
    key: 'facts',
    label: 'Facts bar',
    group: 'Page top',
    text: 'Short facts under the hero, e.g. “24/7 — Answers outside business hours”.',
    list: {
      path: 'facts',
      read: (s) => s.facts,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Facts',
        item: 'fact',
        max: 8,
        fields: [
          { kind: 'text', name: 'value', label: 'Big text', placeholder: '24/7' },
          { kind: 'text', name: 'label', label: 'What it means' },
        ],
      },
    },
  },
  {
    key: 'chat',
    label: 'Chat demo',
    group: 'Page top',
    text: 'The chat example beside the hero. Only for chatbot-style services; leave empty otherwise.',
    list: {
      path: 'chat-scenarios',
      read: (s) => s.chatScenarios,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Conversations',
        item: 'conversation',
        max: 8,
        fields: [
          { kind: 'text', name: 'label', label: 'Tab name', placeholder: 'Customer support' },
          {
            kind: 'text',
            name: 'id',
            label: 'Id',
            mono: true,
            placeholder: 'support',
            hint: 'Lowercase letters and hyphens.',
          },
          { kind: 'text', name: 'outcome', label: 'Result line under the chat', wide: true },
          {
            kind: 'list',
            name: 'messages',
            label: 'Messages',
            item: 'message',
            max: 30,
            wide: true,
            fields: [
              {
                kind: 'select',
                name: 'from',
                label: 'Who says it',
                options: [
                  { value: 'user', label: 'Customer' },
                  { value: 'bot', label: 'Chatbot' },
                ],
              },
              { kind: 'tags', name: 'chips', label: 'Reply buttons (optional)', max: 8 },
              { kind: 'textarea', name: 'text', label: 'Message', wide: true, rows: 2 },
              {
                kind: 'group',
                name: 'card',
                label: 'Small card in the message (optional)',
                wide: true,
                hint: 'Fill all three, or none.',
                fields: [
                  { kind: 'text', name: 'label', label: 'Label', placeholder: 'Order #48213' },
                  { kind: 'text', name: 'title', label: 'Title', placeholder: 'Processing' },
                  { kind: 'text', name: 'meta', label: 'Last line', placeholder: 'Not shipped', wide: true },
                ],
              },
            ],
          },
        ],
      },
    },
  },
  {
    key: 'problems',
    label: 'Problems',
    group: 'Page sections',
    text: 'Before → after rows: what changes for the customer.',
    section: {
      key: 'problems',
      extra: [
        {
          kind: 'group',
          name: 'labels',
          label: 'Column titles (optional)',
          wide: true,
          hint: 'Empty: “Today” and “With Exprovia”.',
          fields: [
            { kind: 'text', name: 'before', label: 'Left', placeholder: 'Today' },
            { kind: 'text', name: 'after', label: 'Right', placeholder: 'With Exprovia' },
          ],
        },
      ],
    },
    list: {
      path: 'problems',
      read: (s) => s.problems,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Rows',
        item: 'row',
        max: 20,
        fields: [
          { kind: 'textarea', name: 'before', label: 'Before', rows: 2 },
          { kind: 'textarea', name: 'after', label: 'After', rows: 2 },
        ],
      },
    },
  },
  {
    key: 'use_cases',
    label: 'Use cases',
    group: 'Page sections',
    text: 'Cards with an icon, a text and example chips.',
    section: { key: 'use_cases' },
    list: {
      path: 'cards/use_cases',
      read: (s) => s.cards.use_cases,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Use cases',
        item: 'use case',
        max: 24,
        fields: iconCard(true),
      },
    },
  },
  {
    key: 'features',
    label: 'What’s included',
    group: 'Page sections',
    text: 'Cards with an icon and a text.',
    section: { key: 'features' },
    list: {
      path: 'cards/features',
      read: (s) => s.cards.features,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Features',
        item: 'feature',
        max: 24,
        fields: iconCard(false),
      },
    },
  },
  {
    key: 'architecture',
    label: 'How it works',
    group: 'Page sections',
    text: 'Steps side by side, each with a few lines.',
    section: { key: 'architecture', extra: [note] },
    list: {
      path: 'stages',
      read: (s) => s.stages,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Steps',
        item: 'step',
        max: 12,
        fields: [
          { kind: 'text', name: 'label', label: 'Small label', placeholder: '01 / Channel' },
          { kind: 'text', name: 'title', label: 'Title' },
          { kind: 'tags', name: 'items', label: 'Lines', max: 12, wide: true },
        ],
      },
    },
  },
  {
    key: 'integrations',
    label: 'Integrations',
    group: 'Page sections',
    text: 'Groups of tools, with a logo or an icon each.',
    section: {
      key: 'integrations',
      extra: [
        note,
        {
          kind: 'group',
          name: 'custom',
          label: '“Don’t see your tool?” box (optional)',
          wide: true,
          fields: [
            { kind: 'text', name: 'heading', label: 'Heading', wide: true },
            { kind: 'textarea', name: 'description', label: 'Text (optional)', wide: true, rows: 2 },
            { kind: 'link', name: 'link', label: 'Button', wide: true },
          ],
        },
      ],
    },
    list: {
      path: 'integrations',
      read: (s) => s.integrations,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Groups',
        item: 'group',
        max: 12,
        fields: [
          { kind: 'text', name: 'title', label: 'Group name' },
          { kind: 'icon', name: 'icon', label: 'Icon' },
          { kind: 'textarea', name: 'description', label: 'Text (optional)', wide: true, rows: 2 },
          {
            kind: 'list',
            name: 'items',
            label: 'Tools',
            item: 'tool',
            max: 40,
            wide: true,
            fields: [
              { kind: 'text', name: 'name', label: 'Name' },
              {
                kind: 'text',
                name: 'logo',
                label: 'Logo file (optional)',
                mono: true,
                placeholder: 'hubspot',
              },
              { kind: 'icon', name: 'icon', label: 'Or an icon (optional)', optional: true },
            ],
          },
        ],
      },
    },
  },
  {
    key: 'process',
    label: 'Process',
    group: 'Page sections',
    text: 'The delivery steps with their timing.',
    section: { key: 'process' },
    list: {
      path: 'process-steps',
      read: (s) => s.processSteps,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Steps',
        item: 'step',
        max: 12,
        fields: [
          { kind: 'text', name: 'title', label: 'Title' },
          { kind: 'icon', name: 'icon', label: 'Icon' },
          { kind: 'text', name: 'timing', label: 'Timing text', placeholder: 'Week 1–2' },
          { kind: 'weeks', name: 'weeks', label: 'Weeks (optional)', hint: 'Empty for ongoing work.' },
          { kind: 'textarea', name: 'description', label: 'Text', wide: true, rows: 2 },
          { kind: 'tags', name: 'deliverables', label: 'Deliverables', max: 12, wide: true },
        ],
      },
    },
  },
  {
    key: 'engagements',
    label: 'Pricing',
    group: 'Page sections',
    text: 'Ways to work with us. One plan at most can be highlighted.',
    section: { key: 'engagements', extra: [note] },
    list: {
      path: 'plans',
      read: (s) => s.plans,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Plans',
        item: 'plan',
        max: 6,
        fields: [
          { kind: 'text', name: 'name', label: 'Name' },
          { kind: 'text', name: 'price', label: 'Price', placeholder: 'From $1,500' },
          { kind: 'text', name: 'badge', label: 'Badge (optional)', placeholder: 'Most popular' },
          { kind: 'text', name: 'timing', label: 'Timing (optional)', placeholder: '4–6 weeks' },
          { kind: 'textarea', name: 'description', label: 'Text (optional)', wide: true, rows: 2 },
          { kind: 'tags', name: 'includes', label: 'What it includes', max: 15, wide: true },
          { kind: 'link', name: 'cta', label: 'Button (optional, else the main button)', wide: true },
          { kind: 'checkbox', name: 'featured', label: 'Highlight this plan', wide: true },
        ],
      },
    },
  },
  {
    key: 'trust',
    label: 'Security',
    group: 'Page sections',
    text: 'Cards about security and trust.',
    section: { key: 'trust' },
    list: {
      path: 'cards/trust',
      read: (s) => s.cards.trust,
      field: { kind: 'list', name: 'items', label: 'Cards', item: 'card', max: 24, fields: iconCard(false) },
    },
  },
  {
    key: 'proof',
    label: 'Case study panel',
    group: 'Page sections',
    text: 'A panel that shows one case study. Pick it: the boxes below fill from it, then change any words you like before saving.',
    main: [
      { kind: 'checkbox', name: 'proofEnabled', label: 'Show the panel', wide: true },
      {
        kind: 'select',
        name: 'proofCaseStudyId',
        label: 'Case study',
        options: [], // filled by the editor
        optional: true,
        wide: true,
        hint: 'Picking one fills the boxes below (headline, summary, first 3 results, link). The panel shows only on websites where this case study is live.',
      },
      { kind: 'text', name: 'proofEyebrow', label: 'Small label (optional)', placeholder: 'Case study' },
      {
        kind: 'text',
        name: 'proofHeading',
        label: 'Heading (optional)',
        hint: 'Empty: the case study’s headline.',
      },
      {
        kind: 'textarea',
        name: 'proofDescription',
        label: 'Text (optional)',
        wide: true,
        rows: 3,
        hint: 'Empty: the case study’s summary.',
      },
      {
        kind: 'tags',
        name: 'proofPoints',
        label: 'Points (optional)',
        max: 10,
        wide: true,
        hint: 'Empty: its first 3 results, like “30% AI resolution rate”.',
      },
      {
        kind: 'text',
        name: 'proofLinkLabel',
        label: 'Button text (optional)',
        placeholder: 'Read the case study',
      },
      {
        kind: 'text',
        name: 'proofLinkHref',
        label: 'Button link (optional)',
        mono: true,
        placeholder: '/case-studies/…',
        hint: 'Empty: the case study’s page. Fill both button boxes, or neither.',
      },
    ],
  },
  {
    key: 'faq',
    label: 'FAQ',
    group: 'Page sections',
    text: 'Questions and answers. The heading may stay empty (“Questions about <name>”).',
    section: { key: 'faq', headingOptional: true },
    list: {
      path: 'faqs',
      read: (s) => s.faqs,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Questions',
        item: 'question',
        max: 40,
        fields: [
          { kind: 'text', name: 'question', label: 'Question', wide: true },
          { kind: 'textarea', name: 'answer', label: 'Answer', wide: true, rows: 3 },
        ],
      },
    },
  },
  {
    key: 'extra',
    label: 'Extra sections',
    group: 'Page extras',
    text: 'Blocks only this page needs, built from fixed types so every page keeps the same look.',
    list: {
      path: 'extra-sections',
      read: (s) => s.extraSections,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Extra sections',
        item: 'extra section',
        max: 12,
        fields: [
          {
            kind: 'select',
            name: 'type',
            label: 'Type',
            options: opts(EXTRA_SECTION_TYPES, (v) => EXTRA_TYPE_LABEL[v as ExtraSectionType]),
          },
          { kind: 'text', name: 'id', label: 'Id (page anchor)', mono: true, placeholder: 'compliance' },
          { kind: 'select', name: 'after', label: 'Place it after', options: opts(EXTRA_AFTER) },
          { kind: 'select', name: 'background', label: 'Background', options: opts(SECTION_BACKGROUNDS) },
          { kind: 'text', name: 'eyebrow', label: 'Small label (optional)' },
          { kind: 'text', name: 'navLabel', label: 'Name in the page menu (optional)' },
          { kind: 'text', name: 'heading', label: 'Heading', wide: true },
          { kind: 'textarea', name: 'intro', label: 'Intro (optional)', wide: true, rows: 2 },
          {
            kind: 'group',
            name: 'labels',
            label: 'Column titles (optional)',
            wide: true,
            showIf: onlySelf('comparison'),
            fields: [
              { kind: 'text', name: 'before', label: 'Left' },
              { kind: 'text', name: 'after', label: 'Right' },
            ],
          },
          { kind: 'link', name: 'link', label: 'Button', wide: true, showIf: onlySelf('cta') },
          {
            kind: 'list',
            name: 'items',
            label: 'Items',
            item: 'item',
            max: 30,
            wide: true,
            fields: extraItemFields,
            strings: (parent) => ['checklist', 'text', 'cta'].includes(typeOf(parent)),
          },
        ],
      },
    },
  },
];

export const tabByKey = (key: string | null) => TABS.find((t) => t.key === key) ?? TABS[0]!;
