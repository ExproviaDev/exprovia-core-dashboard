import type { FieldDef } from '@/schemas/serviceFields';

export type WorkTab = {
  key: string;
  label: string;
  group: 'Listing' | 'Page top' | 'Page sections' | 'Page extras';
  text: string;
  main?: FieldDef[];
  lists?: FieldDef[];
  section?: 'overview' | 'results' | 'highlights' | 'gallery' | 'process' | 'tech_stack' | 'related';
  categories?: boolean;
  related?: boolean;
};

const sectionFields: FieldDef[] = [
  { kind: 'text', name: 'eyebrow', label: 'Small label above the heading (optional)' },
  { kind: 'text', name: 'heading', label: 'Heading' },
  { kind: 'textarea', name: 'intro', label: 'Intro (optional)', wide: true, rows: 3 },
];

const strings = (name: string, label: string, item: string, max: number): FieldDef => ({
  kind: 'list',
  name,
  label,
  item,
  max,
  strings: () => true,
  fields: [{ kind: 'text', name: 'text', label: item }],
});

export const WORK_TABS: WorkTab[] = [
  {
    key: 'card',
    label: 'Listing card',
    group: 'Listing',
    text: 'The card shown on /work and, when featured, the home page.',
    categories: true,
    main: [
      { kind: 'text', name: 'slug', label: 'URL slug', mono: true, hint: 'The page address: /work/<slug>' },
      { kind: 'text', name: 'client', label: 'Client' },
      { kind: 'text', name: 'sector', label: 'Sector' },
      {
        kind: 'select',
        name: 'tone',
        label: 'Card accent',
        options: [
          { value: 'p', label: 'Purple' },
          { value: 's', label: 'Secondary' },
          { value: 't', label: 'Tertiary' },
        ],
      },
      { kind: 'text', name: 'headline', label: 'Headline', wide: true },
      { kind: 'textarea', name: 'summary', label: 'Summary', wide: true, rows: 3 },
      {
        kind: 'select',
        name: 'visualKind',
        label: 'Card visual type',
        options: [
          { value: 'image', label: 'Image' },
          { value: 'mockup', label: 'Mockup' },
          { value: 'video', label: 'Video' },
        ],
      },
      { kind: 'text', name: 'visualSrc', label: 'Card image URL', mono: true },
      { kind: 'text', name: 'visualAlt', label: 'Image alt text' },
      { kind: 'text', name: 'mockup', label: 'Built-in mockup name' },
      { kind: 'text', name: 'overlayTitle', label: 'Visual overlay title' },
      { kind: 'textarea', name: 'overlayText', label: 'Visual overlay text', rows: 3 },
      { kind: 'checkbox', name: 'featured', label: 'Featured on homepage' },
      { kind: 'checkbox', name: 'hasPage', label: 'Enable a detail page' },
      { kind: 'text', name: 'storyLabel', label: 'Alternate story link label' },
      { kind: 'text', name: 'storyHref', label: 'Alternate story link URL', mono: true },
      { kind: 'number', name: 'sortOrder', label: 'Display order' },
      { kind: 'text', name: 'updatedOn', label: 'Last updated date (YYYY-MM-DD)' },
      { kind: 'tags', name: 'tags', label: 'Work tags (ordered)', max: 30, wide: true },
    ],
  },
  {
    key: 'websites',
    label: 'Websites',
    group: 'Listing',
    text: 'Choose the websites that display this Work card and its detail page.',
  },
  {
    key: 'hero',
    label: 'Hero',
    group: 'Page top',
    text: 'The top of the Work detail page.',
    main: [
      { kind: 'text', name: 'heroEyebrow', label: 'Small label above the heading (optional)' },
      { kind: 'textarea', name: 'heroIntro', label: 'Page intro', wide: true, rows: 4 },
      { kind: 'text', name: 'heroCoverSrc', label: 'Page cover URL', mono: true },
      { kind: 'text', name: 'heroCoverAlt', label: 'Page cover alt text' },
      { kind: 'text', name: 'liveUrl', label: 'Live project URL', mono: true },
    ],
  },
  {
    key: 'overview',
    label: 'Overview',
    group: 'Page sections',
    text: 'Explain the challenge, solution and outcome for this project.',
    section: 'overview',
    main: [
      { kind: 'textarea', name: 'challenge', label: 'Challenge', wide: true, rows: 4 },
      { kind: 'textarea', name: 'solution', label: 'Solution', wide: true, rows: 4 },
      { kind: 'textarea', name: 'outcome', label: 'Outcome', wide: true, rows: 4 },
    ],
  },
  {
    key: 'results',
    label: 'Results',
    group: 'Page sections',
    text: 'The ordered result metrics shown on the card and detail page.',
    section: 'results',
    main: [{ kind: 'textarea', name: 'resultsNote', label: 'Results note (optional)', wide: true, rows: 2 }],
    lists: [
      {
        kind: 'list',
        name: 'results',
        label: 'Results',
        item: 'result',
        max: 12,
        fields: [
          { kind: 'text', name: 'value', label: 'Value', placeholder: '+42%' },
          { kind: 'text', name: 'label', label: 'Label' },
          { kind: 'textarea', name: 'detail', label: 'Detail (optional)', wide: true, rows: 2 },
        ],
      },
    ],
  },
  {
    key: 'facts',
    label: 'Facts bar',
    group: 'Page sections',
    text: 'The client, industry, timeline, team and platform facts shown below the hero.',
    lists: [
      {
        kind: 'list',
        name: 'facts',
        label: 'Page facts',
        item: 'fact',
        max: 20,
        fields: [
          { kind: 'text', name: 'label', label: 'Label' },
          { kind: 'text', name: 'value', label: 'Value' },
        ],
      },
      strings('services', 'Services delivered', 'service', 30),
    ],
  },
  {
    key: 'highlights',
    label: 'Features',
    group: 'Page sections',
    text: 'Highlight cards and their section heading.',
    section: 'highlights',
    lists: [
      {
        kind: 'list',
        name: 'highlights',
        label: 'Feature cards',
        item: 'highlight',
        max: 12,
        fields: [
          { kind: 'icon', name: 'icon', label: 'Icon' },
          { kind: 'text', name: 'title', label: 'Title' },
          { kind: 'textarea', name: 'description', label: 'Description', wide: true, rows: 3 },
        ],
      },
    ],
  },
  {
    key: 'gallery',
    label: 'Gallery',
    group: 'Page sections',
    text: 'Ordered project images, alt text and captions.',
    section: 'gallery',
    lists: [
      {
        kind: 'list',
        name: 'gallery',
        label: 'Gallery images',
        item: 'image',
        max: 30,
        fields: [
          { kind: 'text', name: 'src', label: 'Image URL', mono: true, wide: true },
          { kind: 'text', name: 'alt', label: 'Alt text', wide: true },
          { kind: 'textarea', name: 'caption', label: 'Caption (optional)', wide: true, rows: 2 },
        ],
      },
    ],
  },
  {
    key: 'process',
    label: 'Process',
    group: 'Page sections',
    text: 'Ordered project steps and durations.',
    section: 'process',
    lists: [
      {
        kind: 'list',
        name: 'process',
        label: 'Process steps',
        item: 'step',
        max: 20,
        fields: [
          { kind: 'text', name: 'title', label: 'Title' },
          { kind: 'text', name: 'duration', label: 'Duration (optional)' },
          { kind: 'textarea', name: 'description', label: 'Description', wide: true, rows: 3 },
        ],
      },
    ],
  },
  {
    key: 'technology',
    label: 'Tech stack',
    group: 'Page sections',
    text: 'The technology chips on the card and grouped technologies on the detail page.',
    section: 'tech_stack',
    lists: [
      strings('stack', 'Card technology tags', 'technology', 30),
      {
        kind: 'list',
        name: 'techStack',
        label: 'Technology groups',
        item: 'group',
        max: 20,
        fields: [
          { kind: 'text', name: 'group', label: 'Group name' },
          {
            kind: 'list',
            name: 'items',
            label: 'Technologies',
            item: 'technology',
            max: 30,
            strings: () => true,
            fields: [{ kind: 'text', name: 'text', label: 'Technology' }],
          },
        ],
      },
    ],
  },
  {
    key: 'testimonial',
    label: 'Testimonial & CTA',
    group: 'Page extras',
    text: 'Optional client quote and the page call to action.',
    main: [
      { kind: 'textarea', name: 'testimonialQuote', label: 'Testimonial quote', wide: true, rows: 4 },
      { kind: 'text', name: 'testimonialName', label: 'Client name' },
      { kind: 'text', name: 'testimonialRole', label: 'Client role' },
      { kind: 'text', name: 'testimonialAvatarSrc', label: 'Avatar URL', mono: true },
      { kind: 'text', name: 'testimonialAvatarAlt', label: 'Avatar alt text' },
      { kind: 'text', name: 'ctaLabel', label: 'CTA label' },
      { kind: 'text', name: 'ctaHref', label: 'CTA link', mono: true },
    ],
  },
  {
    key: 'related',
    label: 'Related projects',
    group: 'Page extras',
    text: 'Choose other Work items to recommend at the bottom of this page.',
    section: 'related',
    related: true,
  },
  {
    key: 'seo',
    label: 'Google & sharing',
    group: 'Page extras',
    text: 'Search engine title and description for the Work detail page.',
    main: [
      { kind: 'text', name: 'seoTitle', label: 'SEO title', wide: true },
      { kind: 'textarea', name: 'seoDescription', label: 'SEO description', wide: true, rows: 3 },
    ],
  },
];

export const workTabByKey = (key: string | null) => WORK_TABS.find((tab) => tab.key === key) ?? WORK_TABS[0]!;
export const workSectionFields = sectionFields;
