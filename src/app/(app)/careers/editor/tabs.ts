import type { FieldDef } from '@/schemas/serviceFields';
import { EMPLOYMENTS, QUESTION_TYPES, SALARY_UNITS, WORKPLACES, type JobEditorData } from '../types';

/**
 * One tab of the job editor. A tab saves up to two things, in this order:
 *   main → PATCH /careers/jobs/:id (the job's own fields; only those of this tab are sent)
 *   list → PUT /careers/jobs/:id/<path> { items } (one list, whole, in this order)
 */
export type JobTab = {
  key: string;
  label: string;
  group: 'The job' | 'The page' | 'Form & websites';
  text: string;
  main?: FieldDef[];
  /** field: named "items", a list or tags field; read: its value from GET /careers/jobs/:id */
  list?: { path: string; field: FieldDef; read: (j: JobEditorData) => unknown };
};

const CHOICE = ['select', 'radio', 'checkbox'];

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
      { kind: 'select', name: 'workplace', label: 'Workplace', options: WORKPLACES },
      { kind: 'select', name: 'employment', label: 'Type', options: EMPLOYMENTS },
      { kind: 'text', name: 'level', label: 'Level', placeholder: 'Mid-level', hint: 'Needed to publish.' },
      {
        kind: 'text',
        name: 'experience',
        label: 'Experience',
        placeholder: '3+ years',
        hint: 'Needed to publish.',
      },
      {
        kind: 'text',
        name: 'location',
        label: 'Location (as shown)',
        placeholder: 'Anywhere (UTC-6 to UTC+6)',
        wide: true,
        hint: 'Needed to publish.',
      },
    ],
  },
  {
    key: 'dates',
    label: 'Dates',
    group: 'The job',
    text: 'Applications are taken through the closing date (UTC). The day after, the job leaves the website and the form refuses applications, and it is closed here on its own.',
    main: [
      { kind: 'date', name: 'postedAt', label: 'Posted on', hint: 'Empty: the day it is first published.' },
      { kind: 'date', name: 'closesAt', label: 'Apply by', hint: 'Empty: open until you close it.' },
    ],
  },
  {
    key: 'salary',
    label: 'Salary',
    group: 'The job',
    text: 'What the page shows, and the numbers search engines read (all four or none).',
    main: [
      {
        kind: 'text',
        name: 'salary',
        label: 'Salary (as shown)',
        placeholder: '$70k – $95k / year',
        wide: true,
        hint: 'Empty: no salary on the page.',
      },
      { kind: 'text', name: 'baseSalaryCurrency', label: 'Currency', placeholder: 'USD', mono: true },
      { kind: 'select', name: 'baseSalaryUnit', label: 'Per', options: SALARY_UNITS, optional: true },
      { kind: 'number', name: 'baseSalaryMin', label: 'From', placeholder: '70000' },
      { kind: 'number', name: 'baseSalaryMax', label: 'To', placeholder: '95000' },
    ],
  },
  {
    key: 'place',
    label: 'Place',
    group: 'The job',
    text: 'Where the job is, for search engines, and the countries a remote job is open to.',
    main: [
      { kind: 'text', name: 'jobCity', label: 'City', placeholder: 'Austin' },
      { kind: 'text', name: 'jobRegion', label: 'Region or state', placeholder: 'TX' },
      { kind: 'text', name: 'jobCountry', label: 'Country code', placeholder: 'US', mono: true },
    ],
    list: {
      path: 'lists/remote-countries',
      read: (j) => j.remoteCountries,
      field: {
        kind: 'tags',
        name: 'items',
        label: 'Remote: open to these countries',
        max: 250,
        placeholder: 'US, then Enter',
        hint: 'Two-letter country codes (US, BD, GB). Type one, then press Enter.',
      },
    },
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
  {
    key: 'questions',
    label: 'Questions',
    group: 'Form & websites',
    text: "This job's own questions on the application form, after the usual fields.",
    list: {
      path: 'questions',
      read: (j) => j.questions,
      field: {
        kind: 'list',
        name: 'items',
        label: 'Questions',
        item: 'question',
        max: 20,
        emptyText: 'No extra questions: the form has only the usual fields.',
        fields: [
          {
            kind: 'text',
            name: 'label',
            label: 'Question',
            wide: true,
            placeholder: 'What is your notice period?',
          },
          {
            kind: 'text',
            name: 'key',
            label: 'Answer id',
            mono: true,
            placeholder: 'notice-period',
            hint: 'Lowercase letters, numbers and hyphens. The answer is saved under it: keep it when you reword the question.',
          },
          { kind: 'select', name: 'type', label: 'Answer type', options: QUESTION_TYPES },
          { kind: 'checkbox', name: 'required', label: 'Required' },
          {
            kind: 'number',
            name: 'maxLength',
            label: 'Longest answer (characters)',
            placeholder: '500',
            showIf: (q) => q.type === 'text' || q.type === 'textarea',
          },
          {
            kind: 'tags',
            name: 'options',
            label: 'Options',
            max: 30,
            wide: true,
            placeholder: 'Type an option, then Enter',
            hint: 'At least two. The answer is one (or, for checkboxes, some) of these.',
            showIf: (q) => CHOICE.includes(String(q.type)),
          },
        ],
      },
    },
  },
];

export const WEBSITES_TAB = { key: 'websites', label: 'Websites', group: 'Form & websites' as const };

export const tabByKey = (key: string | null) => TABS.find((t) => t.key === key);
