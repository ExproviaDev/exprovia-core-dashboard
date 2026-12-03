// Rules from exprovia-core-backend src/validators/content.validator.ts (createServiceSchema).
// Backend is the source of truth: change it there first, then here, on the same day.
import { z } from 'zod';
import { seoFields, slugField, toSeoBody } from './common';

export const serviceForm = z.object({
  slug: slugField,
  title: z.string().trim().min(2, 'Title needs at least 2 letters').max(255, 'Title is too long'),
  shortDescription: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters')
    .max(500, 'At most 500 characters'),
  fullContentHtml: z.string().trim().min(1, 'Write the page content').max(200_000, 'Content is too long'),
  iconName: z.string().trim().max(100, 'At most 100 characters'),
  seoMetadata: seoFields,
});
export type ServiceForm = z.infer<typeof serviceForm>;

// Form → API body: empty strings become "not set"
export const toServiceBody = (v: Partial<ServiceForm>) => ({
  ...v,
  ...('iconName' in v ? { iconName: v.iconName || null } : {}),
  ...(v.seoMetadata ? { seoMetadata: toSeoBody(v.seoMetadata) } : {}),
});
