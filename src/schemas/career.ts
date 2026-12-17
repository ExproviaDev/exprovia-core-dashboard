// Rules from exprovia-core-backend src/validators/career.validator.ts
import { z } from 'zod';

const careerSlug = z
  .string()
  .trim()
  .min(2, 'Needs at least 2 characters')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

/** Add a department, or change one */
export const departmentForm = z.object({
  label: z.string().trim().min(1, 'Fill this in').max(120, 'At most 120 characters'),
  slug: careerSlug.max(100, 'At most 100 characters'),
  tone: z.enum(['p', 's', 't']),
});
export type DepartmentForm = z.infer<typeof departmentForm>;

/** Start a job: the rest is written in the editor */
export const newJobForm = z.object({
  title: z.string().trim().min(1, 'Enter the job title').max(200, 'At most 200 characters'),
  slug: careerSlug.max(160, 'At most 160 characters'),
  departmentId: z.string().min(1, 'Pick a department'),
});
export type NewJobForm = z.infer<typeof newJobForm>;

/** A question key: what the website sends the answer under */
export const QUESTION_KEY_RE = /^[a-z][a-z0-9-]{0,59}$/;

/** "What is your notice period?" → "what-is-your-notice-period" (at most 60, starts with a letter) */
export const questionKeyFrom = (label: string) => {
  const key = label
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '');
  return /^[a-z]/.test(key) ? key : `q-${key}`.slice(0, 60).replace(/-+$/, '');
};

/** A day that really exists, YYYY-MM-DD */
export const isRealDay = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = new Date(Date.UTC(y, mo - 1, d));
  return day.getUTCFullYear() === y && day.getUTCMonth() === mo - 1 && day.getUTCDate() === d;
};

/** How many days until a job closes (UTC); negative = closed that many days ago */
export const daysUntil = (closesAt: string, today = new Date().toISOString().slice(0, 10)) =>
  Math.round((Date.parse(`${closesAt}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
