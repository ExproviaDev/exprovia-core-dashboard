import type { BlockType, CaseStudyBlockInput } from '@/schemas/caseStudy';
import { fromApi, toApi, type FieldDef } from '@/schemas/serviceFields';
import type { ApiPhase } from '../../types';

/*
 * The roadmap form keeps the API's shape (phases → sections → blocks), so an error such as
 * "phases.1.sections.0.blocks.2.rows.0" lands under the right input without any mapping.
 * Most block types are plain field lists (drawn by FieldsEditor); the table, the architecture flow and
 * the distribution bar have their own inputs.
 */

type Values = Record<string, unknown>;

export const MAX_PHASES = 10;
export const MAX_SECTIONS = 15;
export const MAX_BLOCKS = 20;
const MAX_ITEMS = 30;
export const MAX_CELLS = 8;

export const TYPE_LABEL: Record<BlockType, string> = {
  facts: 'Facts',
  table: 'Table',
  workflow: 'Workflow',
  comparison: 'Before / after',
  timeline: 'Timeline',
  paragraph: 'Paragraph',
  riskMatrix: 'Risk matrix',
  decisions: 'Decisions',
  architecture: 'Architecture',
  disclosure: 'Open / close box',
  chatWireframe: 'Chat wireframe',
  chatDemo: 'Chat demo',
  adminPreview: 'Admin preview',
  video: 'Video',
  metrics: 'Results',
  distribution: 'Distribution bar',
  cta: 'Contact box',
};

export const TYPE_HINT: Record<BlockType, string> = {
  facts: 'Label and detail pairs, as a list or as cards.',
  table: 'A grid with named columns. Some columns can show as coloured badges.',
  workflow: 'Numbered steps under one label.',
  comparison: 'Before and after, side by side, as steps.',
  timeline: 'Milestones in order, each with an optional date.',
  paragraph: 'Plain running text.',
  riskMatrix: 'Risks on a likelihood × impact grid, with a register under it.',
  decisions: 'Key decisions: the problem, the options, the approach, why, and the trade-offs.',
  architecture: 'Layers from top to bottom. A layer can split into 1 to 4 parallel paths.',
  disclosure: 'A closed box that opens on click, with workflows and text inside.',
  chatWireframe: 'A drawing of the chat screen, with notes beside it.',
  chatDemo: 'A clickable chat: questions, answers, sources and steps.',
  adminPreview: 'A mock admin screen: panels of status lines.',
  video: 'A video with a poster picture.',
  metrics: 'All the results from the Results tab. No fields here.',
  distribution: 'One bar split into 1 to 4 parts by value.',
  cta: 'The contact box. Only in the last section of the last phase. No fields here.',
};

/** Notes for the two blocks without fields */
export const NO_FIELDS_NOTE: Partial<Record<BlockType, string>> = {
  metrics: 'This block shows every result from the Results tab, in that order. Change them there.',
  cta: 'This block shows the website’s contact box. It must be the last section of the last phase.',
};

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'].map((v) => ({ value: v, label: v }));
const LIKELIHOODS = SEVERITIES.slice(0, 3);

const t = (name: string, label: string, more: Partial<FieldDef> = {}) =>
  ({ kind: 'text', name, label, ...more }) as FieldDef;
const area = (name: string, label: string, rows = 3, more: Partial<FieldDef> = {}) =>
  ({ kind: 'textarea', name, label, rows, wide: true, ...more }) as FieldDef;
const stepsList = (label = 'Steps', item = 'step'): FieldDef => ({
  kind: 'list',
  name: 'steps',
  label,
  item,
  max: MAX_ITEMS,
  strings: () => true,
  fields: [{ kind: 'textarea', name: 'text', label: 'Step', rows: 2, wide: true }],
});
const list = (name: string, label: string, item: string, fields: FieldDef[], max = MAX_ITEMS): FieldDef => ({
  kind: 'list',
  name,
  label,
  item,
  max,
  fields,
});

/** Architecture: the two kinds of layer */
export const NODE_FIELDS: FieldDef[] = [
  t('title', 'Title', { wide: true }),
  area('detail', 'Detail (optional)', 2),
  { kind: 'tags', name: 'tags', label: 'Tags (optional)', max: MAX_ITEMS, wide: true },
];
export const BRANCH_FIELDS: FieldDef[] = [
  list(
    'items',
    'Parallel paths',
    'path',
    [
      t('title', 'Title', { wide: true }),
      area('detail', 'Detail (optional)', 2),
      stepsList('Steps (optional)'),
    ],
    4,
  ),
];

/** The inputs of each block type; table and architecture add their own (see their components) */
export const BLOCK_FIELDS: Record<BlockType, FieldDef[]> = {
  facts: [
    {
      kind: 'select',
      name: 'layout',
      label: 'Layout',
      optional: true,
      options: [
        { value: 'list', label: 'List' },
        { value: 'cards', label: 'Cards' },
      ],
      hint: 'None: a list.',
    },
    list('items', 'Facts', 'fact', [t('label', 'Label'), area('detail', 'Detail', 2)]),
  ],
  table: [t('caption', 'Caption', { wide: true, hint: 'A short title above the table.' })],
  workflow: [t('label', 'Label', { wide: true }), stepsList()],
  comparison: [
    {
      kind: 'group',
      name: 'before',
      label: 'Before',
      fields: [t('label', 'Label', { wide: true }), stepsList()],
    },
    {
      kind: 'group',
      name: 'after',
      label: 'After',
      fields: [t('label', 'Label', { wide: true }), stepsList()],
    },
  ],
  timeline: [
    list('items', 'Milestones', 'milestone', [
      t('when', 'When (optional)', { placeholder: 'Week 1' }),
      t('title', 'Title'),
      area('detail', 'Detail', 2),
    ]),
  ],
  paragraph: [area('text', 'Text', 5)],
  riskMatrix: [
    t('matrixCaption', 'Grid caption (optional)'),
    t('registerCaption', 'Register caption (optional)'),
    list('risks', 'Risks', 'risk', [
      t('name', 'Name', { wide: true }),
      {
        kind: 'select',
        name: 'likelihood',
        label: 'Likelihood',
        options: LIKELIHOODS,
        hint: 'Low, Medium or High.',
      },
      { kind: 'select', name: 'impact', label: 'Impact', options: SEVERITIES },
      { kind: 'select', name: 'severity', label: 'Severity', options: SEVERITIES },
      area('mitigation', 'Mitigation', 2),
      area('recovery', 'Recovery', 2),
    ]),
  ],
  decisions: [
    list('items', 'Decisions', 'decision', [
      t('title', 'Title', { wide: true }),
      area('problem', 'Problem', 2),
      area('options', 'Options', 2),
      area('approach', 'Approach', 2),
      area('rationale', 'Why', 2),
      area('tradeoffs', 'Trade-offs', 2),
    ]),
  ],
  architecture: [t('caption', 'Caption (optional)', { wide: true })],
  disclosure: [
    t('summary', 'Button text', { wide: true, hint: 'What the closed box says, e.g. “See the workflows”.' }),
    list('workflows', 'Workflows (optional)', 'workflow', [t('label', 'Label', { wide: true }), stepsList()]),
    area('text', 'Text (optional)', 4),
  ],
  chatWireframe: [
    t('caption', 'Caption (optional)', { wide: true }),
    t('assistantName', 'Assistant name'),
    t('assistantStatus', 'Status line (optional)', { placeholder: 'Online' }),
    area('greeting', 'Greeting', 3),
    { kind: 'tags', name: 'shortcuts', label: 'Shortcut buttons (optional)', max: MAX_ITEMS, wide: true },
    t('placeholder', 'Input placeholder (optional)', { wide: true }),
    list('notes', 'Notes (optional)', 'note', [
      t('title', 'Title', { wide: true }),
      area('detail', 'Detail', 2),
    ]),
  ],
  chatDemo: [
    t('title', 'Title'),
    t('badge', 'Badge (optional)', { placeholder: 'Live demo' }),
    t('assistantName', 'Assistant name'),
    list('scenarios', 'Scenarios', 'scenario', [
      t('name', 'Tab name'),
      t('title', 'Title'),
      area('question', 'Question', 2),
      area('answer', 'Answer', 4),
      area('source', 'Source', 2),
      stepsList(),
    ]),
  ],
  adminPreview: [
    t('caption', 'Caption', { wide: true }),
    list('panels', 'Panels', 'panel', [
      t('title', 'Title', { wide: true }),
      list('items', 'Status lines', 'status line', [t('label', 'Label'), t('status', 'Status')]),
    ]),
  ],
  video: [
    t('src', 'Video link', {
      wide: true,
      mono: true,
      placeholder: 'https://res.cloudinary.com/…/demo.mp4',
      hint: 'Cloudinary link দিন (https://…). A site path like /videos/demo.mp4 works too.',
    }),
    t('poster', 'Poster picture link', {
      wide: true,
      mono: true,
      placeholder: 'https://res.cloudinary.com/…/poster.webp',
      hint: 'Shown before the video plays. Cloudinary link দিন.',
    }),
    t('label', 'Label', { wide: true }),
    t('caption', 'Caption (optional)', { wide: true }),
    area('description', 'Description (optional)', 3),
  ],
  metrics: [],
  distribution: [
    t('caption', 'Caption', { wide: true }),
    list(
      'segments',
      'Segments',
      'segment',
      [{ kind: 'number', name: 'value', label: 'Value', placeholder: '40' }, t('label', 'Label')],
      4,
    ),
  ],
  cta: [],
};

// ───────── Form values ─────────

export type TableForm = { columns: string[]; rows: string[][]; badges: boolean[] };
export type FlowItemForm = Values & { kind: 'node' | 'branches' };
export type BlockForm = Values & { type: BlockType };
export type SectionForm = {
  anchor: string;
  navLabel: string;
  title: string;
  intro: string;
  aliases: string[];
  blocks: BlockForm[];
};
export type PhaseForm = {
  title: string;
  summary: string;
  imageUrl: string;
  imageAlt: string;
  sections: SectionForm[];
};
export type RoadmapForm = { phases: PhaseForm[] };

const flowItemForm = (x: Values): FlowItemForm =>
  x.kind === 'branches'
    ? { kind: 'branches', ...fromApi(BRANCH_FIELDS, x) }
    : { kind: 'node', ...fromApi(NODE_FIELDS, x) };

export const newFlowItem = (kind: 'node' | 'branches'): FlowItemForm =>
  kind === 'node' ? flowItemForm({ kind }) : flowItemForm({ kind, items: [{ title: '' }, { title: '' }] });

function blockForm(b: Values & { type: BlockType }): BlockForm {
  const out: BlockForm = { type: b.type, ...fromApi(BLOCK_FIELDS[b.type], b) };
  if (b.type === 'table') {
    const columns = Array.isArray(b.columns) ? (b.columns as string[]) : ['', ''];
    const badge = (Array.isArray(b.badgeColumns) ? b.badgeColumns : []) as string[];
    Object.assign(out, {
      columns,
      rows: Array.isArray(b.rows) ? b.rows : [columns.map(() => '')],
      badges: columns.map((c) => badge.includes(c)),
    } satisfies TableForm);
  }
  if (b.type === 'architecture')
    out.flow = (Array.isArray(b.flow) ? (b.flow as Values[]) : []).map(flowItemForm);
  return out;
}

/** An empty block for "+ Add block" */
export const newBlock = (type: BlockType) => blockForm({ type });

export const newSection = (): SectionForm => ({
  anchor: '',
  navLabel: '',
  title: '',
  intro: '',
  aliases: [],
  blocks: [],
});
export const newPhase = (): PhaseForm => ({
  title: '',
  summary: '',
  imageUrl: '',
  imageAlt: '',
  sections: [newSection()],
});

/** GET /admin/case-studies/:id phases → the form */
export function roadmapForm(phases: ApiPhase[]): RoadmapForm {
  return {
    phases: phases.map((p) => ({
      title: p.title,
      summary: p.summary ?? '',
      imageUrl: p.imageUrl ?? '',
      imageAlt: p.imageAlt ?? '',
      sections: p.sections.map((s) => ({
        anchor: s.anchor,
        navLabel: s.navLabel,
        title: s.title,
        intro: s.intro ?? '',
        aliases: s.aliases,
        blocks: s.blocks.map((b) => blockForm(b as unknown as Values & { type: BlockType })),
      })),
    })),
  };
}

/** One block → the body PUT /roadmap takes: only its type's fields; '' = not given */
export function blockBody(f: BlockForm): CaseStudyBlockInput {
  const out: Values = { type: f.type, ...toApi(BLOCK_FIELDS[f.type], f) };
  switch (f.type) {
    case 'table': {
      const { columns, rows, badges } = f as unknown as TableForm;
      Object.assign(out, { columns, rows, badgeColumns: columns.filter((_, i) => badges[i]) });
      break;
    }
    case 'architecture':
      out.flow = ((f.flow ?? []) as FlowItemForm[]).map((x) => ({
        kind: x.kind,
        ...toApi(x.kind === 'node' ? NODE_FIELDS : BRANCH_FIELDS, x),
      }));
      break;
    case 'comparison':
      // an empty side is still a side: "Fill this in" under its label, not "expected object"
      for (const side of ['before', 'after']) out[side] ??= { label: '', steps: [] };
      break;
  }
  return out as CaseStudyBlockInput;
}

export function roadmapBody(v: RoadmapForm) {
  return {
    phases: v.phases.map((p) => ({
      title: p.title,
      summary: p.summary,
      imageUrl: p.imageUrl,
      imageAlt: p.imageAlt,
      sections: p.sections.map((s) => ({
        anchor: s.anchor,
        navLabel: s.navLabel,
        title: s.title,
        intro: s.intro,
        aliases: s.aliases,
        blocks: s.blocks.map(blockBody),
      })),
    })),
  };
}

// ───────── Friendly error paths ─────────

const FIELD_LABEL: Record<string, string> = {
  title: 'Title',
  summary: 'Summary',
  imageUrl: 'Picture link',
  imageAlt: 'Picture alt text',
  anchor: 'Anchor',
  navLabel: 'Menu label',
  intro: 'Intro',
  aliases: 'Old anchors',
  sections: 'Sections',
  blocks: 'Blocks',
};

/** "phases.1.sections.0.blocks.2.rows.0" → "Phase 2 › Risks › Table (block 3)" */
export function friendlyPath(path: string, v: RoadmapForm) {
  const p = path.split('.');
  if (p[0] !== 'phases' || p.length < 2) return 'Roadmap';
  const pi = Number(p[1]);
  const out = [`Phase ${pi + 1}`];
  const phase = v.phases[pi];
  if (p[2] !== 'sections' || p.length < 4) {
    if (p[2]) out.push(FIELD_LABEL[p[2]] ?? p[2]);
    return out.join(' › ');
  }
  const si = Number(p[3]);
  const s = phase?.sections[si];
  out.push(s?.navLabel.trim() || s?.title.trim() || `Section ${si + 1}`);
  if (p[4] !== 'blocks' || p.length < 6) {
    if (p[4]) out.push(FIELD_LABEL[p[4]] ?? p[4]);
    return out.join(' › ');
  }
  const bi = Number(p[5]);
  const b = s?.blocks[bi];
  out.push(`${b ? TYPE_LABEL[b.type] : 'Block'} (block ${bi + 1})`);
  // the box inside the block, in plain words: "risks.0.likelihood" → "risks 1 › likelihood",
  // "matrixCaption" → "matrix caption", a table's "rows.1.2" → "row 2 › cell 3"
  const rest = p.slice(6);
  if (rest[0] === 'rows' && rest.length === 3)
    return [...out, `row ${Number(rest[1]) + 1}`, `cell ${Number(rest[2]) + 1}`].join(' › ');
  const inner = rest.reduce<string[]>((acc, x) => {
    if (/^\d+$/.test(x) && acc.length) acc[acc.length - 1] += ` ${Number(x) + 1}`;
    else acc.push(x.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase());
    return acc;
  }, []);
  return [...out, ...inner].join(' › ');
}
