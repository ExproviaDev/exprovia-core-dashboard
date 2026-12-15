import { z } from 'zod';
import type { FieldDef } from './serviceFields';

/*
 * A service category page's Overview (PUT /admin/service-categories/:id/overview), a copy of the backend's
 * categoryOverviewSchema: a title, accent words and four lists. Without a title the website shows no
 * Overview, so anything else needs one; all empty turns it off.
 */

const text = (max: number) => z.string().trim().min(1, 'Write something here').max(max);
const blank = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);
const item = z.object({ title: text(150), text: text(1000) });

export const categoryOverview = z
  .object({
    title: z.preprocess(blank, text(255).nullable().default(null)),
    accent: z.preprocess(blank, text(255).nullable().default(null)),
    intro: z.array(text(2000)).max(6, 'At most 6 paragraphs').default([]),
    fit: z.array(text(255)).max(10, 'At most 10 points').default([]),
    benefits: z.array(item).max(8, 'At most 8 benefits').default([]),
    steps: z.array(item).max(8, 'At most 8 steps').default([]),
  })
  .superRefine((v, ctx) => {
    const more = v.accent || v.intro.length || v.fit.length || v.benefits.length || v.steps.length;
    if (more && !v.title)
      ctx.addIssue({
        code: 'custom',
        path: ['title'],
        message: 'Give the Overview a title: without one the page does not show it',
      });
  });
export type CategoryOverviewInput = z.input<typeof categoryOverview>;

/** The Overview editor's fields (drawn by FieldsEditor); the form keeps the API's shape */
export const overviewFields: FieldDef[] = [
  {
    kind: 'text',
    name: 'title',
    label: 'Title',
    hint: 'The big heading of the Overview, e.g. "AI agents and automation". Without it the page shows no Overview.',
  },
  {
    kind: 'text',
    name: 'accent',
    label: 'Accent words (optional)',
    hint: 'Shown after the title in the accent color, e.g. "for real work".',
  },
  {
    kind: 'list',
    name: 'intro',
    label: 'Paragraphs',
    item: 'Paragraph',
    max: 6,
    strings: () => true,
    fields: [{ kind: 'textarea', name: 'text', label: 'Text', rows: 3, wide: true }],
  },
  {
    kind: 'list',
    name: 'fit',
    label: 'Right for you if',
    item: 'Point',
    max: 10,
    strings: () => true,
    fields: [{ kind: 'text', name: 'text', label: 'Point', wide: true }],
  },
  {
    kind: 'list',
    name: 'benefits',
    label: 'Benefits',
    item: 'Benefit',
    max: 8,
    fields: [
      { kind: 'text', name: 'title', label: 'Title', wide: true },
      { kind: 'textarea', name: 'text', label: 'Text', rows: 2, wide: true },
    ],
  },
  {
    kind: 'list',
    name: 'steps',
    label: 'How a project runs',
    item: 'Step',
    max: 8,
    fields: [
      { kind: 'text', name: 'title', label: 'Title', wide: true },
      { kind: 'textarea', name: 'text', label: 'Text', rows: 2, wide: true },
    ],
  },
];

/**
 * An error path from the API or the schema → the form input under it. Paragraphs and points are plain
 * strings in the API but { text } in the form: "intro.2" → "intro.2.text".
 */
export const overviewFormPath = (path: string) => (/^(intro|fit)\.\d+$/.test(path) ? `${path}.text` : path);
