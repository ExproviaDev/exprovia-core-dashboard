// Rules from exprovia-core-backend src/routes/admin/revalidation.route.ts (revalPath, paths 1–200)
import { z } from 'zod';

/** One path per line; blank lines and spaces around a path are ignored */
export const lines = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

export const revalidateForm = z.object({
  siteId: z.string().uuid('Pick a website'),
  paths: z
    .string()
    .refine(
      (s) => lines(s).every((p) => p === '*' || p.startsWith('/')),
      'Every line must start with / (or be just * for the whole website)',
    )
    .refine((s) => lines(s).every((p) => p.length <= 300), 'A path can be at most 300 characters')
    .refine((s) => lines(s).length <= 200, 'At most 200 paths at once'),
});
export type RevalidateForm = z.infer<typeof revalidateForm>;

/** Empty = the whole website (the backend's default is ["*"]) */
export const toPaths = (s: string) => (lines(s).length ? { paths: [...new Set(lines(s))] } : {});
