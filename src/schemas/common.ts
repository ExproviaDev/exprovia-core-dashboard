// Rules from exprovia-core-backend src/validators/common.validator.ts
import { z } from 'zod';

export const slugField = z
  .string()
  .trim()
  .min(2, 'Needs at least 2 characters')
  .max(255, 'Too long')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

export const originField = z
  .string()
  .trim()
  .toLowerCase() // browser Origin is always lowercase
  .refine(
    (v) => /^https?:\/\/[^/\s]+$/.test(v),
    'Must look like https://example.com (no path, no slash at the end)',
  );

/** "My Cloud Site!" → "my-cloud-site": a slug suggestion from a name */
export const slugify = (v: string, max = 100) =>
  v
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
    .replace(/-+$/, '');

// Rules from exprovia-core-backend src/validators/common.validator.ts (seoSchema)
export const seoFields = z.object({
  metaTitle: z.string().trim().min(1, 'Enter a title for Google').max(120, 'At most 120 characters'),
  metaDescription: z
    .string()
    .trim()
    .min(1, 'Enter a short description for Google')
    .max(320, 'At most 320 characters'),
  keywords: z.array(z.string().trim().min(1).max(60, 'At most 60 characters')).max(30, 'At most 30 keywords'), // no .default() in forms
  // empty = not set; only http/https (no javascript: or data:). One string with refines, not a union,
  // so the user sees our message instead of zod's "expected ''"
  ogImage: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https?:\/\//i.test(v), {
      message: 'Must start with http:// or https://',
      abort: true,
    })
    .refine((v) => v === '' || URL.canParse(v), 'This link does not look right'),
});
export type SeoFields = z.infer<typeof seoFields>;
export const emptySeo: SeoFields = { metaTitle: '', metaDescription: '', keywords: [], ogImage: '' };
/** Form → API: an empty image link is left out */
export const toSeoBody = (s: SeoFields) => ({ ...s, ogImage: s.ogImage || undefined });
