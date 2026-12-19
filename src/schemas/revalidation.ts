// Rules from exprovia-core-backend src/routes/admin/revalidation.route.ts (revalTag, tags 1–50)
import { z } from 'zod';

/** One per line; blank lines and spaces around a line are ignored */
export const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

/** The website's cache tags (its contentService.ts), shown as a hint */
export const KNOWN_TAGS = [
  'bootstrap',
  'services',
  'service-categories',
  'service-pages',
  'service-page:<slug>',
  'case-studies',
  'solution-groups',
  'solution-pages',
  'solution-page:<slug>',
  'insights',
  'insight:<slug>',
  'insight-categories',
  'reviews',
  'careers',
  'career-jobs',
  'career-job:<slug>',
];

const TAG_RE = /^[a-z0-9][a-z0-9:_-]{0,255}$/;

export const revalidateForm = z.object({
  siteId: z.string().uuid('Pick a website'),
  tags: z
    .string()
    .refine(
      (s) => lines(s).every((t) => TAG_RE.test(t)),
      'Use lowercase letters, numbers, - or : on each line, e.g. service-page:ai-chatbots',
    )
    .refine((s) => lines(s).length <= 50, 'At most 50 tags at once'),
});
export type RevalidateForm = z.infer<typeof revalidateForm>;

/** Empty = every tag, the whole website (the backend's default) */
export const toTags = (s: string) => (lines(s).length ? { tags: [...new Set(lines(s))] } : {});
