import type { FieldDef } from '@/schemas/serviceFields';

/**
 * The Work catalog, one tab each: written once here, picked on many projects in the Work editor.
 * Sizes and stages have an order of their own (↑ ↓); technologies and plugins are listed by name.
 */
export type CatalogKind = {
  key: 'technologies' | 'plugins' | 'stages' | 'sizes';
  label: string;
  /** "size" / "sizes" */
  noun: readonly [string, string];
  path: string;
  intro: string;
  reorder: boolean;
  fields: FieldDef[];
  /** how many projects (or plugins, for a stage) use it: deleting needs 0, except a stage */
  count: (row: CatalogRow) => number;
  /** the line under the name */
  line: (row: CatalogRow) => string;
};

export type CatalogRow = {
  id: string;
  slug: string;
  name: string;
  icon?: string | null;
  logoSrc?: string | null;
  layer?: string | null;
  stage?: string | null;
  note?: string | null;
  groupName?: string | null;
  workCount?: number;
  integrationCount?: number;
  [field: string]: unknown;
};

const name: FieldDef = { kind: 'text', name: 'name', label: 'Name' };
const slug: FieldDef = {
  kind: 'text',
  name: 'slug',
  label: 'Id (slug)',
  mono: true,
  hint: 'A stable id: lowercase letters, numbers and single hyphens.',
};
const logo: FieldDef = {
  kind: 'text',
  name: 'logoSrc',
  label: 'Logo link (optional)',
  mono: true,
  wide: true,
  placeholder: 'https://res.cloudinary.com/…/logo.svg',
  hint: 'An https:// link or a site path such as /images/logos/aws.svg. Empty: the first letter.',
};
const projects = (n = 0) => `${n} ${n === 1 ? 'project' : 'projects'}`;

export const CATALOG: CatalogKind[] = [
  {
    key: 'technologies',
    label: 'Technologies',
    noun: ['technology', 'technologies'],
    path: '/work-technologies',
    intro:
      'Platforms and tools (AWS, Next.js, React …). The text here is where a project starts when it picks one: what it is, why it was used and what it was compared with. Each project can change it in its Platforms & stack tab.',
    reorder: false,
    fields: [
      name,
      slug,
      logo,
      {
        kind: 'text',
        name: 'layer',
        label: 'Layer (optional)',
        placeholder: 'Platform, JavaScript library, CSS framework …',
      },
      { kind: 'textarea', name: 'summary', label: 'What it is (optional)', wide: true, rows: 2 },
      { kind: 'textarea', name: 'whyUsed', label: 'Why it was used (optional)', wide: true, rows: 3 },
      {
        kind: 'tags',
        name: 'alternatives',
        label: 'Compared with (optional)',
        max: 12,
        wide: true,
        placeholder: 'Shared hosting',
      },
      {
        kind: 'textarea',
        name: 'compareNote',
        label: 'Why it beats them (optional)',
        wide: true,
        rows: 2,
      },
    ],
    count: (r) => r.workCount ?? 0,
    line: (r) => [r.layer, projects(r.workCount)].filter(Boolean).join(' · '),
  },
  {
    key: 'plugins',
    label: 'Plugins',
    noun: ['plugin', 'plugins'],
    path: '/work-integrations',
    intro:
      'Plugins and integrations (AWIN, CookieYes …). The name, logo and note here are where a project starts when it picks one; each project writes its own title and line in its Plugins tab.',
    reorder: false,
    fields: [
      name,
      slug,
      logo,
      { kind: 'select', name: 'groupId', label: 'Stage', options: [], optional: true },
      {
        kind: 'textarea',
        name: 'note',
        label: 'What it does (optional)',
        wide: true,
        rows: 2,
        placeholder: 'Affiliate partner tracking and payouts.',
      },
    ],
    count: (r) => r.workCount ?? 0,
    line: (r) => [r.groupName ?? 'More tools', projects(r.workCount)].join(' · '),
  },
  {
    key: 'stages',
    label: 'Plugin stages',
    noun: ['stage', 'stages'],
    path: '/work-integration-groups',
    intro:
      'Ready-made cards for the plugins section. A project starts a card from one of these, then changes it as it likes: changing one here leaves the projects as they are.',
    reorder: true,
    fields: [
      { kind: 'text', name: 'stage', label: 'Stage (optional)', placeholder: 'Capture enquiries' },
      { kind: 'text', name: 'name', label: 'Name', placeholder: 'Forms & lead capture' },
      slug,
      { kind: 'icon', name: 'icon', label: 'Icon', optional: true },
      { kind: 'textarea', name: 'description', label: 'Description (optional)', wide: true, rows: 2 },
    ],
    count: () => 0,
    line: (r) =>
      [r.stage, `${r.integrationCount ?? 0} ${r.integrationCount === 1 ? 'plugin' : 'plugins'}`]
        .filter(Boolean)
        .join(' · '),
  },
];

export const catalogByKey = (key: string | null) => CATALOG.find((k) => k.key === key) ?? CATALOG[0]!;
