import { describe, expect, it } from 'vitest';
import {
  blockBody,
  friendlyPath,
  newBlock,
  roadmapBody,
  roadmapForm,
} from '@/app/(app)/case-studies/editor/roadmap/blocks';
import type { ApiPhase } from '@/app/(app)/case-studies/types';
import {
  BLOCK_TYPES,
  metricsSchema,
  patchCaseStudySchema,
  roadmapSchema,
  workHasLivePage,
  workOptions,
} from './caseStudy';

// The same samples as exprovia-core-backend test/case-studies.test.ts
const ALL_BLOCKS = [
  { type: 'facts', layout: 'cards', items: [{ label: 'Who', detail: 'Support agents' }] },
  {
    type: 'table',
    caption: 'Priorities',
    columns: ['Item', 'Priority', 'Status'],
    rows: [
      ['Order lookup', 'P0', 'Passed'],
      ['Refunds', 'P1', 'Pending'],
    ],
    badgeColumns: ['Priority'],
  },
  { type: 'workflow', label: 'How a question moves', steps: ['Ask', 'Check', 'Answer'] },
  {
    type: 'comparison',
    before: { label: 'Today', steps: ['Email', 'Wait'] },
    after: { label: 'Pilot', steps: ['Chat', 'Done'] },
  },
  {
    type: 'timeline',
    items: [
      { when: 'Weeks 1–2', title: 'Discovery', detail: 'Interviews' },
      { when: null, title: 'Build', detail: 'The first slice' },
    ],
  },
  { type: 'paragraph', text: 'Plain text, no HTML.' },
  {
    type: 'riskMatrix',
    matrixCaption: null,
    registerCaption: 'Register',
    risks: [
      {
        name: 'Wrong answer',
        likelihood: 'Medium',
        impact: 'Critical',
        severity: 'High',
        mitigation: 'Cite sources',
        recovery: 'Hand to a human',
      },
    ],
  },
  {
    type: 'decisions',
    items: [
      {
        title: 'Hosted model',
        problem: 'Speed',
        options: 'Self-host or API',
        approach: 'API',
        rationale: 'Faster to ship',
        tradeoffs: 'Vendor lock-in',
      },
    ],
  },
  {
    type: 'architecture',
    caption: null,
    flow: [
      { kind: 'node', title: 'Website', detail: null, tags: ['Next.js'] },
      {
        kind: 'branches',
        items: [
          { title: 'Orders', detail: 'Woo API', steps: ['Verify', 'Look up'] },
          { title: 'Policies', detail: null, steps: [] },
        ],
      },
      { kind: 'node', title: 'Model', detail: 'LLM', tags: [] },
    ],
  },
  {
    type: 'disclosure',
    summary: 'More detail',
    workflows: [{ label: 'Escalation', steps: ['Flag', 'Assign'] }],
    text: null,
  },
  {
    type: 'chatWireframe',
    caption: 'Wireframe',
    assistantName: 'Vel',
    assistantStatus: null,
    greeting: 'Hi! How can I help?',
    shortcuts: ['Track my order'],
    placeholder: null,
    notes: [{ title: 'Tone', detail: 'Friendly' }],
  },
  {
    type: 'chatDemo',
    title: 'Try it',
    badge: null,
    assistantName: 'Vel',
    scenarios: [
      {
        name: 'Order',
        title: 'Order lookup',
        question: 'Where is my order?',
        answer: 'It ships today.',
        source: 'Orders API',
        steps: ['Verify email', 'Look up'],
      },
    ],
  },
  {
    type: 'adminPreview',
    caption: 'Admin screen',
    panels: [
      {
        title: 'Sources',
        items: [
          { label: 'FAQ', status: 'Synced' },
          { label: 'Orders', status: 'Live' },
        ],
      },
    ],
  },
  {
    type: 'video',
    src: '/videos/demo.mp4',
    poster: 'https://res.cloudinary.com/demo/image/upload/poster.webp',
    label: 'A demo',
    caption: null,
    description: 'Text for the video',
  },
  { type: 'metrics' },
  {
    type: 'distribution',
    caption: 'Outcomes',
    segments: [
      { value: 62, label: 'Answered' },
      { value: 38.5, label: 'Handed over' },
    ],
  },
  { type: 'cta' },
];

const section = (anchor: string, blocks: unknown[], extra: Record<string, unknown> = {}) => ({
  anchor,
  navLabel: anchor,
  title: `Section ${anchor}`,
  intro: null,
  aliases: [],
  isDemoTarget: false,
  blocks,
  ...extra,
});

/** Two phases, three sections; the 17 blocks spread over them, the contact block last */
const ROADMAP = {
  phases: [
    {
      title: 'Discovery',
      summary: 'What we learned',
      sections: [
        section('overview', ALL_BLOCKS.slice(0, 6), { aliases: ['summary'] }),
        section('demo', ALL_BLOCKS.slice(6, 12), { isDemoTarget: true, intro: 'Try it out' }),
      ],
    },
    { title: 'Delivery', summary: null, sections: [section('results', ALL_BLOCKS.slice(12))] },
  ],
};

const issues = (v: unknown) =>
  roadmapSchema.safeParse(v).error?.issues.map((i) => `${i.path.join('.')}: ${i.message}`) ?? [];
const withBlock = (block: unknown) => ({
  phases: [{ title: 'P', summary: null, sections: [section('only', [block])] }],
});

describe('roadmapSchema (a copy of the backend rules)', () => {
  it('takes all 17 block types over 2 phases and 3 sections', () => {
    expect(BLOCK_TYPES).toHaveLength(17);
    expect(new Set(ALL_BLOCKS.map((b) => b.type))).toEqual(new Set(BLOCK_TYPES));
    expect(issues(ROADMAP)).toEqual([]);
  });

  it.each<[string, unknown, string]>([
    [
      'the same anchor twice',
      { phases: [{ title: 'P', sections: [section('same', []), section('same', [])] }] },
      'phases.0.sections.1.anchor: The anchor “same” is used twice on this page',
    ],
    [
      'an alias that is another section’s anchor',
      { phases: [{ title: 'P', sections: [section('a', []), section('b', [], { aliases: ['a'] })] }] },
      'phases.0.sections.1.aliases.0: The anchor “a” is used twice on this page',
    ],
    [
      'two demo sections',
      {
        phases: [
          {
            title: 'P',
            sections: [section('a', [], { isDemoTarget: true }), section('b', [], { isDemoTarget: true })],
          },
        ],
      },
      'phases.0.sections.1.isDemoTarget: Only one section can hold the interactive demo',
    ],
    [
      'a table row with too few cells',
      withBlock({
        type: 'table',
        caption: 'T',
        columns: ['A', 'B', 'C'],
        rows: [['1', '2']],
        badgeColumns: [],
      }),
      'phases.0.sections.0.blocks.0.rows.0: Every row needs 3 cells, one per column',
    ],
    [
      'an unknown badge column',
      withBlock({
        type: 'table',
        caption: 'T',
        columns: ['A', 'B'],
        rows: [['1', '2']],
        badgeColumns: ['Z'],
      }),
      'phases.0.sections.0.blocks.0.badgeColumns.0: “Z” is not a column',
    ],
    [
      'five parallel paths',
      withBlock({
        type: 'architecture',
        flow: [{ kind: 'branches', items: [1, 2, 3, 4, 5].map((n) => ({ title: `B${n}` })) }],
      }),
      'phases.0.sections.0.blocks.0.flow.0.items: At most 4 parallel paths',
    ],
    [
      'five segments',
      withBlock({
        type: 'distribution',
        caption: 'D',
        segments: [1, 2, 3, 4, 5].map((n) => ({ value: n, label: `S${n}` })),
      }),
      'phases.0.sections.0.blocks.0.segments: At most 4 segments',
    ],
    [
      'a segment of 0',
      withBlock({ type: 'distribution', caption: 'D', segments: [{ value: '0', label: 'S' }] }),
      'phases.0.sections.0.blocks.0.segments.0.value: Use a number above 0',
    ],
    [
      'a Critical likelihood',
      withBlock({
        type: 'riskMatrix',
        risks: [
          {
            name: 'R',
            likelihood: 'Critical',
            impact: 'High',
            severity: 'High',
            mitigation: 'M',
            recovery: 'R',
          },
        ],
      }),
      'phases.0.sections.0.blocks.0.risks.0.likelihood: Likelihood is Low, Medium or High (not Critical)',
    ],
    [
      'the contact block in a middle section',
      { phases: [{ title: 'P', sections: [section('a', [{ type: 'cta' }]), section('b', [])] }] },
      'phases.0.sections.0.blocks.0: The contact block goes in the last section of the last phase',
    ],
    [
      'a javascript: link',
      withBlock({ type: 'video', src: 'javascript:alert(1)', poster: '/p.webp', label: 'V' }),
      'phases.0.sections.0.blocks.0.src: Use a site path like /images/x.webp or an https:// link (Cloudinary)',
    ],
    [
      'a //host link',
      withBlock({ type: 'video', src: '/v.mp4', poster: '//evil.example/p.webp', label: 'V' }),
      'phases.0.sections.0.blocks.0.poster: Use a site path like /images/x.webp or an https:// link (Cloudinary)',
    ],
    [
      '11 phases',
      { phases: Array.from({ length: 11 }, (_, i) => ({ title: 'P', sections: [section(`s${i}`, [])] })) },
      'phases: At most 10 phases',
    ],
  ])('%s', (_name, body, message) => {
    expect(issues(body)).toContain(message);
  });

  it('blank optional text becomes null', () => {
    const out = roadmapSchema.parse(
      withBlock({ type: 'timeline', items: [{ when: '  ', title: 'T', detail: 'D' }] }),
    );
    expect(out.phases[0]!.sections[0]!.blocks[0]).toEqual({
      type: 'timeline',
      items: [{ when: null, title: 'T', detail: 'D' }],
    });
  });
});

describe('the other tabs', () => {
  it('a cover is a site path or an https:// link; empty clears it', () => {
    const cover = (coverUrl: string) => patchCaseStudySchema.safeParse({ coverUrl });
    expect(cover('https://res.cloudinary.com/x/a.webp').success).toBe(true);
    expect(cover('/images/a.webp').success).toBe(true);
    expect(cover('').data).toEqual({ coverUrl: null });
    for (const bad of ['javascript:alert(1)', 'http://x.com/a.png', '//x.com/a.png'])
      expect(cover(bad).success).toBe(false);
  });

  it('at most 12 results', () => {
    const items = Array.from({ length: 13 }, (_, i) => ({ value: `${i}`, label: 'L' }));
    expect(metricsSchema.safeParse({ items }).success).toBe(false);
  });
});

describe('the roadmap form', () => {
  it('API → form → API gives back the same roadmap, for all 17 block types', () => {
    const form = roadmapForm(ROADMAP.phases as unknown as ApiPhase[]);
    expect(roadmapSchema.parse(roadmapBody(form))).toEqual(roadmapSchema.parse(ROADMAP));
  });

  it('badge columns follow the ticked columns, renamed or not', () => {
    const form = roadmapForm(ROADMAP.phases as unknown as ApiPhase[]);
    const table = form.phases[0]!.sections[0]!.blocks[1]!;
    expect(table.badges).toEqual([false, true, false]);
    (table.columns as string[])[1] = 'Urgency';
    expect(blockBody(table)).toMatchObject({ badgeColumns: ['Urgency'] });
  });

  it('a new block of each type has the fields its type needs, and an empty one is caught', () => {
    for (const t of BLOCK_TYPES) {
      const body = blockBody(newBlock(t));
      expect(body.type).toBe(t);
      const ok = ['metrics', 'cta'].includes(t);
      expect(issues(withBlock(body)).length === 0, t).toBe(ok);
    }
  });

  it('an empty before/after side is still an object, so the message sits under its label', () => {
    const msgs = issues(withBlock(blockBody(newBlock('comparison'))));
    expect(msgs).toContain('phases.0.sections.0.blocks.0.before.label: Fill this in');
  });

  it('names an error by its place: phase, section, block', () => {
    const form = roadmapForm(ROADMAP.phases as unknown as ApiPhase[]);
    expect(friendlyPath('phases.0.sections.0.blocks.1.rows.0', form)).toBe(
      'Phase 1 › overview › Table (block 2) › rows 1',
    );
    expect(friendlyPath('phases.0.sections.1.blocks.0.risks.0.likelihood', form)).toBe(
      'Phase 1 › demo › Risk matrix (block 1) › risks 1 › likelihood',
    );
    expect(friendlyPath('phases.0.sections.0.blocks.1.rows.1.2', form)).toBe(
      'Phase 1 › overview › Table (block 2) › row 2 › cell 3',
    );
    expect(friendlyPath('phases.1.title', form)).toBe('Phase 2 › Title');
    expect(friendlyPath('phases.1.sections.0.anchor', form)).toBe('Phase 2 › results › Anchor');
  });
});

describe('Project (Work item) select', () => {
  const work = (client: string, over: Partial<Parameters<typeof workHasLivePage>[0]> = {}) => ({
    id: client,
    client,
    headline: `${client} project`,
    status: 'published',
    hasPage: true,
    pagePublished: true,
    ...over,
  });

  it('a Work item is linked only with a live page: published, page on, page published', () => {
    expect(workHasLivePage(work('A'))).toBe(true);
    expect(workHasLivePage(work('A', { pagePublished: false }))).toBe(false);
    expect(workHasLivePage(work('A', { hasPage: false }))).toBe(false);
    expect(workHasLivePage(work('A', { status: 'draft' }))).toBe(false);
  });

  it('marks the others "not linked" and lists live pages first', () => {
    const opts = workOptions([
      work('Zeta'),
      work('Alpha', { pagePublished: false }),
      work('Beta'),
      work('Gamma', { status: 'draft' }),
    ]);
    expect(opts.map((o) => o.label)).toEqual([
      'Beta: Beta project',
      'Zeta: Zeta project',
      'Alpha: Alpha project (no live page, not linked)',
      'Gamma: Gamma project (no live page, not linked)',
    ]);
    expect(opts[0]).toEqual({ value: 'Beta', label: 'Beta: Beta project' });
  });
});
