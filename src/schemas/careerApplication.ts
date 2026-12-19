// Rules from exprovia-core-backend src/validators/careerApplication.validator.ts
import { z } from 'zod';
import { toLeadQuery } from './lead';

export const APPLICATION_STATUS = [
  'new',
  'reviewing',
  'interview',
  'offer',
  'hired',
  'rejected',
  'withdrawn',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUS)[number];

const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(`${v}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v; // 2026-02-30 is no day
  });

/** The filter bar, read from the URL. A wrong or hand-edited value is dropped, not an error,
 *  except "to" before "from": that one the person must see and fix. */
export const applicationFilters = z
  .object({
    jobId: z.string().uuid().optional().catch(undefined),
    kind: z.literal('open').optional().catch(undefined),
    status: z.enum(APPLICATION_STATUS).optional().catch(undefined),
    assignedTo: z
      .union([z.literal('none'), z.string().uuid()])
      .optional()
      .catch(undefined),
    from: day.optional().catch(undefined),
    to: day.optional().catch(undefined),
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    message: '"To" must be on or after "From"',
    path: ['to'],
  });
export const APPLICATION_FILTERS = ['jobId', 'kind', 'status', 'assignedTo', 'from', 'to'];

/** What the API gets: the good filters only, with the days as moments in the person's own time zone */
export function toApplicationQuery(params: Record<string, unknown>): Record<string, unknown> {
  const rest = Object.fromEntries(Object.entries(params).filter(([k]) => !APPLICATION_FILTERS.includes(k)));
  const f = applicationFilters.safeParse(params);
  return { ...rest, ...(f.success ? toLeadQuery(f.data) : {}) };
}

const subject = z.string().trim().min(1, 'Fill this in').max(200, 'At most 200 characters');
const body = z.string().trim().min(1, 'Fill this in').max(10_000, 'At most 10000 characters');

/** The email as it goes out: no {{word}} may be left in it */
const filledIn = (v: string) => !/\{\{|\}\}/.test(v);
const LEFTOVER = 'Replace the {{…}} words before sending';
export const applicationEmailForm = z.object({
  subject: subject.refine(filledIn, LEFTOVER),
  body: body.refine(filledIn, LEFTOVER),
});
export type ApplicationEmailForm = z.infer<typeof applicationEmailForm>;

/** The words a template may use, and what each becomes */
export const TEMPLATE_WORDS = [
  ['firstName', 'Mina'],
  ['name', 'Mina Rahman'],
  ['job', 'the AI Engineer role'],
  ['reference', 'EXP-2026-00042'],
  ['site', 'Exprovia'],
] as const;
const WORD_RE = /\{\{\s*([a-zA-Z]+)\s*\}\}/g;
const knownWords = (v: string) =>
  [...v.matchAll(WORD_RE)].every(([, w]) => TEMPLATE_WORDS.some(([known]) => known === w)) &&
  filledIn(v.replace(WORD_RE, ''));
const WORDS = `Use only ${TEMPLATE_WORDS.map(([w]) => `{{${w}}}`).join(', ')}`;
export const emailTemplateForm = z.object({
  subject: subject.refine(knownWords, WORDS),
  body: body.refine(knownWords, WORDS),
});
export type EmailTemplateForm = z.infer<typeof emailTemplateForm>;

export const NOTE_MAX = 5000;

/** 120 KB, 2.4 MB */
export const fmtSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
