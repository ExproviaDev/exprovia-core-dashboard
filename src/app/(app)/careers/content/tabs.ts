import type { FieldDef } from '@/schemas/serviceFields';
import type { EditorTab } from '../TabFormPanel';
import { TONES } from '../types';

/** GET /careers/page/:siteId: the page's own fields, flat, and its lists */
export type CareerPageData = Record<string, unknown> & {
  saved: boolean;
  updatedAt: string | null;
  lists: Record<string, unknown[]>;
};

export const PAGE_GROUPS = ['Top of the page', 'Sections', 'Job pages', 'Settings'] as const;
type PageTab = EditorTab<CareerPageData> & { group: (typeof PAGE_GROUPS)[number] };

const EMPTY_LINE = 'Empty: the website leaves this line out.';
/** kick, title and text: the three lines above every section */
const heading = (prefix: string): FieldDef[] => [
  { kind: 'text', name: `${prefix}Kick`, label: 'Small line above', placeholder: 'Benefits' },
  { kind: 'text', name: `${prefix}Title`, label: 'Title' },
  { kind: 'textarea', name: `${prefix}Text`, label: 'Text', wide: true, rows: 2, hint: EMPTY_LINE },
];

const cardFields = (extra: FieldDef[] = []): FieldDef[] => [
  { kind: 'text', name: 'title', label: 'Title' },
  { kind: 'icon', name: 'icon', label: 'Icon' },
  { kind: 'textarea', name: 'text', label: 'Text', wide: true, rows: 2 },
  ...extra,
  { kind: 'select', name: 'tone', label: 'Colour', options: TONES },
];

const list = (path: string, field: Omit<Extract<FieldDef, { kind: 'list' }>, 'kind' | 'name'>) => ({
  path: `lists/${path}`,
  read: (d: CareerPageData) => d.lists[path],
  field: { kind: 'list', name: 'items', ...field } as FieldDef,
});

export const PAGE_TABS: PageTab[] = [
  {
    key: 'seo',
    label: 'Search & sharing',
    group: 'Top of the page',
    text: 'What search engines show for /careers.',
    main: [
      { kind: 'text', name: 'seoTitle', label: 'Page title', wide: true },
      { kind: 'textarea', name: 'seoDescription', label: 'Description', wide: true, rows: 3 },
      {
        kind: 'checkbox',
        name: 'indexable',
        label: 'Let search engines list /careers',
        hint: 'Leave it off until the jobs are real.',
      },
    ],
  },
  {
    key: 'hero',
    label: 'Hero',
    group: 'Top of the page',
    text: 'The top of /careers: the lines, the 3 pictures and the stats link.',
    main: [
      {
        kind: 'text',
        name: 'heroKickHiring',
        label: 'Small line (hiring)',
        placeholder: "We're hiring: {count} open roles",
        hint: '{count} becomes the number of open jobs.',
      },
      {
        kind: 'text',
        name: 'heroKickNone',
        label: 'Small line (no open jobs)',
        placeholder: 'No open roles right now',
      },
      { kind: 'text', name: 'heroTitle', label: 'Title', placeholder: 'Build what comes next,' },
      {
        kind: 'text',
        name: 'heroTitleHighlight',
        label: 'Highlighted end of the title',
        placeholder: 'with us',
      },
      { kind: 'textarea', name: 'heroText', label: 'Text', wide: true, rows: 3 },
      {
        kind: 'text',
        name: 'statsLinkSmall',
        label: 'Stats link: small line',
        placeholder: 'Rated by our clients',
      },
      { kind: 'text', name: 'statsLinkLabel', label: 'Stats link: label', placeholder: 'Read the reviews' },
    ],
    list: list('gallery', {
      label: 'Pictures (exactly 3)',
      item: 'picture',
      max: 3,
      emptyText: 'No pictures: add all 3.',
      fields: [
        {
          kind: 'text',
          name: 'imageUrl',
          label: 'Picture link',
          wide: true,
          mono: true,
          placeholder: 'https://res.cloudinary.com/… or /images/careers/team.webp',
          hint: '3:2, at least 1600×1067.',
        },
        { kind: 'text', name: 'imageAlt', label: 'What the picture shows', wide: true },
        { kind: 'number', name: 'imageWidth', label: 'Width (px)', placeholder: '1600' },
        { kind: 'number', name: 'imageHeight', label: 'Height (px)', placeholder: '1067' },
        { kind: 'icon', name: 'chipIcon', label: 'Chip icon', optional: true },
        { kind: 'text', name: 'chipText', label: 'Chip text', hint: 'Icon and text together, or neither.' },
      ],
    }),
  },
  {
    key: 'openings',
    label: 'Open roles',
    group: 'Top of the page',
    text: 'The lines above the job board.',
    main: heading('openings'),
  },
  {
    key: 'open-application',
    label: 'Open application',
    group: 'Top of the page',
    text: 'The card for people who do not see their role.',
    main: [
      { kind: 'checkbox', name: 'openAppEnabled', label: 'Show the open application card' },
      { kind: 'text', name: 'openAppTitle', label: 'Title', placeholder: "Don't see your role?" },
      { kind: 'textarea', name: 'openAppText', label: 'Text', wide: true, rows: 2 },
      { kind: 'text', name: 'openAppButtonLabel', label: 'Button', placeholder: 'Apply anyway' },
      { kind: 'text', name: 'openAppEmail', label: 'Email (optional)', placeholder: 'jobs@example.com' },
    ],
  },
  {
    key: 'benefits',
    label: 'Benefits',
    group: 'Sections',
    text: 'The benefit cards. Every job page shows them too, under "What we offer".',
    main: heading('benefits'),
    list: list('benefits', { label: 'Benefits', item: 'benefit', max: 12, fields: cardFields() }),
  },
  {
    key: 'why',
    label: 'Why us',
    group: 'Sections',
    text: 'The picture with its caption, and up to 6 reasons.',
    main: [
      ...heading('why'),
      {
        kind: 'text',
        name: 'whyImageUrl',
        label: 'Picture link',
        wide: true,
        mono: true,
        hint: '4:5, at least 1200×1500. Empty: no picture.',
      },
      { kind: 'text', name: 'whyImageAlt', label: 'What the picture shows', wide: true },
      { kind: 'number', name: 'whyImageWidth', label: 'Width (px)', placeholder: '1200' },
      { kind: 'number', name: 'whyImageHeight', label: 'Height (px)', placeholder: '1500' },
      { kind: 'text', name: 'whyCaptionTitle', label: 'Caption title' },
      { kind: 'text', name: 'whyCaptionText', label: 'Caption text' },
    ],
    list: list('reasons', { label: 'Reasons', item: 'reason', max: 6, fields: cardFields() }),
  },
  {
    key: 'values',
    label: 'Values',
    group: 'Sections',
    text: 'How the team works.',
    main: heading('values'),
    list: list('values', { label: 'Values', item: 'value', max: 12, fields: cardFields() }),
  },
  {
    key: 'process',
    label: 'How we hire',
    group: 'Sections',
    text: 'The steps, and the last card. Every job page shows the steps in its sidebar.',
    main: [
      ...heading('process'),
      { kind: 'text', name: 'processFinishTitle', label: 'Last card: title', placeholder: 'Offer' },
      { kind: 'text', name: 'processFinishText', label: 'Last card: text' },
    ],
    list: list('process-steps', {
      label: 'Steps',
      item: 'step',
      max: 10,
      fields: cardFields([{ kind: 'text', name: 'focus', label: 'Focus', placeholder: 'How you think' }]),
    }),
  },
  {
    key: 'faq',
    label: 'FAQ',
    group: 'Sections',
    text: 'Questions people ask, in this order.',
    main: heading('faq'),
    list: list('faqs', {
      label: 'Questions',
      item: 'question',
      max: 30,
      fields: [
        { kind: 'text', name: 'question', label: 'Question', wide: true },
        { kind: 'textarea', name: 'answer', label: 'Answer', wide: true, rows: 3 },
      ],
    }),
  },
  {
    key: 'job-headings',
    label: 'Headings',
    group: 'Job pages',
    text: 'The section headings of every job page.',
    main: [
      { kind: 'text', name: 'jpAbout', label: 'About the role' },
      { kind: 'text', name: 'jpResponsibilities', label: "What you'll do" },
      { kind: 'text', name: 'jpRequirements', label: "What you'll bring" },
      { kind: 'text', name: 'jpNiceToHave', label: 'Nice to have' },
      { kind: 'text', name: 'jpSkills', label: 'Skills' },
      { kind: 'text', name: 'jpOffer', label: 'What we offer' },
      { kind: 'text', name: 'jpOverview', label: 'Job overview' },
      { kind: 'text', name: 'jpProcess', label: 'How we hire' },
      { kind: 'text', name: 'jpOthers', label: 'Other open positions' },
    ],
  },
  {
    key: 'apply',
    label: 'Apply block',
    group: 'Job pages',
    text: 'The block above the application form on every job page.',
    main: [
      { kind: 'text', name: 'applyKick', label: 'Small line above', placeholder: 'Apply' },
      {
        kind: 'text',
        name: 'applyTitle',
        label: 'Title',
        placeholder: 'Apply for {job}',
        hint: '{job} becomes the job title.',
      },
      { kind: 'textarea', name: 'applyText', label: 'Text', wide: true, rows: 2 },
      {
        kind: 'text',
        name: 'applyEmailNote',
        label: 'Email note',
        wide: true,
        placeholder: 'Trouble with the form? Email {email}.',
        hint: '{email} becomes the open application email.',
      },
    ],
    list: list('checklist', {
      label: 'Before you apply',
      item: 'item',
      max: 8,
      fields: [
        { kind: 'text', name: 'title', label: 'Title' },
        { kind: 'icon', name: 'icon', label: 'Icon' },
        { kind: 'textarea', name: 'text', label: 'Text', wide: true, rows: 2 },
      ],
    }),
  },
  {
    key: 'settings',
    label: 'Settings',
    group: 'Settings',
    text: 'Only the team sees these: the website never gets them.',
    main: [
      {
        kind: 'text',
        name: 'hiringEmail',
        label: 'Hiring email',
        placeholder: 'jobs@example.com',
        hint: 'Hears about every new application. Empty: nobody does.',
      },
      {
        kind: 'number',
        name: 'retentionMonths',
        label: 'Keep applications for (months)',
        placeholder: '12',
        hint: 'Applications and their CVs are deleted after this, 1 to 60.',
      },
    ],
  },
];

export const pageTabByKey = (key: string | null) => PAGE_TABS.find((t) => t.key === key);
