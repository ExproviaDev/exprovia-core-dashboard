// Rules from exprovia-core-backend src/validators/admin.validator.ts (createSiteSchema, updateSiteSchema)
import { z } from 'zod';
import { originField, slugField } from './common';

export const siteForm = z.object({
  name: z.string().trim().min(2, 'Name needs at least 2 letters').max(255, 'Name is too long'),
  slug: slugField.max(100, 'Keep it under 100 characters'),
  allowedOrigins: z
    .array(originField)
    .min(1, 'Add at least one website address')
    .max(20, 'At most 20 addresses'),
  // empty = none yet; the backend posts to this URL, so only http/https
  // (one string with refines, not a union: a union shows "expected ''" instead of our message)
  revalidationUrl: z
    .string()
    .trim()
    .refine((v) => v === '' || /^https?:\/\//i.test(v), {
      message: 'Must start with http:// or https://',
      abort: true,
    })
    .refine((v) => v === '' || URL.canParse(v), 'This link does not look right'),
  aiSystemPrompt: z.string().max(5000, 'At most 5000 characters'),
  isActive: z.boolean(),
});
export type SiteForm = z.infer<typeof siteForm>;

/** Form values → request body: an empty revalidation URL is sent as null */
export const toSiteBody = <T extends Partial<SiteForm>>(v: T) =>
  'revalidationUrl' in v ? { ...v, revalidationUrl: v.revalidationUrl || null } : v;
