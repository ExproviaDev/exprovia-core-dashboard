import type { FieldDef } from '@/schemas/serviceFields';

/** A list picked from the catalog (or other projects), saved as ids in order */
export type PickerKey = 'industries' | 'platforms' | 'builtWith' | 'related';

export type WorkTab = {
  key: string;
  label: string;
  group: (typeof WORK_GROUPS)[number];
  text: string;
  main?: FieldDef[];
  /** main fields in cards of their own, in the order the page shows them (saved together) */
  cards?: { title: string; text: string; fields: FieldDef[] }[];
  /** more cards, drawn after the pickers (saved with the others) */
  cardsAfter?: { title: string; text: string; fields: FieldDef[] }[];
  lists?: FieldDef[];
  pickers?: PickerKey[];
  /** the plugins section's cards (each with its plugins) */
  pluginCards?: boolean;
};

const TABS: WorkTab[] = [
  {
    key: 'basics',
    label: 'Listing card',
    group: 'Listing',
    text: 'The name, the line under it and the page address. The card on /work and the hero use them. "Newest" on /work sorts by the day the project was added.',
    cards: [
      {
        title: 'Featured image',
        text: 'The project’s image: its card on /work, the previous and next links, and link previews. The hero shows it when it has no slider images. Needed to publish.',
        fields: [
          {
            kind: 'text',
            name: 'screenshotSrc',
            label: 'Image link',
            mono: true,
            wide: true,
            placeholder: 'https://res.cloudinary.com/…/home.png',
            hint: 'An https:// link (Cloudinary) or a site path such as /images/work/home.png. Needed to publish.',
          },
          { kind: 'text', name: 'screenshotAlt', label: 'Alt text', wide: true, hint: 'Needed to publish.' },
        ],
      },
    ],
    main: [
      { kind: 'text', name: 'title', label: 'Project name', placeholder: 'Oliver’s Travels' },
      {
        kind: 'text',
        name: 'tagline',
        label: 'Line under the name (optional)',
        placeholder: 'Luxury villas',
      },
      { kind: 'text', name: 'slug', label: 'URL slug', mono: true, hint: 'The page address: /work/<slug>' },
      {
        kind: 'textarea',
        name: 'summary',
        label: 'Short description (optional)',
        wide: true,
        rows: 3,
        hint: 'For Google and link previews. Empty: the website writes one from the project.',
      },
    ],
  },
  {
    key: 'websites',
    label: 'Websites',
    group: 'Listing',
    text: 'The websites that show this project on /work and its page.',
  },
  {
    key: 'features',
    label: 'Features',
    group: 'Page top',
    text: 'What the site does (A/B Testing, Property Listings …). Write each one with its icon, in the order the hero lists them.',
    lists: [
      {
        kind: 'list',
        name: 'features',
        label: 'Features',
        item: 'feature',
        max: 40,
        emptyText: 'None yet. The hero leaves the Features box out.',
        fields: [
          { kind: 'icon', name: 'icon', label: 'Icon', optional: true },
          { kind: 'text', name: 'name', label: 'Feature', placeholder: 'Property Listings' },
        ],
      },
    ],
  },
  {
    key: 'technology',
    label: 'Platforms & stack',
    group: 'Page sections',
    text: 'The tech stack section, top to bottom as the page shows it. Every field starts written out: change a word or the whole text.',
    cards: [
      {
        title: 'Section heading',
        text: 'The left side of the section, above the project size.',
        fields: [
          {
            kind: 'text',
            name: 'stackEyebrow',
            label: 'Badge above the heading',
            hint: 'The small pill, e.g. "Tech stack".',
          },
          {
            kind: 'text',
            name: 'stackTitle',
            label: 'Heading',
            hint: 'The dark part, e.g. "What it is built with,".',
          },
          {
            kind: 'text',
            name: 'stackTitleAccent',
            label: 'Heading, coloured part (optional)',
            hint: 'After the dark part, in the accent colour, e.g. "and why". Empty: none.',
          },
          { kind: 'textarea', name: 'stackIntro', label: 'Description', wide: true, rows: 3 },
        ],
      },
    ],
    pickers: ['platforms', 'builtWith'],
  },
  {
    key: 'plugins',
    label: 'Plugins',
    group: 'Page sections',
    text: 'The "Plugins & integrations" section, top to bottom as the page shows it. Every field starts written out: change a word or the whole text.',
    cards: [
      {
        title: 'Section heading',
        text: 'Above the stage cards.',
        fields: [
          {
            kind: 'text',
            name: 'pluginsEyebrow',
            label: 'Badge above the heading',
            hint: 'The small pill, e.g. "Plugins & integrations".',
          },
          {
            kind: 'text',
            name: 'pluginsTitle',
            label: 'Heading',
            hint: 'The dark part, e.g. "What each tool does on".',
          },
          {
            kind: 'text',
            name: 'pluginsTitleAccent',
            label: 'Heading, coloured part (optional)',
            hint: 'After the dark part, in the accent colour: usually the project’s name. Empty: none.',
          },
          { kind: 'textarea', name: 'pluginsIntro', label: 'Description', wide: true, rows: 3 },
        ],
      },
    ],
    pluginCards: true,
  },
  {
    key: 'hero',
    label: 'Hero',
    group: 'Page top',
    text: 'The top of the project page, top to bottom as it shows it: the name and buttons with the slider on the right, then the facts grid. The lists in the grid come from the other tabs; here you write the words around them.',
    cards: [
      {
        title: 'Text and buttons',
        text: 'The left side. The name and the line under it come from Listing card; the small pill above the name lists the industries picked below.',
        fields: [
          {
            kind: 'textarea',
            name: 'heroText',
            label: 'Line under the tagline (optional)',
            wide: true,
            rows: 2,
            hint: 'e.g. "Built with AWS, Next.js and React, featuring rental listings." Empty: written from Platforms & stack and the first feature.',
          },
          {
            kind: 'select',
            name: 'overviewCaseStudyId',
            label: 'Case study',
            options: [], // filled by the editor
            optional: true,
            wide: true,
            hint: 'Both case study buttons open it: "View Case Study" here and "Read the full case study" in Project overview. They show only on websites where it is live. None: no buttons.',
          },
          {
            kind: 'text',
            name: 'heroCaseStudyLabel',
            label: 'Case study button text',
            hint: 'e.g. "View Case Study".',
          },
          {
            kind: 'text',
            name: 'liveUrl',
            label: 'Live site (optional)',
            mono: true,
            placeholder: 'https://example.com',
            hint: 'The full https:// address. The button opens it; the slider’s address bar shows its domain. Empty: no button.',
          },
          {
            kind: 'text',
            name: 'heroLiveLabel',
            label: 'Live site button text',
            hint: 'e.g. "Visit Live Site".',
          },
        ],
      },
      {
        title: 'Slider images',
        text: 'The browser frame on the right slides through these, in this order. None: it shows the featured image.',
        fields: [
          {
            kind: 'list',
            name: 'gallery',
            label: 'Images (optional)',
            item: 'image',
            max: 30,
            emptyText: 'None yet. The slider shows the featured image.',
            fields: [
              {
                kind: 'text',
                name: 'src',
                label: 'Image link',
                mono: true,
                wide: true,
                placeholder: 'https://res.cloudinary.com/…/home.png',
                hint: 'An https:// link (Cloudinary) or a site path such as /images/work/home.png.',
              },
              { kind: 'text', name: 'alt', label: 'Alt text', wide: true },
              { kind: 'text', name: 'caption', label: 'Caption (optional)', wide: true },
            ],
          },
        ],
      },
      {
        title: 'Facts grid: Industries box',
        text: 'The first box. Its pills are the industries picked below; "Built for" shows the line under the name (Listing card).',
        fields: [
          { kind: 'text', name: 'heroIndustriesLabel', label: 'Box label', hint: 'e.g. "Industries".' },
          { kind: 'text', name: 'heroBuiltForLabel', label: '"Built for" text', hint: 'e.g. "Built for".' },
        ],
      },
    ],
    pickers: ['industries'],
    cardsAfter: [
      {
        title: 'Facts grid: Platforms box',
        text: 'Its logos are the platforms from the Platforms & stack tab.',
        fields: [
          { kind: 'text', name: 'heroPlatformsLabel', label: 'Box label', hint: 'e.g. "Platforms".' },
          {
            kind: 'textarea',
            name: 'heroPlatformNote',
            label: 'Line under the logos (optional)',
            wide: true,
            rows: 2,
            hint: 'Empty: the first platform’s "What it is" from Platforms & stack.',
          },
          { kind: 'text', name: 'heroThemeLabel', label: '"Theme" text', hint: 'e.g. "Theme".' },
          {
            kind: 'text',
            name: 'theme',
            label: 'Theme (optional)',
            placeholder: 'Next.js (React)',
            hint: 'Empty: the theme line is left out.',
          },
        ],
      },
      {
        title: 'Facts grid: Project size box',
        text: 'Pick from the sizes in Work → Catalog → Project sizes. The meter has one step per size, in that order.',
        fields: [
          { kind: 'text', name: 'heroSizeLabel', label: 'Box label', hint: 'e.g. "Project size".' },
          {
            kind: 'select',
            name: 'sizeFromId',
            label: 'Size',
            options: [], // filled by the editor
            optional: true,
            hint: 'None: the box is left out.',
          },
          {
            kind: 'select',
            name: 'sizeToId',
            label: 'Up to (optional)',
            options: [], // filled by the editor
            optional: true,
            hint: 'For a range such as Large to Enterprise. Empty: one size.',
          },
        ],
      },
      {
        title: 'Facts grid: Built with box',
        text: 'Lists the tools under "Built with" in Platforms & stack, then every plugin from the Plugins tab. The website shows the first few and a "See all" link with the count.',
        fields: [
          { kind: 'text', name: 'heroBuiltWithLabel', label: 'Box label', hint: 'e.g. "Built with".' },
          {
            kind: 'text',
            name: 'heroSeeAllLabel',
            label: '"See all" link text',
            hint: 'The count follows it: "See all 8".',
          },
        ],
      },
      {
        title: 'Facts grid: Features box',
        text: 'Lists the features from the Features tab, each with its icon.',
        fields: [{ kind: 'text', name: 'heroFeaturesLabel', label: 'Box label', hint: 'e.g. "Features".' }],
      },
    ],
  },
  {
    key: 'overview',
    label: 'Project overview',
    group: 'Page sections',
    text: 'The "Project overview" section, top to bottom as the page shows it. Every field starts written out: change a word or the whole text.',
    cards: [
      {
        title: 'Section heading and text',
        text: 'The left side of the section.',
        fields: [
          {
            kind: 'text',
            name: 'overviewEyebrow',
            label: 'Badge above the heading',
            hint: 'The small pill, e.g. "Project overview".',
          },
          {
            kind: 'text',
            name: 'overviewTitle',
            label: 'Heading',
            hint: 'The dark part, e.g. "What I did on".',
          },
          {
            kind: 'text',
            name: 'overviewTitleAccent',
            label: 'Heading, coloured part (optional)',
            hint: 'After the dark part, in the accent colour, e.g. "this project". Empty: none.',
          },
          {
            kind: 'textarea',
            name: 'overviewText',
            label: 'What I did on this project',
            hint: 'The paragraph under the heading.',
            wide: true,
            rows: 6,
          },
        ],
      },
      {
        title: '"Read the full case study" button',
        text: 'Under the text. It opens the case study picked in the Hero tab; with none picked, there is no button.',
        fields: [
          {
            kind: 'text',
            name: 'overviewCaseStudyLabel',
            label: 'Button text',
            hint: 'e.g. "Read the full case study".',
          },
        ],
      },
      {
        title: '"Project scope" card',
        text: 'The right side. Its features and counts come from the project’s Features, Platforms & stack and Plugins tabs.',
        fields: [
          {
            kind: 'text',
            name: 'overviewScopeLabel',
            label: 'Card label',
            hint: 'e.g. "Project scope".',
          },
          {
            kind: 'text',
            name: 'overviewScopeLinkLabel',
            label: 'Link under the card',
            hint: 'Goes to the Project workflow section, e.g. "See how it came together".',
          },
        ],
      },
    ],
  },
  {
    key: 'workflow',
    label: 'Project workflow',
    group: 'Page sections',
    text: 'The "Project workflow" section, top to bottom as the page shows it. Every field starts written out: change a word or the whole text.',
    cards: [
      {
        title: 'Section heading',
        text: 'Above the step cards.',
        fields: [
          {
            kind: 'text',
            name: 'workflowEyebrow',
            label: 'Badge above the heading',
            hint: 'The small pill, e.g. "Project workflow".',
          },
          {
            kind: 'text',
            name: 'workflowTitle',
            label: 'Heading',
            hint: 'The dark part, e.g. "From the first call".',
          },
          {
            kind: 'text',
            name: 'workflowTitleAccent',
            label: 'Heading, coloured part (optional)',
            hint: 'After the dark part, in the accent colour, e.g. "to launch". Empty: none.',
          },
          { kind: 'textarea', name: 'workflowIntro', label: 'Description', wide: true, rows: 3 },
        ],
      },
    ],
    lists: [
      {
        kind: 'list',
        name: 'workflowSteps',
        label: 'Steps',
        item: 'step',
        max: 20,
        emptyText: 'No steps. The page does not show this section.',
        fields: [
          { kind: 'icon', name: 'icon', label: 'Icon', optional: true },
          { kind: 'text', name: 'title', label: 'Title', hint: 'e.g. "Enquiry & discovery".' },
          {
            kind: 'textarea',
            name: 'description',
            label: 'Description (optional)',
            hint: 'The page numbers the steps 01, 02 … in this order.',
            wide: true,
            rows: 3,
          },
        ],
      },
    ],
  },
  {
    key: 'faq',
    label: 'FAQ',
    group: 'Page sections',
    text: 'The "Questions about this project" section, top to bottom as the page shows it. Every field starts written out: change a word or the whole text.',
    cards: [
      {
        title: 'Section heading',
        text: 'The left side of the section, above the "Still have questions?" card.',
        fields: [
          {
            kind: 'text',
            name: 'faqEyebrow',
            label: 'Badge above the heading',
            hint: 'The small pill, e.g. "Project FAQ".',
          },
          { kind: 'text', name: 'faqTitle', label: 'Heading', hint: 'First line, e.g. "Questions about".' },
          {
            kind: 'text',
            name: 'faqTitleAccent',
            label: 'Heading, coloured line (optional)',
            hint: 'Second line, in the accent colour, e.g. "this project". Empty: no second line.',
          },
          { kind: 'textarea', name: 'faqIntro', label: 'Description', wide: true, rows: 3 },
        ],
      },
      {
        title: '"Still have questions?" card',
        text: 'The card under the description: a photo, two lines and two links.',
        fields: [
          {
            kind: 'text',
            name: 'faqCtaAvatarSrc',
            label: 'Photo link (optional)',
            mono: true,
            wide: true,
            placeholder: 'https://res.cloudinary.com/…/me.jpg',
            hint: 'An https:// link or a site path such as /images/me.jpg. Empty: no photo.',
          },
          {
            kind: 'text',
            name: 'faqCtaAvatarAlt',
            label: 'Photo alt text',
            wide: true,
            hint: 'Needed with a photo, e.g. "Photo of Arfan".',
          },
          { kind: 'text', name: 'faqCtaTitle', label: 'Card title', wide: true },
          { kind: 'textarea', name: 'faqCtaText', label: 'Card text', wide: true, rows: 2 },
          { kind: 'text', name: 'faqCtaButtonLabel', label: 'Button text' },
          {
            kind: 'text',
            name: 'faqCtaButtonHref',
            label: 'Button link',
            mono: true,
            hint: '#part-of-the-page, a site path such as /contact, or an https:// link.',
          },
          { kind: 'text', name: 'faqCtaLinkLabel', label: 'Second link text' },
          {
            kind: 'text',
            name: 'faqCtaLinkHref',
            label: 'Second link (optional)',
            mono: true,
            hint: 'Empty: no second link.',
          },
        ],
      },
    ],
    lists: [
      {
        kind: 'list',
        name: 'faqs',
        label: 'Questions (optional)',
        item: 'question',
        max: 20,
        emptyText:
          'None yet. The website writes the questions from the project’s data (stack, features, plugins, size).',
        fields: [
          { kind: 'text', name: 'question', label: 'Question', wide: true },
          { kind: 'textarea', name: 'answer', label: 'Answer', wide: true, rows: 3 },
        ],
      },
    ],
  },
  {
    key: 'similar',
    label: 'Similar projects',
    group: 'Page sections',
    text: 'Optional. The page shows 3: these first, then the projects most alike (same industry, platform …).',
    pickers: ['related'],
  },
  {
    key: 'seo',
    label: 'Google & sharing',
    group: 'Listing',
    text: 'Optional. Empty: the project name and its short description.',
    main: [
      { kind: 'text', name: 'seoTitle', label: 'Title for Google', wide: true },
      { kind: 'textarea', name: 'seoDescription', label: 'Description for Google', wide: true, rows: 3 },
    ],
  },
];

/** Like the services editor: the card and where it shows, the top of the page, then its sections in page order */
export const WORK_GROUPS = ['Listing', 'Page top', 'Page sections'] as const;

/** The sidebar order: the listing, the top of the page, then the sections as the page shows them */
const ORDER = [
  'basics',
  'websites',
  'seo',
  'hero',
  'features',
  'overview',
  'technology',
  'plugins',
  'workflow',
  'faq',
  'similar',
];

export const WORK_TABS: WorkTab[] = [...TABS].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));

export const workTabByKey = (key: string | null) => WORK_TABS.find((tab) => tab.key === key) ?? WORK_TABS[0]!;

/** What the stack section says about one technology on this project: its card, top to bottom */
export const STACK_FIELDS: FieldDef[] = [
  {
    kind: 'text',
    name: 'layer',
    label: 'Label above the name (optional)',
    hint: 'e.g. "Platform", "JavaScript library".',
  },
  {
    kind: 'textarea',
    name: 'summary',
    label: 'What it is (optional)',
    hint: 'The line under the name.',
    wide: true,
    rows: 2,
  },
  { kind: 'textarea', name: 'whyUsed', label: 'Why it was used (optional)', wide: true, rows: 3 },
  {
    kind: 'tags',
    name: 'alternatives',
    label: 'Compared with (optional)',
    hint: 'The usual alternatives, as small tags. Type, then press Enter.',
    max: 12,
    wide: true,
    placeholder: 'Shared hosting',
  },
  {
    kind: 'textarea',
    name: 'compareNote',
    label: 'Why it beats them (optional)',
    hint: 'Under "Compared with".',
    wide: true,
    rows: 2,
  },
];

/** Every main field of a tab: its own, then those in its cards */
export const mainFields = (tab: WorkTab): FieldDef[] => [
  ...(tab.main ?? []),
  ...(tab.cards ?? []).flatMap((c) => c.fields),
  ...(tab.cardsAfter ?? []).flatMap((c) => c.fields),
];
