// Rules from exprovia-core-backend src/validators/common.validator.ts
import { z } from 'zod';

export const slugField = z
  .string()
  .trim()
  .min(2, 'Needs at least 2 characters')
  .max(255, 'Too long')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens');

/** A Lucide icon name from react-icons/lu ("LuShoppingCart"); the backend checks it is a real icon */
export const LUCIDE_NAME_RE = /^Lu[A-Z][A-Za-z0-9]*$/;
export const lucideIconField = z.string().trim().regex(LUCIDE_NAME_RE, 'Pick an icon');
/** '' = no icon */
export const optionalLucideIconField = z.union([z.literal(''), lucideIconField]);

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

/**
 * A link that may be empty. Only http/https (no javascript: or data:), like the backend.
 * One string with refines, not a union, so the user sees our message instead of zod's "expected ''".
 */
export const optionalHttpUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\//i.test(v), {
    message: 'Must start with http:// or https://',
    abort: true,
  })
  .refine((v) => v === '' || URL.canParse(v), 'This link does not look right');

// Rules from exprovia-core-backend src/validators/common.validator.ts (seoSchema)
export const seoFields = z.object({
  metaTitle: z.string().trim().min(1, 'Enter a title for Google').max(120, 'At most 120 characters'),
  metaDescription: z
    .string()
    .trim()
    .min(1, 'Enter a short description for Google')
    .max(320, 'At most 320 characters'),
  keywords: z.array(z.string().trim().min(1).max(60, 'At most 60 characters')).max(30, 'At most 30 keywords'), // no .default() in forms
  ogImage: optionalHttpUrl,
});
export type SeoFields = z.infer<typeof seoFields>;
export const emptySeo: SeoFields = { metaTitle: '', metaDescription: '', keywords: [], ogImage: '' };
/** Form → API: an empty image link is left out */
export const toSeoBody = (s: SeoFields) => ({ ...s, ogImage: s.ogImage || undefined });

/** API → form: a missing or null seoMetadata becomes empty fields */
export type ApiSeo = Omit<SeoFields, 'ogImage'> & { ogImage?: string | null };
export const seoToForm = (s?: Partial<ApiSeo> | null): SeoFields => ({
  ...emptySeo,
  ...s,
  ogImage: s?.ogImage ?? '',
});

/**
 * For forms with a "Use its own Google text" switch (locations, case studies).
 * The form holds loose strings; the real SEO rules run only when the switch is on (see checkSeo).
 */
export const seoDraft = z.object({
  metaTitle: z.string(),
  metaDescription: z.string(),
  keywords: z.array(z.string()),
  ogImage: z.string(),
});
export function checkSeo(v: { customSeo: boolean; seoMetadata: unknown }, ctx: z.RefinementCtx) {
  if (!v.customSeo) return;
  const r = seoFields.safeParse(v.seoMetadata);
  if (!r.success)
    for (const i of r.error.issues)
      ctx.addIssue({ code: 'custom', path: ['seoMetadata', ...i.path], message: i.message });
}
/** Switch on → the cleaned SEO; off → null (the website then uses the parent's SEO) */
export const seoBodyOrNull = (customSeo: boolean, seo: z.infer<typeof seoDraft>) =>
  customSeo ? toSeoBody(seoFields.parse(seo)) : null;

/** A textarea that must hold a JSON object, e.g. {} or {"@type":"Service"} */
export const jsonObjectText = z.string().refine((s) => {
  try {
    const v = JSON.parse(s);
    return typeof v === 'object' && v !== null && !Array.isArray(v);
  } catch {
    return false;
  }
}, 'Must be a JSON object, e.g. {} or {"@type": "Service"}');
