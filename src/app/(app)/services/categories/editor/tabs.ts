import { overviewFields } from '@/schemas/categoryOverview';
import { SERVICE_STATUSES } from '@/schemas/service';
import type { FieldDef } from '@/schemas/serviceFields';
import { STATUS_LABEL } from '../../types';

/*
 * The service category editor's tabs, like the service editor: each one a few fields, saved on its own.
 * "main" tabs save the category's own fields (PATCH /service-categories/:id); "overview" tabs save a part
 * of its page's Overview (PUT /service-categories/:id/overview, with the other parts as they are).
 */

export const GROUPS = ['Card and block', 'Category page', 'Websites'] as const;

export type CategoryTab = {
  key: string;
  label: string;
  group: (typeof GROUPS)[number];
  text: string;
  save: 'main' | 'overview' | 'websites';
  fields: FieldDef[];
};

const overview = (...names: string[]) => overviewFields.filter((f) => names.includes(f.name));

export const TABS: CategoryTab[] = [
  {
    key: 'basics',
    label: 'Basics',
    group: 'Card and block',
    text: 'Its name, short name, look and whether the websites show it.',
    save: 'main',
    fields: [
      { kind: 'text', name: 'name', label: 'Name', placeholder: 'AI Agents & Automation' },
      {
        kind: 'text',
        name: 'slug',
        label: 'Short name (slug)',
        mono: true,
        hint: 'In its links: /services/category/<slug> and /services#<slug>.',
      },
      {
        kind: 'text',
        name: 'tagline',
        label: 'Tagline',
        hint: 'The colored line in its block on /services.',
        wide: true,
      },
      { kind: 'icon', name: 'icon', label: 'Icon' },
      { kind: 'color', name: 'color', label: 'Color', hint: 'For the card and its chips.' },
      {
        kind: 'text',
        name: 'imageUrl',
        label: 'Picture link',
        mono: true,
        hint: 'For the home card and /services. A full https:// link.',
        wide: true,
      },
      {
        kind: 'select',
        name: 'status',
        label: 'On the websites',
        options: SERVICE_STATUSES.map((v) => ({ value: v, label: STATUS_LABEL[v] })),
      },
    ],
  },
  {
    key: 'texts',
    label: 'Texts and chips',
    group: 'Card and block',
    text: 'The words on its home card and in its block on /services.',
    save: 'main',
    fields: [
      {
        kind: 'textarea',
        name: 'description',
        label: 'Text on /services',
        hint: 'Beside its service cards, and at the top of its page.',
        rows: 3,
        wide: true,
      },
      {
        kind: 'textarea',
        name: 'cardDescription',
        label: 'Text on the home card',
        hint: 'Usually a bit longer.',
        rows: 3,
        wide: true,
      },
      {
        kind: 'tags',
        name: 'tags',
        label: 'Chips on the home card (optional)',
        hint: 'Type, then press Enter. At most 8.',
        max: 8,
        wide: true,
      },
    ],
  },
  {
    key: 'overview',
    label: 'Overview',
    group: 'Category page',
    text: 'The Overview section under the top of its page: a title, accent words and paragraphs. Leave the title empty to show no Overview.',
    save: 'overview',
    fields: overview('title', 'accent', 'intro'),
  },
  {
    key: 'fit',
    label: 'Right for you if',
    group: 'Category page',
    text: 'Short points: who this category is for. Shown in the Overview, so it needs the Overview title.',
    save: 'overview',
    fields: overview('fit'),
  },
  {
    key: 'benefits',
    label: 'Benefits',
    group: 'Category page',
    text: 'What the customer gets: a short title and a sentence each.',
    save: 'overview',
    fields: overview('benefits'),
  },
  {
    key: 'steps',
    label: 'How a project runs',
    group: 'Category page',
    text: 'The steps of a project, in order.',
    save: 'overview',
    fields: overview('steps'),
  },
  {
    key: 'websites',
    label: 'Websites',
    group: 'Websites',
    text: 'Which websites show it and its services.',
    save: 'websites',
    fields: [],
  },
];

/** ?tab= from the URL; anything else → the first tab */
export const tabByKey = (k: string | null) => TABS.find((t) => t.key === k) ?? TABS[0]!;
