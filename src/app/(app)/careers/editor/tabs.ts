import type { FieldDef } from '@/schemas/serviceFields';
import {
  CURRENCIES,
  EMPLOYMENTS,
  LEVELS,
  SALARY_TYPES,
  SALARY_UNITS,
  WORKPLACES,
  type JobEditorData,
} from '../types';

/**
 * One tab of the job editor. A tab saves up to two things, in this order:
 *   main → PATCH /careers/jobs/:id (the job's own fields; only those of this tab are sent)
 *   list → PUT /careers/jobs/:id/<path> { items } (one list, whole, in this order)
 */
export type JobTab = {
  key: string;
  label: string;
  group: 'The job' | 'The page' | 'Websites';
  text: string;
  main?: FieldDef[];
  /** the line the website makes of this tab, as last saved */
  shown?: (j: JobEditorData) => string;
  /** field: named "items", a list or tags field; read: its value from GET /careers/jobs/:id */
  list?: { path: string; field: FieldDef; read: (j: JobEditorData) => unknown };
};

const hasAmount = (j: Record<string, unknown>) =>
  j.salaryType === 'amount' || j.salaryType === 'amount_negotiable';

const lines = (
  key: string,
  label: string,
  item: string,
  max: number,
  text: string,
  long = false,
): JobTab => ({
  key,
  label,
  group: 'The page',
  text,
  list: {
    path: `lists/${key}`,
    read: (j) =>
      ({
        about: j.about,
        responsibilities: j.responsibilities,
        requirements: j.requirements,
        'nice-to-have': j.niceToHave,
      })[key],
    field: {
      kind: 'list',
      name: 'items',
      label,
      item,
      max,
      strings: () => true,
      emptyText: 'Empty: the website leaves this part out.',
      fields: [
        {
          kind: long ? 'textarea' : 'text',
          name: 'text',
          label: 'Text',
          wide: true,
          rows: long ? 4 : undefined,
        },
      ],
    },
  },
});

export const TABS: JobTab[] = [
  {
    key: 'basics',
    label: 'Basics',
    group: 'The job',
    text: 'The title, address and department, and the short line on the job card.',
    main: [
      { kind: 'text', name: 'title', label: 'Job title', placeholder: 'Senior AI Engineer' },
      {
        kind: 'text',
        name: 'slug',
        label: 'URL slug',
        mono: true,
        hint: 'The page address: /careers/<slug>.',
      },
      { kind: 'select', name: 'departmentId', label: 'Department', options: [] },
      {
        kind: 'checkbox',
        name: 'urgent',
        label: 'Hiring fast',
        hint: 'Shows the "Hiring fast" badge on the job card.',
      },
      {
        kind: 'textarea',
        name: 'summary',
        label: 'Summary',
        wide: true,
        rows: 3,
        hint: 'One or two sentences under the title on the card and the page. Needed to publish.',
      },
    ],
  },
  {
    key: 'details',
    label: 'Type & level',
    group: 'The job',
    text: 'The chips on the card and the job overview on the page.',
    main: [
      { kind: 'select', name: 'employment', label: 'Type', options: EMPLOYMENTS },
      { kind: 'select', name: 'level', label: 'Level', options: LEVELS, hint: 'Needed to publish.' },
      {
        kind: 'text',
        name: 'experience',
        label: 'Experience',
        placeholder: '3+ years',
        hint: 'Needed to publish.',
      },
    ],
  },
  {
    key: 'location',
    label: 'Location',
    group: 'The job',
    text: 'Where people work. The location on the website and for search engines comes from this.',
    shown: (j) => j.location || 'No location yet: pick a city',
    main: [
      { kind: 'select', name: 'workplace', label: 'Workplace', options: WORKPLACES },
      {
        kind: 'place',
        name: 'place',
        label: 'City',
        placeholder: 'Search a city: Dhaka, Austin…',
        hint: 'Type and pick it from the list. Needed to publish.',
        showIf: (j) => j.workplace !== 'remote',
      },
      {
        kind: 'countries',
        name: 'remoteCountries',
        label: 'Open to people in',
        placeholder: 'Search a country…',
        hint: 'Pick countries only if the job is limited to them. None: anywhere.',
        showIf: (j) => j.workplace === 'remote',
      },
    ],
  },
  {
    key: 'dates',
    label: 'Closing date',
    group: 'The job',
    text: 'The last day to apply (UTC). The day after, the job leaves the website and is closed here on its own. The posted date is set by itself: the day you publish.',
    main: [
      { kind: 'date', name: 'closesAt', label: 'Closing date', hint: 'Empty: open until you close it.' },
    ],
  },
  {
    key: 'salary',
    label: 'Salary',
    group: 'The job',
    text: 'What the website says about pay. An amount is written out for you, like "$70k – $95k / year".',
    shown: (j) => j.salary ?? 'No salary',
    main: [
      { kind: 'select', name: 'salaryType', label: 'Salary type', options: SALARY_TYPES, wide: true },
      {
        kind: 'select',
        name: 'baseSalaryCurrency',
        label: 'Currency',
        options: CURRENCIES,
        showIf: hasAmount,
      },
      { kind: 'select', name: 'baseSalaryUnit', label: 'Per', options: SALARY_UNITS, showIf: hasAmount },
      { kind: 'number', name: 'baseSalaryMin', label: 'From', placeholder: '70000', showIf: hasAmount },
      {
        kind: 'number',
        name: 'baseSalaryMax',
        label: 'To',
        placeholder: '95000',
        hint: 'One fixed amount: write it in both boxes.',
        showIf: hasAmount,
      },
    ],
  },
  lines('about', 'About the role', 'paragraph', 10, 'The paragraphs under "About the role".', true),
  lines('responsibilities', "What you'll do", 'line', 20, 'One line each, in this order.'),
  lines('requirements', "What you'll bring", 'line', 20, 'One line each, in this order.'),
  lines('nice-to-have', 'Nice to have', 'line', 20, 'One line each, in this order.'),
  {
    key: 'skills',
    label: 'Skills',
    group: 'The page',
    text: 'The skill chips on the card and the page. The job board search finds jobs by these too.',
    list: {
      path: 'lists/skills',
      read: (j) => j.skills,
      field: {
        kind: 'tags',
        name: 'items',
        label: 'Skills and tools',
        max: 30,
        placeholder: 'Python, then Enter',
      },
    },
  },
  {
    key: 'seo',
    label: 'Search & sharing',
    group: 'The page',
    text: 'The title and text search engines show. Empty: the job title and summary.',
    main: [
      { kind: 'text', name: 'seoTitle', label: 'Page title', wide: true },
      { kind: 'textarea', name: 'seoDescription', label: 'Description', wide: true, rows: 3 },
    ],
  },
];

export const WEBSITES_TAB = { key: 'websites', label: 'Websites', group: 'Websites' as const };

export const tabByKey = (key: string | null) => TABS.find((t) => t.key === key);
