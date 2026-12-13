import type { FieldDef } from '@/schemas/serviceFields';
import type { CaseStudyEditor } from '../types';

/**
 * One tab of the case study editor, like the article editor's tabs. A tab saves, in this order:
 *   main  → PATCH /case-studies/:id (columns of the case study itself)
 *   lists → PUT /case-studies/:id/<path> { items } (each list whole, in order)
 * Tabs with `custom` draw their own panel (roadmap, websites).
 */
export type ListDef = {
  name: string;
  path: string;
  title: string;
  text?: string;
  field: FieldDef & { kind: 'list' };
  read: (cs: CaseStudyEditor) => unknown;
};
export type CaseStudyTab = {
  key: string;
  label: string;
  group: 'Page' | 'Story' | 'Listing';
  text: string;
  main?: FieldDef[];
  lists?: ListDef[];
  /** Basic: a preview of the cover picture */
  coverPreview?: boolean;
  /** Showcase: small previews of the slides */
  slidesPreview?: boolean;
  custom?: 'roadmap' | 'websites';
};

export const IMAGE_HINT =
  'Cloudinary link দিন: https://res.cloudinary.com/… A site path like /images/x.webp works too.';

export const TABS: CaseStudyTab[] = [
  {
    key: 'basic',
    label: 'Basic',
    group: 'Page',
    text: 'Address, client, card text and the cover picture. These show on listing cards too.',
    coverPreview: true,
    main: [
      {
        kind: 'text',
        name: 'slug',
        label: 'Short name (slug)',
        mono: true,
        hint: 'The page address: /case-studies/<slug>',
      },
      { kind: 'text', name: 'client', label: 'Client', hint: 'The client or product name.' },
      {
        kind: 'text',
        name: 'headline',
        label: 'Card headline',
        wide: true,
        hint: 'The title on listing cards.',
      },
      {
        kind: 'textarea',
        name: 'summary',
        label: 'Summary',
        wide: true,
        rows: 3,
        hint: 'One or two sentences. This is also the meta description on Google.',
      },
      {
        kind: 'checkbox',
        name: 'demo',
        label: 'Demo / illustrative',
        wide: true,
        hint: 'On: the page says it is a demonstration, and it stays out of Google and the sitemap.',
      },
      {
        kind: 'select',
        name: 'workId',
        label: 'Project (Work item)',
        options: [], // filled by the panel
        optional: true,
        wide: true,
        hint: 'The project this case study is about. Its Work page lists this case study, and this page links back to it while that Work page is live. Shown only on websites that show both this case study and the Work item.',
      },
      {
        kind: 'text',
        name: 'coverUrl',
        label: 'Cover picture link',
        mono: true,
        wide: true,
        placeholder: 'https://res.cloudinary.com/…/cover.webp',
        hint: IMAGE_HINT,
      },
      {
        kind: 'text',
        name: 'coverAlt',
        label: 'Cover alt text',
        wide: true,
        hint: 'What the picture shows, for screen readers and Google.',
      },
    ],
  },
  {
    key: 'hero',
    label: 'Hero',
    group: 'Page',
    text: 'The top of the page: the big heading, the caption on the cover and the project facts.',
    main: [
      {
        kind: 'text',
        name: 'heroHeadline',
        label: 'Page headline (H1)',
        wide: true,
        hint: 'The big heading of the page. Needed before it can go live.',
      },
      {
        kind: 'text',
        name: 'heroEyebrow',
        label: 'Eyebrow (optional)',
        placeholder: 'Software engineering case study',
        hint: 'The small line above the heading. Empty: “Software engineering case study”.',
      },
      {
        kind: 'text',
        name: 'coverCaption',
        label: 'Cover caption (optional)',
        hint: 'Shown on the cover picture.',
      },
    ],
    lists: [
      {
        name: 'heroFacts',
        path: 'hero-facts',
        title: 'Project facts',
        text: 'The grid under the hero: industry, team, length… Saved as a whole, in this order.',
        read: (cs) => cs.heroFacts,
        field: {
          kind: 'list',
          name: 'items',
          label: 'Facts',
          item: 'fact',
          max: 12,
          fields: [
            { kind: 'text', name: 'label', label: 'Label', placeholder: 'Industry' },
            { kind: 'text', name: 'value', label: 'Value', placeholder: 'Retail' },
          ],
        },
      },
    ],
  },
  {
    key: 'results',
    label: 'Results',
    group: 'Page',
    text: 'The headline results. The hero shows the first 3; a “Results” block in the roadmap shows them all.',
    lists: [
      {
        name: 'metrics',
        path: 'metrics',
        title: 'Results',
        read: (cs) => cs.metrics,
        field: {
          kind: 'list',
          name: 'items',
          label: 'Results',
          item: 'result',
          max: 12,
          fields: [
            { kind: 'text', name: 'value', label: 'Value', placeholder: '45%' },
            { kind: 'text', name: 'label', label: 'Label', placeholder: 'Faster checkout' },
            { kind: 'text', name: 'detail', label: 'Detail (optional)', wide: true },
          ],
        },
      },
    ],
  },
  {
    key: 'showcase',
    label: 'Showcase',
    group: 'Page',
    text: 'A slideshow of product screens between the hero and the roadmap. An empty title hides the band.',
    slidesPreview: true,
    main: [
      {
        kind: 'text',
        name: 'showcaseTitle',
        label: 'Title (optional)',
        wide: true,
        hint: 'Empty: the slideshow does not show.',
      },
      {
        kind: 'text',
        name: 'showcaseEyebrow',
        label: 'Eyebrow (optional)',
        placeholder: 'Product screens',
        hint: 'Empty: “Product screens”.',
      },
      { kind: 'textarea', name: 'showcaseIntro', label: 'Intro (optional)', wide: true, rows: 2 },
    ],
    lists: [
      {
        name: 'slides',
        path: 'slides',
        title: 'Slides',
        text: 'Use 16:10 pictures cropped to the screen. Saved as a whole, in this order.',
        read: (cs) => cs.slides,
        field: {
          kind: 'list',
          name: 'items',
          label: 'Slides',
          item: 'slide',
          max: 12,
          fields: [
            {
              kind: 'text',
              name: 'src',
              label: 'Picture link',
              mono: true,
              wide: true,
              placeholder: 'https://res.cloudinary.com/…/screen.webp',
              hint: IMAGE_HINT,
            },
            { kind: 'text', name: 'alt', label: 'Alt text' },
            { kind: 'text', name: 'title', label: 'Screen name' },
            { kind: 'textarea', name: 'caption', label: 'Caption (optional)', wide: true, rows: 2 },
          ],
        },
      },
    ],
  },
  {
    key: 'roadmap',
    label: 'Roadmap',
    group: 'Story',
    text: 'The story, phase by phase: each phase has sections, each section has blocks. Saved as a whole.',
    custom: 'roadmap',
  },
  {
    key: 'websites',
    label: 'Websites',
    group: 'Listing',
    text: 'Which websites show this case study.',
    custom: 'websites',
  },
];

export const tabByKey = (key: string | null) => TABS.find((t) => t.key === key) ?? TABS[0]!;
