// Rules from exprovia-core-backend src/validators/content.validator.ts (createLocationSchema).
// Backend is the source of truth: change it there first, then here, on the same day.
import { z } from 'zod';
import { checkSeo, jsonObjectText, seoBodyOrNull, seoDraft, slugField } from './common';

export const locationForm = z
  .object({
    serviceId: z.string().min(1, 'Pick a service'),
    citySlug: slugField.max(100, 'At most 100 characters'),
    cityName: z
      .string()
      .trim()
      .min(2, 'City name needs at least 2 letters')
      .max(100, 'At most 100 characters'),
    countryCode: z
      .string()
      .trim()
      .min(2, 'Use the country code, e.g. BD or US')
      .max(5, 'At most 5 characters'),
    localizedTitle: z.string().trim().min(2, 'Title needs at least 2 letters').max(255, 'Title is too long'),
    localizedContentHtml: z
      .string()
      .trim()
      .min(1, 'Write the page content')
      .max(200_000, 'Content is too long'),
    schemaJson: jsonObjectText,
    customSeo: z.boolean(), // off = the website uses the service's Google text
    seoMetadata: seoDraft,
  })
  .superRefine(checkSeo);
export type LocationForm = z.infer<typeof locationForm>;

// Form → API body. The switch itself is not sent: it decides whether seoMetadata is the SEO or null.
export const toLocationBody = ({ customSeo, seoMetadata, ...v }: LocationForm) => ({
  ...v,
  countryCode: v.countryCode.toUpperCase(),
  schemaJson: JSON.parse(v.schemaJson) as Record<string, unknown>,
  seoMetadata: seoBodyOrNull(customSeo, seoMetadata),
});
